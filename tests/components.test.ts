import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { compile } from 'sass';
import { createGenerator, transformerDirectives } from 'unocss';
import { describe, expect, it } from 'vitest';

import unoConfig from '../uno.config';
import { mixins, repoRoot, styles } from './style-files';

interface MagicStringLike {
  toString(): string;
}

type MagicStringConstructor = new (code: string) => MagicStringLike;

/** transformerDirectives 需要 MagicString 实例；它不在本包直接依赖里，从 unocss 的依赖图里取。 */
const loadMagicString = async (): Promise<MagicStringConstructor> => {
  const requireFromHere = createRequire(import.meta.url);
  const unocssEntry = requireFromHere.resolve('unocss');
  const magicStringEntry = createRequire(unocssEntry).resolve('magic-string');
  const loaded = (await import(pathToFileURL(magicStringEntry).href)) as { default: MagicStringConstructor };
  if (typeof loaded.default !== 'function') {
    throw new Error('magic-string 无法从 unocss 依赖图解析：' + magicStringEntry);
  }
  return loaded.default;
};

const FIXTURE = [
  '.rc-fixture {',
  '  @apply bg-surface text-on-surface shadow-level1 rounded-md p-md text-body-large hover:bg-surface-container;',
  '}',
].join('\n');

const stripComments = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const expandFixture = async (fixture = FIXTURE): Promise<string> => {
  const uno = await createGenerator(unoConfig);
  const MagicString = await loadMagicString();
  const source = new MagicString(fixture);
  const transform = transformerDirectives().transform as unknown as (
    code: MagicStringLike,
    id: string,
    ctx: { uno: unknown }
  ) => Promise<void>;
  await transform(source, 'rc-fixture.scss', { uno });
  return source.toString();
};

const compiled = stripComments(
  compile(join(repoRoot, 'src', 'theme.scss'), { loadPaths: [join(repoRoot, 'node_modules')] }).css
);
const expanded = await expandFixture();

describe('theme selector contracts', () => {
  it('combines conditions on one root and one body, including a negated platform', async () => {
    const uno = await createGenerator(unoConfig);
    const { css } = await uno.generate(
      new Set([
        'opt:style:m3:platform:mobile:rounded-md',
        'opt:style:m3:side-merge:on:platform:not-mobile:body:merged:rounded-md',
        'opt:theme-mode:dark:body:not-merged:rounded-md',
      ]),
      { preflights: false }
    );
    expect(css).toContain(':root:not([data-rc-style]) body:is(.body--android,.body--ios,.body--harmony) ');
    expect(css).toContain(
      ':root:not([data-rc-style]):not([data-rc-side-merge]) body:not(.body--android):not(.body--ios):not(.body--harmony).body--toolbar-hide '
    );
    expect(css).toContain(':root[data-theme-mode="dark"] body:not(.body--toolbar-hide) ');
  });

  it('scopes slider replacement and side-merge to their actual owners', async () => {
    const css = await expandFixture(compiled);
    expect(css.match(/@apply\b|:root[^,{}]*\s:root\b/g)).toBeNull();
    const merged = ':root:not([data-rc-style]):not([data-rc-side-merge])';
    expect(css).toContain(merged + ' .layout__resize--lr::after');
    expect(css).toContain(merged + ' .layout__center');
    expect(css).toContain(
      merged + ' body.body--toolbar-hide .layout__center .layout-tab-container[data-theme-corners~='
    );
    expect(css).not.toContain('[data-rc-style="m3"]');
    const thumbs = [...css.matchAll(/\.b3-slider[^{}]*?::(?:-webkit-slider-thumb|-moz-range-thumb)/g)].map(
      (match) => match[0]
    );
    expect(thumbs.some((selector) => selector.startsWith('.b3-slider:not('))).toBe(true);
    expect(thumbs.some((selector) => selector.startsWith('.b3-slider.theme-slider--enhanced'))).toBe(true);
    expect(thumbs.filter((selector) => !selector.includes('.theme-slider--enhanced'))).toEqual([]);
  });
});

describe('components / @apply resolves to --rc-* contracts', () => {
  it('bg-surface expands to a color-mix() over --rc-color-surface', () => {
    expect(expanded).toContain('color-mix(in oklab, var(--rc-color-surface)');
    expect(expanded).toContain('--un-bg-opacity');
  });

  it('text-on-surface expands to a color, not to a font size', () => {
    expect(expanded).toContain('color:color-mix(in oklab, var(--rc-color-on-surface)');
  });

  it('text-body-large expands to the typescale size variable', () => {
    expect(expanded).toContain('font-size:var(--rc-typescale-body-large-size)');
    expect(expanded).toContain('var(--rc-typescale-body-large-line-height)');
  });

  it('shadow-level1 points at --rc-shadow-level1, never at elevation', () => {
    expect(expanded).toContain('var(--rc-shadow-level1)');
    expect(expanded).not.toContain('--rc-elevation-');
  });

  it('p-md expands to --rc-space-md', () => {
    expect(expanded).toContain('padding:var(--rc-space-md)');
  });

  it('rounded-md expands to the shape token', () => {
    expect(expanded).toContain('border-radius:var(--rc-shape-corner-value-medium)');
  });

  it('hover: variant expands into a :hover rule with the container role', () => {
    expect(expanded).toContain(':hover');
    expect(expanded).toContain('var(--rc-color-surface-container)');
  });
});

describe('components / B22 colors and fontSize keys are disjoint', () => {
  const theme = unoConfig.theme as {
    colors?: Record<string, unknown>;
    fontSize?: Record<string, unknown>;
  };

  it('shares no key between theme.colors and theme.fontSize', () => {
    const colorKeys = Object.keys(theme.colors ?? {});
    const fontSizeKeys = Object.keys(theme.fontSize ?? {});
    expect(colorKeys.length).toBeGreaterThan(0);
    expect(fontSizeKeys.length).toBeGreaterThan(0);
    expect(colorKeys.filter((key) => fontSizeKeys.includes(key))).toEqual([]);
  });
});

describe('components / B8 theme keys all come from the --rc-* contract', () => {
  const theme = unoConfig.theme as Record<string, unknown>;

  const collectVariables = (value: unknown, into: string[] = []): string[] => {
    if (typeof value === 'string') {
      for (const match of value.matchAll(/var\((--[\w-]+)/g)) into.push(match[1]);
    } else if (Array.isArray(value)) {
      for (const item of value) collectVariables(item, into);
    } else if (value && typeof value === 'object') {
      for (const item of Object.values(value as Record<string, unknown>)) collectVariables(item, into);
    }
    return into;
  };

  const themeVariables = [...new Set(collectVariables(theme))];

  it('references only --rc-* contract variables, never the --md-ref-* raw layer', () => {
    expect(themeVariables.length).toBeGreaterThan(0);
    expect(themeVariables.filter((name) => !name.startsWith('--rc-'))).toEqual([]);
  });

  it('resolves every referenced variable to a real contract name', () => {
    const contractNames = new Set([...compiled.matchAll(/(--rc-[\w-]+)\s*:/g)].map((match) => match[1]));
    expect(themeVariables.filter((name) => !contractNames.has(name))).toEqual([]);
  });

  it('maps all 48 color roles to --rc-color-*', () => {
    const colors = (theme.colors ?? {}) as Record<string, string>;
    const mapped = new Set(
      Object.values(colors)
        .flatMap((value) => [...value.matchAll(/var\((--rc-color-[\w-]+)/g)])
        .map((match) => match[1])
    );
    expect(mapped.size).toBe(48);
  });

  it('maps all 12 derived roles and all 18 static colors', () => {
    const colors = (theme.colors ?? {}) as Record<string, string>;
    const values = Object.values(colors).join(' ');
    const derived = new Set(
      [
        ...values.matchAll(
          /var\(--rc-(?:success|warning|info|on-success|on-warning|on-info|success-container|warning-container|info-container|on-success-container|on-warning-container|on-info-container)\)/g
        ),
      ].map((match) => match[0])
    );
    const staticColors = new Set([...values.matchAll(/var\(--rc-static-[\w-]+\)/g)].map((match) => match[0]));
    expect(derived.size).toBe(12);
    expect(staticColors.size).toBe(18);
  });
});

describe('components / B21 boxShadow uses shadow recipes', () => {
  const boxShadow = (unoConfig.theme as { boxShadow?: Record<string, string> }).boxShadow ?? {};

  it('maps every level to --rc-shadow-level*', () => {
    const values = Object.entries(boxShadow);
    expect(values).toHaveLength(6);
    for (const [key, value] of values) {
      expect(value).toMatch(/var\(--rc-shadow-level[0-5]\)/);
      expect(key).toMatch(/^level[0-5]$/);
    }
  });

  it('never references --rc-elevation-*', () => {
    expect(Object.values(boxShadow).filter((value) => value.includes('--rc-elevation-'))).toEqual([]);
  });
});

describe('components / B2 B15 B16 B23 component style guards', () => {
  const files = [...styles, ...mixins];

  it('never writes a literal color value', () => {
    const violations = files.filter((file) =>
      /#[0-9a-fA-F]{3,8}|\b(?:rgba?|hsla?|oklch|oklab|lch|lab|color|hwb)\(/.test(
        stripComments(readFileSync(file, 'utf8'))
      )
    );
    expect(violations).toEqual([]);
  });

  it('never reads --rc-* directly (only short utility classes)', () => {
    const violations = files.filter((file) => stripComments(readFileSync(file, 'utf8')).includes('var(--rc-'));
    expect(violations).toEqual([]);
  });

  /* 读和写分开禁：读宿主的 --b3-ui-* 默认值是隐性耦合（§9.2，宿主改默认值时主题跟着漂），
   * 写则是有意覆写，归 tokens/host.scss。原来一条 includes('--b3-ui-') 把两件事混在一起，
   * 结果连合法的声明也被判违规。 */
  it('never reads --b3-ui-*', () => {
    const violations = files.filter((file) => /var\(\s*--b3-ui-/.test(stripComments(readFileSync(file, 'utf8'))));
    expect(violations).toEqual([]);
  });

  it('never declares --b3-ui-* outside the token layer', () => {
    const violations = files.filter((file) => /--b3-ui-[\w-]+\s*:/.test(stripComments(readFileSync(file, 'utf8'))));
    expect(violations).toEqual([]);
  });

  it('never uses @media (prefers-color-scheme: dark)', () => {
    const violations = files.filter((file) =>
      /@media[^{]*prefers-color-scheme\s*:\s*dark/.test(stripComments(readFileSync(file, 'utf8')))
    );
    expect(violations).toEqual([]);
  });

  it('never uses a .dark class selector', () => {
    const violations = files.filter((file) =>
      /(^|[\s,{>+~])\.dark(?![\w-])/.test(stripComments(readFileSync(file, 'utf8')))
    );
    expect(violations).toEqual([]);
  });

  it('mixins/ compiles to no CSS on its own', () => {
    // 只含 @mixin / @function 的文件单独编译出来必须是空样式表，否则说明它偷偷带了选择器。
    const violations = mixins.filter((file) => {
      const css = stripComments(compile(file, { loadPaths: [join(repoRoot, 'node_modules')] }).css);
      return css.replace(/@charset\s+"[^"]*";/g, '').trim().length > 0;
    });
    expect(violations).toEqual([]);
  });

  // Chromium 会丢弃含嵌套 :has() 的整组选择器，Sass 编译成功也可能没有样式。
  it('never nests :has() inside :has()', () => {
    for (const { index } of compiled.matchAll(/:has\(/g)) {
      let depth = 1;
      for (let i = index + 5; depth && i < compiled.length; i++) {
        if (compiled[i] === '(') depth++;
        if (compiled[i] === ')') depth--;
        if (compiled.startsWith(':has(', i)) throw new Error(compiled.slice(index, i + 5));
      }
    }
  });

  it('never uses numeric spacing scale utilities', () => {
    const numericScale = /(^|[\s"'@])(?:-)?(?:p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|gap|gap-x|gap-y)-\d+(?![\w-])/;
    const violations = files.filter((file) => numericScale.test(stripComments(readFileSync(file, 'utf8'))));
    expect(violations).toEqual([]);
  });
});

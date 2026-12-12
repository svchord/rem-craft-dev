/* token layer / 官方模块双射与占位。
 * 编译产物与查询助手见 ./helpers；拆分只为文件可读性，断言口径不变。 */

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { compileString } from 'sass';
import { describe, expect, it } from 'vitest';
import {
  repoRoot,
  tokensDir,
  stripComments,
  declarations,
  namesMatching,
  selectorsOf,
  DEPRECATED_TOKENS,
} from './helpers';

/* ── B18 1:1 双射：产物变量 ↔ @material/web 内置的 11 个官方模块 ───────── */

/** 官方 token 由 devDependency @material/web@2.5.0 提供，不再复制进仓库。 */
const M3_SASS_DIR = join(repoRoot, 'node_modules', '@material', 'web', 'tokens', 'versions', 'latest', 'sass');
const M3_SASS_SPEC = '@material/web/tokens/versions/latest/sass/';

/** 暗色颜色模块的文件名带双下划线，按目录实际文件名取，避免硬编码。 */
const darkColorModule = readdirSync(M3_SASS_DIR)
  .filter((name) => /^_md-sys-color.*dark\.scss$/.test(name))
  .map((name) => name.replace(/^_/, '').replace(/\.scss$/, ''))[0];

interface VendorModule {
  alias: string;
  path: string;
  prefix: string;
}

/** §4.1 命名规则的机械映射：模块名去 md-sys- / md-ref-，加 --rc- / --md-ref-。 */
const M3_MODULES: VendorModule[] = [
  { alias: 'palette', path: M3_SASS_SPEC + 'md-ref-palette', prefix: '--md-ref-palette-' },
  { alias: 'typeface', path: M3_SASS_SPEC + 'md-ref-typeface', prefix: '--md-ref-typeface-' },
  { alias: 'color', path: M3_SASS_SPEC + 'md-sys-color', prefix: '--rc-color-' },
  { alias: 'color-dark', path: M3_SASS_SPEC + darkColorModule, prefix: '--rc-color-' },
  { alias: 'shape', path: M3_SASS_SPEC + 'md-sys-shape', prefix: '--rc-shape-' },
  { alias: 'elevation', path: M3_SASS_SPEC + 'md-sys-elevation', prefix: '--rc-elevation-' },
  { alias: 'motion', path: M3_SASS_SPEC + 'md-sys-motion', prefix: '--rc-motion-' },
  { alias: 'state', path: M3_SASS_SPEC + 'md-sys-state', prefix: '--rc-state-' },
  { alias: 'focus', path: M3_SASS_SPEC + 'md-sys-state-focus-indicator', prefix: '--rc-state-focus-indicator-' },
  { alias: 'typescale', path: M3_SASS_SPEC + 'md-sys-typescale', prefix: '--rc-typescale-' },
  {
    alias: 'typescale-emphasized',
    path: M3_SASS_SPEC + 'md-sys-typescale-emphasized',
    prefix: '--rc-typescale-emphasized-',
  },
];

/** 每个模块单独一个 [data-probe] 块，别名之间的前缀包含关系就不会互相污染。 */
const m3ProbeSource = (() => {
  const lines = ["@use 'sass:meta';"];
  for (const module of M3_MODULES) {
    lines.push("@use '" + module.path + "' as " + module.alias.replace(/-/g, '_') + ';');
  }
  for (const module of M3_MODULES) {
    const namespace = module.alias.replace(/-/g, '_');
    lines.push(":root[data-probe='" + module.alias + "'] {");
    lines.push("  @each $name, $value in meta.module-variables('" + namespace + "') { --probe-#{$name}: 1; }");
    lines.push('}');
  }
  return lines.join('\n');
})();

const moduleVariablesByModule = (() => {
  const css = stripComments(compileString(m3ProbeSource, { loadPaths: [join(repoRoot, 'node_modules')] }).css);
  const result = new Map<string, string[]>();
  for (const block of css.matchAll(/:root\[data-probe=['"]?([\w-]+)['"]?\]\s*\{([^}]*)\}/g)) {
    const names = [...new Set([...block[2].matchAll(/(--probe-[\w-]+)\s*:/g)].map((match) => match[1]))];
    result.set(
      block[1],
      names.map((name) => name.replace('--probe-', ''))
    );
  }
  return result;
})();

/** 官方模块变量按 §4.1 映射成产物变量名，并剔除 6 处弃用标注（5 个唯一名）。 */
const officialVariables = (() => {
  const names: string[] = [];
  for (const module of M3_MODULES) {
    for (const variable of moduleVariablesByModule.get(module.alias) ?? []) {
      if (DEPRECATED_TOKENS.includes(variable)) continue;
      names.push(module.prefix + variable);
    }
  }
  return [...new Set(names)];
})();

/** M3 设计层：--md-ref-* 原料层 + 契约层，排除派生 / 静态 / 阴影 / 间距 / 尺寸扩展。 */
const designLayer = declarations.filter(
  (declaration) =>
    (declaration.name.startsWith('--md-ref-') || declaration.name.startsWith('--rc-')) &&
    !/^--rc-(?:success|warning|info|on-success|on-warning|on-info|success-container|warning-container|info-container|on-success-container|on-warning-container|on-info-container)$/.test(
      declaration.name
    ) &&
    !declaration.name.startsWith('--rc-static-') &&
    !declaration.name.startsWith('--rc-shadow-') &&
    !declaration.name.startsWith('--rc-space-') &&
    !declaration.name.startsWith('--rc-size-')
);

describe('token layer / B18 one-to-one bijection with the official M3 modules', () => {
  it('lands 843 design-layer declarations and 795 unique names', () => {
    expect(designLayer).toHaveLength(843);
    expect(new Set(designLayer.map((declaration) => declaration.name)).size).toBe(795);
  });

  it('explains the 48 declaration surplus as the light/dark color duplicate', () => {
    const unique = new Set(designLayer.map((declaration) => declaration.name)).size;
    expect(designLayer.length - unique).toBe(48);
    expect(namesMatching(/^--rc-color-/)).toHaveLength(48);
  });

  it('matches the official module variable counts exactly', () => {
    const counts = Object.fromEntries(
      M3_MODULES.map((module) => [module.alias, moduleVariablesByModule.get(module.alias)?.length ?? 0])
    );
    expect(counts).toEqual({
      palette: 239,
      typeface: 5,
      color: 50,
      'color-dark': 50,
      shape: 24,
      elevation: 7,
      motion: 45,
      state: 5,
      focus: 3,
      typescale: 213,
      'typescale-emphasized': 210,
    });
  });

  it('has exactly one product variable per non-deprecated official variable', () => {
    const product = [...new Set(designLayer.map((declaration) => declaration.name))].sort();
    expect(officialVariables.sort()).toEqual(product);
    expect(product).toHaveLength(795);
  });
});

/* ── B19 弃用标注：每个 token 文件头部必须交代弃用项 ───────────────── */

describe('token layer / B19 deprecation notes in token file headers', () => {
  const head = (file: string) => readFileSync(join(tokensDir, file), 'utf8').split('\n').slice(0, 40).join('\n');

  it('lists every deprecated token with a replacement in material/_index.scss', () => {
    const header = head(join('material', '_index.scss'));
    expect(header).toContain('弃用');
    for (const token of DEPRECATED_TOKENS) {
      const line = header
        .split('\n')
        .find((text) => text.includes(token) && (text.includes('→') || text.includes('替代')));
      expect(line, token).toBeDefined();
    }
  });

  it('marks derived / extend / bridge headers as deprecation-aware', () => {
    const missing = ['derived.scss', '_extend.scss', 'bridge.scss'].filter((file) => {
      const header = head(file);
      return !header.includes('弃用') && !header.includes('无弃用项');
    });
    expect(missing).toEqual([]);
  });
});

/* ── B9 风格覆盖占位文件：每个 :root 必须带 [data-rc-style] ─────────── */

describe('token layer / B9 style override placeholders', () => {
  const STYLE_FILES = [
    { file: join(tokensDir, 'fluent', '_index.scss'), style: 'fluent' },
    { file: join(tokensDir, 'shadcn', '_index.scss'), style: 'shadcn' },
  ];

  it('ships a fluent and a shadcn override entry', () => {
    expect(STYLE_FILES.filter((entry) => !existsSync(entry.file))).toEqual([]);
  });

  it('scopes every :root selector to [data-rc-style=<style>]', () => {
    const violations = STYLE_FILES.flatMap((entry) => {
      const selectors = selectorsOf(readFileSync(entry.file, 'utf8')).filter((selector) => selector.includes(':root'));
      expect(selectors.length).toBeGreaterThan(0);
      return selectors
        .filter((selector) => !selector.includes("[data-rc-style='" + entry.style + "']"))
        .map((selector) => entry.file + ': ' + selector);
    });
    expect(violations).toEqual([]);
  });
});

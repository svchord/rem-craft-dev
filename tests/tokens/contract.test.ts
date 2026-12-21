import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'postcss';
import { compile } from 'sass';
import { describe, expect, it } from 'vitest';
import { styleNames } from '../../unocss/options';
import { repoRoot, styles, mixins } from '../style-files';
import { scopeOf } from '../style-scope';
import { isHostVariable } from '../audit-host';
import { tokensDir, stripComments, declarations, DEPRECATED_TOKENS } from './helpers';

it('不引用弃用的变量或自身', () => {
  const violations = declarations.filter(
    ({ name, value }) => value.includes('var(' + name + ')') || DEPRECATED_TOKENS.some((token) => value.includes(token))
  );
  expect(violations).toEqual([]);
});

describe('风格令牌与宿主映射', () => {
  const bridge = join(repoRoot, 'src/bridge');
  const rootConditions = /^(?:\[[^\]]+\]|:not\(\[[^\]]+\]\))*$/;

  it.each(styleNames)('%s 只能在自己的根节点提供令牌', (style) => {
    const { css } = compile(join(tokensDir, style, '_index.scss'), { loadPaths: [join(repoRoot, 'node_modules')] });
    const sheet = parse(css);
    sheet.walkRules(({ selector }) => {
      const scope = scopeOf(selector);
      expect(scope?.styles, selector).toEqual([style]);
      expect(scope?.rest, selector).toMatch(rootConditions);
    });
    sheet.walkDecls(({ prop }) => {
      expect(prop.startsWith('--') && !isHostVariable(prop), prop).toBe(true);
    });
  });

  it('插件场景继承调用方的风格和目标节点', () => {
    const source = stripComments(readFileSync(join(bridge, '_scenarios.scss'), 'utf8'));
    expect(source).not.toMatch(/:root|data-rc-style|opt:style:|(?:style|platform)\./);
  });

  it('仅在 bridge 写宿主变量，bridge 不写组件属性', () => {
    const violations = [...styles, ...mixins].filter((file) =>
      [...stripComments(readFileSync(file, 'utf8')).matchAll(/(--[\w-]+)\s*:/g)].some(([, name]) =>
        isHostVariable(name)
      )
    );
    expect(violations).toEqual([]);
    const sheet = parse(compile(join(bridge, '_index.scss'), { loadPaths: [join(repoRoot, 'node_modules')] }).css);
    sheet.walkDecls(({ prop }) => {
      expect(isHostVariable(prop), prop).toBe(true);
    });
  });

  it('UI 度量有根节点默认值，正文与预览完整继承，控件只调整自己消费的度量', () => {
    const host = declarations.filter(({ name }) => name.startsWith('--b3-ui-'));
    const isRoot = ({ selector }: (typeof host)[number]) => rootConditions.test(scopeOf(selector)!.rest);
    const names = new Set(host.filter(isRoot).map(({ name }) => name));
    const local = host.filter((entry) => !isRoot(entry));
    const inherited = local.filter(({ value }) => value === 'inherit');
    expect(new Set(inherited.map(({ name }) => name))).toEqual(names);
    for (const { selector } of inherited) {
      expect(selector).toContain('.protyle-wysiwyg');
      expect(selector).toContain('.b3-typography');
    }
    const targets = new Map([
      ['menu-item-padding', '.b3-menu__item'],
      ['panel-height', '> .toolbar'],
      ['dialog-content-padding', '.b3-dialog__content'],
      ['dialog-action-padding', '.b3-dialog__action'],
      ['config-nav-margin', '.config__side .b3-list-item'],
      ['config-padding', '.config__panel > .config__side'],
      ['config-title-margin', '.config-title'],
      ['tab-actions-margin-left', '.layout-tab-bar'],
      ['tab-min-height', '.item'],
      ['tab-margin', '.item'],
      ['tab-text-padding', '.item__text'],
    ]);
    const overrides = local.filter(({ value }) => value !== 'inherit');
    expect(new Set(overrides.map(({ name }) => name.slice(8)))).toEqual(new Set(targets.keys()));
    for (const { selector, name } of overrides) {
      expect(names.has(name), name).toBe(true);
      expect(scopeOf(selector)?.styles).toEqual(['m3']);
      expect(selector, name).toContain(targets.get(name.slice(8))!);
    }
  });
});

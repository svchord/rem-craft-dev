import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'postcss';
import { compileString } from 'sass';
import { expect, it } from 'vitest';
import { DERIVED_ROLES, STATIC_COLORS } from '../../unocss/tokens';
import { repoRoot } from '../style-files';
import { dark, declarations, DEPRECATED_TOKENS, selectorsOf, tokensDir } from './helpers';

const modules = [
  'md-ref-palette',
  'md-ref-typeface',
  'md-sys-color',
  'md-sys-color__dark',
  'md-sys-shape',
  'md-sys-elevation',
  'md-sys-motion',
  'md-sys-state',
  'md-sys-state-focus-indicator',
  'md-sys-typescale',
  'md-sys-typescale-emphasized',
];

// 只对照官方名称，调色板和部分角色的取值由主题校正。
function officialNames() {
  const source = [
    "@use 'sass:meta';",
    ...modules.map((name, i) => `@use '@material/web/tokens/versions/latest/sass/${name}' as m${i};`),
    ...modules.map((_, i) => `.m${i} { @each $key, $value in meta.module-variables('m${i}') { --#{$key}: 1; } }`),
  ];
  const { css } = compileString(source.join('\n'), { loadPaths: [join(repoRoot, 'node_modules')] });
  const result: string[] = [];
  parse(css).walkRules((rule) => {
    const name = modules[Number(rule.selector.slice(2))];
    const scope = name.endsWith('__dark') ? dark : ':root';
    const prefix = name.replace(/^md-sys-/, 'rc-').replace(/__dark$/, '');
    rule.walkDecls(({ prop }) => {
      const key = prop.slice(2);
      if (!DEPRECATED_TOKENS.includes(key)) result.push(`${scope} --${prefix}-${key}`);
    });
  });
  return result;
}

it('按作用域逐一匹配 Material 和主题扩展变量，保留重复项以发现多余声明', () => {
  const expected = [
    ...officialNames(),
    ...[':root', dark].flatMap((scope) => DERIVED_ROLES.map((role) => scope + ' --rc-' + role)),
    ...STATIC_COLORS.map((tone) => ':root --rc-static-' + tone),
    ...['xs', 'sm', 'md', 'lg', 'xl'].map((step) => ':root --rc-space-' + step),
    ...[0, 1, 2, 3, 4, 5].map((level) => ':root --rc-shadow-level' + level),
  ];
  const actual = declarations
    .filter(({ name, selector }) => /^--(?:md-ref|rc)-/.test(name) && !selector.includes('[data-rc-style='))
    .map(({ selector, name }) => selector + ' ' + name);
  expect(actual.sort()).toEqual(expected.sort());
});

it('风格覆盖只能作用于对应的 data-rc-style', () => {
  for (const style of ['fluent', 'shadcn']) {
    const selectors = selectorsOf(readFileSync(join(tokensDir, style, '_index.scss'), 'utf8'));
    expect(selectors.length).toBeGreaterThan(0);
    for (const selector of selectors) expect(selector).toContain('[data-rc-style=' + style + ']');
  }
});

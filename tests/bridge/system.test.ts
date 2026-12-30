import { expect, it } from 'vitest';
import { coverage, slots } from '../host/audit';
import { m3, shared, fluent, scopeOf } from '../style-scope';
import { css, properties, rules } from '../theme-css';
import { declarations } from '../tokens/helpers';

const bridge = declarations.filter(({ name }) => /^--b3-(?!ui-)/.test(name));
const gradient = '--b3-body-background-gradient';
const colors = bridge.filter(({ name }) => slots.has(name));
const common = colors.filter(({ selector }) => selector === shared);

it('共享映射只计入参与的风格，Fluent 不接收依赖 Material 的变量', () => {
  const material = coverage(css);
  const other = coverage(css, 'fluent');
  expect(material.common).toEqual(other.common);
  expect([...other.root].filter((name) => !other.common.has(name)).sort()).toEqual([
    '--b3-body-background',
    '--b3-mask-background',
  ]);
  expect(properties(shared).get('--b3-tooltips-link-color')).toBe('var(--b3-theme-primary)');
  const dark = '[data-theme-mode=dark] ';
  const mappings = [
    [' .treeItem > a', '--b3-theme-on-background', 'var(--b3-theme-primary)'],
    [dark + '.viewer-toolbar', '--b3-tooltips-background', 'var(--rc-color-surface-container-highest)'],
    [dark + '.viewer-toolbar', '--b3-tooltips-color', 'var(--rc-color-on-surface)'],
    [dark + '.viewer-button', '--b3-tooltips-color', 'var(--rc-color-on-surface)'],
  ];
  const local: string[] = [];
  for (const rule of rules) {
    for (const selector of rule.selectors) {
      const scope = scopeOf(selector);
      if (!scope?.styles.includes('fluent') || !scope.rest.trim()) continue;
      rule.walkDecls(/^--b3-/, ({ prop }) => {
        local.push(scope.rest + ' ' + prop);
      });
    }
  }
  expect(local.sort()).toEqual(mappings.map(([part, name]) => part + ' ' + name).sort());
  for (const [part, name, value] of mappings) {
    expect(properties(shared + part).get(name)).toBe(value);
  }
  expect(coverage(css, 'shadcn').root.size).toBe(0);
});

it('M3 根节点显式覆盖全部内置颜色和布局，局部变量不能用根节点占位', () => {
  const { root } = coverage(css);
  expect([...slots].filter((slot) => !root.has(slot))).toEqual([]);
  expect(root.has('--sidebar-width')).toBe(true);
  for (const selector of [fluent, m3]) {
    const names = bridge
      .filter((entry) => entry.selector === selector || entry.selector === shared)
      .map(({ name }) => name);
    expect(new Set(names).size).toBe(names.length);
  }
  expect(bridge.filter(({ name }) => name === gradient)).toEqual([{ selector: m3, name: gradient, value: 'none' }]);
});

it('共用阴影按弹窗、菜单和提示条分级，过渡跟随减少动态的时长', () => {
  const root = properties(m3);
  expect(root.get('--b3-dialog-shadow')).toBe('var(--rc-shadow-level3)');
  expect(root.get('--b3-menu-shadow')).toBe('var(--rc-shadow-level2)');
  for (const part of ['.b3-menu', '.b3-menu__submenu', '.b3-select', '.block__popover']) {
    expect(properties(m3 + ' ' + part).has('--b3-dialog-shadow')).toBe(false);
  }
  for (const part of [
    '.pcr-app',
    '.av__select-dropdown',
    ':is([data-key=dialog-emojis], .date-picker-dialog) .b3-dialog__container',
  ]) {
    expect(properties(m3 + ' ' + part).get('--b3-dialog-shadow'), part).toBe('var(--rc-shadow-level2)');
  }
  expect(root.get('--b3-tooltips-shadow')).toBe('var(--rc-shadow-level0)');
  expect(properties(m3 + ' .b3-snackbar__content').get('--b3-tooltips-shadow')).toBe('var(--rc-shadow-level3)');
  expect(root.get('--b3-width-transition')).toBe('width var(--ts-motion-layout-spatial)');
  expect(root.get('--b3-transition')).toBe('var(--ts-motion-default-effects)');
  expect(root.get('--b3-font-size')).toBe('var(--rc-typescale-body-medium-size)');
  expect(root.get('--b3-font-family-default')).toContain('var(--md-ref-typeface-plain)');
  for (const [suffix, shape] of [
    ['-s', 'extra-small'],
    ['', 'small'],
    ['-b', 'medium'],
  ]) {
    expect(root.get('--b3-border-radius' + suffix)).toBe('var(--rc-shape-corner-value-' + shape + ')');
  }
});

it('窗口底色在同一根节点上组合亮暗与插件选项，保留其他风格的默认值', () => {
  const brand = m3 + '[data-theme-mode=light]:not([data-rc-app-background])';
  expect(
    colors.filter(({ name }) => name === '--b3-body-background').map(({ selector, value }) => [selector, value])
  ).toEqual([
    [fluent, 'var(--rc-color-background)'],
    [m3, 'var(--rc-color-surface-container)'],
    [brand, 'var(--rc-color-primary-container)'],
  ]);
  const body = properties(m3 + ' body');
  expect(body.has('background-color')).toBe(false);
  const accent = body.get('--b3-window-background-accent');
  expect(accent).toMatch(/var\(\s*--b3-body-background-gradient,\s*radial-gradient\(/);
  expect(accent).toContain('var(--b3-body-background-hl)');
  expect(accent).toContain('var(--b3-body-background-hl-opacity)');
});

it('桥接颜色指向实际存在的主题变量，保留主色及页面底色语义', () => {
  const defined = new Set(
    declarations
      .filter(({ selector, name }) => [m3, shared].includes(selector) && (name.startsWith('--rc-') || slots.has(name)))
      .map(({ name }) => name)
  );
  const values = new Map(common.map(({ name, value }) => [name, value]));
  expect(values.get('--b3-theme-primary')).toBe('var(--rc-color-primary)');
  expect(properties(fluent).get('--b3-body-background')).toBe('var(--rc-color-background)');
  for (const { name, value, selector } of colors) {
    if (value === 'transparent' && selector.startsWith(m3) && selector.includes(' ')) {
      expect([
        '--b3-list-icon-hover',
        '--b3-list-hover',
        '--b3-toolbar-hover',
        '--b3-theme-background',
        '--b3-sidebar-background',
        '--b3-theme-background-light',
        '--b3-theme-surface-light',
        '--b3-theme-surface-lighter',
        '--b3-menu-background',
      ]).toContain(name);
      continue;
    }
    if (selector === m3 && /^--b3-protyle-inline-(?:strong|u|em|s)-color$/.test(name)) {
      expect(value.toLowerCase()).toBe('currentcolor');
      continue;
    }
    const refs = [...value.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]);
    expect(refs.length, name).toBeGreaterThan(0);
    expect(
      refs.filter((ref) => !defined.has(ref)),
      name
    ).toEqual([]);
    expect(value, name).not.toMatch(/#[0-9a-fA-F]{3,8}|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/);
  }
});

it('透明色以 oklab 和 transparent 混合', () => {
  const alpha = colors.filter(({ value }) => value.includes('color-mix('));
  expect(alpha.length).toBeGreaterThanOrEqual(23);
  for (const { name, value } of alpha)
    expect(value, name).toMatch(/color-mix\(\s*in oklab,\s*[^;]+,\s*transparent\s*\)/);
});

import { expect, it } from 'vitest';
import { m3, shared } from '../style-scope';
import { properties } from '../theme-css';

it('M3 的开关描边、进度颜色和停靠栏度量交由宿主读取', () => {
  const values = properties(m3);
  expect(values.get('--b3-switch-border')).toBe('var(--rc-color-outline)');
  expect(values.get('--b3-switch-thumb')).toBe('var(--rc-color-outline)');
  expect(values.get('--b3-switch-thumb-shadow')).toBe('none');
  expect(values.get('--b3-loading-color')).toBe('var(--rc-color-primary)');
  expect(values.get('--b3-ui-dock-width')).toBe('44px');
  expect(values.get('--b3-ui-dock-padding')).toBe('0');
  expect(values.get('--b3-ui-dock-margin')).toBe('0 auto');
  const classic = properties(m3 + '[data-ts-tab-style=classic]');
  expect(classic.get('--b3-ui-tab-min-height')).toBe('30px');
  expect(classic.get('--b3-ui-tab-margin')).toBe('0');
  expect(values.get('--b3-ui-tab-min-height')).toBe('32px');
});

it('设置面板、抽屉搜索框和编辑器专用样式只在各自的宿主节点生效', () => {
  for (const part of ['.config__panel', '.config__tab-wrap', '#menu > .toolbar', '.side-panel--all > .toolbar']) {
    const values = properties(m3 + ' ' + part);
    expect(values.get('--b3-theme-background'), part).toBe('var(--rc-color-surface-container)');
    expect(properties(m3 + ' ' + part.replace(' > ', '>')).has('background-color'), part).toBe(false);
    if (!part.endsWith('.toolbar')) continue;
    expect(values.get('--b3-ui-panel-height')).toBe('64px');
    expect(values.has('--b3-ui-toolbar-height')).toBe(false);
    const search = m3 + ' ' + part + ' .mobile-main-menu__search .b3-text-field';
    expect(properties(search).get('--b3-empty-color')).toBe('var(--rc-color-on-surface-variant)');
  }
  const field = ' .b3-text-field--editor-font';
  expect(properties(shared).get('--b3-sidebar-background')).toBe('var(--rc-color-surface-container)');
  expect(
    properties(m3 + '[data-rc-side-background=transparent] :is(.layout__dockl, .layout__dockr)').get(
      '--b3-sidebar-background'
    )
  ).toBe('transparent');
  expect(
    properties(m3 + '[data-rc-side-background=surface] :is(.layout__dockl, .layout__dockr)').get(
      '--b3-sidebar-background'
    )
  ).toBe('var(--rc-color-surface-bright)');
  const mobile = ' body:is(.body--android, .body--ios, .body--harmony)';
  expect(properties(m3 + field).get('--b3-font-size-editor')).toBe('var(--rc-typescale-body-medium-size)');
  expect(properties(m3 + mobile + field).get('--b3-font-size-editor')).toBe('var(--rc-typescale-body-large-size)');
  const rename =
    m3 +
    ' .b3-dialog[data-theme-dialog-id=rename] .document-title-dialog__editor' +
    ' .protyle-content[data-padding-mode=responsive] > .protyle-wysiwyg';
  for (const side of ['left', 'right']) {
    expect(properties(rename).get('--b3-protyle-padding-' + side)).toBe('0px');
  }
});

it('侧窗只覆盖默认和透明模式，移动安全区只补插件抽屉', () => {
  for (const part of [' .layout__dockl', ' .layout__dockr']) {
    for (const condition of [
      '',
      ':not([data-rc-side-background])',
      '[data-rc-side-background=surface]',
      '[data-rc-side-background=transparent]',
    ]) {
      expect(properties(m3 + condition + part).has('background-color')).toBe(false);
    }
  }
  const color = (condition: string) =>
    properties(m3 + condition + ' :is(.layout__dockl, .layout__dockr)').get('--b3-theme-background');
  expect(color('')).toBeUndefined();
  expect(color('[data-rc-side-background=surface]')).toBeUndefined();
  expect(color(':not([data-rc-side-background])')).toBe('var(--rc-color-surface-container)');
  expect(color('[data-rc-side-background=transparent]')).toBe('transparent');
  expect(properties(m3 + ' :where(.layout__dockl, .layout__dockr) > *').get('--b3-theme-background')).toBe(
    'var(--rc-color-surface-bright)'
  );
  expect(properties(m3 + ' :where(.layout__dockl, .layout__dockr) > *').get('--b3-sidebar-background')).toBe(
    'var(--rc-color-surface-container)'
  );
  const items = ' .config--mobile.config--mobile-items';
  expect(properties(m3 + ' :is(#model,#menu,.side-panel--all)' + items).has('padding')).toBe(false);
  expect(properties(m3 + ' .side-panel--all' + items).get('padding')).toContain('var(--mobile-bottom-bar-safe-area)');
  expect(properties(m3 + ' .config__panel > .config__side .b3-list-item').get('--b3-ui-config-nav-margin')).toBe(
    '0 auto'
  );
});

it('局部容器映射在子节点恢复，控件仍可覆盖恢复值', () => {
  const dialog = properties(m3 + ' .b3-dialog__container');
  const children = properties(m3 + ' :where(.b3-dialog__container > *)');
  expect(dialog.get('--b3-border-radius-b')).toBe('var(--rc-shape-corner-value-extra-large)');
  expect(dialog.get('--b3-theme-surface')).toBe('var(--rc-color-surface-container-high)');
  expect(children.get('--b3-border-radius-b')).toBe(properties(m3).get('--b3-border-radius-b'));
  expect(children.get('--b3-theme-surface')).toBe(properties(shared).get('--b3-theme-surface'));
  expect(properties(m3 + ' .b3-select').get('--b3-theme-surface')).toBe('var(--rc-color-surface-container)');
  expect(properties(m3 + ' .b3-switch').get('--b3-border-radius-b')).toBe('var(--rc-shape-corner-full)');
});

it('非文档页签、增强滑块与次级按钮的水波纹各自限定映射条件', () => {
  for (const scope of ['.layout-tab-bar:not(#layouts .layout-tab-bar)', '.protyle .layout-tab-bar']) {
    const item = properties(m3 + ' ' + scope + ' .item');
    expect(item.get('--b3-ui-tab-min-height')).toBe('48px');
    expect(item.get('--b3-ui-tab-margin')).toBe('0');
    expect(item.has('min-height') || item.has('transition')).toBe(false);
  }
  expect(properties(m3 + ' .b3-slider').has('--b3-border-radius')).toBe(false);
  expect(properties(m3 + ' .b3-slider.theme-slider--enhanced').get('--b3-border-radius')).toBe('0px');
  const button = m3 + ' .b3-button--secondary';
  expect(properties(button).has('--b3-list-hover')).toBe(false);
  expect(properties(button + '.theme-ripple-host').get('--b3-list-hover')).toBe('var(--b3-theme-surface-lighter)');
});

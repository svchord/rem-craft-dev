import { expect, it } from 'vitest';
import { coverage, extra, slots } from './audit-host';
import { m3, shared, fluent, scopeOf } from './style-scope';
import { css, properties, rules } from './theme-css';
import { declarations } from './tokens/helpers';

const bridge = declarations.filter(({ name }) => /^--b3-(?!ui-)/.test(name));
const gradient = '--b3-body-background-gradient';
const colors = bridge.filter(({ name }) => slots.has(name));
const common = colors.filter(({ selector }) => selector === shared);

it('共享映射只计入参与的风格，Fluent 不接收依赖 Material 的变量', () => {
  const material = coverage(css);
  const other = coverage(css, 'fluent');
  expect(material.common).toEqual(other.common);
  expect(material.common.size).toBe(77);
  expect(common).toHaveLength(52);
  expect([...other.root].filter((name) => !other.common.has(name)).sort()).toEqual([
    '--b3-body-background',
    '--b3-mask-background',
  ]);
  expect([...other.local].sort()).toEqual(['--b3-theme-on-background', '--b3-tooltips-link-color']);
  const links = [
    ['.treeItem > a', '--b3-theme-on-background', 'var(--b3-theme-primary)'],
    ['.tooltip a', '--b3-tooltips-link-color', 'var(--b3-theme-primary)'],
  ];
  const local: string[] = [];
  for (const rule of rules) {
    for (const selector of rule.selectors) {
      const scope = scopeOf(selector);
      if (!scope?.styles.includes('fluent') || !scope.rest.trim()) continue;
      rule.walkDecls(/^--b3-/, ({ prop }) => {
        local.push(scope.rest.trim() + ' ' + prop);
      });
    }
  }
  expect(local.sort()).toEqual(links.map(([part, name]) => part + ' ' + name).sort());
  for (const [part, name, value] of links) {
    expect(properties(shared + ' ' + part).get(name)).toBe(value);
  }
  expect(coverage(css, 'shadcn').root.size).toBe(0);
});

it('M3 根节点显式覆盖全部内置颜色和布局，局部变量不能用根节点占位', () => {
  const { root, local } = coverage(css);
  expect(slots.size).toBe(149);
  expect([...slots].filter((slot) => !root.has(slot))).toEqual([]);
  expect(root.has('--sidebar-width')).toBe(true);
  expect([...root].filter((name) => name.startsWith('--b3-ui-'))).toHaveLength(31);
  expect([...root].filter((name) => name.startsWith('--b3-') && !extra.has(name))).toHaveLength(246);
  expect([...local].filter((name) => !root.has(name) && !extra.has(name))).toHaveLength(47);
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

it('水波纹只替代 overlay 按钮的指针反馈，键盘焦点仍使用状态色', () => {
  const tint = '--b3-button-overlay-tint';
  const entries = declarations.filter(({ name }) => name === tint);
  const valueFor = (suffix: string) => entries.find(({ selector }) => selector.endsWith(suffix))?.value;
  expect(valueFor(':hover')).toBe('var(--b3-button-overlay-hover)');
  expect(valueFor(':active')).toBe('var(--b3-button-overlay-active)');
  expect(entries.some(({ selector }) => selector.includes(':focus-visible,'))).toBe(true);
  expect(valueFor('.theme-ripple-host:not(:focus-visible)')).toBe('transparent');
  expect(properties(m3).get('--b3-button-shadow')).toBe('none');
  for (const variant of ['outline', 'secondary']) {
    const button = m3 + ' .b3-button--' + variant + ':hover:not(:disabled,[aria-disabled=true],:active,:focus-visible)';
    expect(properties(button).has('box-shadow')).toBe(false);
  }
});

it('按钮颜色直连宿主按钮变量，不再沿用内置主题的固定蓝色', () => {
  const root = properties(shared);
  expect(root.get('--b3-button-background')).toBe('var(--rc-color-primary)');
  expect(root.get('--b3-button-text-color')).toBe('var(--rc-color-primary)');
  expect(root.get('--b3-button-white-color')).toBe('var(--rc-color-primary)');
  expect(root.get('--b3-button-outline-color')).toBe('var(--b3-theme-primary-text)');
  expect(root.get('--b3-button-hover')).toBe('var(--b3-theme-primary-lightest)');
  expect(root.get('--b3-button-active')).toBe('var(--b3-theme-primary-lighter)');
  const button = properties(m3 + ' .b3-button');
  expect(button.has('--b3-button-background')).toBe(false);
  expect(button.has('--b3-button-text-color')).toBe(false);
  expect(button.has('--b3-button-white-color')).toBe(false);
  expect(button.get('--b3-button-outline-color')).toBe('var(--rc-color-on-secondary-container)');
  expect(button.get('--b3-button-outline-shadow')).toBe('none');
  expect(button.get('--b3-button-outline-hover-shadow')).toBe('none');
  expect(button.get('--b3-button-hover')).toBe('transparent');
  expect(button.get('--b3-button-active')).toBe('transparent');
  expect(properties(m3 + ' .b3-button--outline:not(:disabled)').get('--b3-theme-primary-text')).toBe(
    'var(--rc-color-on-secondary-container)'
  );
  expect(properties(m3 + ' .b3-button--remove:disabled').get('--b3-theme-error-text')).toBe('var(--b3-theme-error)');
});

it('3.9.1 新增宿主变量按共享语义和 M3 场景分层映射', () => {
  const root = properties(shared);
  for (const [name, value] of Object.entries({
    '--b3-theme-primary-text': 'var(--rc-color-primary)',
    '--b3-theme-error-text': 'var(--rc-color-error)',
    '--b3-toolbar-emphasis': 'var(--rc-color-on-surface)',
    '--b3-field-hover-border-color': 'var(--b3-border-color)',
    '--b3-focus-color': 'var(--rc-color-secondary)',
    '--b3-focus-shadow-color': 'color-mix(in oklab, var(--rc-color-secondary) 38%, transparent)',
    '--b3-list-focus': 'var(--b3-list-hover)',
    '--b3-config-description': 'var(--rc-color-on-surface-variant)',
    '--b3-config-divider': 'var(--b3-border-color)',
    '--b3-snackbar-background': 'var(--b3-tooltips-background)',
    '--b3-snackbar-color': 'var(--b3-theme-on-primary)',
    '--b3-snackbar-error': 'var(--b3-theme-on-primary)',
    '--b3-search-mark-background': 'var(--b3-protyle-inline-mark-background)',
    '--b3-av-grid-line': 'var(--b3-theme-surface-lighter)',
    '--b3-embed-border-color': 'var(--b3-theme-on-surface-light)',
    '--b3-bq-border-color': 'var(--b3-theme-surface-lighter)',
  })) {
    expect(root.get(name), name).toBe(value);
  }
  const m3Root = properties(m3);
  expect(m3Root.get('--b3-select-arrow')).toBe('none');
  expect(m3Root.get('--b3-av-chart-colors')?.split(/\s+/)).toHaveLength(8);
  expect(properties(m3 + ' .b3-snackbar__content').get('--b3-snackbar-color')).toBe('var(--b3-theme-on-primary)');
  expect(properties(m3 + ' .b3-snackbar__content').get('--b3-snackbar-error')).toBe('var(--b3-snackbar-color)');
  expect(properties(m3 + ' .b3-menu__item--selected').get('--b3-theme-primary-text')).toBe(
    'var(--rc-color-on-secondary-container)'
  );
  expect(properties(m3 + ' .b3-menu.theme-select-host-menu .b3-list').get('--b3-list-focus')).toBe('transparent');
  expect(properties(m3 + ' .dock__item--active').get('--b3-list-focus')).toBe('var(--b3-toolbar-hover)');
  expect(properties(m3 + ' .toolbar__item--active').get('--b3-list-focus')).toBe('var(--b3-toolbar-hover)');
});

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

it('已由宿主提供的属性不在组件中重复声明', () => {
  for (const [selector, props] of Object.entries({
    '.dock': ['width', 'display', 'flex-direction'],
    '.dock__item': ['margin', 'padding', 'display', 'border-radius'],
    '.b3-menu': ['padding', 'border-radius', 'box-shadow'],
    '.b3-menu__submenu': ['border-radius', 'box-shadow'],
    '.b3-menu:not(.b3-menu--fullscreen) .b3-menu__item': ['font-size', 'line-height'],
    '.b3-menu--fullscreen.b3-menu--sheet .b3-menu__item': ['background-color'],
    '#menu .mobile-main-menu__groups .b3-menu__item': ['background-color'],
    '.b3-menu--fullscreen .b3-menu__submenu': ['background-color', 'box-shadow', 'border-radius'],
    '.b3-dialog__container': ['box-shadow', 'border-radius', 'background-color'],
    '.b3-dialog__scrim': ['background-color'],
    '.b3-dialog__header': ['padding-left', 'padding-top', 'padding-bottom'],
    '.b3-dialog__content': ['padding-left', 'padding-top', 'padding-bottom'],
    '.b3-dialog__action': ['padding-left', 'padding-top', 'padding-bottom'],
    '.b3-dialog__progress': ['color', 'height'],
    '.b3-dialog__progressbar': ['background-color', 'border-radius'],
    '.b3-loading': ['color'],
    '.b3-button': ['background-color', 'color', 'border-radius'],
    '.b3-button--secondary': ['background-color', 'color'],
    '.b3-button--big': ['background-color', 'color'],
    '.b3-button--text': ['color'],
    '.b3-button--progress': ['background-color', 'color'],
    '.b3-button:disabled': ['box-shadow'],
    '.b3-text-field:disabled': ['color', 'outline-color'],
    '.b3-select:disabled': ['color', 'background-color'],
    '.b3-menu__item--selected': ['background-color'],
    '.b3-menu:not(.b3-menu--fullscreen) .b3-menu__separator': ['background-color'],
    '.b3-chip': ['color', 'background-color', 'transition', 'border-radius'],
    '.b3-text-field': [
      'outline',
      'outline-width',
      'outline-color',
      'outline-offset',
      'color',
      'background-color',
      'border-radius',
    ],
    '.b3-select': ['color', 'background-color', 'border-radius'],
    '.b3-switch': ['background-color', 'border-color', 'border-radius'],
    '.b3-switch:disabled': ['background-color', 'border-color'],
    '.b3-switch:disabled:not(:checked)::after': ['background-color'],
    '.b3-switch:checked': ['background-color', 'border-color'],
    '.b3-switch::after': ['background-color', 'position', 'top', 'border-radius'],
    '.b3-switch:checked::after': ['background-color'],
    '.b3-switch::before': ['position', 'top', 'border-radius', 'background-color'],
    '.config__side .b3-list-item': ['margin-top', 'margin-bottom'],
    '.b3-dialog[data-theme-dialog-id=recent-docs] .b3-dialog__header': ['padding-bottom'],
  })) {
    const values = properties(m3 + ' ' + selector);
    expect(
      props.filter((prop) => values.has(prop)),
      selector
    ).toEqual([]);
  }
  for (const status of ['error', 'warning', 'info', 'success']) {
    const selector = m3 + ' .b3-button--' + status;
    const values = properties(selector);
    expect(values.has('color') || values.has('background-color'), selector).toBe(false);
    const disabled = properties(selector + ':disabled');
    expect(disabled.get('--b3-card-' + status + '-color')).toContain('var(--rc-color-on-surface) 38%');
    expect(disabled.get('--b3-card-' + status + '-background')).toContain('var(--rc-color-on-surface) 10%');
    expect(disabled.has('color') || disabled.has('background-color'), selector).toBe(false);
    expect(properties(selector + ':focus-visible:not(:disabled)').get('background-color')).toContain(
      'var(--rc-' + (status === 'error' ? 'color-' : '') + status + '-container)'
    );
  }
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

it('字体菜单由选项内容区绘制状态层，普通列表仍沿用宿主高亮', () => {
  expect(properties(m3 + ' .b3-menu.theme-select-host-menu .b3-list').get('--b3-list-hover')).toBe('transparent');
  expect(properties(m3 + ' .b3-menu .b3-list').get('--b3-list-hover')).not.toBe('transparent');
  const field = properties(m3 + ' .theme-select-host-field--editable>.b3-select:focus:not(:active)');
  expect(field.get('background-color')).toContain('var(--rc-color-surface-container)');
});

it('禁用态保持下拉箭头和分层透明度，子菜单不继承父项的选中底色', () => {
  const select = properties(m3 + ' .b3-select:disabled');
  const trigger = properties(m3).get('--b3-select-background')!;
  expect(select.get('--b3-select-background')).toBe(
    trigger.replace('var(--rc-color-surface-container)', 'var(--b3-theme-surface)')
  );
  expect(select.get('--b3-theme-surface')).toContain('4%');
  expect(select.get('--b3-theme-on-background')).toContain('38%');
  expect(properties(m3 + ' .b3-text-field:disabled').get('--b3-border-color')).toContain('12%');
  for (const name of ['--b3-button-shadow', '--b3-button-active-shadow']) {
    expect(properties(m3 + ' .b3-button:disabled').get(name)).toBe('none');
  }
  const selected = properties(m3 + ' .b3-menu__item--selected');
  expect(selected.get('--b3-menu-background')).toBe('var(--rc-color-secondary-container)');
  expect(selected.get('--b3-list-hover')).toBe('var(--b3-menu-background)');
  expect(properties(m3 + ' .b3-menu--fullscreen .b3-menu__item--selected').get('--b3-theme-background')).toBe(
    'var(--b3-menu-background)'
  );
  const children = properties(m3 + ' :where(.b3-menu__item--selected > *)');
  for (const name of ['--b3-menu-background', '--b3-list-hover', '--b3-theme-background']) {
    expect(children.get(name)).toBe(properties(shared).get(name));
  }
});

it('Chip 默认和选中颜色让出语义变体，组内仍保留颜色过渡', () => {
  const chip = m3 + ' .b3-chip';
  const variants = ['primary', 'info', 'warning', 'error', 'success'].map((name) => '.b3-chip--' + name);
  for (const variant of variants) {
    const values = properties(m3 + ' ' + variant);
    expect(values.get('outline-width'), variant).toBe('0px');
    expect(values.has('color') || values.has('background-color'), variant).toBe(false);
  }
  const guard = ':not(:where(' + variants.join(', ') + '))';
  expect(properties(chip).get('--b3-list-hover')).toBe('transparent');
  for (const [part, role] of [
    ['--current' + guard, 'primary'],
    ['--secondary', 'secondary'],
  ]) {
    const values = properties(chip + part);
    expect(values.get('--b3-theme-' + role)).toBe('var(--rc-color-secondary-container)');
    expect(values.get('--b3-theme-on-' + role)).toBe('var(--rc-color-on-secondary-container)');
    expect(values.has('background-color') || values.has('color')).toBe(false);
  }
  expect(properties(m3 + ' .b3-chips .b3-chip').get('transition')).toBe(
    'var(--b3-color-transition),var(--b3-background-transition)'
  );
  for (const child of ['.b3-chip--primary', '.b3-button--progress']) {
    expect(properties(m3 + ' .b3-snackbar__content ' + child).get('--b3-theme-on-primary')).toBe(
      'var(--rc-color-on-primary)'
    );
  }
});

it('保留宿主绕过普通映射的只读菜单、折叠按钮、开关和输入框状态', () => {
  const menu = m3 + ' .b3-menu:not(.b3-menu--fullscreen)';
  expect(properties(menu).get('--b3-font-size')).toBe('var(--rc-typescale-label-large-size)');
  expect(properties(menu + ' .b3-menu__item--readonly').get('line-height')).toBe(
    properties(m3).get('--b3-ui-menu-height')
  );
  expect(properties(menu + ' .b3-menu__submenu--row .b3-menu__item').get('padding-top')).toBe('6px');
  expect(properties(m3 + ' .b3-button--text.history__compare-fold').get('--b3-theme-on-surface')).toBe(
    'var(--b3-theme-primary)'
  );
  const hover = '--b3-switch-checked-hover';
  expect(properties(shared).get(hover)).toBe('var(--rc-color-primary-container)');
  for (const part of ['.b3-switch:not(label *)', 'body:is(.body--android, .body--ios, .body--harmony) .b3-switch']) {
    expect(properties(m3 + ' ' + part).get(hover), part).toBe('var(--b3-switch-checked)');
  }
  expect(properties(m3 + ' .b3-switch:disabled:not(:checked)::after').get('--b3-switch-thumb')).toContain('38%');
  expect(properties(m3 + ' .b3-switch:disabled').get('--b3-switch-background')).toContain('12%');
  expect(
    properties(m3 + ' .b3-text-field:focus:not(:where(.av__template-editor .custom-attr *))').get('--b3-focus-color')
  ).toBe('var(--b3-border-color)');
  expect(
    properties(m3 + ' .b3-text-field:focus:not(:where(.av__template-editor .custom-attr *))').has(
      '--b3-theme-primary-light'
    )
  ).toBe(false);
  expect(properties(m3 + ' .b3-text-field').get('--b3-field-hover-border-color')).toBe('var(--b3-border-color)');
  expect(properties(m3 + ' .av__views .b3-text-field').get('transition')).toBe(
    'var(--b3-width-transition),box-shadow var(--ts-motion-fast-spatial)'
  );
  const link = properties(shared + ' a');
  expect(link.has('color')).toBe(false);
  expect(link.get('text-decoration')).toBe('none');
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

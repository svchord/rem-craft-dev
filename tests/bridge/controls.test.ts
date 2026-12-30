import { expect, it } from 'vitest';
import { m3, shared } from '../style-scope';
import { properties } from '../theme-css';
import { declarations } from '../tokens/helpers';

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
  expect(m3Root.get('--b3-select-arrow')).toContain('conic-gradient(');
  expect(m3Root.get('--b3-select-background')).toContain('var(--b3-select-arrow)');
  expect(m3Root.get('--b3-button-outline-shadow')).toContain('var(--rc-color-outline)');
  expect(m3Root.get('--b3-button-outline-hover-shadow')).toContain('var(--rc-color-primary)');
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

export const styleNames = ['m3', 'fluent', 'shadcn'] as const;
const registeredStyles = new Set<string>(styleNames);

// 缺省时插件省略属性。宿主始终写入的属性不设置 absent。
export const options: Record<string, { attribute: string; absent?: string }> = {
  style: { attribute: 'data-rc-style', absent: 'm3' },
  'color-scheme': { attribute: 'data-rc-color-scheme', absent: 'gm3' },
  'app-background': { attribute: 'data-rc-app-background', absent: 'primary' },
  'side-background': { attribute: 'data-rc-side-background', absent: 'surface-container' },
  'side-merge': { attribute: 'data-rc-side-merge', absent: 'on' },
  'scroll-hide': { attribute: 'data-rc-scroll-hide', absent: 'on' },
  'topbar-logo': { attribute: 'data-rc-topbar-logo', absent: 'off' },
  'tab-style': { attribute: 'data-ts-tab-style', absent: 'chrome' },
  // dock-anim 由功能实例挂载时写入，未安装插件时没有该属性。
  'dock-anim': { attribute: 'data-ts-dock-anim', absent: 'off' },
  'theme-mode': { attribute: 'data-theme-mode' },
};

export function optionSelector(name: string, value: string): string {
  if (!Object.hasOwn(options, name)) throw new Error('未登记的选项 ' + name);
  const { attribute, absent } = options[name];
  const values = value.split('+');
  if (name !== 'style' && values.length !== 1) throw new Error('只有 style 可以组合风格');
  if (name === 'style' && (new Set(values).size !== values.length || values.some((v) => !registeredStyles.has(v)))) {
    throw new Error('风格未登记或重复 ' + value);
  }
  const selectors = values.map((v) => (absent === v ? `:not([${attribute}])` : `[${attribute}="${v}"]`));
  return selectors.length === 1 ? selectors[0] : `:is(${selectors.join(',')})`;
}

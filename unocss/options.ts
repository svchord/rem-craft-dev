// 缺省时插件省略属性。宿主始终写入的属性不设置 absent。
export const options: Record<string, { attribute: string; absent?: string }> = {
  style: { attribute: 'data-rc-style', absent: 'm3' },
  'color-scheme': { attribute: 'data-rc-color-scheme', absent: 'gm3' },
  'app-background': { attribute: 'data-rc-app-background', absent: 'primary' },
  'side-background': { attribute: 'data-rc-side-background', absent: 'surface-container' },
  'side-merge': { attribute: 'data-rc-side-merge', absent: 'on' },
  'scroll-hide': { attribute: 'data-rc-scroll-hide', absent: 'on' },
  'tab-style': { attribute: 'data-ts-tab-style', absent: 'chrome' },
  // dock-anim 由功能实例挂载时写入，未安装插件时没有该属性。
  'dock-anim': { attribute: 'data-ts-dock-anim', absent: 'off' },
  'theme-mode': { attribute: 'data-theme-mode' },
};

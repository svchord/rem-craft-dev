/**
 * 选项维度的默认值——属于样式契约，不是运行时数据。
 *
 * 默认值决定 opt:<name>:<默认值>: 编译成 :not([<prefix><name>])（属性缺失即默认），
 * 其余值编译成 [<prefix><name>="<value>"]。这份知识只影响选择器生成，
 * 所以放在构建层，不读 public/theme-setting.json——那个文件是插件的运行时数据，
 * 主题可以完全没有它。
 *
 * 维度分两个归属：
 * - 主题自己的维度（data-rc-*）：默认值由 applier 不写属性来表达。
 * - 插件拥有的维度（data-ts-*）：主题只读不写，属性由插件的内置设置写入。
 *   两者在变体链上完全等价，所以可以自由组合：opt:style:m3:tab-style:classic:
 */
export const THEME_PREFIX = 'data-rc-';
export const PLUGIN_PREFIX = 'data-ts-';

/** 主题自己的维度。 */
export const OPTION_DEFAULTS = {
  style: 'm3',
  'side-background': 'surface-container',
  'side-merge': 'on',
  'scroll-hide': 'on',
} as const;

/**
 * 插件拥有的维度。主题不写入这些属性，只按它们分支。
 *
 * 插件可能没装：那时属性不存在，等于默认值，主题按 chrome 走——和「插件装了但
 * 用户没改过」完全一致，不需要额外的「插件是否存在」判断。
 */
export const PLUGIN_OPTION_DEFAULTS = {
  'tab-style': 'chrome',
  /* 默认 off：属性缺失表示插件没装或开关没开，主题就不该套用这套过渡。
     和 tab-style 的 chrome 默认不同——那个是「插件装了就是 chrome」，
     这个是「必须显式开启才有」。 */
  'dock-anim': 'off',
} as const;

/** 全部维度及其属性前缀，供变体生成器逐项解析。 */
export const OPTION_PREFIXES: Record<string, string> = {
  ...Object.fromEntries(Object.keys(OPTION_DEFAULTS).map((name) => [name, THEME_PREFIX])),
  ...Object.fromEntries(Object.keys(PLUGIN_OPTION_DEFAULTS).map((name) => [name, PLUGIN_PREFIX])),
};

export type OptionName = keyof typeof OPTION_DEFAULTS | keyof typeof PLUGIN_OPTION_DEFAULTS;

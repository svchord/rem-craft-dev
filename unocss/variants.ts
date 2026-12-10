/*
 * 变体维度注册表：匹配一段前缀 → 生成选择器前缀。
 *
 * 选项的默认值等同于「没有该属性」，所以 opt:<name>:<默认值>: 走 :not([data-rc-<name>])。
 * 默认值来自 unocss/options.ts（构建期契约）。
 */
export interface Dimension {
  /** 必须有一个名为 rest 的捕获组，内容是这一层之后剩余的 utility。 */
  pattern: RegExp;
  build(match: RegExpMatchArray): ((selector: string) => string) | null;
}

/**
 * `body:` 变体取值的映射表。
 *
 * 宿主把状态写成 `body--<name>` 的 class，直接暴露给调用点有三个问题：
 * 名字长（body:not-toolbar-hide: 双重否定）、和实现细节耦合、组语义（桌面/移动）
 * 在类名里看不出来。这里统一成一张表，调用点只写左边那列。
 *
 * 值可以是多个 class——平台组会展开成三个，它们由宿主互斥地挂载。
 * 未登记的取值不在这里兜底：build 返回 null，UnoCSS 会报未知 utility，
 * 比静默生成一个永不命中的选择器好排查。
 */
export const BODY_STATES: Record<string, readonly string[]> = {
  /** 平台组：桌面三平台。 */
  desktop: ['windows', 'linux', 'mac'],
  /** 平台组：移动三端。 */
  mobile: ['android', 'ios', 'harmony'],
  /** 顶栏融合开启（宿主把工具栏并进标题栏）。 */
  merged: ['toolbar-hide'],
  /** 全屏。 */
  fullscreen: ['fullscreen'],
  /** 触摸输入（移动端软键盘场景）。 */
  touch: ['touch-input'],
};

export function createDimensionVariants(
  optionDefaults: Record<string, string>,
  prefixes: Record<string, string>,
  alwaysPresent: ReadonlySet<string> = new Set()
) {
  /**
   * 单条件片段（不含 :root），多条件时拼成复合选择器。
   * 维度可能属于主题（data-rc-*）或插件（data-ts-*），前缀由调用方逐项给出。
   */
  const optionCondition = (name: string, value: string): string => {
    const attribute = (prefixes[name] ?? 'data-rc-') + name;
    /* 宿主始终写着的属性（data-theme-mode）默认值也在属性里，不能化简成 :not()。 */
    if (alwaysPresent.has(name)) return '[' + attribute + '="' + value + '"]';
    return optionDefaults[name] === value ? ':not([' + attribute + '])' : '[' + attribute + '="' + value + '"]';
  };

  // opt: 只认已登记的维度名，否则会把 p:mobile: 当成第二对条件吞掉。
  const optionNames = Object.keys(optionDefaults).join('|');

  const dimensions: Dimension[] = [
    {
      /* 宿主挂在 body 上的 class 条件，取值查 BODY_STATES。
       *
       * 产物一律是 body 的**后代**选择器（和 opt: 的复合选择器不同：body 是 html
       * 的子元素，条件不可能和 :root 合到同一个元素上）。
       *
       * not- 前缀取反：body:not-merged:。用语义名（merged）而不是双重否定的
       * 类名拼写（not-toolbar-hide），调用点读起来就是"未融合"这个意思。 */
      pattern: /^body:(not-)?([a-z][a-z0-9-]*):(?<rest>.+)$/,
      build(match) {
        const negated = match[1] === 'not-';
        const value = match[2] as string;
        const names = BODY_STATES[value];
        /* 未登记的取值返回 null，让 UnoCSS 报未知 utility。若兜底成"原样当 class 名"，
         * 拼错（body:mergd:）会静默生成一个永不命中的选择器，和本仓库其它守卫
         * 的口径一致：宁可构建失败，也不要产物里躺着不生效的规则。 */
        if (names === undefined) return null;
        const classes = names.map((name) => 'body--' + name);
        /* 取反要逐个 :not()，不能写成 :not(:is(...))：宿主不会同时挂多个平台
         * class，逐个写更贴近实际结构，也避免 :is 在取反时的优先级歧义。 */
        const condition = negated
          ? classes.map((cls) => 'body:not(.' + cls + ')').join('')
          : classes.length === 1
            ? 'body.' + classes[0]
            : ':is(' + classes.map((cls) => 'body.' + cls).join(', ') + ')';
        return (selector) => condition + ' ' + selector;
      },
    },
    {
      // 链式多条件：opt:a:x:b:y: 表示两个条件同时成立。
      // 条件都在同一个 <html> 上，必须拼复合选择器；后代链永不命中。
      pattern: new RegExp('^opt:((?:(?:' + optionNames + '):[a-z0-9-]+:)+)(?<rest>.+)$'),
      build(match) {
        const pairs = (match[1] as string).split(':').filter(Boolean);
        // 条件都在同一个 <html> 上，必须拼复合选择器；后代链永不命中。
        const conditions: string[] = [];
        for (let i = 0; i + 1 < pairs.length; i += 2) {
          conditions.push(optionCondition(pairs[i], pairs[i + 1]));
        }
        const prefix = ':root' + conditions.join('');
        return (target: string) => prefix + ' ' + target;
      },
    },
  ];

  return dimensions.map(({ pattern, build }) => (matcher: string) => {
    const match = matcher.match(pattern);
    if (!match) return matcher;
    const selector = build(match);
    if (!selector) return matcher;
    const rest = match.groups?.['rest'];
    if (!rest) return matcher;
    return { matcher: rest, selector };
  });
}

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, presetIcons, presetWind3, transformerDirectives, transformerVariantGroup } from 'unocss';
import { theme } from './unocss/theme';
import {
  ALWAYS_PRESENT_OPTIONS,
  HOST_OPTION_DEFAULTS,
  HOST_PREFIXES,
  OPTION_DEFAULTS,
  OPTION_PREFIXES,
  PLUGIN_OPTION_DEFAULTS,
} from './unocss/options';
import { createDimensionVariants } from './unocss/variants';

/** 主题维度与插件维度合成一张表：变体链不区分归属，只关心「有哪些维度、默认值是什么」。 */
const ALL_OPTION_DEFAULTS: Record<string, string> = {
  ...OPTION_DEFAULTS,
  ...PLUGIN_OPTION_DEFAULTS,
  ...HOST_OPTION_DEFAULTS,
};

const ALL_OPTION_PREFIXES: Record<string, string> = { ...OPTION_PREFIXES, ...HOST_PREFIXES };

/* UnoCSS 构建期生成器：theme key 全部来自 --rc-* 契约。 */
export default defineConfig({
  presets: [
    // 不引入 preflight/reset：思源 base.css 已有自己的重置。
    // dark: 变体映射到思源的 html 属性（主题不使用 .dark class）。
    presetWind3({
      dark: { dark: '[data-theme-mode="dark"]', light: '[data-theme-mode="light"]' },
    }),
    // 图标用 Iconify 的 Material Symbols 数据生成，不再手写 data URL。
    // mask 模式只留 alpha，颜色由 currentColor 决定，能跟主题色走；
    // layer 必须是 default：放在 icons 层时 @apply 拿不到规则，图标会静默不渲染。
    presetIcons({ mode: 'mask', scale: 1, layer: 'default' }),
  ],
  transformers: [transformerDirectives(), transformerVariantGroup()],
  variants: createDimensionVariants(
    assertDimensionsDeclared(ALL_OPTION_DEFAULTS),
    ALL_OPTION_PREFIXES,
    ALWAYS_PRESENT_OPTIONS
  ),
  content: {
    filesystem: ['src/**/*.scss', 'src/**/*.css'],
    pipeline: { include: [/.(scss|css)$/] },
  },
  theme,
});

/**
 * 源码用到的每个 opt:<name>: 都必须在 OPTION_DEFAULTS 或 PLUGIN_OPTION_DEFAULTS 里登记。
 * 未登记的维度会编译成 [data-rc-<name>="..."]，而 applier 对默认值不写属性，
 * 这类选择器永不命中——样式静默全灭，构建却仍然成功。
 */
function assertDimensionsDeclared<T extends Record<string, string>>(defaults: T): T {
  const used = new Set<string>();
  const scan = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = resolve(dir, entry.name);
      if (entry.isDirectory()) {
        scan(path);
        continue;
      }
      if (!/\.(scss|css)$/.test(entry.name)) continue;
      /* opt: 后可跟多对 name:value:（如 opt:a:x:b:y:），逐对收集。
       *
       * body 是**独立变体前缀**，不是选项维度：它的值不来自 options.ts，而是
       * 平台组名或宿主 body class。混在 opt: 的链里时会被当成维度对扫出来
       * （body:not-toolbar-hide: → 维度 "body"），误报未登记。
       * 这里按名字跳过；取值校验在 variants.ts 的 pattern 里。 */
      const VARIANT_PREFIXES = new Set(['body']);
      for (const block of readFileSync(path, 'utf8').matchAll(/opt:((?:[a-z0-9-]+:[a-z0-9-]+:)+)/g)) {
        const pairs = block[1].split(':').filter(Boolean);
        for (let i = 0; i < pairs.length; i += 2) {
          if (!VARIANT_PREFIXES.has(pairs[i])) used.add(pairs[i]);
        }
      }
    }
  };
  scan(resolve(process.cwd(), 'src'));

  const unknown = [...used].filter((name) => !(name in defaults));
  if (unknown.length) {
    throw new Error(`opt: 维度 ${unknown.join('、')} 没有在 unocss/options.ts 登记默认值`);
  }
  return defaults;
}

/**
 * theme-setting.json 是可选运行时数据；存在时其 default 必须与上面的契约一致，
 * 否则插件显示的值和 CSS 认定的默认态会错位（选了默认值却套上另一套样式）。
 * 主题不带这个文件时直接跳过。
 */
function assertConfigAgrees(defaults: Record<string, string>): void {
  const file = resolve(process.cwd(), 'public/theme-setting.json');
  if (!existsSync(file)) return;
  type RawGroup = { items?: Array<Record<string, unknown>> };
  type RawTab = { groups?: RawGroup[] };
  const raw = JSON.parse(readFileSync(file, 'utf8')) as { tabs?: RawTab[] };
  for (const tab of raw.tabs ?? []) {
    for (const group of tab.groups ?? []) {
      for (const item of group.items ?? []) {
        const apply = item['apply'];
        if (!apply || typeof apply !== 'object') continue;
        const rule = apply as Record<string, unknown>;
        if (rule['kind'] !== 'attribute' || typeof rule['name'] !== 'string') continue;
        const name = rule['name'].replace(/^data-rc-/, '');
        if (!(name in defaults)) continue;
        const value = item['type'] === 'switch' ? (item['default'] ? 'on' : 'off') : item['default'];
        if (value !== defaults[name]) {
          throw new Error(
            `theme-setting.json 里 ${name} 的默认值是 ${String(value)}，与 unocss/options.ts 的 ${defaults[name]} 不一致`
          );
        }
      }
    }
  }
}

assertConfigAgrees(ALL_OPTION_DEFAULTS);

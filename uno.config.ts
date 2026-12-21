import { readFileSync, globSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, presetIcons, presetWind3, transformerDirectives, transformerVariantGroup } from 'unocss';
import { theme } from './unocss/theme';
import { options, optionSelector, styleNames } from './unocss/options';
import { dimensionVariant } from './unocss/variants';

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
  variants: [dimensionVariant],
  content: {
    filesystem: ['src/**/*.scss', 'src/**/*.css'],
    pipeline: { include: [/\.s?css$/] },
  },
  theme,
});

// UnoCSS 会静默忽略无法识别的变体，必须在编译前报告路径。
for (const file of globSync('src/**/*.{scss,css}')) {
  const source = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
  for (const [, chain] of source.matchAll(/opt:((?:[a-z0-9-]+:[a-z0-9+-]+:)+)/g)) {
    for (const [, name, value] of chain.matchAll(/([a-z0-9-]+):([a-z0-9+-]+):/g)) {
      if (name === 'body' || name === 'platform') break;
      try {
        optionSelector(name, value);
      } catch (error) {
        throw new Error(file + ' 中的 opt:' + chain + ' 无效', { cause: error });
      }
    }
  }
}

/**
 * theme-setting.json 是可选运行时数据；存在时其 default 必须与上面的契约一致，
 * 否则插件显示的值和 CSS 认定的默认态会错位（选了默认值却套上另一套样式）。
 * 主题不带这个文件时直接跳过。
 */
function assertConfigAgrees(): void {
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
        if (!rule['name'].startsWith('data-rc-')) continue;
        if (options[name]?.attribute !== rule['name']) throw new Error('未登记主题属性 ' + rule['name']);
        if (name === 'style' && Array.isArray(item.options)) {
          for (const choice of item.options) {
            if (!styleNames.includes(choice.value)) throw new Error('未登记主题风格 ' + choice.value);
          }
        }
        const value = item['type'] === 'switch' ? (item['default'] ? 'on' : 'off') : item['default'];
        if (value !== options[name].absent) {
          throw new Error(
            `theme-setting.json 里 ${name} 的默认值是 ${String(value)}，与 unocss/options.ts 的 ${options[name].absent} 不一致`
          );
        }
      }
    }
  }
}

assertConfigAgrees();

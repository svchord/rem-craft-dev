import { options, styleNames } from '../unocss/options.ts';

export type StyleName = (typeof styleNames)[number];
export const m3 = ':root:not([data-rc-style])';
export const fluent = ':root[data-rc-style=fluent]';
export const shared = ':root:is(:not([data-rc-style]),[data-rc-style=fluent])';

export const normalize = (selector: string) =>
  selector.replace(/=(['"])([\w-]+)\1\]/g, '=$2]').replace(/,\s+(?=\[data-rc-style|:not\(\[data-rc-style)/g, ',');

const branch = String.raw`:not\(\[data-rc-style\]\)|\[data-rc-style=[\w-]+\]`;
const prefix = new RegExp(`^:root(?::is\\(((?:${branch})(?:,(?:${branch}))+)\\)|(${branch}))`);

// 只识别位于根节点开头的风格条件，后代或 :has() 里的同名属性不能计入覆盖率。
export function scopeOf(selector: string) {
  const normalized = normalize(selector).replace(/^:where\((:root.+)\)$/, '$1');
  const match = normalized.match(prefix);
  if (!match) return undefined;
  const names = (match[1] ?? match[2])
    .split(',')
    .map((test) =>
      test === ':not([data-rc-style])' ? options.style.absent : test.slice('[data-rc-style='.length, -1)
    );
  const styles = styleNames.filter((name) => names.includes(name));
  if (styles.length !== names.length) return undefined;
  return { styles, rest: normalized.slice(match[0].length) };
}

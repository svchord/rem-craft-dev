import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/* 风格守卫检查。
 *
 * opt:style:m3: 是 UnoCSS 变体，只改写它紧跟的那一个 @apply 的选择器。
 * 裸 @apply 和裸声明都不会被带上条件，切到 fluent 后仍然生效——之前滑块的
 * 原生轨道就是因为 &::-webkit-slider-runnable-track 里的裸 @apply 被刷成透明。
 * 这里对已知的 M3 语义工具类做静态检查，防止再漏。 */

const componentsDir = join(import.meta.dirname, '..', 'src', 'components');

function scssFiles(): string[] {
  return readdirSync(componentsDir)
    .filter((name) => name.endsWith('.scss'))
    .map((name) => join(componentsDir, name));
}

/** M3 状态层工具类：只在 material 风格下有意义。 */
const M3_ONLY_UTILITIES = /\bbg-state-(hover|focus|pressed|dragged|disabled)-/;

describe('style guards', () => {
  /* 插件拥有的维度（data-ts-*）必须走变体链，不能手写复合选择器。
   * 手写版无法和 opt:style: 等维度组合，而且容易写成 :root[..] :root[..]（html html）
   * 或漏掉 :not() 默认分支——两种都是规则静默不命中。 */
  it('插件维度只经 opt: 变体引用，不手写属性选择器', () => {
    const violations: string[] = [];
    for (const file of scssFiles()) {
      readFileSync(file, 'utf8')
        .split('\n')
        .forEach((line, index) => {
          if (/^\s*\/\//.test(line) || /^\s*\*/.test(line)) return;
          if (/\[data-ts-[a-z-]+/.test(line)) violations.push(`${file}:${index + 1} ${line.trim()}`);
        });
    }
    expect(violations).toEqual([]);
  });

  it('M3 状态层工具类必须带 opt:style:m3:', () => {
    const violations: string[] = [];
    for (const file of scssFiles()) {
      const lines = readFileSync(file, 'utf8').split('\n');
      lines.forEach((line, index) => {
        if (!line.includes('@apply')) return;
        if (!M3_ONLY_UTILITIES.test(line)) return;
        if (line.includes('opt:style:m3:')) return;
        violations.push(`${file}:${index + 1} ${line.trim()}`);
      });
    }
    expect(violations).toEqual([]);
  });
});

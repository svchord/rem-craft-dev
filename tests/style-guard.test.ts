import { readFileSync } from 'node:fs';
import { styles } from './style-files';
import { describe, expect, it } from 'vitest';
import { rules } from './theme-css';

describe('style guards', () => {
  /* 插件拥有的维度（data-ts-*）必须走变体链，不能手写复合选择器。
   * 手写版无法和 opt:style: 等维度组合，而且容易写成 :root[..] :root[..]（html html）
   * 或漏掉 :not() 默认分支——两种都是规则静默不命中。 */
  it('插件维度与侧窗合并使用统一的变体或 mixin', () => {
    const violations: string[] = [];
    for (const file of styles) {
      readFileSync(file, 'utf8')
        .split('\n')
        .forEach((line, index) => {
          if (/^\s*\/\//.test(line) || /^\s*\*/.test(line)) return;
          if (/\[data-(?:ts-[a-z-]+|rc-side-merge)|\b(?:p|body):(?:not-)?(?:desktop|mobile):/.test(line))
            violations.push(`${file}:${index + 1} ${line.trim()}`);
        });
    }
    expect(violations).toEqual([]);
  });

  it('M3 状态层在工具类和 mixin 展开后都限定在 M3 风格内', () => {
    const selectors = rules
      .filter((rule) =>
        rule.nodes.some((node) => node.type === 'decl' && /var\(--rc-state-\w+-state-layer-opacity\)/.test(node.value))
      )
      .flatMap((rule) => rule.selectors);
    expect(selectors.length).toBeGreaterThan(0);
    expect(selectors.filter((selector) => !selector.includes(':root:not([data-rc-style])'))).toEqual([]);
  });
});

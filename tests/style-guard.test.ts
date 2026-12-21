import { readFileSync } from 'node:fs';
import { parse } from 'postcss';
import { compileString } from 'sass';
import { optionSelector, styleNames } from '../unocss/options';
import { dimensionVariant } from '../unocss/variants';
import { styles } from './style-files';
import { describe, expect, inject, it } from 'vitest';
import { css, properties, rules } from './theme-css';
import { fluent, m3, shared, normalize, scopeOf } from './style-scope';

describe('style guards', () => {
  it('Sass 和 UnoCSS 对单风格及组合风格的根条件一致', () => {
    for (const names of [...styleNames.map((s) => [s]), ['m3', 'fluent'], ['shadcn', 'fluent'], styleNames]) {
      const selector = normalize(':root' + optionSelector('style', names.join('+')));
      const mixin = '@include style.only(' + names.join(',') + ') { --example: 1; }';
      const result = compileString("@use 'src/mixins/style';" + mixin + '.example {' + mixin + '}', {
        loadPaths: ['.'],
      });
      const sheet = parse(result.css);
      for (const part of [selector, selector + ' .example']) {
        expect(properties(part, sheet).get('--example'), part).toBe('1');
      }
    }
  });

  it('同一局部选择器能同时声明共享映射和各风格独立的同名映射', () => {
    const result = compileString(
      `@use 'src/mixins/style';
      .panel {
        @include style.only(m3, fluent) { --b3-theme-background: var(--rc-color-primary); }
        @include style.only(m3) { --b3-border-radius: 12px; }
        @include style.only(fluent) { --b3-border-radius: 4px; }
      }`,
      { loadPaths: ['.'] }
    );
    const sheet = parse(result.css);
    const local = (scope: string) => [...properties(scope + ' .panel', sheet)];
    expect(local(shared)).toEqual([['--b3-theme-background', 'var(--rc-color-primary)']]);
    expect(local(m3)).toEqual([['--b3-border-radius', '12px']]);
    expect(local(fluent)).toEqual([['--b3-border-radius', '4px']]);
    expect(sheet.nodes.filter((node) => node.type === 'rule')).toHaveLength(3);
  });

  it('多风格 @apply 同时复用布局和颜色，其他维度仍在同一个 root 和 body 上', () => {
    const sheet = parse(inject('utilitiesCss'));
    const values = properties(shared + ' .rc-fixture', sheet);
    expect(values.get('display')).toBe('flex');
    expect(values.get('color')).toContain('var(--rc-color-primary)');
    const combined =
      ':root:is(:not([data-rc-style]),[data-rc-style=fluent],[data-rc-style=shadcn])' +
      ':not([data-rc-side-merge]) body:is(.body--android,.body--ios,.body--harmony).body--toolbar-hide .rc-fixture';
    expect(properties(combined, sheet).get('gap')).toBe('8px');
    expect(properties(combined, sheet).get('padding')).toBe('16px');
  });

  it('按钮焦点共享轮廓和颜色，M3 独立决定宽度，两种风格都沿用宿主的偏移量', () => {
    const target = ' .b3-button:focus-visible:not(:disabled)';
    const common = properties(shared + target);
    const material = properties(m3 + target);
    expect(common.get('outline-style')).toBe('solid');
    expect(common.get('outline-color')).toContain('var(--rc-color-secondary)');
    expect(material.get('outline-width')).toBe('3px');
    expect(common.has('outline-offset') || material.has('outline-offset')).toBe(false);
    expect([...common.keys()].filter((key) => material.has(key))).toEqual([]);
  });

  it('拒绝未知、重复和空的风格名，其他选项不接受风格并集', () => {
    for (const value of ['m3+oops', 'fluent+fluent', 'm3+', 'm3++fluent']) {
      expect(() => dimensionVariant('opt:style:' + value + ':flex')).toThrow();
    }
    for (const names of ['m3, unknown', 'm3, m3']) {
      expect(() =>
        compileString("@use 'src/mixins/style'; @include style.only(" + names + ') {}', { loadPaths: ['.'] })
      ).toThrow();
    }
    expect(() => dimensionVariant('opt:style:m3:style:fluent:flex')).toThrow();
    expect(() => dimensionVariant('opt:tab-style:classic+chrome:flex')).toThrow();
  });

  it('除 UnoCSS 基线外，每个有声明的选择器分支必须明确风格，关键帧名称隔离', () => {
    const violations = new Set<string>();
    css.walkAtRules('keyframes', (rule) => {
      expect(styleNames.some((style) => rule.params.startsWith('rc-' + style + '-'))).toBe(true);
    });
    for (const rule of rules) {
      if (rule.parent?.type === 'atrule' && rule.parent.name === 'keyframes') continue;
      const declarations = rule.nodes.filter((node) => node.type === 'decl');
      if (!declarations.length) continue;
      for (const selector of rule.selectors) {
        if (['*', '::before', '::after'].includes(selector) && declarations.every((d) => d.prop.startsWith('--un-')))
          continue;
        const scope = scopeOf(selector);
        if (!scope || /:root|data-rc-style|\bbody\b.*\sbody\b/.test(scope.rest)) violations.add(selector);
      }
    }
    expect([...violations]).toEqual([]);
  });

  it('每个参与风格独立提供规则所需的令牌，空风格不参与任何规则', () => {
    const roots = new Map(
      styleNames.map((style) => [style, properties(normalize(':root' + optionSelector('style', style)))])
    );
    const missing = new Set<string>();
    for (const rule of rules) {
      for (const selector of rule.selectors) {
        const scope = scopeOf(selector);
        if (!scope) continue;
        if (scope.styles.includes('shadcn')) missing.add(selector);
        rule.walkDecls(({ value }) => {
          for (const [, name] of value.matchAll(/var\(\s*(--(?:rc-|md-ref-|ts-)[\w-]+)/g)) {
            // 侧窗尺寸由插件在动画期间内联，无法从主题根节点读取。
            if (name === '--ts-dock-panel-size') continue;
            for (const style of scope.styles) {
              if (!roots.get(style)?.has(name)) missing.add(style + ' ' + selector + ' → ' + name);
            }
          }
        });
      }
    }
    expect([...missing]).toEqual([]);
  });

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
    expect(selectors.filter((selector) => scopeOf(selector)?.styles.join() !== 'm3')).toEqual([]);
  });
});

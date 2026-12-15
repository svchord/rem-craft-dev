import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { repoRoot } from './style-files';
import { declarations } from './tokens/helpers';

const bridge = declarations.filter(({ name }) => /^--b3-(?!ui-)/.test(name));
const gradient = '--b3-body-background-gradient';
const colors = bridge.filter(({ name }) => name !== gradient);

/** 10 个不接管的槽位：mindmap 6 条为 initial，protyle-inline 4 条为 inherit（§5.2）。 */
const EXCLUDED_SLOTS = [
  '--b3-mindmap-line-hover-color',
  '--b3-mindmap-line-selected-color',
  '--b3-mindmap-relation-hover-color',
  '--b3-mindmap-relation-selected-color',
  '--b3-mindmap-summary-hover-color',
  '--b3-mindmap-summary-selected-color',
  '--b3-protyle-inline-strong-color',
  '--b3-protyle-inline-em-color',
  '--b3-protyle-inline-u-color',
  '--b3-protyle-inline-s-color',
];

it('入口产物在根节点覆盖宿主颜色槽位各一次，跳过关键字并关闭背景渐变', () => {
  const slots = readFileSync(join(repoRoot, 'tests/fixtures/siyuan-color-slots.txt'), 'utf8').trim().split(/\s+/);
  // 保留重复项，否则重复声明和丢失槽位会被集合去重掩盖。
  expect([...colors.map(({ name }) => name), ...EXCLUDED_SLOTS].sort()).toEqual(slots.sort());
  expect(bridge.filter(({ selector }) => selector !== ':root')).toEqual([]);
  expect(bridge.filter(({ name }) => name === gradient).map(({ value }) => value)).toEqual(['none']);
});

it('桥接颜色指向实际存在的主题变量，保留主色及页面底色语义', () => {
  const defined = new Set(
    declarations
      .filter(({ selector, name }) => selector === ':root' && name.startsWith('--rc-'))
      .map(({ name }) => name)
  );
  const values = new Map(colors.map(({ name, value }) => [name, value]));
  expect(values.get('--b3-theme-primary')).toBe('var(--rc-color-primary)');
  expect(values.get('--b3-body-background')).toBe('var(--rc-color-background)');
  for (const { name, value } of colors) {
    const refs = [...value.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]);
    expect(refs.length, name).toBeGreaterThan(0);
    expect(
      refs.filter((ref) => !defined.has(ref)),
      name
    ).toEqual([]);
    expect(value, name).not.toMatch(/#[0-9a-fA-F]{3,8}|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/);
  }
});

it('透明色以 oklab 和 transparent 混合', () => {
  const alpha = colors.filter(({ value }) => value.includes('color-mix('));
  expect(alpha.length).toBeGreaterThanOrEqual(25);
  for (const { name, value } of alpha) expect(value, name).toMatch(/color-mix\(in oklab, [^;]+, transparent\)/);
});

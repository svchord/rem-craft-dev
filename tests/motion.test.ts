import { m3 as rootSelector } from './style-scope';
import { expect, it } from 'vitest';
import { properties, rules } from './theme-css';

const m3 = (selector: string) => properties(rootSelector + ' ' + selector);

it('六档官方弹簧与自定义 layout-spatial 在同一处声明，减少动态时只将时长归零', () => {
  const durations = {
    'fast-spatial': 420,
    'default-spatial': 450,
    'slow-spatial': 610,
    'layout-spatial': 450,
    'fast-effects': 149,
    'default-effects': 190,
    'slow-effects': 326,
  };
  const root = rules.filter((rule) => rule.selector === rootSelector);
  for (const [name, ms] of Object.entries(durations)) {
    const prefix = '--ts-motion-' + name;
    const normal: string[] = [],
      reduced: string[] = [];
    for (const rule of root) {
      const values =
        rule.parent?.type === 'atrule' && rule.parent.params.includes('prefers-reduced-motion: reduce')
          ? reduced
          : normal;
      rule.walkDecls(prefix + '-duration', (decl) => {
        values.push(decl.value);
      });
    }
    expect(normal).toEqual([ms + 'ms']);
    expect(reduced).toEqual(['0ms']);
    const easing = properties(rootSelector).get(prefix + '-easing')!;
    expect(easing.startsWith('linear(')).toBe(true);
    const samples = easing.slice(7, -1).split(',').map(Number);
    expect(samples).toHaveLength(65);
    expect(samples[0]).toBe(0);
    expect(samples.at(-1)).toBe(1);
    if (name.endsWith('effects') || name === 'layout-spatial')
      expect(samples).toEqual([...samples].sort((a, b) => a - b));
    else expect(Math.max(...samples)).toBeCloseTo(name === 'fast-spatial' ? 1.095 : 1.015, 2);
    // 末点按窗口末端的真实值归一化，不能把没走完的曲线硬补到 1，否则最后一段会突然加速。
    expect(Math.abs(samples[64]! - samples[63]!)).toBeLessThanOrEqual(Math.abs(samples[63]! - samples[62]!));
  }
});

it('布局几何改用不过冲的自定义临界阻尼弹簧，浮动位移仍用官方 DefaultSpatial', () => {
  const root = properties(rootSelector);
  expect(root.get('--ts-layout-duration')).toBe('var(--ts-motion-layout-spatial-duration)');
  expect(root.get('--ts-layout-easing')).toBe('var(--ts-motion-layout-spatial-easing)');
  expect(root.get('--ts-dock-enter-duration')).toBe('var(--ts-motion-default-spatial-duration)');
  expect(root.get('--ts-dock-enter-easing')).toBe('var(--ts-motion-default-spatial-easing)');
});

it('Chip 勾选和取消的尺寸、透明度分别选用对应曲线', () => {
  const off = m3('.b3-chip::after');
  expect(off.get('margin-left')).toBe('var(--chip-icon-inset)');
  expect(off.get('margin-right')).toBe('calc(-1 * var(--chip-gap) - var(--chip-icon-inset))');
  for (const rule of rules) {
    if (rule.selectors.some((s) => /\.b3-chip(?:--current|\[aria-pressed=.+?\])$/.test(s)))
      rule.walkDecls(/^padding(?:-left|-inline)?$/, (decl) => {
        throw new Error('Chip 选中态不应改变容器内距 ' + decl.toString());
      });
  }
  expect(off.get('--chip-size-motion')).toBe('var(--ts-motion-default-effects)');
  expect(off.get('--chip-fade-motion')).toBe('var(--ts-motion-fast-effects)');
  expect(off.get('transition')).toContain('opacity var(--chip-fade-motion)');
  for (const selector of ['.b3-chip--current::after', '.b3-chip[aria-pressed=true]::after']) {
    const on = m3(selector);
    expect(on.get('--chip-size-motion')).toBe('var(--ts-motion-fast-spatial)');
    expect(on.get('--chip-fade-motion')).toBe('var(--ts-motion-slow-effects)');
  }
});

it('开关按下与松开都使用空间弹簧，只有颜色走效果档', () => {
  const handle = m3('.b3-switch::after').get('transition');
  for (const property of ['width', 'height', 'left'])
    expect(handle).toContain(property + ' var(--ts-motion-fast-spatial)');
  expect(handle).toContain('background-color var(--ts-motion-fast-effects)');
  for (const part of [
    '.b3-switch:active:not(:disabled,[aria-disabled=true])::after',
    '.b3-switch:checked:active:not(:disabled,[aria-disabled=true])::after',
    '.b3-switch:active:not(:disabled,[aria-disabled=true])::before',
  ]) {
    expect(m3(part).has('transition'), part).toBe(false);
  }
});

it('数据历史选中态让位于按下态，首项的外角保持不变', () => {
  const group =
    '.b3-dialog[data-theme-dialog-id=data-history] .history__repo.history__snapshots .history__snapshot-toolbar[data-role=date-range] > button';
  const first = group + '[data-action=normal]';
  expect(m3(first).get('border-start-start-radius')).toBe('16px');
  expect(m3(first).get('transition')).toContain('border-radius var(--ts-motion-fast-spatial)');
  expect(m3(group + '[data-action][aria-pressed=true]:not(:active)').get('--group-inner')).toBe('16px');
  expect(m3(first + ':active:not(:disabled)').get('--group-inner')).toBe('4px');
});

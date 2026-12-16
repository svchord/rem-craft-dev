import { expect, it } from 'vitest';
import { properties, rules } from './theme-css';

const m3 = (selector: string) => properties(':root:not([data-rc-style]) ' + selector);

it('六档弹簧在同一处声明，减少动态时只将时长归零', () => {
  const durations = {
    'fast-spatial': 420,
    'default-spatial': 450,
    'slow-spatial': 610,
    'fast-effects': 149,
    'default-effects': 190,
    'slow-effects': 326,
  };
  const root = rules.filter((rule) => rule.selector === ':root');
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
    const easing = properties(':root').get(prefix + '-easing')!;
    expect(easing.startsWith('linear(')).toBe(true);
    const samples = easing.slice(7, -1).split(',').map(Number);
    expect(samples).toHaveLength(65);
    expect(samples[0]).toBe(0);
    expect(samples.at(-1)).toBe(1);
    if (name.endsWith('effects')) expect(samples).toEqual([...samples].sort((a, b) => a - b));
    else expect(Math.max(...samples)).toBeCloseTo(name === 'fast-spatial' ? 1.095 : 1.015, 2);
  }
});

it('Chip 勾选和取消的尺寸、透明度分别选用对应曲线', () => {
  const off = m3('.b3-chip::after');
  expect(off.get('--chip-size-motion')).toBe('var(--ts-motion-default-effects)');
  expect(off.get('--chip-fade-motion')).toBe('var(--ts-motion-fast-effects)');
  expect(off.get('transition')).toContain('opacity var(--chip-fade-motion)');
  for (const selector of ['.b3-chip--current::after', '.b3-chip[aria-pressed=true]::after']) {
    const on = m3(selector);
    expect(on.get('--chip-size-motion')).toBe('var(--ts-motion-fast-spatial)');
    expect(on.get('--chip-fade-motion')).toBe('var(--ts-motion-slow-effects)');
  }
});

it('开关按下时立即改变大小，恢复时仅几何使用空间弹簧', () => {
  const handle = m3('.b3-switch::after').get('transition');
  for (const property of ['width', 'height', 'left'])
    expect(handle).toContain(property + ' var(--ts-motion-fast-spatial)');
  expect(handle).toContain('background-color var(--ts-motion-fast-effects)');
  expect(m3('.b3-switch:active:not(:disabled)::after').get('transition')).toBe(
    'background-color var(--ts-motion-fast-effects)'
  );
});

it('数据历史选中态让位于按下态，首项的外角保持不变', () => {
  const group =
    '.b3-dialog[data-theme-dialog-id=data-history] .history__repo.history__snapshots .history__snapshot-toolbar[data-role=date-range] > button';
  const first = group + '[data-action=normal]';
  expect(properties(first).get('border-start-start-radius')).toBe('16px');
  expect(properties(first).get('transition')).toContain('border-radius var(--ts-motion-fast-spatial)');
  expect(properties(group + '[data-action][aria-pressed=true]:not(:active)').get('--group-inner')).toBe('16px');
  expect(properties(first + ':active:not(:disabled)').get('--group-inner')).toBe('4px');
});

import { describe, expect, it } from 'vitest';
import { rules, properties } from './theme-css';
import { m3 } from './style-scope';

const PREFIX = ':root:not([data-rc-style]) ';

const compact = (selector: string) =>
  selector
    .replace(/\s*>\s*/g, '>')
    .replace(/\s+/g, ' ')
    .trim();

/** 取某一档数块根选择器（带 M3 默认风格前缀）的全部声明。 */
function declarations(marker: string): Map<string, string> {
  const wanted = compact(PREFIX + marker);
  const props = new Map<string, string>();
  for (const rule of rules) {
    if (!rule.selectors.some((selector) => compact(selector) === wanted)) continue;
    rule.walkDecls((decl) => {
      props.set(decl.prop, decl.value);
    });
  }
  return props;
}

const blocks = [
  {
    name: 'KPI 主数块',
    marker: '.card__v2-statistics .card__stats-kpis>div',
    height: '112px',
    radius: 'var(--rc-shape-corner-value-medium)',
    padding: 'var(--rc-space-lg)',
    number: 'headline-medium',
    label: 'label-large',
  },
  {
    name: '今日快照数块',
    marker: '.card__v2-statistics .card__stats-today>div',
    height: '64px',
    radius: 'var(--rc-shape-corner-value-small)',
    padding: 'var(--rc-space-sm)',
    number: 'title-large',
    label: 'label-medium',
  },
  {
    name: '面板指标（未来复习汇总）',
    marker: '.card__v2-statistics .card__stats-panels>.card__stats-metrics>div',
    height: '72px',
    radius: 'var(--rc-shape-corner-value-small)',
    padding: 'var(--rc-space-md)',
    number: 'title-large',
    label: 'label-medium',
  },
  {
    name: '面板指标（留存率 / 图表详情）',
    marker: '.card__v2-statistics .card__stats-panel .card__stats-metrics>div',
    height: '72px',
    radius: 'var(--rc-shape-corner-value-small)',
    padding: 'var(--rc-space-md)',
    number: 'title-large',
    label: 'label-medium',
  },
];

describe('components / 统计数块与 select 同色并分场景定尺寸', () => {
  it('每一档数块的底色和字色都与 select 的 tonal 容器一致', () => {
    const select = declarations('.b3-select');
    const surface = select.get('--b3-theme-surface');
    const text = select.get('--b3-theme-on-background');
    expect(surface).toBe('var(--rc-color-surface-container)');
    expect(properties(m3).get('--b3-select-background')).toContain(surface);
    expect(text).toBe('var(--rc-color-on-surface)');

    for (const { name, marker } of blocks) {
      const props = declarations(marker);
      if (marker === blocks[0].marker) {
        expect(props.get('--b3-theme-surface'), name).toBe(surface);
        expect(props.has('background-color')).toBe(false);
      } else {
        expect(props.get('background-color'), name).toContain(surface);
      }
      expect(props.get('color'), name).toContain(text);
    }

    const drawer = declarations('.card__manage-drawer-metrics>div');
    expect(drawer.get('background-color')).toContain(surface);
    expect(drawer.get('color')).toContain(text);
  });

  it('按信息密度分四档：高度、圆角、内边距、数字与标签字号各不相同', () => {
    for (const { name, marker, height, radius, padding, number, label } of blocks) {
      const props = declarations(marker);
      expect(props.get('min-height'), name).toBe(height);
      if (marker === blocks[0].marker) {
        expect(props.get('--b3-border-radius'), name).toBe(radius);
        expect(props.has('border-radius')).toBe(false);
      } else {
        expect(props.get('border-radius'), name).toBe(radius);
      }
      expect(props.get('padding'), name).toBe(padding);
      expect(props.get('box-sizing'), name).toBe('border-box');
      expect(declarations(marker + ' dd').get('font-size'), name).toBe(`var(--rc-typescale-${number}-size)`);
      expect(declarations(marker + ' dt').get('font-size'), name).toBe(`var(--rc-typescale-${label}-size)`);
    }

    const drawer = declarations('.card__manage-drawer-metrics>div');
    expect(drawer.get('min-height')).toBe('60px');
    expect(drawer.get('border-radius')).toBe('var(--rc-shape-corner-value-small)');
    expect(drawer.get('padding-top')).toBe('var(--rc-space-sm)');
    expect(drawer.get('padding-left')).toBe('var(--rc-space-md)');
    expect(declarations('.card__manage-drawer-metrics>div dd').get('font-size')).toBe(
      'var(--rc-typescale-title-medium-size)'
    );
  });

  it('KPI 主数块去掉宿主的 1px 描边，避免与同色 tonal 容器叠成双框', () => {
    expect(declarations(blocks[0].marker).get('border-width')).toBe('0px');
    for (const { marker } of blocks.slice(1)) {
      expect(declarations(marker).get('border-width'), marker).toBeUndefined();
    }
  });
});

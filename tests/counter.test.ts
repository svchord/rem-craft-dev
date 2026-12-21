import { describe, expect, it } from 'vitest';
import { rules, properties } from './theme-css';
import { m3, shared } from './style-scope';

const PREFIX = ':root:not([data-rc-style]) ';

const compact = (selector: string) =>
  selector
    .replace(/\s*>\s*/g, '>')
    .replace(/\s+/g, ' ')
    .trim();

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

const scenes = [
  { name: '列表项计数', marker: '.counter' },
  { name: 'dock 面板标题计数', marker: '.block__icons .counter' },
  {
    name: 'dock 反链列表计数',
    marker: '.sy__backlink>.backlinkList>.b3-list>.backlinkList__item>.b3-list-item>.counter',
  },
  { name: '编辑区块引用计数', marker: '.protyle-attr--refcount' },
  { name: '集市更新角标', marker: '.config-bazaar__update-count' },
  { name: '数据库分组计数', marker: '.av__group-counter' },
];

describe('components / 计数徽标：叠在父底色上的透明 state layer + 方形数块', () => {
  it('所有场景统一 20 高、min-width 20、横距 3px 整数', () => {
    const base = declarations('.counter');
    for (const { name, marker } of scenes) {
      const props = new Map([...base, ...declarations(marker)]);
      expect(props.get('height'), name).toBe('20px');
      expect(props.get('min-width'), name).toBe('20px');
      expect(props.get('padding-left'), name).toBe('3px');
      expect(props.get('padding-right'), name).toBe('3px');
    }
  });

  it('圆角统一 4px，只有集市更新角标是 full；字号 label-small、字重 medium', () => {
    const base = declarations('.counter');
    for (const { name, marker } of scenes) {
      const props = new Map([...base, ...declarations(marker)]);
      const radius =
        name === '集市更新角标' ? 'var(--rc-shape-corner-full)' : 'var(--rc-shape-corner-value-extra-small)';
      const actual = props.get('border-radius') ?? props.get('--b3-border-radius');
      expect(actual === 'var(--b3-border-radius-s)' ? properties(m3).get('--b3-border-radius-s') : actual, name).toBe(
        radius
      );
      expect(props.get('font-size'), name).toBe('var(--rc-typescale-label-small-size)');
      expect(props.get('font-weight'), name).toBe('var(--rc-typescale-label-large-weight)');
    }

    expect(declarations('.counter--right').get('width')).toBe('32px');
    expect(declarations('.counter--right').get('justify-content')).toBe('flex-end');
  });

  it('dock 面板标题的 counter 与文字中心对齐', () => {
    expect(declarations('.block__logo--counter').get('align-items')).toBe('center');
  });

  it('底色是 on-surface 按 hover 透明度叠在 transparent 上的 state layer，不写死容器角色', () => {
    const base = declarations('.counter');
    for (const { name, marker } of scenes) {
      const props = new Map([...base, ...declarations(marker)]);
      const bg = props.get('background-color') ?? props.get('--b3-theme-surface') ?? '';
      expect(bg, name).toContain('--rc-state-hover-state-layer-opacity');
      expect(bg, name).toMatch(/transparent\s*\)$/);
      expect(bg, name).not.toContain('--rc-color-surface-container');
      const ink =
        marker === '.protyle-attr--refcount'
          ? properties(shared).get('--b3-theme-on-surface')
          : props.get('--b3-theme-on-surface-light');
      expect(ink, name).toBe('var(--rc-color-on-surface)');
    }
  });

  it('计数块自身不挂 hover / active 状态层，底色已经包含 state layer', () => {
    const stateMarkers = [
      '.counter:active',
      '.b3-list-item .counter:active',
      '.block__icons .counter:hover',
      '.block__icons .counter:active',
      '.protyle-attr--refcount:hover',
      '.protyle-attr--refcount:active',
      '.av__group-counter:hover',
      '.av__group-counter:active',
      '.config-bazaar__update-tab:hover .config-bazaar__update-count',
      '.config-bazaar__update-tab:active .config-bazaar__update-count',
    ];
    for (const marker of stateMarkers) {
      expect(declarations(marker).size, marker).toBe(0);
    }

    expect(declarations('.b3-list-item .counter:hover').has('background-color')).toBe(false);
    expect(declarations('.counter').get('--b3-list-icon-hover')).toBe('var(--b3-theme-surface)');
    expect(declarations('.protyle-attr--refcount').get('--b3-theme-surface-lighter')).toBe('var(--b3-theme-surface)');
  });
});

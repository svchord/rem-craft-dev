import { parse } from 'postcss';
import { expect, it } from 'vitest';
import { checkMappings, classify, coverage, extra, inventory } from './audit-host';
import { m3, scopeOf } from './style-scope';
import { css, properties, rules } from './theme-css';

const m3Values = coverage(css);
const local = (selector: string) => properties(m3 + ' ' + selector);

it('按声明位置核对宿主扩展，输入值继续由脚本、系统和文档提供', () => {
  const names = new Set<string>();
  for (const [name, { origin, status }] of extra) {
    expect(classify(m3Values, name, origin), name).toBe(status);
    if (status !== 'input') names.add(name);
  }
  expect(extra.size).toBe(183);
  expect(names.size).toBe(86);
  for (const style of ['fluent', 'shadcn'] as const) {
    const other = coverage(css, style);
    expect([...names].filter((name) => other.values.has(name))).toEqual([]);
  }
});

it('宿主映射只写一部分状态、遗漏嵌套回退或在根节点写局部变量都会被发现', () => {
  const host = inventory([
    parse(`
    .row { --card-state-color:var(--b3-card-info-color); }
    .row.warn { --card-state-color:var(--b3-card-warning-color); }
    .list { --file-toggle-width:0px; }
    .cell { color:var(--b3-av-cell-background, var(--b3-av-item-background, var(--b3-theme-background))); }
    .icon { font-family:var(--b3-font-family-emoji-file-tree, "Emojis File Tree", var(--b3-font-family-emoji)); }
  `),
  ]);
  expect(host.origins.get('--card-state-color')).toBe('local');
  expect(host.origins.get('--b3-av-cell-background')).toBe('ref');
  expect(checkMappings(m3Values, host.mappings)).toEqual([]);
  const broken = coverage(
    parse(
      m3 +
        `{
    --card-state-color:var(--b3-card-info-color);
    --b3-font-family-emoji-file-tree:'EmojisFileTree',var(--b3-font-family-emoji);
  }`
    )
  );
  expect(classify(broken, '--card-state-color', 'local')).toBe('missing');
  expect(checkMappings(broken, host.mappings)).toEqual([
    '--card-state-color → var(--b3-card-warning-color)',
    '--file-toggle-width → 0px',
    '--b3-av-cell-background → var(--b3-av-item-background,var(--b3-theme-background))',
    '--b3-av-item-background → var(--b3-theme-background)',
    '--b3-font-family-emoji-file-tree → "Emojis File Tree",var(--b3-font-family-emoji)',
  ]);
  const overwritten = coverage(parse(m3 + '{--b3-progress:0%}'));
  expect(classify(overwritten, '--b3-progress', 'ref')).toBe('conflict');
});

it('闪卡、密码强度与表情面板沿用宿主的分支和语义色', () => {
  for (const [state, role] of Object.entries({
    new: 'info',
    learning: 'warning',
    review: 'success',
    relearning: 'error',
  })) {
    const color = 'var(--b3-card-' + role + '-color)';
    expect(local('.card__manage-sidebar [data-filter-value=' + state + ']').get('--card-status-color')).toBe(color);
    expect(local('.card__manage-row-status[data-review-state=' + state + ']').get('--card-state-color')).toBe(color);
  }
  expect(local('.card__manage-sidebar [data-filter-key=editLater]').get('--card-status-color')).toBe(
    'var(--b3-card-warning-color)'
  );
  expect(local('.card__manage-sidebar [data-filter-key=leech]').get('--card-status-color')).toBe(
    'var(--b3-card-error-color)'
  );
  for (const [strength, role] of Object.entries({ weak: 'error', medium: 'secondary', strong: 'success' })) {
    expect(local('.password-strength[data-strength=' + strength + ']').get('--password-strength-color')).toBe(
      'var(--b3-theme-' + role + ')'
    );
  }
  expect(local('.emojis').get('--emojis-background')).toBe('var(--b3-theme-surface)');
  expect(local('.protyle-hint .emojis').get('--emojis-background')).toBe('var(--b3-menu-background)');
  expect(local('.card__dashboard-dialog:not(.b3-dialog__container--theme)').get('--flashcard-management-surface')).toBe(
    'var(--b3-theme-surface, Canvas)'
  );
  const prompts = rules.filter((r) =>
    r.nodes.some((n) => n.type === 'decl' && n.prop === '--card-management-prompt-height')
  );
  expect(prompts.map((r) => r.parent?.type === 'atrule' && r.parent.params)).toEqual([
    'flashcard-management (max-width: 720px)',
    '(pointer: coarse)',
  ]);
  expect(prompts[1].parent?.parent).toBe(prompts[0].parent);
});

it('窗口、编辑器和数据库的映射保留真实来源，字体缺省值不抢占用户设置', () => {
  const root = properties(m3);
  expect(root.get('--b3-font-size-small')).toBe('var(--rc-typescale-body-small-size)');
  expect(root.get('--b3-av-calendar-weekend-background')).toBe('var(--b3-theme-surface)');
  expect(local('.av__kanban--bg .av__gallery-item').get('--b3-av-item-background')).toBe(
    'var(--b3-av-kanban-background)'
  );
  expect(local('.file-tree__row').get('--file-action-offset')).toBe('var(--file-toggle-width)');
  const tabs = local(':is(.protyle-wysiwyg, .b3-typography) .tabs[data-tabs-ready=true] > .tabs-header');
  expect(tabs.get('--tabs-border-top-left-radius')).toBe('var(--b3-border-radius)');
  const harmony = properties(m3 + '[data-harmony-window-controls] .body--harmony.body--toolbar-hide');
  expect(harmony.get('--harmony-window-top-row-height')).toBe(
    'max(var(--b3-ui-panel-height, 42px), var(--harmony-window-controls-bottom))'
  );
  for (const container of [
    ':is(.protyle-wysiwyg, .table__cell-rich) :is([data-node-id], [data-table-cell-node])',
    '.mindmap-view__content',
    '.b3-typography:is(.outline-document-title, .document-title-preview)',
  ]) {
    expect(local(container + ' span[data-type~=block-ref]:not(.av__celltext)').get('--protyle-ref-line-color')).toBe(
      'var(--b3-protyle-inline-blockref-color)'
    );
    expect(local(container + ' span[data-type~=file-annotation-ref]').get('--protyle-ref-line-color')).toBe(
      'var(--b3-protyle-inline-fileref-color)'
    );
  }
  expect(properties(':where(' + m3 + ')').get('--b3-font-family-editor-code')).toBe('var(--b3-font-family-code)');
  expect(root.has('--b3-font-family-editor-code')).toBe(false);
  for (const frontend of ['mobile', 'browser-mobile']) {
    const body = m3 + '[data-frontend=' + frontend + '] body';
    expect(properties(body).get('--mobile-top-safe-area')).toBe('env(safe-area-inset-top)');
    expect(properties(body + '.mobile-keyboard--open').get('--mobile-bottom-bar-offset')).toBe('0px');
    expect(properties(body + '.mobile-topbar--merged').get('--mobile-topbar-height')).toBe('0px');
  }
});

it('区分大小加载环与不定进度，PDF 批注和高对比模式保留各自的映射', () => {
  const root = properties(m3);
  expect(root.get('--b3-loading-width')).toBe('4px');
  expect(local('.b3-loading--small').get('--b3-loading-width')).toBe('2px');
  expect(root.get('--b3-loading-duration')).toBe('calc(1333ms * 360 / 306)');
  expect(local('.b3-dialog__progress--indeterminate').get('--b3-loading-duration')).toBe('2s');
  expect(local('.pdf__rect').get('--pdf-annotation-color')).toBe('var(--b3-pdf-background1)');
  const colors = new Map<string, string>();
  for (const rule of rules) {
    if (rule.parent?.type !== 'atrule' || !rule.parent.params.includes('forced-colors')) continue;
    if (!rule.selectors.some((s) => scopeOf(s)?.styles.includes('m3'))) continue;
    const mode = rule.parent.params.includes('active') ? 'forced' : 'normal';
    rule.walkDecls((d) => {
      colors.set(mode + d.prop, d.value);
    });
  }
  expect(colors.get('normal--highlight-bg-color')).toContain('var(--rc-color-primary)');
  expect(colors.get('normal--highlight-selected-bg-color')).toContain('var(--rc-color-tertiary)');
  expect(colors.get('forced--highlight-bg-color')).toBe('transparent');
  expect(colors.get('forced--highlight-backdrop-filter')).toBe('var(--hcm-highlight-filter)');
  expect(colors.get('forced--input-hover-border-color')).toBe('Highlight');
});

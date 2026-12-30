import { expect, it } from 'vitest';
import { m3, scopeOf } from '../style-scope';
import { properties, rules } from '../theme-css';

const local = (selector: string) => properties(m3 + ' ' + selector);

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
  expect(local('.av__gallery-item').has('--b3-av-item-background')).toBe(false);
  const create = local('.av__views--mobile>.av__new .b3-button:first-child:not(.b3-button--icon)');
  expect(create.get('padding-left')).toBe('var(--b3-av-new-padding)');
  expect(create.get('padding-right')).toBe('var(--b3-av-new-padding)');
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
    expect(properties(body).has('--mobile-topbar-height')).toBe(false);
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

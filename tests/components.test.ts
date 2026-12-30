import { m3, shared } from './style-scope';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'postcss';
import { compile } from 'sass';
import { createGenerator } from 'unocss';
import { describe, expect, inject, it } from 'vitest';
import unoConfig from '../uno.config';
import { mixins, repoRoot, styles } from './style-files';
import { normalize, properties, rules } from './theme-css';
import { stripComments } from './tokens/helpers';

const compiled = stripComments(inject('themeCss'));

describe('theme selector contracts', () => {
  it('combines conditions on one root and one body, including a negated platform', async () => {
    const uno = await createGenerator(unoConfig);
    const { css } = await uno.generate(
      new Set([
        'opt:style:m3:platform:mobile:rounded-md',
        'opt:style:m3:side-merge:on:platform:not-mobile:body:merged:rounded-md',
        'opt:theme-mode:dark:body:not-merged:rounded-md',
      ]),
      { preflights: false }
    );
    expect(css).toContain(':root:not([data-rc-style]) body:is(.body--android,.body--ios,.body--harmony) ');
    expect(css).toContain(
      ':root:not([data-rc-style]):not([data-rc-side-merge]) body:not(.body--android):not(.body--ios):not(.body--harmony).body--toolbar-hide '
    );
    expect(css).toContain(':root[data-theme-mode="dark"] body:not(.body--toolbar-hide) ');
  });

  it('入口样式完全展开，各条件作用于同一根节点', () => {
    expect(compiled).not.toMatch(/@apply\b/);
    for (const rule of rules) {
      for (const selector of rule.selectors) {
        expect(selector).not.toMatch(/:root.*\s:root\b/);
        expect(normalize(selector)).not.toContain('[data-rc-style=m3]');
      }
    }
  });

  it('普通菜单分割线按 Figma 缩进并在胶囊间留出 6px 中心距', () => {
    const separator = properties(normalize(m3 + ' .b3-menu:not(.b3-menu--fullscreen) .b3-menu__separator'));
    expect(separator.get('height')).toBe('0px');
    expect(separator.get('margin-top')).toBe('3.5px');
    expect(separator.get('margin-bottom')).toBe('3.5px');
    expect(separator.get('margin-left')).toBe('8px');
    expect(separator.get('margin-right')).toBe('8px');
    expect(separator.get('width')).toBe('auto');
    expect(separator.get('border-bottom-width')).toBe('1px');
  });

  it('菜单图标使用 Figma On Surface Variant 并把描边校到 2px', () => {
    expect(properties(shared).get('--b3-menu-icon-color')).toBe('var(--rc-color-on-surface-variant)');
    const icon = properties(normalize(m3 + ' .b3-menu:not(.b3-menu--fullscreen) .b3-menu__item>.b3-menu__icon'));
    expect(icon.get('width')).toBe('16px');
    expect(icon.get('height')).toBe('16px');
    const sprite = properties(normalize(m3 + ' body > svg[id^=icons] symbol[stroke-width]'));
    expect(sprite.get('stroke-width')).toBe('2');
  });

  it('侧窗合并时中心区圆角独立于顶栏，只有融合时额外裁切内容页四角', () => {
    const side = ':root:not([data-rc-style]):not([data-rc-side-merge])';
    const radius = 'var(--rc-shape-corner-value-medium)';
    expect(properties(side + ' .layout__resize--lr::after').get('content')).toBe('none');
    expect(properties(side + ' .layout__center').get('border-radius')).toBe(radius);
    const container = side + ' body.body--toolbar-hide .layout__center .layout-tab-container';
    for (const [corner, direction] of Object.entries({
      tl: 'top-left',
      tr: 'top-right',
      bl: 'bottom-left',
      br: 'bottom-right',
    })) {
      const selector = container + '[data-theme-corners~=' + corner + ']';
      const prop = 'border-' + direction + '-radius';
      expect(properties(selector).get(prop), selector).toBe(radius);
      expect(properties(selector.replace(' body.body--toolbar-hide', '')).has(prop)).toBe(false);
    }
  });

  it('顶栏思源图标区仅在 Windows 对齐停靠栏，并抵消工具栏 gap 而不改下拉按钮', () => {
    const root = ':root:not([data-rc-style])[data-rc-topbar-logo=on]';
    const slot = root + ' #toolbar>.theme-topbar-logo';
    const box = properties(slot);
    expect(box.get('width')).toBe('44px');
    expect(box.get('display')).toBe('flex');
    expect(box.get('flex')).toBe('none');
    expect(box.get('align-self')).toBe('stretch');
    expect(box.get('margin-right')).toBe('-3px');
    expect(box.has('margin-left')).toBe(false);
    const icon = properties(slot + ' svg');
    expect(icon.get('width')).toBe('18px');
    expect(icon.get('height')).toBe('18px');
    // 下拉按钮样式不动：不覆盖 #barMainMenu 的 margin / padding。
    expect([...properties(slot + '+#barMainMenu').keys()]).toEqual([]);
    // 目前仅 Windows 回收宿主 5px 左内距，其余平台不写入定位规则。
    const windows = properties(root + ' body.body--windows #toolbar > .theme-topbar-logo');
    expect(windows.get('margin-left')).toBe('-5px');
    expect(windows.get('-webkit-app-region')).toBe('drag');
  });

  it('经典按钮条垂直居中对齐页签，融合态顶层页签栏非交互区可拖拽', () => {
    const classic =
      m3 +
      '[data-ts-tab-style=classic] #layouts .layout__center .layout-tab-bar:not(.protyle *)+.layout-tab-bar--readonly';
    const actions = properties(classic);
    expect(actions.get('display')).toBe('flex');
    expect(actions.get('align-items')).toBe('center');
    expect(actions.get('padding-right')).toBe('8px');
    const readonly = properties(classic + ' .item--readonly');
    expect(readonly.get('flex')).toBe('1 1 0%');
    expect(readonly.get('min-width')).toBe('0');
    expect(readonly.get('transition-property')).toBe('none');

    const tray = m3 + ' #layouts .layout__center .window-controls-overlay__top-row > .layout-tab-bar';
    expect(properties(tray).get('-webkit-app-region')).toBe('drag');
    expect(properties(tray + ' > .item:not(.item--readonly)').get('-webkit-app-region')).toBe('no-drag');
    expect(properties(tray + ' .block__icon').get('-webkit-app-region')).toBe('no-drag');
  });

  it('开关压住宿主 3.9.1 改走 transform 的选中位移与按下缩放', () => {
    for (const part of [
      '.b3-switch::after',
      '.b3-switch::before',
      '.b3-switch:checked::after',
      '.b3-switch:checked::before',
      '.b3-switch:active:not(:disabled,[aria-disabled=true])::after',
      '.b3-switch:checked:active:not(:disabled,[aria-disabled=true])::after',
    ]) {
      expect(properties(m3 + ' ' + part).get('transform'), part).toBe('translate(-50%,-50%)');
    }
  });

  it('增强开关由真实视觉节点接管，原生 input 只隐藏交互层', () => {
    expect(properties(m3 + ' .b3-switch.theme-switch--enhanced').get('opacity')).toBe('0');
    expect(properties(m3 + ' .b3-switch.theme-switch--enhanced:disabled').get('opacity')).toBe('0');

    const base = properties(m3 + ' .b3-switch.theme-switch--enhanced + .theme-switch');
    expect(base.get('--switch-off')).toBe('12px');
    expect(base.get('--switch-on')).toBe('18px');
    expect(base.get('--switch-pressed')).toBe('21px');
    expect(base.get('--switch-state')).toBe('30px');
    expect(base.get('--switch-center-off')).toBe('10px');
    expect(base.get('--switch-center-on')).toBe('25px');
    expect(base.get('--switch-icon')).toBe('12px');
    expect(base.get('box-sizing')).toBe('border-box');
    expect(base.get('border-width')).toBe('2px');
    expect(base.get('border-style')).toBe('solid');
    expect(base.get('border-color')).toContain('outline');
    expect(base.get('background-color')).toContain('surface-container-highest');
    expect(base.get('transition')).toContain('--ts-motion-fast-effects');

    const state = properties(m3 + ' .b3-switch.theme-switch--enhanced + .theme-switch .theme-switch__state');
    expect(state.get('left')).toBe('var(--switch-center-off)');
    expect(state.get('width')).toBe('var(--switch-state)');
    expect(state.get('height')).toBe('var(--switch-state)');
    expect(state.get('opacity')).toBe('0');
    expect(state.get('transition')).toContain('--ts-motion-fast-spatial');
    expect(state.get('transition')).toContain('--ts-motion-fast-effects');

    const thumb = properties(m3 + ' .b3-switch.theme-switch--enhanced + .theme-switch .theme-switch__thumb');
    expect(thumb.get('left')).toBe('var(--switch-center-off)');
    expect(thumb.get('width')).toBe('var(--switch-off)');
    expect(thumb.get('height')).toBe('var(--switch-off)');
    expect(thumb.get('background-color')).toContain('outline');
    expect(thumb.get('transition')).toContain('--ts-motion-fast-spatial');
    expect(thumb.get('transition')).toContain('--ts-motion-fast-effects');

    const icon = properties(m3 + ' .b3-switch.theme-switch--enhanced + .theme-switch .theme-switch__icon');
    expect(icon.get('width')).toBe('var(--switch-icon)');
    expect(icon.get('height')).toBe('var(--switch-icon)');
    expect(icon.get('fill')).toBe('currentColor');
    expect(icon.get('color')).toContain('on-primary-container');
    expect(icon.get('opacity')).toBe('0');

    const mobile = properties(
      m3 + ' body:is(.body--android, .body--ios, .body--harmony) .b3-switch.theme-switch--enhanced + .theme-switch'
    );
    expect(mobile.get('--switch-off')).toBe('16px');
    expect(mobile.get('--switch-on')).toBe('24px');
    expect(mobile.get('--switch-pressed')).toBe('28px');
    expect(mobile.get('--switch-state')).toBe('40px');
    expect(mobile.get('--switch-center-off')).toBe('14px');
    expect(mobile.get('--switch-center-on')).toBe('34px');
    expect(mobile.get('--switch-icon')).toBe('16px');
  });

  it('增强开关的选中、禁用、按下、焦点与悬停状态走 M3 令牌', () => {
    const checked = properties(m3 + ' .b3-switch.theme-switch--enhanced:checked + .theme-switch');
    expect(checked.get('background-color')).toContain('primary');
    expect(checked.get('border-color')).toBe('transparent');
    expect(
      properties(m3 + ' .b3-switch.theme-switch--enhanced:checked + .theme-switch .theme-switch__state').get('left')
    ).toBe('var(--switch-center-on)');
    const checkedThumb = properties(
      m3 + ' .b3-switch.theme-switch--enhanced:checked + .theme-switch .theme-switch__thumb'
    );
    expect(checkedThumb.get('left')).toBe('var(--switch-center-on)');
    expect(checkedThumb.get('width')).toBe('var(--switch-on)');
    expect(checkedThumb.get('background-color')).toContain('on-primary');
    expect(
      properties(m3 + ' .b3-switch.theme-switch--enhanced:checked + .theme-switch .theme-switch__icon').get('opacity')
    ).toBe('1');

    const disabled = properties(m3 + ' .b3-switch.theme-switch--enhanced:disabled + .theme-switch');
    expect(disabled.get('background-color')).toContain('on-surface');
    expect(disabled.get('border-color')).toBe('transparent');
    expect(
      properties(m3 + ' .b3-switch.theme-switch--enhanced:disabled + .theme-switch .theme-switch__thumb').get(
        'background-color'
      )
    ).toContain('on-surface');
    expect(
      properties(m3 + ' .b3-switch.theme-switch--enhanced:disabled:checked + .theme-switch .theme-switch__thumb').get(
        'background-color'
      )
    ).toContain('surface');
    expect(
      properties(m3 + ' .b3-switch.theme-switch--enhanced:disabled:checked + .theme-switch .theme-switch__icon').get(
        'color'
      )
    ).toContain('on-surface');

    const activeThumb = properties(
      m3 +
        ' .b3-switch.theme-switch--enhanced:not(:disabled, [aria-disabled=true]):active + .theme-switch .theme-switch__thumb'
    );
    expect(activeThumb.get('width')).toBe('var(--switch-pressed)');
    expect(activeThumb.get('height')).toBe('var(--switch-pressed)');
    expect(
      properties(
        m3 +
          ' .b3-switch.theme-switch--enhanced:not(:disabled, [aria-disabled=true]):active + .theme-switch .theme-switch__state'
      ).get('opacity')
    ).toBe('1');

    const focus = properties(m3 + ' .b3-switch.theme-switch--enhanced:focus-visible + .theme-switch');
    expect(focus.get('outline-width')).toBe('1px');
    expect(focus.get('outline-style')).toBe('solid');
    expect(focus.get('outline-offset')).toBe('2px');
    expect(focus.get('outline-color')).toContain('primary');

    const hover = m3 + ' .b3-switch.theme-switch--enhanced:not(:disabled, [aria-disabled=true]):hover + .theme-switch';
    expect(properties(hover + ' .theme-switch__state').get('opacity')).toBe('1');
    const label = m3 + ' label:hover .b3-switch.theme-switch--enhanced';
    expect(
      properties(label + ':not(:disabled, [aria-disabled=true]) + .theme-switch .theme-switch__state').get('opacity')
    ).toBe('1');
    expect(
      properties(label + ':checked:not(:disabled, [aria-disabled=true]) + .theme-switch .theme-switch__thumb').get(
        'background-color'
      )
    ).toContain('primary-container');
    // 移动端沿用不换手柄色的规则。
    expect(
      properties(
        m3 +
          ' body:is(.body--android, .body--ios, .body--harmony) ' +
          'label:hover .b3-switch.theme-switch--enhanced:checked:not(:disabled, [aria-disabled=true]) + .theme-switch .theme-switch__thumb'
      ).get('background-color')
    ).toContain('on-primary');
  });

  it('只有增强滑块才接管原生手柄、轨道和进度', () => {
    const parts = rules
      .flatMap((rule) => rule.selectors)
      .filter((s) =>
        /\.b3-slider.*::(?:-webkit-slider-(?:thumb|runnable-track)|-moz-range-(?:thumb|track|progress))/.test(s)
      );
    expect(parts.some((s) => s.includes('.b3-slider:not('))).toBe(true);
    expect(parts.some((s) => s.includes('.b3-slider.theme-slider--enhanced'))).toBe(true);
    expect(parts.filter((s) => !s.includes('.theme-slider--enhanced'))).toEqual([]);
    for (const part of [
      '-webkit-slider-thumb',
      '-webkit-slider-runnable-track',
      '-moz-range-thumb',
      '-moz-range-track',
      '-moz-range-progress',
    ]) {
      expect(
        parts.some((s) => s.endsWith('::' + part)),
        part
      ).toBe(true);
    }
  });

  it('范围设置只在窄屏露出下拉框，桌面不覆盖宿主隐藏', () => {
    const selector = normalize(m3 + ' .config-range .config-range__mobile');
    const rule = rules.find(
      (rule) =>
        rule.selectors.some((s) => normalize(s) === selector) &&
        rule.nodes.some((node) => node.type === 'decl' && node.prop === 'display')
    );
    expect(rule, selector).toBeDefined();
    expect(rule?.parent?.type).toBe('atrule');
    expect((rule?.parent as { params?: string } | undefined)?.params).toBe('(min-width: 751px)');
    expect(rule?.nodes.some((node) => node.type === 'decl' && node.prop === 'display' && node.value === 'none')).toBe(
      true
    );
  });

  it('集市关键词 chip 保留宿主外边距并顶对齐，行高 28px', () => {
    const root = m3 + ' body:is(.body--windows,.body--linux,.body--mac) .config-bazaar__readme.config__view';
    const chip = properties(normalize(root + ' .item__meta-row>span:last-child>.b3-chip'));
    expect(chip.has('margin')).toBe(false);
    expect(chip.get('vertical-align')).toBe('top');
  });

  it('集市详情右侧阅读列限制为 768px 并居中', () => {
    const readme = properties(
      normalize(
        m3 +
          ' body:is(.body--windows,.body--linux,.body--mac) .config-bazaar__readme.config__view .item__main>:not(.item__preview--fullscreen)'
      )
    );
    expect(readme.get('width')).toBe('100%');
    expect(readme.get('max-width')).toBe('768px');
    expect(readme.get('margin-left')).toBe('auto');
    expect(readme.get('margin-right')).toBe('auto');
  });

  it('集市详情页使用纯卡片底色和外圈 16px 留白', () => {
    const root = m3 + ' body:is(.body--windows,.body--linux,.body--mac) .config-bazaar__readme.config__view';
    const view = properties(normalize(root));
    expect(view.get('padding')).toBe('16px');
    expect(view.get('gap')).toBe('36px');
    expect(view.get('background-color')).toContain('--rc-color-surface-bright');

    const side = properties(normalize(root + ' .item__side'));
    expect(side.has('background-color')).toBe(false);
    expect(side.has('border-top-left-radius')).toBe(false);
    expect(side.has('border-top-right-radius')).toBe(false);

    const main = properties(normalize(root + ' .item__main'));
    expect(main.has('background-color')).toBe(false);
    expect(main.has('border-top-left-radius')).toBe(false);
    expect(main.has('border-bottom-right-radius')).toBe(false);
    expect(main.get('padding')).toBe('0px');
    const sideContent = properties(normalize(root + ' .item__side>.fn__flex-1'));
    expect(sideContent.get('padding-left')).toBe('16px');
    expect(sideContent.get('padding-right')).toBe('16px');
    expect(sideContent.get('padding-top')).toBe('0px');
    expect(sideContent.get('padding-bottom')).toBe('0px');
    expect(sideContent.get('line-height')).toBe('28px');
    const metaRow = properties(normalize(root + ' .item__meta-row'));
    expect(metaRow.get('line-height')).toBe('28px');
    expect(sideContent.get('scrollbar-width')).toBe('none');
    expect(properties(normalize(root + ' .item__side>.fn__flex-1::-webkit-scrollbar')).get('display')).toBe('none');
    const meta = properties(normalize(root + ' .item__meta'));
    expect(meta.get('display')).toBe('flex');
    expect(meta.get('flex-direction')).toBe('column');
    expect(meta.get('gap')).toBe('24px');
    expect(meta.get('margin-top')).toBe('24px');
    expect(properties(normalize(root + ' .item__meta-section')).get('padding')).toBe('0px');
    const actions = properties(normalize(root + ' .item__actions'));
    expect(actions.get('padding')).toBe('8px');

    const remove = normalize(root + ' .item__actions .b3-button--remove:not(:disabled)');
    expect(properties(remove).get('background-color')).toContain('--rc-color-error-container');
    expect(properties(remove).get('color')).toContain('--rc-color-on-error-container');
    expect(properties(remove + ':hover:not(.theme-ripple-host)').get('background-color')).toContain(
      '--rc-state-hover-state-layer-opacity'
    );
    expect(properties(remove + ':focus-visible').get('background-color')).toContain(
      '--rc-state-focus-state-layer-opacity'
    );
    expect(properties(remove + ':active:not(.theme-ripple-host)').get('background-color')).toContain(
      '--rc-state-pressed-state-layer-opacity'
    );
    const header = properties(normalize(root + ' .item__header'));
    expect(header.get('margin-top')).toBe('0px');
    expect(header.get('margin-right')).toBe('4px');
    expect(header.get('margin-bottom')).toBe('8px');
    expect(header.get('margin-left')).toBe('0px');
  });

  it('集市卡片 logo 高度与动作行图标底部对齐，选中项不改变底色与圆角', () => {
    const root = m3 + " .config__tab-container[data-name='bazaar']";
    const img = properties(normalize(root + ' .b3-card__img'));
    expect(img.get('width')).toBe('84px');
    expect(img.get('height')).toBe('78px');

    const downloadedImg = properties(
      normalize(m3 + " .config-bazaar__panel[data-type='downloaded'] .b3-card>.b3-card__img")
    );
    expect(downloadedImg.get('height')).toBe('80px');
    expect(properties(normalize(root + ' .b3-card__desc:empty')).get('min-height')).toBe('20px');

    const card = properties(m3 + ' .config__tab-container:is([data-name=bazaar], [data-name=assets]) .b3-card');
    expect(card.get('--b3-border-radius')).toBe('var(--b3-border-radius-s)');
    expect(card.has('--b3-theme-primary-lightest')).toBe(false);

    const current = properties(normalize(root + ' .b3-card--current'));
    expect(current.get('background-color')).toContain('--rc-color-surface-bright');
    expect(current.get('color')).toContain('--rc-color-on-surface');
    expect(current.has('border-radius')).toBe(false);
    expect(current.get('outline-width')).toBe('1px');
    expect(current.get('outline-style')).toBe('solid');
    expect(current.get('outline-color')).toContain('--rc-color-outline');
    expect(current.get('outline-offset')).toBe('-1px');
    expect(properties(normalize(root + ' .b3-card--current .b3-card__desc')).has('--b3-theme-on-surface')).toBe(false);
  });

  it('卡片本体让 --b3-point-shadow 失效，避免宿主拼接 inset 后出现内描边圈', () => {
    expect(properties(m3 + ' .b3-card').get('--b3-point-shadow')).toBe('0 0 transparent');
    expect(properties(m3 + ' :where(.b3-card > *)').get('--b3-point-shadow')).toContain('--rc-shadow-level1');
  });

  it('丢失资源页没有筛选条，列表独立成卡时四角都使用大圆角', () => {
    const list = properties(
      normalize(m3 + ' .config__tab-container[data-name=assets] .config-assets[data-type=missing] .config-assets__list')
    );
    for (const corner of ['top-left', 'top-right', 'bottom-left', 'bottom-right']) {
      expect(list.get('border-' + corner + '-radius')).toBe('var(--rc-shape-corner-value-large-increased)');
    }
  });

  it('资源页列表去掉条目横向外边距，保留宿主内边距', () => {
    const root = m3 + ' .config__tab-container[data-name=assets]';
    expect(properties(normalize(root + ' .config-assets__list')).get('padding')).toBe('8px 12px');

    const item = properties(normalize(root + ' .config-assets__list>.b3-list-item'));
    expect(item.get('margin-left')).toBe('0px');
    expect(item.get('margin-right')).toBe('0px');
    expect(item.has('padding-left')).toBe(false);
    expect(item.has('padding-right')).toBe(false);

    const bar = properties(normalize(root + ' .config-assets>.fn__flex'));
    expect(bar.get('gap')).toBe('8px');
    expect(properties(normalize(root + ' .config-assets>.fn__flex>.fn__space')).get('display')).toBe('none');
  });

  it('集市详情与设置页右侧内容区隐藏滚动条', () => {
    const root = m3 + ' body:is(.body--windows,.body--linux,.body--mac) .config-bazaar__readme.config__view';
    for (const target of ['.item__main', '.item__main .item__desc', '.item__main .item__readme']) {
      expect(properties(normalize(root + ' ' + target)).get('scrollbar-width')).toBe('none');
      expect(properties(normalize(root + ' ' + target + '::-webkit-scrollbar')).get('display')).toBe('none');
    }

    const tab = m3 + ' .config__tab-container';
    expect(properties(normalize(tab)).get('scrollbar-width')).toBe('none');
    expect(properties(normalize(tab + '::-webkit-scrollbar')).get('display')).toBe('none');
  });

  it('设置弹窗使用宿主原生宽高档位，公共大面板档位不变', () => {
    const settings = properties(normalize(m3 + " .b3-dialog[data-theme-dialog-id='settings'] .b3-dialog__container"));
    expect(settings.get('width')).toBe('max(70vw,min(90vw,900px))');
    expect(settings.get('max-width')).toBe('min(1280px,calc(100% - 48px))');
    expect(settings.get('height')).toBe('90vh');
    expect(settings.get('max-height')).toBe('calc(100% - 48px)');

    const panel = properties(
      normalize(m3 + " .b3-dialog[data-theme-dialog-id='command-palette'] .b3-dialog__container")
    );
    expect(panel.get('width')).toBe('min(1100px,90vw)');
    expect(panel.get('height')).toBe('min(1000px,85vh)');
  });

  it('桌面控件按 ChromeOS 36px 基线，移动端保留 Figma 触控档', () => {
    const platform = (prefix: string, target: string) => {
      const values = new Map<string, string>();
      for (const body of [`body:is(${prefix})`, `body:is(${prefix.replaceAll(',', ', ')})`]) {
        for (const [key, value] of properties(normalize(m3 + ' ' + body + ' ' + target))) values.set(key, value);
      }
      return values;
    };
    const mobile = (target: string) => platform('.body--android,.body--ios,.body--harmony', target);
    const desktop = (target: string) => platform('.body--windows,.body--linux,.body--mac', target);

    const button = properties(normalize(m3 + ' .b3-button'));
    expect(button.get('height')).toBe('36px');
    expect(button.get('min-width')).toBe('5.14em');
    expect(button.get('align-items')).toBe('center');
    expect(button.get('gap')).toBe('var(--rc-space-sm)');
    expect(button.get('padding-left')).toBe('var(--rc-space-lg)');
    expect(button.get('padding-right')).toBe('var(--rc-space-lg)');
    expect(button.get('padding-top')).toBe('var(--rc-space-sm)');
    expect(button.get('padding-bottom')).toBe('var(--rc-space-sm)');
    expect(button.get('font-size')).toBe('13px');
    expect(button.get('line-height')).toBe('20px');
    expect(button.get('letter-spacing')).toBe('normal');
    expect(properties(normalize(m3 + ' .b3-button svg')).get('width')).toBe('16px');
    expect(properties(normalize(m3 + ' .b3-button svg')).get('height')).toBe('16px');
    expect(desktop('.b3-button:not(.b3-button--icon):has(>svg:first-child)').get('padding-left')).toBe(
      'var(--rc-space-md)'
    );

    const mobileButton = mobile('.b3-button');
    expect(mobileButton.get('height')).toBe('40px');
    expect(mobileButton.get('min-height')).toBe('40px');
    expect(mobileButton.get('min-width')).toBe('0px');
    expect(mobileButton.get('gap')).toBe('var(--rc-space-sm)');
    expect(mobileButton.get('padding-top')).toBe('10px');
    expect(mobileButton.get('padding-bottom')).toBe('10px');
    expect(mobileButton.get('padding-left')).toBe('var(--rc-space-lg)');
    expect(mobileButton.get('padding-right')).toBe('var(--rc-space-lg)');
    expect(mobileButton.get('font-size')).toBe('var(--rc-typescale-label-large-size)');
    expect(mobileButton.get('line-height')).toBe('var(--rc-typescale-label-large-line-height)');
    expect(mobileButton.get('letter-spacing')).toBe('0.00625rem');
    expect(mobile('.b3-button svg').get('width')).toBe('20px');
    expect(mobile('.b3-button svg').get('height')).toBe('20px');

    const input = properties(normalize(m3 + ' .b3-text-field'));
    expect(input.get('height')).toBe('36px');
    expect(input.get('padding-left')).toBe('16px');
    expect(input.get('padding-right')).toBe('16px');
    expect(input.get('padding-top')).toBe('8px');
    expect(input.get('padding-bottom')).toBe('8px');
    expect(input.get('--b3-border-radius')).toBe('var(--rc-shape-corner-value-small)');
    expect(
      properties(normalize(m3 + ' .b3-text-field:not(:where(.b3-text-field--editor-font))')).get('font-size')
    ).toBe('13px');
    expect(
      properties(normalize(m3 + ' .b3-text-field:not(:where(.b3-text-field--editor-font))')).get('line-height')
    ).toBe('20px');
    const mobileInput = mobile('.b3-text-field');
    expect(mobileInput.get('height')).toBe('56px');
    expect(mobileInput.get('padding-left')).toBe('var(--rc-space-lg)');
    expect(mobileInput.get('padding-top')).toBe('16px');
    expect(mobileInput.get('--b3-border-radius')).toBe('var(--b3-border-radius-b)');
    expect(mobile('.b3-text-field:not(:where(.b3-text-field--editor-font))').get('font-size')).toBe(
      'var(--rc-typescale-body-large-size)'
    );

    const select = properties(normalize(m3 + ' .b3-select'));
    expect(select.get('height')).toBe('36px');
    expect(select.get('font-size')).toBe('13px');
    expect(select.get('line-height')).toBe('20px');
    expect(select.get('letter-spacing')).toBe('normal');
    expect(select.get('--b3-border-radius')).toBe('var(--rc-shape-corner-value-small)');
    const mobileSelect = mobile('.b3-select');
    expect(mobileSelect.get('height')).toBe('40px');
    expect(mobileSelect.get('font-size')).toBe('var(--rc-typescale-body-large-size)');
    expect(mobileSelect.get('letter-spacing')).toBe('0.03125rem');
    expect(mobileSelect.get('--b3-border-radius')).toBe('var(--b3-border-radius-b)');
  });

  it('选择框的悬停与聚焦不能清掉键盘焦点环', () => {
    const select = m3 + ' .b3-select';
    const ring = properties(select + ':focus-visible');
    expect(ring.get('outline-width')).toBe('2px');
    expect(ring.get('outline-color')).toContain('var(--rc-color-primary)');
    for (const state of [':hover', ':focus']) {
      const keys = [...properties(select + state + ':not(:disabled)').keys()];
      expect(keys.filter((name) => name.startsWith('outline'))).toEqual([]);
    }
  });

  it('UnoCSS 引用有基础值、局部声明或显式回退', () => {
    const baseline = properties('*');
    const required = [
      'ring-inset',
      'ring-offset-width',
      'ring-offset-color',
      'ring-width',
      'ring-color',
      'ring-offset-shadow',
      'ring-shadow',
      'shadow-inset',
      'shadow',
    ];
    for (const selector of ['*', '::before', '::after']) {
      const defined = properties(selector);
      expect(
        required.filter((key) => !defined.has('--un-' + key)),
        selector
      ).toEqual([]);
    }
    const missing = new Set<string>();
    let references = 0;
    for (const rule of rules) {
      const local = new Set(rule.nodes.filter((node) => node.type === 'decl').map((decl) => decl.prop));
      rule.walkDecls(({ value }) => {
        for (const [, name, delimiter] of value.matchAll(/var\(\s*(--un-[\w-]+)\s*([,)])/g)) {
          references++;
          if (delimiter !== ',' && !baseline.has(name) && !local.has(name)) missing.add(rule.selector + ' → ' + name);
        }
      });
    }
    expect(references).toBeGreaterThan(0);
    expect([...missing]).toEqual([]);
  });
});

describe('components / @apply resolves to --rc-* contracts', () => {
  const fixture = parse(inject('utilitiesCss'));
  const values = properties('.rc-fixture', fixture);

  it('背景、文字、悬浮层分别使用对应颜色', () => {
    expect(values.get('background-color')).toContain('color-mix(in oklab, var(--rc-color-surface)');
    expect(values.get('background-color')).toContain('--un-bg-opacity');
    expect(values.get('color')).toContain('color-mix(in oklab, var(--rc-color-on-surface)');
    expect(properties('.rc-fixture:hover', fixture).get('background-color')).toContain(
      'var(--rc-color-surface-container)'
    );
  });

  it('正文工具类同时映射字号和行高', () => {
    expect(values.get('font-size')).toBe('var(--rc-typescale-body-large-size)');
    expect(values.get('line-height')).toBe('var(--rc-typescale-body-large-line-height)');
  });

  it('间距、圆角和阴影使用各自的主题变量', () => {
    expect(values.get('padding')).toBe('var(--rc-space-md)');
    expect(values.get('border-radius')).toBe('var(--rc-shape-corner-value-medium)');
    expect(values.get('--un-shadow')).toContain('var(--rc-shadow-level1)');
    expect(fixture.toString()).not.toContain('--rc-elevation-');
  });
});

describe('components / B22 colors and fontSize keys are disjoint', () => {
  const theme = unoConfig.theme as {
    colors?: Record<string, unknown>;
    fontSize?: Record<string, unknown>;
  };

  it('shares no key between theme.colors and theme.fontSize', () => {
    const colorKeys = Object.keys(theme.colors ?? {});
    const fontSizeKeys = Object.keys(theme.fontSize ?? {});
    expect(colorKeys.length).toBeGreaterThan(0);
    expect(fontSizeKeys.length).toBeGreaterThan(0);
    expect(colorKeys.filter((key) => fontSizeKeys.includes(key))).toEqual([]);
  });
});

describe('components / B8 theme keys all come from the --rc-* contract', () => {
  const theme = unoConfig.theme as Record<string, unknown>;

  const collectVariables = (value: unknown, into: string[] = []): string[] => {
    if (typeof value === 'string') {
      for (const match of value.matchAll(/var\((--[\w-]+)/g)) into.push(match[1]);
    } else if (Array.isArray(value)) {
      for (const item of value) collectVariables(item, into);
    } else if (value && typeof value === 'object') {
      for (const item of Object.values(value as Record<string, unknown>)) collectVariables(item, into);
    }
    return into;
  };

  const themeVariables = [...new Set(collectVariables(theme))];

  it('UnoCSS 主题只引用实际定义的 --rc-* 变量', () => {
    const root = properties(m3);
    expect(themeVariables.length).toBeGreaterThan(0);
    expect(themeVariables.filter((name) => !name.startsWith('--rc-') || !root.has(name))).toEqual([]);
  });

  it('每个颜色工具类都对应同名颜色角色', () => {
    const colors = theme.colors as Record<string, string>;
    const roles = [...properties(m3).keys()].filter((name) =>
      /^--rc-(color-|static-|(?:on-)?(?:success|warning|info))/.test(name)
    );
    expect(roles.length).toBeGreaterThan(0);
    for (const name of roles) {
      const key = name.replace(/^--rc-(?:color-)?/, '');
      expect(colors[key], key).toContain('var(' + name + ')');
    }
  });

  it('每个阴影等级使用同级阴影配方', () => {
    const levels = [0, 1, 2, 3, 4, 5].map((level) => 'level' + level);
    expect(theme.boxShadow).toEqual(Object.fromEntries(levels.map((key) => [key, 'var(--rc-shadow-' + key + ')'])));
  });
});

describe('components / B2 B15 B16 B23 component style guards', () => {
  const files = [...styles, ...mixins].map((file) => ({ file, source: stripComments(readFileSync(file, 'utf8')) }));
  const matching = (pattern: RegExp) => files.filter(({ source }) => pattern.test(source)).map(({ file }) => file);

  it('组件颜色使用工具类，避免写入字面色或直接读取 --rc-*', () => {
    expect(matching(/#[0-9a-fA-F]{3,8}|\b(?:rgba?|hsla?|oklch|oklab|lch|lab|color|hwb)\(/)).toEqual([]);
    expect(matching(/var\(\s*--rc-/)).toEqual([]);
  });

  it('宿主尺寸仅由桥接层接管，组件不直接读写 --b3-ui-*', () => {
    expect(matching(/var\(\s*--b3-ui-|--b3-ui-[\w-]+\s*:/)).toEqual([]);
  });

  it('暗色模式使用宿主主题属性', () => {
    expect(matching(/@media[^{]*prefers-color-scheme\s*:\s*dark/)).toEqual([]);
    expect(matching(/(^|[\s,{>+~])\.dark(?![\w-])/)).toEqual([]);
  });

  it('mixins/ compiles to no CSS on its own', () => {
    // 只含 @mixin / @function 的文件单独编译出来必须是空样式表，否则说明它偷偷带了选择器。
    const violations = mixins.filter((file) => {
      const css = stripComments(compile(file, { loadPaths: [join(repoRoot, 'node_modules')] }).css);
      return css.replace(/@charset\s+"[^"]*";/g, '').trim().length > 0;
    });
    expect(violations).toEqual([]);
  });

  // Chromium 会丢弃含嵌套 :has() 的整组选择器，Sass 编译成功也可能没有样式。
  it('never nests :has() inside :has()', () => {
    for (const { index } of compiled.matchAll(/:has\(/g)) {
      let depth = 1;
      for (let i = index + 5; depth && i < compiled.length; i++) {
        if (compiled[i] === '(') depth++;
        if (compiled[i] === ')') depth--;
        if (compiled.startsWith(':has(', i)) throw new Error(compiled.slice(index, i + 5));
      }
    }
  });

  it('间距工具类只允许语义刻度、指定尺寸或归零', () => {
    const numeric = /^(?:important-)?-?(?:[pm][xytrbl]?|gap(?:-[xy])?)-(\d*\.?\d+)$/;
    const violations = files.flatMap(({ file, source }) => {
      return [...source.matchAll(/@apply\s+([^;]+)/g)].flatMap(([, group]) =>
        group
          .split(/[\s():]+/)
          .filter((token) => Number(token.match(numeric)?.[1]) > 0)
          .map((token) => file + ' ' + token)
      );
    });
    expect(violations).toEqual([]);
  });
});

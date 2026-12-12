/* token layer / 契约与选择器约束。
 * 编译产物与查询助手见 ./helpers；拆分只为文件可读性，断言口径不变。 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  tokensDir,
  stripComments,
  compiledCss,
  declarations,
  uniqueNames,
  namesMatching,
  collectScss,
  selectorsOf,
  COLOR_ROLES,
  SHAPE_VALUES,
  SHAPE_CORNERS,
  MOTION_DURATIONS,
  MOTION_EASINGS,
  MOTION_SPRINGS,
  STATE_LAYERS,
  STATE_FOCUS,
  TYPESCALE_LEVELS,
  TYPESCALE_PROPERTIES,
  DERIVED_ROLES,
  STATIC_TONES,
  DEPRECATED_TOKENS,
} from './helpers';

describe('token layer / B7 contract completeness', () => {
  const expectedNames = [
    ...COLOR_ROLES.map((role) => '--rc-color-' + role),
    ...SHAPE_VALUES.map((value) => '--rc-shape-corner-value-' + value),
    ...SHAPE_CORNERS.map((corner) => '--rc-shape-corner-' + corner),
    ...[0, 1, 2, 3, 4, 5].map((level) => '--rc-elevation-level' + level),
    ...MOTION_DURATIONS.map((duration) => '--rc-motion-duration-' + duration),
    ...MOTION_EASINGS.map((easing) => '--rc-motion-easing-' + easing),
    ...MOTION_SPRINGS.map((spring) => '--rc-motion-' + spring),
    '--rc-motion-path',
    ...STATE_LAYERS.map((state) => '--rc-' + state),
    ...STATE_FOCUS.map((focus) => '--rc-' + focus),
    ...TYPESCALE_LEVELS.flatMap((level) =>
      TYPESCALE_PROPERTIES.map((property) => '--rc-typescale-' + level + '-' + property)
    ),
    ...TYPESCALE_LEVELS.flatMap((level) =>
      TYPESCALE_PROPERTIES.map((property) => '--rc-typescale-emphasized-' + level + '-' + property)
    ),
    ...DERIVED_ROLES.map((role) => '--rc-' + role),
    ...STATIC_TONES.map((tone) => '--rc-static-' + tone),
    ...['xs', 'sm', 'md', 'lg', 'xl'].map((step) => '--rc-space-' + step),
    ...[0, 1, 2, 3, 4, 5].map((level) => '--rc-shadow-level' + level),
  ];

  const rcNames = namesMatching(/^--rc-/);

  it('has no missing contract name', () => {
    expect(expectedNames.filter((name) => !rcNames.includes(name))).toEqual([]);
  });

  it('has no contract name outside the documented set', () => {
    expect(rcNames.filter((name) => !expectedNames.includes(name))).toEqual([]);
  });

  it('counts 592 unique --rc-* names (48 + 24 + 6 + 45 + 5 + 3 + 210 + 210 + 12 + 18 + 5 + 6)', () => {
    // 架构 §13.4 B7 写的 648 是「颜色算亮暗 96 + 静态算含重复 22」的口径；
    // 唯一变量名口径是 592，二者差异全部来自重复声明，不是契约缺失。
    expect(rcNames).toHaveLength(592);
  });
});

describe('token layer / B17 deprecated tokens', () => {
  it('never emits any of the deprecated token names', () => {
    const css = stripComments(compiledCss);
    for (const token of DEPRECATED_TOKENS) {
      expect(css).not.toContain(token);
    }
  });
});

describe('token layer / B11 no variable self reference', () => {
  it('never references its own name from a value', () => {
    const selfReferences = declarations.filter((declaration) =>
      declaration.value.includes('var(' + declaration.name + ')')
    );
    expect(selfReferences.map((declaration) => declaration.name)).toEqual([]);
  });
});

describe('token layer / B26 UnoCSS baseline variables', () => {
  const UN_BASELINE = [
    '--un-ring-inset',
    '--un-ring-offset-width',
    '--un-ring-offset-color',
    '--un-ring-width',
    '--un-ring-color',
    '--un-ring-offset-shadow',
    '--un-ring-shadow',
    '--un-shadow-inset',
    '--un-shadow',
  ];

  it('defines all 9 --un-* baseline variables', () => {
    const defined = new Set(uniqueNames.filter((name) => name.startsWith('--un-')));
    expect(UN_BASELINE.filter((name) => !defined.has(name))).toEqual([]);
    expect(defined.size).toBe(9);
  });

  it('resolves every var(--un-*) reference in the product', () => {
    const defined = new Set(uniqueNames.filter((name) => name.startsWith('--un-')));
    const referenced = [...stripComments(compiledCss).matchAll(/var\((--un-[\w-]+)/g)].map((match) => match[1]);
    expect(referenced.filter((name) => !defined.has(name))).toEqual([]);
  });
});

describe('token layer / B4 no component selectors', () => {
  const tokenFiles = collectScss(tokensDir);

  it('only declares :root / :root[attr] selectors', () => {
    const violations = tokenFiles.flatMap((file) =>
      selectorsOf(readFileSync(file, 'utf8'))
        .filter((selector) => !/^:root(\[[^\]]*\])*$/.test(selector))
        .map((selector) => file + ': ' + selector)
    );
    expect(violations).toEqual([]);
  });

  it('never writes a class or id selector', () => {
    const violations = tokenFiles.flatMap((file) =>
      selectorsOf(readFileSync(file, 'utf8'))
        .filter((selector) => /[.#]/.test(selector))
        .map((selector) => file + ': ' + selector)
    );
    expect(violations).toEqual([]);
  });

  /* --b3-* 分两个命名空间，各由一个文件独占：
   *   bridge.scss  颜色槽（--b3-theme-* / --b3-card-* / …），值必须溯源到 --rc-*
   *   host.scss    布局度量（--b3-ui-*），值必须是字面量，必须落在 :root
   * 拆开是因为两者约束相反：颜色要跟着 M3 角色走，度量要脱离角色、只跟宿主契约。
   * 混在一个文件里时这两套断言只能二选一，守卫就失效了。 */
  const BRIDGE = join(tokensDir, 'bridge.scss');
  const HOST = join(tokensDir, 'host.scss');

  it('only bridge.scss is allowed to define --b3-* colors', () => {
    const violations = tokenFiles
      .filter((file) => !file.endsWith(BRIDGE))
      .filter((file) => /--b3-(?!ui-)[\w-]+\s*:/.test(stripComments(readFileSync(file, 'utf8'))));
    expect(violations).toEqual([]);
  });

  it('only host.scss is allowed to define --b3-ui-*', () => {
    const violations = tokenFiles
      .filter((file) => !file.endsWith(HOST))
      .filter((file) => /--b3-ui-[\w-]+\s*:/.test(stripComments(readFileSync(file, 'utf8'))));
    expect(violations).toEqual([]);
  });

  it('host.scss keeps every declaration on :root so host JS can read it', () => {
    const source = stripComments(readFileSync(HOST, 'utf8'));
    const selectors = selectorsOf(source);
    expect(selectors.length).toBeGreaterThan(0);
    /* 思源用 getComputedStyle(document.documentElement) 取 --b3-ui-* 去设
     * Electron 标题栏按钮高度，只有 :root（及 :root[attr]）上的值它读得到。 */
    expect(selectors.filter((selector) => !/^:root(\[[^\]]*\])*$/.test(selector))).toEqual([]);
  });
});

/* token layer / 声明数与结构。
 * 编译产物与查询助手见 ./helpers；拆分只为文件可读性，断言口径不变。 */

import { describe, expect, it } from 'vitest';
import { blocks, declarations, countMatching, namesMatching, splitTopLevel } from './helpers';

describe('token layer / B6 declaration counts', () => {
  it('lands the exact number of declarations per token family', () => {
    expect(countMatching(/^--md-ref-palette-/)).toBe(239);
    expect(countMatching(/^--md-ref-typeface-/)).toBe(5);
    expect(countMatching(/^--rc-shape-/)).toBe(24);
    expect(countMatching(/^--rc-elevation-/)).toBe(6);
    expect(countMatching(/^--rc-motion-/)).toBe(45);
    // 注意：--rc-state-focus-indicator-* 不会命中 focus-state-layer-opacity（后者没有 indicator 段），
    // 但两者共用 --rc-state-* 前缀，所以仍用完整名断言，不用前缀计数。
    expect(countMatching(/^--rc-state-(hover|focus|pressed|dragged|disabled)-state-layer-opacity$/)).toBe(5);
    expect(countMatching(/^--rc-state-focus-indicator-(inner-offset|outer-offset|thickness)$/)).toBe(3);
    expect(countMatching(/^--rc-typescale-(?!emphasized-)/)).toBe(210);
    expect(countMatching(/^--rc-typescale-emphasized-/)).toBe(210);
  });

  it('totals 843 declarations / 795 unique names for the M3 design layer', () => {
    // 843 = 239 palette + 5 typeface + 48×2 color + 24 shape + 6 elevation + 45 motion
    //      + 5 state + 3 focus + 210 typescale + 210 emphasized（§3.1）。
    const materialDeclarations = declarations
      .filter((declaration) => declaration.name.startsWith('--md-ref-') || declaration.name.startsWith('--rc-'))
      .filter(
        (declaration) =>
          !/^--rc-(?:success|warning|info|on-success|on-warning|on-info|success-container|warning-container|info-container|on-success-container|on-warning-container|on-info-container)$/.test(
            declaration.name
          ) &&
          !declaration.name.startsWith('--rc-static-') &&
          !declaration.name.startsWith('--rc-shadow-') &&
          !declaration.name.startsWith('--rc-space-') &&
          !declaration.name.startsWith('--rc-size-')
      );
    expect(materialDeclarations).toHaveLength(843);
    expect(new Set(materialDeclarations.map((declaration) => declaration.name)).size).toBe(795);
  });

  it('lands 48 colors per mode, 96 declarations in total', () => {
    expect(countMatching(/^--rc-color-/)).toBe(96);
    expect(namesMatching(/^--rc-color-/)).toHaveLength(48);
  });

  it('lands 24 derived declarations (12 roles x light/dark) with 12 unique names', () => {
    expect(
      countMatching(
        /^--rc-(?:success|warning|info|on-success|on-warning|on-info|success-container|warning-container|info-container|on-success-container|on-warning-container|on-info-container)$/
      )
    ).toBe(24);
    expect(
      namesMatching(
        /^--rc-(?:success|warning|info|on-success|on-warning|on-info|success-container|warning-container|info-container|on-success-container|on-warning-container|on-info-container)$/
      )
    ).toHaveLength(12);
  });

  it('lands 18 unique static annotation colors', () => {
    // 架构 §4.4 的 22 含 4 处重复（green-40/-90、purple-40/-90 在 PDF 组与图表组各一次）；
    // CSS 同名重复声明会互相覆盖，所以唯一名只有 18 个。
    expect(countMatching(/^--rc-static-/)).toBe(18);
    expect(namesMatching(/^--rc-static-/)).toHaveLength(18);
  });

  it('lands 5 spacing and 6 shadow extension tokens', () => {
    expect(countMatching(/^--rc-space-/)).toBe(5);
    expect(countMatching(/^--rc-shadow-level[0-5]$/)).toBe(6);
  });
});

describe('token layer / B14 + B20 light and dark color blocks', () => {
  /** 只保留颜色声明：亮色 :root 块同时承载 shape / typescale 等其它族。 */
  const colorBlocks = blocks
    .filter((block) => block.declarations.some((declaration) => declaration.name.startsWith('--rc-color-')))
    .map((block) => ({
      selector: block.selector,
      declarations: block.declarations.filter((declaration) => declaration.name.startsWith('--rc-color-')),
    }));

  it('defines exactly two color blocks: :root and :root[data-theme-mode=dark]', () => {
    expect(colorBlocks.map((block) => block.selector)).toEqual([':root', ':root[data-theme-mode=dark]']);
  });

  it('defines the same 48 keys in both modes', () => {
    const [light, dark] = colorBlocks.map((block) => block.declarations.map((declaration) => declaration.name));
    expect(light).toHaveLength(48);
    expect(dark).toHaveLength(48);
    expect([...dark].sort()).toEqual([...light].sort());
  });

  it('keeps the key order identical in both modes', () => {
    const [light, dark] = colorBlocks.map((block) => block.declarations.map((declaration) => declaration.name));
    expect(dark).toEqual(light);
  });

  it('defines the palette exactly once (mode independent)', () => {
    const paletteBlocks = blocks.filter((block) =>
      block.declarations.some((declaration) => declaration.name.startsWith('--md-ref-palette-'))
    );
    expect(paletteBlocks).toHaveLength(1);
    expect(paletteBlocks[0].selector).toBe(':root');
  });
});

describe('token layer / B24 shadow recipes', () => {
  const shadows = declarations.filter((declaration) => /^--rc-shadow-level[0-5]$/.test(declaration.name));

  it('covers level0-level5 exactly once', () => {
    expect(shadows.map((shadow) => shadow.name)).toEqual(
      [0, 1, 2, 3, 4, 5].map((level) => '--rc-shadow-level' + level)
    );
  });

  it('expresses each level as two layers (key + ambient)', () => {
    for (const shadow of shadows) {
      const layers = splitTopLevel(shadow.value);
      expect(layers).toHaveLength(2);
      for (const layer of layers) expect(layer).toContain('color-mix(');
    }
  });
});

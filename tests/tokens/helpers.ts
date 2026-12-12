/*
 * Token 层断言共用的编译产物与查询助手。
 * 全部基于 sass 编译 src/theme.scss 的真实产物，不读中间文件、不做源码字符串猜测。
 */

import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { compile } from 'sass';

/* Token 层断言（架构 §13.4 B4 / B6 / B7 / B11 / B12 / B14 / B17 / B20 / B24）。
 *
 * 全部基于 sass 编译 src/theme.scss 的真实产物，不读中间文件、不做源码字符串猜测。
 * 条数口径与 §3.1 / §4.3 一致：颜色 48 唯一 × 亮暗两份 = 96 条声明；
 * 静态标注落地 18 个唯一名（§4.4 的 22 是含 green-40/-90、purple-40/-90 各重复一次的计数）。
 */

export const repoRoot = join(import.meta.dirname, '..', '..');
export const srcDir = join(repoRoot, 'src');
export const tokensDir = join(srcDir, 'tokens');

export const stripComments = (text: string) =>
  text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/@charset[^;]*;/g, '');

export interface Declaration {
  name: string;
  value: string;
}

export const toDeclarations = (css: string): Declaration[] =>
  [...stripComments(css).matchAll(/(--[\w-]+)\s*:\s*([^;{}]*);/g)].map((match) => ({
    name: match[1],
    value: match[2].trim(),
  }));

export interface Block {
  selector: string;
  declarations: Declaration[];
}

export const toBlocks = (css: string): Block[] =>
  [...stripComments(css).matchAll(/([^{}]*)\{([^{}]*)\}/g)].map((match) => ({
    selector: match[1].trim(),
    declarations: toDeclarations(match[2]),
  }));

export const compiledCss = compile(join(srcDir, 'theme.scss'), { loadPaths: [join(repoRoot, 'node_modules')] }).css;
export const allBlocks = toBlocks(compiledCss);
// Fluent 是独立的契约覆盖块，不重复计入 M3 设计层的变量计数。
export const blocks = allBlocks.filter((block) => !/data-rc-style\s*=\s*['"]?fluent/.test(block.selector));
export const declarations = blocks.flatMap((block) => block.declarations);
export const uniqueNames = [...new Set(declarations.map((declaration) => declaration.name))];

export const countMatching = (pattern: RegExp) =>
  declarations.filter((declaration) => pattern.test(declaration.name)).length;
export const namesMatching = (pattern: RegExp) => uniqueNames.filter((name) => pattern.test(name));

/** 48 个 sys-color 角色（M3 官方 50 条减去 surface-tint / surface-tint-color 两条弃用）。 */
export const COLOR_ROLES = [
  'background',
  'on-background',
  'surface',
  'on-surface',
  'surface-variant',
  'on-surface-variant',
  'surface-dim',
  'surface-bright',
  'surface-container-lowest',
  'surface-container-low',
  'surface-container',
  'surface-container-high',
  'surface-container-highest',
  'inverse-surface',
  'inverse-on-surface',
  'outline',
  'outline-variant',
  'shadow',
  'scrim',
  'primary',
  'on-primary',
  'primary-container',
  'on-primary-container',
  'inverse-primary',
  'primary-fixed',
  'primary-fixed-dim',
  'on-primary-fixed',
  'on-primary-fixed-variant',
  'secondary',
  'on-secondary',
  'secondary-container',
  'on-secondary-container',
  'secondary-fixed',
  'secondary-fixed-dim',
  'on-secondary-fixed',
  'on-secondary-fixed-variant',
  'tertiary',
  'on-tertiary',
  'tertiary-container',
  'on-tertiary-container',
  'tertiary-fixed',
  'tertiary-fixed-dim',
  'on-tertiary-fixed',
  'on-tertiary-fixed-variant',
  'error',
  'on-error',
  'error-container',
  'on-error-container',
];

export const SHAPE_VALUES = [
  'none',
  'extra-small',
  'small',
  'medium',
  'large',
  'large-increased',
  'extra-large',
  'extra-large-increased',
  'extra-extra-large',
];

export const SHAPE_CORNERS = [
  ...SHAPE_VALUES,
  'full',
  'extra-small-top',
  'large-top',
  'extra-large-top',
  'large-start',
  'large-end',
];

export const MOTION_DURATIONS = [
  'short1',
  'short2',
  'short3',
  'short4',
  'medium1',
  'medium2',
  'medium3',
  'medium4',
  'long1',
  'long2',
  'long3',
  'long4',
  'extra-long1',
  'extra-long2',
  'extra-long3',
  'extra-long4',
];

export const MOTION_EASINGS = [
  'standard',
  'standard-accelerate',
  'standard-decelerate',
  'emphasized',
  'emphasized-accelerate',
  'emphasized-decelerate',
  'legacy',
  'legacy-accelerate',
  'legacy-decelerate',
  'linear',
];

/** spring 18 条 = 3 速度 × 2 种类 × {本体, -damping, -stiffness}。 */
export const MOTION_SPRINGS = ['default', 'fast', 'slow'].flatMap((speed) =>
  ['spatial', 'effects'].flatMap((kind) => [
    'spring-' + speed + '-' + kind,
    'spring-' + speed + '-' + kind + '-damping',
    'spring-' + speed + '-' + kind + '-stiffness',
  ])
);

export const STATE_LAYERS = ['hover', 'focus', 'pressed', 'dragged', 'disabled'].map(
  (state) => 'state-' + state + '-state-layer-opacity'
);

/** 焦点环 3 条：模块 md-sys-state-focus-indicator 去 md-sys- 加 --rc-（§4.1）。 */
export const STATE_FOCUS = ['inner-offset', 'outer-offset', 'thickness'].map((part) => 'state-focus-indicator-' + part);

export const TYPESCALE_LEVELS = [
  'display-large',
  'display-medium',
  'display-small',
  'headline-large',
  'headline-medium',
  'headline-small',
  'title-large',
  'title-medium',
  'title-small',
  'body-large',
  'body-medium',
  'body-small',
  'label-large',
  'label-medium',
  'label-small',
];

export const TYPESCALE_PROPERTIES = [
  'size',
  'line-height',
  'weight',
  'font',
  'tracking',
  'wght',
  'opsz',
  'slnt',
  'wdth',
  'crsv',
  'fill',
  'grad',
  'hexp',
  'rond',
];

export const DERIVED_ROLES = ['success', 'warning', 'info'].flatMap((role) => [
  role,
  'on-' + role,
  role + '-container',
  'on-' + role + '-container',
]);

export const STATIC_TONES = [
  'red-40',
  'red-90',
  'orange-40',
  'orange-90',
  'yellow-40',
  'yellow-90',
  'yellow-80',
  'green-40',
  'green-90',
  'green-30',
  'pink-40',
  'pink-90',
  'blue-40',
  'blue-90',
  'purple-40',
  'purple-90',
  'cyan-40',
  'cyan-90',
];

export const DEPRECATED_TOKENS = [
  'surface-tint',
  'surface-tint-color',
  'label-medium-text-transform',
  'label-large-weight-prominent',
  'label-medium-weight-prominent',
];

/** 按顶层逗号切分 box-shadow 的多层值，括号内的逗号不算。 */
export const splitTopLevel = (value: string): string[] => {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const char of value) {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (char === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
      continue;
    }
    current += char;
  }
  parts.push(current.trim());
  return parts.filter((part) => part.length > 0);
};

export const collectScss = (dir: string): string[] => {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...collectScss(fullPath));
    else if (entry.name.endsWith('.scss')) files.push(fullPath);
  }
  return files;
};

/** Sass 插值 #{...} 里的花括号不是选择器边界，先抹掉再找规则头。 */
export const selectorsOf = (scss: string) =>
  [
    ...stripComments(scss)
      .replace(/#\{[^}]*\}/g, 'x')
      .matchAll(/([^{}]*)\{/g),
  ]
    .map((match) => match[1].trim())
    .filter((selector) => selector.length > 0 && !selector.startsWith('@'));

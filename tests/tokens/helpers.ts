import { join } from 'node:path';
import { css, normalize } from '../theme-css';
import { repoRoot } from '../style-files';

export const tokensDir = join(repoRoot, 'src/tokens');
export const dark = ':root[data-theme-mode=dark]';
export const declarations: { selector: string; name: string; value: string }[] = [];
css.walkDecls(/^--/, (decl) => {
  if (decl.parent?.type === 'rule') {
    declarations.push({ selector: normalize(decl.parent.selector), name: decl.prop, value: decl.value });
  }
});

export const stripComments = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

export const DEPRECATED_TOKENS = [
  'surface-tint',
  'surface-tint-color',
  'label-medium-text-transform',
  'label-large-weight-prominent',
  'label-medium-weight-prominent',
];

/** Sass 插值中的花括号不属于选择器。 */
export const selectorsOf = (scss: string) =>
  [
    ...stripComments(scss)
      .replace(/#\{[^}]*\}/g, 'x')
      .matchAll(/([^{};]*)\{/g),
  ]
    .map((match) => normalize(match[1].trim()))
    .filter((selector) => selector.length > 0 && !selector.startsWith('@'));

import { parse, type Rule } from 'postcss';
import { inject } from 'vitest';

export const css = parse(inject('themeCss'));
export const rules: Rule[] = [];
css.walkRules((rule) => {
  rules.push(rule);
});

// Sass 和 UnoCSS 对简单属性值的引号处理不同。
export const normalize = (selector: string) => selector.replace(/=(['"])([\w-]+)\1\]/g, '=$2]');

export function properties(selector: string, sheet = css) {
  const values = new Map<string, string>();
  sheet.walkRules((rule) => {
    if (!rule.selectors.some((s) => normalize(s) === selector)) return;
    rule.walkDecls((decl) => {
      values.set(decl.prop, decl.value);
    });
  });
  return values;
}

import { parse, type Rule } from 'postcss';
import { inject } from 'vitest';
import { normalize } from './style-scope';
export { normalize } from './style-scope';

export const css = parse(inject('themeCss'));
export const rules: Rule[] = [];
css.walkRules((rule) => {
  rules.push(rule);
});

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

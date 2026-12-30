import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Root } from 'postcss';
import { scopeOf, type StyleName } from '../style-scope.ts';
import { fixtures, origin, type Snapshot } from './inventory.ts';

export const slots = new Set(readFileSync(join(fixtures, 'colors.txt'), 'utf8').trim().split(/\s+/));
type Strategy = 'direct' | 'mirror' | 'input' | 'native';
const groups = JSON.parse(readFileSync(join(fixtures, 'policy.json'), 'utf8'));
export const policy = new Map<string, Strategy>();
for (const strategy of ['direct', 'mirror', 'input', 'native'] as const) {
  for (const name of groups[strategy]) {
    if (policy.has(name)) throw new Error('重复登记 ' + name);
    policy.set(name, strategy);
  }
}

export const isHostVariable = (name: string) => name.startsWith('--b3-') || policy.has(name);

// 保留字体名称中的空格，忽略构建器对引号和公式空白的改写。
const normalize = (value: string) =>
  value.replace(/('[^']*'|"[^"]*")|\s+/g, (s, literal) => (literal ? JSON.stringify(s.slice(1, -1)) : ''));

export function coverage(css: Root, style: StyleName = 'm3') {
  const root = new Set<string>(),
    local = new Set<string>(),
    common = new Set<string>(),
    conditional = new Set<string>();
  const values = new Map<string, Set<string>>();
  css.walkDecls(/^--/, ({ prop, parent, value }) => {
    if (parent?.type !== 'rule' || !isHostVariable(prop)) return;
    for (const selector of parent.selectors) {
      const scope = scopeOf(selector);
      if (!scope?.styles.includes(style)) continue;
      if (!values.has(prop)) values.set(prop, new Set());
      values.get(prop)!.add(normalize(value));
      if (!scope.rest) {
        root.add(prop);
        if (scope.styles.length > 1) common.add(prop);
      } else if (/^(?:\.[\w-]+|\[[^\]]+\]|:not\(\[[^\]]+\]\))*$/.test(scope.rest))
        conditional.add(prop + ' ' + scope.rest);
      else local.add(prop);
    }
  });
  return { root, local, common, conditional, values };
}

// 回退值可能包含嵌套的 var()、calc() 或字体列表。
function fallbacks(value: string, name: string) {
  const expressions: string[] = [];
  for (const m of value.matchAll(/var\(\s*(--[\w-]+)\s*,/g)) {
    if (m[1] !== name) continue;
    const start = m.index + m[0].length;
    let depth = 0;
    for (let i = start; i < value.length; i++) {
      if (value[i] === '(') depth++;
      if (value[i] === ')' && depth-- === 0) {
        expressions.push(value.slice(start, i));
        break;
      }
    }
  }
  return expressions;
}

export function audit(host: Snapshot, css: Root) {
  const problems = new Set<string>();
  const m3 = coverage(css);
  // 所有风格都要保留宿主计算和运行时输入，包括遗漏风格条件的声明。
  css.walkDecls(/^--/, ({ prop }) => {
    const strategy = policy.get(prop);
    if (strategy === 'native' || strategy === 'input') problems.add('覆盖了 ' + strategy + ' ' + prop);
    if (isHostVariable(prop) && !host.variables[prop]) problems.add('未知宿主变量 ' + prop);
  });
  for (const name of policy.keys()) if (!host.variables[name]) problems.add('宿主已移除 ' + name);
  for (const name of slots)
    if (!host.variables[name]?.root?.some(([src]) => /daylight|midnight/.test(src)))
      problems.add('缺少内置颜色 ' + name);
  for (const [name, facts] of Object.entries(host.variables)) {
    const strategy = policy.get(name);
    if (!strategy) {
      problems.add('未登记 ' + name);
      continue;
    }
    if (strategy === 'native' || strategy === 'input') continue;
    if (facts.root && !m3.root.has(name)) {
      const matched = facts.root.every(([, s]) => m3.conditional.has(name + ' ' + s.replace(/^(?:html|:root)/, '')));
      if (!matched) problems.add('缺少 root 映射 ' + name);
    }
    if (facts.local && !m3.local.has(name)) problems.add('缺少 local 映射 ' + name);
    const refOnly = origin(facts) === 'ref';
    if (refOnly && !m3.values.has(name)) problems.add('缺少 ref 映射 ' + name);
    if (strategy !== 'mirror') continue;
    const expressions = refOnly
      ? facts.reads!.flatMap(([, , v]) => fallbacks(v, name))
      : [...(facts.root ?? []), ...(facts.local ?? [])].map(([, , v]) => v);
    if (!expressions.length) problems.add('宿主没有可沿用的公式 ' + name);
    for (const exp of expressions) {
      if (!m3.values.get(name)?.has(normalize(exp))) problems.add('公式不符 ' + name + ' → ' + exp.trim());
    }
  }
  return [...problems];
}

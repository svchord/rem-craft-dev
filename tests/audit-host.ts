import { strict as assert } from 'node:assert';
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse, type Root } from 'postcss';
import { repoRoot } from './style-files.ts';
import { scopeOf, type StyleName } from './style-scope.ts';
import { styleNames } from '../unocss/options.ts';

const fixture = (name: string) => readFileSync(join(repoRoot, 'tests/fixtures', name + '.txt'), 'utf8').trim();
export const slots = new Set(fixture('siyuan-color-slots').split(/\s+/));

type Origin = 'root' | 'local' | 'ref';
type Status = 'direct' | 'mirror' | 'input';
export const extra = new Map<string, { origin: Origin; status: Status }>();
for (const line of fixture('siyuan-host-extra').split(/\r?\n/)) {
  if (!line || line.startsWith('#')) continue;
  assert.match(line, /^(root|local|ref) (direct|mirror|input) --[\w-]+$/);
  const [origin, status, name] = line.split(' ') as [Origin, Status, string];
  assert.ok(!extra.has(name), '重复登记 ' + name);
  extra.set(name, { origin, status });
}

export const isHostVariable = (name: string) =>
  name.startsWith('--b3-') || name === '--sidebar-width' || extra.has(name);

function record(map: Map<string, Set<string>>, name: string, value: string) {
  if (!map.has(name)) map.set(name, new Set());
  // 引号风格和公式空白可被构建器改写，字体名内部的空格有意义。
  const normalized = value.replace(/('[^']*'|"[^"]*")|\s+/g, (part, literal) =>
    literal ? JSON.stringify(part.slice(1, -1)) : ''
  );
  map.get(name)!.add(normalized);
}

export function coverage(css: Root, style: StyleName = 'm3') {
  const common = new Set<string>();
  const root = new Set<string>();
  const local = new Set<string>();
  const values = new Map<string, Set<string>>();
  css.walkDecls(/^--/, ({ prop, parent, value }) => {
    if (parent?.type !== 'rule' || !isHostVariable(prop)) return;
    for (const selector of parent.selectors) {
      const scope = scopeOf(selector);
      if (!scope?.styles.includes(style)) continue;
      record(values, prop, value);
      if (!scope.rest) {
        root.add(prop);
        if (scope.styles.length > 1) common.add(prop);
      } else if (/^[ .]/.test(scope.rest) || scope.rest.includes(' ')) local.add(prop);
    }
  });
  return { common, root, local, values };
}

export function classify(result: ReturnType<typeof coverage>, name: string, origin: Origin) {
  const status = extra.get(name)?.status ?? 'direct';
  const covered = origin === 'ref' ? result.values.has(name) : result[origin].has(name);
  if (status === 'input') return result.values.has(name) ? 'conflict' : 'input';
  return covered ? status : 'missing';
}

// 回退值可以再包一层 var()，例如数据库单元格优先使用该行的条件色。
function fallback(value: string, start: number) {
  let depth = 0;
  for (let i = start; i < value.length; i++) {
    if (value[i] === '(') depth++;
    if (value[i] === ')') {
      if (depth === 0) return value.slice(start, i);
      depth--;
    }
  }
  return '';
}

export function inventory(sheets: Root[]) {
  const names = new Set<string>();
  const root = new Set<string>();
  const refs = new Set<string>();
  const mappings = new Map<string, Set<string>>();
  for (const css of sheets) {
    css.walkDecls(({ prop, value, parent }) => {
      if (prop.startsWith('--')) {
        names.add(prop);
        if (parent?.type === 'rule' && parent.selectors.some((s) => /^(?::where\()?:root(?:\[[^\]]+\])*\)?$/.test(s)))
          root.add(prop);
        if (extra.get(prop)?.status === 'mirror') record(mappings, prop, value);
      }
      for (const match of value.matchAll(/var\(\s*(--[\w-]+)\s*([,)])/g)) {
        const [, name, delimiter] = match;
        refs.add(name);
        const entry = extra.get(name);
        if (delimiter === ',' && entry?.origin === 'ref' && entry.status === 'mirror')
          record(mappings, name, fallback(value, match.index + match[0].length));
      }
    });
  }
  const origins = new Map<string, Origin>();
  for (const name of names) origins.set(name, root.has(name) ? 'root' : 'local');
  for (const name of refs) if (!names.has(name)) origins.set(name, 'ref');
  return { names, origins, mappings };
}

export function checkMappings(result: ReturnType<typeof coverage>, mappings: Map<string, Set<string>>) {
  const missing: string[] = [];
  for (const [name, expressions] of mappings) {
    for (const value of expressions) {
      if (!result.values.get(name)?.has(value)) missing.push(name + ' → ' + value);
    }
  }
  return missing;
}

if (import.meta.main) {
  const resources = process.argv[2];
  assert.ok(resources, '请传入思源 resources 目录');
  const read = (file: string) => parse(readFileSync(file, 'utf8'), { from: file });
  const builtin = (name: string) => read(join(resources, 'appearance/themes', name, 'theme.css'));
  const light = builtin('daylight');
  const dark = builtin('midnight');
  const defaults = inventory([light]).names;
  assert.deepEqual(defaults, inventory([dark]).names, '内置明暗主题变量名不同');
  assert.deepEqual(
    [...slots].filter((name) => !defaults.has(name)),
    [],
    '缺少内置颜色槽位'
  );

  const base = ['app', 'desktop', 'mobile'].flatMap((frontend) => {
    const cwd = join(resources, 'stage/build', frontend);
    const files = globSync('base*.css', { cwd });
    assert.ok(files.length, '未找到基础样式表 ' + cwd);
    return files.map((file) => read(join(cwd, file)));
  });
  const host = inventory([light, dark, ...base]);
  const css = read(join(repoRoot, 'dist/theme.css'));
  const b3 = [...host.names].filter((name) => name.startsWith('--b3-'));
  const violations: string[] = [];
  for (const [name, origin] of host.origins) {
    if (!extra.has(name) && (origin === 'ref' || !isHostVariable(name))) violations.push('未登记 ' + name);
  }
  for (const [name, entry] of extra) {
    if (entry.origin !== host.origins.get(name)) violations.push('宿主已移除或改变声明位置 ' + name);
    if (entry.status === 'mirror' && !host.mappings.has(name)) violations.push('宿主映射已改变 ' + name);
  }

  console.log(
    '内置主题',
    defaults.size,
    '含各端基础样式',
    host.names.size,
    '仅引用',
    host.origins.size - host.names.size
  );
  for (const style of styleNames) {
    const result = coverage(css, style);
    const { common, root, local } = result;
    const missing = b3.filter((name) => classify(result, name, host.origins.get(name)!) === 'missing');
    console.log(style, {
      思源变量: b3.length,
      共享映射: common.size,
      根节点含共享: b3.filter((name) => host.origins.get(name) === 'root' && root.has(name)).length,
      宿主仅局部声明已覆盖: b3.filter((name) => host.origins.get(name) === 'local' && local.has(name)).length,
      根映射另有局部声明: b3.filter((name) => root.has(name) && local.has(name)).length,
      未覆写: missing.length,
    });
    if (style !== 'm3') continue;
    for (const category of ['声明', '仅引用']) {
      const counts = { direct: 0, mirror: 0, input: 0, missing: 0, conflict: 0 };
      for (const [name, origin] of host.origins) {
        if ((origin === 'ref') !== (category === '仅引用')) continue;
        const status = classify(result, name, origin);
        counts[status]++;
        if (status === 'missing' || status === 'conflict') violations.push(status + ' ' + name);
        if (process.argv.includes('--details')) console.log(origin, status, name);
      }
      console.log('M3 全部自定义属性 · ' + category, counts);
    }
    for (const name of result.values.keys()) if (!host.origins.has(name)) violations.push('未知宿主变量 ' + name);
    violations.push(...checkMappings(result, host.mappings));
  }
  assert.deepEqual(violations, [], '宿主变量、映射或运行时输入发生变化');
}

import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse, type Root } from 'postcss';
import { repoRoot } from '../style-files.ts';

export const fixtures = join(repoRoot, 'tests/fixtures/siyuan');
export const snapshotFile = join(fixtures, 'host.json');

// 每一行保留条件、选择器与消费属性。同名变量可以在 root、后代和 var() 回退中分别出现。
type Site = [source: string, selector: string, value: string, property?: string];
export type Facts = { root?: Site[]; local?: Site[]; reads?: Site[] };
export type Snapshot = { version: string; variables: Record<string, Facts> };

export const origin = (facts: Facts) => (facts.root ? 'root' : facts.local ? 'local' : 'ref');
export const baseline = (): Snapshot => JSON.parse(readFileSync(snapshotFile, 'utf8'));

export function inventory(sheets: Map<string, Root>, version: string): Snapshot {
  const variables: Record<string, Facts> = {};
  const sites = new Map<string, Site>();
  for (const [source, css] of sheets) {
    css.walkDecls(({ prop, value, parent, important }) => {
      if (parent?.type !== 'rule') return;
      const conditions: string[] = [];
      for (let p = parent.parent; p?.type === 'atrule'; p = p.parent) conditions.unshift('@' + p.name + ' ' + p.params);
      const scope = [...conditions, parent.selector].join(' ').replace(/\s+/g, ' ');
      function add(name: string, kind: keyof Facts) {
        const property = kind === 'reads' ? prop : undefined;
        const expression = value + (important ? ' !important' : '');
        const key = JSON.stringify([name, kind, scope, expression, property]);
        const found = sites.get(key);
        if (found) {
          if (!found[0].split('+').includes(source)) found[0] += '+' + source;
          return;
        }
        const site: Site = [source, scope, expression];
        if (property) site.push(property);
        sites.set(key, site);
        const facts = (variables[name] ??= {});
        (facts[kind] ??= []).push(site);
      }
      if (prop.startsWith('--')) {
        for (const s of parent.selectors) {
          const root = /^(?::where\()?(?:html|:root)(?:\[[^\]]+\]|:lang\([^)]+\)|\.[\w-]+)*\)?$/.test(s);
          add(prop, root ? 'root' : 'local');
        }
      }
      for (const [, name] of value.matchAll(/var\(\s*(--[\w-]+)\s*[,)]/g)) add(name, 'reads');
    });
  }
  return {
    version,
    variables: Object.fromEntries(
      Object.keys(variables)
        .sort()
        .map((key) => [key, variables[key]])
    ),
  };
}

export function scan(dir: string): Snapshot {
  const read = (file: string) => readFileSync(join(dir, file), 'utf8');
  const sheets = new Map<string, Root>();
  for (const name of ['daylight', 'midnight'])
    sheets.set(name, parse(read('appearance/themes/' + name + '/theme.css')));
  for (const name of ['app', 'desktop', 'mobile']) {
    const folder = 'stage/build/' + name;
    const files = globSync('base*.css', { cwd: join(dir, folder) }).sort();
    if (!files.length) throw new Error('缺少 ' + folder + '/base*.css');
    sheets.set(name, parse(files.map((f) => read(folder + '/' + f)).join('\n')));
  }
  return inventory(sheets, JSON.parse(read('app/package.json')).version);
}

export function diff(before: Snapshot, after: Snapshot) {
  const changes: string[] = [];
  const a = before.variables,
    b = after.variables;
  for (const name of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (!a[name]) changes.push('新增 ' + name);
    else if (!b[name]) changes.push('移除 ' + name);
    else
      for (const part of ['root', 'local', 'reads'] as const) {
        if (JSON.stringify(a[name][part]) !== JSON.stringify(b[name][part])) changes.push('变化 ' + name + ' ' + part);
      }
  }
  return changes;
}

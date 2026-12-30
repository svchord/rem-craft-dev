import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { parse } from 'postcss';
import { styleNames } from '../../unocss/options.ts';
import { repoRoot } from '../style-files.ts';
import { audit, coverage, policy } from './audit.ts';
import { baseline, diff, origin, scan, snapshotFile } from './inventory.ts';

const [action, ...args] = process.argv.slice(2);
const dir =
  args.find((a) => !a.startsWith('--')) ??
  process.env.SIYUAN_RESOURCES ??
  join(homedir(), 'AppData/Local/Programs/SiYuan/resources');
if (!existsSync(dir)) throw new Error('请传入思源 resources 目录或设置 SIYUAN_RESOURCES');
const host = scan(dir);
const items = Object.entries(host.variables);
console.log(
  '思源',
  host.version,
  '全部',
  items.length,
  '静态声明',
  items.filter(([, f]) => origin(f) !== 'ref').length
);
if (action === 'scan') {
  // 每个声明或消费位置独占一行，避免一次新增让整个快照出现差异。
  const json = JSON.stringify(host, null, 2).replace(
    /\[\n\s+"(?:[^"\\]|\\.)*"(?:,\n\s+"(?:[^"\\]|\\.)*")+\n\s+\]/g,
    (row) => JSON.stringify(JSON.parse(row))
  );
  writeFileSync(snapshotFile, json + '\n');
  console.log('已写入', snapshotFile);
} else {
  const prior = baseline();
  const issues = diff(prior, host);
  if (prior.version !== host.version) console.log('快照版本', prior.version);
  if (action === 'audit') {
    const css = parse(readFileSync(join(repoRoot, 'dist/theme.css'), 'utf8'));
    issues.push(...audit(host, css));
    for (const style of styleNames) {
      const data = coverage(css, style);
      console.log(style, '同名映射', data.values.size, '共享根映射', data.common.size);
    }
  }
  if (args.includes('--details'))
    for (const [name, facts] of items) console.log(Object.keys(facts).join('+'), policy.get(name) ?? '未登记', name);
  for (const issue of issues) console.error(issue);
  console.log('需复查', issues.length);
  if (issues.length) process.exitCode = 1;
}

import { parse } from 'postcss';
import { expect, it } from 'vitest';
import { css } from '../theme-css';
import { fluent, m3 } from '../style-scope';
import { audit } from './audit';
import { baseline, diff, inventory } from './inventory';

const host = baseline();

it('真实入口覆盖宿主快照', () => {
  expect(audit(host, css)).toEqual([]);
});

it('根映射不能代替同名局部映射，非 M3 和无风格声明也不能覆盖输入', () => {
  const invalid = parse(
    m3 + '{--b3-tooltips-background:black}' + fluent + '{--file-tree-depth:0}.row{--file-tree-offset:0}'
  );
  expect(audit(host, invalid)).toEqual(
    expect.arrayContaining([
      '缺少 local 映射 --b3-tooltips-background',
      '覆盖了 input --file-tree-depth',
      '覆盖了 native --file-tree-offset',
    ])
  );
});

it('新名称、套色差异、条件声明与消费属性变化可以同时报告', () => {
  const before = inventory(
    new Map([['daylight', parse(':root{--a:red;--removed:0}.panel{--a:blue;color:var(--a)}')]]),
    '1'
  );
  const after = inventory(
    new Map([
      ['daylight', parse(':root{--a:red}@container tree (width > 1px){.panel{--a:blue;background:var(--a)}}')],
      ['midnight', parse(':root{--new:1;--a:gray}')],
    ]),
    '2'
  );
  expect(diff(before, after)).toEqual([
    '变化 --a root',
    '变化 --a local',
    '变化 --a reads',
    '移除 --removed',
    '新增 --new',
  ]);
  expect(after.variables['--a'].local?.[0][1]).toContain('@container tree');
  expect(audit(after, css)).toContain('未登记 --new');
});

it('局部占位、插件条件、缺失的状态公式及写入运行时输入均不能通过', () => {
  const invalid = parse(
    m3 +
      ' .panel{--b3-theme-primary:red;--card-state-color:var(--b3-card-info-color)}' +
      m3 +
      '[data-ts-tab-style=classic]{--b3-ui-list-height:12px}' +
      m3 +
      '{--file-tree-offset:0px;--b3-progress:1}'
  );
  expect(audit(host, invalid)).toEqual(
    expect.arrayContaining([
      '缺少 root 映射 --b3-theme-primary',
      '缺少 root 映射 --b3-ui-list-height',
      '公式不符 --card-state-color → var(--b3-card-warning-color)',
      '覆盖了 native --file-tree-offset',
      '覆盖了 input --b3-progress',
    ])
  );
});

it('噪声相近的字体和嵌套回退也要逐一对照', () => {
  const fixture = inventory(
    new Map([
      [
        'app',
        parse(
          '.icon{font-family:var(--b3-font-family-emoji-file-tree,"Emojis File Tree",var(--b3-font-family-emoji));color:var(--mindmap-node-line-color, var(--custom, red))}'
        ),
      ],
    ]),
    'test'
  );
  const invalid = parse(
    m3 + '{--b3-font-family-emoji-file-tree:"EmojisFileTree",var(--b3-font-family-emoji);--mindmap-node-line-color:red}'
  );
  expect(audit(fixture, invalid)).toEqual(
    expect.arrayContaining([
      '公式不符 --b3-font-family-emoji-file-tree → "Emojis File Tree",var(--b3-font-family-emoji)',
      '公式不符 --mindmap-node-line-color → var(--custom, red)',
    ])
  );
});

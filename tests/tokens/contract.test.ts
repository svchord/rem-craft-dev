import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { collectScss } from '../style-files';
import { tokensDir, stripComments, declarations, selectorsOf, DEPRECATED_TOKENS } from './helpers';

it('不引用弃用的变量或自身', () => {
  const violations = declarations.filter(
    ({ name, value }) => value.includes('var(' + name + ')') || DEPRECATED_TOKENS.some((token) => value.includes(token))
  );
  expect(violations).toEqual([]);
});

describe('token layer / B4 no component selectors', () => {
  const tokenFiles = collectScss(tokensDir);

  it('only declares :root / :root[attr] selectors', () => {
    const violations = tokenFiles.flatMap((file) =>
      selectorsOf(readFileSync(file, 'utf8'))
        .filter((selector) => !/^:root(\[[^\]]*\])*$/.test(selector))
        .map((selector) => file + ': ' + selector)
    );
    expect(violations).toEqual([]);
  });

  // 宿主颜色跟随角色，布局度量由宿主脚本直接读取，两者的取值约束不同。
  const BRIDGE = join(tokensDir, 'bridge.scss');
  const HOST = join(tokensDir, 'host.scss');

  it('only bridge.scss is allowed to define --b3-* colors', () => {
    const violations = tokenFiles
      .filter((file) => !file.endsWith(BRIDGE))
      .filter((file) => /--b3-(?!ui-)[\w-]+\s*:/.test(stripComments(readFileSync(file, 'utf8'))));
    expect(violations).toEqual([]);
  });

  it('only host.scss is allowed to define --b3-ui-*', () => {
    const violations = tokenFiles
      .filter((file) => !file.endsWith(HOST))
      .filter((file) => /--b3-ui-[\w-]+\s*:/.test(stripComments(readFileSync(file, 'utf8'))));
    expect(violations).toEqual([]);
  });

  it('host.scss keeps every declaration on :root so host JS can read it', () => {
    const host = declarations.filter(({ name }) => name.startsWith('--b3-ui-'));
    expect(host.length).toBeGreaterThan(0);
    expect(host.filter(({ selector }) => !/^:root(\[[^\]]*\])*$/.test(selector))).toEqual([]);
  });
});

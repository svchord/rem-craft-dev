import { m3 } from '../style-scope';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { properties } from '../theme-css';
import { dark, tokensDir, stripComments } from './helpers';

const base = properties(m3);
const modes = [base, new Map([...base, ...properties(dark)])];

it('明暗各 48 个角色优先使用对应的动态色，插件未覆盖时回退到 GM3', () => {
  for (const values of [base, properties(dark)]) {
    const roles = [...values].filter(([key]) => key.startsWith('--rc-color-'));
    expect(roles).toHaveLength(48);
    for (const [key, value] of roles) {
      const role = key.slice('--rc-color-'.length);
      expect(value).toMatch(new RegExp(`^var\\(--md-sys-color-${role},\\s*var\\(--md-ref-palette-[\\w-]+\\)\\)$`));
    }
  }
});

it('明暗模式的表面和品牌色解析到对应的 GM3 调色板值', () => {
  const expected = {
    background: ['#ffffff', '#131314'],
    surface: ['#ffffff', '#131314'],
    'surface-bright': ['#ffffff', '#37393b'],
    'surface-container-lowest': ['#ffffff', '#0e0e0e'],
    'surface-container-low': ['#f8fafd', '#1b1b1b'],
    'surface-container': ['#f0f4f9', '#1e1f20'],
    'surface-container-high': ['#e9eef6', '#282a2c'],
    'surface-container-highest': ['#dde3ea', '#333537'],
    'surface-dim': ['#d3dbe5', '#131314'],
    'surface-variant': ['#e1e3e1', '#444746'],
    primary: ['#0b57d0', '#a8c7fa'],
    secondary: ['#00639b', '#7fcfff'],
    tertiary: ['#146c2e', '#6dd58c'],
    error: ['#b3261e', '#f2b8b5'],
    'on-surface': ['#1f1f1f', '#e3e3e3'],
    outline: ['#747775', '#8e918f'],
  };
  for (const [role, colors] of Object.entries(expected)) {
    const resolved = modes.map((values) => {
      const ref = values.get('--rc-color-' + role)?.match(/var\((--md-ref-palette-[\w-]+)\)\)$/)?.[1];
      return ref && values.get(ref);
    });
    expect(resolved, role).toEqual(colors);
  }
});

it('固定色及其前景在明暗模式中保持相同色阶', () => {
  for (const values of modes) {
    for (const hue of ['primary', 'secondary', 'tertiary']) {
      expect(values.get('--rc-color-' + hue + '-fixed')).toBe(
        `var(--md-sys-color-${hue}-fixed, var(--md-ref-palette-${hue}90))`
      );
      expect(values.get('--rc-color-on-' + hue + '-fixed')).toBe(
        `var(--md-sys-color-on-${hue}-fixed, var(--md-ref-palette-${hue}10))`
      );
    }
  }
});

describe('token layer / B12 m3/_derived.scss color sourcing', () => {
  const derived = stripComments(readFileSync(join(tokensDir, 'm3/_derived.scss'), 'utf8'));
  const references = [...derived.matchAll(/var\((--[\w-]+)\)/g)].map((match) => match[1]);

  it('only references the --md-ref-palette-* raw layer', () => {
    expect(references.length).toBeGreaterThan(0);
    expect(references.filter((name) => !name.startsWith('--md-ref-palette-'))).toEqual([]);
  });

  it('contains no literal or relative color syntax', () => {
    expect(derived).not.toMatch(/#[0-9a-fA-F]{3,8}/);
    expect(derived).not.toMatch(/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/);
  });
});

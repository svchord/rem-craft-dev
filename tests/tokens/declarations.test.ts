import { m3 } from '../style-scope';
import { list } from 'postcss';
import { expect, it } from 'vitest';
import { declarations } from './helpers';

it('明暗角色和派生色引用的色阶都在基础调色板中定义', () => {
  const palette = new Set(
    declarations
      .filter(({ selector, name }) => selector === m3 && name.startsWith('--md-ref-palette-'))
      .map(({ name }) => name)
  );
  const missing = declarations.flatMap(({ name, value }) =>
    [...value.matchAll(/var\(\s*(--md-ref-palette-[\w-]+)/g)]
      .map((match) => match[1])
      .filter((ref) => !palette.has(ref))
      .map((ref) => name + ' → ' + ref)
  );
  expect(palette.size).toBeGreaterThan(0);
  expect(missing).toEqual([]);
});

it('每级阴影都保留主光和环境光两层', () => {
  const shadows = declarations.filter(({ name }) => name.startsWith('--rc-shadow-level'));
  expect(shadows.length).toBeGreaterThan(0);
  for (const { name, value } of shadows) {
    const layers = list.comma(value);
    expect(layers, name).toHaveLength(2);
    for (const layer of layers) expect(layer, name).toContain('color-mix(');
  }
});

import { build } from 'vite';
import UnoCSS from 'unocss/vite';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  interface ProvidedContext {
    themeCss: string;
    utilitiesCss: string;
  }
}

// 共用实际入口和 UnoCSS 配置，避免读到旧 dist，或把只有 Sass 编译的中间结果当成成品。
export default async function setup(project: TestProject) {
  const bundle = await build({
    configFile: false,
    plugins: [UnoCSS()],
    publicDir: false,
    logLevel: 'silent',
    build: {
      write: false,
      cssMinify: false,
      rollupOptions: {
        input: ['src/theme.scss', 'tests/fixtures/utilities.scss'],
        output: { assetFileNames: '[name][extname]' },
      },
    },
  });
  if (!('output' in bundle)) throw new Error('未生成 CSS');
  for (const name of ['theme', 'utilities'] as const) {
    const asset = bundle.output.find((item) => item.fileName === name + '.css');
    if (asset?.type !== 'asset' || typeof asset.source !== 'string') throw new Error('缺少 ' + name + '.css');
    project.provide(`${name}Css`, asset.source);
  }
}

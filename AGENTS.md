# AGENTS.md

思源主题（Rem Craft）：样式用 SCSS + UnoCSS，运行时 JS 在同仓库的 `theme-settings` 插件（`../theme-settings`）。设计说明在 `docs/architecture.md`。

## 环境

### 依赖

`siyuan-devtools` 和 `vite-plugin-siyuan` 用 npm 上的版本，版本号跟 npm latest 对齐。升级前先 `git fetch` 确认本地仓库（`../siyuan-devtools`、`../vite-plugin-siyuan`）没有未推送的提交——没有就直接用 npm 版本，不要为了本地开发常驻 `link:`。

**一旦发现 `siyuan-devtools` 能力可以补充或优化，立刻切到本地仓库改源码，不要用 `run-code` 之类的临时绕法将就。** 工具缺什么就补什么，缺的通常正是下一次还要用的。

只有确实要改这两个插件的源码时才临时切到本地仓库（`link:../siyuan-devtools`、`link:../vite-plugin-siyuan`），并且直接去本地项目改，不要在本仓库里绕开。改完在对应仓库执行 `pnpm build`，否则用的还是旧 `dist`。用完切回 npm 版本。

### 开发前：先起 watcher 和调试会话

**动手改代码之前**先起这三个常驻进程，整个任务期间都别 kill（它们是「看得到改动」的前提，不是可选项）：

```bash
pnpm dev                                   # 1. 主题侧（当前项目）
pnpm dev                                   # 2. 插件侧，cwd = ../theme-settings
pnpm exec siyuan-devtools open --frontend desktop --headed   # 3. 有头浏览器常驻会话
```

- 两个 `pnpm dev` 都要起：主题和 `theme-settings` 插件是两个独立仓库，只起一个的话另一边的改动不会进思源。
- 产物直接写进思源数据目录（`dev/` 是指向主题/插件目录的符号链接），改完源码等 watcher 报 `build ready` 就行，不要手动 `reload`。
- `siyuan-devtools` 只装在本地 `node_modules`，**不在 PATH 里**，必须 `pnpm exec siyuan-devtools`（在 `../theme-settings` 下同理）。
- `open` 会立刻退出（退出码 0）并把浏览器交给 daemon 托管，进程退出不代表会话结束；用 `pnpm exec siyuan-devtools status` 确认 `open: true`。
- `--headed` 才是有窗口的浏览器；调试交互（hover/点击/菜单）时没窗口等于没法看。
- 会话只有一个 live 页，收尾时才 `pnpm exec siyuan-devtools close`。

### UnoCSS 配置改动必须重启 watcher

`pnpm dev` 是 `vite build --watch`，**启动后不会重新加载 `uno.config.ts` / `unocss/`**。

改这些文件后如果只等 watch 自动重建，写进主题目录的 `theme.css` 会保留**未展开的 `@apply` 字面量**——构建成功、无警告、CSS 正常产出，但浏览器里没有任何规则命中。

症状：页面完全没有样式。`grep -c '@apply'` **不可靠**——注释里也会出现 `@apply`，必须排除注释再判断：

```bash
node -e "const s=require('fs').readFileSync('dist/theme.css','utf8').replace(/\/\*[\s\S]*?\*\//g,'');console.log((s.match(/(^|[\n;{])\s*@apply\s+[^;]+;/g)||[]).length)"
```

输出不为 0 才是真的没展开。

处理：杀掉 watcher → 清 `node_modules/.vite` → 重启。

```bash
rm -rf node_modules/.vite dist && pnpm dev
```

判断产物是否正常以 `dist/` 为准，不要看主题目录里那个可能过期的文件。

## 代码

- 注释只保留解释「为什么这么做」的必要说明（约束、陷阱、外部契约）。不要复述代码在做什么，不要写段落式设计文档，设计文档在 `docs/`。
- 组件样式优先用 UnoCSS 短工具类（`@apply`）：能用工具类表达的尺寸、间距、字体、圆角、阴影、布局都不要再写原生 CSS 声明。只有工具类表达不了的（复杂选择器、未知属性、浏览器前缀）才写原生属性。
- `@apply` 可以按功能分组、分行写，并加简短分组注释，不必挤在一行。
- 用最简单的方式实现：能用 `gap` 就不用相邻选择器，能用一个属性就不用两个，能靠容器布局就不用额外包裹。不要为同一效果叠多层补偿写法。
- 选择器必须用 SCSS 嵌套组织：同一父级下的子元素、状态和变体要嵌在父选择器里，使用 `&` 拼接；禁止在每条规则前重复书写完整父选择器。

## 风格与平台条件

条件只有两种写法，不要混用：

- **utility 级**：`@apply opt:style:m3:platform:mobile:(...)`。链式变体会逐个剥离，最终拼成 `:root[...] :is(body.body--*) .sel`。
- **规则块级**（裸声明、整块只在某个平台生效）：`@include platform.m3-only` / `platform.m3-mobile-only`，块内一律写**不带变体**的 `@apply`。

**同一个样式的条件只能出现一次：mixin 内部，或调用点，二选一。** 两处都带会叠成 `:root[..] :root[..]`，也就是 `html html`，规则永不命中且构建不报错。

优先把变体放进 mixin，用参数决定平台（见 `theme-slider`、`rc-switch` 的 `$platform`），调用点只传参不写条件。只有当块内存在随平台变化的裸声明、`@apply` 变体覆盖不到时，才改成调用点用 `platform.*` 包住，此时 mixin 内一律写不带变体的 `@apply`。

**平台前缀用 `platform:` 全称，不要用 `p:`。** `p:` 和 UnoCSS 的 padding 简写同名，拼错时会被当成 padding 工具类静默生成，不报错也看不出问题。

**桌面和移动的规则不要写同样的选择器靠书写顺序决定谁生效。** UnoCSS 会重排规则，拆文件或调顺序都会破坏。带平台条件让特异性决定，或把两组值收进同一个 mixin 参数。

## 动效（M3 / Compose Material Catalog）

**弹簧一律按 M3 Expressive 的 motion scheme 取值**，不要用 Standard 档——Standard 的过冲只有 0.15%，肉眼看接近 tween。

参考来源都在 `androidx/androidx` 的 `androidx-main` 分支，路径前缀 `compose/material3/material3/`：

| 要看什么                                                                                       | 文件                                                                                                                                       |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Catalog 示例：`PrimaryTextTabs` / `LeadingIconTabs` / `PrimaryIconTabs`                        | `samples/src/main/java/androidx/compose/material3/samples/TabSamples.kt`                                                                   |
| tab 的尺寸与间距（高 48dp、水平内距 16dp、图标与标签 8dp）                                     | `src/commonMain/kotlin/androidx/compose/material3/Tab.kt`                                                                                  |
| `PrimaryTabRow` 指示条：宽 = 内容宽（− 2×16dp，最小 24dp）、高 3dp、圆角 3dp、`DefaultSpatial` | `src/commonMain/kotlin/androidx/compose/material3/TabRow.kt`                                                                               |
| 两套 spring 参数                                                                               | `src/commonMain/kotlin/androidx/compose/material3/MotionScheme.kt` + `tokens/StandardMotionTokens.kt` / `tokens/ExpressiveMotionTokens.kt` |
| tab 的 comp token（容器 48dp、图标 24dp、指示条 3dp / 圆角 3dp）                               | `src/commonMain/kotlin/androidx/compose/material3/tokens/PrimaryNavigationTabTokens.kt`                                                    |

Expressive 档位（CSS 没有物理弹簧，按参数采样成 `linear()`）：

| 档位            | 参数        | 0.1% 收敛         | 用在哪                                     |
| --------------- | ----------- | ----------------- | ------------------------------------------ |
| fast spatial    | ζ0.6 / k800 | ~420ms，过冲 9.4% | 菜单/浮层进出场缩放、chip 勾展开、颜色面板 |
| default spatial | ζ0.8 / k380 | ~450ms，过冲 1.5% | 页签指示条（Compose `DefaultSpatial`）     |
| fast effects    | ζ1 / k3800  | ~149ms，无过冲    | 菜单/浮层的透明度                          |
| default effects | ζ1 / k1600  | ~190ms，无过冲    | chip 勾的透明度                            |

曲线采样点：`src/components/chip.scss`（`--chip-spring`）、`src/components/tab-bar.scss`（`$tab-indicator-easing`）、插件 `src/features/motion.scss`（`$enter-easing` / `$fade-easing`）。

约束：

- 同一段动效在主题（CSS `transition` / `animation`）和插件（WAAPI 浮层）两边必须用同一条曲线、同一时长；改一处要同步另一处，否则真节点和克隆交接时会跳。
- 时长优先服从「和宿主动作的配合」（例如页签关闭要赶在宿主 200ms 的 `remove()` 之前）；弹簧自然收敛时间可以压缩，但曲线形状不要改。
- Compose 的 `MaterialTheme` 默认是 Standard scheme；要 Expressive 观感必须显式用 Expressive 参数——本主题统一按 Expressive。

## 验证

### 样式验证

- 改基础组件前先读对应的 M3 comp token；改完必须用 `siyuan-devtools` 读取实际渲染的计算样式（尺寸、圆角、颜色、间距），逐项对照 M3 token。没测量过不得声称符合 M3。
- 验证构建产物要读 `dist/theme.css`：`pnpm build` 只写 `dist/`，主题目录的 `theme.css` 由 `pnpm dev` 的 watch 写。两者不一致时以 `dist/` 为准，或先手动同步再测。
- M3 comp token 是移动端触控尺寸。按 `docs/architecture.md` §9.2 的映射：switch 52×32→40×24（0.75）、select 56→32（0.57，桌面紧凑）、button 40→28（0.7，M3 density -3）、progress 4→4（1）。字体按 M3 typescale 走：select 用 body-medium 14/20，button 用 label-large 14/20。
- 除非用户明确要求，不要为了汇报反复截图；测量优先用 `siyuan-devtools read element` / `read tokens`，需要最终视觉确认时再截一次。

### 悬浮态与点击态必须实测

整体样式统一时，必须逐一测量默认、hover、active、focus 状态的实际计算样式（背景、边框、阴影、尺寸）；下拉面板等弹出层还要打开后测量，不能只测默认态就宣称对齐。

## 提交

- 临时切换的 `link:` 依赖不要提交：用完切回 npm 版本再提交，否则 CI 上没有本地仓库会装不上。
- 用户没有明确说“提交”时，改完只汇报结果，不要 `git commit`；等用户确认后再提交。

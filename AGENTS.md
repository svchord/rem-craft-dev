# AGENTS.md

思源主题（Rem Craft）：SCSS + UnoCSS，运行时 JS 在配套插件 `../theme-settings`。设计说明见 `docs/architecture.md`。

## 环境

- `vite-plugin-siyuan` 用 npm 版本，对齐 npm latest。只有要改它源码时才临时 `link:../<repo>`，改完 `pnpm build`，用完切回；工具缺能力就改本地仓库，别用临时绕法。
- 动手前先按全局 `siyuan-devtools` skill 用 MCP 连接/启动思源客户端，再起主题 `pnpm dev`、插件 `pnpm dev`（cwd `../theme-settings`）。watch 期间保持客户端和 MCP 存活，等 watcher 报 `build ready`，不要手动 reload。
- 改 `uno.config.ts` / `unocss/` 必须重启 watcher（`rm -rf node_modules/.vite dist` 后重开），否则 CSS 里会留未展开的 `@apply`、页面无样式但构建不报错。判断产物看 `dist/theme.css`：排除注释后数 `@apply`，`grep -c` 不可靠。

## 代码

- 注释只解释「为什么」（约束、陷阱、外部契约），不复述代码，不写设计文档（在 `docs/`）。
- 优先 UnoCSS 工具类（`@apply`）：能表达就不写原生属性，只有复杂选择器/未知属性/前缀才手写。
- 最简实现：能用 `gap` 不用相邻选择器，一个属性够就不写两个，不叠补偿写法。
- 选择器用 SCSS 嵌套 + `&`，不重复写完整父选择器。

## 风格与平台

- 条件两种写法不混用：utility 级 `@apply opt:style:m3:platform:mobile:(...)`；规则块级 `@include platform.m3-only` / `m3-mobile-only`（块内不写变体）。
- 同一条件只能出现一次（mixin 或调用点），否则叠成 `:root[..] :root[..]`，永不命中。
- 平台前缀写全称 `platform:`，不要 `p:`（会被当成 padding 静默生成）。
- 桌面/移动不要靠书写顺序分胜负——UnoCSS 会重排；用平台条件让特异性决定，或收进同一个 mixin 参数。

## 动效（M3 / Compose Material Catalog）

弹簧一律用 **Expressive** 档。CSS 的 `linear()` 按阻尼比和刚度采样，时间窗取本项目约定值。

| 档位            | 参数        | 采样时间窗 | 用途                                                                   |
| --------------- | ----------- | ---------- | ---------------------------------------------------------------------- |
| fast spatial    | ζ0.6 / k800 | 420ms      | 菜单双向缩放、开关回弹、连接按钮内角、Chip 勾展开                      |
| default spatial | ζ0.8 / k380 | 450ms      | 页签指示条、预览缩放、侧窗和抽屉展开                                   |
| slow spatial    | ζ0.8 / k200 | 610ms      | 预留                                                                   |
| fast effects    | ζ1 / k3800  | 149ms      | 菜单透明度、Chip 勾淡出、抽屉关闭                                      |
| default effects | ζ1 / k1600  | 190ms      | Chip 勾收起、预览底色、页签选中文字                                    |
| slow effects    | ζ1 / k800   | 326ms      | Chip 勾淡入                                                            |
| layout spatial  | ζ1 / k380   | 450ms      | 自定义：固定侧窗宽度、边距、分隔条等会触发 flex 重排的布局几何，零过冲 |

- 参考（`androidx/androidx` → `compose/material3/material3/`）：`samples/.../TabSamples.kt`（Catalog 示例）、`Tab.kt`（48dp / 16dp / 8dp）、`TabRow.kt`（指示条内容宽、3dp、圆角 3dp）、`MotionScheme.kt` + `tokens/{Standard,Expressive}MotionTokens.kt`、`tokens/PrimaryNavigationTabTokens.kt`。
- 弹簧曲线由主题 `src/tokens/m3/_motion.scss` 和插件 `src/features/motion.ts` 采样，详见 [动效说明](docs/motion.md)。主题 CSS 与插件 WAAPI 必须同曲线同时长，改一处同步另一处。
- [Chrome 文档页签开合](docs/motion.md#chrome-文档页签开合) 独立遵循 Chromium 页签槽位的 `EASE_OUT`（`1 - (1 - t)²`），双向 200ms，仅收起受思源移除期限约束。不要改成 M3 弹簧。侧窗带动整栏让位用 `layout-spatial`，页签选中指示条用 `default-spatial`。

`layout-spatial` 不是官方命名令牌：官方 spatial 档都会过冲，而布局几何的过冲会越过终值把中心区压窄、闪出滚动条；effects 档语义属于颜色和透明度，不能借给尺寸。按官方允许的自定义 motion scheme，把 `default-spatial` 的阻尼从 ζ0.8 提到 ζ1（官方说明 damping 为 1 时完全无回弹），刚度 k380 和时间窗 450ms 不变。只用于会改变文档流几何的补间，位移、缩放等视觉运动继续用官方 spatial 档。

## 验证

- 改基础组件前先读对应 M3 comp token；改完用全局 `siyuan-devtools` skill 读实际计算样式逐项对照，没量过不算符合 M3。
- M3 comp token 是移动端触控尺寸，桌面按 `docs/architecture.md` §9.2 映射（switch 0.75、select 0.57、button 0.7、progress 1）；字体按 typescale。
- 悬浮/点击态必须实测：默认、hover、active、focus 的计算样式都测，弹出层打开后测。
- 不为汇报反复截图，优先 `get_css_styles` / `take_snapshot`。

## 提交

- 临时 `link:` 依赖不要提交，用完切回 npm 版本。
- 用户没明确说「提交」时只汇报，不 commit。

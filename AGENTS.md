# AGENTS.md

思源主题（Rem Craft）：SCSS + UnoCSS，运行时 JS 在配套插件 `../theme-settings`。设计文档在 `docs/`，先看 [架构总览](docs/architecture.md)。

## M3 数据来源

- **组件规格**（尺寸、圆角、字号、颜色角色、交互状态）以 Figma 官方 **Material 3 Design Kit**（Community 副本，版本见 Getting started 页）里的 **Expressive** 组件为准，并用 Google 官方 **Compose Material Catalog**（Jetpack Compose 的 Material 3 参考 App）交叉核对真实交互与状态，补齐 Figma 静态变体没有的状态（例如 Menu 首尾项 hover 时贴近外缘的圆角要与选中项一致）。本机用 `figma-console` MCP 读：Figma 桌面端打开该 kit，运行 Plugins → Development → Figma Desktop Bridge，用 `figma_get_status` 确认连接。
- **跳过 baseline**：带 `(baseline)` 的 section / 组件集是旧版 M3（如 `Menu (baseline)`、`Filter chip (baseline)`、`Suggestion chip (baseline)`），一律改用同类不带后缀的新组件集。同名 `Text field` 有两套：用圆角 12 的 Expressive 版，不用圆角 4 的 baseline 版。颜色同样以新组件为准，如 Menu 选中项用 `tertiary-container` / `on-tertiary-container`（baseline 是 `secondary-container` / `on-secondary-container`）。
- **系统令牌**同样在 Design Kit 里，用 `figma_get_variables` 读：`M3`（197 个颜色变量：`Schemes/*` 角色、`State Layers/*`、`Add-ons/*`，32 个 mode：Light/Dark、中/高对比度、Monochrome 与 10 个色系）、`Typescale`（90，含 `-emphasized`）、`Shape`（10，含 Large-increased 等 Expressive 圆角）、`State opacities`（5）、`UI Specs`（34：组件尺寸、间距、栅格、断点）、`Devices`（57）、`Font theme`（7）；elevation 是 10 个 effect styles（`M3/Elevation Light|Dark/1..5`）。动效弹簧不在 kit 里，见「动效」。
- **`@material/web@2.5.0`（34.0.21）** 是仓库 Sass 实现的系统令牌基准（清单见 [令牌文档](docs/tokens.md)）；包里的 `_md-comp-*.scss` 新旧混杂（如 filled text field 圆角仍是 4），组件尺寸/圆角与 Design Kit 冲突时以 Design Kit 的 Expressive 组件和变量为准。
- **平台尺寸口径**：
  - 移动端完全按 Figma Expressive 原始尺寸实现（圆角、高度、内边距、字号/行高都取组件原值），不套桌面缩放值，也不用 ChromeOS 尺寸倒推移动端。
  - 桌面端只让部分尺寸与圆角对照 [ChromeOS 桌面控件尺寸](docs/desktop-control-sizes.md) 的 select：控件高 36、圆角 8、左内距 16、图标可见右距 16。与 select 对齐的菜单项取 `min-height: 36px`、上下 padding 8px、水平净 16px，不写死高度。
  - M3 折线箭头保留 Figma 可见尺寸 `12×7.4px`，文本与图标间距 8px（对应 `padding-right: 36px`）；不照搬 ChromeOS 的实心三角 `7×3.5px` 与 `3px` 间距。
  - 其余视觉、圆角和交互状态以 Figma + Compose Material Catalog 为准，细节见 `docs/architecture.md` §9.2。

## 环境

- `vite-plugin-siyuan` 用 npm 版本，对齐 npm latest。只有要改它源码时才临时 `link:../<repo>`，改完 `pnpm build`，用完切回；工具缺能力就改本地仓库，别用临时绕法。
- 单环境先按全局 `siyuan-devtools` skill 调 `launch_client({})`，核对 `mode` 和 `workspaceDir`，直接用返回的 `page.pageId` 验收 Electron。遇 `ELECTRON_ATTACH_REQUIRED` 保留用户客户端，说明缺少调试端口及实际验收环境。`new_page` 不启动客户端。
- 再起主题 `pnpm dev`、插件 `pnpm dev`（cwd `../theme-settings`）。watch 期间保持客户端和 MCP 存活，首轮等“会话就绪”，后续等 `build ready`，不要手动 reload。
- 改 `uno.config.ts` / `unocss/` 必须重启 watcher（清掉 `node_modules/.vite` 和 `dist` 后重开），否则 CSS 里会留未展开的 `@apply`、页面无样式但构建不报错。判断产物看 `dist/theme.css`：排除注释后数 `@apply`，`grep -c` 不可靠。

## 代码

- 宿主升级先跑 `pnpm host:diff`，审阅变化再 `pnpm host:scan`。逐项核对 [policy.json](tests/fixtures/siyuan/policy.json)，保留 `native` 的宿主算法和 `input` 的动态输入。`pnpm check` 验快照，`pnpm build` 后用 `pnpm host:audit` 验本机与产物。详见[升级说明](docs/tokens.md#54-宿主升级复查)。
- `src/bridge` 按 system、controls、layout、features 找功能。同一功能的根声明、局部映射、风格差异和插件条件放在一起。这里只写宿主变量，普通属性和 `@apply` 放组件或场景。
- 不需要向后兼容：主题与配套插件同步修改，旧字段、旧取值、旧布局直接替换或删除，不保留双模式开关、默认回退或迁移分支。
- 注释只解释「为什么」（约束、陷阱、外部契约），不复述代码；设计文档写进 `docs/`。
- 优先 UnoCSS 工具类（`@apply`）：能表达就不写原生属性，只有复杂选择器、未知属性或前缀才手写。
- 最简实现：能用 `gap` 不用相邻选择器，一个属性够就不写两个，不叠补偿写法。
- 选择器用 SCSS 嵌套 + `&`，不重复写完整父选择器。

## 风格与平台

- 条件两种写法不混用：utility 级 `@apply opt:style:m3:platform:mobile:(...)`；规则块级 `@include platform.m3-only` / `m3-mobile-only`（块内不写变体）。
- 同一条件只能出现一次（mixin 或调用点），否则叠成 `:root[..] :root[..]`，永不命中。
- 平台前缀写全称 `platform:`，不要 `p:`（会被当成 padding 静默生成）。
- 桌面/移动不要靠书写顺序分胜负——UnoCSS 会重排；用平台条件让特异性决定，或收进同一个 mixin 参数。

## 动效（M3 Expressive）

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

- 参数来源：`androidx/androidx` → `compose/material3/material3/` 的 `MotionScheme.kt`、`tokens/{Standard,Expressive}MotionTokens.kt`；组件几何（页签高度、指示条粗细与圆角等）查 Design Kit 的对应组件页。
- 弹簧曲线由主题 `src/tokens/m3/_motion.scss` 和插件 `src/features/motion.ts` 采样，详见 [动效说明](docs/motion.md)。主题 CSS 与插件 WAAPI 必须同曲线同时长，改一处同步另一处。
- [Chrome 文档页签开合](docs/motion.md#chrome-文档页签开合) 独立遵循 Chromium 页签槽位的 `EASE_OUT`（`1 - (1 - t)²`），双向 200ms，仅收起受思源移除期限约束；不要改成 M3 弹簧。侧窗带动整栏让位用 `layout-spatial`，页签选中指示条用 `default-spatial`。
- `layout-spatial` 不是官方命名令牌：官方 spatial 档都会过冲，而布局几何的过冲会越过终值把中心区压窄、闪出滚动条；effects 档语义属于颜色和透明度，不能借给尺寸。它沿用 `default-spatial` 的刚度 k380 和时间窗 450ms，只把阻尼 ζ 从 0.8 提到 1（damping 为 1 即无回弹）。只用于会改变文档流几何的补间，位移、缩放等视觉运动仍用官方 spatial 档。

## 验证

- 改基础组件前先读 Design Kit 里对应的 Expressive 组件（不要 baseline）并对照 Compose Material Catalog 的实际交互状态；改完用 `siyuan-devtools` skill 读实际计算样式逐项对照，没量过不算符合 M3。
- 尺寸验收按上文「平台尺寸口径」，字体按 typescale。
- 悬浮/点击态必须实测：默认、hover、active、focus 的计算样式都测，弹出层打开后测。
- 不为汇报反复截图，优先 `get_css_styles` / `take_snapshot`。

## 提交

- 用户没明确说「提交」时只汇报，不 commit；临时 `link:` 依赖不要提交。

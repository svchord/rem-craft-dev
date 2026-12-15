# Rem Craft 主题架构

主题独立发布 CSS，`theme-settings` 独立发布插件。未安装插件时，宿主控件保留输入、焦点和默认外观。安装插件后，主题声明需要的功能，插件决定挂载与清理的时机。

## 1. 从哪里改

| 需求               | 修改位置                        | 验证入口                                                |
| ------------------ | ------------------------------- | ------------------------------------------------------- |
| 改颜色、阴影或排版 | [令牌与颜色桥接](tokens.md)     | `tests/tokens/`、`tests/bridge.test.ts`                 |
| 新增设置、DOM 增强 | [设置与功能](theme-settings.md) | 主题 JSON、插件 Schema 和会话测试                       |
| 改动效或圆角       | [布局与动效](motion.md)         | 两种顶栏布局、多个分屏、快速取消、减少动态              |
| 跟进宿主升级       | [思源兼容性](siyuan-compat.md)  | DOM、根属性、颜色槽位、侧窗和页签行为                   |
| 改样式规则         | 本文 §7–9                       | `tests/components.test.ts`、`tests/style-guard.test.ts` |

## 2. 样式分层

[入口](../src/theme.scss) 的 Sass `@use` 顺序决定输出顺序。基础变量、设计令牌、主题扩展、宿主桥接和风格覆盖先加载，然后加载组件和场景规则。

| 路径              | 职责                                                                       |
| ----------------- | -------------------------------------------------------------------------- |
| `src/foundation/` | 补齐组件需要的 UnoCSS 基础变量                                             |
| `src/tokens/`     | 声明根变量。颜色桥接由 `bridge.scss` 负责，宿主布局尺寸由 `host.scss` 负责 |
| `unocss/`         | 把语义变量映射到工具类，组合根属性和平台条件                               |
| `src/mixins/`     | 提供可复用规则，单独编译应为空                                             |
| `src/components/` | 控件、布局、视觉状态及响应式尺寸                                           |
| `src/patterns/`   | 组合控件，限定在对应弹窗或场景内                                           |
| `public/`         | 随主题分发的设置声明及翻译                                                 |

组件、场景和混入共用样式检查。优先使用语义工具类，避免直接读取 `--rc-*` 或宿主 `--b3-ui-*`，避免颜色字面量。控件尺寸按 §9.2 选取。

## 3–6. 令牌、命名、桥接与取色

[令牌说明](tokens.md) 记录各层变量的来源、命名和依赖关系。内置 GM3 配色按根节点的明暗属性切换。动态配色由插件在种子色、配色风格或明暗变化时计算颜色角色，桥接与组件共用同一组语义变量。

## 7. 维度与变体

### 7.1 根属性

[选项表](../unocss/options.ts) 为每个维度登记属性名和缺省值。插件省略等于默认值的属性，因此 M3 是 `:root:not([data-rc-style])`，侧窗合并开启是 `:not([data-rc-side-merge])`。显式写入 `data-rc-style="m3"` 不在约定内。插件挂载停靠栏动效后才写 `data-ts-dock-anim="on"`。

构建时校验主题配置声明的属性与缺省值。增加维度时同步更新选项表、JSON 和使用处，并在生成器测试中加入实际组合。

### 7.2 明暗与平台

明暗跟随 `html[data-theme-mode]`，不另读系统偏好或 `.dark`。平台选择器使用 `platform:mobile:` 和 `platform:desktop:`。窗口状态使用 `body:merged:`、`body:fullscreen:`、`body:touch:`，取反时给值加 `not-` 前缀。

- 单个工具类或工具组使用 `@apply opt:style:m3:platform:mobile:(h-[44px] rounded-md);`。
- 整块样式或原生声明使用 [平台混入](../src/mixins/_platform.scss) 的 `m3-only`、`m3-mobile-only` 等。调用处和混入只选一处添加同一条件。
- 复合条件必须落在同一个 `:root` 和同一个 `body` 上。移动端包括 Android、iOS、Harmony，排除移动端需要同时排除三个类。平台分支靠选择器特异性生效，不能依赖工具类输出顺序。
- `p:` 会与 padding 语法冲突。`body:mobile:` 和 `body:desktop:` 已迁移至 `platform:`。

## 8. UnoCSS

### 8.1 生成顺序

Vite 以 SCSS 文件为入口。Sass 先展开嵌套和混入，UnoCSS 再处理 `@apply`。保留 directives 和 variant group 两个转换器。Iconify 图标放在 default 层，确保 `@apply` 能取到规则。宿主的普通规则会压过分层样式，主题不启用 CSS `@layer`。

### 8.2 基础变量

没有 HTML 入口时不会自动注入 preflight。保留 [九个基础变量](../src/foundation/_un-baseline.scss)，否则 ring、shadow 的复合值可能整条失效。

### 8.3 工具类映射

`colors` 与 `fontSize` 共用 `text-*`，键名必须互斥。半径值相同的工具类可能合并，变量完整性按编译产物检查。UnoCSS 保留默认间距刻度，使用 `p-md`、`gap-sm` 等语义名，精确尺寸使用 `[...px]`。阴影使用 `shadow-level*`，高度令牌只有长度，无法直接充当阴影。

### 8.4 透明度

颜色映射保留 `<alpha-value>` 占位符，使 `bg-surface/50` 等写法能展开。透明度用 `color-mix(in oklab, …, transparent)`，支持十六进制颜色和变量引用。状态层优先用语义工具类。

## 9. 组件

### 9.1 实现与验收

先查本地 `@material/web/tokens/versions/latest/sass/_md-comp-*.scss`。组合选择器使用 Sass 嵌套。优先使用 `gap`，复杂选择器、未知属性或前缀才手写。避免在 `:has()` 内再嵌套 `:has()`，否则 Chromium 会丢弃整组选择器。

### 9.2 尺寸与紧凑

M3 comp token 给出移动端触控尺寸。桌面按控件分别映射。下表记录当前基础样式，宿主特定场景可另设局部尺寸。

| 组件               | 移动端基准 | 桌面  | 备注                                      |
| ------------------ | ---------- | ----- | ----------------------------------------- |
| switch             | 52×32      | 40×24 | 高度系数 0.75                             |
| 水平 slider        | 44         | 32    | 轨道 16 → 12，手柄沿轴 4                  |
| select、单行输入框 | 56         | 32    | 高度系数约 0.57，body-large → body-medium |
| textarea           | 100        | 64    | 多行输入                                  |
| button             | 40         | 32    | 现有 XS 档，label-large 14/20             |
| chip               | 32         | 28    | 图标 18，有图标侧内距 8                   |
| linear progress    | 4          | 4     | 高度系数 1                                |

chip 无图标侧内距从 16 收到 12，圆角从 8 收到 4。`--small` 再降一档，`--list` 是 24px 的只读徽标，不挂水波纹。选中勾通过宽度和透明度进入，保留图标大小。

闪卡统计的统计数块与 select 同色（surface-container 底、on-surface 字），尺寸按信息密度分四档：KPI 主数块 112 高 / headline-medium / 12 圆角 / 16 内距；今日快照 64 / title-large / 8 / 8；面板指标 72 / title-large / 8 / 12；管理抽屉指标 60 / title-medium / 8 / 8×12。见 [statistics.scss](../src/components/statistics.scss)。

计数徽标（`.counter` 家族、`.protyle-attr--refcount`、`.config-bazaar__update-count`、`.av__group-counter`）底色不写死 `surface-container-*`：那些是固定 tone 的角色，落在正文 surface 上会显深、落在侧栏又偏淡。改为借 M3 state layer 的公式，把 on-surface 按 hover 透明度（8%）透明地压在所在面板上（`bg-state-hover-transparent`），面板换什么底色它都自动深一层；这是主题对 state layer 的延伸用法，M3 本身只把它用于交互态。底色已含 state layer，所以计数块自身不挂 hover / active，宿主给列表项计数块的悬停色用同一条透明层盖回。字色 on-surface，字号统一 label-small（11/16，字重 500）。圆角统一 4px，集市更新角标 full。所有场景高度统一 20、横向内距固定 3px：两位数约 12.5 + 6 = 18.5，小于 min-width 20，所以一位、两位都是 20×20 正方形，三位以上自然撑宽。dock 面板标题垂直居中。见 [counter.scss](../src/components/counter.scss)。

顶栏、面板与浏览器标题栏共享一个高度来源，详见[宿主约束](siyuan-compat.md)。移动端安全区和独有控件在移动端规则里处理。

## 10. 开发和验证

两仓分别运行 `pnpm dev`，主题仓运行 `pnpm exec siyuan-devtools open --frontend desktop --headed`。等 watcher 报告 ready，自动刷新后验收。更改 UnoCSS 配置后，按 [AGENTS.md](../AGENTS.md) 清理主题缓存和产物，重启 watcher。全部完成才关闭调试会话。

两仓分别运行 `pnpm check` 与 `pnpm build`。核对 `dist/theme.css`，去注释后不应残留 `@apply`。读取桌面普通、紧凑和移动端的明暗计算样式。交互控件要检查默认、悬停、按下、键盘焦点以及打开后的浮层。跨仓回归场景见[设置说明](theme-settings.md)和[动效说明](motion.md)。

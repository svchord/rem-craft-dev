# Rem Craft 主题架构设计

> 目标：一个主题包，内置多套设计系统风格，运行时切换。
> 产物：`theme.css` + `theme.json`（+ 清单声明的 icon / preview），**产物内不允许任何 JS**。
> 当前范围：只做 Material。M3 设计层 token 全量复刻，弃用 token 不落地但逐条标注。

## 版本锚点

| 对象             | 锚点                                                          | 取值                                        |
| ---------------- | ------------------------------------------------------------- | ------------------------------------------- |
| Material 3 token | `material-components/material-web` → `tokens/versions/latest` | **34.0.21**                                 |
| MWC 组件库       | `@material/web`                                               | **2.5.0**（维护模式，token 流水线仍在更新） |
| 思源             | `siyuan-note/siyuan`                                          | **v3.8.10**                                 |
| MCU              | `@material/material-color-utilities`                          | **0.4.0**                                   |

`tokens/versions/latest/sass/_index.scss` 共 194 个 `@forward`：组件层 179 个，设计层 15 个（`md-ref-*` 2 + `md-sys-*` 13）。**本项目只复刻设计层。**

---

## 1. 架构总览

### 1.1 四层

| 层           | 命名空间                                                          | 内容                                                         | 谁消费                               |
| ------------ | ----------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------ |
| **原料层**   | `--md-ref-palette-*` / `--md-ref-typeface-*`（**M3 原名，不改**） | 239 + 5 条                                                   | 只有 `sys-*` 与 `derived.scss`       |
| **契约层**   | `--rc-*`（简化名）                                                | `sys-*` 843 条 + 派生 12 角色（24 条）+ 静态标注 18 个唯一名 | 组件、`bridge.scss`、`uno.config.ts` |
| **项目扩展** | `--rc-*`                                                          | `space-*` 5 + `size-*` 4 + `shadow-*` 6                      | 组件                                 |
| **桥接层**   | `--b3-*`                                                          | 137 条颜色声明                                               | 思源原生 UI                          |

### 1.2 数据流

```
M3 ref-palette (239) / ref-typeface (5)        --md-ref-*    原料层
        ↓ 只有 sys-* 与 derived.scss 可引用
M3 sys-* (843 条) + 派生 (24 条) + 标注 (18 个唯一名)  --rc-*   契约层
        ↓ 只有 bridge 与组件可引用
bridge.scss (137 条 → 49 个目标)                --b3-*        桥接层
        ↓
components
```

### 1.3 核心规则

| #   | 规则                                                                                                          |
| --- | ------------------------------------------------------------------------------------------------------------- |
| 1   | 依赖严格单向：ref → sys → bridge / UnoCSS theme → components，禁止反向引用。                                  |
| 2   | M3 设计层全量复刻：非弃用 token 一条不少、取值照抄；变量名可简化，但必须 1:1 双射（不合并、不拆分、不丢弃）。 |
| 3   | Token 存完整颜色值；透明度统一用 `color-mix()`；组件不出现字面色值。                                          |
| 4   | 明暗由 token 自动切换，不是变体；风格、密度、平台是变体。                                                     |
| 5   | 思源内置主题的 **185** 个 `--b3-*` 中，**147 个颜色语义变量全量接管**。                                       |
| 6   | 产物无 JS；插件只写属性/变量、注入 palette 或添加装饰性覆盖层，基础渲染不依赖插件。                           |
| 7   | UnoCSS 只做构建期 CSS 生成器：`@apply` 展开进组件选择器，产物是普通 CSS。                                     |
| 8   | 当前只实现 Material；Fluent、shadcn 只保留目录与覆盖入口。                                                    |

---

## 2. 目录与分层

### 2.1 三层定义与依赖

| 层           | 内容                       | 选择器形态                   |
| ------------ | -------------------------- | ---------------------------- |
| `tokens`     | 全部变量                   | 只有 `:root` / `:root[attr]` |
| `components` | 可复用的基础组件样式       | 组件选择器 + 变体链          |
| `patterns`   | 多组件组合的产品级复杂场景 | 场景选择器 + 组件选择器组合  |

「层」只表示覆盖顺序，判断标准是写变量还是写选择器。`foundation/` 只放 UnoCSS 基线变量（§8.2），不是设计层。

`mixins/` 也不是设计层：它不参与 `theme.scss` 的 `@use` 顺序，自身编译为空样式表，只被 `components/` 与 `patterns/` 引用。

**依赖方向：**

| 文件                     | 可以引用                                                        | 禁止引用                                         |
| ------------------------ | --------------------------------------------------------------- | ------------------------------------------------ |
| `tokens/material/*.scss` | `@material/web` 包内 `tokens/versions/latest/sass` 的 Sass 变量 | 任何 `--b3-*`、组件类名                          |
| `tokens/derived.scss`    | `--md-ref-palette-*` 的 static 档位、`sys-color`                | `--b3-*`、组件类名                               |
| `tokens/bridge.scss`     | `--rc-*`（sys 角色 / 派生角色 / 静态标注 token）                | `--md-ref-*`、定义新角色                         |
| `mixins/*.scss`          | 短工具类、参数化 Sass 变量与选择器插值                          | 顶层选择器、字面色值、`var(--rc-*)`、`--b3-ui-*` |
| `components/*.scss`      | 短工具类、`mixins/`                                             | 字面色值、`var(--rc-*)`、`--b3-ui-*`             |
| `patterns/*.scss`        | 短工具类、`mixins/`、组件选择器、属性选择器                     | 字面色值、`var(--rc-*)`、`--b3-ui-*`             |

`--b3-*` 分两个命名空间，各由一个文件独占：

- `bridge.scss` 管颜色槽（`--b3-theme-*` / `--b3-card-*` / `--b3-graph-*` …），值必须溯源到 `--rc-*`。
- `host.scss` 管布局度量（`--b3-ui-*`），值必须是字面量，且必须落在 `:root`。

拆开是因为约束相反：颜色要跟着 M3 角色走，度量要脱离角色、只跟宿主契约。混在一个文件里时这两套断言只能二选一，守卫就失效了。

**`host.scss` 必须写在 `:root`**，不是风格偏好：思源自己的 JS 用 `getComputedStyle(document.documentElement)` 读 `--b3-ui-toolbar-height` / `--b3-ui-panel-height`，据此给 Electron 设原生标题栏按钮高度（`setTitleBarOverlay`）。写在 `#toolbar` 这类元素上的局部变量它读不到，CSS 看着对、窗口按钮却按 32px 画。

### 2.2 目录

```
node_modules/@material/web/tokens/versions/latest/sass/   11 个官方 SCSS（devDependency，不复制进仓库）
  _md-ref-palette.scss  _md-ref-typeface.scss
  _md-sys-color.scss  _md-sys-color__dark.scss
  _md-sys-shape.scss  _md-sys-elevation.scss  _md-sys-motion.scss
  _md-sys-state.scss  _md-sys-state-focus-indicator.scss
  _md-sys-typescale.scss  _md-sys-typescale-emphasized.scss
  版本 34.0.21（各文件头 "Version:" 注释），由 @material/web@2.5.0 精确锁定

src/
├── theme.scss                唯一入口，只有 @use
├── foundation/
│   └── _un-baseline.scss     9 条 UnoCSS 基线变量（§8.2）
├── tokens/
│   ├── material/_index.scss  严格复刻 M3 设计层：843 条 --rc-*（按族生成）
│   ├── derived.scss          12 派生 + 18 静态标注 + 6 阴影配方
│   ├── _extend.scss          项目扩展 space-* / size-*
│   ├── bridge.scss           137 条 --b3-* 颜色槽（手写）
│   ├── host.scss             --b3-ui-* 布局度量覆写（必须落在 :root）
│   └── fluent/  shadcn/      预留
├── components/               只产出选择器的组件样式
│   button.scss  chip.scss  dialog.scss  dock.scss  menu.scss
│   progress.scss  scrollbar.scss  select.scss  slider.scss  switch.scss  text-field.scss
├── mixins/                   只含 @mixin / @function，自身不产出选择器
│   _list.scss                M3 segmented list，轴向可声明（col / row）
│   _button-group.scss        connected / segmented button group
│   _field.scss               outlined / filled text field 容器
│   _scale.scss               rc-scale() 密度换算
└── patterns/
    └── dialog/
        _common.scss            大型面板共用尺寸
        _data-import.scss       数据导入
        _data-history.scss      数据历史
        _popup.scss             菜单式浮层（文档图标 / 日期选择器）圆角
        _date-picker.scss       日期选择器
        _mcp.scss               MCP 服务器
        _document-history.scss  文档历史
        _command-palette.scss   命令面板
        _notebook-settings-dialog.scss 笔记本设置弹窗壳
        _settings.scss           设置弹窗与内容
        _template-manager.scss   模板管理
        _snapshot-diff.scss      快照对比
        _recent-docs.scss        最近文档
        _rename.scss             重命名
        _index.scss              场景入口
```

`theme.scss` 的 `@use` 顺序固定：**foundation → tokens（material → derived）→ bridge → components → patterns**。

### 2.3 当前实际状态

Token 层（实施顺序第 1–7 步）与桥接层（第 8 步）已落地，组件层尚未开始：

| 文件                               | 状态      | 内容                                                                                            |
| ---------------------------------- | --------- | ----------------------------------------------------------------------------------------------- |
| `src/theme.scss`                   | ✅ 已落地 | 唯一入口，只有 `@use`：foundation → material → derived → extend → bridge → host → fluent/shadcn |
| `src/foundation/_un-baseline.scss` | ✅ 已落地 | 9 条 `--un-*` 基线变量（§8.2）                                                                  |
| `src/tokens/material/_index.scss`  | ✅ 已落地 | `meta.module-variables()` 生成 843 条声明 / 795 唯一名，弃用 6 条剔除                           |
| `src/tokens/derived.scss`          | ✅ 已落地 | 12 派生角色 × 亮暗（24 条）+ 18 静态标注 + 6 阴影配方                                           |
| `src/tokens/_extend.scss`          | ✅ 已落地 | 项目扩展 `space-*` 5 + `size-*` 4                                                               |
| `src/tokens/bridge.scss`           | ✅ 已落地 | 137 条 `--b3-*` 颜色槽，映射到 49 个目标，alpha 全用 `color-mix()`                              |
| `src/tokens/host.scss`             | ✅ 已落地 | `--b3-ui-*` 度量覆写（顶栏 42px），必须落在 `:root`，宿主 JS 读                                 |
| `src/tokens/fluent/_index.scss`    | ✅ 空壳   | `:root[data-rc-style='fluent']` 覆盖入口                                                        |
| `src/tokens/shadcn/_index.scss`    | ✅ 空壳   | `:root[data-rc-style='shadcn']` 覆盖入口                                                        |
| `src/components/`                  | 🟡 初版   | button / chip / dialog / dock / menu / progress / select / slider / switch / text-field         |
| `src/mixins/`                      | ✅ 已落地 | list / button-group / field / scale，均只含 `@mixin` / `@function`                              |
| `@material/web`（devDependency）   | ✅ 已引入 | **2.5.0 精确锁定**（`"@material/web": "2.5.0"`，无 `^`）；内置 token 34.0.21                    |

旧文件已按计划处理：`src/theme.css` 改名重写为 `theme.scss`，`src/foundation/semantic.css` 与 `tests/theme-entry.test.ts` 一并删除。`--rc-contract-version` 已从架构中移除：插件不读它，`vite-plugin-siyuan` 不读它，唯一引用它的旧测试已删除。

产物现状：`dist/theme.css` 46.2 kB（gzip 6.4 kB），1046 条声明 / 986 唯一名，无 JS、无 `@layer`。`pnpm check` 全绿（64 个测试）。

官方 token 不再复制进仓库：`@material/web` 以 **精确版本 2.5.0** 挂在 devDependencies，`src/tokens/material/` 下各族文件直接 `@use` 包内的 `tokens/versions/latest/sass/*`。Vite 能解析裸包名；测试里的 `sass.compile()` 需要显式 `loadPaths: [node_modules]`（已写进 `tests/tokens.test.ts` 与 `tests/components.test.ts`）。

---

## 3. Token 体系

### 3.1 全景与落地

| 族              | 官方文件                    | 官方条数 | 弃用                        | 落地    | 说明                                                         |
| --------------- | --------------------------- | -------- | --------------------------- | ------- | ------------------------------------------------------------ |
| 颜色·色阶       | `ref-palette`               | 239      | 0                           | **239** | 无语义原始色阶，`--md-ref-palette-*`                         |
| 颜色·语义（亮） | `sys-color`                 | 50       | 2                           | **48**  | 背景 / 文字 / 边框 / 品牌                                    |
| 颜色·语义（暗） | `sys-color__dark`           | 50       | 2                           | **48**  | 与亮色同键同序                                               |
| 排版·字族       | `ref-typeface`              | 5        | 0                           | **5**   | brand / plain / weight-bold / weight-medium / weight-regular |
| 排版·字号       | `sys-typescale`             | 213      | 3                           | **210** | 15 层级 × 14 属性                                            |
| 排版·强调       | `sys-typescale-emphasized`  | 210      | 0                           | **210** | 仅 `weight` / `wght` 更重                                    |
| 形状            | `sys-shape`                 | 24       | 0                           | **24**  | 9 个 `corner-value-*` + 15 个 `corner.*`                     |
| 高度            | `sys-elevation`             | 7        | 1                           | **6**   | level0–5 = 0/1/3/6/8/12 px（dp）                             |
| 动效            | `sys-motion`                | 45       | 0                           | **45**  | 16 时长 + 10 曲线 + 18 spring + 1 path                       |
| 状态            | `sys-state`                 | 5        | 0                           | **5**   | hover / focus / pressed / dragged / disabled                 |
| 状态·焦点       | `sys-state-focus-indicator` | 3        | 0                           | **3**   | inner-offset / outer-offset / thickness                      |
| **合计**        |                             | **1051** | **16 处（6 个唯一 token）** | **843** | 843 条声明 / **795 个唯一变量名**                            |

产物另加派生状态色 **24** 条 + 静态标注色 **22** 条 + 阴影配方 **6** 条 = **895 条声明**。

**不启用**：4 个对比度变体文件（light/dark × medium/high，各 50 条，共 200 条）。思源没有对比度开关；MCU 的 `DynamicScheme` 有 `contrastLevel` 参数可运行时生成（§10.4）。将来需要时按 `:root[data-rc-contrast='high']` 追加，不改架构。

> M3 设计层没有第 7 个族——没有「间距」「密度」「z-index」「图标尺寸」，它们要么在 comp 层，要么是项目自建（§4.3 的 `space-*` / `size-*`）。

### 3.2 `ref-palette` 的 239 条

| 色族                                                        | 档位                                                                  | 条数    |
| ----------------------------------------------------------- | --------------------------------------------------------------------- | ------- |
| black / white                                               | —                                                                     | 2       |
| primary / secondary / tertiary / error                      | 0,10,20,30,40,50,60,70,80,90,95,98,99（error 另有 100）               | 56      |
| neutral                                                     | 0,4,6,10,12,17,20,22,24,30,40,50,60,70,80,87,90,92,94,95,96,98,99,100 | 24      |
| neutral-variant                                             | 0,10,20,30,40,50,60,70,80,90,95,98,99,100                             | 14      |
| blue / cyan / green / orange / pink / purple / red / yellow | 0,10,20,30,40,50,60,70,80,90,95,98,100                                | 104     |
| blue-variant / grey / grey-variant                          | 0,10,20,30,40,50,60,70,80,90,95,98,100                                | 39      |
| **合计**                                                    |                                                                       | **239** |

19 个色族分两类：

| 类别           | 色族                                                                                                             | 被 `sys-color` 引用 | 消费者             |
| -------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------- | ------------------ |
| **动态**（6）  | primary / secondary / tertiary / neutral / neutral-variant / error                                               | ✅ 51 个 tone       | 插件莫奈覆盖       |
| **静态**（13） | blue / cyan / green / orange / pink / purple / red / yellow / grey / grey-variant / blue-variant / black / white | ❌ 一个都不引用     | 派生色、静态标注色 |

静态色族必须全量落地：派生色需要 container 对（`green90`/`green10` 等），标注色需要 7 个色族 × 2 档，缺档位则无源可引。静态色族不参与莫奈覆盖。

### 3.3 `sys-color` 的 48 条

```
background, on-background, surface, on-surface, surface-variant, on-surface-variant,
surface-dim, surface-bright,
surface-container-lowest, surface-container-low, surface-container,
surface-container-high, surface-container-highest,
inverse-surface, inverse-on-surface,
outline, outline-variant, shadow, scrim,
primary, on-primary, primary-container, on-primary-container, inverse-primary,
primary-fixed, primary-fixed-dim, on-primary-fixed, on-primary-fixed-variant,
secondary, on-secondary, secondary-container, on-secondary-container,
secondary-fixed, secondary-fixed-dim, on-secondary-fixed, on-secondary-fixed-variant,
tertiary, on-tertiary, tertiary-container, on-tertiary-container,
tertiary-fixed, tertiary-fixed-dim, on-tertiary-fixed, on-tertiary-fixed-variant,
error, on-error, error-container, on-error-container
```

亮色、暗色、4 个对比度变体文件里这 50 个键**顺序完全一致**，可按位置断言（B20）。

### 3.4 排版（420 条）

15 个层级（5 类 × 3 档）：

| 层级              | 字号             | 行高           | 字重（常规 / 强调） | 字族  | 用途        |
| ----------------- | ---------------- | -------------- | ------------------- | ----- | ----------- |
| `display-large`   | 3.5625rem (57px) | 4rem (64px)    | 400 / 500           | brand | 超大标题    |
| `display-medium`  | 2.8125rem (45px) | 3.25rem (52px) | 400 / 500           | brand |             |
| `display-small`   | 2.25rem (36px)   | 2.75rem (44px) | 400 / 500           | brand |             |
| `headline-large`  | 2rem (32px)      | 2.5rem (40px)  | 400 / 500           | brand | 页面标题    |
| `headline-medium` | 1.75rem (28px)   | 2.25rem (36px) | 400 / 500           | brand |             |
| `headline-small`  | 1.5rem (24px)    | 2rem (32px)    | 400 / 500           | brand |             |
| `title-large`     | 1.375rem (22px)  | 1.75rem (28px) | 400 / 500           | brand | 卡片标题    |
| `title-medium`    | 1rem (16px)      | 1.5rem (24px)  | 500 / 700           | plain |             |
| `title-small`     | 0.875rem (14px)  | 1.25rem (20px) | 500 / 700           | plain |             |
| `body-large`      | 1rem (16px)      | 1.5rem (24px)  | 400 / 500           | plain | **正文**    |
| `body-medium`     | 0.875rem (14px)  | 1.25rem (20px) | 400 / 500           | plain |             |
| `body-small`      | 0.75rem (12px)   | 1rem (16px)    | 400 / 500           | plain |             |
| `label-large`     | 0.875rem (14px)  | 1.25rem (20px) | 500 / 700           | plain | 按钮 / 标签 |
| `label-medium`    | 0.75rem (12px)   | 1rem (16px)    | 500 / 700           | plain |             |
| `label-small`     | 0.6875rem (11px) | 1rem (16px)    | 500 / 700           | plain |             |

14 个属性：`size`、`line-height`、`weight`、`font`、`tracking`（思源实际消费这 5 个）+ `wght`、`opsz`、`slnt`、`wdth`、`crsv`、`fill`、`grad`、`hexp`、`rond`（可变字体轴 9 个，照抄不消费）。

**emphasized 与常规版的唯一差别**：15 个层级的 `weight` / `wght` 各提高一档（400→500、500→700），其余 12 个属性完全相同。

### 3.5 形状 / 高度 / 动效 / 状态

**形状 24 条**，分两组，数值重复但必须各自独立成变量：

| 组               | 条数 | 取值                                                                                    |
| ---------------- | ---- | --------------------------------------------------------------------------------------- |
| `corner-value-*` | 9    | none 0 / xs 4 / sm 8 / md 12 / lg 16 / lg-inc 20 / xl 28 / xl-inc 32 / xxl 48           |
| `corner.*`       | 15   | 上述 9 个 + `corner-full` 9999px + `corner-{xs,lg,xl}-top` + `corner-large-{start,end}` |

**高度 6 条**：level0–5 = 0 / 1 / 3 / 6 / 8 / 12 px。第 7 条 `surface-tint-color` 已弃用。

**动效 45 条：**

| 类别   | 条数 | 取值                                                                                                                                                                        |
| ------ | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 时长   | 16   | short1–4（50/100/150/200ms）、medium1–4（250/300/350/400ms）、long1–4（450/500/550/600ms）、extra-long1–4（700/800/900/1000ms）                                             |
| 曲线   | 10   | standard / standard-accelerate / standard-decelerate / emphasized / emphasized-accelerate / emphasized-decelerate / legacy / legacy-accelerate / legacy-decelerate / linear |
| spring | 18   | default / fast / slow × spatial / effects，各含 damping 与 stiffness                                                                                                        |
| path   | 1    | 官方值 `null`（类型不支持），照抄                                                                                                                                           |

`easing-emphasized` 官方直接等于 `easing-standard`，不是笔误。

**状态 8 条**：hover 0.08 / focus 0.1 / pressed 0.1 / dragged 0.16 / disabled 0.38；焦点环 inner-offset -3px / outer-offset 2px / thickness 3px。

### 3.6 弃用 token（6 个）

官方设计层共 **6 个唯一 token** 带 `@deprecated`，源码里实际 **16 处**标注（颜色类在 6 个文件中重复）。

| #   | 文件                       | Token                           | 官方说明                    | 替代方案                                   |
| --- | -------------------------- | ------------------------------- | --------------------------- | ------------------------------------------ |
| 1   | `md-sys-color`（6 处）     | `surface-tint`                  | 已被 tonal surface 色系取代 | 无直接替代；层次用 `surface-container-*`   |
| 2   | `md-sys-color`（6 处）     | `surface-tint-color`            | 请替换为 `surface-tint`     | `surface-tint`（同样已弃用）               |
| 3   | `md-sys-elevation`（1 处） | `surface-tint-color`            | 已移到 `*.color.*`          | 同上                                       |
| 4   | `md-sys-typescale`（1 处） | `label-medium-text-transform`   | Token 已弃用                | 无                                         |
| 5   | `md-sys-typescale`（1 处） | `label-large-weight-prominent`  | 改用 emphasized             | `typescale-emphasized.label-large-weight`  |
| 6   | `md-sys-typescale`（1 处） | `label-medium-weight-prominent` | 改用 emphasized             | `typescale-emphasized.label-medium-weight` |

**标注要求（强制）：**

1. 每个 token 文件头部必须有 `/* 弃用：<token>（官方 @deprecated）→ <替代方案>。本项目不落地。 */` 形式的注释。
2. `bridge.scss` 与 `material/` 下所有文件禁止出现这 6 个名字；B17 断言产物中不存在。
3. 官方恢复/改名时按新名追加，不复用旧名。
4. 「弃用但无替代」也要写明「无替代」，不能留空。

> `surface-tint` 弃用是规范级变化：M3 暗色层次已改由 `surface-container-*` 的亮度差表达。

---

## 4. 命名与生成

### 4.1 命名规则：`--rc-<族>-<官方变量名原样>`

| 官方 Sass 变量                      | 项目变量                         | 规则                           |
| ----------------------------------- | -------------------------------- | ------------------------------ |
| `$md-ref-palette.primary40`         | `--md-ref-palette-primary40`     | **不改名**，只把 `$` 换成 `--` |
| `$md-ref-typeface.weight-bold`      | `--md-ref-typeface-weight-bold`  | **不改名**                     |
| `$md-sys-color.on-surface-variant`  | `--rc-color-on-surface-variant`  | 去 `md-sys-`，加 `--rc-`       |
| `$md-sys-shape.corner-value-medium` | `--rc-shape-corner-value-medium` | 去 `md-sys-`，其余保留         |
| `$md-sys-shape.corner-medium`       | `--rc-shape-corner-medium`       | **必须与上一行是两个不同变量** |
| `$md-sys-elevation.level2`          | `--rc-elevation-level2`          | 去 `md-sys-`                   |
| `$md-sys-motion.duration-short2`    | `--rc-motion-duration-short2`    | 去 `md-sys-`                   |
| `$md-sys-typescale.body-large-size` | `--rc-typescale-body-large-size` | 去 `md-sys-`                   |

**1:1 双射**：每个官方 token 恰好对应一个项目变量，反之亦然。禁止合并、拆分、丢弃。取值：静态色族照抄官方 34.0.21；6 个动态色族由 `material/_palette.scss` 按 MCU 生成（见 §6.1）。

`corner-value-medium` 与 `corner-medium` 数值相同但是两个官方 token，Sass 遍历会各自产出一个变量。

### 4.2 生成机制

```scss
// src/tokens/material/_index.scss
@use 'sass:list';
@use 'sass:meta';

$deprecated:
  'surface-tint', 'surface-tint-color', 'label-medium-text-transform', 'label-large-weight-prominent',
  'label-medium-weight-prominent';

@mixin emit($module, $prefix) {
  @each $name, $value in meta.module-variables($module) {
    @if not list.index($deprecated, $name) {
      --#{$prefix}-#{$name}: #{$value};
    }
  }
}

:root {
  @include emit('ref-palette', 'md-ref-palette');
  @include emit('ref-typeface', 'md-ref-typeface');
}

:root {
  @include emit('sys-color', 'rc-color');
  @include emit('sys-shape', 'rc-shape');
  @include emit('sys-elevation', 'rc-elevation');
  @include emit('sys-motion', 'rc-motion');
  @include emit('sys-state', 'rc-state');
  @include emit('sys-focus', 'rc-state-focus-indicator');
  @include emit('typescale', 'rc-typescale');
  @include emit('typescale-emphasized', 'rc-typescale-emphasized');
}

:root[data-theme-mode='dark'] {
  @include emit('sys-color-dark', 'rc-color');
}
```

实测产出 843 条，与 §3.1 的逐文件计数一致。

### 4.3 契约层 `--rc-*` 全表

| 分组          | 契约名（均带 `--rc-` 前缀）                                                                      | 数量      |
| ------------- | ------------------------------------------------------------------------------------------------ | --------- |
| 颜色          | `color-background`、`color-surface`、`color-on-surface`、`color-primary` …                       | 48 × 亮暗 |
| 圆角          | `shape-corner-value-none` … `shape-corner-full`                                                  | 24        |
| 高度          | `elevation-level0` … `elevation-level5`（dp 数值）                                               | 6         |
| 动效          | `motion-duration-*`、`motion-easing-*`、`motion-spring-*`、`motion-path`                         | 45        |
| 状态          | `state-hover-state-layer-opacity` … `state-disabled-state-layer-opacity`                         | 5         |
| 焦点环        | `state-focus-indicator-inner-offset` / `-outer-offset` / `-thickness`                            | 3         |
| 字号          | `typescale-body-large-size` / `-line-height` / `-weight` …                                       | 210       |
| 强调字号      | `typescale-emphasized-body-large-size` …                                                         | 210       |
| 派生状态色    | `success` / `on-success` / `success-container` / `on-success-container` × success、warning、info | 12        |
| 静态标注色    | `static-{red,orange,yellow,green,pink,blue,purple,cyan}-{40,90,30,80}`                           | 22        |
| 项目扩展·间距 | `space-xs` / `sm` / `md` / `lg` / `xl`                                                           | 5         |
| 项目扩展·阴影 | `shadow-level0` … `shadow-level5`                                                                | 6         |

- 组件、`bridge.scss`、`uno.config.ts` 只消费 `--rc-*`，不得直接消费 `--md-ref-*`。
- 变量不得自引用，自引用会让该变量整条失效（B11）。

### 4.4 派生色与静态标注色 `derived.scss`

M3 只有 `error` 一个状态色。**danger 直接复用 M3 `error` 系列**，不新增变量；其余三个状态各 4 个角色：

| 角色                   | 亮色                 | 暗色                 |
| ---------------------- | -------------------- | -------------------- |
| `success`              | `green40` `#006c35`  | `green80` `#80da88`  |
| `on-success`           | `green100` `#fff`    | `green20` `#00381f`  |
| `success-container`    | `green90` `#beefbb`  | `green30` `#00522c`  |
| `on-success-container` | `green10` `#002110`  | `green90` `#beefbb`  |
| `warning`              | `yellow40` `#8f4e06` | `yellow80` `#fcbd00` |
| `on-warning`           | `yellow100` `#fff`   | `yellow20` `#4d2600` |
| `warning-container`    | `yellow90` `#ffe07c` | `yellow30` `#6d3a01` |
| `on-warning-container` | `yellow10` `#2f1400` | `yellow90` `#ffe07c` |
| `info`                 | `blue40` `#1157ce`   | `blue80` `#a1c9ff`   |
| `on-info`              | `blue100` `#fff`     | `blue20` `#012c6f`   |
| `info-container`       | `blue90` `#d0e4ff`   | `blue30` `#04409f`   |
| `on-info-container`    | `blue10` `#001944`   | `blue90` `#d0e4ff`   |

**12 个派生角色 × 亮暗 = 24 条声明。**

**静态标注色 18 个唯一名**（下表 22 处引用里 `green-40/-90`、`purple-40/-90` 各重复一次；CSS 同名重复声明会互相覆盖，故唯一名 18 个）：

| Token 组                                                    | 数量 | 用途                  |
| ----------------------------------------------------------- | ---- | --------------------- |
| `--rc-static-{red,orange,yellow,green,pink,blue,purple}-40` | 7    | PDF 7 种标注色        |
| `--rc-static-{red,orange,yellow,green,pink,blue,purple}-90` | 7    | 标注底色 / 行内底色   |
| `--rc-static-{cyan,green,purple}-40`                        | 3    | 图表补充色            |
| `--rc-static-{cyan,green,purple}-90`                        | 3    | 图表补充底色          |
| `--rc-static-yellow-80` / `--rc-static-green-30`            | 2    | 高亮当前项 / 暗色选区 |

**6 条阴影配方**（`--rc-shadow-level0..5`，key 30% + ambient 15%，即 `#0000004D` / `#00000026`）：

| 层级   | dp   | 配方                                              |
| ------ | ---- | ------------------------------------------------- |
| level0 | 0px  | `0 0 0 0 #0000004D, 0 0 0 0 #00000026`            |
| level1 | 1px  | `0 1px 2px 0 #0000004D, 0 1px 3px 1px #00000026`  |
| level2 | 3px  | `0 1px 2px 0 #0000004D, 0 2px 6px 2px #00000026`  |
| level3 | 6px  | `0 1px 3px 0 #0000004D, 0 4px 8px 3px #00000026`  |
| level4 | 8px  | `0 2px 3px 0 #0000004D, 0 6px 10px 4px #00000026` |
| level5 | 12px | `0 4px 4px 0 #0000004D, 0 8px 12px 6px #00000026` |

规则：只允许引用 `--md-ref-palette-*` 的 static / baseline 色阶，不得写死绝对色值，不得用相对颜色语法（B12）。三项均**不随莫奈变化**。

---

## 5. 桥接层 `bridge.scss`

### 5.1 思源的颜色事实

颜色变量定义在 `app/appearance/themes/{daylight,midnight}/theme.css`，两个内置主题各定义 **185** 个 `--b3-*`，变量名集合完全一致。`base.css` 是 webpack 产物，源码 `base.scss` 里零条 `--b3-theme-*` 颜色声明。

185 个 `--b3-*` 分类：

| 类别                                                    | 数量    | 说明                                  |
| ------------------------------------------------------- | ------- | ------------------------------------- |
| 字面色值                                                | 104     | `#` / `rgba()` / `hsl()`              |
| `var()` 转发到颜色                                      | 31      | 递归解析后仍是颜色                    |
| 颜色关键字                                              | 12      | `inherit` / `initial` / `transparent` |
| **颜色语义合计**                                        | **147** | 必须全部接管                          |
| 字体族转发                                              | 5       | `--b3-font-family*`                   |
| 非颜色（字号 / 尺寸 / 圆角 / 阴影 / 过渡 / 线宽 / URL） | 33      | 不接管                                |

### 5.2 手写 137 条 → 49 个目标

147 个槽位中 10 个是关键字值不接管，剩下 **137 条**映射到 **49 个不同目标**：

| 来源池              | 目标数 | 覆盖槽位 |
| ------------------- | ------ | -------- |
| `sys-color` 48 角色 | **24** | 约 80 个 |
| 派生状态角色        | **8**  | 约 24 个 |
| 静态标注 token      | **17** | 约 33 个 |
| **合计**            | **49** | **137**  |

另加 1 条非颜色覆盖：`--b3-body-background-gradient: none`，关闭思源原生在 `body` 上叠的主题色径向渐变（M3 表面是纯色）。

**分组映射：**

| 分组                                        | 槽数 | 主来源         | 说明                                                                                                                                                       |
| ------------------------------------------- | ---- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--b3-theme-*`                              | 19   | sys 角色       | `primary` / `secondary` / `background` / `surface` / `error` / `on-*` 直接对应；`primary-light/lighter/lightest` 用 `color-mix()` 做 54% / 38% / 12% alpha |
| `--b3-card-*`                               | 8    | error + 派生   | error 用 M3 `error-container` / `on-error-container`；warning / info / success 用派生 container 对                                                         |
| `--b3-callout-*`                            | 5    | sys + 派生     | note→primary、tip→success、caution→error、important→info、warning→warning-container                                                                        |
| `--b3-font-color1..13`                      | 13   | 混合           | 1–4 状态 `on-*-container`；5–8 on-surface / primary / secondary / error；9–12 静态色族；13 background                                                      |
| `--b3-font-background1..13`                 | 13   | 混合           | 1–4 状态 `*-container`；5 surface-container；6–12 静态色族；13 on-background                                                                               |
| `--b3-pdf-*`                                | 17   | 静态标注 token | 7 种标注色 + selection + pdf-dark                                                                                                                          |
| `--b3-graph-*`                              | 22   | 静态标注 token | 15 个节点色 + 5 条线 + 2 个高亮                                                                                                                            |
| `--b3-mindmap-*-color`                      | 6    | **不接管**     | 值为 `initial`                                                                                                                                             |
| `--b3-protyle-inline-{strong,em,u,s}-color` | 4    | **不接管**     | 值为 `inherit`                                                                                                                                             |
| 其余 UI 单点                                | 40   | sys 角色       | 菜单 / 边框 / 滚动条 / 开关 / 提示气泡 / 表格斑马纹等                                                                                                      |

**三条规则：**

1. **扇入是设计，不是缺陷。** `--b3-menu-background`、`--b3-parent-background`、`--b3-embed-background` 指向同一个 `color-surface-container` 是合理的。
2. **标注色用静态 token。** PDF 7 色、graph 22 色不随莫奈变化，否则同一篇文档的标注颜色会随主题漂移。
3. **bridge 允许 `color-mix()`。** `--b3-theme-primary-light` 这类 alpha 变体没有对应 M3 token，用 `color-mix(in oklab, var(--rc-color-primary) 54%, transparent)` 生成。

---

## 6. 调色板与莫奈取色

### 6.1 链路

```css
/* ref-palette：M3 tonal 结构，默认由 MCU SchemeContent(seed #0B57D0) 生成并覆盖 GM3 角色值 */
:root {
  --md-ref-palette-primary40: #0b57d0;
}

/* sys-color：引用 palette */
:root {
  --rc-color-primary: var(--md-ref-palette-primary40);
}
```

**插件只覆盖 `--md-ref-palette-*`，`--rc-color-*` 通过 `var()` 自动跟随。**

当前 `src/tokens/material/_palette.scss` 的 6 个动态色族先由 MCU 0.4.0 `SchemeContent` 从 GM3 primary `#0B57D0` 生成，再按 GM3 的 48 个语义角色实际值覆盖对应 tone。surface/text 使用 `neutral`，outline/variant 使用 `neutral-variant`；只有同一 tone 被多个角色要求不同值时，才改用备用 tone。静态色族照抄官方 34.0.21；`src/tokens/material/_sys-color.scss` 的 48 个角色按该映射写成 `var(--md-ref-palette-*)` 引用。未使用的 tone 保留 MCU 生成值。

### 6.2 MCU 生成的就是 palette（动态 seed 模式）

`DynamicScheme` 有 6 个 `TonalPalette`（primary / secondary / tertiary / neutral / neutralVariant / error），每个都能 `.tone(t)`（t = 0–100）算出任意 tone。M3 的 `sys-color` 本就是「角色 → 某 palette 的某 tone」的静态映射表。

**实测（MCU 0.4.0，`SchemeTonalSpot`，种子 `#6750a4`）**：把 48 个 `sys-color` 按官方 tone 映射投影到 palette，与 MCU 算出的 48 个角色值 **48/48 完全一致**（亮暗都是）。所以插件只需覆盖 palette，不需要生成任何 sys 值。

### 6.3 MCU 的 palette 行为（实测）

| 变量                                        | 结果                                 |
| ------------------------------------------- | ------------------------------------ |
| `isDark` 变化时 6 个色族的 tone 值          | **完全相同**（0 处差异）             |
| `contrastLevel` 0 → 1 时 6 个色族的 tone 值 | **完全相同**（0 处差异）             |
| `contrastLevel` 0 → 1 时 48 个角色的值      | **有变化**（8 个采样里 6 个变了）    |
| `error` 色族是否随种子色变化                | **不变化**（所有种子都是 `#ba1a1a`） |

1. **palette 与明暗无关**——一个种子色只产出一套 palette，插件覆盖一次同时服务亮暗。
2. **palette 与 `contrastLevel` 无关**——变的是角色取哪个 tone，不是 tone 本身。对比度只能靠覆盖 `--rc-color-*`（不做）。
3. 全量 239 条的理由见 §3.2；对比度变体额外需要 18 个 tone，全量已覆盖。

### 6.4 插件侧契约

> 插件只写 `--md-ref-palette-<family>-<tone>`，主题保证 `--rc-color-*` 只引用这张表里的 tone。

- family：6 个动态色族（静态色族不动）；tone：主题定义了哪些就填哪些
- 覆盖选择器：`:root:root`（特异性 (0,2,0)，压过主题 `:root`）
- **不需要写亮暗两份**：palette 与 `isDark` 无关
- 派生色由插件用 HCT 从种子色生成（§10.3）

```ts
import { Hct, SchemeTonalSpot, hexFromArgb } from '@material/material-color-utilities';

const scheme = new SchemeTonalSpot(Hct.fromInt(seedArgb), false, 0);
const families = {
  primary: scheme.primaryPalette,
  secondary: scheme.secondaryPalette,
  tertiary: scheme.tertiaryPalette,
  neutral: scheme.neutralPalette,
  'neutral-variant': scheme.neutralVariantPalette,
  error: scheme.errorPalette,
} as const;

const css: string[] = [];
for (const [family, palette] of Object.entries(families)) {
  for (const tone of THEME_TONES) {
    css.push(`--md-ref-palette-${family}-${tone}: ${hexFromArgb(palette.tone(tone))};`);
  }
}
// 注入 <style>：:root:root { ...css }
```

---

## 7. 维度与变体

### 7.1 维度与变体

| 维度         | 属性                      | 改什么                                  | 实现                                                        |
| ------------ | ------------------------- | --------------------------------------- | ----------------------------------------------------------- |
| 风格         | `data-rc-style`           | 角色取值                                | 变体 `opt:style:<value>`                                    |
| 顶栏页签     | `data-ts-tab-style`       | 页签实现（**插件拥有**）                | 插件内置 feature `tab-bar`；`chrome` 缺省 / `classic`       |
| 停靠栏过渡   | `data-ts-dock-anim`       | 固定/浮动切换是否带过渡（**插件拥有**） | 插件内置 feature `dock-anim`；默认 off，开启才写属性        |
| 全局底色     | `data-rc-app-background`  | 最底层窗口底色                          | `primary` 默认（`#d3e3fd`）/ `surface`（`#f0f4f9`）         |
| 侧边窗口底色 | `data-rc-side-background` | 侧边窗口底色                            | `on` 默认（`#f0f4f9`）/ `off` 透明                          |
| 侧边窗口合并 | `data-rc-side-merge`      | 侧边窗口与内容页共用一个圆角外轮廓      | 开关：默认开 / 关                                           |
| 明暗         | `data-theme-mode`         | 颜色                                    | Token 自动切换，不是变体                                    |
| 密度         | `data-ui-density`         | 组件尺寸                                | 由思源自己的 `--b3-ui-*` 驱动，主题不接管                   |
| 平台         | `data-backend`            | 组件集合                                | 变体 `p:desktop` / `p:mobile` / `p:windows`（单条 utility） |

配色不是独立维度：各风格的品牌词汇不同，配色天然属于风格。

### 7.2 明暗只走 Token

- 颜色全部由 `--rc-color-*` 的两份值自动切换，组件只写一次颜色工具类。
- 不允许为颜色写 `dark:` 变体，否则 bridge 要维护两份 137 条映射。
- `dark:` 只用于非 token 差异：`box-shadow` 减弱或关闭、`filter: brightness(0.9)`、`opacity: 0.9`、渐变切换、`border-width: 0`。

### 7.3 思源写入的 HTML 属性

| 属性              | 值域                                                                           | 写入方           | 备注                                                                      |
| ----------------- | ------------------------------------------------------------------------------ | ---------------- | ------------------------------------------------------------------------- |
| `data-theme-mode` | `light` / `dark`                                                               | `assets.ts`      | 跟随系统由 `getThemeMode()` 读 `modeOS` + `prefers-color-scheme` 计算一次 |
| `data-frontend`   | `desktop` / `desktop-window` / `mobile` / `browser-desktop` / `browser-mobile` | `functions.ts`   | 5 个值                                                                    |
| `data-backend`    | `windows` / `linux` / `darwin` / `docker` / `android` / `ios` / `harmony`      | `functions.ts`   | 7 个值                                                                    |
| `data-ui-density` | `compact` / 缺失                                                               | `compactMode.ts` | 仅 desktop / desktop-window / browser-desktop 会写                        |

`color-scheme` 已由思源 `_reset.scss` 按 `:root[data-theme-mode=…]` 声明，主题不重复声明。

### 7.4 变体清单与实现约束

| 变体                  | 产物                                                                                   | 用途                           |
| --------------------- | -------------------------------------------------------------------------------------- | ------------------------------ |
| `opt:<name>:<value>:` | 默认值 → `:root:not([data-rc-<name>]) .x`；其余 → `:root[data-rc-<name>="<value>"] .x` | 选项维度（风格/枚举/开关统一） |
| `opt:a:x:b:y:`        | 多条件拼复合选择器 `:root[a][b] .x`                                                    | 同元素上的维度组合             |
| `dark:`               | `[data-theme-mode="dark"] .x`                                                          | 非颜色差异                     |
| `p:desktop:`          | `.body--windows .x, .body--linux .x, .body--mac .x`                                    | 桌面端                         |
| `p:mobile:`           | `.body--android .x, .body--ios .x, .body--harmony .x`                                  | 移动端                         |
| `p:windows:`          | `.body--windows .x`                                                                    | 单平台（后续 Windows 专属）    |

约束：

- 风格差异用 `opt:style:<value>:`；平台差异用 `p:`。两者可以链式组合，但 `p:` 必须写在 `opt:` **后面**：`opt:style:m3:p:mobile:` 展开为 `:root[data-rc-*] :is(.body--*) .x`。反过来写 `p:mobile:opt:...` 会得到 `:is(.body--*) :root[...] .x`——`:root` 不可能位于 `.body--*` 内部，永不命中。

- 同一元素上的多个选项条件可叠加（如 `opt:a:x:b:y:`），拼成复合选择器 `:root[a][b]`。默认值登记在 `unocss/options.ts`；源码用到未登记的维度会构建失败。
- 必须使用裸属性选择器，不能写 `:root[data-rc-style="fluent"]`——叠加 `dark:` 后会变成永不命中的后代选择器。
- 多值选择器必须包 `:is()`，否则第一个分支变成裸选择器，规则会应用到整个平台页面。
- 同一维度重复出现要去重。
- **Token 层不能用 `s:` 变体**，必须手写 `:root[data-*]` 属性选择器。

---

## 8. UnoCSS 集成

### 8.1 定位与配置

UnoCSS 只做构建期 CSS 生成：`@apply` 把工具类展开进组件选择器，产物是普通 CSS，无运行时，不需要给 DOM 加类名。

固定配置：`presetWind3` + `transformerDirectives` + `transformerVariantGroup`；内容扫描 `src` 下的 `.scss` / `.css` 文件。

`dark` 变体映射到思源属性（`dark: { dark: '[data-theme-mode="dark"]', light: '[data-theme-mode="light"]' }`），不使用 `.dark` 类。只能用于非颜色属性（§7.2）。

### 8.2 `--un-*` 基础变量：必须手写 9 条

**思源主题走 Vite 的 `input` 模式，不是 app 模式，UnoCSS preflight 根本不会注入。**

preflight 通过 `transformIndexHtml` 钩子注入，只有存在 `index.html` 的 app 模式才触发。`vite-plugin-siyuan` 把主题配置成 `build.rolldownOptions.input = 'src/theme.scss'`，没有 HTML 入口。

**后果**：`shadow-*` / `ring-*` 引用的 `--un-ring-offset-shadow` 等变量没有定义，`box-shadow` 整条失效。

```scss
// src/foundation/_un-baseline.scss
*,
::before,
::after {
  --un-ring-inset: ;
  --un-ring-offset-width: 0px;
  --un-ring-offset-color: #fff;
  --un-ring-width: 0px;
  --un-ring-color: #93c5fd80;
  --un-ring-offset-shadow: 0 0 #0000;
  --un-ring-shadow: 0 0 #0000;
  --un-shadow-inset: ;
  --un-shadow: 0 0 #0000;
}
```

实测：加上这 9 条后，`--un-*` 未定义引用从 3 个降到 **0 个**。

`presetWind3({ preflight: true })` 无效（那是默认值，问题在注入通道）；`@import 'uno.css'` 在 input 模式下直接报错。

这 9 条不含 `box-sizing` / `margin` 等重置——那是 Tailwind 的 preflight，且思源 `base.css` 已有自己的重置。

### 8.3 `theme` 映射与四个陷阱

| `theme` key                 | 命名空间                       | 映射来源                                       |
| --------------------------- | ------------------------------ | ---------------------------------------------- |
| `colors`                    | `bg-*` / `text-*` / `border-*` | 48 个 `color-*` + 12 个派生 + 22 个静态标注    |
| `borderRadius`              | `rounded-*`                    | 24 个 `shape-*`                                |
| `spacing`                   | `p-*` / `gap-*`                | `space-xs` / `sm` / `md` / `lg` / `xl`         |
| `fontSize`                  | `text-*`                       | 15 组 `typescale-<level>-size` + line-height   |
| `lineHeight` / `fontWeight` | `leading-*` / `font-*`         | 各组 `typescale-*` 对应值                      |
| `boxShadow`                 | `shadow-*`                     | **`--rc-shadow-level*`**（不是 `elevation-*`） |
| `duration` / `easing`       | `duration-*` / `ease-*`        | `motion-duration-*` / `motion-easing-*`        |

**陷阱 1：`fontSize` 与 `colors` 同占 `text-*`，颜色赢。** 同名时 `text-body` 只解析成颜色，字号静默失效。约定两者键名不得重名（字号带层级：`body-large` / `label-small`）。

**陷阱 2：`borderRadius` 会被合并。** `corner-value-medium` 与 `corner-medium` 数值相同，UnoCSS 产出 `.rounded-medium, .rounded-value-medium { ... }`。变量层仍独立，但 B18 不能用工具类断言。

**陷阱 3：覆盖 `spacing` 不会关掉默认刻度。** `p-4` / `p-13` 依然有效。组件只用 `space-*` 语义名，B23 断言不出现数字刻度。

**陷阱 4：`elevation-*` 不能当 `box-shadow`。** M3 的 `sys-elevation` 是 dp 数值（`level1: 1px`），`box-shadow` 需要 x/y/blur/color。`theme.boxShadow` 必须指向 `--rc-shadow-level*`（§4.4）。

### 8.4 `color-mix()` 的使用边界

| 写法                                            | `bg-surface` | `/50` 是否生效                |
| ----------------------------------------------- | ------------ | ----------------------------- |
| `var(--rc-color-surface)`                       | 直接输出     | ❌ 静默丢弃                   |
| `color-mix(... calc(<alpha-value> * 100%) ...)` | 完整表达式   | ✅ `/8` → `calc(0.08 * 100%)` |

**`<alpha-value>` 占位符必须有**，否则 `/50` 会被丢掉。

| 需求                                     | 是否用 `color-mix()` |
| ---------------------------------------- | -------------------- |
| 纯不透明颜色                             | ❌ 裸 `var()`        |
| `bg-surface/50` 这类 alpha               | ✅                   |
| 25 个带 alpha 的思源槽位                 | ✅                   |
| M3 state layer（hover 8% / pressed 10%） | ✅                   |

`color-mix()` 支持：Chrome 111+ / Safari 16.2+ / Firefox 113+，思源 Electron 与 iOS 17 均满足。

`@apply` 实测不增加体积：单个工具类 +1 B、四工具类组合 +1 B、变体组 +2 B，压缩后归零；带 alpha 时反而比手写短 34 B。

### 8.5 不要配置 UnoCSS `layers`

`layers` 只影响 UnoCSS 自身生成选择器的排序。项目全部用 `@apply`，UnoCSS 不产出规则，配置 `layers` 没有意义。也不要开 `outputToCssLayers`——真正的 `@layer` 会被思源未分层的 `base.[contenthash].css` 压制（插件 `verify.ts` 也会报错）。

### 8.6 Sass 与 UnoCSS 的关系

Sass 管 token 层（§4.2），UnoCSS 管组件层。两者处理不同输入，**无冲突**：`@apply` 写在 `.scss` 内正常展开；Sass 变量插值 `@apply bg-#{$name}`、`&:hover` 嵌套、`@include` 混用、`@media` 内 `@apply` 均正常；Sass `//` 注释里的 `@apply` 不会被误处理。

---

## 9. 组件层

### 9.1 编写规则

- 按界面区域拆分文件，不按平台拆目录；同一组件的桌面与移动端规则放同一文件。
- 被两处以上引用的几何（list 卡片、field 容器、button group、密度换算）放 `src/mixins/`：那里只允许 `@mixin` / `@function`，自身不产出选择器，`components/` 与 `patterns/` 都可 `@use`。单文件内部用的局部 mixin 仍留在该文件。
- 分段列表的 2dp 间隙**方向即语义**：`m3-list($axis)` 必须由调用方声明 `col` / `row`，不要在 mixin 里写死 `flex-col`，也不要用子元素 `margin-left` 手工造竖缝。
- 外大圆角**落在哪几个角是布局决定的**，不是"上下"或"左右"二选一：`m3-list-corner((bl), 'lg-inc')` 直接收角名组合（`tl` / `tr` / `br` / `bl` 任意一个或几个），`$axis` 只用于推导首/尾的默认角集（`m3-list-card-start/end`、`m3-list-edges`）。遇到快照左栏只放大左下角这类情况，直接给角名，不要新加轴向分支。
- M3 组件差异用 `s:m3:` 变体表达；不要用 Sass scope mixin 包整文件——它会重复选择器，并且与 `p:` 变体组合时会生成 `.body--windows :is(:root…) .x` 这类永不命中的选择器。
- 组件只写短工具类，不出现 `var(--rc-*)`，也不读 `--b3-ui-*`。
- 颜色默认由 `bridge.scss` 接管（思源原生选择器已消费 `--b3-*`）；只有实测确认 bridge 的取值不符合 M3（如 nav rail 选中态需要 secondary-container）时，组件层才用颜色工具类覆盖。
- 不得出现颜色字面量，不得重复实现派生逻辑。

### 9.2 尺寸与紧凑

- M3 的尺寸 token 在 comp 层，没有独立 metrics 层，尺寸写在 components。
- 紧凑不能用统一乘数：思源各组件的普通/紧凑比值不统一，必须逐组件给值。
- **组件层不读 `--b3-ui-*`。** 思源在 `util/_density.scss` 用 `:where(:root[data-ui-density="compact"])` 定义 31 个 `--b3-ui-*`，同时用 `:where(.protyle-wysiwyg), :where(.b3-typography)` 重置为 `initial`；思源自己消费时全部带回退值（`var(--b3-ui-menu-height, 28px)`）。组件读这些默认值只是重复思源的值，还会在思源改默认值时产生隐性耦合。
- **但允许在 `tokens/host.scss` 覆写 `--b3-ui-*`。** 读和写是两件事：读是隐性依赖宿主默认值，写是有意把某个度量钉死（如顶栏统一 42px，让开关顶栏融合时高度不跳）。覆写集中在一个文件、必须落在 `:root`，其余文件由守卫禁止声明。
- **覆写会让该维度失去密度自适应。** 顶栏锁 42 后，紧凑模式下不再是 28 / 34 / 27。要恢复跟随，在 `host.scss` 里加 `:root[data-ui-density='compact']` 分支即可——该属性挂在 `html` 上，宿主 JS 仍能读到。
- **顶栏高度有三个变量，必须一起钉。** `.toolbar` 读 `--b3-ui-toolbar-height`、融合态 `body--toolbar-hide .toolbar` 读 `--b3-ui-panel-height`、浏览器端 `.toolbar--browser` 读 `--b3-ui-browser-titlebar-height` 并在 `calc()` 里 **+1px**（所以给 41 而不是 42）。只改其中一个，浏览器和 Electron 就会量出不同高度，测量失去意义。
- 组件尺寸由各组件内的局部变量或字面值表达，不设全局 `--rc-size-*`；紧凑差异按组件分别处理。

M3 comp token 是移动端触控尺寸，思源桌面按组件分别映射（没有统一乘数）：

| 组件            | M3    | 思源  | 比例            |
| --------------- | ----- | ----- | --------------- |
| switch          | 52×32 | 40×24 | 0.75            |
| slider          | 44    | 32    | 0.73            |
| select          | 56    | 32    | 0.57            |
| 输入框          | 56    | 32    | 0.57            |
| button          | 40    | 32    | 0.8（XS 32 档） |
| chip            | 32    | 28    | 0.88            |
| linear progress | 4     | 4     | 1               |

chip 在 M3 里只有 32dp 一档（四种 chip 的 `container-height` 全是 32px），宿主原有的 `--middle` / `--small` / `--list` 紧凑档一律拉回同一档。桌面按 M3 density 每档 −4dp 降一档：高度 32→28（density -1）、无图标侧内距 16→12、corner-small 8→corner-extra-small 4。**有图标一侧的边距和图标↔文字间距不降档**，保持 M3 原生的 8dp / 8dp；只有无图标的那一侧收窄。两侧留白保持 M3 原样：`ContentPadding` 恒定 8dp，`FilterChipSample` 走无参重载拿到对称的 `ChipArrangement(8)`，所以只有带图标的那一侧收窄到 8dp，另一侧保持 16dp（桌面 12dp）。`ChipsTokens.FilterPaddingLeading/Trailing`（16dp）是生成器产出的死代码，全仓库零引用，不参与布局。字号保持 label-large 14/20，图标是固定 18dp token，都不随 density 缩放。移动端与 `FilterChipSample` 逐项相同：32dp 高、16dp 内距、8dp 间距、label-large 14/20、18dp 图标、corner-small 8dp；有图标侧与选中勾都落在 8dp。选中态（`--current` / `aria-pressed="true"`）在左侧显示 M3 filter chip 的勾：MWC 的 `renderLeadingIcon()` 在 selected 分支返回 checkmark 替换 leading icon，颜色 `on-secondary-container`。思源没有可插入的 DOM，用 `::after` + `order:-1` 排到标签前，勾用 mask 复用 MWC 原始 18×18 path。勾的弹性动画来自 Compose `AnimatingChipContent`：leadingIcon 出现时用 `expandHorizontally(expandSpec = FastSpatial, expandFrom = Alignment.Start)` 把宽度从 0 展开到 18dp，配 `fadeIn(DefaultEffects)`。所以是**宽度弹性展开**，不是整体缩放。FastSpatial 的 Expressive 参数是 damping 0.6 / stiffness 800，CSS 没有物理弹簧，按该参数采样成 `linear()`（过冲约 9.4%，420ms）；透明度另走 150ms 的 effects 曲线。圆角不做动画（用户明确否决）。注意 `@material/web` 的 chip 是另一套实现，完全没有动画。`--small` 是集市关键词/徽标这类只读小标签，比基类再降一档：高度 28→24（density 再 −4dp）、无图标侧内距 12→8、字号 label-large→label-medium；圆角保持 corner-extra-small 4dp 不再降（再降即 0，M3 形状阶梯没有比它更小的非零档）。有图标一侧仍是 8dp，所以桌面 `--small` 的负 margin 归零。移动端同样降一档：32→28、无图标侧 16→12，图标侧仍 8。`--list` 是数据历史里的只读单字母徽标（宿主渲染成 `<span>`，无点击行为），单独做成 24dp 圆角方块、零内距，并且不带状态层和 ripple。

字体：button 用 `label-large` 14/20（桌面 XS 与移动端 small 同一档）；桌面 select / text field 用 `body-medium` 14/20，移动端回到 `body-large` 16/24。移动端不套用桌面密度，field 保持 M3 原始 56dp 触控高度。`textarea` 按 Compose Material Catalog 的 TextArea 示例 100dp，桌面紧凑档取 64px。

---

## 10. 插件契约

### 10.1 优先级与注入规则

| 优先级 | 来源                                                               | 生效条件               |
| ------ | ------------------------------------------------------------------ | ---------------------- |
| 低     | `tokens/*.scss` 产出的 `:root`（含 `--md-ref-palette-*` 静态基线） | 没有插件时生效         |
| 中     | 预设 palette（`data-rc-palette` 属性）                             | 插件提供预设配色时生效 |
| 高     | 插件注入的 `<style>`                                               | 动态生成               |

- 必须注入 `<style>`，不能写内联变量（内联优先级高于任何选择器，切换暗色会坏）。**例外**：滑块 feature 的 `--slider-ratio` 写在具体 `input` 上，只承载几何比例，与明暗无关。
- 注入样式必须同时写亮色与暗色两块。**例外**：覆盖 `--md-ref-palette-*` 只写一份（palette 与明暗无关）。
- 选择器 `:root:root`，特异性 (0,2,0)，压过主题 `:root` (0,1,0)。
- 卸载时删除注入的 `<style>`，清理 `data-rc-palette` 属性。
- 水波纹由插件实现；主题侧只预留 `.rc-ripple` 宿主样式。

### 10.2 MCU API 现状

| 问题                 | 答案                                                                                                          |
| -------------------- | ------------------------------------------------------------------------------------------------------------- |
| MCU 还在维护吗       | **在**。未归档，最新版 0.4.0（2026-01-21），最后推送 2026-11-06                                               |
| 莫奈功能还在吗       | **在**，是库的核心卖点                                                                                        |
| 什么被 DEPRECATED 了 | ① `Scheme` 类及配套的 `themeFromSourceColor` / `applyTheme`；② `MaterialDynamicColors` 上的 **55 个静态属性** |
| 新 API               | `DynamicScheme` + `SchemeTonalSpot` 等 11 个 variant 子类 + `MaterialDynamicColors` 的实例方法                |

**本项目走 palette 路线，不需要 `MaterialDynamicColors`**（§6.4）。它只在将来要直接算角色值时才用得到。

旧 API 不够用的原因：`themeFromSourceColor` 返回的 `Scheme` 只有 29 个 getter，而 M3 `sys-color` 有 48 个角色——`surface-container-*`、`surface-bright`、`*-fixed` 全都没有。

### 10.3 派生色在莫奈下的处理

MCU 不生成 success / warning / info。插件有两种处理：

| 方案           | 做法                                                                       | 代价                 |
| -------------- | -------------------------------------------------------------------------- | -------------------- |
| A. 保持静态    | 派生色用 static 色族固定值                                                 | 与动态主色可能不协调 |
| B. 用 HCT 生成 | 用 `Hct.from(hue, chroma, tone)` 从种子色取 hue，按固定 chroma / tone 生成 | 插件侧增加逻辑       |

推荐 B：`Hct` 类直接可用，派生色用与主色相同的 hue 生成，视觉协调；tone 仍按「40 亮 / 80 暗」保持对比度。

### 10.4 对比度变体（不落地）

```ts
const normal = new SchemeTonalSpot(hct, isDark, 0.0);
const medium = new SchemeTonalSpot(hct, isDark, 0.5);
const high = new SchemeTonalSpot(hct, isDark, 1.0);
```

| 需求                   | 做法                                                                    |
| ---------------------- | ----------------------------------------------------------------------- |
| 插件提供对比度开关     | 改 `contrastLevel` 重建 scheme，**覆盖 `--rc-color-*`（不是 palette）** |
| 纯静态主题也要高对比度 | 才需要把 4 个静态文件落地，用 `:root[data-rc-contrast='high']` 覆盖     |
| 两者都没有             | 不落地                                                                  |

### 10.5 滑块进度增强

滑块的基础样式（轨道、手柄、尺寸）在主题 CSS 里完整实现，不依赖插件。插件只做渐进增强：

- 主题在 `.b3-slider` 上声明 `--slider-ratio`：没有插件时由 `attr()` 从当前值容器的 `aria-label` 计算，插件在时由 feature 直接写入内联的实时值。
- `theme-setting.json` 的 `features.slider` 声明 feature；插件提供“滑块增强”开关，关闭后移除内联变量和装饰层，CSS 兜底继续生效。
- 有插件时，插件在滑块父级上放一个 `border-radius` 的装饰 thumb，解决 `background-image` 无法做真正圆角的问题；没有插件时回退到 CSS 背景图 thumb。
- 普通滑块和 `.protyle-scroll__bar` 动态滚动条共用同一套变量与 mixin；滚动条始终复用普通滑块的完整几何（本地 4×32 的 thumb 旋转后是横向 32×4，轨道同为 12px）。

### 10.6 页签栏（几何 + 开合动画）

Chrome 页签几何（等宽 232、间距 6、高度 35）和开合动画都归插件，不归主题：换任何主题装上插件就有同一套页签。

拆成两个 feature：`tab-bar` 只管几何与配色，`tab-anim` 只管开合动画。分开挂载才能做到「要 Chrome 几何、不要动画」。

- 插件内置「页签栏样式」设置 `tabStyle`（`chrome` / `classic`，值写在 `<html data-ts-tab-style>`）与「插件页签动画」开关 `tabAnim`。两者都在 `baseConfig.features` 里，不依赖主题声明。
- 挂载条件：`tab-bar` 是 `when: { tabStyle: 'chrome' }`；`tab-anim` 是 `when: { tabStyle: 'chrome', tabAnim: true }`。`classic` 下两个都卸载，样式表、观察器和 `addTab` 补丁一起回收，页面回到思源默认样式，由主题自己在 `:root:not([data-rc-style])[data-ts-tab-style='classic']` 下决定经典样式。开关只有 `when` 一处，CSS 里不再写 `:not([data-ts-tab-style='classic'])`。
- `tabAnim` 开关本身带 `showWhen: { tabStyle: 'chrome' }`：经典样式下不显示，避免出现「开着却没有任何效果」的开关。
- `tabAnim` 选的是**哪一套过渡**：开 = 插件 WAAPI（`tab-anim` 注入 `transition-property: none` 让 WAAPI 独占 width，卸载时随 feature 一起回收）；关 = 插件什么都不注入，开合完全交回宿主。
- 宿主的过渡只对**关闭**有效：它写内联 `max-width: 0`，从 200 收到 0，有起点有终点。**打开**时新页签一插入就已经是最终宽度，没有可过渡的起点，所以是瞬断——默认主题也是这个行为。
- 以前这里还有一条纯 CSS 兜底（`:root:not([data-ts-tab-anim])` 下补一条 `max-width` 过渡 + `@starting-style` 给打开补首帧），已经删掉：那是插件自己造的一套过渡，关掉开关应该是「回到思源」，而不是「换成另一套插件动画」。

- 配色只用思源原生的 `--b3-theme-*`，插件不定义也不读取任何主题侧变量：换到任何主题都按该主题自己的配色渲染，不需要主题配合。

思源关闭页签时只写一条内联 `max-width: 0`，200ms 后才 `remove()`：等宽几何下页签真实宽度由 flex 分出来、远小于 232，`max-width` 收到 0 的前半程根本没有位移，只用 CSS 过渡会变成「先卡住再猛收」。

- 插件在 `.layout-tab-bar`（非 `--readonly` 条）上挂 `MutationObserver`：属性变化里出现 `style.maxWidth === '0px'` 的 `.item` 视为关闭，子节点新增的 `.item` 视为打开。
- 关闭时把 `max-width` 换成显式 `width`，从当前实测宽度收到 0，同时把 `margin-right` 收到 `-gap`——条子的 flex gap 也在同一段过渡里收掉，元素被移除那一帧才不会整体平移。打开时反向：新页签先按到 0，再放回实测宽度，邻居靠 `flex-shrink` 跟着连续伸缩。
- 时长与曲线由 `tab-anim.ts` 的常量持有（展开/收起各一组），不读主题侧变量：展开要陪思源创建编辑器的重活跑，收起要赶在 `remove()` 之前收完，两者约束不同。

插件过渡相比宿主过渡多解决三件事，关掉开关就会退回这些行为：

|          | 宿主 `max-width` 过渡                                          | 插件 WAAPI                                 |
| -------- | -------------------------------------------------------------- | ------------------------------------------ |
| 起点     | 从 `max-width`（恒 200）收到 0，页签被 flex 压窄时前半程无位移 | 从实测宽度收，立即有位移                   |
| flex gap | 不在过渡范围，`remove()` 时后移所有页签 6px                    | `margin-right` 收到 `-gap`，同段过渡里收掉 |
| 关闭按钮 | 宽度过 84px 时容器查询直接 `display: none`                     | `--ts-right-alpha` 按进度淡出              |

- 关闭动画时长会被压到 ≤200ms：宿主的 `remove()` 定时器固定 200ms 且先于插件的动画开始。
- 没有插件时页签关闭是瞬时收起。宁可瞬断，也不要「卡一下再收」。

### 10.6.0 side-merge 的圆角只在顶栏融合下覆盖

side-merge（侧窗与内容页合并）本身不受顶栏融合影响：接缝配色、`margin-top`、去掉 dock 内侧 margin 都照常生效。**只有圆角覆盖是条件性的**——融合关闭时页签条是工具栏下面独立的一行，内容页顶边不再是窗口顶边，合并圆角会切进页签条、凹口露出全局底色。

区分「横向合并」和「顶部合并」两件事：

- **横向合并无条件生效**：dock 的 `rounded-md rounded-r-none`（右侧交给内容页）、`margin` 清零、2px 接缝配色。它描述的是 dock 和内容页左右相邻，和顶栏无关。放开它会在分隔条顶端留下一个圆角凹口。
- **顶部合并只在融合开启时成立**：融合关闭时页签条是工具栏下面独立的一行，内容页顶边不再是窗口顶边。

具体分工：`.layout__center` 的圆角**无条件**生效，`.layout-tab-container` 的四个角只在融合开启时生效（`m3-side-merge-merged`）。同一个 `border-radius` 在两种布局下落在不同元素上，观感正好各自成立：

| 状态     | center        | container     | 圆角落在                                                                |
| -------- | ------------- | ------------- | ----------------------------------------------------------------------- |
| 融合关闭 | `12 12 12 12` | `0 0 0 0`     | **页签栏**（center 顶部就是页签栏那一行）                               |
| 融合开启 | `12 12 12 12` | `12 12 12 12` | **编辑区**（center 顶部是透明的标题行看不出圆角，container 从 y=42 起） |

**不要**把 center 的圆角也条件化：base.css 自带 `border-radius: var(--b3-border-radius-b)`（12px），撤掉 side-merge 的覆盖后它会回落成 12px，位置却没变——圆角照样在页签栏上，只是不受控制。

中心区和顶栏融合时的编辑区共用 `--ts-layout-duration` / `--ts-layout-easing`，内侧圆角在 0 和 12px 之间过渡。组件通过这对别名与插件共享布局时序，避免直接读取 `--rc-*`。

收起固定侧窗时，`layout__dock--resizing` 让内侧圆角保持为 0。插件在宽度动画结束后移除这个类，圆角才开始恢复。默认宽度和圆角过渡各用 300ms。

**分隔条顶部的 42px 透明让位**同理：`.layout__resize--lr` 的渐变 `transparent 0 42px` 是按「顶部 42px 是合并后的标题行」定的；融合关闭时那 42px 正好盖住整条页签栏（41px），透明段透出全局底色，变成一条浅蓝短竖线。默认改成整条实色，只有融合开启才让位。

**内容页四角由几何决定，不是由方位类推出来的**：分屏会把 `.layout__center` 拆成任意层级的 Layout/Wnd（左右分屏比上下分屏多一层包裹），CSS 用 `:first-child` / `:last-child` 推角在两种方向上会互相串位——上下分屏时首行拿不到右上角、末行却多出一个右上角，左右分屏时首列会拿到末列的角。插件内置 feature `layout-corners` 按「容器的那条边和 center 的边重合」在 `.layout-tab-container` 上打 `data-theme-corners="tl tr …"`，主题只按属性给圆角，再把贴 dock 的一侧清掉；单栏、上下、左右、田字四种布局和 dock 开关的组合都走同一条路径。

实测：

| 状态   | dock 圆角                  | center 圆角 | tab-container 四角 | 圆角落在 |
| ------ | -------------------------- | ----------- | ------------------ | -------- |
| 融合关 | `12px/0`（右侧交给内容页） | `12/12`     | `0 0 0 0`          | 页签栏   |
| 融合开 | `12px/0`                   | `12/12`     | `12 12 12 12`      | 编辑区   |

### 10.6.1 环境条件（env）与强制值（force）

内置开关有时要跟着**宿主的开关**走：顶栏融合关掉时，页签栏落在工具栏下面，Chrome 那套几何和开合动画没有意义。这类依赖不是配置项——它是宿主的客观状态，所以单独走一条通道。

**环境值**（插件 `src/env.ts`）：只读、不落盘、每次求值现算，键统一带 `env.` 前缀。

| 键                 | 来源                      | 判据                                                 |
| ------------------ | ------------------------- | ---------------------------------------------------- |
| `env.toolbarMerge` | `body.body--toolbar-hide` | 宿主的「顶栏融合」只改这个 class（切开关不重载页面） |

命名借自 VS Code 的 context keys（`setContext` + `when` 子句）——本插件的 feature 挂载、`showWhen` 本来就是同一套 `when` 语义，这里只是补上「运行时上下文」这一半。

`showWhen` / `when` 里可以直接写 `env.*`：

```ts
{ id: 'tabStyle', showWhen: { 'env.toolbarMerge': true } }
```

**强制值**：隐藏还不够——隐藏只让用户改不了，实际生效的值还得钉住，否则 `data-ts-tab-style` 缺失会被 CSS 当成默认的 chrome，正好反了。所以配置项多一个 `force`：

```ts
{ id: 'tabStyle', force: { value: 'classic', when: { 'env.toolbarMerge': false } } }
```

三条约束：

- `force` **不写回存储**，条件消失后用户原来的选择自动回来
- 面板显示**生效值**而不是存储值，否则会出现「面板显示 chrome、实际渲染 classic」的错位
- `apply` 对隐藏项默认跳过，但 **`force` 命中时仍然写属性**

环境变化靠 `watchEnv()` 监听 body 的 class 变化（宿主切开关只改 class，不重载），回调里重新 apply + 重建面板。

### 10.6.2 布局过渡的时序契约

所有跟停靠栏联动的过渡共用一对时序变量，主题定值、插件只提供兜底：

| 变量                   | 默认                                   | 消费方                                           |
| ---------------------- | -------------------------------------- | ------------------------------------------------ |
| `--ts-layout-duration` | `--rc-motion-duration-medium2`（300ms） | 插件 `timingOf()` / `dockTiming()`；页签容器让位、圆角补间等布局过渡 |
| `--ts-layout-easing`   | `--rc-motion-easing-standard`          | 同上                                             |

插件在 `timingOf()` 里读这两个变量，读不到就用内置的 `200ms` + `cubic-bezier(0.2, 0, 0, 1)`。

**只有浮动态进出屏幕另算两对变量**（进/出各一组，见 M3 的 suggested easing and duration pairs）：

| 变量 | 默认 | 用途 |
| --- | --- | --- |
| `--ts-dock-enter-duration` / `-easing` | medium4（400ms）/ emphasized decelerate | 浮动态飞回屏幕 |
| `--ts-dock-exit-duration` / `-easing` | short4（200ms）/ emphasized accelerate | 浮动态飞出屏幕 |

插件按「固定/浮动 + 方向」选一组（`dockTiming()`）：固定态直接落在 `--ts-layout-*`，浮动态读上面两对，都读不到才用内置常量。固定态的宽度过渡仍写在宿主 `.layout__dockl` 上（`width 80ms`，主题改不了属性列表），由主题覆写 `transition-duration` / `transition-timing-function` 换成 `--ts-layout-*`。

固定态开合只改变宽度或高度。插件在尺寸动画期间给侧窗加 `layout__dock--resizing`，保留面板可见性并用 `overflow: hidden` 裁切内容。主题在此期间按侧窗展开时的布局处理接缝和圆角。

2px 接缝跟着侧窗边缘走。它画的是 `surface-container`，和侧窗同色，静止时看不出来；把它藏掉（`visibility: hidden`）反而会露出 body 的浅蓝底色 `#d3e3fd`，比接缝本身更亮更扎眼。动画期间它跟着侧窗尾缘的渐隐一起换成编辑区底色（见下条），所以不会在渐隐的尽头留下一条 2px。

思源 3.9.0 在收起最后一个面板时立即给分隔条加 `fn__none`，展开时才延迟移除它。主题在 `layout__dock--resizing` 期间保留 2px 接缝，动画结束且没有可见面板时隐藏接缝。左右两侧的选择器都只用单层 `:has()`，避免嵌套导致整条规则无效。

**侧窗收起后的残影**在 Windows 桌面端可见。侧窗宽度归零、分隔条隐藏后，编辑区左侧圆角旁仍可能短暂留有一列动画期间的侧窗底色。静止态的 `visibility: hidden` 不能清除已绘制的像素。M3 固定侧窗仅在 `layout__dock--resizing` 期间使用 `will-change: opacity` 提示浏览器单独合成，实际透明度保持不变，动画结束后恢复 `auto`。

顶栏融合时，编辑区左上角比 `.layout__center` 的顶边低 42px，只有标记了 `tl` 的内容页负责裁切这个角。左侧固定面板收起时，`layout__dock-panel--kept` 触发这个内容页单独合成。宽度归零后，`--dock-corner-layer` 延迟一个 `--ts-layout-duration` 再撤销，让图层保留到圆角恢复结束。延迟只作用于这个离散变量，圆角过渡和实际透明度不变。

收起时宿主在 `hideDock` 返回后就把面板打成 `fn__none`；插件不再用 MutationObserver 反复改 class，而是在 `--resizing` 期间用 `#layouts .layout__dock--resizing > .fn__flex-1.layout__dock-panel--kept { display: flex !important }` 压住，动画结束移除 class 就恢复隐藏。

面板尺寸冻结用「属性 + 样式表」而不是内联：插件写 `--ts-dock-panel-size`，侧窗挂 `data-ts-dock-freeze="width|height"`，由 `#layouts .layout__dock--resizing[data-ts-dock-freeze='width'] > .fn__flex-1 { width: var(--ts-dock-panel-size) !important }` 生效。**不能用内联 `width`/`min-width`**——宿主开合时会整条重写面板的 `style`，内联值当场被抹掉，冻结就失效了。

**取消不会触发 `onfinish`**：快速连点、或补间中途被新一轮开合打断时 `cancel()` 不走收尾回调，冻结时写的属性、`data-ts-dock-freeze`、`--kept` 会留在元素上。所以清理单独登记：每次冻结往 `dockCleanups`（`WeakMap`）存一个还原函数，补间正常结束和新一轮冻结开始时各调一次。

**裁切边要渐隐**：面板钉住后内容是在侧窗边缘被硬切的——一行字断在边线上，比接缝本身更扎眼。插件在 `--resizing` 期间给侧窗加一条 `::after`，颜色用 `background-color: inherit` 跟随主题的 `side-background`（写死白色在非白主题下会错），再用 `mask-image` 从裁切边向内渐显。

渐隐宽度取 `clamp(0px, calc(var(--ts-dock-panel-size) - 100%), 24px)`，即「面板比侧窗宽出来的那部分」，封顶 24px。侧窗长到和面板一样宽时它归零，所以打开收尾、收起起步两端都连续；写成固定 24px 会在两端各跳一次。

**插件那条渐隐的终点是侧窗同色，所以边界仍是「侧窗底色 → 编辑区白色」一条直线**——动画期间这条线横着扫过编辑区，才是最扎眼的那一笔。主题在它上面再叠一层走到编辑区底色的渐变（`--ts-dock-edge`），接缝同时换成同色，两端颜色对上，边界才化开。`--ts-dock-edge` 在 `side-background: transparent` 下是 `transparent`：那种模式侧窗背后是全局底色，白渐变会糊上去。

名字用 `layout` 而不是 `dock`：dock 只是**触发源**，消费方在中心区和页签容器上。这套值描述的是「跟停靠栏动作同步的那批布局过渡」——侧窗开合、固定/浮动切换、中间区让位、页签容器 padding、圆角收拢。它们**必须和停靠栏动画同帧起跑**，这才是它作为契约的意义。想复用到无关过渡上时，换个变量，别借用这一对。

**侧窗开合的宽度分两层**：插件在 pointerdown / `toggleModel` 抢一份统一快照（内联尺寸 + 还开着的面板；点击图标走的是 `toggleModel`，宽度在它内部就改好了），再在 `showDock`/`hideDock` 的补丁里把 width/height 并进同一条 WAAPI 动画；插件补丁没走到的点击链路，由主题覆写宿主写死的 `.layout__dockl { transition: width 80ms }`（只改 `transition-duration` / `transition-timing-function`，属性列表不动）兜底。两层都读 `--ts-layout-*`，时长曲线一致。

两个守卫要同时放宽，否则固定态开合会被判定成「宿主什么都没做」直接返回：宿主那条路径只改内联 width/height，`opacity` 全程不变，所以 `opacityChanged` 和 `sizeChanged` 要分开判断。

固定态只补尺寸，**不做淡入淡出**：面板是被压窄收起来的，不是「消失」，中途变透明反而不像收起；浮动态才是飞出屏幕，那才需要配淡出。宿主收起时写的那条内联 `opacity: 0` 在固定态被直接清掉。

**收尾不要 cancel 已经播完的动画**。`fill: none` 的 WAAPI 播完会自动脱离效果栈，这时再 `cancel()` 只是让中心区/页签容器整棵子树在动画最后一帧之后又算一次样式——实测固定↔浮动切换的最大帧总是落在动画结束的那一刻。用 `cancelIfRunning()` 只处理还在跑的。

**尺寸必须单独一条时间线**，不能并进显隐那组关键帧：显隐的 `to` 语义是「可见」，关闭时整组要 `[to, from]` 反过来走；而宽度的终点永远是宿主写的目标值。合并的后果是关闭时宽度从 0 长回满宽（实测 142 → 239 → 423 再跳回 0）。两条 `el.animate()` 各管各的，方向互不影响。

### 10.7 页签内部布局

内部几何逐项对齐 Chrome 的 `Tab::Layout`（`chrome/browser/ui/views/tabs/tab.cc`），全部换算到「可见页签」坐标（Chrome 的 tab 视图比可见页签左右各宽 12，是底部凹弧的外扩区）：

| 项                 | Chrome 依据                                                                                   | 值                                                               |
| ------------------ | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| 左内距             | `GetContentsInsets().left()` 20 − 外扩 12                                                     | 8                                                                |
| 图标               | `gfx::kFaviconSize`                                                                           | 16×16                                                            |
| 图标→标题          | `kTabPreTitlePadding`                                                                         | 8                                                                |
| 标题→关闭按钮盒    | `title_right = close_x − 2×kTabAfterTitlePadding`，而 `close_x = visible_left − 4`            | 2（可见 × 与标题之间是 8）                                       |
| 关闭按钮盒         | `GetButtonSize()` = `kTabCloseButtonSize` 16 + `kButtonPadding` 12                            | 28×28（纯点击热区，透明）                                        |
| 可见 × 与 hover 圆 | `kTabCloseButtonSize` = 16（源码注释：「the visible size is the button's hover shape size」） | 16×16 圆形，右沿距页签 8，hover 底色铺在这层                     |
| 关闭按钮盒右沿     | 盒比可见 × 每边宽 6                                                                           | 距页签 2                                                         |
| 标题溢出           | `TabTitle` 用 `ALIGN_TO_HEAD`（左对齐）+ `FADE_TAIL`（尾部淡出）                              | `text-align:left` + base.css 的 12px 渐变遮罩                    |
| 窄页签藏 ×         | `available_width < kMinimumContentsWidthForCloseButtons`(68)                                  | 页签宽 < 84 时非选中页签隐藏 ×（容器查询实现，选中页签始终显示） |

- 标题必须 `flex:1` 撑满剩余宽度。盒子贴合内容时，base.css 挂在盒子上的尾部遮罩会把每个短标题的尾巴也淡掉；撑满后短标题右侧是空白，遮罩看不见。
- 关闭按钮用 `margin-right: 2px` 贴右沿，再靠 `28 盒 + 6 内距` 把可见 × 收到右沿 8——两段加起来正好是 Chrome 的 `kTabHorizontalPadding`。
- 28 的盒子和 16 的 hover 圆不能合并：Chrome 里 28 只是点击热区，hover 圆和图标都是 16。底色铺到 28 上会明显大一圈。
- 16 的 svg 不要再加 padding：Chrome 的图标在 16 里直接铺满（`close_tab_chrome_refresh_old.icon` 画布 16、路径 4→12，渲染出 8px 的 ×）。加了内距内容只剩 12，而思源的 `#iconClose` 是 24 画布 12 单位，× 会缩到 6px。
- 容器查询要排除 `--pin` 和 `--readonly`：它们的宽度靠内容撑（`w-auto`），`container-type: inline-size` 会把它们按 0 算。
- 右侧「+ / ∨」按钮条两种风格都要清横向内距和外边距：思源给这条写死 `min-width: 56px`（正好两个 28 的按钮），base.css 的 `padding: 0 4px` 吃 4、item 的 `margin: 6px 4px` 再吃 8，item 只剩 48，两个按钮溢出 8px 被裁。另外页签的 `gap: 2px` 会把「∨」顶出去，要一并置 0。清完之后 item 正好 56，宽窗口下靠 item 里的 `.fn__flex-1` 撑开、两个按钮分散到两端，窄窗口下紧邻排列，都不裁切。
- 经典风格还要把 base.css 的 `margin-left: -8px` 归零：那个 -8 原本是靠 item 的 `margin 4` 加条子 `padding 4` 抵消的，这两处被清掉后「+」会贴在最后一个页签上（间距 0），归零后回到 8，和页签之间的 gap 一致。
- 正在收起的页签（`data-theme-tab-closing`）要排除在藏 × 之外，否则宽度掉到 84 以下时标题会突然多出一截空间再继续收。
- `border-b-0` 必须写在无条件的规则上，不能只挂在某个变体里：base.css 给 `.layout-tab-bar` 画了 `1px solid var(--b3-theme-background-light)` 的底线，思源只用 `.layout__wnd--left/center/right > [data-type=wnd] > .fn__flex > .layout-tab-bar` 把它刷成透明，DOM 层级一变（浮动窗口、多窗口）就会漏出可见横线。

### 10.8 停靠栏固定/浮动过渡

插件内置 `dock-anim` feature，自带「停靠栏固定/浮动过渡」开关（默认开）。开启时插件在 `<html>` 写 `data-ts-dock-anim="on"`，主题据此叠加 M3 外观；插件本身不读任何 `--rc-*`，所以换任何主题、任何风格都成立。

- **几何归插件**：浮动态位置改由 `left` / `right` 表达（取值是实测图标条宽度，写进 `--ts-dock-rail-left/right`），并用 `transform: none !important` 压掉宿主写在内联 `transform` 上的位置。固定态也要压：`togglePin` 不会清掉那条内联值，留着会让固定态的 dock 整体右移一个图标条宽度。
- **过渡归插件**：`togglePin` 前后各读一次计算样式，用 WAAPI 补间 `width / height / box-shadow / border-radius`。`top` 单独处理——固定态是 `static`、浮动态是 `fixed`，基准不同，纯 CSS 插值不了，只能补差值（切到固定态时临时 `position: relative` 并 `left: auto`）。
- **外观归主题**：主题只写两端的静态值（`shadow-level0` ↔ `shadow-level3`、`rounded-md`），不声明 `transition`。插件读到什么值就补间什么值，所以换风格、换主题都跟着动。
- **显隐仍归宿主**：hover、右键菜单、`.block__popover`、`#commonMenu`、输入框焦点、全屏的判定全在 `showDock` / `hideDock` 里。插件只在宿主决定之后把硬跳变换成透明度过渡，不维护可见性状态。左右两侧同时平移一个图标条宽度（`translate` 属性，不能用 `transform`——它已被 `!important` 占住），底栏不加位移：宿主的 `transform` 没被压掉，自带 CSS 过渡，再叠一层会打架。
- **时序归主题**：时长与曲线读元素上的 `--ts-layout-duration` / `--ts-layout-easing`，读不到才回落到插件内置的 200ms + `cubic-bezier(.2, 0, 0, 1)`。主题在 token 层（`src/tokens/_extend.scss`）把这两个变量别名到 `--rc-motion-duration-medium2` / `--rc-motion-easing-standard`——组件层有守卫测试禁止直接读 `--rc-*`，别名只能在 token 层做。
- 收起后必须补 `pointer-events: none`：宿主原本靠内联 `translateX` 把面板甩出屏幕，那条被压掉后，透明的面板仍会盖住编辑区吃掉点击。
- 固定/浮动切换会顺带触发一次 `showDock`。面板本来就可见时不能再从 0 淡入，否则切换过程中会多出一次没来由的闪烁——补间前先比一次当前计算 opacity。
- 宿主的 `.layout--float` 自带 `opacity` 过渡，会和显隐动画抢同一批属性（动画结束 cancel 时回落到内联值，CSS 过渡还在半路，观感是一帧回吐）。插件只在显隐动画期间把 `transition` 临时置为 `none`，结束后恢复——固定态的开合宽度动画靠的就是这条 transition，不能整条删掉。
- 过渡锁必须用 WeakMap 记原值，不能存局部变量：动画随时会被下一次显隐 `cancel()`，而 `cancel` 不触发 `onfinish`，局部变量一丢，`transition` 就永久停在 `none`。
- **中间区跟着动**：宿主只给停靠栏自己加了宽度过渡，中间区（`.layout__center`）是硬跳变。插件在 `togglePin` 前后各读一次中间区的位置，按差值补一段 `margin-left` / `margin-right` / `margin-bottom` 动画。补的是真实布局边距而不是 `transform`：中间区宽度由 flex 重新分配，位移假象会让编辑区内容和边框错位。三个方向按差值绝对值挑一个——一次只切一个栏。
- **顶栏页签容器的 padding 也要补**：宿主每帧给页签条的父容器（`#layouts .fn__flex:has(> .layout-tab-bar)`）写内联 `padding-left/right`，把页签条推出 `#drag` 拖动区。开合侧窗时它逐帧重算、跟着走；但固定/浮动切换时它只算一次，中间区位置却由 WAAPI 驱动，两者对不上——页签条会先一步跳到位（实测 padding 只有 2 个值，从 0 硬跳 144）。
  - 插件在 `animatePin` 里按切换前后的计算值补一段 `paddingLeft` 动画，和停靠栏同一组时序。
  - 目标值必须读**内联值**：`original()` 返回后内联已改好，但计算值要等下一帧才更新，那时读两个值相同，补间会被判成"没变化"而跳过。
  - 现在由 `animateTabPad()` 统一补间，固定/浮动切换和侧窗开合共用同一个入口——两处的 padding 变化本来就一样（转固定/开侧窗 = 144→0，转浮动/关侧窗 = 0→144），分开写观感才对不上。主题侧不再有 padding 过渡。
  - **只有「顶栏融合」开着时才需要这个 padding**：宿主的判据里有一条 `ee.top <= 0`（页签条贴着窗口顶边），工具栏可见时页签条在它下面，`#drag` 盖不到它。插件按 `host.getBoundingClientRect().top > 0` 跳过补间并清掉可能残留的内联值。
  - 目标值按几何推算（`targetTabPad`）：`padding = max(0, dragLeft - hostLeft)`，`hostLeft = 布局左缘 + (侧窗宽 + 接缝宽)`。**不能读宿主的当前内联值当目标**——那是上一个状态留下的（关着的时候还停在 144px），会算成「没变化」而跳过补间。
  - 起点必须在 `original()` 之前取：宿主的 `togglePin` 会同步改掉 padding，之后再读拿到的已是终值。
  - 动画结束时把终值写回内联（0 按宿主约定写空串），否则 cancel 会回落到旧值，白补一次。
- **固定方向要补层级**：浮动态的 dock 是 `position: fixed` + `z-index: 10`，盖在中间区上；切回固定态时宿主把 z-index 清成 `auto`、dock 回到文档流，成为中间区**前面**的兄弟节点——同层级下后出现的 `.layout__center` 画在上面，整段滑回过程都被内容页盖住（实测 56 帧里 18 帧）。插件在 `float → pin` 期间写临时 `z-index: 1`，`restore()` 里撤掉。`pin → float` 不需要：切到浮动态时宿主立刻给了 `z-index: 10`。

---

## 11. 移动端

### 11.1 事实

| 事实                   | 结论                                                                                                     |
| ---------------------- | -------------------------------------------------------------------------------------------------------- |
| 移动端 CSS             | 独立构建，不是桌面 CSS 的媒体查询分支                                                                    |
| 移动端独有变量         | **17** 个                                                                                                |
| 移动端独有组件         | `.mobile-topbar`、`.mobile-bottom-bar`、`.mobile-safe-area`、`body.mobile-keyboard--open`                |
| 两端共有组件           | `.b3-menu`、`.b3-list-item`、`.b3-dialog`、`.protyle-breadcrumb`、`.layout-tab-bar`、`.dock`             |
| 移动端 `data-frontend` | `mobile` / `browser-mobile`                                                                              |
| 移动端 `data-backend`  | `ios` / `android` / `harmony`                                                                            |
| 移动端紧凑模式         | 不生效。JS 会写属性，但 `isCompactModeAvailable()` 白名单只含 desktop / desktop-window / browser-desktop |

17 个移动端变量（`_mobile.scss`）：`--mobile-topbar-height` 48px、`--mobile-bottom-bar-height` 48px、`--mobile-breadcrumb-height` 42px、`--mobile-status-height` 24px、`--mobile-top-safe-area` `env(safe-area-inset-top)`、`--mobile-bottom-bar-safe-area` `env(safe-area-inset-bottom)`、`--mobile-bottom-bar-gap` 8px、`--mobile-bottom-bar-bottom` `calc(...)`、`--mobile-bottom-bar-offset` `calc(...)`、`--android-navigation-overlay` 1、`--file-tree-indent` / `--file-tree-toggle-size` / `--file-tree-toggle-padding` 30px / 32px / 8px、`--b3-snackbar-gap` / `--b3-snackbar-right` / `--b3-snackbar-top` 16px / 30px / `max(22px, …)`、`--b3-protyle-page-scroll-gutter` 0px。

### 11.2 组织方式

- 不按平台拆目录，同一组件的规则留在同一区域文件，用 `p:mobile:` 写差异。
- 移动端独有组件集中放 `components/mobile.scss`，桌面端天然不匹配。
- 移动端判定必须用 `data-backend ∈ {ios, android, harmony}`，不能用 `@media (max-width: 768px)`——平板横屏和浏览器访问桌面版会被宽度误判。
- 移动端 token：颜色两端共用；尺寸用 `:root[data-backend=…]` 追加移动端分支，并提供 `touch-min`（44px）。Token 层不能用 `s:` 变体。

---

## 12. 启动与切换

| 场景       | 行为                                                                                                 |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| 冷启动     | 思源有启动遮罩，覆盖整个主题加载窗口；`data-theme-mode` 与 `themeStyle` 同时到达，第一帧已是主题样式 |
| 明暗切换   | `data-theme-mode` 属性立即变化，颜色 token 同帧跟随，无网络请求                                      |
| 多风格切换 | 插件写 `data-rc-style` 后 CSS 变体生效；插件在 `onload` 第一件事就写该属性                           |
| Monet 取色 | 必然晚于首帧；页面底色由静态 `:root` 兜住，注入后颜色平滑过渡                                        |

---

## 13. 构建与校验

### 13.1 构建流程

`pnpm build`：`type-check` → `vite build`（Vite 调 Sass 编译 `theme.scss`，UnoCSS 展开 `@apply`，`siyuan()` 插件负责产物目录 / 产物名 / public 复制 / 产物校验 / 打 zip）→ `package.zip`。

`vite-plugin-siyuan` 的 `verify.ts` 已覆盖：清单存在与形状、`package.json` 与清单版本一致、产物无 JS、无 `@layer`、无 `rgb(var(--b3-*))` 双重包装、清单声明的资源在产物里。**这些主题侧测试不重复实现。**

### 13.2 构建决策

| 项目      | 取值                                                                            |
| --------- | ------------------------------------------------------------------------------- |
| 输出      | `theme.css` + `theme.json`（+ icon / preview）                                  |
| sourcemap | 关闭                                                                            |
| `@layer`  | 禁用，`layers` 配置不配                                                         |
| 预处理器  | `sass`（devDependency），Vite 原生支持 `.scss` 入口                             |
| token 源  | `@material/web`（devDependency，**2.5.0 精确锁定**，无 `^`）                    |
| Sass 解析 | Vite 自动解析裸包名；测试里 `sass.compile()` 需显式 `loadPaths: [node_modules]` |
| 体积      | 只记录，不设硬限                                                                |

### 13.3 性能预算

| 指标            | 上限      |
| --------------- | --------- |
| `:has()` 规则数 | ≤ 20 条   |
| 选择器最大深度  | ≤ 4 层    |
| 规则总数        | ≤ 3000 条 |

### 13.4 测试清单

| 编号 | 规则                                                                                                                                                                                                                                     |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B1   | 产物无 `@layer`（插件已覆盖，主题侧不重复）                                                                                                                                                                                              |
| B2   | `components/` 与 `mixins/` 内只能写短工具类；不得出现颜色字面量、`var(--rc-*)`、`--b3-ui-*`（`mixins/` 还不得有顶层选择器）                                                                                                              |
| B3   | `bridge.scss` 覆盖全部 **147** 个颜色 `--b3-*`（对照 daylight/midnight 快照）                                                                                                                                                            |
| B4   | `tokens/` 里不得出现组件类名（分层守卫）                                                                                                                                                                                                 |
| B5   | 产物中不存在 `[data-theme-mode="dark"] :root`                                                                                                                                                                                            |
| B6   | 各 token 文件落地条数符合 §3.1：合计 **843 条声明**                                                                                                                                                                                      |
| B7   | `--rc-*` 契约名覆盖完整（唯一变量名口径）：颜色 48 + 圆角 24 + 高度 6 + 动效 45 + 状态 5 + 焦点 3 + 字号 210 + 强调字号 210 + 派生 12 + 静态标注 18 + 间距 5 + 尺寸 4 + 阴影 6 = **596 个唯一名**（颜色按亮暗两份声明算则为 644 条声明） |
| B8   | `uno.config.ts` 每个 theme key 必须来自 `--rc-*` 契约，全部颜色契约名必须有对应映射                                                                                                                                                      |
| B9   | 其他风格的覆盖文件里所有 `:root` 必须带 `[data-rc-style='<style>']`                                                                                                                                                                      |
| B10  | Token 文件里不得出现嵌套颜色函数写法（`oklch()` / `rgb()` 的通道位置放变量）                                                                                                                                                             |
| B11  | 不得有变量自引用，否则该变量整条失效                                                                                                                                                                                                     |
| B12  | `derived.scss` 里的颜色只能引用 `--md-ref-palette-*` 的 static / baseline 色阶，不得写死色值，不得用相对颜色语法                                                                                                                         |
| B13  | 产物里每个 `var(--un-*)` 引用都要有定义                                                                                                                                                                                                  |
| B14  | `--rc-color-*` 的 `:root` 和 `:root[data-theme-mode='dark']` 必须定义完全相同的 **48** 个键；palette 只定义一次                                                                                                                          |
| B15  | `components/` 里不得出现 `@media (prefers-color-scheme: dark)`                                                                                                                                                                           |
| B16  | `components/` 里不得出现 `.dark` 类选择器                                                                                                                                                                                                |
| B17  | 产物中不得出现 §3.6 的 6 个弃用 token 名                                                                                                                                                                                                 |
| B18  | 1:1 双射：产物中每个 `--md-ref-*` / `--rc-*` 变量恰好对应一个官方 M3 变量，断言无合并/拆分/丢弃（**795 个唯一变量名**）                                                                                                                  |
| B19  | 每个 token 文件头部必须有弃用标注注释，逐条列出 `@deprecated` 项与替代方案                                                                                                                                                               |
| B20  | `--rc-color-*` 亮暗两份必须按键序一致排列（48 个键顺序完全一致）                                                                                                                                                                         |
| B21  | `uno.config.ts` 的 `theme.boxShadow` 不得引用 `--rc-elevation-*`，必须引用 `--rc-shadow-level*`                                                                                                                                          |
| B22  | `theme.colors` 与 `theme.fontSize` 的键名集合不得有交集                                                                                                                                                                                  |
| B23  | `components/` 里不得出现数字间距刻度（`p-4` / `m-2` / `gap-8`），只能用 `space-*` 语义名                                                                                                                                                 |
| B24  | `--rc-shadow-level*` 必须覆盖 level0–level5 共 6 条，每条含 key + ambient 双层阴影                                                                                                                                                       |
| B25  | 带 alpha 的思源槽位（25 个 `rgba()` 原值）在 `bridge.scss` 中必须用 `color-mix()` 表达                                                                                                                                                   |
| B26  | 产物中每个 `var(--un-*)` 引用都必须有定义；`foundation/_un-baseline.scss` 的 9 条基线变量必须存在                                                                                                                                        |

### 13.5 与插件校验的分工

| 层                               | 负责                                                    | 覆盖            |
| -------------------------------- | ------------------------------------------------------- | --------------- |
| `vite-plugin-siyuan` `verify.ts` | 清单 / 版本 / 无 JS / 无 `@layer` / 双重包装 / 声明资源 | B1 及产物完整性 |
| 主题侧 `tests/*.test.ts`         | 分层守卫、映射双射、弃用标注、bridge 覆盖、契约完整性   | B2–B26          |

---

## 14. 实施顺序

| 步骤 | 内容                                                                                                                                        | 验收                        |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| 1    | `uno.config.ts` 按 §8.3 重写；`theme.css` 改名 `theme.scss`；删除 `foundation/semantic.css` 与对应测试；新建 `foundation/_un-baseline.scss` | B10 / B13 / B26 绿          |
| 2    | 引入 devDependency `@material/web@2.5.0`（精确锁定）；`@use` 其内置 11 个设计层 SCSS；写 `tokens/material/_index.scss`                      | B18 绿                      |
| 3    | 补齐 color / shape / elevation 三段                                                                                                         | B6 / B10 / B14 / B17 绿     |
| 4    | 补齐 motion / state / focus-indicator 三段                                                                                                  | B6 / B18 绿                 |
| 5    | 补齐 typescale / emphasized，加 3 条弃用标注                                                                                                | B6 / B17 / B19 绿           |
| 6    | 校验 `--rc-*` 契约完整性 + 项目扩展                                                                                                         | B4 / B7 / B8 / B11 绿       |
| 7    | `derived.scss`：12 派生 + 22 静态标注 + 6 阴影配方                                                                                          | B12 / B24 绿                |
| 8    | `bridge.scss` 手写 137 条                                                                                                                   | B3 / B25 绿                 |
| 9    | `components/` 按区域逐个（先菜单、对话框、停靠栏）                                                                                          | B2 / B15 / B16 / B21–B23 绿 |
| 10   | `components/mobile.scss` + 各文件的 `p:mobile:` 分支                                                                                        | 移动端复核                  |
| 11   | `tokens/fluent/`、`tokens/shadcn/` 空覆盖文件占位                                                                                           | B9 绿                       |
| 12   | 插件：`<style>` 注入 + Monet 取色                                                                                                           | 运行时切换验证              |
| 13   | B2–B26 全绿                                                                                                                                 | `pnpm check` 通过           |

---

## 15. 已知限制

| #   | 限制                                | 影响                                                                                      |
| --- | ----------------------------------- | ----------------------------------------------------------------------------------------- |
| 1   | `fontSize` / `colors` 同占 `text-*` | 颜色赢，字号静默失效。靠命名约定规避，无强制手段                                          |
| 2   | `spacing` 默认刻度无法关闭          | `p-4` 永远有效，只能靠 lint 规则禁止                                                      |
| 3   | `bridge.scss` 137 条无自动化来源    | 思源升级时变量可能增删，只能靠 B3 快照测试发现                                            |
| 4   | 多风格覆盖文件为空壳                | `tokens/fluent/` 与 `tokens/shadcn/` 只有占位，B9 断言其 `:root` 必须带 `[data-rc-style]` |

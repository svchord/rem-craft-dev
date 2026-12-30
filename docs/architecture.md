# Rem Craft 主题架构

Rem Craft 将所有风格打包成一份 CSS。切换风格时，插件修改根节点属性，浏览器重新匹配选择器。一个组件只维护一棵选择器树，每组声明明确列出适用风格。不同风格可以共享结构、视觉规则和宿主变量映射，各自决定令牌的值。

## 1. 风格的边界

| 风格       | 激活条件                   | 当前范围                                                               |
| ---------- | -------------------------- | ---------------------------------------------------------------------- |
| Material 3 | 根节点没有 `data-rc-style` | 默认风格。提供完整的令牌、思源变量、组件、布局和交互状态               |
| Fluent     | `data-rc-style="fluent"`   | 设置面板标为占位。提供明暗各 48 个颜色角色，参与部分宿主映射和组件规则 |
| shadcn     | `data-rc-style="shadcn"`   | 预留入口，尚未在设置中开放，也没有参与任何规则                         |

没有安装插件时，默认的 M3 和各设置的缺省分支直接生效。未知风格不会命中 M3。除 [UnoCSS 基础变量](../src/foundation/_un-baseline.scss) 外，主题的每条样式都要指定适用风格。关键帧使用 `rc-<风格>-<用途>` 命名，并在对应风格内引用。

**共享需要明确列出参与者。** 新增风格时，即便目录、设置项和令牌已就绪，也要主动加入相应的 bridge 和组件规则。这样可以逐个验收功能，避免新风格自动获得旧风格的阴影、动效或布局。

## 2. 从需求找到文件

[唯一入口](../src/theme.scss) 依次加载基础变量、各风格令牌、bridge、组件和页面组合。Sass 根据 `@use` 汇总模块。风格由选择器隔离，入口顺序用于安排基础控件和场景间的层叠。

| 想改什么                           | 从哪里开始                                              | 边界                                                   |
| ---------------------------------- | ------------------------------------------------------- | ------------------------------------------------------ |
| 风格的颜色、圆角、阴影、排版或动效 | [tokens](../src/tokens/) 下的风格目录                   | 只在该风格的根节点输出设计令牌，明暗条件追加到同一节点 |
| 思源已经读取的 CSS 变量            | [bridge](../src/bridge/_index.scss)                     | 只声明宿主变量，在根节点或实际消费节点赋值             |
| 插件开关引起的宿主变量变化         | 所属功能的 bridge 文件                                  | 条件与默认声明放在一起                                 |
| 按钮、菜单、页签、侧窗等           | [components](../src/components/)                        | 按功能组织，同一选择器放共享声明与风格差异             |
| 设置、集市、数据历史等组合         | [patterns/dialog](../src/patterns/dialog/)              | 将差异限定在对应场景，复用基础组件                     |
| 重复的选择器、状态或几何算法       | [mixins](../src/mixins/)                                | 单独编译不产生 CSS，条件只添加一次                     |
| 语义工具类、风格和平台条件         | [unocss](../unocss/)                                    | 生成变量引用与选择器，不存储运行时风格值               |
| 面板、功能挂载或动态配色           | [主题设置声明](../public/theme-setting.json) 和配套插件 | 主题提供配置，插件负责状态、DOM、测量和清理            |

## 3. 令牌按风格提供

每个风格有独立入口。M3 在 [m3/_index.scss](../src/tokens/m3/_index.scss) 汇总系统令牌、派生色、阴影、弹簧和扩展。Fluent 在 [fluent/_index.scss](../src/tokens/fluent/_index.scss) 直接声明自己的颜色。风格之间不互相导入。

同一个角色可以在不同风格中有不同的值。例如 `--rc-color-primary` 在 M3 中优先使用插件生成的 `--md-sys-color-primary`，缺省使用 GM3 调色板。Fluent 自己提供主色。两者都能使用 `text-primary`，也能共用 `--b3-theme-primary` 的映射。

共享规则依赖哪些角色，参与风格就要提供哪些角色。只有 M3 提供的 `--md-ref-*`、排版、弹簧和分级阴影留在 M3 条件内。新风格可以逐项实现所需角色。角色集合和原始色阶见[令牌说明](tokens.md)。

## 4. 在同一选择器中复用

[按钮](../src/components/button.scss)的键盘焦点是一个实际例子。两个风格都使用各自的 secondary 色绘制轮廓，偏移量由思源的 `.b3-button:focus-visible` 提供。M3 还规定了轮廓宽度和阴影。

```scss
.b3-button {
  &:focus-visible:not(:disabled) {
    @apply opt:style:m3+fluent:(outline outline-secondary);
    @apply opt:style:m3:(shadow-none outline-[3px]);
  }
}
```

按以下顺序决定一条声明放在哪里。

1. 宿主已经用变量实现了这个效果时，先查第 5 节。可以通过映射解决的属性不再写进组件。
2. 属性和表达式相同，只是角色值不同，使用同一条多风格声明。例如 M3 和 Fluent 的普通[链接](../src/components/link.scss)由思源读取 `--b3-theme-primary`。两种风格在[根节点](../src/bridge/controls/_feedback.scss)将 `--b3-tooltips-link-color` 指向同一个主色角色。
3. 同一属性需要不同表达式，写互斥的 `opt:style:m3:` 和 `opt:style:fluent:`。共享集合和单风格具有相同特异性，避免让两者竞争同一属性。简写与长写也要检查重叠。
4. 状态、伪元素或平台几何形成一整组时，用 `@include style.only(m3, fluent)` 或单风格平台混入包住该组。块内使用普通工具类。只有 DOM 或交互模型确实不同，才分出独立子树。

## 5. 思源变量映射

从[快照](../tests/fixtures/siyuan/host.json)搜索变量或宿主选择器，核对声明、消费属性、回退和状态。查[策略](../tests/fixtures/siyuan/policy.json)确定是否需要主题声明。升级流程见[宿主变量桥接](tokens.md#5-宿主变量桥接)。

### 5.1 文件归属

[bridge 入口](../src/bridge/_index.scss)列出全部输出模块。按功能找文件，根默认值、局部覆盖、平台分支与插件条件放在同一处。每个模块只写宿主自定义属性。普通 CSS 属性和 `@apply` 由组件或页面组合负责。

| 范围     | 入口示例                                                                                                                                                               | 何时使用                                                                     |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| system   | [颜色](../src/bridge/system/_colors.scss)、[度量](../src/bridge/system/_metrics.scss)                                                                                  | 跨功能的通用角色、字体、圆角和过渡。度量表同时生成根默认值与正文区的继承恢复 |
| controls | [按钮](../src/bridge/controls/_button.scss)、[字段与滑块](../src/bridge/controls/_field.scss)、[提示与进度](../src/bridge/controls/_feedback.scss)                     | 一个控件族的默认值、变体和交互状态                                           |
| layout   | [窗口](../src/bridge/layout/_window.scss)、[侧窗](../src/bridge/layout/_dock.scss)、[页签](../src/bridge/layout/_tabs.scss)、[弹窗](../src/bridge/layout/_dialog.scss) | 容器、窗口条件与继承边界                                                     |
| features | [编辑器](../src/bridge/features/_editor.scss)、[数据库](../src/bridge/features/_database.scss)、[集市](../src/bridge/features/_bazaar.scss)                            | 特定业务上下文，含该场景内的控件例外                                         |

例如修改按钮先看 [controls/_button.scss](../src/bridge/controls/_button.scss) 和 [components/button.scss](../src/components/button.scss)。仅影响数据库时先看数据库映射。宿主自己处理文档树缩进与拖放位置，策略为 `native`，无需额外文件。

### 5.2 局部映射如何隔离和复用

- 同一公式的依赖由参与风格共同提供时使用 `@include style.only(m3, fluent)`。专属公式在同一文件内分设互斥条件。不要嵌套风格条件。
- 容器改变通用背景、圆角等变量后，用低特异性的 `:where()` 在直接子节点恢复通用值。主色和错误色局部变化时也要检查对应的文字别名。
- 在消费节点验收实际属性。例如暗色菜单重新拼接 `--b3-select-background`，所以需要分别检查菜单内外 select 的 `background-image` 和 `background-color`。只看根节点会漏掉差异。
- 改动声明顺序时，检查同一元素上可能竞争的选择器。风格隔离由[风格测试](../tests/style-guard.test.ts)和[功能测试](../tests/bridge/)验证。

## 6. 插件场景与普通组件状态

插件条件改变宿主变量时，在所属 bridge 模块内用 `&` 延续风格或目标节点。经典页签在 [tabs](../src/bridge/layout/_tabs.scss)，水波纹在 [button](../src/bridge/controls/_button.scss)，侧窗合并和底色在 [dock](../src/bridge/layout/_dock.scss)。只有确实复用的条件或算法才提取 mixin。

普通属性的选项变化使用组件内的 UnoCSS 变体。DOM 挂载由[设置声明](theme-settings.md)的 `features[].when` 与配套插件负责。检查启用、禁用和移除挂载类后的恢复值。

## 7. 选择器如何组合

### 7.1 根属性

[选项表](../unocss/options.ts) 记录风格名、属性和缺省值。插件省略取默认值的属性。M3 对应 `:root:not([data-rc-style])`，侧窗合并开启对应 `:not([data-rc-side-merge])`。写入 `data-rc-style="m3"` 不符合协议。停靠栏动效在功能挂载后才写入 `data-ts-dock-anim="on"`。

`+` 只用于源码中的风格并集。运行时属性始终表示一个风格。Sass 的 [style.only](../src/mixins/_style.scss) 在顶层创建根节点，在组件内给当前选择器加前缀。它与 [UnoCSS 变体](../unocss/variants.ts) 生成相同的条件。

```scss
.example {
  @apply opt:style:m3+fluent:side-merge:on:platform:mobile:body:merged:(flex);
}
```

```css
:root:is(:not([data-rc-style]), [data-rc-style='fluent']):not([data-rc-side-merge])
  body:is(.body--android, .body--ios, .body--harmony).body--toolbar-hide
  .example {
  display: flex;
}
```

新增风格时更新 TypeScript 风格名和 Sass 的风格列表，再接入令牌、bridge 与组件。构建会检查设置项的风格名和默认值。测试会比较两个生成器的根选择器。准备好对外开放后再将该风格加入设置面板。

### 7.2 明暗与平台

- 明暗跟随 `html[data-theme-mode]`。在根作用域用 `&[data-theme-mode='dark']`，保持风格和明暗落在一个节点。
- `platform:desktop:` 包括 Windows、Linux、macOS，`platform:mobile:` 包括 Android、iOS、Harmony。使用完整的 `platform:`，缩写 `p:` 会被识别为 padding。
- `body:merged:`、`body:fullscreen:`、`body:touch:` 分别匹配顶栏融合、全屏和触控输入。取反时给值加 `not-`。所有平台和状态合并到一个 `body` 上。
- [平台混入](../src/mixins/_platform.scss) 提供 `m3-only`、`m3-mobile-only` 等组合。混入与调用处只加一次条件，避免生成两个相互嵌套的 `:root`。桌面和移动的差异靠平台条件或混入参数决定。

## 8. 构建与工具类

Vite 以 SCSS 为入口，Sass 展开模块、嵌套和混入，UnoCSS 再展开 `@apply`。保留 directives 和 variant group 转换器。Iconify 使用 default 层，确保工具类可在 `@apply` 中使用。宿主的普通规则会压过分层规则，因此主题不启用 CSS `@layer`。

- 思源负责重置样式。主题只给 `*`、`::before` 和 `::after` 补齐九个 `--un-*` 基础变量，保证 ring 和 shadow 的组合值有效。
- [工具类映射](../unocss/theme.ts) 引用语义角色。组件优先使用工具类，避免直接读取 `--rc-*`、`--b3-ui-*` 或硬编码颜色。颜色与字号共用 `text-*` 语法，键名必须互斥。
- 颜色映射保留 `<alpha-value>`，透明度通过 `color-mix(in oklab, …, transparent)` 计算。阴影选用 `shadow-level*`，elevation 的长度值无法单独描述阴影。
- 间距优先使用 `gap-sm`、`p-md` 等语义值，精确尺寸用方括号。原生声明用于无法可靠表达的属性，例如会被工具类错误解析的 CSS 锚点名。

## 9. 组件与度量

### 9.1 从控件到页面

先查 Material 3 Design Kit 的 Expressive 组件，用 Compose Material Catalog 核对真实交互状态。包内 `_md-comp-*.scss` 含旧版组件，使用前要核对规格。最后在思源中检查 DOM 和计算样式。用 Sass 嵌套与 `&` 保留状态和子元素的关系。避免嵌套 `:has()`，否则 Chromium 会丢弃整组选择器。跨页面共用的字段、按钮组和列表通过混入复用。

动效遵循[布局与动效](motion.md)。M3 使用 Expressive 弹簧，改变文档流的几何补间使用无过冲的 `layout-spatial`。Chrome 文档页签开合保留独立的 200ms 曲线。主题 CSS 与插件 WAAPI 的时间窗和采样点要一致。

### 9.2 尺寸与紧凑

移动端采用 Figma Expressive 原始触控尺寸，桌面端部分尺寸和圆角参考 [ChromeOS 桌面控件尺寸](desktop-control-sizes.md)。两档差异用 `opt:style:m3:platform:mobile` / `platform:desktop` 变体链写在原组件文件里，不另开平台覆盖文件。下表记录当前实现，长度单位为 CSS px。

| 控件            | 移动端  | 桌面端  | 对照项                                                                                                                                                                                                                                                                                                                                                                                  |
| --------------- | ------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| switch          | 52 × 32 | 39 × 24 | 桌面轨道 39 × 24，其余按 Figma 0.75 比例（描边固定 2px、手柄 12 / 18 / 21、状态层 30；选中手柄内 12px check、移动端 16px，图标色 on-primary-container）；由插件 switch 功能注入视觉兄弟节点接管，宿主原生 switch 保留为未增强回退                                                                                                                                                       |
| 水平 slider     | 44      | 32      | 轨道 16 / 12，手柄沿轴 4                                                                                                                                                                                                                                                                                                                                                                |
| select          | 40      | 36      | 桌面只参考 ChromeOS select 的尺寸与圆角：高 36、8 圆角、左内距 16、图标可见右距 16；M3 折线箭头保持 Figma 可见尺寸 12×7.4、文本到图标 8（`padding-right: 36px`）；移动端 12 圆角、`0 16`、16/24 0.5px、24px 箭头槽内的 12×7.4 M3 折线箭头；含 label 的 `field` 保持 56                                                                                                                  |
| 单行输入        | 56      | 36      | 桌面 filled：8 圆角、8/16 内距、13/20，与 select 一致；移动端保持 outlined：12 圆角、16 内距、16/24                                                                                                                                                                                                                                                                                     |
| textarea        | 100     | 64      | 多行高度保持；内距/字号跟随单行输入                                                                                                                                                                                                                                                                                                                                                     |
| button          | 40      | 36      | 桌面按 ChromeOS `cr-button`：胶囊、宽度自适应且 `min-width:5.14em`（13px 字号约 67px）、纯文字 8/16 内距、带图标时图标侧 12px / 另一侧 16px、图标 16（按设计指定，不用 ChromeOS 原值 20）、间距 8、13/20 medium；移动端按 Figma Small（Round）：宽度自适应、10/16 内距、图标 20、间距 8、14/20 medium、字距 0.1px                                                                       |
| chip            | 32      | 28      | 无图标侧内距 16 / 12，图标侧 8，图标 18（ChromeOS 基线无 chip，不调整）                                                                                                                                                                                                                                                                                                                 |
| linear progress | 4       | 4       | 两端等高                                                                                                                                                                                                                                                                                                                                                                                |
| 通用菜单        | 16 圆角 | 12 圆角 | 未选中 / 选中 / 容器：移动端 4 / 12 / 16，桌面 4 / 8 / 12；桌面菜单项按 ChromeOS select 对齐：最小高 36、上下 padding 8、容器 4 + 项 12 得水平 16、13/20；移动端按 Figma 普通菜单：最小高 48、项 padding 12、行内上下各缩 2px 绘制 44px 胶囊、14/20；普通菜单项的状态层胶囊与选中色统一对齐 select（选中项 `tertiary-container` / `on-tertiary-container`）；移动端全屏菜单另走列表卡片 |
| 下拉菜单        | 16 圆角 | 12 圆角 | 分组菜单与字体菜单沿用通用菜单阶梯：移动端未选中 4 / 选中 12 / 外圈 16（内角 8），桌面未选中 4 / 选中 8 / 外圈 12（内角 4）；桌面 select 项最小高 36、上下 padding 8、水平净 16、字体搜索项最小高 36 / 最高 270、13/20；移动端选项行 48、胶囊 44、padding 12；净内距 4px 与分组沿用 Figma / Compose                                                                                     |

紧凑密度独立于桌面和移动平台。顶栏、面板和浏览器标题栏的高度受[宿主读取方式](siyuan-compat.md)约束。M3 的列表行高与状态栏高度在紧凑模式从 32 收到 28。编辑区控件继承同一套度量。

[统计数块](../src/components/statistics.scss)按信息密度分为 112、64、72、60 四档。[计数徽标](../src/components/counter.scss)在所在表面叠加 8% 的 on-surface，使用 label-small 11/16、最小宽高 20、横向内距 3。徽标本身不再叠加悬停色层。

## 10. 开发与验收

1. 按 [仓库开发说明](../AGENTS.md) 先用 `launch_client({})` 核实思源工作空间，直接使用返回的 `page.pageId`，分别启动主题与插件的 `pnpm dev`。修改 UnoCSS 配置或 `unocss/` 后清理主题的 `node_modules/.vite` 和 `dist`，重启主题监听。首轮等“会话就绪”，后续等 `build ready` 自动刷新。
2. 运行 `pnpm check`。测试从实际入口编译，检查每个选择器分支的风格、每个参与风格提供的变量、Sass 和 UnoCSS 的组合结果及 M3 的完整映射。
3. 运行 `pnpm build`，去掉注释后检查 `dist/theme.css` 中的 `@apply` 残留。运行 `pnpm host:audit` 核对本机宿主与生产 CSS，升级时先看[快照差异](tokens.md#54-宿主升级复查)。插件仓库的配置与动效测试还会读取 M3 色表和弹簧源码。
4. 在桌面、紧凑和移动环境读取浅色与深色的计算样式。检查默认、悬停、按下、键盘焦点和打开后的浮层。切换风格后再切回，确认共享颜色跟随当前风格，专属令牌和交互随风格退出。插件带来的默认值要与主题自身的声明分开检查。

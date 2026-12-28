# 令牌与颜色桥接

[返回架构总览](architecture.md) · [Material 入口](../src/tokens/m3/_index.scss) · [颜色测试](../tests/tokens/colors.test.ts)

## 3. 令牌来源

### 3.1 模块与产物

主题锁定 `@material/web@2.5.0`，基准为该包 `tokens/versions/latest/sass` 下的 34.0.21 版设计令牌。颜色由本地调色板和语义映射维护。其余设计模块直接引用包内 Sass。组件尺寸另查对应的 `md-comp-*`。

| 来源                                         | 声明      | 用途                           |
| -------------------------------------------- | --------- | ------------------------------ |
| [静态调色板](../src/tokens/m3/_palette.scss) | 239       | 动态色族与静态标注色的原始色阶 |
| `md-ref-typeface`                            | 5         | 字体引用                       |
| [颜色映射](../src/tokens/m3/_sys-color.scss) | 48 × 2    | 浅色和深色共用角色名           |
| shape、elevation、motion                     | 24、6、45 | 形状、高度、动效               |
| state、focus indicator                       | 5、3      | 状态层透明度和焦点环           |
| typescale、typescale-emphasized              | 210、210  | 常规与强调排版                 |

合计 843 条声明、795 个不同名字。明暗模式各声明一遍颜色角色。升级依赖时先比对 [模块测试](../tests/tokens/modules.test.ts) 和 [声明测试](../tests/tokens/declarations.test.ts)，再检查平台尺寸。

### 3.2 颜色与排版

默认种子色为 `#0b57d0`。静态调色板先由 MCU 0.4.0 的 `SchemeContent` 生成动态色族，再用 GM3 各角色的目标颜色校正相应色阶。表面与文字主要用 neutral，轮廓与变体主要用 neutral-variant。角色冲突时使用独立色阶，保持角色到原始色值的引用可追踪。

排版由 display、headline、title、body、label 各三个尺寸组成。两套排版各有 15 组、每组 14 条。复合排版值、字号、行高和粗细均保留原模块定义，工具类按需引用。

## 4. 命名与生成

### 4.1 前缀

`--md-ref-*` 是原始值，色族和色阶直接连接，如 `--md-ref-palette-primary40`。语义层采用 `--rc-<族>-<名称>`，如 `--rc-color-primary`。组件通过工具类引用语义层。插件共享变量采用 `--ts-*`，宿主消费 `--b3-*`。

### 4.2 Sass 输出

普通模块通过 `meta.module-variables()` 枚举，跳过已弃用的 surface tint、旧标签大小写与 prominent 字重。弃用项有 6 处、5 个不同名称，具体名单由 Sass 入口和测试核对。颜色遍历本地 light、dark 两张表，以 `var(--md-sys-color-primary, var(--md-ref-palette-primary40))` 的形式优先读取插件生成的角色。M3 的缺省值在 `:root:not([data-rc-style])`，深色在同一节点追加 `&[data-theme-mode='dark']`。Fluent 独立提供浅色和深色的 48 个角色，切换时无需清除 M3 的主题 CSS。

### 4.3 主题变量

M3 当前有 592 个不同的 `--rc-*` 名称。令牌层不设置全局控件尺寸系列。间距由 [扩展表](../src/tokens/m3/_extend.scss) 提供 xs、sm、md、lg、xl，依次为 4、8、12、16、24px。六档官方动效弹簧、自定义的零过冲 `layout-spatial` 及布局、浮层的共享时间变量由 [动效变量](../src/tokens/m3/_motion.scss) 定义。

### 4.4 派生色与阴影

[派生令牌](../src/tokens/m3/_derived.scss) 提供 success、warning、info，每组含前景、背景、容器及容器前景，亮暗各 12 条。静态标注色有 18 个不同名字，PDF 与图表共享部分色阶。它们使用固定色族，不跟随用户种子色。六级阴影配方独立于 elevation 的长度值。

## 5. 宿主变量桥接

### 5.1 基准

思源 3.9.0 的内置主题 `daylight` 和 `midnight` 各声明相同的 186 个自定义属性。合并两份 `appearance/themes/<名称>/theme.css` 和 `stage/build/{app,desktop,mobile}/base*.css` 后，按名称去重。只有 `var()` 引用、没有静态声明的名字单列。3.9.1 在根节点新增 32 个 `--b3-*`（明暗去重），主题已在共享根映射、M3 专属映射和局部场景中接入；下面的基准表与扩展清单仍按 3.9.0 清单统计。

| 思源中的来源 | 名称数 | M3 直接赋值 | M3 显式复制宿主映射 | 宿主输入 | 未适配 |
| ------------ | -----: | ----------: | ------------------: | -------: | -----: |
| 根节点声明   |    227 |         226 |                   0 |        1 |      0 |
| 仅局部声明   |    117 |          79 |                  22 |       16 |      0 |
| 仅引用       |    102 |          12 |                  10 |       80 |      0 |
| 合计         |    446 |         317 |                  32 |       97 |      0 |

M3 共显式声明 349 个名字。静态声明的 344 个名字中有 262 个 `--b3-*`，根节点 218 个，局部 44 个，全部已覆盖。内置主题的 185 个 `--b3-*` 和 PDF 侧栏宽度 `--sidebar-width` 都包含在内。另有 33 个 `--b3-*` 只被引用，M3 为其中 12 个提供默认值，21 个由宿主提供输入。

上面的 44 个只统计宿主仅在局部声明的变量。已在根节点映射、又在特定节点重新赋值或恢复继承的 `--b3-*` 另计，M3 有 87 个，Fluent 有 3 个。这两组都已包含在各风格的根映射数中。

[共享映射](../src/bridge/_shared.scss)的 52 个颜色槽位、22 个 3.9.1 新增语义变量和 3 个度量（共 77 条）同时适用于 M3 和 Fluent。两个风格还在提示框和树形列表的链接上分别局部调整 `--b3-tooltips-link-color` 与 `--b3-theme-on-background`。Fluent 的[专属映射](../src/bridge/_fluent.scss)另提供窗口底色与遮罩，共覆盖 79 个已声明的 `--b3-*`，3.9.0 扩展清单中其余 205 个尚未实现。shadcn 暂无映射。

[扩展清单](../tests/fixtures/siyuan-host-extra.txt)按功能列出上述 262 个名字和 `--sidebar-width` 之外的 183 个名字。查找变量时先看来源 `root`、`local` 或 `ref`，再看 M3 如何处理它。

- `direct` 由主题定义。值可以来自设计令牌、另一个变量或固定的布局约束。
- `mirror` 在 bridge 里显式写出宿主的映射，保留 `var()`、嵌套回退、计算式和不同状态的分支。即使上游令牌已让颜色自动跟随，仍可在这里找到并单独修改。改用主题自选的配方时，把清单中相应一项改为 `direct`，并补上预期值测试。
- `input` 由文档内容、用户操作、设备或渲染器决定。17 个有静态声明的输入包括 4 个任务标记变量和 13 个 PDF.js 排版、缩放与高对比度输入。其余 80 个只在 CSS 中引用，例如文档树层级、数据库列序、窗口实测宽度与进度。主题消费这些值，避免用固定值覆盖。
- `missing` 表示缺少需要的声明，`conflict` 表示主题抢占输入。两种情况都会让审计失败。

### 5.2 默认值与局部覆写

局部映射和根映射使用相同的风格条件。多个风格共用一个选择器时，可在节点内按声明分别限定风格，见[局部映射如何隔离和复用](architecture.md#52-局部映射如何隔离和复用)。

[M3 专属映射](../src/bridge/_m3.scss)与共享映射一起提供全部 149 个[颜色槽位](../tests/fixtures/siyuan-color-slots.txt)及其余 38 个内置 `--b3-*`。小号文字使用 body-small。代码字体和文档树表情字体在 `:where()` 中声明缺省映射，思源为用户设置的 `:root` 字体优先。文字强调用 `currentColor` 跟随链接或标记内的实际文字颜色。思源脚本会用 `Number` 或 `parseFloat` 读取脑图线宽和布局间距，这些值要能直接转换为数字。

[度量表](../src/bridge/_metrics.scss)维护 31 个度量。共享映射输出其中 3 个，M3 专属映射再输出 28 个。编辑区恢复同一组度量的继承。菜单项、弹窗内容与动作行、窄屏导航、非文档页签在实际消费节点调整局部度量。新增局部度量时同步检查[度量测试](../tests/tokens/contract.test.ts)和[宿主属性测试](../tests/bridge.test.ts)。

| 修改位置                               | 在此维护的映射                                                                                                                                                                                   |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [控件](../src/bridge/_controls.scss)   | 弹窗默认阴影 level3，取色器、关系选择器和表情/日期轻量弹层局部改为 level2；消息条和工具提示按 3.9.1 新变量分别映射。大、小加载环与不定进度条分开设置。密码强度和表情面板保留各状态对应的语义色。 |
| [面板](../src/bridge/_panels.scss)     | 普通对话框、菜单式弹窗、底部抽屉、进度条、计数徽标和集市卡片的形状及颜色。对子控件恢复通用角色，避免容器值向下传播。                                                                             |
| [窗口](../src/bridge/_window.scss)     | 文档树按层级计算开关和操作区位置。窗口控件、移动安全区、键盘和顶栏融合分别在对应平台与状态下生效。                                                                                               |
| [编辑器](../src/bridge/_editor.scss)   | 块引用和文件引用分别取对应行内色。正文页签圆角跟随边框圆角，宿主测量后写入的值优先。表格高度按临时预览、用户设置、默认值依次回退。                                                               |
| [数据库](../src/bridge/_database.scss) | 周末背景跟随表面色，图表色序提供 8 个固定标注色。单元格先取自身条件色，再取行色，最后取主题背景。普通画廊与有背景的看板使用各自的底色。                                                          |
| [闪卡](../src/bridge/_flashcard.scss)  | 侧栏和列表复用四个学习状态到语义色的映射。窄面板提示行高按容器、密度和指针类型计算。                                                                                                             |
| [PDF](../src/bridge/_pdf.scss)         | 阅读器可独立切换明暗。批注跟随 PDF 标注色，搜索高亮和表单跟随 M3。强制颜色模式使用系统颜色与 PDF.js 的高对比度滤镜。                                                                             |

### 5.3 插件场景

[场景文件](../src/bridge/_scenarios.scss) 为每个选项或条件组合提供一个 mixin。涉及根属性时从风格或共享映射调用，涉及插件挂载的局部类时从控件映射调用。场景用 `&` 接续调用方选择器，无需再判断风格。插件省略默认属性，新增选项时核对[根属性约定](architecture.md#71-根属性)。新增风格需要显式参与场景，切换风格本身不在此文件中处理。

- `app-background` 影响 `body` 和停靠栏背板。M3 窗口底色默认取 `surface-container`，浅色品牌底取 `primary-container`。
- M3 默认将 `--b3-body-background-gradient` 设为 `none`，保持纯色。若某种窗口状态需要高光，可在对应的 `body` 节点将此变量设为 `initial`，并指定 `--b3-body-background-hl` 和非零的 `--b3-body-background-hl-opacity`，启用宿主的径向渐变公式。
- `side-background` 在 M3 侧窗节点处理插件侧窗底色：宿主 3.9.1 的侧窗读取 `--b3-sidebar-background`，通用 `--b3-theme-background` 仍供侧窗组件与子节点使用；默认值来自共享根映射，只有 `transparent` / `surface` 选项覆盖消费节点，直接子节点恢复通用背景和容器侧栏槽位。
- `classic-tabs` 在经典页签模式下设置 30px 最小高度、零外边距和零操作区偏移。Chrome 页签的几何由插件接管。
- `overlay-ripple` 在插件挂载水波纹后清除按钮的悬停和按下色层，避免重复着色。键盘焦点继续使用状态层。

### 5.4 宿主升级复查

运行 `pnpm build` 后执行 `node tests/audit-host.ts "<思源安装目录>/resources" --details`。省略 `--details` 可只看汇总。[审计脚本](../tests/audit-host.ts)核对生产 CSS，分风格列出已声明的 `--b3-*` 覆盖情况，并核对 M3 的全部声明和仅引用名称。宿主扩展有增删、来源改变、缺少映射表达式或主题抢占输入时，按输出的变量名复查。

[宿主变量测试](../tests/host-variables.test.ts)和 [bridge 测试](../tests/bridge.test.ts)会在 `pnpm check` 时检查关键选择器、状态和风格隔离。最后在思源中实测明暗、紧凑、移动和浮层。尤其要验证动态输入写入后生效、撤销后恢复默认映射。

## 6. 动态种子色

种子色的 `apply.schemeFrom` 引用配色风格 `colorScheme`，配色风格行不再单独显示，改由种子色取色浮层内置选择。外部「界面配色」行始终可编辑，锁定与强制值（`seed.disabledWhen` / `seed.force`）全部由浮层消费。

配色风格保留 2025 规范的四个动态变体（柔和 Tonal Spot、表现力 Expressive、鲜艳 Vibrant、中性 Neutral）和主题内置的两个静态预设：Google 官方蓝（GM3，默认）与 Material 3 基线紫（`baseline`，取 Figma Material 3 Design Kit `M3` 集合 Light/Dark 的 48 个角色值，种子锁定为 `#6750a4`，暗色主色 `#d0bcff`）。两个预设都在浮层内显示锁定条与原因文案，角色卡、色相滑杆与重置收起；切回动态变体或取消弹窗都保留用户的自定义种子值。配色风格只识别当前选项值，存储中的旧值（如 `auto` / `fidelity` / `monochrome`）不再迁移，按无效值回落到默认 `gm3`。

四个 2025 变体只读取种子色相，弹窗因此只保留色相滑杆；滑杆和原生取色都先换算 HCT 色相，再写回固定彩度/明度（`Hct.from(hue, 60, 45)`）的规范 hex，避免白、黑、灰的色相漂移，并让 Hero 文字取 tone 98 时仍有 4.5 以上对比度。原生取色的彩度低于 4 时忽略该次取色。此模式仍沿用指针拖动本地预览、松手一次落盘的性能契约。设备形态与对比度固定使用 MCU 默认值 `phone` 与 `0`，不暴露为设置项。

### 通用 select 控件

插件 `src/features/select` 提供共享的 M3 Expressive select，仅用于 M3 设计语言（宿主 `.b3-select` 增强由主题配置 `when.style=m3` 挂载；设置面板的 `select` 行在非 M3 设计语言下改用带 `data-theme-select-skip` 的宿主原生 `select.b3-select`，切换设计语言时重建面板并释放 M3 select 样式），沿用 Figma Expressive Filled Text field 的容器规格，支持 `field` 与 `compact` 两种变体：

- `field`：12px 圆角、`0 16px` 内距、16px 间距、24px 旋转 chevron，内嵌 `labelSmall` 标签（11/16 medium、字距 0.5px）与 `bodyLarge` 值（16/24 regular、字距 0.5px）；移动端保持 Figma 56px 高、12px 圆角、24px 箭头槽与原始排版，桌面端按普通 select 收为 8px 圆角、12×7.4px 箭头、值 13/20、label 10/14，高度按普通 select 36px + label 14px 收为 50px（内容 14+20、上下各 8px）；悬停与展开为 on-surface 11%、按下 12%，禁用容器 on-surface 4%、文字与图标 38%。用于种子色浮层的配色风格字段。
- `compact`：去掉 16px label 行的同一字段。桌面只按 ChromeOS select 取控件尺寸与圆角：36px 高、8px 圆角、左内距 16px、图标可见右距 16px，M3 折线箭头保留 Figma 可见尺寸 12×7.4px、文本与图标间距 8px（`padding-right: 36px`）、13/20 regular；移动端保持 Figma 尺寸 40px 高、12px 圆角、`0 16px` 内距、16px 间距、16/24 regular、字距 0.5px 与 24px 箭头槽。两种平台共用 on-surface 8% / 10% / 12% 的悬停 / 展开 / 按下状态，禁用同 `field`。用于设置行和宿主 `.b3-select` 替换。

展开菜单通过 portal 挂到 `body`，`position:fixed` 贴在下拉触发器下方、与触发器等宽，底部空间不足时翻到上方；根弹层透明、无统一底面与阴影，每个分组卡片是独立 Surface（`surface-container-low` 底 + elevation level2 阴影，阴影层叠由各组自己绘制），组间 2dp 透明间隙。圆角按 select 逐档放大：移动端分组外圈 16px、内角 8px、单组 16px，未选中/悬停项 4px、选中项与边缘悬停项 12px；桌面整体收一档为外圈 12px、内角 4px、单组 12px，未选中项 4px、选中项与边缘悬停项 8px（取色面板 hero 统一使用实心种子色，操作行统一预留顶部间距，避免透明组间隙压在底部主按钮上）。分组内容区内边距 `2px 0`；组标题 desktop 13/20 medium、移动端 `labelLarge`（14/20 medium），均保持字距 0.1px、最小高 32px、左右内距 16px，与选项前导 20px 勾选槽起点对齐；选项触摸行移动端 48px（padding 12px、外距左右 4px）、桌面 36px（最小高、padding 8px 12px、外距左右 4px）；绘制背景的胶囊四边内距 12px，未选中项不预留勾选槽（文案紧接左内距），选中时前导区横向展开 20px 勾选图标与 8px 间距（FastSpatial）并淡入（FastEffects）（取消时反向收起，对齐 Compose `DropdownMenuItemContent`），桌面字号 13/20 medium、移动端 14/20 medium；分组卡片、胶囊状态层与选中容器继续沿用 Figma / Compose，选中项使用 `tertiary-container` 底与 `on-tertiary-container` 前景，键盘焦点用 2px `outline` 指示。支持方向键、Home/End、Enter、Esc 关闭并归还焦点、Tab 关闭菜单并把焦点继续交给触发器后的焦点循环；菜单层级用独立 `syncLayer` 盖过浮层。

动效由浮动层协议接管：菜单挂 `data-ts-popup="menu"`，展开/收起为 FastSpatial 420ms 缩放与 FastEffects 149ms 淡入淡出，chevron 展开旋转使用 FastSpatial；选项状态层与勾选图标透明度用 FastEffects，普通 select 与字体菜单选中时的前导区域横向伸展/收起（20px 图标 + 8px 间距，字体菜单以注册长度变量驱动前导槽并裁切图标宽度）用 FastSpatial，对齐 Compose `DropdownMenuItemContent` 的 `expandHorizontally` / `shrinkHorizontally` + `fadeIn` / `fadeOut`；开启减少动态时全部归零。

「设置 → 外观」的字体框沿用 compact 尺寸与 12×7.4px M3 折线箭头：桌面端右内距 36px（16px 图标右距 + 12px 图标可见宽 + 8px 文本间距），移动端右内距 56px（16px 右距 + 24px 箭头槽 + 16px 间距）；展开时箭头旋转 180°，聚焦时填充色保持 `surface-container`，光标使用 `primary`。桌面端在触发字段中筛选，移动端在底部菜单内筛选。操作见[主题设置](theme-settings.md)。

字体菜单 `.theme-select-host-menu` 沿用 Expressive Standard Menu 单组规格并对齐自建 select 分组卡片：面板宽度稳定在 320px、底色 `surface-container-low`、阴影 level2、上下内边距 2px；每个选项外边距左右 4px，未选中项不预留勾选槽、文本左起 12px；宿主增删 `.b3-menu__checked` 时由 MutationObserver 同步行 class `theme-select-host-selected`（不用 `:has()`，避免 500+ 行整表样式重算），选中项通过注册长度属性驱动前导槽从 0 到 28px（行 `padding-left` 12→40px，FastSpatial，收起时用 `max()` 把弹簧过冲钳回静止位置，行 `contain: layout` 隔离重排），行 `::after` 在左 12px 处以固定 20px mask 按槽宽裁切勾选图标并用 FastEffects 淡入淡出；菜单打开首帧后再启用过渡，取消时反向收起，宿主 `.b3-menu__checked` 仅保留状态与筛选判断并视觉隐藏；内部状态层上下各内收 2px。圆角沿用通用菜单阶梯：移动端面板 16px、普通项 4px、选中项与边缘悬停项 12px；桌面面板 12px、普通项 4px、选中项与边缘悬停项 8px。桌面把行高收到最小 36px（padding 始终 8px 12px，不写死高度）、总高上限 270px、字号/行高对齐 13/20（保持 medium 字重与 0.1px 字距）；移动端保持最小 48px 行高（padding 始终 12px，44px 胶囊）与 280px 上限。选中项使用 `tertiary-container` 和 `on-tertiary-container`。普通项悬停、按下叠加 8% 的 `on-surface`，键盘焦点叠加 10%。选中项的三种状态均叠加 8% 的 `on-tertiary-container`。保留思源的字体和字重预览，匹配片段用下划线标出。点击触发字段箭头图标可收起已展开的筛选菜单，再点可重新展开；点击字段文本区域仍只移动光标并保持筛选。

### 取色浮层

种子色浮层（插件 `color-panel.ts`）挂在 `body` 下，是 360px 宽、24px 内距、28dp 圆角的单一浮层表面（`surface-container` + elevation level2），不走设置页的 segmented list 卡片。外观契约变量在 [_extend.scss](../src/tokens/m3/_extend.scss)：`--ts-color-panel-background`、`--ts-color-panel-shadow` 和 `--ts-color-panel-on-surface-variant`（`--b3-*` 桥接层没有 `on-surface-variant` 角色，缺声明时插件回落 `--b3-theme-on-surface-variant` / `--b3-theme-on-surface-light`）。

结构自上而下为配色风格选择字段（内嵌模式下；锁定原因紧贴字段下方）、色相滑杆、Hero 种子色横幅、三张角色色卡和右对齐的「重置 / 确定」，不放「配色预览」标签文字，也不放预设种子色点行（M3 Expressive 规范不发布官方推荐种子色清单，Material Web `theme-changer` 本身也没有色点预设）。滑块放在所有色块之前，色相读数只在滑杆行出现一次；内嵌风格时先选方案、调色相，再看种子色与角色预览；GM3 锁定态 Hero 仍显示固定种子色并保留锁图标，收起滑杆与角色色卡。

- **Hero 种子色横幅**：`16px` 内距（不设固定高度，靠上下内距自然撑出留白），`corner-large` 16dp 圆角，底色即当前种子 hex，前景文字取 `onSeedTextColor`（在种子自身的 TonalPalette 中取 tone 20 深色与 tone 98 浅色按 WCAG 对比度择优）。**不放 HEX 文本输入框**；左侧只展示小号 `种子色` 标签和等宽规范 HEX（16/24），色相角度只保留在滑杆行，不在横幅里重复；锁定态保留同一标签与固定 HEX。右侧 36px 半透明调色盘图标作视觉提示（锁定态换成锁图标）。原生取色 input 以 `position:absolute; inset:0; opacity:0` 直接铺满整块横幅（不包小圆 wrapper、不做 JS `click()` 转发）：input 矩形与横幅同宽同位置，原生点击直接落在 input 上唤起取色器，键盘聚焦时横幅外框画 `primary` 焦点环。原生取色弹窗自身的宽度与精确偏移由 Chromium 决定（CSS 改不了它的宽度，也不能强制它相对横幅严格左对齐或居中），代码只能决定 input 这个锚点矩形本身与横幅同宽同位；input 绝不能做成 1px 离屏放在 `(0,0)`（否则弹窗跑到屏幕左上角）。
- **配色风格选择字段**：复用通用 select 的 `field` 变体：顶部内嵌 `labelSmall` 标签与下方 `bodyLarge` 当前选项文案、尾部 24px 旋转 chevron（移动端保持 Figma 56px 高、12px 圆角、24px 箭头槽、值 16/24、label 11/16；桌面端按普通 select 收为 50px 高、8px 圆角、12×7.4px 箭头、值 13/20、label 10/14）、`aria-haspopup="listbox"` / `aria-expanded`，辅助/锁定原因文案 11/16 medium 字距 0.5px；菜单几何、分组与键盘交互见上方「通用 select 控件」。
- **角色色卡**：参考 Material Theme Builder / M3 color roles 色板。三张 12dp 圆角、64px 高色卡按钮并排，底色取 `primary / secondary / tertiary`，卡内文字取对应 `onPrimary / onSecondary / onTertiary`（对比度由角色对保证），第一行角色名、第二行宿主正文字体（`--b3-font-family`，`tabular-nums`）的 HEX；第二行与第一行同为 `12px / 16px`，点击复制后同字族同字号短暂显示「已复制」（加 `data-copied` 以 `500` 字重强调，不切换字体族），1 秒后恢复。点击复制该 HEX 并短暂显示「已复制」（1 秒后恢复，改色或卸载时清理定时器），作为可交互复制控件而非纯装饰贴纸。色卡使用 `m3SchemeRoles` 计算角色与 `on*` 色，与实际写入的 `m3RoleCss` 共用同一个 `Scheme` 实例（`schemeFrom` 当前生效风格、明暗模式，面板通过 `readContext()` 读最新 `values` 引用）。
- **滑杆**：直接复用宿主 `.b3-slider` 与 `.config-range__desktop` 包装（及 `b3-tooltips` 提示），由插件 `slider` 功能注入主题已有的 M3 轨道、手柄与按压收窄；不在滑块下方另叠渐变色带（会形成双轨）。内嵌配色风格时只显示色相滑杆（色相读数带 `°`，值为 0–360 整数）；未声明 `schemeFrom` 的调色板仍显示 HCT 三轴。`step="1"` 整数步进（未拖动的分量保留原始浮点精度），色相以外两个无单位，不加多余说明文案，滑块悬停气泡（wrapper `aria-label`）即该带单位读数。程序化改值（原生取色、重置、切换风格）后向滑块派发冒泡的 `change` 以同步 `slider` 装饰轨道与手柄。
- **锁定态**：GM3 或 baseline 命中 `disabledWhen` 时 Hero 仍使用固定种子色实心横幅与锁图标（GM3 蓝 `#0b57d0`、baseline 紫 `#6750a4`），配色风格字段与菜单保留可用，角色色卡、滑杆与重置禁用收起，原因文案显示在风格字段下方；切回动态变体恢复编辑并保留自定义种子。

**性能契约**（实测思源整页一次 48 角色换色需 ~100ms 以上样式、布局与重绘）：

- `slider` 功能的滑块几何只在挂载、`ResizeObserver` 回调或窗口 `resize` 时测量，`input` / `change` / 变量广播里不读 `clientWidth` 等布局属性（否则换色后在脏 `<style>` 上读几何会强制全文档同步重排，单次 ~110ms）。
- 指针拖动期间（`pointerdown` 记录 `pointerId` 起，到窗口捕获阶段 `pointerup` / `pointercancel` / `blur` / 关闭为止）只即时更新本地滑块读数、Hero 横幅与预览色卡，不触发全局调色板写入；全局换色在松手时一次落盘。**绝不以 `change` 结束拖动会话**：Chromium 的 range 会在手势中段（`pointerup` 之前）派发可信 `change`，一旦用它收尾，`pointerDragging` 会被提前清掉，后半段 `input` 全部退化成逐事件全量换色，造成时卡时不卡。拖动中途连续全局换色（无论逐 input、逐帧 rAF 合并还是 100–220ms 间隔节流）实测都会周期性产生 ~150ms 长帧。键盘步进、取色器与重置等非连续指针输入仍即时全局生效，且与最后已通知 hex 相同则不重复触发全局换色。进退场曲线与时长见[动效说明](motion.md#时间与曲线)。

插件的 m3 扩展按当前明暗模式读取 MCU 0.4.0 的 48 个动态角色，平台与对比度固定为规范默认值 `phone` / `0`；Scheme 缓存键包含种子 hex、变体与明暗。Tonal Spot、Expressive、Vibrant、Neutral 四个变体使用 2025 规范，全部只以种子色相入参；`gm3` 是主题内置静态预设，插件不写动态角色；`baseline` 静态写入 Figma 基线紫的 48 个角色（Light/Dark 两套，不受种子影响）。插件通过 `style#theme-settings-vars` 的 `:root:root` 规则写入 `--md-sys-color-*`，样式内容变化才触发 `theme-settings:vars-changed`。未声明 `schemeFrom` 的调色板只接收六族原始色阶。

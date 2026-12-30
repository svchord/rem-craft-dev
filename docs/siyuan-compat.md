# 思源兼容性

[返回架构总览](architecture.md) · [早期宿主源码核对记录](fact-check-siyuan.md)

本页汇总宿主升级时要复核的行为。早期核对记录保留当时的分类口径，当前颜色覆盖以[颜色槽位清单](../tests/fixtures/siyuan/colors.txt)为准。

## 宿主状态

| 信号                                                 | 用途                                            |
| ---------------------------------------------------- | ----------------------------------------------- |
| `#themeStyle`、`#themeDefaultStyle`                  | 第三方与内置主题链接，可能改 href 或整体替换    |
| `html[data-theme-mode]`                              | light / dark，宿主已处理跟随系统和 color-scheme |
| `html[data-ui-density=compact]`                      | 桌面紧凑模式，普通模式缺省                      |
| `body.body--toolbar-hide`                            | 页签融合至顶栏                                  |
| `body.body--android`、`.body--ios`、`.body--harmony` | 移动端样式入口                                  |

`data-frontend` 标注 desktop、desktop-window、mobile、browser-desktop 或 browser-mobile。`data-backend` 标注后端平台，浏览器连接远程内核时两者可以不同。移动端有独立宿主 CSS，保留顶部和底部安全区、键盘状态、阅读栏显隐及触控尺寸。不要根据视口宽度判断顶栏融合或触控平台。

## 顶栏与密度

思源 JS 从 `document.documentElement` 的计算样式读取标题栏高度，因此三个变量必须在根节点声明。[度量表](../src/bridge/system/_metrics.scss) 的 `$toolbar-height` 同时供侧窗让位、接缝渐变和页签高度使用。

| 变量                              | 值   | 消费者                   |
| --------------------------------- | ---- | ------------------------ |
| `--b3-ui-toolbar-height`          | 42px | 普通工具栏和原生按钮     |
| `--b3-ui-panel-height`            | 42px | 融合工具栏               |
| `--b3-ui-browser-titlebar-height` | 41px | 浏览器标题栏自身再加 1px |

这三项在紧凑模式下也保持一致。M3 还把 `--b3-ui-dock-width` 设为 44px、`--b3-ui-dock-padding` 设为 0、`--b3-ui-dock-margin` 设为 `0 auto`。停靠栏、背板和右侧通知偏移共用宽度。桌面端在 `.protyle-wysiwyg` 和 `.b3-typography` 内将 31 个度量重置为 `initial`。主题从[同一份度量表](../src/bridge/system/_metrics.scss)生成 `inherit`，让内嵌控件与外层共用当前密度。完整清单与[升级复查方法](tokens.md#54-宿主升级复查)见令牌说明。

## 文档页签

文档页签排除 `.protyle` 内部的数据库视图切换条。融合关闭时使用 classic。融合开启时 Chrome 几何由插件 `tab-bar` 提供，`tab-anim` 可独立关闭。配色由主题与思源的 `--b3-theme-*` 提供。

- Chrome 几何按可见页签计算。左内距 8px，图标 16px，标题间距 8px。标题用 flex 填满余宽，避免宿主尾部遮罩截断短标题。
- 关闭按钮热区 28px，可见图标和悬停圆为 16px。热区距右沿 2px，可见图标距右沿 8px。非选中窄页签可隐藏关闭按钮，固定、只读和正在收起的页签要单独处理。依赖内容宽度的按钮不能开启 inline-size 容器查询。
- 宿主给右侧两个按钮写入 56px 的内联最小宽度。主题保留额外留白，避免只读按钮被裁掉。
- 经典模式把 `--b3-ui-tab-min-height` 和 `--b3-ui-tab-margin` 归零后，只读按钮条的 `.item--readonly` 也会变成 30px 高、零外边距，而宿主按钮条是 block，按钮会贴到上沿。主题给按钮条设 flex 居中并让 item 撑满；不要再给 item 恢复外边距来修。
- 融合态顶层 `.window-controls-overlay__top-row` 里的 `.layout-tab-bar` 容器声明 `-webkit-app-region: drag`，页签 `.item` 和 `.block__icon` 设回 no-drag，非交互留白才可拖拽窗口。只匹配宿主标记的顶行，不能把下方分屏行的页签栏也变成拖拽区。
- 关闭时宿主将 max-width 设为零，约 200ms 后移除节点。插件从实测宽度起步，同时收掉 flex gap，结束时间必须落在宿主删除预算内。关闭插件动画时保留宿主 max-width 过渡。

## 运行时输入

升级时按[变量清单](../tests/fixtures/siyuan/policy.json)核对脚本写入的节点。即使选择器特异性很低，子节点的声明仍会遮住父节点传下来的内联值。

- [窗口](../src/bridge/layout/_mobile.scss)在移动端通过 `env()` 获取安全区。Android 原生前端另取导航条高度，软键盘打开时底栏偏移归零。Harmony 融合顶栏高度取面板和窗口控件下沿的较大值。浏览器模拟无法验证设备实际报告的高度。
- [数据库](../src/bridge/features/_database.scss)保留单元格、行和看板的条件色。检查设置、修改和清除条件色后的回退顺序。
- [PDF](../src/bridge/features/_pdf.scss)在页面与文本层分别计算缩放。换页、缩放和旋转后检查选区是否对齐。强制颜色模式另查系统描边与高亮滤镜。
- [闪卡](../src/bridge/features/_flashcard.scss)按管理面板宽度切换紧凑布局。在同一视口内调整面板宽度，检查 720px 边界和触控行高。

## 升级检查

核对内置明暗主题的颜色集合、链接替换、密度重置、标题栏计算和移动端安全区。再检查侧窗的实例与 DOM 是否会分别替换，数据库切换是否仍会重建头部，滚动条的脚本赋值是否仍同步更新 aria-label。受影响的组件都应通过计算样式和真实交互验证。

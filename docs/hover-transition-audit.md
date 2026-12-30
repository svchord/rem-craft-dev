# 悬停过渡审计与补齐记录

[返回架构总览](architecture.md) · [动效说明](motion.md) · [宿主 CSS 版本](#口径与范围)

本文记录 Rem Craft 主题与配套插件 `theme-settings` 的悬停过渡审计结果：哪些组件由主题/插件参与并已补齐过渡，哪些由宿主自管、仅做缺口统计。审计基于思源桌面端宿主 `base.6e1a395d6c800c25b9d8.css`。

## 口径与范围

- **宿主规则基线**：宿主 CSS 中真正改变视觉属性的事件 `:hover` 规则共 **252 条**，排除只改布局/滚动的属性以及 `:not(...:hover)` 这类反向条件。
- **静态交叉比对**：从宿主与主题 CSS 收集声明了 `transition` 的类名，检查每条宿主 hover 规则最后命中的复合选择器是否已有过渡。静态结果偏宽，包含未挂载区域、伪元素、原生控件与误报，作为**上限**使用。
- **实跑验证**：在主界面、设置 16 个 tab、集市详情页读取真实 DOM 的 `getComputedStyle` 与命中规则，确认“修复前无过渡”的具体选择器和属性。
- **修复范围**：只补主题或配套插件有参与样式的元素；状态颜色/底色/透明度完全由宿主 CSS 控制的元素归为宿主自管，不越权覆盖，只统计进文档。

## 总览

| 指标                                    | 修复前                                   | 修复后                                            |
| --------------------------------------- | ---------------------------------------- | ------------------------------------------------- |
| 宿主视觉 hover 规则                     | 252 条                                   | 252 条                                            |
| 静态交叉比对无过渡（含未挂载/误报上限） | 约 142 条（~56%）                        | 136 条                                            |
| 主界面实跑无过渡                        | 39 组选择器×属性，305 个命中             | 主题参与项已补齐；剩余宿主自管 23 组、250 个命中  |
| 设置页实跑无过渡                        | 18 组，2053 个命中（含原生控件与复合态） | 主题参与项已补齐；剩余宿主自管 13 组、1253 个命中 |
| 集市详情实跑无过渡                      | 2 组（返回按钮、评分入口）               | 0 组                                              |

> 实跑命中数按“选择器×属性”累加，同一元素同时命中多个属性会重复计数。修复前的设置页 2053 命中里混有 Windows 原生 `<select option>`（514）和 Chip 复合态（140×2 等），不代表 2053 个独立缺口。

## 主题/插件参与并已补齐的过渡

| 组件 / 选择器                                                                                                             | 位置                                           | 补充的过渡                                                                                                                    | 实测                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 集市详情返回按钮 `.item__header`                                                                                          | 主题 `src/patterns/dialog/_bazaar-detail.scss` | `background-color var(--ts-motion-fast-effects)`                                                                              | hover 底色变 primary 8%，`0.149s`                                                        |
| 集市评分 `.config-bazaar__rating-action`、评分星 `.config-bazaar__rating-picker button`                                   | 主题 `src/patterns/dialog/_bazaar-detail.scss` | `color` + `background-color var(--ts-motion-fast-effects)`                                                                    | action hover 底色 8%；评分星 hover `opacity 0.68 → 1`，`0.149s`                          |
| `.block__icon`、文档树标题图标 `.file-tree .block__icons:not(.protyle-wysiwyg *) .block__icon:not(.backlinkList__toggle)` | 主题 `src/components/icon-button.scss`         | `color` + `background-color` fast-effects；`opacity`/`display` 保留宿主 `0.3s cubic-bezier(0, 0, 0.2, 1)` 与 `allow-discrete` | 文档树图标 `color/background-color 0.149s`，`opacity/display 0.3s`；hover 颜色与显隐正常 |
| 计数徽标 `.counter`、`.protyle-attr--refcount`                                                                            | 主题 `src/components/counter.scss`             | `color` + `background-color var(--ts-motion-fast-effects)`                                                                    | `0.149s`                                                                                 |
| 停靠栏按钮 `.dock__item`                                                                                                  | 主题 `src/components/dock.scss`                | `color` + `background-color var(--ts-motion-fast-effects)`                                                                    | hover 底色 8%，`0.149s`                                                                  |
| 文本链接 `.fn__a`                                                                                                         | 主题 `src/components/link.scss`                | `color var(--ts-motion-fast-effects)`                                                                                         | 过渡 `0.149s`；当前主题 on-surface 与 on-background 同值，主界面链接 hover 无可见色差    |
| 弹窗关闭按钮 `.b3-dialog__close`                                                                                          | 主题 `src/components/dialog.scss`              | `opacity var(--ts-motion-fast-effects)`                                                                                       | `0.68 → 1`，`0.149s`                                                                     |
| 页签关闭按钮 `.item__close` 与图标 `svg`                                                                                  | 插件 `src/features/tab-bar/tab-bar.scss`       | 按钮 `background-color`；svg `color` + `opacity` fast-effects（移除原 `transition-none`）                                     | hover 按钮底色 `on-background/10`，svg `opacity 60% → 100%`，`0.149s`                    |

说明：`.block__icon` 原先主题规则只声明了 `color`/`background-color` 过渡，丢掉了宿主原有的显隐过渡；文档树标题图标又被宿主更高特异性的显隐规则覆盖成仅 `opacity, display`，造成颜色/底色瞬切。现统一补回两类属性，并单独为文档树高特异性选择器声明同一组过渡。`.config-bazaar__rating-*` 规则必须写在主题 `@include style.only(m3)` 外层，避免生成叠加 `:root:not([data-rc-style])` 的永不命中前缀。

## 宿主自管、未纳入修改的缺口

### 本次实跑确认

以下选择器的 hover 状态完全由宿主 CSS 控制，主题仅提供变量或布局、不参与其状态样式；本次不补，只记录。

| 组件 / 选择器                                                                                   | 变化属性                      | 主界面命中      | 设置页命中       | 说明                                       |
| ----------------------------------------------------------------------------------------------- | ----------------------------- | --------------- | ---------------- | ------------------------------------------ |
| `.protyle-wysiwyg .li:hover::before`                                                            | `border-left-color`           | 86              | —                | 列表项悬停指示条，`::before` 颜色瞬切      |
| `.protyle-toolbar__item:hover:not(:disabled)`                                                   | `background-color`            | 44              | 23               | 编辑器工具栏按钮，设置页 assets 内嵌编辑器 |
| `.b3-list-item__action:hover`                                                                   | `color`、`background-color`   | 28              | 956              | 文件树/设置列表行尾操作按钮                |
| `.protyle-preview__action button:hover`                                                         | `color`、`background-color`   | 24              | 12               | 导出预览操作按钮                           |
| `.b3-list--background .b3-list-item:hover:not(...)`                                             | `background-color`            | 8               | 250              | 文件树与设置列表行悬浮底色                 |
| `.protyle-breadcrumb__item:hover`                                                               | `color`、`background-color`   | 12              | —                | 面包屑项                                   |
| `.protyle-breadcrumb__item svg:hover`                                                           | `color`                       | 6               | —                | 面包屑图标                                 |
| `.protyle-breadcrumb__arrow--interactive:hover`                                                 | `background-color`、`color`   | 10              | —                | 面包屑箭头按钮                             |
| `.protyle-table-control__handle:hover::before`                                                  | `opacity`                     | 8               | 4                | 表格行列手柄                               |
| `.protyle-table-control__add:hover`                                                             | `color`                       | 6               | 3                | 表格添加行列按钮                           |
| `.protyle-table-control__add--row:hover`                                                        | `color`、`background-color`   | 4               | 2                | 表格添加行                                 |
| `.protyle-table-control__add--column:hover`                                                     | `color`、`background-color`   | 4               | 2                | 表格添加列                                 |
| `.protyle-table-control__table-height:hover::before`                                            | `background-color`            | 2               | 1                | 表格高度拖拽柄                             |
| `.protyle-gutters button:hover svg`、`.protyle-gutters button.protyle-gutters__plus:hover svg`  | `color`                       | 4               | —                | 编辑器左侧装订线按钮图标                   |
| `.protyle-gutters button:not(.protyle-gutters__line):not(.protyle-gutters__plus):hover::before` | `opacity`、`background-color` | 4               | —                | 装订线按钮悬停底                           |
| **合计**                                                                                        |                               | **23 组 / 250** | **13 组 / 1253** |                                            |

### 静态清单（修复后上限）

修复后静态未覆盖的 136 条宿主 hover 规则按区域分布如下，包含未挂载区域、伪元素与误报：

| 区域          | 条数    | 状态                                                                                   |
| ------------- | ------- | -------------------------------------------------------------------------------------- |
| 数据库 / AV   | 46      | 本次未挂载，未实跑；含 `av__*`、`custom-attr__*`、`card__*`、模板编辑器与筛选/关系面板 |
| 编辑器细节    | 33      | 含上表已实跑项；其余涉及块引用、标签、公式、代码块、标题背景、resize 手柄等，未挂载    |
| 外壳 / 设置   | 27      | 含上表文件树/列表项；其余为搜索历史、快照、菜单项、cover、tooltip 伪元素、滚动条等     |
| PDF.js 阅读器 | 13      | 第三方 viewer UI，不在本次范围，也不建议纳入主题                                       |
| 思维导图      | 9       | 未挂载，含节点 hover、工具栏、连接线手柄                                               |
| 反向链接      | 6       | 未挂载，含来源项、折叠按钮与列表项                                                     |
| Agent / emoji | 2       | 未在本次运行页面出现，未实跑                                                           |
| **合计**      | **136** |                                                                                        |

### 排除或不计入缺口的情况

- 设置页实跑中的 `.body--windows .b3-select option:hover`（514 命中）是 Windows 原生下拉菜单项，CSS transition 不生效，也不应主题接管。
- `.b3-chip__close:hover`（140×2）与 `.b3-chip--pointer:hover`（5）属于 Chip 内部关闭按钮/指针复合态，按本次口径不作为独立缺口。
- tooltip 伪元素 `::after`、滚动条滑块 `::-webkit-scrollbar-thumb` 等属于浏览器原生或瞬时伪元素，不纳入主题补齐。

## 结论与建议

1. 主题与插件有样式参与的元素已全部补齐过渡，并与主题的 `fast-effects`（149ms）及 `prefers-reduced-motion` 零时长策略一致；实跑和自动化测试均通过。
2. 其余缺口位于宿主自管区域。主题不应为了统一过渡去大面积接管宿主交互态选择器，否则容易和宿主的更高特异性规则（如文档树图标、列表 action）互相覆盖，增加升级兼容成本。
3. 若后续要把宿主自管项也统一，优先处理可见度高、改动面小的区域：面包屑、编辑器工具栏、表格控制柄、列表项与行尾操作；数据库/AV、思维导图和反向链接需先挂载实际界面确认后再补；PDF.js 不建议纳入。

## 验证

- 构建：`D:\Code\rem-craft-dev` 与 `D:\Code\theme-settings` 均 `pnpm build` 成功，构建产物已同步到工作空间主题与插件。
- 实测：在 live 页面（桌面视口 1600×1000）验证上述 8 组补齐元素的默认态与 hover 态计算样式，均读到预期 `transition-property`/`transition-duration` 与 hover 状态变化。
- 测试：主题 `pnpm test` 88 项通过（11 个文件）；插件 `pnpm test` 232 项通过（24 个文件）。

# 桌面控件尺寸

[返回架构总览](architecture.md)

M3、Figma Material 3 Design Kit 和网页设计规范都没有桌面控件尺寸表。这份文档记录从 ChromeOS / Chromium 源码量出的桌面端基线，作为 [组件与度量](architecture.md#9-组件与度量) 的补充参考。

源码为 `chromium/chromium` `main` 分支，核对日期 2026-12-27，长度单位均为 CSS px。

ChromeOS Settings 实际生效的 WebUI 样式由 **Chromium Chrome Refresh 2023 默认值 + `cros_color_overrides.css` 的 `[cros][chrome-refresh-2023]` 覆盖**共同决定。两者不一致时会分别标注，避免把浏览器通用默认值误当成 ChromeOS 实际值。

## 结论

ChromeOS Settings 的 WebUI 实现和 Views/Ash 系统控件在默认配置下都落在 **36px 控件高度**。可直接作为桌面端统一基线：

| 项目           | 参考值                                                                                   |
| -------------- | ---------------------------------------------------------------------------------------- |
| 输入框、select | 高 36px，圆角 8px，水平 padding 16px                                                     |
| button         | 高 36px，胶囊圆角，padding 8px 16px                                                      |
| 正文           | 13px / 20px（Settings Refresh 2026 下为 14px / 20px）                                    |
| 按钮文字       | 13px / 20px，500 字重                                                                    |
| 菜单面板       | WebUI `cr-action-menu` 圆角 4px；Ash touchable / 原生 select 菜单圆角 12px               |
| 列表 / 菜单项  | 32px（WebUI 列表）或 36px（Ash touchable 菜单）                                          |
| toggle         | ChromeOS：轨道 32 × 16px、滑块 12px；Chromium Refresh 默认：26 × 16px、滑块 8/10/12/14px |
| checkbox       | 16 × 16px，边框 2px，圆角 2px                                                            |
| radio          | 16 × 16px，边框 2px                                                                      |
| slider         | 控件行高 32px，轨道 2px，滑块 10 × 10px                                                  |
| icon button    | 32 × 32px 容器，20px 图标                                                                |

## ChromeOS Settings WebUI

### 下拉选择框

原生 `<select class="md-select">`，尺寸由 `.md-select` 和 `cros_color_overrides.css` 控制：

- 触发器高度 **36px**，`line-height: 36px`，圆角 **8px**。
- `padding-inline-start: 16px`；`padding-inline-end: 26px`（16px 右内距 + 7px 箭头 + 3px 间距）。
- 箭头素材 `arrow_down.svg` 原图 24×12 实心向下三角，按 `--md-arrow-width: 7px` 等比缩放显示为 **7×3.5px**，背景定位 `right 16px center`。
- 无边框，聚焦为 `2px outline`、`outline-offset: -1px`。
- 字体使用 `--cros-body-2-font`：**13px / 20px、400 字重**。
- 选项面板由 Chromium 原生菜单绘制，不由 Settings 页面 CSS 控制。按 Ash touchable menu 配置：菜单项行高 **36px**，最小宽度 **256px**，最大宽度 **352px**，圆角 **12px**。

### 输入框、文本域与搜索框

`cr-input` 在 ChromeOS Refresh 样式下：

- 输入区域高度 **36px**：内容行 16px + 上下 `padding` 各 10px。
- 圆角 **8px**，水平内距 **16px**，垂直内距 **10px**。
- 组件宿主字体设为 body-2 **13px / 20px**，内部 `#input` 显式使用 **12px / 16px**。
- label 是输入框上方的静态块，不是浮动标签：**11px / 16px**，`margin-bottom: 8px`；显示时额外占 **24px**，整体约 **60px**。
- 错误文案 **11px / 16px**，`margin: 4px 10px`。
- 聚焦轮廓为 `2px solid`；suffix 里的 icon button 容器 **24px**、图标 **16px**。

`cr-textarea` 共用 `cr-input` 的刷新样式，但 ChromeOS 的圆角填充覆盖选择器只包含 `cr-input`，没有包含 `cr-textarea`。因此 textarea 在 ChromeOS 下仍按 Chrome Refresh 默认填充框绘制：圆角 `8px 8px 0 0`，底部 `1px` 下划线，内距 10px，字体 **12px / 16px**。

`cr-search-field` 把 `cr-input` 作为 `part="searchInput"` 使用，ChromeOS 覆盖后：

- 输入框高度 **36px**，圆角 **8px**，`padding-inline: 8px 28px`（给清除按钮留位）。
- 字体 **12px / 16px**；内联搜索图标 20px，清除按钮 24px 容器、16px 图标。
- 无独立 label 行。

`cr-toolbar-search-field`：

- 宽布局（Chrome Refresh）：高度 **36px**，圆角 **100px**，左右 `padding: 6px`，图标容器 **28px**、图标 **20px**，输入文字 **12px / 16px、500 字重**；聚焦为 `2px outline`、`outline-offset: 2px`。
- 窄布局收起时 **40 × 44px**，展开后占满宽度，圆角 0。

### 按钮与图标按钮

- `cr-button`：高度 **36px**，圆角 **100px**（胶囊），`padding: 8px 16px`，`line-height: 20px`。
- 宽度随内容自适应、不设固定值；`min-width: 5.14em`（13px 字号约 **67px**）。
- 按钮字体使用 `--cros-button-2-font`：**13px / 20px、500 字重**。
- 带前缀或后缀图标时图标 **20px**，图标与文字间距 **8px**，左右内距为 12px / 16px（图标侧 12，另一侧 16）。
- 聚焦轮廓为 `2px`、`outline-offset: 2px`。
- `cr-icon-button`：Chrome Refresh 下容器 **32 × 32px**，图标 **20px**，圆形 hover / ripple。

### 选择控件

- **Toggle**（`cr-toggle`）：ChromeOS 的 `[cros][chrome-refresh-2023]` 覆盖把轨道改为 **32 × 16px、圆角 50px、无描边**，滑块 **12px**；聚焦轮廓 2px、偏移 2px。注意 Chromium Refresh 自身默认是 **26 × 16px**，滑块 8px（按下 10px、选中 12px、选中并按下 14px）；不要把这组默认值当成 ChromeOS 实际值。
- **Checkbox**（`cr-checkbox`）：**16 × 16px**，边框 2px，圆角 2px，勾选标记 12px；标签间距 20px；悬停 / 点击扩散区域 **32px**；ChromeOS 用 32px 圆形 ripple ring 代替外轮廓（2px）。
- **Radio button**（`cr-radio-button`）：圆盘 **16 × 16px**，边框 2px，选中内圆按 `scale(0.5)` 缩到约 8px；标签间距 20px；扩散 / 焦点区域：Chromium Refresh 为 32px，但 ChromeOS 覆盖为 **40px**；聚焦轮廓 2px，圆盘过渡 200ms。
- **Radio group**：`cr-radio-group` 默认给每个子项 `padding: 12px`；Settings 把 `--cr-radio-group-item-padding` 设为 `0`，行高由 Settings 行体系控制。
- **卡片单选**（`cr-card-radio-button`）：宽 **200px**，圆角 **8px**，外边距 8px，内边距 **24px**，elevation 1；右上角勾选图标距边 12px。
- **Slider**（`cr-slider`）：控件行高 **32px**，`padding: 0 16px`，轨道 **2px**，滑块 **10 × 10px**，ripple 32px；禁用态滑块为 2px 描边、10px 本体。

### Settings 行与封装控件

- Settings 列表行：单行最小高度 **48px**，双行 **64px**；水平 section padding **20px**，垂直 padding **12px**。
- 可交互行（`cr-actionable-row`）的 hover / active 会作用于整行；行内嵌的 `cr-icon-button` 不再叠加自己的 hover / active 背景。
- `cr-link-row`：最小高度 48px，非 embedded 时左右 padding 20px，正文行高约 20px，文字区上下 padding 12px；起始图标 20px，图标与文字间距 16px。
- `cr-expand-button`：文字区上下 padding 12px；右侧 icon button 容器 **36px**、图标 **20px**。
- `settings-toggle-button` / `settings-checkbox` / `settings-slider` / `settings-dropdown-menu` 等封装不另造控件高度，沿用上述行高；Settings checkbox 额外设置上下 4px 外边距，slider 外层上下 margin 8px、最小宽度 200px，标签字号 12px，policy 指示器与控件间距 24px。
- 折叠单选行（`collapse-radio-button`）沿用 48px 最小行高，展开箭头区与 radio 标签间距对齐 20px + 16px。

### 列表、导航与弹出层

- **操作菜单**（`cr-action-menu`）：面板最小宽度 **128px**，圆角 **4px**，阴影 elevation 2；列表容器上下 padding 8px；菜单项最小高度 **32px**，`padding: 8px 24px`，聚焦态使用 `--cr-hover-background-color`。WebUI 操作菜单不是 Ash touchable 菜单的 12px 圆角。
- **可搜索下拉列表**（`cr-searchable-drop-down`）：输入框 36px；下拉最大高度 **270px**，下拉面板上下 padding 8px、底部圆角 4px、最小宽度 128px、阴影 elevation 3；列表项最小高度 **32px**、水平 padding 8px，选中态用 base highlight，按下态用 hover_on_subtle。
- **导航菜单项**（`.cr-nav-menu-item`）：最小高度 **40px**，`font-size: 14px / line-height: 14px、500 字重`，上下 padding 10px、起始 padding 23px，右侧圆角 100px，图标 20px、图标距文字 20px。
- **抽屉**（`cr-drawer`）：宽度 **256px**，头部最小高度 **56px**，起始 padding 24px，标题字号 16px；遮罩 `rgba(0, 0, 0, 0.5)`，进出过渡 200ms ease。
- **Tooltip**（`paper-tooltip`，ChromeOS Jelly）：圆角 **4px**，`padding: 5px 8px`，使用 `annotation_1`（**10px / 10px、500 字重**）。

### 浮层、反馈与页签

- **Dialog**（`cr-dialog`）：宽度 **512px**，圆角 **20px**，阴影 elevation 3，遮罩 `rgba(0, 0, 0, 0.6)`。
  - body 左右 padding 20px；title 区上 padding 20px、水平 padding 20px、下 padding 16px；按钮区四边 padding 16px；footer padding 16px 20px。
  - `cr-dialog` 默认标题字体为 `display_7`（**18px / 24px、500 字重**）；Settings 在 ChromeOS 下覆盖为 `title_1`（**16px / 24px、500 字重**）。
  - 关闭按钮 32px，距顶部 / 右侧 4px。
- **Toast**（`cr-toast`）：最小高度 **52px**，最小宽度 **288px**，最大宽度 **568px**；圆角 **8px**，左右 padding 16px，外边距 24px，阴影 `0 2px 4px rgba(0, 0, 0, 0.28)`，`line-height: 20px`；内嵌按钮最小宽度 52px、padding 8px、左侧间距 32px。
- **Tabs**（`cr-tabs`）：高度 **48px**，字体 **14px / 500 字重**；选中项使用 primary 色；底部指示条 **2px**、顶部 2px 圆角，展开/收起过渡分别 150ms / 180ms。
- **旧式标签页**（`cr-tab-box`）：带 1px 边框的方角页签，padding `4px 9px 4px 10px`，不是新的 `cr-tabs` 样式。

### Settings Refresh 2026 实验层

`html[settings-refresh-2026]` 只调整 Settings 页面排版与卡片：正文 **14px / 20px**，标题 **16px / 24px、500 字重**，辅助文字 **12px / 18px**；卡片圆角 16px，行垂直 padding 16px，行圆角 4px，去掉分隔线；`cr-button` / `cr-input` / `md-select` 等基础控件仍沿用各自 ChromeOS 控件尺寸，不因这层令牌改变 36px 高度。

## Views / Ash 通用公式

Views 表单控件不逐个硬编码高度，而是按以下公式计算：

\[
\text{controlHeight} = \max(\text{lineHeight},\ \text{fontHeight}) + 2 \times 10
\]

默认 ChromeOS 字体配置下：

- 控件文本行高：**16px**
- 字体平台高度：**15px**
- 上下内距：`DISTANCE_CONTROL_VERTICAL_TEXT_PADDING = 10px`

\[
\max(16, 15) + 2 \times 10 = \mathbf{36px}
\]

该公式用于 `CONTEXT_TEXTFIELD`、`CONTEXT_BUTTON`、`CONTEXT_BUTTON_MD`、`CONTEXT_TOOLBAR_BUTTON`。按钮水平 padding 为 16px。

形状令牌：

- textfield / combobox：**8px**
- menu / menu touch：**12px**
- button：按 `height / 2` 的胶囊形
- 普通 Views 菜单项没有固定高度，按 `15px + 6px × 2 = 27px` 计算；Ash touchable 菜单固定 **36px**。

范围说明：Views 的 `TabbedPane`、`TableView`、`TreeView`、`ScrollBar` 等专用控件不套用上述 36px 公式，各有独立布局常量；这份基线只覆盖表单控件、按钮和菜单，不把上述专用控件当作统一 36px 控件。

## 源码

- [`cros_color_overrides.css`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cros_color_overrides.css)：ChromeOS 下 input、textarea、select、toggle、radio、search field、tooltip 等覆盖。
- [`md_select.css`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/md_select.css)：`.md-select` 的基础尺寸、圆角、内距、箭头和聚焦轮廓。
- [`cros_gm3_typography.json5`](https://raw.githubusercontent.com/chromium/chromium/main/ui/chromeos/styles/cros_gm3_typography.json5)：ChromeOS GM3 排版令牌，包括 `body_2`、`button_2`、`display_7`、`title_1`、`annotation_1`。
- [`cr_input_style.css`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_input/cr_input_style.css)、[`cr_input.html`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_input/cr_input.html)：输入框高度、padding、label 和输入文字排版。
- [`cr_textarea.html`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_textarea/cr_textarea.html)、[`cr_search_field.html`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_search_field/cr_search_field.html)、[`cr_toolbar_search_field.html`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_toolbar/cr_toolbar_search_field.html)、[`cr_toolbar.html`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_toolbar/cr_toolbar.html)：文本域、搜索框与工具栏。
- [`cr_button.html`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_button/cr_button.html)、[`cr_icon_button.html`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_icon_button/cr_icon_button.html)、[`cr_shared_vars.css`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_shared_vars.css)、[`cr_shared_style.css`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_shared_style.css)：按钮、图标按钮、列表行、section 高度和字体变量。
- [`cr_toggle.html`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_toggle/cr_toggle.html)、[`cr_checkbox.html`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_checkbox/cr_checkbox.html)、[`cr_radio_button_style.css`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_radio_button/cr_radio_button_style.css)、[`cr_card_radio_button.html`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_radio_button/cr_card_radio_button.html)、[`cr_radio_group.html`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_radio_group/cr_radio_group.html)、[`cr_slider.html`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_slider/cr_slider.html)：toggle、checkbox、radio、slider 尺寸。
- [`cr_actionable_row_style.css`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_actionable_row_style.css)、[`cr_link_row.html`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_link_row/cr_link_row.html)、[`cr_expand_button.html`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_expand_button/cr_expand_button.html)、[`cr_nav_menu_item_style.css`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_nav_menu_item_style.css)、[`cr_drawer.html`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_drawer/cr_drawer.html)：列表行、链接行、展开按钮、导航菜单项和抽屉。
- [`cr_action_menu.html`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_action_menu/cr_action_menu.html)、[`cr_searchable_drop_down.html`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_searchable_drop_down/cr_searchable_drop_down.html)：操作菜单、可搜索下拉列表。
- [`cr_dialog.html`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_dialog/cr_dialog.html)、[`cr_toast.html`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_toast/cr_toast.html)、[`cr_tabs.html`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_tabs/cr_tabs.html)、[`cr_tab_box.html`](https://raw.githubusercontent.com/chromium/chromium/main/ash/webui/common/resources/cr_elements/cr_tab_box/cr_tab_box.html)：Dialog、Toast、Tabs。
- [`settings_vars.css`](https://raw.githubusercontent.com/chromium/chromium/main/chrome/browser/resources/settings/settings_vars.css)、[`settings_shared_lit.css`](https://raw.githubusercontent.com/chromium/chromium/main/chrome/browser/resources/settings/settings_shared_lit.css) 及 `chrome/browser/resources/settings/controls/` 下的 `settings_checkbox.css`、`settings_slider.css`、`settings_toggle_button.css`、`settings_dropdown_menu.css`、`collapse_radio_button.css`、`controlled_button.css`、`controlled_radio_button.css`：Settings 行体系、封装控件与 Refresh 2026 令牌。
- [`layout_provider.cc`](https://raw.githubusercontent.com/chromium/chromium/main/ui/views/layout/layout_provider.cc)、[`chrome_typography_provider.cc`](https://raw.githubusercontent.com/chromium/chromium/main/chrome/browser/ui/views/chrome_typography_provider.cc)：Views 控件高度公式、文本行高和圆角 / 内距常量。
- [`menu_config.h`](https://raw.githubusercontent.com/chromium/chromium/main/ui/views/controls/menu/menu_config.h)、[`menu_config.cc`](https://raw.githubusercontent.com/chromium/chromium/main/ui/views/controls/menu/menu_config.cc)、[`menu_item_view.cc`](https://raw.githubusercontent.com/chromium/chromium/main/ui/views/controls/menu/menu_item_view.cc)：Ash touchable 菜单尺寸、普通菜单项高度与圆角形状令牌。

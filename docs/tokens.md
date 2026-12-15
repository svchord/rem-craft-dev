# 令牌与颜色桥接

[返回架构总览](architecture.md) · [Material 入口](../src/tokens/material/_index.scss) · [颜色测试](../tests/tokens/colors.test.ts)

## 3. 令牌来源

### 3.1 模块与产物

主题锁定 `@material/web@2.5.0`，基准为该包 `tokens/versions/latest/sass` 下的 34.0.21 版设计令牌。颜色由本地调色板和语义映射维护。其余设计模块直接引用包内 Sass。组件尺寸另查对应的 `md-comp-*`。

| 来源                                               | 声明      | 用途                           |
| -------------------------------------------------- | --------- | ------------------------------ |
| [静态调色板](../src/tokens/material/_palette.scss) | 239       | 动态色族与静态标注色的原始色阶 |
| `md-ref-typeface`                                  | 5         | 字体引用                       |
| [颜色映射](../src/tokens/material/_sys-color.scss) | 48 × 2    | 浅色和深色共用角色名           |
| shape、elevation、motion                           | 24、6、45 | 形状、高度、动效               |
| state、focus indicator                             | 5、3      | 状态层透明度和焦点环           |
| typescale、typescale-emphasized                    | 210、210  | 常规与强调排版                 |

合计 843 条声明、795 个不同名字。明暗模式各声明一遍颜色角色。升级依赖时先比对 [模块测试](../tests/tokens/modules.test.ts) 和 [声明测试](../tests/tokens/declarations.test.ts)，再检查平台尺寸。

### 3.2 颜色与排版

默认种子色为 `#0b57d0`。静态调色板先由 MCU 0.4.0 的 `SchemeContent` 生成动态色族，再用 GM3 各角色的目标颜色校正相应色阶。表面与文字主要用 neutral，轮廓与变体主要用 neutral-variant。角色冲突时使用独立色阶，保持角色到原始色值的引用可追踪。

排版由 display、headline、title、body、label 各三个尺寸组成。两套排版各有 15 组、每组 14 条。复合排版值、字号、行高和粗细均保留原模块定义，工具类按需引用。

## 4. 命名与生成

### 4.1 前缀

`--md-ref-*` 是原始值，色族和色阶直接连接，如 `--md-ref-palette-primary40`。语义层采用 `--rc-<族>-<名称>`，如 `--rc-color-primary`。组件通过工具类引用语义层。插件共享变量采用 `--ts-*`，宿主消费 `--b3-*`。

### 4.2 Sass 输出

普通模块通过 `meta.module-variables()` 枚举，跳过已弃用的 surface tint、旧标签大小写与 prominent 字重。弃用项有 6 处、5 个不同名称，具体名单由 Sass 入口和测试核对。颜色遍历本地 light、dark 两张表，输出 `var(--md-ref-palette-…)`。浅色落在 `:root`，深色覆盖落在 `:root[data-theme-mode='dark']`。不能用嵌套的两个根节点。

### 4.3 主题变量

当前共有 592 个不同的 `--rc-*` 名称。令牌层不设置全局控件尺寸系列。间距由 [扩展表](../src/tokens/_extend.scss) 提供 xs、sm、md、lg、xl，依次为 4、8、12、16、24px。布局和浮层的共享时间变量也在此定义。

### 4.4 派生色与阴影

[derived.scss](../src/tokens/derived.scss) 提供 success、warning、info，每组含前景、背景、容器及容器前景，亮暗各 12 条。静态标注色有 18 个不同名字，PDF 与图表共享部分色阶。它们使用固定色族，不跟随用户种子色。六级阴影配方独立于 elevation 的长度值。

## 5. 桥接宿主颜色

### 5.1 基准

内置 daylight 与 midnight 在 `/appearance/themes/<名称>/theme.css` 定义同名变量。颜色集合取直接色值、颜色引用和颜色关键字，排除字体、阴影、尺寸、过渡、URL 与未组合的颜色通道。基准见 [颜色槽位清单](../tests/fixtures/siyuan-color-slots.txt)。

### 5.2 映射

[bridge.scss](../src/tokens/bridge.scss) 覆盖 147 个颜色槽位中的 137 个。思维导图的 6 个 `initial` 与行内格式的 4 个 `inherit` 保留宿主语义。额外的 `--b3-body-background-gradient` 单独计数。桥接只在 `:root` 转发主题变量，带透明度的槽位用 `color-mix()`。

宿主升级后，分别提取两个内置主题的颜色名并比较集合，再检查新增和删除的语义。更新快照时同步检查关键字排除表和映射目标。[桥接测试](../tests/bridge.test.ts) 按名称比对，等量的增删也能被识别。

## 6. 动态种子色

插件根据种子色生成 primary、secondary、tertiary、neutral、neutral-variant、error 六族色阶。由插件的 m3 扩展提供，参数见主题 JSON。角色表继续由主题维护。静态值带有 GM3 校正，使用默认种子时应撤销动态覆盖，才能准确恢复默认外观。

插件通过 `style#theme-settings-vars` 的 `:root:root` 规则写入非默认覆盖。样式内容变化才触发 `theme-settings:vars-changed`，供需要重新读取计算颜色的滑块等使用。切换明暗只改变宿主属性。改动任一角色引用后，在两个项目相邻的工作区运行插件 Schema 测试，检查所有引用的动态色阶均能生成。

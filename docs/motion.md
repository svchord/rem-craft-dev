# 布局与动效

[返回架构总览](architecture.md) · [侧窗样式](../src/components/dock.scss) · [页签样式](../src/components/tab-bar.scss)

## 侧窗合并与顶栏融合

`sideMerge` 决定侧窗是否和中心区组成一个外轮廓。M3 下开启该选项时，插件在两种顶栏布局中都运行 `layout-corners`。顶栏融合只决定顶部让位、内容页裁切和页签几何。下表描述没有贴靠侧窗时的外角。

| 场景         | 中心区 `.layout__center`   | 内容页 `.layout-tab-container`     | 纵向接缝               |
| ------------ | -------------------------- | ---------------------------------- | ---------------------- |
| 顶栏融合关闭 | 外角 12px，顶角落在页签栏  | 保持平直，避免切入独立页签行       | 2px 实色到顶           |
| 顶栏融合开启 | 保留外角，顶行为透明标题行 | 按 `data-theme-corners` 对外角裁切 | 2px，顶部让出标题行    |
| 侧窗合并关闭 | 退出合并覆盖               | 卸载标记                           | 恢复宿主分隔条及伪元素 |

固定侧窗展开时，侧窗外侧保留圆角，贴靠的中心区和内容页清除对应侧圆角。浮动侧窗不占用中心区的角。左右侧窗独立判断。侧窗关闭时，中心区按宿主的目标状态立即恢复内角，仍在收窄的侧窗保留外角至动画结束。

分屏嵌套方向会改变 DOM 层级。插件根据窗格顶边、容器左右边和底边与中心区边界的重合关系标记 tl、tr、bl、br。尺寸变化复用已发现的窗格，结构变化才重查。编辑器内容区的普通修改不应触发重新测量。

## 时间与曲线

[主题动效变量](../src/tokens/_motion.scss) 和配套插件的 `src/features/motion.ts` 按 [2025 年 ExpressiveMotionTokens](https://github.com/androidx/androidx/blob/ec985eed3cba8444e5aaa52a748333397a1298f3/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ExpressiveMotionTokens.kt) 生成六档官方弹簧，另加一档自定义的 `layout-spatial`。每档用 64 个等长区间采样，起点为 0，终点为 1。阻尼比和刚度来自 Compose，采样时长由项目选定。CSS 与 WAAPI 共用 `--ts-motion-<档位>-duration` 和 `-easing`，过渡简写可用 `--ts-motion-<档位>`。插件的低特异性默认值可由主题覆盖。两仓并排时，插件测试会逐点比对编译后的主题 CSS。

采样窗口结束时弹簧通常还没走到 1（临界阻尼 450ms 只到 0.9985），所以每档先取窗口末端的真实值，再把整条曲线按它归一化，让末点连续为 1；不能把末点硬补成 1，否则最后 1/64 段速度突增数倍，收尾会有可见的小跳。

`layout-spatial` 是自定义档，不是 M3 发布的命名令牌：刚度和时间窗沿用 `default-spatial`（k380 / 450ms），阻尼从 ζ0.8 提到 ζ1.0。官方 spatial 档都会过冲，而 [How it works](https://m3.material.io/styles/motion/overview/how-it-works) 明确说 damping 为 1 时完全去掉回弹，也允许自建 motion scheme；effects 档虽然 ζ=1，但 [MotionScheme](https://github.com/androidx/androidx/blob/ec985eed3cba8444e5aaa52a748333397a1298f3/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/MotionScheme.kt) 把它的语义定为不改变 shape/bounds 的属性（颜色、透明度），不能借给宽度和边距。布局几何在 flex 文档流里，过冲会越过终值把中心区压窄、让刚好铺满的内容多折一行，闪出纵向滚动条，所以单独走这档；浮动侧窗的位移、页签指示条等不触发布局重排的视觉运动仍用官方 `default-spatial`。

| 交互                           | 几何                                  | 颜色或透明度                                        |
| ------------------------------ | ------------------------------------- | --------------------------------------------------- |
| 固定侧窗、接缝、内角和页签让位 | LayoutSpatial 450ms（自定义，零过冲） | 固定侧窗开合不淡化                                  |
| 浮动侧窗和移动抽屉             | 打开 DefaultSpatial，关闭 FastEffects | 浮动侧窗独立使用 FastEffects                        |
| 菜单、浮层、颜色面板           | 双向 FastSpatial 420ms                | 双向 FastEffects 149ms                              |
| 普通页签和数据库指示条         | DefaultSpatial                        | 选中 DefaultEffects 190ms，取消 FastEffects         |
| 集市详情、预览和阅读胶囊       | DefaultSpatial                        | 详情和预览用 DefaultEffects，列表淡出用 FastEffects |
| 开关与连接按钮                 | FastSpatial，开关按下时直接到位       | FastEffects                                         |
| Chip 勾选图标                  | 展开 FastSpatial，收起 DefaultEffects | 淡入 SlowEffects 326ms，淡出 FastEffects            |

文档页签宽度使用无过冲的 DefaultEffects 展开、FastEffects 收起。关闭时长以思源 200ms 移除期限的剩余时间为上限。滑块跟手，涟漪用独立的 225ms 半径扩张和匀速圆心移动。减少动态时涟漪保留静态按下状态。

插件统一解析秒、毫秒和零时长。零时长直接完成，缺失或非法值才使用兜底。减少动态时主题将各档 `-duration`（含自定义的 `layout-spatial`）归零，开关、Chip、连接按钮、输入框描边和移动阅读胶囊的过渡随之为零时长，滑块直接到位；插件 `motionTiming` 同步归零并跳过补间与退场克隆，移动抽屉立即关闭，涟漪保留静态按下状态。菜单反转时先记下当帧的缩放、透明度与锚点，再测量未缩放的布局盒。退场等待自身淡出结束，忽略子元素冒泡和缩放动画的结束事件。超时、重开及卸载也必须能清理旧节点。

弹簧参数以 [AGENTS.md](../AGENTS.md) 的 Expressive 表为准。CSS 使用采样的 `linear()`。数据库切换时宿主会替换视图头部，插件用临时 WAAPI 指示条衔接，在当前数据库内查找替换节点。几何共用 `--ts-tab-indicator-height`、`-inset`、`-min-width`，依次为 3、16、24px。其他主题缺少变量时使用插件默认值。切换结束、取消或超时都要恢复原有指示条。

## 停靠栏过渡

插件实现拆在 `src/features/dock/`。入口负责挂载标记和样式，`host.ts` 绑定和还原宿主实例，`geometry.ts` 负责位置与尺寸，`transition.ts` 负责动画与清理。宿主决定显隐及固定状态，插件只在状态变化时补间，主题提供静态外观和布局时序。

- 收起时宿主提前写入 `fn__none`，插件临时保留面板并通过 `data-ts-dock-freeze` 和 `--ts-dock-panel-size` 冻结尺寸。宿主可能整条重写内联 style，冻结规则放在样式表中。
- 面板被裁掉的部分设渐隐，宽度限制在 0 到 24px。动画期间只在上下各铺一个半径高的色带。侧窗窄于圆角半径时，向接缝方向扩展裁剪盒，避免外弧变小。
- 分隔条保留在布局中，2px 占位随侧窗归零。宿主延迟显隐时也要避免额外跳动。Windows 上只在动画期间给相关侧窗和被裁切的内容页加合成提示，减少残影。
- 固定和浮动的定位基准不同，切换前后都要量取矩形。中心区按实际边距补间，让 flex 重分配宽度。浮动转固定时临时层级与浮动态 z-10 对齐，避免中途被编辑区面包屑、分隔条和工具条盖住；动画结束恢复命中规则与层级，不能让透明面板挡住编辑器。
- 分屏或窗口变窄时宿主会把一侧侧窗自动转成浮动（恢复空间时再切回固定），它和手动切换固定/浮动共用同一条补间路径。左右侧窗同帧变化时中间区同时补间左右边距；中途再次切换时从当前画面续上，不先跳回基准位置。切换期间插件在侧窗上标记 `layout__dock--pinning`，主题据此隐藏固定侧窗开合动画的上下垫色，避免自动浮动时和另一侧开合动画叠加露出色带。
- 顶栏融合时给拖动区留出空间。起点在宿主调用前取，目标根据拖动区左缘、布局左缘、侧窗与接缝宽度计算。独立页签行无需这段让位。
- `cancel()` 不触发 `onfinish`。动画结束、连点打断、宿主实例替换和插件卸载必须走同一套还原路径，包括过渡锁、临时属性、面板占位和内联值。

## 验证

覆盖单栏、上下、左右和四分屏，分别切换左右侧窗、浮动、侧窗合并和顶栏融合。另测同页两个数据库、连续切换、零时长和卸载。检查编辑区没有残留遮罩，内部接缝没有多余圆角，隐藏面板不拦截点击。

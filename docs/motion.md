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

## 加载指示器

思源用同一个 `--b3-loading-duration` 控制圆环和不定进度条。[M3 默认值](../src/bridge/controls/_feedback.scss)取 Material Web 圆环的匀速旋转周期 `calc(1333ms * 360 / 306)`，约 1.568 秒。[控件映射](../src/bridge/controls/_feedback.scss)在不定进度条上改用 2 秒。两者沿用思源的循环关键帧。圆环粗细默认取进度组件令牌的 4px，小号圆环为 2px。

## 时间与曲线

[主题动效变量](../src/tokens/m3/_motion.scss) 和配套插件的 `src/features/motion.ts` 按 [2025 年 ExpressiveMotionTokens](https://github.com/androidx/androidx/blob/ec985eed3cba8444e5aaa52a748333397a1298f3/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ExpressiveMotionTokens.kt) 生成六档官方弹簧，另加一档自定义的 `layout-spatial`。每档用 64 个等长区间采样，起点为 0，终点为 1。阻尼比和刚度来自 Compose，采样时长由项目选定。CSS 与 WAAPI 共用 `--ts-motion-<档位>-duration` 和 `-easing`，过渡简写可用 `--ts-motion-<档位>`。插件的低特异性默认值可由主题覆盖。两仓并排时，插件测试会逐点比对编译后的主题 CSS。

采样窗口结束时弹簧通常还没走到 1（临界阻尼 450ms 只到 0.9985），所以每档先取窗口末端的真实值，再把整条曲线按它归一化，让末点连续为 1；不能把末点硬补成 1，否则最后 1/64 段速度突增数倍，收尾会有可见的小跳。

`layout-spatial` 是自定义档，不是 M3 发布的命名令牌：刚度和时间窗沿用 `default-spatial`（k380 / 450ms），阻尼从 ζ0.8 提到 ζ1.0。官方 spatial 档都会过冲，而 [How it works](https://m3.material.io/styles/motion/overview/how-it-works) 明确说 damping 为 1 时完全去掉回弹，也允许自建 motion scheme；effects 档虽然 ζ=1，但 [MotionScheme](https://github.com/androidx/androidx/blob/ec985eed3cba8444e5aaa52a748333397a1298f3/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/MotionScheme.kt) 把它的语义定为不改变 shape/bounds 的属性（颜色、透明度），不能借给宽度和边距。布局几何在 flex 文档流里，过冲会越过终值把中心区压窄、让刚好铺满的内容多折一行，闪出纵向滚动条，所以单独走这档；浮动侧窗的位移、页签指示条等不触发布局重排的视觉运动仍用官方 `default-spatial`。

| 交互                           | 几何                                                            | 颜色或透明度                                        |
| ------------------------------ | --------------------------------------------------------------- | --------------------------------------------------- |
| 固定侧窗、接缝、内角和整栏让位 | LayoutSpatial 450ms（自定义，零过冲）                           | 固定侧窗开合不淡化                                  |
| Chrome 文档页签开合            | Chromium EASE_OUT 200ms                                         | 图标和关闭按钮随槽位进度分段显隐                    |
| 浮动侧窗和移动抽屉             | 打开 DefaultSpatial，关闭 FastEffects                           | 浮动侧窗独立使用 FastEffects                        |
| 菜单、浮层、颜色面板           | 双向 FastSpatial 420ms                                          | 双向 FastEffects 149ms                              |
| 普通页签和数据库指示条         | DefaultSpatial                                                  | 选中 DefaultEffects 190ms，取消 FastEffects         |
| 集市详情、预览和阅读胶囊       | DefaultSpatial                                                  | 详情和预览用 DefaultEffects，列表淡出用 FastEffects |
| 开关与连接按钮                 | 开关按下/松开的尺寸与位移均用 FastSpatial；连接按钮 FastSpatial | FastEffects                                         |
| Chip 勾选图标                  | 展开 FastSpatial，收起 DefaultEffects                           | 淡入 SlowEffects 326ms，淡出 FastEffects            |

Chip 容器的内距保持不变，勾选图标按对应尺寸抵消左侧内距差和空白间隔。图标的宽度与右边距一起变化，避免文字在切换首帧向反方向跳动。

滑块跟手。涟漪半径按 FastOutSlowIn 扩张，圆心匀速移动，两者均为 225ms。透明度在 75ms 内淡入，提前松手会立刻达到目标透明度，等半径扩张完成再用 150ms 淡出。集市安装进度在 10% 至 95% 之间每秒移动一个波长，振幅进入和退出各用 500ms。减少动态时保留静态按压反馈与进度波形。

插件统一解析秒、毫秒和零时长。零时长直接完成，缺失或非法值才使用兜底。减少动态时主题将各档 `-duration`（含自定义的 `layout-spatial`）归零。插件 `motionTiming` 同步归零并跳过补间与退场克隆，移动抽屉立即关闭。

菜单、子菜单、类菜单浮层和取色面板反向时先记下缩放、透明度与锚点，再测量未缩放的布局盒。使用内置 FastSpatial 时，缩放会接续当前速度。退场等待自身淡出结束，忽略子元素冒泡和缩放动画的结束事件。超时、重开及卸载也必须清理旧节点。

弹簧参数以 [AGENTS.md](../AGENTS.md) 的 Expressive 表为准。CSS 使用采样的 `linear()`。数据库切换时宿主会替换视图头部，插件按数据库实例各自维护临时 WAAPI 指示条，在当前数据库内查找替换节点。几何共用 `--ts-tab-indicator-height`、`-inset`、`-min-width`，依次为 3、16、24px。其他主题缺少变量时使用插件默认值。切换结束、取消或超时都要恢复原有指示条。

指示条与集市预览中途改目标时，先复制当前帧再取消旧动画。使用内置 DefaultSpatial 时，从所在采样区间的斜率估计初速度，按剩余位移重新采样。指示条的位置与宽度可分别继承速度。预览的缩放和裁剪共用进度，底色从当前颜色单调过渡。主题覆盖时长或曲线时，直接沿用主题时序。

## Chrome 文档页签开合

启用 Chrome 页签样式和「页签开合动画优化」时，插件 `src/features/tab-bar/tab-anim.ts` 按 Chromium 的**页签槽位**动画处理单个文档页签的宽度和间距。该曲线起步快、末端减速且无过冲。不要用 M3 弹簧或页签标题的缓动替换它。侧窗推动整个页签栏让位时使用 `layout-spatial`，普通页签与数据库选中指示条使用 `default-spatial`。

以 Chromium 140.0.7339.80 为基准，[TabContainerImpl::AnimateViewTo](https://github.com/chromium/chromium/blob/140.0.7339.80/chrome/browser/ui/views/tabs/tab_container_impl.cc#L1193-L1200) 为槽位设置 200ms，[BoundsAnimator](https://github.com/chromium/chromium/blob/140.0.7339.80/ui/views/animation/bounds_animator.h#L205-L207) 默认采用 [Tween::EASE_OUT](https://github.com/chromium/chromium/blob/140.0.7339.80/ui/gfx/animation/tween.cc#L65-L66)。其进度为 `1 - (1 - t)²`，等价于控制点为 `(1/3, 2/3)`、`(2/3, 1)` 的三次贝塞尔曲线。时间过半时已完成 75% 的位移。

- 展开从首个可绘制帧起播放完整的 200ms。思源关闭时会在 200ms 后移除节点，因此仅收起需要扣除等待首帧的时间。
- 展开时以实测槽位宽度为 `max-width` 的终点，保留 flex 收缩能力。顶栏临时增加按钮时，页签可以随可用空间收窄。收起时直接从当前宽度减到零，同时消除间距。
- 展开中提前关闭时，从当帧的宽度、间距和两侧透明度继续，不再为已关闭的页签创建编辑器。
- 启用「减少动态」时直接完成开合，编辑器无需等待。插件回归测试 `tests/features/tab-anim.test.ts` 检查主题改写时序、快速关闭和减少动态这三种情况。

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

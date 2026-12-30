# [3.1.0](https://github.com/svchord/rem-craft-dev/compare/v3.0.1...v3.1.0) (2026-11-04)


### Bug Fixes

* **dev:** pluginTarget 改为读磁盘 index.css，与主题对称 ([d5e831d](https://github.com/svchord/rem-craft-dev/commit/d5e831d4d4e332ec242d227d761cc721c9f59d4c))
* **devtools:** 修正 setPetalEnabled 的请求字段，去掉无效的 frontend ([2ff69db](https://github.com/svchord/rem-craft-dev/commit/2ff69dbecbe1f762a605631eb8cf6de926842e6a))
* **devtools:** 插件 JS 变更走 kernel 重载，主题侧不受影响 ([bee5d79](https://github.com/svchord/rem-craft-dev/commit/bee5d7996f691b68f3451c844d3ebf8d03224340))
* **dev:** 修复 open:theme 人工复审入口的截图挂起 ([52f8796](https://github.com/svchord/rem-craft-dev/commit/52f8796ab3fef73742add96ea8dd1355dcf051d3))
* **dev:** 重命名 audit 脚本并修正挂载与选择器解析 ([1fa8b14](https://github.com/svchord/rem-craft-dev/commit/1fa8b14b0b75ffe7e8f39b17a6305cb052620516))
* **styles:** 修复桥接色双重包装，补齐移动端 frontends ([ed7c93b](https://github.com/svchord/rem-craft-dev/commit/ed7c93b39e8acf818c497624167c422cca399d19))


### Features

* **audit:** 加 measure audit，一次会话跑完计划里的全部测量 ([6ff4967](https://github.com/svchord/rem-craft-dev/commit/6ff49675196a92a01aa978cb253021bf27abfdf5))
* **devtools:** 统一 CLI、可扩展类型注册表、与构建工具解耦 ([390ec15](https://github.com/svchord/rem-craft-dev/commit/390ec1530010eb06956e10548bb2c13e9b620487))
* **dev:** 审计改为真实页面测量并支持交互驱动 ([6b07975](https://github.com/svchord/rem-craft-dev/commit/6b07975b5b88e750db982675d33385c183a1eee6))
* **dev:** 审计能力泛化到插件，收敛到 targets 适配器 ([a6fcfd4](https://github.com/svchord/rem-craft-dev/commit/a6fcfd4cb866761eafff695a65e4498f41a702bd))
* **dev:** 拆分 CDP 工具为 session/probes 模块并增强 audit ([ec71cae](https://github.com/svchord/rem-craft-dev/commit/ec71cae739cc8277371e70cfe7a9c3f542da6078))
* **dev:** 重写为「改样式→热更新→自动审计渲染」闭环 ([389af57](https://github.com/svchord/rem-craft-dev/commit/389af57f0298e463659a9f528a0c3d70ef6af52f)), closes [#themeStyle](https://github.com/svchord/rem-craft-dev/issues/themeStyle)
* **plugin:** 删掉 enabled 参数，加产物校验与打包（收尾插件） ([209f79b](https://github.com/svchord/rem-craft-dev/commit/209f79b9b50254d1506c1dc1e5a26e611b72eb4b))
* **plugin:** 把清单搬运与 public 监听收进包，支持 target 入参 ([26c085c](https://github.com/svchord/rem-craft-dev/commit/26c085cf673d690e4e435eef13aef1ccbd7ff58c))
* **plugin:** 构建配置改由插件按类型注入，项目只传入参 ([f10f2ec](https://github.com/svchord/rem-craft-dev/commit/f10f2ecf5f064e14f28080bb77a9b01e56bb93fb))
* **plugin:** 统一 entry 入参，构建配置按类型注入且补缺不覆盖 ([747e182](https://github.com/svchord/rem-craft-dev/commit/747e182669d70b0b135fb7313974cb5a7754891c))

## [3.3.1](https://github.com/svchord/rem-craft-dev/compare/v3.3.0...v3.3.1) (2026-12-30)


### Bug Fixes

* **bridge:** 补齐思源宿主变量映射并按功能重组 bridge ([9617e16](https://github.com/svchord/rem-craft-dev/commit/9617e16a91c31dcf0def1f8fade05da3f0dff577))

## [3.3.0](https://github.com/svchord/rem-craft-dev/compare/v3.2.0...v3.3.0) (2026-12-28)


### Features

* **bazaar:** 优化集市卡片列表与详情页样式 ([a4e019e](https://github.com/svchord/rem-craft-dev/commit/a4e019e5f5d7e1d17f46b5f59a11d48dbf6cd5f5))
* **toolbar:** 增加仅 Windows 可用的顶栏思源图标开关 ([8a9a9cb](https://github.com/svchord/rem-craft-dev/commit/8a9a9cb76809bf44b91b76446da278817f176925))
* **toolbar:** 统一顶栏思源图标与停靠栏图标尺寸 ([9dc0fae](https://github.com/svchord/rem-craft-dev/commit/9dc0faed3ef13fa0d673c10ae72b44a3326b0bdf))
* 同步 M3 select 与字体菜单样式 ([45e99d9](https://github.com/svchord/rem-craft-dev/commit/45e99d9deb91a0c8b7b50cfc694948b5267d4e52))
* 同步 M3 配色风格设置与组件交互过渡 ([48859fa](https://github.com/svchord/rem-craft-dev/commit/48859fae12374d23bc576537218d040e68c9c1aa))
* 由插件视觉节点接管 M3 开关 ([634ffa8](https://github.com/svchord/rem-craft-dev/commit/634ffa8392ca1fd2ed544a1239cfba4eefc53157))


### Bug Fixes

* **bazaar:** 对齐关键词展开按钮与其他 chip ([dc083c6](https://github.com/svchord/rem-craft-dev/commit/dc083c613d57b842503f4dd9f445df1bb5546557))
* **button:** 移除按钮悬停阴影 ([69766ba](https://github.com/svchord/rem-craft-dev/commit/69766ba2def7f0ecf2b4fdbfe9cb93653709d613))
* **settings:** 桌面上隐藏移动端范围下拉框 ([2488c68](https://github.com/svchord/rem-craft-dev/commit/2488c68b27823d3fe31638eefecdaa022381689f))
* **toolbar:** 让顶栏思源图标区可拖拽窗口 ([cff1fe1](https://github.com/svchord/rem-craft-dev/commit/cff1fe1b31b207c4ffbbb1847a3ea752aee877f4))
* 对齐思源 3.9.1 新增宿主变量 ([254c7b5](https://github.com/svchord/rem-craft-dev/commit/254c7b5476cce2e10560a0ef31a1e66963abee15))
* 对齐普通菜单分割线缩进与间距 ([5e2a7c8](https://github.com/svchord/rem-craft-dev/commit/5e2a7c8d3be9fe2b3c8731f2fe9c974a2cc3d3f0))
* 对齐桌面端控件尺寸与菜单面板样式 ([637dad4](https://github.com/svchord/rem-craft-dev/commit/637dad4ea3956b34909cd943dbb508d112a87be0))
* 对齐菜单图标阴影与按钮图标槽 ([4d2fe94](https://github.com/svchord/rem-craft-dev/commit/4d2fe946e0a1e80b4078762db85001ae0cbba5f1))
* 对齐页签按钮条与设置弹窗尺寸 ([ca279e1](https://github.com/svchord/rem-craft-dev/commit/ca279e1aed9834921541f89dcb7b55ff1dbbc1cc))
* 新增分组菜单独立阴影 token 并同步文档 ([5f4d79c](https://github.com/svchord/rem-craft-dev/commit/5f4d79ccca9fa548cefb6fb2731c78800c9aa127))
* 统一桌面端 filled 输入框与开关动效 ([acd6aed](https://github.com/svchord/rem-craft-dev/commit/acd6aed242b756ed4acf436185f4d4c5af7e61b2))
* 适配思源 3.9.1 开关并调整桌面控件样式 ([7385b5c](https://github.com/svchord/rem-craft-dev/commit/7385b5c1d633c0b7846c4768c13a6f3c318a81dc))

## [3.2.0](https://github.com/svchord/rem-craft-dev/compare/v3.1.0...v3.2.0) (2026-12-21)


### Features

* **bazaar:** 新增集市详情页布局与预览缩放支持 ([ea25a21](https://github.com/svchord/rem-craft-dev/commit/ea25a215dede3e6b14a31f9ba59057b674bcae34))
* **chip:** 对齐 M3 chip 并支持选中勾与弹性展开 ([7fdd63c](https://github.com/svchord/rem-craft-dev/commit/7fdd63ca13a371af82ac256e704ca42ebb7778d6))
* **chip:** 桌面图标侧不降档，移动端逐项对齐 FilterChipSample ([0843584](https://github.com/svchord/rem-craft-dev/commit/08435849f1590ad6773b4d498b0f7eb583e6c3ee))
* **color:** 新增 Google 官方蓝预设与六种 M3 配色风格 ([9baef72](https://github.com/svchord/rem-craft-dev/commit/9baef722b4a79a44adc5d5fe57b1e5bce05a9709))
* **devkit:** measure 复用页面时先跟磁盘对齐 CSS，不再每次新开浏览器 ([b236379](https://github.com/svchord/rem-craft-dev/commit/b236379eab3cfcbb61f90178ce710c3980a9c7c7))
* **devkit:** 主题热更新可作用到本体（内核广播），并删掉 syncCopy ([0d75dfe](https://github.com/svchord/rem-craft-dev/commit/0d75dfe42c3a960910b01357f7d4b93cdccaac06))
* **devkit:** 加 auditBrowser 开关，默认关闭常驻测量页；--attach 连不上报错给 agent ([2dcaa6a](https://github.com/svchord/rem-craft-dev/commit/2dcaa6aa3e6debfb71f20d3e927d6b366ed8f81f))
* **dialog:** 弹窗改由插件 id 定位，新增 OIDC 归类 ([18f61c9](https://github.com/svchord/rem-craft-dev/commit/18f61c986c7c863dd2f6abf19adb8738caa3ed87))
* **dialog:** 文档图标与日期选择器浮层圆角对齐菜单 ([601e153](https://github.com/svchord/rem-craft-dev/commit/601e153f188636a2a6a99dc1ef22c90a7cad29d7))
* **dialog:** 文档图标与日期选择器浮层底色对标菜单 ([f9fcb95](https://github.com/svchord/rem-craft-dev/commit/f9fcb9558fa324ff0861b6a7bd51f38d52f4f456))
* dock 与菜单项接入水波纹 ([75674f5](https://github.com/svchord/rem-craft-dev/commit/75674f51938d3b344537e298286109a674520f62))
* **dock:** 中心区圆角跟着停靠栏动画补间，关侧窗不再硬跳 ([9924654](https://github.com/svchord/rem-craft-dev/commit/9924654bb23d4c2a314f13b66403083c65247a48))
* **dock:** 停靠栏过渡时序改用 M3 short4 / emphasized ([f5af01f](https://github.com/svchord/rem-craft-dev/commit/f5af01fd3b9323a48c2a66e05ce275ea6010d35c))
* **dock:** 固定/浮动过渡的 M3 外观 ([206b440](https://github.com/svchord/rem-craft-dev/commit/206b4408fa712eea474538278871497d3bcfc77d))
* **field:** 聚焦描边补 Expressive 弹簧过冲 ([4ce2075](https://github.com/svchord/rem-craft-dev/commit/4ce2075c55739d0db0914c765c2f557bcaddec1a))
* **menu:** 菜单底色改挂 surface-container-low ([2601619](https://github.com/svchord/rem-craft-dev/commit/2601619bb54eeb8653ee05af75f5b26e87aafca7))
* **menu:** 菜单进场改用 M3 Expressive 弹簧曲线 ([91a30ab](https://github.com/svchord/rem-craft-dev/commit/91a30abd369d5dc6a4ac274af94b9c29dcef582e))
* **menu:** 菜单进场补 M3 缩放淡入动画 ([0e0e0c3](https://github.com/svchord/rem-craft-dev/commit/0e0e0c32b53e5f7f872eb26587ecdf651e453634))
* **menu:** 进/退场动画改由插件打类触发，补退场关键帧 ([0911127](https://github.com/svchord/rem-craft-dev/commit/0911127d710947598bcb225f56c8db18671d1b37))
* **motion:** 统一六档 Expressive 弹簧令牌并校准组件动效 ([51bbe56](https://github.com/svchord/rem-craft-dev/commit/51bbe5660c3ed67b1b3b334c8f693eb111562d79))
* **settings:** 集市与资源页按 M3 列表卡重排 ([16eea86](https://github.com/svchord/rem-craft-dev/commit/16eea8660e9f2072a908ad780a18d322b6d471bb))
* **setting:** 全局底色在暗色下禁用并固定为面板底色 ([da0901b](https://github.com/svchord/rem-craft-dev/commit/da0901bdf91b28003a6203284524dfd6c1df3eb2))
* **slider:** 动态滚动条改为双胶囊布局，补齐水波纹与图标尺寸 ([3f1b234](https://github.com/svchord/rem-craft-dev/commit/3f1b234c8de71f8e51720dd99012f41947dfbb87))
* **slider:** 动态滚动条整组支持自动隐藏 ([8adbd33](https://github.com/svchord/rem-craft-dev/commit/8adbd330eddc1489791bf63fb5578e4aa277e7b7))
* **slider:** 按 M3 浮动工具栏重做移动端动态滚动条 ([aa61737](https://github.com/svchord/rem-craft-dev/commit/aa617377a7ce0bc76b6d7d7d65f9a7c049ce52b0))
* **tab-bar:** 页签栏几何移交插件，主题只保留经典样式 ([cce484c](https://github.com/svchord/rem-craft-dev/commit/cce484c8141a44247f1ceeef69e964b369f17e80))
* **tab-bar:** 页签样式统一到 M3 primary tabs ([5fc0f99](https://github.com/svchord/rem-craft-dev/commit/5fc0f9936031ea14579bc95427a631eaec5708f7))
* **tabbar:** 页签几何对齐 Chrome，开合动画交给 tab-anim ([f6c8c2e](https://github.com/svchord/rem-craft-dev/commit/f6c8c2ecb231a4be501243583616375731a33f2d))
* **theme:** 增加 shared field mixin 与 input 样式 ([2967483](https://github.com/svchord/rem-craft-dev/commit/29674830c4df81984f5ef75aed0377719b960cbd))
* **theme:** 增加种子色选项 ([1c7e7f0](https://github.com/svchord/rem-craft-dev/commit/1c7e7f0260af266415bd53c7ad10bf10a112b9d8))
* **theme:** 复刻按钮、开关、进度、下拉基础组件 ([165cd22](https://github.com/svchord/rem-craft-dev/commit/165cd22d71d93634b8496fbf9261ff325db273f2))
* **theme:** 复刻菜单、对话框、停靠栏基础组件样式 ([098514a](https://github.com/svchord/rem-craft-dev/commit/098514afa9d7f37a8da54cbfa7d0036d2205f35a))
* **theme:** 弹窗内 layout-tab-bar 按 M3 primary tabs 统一 ([8dd4fa1](https://github.com/svchord/rem-craft-dev/commit/8dd4fa1f7bb47e7d0ab0e723e5f367b586cbfbcb))
* **theme:** 按 GM3 语义角色重建默认调色板 ([9d54327](https://github.com/svchord/rem-craft-dev/commit/9d5432786f4b5d23c42b5f2946ff836556fdbfae))
* **theme:** 按 Google Account 设置页样式重做设置弹窗 ([7beb996](https://github.com/svchord/rem-craft-dev/commit/7beb9968aa082d63efa7d2560818e760135dec96))
* **theme:** 按 M3 统一滚动条按钮并调整顶栏间距 ([7a6b8dc](https://github.com/svchord/rem-craft-dev/commit/7a6b8dc09c10fbff6337f97a3c7c293e183b6dc6))
* **theme:** 按 M3 规格实现 slider ([f56e8d8](https://github.com/svchord/rem-craft-dev/commit/f56e8d867bca67c1eff106c038a737b024d2465e))
* **theme:** 按 M3 重做滑块轨道与停止点 ([93715a6](https://github.com/svchord/rem-craft-dev/commit/93715a65efcb6e72541e9e081875d49e0b486c12))
* **theme:** 按架构落地 M3 token 层与思源桥接 ([ee372d3](https://github.com/svchord/rem-craft-dev/commit/ee372d35d96dd558f35240097b3fc1739c44c049))
* **theme:** 支持 theme-setting.json 驱动组件选项 ([991ccc5](https://github.com/svchord/rem-craft-dev/commit/991ccc5deae32668af494741c1e190ee3beaac4f))
* **theme:** 新增侧边窗口与内容页合并开关 ([96fcc6d](https://github.com/svchord/rem-craft-dev/commit/96fcc6d1a98bf6125de42c1ea0ebcbdf4a3a388f))
* **theme:** 新增全局与侧边窗口底色设置并接入 Fluent 占位风格 ([db2f6ab](https://github.com/svchord/rem-craft-dev/commit/db2f6ab08cd8be4858f106a9e8908bd62b64697d))
* **theme:** 移动端设置抽屉沿用桌面配色 ([a68552d](https://github.com/svchord/rem-craft-dev/commit/a68552dc497e8feeab0c00dff69b8de09d518f29))
* **theme:** 统一 field 样式并补齐按钮、链接与图标按钮 ([f34a390](https://github.com/svchord/rem-craft-dev/commit/f34a39051acfdee8bf7b3586154c6bc9ae678819))
* **theme:** 统一滑块与动态滚动条样式并支持插件增强 ([2ff0151](https://github.com/svchord/rem-craft-dev/commit/2ff01518c31c1f6cc78f8b28868f6b7bce9d8484))
* **theme:** 统一表单类弹窗尺寸并修正纯文本通知宽度 ([e144e3f](https://github.com/svchord/rem-craft-dev/commit/e144e3f9da7208bcdafb9b50eff7222914d88fbd))
* **theme:** 统一设置页与移动端菜单的 M3 样式 ([f69ca0e](https://github.com/svchord/rem-craft-dev/commit/f69ca0e8d098b8cf1951e64f0983d1bc464077d0))
* **theme:** 统一输入框与图标按钮几何，状态层交给插件 ripple ([a40ca75](https://github.com/svchord/rem-craft-dev/commit/a40ca759dc06a9434227fd09966ece4353ea6f12))
* **theme:** 设置页左侧导航按 M3 navigation rail 重构 ([f2cb63f](https://github.com/svchord/rem-craft-dev/commit/f2cb63f55c1f836759569a554218f581e4369592))
* **theme:** 配置改为 tabs → groups 结构 ([13f7e02](https://github.com/svchord/rem-craft-dev/commit/13f7e029ea02a126081dde8a32a6b136855745d5))
* **theme:** 静态 palette 切换为 Google Blue 种子 ([fd8da3a](https://github.com/svchord/rem-craft-dev/commit/fd8da3a8fe41015e14277629e8c265bd363215aa))
* **theme:** 顶栏图标按钮按 button XS 档统一并接入水波纹 ([ab21d19](https://github.com/svchord/rem-craft-dev/commit/ab21d19c09abfe147350bd89bf95318607a0f555))
* **theme:** 顶栏文档页签按 Obsidian 重做 ([1e042aa](https://github.com/svchord/rem-craft-dev/commit/1e042aa8b45ab97f81b319121d7e35def87f0f75))
* **theme:** 顶栏页签支持 Chrome 与经典两种风格 ([5b61ea8](https://github.com/svchord/rem-craft-dev/commit/5b61ea87eb98897141781670f08c69c037900a73))
* **tokens:** 页签容器 padding 过渡改用主题变量；补时序契约文档 ([1a54076](https://github.com/svchord/rem-craft-dev/commit/1a540763dcef999dfe123190b303837bd6c09a09))
* **token:** 暗色页面底色对标 Chrome，明暗条件进变体链 ([5c01e44](https://github.com/svchord/rem-craft-dev/commit/5c01e4486ca4f424032519af8b4404484b76e4ad))
* **token:** 菜单退场缩放补 Expressive 弹簧时长 ([f18b4a7](https://github.com/svchord/rem-craft-dev/commit/f18b4a772bd80a8ddda3d4056b680d1f133d74f5))
* **token:** 补种子色面板的外观契约变量 ([0ca0bd8](https://github.com/svchord/rem-craft-dev/commit/0ca0bd8d7e227ef7fd7d922171b48d82f19af0e3))
* 统一 M3 弹窗样式与主题 feature 接口 ([e873d08](https://github.com/svchord/rem-craft-dev/commit/e873d087286ee927930297a4c5f98f1f6ba2192b))
* 计数与统计徽标统一透明 state layer 底色 ([59aea83](https://github.com/svchord/rem-craft-dev/commit/59aea83384d85397a1ae291562ffd32941d01afa))


### Bug Fixes

* **button-group:** 连接按钮组段间改为去左边线 ([31e712d](https://github.com/svchord/rem-craft-dev/commit/31e712db62bf722b306fd8ca8e70b6150872fff9))
* **chip:** 修正带关闭图标时的左内距与移动端间距 ([24259a2](https://github.com/svchord/rem-craft-dev/commit/24259a2f375c4d6718ad9fc29143eed95e7a0567))
* **chip:** 消除勾选动画首帧的文字跳动 ([a896efe](https://github.com/svchord/rem-craft-dev/commit/a896efe735546f9952c9d2fe50eeb5666534de71))
* **chip:** 选中态对勾的左边距收到紧凑档 ([14466fb](https://github.com/svchord/rem-craft-dev/commit/14466fb554be75cffe5d59538ec9abc556245fa4))
* **data-history:** 两栏拆成白卡片，间隙即分隔并修正圆角 ([7803ab0](https://github.com/svchord/rem-craft-dev/commit/7803ab0acd3fd70122e5d6cf72615f282988b54e))
* **devkit:** 修 Windows 链接类型误判与一批审查发现的问题 ([9f7e358](https://github.com/svchord/rem-craft-dev/commit/9f7e3584977515157f63e9b2497b286e3152da51))
* **devkit:** 修回主题热重载，并如实报告「未热重载」 ([146096f](https://github.com/svchord/rem-craft-dev/commit/146096fc978e07cf6bb238e033ac35ea88fa7281))
* **devkit:** 复用页面测量时把插件 CSS 也跟磁盘对齐 ([f99ddfe](https://github.com/svchord/rem-craft-dev/commit/f99ddfea806ada6619851c00b9b73c4b0b4cc4bc))
* **devkit:** 插件 JS 的热重载不再被「没有受控页面」挡掉 ([51274c7](https://github.com/svchord/rem-craft-dev/commit/51274c71a0cd399c4dd153fb90c0b038bcb97ba8))
* **devkit:** 收尾审计：堵住异常状态下的静默降级与资源泄漏 ([34a07ac](https://github.com/svchord/rem-craft-dev/commit/34a07acd04f48102c683294a7600d5dba7445b0a))
* **dialog:** 数据历史页签条补 24px 内距 ([4045c09](https://github.com/svchord/rem-craft-dev/commit/4045c09ff6aed33efcf47699a0f69e117fe234d7))
* **dialog:** 数据历史页签被 12px 圆角裁切 ([b7a8ce2](https://github.com/svchord/rem-craft-dev/commit/b7a8ce29ffb1862d3dd9c5ccc88bf1b0354938b0))
* **dock:** side-merge 内容页圆角按几何归属 ([a8a8d08](https://github.com/svchord/rem-craft-dev/commit/a8a8d08474efdc784a0d4a017ec43bef27428468))
* **dock:** side-merge 的圆角覆盖只在顶栏融合开启时生效 ([071cde2](https://github.com/svchord/rem-craft-dev/commit/071cde2159416af6c34e34ef094b65c524e9af60))
* **dock:** 关侧窗收尾时左下角残留的竖线 ([6bc2435](https://github.com/svchord/rem-craft-dev/commit/6bc2435f03f23843656a1b76c8f0009f81f1e36c))
* **dock:** 关侧窗收尾时左下角的竖线，用 animation 淡出而不是改底色 ([38435be](https://github.com/svchord/rem-craft-dev/commit/38435be8bfcf135604da3ca1f8766b6990378de9))
* **dock:** 分屏内容页圆角按窗口边缘归属，去掉多余分割线 ([0b040ca](https://github.com/svchord/rem-craft-dev/commit/0b040cab18c1725c7a54db78f42c3077a5b94a63))
* **dock:** 分隔条规则里的嵌套 :has() 让整条规则静默失效 ([b147833](https://github.com/svchord/rem-craft-dev/commit/b147833687e1c29b7a1b9531914c41416e38c80a))
* **dock:** 分隔条跟随面板可见性，消除开合末端的 2px 位移 ([a72f20f](https://github.com/svchord/rem-craft-dev/commit/a72f20f4ab7999603385419e33c5d512b3563573))
* **dock:** 分隔条顶部 42px 让位只在顶栏融合开启时生效 ([b058ebe](https://github.com/svchord/rem-craft-dev/commit/b058ebe0ec598348a81b1d50685cea50287448b7))
* **dock:** 同步侧窗与编辑区圆角动画并保留页面底色下的分隔线 ([9c55006](https://github.com/svchord/rem-craft-dev/commit/9c55006d87d0ef7a24fcdede880fe4ec6902c4a2))
* **dock:** 固定浮动切换期间隐藏开合垫色 ([da3fcd9](https://github.com/svchord/rem-craft-dev/commit/da3fcd999cdb6d7e1df23440a74a350c7ea15294))
* **dock:** 圆角标记改用 data-theme-corners ([ac98409](https://github.com/svchord/rem-craft-dev/commit/ac9840973d5f3878405a60800a7a55a3b6f75ce1))
* **dock:** 消除左侧栏收起后编辑区圆角旁的竖线残影 ([fde450f](https://github.com/svchord/rem-craft-dev/commit/fde450fce1df0c4e893705e6fa1900ea1d78ccb3))
* **dock:** 融合关闭时只压平编辑区顶部两角，dock 圆角照旧 ([9651bed](https://github.com/svchord/rem-craft-dev/commit/9651bed3161cc9d41198fefedac1eb9c944196ec))
* **dock:** 融合关闭时圆角落在页签栏，开启时落在编辑区 ([722ba2f](https://github.com/svchord/rem-craft-dev/commit/722ba2f9022439029ba50640a024125273bcac1f))
* **icon-button:** 图标加文字的信息块按内容撑宽 ([a40b102](https://github.com/svchord/rem-craft-dev/commit/a40b1026d349d7efc394a2c311b0221eda406e14))
* **layout:** 上下分屏只有首行页签栏透明，横向分割线同步纵向接缝颜色 ([9718e01](https://github.com/svchord/rem-craft-dev/commit/9718e01cc2359ac0a0d283cb94e552558c8b754e))
* **layout:** 横向分割线粗细对齐纵向接缝（0.5px → 2px） ([f3dbeb9](https://github.com/svchord/rem-craft-dev/commit/f3dbeb9a7d3b152bda2a9e169d9b49a637dd4d02))
* **list:** 卡片底色改挂 surface-bright，对齐 Google 账号设置页 ([b407631](https://github.com/svchord/rem-craft-dev/commit/b4076318398e0aaf166dce1e96ec7a11f825ab40))
* **menu:** 保持移动端菜单项白色底 ([9022347](https://github.com/svchord/rem-craft-dev/commit/9022347d982d014c0e8007e5429f5d457a54cd71))
* **menu:** 修复移动端分隔线高度与多行项高度 ([58dc73e](https://github.com/svchord/rem-craft-dev/commit/58dc73e1af193bfaa74dc134cf19df9b5c87a0ac))
* **menu:** 对齐 M3 bottom sheet 容器圆角 ([f9ef500](https://github.com/svchord/rem-craft-dev/commit/f9ef5004ae01208bf5f932f4c0fab9bba4fc4d7c))
* **menu:** 对齐 M3 bottom sheet 拖拽手柄 ([f874718](https://github.com/svchord/rem-craft-dev/commit/f874718189ea29bb7b9e2c2590f265fa499e094c))
* **menu:** 支持多行菜单项并区分分组间距 ([581fcdf](https://github.com/svchord/rem-craft-dev/commit/581fcdf433a7abbf24069b27f55b6afbe59e236f))
* **menu:** 桌面菜单圆角与内距按 M3 离散等级收口 ([67c4e6d](https://github.com/svchord/rem-craft-dev/commit/67c4e6d9bf6b05e52a0458df5bad1667517a87b6))
* **menu:** 桌面菜单圆角对齐 M3 Expressive 竖排菜单 ([0495cbd](https://github.com/svchord/rem-craft-dev/commit/0495cbd12f72b3f2dd928d597938862e6ed0bd3f))
* **menu:** 用宿主分组类控制菜单项圆角 ([1b96afa](https://github.com/svchord/rem-craft-dev/commit/1b96afae314e0395a1cc288206e774e416c67774))
* **menu:** 移动端 submenu 去掉浮层阴影 ([af63885](https://github.com/svchord/rem-craft-dev/commit/af63885bbd72a250e06055b625d439070aece297))
* **menu:** 统一全屏菜单标题底色 ([de3cd0f](https://github.com/svchord/rem-craft-dev/commit/de3cd0f1f5fdade1dd76334252584a987f362beb))
* **menu:** 统一所有菜单标题栏底色 ([6c11723](https://github.com/svchord/rem-craft-dev/commit/6c11723e01ec000aec139e9eedeb9ba12c68080b))
* **menu:** 统一移动端 submenu 底色 ([52017c8](https://github.com/svchord/rem-craft-dev/commit/52017c839bdd0cf8e7a1e93dd536a7c81971e168))
* **menu:** 统一移动端抽屉标题底色 ([d27ec58](https://github.com/svchord/rem-craft-dev/commit/d27ec586f6cc80e383fd76681a51ac200d8ef8f1))
* **menu:** 统一移动端抽屉菜单列表项样式 ([1c1594f](https://github.com/svchord/rem-craft-dev/commit/1c1594f1d4882097d5ce64ebdbf47f1ca5985e14))
* **menu:** 补齐移动端菜单选中态 ([10eac9f](https://github.com/svchord/rem-craft-dev/commit/10eac9f2ac8c81e0efe64c9ff4af57643a3fe537))
* **menu:** 选中项与下拉选项统一 8px 菜单外角 ([9f478b2](https://github.com/svchord/rem-craft-dev/commit/9f478b2866dfa17ce8fdbf369d46f64a862d1711))
* **mobile:** 插件抽屉复用宿主搜索栏并换用图标集放大镜 ([0856aa0](https://github.com/svchord/rem-craft-dev/commit/0856aa0e8cedf88aca39d3748b1609b9a4ce70da))
* **motion:** 布局几何改用无过冲弹簧，归一化采样末点消除收尾跳变 ([8d0f9ec](https://github.com/svchord/rem-craft-dev/commit/8d0f9ecdaf7ad7b03a2b5f665cec67a6e2a33236))
* **ripple:** 用 theme-ripple-host 替代 :has 排除，修复多处双层状态 ([1642934](https://github.com/svchord/rem-craft-dev/commit/1642934d02698e22ee237d48d863ef918e238ec2))
* **scroll-capsule:** 动态滚动条收起时胶囊跟着缩小 ([b89dc6a](https://github.com/svchord/rem-craft-dev/commit/b89dc6a39894a5033857410b315fe5c9551ab55e))
* **scroll-capsule:** 支持插件挂的 theme-scroll--hover 热区状态 ([0c0f939](https://github.com/svchord/rem-craft-dev/commit/0c0f939054bd130f68303232d7e00f571c2a7b57))
* **scroll-capsule:** 热区覆盖整个胶囊与翻页间隙，悬停加 120ms 确认延迟 ([96d2189](https://github.com/svchord/rem-craft-dev/commit/96d2189b2baacc9882b18be6a3ff582a41972f74))
* **select:** 下拉面板圆角与选项间距对齐桌面菜单 ([2822be8](https://github.com/svchord/rem-craft-dev/commit/2822be8415d20d20651bc2229376ab18cfbd7711))
* **settings:** 移动端设置面板支持插件自建抽屉 ([6d56c56](https://github.com/svchord/rem-craft-dev/commit/6d56c5671ccf249d459371c54e0c4aa9032ddf79))
* **side-merge:** 单栏时内容页右上/右下也要圆角 ([bc483b3](https://github.com/svchord/rem-craft-dev/commit/bc483b3e1147c62021e7d525f4ec9d9b9c759c46))
* **switch,select:** 禁用态按 M3 逐部件定色，顶掉宿主的整体 opacity ([c377ed5](https://github.com/svchord/rem-craft-dev/commit/c377ed5de268960c4710b8f223d6b76dfbe19403))
* **switch:** 变体链收回 mixin，调用点只传平台参数 ([f0d33e9](https://github.com/svchord/rem-craft-dev/commit/f0d33e9764dc1254b6976d25deafbf431c27436e))
* **switch:** 平台条件移到调用点，修掉叠成 html html 的双 :root ([831738d](https://github.com/svchord/rem-craft-dev/commit/831738d2d8f8bd1ceb3dab9b970b96587aa06eee))
* **tab-bar:** 按钮条最小宽度在主题侧也兜一份 ([7f92394](https://github.com/svchord/rem-craft-dev/commit/7f923941b9b4f4cbd4940020d9a6e853dc4cedb6))
* **tab-bar:** 聚焦页签的过渡保留 max-width，关掉插件动画后关闭仍是宿主挤压 ([f06a367](https://github.com/svchord/rem-craft-dev/commit/f06a3675ee4e0bad3f425bce9f7538672c6eba8e))
* **tab-bar:** 融合关闭时页签栏用页面底色，底线同步分割线颜色 ([55966a4](https://github.com/svchord/rem-craft-dev/commit/55966a41ba4af15eff1a44aa7f4c1ded1fa320a4))
* **tab-bar:** 选中页签描边只在顶栏融合关闭时画 ([4f107de](https://github.com/svchord/rem-craft-dev/commit/4f107dee7f4aa423ec4494ef3999fe8671e879eb))
* **tab-bar:** 页签容器 padding 加短过渡，抹掉开关侧窗时的单帧跳变 ([e82b1a1](https://github.com/svchord/rem-craft-dev/commit/e82b1a1a2957e1530bb0cbf16f170691969dc13e))
* **tab-bar:** 页签栏底线只在顶栏融合开启时去掉，融合关闭时保留 ([983d6e6](https://github.com/svchord/rem-craft-dev/commit/983d6e6c0d2130117345a3704f7b74d8eda026b2))
* **tabbar:** 经典风格恢复新建页签按钮与页签的间距 ([84ba8d0](https://github.com/svchord/rem-craft-dev/commit/84ba8d02d2bb44b67aed5fc4b47a97950fa4dc78))
* **tabbar:** 经典风格补上 border-b-0，按钮条两种风格都不再裁切 ([7e8498e](https://github.com/svchord/rem-craft-dev/commit/7e8498ec0dbc37f6ca1f7eef307279e74721c807))
* **theme:** dock 顶部对齐面板并让激活态使用主色 ([aa51750](https://github.com/svchord/rem-craft-dev/commit/aa517503a2d89b384230934df3771289003bbdc6))
* **theme:** menu 圆角放大、行高收紧并补子菜单 ([2d4a4fa](https://github.com/svchord/rem-craft-dev/commit/2d4a4fa14c68e9582a34971bbbfcb6bab22b2ddc))
* **theme:** menu 容器裁切溢出，dock 间距收紧到 4px ([7906b5c](https://github.com/svchord/rem-craft-dev/commit/7906b5c646f8e4e2eabc16bbbcf25fe4130c2e12))
* **theme:** menu 对齐 M3 规格，dock 改用 flex gap ([37a2e14](https://github.com/svchord/rem-craft-dev/commit/37a2e1484bb32a0606fa38f14c0dbbd5e1166323))
* **theme:** select 恢复全圆角，switch 手柄改为固定尺寸线性滑动 ([4097f4b](https://github.com/svchord/rem-craft-dev/commit/4097f4bd6f81e0c5ee511b0d2d637fd41ae24c01))
* **theme:** switch 回到 M3 原尺寸与 16/24 手柄 ([196c9f1](https://github.com/svchord/rem-craft-dev/commit/196c9f1850a9570706600574fbee653e501ffc41))
* **theme:** switch 手柄改为垂直居中位移，消除斜向漂移 ([a4ee63e](https://github.com/svchord/rem-craft-dev/commit/a4ee63ef7e7c9667817c641753edd7c7f7f29931))
* **theme:** switch 按下态放大到 M3 的 28dp ([3f7dc51](https://github.com/svchord/rem-craft-dev/commit/3f7dc51d329cfadc247917a10ebb751a5c3a3086))
* **theme:** switch 放大到 32x20 并改用 M3 emphasized 缓动 ([baaa48c](https://github.com/svchord/rem-craft-dev/commit/baaa48c038ea479a5fb609c4b9d58c9abe5e7ec4))
* **theme:** 修复开关伪元素定位，组件回到 M3 实际规格 ([6c322c5](https://github.com/svchord/rem-craft-dev/commit/6c322c5531918d676e613628fca8943b417f4072))
* **theme:** 修正 select 悬浮与选中态 ([c14bba6](https://github.com/svchord/rem-craft-dev/commit/c14bba62b748820a24b69179ff0d3fce94b94569))
* **theme:** 修正窄屏设置栏首个胶囊与正文的错位 ([eb5da9d](https://github.com/svchord/rem-craft-dev/commit/eb5da9dd2eec979d10868111b61bf64b9587ec88))
* **theme:** 停靠栏按 M3 icon button 复刻 ([0d2f038](https://github.com/svchord/rem-craft-dev/commit/0d2f038d10d7a306053e1a8e1e0a21fd9edbd8d5))
* **theme:** 停靠栏按 M3 nav rail 等比缩放 ([d524af6](https://github.com/svchord/rem-craft-dev/commit/d524af6ea115a43c410f6a2cf10c55c1b743915f))
* **theme:** 停靠栏改用 M3 square icon button ([0c50bd1](https://github.com/svchord/rem-craft-dev/commit/0c50bd10b751d7322a371efaa42be06f6945c8cb))
* **theme:** 停靠栏激活态保留浅色底、图标用主色 ([00808a1](https://github.com/svchord/rem-craft-dev/commit/00808a111cc412622dfc26da513aded08e04a4e0))
* **theme:** 关闭思源原生 body 渐变并重调停靠栏比例 ([b3de5c8](https://github.com/svchord/rem-craft-dev/commit/b3de5c8b78932605fee79dc5ae037fa85ba5359b))
* **theme:** 动态滚动条复用旋转后的 slider 手柄 ([91706cf](https://github.com/svchord/rem-craft-dev/commit/91706cf27be96e97dd773097a1c5f068a0a0f4f1))
* **theme:** 固定 slider 手柄宽度并恢复竖版滚动条 ([0faf3b8](https://github.com/svchord/rem-craft-dev/commit/0faf3b8e6da43a1ca77c6dcbd1c3ae18bd17befa))
* **theme:** 基础组件按思源桌面密度缩放 ([9ea0e2f](https://github.com/svchord/rem-craft-dev/commit/9ea0e2ffde529d9c14731581864a6748d9f539a6))
* **theme:** 开关手柄改回 50% 居中定位，恢复关闭态描边 ([f4925ea](https://github.com/svchord/rem-craft-dev/commit/f4925eaa6c9bcdeded6640df394f234ff4dc929a))
* **theme:** 恢复 dock 图标间距并收紧 menu 行高 ([4ff153b](https://github.com/svchord/rem-craft-dev/commit/4ff153beee1c9f64fa80ee7d808c050c8e1aeae3))
* **theme:** 按 M3 token 实测修正按钮、开关、下拉、进度 ([9a3f529](https://github.com/svchord/rem-craft-dev/commit/9a3f5292b6f7ffa660a4990508fb89eb2fe1ffa3))
* **theme:** 按 M3 token 统一 field 与按钮状态层 ([dada8b0](https://github.com/svchord/rem-craft-dev/commit/dada8b06d847d15442675de63a47b3bb8d0cf03d))
* **theme:** 按钮改用 M3 XS 32dp 并移除 size token ([612e0d6](https://github.com/svchord/rem-craft-dev/commit/612e0d6e6d7f740d8ace2719be2c100ac25123fe))
* **theme:** 用 config--mobile 直接覆盖移动端设置底色 ([0d49899](https://github.com/svchord/rem-craft-dev/commit/0d49899a97a50dcc03057aa57383e01597f21ac1))
* **theme:** 移动端设置页背景与条目样式对齐桌面 ([bb28328](https://github.com/svchord/rem-craft-dev/commit/bb28328d941eab70046ab73c27237caaefc1b09a))
* **theme:** 移动端设置项与开关按 M3 原尺寸 ([e55be1c](https://github.com/svchord/rem-craft-dev/commit/e55be1c144f7cc55a7332f9253a8484004700a2f))
* **theme:** 组件按逐组件映射收紧，补尺寸规则 ([bcb8af8](https://github.com/svchord/rem-craft-dev/commit/bcb8af8d715714d78fec889eea3c8f216a9fdcc0))
* **theme:** 经典页签高度与间距对齐 Chrome 垂直页签 ([81d8304](https://github.com/svchord/rem-craft-dev/commit/81d8304f2f6d025bfe04a413098462ccb3312d27))
* **theme:** 统一 32px 控件与设置侧栏尺寸 ([e571f98](https://github.com/svchord/rem-craft-dev/commit/e571f98a80772fa95b5c1b85aaa7c3b4dc4dc64a))
* **theme:** 统一移动端设置与主菜单列表样式 ([67eab29](https://github.com/svchord/rem-craft-dev/commit/67eab29db2c9b6f998accbb8c4c9c1c14e17e9b0))
* **theme:** 统一组件尺寸换算并修正 field 与 switch 尺寸 ([6284aba](https://github.com/svchord/rem-craft-dev/commit/6284aba9919987f3f3f53d7f40b04a7a96dc1648))
* **theme:** 补充桌面设置项间距 ([42c625e](https://github.com/svchord/rem-craft-dev/commit/42c625e17addbbe6e47ac3f759e35f2ad18503e8))
* **theme:** 调整设置左栏 tab 尺寸与间距 ([617a18c](https://github.com/svchord/rem-craft-dev/commit/617a18cdf6306397ed348e92ac922c533fb43293))
* **theme:** 页面底色改用 M3 surface 容器层级 ([3af0d37](https://github.com/svchord/rem-craft-dev/commit/3af0d372988f3ffd71decc52e895cfd0ffc48700))
* **tokens:** 顶栏高度锁 42，新增 host 层独占 --b3-ui-* 度量 ([7b172e9](https://github.com/svchord/rem-craft-dev/commit/7b172e9397cf45b973d796ea1738154017c1e0d6))
* **toolbar:** 顶栏项由 CSS 写死 relative，兜住水波纹定位 ([83af2d3](https://github.com/svchord/rem-craft-dev/commit/83af2d338c0aed2f3ba2e64a5839d22372bcf55a))
* **unocss:** 让 opt: 与 p: 变体可链式组合 ([92b9e9c](https://github.com/svchord/rem-craft-dev/commit/92b9e9c6359eac746223bb4efe7e44544a404f70))
* 修正暗色固定色前景并精简主题样式测试 ([da16000](https://github.com/svchord/rem-craft-dev/commit/da16000e3fce9bd80078d91d496f04701428e214))
* 统一数据历史弹窗与页签间距 ([9eb7acb](https://github.com/svchord/rem-craft-dev/commit/9eb7acb778e21789fe1035af06bb5a0bda5ff50a))


### Reverts

* **devkit:** 撤回「切主题再切回」广播，补上测量读数出处 ([99afc88](https://github.com/svchord/rem-craft-dev/commit/99afc882d44054ebc45d67a1a8b3e3ad036d5c11))

## [3.0.1](https://github.com/svchord/rem-craft-dev/compare/v3.0.0...v3.0.1) (2026-11-01)


### Bug Fixes

* **docs:** 说明 pnpm dev 需要思源正在运行 ([1a78c97](https://github.com/svchord/rem-craft-dev/commit/1a78c97c20648c6e97bad4f016dde595f9d50581))

# Changelog

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

### [0.0.14](https://github.com/svchord/rem-craft-dev/compare/v0.0.13...v0.0.14) (2023-05-17)


### Bug Fixes

* test ([34ce102](https://github.com/svchord/rem-craft-dev/commit/34ce10205562d7b866b5c294b6973d33be5ae761))

### [0.0.13](https://github.com/svchord/rem-craft-dev/compare/v0.0.12...v0.0.13) (2023-05-17)

### [0.0.12](https://github.com/svchord/rem-craft-dev/compare/v0.0.11...v0.0.12) (2023-05-17)

### [0.0.11](https://github.com/svchord/rem-craft-dev/compare/v0.0.10...v0.0.11) (2023-05-17)

### [0.0.10](https://github.com/svchord/rem-craft-dev/compare/v0.0.9...v0.0.10) (2023-05-17)

### [0.0.9](https://github.com/svchord/rem-craft-dev/compare/v0.0.8...v0.0.9) (2023-05-17)

### [0.0.8](https://github.com/svchord/rem-craft-dev/compare/v0.0.7...v0.0.8) (2023-05-11)

### [0.0.7](https://github.com/svchord/rem-craft-dev/compare/v0.0.6...v0.0.7) (2023-05-11)

### [0.0.6](https://github.com/svchord/rem-craft-dev/compare/v0.0.5...v0.0.6) (2023-05-11)

### [0.0.5](https://github.com/svchord/rem-craft-dev/compare/v0.0.4...v0.0.5) (2023-05-11)

### [0.0.4](https://github.com/svchord/rem-craft-dev/compare/v0.0.3...v0.0.4) (2023-05-11)

### [0.0.3](https://github.com/svchord/rem-craft-dev/compare/v0.0.2...v0.0.3) (2023-05-11)

### [0.0.2](https://github.com/svchord/rem-craft-dev/compare/v0.0.1...v0.0.2) (2023-05-11)

### 0.0.1 (2023-05-11)


### Features

* 初次尝试 ([a2a168f](https://github.com/svchord/rem-craft-dev/commit/a2a168fb19b829053b70be8c3ac6f55cc8b4f042))

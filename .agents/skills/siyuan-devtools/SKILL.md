---
name: siyuan-devtools
description: 测量思源主题/插件的真实渲染（样式、令牌、对比度、交互态），并截图。当需要确认主题改动在思源里实际长什么样、某个选择器算出来的颜色/尺寸是多少、或要批量跑一组多模式测量时使用。
---

# siyuan-devtools

在真实思源前端页面里读事实、驱动交互。

## 第一步：起一个常驻会话（不可跳过）

```bash
# 后台任务里启动，拿到 job id 后**全程不要 kill**
siyuan-devtools open --frontend desktop
siyuan-devtools status                       # 必须看到 open: true
```

`open` 会在前台一直占着进程——它托管着浏览器 daemon。**进程结束 = 会话结束**，所以
必须放到后台任务/独立终端里跑，并把 job id 留到测量结束。在会被超时截断的前台命令里
直接跑 `open`，超时杀进程时会把浏览器一起带走，这就是「会话没起来」的典型原因。

会话只有一个 live 页。`reload --frontend mobile` 是把**这一页**导航到移动端，桌面端的
hover / 打开的菜单 / 滚动位置全部丢失。纯读数要看移动端就用 `--at mobile/...`（工具会
懒建独立测量页并复用），只有需要**在移动端点按**时才切前端，并且用完切回
`reload --frontend desktop`。

`close` 关掉整个浏览器，只在收尾时用。

## 改完源码后：watcher 必须一直在跑

**测量期间必须常驻一个 `pnpm dev` watcher，不要把它结束掉。** watcher 会监听源码、重建并
自动刷新页面，所以改完源码只需等 `[vite-plugin-siyuan] build #N ready`，不需要手动 `reload`。

```
1. 后台起 pnpm dev（保留 job id，全程不要 kill）
2. 改源码
3. 等 watcher 输出 [vite-plugin-siyuan] build #N ready
4. 直接测量（页面已自动刷新）
```

只有 watcher 没在跑或它明确失败时，才用 `siyuan-devtools reload` 兜底。`reload` 会清空交互态
（hover、菜单、滚动位置），能用自动刷新就不要用它。

## 读数

```bash
siyuan-devtools read env
siyuan-devtools read tokens --brand-8 --rc-text-primary
siyuan-devtools read element .b3-menu__item --props color,background-color
siyuan-devtools read element .b3-menu__item --box --limit 3
siyuan-devtools read contrast --rc-text-primary --rc-bg-page
```

`read element` 默认只给 `found/count/visible/styles`（`--box` 加 `boxes`）；`--meta` 才带
`tag`/`className`，只要数值时别加。`--limit` 只能和 `--box` 一起用。

`read contrast` 的两个参数可以都是令牌名、都是颜色字面量，或一令牌一颜色。两个字面量颜色不碰浏览器，也不需要会话。

## 场景（`--at`，最重要）

一个场景是 `frontend/theme/density`，可附加任意 `<html>` 属性：

```bash
siyuan-devtools read tokens --brand-8 --at all                              # 全部 6 格
siyuan-devtools read element .b3-menu__item --props color --at desktop/dark # 2 格
siyuan-devtools read contrast --rc-text-primary --rc-bg-page --at desktop   # 4 格
siyuan-devtools read tokens --brand-8 --at desktop/dark/default/data-rc-style=fluent
```

- 取值：`all` 或 `frontend[/theme[/density]][/键=值...]`，逗号分隔多段。
- 省略的段按该段全部取值展开：`desktop` = 4 格，`desktop/dark` = 2 格。
- 合法域由工具定义：desktop 4 格 + mobile 2 格 = 6 格；`mobile/compact` 不存在（会跳过并在 stderr 说明）。
- 输出是表：`cells`（行标签）+ `columns` + `rows`，所有格相同的列折叠进 `same`，失败的格进 `errors`。

**`--at` 不会弄乱当前页**：当前前端就在你这一页上改属性、读、再把属性设回去——主题和密度只是 `<html>` 属性，菜单和 hover 都保留。其它前端在独立测量页里跑，看不到也不影响你。

`--at` 只用于 `read` 和 `shot`。要批量执行动作，写 audit 计划。

## 动作（只作用于当前页）

```bash
siyuan-devtools do hover .b3-menu__item
siyuan-devtools do click .b3-menu__item --button right
siyuan-devtools do fill .b3-text-field "hello"
siyuan-devtools do dock file         # 停靠项：file/outline/inbox/bookmark/tag/graph/backlink…
siyuan-devtools do menu arco-calendar-topbar   # 菜单 id 因主题/插件而异，先 read element 确认
```

还有 `attr <name=value>`、`press <key>`、`reset`。

加 `--diff color,background-color` 会在动作前后各读一次，省一轮往返；支持
`click`/`hover`/`dblclick`/`fill`/`drag`/`select`。

选择器必须**唯一命中**：playwright 是 strict 模式，`.dock__item` 这类命中多个会直接报错，
用 `[data-type=x]` / `:nth-child()` 收窄（`>> nth=` 只对 playwright locator 有效，`--diff`
走的是 `querySelector`，会报无效选择器）。交互态跨命令保留：`do hover` 后直接 `read element`
读到的就是 hover 后的样式。

## 明暗与密度

```bash
siyuan-devtools reload --theme dark --density compact   # 切换当前页并重放
siyuan-devtools reload                                  # 重放当前页面上的值
```

`--theme light|dark` 会同时改 `data-theme-mode` 与主题 `<link>` 的 href——内置
daylight/midnight 是两张独立 CSS，只改属性对内置主题无效。
`--density default|compact`：上游只有 `compact`，普通态是**没有**该属性，所以用 `default`。
移动端没有紧凑模式。

## 批量与截图

计划文件一次跑完，带 `at` / `axes` 时每个场景各跑一遍：

```json
{
  "at": "desktop",
  "steps": [
    { "do": "click:.dock__item[data-type=file]" },
    { "read": "element", "selector": ".dock__item[data-type=file]", "props": ["background-color", "width", "height"] },
    { "read": "contrast", "foreground": "--b3-theme-on-background", "background": "--b3-theme-background" }
  ],
  "shots": { "out": "shots" }
}
```

跨前端（`at: all`）时选择器必须在两个前端都存在：`.dock__item` 这类只在桌面端有，
移动端那几格会报 `locator.click: Timeout` 并记进 `errors`——不是工具坏了，是那个元素
在移动端页面上确实没有。要么按前端分开写计划，要么用两端都存在的选择器。

```bash
siyuan-devtools audit plan.json
siyuan-devtools shot --at all --out shots
siyuan-devtools shot --out shots          # 只截当前页，不导航
```

**计划里的 `do` 只支持三种**：`hover:<selector>`、`click:<selector>`、`menu:<id>`。
其余动作（`dock`/`attr`/`press`/`fill`/`drag`/`select`/`reset`）只能在命令行上单独跑，
不要写进计划——schema 会直接报错。

- `audit` 用**独立测量页**：计划里的 `do` 会改动页面，所以每格开始前 reload，不碰你的交互页。计划里没有 `do` 时不会 reload。
- `audit` 在没有会话时会自动 `open`，CI 里可以直接跑。
- `shot` 不带 `--at` 就是截当前页当前状态，文件名按页面上实际的场景命名。
- 矩阵里单格失败不影响其它格；全部失败才 exit 2。

`axes` 是 `at` 的结构化写法，额外轴写在 `attrs` 里：

```json
{
  "axes": { "frontend": ["desktop"], "theme": ["light", "dark"], "attrs": { "data-rc-style": ["material", "fluent"] } },
  "steps": [{ "read": "tokens", "names": ["--rc-bg-surface"] }]
}
```

## 实测检查清单

一次完整的组件测量至少覆盖：

1. 默认态、hover、active（`:active` 用 `do mousedown` 无法直接模拟时用 `--diff` 观察 click 前后）。
2. focus（`do click` 或 `do press Tab`）。
3. disabled（页面上有 disabled 实例就直接读；没有就只能在样式层核对选择器）。
4. 明暗两套（`--at desktop/light,desktop/dark`）。
5. 移动端（`--at mobile/light`，或切前端后点开对应面板）。

## 约定

- `--json` 紧凑输出（不缩进）；`--pretty` 才缩进（隐含 `--json`）。
- 端口默认 6806，可用 `SIYUAN_PORT` 或 `--url` 覆盖；`open` 时的 URL 会被记住。
- `--` 之后的参数按字面量处理，例如 `do fill '#inp' -- --json`。
- 退出码 0 = 成功，2 = 失败（错误信息在 stderr）。参数不确定时用 `--help`。

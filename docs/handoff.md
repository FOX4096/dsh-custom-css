# 交接文档

给接手的人（或下一个会话的自己）：**现状、怎么验、哪些地方别再翻烧饼、还剩什么**。

> 写这份文档时的状态：`package.json` = **0.14.2**（0.14.2 新增界面工作台门面与反馈入口、AI「让 AI 帮你调」设置卡片与 `/ai-prompt`、命令式 AI 技能 `dsh-css-from-web` / `dsh-css-from-image` / `dsh-css-theme`，**已发布**（2027-01-02，tag `v0.14.2`，publish workflow `53259779145` success；发布提交 `afbb193f77e937b76d9f5c9f32f8c2398d3978f5`，main 上同内容的 rebase 提交 `1f7f4299895b905ea28da7cbbcdad1ad906459bb` 含 compat 自动更新）；0.14.1 已于 2027-01-02 发布到 npm 与 GitHub Release，tag `v0.14.1`，publish workflow `53247809859` success；0.14.0 已发布，tag `v0.14.0`），`loader-smoke` 全绿、
> 八个审计逐个通过。host 半改过，验收前先重启 dsh。
> 后面几节的提交号是历史锚点，不再随发版更新。
>
> **main 未发布改动（2027-01-02）**：`examples/prts-terminal.css` 新增 §16 并扩大到**全应用实心状态点**（原生 StateDot：`_dot[data-state][aria-hidden]` 的容器可见性与 `::after`，覆盖会话列表 / 悬停卡片 portal / 聊天错误警告 / 终端结果 / 插件管理 / 审批待办 / 恢复卡片等；另保护侧栏会话管理插件的蓝色手动未读点），并同步到生成器与本地主题稿；有意不覆盖 position/flex 以保留 TerminalBlock `.runState` 绝对定位，不触碰 ongoing spinner 与 `_step`。`package.json` 仍为 0.14.2，未发 npm / GitHub Release，`lib/` 与 host 未改。dev 3081 深浅色多场景实测与冲突 / 移除 / 恢复反向验证通过，13 项检查全绿。 另新增 `skills/_shared/workflow.md` 作为 AI 写 CSS + 验证的唯一权威完整工作流（起手式/阶段门禁/验证矩阵/L0–L3 证据分级等对照表），三个技能、`docs/ai-css-prompt.md` 双模板（`operate_css` 写主题 + `verify_css` 只读验证）、MCP 第二个 prompt 与插件 AI 卡片「从零写主题 / 验证现有 CSS」双模式均已接入；仍为 0.14.2 未发版。

---

## 1. 五分钟上手

| 想做的事 | 命令 |
| --- | --- |
| 跑冒烟测试 | `node tests/loader-smoke.cjs`（快） / `node tests/host-api-smoke.mjs` / `node tests/probe-strict-smoke.mjs` |
| 跑审计 | `node shared/sync.mjs --check`、`node tests/audit-radii.mjs`、`audit-fonts.mjs`、`audit-accessible-names.mjs --enforce`、`audit-ui.mjs`、`audit-docs.mjs --enforce`、`audit-skin.mjs` |
| 起开发实例（3081） | `node dev/instance.mjs up --port 3081` / `down` / `status` |
| 真机量一个界面 | `node tests/visual-probe.mjs --open-settings --eval-file temp/x.js --shot` |

**两条别踩的**：

1. **不要碰线上 3080**。所有验证都在 3081；`dev/home/custom-css/custom.css` 用完必须清空
   （`node -e "require('fs').writeFileSync('dev/home/custom-css/custom.css','')"`），实例用 `down` 收掉。
2. **别把 `npm test` 和 `npm run audit` 串在一条命令里跑**。这一轮真卡死过一次：8 个脚本塞进一个
   `npm` 链，进程编排在沙箱里挂住。逐个 `node tests/xxx.mjs` 跑，每个都在 1 秒内返回。

改完 `lib/client.js` 之后**要重启开发实例**再看效果 —— 它把客户端模块读进内存，不重启拿到的是旧代码。

---

## 2. 这个仓库的形状

- `lib/index.js`：host 侧（文件 API、设置 schema、注入、可选 MCP 注册）。
- 默认 PRTS 主题：`GET /dsh-custom-css/default-theme`（同样走请求围栏）返回包内 `examples/prts-terminal.css`；`bootstrap()` 在 `files.length === 0` 且无 legacy localStorage 时创建并激活 `prts-terminal.css`；有 legacy 时仍迁移到 `custom.css`；接口失败回退旧的空 `custom.css` 行为。
- 国际化：`locale/zh.json` / `locale/en.json` 提供插件管理页标题与描述；`dshCss.help()` 全部走 `t("api.help.*")`；`README.en.md` / `examples/README.en.md` 为英文落地页，`README.md` 顶部有语言切换。
- `lib/mcp-server.js`：零依赖 stdio MCP 服务（9 个工具，列出/读写/切换样式表与壁纸/设置记录）；另声明 `prompts` 能力，`prompts/list` / `prompts/get` 提供 `operate_css`（参数 `task`，读取 `docs/ai-css-prompt.md` 第一段模板并替换 `{{TASK}}`）；`write_sheet` 支持可选 `expectedRev`，不一致返回 `rev-conflict`。
- `lib/client.js`：全部界面（约 1.25 万行，浏览器侧，**没有构建**，`ROW_CSS` 是拼起来的样式数组）。
- 重置插件：`resetPlugin()` 先 `GET /default-theme` 取 PRTS CSS，再 `POST /archive-and-reset { css }`；接口失败回退旧的空表重置（`{ css: '' }`）。归档目录与备份规则由 host 保持不变。
- 「让 AI 帮你调」：`SettingsPanel`「壁纸设置」分页有输入想法、5 个示例、「复制提示词」按钮与结果状态；host `GET /dsh-custom-css/ai-prompt` 读取 `docs/ai-css-prompt.md` 第一段 `~~~~text` 模板（与 MCP `operate_css` 同源），`/about` 返回 `mcp` 布尔值。
- 命令式 AI 技能（Skills）：`lib/index.js` 末尾 `ctx.inject(['skills'], ...)` 读取 `skills/<name>/SKILL.md`（去 frontmatter），注册 3 个 runtime skill（`dsh-css-from-web`、`dsh-css-from-image`、`dsh-css-theme`），`resourceBase` 指向各技能目录；共享知识 `skills/_shared/reference.md`；`package.json` 的 `files` 含 `skills`。无 `skills` 服务自动跳过。
- 插件详情页「设置」里的二级分页：`plugins.detail.section` 只注册一个 `custom-css-tabs`（order 20）→ `CustomCssTabsSection`，内部用 `ui.tabs` 切换「自定义壁纸 / 壁纸设置 / 官方组件预览」三页（默认壁纸；真 tablist/tab、方向键可达、无外框、选中实底 accent）。不再注册 `plugins.tab`、`custom-css-wallpaper`、`custom-css-wallpaper-settings`。当前分页记忆在 `localStorage` 的 `dsh-custom-css:plugin-tab`（只接受 wallpaper / settings / preview，其余回退 wallpaper），读取/写入都带 try/catch。三个 pane 懒挂载后保留在 DOM，非当前页用 `hidden` 隐藏，切换不会丢壁纸 URL 草稿、提示、设置页状态或画廊搜索词。画廊 `OfficialPreviewGallery`（21 个样本）顶部有 sticky 工具条：搜索框、6 个分组跳转和命中计数，搜索无结果时显示空态；不 import 官方 React 模块，只用官方 CSS Module 类名 + DOM/ARIA 结构，类名前缀从 CSSOM 后缀解析、回退 DSH 0.4.0-rc.1 表。
- 设置→通用的 CSS 编辑器：工具条「放大编辑 / 收起编辑」给 `.dshCc_editorWrap` 加 `.dshCc_editorFull`（`height:min(72vh,720px)`），文本/保存状态不变，Esc 收起；不用 fixed 浮层，避开设置对话框的 transform/overflow 坑。
- 可选 MCP：`lib/mcp-server.js` 是零依赖 stdio JSON-RPC 服务（newline-delimited），`lib/index.js` 的 `apply` 在 `mcpManager` 存在时 `register('custom-css', { transport:'stdio', command: process.execPath, args:[mcp-server.js], env:{ DSH_HOME } })`；无 `mcpManager` 的环境自动跳过。工具 9 个：list_sheets / read_sheet / write_sheet / activate_sheet / set_sheet_enabled / get_wallpaper / update_wallpaper / get_settings / update_settings；写入复用 host 的路径校验、快照与 1MB 上限，只操作扩展自己的 `custom-css` 目录；`write_sheet` 传 `expectedRev` 时先 `read` 比对 rev，不一致返回 `isError` + `rev-conflict` 且不写入。`node tests/mcp-smoke.mjs` 用真实子进程握手并跑全工具与拒绝路径。
- 账号菜单宽度跟随（`fitMenuToTrigger`）：只在触发器宽度 ≥160px 且视口 ≥900px 时复制触发器宽度；折叠成 36px 图标栏或窄屏下直接跳过并清掉之前写入的内联宽度，让菜单用自然宽度（实测 171px，设置 / 意见反馈 / 登录 文字不再被裁成图标）。
- 另两套主题（`examples/acrylic.css` 与真实存储 `aurora-nexus.css`）按同一轮官方组件预览审计升级：acrylic 修 `Tag[data-tone=solid]` 文字实色（浅白/深墨）、深色选中分页改深字、sticky 画廊工具条 80% 底 + 20px 毛玻璃（并把 `.dshPv_toolbar` 加入 §5b 的 backdrop-filter 放行名单）；aurora 把过期 `#dsh-custom-css-textarea` 演示样式换成当前 `.dshCc_editorWrap/.dshCc_editor` 选择器、深色选中分页改深字、工具条 96% 底；画廊 HoverCard 样例加官方 `surfaceTheme` 类，非 PRTS 主题不再深底深字。
- PRTS §3 `--dsw-specific-sidebar-nav-item-active-accent` 是 QuestionComposer 推荐徽标的底色（不是文字色），必须映射 accent-subtle；若映射为 accent，会与徽标文字色 `--dsw-alias-button-info-fill`（同为 accent）重合，只显示纯色方块、看不到「推荐」。
- PRTS §16 全应用实心状态点：DSH 原生实心点靠 `span[class$="_dot"][data-state][aria-hidden="true"]` 的 `::after` 画圆（运行圈是独立 `_spinner` 边框环，`appearance="step"` 是 `_step` 真实边框/勾）；§16 在全应用范围用高特异性 `!important` 恢复容器可见性与 `::after`，颜色走现有 `--dsh-prts-success/warning/danger/fg-off`，覆盖会话列表、悬停卡片（portal）、聊天错误/警告、终端结果、插件管理、审批/待办、恢复卡片等；同时保护侧栏 `[data-dsm-dot]` 蓝点为 accent。注意规则有意不覆盖 `position`（`flex:none` 与官方 StateDot 一致）：TerminalBlock 的 `.runState` 会把点绝对定位在终端 gutter，全局规则已实测保持 `position:absolute`；`aria-hidden="true"` 与 `_dot` 后缀用于排除 ExitCodeBadge/Stats 等无关 `.dot`。生成器 `C:/Users/FOX/AppData/Local/Temp/prts-src/gen-theme.mjs` 已同步修改，改后重跑再生，不手改产物。
- AI 工作流与双模式：`skills/_shared/workflow.md` 是权威完整流程（三种起手式 / 0→8 门禁 / 验证矩阵 / L0–L3 证据分级 / 交付模板）；三个 SKILL 与 `skills/_shared/reference.md` §7 引用它。`docs/ai-css-prompt.md` 两块中文模板由 `<!-- prompt:operate_css -->` / `<!-- prompt:verify_css -->` 标记：Host `/ai-prompt`（默认或 `?mode=operate`）与 `?mode=verify` 分别取块，未知 mode 400 `bad-prompt-mode`；MCP `operate_css`（task 必填）与 `verify_css`（task 可选，默认「全面验证当前激活的样式表并按工作流回报」）。插件 AI 卡片用 `ui.segments` 提供「从零写主题 / 验证现有 CSS」双模式与 3 个审计示例，验证模式空任务可复制，请求 `?mode=verify`。
- `shared/`：随包发布的样式基座，`shared/sync.mjs --check` 会核对源块与产物是否一致。
- `tests/`：四套冒烟（loader / host-api / probe-strict / mcp）+ 八个审计 + `visual-probe.mjs`（CDP 真机探针）。
- `dev/`：开发实例（独立 `DSH_HOME`）、`dsh-alpha`（alpha 版 DSH 的依赖树）。

界面文案一律走 `t(key)`（zh + en 两份词典，少一份 `i18n verified` 会红）；内容（属性字典）走
`content(中文)`。

---

## 3. 预览块：现在的行为与契约

### 3.1 结构：v4 已经换掉（2026-10-27）

> **这一节描述的是 v3。** v4 把预览块重写成了一个组件（`PreviewBlock`）：状态、绘制、测量、
> 强制态都在它里面，行只交数据；控件全部来自 `ui.*`（28px 档）；行内与全屏是同一棵树。
> 结构与时序见 [预览块 v4](./preview-v4.md) §3 / §7，布局与实测数字见同文 §8。
> **3.2 的四条规则仍然成立**（它们是用户拍板的行为，不是实现），锚点从 `paintPreview` 改到了
> `paintModelInto` / `clampPan` / `applyCanvasFit`。

v4 之后值得记的三件事：

- 重画由 `model.key`（模型指纹）驱动，尺寸与主题由 `ResizeObserver` / 无关；`previewSignature`
  那个模块级字符串已经删掉。
- 芯片按选择器推导（`previewChipsFor`）：选择器里没有的状态不提供 —— 以前点了是空操作。
- 面板是「预览固定 + 正文滚」，高度是量出来的：面板上限 520、正文下限 84（见 v4 §8）。

### 3.2 四条已经定死的规则

| 规则 | 为什么（用户的词） | 实现锚点 |
| --- | --- | --- |
| 组件按**页面实测宽度**排版，窗格只裁不滚 | 「不要改变组件大小」 | `paintModelInto` 里 `box.style.width = model.width + 'px'`；窗格 `overflow:hidden` |
| 默认**居中**；比窗口大的向两边对称溢出 | 「默认居中」 | `.dshCc_previewViewport{display:flex;justify-content:center}` |
| 拖动**两块一起走**（一份平移量） | 「拖动一个另一个也移动」 | `PreviewBlock` 的 `panRef`（单个 `{x,y}`）→ `applyCanvasPan` 写进每个 `[data-pane]`；`clampPan` 夹住边界 |
| `page` 档底色 = 组件在页面上的那层底 | 「明明在对话里有背景，预览里没有」 | `pageBackdropOf()` → `--dshCc-page-backdrop` |

另外两条容易被问到的：

- **窗格没有自己的底板**（`.dshCc_canvas .dshCc_previewBox{background:transparent}`）：窗格就是画布的
  可见部分。历史上来回改过三次（有底板 → 无 → 有 → 无），**最新结论是无**，理由：底板会把图案洗成 42%，
  看着像「组件的背景」。
- **「适应」只缩显示**（`scale(k)`，`k = min(1, 窗宽/样本宽, 窗高/样本高)`，不重排不改尺寸），默认关。

### 3.3 数据流（改之前先看这三处）

1. `previewModel({ rule, css, baselineCss, index, exclusions })`：命中、目标、排除、合成、芯片适用范围、
   诊断、样本键。**纯函数**（只读 DOM），在 `PreviewBlock` 里 `useMemo`，换规则/改表/换命中才重算。
2. `paintModelInto(root, { model, rule, css, compare, pseudos })`：克隆 + 冻结计算样式 + 写样本层宽度
   + 量页面底色。由 `useLayoutEffect` 调，依赖是 `model.key`。它只碰 DOM、不碰 React，测试直接驱动它。
3. `applyCanvasPan(root, pan)` / `applyCanvasFit(root, fit)`：`translate(...) scale(...)` 写进每个
   `[data-pane]`，比例来自 `surface.dataset.fit`。**不经过 React state**（一次 pointermove 一次渲染
   会把样本重画）。测量由 `ResizeObserver` 驱动，窗口/容器变宽变窄都会重算。

## 4. 这一轮踩过的坑（按代价排序）

1. **菜单/浮层被祖先裁掉**：`.dshCc_shell{overflow:hidden}` + 有 `transform` 的祖先会让 `position:fixed`
   的菜单既定位错又被裁。结论：**插件自己的菜单走 popover（top layer）**。
2. **`Object.keys(Map)` 永远空**：动效检测第一版这么写的，五条断言里两条直接不报，是测试抓住的。
3. **`data-glass` 打错了元素**：标在内层样本容器上，CSS 却选外层框，真机上读到 `undefined`，等于没做。
4. **平移量按窗格存 vs 一份**：用户先后要过「分开拖」和「一起拖」，实现跟着翻过一次。**最新是一份**；
   要改回分开，只需把 `panRef` 换成 `{current:{x,y},modified:{x,y}}` 并让 `applyCanvasPan` 按
   `data-pane` 取值。
5. **令牌量在 `:root` 上是空的**：`--dsh-material-*` 定义在 `body` 上，`:root` 量不到 —— 别据此断定
   令牌缺失。
6. **`npm` 链卡死**（见第 1 节第 2 条）。

---

## 5. 还没做 / 需要拍板

| 事 | 现状 | 备注 |
| --- | --- | --- |
| 发 **0.13.0** | ✅ 已发（tag `v0.13.0`，npm + GitHub Release 由 `publish.yml` 走 OIDC） | 内容：预览块 v4、拾取修复、预览画布、v2/v3、元素诊断、问题检测页、查找跳转修复、aurora 主题优化 |
| 发 **0.13.1** | ✅ 已发（2026-11-29）—— host 半修 DSH 0.2.2 上宿主接口 503（围栏换代），3081 上已验 | 装完**要重启 dsh**；判别见 [兼容性 · 失效模式的判别](./compat.md) |
| 预览块 v4 的收尾 | ✅ 代码、测试、审计、真机量测、发版都已完成 | 下次动它之前先读 [预览块 v4](./preview-v4.md) §8 的量测数字 |
| `适应` 是否默认开 | 默认**关**（先看真实大小） | 用户可能想要「一打开就看全」；`PreviewBlock` 里 `useState(false)` → `true` 即可 |
| 对比模式左半边空态 | 只有改过之后才有样本，否则显示「还没改动」 | 用户截图问过一次「为什么左半边是空的」 |
| 问题检测页的文档 | `docs/editor.md` 已写「问题检测」三节 | 页面本身的截图/行号脚本没做 |
| `--dshCc-canvas-ink` 浓度 | 10% 黑 | 用户提过棋盘可能太扎眼，可调一个 `color-mix` 比例 |
| 探针里量到 2 个 `.dshCc_row` | 未查明（与 v4 无关，插件只注册一次） | 见 [预览块 v4](./preview-v4.md) §12 的残留观察 |

---

## 6. 交付记录（预览块这条线）

```
fa51736 docs(preview)  为什么会被裁切 + 适应 + 不选中文字
c0a47c4 feat(preview)  「适应」开关 + 画布不选中文字
840276a docs(preview)  v3 三条（默认居中 / 一起拖 / 身后那层底）
b690cef feat(preview)  默认居中、两块一起拖、组件身后那层页面底
5ec0634 docs(preview)  布局树与高度口径按 v2 重写
c839fa0 feat(preview)  v2：固定 180px 视口、提示区上移、顺序重排
4f6c364 docs(preview)  组件不压缩、窗格只裁不滚
db4fbdb feat(preview)  组件不再被压缩
bf97979 docs(preview)  窗格就是画布
efe1f1e fix(preview)   窗格就是画布（去掉底板）
599f6c8 docs(preview)  平移量按窗格记（后被改回一份）
24084d0 feat(preview)  全屏左右分开拖（后被改回一起拖）
```

# dsh-custom-css

[English](./README.en.md) | **中文**

<!-- Hero：徽章与色彩取自图标渐变的四个停靠点（绿 #257b56 / 青 #257083 / 蓝 #3156af / 紫 #6048bb）。
     图标走 jsDelivr 镜像而不是仓库内相对路径 —— 本机网络把 raw.githubusercontent.com
     解析到非公网地址，而 GitHub 渲染仓库内图片用的正是该域名，相对路径的图在本地打不开；
     图标本体仍在 assets/ 下，两处内容一致。
     下载量徽章暂缺：npm 的 downloads API 对刚发布的包要等约一天才有数据
     （实测此刻返回 404），届时可补 https://img.shields.io/npm/dw/dsh-custom-css 。

     ── 自动维护的三行 ──
     下面有三行由 npm run compat:update 写回，改版式时**请保留行首特征**，否则脚本会打印
     「找不到锚点」而不是猜着改：那颗 DSH 徽章、概览里的「- 兼容：DSH 」、安装一节的
     「**前置**：DSH 」。另外「### 验证矩阵」那一节也是它维护的（表格 + 表格后的说明段）。

     ── 本文只做落地页 ──
     细节都在 docs/ 下，见「文档」那一节。往这里加长内容之前先想想该不该进 docs/。 -->
<div align="center">
  <img src="https://cdn.jsdelivr.net/gh/FOX4096/dsh-custom-css@main/assets/icon.svg" width="88" height="88" alt="dsh-custom-css 图标：深色渐变圆角方块 + 白色花括号与三条声明行"><br /><br />
  <b style="font-size: 1.15em;">不会写 CSS，也能让 DSH 换个样子；会写 CSS，还能更顺手。</b><br />
  <b>一键主题 · 零代码壁纸 · 官方组件预览 · 实时 CSS 编辑器 · 可选 MCP 让 AI 帮你调</b><br /><br />
  <a href="https://github.com/FOX4096/dsh-custom-css/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/FOX4096/dsh-custom-css/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/FOX4096/dsh-custom-css/releases"><img alt="release" src="https://img.shields.io/github/v/release/FOX4096/dsh-custom-css?label=release&amp;color=3156af"></a>
  <a href="https://www.npmjs.com/package/dsh-custom-css"><img alt="npm version" src="https://img.shields.io/npm/v/dsh-custom-css?color=3156af"></a>
  <a href="https://www.npmjs.com/package/dsh-custom-css"><img alt="npm unpacked size" src="https://img.shields.io/npm/unpacked-size/dsh-custom-css?color=6048bb"></a>
  <a href="https://github.com/FOX4096/dsh-custom-css/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/FOX4096/dsh-custom-css?color=3156af"></a>
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-yellow.svg"></a>
  <a href="https://github.com/topics/dsh-plugin"><img alt="插件生态：GitHub topic dsh-plugin" src="https://img.shields.io/badge/插件生态-topic%20dsh--plugin-4d6bfe"></a>
  <a href="https://dshfind.com/zh/plugins/FOX4096/dsh-custom-css"><img alt="收录于 dshfind" src="https://dshfind.com/api/badge/FOX4096/dsh-custom-css?lang=zh"></a><br /><br />
  <a href="https://www.npmjs.com/package/@deepseek-ai/dsh?activeTab=versions"><img alt="支持的 DSH 版本：0.0.1-rc.1 ~ 0.4.1-alpha.2（接口契约断言，63 个版本）；其中 0.1.2-rc.1 与 0.1.5-rc.1 与 0.2.0-rc.2 与 0.4.0-rc.1 已真机验证" src="https://img.shields.io/badge/DSH-0.0.1--rc.1_0.4.1--alpha.2_%28asserted%29-4d6bfe"></a><br /><br />
  <img alt="即时生效" src="https://img.shields.io/badge/-即时生效-257b56"> <img alt="DevTools 编辑器" src="https://img.shields.io/badge/-DevTools_编辑器-257083"> <img alt="键入补全" src="https://img.shields.io/badge/-键入补全-3156af"> <img alt="规则面板" src="https://img.shields.io/badge/-规则面板-6048bb"> <img alt="格式校验" src="https://img.shields.io/badge/-格式校验-257b56"> <img alt="声明模板" src="https://img.shields.io/badge/-声明模板-257083"> <img alt="元素拾取器" src="https://img.shields.io/badge/-元素拾取器-3156af"> <img alt="多文件管理" src="https://img.shields.io/badge/-多文件管理-6048bb"> <img alt="明暗自适应" src="https://img.shields.io/badge/-明暗自适应-257b56"> <img alt="属性字典" src="https://img.shields.io/badge/-属性字典-257083"> <img alt="历史版本" src="https://img.shields.io/badge/-历史版本-3156af"> <img alt="查找替换" src="https://img.shields.io/badge/-查找替换-6048bb"> <img alt="撤销重做" src="https://img.shields.io/badge/-撤销重做-257b56"> <img alt="规则大纲" src="https://img.shields.io/badge/-规则大纲-257083"> <img alt="自定义壁纸" src="https://img.shields.io/badge/-自定义壁纸-6048bb"> <img alt="实时预览" src="https://img.shields.io/badge/-实时预览-257083"> <img alt="令牌管理" src="https://img.shields.io/badge/-令牌管理-3156af"> <img alt="效果预设" src="https://img.shields.io/badge/-效果预设-6048bb"><br /><br />
  <b>三套主题，开箱即用</b>：PRTS 终端（新装默认）、Acrylic 亚克力、Aurora Nexus —— 文件下拉里切换即换肤，不用写一行 CSS。<br />
  <b>零代码壁纸</b>：选一张本机图片或贴 URL，界面浓度、明暗、轮换、模糊、角落时钟都用滑杆调。<br />
  <b>官方组件预览</b>：21 个官方组件静态样本（Button / Input / Switch / Tag / Tooltip / 工具卡 / Markdown / JsonTree 等），带搜索和分组跳转，一眼核对当前皮肤。<br />
  <b>会写 CSS 更顺手</b>：DevTools 级编辑器（行号、补全、规则面板、格式校验、查找替换、历史版本），样式表就是 <code>~/.dsh/custom-css/</code> 下的普通 <code>.css</code> 文件，保存即生效，不用重启也不用构建。<br />
  <b>AI 也能帮你调</b>：可选 MCP 服务 <code>custom-css</code> 提供 9 个工具与 <code>operate_css</code> 提示词，Agent 可直接读写样式表、壁纸与设置；DSH 提供 mcpManager 时自动启用。
</div>

**dsh-custom-css** 是 DSH Web GUI 的「界面工作台」：一键换主题、不写 CSS 换壁纸、预览官方组件；想深入时，在 **设置 → 通用** 里直接写 CSS，保存即生效。所有样式都是宿主磁盘上的真实 `.css` 文件。

![演示：PRTS 终端 → Acrylic 亚克力 → Aurora Nexus → 实时 CSS 编辑器](./media/demo.gif)

### 它长什么样

| PRTS 终端（新装默认 · 深色） | Acrylic 亚克力（浅色） | Aurora Nexus（浅色） |
| --- | --- | --- |
| ![PRTS 终端主题](./media/screenshots/prts-terminal.png) | ![Acrylic 亚克力主题](./media/screenshots/acrylic.png) | ![Aurora Nexus 主题](./media/screenshots/aurora-nexus.png) |

| 实时 CSS 编辑器（设置 → 通用） | 插件详情页：自定义壁纸 / 壁纸设置 / 官方组件预览 |
| --- | --- |
| ![实时 CSS 编辑器](./media/screenshots/editor.png) | ![插件详情页](./media/screenshots/plugin-detail.png) |

| 壁纸设置：轮换 / 遮罩 / 模糊 / 角落时间 | 官方组件预览：21 个静态样本，带搜索与分组跳转 |
| --- | --- |
| ![壁纸设置](./media/screenshots/wallpaper-settings.png) | ![官方组件预览](./media/screenshots/component-gallery.png) |

| 让 AI 帮你调：写下想法或点示例，复制提示词给 AI（终端绿 / 护眼暖色 / 磨砂侧栏 / 圆角按钮 / 更大字号） |
| --- |
| ![让 AI 帮你调](./media/screenshots/ai-prompt.png) |

> 截图与演示来自本仓库的开发实例（独立 `DSH_HOME`、DSH 0.4.0-rc.1 + 本插件 0.14.1），真实界面，未做合成。

- npm：[`dsh-custom-css`](https://www.npmjs.com/package/dsh-custom-css)（2026-09-13 首发，当前版本见上方徽章）
- 收录：[dshfind 插件超市 → 皮肤主题](https://dshfind.com/zh/plugins/FOX4096/dsh-custom-css)（徽章与展示卡由 dshfind 提供，`/api/badge` 与 `/api/card`）
- 兼容：DSH `0.1.2-rc.1` ~ `0.4.0-rc.1` 已真机验证；接口契约断言覆盖 `0.0.1-rc.1` ~ `0.4.1-alpha.2`（共 63 个版本）；`npm run compat` 可复跑（见「兼容性」）
- 许可：MIT
- 形态：DSH profile 插件（host 半 + 浏览器半），无构建步骤，`lib/*.js` 即产物
- 反馈：用过之后想说什么都可以 —— [Bug 报告 / 功能建议 / 使用反馈](https://github.com/FOX4096/dsh-custom-css/issues/new/choose)，或去 [dshfind 详情页](https://dshfind.com/zh/plugins/FOX4096/dsh-custom-css) 点「好用 / 不推荐」。

<details>
<summary>dshfind 展示卡（440×200）</summary>

[![dshfind](https://dshfind.com/api/card/FOX4096/dsh-custom-css?lang=zh)](https://dshfind.com/zh/plugins/FOX4096/dsh-custom-css?ref=badge)

</details>

---

## 装

**前置**：DSH `0.1.2-rc.1` ~ `0.4.0-rc.1`（**已真机验证**；接口契约断言覆盖 `0.0.1-rc.1` ~ `0.4.1-alpha.2`，见「兼容性」），Node.js ≥ 20、pnpm ≥ 10。

```bash
# 1) 装进 profile
dsh plugin --profile web add dsh-custom-css

# 2) 让它真的被加载：把包名加进 profiles/web/package.json 的 dsh.profile.bundles
#    "dsh": { "profile": { "bundles": [ ..., "dsh-custom-css" ] } }

# 3) 重启 GUI（重开会话不够，进程内模块缓存是旧的）
```

**两步缺一不可**：只装不列进 `bundles` → 那一行不出现且没有报错；只写 `bundles` 不装 → 启动直接失败。

首次启动（`custom-css` 目录里还没有样式表）会自动装上 **PRTS 终端** 主题并设为当前表；已有 `custom.css` 或历史浏览器缓存不会被动到。

装完打开 **设置 → 通用**，滚到「外观」下方的 **自定义 CSS**，写：

```css
[data-dockkit-strip] {
  background-color: var(--dsw-alias-bg-layer-1);
  border-radius: var(--dsw-radius-sm);
}
```

不想抄类名就点 **[拾取元素]** 在界面里点你要的东西。

- 换 GitHub 源、本机 `link:` 开发安装、卸载、换版本 → [安装](./docs/install.md)
- **装错了**：每个症状对应哪一步漏了 → [安装 · 装错了](./docs/install.md#装错了症状与原因)

## 三套精选主题，开箱即用

| 主题 | 气质 | 适合谁 |
| --- | --- | --- |
| **PRTS 终端**（`prts-terminal.css`，新装默认） | 方舟 / 终端 / 档案纸双主题，136 个 alias + 23 个 specific 全覆盖 | 想要硬朗、清晰、有辨识度的界面 |
| **Acrylic 亚克力**（`acrylic.css`） | 渐变壁纸 + 半透明玻璃 + 背景模糊 | 想要通透、有氛围的桌面感 |
| **Aurora Nexus**（`aurora-nexus.css`） | 编辑排印 + 棱镜玻璃 + 克制动效 | 想要温柔、精致、低干扰的深浅双主题 |

三套都随仓库 / npm 包分发，样式表可在自定义 CSS 文件下拉里直接切换；更多说明见 [`examples/README.md`](./examples/README.md)（[English guide](./examples/README.en.md)）。

## 用命令让 AI 仿网页 / 组件库（Skills）

安装后，在 DSH 会话里可以直接输入这些命令（需要当前 DSH 支持 `skills` 服务；旧宿主可把包内 `skills/` 手动放进 `~/.dsh/skills/`）：

- `/dsh-css-from-web 参考 shadcn/ui 的配色和圆角，做一套浅色主题` —— 组件库或任意网页 URL 都行；
- `/dsh-css-from-image` —— 粘贴一张界面截图或参考图；
- `/dsh-css-theme 把界面改成护眼暖色` —— 按描述写/改主题。

技能会让 AI 用自己可用的网页 / 截图能力读取真实参考，按 DSH 的 `--dsw-*` 令牌写**原创 CSS**；接了 `custom-css` MCP 工具就直接写入新表，没有就给你完整 CSS 粘贴。三个技能都先读 [AI CSS 完整工作流](./skills/_shared/workflow.md)（起手式对照、0→8 阶段门禁、验证矩阵、L0–L3 证据分级），插件「让 AI 帮你调」卡片也支持「从零写主题 / 验证现有 CSS」双模式。插件本身不抓网页。详见 [命令式 AI 技能](./docs/skills.md)。

## 文档

按「想做什么」找，完整索引在 [`docs/index.md`](./docs/index.md)。

| 我在… | 看这些 |
| --- | --- |
| **刚装上** | [安装](./docs/install.md) · [三分钟上手](./docs/getting-started.md) · [已知坑](./docs/known-issues.md) |
| **换张背景图（不写 CSS）** | [自定义壁纸](./docs/wallpaper.md) —— 入口在插件详情页里 |
| **写样式** | [编辑器](./docs/editor.md) · [元素拾取器](./docs/picker.md) · [规则面板](./docs/rule-panel.md) · [格式校验](./docs/validation.md) · [控件](./docs/controls.md) |
| **改插件** | [开发](./docs/development.md) · [UI 组件库](./docs/ui-kit.md) · [测试与巡检](./docs/testing.md) · [设计一致性](./docs/design-tokens.md) · [仓库结构](./docs/repo-map.md) · [命名表](./docs/naming.md) |
| **排查问题** | [已知坑与已知限制](./docs/known-issues.md) · [兼容性](./docs/compat.md) · [host 侧文件接口](./docs/api-host.md) |
| **看预览与令牌** | [预览块](./docs/preview.md) · [令牌管理](./docs/token-manager.md) · [效果预设](./docs/presets.md) |
| **让 AI 改样式** | [AI CSS 完整工作流](./skills/_shared/workflow.md) · [AI 操作 CSS 提示词](./docs/ai-css-prompt.md) —— `operate_css` 写主题 + `verify_css` 只读验证双模板、MCP 工具工作流、验证矩阵与证据分级（中文 + English） |

另有可直接导入的示例：[`examples/acrylic.css`](./examples/acrylic.css) —— 完整的亚克力皮肤（渐变壁纸 + 玻璃面板 + 背景模糊，2026-01-02 已补 Tag/深色分页/画廊工具条的组件预览兼容）；[`examples/prts-terminal.css`](./examples/prts-terminal.css) —— PRTS 终端（**全覆盖**，约 985 行：136 个 `--dsw-alias-*` + 23 个 `--dsw-specific-*` 映射到 prts-design v0.1.41 语义令牌，外加 PRTS 字体栈 / 方角按钮 / 侧栏随主题：浅色档案纸白底深字、深色才用终端深色 chrome / 1px 描边输入与面板；§10 再用 role / aria / data-slot 等稳定钩子做**组件级覆盖**：链接、开关、导航与页签、键帽、标题与 hero 展示字、分隔线、复选/单选、标签/徽标、卡片与外观选择卡、下拉触发器、菜单与列表选项；§11 给自有扩展组件库 dshUi_* / dshCc_* 的按钮、分段控件、下拉触发器、输入框与滑块套同一套 PRTS button / form / seg 规格（滑块用 appearance:none 重画为 4px line-strong 轨道 + 16px 方角 accent 滑块）；自有代码编辑器改为外层 inset 框 + 内层透明对齐并隐藏输入层滚动条，用户消息气泡改用可见的 accent-soft 淡青底；§12 补官方 Tag/Pill 的方角与 600 字重，颜色仍走 tone 令牌；§13 给官方设置页模块级按钮（模型保存/取消/添加、Agent 预设帮助按钮、SettingsForm 保存按钮）补 600 字重，辅助模型下拉触发器与 SettingsForm/ModelSelect 的 `_select` 触发器统一成 surface 底 + 1px PRTS 线 + 方角 + 600；§14 官方快捷键弹层的搜索框合成单层 PRTS 方角输入（外框 surface + 1px 线，内部 input 透明无边框）；§15 官方 Tooltip 改 PRTS 反色提示（方角、md 阴影，浅色深底浅字/深色浅底深字；内部 kbd 键帽按反色前景混出半透明底/描边，并清掉 ShortcutKeys joined 组实底与 + 分隔符背景，避免整组快捷键变成白块）；§2b 把 bg-base/bg-layer-1/bg-layer-2/bg-module-platform 四个令牌降到 body 级，自定义壁纸按「界面浓度」重算的 html body 规则可覆盖，PRTS 主画布不再遮住壁纸；§10 原生 Switch 仅匹配 class 含 _switch 的轨道并用 inset 环，不误染带 role=switch 的普通按钮、不挤掉滑块 2px 内边距）；
想学怎么写就看 [`examples/showcase.css`](./examples/showcase.css)（60 行的最小示例）。
两者都由 [`examples/README.md`](./examples/README.md) 导览。

## 兼容性

插件与 DSH 的耦合面是刻意做窄的，所以它跨版本比多数插件活得久：**浏览器半在运行时一个 `@deepseek-ai/*` 模块都不 require**（只通过 `dsh.client.inject` 声明可用 id、并从 Context 取 `slots` 服务），host 半只挂 HTTP 路由。真正依赖的平台契约只有四条，全部记在 [`compat.json`](./compat.json)，由 `npm run compat` 逐个版本断言：

| 契约点 | 内容 |
| --- | --- |
| 槽位 | `settings.general.item`（`@deepseek-ai/dsh-client-ui-settings-general` 里 `GeneralSection` 渲染的那个 seat） |
| 声明的模块 id | `@deepseek-ai/dsh-client-ui-settings`、`@deepseek-ai/dsh-client-ui-settings-general` |
| 需要的服务 | 仅 `slots` |
| 运行时 require | 零 |

### 验证矩阵

| DSH 版本 | 验证方式 | 结论 |
| --- | --- | --- |
| `0.4.0-rc.1` | 真机运行（2027-01-01，本机全局 DSH 0.4.0-rc.1）：独立 DSH_HOME 的开发实例（端口 3081），node tests/visual-probe.mjs --open-settings --sel .dshCc_row --shot → 设置 → 通用 的「自定义 CSS」行正常渲染（行内文本『自定义 CSS custom.css 拾取元素 查找 更多操作』、状态『已保存』），宿主 list/read 接口正常。 | 通过 |
| `0.2.0-rc.2` | 真机运行：本机日常在用的实例（生产 profile `web`，插件以 `link:` 装入并实际渲染设置行）。实测 host 路由 `GET /list`、`GET /read`、`GET /history` 全部 200，返回的正是磁盘上的样式表与历史快照 | 通过 |
| `0.1.5-rc.1` | 真机运行（本仓库开发环境） | 通过 |
| `0.1.2-rc.1` | 真机运行：独立 `DSH_HOME` 起实例，`/dsh-custom-css/list`、`/write`、`/read` 全部 200 且文件确实落盘 | 通过 |
| `0.0.1-rc.1` ~ `0.4.1-alpha.2`（共 63 个） | 接口契约断言（`npm run compat` 解包该版本的 settings 包，核对槽位与 id） | 通过 |

`npm run compat` 需要网络（要拉各版本的包），所以本地 `npm test` 保持离线可跑；CI 里单跑一档。

上表由 `npm run compat:update` 自动维护（GitHub Actions 每 6 小时检查一次 DSH 是否更新，有新版本就重新断言并提交这一节）。**上次核对：2027-01-02，当时最新已发布版本 `0.4.1-alpha.2`。**

> **换代时的三种失效模式怎么判别**（症状完全不同）：见 [兼容性](./docs/compat.md#三种失效模式的判别)。

## 已知限制

- 只能**追加** CSS，不能修改内置样式表本身。
- 规则面板只认**顶层**样式规则（`@media` 里的规则照常生效，只是面板编辑不到）。
- 拾取器只能拾取**当前文档**里的元素，跨域 iframe 里拾取不到。
- 壁纸一次只挂**一张**图；来源二选一 —— **上传本机文件**（≤ 32 MiB），或**贴一个 URL**
  （`https://` / `file:///` / `data:image/…`，不下载、直接引用）。它自己会做界面透明，但皮肤若也设了
  那几个 `--dsw-alias-bg-*` 令牌，**皮肤优先**（面板会说明）。

另外五条（含 host 接口不可达时的降级行为、令牌建议为什么可能一个都不给）
在 [已知坑与已知限制](./docs/known-issues.md)。

## 参与

- 想改代码：[CONTRIBUTING.md](./CONTRIBUTING.md)（本地跑起来、硬约束、发版流程）
- 想知道内部怎么转：[开发](./docs/development.md) · [测试与巡检](./docs/testing.md)
- 想直接看效果：[`examples/acrylic.css`](./examples/acrylic.css)（亚克力皮肤） · [`examples/showcase.css`](./examples/showcase.css)（最小示例）
- 用过之后：欢迎在 [Issue 模板选择页](https://github.com/FOX4096/dsh-custom-css/issues/new/choose) 选「使用反馈」留一句（不是 Bug 也可以，一句话就行）；也可以在 [dshfind 详情页](https://dshfind.com/zh/plugins/FOX4096/dsh-custom-css) 点「好用 / 不推荐」。每条都会看；能修的会写进 CHANGELOG，暂时做不了或要缓一缓的会说明原因。
- 安全问题：见 [SECURITY.md](./SECURITY.md) 的私密渠道

改动记录见 [CHANGELOG.md](./CHANGELOG.md)。

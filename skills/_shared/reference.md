# DSH Custom CSS · 共享参考（skills 用）

> 这份文件是 `dsh-custom-css` 技能共享的设计知识与写入规则，不是用户任务。先读完它，再读 [完整工作流](./workflow.md) 并按技能正文执行。参考来源只作设计灵感：写原创 CSS，不整站复制，不声称官方复刻。流程、验证门禁与证据分级以 `workflow.md` 为唯一权威；本文件负责参考读取、令牌映射、DSH 坑与版权边界。

## 1. 读参考

### 网页 / 组件库

- 用当前会话可用的 `web_search`、`web_fetch`、浏览器工具读取真实页面或官方设计令牌文档；不要凭记忆编 URL 或颜色值。
- 优先找该库的官方主题/令牌页（例如 shadcn/ui Themes、Ant Design Design Token、MUI Theme、Bootstrap CSS variables、Arco Design / Element Plus 主题变量）；动态 CSS-in-JS 页面可借助浏览器截图或 computed style；读不到就请用户贴 CSS 变量、样式表片段或截图。
- 记录来源 URL 与日期；被登录、付费墙或反爬挡住时如实说明并请用户提供截图/CSS，不绕过限制。

### 截图 / 图片

- 用视觉能力识别：画布/表面/浮层颜色、主次文本、边框、主色/强调色、圆角、阴影、字体气质（衬线/无衬线/等宽、粗细）、间距密度、明暗主题与状态（hover/focus/disabled/selected）。
- 颜色取近似十六进制（如 `#0f172a`）并说明是视觉估算；不要把图片里的 logo、人物、插画当作可复用素材。

## 2. 提取清单（先列令牌，再写 CSS）

| 维度 | 要抓什么 |
| --- | --- |
| 背景/表面 | 画布、卡片、浮层、输入框、选中项、遮罩 |
| 文本 | 主文本、次文本、弱文本/占位、链接、反白/on-primary |
| 边框 | subtle / default / strong / focus / selected |
| 主色 | primary、hover、pressed、soft/半透明底、danger/success/warning |
| 圆角 | sm / md / lg / xl / panel / pill（全直角就显式写 0） |
| 阴影/层级 | 卡片、弹层、菜单、tooltip |
| 字体气质 | serif/sans/mono、字重、字号层级、字距（不引入未授权字体文件） |
| 状态 | hover/focus/disabled/selected；浅色/深色两套尽量都给 |

## 3. 外部令牌 → DSH 令牌映射（常用起点，写前核对）

> 以下是起点，不是完整清单：DSH 实际令牌以仓库 `examples/prts-terminal.css` / `docs/token-manager.md` / 样式表里已有的 `--dsw-*` 为准；不要编造不存在的令牌名。

| 来源 | 外部令牌 | DSH 令牌 / 钩子 |
| --- | --- | --- |
| shadcn/ui | `--background` | `--dsw-alias-bg-base` |
| shadcn/ui | `--card` / `--popover` | `--dsw-alias-bg-layer-1` / `--dsw-alias-bg-overlay` |
| shadcn/ui | `--secondary` / `--muted` | `--dsw-alias-bg-layer-2`（按语境选） |
| shadcn/ui | `--foreground` | `--dsw-alias-label-primary` |
| shadcn/ui | `--muted-foreground` | `--dsw-alias-label-secondary` / `--dsw-alias-label-tertiary` |
| shadcn/ui | `--border` / `--input` | `--dsw-alias-border-l2`（更弱 `-l1`，更强 `-l3`） |
| shadcn/ui | `--ring` | focus 边框（按组件选择器，如 `--dsw-alias-border-selected`） |
| shadcn/ui | `--primary` | `--dsw-alias-brand-primary` / `--dsw-alias-button-primary-fill` |
| shadcn/ui | `--primary-foreground` | `--dsw-alias-label-on-color` |
| shadcn/ui | `--radius` | `--dsw-radius-md`；`-sm` / `-lg` / `-xl` 按层级 |
| Ant Design | `colorPrimary` | `--dsw-alias-brand-primary` / `--dsw-alias-button-primary-fill` |
| Ant Design | `colorBgLayout` / `colorBgContainer` / `colorBgElevated` | `--dsw-alias-bg-base` / `--dsw-alias-bg-layer-1` / `--dsw-alias-bg-layer-2` 或 `-layer-3` |
| Ant Design | `colorText` / `colorTextSecondary` | `--dsw-alias-label-primary` / `--dsw-alias-label-secondary` |
| Ant Design | `colorBorder` / `colorBorderSecondary` | `--dsw-alias-border-l2` / `--dsw-alias-border-l1` |
| Ant Design | `borderRadius` / `borderRadiusLG` / `borderRadiusSM` | `--dsw-radius-md` / `--dsw-radius-lg` / `--dsw-radius-sm` |
| Ant Design | `colorLink` | `--dsw-alias-link` |
| MUI | `palette.background.default` / `palette.background.paper` | `--dsw-alias-bg-base` / `--dsw-alias-bg-layer-1` |
| MUI | `palette.text.primary` / `palette.text.secondary` | `--dsw-alias-label-primary` / `--dsw-alias-label-secondary` |
| MUI | `palette.divider` | `--dsw-alias-border-l2` |
| MUI | `palette.primary.main` | `--dsw-alias-brand-primary` |
| MUI | `shape.borderRadius` | `--dsw-radius-md` |
| MUI | `palette.mode = dark` | `body[data-ds-dark-theme]` |
| Bootstrap | `--bs-body-bg` / `--bs-body-color` | `--dsw-alias-bg-base` / `--dsw-alias-label-primary` |
| Bootstrap | `--bs-secondary-color` / `--bs-border-color` | `--dsw-alias-label-secondary` / `--dsw-alias-border-l2` |
| Bootstrap | `--bs-primary` / `--bs-border-radius` | `--dsw-alias-brand-primary` / `--dsw-radius-md` |
| Element Plus | `--el-color-primary` / `--el-bg-color` | `--dsw-alias-brand-primary` / `--dsw-alias-bg-base` |
| Element Plus | `--el-text-color-primary` / `--el-border-color` / `--el-border-radius-base` | `--dsw-alias-label-primary` / `--dsw-alias-border-l2` / `--dsw-radius-md` |
| Arco Design | `--primary-6` / `--color-bg-1` / `--color-text-1` | `--dsw-alias-brand-primary` / `--dsw-alias-bg-layer-1` / `--dsw-alias-label-primary` |

规则：令牌定义在 `body`（`html body` 可提高特异性），深色用 `body[data-ds-dark-theme]`；外部库的圆角/阴影/间距按比例换算到 DSH 的 `--dsw-radius-*` 与现有组件尺寸档位，不照搬像素值。

## 4. DSH 原版关键坑（必须遵守）

1. `--dsw-*` 令牌定义在 `body` 上，不在 `:root`；引用 `--dsw-*` 的自定义变量也定义在 `body` / `html body`，否则整条声明静默失效。
2. 用户 CSS 注入在 DSH 内置样式之后，但同特异性顺序不保证；覆盖内置规则用 `!important` 或更高特异性（`html body ...`）。不要用 `*` 全局清 `background` / `backdrop-filter`；不要随手用 `background` / `border` 简写误伤圆角/背景图。
3. CSS Module 类名是构建哈希（如 `hHd-Xa_footArea`、`D8qCfW_primary`），升级会变。优先 `role`、`aria-*`、`data-slot`、`data-tone`、`type` 等稳定钩子；不得已用类名时用 `[class*="_后缀"]`。
4. `:has()` 不能嵌套；只写一层。
5. `position: fixed` 在带 `transform` / `filter` / `perspective` 的祖先内会错位或被裁；不要往设置对话框卡片或滚动画布内部加 fixed 浮层。
6. `backdrop-filter` 要挂在真正有底色的元素上；透明包装层加 blur 无效。
7. `scrollbar-color` 在 Chromium / Edge 会禁用 `::-webkit-scrollbar`；只在 `@supports not selector(::-webkit-scrollbar)` 里给 Firefox 用。
8. 官方 Input 是 `span.wrap > input.input`，外层已有边框/底色；不要再给内层 input 加边框/底色，否则双层框。通用 input 规则要排除 checkbox/radio/range。
9. 推荐徽标底色用 `--dsw-specific-sidebar-nav-item-active-accent`、文字用 `--dsw-alias-button-info-fill`，两者不能映射成同一颜色；`Tag[data-tone="solid"]` 文字用 `--dsw-alias-bg-layer-3`，半透明表面主题要保证实色对比；Tooltip 内 kbd 键帽与提示框底色要有对比。
10. 深浅主题：深色是 `body[data-ds-dark-theme]`；优先语义令牌或 `light-dark()`，不要硬编码白底黑字；检查 hover/focus/disabled 和 `prefers-reduced-motion`，不要隐藏 focus 轮廓。

## 5. 写入与回滚规则

- **有 `custom-css` MCP 工具时**：先 `list_sheets` 看现有表；默认新建 `ai-<名字>.css`（名字用小写字母/数字/连字符）并用 `write_sheet` 写入完整 CSS，不要删除/重命名用户文件。修改已有表前先 `read_sheet`，把返回的 `rev` 作为 `expectedRev` 一起传给 `write_sheet`；若返回 `isError` 且文本为 `rev-conflict`，重新 `read_sheet`、合并改动后再写，绝不盲覆盖。新建表不要传 `expectedRev`（会得到 `not-found`）。只有用户要求时才 `activate_sheet`；需要时可用 `get_wallpaper`/`update_wallpaper`、`get_settings`/`update_settings`。
- **没有 MCP 工具时**：在回复里给出完整、可直接粘贴的 CSS 代码块，告诉用户到 **设置 → 通用 → 自定义 CSS** 新建/选择一个表并粘贴保存（或走 Import）；明确说明你没有直接写盘。不要假装已写入或已激活。
- **回报**：参考来源与提取要点、样式表名、字节数 / rev、是否 active、如何预览与回滚（切回旧表或历史版本）、哪些没有实际验证。
- 不读写 `custom-css` 目录以外的文件，不读取凭据，不把 token/密码/私密路径写进 CSS 或回复。

## 6. 版权、安全与可访问性

- 版权与许可（license）：参考网页/组件库/截图只作**风格灵感**：不整段复制该站 CSS/HTML，不下载或热链其字体、图片、logo、插画；不绕过登录、付费墙、robots 或反爬；回复里写「参考/灵感来自 <名称/URL>」，不要写「官方复刻」或暗示授权。
- 不输入、不输出任何 token、密码、私钥、个人路径；不把用户截图里的隐私信息扩散到 CSS 或回复。
- 可访问性：正文对比度尽量 ≥ 4.5:1（大字 ≥ 3:1）；保留可见 focus 轮廓；尊重 `prefers-reduced-motion`；不要让按钮/输入框/弹层文字与背景融为一体；浅色与深色都检查。
- 性能与稳定：优先令牌与少量组件级规则，不引入大量 `blur`/动画；不覆盖 DSH 的弹层定位与可点击区域；主题是 CSS 文件，可随时切回。

## 7. 验证与完成标准

按 [完整工作流](./workflow.md) 执行三种起手式（从零新建 / 修改现有 / 只读验证）、0→8 阶段门禁、§3 验证矩阵与 §4 证据分级（L0 未验证 / L1 仅静态 / L2 实测 / L3 真实浏览器视觉与反向对照），并按该文件 §7 的交付模板回报。

- 能打开 DSH 时，在插件详情页「壁纸设置」看主题、在「官方组件预览」逐项检查 Button/Input/Switch/Tag/Tabs/Tooltip/卡片/Markdown；不能打开就如实标 L0/L1 并说明未做视觉验证，禁止用「应该/大概」冒充已验证。
- 完成回复至少包含：写入的表名与字节/rev/是否激活（或未写盘 + 完整 CSS 与保存步骤）、参考与设计决策、逐项验证结果与证据等级、未验证项、回滚方式。

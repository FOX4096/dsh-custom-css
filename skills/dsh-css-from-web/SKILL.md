---
name: dsh-css-from-web
description: 按组件库网页或任意网页的视觉风格，为 DSH 生成或改写主题 CSS；当用户用 /dsh-css-from-web，或要求模仿/参考 shadcn/ui、Ant Design、Element Plus、Arco Design、MUI、Chakra UI、Bootstrap、Radix 等组件库或某个网址的配色、圆角、界面风格时使用。
---

# 按网页 / 组件库仿一套 DSH 主题

> 命令：`/dsh-css-from-web`。

先读 `../_shared/reference.md`（相对本技能的资源目录）与 `../_shared/workflow.md`（**唯一权威完整工作流**：起手式对照、0→8 阶段门禁、验证矩阵、L0–L3 证据分级与交付模板）；reference 里的 DSH 坑、外部令牌映射、写入与版权规则全部适用，流程以 workflow 为准。

## 输入

- 用户给了组件库名（如 shadcn/ui、Ant Design、Element Plus、Arco Design、MUI、Chakra UI、Bootstrap、Radix、Tailwind UI 等）或任意网页 URL。
- 如果只有库名：用 `web_search` 找到该库当前的官方站点/设计令牌页面；不要凭记忆编 URL 或颜色值。
- 如果用户说「像这个页面」但没有链接：请用户给出 URL、截图，或页面上的 CSS 变量/样式片段。

## 工作流

> 按 `../_shared/workflow.md` 的 0→8 阶段执行（本技能固定起手式 A/B，参考来源为网页/组件库）。

1. **读取真实参考**：用当前会话可用的 `web_fetch` / 浏览器 / 截图工具打开页面，查看它的主题令牌文档、CSS 变量或实际界面，记录来源 URL 与日期。被登录/付费墙/反爬挡住就停下来说明并请用户提供截图或 CSS，不要猜。
2. **提取设计令牌**：按 reference §2 列出背景/表面、文本、边框、主色、圆角、阴影、字体气质、间距与状态；深浅主题分别记录；颜色取近似十六进制并说明是估算还是页面原值。
3. **映射到 DSH**：按 reference §3 的映射表核对实际 `--dsw-*` 令牌（不要编造）；在 `body` / `html body` 上定义，深色写在 `body[data-ds-dark-theme]`；需要组件级微调时再用稳定钩子（`role`、`aria-*`、`data-slot`、`data-tone`、`type`、`[class*="_后缀"]`）。遵守 reference §4 的 10 条坑。
4. **写文件**：有 `custom-css` MCP 工具时先 `list_sheets`，默认新建 `ai-<库名或页面名>.css` 并 `write_sheet` 写完整 CSS；只有用户要求改已有表时才改，并带上 `read_sheet` 返回的 `expectedRev`，遇 `rev-conflict` 重新读取再合并。没有 MCP 工具时在回复里给完整 CSS + 保存步骤（见 reference §5）。
5. **检查与回报**：按 `../_shared/workflow.md` 的验证矩阵检查对比度、深浅主题、1440/826 窄屏、官方组件（Input/Tag/Tooltip/滚动条/状态点等）与交互，逐项标 L0–L3 证据等级；按交付模板列出参考来源、关键令牌、表名/字节/rev/是否激活（或未写盘说明）、验证证据、未验证项与回滚方法；最多两轮修复。

## 边界

- 只做「风格参考」的原创 CSS：不整站复制 CSS/HTML、图片、字体、logo，不绕过登录/付费墙/反爬，不声称官方复刻。
- 用户的任务可能很大（整站多页面）：先提炼一个统一的设计语言，不逐页照抄；拿不准的地方先问。
- 不要动 `custom-css` 目录以外的文件；不要输出凭据或私密路径。

# 命令式 AI 技能（Skills）

[← 返回 README](../README.md) · [文档索引](./index.md)

`dsh-custom-css` 自带 3 个命令式技能：安装并启用插件后，在 DSH 会话里直接输入斜杠命令，就能让 AI 按组件库网页、任意网页、截图或一句描述来写/改 DSH 主题 CSS。

## 三个命令

| 命令 | 什么时候用 | 示例 |
| --- | --- | --- |
| `/dsh-css-from-web` | 想仿某个组件库或网页的视觉风格 | `/dsh-css-from-web 参考 shadcn/ui 的配色和圆角，做一套浅色主题`；也可把组件库名换成任意网页 URL |
| `/dsh-css-from-image` | 手里有界面截图、设计稿或参考图 | `/dsh-css-from-image` 后粘贴图片（或说明图片风格） |
| `/dsh-css-theme` | 没有参考图，只想按描述写/改主题 | `/dsh-css-theme 把界面改成护眼暖色`、`/dsh-css-theme 侧栏磨砂、按钮圆一点` |

组件库示例：shadcn/ui、Ant Design、Element Plus、Arco Design、MUI、Chakra UI、Bootstrap、Radix、Tailwind UI 等——说库名时由 AI 用 `web_search` 找官方页面，不凭记忆编地址。

## 它是怎么工作的

1. 插件的 host 半在 DSH 提供 `skills` 服务时，用 `ctx.skills.register(...)` 自动注册上面 3 个技能（`source: runtime`，用户与模型都可调用）。旧版宿主没有 `skills` 服务时自动跳过，不影响插件其它功能。
2. 每个技能的正文在包内 `skills/<name>/SKILL.md`；共享知识在 `skills/_shared/reference.md`：参考读取流程、外部组件库令牌到 DSH `--dsw-*` 的映射表、DSH 原版关键坑、写入/回滚、版权与可访问性规则。
3. **插件自己不联网、不抓网页、不看图**：AI 用它自己已有的网页读取 / 浏览器 / 视觉能力分析参考。读不到（登录、付费墙、动态渲染等）时 AI 应如实说明并请你提供截图或 CSS，不绕过限制。
4. AI 按 DSH 令牌写**原创 CSS**：有 `custom-css` MCP 工具时先 `list_sheets`，默认新建 `ai-<名字>.css` 并用 `write_sheet` 写完整 CSS；改已有表必须 `read_sheet` 后带 `expectedRev`，遇到 `rev-conflict` 重新读取合并。没有 MCP 工具时，AI 在回复里给出完整 CSS 与保存步骤，并说明没有直接写盘。
5. 完成后 AI 应回报：参考来源、关键设计令牌、表名/字节/rev/是否激活（或未写盘）、回滚方式与未验证项。

## 装 / 手动安装

- 正常安装插件（npm 或本机 `link:`）后，重启 DSH，让 host 半加载并注册技能；在会话里输入 `/dsh-css-from-` 应能看到候选命令。
- 如果你的 DSH 版本还没有 `skills` 服务，或想手动安装：把本包 `skills/` 下的 `dsh-css-from-web/`、`dsh-css-from-image/`、`dsh-css-theme/` 和 `_shared/` 四个目录复制到 `~/.dsh/skills/`（保持 `<name>/SKILL.md` 与 `../_shared/reference.md` 的相对布局），然后重启会话即可。
- 插件更新后，运行时注册的技能正文会随包更新；手动复制的那份需要你重新复制。

## 边界与已知限制

- **版权**：技能做的是「参考风格灵感」，不是官方复刻：不整段复制网页 CSS/HTML、图片、字体或 logo，不绕过登录/付费墙/反爬，不暗示与参考品牌有授权关系。PRTS / 明日方舟等既有同人主题维持非商用声明。
- **参考质量**：动态 CSS-in-JS 站点、需要登录的页面或低分辨率截图可能读不全；AI 会说明推断局限或请你补截图/CSS。
- **不引入运行时依赖、不发网络请求**：插件仍然只操作 `~/.dsh/custom-css/` 下的 `.css` 文件与壁纸/设置记录（MCP 工具另有既有限制）；参考网页由 AI 自己的工具读取。
- **无 MCP 时**：技能仍可用，只是最后一步变成「给你完整 CSS」，需要你自己到 设置 → 通用 → 自定义 CSS 粘贴或导入。

## 相关

- [AI 操作 CSS 提示词](./ai-css-prompt.md) —— MCP 的 `operate_css` 提示词与 DSH 原版坑清单
- [编辑器](./editor.md) · [自定义壁纸](./wallpaper.md) · [已知坑](./known-issues.md)
- [README 的「用命令让 AI 仿网页 / 组件库」](../README.md#用命令让-ai-仿网页-组件库skills) —— 不想用命令，也可以复制提示词给任意 AI

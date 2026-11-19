# AGENTS · 给本项目的 AI

## 开工
1. 先读 `F:\Document\01-程序\研发控制中心\开工.md`；本项目已在 Fox-Base 登记（标识 `dsh-custom-css`）。
2. 生成并只读上下文：
   ```powershell
   & "F:\Document\01-程序\研发控制中心\fox.cmd" 上下文 --项目 dsh-custom-css --档 精简 --任务 接手
   ```
3. 只读 `00-元.md` 与 `01-必读.md`；细节按 `references/` 读，不要全量遍历知识库。
4. 项目自己的入口先看 [README.md](./README.md) 顶部 5 行状态头与 [docs/handoff.md](./docs/handoff.md)。

## 本项目的硬约束（改了会出事）
- **没有构建步骤**：`lib/client.js` 与 `lib/index.js` 就是产物；别把 `lib/client.js` 当 ESM 引入（`node --check` 可以，`import` 不行）。
- **host 半不热更新**：改 `lib/index.js` 必须重启 dsh；改 `lib/client.js` 只需刷新页面。
- **浏览器半零 `@deepseek-ai/*` require**：界面控件只从 `lib/client.js` 的 `ui` 对象出（`tests/audit-ui.mjs`、`tests/audit-preview-kit.mjs` 守门）。
- **控件只有两档高度**（36 / 28）与固定的圆角/字号阶梯：见 `docs/design-tokens.md`，别自创。
- **界面改动要量不要看**：用 `node tests/visual-probe.mjs` 量几何，别看截图猜。
- **每条修复做反向验证**：把补丁反打回去确认测试会红。

## 禁止
- 改其他项目、删文件、转编码、推送远端、跑未登记的命令。
- 把「已修改」说成「已验证」；没有退出码/输出/截图就是未完成。
- 动 3080 生产实例（验证一律用 `dev/instance.mjs` 的 3081）。

## 收尾
- 跑断言：`node tests/loader-smoke.cjs`、`node tests/host-api-smoke.mjs`、`node tests/probe-strict-smoke.mjs`、`node tests/audit-preview-kit.mjs`、`node shared/sync.mjs --check`（或 `fox.cmd 断言 跑 --项目 dsh-custom-css`）。
- 把新坑/可复用方法写进 `F:\Document\01-程序\研发控制中心\收件箱\`，按 `模板/知识/<类型>.md` 填，`fox.cmd 校验` 0 错误即可。
- 更新 `数据/项目/dsh-custom-css.json` 的「下次先动」与笔记。

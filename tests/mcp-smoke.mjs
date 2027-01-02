#!/usr/bin/env node
/**
 * stdio smoke test for lib/mcp-server.js: real child process, newline JSON-RPC handshake,
 * tools/list and the nine tools against a temporary DSH_HOME. No external dependencies.
 */
import { spawn } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import assert from 'node:assert';

const repo = path.dirname(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')));
const home = await mkdtemp(path.join(tmpdir(), 'dsh-custom-css-mcp-'));
const styles = path.join(home, 'custom-css');
const child = spawn(process.execPath, [path.join(repo, 'lib', 'mcp-server.js')], {
  env: { ...process.env, DSH_HOME: home },
  stdio: ['pipe', 'pipe', 'pipe'],
});
let stderr = '';
child.stderr.on('data', chunk => { stderr += String(chunk); });
let buffer = '';
const pending = new Map();
let nextId = 1;
child.stdout.on('data', chunk => {
  buffer += String(chunk);
  let index;
  while ((index = buffer.indexOf('\n')) >= 0) {
    const line = buffer.slice(0, index); buffer = buffer.slice(index + 1);
    if (line.trim() === '') continue;
    const message = JSON.parse(line);
    const waiter = pending.get(message.id);
    if (waiter !== undefined) { pending.delete(message.id); waiter.resolve(message); }
  }
});
function request(method, params) {
  const id = nextId++;
  const message = { jsonrpc: '2.0', id, method };
  if (params !== undefined) message.params = params;
  child.stdin.write(JSON.stringify(message) + '\n');
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { pending.delete(id); reject(new Error('timeout waiting for ' + method + '; stderr: ' + stderr)); }, 15000);
    pending.set(id, { resolve: (value) => { clearTimeout(timer); resolve(value); } });
  });
}
function notify(method, params) {
  const message = { jsonrpc: '2.0', method };
  if (params !== undefined) message.params = params;
  child.stdin.write(JSON.stringify(message) + '\n');
}
async function call(name, args) {
  const reply = await request('tools/call', { name, arguments: args ?? {} });
  assert.ok(reply.result !== undefined, 'tools/call returns a result: ' + JSON.stringify(reply));
  const text = reply.result.content?.[0]?.text ?? '';
  if (reply.result.isError === true) return { error: text };
  return JSON.parse(text);
}
try {
  const init = await request('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'mcp-smoke', version: '1.0.0' } });
  assert.strictEqual(init.result.protocolVersion, '2025-11-25');
  assert.strictEqual(init.result.serverInfo.name, 'dsh-custom-css');
  assert.deepStrictEqual(init.result.capabilities.tools, {});
  assert.deepStrictEqual(init.result.capabilities.prompts, {});
  notify('notifications/initialized');
  const ping = await request('ping');
  assert.deepStrictEqual(ping.result, {});
  const listed = await request('tools/list');
  assert.deepStrictEqual(listed.result.tools.map(tool => tool.name).sort(), [
    'activate_sheet', 'get_settings', 'get_wallpaper', 'list_sheets', 'read_sheet',
    'set_sheet_enabled', 'update_settings', 'update_wallpaper', 'write_sheet',
  ]);
  const prompts = await request('prompts/list');
  assert.deepStrictEqual(prompts.result.prompts.map(prompt => prompt.name), ['operate_css', 'verify_css']);
  assert.deepStrictEqual(prompts.result.prompts[0].arguments, [{
    name: 'task', description: 'What the user wants changed, in their own words.', required: true,
  }]);
  assert.deepStrictEqual(prompts.result.prompts[1].arguments, [{
    name: 'task', description: 'Optional scope to focus on; defaults to a full verification of the active stylesheet.', required: false,
  }]);
  const prompt = await request('prompts/get', { name: 'operate_css', arguments: { task: '把按钮改圆角' } });
  assert.strictEqual(prompt.result.messages[0].role, 'user');
  const promptText = prompt.result.messages[0].content.text;
  assert.ok(promptText.includes('把按钮改圆角'), 'the task is substituted into the prompt');
  assert.ok(!promptText.includes('{{TASK}}'), 'no placeholder is left behind');
  for (const needle of ['--dsw-*', 'html body', 'scrollbar-color', 'Input', 'expectedRev', 'list_sheets', '起手式', '验证矩阵', '证据等级', 'L0']) {
    assert.ok(promptText.includes(needle), 'the prompt carries DSH guidance: ' + needle);
  }
  assert.ok(!promptText.includes('## 英文提示词'), 'only the Chinese template block is served');
  assert.ok(!promptText.includes('你是 DSH Web GUI 的 CSS 验证工程师'), 'operate_css does not serve the verify block');
  const verifyDefault = await request('prompts/get', { name: 'verify_css' });
  assert.strictEqual(verifyDefault.result.messages[0].role, 'user');
  const verifyDefaultText = verifyDefault.result.messages[0].content.text;
  assert.ok(verifyDefaultText.includes('全面验证当前激活的样式表并按工作流回报'), 'verify_css defaults to a full audit task');
  assert.ok(!verifyDefaultText.includes('{{TASK}}'), 'no placeholder is left behind in verify_css');
  for (const needle of ['验证工程师', '只读', '证据等级', '验证矩阵', '通过/失败/未验证', 'L0']) {
    assert.ok(verifyDefaultText.includes(needle), 'the verify prompt carries: ' + needle);
  }
  assert.ok(!verifyDefaultText.includes('~~~~'), 'the verify fence is stripped');
  const verifyTask = await request('prompts/get', { name: 'verify_css', arguments: { task: '只检查深色对比度' } });
  const verifyTaskText = verifyTask.result.messages[0].content.text;
  assert.ok(verifyTaskText.includes('只检查深色对比度'), 'verify_css substitutes the supplied scope');
  assert.ok(!verifyTaskText.includes('{{TASK}}'), 'no placeholder is left behind with a custom verify task');
  assert.ok(!verifyTaskText.includes('全面验证当前激活的样式表并按工作流回报'), 'a custom task replaces the default');
  const verifyBlank = await request('prompts/get', { name: 'verify_css', arguments: { task: '   ' } });
  assert.ok(verifyBlank.result.messages[0].content.text.includes('全面验证当前激活的样式表并按工作流回报'), 'blank verify task falls back to the default');
  const noTask = await request('prompts/get', { name: 'operate_css', arguments: { task: '   ' } });
  assert.strictEqual(noTask.result, undefined);
  assert.ok(noTask.error.message.includes('task-required'));
  const noPrompt = await request('prompts/get', { name: 'nope', arguments: { task: 'x' } });
  assert.strictEqual(noPrompt.result, undefined);
  assert.ok(noPrompt.error.message.includes('unknown-prompt'));
  const empty = await call('list_sheets');
  assert.strictEqual(empty.dir, styles);
  assert.deepStrictEqual(empty.files, []);
  assert.strictEqual(empty.active, null);
  const written = await call('write_sheet', { name: 'mcp-test.css', css: '.a{color:red}' });
  assert.strictEqual(written.ok, true);
  assert.strictEqual(written.bytes, 13);
  const read = await call('read_sheet', { name: 'mcp-test.css' });
  assert.strictEqual(read.css, '.a{color:red}');
  assert.ok(read.rev !== null);
  const rewritten = await call('write_sheet', { name: 'mcp-test.css', css: '.a{color:blue}' });
  assert.strictEqual(rewritten.ok, true);
  const afterRewrite = await call('read_sheet', { name: 'mcp-test.css' });
  assert.strictEqual(afterRewrite.css, '.a{color:blue}');
  const guarded = await call('write_sheet', { name: 'mcp-test.css', css: '.a{color:green}', expectedRev: afterRewrite.rev });
  assert.strictEqual(guarded.ok, true);
  const afterGuarded = await call('read_sheet', { name: 'mcp-test.css' });
  assert.strictEqual(afterGuarded.css, '.a{color:green}');
  const stale = await call('write_sheet', { name: 'mcp-test.css', css: '.a{color:black}', expectedRev: afterRewrite.rev });
  assert.strictEqual(stale.error, 'rev-conflict');
  const afterConflict = await call('read_sheet', { name: 'mcp-test.css' });
  assert.strictEqual(afterConflict.css, '.a{color:green}', 'a conflicting write leaves the sheet untouched');
  assert.strictEqual(afterConflict.rev, afterGuarded.rev);
  const badRevType = await call('write_sheet', { name: 'mcp-test.css', css: '.a{color:black}', expectedRev: 7 });
  assert.strictEqual(badRevType.error, 'expectedRev-must-be-string');
  const missingGuarded = await call('write_sheet', { name: 'absent.css', css: '.a{color:black}', expectedRev: '0' });
  assert.strictEqual(missingGuarded.error, 'not-found', 'expectedRev requires an existing sheet');
  const history = await readdir(path.join(styles, '.history')).catch(() => []);
  assert.ok(history.length > 0, 'a changed sheet is snapshotted into .history');
  const active = await call('activate_sheet', { name: 'mcp-test.css' });
  assert.strictEqual(active.ok, true);
  const listed2 = await call('list_sheets');
  assert.strictEqual(listed2.active, 'mcp-test.css');
  const off = await call('set_sheet_enabled', { name: 'mcp-test.css', enabled: false });
  assert.deepStrictEqual(off.disabled, ['mcp-test.css']);
  const on = await call('set_sheet_enabled', { name: 'mcp-test.css', enabled: true });
  assert.deepStrictEqual(on.disabled, []);
  const badName = await call('write_sheet', { name: '../evil.css', css: 'x' });
  assert.strictEqual(badName.error, 'bad-name');
  const tooLarge = await call('write_sheet', { name: 'big.css', css: 'x'.repeat((1 << 20) + 1) });
  assert.strictEqual(tooLarge.error, 'too-large');
  const missing = await call('read_sheet', { name: 'none.css' });
  assert.strictEqual(missing.error, 'not-found');
  const paperEmpty = await call('get_wallpaper');
  assert.strictEqual(paperEmpty.absent, true);
  const paperSet = await call('update_wallpaper', { patch: { image: 'https://example.test/a.png', transparent: 20 } });
  assert.strictEqual(paperSet.record.transparent, 20);
  const paperGet = await call('get_wallpaper');
  assert.strictEqual(paperGet.record.image, 'https://example.test/a.png');
  const settingsSet = await call('update_settings', { patch: { mask: 5 } });
  assert.strictEqual(settingsSet.record.mask, 5);
  const settingsGet = await call('get_settings');
  assert.strictEqual(settingsGet.record.mask, 5);
  const badPatch = await call('update_settings', { patch: [] });
  assert.strictEqual(badPatch.error, 'bad-patch');
  assert.strictEqual(stderr, '', 'server writes no stray stderr: ' + stderr);
  console.log('mcp-smoke: OK — initialize/ping/tools/list (9 tools)/prompts/list (operate_css, verify_css)/prompts/get (operate task substituted + verify default/custom task, DSH pitfalls), write/read/list/activate/toggle, expectedRev match/conflict, snapshot, records, bad-name/too-large/not-found/bad-patch rejected');
} finally {
  child.stdin.end();
  child.kill();
  await rm(home, { recursive: true, force: true });
}

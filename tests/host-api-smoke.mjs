#!/usr/bin/env node
/**
 * Host-half smoke test for dsh-custom-css.
 *
 * Mounts the plugin's route on a fake `webServer`, drives it with fake
 * requests, and asserts the file API plus its security boundaries — all
 * without a running DSH:
 *
 *   node tests/host-api-smoke.cjs
 */
import { Readable } from 'node:stream';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import assert from 'node:assert';

const home = await mkdtemp(path.join(tmpdir(), 'dsh-custom-css-'));
process.env.DSH_HOME = home;
const stylesDir = path.join(home, 'custom-css');

/** Route registration captured from the plugin body. */
let route;
/** Fence verdict the fake Connection service returns for the next request. */
let fenceVerdict;
/**
 * What every `effect()` handed back, so the test can dispose the plugin the way dsh does.
 *
 * Not bookkeeping for its own sake: the plugin starts a filesystem watcher in an effect, and on
 * Windows a watcher whose directory has been deleted keeps the process alive — this suite
 * removes its temporary home at the end, so without running these the process never exits (it
 * printed its OK line and then hung, which is how this was found).
 */
const effectCleanups = [];

/** The DSH release the fake composition claims to run under (see the `/about` assertions). */
const fakeRelease = { version: '0.2.1-rc.2', commit: 'abc1234' };

const mcpRegistrations = [];
const skillRegistrations = [];
const effect = (register) => {
  const cleanup = register();
  effectCleanups.push(cleanup);
  return () => cleanup?.();
};
const ctx = {
  inject(services, body) {
    if (services.length === 1 && services[0] === 'skills') {
      body({
        effect,
        skills: {
          register(skill) {
            skillRegistrations.push(skill);
            return () => { skill.disposed = true; };
          },
        },
      });
      return;
    }
    if (services.length === 1 && services[0] === 'mcpManager') {
      body({
        effect,
        get(name) {
          if (name !== 'mcpManager') return undefined;
          return {
            register(name, entry) {
              mcpRegistrations.push({ name, entry });
              return () => { mcpRegistrations.disposed = true; };
            },
          };
        },
      });
      return;
    }
    assert.deepStrictEqual(services, ['webServer'], 'the plugin mounts on webServer');
    body({
      effect,
      webServer: {
        register(registration) {
          route = registration;
          return () => {};
        },
      },
    });
  },
  get(name) {
    // The DSH release the composition runs under. `/about` reports it so a bug report can say which
    // release broke something — the browser half has no way to learn it on its own. A canned answer
    // here is enough: what matters is that the plugin asks for the RIGHT service by name.
    if (name === 'clientModules') return { release: fakeRelease };
    if (name !== 'connection') return undefined;
    return { requestRejection: () => fenceVerdict };
  },
};

const { apply, setLauncher, isWatchedSheetName, wallpaperPathFor } = await import('../lib/index.js');

/** Spy launcher: the real one would spawn an editor window during the test. */
const launched = [];
setLauncher(full => {
  launched.push(full);
});

// `watch: false`: this suite deletes its temporary home at the end, and a directory watcher
// whose directory is gone keeps a Node process alive on Windows (see `effectCleanups`).
// The watcher itself is a doorbell for the browser half's poll — nothing here depends on it, and
// its own logic (coalescing, name filtering, dispose) is asserted in `tests/watch-smoke.mjs`.
apply(ctx, { watch: false });

assert.ok(route !== undefined, 'the plugin must mount a route');
assert.strictEqual(route.kind, 'prefix');
assert.strictEqual(route.path, '/dsh-custom-css');
assert.strictEqual(mcpRegistrations.length, 1, 'the optional MCP server registers once with mcpManager');
assert.strictEqual(mcpRegistrations[0].name, 'custom-css');
assert.strictEqual(mcpRegistrations[0].entry.transport, 'stdio');
assert.strictEqual(mcpRegistrations[0].entry.command, process.execPath);
assert.ok(String(mcpRegistrations[0].entry.args?.[0]).endsWith('mcp-server.js'), 'the registration launches lib/mcp-server.js');
assert.strictEqual(mcpRegistrations[0].entry.env.DSH_HOME, path.dirname(stylesDir), 'the child gets the same DSH_HOME as this host');
assert.strictEqual(mcpRegistrations[0].entry.toolCallTimeoutMs, 30000);

// The three command-triggered AI skills bundled in skills/ are registered through ctx.skills.
assert.strictEqual(skillRegistrations.length, 3, 'the plugin registers its three command-triggered skills');
assert.deepStrictEqual(
  skillRegistrations.map(skill => skill.name),
  ['dsh-css-from-web', 'dsh-css-from-image', 'dsh-css-theme'],
  'skill names are the documented kebab-case commands',
);
for (const skill of skillRegistrations) {
  assert.strictEqual(skill.source, 'runtime', skill.name + ' is a runtime skill');
  assert.strictEqual(skill.provider, 'dsh-custom-css', skill.name + ' names its provider');
  assert.deepStrictEqual(skill.invocation, { modelInvocable: true, userInvocable: true }, skill.name + ' is both user- and model-invocable');
  assert.ok(typeof skill.description === 'string' && skill.description.length > 10, skill.name + ' carries a routing description');
  assert.ok(typeof skill.content === 'string' && skill.content.length > 200, skill.name + ' carries the instruction body');
  assert.ok(!skill.content.startsWith('---'), skill.name + ' body has its frontmatter stripped');
  assert.ok(skill.content.includes('reference.md'), skill.name + ' points at the shared reference');
  assert.strictEqual(skill.resourceBase.kind, 'directory', skill.name + ' exposes its packaged skill directory');
  assert.ok(String(skill.resourceBase.path).replace(/[\\/]+$/, '').endsWith(skill.name), skill.name + ' resourceBase points at skills/' + skill.name);
  const body = await readFile(new URL('../skills/' + skill.name + '/SKILL.md', import.meta.url), 'utf8');
  assert.ok(body.startsWith('---') && body.includes('name: ' + skill.name), skill.name + ' SKILL.md frontmatter names the skill');
  assert.ok(skill.content.includes('write_sheet') && skill.content.includes('expectedRev'), skill.name + ' teaches the safe write workflow');
}
const sharedReference = await readFile(new URL('../skills/_shared/reference.md', import.meta.url), 'utf8');
for (const needle of ['--background', 'colorPrimary', '--dsw-alias-bg-base', '版权', 'write_sheet', 'expectedRev', 'body[data-ds-dark-theme]', 'rev-conflict']) {
  assert.ok(sharedReference.includes(needle), 'shared skill reference carries: ' + needle);
}
assert.ok(skillRegistrations.find(skill => skill.name === 'dsh-css-from-web').content.includes('dsh-css-from-web'), 'web skill names its command');

/**
 * Drive the mounted handler with a fake request.
 * @param method - HTTP method.
 * @param url - request URL.
 * @param body - optional JSON body.
 * @returns the captured status and decoded payload.
 */
async function call(method, url, body) {
  const req = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))]);
  req.method = method;
  req.url = url;
  req.headers = {};
  const captured = {};
  const res = {
    writeHead(status, headers) {
      captured.status = status;
      captured.headers = headers ?? {};
    },
    end(chunk) {
      captured.body = chunk;
    },
  };
  await route.handler(req, res);
  // The wallpaper route answers with image BYTES, not JSON, so the raw capture is handed back
  // as well — a Buffer, which is what `end(chunk)` actually received. Without it a test could
  // only assert the status of the one route whose payload is the whole point.
  return {
    status: captured.status,
    headers: captured.headers ?? {},
    raw: Buffer.isBuffer(captured.body) ? captured.body : undefined,
    payload: typeof captured.body === 'string' && captured.body.startsWith('{')
      ? JSON.parse(captured.body)
      : captured.body,
  };
}

// --- empty directory --------------------------------------------------------
const empty = await call('GET', '/dsh-custom-css/list');
assert.strictEqual(empty.status, 200, 'list succeeds on a fresh directory');
assert.deepStrictEqual(empty.payload.files, [], 'no sheets yet');
assert.strictEqual(empty.payload.active, null, 'no active sheet yet');
assert.strictEqual(empty.payload.dir, stylesDir, 'the payload names the stylesheet directory');

// --- create / read / write --------------------------------------------------
const created = await call('POST', '/dsh-custom-css/create', { name: 'theme.css', css: '.a{color:red}' });
assert.strictEqual(created.status, 200);
assert.strictEqual(created.payload.name, 'theme.css');

const listed = await call('GET', '/dsh-custom-css/list');
assert.deepStrictEqual(listed.payload.files.map(file => file.name), ['theme.css'], 'the sheet is listed');
assert.strictEqual(listed.payload.active, 'theme.css', 'creating a sheet makes it active');

const onDisk = await readFile(path.join(stylesDir, 'theme.css'), 'utf8');
assert.strictEqual(onDisk, '.a{color:red}', 'the sheet really landed on disk');

const read = await call('GET', '/dsh-custom-css/read?name=theme.css');
assert.strictEqual(read.payload.css, '.a{color:red}');

// --- the revision every read and write carries ------------------------------
// The browser's external-change policy is "did the revision move?", so the shape and the
// stability of this value are part of the contract: `size/mtimeMs`, different after a write,
// equal when nothing happened, and present on both the read and the write answer (a write whose
// answer lacked it would make the browser re-read its own change and call it somebody else's).
assert.match(String(read.payload.rev), /^\d+\/\d+$/, 'a read reports a size/mtime revision — got: ' + String(read.payload.rev));
const readAgain = await call('GET', '/dsh-custom-css/read?name=theme.css');
assert.strictEqual(readAgain.payload.rev, read.payload.rev, 'an untouched sheet keeps its revision');

const written = await call('POST', '/dsh-custom-css/write', { name: 'theme.css', css: '.b{color:blue}' });
assert.strictEqual(written.status, 200);
assert.match(String(written.payload.rev), /^\d+\/\d+$/, 'a write answers with its own revision');
assert.notStrictEqual(written.payload.rev, read.payload.rev, 'and it is a different revision from the one before it');
assert.strictEqual(await readFile(path.join(stylesDir, 'theme.css'), 'utf8'), '.b{color:blue}', 'write replaces the file');
const afterWrite = await call('GET', '/dsh-custom-css/read?name=theme.css');
assert.strictEqual(afterWrite.payload.rev, written.payload.rev, 'so the next read agrees with the write');

// A file changed behind the plugin's back moves the revision without the API being involved —
// which is the whole signal an external save sends.
await writeFile(path.join(stylesDir, 'theme.css'), '.c{color:green}', 'utf8');
const afterOutside = await call('GET', '/dsh-custom-css/read?name=theme.css');
assert.notStrictEqual(
  afterOutside.payload.rev, afterWrite.payload.rev,
  'a write from outside the API moves the revision',
);
assert.strictEqual(afterOutside.payload.css, '.c{color:green}', 'and the read carries the new text');
await call('POST', '/dsh-custom-css/write', { name: 'theme.css', css: '.b{color:blue}' });

// --- bookkeeping file stays out of the listing ------------------------------
const activeRaw = await readFile(path.join(stylesDir, 'active.json'), 'utf8');
assert.strictEqual(JSON.parse(activeRaw).active, 'theme.css', 'the active sheet is recorded');
assert.ok(listed.payload.files.every(file => file.name.endsWith('.css')), 'active.json is never listed as a sheet');

// --- the per-sheet switch ---------------------------------------------------
const off = await call('POST', '/dsh-custom-css/toggle', { name: 'theme.css', enabled: false });
assert.strictEqual(off.status, 200, 'switching a sheet off is accepted');
assert.deepStrictEqual(off.payload.disabled, ['theme.css'], 'the switch records the sheet as off');

const listedOff = await call('GET', '/dsh-custom-css/list');
assert.deepStrictEqual(listedOff.payload.disabled, ['theme.css'], 'the listing carries the switch state');
assert.deepStrictEqual(listedOff.payload.files.map(file => file.name), ['theme.css'], 'a switched-off sheet is still listed');

const keptRaw = JSON.parse(await readFile(path.join(stylesDir, 'active.json'), 'utf8'));
assert.strictEqual(keptRaw.active, 'theme.css', 'the switch never disturbs the active sheet');
assert.deepStrictEqual(keptRaw.disabled, ['theme.css'], 'the switch is persisted beside it');

const on = await call('POST', '/dsh-custom-css/toggle', { name: 'theme.css', enabled: true });
assert.deepStrictEqual(on.payload.disabled, [], 'switching back on clears the record');

const refusedToggle = await call('POST', '/dsh-custom-css/toggle', { name: '../evil.css', enabled: false });
assert.strictEqual(refusedToggle.status, 400, 'the switch refuses a traversal name');

const absentToggle = await call('POST', '/dsh-custom-css/toggle', { name: 'ghost.css', enabled: false });
assert.strictEqual(absentToggle.status, 404, 'switching a sheet that does not exist is a 404');

const badEnabled = await call('POST', '/dsh-custom-css/toggle', { name: 'theme.css', enabled: 'no' });
assert.strictEqual(badEnabled.status, 400, 'a non-boolean switch value is refused');

// --- conflict and validation ------------------------------------------------
const conflict = await call('POST', '/dsh-custom-css/create', { name: 'theme.css' });
assert.strictEqual(conflict.status, 409, 'creating an existing sheet is a conflict');

const imports = await call('POST', '/dsh-custom-css/import', { name: 'theme.css', css: '.c{}' });
assert.strictEqual(imports.status, 200, 'import overwrites by design');
assert.strictEqual(await readFile(path.join(stylesDir, 'theme.css'), 'utf8'), '.c{}');

for (const name of ['../escape.css', 'sub/dir.css', '..\\escape.css', 'no-extension', '', 'x'.repeat(80) + '.css']) {
  const bad = await call('POST', '/dsh-custom-css/write', { name, css: '.x{}' });
  assert.strictEqual(bad.status, 400, 'refused name: ' + JSON.stringify(name));
}
const traversalRead = await call('GET', '/dsh-custom-css/read?name=../../settings.yaml');
assert.strictEqual(traversalRead.status, 400, 'read refuses traversal');

const badCss = await call('POST', '/dsh-custom-css/write', { name: 'theme.css', css: 42 });
assert.strictEqual(badCss.status, 400, 'non-string css is refused');

const missing = await call('GET', '/dsh-custom-css/read?name=absent.css');
assert.strictEqual(missing.status, 404, 'a missing sheet is a 404');

// --- open in the default application ---------------------------------------
const opened = await call('POST', '/dsh-custom-css/open', { name: 'theme.css' });
assert.strictEqual(opened.status, 200, 'opening an existing sheet succeeds');
assert.deepStrictEqual(launched, [path.join(stylesDir, 'theme.css')], 'the launcher receives the absolute path');

const openMissing = await call('POST', '/dsh-custom-css/open', { name: 'absent.css' });
assert.strictEqual(openMissing.status, 404, 'opening a missing sheet is a 404, not a malformed name');

const openTraversal = await call('POST', '/dsh-custom-css/open', { name: '../../windows/system32/calc.exe' });
assert.strictEqual(openTraversal.status, 400, 'opening outside the directory is refused');
assert.strictEqual(launched.length, 1, 'a refused open never reaches the launcher');

const unknown = await call('GET', '/dsh-custom-css/nope');
assert.strictEqual(unknown.status, 404);

// --- the shipped default theme ----------------------------------------------
const defaultTheme = await call('GET', '/dsh-custom-css/default-theme');
assert.strictEqual(defaultTheme.status, 200, 'the default theme route serves the shipped PRTS theme');
assert.strictEqual(defaultTheme.payload.name, 'prts-terminal.css');
assert.strictEqual(
  defaultTheme.payload.css,
  await readFile(new URL('../examples/prts-terminal.css', import.meta.url), 'utf8'),
  'the response is byte-for-byte the example bundled in the package',
);

// --- the AI prompt shared with the MCP prompt --------------------------------
// The browser card copies this template; the MCP server's operate_css prompt reads the same
// first ~~~~text block of docs/ai-css-prompt.md, so the two entry points cannot drift apart.
const aiPrompt = await call('GET', '/dsh-custom-css/ai-prompt');
assert.strictEqual(aiPrompt.status, 200, 'the AI prompt route serves the shared template');
assert.strictEqual(typeof aiPrompt.payload.prompt, 'string');
assert.ok(aiPrompt.payload.prompt.includes('{{TASK}}'), 'the template keeps the TASK placeholder');
assert.ok(aiPrompt.payload.prompt.includes('--dsw-*'), 'and carries the DSH pitfalls');
assert.ok(!aiPrompt.payload.prompt.includes('## English prompt'), 'only the first (Chinese) template block is served');
assert.ok(!aiPrompt.payload.prompt.includes('~~~~'), 'the fences are stripped from the response');
const aiVerify = await call('GET', '/dsh-custom-css/ai-prompt?mode=verify');
assert.strictEqual(aiVerify.status, 200, 'mode=verify serves the read-only verification template');
assert.strictEqual(typeof aiVerify.payload.prompt, 'string');
assert.ok(aiVerify.payload.prompt.includes('{{TASK}}'), 'the verify template keeps the TASK placeholder');
for (const needle of ['验证工程师', '只读', '证据等级', '验证矩阵', '通过/失败/未验证']) {
  assert.ok(aiVerify.payload.prompt.includes(needle), 'the verify template carries: ' + needle);
}
assert.ok(!aiVerify.payload.prompt.includes('~~~~'), 'verify fences are stripped');
assert.ok(!aiVerify.payload.prompt.includes('## English prompt'), 'verify response only serves the Chinese block');
assert.notStrictEqual(aiVerify.payload.prompt, aiPrompt.payload.prompt, 'verify and operate serve different blocks');
const aiOperate = await call('GET', '/dsh-custom-css/ai-prompt?mode=operate');
assert.strictEqual(aiOperate.status, 200, 'explicit mode=operate stays compatible');
assert.strictEqual(aiOperate.payload.prompt, aiPrompt.payload.prompt, 'default and mode=operate return the same write template');
const aiBadMode = await call('GET', '/dsh-custom-css/ai-prompt?mode=bogus');
assert.strictEqual(aiBadMode.status, 400, 'unknown prompt mode is rejected');
assert.strictEqual(aiBadMode.payload.error, 'bad-prompt-mode', 'unknown prompt mode names the error');

// --- the fence is load-bearing ---------------------------------------------
fenceVerdict = 401;
const fenced = await call('GET', '/dsh-custom-css/list');
assert.strictEqual(fenced.status, 401, 'a fence rejection is honored');

fenceVerdict = 403;
const forbidden = await call('GET', '/dsh-custom-css/list');
assert.strictEqual(forbidden.status, 403);

fenceVerdict = undefined;
let secondRoute;
// The mount under test is the FAIL-CLOSED path, and this suite deletes its temporary home at
// the end: a real watcher here would outlive its own directory and keep the process alive (see
// the first `apply` call), so this second mount skips it too.
let secondMcp = 0;
let secondSkills = 0;
apply({
  inject: (services, body) => {
    if (services[0] === 'mcpManager') { secondMcp += 1; return; }
    if (services[0] === 'skills') { secondSkills += 1; return; }
    assert.deepStrictEqual(services, ['webServer']);
    body({
      effect: register => register(),
      webServer: { register(registration) { secondRoute = registration; return () => {}; } },
    });
  },
  get: (name) => (name === 'clientModules' ? { release: fakeRelease } : undefined),
}, { watch: false });
assert.strictEqual(secondMcp, 1, 'a host without mcpManager still asks optionally, and does not register');
assert.strictEqual(secondSkills, 1, 'a host without a skills service still asks optionally and keeps loading');
const req = Readable.from([]);
req.method = 'GET';
req.url = '/dsh-custom-css/list';
req.headers = {};
const captured = {};
await secondRoute.handler(req, { writeHead(status) { captured.status = status; }, end() {} });
assert.strictEqual(captured.status, 503, 'without the fence the route fails closed');
assert.strictEqual(
  secondRoute.auth, 'required',
  'the registration declares the webserver fence, so a host WITHOUT connection.requestRejection still authenticates first',
);

// --- DSH 0.2.2 moved the fence into the webserver ---------------------------
// There `connection.requestRejection` no longer exists: the webserver authenticates the
// request and hands the handler the admitted `peer`. Treating the missing method as
// "fence unavailable" made every request 503 on 0.2.2 — the browser half then fell back
// to localStorage ("宿主文件接口不可用，样式暂存在浏览器：http 503") and the user's sheets
// stopped reaching disk. The route must serve when a peer was admitted.
{
  const admitted = Readable.from([]);
  admitted.method = 'GET';
  admitted.url = '/dsh-custom-css/list';
  admitted.headers = {};
  const seen = { status: 0, body: '' };
  const res = {
    writeHead(status) { seen.status = status; },
    end(body) { seen.body = body ?? ''; },
  };
  await secondRoute.handler(admitted, res, { principal: 'peer-under-test' });
  assert.strictEqual(seen.status, 200, 'a peer admitted by the webserver is served');
  const listed = JSON.parse(seen.body);
  assert.strictEqual(listed.ok, true, 'and the payload is the normal JSON answer');
  assert.ok(Array.isArray(listed.files), 'with the file list the client expects');
}


// --- /active, the route nothing used to call --------------------------------
const switched = await call('POST', '/dsh-custom-css/active', { name: 'theme.css' });
assert.strictEqual(switched.status, 200, 'switching to an existing sheet succeeds');
assert.strictEqual(switched.payload.name, 'theme.css');

await call('POST', '/dsh-custom-css/toggle', { name: 'theme.css', enabled: false });
const activeKeepsSwitches = await call('POST', '/dsh-custom-css/active', { name: 'theme.css' });
assert.strictEqual(activeKeepsSwitches.status, 200);
assert.deepStrictEqual(
  JSON.parse(await readFile(path.join(stylesDir, 'active.json'), 'utf8')).disabled,
  ['theme.css'],
  'switching the active sheet leaves its own on/off switch alone',
);
await call('POST', '/dsh-custom-css/toggle', { name: 'theme.css', enabled: true });

const activeMissing = await call('POST', '/dsh-custom-css/active', { name: 'ghost.css' });
assert.strictEqual(activeMissing.status, 404, 'switching to a missing sheet is a 404');
assert.strictEqual(activeMissing.payload.error, 'not-found', 'and says so, rather than blaming the name');

const activeBadName = await call('POST', '/dsh-custom-css/active', { name: '../evil.css' });
assert.strictEqual(activeBadName.status, 400, 'switching to a traversal name is refused');
assert.strictEqual(activeBadName.payload.error, 'bad-name');

// --- a name is refused by every route that takes one ------------------------
for (const route of ['/create', '/import', '/active']) {
  const bad = await call('POST', '/dsh-custom-css' + route, { name: '../evil.css', css: '.x{}' });
  assert.strictEqual(bad.status, 400, route + ' refuses a traversal name');
}
for (const name of ['nul.css', 'CON.css', 'com1.css', 'lpt9.css']) {
  const reserved = await call('POST', '/dsh-custom-css/write', { name, css: '.x{}' });
  assert.strictEqual(reserved.status, 400, 'a Windows device name is refused: ' + name);
}

// --- the wrong method never reaches the file API ----------------------------
for (const [method, route] of [['GET', '/write'], ['POST', '/list'], ['DELETE', '/toggle'], ['GET', '/active'], ['PUT', '/import']]) {
  const wrong = await call(method, '/dsh-custom-css' + route, { name: 'theme.css' });
  assert.strictEqual(wrong.status, 404, method + ' ' + route + ' is not a route');
}

// --- the body cap is enforced, and the socket survives it -------------------
const beforeOversize = await readFile(path.join(stylesDir, 'theme.css'), 'utf8');
const oversize = await call('POST', '/dsh-custom-css/write', {
  name: 'theme.css',
  css: 'a'.repeat((1 << 20) + 1024),
});
assert.strictEqual(oversize.status, 400, 'an oversized body is refused with a JSON reply');
assert.strictEqual(oversize.payload.error, 'bad-body', 'and the reply is the body error, not a transport failure');
assert.strictEqual(
  await readFile(path.join(stylesDir, 'theme.css'), 'utf8'),
  beforeOversize,
  'an oversized write leaves the sheet alone',
);
const recovered = await call('GET', '/dsh-custom-css/list');
assert.strictEqual(recovered.status, 200, 'the connection still answers after a refused body');

const notJson = await call('POST', '/dsh-custom-css/write', undefined);
assert.strictEqual(notJson.status, 400, 'an empty body is a bad body');

// --- the fence guards writes too, not just reads ----------------------------
fenceVerdict = 401;
const fencedWrite = await call('POST', '/dsh-custom-css/write', { name: 'theme.css', css: '.fenced{}' });
assert.strictEqual(fencedWrite.status, 401, 'a fence rejection stops a write');
assert.strictEqual(
  await readFile(path.join(stylesDir, 'theme.css'), 'utf8'),
  beforeOversize,
  'a fenced write never reaches the disk',
);
fenceVerdict = undefined;

// --- bookkeeping: malformed file, then the ghost of a deleted sheet ---------
const warnings = [];
const realWarn = console.warn;
console.warn = (...args) => { warnings.push(args.join(' ')); };
await writeFile(path.join(stylesDir, 'active.json'), '{"active": "theme.css", ', 'utf8');
const afterGarbage = await call('GET', '/dsh-custom-css/list');
console.warn = realWarn;
assert.strictEqual(afterGarbage.payload.active, null, 'a malformed active.json does not invent an active sheet');
assert.ok(
  warnings.some(line => line.includes('active.json')),
  'the host says the bookkeeping file was unreadable instead of silently resetting it',
);
const rewritten = await call('POST', '/dsh-custom-css/toggle', { name: 'theme.css', enabled: false });
assert.strictEqual(rewritten.status, 200, 'a toggle rewrites the bookkeeping file');
assert.deepStrictEqual(
  JSON.parse(await readFile(path.join(stylesDir, 'active.json'), 'utf8')),
  { disabled: ['theme.css'] },
  'the rewritten file is valid JSON again',
);

// Toggle a sheet off, delete it, and create a file of the same name: a switch
// left over from the deleted file would mute the new one on sight.
await rm(path.join(stylesDir, 'theme.css'));
const ghostList = await call('GET', '/dsh-custom-css/list');
assert.deepStrictEqual(ghostList.payload.disabled, [], 'deleting a sheet drops its switch from the listing');
const recreate = await call('POST', '/dsh-custom-css/create', { name: 'theme.css', css: '.fresh{}' });
assert.strictEqual(recreate.status, 200, 'the sheet can be created again');
const recreated = await call('GET', '/dsh-custom-css/list');
assert.deepStrictEqual(recreated.payload.disabled, [], 'the fresh sheet starts switched on');
assert.strictEqual(recreated.payload.active, 'theme.css');

// --- a hand-dropped name the picker offers must also be usable --------------
const longName = 'x'.repeat(66) + '.css';
await writeFile(path.join(stylesDir, longName), '.long{}', 'utf8');
await writeFile(path.join(stylesDir, 'nul.css'), '.nul{}', 'utf8');
const handDropped = await call('GET', '/dsh-custom-css/list');
const offered = handDropped.payload.files.map(file => file.name);
assert.ok(!offered.includes(longName), 'a name past the length cap is not offered');
assert.ok(!offered.includes('nul.css'), 'a device name is not offered');
for (const name of offered) {
  const usable = await call('GET', '/dsh-custom-css/read?name=' + encodeURIComponent(name));
  assert.strictEqual(usable.status, 200, 'every listed sheet is readable: ' + name);
}

// --- a symlink inside the directory must not reach outside it ---------------
// The case can only run where the process may create a symbolic link. On Windows that needs
// Developer Mode or an elevated shell; a plain `fs.symlink` there fails with EPERM, which is
// a property of the machine and not of the plugin. Anywhere else a failure is real and must
// be loud. Either way the outcome is reported: a skipped boundary may not be printed as a
// verified one — that is how the newest defence line goes unrun while the suite still says OK.
const outside = path.join(home, 'outside.yaml');
await writeFile(outside, 'secret: true', 'utf8');
let linked = true;
try {
  await symlink(outside, path.join(stylesDir, 'link.css'));
}
catch (error) {
  if (process.platform !== 'win32' || error?.code !== 'EPERM') throw error;
  linked = false;
}
if (linked) {
  const linkRead = await call('GET', '/dsh-custom-css/read?name=link.css');
  assert.strictEqual(linkRead.status, 400, 'reading through a symlink is refused');
  const linkWrite = await call('POST', '/dsh-custom-css/write', { name: 'link.css', css: '.pwn{}' });
  assert.strictEqual(linkWrite.status, 400, 'writing through a symlink is refused');
  assert.strictEqual(await readFile(outside, 'utf8'), 'secret: true', 'the link target is untouched');
}
else {
  console.log('host-api-smoke: SKIPPED — symlink refusal: this machine cannot create a symbolic link without elevated rights (fs.symlink: EPERM). That boundary is UNVERIFIED here.');
}

// --- the listing cap cannot hide the active sheet ---------------------------
await writeFile(path.join(stylesDir, 'active.json'), '{"active": "theme.css"}', 'utf8');
const cappedNames = [];
for (let index = 0; index < 200; index += 1) {
  const name = 'aaa' + String(index).padStart(3, '0') + '.css';
  cappedNames.push(name);
  await writeFile(path.join(stylesDir, name), '.x{}', 'utf8');
}
const capped = await call('GET', '/dsh-custom-css/list');
assert.strictEqual(capped.payload.files.length, 201, 'the listing is capped, plus the pinned active sheet');
assert.ok(
  capped.payload.files.some(file => file.name === 'theme.css'),
  'the active sheet is listed even when the cap would have dropped it',
);
// The expectation is written out here rather than derived from the reply. Comparing the
// reply against its own sorted copy does catch a mis-sorted listing (verified by handing
// the sheets back in reverse), but it cannot say WHICH sheets came back or where the pinned
// one landed — and `aaa…` sorts below every other sheet, so the cap keeps exactly these 200
// and the pinned active sheet joins them at the end.
assert.deepStrictEqual(
  capped.payload.files.map(file => file.name),
  [...cappedNames, 'theme.css'].sort((left, right) => left.localeCompare(right)),
  'the listing holds the first 200 names by name-order, with the pinned active sheet among them',
);

// --- snapshots: what a write replaces is kept -------------------------------
// A sheet is a file the user may have spent an hour on, and every write replaces all of it.
// The newest few versions live beside it, under a directory `/list` never reads. Counts here
// are relative: the tests above have been writing theme.css all along, and those writes are
// snapshots too.
const seeded = (await call('GET', '/dsh-custom-css/history?name=theme.css')).payload.entries.length;
const beforeWrite = await readFile(path.join(stylesDir, 'theme.css'), 'utf8');
await call('POST', '/dsh-custom-css/write', { name: 'theme.css', css: '.snap-one{}' });
const kept = (await call('GET', '/dsh-custom-css/history?name=theme.css')).payload.entries;
assert.strictEqual(kept.length, seeded + 1, 'the replaced contents are kept — entries: ' + JSON.stringify(kept));
assert.strictEqual(
  await readFile(path.join(stylesDir, '.history', 'theme.css', kept[0].stamp + '.css'), 'utf8'),
  beforeWrite,
  'and the newest snapshot is exactly what was there before the write',
);

await call('POST', '/dsh-custom-css/write', { name: 'theme.css', css: '.snap-one{}' });
const unchanged = (await call('GET', '/dsh-custom-css/history?name=theme.css')).payload.entries;
assert.strictEqual(
  unchanged.length, kept.length,
  'writing the same text again adds no copy of the same sheet — entries: ' + JSON.stringify(unchanged),
);

const restored = await call('POST', '/dsh-custom-css/restore', { name: 'theme.css', stamp: kept[0].stamp });
assert.strictEqual(restored.status, 200, 'a snapshot can be restored');
assert.strictEqual(await readFile(path.join(stylesDir, 'theme.css'), 'utf8'), beforeWrite, 'the sheet holds what the snapshot held');
const afterRestore = (await call('GET', '/dsh-custom-css/history?name=theme.css')).payload.entries;
assert.ok(
  afterRestore.length >= kept.length,
  'and the restore is itself reversible — entries: ' + JSON.stringify(afterRestore),
);

assert.strictEqual((await call('GET', '/dsh-custom-css/history?name=../evil.css')).status, 400, 'the history refuses a traversal name');
assert.strictEqual(
  (await call('POST', '/dsh-custom-css/restore', { name: 'theme.css', stamp: 'not-a-stamp' })).status, 400,
  'a stamp that is not a timestamp is refused',
);
assert.strictEqual(
  (await call('POST', '/dsh-custom-css/restore', { name: 'theme.css', stamp: '1' })).status, 404,
  'a snapshot that is not there is a 404',
);
assert.strictEqual(
  (await call('POST', '/dsh-custom-css/restore', { name: '../evil.css', stamp: '1' })).status, 400,
  'and so is a traversal name',
);

for (let index = 0; index < 26; index += 1) {
  await call('POST', '/dsh-custom-css/write', { name: 'theme.css', css: '.prune-' + index + '{}' });
}
const pruned = (await call('GET', '/dsh-custom-css/history?name=theme.css')).payload.entries;
assert.strictEqual(
  pruned.length, 20,
  'one sheet keeps a bounded number of versions — entries: ' + pruned.length,
);
const listedAfterSnapshots = await call('GET', '/dsh-custom-css/list');
assert.ok(
  !listedAfterSnapshots.payload.files.some(file => file.name.includes('history')),
  'and the history directory is never offered as a sheet',
);

// --- the watcher's name filter (its notifications come from the OS) ----------
// The watcher is a doorbell for the browser's poll: what a test can hold on to is which names
// count as a sheet. A temporary file an editor renames into place, and the plugin's own
// bookkeeping, must not be announced as sheets; the real save shapes are measured end to end in
// `%TEMP%\css-probe\host-watch-integration.mjs` (in place, and temp-file + rename).
assert.strictEqual(isWatchedSheetName('theme.css'), true, 'a sheet is a sheet');
assert.strictEqual(isWatchedSheetName('my.theme.css'), true, 'including one with dots in its name');
assert.strictEqual(isWatchedSheetName('active.json'), false, 'the bookkeeping file is not a sheet');
assert.strictEqual(isWatchedSheetName('.custom.css-1234'), false, "an editor's temporary file is not a sheet");
assert.strictEqual(isWatchedSheetName('custom.css.tmp-99'), false, 'nor is a temp file with the sheet as a prefix');
assert.strictEqual(isWatchedSheetName('notes.txt'), false, 'nor is anything that is not a .css');
assert.strictEqual(isWatchedSheetName('nul.css'), false, 'nor a Windows device name, which is not a file');
assert.strictEqual(isWatchedSheetName(undefined), false, 'and an event with no name is dropped');

// --- wallpapers: name rules, dedup, serving, gallery -------------------------
// The wallpaper name is joined onto a directory the way a sheet name is, and it arrives from a
// URL rather than a body — so it is the one place where the refusal has to be proven for every
// shape of traversal, not just the dot-dot the sheet routes already cover.
const HASH = 'a'.repeat(64);
assert.strictEqual(wallpaperPathFor('wallpaper-' + HASH + '.png') !== undefined, true, 'a stored name resolves');
assert.strictEqual(wallpaperPathFor('wallpaper-' + HASH + '.exe'), undefined, 'an extension outside the table is refused');
assert.strictEqual(wallpaperPathFor('wallpaper-' + HASH.slice(0, 63) + '.png'), undefined, 'a short digest is refused');
assert.strictEqual(wallpaperPathFor('../wallpaper-' + HASH + '.png'), undefined, 'a traversal is refused');
assert.strictEqual(wallpaperPathFor('wallpaper-' + HASH + '.png/../../secret'), undefined, 'and so is a traversal after a valid-looking name');
assert.strictEqual(wallpaperPathFor('theme.css'), undefined, 'a sheet name is not a wallpaper name');
assert.strictEqual(wallpaperPathFor(undefined), undefined, 'a missing name is refused, not defaulted');

// A 1×1 PNG: the smallest thing that is really an image, and its bytes are what the route has
// to hand back unchanged.
const PNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==',
  'base64',
);
const PNG_DATA_URL = 'data:image/png;base64,' + PNG_BYTES.toString('base64');

const galleryEmpty = await call('GET', '/dsh-custom-css/gallery');
assert.strictEqual(galleryEmpty.status, 200, 'the gallery answers on a fresh directory');
assert.deepStrictEqual(galleryEmpty.payload.wallpapers, [], 'with nothing in it');
assert.strictEqual(galleryEmpty.payload.dir, path.join(stylesDir, '.wallpapers'), 'and names the wallpaper directory');

const uploadedWallpaper = await call('POST', '/dsh-custom-css/wallpaper-image', { dataUrl: PNG_DATA_URL });
assert.strictEqual(uploadedWallpaper.status, 200, 'a real image is stored');
assert.strictEqual(uploadedWallpaper.payload.reused, false, 'and is new to the directory');
assert.ok(
  uploadedWallpaper.payload.url.startsWith('/dsh-custom-css/wallpaper?name=wallpaper-'),
  'the answer carries the URL the browser should paint — got: ' + JSON.stringify(uploadedWallpaper.payload.url),
);
assert.strictEqual(uploadedWallpaper.payload.name, 'wallpaper-' + createHash('sha256').update(PNG_BYTES).digest('hex') + '.png', 'the name is the SHA-256 of the bytes');

const again = await call('POST', '/dsh-custom-css/wallpaper-image', { dataUrl: PNG_DATA_URL });
assert.strictEqual(again.payload.reused, true, 'the same picture twice costs one file');
assert.strictEqual(again.payload.name, uploadedWallpaper.payload.name, 'and one name');

const served = await call('GET', uploadedWallpaper.payload.url);
assert.strictEqual(served.status, 200, 'the stored wallpaper is served');
assert.ok(Buffer.isBuffer(served.raw), 'as bytes');
assert.ok(served.raw.equals(PNG_BYTES), 'and those bytes are the picture that went in, unchanged');
assert.strictEqual(served.headers['content-type'], 'image/png', 'with the media type its extension names');
assert.match(String(served.headers['cache-control']), /immutable/, 'and an immutable cache directive: the name is a hash, so the answer cannot go stale');
assert.strictEqual(served.headers['content-length'], PNG_BYTES.length, 'with the byte count, so the browser can size it without buffering');

// Refusals. Every one of these is a 400 with no file read at all.
const notAnImage = await call('POST', '/dsh-custom-css/wallpaper-image', { dataUrl: 'data:text/html;base64,PHNjcmlwdD4=' });
assert.strictEqual(notAnImage.status, 400, 'a non-image data URL is refused');
assert.strictEqual(notAnImage.payload.error, 'bad-image', 'with the code the panel turns into a sentence');
const notDataUrl = await call('POST', '/dsh-custom-css/wallpaper-image', { dataUrl: 'https://example.test/a.png' });
assert.strictEqual(notDataUrl.status, 400, 'so is a URL: this route stores bytes, it does not fetch');
const missingName = await call('GET', '/dsh-custom-css/wallpaper');
assert.strictEqual(missingName.status, 400, 'a wallpaper read with no name is refused');
const traversalName = await call('GET', '/dsh-custom-css/wallpaper?name=' + encodeURIComponent('../active.json'));
assert.strictEqual(traversalName.status, 400, 'and so is one that tries to leave the directory');
const unknownName = await call('GET', '/dsh-custom-css/wallpaper?name=wallpaper-' + HASH + '.png');
assert.strictEqual(unknownName.status, 404, 'a name that is legal but absent is a 404, not a 400');

// The gallery offers back what it holds, newest first, and the sheet listing stays clear of it.
const galleryAfter = await call('GET', '/dsh-custom-css/gallery');
assert.strictEqual(galleryAfter.payload.wallpapers.length, 1, 'the gallery lists the stored picture');
assert.strictEqual(galleryAfter.payload.wallpapers[0].name, uploadedWallpaper.payload.name, 'by the name it was stored under');
assert.strictEqual(galleryAfter.payload.wallpapers[0].bytes, PNG_BYTES.length, 'with its size, so the panel can say how big it is');
const sheetsAfterWallpaper = await call('GET', '/dsh-custom-css/list');
assert.ok(
  !sheetsAfterWallpaper.payload.files.some(file => file.name === uploadedWallpaper.payload.name || file.name.startsWith('wallpaper-')),
  'the top-level listing never sees a wallpaper: they are stored a level below it — files: '
    + JSON.stringify(sheetsAfterWallpaper.payload.files.map(file => file.name)),
);

// Two ceilings, and the difference between them is the point: the BODY cap keeps a hostile
// upload out of memory, and the DECODED cap is the one the feature actually promises. A body
// just over base64's expansion of the decoded ceiling is refused as a bad body without ever
// being decoded; a body inside it whose bytes decode past the ceiling is refused as a bad image.
const oversizeBody = await call('POST', '/dsh-custom-css/wallpaper-image', {
  dataUrl: 'data:image/png;base64,' + 'A'.repeat(Math.ceil((32 << 20) * 4 / 3) + 8192),
});
assert.strictEqual(oversizeBody.status, 400, 'a body past the upload ceiling is refused');
assert.strictEqual(oversizeBody.payload.error, 'bad-body', 'as a body, before anything decodes it');

const emptyImage = await call('POST', '/dsh-custom-css/wallpaper-image', { dataUrl: 'data:image/png;base64,' });
assert.strictEqual(emptyImage.status, 400, 'a data URL with no bytes in it is refused');
assert.strictEqual(emptyImage.payload.error, 'bad-image', 'as an image, not as a body');

// --- a record is not a sheet -------------------------------------------------
//
// The plugin's own records (`wallpaper.json.css`, `settings.json.css`) end in `.css` and are read
// back through the same file API — but they are not sheets, and every path that treats a name as
// user content has to say so. Measured consequence of not saying so: the row's sheet picker offered
// `wallpaper.json.css` for editing, and the manage actions could have renamed or deleted the record
// that holds where the wallpaper is.
const recordWrite = await call('POST', '/dsh-custom-css/write', {
  name: 'wallpaper.json.css',
  css: '{"image":"/dsh-custom-css/wallpaper?name=x.png","fit":"cover"}',
});
assert.strictEqual(recordWrite.status, 200, 'the browser half can still write its own record');
const listingWithRecord = await call('GET', '/dsh-custom-css/list');
assert.ok(
  !listingWithRecord.payload.files.some(file => file.name === 'wallpaper.json.css'),
  'but the listing never offers it as a sheet — files: '
    + JSON.stringify(listingWithRecord.payload.files.map(file => file.name)),
);
const recordRename = await call('POST', '/dsh-custom-css/rename', { name: 'wallpaper.json.css', to: 'renamed-record.css' });
assert.strictEqual(recordRename.status, 400, 'and it cannot be renamed as one');
assert.strictEqual(recordRename.payload.error, 'bad-name', 'refused by the same name rule as any other route');
const recordDelete = await call('POST', '/dsh-custom-css/delete', { name: 'wallpaper.json.css' });
assert.strictEqual(recordDelete.status, 400, 'nor deleted as one: the wallpaper record survives');
const recordStillReads = await call('GET', '/dsh-custom-css/read?name=wallpaper.json.css');
assert.strictEqual(recordStillReads.status, 200, 'and it is still readable, which is what the panel needs');

// A record that has never been written is not an error, and asking for it must not produce one:
// a 404 on every page load is logged by the browser as an error and trains people to ignore the
// console. `optional=1` answers "absent"; without it the route still fails hard.
const missingPlain = await call('GET', '/dsh-custom-css/read?name=settings.json.css');
assert.strictEqual(missingPlain.status, 404, 'a missing record without the flag is still a 404');
const missingOptional = await call('GET', '/dsh-custom-css/read?name=settings.json.css&optional=1');
assert.strictEqual(missingOptional.status, 200, 'with the flag it is an answer, not a failure');
assert.strictEqual(missingOptional.payload.absent, true, 'and it says the record is absent');
assert.strictEqual(missingOptional.payload.css, '', 'with an empty body rather than an error');
const missingSheetOptional = await call('GET', '/dsh-custom-css/read?name=nope.css&optional=1');
assert.strictEqual(missingSheetOptional.status, 200, 'the flag is name-agnostic: a missing sheet also answers absent');
assert.strictEqual(missingSheetOptional.payload.absent, true, 'so the caller can tell it apart from empty text');

// --- about -------------------------------------------------------------------
//
// The version the About section shows comes from the package that is actually installed, not from a
// constant in the source: a version typed into a string goes stale the first time somebody edits
// package.json without editing the string. The assertion therefore checks it against package.json
// itself rather than against a literal — a literal here would pass while the two drifted apart.
const about = await call('GET', '/dsh-custom-css/about');
assert.strictEqual(about.status, 200, 'about succeeds');
const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
assert.strictEqual(about.payload.version, manifest.version, 'and reports the installed version');
assert.strictEqual(about.payload.name, manifest.name, 'under the package name');
assert.strictEqual(about.payload.license, manifest.license, 'with its license');
assert.strictEqual(about.payload.dir, stylesDir, 'and where the sheets are, so the section can say');
assert.strictEqual(typeof about.payload.platform, 'string', 'plus what the Host half is running on');
// The running DSH release is the one number a bug report needs and the browser half cannot learn on
// its own. It comes from DSH's `clientModules` service, asked once at mount — so this asserts the
// plugin asks for the RIGHT service by name, not just that a key exists.
assert.strictEqual(about.payload.dsh, '0.2.1-rc.2', 'about names the DSH release it runs under');
assert.strictEqual(about.payload.dshCommit, 'abc1234', 'and the commit that release was built from');
assert.strictEqual(about.payload.mcp, true, 'about reports the optional MCP bridge registered in this composition');

// --- rename / delete / open-dir ---------------------------------------------
//
// The three routes that manage files rather than their contents. Each one is checked for both
// halves of its contract: what it does to the directory, and what it refuses to do.
const beforeRename = await call('GET', '/dsh-custom-css/list');
const victim = beforeRename.payload.files.find(file => file.name !== beforeRename.payload.active);
assert.ok(victim !== undefined, 'the setup left a second sheet to rename');

// Renaming follows the ACTIVE name in bookkeeping: a sheet that kept its old name there would come
// back unmuted, and the switch would point at a file that no longer exists.
await call('POST', '/dsh-custom-css/active', { name: victim.name });
const renamed = await call('POST', '/dsh-custom-css/rename', { name: victim.name, to: 'renamed.css' });
assert.strictEqual(renamed.status, 200, 'rename succeeds');
assert.strictEqual(renamed.payload.name, 'renamed.css', 'and answers with the new name');
const afterRename = await call('GET', '/dsh-custom-css/list');
assert.ok(!afterRename.payload.files.some(file => file.name === victim.name), 'the old name is gone from the listing');
assert.ok(afterRename.payload.files.some(file => file.name === 'renamed.css'), 'and the new one is there');
assert.strictEqual(afterRename.payload.active, 'renamed.css', 'bookkeeping followed the file');
const renamedRead = await call('GET', '/dsh-custom-css/read?name=renamed.css');
assert.strictEqual(renamedRead.status, 200, 'and its contents came along');

// A rename onto an existing name is refused rather than overwriting: the other sheet is somebody's
// work, and this route is not the one that gets to decide which of the two survives.
const occupied = beforeRename.payload.files.find(file => file.name !== victim.name && file.name !== 'renamed.css');
const collisionTarget = occupied === undefined ? 'custom.css' : occupied.name;
const collision = await call('POST', '/dsh-custom-css/rename', { name: 'renamed.css', to: collisionTarget });
assert.strictEqual(collision.status, 409, 'renaming onto an existing sheet is refused');
assert.strictEqual(collision.payload.error, 'exists', 'with the code the panel turns into a sentence');
const stillThere = await call('GET', '/dsh-custom-css/read?name=renamed.css');
assert.strictEqual(stillThere.status, 200, 'and nothing moved');

// Deleting is reversible: the bytes go into history first, which is what makes the one destructive
// button in the row as recoverable as every write.
const beforeDelete = await call('GET', '/dsh-custom-css/history?name=renamed.css');
const deleted = await call('POST', '/dsh-custom-css/delete', { name: 'renamed.css' });
assert.strictEqual(
  deleted.status, 200,
  'delete succeeds — got ' + deleted.status + ' ' + JSON.stringify(deleted.payload)
    + ' listing: ' + JSON.stringify(afterRename.payload.files.map(file => file.name)),
);
const afterDelete = await call('GET', '/dsh-custom-css/list');
assert.ok(!afterDelete.payload.files.some(file => file.name === 'renamed.css'), 'the sheet is gone from the listing');
assert.ok(afterDelete.payload.active !== 'renamed.css', 'and the active name moved off it');
const historyAfterDelete = await call('GET', '/dsh-custom-css/history?name=renamed.css');
assert.ok(
  historyAfterDelete.payload.entries.length > (beforeDelete.payload.entries?.length ?? 0),
  'with a snapshot taken BEFORE the file went away — history: ' + JSON.stringify(historyAfterDelete.payload.entries),
);

// The last sheet is not deletable: "no sheets at all" is a state the row has no screen for, and the
// directory would come back looking like a fresh install.
const sole = await call('GET', '/dsh-custom-css/list');
if (sole.payload.files.length === 1) {
  const lastDelete = await call('POST', '/dsh-custom-css/delete', { name: sole.payload.files[0].name });
  assert.strictEqual(lastDelete.status, 409, 'the last sheet cannot be deleted');
  assert.strictEqual(lastDelete.payload.error, 'last-sheet', 'reported as its own reason');
}

// Opening the directory goes through the same launcher as the row's "open in editor" — spied here,
// so no window is ever spawned.
setLauncher(full => {
  launched.push(full);
});
const openedDir = await call('POST', '/dsh-custom-css/open-dir');
assert.strictEqual(openedDir.status, 200, 'open-dir succeeds');
assert.strictEqual(openedDir.payload.dir, stylesDir, 'and names the directory it opened');
assert.ok(launched.includes(stylesDir), 'the launcher was pointed at that directory — launched: ' + JSON.stringify(launched));

// --- export and archive-and-reset -------------------------------------------
//
// The backup is only worth having if it can restore what a user cannot retype, so the assertions are
// about CONTENT: a sheet's text, its history, the records, and the pictures as bytes.
const exported = await call('GET', '/dsh-custom-css/export');
assert.strictEqual(exported.status, 200, 'export succeeds');
assert.strictEqual(exported.payload.kind, 'dsh-custom-css-backup', 'and names what it is');
assert.strictEqual(exported.payload.version, 1, 'with a version for a future reader');
assert.ok(Object.keys(exported.payload.sheets).length > 0, 'it carries the sheets — got: ' + JSON.stringify(Object.keys(exported.payload.sheets)));
const exportedSheet = exported.payload.sheets[Object.keys(exported.payload.sheets)[0]];
assert.strictEqual(typeof exportedSheet.css, 'string', 'each sheet with its text');
assert.ok(Array.isArray(exportedSheet.history), 'and its history');
assert.ok(
  exportedSheet.history.every(entry => typeof entry.css === 'string'),
  'where every version carries its own text, not just a timestamp',
);
assert.ok(
  exported.payload.wallpapers.length >= 1,
  'the pictures are in it too — wallpapers: ' + JSON.stringify(exported.payload.wallpapers.map(entry => entry.name)),
);
assert.ok(
  String(exported.payload.wallpapers[0].dataUrl).startsWith('data:image/png;base64,'),
  'as bytes a file can hold, with the media type they were served with',
);

// Reset archives rather than deletes: everything the plugin owns moves one directory deeper, the
// seed sheet stays, and the active pointer is rewritten so the next read finds it.
const beforeReset = await call('GET', '/dsh-custom-css/list');
const reset = await call('POST', '/dsh-custom-css/archive-and-reset', { css: '.seed{color:green}' });
assert.strictEqual(
  reset.status, 200,
  'archive-and-reset succeeds — got ' + reset.status + ' ' + JSON.stringify(reset.payload),
);
assert.ok(String(reset.payload.backup).includes('.backup'), 'and says where the archive went — ' + reset.payload.backup);
assert.ok(
  reset.payload.moved.includes('wallpaper.json.css'),
  'the wallpaper record was archived — moved: ' + JSON.stringify(reset.payload.moved),
);
const afterReset = await call('GET', '/dsh-custom-css/list');
assert.strictEqual(
  afterReset.payload.files.length, 1,
  'one sheet is left — files: ' + JSON.stringify(afterReset.payload.files.map(file => file.name))
    + ' skipped: ' + JSON.stringify(reset.payload.skipped)
    + ' moved includes theme: ' + reset.payload.moved.includes('theme.css')
    + ' active: ' + afterReset.payload.active,
);
assert.strictEqual(
  afterReset.payload.files[0].name, 'custom.css',
  'and it is the seed sheet — files: ' + JSON.stringify(afterReset.payload.files)
    + ' skipped: ' + JSON.stringify(reset.payload.skipped) + ' moved: ' + JSON.stringify(reset.payload.moved),
);
assert.strictEqual(afterReset.payload.active, 'custom.css', 'with the active pointer rewritten to it');
const seedAfterReset = await call('GET', '/dsh-custom-css/read?name=custom.css');
assert.strictEqual(
  seedAfterReset.payload.css, '.seed{color:green}',
  'and the seed sheet holds the copy the caller sent, so a directory reset with no seed still has one',
);
assert.ok(
  afterReset.payload.files.length < beforeReset.payload.files.length,
  'so the reset really did take sheets out of the live directory',
);
assert.ok(
  existsSync(path.join(reset.payload.backup, 'wallpaper.json.css')),
  'and the archive really holds the record: nothing was deleted',
);

await rm(home, { recursive: true, force: true });
// Dispose the plugin the way dsh does: the watcher has to be gone before the process can end
// (see `effectCleanups`), and running the cleanups here is also what proves they close it.
for (const cleanup of effectCleanups) cleanup?.();
assert.ok(effectCleanups.length > 0, 'the plugin registered at least one effect to dispose');
const verified = [
  'file API', 'per-sheet switch', '/active', 'validation', 'reserved names', 'body cap',
  ...(linked ? ['symlink refusal'] : []),
  'bookkeeping recovery', 'listing cap', 'version snapshots', 'revisions', 'wallpapers',
  'rename', 'delete', 'open-dir', 'the watch filter', 'and fail-closed fence',
];
console.log('host-api-smoke: OK — ' + verified.join(', ') + ' verified');

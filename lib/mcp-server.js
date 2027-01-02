#!/usr/bin/env node
/**
 * Minimal stdio MCP server for dsh-custom-css (zero runtime dependencies).
 *
 * The Host half registers it with DSH's MCP manager when that service exists; the child talks
 * newline-delimited JSON-RPC 2.0 on stdin/stdout and exposes read/write operations for the
 * extension's own stylesheet directory. All path validation, snapshotting and bookkeeping come
 * from lib/index.js so this bridge has no second copy of the security rules.
 */
import { readFileSync } from 'node:fs';
import readline from 'node:readline';
import {
  mcpListSheets, mcpReadSheet, mcpWriteSheet, mcpActivateSheet, mcpSetSheetEnabled,
} from './index.js';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const WALLPAPER_RECORD = 'wallpaper.json.css';
const SETTINGS_RECORD = 'settings.json.css';
const PROMPT_NAME = 'operate_css';
const VERIFY_PROMPT_NAME = 'verify_css';
const VERIFY_DEFAULT_TASK = '全面验证当前激活的样式表并按工作流回报';
const PROMPT_DOC = new URL('../docs/ai-css-prompt.md', import.meta.url);

/** Read a named Chinese prompt block marked by `<!-- prompt:name -->` followed by a ~~~~text fence. */
function readPromptBlock(name) {
  const doc = readFileSync(PROMPT_DOC, 'utf8');
  const marker = '<!-- prompt:' + name + ' -->';
  const at = doc.indexOf(marker);
  if (at < 0) return null;
  const block = doc.slice(at + marker.length).match(/^\s*~~~~text\r?\n([\s\S]*?)\r?\n~~~~/);
  return block === null ? null : block[1];
}

/** @typedef {{ type: 'object', properties: Record<string, unknown>, required?: string[], additionalProperties?: boolean }} JsonSchema */

const TOOLS = [
  {
    name: 'list_sheets',
    description: 'List stylesheets in the dsh-custom-css directory with the active sheet and disabled set.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'read_sheet',
    description: 'Read one stylesheet (or record) from the dsh-custom-css directory.',
    inputSchema: { type: 'object', properties: { name: { type: 'string', description: 'Bare file name ending in .css' } }, required: ['name'], additionalProperties: false },
  },
  {
    name: 'write_sheet',
    description: 'Write full CSS text to a stylesheet (snapshots the previous content into history). Pass expectedRev (from read_sheet) to refuse overwriting a concurrent change.',
    inputSchema: { type: 'object', properties: { name: { type: 'string', description: 'Bare file name ending in .css' }, css: { type: 'string', description: 'Complete stylesheet text' }, expectedRev: { type: 'string', description: 'Optional rev from read_sheet; when present the write is rejected with rev-conflict if the sheet changed.' } }, required: ['name', 'css'], additionalProperties: false },
  },
  {
    name: 'activate_sheet',
    description: 'Make a stylesheet the active one without changing its enabled switch.',
    inputSchema: { type: 'object', properties: { name: { type: 'string', description: 'Existing stylesheet name' } }, required: ['name'], additionalProperties: false },
  },
  {
    name: 'set_sheet_enabled',
    description: 'Enable or disable one stylesheet in the active.json bookkeeping record.',
    inputSchema: { type: 'object', properties: { name: { type: 'string' }, enabled: { type: 'boolean' } }, required: ['name', 'enabled'], additionalProperties: false },
  },
  {
    name: 'get_wallpaper',
    description: 'Read the wallpaper record (image URL/path, fit, transparent, brightness, gallery, etc.).',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'update_wallpaper',
    description: 'Merge fields into the wallpaper record (e.g. image, fit, transparent, brightness).',
    inputSchema: { type: 'object', properties: { patch: { type: 'object', description: 'Fields to merge into the wallpaper record' } }, required: ['patch'], additionalProperties: false },
  },
  {
    name: 'get_settings',
    description: 'Read the dsh-custom-css settings record (rotation, mask, blur, clock, editor preferences, etc.).',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'update_settings',
    description: 'Merge fields into the settings record.',
    inputSchema: { type: 'object', properties: { patch: { type: 'object', description: 'Fields to merge into the settings record' } }, required: ['patch'], additionalProperties: false },
  },
];

async function readRecord(name) {
  try {
    const sheet = await mcpReadSheet(name);
    let record = null;
    try { record = JSON.parse(sheet.css); } catch { record = null; }
    return record !== null && typeof record === 'object' && !Array.isArray(record)
      ? { ok: true, record, rev: sheet.rev }
      : { ok: true, record: {}, raw: sheet.css, rev: sheet.rev };
  } catch (error) {
    if (error instanceof Error && error.message === 'not-found') return { ok: true, absent: true, record: {} };
    throw error;
  }
}

async function updateRecord(name, patch) {
  if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) throw new Error('bad-patch');
  const current = await readRecord(name);
  const next = { ...(current.record ?? {}), ...patch };
  const written = await mcpWriteSheet(name, JSON.stringify(next, null, 2) + '\n');
  return { ok: true, record: next, bytes: written.bytes, rev: written.rev };
}

async function callTool(name, args) {
  switch (name) {
    case 'list_sheets': return mcpListSheets();
    case 'read_sheet': {
      if (typeof args.name !== 'string') throw new Error('name-required');
      return mcpReadSheet(args.name);
    }
    case 'write_sheet': {
      if (typeof args.name !== 'string') throw new Error('name-required');
      if (typeof args.css !== 'string') throw new Error('css-required');
      if (args.expectedRev !== undefined) {
        if (typeof args.expectedRev !== 'string') throw new Error('expectedRev-must-be-string');
        const current = await mcpReadSheet(args.name);
        if (current.rev !== args.expectedRev) throw new Error('rev-conflict');
      }
      return mcpWriteSheet(args.name, args.css);
    }
    case 'activate_sheet': {
      if (typeof args.name !== 'string') throw new Error('name-required');
      return mcpActivateSheet(args.name);
    }
    case 'set_sheet_enabled': {
      if (typeof args.name !== 'string') throw new Error('name-required');
      if (typeof args.enabled !== 'boolean') throw new Error('enabled-required');
      return mcpSetSheetEnabled(args.name, args.enabled);
    }
    case 'get_wallpaper': return readRecord(WALLPAPER_RECORD);
    case 'update_wallpaper': return updateRecord(WALLPAPER_RECORD, args.patch);
    case 'get_settings': return readRecord(SETTINGS_RECORD);
    case 'update_settings': return updateRecord(SETTINGS_RECORD, args.patch);
    default: throw new Error('unknown-tool');
  }
}

function rpcError(id, code, message) {
  return { jsonrpc: '2.0', id: id ?? null, error: { code, message } };
}

async function handle(message) {
  if (message === null || typeof message !== 'object' || message.jsonrpc !== '2.0' || typeof message.method !== 'string') {
    return message?.id === undefined ? undefined : rpcError(message?.id, -32600, 'Invalid Request');
  }
  const hasId = message.id !== undefined;
  try {
    let result;
    switch (message.method) {
      case 'initialize':
        result = {
          protocolVersion: typeof message.params?.protocolVersion === 'string' ? message.params.protocolVersion : '2025-06-18',
          capabilities: { tools: {}, prompts: {} },
          serverInfo: { name: 'dsh-custom-css', version: pkg.version },
        };
        break;
      case 'notifications/initialized':
      case 'notifications/cancelled':
      case 'notifications/progress':
        return undefined;
      case 'ping':
        result = {};
        break;
      case 'tools/list':
        result = { tools: TOOLS };
        break;
      case 'prompts/list':
        result = {
          prompts: [{
            name: PROMPT_NAME,
            description: 'Instructions for an AI that edits DSH custom CSS through this server: MCP workflow, safety boundaries and DSH-specific pitfalls.',
            arguments: [{ name: 'task', description: 'What the user wants changed, in their own words.', required: true }],
          }, {
            name: VERIFY_PROMPT_NAME,
            description: 'Read-only verification workflow for the active DSH custom CSS: static audit, browser checks, evidence levels and a pass/fail/unverified report.',
            arguments: [{ name: 'task', description: 'Optional scope to focus on; defaults to a full verification of the active stylesheet.', required: false }],
          }],
        };
        break;
      case 'prompts/get': {
        const promptName = message.params?.name;
        if (promptName !== PROMPT_NAME && promptName !== VERIFY_PROMPT_NAME) throw new Error('unknown-prompt');
        const rawTask = message.params?.arguments?.task;
        let task;
        if (promptName === PROMPT_NAME) {
          if (typeof rawTask !== 'string' || rawTask.trim() === '') throw new Error('task-required');
          task = rawTask;
        } else {
          task = typeof rawTask === 'string' && rawTask.trim() !== '' ? rawTask : VERIFY_DEFAULT_TASK;
        }
        const block = readPromptBlock(promptName);
        if (block === null) throw new Error('prompt-template-missing');
        result = {
          description: promptName === PROMPT_NAME ? 'DSH custom CSS via MCP: workflow, safety, and pitfalls' : 'DSH custom CSS read-only verification: matrix, evidence levels, report',
          messages: [{ role: 'user', content: { type: 'text', text: block.replaceAll('{{TASK}}', task) } }],
        };
        break;
      }
      case 'tools/call': {
        const toolName = message.params?.name;
        if (typeof toolName !== 'string') { result = { content: [{ type: 'text', text: 'tool name required' }], isError: true }; break; }
        try {
          const value = await callTool(toolName, message.params?.arguments ?? {});
          result = { content: [{ type: 'text', text: JSON.stringify(value) }] };
        } catch (error) {
          result = { content: [{ type: 'text', text: error instanceof Error ? error.message : String(error) }], isError: true };
        }
        break;
      }
      default:
        if (!hasId) return undefined;
        return rpcError(message.id, -32601, 'Method not found: ' + message.method);
    }
    return hasId ? { jsonrpc: '2.0', id: message.id, result } : undefined;
  } catch (error) {
    return hasId ? rpcError(message.id, -32603, error instanceof Error ? error.message : String(error)) : undefined;
  }
}

function send(message) {
  if (message !== undefined) process.stdout.write(JSON.stringify(message) + '\n');
}

const input = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
const queue = [];
let busy = false;
async function drain() {
  if (busy) return;
  busy = true;
  while (queue.length > 0) {
    const line = queue.shift();
    if (typeof line !== 'string' || line.trim() === '') continue;
    let message;
    try { message = JSON.parse(line); } catch { send(rpcError(null, -32700, 'Parse error')); continue; }
    const responses = Array.isArray(message) ? await Promise.all(message.map(handle)) : [await handle(message)];
    for (const response of responses) send(response);
  }
  busy = false;
}
input.on('line', (line) => { queue.push(line); void drain(); });
input.on('close', () => { void drain(); });

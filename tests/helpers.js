// Test helpers: fake game/shell windows and schema loading from disk.
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createShellCore, loadSchemaSet } from '../tools/dev-shell/shell-core.js';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const SHELL_ORIGIN = 'https://app.example.test';
export const EXAMPLE_DIR = join(ROOT, 'games', '_example');

export const readJsonFile = (rel) => JSON.parse(readFileSync(join(ROOT, rel), 'utf8'));

export async function schemaSets() {
  const v1 = await loadSchemaSet(async (p) => readJsonFile(`sdk/schema/${p}`), 1);
  return { 1: v1 };
}

/** A game window and its parent. `sent` collects what the game posts. */
export function fakeWindows() {
  const listeners = new Set();
  const sent = [];
  const parent = { postMessage(message, targetOrigin) { sent.push({ message: structuredClone(message), targetOrigin }); } };
  const self = {
    addEventListener(type, fn) { if (type === 'message') listeners.add(fn); },
    removeEventListener(type, fn) { listeners.delete(fn); },
  };
  const deliver = (data, { source = parent, origin = SHELL_ORIGIN } = {}) => {
    for (const fn of [...listeners]) fn({ data: structuredClone(data), source, origin });
  };
  return { self, parent, sent, deliver, listeners };
}

export const replyTo = (request, payload) => ({ sdk: 'thinkgrow', v: request.v, id: request.id, type: 'reply', payload });

/** Wire an SDK instance to a shell-core over fake windows (async delivery, like postMessage). */
export function wireToCore(core, windows) {
  windows.parent.postMessage = (message) => {
    const result = core.receive(structuredClone(message));
    windows.log.push(result);
    if (result.reply) setTimeout(() => windows.deliver(result.reply), 0);
  };
  windows.log = [];
  return windows;
}

export const EXAMPLE_MANIFEST = Object.freeze({
  id: 'example-sums', name: '예제', version: '1.0.0', entry: 'index.html', sdk: '1',
  permissions: ['result', 'progress', 'save'], author: '예제',
});

export async function makeCore(overrides = {}) {
  return createShellCore({
    manifest: overrides.manifest ?? EXAMPLE_MANIFEST,
    startInfo: overrides.startInfo ?? { runId: 'run-1', alias: '연습생 1', lang: 'ko', mode: 'practice', config: {} },
    schemas: await schemaSets(),
    now: overrides.now,
    minProgressGapMs: overrides.minProgressGapMs,
    content: overrides.content,
  });
}

/** Copy the example game to a temp folder (default `_<name>`, which skips the folder = id rule), apply edits. */
export function tempGame(name, edit = () => {}, { folder = `_${name}` } = {}) {
  const base = mkdtempSync(join(tmpdir(), 'tg-game-'));
  const dir = join(base, folder);
  cpSync(EXAMPLE_DIR, dir, { recursive: true });
  const files = {
    read: (rel) => readFileSync(join(dir, rel), 'utf8'),
    write: (rel, text) => { mkdirSync(dirname(join(dir, rel)), { recursive: true }); writeFileSync(join(dir, rel), text); },
    manifest: (fn) => {
      const m = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));
      fn(m);
      writeFileSync(join(dir, 'manifest.json'), JSON.stringify(m, null, 2));
    },
  };
  edit(files);
  return { dir, cleanup: () => rmSync(base, { recursive: true, force: true }) };
}

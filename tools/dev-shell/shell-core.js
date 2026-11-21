/**
 * Shell-side protocol logic of the dev shell, without DOM or network.
 * It runs in the browser (tools/dev-shell/shell.js) and in Node tests.
 *
 * This is a reference for the app's real shell (stage S2/R): the app adds the
 * run token, the API calls and server-side checks; the message rules are these.
 *
 * The caller must check `event.source === iframe.contentWindow` before calling
 * receive(). With sandbox="allow-scripts allow-forms" (no allow-same-origin) the
 * game has an opaque origin, so event.origin is the string "null" and cannot be
 * used to identify the game. Replies must be posted with targetOrigin '*'.
 */
import { validate } from '../../sdk/schema/validate.js';
import { SDK_MAJOR, SDK_NAME, isSupportedMajor } from '../../sdk/thinkgrow-game-sdk.js';

const ID = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * @param {object} options
 * @param {object} options.manifest      package manifest (id, version, sdk, permissions)
 * @param {object} options.startInfo     fake start info: runId, alias, lang, mode, config
 * @param {object} options.schemas       { [major]: { index, files: { 'x.schema.json': schema } } }
 * @param {number} [options.currentMajor]
 * @param {() => number} [options.now]
 * @param {number} [options.minProgressGapMs] shell-side limit; the SDK sends at most 1/s
 * @param {object} [options.content] fake teacher content set, answers included:
 *        { id, title, items: [{ id, title, pairs: [{ left: 'text', right: 'text' }], extraLeft?: [...], extraRight?: [...] }] }.
 *        extraLeft/extraRight are texts of cards without a partner.
 *        The game gets it without the answers (opaque card ids) and asks with `check`.
 */
export function createShellCore({ manifest, startInfo, schemas, currentMajor = SDK_MAJOR,
  now = () => Date.now(), minProgressGapMs = 900, maxErrors = 20, content = null }) {
  const permissions = Array.isArray(manifest.permissions) ? [...manifest.permissions] : [];
  const gameMajor = Number(manifest.sdk) || currentMajor;
  let eventCounter = 0;
  const state = {
    ready: false, paused: false, ended: false, exited: false, exitReason: null,
    progress: null, result: null, saved: null, hasSaved: false, errors: [], lastProgressAt: -Infinity,
    checks: [],
  };
  let info = null;
  const contentSet = buildContent(content);

  function reply(request, payload) {
    return { sdk: SDK_NAME, v: request.v, id: request.id, type: 'reply', payload };
  }
  function ok(request, data) {
    return reply(request, data === undefined ? { ok: true } : { ok: true, data });
  }
  function fail(request, code, message) {
    return reply(request, { ok: false, error: { code, message: String(message).slice(0, 200) } });
  }

  function buildStartInfo() {
    return {
      ...startInfo,
      permissions,
      gameId: manifest.id,
      gameVersion: String(manifest.version),
      shellMajor: currentMajor,
    };
  }

  /**
   * Handle one message from the game.
   * @returns {{ignored?: boolean, reply: object|null, accepted: boolean, code?: string, type?: string, action?: string, detail?: string[]}}
   */
  function receive(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data) || data.sdk !== SDK_NAME) {
      return { ignored: true, reply: null, accepted: false, code: 'NOT_THINKGROW' };
    }
    const canReply = typeof data.id === 'string' && ID.test(data.id) && Number.isInteger(data.v);
    const reject = (code, message, detail) => ({
      reply: canReply && data.type !== 'exit' ? fail(data, code, message) : null,
      accepted: false, code, type: data.type, detail,
    });

    if (!Number.isInteger(data.v) || !isSupportedMajor(data.v, currentMajor)) {
      return reject('VERSION_UNSUPPORTED', `SDK major ${data.v} is not supported (shell ${currentMajor})`);
    }
    const set = schemas[data.v];
    if (!set) return reject('VERSION_UNSUPPORTED', `no schemas for SDK major ${data.v}`);
    const envErrors = validate(set.files[set.index.envelope], data, 'message');
    if (envErrors.length) return reject('INVALID_MESSAGE', envErrors[0], envErrors);
    const spec = set.index.messages[data.type];
    if (!spec || spec.from !== 'game') return reject('UNKNOWN_TYPE', `unknown message type ${data.type}`);
    const errors = validate(set.files[spec.schema], data, 'message');
    if (errors.length) return reject('INVALID_PAYLOAD', errors[0], errors);
    if (state.exited) return reject('EXITED', 'the game has exited');
    if (data.type !== 'ready' && !state.ready) return reject('NOT_READY', 'send ready first');
    if (spec.permission && !permissions.includes(spec.permission)) {
      return reject('PERMISSION_DENIED', `permission "${spec.permission}" is not declared in manifest.json`);
    }

    const p = data.payload;
    const done = (data2, action) => ({ reply: ok(data, data2), accepted: true, type: data.type, action });
    switch (data.type) {
      case 'ready': {
        if (!info) {
          const candidate = buildStartInfo();
          const infoErrors = validate(set.files[spec.replyData], candidate, 'startInfo');
          if (infoErrors.length) return reject('SHELL_ERROR', `fake start info is invalid: ${infoErrors[0]}`, infoErrors);
          info = candidate;
        }
        state.ready = true;
        return done(info);
      }
      case 'progress': {
        if (state.ended) return reject('RUN_ENDED', 'the run has ended');
        const t = now();
        if (t - state.lastProgressAt < minProgressGapMs) return reject('RATE_LIMITED', 'progress at most once per second');
        state.lastProgressAt = t;
        state.progress = { ...p };
        return done({});
      }
      case 'result': {
        if (state.result) return reject('ALREADY_SUBMITTED', 'one result per run');
        if (p.score > p.maxScore) return reject('INVALID_PAYLOAD', 'score is greater than maxScore');
        if (p.correct !== undefined && p.total !== undefined && p.correct > p.total) {
          return reject('INVALID_PAYLOAD', 'correct is greater than total');
        }
        state.result = { ...p };
        return done({ accepted: true });
      }
      case 'save': {
        if (state.ended) return reject('RUN_ENDED', 'the run has ended');
        state.saved = JSON.parse(JSON.stringify(p.state));
        state.hasSaved = true;
        return done({});
      }
      case 'load':
        return done({ state: state.hasSaved ? JSON.parse(JSON.stringify(state.saved)) : null });
      case 'content':
        return done({ set: contentSet ? contentSet.projection : null });
      case 'check': {
        if (state.ended) return reject('RUN_ENDED', 'the run has ended');
        const key = contentSet?.keys.get(p.itemId);
        if (!key) return reject('UNKNOWN_ITEM', 'no such item in the content set');
        const correct = key.has(`${p.leftId} ${p.rightId}`);
        state.checks.push({ itemId: p.itemId, leftId: p.leftId, rightId: p.rightId, correct });
        return done({ correct });
      }
      case 'error': {
        if (state.errors.length >= maxErrors) return reject('RATE_LIMITED', 'too many errors this run');
        state.errors.push({ ...p });
        return done({});
      }
      case 'exit':
        state.exited = true;
        state.exitReason = p.reason ?? 'completed';
        return { reply: null, accepted: true, type: 'exit', action: 'exit' };
      default:
        return reject('UNKNOWN_TYPE', `unknown message type ${data.type}`);
    }
  }

  /** Build a shell -> game event (pause, resume, end) and update state. */
  function event(type, payload = {}) {
    if (!['pause', 'resume', 'end'].includes(type)) throw new Error(`not a shell event: ${type}`);
    if (type === 'pause') state.paused = true;
    if (type === 'resume') state.paused = false;
    if (type === 'end') state.ended = true;
    eventCounter += 1;
    const message = { sdk: SDK_NAME, v: gameMajor, id: `s${eventCounter}`, type, payload };
    const set = schemas[gameMajor];
    if (set) {
      const errors = validate(set.files[set.index.messages[type].schema], message, 'event');
      if (errors.length) throw new Error(`invalid ${type} event: ${errors[0]}`);
    }
    return message;
  }

  return { receive, event, state, get startInfo() { return info; } };
}

const token = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
const shuffled = (items) => {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/**
 * The game's view of a fake content set (no answers, random card ids that do not pair up by name)
 * and the answer keys the shell keeps: itemId -> Set of "leftId rightId".
 */
function buildContent(content) {
  if (!content) return null;
  const keys = new Map();
  const items = content.items.map((item) => {
    const pairs = item.pairs.map((pair) => ({ ...pair, l: `l${token()}`, r: `r${token()}` }));
    keys.set(item.id, new Set(pairs.map((pair) => `${pair.l} ${pair.r}`)));
    return {
      id: item.id, type: 'matching', title: item.title ?? '', pairCount: pairs.length,
      left: shuffled([...pairs.map((pair) => ({ id: pair.l, text: pair.left })),
        ...(item.extraLeft ?? []).map((text) => ({ id: `l${token()}`, text }))]),
      right: shuffled([...pairs.map((pair) => ({ id: pair.r, text: pair.right })),
        ...(item.extraRight ?? []).map((text) => ({ id: `r${token()}`, text }))]),
    };
  });
  return { projection: { id: content.id, title: content.title ?? '', items }, keys };
}

/** Load one schema set given a fetcher (browser: fetch; Node: readFile). */
export async function loadSchemaSet(readJson, major = SDK_MAJOR) {
  const index = await readJson(`v${major}/index.json`);
  const names = new Set([index.envelope]);
  for (const spec of Object.values(index.messages)) {
    names.add(spec.schema);
    if (spec.replyData) names.add(spec.replyData);
  }
  const files = {};
  for (const name of names) files[name] = await readJson(`v${major}/${name}`);
  return { index, files };
}

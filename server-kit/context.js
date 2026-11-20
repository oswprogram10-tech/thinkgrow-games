'use strict';
// Identity: the gateway puts the caller in the `x-thinkgrow-context` header
// (base64url of UTF-8 JSON). The game trusts it as is; in production Cloud Run
// only lets the gateway call the game. The kit does not verify a signature.
const { sendJson } = require('./http');

const HEADER = 'x-thinkgrow-context';
const REQUIRED = ['actor_id', 'role', 'game_id', 'class_id', 'room_code', 'run_id', 'version'];
const ROLES = new Set(['teacher', 'student']);
const MAX_HEADER_CHARS = 4096;
const MAX_FIELD_CHARS = 200;
const MAX_NAME_CHARS = 40;
const FALLBACK_NAME = '플레이어';

// C0/C1 control characters and the Unicode line and paragraph separators (built from code points).
const CONTROL_CHARS = new RegExp(`[\x00-\x1f\x7f-\x9f${String.fromCharCode(0x2028, 0x2029)}]`, 'g');

/** Strip control characters, trim, and cut to 40 characters (code points). */
function cleanName(value) {
  if (typeof value !== 'string') return FALLBACK_NAME;
  const text = value.replace(CONTROL_CHARS, '').trim();
  const cut = Array.from(text).slice(0, MAX_NAME_CHARS).join('').trim();
  return cut || FALLBACK_NAME;
}

/**
 * Read the caller from a request (also works for the `req` of an `upgrade` event).
 * @returns {{actor_id, role, game_id, class_id, room_code, run_id, version, display_name}|null}
 */
function readContext(req) {
  const raw = req && req.headers ? req.headers[HEADER] : undefined;
  if (typeof raw !== 'string' || !raw || raw.length > MAX_HEADER_CHARS) return null;
  if (!/^[A-Za-z0-9_-]+={0,2}$/.test(raw)) return null;
  let value;
  try {
    value = JSON.parse(Buffer.from(raw.replace(/=+$/, ''), 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  for (const key of REQUIRED) {
    const field = value[key];
    if (typeof field !== 'string' || !field || field.length > MAX_FIELD_CHARS) return null;
  }
  if (!ROLES.has(value.role)) return null;
  const ctx = {};
  for (const key of REQUIRED) ctx[key] = value[key];
  ctx.display_name = cleanName(value.display_name);
  return Object.freeze(ctx);
}

/** Like readContext, but writes a 403 JSON response when there is no valid caller. */
function requireContext(req, res) {
  const ctx = readContext(req);
  if (!ctx) {
    sendJson(res, 403, { error: 'forbidden', message: 'x-thinkgrow-context가 없거나 올바르지 않습니다.' });
    return null;
  }
  return ctx;
}

module.exports = { HEADER, readContext, requireContext, cleanName };

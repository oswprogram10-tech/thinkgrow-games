'use strict';
// The data of one class, kept in memory. The gateway keeps the saved copy (kit/state): there is no
// state.json and no lock file any more. save() keeps the original guard: a class whose data would
// grow past the size the gateway can keep is rolled back to the last good copy and the request fails
// with STATE_WRITE_FAILED (the screens show "자료를 저장하지 못했습니다").
//
// data = {schema: 1, teachers: {}, sessions: {}, invites: {}, lessons, classes, runs}
// teachers/sessions/invites stay empty (the gateway knows who is calling); they are kept so the shape
// matches the original store and its exports.
const KEYS = ['teachers', 'sessions', 'invites', 'lessons', 'classes', 'runs'];
// The gateway's limit is 12MB for the whole body {state: {run_id, data}}; leave room for the wrapper.
const MAX_BYTES = 12 * 1024 * 1024 - 64 * 1024;

function empty() {
  return { schema: 1, teachers: {}, sessions: {}, invites: {}, lessons: {}, classes: {}, runs: {} };
}

/** Check the shape of saved data (same rule as the original Store.load). Throws on anything else. */
function checkData(data) {
  if (!data || data.schema !== 1 || !KEYS.every((k) => data[k] && typeof data[k] === 'object' && !Array.isArray(data[k]))) {
    throw Error('STATE_SCHEMA');
  }
  return data;
}

class MemoryStore {
  constructor(data = null, { maxBytes = MAX_BYTES } = {}) {
    this.maxBytes = maxBytes;
    this.data = data ? checkData(data) : empty();
    this.lastGood = JSON.stringify(this.data);
    if (Buffer.byteLength(this.lastGood) > this.maxBytes) throw Error('STATE_TOO_LARGE');
  }

  save() {
    const raw = JSON.stringify(this.data);
    if (Buffer.byteLength(raw) > this.maxBytes) {
      this.data = JSON.parse(this.lastGood);
      const failed = Error('STATE_WRITE_FAILED');
      failed.code = 'STATE_WRITE_FAILED';
      throw failed;
    }
    this.lastGood = raw;
  }

  export() { return JSON.parse(JSON.stringify(this.data)); }
}

module.exports = { MemoryStore, checkData, empty, MAX_BYTES };

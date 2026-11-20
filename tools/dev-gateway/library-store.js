// GAME-S3: a stand-in for the app's content-sharing service (GAME-S1, cloud/game_content_shares.py)
// and for what the app's internal library route adds in front of it (GAME-S2,
// cloud/server_game_service.py library_gateway / _library_call). It lives in the memory of the gateway
// process; nothing is written to disk (the launcher page has a button that empties it).
//
// Same as the app (what a game screen can run into): the two confirmations, the body must be an object
// of at most 1MB, the same teacher publishing the same content gets the same share, only the owner can
// withdraw, withdrawn and hidden shares disappear from list and detail, answers carry no owner id and
// no storage value, the list is newest first with 30 a page and a cursor, `get(..., {purpose:'import'})`
// counts one import per teacher, share and day (never the owner), a teacher cannot report their own
// share, one report per teacher and share, the daily and per-minute limits, and the error codes and
// Korean messages.
//
// Different from the app: no Firestore or Cloud Storage; no install check (every fake teacher "has the
// game installed", so GAME_NOT_INSTALLED never appears); no marketplace payment check; the search text
// is lower-cased and whitespace-collapsed only (the app's marketplace normaliser is not copied); the
// canonical body uses JavaScript's key order and number printing (Python prints 1.0 as 1.0); the
// operator "hide" is a method here (the launcher button), in the app it is the review tool.
import { createHash } from 'node:crypto';

export const COLLECTION_LIMITS = {
  MAX_BODY_BYTES: 1024 * 1024,
  MAX_PUBLISHED_PER_TEACHER: 200,
  MAX_PUBLISH_PER_DAY: 50,
  MAX_DETAIL_PER_DAY: 500,
  LIST_PAGE_SIZE: 30,
  LIST_SCAN_LIMIT: 300,
  MINE_LIMIT: 300,
  TITLE_MAX: 80,
  DESCRIPTION_MAX: 500,
  TAG_MAX_COUNT: 10,
  TAG_MAX_LENGTH: 20,
  AUTHOR_NAME_MAX: 40,
  REPORT_REASON_MAX: 500,
  REQUESTS_PER_MINUTE: 60,
};
const L = COLLECTION_LIMITS;

// Elementary-only lists (the app's SUBJECTS and GRADE_BANDS in cloud/game_content_shares.py).
export const SUBJECTS = ['국어', '수학', '사회', '과학', '영어', '도덕', '실과', '체육', '음악', '미술', '바른 생활', '슬기로운 생활', '즐거운 생활'];
export const GRADE_BANDS = ['초등 1~2학년', '초등 3~4학년', '초등 5~6학년'];

const KIND_RE = /^[a-z][a-z0-9_]{1,30}$/;
const SHARE_ID_RE = /^[0-9a-f]{64}$/;
const PUBLISH_KEYS = ['kind', 'title', 'description', 'subject', 'grade_band', 'tags', 'data', 'rights_confirmed', 'privacy_reviewed'];

export class LibraryError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
const fail = (message, status, code) => new LibraryError(message, status, code);
const notFound = () => fail('나눔 중인 게임 자료를 찾을 수 없습니다.', 404, 'GAME_CONTENT_SHARE_NOT_FOUND');

/** Sorted-key compact JSON: same content gives the same bytes and hash (app: canonical_body). */
function canonical(value) {
  if (value === null || typeof value !== 'object') {
    if (typeof value === 'number' && !Number.isFinite(value)) throw new TypeError('not finite');
    if (value === undefined || typeof value === 'function' || typeof value === 'symbol' || typeof value === 'bigint') throw new TypeError('not json');
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return `[${value.map((item) => canonical(item === undefined ? null : item)).join(',')}]`;
  const keys = Object.keys(value).filter((key) => value[key] !== undefined).sort();
  return `{${keys.map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
}

function canonicalBody(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw fail('게임 자료 본문은 JSON 객체여야 합니다.', 400, 'GAME_CONTENT_INVALID');
  let raw;
  try { raw = canonical(data); } catch { throw fail('게임 자료 본문은 JSON 객체여야 합니다.', 400, 'GAME_CONTENT_INVALID'); }
  if (Buffer.byteLength(raw, 'utf8') > L.MAX_BODY_BYTES) throw fail('게임 자료 본문은 1MB까지입니다. 자료를 줄여 주세요.', 413, 'GAME_CONTENT_TOO_LARGE');
  return raw;
}

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex');
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000b-\u001f]/;

function text(value, label, limit, required) {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string') throw fail(`${label}을(를) 확인해 주세요.`, 400, 'INVALID_REQUEST');
  value = value.trim();
  const length = Array.from(value).length;
  if ((required && !value) || length > limit) {
    if (required) throw fail(`${label}은(는) 1~${limit}자로 입력해 주세요.`, 400, 'INVALID_REQUEST');
    throw fail(`${label}은(는) ${limit}자까지 입력할 수 있습니다.`, 400, 'INVALID_REQUEST');
  }
  if (CONTROL.test(value)) throw fail(`${label}을(를) 확인해 주세요.`, 400, 'INVALID_REQUEST');
  return value;
}

function choice(value, label, allowed) {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value !== 'string' || !allowed.includes(value.trim())) throw fail(`${label}은(는) 초등 목록에 있는 값만 고를 수 있습니다.`, 400, 'INVALID_REQUEST');
  return value.trim();
}

function tagList(value) {
  if (value === undefined || value === null) return [];
  const message = `태그는 ${L.TAG_MAX_LENGTH}자 이하 문자열 ${L.TAG_MAX_COUNT}개까지 입력할 수 있습니다.`;
  if (!Array.isArray(value) || value.length > L.TAG_MAX_COUNT
      || value.some((tag) => typeof tag !== 'string' || !tag.trim() || Array.from(tag.trim()).length > L.TAG_MAX_LENGTH)) throw fail(message, 400, 'INVALID_REQUEST');
  const tags = [];
  for (const tag of value) if (!tags.includes(tag.trim())) tags.push(tag.trim());
  return tags;
}

/** The publisher's display name at publish time, without control characters (app: _author_name). */
function authorName(value) {
  if (typeof value !== 'string') return '선생님';
  const cleaned = Array.from(value).filter((ch) => ch.codePointAt(0) >= 32 && ch !== ' ' && ch !== ' ').join('').trim();
  return Array.from(cleaned).slice(0, L.AUTHOR_NAME_MAX).join('') || '선생님';
}

const searchText = (value) => String(value).normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();

function shareIdOf(value) {
  if (typeof value !== 'string' || !SHARE_ID_RE.test(value)) throw notFound();
  return value;
}

function encodeCursor(pair) {
  return Buffer.from(JSON.stringify([pair[0], pair[1]]), 'utf8').toString('base64url');
}

function decodeCursor(value) {
  const bad = fail('페이지 위치를 확인해 주세요.', 400, 'INVALID_REQUEST');
  if (!value) return null;
  if (typeof value !== 'string' || value.length > 400) throw bad;
  let data;
  try { data = JSON.parse(Buffer.from(value, 'base64url').toString('utf8')); } catch { throw bad; }
  if (!Array.isArray(data) || data.length !== 2 || typeof data[0] !== 'string' || data[0].length > 64
      || typeof data[1] !== 'string' || !SHARE_ID_RE.test(data[1])) throw bad;
  return data;
}

const before = (a, b) => (a[0] !== b[0] ? a[0] < b[0] : a[1] < b[1]);

export class LibraryStore {
  /** @param {{clock?: () => number}} [options] clock gives milliseconds (tests use it for the day and minute limits) */
  constructor({ clock = () => Date.now() } = {}) {
    this.clock = clock;
    this.shares = new Map(); // id -> record (owner_id stays in here; public rows never carry it)
    this.reports = new Map(); // `${reporter}:${share}` -> report
    this.usage = new Map(); // `${teacher}:${day}` -> {publish_count, detail_count}
    this.imports = new Set(); // `${teacher}:${share}:${day}`
    this.hits = new Map(); // session id -> [ms]
    this.lastPublished = 0;
  }

  clear() {
    this.shares.clear(); this.reports.clear(); this.usage.clear(); this.imports.clear(); this.hits.clear();
  }

  /** Operator stand-in: the review tool hides a published share. Returns false when there is nothing to hide. */
  hide(id) {
    const share = this.shares.get(id);
    if (!share || share.status === 'hidden') return false;
    share.status = 'hidden';
    return true;
  }

  /** What the launcher page lists (a developer view: it is the only place the owner shows). */
  summaries(gameId) {
    return [...this.shares.values()].filter((share) => !gameId || share.game_id === gameId).map((share) => ({
      id: share.id, title: share.title, kind: share.kind, status: share.status, author_name: share.author_name,
      import_count: share.import_count, reports: [...this.reports.values()].filter((r) => r.share_id === share.id).length,
    }));
  }

  /** The reports filed so far (tests: "the report arrived"). */
  reportsFor(id) {
    return [...this.reports.values()].filter((report) => report.share_id === id).map((report) => ({ ...report }));
  }

  _day() { return new Date(this.clock()).toISOString().slice(0, 10); }

  _rateCheck(sessionId) {
    const now = this.clock();
    const hits = this.hits.get(sessionId) ?? [];
    while (hits.length && now - hits[0] >= 60000) hits.shift();
    if (hits.length >= L.REQUESTS_PER_MINUTE) {
      this.hits.set(sessionId, hits);
      throw fail('게임 자료 나눔 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.', 429, 'GAME_CONTENT_RATE_LIMITED');
    }
    hits.push(now);
    this.hits.set(sessionId, hits);
  }

  _reserve(teacherId, field, limit, message, code) {
    const key = `${teacherId}:${this._day()}`;
    const row = this.usage.get(key) ?? { publish_count: 0, detail_count: 0 };
    if (row[field] + 1 > limit) throw fail(message, 429, code);
    row[field] += 1;
    this.usage.set(key, row);
  }

  _publicRow(share, teacherId) {
    return {
      id: share.id, game_id: share.game_id, kind: share.kind, title: share.title, description: share.description,
      subject: share.subject, grade_band: share.grade_band, tags: [...share.tags], author_name: share.author_name,
      game_version: share.game_version, bytes: share.bytes, content_sha256: share.content_sha256,
      import_count: share.import_count, published_at: share.published_at, is_owner: share.owner_id === teacherId,
    };
  }

  /**
   * One request of a game screen. `teacher` is {id, name}, `game` is {id, version, kinds} (all from the
   * session, never from `args`), `sessionId` keys the per-minute limit.
   */
  call(teacher, game, op, args, sessionId) {
    if (!args || typeof args !== 'object' || Array.isArray(args)) throw fail('요청 형식이 올바르지 않습니다.', 400, 'INVALID_REQUEST');
    this._rateCheck(sessionId);
    const notAllowed = fail('이 게임은 이 종류의 자료를 나눌 수 없습니다.', 403, 'GAME_CONTENT_SHARING_NOT_ALLOWED');
    if (op === 'publish') {
      if (!game.kinds.includes(args.kind)) throw notAllowed;
      const item = {};
      for (const key of PUBLISH_KEYS) if (key in args) item[key] = args[key];
      return this._publish(teacher, game, item);
    }
    if (op === 'list') {
      const kind = args.kind;
      if (kind !== undefined && kind !== null && kind !== '' && !game.kinds.includes(kind)) throw notAllowed;
      const query = {};
      for (const key of ['q', 'subject', 'grade_band', 'cursor']) if (key in args) query[key] = args[key];
      if (kind || game.kinds.length === 1) query.kind = kind || game.kinds[0];
      const result = this._list(teacher, game, query);
      return { ...result, items: result.items.filter((row) => row.game_id === game.id && game.kinds.includes(row.kind)) };
    }
    if (op === 'mine') {
      const result = this._mine(teacher, game);
      return { ...result, items: result.items.filter((row) => row.game_id === game.id && game.kinds.includes(row.kind)) };
    }
    // get, withdraw, report: the share must be of this game and one of its kinds (404 otherwise).
    const id = shareIdOf(args.id);
    const known = this.shares.get(id);
    if (!known || known.game_id !== game.id || !game.kinds.includes(known.kind)) throw notFound();
    if (op === 'get') return this._get(teacher, game, id, args.purpose || '');
    if (op === 'withdraw') return this._withdraw(teacher, id);
    return this._report(teacher, id, args.reason);
  }

  _publish(teacher, game, payload) {
    if (payload.rights_confirmed !== true || payload.privacy_reviewed !== true) {
      throw fail('공유 권리와 개인정보가 없음을 각각 확인해야 게시할 수 있습니다.', 400, 'SHARE_REVIEW_REQUIRED');
    }
    if (typeof payload.kind !== 'string' || !KIND_RE.test(payload.kind)) throw fail('자료 종류를 확인해 주세요.', 400, 'INVALID_REQUEST');
    const title = text(payload.title, '제목', L.TITLE_MAX, true);
    const description = text(payload.description, '설명', L.DESCRIPTION_MAX, false);
    const subject = choice(payload.subject, '교과', SUBJECTS);
    const gradeBand = choice(payload.grade_band, '학년군', GRADE_BANDS);
    const tags = tagList(payload.tags);
    const raw = canonicalBody(payload.data);
    const sha = sha256(raw);
    const id = sha256([teacher.id, game.id, payload.kind, sha].join('\n'));
    const existing = this.shares.get(id);
    if (existing) {
      if (existing.status === 'published') return { id, status: 'published', already_published: true, revived: false, content_sha256: sha, bytes: existing.bytes };
      if (existing.status === 'hidden') throw fail('운영자가 숨긴 자료는 다시 올릴 수 없습니다.', 409, 'GAME_CONTENT_SHARE_HIDDEN');
    }
    const published = [...this.shares.values()].filter((share) => share.owner_id === teacher.id && share.status === 'published').length;
    if (published >= L.MAX_PUBLISHED_PER_TEACHER) {
      throw fail(`나눔 중인 게임 자료는 ${L.MAX_PUBLISHED_PER_TEACHER}개까지입니다. 철회한 뒤 다시 올려 주세요.`, 429, 'GAME_CONTENT_SHARE_LIMIT');
    }
    this._reserve(teacher.id, 'publish_count', L.MAX_PUBLISH_PER_DAY, `게임 자료는 하루 ${L.MAX_PUBLISH_PER_DAY}개까지 올릴 수 있습니다. 내일 다시 올려 주세요.`, 'GAME_CONTENT_DAILY_PUBLISH_LIMIT');
    // Newest first with a unique time: two publishes in one millisecond still sort in publishing order.
    this.lastPublished = Math.max(this.clock(), this.lastPublished + 1);
    const metadata = {
      title, description, subject, grade_band: gradeBand, tags, author_name: authorName(teacher.name),
      game_version: String(game.version ?? '').slice(0, 64),
      search_blob: searchText([title, description, subject, gradeBand, tags.join(' '), payload.kind].join(' ')),
      published_at: new Date(this.lastPublished).toISOString(), withdrawn_at: null,
    };
    if (existing) {
      Object.assign(existing, metadata, { status: 'published' });
      return { id, status: 'published', already_published: false, revived: true, content_sha256: sha, bytes: Buffer.byteLength(raw, 'utf8') };
    }
    this.shares.set(id, {
      id, owner_id: teacher.id, game_id: game.id, kind: payload.kind, ...metadata,
      bytes: Buffer.byteLength(raw, 'utf8'), content_sha256: sha, body: raw, status: 'published', import_count: 0,
    });
    return { id, status: 'published', already_published: false, revived: false, content_sha256: sha, bytes: Buffer.byteLength(raw, 'utf8') };
  }

  _withdraw(teacher, id) {
    const share = this.shares.get(id);
    if (!share || share.owner_id !== teacher.id) throw fail('본인이 올린 게임 자료만 철회할 수 있습니다.', 404, 'GAME_CONTENT_SHARE_NOT_FOUND');
    if (share.status === 'published') { share.status = 'withdrawn'; share.withdrawn_at = new Date(this.clock()).toISOString(); }
    return { id, status: share.status }; // withdrawn stays withdrawn, hidden stays hidden
  }

  _mine(teacher, game) {
    const rows = [...this.shares.values()].filter((share) => share.owner_id === teacher.id && share.game_id === game.id)
      .sort((a, b) => (a.published_at < b.published_at ? 1 : a.published_at > b.published_at ? -1 : 0)).slice(0, L.MINE_LIMIT)
      .map((share) => ({ ...this._publicRow(share, teacher.id), status: share.status, hidden: share.status === 'hidden', withdrawn_at: share.withdrawn_at }));
    return { items: rows };
  }

  _list(teacher, game, query) {
    const kind = query.kind ? (KIND_RE.test(query.kind) ? query.kind : (() => { throw fail('자료 종류를 확인해 주세요.', 400, 'INVALID_REQUEST'); })()) : '';
    const rawNeedle = query.q ?? '';
    if (typeof rawNeedle !== 'string' || Array.from(rawNeedle).length > 100) throw fail('검색어를 확인해 주세요.', 400, 'INVALID_REQUEST');
    const needle = searchText(rawNeedle);
    const subject = choice(query.subject, '교과', SUBJECTS);
    const gradeBand = choice(query.grade_band, '학년군', GRADE_BANDS);
    const cursor = decodeCursor(query.cursor);
    const all = [...this.shares.values()].filter((share) => share.game_id === game.id && share.status === 'published')
      .map((share) => ({ pair: [share.published_at, share.id], share }))
      .filter((item) => !cursor || before(item.pair, cursor))
      .sort((a, b) => (before(a.pair, b.pair) ? 1 : before(b.pair, a.pair) ? -1 : 0));
    const rows = all.slice(0, L.LIST_SCAN_LIMIT);
    const moreBatch = all.length > L.LIST_SCAN_LIMIT;
    const items = [];
    let lastPair = null;
    let stoppedAt = null;
    for (let index = 0; index < rows.length; index += 1) {
      const { pair, share } = rows[index];
      lastPair = pair;
      if (share.status !== 'published' || (kind && share.kind !== kind) || (subject && share.subject !== subject)
          || (gradeBand && share.grade_band !== gradeBand)) continue;
      if (needle && !share.search_blob.includes(needle)) continue;
      items.push(this._publicRow(share, teacher.id));
      if (items.length >= L.LIST_PAGE_SIZE) { stoppedAt = index; break; }
    }
    const more = moreBatch || (stoppedAt !== null && stoppedAt < rows.length - 1);
    return { items, next_cursor: more && lastPair ? encodeCursor(lastPair) : null };
  }

  _get(teacher, game, id, purpose) {
    if (!['', null, 'view', 'import'].includes(purpose)) throw fail('요청 목적을 확인해 주세요.', 400, 'INVALID_REQUEST');
    const share = this.shares.get(id);
    if (!share) throw notFound();
    const isOwner = share.owner_id === teacher.id;
    if (!(share.status === 'published' || (share.status === 'withdrawn' && isOwner))) throw notFound();
    this._reserve(teacher.id, 'detail_count', L.MAX_DETAIL_PER_DAY, `게임 자료는 하루 ${L.MAX_DETAIL_PER_DAY}번까지 열어 볼 수 있습니다. 내일 다시 이용해 주세요.`, 'GAME_CONTENT_DAILY_READ_LIMIT');
    const row = this._publicRow(share, teacher.id);
    row.status = share.status;
    if (purpose === 'import' && share.status === 'published' && !isOwner) {
      const marker = `${teacher.id}:${id}:${this._day()}`;
      if (!this.imports.has(marker)) {
        this.imports.add(marker);
        share.import_count += 1;
        row.import_count += 1;
      }
    }
    row.data = JSON.parse(share.body);
    return row;
  }

  _report(teacher, id, reason) {
    if (typeof reason !== 'string' || !reason.trim() || Array.from(reason.trim()).length > L.REPORT_REASON_MAX) {
      throw fail('신고 사유는 1~500자로 입력해 주세요.', 400, 'INVALID_REPORT_REASON');
    }
    const share = this.shares.get(id);
    if (!share || share.status !== 'published') throw fail('신고할 수 있는 나눔 중인 게임 자료를 찾을 수 없습니다.', 404, 'GAME_CONTENT_SHARE_NOT_FOUND');
    if (share.owner_id === teacher.id) throw fail('본인이 올린 게임 자료는 신고할 수 없습니다. 나눔 철회를 이용해 주세요.', 400, 'CANNOT_REPORT_OWN_GAME_CONTENT');
    const key = `${teacher.id}:${id}`;
    const existing = this.reports.get(key);
    if (existing) return { id: existing.id, status: existing.status, already_reported: true };
    const report = { id: sha256(`${teacher.id}:game_content:${id}`), share_id: id, reporter_id: teacher.id, reason: reason.trim(), status: 'open' };
    this.reports.set(key, report);
    return { id: report.id, status: 'open', already_reported: false };
  }
}

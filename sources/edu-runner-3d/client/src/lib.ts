import type { Library, Question } from './types';

// Every address goes through TgClient (the session path of the gateway); nothing is absolute.
export function gamePath(path = ''): string {
  const tg = window.TgClient;
  return tg ? tg.url(path) : `./${path.replace(/^\/+/, '')}`;
}

export function gameSocketPath(): string {
  return gamePath('socket.io');
}

export const uuid = (): string => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));

export class ApiError extends Error { constructor(message: string, public status: number) { super(message); } }

// The caller is known to the server (gateway identity): no login, no cookie. TgClient.fetch retries while the game restores its state.
export async function api<T>(path: string, opt: { method?: string; body?: unknown } = {}): Promise<T> {
  const init: RequestInit = {
    method: opt.method,
    headers: { 'Content-Type': 'application/json' },
    body: opt.body ? JSON.stringify(opt.body) : undefined,
  };
  const url = 'api' + path;
  const r = window.TgClient ? await window.TgClient.fetch(url, init) : await fetch(gamePath(url), { ...init, credentials: 'omit' });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError((j as { error?: string }).error || '요청 실패', r.status);
  return j as T;
}

export function toast(msg: string): void {
  const t = document.createElement('div'); t.className = 'fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-5 py-3 font-bold text-paper'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2200);
}

export function parseCSV(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], cell = '', inQ = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else inQ = false; } else cell += c; }
    else if (c === '"') inQ = true;
    else if (c === ',' || c === '\t') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

// The answer cell: a mark or a word. In the 2nd cell a word may go on ("맞음(O)"); further right only the bare mark/word counts.
const ANSWER_START = /^[oOxXｏｘ○◯⭕×✕❌]$|^(참|거짓|맞|틀)/u;
const ANSWER_ONLY = /^([oOxXｏｘ○◯⭕×✕❌]|참|거짓|맞음|틀림|맞다|틀리다)$/u;

/**
 * Questions from a CSV or tab-separated file: statement, O or X, explanation.
 * A hand-written file often has a comma inside the text without quotes ("물은 0도에서 얼고, 100도에서 끓는다,O,…"):
 * the answer is then looked for further right, the cells before it are the statement and those after it the explanation.
 * `skipped` counts the rows that could not be read (a heading in the first row is not counted).
 */
export function csvImport(text: string): { questions: Question[]; skipped: number } {
  const questions: Question[] = [];
  let skipped = 0;
  parseCSV(text).forEach((r, rowIndex) => {
    if (!r.some(c => c.trim())) return;
    let at = r.length >= 2 && ANSWER_START.test(r[1].trim()) ? 1 : -1;
    for (let i = 2; at < 0 && i < r.length; i++) if (ANSWER_ONLY.test(r[i].trim())) at = i;
    const statement = r.slice(0, Math.max(at, 0)).join(',').trim();
    if (at < 0 || !statement) { if (rowIndex > 0) skipped++; return; }
    const a = r[at].trim();
    questions.push({ id: uuid(), statement, correctAnswer: /^[oOｏ○◯⭕]|^(참|맞)/u.test(a) ? 'O' : 'X', explanation: r.slice(at + 1).join(',').trim() });
  });
  return { questions, skipped };
}

/**
 * A text file as a string: UTF-8 (with or without BOM), or, when that is not valid UTF-8, the Korean
 * Windows encoding (EUC-KR/CP949) that Excel's plain "CSV" saves (File.text() would turn it into �).
 */
export function decodeText(bytes: ArrayBuffer): string {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { return new TextDecoder('euc-kr').decode(bytes); }
}

/** Today as YYYY-MM-DD (local time), for file names. */
export const today = (): string => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// File names are plain ASCII: some Chrome builds save a Korean <a download> name of a blob as "download" (no extension).
export function downloadCsv(filename: string, rows: (string | number)[][]): void {
  const csv = '﻿' + rows.map(r => r.map(v => `"${(typeof v === 'string' && /^[\s]*[=+@-]/.test(v) ? "'" + v : String(v ?? '')).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = filename; a.click();
}

/** A JSON file to save (a map to take to another class). */
export function downloadJson(filename: string, value: unknown): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }));
  a.download = filename; a.click();
}

// ---- content sharing between teachers (the app's ThinkgrowGame.library; only a teacher of an installed game has it)
export const SHARE_KIND = 'question_set';
// The lists the app accepts (elementary only). A value of the game that is not in them ("전학년", "기타") is sent as empty.
export const SHARE_GRADES = ['초등 1~2학년', '초등 3~4학년', '초등 5~6학년'];
export const SHARE_SUBJECTS = ['국어', '수학', '사회', '과학', '영어', '도덕', '실과', '체육', '음악', '미술', '바른 생활', '슬기로운 생활', '즐거운 생활'];
export const shareGrade = (v: string): string => (SHARE_GRADES.includes(v) ? v : '');
export const shareSubject = (v: string): string => (SHARE_SUBJECTS.includes(v) ? v : '');

/** The library of the page, or null when there is none for question sets (then the screen is the one without sharing). */
export function getLibrary(): Library | null {
  const lib = window.ThinkgrowGame?.library;
  return lib && Array.isArray(lib.kinds) && lib.kinds.includes(SHARE_KIND) ? lib : null;
}

/** What to tell the teacher about a failed sharing call. The code decides; anything else shows the server's own message. */
export function shareError(e: unknown): string {
  const err = e as { code?: string; message?: string };
  switch (err?.code) {
    case 'SHARE_REVIEW_REQUIRED': return '권리와 개인정보, 두 가지를 모두 확인해야 올릴 수 있습니다.';
    case 'GAME_CONTENT_TOO_LARGE': return '맵이 너무 커서 올릴 수 없습니다(1MB까지). 문항을 줄여 주세요.';
    case 'GAME_CONTENT_SHARE_LIMIT': return '나눔 중인 자료가 한도에 닿았습니다. 철회한 뒤 다시 올려 주세요.';
    case 'GAME_CONTENT_DAILY_PUBLISH_LIMIT': return '오늘 올릴 수 있는 횟수를 모두 썼습니다. 내일 다시 올려 주세요.';
    case 'GAME_CONTENT_DAILY_READ_LIMIT': return '오늘 열어 볼 수 있는 횟수를 모두 썼습니다. 내일 다시 이용해 주세요.';
    case 'GAME_NOT_INSTALLED': return '이 게임을 설치한 선생님만 나눔을 쓸 수 있습니다. 공동 담당 선생님은 설치한 선생님께 부탁해 주세요.';
    case 'GAME_CONTENT_RATE_LIMITED': return '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.';
    default: return err?.message || '나눔 요청을 처리하지 못했습니다.';
  }
}

/** A share body is written by another teacher: read it as plain values only and keep it short (it is shown as text, never as markup). */
export function previewOf(data: unknown): { title: string; questions: { statement: string; answer: 'O' | 'X'; explanation: string }[] } {
  const d = data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
  const qs = Array.isArray(d.questions) ? d.questions : [];
  return {
    title: typeof d.title === 'string' ? d.title.slice(0, 200) : '',
    questions: qs.slice(0, 200).map((q) => {
      const o = q && typeof q === 'object' ? (q as Record<string, unknown>) : {};
      return {
        statement: typeof o.statement === 'string' ? o.statement.slice(0, 400) : '',
        answer: o.correctAnswer === 'X' ? 'X' as const : 'O' as const,
        explanation: typeof o.explanation === 'string' ? o.explanation.slice(0, 400) : '',
      };
    }),
  };
}

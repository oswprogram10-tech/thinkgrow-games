import type { Question } from './types';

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
  const t = document.createElement('div'); t.className = 'fixed bottom-5 left-1/2 z-30 -translate-x-1/2 rounded-xl bg-black/85 px-[18px] py-2.5 text-slate-100'; t.textContent = msg;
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

export function csvToQuestions(text: string): Question[] {
  return parseCSV(text)
    .filter(r => r.length >= 2 && r[0].trim() && /^[oOxX]$|^(참|거짓|맞|틀)/.test(r[1].trim()))
    .map(r => ({ id: uuid(), statement: r[0].trim(), correctAnswer: /^[oO]|^(참|맞)/.test(r[1].trim()) ? 'O' : 'X', explanation: (r[2] || '').trim() }));
}

export function downloadCsv(filename: string, rows: (string | number)[][]): void {
  const csv = '﻿' + rows.map(r => r.map(v => `"${(typeof v === 'string' && /^[\s]*[=+@-]/.test(v) ? "'" + v : String(v ?? '')).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = filename; a.click();
}

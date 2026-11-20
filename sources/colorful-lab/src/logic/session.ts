// Teacher settings and saved progress for a run (M9).
// Pure module (no DOM): `node --test` loads it directly (type stripping).
//
// Start info `config` (all optional):
//   { "chapters": [1, 2] }  only these chapters (1: 식물·물, 2: 자석·빛 - 3~4학년군; 3: 산과 염기, 4: 전기 - 5~6학년군)
//   { "grade": 5 }          the chapters of the grade band: 3·4 -> [1, 2], 5·6 -> [3, 4]
// Grade bands, not single grades: the 2022 curriculum's textbooks place units in different grades and terms.
// `chapters` wins over `grade`. Anything else (or nothing valid) means every chapter.

const GRADE_CHAPTERS: Record<number, number[]> = { 3: [1, 2], 4: [1, 2], 5: [3, 4], 6: [3, 4] };

export function chaptersFromConfig(config: Record<string, unknown> | null | undefined, allChapterIds: number[]): number[] {
  const valid = (ids: number[]) => allChapterIds.filter((id) => ids.includes(id));
  const chapters = config?.chapters;
  if (Array.isArray(chapters)) {
    const picked = valid(chapters.map((c) => Number(c)).filter((n) => Number.isInteger(n)));
    if (picked.length > 0) return picked;
  }
  const grade = Number(config?.grade);
  if (Number.isInteger(grade) && GRADE_CHAPTERS[grade]) {
    const picked = valid(GRADE_CHAPTERS[grade]);
    if (picked.length > 0) return picked;
  }
  return [...allChapterIds];
}

export interface SavedProgress {
  v: 1;
  cleared: string[];
  /** Play time so far (pauses left out), so durationMs goes on after a reload. */
  elapsedMs: number;
}

export function progressToSave(cleared: Iterable<string>, elapsedMs: number): SavedProgress {
  return { v: 1, cleared: [...cleared], elapsedMs: Math.max(0, Math.round(elapsedMs)) };
}

/** Play time saved earlier in this run (0 when missing or odd; at most a day). */
export function elapsedFromSaved(saved: unknown): number {
  const ms = Number((saved as { elapsedMs?: unknown } | null)?.elapsedMs);
  return Number.isFinite(ms) && ms > 0 ? Math.min(ms, 86400000) : 0;
}

/** Stage ids cleared earlier in this run (only ids of the stages in play; anything malformed is ignored). */
export function clearedFromSaved(saved: unknown, stageIds: string[]): string[] {
  if (!saved || typeof saved !== 'object') return [];
  const cleared = (saved as { cleared?: unknown }).cleared;
  if (!Array.isArray(cleared)) return [];
  const set = new Set(cleared.filter((x): x is string => typeof x === 'string'));
  return stageIds.filter((id) => set.has(id));
}

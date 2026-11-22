export type Answer = 'O' | 'X';

export interface Question { id: string; order?: number; statement: string; correctAnswer: Answer; explanation: string }
export interface Rules { timeLimit: number; speed: 'SLOW' | 'NORMAL' | 'FAST'; maxLives: number; theme: 'DESERT' | 'FOREST' | 'SPACE'; shuffle: boolean; chaser?: boolean;
  gaps?: boolean; // gaps in the road to jump over (on unless the teacher turns them off)
  keepGoing?: boolean; // no hearts left: keep answering to the end (the score stops) instead of being out
  waitAtGate?: boolean; // no longer used: every runner now waits at a question junction until a side is picked (kept for old maps)
}

export interface QuizMap {
  id?: string;
  title: string; description: string; gradeLevel: string; subject: string; tags: string[];
  license: string; allowFork: boolean;
  rules: Rules; questions: Question[];
  authorName?: string; playCount?: number; mine?: boolean;
  sharedFrom?: { id: string; authorName: string } | null; // set when the map was imported from a teacher's sharing
}
export type SavedMap = QuizMap & { id: string; playCount: number };

export interface Meta { SUBJECTS: string[]; GRADES: string[]; LICENSES: string[] }
// The lesson of this class (there is one at a time; no room code, no host token).
export interface RoomInfo { title: string; status: Snapshot['status'] }

export type Choice = 'O' | 'X' | null; // null: went through the middle of a gate (no answer)
export interface StudentRow {
  studentId: string; nickname: string; connected: boolean; qIndex: number; lives: number; score: number; finished: boolean; eliminated: boolean;
  endReason: 'completed' | 'eliminated' | 'stopped' | null; correct: number;
  ready?: boolean; // pressed "준비됐어요" on this connection (the game frame has the keyboard)
  out?: boolean; // no hearts left under "keep going" (still answering)
  answers?: { choice: Choice; isCorrect: boolean }[]; // only in a past lesson (history)
}
export interface QStat { index: number; statement: string; answered: number; correct: number; noAnswer?: number; rate: number | null }
export interface Snapshot {
  status: 'WAITING' | 'RUNNING' | 'FINISHED'; title: string; total: number; studentCount: number; unlimitedLives?: boolean;
  count: { waiting: number; racing: number; finished: number; eliminated: number; stopped: number };
  stats: QStat[]; weak: number[]; students: StudentRow[];
  historyId?: string | null; // the saved copy of a finished lesson (GET /api/history/:id)
  endedAt?: number;
}
/** A finished lesson kept for the class (newest first). */
export interface HistoryRow { id: string; title: string; endedAt: number; studentCount: number; total: number }

// ---- the app's content sharing (ThinkgrowGame.library, kind "question_set"). Everything in a share comes from another teacher.
export interface ShareRow {
  id: string; kind: string; title: string; description: string; subject: string; grade_band: string; tags: string[];
  author_name: string; game_version: string; bytes: number; import_count: number; published_at: string; is_owner: boolean;
  status?: 'published' | 'withdrawn' | 'hidden'; hidden?: boolean; withdrawn_at?: string | null;
}
export interface ShareDetail extends ShareRow { data: unknown }
export interface ShareQuery { kind?: string; q?: string; subject?: string; grade_band?: string; cursor?: string }
export interface ShareItem {
  kind: string; title: string; description?: string; subject?: string; grade_band?: string; tags?: string[]; data: unknown;
  rights_confirmed: boolean; privacy_reviewed: boolean;
}
export interface Library {
  readonly kinds: readonly string[];
  list(query?: ShareQuery): Promise<{ items: ShareRow[]; next_cursor: string | null }>;
  get(id: string, options?: { purpose?: 'view' | 'import' }): Promise<ShareDetail>;
  publish(item: ShareItem): Promise<{ id: string; status: string; already_published: boolean; revived: boolean }>;
  withdraw(id: string): Promise<{ id: string; status: string }>;
  mine(): Promise<{ items: ShareRow[] }>;
  report(id: string, reason: string): Promise<{ id: string; status: string; already_reported: boolean }>;
}

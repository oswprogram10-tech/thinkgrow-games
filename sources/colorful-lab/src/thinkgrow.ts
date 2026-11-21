// src/thinkgrow.ts
// Bridge to the ThinkGrow game SDK. The SDK is NOT bundled: the packager puts
// `thinkgrow-game-sdk.js` at the top of the package and it is imported at run time.
// Without a shell (Vite dev server, opened from a file) every call quietly does nothing
// and the game runs as it always did. Nothing here throws to the caller.

interface SdkModule {
  ready: () => Promise<{ mode?: string; config?: unknown }>;
  saveState: (state: unknown) => Promise<unknown>;
  loadState: () => Promise<unknown>;
  reportProgress: (value: number, stage?: string) => Promise<unknown>;
  submitResult: (result: {
    score: number;
    maxScore: number;
    correct: number;
    total: number;
    durationMs: number;
  }) => Promise<unknown>;
  onEnd: (fn: (info?: unknown) => void) => unknown;
  onPause: (fn: () => void) => unknown;
  onResume: (fn: () => void) => unknown;
  exit: (reason?: string) => void;
}

export type FinishOutcome = 'sent' | 'failed' | 'unavailable';

const CONNECT_TIMEOUT_MS = 12000;

let sdk: SdkModule | null = null;
export interface StartInfo {
  mode: string;
  /** The teacher's settings for this run (game-specific; see README). */
  config: Record<string, unknown>;
}

/**
 * - ok: the shell answered.
 * - none: no shell (not framed: Vite dev server, opened from a file) - the game runs as a practice.
 * - failed: framed but the SDK could not be loaded or the shell did not answer (M14).
 */
export type ConnectResult = { kind: 'ok'; info: StartInfo } | { kind: 'none' } | { kind: 'failed'; code: string };

let connecting: Promise<ConnectResult> | null = null;
let resultSent = false;
let resultInFlight = false;
let exited = false;

function errorCode(err: unknown): string {
  return err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : '';
}

async function load(): Promise<ConnectResult> {
  // Inside a shell the game is always framed. No parent means no shell.
  if (typeof window === 'undefined' || window.parent === window) return { kind: 'none' };
  try {
    const url = new URL('thinkgrow-game-sdk.js', document.baseURI).href;
    const mod = (await import(/* @vite-ignore */ url)) as SdkModule;
    const info = await Promise.race([
      mod.ready(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('ready timeout')), CONNECT_TIMEOUT_MS)),
    ]);
    sdk = mod;
    const config = info?.config && typeof info.config === 'object' && !Array.isArray(info.config) ? (info.config as Record<string, unknown>) : {};
    return { kind: 'ok', info: { mode: String(info?.mode ?? ''), config } };
  } catch (err) {
    sdk = null;
    return { kind: 'failed', code: errorCode(err) || 'CONNECT_FAILED' };
  }
}

/** Load the SDK and say hello to the shell. After a failure the next call tries again. */
export function connect(): Promise<ConnectResult> {
  if (!connecting) {
    connecting = load().then((r) => {
      if (r.kind === 'failed') connecting = null;
      return r;
    });
  }
  return connecting;
}

/** Stage progress. The SDK merges reports to one per second. */
export function progress(cleared: number, total: number, stageId: string): void {
  if (!sdk || total <= 0) return;
  try {
    const value = Math.max(0, Math.min(1, cleared / total));
    void Promise.resolve(sdk.reportProgress(value, stageId)).catch(() => undefined);
  } catch {
    /* ignore */
  }
}

/**
 * Send the result once, then leave. A second call after a successful send does nothing.
 * If the send fails the result stays unsent so the student can try again and the game stays open.
 */
export async function finish(
  score: number,
  maxScore: number,
  cleared: number,
  total: number,
  durationMs: number,
  options: { onSent?: () => void; exitDelayMs?: number } = {},
): Promise<FinishOutcome> {
  if (!sdk) return 'unavailable';
  if (resultSent || resultInFlight) return resultSent ? 'sent' : 'failed';
  resultInFlight = true;
  try {
    await sdk.submitResult({ score, maxScore, correct: cleared, total, durationMs });
    resultSent = true;
  } catch (err) {
    if (errorCode(err) === 'ALREADY_SUBMITTED') resultSent = true;
  } finally {
    resultInFlight = false;
  }
  if (!resultSent) return 'failed';
  try {
    options.onSent?.();
  } catch {
    /* ignore */
  }
  if (options.exitDelayMs && options.exitDelayMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, options.exitDelayMs));
  }
  if (!exited) {
    exited = true;
    try {
      sdk.exit('completed');
    } catch {
      /* ignore */
    }
  }
  return 'sent';
}

/** Called when the teacher ends the run. */
export function onEnd(fn: () => void): void {
  if (!sdk) return;
  try {
    sdk.onEnd(() => fn());
  } catch {
    /* ignore */
  }
}

/** Called when the teacher pauses or resumes the run. */
export function onPauseResume(pause: () => void, resume: () => void): void {
  if (!sdk) return;
  try {
    sdk.onPause(() => pause());
    sdk.onResume(() => resume());
  } catch {
    /* ignore */
  }
}

/** Keep the run's progress with the shell (permission `save`). Failures are ignored: the game goes on. */
export function saveProgress(state: unknown): void {
  if (!sdk) return;
  try {
    void Promise.resolve(sdk.saveState(state)).catch(() => undefined);
  } catch {
    /* ignore */
  }
}

/** The progress saved earlier in this run, or null. */
export async function loadProgress(): Promise<unknown> {
  if (!sdk) return null;
  try {
    return await sdk.loadState();
  } catch {
    return null;
  }
}

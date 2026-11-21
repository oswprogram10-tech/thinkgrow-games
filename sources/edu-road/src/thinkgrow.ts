// src/thinkgrow.ts
// Bridge to the ThinkGrow game SDK. The SDK is NOT bundled: the packager puts
// `thinkgrow-game-sdk.js` at the top of the package and it is imported at run time.
// Without a shell (Vite dev server, opened from a file) every call quietly does nothing
// and the game runs as it always did. Nothing here throws to the caller.

interface SdkModule {
  ready: () => Promise<{ mode?: string; config?: unknown }>;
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
let connecting: Promise<{ mode: string; config: unknown } | null> | null = null;
let resultSent = false;
let resultInFlight = false;
let exited = false;

function errorCode(err: unknown): string {
  return err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : '';
}

async function load(): Promise<{ mode: string; config: unknown } | null> {
  try {
    // Inside a shell the game is always framed. No parent means no shell.
    if (typeof window === 'undefined' || window.parent === window) return null;
    const url = new URL('thinkgrow-game-sdk.js', document.baseURI).href;
    const mod = (await import(/* @vite-ignore */ url)) as SdkModule;
    const info = await Promise.race([
      mod.ready(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('ready timeout')), CONNECT_TIMEOUT_MS)),
    ]);
    sdk = mod;
    return { mode: String(info?.mode ?? ''), config: info?.config ?? null };
  } catch {
    sdk = null;
    return null;
  }
}

/** Load the SDK and say hello to the shell. Resolves to the start mode, or null when there is no shell. */
export function connect(): Promise<{ mode: string; config: unknown } | null> {
  if (!connecting) connecting = load();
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

/** Called when the teacher pauses (true) or resumes (false) the class. */
export function onPauseChange(fn: (paused: boolean) => void): void {
  if (!sdk) return;
  try {
    sdk.onPause(() => fn(true));
    sdk.onResume(() => fn(false));
  } catch {
    /* ignore */
  }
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

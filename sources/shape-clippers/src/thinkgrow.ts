// src/thinkgrow.ts
// Bridge to the ThinkGrow game SDK. The SDK is NOT bundled: the packager puts
// `thinkgrow-game-sdk.js` at the top of the package and it is imported at run time.
// Without a shell (Vite dev server, opened from a file) every call quietly does nothing
// and the game runs as it always did. Nothing here throws to the caller.

interface SdkResult {
  score: number;
  maxScore: number;
  correct: number;
  total: number;
  durationMs: number;
}

interface SdkModule {
  ready: () => Promise<{ mode?: string; config?: unknown }>;
  reportProgress: (value: number, stage?: string) => Promise<unknown>;
  submitResult: (result: SdkResult) => Promise<unknown>;
  saveState: (state: unknown) => Promise<unknown>;
  loadState: () => Promise<unknown>;
  reportError: (err: unknown, where?: string) => Promise<unknown>;
  onPause: (fn: () => void) => unknown;
  onResume: (fn: () => void) => unknown;
  onEnd: (fn: (info?: unknown) => void) => unknown;
  exit: (reason?: string) => void;
  getSdk?: () => { paused?: boolean; ended?: boolean };
}

export type FinishOutcome = 'sent' | 'failed' | 'unavailable';
export interface ShellInfo {
  mode: string;
  config: Record<string, unknown>;
}

const CONNECT_TIMEOUT_MS = 12000;

let sdk: SdkModule | null = null;
let connecting: Promise<ShellInfo | null> | null = null;
let resultSent = false;
let resultInFlight = false;
let exited = false;

function errorCode(err: unknown): string {
  return err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : '';
}

function quiet(p: unknown): void {
  void Promise.resolve(p).catch(() => undefined);
}

async function load(): Promise<ShellInfo | null> {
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
    const config = info?.config && typeof info.config === 'object' && !Array.isArray(info.config) ? (info.config as Record<string, unknown>) : {};
    return { mode: String(info?.mode ?? ''), config };
  } catch {
    sdk = null;
    return null;
  }
}

/** Load the SDK and say hello to the shell. Resolves to the start mode and config, or null when there is no shell. */
export function connect(): Promise<ShellInfo | null> {
  if (!connecting) connecting = load();
  return connecting;
}

/** Stage progress. The SDK merges reports to one per second. */
export function progress(cleared: number, total: number, stageId: string): void {
  if (!sdk || total <= 0) return;
  try {
    quiet(sdk.reportProgress(Math.max(0, Math.min(1, cleared / total)), stageId));
  } catch {
    /* ignore */
  }
}

/** Resume data saved for this student and game, or null. */
export async function loadSaved(): Promise<unknown> {
  if (!sdk) return null;
  try {
    return (await sdk.loadState()) ?? null;
  } catch {
    return null;
  }
}

/** Save resume data (small JSON). Failures are ignored: the game keeps running from memory. */
export function save(state: unknown): void {
  if (!sdk) return;
  try {
    quiet(sdk.saveState(state));
  } catch {
    /* ignore */
  }
}

/** Report an unexpected error to the platform (the SDK strips personal data). */
export function reportError(err: unknown, where: string): void {
  if (!sdk) return;
  try {
    quiet(sdk.reportError(err, where));
  } catch {
    /* ignore */
  }
}

async function submitOnce(result: SdkResult): Promise<boolean> {
  if (!sdk) return false;
  if (resultSent) return true;
  if (resultInFlight) return false;
  resultInFlight = true;
  try {
    await sdk.submitResult(result);
    resultSent = true;
  } catch (err) {
    if (errorCode(err) === 'ALREADY_SUBMITTED') resultSent = true;
  } finally {
    resultInFlight = false;
  }
  return resultSent;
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
  if (resultInFlight) return 'failed';
  if (!(await submitOnce({ score, maxScore, correct: cleared, total, durationMs }))) return 'failed';
  try {
    options.onSent?.();
  } catch {
    /* ignore */
  }
  if (options.exitDelayMs && options.exitDelayMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, options.exitDelayMs));
  }
  if (!exited && sdk) {
    exited = true;
    try {
      sdk.exit('completed');
    } catch {
      /* ignore */
    }
  }
  return 'sent';
}

/**
 * After the teacher ends the run: try once to hand in what the student did, without leaving (the shell
 * closes the frame itself). If the shell no longer takes results this simply fails quietly.
 */
export function submitAfterEnd(score: number, maxScore: number, cleared: number, total: number, durationMs: number): void {
  quiet(submitOnce({ score, maxScore, correct: cleared, total, durationMs }));
}

function subscribe(kind: 'onPause' | 'onResume' | 'onEnd', fn: () => void): void {
  if (!sdk) return;
  try {
    sdk[kind](() => fn());
  } catch {
    /* ignore */
  }
}

/** Pause / end state the shell set so far (events that arrived before the handlers were added). */
export function shellState(): { paused: boolean; ended: boolean } {
  try {
    const s = sdk?.getSdk?.();
    return { paused: !!s?.paused, ended: !!s?.ended };
  } catch {
    return { paused: false, ended: false };
  }
}

/** Called when the teacher ends the run. */
export function onEnd(fn: () => void): void {
  subscribe('onEnd', fn);
}

/** Called when the teacher pauses the class. */
export function onPause(fn: () => void): void {
  subscribe('onPause', fn);
}

/** Called when the teacher resumes the class. */
export function onResume(fn: () => void): void {
  subscribe('onResume', fn);
}

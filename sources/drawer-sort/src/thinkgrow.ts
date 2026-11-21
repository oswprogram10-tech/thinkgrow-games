// src/thinkgrow.ts
// Bridge to the ThinkGrow game SDK. The SDK is NOT bundled: the packager puts
// `thinkgrow-game-sdk.js` at the top of the package and it is imported at run time.
// Opened alone (Vite dev server, a file, no parent window) the game runs standalone.
// Framed, it always expects the shell: if the SDK file does not load or the shell does not answer, connect()
// reports 'failed' so the game can say so and try again; it never falls back to the standalone (teacher)
// screens there. Nothing here throws to the caller.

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
  onPause: (fn: (info?: unknown) => void) => unknown;
  onResume: (fn: (info?: unknown) => void) => unknown;
  onEnd: (fn: (info?: unknown) => void) => unknown;
  exit: (reason?: string) => void;
}

export type FinishOutcome = 'sent' | 'failed' | 'unavailable';

export type ShellInfo =
  | { status: 'standalone' }
  | { status: 'failed' }
  | { status: 'connected'; mode: string; config: unknown };

const CONNECT_TIMEOUT_MS = 12000;

let sdk: SdkModule | null = null;
let connecting: Promise<ShellInfo> | null = null;
let resultSent = false;
let resultInFlight = false;
let exited = false;

function errorCode(err: unknown): string {
  return err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : '';
}

async function load(): Promise<ShellInfo> {
  // Inside a shell the game is always framed. No parent means no shell.
  if (typeof window === 'undefined' || window.parent === window) return { status: 'standalone' };
  let mod: SdkModule;
  try {
    const url = new URL('thinkgrow-game-sdk.js', document.baseURI).href;
    mod = (await import(/* @vite-ignore */ url)) as SdkModule;
  } catch {
    // Framed, but the SDK file next to the game could not be loaded. The packager always ships it, so this is
    // a broken load inside a shell: report 'failed' (retry screen), never the standalone teacher screens.
    return { status: 'failed' };
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const info = await Promise.race([
      mod.ready(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('ready timeout')), CONNECT_TIMEOUT_MS);
      }),
    ]);
    sdk = mod;
    return { status: 'connected', mode: String(info?.mode ?? ''), config: info?.config ?? {} };
  } catch {
    sdk = null;
    return { status: 'failed' };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** Load the SDK and say hello to the shell. After 'failed' the next call tries again. */
export function connect(): Promise<ShellInfo> {
  if (!connecting) {
    connecting = load().then((info) => {
      if (info.status === 'failed') connecting = null;
      return info;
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
  leave('completed');
  return 'sent';
}

/** Leave without a result (practice or preview run). */
export function leave(reason: 'completed' | 'quit' = 'quit'): void {
  if (!sdk || exited) return;
  exited = true;
  try {
    sdk.exit(reason);
  } catch {
    /* ignore */
  }
}

function subscribe(kind: 'onPause' | 'onResume' | 'onEnd', fn: () => void): void {
  if (!sdk) return;
  try {
    sdk[kind](() => fn());
  } catch {
    /* ignore */
  }
}

/** Called when the teacher pauses the run. */
export const onPause = (fn: () => void): void => subscribe('onPause', fn);
/** Called when the teacher resumes the run. */
export const onResume = (fn: () => void): void => subscribe('onResume', fn);
/** Called when the teacher ends the run. */
export const onEnd = (fn: () => void): void => subscribe('onEnd', fn);

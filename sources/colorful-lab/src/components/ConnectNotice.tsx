// The game is inside the ThinkGrow shell but could not talk to it (M14).
// Without this the game used to run silently as a practice: no result, no end button, nobody knew.
import React from 'react';
import { useDialog } from './useDialog';

export type ConnectState = 'failed' | 'retrying' | 'offline';

interface ConnectNoticeProps {
  state: ConnectState | null;
  onRetry: () => void;
  onPractice: () => void;
}

export const ConnectNotice: React.FC<ConnectNoticeProps> = ({ state, onRetry, onPractice }) => {
  const open = state === 'failed' || state === 'retrying';
  const dialogRef = useDialog<HTMLDivElement>(open);
  if (!state) return null;

  if (state === 'offline') {
    // Practising without the shell: a small reminder that stays on screen.
    return (
      <div className="fixed bottom-2 right-2 z-[90] flex items-center gap-2 rounded-xl border-2 border-slate-900 bg-amber-100 px-3 py-1.5 text-sm text-slate-900 shadow">
        <span>선생님 화면과 연결 안 됨 (결과가 가지 않아요)</span>
        <button onClick={onRetry} className="rounded-lg border border-slate-700 bg-white px-2 py-0.5 font-bold">
          다시 연결
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/60 p-4">
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="connect-title"
        aria-describedby="connect-desc"
        className="w-full max-w-[480px] rounded-3xl border-4 border-[#C8B89E] bg-[#FAF8F5] px-8 py-8 text-center shadow-2xl"
      >
        <p id="connect-title" className="text-2xl font-black text-stone-800">
          선생님 화면과 연결하지 못했어요
        </p>
        <p id="connect-desc" className="mt-3 text-base text-stone-700">
          이대로 하면 결과가 선생님께 가지 않아요. 다시 연결해 보거나, 연결 없이 연습할 수 있어요.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            data-autofocus
            onClick={onRetry}
            disabled={state === 'retrying'}
            className="rounded-xl bg-amber-600 px-6 py-3 text-base font-extrabold text-white disabled:opacity-60"
          >
            {state === 'retrying' ? '연결하는 중...' : '다시 연결하기'}
          </button>
          <button
            onClick={onPractice}
            disabled={state === 'retrying'}
            className="rounded-xl border-2 border-stone-500 bg-white px-6 py-3 text-base font-bold text-stone-800 disabled:opacity-60"
          >
            연결 없이 연습하기
          </button>
        </div>
      </div>
    </div>
  );
};

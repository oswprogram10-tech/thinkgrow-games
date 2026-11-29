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
      <div className="result-bar fixed bottom-2 right-2 z-[90] flex items-center gap-2 rounded-xl border-2 px-3 py-1.5 text-sm" data-tone="think">
        <span>선생님 화면과 연결 안 됨 (결과가 가지 않아요)</span>
        <button onClick={onRetry} className="key h-9 px-3 text-sm">
          다시 연결
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/40 p-4">
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="connect-title"
        aria-describedby="connect-desc"
        className="sheet w-full max-w-[480px] px-8 py-8 text-center"
      >
        <p id="connect-title" className="font-jua text-2xl text-ink">
          선생님 화면과 연결하지 못했어요
        </p>
        <p id="connect-desc" className="mt-3 text-base text-support">
          이대로 하면 결과가 선생님께 가지 않아요. 다시 연결해 보거나, 연결 없이 연습할 수 있어요.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            data-autofocus
            onClick={onRetry}
            disabled={state === 'retrying'}
            className="key key-go h-12 px-6 text-base"
          >
            {state === 'retrying' ? '연결하는 중...' : '다시 연결하기'}
          </button>
          <button
            onClick={onPractice}
            disabled={state === 'retrying'}
            className="key h-12 px-6 text-base"
          >
            연결 없이 연습하기
          </button>
        </div>
      </div>
    </div>
  );
};

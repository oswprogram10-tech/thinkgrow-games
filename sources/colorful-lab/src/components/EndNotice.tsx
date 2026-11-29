// src/components/hud/EndNotice.tsx
// In-page notices for a run inside the ThinkGrow shell. alert/confirm do not work in the sandbox.
import React from 'react';

export type EndState = 'sending' | 'sent' | 'failed' | 'ended' | 'paused';

interface EndNoticeProps {
  state: EndState | null;
  onRetry: () => void;
}

export const EndNotice: React.FC<EndNoticeProps> = ({ state, onRetry }) => {
  if (!state) return null;

  const text =
    state === 'sending'
      ? '결과를 보내는 중입니다...'
      : state === 'sent'
        ? '결과를 보냈습니다. 수고했어요!'
        : state === 'failed'
          ? '결과를 보내지 못했어요. 잠시 뒤 다시 보내 주세요.'
          : state === 'paused'
            ? '선생님이 잠시 멈췄어요. 기다려 주세요.'
            : '선생님이 게임을 끝냈습니다';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4"
    >
      <div className="sheet max-w-[480px] w-full px-8 py-10 text-center">
        <p className="font-jua text-2xl text-ink">{text}</p>
        {state === 'failed' && (
          <button
            onClick={onRetry}
            className="key key-go mt-6 h-12 px-6 text-base"
          >
            다시 보내기
          </button>
        )}
      </div>
    </div>
  );
};

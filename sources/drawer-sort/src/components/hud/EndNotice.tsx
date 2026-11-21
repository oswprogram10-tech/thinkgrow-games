// src/components/hud/EndNotice.tsx
// In-page notices for a run inside the ThinkGrow shell. alert/confirm do not work in the sandbox.
// A notice is the topmost layer: the game and any window behind it cannot be used until it goes away.
import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import { useModalLayer } from './modalLayer';

export type EndState = 'sending' | 'sent' | 'failed' | 'ended' | 'left' | 'paused' | 'offline';

interface EndNoticeProps {
  state: EndState | null;
  onRetry: () => void;
}

const TEXT: Record<EndState, string> = {
  sending: '결과를 보내는 중입니다...',
  sent: '결과를 보냈습니다. 수고했어요!',
  failed: '결과를 보내지 못했어요. 잠시 뒤 다시 보내 주세요.',
  ended: '선생님이 게임을 끝냈습니다',
  left: '게임을 마쳤어요. 수고했어요!',
  paused: '선생님이 잠시 멈췄어요. 조금만 기다려 주세요.',
  offline: '선생님 화면과 연결하지 못했어요.',
};

const Notice: React.FC<{ state: EndState; onRetry: () => void }> = ({ state, onRetry }) => {
  const layerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useModalLayer(layerRef, panelRef);
  const retryLabel = state === 'failed' ? '다시 보내기' : state === 'offline' ? '다시 연결하기' : null;

  return (
    <div ref={layerRef} className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 animate-fadeIn">
      <div
        ref={panelRef}
        tabIndex={-1}
        role="status"
        aria-live="polite"
        className="max-w-[480px] w-full bg-[#FAF8F5] rounded-3xl border-4 border-[#C8B89E] shadow-2xl px-6 sm:px-8 py-10 text-center outline-none"
      >
        <p className="text-2xl font-black text-stone-800">{TEXT[state]}</p>
        {retryLabel && (
          <button
            data-autofocus
            onClick={onRetry}
            className="mt-6 px-6 py-3 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-extrabold text-base shadow-sm active:scale-95 transition-all"
          >
            {retryLabel}
          </button>
        )}
      </div>
    </div>
  );
};

export const EndNotice: React.FC<EndNoticeProps> = ({ state, onRetry }) => {
  if (!state) return null;
  // key: a new notice (e.g. paused -> ended) takes focus again.
  return createPortal(<Notice key={state} state={state} onRetry={onRetry} />, document.body);
};

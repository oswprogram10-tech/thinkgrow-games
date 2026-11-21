// A small note on narrow portrait screens: the 16x10 grid is wide, so tiles get tiny unless the
// phone is turned sideways. The student can close it; it does not block the game.
import React, { useEffect, useState } from 'react';

const QUERY = '(orientation: portrait) and (max-width: 640px)';

export const RotateHint: React.FC = () => {
  const [portrait, setPortrait] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(QUERY).matches);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.(QUERY);
    if (!mq) return;
    const onChange = () => setPortrait(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  if (!portrait || closed) return null;
  return (
    <div className="absolute top-2 left-2 right-2 z-20 flex items-center gap-2 rounded-xl bg-white/95 border border-emerald-200 shadow px-3 py-2 text-sm font-bold text-slate-700">
      <span aria-hidden="true">📱↻</span>
      <span className="flex-1">화면을 가로로 돌리면 길을 더 크게 그릴 수 있어요.</span>
      <button
        type="button"
        onClick={() => setClosed(true)}
        aria-label="안내 닫기"
        className="min-h-10 min-w-10 rounded-lg text-slate-500 hover:bg-slate-100"
      >
        ✕
      </button>
    </div>
  );
};

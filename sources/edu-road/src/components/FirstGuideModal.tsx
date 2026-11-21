import React, { useRef, useState } from 'react';
import { useDialogFocus } from './useDialogFocus';

interface FirstGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const STEPS = [
  { icon: '🏠➡️🏫', title: '같은 번호 건물끼리 길로 이어요', text: '출발 건물에서 도착 건물까지 손가락이나 마우스로 쭉 그어 보세요.' },
  { icon: '🚚📦', title: '차가 짐을 나르면 점수가 올라요', text: '목표 수송 횟수를 채우면 성공이에요.' },
  { icon: '📍⏸️', title: '핀이 5개 쌓이면 위험해요', text: "급하면 '멈춤'을 누르고 천천히 길을 고쳐요." },
];

const BTN = 'min-h-11 min-w-11 px-5 py-2 rounded-xl font-bold text-sm transition-all cursor-pointer';

// First-run guide: three short steps, shown once when a run starts. Esc (handled by the app) or "시작하기" closes it.
export const FirstGuideModal: React.FC<FirstGuideModalProps> = ({ isOpen, onClose }) => {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [step, setStep] = useState(0);
  useDialogFocus(isOpen, boxRef);
  if (!isOpen) return null;

  const last = step === STEPS.length - 1;
  const item = STEPS[step];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div
        ref={boxRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="first-guide-title"
        className="bg-white rounded-3xl shadow-2xl border-4 border-emerald-200 max-w-md w-full p-6 text-center my-auto focus:outline-none"
      >
        <span className="inline-block text-xs font-black px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 mb-2">
          <span id="first-guide-title">처음 안내</span> {step + 1} / {STEPS.length}
        </span>
        <div aria-hidden="true" className="text-5xl my-3">{item.icon}</div>
        <h3 className="text-lg font-black text-slate-800 mb-2">{item.title}</h3>
        <p className="text-sm text-slate-700 leading-relaxed mb-5">{item.text}</p>
        <div className="flex items-center justify-center gap-3">
          {step > 0 && (
            <button type="button" onClick={() => setStep(step - 1)} className={`${BTN} bg-slate-100 hover:bg-slate-200 text-slate-700`}>
              이전
            </button>
          )}
          <button
            type="button"
            data-autofocus
            onClick={() => (last ? onClose() : setStep(step + 1))}
            className={`${BTN} bg-emerald-700 hover:bg-emerald-800 text-white`}
          >
            {last ? '시작하기' : '다음'}
          </button>
        </div>
      </div>
    </div>
  );
};

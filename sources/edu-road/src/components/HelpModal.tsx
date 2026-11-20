import React, { useRef } from 'react';
import { useDialogFocus } from './useDialogFocus';
import { X, HelpCircle } from 'lucide-react';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onReplayGuide: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose, onReplayGuide }) => {
  const boxRef = useRef<HTMLDivElement | null>(null);
  useDialogFocus(isOpen, boxRef);
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div
        ref={boxRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-title"
        className="bg-white rounded-3xl shadow-2xl border-4 border-slate-200 max-w-xl w-full p-6 relative my-auto animate-in zoom-in-95 duration-200 focus:outline-none"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700">
              <HelpCircle className="w-5 h-5" />
            </div>
            <h2 id="help-title" className="text-lg font-black text-slate-800 tracking-tight">
              🎮 이렇게 해요
            </h2>
          </div>

          <button
            onClick={onClose}
            aria-label="닫기"
            data-autofocus
            className="p-1.5 rounded-lg text-slate-600 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-left text-xs text-slate-700 leading-relaxed">
          <div className="flex items-start gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
            <span className="text-2xl" aria-hidden="true">🔢</span>
            <div>
              <strong className="text-sm font-extrabold text-slate-800 block mb-0.5">1. 같은 번호끼리 이어요</strong>
              건물 왼쪽 위에 번호가 있어요. 같은 번호, 같은 색 건물을 길로 이어요. 차가 짐을 나르면 점수가 올라요.
            </div>
          </div>

          <div className="flex items-start gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
            <span className="text-2xl" aria-hidden="true">🛣️</span>
            <div>
              <strong className="text-sm font-extrabold text-slate-800 block mb-0.5">2. 길 그리기</strong>
              마우스나 손가락으로 쭉 그어요. 키보드로는 판을 Tab으로 고르고, 화살표로 칸을 옮기고, Enter로 놓아요. Shift와 화살표를 함께 누르면 길이 이어져요.
            </div>
          </div>

          <div className="flex items-start gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
            <span className="text-2xl" aria-hidden="true">❌</span>
            <div>
              <strong className="text-sm font-extrabold text-slate-800 block mb-0.5">3. 길 지우기</strong>
              마우스 오른쪽 버튼이나 <strong>[지우개]</strong>로 문질러요. 키보드는 Delete예요. 지운 길은 다시 쓸 수 있어요.
            </div>
          </div>

          <div className="flex items-start gap-3 bg-amber-50 p-3 rounded-2xl border border-amber-200">
            <span className="text-2xl" aria-hidden="true">⏸️</span>
            <div>
              <strong className="text-sm font-extrabold text-amber-900 block mb-0.5">4. 멈춤</strong>
              급하면 <strong>[멈춤]</strong>을 눌러요. 시간이 멈추고, 천천히 길을 고칠 수 있어요. 스페이스 키도 같아요.
            </div>
          </div>

          <div className="flex items-start gap-3 bg-red-50 p-3 rounded-2xl border border-red-200">
            <span className="text-2xl" aria-hidden="true">📍</span>
            <div>
              <strong className="text-sm font-extrabold text-red-900 block mb-0.5">5. 핀이 5개 쌓이면 위험해요</strong>
              건물에 핀이 5개 쌓이면 빨간 고리가 돌아요. 고리가 다 차기 전에 길을 이어 주세요.
            </div>
          </div>

          <div className="flex items-start gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
            <span className="text-2xl" aria-hidden="true">🚌</span>
            <div>
              <strong className="text-sm font-extrabold text-slate-800 block mb-0.5">6. 버스와 소방차</strong>
              버스 전용차로는 버스만 다닐 수 있고, 버스가 더 빨라요. 소방차는 언제나 먼저 가요.
            </div>
          </div>

          <div className="flex items-start gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
            <span className="text-2xl" aria-hidden="true">🚦</span>
            <div>
              <strong className="text-sm font-extrabold text-slate-800 block mb-0.5">7. 교차로 세 가지</strong>
              • 그냥 교차로: 차가 한 대씩 지나가요.<br />
              • 신호등: 두 방향을 번갈아 보내요.<br />
              • 회전교차로: 차가 멈추지 않고 돌아서 가요.
            </div>
          </div>
        </div>

        <div className="mt-3 text-left text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-2xl border border-slate-200">
          <strong className="text-sm font-extrabold text-slate-800 block mb-0.5">⌨️ 단축키</strong>
          1·2·3은 속도, R은 도로, E는 지우개, H는 막힘 보기, M은 소리 끄기, Esc는 창 닫기예요.
        </div>

        <div className="mt-4 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2">
          <button
            onClick={onReplayGuide}
            className="min-h-11 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm transition-all cursor-pointer"
          >
            처음 안내 다시 보기
          </button>
          <button
            onClick={onClose}
            className="min-h-11 px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm transition-all cursor-pointer"
          >
            알겠어요
          </button>
        </div>
      </div>
    </div>
  );
};

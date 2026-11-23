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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
      <div
        ref={boxRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-title"
        className="tg-panel max-w-xl w-full p-5 sm:p-6 relative my-auto tg-pop focus:outline-none"
      >
        <div className="flex items-center justify-between pb-3 border-b-2 border-[var(--tg-rule)] mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[var(--tg-blue-tint)] flex items-center justify-center text-[var(--tg-blue-ink)]">
              <HelpCircle className="w-5 h-5" />
            </div>
            <h2 id="help-title" className="text-lg font-extrabold text-[var(--tg-ink)]">
              🎮 이렇게 해요
            </h2>
          </div>

          <button
            onClick={onClose}
            aria-label="닫기"
            data-autofocus
            className="tk tk-white w-11 h-11 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-left text-sm text-[var(--tg-body)] leading-relaxed">
          <div className="flex items-start gap-3 bg-white p-3 rounded-2xl border-2 border-[var(--tg-rule)]">
            <span className="text-2xl" aria-hidden="true">🔢</span>
            <div>
              <strong className="text-sm font-extrabold text-[var(--tg-ink)] block mb-0.5">1. 같은 번호끼리 이어요</strong>
              건물 왼쪽 위에 번호가 있어요. 같은 번호, 같은 색 건물을 길로 이어요. 차가 짐을 나르면 점수가 올라요.
            </div>
          </div>

          <div className="flex items-start gap-3 bg-white p-3 rounded-2xl border-2 border-[var(--tg-rule)]">
            <span className="text-2xl" aria-hidden="true">🛣️</span>
            <div>
              <strong className="text-sm font-extrabold text-[var(--tg-ink)] block mb-0.5">2. 길 그리기</strong>
              마우스나 손가락으로 쭉 그어요. 키보드로는 판을 Tab으로 고르고, 화살표로 칸을 옮기고, Enter로 놓아요. Shift와 화살표를 함께 누르면 길이 이어져요.
            </div>
          </div>

          <div className="flex items-start gap-3 bg-white p-3 rounded-2xl border-2 border-[var(--tg-rule)]">
            <span className="text-2xl" aria-hidden="true">❌</span>
            <div>
              <strong className="text-sm font-extrabold text-[var(--tg-ink)] block mb-0.5">3. 길 지우기</strong>
              마우스 오른쪽 버튼이나 <strong>[지우개]</strong>로 문질러요. 키보드는 Delete예요. 지운 길은 다시 쓸 수 있어요.
            </div>
          </div>

          <div className="flex items-start gap-3 bg-[var(--tg-blue-tint)] p-3 rounded-2xl border-2 border-[var(--tg-blue)]">
            <span className="text-2xl" aria-hidden="true">⏸️</span>
            <div>
              <strong className="text-sm font-extrabold text-[var(--tg-blue-ink)] block mb-0.5">4. 멈춤</strong>
              급하면 <strong>[멈춤]</strong>을 눌러요. 시간이 멈추고, 천천히 길을 고칠 수 있어요. 스페이스 키도 같아요.
            </div>
          </div>

          <div className="flex items-start gap-3 bg-[var(--tg-red-tint)] p-3 rounded-2xl border-2 border-[#ffb3b6]">
            <span className="text-2xl" aria-hidden="true">📍</span>
            <div>
              <strong className="text-sm font-extrabold text-[var(--tg-red-ink)] block mb-0.5">5. 핀이 5개 쌓이면 위험해요</strong>
              건물에 핀이 5개 쌓이면 빨간 고리가 돌아요. 고리가 다 차기 전에 길을 이어 주세요.
            </div>
          </div>

          <div className="flex items-start gap-3 bg-white p-3 rounded-2xl border-2 border-[var(--tg-rule)]">
            <span className="text-2xl" aria-hidden="true">🚌</span>
            <div>
              <strong className="text-sm font-extrabold text-[var(--tg-ink)] block mb-0.5">6. 버스와 소방차</strong>
              버스 전용차로는 버스만 다닐 수 있고, 버스가 더 빨라요. 소방차는 언제나 먼저 가요.
            </div>
          </div>

          <div className="flex items-start gap-3 bg-white p-3 rounded-2xl border-2 border-[var(--tg-rule)]">
            <span className="text-2xl" aria-hidden="true">🚦</span>
            <div>
              <strong className="text-sm font-extrabold text-[var(--tg-ink)] block mb-0.5">7. 교차로 세 가지</strong>
              • 그냥 교차로: 차가 한 대씩 지나가요.<br />
              • 신호등: 두 방향을 번갈아 보내요.<br />
              • 회전교차로: 차가 멈추지 않고 돌아서 가요.
            </div>
          </div>
        </div>

        <div className="mt-3 text-left text-sm text-[var(--tg-body)] leading-relaxed bg-white p-3 rounded-2xl border-2 border-[var(--tg-rule)]">
          <strong className="text-sm font-extrabold text-[var(--tg-ink)] block mb-0.5">⌨️ 단축키</strong>
          1·2·3은 속도, R은 도로, E는 지우개, H는 막힘 보기, M은 소리 끄기, Esc는 창 닫기예요.
        </div>

        <div className="mt-4 pt-3 border-t-2 border-[var(--tg-rule)] flex flex-wrap items-center justify-end gap-2">
          <button
            onClick={onReplayGuide}
            className="tk tk-white min-h-11 px-4 py-2 text-sm"
          >
            처음 안내 다시 보기
          </button>
          <button
            onClick={onClose}
            className="tk tk-primary min-h-11 px-5 py-2 text-sm"
          >
            알겠어요
          </button>
        </div>
      </div>
    </div>
  );
};

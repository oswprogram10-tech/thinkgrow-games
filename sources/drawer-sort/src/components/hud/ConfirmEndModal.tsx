// src/components/hud/ConfirmEndModal.tsx
// "게임 끝내기" asks first: one tap must not end the run by mistake. (confirm() is blocked in the sandbox.)
import React from 'react';
import { sound } from '../../utils/audio';
import { Dialog } from './Dialog';

interface ConfirmEndModalProps {
  isOpen: boolean;
  /** The run reports results (student run). Otherwise nothing is sent. */
  sendsResult: boolean;
  clearedCount: number;
  totalStages: number;
  stars: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmEndModal: React.FC<ConfirmEndModalProps> = ({
  isOpen,
  sendsResult,
  clearedCount,
  totalStages,
  stars,
  onCancel,
  onConfirm,
}) => {
  if (!isOpen) return null;
  return (
    <Dialog labelledBy="confirm-end-title" onClose={onCancel} className="max-w-[480px] bg-[#FAF8F5] rounded-3xl border-4 border-[#C8B89E] shadow-2xl">
      <div className="px-6 sm:px-8 pt-8 pb-6 text-center space-y-3">
        <h2 id="confirm-end-title" className="text-2xl font-black text-stone-800">게임을 끝낼까요?</h2>
        <p className="text-base text-stone-700 leading-relaxed">
          지금까지 {totalStages}단계 중 {clearedCount}단계를 정리했어요(별 {stars}개).
          <br />
          {sendsResult ? '끝내면 이 결과를 선생님께 보내고, 다시 할 수 없어요.' : '연습이라 결과는 보내지 않아요.'}
        </p>
      </div>
      <div className="px-6 sm:px-8 pb-8 flex flex-wrap justify-center gap-3">
        <button
          data-autofocus
          onClick={() => {
            sound.playClick();
            onCancel();
          }}
          className="px-6 py-3 rounded-xl bg-stone-800 hover:bg-stone-900 text-white font-extrabold text-base shadow-sm active:scale-95 transition-all"
        >
          계속하기
        </button>
        <button
          onClick={() => {
            sound.playClick();
            onConfirm();
          }}
          className="px-6 py-3 rounded-xl bg-white hover:bg-rose-50 text-rose-800 border-2 border-rose-700 font-extrabold text-base shadow-sm active:scale-95 transition-all"
        >
          끝내기
        </button>
      </div>
    </Dialog>
  );
};

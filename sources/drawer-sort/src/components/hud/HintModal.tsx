// src/components/hud/HintModal.tsx
import React from 'react';
import { StageData } from '../../types/game';
import { X, Lightbulb, Info } from 'lucide-react';
import { sound } from '../../utils/audio';
import { Dialog } from './Dialog';

interface HintModalProps {
  isOpen: boolean;
  stage: StageData;
  onClose: () => void;
}

const MOTION_LABEL: Record<string, string> = {
  rigid_knock: '단단함',
  liquid_slosh: '출렁임',
  gas_float: '가벼움',
  metal_clink: '금속 소리',
  paper_flutter: '종이',
};

export const HintModal: React.FC<HintModalProps> = ({ isOpen, stage, onClose }) => {
  if (!isOpen) return null;
  const close = () => {
    sound.playClick();
    onClose();
  };

  return (
    <Dialog labelledBy="hint-title" onClose={onClose} className="max-w-[680px] bg-[#FAF8F5] rounded-3xl border-4 border-[#C8B89E] shadow-2xl">
      {/* Header */}
      <div className="bg-[#EFE7D8] px-5 sm:px-6 py-4 flex items-center justify-between border-b-2 border-[#D8CEBA]">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-amber-700 text-white flex items-center justify-center shadow-sm" aria-hidden="true">
            <Lightbulb className="w-5 h-5" />
          </div>
          <h2 id="hint-title" className="text-xl font-black text-stone-800">관찰 힌트</h2>
        </div>
        <button
          onClick={close}
          aria-label="닫기"
          className="w-10 h-10 rounded-full bg-stone-200/80 hover:bg-stone-300 flex items-center justify-center text-stone-700 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Content */}
      <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
        <div className="bg-amber-50 border-2 border-amber-300/80 rounded-2xl p-4 flex items-start gap-3 shadow-sm">
          <Info className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="font-bold text-amber-900 text-lg mb-1">선생님의 질문</h3>
            <p className="text-stone-700 text-base leading-relaxed">{stage.guide_question}</p>
          </div>
        </div>

        <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4">
          <h3 className="font-bold text-stone-800 text-base mb-2">🎯 정리 목표</h3>
          <p className="text-stone-700 text-base leading-relaxed">{stage.description}</p>
        </div>

        <div>
          <h3 className="font-bold text-stone-800 text-base mb-2.5">🔍 물건별 관찰 힌트</h3>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {stage.items.map((item) => (
              <li key={item.item_id} className="bg-white border border-stone-200 rounded-xl p-3 shadow-sm flex flex-col">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-extrabold text-stone-800 text-base">{item.name}</span>
                  <span className="text-xs bg-stone-100 text-stone-700 font-bold px-2 py-0.5 rounded-full shrink-0">
                    {MOTION_LABEL[item.hint_motion] ?? '종이'}
                  </span>
                </div>
                <p className="text-sm text-stone-700 leading-snug">{item.hint_text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="bg-[#EFE7D8] px-5 sm:px-6 py-3.5 flex justify-end border-t-2 border-[#D8CEBA]">
        <button
          onClick={close}
          data-autofocus
          className="px-6 py-3 rounded-xl bg-stone-800 hover:bg-stone-900 text-white font-bold text-base shadow-sm active:scale-95 transition-all"
        >
          확인하고 정리하기
        </button>
      </div>
    </Dialog>
  );
};

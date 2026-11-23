// src/components/hud/StageSelectModal.tsx
import React from 'react';
import { StageData } from '../../types/game';
import { X, Star, CheckCircle } from 'lucide-react';
import { sound } from '../../utils/audio';
import { Dialog } from './Dialog';

interface StageSelectModalProps {
  isOpen: boolean;
  stages: StageData[];
  currentStageId: string;
  stageProgress: Record<string, number>; // stageId -> starsEarned
  onSelectStage: (stageId: string) => void;
  onClose: () => void;
}

const CHAPTERS = [
  { id: 'CUSTOM', title: '선생님이 만든 서랍장' },
  { id: 'CH_1', title: 'Chapter 1. 과학 실험실' },
  { id: 'CH_2', title: 'Chapter 2. 국어 책상' },
  { id: 'CH_3', title: 'Chapter 3. 수학 공작실' },
  { id: 'FINAL', title: 'Final. 방과 후 교실 대청소' },
];

export const StageSelectModal: React.FC<StageSelectModalProps> = ({
  isOpen,
  stages,
  currentStageId,
  stageProgress,
  onSelectStage,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <Dialog labelledBy="stage-select-title" onClose={onClose} className="max-w-[840px] bg-[#FAF8F5] rounded-3xl border-4 border-[#C8B89E] shadow-2xl">
      <div className="bg-[#EFE7D8] px-5 sm:px-8 py-4 sm:py-5 flex items-center justify-between gap-3 border-b-2 border-[#D8CEBA]">
        <div>
          <h2 id="stage-select-title" className="text-2xl font-black text-stone-800">단원별 서랍장 선택</h2>
          <p className="text-sm text-stone-700 mt-0.5">원하는 단원의 서랍장을 골라 개념을 정리해 보세요.</p>
        </div>
        <button
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          aria-label="닫기"
          className="w-10 h-10 shrink-0 rounded-full bg-stone-200 hover:bg-stone-300 flex items-center justify-center text-stone-700 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-5 sm:p-8 space-y-6 overflow-y-auto">
        {CHAPTERS.map((ch) => {
          const chStages = stages.filter((s) => s.chapter_id === ch.id);
          if (chStages.length === 0) return null;

          return (
            <section key={ch.id} className="space-y-3" aria-label={ch.title}>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-stone-700">{ch.title}</h3>
                <div className="h-px flex-1 bg-stone-200" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                {chStages.map((stage) => {
                  const stars = stageProgress[stage.stage_id] || 0;
                  const isCurrent = stage.stage_id === currentStageId;

                  return (
                    <button
                      key={stage.stage_id}
                      onClick={() => {
                        sound.playClick();
                        onSelectStage(stage.stage_id);
                        onClose();
                      }}
                      aria-current={isCurrent ? 'true' : undefined}
                      aria-label={`${stage.stage_title}, 별 ${stars}개${isCurrent ? ', 지금 단계' : ''}`}
                      className={`text-left p-4 rounded-2xl border-2 transition-all duration-200 relative flex flex-col justify-between min-h-[8rem] ${
                        isCurrent
                          ? 'bg-amber-100/80 border-amber-600 shadow-md ring-2 ring-amber-400/50'
                          : 'bg-white hover:bg-stone-50 border-stone-200 hover:border-amber-400 shadow-sm'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs font-extrabold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                            {stage.subject}
                          </span>
                          <div className="flex items-center gap-0.5" aria-hidden="true">
                            <Star className={`w-5 h-5 ${stars >= 1 ? 'text-amber-500 fill-amber-500' : 'text-stone-300'}`} />
                            <Star className={`w-5 h-5 ${stars >= 2 ? 'text-amber-500 fill-amber-500' : 'text-stone-300'}`} />
                          </div>
                        </div>
                        <h4 className="font-extrabold text-stone-900 text-base leading-snug">{stage.stage_title}</h4>
                      </div>

                      <span className="text-sm text-stone-700 line-clamp-1 mt-2">{stage.theme_space}</span>

                      {isCurrent && (
                        <div className="absolute top-2 right-2 text-amber-700" aria-hidden="true">
                          <CheckCircle className="w-4 h-4" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </Dialog>
  );
};

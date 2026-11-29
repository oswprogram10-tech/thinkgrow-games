import React, { useRef } from 'react';
import { useDialogFocus } from './useDialogFocus';
import { STAGES } from '../data/stages';
import type { StageData } from '../types/game';
import { X, Play, Flag } from 'lucide-react';

interface StageSelectModalProps {
  isOpen: boolean;
  currentStageId: string;
  // Stages the teacher did not assign (student run only): shown, but cannot be chosen.
  lockedIds?: string[];
  onSelectStage: (stage: StageData) => void;
  onClose: () => void;
}

export const StageSelectModal: React.FC<StageSelectModalProps> = ({
  isOpen,
  currentStageId,
  lockedIds = [],
  onSelectStage,
  onClose,
}) => {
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
        aria-labelledby="stage-select-title"
        className="tg-panel max-w-3xl w-full p-5 sm:p-6 relative my-auto tg-pop focus:outline-none"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b-2 border-[var(--tg-rule)] mb-5">
          <div className="text-left">
            <span className="tg-chip text-xs text-[var(--tg-blue-ink)] bg-[var(--tg-blue-tint)]">
              초등 사회·실과 교육과정 연계
            </span>
            <h2 id="stage-select-title" className="text-2xl font-extrabold text-[var(--tg-ink)] mt-1">
              🗺️ 스테이지 선택 (우리 고장 연결망)
            </h2>
            <p className="text-xs text-[var(--tg-muted)]">
              학습 차시와 학년에 맞는 주제별 시뮬레이션 스테이지를 선택하세요.
            </p>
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

        {/* Stage Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {STAGES.map((s) => {
            const isCurrent = s.stage_id === currentStageId;
            const isLocked = lockedIds.includes(s.stage_id);
            return (
              <button
                type="button"
                key={s.stage_id}
                onClick={isLocked ? undefined : () => onSelectStage(s)}
                disabled={isLocked}
                aria-disabled={isLocked || undefined}
                aria-current={isCurrent ? 'true' : undefined}
                className={`tk tk-white tk-card w-full p-4 flex-col items-stretch justify-between font-normal ${
                  isLocked ? 'tk-flat' : isCurrent ? 'tk-on' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="tg-chip text-[0.6875rem] bg-[var(--tg-blue-tint)] text-[var(--tg-blue-ink)]">
                      {s.grade_tag}
                    </span>
                    <span className="tg-chip text-xs text-[var(--tg-yellow-ink)] bg-[var(--tg-yellow-tint)] flex items-center gap-1">
                      <Flag className="w-3 h-3" /> 목표: {s.clear_condition.target_score}회
                    </span>
                  </div>

                  <h3 className="text-base font-extrabold text-[var(--tg-ink)] mb-1 flex items-center gap-1.5">
                    <span>{s.stage_number > 0 ? `Stage ${s.stage_number}.` : '⭐'}</span>
                    <span>{s.title}</span>
                  </h3>

                  <p className="text-xs text-[var(--tg-muted)] font-bold mb-2">
                    {s.curriculum_topic}
                  </p>

                  <p className="text-xs text-[var(--tg-body)] font-medium leading-relaxed mb-3">
                    {s.description}
                  </p>
                </div>

                <div className="mt-2 pt-2 border-t-2 border-[var(--tg-rule)] flex items-center justify-between">
                  <span className="text-[0.6875rem] font-medium text-[var(--tg-muted)]">
                    💡 {s.learning_point}
                  </span>
                  {isLocked ? (
                    <div className="p-1.5 rounded-lg bg-[var(--tg-rule)] text-[var(--tg-ink)] text-xs font-bold ml-2 shrink-0">
                      🔒 선생님이 고른 스테이지가 아니에요
                    </div>
                  ) : (
                    <div className="px-2 py-1.5 rounded-lg bg-[var(--tg-green)] text-white text-xs font-bold flex items-center gap-1 ml-2 shrink-0">
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>시작</span>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

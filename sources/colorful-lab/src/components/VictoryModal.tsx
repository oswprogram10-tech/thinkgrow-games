import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import type { Stage } from '../types/game';
import { soundEngine } from '../utils/audio';
import { ArrowRight, BookOpen } from 'lucide-react';
import { useDialog } from './useDialog';

// The default confetti instance draws in a blob: worker, which the game CSP (script-src 'self') blocks.
// This instance draws on the main thread instead.
const fireConfetti = confetti.create(undefined, { useWorker: false, resize: true });

interface VictoryModalProps {
  isOpen: boolean;
  stage: Stage;
  onNextStage: () => void;
  onOpenJournal: () => void;
  isLastStage: boolean;
  // Label of the main button on the last stage (default: restart from the beginning).
  lastStageLabel?: string;
  // Rooms cleared so far out of the rooms in play.
  clearedCount?: number;
  totalCount?: number;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  isOpen,
  stage,
  onNextStage,
  onOpenJournal,
  isLastStage,
  lastStageLabel = '처음부터 다시하기',
  clearedCount,
  totalCount,
}) => {
  const dialogRef = useDialog<HTMLDivElement>(isOpen);
  useEffect(() => {
    if (isOpen) {
      soundEngine.playSuccess();
      // Burst celebratory colorful confetti!
      fireConfetti({
        particleCount: 80,
        disableForReducedMotion: true,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#a855f7'],
      });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/95">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="victory-title"
        className="relative w-full max-w-lg max-h-[94vh] overflow-y-auto text-center px-2 py-4"
      >
        <h2 id="victory-title" className="font-jua text-3xl text-[var(--go)] leading-tight">
          {isLastStage ? '🎉 컬러풀 랩 완전 복구 성공!' : '✨ 실험 성공! 이번 방을 통과했어요!'}
        </h2>
        <p className="mt-2 text-base text-support">「{stage.title}」 실험을 멋지게 해냈어요!</p>

        {/* Result tiles */}
        <div className="mt-5 grid grid-cols-2 gap-3 max-w-sm mx-auto">
          {clearedCount !== undefined && totalCount !== undefined && (
            <div className="rounded-2xl border-2 border-[var(--go)] overflow-hidden">
              <div className="bg-[var(--go)] text-white text-xs font-bold py-1">통과한 방</div>
              <div className="py-2.5 font-jua text-2xl text-[var(--go)]">
                {clearedCount} <span className="text-base text-support">/ {totalCount}</span>
              </div>
            </div>
          )}
          <div className="rounded-2xl border-2 border-[var(--sel-edge)] overflow-hidden">
            <div className="bg-[var(--sel-edge)] text-[var(--sel-ink)] text-xs font-bold py-1">이번 실험</div>
            <div className="py-2.5 font-jua text-2xl text-[var(--sel-ink)]">
              {stage.chapterId}-{stage.stageNumber}
            </div>
          </div>
        </div>

        {/* What was found out */}
        <div className="mt-5 rounded-2xl bg-[var(--wash)] p-4 text-left">
          <p className="font-jua text-sm text-ink mb-2">이번 실험에서 알게 된 것</p>
          <ul className="space-y-1.5 text-sm text-ink list-disc list-inside leading-relaxed">
            {stage.conceptSummary.keyPoints.map((point, idx) => (
              <li key={idx}>{point}</li>
            ))}
          </ul>
          <p className="mt-3 pt-2 rule-t text-sm text-support">💡 {stage.conceptSummary.funFact}</p>
        </div>

        {/* Actions: one big way forward, the journal below */}
        <div className="mt-5 flex flex-col gap-3">
          <button
            data-autofocus
            onClick={() => {
              soundEngine.playClick();
              onNextStage();
            }}
            className="key key-go h-12 w-full text-base"
          >
            <span>{isLastStage ? lastStageLabel : '다음 실험실로'}</span>
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>
          <button
            onClick={() => {
              soundEngine.playClick();
              onOpenJournal();
            }}
            className="key h-12 w-full text-base"
          >
            <BookOpen className="w-5 h-5" aria-hidden="true" />
            관찰 일지 보기
          </button>
        </div>
      </div>
    </div>
  );
};

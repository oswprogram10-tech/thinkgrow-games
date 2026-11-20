import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import type { Stage } from '../types/game';
import { soundEngine } from '../utils/audio';
import { Trophy, ArrowRight, BookOpen, Sparkles } from 'lucide-react';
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
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  isOpen,
  stage,
  onNextStage,
  onOpenJournal,
  isLastStage,
  lastStageLabel = '처음부터 다시하기',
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-xs">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="victory-title"
        className="relative w-full max-w-lg bg-white rounded-2xl border-4 border-slate-900 shadow-2xl p-6 lab-card max-h-[92vh] overflow-y-auto"
      >
        {/* Header Icon */}
        <div className="text-center mb-4">
          <div className="inline-flex p-3 bg-amber-400 border-3 border-slate-900 rounded-2xl shadow-md mb-2">
            <Trophy className="w-8 h-8 text-slate-900" />
          </div>
          <h2 id="victory-title" className="font-jua text-2xl text-slate-900">
            {isLastStage ? '🎉 컬러풀 랩 완전 복구 성공!' : '✨ 실험 성공! 이번 방을 통과했어요!'}
          </h2>
          <p className="font-gowun text-base text-slate-700 mt-1">
            「{stage.title}」 실험을 멋지게 해냈어요!
          </p>
        </div>

        {/* 3-Line Core Science Concept Card */}
        <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-4 mb-4">
          <div className="flex items-center gap-1.5 font-jua text-sm text-amber-900 mb-2">
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>이번 실험에서 발견한 핵심 과학 원리</span>
          </div>

          <ul className="space-y-1.5 font-gowun text-sm text-slate-700 list-disc list-inside leading-relaxed">
            {stage.conceptSummary.keyPoints.map((point, idx) => (
              <li key={idx} className="font-medium text-slate-800">
                {point}
              </li>
            ))}
          </ul>

          <div className="mt-3 pt-2 border-t border-amber-200 text-sm font-gowun text-amber-950 flex items-center gap-1">
            <span>💡 <strong>상식:</strong> {stage.conceptSummary.funFact}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              soundEngine.playClick();
              onOpenJournal();
            }}
            className="flex-1 py-3 px-4 bg-amber-100 hover:bg-amber-200 border-2 border-slate-900 rounded-xl font-jua text-sm text-slate-800 flex items-center justify-center gap-2 lab-btn"
          >
            <BookOpen className="w-4 h-4" />
            관찰 일지 보기
          </button>

          <button
            data-autofocus
            onClick={() => {
              soundEngine.playClick();
              onNextStage();
            }}
            className="flex-1 py-3 px-4 bg-emerald-500 hover:bg-emerald-600 border-2 border-slate-900 rounded-xl font-jua text-sm text-white flex items-center justify-center gap-2 lab-btn shadow-md"
          >
            <span>{isLastStage ? lastStageLabel : '다음 실험실로'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

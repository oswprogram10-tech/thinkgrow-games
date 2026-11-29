import React, { useState } from 'react';
import { X, BookOpen, CheckCircle2, Sparkles } from 'lucide-react';
import type { Chapter } from '../types/game';
import { soundEngine } from '../utils/audio';
import { useDialog } from './useDialog';

interface ScienceJournalModalProps {
  isOpen: boolean;
  onClose: () => void;
  chapters: Chapter[];
  solvedStages: Set<string>;
}

export const ScienceJournalModal: React.FC<ScienceJournalModalProps> = ({
  isOpen,
  onClose,
  chapters,
  solvedStages,
}) => {
  const [selectedChapterId, setSelectedChapterId] = useState<number>(chapters[0]?.id ?? 1);
  const dialogRef = useDialog<HTMLDivElement>(isOpen, onClose);

  if (!isOpen) return null;

  const currentChapter = chapters.find((c) => c.id === selectedChapterId) || chapters[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="journal-title"
        className="sheet relative w-full max-w-2xl overflow-hidden flex flex-col max-h-[88vh]"
      >
        {/* Notebook Spiral Top Header */}
        <div className="rule-b p-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[var(--go-wash)]">
              <BookOpen className="w-5 h-5 text-[var(--go-ink)]" />
            </div>
            <div>
              <h2 id="journal-title" className="font-jua text-xl text-ink flex items-center gap-2">
                📖 닥터 도트의 실험 관찰 일지
              </h2>
              <p className="text-sm text-support">
                실험으로 알아낸 과학 원리를 모아 두는 공책
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="key w-10 h-10"
            aria-label="닫기"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Chapter Tabs */}
        <div className="flex rule-b overflow-x-auto px-4 py-2.5 gap-2">
          {chapters.map((ch) => {
            const isCur = ch.id === selectedChapterId;
            const solvedCount = ch.stages.filter((s) => solvedStages.has(s.id)).length;
            return (
              <button
                key={ch.id}
                onClick={() => {
                  soundEngine.playClick();
                  setSelectedChapterId(ch.id);
                }}
                aria-pressed={isCur}
                className="key px-3 h-10 text-sm whitespace-nowrap"
              >
                <span>{ch.id}장</span>
                <span>{ch.theme.split('&')[0]}</span>
                <span className="text-xs bg-[var(--wash)] text-ink px-1.5 py-0.5 rounded-full">
                  {solvedCount}/{ch.stages.length}
                </span>
              </button>
            );
          })}
        </div>

        {/* Notebook Body Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4" tabIndex={0} aria-label="단원별 과학 원리">
          <div className="px-1">
            <div className="font-jua text-base text-ink mb-1 flex items-center gap-1.5">
              <span>🔬 {currentChapter.title}</span>
              <span className="text-xs bg-[var(--sel)] text-[var(--sel-ink)] px-2 py-0.5 rounded-full">
                {currentChapter.targetGrades}
              </span>
            </div>
            <p className="text-sm text-support leading-relaxed">
              {currentChapter.theme}의 핵심 과학 원리를 직접 물감으로 관찰하고 기록한 탐구 카드입니다.
            </p>
          </div>

          {/* Stage Science Concept Cards */}
          <div className="space-y-3.5">
            {currentChapter.stages.map((stage) => {
              const isDiscovered = solvedStages.has(stage.id);
              return (
                <div
                  key={stage.id}
                  className={`p-4 rounded-2xl border-2 ${isDiscovered ? 'bg-white border-[var(--go)]' : 'bg-white border-[var(--rule)]'}`}
                >
                  <div className="flex items-center justify-between mb-2 pb-2 rule-b">
                    <div className="flex items-center gap-2">
                      <span className="font-jua text-sm bg-[var(--wash)] text-ink px-2 py-0.5 rounded-md">
                        {stage.stageNumber}단계
                      </span>
                      <h3 className="font-jua text-base text-ink">
                        {stage.title}
                      </h3>
                    </div>

                    {isDiscovered ? (
                      <span className="flex items-center gap-1 text-sm font-jua text-white bg-[var(--go)] px-2.5 py-1 rounded-full">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        탐구 완료!
                      </span>
                    ) : (
                      <span className="text-sm font-jua text-support bg-[var(--wash)] px-2 py-1 rounded-full">
                        🔒 아직 실험 전
                      </span>
                    )}
                  </div>

                  <div className="text-sm text-[var(--sel-ink)] font-jua mb-2">
                    🎯 교과 단원: {stage.curriculum}
                  </div>

                  {/* 3-Line Core Science Concept */}
                  <div className="bg-[var(--wash)] p-3 rounded-xl mb-2">
                    <div className="font-jua text-sm text-ink mb-1.5 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      핵심 과학 3줄 요약:
                    </div>
                    <ul className="space-y-1 text-sm text-ink list-disc list-inside leading-relaxed">
                      {stage.conceptSummary.keyPoints.map((point, idx) => (
                        <li key={idx} className="leading-snug">{point}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Fun Fact */}
                  <div className="text-sm text-support px-1 flex items-start gap-1.5">
                    <span>💡</span>
                    <span><strong>호기심 쏙쏙:</strong> {stage.conceptSummary.funFact}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="rule-t p-3 text-center">
          <p className="text-sm text-support">
            총 {Array.from(solvedStages).length}개의 과학 원리를 실험으로 증명했습니다! 🌟
          </p>
        </div>
      </div>
    </div>
  );
};

// Teacher view (교사용 안내): how each room is solved, where students get stuck, questions for the class,
// and every room at a glance. Only in the teacher preview (or with no shell); students never see it.
import React, { useState } from 'react';
import { X, GraduationCap } from 'lucide-react';
import type { Chapter, Stage } from '../types/game';
import { TEACHER_NOTES } from '../data/teacherNotes';
import { soundEngine } from '../utils/audio';
import { useDialog } from './useDialog';

type Tab = 'room' | 'all';

interface TeacherGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  chapters: Chapter[];
  currentChapter: Chapter;
  currentStage: Stage;
  onSelectStage: (chapterId: number, stageNumber: number) => void;
}

const roomLabel = (s: Stage) => `${s.chapterId}-${s.stageNumber}`;

export const TeacherGuideModal: React.FC<TeacherGuideModalProps> = ({
  isOpen,
  onClose,
  chapters,
  currentChapter,
  currentStage,
  onSelectStage,
}) => {
  const dialogRef = useDialog<HTMLDivElement>(isOpen, onClose);
  const [tab, setTab] = useState<Tab>('room');
  if (!isOpen) return null;

  const note = TEACHER_NOTES[currentStage.id];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="teacher-title"
        className="sheet relative w-full max-w-2xl max-h-[88vh] flex flex-col"
      >
        {/* Header and tabs */}
        <div className="px-6 pt-5 pb-3 rule-b">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-[var(--sel)]">
                <GraduationCap className="w-5 h-5 text-[var(--sel-ink)]" aria-hidden="true" />
              </div>
              <div>
                <h2 id="teacher-title" className="font-jua text-xl text-ink">
                  교사용 안내
                </h2>
                <p className="text-sm text-support">학생 화면에는 보이지 않아요</p>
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
          <div className="mt-3 flex gap-2">
            <button
              data-autofocus
              aria-pressed={tab === 'room'}
              onClick={() => setTab('room')}
              className="key px-3 h-10 text-sm"
            >
              이 방 ({roomLabel(currentStage)})
            </button>
            <button aria-pressed={tab === 'all'} onClick={() => setTab('all')} className="key px-3 h-10 text-sm">
              전체 방 한눈에
            </button>
          </div>
        </div>

        {/* Focusable so the keyboard can scroll it (the room tab has no buttons inside). */}
        <div tabIndex={0} role="region" aria-label="안내 내용" className="overflow-y-auto px-6 py-4 text-sm text-ink focus-visible:outline focus-visible:outline-3 focus-visible:outline-[var(--sel-edge)]">
          {tab === 'room' ? (
            <div className="space-y-4">
              <div>
                <p className="flex items-baseline gap-2">
                  <span className="font-jua text-sm px-2 rounded-lg bg-[var(--sel)] text-[var(--sel-ink)]">
                    {roomLabel(currentStage)}
                  </span>
                  <span className="font-jua text-lg">{currentStage.title}</span>
                </p>
                <p className="mt-1 text-support">
                  {currentStage.curriculum} · {currentChapter.targetGrades}
                </p>
              </div>

              <section className="p-3.5 rounded-xl bg-[var(--go-wash)] text-[var(--go-ink)]">
                <h3 className="font-jua text-base mb-1">통과 조건</h3>
                <p className="leading-relaxed">{currentStage.clearConditionDescription}</p>
              </section>

              {note && (
                <>
                  <section>
                    <h3 className="font-jua text-base mb-2">풀이 순서</h3>
                    <ol className="space-y-2">
                      {note.steps.map((step, i) => (
                        <li key={i} className="flex gap-2.5 leading-relaxed">
                          <span
                            className="shrink-0 w-6 h-6 rounded-full border-2 border-[var(--rule)] font-bold text-xs flex items-center justify-center"
                            aria-hidden="true"
                          >
                            {i + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </section>

                  <section className="p-3.5 rounded-xl bg-[var(--think-wash)] text-[var(--think-ink)]">
                    <h3 className="font-jua text-base mb-1.5">학생이 헷갈리는 지점</h3>
                    <ul className="space-y-1.5 list-disc pl-5 leading-relaxed">
                      {note.watchFor.map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  </section>

                  <section className="p-3.5 rounded-xl bg-[var(--wash)]">
                    <h3 className="font-jua text-base mb-1.5">수업 발문</h3>
                    <ul className="space-y-1.5 leading-relaxed">
                      {note.questions.map((q, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="font-bold text-[var(--sel-ink)]" aria-hidden="true">
                            Q{i + 1}.
                          </span>
                          <span>{q}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                </>
              )}

              <section>
                <h3 className="font-jua text-base mb-1.5">핵심 개념: {currentStage.conceptSummary.title}</h3>
                <ul className="space-y-1 list-disc pl-5 leading-relaxed text-support">
                  {currentStage.conceptSummary.keyPoints.map((k, i) => (
                    <li key={i}>{k}</li>
                  ))}
                </ul>
              </section>
            </div>
          ) : (
            <div className="space-y-4">
              {chapters.map((ch) => (
                <section key={ch.id}>
                  <h3 className="font-jua text-base">
                    {ch.title} <span className="text-sm text-support font-normal">{ch.targetGrades}</span>
                  </h3>
                  <ul className="mt-1.5 space-y-1.5">
                    {ch.stages.map((st) => {
                      const isCur = st.id === currentStage.id;
                      return (
                        <li key={st.id}>
                          <button
                            aria-current={isCur ? 'step' : undefined}
                            onClick={() => {
                              soundEngine.playClick();
                              onSelectStage(ch.id, st.stageNumber);
                              setTab('room');
                            }}
                            className="key w-full justify-start text-left px-3 py-2 gap-3"
                          >
                            <span className="font-jua shrink-0 w-8">{roomLabel(st)}</span>
                            <span className="flex-1 min-w-0">
                              <span className="block">{st.title}</span>
                              <span className="block text-xs font-normal text-support">{st.curriculum}</span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
              <p className="text-xs text-support">방을 누르면 그 방으로 이동하고 풀이를 보여 줘요.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

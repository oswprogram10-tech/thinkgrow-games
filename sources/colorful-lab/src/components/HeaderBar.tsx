import React, { useRef } from 'react';
import type { Chapter, Stage } from '../types/game';
import { BookOpen, GraduationCap, HelpCircle, LogOut } from 'lucide-react';
import { soundEngine } from '../utils/audio';

interface HeaderBarProps {
  chapters: Chapter[];
  currentChapter: Chapter;
  currentStage: Stage;
  onSelectStage: (chapterId: number, stageNumber: number) => void;
  onOpenJournal: () => void;
  onOpenGuide: () => void;
  solvedStagesCount: number;
  // Student run inside the ThinkGrow shell: send the result and leave.
  onFinishGame?: () => void;
  finishDisabled?: boolean;
  // Teacher preview (or no shell): opens the teacher view.
  onOpenTeacherGuide?: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  chapters,
  currentChapter,
  currentStage,
  onSelectStage,
  onOpenJournal,
  onOpenGuide,
  solvedStagesCount,
  onFinishGame,
  finishDisabled,
  onOpenTeacherGuide,
}) => {
  // Chosen with the mouse: hand the focus back to the game so the arrow keys walk again.
  // Chosen with the keyboard: keep the focus so the arrow keys can keep choosing.
  const pickedWithPointerRef = useRef(false);
  return (
    <header className="w-full max-w-[64rem] shrink-0 rule-b pb-2 short:pb-1">
      <div className="flex flex-wrap short:flex-nowrap items-center justify-between gap-2.5 short:gap-1.5">
        {/* Wordmark: three paint drops and the name */}
        <div className="flex items-center gap-2">
          <span className="flex -space-x-1" aria-hidden="true">
            <span className="w-3.5 h-3.5 rounded-full bg-[#38bdf8] ring-2 ring-white" />
            <span className="w-3.5 h-3.5 rounded-full bg-[#fde047] ring-2 ring-white" />
            <span className="w-3.5 h-3.5 rounded-full bg-[#f472b6] ring-2 ring-white" />
          </span>
          <div>
            <h1 className="font-jua text-xl text-ink leading-tight">컬러풀 랩</h1>
            <p className="text-xs text-support hidden sm:block short:hidden">마법 물감으로 되살리는 빛과 색의 연구소</p>
          </div>
        </div>

        {/* Chapter & stage */}
        <div className="flex items-center gap-1.5">
          <select
            value={currentChapter.id}
            aria-label="단원 고르기"
            onPointerDown={() => {
              pickedWithPointerRef.current = true;
            }}
            onKeyDown={() => {
              pickedWithPointerRef.current = false;
            }}
            onChange={(e) => {
              soundEngine.playClick();
              onSelectStage(Number(e.target.value), 1);
              if (pickedWithPointerRef.current) e.currentTarget.blur();
            }}
            className="key text-sm py-1.5 px-2 cursor-pointer"
          >
            {chapters.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {ch.id}장 {ch.title.split('. ')[1]}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1">
            {currentChapter.stages.map((st) => {
              const isCur = st.id === currentStage.id;
              return (
                <button
                  key={st.id}
                  aria-label={`${st.stageNumber}단계: ${st.title}`}
                  aria-current={isCur ? 'step' : undefined}
                  onClick={() => {
                    soundEngine.playClick();
                    onSelectStage(currentChapter.id, st.stageNumber);
                  }}
                  className="key min-w-9 h-9 text-sm"
                >
                  {st.stageNumber}
                </button>
              );
            })}
          </div>
        </div>

        {/* Teacher view, journal, end, guide */}
        <div className="flex items-center gap-2">
          {onOpenTeacherGuide && (
            <button
              onClick={() => {
                soundEngine.playClick();
                onOpenTeacherGuide();
              }}
              className="key px-3 h-9 text-sm"
              aria-label="교사용 안내"
            >
              <GraduationCap className="w-4 h-4" aria-hidden="true" />
              <span className="short:sr-only">교사용 안내</span>
            </button>
          )}

          <button
            onClick={() => {
              soundEngine.playClick();
              onOpenJournal();
            }}
            className="key px-3 h-9 text-sm"
            aria-label={`관찰 일지 (통과한 방 ${solvedStagesCount}개)`}
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span>관찰 일지</span>
            <span className="min-w-5 px-1.5 rounded-full bg-[var(--go)] text-white text-xs leading-5" aria-hidden="true">
              {solvedStagesCount}
            </span>
          </button>

          {onFinishGame && (
            <button
              onClick={() => {
                soundEngine.playClick();
                onFinishGame();
              }}
              disabled={finishDisabled}
              className="key key-stop px-3 h-9 text-sm"
              title="지금까지의 결과를 보내고 게임을 끝냅니다"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>게임 끝내기</span>
            </button>
          )}

          <button
            onClick={() => {
              soundEngine.playClick();
              onOpenGuide();
            }}
            className="key w-9 h-9"
            title="조작 방법과 실험 안내"
            aria-label="조작 방법과 실험 안내"
          >
            <HelpCircle className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
};

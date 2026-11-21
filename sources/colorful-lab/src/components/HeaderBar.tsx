import React, { useRef } from 'react';
import type { Chapter, Stage } from '../types/game';
import { BookOpen, HelpCircle, LogOut } from 'lucide-react';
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
}) => {
  // Chosen with the mouse: hand the focus back to the game so the arrow keys walk again.
  // Chosen with the keyboard: keep the focus so the arrow keys can keep choosing.
  const pickedWithPointerRef = useRef(false);
  return (
    <header className="w-full max-w-[64rem] shrink-0 lab-card bg-white border-3 border-slate-900 p-2.5 short:p-1.5 shadow-sm">
      <div className="flex flex-wrap short:flex-nowrap items-center justify-between gap-2.5 short:gap-1.5">
        {/* Title & Brand */}
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-400 via-rose-400 to-indigo-400 border-2 border-slate-900 flex items-center justify-center text-lg shadow-xs">
            🧪
          </div>
          <div>
            <h1 className="font-jua text-lg text-slate-900 leading-tight flex items-center gap-1.5">
              <span>컬러풀 랩</span>
              <span className="short:hidden text-xs bg-indigo-100 text-indigo-800 px-1.5 py-0.5 rounded-md font-sans font-bold">
                초등 과학
              </span>
            </h1>
            <p className="font-gowun text-xs text-slate-600 hidden sm:block short:hidden">
              마법 물감으로 되살리는 빛과 색의 과학 연구소
            </p>
          </div>
        </div>

        {/* Chapter & Stage Selectors */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-300">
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
            className="font-jua text-sm bg-white text-slate-800 py-1 px-2 rounded-lg border border-slate-400 cursor-pointer"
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
                  className={`min-w-8 h-8 rounded-md font-jua text-sm flex items-center justify-center border transition-all ${
                    isCur
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-200'
                  }`}
                >
                  {st.stageNumber}
                </button>
              );
            })}
          </div>
        </div>

        {/* Buttons: Journal & Guide */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              soundEngine.playClick();
              onOpenJournal();
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-amber-100 hover:bg-amber-200 border-2 border-slate-800 rounded-xl font-jua text-sm text-slate-800 lab-btn"
            aria-label={`관찰 일지 (통과한 방 ${solvedStagesCount}개)`}
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
            <span>관찰 일지</span>
            <span className="bg-amber-400 text-slate-900 text-xs px-1.5 rounded-full font-bold" aria-hidden="true">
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
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-rose-700 hover:bg-rose-800 disabled:opacity-50 disabled:cursor-not-allowed border-2 border-slate-800 rounded-xl font-jua text-sm text-white lab-btn"
              title="지금까지의 결과를 보내고 게임을 끝냅니다"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>게임 끝내기</span>
            </button>
          )}

          <button
            onClick={() => {
              soundEngine.playClick();
              onOpenGuide();
            }}
            className="p-1.5 bg-white hover:bg-slate-100 border-2 border-slate-800 rounded-xl text-slate-700 lab-btn"
            title="조작 방법과 실험 안내"
            aria-label="조작 방법과 실험 안내"
          >
            <HelpCircle className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
};

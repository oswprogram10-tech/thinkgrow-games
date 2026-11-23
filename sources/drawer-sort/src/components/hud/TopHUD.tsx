// src/components/hud/TopHUD.tsx
// Sizes are in virtual pixels of the 1920x1080 board, which is scaled down on small screens:
// text and buttons are large here so they stay readable and easy to touch after scaling.
import React from 'react';
import { StageData } from '../../types/game';
import { Search, RotateCcw, Volume2, VolumeX, Menu, PlusCircle, Star, LayoutDashboard, LogOut } from 'lucide-react';
import { sound } from '../../utils/audio';

interface TopHUDProps {
  currentStage: StageData;
  starsEarned: number; // 0, 1, 2
  isMuted: boolean;
  /** Small label next to the title, e.g. "연습" for a run that sends no result. */
  badge?: string;
  onOpenHint: () => void;
  onResetItems: () => void;
  onToggleMute: () => void;
  onOpenStageSelect: () => void;
  onOpenTeacherBuilder?: () => void;
  onBackToDashboard?: () => void;
  // Run inside the ThinkGrow shell: end the game (asks first).
  onFinishGame?: () => void;
  finishDisabled?: boolean;
}

const SUBJECT_COLOR: Record<string, string> = {
  과학: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  국어: 'bg-amber-100 text-amber-900 border-amber-300',
  수학: 'bg-sky-100 text-sky-900 border-sky-300',
};

const BTN =
  'flex items-center gap-2 px-5 py-3 rounded-2xl text-xl font-bold border-2 shadow-sm active:scale-95 transition-all focus-visible:outline focus-visible:outline-4 focus-visible:outline-sky-600';

export const TopHUD: React.FC<TopHUDProps> = ({
  currentStage,
  starsEarned,
  isMuted,
  badge,
  onOpenHint,
  onResetItems,
  onToggleMute,
  onOpenStageSelect,
  onOpenTeacherBuilder,
  onBackToDashboard,
  onFinishGame,
  finishDisabled,
}) => {
  const click = (fn: () => void) => () => {
    sound.playClick();
    fn();
  };

  return (
    <header className="h-[120px] w-full bg-[#EFE9DB] border-b-2 border-[#D8CEBA] px-8 flex items-center justify-between gap-6 shadow-sm relative z-40 select-none">
      <div className="flex items-center gap-4 min-w-0">
        {onBackToDashboard && (
          <button onClick={click(onBackToDashboard)} className={`${BTN} bg-amber-100 hover:bg-amber-200 text-amber-900 border-amber-300`} title="교사용 대시보드로 돌아가기">
            <LayoutDashboard className="w-6 h-6" aria-hidden="true" />
            <span>대시보드</span>
          </button>
        )}

        <span className={`px-4 py-1.5 rounded-full text-lg font-black border-2 shrink-0 ${SUBJECT_COLOR[currentStage.subject] ?? 'bg-purple-100 text-purple-900 border-purple-300'}`}>
          {currentStage.subject}
        </span>
        <h1 className="text-3xl font-black text-stone-900 tracking-tight truncate">{currentStage.stage_title}</h1>

        <div className="flex items-center gap-2 bg-stone-100/90 px-4 py-1.5 rounded-full border border-stone-200 shrink-0">
          <Star aria-hidden="true" className={`w-8 h-8 ${starsEarned >= 1 ? 'text-amber-500 fill-amber-500' : 'text-stone-300'}`} />
          <Star aria-hidden="true" className={`w-8 h-8 ${starsEarned >= 2 ? 'text-amber-500 fill-amber-500' : 'text-stone-300'}`} />
          <span className="text-lg font-bold text-stone-700 ml-1">
            {starsEarned === 0 ? '정돈 필요' : starsEarned === 1 ? '성공 (★1)' : '한 번에 성공 (★2)'}
          </span>
        </div>

        {badge && (
          <span className="px-4 py-1.5 rounded-full text-lg font-black bg-sky-100 text-sky-900 border-2 border-sky-300 shrink-0">{badge}</span>
        )}
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button onClick={click(onOpenHint)} className={`${BTN} bg-white hover:bg-stone-50 text-stone-800 border-stone-300`}>
          <Search className="w-6 h-6 text-amber-700" aria-hidden="true" />
          <span>힌트</span>
        </button>

        <button onClick={click(onResetItems)} className={`${BTN} bg-white hover:bg-stone-50 text-stone-800 border-stone-300`} title="물건을 처음 자리로">
          <RotateCcw className="w-6 h-6 text-stone-600" aria-hidden="true" />
          <span>초기화</span>
        </button>

        <button
          onClick={click(onToggleMute)}
          aria-label={isMuted ? '소리 켜기' : '소리 끄기'}
          aria-pressed={isMuted}
          className={`${BTN} px-4 bg-white hover:bg-stone-50 text-stone-800 border-stone-300`}
        >
          {isMuted ? <VolumeX className="w-6 h-6 text-red-600" aria-hidden="true" /> : <Volume2 className="w-6 h-6" aria-hidden="true" />}
        </button>

        {onOpenTeacherBuilder && (
          <button onClick={click(onOpenTeacherBuilder)} className={`${BTN} bg-white hover:bg-stone-50 text-stone-800 border-stone-300`} title="교사용 나만의 서랍장 만들기">
            <PlusCircle className="w-6 h-6 text-amber-700" aria-hidden="true" />
            <span>문제 제작</span>
          </button>
        )}

        <button onClick={click(onOpenStageSelect)} aria-label="전체 스테이지 목록" className={`${BTN} px-4 bg-stone-800 hover:bg-stone-900 text-white border-stone-800`}>
          <Menu className="w-6 h-6" aria-hidden="true" />
        </button>

        {onFinishGame && (
          <button
            onClick={click(onFinishGame)}
            disabled={finishDisabled}
            className={`${BTN} ml-6 bg-rose-700 hover:bg-rose-800 disabled:opacity-50 disabled:cursor-not-allowed text-white border-rose-700`}
          >
            <LogOut className="w-6 h-6" aria-hidden="true" />
            <span>게임 끝내기</span>
          </button>
        )}
      </div>
    </header>
  );
};

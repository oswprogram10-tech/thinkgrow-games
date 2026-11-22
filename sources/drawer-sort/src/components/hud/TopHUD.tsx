// src/components/hud/TopHUD.tsx
// Top bar: stage list, title, stars and "게임 끝내기" (an exit, like a close button).
// Bottom bar (ToolBar): hint, reset and sound within thumb reach, as in mobile puzzle games.
import React from 'react';
import { StageData } from '../../types/game';
import { Search, RotateCcw, Volume2, VolumeX, Menu, PlusCircle, Star, LayoutDashboard, LogOut } from 'lucide-react';
import { sound } from '../../utils/audio';

const SUBJECT_COLOR: Record<string, string> = {
  과학: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  국어: 'bg-amber-100 text-amber-900 border-amber-300',
  수학: 'bg-sky-100 text-sky-900 border-sky-300',
};

const BTN =
  'inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-3.5 sm:px-4 py-2 rounded-2xl text-base sm:text-lg font-bold border-2 shadow-sm active:scale-95 transition-all outline-none focus-visible:ring-4 focus-visible:ring-sky-600';

const withClick = (fn: () => void) => () => {
  sound.playClick();
  fn();
};

interface TopHUDProps {
  currentStage: StageData;
  starsEarned: number; // 0, 1, 2
  onOpenStageSelect: () => void;
  onBackToDashboard?: () => void;
  // Run inside the ThinkGrow shell: end the game (asks first).
  onFinishGame?: () => void;
  finishDisabled?: boolean;
}

export const TopHUD: React.FC<TopHUDProps> = ({ currentStage, starsEarned, onOpenStageSelect, onBackToDashboard, onFinishGame, finishDisabled }) => (
  <header className="flex items-center gap-2 sm:gap-3 px-3 sm:px-5 py-2 sm:py-3 bg-[#EFE9DB] border-b-2 border-[#D8CEBA] shadow-sm select-none">
    {onBackToDashboard && (
      <button onClick={withClick(onBackToDashboard)} className={`${BTN} bg-amber-100 hover:bg-amber-200 text-amber-900 border-amber-300`} aria-label="교사용 대시보드로 돌아가기">
        <LayoutDashboard className="w-5 h-5" aria-hidden="true" />
        <span className="hidden md:inline">대시보드</span>
      </button>
    )}
    <button onClick={withClick(onOpenStageSelect)} aria-label="전체 스테이지 목록" className={`${BTN} px-3 bg-stone-800 hover:bg-stone-900 text-white border-stone-800`}>
      <Menu className="w-5 h-5" aria-hidden="true" />
    </button>

    <span className={`hidden sm:inline-flex px-3 py-1 rounded-full text-base font-black border-2 shrink-0 ${SUBJECT_COLOR[currentStage.subject] ?? 'bg-purple-100 text-purple-900 border-purple-300'}`}>
      {currentStage.subject}
    </span>
    <h1 className="min-w-0 flex-1 truncate text-lg sm:text-2xl font-black text-stone-900 tracking-tight">{currentStage.stage_title}</h1>

    <div className="flex items-center gap-1 sm:gap-2 bg-stone-100/90 px-2.5 sm:px-3 py-1 rounded-full border border-stone-200 shrink-0" role="img" aria-label={`별 2개 중 ${starsEarned}개`}>
      <Star aria-hidden="true" className={`w-6 h-6 sm:w-7 sm:h-7 ${starsEarned >= 1 ? 'text-amber-500 fill-amber-500' : 'text-stone-300'}`} />
      <Star aria-hidden="true" className={`w-6 h-6 sm:w-7 sm:h-7 ${starsEarned >= 2 ? 'text-amber-500 fill-amber-500' : 'text-stone-300'}`} />
      <span aria-hidden="true" className="hidden lg:inline text-base font-bold text-stone-700 ml-1">
        {starsEarned === 0 ? '정돈 필요' : starsEarned === 1 ? '성공 (★1)' : '한 번에 성공 (★2)'}
      </span>
    </div>

    {onFinishGame && (
      <button onClick={withClick(onFinishGame)} disabled={finishDisabled} className={`${BTN} bg-rose-700 hover:bg-rose-800 disabled:opacity-50 disabled:cursor-not-allowed text-white border-rose-700`}>
        <LogOut className="w-5 h-5" aria-hidden="true" />
        <span>게임 끝내기</span>
      </button>
    )}
  </header>
);

interface ToolBarProps {
  isMuted: boolean;
  onOpenHint: () => void;
  onResetItems: () => void;
  onToggleMute: () => void;
  onOpenTeacherBuilder?: () => void;
}

export const ToolBar: React.FC<ToolBarProps> = ({ isMuted, onOpenHint, onResetItems, onToggleMute, onOpenTeacherBuilder }) => (
  <nav aria-label="도구" className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 px-3 py-2 sm:py-3 bg-[#EFE9DB] border-t-2 border-[#D8CEBA] select-none">
    <button onClick={withClick(onOpenHint)} className={`${BTN} bg-white hover:bg-stone-50 text-stone-800 border-stone-300`}>
      <Search className="w-5 h-5 text-amber-700" aria-hidden="true" />
      <span>힌트</span>
    </button>
    <button onClick={withClick(onResetItems)} className={`${BTN} bg-white hover:bg-stone-50 text-stone-800 border-stone-300`} title="물건을 처음 자리로">
      <RotateCcw className="w-5 h-5 text-stone-600" aria-hidden="true" />
      <span>초기화</span>
    </button>
    <button
      onClick={withClick(onToggleMute)}
      aria-label={isMuted ? '소리 켜기' : '소리 끄기'}
      aria-pressed={isMuted}
      className={`${BTN} px-3 bg-white hover:bg-stone-50 text-stone-800 border-stone-300`}
    >
      {isMuted ? <VolumeX className="w-5 h-5 text-red-600" aria-hidden="true" /> : <Volume2 className="w-5 h-5" aria-hidden="true" />}
    </button>
    {onOpenTeacherBuilder && (
      <button onClick={withClick(onOpenTeacherBuilder)} className={`${BTN} bg-white hover:bg-stone-50 text-stone-800 border-stone-300`}>
        <PlusCircle className="w-5 h-5 text-amber-700" aria-hidden="true" />
        <span>문제 제작</span>
      </button>
    )}
  </nav>
);

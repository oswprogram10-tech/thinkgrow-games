import React, { useState } from 'react';
import { Lightbulb, ChevronDown, ChevronUp } from 'lucide-react';
import { soundEngine } from '../utils/audio';

interface HintCardProps {
  hint: string;
  curriculum: string;
  stageTitle: string;
  // What has to be done in this room (always shown) and the short story (with the hint).
  goal?: string;
  story?: string;
}

export const HintCard: React.FC<HintCardProps> = ({ hint, curriculum, stageTitle, goal, story }) => {
  // Short or narrow screens start with the hint folded so the canvas keeps its room (the goal stays visible).
  const [isOpen, setIsOpen] = useState<boolean>(
    () => typeof window === 'undefined' || (window.innerHeight >= 760 && window.innerWidth >= 640),
  );

  return (
    <div className="w-full max-w-[64rem] shrink-0">
      <div className="lab-card-sm bg-amber-100 border-2 border-slate-900 px-3.5 py-2 shadow-sm flex flex-col transition-all">
        <div className="flex items-center justify-between gap-2">
          {/* Short landscape screens: one row - the goal and the hint button (the room title is in the journal). */}
          {goal && (
            <p className="hidden short:block font-gowun text-sm text-slate-900 leading-snug">
              <strong className="font-jua">🎯 목표:</strong> {goal}
            </p>
          )}
          <div className="flex items-center gap-2 short:hidden">
            <div className="p-1 bg-amber-400 border border-slate-800 rounded-lg text-slate-900">
              <Lightbulb className="w-4 h-4" />
            </div>
            <div>
              <span className="font-jua text-base text-slate-900 mr-2">
                {stageTitle}
              </span>
              <span className="hidden sm:inline short:hidden text-sm font-gowun text-slate-800 bg-white/70 px-2 py-0.5 rounded-full border border-slate-400">
                {curriculum}
              </span>
            </div>
          </div>

          <button
            onClick={() => {
              soundEngine.playClick();
              setIsOpen(!isOpen);
            }}
            aria-expanded={isOpen}
            className="shrink-0 text-sm font-jua text-slate-700 hover:text-slate-900 flex items-center gap-1 bg-white/80 px-2 py-1 rounded-lg border border-slate-400"
          >
            {isOpen ? '힌트 접기' : '힌트 보기'}
            {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {goal && (
          <p className="mt-1.5 font-gowun text-sm text-slate-900 leading-snug short:hidden">
            <strong className="font-jua">🎯 목표:</strong> {goal}
          </p>
        )}
        {isOpen && (
          <div className="mt-2 pt-2 border-t border-amber-200/80 font-gowun text-sm text-slate-800 leading-relaxed bg-white/60 p-2 rounded-lg space-y-1">
            {story && <p>{story}</p>}
            <p>
              <strong className="font-jua">💡 힌트:</strong> {hint}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

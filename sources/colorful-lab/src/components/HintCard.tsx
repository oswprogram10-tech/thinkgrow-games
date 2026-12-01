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
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {/* Short landscape screens: one row - the goal and the hint button (the room title is in the journal). */}
          <p className="short:hidden">
            <span className="font-jua text-lg text-ink mr-2">{stageTitle}</span>
            <span className="hidden sm:inline text-sm text-support">{curriculum}</span>
          </p>
          {goal && (
            <p className="mt-0.5 short:mt-0 text-base text-ink leading-snug">
              <strong className="font-jua">🎯 목표</strong> {goal}
            </p>
          )}
        </div>

        <button
          onClick={() => {
            soundEngine.playClick();
            setIsOpen(!isOpen);
          }}
          aria-expanded={isOpen}
          className="key shrink-0 px-3 h-9 text-sm"
        >
          <Lightbulb className="w-4 h-4" aria-hidden="true" />
          {isOpen ? '힌트 접기' : '힌트 보기'}
          {isOpen ? <ChevronUp className="w-4 h-4" aria-hidden="true" /> : <ChevronDown className="w-4 h-4" aria-hidden="true" />}
        </button>
      </div>

      {isOpen && (
        <div className="mt-2 rounded-xl bg-[var(--wash)] px-3 py-2 text-sm text-ink leading-relaxed space-y-1">
          {story && <p className="text-support">{story}</p>}
          <p>
            <strong className="font-jua">💡 힌트</strong> {hint}
          </p>
        </div>
      )}
    </div>
  );
};

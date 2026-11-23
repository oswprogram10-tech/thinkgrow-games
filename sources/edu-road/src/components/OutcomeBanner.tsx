import React, { useEffect, useRef } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import type { StageResultStats } from '../types/game';
import { describeOutcome } from './outcome';

interface OutcomeBannerProps {
  result: StageResultStats;
  hasNextStage: boolean;
  onShowDetails: () => void;
  onRetryKeepRoads: () => void;
  onNextStage: () => void;
  onSelectStageList: () => void;
}

// Non-modal result strip under the board: the board stays visible, time stays paused.
// It takes focus when it appears; "결과 자세히" opens the full report.
export const OutcomeBanner: React.FC<OutcomeBannerProps> = ({
  result,
  hasNextStage,
  onShowDetails,
  onRetryKeepRoads,
  onNextStage,
  onSelectStageList,
}) => {
  const boxRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const box = boxRef.current;
    box?.focus({ preventScroll: true });
    return () => {
      // Give focus back to the board when the banner goes away (retry, next stage, list).
      if (document.activeElement === document.body || box?.contains(document.activeElement)) {
        document.querySelector<HTMLElement>('[data-board]')?.focus();
      }
    };
  }, []);

  const { title, line } = describeOutcome(result);
  const ok = result.isSuccess;
  const primary = ok ? (hasNextStage ? { label: '다음 스테이지로', run: onNextStage, arrow: true } : { label: '목록으로', run: onSelectStageList, arrow: false })
    : { label: '길은 그대로 두고 다시 해보기', run: onRetryKeepRoads, arrow: false };

  return (
    <div className="relative z-30 shrink-0 w-full max-w-[960px] mx-auto px-2 pt-1 tg-fade">
      <div
        ref={boxRef}
        tabIndex={-1}
        role="region"
        aria-label="결과"
        className={`rounded-2xl border-2 px-3 py-2.5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 focus:outline-none ${
          ok ? 'bg-[var(--tg-green-tint)] border-[#9ddf5f]' : 'bg-[var(--tg-red-tint)] border-[#ffb3b6]'
        }`}
      >
        <div className="min-w-0 flex-1 text-left">
          <h2 className={`text-lg sm:text-xl font-extrabold leading-tight ${ok ? 'text-[var(--tg-green-ink)]' : 'text-[var(--tg-red-ink)]'}`}>
            {title}
          </h2>
          <p className="text-sm font-bold text-[var(--tg-ink)]">
            수송 {result.score}회 / {result.targetScore}회
            {!ok && <span className="font-medium text-[var(--tg-body)] [@media(max-height:500px)]:hidden"> · {line}</span>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <button type="button" onClick={onShowDetails} className="tk tk-white min-h-11 [@media(max-height:500px)]:min-h-10 px-4 text-sm">
            결과 자세히
          </button>
          <button
            type="button"
            onClick={primary.run}
            className="tk tk-primary min-h-11 [@media(max-height:500px)]:min-h-10 px-4 text-sm font-extrabold flex-1 sm:flex-none"
          >
            {!ok && <RotateCcw aria-hidden="true" className="w-4 h-4" />}
            <span>{primary.label}</span>
            {primary.arrow && <ArrowRight aria-hidden="true" className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
};

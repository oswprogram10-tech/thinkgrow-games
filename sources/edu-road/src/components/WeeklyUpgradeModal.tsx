import React, { useRef } from 'react';
import { useDialogFocus } from './useDialogFocus';
import type { UpgradeCard } from '../types/game';
import { Sparkles } from 'lucide-react';

interface WeeklyUpgradeModalProps {
  isOpen: boolean;
  cards: UpgradeCard[];
  onSelectCard: (card: UpgradeCard) => void;
}

export const WeeklyUpgradeModal: React.FC<WeeklyUpgradeModalProps> = ({
  isOpen,
  cards,
  onSelectCard,
}) => {
  const boxRef = useRef<HTMLDivElement | null>(null);
  useDialogFocus(isOpen, boxRef);
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 tg-fade">
      <div
        ref={boxRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="weekly-upgrade-title"
        className="tg-panel max-w-2xl w-full p-5 sm:p-6 text-center relative max-h-full overflow-y-auto focus:outline-none">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Sparkles aria-hidden="true" className="w-6 h-6 text-[var(--tg-yellow)] motion-safe:animate-spin" />
          <span className="tg-chip text-xs text-[var(--tg-blue-ink)] bg-[var(--tg-blue-tint)] px-3 py-1">
            주간 도시 계획 회의
          </span>
          <Sparkles aria-hidden="true" className="w-6 h-6 text-[var(--tg-yellow)] motion-safe:animate-spin" />
        </div>

        <h2 id="weekly-upgrade-title" className="text-2xl font-extrabold text-[var(--tg-ink)] mb-2">
          이번 주 교통 시설 카드를 골라요!
        </h2>
        <p className="text-sm text-[var(--tg-body)] mb-5 max-w-md mx-auto">
          한 주 동안 수고했어요! 길을 더 좋게 만들 카드를 하나 골라요.
        </p>

        {/* 3 Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          {cards.map((card, i) => (
            <button
              type="button"
              key={card.id}
              data-autofocus={i === 0 ? '' : undefined}
              onClick={() => onSelectCard(card)}
              className="tk tk-white tk-card w-full p-4 flex-col items-stretch justify-between font-normal"
            >
              <div>
                <div className="w-14 h-14 rounded-xl bg-white flex items-center justify-center text-3xl mb-3 border-2 border-[var(--tg-rule)]">
                  {card.icon}
                </div>

                <span className="tg-chip text-[0.6875rem] text-[var(--tg-yellow-ink)] bg-[var(--tg-yellow)] mb-1.5">
                  {card.subtitle}
                </span>

                <h3 className="font-extrabold text-[var(--tg-ink)] text-base mb-1">
                  {card.title}
                </h3>

                <p className="text-xs text-[var(--tg-body)] font-medium leading-relaxed mb-3">
                  {card.description}
                </p>
              </div>

              <div className="mt-2 text-[0.6875rem] text-[var(--tg-muted)] bg-[var(--tg-soft)] p-2 rounded-lg font-medium">
                💡 <span className="font-bold text-[var(--tg-ink)]">알아 두기:</span> {card.learningTip}
              </div>
            </button>
          ))}
        </div>

        <p className="text-xs text-[var(--tg-muted)]">
          카드를 고르면 바로 받고, 시간이 다시 가요.
        </p>
      </div>
    </div>
  );
};

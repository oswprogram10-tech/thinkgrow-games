// src/components/hud/ConceptCardModal.tsx
import React, { useEffect, useRef } from 'react';
import { EvaluationResult, StageData } from '../../types/game';
import { Star, Sparkles, ArrowRight, RotateCcw, Send } from 'lucide-react';
import confetti from 'canvas-confetti';
import { sound } from '../../utils/audio';
import { Dialog } from './Dialog';

// Confetti is drawn on the card's own canvas, over the dark backdrop but behind the card, so it never covers
// the text. The default confetti instance draws in a blob: worker, which the game CSP (script-src 'self')
// blocks: draw on the main thread instead, and not at all when the device asks for less motion.
function useConfetti(canvasRef: React.RefObject<HTMLCanvasElement>) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    let burst: confetti.CreateTypes | null = null;
    try {
      burst = confetti.create(canvas, { resize: true, useWorker: false, disableForReducedMotion: true });
      void burst({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#F59E0B', '#10B981', '#3B82F6', '#EC4899', '#8B5CF6'],
      });
    } catch {
      /* decoration only */
    }
    return () => burst?.reset();
  }, [canvasRef]);
}

interface ConceptCardModalProps {
  evaluation: EvaluationResult;
  stage: StageData;
  /** The run reports results: when every stage is cleared the main button sends the result. */
  canSend: boolean;
  onNextStage: () => void;
  onReplayStage: () => void;
  onSendResult: () => void;
}

export const ConceptCardModal: React.FC<ConceptCardModalProps> = ({
  evaluation,
  stage,
  canSend,
  onNextStage,
  onReplayStage,
  onSendResult,
}) => {
  const confettiRef = useRef<HTMLCanvasElement>(null);
  useConfetti(confettiRef);
  useEffect(() => {
    sound.playStageClear();
  }, []);

  const perfect = evaluation.starsEarned === 2;
  const sendNow = canSend && evaluation.allCleared;

  return (
    <Dialog
      labelledBy="concept-title"
      behind={<canvas ref={confettiRef} aria-hidden="true" data-confetti className="absolute inset-0 w-full h-full pointer-events-none" />}
      className="max-w-[620px] bg-[#FFFDF9] rounded-3xl border-4 border-amber-300 shadow-2xl animate-scaleUp">
      <div className="bg-gradient-to-r from-amber-700 via-amber-700 to-amber-800 px-6 py-5 text-white text-center relative overflow-hidden">
        <div className="absolute top-2 left-6 opacity-30" aria-hidden="true">
          <Sparkles className="w-12 h-12" />
        </div>
        <div className="flex items-center justify-center gap-2 mb-2" role="img" aria-label={`별 2개 중 ${evaluation.starsEarned}개`}>
          {[0, 1].map((i) => (
            <Star
              key={i}
              aria-hidden="true"
              className={`w-10 h-10 ${i < evaluation.starsEarned ? 'text-yellow-200 fill-yellow-200 drop-shadow-md' : 'text-white/40'}`}
            />
          ))}
        </div>
        <h2 id="concept-title" className="text-2xl sm:text-3xl font-black tracking-tight drop-shadow-sm">
          {perfect ? '🌟 한 번에 정리 성공! 🌟' : '🎉 서랍 정돈 성공! 🎉'}
        </h2>
        <p className="text-white text-base font-medium mt-1">
          {perfect
            ? '한 번도 틀리지 않고 기준에 맞게 정리했어요!'
            : `기준에 맞게 정리했어요. 잘못 넣은 횟수: ${evaluation.wrongDrops}번 — 한 번에 정리하면 ★2!`}
        </p>
      </div>

      <div className="p-5 sm:p-8 space-y-5 overflow-y-auto">
        <div className="bg-gradient-to-b from-amber-50 to-stone-50 border-2 border-dashed border-amber-300 rounded-2xl p-5 shadow-inner text-center">
          <span className="inline-block px-3 py-1 bg-amber-200 text-amber-900 rounded-full text-sm font-black mb-3">오늘의 정리 개념 카드</span>
          <h3 className="text-xl font-bold text-stone-800 mb-2">{stage.primary_rule.rule_name}</h3>
          <p className="text-stone-700 text-base leading-relaxed mb-4">{stage.primary_rule.clear_message}</p>
          <div className="bg-white/90 border border-amber-200 rounded-xl p-4 shadow-sm">
            <span className="text-sm font-bold text-amber-800 block mb-1">핵심 1줄 요약</span>
            <p className="text-stone-900 font-extrabold text-lg leading-snug">"{stage.primary_rule.concept_summary}"</p>
          </div>
        </div>

        {stage.think_more && (
          <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 text-base text-sky-900">
            <span className="font-black">💡 생각해 보기 </span>
            <span className="font-medium">{stage.think_more}</span>
          </div>
        )}
      </div>

      <div className="bg-stone-100 px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200">
        <button
          onClick={() => {
            sound.playClick();
            onReplayStage();
          }}
          className="flex items-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-stone-50 text-stone-800 font-bold text-base border border-stone-300 shadow-sm active:scale-95 transition-all"
        >
          <RotateCcw className="w-5 h-5 text-stone-600" aria-hidden="true" />
          <span>다시 정돈하기</span>
        </button>

        {sendNow ? (
          <button
            data-autofocus
            onClick={() => {
              sound.playClick();
              onSendResult();
            }}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-extrabold text-base shadow-md active:scale-95 transition-all"
          >
            <span>결과 보내고 마치기</span>
            <Send className="w-5 h-5" aria-hidden="true" />
          </button>
        ) : (
          <button
            data-autofocus
            onClick={() => {
              sound.playClick();
              onNextStage();
            }}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-extrabold text-base shadow-md active:scale-95 transition-all"
          >
            <span>다음 스테이지로</span>
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>
    </Dialog>
  );
};

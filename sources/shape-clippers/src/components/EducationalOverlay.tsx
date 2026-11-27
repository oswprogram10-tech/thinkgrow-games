import React, { useRef } from 'react';
import { AreaData, StageDefinition } from '../types/game';
import { formatAsFraction } from '../utils/geometry';
import { FILL_MIN, OVERFLOW_MAX } from '../utils/judge';
import { Grid, Compass, RotateCw, Lightbulb, Volume2, VolumeX, Sparkles, ArrowRight, RefreshCw, CheckCircle2, BookOpen } from 'lucide-react';
import { sounds } from '../utils/audio';
import { Dialog } from './Dialog';

interface EducationalOverlayProps {
  stage: StageDefinition;
  showGrid: boolean;
  setShowGrid: (val: boolean | ((prev: boolean) => boolean)) => void;
  showProtractor: boolean;
  setShowProtractor: (val: boolean | ((prev: boolean) => boolean)) => void;
  snapAngle: number;
  setSnapAngle: (val: number) => void;
  showHint: boolean;
  setShowHint: (val: boolean | ((prev: boolean) => boolean)) => void;
  area: AreaData;
  onNextStage: () => void;
  onRestartStage: () => void;
  isMuted: boolean;
  setIsMuted: (val: boolean) => void;
}

const pct = (v: number) => Math.round(v * 100);

/** One sentence telling the child what to do next. Same rules as the judge (utils/judge.ts). */
function adviceFor(stage: StageDefinition, area: AreaData): string {
  if (area.isSuccess || area.reason === 'ok') return '딱 맞아요!';
  if (area.kind === 'fraction' && stage.fractionGoal) {
    const g = stage.fractionGoal;
    if (area.reason === 'ratio') {
      const now = pct(area.nemoniRatio);
      return now > g.targetPercentage
        ? `네모니가 아직 커요. ${g.targetPercentage}%가 되도록 더 잘라 보세요.`
        : `네모니가 너무 작아요. 되돌리기(Ctrl+Z)나 복원으로 다시 해 보세요.`;
    }
    return '넓이는 맞아요! 이제 네모니를 저울 위로 올려 보세요.';
  }
  if (area.reason === 'fill') return area.fill < 0.3 ? '도형을 목표 틀 위로 옮겨 보세요.' : '틀이 덜 채워졌어요. 틀에 더 맞게 옮기거나 덜 잘라 보세요.';
  if (area.reason === 'overflow') return '틀 밖으로 넘친 부분을 더 잘라 보세요.';
  return '넓이는 거의 맞아요! 모서리와 기울어진 변을 틀 모양에 맞춰 보세요.';
}

export const EducationalOverlay: React.FC<EducationalOverlayProps> = ({
  stage,
  showGrid,
  setShowGrid,
  showProtractor,
  setShowProtractor,
  snapAngle,
  setSnapAngle,
  showHint,
  setShowHint,
  area,
  onNextStage,
  onRestartStage,
  isMuted,
  setIsMuted,
}) => {
  const nemoniFraction = formatAsFraction(area.nemoniRatio);
  const nextRef = useRef<HTMLButtonElement | null>(null);
  const isFraction = area.kind === 'fraction' && stage.fractionGoal;
  const goal = stage.fractionGoal;

  const toggle = (on: boolean) =>
    `p-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${on ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}`;

  return (
    <>
      <div className="w-full max-w-[60rem] bg-white rounded-2xl shadow-md border border-slate-200 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 select-none mb-2">
        {/* Stage title */}
        <div className="flex items-center gap-3 min-w-0 basis-full lg:basis-auto lg:flex-1">
          <span className="px-2.5 py-1 bg-indigo-100 text-indigo-800 rounded-lg font-black text-xs shrink-0">{stage.grade}</span>
          <div className="min-w-0">
            <h2 className="text-base font-black text-slate-800 leading-tight">{stage.title}</h2>
            <p className="text-sm text-slate-600 font-medium leading-snug">{stage.concept}</p>
          </div>
        </div>

        {/* Gauge: the same numbers the judge uses */}
        <div className="flex items-center gap-4 bg-slate-50 px-4 py-2 rounded-xl border border-slate-200 grow sm:grow-0">
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-sm bg-red-500 inline-block shadow-sm" aria-hidden="true" />
            <div className="text-left">
              <div className="text-xs font-bold text-slate-600">네모니 넓이</div>
              <div className="text-sm font-black text-slate-800 whitespace-nowrap">
                <span className="text-red-700 mr-1">{nemoniFraction.fractionText}</span>
                <span className="text-slate-600">({nemoniFraction.percentageText})</span>
              </div>
            </div>
          </div>
          <div className="w-px h-8 bg-slate-200" aria-hidden="true" />
          {isFraction && goal ? (
            <div className="flex flex-col gap-1 min-w-[150px]">
              <div className="flex justify-between gap-2 text-xs font-black text-slate-700">
                <span>목표 넓이</span>
                <span>
                  {goal.targetPercentage}% (±{Math.round(goal.tolerance * 100)}) · 저울 {area.onScale ? '위 ✔' : '밖'}
                </span>
              </div>
              <div className="relative w-full h-2.5 bg-slate-200 rounded-full overflow-hidden" aria-hidden="true">
                <div
                  className="absolute inset-y-0 bg-emerald-300"
                  style={{ left: `${(goal.targetPercentage - goal.tolerance * 100)}%`, width: `${goal.tolerance * 200}%` }}
                />
                <div className="absolute inset-y-0 w-1 bg-red-600 rounded" style={{ left: `calc(${Math.min(100, pct(area.nemoniRatio))}% - 2px)` }} />
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-1 min-w-[150px]">
              <div className="flex justify-between gap-2 text-xs font-black text-slate-700">
                <span>틀 채움</span>
                <span className={area.fill >= FILL_MIN ? 'text-emerald-700' : ''}>
                  {pct(area.fill)}% / {pct(FILL_MIN)}% 이상
                </span>
              </div>
              <div className="relative w-full h-2.5 bg-slate-200 rounded-full overflow-hidden" aria-hidden="true">
                <div className={`h-full rounded-full ${area.fill >= FILL_MIN ? 'bg-emerald-600' : 'bg-indigo-600'}`} style={{ width: `${pct(area.fill)}%` }} />
                <div className="absolute inset-y-0 w-0.5 bg-slate-700" style={{ left: `${pct(FILL_MIN)}%` }} />
              </div>
              <div className={`text-xs font-bold ${area.fill >= 0.3 && area.overflow >= OVERFLOW_MAX ? 'text-red-700' : 'text-slate-600'}`}>
                {/* Before the shape is on the frame, "overflow" is just its whole area: not useful to show. */}
                {area.fill >= 0.3 ? `넘침 ${pct(area.overflow)}% / ${pct(OVERFLOW_MAX)}% 미만` : `넘침은 ${pct(OVERFLOW_MAX)}% 미만이어야 해요`}
              </div>
            </div>
          )}
        </div>

        {/* Tools */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => {
              setShowGrid((p) => !p);
              sounds.playClickSound();
            }}
            aria-pressed={showGrid}
            className={toggle(showGrid)}
            title="모눈종이 눈금 보기"
          >
            <Grid className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">모눈종이</span>
            <span className="sr-only sm:hidden">모눈종이</span>
          </button>
          <button
            onClick={() => {
              setShowProtractor((p) => !p);
              sounds.playClickSound();
            }}
            aria-pressed={showProtractor}
            className={toggle(showProtractor)}
            title="각도기 가이드 표시"
          >
            <Compass className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">각도기</span>
            <span className="sr-only sm:hidden">각도기</span>
          </button>
          <button
            onClick={() => {
              const angles = [0, 15, 45, 90];
              setSnapAngle(angles[(angles.indexOf(snapAngle) + 1) % angles.length]);
              sounds.playClickSound();
            }}
            className="px-2.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-black flex items-center gap-1 whitespace-nowrap"
            title="회전 각도 단위 바꾸기 (자유 = 5°씩)"
            aria-label={`회전 단위: ${snapAngle === 0 ? '자유(5°씩)' : `${snapAngle}°씩`}. 눌러서 바꾸기`}
          >
            <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{snapAngle === 0 ? '자유 (5°)' : `${snapAngle}° 스냅`}</span>
          </button>
          <button
            onClick={() => {
              setShowHint((p) => !p);
              sounds.playClickSound();
            }}
            aria-pressed={showHint}
            className={`p-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${showHint ? 'bg-amber-400 text-slate-900 shadow-sm' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}`}
            title="단계별 힌트"
          >
            <Lightbulb className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">힌트</span>
            <span className="sr-only sm:hidden">힌트</span>
          </button>
          <button
            onClick={() => setIsMuted(sounds.toggleMute())}
            aria-pressed={isMuted}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs transition-all"
            title={isMuted ? '소리 켜기' : '소리 끄기'}
            aria-label="소리 끄기"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-700" aria-hidden="true" /> : <Volume2 className="w-4 h-4" aria-hidden="true" />}
          </button>
        </div>

        {/* What to do next (also read out by screen readers) */}
        <p className="basis-full text-sm font-bold text-indigo-900" aria-live="polite">
          {adviceFor(stage, area)}
        </p>
      </div>

      {showHint && (
        <div className="w-full max-w-[60rem] bg-amber-50 border-2 border-amber-300 rounded-xl p-3 mb-2 flex items-center gap-3 text-slate-800 text-sm font-bold animate-fadeIn">
          <Lightbulb className="w-5 h-5 text-amber-700 shrink-0" aria-hidden="true" />
          <div className="flex-1">
            <span className="text-amber-900 font-black mr-2">[수학 탐구 힌트]</span>
            {stage.hint}
          </div>
        </div>
      )}

      {area.isSuccess && (
        <Dialog titleId="clear-title" initialFocusRef={nextRef} className="bg-white rounded-3xl shadow-2xl border-4 border-emerald-400 max-w-md w-full p-6 text-center animate-bounceOnce">
          <div className="w-16 h-16 mx-auto mb-3 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center shadow-inner">
            <Sparkles className="w-9 h-9" aria-hidden="true" />
          </div>
          <span className="px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-black rounded-full inline-block mb-1">{stage.worldName}</span>
          <h3 id="clear-title" className="text-2xl font-black text-slate-900 mb-1">
            스테이지 클리어!
          </h3>
          <p className="text-sm font-bold text-emerald-700 mb-4 flex items-center justify-center gap-1">
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" /> 완벽하게 모양을 완성했어요!
          </p>
          <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 text-left mb-6">
            <div className="flex items-center gap-1.5 text-indigo-800 text-xs font-black mb-1">
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              <span>오늘 배운 수학 개념</span>
            </div>
            <h4 className="text-base font-black text-slate-800 mb-1">{stage.summaryCard.title}</h4>
            <p className="text-sm text-slate-700 font-medium mb-3 leading-relaxed">{stage.summaryCard.description}</p>
            <div className="bg-white/80 rounded-xl p-2.5 border border-indigo-100 text-sm font-bold text-indigo-900">
              💡 <span className="font-black">수학 원리:</span> {stage.summaryCard.mathFact}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onRestartStage}
              className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 font-black rounded-xl text-sm flex items-center justify-center gap-1.5 transition-all"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" /> 다시 하기
            </button>
            <button
              ref={nextRef}
              onClick={onNextStage}
              className="flex-[2] py-3 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-black rounded-xl text-sm shadow-lg shadow-emerald-700/30 flex items-center justify-center gap-1.5 transition-all active:scale-95"
            >
              다음 스테이지로 <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
};

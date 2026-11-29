// Pieces of the play panel (stage brief, shape meter, advice, tool buttons) and the clear window.
// GameCanvas places them next to the board; App owns their state.
import React, { useRef } from 'react';
import { AreaData, Point, StageDefinition } from '../types/game';
import { formatAsFraction } from '../utils/geometry';
import { FILL_MIN, OVERFLOW_MAX } from '../utils/judge';
import { Grid, Compass, RotateCw, Lightbulb, Volume2, VolumeX, Sparkles, ArrowRight, RefreshCw, BookOpen } from 'lucide-react';
import { sounds } from '../utils/audio';
import { Dialog } from './Dialog';

const pct = (v: number) => Math.round(v * 100);

/** Stage name, the one-sentence task and the idea behind it. */
export const StageBrief: React.FC<{ stage: StageDefinition }> = ({ stage }) => (
  <div className="flex flex-col gap-1">
    <p className="text-sm text-muted">
      {stage.worldName} · {stage.grade}
    </p>
    <h2 className="text-xl leading-snug text-ink">{stage.instruction}</h2>
    <p className="stage-concept text-sm leading-relaxed text-body">{stage.concept}</p>
  </div>
);

/** The target outline scaled into a small box, for the meter picture. */
function miniOutline(poly: Point[], w: number, h: number, pad = 4): string {
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const s = Math.min((w - pad * 2) / (Math.max(...xs) - minX || 1), (h - pad * 2) / (Math.max(...ys) - minY || 1));
  const ox = (w - (Math.max(...xs) - minX) * s) / 2;
  const oy = (h - (Math.max(...ys) - minY) * s) / 2;
  return poly.map(([x, y]) => `${(ox + (x - minX) * s).toFixed(1)},${(oy + (y - minY) * s).toFixed(1)}`).join(' ');
}

/** What the judge sees, as a picture and one line (numbers kept small for the teacher). */
export const ShapeMeter: React.FC<{ stage: StageDefinition; area: AreaData }> = ({ stage, area }) => {
  const nemoniFraction = formatAsFraction(area.nemoniRatio);
  if (area.kind === 'fraction' && stage.fractionGoal) {
    const g = stage.fractionGoal;
    const ok = area.reason !== 'ratio';
    return (
      <div className="play-meter rounded-2xl border border-rule bg-white p-3 flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-display text-lg text-ink">네모니 넓이 {nemoniFraction.fractionText}</span>
          <span className="text-sm text-muted whitespace-nowrap">목표 {g.targetNumerator}/{g.targetDenominator}</span>
        </div>
        <div className="relative h-3 rounded-full bg-oat overflow-hidden" aria-hidden="true">
          <div className="absolute inset-y-0 bg-go-soft" style={{ left: `${g.targetPercentage - g.tolerance * 100}%`, width: `${g.tolerance * 200}%` }} />
          <div className="absolute inset-y-0 w-1.5 rounded bg-[#e03131]" style={{ left: `calc(${Math.min(100, pct(area.nemoniRatio))}% - 3px)` }} />
        </div>
        <p className="text-sm text-body">
          넓이 {pct(area.nemoniRatio)}% · 목표 {g.targetPercentage}% (±{Math.round(g.tolerance * 100)}) · {ok && area.onScale ? '저울 위 ✔' : '저울 밖'}
        </p>
      </div>
    );
  }
  const t = stage.targetSilhouette;
  const pts = t ? miniOutline(t.polygon, 64, 48) : '';
  const headline = area.isSuccess || area.reason === 'ok'
    ? '딱 맞아요!'
    : area.reason === 'shape'
      ? '모양이 거의 맞아요'
      : area.reason === 'overflow'
        ? '틀 밖으로 넘쳤어요'
        : area.fill < 0.3
          ? '아직 틀 위에 없어요'
          : '틀이 덜 채워졌어요';
  return (
    <div className="play-meter rounded-2xl border border-rule bg-white p-3 flex items-center gap-3">
      <svg viewBox="0 0 64 48" className="w-16 h-12 shrink-0" aria-hidden="true">
        <defs>
          <clipPath id="meter-clip">
            <polygon points={pts} />
          </clipPath>
        </defs>
        <polygon points={pts} fill="#ffffff" />
        <rect x="0" y={48 - 48 * Math.min(1, area.fill)} width="64" height="48" fill="#FF6B6B" clipPath="url(#meter-clip)" />
        <polygon points={pts} fill="none" stroke="#374151" strokeWidth="2" strokeDasharray="5 4" strokeLinejoin="round" />
        {area.fill >= 0.3 && area.overflow >= OVERFLOW_MAX && <path d="M50 4l10 10M54 0l10 10" stroke="#c92a2a" strokeWidth="3" strokeLinecap="round" />}
      </svg>
      <div className="min-w-0">
        <p className="font-display text-lg text-ink leading-tight">{headline}</p>
        {/* Numbers for the teacher, kept small: the judge needs both (see utils/judge.ts). */}
        <p className="text-sm text-muted">
          채움 {pct(area.fill)}% · 넘침 {area.fill >= 0.3 ? `${pct(area.overflow)}%` : '-'}
          <span className="sr-only">
            {' '}
            (채움은 {pct(FILL_MIN)}% 이상, 넘침은 {pct(OVERFLOW_MAX)}% 미만이어야 해요)
          </span>
        </p>
      </div>
    </div>
  );
};

/** One sentence telling the child what to do next. Same rules as the judge (utils/judge.ts). */
export function adviceFor(stage: StageDefinition, area: AreaData): string {
  if (area.isSuccess || area.reason === 'ok') return '딱 맞아요!';
  if (area.kind === 'fraction' && stage.fractionGoal) {
    const g = stage.fractionGoal;
    if (area.reason === 'ratio') {
      return pct(area.nemoniRatio) > g.targetPercentage
        ? `네모니가 아직 커요. ${g.targetPercentage}%가 되도록 더 잘라 보세요.`
        : '네모니가 너무 작아요. 되돌리기(Ctrl+Z)나 처음 모양으로 다시 해 보세요.';
    }
    return '넓이는 맞아요! 이제 네모니를 저울 위로 올려 보세요.';
  }
  if (area.reason === 'fill') return area.fill < 0.3 ? '도형을 목표 틀 위로 옮겨 보세요.' : '틀이 덜 채워졌어요. 틀에 더 맞게 옮기거나 덜 잘라 보세요.';
  if (area.reason === 'overflow') return '틀 밖으로 넘친 부분을 더 잘라 보세요.';
  return '넓이는 거의 맞아요! 모서리와 기울어진 변을 틀 모양에 맞춰 보세요.';
}

/** Yellow advice card: what to do next, and the stage hint on request. */
export const AdviceCard: React.FC<{
  stage: StageDefinition;
  area: AreaData;
  showHint: boolean;
  setShowHint: (val: boolean | ((prev: boolean) => boolean)) => void;
}> = ({ stage, area, showHint, setShowHint }) => (
  <div className="play-advice rounded-2xl bg-advice text-advice-ink p-3 flex flex-col gap-2">
    {/* Read out by screen readers whenever it changes. */}
    <p className="font-display text-lg leading-snug" aria-live="polite">
      {adviceFor(stage, area)}
    </p>
    <p id="stage-hint" hidden={!showHint} className="text-[0.95rem] leading-relaxed bg-white/60 rounded-xl px-3 py-2">
      <Lightbulb className="inline w-4 h-4 mr-1 -mt-0.5" aria-hidden="true" />
      {stage.hint}
    </p>
    <button
      onClick={() => {
        setShowHint((p) => !p);
        sounds.playClickSound();
      }}
      aria-expanded={showHint}
      aria-controls="stage-hint"
      className="self-start h-10 px-4 rounded-full bg-black/10 hover:bg-black/15 font-display text-base flex items-center gap-1.5"
    >
      <Lightbulb className="w-4 h-4" aria-hidden="true" />
      {showHint ? '힌트 닫기' : '힌트 보기'}
    </button>
  </div>
);

/** Grid, protractor, rotation step and sound. */
export const ToolRow: React.FC<{
  showGrid: boolean;
  setShowGrid: (val: boolean | ((prev: boolean) => boolean)) => void;
  showProtractor: boolean;
  setShowProtractor: (val: boolean | ((prev: boolean) => boolean)) => void;
  snapAngle: number;
  setSnapAngle: (val: number) => void;
  isMuted: boolean;
  setIsMuted: (val: boolean) => void;
}> = ({ showGrid, setShowGrid, showProtractor, setShowProtractor, snapAngle, setSnapAngle, isMuted, setIsMuted }) => {
  const toggle = (on: boolean) =>
    `h-11 rounded-xl border flex items-center justify-center gap-1.5 text-sm transition-colors ${on ? 'bg-ink border-ink text-white' : 'bg-white border-rule text-ink hover:bg-oat'}`;
  return (
    <div className="play-tools grid grid-cols-[1fr_1fr_1.4fr_auto] gap-2">
      <button
        onClick={() => {
          setShowGrid((p) => !p);
          sounds.playClickSound();
        }}
        aria-pressed={showGrid}
        aria-label="모눈종이"
        title="모눈종이 (한 칸 = 40)"
        className={toggle(showGrid)}
      >
        <Grid className="w-5 h-5" aria-hidden="true" />
      </button>
      <button
        onClick={() => {
          setShowProtractor((p) => !p);
          sounds.playClickSound();
        }}
        aria-pressed={showProtractor}
        aria-label="각도기"
        title="각도기"
        className={toggle(showProtractor)}
      >
        <Compass className="w-5 h-5" aria-hidden="true" />
      </button>
      <button
        onClick={() => {
          const angles = [0, 15, 45, 90];
          setSnapAngle(angles[(angles.indexOf(snapAngle) + 1) % angles.length]);
          sounds.playClickSound();
        }}
        aria-label={`회전 단위: ${snapAngle === 0 ? '자유(5°씩)' : `${snapAngle}°씩`}. 눌러서 바꾸기`}
        title="회전 단위 바꾸기"
        className={`${toggle(false)} font-display text-base px-2 whitespace-nowrap`}
      >
        <RotateCw className="w-4 h-4" aria-hidden="true" />
        {snapAngle === 0 ? '자유 5°' : `${snapAngle}°씩`}
      </button>
      <button
        onClick={() => setIsMuted(sounds.toggleMute())}
        aria-pressed={isMuted}
        aria-label="소리 끄기"
        title={isMuted ? '소리 켜기' : '소리 끄기'}
        className={`${toggle(false)} w-11`}
      >
        {isMuted ? <VolumeX className="w-5 h-5 text-[#c92a2a]" aria-hidden="true" /> : <Volume2 className="w-5 h-5" aria-hidden="true" />}
      </button>
    </div>
  );
};

/** Stage clear: what was learned, then on to the next stage. */
export const ClearDialog: React.FC<{ stage: StageDefinition; onNextStage: () => void; onRestartStage: () => void }> = ({ stage, onNextStage, onRestartStage }) => {
  const nextRef = useRef<HTMLButtonElement | null>(null);
  return (
    <Dialog titleId="clear-title" initialFocusRef={nextRef} className="bg-white rounded-[28px] shadow-2xl max-w-md w-full p-6 text-center animate-bounceOnce">
      <div className="w-16 h-16 mx-auto mb-3 bg-go-soft text-go rounded-2xl flex items-center justify-center">
        <Sparkles className="w-9 h-9" aria-hidden="true" />
      </div>
      <p className="text-sm text-muted mb-1">{stage.worldName}</p>
      <h3 id="clear-title" className="text-3xl text-ink mb-4">
        스테이지 클리어!
      </h3>
      <div className="bg-oat rounded-2xl p-4 text-left mb-6">
        <div className="flex items-center gap-1.5 text-sm text-muted mb-1">
          <BookOpen className="w-4 h-4" aria-hidden="true" />
          <span>오늘 배운 수학</span>
        </div>
        <h4 className="text-lg text-ink mb-1">{stage.summaryCard.title}</h4>
        <p className="text-[0.95rem] text-body leading-relaxed mb-3">{stage.summaryCard.description}</p>
        <p className="bg-white rounded-xl p-3 text-[0.95rem] text-ink leading-relaxed">
          <span className="font-display">수학 원리 · </span>
          {stage.summaryCard.mathFact}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <button onClick={onRestartStage} className="flex-1 h-14 px-4 rounded-full border border-rule bg-white hover:bg-oat text-ink font-display text-lg flex items-center justify-center gap-1.5">
          <RefreshCw className="w-4 h-4" aria-hidden="true" /> 다시 하기
        </button>
        <button
          ref={nextRef}
          onClick={onNextStage}
          className="flex-[2] h-14 px-4 rounded-full bg-go hover:bg-[#13652f] text-white font-display text-lg flex items-center justify-center gap-1.5 active:scale-[.98]"
        >
          다음 스테이지로 <ArrowRight className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>
    </Dialog>
  );
};

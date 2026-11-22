import React, { useState, useEffect, useRef, useCallback } from 'react';
import { STAGES } from './data/stages';
import { AreaData, EMPTY_AREA_DATA, StageDefinition } from './types/game';
import { GameCanvas } from './components/GameCanvas';
import { AdviceCard, ClearDialog, ShapeMeter, StageBrief, ToolRow } from './components/EducationalOverlay';
import { SandboxSimulator } from './components/SandboxSimulator';
import { StageSelector } from './components/StageSelector';
import { Dialog } from './components/Dialog';
import { Scissors, Layers, BookOpen, HelpCircle, Gamepad2, LogOut } from 'lucide-react';
import { sounds } from './utils/audio';
import { setClipErrorHandler } from './utils/geometry';
import { EndNotice, EndState } from './components/EndNotice';
import { connect, progress, finish, onEnd, onPause, onResume, loadSaved, save, reportError, submitAfterEnd, shellState } from './thinkgrow';
import { computeResult, countCleared, allCleared } from './result';

// How long "result sent" stays on screen before the game leaves.
const EXIT_DELAY_MS = 1500;
// Longest wait for the shell before the game starts anyway (the connection carries on in the background).
const BOOT_WAIT_MS = 3000;
const SAVE_VERSION = 1;

/**
 * The stages of this run. A teacher can narrow them through the start config:
 *   { "stages": ["1-1", "1-2"] }  or  { "worlds": [1, 3] }  (both may be given; unknown values are ignored)
 * An empty or invalid choice means all stages.
 */
function pickStages(config: Record<string, unknown>): StageDefinition[] {
  let list = STAGES;
  if (Array.isArray(config.stages)) {
    const ids = new Set(config.stages.filter((x): x is string => typeof x === 'string'));
    list = list.filter((s) => ids.has(s.id));
  }
  if (Array.isArray(config.worlds)) {
    const worlds = new Set(config.worlds.filter((x): x is number => typeof x === 'number'));
    list = list.filter((s) => worlds.has(s.worldId));
  }
  return list.length > 0 ? list : STAGES;
}

/** Saved resume data: { v: 1, cleared: ["1-1", ...] }. Anything else is ignored. */
function readSaved(value: unknown): string[] {
  if (!value || typeof value !== 'object') return [];
  const v = value as { v?: unknown; cleared?: unknown };
  if (v.v !== SAVE_VERSION || !Array.isArray(v.cleared)) return [];
  const known = new Set(STAGES.map((s) => s.id));
  return v.cleared.filter((x): x is string => typeof x === 'string' && known.has(x));
}

export const App: React.FC = () => {
  // Navigation & mode
  const [activeTab, setActiveTab] = useState<'adventure' | 'sandbox'>('adventure');
  const [stages, setStages] = useState<StageDefinition[]>(STAGES);
  const [sandboxAllowed, setSandboxAllowed] = useState(true);
  const [stageId, setStageId] = useState<string>(STAGES[0].id);
  const [restartGeneration, setRestartGeneration] = useState(0);
  const [isSelectorOpen, setIsSelectorOpen] = useState<boolean>(false);
  const [isControlsModalOpen, setIsControlsModalOpen] = useState<boolean>(false);

  // Aux state
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [showProtractor, setShowProtractor] = useState<boolean>(false);
  const [snapAngle, setSnapAngle] = useState<number>(15);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [activeCharId, setActiveCharId] = useState<'nemoni' | 'semoni'>('nemoni');
  const [areaData, setAreaData] = useState<AreaData>(EMPTY_AREA_DATA);

  // ThinkGrow shell (null = no shell: Vite dev server, opened from a file). 'play' = student run.
  const [booting, setBooting] = useState(true);
  const [sdkMode, setSdkMode] = useState<string | null>(null);
  const isStudentRun = sdkMode === 'play';
  const [endState, setEndState] = useState<EndState | null>(null);
  const [paused, setPaused] = useState(false);
  const startedAtRef = useRef<number>(Date.now());
  const pausedAtRef = useRef<number | null>(null);
  const pausedTotalRef = useRef(0);
  const clearedRef = useRef<Set<string>>(new Set());
  const sendingRef = useRef<'idle' | 'sending' | 'sent'>('idle');
  const teacherEndedRef = useRef(false);
  // The automatic send happens only when the last stage is cleared during this run (not when a saved
  // game is reopened with everything already cleared), and not again after a failed send.
  const autoSendArmedRef = useRef(false);
  const stagesRef = useRef(stages);
  stagesRef.current = stages;

  // Completed stages: memory, plus the SDK save (permission "save") so a reload or the next lesson goes on.
  const [completedStages, setCompletedStages] = useState<Set<string>>(() => new Set());

  const currentStage: StageDefinition = stages.find((s) => s.id === stageId) ?? stages[0];
  const stageIds = stages.map((s) => s.id);

  const playedMs = useCallback(() => {
    const pausedNow = pausedAtRef.current !== null ? Date.now() - pausedAtRef.current : 0;
    return Date.now() - startedAtRef.current - pausedTotalRef.current - pausedNow;
  }, []);

  useEffect(() => {
    let alive = true;
    let late = false;
    const timer = window.setTimeout(() => {
      late = true;
      if (alive) setBooting(false);
    }, BOOT_WAIT_MS);
    connect().then(async (info) => {
      if (!alive) return;
      window.clearTimeout(timer);
      if (info) {
        const runStages = pickStages(info.config);
        stagesRef.current = runStages; // the end handler below may run before the next render
        setStages(runStages);
        // At most a few reports per run: the same clipping error can repeat on every move.
        let clipReports = 0;
        setClipErrorHandler((err) => {
          if (clipReports++ < 3) reportError(err, 'clip');
        });
        const handleEnd = () => {
          if (teacherEndedRef.current) return;
          teacherEndedRef.current = true;
          setPaused(false);
          setEndState('ended');
          if (sendingRef.current === 'idle') {
            const ids = stagesRef.current.map((s) => s.id);
            const r = computeResult(clearedRef.current, ids, playedMs());
            submitAfterEnd(r.score, r.maxScore, r.correct, r.total, r.durationMs);
          }
        };
        const handlePause = () => {
          if (pausedAtRef.current === null) pausedAtRef.current = Date.now();
          setPaused(true);
        };
        onEnd(handleEnd);
        onPause(handlePause);
        onResume(() => {
          if (pausedAtRef.current !== null) pausedTotalRef.current += Date.now() - pausedAtRef.current;
          pausedAtRef.current = null;
          setPaused(false);
        });
        // A pause or end that came before these handlers were added is not sent again: read it now.
        const early = shellState();
        if (early.ended) handleEnd();
        else if (early.paused) handlePause();
        if (info.config.sandbox === false) {
          setSandboxAllowed(false);
          setActiveTab('adventure');
        }
        const saved = readSaved(await loadSaved());
        if (!alive) return;
        if (saved.length > 0) {
          clearedRef.current = new Set([...clearedRef.current, ...saved]);
          setCompletedStages(new Set(clearedRef.current));
          const ids = runStages.map((s) => s.id);
          progress(countCleared(clearedRef.current, ids), ids.length, saved[saved.length - 1]);
        }
        setSdkMode(info.mode);
        if (!late) {
          // Not started yet: begin at the first stage still to do.
          const open = runStages.find((s) => !clearedRef.current.has(s.id));
          setStageId((open ?? runStages[0]).id);
          if (info.mode === 'play') setActiveTab('adventure');
        } else {
          setStageId((cur) => (runStages.some((s) => s.id === cur) ? cur : runStages[0].id));
        }
      }
      setBooting(false);
    });
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [playedMs]);

  // Send the result once, then leave. A failed send can be tried again.
  const sendResult = useCallback(async () => {
    if (teacherEndedRef.current || sendingRef.current !== 'idle') return;
    sendingRef.current = 'sending';
    setEndState('sending');
    const r = computeResult(clearedRef.current, stagesRef.current.map((s) => s.id), playedMs());
    const outcome = await finish(r.score, r.maxScore, r.correct, r.total, r.durationMs, {
      onSent: () => {
        sendingRef.current = 'sent';
        setEndState('sent');
      },
      exitDelayMs: EXIT_DELAY_MS,
    });
    if (outcome === 'failed') {
      sendingRef.current = 'idle';
      autoSendArmedRef.current = false;
      setEndState('failed');
    } else if (outcome === 'unavailable') {
      sendingRef.current = 'idle';
      setEndState(null);
    }
  }, [playedMs]);

  // Student run: every stage cleared -> send the result once the last clear window is closed.
  const everyStageCleared = allCleared(completedStages, stageIds);
  useEffect(() => {
    if (isStudentRun && autoSendArmedRef.current && everyStageCleared && !areaData.isSuccess && !endState) void sendResult();
  }, [isStudentRun, everyStageCleared, areaData.isSuccess, endState, sendResult]);

  // Each stage starts with nemoni in hand (fraction stages judge nemoni).
  useEffect(() => {
    setActiveCharId('nemoni');
  }, [stageId]);

  const handleStageComplete = useCallback((id: string) => {
    if (!clearedRef.current.has(id)) {
      // The ref is updated first, so a repeated call cannot report the same stage twice.
      clearedRef.current = new Set(clearedRef.current).add(id);
      autoSendArmedRef.current = true;
      const ids = stagesRef.current.map((s) => s.id);
      progress(countCleared(clearedRef.current, ids), ids.length, id);
      save({ v: SAVE_VERSION, cleared: [...clearedRef.current] });
    }
    setCompletedStages((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
  }, []);

  const goToStage = (id: string) => {
    if (id === currentStage.id) return; // the same stage: keep the board and its gauge as they are
    setAreaData(EMPTY_AREA_DATA);
    setStageId(id);
  };

  const handleNextStage = () => {
    sounds.playClickSound();
    // The clear window can be closed before the 1.2 s count-up; count the stage now.
    if (areaData.isSuccess) handleStageComplete(currentStage.id);
    const idx = stages.findIndex((s) => s.id === currentStage.id);
    if (idx >= 0 && idx < stages.length - 1) {
      goToStage(stages[idx + 1].id);
      return;
    }
    // Last stage in the list: go to a stage still to do, if any.
    const open = stages.find((s) => !clearedRef.current.has(s.id));
    if (open) {
      goToStage(open.id);
    } else {
      setAreaData(EMPTY_AREA_DATA);
      setRestartGeneration((v) => v + 1);
      setActiveCharId('nemoni');
      // Every stage is cleared. A student run hands in the result (also when the stages were cleared in an
      // earlier lesson); otherwise the stage list opens.
      if (isStudentRun) void sendResult();
      else setIsSelectorOpen(true);
    }
  };

  const handleRestartStage = () => {
    sounds.playClickSound();
    setRestartGeneration((value) => value + 1);
    setAreaData(EMPTY_AREA_DATA);
    setActiveCharId('nemoni');
  };

  // Waiting for the shell's hello (a few seconds at most; without a shell it is immediate).
  if (booting) {
    return <div className="w-screen h-screen flex items-center justify-center text-muted font-display text-lg">불러오는 중...</div>;
  }

  const shownNotice: EndState | null = endState ?? (paused ? 'paused' : null);
  const boardInput = !isSelectorOpen && !isControlsModalOpen && !areaData.isSuccess && !shownNotice && activeTab === 'adventure';
  const tabClass = (on: boolean) =>
    `h-10 px-3 sm:px-3.5 rounded-full font-display text-base whitespace-nowrap transition-colors flex items-center gap-1.5 ${on ? 'bg-white text-ink shadow-[0_1px_3px_rgba(0,0,0,0.12)]' : 'text-body hover:text-ink'}`;
  const worldStages = stages.filter((s) => s.worldId === currentStage.worldId);

  return (
    <div className="w-screen h-screen flex flex-col bg-oat text-ink overflow-hidden select-none">
      {/* While a notice (pause, sending, ended) covers the game, nothing behind it can be reached. */}
      <div className="contents" inert={!!shownNotice}>
      <header className="min-h-14 bg-white border-b border-rule px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 shrink-0 z-20">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-[#FF6B6B] border-2 border-[#C92A2A] rounded-[10px] flex items-center justify-center text-white" aria-hidden="true">
            <Scissors className="w-5 h-5" />
          </div>
          <h1 className="sr-only xl:not-sr-only text-xl text-ink whitespace-nowrap">싹둑! 도형 공작소</h1>
        </div>

        {activeTab === 'adventure' && (
          <button
            onClick={() => {
              setIsSelectorOpen(true);
              sounds.playClickSound();
            }}
            className="h-10 pl-3 pr-4 rounded-full border border-rule bg-white hover:bg-oat flex items-center gap-2.5 whitespace-nowrap"
            title="스테이지 고르기"
          >
            {/* Stages of the current world: cleared (green), current (black, wide), still to do (grey). */}
            <span className="flex items-center gap-1" aria-hidden="true">
              {worldStages.map((s) => (
                <i
                  key={s.id}
                  className={`block h-2.5 rounded-full ${s.id === currentStage.id ? 'w-6 bg-ink' : `w-2.5 ${completedStages.has(s.id) ? 'bg-go' : 'bg-rule'}`}`}
                />
              ))}
            </span>
            <span className="font-display text-base">
              스테이지: {currentStage.id} ({countCleared(completedStages, stageIds)}/{stages.length})
            </span>
          </button>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2">
          {sandboxAllowed && (
            <nav aria-label="모드" className="flex items-center bg-oat p-1 rounded-full gap-1">
              <button
                onClick={() => {
                  setActiveTab('adventure');
                  sounds.playClickSound();
                }}
                aria-pressed={activeTab === 'adventure'}
                className={tabClass(activeTab === 'adventure')}
              >
                <BookOpen className="hidden sm:block w-4 h-4" aria-hidden="true" />
                모험 모드
              </button>
              <button
                onClick={() => {
                  setActiveTab('sandbox');
                  sounds.playClickSound();
                }}
                aria-pressed={activeTab === 'sandbox'}
                className={tabClass(activeTab === 'sandbox')}
              >
                <Layers className="hidden sm:block w-4 h-4" aria-hidden="true" />
                자유 실험실
              </button>
            </nav>
          )}

          {isStudentRun && (
            <button
              onClick={() => {
                sounds.playClickSound();
                void sendResult();
              }}
              disabled={paused || (endState !== null && endState !== 'failed')}
              className="h-10 px-4 rounded-full border border-rule bg-white hover:bg-oat disabled:opacity-50 disabled:cursor-not-allowed text-ink font-display text-base whitespace-nowrap flex items-center gap-1.5"
              title="지금까지의 결과를 보내고 게임을 끝냅니다"
            >
              <LogOut className="hidden sm:block w-4 h-4" aria-hidden="true" />
              <span>게임 끝내기</span>
            </button>
          )}

          <button
            onClick={() => {
              setIsControlsModalOpen(true);
              sounds.playClickSound();
            }}
            className="h-10 w-10 rounded-full border border-rule bg-white hover:bg-oat text-ink flex items-center justify-center"
            title="조작법 및 키보드 단축키 안내"
            aria-label="조작법"
          >
            <HelpCircle className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      <main className="flex-1 min-h-0 overflow-y-auto">
        {/* Both tabs stay mounted so switching keeps the cuts made so far. */}
        <div className={`play-host w-full ${activeTab === 'adventure' ? 'block' : 'hidden'}`}>
          <GameCanvas
            key={`${currentStage.id}:${restartGeneration}`}
            stage={currentStage}
            showGrid={showGrid}
            showProtractor={showProtractor}
            snapAngle={snapAngle}
            onStageComplete={handleStageComplete}
            onAreaUpdate={setAreaData}
            activeCharId={activeCharId}
            setActiveCharId={setActiveCharId}
            inputEnabled={boardInput}
            brief={<StageBrief stage={currentStage} />}
            meter={<ShapeMeter stage={currentStage} area={areaData} />}
            advice={<AdviceCard stage={currentStage} area={areaData} showHint={showHint} setShowHint={setShowHint} />}
            tools={
              <ToolRow
                showGrid={showGrid}
                setShowGrid={setShowGrid}
                showProtractor={showProtractor}
                setShowProtractor={setShowProtractor}
                snapAngle={snapAngle}
                setSnapAngle={setSnapAngle}
                isMuted={isMuted}
                setIsMuted={setIsMuted}
              />
            }
          />
          {areaData.isSuccess && <ClearDialog stage={currentStage} onNextStage={handleNextStage} onRestartStage={handleRestartStage} />}
        </div>
        <div className={`w-full p-3 flex-col items-center ${activeTab === 'sandbox' ? 'flex' : 'hidden'}`}>
          <SandboxSimulator />
        </div>
      </main>

      <StageSelector
        stages={stages}
        currentStageId={currentStage.id}
        onSelectStage={(stg) => goToStage(stg.id)}
        completedStages={completedStages}
        isOpen={isSelectorOpen}
        onClose={() => setIsSelectorOpen(false)}
      />

      {isControlsModalOpen && (
        <Dialog titleId="controls-title" onClose={() => setIsControlsModalOpen(false)} className="bg-white rounded-3xl shadow-2xl border border-rule max-w-lg w-full p-6 animate-fadeIn max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <Gamepad2 className="w-6 h-6 text-ink" aria-hidden="true" />
              <h3 id="controls-title" className="text-lg font-black text-slate-800">
                〈싹둑! 도형 공작소〉 조작법
              </h3>
            </div>
            <button
              onClick={() => setIsControlsModalOpen(false)}
              aria-label="닫기"
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs"
            >
              ✕
            </button>
          </div>

          <div className="space-y-4 text-sm">
            <div className="bg-oat border border-rule rounded-2xl p-3.5">
              <div className="font-black text-ink mb-1">누가 잘릴까요?</div>
              <p className="text-slate-700 leading-relaxed">
                • <b>지금 조작 중인 캐릭터가 잘려요.</b> 다른 캐릭터와 겹친 부분만큼 싹둑 잘려 나가요. 자르기 버튼에 잘리는 캐릭터 이름이 나와요.
                <br />• 조작할 캐릭터는 <kbd className="bg-white px-1.5 py-0.5 rounded border border-rule font-bold">1</kbd> 네모니,{' '}
                <kbd className="bg-white px-1.5 py-0.5 rounded border border-rule font-bold">2</kbd> 세모니 키나 놀이판의 버튼, 또는 캐릭터를 직접 눌러 바꿔요.
                <br />• 조작하지 않는 캐릭터는 키보드로는 움직이지 않아요. 손가락이나 마우스로는 둘 다 끌 수 있어요.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <div className="font-black text-slate-900 mb-1">🎮 이동</div>
                <div>
                  <kbd className="bg-white px-1 rounded border">W</kbd>
                  <kbd className="bg-white px-1 rounded border">A</kbd>
                  <kbd className="bg-white px-1 rounded border">S</kbd>
                  <kbd className="bg-white px-1 rounded border">D</kbd> 또는 <kbd className="bg-white px-1 rounded border">방향키</kbd>, 끌기
                </div>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <div className="font-black text-slate-900 mb-1">🔄 회전</div>
                <div>
                  <kbd className="bg-white px-1 rounded border">Q</kbd> 왼쪽 / <kbd className="bg-white px-1 rounded border">E</kbd> 오른쪽 (회전 단위만큼)
                </div>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <div className="font-black text-slate-900 mb-1">✂️ 자르기</div>
                <div>
                  <kbd className="bg-white px-1.5 py-0.5 rounded border">스페이스바</kbd> 또는 <kbd className="bg-white px-1 rounded border">F</kbd>
                </div>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <div className="font-black text-slate-900 mb-1">↺ 되돌리기</div>
                <div>
                  <kbd className="bg-white px-1 rounded border">R</kbd> 처음 모양 / <kbd className="bg-white px-1 rounded border">Ctrl+Z</kbd> 한 번 취소
                </div>
              </div>
            </div>
            <p className="text-slate-600">
              <kbd className="bg-white px-1 rounded border">Tab</kbd> 키로 버튼 사이를 옮기고, 버튼 위에서는 <kbd className="bg-white px-1 rounded border">Enter</kbd>나 스페이스바로 눌러요. 창은{' '}
              <kbd className="bg-white px-1 rounded border">Esc</kbd>로 닫아요.
            </p>

            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3">
              <div className="font-black text-amber-900 mb-1">📐 수학 보조 도구</div>
              <p className="text-slate-700">
                • <b>모눈종이:</b> 한 칸은 40, 네모니 한 변은 3칸 반이에요. 칸 수를 세어 넓이를 어림해요.
                <br />• <b>각도기:</b> 조작 중인 캐릭터에 0°·30°·45°·60°·90°… 눈금과 지금 각도를 보여 줘요.
                <br />• <b>회전 단위:</b> 15°·45°·90° 스냅, 또는 자유(5°씩) 중에서 골라요.
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsControlsModalOpen(false)}
            className="mt-5 w-full py-2.5 bg-ink hover:bg-black text-white font-black rounded-xl text-sm transition-all"
          >
            확인하고 게임 시작하기
          </button>
        </Dialog>
      )}

      </div>
      <EndNotice state={shownNotice} onRetry={() => void sendResult()} onContinue={() => setEndState(null)} />
    </div>
  );
};

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { CHAPTERS_DATA } from './data/chapters';
import type { BrushProperty, BrushSize, ToolMode, InteractiveObject, Point } from './types/game';
import { CanvasRenderer } from './components/CanvasRenderer';
import { PaletteBar } from './components/PaletteBar';
import { HeaderBar } from './components/HeaderBar';
import { HintCard } from './components/HintCard';
import { ScienceJournalModal } from './components/ScienceJournalModal';
import { VictoryModal } from './components/VictoryModal';
import { GuideModal } from './components/GuideModal';
import { VirtualJoystick } from './components/VirtualJoystick';
import { soundEngine } from './utils/audio';
import { EndNotice } from './components/EndNotice';
import type { EndState } from './components/EndNotice';
import { connect, progress, finish, onEnd } from './thinkgrow';
import { computeResult, countCleared, allCleared } from './result';

// Every stage counts for the result (no stars: score = stages cleared, maxScore = all stages).
const STAGE_IDS = CHAPTERS_DATA.flatMap((chapter) => chapter.stages.map((stage) => stage.id));
// How long "result sent" stays on screen before the game leaves.
const EXIT_DELAY_MS = 1500;

export const App: React.FC = () => {
  const [currentChapterId, setCurrentChapterId] = useState<number>(1);
  const [currentStageNumber, setCurrentStageNumber] = useState<number>(1);
  const [solvedStages, setSolvedStages] = useState<Set<string>>(new Set());

  // ThinkGrow shell (null = no shell: Vite dev server, opened from a file). 'play' = student run.
  const [booting, setBooting] = useState(true);
  const [sdkMode, setSdkMode] = useState<string | null>(null);
  const isStudentRun = sdkMode === 'play';
  const [endState, setEndState] = useState<EndState | null>(null);
  const startedAtRef = useRef<number>(Date.now());
  const clearedRef = useRef<Set<string>>(new Set());
  const sendingRef = useRef<'idle' | 'sending' | 'sent'>('idle');
  const teacherEndedRef = useRef(false);

  // Current Chapter & Stage
  const currentChapter = useMemo(() => {
    return CHAPTERS_DATA.find((c) => c.id === currentChapterId) || CHAPTERS_DATA[0];
  }, [currentChapterId]);

  const currentStage = useMemo(() => {
    return currentChapter.stages.find((s) => s.stageNumber === currentStageNumber) || currentChapter.stages[0];
  }, [currentChapter, currentStageNumber]);

  // Painting Tools State
  const [activeBrush, setActiveBrush] = useState<BrushProperty>(currentStage.availableBrushes[0] || 'WATER');
  const [toolMode, setToolMode] = useState<ToolMode>('brush');
  const [brushSize, setBrushSize] = useState<BrushSize>('medium');
  const [canvasKey, setCanvasKey] = useState<number>(0);

  // Modals & Sound State
  const [isJournalOpen, setIsJournalOpen] = useState<boolean>(false);
  const [isVictoryOpen, setIsVictoryOpen] = useState<boolean>(false);
  const [isGuideOpen, setIsGuideOpen] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(soundEngine.isMuted);
  const [isBgmOn, setIsBgmOn] = useState<boolean>(false);

  // Virtual Joystick State for Touch
  const [joystickVector, setJoystickVector] = useState<Point>({ x: 0, y: 0 });
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(false);

  useEffect(() => {
    let alive = true;
    connect().then((info) => {
      if (!alive) return;
      if (info) {
        setSdkMode(info.mode);
        // Student run: the game already starts on stage 1-1, no teacher screens.
        onEnd(() => {
          teacherEndedRef.current = true;
          setEndState('ended');
        });
      }
      setBooting(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  // Send the result once, then leave. A failed send can be tried again.
  const sendResult = useCallback(async () => {
    if (teacherEndedRef.current || sendingRef.current !== 'idle') return;
    sendingRef.current = 'sending';
    setEndState('sending');
    const r = computeResult(clearedRef.current, STAGE_IDS, Date.now() - startedAtRef.current);
    const outcome = await finish(r.score, r.maxScore, r.correct, r.total, r.durationMs, {
      onSent: () => {
        sendingRef.current = 'sent';
        setEndState('sent');
      },
      exitDelayMs: EXIT_DELAY_MS,
    });
    if (outcome === 'failed') {
      sendingRef.current = 'idle';
      setEndState('failed');
    } else if (outcome === 'unavailable') {
      sendingRef.current = 'idle';
      setEndState(null);
    }
  }, []);

  // Detect touch screen capability
  useEffect(() => {
    const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    setIsTouchDevice(hasTouch);
  }, []);

  // Update active brush when stage changes to stage's default brush
  useEffect(() => {
    if (currentStage.availableBrushes.length > 0) {
      setActiveBrush(currentStage.availableBrushes[0]);
    }
  }, [currentStage]);

  // Handle stage switching
  const handleSelectStage = useCallback((chapterId: number, stageNumber: number) => {
    setCurrentChapterId(chapterId);
    setCurrentStageNumber(stageNumber);
    setCanvasKey((prev) => prev + 1);
  }, []);

  // Handle when an object is scientifically solved
  const handleObjectSolved = useCallback((_obj: InteractiveObject, _feedback: string) => {
    // Record solved state
  }, []);

  // Handle Stage Clear
  const handleStageClear = useCallback(() => {
    // The canvas calls this every frame while the player stands in the exit: report each stage once.
    // The ref is updated first, so a repeated call cannot report the same stage twice.
    if (!clearedRef.current.has(currentStage.id)) {
      clearedRef.current = new Set(clearedRef.current).add(currentStage.id);
      progress(countCleared(clearedRef.current, STAGE_IDS), STAGE_IDS.length, currentStage.id);
    }
    setSolvedStages((prev) => {
      const updated = new Set(prev);
      updated.add(currentStage.id);
      return updated;
    });
    setIsVictoryOpen(true);
  }, [currentStage.id]);

  // Advance to next stage or chapter
  const handleNextStage = useCallback(() => {
    setIsVictoryOpen(false);
    if (currentStageNumber < currentChapter.stages.length) {
      setCurrentStageNumber(currentStageNumber + 1);
      setCanvasKey((prev) => prev + 1);
    } else if (currentChapterId < CHAPTERS_DATA.length) {
      setCurrentChapterId(currentChapterId + 1);
      setCurrentStageNumber(1);
      setCanvasKey((prev) => prev + 1);
    } else if (isStudentRun) {
      // Student run: no restart loop after the last stage. The result is sent (effect below)
      // when every stage is cleared; otherwise the student stays on this stage.
    } else {
      // Loop or restart
      setCurrentChapterId(1);
      setCurrentStageNumber(1);
      setCanvasKey((prev) => prev + 1);
    }
  }, [currentStageNumber, currentChapter.stages.length, currentChapterId, isStudentRun]);

  // Every stage cleared: send the result once the last clear screen (and the journal) is closed.
  const everyStageCleared = allCleared(solvedStages, STAGE_IDS);
  useEffect(() => {
    if (sdkMode && everyStageCleared && !isVictoryOpen && !isJournalOpen) void sendResult();
  }, [sdkMode, everyStageCleared, isVictoryOpen, isJournalOpen, sendResult]);

  // Reset Canvas Drawings
  const handleResetCanvas = useCallback(() => {
    setCanvasKey((prev) => prev + 1);
  }, []);

  // Sound toggles
  const handleToggleMute = useCallback(() => {
    const muted = soundEngine.toggleMute();
    setIsMuted(muted);
  }, []);

  const handleToggleBgm = useCallback(() => {
    const playing = soundEngine.toggleBGM();
    setIsBgmOn(playing);
  }, []);

  // Waiting for the shell's hello (a moment at most; without a shell it is immediate).
  if (booting) {
    return (
      <div className="w-screen h-screen flex items-center justify-center bg-slate-900 text-slate-400 font-bold">불러오는 중...</div>
    );
  }

  const isLastStage = currentChapterId === CHAPTERS_DATA.length && currentStageNumber === currentChapter.stages.length;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-900 flex flex-col items-center justify-between p-2 md:p-3 select-none">
      {/* 1. Header Bar */}
      <HeaderBar
        chapters={CHAPTERS_DATA}
        currentChapter={currentChapter}
        currentStage={currentStage}
        onSelectStage={handleSelectStage}
        onOpenJournal={() => setIsJournalOpen(true)}
        onOpenGuide={() => setIsGuideOpen(true)}
        solvedStagesCount={solvedStages.size}
        onFinishGame={isStudentRun ? () => void sendResult() : undefined}
        finishDisabled={endState !== null && endState !== 'failed'}
      />

      {/* 2. Educational Hint Card */}
      <HintCard
        hint={currentStage.hint}
        curriculum={currentStage.curriculum}
        stageTitle={currentStage.title}
      />

      {/* 3. Main Dual-Layer Canvas Viewport */}
      <div className="relative flex-1 w-full flex items-center justify-center max-h-[600px]">
        <CanvasRenderer
          key={`${currentStage.id}-${canvasKey}`}
          stage={currentStage}
          activeBrush={activeBrush}
          toolMode={toolMode}
          brushSize={brushSize}
          onObjectSolved={handleObjectSolved}
          onStageClear={handleStageClear}
          joystickVector={joystickVector}
        />

        {/* On-screen Virtual Joystick (Available on Touch Devices / Smartboards) */}
        {isTouchDevice && (
          <div className="absolute bottom-4 left-4 z-40">
            <VirtualJoystick onMove={setJoystickVector} />
          </div>
        )}
      </div>

      {/* 4. Bottom Science Palette Bar */}
      <PaletteBar
        availableBrushes={currentStage.availableBrushes}
        activeBrush={activeBrush}
        onSelectBrush={setActiveBrush}
        toolMode={toolMode}
        onSetToolMode={setToolMode}
        brushSize={brushSize}
        onSetBrushSize={setBrushSize}
        onResetCanvas={handleResetCanvas}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        isBgmOn={isBgmOn}
        onToggleBgm={handleToggleBgm}
      />

      {/* 5. Modals */}
      <ScienceJournalModal
        isOpen={isJournalOpen}
        onClose={() => setIsJournalOpen(false)}
        chapters={CHAPTERS_DATA}
        solvedStages={solvedStages}
      />

      <VictoryModal
        isOpen={isVictoryOpen}
        stage={currentStage}
        onNextStage={handleNextStage}
        onOpenJournal={() => {
          setIsVictoryOpen(false);
          setIsJournalOpen(true);
        }}
        isLastStage={isLastStage}
      />

      <GuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
      />

      <EndNotice state={endState} onRetry={() => void sendResult()} />
    </div>
  );
};

export default App;

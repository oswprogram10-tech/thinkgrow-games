import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { CHAPTERS_DATA } from './data/chapters';
import type { BrushProperty, BrushSize, ToolMode, Point } from './types/game';
import { CanvasRenderer } from './components/CanvasRenderer';
import { PaletteBar } from './components/PaletteBar';
import { HeaderBar } from './components/HeaderBar';
import { HintCard } from './components/HintCard';
import { ScienceJournalModal } from './components/ScienceJournalModal';
import { VictoryModal } from './components/VictoryModal';
import { GuideModal } from './components/GuideModal';
import { TeacherGuideModal } from './components/TeacherGuideModal';
import { VirtualJoystick } from './components/VirtualJoystick';
import { soundEngine } from './utils/audio';
import { EndNotice } from './components/EndNotice';
import type { EndState } from './components/EndNotice';
import { connect, progress, finish, onEnd, onPauseResume, saveProgress, loadProgress } from './thinkgrow';
import type { StartInfo } from './thinkgrow';
import { ConnectNotice } from './components/ConnectNotice';
import type { ConnectState } from './components/ConnectNotice';
import { computeResult, countCleared, allCleared } from './result';
import { chaptersFromConfig, clearedFromSaved, elapsedFromSaved, progressToSave } from './logic/session.ts';

const ALL_CHAPTER_IDS = CHAPTERS_DATA.map((c) => c.id);
// Every stage of the chapters in play counts for the result (no stars: score = stages cleared).
const stageIdsOf = (chapterIds: number[]) =>
  CHAPTERS_DATA.filter((c) => chapterIds.includes(c.id)).flatMap((chapter) => chapter.stages.map((stage) => stage.id));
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
  // Teacher view: the shell's teacher preview, or the game opened on its own (no shell at all).
  const [noShell, setNoShell] = useState(false);
  const isTeacherView = sdkMode === 'preview' || noShell;
  const [endState, setEndState] = useState<EndState | null>(null);
  const startedAtRef = useRef<number>(0); // set when the game starts (connect effect)
  const clearedRef = useRef<Set<string>>(new Set());
  const sendingRef = useRef<'idle' | 'sending' | 'sent'>('idle');
  const teacherEndedRef = useRef(false);
  // Teacher pause: the game stands still and the paused time is left out of durationMs.
  const [paused, setPaused] = useState(false);
  const pausedAtRef = useRef<number | null>(null);
  const pausedTotalRef = useRef(0);
  const bgmBeforePauseRef = useRef(false);
  // The journal was opened from the clear window: closing it brings the clear window back.
  const journalFromVictoryRef = useRef(false);
  // Chapters in play: all of them, or the teacher's choice from the start info (M9).
  const [chapterIds, setChapterIds] = useState<number[]>(ALL_CHAPTER_IDS);
  const chapters = useMemo(() => CHAPTERS_DATA.filter((c) => chapterIds.includes(c.id)), [chapterIds]);
  const stageIds = useMemo(() => stageIdsOf(chapterIds), [chapterIds]);
  const stageIdsRef = useRef<string[]>(stageIdsOf(ALL_CHAPTER_IDS));

  // Current Chapter & Stage
  const currentChapter = useMemo(() => {
    return chapters.find((c) => c.id === currentChapterId) || chapters[0];
  }, [chapters, currentChapterId]);

  const currentStage = useMemo(() => {
    return currentChapter.stages.find((s) => s.stageNumber === currentStageNumber) || currentChapter.stages[0];
  }, [currentChapter, currentStageNumber]);

  // Painting Tools State
  // The brush picked in this room; a new room starts with its own first brush.
  const [brushChoice, setBrushChoice] = useState<{ stageId: string; brush: BrushProperty } | null>(null);
  const activeBrush: BrushProperty =
    brushChoice?.stageId === currentStage.id ? brushChoice.brush : currentStage.availableBrushes[0] || 'WATER';
  const setActiveBrush = useCallback((brush: BrushProperty) => setBrushChoice({ stageId: currentStage.id, brush }), [currentStage.id]);
  const [toolMode, setToolMode] = useState<ToolMode>('brush');
  const [brushSize, setBrushSize] = useState<BrushSize>('medium');
  const [canvasKey, setCanvasKey] = useState<number>(0);

  // Modals & Sound State
  const [isJournalOpen, setIsJournalOpen] = useState<boolean>(false);
  const [isVictoryOpen, setIsVictoryOpen] = useState<boolean>(false);
  const [isGuideOpen, setIsGuideOpen] = useState<boolean>(false);
  const [isTeacherGuideOpen, setIsTeacherGuideOpen] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(soundEngine.isMuted);
  const [isBgmOn, setIsBgmOn] = useState<boolean>(false);

  // Virtual Joystick State for Touch
  // The joystick writes to a ref: moving it does not re-render the app (L9).
  const joystickRef = useRef<Point>({ x: 0, y: 0 });
  // Shown on phones and tablets (coarse pointer) or after the first real touch - not on every
  // laptop that merely has a touch screen (L4).
  const [showJoystick, setShowJoystick] = useState<boolean>(
    () => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches,
  );

  // In a shell that did not answer (M14): ask, retry, or practise with a reminder on screen.
  const [connectState, setConnectState] = useState<ConnectState | null>(null);
  const currentStageIdRef = useRef<string>('');

  // Use the shell's start info: teacher pause/end, the teacher's chapters, progress saved earlier in this run.
  // `initial`: at start-up (jump to the next room to play). Otherwise a late connection after a retry:
  // rooms cleared meanwhile still count and the student stays in the current room when it is in range.
  const applyConnection = useCallback(async (info: StartInfo, initial: boolean, isAlive: () => boolean) => {
    if (!isAlive()) return;
    setSdkMode(info.mode);
    onEnd(() => {
      teacherEndedRef.current = true;
      soundEngine.stopBGM();
      setIsBgmOn(false);
      setEndState('ended');
    });
    onPauseResume(
      () => {
        if (pausedAtRef.current !== null) return;
        pausedAtRef.current = Date.now();
        bgmBeforePauseRef.current = soundEngine.isBgmOn();
        soundEngine.stopBGM();
        setIsBgmOn(false);
        setPaused(true);
      },
      () => {
        if (pausedAtRef.current === null) return;
        pausedTotalRef.current += Date.now() - pausedAtRef.current;
        pausedAtRef.current = null;
        if (bgmBeforePauseRef.current && !teacherEndedRef.current) {
          soundEngine.startBGM();
          setIsBgmOn(true);
        }
        setPaused(false);
      },
    );
    const ids = chaptersFromConfig(info.config, ALL_CHAPTER_IDS);
    const idsInPlay = stageIdsOf(ids);
    stageIdsRef.current = idsInPlay;
    setChapterIds(ids);
    const saved = await loadProgress();
    if (!isAlive()) return;
    const cleared = new Set([
      ...clearedFromSaved(saved, idsInPlay),
      ...[...clearedRef.current].filter((id) => idsInPlay.includes(id)),
    ]);
    if (initial) startedAtRef.current = Date.now() - elapsedFromSaved(saved);
    clearedRef.current = cleared;
    setSolvedStages(new Set(cleared));
    if (!initial && cleared.size > 0) {
      const pausedMs = pausedTotalRef.current + (pausedAtRef.current !== null ? Date.now() - pausedAtRef.current : 0);
      saveProgress(progressToSave(cleared, Date.now() - startedAtRef.current - pausedMs));
    }
    if (initial || !idsInPlay.includes(currentStageIdRef.current)) {
      const stages = CHAPTERS_DATA.flatMap((c) => c.stages).filter((st) => idsInPlay.includes(st.id));
      const next = stages.find((st) => !cleared.has(st.id)) ?? stages[0];
      if (next) {
        setCurrentChapterId(next.chapterId);
        setCurrentStageNumber(next.stageNumber);
        setCanvasKey((k) => k + 1);
      }
    }
  }, []);

  useEffect(() => {
    let alive = true;
    startedAtRef.current = Date.now();
    connect().then(async (r) => {
      if (!alive) return;
      if (r.kind === 'ok') await applyConnection(r.info, true, () => alive);
      else if (r.kind === 'failed') setConnectState('failed');
      else setNoShell(true);
      if (alive) setBooting(false);
    });
    return () => {
      alive = false;
    };
  }, [applyConnection]);

  const retryConnect = useCallback(async () => {
    setConnectState('retrying');
    const r = await connect();
    if (r.kind === 'ok') {
      await applyConnection(r.info, false, () => true);
      setConnectState(null);
    } else {
      setConnectState('failed');
    }
  }, [applyConnection]);

  // Send the result once, then leave. A failed send can be tried again.
  const sendResult = useCallback(async () => {
    if (teacherEndedRef.current || sendingRef.current !== 'idle') return;
    sendingRef.current = 'sending';
    setEndState('sending');
    const pausedMs = pausedTotalRef.current + (pausedAtRef.current !== null ? Date.now() - pausedAtRef.current : 0);
    const r = computeResult(clearedRef.current, stageIdsRef.current, Date.now() - startedAtRef.current - pausedMs);
    const outcome = await finish(r.score, r.maxScore, r.correct, r.total, r.durationMs, {
      onSent: () => {
        sendingRef.current = 'sent';
        if (!teacherEndedRef.current) setEndState('sent');
      },
      exitDelayMs: EXIT_DELAY_MS,
    });
    // The teacher ended the run while the result was on its way (L13): the end notice stays,
    // whatever the shell answered (a "다시 보내기" button would do nothing any more).
    if (teacherEndedRef.current) {
      setEndState('ended');
      return;
    }
    if (outcome === 'failed') {
      sendingRef.current = 'idle';
      setEndState('failed');
    } else if (outcome === 'unavailable') {
      sendingRef.current = 'idle';
      setEndState(null);
    }
  }, []);

  useEffect(() => {
    if (showJoystick) return;
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === 'touch') setShowJoystick(true);
    };
    window.addEventListener('pointerdown', onPointer);
    return () => window.removeEventListener('pointerdown', onPointer);
  }, [showJoystick]);

  useEffect(() => {
    currentStageIdRef.current = currentStage.id;
  }, [currentStage.id]);


  // Handle stage switching
  const handleSelectStage = useCallback((chapterId: number, stageNumber: number) => {
    setCurrentChapterId(chapterId);
    setCurrentStageNumber(stageNumber);
    setCanvasKey((prev) => prev + 1);
  }, []);

  // Handle Stage Clear
  const handleStageClear = useCallback(() => {
    // The canvas calls this when the player steps into the exit. Report each stage once.
    if (teacherEndedRef.current) return;
    if (!clearedRef.current.has(currentStage.id)) {
      clearedRef.current = new Set(clearedRef.current).add(currentStage.id);
      const ids = stageIdsRef.current;
      progress(countCleared(clearedRef.current, ids), ids.length, currentStage.id);
      const pausedMs = pausedTotalRef.current + (pausedAtRef.current !== null ? Date.now() - pausedAtRef.current : 0);
      saveProgress(progressToSave(clearedRef.current, Date.now() - startedAtRef.current - pausedMs));
    }
    setSolvedStages((prev) => (prev.has(currentStage.id) ? prev : new Set(prev).add(currentStage.id)));
    setIsVictoryOpen(true);
  }, [currentStage.id]);

  // Advance to next stage or chapter
  const handleNextStage = useCallback(() => {
    setIsVictoryOpen(false);
    const chapterIndex = chapters.findIndex((c) => c.id === currentChapter.id);
    if (currentStageNumber < currentChapter.stages.length) {
      setCurrentStageNumber(currentStageNumber + 1);
      setCanvasKey((prev) => prev + 1);
    } else if (chapterIndex >= 0 && chapterIndex < chapters.length - 1) {
      setCurrentChapterId(chapters[chapterIndex + 1].id);
      setCurrentStageNumber(1);
      setCanvasKey((prev) => prev + 1);
    } else if (isStudentRun) {
      // Student run: no restart loop after the last stage. The result is sent (effect below)
      // when every stage is cleared; otherwise the student stays on this stage.
    } else {
      // Loop or restart
      setCurrentChapterId(chapters[0].id);
      setCurrentStageNumber(1);
      setCanvasKey((prev) => prev + 1);
    }
  }, [chapters, currentChapter, currentStageNumber, isStudentRun]);

  // Every stage cleared: send the result once the last clear screen (and the journal) is closed.
  const everyStageCleared = allCleared(solvedStages, stageIds);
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
      <div className="w-screen h-screen flex items-center justify-center bg-white text-support font-bold">불러오는 중...</div>
    );
  }

  const isLastStage = currentChapter.id === chapters[chapters.length - 1].id && currentStage.stageNumber === currentChapter.stages.length;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-white flex flex-col items-center gap-2 p-2 md:p-3 select-none">
      {/* 1. Header Bar */}
      <HeaderBar
        chapters={chapters}
        currentChapter={currentChapter}
        currentStage={currentStage}
        onSelectStage={handleSelectStage}
        onOpenJournal={() => setIsJournalOpen(true)}
        onOpenGuide={() => setIsGuideOpen(true)}
        solvedStagesCount={countCleared(solvedStages, stageIds)}
        onFinishGame={isStudentRun ? () => void sendResult() : undefined}
        finishDisabled={endState !== null && endState !== 'failed'}
        onOpenTeacherGuide={isTeacherView ? () => setIsTeacherGuideOpen(true) : undefined}
      />

      {/* 2. Educational Hint Card */}
      <HintCard
        hint={currentStage.hint}
        curriculum={currentStage.curriculum}
        stageTitle={currentStage.title}
        goal={currentStage.clearConditionDescription}
        story={currentStage.introStory}
      />

      {/* 3. Canvas + palette. The canvas keeps 4:3 and fills the space that is left (H2).
          On short landscape screens the palette sits to the right of the canvas. */}
      <div className="flex-1 min-h-0 w-full max-w-[64rem] flex flex-col short:flex-row gap-2">
      <div className="canvas-area relative flex-1 min-h-0 min-w-0 flex items-center justify-center">
        <CanvasRenderer
          key={`${currentStage.id}-${canvasKey}`}
          stage={currentStage}
          activeBrush={activeBrush}
          toolMode={toolMode}
          brushSize={brushSize}
          onStageClear={handleStageClear}
          joystickRef={joystickRef}
          frozen={paused || endState === 'ended' || isGuideOpen || isTeacherGuideOpen || isJournalOpen || isVictoryOpen || connectState === 'failed' || connectState === 'retrying'}
        />

        {/* On-screen Virtual Joystick (Available on Touch Devices / Smartboards) */}
        {showJoystick && (
          <div className="absolute bottom-4 left-4 z-40">
            <VirtualJoystick
              onMove={(v) => {
                joystickRef.current = v;
              }}
            />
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
      </div>

      {/* 5. Modals */}
      <ScienceJournalModal
        isOpen={isJournalOpen}
        onClose={() => {
          setIsJournalOpen(false);
          if (journalFromVictoryRef.current) {
            journalFromVictoryRef.current = false;
            setIsVictoryOpen(true);
          }
        }}
        chapters={chapters}
        solvedStages={solvedStages}
      />

      <VictoryModal
        isOpen={isVictoryOpen}
        stage={currentStage}
        onNextStage={handleNextStage}
        onOpenJournal={() => {
          journalFromVictoryRef.current = true;
          setIsVictoryOpen(false);
          setIsJournalOpen(true);
        }}
        isLastStage={isLastStage}
        lastStageLabel={isStudentRun ? (everyStageCleared ? '결과 보내고 마치기' : '닫기') : undefined}
        clearedCount={countCleared(solvedStages, stageIds)}
        totalCount={stageIds.length}
      />

      <GuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
      />

      {isTeacherView && (
        <TeacherGuideModal
          isOpen={isTeacherGuideOpen}
          onClose={() => setIsTeacherGuideOpen(false)}
          chapters={chapters}
          currentChapter={currentChapter}
          currentStage={currentStage}
          onSelectStage={handleSelectStage}
        />
      )}

      <EndNotice state={endState ?? (paused ? 'paused' : null)} onRetry={() => void sendResult()} />

      <ConnectNotice state={connectState} onRetry={() => void retryConnect()} onPractice={() => setConnectState('offline')} />
    </div>
  );
};

export default App;

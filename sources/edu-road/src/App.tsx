import { useState, useEffect, useCallback, useRef } from 'react';
import { STAGES } from './data/stages';
import { useGameSimulation } from './hooks/useGameSimulation';
import { GameCanvas } from './components/GameCanvas';
import { HUD } from './components/HUD';
import { WeeklyUpgradeModal } from './components/WeeklyUpgradeModal';
import { LearningReportModal } from './components/LearningReportModal';
import { OutcomeBanner } from './components/OutcomeBanner';
import { StageSelectModal } from './components/StageSelectModal';
import { TeacherGuideModal } from './components/TeacherGuideModal';
import { HelpModal } from './components/HelpModal';
import { FirstGuideModal } from './components/FirstGuideModal';
import type { StageData, StageResultStats } from './types/game';
import { sounds } from './utils/audio';
import { EndNotice } from './components/EndNotice';
import { RotateHint } from './components/RotateHint';
import { ConfirmDialog } from './components/ConfirmDialog';
import type { EndState } from './components/EndNotice';
import { connect, progress, finish, onEnd, onPauseChange } from './thinkgrow';
import { computeResult, countCleared, allCleared } from './result';
import { pickStages } from './assignment';
import { useAnnouncer } from './hooks/useAnnouncer';
import { objectParticle } from './utils/a11y';

// Stages that can count for the result (stage_number 0 is the free sandbox stage). No stars:
// score = stages cleared, maxScore = number of counted stages. The teacher may narrow the
// counted stages with the start info config (see assignment.js); the sandbox never counts.
const STAGE_IDS = STAGES.filter((stage) => stage.stage_number > 0).map((stage) => stage.stage_id);
// How long "result sent" stays on screen before the game leaves.
const EXIT_DELAY_MS = 1500;

type PendingConfirm = { kind: 'restart' } | { kind: 'finish' } | { kind: 'stage'; stage: StageData };
// Keys that press a focused control (or belong to an open dialog): the global shortcuts leave them alone.
function isInteractiveTarget(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest('button, a, input, select, textarea, [role="dialog"]') !== null;
}
const BUILT_TILES = new Set(['road', 'bus_lane', 'bridge', 'tunnel', 'roundabout']);

export function App() {
  const [currentStageIndex, setCurrentStageIndex] = useState<number>(0);
  const [isStageSelectOpen, setIsStageSelectOpen] = useState<boolean>(false);
  const [isTeacherGuideOpen, setIsTeacherGuideOpen] = useState<boolean>(false);
  const [isHelpOpen, setIsHelpOpen] = useState<boolean>(false);
  // The first-run guide opens once per page load, as soon as the game is shown.
  const [isGuideOpen, setIsGuideOpen] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(sounds.isMuted);
  const [confirm, setConfirm] = useState<PendingConfirm | null>(null);
  // The stage list was opened from the report's "목록으로": closing it without a choice reopens the report.
  const listFromReportRef = useRef(false);
  // The result the full report was opened for; otherwise the outcome banner shows first.
  const [detailFor, setDetailFor] = useState<StageResultStats | null>(null);

  // ThinkGrow shell (null = no shell: Vite dev server, opened from a file). 'play' = student run.
  const [booting, setBooting] = useState(true);
  const [sdkMode, setSdkMode] = useState<string | null>(null);
  const isStudentRun = sdkMode === 'play';
  const [endState, setEndState] = useState<EndState | null>(null);
  const [teacherPaused, setTeacherPaused] = useState(false);
  // Stages this run counts (all four unless the teacher assigned some).
  const [countedIds, setCountedIds] = useState<string[]>(STAGE_IDS);
  const countedRef = useRef<string[]>(STAGE_IDS);
  const [assigned, setAssigned] = useState(false);
  // In a student run, stages outside the teacher's choice are locked (the sandbox stays open).
  const lockedIds = isStudentRun && assigned ? STAGE_IDS.filter((id) => !countedIds.includes(id)) : [];
  // Counted stages the student may move on to with "다음 스테이지로".
  const playableIds = lockedIds.length > 0 ? countedIds : STAGE_IDS;
  // The first assigned stage, loaded once the start info has arrived.
  const startStageRef = useRef<StageData | null>(null);

  // Time stands still while the teacher pauses or ends the run, a result is on its way,
  // a help / stage list / guide / first-run guide window covers the board, or a confirm dialog is open.
  const holdTime = booting || teacherPaused || endState !== null || isStageSelectOpen || isTeacherGuideOpen || isHelpOpen || isGuideOpen || confirm !== null;
  const simulation = useGameSimulation(STAGES[currentStageIndex], holdTime);
  const { message: liveMessage, announce } = useAnnouncer();
  const [clearedIds, setClearedIds] = useState<string[]>([]);
  // Set when the game mounts (kept out of render so render stays pure).
  const startedAtRef = useRef<number | null>(null);
  const clearedRef = useRef<Set<string>>(new Set());
  const sendingRef = useRef<'idle' | 'sending' | 'sent'>('idle');
  const teacherEndedRef = useRef(false);

  useEffect(() => {
    startedAtRef.current = Date.now();
    let alive = true;
    connect().then((info) => {
      if (!alive) return;
      if (info) {
        setSdkMode(info.mode);
        const pick = pickStages(info.config, STAGE_IDS);
        countedRef.current = pick.ids;
        setCountedIds(pick.ids);
        setAssigned(pick.assigned);
        if (pick.assigned) {
          // Start on the first assigned stage.
          const idx = STAGES.findIndex((s) => s.stage_id === pick.ids[0]);
          setCurrentStageIndex(idx);
          startStageRef.current = STAGES[idx];
        }
        // Student run: the game already starts on the first stage (index 0), no teacher screens.
        onPauseChange(setTeacherPaused);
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
    const r = computeResult(clearedRef.current, countedRef.current, Date.now() - (startedAtRef.current ?? Date.now()));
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

  // A stage is cleared the first time its report says success.
  const result = simulation.stageResult;
  useEffect(() => {
    if (!result?.isSuccess || !countedRef.current.includes(result.stageId)) return;
    if (clearedRef.current.has(result.stageId)) return;
    // The ref is updated first, so a repeated effect run cannot report the same stage twice.
    clearedRef.current = new Set(clearedRef.current).add(result.stageId);
    setClearedIds(Array.from(clearedRef.current));
    progress(countCleared(clearedRef.current, countedRef.current), countedRef.current.length, result.stageId);
  }, [result]);

  // Every stage cleared: send the result once the last report modal is closed.
  const everyStageCleared = allCleared(clearedIds, countedIds);
  useEffect(() => {
    if (sdkMode && everyStageCleared && !simulation.reportModalOpen) void sendResult();
  }, [sdkMode, everyStageCleared, simulation.reportModalOpen, sendResult]);

  const loadSelectedStage = useCallback((selectedStage: StageData) => {
    const idx = STAGES.findIndex(s => s.stage_id === selectedStage.stage_id);
    if (idx !== -1) {
      setCurrentStageIndex(idx);
    }
    listFromReportRef.current = false;
    setIsStageSelectOpen(false);
    simulation.loadStage(selectedStage);
  }, [simulation]);

  // Choosing a stage card: ask first when the current board has any road built.
  const handleSelectStage = useCallback((selectedStage: StageData) => {
    const hasBuilt = simulation.grid.some((col) => col.some((t) => BUILT_TILES.has(t)));
    if (hasBuilt) setConfirm({ kind: 'stage', stage: selectedStage });
    else loadSelectedStage(selectedStage);
  }, [simulation.grid, loadSelectedStage]);

  const closeStageSelect = useCallback(() => {
    setIsStageSelectOpen(false);
    if (listFromReportRef.current) {
      listFromReportRef.current = false;
      simulation.setReportModalOpen(true);
    }
  }, [simulation]);

  const handleRestartStage = useCallback(() => {
    simulation.loadStage(STAGES[currentStageIndex]);
  }, [simulation, currentStageIndex]);

  const handleConfirm = useCallback(() => {
    const c = confirm;
    setConfirm(null);
    if (!c) return;
    if (c.kind === 'restart') handleRestartStage();
    else if (c.kind === 'finish') void sendResult();
    else loadSelectedStage(c.stage);
  }, [confirm, handleRestartStage, loadSelectedStage, sendResult]);

  const nextStageIndex = STAGES.findIndex((s, i) => i > currentStageIndex && playableIds.includes(s.stage_id));
  const handleNextStage = useCallback(() => {
    const nextIdx = nextStageIndex;
    if (nextIdx !== -1) {
      setCurrentStageIndex(nextIdx);
      simulation.loadStage(STAGES[nextIdx]);
      simulation.setReportModalOpen(false);
    }
  }, [nextStageIndex, simulation]);

  // Load the teacher's first stage once booting is over (the board started on stage 1).
  useEffect(() => {
    if (booting || !startStageRef.current) return;
    const first = startStageRef.current;
    startStageRef.current = null;
    simulation.loadStage(first);
  }, [booting, simulation]);

  // Stage start
  const stageId = simulation.stage.stage_id;
  const stageNumber = simulation.stage.stage_number;
  const stageTitle = simulation.stage.title;
  useEffect(() => {
    if (booting) return;
    const lead = stageNumber > 0 ? `${stageNumber}단계 ` : '';
    announce(`${lead}${stageTitle}${objectParticle(stageTitle)} 시작해요`);
  }, [booting, stageId, stageNumber, stageTitle, announce]);

  // Every 5 deliveries
  const score = simulation.score;
  const targetScore = simulation.stage.clear_condition.target_score;
  const lastScoreRef = useRef(0);
  useEffect(() => {
    if (score > lastScoreRef.current && score % 5 === 0) announce(`수송 ${score}회 / ${targetScore}회`);
    lastScoreRef.current = score;
  }, [score, targetScore, announce]);

  // A building entering overload, once per overload episode
  const overloadedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const now = new Set<string>();
    for (const b of simulation.buildings) {
      if (!b.isActive || b.overloadTime <= 0) continue;
      now.add(b.id);
      if (!overloadedRef.current.has(b.id)) announce(`${b.name}에 수요가 ${b.demandCount}개 쌓였어요. 서둘러 길을 이어 주세요`);
    }
    overloadedRef.current = now;
  }, [simulation.buildings, announce]);

  const handleToggleMute = useCallback(() => {
    sounds.isMuted = !sounds.isMuted;
    setIsMuted(sounds.isMuted);
  }, []);

  // Keyboard accessibility shortcuts for classroom use
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // A confirm dialog handles its own keys (Esc cancels only the dialog)
      if (confirm) return;
      // Don't trigger if modal is open
      if (
        simulation.upgradeModalOpen || 
        simulation.reportModalOpen || 
        isStageSelectOpen || 
        isTeacherGuideOpen || 
        isHelpOpen ||
        isGuideOpen
      ) {
        if (e.key === 'Escape') {
          if (isStageSelectOpen) closeStageSelect();
          setIsTeacherGuideOpen(false);
          setIsHelpOpen(false);
          setIsGuideOpen(false);
        }
        return;
      }

      // Space / Enter on a focused button, link or in a dialog belong to that control
      if ((e.code === 'Space' || e.key === 'Enter') && isInteractiveTarget(e.target)) return;
      // Browser shortcuts (Ctrl+R ...) are not game keys
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.code === 'Space') {
        e.preventDefault();
        simulation.setGameSpeed(simulation.gameSpeed === 0 ? 1 : 0);
      } else if (e.key === '1') {
        simulation.setGameSpeed(1);
      } else if (e.key === '2') {
        simulation.setGameSpeed(2);
      } else if (e.key === '3') {
        simulation.setGameSpeed(3);
      } else if (e.key.toLowerCase() === 'r') {
        simulation.setActiveTool('road');
      } else if (e.key.toLowerCase() === 'e') {
        simulation.setActiveTool('eraser');
      } else if (e.key.toLowerCase() === 'h') {
        simulation.setShowHeatmap(!simulation.showHeatmap);
      } else if (e.key.toLowerCase() === 'm') {
        handleToggleMute();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [simulation, confirm, isStageSelectOpen, isTeacherGuideOpen, isHelpOpen, isGuideOpen, handleToggleMute, closeStageSelect]);

  // Waiting for the shell's hello (a moment at most; without a shell it is immediate).
  if (booting) {
    return (
      <div className="w-full h-full flex items-center justify-center text-[var(--tg-muted)] font-bold">불러오는 중...</div>
    );
  }

  const hasNextStage = nextStageIndex !== -1;
  const showFullReport = simulation.reportModalOpen && simulation.stageResult !== null && detailFor === simulation.stageResult;
  const openListFromReport = () => {
    simulation.setReportModalOpen(false);
    setDetailFor(null);
    listFromReportRef.current = true;
    setIsStageSelectOpen(true);
  };

  return (
    <div className="relative w-full h-full flex flex-col overflow-hidden bg-white select-none">
      {/* Polite live region for screen readers (placements, milestones, warnings) */}
      <div id="live-region" role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {liveMessage}
      </div>

      {/* HUD Header & Toolbar */}
      <HUD
        stage={simulation.stage}
        score={simulation.score}
        gameSpeed={simulation.gameSpeed}
        elapsedSeconds={simulation.elapsedSeconds}
        pollutionLevel={simulation.pollutionLevel}
        activeTool={simulation.activeTool}
        resources={simulation.resources}
        showHeatmap={simulation.showHeatmap}
        onSetGameSpeed={simulation.setGameSpeed}
        onSelectTool={simulation.setActiveTool}
        onToggleHeatmap={() => simulation.setShowHeatmap(!simulation.showHeatmap)}
        onRestartStage={() => setConfirm({ kind: 'restart' })}
        onOpenStageSelect={() => setIsStageSelectOpen(true)}
        onOpenTeacherGuide={isStudentRun ? undefined : () => setIsTeacherGuideOpen(true)}
        onFinishGame={isStudentRun ? () => setConfirm({ kind: 'finish' }) : undefined}
        finishDisabled={endState !== null && endState !== 'failed'}
        onOpenHelp={() => setIsHelpOpen(true)}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        banner={
          simulation.reportModalOpen && simulation.stageResult && !showFullReport ? (
            <OutcomeBanner
              result={simulation.stageResult}
              hasNextStage={hasNextStage}
              onShowDetails={() => setDetailFor(simulation.stageResult)}
              onRetryKeepRoads={simulation.retryKeepRoads}
              onNextStage={handleNextStage}
              onSelectStageList={openListFromReport}
            />
          ) : null
        }
      >
        {/* Main Interactive Canvas, between the top bar and the tool bar */}
        <main className="relative flex-1 min-h-0 w-full flex items-center justify-center">
        <GameCanvas
          gridSize={simulation.gridSize}
          grid={simulation.grid}
          buildings={simulation.buildings}
          live={simulation.live}
          activeTool={simulation.activeTool}
          showHeatmap={simulation.showHeatmap}
          highlightTile={simulation.reportModalOpen && simulation.stageResult && simulation.stageResult.bottleneckWaitScore > 1.5 ? simulation.stageResult.bottleneckTile : null}
          stageId={simulation.stage.stage_id}
          onModifyTile={simulation.handleModifyTile}
          onAnnounce={announce}
        />
        <RotateHint />
        </main>
      </HUD>

      {/* Weekly Upgrade Modal */}
      <WeeklyUpgradeModal
        isOpen={simulation.upgradeModalOpen}
        cards={simulation.upgradeChoices}
        onSelectCard={simulation.handleSelectUpgrade}
      />

      {/* Full report: opened from the outcome banner (the banner itself is passed to the HUD) */}
      <LearningReportModal
        isOpen={showFullReport}
        result={simulation.stageResult}
        stage={simulation.stage}
        onRetry={handleRestartStage}
        onRetryKeepRoads={simulation.retryKeepRoads}
        onNextStage={handleNextStage}
        hasNextStage={hasNextStage}
        onSelectStageList={openListFromReport}
        onClose={() => setDetailFor(null)}
      />

      {/* Stage Selection Modal */}
      <StageSelectModal
        isOpen={isStageSelectOpen}
        currentStageId={simulation.stage.stage_id}
        lockedIds={lockedIds}
        onSelectStage={handleSelectStage}
        onClose={closeStageSelect}
      />

      {/* Teacher's Curriculum Guide Modal */}
      {!isStudentRun && (
        <TeacherGuideModal
          isOpen={isTeacherGuideOpen}
          onClose={() => setIsTeacherGuideOpen(false)}
        />
      )}

      {/* How to Play Help Modal */}
      <HelpModal
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
        onReplayGuide={() => {
          setIsHelpOpen(false);
          setIsGuideOpen(true);
        }}
      />

      {/* First-run guide (3 steps) */}
      {isGuideOpen && <FirstGuideModal isOpen onClose={() => setIsGuideOpen(false)} />}

      <ConfirmDialog
        isOpen={confirm !== null}
        message={
          confirm?.kind === 'restart'
            ? '스테이지를 처음부터 다시 할까요? 그린 길이 모두 지워져요.'
            : confirm?.kind === 'finish'
              ? '게임을 끝내고 결과를 보낼까요?'
              : '지금 만든 길이 지워져요. 다른 스테이지로 갈까요?'
        }
        confirmLabel={confirm?.kind === 'finish' ? '끝내고 보내기' : confirm?.kind === 'restart' ? '처음부터 하기' : '가기'}
        onConfirm={handleConfirm}
        onCancel={() => setConfirm(null)}
      />

      <EndNotice state={endState ?? (teacherPaused ? 'paused' : null)} onRetry={() => void sendResult()} />
    </div>
  );
}

export default App;

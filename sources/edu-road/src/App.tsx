import { useState, useEffect, useCallback, useRef } from 'react';
import { STAGES } from './data/stages';
import { useGameSimulation } from './hooks/useGameSimulation';
import { GameCanvas } from './components/GameCanvas';
import { HUD } from './components/HUD';
import { WeeklyUpgradeModal } from './components/WeeklyUpgradeModal';
import { LearningReportModal } from './components/LearningReportModal';
import { StageSelectModal } from './components/StageSelectModal';
import { TeacherGuideModal } from './components/TeacherGuideModal';
import { HelpModal } from './components/HelpModal';
import type { StageData } from './types/game';
import { sounds } from './utils/audio';
import { EndNotice } from './components/EndNotice';
import { RotateHint } from './components/RotateHint';
import { ConfirmDialog } from './components/ConfirmDialog';
import type { EndState } from './components/EndNotice';
import { connect, progress, finish, onEnd, onPauseChange } from './thinkgrow';
import { computeResult, countCleared, allCleared } from './result';

// Stages that count for the result (stage_number 0 is the free sandbox stage). No stars:
// score = stages cleared, maxScore = number of counted stages.
const STAGE_IDS = STAGES.filter((stage) => stage.stage_number > 0).map((stage) => stage.stage_id);
// How long "result sent" stays on screen before the game leaves.
const EXIT_DELAY_MS = 1500;

type PendingConfirm = { kind: 'restart' } | { kind: 'finish' } | { kind: 'stage'; stage: StageData };
const BUILT_TILES = new Set(['road', 'bus_lane', 'bridge', 'tunnel', 'roundabout']);

export function App() {
  const [currentStageIndex, setCurrentStageIndex] = useState<number>(0);
  const [isStageSelectOpen, setIsStageSelectOpen] = useState<boolean>(false);
  const [isTeacherGuideOpen, setIsTeacherGuideOpen] = useState<boolean>(false);
  const [isHelpOpen, setIsHelpOpen] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(sounds.isMuted);
  const [confirm, setConfirm] = useState<PendingConfirm | null>(null);
  // The stage list was opened from the report's "목록으로": closing it without a choice reopens the report.
  const listFromReportRef = useRef(false);

  // ThinkGrow shell (null = no shell: Vite dev server, opened from a file). 'play' = student run.
  const [booting, setBooting] = useState(true);
  const [sdkMode, setSdkMode] = useState<string | null>(null);
  const isStudentRun = sdkMode === 'play';
  const [endState, setEndState] = useState<EndState | null>(null);
  const [teacherPaused, setTeacherPaused] = useState(false);

  // Time stands still while the teacher pauses or ends the run, a result is on its way,
  // a help / stage list / guide window covers the board, or a confirm dialog is open.
  const holdTime = teacherPaused || endState !== null || isStageSelectOpen || isTeacherGuideOpen || isHelpOpen || confirm !== null;
  const simulation = useGameSimulation(STAGES[currentStageIndex], holdTime);
  const [clearedIds, setClearedIds] = useState<string[]>([]);
  const startedAtRef = useRef<number>(Date.now());
  const clearedRef = useRef<Set<string>>(new Set());
  const sendingRef = useRef<'idle' | 'sending' | 'sent'>('idle');
  const teacherEndedRef = useRef(false);

  useEffect(() => {
    let alive = true;
    connect().then((info) => {
      if (!alive) return;
      if (info) {
        setSdkMode(info.mode);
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

  // A stage is cleared the first time its report says success.
  const result = simulation.stageResult;
  useEffect(() => {
    if (!result?.isSuccess || !STAGE_IDS.includes(result.stageId)) return;
    if (clearedRef.current.has(result.stageId)) return;
    // The ref is updated first, so a repeated effect run cannot report the same stage twice.
    clearedRef.current = new Set(clearedRef.current).add(result.stageId);
    setClearedIds(Array.from(clearedRef.current));
    progress(countCleared(clearedRef.current, STAGE_IDS), STAGE_IDS.length, result.stageId);
  }, [result]);

  // Every stage cleared: send the result once the last report modal is closed.
  const everyStageCleared = allCleared(clearedIds, STAGE_IDS);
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

  const handleNextStage = useCallback(() => {
    const nextIdx = currentStageIndex + 1;
    if (nextIdx < STAGES.length) {
      setCurrentStageIndex(nextIdx);
      simulation.loadStage(STAGES[nextIdx]);
      simulation.setReportModalOpen(false);
    }
  }, [currentStageIndex, simulation]);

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
        isHelpOpen
      ) {
        if (e.key === 'Escape') {
          if (isStageSelectOpen) closeStageSelect();
          setIsTeacherGuideOpen(false);
          setIsHelpOpen(false);
        }
        return;
      }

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
  }, [simulation, confirm, isStageSelectOpen, isTeacherGuideOpen, isHelpOpen, handleToggleMute, closeStageSelect]);

  // Waiting for the shell's hello (a moment at most; without a shell it is immediate).
  if (booting) {
    return (
      <div className="w-full h-full flex items-center justify-center text-slate-500 font-bold">불러오는 중...</div>
    );
  }

  const hasNextStage = currentStageIndex + 1 < STAGES.length && STAGES[currentStageIndex + 1].stage_number > 0;

  return (
    <div className="relative w-full h-full flex flex-col overflow-hidden bg-emerald-50 select-none">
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
      >
        {/* Main Interactive Canvas, between the top bar and the tool bar */}
        <main className="relative flex-1 min-h-0 w-full flex items-center justify-center">
        <GameCanvas
          gridSize={simulation.gridSize}
          grid={simulation.grid}
          trafficLights={simulation.trafficLights}
          buildings={simulation.buildings}
          vehicles={simulation.vehicles}
          congestionMap={simulation.congestionMap}
          peakBottleneck={simulation.peakBottleneck}
          activeTool={simulation.activeTool}
          resources={simulation.resources}
          showHeatmap={simulation.showHeatmap}
          highlightTile={simulation.reportModalOpen && simulation.stageResult && simulation.stageResult.bottleneckWaitScore > 1.5 ? simulation.stageResult.bottleneckTile : null}
          gameSpeed={simulation.gameSpeed}
          onModifyTile={simulation.handleModifyTile}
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

      {/* Learning Review & End of Stage Report Modal */}
      <LearningReportModal
        isOpen={simulation.reportModalOpen}
        result={simulation.stageResult}
        stage={simulation.stage}
        onRetry={handleRestartStage}
        onRetryKeepRoads={simulation.retryKeepRoads}
        onNextStage={handleNextStage}
        hasNextStage={hasNextStage}
        onSelectStageList={() => {
          simulation.setReportModalOpen(false);
          listFromReportRef.current = true;
          setIsStageSelectOpen(true);
        }}
      />

      {/* Stage Selection Modal */}
      <StageSelectModal
        isOpen={isStageSelectOpen}
        currentStageId={simulation.stage.stage_id}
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
      />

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

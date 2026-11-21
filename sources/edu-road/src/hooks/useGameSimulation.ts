import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import type { 
  Building, 
  StageData, 
  StageResultStats, 
  TileType, 
  ToolType, 
  TrafficLightData, 
  UpgradeCard 
} from '../types/game';
import { applyTool, createStageState, step } from '../sim/engine';
import type { ApplyToolResult, EngineEvent, EngineState, StageOutcome } from '../sim/engine';
import { sounds } from '../utils/audio';
import { getRandomUpgrades } from '../data/upgrades';

const EVENT_SOUNDS: Record<EngineEvent, (() => void) | null> = {
  pinPop: () => sounds.playPinPop(),
  warning: () => sounds.playWarning(),
  siren: () => sounds.playSiren(),
  delivery: () => sounds.playDelivery(),
  victory: () => sounds.playVictory(),
  trafficJam: () => sounds.playTrafficJam(),
  weekly: () => sounds.playWeeklyUpgrade(),
};

// What a tile change reports back: the engine result plus the tile and light as they were before.
export type ModifyResult = ApplyToolResult & { before: TileType | undefined; hadLight: boolean };

function buildResult(stage: StageData, o: StageOutcome): StageResultStats {
  const t = o.bottleneckTile;
  // 1-based, in plain words for grade 3-6
  const bottleneckName = t ? `왼쪽에서 ${t[0] + 1}번째, 위에서 ${t[1] + 1}번째 칸` : '';
  return {
    stageId: stage.stage_id,
    stageTitle: stage.title,
    isSuccess: o.isSuccess,
    score: o.score,
    targetScore: stage.clear_condition.target_score,
    elapsedSeconds: o.elapsed,
    inGameDays: Math.floor(o.elapsed / 8.5) + 1,
    bottleneckTile: t,
    bottleneckName,
    bottleneckWaitScore: o.bottleneckWait,
    ...(o.reason === 'target_reached' || o.reason === 'pollution_overflow' ? { pollutionLevel: o.pollution } : {}),
    reason: o.reason,
    ...(o.cause ? { cause: o.cause } : {}),
    ...(o.building ? { failedBuildingName: o.building } : {}),
  };
}

// How often continuously changing values (time, pollution, demand summary) reach React state.
const PUBLISH_MS = 125;

// What the board summary and the overload announcements read: identity, activity, demand, overload on/off.
function buildingsSig(buildings: Building[]): string {
  let out = '';
  for (const b of buildings) out += `${b.id}:${b.isActive ? b.demandCount : '-'}${b.overloadTime > 0 ? '!' : ''}|`;
  return out;
}

/**
 * The live engine state (vehicles, buildings, lights, congestion, score, time ...) lives in `live`, a ref the
 * rAF loop rewrites every frame and the canvas draws from. React state only holds what the UI shows:
 * values that change continuously are copied over at ~8 Hz, discrete changes at once.
 *
 * @param externalPause true while something outside the game board holds time still: the teacher
 *   paused or ended the run, a result is being sent, or a help / stage list / guide window is open.
 */
export function useGameSimulation(initialStage: StageData, externalPause: boolean = false) {
  const externalPauseRef = useRef(externalPause);
  useLayoutEffect(() => {
    externalPauseRef.current = externalPause;
  }, [externalPause]);

  const [initial] = useState(() => createStageState(initialStage));
  const live = useRef<EngineState>(initial);
  const stageRef = useRef<StageData>(initialStage);
  const [stage, setStage] = useState<StageData>(initialStage);
  const [gridSize, setGridSize] = useState<[number, number]>(initialStage.grid_size);
  const [grid, setGrid] = useState<TileType[][]>(initial.grid);
  const [resources, setResources] = useState(() => ({ ...initialStage.initial_resources }));
  const [buildings, setBuildings] = useState<Building[]>(initial.buildings);

  // Throttled copies of the live state
  const [score, setScore] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [pollutionLevel, setPollutionLevel] = useState<number>(initial.pollution);
  const publishedRef = useRef({ at: 0, sig: buildingsSig(initial.buildings) });

  // Game flow states. The tick reads speed and the two modal flags through refs, set together with the state.
  const [gameSpeed, setGameSpeedState] = useState<number>(1); // 0 = pause, 1 = normal, 2 = fast, 3 = super
  const speedRef = useRef(1);
  const [upgradeModalOpen, setUpgradeModalState] = useState<boolean>(false);
  const upgradeOpenRef = useRef(false);
  const [reportModalOpen, setReportModalState] = useState<boolean>(false);
  const reportOpenRef = useRef(false);
  const [activeTool, setActiveTool] = useState<ToolType>('road');
  const [showHeatmap, setShowHeatmap] = useState<boolean>(false);
  const [upgradeChoices, setUpgradeChoices] = useState<UpgradeCard[]>([]);
  const [stageResult, setStageResult] = useState<StageResultStats | null>(null);

  const setGameSpeed = useCallback((speed: number) => {
    speedRef.current = speed;
    setGameSpeedState(speed);
  }, []);
  const setUpgradeModalOpen = useCallback((open: boolean) => {
    upgradeOpenRef.current = open;
    setUpgradeModalState(open);
  }, []);
  const setReportModalOpen = useCallback((open: boolean) => {
    reportOpenRef.current = open;
    setReportModalState(open);
  }, []);

  // Copy the live values the UI shows into React state. `force` also refreshes the building list.
  const publish = useCallback((now: number, force: boolean = false) => {
    const s = live.current;
    publishedRef.current.at = now;
    setScore(s.score);
    setElapsedSeconds(s.elapsed);
    setPollutionLevel(s.pollution);
    const sig = buildingsSig(s.buildings);
    if (force || sig !== publishedRef.current.sig) {
      publishedRef.current.sig = sig;
      setBuildings(s.buildings);
    }
  }, []);

  // Load a new stage
  const loadStage = useCallback((newStage: StageData) => {
    stageRef.current = newStage;
    live.current = createStageState(newStage);
    setStage(newStage);
    setGridSize(newStage.grid_size);
    setGrid(live.current.grid);
    setResources({ ...live.current.resources });
    publish(performance.now(), true);
    setUpgradeModalOpen(false);
    setReportModalOpen(false);
    setStageResult(null);
    setGameSpeed(1);
  }, [publish, setUpgradeModalOpen, setReportModalOpen, setGameSpeed]);

  // Retry the same stage but keep the drawn roads, resources and traffic lights.
  const retryKeepRoads = useCallback(() => {
    const cur = live.current;
    const fresh = createStageState(stageRef.current);
    const lights = new Map<string, TrafficLightData>();
    cur.trafficLights.forEach((tl, key) => lights.set(key, { ...tl, timer: 0, state: 'NS_GREEN' }));
    live.current = { ...fresh, grid: cur.grid, resources: cur.resources, trafficLights: lights };
    publish(performance.now(), true);
    setUpgradeModalOpen(false);
    setReportModalOpen(false);
    setStageResult(null);
    setGameSpeed(1);
  }, [publish, setUpgradeModalOpen, setReportModalOpen, setGameSpeed]);

  // Tool modifier handler (Place / Erase tiles). All rules live in the pure applyTool.
  const handleModifyTile = useCallback((x: number, y: number, tool: ToolType, isRightClick: boolean = false): ModifyResult => {
    const cur = live.current;
    const before = cur.grid[x]?.[y];
    const hadLight = cur.trafficLights.has(`${x},${y}`);
    const r = applyTool(cur, cur.buildings, x, y, tool, isRightClick);
    const out: ModifyResult = { ...r, before, hadLight };
    if (!r.changed) return out;
    live.current = { ...cur, grid: r.board.grid, resources: r.board.resources, trafficLights: r.board.trafficLights };
    setGrid(r.board.grid);
    setResources(r.board.resources);
    if (r.sound === 'draw') sounds.playRoadDraw();
    else if (r.sound === 'erase') sounds.playRoadErase();
    return out;
  }, []);

  // Handle Weekly Upgrade Selection
  const handleSelectUpgrade = useCallback((card: UpgradeCard) => {
    sounds.playUpgrade();
    const cur = live.current;
    const next = { ...cur.resources };
    if (card.reward.road_tiles) next.road_tiles += card.reward.road_tiles;
    if (card.reward.bridges) next.bridges += card.reward.bridges;
    if (card.reward.tunnels) next.tunnels += card.reward.tunnels;
    if (card.reward.roundabouts) next.roundabouts += card.reward.roundabouts;
    if (card.reward.traffic_lights) next.traffic_lights += card.reward.traffic_lights;
    if (card.reward.bus_lanes) next.bus_lanes += card.reward.bus_lanes;
    live.current = { ...cur, resources: next };
    setResources(next);
    setUpgradeModalOpen(false);
  }, [setUpgradeModalOpen]);

  // Main Simulation Loop (one rAF loop for the whole mount)
  useEffect(() => {
    let lastTime = performance.now();
    let animId: number;

    const tick = (currentTime: number) => {
      const deltaSec = Math.min((currentTime - lastTime) / 1000, 0.1);
      lastTime = currentTime;

      // If paused or modal open, do not advance physics (and nothing is published)
      if (speedRef.current === 0 || upgradeOpenRef.current || reportOpenRef.current || externalPauseRef.current) {
        animId = requestAnimationFrame(tick);
        return;
      }

      const prev = live.current;
      const stageNow = stageRef.current;
      const { state: next, events, outcome } = step(prev, stageNow, deltaSec * speedRef.current, Math.random);
      live.current = next;

      // Deliveries, the weekly card and the end publish at once; the rest at ~8 Hz.
      if (next.score !== prev.score || events.includes('weekly') || outcome || currentTime - publishedRef.current.at >= PUBLISH_MS) {
        publish(currentTime);
      }

      // One sound per kind per frame (several buildings can pop a pin in the same frame).
      new Set(events).forEach(ev => EVENT_SOUNDS[ev]?.());
      if (events.includes('victory')) {
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 }, disableForReducedMotion: true });
      }
      if (events.includes('weekly')) {
        setUpgradeChoices(getRandomUpgrades(3, Math.random, stageNow));
        setUpgradeModalOpen(true);
      }
      if (outcome) {
        setStageResult(buildResult(stageNow, outcome));
        setReportModalOpen(true);
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [publish, setUpgradeModalOpen, setReportModalOpen]);

  return {
    stage,
    gridSize,
    grid,
    resources,
    buildings,
    live,
    score,
    gameSpeed,
    elapsedSeconds,
    pollutionLevel,
    activeTool,
    showHeatmap,
    upgradeModalOpen,
    upgradeChoices,
    reportModalOpen,
    stageResult,
    setGameSpeed,
    setActiveTool,
    setShowHeatmap,
    setReportModalOpen,
    handleModifyTile,
    handleSelectUpgrade,
    loadStage,
    retryKeepRoads,
  };
}

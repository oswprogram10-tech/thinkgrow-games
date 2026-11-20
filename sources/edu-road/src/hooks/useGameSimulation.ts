import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import type { 
  Building, 
  GridPosition, 
  StageData, 
  StageResultStats, 
  TileType, 
  ToolType, 
  TrafficLightData, 
  UpgradeCard, 
  Vehicle 
} from '../types/game';
import { applyTool, createStageState, step } from '../sim/engine';
import type { ApplyToolResult, Board, EngineEvent, StageOutcome } from '../sim/engine';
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

/**
 * @param externalPause true while something outside the game board holds time still: the teacher
 *   paused or ended the run, a result is being sent, or a help / stage list / guide window is open.
 */
export function useGameSimulation(initialStage: StageData, externalPause: boolean = false) {
  const externalPauseRef = useRef(externalPause);
  useEffect(() => {
    externalPauseRef.current = externalPause;
  }, [externalPause]);
  const [stage, setStage] = useState<StageData>(initialStage);
  const [gridSize, setGridSize] = useState<[number, number]>(initialStage.grid_size);
  const [grid, setGrid] = useState<TileType[][]>(() => createStageState(initialStage).grid);
  const [resources, setResources] = useState(() => ({ ...initialStage.initial_resources }));
  const [buildings, setBuildings] = useState<Building[]>(() => createStageState(initialStage).buildings);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [trafficLights, setTrafficLights] = useState<Map<string, TrafficLightData>>(new Map());

  // Latest board (grid + resources + lights), updated synchronously by handleModifyTile so two pointer
  // events before a re-render both see the newest board. Re-synced from React state after each commit.
  const boardRef = useRef<Board>({ grid, resources, trafficLights });
  useLayoutEffect(() => {
    boardRef.current = { grid, resources, trafficLights };
  }, [grid, resources, trafficLights]);

  // Game flow states
  const [score, setScore] = useState<number>(0);
  const [gameSpeed, setGameSpeed] = useState<number>(1); // 0 = pause, 1 = normal, 2 = fast, 3 = super
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [pollutionLevel, setPollutionLevel] = useState<number>(() => initialStage.has_pollution_meter ? 15 : 0);
  const [activeTool, setActiveTool] = useState<ToolType>('road');
  const [showHeatmap, setShowHeatmap] = useState<boolean>(false);

  // Upgrade modal state
  const [upgradeModalOpen, setUpgradeModalOpen] = useState<boolean>(false);
  const [upgradeChoices, setUpgradeChoices] = useState<UpgradeCard[]>([]);

  // Result report state
  const [reportModalOpen, setReportModalOpen] = useState<boolean>(false);
  const [stageResult, setStageResult] = useState<StageResultStats | null>(null);

  // Bottleneck & Congestion Heatmap
  const [congestionMap, setCongestionMap] = useState<number[][]>(() => {
    const [cols, rows] = initialStage.grid_size;
    return Array.from({ length: cols }, () => Array.from({ length: rows }, () => 0));
  });
  const [peakBottleneck, setPeakBottleneck] = useState<{ pos: GridPosition; score: number } | null>(null);

  // Ref tracking latest state for requestAnimationFrame
  const stateRef = useRef({
    grid,
    resources,
    buildings,
    vehicles,
    trafficLights,
    congestionMap,
    peakBottleneck,
    score,
    elapsedSeconds,
    pollutionLevel,
    gameSpeed,
    stage,
    upgradeModalOpen,
    reportModalOpen,
    lastWeekCheck: 0,
    nextVehicleSeq: 0,
  });

  // Keep stateRef up to date safely in effect
  useEffect(() => {
    stateRef.current = {
      grid,
      resources,
      buildings,
      vehicles,
      trafficLights,
      congestionMap,
      peakBottleneck,
      score,
      elapsedSeconds,
      pollutionLevel,
      gameSpeed,
      stage,
      upgradeModalOpen,
      reportModalOpen,
      lastWeekCheck: stateRef.current.lastWeekCheck,
      nextVehicleSeq: stateRef.current.nextVehicleSeq,
    };
  }, [
    grid,
    resources,
    buildings,
    vehicles,
    trafficLights,
    congestionMap,
    peakBottleneck,
    score,
    elapsedSeconds,
    pollutionLevel,
    gameSpeed,
    stage,
    upgradeModalOpen,
    reportModalOpen,
  ]);

  // Load a new stage
  const loadStage = useCallback((newStage: StageData) => {
    setStage(newStage);
    const fresh = createStageState(newStage);
    setGridSize(newStage.grid_size);

    setGrid(fresh.grid);
    setResources({ ...newStage.initial_resources });
    setScore(0);
    setElapsedSeconds(0);
    setPollutionLevel(newStage.has_pollution_meter ? 15 : 0);
    setVehicles([]);
    setTrafficLights(new Map());
    boardRef.current = { grid: fresh.grid, resources: { ...newStage.initial_resources }, trafficLights: new Map() };
    setUpgradeModalOpen(false);
    setReportModalOpen(false);
    setStageResult(null);
    setGameSpeed(1);

    setCongestionMap(fresh.congestion);
    setPeakBottleneck(null);
    stateRef.current.lastWeekCheck = 0;
    stateRef.current.nextVehicleSeq = 0;

    setBuildings(fresh.buildings);
  }, []);

  // Retry the same stage but keep the drawn roads, resources and traffic lights.
  const retryKeepRoads = useCallback(() => {
    const cur = stateRef.current;
    const fresh = createStageState(cur.stage);
    const lights = new Map<string, TrafficLightData>();
    boardRef.current.trafficLights.forEach((tl, key) => lights.set(key, { ...tl, timer: 0, state: 'NS_GREEN' }));
    boardRef.current = { ...boardRef.current, trafficLights: lights };
    setTrafficLights(lights);
    setScore(0);
    setElapsedSeconds(0);
    setPollutionLevel(cur.stage.has_pollution_meter ? 15 : 0);
    setVehicles([]);
    setBuildings(fresh.buildings);
    setCongestionMap(fresh.congestion);
    setPeakBottleneck(null);
    setUpgradeModalOpen(false);
    setReportModalOpen(false);
    setStageResult(null);
    setGameSpeed(1);
    cur.lastWeekCheck = 0;
    cur.nextVehicleSeq = 0;
  }, []);

  // Tool modifier handler (Place / Erase tiles). All rules live in the pure applyTool.
  const handleModifyTile = useCallback((x: number, y: number, tool: ToolType, isRightClick: boolean = false): ModifyResult => {
    const before = boardRef.current.grid[x]?.[y];
    const hadLight = boardRef.current.trafficLights.has(`${x},${y}`);
    const r = applyTool(boardRef.current, stateRef.current.buildings, x, y, tool, isRightClick);
    const out: ModifyResult = { ...r, before, hadLight };
    if (!r.changed) return out;
    boardRef.current = r.board;
    setGrid(r.board.grid);
    setResources(r.board.resources);
    setTrafficLights(r.board.trafficLights);
    if (r.sound === 'draw') sounds.playRoadDraw();
    else if (r.sound === 'erase') sounds.playRoadErase();
    return out;
  }, []);

  // Handle Weekly Upgrade Selection
  const handleSelectUpgrade = useCallback((card: UpgradeCard) => {
    sounds.playUpgrade();
    setResources(prev => {
      const next = { ...prev };
      if (card.reward.road_tiles) next.road_tiles += card.reward.road_tiles;
      if (card.reward.bridges) next.bridges += card.reward.bridges;
      if (card.reward.tunnels) next.tunnels += card.reward.tunnels;
      if (card.reward.roundabouts) next.roundabouts += card.reward.roundabouts;
      if (card.reward.traffic_lights) next.traffic_lights += card.reward.traffic_lights;
      if (card.reward.bus_lanes) next.bus_lanes += card.reward.bus_lanes;
      return next;
    });
    setUpgradeModalOpen(false);
  }, []);

  // Main Simulation Loop
  useEffect(() => {
    let lastTime = performance.now();
    let animId: number;

    const tick = (currentTime: number) => {
      const deltaSec = Math.min((currentTime - lastTime) / 1000, 0.1);
      lastTime = currentTime;

      const cur = stateRef.current;

      // If paused or modal open, do not advance physics
      if (cur.gameSpeed === 0 || cur.upgradeModalOpen || cur.reportModalOpen || externalPauseRef.current) {
        animId = requestAnimationFrame(tick);
        return;
      }

      const { state: next, events, outcome } = step(
        {
          grid: boardRef.current.grid,
          resources: boardRef.current.resources,
          buildings: cur.buildings,
          vehicles: cur.vehicles,
          trafficLights: boardRef.current.trafficLights,
          congestion: cur.congestionMap,
          peakBottleneck: cur.peakBottleneck,
          score: cur.score,
          elapsed: cur.elapsedSeconds,
          pollution: cur.pollutionLevel,
          lastWeekCheck: cur.lastWeekCheck,
          nextVehicleSeq: cur.nextVehicleSeq,
        },
        cur.stage,
        deltaSec * cur.gameSpeed,
        Math.random
      );

      cur.lastWeekCheck = next.lastWeekCheck;
      cur.nextVehicleSeq = next.nextVehicleSeq;
      setElapsedSeconds(next.elapsed);
      setBuildings(next.buildings);
      setVehicles(next.vehicles);
      // Merge light timers into the latest lights: a light placed since this frame began must survive.
      setTrafficLights(prev => {
        const merged = new Map<string, TrafficLightData>();
        prev.forEach((tl, key) => {
          const e = next.trafficLights.get(key);
          merged.set(key, e ? { ...tl, state: e.state, timer: e.timer } : tl);
        });
        return merged;
      });
      setCongestionMap(next.congestion);
      setPeakBottleneck(next.peakBottleneck);
      setScore(next.score);
      setPollutionLevel(next.pollution);

      // One sound per kind per frame (several buildings can pop a pin in the same frame).
      new Set(events).forEach(ev => EVENT_SOUNDS[ev]?.());
      if (events.includes('victory')) {
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 }, disableForReducedMotion: true });
      }
      if (events.includes('weekly')) {
        setUpgradeChoices(getRandomUpgrades(3, Math.random, cur.stage));
        setUpgradeModalOpen(true);
        cur.upgradeModalOpen = true;
      }
      if (outcome) {
        setStageResult(buildResult(cur.stage, outcome));
        setReportModalOpen(true);
        cur.reportModalOpen = true;
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, []);

  return {
    stage,
    gridSize,
    grid,
    resources,
    buildings,
    vehicles,
    trafficLights,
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
    congestionMap,
    peakBottleneck,
    setGameSpeed,
    setActiveTool,
    setShowHeatmap,
    setReportModalOpen,
    setUpgradeModalOpen,
    handleModifyTile,
    handleSelectUpgrade,
    loadStage,
    retryKeepRoads,
  };
}

import { useState, useEffect, useRef, useCallback } from 'react';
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
import { createStageState, step } from '../sim/engine';
import type { EngineEvent, StageOutcome } from '../sim/engine';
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

function buildResult(stage: StageData, o: StageOutcome): StageResultStats {
  const t = o.bottleneckTile;
  const bottleneckName =
    o.reason === 'traffic_paralysis'
      ? `(${t![0]}, ${t![1]}) 병목 교차로`
      : o.reason === 'pollution_overflow'
        ? (t ? `(${t[0]}, ${t[1]}) 상습 정체구간` : '도심 교차로')
        : (t ? `(${t[0]}, ${t[1]}) 주요 교차로` : '중앙 연결로');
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

  // Tool modifier handler (Place / Erase tiles)
  const handleModifyTile = useCallback((x: number, y: number, tool: ToolType, isRightClick: boolean = false) => {
    setGrid(prevGrid => {
      const currentTile = prevGrid[x]?.[y];
      if (!currentTile) return prevGrid;

      // Cannot overwrite active buildings
      const isBuilding = buildings.some(b => b.isActive && b.pos[0] === x && b.pos[1] === y);
      if (isBuilding) return prevGrid;

      const nextGrid = prevGrid.map(col => [...col]);

      // Right-click or 'eraser' tool -> Demolish & Refund
      if (isRightClick || tool === 'eraser') {
        if (currentTile === 'road' || currentTile === 'bus_lane') {
          // Refund road tile
          setResources(r => ({ ...r, road_tiles: r.road_tiles + 1 }));
          nextGrid[x][y] = 'empty';
          sounds.playRoadErase();
        } else if (currentTile === 'bridge') {
          // Refund bridge
          setResources(r => ({ ...r, bridges: r.bridges + 1 }));
          nextGrid[x][y] = 'water';
          sounds.playRoadErase();
        } else if (currentTile === 'tunnel') {
          // Refund tunnel
          setResources(r => ({ ...r, tunnels: r.tunnels + 1 }));
          nextGrid[x][y] = 'mountain';
          sounds.playRoadErase();
        } else if (currentTile === 'roundabout') {
          // Refund roundabout
          setResources(r => ({ ...r, roundabouts: r.roundabouts + 1 }));
          nextGrid[x][y] = 'empty';
          sounds.playRoadErase();
        }

        // If traffic light was here, remove and refund
        const tlKey = `${x},${y}`;
        if (trafficLights.has(tlKey)) {
          setTrafficLights(prev => {
            const next = new Map(prev);
            next.delete(tlKey);
            return next;
          });
          setResources(r => ({ ...r, traffic_lights: r.traffic_lights + 1 }));
        }

        return nextGrid;
      }

      // Tool: Road
      if (tool === 'road') {
        if (currentTile === 'empty' && resources.road_tiles > 0) {
          nextGrid[x][y] = 'road';
          setResources(r => ({ ...r, road_tiles: r.road_tiles - 1 }));
          sounds.playRoadDraw();
        } else if (currentTile === 'water' && resources.bridges > 0) {
          // Auto-bridge on water if bridge resource is available
          nextGrid[x][y] = 'bridge';
          setResources(r => ({ ...r, bridges: r.bridges - 1 }));
          sounds.playRoadDraw();
        } else if (currentTile === 'mountain' && resources.tunnels > 0) {
          // Auto-tunnel through mountain if tunnel resource is available
          nextGrid[x][y] = 'tunnel';
          setResources(r => ({ ...r, tunnels: r.tunnels - 1 }));
          sounds.playRoadDraw();
        }
      }

      // Tool: Bridge
      if (tool === 'bridge' && currentTile === 'water' && resources.bridges > 0) {
        nextGrid[x][y] = 'bridge';
        setResources(r => ({ ...r, bridges: r.bridges - 1 }));
        sounds.playRoadDraw();
      }

      // Tool: Tunnel
      if (tool === 'tunnel' && currentTile === 'mountain' && resources.tunnels > 0) {
        nextGrid[x][y] = 'tunnel';
        setResources(r => ({ ...r, tunnels: r.tunnels - 1 }));
        sounds.playRoadDraw();
      }

      // Tool: Roundabout
      if (tool === 'roundabout' && resources.roundabouts > 0) {
        if (currentTile === 'empty' || currentTile === 'road') {
          if (currentTile === 'road') {
            // Refund existing road tile
            setResources(r => ({ ...r, road_tiles: r.road_tiles + 1 }));
          }
          nextGrid[x][y] = 'roundabout';
          setResources(r => ({ ...r, roundabouts: r.roundabouts - 1 }));
          sounds.playRoadDraw();
        }
      }

      // Tool: Bus Lane
      if (tool === 'bus_lane' && resources.bus_lanes > 0) {
        if (currentTile === 'empty' || currentTile === 'road') {
          nextGrid[x][y] = 'bus_lane';
          setResources(r => ({ ...r, bus_lanes: r.bus_lanes - 1 }));
          sounds.playRoadDraw();
        }
      }

      // Tool: Traffic Light
      if (tool === 'traffic_light' && resources.traffic_lights > 0) {
        if (currentTile === 'road' || currentTile === 'bus_lane') {
          const tlKey = `${x},${y}`;
          if (!trafficLights.has(tlKey)) {
            setTrafficLights(prev => {
              const next = new Map(prev);
              next.set(tlKey, {
                pos: [x, y],
                state: 'NS_GREEN',
                timer: 0,
                interval: 4.0, // 4 sec cycle
              });
              return next;
            });
            setResources(r => ({ ...r, traffic_lights: r.traffic_lights - 1 }));
            sounds.playRoadDraw();
          }
        }
      }

      return nextGrid;
    });
  }, [buildings, resources, trafficLights]);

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
          grid: cur.grid,
          resources: cur.resources,
          buildings: cur.buildings,
          vehicles: cur.vehicles,
          trafficLights: cur.trafficLights,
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
      setTrafficLights(next.trafficLights);
      setCongestionMap(next.congestion);
      setPeakBottleneck(next.peakBottleneck);
      setScore(next.score);
      setPollutionLevel(next.pollution);

      // One sound per kind per frame (several buildings can pop a pin in the same frame).
      new Set(events).forEach(ev => EVENT_SOUNDS[ev]?.());
      if (events.includes('victory')) {
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
      }
      if (events.includes('weekly')) {
        setUpgradeChoices(getRandomUpgrades(3));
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
  };
}

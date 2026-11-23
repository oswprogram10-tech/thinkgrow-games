import React, { useRef, useEffect, useLayoutEffect, useCallback, useMemo } from 'react';
import type { 
  Building, 
  GridPosition, 
  TileType, 
  ToolType 
} from '../types/game';
import type { EngineState } from '../sim/engine';
import type { ModifyResult } from '../hooks/useGameSimulation';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { bestTextColor, boardSummary, describeCell, describePlacement, pairNumbers } from '../utils/a11y';

interface GameCanvasProps {
  gridSize: [number, number];
  grid: TileType[][];
  // Throttled building list (identity, demand): feeds pair numbers and the screen-reader summary.
  buildings: Building[];
  // Live engine state, rewritten every frame by the simulation; the draw loop reads it directly.
  live: React.RefObject<EngineState>;
  activeTool: ToolType;
  showHeatmap: boolean;
  highlightTile?: GridPosition | null;
  // Changes the stage: the keyboard cursor goes back to the first producer.
  stageId: string;
  onModifyTile: (x: number, y: number, tool: ToolType, isRightClick?: boolean) => ModifyResult;
  // Short Korean message for the screen-reader live region.
  onAnnounce: (message: string) => void;
}

const ARROW_KEYS: Record<string, GridPosition> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

// A double-headed arrow (up-down or left-right) centred on (cx, cy), with a dark outline.
function drawDoubleArrow(ctx: CanvasRenderingContext2D, cx: number, cy: number, half: number, vertical: boolean, k: number) {
  const head = 2.2 * k;
  const path = () => {
    const [dx, dy] = vertical ? [0, 1] : [1, 0];
    const [px, py] = vertical ? [1, 0] : [0, 1];
    ctx.beginPath();
    ctx.moveTo(cx - dx * half, cy - dy * half);
    ctx.lineTo(cx + dx * half, cy + dy * half);
    for (const sign of [-1, 1]) {
      const tx = cx + dx * half * sign;
      const ty = cy + dy * half * sign;
      ctx.moveTo(tx - dx * head * sign + px * head, ty - dy * head * sign + py * head);
      ctx.lineTo(tx, ty);
      ctx.lineTo(tx - dx * head * sign - px * head, ty - dy * head * sign - py * head);
    }
  };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 3.4 * k;
  path();
  ctx.stroke();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.5 * k;
  path();
  ctx.stroke();
  ctx.restore();
}
// Does the tile at (nx, ny) join the roads (an active building or a built tile)?
function isConnected(grid: TileType[][], buildings: Building[], cols: number, rows: number, nx: number, ny: number) {
  if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) return false;

  // Building tiles can connect to adjacent road tiles
  if (buildings.some(b => b.isActive && b.pos[0] === nx && b.pos[1] === ny)) return true;

  const neighborTile = grid[nx]?.[ny];
  return (
    neighborTile === 'road' || 
    neighborTile === 'bridge' || 
    neighborTile === 'tunnel' || 
    neighborTile === 'roundabout' ||
    neighborTile === 'bus_lane'
  );
}

// Darker shade of a #rrggbb colour (f < 1), used for the toy-block side faces.
function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.round(v * f);
  return `rgb(${c((n >> 16) & 255)}, ${c((n >> 8) & 255)}, ${c(n & 255)})`;
}

// Static ground: tile colours, grid lines, rivers (without the animated wave) and mountains.
function drawTerrain(ctx: CanvasRenderingContext2D, grid: TileType[][], cols: number, rows: number, tileSize: number) {
  // Draw subtle grid tiles & guidelines
  for (let x = 0; x < cols; x++) {
    for (let y = 0; y < rows; y++) {
      const px = x * tileSize;
      const py = y * tileSize;

      // Tile background
      ctx.fillStyle = (x + y) % 2 === 0 ? '#F7FBEA' : '#EEF8D8'; // light play mat
      ctx.fillRect(px, py, tileSize, tileSize);

      // Grid borders
      ctx.strokeStyle = '#E3F0C8';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, tileSize - 1, tileSize - 1);

      const tile = grid[x]?.[y];

      // 2. Draw Natural Terrain: River
      if (tile === 'water') {
        ctx.fillStyle = '#60A5FA'; // River blue
        ctx.fillRect(px, py, tileSize, tileSize);
        // Flat darker lower edge where the river ends
        if (grid[x]?.[y + 1] !== 'water') {
          ctx.fillStyle = '#3B82D6';
          ctx.fillRect(px, py + tileSize - 4 * (tileSize / 48), tileSize, 4 * (tileSize / 48));
        }
      }

      // 3. Draw Natural Terrain: Mountain
      if (tile === 'mountain') {
        const k = tileSize / 48;
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(px, py, tileSize, tileSize);
        // Flat darker lower edge
        ctx.fillStyle = '#B4BECC';
        ctx.fillRect(px, py + tileSize - 5 * k, tileSize, 5 * k);

        // Mountain peak
        ctx.fillStyle = '#64748B';
        ctx.beginPath();
        ctx.moveTo(px + tileSize * 0.5, py + tileSize * 0.15);
        ctx.lineTo(px + tileSize * 0.85, py + tileSize * 0.85);
        ctx.lineTo(px + tileSize * 0.15, py + tileSize * 0.85);
        ctx.closePath();
        ctx.fill();

        // Snow cap
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.moveTo(px + tileSize * 0.5, py + tileSize * 0.15);
        ctx.lineTo(px + tileSize * 0.62, py + tileSize * 0.4);
        ctx.lineTo(px + tileSize * 0.38, py + tileSize * 0.4);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
}

// The river's moving wave line, drawn each frame over the cached ground.
function drawWave(ctx: CanvasRenderingContext2D, x: number, y: number, tileSize: number, time: number, reduced: boolean) {
  const px = x * tileSize;
  const py = y * tileSize;
  const waveOffset = reduced ? 0 : Math.sin(time * 0.003 + x * 0.5 + y) * 3;
  ctx.strokeStyle = '#93C5FD';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px + 4, py + tileSize / 2 + waveOffset);
  ctx.quadraticCurveTo(px + tileSize / 2, py + tileSize / 2 - waveOffset, px + tileSize - 4, py + tileSize / 2 + waveOffset);
  ctx.stroke();
}

// Roads, bridges, tunnels, bus lanes and roundabouts (static between placements).
function drawRoads(ctx: CanvasRenderingContext2D, grid: TileType[][], buildings: Building[], cols: number, rows: number, tileSize: number) {
  const isConn = (nx: number, ny: number) => isConnected(grid, buildings, cols, rows, nx, ny);
  // 4. Draw Roads, Bridges, Tunnels, Bus lanes, Roundabouts
  for (let x = 0; x < cols; x++) {
    for (let y = 0; y < rows; y++) {
      const tile = grid[x]?.[y];
      if (!tile || tile === 'empty' || tile === 'water' || tile === 'mountain') continue;

      const cx = x * tileSize + tileSize / 2;
      const cy = y * tileSize + tileSize / 2;
      const halfRoad = tileSize * 0.28;

      const nConnected = isConn(x, y - 1);
      const sConnected = isConn(x, y + 1);
      const eConnected = isConn(x + 1, y);
      const wConnected = isConn(x - 1, y);

      // Roundabout rendering
      if (tile === 'roundabout') {
        ctx.save();
        // Outer asphalt circle
        ctx.fillStyle = '#4B4B4B';
        ctx.beginPath();
        ctx.arc(cx, cy, tileSize * 0.46, 0, Math.PI * 2);
        ctx.fill();

        // Road arms to connected sides
        if (nConnected) {
          ctx.fillRect(cx - halfRoad, y * tileSize, halfRoad * 2, tileSize * 0.5);
        }
        if (sConnected) {
          ctx.fillRect(cx - halfRoad, cy, halfRoad * 2, tileSize * 0.5);
        }
        if (wConnected) {
          ctx.fillRect(x * tileSize, cy - halfRoad, tileSize * 0.5, halfRoad * 2);
        }
        if (eConnected) {
          ctx.fillRect(cx, cy - halfRoad, tileSize * 0.5, halfRoad * 2);
        }

        // White circular lane divider
        ctx.strokeStyle = '#FFFFFF';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, tileSize * 0.33, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Central island (green grass + mini fountain / trees)
        ctx.fillStyle = '#22C55E';
        ctx.beginPath();
        ctx.arc(cx, cy, tileSize * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#15803D';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Island mini decoration
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(cx, cy, tileSize * 0.08, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
        continue;
      }

      // Bridge rendering
      if (tile === 'bridge') {
        // Draw wooden/steel deck over water
        const bk = tileSize / 48;
        ctx.fillStyle = '#4A2A0A'; // Flat darker lower edge
        ctx.fillRect(x * tileSize + 2, y * tileSize + 2 + 4 * bk, tileSize - 4, tileSize - 4);
        ctx.fillStyle = '#78350F'; // Dark bridge border
        ctx.fillRect(x * tileSize + 2, y * tileSize + 2, tileSize - 4, tileSize - 4);
        ctx.fillStyle = '#D97706'; // Wood plank surface
        ctx.fillRect(x * tileSize + 5, y * tileSize + 5, tileSize - 10, tileSize - 10);

        // Bridge railings
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        if (nConnected || sConnected) {
          // Vertical bridge
          ctx.strokeRect(x * tileSize + 4, y * tileSize, 2, tileSize);
          ctx.strokeRect(x * tileSize + tileSize - 6, y * tileSize, 2, tileSize);
        } else {
          // Horizontal bridge
          ctx.strokeRect(x * tileSize, y * tileSize + 4, tileSize, 2);
          ctx.strokeRect(x * tileSize, y * tileSize + tileSize - 6, tileSize, 2);
        }
        continue;
      }

      // Tunnel rendering
      if (tile === 'tunnel') {
        // Mountain stone portal with a flat darker lower edge
        const tk = tileSize / 48;
        ctx.fillStyle = '#2F3A48';
        ctx.fillRect(x * tileSize + 4, y * tileSize + 4 + 4 * tk, tileSize - 8, tileSize - 8);
        ctx.fillStyle = '#475569';
        ctx.fillRect(x * tileSize + 4, y * tileSize + 4, tileSize - 8, tileSize - 8);

        // Dark tunnel mouth
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(cx, cy, tileSize * 0.3, 0, Math.PI * 2);
        ctx.fill();

        // Tunnel arch trim
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        continue;
      }

      // Standard Road or Bus Lane
      const isBusLane = tile === 'bus_lane';
      const roadColor = isBusLane ? '#059669' : '#4B4B4B'; // Green for bus lane, flat charcoal for road
      ctx.fillStyle = roadColor;

      // Center junction block
      ctx.beginPath();
      ctx.arc(cx, cy, halfRoad, 0, Math.PI * 2);
      ctx.fill();

      // Connect arms to neighbors
      if (nConnected) {
        ctx.fillRect(cx - halfRoad, y * tileSize, halfRoad * 2, tileSize * 0.5);
      }
      if (sConnected) {
        ctx.fillRect(cx - halfRoad, cy, halfRoad * 2, tileSize * 0.5);
      }
      if (wConnected) {
        ctx.fillRect(x * tileSize, cy - halfRoad, tileSize * 0.5, halfRoad * 2);
      }
      if (eConnected) {
        ctx.fillRect(cx, cy - halfRoad, tileSize * 0.5, halfRoad * 2);
      }

      // Draw lane markings
      ctx.strokeStyle = isBusLane ? '#A7F3D0' : '#FFFFFF'; // Light mint or white dashes
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 4]);

      if ((nConnected || sConnected) && !wConnected && !eConnected) {
        // Straight vertical
        ctx.beginPath();
        ctx.moveTo(cx, y * tileSize);
        ctx.lineTo(cx, y * tileSize + tileSize);
        ctx.stroke();
      } else if ((wConnected || eConnected) && !nConnected && !sConnected) {
        // Straight horizontal
        ctx.beginPath();
        ctx.moveTo(x * tileSize, cy);
        ctx.lineTo(x * tileSize + tileSize, cy);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      if (isBusLane) {
        // 'BUS' on every bus-lane tile (small on straight segments) so it reads as bus-only
        const straight = (nConnected || sConnected) !== (wConnected || eConnected);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `bold ${Math.floor(tileSize * (straight ? 0.16 : 0.22))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('BUS', cx, cy);
      }
    }
  }
}


export const GameCanvas: React.FC<GameCanvasProps> = ({
  gridSize,
  grid,
  buildings,
  live,
  activeTool,
  showHeatmap,
  highlightTile = null,
  stageId,
  onModifyTile,
  onAnnounce,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const boardElRef = useRef<HTMLDivElement | null>(null);
  // Keyboard cursor; drawn only while the board has focus and the last input was a key.
  const cursorRef = useRef<GridPosition>([0, 0]);
  const focusedRef = useRef(false);
  const showCursorRef = useRef(true);
  const pointerFocusRef = useRef(false);
  const reduced = usePrefersReducedMotion();

  // Pair numbers and the screen-reader summary only change with the buildings' identity / demand.
  const pairSig = buildings.map((b) => `${b.id}${b.type}${b.category}${b.color}`).join('|');
  const pairs = useMemo(() => pairNumbers(buildings), [pairSig]); // oxlint-disable-line
  const summarySig = buildings.map((b) => `${b.id}:${b.isActive ? b.demandCount : '-'}`).join('|');
  const summary = useMemo(() => boardSummary(buildings), [summarySig]); // oxlint-disable-line

  const [cols, rows] = gridSize;

  // What the one persistent draw loop needs from the latest render.
  const drawProps = useRef({ cols, rows, grid, showHeatmap, highlightTile, pairs, reduced });
  useLayoutEffect(() => {
    drawProps.current = { cols, rows, grid, showHeatmap, highlightTile, pairs, reduced };
  });

  // A new stage: put the cursor on its first producer.
  useEffect(() => {
    const first = live.current.buildings.find((b) => b.type === 'producer');
    cursorRef.current = first ? [first.pos[0], first.pos[1]] : [0, 0];
  }, [stageId, live]);
  const isPointerDownRef = useRef<boolean>(false);
  const isRightClickRef = useRef<boolean>(false);
  const lastTouchedTileRef = useRef<string | null>(null);

  // Compute tile dimensions based on canvas client size
  const getTileSize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return 48;
    const rect = canvas.getBoundingClientRect();
    const sizeX = rect.width / cols;
    const sizeY = rect.height / rows;
    return Math.min(sizeX, sizeY);
  }, [cols, rows]);

  // Pointer to grid coordinate converter
  const getGridCoord = useCallback((clientX: number, clientY: number): GridPosition | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const tileSize = getTileSize();
    
    // Offset to center the grid inside canvas
    const gridPixelWidth = cols * tileSize;
    const gridPixelHeight = rows * tileSize;
    const offsetX = (rect.width - gridPixelWidth) / 2;
    const offsetY = (rect.height - gridPixelHeight) / 2;

    const x = Math.floor((clientX - rect.left - offsetX) / tileSize);
    const y = Math.floor((clientY - rect.top - offsetY) / tileSize);

    if (x >= 0 && x < cols && y >= 0 && y < rows) {
      return [x, y];
    }
    return null;
  }, [cols, rows, getTileSize]);

  // Handle pointer interactions
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    isPointerDownRef.current = true;
    isRightClickRef.current = e.button === 2; // Right click
    
    pointerFocusRef.current = true;
    boardElRef.current?.focus({ preventScroll: true });
    const coord = getGridCoord(e.clientX, e.clientY);
    if (coord) {
      const [gx, gy] = coord;
      cursorRef.current = [gx, gy];
      lastTouchedTileRef.current = `${gx},${gy}`;
      onModifyTile(gx, gy, activeTool, isRightClickRef.current);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPointerDownRef.current) return;
    const coord = getGridCoord(e.clientX, e.clientY);
    if (!coord) return;

    const [gx, gy] = coord;
    cursorRef.current = [gx, gy];
    const tileKey = `${gx},${gy}`;
    if (lastTouchedTileRef.current !== tileKey) {
      lastTouchedTileRef.current = tileKey;
      onModifyTile(gx, gy, activeTool, isRightClickRef.current);
    }
  };

  const handlePointerUp = () => {
    isPointerDownRef.current = false;
    isRightClickRef.current = false;
    lastTouchedTileRef.current = null;
  };

  // Apply a tool on one tile from the keyboard and tell the live region what happened.
  const placeAt = (x: number, y: number, tool: ToolType, erase: boolean) => {
    const r = onModifyTile(x, y, tool, erase);
    const onBuilding = live.current.buildings.some((b) => b.pos[0] === x && b.pos[1] === y);
    onAnnounce(describePlacement(tool, erase, onBuilding, {
      changed: r.changed,
      before: r.before,
      hadLight: r.hadLight,
      after: r.board.grid[x]?.[y],
      resources: r.board.resources,
    }));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const dir = ARROW_KEYS[e.key];
    const isErase = e.key === 'Delete' || e.key === 'Backspace';
    if (!dir && e.key !== 'Enter' && !isErase) return;
    e.preventDefault();
    e.stopPropagation();
    showCursorRef.current = true;
    const [cx, cy] = cursorRef.current;
    if (dir) {
      const nx = Math.min(cols - 1, Math.max(0, cx + dir[0]));
      const ny = Math.min(rows - 1, Math.max(0, cy + dir[1]));
      const moved = nx !== cx || ny !== cy;
      cursorRef.current = [nx, ny];
      if (e.shiftKey && moved) {
        placeAt(nx, ny, activeTool, false);
      } else {
        const { buildings: liveBuildings, trafficLights } = live.current;
        const b = liveBuildings.find((o) => o.isActive && o.pos[0] === nx && o.pos[1] === ny);
        onAnnounce(describeCell(nx, ny, grid[nx]?.[ny], b, trafficLights.has(`${nx},${ny}`)));
      }
    } else if (isErase) {
      placeAt(cx, cy, activeTool, true);
    } else {
      placeAt(cx, cy, activeTool, false);
    }
  };

  const handleFocus = () => {
    focusedRef.current = true;
    // Focus from a pointer press hides the cursor until a key is pressed.
    showCursorRef.current = !pointerFocusRef.current;
    pointerFocusRef.current = false;
  };

  const handleBlur = () => {
    focusedRef.current = false;
  };

  // One persistent draw loop: reads the latest props and the live engine state from refs.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Ground and roads change only with the board, the size or the set of active buildings: draw them once.
    let cache: {
      img: HTMLCanvasElement;
      grid: TileType[][];
      active: boolean[];
      w: number;
      h: number;
      cols: number;
      rows: number;
      water: GridPosition[];
    } | null = null;

    let animId: number;

    const render = (time: number) => {
      const { cols, rows, grid, showHeatmap, highlightTile, pairs, reduced } = drawProps.current;
      const { buildings, vehicles, trafficLights, congestion: congestionMap, peakBottleneck } = live.current;
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;

      // Ensure crisp high-DPI canvas
      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(rect.height * dpr);
      }

      const tileSize = Math.min(rect.width / cols, rect.height / rows);
      const gridPixelWidth = cols * tileSize;
      const gridPixelHeight = rows * tileSize;
      const offsetX = (rect.width - gridPixelWidth) / 2;
      const offsetY = (rect.height - gridPixelHeight) / 2;

      // Rebuild the static layer when the board, size, dpr or active buildings changed.
      const stale =
        !cache ||
        cache.grid !== grid ||
        cache.cols !== cols ||
        cache.rows !== rows ||
        cache.w !== canvas.width ||
        cache.h !== canvas.height ||
        cache.active.length !== buildings.length ||
        buildings.some((b, i) => cache!.active[i] !== b.isActive);
      if (stale) {
        const img = cache?.img ?? document.createElement('canvas');
        img.width = canvas.width;
        img.height = canvas.height;
        const sctx = img.getContext('2d');
        if (sctx) {
          sctx.scale(dpr, dpr);
          // White page around the play mat
          sctx.fillStyle = '#FFFFFF';
          sctx.fillRect(0, 0, rect.width, rect.height);
          sctx.translate(offsetX, offsetY);
          drawTerrain(sctx, grid, cols, rows, tileSize);
          drawRoads(sctx, grid, buildings, cols, rows, tileSize);
        }
        const water: GridPosition[] = [];
        for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) if (grid[x]?.[y] === 'water') water.push([x, y]);
        cache = { img, grid, active: buildings.map((b) => b.isActive), w: canvas.width, h: canvas.height, cols, rows, water };
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(cache!.img, 0, 0);
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.translate(offsetX, offsetY);
      cache!.water.forEach(([wx, wy]) => drawWave(ctx, wx, wy, tileSize, time, reduced));

      // 5. Draw Traffic Lights
      trafficLights.forEach((tl) => {
        const [tx, ty] = tl.pos;
        const cx = tx * tileSize + tileSize / 2;
        const cy = ty * tileSize + tileSize / 2;

        ctx.save();
        // Traffic light pole base, sized to the tile (10x24 px on a 48 px tile)
        const k = tileSize / 48;
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(cx - 5 * k, cy - 12 * k, 10 * k, 24 * k);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - 5 * k, cy - 12 * k, 10 * k, 24 * k);

        // NS light (top)
        ctx.fillStyle = tl.state === 'NS_GREEN' ? '#22C55E' : '#EF4444';
        ctx.beginPath();
        ctx.arc(cx, cy - 6 * k, 3.5 * k, 0, Math.PI * 2);
        ctx.fill();

        // EW light (bottom)
        ctx.fillStyle = tl.state === 'EW_GREEN' ? '#22C55E' : '#EF4444';
        ctx.beginPath();
        ctx.arc(cx, cy + 6 * k, 3.5 * k, 0, Math.PI * 2);
        ctx.fill();

        // Not colour only: an arrow over the green lamp shows which way is open
        const nsOpen = tl.state === 'NS_GREEN';
        drawDoubleArrow(ctx, cx, nsOpen ? cy - 6 * k : cy + 6 * k, 4.2 * k, nsOpen, k);

        ctx.restore();
      });

      // 6. Draw Congestion Heatmap Overlay (if enabled)
      if (showHeatmap) {
        for (let x = 0; x < cols; x++) {
          for (let y = 0; y < rows; y++) {
            const cong = congestionMap[x]?.[y] || 0;
            if (cong > 0.5) {
              const cx = x * tileSize + tileSize / 2;
              const cy = y * tileSize + tileSize / 2;
              const intensity = Math.min(1.0, cong / 6.0);

              const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, tileSize * 0.7);
              if (intensity > 0.6) {
                gradient.addColorStop(0, `rgba(239, 68, 68, ${0.4 + intensity * 0.4})`); // Red
                gradient.addColorStop(1, 'rgba(239, 68, 68, 0)');
              } else if (intensity > 0.3) {
                gradient.addColorStop(0, `rgba(249, 115, 22, ${0.3 + intensity * 0.3})`); // Orange
                gradient.addColorStop(1, 'rgba(249, 115, 22, 0)');
              } else {
                gradient.addColorStop(0, 'rgba(234, 179, 8, 0.35)'); // Yellow
                gradient.addColorStop(1, 'rgba(234, 179, 8, 0)');
              }

              ctx.fillStyle = gradient;
              ctx.beginPath();
              ctx.arc(cx, cy, tileSize * 0.7, 0, Math.PI * 2);
              ctx.fill();

              // Not colour only: the level (1 yellow, 2 orange, 3 red) as a digit in the corner
              ctx.save();
              ctx.font = 'bold 12px sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.lineJoin = 'round';
              ctx.lineWidth = 3;
              ctx.strokeStyle = '#FFFFFF';
              const level = String(intensity > 0.6 ? 3 : intensity > 0.3 ? 2 : 1);
              ctx.strokeText(level, x * tileSize + tileSize - 8, y * tileSize + 9);
              ctx.fillStyle = '#0F172A';
              ctx.fillText(level, x * tileSize + tileSize - 8, y * tileSize + 9);
              ctx.restore();
            }
          }
        }

      }

      // Pulsing red circle: the report's tile always, the heatmap's peak only while the heatmap is on
      {
        const mark = highlightTile ?? (showHeatmap && peakBottleneck && peakBottleneck.score > 3 ? peakBottleneck.pos : null);
        if (mark) {
          const [bx, by] = mark;
          const bcx = bx * tileSize + tileSize / 2;
          const bcy = by * tileSize + tileSize / 2;

          ctx.save();
          // Pulsing danger circle
          const pulse = reduced ? 0.5 : (Math.sin(time * 0.006) + 1) * 0.5;
          ctx.strokeStyle = '#DC2626';
          ctx.lineWidth = 2.5 + pulse * 2;
          ctx.beginPath();
          ctx.arc(bcx, bcy, tileSize * (0.45 + pulse * 0.15), 0, Math.PI * 2);
          ctx.stroke();

          // Bottleneck badge
          ctx.fillStyle = '#DC2626';
          ctx.beginPath();
          ctx.roundRect(bcx - 36, bcy - tileSize * 0.75, 72, 18, 9);
          ctx.fill();

          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 9px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🚨 가장 막힌 곳', bcx, bcy - tileSize * 0.75 + 9);
          ctx.restore();
        }
      }

      // 7. Draw Vehicles
      vehicles.forEach(vehicle => {
        // Right-hand traffic: draw offset to the right of the heading so opposite flows use two lanes
        const laneOffset = tileSize * 0.18;
        const vx = vehicle.pos.x * tileSize + tileSize / 2 - Math.sin(vehicle.heading) * laneOffset;
        const vy = vehicle.pos.y * tileSize + tileSize / 2 + Math.cos(vehicle.heading) * laneOffset;

        ctx.save();
        ctx.translate(vx, vy);
        ctx.rotate(vehicle.heading);

        const vSize = tileSize * 0.38;

        // Flat darker lower edge (screen-down offset, no blur): drawn before each body
        const lipD = Math.max(2, tileSize * 0.05);
        const lipX = Math.sin(vehicle.heading) * lipD;
        const lipY = Math.cos(vehicle.heading) * lipD;
        const lip = (x: number, y: number, w: number, h: number, r: number, color: string) => {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.roundRect(x + lipX, y + lipY, w, h, r);
          ctx.fill();
        };

        if (vehicle.type === 'bus') {
          // Bus rendering (longer body)
          lip(-vSize * 0.85, -vSize * 0.4, vSize * 1.7, vSize * 0.8, 4, '#047857');
          ctx.fillStyle = '#10B981'; // Eco green
          ctx.beginPath();
          ctx.roundRect(-vSize * 0.85, -vSize * 0.4, vSize * 1.7, vSize * 0.8, 4);
          ctx.fill();
          ctx.strokeStyle = '#047857';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Windows
          ctx.fillStyle = '#E0F2FE';
          [-vSize * 0.5, -vSize * 0.1, vSize * 0.3].forEach(wx => {
            ctx.fillRect(wx, -vSize * 0.32, vSize * 0.28, vSize * 0.64);
          });

          // Headlights
          ctx.fillStyle = '#FEF08A';
          ctx.fillRect(vSize * 0.85 - 2, -vSize * 0.3, 3, 4);
          ctx.fillRect(vSize * 0.85 - 2, vSize * 0.3 - 4, 3, 4);

          // Load number: units carried while outbound
          if (!vehicle.isReturn && (vehicle.passengers ?? 0) > 0) {
            ctx.rotate(-vehicle.heading); // keep the digit upright
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(0, 0, tileSize * 0.14, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#064E3B';
            ctx.font = `bold ${Math.floor(tileSize * 0.22)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(vehicle.passengers), 0, 0);
            ctx.rotate(vehicle.heading);
          }

        } else if (vehicle.type === 'firetruck') {
          // Fire truck rendering
          lip(-vSize * 0.75, -vSize * 0.4, vSize * 1.5, vSize * 0.8, 3, '#991B1B');
          ctx.fillStyle = '#EF4444'; // Red
          ctx.beginPath();
          ctx.roundRect(-vSize * 0.75, -vSize * 0.4, vSize * 1.5, vSize * 0.8, 3);
          ctx.fill();
          ctx.strokeStyle = '#B91C1C';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // White ladder on top
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-vSize * 0.5, 0);
          ctx.lineTo(vSize * 0.2, 0);
          ctx.stroke();

          // Flashing emergency siren
          // (toggles every 250 ms = 2 Hz at most; static blue when motion is reduced)
          const sirenFlash = reduced || Math.floor(time / 250) % 2 === 0;
          ctx.fillStyle = sirenFlash ? '#3B82F6' : '#EF4444';
          ctx.beginPath();
          ctx.arc(vSize * 0.35, 0, 4, 0, Math.PI * 2);
          ctx.fill();

        } else {
          // Standard Passenger Car or Delivery Truck
          lip(-vSize * 0.6, -vSize * 0.38, vSize * 1.2, vSize * 0.76, 4, shade(vehicle.color, 0.65));
          ctx.fillStyle = vehicle.color;
          ctx.beginPath();
          ctx.roundRect(-vSize * 0.6, -vSize * 0.38, vSize * 1.2, vSize * 0.76, 4);
          ctx.fill();
          ctx.strokeStyle = '#1E293B';
          ctx.lineWidth = 1;
          ctx.stroke();

          // Windshield
          ctx.fillStyle = '#E0F2FE';
          ctx.beginPath();
          ctx.roundRect(vSize * 0.1, -vSize * 0.28, vSize * 0.3, vSize * 0.56, 2);
          ctx.fill();

          // Wheels
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(-vSize * 0.45, -vSize * 0.46, 5, 3);
          ctx.fillRect(-vSize * 0.45, vSize * 0.46 - 3, 5, 3);
          ctx.fillRect(vSize * 0.25, -vSize * 0.46, 5, 3);
          ctx.fillRect(vSize * 0.25, vSize * 0.46 - 3, 5, 3);

          // Headlights
          ctx.fillStyle = '#FEF08A';
          ctx.fillRect(vSize * 0.6 - 1, -vSize * 0.3, 2, 3);
          ctx.fillRect(vSize * 0.6 - 1, vSize * 0.3 - 3, 2, 3);
        }

        // Exhaust smoke puff when moving or idling in traffic
        if (vehicle.state === 'waiting') {
          // Darker exhaust puff for idle congestion
          ctx.fillStyle = 'rgba(100, 116, 139, 0.4)';
          ctx.beginPath();
          ctx.arc(-vSize * 0.8, reduced ? 0 : Math.sin(time * 0.01) * 3, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      });

      // 8. Draw Buildings & Demand Pins
      buildings.forEach(building => {
        const [bx, by] = building.pos;
        const px = bx * tileSize;
        const py = by * tileSize;
        const cx = px + tileSize / 2;
        const cy = py + tileSize / 2;

        // Upcoming building: drawn faintly (outline, icon, pair badge) so kids can plan ahead
        if (!building.isActive) {
          ctx.save();
          ctx.globalAlpha = 0.3;
          ctx.strokeStyle = building.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(px + 4, py + 4, tileSize - 8, tileSize - 8, 8);
          ctx.stroke();
          ctx.font = `${Math.floor(tileSize * 0.36)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(building.icon, cx, cy + tileSize * 0.1);
          if (tileSize >= 40) {
            ctx.fillStyle = '#1E293B';
            ctx.font = `bold ${Math.max(10, Math.floor(tileSize * 0.15))}px sans-serif`;
            ctx.fillText('곧 생겨요', cx, py + tileSize - 2);
          }
          const soon = pairs.get(building.id);
          if (soon) {
            ctx.fillStyle = '#0F172A';
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(px + 10, py + 10, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 12px sans-serif';
            ctx.fillText(String(soon.num), px + 10, py + 10.5);
          }
          ctx.restore();
          return;
        }

        ctx.save();

        // Toy-block side face: a darker copy of the colour, offset down (no blur), scales with the tile
        const depth = Math.max(3, Math.round(tileSize / 48 * 5));
        ctx.fillStyle = shade(building.color, 0.7);
        ctx.beginPath();
        ctx.roundRect(px + 4, py + 4 + depth, tileSize - 8, tileSize - 8, 8);
        ctx.fill();

        // Building body
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(px + 4, py + 4, tileSize - 8, tileSize - 8, 8);
        ctx.fill();

        // Colored building roof accent
        ctx.fillStyle = building.color;
        ctx.beginPath();
        ctx.roundRect(px + 4, py + 4, tileSize - 8, tileSize * 0.28, [8, 8, 0, 0]);
        ctx.fill();

        // Building border
        ctx.strokeStyle = building.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(px + 4, py + 4, tileSize - 8, tileSize - 8, 8);
        ctx.stroke();

        // Building Icon Emoji
        ctx.font = `${Math.floor(tileSize * 0.36)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(building.icon, cx, cy + tileSize * 0.1);

        // Building name: at least 10px, or left out on tiles too small to read it (the icon stays)
        if (tileSize >= 40) {
          ctx.font = `bold ${Math.max(10, Math.floor(tileSize * 0.15))}px sans-serif`;
          // White halo keeps the name readable over the block's darker side face and grid lines
          ctx.lineJoin = 'round';
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#ffffff';
          ctx.strokeText(building.name, cx, py + tileSize - 2);
          ctx.fillStyle = '#1E293B';
          ctx.fillText(building.name, cx, py + tileSize - 2);
        }

        // Pair number badge (top-left): the same number marks the producer and its consumers
        const pair = pairs.get(building.id);
        if (pair) {
          ctx.fillStyle = '#0F172A';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px + 10, py + 10, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(pair.num), px + 10, py + 10.5);
        }

        // 9. Draw Demand Pins on Consumer Buildings
        if (building.type === 'consumer' || building.type === 'hub') {
          const pinCount = building.demandCount;
          if (pinCount > 0) {
            const bounce = reduced ? 0 : Math.sin(time * 0.005 + bx) * 2;
            const pinY = py - 6 + bounce;

            // Pin balloon container
            const pinWidth = Math.max(22, 16 + pinCount * 4);
            const pinHeight = 18;

            ctx.fillStyle = building.color;
            ctx.beginPath();
            ctx.roundRect(cx - pinWidth / 2, pinY - pinHeight, pinWidth, pinHeight, 9);
            ctx.fill();

            // Pin pointer tail
            ctx.beginPath();
            ctx.moveTo(cx - 4, pinY);
            ctx.lineTo(cx + 4, pinY);
            ctx.lineTo(cx, pinY + 5);
            ctx.closePath();
            ctx.fill();

            // Text inside the pin (white or dark, whichever contrasts more with the building colour)
            ctx.fillStyle = bestTextColor(building.color);
            ctx.font = 'bold 11px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(`● ${pinCount}`, cx, pinY - pinHeight / 2);
          }

          // 10. Overload Warning Ring (Timer to Traffic Paralysis)
          if (building.overloadTime > 0) {
            const overloadRatio = Math.min(1.0, building.overloadTime / 15.0);
            const ringRadius = tileSize * 0.48;

            // Warning background ring
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.25)';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
            ctx.stroke();

            // Danger progress ring filling up
            ctx.strokeStyle = '#DC2626';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(
              cx, 
              cy, 
              ringRadius, 
              -Math.PI / 2, 
              -Math.PI / 2 + overloadRatio * Math.PI * 2
            );
            ctx.stroke();

            // Pulsing exclamation alert icon when high overload
            if (overloadRatio > 0.4) {
              const alertFlash = reduced ? 1 : (Math.sin(time * 0.01) + 1) * 0.5;
              ctx.fillStyle = `rgba(220, 38, 38, ${0.7 + alertFlash * 0.3})`;
              ctx.beginPath();
              ctx.arc(cx + tileSize * 0.35, py + 2, 8, 0, Math.PI * 2);
              ctx.fill();

              ctx.fillStyle = '#FFFFFF';
              ctx.font = 'bold 10px sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('!', cx + tileSize * 0.35, py + 2);
            }
          }
        }

        ctx.restore();
      });

      // Keyboard cursor: dark outline with a white inner line
      if (focusedRef.current && showCursorRef.current) {
        const [kx, ky] = cursorRef.current;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 3;
        ctx.strokeRect(kx * tileSize + 1.5, ky * tileSize + 1.5, tileSize - 3, tileSize - 3);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1;
        ctx.strokeRect(kx * tileSize + 3.5, ky * tileSize + 3.5, tileSize - 7, tileSize - 7);
      }

      ctx.restore(); // dpr scale + offset

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [live]);

  return (
    <div
      ref={boardElRef}
      data-board
      tabIndex={0}
      role="application"
      aria-roledescription="도로 그리기 판"
      aria-label="도로 그리기 판. 화살표로 칸을 옮기고, Enter로 지금 도구를 써요. Shift와 화살표를 함께 누르면 길을 이어 그려요. Delete는 지워요."
      aria-describedby="board-summary"
      onKeyDown={handleKeyDown}
      onFocus={handleFocus}
      onBlur={handleBlur}
      className="relative w-full h-full flex items-center justify-center select-none overflow-hidden touch-none focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[#1cb0f6]"
    >
      <p id="board-summary" className="sr-only">{summary}</p>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="w-full h-full cursor-crosshair block"
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      />
    </div>
  );
};

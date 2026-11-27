import React, { useRef, useEffect, useState, useCallback, startTransition } from 'react';
import { AreaData, CharacterState, FlyingPiece, Point, StageDefinition } from '../types/game';
import {
  calculateCentroid,
  calculatePolygonArea,
  checkIntersection,
  cutPolygon,
  transformPolygon,
  localToWorld,
  worldToLocal,
  createSquare,
  createCircle,
  createRoundedRect,
  formatAsFraction,
} from '../utils/geometry';
import { judgeFraction, judgeSilhouette } from '../utils/judge';
import { sounds } from '../utils/audio';
import confetti from 'canvas-confetti';

// Main-thread confetti: the default instance uses a blob: Worker, which the game CSP blocks.
let celebrate: confetti.CreateTypes | null = null;
function fireConfetti() {
  try {
    celebrate ??= confetti.create(undefined, { resize: true, useWorker: false });
    void celebrate({
      particleCount: 120,
      spread: 80,
      origin: { y: 0.6 },
      colors: ['#FF6B6B', '#4DABF7', '#FFD43B', '#51CF66'],
      disableForReducedMotion: true,
    });
  } catch {
    /* a decoration only: never let it stop the stage from counting */
  }
}

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

type CharId = 'nemoni' | 'semoni';

interface GameCanvasProps {
  stage: StageDefinition;
  showGrid: boolean;
  showProtractor: boolean;
  snapAngle: number; // 0 (free), 15, 45, 90
  onStageComplete: (stageId: string) => void;
  onAreaUpdate: (data: AreaData) => void;
  activeCharId: CharId;
  setActiveCharId: (id: CharId) => void;
  /** False while a window is open over the board, the teacher paused or ended the run. */
  inputEnabled: boolean;
}

const CANVAS_WIDTH = 960;
const CANVAS_HEIGHT = 600;
/** Keyboard and drag keep the centre this far from the edges. */
const EDGE = 60;
const MOVE_STEP = 8;
/** Rotation step for keys and buttons when the snap is off. */
const FREE_ROTATE_STEP = 5;
const NAMES: Record<CharId, string> = { nemoni: '네모니', semoni: '세모니' };

function makeCharacter(id: CharId, stage: StageDefinition): CharacterState {
  const start = id === 'nemoni' ? stage.nemoniStart : stage.semoniStart;
  const shape = start.shape ?? (id === 'nemoni' ? 'roundSquare' : 'circle');
  const basePoly = shape === 'circle' ? createCircle(70) : shape === 'square' ? createSquare(140) : createRoundedRect(140, 140, 24);
  const area = calculatePolygonArea(basePoly);
  return {
    id,
    name: NAMES[id],
    color:
      id === 'nemoni'
        ? { fill: '#FF6B6B', stroke: '#C92A2A', inner: '#FFA8A8', shadow: 'rgba(201, 42, 42, 0.25)', eye: '#212529' }
        : { fill: '#4DABF7', stroke: '#1864AB', inner: '#A5D8FF', shadow: 'rgba(24, 100, 171, 0.25)', eye: '#212529' },
    position: { x: start.x, y: start.y },
    rotation: start.rotation,
    polygon: basePoly,
    initialPolygon: basePoly,
    initialArea: area,
    currentArea: area,
    history: [basePoly],
    expression: 'idle',
  };
}

function worldOf(c: CharacterState): Point[] {
  return transformPolygon(c.polygon, c.position, c.rotation);
}

function pointInPolygon(p: Point, poly: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function clampPos(x: number, y: number) {
  return {
    x: Math.max(EDGE, Math.min(CANVAS_WIDTH - EDGE, x)),
    y: Math.max(EDGE, Math.min(CANVAS_HEIGHT - EDGE, y)),
  };
}

const CUT_REFUSED: Record<string, string> = {
  'no-overlap': '두 도형이 겹쳐있지 않아요! 먼저 몸을 겹쳐주세요.',
  vanish: '도형이 완전히 잘려 사라질 수 없어요!',
  'too-small': '더 이상 자르면 너무 작아져요! (최소 크기 10% 유지)',
  hole: '가운데에 구멍을 낼 수는 없어요. 가장자리에 겹쳐서 잘라 보세요.',
  error: '지금은 자를 수 없어요. 조금 옮겨서 다시 해 보세요.',
};

/** Work out the HUD data and whether the stage is cleared. */
function evaluate(stage: StageDefinition, nemoni: CharacterState, semoni: CharacterState): AreaData {
  const nemoniRatio = nemoni.currentArea / nemoni.initialArea;
  const semoniRatio = semoni.currentArea / semoni.initialArea;
  if (stage.type === 'fraction_scale' && stage.fractionGoal) {
    const goal = stage.fractionGoal;
    const scale = goal.scalePosition;
    // The body that is left, not the original centre: after a cut they can be 35 px apart.
    const c = localToWorld(calculateCentroid(nemoni.polygon), nemoni.position, nemoni.rotation);
    const onScale = c[0] >= scale.x - scale.width / 2 && c[0] <= scale.x + scale.width / 2 && Math.abs(c[1] - (scale.y - 60)) < 70;
    const ratioOk = judgeFraction(nemoniRatio, goal.targetNumerator / goal.targetDenominator, goal.tolerance);
    return {
      nemoniRatio,
      semoniRatio,
      kind: 'fraction',
      fill: 0,
      overflow: 0,
      onScale,
      isSuccess: ratioOk && onScale,
      reason: !ratioOk ? 'ratio' : !onScale ? 'off-scale' : 'ok',
    };
  }
  if (stage.targetSilhouette) {
    const t = stage.targetSilhouette;
    const target = transformPolygon(t.polygon, t.position, t.rotation);
    const a = judgeSilhouette(worldOf(nemoni), target);
    const b = judgeSilhouette(worldOf(semoni), target);
    const score = (j: typeof a) => (j.pass ? 10 : 0) + j.fill - j.overflow;
    const best = score(b) > score(a) ? b : a;
    return { nemoniRatio, semoniRatio, kind: 'silhouette', fill: best.fill, overflow: best.overflow, onScale: false, isSuccess: best.pass, reason: best.reason };
  }
  return { nemoniRatio, semoniRatio, kind: 'silhouette', fill: 0, overflow: 0, onScale: false, isSuccess: false, reason: 'fill' };
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  stage,
  showGrid,
  showProtractor,
  snapAngle,
  onStageComplete,
  onAreaUpdate,
  activeCharId,
  setActiveCharId,
  inputEnabled,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // The board is re-mounted (key) for every stage and every restart, so the initial state is the stage start.
  const [nemoni, setNemoni] = useState<CharacterState>(() => makeCharacter('nemoni', stage));
  const [semoni, setSemoni] = useState<CharacterState>(() => makeCharacter('semoni', stage));
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [announce, setAnnounce] = useState('');

  const flyingRef = useRef<FlyingPiece[]>([]);
  const overlapRef = useRef<Point[][]>([]);
  const dirtyRef = useRef(true);
  const timersRef = useRef<number[]>([]);
  const reducedMotion = useRef(prefersReducedMotion());
  const later = useCallback((fn: () => void, ms: number) => {
    timersRef.current.push(window.setTimeout(fn, ms));
  }, []);
  useEffect(() => () => timersRef.current.forEach((t) => window.clearTimeout(t)), []);

  const dragRef = useRef<{
    pointerId: number | null;
    charId: CharId | null;
    startMouse: { x: number; y: number };
    startCharPos: { x: number; y: number };
  }>({ pointerId: null, charId: null, startMouse: { x: 0, y: 0 }, startCharPos: { x: 0, y: 0 } });

  const showToast = useCallback(
    (msg: string) => {
      setToastMessage(msg);
      setAnnounce(msg);
      later(() => setToastMessage((current) => (current === msg ? null : current)), 2500);
    },
    [later],
  );

  const setterOf = (id: CharId) => (id === 'nemoni' ? setNemoni : setSemoni);
  const canAct = inputEnabled && !isCompleted;

  // ---- Evaluation: only when a shape moves or changes (not every frame) ----
  const completedRef = useRef(false);
  const lastReportRef = useRef('');
  useEffect(() => {
    overlapRef.current = checkIntersection(worldOf(nemoni), worldOf(semoni)) ?? [];
    dirtyRef.current = true;
    if (completedRef.current) return;
    const data = evaluate(stage, nemoni, semoni);
    // Tell the HUD only when what it shows changes, and as a non-urgent update: each key press otherwise
    // chains a synchronous HUD render onto the board render, and React stops after 50 nested updates.
    const shown = [Math.round(data.nemoniRatio * 1000), Math.round(data.fill * 100), Math.round(data.overflow * 100), data.reason, data.onScale, data.isSuccess].join();
    if (shown !== lastReportRef.current) {
      lastReportRef.current = shown;
      startTransition(() => onAreaUpdate(data));
    }
    if (data.isSuccess) {
      completedRef.current = true;
      setIsCompleted(true);
      setAnnounce(`${stage.title} 성공! ${stage.summaryCard.title}`);
      sounds.playSnapSound();
      sounds.playSuccessFanfare();
      fireConfetti();
      // Not cleared on unmount on purpose: closing the clear window early must still count the stage.
      window.setTimeout(() => onStageComplete(stage.id), 1200);
    }
    // onAreaUpdate / onStageComplete are read when a shape changes; they need not trigger a re-check.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nemoni, semoni, stage]);

  useEffect(() => {
    dirtyRef.current = true;
  }, [showGrid, showProtractor, snapAngle, activeCharId]);

  // ---- Actions ----
  const performCut = useCallback(() => {
    if (!canAct) return;
    const targetId = activeCharId;
    const target = targetId === 'nemoni' ? nemoni : semoni;
    const cutter = targetId === 'nemoni' ? semoni : nemoni;
    const r = cutPolygon(worldOf(target), worldOf(cutter), target.initialArea * 0.1);
    if (r.status !== 'ok') {
      if (r.status === 'too-small') sounds.playPopSound();
      showToast(CUT_REFUSED[r.status]);
      return;
    }
    sounds.playSnipSound();
    const newLocal = r.main.map((p) => worldToLocal(p, target.position, target.rotation));
    if (r.severed.length > 0) {
      sounds.playPopSound();
      if (!reducedMotion.current) {
        flyingRef.current.push(
          ...r.severed.map((poly, idx) => {
            const c = calculateCentroid(poly);
            const angle = Math.random() * Math.PI * 2;
            const speed = 2 + Math.random() * 4;
            return {
              id: `flying-${Date.now()}-${idx}`,
              polygon: poly,
              color: target.color.fill,
              stroke: target.color.stroke,
              position: { x: c[0], y: c[1] },
              velocity: { x: Math.cos(angle) * speed, y: -Math.abs(Math.sin(angle) * speed) - 2 },
              rotation: 0,
              angularVelocity: (Math.random() - 0.5) * 8,
              opacity: 1,
              life: 1,
            };
          }),
        );
      }
    }
    const setter = setterOf(targetId);
    setter((prev) => ({ ...prev, polygon: newLocal, currentArea: r.area, history: [...prev.history, newLocal], expression: 'surprised' }));
    later(() => setter((prev) => ({ ...prev, expression: 'happy' })), 600);
    setAnnounce(`${NAMES[targetId]}를 잘랐어요. 남은 넓이 ${formatAsFraction(r.area / target.initialArea).fractionText} (${Math.round((r.area / target.initialArea) * 100)}%)`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCharId, canAct, nemoni, semoni, showToast, later]);

  const performReset = useCallback(() => {
    if (!canAct) return;
    sounds.playResetSound();
    setterOf(activeCharId)((prev) => ({ ...prev, polygon: prev.initialPolygon, currentArea: prev.initialArea, history: [prev.initialPolygon], expression: 'idle' }));
    showToast('원래 모양으로 복원되었습니다!');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCharId, canAct, showToast]);

  const performUndo = useCallback(() => {
    if (!canAct) return;
    const cur = activeCharId === 'nemoni' ? nemoni : semoni;
    if (cur.history.length <= 1) {
      showToast('더 이상 되돌릴 수 없어요.');
      return;
    }
    sounds.playResetSound();
    const newHistory = cur.history.slice(0, -1);
    const prevPoly = newHistory[newHistory.length - 1];
    setterOf(activeCharId)((prev) => ({ ...prev, polygon: prevPoly, currentArea: calculatePolygonArea(prevPoly), history: newHistory, expression: 'idle' }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCharId, canAct, nemoni, semoni, showToast]);

  const moveActive = useCallback(
    (dx: number, dy: number) => {
      if (!canAct) return;
      setterOf(activeCharId)((prev) => ({ ...prev, position: clampPos(prev.position.x + dx, prev.position.y + dy) }));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeCharId, canAct],
  );

  const rotateActive = useCallback(
    (direction: 1 | -1) => {
      if (!canAct) return;
      const step = snapAngle > 0 ? snapAngle : FREE_ROTATE_STEP;
      setterOf(activeCharId)((prev) => {
        let rot = prev.rotation + direction * step;
        if (snapAngle > 0) rot = Math.round(rot / snapAngle) * snapAngle;
        rot = ((rot % 360) + 360) % 360;
        return { ...prev, rotation: rot };
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeCharId, canAct, snapAngle],
  );

  const selectChar = useCallback(
    (id: CharId) => {
      if (!inputEnabled) return;
      setActiveCharId(id);
      sounds.playClickSound();
      setAnnounce(`${NAMES[id]}를 조작해요. 자르기를 누르면 ${NAMES[id]}가 잘려요.`);
    },
    [inputEnabled, setActiveCharId],
  );

  // ---- Keyboard ----
  // Tab is left to the browser (moving focus), and Space/Enter on a focused button press that button.
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => undefined);
  keyRef.current = (e: KeyboardEvent) => {
    if (!inputEnabled) return;
    const target = e.target instanceof HTMLElement ? e.target : null;
    if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'z' || e.key === 'Z')) {
        if (!e.repeat) performUndo();
        e.preventDefault();
      }
      return; // Ctrl+R and other browser shortcuts stay with the browser
    }
    const onControl = !!target?.closest('button, a, [role="button"]');
    if (onControl && (e.key === ' ' || e.key === 'Enter')) return;
    // Holding a key repeats moves and turns, but not cuts, resets or character switches.
    if (e.repeat && !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'a', 'A', 'd', 'D', 'w', 'W', 's', 'S', 'q', 'Q', 'e', 'E'].includes(e.key)) {
      if (e.key === ' ') e.preventDefault();
      return;
    }
    const handled = () => e.preventDefault();
    switch (e.key) {
      case 'ArrowLeft': case 'a': case 'A': moveActive(-MOVE_STEP, 0); handled(); break;
      case 'ArrowRight': case 'd': case 'D': moveActive(MOVE_STEP, 0); handled(); break;
      case 'ArrowUp': case 'w': case 'W': moveActive(0, -MOVE_STEP); handled(); break;
      case 'ArrowDown': case 's': case 'S': moveActive(0, MOVE_STEP); handled(); break;
      case 'q': case 'Q': rotateActive(-1); handled(); break;
      case 'e': case 'E': rotateActive(1); handled(); break;
      case '1': selectChar('nemoni'); handled(); break;
      case '2': selectChar('semoni'); handled(); break;
      case ' ': case 'f': case 'F': performCut(); handled(); break;
      case 'r': case 'R': performReset(); handled(); break;
    }
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ---- Pointer: one finger drags one character; other fingers are ignored ----
  const toBoard = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) * CANVAS_WIDTH) / rect.width, y: ((e.clientY - rect.top) * CANVAS_HEIGHT) / rect.height };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canAct || dragRef.current.pointerId !== null) return;
    const m = toBoard(e);
    const p: Point = [m.x, m.y];
    // Semoni is drawn on top, so it wins where they overlap.
    let hit: CharId | null = pointInPolygon(p, worldOf(semoni)) ? 'semoni' : pointInPolygon(p, worldOf(nemoni)) ? 'nemoni' : null;
    if (!hit) {
      const near = (c: CharacterState) => Math.min(...worldOf(c).map(([x, y]) => Math.hypot(x - m.x, y - m.y)));
      const dn = near(nemoni);
      const ds = near(semoni);
      if (Math.min(dn, ds) < 20) hit = ds < dn ? 'semoni' : 'nemoni';
    }
    if (!hit) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      return; // without capture a release outside the board would leave the drag stuck
    }
    if (hit !== activeCharId) setActiveCharId(hit);
    const c = hit === 'nemoni' ? nemoni : semoni;
    dragRef.current = { pointerId: e.pointerId, charId: hit, startMouse: m, startCharPos: { ...c.position } };
    sounds.playClickSound();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (d.pointerId !== e.pointerId || !d.charId) return;
    if (!canAct) return;
    const m = toBoard(e);
    const pos = clampPos(d.startCharPos.x + m.x - d.startMouse.x, d.startCharPos.y + m.y - d.startMouse.y);
    setterOf(d.charId)((prev) => ({ ...prev, position: pos }));
  };

  const endDrag = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current.pointerId !== e.pointerId) return;
    dragRef.current = { ...dragRef.current, pointerId: null, charId: null };
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  // ---- Drawing: one loop for the life of the board; draws only when something changed ----
  const drawState = useRef({ nemoni, semoni, stage, showGrid, showProtractor, snapAngle, activeCharId });
  drawState.current = { nemoni, semoni, stage, showGrid, showProtractor, snapAngle, activeCharId };
  useEffect(() => {
    dirtyRef.current = true;
  }, [nemoni, semoni]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Backing store follows the shown size and the screen density (sharp on tablets and TVs).
    let scale = 1;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const next = Math.max(1, Math.min(3, (rect.width * dpr) / CANVAS_WIDTH));
      if (Math.abs(next - scale) > 0.05 || canvas.width !== Math.round(CANVAS_WIDTH * next)) {
        scale = next;
        canvas.width = Math.round(CANVAS_WIDTH * scale);
        canvas.height = Math.round(CANVAS_HEIGHT * scale);
        dirtyRef.current = true;
      }
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    let animId = 0;
    const frame = () => {
      animId = requestAnimationFrame(frame);
      const pieces = flyingRef.current;
      if (!dirtyRef.current && pieces.length === 0) return;
      dirtyRef.current = false;
      if (pieces.length > 0) {
        flyingRef.current = pieces
          .map((piece) => ({
            ...piece,
            position: { x: piece.position.x + piece.velocity.x, y: piece.position.y + piece.velocity.y },
            velocity: { x: piece.velocity.x * 0.98, y: piece.velocity.y + 0.25 },
            rotation: piece.rotation + piece.angularVelocity,
            life: piece.life - 0.02,
            opacity: Math.max(0, piece.life),
          }))
          .filter((p) => p.life > 0);
        if (flyingRef.current.length === 0) dirtyRef.current = true; // one more frame to clear the last piece
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const s = drawState.current;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      drawBackgroundGrid(ctx, s.showGrid);
      drawStageElements(ctx, s.stage);
      drawOverlapPreview(ctx, overlapRef.current);
      drawCharacter(ctx, s.nemoni, s.activeCharId === 'nemoni');
      drawCharacter(ctx, s.semoni, s.activeCharId === 'semoni');
      if (s.showProtractor) {
        const c = s.activeCharId === 'nemoni' ? s.nemoni : s.semoni;
        drawProtractor(ctx, c.position, c.rotation);
      }
      drawFlyingPieces(ctx, flyingRef.current);
    };
    animId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(animId);
      ro?.disconnect();
    };
  }, []);

  // ---- Controls shared by the on-board overlay (tablets and up) and the stacked layout (phones) ----
  const activeName = NAMES[activeCharId];
  // Mouse clicks do not take focus, so Space keeps meaning "cut" afterwards; keyboard focus still works.
  const noFocusOnClick = (e: React.MouseEvent) => e.preventDefault();

  const instruction = (
    <>
      <div className="text-xs font-bold text-indigo-700 mb-0.5">{stage.curriculumTopic}</div>
      <div className="text-sm font-bold text-slate-800 leading-snug">{stage.instruction}</div>
    </>
  );

  const switcher = (
    <div role="group" aria-label="조작할 캐릭터" className="flex items-center bg-white/90 backdrop-blur-md p-1.5 rounded-2xl shadow-md border border-slate-200 gap-1.5">
      {(['nemoni', 'semoni'] as const).map((id, i) => (
        <button
          key={id}
          onMouseDown={noFocusOnClick}
          onClick={() => selectChar(id)}
          aria-pressed={activeCharId === id}
          className={`px-3 py-1.5 rounded-xl text-xs font-black whitespace-nowrap transition-all flex items-center gap-1.5 ${
            activeCharId === id
              ? `${id === 'nemoni' ? 'bg-red-600' : 'bg-sky-700'} text-white shadow-sm scale-105`
              : 'text-slate-700 hover:bg-slate-100'
          }`}
          title={`${NAMES[id]} 조작 (${i + 1} 키)`}
        >
          <span className={`w-2.5 h-2.5 ${id === 'nemoni' ? 'rounded-sm' : 'rounded-full'} bg-current opacity-80 inline-block`} />
          {NAMES[id]} 조작 ({i + 1})
        </button>
      ))}
    </div>
  );

  const toolbar = (
    <div role="toolbar" aria-label="자르기와 회전" className="flex items-center gap-1 sm:gap-2 whitespace-nowrap bg-white/95 backdrop-blur-md px-2 sm:px-4 py-2 rounded-2xl shadow-xl border border-slate-200">
      <button
        onMouseDown={noFocusOnClick}
        onClick={() => rotateActive(-1)}
        className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs flex items-center gap-1 active:scale-95 transition-all"
        title={`반시계방향 ${snapAngle > 0 ? snapAngle : FREE_ROTATE_STEP}° 회전 (Q)`}
      >
        <span aria-hidden="true">↶</span> 좌회전
      </button>
      <button
        onMouseDown={noFocusOnClick}
        onClick={() => performCut()}
        className="px-3 sm:px-5 py-2.5 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white rounded-xl font-black text-sm shadow-md flex items-center gap-1.5 active:scale-95 transition-all"
        title={`${activeName}에서 겹친 부분을 잘라 내요 (스페이스바)`}
      >
        <span aria-hidden="true" className="text-base">✂️</span> {activeName} 자르기
      </button>
      <button
        onMouseDown={noFocusOnClick}
        onClick={() => rotateActive(1)}
        className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs flex items-center gap-1 active:scale-95 transition-all"
        title={`시계방향 ${snapAngle > 0 ? snapAngle : FREE_ROTATE_STEP}° 회전 (E)`}
      >
        우회전 <span aria-hidden="true">↷</span>
      </button>
      <div className="hidden sm:block w-px h-6 bg-slate-200 mx-1" />
      <button
        onMouseDown={noFocusOnClick}
        onClick={() => performReset()}
        className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs flex items-center gap-1 active:scale-95 transition-all"
        title="원래 모양으로 복원 (R)"
      >
        ↺ 복원
      </button>
    </div>
  );

  return (
    <div className="relative w-full flex flex-col items-center select-none p-2 gap-2">
      {/* The column is as wide as the board (the board's width is capped by the screen height), and it is a
          size container: the instruction card and the buttons sit on the board only when the board itself
          is at least 42rem wide. On a small board (phones, also phones held sideways) they go above and below
          it, so they never cover it. */}
      <div className="@container w-full max-w-[max(320px,min(60rem,calc((100dvh-17.5rem)*1.6)))] flex flex-col gap-2">
        <div className="@2xl:hidden w-full flex flex-col gap-2">
          <div className="bg-white px-3 py-2 rounded-xl shadow-sm border border-slate-200">{instruction}</div>
          <div className="flex justify-center">{switcher}</div>
        </div>

        <div className="relative w-full aspect-[960/600] rounded-2xl overflow-hidden shadow-2xl border-4 border-slate-300 bg-white">
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            role="img"
            aria-label={`${stage.title} 놀이판. 네모니와 세모니를 겹쳐 자르고 목표에 맞추는 곳이에요.`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onLostPointerCapture={endDrag}
            className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
          />

          {toastMessage && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-amber-700 text-white px-5 py-2.5 rounded-full shadow-lg font-bold text-sm tracking-wide flex items-center gap-2 motion-safe:animate-bounce max-w-[90%]">
              <span aria-hidden="true">✂️</span>
              <span>{toastMessage}</span>
            </div>
          )}

          <div className="hidden @2xl:block absolute top-4 left-4 bg-white/90 backdrop-blur-md px-4 py-2 rounded-xl shadow-md border border-slate-200 pointer-events-none max-w-sm">
            {instruction}
          </div>
          <div className="hidden @2xl:block absolute top-4 right-4">{switcher}</div>
          <div className="hidden @2xl:block absolute bottom-4 left-1/2 -translate-x-1/2">{toolbar}</div>
        </div>

        <div className="@2xl:hidden flex justify-center w-full">{toolbar}</div>
      </div>

      {/* Screen readers: what just happened (cuts, refusals, clear) */}
      <div className="sr-only" aria-live="polite" role="status">
        {announce}
      </div>
    </div>
  );
};

// ----------------------------------------------------
// Canvas Helper Drawing Functions
// ----------------------------------------------------

function drawBackgroundGrid(ctx: CanvasRenderingContext2D, showGrid: boolean) {
  ctx.fillStyle = '#FAFCFF';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const step = 40;
  ctx.lineWidth = 1;

  if (showGrid) {
    ctx.strokeStyle = '#E2E8F0';
    for (let x = 0; x <= CANVAS_WIDTH; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CANVAS_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y <= CANVAS_HEIGHT; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#64748B';
    ctx.font = '12px sans-serif';
    for (let x = step * 4; x < CANVAS_WIDTH; x += step * 4) {
      ctx.fillText(`${x / step}칸`, x + 3, 14);
    }
  } else {
    ctx.fillStyle = '#CBD5E1';
    for (let x = step; x < CANVAS_WIDTH; x += step) {
      for (let y = step; y < CANVAS_HEIGHT; y += step) {
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
    }
  }
}

function tracePolygon(ctx: CanvasRenderingContext2D, poly: Point[]) {
  ctx.beginPath();
  poly.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
}

function drawStageElements(ctx: CanvasRenderingContext2D, stage: StageDefinition) {
  // Fraction picture: the whole, split into equal parts (dashed), behind the target.
  if (stage.fractionWhole) {
    const w = stage.fractionWhole;
    const half = w.size / 2;
    ctx.save();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.strokeRect(w.x - half, w.y - half, w.size, w.size);
    for (let c = 1; c < w.cols; c++) {
      const x = w.x - half + (w.size * c) / w.cols;
      ctx.beginPath();
      ctx.moveTo(x, w.y - half);
      ctx.lineTo(x, w.y + half);
      ctx.stroke();
    }
    for (let r = 1; r < w.rows; r++) {
      const y = w.y - half + (w.size * r) / w.rows;
      ctx.beginPath();
      ctx.moveTo(w.x - half, y);
      ctx.lineTo(w.x + half, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`전체 = ${w.rows * w.cols}조각`, w.x, w.y + half + 18);
    ctx.restore();
  }

  // Line symmetry: the given left wing is the target mirrored over the axis.
  if (stage.symmetryGoal?.type === 'line' && stage.symmetryGoal.axisX && stage.targetSilhouette) {
    const ax = stage.symmetryGoal.axisX;
    const sil = stage.targetSilhouette;
    const mirrored = transformPolygon(sil.polygon, sil.position, sil.rotation).map(([x, y]) => [2 * ax - x, y] as Point);
    ctx.save();
    ctx.fillStyle = 'rgba(236, 72, 153, 0.25)';
    ctx.strokeStyle = '#BE185D';
    ctx.lineWidth = 3;
    tracePolygon(ctx, mirrored);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9D174D';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('왼쪽 날개', 2 * ax - sil.position.x, sil.position.y - 80);
    ctx.restore();
  }

  if (stage.targetSilhouette) {
    const sil = stage.targetSilhouette;
    const worldPoly = transformPolygon(sil.polygon, sil.position, sil.rotation);
    ctx.save();
    ctx.fillStyle = 'rgba(79, 70, 229, 0.08)';
    ctx.strokeStyle = '#4F46E5';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    tracePolygon(ctx, worldPoly);
    ctx.fill();
    ctx.stroke();
    if (sil.label) {
      ctx.setLineDash([]);
      ctx.fillStyle = '#4338CA';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      const top = Math.min(...worldPoly.map((p) => p[1]));
      ctx.fillText(sil.label, sil.position.x, Math.min(sil.position.y - 80, top - 12));
    }
    ctx.restore();
  }

  if (stage.fractionGoal) {
    const scale = stage.fractionGoal.scalePosition;
    ctx.save();
    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.moveTo(scale.x - 30, scale.y + 40);
    ctx.lineTo(scale.x + 30, scale.y + 40);
    ctx.lineTo(scale.x, scale.y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillRect(scale.x - scale.width / 2, scale.y, scale.width, 14);
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `⚖️ 분수 저울: 목표 ${stage.fractionGoal.targetNumerator}/${stage.fractionGoal.targetDenominator} (${stage.fractionGoal.targetPercentage}%)`,
      scale.x,
      scale.y + 65,
    );
    ctx.restore();
  }

  if (stage.symmetryGoal?.type === 'line' && stage.symmetryGoal.axisX) {
    const ax = stage.symmetryGoal.axisX;
    ctx.save();
    ctx.strokeStyle = '#DB2777';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(ax, 40);
    ctx.lineTo(ax, CANVAS_HEIGHT - 40);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#9D174D';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    // Beside the line, clear of the instruction card (top) and the toolbar (bottom).
    ctx.fillText('대칭축', ax + 8, 150);
    ctx.restore();
  }

  if (stage.symmetryGoal?.type === 'point' && stage.symmetryGoal.center) {
    const c = stage.symmetryGoal.center;
    ctx.save();
    ctx.fillStyle = '#DB2777';
    ctx.beginPath();
    ctx.arc(c.x, c.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#9D174D';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('대칭의 중심', c.x, c.y + 100);
    ctx.restore();
  }
}

function drawOverlapPreview(ctx: CanvasRenderingContext2D, overlapPieces: Point[][]) {
  if (overlapPieces.length === 0) return;
  ctx.save();
  for (const piece of overlapPieces) {
    ctx.fillStyle = 'rgba(255, 230, 0, 0.4)';
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    tracePolygon(ctx, piece);
    ctx.fill();
    ctx.stroke();
    const c = calculateCentroid(piece);
    ctx.font = '20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✂️', c[0], c[1]);
  }
  ctx.restore();
}

function drawCharacter(ctx: CanvasRenderingContext2D, char: CharacterState, isActive: boolean) {
  const worldPoly = transformPolygon(char.polygon, char.position, char.rotation);
  if (worldPoly.length < 3) return;

  ctx.save();
  if (isActive) {
    ctx.shadowColor = char.color.fill;
    ctx.shadowBlur = 18;
  }
  ctx.fillStyle = char.color.fill;
  ctx.strokeStyle = char.color.stroke;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  tracePolygon(ctx, worldPoly);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  const centroidWorld = localToWorld(calculateCentroid(char.polygon), char.position, char.rotation);
  drawCharacterFace(ctx, centroidWorld, char.rotation, char.expression, char.color.eye);

  if (isActive) {
    ctx.fillStyle = '#1E293B';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`▼ ${char.name} (조작중 · 잘리는 쪽)`, centroidWorld[0], Math.min(...worldPoly.map((p) => p[1])) - 10);
  }
  ctx.restore();
}

function drawCharacterFace(
  ctx: CanvasRenderingContext2D,
  pos: Point,
  rotationDeg: number,
  expression: CharacterState['expression'],
  eyeColor: string,
) {
  ctx.save();
  ctx.translate(pos[0], pos[1]);
  ctx.rotate((rotationDeg * Math.PI) / 180);

  const eyeSpacing = 16;
  const eyeY = -4;

  if (expression === 'surprised') {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-eyeSpacing, eyeY, 9, 0, Math.PI * 2);
    ctx.arc(eyeSpacing, eyeY, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(-eyeSpacing, eyeY, 5, 0, Math.PI * 2);
    ctx.arc(eyeSpacing, eyeY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = eyeColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 10, 6, 0, Math.PI * 2);
    ctx.stroke();
  } else if (expression === 'happy') {
    ctx.strokeStyle = eyeColor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-eyeSpacing, eyeY + 2, 7, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(eyeSpacing, eyeY + 2, 7, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#E11D48';
    ctx.beginPath();
    ctx.arc(0, 8, 8, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-eyeSpacing, eyeY, 7.5, 0, Math.PI * 2);
    ctx.arc(eyeSpacing, eyeY, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(-eyeSpacing + 1, eyeY, 4.5, 0, Math.PI * 2);
    ctx.arc(eyeSpacing + 1, eyeY, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-eyeSpacing + 2.5, eyeY - 2, 2, 0, Math.PI * 2);
    ctx.arc(eyeSpacing + 2.5, eyeY - 2, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = eyeColor;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 6, 6, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawProtractor(ctx: CanvasRenderingContext2D, pos: { x: number; y: number }, rotationDeg: number) {
  ctx.save();
  ctx.translate(pos.x, pos.y);
  const radius = 95;

  ctx.strokeStyle = 'rgba(79, 70, 229, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = '11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#4338CA';
  for (let deg = 0; deg < 360; deg += 15) {
    const rad = (deg * Math.PI) / 180;
    // Numbers at 30°, 45°, 60°, 90° ... (every multiple of 30 or 45), short ticks at the other 15° steps.
    const labelled = deg % 30 === 0 || deg % 45 === 0;
    const innerR = deg % 90 === 0 ? radius - 14 : labelled ? radius - 10 : radius - 6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(rad) * innerR, Math.sin(rad) * innerR);
    ctx.lineTo(Math.cos(rad) * radius, Math.sin(rad) * radius);
    ctx.stroke();
    if (labelled) {
      const textR = radius + 14;
      ctx.fillText(`${deg}°`, Math.cos(rad) * textR, Math.sin(rad) * textR);
    }
  }

  const currentRad = (rotationDeg * Math.PI) / 180;
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(currentRad) * radius, Math.sin(currentRad) * radius);
  ctx.stroke();

  ctx.fillStyle = '#1E1B4B';
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText(`${Math.round(rotationDeg)}°`, 0, 0);
  ctx.restore();
}

function drawFlyingPieces(ctx: CanvasRenderingContext2D, pieces: FlyingPiece[]) {
  if (pieces.length === 0) return;
  ctx.save();
  for (const piece of pieces) {
    ctx.globalAlpha = piece.opacity;
    ctx.fillStyle = piece.color;
    ctx.strokeStyle = piece.stroke;
    ctx.lineWidth = 2;
    ctx.save();
    ctx.translate(piece.position.x, piece.position.y);
    ctx.rotate((piece.rotation * Math.PI) / 180);
    const c = calculateCentroid(piece.polygon);
    tracePolygon(ctx, piece.polygon.map(([x, y]) => [x - c[0], y - c[1]] as Point));
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}


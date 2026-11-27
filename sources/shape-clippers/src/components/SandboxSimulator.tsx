import React, { useState, useRef, useEffect } from 'react';
import { Point } from '../types/game';
import {
  calculateCentroid,
  calculatePolygonArea,
  checkIntersection,
  clipPolygons,
  cutPolygon,
  transformPolygon,
  worldToLocal,
  localToWorld,
  createSquare,
  createCircle,
  createEquilateralTriangle,
  createRightTriangle,
  createTrapezoid,
  createParallelogram,
  formatAsFraction,
} from '../utils/geometry';
import { sounds } from '../utils/audio';
import { Scissors, Layers, Combine, RotateCcw, Undo2, Info } from 'lucide-react';

const SIM_WIDTH = 800;
const SIM_HEIGHT = 480;
/** One grid cell is 40 x 40 px, so areas are shown in cells. */
const CELL_AREA = 40 * 40;

type ShapeType = 'square' | 'circle' | 'equilateral_triangle' | 'right_triangle' | 'trapezoid' | 'parallelogram';
const SHAPE_NAMES: Record<ShapeType, string> = {
  square: '정사각형',
  circle: '원',
  equilateral_triangle: '정삼각형',
  right_triangle: '직각삼각형',
  trapezoid: '사다리꼴',
  parallelogram: '평행사변형',
};

function getBaseShape(type: ShapeType): Point[] {
  switch (type) {
    case 'square':
      return createSquare(140);
    case 'circle':
      return createCircle(70, 32);
    case 'equilateral_triangle':
      return createEquilateralTriangle(140);
    case 'right_triangle':
      return createRightTriangle(140, 140);
    case 'trapezoid':
      return createTrapezoid(80, 140, 110);
    case 'parallelogram':
      return createParallelogram(80, 100, 28.87);
  }
}

interface ShapeState {
  type: ShapeType;
  poly: Point[];
  pos: { x: number; y: number };
  rot: number;
  initialArea: number;
}

type Snapshot = Pick<ShapeState, 'poly' | 'pos' | 'rot'>;

function freshShape(type: ShapeType, pos: { x: number; y: number }): ShapeState {
  const poly = getBaseShape(type);
  return { type, poly, pos, rot: 0, initialArea: calculatePolygonArea(poly) };
}

const START_A = { x: 320, y: 240 };
const START_B = { x: 440, y: 240 };

export const SandboxSimulator: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [a, setA] = useState<ShapeState>(() => freshShape('square', START_A));
  const [b, setB] = useState<ShapeState>(() => freshShape('circle', START_B));
  const [historyA, setHistoryA] = useState<Snapshot[]>([]);
  const [historyB, setHistoryB] = useState<Snapshot[]>([]);
  const [snapDeg, setSnapDeg] = useState<number>(15);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3000);
    return () => clearTimeout(timer);
  }, [notice]);

  const dragRef = useRef<{ pointerId: number | null; target: 'A' | 'B' | null; startMouse: { x: number; y: number }; startPos: { x: number; y: number } }>({
    pointerId: null,
    target: null,
    startMouse: { x: 0, y: 0 },
    startPos: { x: 0, y: 0 },
  });

  const snap = (s: ShapeState): Snapshot => ({ poly: s.poly, pos: s.pos, rot: s.rot });
  const toLocal = (world: Point[], s: ShapeState) => world.map((p) => worldToLocal(p, s.pos, s.rot));

  const executeOperation = (op: 'difference_A_sub_B' | 'difference_B_sub_A' | 'intersection' | 'union') => {
    const worldA = transformPolygon(a.poly, a.pos, a.rot);
    const worldB = transformPolygon(b.poly, b.pos, b.rot);
    if (!checkIntersection(worldA, worldB)) {
      setNotice('두 도형을 먼저 겹쳐 주세요. 겹친 부분이 있어야 자르거나 합칠 수 있어요.');
      return;
    }
    if (op === 'difference_A_sub_B' || op === 'difference_B_sub_A') {
      const [target, cutter] = op === 'difference_A_sub_B' ? [a, worldB] : [b, worldA];
      const r = cutPolygon(op === 'difference_A_sub_B' ? worldA : worldB, cutter, 0);
      if (r.status === 'hole') {
        setNotice('한 도형이 다른 도형 안에 쏙 들어가 있어요. 가운데에 구멍은 낼 수 없으니 가장자리에 겹쳐 보세요.');
        return;
      }
      if (r.status !== 'ok') {
        setNotice('잘라 내면 남는 것이 없어요.');
        return;
      }
      sounds.playSnipSound();
      if (op === 'difference_A_sub_B') {
        setHistoryA((h) => [...h, snap(a)]);
        setA({ ...a, poly: toLocal(r.main, target) });
      } else {
        setHistoryB((h) => [...h, snap(b)]);
        setB({ ...b, poly: toLocal(r.main, target) });
      }
      return;
    }
    const res = clipPolygons(worldA, worldB, op);
    if (!res || res.mainPolygon.length === 0) {
      setNotice('결과가 비어 있어요.');
      return;
    }
    sounds.playSnipSound();
    setHistoryA((h) => [...h, snap(a)]);
    if (op === 'intersection') {
      setA({ ...a, poly: toLocal(res.mainPolygon, a) });
    } else {
      // The merged shape goes to A, centred on its own centre of mass.
      const c = calculateCentroid(res.mainPolygon);
      setA({ ...a, pos: { x: c[0], y: c[1] }, rot: 0, poly: res.mainPolygon.map(([wx, wy]) => [wx - c[0], wy - c[1]] as Point) });
    }
  };

  const undo = (which: 'A' | 'B') => {
    const history = which === 'A' ? historyA : historyB;
    if (history.length === 0) return;
    const last = history[history.length - 1];
    sounds.playResetSound();
    if (which === 'A') {
      setHistoryA(history.slice(0, -1));
      setA({ ...a, ...last });
    } else {
      setHistoryB(history.slice(0, -1));
      setB({ ...b, ...last });
    }
  };

  const resetAll = () => {
    sounds.playResetSound();
    setA(freshShape(a.type, START_A));
    setB(freshShape(b.type, START_B));
    setHistoryA([]);
    setHistoryB([]);
  };

  // Drag: one pointer at a time; a click inside a shape picks it (B is drawn on top).
  const toSim = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) * SIM_WIDTH) / rect.width, y: ((e.clientY - rect.top) * SIM_HEIGHT) / rect.height };
  };
  const inside = (p: { x: number; y: number }, s: ShapeState) => {
    const poly = transformPolygon(s.poly, s.pos, s.rot);
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i];
      const [xj, yj] = poly[j];
      if (yi > p.y !== yj > p.y && p.x < ((xj - xi) * (p.y - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current.pointerId !== null) return;
    const m = toSim(e);
    const target = inside(m, b) ? 'B' : inside(m, a) ? 'A' : null;
    if (!target) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      return;
    }
    dragRef.current = { pointerId: e.pointerId, target, startMouse: m, startPos: target === 'A' ? a.pos : b.pos };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (d.pointerId !== e.pointerId || !d.target) return;
    const m = toSim(e);
    const pos = {
      x: Math.max(50, Math.min(SIM_WIDTH - 50, d.startPos.x + m.x - d.startMouse.x)),
      y: Math.max(50, Math.min(SIM_HEIGHT - 50, d.startPos.y + m.y - d.startMouse.y)),
    };
    if (d.target === 'A') setA((s) => ({ ...s, pos }));
    else setB((s) => ({ ...s, pos }));
  };

  const endDrag = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current.pointerId !== e.pointerId) return;
    dragRef.current = { ...dragRef.current, pointerId: null, target: null };
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  // Draw when something changes (no animation loop needed here).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.max(1, Math.min(3, (canvas.getBoundingClientRect().width * (window.devicePixelRatio || 1)) / SIM_WIDTH));
    if (canvas.width !== Math.round(SIM_WIDTH * dpr)) {
      canvas.width = Math.round(SIM_WIDTH * dpr);
      canvas.height = Math.round(SIM_HEIGHT * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, SIM_WIDTH, SIM_HEIGHT);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, SIM_WIDTH, SIM_HEIGHT);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    for (let x = 0; x <= SIM_WIDTH; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, SIM_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y <= SIM_HEIGHT; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(SIM_WIDTH, y);
      ctx.stroke();
    }
    const worldA = transformPolygon(a.poly, a.pos, a.rot);
    const worldB = transformPolygon(b.poly, b.pos, b.rot);
    const trace = (poly: Point[]) => {
      ctx.beginPath();
      poly.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.closePath();
    };
    const drawShape = (world: Point[], s: ShapeState, fill: string, stroke: string, label: string) => {
      ctx.save();
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 3.5;
      trace(world);
      ctx.fill();
      ctx.stroke();
      const c = localToWorld(calculateCentroid(s.poly), s.pos, s.rot);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(c[0], c[1], 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, c[0], Math.min(...world.map((p) => p[1])) - 10);
      ctx.restore();
    };
    drawShape(worldA, a, '#FF6B6B', '#C92A2A', '도형 A');
    drawShape(worldB, b, '#4DABF7', '#1864AB', '도형 B');
    for (const piece of checkIntersection(worldA, worldB) ?? []) {
      ctx.save();
      ctx.fillStyle = 'rgba(250, 204, 21, 0.55)';
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      trace(piece);
      ctx.fill();
      ctx.stroke();
      const c = calculateCentroid(piece);
      ctx.font = '18px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✂️', c[0], c[1]);
      ctx.restore();
    }
  }, [a, b]);

  const panel = (which: 'A' | 'B') => {
    const s = which === 'A' ? a : b;
    const set = which === 'A' ? setA : setB;
    const history = which === 'A' ? historyA : historyB;
    const area = calculatePolygonArea(s.poly);
    const fraction = formatAsFraction(area / s.initialArea);
    const tone = which === 'A' ? { box: 'bg-red-50/60 border-red-200', title: 'text-red-800', dot: 'bg-red-500 rounded-sm', accent: 'accent-red-600', num: 'text-red-700' } : { box: 'bg-sky-50/60 border-sky-200', title: 'text-sky-800', dot: 'bg-sky-500 rounded-full', accent: 'accent-sky-700', num: 'text-sky-800' };
    const labelId = `shape-${which}-label`;
    return (
      <div className={`${tone.box} border rounded-2xl p-4`}>
        <div className="flex items-center justify-between gap-2 mb-2">
          <span id={labelId} className={`font-black text-sm ${tone.title} flex items-center gap-1.5`}>
            <span className={`w-3 h-3 ${tone.dot} inline-block`} aria-hidden="true" />
            도형 {which}
          </span>
          <select
            aria-label={`도형 ${which} 모양`}
            value={s.type}
            onChange={(e) => {
              set(freshShape(e.target.value as ShapeType, s.pos));
              (which === 'A' ? setHistoryA : setHistoryB)([]);
            }}
            className="text-sm font-bold bg-white border border-slate-300 rounded-lg px-2 py-1 text-slate-800"
          >
            {(Object.keys(SHAPE_NAMES) as ShapeType[]).map((t) => (
              <option key={t} value={t}>
                {SHAPE_NAMES[t]}
              </option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2 mb-2">
          <span className="text-sm font-bold text-slate-700 w-12 shrink-0">회전</span>
          <input
            type="range"
            min="0"
            max="360"
            step={snapDeg}
            value={s.rot}
            onChange={(e) => set({ ...s, rot: Number(e.target.value) })}
            className={`w-full ${tone.accent}`}
            aria-label={`도형 ${which} 회전 각도`}
          />
          <span className="text-sm font-black text-slate-800 w-12 text-right">{s.rot}°</span>
        </label>
        <div className="bg-white/80 rounded-xl p-2.5 border border-slate-200 flex flex-col gap-1 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-700">넓이 (모눈 칸)</span>
            <span className="font-black text-slate-800">약 {Math.round((area / CELL_AREA) * 10) / 10}칸</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-700">처음 넓이와 비교</span>
            <span className={`font-black ${tone.num} text-right`}>
              {fraction.fractionText} ({fraction.percentageText})
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-700">꼭짓점 수</span>
            <span className="font-black text-slate-800">{s.poly.length}개</span>
          </div>
        </div>
        <button
          onClick={() => undo(which)}
          disabled={history.length === 0}
          className="mt-2 px-3 py-1.5 bg-white hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed text-slate-800 border border-slate-300 rounded-lg text-sm font-bold flex items-center gap-1"
        >
          <Undo2 className="w-4 h-4" aria-hidden="true" /> 도형 {which} 되돌리기
        </button>
      </div>
    );
  };

  return (
    <div className="w-full max-w-5xl bg-white rounded-3xl shadow-xl border border-slate-200 p-4 sm:p-6 flex flex-col gap-6 select-none">
      {notice && (
        <div role="alert" className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-sm font-bold">
          {notice}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-xl font-black text-slate-800">자유 실험실: 도형 자르기·합치기</h2>
          <p className="text-sm text-slate-600 font-medium mt-1">두 도형을 겹친 뒤 자르거나, 겹친 부분만 남기거나, 하나로 합쳐 보세요. 넓이가 어떻게 바뀌는지 칸 수로 확인해요.</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm font-bold text-slate-700 flex items-center gap-1">
            회전 단위
            <select value={snapDeg} onChange={(e) => setSnapDeg(Number(e.target.value))} className="text-sm font-bold bg-white border border-slate-300 rounded-lg px-2 py-1 text-slate-800">
              <option value={1}>1°</option>
              <option value={5}>5°</option>
              <option value={15}>15°</option>
              <option value={45}>45°</option>
            </select>
          </label>
          <button onClick={resetAll} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-sm font-black flex items-center gap-1.5 transition-all">
            <RotateCcw className="w-4 h-4" aria-hidden="true" /> 전체 초기화
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 flex flex-col items-center">
          <div className="relative w-full aspect-[800/480] rounded-2xl overflow-hidden border-2 border-slate-200 shadow-inner bg-slate-50">
            <canvas
              ref={canvasRef}
              width={SIM_WIDTH}
              height={SIM_HEIGHT}
              role="img"
              aria-label="자유 실험실 놀이판: 도형 A와 도형 B"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
            />
            <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-lg text-sm font-bold text-slate-700 border border-slate-200">
              💡 도형을 손가락이나 마우스로 끌어 옮겨요.
            </div>
          </div>
          <div className="w-full flex flex-wrap items-center justify-center gap-2 mt-4">
            <button onClick={() => executeOperation('difference_A_sub_B')} className="px-4 py-2.5 bg-red-700 hover:bg-red-800 text-white rounded-xl font-black text-sm shadow-md flex items-center gap-1.5 transition-all active:scale-95">
              <Scissors className="w-4 h-4" aria-hidden="true" /> A에서 겹친 부분 자르기
            </button>
            <button onClick={() => executeOperation('difference_B_sub_A')} className="px-4 py-2.5 bg-sky-700 hover:bg-sky-800 text-white rounded-xl font-black text-sm shadow-md flex items-center gap-1.5 transition-all active:scale-95">
              <Scissors className="w-4 h-4" aria-hidden="true" /> B에서 겹친 부분 자르기
            </button>
            <button onClick={() => executeOperation('intersection')} className="px-4 py-2.5 bg-amber-700 hover:bg-amber-800 text-white rounded-xl font-black text-sm shadow-md flex items-center gap-1.5 transition-all active:scale-95">
              <Layers className="w-4 h-4" aria-hidden="true" /> 겹친 부분만 남기기 (A)
            </button>
            <button onClick={() => executeOperation('union')} className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-black text-sm shadow-md flex items-center gap-1.5 transition-all active:scale-95">
              <Combine className="w-4 h-4" aria-hidden="true" /> 풀칠해 하나로 합치기 (A)
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          {panel('A')}
          {panel('B')}
          <details className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm">
            <summary className="flex items-center gap-1.5 text-slate-800 font-black cursor-pointer">
              <Info className="w-4 h-4 text-indigo-700" aria-hidden="true" />
              선생님께: 넓이는 어떻게 계산하나요?
            </summary>
            <p className="text-slate-700 leading-relaxed mt-2">
              컴퓨터는 꼭짓점의 좌표 (x, y)를 차례로 엇갈려 곱해 더한 뒤 절반을 하는 &lsquo;신발끈 공식&rsquo;으로 넓이를 구해요. 화면에서는 모눈 한 칸(40×40)을 1로 보고 칸 수로 바꿔 보여 줘요.
            </p>
            <div className="bg-white rounded-lg p-2 border border-slate-200 font-mono text-sm text-indigo-900 mt-2 text-center">넓이 = ½ | ∑ (xᵢ yᵢ₊₁ − xᵢ₊₁ yᵢ) |</div>
          </details>
        </div>
      </div>
    </div>
  );
};

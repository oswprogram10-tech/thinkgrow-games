// Bundle prp137: preserve the six source desks' parts, finish and orientation.
// Source colours are read independently for EVERY asset, including vertex colour.
import { readFileSync } from 'node:fs';
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const O = { seg: 1, res: 10, uv: 0.8 };
const M = { ivory: 0, wood: 1, frame: 2, metal: 3, rubber: 4, ink: 5, paper: 6, atlas: 7, pencil: 8, eraser: 9 };
const rgb = c => [...c.map(v => v / 255), 1];
const srgb = c => c.slice(0, 3).map(v => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));
const bounds = positions => ({
  min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
  max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))),
});

export function sourceOf(short) {
  const file = readFileSync(SOURCE + short + '.glb');
  const length = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + length).toString());
  const bin = file.subarray(28 + length);
  const accessor = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => {
      const value = bin[read]((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || n * bytes) + k * bytes);
      return a.normalized ? value / ({ 5121: 255, 5123: 65535 }[a.componentType] || 1) : value;
    }));
  };
  const primitives = json.meshes[0].primitives.map(p => {
    const positions = accessor(p.attributes.POSITION);
    const factor = json.materials[p.material].pbrMetallicRoughness.baseColorFactor;
    const colors = p.attributes.COLOR_0 === undefined ? positions.map(() => factor) : accessor(p.attributes.COLOR_0).map(c => c.map((v, k) => v * factor[k]));
    return { positions, colors };
  });
  const main = primitives[0];
  const folding = short.includes('wall-folding');
  // The first 84 points are the original chamfered slab; each following box has 36.
  const chunks = [{ positions: main.positions.slice(0, 84), color: main.colors[0] }];
  for (let i = 84; i < main.positions.length; i += 36) chunks.push({ positions: main.positions.slice(i, i + 36), color: main.colors[i] });
  for (const c of chunks) {
    c.bounds = bounds(c.positions.flat());
    c.center = c.bounds.min.map((v, k) => (v + c.bounds.max[k]) / 2);
    c.size = c.bounds.min.map((v, k) => c.bounds.max[k] - v);
  }
  const ivory = folding ? chunks[0].color : chunks.at(-1).color;
  const wood = folding ? chunks[1].color : chunks[0].color;
  const frame = primitives[1].colors[0];
  return { folding, chunks, primitives, colors: { ivory: srgb(ivory), wood: srgb(wood), frame: srgb(frame) }, linear: { ivory, wood, frame } };
}

function soft(mat, x, y, z, w, h, d, r = 0.003, opts = {}) {
  return roundedBox(mat, x, y, z, w, h, d, r, { ...O, ...opts });
}
function sourceBox(c, mat, radius = 0.003, opts = {}) {
  return soft(mat, ...c.center, ...c.size, radius, opts);
}
function rod(mat, a, b, width, thickness = width, radius = 0.003) {
  const length = Math.hypot(b[1] - a[1], b[2] - a[2]);
  const center = a.map((v, k) => (v + b[k]) / 2);
  const p = soft(mat, ...center, width, length, thickness, radius);
  return transform(p, { rotX: Math.atan2(b[2] - a[2], b[1] - a[1]) * 180 / Math.PI, about: center });
}
function disc(mat, x, y, z, r, length = 0.003, axis = 'z', seg = 8) {
  return cylinder(mat, x, y, z, r, length, { axis, seg, res: 10 });
}

// A single opaque atlas, identical across all six desks. Regions are intentionally
// generous, so Korean lettering and short ruler ticks survive room-scale rendering.
async function atlasTexture() {
  const ink = '#5c708c', paper = '#f8f4e8', frame = '#a2b5b9';
  const ticks = Array.from({ length: 61 }, (_, i) => `<path d="M${5 + i * 8.3} 388v${i % 10 === 0 ? 19 : i % 5 === 0 ? 14 : 8}"/>${i % 10 === 0 ? `<text x="${5 + i * 8.3}" y="422" font-size="12">${i}</text>` : ''}`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${paper}"/>
    <g font-family="WenQuanYi Zen Hei" fill="${ink}">
      <rect x="8" y="8" width="306" height="226" rx="3" fill="#f6f6f2" stroke="#deccac" stroke-width="2"/>
      <text x="25" y="34" font-size="18">나의 작은 도서관</text>
      <g fill="none" stroke="${ink}" stroke-width="2">
        <path d="M45 158V89h108v69M55 148h88v-48H55zM45 116h108M77 100v48M107 100v48M133 100v48M65 166h195M65 162v8M260 162v8"/>
        <path d="M184 147v-42h75v42zM190 107v38m11-38v38m9-38v38m12-38v38m10-38v38m12-38v38M178 150h90M178 155v-10m90 10v-10"/>
        <path d="M39 74h119M39 70v8m119-8v8M169 87v71m-4-71h8m-8 71h8" stroke="#a2b5b9" stroke-width="1"/>
      </g>
      <text x="75" y="191" font-size="12">상상 설계 · 01</text>
      <path d="M28 206h266m-266 11h167" stroke="#babfae"/>
      <rect x="327" y="8" width="177" height="70" rx="8" fill="${paper}" stroke="${frame}" stroke-width="3"/>
      <text x="415" y="37" font-size="23" text-anchor="middle">접이식 책상</text>
      <text x="415" y="62" font-size="15" text-anchor="middle">사용 후 정리해요</text>
      <rect x="327" y="87" width="177" height="69" rx="7" fill="${paper}" stroke="${frame}" stroke-width="3"/>
      <text x="415" y="116" font-size="23" text-anchor="middle">제도 책상</text>
      <text x="415" y="141" font-size="15" text-anchor="middle">각도 조절 · 잠금</text>
      <rect x="327" y="165" width="177" height="69" rx="7" fill="${paper}" stroke="#deccac" stroke-width="3"/>
      <text x="415" y="195" font-size="22" text-anchor="middle">안전 잠금</text>
      <text x="415" y="218" font-size="15" text-anchor="middle">손 조심</text>
      <rect x="8" y="246" width="306" height="130" rx="3" fill="${paper}" stroke="#deccac" stroke-width="2"/>
      <text x="26" y="273" font-size="20">오늘의 생각</text>
      <path d="M28 297h265M28 320h265M28 343h190" stroke="#a2b5b9" stroke-width="1.5"/>
      <path d="M265 261l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#f0dea0"/>
      <g stroke="${ink}" stroke-width="1.5">${ticks}</g>
      <g transform="translate(373 289)" fill="none" stroke="${ink}" stroke-width="2">
        <path d="M-42 48a64 64 0 0 1 84 0M-30 44l-7-10m23 3-4-11m20 9V23m16 14 4-11m12 18 7-10"/>
        <path d="M-2 51l22-18" stroke-width="4"/>
      </g>
      <text x="373" y="361" font-size="15" text-anchor="middle">0° 15° 30°</text>
      <text x="353" y="270" font-size="24" text-anchor="middle">01</text>
      <text x="409" y="270" font-size="24" text-anchor="middle">02</text>
      <text x="465" y="270" font-size="24" text-anchor="middle">03</text>
      <g stroke="#5c6064" stroke-width="3"><circle cx="32" cy="468" r="17" fill="#bec2c6"/><path d="M22 468h20m-10-10v20"/></g>
      <g stroke="#a2b5b9" stroke-width="2"><rect x="65" y="449" width="174" height="36" rx="5" fill="${paper}"/></g>
      <text x="152" y="474" font-size="20" text-anchor="middle">도서관 · 01</text>
      <path d="M262 454h84v28h-84z" fill="#f0dea0"/>
      <path d="M361 454h105v28H361z" fill="#ecbec4"/>
    </g></svg>`, 512, 512);
}
const REGIONS = { sketch: [8, 8, 306, 226], folding: [327, 8, 177, 70], draft: [327, 87, 177, 69], safe: [327, 165, 177, 69], note: [8, 246, 306, 130], ruler: [0, 387, 512, 40], degree: [318, 286, 112, 88], screw: [12, 448, 40, 40], number: [65, 449, 174, 36], tape: [265, 457, 76, 21], pinkTab: [365, 457, 94, 21], id1: [329, 246, 48, 32], id2: [385, 246, 48, 32], id3: [441, 246, 48, 32] };
function print(region, x, y, z, w, h, facing = 'up') {
  const p = decal(M.atlas, x, y, z, w, h, facing), [u, v, a, b] = REGIONS[region];
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (u + p.uvs[i] * a) / 512;
    p.uvs[i + 1] = (v + p.uvs[i + 1] * b) / 512;
  }
  return p;
}
function screw(x, y, z, r = 0.006, facing = '+z') {
  return print('screw', x, y, z, 2 * r, 2 * r, facing);
}
function pencil(x, y, z, length = 0.15, turn = 0) {
  const start = allParts().length;
  cylinder(M.pencil, x, y, z, 0.0032, length - 0.022, { axis: 'z', seg: 6, res: 10 });
  cylinder(M.wood, x, y, z - length / 2 + 0.005, 0.0024, 0.012, { axis: 'z', seg: 6, res: 10 });
  cylinder(M.ink, x, y, z - length / 2 - 0.002, 0.0009, 0.004, { axis: 'z', seg: 6, res: 10 });
  cylinder(M.metal, x, y, z + length / 2 - 0.008, 0.0035, 0.012, { axis: 'z', seg: 6, res: 10 });
  cylinder(M.eraser, x, y, z + length / 2, 0.0033, 0.005, { axis: 'z', seg: 6, res: 10 });
  for (const p of allParts().slice(start)) transform(p, { rotY: turn, about: [x, y, z] });
}

function foldingDesk(row, source) {
  const { w: W, d: D } = row;
  const [top, left, right] = source.chunks;
  sourceBox(top, M.ivory, 0.012, { seg: 2, res: 0.22 });
  for (const post of [left, right]) sourceBox(post, M.wood, 0.003);
  const zScale = D / 0.6, xs = [left.center[0], right.center[0]];
  for (const x of xs) {
    rod(M.frame, [x, 0.07, -0.25 * zScale], [x, 0.55, 0.18 * zScale], source.primitives[1].positions[1][0] - source.primitives[1].positions[0][0]);
    // Visible overlapping locking sleeve on each original diagonal stay.
    rod(M.frame, [x, 0.277, -0.064 * zScale], [x, 0.337, -0.010 * zScale], 0.052, 0.049);
    for (const side of [-1, 1]) {
      disc(M.metal, x + side * 0.028, 0.307, -0.037 * zScale, 0.010, 0.004, 'x');
      screw(x + side * 0.0302, 0.307, -0.037 * zScale, 0.007, side > 0 ? '+x' : '-x');
    }
    // Rear hinge leaves, barrel and screws stay on the original wood tabs.
    soft(M.metal, x, 0.6125, -D / 2 + 0.067, 0.054, 0.003, 0.053, 0.001);
    disc(M.metal, x, 0.614, -D / 2 + 0.039, 0.0048, 0.063, 'x');
    for (const dx of [-0.017, 0.017]) screw(x + dx, 0.6142, -D / 2 + 0.083, 0.004, 'up');
    const front = left.bounds.max[2] + 0.0009;
    for (const y of [0.031, 0.166, 0.48]) screw(x, y, front, 0.006);
    for (const y of [0.031, 0.166, 0.48]) screw(x, y, left.bounds.min[2] - 0.0009, 0.006, '-z');
    // A small release tab, aligned with the support, below the worktop.
    soft(M.metal, x, 0.513, 0.143 * zScale, 0.026, 0.008, 0.045, 0.003);
    soft(M.rubber, x, 0.512, 0.167 * zScale, 0.032, 0.011, 0.018, 0.003);
  }
  const railCount = row.short.includes('-003-') ? 2 : row.short.includes('-002-') ? 1 : 0;
  for (let i = 0; i < railCount; i++) {
    disc(M.frame, 0, 0.27 + 0.16 * i, left.center[2], Math.min(0.014, D * 0.024), 2 * Math.abs(left.center[0]), 'x', 8);
    for (const x of xs) screw(x, 0.27 + 0.16 * i, left.bounds.min[2] - 0.001, 0.006, '-z');
  }
  // The original's desktop stays ivory, including its front edge banding.
  soft(M.ivory, 0, 0.572, D / 2 - 0.0055, W - 0.025, 0.011, 0.009, 0.002);
  print('folding', -W * 0.19, 0.585, D / 2 + 0.0004, 0.135, 0.038, '+z');
  print('number', W * 0.32, 0.584, D / 2 + 0.0004, 0.09, 0.019, '+z');
  soft(M.paper, -W * 0.12, 0.6114, 0.012, 0.285, 0.0025, 0.174, 0.001);
  print('note', -W * 0.12, 0.6128, 0.012, 0.28, 0.169);
  // A few tiny binding loops give the pad thickness without excessive geometry.
  for (let i = 0; i < 5; i++) soft(M.metal, -W * 0.12 - 0.1 + i * 0.05, 0.6138, -0.073, 0.008, 0.003, 0.012, 0.001);
  pencil(W * 0.20, 0.6144, 0.006, 0.16, -11);
  soft(M.eraser, W * 0.22, 0.614, 0.135, 0.035, 0.006, 0.022, 0.002);
  print('safe', xs[0], 0.406, left.bounds.max[2] + 0.001, 0.049, 0.028, '+z');
  const variant = Number(row.short.match(/-(\d{3})-v1$/)[1]);
  print(`id${variant}`, xs[1], 0.405, right.bounds.max[2] + 0.001, 0.030, 0.020, '+z');
  if (variant === 2) {
    print('tape', -W * 0.12 + 0.126, 0.6129, -0.018, 0.041, 0.018);
    print('pinkTab', -W * 0.12 + 0.126, 0.6130, 0.017, 0.041, 0.018);
  }
  if (variant === 3) {
    soft(M.metal, -W * 0.04, 0.6124, -0.155, 0.375, 0.0035, 0.022, 0.001);
    print('ruler', -W * 0.04, 0.6143, -0.155, 0.365, 0.019);
  }
}

function tiltFromSource(c) {
  const corners = [...new Map(c.positions.map(p => [p.join(','), p])).values()];
  const atX = corners.filter(p => Math.abs(p[0] - c.bounds.min[0]) < 1e-5).sort((a, b) => a[1] - b[1]);
  const a = atX[0];
  const neighbours = atX.slice(1).map(b => ({ b, dist: Math.hypot(b[1] - a[1], b[2] - a[2]) })).sort((a, b) => a.dist - b.dist);
  const thin = neighbours[0], deep = neighbours[1];
  return { angle: Math.atan2(thin.b[2] - a[2], thin.b[1] - a[1]) * 180 / Math.PI, thickness: thin.dist, depth: deep.dist };
}
function tiltedBox(c, material, radius = 0.003, opts = {}) {
  const t = tiltFromSource(c);
  const p = soft(material, ...c.center, c.size[0], t.thickness, t.depth, radius, opts);
  transform(p, { rotX: t.angle, about: c.center });
  return t;
}

function draftingDesk(row, source) {
  const { w: W } = row, chunks = source.chunks;
  const base = chunks[0], board = chunks.at(-1), panel = row.short.includes('-003-');
  sourceBox(base, M.wood, 0.012, { seg: 2, res: 0.25 });
  for (const c of chunks.slice(1, -1)) {
    sourceBox(c, M.frame, panel ? 0.005 : 0.004, { res: 0.25 });
    if (c.bounds.min[1] < 0.001) {
      const height = 0.015;
      soft(M.rubber, c.center[0], height / 2, c.center[2], c.size[0] + 0.003, height, c.size[2] + 0.003, 0.003);
      for (const side of [-1, 1]) {
        screw(c.center[0] + side * (c.size[0] / 2 + 0.0007), 0.542, c.center[2] + (panel ? 0.20 : 0), 0.0065, side > 0 ? '+x' : '-x');
      }
    }
  }
  const tilted = tiltedBox(board, M.ivory, 0.010, { seg: 2, res: 0.22 });
  const topY = board.center[1], angle = tilted.angle, half = tilted.thickness / 2;
  // Rebuild both original adjusting rails from their own source corners.
  const pp = source.primitives[1].positions;
  const supportXs = [];
  for (let i = 0; i < pp.length; i += 36) {
    const ps = pp.slice(i, i + 36), b = bounds(ps.flat());
    const c = { positions: ps, bounds: b, center: b.min.map((v, k) => (v + b.max[k]) / 2), size: b.min.map((v, k) => b.max[k] - v) };
    tiltedBox(c, M.frame, 0.003);
    supportXs.push(c.center[0]);
  }
  for (const x of supportXs) {
    const outward = Math.sign(x);
    soft(M.frame, x, 0.685, -0.095, 0.042, 0.066, 0.13, 0.004);
    disc(M.metal, x + outward * 0.027, 0.704, -0.113, 0.026, 0.006, 'x', 10);
    disc(M.rubber, x + outward * 0.038, 0.704, -0.113, 0.016, 0.018, 'x', 8);
    screw(x + outward * 0.048, 0.704, -0.113, 0.007, outward > 0 ? '+x' : '-x');
    // Rear hinge knuckle and a readable side adjustment label.
    disc(M.metal, x, 0.686, 0.214, 0.009, 0.065, 'x', 8);
    print('degree', x + outward * 0.0217, 0.687, -0.095, 0.112, 0.055, outward > 0 ? '+x' : '-x');
  }
  print('draft', 0, 0.629, base.bounds.max[2] + 0.0005, 0.16, 0.042, '+z');
  for (const x of [-W * 0.35, W * 0.35]) screw(x, 0.627, base.bounds.max[2] + 0.0006, 0.007);
  print('number', W * 0.31, 0.630, base.bounds.min[2] - 0.0006, 0.115, 0.025, '-z');
  const variant = Number(row.short.match(/-(\d{3})-v1$/)[1]);
  print(`id${variant}`, -W * 0.31, 0.630, base.bounds.min[2] - 0.0007, 0.038, 0.025, '-z');

  // All desk accessories are made in the board's local plane, then tilted with it.
  const start = allParts().length;
  soft(M.ivory, 0, topY + half + 0.0035, tilted.depth / 2 - 0.034, W * 0.76, 0.007, 0.018, 0.003);
  print('ruler', 0, topY + half + 0.0073, tilted.depth / 2 - 0.035, W * 0.72, 0.018);
  soft(M.paper, -W * 0.14, topY + half + 0.0016, -0.01, W * 0.40, 0.0025, tilted.depth * 0.51, 0.001);
  print('sketch', -W * 0.14, topY + half + 0.0030, -0.01, W * 0.395, tilted.depth * 0.50);
  for (const x of [-W * 0.29, W * 0.008]) print('tape', x, topY + half + 0.0033, -tilted.depth * 0.235, 0.047, 0.018);
  // T-square head and blade, plus a pencil and a compact block eraser.
  soft(M.wood, W * 0.285, topY + half + 0.005, -0.125, 0.125, 0.008, 0.027, 0.003);
  soft(M.metal, W * 0.285, topY + half + 0.0032, 0.060, 0.021, 0.004, 0.37, 0.001);
  print('ruler', W * 0.285, topY + half + 0.0054, 0.060, 0.018, 0.354);
  pencil(W * 0.39, topY + half + 0.0044, 0.010, 0.185, -5);
  soft(M.eraser, W * 0.12, topY + half + 0.007, 0.21, 0.042, 0.012, 0.026, 0.003);
  print('number', W * 0.12, topY + half + 0.0132, 0.21, 0.033, 0.014);
  if (variant === 2) {
    pencil(W * 0.18, topY + half + 0.0044, -0.035, 0.135, 12);
    print('pinkTab', -W * 0.14 + W * 0.193, topY + half + 0.0034, -0.08, 0.043, 0.020);
  }
  if (variant === 3) {
    // Low, folded spring clips grip the sheet's rear edge; their handles lie flat.
    for (const x of [-W * 0.24, -W * 0.04]) {
      soft(M.metal, x, topY + half + 0.0055, -tilted.depth * 0.258, 0.038, 0.008, 0.018, 0.002);
      for (const dx of [-0.011, 0.011]) soft(M.metal, x + dx, topY + half + 0.008, -tilted.depth * 0.241, 0.003, 0.003, 0.028, 0.001);
      soft(M.metal, x, topY + half + 0.008, -tilted.depth * 0.221, 0.024, 0.003, 0.003, 0.001);
    }
  }
  for (const p of allParts().slice(start)) transform(p, { rotX: angle, about: board.center });
}

function exactSize(row) {
  const ps = allParts();
  const b = bounds(ps.flatMap(p => p.positions));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (b.max[k] - b.min[k]));
  const center = b.min.map((v, k) => k === 1 ? v : (v + b.max[k]) / 2);
  for (const p of ps) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]);
      const length = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
        p.normals[i + k] = n[k] / length;
      }
    }
    p.box = bounds(p.positions);
  }
  const points = ps.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`prp137 hard limit: ${points} points`);
}

export default async function make(row) {
  const source = sourceOf(row.short), c = source.colors;
  const materials = [
    { name: 'Original ivory laminate', texture: 0 },
    { name: 'Original warm oak', texture: 1 },
    { name: 'Original blue-grey frame', texture: 2 },
    { name: 'Brushed hinge and fastener metal', texture: 3 },
    { name: 'Matte rubber grips and feet', color: rgb(PALETTE.charcoal) },
    { name: 'Graphite', color: rgb(PALETTE.navy) },
    { name: 'Warm drawing paper edges', color: rgb(PALETTE.ivory) },
    { name: 'Shared Korean stationery and markings atlas', texture: 4 },
    { name: 'Lacquered pencil', color: rgb(PALETTE.navy) },
    { name: 'Soft eraser', color: rgb(PALETTE.blush) },
  ];
  const textures = [
    await paintTexture(c.ivory, { seed: 137, size: 128, chips: 1 }),
    await woodTexture({ base: c.wood, grain: WOODS.oak.grain * 0.8 }, { seed: 137, size: 128, marks: true }),
    await paintTexture(c.frame, { seed: 138, size: 128, chips: 0.997, under: c.frame }),
    await metalTexture(PALETTE.steel, { seed: 137, size: 64 }),
    await atlasTexture(),
  ];
  if (source.folding) foldingDesk(row, source); else draftingDesk(row, source);
  exactSize(row);
  // Thin stationery on a tilted board has a tall axis-aligned bounds box. Keep
  // the shared baker's contact rays short so that it cannot cast a broad grey patch.
  return { materials, textures, bake: { strength: 0.20, far: 0.035, rays: 48 } };
}

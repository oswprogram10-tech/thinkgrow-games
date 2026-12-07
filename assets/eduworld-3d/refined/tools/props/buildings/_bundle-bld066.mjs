// C13 neighbourhood laundry / alterations shops. The original hip, terrace, rooftop room,
// canopy returns, 10 cm posts, shop counters and facade openings are kept at their measured sizes.
import { allParts, box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, roofTexture, drawing } from '../../style.mjs';

const linear = (c) => c.map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
const rgba = (c) => [...linear(c), 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const C = PALETTE;

async function sharedTextures() {
  const cream = hex(C.ivory), teal = hex(mix(C.teal, C.charcoal, 0.48));
  const navy = hex(C.navy), clay = hex(C.clay), brass = hex(C.brass);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${cream}"/>
    <g font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle">
      <rect x="0" y="0" width="512" height="128" fill="${teal}"/>
      <rect x="7" y="7" width="498" height="114" rx="5" fill="none" stroke="${cream}" stroke-width="3"/>
      <g stroke="${cream}" fill="none" stroke-width="5"><rect x="24" y="28" width="67" height="72" rx="8"/><circle cx="57" cy="68" r="21"/><path d="M38 66q19 18 38 0"/><path d="M36 40h19m12 0h9"/></g>
      <text x="303" y="69" font-size="62" fill="${cream}">셀프빨래방</text>
      <text x="303" y="103" font-size="23" fill="${cream}">세탁 · 건조 · 이불 / 24시간</text>
      <rect x="0" y="128" width="512" height="128" fill="${navy}"/>
      <rect x="7" y="135" width="498" height="114" rx="5" fill="none" stroke="${cream}" stroke-width="3"/>
      <g stroke="${cream}" fill="none" stroke-width="6"><circle cx="39" cy="218" r="13"/><circle cx="76" cy="218" r="13"/><path d="M46 207l35-55m-12 55l-36-55"/></g>
      <text x="304" y="199" font-size="67" fill="${cream}">옷수선집</text>
      <text x="304" y="231" font-size="23" fill="${cream}">한 땀 한 땀, 정성껏 고쳐요</text>
      <g fill="${teal}"><rect x="4" y="260" width="120" height="120" rx="5" fill="none" stroke="${teal}" stroke-width="4"/>
        <text x="64" y="296" font-size="31">영업중</text><text x="64" y="327" font-size="20">어서오세요</text><text x="64" y="357" font-size="21">OPEN</text></g>
      <rect x="128" y="256" width="128" height="128" fill="${teal}"/>
      <g fill="${cream}"><text x="192" y="285" font-size="24">이용안내</text><text x="192" y="317" font-size="21">세탁 · 건조</text><text x="192" y="344" font-size="21">이불 세탁</text><text x="192" y="371" font-size="20">24시간 운영</text></g>
      <rect x="256" y="256" width="128" height="128" fill="${navy}"/>
      <g fill="${cream}"><text x="320" y="285" font-size="24">수선안내</text><text x="320" y="317" font-size="21">바지 기장</text><text x="320" y="344" font-size="21">지퍼 · 단추</text><text x="320" y="371" font-size="20">당일 수선</text></g>
      <rect x="384" y="256" width="128" height="128" fill="${clay}"/>
      <g fill="${cream}"><text x="448" y="302" font-size="27">우리 동네</text><text x="448" y="343" font-size="27">작은 쉼터</text></g>
      <rect x="0" y="384" width="128" height="64" fill="${navy}"/><text x="64" y="431" font-size="40" fill="${cream}">13-2</text>
      <rect x="128" y="384" width="128" height="64" fill="${teal}"/><text x="192" y="431" font-size="40" fill="${cream}">13-3</text>
      <rect x="256" y="384" width="128" height="64" fill="${navy}"/><text x="320" y="430" font-size="38" fill="${cream}">세탁</text>
      <rect x="384" y="384" width="128" height="64" fill="${navy}"/><text x="448" y="430" font-size="38" fill="${cream}">건조</text>
      <rect x="0" y="448" width="256" height="64" fill="${teal}"/><text x="128" y="490" font-size="30" fill="${cream}">분리수거</text>
      <rect x="256" y="448" width="256" height="64" fill="${brass}"/><text x="384" y="491" font-size="30" fill="${teal}">수선 · 상담</text>
    </g></svg>`;
  return [await drawing(svg, 512, 512), await woodTexture('oak', { size: 128, marks: false }),
    await roofTexture(C.navy, { size: 128, rows: 5, seed: 1066 })];
}

function atlas(mat, x, y, z, w, h, tile, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, tw, th] = tile;
  p.uvs = p.uvs.map((value, i) => ((i % 2 ? v : u) + value * (i % 2 ? th : tw)) / 512);
  return p;
}

// Thin, outward-facing polygon; needed for the original four-sided hip (the kit's prism is a gable).
function face(material, points, wantedNormal, uv = 1) {
  const a = points[1].map((v, k) => v - points[0][k]), b = points[2].map((v, k) => v - points[0][k]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  if (n.reduce((s, v, k) => s + v * wantedNormal[k], 0) < 0) { points = [...points].reverse(); n = n.map((v) => -v); }
  const len = Math.hypot(...n); n = n.map((v) => v / len);
  const positions = points.flat(), indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const min = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k]))), max = [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k])));
  for (let k = 0; k < 3; k++) if (max[k] - min[k] < 0.002) { min[k] -= 0.001; max[k] += 0.001; }
  const p = { material, positions, normals: points.flatMap(() => n),
    uvs: points.flatMap((p) => [p[0] / uv, (Math.abs(n[1]) > 0.25 ? p[2] : p[1]) / uv]), indices, box: { min, max } };
  allParts().push(p); return p;
}

function hipRoof(m, cx, cz, w, d, eave, top) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const r0 = [cx - w / 4, top, cz], r1 = [cx + w / 4, top, cz];
  const a = [x0, eave, z0], b = [x1, eave, z0], c = [x1, eave, z1], e = [x0, eave, z1];
  face(m.roof, [a, b, r1, r0], [0, 1, -1], 1.8);
  face(m.roof, [e, c, r1, r0], [0, 1, 1], 1.8);
  face(m.roof, [a, e, r0], [-1, 1, 0], 1.8);
  face(m.roof, [b, c, r1], [1, 1, 0], 1.8);
  for (const z of [z0, z1]) box(m.roofEdge, cx, eave, z, w, 0.12, 0.10);
  for (const x of [x0, x1]) box(m.roofEdge, x, eave, cz, 0.10, 0.12, d);
}

// Wall panels contain true openings, so neither panes nor their displays sit inside a solid block.
function wall(mat, x, z, width, y0, y1, cuts, facing = '+z', thickness = 0.12) {
  const levels = [...new Set([y0, y1, ...cuts.flatMap((r) => [Math.max(y0, r.y0), Math.min(y1, r.y1)])])].sort((a, b) => a - b);
  for (let i = 0; i < levels.length - 1; i++) {
    const low = levels[i], high = levels[i + 1]; if (high - low < 0.001) continue;
    const intervals = cuts.filter((r) => r.y0 < high - 0.001 && r.y1 > low + 0.001)
      .map((r) => [r.x - r.w / 2, r.x + r.w / 2]).sort((a, b) => a[0] - b[0]);
    let left = -width / 2;
    for (const [a, b] of [...intervals, [width / 2, width / 2]]) {
      if (a - left > 0.001) {
        const c = (left + a) / 2;
        if (facing === '+z') box(mat, x + c, (low + high) / 2, z, a - left, high - low, thickness);
        else box(mat, x, (low + high) / 2, z + c, thickness, high - low, a - left);
      }
      left = Math.max(left, b);
    }
  }
}

function framedWindow(m, x, y, z, w, h, facing = '+z', display = null) {
  const rotate = facing === '+x', t = 0.065;
  const local = (mat, u, v, normal, a, b, depth) => rotate
    ? box(mat, x + normal, y + v, z - u, depth, b, a)
    : box(mat, x + u, y + v, z + normal, a, b, depth);
  for (const side of [-1, 1]) {
    local(m.trim, side * (w / 2 + t / 2), 0, -0.0325, t, h + 2 * t, 0.075);
    local(m.trim, 0, side * (h / 2 + t / 2), -0.0325, w, t, 0.075);
  }
  const pane = decal(m.glass, x, y, z, w, h, facing);
  local(m.trim, 0, 0, 0.010, 0.035, h, 0.024);
  local(m.trim, 0, -h * 0.045, 0.010, w, 0.035, 0.024);
  local(m.trim, 0, -h / 2 - 0.075, -0.020, w + 0.22, 0.07, 0.19);
  // Physical stock lives behind the opaque, original-colour glazing; the glass stays completely flat.
  if (display) {
    local(m.wood, 0, -h / 2 + 0.09, -0.17, w * 0.92, 0.045, 0.23);
    for (let i = 0; i < 3; i++) {
      const col = [m.detail, m.soft, m.accent][i];
      local(col, (i - 1) * w * 0.24, -h / 2 + 0.20, -0.17, w * 0.18, display === 'laundry' ? 0.13 : 0.22, 0.13);
      if (display === 'laundry') local(m.trim, (i - 1) * w * 0.24, -h / 2 + 0.29, -0.17, w * 0.18, 0.045, 0.13);
    }
  }
  return pane;
}

function plant(m, x, z, { y = 0, small = false, flowers = false } = {}) {
  const r = small ? 0.095 : 0.14, h = small ? 0.18 : 0.27;
  cylinder(m.pot, x, y + h / 2, z, r, h, { seg: 8, res: 2 });
  cylinder(m.soil, x, y + h + 0.004, z, r * 0.83, 0.014, { seg: 8, res: 2 });
  for (let i = 0; i < 3; i++) {
    const a = i * 2.39996, px = x + Math.cos(a) * r * 0.45, pz = z + Math.sin(a) * r * 0.45;
    box(m.leaf, px, y + h + 0.11, pz, 0.022, 0.22, 0.022);
    const p = box(m.leaf, px, y + h + 0.18, pz, 0.105, 0.19, 0.08);
    transform(p, { rotZ: (i - 1) * 25, about: [px, y + h + 0.18, pz] });
    if (flowers) cylinder(m.flower, px, y + h + 0.295, pz, 0.05, 0.045, { seg: 6, res: 2 });
  }
}

function bench(m, x, z, w = 1.12) {
  for (const sx of [-1, 1]) {
    box(m.hardware, x + sx * w * 0.34, 0.225, z, 0.055, 0.45, 0.26);
    box(m.hardware, x + sx * w * 0.34, 0.56, z - 0.10, 0.045, 0.45, 0.045);
  }
  for (const dz of [-0.085, 0.03]) box(m.wood, x, 0.46, z + dz, w, 0.065, 0.10, { uv: 0.6 });
  for (const y of [0.65, 0.79]) box(m.wood, x, y, z - 0.105, w, 0.115, 0.045, { uv: 0.6 });
}

function airConditioner(m, x, y, back) {
  for (const dx of [-0.28, 0.28]) {
    box(m.hardware, x + dx, y - 0.31, back - 0.09, 0.04, 0.04, 0.19);
    box(m.hardware, x + dx, y - 0.22, back - 0.01, 0.04, 0.22, 0.035);
  }
  roundedBox(m.trim, x, y, back - 0.105, 0.80, 0.48, 0.18, 0.024, { seg: 1, res: 2 });
  cylinder(m.hardware, x - 0.13, y, back - 0.207, 0.17, 0.018, { axis: 'z', seg: 12, res: 2 });
  cylinder(m.steel, x - 0.13, y, back - 0.22, 0.145, 0.012, { axis: 'z', seg: 12, res: 2 });
  for (let i = -2; i <= 2; i++) box(m.trim, x - 0.13, y + i * 0.047, back - 0.231, 0.28, 0.014, 0.012);
  for (let i = 0; i < 4; i++) box(m.hardware, x + 0.25, y - 0.12 + i * 0.075, back - 0.205, 0.16, 0.018, 0.015);
  box(m.trim, x + 0.43, y - 0.29, back - 0.035, 0.045, 0.63, 0.045);
}

function washerBank(m, x, z) {
  roundedBox(m.accent, x, 0.43, z, 1, 0.66, 0.45, 0.025, { seg: 1, res: 2 });
  box(m.trim, x, 0.70, z + 0.235, 0.93, 0.07, 0.025);
  for (const dx of [-0.24, 0.24]) {
    cylinder(m.trim, x + dx, 0.49, z + 0.253, 0.17, 0.035, { axis: 'z', seg: 12, res: 2 });
    cylinder(m.glass, x + dx, 0.49, z + 0.303, 0.12, 0.035, { axis: 'z', seg: 12, res: 2 });
    box(m.hardware, x + dx + 0.12, 0.49, z + 0.3225, 0.045, 0.10, 0.025);
    cylinder(m.brass, x + dx - 0.09, 0.70, z + 0.263, 0.018, 0.012, { axis: 'z', seg: 8, res: 2 });
    box(m.hardware, x + dx + 0.06, 0.70, z + 0.256, 0.12, 0.025, 0.012);
  }
  atlas(m.atlas, x - 0.24, 0.255, z + 0.229, 0.30, 0.12, [256, 384, 128, 64]);
  atlas(m.atlas, x + 0.24, 0.255, z + 0.229, 0.30, 0.12, [384, 384, 128, 64]);
  box(m.wood, x, 0.79, z - 0.015, 1.04, 0.06, 0.46);
  for (let i = 0; i < 3; i++) box(i % 2 ? m.trim : m.soft, x - 0.22, 0.85 + i * 0.055, z - 0.04, 0.33, 0.05, 0.23);
  cylinder(m.detail, x + 0.28, 0.94, z - 0.07, 0.065, 0.24, { seg: 8, res: 2 });
  box(m.trim, x + 0.28, 1.075, z - 0.07, 0.05, 0.04, 0.05);
}

function ring(mat, x, y, z, radius, tube) {
  const p = { material: mat, positions: [], normals: [], uvs: [], indices: [] }, seg = 12, cross = 4;
  for (let i = 0; i <= seg; i++) for (let j = 0; j <= cross; j++) {
    const a = i / seg * Math.PI * 2, b = j / cross * Math.PI * 2, r = radius + Math.cos(b) * tube;
    p.positions.push(x + Math.cos(a) * r, y + Math.sin(a) * r, z + Math.sin(b) * tube);
    p.normals.push(Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)); p.uvs.push(i / seg, j / cross);
    if (i < seg && j < cross) { const k = i * (cross + 1) + j; p.indices.push(k, k + 1, k + cross + 2, k, k + cross + 2, k + cross + 1); }
  }
  p.box = { min: [x - radius - tube, y - radius - tube, z - tube], max: [x + radius + tube, y + radius + tube, z + tube] };
  allParts().push(p);
}

function tailoringCounter(m, x, z, landmarkZ) {
  box(m.wood, x, 0.43, z, 1, 0.66, 0.45, { uv: 0.7 });
  box(m.trim, x, 0.785, z, 1.05, 0.05, 0.47);
  box(m.accent, x, 0.88, z - 0.04, 0.40, 0.07, 0.20);
  roundedBox(m.trim, x - 0.12, 1.03, z - 0.06, 0.095, 0.28, 0.16, 0.015, { seg: 1, res: 2 });
  box(m.trim, x + 0.02, 1.15, z - 0.06, 0.34, 0.075, 0.16);
  box(m.hardware, x + 0.18, 1.05, z - 0.02, 0.012, 0.16, 0.012);
  cylinder(m.brass, x - 0.12, 1.23, z - 0.06, 0.035, 0.075, { seg: 8, res: 2 });
  for (let i = 0; i < 3; i++) box([m.soft, m.detail, m.accent][i], x + 0.32, 0.84 + i * 0.045, z, 0.23, 0.04, 0.26);
  // Keep the original large, upright scissors on the front of the work counter.
  for (const side of [-1, 1]) {
    box(m.brass, x + side * 0.105, 0.735, (z + 0.225 + landmarkZ - 0.025) / 2,
      0.035, 0.045, landmarkZ - 0.025 - z - 0.225);
    ring(m.brass, x + side * 0.105, 0.80, landmarkZ - 0.025, 0.073, 0.022);
    const blade = box(m.trim, x - side * 0.022, 1.025, landmarkZ - 0.028, 0.045, 0.43, 0.026);
    transform(blade, { rotZ: side * 27, about: [x - side * 0.022, 1.025, landmarkZ - 0.028] });
  }
  cylinder(m.brass, x, 0.98, landmarkZ - 0.007, 0.025, 0.014, { axis: 'z', seg: 8, res: 2 });
  atlas(m.atlas, x, 0.40, z + 0.230, 0.78, 0.19, [256, 448, 256, 64]);
}

function porch(m, cx, wallZ, doorZ, canopyBottom) {
  const floor = 0.14, top = Math.min(1.92, canopyBottom - 0.03), width = 0.88, extension = doorZ - wallZ;
  box(m.stone, cx, 0.05, doorZ - 0.045, 0.96, 0.10, 0.38);
  box(m.trim, cx, 0.12, doorZ - 0.10, 0.90, 0.08, 0.28);
  box(m.floor, cx, floor + 0.015, (wallZ + doorZ) / 2, width, 0.03, extension);
  for (const side of [-1, 1]) {
    box(m.trim, cx + side * 0.4075, (floor + top) / 2, doorZ - 0.026, 0.065, top - floor, 0.075);
    box(m.trim, cx + side * 0.4075, floor + 0.20, (wallZ + doorZ) / 2, 0.065, 0.40, extension);
    box(m.trim, cx + side * 0.4075, top - 0.035, (wallZ + doorZ) / 2, 0.065, 0.07, extension);
    box(m.glass, cx + side * 0.4075, (floor + 0.40 + top - 0.07) / 2, (wallZ + doorZ) / 2,
      0.024, top - floor - 0.47, extension - 0.06);
  }
  // Front of the door itself lies exactly on the catalog entrance plane, facing +z.
  box(m.accent, cx, floor + 0.24, doorZ - 0.025, 0.72, 0.48, 0.05);
  box(m.glass, cx, (floor + 0.48 + top - 0.065) / 2, doorZ - 0.013, 0.72, top - floor - 0.545, 0.026);
  for (const side of [-1, 1]) box(m.accent, cx + side * 0.3675, (floor + top - 0.065) / 2,
    doorZ - 0.015, 0.015, top - floor - 0.065, 0.030);
  box(m.trim, cx, top - 0.0325, doorZ - 0.026, width, 0.065, 0.075);
  box(m.trim, cx, floor + 0.48, doorZ + 0.003, 0.72, 0.045, 0.035);
  for (const dx of [-0.29, 0.29]) box(m.brass, cx + dx, 0.98, doorZ + 0.035, 0.025, 0.28, 0.035);
  atlas(m.atlas, cx, 1.37, doorZ + 0.005, 0.29, 0.29, [0, 256, 128, 128]);
  // The little entry lamp and mailbox are fixed to the porch returns.
  box(m.hardware, cx + 0.46, 1.67, doorZ - 0.025, 0.08, 0.18, 0.10);
  box(m.light, cx + 0.46, 1.67, doorZ + 0.035, 0.06, 0.13, 0.025);
  box(m.hardware, cx - 0.44, 0.77, doorZ - 0.06, 0.10, 0.22, 0.10);
  box(m.brass, cx - 0.44, 0.83, doorZ - 0.002, 0.075, 0.015, 0.018);
}

function rearDoor(m, x, back) {
  box(m.trim, x, 0.965, back - 0.03, 0.81, 1.57, 0.08);
  box(m.accent, x, 0.905, back - 0.105, 0.65, 1.45, 0.06);
  for (const dx of [-0.20, 0, 0.20]) box(m.brass, x + dx, 0.905, back - 0.141, 0.014, 1.20, 0.012);
  box(m.brass, x - 0.20, 0.91, back - 0.18, 0.028, 0.12, 0.045);
  box(m.stone, x, 0.05, back - 0.09, 0.90, 0.10, 0.25);
}

export async function makeShop(row, kind) {
  const expanded = /-b-v1$/.test(row.short || row.id), laundry = kind === 'laundry';
  const cx = expanded ? -0.1375 : 0, cz = expanded ? -0.5375 : -0.3325;
  const bw = row.w - (expanded ? 0.775 : 0.50), bd = row.d - (expanded ? 1.575 : 1.165);
  const front = cz + bd / 2, back = cz - bd / 2, left = cx - bw / 2, right = cx + bw / 2;
  const eave = expanded ? 4.13 : 2.63, canopy = expanded ? 2.15 : 1.95;
  const look = laundry
    ? (expanded ? { wall: C.mint, accent: C.teal, canopy: C.clay, detail: C.sky, soft: C.butter }
      : { wall: C.cream, accent: C.teal, canopy: C.sage, detail: C.sky, soft: C.mint })
    : (expanded ? { wall: C.butter, accent: C.navy, canopy: C.blush, detail: C.peach, soft: C.lilac }
      : { wall: C.peach, accent: C.navy, canopy: C.sage, detail: C.blush, soft: C.butter });
  const materials = [], m = {};
  const solid = (key, name, col) => { m[key] = materials.length; materials.push({ name, color: rgba(col) }); };
  solid('wall', 'Flat pastel painted masonry', look.wall);
  solid('inner', 'Light inner plaster', C.ivory);
  solid('trim', 'Original 65 mm ivory window frames', C.ivory);
  solid('stone', 'Warm foundation stone', C.sand);
  solid('floor', 'Entry tile', C.cream);
  solid('accent', 'Shop painted trim', look.accent);
  solid('canopy', 'Original canopy colour', look.canopy);
  solid('detail', 'Small shop details', look.detail);
  solid('soft', 'Folded fabrics', look.soft);
  solid('hardware', 'Dark iron brackets', C.charcoal);
  solid('steel', 'Matte steel', C.steel);
  solid('brass', 'Warm brass handles', C.brass);
  solid('pot', 'Terracotta pots', C.clay);
  solid('soil', 'Plant soil', WOODS.walnut.base.map((v) => v * 0.42));
  solid('leaf', 'Sage leaves', mix(C.sage, C.teal, 0.4));
  solid('flower', 'Flower buds', laundry ? C.butter : C.blush);
  solid('light', 'Warm porch light', C.butter);
  solid('roofEdge', 'Blue grey roof edges', mix(C.navy, C.teal, 0.15));
  m.glass = materials.length;
  materials.push({ name: 'Original clean flat mint glass', color: [0.3467, 0.624, 0.5583, 1] });
  m.atlas = materials.length; materials.push({ name: 'Shared Korean signboard atlas', texture: 0 });
  m.wood = materials.length; materials.push({ name: 'Shared oak counters and bench', texture: 1 });
  m.roof = materials.length; materials.push({ name: 'Shared blue slate roof', texture: 2 });

  // Only the original plinth, plus local entrance steps; no surrounding pavement slab.
  box(m.stone, cx, 0.10, cz, bw + 0.15, 0.16, bd + 0.15);
  box(m.floor, cx, 0.195, cz, bw - 0.12, 0.03, bd - 0.12);
  box(m.inner, cx, eave - 0.055, cz, bw, 0.11, bd);

  const frontWindows = [-0.31, 0.30].map((f) => ({ x: bw * f, w: bw * 0.24, y: 1.155, h: 1.08 }));
  const upperWindows = expanded ? [-0.31, 0, 0.30].map((f) => ({ x: bw * f, w: bw * 0.20, y: 3.555, h: 0.62 })) : [];
  const frontCuts = [...frontWindows, ...upperWindows].map((p) => ({ x: p.x, w: p.w + 0.13, y0: p.y - p.h / 2 - 0.065, y1: p.y + p.h / 2 + 0.065 }));
  frontCuts.push({ x: row.entrance.x - cx, w: 0.88, y0: 0.18, y1: 1.94 });
  wall(m.wall, cx, front - 0.06, bw, 0.18, eave, frontCuts);
  for (const p of [...frontWindows, ...upperWindows]) framedWindow(m, cx + p.x, p.y, front + 0.070, p.w, p.h, '+z', kind);

  const sideWindows = [-0.27, 0.22].map((f) => ({ x: bd * f, w: 0.65, y0: 0.65, y1: 1.63 }));
  wall(m.wall, right - 0.06, cz, bd, 0.18, eave, sideWindows.map((p) => ({ ...p, w: 0.78 })), '+x');
  for (const p of sideWindows) framedWindow(m, right + 0.070, 1.14, cz + p.x, 0.65, 0.85, '+x', kind);
  box(m.wall, left + 0.06, (0.18 + eave) / 2, cz, 0.12, eave - 0.18, bd);
  box(m.wall, cx, (0.18 + eave) / 2, back + 0.06, bw, eave - 0.18, 0.12);
  for (const x of [left + 0.045, right - 0.045]) box(m.trim, x, (0.18 + eave) / 2, front + 0.008, 0.09, eave - 0.18, 0.03);
  // Front and rear drainpipes meet the gutters, with wall clips and a ground elbow.
  for (const [x, z] of [[right - 0.14, back - 0.06], [left + 0.13, front + 0.04]]) {
    cylinder(m.accent, x, eave / 2, z, 0.035, eave - 0.08, { seg: 8, res: 5 });
    const gutterZ = z < cz ? back - 0.20 : front + 0.20;
    box(m.accent, x, eave - 0.025, (z + gutterZ) / 2, 0.07, 0.07, Math.abs(gutterZ - z) + 0.07);
    for (const y of [0.35, 1.65, ...(expanded ? [3.35] : [])]) box(m.hardware, x, y, z, 0.09, 0.025, 0.09);
    box(m.accent, x, 0.065, z + 0.045, 0.07, 0.07, 0.12);
  }

  const canopyW = bw + (expanded ? 0.45 : 0.20), canopyD = expanded ? 1.35 : 0.90;
  const canopyFront = expanded ? row.d / 2 : front + 0.88;
  const canopyBack = canopyFront - canopyD;
  box(m.canopy, cx, canopy + 0.065, (canopyBack + canopyFront) / 2, canopyW, 0.13, canopyD);
  box(m.accent, cx, canopy + 0.025, canopyFront - 0.018, canopyW, 0.08, 0.035);
  // Stripes are thin applied canvas strips, offset above the structural canopy.
  const stripeCount = Math.floor(canopyW / 0.39);
  for (let i = 0; i < stripeCount; i++) {
    const x = cx + (i - (stripeCount - 1) / 2) * 0.39;
    box(m.trim, x, canopy + 0.134, (canopyBack + canopyFront) / 2, 0.16, 0.008, canopyD - 0.04);
    box(m.trim, x, canopy + 0.035, canopyFront - 0.004, 0.16, 0.07, 0.008);
  }
  if (expanded) {
    box(m.canopy, right + 0.20, canopy + 0.065, cz, 0.65, 0.13, bd + 0.25);
    for (const x of [left - 0.125, right + 0.125]) {
      box(m.brass, x, canopy / 2, canopyFront - 0.10, 0.10, canopy, 0.10);
      box(m.hardware, x, 0.04, canopyFront - 0.10, 0.10, 0.08, 0.10);
    }
  }

  const signY = expanded ? 2.705 : 2.545, signZ = front + 0.395;
  roundedBox(m.trim, cx, signY, signZ, 1.65, 0.75, 0.09, 0.025, { seg: 1, res: 3 });
  for (const dx of [-0.55, 0.55]) {
    box(m.hardware, cx + dx, signY, (front + signZ - 0.045) / 2, 0.04, 0.07, signZ - 0.045 - front);
    box(m.hardware, cx + dx, (canopy + 0.13 + signY - 0.375) / 2, signZ, 0.04, Math.max(0.06, signY - 0.375 - canopy - 0.13), 0.06);
  }
  atlas(m.atlas, cx, signY, signZ + 0.050, 1.57, 0.67, [0, laundry ? 0 : 128, 512, 128]);
  porch(m, row.entrance.x, front, row.entrance.z, canopy);
  rearDoor(m, cx - bw * 0.29, back);
  airConditioner(m, cx + bw * 0.25, expanded ? 2.85 : 2.08, back);
  box(m.accent, row.entrance.x + 0.59, 1.71, front + 0.007, 0.27, 0.145, 0.014);
  atlas(m.atlas, row.entrance.x + 0.59, 1.71, front + 0.018, 0.25, 0.125, [laundry ? 0 : 128, 384, 128, 64]);

  const counterX = cx - bw * 0.32, counterZ = front + 0.58;
  if (laundry) washerBank(m, counterX, counterZ);
  else tailoringCounter(m, counterX, counterZ, row.d / 2);
  bench(m, cx + bw * 0.29, front + 0.43, expanded ? 1.20 : 1.02);
  plant(m, cx + bw * 0.43, front + 0.68, { small: true, flowers: !laundry });
  plant(m, cx - bw * 0.43, front + 0.52, { small: true, flowers: laundry });
  // A wall-mounted service board, rather than a second large shop sign.
  box(m.wood, right + 0.034, 1.76, cz - 0.02, 0.06, 0.54, 0.39);
  atlas(m.atlas, right + 0.069, 1.76, cz - 0.02, 0.35, 0.48, [laundry ? 128 : 256, 256, 128, 128], '+x');
  for (let i = 0; i < 2; i++) {
    const x = cx + bw * 0.36 + (i - 0.5) * 0.28;
    box(i ? m.soft : m.accent, x, 0.22, back - 0.12, 0.24, 0.44, 0.22);
    box(m.hardware, x, 0.45, back - 0.12, 0.25, 0.04, 0.23);
    atlas(m.atlas, x, 0.28, back - 0.234, 0.20, 0.06, [0, 448, 256, 64], '-z');
  }

  if (!expanded) {
    hipRoof(m, cx, cz, row.w - 0.10, bd + 0.40, 2.63, row.h);
    // Low vent sits below the original ridge height and follows the back roof slope.
    const vx = cx + bw * 0.30, vz = cz - 0.75, roofY = 2.63 + 0.70 * (1 - 0.75 / ((bd + 0.40) / 2));
    box(m.roofEdge, vx, roofY + 0.055, vz, 0.22, 0.16, 0.24);
    box(m.steel, vx, roofY + 0.15, vz, 0.28, 0.04, 0.28);
  } else {
    // Original flat terrace, 10 cm parapet and off-centre gabled rooftop room.
    box(m.roofEdge, cx, 4.195, cz, bw + 0.40, 0.13, bd + 0.40);
    for (const x of [left - 0.20, right + 0.20]) box(m.wall, x, 4.27, cz, 0.10, 0.28, bd + 0.40);
    for (const z of [back - 0.20, front + 0.20]) box(m.wall, cx, 4.27, z, bw + 0.40, 0.28, 0.10);
    const rx = cx - bw * 0.25, rz = cz - bd * 0.20, rw = bw * 0.36, rd = bd * 0.55;
    box(m.stone, rx, 4.22, rz, rw + 0.15, 0.16, rd + 0.15);
    box(m.inner, rx, 4.625, rz, rw, 0.65, rd);
    prism(m.roof, m.roofEdge, rx, 4.95, rz, rw + 0.40, rd + 0.40, 0.70, { ridge: 'x', slab: 0.08, uv: 1.8, res: 0 });
    for (const z of [rz - (rd + 0.49) / 2, rz + (rd + 0.49) / 2]) box(m.roofEdge, rx, 4.90, z, rw + 0.40, 0.12, 0.09);
    roundedBox(m.roofEdge, rx, row.h - 0.05, rz, rw + 0.40, 0.10, 0.10, 0.015, { seg: 1, res: 4 });
    box(m.accent, rx + rw * 0.15, 4.59, rz + rd / 2 + 0.012, 0.36, 0.49, 0.024);
    box(m.brass, rx + rw * 0.23, 4.58, rz + rd / 2 + 0.032, 0.018, 0.06, 0.025);
    const tx = cx + bw * 0.24, tz = cz - bd * 0.15;
    for (const dx of [-0.22, 0.22]) box(m.hardware, tx + dx, 4.37, tz, 0.07, 0.22, 0.36);
    cylinder(m.detail, tx, 4.74, tz, 0.36, 0.65, { seg: 12, res: 2 });
    for (const y of [4.47, 4.74, 5.02]) cylinder(m.trim, tx, y, tz, 0.367, 0.035, { seg: 12, caps: false, res: 2 });
    cylinder(m.roofEdge, tx, 5.085, tz, 0.38, 0.04, { seg: 12, res: 2 });
    box(m.trim, tx + 0.28, 4.57, tz + 0.28, 0.045, 0.66, 0.045);
    plant(m, cx + bw * 0.25, front - 0.12, { y: 4.26, small: true, flowers: true });
    plant(m, cx + bw * 0.37, front - 0.12, { y: 4.26, small: true });
    // Small roof-mounted drying rail stays below the existing rooftop room, clear of its roof.
    const lineX = cx + bw * 0.23, lineZ = front - 0.51, lineW = Math.min(1.12, bw * 0.23);
    for (const side of [-1, 1]) box(m.hardware, lineX + side * lineW / 2, 4.585, lineZ, 0.035, 0.65, 0.035);
    box(m.steel, lineX, 4.905, lineZ, lineW + 0.04, 0.025, 0.025);
    for (let i = 0; i < 2; i++) {
      const x = lineX + (i - 0.5) * 0.42, clothH = laundry ? 0.32 : 0.42;
      box(i ? m.soft : m.detail, x, 4.88 - clothH / 2, lineZ, 0.29, clothH, 0.018);
      box(m.trim, x, 4.88 - clothH + 0.025, lineZ + 0.011, 0.28, 0.025, 0.006);
      for (const dx of [-0.10, 0.10]) box(m.brass, x + dx, 4.887, lineZ, 0.025, 0.055, 0.035);
    }
  }
  return { materials, textures: await sharedTextures(), bake: { strength: 0.15 } };
}

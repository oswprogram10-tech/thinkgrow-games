// Four open teaching workshops. Structural dimensions follow the original meshes:
// A: a gable and the little left door; B: an elliptical barrel and a right annex.
// All four use the same oak, tile, brick and Korean sign atlas textures.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, woodTexture, tileTexture, brickTexture, drawing } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const rgba = (c, scale = 1) => [...c.map(v => v * scale / 255), 1];
const soft = { seg: 1, res: 12 };
const tube = { seg: 8, res: 12 };

// A small mesh helper for the actual roof profiles, leaves and leather patterns.
function face(material, points, normal, uv) {
  let ps = points.slice();
  const a = ps[1].map((v, k) => v - ps[0][k]), b = ps[2].map((v, k) => v - ps[0][k]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  if (normal && n.reduce((s, v, k) => s + v * normal[k], 0) < 0) { ps.reverse(); n = n.map(v => -v); }
  const len = Math.hypot(...n) || 1; n = n.map(v => v / len);
  const indices = [];
  for (let i = 1; i < ps.length - 1; i++) indices.push(0, i, i + 1);
  const part = {
    material, positions: ps.flat(), normals: ps.flatMap(() => n),
    uvs: uv || ps.flatMap(p => [p[0], p[2] + p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...ps.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...ps.map(p => p[k]))) },
  };
  allParts().push(part);
  return part;
}

function atlas(m, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(m, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((q, i) => i % 2 ? (v + q * rh) / 256 : (u + q * rw) / 512);
  return p;
}

async function textures() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#f8f4e8"/>
    <rect x="0" y="0" width="512" height="80" rx="6" fill="#386b60"/>
    <rect x="4" y="4" width="504" height="72" rx="5" fill="none" stroke="#d5b66f" stroke-width="3"/>
    <path d="M28 32h37v29H28zM35 32v-8q12-16 23 0v8" fill="none" stroke="#f8f4e8" stroke-width="4"/>
    <text x="284" y="42" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="34" fill="#fff5da">가죽공예 공방</text>
    <text x="282" y="64" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#e8d4ac">한 땀 한 땀 · 동네 공예교실</text>
    <rect x="0" y="80" width="512" height="80" rx="6" fill="#a65e42"/>
    <rect x="4" y="84" width="504" height="72" rx="5" fill="none" stroke="#f0dea0" stroke-width="3"/>
    <path d="M26 122h43l-4 18H30zM31 117q-1-10 9-10q5-20 17-6q13-1 11 16M38 105v-7" fill="none" stroke="#fff4d8" stroke-width="4"/>
    <text x="285" y="123" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="37" fill="#fff5da">요리체험관</text>
    <text x="284" y="145" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#fff0c3">함께 만들고 나누는 동네 부엌</text>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#386b60">
      <text x="49" y="189" font-size="23">10-1</text><text x="147" y="189" font-size="23">10-2</text>
      <text x="245" y="189" font-size="23">11-1</text><text x="343" y="189" font-size="23">11-2</text>
      <rect x="398" y="166" width="108" height="33" rx="5" fill="#386b60"/>
      <text x="452" y="190" font-size="23" fill="#fff5da">체험중</text>
      <text x="80" y="223" font-size="18">체험 안내</text><text x="80" y="246" font-size="14">10:00 - 18:00</text>
      <text x="244" y="223" font-size="17">가죽 · 도구 · 작품</text><text x="244" y="246" font-size="14">오늘도 즐거운 공예</text>
      <text x="426" y="223" font-size="17">손 씻고 시작해요</text><text x="426" y="246" font-size="14">우리 동네 요리교실</text>
    </g></svg>`;
  return [await woodTexture('oak', { size: 128, marks: false }),
    await tileTexture(P.ivory, { size: 128, count: 5, grout: P.sand }),
    await brickTexture(P.clay, { size: 128, rows: 8, mortar: P.sand }),
    await drawing(svg, 512, 256)];
}

function materials(kind, big) {
  const cooking = kind === 'cooking';
  const wall = cooking ? (big ? P.peach : P.butter) : (big ? P.mint : P.cream);
  const roof = cooking ? (big ? mix(P.navy, P.teal, 0.25) : P.clay) : (big ? mix(P.teal, P.charcoal, 0.48) : mix(P.navy, P.teal, 0.3));
  const list = [], m = {};
  const add = (key, color, extra = {}) => { m[key] = list.length; list.push({ name: key, color: rgba(color), ...extra }); };
  add('wall', wall); add('inside', P.ivory); add('trim', P.cream);
  add('roof', roof.map(v => v * (cooking && !big ? 0.78 : 0.62)));
  add('roofSeam', roof.map(v => v * (cooking && !big ? 0.68 : 0.52)));
  add('accent', cooking ? (big ? P.teal : P.clay) : (big ? P.navy : P.teal));
  add('wood', P.white, { texture: 0 }); add('tile', P.white, { texture: 1 });
  add('brick', big ? P.mint : P.cream, { texture: 2 });
  add('metal', P.steel.map(v => v * 0.64)); add('dark', P.charcoal.map(v => v * 0.58));
  add('brass', P.brass); add('leather', WOODS.walnut.base); add('clay', P.clay);
  add('leaf', mix(P.teal, P.sage, 0.35).map(v => v * 0.66)); add('flower', P.blush);
  add('light', P.butter); add('white', P.white); add('sage', P.sage); add('sky', P.sky);
  // The source wing glazing is opaque green, rather than a reflection texture.
  m.glass = list.length; list.push({ name: 'Original flat green glazing', color: [0.347, 0.624, 0.558, 1] });
  m.sign = list.length; list.push({ name: 'Shared Korean sign atlas', texture: 3 });
  return { list, m };
}

function gable(m, w, d, h) {
  const rear = -d / 2 + 0.045, front = d / 2 - 0.137, mid = -0.046;
  const eave = 3.33, ridge = 4.13, t = 0.09;
  for (const z of [rear, front]) {
    face(m.roof, [[-w / 2, eave, z], [w / 2, eave, z], [w / 2, ridge, mid], [-w / 2, ridge, mid]], [0, 1, 0]);
    face(m.roof, [[-w / 2, eave - t, z], [w / 2, eave - t, z], [w / 2, ridge - t, mid], [-w / 2, ridge - t, mid]], [0, -1, 0]);
    box(m.roofSeam, 0, eave - 0.05, z, w, 0.12, 0.09);
    const count = Math.ceil(w / 0.8);
    for (let i = 1; i < count; i++) {
      const x = -w / 2 + w * i / count;
      face(m.roofSeam, [[x - 0.009, eave + 0.005, z], [x + 0.009, eave + 0.005, z],
        [x + 0.009, ridge + 0.005, mid], [x - 0.009, ridge + 0.005, mid]], [0, 1, 0]);
    }
  }
  for (const s of [-1, 1]) face(m.roof, [[s * w / 2, eave - t, rear], [s * w / 2, eave - t, front], [s * w / 2, ridge - 0.01, mid]], [s, 0, 0]);
  // The source ridge cap fixes the exact catalog height, independently of detail.
  box(m.roofSeam, 0, h - 0.0433, mid, w, 0.0866, 0.1);
}

function barrel(m, cx, w, d, h) {
  const rear = -d / 2, front = d / 2 - 0.09, eave = h - 0.9;
  const profile = Array.from({ length: 17 }, (_, i) => {
    const a = Math.PI - i * Math.PI / 16;
    return [cx + w / 2 * Math.cos(a), eave + 0.9 * Math.sin(a)];
  });
  for (let i = 0; i < 16; i++) {
    const [x, y] = profile[i], [xx, yy] = profile[i + 1];
    face(m.roof, [[x, y, rear], [x, y, front], [xx, yy, front], [xx, yy, rear]], [0, 1, 0]);
    face(m.inside, [[x, y - 0.075, rear], [x, y - 0.075, front], [xx, yy - 0.075, front], [xx, yy - 0.075, rear]], [0, -1, 0]);
    for (const [z, nz] of [[rear, -1], [front, 1]]) {
      face(m.trim, [[x, y - 0.075, z], [x, y, z], [xx, yy, z], [xx, yy - 0.075, z]], [0, 0, nz]);
    }
    if (i > 0 && i % 2 === 0 && i !== 8) {
      const [px, py] = profile[i - 1], f = 0.025;
      face(m.roofSeam, [[x, y + 0.003, rear], [x, y + 0.003, front],
        [x + (px - x) * f, y + (py - y) * f + 0.003, front],
        [x + (px - x) * f, y + (py - y) * f + 0.003, rear]], [0, 1, 0]);
    }
  }
  for (const [z, nz] of [[rear + 0.003, -1], [front - 0.003, 1]]) {
    face(m.wall, [[profile[0][0], eave, z], ...profile.slice().reverse().map(([x, y]) => [x, y - 0.007, z])], [0, 0, nz]);
  }
}

function window(m, x, y, z, w, h, facing = '+x', shelf = true) {
  const side = facing.endsWith('x'), s = facing.startsWith('-') ? -1 : 1;
  const at = (mat, u, v, n, ww, hh, dd) => side ? box(mat, x + s * n, y + v, z - s * u, dd, hh, ww)
    : box(mat, x + s * u, y + v, z + s * n, ww, hh, dd);
  at(m.glass, 0, 0, 0.012, w - 0.08, h - 0.08, 0.018);
  for (const u of [-w / 2, w / 2]) at(m.trim, u, 0, 0.025, 0.065, h + 0.1, 0.075);
  for (const v of [-h / 2, h / 2]) at(m.trim, 0, v, 0.025, w + 0.065, 0.065, 0.075);
  at(m.trim, 0, 0, 0.048, 0.032, h - 0.065, 0.045);
  at(m.trim, 0, -h / 2 - 0.065, 0.06, w + 0.16, 0.065, 0.17);
  if (shelf) {
    // Small interior silhouettes are separated from the pane by 6 mm.
    for (const u of [-w * 0.23, w * 0.22]) {
      at(m.wood, u, -h * 0.31, 0.03, w * 0.15, h * 0.18, 0.01);
      at(m.sage, u, -h * 0.12, 0.032, w * 0.11, h * 0.18, 0.01);
    }
  }
}

function sideWall(m, x, back, front, eave, s) {
  const low = 1.24, high = 2.25, z = (back + front) / 2 - 0.3, ww = 1.03;
  box(m.wall, x, (0.18 + low) / 2, (back + front) / 2, 0.16, low - 0.18, front - back);
  box(m.wall, x, (high + eave) / 2, (back + front) / 2, 0.16, eave - high, front - back);
  for (const [a, b] of [[back, z - ww / 2], [z + ww / 2, front]]) box(m.wall, x, (low + high) / 2, (a + b) / 2, 0.16, high - low, b - a);
  window(m, x + s * 0.081, (low + high) / 2, z, ww, high - low, s > 0 ? '+x' : '-x');
}

function plant(m, x, z, y = 0.18, flowering = false) {
  cylinder(m.clay, x, y + 0.13, z, 0.145, 0.26, tube);
  cylinder(m.leather, x, y + 0.267, z, 0.123, 0.018, tube);
  box(m.leaf, x, y + 0.44, z, 0.025, 0.37, 0.025);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4, dx = Math.cos(a) * 0.2, dz = Math.sin(a) * 0.2, yy = y + 0.37 + i * 0.043;
    const ps = [[x, yy, z], [x + dx * 0.6 - dz * 0.3, yy + 0.1, z + dz * 0.6 + dx * 0.3],
      [x + dx, yy + 0.16, z + dz], [x + dx * 0.6 + dz * 0.3, yy + 0.1, z + dz * 0.6 - dx * 0.3]];
    face(m.leaf, ps); face(m.leaf, ps.slice().reverse());
  }
  if (flowering) cylinder(m.flower, x, y + 0.76, z, 0.085, 0.07, { ...tube, seg: 6 });
}

function bench(m, x, z) {
  for (const xx of [-0.48, 0.48]) box(m.accent, x + xx, 0.385, z, 0.07, 0.41, 0.38);
  for (const zz of [-0.13, 0, 0.13]) box(m.wood, x, 0.61, z + zz, 1.2, 0.065, 0.11);
  for (const xx of [-0.48, 0.48]) box(m.accent, x + xx, 0.77, z - 0.18, 0.045, 0.53, 0.04);
  box(m.wood, x, 0.94, z - 0.18, 1.2, 0.18, 0.045);
}

function stool(m, x, z) {
  roundedBox(m.wood, x, 0.67, z, 0.39, 0.075, 0.36, 0.035, soft);
  for (const xx of [-0.125, 0.125]) box(m.accent, x + xx, 0.405, z, 0.045, 0.45, 0.25);
  box(m.accent, x, 0.32, z, 0.28, 0.035, 0.03);
}

function worktable(m, x, z, width, cooking) {
  roundedBox(cooking ? m.white : m.wood, x, 1.04, z, width, 0.09, 0.81, 0.025, soft);
  if (cooking) {
    box(m.accent, x, 0.61, z, width - 0.1, 0.77, 0.7);
    for (const dx of [-width * 0.24, width * 0.24]) {
      box(m.trim, x + dx, 0.63, z + 0.358, width * 0.43, 0.61, 0.025);
      box(m.brass, x + dx, 0.83, z + 0.383, 0.21, 0.025, 0.025);
    }
  } else {
    for (const dx of [-width / 2 + 0.1, width / 2 - 0.1]) for (const dz of [-0.29, 0.29]) box(m.accent, x + dx, 0.59, z + dz, 0.07, 0.82, 0.07);
    box(m.wood, x, 0.46, z, width - 0.13, 0.05, 0.63);
    box(m.wood, x, 0.88, z + 0.29, width - 0.1, 0.2, 0.09);
    box(m.brass, x, 0.88, z + 0.342, 0.2, 0.025, 0.025);
  }
}

function bag(m, x, y, z, color = 'leather') {
  roundedBox(m[color], x, y, z, 0.32, 0.32, 0.14, 0.025, soft);
  box(m.brass, x, y - 0.01, z + 0.076, 0.045, 0.04, 0.015);
  for (const dx of [-0.09, 0.09]) box(m.leather, x + dx, y + 0.23, z, 0.026, 0.18, 0.035);
  box(m.leather, x, y + 0.31, z, 0.2, 0.025, 0.035);
}

function leatherRoom(m, g) {
  const { cx, mainW, back, big } = g, rear = back + 0.53;
  const left = cx - mainW * (big ? 0.25 : 0.18), right = cx + mainW * 0.245;
  for (const x of [left, right]) { worktable(m, x, 0.43, 1.54, false); stool(m, x, 1.25); }
  // Cutter and a laid-out hide on the right teaching bench.
  face(m.clay, [[right - 0.57, 1.09, 0.17], [right - 0.12, 1.09, 0.1], [right + 0.44, 1.09, 0.23],
    [right + 0.5, 1.09, 0.62], [right + 0.12, 1.09, 0.74], [right - 0.22, 1.09, 0.57], [right - 0.57, 1.09, 0.63]], [0, 1, 0]);
  transform(box(m.brass, right + 0.19, 1.108, 0.35, 0.38, 0.018, 0.035), { rotY: -22, about: [right + 0.19, 1.108, 0.35] });
  box(m.wood, right - 0.28, 1.16, 0.38, 0.045, 0.14, 0.045);
  box(m.metal, right - 0.28, 1.22, 0.38, 0.16, 0.055, 0.09);
  // A recognisable sewing machine, including a free arm and hand wheel.
  box(m.dark, left, 1.11, 0.4, 0.64, 0.045, 0.37);
  roundedBox(m.accent, left - 0.18, 1.31, 0.37, 0.18, 0.36, 0.21, 0.035, soft);
  roundedBox(m.accent, left + 0.02, 1.49, 0.37, 0.48, 0.14, 0.21, 0.035, soft);
  box(m.metal, left + 0.21, 1.32, 0.37, 0.022, 0.23, 0.025);
  cylinder(m.dark, left - 0.3, 1.42, 0.37, 0.13, 0.045, { ...tube, axis: 'x' });
  cylinder(m.brass, left - 0.1, 1.62, 0.37, 0.047, 0.13, tube);
  // Pegboard, tools and shelves attach directly to the back wall.
  box(m.wood, left, 1.98, back + 0.2, 1.67, 1.32, 0.07);
  for (let i = 0; i < 5; i++) {
    const x = left - 0.58 + i * 0.29;
    box(m.brass, x, 2.26, back + 0.26, 0.032, 0.18, 0.07);
    box(m.leather, x, 2.05, back + 0.27, 0.052, 0.27, 0.045);
    box(m.metal, x, 1.89, back + 0.27, i % 2 ? 0.16 : 0.05, 0.08, 0.07);
  }
  for (const y of [0.65, 1.4, 2.2]) box(m.wood, right, y, rear, 1.72, 0.07, 0.58);
  for (const dx of [-0.83, 0.83]) box(m.accent, right + dx, 1.23, rear - 0.2, 0.055, 2.1, 0.055);
  for (let i = 0; i < 4; i++) cylinder(i % 2 ? m.clay : m.leather, right - 0.57 + i * 0.36, 0.825, rear, 0.14, 0.42, { ...tube, axis: 'z' });
  bag(m, right - 0.42, 1.595, rear, 'clay'); bag(m, right + 0.4, 1.595, rear);
  // Finished wallets and thread spools sit on the top shelf, with contrasting bindings.
  for (const dx of [-0.48, -0.08]) {
    box(m.leather, right + dx, 2.265, rear, 0.28, 0.06, 0.25);
    box(m.clay, right + dx, 2.32, rear, 0.28, 0.05, 0.25);
    box(m.brass, right + dx, 2.315, rear + 0.131, 0.035, 0.04, 0.015);
  }
  for (const dx of [0.39, 0.65]) {
    cylinder(m.trim, right + dx, 2.325, rear, 0.065, 0.18, tube);
    cylinder(m.brass, right + dx, 2.235, rear, 0.085, 0.018, tube);
    cylinder(m.brass, right + dx, 2.415, rear, 0.085, 0.018, tube);
  }
  atlas(m.sign, [160, 204, 172, 50], left, 2.79, back + 0.249, 1.65, 0.48);
  box(m.trim, left, 2.79, back + 0.22, 1.72, 0.55, 0.045);
}

function pot(m, x, y, z) {
  cylinder(m.metal, x, y + 0.14, z, 0.18, 0.27, tube);
  cylinder(m.trim, x, y + 0.286, z, 0.19, 0.024, tube);
  box(m.dark, x, y + 0.32, z, 0.09, 0.045, 0.06);
  for (const dx of [-0.23, 0.23]) box(m.dark, x + dx, y + 0.17, z, 0.13, 0.045, 0.075);
}

function cookingRoom(m, g) {
  const { cx, mainW, back, big } = g, rear = back + 0.55;
  const left = cx - mainW * (big ? 0.25 : 0.18), right = cx + mainW * 0.245;
  for (const x of [left, right]) worktable(m, x, 0.48, 1.7, true);
  stool(m, left - 0.1, 1.34); stool(m, right + 0.25, 1.34);
  box(m.wood, left - 0.05, 1.105, 0.48, 0.72, 0.04, 0.46);
  for (let i = 0; i < 3; i++) cylinder(m.clay, left - 0.2 + i * 0.17, 1.15, 0.5, 0.055, 0.035, tube);
  box(m.metal, left + 0.36, 1.133, 0.56, 0.28, 0.018, 0.065);
  box(m.leather, left + 0.54, 1.136, 0.56, 0.14, 0.025, 0.06);
  box(m.metal, right, 1.102, 0.48, 1.31, 0.035, 0.65);
  for (const dx of [-0.33, 0.33]) cylinder(m.dark, right + dx, 1.127, 0.48, 0.19, 0.018, tube);
  pot(m, right - 0.33, 1.13, 0.48);
  cylinder(m.trim, left - 0.64, 1.17, 0.51, 0.13, 0.17, tube);
  for (let i = 0; i < 3; i++) box(m.wood, left - 0.7 + i * 0.06, 1.36, 0.51, 0.025, 0.32, 0.025);
  box(m.dark, right, 0.63, 0.852, 0.72, 0.48, 0.025);
  box(m.glass, right, 0.61, 0.87, 0.61, 0.29, 0.012);
  box(m.metal, right, 0.88, 0.89, 0.63, 0.027, 0.045);
  for (const dx of [-0.28, 0, 0.28]) cylinder(m.dark, right + dx, 0.96, 0.889, 0.043, 0.03, { ...tube, axis: 'z' });
  // Back counter and tiled splashback; a double sink and a wall-mounted hood.
  box(m.sage, cx, 0.62, rear, mainW - 1, 0.87, 0.65);
  box(m.white, cx, 1.09, rear, mainW - 0.94, 0.075, 0.72);
  box(m.tile, cx, 1.59, back + 0.174, mainW - 0.65, 0.85, 0.025, { uv: 1.2 });
  for (const dx of [-0.24, 0.24]) {
    box(m.metal, left + dx, 1.136, rear, 0.41, 0.018, 0.44);
    box(m.sky, left + dx, 1.148, rear, 0.32, 0.015, 0.35);
  }
  cylinder(m.metal, left, 1.32, rear - 0.22, 0.025, 0.36, tube);
  box(m.metal, left, 1.5, rear - 0.11, 0.05, 0.045, 0.24);
  box(m.metal, right, 2.32, back + 0.44, 1.31, 0.22, 0.59);
  box(m.dark, right, 2.195, back + 0.44, 1.18, 0.02, 0.48);
  box(m.metal, right, 2.7, back + 0.26, 0.37, 0.56, 0.2);
  for (const dx of [-0.55, 0.55]) {
    box(m.wood, cx + dx, 2.13, back + 0.35, 0.8, 0.065, 0.4);
    for (let i = 0; i < 3; i++) cylinder(i % 2 ? m.clay : m.sage, cx + dx - 0.24 + i * 0.24, 2.29, back + 0.36, 0.075, 0.25, tube);
  }
  box(m.trim, left, 2.65, back + 0.21, 1.58, 0.5, 0.05);
  atlas(m.sign, [336, 204, 176, 50], left, 2.65, back + 0.24, 1.51, 0.43);
  plant(m, cx, rear, 1.13);
}

function door(m, row, big, cooking) {
  const { x, z } = row.entrance, w = big ? 0.42 : 0.65, h = big ? 1.4 : 1.6;
  const surroundW = big ? 0.58 : 0.81;
  if (!big) {
    // Retain the source's narrow 1.06 m wall strip, cut around its actual door.
    const side = (1.06 - w) / 2, wallZ = row.d / 2 - 0.327;
    for (const s of [-1, 1]) box(m.wall, x + s * (w / 2 + side / 2), 0.18 + h / 2, wallZ, side, h, 0.18);
    box(m.wall, x, (0.18 + h + 2.88) / 2, wallZ, 1.06, 2.88 - 0.18 - h, 0.18);
  }
  // A real opening: keep the workshop's cut-away front open around its narrow entry.
  // The B door belongs to the annex's front, while the A door sits at the edge of the open bay.
  const jamb = Math.max(0.055, (surroundW - w) / 2);
  for (const s of [-1, 1]) box(m.wall, x + s * (w / 2 + jamb / 2), 0.18 + (h + 0.22) / 2, z - 0.12, jamb, h + 0.22, 0.22);
  box(m.wall, x, 0.18 + h + 0.11, z - 0.12, surroundW, 0.22, 0.22);
  box(m.accent, x, 0.18 + h / 2, z - 0.025, w, h, 0.05);
  for (const s of [-1, 1]) box(m.trim, x + s * (w / 2 + 0.035), 0.18 + h / 2, z + 0.004, 0.06, h + 0.12, 0.07);
  box(m.trim, x, 0.18 + h + 0.035, z + 0.004, w + 0.13, 0.06, 0.07);
  // The source door is an opaque painted leaf, not a glazed panel.
  for (const s of [-1, 0, 1]) box(m.trim, x + s * w * 0.27, 0.18 + h * 0.55, z + 0.012, 0.018, h * 0.78, 0.012);
  box(m.trim, x, 0.18 + h * 0.18, z + 0.012, w * 0.58, 0.035, 0.012);
  // The handle ends exactly at the A footprint's front extent.
  const handleD = big ? 0.055 : row.d / 2 - z;
  box(m.brass, x + w * 0.27, 0.18 + h * 0.51, z + handleD / 2, 0.032, 0.17, handleD);
  box(m.trim, x, 0.09, z - 0.1, surroundW + 0.12, 0.18, 0.28);
  if (big) box(m.brick, x, 0.04, z + 0.14, 1.55, 0.08, 0.3);
  const canopyY = 0.18 + h + 0.22;
  box(m.accent, x, canopyY, z - 0.025, surroundW + 0.15, 0.065, 0.14);
  for (const dx of [-surroundW * 0.37, surroundW * 0.37]) box(m.brass, x + dx, canopyY - 0.11, z - 0.045, 0.025, 0.2, 0.08);
  const nx = x + (big ? -0.42 : 0), ny = big ? 1.7 : canopyY + 0.43;
  const numberZ = z - (big ? 0.13 : 0.18);
  box(m.accent, nx, ny, numberZ, 0.27, 0.18, 0.075);
  const number = cooking ? (big ? 3 : 2) : (big ? 1 : 0);
  atlas(m.sign, [number * 98, 160, 98, 40], nx, ny, numberZ + 0.0425, 0.24, 0.13);
  box(m.metal, x, canopyY + 0.18, z - 0.17, 0.06, 0.08, 0.14);
  box(m.metal, x, canopyY + 0.18, z - 0.065, 0.06, 0.24, 0.12);
  box(m.light, x, canopyY + 0.19, z + 0.006, 0.16, 0.14, 0.06);
  atlas(m.sign, [396, 160, 116, 40], x, 0.18 + h * 0.73, z + 0.013, w * 0.73, 0.12);
}

function annex(m, row) {
  const { x, z } = row.entrance, back = -z + 0.06, front = z - 0.15, d = front - back;
  box(m.brick, x, 0.1, -0.045, 1.55, 0.16, d + 0.15);
  box(m.wall, x, 1.28, -0.045, 1.4, 2.2, d);
  for (const s of [-1, 1]) for (const zz of [-d * 0.27 - 0.045, d * 0.27 - 0.045]) window(m, x + s * 0.704, 1.145, zz, 0.6, 0.7, s > 0 ? '+x' : '-x');
  for (const dx of [-0.35, 0.35]) window(m, x + dx, 1.22, back - 0.005, 0.27, 0.65, '-z', false);
  box(m.roof, x, 2.445, -0.045, 1.8, 0.13, d + 0.4);
  for (const dx of [-0.925, 0.925]) box(m.wall, x + dx, 2.52, -0.045, 0.05, 0.28, d + 0.5);
  for (const zz of [-(d + 0.45) / 2 - 0.045, (d + 0.45) / 2 - 0.045]) box(m.wall, x, 2.52, zz, 1.85, 0.28, 0.05);
  // Small roof vent supported on the original annex's flat deck.
  cylinder(m.metal, x, 2.72, -0.45, 0.14, 0.42, tube);
  cylinder(m.roofSeam, x, 2.94, -0.45, 0.21, 0.055, tube);
}

function services(m, row, g, cooking) {
  const { cx, mainW, back, front, eave, big } = g;
  // An outdoor condenser and its wall brackets on the back, entirely in-bounds.
  const acx = cx + mainW * 0.28, acz = back - (big ? 0.035 : 0.069);
  roundedBox(m.trim, acx, 1.0, acz, 0.82, 0.5, 0.13, 0.035, soft);
  cylinder(m.metal, acx + 0.13, 1.0, acz - 0.075, 0.19, 0.018, { ...tube, axis: 'z', seg: 12 });
  for (let i = 0; i < 5; i++) box(m.dark, acx + 0.13, 0.85 + i * 0.075, acz - 0.087, 0.31, 0.015, 0.012);
  for (const dx of [-0.28, 0.28]) {
    box(m.metal, acx + dx, 0.69, back - 0.035, 0.035, 0.15, 0.16);
    box(m.metal, acx + dx, 0.85, back - 0.02, 0.035, 0.31, 0.025);
  }
  if (big) {
    const pipex = cx - mainW / 2 - 0.05, pipez = back + 0.31;
    const gutterX = cx - (row.w - 1.4) / 2 + 0.04;
    cylinder(m.accent, gutterX, eave - 0.055, -0.045, 0.035, row.d - 0.16, { ...tube, axis: 'z' });
    for (const z of [back + 0.3, 0, front - 0.3]) box(m.accent, gutterX, eave - 0.04, z, 0.08, 0.08, 0.045);
    cylinder(m.accent, pipex, (eave + 0.045) / 2, pipez, 0.035, eave - 0.155, tube);
    box(m.accent, (pipex + gutterX) / 2, eave - 0.065, pipez, Math.abs(pipex - gutterX) + 0.07, 0.07, 0.07);
    for (const y of [0.5, 1.7, 2.8]) box(m.brass, pipex + 0.035, y, pipez, 0.105, 0.045, 0.09);
    box(m.accent, pipex, 0.1, pipez + 0.055, 0.07, 0.07, 0.15);
  } else {
    const pipex = cx - mainW / 2 + 0.22, pipez = back - 0.06;
    cylinder(m.accent, pipex, (eave + 0.1) / 2, pipez, 0.035, eave - 0.1, tube);
    for (const y of [0.5, 1.7, 2.8]) box(m.brass, pipex, y, pipez + 0.045, 0.09, 0.045, 0.09);
    box(m.accent, pipex + 0.08, 0.13, pipez, 0.16, 0.07, 0.07);
    cylinder(m.accent, pipex, eave + 0.035, pipez, 0.035, 0.07, tube);
  }
  // Interior ceiling lights hang from beams; they do not seal the opening.
  for (const dx of [-mainW * 0.24, mainW * 0.24]) {
    box(m.trim, cx + dx, eave - 0.18, 0, 0.045, 0.31, 0.045);
    box(m.accent, cx + dx, eave - 0.34, 0, 0.82, 0.08, 0.24);
    box(m.light, cx + dx, eave - 0.386, 0, 0.73, 0.018, 0.2);
    box(m.trim, cx + dx, eave - 0.02, (back + front + 0.01) / 2, 0.08, 0.08, front - back - 0.15);
  }
  const bx = cx + mainW / 2 - 0.88, bz = front - 0.33;
  bench(m, bx, bz);
  plant(m, cx + mainW / 2 - 0.26, front - 0.28, 0.18, true);
  const binx = big ? row.entrance.x + 0.52 : row.entrance.x + 0.74;
  const binz = big ? row.entrance.z + 0.14 : front - 0.15, binBase = big ? 0.08 : 0.192;
  box(m.accent, binx, binBase + 0.25, binz, 0.29, 0.5, 0.28);
  box(m.trim, binx, binBase + 0.52, binz, 0.31, 0.045, 0.3);
  box(m.dark, binx, binBase + 0.42, binz + 0.144, 0.16, 0.055, 0.008);
  plant(m, cx - mainW / 2 + 0.31, front - 0.4);
  // A little admission board stands on the retained floor slab.
  const sx = cx + 0.45, sz = front - 0.18;
  for (const dx of [-0.21, 0.21]) box(m.wood, sx + dx, 0.67, sz, 0.045, 0.98, 0.12);
  box(m.wood, sx, 0.84, sz, 0.51, 0.63, 0.055);
  atlas(m.sign, [0, 202, 160, 54], sx, 0.84, sz + 0.032, 0.45, 0.56);
  if (!big) {
    // A short roof vent, below the gable ridge, touches its sloping roof.
    const vz = -row.d / 2 + 0.7, vy = 3.33 + 0.8 * (vz + row.d / 2 - 0.045) / (row.d / 2 - 0.091);
    cylinder(m.metal, cx + 1.1, vy + 0.12, vz, 0.12, 0.27, tube);
    cylinder(m.roofSeam, cx + 1.1, vy + 0.26, vz, 0.18, 0.045, tube);
  }
}

export async function makeWorkshop(row, kind) {
  const big = /-b-v/.test(row.short || row.id) || row.name.includes('B ·');
  const cooking = kind === 'cooking', { list, m } = materials(kind, big);
  const cx = big ? -0.7 : 0, mainW = row.w - (big ? 1.7 : 0.3);
  const back = -row.d / 2 + (big ? 0.135 : 0.18), front = row.d / 2 - (big ? 0.24 : 0.287);
  const eave = big ? 3.83 : 3.33, g = { cx, mainW, back, front, eave, big };
  box(m.brick, cx, 0.09, (back + 0.015 + front) / 2, mainW, 0.18, front - back - 0.015);
  box(cooking ? m.tile : m.wood, cx, 0.186, (back + 0.18 + front - 0.02) / 2, mainW - 0.33, 0.012, front - back - 0.2, { uv: cooking ? 1.4 : 2 });
  box(m.wall, cx, (eave + 0.18) / 2, back + 0.075, mainW, eave - 0.18, 0.15);
  box(m.inside, cx, (eave + 0.18) / 2, back + 0.155, mainW - 0.32, eave - 0.18, 0.008);
  for (const s of [-1, 1]) sideWall(m, cx + s * (mainW / 2 - 0.08), back + 0.015, front, eave, s);
  // These three posts remain 14 cm thick, matching the source's open bays.
  for (const dx of [-mainW / 2, 0, mainW / 2]) box(m.trim, cx + dx, (eave + 0.18) / 2, front - 0.07, 0.14, eave - 0.18, 0.14);
  box(m.wall, cx, eave - 0.105, front - 0.05, mainW, 0.45, 0.15);
  for (const bay of [-1, 1]) {
    box(m.accent, cx + bay * mainW / 4, eave - 0.275, front + 0.018, mainW / 2 - 0.25, 0.39, 0.055);
    for (const dy of [0, 0.12, 0.24]) box(m.roofSeam, cx + bay * mainW / 4, eave - 0.155 - dy, front + 0.03, mainW / 2 - 0.25, 0.07, 0.07);
  }
  // Retain the two ochre guide strips visible on each original workshop floor.
  for (const dx of [-mainW / 4, mainW / 4]) box(m.brass, cx + dx, 0.203, (back + 0.19 + front - 0.175) / 2, 0.06, 0.014, front - back - 0.365);
  if (big) { barrel(m, cx, row.w - 1.4, row.d, row.h); annex(m, row); }
  else gable(m, row.w, row.d, row.h);
  const signY = eave + 0.025, signZ = row.d / 2;
  box(m.accent, cx, signY, signZ - 0.07, 2.3, 0.66, 0.09);
  for (const dx of [-1.13, 1.13]) box(m.brass, cx + dx, signY, signZ - 0.02, 0.04, 0.66, 0.04);
  for (const dy of [-0.31, 0.31]) box(m.brass, cx, signY + dy, signZ - 0.02, 2.3, 0.04, 0.04);
  for (const dx of [-0.65, 0.65]) box(m.metal, cx + dx, eave - 0.12, (front + signZ - 0.11) / 2, 0.045, 0.18, signZ - 0.11 - front);
  atlas(m.sign, [0, cooking ? 80 : 0, 512, 80], cx, signY, signZ - 0.02, 2.2, 0.56);
  // Shallow striped awnings stay beneath the fascia and within the source bounds.
  for (const bay of [-1, 1]) {
    const start = cx + bay * mainW / 4, width = mainW / 2 - 0.3;
    for (let i = 0; i < 10; i++) {
      const x = start - width / 2 + width * (i + 0.5) / 10;
      face(i % 2 ? m.trim : m.accent, [[x - width / 20, eave - 0.42, front + 0.055], [x + width / 20, eave - 0.42, front + 0.055],
        [x + width / 20, eave - 0.49, front + 0.19], [x - width / 20, eave - 0.49, front + 0.19]], [0, 1, 0]);
    }
    box(m.accent, start, eave - 0.515, front + 0.19, width, 0.055, 0.025);
  }
  if (cooking) cookingRoom(m, g); else leatherRoom(m, g);
  door(m, row, big, cooking);
  services(m, row, g, cooking);
  return { materials: list, textures: await textures(), bake: { strength: 0.15 } };
}

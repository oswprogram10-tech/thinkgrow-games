// Tableware and classroom instruments, kept in their original layouts and colour families.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, woodTexture, paintTexture, drawing } from '../../style.mjs';

const C = {
  pan: [85, 104, 121], wood: [149, 80, 32], ivory: [255, 239, 188], turquoise: [42, 154, 159],
  cup: [23, 89, 161], keyboard: [9, 18, 32], blackKey: [16, 23, 33], darkWood: [105, 58, 29], gold: [179, 119, 38],
};
const rgba = c => [...c.map(v => v / 255), 1];
const WOOD = { base: C.wood, grain: 0.035 };
const LABELS = {
  pan: ['우리집 냄비', '정성 한 그릇'], kettle: ['따뜻한 물', '천천히 따라요'], cup: ['한 모금', '차 한 잔'],
  keys: ['도 · 레 · 미', '즐겁게 연주해요'], drum: ['둥 둥', '리듬을 느껴요'], strings: ['우리 소리', '아름다운 선율'],
};
const CELLS = {
  pan: [0, 0, 170, 128], kettle: [171, 0, 170, 128], cup: [342, 0, 170, 128],
  keys: [0, 128, 170, 128], drum: [171, 128, 170, 128], strings: [342, 128, 170, 128],
};
const ATLAS_W = 512, ATLAS_H = 256;

async function labelAtlas() {
  const accents = { pan: '#71838f', kettle: '#2a9a9f', cup: '#1759a1', keys: '#5c708c', drum: '#b37726', strings: '#955020' };
  const cells = Object.entries(CELLS).map(([key, [x, y, w, h]]) => {
    const [title, sub] = LABELS[key], accent = accents[key];
    return `<g transform="translate(${x},${y})"><rect x="3" y="3" width="164" height="122" rx="14" fill="#f8f4e8" stroke="${accent}" stroke-width="6"/><path d="M18 21V107" stroke="${accent}" stroke-width="7" stroke-linecap="round"/><text x="94" y="61" text-anchor="middle" font-family="WenQuanYi Zen Hei, sans-serif" font-size="25" font-weight="bold" fill="#343b43">${title}</text><text x="94" y="91" text-anchor="middle" font-family="WenQuanYi Zen Hei, sans-serif" font-size="14" fill="#665d50">${sub}</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="${ATLAS_W}" height="${ATLAS_H}"><rect width="100%" height="100%" fill="#e8e3d8"/>${cells}</svg>`, ATLAS_W, ATLAS_H);
}

async function woodTex(seed = 121) { return woodTexture(WOOD, { seed, size: 128, marks: false }); }
async function paint(color, seed = 121) { return paintTexture(color, { seed, size: 128, chips: 1, under: color }); }
async function atlas() { return labelAtlas(); }

function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
}

// A turned elliptical profile, closed at its first and last points. Each profile row is [radius-x, radius-z, y].
function profileSurface(material, cx, cz, profile, segments = 20) {
  const positions = [], normals = [], uvs = [], indices = [];
  const meanR = profile.map(([rx, rz]) => (rx + rz) / 2);
  for (let j = 0; j < profile.length; j++) {
    const prev = profile[Math.max(0, j - 1)], next = profile[Math.min(profile.length - 1, j + 1)];
    const dr = (meanR[Math.min(profile.length - 1, j + 1)] - meanR[Math.max(0, j - 1)]) || 0;
    const dy = next[2] - prev[2];
    let nr = dy, ny = -dr;
    const nl = Math.hypot(nr, ny) || 1; nr /= nl; ny /= nl;
    const [rx, rz, y] = profile[j];
    for (let i = 0; i <= segments; i++) {
      const a = i / segments * Math.PI * 2, co = Math.cos(a), si = Math.sin(a);
      positions.push(cx + rx * co, y, cz + rz * si);
      let nx = nr * co / Math.max(rx, 1e-5), nz = nr * si / Math.max(rz, 1e-5);
      const q = Math.hypot(nx, ny, nz) || 1; nx /= q; ny0: { ny /= q; }
      normals.push(nx, ny, nz); uvs.push(i / segments, y);
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + segments + 1, c = b + 1, d = a + 1;
    indices.push(a, b, c, a, c, d);
  }
  const part = { material, positions, normals, uvs, indices };
  part.box = bounds(positions); allParts().push(part); return part;
}

function rounded(mat, x, y, z, w, h, d, r = 0.004, opts = {}) {
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 10, uv: 0.55, ...opts });
}
function rod(mat, a, b, radius = 0.006, seg = 8) {
  const v = b.map((n, i) => n - a[i]), length = Math.hypot(...v);
  const part = cylinder(mat, 0, 0, 0, radius, length, { axis: 'y', seg, res: 10, caps: true });
  return transform(part, {
    rotX: Math.asin(v[2] / length) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI,
    move: a.map((n, i) => (n + b[i]) / 2),
  });
}
function path(mat, points, radius = 0.006, close = false, seg = 8) {
  for (let i = 1; i < points.length; i++) rod(mat, points[i - 1], points[i], radius, seg);
  if (close && points.length > 2) rod(mat, points.at(-1), points[0], radius, seg);
}
function loopXZ(mat, cx, cy, cz, rx, rz, tube = 0.005, segments = 12) {
  const points = Array.from({ length: segments }, (_, i) => {
    const a = i / segments * Math.PI * 2; return [cx + rx * Math.cos(a), cy, cz + rz * Math.sin(a)];
  });
  path(mat, points, tube, true, 6);
}
function ringY(mat, cx, y, cz, outerX, outerZ, innerX, innerZ, thickness, segments = 20) {
  const low = y - thickness / 2, high = y + thickness / 2;
  return profileSurface(mat, cx, cz, [
    [outerX, outerZ, low], [outerX, outerZ, high], [innerX, innerZ, high], [innerX, innerZ, low], [outerX, outerZ, low],
  ], segments);
}
function taperTube(mat, a, b, ra, rb, segments = 12) {
  const delta = b.map((n, i) => n - a[i]), length = Math.hypot(...delta), dir = delta.map(v => v / length);
  const ref = Math.abs(dir[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0];
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const norm = v => { const n = Math.hypot(...v) || 1; return v.map(q => q / n); };
  const u = norm(cross(dir, ref)), v = norm(cross(dir, u));
  const positions = [], normals = [], uvs = [], indices = [];
  for (let end = 0; end < 2; end++) {
    const center = end ? b : a, radius = end ? rb : ra;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments * Math.PI * 2, co = Math.cos(t), si = Math.sin(t);
      const n = [0, 1, 2].map(k => u[k] * co + v[k] * si);
      positions.push(...center.map((q, k) => q + n[k] * radius)); normals.push(...n); uvs.push(i / segments, end);
    }
  }
  for (let i = 0; i < segments; i++) { const a0 = i, b0 = segments + 1 + i; indices.push(a0, b0, b0 + 1, a0, b0 + 1, a0 + 1); }
  const part = { material: mat, positions, normals, uvs, indices };
  part.box = bounds(positions); allParts().push(part); return part;
}
function stamp(mat, key, x, y, z, w, h, facing = '+z') {
  const part = decal(mat, x, y, z, w, h, facing), [u, v, sw, sh] = CELLS[key];
  part.uvs = part.uvs.map((n, i) => i % 2
    ? (v + 1.5 + n * (sh - 3)) / ATLAS_H
    : (u + 1.5 + n * (sw - 3)) / ATLAS_W);
  return part;
}

function panGeometry(row, M) {
  const W = row.w, D = row.d, H = row.h, r = D / 2, cx = -W / 2 + r;
  // A shallow open saucepan, with the same left pan / right handle arrangement as the source.
  profileSurface(M.body, cx, 0, [
    [0, 0, 0.012], [.128, .128, .012], [.141, .141, .019], [.148, .148, .037], [.15, .15, .065],
    [.15, .15, .112], [.149, .149, .125], [.145, .145, H], [.14, .14, H], [.137, .137, .119],
    [.137, .137, .067], [.13, .13, .055], [0, 0, .055],
  ], 24);
  ringY(M.body, cx, 0.018, 0, .14, .14, .126, .126, .012, 20);
  const woodStart = -0.0063042, woodEnd = 0.2436958;
  rounded(M.wood, (woodStart + woodEnd) / 2, 0.095, 0, woodEnd - woodStart, .034, .060, .012, { uv: .34 });
  rounded(M.body, .017, .095, 0, .035, .042, .072, .008, { uv: .4 }); // ferrule, in the original pan finish
  for (const x of [.004, .030, .057]) cylinder(M.body, x, .095, .037, .005, .003, { axis: 'z', seg: 8, res: 1 });
  loopXZ(M.body, .2535, .095, 0, .0378, .0359, .005, 12);
  stamp(M.label, 'pan', cx, .091, .1503, .088, .035);
}

function kettleGeometry(row, M) {
  const D = row.d;
  profileSurface(M.ivory, 0, 0, [
    [0, 0, .012], [.095, .095, .012], [.123, .123, .028], [.14, .14, .062], [.14, .14, .139],
    [.13, .13, .174], [.111, .111, .193], [.097, .097, .20], [.081, .081, .20],
    [.078, .078, .182], [.065, .065, .166], [0, 0, .166],
  ], 24);
  // Turquoise cover and its little rolled edge retain the source's bright teal.
  profileSurface(M.teal, 0, 0, [[0, 0, .20], [.11, .11, .20], [.139, .139, .202], [.145, .145, .207], [.145, .145, .216], [.139, .139, .22], [.08, .08, .22], [0, 0, .22]], 24);
  // The squared carrying handle stays on the left; its crown and base disappear into the ivory vessel.
  path(M.wood, [[-.095, .055, 0], [-.26445, .055, 0], [-.26445, .185, 0], [-.095, .185, 0]], .008, true, 8);
  for (const y of [.065, .175]) cylinder(M.wood, -.104, y, 0, .014, .022, { axis: 'z', seg: 8, res: 1 });
  rounded(M.wood, 0, .25, 0, .040, .030, .040, .011, { uv: .4 });
  cylinder(M.wood, 0, .231, 0, .013, .012, { axis: 'y', seg: 10, res: 1 });
  // Short rising ivory spout, ending in a clearly open lip.
  const start = [.105, .113, 0], tip = [.25695, .236, 0];
  taperTube(M.ivory, start, tip, .044, .025, 12);
  stamp(M.ivory, 'kettle', tip[0] - .008, tip[1] - .005, .005, .050, .050); // pale inner glint at the pouring mouth
  // Hinge caps and the little maker's label are small and stay within the original colours.
  for (const y of [.075, .166]) cylinder(M.wood, -.108, y, .018, .010, .010, { axis: 'z', seg: 8, res: 1 });
  stamp(M.label, 'kettle', .015, .095, .1403, .105, .050);
}

function cupGeometry(row, M) {
  const centerX = -0.0088, saucerRX = .17725, saucerRZ = row.d / 2;
  profileSurface(M.ivory, centerX, 0, [
    [0, 0, 0], [.162, .166, .0015], [saucerRX * .96, saucerRZ * .97, .004],
    [saucerRX, saucerRZ, .008], [saucerRX * .99, saucerRZ * .99, .014],
    [saucerRX * .94, saucerRZ * .94, .018], [.09, .09, .018], [0, 0, .018],
  ], 24);
  ringY(M.ivory, centerX, .014, 0, .158, .16, .146, .148, .003, 24); // shallow serving groove
  ringY(M.ivory, centerX, .003, 0, .076, .078, .067, .069, .004, 20); // underside foot ring
  profileSurface(M.blue, 0, 0, [
    [0, 0, .018], [.079, .079, .018], [.102, .102, .030], [.11, .11, .052],
    [.11, .11, .188], [.108, .108, .202], [.104, .104, .21], [.094, .094, .21],
    [.092, .092, .198], [.092, .092, .062], [.084, .084, .047], [0, 0, .047],
  ], 24);
  // Open rectangular handle on the right, matching the source's +x placement.
  path(M.blue, [[.098, .160, 0], [.143, .160, 0], [.17805, .143, 0], [.17805, .070, 0], [.143, .054, 0], [.098, .054, 0]], .008, true, 8);
  stamp(M.label, 'cup', -.003, .118, .1103, .052, .028);
}

function keyboardGeometry(row, M) {
  rounded(M.case, 0, .085, 0, row.w, .17, row.d, .020, { uv: .8, res: 10 });
  // 24 warm ivory keys and the familiar two/three black-key groups.
  const left = -.3835, span = .761, pitch = span / 24, gap = .0008, keyW = pitch - gap;
  for (let i = 0; i < 24; i++) {
    const x = left + keyW / 2 + i * pitch;
    rounded(M.ivory, x, .180, .040, keyW, .030, .200, .0022, { uv: .32, res: 10 });
  }
  for (let octave = 0; octave < 3; octave++) for (const note of [0, 1, 3, 4, 5]) {
    const boundary = octave * 7 + note;
    if (boundary >= 23) continue;
    const x = left + (boundary + 1) * pitch - gap / 2;
    rounded(M.dark, x, .205, -.005, .018, .025, .110, .0022, { uv: .24, res: 10 });
  }
  // A restrained speaker grille, control keys, front legend and corner fasteners finish the instrument.
  rounded(M.case, .322, .172, -.105, .105, .004, .068, .006, { uv: .3 });
  for (let i = 0; i < 5; i++) box(M.dark, .292 + i * .015, .175, -.105, .004, .002, .045, { uv: .3 });
  for (let i = 0; i < 3; i++) cylinder(M.ivory, .355 + i * .014, .175, -.105, .0052, .003, { axis: 'y', seg: 8, res: 1 });
  for (const x of [-.382, .382]) for (const z of [-.136, .136]) cylinder(M.dark, x, .171, z, .005, .002, { axis: 'y', seg: 8, res: 1 });
  stamp(M.label, 'keys', 0, .133, .1503, .205, .036);
}

function drumGeometry(row, M) {
  cylinder(M.wood, 0, .1575, 0, .216, .285, { axis: 'y', seg: 24, bevel: .009, res: 10 });
  profileSurface(M.ivory, 0, 0, [[0, 0, 0], [.205, .204, 0], [.229, .228, .003], [.23855, .23816, .007], [.23855, .23816, .011], [.229, .228, .015], [0, 0, .015]], 24);
  profileSurface(M.ivory, 0, 0, [[0, 0, .300], [.229, .228, .300], [.23855, .23816, .304], [.23855, .23816, .311], [.229, .228, .315], [0, 0, .315]], 24);
  // Warm tension cords, rounded hoops, and eight paired tuning lugs.
  for (const y of [.031, .284]) loopXZ(M.gold, 0, y, 0, .222, .222, .0055, 16);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, x = Math.sin(a) * .222, z = Math.cos(a) * .222;
    rod(M.gold, [x, .034, z], [x, .281, z], .0048, 6);
    cylinder(M.gold, x, .049, z, .010, .020, { axis: 'y', seg: 8, bevel: .002, res: 1 });
    cylinder(M.gold, x, .266, z, .010, .020, { axis: 'y', seg: 8, bevel: .002, res: 1 });
  }
  stamp(M.label, 'drum', 0, .3153, 0, .118, .045, 'up');
}

function stringInstrumentGeometry(row, M) {
  // A compact upright wooden folk string instrument with a waisted body and the original tall neck.
  profileSurface(M.wood, 0, 0, [
    [0, 0, 0], [.129, .050, .025], [.176, .061, .080], [.199, .066, .145],
    [.20925, .06715, .220], [.203, .066, .282], [.174, .063, .325], [.143, .059, .354],
    [.155, .061, .400], [.151, .060, .454], [.129, .055, .500], [.084, .047, .548], [0, 0, .558],
  ], 16);
  rounded(M.wood, 0, .775, 0, .058, .590, .060, .010, { uv: .32 });
  rounded(M.wood, 0, 1.0675, 0, .078, .095, .120, .012, { uv: .35 });
  rounded(M.darkWood, 0, .765, .033, .052, .510, .010, .003, { uv: .28 });
  // A dark sound face at the body joint and six tiny crosswise fret markers.
  cylinder(M.night, 0, .445, .06315, .060, .008, { axis: 'z', seg: 20, bevel: .002, res: 1 });
  for (const y of [.58, .65, .72, .79, .86, .93]) box(M.gold, 0, y, .039, .046, .0022, .002, { uv: .25 });
  // Four straight strings, a bridge, and side tuning pegs remain on the front-facing (+z) plane.
  rounded(M.wood, 0, .225, .059, .102, .020, .014, .004, { uv: .25 });
  for (const x of [-.015, -.005, .005, .015]) rod(M.gold, [x, .222, .0655], [x, 1.045, .0655], .00155, 6);
  for (const y of [.965, 1.005]) for (const sx of [-1, 1]) {
    cylinder(M.gold, sx * .039, y, 0, .008, .028, { axis: 'x', seg: 8, res: 1 });
    cylinder(M.gold, sx * .053, y, 0, .006, .009, { axis: 'x', seg: 8, res: 1 });
  }
  stamp(M.label, 'strings', 0, .115, .0603, .092, .030);
}

export async function makePan(row) {
  const M = { body: 0, wood: 1, label: 2 };
  panGeometry(row, M);
  return { materials: [
    { name: 'Original blue grey pan enamel', texture: 0 }, { name: 'Original warm wooden grip', texture: 1 }, { name: 'Korean kitchen label', texture: 2 },
  ], textures: [await paint(C.pan, 121), await woodTex(122), await atlas()] };
}

export async function makeKettle(row) {
  const M = { ivory: 0, teal: 1, wood: 2, label: 3 };
  kettleGeometry(row, M);
  return { materials: [
    { name: 'Original warm ivory kettle body', texture: 0 }, { name: 'Original bright turquoise cover', texture: 1 },
    { name: 'Original warm wooden handle', texture: 2 }, { name: 'Korean kettle label', texture: 3 },
  ], textures: [await paint(C.ivory, 123), await paint(C.turquoise, 124), await woodTex(125), await atlas()] };
}

export async function makeCup(row) {
  const M = { blue: 0, ivory: 1, label: 2 };
  cupGeometry(row, M);
  return { materials: [
    { name: 'Original vivid blue cup glaze', texture: 0 }, { name: 'Original ivory saucer glaze', texture: 1 }, { name: 'Korean tea label', texture: 2 },
  ], textures: [await paint(C.cup, 126), await paint(C.ivory, 127), await atlas()] };
}

export async function makeKeyboard(row) {
  const M = { case: 0, ivory: 1, dark: 2, label: 3 };
  keyboardGeometry(row, M);
  return { materials: [
    { name: 'Original midnight keyboard case', texture: 0 }, { name: 'Original ivory keys', texture: 1 },
    { name: 'Original dark keys and controls', texture: 2 }, { name: 'Korean music legend', texture: 3 },
  ], textures: [await paint(C.keyboard, 128), await paint(C.ivory, 129), await paint(C.blackKey, 130), await atlas()] };
}

export async function makeDrum(row) {
  const M = { wood: 0, ivory: 1, gold: 2, label: 3 };
  drumGeometry(row, M);
  return { materials: [
    { name: 'Original warm brown drum shell', texture: 0 }, { name: 'Original ivory drum skins', texture: 1 },
    { name: 'Original golden brown tension fittings', color: rgba(C.gold) }, { name: 'Korean rhythm stamp', texture: 2 },
  ], textures: [await woodTex(131), await paint(C.ivory, 132), await atlas()] };
}

export async function makeStringInstrument(row) {
  const M = { wood: 0, darkWood: 1, night: 2, gold: 3, label: 4 };
  stringInstrumentGeometry(row, M);
  return { materials: [
    { name: 'Original warm instrument wood', texture: 0 }, { name: 'Original darker neck wood', texture: 1 },
    { name: 'Original deep blue black fitting', color: rgba(C.keyboard) }, { name: 'Original golden strings and fittings', color: rgba(C.gold) },
    { name: 'Korean instrument label', texture: 2 },
  ], textures: [await woodTex(133), await paint(C.darkWood, 134), await atlas()] };
}

const BUILDERS = {
  'theme-tableware-002': makePan,
  'theme-tableware-003': makeKettle,
  'theme-tableware-001': makeCup,
  'theme-instrument-003': makeKeyboard,
  'theme-instrument-001': makeDrum,
  'theme-instrument-002': makeStringInstrument,
};
export default async function make(row) {
  const builder = BUILDERS[row.short];
  if (!builder) throw new Error(`Not part of bundle prp121: ${row.short}`);
  return builder(row);
}

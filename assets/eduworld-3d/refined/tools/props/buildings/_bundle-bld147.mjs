// Shared geometry and wayfinding for the C24 bathhouse variants and village laundry.
// The bathhouse A/B pair shares its plan and details; B preserves the source's
// parapet roof and raised rooftop pavilion instead of the A hip roof.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, drawing } from '../../style.mjs';

const C = {
  bathA: {
    wall: [239, 226, 194], wall2: [225, 211, 179], base: [194, 174, 139],
    roof: [78, 108, 118], roofEdge: [55, 78, 88], trim: [250, 242, 218],
    glass: [112, 187, 184], door: [47, 112, 104], accent: [65, 130, 117],
    wood: WOODS.oak.base, dark: [61, 73, 73], steel: [155, 177, 179],
    brass: [226, 189, 108], leaf: [111, 159, 92], pot: [186, 113, 86],
    light: [255, 222, 129], blue: [135, 183, 196], rose: [214, 126, 123],
  },
  bathB: {
    wall: [236, 210, 171], wall2: [219, 189, 153], base: [176, 148, 118],
    roof: [61, 105, 92], roofEdge: [42, 76, 68], trim: [250, 237, 207],
    glass: [87, 167, 178], door: [125, 76, 87], accent: [164, 107, 80],
    wood: [175, 125, 82], dark: [63, 67, 63], steel: [159, 177, 169],
    brass: [236, 194, 106], leaf: [112, 149, 73], pot: [180, 100, 80],
    light: [255, 219, 121], blue: [133, 176, 190], rose: [203, 119, 130],
  },
  laundry: {
    wall: [232, 224, 199], wall2: [210, 211, 189], base: [178, 167, 143],
    roof: [81, 109, 123], roofEdge: [53, 76, 91], trim: [250, 243, 220],
    glass: [105, 188, 196], door: [47, 119, 130], accent: [86, 154, 160],
    wood: [174, 134, 91], dark: [61, 74, 75], steel: [162, 180, 182],
    brass: [224, 186, 100], leaf: [103, 153, 100], pot: [185, 116, 84],
    light: [255, 223, 133], blue: [135, 181, 200], rose: [214, 136, 132],
  },
};

const K = Object.fromEntries([
  'wall', 'wall2', 'base', 'roof', 'roofEdge', 'trim', 'glass', 'door', 'accent',
  'wood', 'dark', 'steel', 'brass', 'leaf', 'pot', 'light', 'blue', 'rose',
].map((key, i) => [key, i]));
K.sign = 18;

const rgba = (color) => [...color.map((v) => v / 255), 1];
const colorText = (color) => `rgb(${color.join(',')})`;
const text = (x, y, label, size, color, extra = '') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${colorText(color)}" ${extra}>${label}</text>`;

// One deterministic atlas is shared by every build in this bundle. Korean
// lettering stays on a texture rather than depending on 3D font geometry.
async function signs() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#f8f3df"/>
    <rect x="3" y="3" width="506" height="82" rx="8" fill="#315d61" stroke="#f7edce" stroke-width="5"/>
    <path d="M38 60q18-20 0-35m22 35q18-20 0-35m22 35q18-20 0-35" fill="none" stroke="#f1ce77" stroke-width="5" stroke-linecap="round"/>
    ${text(318, 43, '솔바람 찜질방', 38, P.ivory, 'font-weight="bold"')}
    ${text(318, 68, '황토방 · 숯가마 · 편안한 휴식', 16, P.butter)}
    <rect x="3" y="91" width="506" height="83" rx="8" fill="#51435d" stroke="#f3dda4" stroke-width="5"/>
    <path d="M37 148q19-19 0-38m21 38q19-19 0-38m21 38q19-19 0-38" fill="none" stroke="#f3c970" stroke-width="5" stroke-linecap="round"/>
    ${text(318, 132, '참숯 황토 찜질방', 36, P.ivory, 'font-weight="bold"')}
    ${text(318, 157, '온열 · 참숯 · 동네 쉼터', 16, P.butter)}
    <rect x="3" y="181" width="318" height="72" rx="7" fill="#397f86" stroke="#fff3d4" stroke-width="4"/>
    <circle cx="37" cy="216" r="20" fill="none" stroke="#fff3d4" stroke-width="4"/><path d="M23 218h28m-22-9 5-5m9 5 5-5m-19 18 5 5m9-5 5 5" stroke="#fff3d4" stroke-width="3" fill="none"/>
    ${text(190, 213, '공동세탁장', 30, P.ivory, 'font-weight="bold"')}
    ${text(190, 237, '우리 동네 빨래터 · 24시', 13, P.butter)}
    <rect x="329" y="181" width="86" height="72" rx="6" fill="#384e64" stroke="#f6edce" stroke-width="4"/>
    ${text(372, 216, '24-7', 24, P.ivory, 'font-weight="bold"')}${text(372, 237, '찜질방', 13, P.butter)}
    <rect x="423" y="181" width="86" height="72" rx="6" fill="#384e64" stroke="#f6edce" stroke-width="4"/>
    ${text(466, 216, '24-8', 24, P.ivory, 'font-weight="bold"')}${text(466, 237, '세탁장', 13, P.butter)}
  </svg>`;
  return drawing(svg, 512, 256);
}

async function materials(theme) {
  const colors = [
    ['Soft mineral render', theme.wall], ['Warm secondary render', theme.wall2],
    ['Sandstone footing and steps', theme.base], ['Deep slate roof finish', theme.roof],
    ['Folded slate eaves and seams', theme.roofEdge], ['Ivory window and door joinery', theme.trim],
    ['Clean flat aqua glazing', theme.glass], ['Painted neighbourhood doors', theme.door],
    ['Painted awning and fittings', theme.accent], ['Oak fixtures', theme.wood],
    ['Recesses and rubber', theme.dark], ['Galvanized steel', theme.steel],
    ['Warm brass hardware', theme.brass], ['Sage foliage', theme.leaf],
    ['Terracotta planters', theme.pot], ['Warm porch lights', theme.light],
    ['Laundry-blue details', theme.blue], ['Rose ceramic accents', theme.rose],
  ];
  const mats = colors.map(([name, color]) => ({ name, color: rgba(color) }));
  mats.push({ name: 'Shared Korean building signs and number plates', texture: 0 });
  return { materials: mats, textures: [await signs()] };
}

function b(name, x, y, z, w, h, d, options = {}) {
  return box(K[name], x, y, z, w, h, d, options);
}
function soft(name, x, y, z, w, h, d, r = 0.025) {
  return roundedBox(K[name], x, y, z, w, h, d, r, { seg: 1, res: 12 });
}
function tube(name, x, y, z, radius, length, { axis = 'y', seg = 8, caps = true } = {}) {
  return cylinder(K[name], x, y, z, radius, length, { axis, seg, caps, res: 8 });
}

function face(name, vertices, outward) {
  let points = vertices;
  const u = points[1].map((v, k) => v - points[0][k]);
  const v = points[2].map((q, k) => q - points[0][k]);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (n.reduce((sum, q, k) => sum + q * outward[k], 0) < 0) {
    points = [...points].reverse(); n = n.map((q) => -q);
  }
  const length = Math.hypot(...n) || 1;
  n = n.map((q) => q / length);
  const indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const flat = points.flat();
  const part = {
    material: K[name], positions: flat, normals: points.flatMap(() => n),
    uvs: points.flatMap((p) => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k]))),
      max: [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k]))) },
  };
  allParts().push(part);
  return part;
}

function hipRoof(w, d, eave, top, ridgeHalf) {
  const x = w / 2, z = d / 2, rise = top - eave;
  face('roof', [[-x, eave, z], [x, eave, z], [ridgeHalf, top, 0], [-ridgeHalf, top, 0]], [0, 1, 1]);
  face('roof', [[x, eave, -z], [-x, eave, -z], [-ridgeHalf, top, 0], [ridgeHalf, top, 0]], [0, 1, -1]);
  face('roof', [[-x, eave, -z], [-x, eave, z], [-ridgeHalf, top, 0]], [-1, 1, 0]);
  face('roof', [[x, eave, z], [x, eave, -z], [ridgeHalf, top, 0]], [1, 1, 0]);
  // Keep a visible but thin folded edge at the same original eave line.
  b('roofEdge', 0, eave + 0.025, z - 0.025, w, 0.07, 0.05);
  b('roofEdge', 0, eave + 0.025, -z + 0.025, w, 0.07, 0.05);
  b('roofEdge', x - 0.025, eave + 0.025, 0, 0.05, 0.07, d - 0.08);
  b('roofEdge', -x + 0.025, eave + 0.025, 0, 0.05, 0.07, d - 0.08);
  b('roofEdge', 0, top - 0.018, 0, ridgeHalf * 2, 0.036, 0.065);
  // Subtle standing seams follow the actual hip planes; they stop short of the hips.
  for (const t of [0.18, 0.36, 0.54, 0.72, 0.88]) {
    const half = x - (x - ridgeHalf) * t - 0.08;
    const y = eave + rise * t + 0.012;
    const zz = z * (1 - t);
    for (const sign of [-1, 1]) b('roofEdge', 0, y, sign * zz, half * 2, 0.018, 0.025);
    const zhalf = z * (1 - t) - 0.06;
    const xx = x - (x - ridgeHalf) * t;
    for (const sign of [-1, 1]) b('roofEdge', sign * xx, y, 0, 0.025, 0.018, zhalf * 2);
  }
}

function orientedBox(name, x, y, z, w, h, d, facing = '+z') {
  const p = b(name, x, y, z, w, h, d);
  const turn = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  if (turn) transform(p, { rotY: turn, about: [x, y, z] });
  return p;
}
function faceBox(name, x, y, z, w, h, d, facing = '+z', u = 0, v = 0, n = 0) {
  const angle = ({ '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing]) * Math.PI / 180;
  const px = x + u * Math.cos(angle) + n * Math.sin(angle);
  const pz = z - u * Math.sin(angle) + n * Math.cos(angle);
  return orientedBox(name, px, y + v, pz, w, h, d, facing);
}
function facePoint(x, y, z, u, v, n, facing) {
  const angle = ({ '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing]) * Math.PI / 180;
  return [x + u * Math.cos(angle) + n * Math.sin(angle), y + v,
    z - u * Math.sin(angle) + n * Math.cos(angle)];
}
function stamp(x, y, z, w, h, rect, facing = '+z') {
  const p = decal(K.sign, x, y, z, w, h, '+z');
  const turn = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  if (turn) transform(p, { rotY: turn, about: [x, y, z] });
  p.uvs = p.uvs.map((value, i) => ((i % 2 ? rect[1] + value * rect[3] : rect[0] + value * rect[2]) / (i % 2 ? 256 : 512)));
  return p;
}

function windowAt(x, y, z, w, h, facing = '+z', display = false) {
  // A real, inset flat pane with its frame a few centimetres forward. Small
  // display forms sit immediately behind the glass rather than texture noise.
  faceBox('dark', x, y, z, w + 0.12, h + 0.12, 0.055, facing, 0, 0, 0.006);
  faceBox('glass', x, y, z, w - 0.06, h - 0.06, 0.014, facing, 0, 0, 0.045);
  if (display) {
    for (let i = 0; i < 3; i++) {
      const u = (i - 1) * w * 0.23;
      faceBox(i === 1 ? 'blue' : 'accent', x, y, z, w * 0.17, h * 0.28, 0.014, facing,
        u, -h * 0.22 + (i % 2) * 0.08, 0.058);
      faceBox('trim', x, y, z, w * 0.18, 0.025, 0.015, facing, u, -h * 0.02, 0.06);
    }
    faceBox('wood', x, y, z, w * 0.84, 0.045, 0.045, facing, 0, -h * 0.33, 0.058);
  }
  for (const s of [-1, 1]) {
    faceBox('trim', x, y, z, 0.065, h + 0.10, 0.075, facing, s * (w / 2 + 0.005), 0, 0.079);
    faceBox('trim', x, y, z, w + 0.10, 0.065, 0.075, facing, 0, s * (h / 2 + 0.005), 0.079);
  }
  faceBox('trim', x, y, z, 0.035, h - 0.04, 0.035, facing, 0, 0, 0.087);
  faceBox('trim', x, y, z, w - 0.04, 0.035, 0.035, facing, 0, -0.03, 0.088);
  const sillDepth = facing === '+x' || facing === '-x' ? 0.16 : 0.10;
  const sillOffset = facing === '+x' || facing === '-x' ? 0.075 : 0.045;
  faceBox('base', x, y, z, w + 0.20, 0.095, sillDepth, facing, 0, -h / 2 - 0.08, sillOffset);
  faceBox('trim', x, y, z, w + 0.14, 0.045, 0.12, facing, 0, h / 2 + 0.065, 0.055);
}

function entranceDoor(x, z, { width = 0.90, height = 2.08, glassLite = true, number = null, stepZ = z + 0.12 } = {}) {
  const bottom = 0.15, centerY = bottom + height / 2;
  // A separate surround, leaf, raised panels, hardware and stone landing.
  b('dark', x, centerY, z - 0.012, width + 0.16, height + 0.16, 0.06);
  b('trim', x - width / 2 - 0.055, centerY, z + 0.025, 0.085, height + 0.12, 0.12);
  b('trim', x + width / 2 + 0.055, centerY, z + 0.025, 0.085, height + 0.12, 0.12);
  b('trim', x, bottom + height + 0.07, z + 0.025, width + 0.19, 0.09, 0.12);
  soft('door', x, centerY, z + 0.055, width, height, 0.075, 0.018);
  // Framed glass in sauna doors; laundry doors keep the source's solid painted leaves.
  if (glassLite) {
    b('dark', x, bottom + height * 0.76, z + 0.103, width * 0.60, height * 0.30, 0.018);
    b('glass', x, bottom + height * 0.76, z + 0.118, width * 0.52, height * 0.23, 0.012);
    for (const dx of [-1, 1]) b('trim', x + dx * width * 0.29, bottom + height * 0.76, z + 0.132, 0.025, height * 0.30, 0.02);
    b('trim', x, bottom + height * 0.76, z + 0.132, width * 0.58, 0.025, 0.02);
  } else {
    b('wall2', x, bottom + height * 0.68, z + 0.105, width * 0.70, height * 0.045, 0.024);
    b('wall2', x, bottom + height * 0.35, z + 0.105, width * 0.70, height * 0.045, 0.024);
  }
  b('brass', x + width * 0.32, centerY - 0.08, z + 0.13, 0.035, 0.24, 0.028);
  b('brass', x + width * 0.27, centerY - 0.08, z + 0.146, 0.13, 0.035, 0.025);
  b('steel', x - width * 0.28, centerY, z + 0.099, 0.025, height * 0.78, 0.02);
  b('base', x, 0.07, stepZ, width + 0.28, 0.14, 0.25);
  b('trim', x, 0.145, stepZ - 0.012, width + 0.14, 0.05, 0.14);
  if (number) {
    b('trim', x + width * 0.70, 2.30, z + 0.055, 0.38, 0.25, 0.06);
    stamp(x + width * 0.70, 2.30, z + 0.09, 0.34, 0.20, number);
  }
}

function signboard(x, y, z, w, h, atlasRect, facing = '+z') {
  orientedBox('dark', x, y, z, w + 0.10, h + 0.10, 0.10, facing);
  orientedBox('trim', x, y, z + 0.028, w + 0.05, h + 0.05, 0.045, facing);
  stamp(x, y, z + 0.058, w, h, atlasRect, facing);
}

function light(x, y, z) {
  b('dark', x, y, z, 0.24, 0.22, 0.12);
  b('brass', x, y - 0.035, z + 0.07, 0.18, 0.12, 0.045);
  soft('light', x, y - 0.035, z + 0.10, 0.14, 0.07, 0.035, 0.015);
}

function plant(x, z, size = 1, flowers = false) {
  const potR = 0.17 * size;
  tube('pot', x, 0.15 * size, z, potR, 0.30 * size, { seg: 9 });
  tube('base', x, 0.30 * size, z, potR + 0.015, 0.035 * size, { seg: 9, caps: false });
  tube('dark', x, 0.32 * size, z, potR - 0.025, 0.012, { seg: 8 });
  b('leaf', x, 0.58 * size, z, 0.035, 0.54 * size, 0.035);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.39996, px = x + Math.cos(a) * 0.11 * size, pz = z + Math.sin(a) * 0.11 * size;
    const leaf = b(i % 2 ? 'leaf' : 'accent', px, 0.55 * size + (i % 3) * 0.045, pz,
      0.25 * size, 0.065 * size, 0.12 * size);
    transform(leaf, { rotY: i * 71, rotZ: i % 2 ? 20 : -20, about: [px, 0.55 * size, pz] });
    if (flowers && i < 3) tube(i % 2 ? 'rose' : 'light', px, 0.84 * size, pz, 0.052 * size, 0.04 * size, { seg: 7 });
  }
}

function bench(x, z, w = 1.35) {
  for (const sx of [-1, 1]) {
    b('roofEdge', x + sx * w * 0.35, 0.23, z, 0.055, 0.42, 0.32);
    b('roofEdge', x + sx * w * 0.35, 0.58, z - 0.12, 0.045, 0.46, 0.05);
  }
  for (let i = 0; i < 3; i++) b('wood', x, 0.46, z - 0.11 + i * 0.11, w, 0.06, 0.09);
  for (let i = 0; i < 2; i++) b('wood', x, 0.68 + i * 0.12, z - 0.13, w, 0.075, 0.045);
}

function bin(x, z, blue = false) {
  soft(blue ? 'blue' : 'accent', x, 0.30, z, 0.34, 0.56, 0.32, 0.025);
  b('trim', x, 0.60, z, 0.38, 0.055, 0.35);
  b('dark', x, 0.46, z + 0.165, 0.16, 0.045, 0.018);
  b('trim', x, 0.70, z, 0.16, 0.06, 0.18);
}

function aircon(x, y, z, facing = '+x') {
  // The case and bracket are wholly inside the source footprint and touch the wall.
  faceBox('trim', x, y, z, 0.68, 0.43, 0.22, facing);
  faceBox('steel', x, y, z, 0.57, 0.33, 0.20, facing, 0, 0, 0.012);
  const fanAt = facePoint(x, y, z, 0, 0, 0.12, facing);
  const fan = tube('dark', ...fanAt, 0.135, 0.022, { axis: 'z', seg: 10 });
  const turn = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  if (turn) transform(fan, { rotY: turn, about: fanAt });
  faceBox('dark', x, y, z, 0.27, 0.27, 0.022, facing, 0, 0, 0.12);
  for (let i = -2; i <= 2; i++) faceBox('trim', x, y, z, 0.018, 0.25, 0.018, facing, i * 0.075, 0, 0.14);
  for (const dx of [-0.23, 0.23]) {
    faceBox('steel', x, y, z, 0.05, 0.045, 0.25, facing, dx, -0.29, -0.035);
    faceBox('steel', x, y, z, 0.05, 0.18, 0.045, facing, dx, -0.38, -0.09);
  }
}

function downpipes(w, d, top) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (w / 2 - 0.08), z = sz * (d / 2 - 0.08);
    tube('steel', x, top / 2, z, 0.034, top - 0.18, { seg: 7 });
    for (const y of [0.38, 1.34, top - 0.28]) b('trim', x, y, z, 0.095, 0.035, 0.09);
    b('steel', x, 0.11, z + sz * 0.015, 0.034, 0.12, 0.07);
  }
}

function bathCanopy(w, front, y) {
  const cw = Math.min(w * 0.68, 4.85), depth = 0.62, cz = front + 0.16;
  // The source's shallow green awning remains wall-mounted and un-posted.
  b('accent', 0, y, cz, cw, 0.14, depth);
  for (let i = 0; i < 14; i++) {
    const sw = cw / 14, x = -cw / 2 + (i + 0.5) * sw;
    b(i % 3 === 0 ? 'trim' : 'accent', x, y + 0.076, cz, sw * 0.22, 0.012, depth - 0.03);
    b(i % 3 === 0 ? 'trim' : 'accent', x, y - 0.077, cz + depth / 2 - 0.015, sw, 0.035, 0.025);
  }
  for (const sx of [-1, 1]) {
    const x = sx * (cw / 2 - 0.24);
    b('steel', x, y - 0.18, front + 0.11, 0.045, 0.28, 0.06);
    const brace = b('steel', x, y - 0.20, front + 0.22, 0.035, 0.035, 0.36);
    transform(brace, { rotX: sx * -19, about: [x, y - 0.20, front + 0.22] });
  }
}

function badge(x, y, z, r = 0.18) {
  tube('brass', x, y, z, r, 0.035, { axis: 'z', seg: 12 });
  for (let i = -1; i <= 1; i++) {
    const yy = y + i * 0.07;
    b('trim', x, yy, z + 0.026, 0.20, 0.018, 0.018);
    if (i < 1) b('trim', x + i * 0.08, yy + 0.032, z + 0.026, 0.018, 0.08, 0.018);
  }
}

function bathFoundationAndShell(w, d, eave, front) {
  b('base', 0, 0.075, 0, w, 0.15, d);
  // Continuous side and back walls; the street face keeps its original broad
  // windows and a central recessed entry portal, not an open cut-away.
  const wallW = w - 0.34, wallD = d - 0.36, back = -d / 2 + 0.18;
  const sideX = w / 2 - 0.17, sideD = front - back;
  b('wall', 0, (eave + 0.15) / 2, back, wallW, eave - 0.15, 0.22, { res: 1.2, uv: 1.5 });
  for (const sx of [-1, 1]) {
    b('wall', sx * sideX, (eave + 0.15) / 2, (front + back) / 2, 0.22, eave - 0.15, sideD, { res: 1.2, uv: 1.5 });
    b('base', sx * sideX, 0.31, (front + back) / 2, 0.24, 0.28, sideD);
  }
  b('wall', 0, (eave + 0.15) / 2, front - 0.10, wallW, eave - 0.15, 0.24, { res: 1.2, uv: 1.5 });
  b('base', 0, 0.31, front, wallW + 0.04, 0.28, 0.12);
  b('wall2', 0, eave - 0.15, front - 0.10, wallW, 0.30, 0.24);
  // Light ivory belt and a crisp foundation course make the original volume legible.
  b('trim', 0, 0.58, front + 0.015, wallW, 0.065, 0.055);
  b('trim', 0, 0.58, back - 0.015, wallW, 0.065, 0.055);
  for (const sx of [-1, 1]) b('trim', sx * (w / 2 - 0.16), 0.58, (front + back) / 2, 0.055, 0.065, sideD);
  return { front, back, sideX, sideD, wallW };
}

function saunaVariant(row) {
  const w = row.w, d = row.d, h = row.h;
  const eave = 3.10;
  const front = d / 2 - 0.48;
  const shell = bathFoundationAndShell(w, d, eave, front);
  hipRoof(w, d, eave, h, 1.08);
    // Original ground-floor front: two broad jade windows, a centred sign and
    // a modest forward-facing entrance beneath its shallow canopy.
    windowAt(-1.82, 1.63, front + 0.13, 1.78, 1.35, '+z', true);
    windowAt(1.82, 1.63, front + 0.13, 1.78, 1.35, '+z', true);
    const doorZ = d / 2 - 0.18;
    // Short painted side returns join the door to the original front wall.
    const returnD = doorZ - front;
    for (const sx of [-1, 1]) {
      b('wall2', sx * 0.55, 1.20, (front + doorZ) / 2, 0.12, 2.14, returnD);
      b('trim', sx * 0.55, 1.20, doorZ - 0.018, 0.14, 2.20, 0.09);
    }
    entranceDoor(0, doorZ, { width: 0.88, height: 2.05, glassLite: true,
      number: [329, 181, 86, 72], stepZ: d / 2 - 0.14 });
    bathCanopy(w, front, 2.58);
    signboard(0, 2.96, front + 0.12, 3.65, 0.48, [0, 0, 512, 88]);
    badge(-2.45, 2.75, front + 0.09, 0.15);
    light(-0.72, 2.34, doorZ - 0.04);
    windowAt(shell.sideX - 0.02, 1.65, -0.55, 1.06, 0.92, '+x', true);
    windowAt(-shell.sideX + 0.02, 1.65, -0.55, 1.06, 0.92, '-x', true);
    windowAt(-1.65, 1.58, shell.back - 0.04, 1.05, 0.88, '-z', false);
    windowAt(1.55, 1.58, shell.back - 0.04, 0.92, 0.88, '-z', false);
    // The rear elevation remains mostly quiet like the plain source, with an
    // actual vent, condenser, wall lamp and tidy service fittings.
    aircon(shell.sideX - 0.03, 1.30, -1.20, '+x');
    b('steel', 0, 2.46, shell.back - 0.08, 0.52, 0.34, 0.08);
    for (let i = 0; i < 5; i++) b('dark', -0.19 + i * 0.095, 2.46, shell.back - 0.14, 0.025, 0.24, 0.02);
    // Low roof vent rests on the back hip without changing its silhouette.
    const ventZ = -d / 2 + 0.78, ventY = eave + (h - eave) * (0.78 / (d / 2));
    b('steel', 2.25, ventY + 0.11, ventZ, 0.42, 0.20, 0.40);
    b('roofEdge', 2.25, ventY + 0.22, ventZ, 0.50, 0.035, 0.47);
    for (let i = 0; i < 4; i++) b('dark', 2.25, ventY + 0.08 + i * 0.045, ventZ + 0.21, 0.34, 0.018, 0.02);
    downpipes(w, d, eave - 0.02);
    // Street furniture tucks within the roof's footprint edge.
    bench(2.43, d / 2 - 0.42, 1.24);
    plant(-w / 2 + 0.43, d / 2 - 0.43, 0.78, true);
    plant(w / 2 - 0.43, d / 2 - 0.43, 0.78, true);
    bin(-2.55, d / 2 - 0.42, true);
    // House number and a little wall-mounted towel rack by the side entrance.
    b('trim', -1.13, 2.20, front + 0.03, 0.40, 0.23, 0.05);
    stamp(-1.13, 2.20, front + 0.06, 0.36, 0.19, [329, 181, 86, 72]);
    for (const y of [0.82, 1.02, 1.22]) faceBox('brass', shell.sideX, y, 0.60, 0.45, 0.025, 0.025, '+x', 0, 0, 0.02);
}

// A pavilion hip uses the same shape math at a local offset; its envelope never
// exceeds the selected row's width, depth or height.
function pavilionRoof(cx, cz, w, d, eave, top, ridgeHalf) {
  const x = w / 2, z = d / 2, rise = top - eave;
  face('roof', [[cx - x, eave, cz + z], [cx + x, eave, cz + z], [cx + ridgeHalf, top, cz], [cx - ridgeHalf, top, cz]], [0, 1, 1]);
  face('roof', [[cx + x, eave, cz - z], [cx - x, eave, cz - z], [cx - ridgeHalf, top, cz], [cx + ridgeHalf, top, cz]], [0, 1, -1]);
  face('roof', [[cx - x, eave, cz - z], [cx - x, eave, cz + z], [cx - ridgeHalf, top, cz]], [-1, 1, 0]);
  face('roof', [[cx + x, eave, cz + z], [cx + x, eave, cz - z], [cx + ridgeHalf, top, cz]], [1, 1, 0]);
  b('roofEdge', cx, eave + 0.025, cz + z - 0.025, w, 0.07, 0.05);
  b('roofEdge', cx, eave + 0.025, cz - z + 0.025, w, 0.07, 0.05);
  b('roofEdge', cx + x - 0.025, eave + 0.025, cz, 0.05, 0.07, d - 0.08);
  b('roofEdge', cx - x + 0.025, eave + 0.025, cz, 0.05, 0.07, d - 0.08);
  b('roofEdge', cx, top - 0.018, cz, ridgeHalf * 2, 0.036, 0.065);
  for (const t of [0.24, 0.48, 0.72]) {
    const half = x - (x - ridgeHalf) * t - 0.07, y = eave + rise * t + 0.012, zz = z * (1 - t);
    for (const s of [-1, 1]) b('roofEdge', cx, y, cz + s * zz, half * 2, 0.018, 0.024);
  }
}

function saunaExpanded(row) {
  const w = row.w, d = row.d, h = row.h, theme = C.bathB, eave = 3.48;
  const front = d / 2 - 0.48;
  const shell = bathFoundationAndShell(w, d, eave, front);
  // Preserve B's source-specific flat deck, perimeter parapet and raised
  // service pavilion with its own shallow four-slope cap.
  b('base', 0, 3.56, 0, w - 0.10, 0.16, d - 0.10);
  for (const sz of [-1, 1]) b('roofEdge', 0, 3.78, sz * (d / 2 - 0.04), w, 0.24, 0.08);
  for (const sx of [-1, 1]) b('roofEdge', sx * (w / 2 - 0.04), 3.78, 0, 0.08, 0.24, d - 0.16);
  const roomW = 4.18, roomD = 2.85, roomZ = -0.52;
  b('base', 0, 3.72, roomZ, roomW + 0.16, 0.12, roomD + 0.16);
  b('wall', 0, 4.10, roomZ, roomW, 0.72, roomD, { res: 1.0, uv: 1.4 });
  b('trim', 0, 4.44, roomZ + roomD / 2 + 0.02, roomW, 0.075, 0.06);
  pavilionRoof(0, roomZ, roomW + 0.25, roomD + 0.25, 4.43, h, 0.78);
  windowAt(0, 4.15, roomZ + roomD / 2 + 0.12, 1.18, 0.45, '+z', false);
  b('steel', 0, 4.12, roomZ - roomD / 2 - 0.15, 0.82, 0.42, 0.08);
  for (let i = 0; i < 5; i++) b('dark', -0.29 + i * 0.145, 4.12, roomZ - roomD / 2 - 0.20, 0.028, 0.29, 0.018);
  // Front storefront stays paired-window / centre-door, under the same shallow canopy.
  windowAt(-1.98, 1.60, front + 0.13, 1.84, 1.30, '+z', true);
  windowAt(1.98, 1.60, front + 0.13, 1.84, 1.30, '+z', true);
  const doorZ = d / 2 - 0.18, returnD = doorZ - front;
  for (const sx of [-1, 1]) {
    b('wall2', sx * 0.56, 1.20, (front + doorZ) / 2, 0.13, 2.15, returnD);
    b('trim', sx * 0.56, 1.20, doorZ - 0.018, 0.15, 2.21, 0.09);
  }
  entranceDoor(0, doorZ, { width: 0.90, height: 2.06, glassLite: true,
    number: [329, 181, 86, 72], stepZ: d / 2 - 0.14 });
  bathCanopy(w, front, 2.60);
  signboard(0, 3.02, front + 0.12, 3.76, 0.48, [0, 91, 512, 83]);
  badge(-2.55, 2.77, front + 0.09, 0.15);
  light(-0.74, 2.37, doorZ - 0.04);
  windowAt(shell.sideX - 0.02, 1.66, -0.54, 1.06, 0.92, '+x', true);
  windowAt(-shell.sideX + 0.02, 1.66, -0.54, 1.06, 0.92, '-x', true);
  windowAt(-1.86, 1.62, shell.back - 0.04, 1.08, 0.90, '-z', false);
  windowAt(1.72, 1.62, shell.back - 0.04, 0.92, 0.90, '-z', false);
  downpipes(w, d, eave - 0.02);
  aircon(shell.sideX - 0.03, 1.36, -1.20, '+x');
  // Compact cylindrical water tank, capped vent and service rail live on the
  // open flat terrace, away from the raised room and below its hip roof.
  const tx = w / 2 - 0.78, tz = 1.62;
  b('steel', tx, 3.80, tz, 0.66, 0.10, 0.60);
  tube('blue', tx, 4.06, tz, 0.29, 0.43, { seg: 12 });
  for (const yy of [3.88, 4.24]) tube('trim', tx, yy, tz, 0.30, 0.025, { seg: 12, caps: false });
  tube('steel', tx, 4.30, tz, 0.25, 0.07, { seg: 12 });
  tube('steel', tx + 0.32, 4.00, tz, 0.025, 0.28, { axis: 'x', seg: 8 });
  b('steel', tx + 0.42, 3.86, tz, 0.16, 0.045, 0.045);
  const ventX = -w / 2 + 1.08, ventZ = 1.60;
  b('steel', ventX, 3.83, ventZ, 0.38, 0.18, 0.34);
  b('roofEdge', ventX, 3.94, ventZ, 0.46, 0.04, 0.40);
  for (let i = 0; i < 4; i++) b('dark', ventX, 3.78 + i * 0.04, ventZ + 0.18, 0.30, 0.016, 0.02);
  // Front corner planting and waiting seat remain inside the original roof edge.
  bench(2.65, d / 2 - 0.43, 1.28);
  plant(-w / 2 + 0.44, d / 2 - 0.43, 0.80, true);
  plant(w / 2 - 0.44, d / 2 - 0.43, 0.80, true);
  bin(-2.72, d / 2 - 0.42, true);
  b('trim', -1.20, 2.24, front + 0.03, 0.40, 0.23, 0.05);
  stamp(-1.20, 2.24, front + 0.06, 0.36, 0.19, [329, 181, 86, 72]);
}

function laundry(row) {
  const w = row.w, d = row.d, h = row.h, theme = C.laundry;
  const eave = 2.65, front = d / 2 - 0.28, back = -d / 2 + 0.18, wallW = w - 0.34;
  b('base', 0, 0.075, 0, w, 0.15, d);
  b('wall', 0, (eave + 0.15) / 2, back, wallW, eave - 0.15, 0.22, { res: 1.0, uv: 1.4 });
  b('wall', 0, (eave + 0.15) / 2, front, wallW, eave - 0.15, 0.22, { res: 1.0, uv: 1.4 });
  for (const sx of [-1, 1]) {
    const x = sx * (w / 2 - 0.17);
    b('wall', x, (eave + 0.15) / 2, (front + back) / 2, 0.22, eave - 0.15, front - back, { res: 1.0, uv: 1.4 });
    b('base', x, 0.31, (front + back) / 2, 0.24, 0.28, front - back);
    b('trim', x, 0.58, (front + back) / 2, 0.05, 0.065, front - back);
  }
  b('base', 0, 0.31, front + 0.015, wallW, 0.28, 0.05);
  b('trim', 0, 0.58, front + 0.03, wallW, 0.065, 0.055);
  hipRoof(w, d, eave, h, 0.48);

  // Three individual real doors retain the original shared teal colour and
  // repeated service-bay rhythm. The catalog entrance aligns with the left door.
  const centers = [row.entrance.x, row.entrance.x + 1.14, row.entrance.x + 2.28];
  for (let i = 0; i < centers.length; i++) {
    const x = centers[i], doorZ = row.entrance.z;
    entranceDoor(x, doorZ, { width: 0.73, height: 1.82, glassLite: false,
      stepZ: Math.min(d / 2 - 0.14, doorZ + 0.13) });
    b('trim', x, 2.22, front + 0.085, 0.31, 0.20, 0.055);
    b('brass', x, 2.22, front + 0.12, 0.11, 0.12, 0.025);
    light(x, 2.13, front + 0.13);
    b('trim', x, 0.67, doorZ + 0.11, 0.22, 0.16, 0.05);
    if (i === 0) stamp(x, 0.67, doorZ + 0.14, 0.20, 0.14, [423, 181, 86, 72]);
  }
  signboard(0.07, 2.48, front + 0.13, 2.90, 0.40, [3, 181, 318, 72]);
  // Side glazing gives a clear view of the community washers without changing
  // the source's solid three-door street elevation.
  windowAt(w / 2 - 0.17, 1.86, -0.72, 1.02, 0.92, '+x', true);
  windowAt(-w / 2 + 0.17, 1.86, -0.72, 0.94, 0.92, '-x', true);
  windowAt(-0.25, 1.58, back - 0.04, 1.08, 0.80, '-z', false);
  // Rounded washer tubs just inside the window line and a neat folding counter.
  for (const sx of [-1, 1]) {
    const x = sx * (w / 2 - 0.19), z = -0.72, facing = sx > 0 ? '+x' : '-x';
    faceBox('trim', x, 1.83, z, 0.76, 0.66, 0.18, facing, 0, 0, 0.02);
    faceBox('blue', x, 1.83, z, 0.43, 0.39, 0.025, facing, 0, 0, 0.11);
    const drumAt = facePoint(x, 1.83, z, 0, 0, 0.145, facing);
    const drum = tube('steel', ...drumAt, 0.16, 0.025, { axis: 'z', seg: 12 });
    transform(drum, { rotY: sx > 0 ? 90 : -90, about: drumAt });
    faceBox('glass', x, 1.83, z, 0.22, 0.22, 0.02, facing, 0, 0, 0.17);
  }
  downpipes(w, d, eave - 0.02);
  aircon(w / 2 - 0.17, 1.10, 1.00, '+x');
  b('steel', 0.56, 2.35, back - 0.14, 0.34, 0.23, 0.10);
  for (let i = 0; i < 4; i++) b('dark', 0.44 + i * 0.08, 2.35, back - 0.20, 0.025, 0.15, 0.018);
  // Two capped roof vents echo the original rear plumbing detail and stay low.
  for (const x of [-1.82, 1.78]) {
    const z = -d / 2 + 0.72;
    const roofY = eave + (h - eave) * (0.72 / (d / 2));
    b('steel', x, roofY + 0.10, z, 0.30, 0.18, 0.28);
    b('roofEdge', x, roofY + 0.20, z, 0.36, 0.035, 0.34);
    tube('steel', x, roofY + 0.31, z, 0.055, 0.22, { seg: 8 });
  }
  // Bins, a bench and pots are close to the wall but do not obstruct the doors.
  bin(-2.28, d / 2 - 0.45, false);
  plant(2.25, d / 2 - 0.43, 0.72, true);
  bench(2.05, d / 2 - 0.42, 0.98);
  b('trim', 1.95, 2.12, front + 0.08, 0.42, 0.23, 0.06);
  stamp(1.95, 2.12, front + 0.115, 0.38, 0.19, [423, 181, 86, 72]);
}

export async function makeBath(row) {
  const expanded = /-b-v1$/.test(row.short || row.id);
  const art = await materials(expanded ? C.bathB : C.bathA);
  if (expanded) saunaExpanded(row);
  else saunaVariant(row, false);
  return { ...art, bake: { strength: 0.15 } };
}

export async function makeLaundry(row) {
  const art = await materials(C.laundry);
  laundry(row);
  return { ...art, bake: { strength: 0.15 } };
}

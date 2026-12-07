// Shared geometry and wayfinding for the C24 bathhouse variants and village laundry.
// The bathhouse A/B pair shares its plan and details; B preserves the source's
// parapet roof and raised rooftop pavilion instead of the A hip roof.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, drawing } from '../../style.mjs';

const C = {
  bathA: {
    wall: [239, 226, 194], wall2: [225, 211, 179], base: [194, 174, 139],
    roof: [89, 112, 122], roofEdge: [63, 85, 94], trim: [250, 242, 218],
    glass: [112, 187, 184], door: [47, 112, 104], accent: [65, 130, 117],
    wood: WOODS.oak.base, dark: [61, 73, 73], steel: [155, 177, 179],
    brass: [226, 189, 108], leaf: [111, 159, 92], pot: [186, 113, 86],
    light: [255, 222, 129], blue: [135, 183, 196], rose: [214, 126, 123],
    canopy: [140, 162, 102],
  },
  bathB: {
    wall: [236, 210, 171], wall2: [219, 189, 153], base: [176, 148, 118],
    roof: [61, 105, 92], roofEdge: [42, 76, 68], trim: [250, 237, 207],
    glass: [87, 167, 178], door: [125, 76, 87], accent: [164, 107, 80],
    wood: [175, 125, 82], dark: [63, 67, 63], steel: [159, 177, 169],
    brass: [236, 194, 106], leaf: [112, 149, 73], pot: [180, 100, 80],
    light: [255, 219, 121], blue: [133, 176, 190], rose: [203, 119, 130],
    canopy: [120, 151, 85],
  },
  laundry: {
    wall: [237, 221, 182], wall2: [220, 204, 162], base: [185, 166, 131],
    roof: [88, 111, 121], roofEdge: [57, 79, 89], trim: [250, 243, 220],
    glass: [105, 188, 196], door: [47, 105, 82], accent: [78, 139, 116],
    wood: [174, 134, 91], dark: [61, 74, 75], steel: [162, 180, 182],
    brass: [224, 186, 100], leaf: [103, 153, 100], pot: [185, 116, 84],
    light: [255, 223, 133], blue: [135, 181, 200], rose: [214, 136, 132],
    canopy: [128, 159, 96],
  },
};

const K = Object.fromEntries([
  'wall', 'wall2', 'base', 'roof', 'roofEdge', 'trim', 'glass', 'door', 'accent',
  'wood', 'dark', 'steel', 'brass', 'leaf', 'pot', 'light', 'blue', 'rose', 'canopy',
].map((key, i) => [key, i]));
K.sign = 19;
K.detail = 20;

// glTF factors are linear. The palette and SVG colours are display RGB.
const linear = (v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const rgba = (color) => [...color.map((v) => linear(v / 255)), 1];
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
    <rect x="3" y="91" width="506" height="83" rx="8" fill="#285342" stroke="#f3dda4" stroke-width="5"/>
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

async function notices() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f8f3df"/>
    <rect x="2" y="2" width="252" height="58" rx="5" fill="#254f41" stroke="#ebca81" stroke-width="3"/>
    ${text(128, 29, '영 업 중', 27, P.ivory, 'font-weight="bold"')}
    ${text(128, 49, '06:00 ~ 23:00', 14, P.butter)}
    ${[0, 1, 2].map((i) => `<rect x="${i * 85 + 3}" y="67" width="79" height="42" rx="4" fill="#315e51"/>${text(i * 85 + 42, 98, String(i + 1), 32, P.butter, 'font-weight="bold"')}`).join('')}
    <rect x="3" y="116" width="250" height="61" rx="5" fill="#eee0bb" stroke="#897346" stroke-width="3"/>
    ${text(128, 140, '수건 · 찜질복', 23, P.charcoal, 'font-weight="bold"')}
    ${text(128, 164, '안내데스크에서 받아요', 17, P.charcoal)}
    <rect x="3" y="184" width="250" height="69" rx="5" fill="#e4f0dc" stroke="#4d8062" stroke-width="3"/>
    ${text(128, 213, '세탁 · 건조', 25, P.charcoal, 'font-weight="bold"')}
    ${text(128, 239, '사용 후 정리해요', 18, P.charcoal)}
  </svg>`, 256, 256);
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
    ['Source green storefront canopy', theme.canopy],
  ];
  const mats = colors.map(([name, color]) => ({ name, color: rgba(color) }));
  // All three originals have opaque aqua glass. Keep the source's flat colour.
  mats[K.glass].color = [0.3467, 0.6240, 0.5583, 1];
  mats.push({ name: 'Shared Korean building signs and number plates', texture: 0 });
  mats.push({ name: 'Shared opening notice and laundry bay labels', texture: 1 });
  return { materials: mats, textures: [await signs(), await notices()] };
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

function hipRoof(w, d, eave, top, ridgeHalf, cx = 0, cz = 0) {
  const x = w / 2 - 0.05, z = d / 2 - 0.05;
  // Four uninterrupted planes, with straight hips and the original ridge length.
  // Width/depth include the source's 10 cm folded eaves.
  face('roof', [[cx - x, eave, cz + z], [cx + x, eave, cz + z], [cx + ridgeHalf, top, cz], [cx - ridgeHalf, top, cz]], [0, 1, 1]);
  face('roof', [[cx + x, eave, cz - z], [cx - x, eave, cz - z], [cx - ridgeHalf, top, cz], [cx + ridgeHalf, top, cz]], [0, 1, -1]);
  face('roof', [[cx - x, eave, cz - z], [cx - x, eave, cz + z], [cx - ridgeHalf, top, cz]], [-1, 1, 0]);
  face('roof', [[cx + x, eave, cz + z], [cx + x, eave, cz - z], [cx + ridgeHalf, top, cz]], [1, 1, 0]);
  for (const sz of [-1, 1]) b('roofEdge', cx, eave, cz + sz * z, w - 0.10, 0.12, 0.10);
  for (const sx of [-1, 1]) b('roofEdge', cx + sx * x, eave, cz, 0.10, 0.12, d - 0.10);
  b('roofEdge', cx, top - 0.014, cz, ridgeHalf * 2, 0.028, 0.055);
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

function notice(x, y, z, w, h, rect, facing = '+z') {
  const p = decal(K.detail, x, y, z, w, h, facing);
  p.uvs = p.uvs.map((v, i) => (rect[i % 2] + v * rect[2 + i % 2]) / 256);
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
      for (let fold = 0; fold < 3; fold++) {
        const dy = -h * 0.27 + fold * 0.07;
        faceBox(fold === 1 ? 'trim' : i === 1 ? 'blue' : 'canopy', x, y, z,
          w * 0.17, 0.055, 0.014, facing, u, dy, 0.058);
      }
    }
    faceBox('wood', x, y, z, w * 0.84, 0.045, 0.045, facing, 0, -h * 0.33, 0.058);
  }
  for (const s of [-1, 1]) {
    faceBox('trim', x, y, z, 0.065, h + 0.10, 0.075, facing, s * (w / 2 + 0.005), 0, 0.070);
    faceBox('trim', x, y, z, w + 0.10, 0.065, 0.075, facing, 0, s * (h / 2 + 0.005), 0.070);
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
    for (const dx of [-1, 0, 1]) b('brass', x + dx * width * 0.27, centerY, z + 0.105, 0.017, height - 0.18, 0.018);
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

function bathNotices(front, doorZ) {
  // The door decal clears the leaf by 5.5 mm. The two boards have wall mounts.
  notice(0, 0.98, doorZ + 0.098, 0.37, 0.12, [0, 0, 256, 64]);
  b('trim', 0.82, 1.24, front + 0.03, 0.45, 0.30, 0.06);
  notice(0.82, 1.24, front + 0.067, 0.41, 0.25, [0, 112, 256, 68]);
  b('trim', -0.83, 1.46, front + 0.03, 0.34, 0.23, 0.06);
  stamp(-0.83, 1.46, front + 0.067, 0.30, 0.19, [329, 181, 86, 72]);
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
    if (flowers && i < 3) {
      b('leaf', px, 0.70 * size, pz, 0.018, 0.28 * size, 0.018);
      tube(i % 2 ? 'rose' : 'light', px, 0.84 * size, pz, 0.052 * size, 0.04 * size, { seg: 7 });
    }
  }
}

function bench(x, z, w = 1.35) {
  for (const sx of [-1, 1]) {
    b('roofEdge', x + sx * w * 0.35, 0.23, z, 0.055, 0.42, 0.32);
    b('roofEdge', x + sx * w * 0.35, 0.015, z, 0.085, 0.03, 0.34);
    b('roofEdge', x + sx * w * 0.35, 0.58, z - 0.12, 0.045, 0.46, 0.05);
  }
  for (let i = 0; i < 3; i++) b('wood', x, 0.46, z - 0.11 + i * 0.11, w, 0.06, 0.09);
  for (let i = 0; i < 2; i++) b('wood', x, 0.68 + i * 0.12, z - 0.13, w, 0.075, 0.045);
}

function bin(x, z, blue = false) {
  soft(blue ? 'blue' : 'accent', x, 0.28, z, 0.34, 0.56, 0.32, 0.025);
  b('trim', x, 0.58, z, 0.38, 0.055, 0.35);
  b('dark', x, 0.46, z + 0.165, 0.16, 0.045, 0.018);
  for (const sx of [-1, 1]) b('trim', x + sx * 0.06, 0.63, z, 0.025, 0.065, 0.035);
  b('trim', x, 0.665, z, 0.145, 0.025, 0.035);
}

function aircon(x, y, z, facing = '+x') {
  // The case and bracket are wholly inside the source footprint and touch the wall.
  faceBox('trim', x, y, z, 0.68, 0.43, 0.20, facing);
  faceBox('steel', x, y, z, 0.57, 0.33, 0.20, facing, 0, 0, 0.012);
  const fanAt = facePoint(x, y, z, 0, 0, 0.12, facing);
  const fan = tube('dark', ...fanAt, 0.135, 0.022, { axis: 'z', seg: 10 });
  const turn = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  if (turn) transform(fan, { rotY: turn, about: fanAt });
  for (let i = -2; i <= 2; i++) faceBox('trim', x, y, z, 0.018, 0.25, 0.018, facing, i * 0.075, 0, 0.14);
  for (const dx of [-0.23, 0.23]) {
    faceBox('steel', x, y, z, 0.05, 0.045, 0.25, facing, dx, -0.29, -0.035);
    faceBox('steel', x, y, z, 0.05, 0.18, 0.045, facing, dx, -0.38, -0.09);
  }
}

function downpipes(w, d, top, cz = 0) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (w / 2 - 0.08), z = cz + sz * (d / 2 - 0.08);
    tube('steel', x, top / 2, z, 0.034, top - 0.18, { seg: 7 });
    for (const y of [0.38, 1.34, top - 0.28]) {
      b('trim', x - sx * 0.04, y, z, 0.17, 0.035, 0.09);
      b('trim', x, y, z - sz * 0.04, 0.09, 0.035, 0.17);
    }
    b('steel', x, 0.11, z + sz * 0.015, 0.034, 0.12, 0.07);
  }
}

function bathCanopy(w, front, y) {
  const cw = w - 0.90, depth = 1, cz = front + 0.45;
  // A single green flat canopy spans both big windows and the entry. Its rear
  // overlaps the wall; its front is the original footprint's foremost point.
  b('canopy', 0, y, cz, cw, 0.13, depth);
  b('accent', 0, y - 0.044, cz + depth / 2 - 0.025, cw, 0.035, 0.045);
  for (const sx of [-1, 1]) {
    const x = sx * (cw / 2 - 0.24);
    b('accent', x, y - 0.21, front + 0.025, 0.045, 0.36, 0.06);
    const brace = b('accent', x, y - 0.20, front + 0.30, 0.035, 0.035, 0.68);
    transform(brace, { rotX: -25, about: [x, y - 0.20, front + 0.30] });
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

function bathFoundationAndShell(w, d, eave) {
  const wallW = w - 0.50, wallD = d - 1.20, cz = -0.35;
  const front = cz + wallD / 2, back = cz - wallD / 2, sideX = wallW / 2;
  // Match the source masonry footprint. The canopy projects beyond it, without
  // turning the space beneath it into a broad paved base plate.
  b('base', 0, 0.09, cz, wallW + 0.15, 0.18, wallD + 0.15);
  b('wall', 0, (eave + 0.18) / 2, cz, wallW, eave - 0.18, wallD, { res: 1.2 });
  b('wall2', 0, 0.32, front + 0.014, wallW, 0.28, 0.045);
  b('trim', 0, 0.51, front + 0.032, wallW, 0.065, 0.045);
  b('trim', 0, 0.29, back - 0.025, wallW + 0.05, 0.055, 0.05);
  for (const sx of [-1, 1]) {
    b('wall2', sx * (sideX + 0.018), 0.32, cz, 0.045, 0.28, wallD);
    b('trim', sx * (sideX + 0.023), 0.51, cz, 0.05, 0.065, wallD);
    b('trim', sx * (sideX - 0.09), (eave + 0.18) / 2, front + 0.025, 0.10, eave - 0.18, 0.055);
  }
  return { front, back, sideX, sideD: wallD, wallW, cz };
}

function saunaVariant(row) {
  const w = row.w, d = row.d, h = row.h;
  const eave = 3.28;
  const shell = bathFoundationAndShell(w, d, eave), { front } = shell;
  hipRoof(w, d - 0.70, eave, h, (w - 0.10) / 4, 0, -0.35);
    // Original ground-floor front: two broad jade windows, a centred sign and
    // a modest forward-facing entrance beneath its shallow canopy.
     windowAt(-1.962, 1.44, front + 0.015, 1.635, 1.65, '+z', true);
     windowAt(1.962, 1.44, front + 0.015, 1.635, 1.65, '+z', true);
     // The catalog marker is an approach 20 cm outside the canopy footprint.
     // Keep the door aligned with it, inset beneath the source canopy.
     const doorZ = front + 0.10;
     entranceDoor(row.entrance.x, doorZ, { width: 0.90, height: 1.88, glassLite: true,
       stepZ: front + 0.30 });
     bathCanopy(w, front, 2.215);
     signboard(0, 2.79, front + 0.048, 2.70, 0.64, [0, 0, 512, 88]);
     badge(-2.70, 2.83, front + 0.015, 0.15);
     light(-0.72, 1.85, front + 0.06);
     bathNotices(front, doorZ);
    windowAt(shell.sideX - 0.02, 1.65, -0.55, 1.06, 0.92, '+x', true);
    windowAt(-shell.sideX + 0.02, 1.65, -0.55, 1.06, 0.92, '-x', true);
    windowAt(-1.65, 1.58, shell.back - 0.04, 1.05, 0.88, '-z', false);
    windowAt(1.55, 1.58, shell.back - 0.04, 0.92, 0.88, '-z', false);
    // The rear elevation remains mostly quiet like the plain source, with an
    // actual vent, condenser, wall lamp and tidy service fittings.
     aircon(shell.sideX + 0.10, 1.30, -1.88, '+x');
    b('steel', 0, 2.46, shell.back - 0.08, 0.52, 0.34, 0.08);
    for (let i = 0; i < 5; i++) b('dark', -0.19 + i * 0.095, 2.46, shell.back - 0.14, 0.025, 0.24, 0.02);
    // Low roof vent rests on the back hip without changing its silhouette.
     const ventZ = -d / 2 + 0.78, ventY = eave + (h - eave) * (0.73 / ((d - 0.80) / 2));
     b('steel', 2.25, ventY + 0.03, ventZ, 0.42, 0.24, 0.40);
     b('roofEdge', 2.25, ventY + 0.175, ventZ, 0.50, 0.05, 0.47);
     for (let i = 0; i < 4; i++) b('dark', 2.25, ventY + 0.03 + i * 0.035, ventZ + 0.21, 0.34, 0.018, 0.02);
     downpipes(w - 0.22, d - 0.92, eave - 0.02, -0.35);
    // Street furniture tucks within the roof's footprint edge.
    bench(2.20, d / 2 - 0.18, 1.10);
    plant(-w / 2 + 0.43, d / 2 - 0.25, 0.78, true);
    plant(w / 2 - 0.43, d / 2 - 0.25, 0.78, true);
    bin(-2.55, d / 2 - 0.22, true);
     // A side towel rail has two real wall brackets and folded hanging towels.
     for (const u of [-0.28, 0.28]) faceBox('steel', shell.sideX, 1.32, 0.85, 0.035, 0.07, 0.13, '+x', u, 0, 0.065);
     faceBox('brass', shell.sideX, 1.32, 0.85, 0.62, 0.03, 0.03, '+x', 0, 0, 0.13);
     for (const u of [-0.16, 0.16]) faceBox(u < 0 ? 'trim' : 'blue', shell.sideX, 1.10, 0.85, 0.24, 0.43, 0.025, '+x', u, 0, 0.14);
}

// A pavilion hip uses the same shape math at a local offset; its envelope never
// exceeds the selected row's width, depth or height.
function pavilionRoof(cx, cz, w, d, eave, top, ridgeHalf) {
  hipRoof(w, d, eave, top, ridgeHalf, cx, cz);
}

function saunaExpanded(row) {
  const w = row.w, d = row.d, h = row.h, eave = 3.08;
  const shell = bathFoundationAndShell(w, d, eave), { front } = shell;
  // Preserve B's source-specific flat deck, perimeter parapet and raised
  // service pavilion with its own shallow four-slope cap.
  const deckD = d - 0.80, deckZ = -0.35;
  b('roof', 0, 3.145, deckZ, w - 0.10, 0.13, deckD);
  for (const sz of [-1, 1]) b('wall2', 0, 3.22, deckZ + sz * deckD / 2, w - 0.10, 0.28, 0.10);
  for (const sx of [-1, 1]) b('wall2', sx * (w / 2 - 0.05), 3.22, deckZ, 0.10, 0.28, deckD);
  const roomW = 3.89664, roomD = 2.93808, roomX = -1.41696, roomZ = -1.08452;
  b('base', roomX, 3.14, roomZ, roomW + 0.15, 0.16, roomD + 0.15);
  b('wall', roomX, 3.845, roomZ, roomW, 1.25, roomD, { res: 1.0 });
  b('trim', roomX, 3.27, roomZ + roomD / 2 + 0.02, roomW, 0.075, 0.06);
  pavilionRoof(roomX, roomZ, roomW + 0.50, roomD + 0.50, 4.47, h, (roomW + 0.40) / 4);
  windowAt(roomX, 3.87, roomZ + roomD / 2 + 0.025, 1.18, 0.56, '+z', false);
  b('steel', roomX, 3.94, roomZ - roomD / 2 - 0.025, 0.82, 0.42, 0.08);
  for (let i = 0; i < 5; i++) b('dark', roomX - 0.29 + i * 0.145, 3.94, roomZ - roomD / 2 - 0.07, 0.028, 0.29, 0.018);
  // Front storefront stays paired-window / centre-door, under the same shallow canopy.
  windowAt(-2.12544, 1.44, front + 0.015, 1.7712, 1.65, '+z', true);
  windowAt(2.12544, 1.44, front + 0.015, 1.7712, 1.65, '+z', true);
  const doorZ = front + 0.10;
  entranceDoor(row.entrance.x, doorZ, { width: 0.90, height: 1.88, glassLite: true,
    stepZ: front + 0.30 });
  bathCanopy(w, front, 2.215);
  signboard(0, 2.76, front + 0.048, 2.90, 0.58, [0, 91, 512, 83]);
  badge(-2.85, 2.74, front + 0.015, 0.15);
  light(-0.74, 1.85, front + 0.06);
  bathNotices(front, doorZ);
  windowAt(shell.sideX - 0.02, 1.66, -0.54, 1.06, 0.92, '+x', true);
  windowAt(-shell.sideX + 0.02, 1.66, -0.54, 1.06, 0.92, '-x', true);
  windowAt(-1.86, 1.62, shell.back - 0.04, 1.08, 0.90, '-z', false);
  windowAt(1.72, 1.62, shell.back - 0.04, 0.92, 0.90, '-z', false);
  downpipes(w - 0.22, d - 0.92, eave - 0.02, -0.35);
  aircon(shell.sideX + 0.10, 1.36, -1.86, '+x');
  // Compact cylindrical water tank, capped vent and service rail live on the
  // open flat terrace, away from the raised room and below its hip roof.
  const tx = w / 2 - 0.78, tz = 1.62;
  b('steel', tx, 3.26, tz, 0.66, 0.10, 0.60);
  tube('blue', tx, 3.525, tz, 0.29, 0.43, { seg: 12 });
  for (const yy of [3.33, 3.71]) tube('trim', tx, yy, tz, 0.30, 0.025, { seg: 12, caps: false });
  tube('steel', tx, 3.77, tz, 0.25, 0.07, { seg: 12 });
  tube('steel', tx + 0.32, 3.45, tz, 0.025, 0.28, { axis: 'x', seg: 8 });
  tube('steel', tx + 0.42, 3.33, tz, 0.025, 0.24, { seg: 8 });
  const ventX = 1.45, ventZ = -1.65;
  b('steel', ventX, 3.30, ventZ, 0.38, 0.18, 0.34);
  b('roofEdge', ventX, 3.41, ventZ, 0.46, 0.04, 0.40);
  for (let i = 0; i < 4; i++) b('dark', ventX, 3.25 + i * 0.04, ventZ + 0.18, 0.30, 0.016, 0.02);
  // Front corner planting and waiting seat remain inside the original roof edge.
  bench(2.52, d / 2 - 0.18, 1.08);
  plant(-w / 2 + 0.44, d / 2 - 0.25, 0.80, true);
  plant(w / 2 - 0.44, d / 2 - 0.25, 0.80, true);
  bin(-2.72, d / 2 - 0.22, true);
}

function laundry(row) {
  const w = row.w, d = row.d, h = row.h;
  const eave = 2.43, cz = 0.10366, front = 1.81964, back = -1.61231, wallW = w - 0.50;
  const wallD = front - back;
  b('base', 0, 0.09, cz, wallW + 0.15, 0.18, wallD + 0.15);
  b('wall', 0, (eave + 0.18) / 2, cz, wallW, eave - 0.18, wallD, { res: 1.0 });
  for (const sx of [-1, 1]) {
    const x = sx * wallW / 2;
    b('wall2', x, 0.28, cz, 0.055, 0.20, wallD);
    b('trim', x, 0.40, cz, 0.07, 0.05, wallD);
  }
  b('wall2', 0, 0.28, front + 0.015, wallW, 0.20, 0.05);
  b('trim', 0, 0.40, front + 0.03, wallW, 0.05, 0.055);
  hipRoof(w, 3.93195, eave, h, (w - 0.10) / 4, 0, cz);

  // Three individual real doors retain the original shared dark green colour and
  // repeated service-bay rhythm. The catalog entrance aligns with the left door.
  const centers = [row.entrance.x, 0, -row.entrance.x];
  for (let i = 0; i < centers.length; i++) {
    const x = centers[i], doorZ = row.entrance.z - 0.0925;
    entranceDoor(x, doorZ, { width: 0.73, height: 1.65, glassLite: false,
      stepZ: d / 2 - 0.125 });
    b('trim', x, 1.92, front + 0.085, 0.25, 0.14, 0.055);
    notice(x, 1.92, front + 0.119, 0.22, 0.11, [i * 85, 64, 85, 48]);
  }
  signboard(0, 2.20, front + 0.048, 2.90, 0.30, [3, 181, 318, 72]);
  light(1.98, 1.90, front + 0.06);
  // Side glazing gives a clear view of the community washers without changing
  // the source's solid three-door street elevation.
  windowAt(wallW / 2 + 0.018, 1.65, -0.45, 1.02, 0.92, '+x', false);
  windowAt(-wallW / 2 - 0.018, 1.65, -0.45, 0.94, 0.92, '-x', false);
  windowAt(-0.25, 1.58, back - 0.04, 1.08, 0.80, '-z', false);
  // Rounded washer tubs just inside the window line and a neat folding counter.
  for (const sx of [-1, 1]) {
    const x = sx * (wallW / 2 + 0.018), z = -0.45, facing = sx > 0 ? '+x' : '-x';
    faceBox('trim', x, 1.48, z, 0.60, 0.47, 0.014, facing, 0, 0, 0.062);
    faceBox('blue', x, 1.48, z, 0.36, 0.33, 0.014, facing, 0, 0, 0.076);
    const drumAt = facePoint(x, 1.48, z, 0, 0, 0.091, facing);
    const drum = tube('steel', ...drumAt, 0.16, 0.025, { axis: 'z', seg: 12 });
    transform(drum, { rotY: sx > 0 ? 90 : -90, about: drumAt });
    faceBox('glass', x, 1.48, z, 0.20, 0.20, 0.014, facing, 0, 0, 0.111);
  }
  downpipes(w - 0.22, 3.72, eave - 0.02, cz);
  aircon(wallW / 2 + 0.10, 0.96, 0.92, '+x');
  b('trim', -wallW / 2 - 0.035, 1.23, 0.93, 0.07, 0.39, 0.64);
  notice(-wallW / 2 - 0.077, 1.23, 0.93, 0.60, 0.34, [0, 180, 256, 76], '-x');
  b('steel', 0.56, 2.35, back - 0.06, 0.34, 0.23, 0.10);
  for (let i = 0; i < 4; i++) b('dark', 0.44 + i * 0.08, 2.35, back - 0.12, 0.025, 0.15, 0.018);
  // Retain the source's small central roof louvre and two rear drain outlets.
  b('trim', 0, 2.85, cz, 0.50, 0.50, 0.325);
  for (let i = 0; i < 4; i++) b('roofEdge', 0, 2.70 + i * 0.107, cz + 0.172, 0.40, 0.04, 0.03);
  for (let i = 0; i < 2; i++) {
    const x = -2.56115 + i * 0.24, z = -d / 2 + 0.10;
    b('base', x, 0.16 + i * 0.0175, z, 0.16, 0.32 + i * 0.035, 0.20);
    b('steel', x, 0.30, (z + back) / 2, 0.055, 0.055, back - z);
    tube('steel', x, 0.63, back - 0.045, 0.032, 0.66, { seg: 7 });
  }
  // A compact Korean laundry drying rail folds out from the rear service wall.
  for (const x of [-2.10, -0.94]) b('steel', x, 1.60, back - 0.15, 0.035, 0.045, 0.30);
  tube('brass', -1.52, 1.60, back - 0.30, 0.018, 1.20, { axis: 'x', seg: 8 });
  for (let i = 0; i < 3; i++) {
    const x = -1.91 + i * 0.38;
    b(['trim', 'blue', 'rose'][i], x, 1.335, back - 0.30, 0.29, 0.50, 0.025);
    b('trim', x, 1.12, back - 0.317, 0.26, 0.045, 0.012);
    for (const dx of [-0.095, 0.095]) b('wood', x + dx, 1.585, back - 0.30, 0.025, 0.07, 0.045);
  }
  // Bins, a bench and pots are close to the wall but do not obstruct the doors.
  bin(-2.28, d / 2 - 0.22, false);
  plant(2.48, d / 2 - 0.22, 0.50, true);
  bench(2.05, d / 2 - 0.17, 0.55);
  b('trim', -2.02, 1.75, front + 0.03, 0.38, 0.23, 0.06);
  stamp(-2.02, 1.75, front + 0.067, 0.34, 0.19, [423, 181, 86, 72]);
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

import { box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const rgba = (c) => [...c, 1];
const angleOf = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 };

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n) || 1;
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = {
    material,
    positions: vertices.flat(),
    normals: vertices.flatMap(() => n.map((v) => v / length)),
    uvs: vertices.flatMap((p) => [p[0], p[1] + p[2]]),
    indices,
    box: {
      min: [0, 1, 2].map((k) => Math.min(...vertices.map((p) => p[k]))),
      max: [0, 1, 2].map((k) => Math.max(...vertices.map((p) => p[k]))),
    },
  };
  allParts().push(part);
  return part;
}

function hipRoof(M, cx, cz, w, d, eave, ridge, ridgeHalf) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const fl = [x0, eave, z1], fr = [x1, eave, z1], bl = [x0, eave, z0], br = [x1, eave, z0];
  const rl = [cx - ridgeHalf, ridge, cz], rr = [cx + ridgeHalf, ridge, cz];
  face(M.roof, [fl, fr, rr, rl]);
  face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]);
  face(M.roof, [fr, br, rr]);
  // A slim, continuous eave edge gives the original simple roof a crisp silhouette.
  for (const z of [z0 + 0.0375, z1 - 0.0375]) box(M.roofEdge, cx, eave - 0.045, z, w, 0.09, 0.075);
  for (const x of [x0 + 0.0375, x1 - 0.0375]) box(M.roofEdge, x, eave - 0.045, cz, 0.075, 0.09, d - 0.075);
}

function leanRoof(M, x0, x1, z0, z1, y0, y1) {
  // One simple standing-seam slope, supported on the greenhouse's own wall frame.
  face(M.greenRoof, [[x0, y1, z0], [x0, y1, z1], [x1, y0, z1], [x1, y0, z0]]);
  box(M.greenEdge, (x0 + x1) / 2, y1 - 0.035, z0, x1 - x0, 0.07, 0.065);
  box(M.greenEdge, (x0 + x1) / 2, y1 - 0.035, z1, x1 - x0, 0.07, 0.065);
  box(M.greenEdge, x0, (y0 + y1) / 2, (z0 + z1) / 2, 0.065, y1 - y0, z1 - z0);
  box(M.greenEdge, x1, (y0 + y1) / 2, (z0 + z1) / 2, 0.065, y1 - y0, z1 - z0);
}

async function labelTexture(title) {
  const safe = String(title).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
  <rect width="512" height="256" fill="#f3e7c5"/>
  <rect x="6" y="6" width="500" height="116" rx="8" fill="#315c51"/>
  <rect x="12" y="12" width="488" height="104" rx="5" fill="#e8d7a3"/>
  <text x="256" y="62" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="34" fill="#294d45">${safe}</text>
  <text x="256" y="98" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#7d5635">농촌 생활 · 따뜻한 우리 동네</text>
  <rect x="8" y="136" width="146" height="108" rx="8" fill="#315c51"/><rect x="14" y="142" width="134" height="96" rx="5" fill="#f8efdb"/>
  <text x="81" y="200" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="32" fill="#315c51">12-3</text>
  <rect x="166" y="136" width="338" height="108" rx="8" fill="#d6ac6d"/><rect x="172" y="142" width="326" height="96" rx="5" fill="#f5e8c9"/>
  <text x="335" y="200" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="28" fill="#315c51">정겨운 농가</text></svg>`;
  return drawing(svg, 512, 256);
}

function atlas(M, x, y, z, w, h, rect, facing = '+z') {
  const p = decal(M.label, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / 256 : (u + n * rw) / 512);
  return p;
}

function addMaterials(wallColor, variant) {
  const materials = [], M = {};
  const add = (key, color, extra = {}) => { M[key] = materials.push({ name: key, color: rgba(color), ...extra }) - 1; };
  add('wall', wallColor);
  add('upperWall', variant ? [0.91, 0.79, 0.61] : [0.94, 0.84, 0.65]);
  add('plinth', [0.62, 0.55, 0.42]);
  add('creamTrim', [0.96, 0.89, 0.73]);
  add('roof', [0.12, 0.18, 0.20]);
  add('roofEdge', [0.10, 0.15, 0.17]);
  add('clayRoof', [0.57, 0.28, 0.17]);
  add('clayEdge', [0.46, 0.20, 0.13]);
  add('glass', [0.35, 0.67, 0.61]);
  add('glassLite', [0.49, 0.76, 0.67]);
  add('greenRoof', [0.56, 0.78, 0.67]);
  add('greenEdge', [0.39, 0.63, 0.55]);
  add('wood', [0.55, 0.32, 0.17]);
  add('woodLight', [0.74, 0.51, 0.27]);
  add('darkWood', [0.30, 0.18, 0.12]);
  add('door', variant ? [0.12, 0.22, 0.32] : [0.09, 0.29, 0.24]);
  add('dark', [0.13, 0.16, 0.16]);
  add('brass', [0.73, 0.48, 0.16]);
  add('lamp', [0.96, 0.79, 0.39]);
  add('metal', [0.48, 0.53, 0.53]);
  add('tank', [0.27, 0.47, 0.52]);
  add('leaf', [0.34, 0.52, 0.25]);
  add('leafLight', [0.57, 0.68, 0.32]);
  add('grape', [0.35, 0.31, 0.60]);
  add('flower', [0.90, 0.48, 0.35]);
  add('soil', [0.32, 0.23, 0.15]);
  M.label = materials.push({ name: 'Korean rural house signboard', color: [1, 1, 1, 1], texture: 0 }) - 1;
  return { materials, M };
}

function oriented(makeParts, x, y, z, facing) {
  const start = allParts().length;
  makeParts();
  for (const p of allParts().slice(start)) transform(p, { rotY: angleOf[facing], move: [x, y, z] });
}

function window(M, x, y, z, w = 0.76, h = 0.83, facing = '+z', room = 0) {
  const side = facing === '+x' || facing === '-x';
  if (facing === '+x') x += 0.095;
  if (facing === '-x') x -= 0.095;
  const glassZ = side ? 0.035 : 0.04, glassD = side ? 0.02 : 0.025;
  const decorZ = side ? 0.03 : 0.05, frameZ = side ? 0.015 : 0.065, frameD = side ? 0.03 : 0.085;
  const muntinZ = side ? 0.025 : 0.075, muntinD = side ? 0.018 : 0.025;
  const sillZ = side ? 0.01 : 0.055, sillD = side ? 0.05 : 0.10;
  oriented(() => {
    // Inset glass, a coloured room vignette, stout cream rails and a deep sill.
    box(M.glass, 0, 0, glassZ, w - 0.09, h - 0.09, glassD);
    box(room % 2 ? M.wood : M.plinth, 0, -h * 0.26, decorZ, w - 0.20, 0.035, 0.025);
    for (let i = 0; i < 2; i++) {
      const bx = (i - 0.5) * (w - 0.30) / 2;
      box([M.leaf, M.flower][(i + room) % 2], bx, -h * 0.07 + i * 0.10, decorZ + 0.005, 0.15, 0.19, 0.02);
    }
    for (const s of [-1, 1]) {
      box(M.creamTrim, s * (w / 2 + 0.008), 0, frameZ, 0.065, h + 0.10, frameD);
      box(M.creamTrim, 0, s * (h / 2 + 0.008), frameZ, w + 0.08, 0.065, frameD);
    }
    box(M.creamTrim, 0, 0, muntinZ, 0.035, h - 0.07, muntinD);
    box(M.creamTrim, 0, -0.045, muntinZ + 0.002, w - 0.07, 0.035, muntinD);
    box(M.creamTrim, 0, -h / 2 - 0.065, sillZ, w + 0.17, 0.08, sillD);
  }, x, y, z, facing);
}

function entry(M, row, wallFront, signX, signName = true) {
  const edge = Math.min(row.entrance.z, row.d / 2), doorZ = edge - 0.025, x = row.entrance.x;
  // The short open-sided return meets the original interaction point without moving the doorway.
  const run = Math.max(0.025, doorZ - wallFront);
  for (const s of [-1, 1]) {
    box(M.wall, x + s * 0.44, 0.91, wallFront + run / 2, 0.075, 1.53, run);
    box(M.creamTrim, x + s * 0.405, 0.91, doorZ - 0.025, 0.065, 1.65, 0.075);
  }
  box(M.creamTrim, x, 1.72, wallFront + run / 2, 0.91, 0.075, run + 0.05);
  box(M.dark, x, 0.91, doorZ - 0.008, 0.72, 1.53, 0.05);
  box(M.door, x, 0.91, doorZ, 0.63, 1.43, 0.035);
  for (const s of [-1, 1]) box(M.brass, x + s * 0.195, 0.91, doorZ + 0.010, 0.018, 1.25, 0.012);
  box(M.creamTrim, x, 0.91, doorZ + 0.010, 0.035, 1.43, 0.018);
  box(M.brass, x + 0.22, 0.88, doorZ + 0.008, 0.034, 0.15, 0.022);
  for (const yy of [0.82, 0.94]) box(M.brass, x + 0.22, yy, doorZ + 0.008, 0.034, 0.025, 0.022);
  // Small peaked door hood and two substantial brackets.
  const hoodDepth = Math.max(0.30, edge - wallFront - 0.02);
  box(M.roofEdge, x, 1.79, (wallFront + edge - 0.02) / 2, 1.12, 0.075, hoodDepth);
  for (const s of [-1, 1]) box(M.wood, x + s * 0.48, 1.68, wallFront + 0.12, 0.055, 0.16, 0.055);
  box(M.plinth, x, 0.055, edge - 0.18, 1.02, 0.11, 0.36);
  box(M.creamTrim, x, 0.135, edge - 0.18, 0.91, 0.07, 0.26);
  box(M.plinth, x, 0.035, edge - 0.065, 1.14, 0.07, 0.13);
  box(M.dark, x + 0.60, 1.43, wallFront + 0.07, 0.14, 0.20, 0.11);
  box(M.lamp, x + 0.60, 1.43, wallFront + 0.134, 0.085, 0.13, 0.018);
  atlas(M.label, x - 0.52, 1.45, doorZ + 0.008, 0.30, 0.21, [0, 128, 160, 128]);
  if (signName) {
    box(M.dark, signX, 2.00, wallFront + 0.045, 1.52, 0.49, 0.10);
    box(M.wood, signX, 2.00, wallFront + 0.11, 1.44, 0.42, 0.035);
    atlas(M.label, signX, 2.00, wallFront + 0.134, 1.34, 0.32, [0, 0, 512, 128]);
  }
}

function plant(M, x, z, scale = 1, flowers = false) {
  cylinder(M.wood, x, 0.13 * scale, z, 0.14 * scale, 0.26 * scale, { seg: 8, res: 0.25 });
  cylinder(M.creamTrim, x, 0.26 * scale, z, 0.15 * scale, 0.035 * scale, { seg: 8, res: 0.25 });
  cylinder(M.soil, x, 0.285 * scale, z, 0.12 * scale, 0.012, { seg: 8, res: 0.25 });
  box(M.wood, x, 0.40 * scale, z, 0.025, 0.24 * scale, 0.025);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    const leaf = box(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * 0.075 * scale, 0.49 * scale + (i % 2) * 0.055, z + Math.sin(a) * 0.055 * scale, 0.16 * scale, 0.22 * scale, 0.10 * scale);
    transform(leaf, { rotZ: (i % 2 ? 1 : -1) * 18, about: [x + Math.cos(a) * 0.075 * scale, 0.49 * scale + (i % 2) * 0.055, z + Math.sin(a) * 0.055 * scale] });
    if (flowers) cylinder(M.flower, x + Math.cos(a) * 0.08 * scale, 0.61 * scale, z + Math.sin(a) * 0.06 * scale, 0.045 * scale, 0.04 * scale, { seg: 6, res: 0.2 });
  }
}

function bench(M, x, z, width = 1.05) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * 0.36, 0.22, z, 0.06, 0.42, 0.30);
    box(M.dark, x + s * width * 0.36, 0.55, z - 0.11, 0.045, 0.44, 0.045);
  }
  for (let i = 0; i < 3; i++) box(M.woodLight, x, 0.43, z - 0.105 + i * 0.095, width, 0.06, 0.075);
  for (let i = 0; i < 2; i++) box(M.woodLight, x, 0.61 + i * 0.10, z - 0.11, width, 0.07, 0.04);
}

function bins(M, x, z) {
  for (let i = 0; i < 2; i++) {
    const bx = x + i * 0.36;
    box(i ? M.leaf : M.glass, bx, 0.23, z, 0.29, 0.44, 0.24);
    box(M.dark, bx, 0.465, z, 0.31, 0.04, 0.25);
    box(M.creamTrim, bx, 0.26, z + 0.125, 0.11, 0.08, 0.012);
  }
}

function downpipe(M, x, z, top) {
  cylinder(M.metal, x, (top + 0.14) / 2, z, 0.033, top - 0.14, { seg: 8, res: 0.3 });
  for (const y of [0.5, 1.35, top - 0.17]) box(M.dark, x, y, z + 0.02, 0.07, 0.035, 0.075);
  cylinder(M.metal, x, 0.09, z + 0.045, 0.032, 0.18, { axis: 'z', seg: 8, res: 0.2 });
}

function ac(M, x, y, z, facing = '-x') {
  oriented(() => {
    box(M.creamTrim, 0, 0, 0.04, 0.64, 0.43, 0.19);
    cylinder(M.dark, -0.10, -0.015, 0.145, 0.125, 0.022, { axis: 'z', seg: 10, res: 0.2 });
    cylinder(M.metal, -0.10, -0.015, 0.16, 0.045, 0.012, { axis: 'z', seg: 8, res: 0.2 });
    for (let i = 0; i < 4; i++) box(M.metal, 0.22, -0.13 + i * 0.075, 0.145, 0.14, 0.018, 0.012);
    for (const s of [-1, 1]) box(M.dark, s * 0.22, -0.26, 0.02, 0.045, 0.05, 0.16);
  }, x, y, z, facing);
}

function finishing(M, row, wallFront, wallBack, sideX, sideWindowZ, _unused, tankX = row.w * 0.24) {
  for (const z of sideWindowZ) {
    window(M, sideX, 1.23, z, 0.72, 0.82, sideX > 0 ? '+x' : '-x', Math.round(z * 10));
  }
  downpipe(M, -row.w / 2 + 0.16, wallBack + 0.03, 2.20);
  downpipe(M, row.w / 2 - 0.16, wallBack + 0.03, 2.20);
  ac(M, -row.w / 2 + 0.235, 1.78, -0.20, '-x');
  plant(M, -row.w / 2 + 0.30, wallFront + 0.18, 0.8, true);
  bench(M, row.w / 2 - 0.72, wallFront + 0.22, 1.08);
  bins(M, row.w / 2 - 0.55, wallBack + 0.14);
  // A low water cistern and its tiny vent sit safely below the ridge.
  box(M.dark, tankX, 2.30, wallBack + 0.36, 0.62, 0.08, 0.58);
  cylinder(M.tank, tankX, 2.54, wallBack + 0.36, 0.27, 0.40, { seg: 10, res: 0.25 });
  cylinder(M.tank, tankX, 2.75, wallBack + 0.36, 0.29, 0.035, { seg: 10, res: 0.2 });
  cylinder(M.tank, tankX, 2.775, wallBack + 0.36, 0.24, 0.015, { seg: 10, res: 0.2 });
}

function exactBounds(row, description) {
  const parts = allParts().filter((p) => !p.decal);
  const bounds = [0, 1, 2].map((k) => [Math.min(...parts.map((p) => p.box.min[k])), Math.max(...parts.map((p) => p.box.max[k]))]);
  const target = [row.w, row.h, row.d], keys = ['width', 'height', 'depth'];
  for (let k = 0; k < 3; k++) {
    if (Math.abs(bounds[k][0] - (k === 1 ? 0 : -target[k] / 2)) > 0.002 || Math.abs(bounds[k][1] - target[k] / 2 * (k === 1 ? 0 : 1) - (k === 1 ? target[k] : 0)) > 0.002) {
      // The vertical maximum is the catalog height; horizontal bounds are centred on the origin.
      const lo = k === 1 ? 0 : -target[k] / 2, hi = k === 1 ? target[k] : target[k] / 2;
      if (Math.abs(bounds[k][0] - lo) > 0.002 || Math.abs(bounds[k][1] - hi) > 0.002) throw Error(`bld398 ${description} ${keys[k]} bounds ${bounds[k].join('..')} instead of ${lo}..${hi}`);
    }
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`bld398 point budget exceeded: ${points}`);
}

function veranda(M, row) {
  // The original side porch is a narrow real deck with timber posts, not a paved apron.
  const x0 = 0.83, x1 = row.w / 2, z0 = 0.78, z1 = row.d / 2;
  box(M.plinth, (x0 + x1) / 2, 0.12, (z0 + z1) / 2, x1 - x0, 0.20, z1 - z0);
  for (let i = 0; i < 6; i++) box(M.woodLight, (x0 + x1) / 2, 0.235, z0 + (i + 0.5) * (z1 - z0) / 6, x1 - x0 - 0.08, 0.035, (z1 - z0) / 6 - 0.018);
  for (const x of [x0 + 0.12, x1 - 0.12]) {
    box(M.wood, x, 1.13, z1 - 0.10, 0.095, 2.05, 0.095);
    box(M.wood, x, 1.13, z0 + 0.12, 0.095, 2.05, 0.095);
  }
  box(M.woodLight, (x0 + x1) / 2, 2.19, z1 - 0.1, x1 - x0, 0.13, 0.14);
  box(M.woodLight, (x0 + x1) / 2, 2.19, z0 + 0.12, x1 - x0, 0.13, 0.14);
  for (let i = 0; i < 5; i++) box(M.woodLight, x0 + 0.12 + i * (x1 - x0 - 0.24) / 4, 2.24, (z0 + z1) / 2, 0.075, 0.10, z1 - z0 - 0.05);
  for (const x of [x0 + 0.08, x1 - 0.08]) box(M.wood, x, 0.63, (z0 + z1) / 2, 0.055, 0.85, 0.055);
  plant(M, x0 + 0.38, z0 + 0.26, 0.72, true);
  // An apple crate makes the orchard use legible from the street.
  box(M.woodLight, x0 + 0.72, 0.43, z1 - 0.35, 0.46, 0.40, 0.35);
  for (let i = 0; i < 3; i++) box(M.darkWood, x0 + 0.72, 0.32 + i * 0.11, z1 - 0.35, 0.48, 0.028, 0.36);
  for (const i of [-1, 0, 1]) cylinder(M.flower, x0 + 0.72 + i * 0.12, 0.69, z1 - 0.35, 0.075, 0.13, { seg: 8, res: 0.2 });
}

function barnWing(M) {
  const cx = 1.48, cz = 0.30, w = 2.52, d = 2.95, front = cz + d / 2, back = cz - d / 2;
  box(M.plinth, cx, 0.09, cz, w, 0.18, d);
  box(M.upperWall, cx, 1.13, cz, w - 0.10, 2.02, d - 0.10);
  hipRoof({ roof: M.clayRoof, roofEdge: M.clayEdge }, cx, cz, w + 0.12, d + 0.24, 2.18, 2.78, 0.52);
  // Broad barn-door leaves and a small stable window retain the low attached mass.
  box(M.dark, cx + 0.18, 0.87, front + 0.03, 1.16, 1.52, 0.07);
  for (const s of [-1, 1]) {
    box(M.wood, cx + 0.18 + s * 0.27, 0.87, front + 0.065, 0.50, 1.40, 0.035);
    for (let i = 0; i < 4; i++) box(M.woodLight, cx + 0.18 + s * 0.27, 0.34 + i * 0.34, front + 0.09, 0.43, 0.035, 0.015);
    box(M.darkWood, cx + 0.18 + s * 0.27, 0.88, front + 0.09, 0.035, 1.42, 0.022);
  }
  box(M.darkWood, cx + 0.18, 0.95, front + 0.09, 0.04, 1.16, 0.022);
  for (const x of [cx - 0.82, cx + 0.88]) window(M, x, 1.43, front - 0.02, 0.42, 0.50, '+z', 3);
  for (const z of [cz - 0.72, cz + 0.72]) window(M, cx + w / 2 - 0.105, 1.23, z, 0.57, 0.62, '+x', 2);
  // Original squat pale roof vent/cupola, with a dark louver opening and cap.
  box(M.metal, cx + 0.26, 2.90, cz - 0.30, 0.62, 0.40, 0.55);
  box(M.dark, cx + 0.26, 2.91, cz - 0.018, 0.40, 0.23, 0.018);
  for (let i = 0; i < 3; i++) box(M.creamTrim, cx + 0.26, 2.84 + i * 0.065, cz + 0.002, 0.36, 0.025, 0.018);
  box(M.plinth, cx + 0.26, 3.12, cz - 0.30, 0.76, 0.07, 0.66);
  return { front, back };
}

function vineyardPergola(M, row) {
  const x0 = -row.w / 2 + 0.12, x1 = row.w / 2 - 0.12, z0 = 1.13, z1 = row.d / 2 - 0.10;
  box(M.plinth, 0, 0.105, (z0 + z1) / 2, row.w - 0.12, 0.15, z1 - z0);
  for (let i = 0; i < 8; i++) box(M.woodLight, 0, 0.20, z0 + (i + 0.5) * (z1 - z0) / 8, row.w - 0.25, 0.035, (z1 - z0) / 8 - 0.02);
  for (const x of [x0 + 0.09, x1 - 0.09]) for (const z of [z0 + 0.10, z1 - 0.08]) box(M.wood, x, 1.13, z, 0.10, 2.05, 0.10);
  for (const z of [z0 + 0.10, z1 - 0.08]) box(M.woodLight, 0, 2.20, z, row.w - 0.05, 0.13, 0.13);
  for (let i = 0; i < 8; i++) box(M.woodLight, x0 + 0.10 + i * (x1 - x0 - 0.20) / 7, 2.23, (z0 + z1) / 2, 0.075, 0.10, z1 - z0 + 0.06);
  // Sparse vine runners and leaf bunches share the original open pergola silhouette.
  for (const x of [-1.75, -0.60, 0.60, 1.75]) {
    box(M.leaf, x, 2.29, (z0 + z1) / 2, 0.22, 0.045, z1 - z0 - 0.12);
    for (let j = 0; j < 3; j++) {
      const z = z0 + 0.28 + j * 0.35;
      const leaf = box(j % 2 ? M.leafLight : M.leaf, x + (j % 2 ? 0.13 : -0.12), 2.36, z, 0.15, 0.09, 0.11);
      transform(leaf, { rotZ: (j % 2 ? 1 : -1) * 18, about: [x + (j % 2 ? 0.13 : -0.12), 2.36, z] });
      for (let k = 0; k < 3; k++) cylinder(M.grape, x + 0.18, 2.17 - k * 0.065, z + (k - 1) * 0.055, 0.045, 0.07, { seg: 6, res: 0.16 });
    }
  }
}

function greenhouse(M, row) {
  // As in the original: a closed jade glasshouse (glass walls down to the plinth) under its own gable roof whose
  // ridge runs front-back, with glazed gable ends (main review).
  const x0 = 0.12, x1 = row.w / 2 - 0.035, z0 = -1.82, z1 = 1.68, base = 0.18, low = 1.72, high = 2.22;
  const xm = (x0 + x1) / 2;
  box(M.plinth, xm, 0.105, (z0 + z1) / 2, x1 - x0, 0.16, z1 - z0);
  for (const x of [x0, x1]) {
    box(M.glassLite, x, (base + low) / 2, (z0 + z1) / 2, 0.035, low - base, z1 - z0);
    for (let i = 0; i <= 5; i++) box(M.greenEdge, x, (base + low) / 2, z0 + i * (z1 - z0) / 5, 0.065, low - base, 0.055);
    for (const y of [base + 0.035, 0.95, low]) box(M.greenEdge, x, y, (z0 + z1) / 2, 0.07, 0.07, z1 - z0 + 0.06);
  }
  for (const z of [z0, z1]) {
    box(M.glassLite, xm, (base + low) / 2, z, x1 - x0, low - base, 0.035);
    for (let i = 0; i <= 4; i++) box(M.greenEdge, x0 + i * (x1 - x0) / 4, (base + low) / 2, z, 0.055, low - base, 0.07);
    for (const y of [base + 0.035, 0.95, low]) box(M.greenEdge, xm, y, z, x1 - x0 + 0.06, 0.07, 0.075);
    const s = Math.sign(z - (z0 + z1) / 2) * 0.004, tri = [[x0, low, z + s], [x1, low, z + s], [xm, high, z + s]];
    face(M.glassLite, s > 0 ? tri : tri.reverse());
  }
  face(M.greenRoof, [[x0 - 0.04, low - 0.02, z1 + 0.04], [xm, high, z1 + 0.04], [xm, high, z0 - 0.04], [x0 - 0.04, low - 0.02, z0 - 0.04]]);
  face(M.greenRoof, [[xm, high, z1 + 0.04], [x1 + 0.03, low - 0.02, z1 + 0.04], [x1 + 0.03, low - 0.02, z0 - 0.04], [xm, high, z0 - 0.04]]);
  box(M.greenEdge, xm, high - 0.01, (z0 + z1) / 2, 0.07, 0.05, z1 - z0 + 0.08);
  // Seedling benches, terracotta pots and a watering can read through the clean glass panes.
  for (const z of [-1.20, -0.36, 0.48]) {
    box(M.woodLight, 1.31, 0.66, z, 1.48, 0.07, 0.42);
    for (const x of [0.68, 1.94]) box(M.wood, x, 0.38, z, 0.05, 0.55, 0.05);
    for (let i = 0; i < 4; i++) {
      cylinder(i % 2 ? M.wood : M.leaf, 0.80 + i * 0.34, 0.82, z, 0.11, 0.20, { seg: 8, res: 0.2 });
      box(M.leafLight, 0.80 + i * 0.34, 1.03, z, 0.13, 0.24, 0.10);
    }
  }
}

export async function makeRural(row, kind) {
  const variant = kind === 'barn' || kind === 'greenhouse';
  const wallColor = kind === 'orchard' ? [0.91, 0.79, 0.56]
    : kind === 'barn' ? [0.91, 0.80, 0.59]
      : kind === 'vineyard' ? [0.88, 0.81, 0.66] : [0.92, 0.82, 0.64];
  const { materials, M } = addMaterials(wallColor, variant);
  const textures = [await labelTexture(row.name)];
  const eave = kind === 'barn' ? 2.82 : 2.18;
  let cx = 0, cz = -0.12, bw = row.w - 0.30, bd = row.d - 0.46;
  let front = cz + bd / 2, back = cz - bd / 2, roofCx = 0, roofCz = 0, roofW = row.w, roofD = row.d;
  let roofEave = eave, ridgeHalf = Math.max(0.46, bw * 0.30);

  if (kind === 'orchard') {
    cz = -0.13; bd = 3.10; bw = row.w - 0.30; front = cz + bd / 2; back = cz - bd / 2;
    roofCz = 0; roofD = row.d; roofW = row.w;
    box(M.plinth, 0, 0.09, cz, bw + 0.16, 0.18, bd + 0.10);
    box(M.wall, 0, (0.18 + eave) / 2, cz, bw, eave - 0.18, bd);
    hipRoof(M, 0, roofCz, roofW, roofD, eave, row.h, ridgeHalf);
    window(M, -1.55, 1.29, front + 0.015, 0.72, 0.86, '+z', 0);
    window(M, 1.15, 1.29, front + 0.015, 0.82, 0.90, '+z', 1);
    for (const x of [-1.68, 0.05, 1.68]) window(M, x, 1.24, back - 0.005, 0.70, 0.78, '-z', 2);
    entry(M, row, front, 0.58);
    veranda(M, row);
    // Keep full-height solid side walls and add a pair of framed windows.
    for (const s of [-1, 1]) for (const z of [cz - 0.65, cz + 0.65]) window(M, s * (bw / 2 - 0.105), 1.25, z, 0.69, 0.79, s > 0 ? '+x' : '-x', 3);
    finishing(M, row, front, back, -bw / 2 + 0.105, [], -1.65);
  } else if (kind === 'barn') {
    // Two-storey farmhouse remains the dominant tall mass; the warm low barn joins its sunny right-front corner.
    cx = -0.58; cz = -0.10; bw = 4.36; bd = 3.18; front = cz + bd / 2; back = cz - bd / 2;
    roofCx = -0.55; roofCz = -0.12; roofW = 4.50; roofD = 3.55; ridgeHalf = 0.78;
    box(M.plinth, cx, 0.09, cz, bw + 0.04, 0.18, bd + 0.06);
    box(M.wall, cx, (0.18 + eave) / 2, cz, bw, eave - 0.18, bd);
    hipRoof(M, roofCx, roofCz, roofW, roofD, eave, row.h, ridgeHalf);
    window(M, -2.08, 1.05, front + 0.01, 0.73, 0.81, '+z', 0);
    window(M, -0.25, 1.18, front + 0.01, 0.56, 0.73, '+z', 3);
    window(M, -2.08, 2.32, front + 0.01, 0.73, 0.81, '+z', 1);
    window(M, 0.18, 2.32, front + 0.01, 0.72, 0.80, '+z', 2);
    for (const x of [-1.92, 0.00]) window(M, x, 2.32, back - 0.01, 0.72, 0.78, '-z', 3);
    for (const s of [-1, 1]) for (const z of [-0.88, 0.78]) {
      window(M, cx + s * (bw / 2 - 0.105), 1.20, z, 0.69, 0.78, s > 0 ? '+x' : '-x', 2);
      window(M, cx + s * (bw / 2 - 0.105), 2.40, z, 0.66, 0.73, s > 0 ? '+x' : '-x', 1);
    }
    entry(M, row, front, -1.82);
    barnWing(M);
    finishing(M, row, front, back, cx - bw / 2 + 0.105, [], -1.68);
  } else if (kind === 'vineyard') {
    cz = -0.64; bd = 3.56; bw = row.w - 0.30; front = cz + bd / 2; back = cz - bd / 2;
    roofCz = -0.64; roofD = 3.855; roofW = row.w; ridgeHalf = 0.78;
    box(M.plinth, 0, 0.09, cz, bw + 0.12, 0.18, bd + 0.06);
    box(M.wall, 0, (0.18 + eave) / 2, cz, bw, eave - 0.18, bd);
    hipRoof(M, 0, roofCz, roofW, roofD, eave, row.h, ridgeHalf);
    window(M, -1.50, 1.31, front + 0.01, 0.74, 0.86, '+z', 0);
    window(M, 1.50, 1.31, front + 0.01, 0.74, 0.86, '+z', 1);
    for (const x of [-1.65, 0, 1.65]) window(M, x, 1.24, back - 0.005, 0.68, 0.78, '-z', 2);
    for (const s of [-1, 1]) for (const z of [-1.38, -0.20]) window(M, s * (bw / 2 - 0.105), 1.24, z, 0.70, 0.80, s > 0 ? '+x' : '-x', 3);
    entry(M, row, front, 1.38);
    vineyardPergola(M, row);
    finishing(M, row, front, back, -bw / 2 + 0.105, [], -1.60);
  } else {
    // The pale jade glasshouse remains a right-hand lean-to, subordinate to the slate-roofed home.
    cx = -0.72; cz = -0.15; bw = 3.48; bd = 3.55; front = cz + bd / 2; back = cz - bd / 2;
    roofCx = -0.72; roofCz = 0; roofW = 3.71; roofD = row.d; ridgeHalf = 0.62;
    box(M.plinth, cx, 0.09, cz, bw + 0.12, 0.18, bd + 0.06);
    box(M.wall, cx, (0.18 + eave) / 2, cz, bw, eave - 0.18, bd);
    hipRoof(M, roofCx, roofCz, roofW, roofD, eave, row.h, ridgeHalf);
    window(M, -1.86, 1.28, front + 0.01, 0.72, 0.84, '+z', 0);
    window(M, 0.22, 1.28, front + 0.01, 0.72, 0.84, '+z', 1);
    for (const x of [-1.75, -0.45]) window(M, x, 1.22, back + 0.04, 0.70, 0.78, '-z', 2);
    for (const z of [-1.15, 0.25]) window(M, cx - bw / 2 + 0.105, 1.23, z, 0.70, 0.78, '-x', 3);
    entry(M, row, front, -1.65);
    greenhouse(M, row);
    finishing(M, row, front, back, cx - bw / 2 + 0.105, [], -1.55, -0.30); // cistern on the house roof, not the glasshouse
  }

  // A small metal vent and softened cap on the main roof echo the rooftop details in the originals.
  if (kind !== 'barn') {
    const vx = kind === 'greenhouse' ? -1.35 : row.w * 0.27, vz = back + 0.63; // greenhouse: on the house roof
    box(M.metal, vx, 2.49, vz, 0.34, 0.27, 0.34);
    box(M.roofEdge, vx, 2.64, vz, 0.43, 0.045, 0.43);
  }
  exactBounds(row, kind);
  return { materials, textures, bake: { strength: 0.15 } };
}

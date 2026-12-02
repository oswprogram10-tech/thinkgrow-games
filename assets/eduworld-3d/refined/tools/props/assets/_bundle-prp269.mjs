// Street waste fixtures. The original paint colours are kept on the same shells,
// doors, trim and wood; the shared helpers add restrained hardware and labels.
import { allParts, roundedBox, cylinder, decal, transform, texture, noise } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const rgb = (r, g, b) => [r / 255, g / 255, b / 255, 1];
const M = {
  yellow: rgb(233, 142, 5), blue: rgb(5, 48, 122), green: rgb(10, 82, 33),
  white: rgb(255, 255, 255), ivory: rgb(231, 235, 239), teal: rgb(3, 37, 48),
  steel: rgb(175, 190, 202), black: rgb(3, 6, 14), iron: rgb(3, 9, 7),
  dark: rgb(5, 8, 9), charcoal: rgb(11, 15, 19), gold: rgb(194, 111, 10),
  wood: rgb(97, 35, 8), chute: rgb(2, 2, 3), ledGreen: rgb(3, 190, 43),
  ledAmber: rgb(255, 108, 0), ledRed: rgb(255, 5, 5),
};
const simple = (name, color) => ({ name, color });
const rb = (m, x, y, z, w, h, d, r = 0.006) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 1 });
const tiny = { seg: 1, res: 1 };
const bolt = (m, x, y, z, axis = 'z', radius = 0.005) => cylinder(m, x, y, z, radius, 0.004, { axis, seg: 8, res: 1 });

function taperedCanopy(material, cx, cz, y0, y1, rx0, rz0, rx1, rz1, segments = 12) {
  const P = [], N = [], U = [], I = [];
  const pushVertex = (p, n, u, v) => { P.push(...p); N.push(...n); U.push(u, v); };
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2, a1 = ((i + 1) / segments) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    const p0 = [cx + c0 * rx0, y0, cz + s0 * rz0], p1 = [cx + c1 * rx0, y0, cz + s1 * rz0];
    const p2 = [cx + c1 * rx1, y1, cz + s1 * rz1], p3 = [cx + c0 * rx1, y1, cz + s0 * rz1];
    const mid = (a0 + a1) / 2, normal = [Math.cos(mid), (rx0 - rx1) / (y1 - y0), Math.sin(mid)];
    const nl = Math.hypot(...normal); for (let k = 0; k < 3; k++) normal[k] /= nl;
    const base = P.length / 3;
    [p0, p1, p2, p3].forEach((p, k) => pushVertex(p, normal, i / segments + (k === 1 || k === 2 ? 1 / segments : 0), k >= 2 ? 1 : 0));
    I.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }
  // Close the top with a small flat polygon. The underside stays open, like the originals.
  const center = P.length / 3; pushVertex([cx, y1, cz], [0, 1, 0], 0.5, 0.5);
  for (let i = 0; i <= segments; i++) {
    const a = (i % segments / segments) * Math.PI * 2;
    pushVertex([cx + Math.cos(a) * rx1, y1, cz + Math.sin(a) * rz1], [0, 1, 0], 0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
    if (i) I.push(center, center + i + 1, center + i);
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [cx - rx0, y0, cz - rz0], max: [cx + rx0, y1, cz + rz0] } };
  allParts().push(part); return part;
}

async function makeThreeStream({ w: W, d: D, h: H }) {
  const Y = 0, BLUE = 1, GREEN = 2, WHITE = 3, BLACK = 4, STEEL = 5, CHUTE = 6, LABEL_A = 7, LABEL_B = 8;
  // Octagonal yellow shell and its narrow dark frame.
  cylinder(Y, 0, 0.45, 0, 0.232, 0.64, { seg: 12, bevel: 0.012, res: 0.12 });
  rb(BLACK, 0, 0.022, 0, 0.39, 0.044, 0.39, 0.012);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    rb(BLACK, sx * 0.16, 0.415, sz * 0.16, 0.018, 0.75, 0.018, 0.007);
    rb(BLACK, sx * 0.222, 0.023, sz * 0.222, 0.055, 0.046, 0.055, 0.008);
  }
  // Keep the original three coloured sorting doors and white pictogram panels.
  for (const [x, mat, label] of [[-0.15, GREEN, LABEL_A], [0.15, BLUE, LABEL_B]]) {
    rb(mat, x, 0.47, 0.238, 0.14, 0.30, 0.045, 0.018);
    rb(WHITE, x, 0.43, 0.258, 0.055, 0.075, 0.008, 0.006);
    decal(label, x, 0.555, 0.264, 0.105, 0.045, '+z');
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) bolt(STEEL, x + sx * 0.057, 0.47 + sy * 0.126, 0.26, 'z', 0.0035);
  }
  // Silver sloped hood, rolled rim, dark intake and small stainless hinge detail.
  roundedBox(STEEL, 0, 0.805, 0, W, 0.055, D, 0.025, { seg: 2, res: 1 });
  taperedCanopy(STEEL, 0, 0, 0.83, H, 0.245, 0.25, 0.026, 0.028, 12);
  rb(CHUTE, -0.065, 0.895, 0.251, 0.10, 0.028, 0.009, 0.006);
  rb(BLACK, 0, 0.79, 0, 0.41, 0.018, 0.41, 0.006);
  for (const x of [-0.11, 0.11]) bolt(STEEL, x, 0.804, 0.262, 'z', 0.006);
  return {
    materials: [simple('Golden yellow painted bin shell', M.yellow), simple('Blue recycling door', M.blue), simple('Green recycling door', M.green), simple('Ivory-white icons', M.white), simple('Black powder-coated frame', M.dark), simple('Original light steel hood', M.steel), simple('Intake shadow', M.chute), { name: '캔 분리 label', texture: 0 }, { name: '플라스틱 label', texture: 1 }],
    textures: [
      await labelTexture([{ text: '캔', size: 78, color: '#174a2b' }], { paper: '#ffffff', border: '#d5e3d8', out: [128, 72] }),
      await labelTexture([{ text: '플라스틱', size: 48, color: '#163d79' }], { paper: '#ffffff', border: '#d4ddeb', out: [160, 72] }),
    ], bake: { strength: 0.12 },
  };
}

async function makeCompactor({ w: W, d: D, h: H }) {
  const IVORY = 0, TEAL = 1, STEEL = 2, BLACK = 3, DARK = 4, LED_G = 5, LED_A = 6, LED_R = 7, WHITE = 8, LABEL = 9;
  // Squared ivory housing with a separate, original dark-teal front skin.
  roundedBox(IVORY, 0, 0.53, 0, 0.46, 0.90, 0.46, 0.028, { seg: 2, res: 0.14 });
  rb(TEAL, 0, 0.53, 0.234, 0.414, 0.85, 0.025, 0.018);
  rb(BLACK, 0, 0.036, 0, 0.47, 0.052, D, 0.009);
  for (const x of [-0.205, 0.205]) {
    rb(BLACK, x, 0.0225, 0, 0.055, 0.045, 0.055, 0.009);
    rb(STEEL, x, 0.11, 0.234, 0.018, 0.052, 0.012, 0.004);
  }
  // Original wide steel-edged waste slot and the three unmistakable signal lamps.
  rb(STEEL, 0, 0.59, 0.251, 0.29, 0.092, 0.018, 0.011);
  rb(BLACK, 0, 0.59, 0.263, 0.245, 0.036, 0.009, 0.008);
  rb(DARK, 0, 0.815, 0.251, 0.17, 0.073, 0.018, 0.009);
  for (const [x, mat] of [[-0.047, LED_G], [0, LED_A], [0.047, LED_R]]) {
    cylinder(mat, x, 0.815, 0.263, 0.012, 0.006, { axis: 'z', seg: 10, res: 1 });
    rb(WHITE, x, 0.785, 0.263, 0.025, 0.007, 0.004, 0.002);
  }
  // Two quiet side seams and original dark solar lid on a thin metallic lip.
  rb(STEEL, 0, 0.97, 0, W, 0.022, D, 0.008);
  rb(BLACK, 0, H - 0.0225, 0, W, 0.045, D, 0.012);
  for (const x of [-0.15, 0.15]) rb(DARK, x, H - 0.004, 0, 0.13, 0.003, 0.31, 0.004);
  rb(STEEL, 0, 0.34, -0.232, 0.35, 0.008, 0.008, 0.003);
  rb(WHITE, 0, 0.705, 0.251, 0.13, 0.048, 0.006, 0.004);
  decal(LABEL, 0, 0.705, 0.255, 0.12, 0.042, '+z');
  // Front foot-operated pedal, outside the body as on the original.
  rb(STEEL, 0, 0.064, 0.235, 0.12, 0.022, 0.065, 0.006);
  for (const x of [-0.044, 0.044]) rb(DARK, x, 0.046, 0.21, 0.012, 0.035, 0.012, 0.003);
  return {
    materials: [simple('Ivory smart-bin body', M.ivory), simple('Original deep teal front panel', M.teal), simple('Light steel slot and pedal', M.steel), simple('Near-black frame', M.charcoal), simple('Dark display and solar cells', M.black), simple('Green status LED', M.ledGreen), simple('Amber status LED', M.ledAmber), simple('Red status LED', M.ledRed), simple('White trim', M.white), { name: '스마트 압축 label', texture: 0 }],
    textures: [await labelTexture([{ text: '스마트', size: 52 }, { text: '압축 쓰레기통', size: 30, color: '#31545b' }], { paper: '#ffffff', border: '#d7e1e2', out: [192, 96] })],
    bake: { strength: 0.12 },
  };
}

async function makeTwinBin({ w: W, d: D, h: H }) {
  const BLUE = 0, GREEN = 1, WHITE = 2, BLACK = 3, STEEL = 4, DARK = 5, LABEL_B = 6, LABEL_G = 7;
  // Original side-by-side blue and green receptacles, visibly separated at the centre.
  rb(BLUE, -0.126, 0.44, 0, 0.225, 0.64, 0.46, 0.018);
  rb(GREEN, 0.126, 0.44, 0, 0.225, 0.64, 0.46, 0.018);
  rb(BLACK, 0, 0.44, 0, 0.018, 0.64, 0.47, 0.004);
  rb(BLACK, 0, 0.025, 0, 0.45, 0.05, 0.45, 0.008);
  for (const x of [-0.248, 0.248]) for (const z of [-0.225, 0.225]) rb(BLACK, x, 0.48, z, 0.017, 0.86, 0.017, 0.006);
  // Silver retaining rails wrap the bodies, with end rails set into the same levels.
  for (const y of [0.22, 0.75]) {
    rb(STEEL, 0, y, 0.239, W, 0.026, 0.018, 0.006);
    rb(STEEL, 0, y, -0.239, W, 0.026, 0.018, 0.006);
    for (const x of [-0.266, 0.266]) rb(STEEL, x, y, 0, 0.018, 0.026, 0.46, 0.006);
  }
  // Two ivory grip latches and small Korean waste labels on the original coloured doors.
  for (const [x, label, tex] of [[-0.126, LABEL_B, 'blue'], [0.126, LABEL_G, 'green']]) {
    rb(WHITE, x, 0.49, 0.238, 0.054, 0.088, 0.012, 0.009);
    rb(STEEL, x, 0.50, 0.247, 0.019, 0.054, 0.008, 0.006);
    rb(WHITE, x, 0.35, 0.238, 0.108, 0.042, 0.009, 0.005);
    decal(label, x, 0.35, 0.244, 0.096, 0.034, '+z');
    for (const sx of [-1, 1]) bolt(STEEL, x + sx * 0.075, 0.49, 0.248, 'z', 0.004);
  }
  // Airy posts keep the open neck; a broad shallow pyramid reproduces the black canopy.
  for (const x of [-0.226, 0.226]) for (const z of [-0.203, 0.203]) rb(BLACK, x, 0.836, z, 0.025, 0.17, 0.025, 0.006);
  rb(BLACK, 0, 0.925, 0, W, 0.04, D, 0.013);
  taperedCanopy(DARK, 0, 0, 0.945, 1.015, W / 2, D / 2, 0.145, 0.15, 8);
  rb(STEEL, 0, 1.035, 0, 0.17, 0.03, 0.17, 0.012);
  // Small screw heads and end caps finish the exposed rails.
  for (const y of [0.22, 0.75]) for (const x of [-0.245, 0.245]) bolt(STEEL, x, y, 0.251, 'z', 0.005);
  return {
    materials: [simple('Original deep blue bin', M.blue), simple('Original green bin', M.green), simple('Ivory-white handles', M.white), simple('Dark frame and supports', M.charcoal), simple('Original light steel bands', M.steel), simple('Dark canopy', M.iron), { name: '재활용 label', texture: 0 }, { name: '일반쓰레기 label', texture: 1 }],
    textures: [
      await labelTexture([{ text: '재활용', size: 48, color: '#123d77' }], { paper: '#ffffff', border: '#d6dfec', out: [160, 72] }),
      await labelTexture([{ text: '일반', size: 58, color: '#145c32' }], { paper: '#ffffff', border: '#d8e6d9', out: [128, 72] }),
    ], bake: { strength: 0.12 },
  };
}

async function makeWoodBarrel({ w: W, d: D, h: H }) {
  const WOOD = 0, IRON = 1, GOLD = 2, DARK = 3, WHITE = 4, LABEL = 5;
  const woodTexture = await texture(128, (u, v) => {
    const grain = Math.sin((v * 17 + noise(u, v, 9, 302) * 0.12) * Math.PI * 2);
    const fleck = (noise(u, v, 52, 318) - 0.5) * 4;
    const k = 0.97 + grain * 0.025 + fleck / 180;
    return [255 * k, 255 * k, 255 * k];
  }, { quality: 86 });
  // Dark inner liner remains visible between separate warm-brown vertical slats.
  cylinder(DARK, 0, 0.43, 0, 0.19, 0.62, { seg: 12, res: 0.16 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, angle = (i / 12) * 360;
    const part = roundedBox(WOOD, 0, 0.43, 0.198, 0.103, 0.62, 0.052, 0.008, { seg: 1, res: 1, uv: 0.4 });
    transform(part, { rotY: angle });
  }
  // Original almost-black green hoops, collar and four projecting feet.
  for (const y of [0.28, 0.50]) cylinder(IRON, 0, y, 0, 0.235, 0.022, { seg: 12, res: 1 });
  cylinder(IRON, 0, 0.765, 0, 0.245, 0.05, { seg: 12, res: 1 });
  rb(IRON, 0, 0.052, 0, 0.38, 0.045, 0.38, 0.012);
  for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    rb(IRON, x * 0.205, 0.0275, z * 0.205, 0.085, 0.055, 0.085, 0.012);
    rb(IRON, x * 0.205, 0.815, z * 0.205, 0.028, 0.09, 0.028, 0.006);
  }
  // Faceted overhanging rain hood, brass finial and the original gold foot pedal.
  taperedCanopy(IRON, 0, 0, 0.825, 0.975, 0.25, 0.265, 0.052, 0.055, 12);
  cylinder(GOLD, 0, 0.99, 0, 0.023, 0.06, { seg: 8, bevel: 0.006, res: 1 });
  rb(GOLD, 0, 0.055, 0.22, 0.12, 0.025, 0.09, 0.009);
  rb(IRON, 0, 0.095, 0.22, 0.025, 0.075, 0.025, 0.006);
  for (let i = 0; i < 4; i++) bolt(GOLD, (i - 1.5) * 0.05, 0.792, 0.241, 'z', 0.004);
  decal(LABEL, 0, 0.665, 0.244, 0.13, 0.05, '+z');
  return {
    materials: [{ name: 'Warm dark-brown original wood slats', texture: 0, color: M.wood }, simple('Original near-black green iron', M.iron), simple('Original brass pedal and finial', M.gold), simple('Dark barrel interior and bandwork', M.dark), simple('Ivory label', M.white), { name: '공원 쓰레기통 label', texture: 1 }],
    textures: [woodTexture, await labelTexture([{ text: '공원', size: 56 }, { text: '쓰레기통', size: 38 }], { paper: '#ffffff', border: '#d8d3c9', out: [160, 80] })],
    bake: { strength: 0.12 },
  };
}

const makers = {
  'prop-street-trashbin-002': makeThreeStream,
  'prop-street-trashbin-004': makeCompactor,
  'prop-street-trashbin-001': makeTwinBin,
  'prop-street-trashbin-003': makeWoodBarrel,
};

export default async function make(row) {
  const fn = makers[row.short];
  if (!fn) throw new Error(`No prp269 builder for ${row.short}`);
  return fn(row);
}

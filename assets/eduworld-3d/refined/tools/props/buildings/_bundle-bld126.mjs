// C20 office buildings: measured original podiums, curtain walls and offset B towers.
// The small B rooftop pavilion has a hipped roof, not another flat slab.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, drawing, woodTexture, tileTexture } from '../../style.mjs';

const GEOMETRY = {
  '02-a': { x: 0, w: 5.81, d: 4.0936 },
  '02-b': { x: -0.6894, w: 5.745, d: 3.5974, pavilion: { x: -0.9894, w: 3.3321, d: 2.3384 } },
  '03-a': { x: 0, w: 4.814, d: 4.3344 },
  '03-b': { x: -0.5684, w: 4.737, d: 3.8058, pavilion: { x: -0.86845, w: 2.7475, d: 2.4738 } },
};
const M = { wall: 0, trim: 1, glass: 2, roof: 3, canopy: 4, frame: 5, brass: 6, steel: 7,
  wood: 8, ink: 9, leaf: 10, pot: 11, light: 12, room: 13, clear: 14, floor: 15,
  atlas: 16, accent: 17, soil: 18, paper: 19 };
const c = (rgb, scale = 1) => [...rgb.map(v => v * scale / 255), 1];
const soft = (m, x, y, z, w, h, d, r = 0.025) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 20 });
const tube = (m, x, y, z, r, length, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, length, { axis, seg, res: 20 });

// All four models embed the same small sign atlas, wood and lobby tile textures.
let sharedTextures;
async function textures() {
  if (!sharedTextures) sharedTextures = Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f8f4e8"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <rect width="256" height="32" fill="#547f76"/>
        <rect y="32" width="256" height="32" fill="#a7624f"/>
        <rect y="64" width="256" height="32" fill="#4f6d85"/>
        <rect y="96" width="256" height="32" fill="#72618f"/>
        <g fill="#fff9e5" font-size="22">
          <text x="128" y="24">중층 업무빌딩</text><text x="128" y="56">중층 업무빌딩</text>
          <text x="128" y="88">고층 오피스타워</text><text x="128" y="120">고층 오피스타워</text>
        </g>
        <g fill="#546d76" font-size="20">
          <text x="32" y="151">20-2</text><text x="96" y="151">20-4</text>
          <text x="160" y="151">20-3</text><text x="224" y="151">20-5</text>
        </g>
        <g fill="#547f76"><text x="64" y="178" font-size="16">업무 안내 · 본관</text>
          <text x="64" y="198" font-size="12">3F 사무실 · 2F 회의실</text>
          <text x="64" y="215" font-size="12">1F 안내 · 우편함</text></g>
        <g fill="#8c605d"><text x="192" y="178" font-size="16">업무 안내 · 신관</text>
          <text x="192" y="198" font-size="12">5F 사무실 · 3F 회의실</text>
          <text x="192" y="215" font-size="12">1F 안내 · 우편함</text></g>
        <g fill="#546d76" font-size="13"><text x="32" y="244">직원 출입</text>
          <text x="96" y="244">안내 OPEN</text><text x="160" y="244">재활용</text>
          <text x="224" y="244">우편함</text></g>
      </g></svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false }),
    tileTexture(PALETTE.cream, { size: 128, count: 6, grout: PALETTE.sand }),
  ]);
  return sharedTextures;
}

function label(x, y, z, w, h, rect, facing = '+z') {
  const p = decal(M.atlas, x, y, z, w, h, facing);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (rect[0] + p.uvs[i] * rect[2]) / 256;
    p.uvs[i + 1] = (rect[1] + p.uvs[i + 1] * rect[3]) / 256;
  }
}

// A wall with actual openings: the lobby objects sit behind a single transparent pane.
function wallZ(x0, x1, z, y0, y1, openings, normal = 1) {
  const levels = [...new Set([y0, y1, ...openings.flatMap(o => [o.y0, o.y1])])].sort((a, b) => a - b);
  for (let i = 0; i < levels.length - 1; i++) {
    const lo = levels[i], hi = levels[i + 1], mid = (lo + hi) / 2;
    const gaps = openings.filter(o => mid > o.y0 && mid < o.y1).sort((a, b) => a.x0 - b.x0);
    let start = x0;
    for (const o of [...gaps, { x0: x1, x1 }]) {
      if (o.x0 > start) box(M.wall, (start + o.x0) / 2, mid, z - normal * 0.09, o.x0 - start, hi - lo, 0.18);
      start = Math.max(start, o.x1);
    }
  }
}

function rim(x, z, w, d, y, height, material) {
  for (const s of [-1, 1]) {
    box(material, x + s * (w / 2 - 0.05), y + height / 2, z, 0.1, height, d - 0.1);
    box(material, x, y + height / 2, z + s * (d / 2 - 0.05), w - 0.1, height, 0.1);
  }
}

function frameZ(x, y, z, w, h, normal = 1, material = M.frame, t = 0.055) {
  for (const s of [-1, 1]) {
    box(material, x + s * (w / 2 - t / 2), y, z, t, h, 0.055);
    box(material, x, y + s * (h / 2 - t / 2), z, w - 2 * t, t, 0.055);
  }
  box(M.trim, x, y - h / 2 - 0.025, z + normal * 0.025, w + 0.13, 0.05, 0.15);
}

function plant(x, y, z, scale = 1, flowers = false) {
  tube(M.pot, x, y + 0.16 * scale, z, 0.18 * scale, 0.32 * scale);
  tube(M.trim, x, y + 0.31 * scale, z, 0.195 * scale, 0.055 * scale);
  tube(M.soil, x, y + 0.342 * scale, z, 0.159 * scale, 0.012 * scale);
  box(M.leaf, x, y + 0.48 * scale, z, 0.025 * scale, 0.32 * scale, 0.025 * scale);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    const p = soft(M.leaf, x + Math.cos(a) * 0.095 * scale, y + (0.49 + (i % 2) * 0.1) * scale,
      z + Math.sin(a) * 0.095 * scale, 0.17 * scale, 0.24 * scale, 0.1 * scale, 0.035 * scale);
    transform(p, { rotZ: i % 2 ? 24 : -24, about: [x, y + 0.48 * scale, z] });
  }
  if (flowers) for (const dx of [-0.07, 0.065]) tube(M.accent, x + dx * scale, y + 0.72 * scale, z, 0.06 * scale, 0.055 * scale);
}

function bench(x, z, width, normal = 1) {
  for (const s of [-1, 1]) {
    box(M.frame, x + s * (width / 2 - 0.18), 0.23, z, 0.065, 0.46, 0.32);
    box(M.frame, x + s * (width / 2 - 0.18), 0.6, z - normal * 0.12, 0.05, 0.6, 0.05);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, 0.455, z + (i - 1) * 0.115, width, 0.06, 0.10, { uv: 1 });
  for (const y of [0.69, 0.85]) box(M.wood, x, y, z - normal * 0.13, width, 0.12, 0.045, { uv: 1 });
}

function bin(x, z, accent = M.canopy) {
  soft(accent, x, 0.31, z, 0.36, 0.62, 0.31);
  soft(M.trim, x, 0.64, z, 0.4, 0.07, 0.35);
  box(M.ink, x, 0.515, z + 0.159, 0.23, 0.075, 0.012);
  label(x, 0.29, z + 0.164, 0.28, 0.11, [128, 224, 64, 32]);
}

function ac(x, y, z, normal = -1) {
  for (const s of [-1, 1]) {
    box(M.frame, x + s * 0.32, y - 0.27, z - normal * 0.08, 0.055, 0.055, 0.2);
    box(M.frame, x + s * 0.32, y - 0.37, z - normal * 0.1, 0.055, 0.23, 0.055);
  }
  soft(M.trim, x, y, z, 0.93, 0.51, 0.18, 0.035);
  const face = z + normal * 0.099;
  tube(M.ink, x - 0.18, y, face, 0.18, 0.012, 'z', 12);
  tube(M.steel, x - 0.18, y, face + normal * 0.01, 0.145, 0.014, 'z', 12);
  for (const a of [0, 60, 120]) {
    const p = box(M.frame, x - 0.18, y, face + normal * 0.025, 0.026, 0.31, 0.012);
    transform(p, { rotZ: a, about: [x - 0.18, y, face] });
  }
  for (let i = 0; i < 5; i++) box(M.steel, x + 0.27, y + (i - 2) * 0.065, face, 0.23, 0.023, 0.015);
}

function hipRoof(x, z, w, d, eave, ridge) {
  const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2;
  const l = [x - w / 4, ridge, z], r = [x + w / 4, ridge, z];
  const faces = [
    [[x0, eave, z1], [x1, eave, z1], r, l],
    [[x1, eave, z0], [x0, eave, z0], l, r],
    [[x0, eave, z0], [x0, eave, z1], l],
    [[x1, eave, z1], [x1, eave, z0], r],
  ];
  for (const face of faces) {
    const a = face[1].map((v, i) => v - face[0][i]), b = face[2].map((v, i) => v - face[0][i]);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const len = Math.hypot(...n), positions = face.flat();
    allParts().push({ material: M.roof, positions, normals: face.flatMap(() => n.map(v => v / len)),
      uvs: face.flatMap(p => [p[0], p[2]]), indices: face.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2],
      box: { min: [x0, eave, z0], max: [x1, ridge, z1] } });
  }
  rim(x, z, w + 0.1, d + 0.1, eave - 0.06, 0.12, M.roof);
}

export default async function makeOffice(row, family) {
  const expanded = /-b-v1$/.test(row.short), key = `${family}-${expanded ? 'b' : 'a'}`;
  const g = GEOMETRY[key], tower = family === '03', nFloors = expanded ? 5 : 3;
  const W = row.w, D = row.d, e = row.entrance, front = e.z - 0.22, back = -D / 2 + 0.25;
  const ww = W - 0.5, centerZ = (front + back) / 2, wallDepth = front - back;
  const top = 2.62 + 1.45 * nFloors, tz = -0.4125;
  const look = tower
    ? { wall: expanded ? PALETTE.lilac : PALETTE.cream, trim: PALETTE.ivory, accent: expanded ? PALETTE.lilac : PALETTE.sky, frame: PALETTE.navy }
    : { wall: expanded ? PALETTE.peach : PALETTE.cream, trim: PALETTE.cream, accent: expanded ? PALETTE.clay : PALETTE.mint, frame: expanded ? PALETTE.clay : PALETTE.teal };
  const materials = [
    { name: 'Smooth coloured masonry', color: c(look.wall) },
    { name: 'Warm coping and sills', color: c(look.trim) },
    { name: 'Original flat opaque green glazing', color: [0.3467, 0.624, 0.5583, 1] },
    { name: 'Original dark flat roof and pavilion hip', color: [0.1221, 0.1779, 0.2016, 1] },
    { name: 'Original green entrance canopy', color: [0.2831, 0.3663, 0.1812, 1] },
    { name: 'Powder coated joinery', color: c(look.frame) },
    { name: 'Warm brass door hardware', color: c(PALETTE.brass, 0.72) },
    { name: 'Matte metalwork', color: c(PALETTE.steel, 0.72) },
    { name: 'Shared oak bench and furniture', texture: 1 },
    { name: 'Dark hardware and vents', color: c(PALETTE.charcoal, 0.65) },
    { name: 'Plant leaves', color: c(PALETTE.sage, 0.55) },
    { name: 'Terracotta planters', color: c(PALETTE.clay) },
    { name: 'Warm door and ceiling lamps', color: c(PALETTE.butter) },
    { name: 'Pale lobby interiors', color: c(PALETTE.ivory) },
    { name: 'Single clean lobby glass panes', color: [0.3467, 0.624, 0.5583, 0.32], alpha: 'blend' },
    { name: 'Shared lobby floor tile', texture: 2 },
    { name: 'Shared Korean sign atlas', texture: 0 },
    { name: 'Variant coloured details', color: c(look.accent) },
    { name: 'Potting soil', color: c(PALETTE.charcoal, 0.4) },
    { name: 'Office paper', color: c(PALETTE.white) },
  ];

  // Original enclosed ground floor, with the same shallow footprint and cornice.
  box(M.trim, 0, 0.09, centerZ, W - 0.35, 0.18, wallDepth + 0.15);
  box(M.floor, 0, 0.185, centerZ, ww - 0.36, 0.01, wallDepth - 0.36, { uv: 2 });
  for (const s of [-1, 1]) box(M.wall, s * (ww / 2 - 0.09), 1.33, centerZ, 0.18, 2.3, wallDepth);
  const win = { x0: 0.92, x1: ww / 2 - 0.3, y0: 0.72, y1: 1.86 };
  wallZ(-ww / 2, ww / 2, front, 0.18, 2.48, [{ x0: -0.555, x1: 0.555, y0: 0.18, y1: 2 }, win]);
  const rearX = ww * 0.25, rearWindowX = -ww * 0.23, rearWindowW = tower ? 1.3 : 1.55;
  wallZ(-ww / 2, ww / 2, back, 0.18, 2.48, [
    { x0: rearX - 0.46, x1: rearX + 0.46, y0: 0.18, y1: 1.98 },
    { x0: rearWindowX - rearWindowW / 2, x1: rearWindowX + rearWindowW / 2, y0: 0.94, y1: 1.91 },
  ], -1);
  box(M.roof, 0, 2.545, centerZ, W - 0.1, 0.13, D - 0.625);
  rim(0, centerZ, W, D - 0.525, 2.48, 0.28, M.trim);

  // Door leaf centered exactly at the supplied entrance, facing +z.
  for (const s of [-1, 1]) box(M.trim, e.x + s * 0.525, 1.09, (front + e.z) / 2, 0.06, 1.82, e.z - front + 0.09);
  box(M.trim, e.x, 1.965, (front + e.z) / 2, 1.11, 0.07, e.z - front + 0.09);
  box(M.glass, e.x, 1.03, e.z - 0.012, 0.95, 1.7, 0.024);
  frameZ(e.x, 1.03, e.z + 0.025, 1, 1.75, 1, M.frame);
  box(M.brass, e.x, 1.03, e.z + 0.06, 0.025, 1.54, 0.025);
  for (const s of [-1, 1]) {
    for (const y of [0.93, 1.23]) box(M.brass, e.x + s * 0.17, y, e.z + 0.09, 0.023, 0.025, 0.06);
    box(M.brass, e.x + s * 0.17, 1.08, e.z + 0.12, 0.025, 0.32, 0.025);
  }
  box(M.trim, e.x, 0.05, e.z + 0.2, 1.24, 0.1, 0.4);
  box(M.trim, e.x, 0.13, e.z + 0.09, 1.12, 0.06, 0.38);
  box(M.floor, e.x, 0.174, e.z - 0.075, 1.06, 0.028, 0.35, { uv: 1 });

  // Canopy stays at the original height, width, depth and green colour.
  const canopyW = (W - 0.5) * 0.6;
  box(M.canopy, 0, 2.115, D / 2 - 0.425, canopyW, 0.13, 0.85);
  for (const s of [-1, 1]) box(M.frame, s * canopyW * 0.34, 1.98, front + 0.15, 0.045, 0.18, 0.34);
  soft(M.frame, 0, 2.315, D / 2 - 0.065, canopyW - 0.15, 0.27, 0.10, 0.018);
  const signRow = (tower ? 2 : 0) + (expanded ? 1 : 0);
  label(0, 2.315, D / 2 - 0.010, canopyW - 0.23, 0.235, [0, signRow * 32, 256, 32]);
  const directoryX = -ww * 0.28;
  box(M.frame, directoryX, 1.475, front + 0.055, 1.1, 0.75, 0.11);
  label(directoryX, 1.475, front + 0.115, 1.01, 0.65, [expanded ? 128 : 0, 160, 128, 64]);
  soft(M.frame, 0.78, 1.74, front + 0.06, 0.32, 0.22, 0.1, 0.015);
  label(0.78, 1.74, front + 0.116, 0.3, 0.16, [signRow * 64, 128, 64, 32]);
  box(M.frame, -0.78, 1.51, front + 0.035, 0.15, 0.22, 0.07);
  box(M.ink, -0.78, 1.54, front + 0.078, 0.09, 0.07, 0.012);
  tube(M.brass, -0.78, 1.46, front + 0.082, 0.022, 0.018, 'z');
  box(M.frame, 0.73, 2.03, front + 0.07, 0.12, 0.27, 0.14);
  soft(M.light, 0.73, 2.03, front + 0.151, 0.17, 0.18, 0.075, 0.02);
  box(M.light, 0, 2.015, e.z + 0.2, 0.5, 0.04, 0.19);

  // A real shallow office lobby behind clean glass, visible through the new opening.
  const wx = (win.x0 + win.x1) / 2, winW = win.x1 - win.x0;
  box(M.room, wx, 1.17, front - 0.58, winW + 0.04, 1.96, 0.05);
  box(M.wood, wx, 0.83, front - 0.34, winW * 0.78, 0.07, 0.3, { uv: 1 });
  for (const s of [-1, 1]) box(M.frame, wx + s * winW * 0.29, 0.51, front - 0.34, 0.04, 0.6, 0.04);
  box(M.frame, wx - 0.16, 1.085, front - 0.35, 0.44, 0.32, 0.055);
  box(M.accent, wx - 0.16, 1.085, front - 0.315, 0.36, 0.25, 0.015);
  box(M.steel, wx - 0.16, 0.9, front - 0.35, 0.07, 0.11, 0.045);
  box(M.paper, wx + 0.2, 0.89, front - 0.3, 0.18, 0.035, 0.16);
  plant(wx + winW * 0.32, 0.86, front - 0.34, 0.34);
  box(M.clear, wx, 1.29, front - 0.012, winW - 0.07, 1.07, 0.016);
  frameZ(wx, 1.29, front + 0.025, winW + 0.03, 1.18);
  box(M.frame, wx, 1.29, front + 0.06, 0.045, 1.07, 0.035);
  box(M.light, wx, 2.28, front - 0.35, 0.54, 0.04, 0.18);

  // Back service entrance: separate frame, door leaf, handle, step and wall lamp.
  box(M.frame, rearX, 1.08, back + 0.012, 0.86, 1.8, 0.04);
  frameZ(rearX, 1.08, back - 0.025, 0.95, 1.88, -1);
  box(M.glass, rearX, 1.53, back - 0.019, 0.62, 0.57, 0.025);
  box(M.steel, rearX - 0.27, 1.02, back - 0.067, 0.04, 0.2, 0.045);
  box(M.trim, rearX, 0.085, back - 0.1, 1.1, 0.17, 0.28);
  label(rearX, 1.13, back - 0.038, 0.56, 0.19, [0, 224, 64, 32], '-z');
  box(M.frame, rearX + 0.65, 1.96, back - 0.03, 0.11, 0.23, 0.065);
  soft(M.light, rearX + 0.65, 1.96, back - 0.091, 0.14, 0.16, 0.07, 0.015);

  // Rear office window: shelves and colourful binders sit behind one flat pane.
  box(M.room, rearWindowX, 1.36, back + 0.52, rearWindowW + 0.08, 1.35, 0.045);
  for (const y of [1.04, 1.48]) box(M.wood, rearWindowX, y, back + 0.28, rearWindowW - 0.12, 0.05, 0.24, { uv: 1 });
  for (let i = 0; i < 5; i++) {
    const x = rearWindowX - rearWindowW * 0.32 + i * rearWindowW * 0.16;
    box(i % 2 ? M.accent : M.frame, x, 1.22, back + 0.27, rearWindowW * 0.12, 0.3, 0.16);
    box(M.paper, x, 1.25, back + 0.183, rearWindowW * 0.07, 0.055, 0.012);
  }
  box(M.paper, rearWindowX - 0.28, 1.54, back + 0.27, 0.32, 0.07, 0.18);
  plant(rearWindowX + 0.37, 1.505, back + 0.28, 0.32);
  for (const y of [1.77, 1.84, 1.91]) box(M.trim, rearWindowX, y, back + 0.05, rearWindowW - 0.1, 0.025, 0.045);
  box(M.clear, rearWindowX, 1.425, back + 0.012, rearWindowW - 0.06, 0.91, 0.016);
  frameZ(rearWindowX, 1.425, back - 0.025, rearWindowW + 0.03, 1.01, -1);
  box(M.frame, rearWindowX, 1.425, back - 0.055, 0.045, 0.9, 0.025);
  box(M.canopy, rearWindowX, 2.015, back - 0.1, rearWindowW + 0.18, 0.065, 0.22);
  for (const s of [-1, 1]) box(M.frame, rearWindowX + s * rearWindowW * 0.35, 1.96, back - 0.03, 0.035, 0.1, 0.09);

  // Upper mass, exact original count of 1.45 m storeys and narrow 55 mm mullions.
  box(M.trim, g.x, 2.54, tz, g.w + 0.15, 0.16, g.d + 0.15);
  box(M.glass, g.x, (2.62 + top) / 2, tz, g.w, top - 2.62, g.d);
  for (let floor = 1; floor <= nFloors; floor++) {
    const y = 2.62 + 1.45 * floor + 0.04;
    for (const s of [-1, 1]) {
      box(M.trim, g.x, y, tz + s * (g.d / 2 + 0.015), g.w + 0.06, 0.08, 0.03);
      box(M.trim, g.x + s * (g.w / 2 + 0.015), y, tz, 0.03, 0.08, g.d);
    }
  }
  for (let col = 0; col < 5; col++) {
    const x = g.x - g.w / 2 + 0.15 + col * (g.w - 0.3) / 4;
    box(M.trim, x, (top + 2.62) / 2, tz + g.d / 2 + 0.0225, 0.055, top - 2.62, 0.045);
  }
  box(M.roof, g.x, top + 0.065, tz, g.w + 0.4, 0.13, g.d + 0.4);
  rim(g.x, tz, g.w + 0.5, g.d + 0.5, top, 0.28, M.trim);

  if (expanded) {
    const p = g.pavilion, pz = -0.4625;
    box(M.trim, p.x, 10.02, pz, p.w + 0.15, 0.16, p.d + 0.15);
    box(M.wall, p.x, 10.7, pz, p.w, 1.2, p.d);
    hipRoof(p.x, pz, p.w + 0.4, p.d + 0.4, 11.3, row.h);
    box(M.frame, p.x, 10.66, pz + p.d / 2 + 0.018, 0.61, 0.99, 0.036);
    for (let i = 0; i < 5; i++) box(M.steel, p.x, 10.47 + i * 0.09, pz + p.d / 2 + 0.045, 0.43, 0.027, 0.018);
    tube(M.brass, p.x + 0.19, 10.65, pz + p.d / 2 + 0.058, 0.025, 0.025, 'z');
  }

  // Roof utilities remain below the coping on A, or beside the B pavilion.
  const ventY = top + 0.13;
  for (const s of [-1, 1]) {
    const vx = expanded ? g.x + g.w / 2 - 0.36 : g.x + s * 0.76;
    const vz = expanded ? tz + s * g.d * 0.31 : tz - 0.36;
    tube(M.steel, vx, ventY + 0.038, vz, 0.14, 0.076);
    tube(M.ink, vx, ventY + 0.087, vz, 0.105, 0.04);
    tube(M.steel, vx, ventY + 0.12, vz, 0.17, 0.026);
  }
  for (const s of [-1, 1]) {
    const px = s * (ww / 2 - 0.12), pz = back - 0.038;
    tube(M.frame, px, 1.33, pz, 0.034, 2.3);
    for (const y of [0.45, 1.57, 2.35]) box(M.steel, px, y, back - 0.012, 0.1, 0.045, 0.07);
    tube(M.frame, px, 0.18, pz - 0.06, 0.034, 0.12, 'z');
  }
  const acStart = allParts().length, acZ = centerZ + 0.8;
  ac(0, 1.54, 0, 1);
  for (const part of allParts().slice(acStart)) transform(part, { rotY: 90, move: [ww / 2 + 0.1, 0, acZ] });
  box(M.trim, ww / 2 + 0.04, 1.45, acZ + 0.51, 0.08, 0.55, 0.045);
  box(M.trim, ww / 2 + 0.07, 1.72, acZ + 0.46, 0.12, 0.045, 0.1);

  // Street details fit entirely inside the original canopy's bounding footprint.
  bench(ww * 0.31, front + 0.23, Math.min(1.45, ww * 0.25));
  plant(-ww / 2 + 0.42, 0, front + 0.27, 0.85, expanded);
  plant(0.88, 0, e.z + 0.22, 0.65, tower);
  bin(-ww / 2 + 1.02, front + 0.22, expanded ? M.frame : M.canopy);
  soft(M.frame, -0.88, 0.9, front + 0.08, 0.37, 0.43, 0.16);
  box(M.brass, -0.88, 1.01, front + 0.169, 0.27, 0.035, 0.013);
  label(-0.88, 0.86, front + 0.168, 0.3, 0.12, [192, 224, 64, 32]);
  if (tower) {
    for (const x of [-ww * 0.3, -ww * 0.3 + 0.5]) {
      for (const sx of [-1, 1]) tube(M.steel, x + sx * 0.16, 0.28, back - 0.16, 0.024, 0.56);
      tube(M.steel, x, 0.56, back - 0.16, 0.024, 0.32, 'x');
    }
  } else {
    for (const x of [-ww * 0.34, -ww * 0.34 + 0.24]) {
      box(M.trim, x, 0.16, back - 0.12, 0.16, 0.32, 0.2);
      box(M.steel, x, 0.335, back - 0.12, 0.17, 0.035, 0.21);
    }
  }
  return { materials, textures: await textures(), bake: { strength: 0.15 } };
}

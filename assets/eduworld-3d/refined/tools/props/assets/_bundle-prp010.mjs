// Shared refined healthcare-room vignettes for bundle prp010.
// The original assets are small open-front room scenes.  Their walls, floor,
// and major equipment stay in the same places; the helpers below add the
// rounded edges, soft materials, labels, fittings, and everyday clinical detail.
import { roundedBox, cylinder, decal, transform } from '../kit.mjs';
import { PALETTE, woodTexture, paintTexture, metalTexture, fabricTexture, labelTexture } from '../style.mjs';

const ROOM = 0, TEAL = 1, WOOD = 2, METAL = 3, FABRIC = 4, LABEL = 5;
const RUBBER = 6, DARK = 7, BRASS = 8;
const rgb = (c) => [...c.map((v) => v / 255), 1];
const roomOpt = { uv: 1.4, res: 0.18, seg: 1 };
const softOpt = { uv: 0.65, res: 0.1, seg: 2 };
const smallOpt = { uv: 0.35, res: 0.12, seg: 1 };

function rb(mat, x, y, z, w, h, d, r = 0.012, opt = smallOpt) {
  return roundedBox(mat, x, y, z, w, h, d, r, opt);
}

function tube(mat, x, y, z, radius, length, axis = 'y', seg = 10) {
  return cylinder(mat, x, y, z, radius, length, { axis, seg, bevel: Math.min(radius * 0.28, 0.012), caps: true, res: 0.18 });
}

function frontLabel(x, y, z, w, h) {
  decal(LABEL, x, y, z, w, h, '+z');
}

function backLabel(x, y, z, w, h) {
  decal(LABEL, x, y, z, w, h, '+z');
}

function shell(W, D) {
  // The source scenes use a 0.1 m plinth, a full back wall, a full left wall,
  // and a half-depth right wall that keeps the customer/front side open.
  const wallH = Math.min(1.65, 1.65);
  rb(ROOM, 0, 0.05, 0, W, 0.1, D, 0.018, roomOpt);
  rb(ROOM, 0, 0.1 + (wallH - 0.1) / 2, -D / 2 + 0.05, W, wallH - 0.1, 0.1, 0.014, roomOpt);
  rb(ROOM, -W / 2 + 0.05, 0.1 + (wallH - 0.1) / 2, 0, 0.1, wallH - 0.1, D, 0.014, roomOpt);
  rb(ROOM, W / 2 - 0.05, 0.1 + (wallH - 0.1) / 2, -D / 4, 0.1, wallH - 0.1, D / 2, 0.014, roomOpt);
  // A low teal skirting line makes the room edges readable in the pastel light.
  rb(TEAL, 0, 0.108, -D / 2 + 0.108, W - 0.22, 0.016, 0.018, 0.004, smallOpt);
}

function addLabel(text, sub, x, y, z, w = 0.42, h = 0.18) {
  frontLabel(x, y, z, w, h);
}

function clinicalBed(x, z, w, d, { secure = false, pillow = true } = {}) {
  const frameY = 0.17;
  rb(TEAL, x, frameY, z, w, 0.14, d, 0.022, softOpt);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    rb(TEAL, x + sx * (w / 2 - 0.055), 0.115, z + sz * (d / 2 - 0.055), 0.05, 0.1, 0.05, 0.012, smallOpt);
    tube(RUBBER, x + sx * (w / 2 - 0.055), 0.105, z + sz * (d / 2 - 0.055), 0.035, 0.035, 'y', 8);
  }
  rb(ROOM, x, 0.29, z, w - 0.1, 0.16, d - 0.1, 0.035, softOpt);
  // Folded sheet and a contrasting pillow keep the patient surface legible.
  rb(FABRIC, x, 0.382, z - d * 0.08, w - 0.17, 0.018, 0.2, 0.006, smallOpt);
  if (pillow) rb(FABRIC, x, 0.405, z + d * 0.28, w * 0.68, 0.07, d * 0.2, 0.025, softOpt);
  rb(TEAL, x, 0.405, z - d * 0.18, w - 0.18, 0.012, 0.018, 0.004, smallOpt);
  const railD = secure ? d * 0.64 : d * 0.43;
  for (const sx of [-1, 1]) rb(TEAL, x + sx * (w / 2 - 0.035), 0.43, z, 0.028, secure ? 0.16 : 0.1, railD, 0.009, smallOpt);
  if (secure) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) tube(BRASS, x + sx * (w / 2 - 0.04), 0.47, z + sz * railD / 2, 0.012, 0.028, 'y', 8);
  }
}

function smallStool(x, z, { seatY = 0.68, color = WOOD } = {}) {
  rb(color, x, seatY, z, 0.58, 0.1, 0.58, 0.025, softOpt);
  rb(FABRIC, x, seatY + 0.057, z, 0.46, 0.018, 0.46, 0.009, smallOpt);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    rb(TEAL, x + sx * 0.19, (0.12 + seatY - 0.06) / 2, z + sz * 0.19, 0.045, seatY - 0.18, 0.045, 0.01, smallOpt);
    tube(RUBBER, x + sx * 0.19, 0.105, z + sz * 0.19, 0.025, 0.03, 'y', 8);
  }
  rb(TEAL, x, 0.29, z, 0.42, 0.035, 0.04, 0.008, smallOpt);
}

function consoleDesk(x, z, w, d, topY = 0.76) {
  rb(ROOM, x, topY - 0.045, z, w, 0.09, d, 0.018, softOpt);
  rb(TEAL, x, topY + 0.008, z + d / 2 - 0.025, w - 0.08, 0.022, 0.025, 0.006, smallOpt);
  for (const sx of [-1, 1]) {
    rb(TEAL, x + sx * (w / 2 - 0.07), (0.1 + topY - 0.09) / 2, z, 0.06, topY - 0.19, 0.06, 0.012, smallOpt);
    tube(RUBBER, x + sx * (w / 2 - 0.07), 0.105, z, 0.028, 0.028, 'y', 8);
  }
}

function monitor(x, z, { topY = 0.76, w = 0.72, h = 0.43, labelW = 0.5 } = {}) {
  const bodyD = 0.08, bodyZ = z - 0.025;
  rb(TEAL, x, topY + h / 2 + 0.015, bodyZ, w + 0.08, h + 0.1, bodyD + 0.04, 0.018, softOpt);
  rb(DARK, x, topY + h / 2 + 0.015, z + 0.025, w, h, 0.028, 0.008, smallOpt);
  frontLabel(x, topY + h / 2 + 0.02, z + 0.041, labelW, h * 0.56);
  rb(TEAL, x, topY + 0.04, z, 0.14, 0.12, 0.12, 0.012, smallOpt);
  rb(DARK, x, topY + 0.012, z, 0.28, 0.025, 0.18, 0.006, smallOpt);
  tube(BRASS, x + w * 0.31, topY + 0.11, z + 0.045, 0.018, 0.018, 'y', 10);
}

function cabinet(x, z, w, d, h = 0.42, { doors = 2, top = true } = {}) {
  const y0 = 0.1;
  rb(WOOD, x, y0 + h / 2, z, w, h, d, 0.022, softOpt);
  if (top) rb(ROOM, x, y0 + h + 0.035, z, w + 0.04, 0.07, d + 0.04, 0.016, softOpt);
  const doorW = (w - 0.035) / doors;
  for (let i = 0; i < doors; i++) {
    const dx = x - w / 2 + 0.0175 + doorW / 2 + i * doorW;
    rb(ROOM, dx, y0 + h * 0.52, z + d / 2 + 0.008, doorW - 0.018, h * 0.78, 0.018, 0.006, smallOpt);
    tube(BRASS, dx + (i % 2 ? -1 : 1) * doorW * 0.22, y0 + h * 0.52, z + d / 2 + 0.032, 0.018, 0.055, 'x', 8);
  }
  rb(DARK, x, y0 + h * 0.17, z + d / 2 + 0.02, w * 0.22, 0.018, 0.012, 0.004, smallOpt);
}

function sideTable(x, z, w = 0.6, d = 0.54, topY = 0.75) {
  rb(ROOM, x, topY - 0.045, z, w, 0.09, d, 0.018, softOpt);
  for (const sx of [-1, 1]) rb(TEAL, x + sx * (w / 2 - 0.06), (0.1 + topY - 0.1) / 2, z, 0.055, topY - 0.2, 0.055, 0.01, smallOpt);
  rb(TEAL, x, 0.22, z, w - 0.1, 0.03, 0.04, 0.006, smallOpt);
}

function cup(x, y, z, color = BRASS) {
  tube(color, x, y, z, 0.055, 0.08, 'y', 10);
  tube(ROOM, x, y + 0.046, z, 0.062, 0.012, 'y', 10);
}

function pipeX(x, y, z, w, mat = TEAL, thick = 0.06) {
  rb(mat, x, y, z, w, thick, thick, thick * 0.28, smallOpt);
}

function pipeZ(x, y, z, d, mat = TEAL, thick = 0.06) {
  rb(mat, x, y, z, thick, thick, d, thick * 0.28, smallOpt);
}

function cableX(x, y, z, length, mat = DARK) {
  tube(mat, x, y, z, 0.014, length, 'x', 8);
}

function ring(cx, y, cz, radius, count = 14, tubeRadius = 0.052) {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count;
    const p = tube(ROOM, 0, 0, 0, tubeRadius, (2 * Math.PI * radius / count) * 1.08, 'x', 8);
    transform(p, { rotY: (a * 180) / Math.PI - 90, move: [cx + Math.cos(a) * radius, y, cz + Math.sin(a) * radius] });
  }
}

async function assets(short) {
  const labels = {
    'fac-mf-197-v1': ['투석실', '천천히 · 안전하게'],
    'fac-mf-442-v1': ['근전도 검사', '편안하게'],
    'fac-mf-244-v1': ['생활훈련', '스스로 해요'],
    'fac-mf-439-v1': ['회전검사', '손잡이를 잡아요'],
    'fac-mf-230-v1': ['마음쉼터', '함께 이야기해요'],
    'fac-mf-221-v1': ['안전병동', '호출벨'],
  }[short] || ['건강교실', '안전하게'];
  const textures = [
    await paintTexture(PALETTE.cream, { seed: 301, size: 128, chips: 0.995 }),
    await paintTexture(PALETTE.teal, { seed: 302, size: 128, chips: 0.992 }),
    await woodTexture('birch', { seed: 303, size: 128, marks: true }),
    await metalTexture(PALETTE.steel, { seed: 304, size: 128 }),
    await fabricTexture(PALETTE.mint, { seed: 305, size: 128 }),
    await labelTexture([{ text: labels[0], size: 42 }, { text: labels[1], size: 27, color: '#317d7a' }], { out: [256, 112] }),
  ];
  const materials = [
    { name: 'Warm plaster and floor', texture: 0 },
    { name: 'Teal clinical equipment', texture: 1 },
    { name: 'Birch furniture', texture: 2 },
    { name: 'Brushed steel fittings', texture: 3 },
    { name: 'Mint soft upholstery', texture: 4 },
    { name: 'Korean room label', texture: 5 },
    { name: 'Rubber feet', color: rgb(PALETTE.charcoal) },
    { name: 'Charcoal controls', color: rgb(PALETTE.navy) },
    { name: 'Brass small hardware', color: rgb(PALETTE.brass) },
  ];
  return { materials, textures };
}

function dialysis(row) {
  const { w: W, d: D, h: H } = row;
  shell(W, D);
  clinicalBed(-0.78, -0.48, 1.5, 1.1, { secure: false });

  // Dialysis console and the rounded dialyzer canister at the patient's side.
  rb(TEAL, 0.12, 0.45, -0.48, 0.48, 0.07, 0.48, 0.018, softOpt);
  rb(ROOM, 0.12, 0.78, -0.48, 0.38, 0.62, 0.38, 0.03, softOpt);
  rb(DARK, 0.12, 0.83, -0.286, 0.2, 0.18, 0.018, 0.004, smallOpt);
  frontLabel(0.12, 0.83, -0.276, 0.16, 0.1);
  tube(BRASS, 0.12, 1.16, -0.48, 0.12, 0.06, 'y', 14);
  tube(TEAL, 0.12, 1.205, -0.48, 0.055, 0.035, 'y', 12);
  cableX(-0.26, 0.64, -0.48, 0.7, DARK);
  tube(TEAL, -0.27, 0.64, -0.48, 0.027, 0.045, 'y', 10);

  cabinet(0.764, -0.54, 2.2, 1.2, 0.22, { doors: 3, top: true });
  // The original long unit has two low teal supports below its ends.
  for (const x of [-0.136, 1.664]) rb(TEAL, x, 0.15, -0.54, 0.15, 0.3, 0.9, 0.018, smallOpt);
  frontLabel(0.76, 0.43, 0.071, 0.48, 0.15);

  // IV pole and two horizontal treatment rails reproduce the tall source accent.
  rb(TEAL, -1.334, 1.05, -0.48, 0.12, 1.5, 0.12, 0.025, softOpt);
  pipeX(-0.96, 1.77, -0.48, 0.75, TEAL, 0.06);
  rb(TEAL, 0.21, H / 2, -0.48, 0.08, H - 0.1, 0.08, 0.018, smallOpt);
  pipeX(0.76, 1.1, -1.09, 1.8, TEAL, 0.07);
  pipeX(0.76, 1.1, 0.01, 1.8, TEAL, 0.07);
  tube(BRASS, -1.334, 1.83, -0.48, 0.045, 0.04, 'y', 10);
  frontLabel(0.21, 1.48, -0.432, 0.18, 0.24);
  addLabel('투석실', '천천히 · 안전하게', 0.76, 0.43, 0.071, 0.48, 0.15);
}

function emg(row) {
  const { w: W, d: D } = row;
  shell(W, D);
  clinicalBed(0, 0.2, 0.75, 1.45, { secure: false });
  // Small electrode pads and a neatly routed lead make the test bed read as EMG equipment.
  for (const x of [-0.17, 0.17]) for (const z of [0.02, 0.42]) tube(BRASS, x, 0.405, z, 0.026, 0.014, 'y', 10);
  cableX(0.42, 0.47, 0.2, 0.72, DARK);
  rb(TEAL, 0.46, 0.48, 0.2, 0.025, 0.025, 0.025, 0.006, smallOpt);

  consoleDesk(1.0, -0.5, 0.7, 0.54, 0.765);
  monitor(1.0, -0.68, { topY: 0.765, w: 0.75, h: 0.45, labelW: 0.55 });
  rb(DARK, 1.0, 0.82, -0.49, 0.38, 0.018, 0.2, 0.004, smallOpt);
  tube(BRASS, 1.2, 0.86, -0.44, 0.022, 0.024, 'y', 10);
  tube(BRASS, 0.8, 0.86, -0.44, 0.022, 0.024, 'y', 10);
  frontLabel(1.0, 0.5, -0.215, 0.32, 0.13);
  // A wall chart and two cable clips add the practical clinical finish.
  backLabel(-0.78, 1.21, -1.444, 0.52, 0.24);
  for (const x of [-0.95, -0.61]) rb(TEAL, x, 1.01, -1.442, 0.08, 0.08, 0.015, 0.006, smallOpt);
}

function occupational(row) {
  const { w: W, d: D } = row;
  shell(W, D);

  // Kitchen-like daily-living counter at the back, matching the source's long worktop.
  cabinet(0, -0.7, 1.9, 0.55, 0.56, { doors: 3, top: false });
  rb(ROOM, 0, 0.72, -0.7, 2, 0.1, 0.65, 0.022, softOpt);
  rb(TEAL, 0, 0.778, -0.7, 1.88, 0.022, 0.56, 0.006, smallOpt);
  // Sink, gooseneck tap, soap pump, and a small cup.
  rb(DARK, -0.4, 0.785, -0.74, 0.46, 0.018, 0.3, 0.012, smallOpt);
  rb(ROOM, -0.4, 0.8, -0.74, 0.34, 0.02, 0.2, 0.008, smallOpt);
  tube(METAL, -0.4, 0.89, -0.78, 0.025, 0.18, 'y', 10);
  rb(METAL, -0.4, 0.98, -0.7, 0.025, 0.025, 0.16, 0.009, smallOpt);
  tube(TEAL, 0.08, 0.89, -0.7, 0.035, 0.16, 'y', 10);
  tube(ROOM, 0.08, 0.985, -0.7, 0.055, 0.018, 'y', 10);
  cup(0.45, 0.86, -0.7, BRASS);
  frontLabel(0, 0.5, -0.407, 0.54, 0.16);
  for (const x of [-0.64, 0, 0.64]) tube(BRASS, x, 0.39, -0.407, 0.018, 0.055, 'x', 8);

  smallStool(-0.7, -0.7, { seatY: 0.43, color: TEAL });
  smallStool(0.7, -0.7, { seatY: 0.43, color: TEAL });
  // Low activity table in front and a high-backed practice chair at the right.
  rb(ROOM, 0, 0.225, 0.8, 1, 0.25, 0.7, 0.025, softOpt);
  rb(TEAL, 0, 0.36, 0.8, 0.82, 0.025, 0.52, 0.007, smallOpt);
  for (const sx of [-1, 1]) rb(TEAL, sx * 0.36, 0.17, 0.8, 0.055, 0.14, 0.055, 0.01, smallOpt);
  rb(TEAL, 0.8, 0.51, 0.5, 0.6, 0.12, 0.6, 0.028, softOpt);
  rb(FABRIC, 0.8, 0.91, 0.24, 0.6, 0.7, 0.1, 0.025, softOpt);
  for (const sx of [-1, 1]) rb(TEAL, 0.8 + sx * 0.24, 0.3, 0.5, 0.05, 0.38, 0.05, 0.01, smallOpt);
  tube(BRASS, 0.8, 0.56, 0.82, 0.018, 0.04, 'y', 8);
  // Storage tower and a simple visual schedule on the rear wall.
  rb(TEAL, -1.0, 0.765, 0, 0.8, 0.09, 0.68, 0.02, softOpt);
  rb(ROOM, -1.0, 1.06, 0, 0.72, 0.48, 0.08, 0.015, softOpt);
  frontLabel(-1.0, 1.06, 0.046, 0.48, 0.2);
  backLabel(0.9, 1.2, -1.444, 0.62, 0.25);
}

function vestibular(row) {
  const { w: W, d: D } = row;
  shell(W, D);
  rb(TEAL, 0, 0.06, 0, 1.4, 0.12, 1.4, 0.026, softOpt);
  rb(DARK, 0, 0.29, 0, 0.62, 0.42, 0.62, 0.035, softOpt);
  tube(ROOM, 0, 0.55, 0, 0.36, 0.13, 'y', 16);
  tube(FABRIC, 0, 0.64, 0, 0.2, 0.08, 'y', 14);
  // The original's defining circular overhead frame, built as short rounded tube segments.
  ring(0, 1.2, 0, 0.8, 16, 0.055);
  for (const sx of [-1, 1]) {
    rb(TEAL, sx * 0.25, 0.88, 0, 0.08, 0.58, 0.08, 0.016, smallOpt);
    tube(BRASS, sx * 0.25, 1.17, 0, 0.035, 0.035, 'y', 10);
  }
  // Hand grips and four visible fasteners on the turntable.
  rb(TEAL, -0.27, 1.02, 0.38, 0.08, 0.12, 0.24, 0.018, smallOpt);
  rb(TEAL, 0.27, 1.02, 0.38, 0.08, 0.12, 0.24, 0.018, smallOpt);
  for (const [x, z] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) tube(BRASS, x, 0.72, z, 0.018, 0.02, 'y', 8);
  rb(ROOM, 1.05, 0.46, -0.65, 0.42, 0.6, 0.36, 0.025, softOpt);
  rb(DARK, 1.05, 0.6, -0.455, 0.27, 0.2, 0.025, 0.006, smallOpt);
  frontLabel(1.05, 0.6, -0.438, 0.21, 0.11);
  frontLabel(0, 0.83, 0.34, 0.32, 0.13);
  backLabel(-1.15, 1.2, -1.944, 0.62, 0.25);
}

function dayHospital(row) {
  const { w: W, d: D, h: H } = row;
  shell(W, D);
  clinicalBed(-0.859, -0.48, 0.75, 1.45, { secure: false });
  // Side monitor / observation console by the bed.
  consoleDesk(-1.509, -0.28, 0.6, 0.6, 0.51);
  monitor(-1.509, -0.54, { topY: 0.57, w: 0.6, h: 0.7, labelW: 0.42 });
  frontLabel(-1.509, 0.3, 0.035, 0.3, 0.13);

  // Original high privacy frame: two cream uprights, a teal top rail, and a soft mint panel.
  rb(ROOM, -0.26, 1.1, -0.54, 0.18, 2.2, 0.3, 0.025, softOpt);
  rb(ROOM, 1.639, 1.1, -0.54, 0.18, 2.2, 0.3, 0.025, softOpt);
  rb(TEAL, 0.689, 2.3, -0.54, 2.1, 0.2, 0.35, 0.03, softOpt);
  rb(FABRIC, 0.689, 1.0, -0.54, 1.6, 1.3, 0.1, 0.025, softOpt);
  rb(ROOM, 0.689, 1.0, -0.483, 1.46, 1.12, 0.018, 0.008, smallOpt);
  rb(TEAL, 0.689, 1.0, -0.425, 0.025, 1.06, 0.018, 0.004, smallOpt);
  rb(BRASS, 1.34, 0.89, -0.39, 0.06, 0.035, 0.12, 0.012, smallOpt);
  tube(BRASS, 1.34, 0.89, -0.31, 0.016, 0.04, 'y', 8);
  frontLabel(0.689, 1.72, -0.43, 0.54, 0.2);

  // Consultation desk in front of the curtain and the low activity mat at the front.
  consoleDesk(-0.109, -0.08, 0.6, 0.68, 0.765);
  monitor(-0.109, -0.26, { topY: 0.81, w: 0.75, h: 0.45, labelW: 0.5 });
  rb(TEAL, -0.139, 0.06, 0.66, 1.8, 0.12, 1.4, 0.024, softOpt);
  rb(ROOM, -0.139, 0.765, 0.66, 0.9, 0.09, 0.68, 0.02, softOpt);
  for (const x of [-0.49, 0.21]) rb(TEAL, x, 0.36, 0.66, 0.07, 0.72, 0.54, 0.012, smallOpt);
  rb(TEAL, 1.789, 0.25, -0.54, 0.3, 0.5, 0.3, 0.018, softOpt);
  tube(BRASS, 1.73, 0.56, -0.34, 0.022, 0.03, 'y', 8);
  backLabel(-1.0, 1.2, -1.444, 0.58, 0.23);
  // Preserve the high asset extent exactly at the top rail.
  if (H > 2.3) rb(TEAL, 0.689, H - 0.1, -0.54, 2.1, 0.2, 0.35, 0.03, softOpt);
}

function acute(row) {
  const { w: W, d: D } = row;
  shell(W, D);
  clinicalBed(-0.1, 0.2, 0.75, 1.45, { secure: true });
  // Two privacy / safety partitions retain the source's split-bed arrangement.
  for (const x of [-1.3, 1.1]) {
    rb(ROOM, x, 0.75, 0, 0.15, 1.3, 1.8, 0.02, softOpt);
    rb(TEAL, x, 1.39, 0, 0.17, 0.035, 1.7, 0.008, smallOpt);
    for (const z of [-0.55, 0, 0.55]) rb(DARK, x + (x < 0 ? 0.082 : -0.082), 1.12, z, 0.014, 0.08, 0.18, 0.004, smallOpt);
  }
  frontLabel(-1.3, 0.85, 0.93, 0.34, 0.16);
  // Staff observation station at the right, with a fixed screen and a call button.
  consoleDesk(1.5, -0.6, 0.8, 0.68, 0.765);
  monitor(1.5, -0.78, { topY: 0.81, w: 0.75, h: 0.45, labelW: 0.5 });
  rb(DARK, 1.5, 0.86, -0.55, 0.4, 0.018, 0.22, 0.004, smallOpt);
  tube(BRASS, 1.7, 0.9, -0.5, 0.022, 0.026, 'y', 10);
  rb(TEAL, 1.5, 0.78, -0.17, 0.16, 0.25, 0.06, 0.012, smallOpt);
  tube(BRASS, 1.5, 0.9, -0.12, 0.025, 0.025, 'y', 10);
  frontLabel(1.5, 0.52, -0.249, 0.32, 0.13);
  // The bed's fixed reading light and the wall call plate are practical, safe details.
  rb(TEAL, 0.55, 1.22, -1.43, 0.1, 0.1, 0.04, 0.01, smallOpt);
  rb(ROOM, 0.55, 1.08, -1.43, 0.06, 0.2, 0.06, 0.01, smallOpt);
  rb(TEAL, 0.9, 1.18, -1.444, 0.22, 0.28, 0.04, 0.008, smallOpt);
  frontLabel(0.9, 1.18, -1.416, 0.14, 0.12);
  backLabel(0, 1.21, -1.444, 0.62, 0.24);
}

const BUILDERS = {
  'fac-mf-197-v1': dialysis,
  'fac-mf-442-v1': emg,
  'fac-mf-244-v1': occupational,
  'fac-mf-439-v1': vestibular,
  'fac-mf-230-v1': dayHospital,
  'fac-mf-221-v1': acute,
};

export default async function make(row) {
  if (!BUILDERS[row.short]) throw new Error(`prp010: unknown asset ${row.short}`);
  const out = await assets(row.short);
  BUILDERS[row.short](row);
  return out;
}

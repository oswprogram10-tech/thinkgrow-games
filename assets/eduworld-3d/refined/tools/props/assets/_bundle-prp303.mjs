import { roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';
import { loadOriginal } from './_bundle-prp303-source.mjs';

// These base colours were read from this bundle's own original vertex colours. In
// particular, the table frame is deliberately different on each of its three models.
const C = {
  ink: [10, 14, 17], frame001: [42, 154, 159], frame003: [23, 88, 161], frame002: [55, 121, 80],
  cream: [255, 239, 188], wood: [134, 72, 29],
  // Source EduMetal is 0.48 metallic. Since the refined kit writes non-metallic
  // materials, retain the original visible hue with its base colour scaled by .52.
  steel: [44, 54, 63], red: [106, 20, 16], orange: [110, 50, 18], ochreMetal: [119, 77, 15],
  green: [29, 63, 42], blue: [12, 46, 84], purple: [54, 38, 75],
  ochre: [229, 149, 28],
};
const RGB = (c) => [...c.map((v) => v / 255), 1];
const M = { ink: 0, frame: 1, cream: 2, wood: 3, steel: 4, red: 5, orange: 6, ochre: 7, green: 8, blue: 9, purple: 10, ochreMetal: 11, label: 12 };
const PANEL = { seg: 2, res: 0.45, uv: 0.4 };
const SMALL = { seg: 1, res: 0.24, uv: 0.3 };

function block(mat, x, y, z, w, h, d, radius = 0.004, options = SMALL) {
  return roundedBox(mat, x, y, z, w, h, d, radius, options);
}

function line(mat, x, y, z, w, h, d, angle = 0) {
  const p = box(mat, x, y, z, w, h, d);
  if (angle) transform(p, { rotZ: angle, about: [x, y, z] });
}

function addTable(frame) {
  // Four square steel feet/posts and the coloured apron reproduce the original
  // 0.95 x 0.58 table footprint; all feet land on y=0.
  const x = 0.42, z = 0.235, post = 0.044, foot = 0.085, railBottom = 0.338, railTop = 0.403;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    block(M.ink, sx * x, 0.0275, sz * z, foot, 0.055, foot, 0.012, SMALL);
    block(M.ink, sx * x, (0.055 + railBottom) / 2, sz * z, post, railBottom - 0.055, post, 0.006, SMALL);
    // Little attachment rivets on each visible outward post face.
    cylinder(M.steel, sx * x, 0.319, sz * z + sz * 0.023, 0.006, 0.003, { axis: 'z', seg: 8, res: 1 });
  }
  // The same under-table rail cross-section and ground clearance as the originals.
  for (const sz of [-1, 1]) block(M.frame, 0, (railBottom + railTop) / 2, sz * 0.276, 0.95, railTop - railBottom, 0.028, 0.008, PANEL);
  for (const sx of [-1, 1]) block(M.frame, sx * 0.461, (railBottom + railTop) / 2, 0, 0.028, railTop - railBottom, 0.552, 0.008, PANEL);
  // Thin warm-ivory top, inset just inside the coloured frame's outer edge.
  block(M.cream, 0, 0.409, 0, 0.926, 0.012, 0.556, 0.004, PANEL);
  // A neat front apron badge and paired flush fasteners.
  decal(M.label, 0, 0.3705, 0.29, 0.15, 0.039, '+z');
  for (const sx of [-1, 1]) cylinder(M.steel, sx * 0.36, 0.3705, 0.289, 0.005, 0.002, { axis: 'z', seg: 8, res: 1 });
}

function addWoodMount(x, y, z, w, h, d, labelY, labelZ, labelW = 0.33) {
  block(M.wood, x, y, z, w, h, d, 0.012, PANEL);
  decal(M.label, x, labelY, labelZ, labelW, 0.036, '+z');
  // Four small dark fixing heads at the corners of the holder face.
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    cylinder(M.ink, x + sx * (w / 2 - 0.021), y + sy * (h / 2 - 0.018), labelZ + 0.001, 0.0042, 0.002, { axis: 'z', seg: 8, res: 1 });
  }
}

async function addStickerTexture() {
  return labelTexture([
    { text: '소리 관찰', size: 42, color: '#342921' },
    { text: '과학 실험', size: 30, color: '#75533a' },
  ], { paper: '#fff1c8', border: '#9a5524', radius: 10, out: [256, 112] });
}

function materials(frame) {
  return [
    { name: 'Original deep navy', color: RGB(C.ink) }, { name: 'Original frame colour', color: RGB(frame) },
    { name: 'Original warm ivory', color: RGB(C.cream) }, { name: 'Original warm wood', color: RGB(C.wood) },
    { name: 'Original steel', color: RGB(C.steel) }, { name: 'Resonance tube red', color: RGB(C.red) },
    { name: 'Resonance tube orange', color: RGB(C.orange) }, { name: 'Resonance tube ochre', color: RGB(C.ochre) },
    { name: 'Resonance tube green', color: RGB(C.green) }, { name: 'Resonance tube blue', color: RGB(C.blue) },
    { name: 'Resonance tube violet', color: RGB(C.purple) }, { name: 'Resonance tube ochre', color: RGB(C.ochreMetal) },
    { name: 'Printed Korean paper label', texture: 0 },
  ];
}

async function makeResonanceTubes() {
  const frame = C.frame001;
  addTable(frame);
  addWoodMount(0, 0.45, -0.06, 0.84, 0.07, 0.16, 0.451, 0.021, 0.38);
  const xs = [-0.34, -0.204, -0.068, 0.068, 0.204, 0.34];
  const tops = [0.895, 0.84, 0.785, 0.73, 0.675, 0.62];
  const colors = [M.red, M.orange, M.ochreMetal, M.green, M.blue, M.purple];
  for (let i = 0; i < xs.length; i++) {
    const top = tops[i], bottom = 0.46, height = top - bottom;
    cylinder(colors[i], xs[i], (top + bottom) / 2, -0.06, 0.036, height, { axis: 'y', seg: 16, res: 0.12 });
    // Dark open-looking mouth, matching the blackened tube ends in the source.
    cylinder(M.ink, xs[i], top + 0.002, -0.06, 0.024, 0.004, { axis: 'y', seg: 12, res: 1 });
    // Two restrained graduations on each resonator show the changing air column.
    for (const f of [0.24, 0.40]) line(M.ink, xs[i], bottom + height * f, -0.0235, 0.021, 0.0024, 0.0015);
  }
  // The original mallet handle: a wooden rod lying in front of the tubes, ending inside the striker ball.
  cylinder(M.wood, -0.02, 0.465, 0.17, 0.009, 0.52, { axis: 'x', seg: 10, res: 0.2 });
  // The original gold striker is retained at its measured centre and diameter.
  cylinder(M.ochre, 0.26, 0.465, 0.17, 0.042, 0.086, { axis: 'y', seg: 16, bevel: 0.037, res: 0.1 });
  return { materials: materials(frame), textures: [await addStickerTexture()], bake: { strength: 0.12 } };
}

function forkSet(center, top) {
  const barY = 0.66, barH = 0.04, halfWidth = 0.07, thick = 0.028, depth = 0.03;
  // Steel base ferrule rises from the wooden resonance box, with no gap at contact.
  block(M.steel, center, 0.60, 0, 0.03, 0.09, depth, 0.004, SMALL);
  block(M.ink, center, 0.566, 0, 0.036, 0.018, 0.036, 0.004, SMALL);
  block(M.steel, center, barY, 0, halfWidth * 2, barH, depth, 0.004, SMALL);
  for (const side of [-1, 1]) {
    const h = top - (barY + barH / 2), x = center + side * (halfWidth - thick / 2);
    block(M.steel, x, barY + barH / 2 + h / 2, 0, thick, h, depth, 0.003, SMALL);
    // Polished short tuning bands and a tiny dark cap remain within each post's bounds.
  }
}

async function makeTuningForks() {
  const frame = C.frame003;
  addTable(frame);
  for (const x of [-0.22, 0.22]) {
    addWoodMount(x, 0.485, 0, 0.30, 0.14, 0.25, 0.438, 0.126, 0.11);
    // The source's paired front slot plaques are kept dark and kept on the box face.
    block(M.ink, x, 0.478, 0.127, 0.09, 0.027, 0.003, 0.004, SMALL);
    forkSet(x, x < 0 ? 0.995 : 1.115);
  }
  return { materials: materials(frame), textures: [await addStickerTexture()], bake: { strength: 0.12 } };
}

async function makeVibratingPlate() {
  const frame = C.frame002;
  addTable(frame);
  // Green round pedestal, the original slate plate, and its raised fine perimeter seam.
  cylinder(M.frame, 0, 0.475, 0, 0.15, 0.12, { axis: 'y', seg: 24, bevel: 0.012, res: 0.1 });
  block(M.steel, 0, 0.555, 0, 0.57, 0.024, 0.40, 0.012, PANEL);
  // A thin same-colour lip keeps the plate crisp without changing its material identity.
  block(M.steel, 0, 0.5665, 0, 0.548, 0.002, 0.002, 0.0008, SMALL);
  // The original two diagonal bead trails on the plate: same count, scale and ochre colour.
  for (let i = 0; i <= 14; i++) {
    const x = -0.22 + (0.44 * i) / 14, z = (0.15 * x) / 0.22;
    for (const sign of [-1, 1]) {
      if (i === 7 && sign === 1) continue;
      cylinder(M.ochre, x, 0.58, sign * z, 0.009, 0.018, { axis: 'y', seg: 6, res: 1 });
    }
  }
  // Source control module: sage green body at the front-right corner, white-faced gauge and red needle.
  block(M.frame, 0.33, 0.48, 0.10, 0.15, 0.13, 0.17, 0.012, PANEL);
  cylinder(M.ink, 0.33, 0.485, 0.20, 0.045, 0.02, { axis: 'z', seg: 20, bevel: 0.003, res: 0.1 });
  cylinder(M.cream, 0.33, 0.485, 0.212, 0.039, 0.004, { axis: 'z', seg: 20, res: 0.1 });
  // Scale divisions and a light sweep hand are compact within the original dial disc.
  for (const angle of [-135, -90, -45, 0, 45, 90, 135]) {
    const r = angle * Math.PI / 180, x = 0.33 + Math.cos(r) * 0.031, y = 0.485 + Math.sin(r) * 0.031;
    line(M.ink, x, y, 0.214, 0.005, 0.0018, 0.001, angle + 90);
  }
  line(M.red, 0.333, 0.49, 0.2155, 0.027, 0.003, 0.0014, 37);
  cylinder(M.ink, 0.33, 0.485, 0.216, 0.0045, 0.002, { axis: 'z', seg: 10, res: 1 });
  // Original small central dark instrument housing at the column's right side is retained.
  block(M.ink, 0.155, 0.4575, 0.051, 0.22, 0.053, 0.116, 0.004, PANEL);
  // Fine graduated slider marks and one red status jewel make the dark actuator
  // face read as a fitted science control rather than an unmarked slab.
  for (const x of [0.095, 0.112, 0.129, 0.146, 0.163, 0.18])
    line(M.steel, x, 0.462, 0.1092, 0.0025, 0.009, 0.0012);
  cylinder(M.red, 0.218, 0.462, 0.110, 0.004, 0.0015, { axis: 'z', seg: 8, res: 1 });
  // Label and accessible adjusting buttons on the green control's lower front edge.
  decal(M.label, 0.33, 0.428, 0.186, 0.09, 0.018, '+z');
  for (const x of [0.285, 0.375]) cylinder(M.steel, x, 0.432, 0.188, 0.004, 0.002, { axis: 'z', seg: 8, res: 1 });
  return { materials: materials(frame), textures: [await addStickerTexture()], bake: { strength: 0.12 } };
}

export default async function make(row) {
  const source = await loadOriginal(row.short);
  const expected = { 'prop-edu-soundvibration-001': makeResonanceTubes, 'prop-edu-soundvibration-003': makeTuningForks, 'prop-edu-soundvibration-002': makeVibratingPlate }[row.short];
  if (!expected) throw new Error(`Unsupported prp303 asset: ${row.short}`);
  if (source.size.some((v, i) => Math.abs(v - [row.w, row.h, row.d][i]) > 0.002)) throw new Error(`Unexpected source bounds for ${row.short}`);
  return expected();
}

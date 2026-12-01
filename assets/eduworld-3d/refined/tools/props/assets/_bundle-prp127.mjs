// prp127: Korean low floor tables and side tables, retaining each original form and its ivory / blue-grey / oak parts.
// Front is +z. The six source GLBs were sampled independently for their COLOR_0 values.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, paintTexture, woodTexture, labelTexture } from '../../style.mjs';

const SOURCE = {
  'interior-200-floor-table-001-v1': { ivory: [0.839, 0.784, 0.665], frame: [0.361, 0.462, 0.485], wood: null },
  'interior-200-floor-table-002-v1': { ivory: [0.839, 0.784, 0.665], frame: [0.361, 0.462, 0.485], wood: [0.631, 0.456, 0.275] },
  'interior-200-floor-table-003-v1': { ivory: [0.839, 0.784, 0.665], frame: [0.361, 0.462, 0.485], wood: [0.631, 0.456, 0.275] },
  'interior-200-side-table-001-v1': { ivory: [0.839, 0.784, 0.665], frame: [0.361, 0.462, 0.485], wood: null },
  'interior-200-side-table-002-v1': { ivory: [0.839, 0.784, 0.665], frame: [0.361, 0.462, 0.485], wood: [0.631, 0.456, 0.275] },
  'interior-200-side-table-003-v1': { ivory: [0.839, 0.784, 0.665], frame: [0.361, 0.462, 0.485], wood: [0.631, 0.456, 0.275] },
};

const M = { ivory: 0, frame: 1, wood: 2, print: 3, metal: 4, ink: 5, rubber: 6 };
const rgba = c => [...c.map(v => v / 255), 1];
// COLOR_0 is already the source model's displayed linear-ish value. Keep the sampled ratios intact in the
// procedural textures so the ivory, blue-grey and oak hues stay on their original parts.
const sourceRgb = c => c.map(v => Math.round(v * 255));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function soft(mat, x, y, z, w, h, d, r = 0.009, fine = false) {
  w = Math.max(w, 0.0008); h = Math.max(h, 0.0008); d = Math.max(d, 0.0008);
  r = clamp(r, 0.00015, Math.min(w, h, d) / 2 - 0.0001);
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: fine ? 2 : 1, res: fine ? 0.36 : 1.1, uv: 0.42 });
}

function screw(x, y, z, face = '+z', radius = 0.008) {
  const axis = face.endsWith('x') ? 'x' : face.endsWith('y') || face === 'up' ? 'y' : 'z';
  const head = cylinder(M.metal, x, y, z, radius, 0.003, { axis, seg: 10, res: 1, bevel: 0.0006 });
  // A shallow slot is kept inside the head's silhouette and never changes the table bounds.
  if (axis === 'z') soft(M.ink, x, y, z + (face === '-z' ? -0.0017 : 0.0017), radius * 1.05, 0.0011, 0.00045, 0.0002);
  else if (axis === 'x') soft(M.ink, x + (face === '-x' ? -0.0017 : 0.0017), y, z, 0.00045, 0.0011, radius * 1.05, 0.0002);
  else soft(M.ink, x, y + 0.0017, z, radius * 1.05, 0.00045, 0.0011, 0.0002);
  return head;
}

function frontFastener(x, y, outerZ, radius = 0.008) {
  screw(x, y, outerZ + 0.0015, '+z', radius);
}

function sideFastener(outerX, y, z, sign, radius = 0.008) {
  screw(outerX + sign * 0.0015, y, z, sign > 0 ? '+x' : '-x', radius);
}

function glide(x, z, width, depth) {
  const h = 0.018;
  soft(M.rubber, x, h / 2, z, width, h, depth, Math.min(0.006, width / 4, depth / 4));
  // A fine blue-grey collar at the foot makes the contact pad read as a fitted part.
  soft(M.frame, x, h + 0.003, z, width * 0.80, 0.006, depth * 0.80, 0.002);
}

function topBox(row, thickness) {
  const y = row.h - thickness / 2;
  soft(M.ivory, 0, y, 0, row.w, thickness, row.d, Math.min(0.024, thickness * 0.36, row.d * 0.045), true);
}

// A beveled, filled oval tabletop. Its side profile is softly eased while its full plan footprint stays exact.
function ovalTop(row, thickness) {
  const rx = row.w / 2, rz = row.d / 2, yTop = row.h, bevel = Math.min(0.011, thickness * 0.28, rx * 0.04, rz * 0.04);
  const profile = [
    [0.93, yTop - thickness], [0.98, yTop - thickness + bevel * 0.45], [1, yTop - thickness + bevel],
    [1, yTop - bevel], [0.98, yTop - bevel * 0.45], [0.93, yTop],
  ];
  const positions = [], normals = [], uvs = [], indices = [], seg = 48;
  for (let j = 0; j < profile.length; j++) {
    const [scale, y] = profile[j], prev = profile[Math.max(0, j - 1)], next = profile[Math.min(profile.length - 1, j + 1)];
    const dr = next[0] - prev[0], dy = next[1] - prev[1], radial = dy, vertical = -dr * Math.min(rx, rz) / Math.max(thickness, 0.001);
    const nlen = Math.hypot(radial, vertical) || 1;
    for (let i = 0; i < seg; i++) {
      const a = i * Math.PI * 2 / seg, ca = Math.cos(a), sa = Math.sin(a);
      const rn = Math.hypot(ca / rx, sa / rz) || 1;
      positions.push(rx * scale * ca, y, rz * scale * sa);
      normals.push((radial * ca / rx) / rn / nlen, vertical / nlen, (radial * sa / rz) / rn / nlen);
      uvs.push(0.5 + scale * ca * 0.5, 0.5 + scale * sa * 0.5);
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * seg + i, b = j * seg + (i + 1) % seg, c = (j + 1) * seg + (i + 1) % seg, d = (j + 1) * seg + i;
    indices.push(a, b, c, a, c, d);
  }
  const bottom = positions.length / 3;
  positions.push(0, yTop - thickness, 0); normals.push(0, -1, 0); uvs.push(0.5, 0.5);
  const top = positions.length / 3;
  positions.push(0, yTop, 0); normals.push(0, 1, 0); uvs.push(0.5, 0.5);
  const bottomRing = 0, topRing = (profile.length - 1) * seg;
  for (let i = 0; i < seg; i++) {
    const n = (i + 1) % seg;
    indices.push(bottom, bottomRing + n, bottomRing + i);
    indices.push(top, topRing + i, topRing + n);
  }
  const box = { min: [-rx, yTop - thickness, -rz], max: [rx, yTop, rz] };
  allParts().push({ material: M.ivory, positions, normals, uvs, indices, box });
}

function makerMark(row, x, z) {
  // Flat print sits exactly on the ivory top; its bounds therefore remain the catalog bounds.
  const w = Math.min(0.19, row.w * 0.23), h = Math.min(0.073, row.d * 0.18);
  decal(M.print, x, row.h, z, w, h, 'up');
}

function basic(row) {
  const side = row.short.startsWith('interior-200-side-'), topT = side ? 0.042 : 0.045, legW = side ? 0.034 : 0.039;
  topBox(row, topT);
  const xOff = row.w / 2 - Math.max(0.055, legW * 1.65), zOff = row.d / 2 - Math.max(0.055, legW * 1.65);
  const bottom = 0.018, legTop = row.h - topT;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * xOff, z = sz * zOff;
    soft(M.frame, x, (bottom + legTop) / 2, z, legW, legTop - bottom, legW, 0.008, true);
    glide(x, z, legW * 1.2, legW * 1.2);
    // Two small mounting shoes and their front-facing slotted screws at each leg-to-top joint.
    soft(M.metal, x, legTop - 0.012, z, legW * 1.55, 0.008, legW * 1.55, 0.002);
    frontFastener(x, legTop - 0.012, z + legW / 2, 0.0065);
    frontFastener(x, Math.max(0.065, legTop * 0.42), z + legW / 2, 0.006);
  }
  makerMark(row, -row.w * 0.24, row.d * 0.18);
}

function tiered(row) {
  const side = row.short.startsWith('interior-200-side-'), topT = side ? 0.042 : 0.045;
  topBox(row, topT);
  const panelT = side ? 0.032 : 0.038, panelX = row.w / 2 - panelT * 0.7, legTop = row.h - topT;
  const panelDepth = row.d - (side ? 0.085 : 0.105), panelHeight = legTop - 0.018;
  for (const sx of [-1, 1]) {
    const x = sx * panelX;
    soft(M.frame, x, 0.018 + panelHeight / 2, 0, panelT, panelHeight, panelDepth, 0.012, true);
    for (const sz of [-1, 1]) glide(x, sz * (panelDepth / 2 - 0.035), panelT * 1.18, 0.052);
    // Reinforced corner shoes, plainly visible at the +z ends of the side panels.
    for (const y of [0.075, legTop - 0.055]) {
      soft(M.metal, x, y, row.d / 2 - 0.068, panelT + 0.009, 0.031, 0.008, 0.003);
      sideFastener(x + sx * (panelT / 2), y, row.d / 2 - 0.068, sx, 0.0055);
    }
  }
  // A blue-grey cross rail beneath the top and the original warm oak storage board below it.
  const railY = legTop - 0.028, railD = 0.025;
  for (const sz of [-1, 1]) soft(M.frame, 0, railY, sz * (row.d / 2 - 0.052), row.w - 0.12, 0.022, railD, 0.006);
  const shelfY = Math.max(0.087, row.h * (side ? 0.34 : 0.31));
  const shelfD = Math.min(row.d * 0.58, row.d - 0.14);
  soft(M.wood, 0, shelfY, -0.012, row.w - (side ? 0.105 : 0.14), 0.025, shelfD, 0.009, true);
  // Fine underside cleats carry the shelf and make the modular joinery legible from either side.
  for (const sz of [-1, 1]) soft(M.frame, 0, shelfY - 0.024, sz * (shelfD * 0.39), row.w - 0.16, 0.012, 0.022, 0.004);
  for (const sx of [-1, 1]) {
    frontFastener(sx * (row.w / 2 - panelT * 0.7), railY, row.d / 2 - 0.052 + railD / 2, 0.006);
    frontFastener(sx * (row.w / 2 - panelT * 0.7), shelfY, row.d / 2 - shelfD * 0.40, 0.0055);
  }
  makerMark(row, -row.w * 0.24, row.d * 0.16);
}

function reinforced(row) {
  const side = row.short.startsWith('interior-200-side-'), topT = side ? 0.043 : 0.046;
  ovalTop(row, topT);
  const post = side ? 0.032 : 0.038, xOff = row.w / 2 - Math.max(0.052, post * 1.55), zOff = row.d / 2 - Math.max(0.048, post * 1.55);
  const legTop = row.h - topT;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * xOff, z = sz * zOff;
    soft(M.frame, x, legTop / 2, z, post, legTop, post, 0.007, true);
    glide(x, z, post * 1.22, post * 1.22);
    frontFastener(x, legTop - 0.026, z + post / 2, 0.006);
    frontFastener(x, 0.085, z + post / 2, 0.0055);
  }
  // Paired lengthwise rails reproduce the original perimeter frame around its oval top.
  const rz = row.d / 2 - 0.050, railY = Math.max(0.07, legTop - 0.035);
  for (const sz of [-1, 1]) {
    soft(M.frame, 0, railY, sz * rz, row.w - 0.095, 0.023, 0.026, 0.006);
    for (const sx of [-1, 1]) frontFastener(sx * xOff, railY, sz * (rz + 0.013), 0.0055);
  }
  // The warm oak lower stretcher stays centered between the blue-grey support rails.
  const shelfY = Math.max(0.075, row.h * (side ? 0.24 : 0.22));
  const shelfW = row.w * (side ? 0.69 : 0.70), shelfD = row.d * (side ? 0.49 : 0.43);
  soft(M.wood, 0, shelfY, 0, shelfW, 0.024, shelfD, 0.008, true);
  for (const sx of [-1, 1]) soft(M.frame, sx * shelfW * 0.40, shelfY - 0.022, 0, 0.022, 0.012, shelfD * 0.82, 0.004);
  makerMark(row, -row.w * 0.15, row.d * 0.08);
}

export default async function make(row) {
  const source = SOURCE[row.short];
  if (!source) throw new Error(`Unknown prp127 table: ${row.short}`);
  if (row.short.endsWith('-001-v1')) basic(row);
  else if (row.short.endsWith('-003-v1')) tiered(row);
  else if (row.short.endsWith('-002-v1')) reinforced(row);
  else throw new Error(`Unknown prp127 table variant: ${row.short}`);

  const ivory = sourceRgb(source.ivory), frame = sourceRgb(source.frame);
  const wood = source.wood ? sourceRgb(source.wood) : WOODS.oak.base;
  return {
    materials: [
      { name: 'Original warm ivory enamel', texture: 0 },
      { name: 'Original blue-grey painted frame', texture: 1 },
      { name: 'Original warm oak board', texture: 2 },
      { name: 'Korean maker mark', texture: 3 },
      { name: 'Small brushed steel fasteners', color: rgba(P.steel) },
      { name: 'Fastener slots', color: rgba(P.navy) },
      { name: 'Soft floor glides', color: rgba(P.charcoal) },
    ],
    textures: [
      await paintTexture(ivory, { seed: 1271, size: 128, chips: 1.01, under: ivory }),
      await paintTexture(frame, { seed: 1272, size: 128, chips: 1.01, under: frame }),
      await woodTexture({ ...WOODS.oak, base: wood }, { seed: 1273, size: 128, marks: true }),
      await labelTexture([
        { text: '온결 가구', size: 39, color: '#42586a' },
        { text: '편안한 한 뼘', size: 22, color: '#796347' },
      ], { width: 300, height: 112, out: [256, 96], paper: '#fffaf0', border: '#c9b791', radius: 12 }),
    ],
  };
}

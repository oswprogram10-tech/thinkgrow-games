// Art-room furniture: keep the familiar table/cabinet silhouettes and add tidy studio details.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, woodTexture, drawing } from '../../style.mjs';
import { ORIGINAL_COLORS, woodTint } from './_bundle-prp062-materials.mjs';

const M = { wood: 0, paint: 1, cream: 2, metal: 3, dark: 4, ceramic: 5, pottery: 5, tools: 1, print: 6, rubber: 7 };
const rgba = (c) => [...c.map((v) => v / 255), 1];
const MATTE = { seg: 1, res: 1.1, uv: 0.8 };
const SMALL = { seg: 1, res: 1.2, uv: 0.3 };
const TABLE_LOOKS = {
  'interior-200-pottery-table-003-v1': { paint: P.sky, wood: 'oak', shelf: P.cream, pottery: P.clay, tools: P.teal },
  'interior-200-pottery-table-002-v1': { paint: P.teal, wood: 'oak', shelf: P.sand, pottery: P.blush, tools: P.navy },
};
const CABINET_LOOKS = {
  'interior-200-flatfile-cabinet-001-v1': { paint: P.sky, wood: 'oak', drawers: 6, label: 'A2' },
  'interior-200-flatfile-cabinet-003-v1': { paint: P.blush, wood: 'oak', drawers: 7, label: 'A3' },
  'interior-200-flatfile-cabinet-002-v1': { paint: P.sage, wood: 'oak', drawers: 6, label: 'A1' },
};

function b(mat, x, y, z, w, h, d, r = 0.01, opts = MATTE) {
  return roundedBox(mat, x, y, z, w, h, d, r, opts);
}
function c(mat, x, y, z, radius, length, axis = 'y', seg = 10) {
  return cylinder(mat, x, y, z, radius, length, { axis, seg, res: 0.12 });
}
function slab(mat, x, y, z, w, h, d, uv = 0.5) {
  return box(mat, x, y, z, w, h, d, { uv, res: 0 });
}
function rod(mat, a, end, radius = 0.009) {
  const v = end.map((n, i) => n - a[i]), length = Math.hypot(...v);
  const part = c(mat, 0, 0, 0, radius, length, 'y', 8);
  return transform(part, {
    rotX: Math.asin(v[2] / length) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI,
    move: a.map((n, i) => (n + end[i]) / 2),
  });
}

const CELLS = { studio: [0, 0, 256, 128], clay: [256, 0, 256, 128], paper: [0, 128, 256, 128], paper2: [256, 128, 256, 128] };
async function labelAtlas() {
  const panel = (x, y, title, sub, accent, icon) =>
    `<g transform="translate(${x},${y})"><rect x="4" y="4" width="248" height="120" rx="16" fill="#fff9e9" stroke="${accent}" stroke-width="7"/><rect x="17" y="18" width="15" height="88" rx="7" fill="${accent}"/><circle cx="68" cy="62" r="27" fill="${accent}" opacity=".19"/><path d="${icon}" transform="translate(40 34)" fill="none" stroke="${accent}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><text x="169" y="57" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="28" font-weight="bold" fill="#4c5a60">${title}</text><text x="169" y="91" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="17" fill="#766a5c">${sub}</text></g>`;
  const panels = [
    panel(0, 0, '도예 작업', '흙을 빚어요', '#538c91', 'M49 53 Q61 42 73 53 L70 79 Q61 88 52 79 Z M48 49 Q61 39 74 49'),
    panel(256, 0, '말랑 점토', '손으로 조물조물', '#c47761', 'M49 68 Q61 48 74 65 Q67 80 54 78 Z M53 54 Q49 48 55 44 M65 52 Q68 44 73 47'),
    panel(0, 128, '도화지', '평면 서랍 · A2', '#648ca0', 'M51 43 L72 43 L72 82 L51 82 Z M57 51 L67 51 M57 59 L67 59'),
    panel(256, 128, '미술 자료', '종이 · 도구', '#8c9f69', 'M49 47 L74 47 L74 78 L49 78 Z M55 42 L80 42 L80 73'),
  ].join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="#f4ead2"/>${panels}</svg>`, 512, 256);
}
function stamp(key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, sw, sh] = CELLS[key];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + 0.8 + n * (sh - 1.6) : u + 0.8 + n * (sw - 1.6)) / 512);
  return p;
}
function screw(x, y, z, facing = '+z', size = 0.018) {
  const frame = facing === 'up' ? { r: [1, 0, 0], u: [0, 0, -1], n: [0, 1, 0] }
    : facing === '+z' ? { r: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] }
      : facing === '-z' ? { r: [-1, 0, 0], u: [0, 1, 0], n: [0, 0, -1] }
        : facing === '+x' ? { r: [0, 0, -1], u: [0, 1, 0], n: [1, 0, 0] }
          : { r: [0, 0, 1], u: [0, 1, 0], n: [-1, 0, 0] };
  const radius = size * 0.46, points = [[x + frame.n[0] * 0.0005, y + frame.n[1] * 0.0005, z + frame.n[2] * 0.0005]];
  const normals = [...frame.n], uvs = [0.5, 0.5], indices = [];
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a);
    points.push([0, 1, 2].map((k) => [x, y, z][k] + frame.n[k] * 0.0005 + radius * (frame.r[k] * ca + frame.u[k] * sa)));
    normals.push(...frame.n); uvs.push(0.5 + ca * 0.48, 0.5 + sa * 0.48);
    indices.push(0, i + 1, (i + 1) % 8 + 1);
  }
  const positions = points.flat(), min = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k]))), max = [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k])));
  allParts().push({ material: M.metal, positions, normals, uvs, indices, box: { min, max } });
}

function potteryTools(row, look, surface) {
  const W = row.w, D = row.d;
  // A low glaze dish, a clay sample puck and two wooden shaping ribs, kept on the rear work area.
  c(M.ceramic, -W * 0.27, surface + 0.009, -D * 0.20, 0.080, 0.018, 'y', 14);
  c(M.cream, -W * 0.27, surface + 0.0185, -D * 0.20, 0.057, 0.004, 'y', 14);
  c(M.dark, -W * 0.27, surface + 0.021, -D * 0.20, 0.039, 0.002, 'y', 12);
  c(M.pottery, W * 0.27, surface + 0.011, -D * 0.20, 0.052, 0.022, 'y', 12);
  c(M.cream, W * 0.27, surface + 0.023, -D * 0.20, 0.033, 0.003, 'y', 12);
  c(M.ceramic, W * 0.27, surface + 0.026, -D * 0.20, 0.021, 0.002, 'y', 12);
  // Flat sculpting tools with rounded grips and differently coloured ends.
  rod(M.wood, [-0.14, surface + 0.007, 0.03], [0.14, surface + 0.007, 0.03], 0.008);
  rod(M.tools, [-0.12, surface + 0.010, 0.075], [0.12, surface + 0.010, 0.075], 0.006);
  c(M.pottery, -0.15, surface + 0.009, 0.03, 0.014, 0.018, 'x', 8);
  c(M.pottery, 0.15, surface + 0.009, 0.03, 0.014, 0.018, 'x', 8);
  b(M.cream, W * 0.39, surface + 0.008, -D * 0.18, 0.085, 0.014, 0.055, 0.009, SMALL); // sponge
  stamp('studio', -W * 0.39, surface + 0.001, D * 0.30, 0.19, 0.095, 'up');
}

function potteryTable(row, look, modular) {
  const { w: W, d: D, h: H } = row;
  const topT = 0.045, surface = H - 0.027, topCy = surface - topT / 2;
  b(M.wood, 0, topCy, 0, W, topT, D, 0.020, { seg: 2, res: 1.1, uv: 1.3 });
  // A warm, rounded edge band frames the working surface and catches light at the front.
  b(modular ? M.wood : M.cream, 0, surface - 0.006, D / 2 - 0.012, W - 0.045, 0.008, 0.012, 0.003, SMALL);
  const shelfY = modular ? 0.19 : 0.17;
  if (modular) {
    // The original broad cheek panels and lower open shelf.
    for (const sx of [-1, 1]) {
      b(M.paint, sx * (W / 2 - 0.052), (surface - 0.06) / 2, 0, 0.076, surface - 0.06, D - 0.12, 0.016, { seg: 2, res: 1.1, uv: 0.9 });
      for (const z of [-D * 0.34, D * 0.34]) screw(sx * (W / 2 - 0.012), surface - 0.085, z, sx > 0 ? '+x' : '-x', 0.018);
    }
    b(M.cream, 0, shelfY, 0, W - 0.16, 0.035, D - 0.18, 0.014, { seg: 1, res: 1.1, uv: 0.8 });
    b(M.cream, 0, shelfY + 0.022, D / 2 - 0.10, W - 0.19, 0.028, 0.026, 0.008, SMALL);
    b(M.cream, 0, 0.033, 0, W - 0.12, 0.045, D - 0.12, 0.012, SMALL); // quiet floor glides
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b(M.rubber, sx * (W / 2 - 0.08), 0.012, sz * (D / 2 - 0.08), 0.075, 0.024, 0.075, 0.01, SMALL);
  } else {
    // Reinforced square-tube frame with divided lower shelf, as on the original braced table.
    const x = W / 2 - 0.075, z = D / 2 - 0.070, tube = 0.034, legTop = surface - 0.034;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b(M.paint, sx * x, (legTop + 0.032) / 2, sz * z, tube, legTop - 0.032, tube, 0.010, SMALL);
      b(M.rubber, sx * x, 0.015, sz * z, 0.050, 0.030, 0.050, 0.010, SMALL);
      b(M.cream, sx * x, 0.039, sz * z, 0.040, 0.008, 0.040, 0.004, SMALL);
    }
    for (const sz of [-1, 1]) b(M.paint, 0, legTop - 0.028, sz * z, 2 * x - tube, 0.026, 0.024, 0.008, SMALL);
    for (const sx of [-1, 1]) {
      b(M.paint, sx * x, legTop - 0.028, 0, 0.024, 0.026, 2 * z - tube, 0.008, SMALL);
      b(M.paint, sx * x, 0.14, 0, 0.022, 0.025, 2 * z - tube, 0.007, SMALL);
      b(M.cream, sx * x, 0.155, 0, 0.025, 0.006, 2 * z - tube, 0.003, SMALL);
    }
    b(M.paint, 0, 0.14, -0.025, 2 * x - tube, 0.025, 0.022, 0.007, SMALL);
    b(M.wood, 0, shelfY, 0, W - 0.19, 0.032, D - 0.18, 0.012, { seg: 1, res: 1.1, uv: 0.8 });
    b(M.cream, 0, shelfY + 0.017, 0, 0.018, 0.012, D - 0.20, 0.004, SMALL); // centre split/reinforcement
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) screw(sx * x, legTop - 0.026, sz * (z + 0.013), '+z', 0.014);
  }
  // Fasteners, a small maker's plaque, and neatly arranged clay tools.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) screw(sx * (W / 2 - 0.07), surface - 0.001, sz * (D / 2 - 0.07), 'up', 0.016);
  stamp('clay', 0, surface - 0.0005, D / 2 - 0.028, 0.18, 0.072, '+z');
  potteryTools(row, look, surface);
}

function flatfile(row, look) {
  const { w: W, d: D, h: H } = row, count = look.drawers;
  const topT = 0.038, topBottom = H - topT, bodyBottom = 0.055;
  // Birch/oak carcass, solid corner cheeks, a recessed kick base and a continuous capped top.
  b(M.wood, 0, bodyBottom + 0.020, 0, W - 0.018, 0.040, D - 0.020, 0.010, { seg: 1, res: 1.1, uv: 0.8 });
  b(M.wood, 0, (bodyBottom + topBottom) / 2, -D / 2 + 0.028, W - 0.045, topBottom - bodyBottom, 0.045, 0.010, { seg: 1, res: 1.1, uv: 0.8 });
  for (const sx of [-1, 1]) b(M.wood, sx * (W / 2 - 0.022), (bodyBottom + topBottom) / 2, 0, 0.044, topBottom - bodyBottom, D - 0.035, 0.010, { seg: 1, res: 1.1, uv: 0.8 });
  b(M.cream, 0, H - topT / 2, 0, W, topT, D, 0.018, { seg: 2, res: 1.1, uv: 1.1 });
  // Thin oak edge band frames the pale drawing surface without changing the closed top silhouette.
  slab(M.wood, 0, H - topT / 2, D / 2 - 0.006, W - 0.024, topT, 0.012, 0.8);
  slab(M.wood, 0, H - topT / 2, -D / 2 + 0.006, W - 0.024, topT, 0.012, 0.8);
  slab(M.wood, W / 2 - 0.006, H - topT / 2, 0, 0.012, topT, D - 0.024, 0.8);
  slab(M.wood, -W / 2 + 0.006, H - topT / 2, 0, 0.012, topT, D - 0.024, 0.8);
  b(M.wood, 0, 0.045, 0, W - 0.09, 0.09, D - 0.09, 0.015, SMALL);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b(M.rubber, sx * (W / 2 - 0.09), 0.012, sz * (D / 2 - 0.09), 0.065, 0.024, 0.065, 0.008, SMALL);

  const drawerZone = topBottom - bodyBottom - 0.045, gap = count === 7 ? 0.009 : 0.011;
  const drawerH = (drawerZone - gap * (count - 1)) / count;
  for (let i = 0; i < count; i++) {
    const y0 = bodyBottom + 0.020 + i * (drawerH + gap), cy = y0 + drawerH / 2;
    const frontW = W - 0.092, faceT = 0.031, faceZ = D / 2 - faceT / 2 - 0.002;
    // Individual shallow paper drawers, each with a soft contrasting reveal and painted face.
    b(M.wood, 0, cy, -0.005, W - 0.095, drawerH - 0.008, D - 0.090, 0.009, { seg: 1, res: 1.1, uv: 0.8 });
    slab(M.cream, 0, cy, D / 2 - 0.016, frontW + 0.014, drawerH + 0.002, 0.012, 0.5);
    slab(M.paint, 0, cy, faceZ, frontW, drawerH - 0.006, faceT, 0.45);
    // A centered low-profile bail pull, twin ferrules, two corner screws, and a paper-size label.
    const pullY = cy - 0.006, pullZ = D / 2 - 0.011;
    for (const sx of [-1, 1]) {
      c(M.metal, sx * 0.055, pullY, pullZ, 0.009, 0.014, 'z', 8);
      screw(sx * (frontW / 2 - 0.035), cy, D / 2 - 0.004, '+z', 0.014);
    }
    c(M.metal, 0, pullY - 0.012, D / 2 - 0.009, 0.0085, 0.12, 'x', 10);
    b(M.cream, 0, pullY - 0.031, D / 2 - 0.010, 0.105, 0.006, 0.009, 0.003, SMALL);
    b(M.metal, frontW * 0.31, cy + drawerH * 0.18, D / 2 - 0.008, Math.min(0.112, frontW * 0.22), Math.min(0.050, drawerH * 0.40), 0.009, 0.004, SMALL);
    stamp('paper', frontW * 0.31, cy + drawerH * 0.18, D / 2 - 0.0012, Math.min(0.101, frontW * 0.20), Math.min(0.043, drawerH * 0.34), '+z');
    // Side reveals expose the stacked flat-file modules when seen from the original's oblique rear view.
    const railY = y0 + drawerH + gap / 2;
    for (const sx of [-1, 1]) slab(M.cream, sx * (W / 2 - 0.0012), railY, -0.005, 0.0024, 0.011, D - 0.10, 0.5);
    // Pale drawer reveals carry around the back, matching the original's visible horizontal module bands.
    if (i < count - 1) slab(M.cream, 0, railY, -D / 2 + 0.004, W - 0.12, 0.009, 0.003, 0.5);
  }
  // A discreet maker's number and eased corners complete the closed top and lower edge.
  slab(M.cream, 0, bodyBottom + 0.035, D / 2 - 0.006, W - 0.06, 0.012, 0.010, 0.5);
  for (const sx of [-1, 1]) screw(sx * (W / 2 - 0.055), H - 0.014, D / 2 - 0.010, '+z', 0.014);
}

export default async function make(row) {
  const tableLook = TABLE_LOOKS[row.short], cabinetLook = CABINET_LOOKS[row.short];
  if (tableLook) potteryTable(row, tableLook, row.short.endsWith('003-v1'));
  else if (cabinetLook) flatfile(row, cabinetLook);
  else throw new Error(`Unknown prp062 art-room furniture: ${row.short}`);
  const paint = tableLook?.paint ?? cabinetLook.paint;
  const wood = tableLook?.wood ?? cabinetLook.wood;
  // The reinforced table was accepted in review. Preserve its exact materials,
  // textures and geometry; apply sampled original colours to the other four.
  const source = row.short === 'interior-200-pottery-table-002-v1' ? null : ORIGINAL_COLORS[row.short];
  const woodImage = await woodTexture(wood, { size: 256, seed: 62, marks: true });
  return {
    materials: [
      { name: 'Clear birch and oak wood', texture: 0, ...(source ? { color: await woodTint(source.wood, woodImage) } : {}) },
      { name: 'Soft colour enamel', color: source?.paint ?? rgba(paint) },
      { name: 'Warm ivory edging', color: source?.ivory ?? rgba(P.ivory) },
      { name: 'Brushed satin metal', color: source?.handle ?? rgba(P.steel) },
      { name: 'Deep glaze and seams', color: rgba(P.navy) },
      { name: 'Handmade ceramic and clay', color: rgba(tableLook?.pottery ?? P.clay) },
      { name: 'Printed Korean studio labels', texture: 1 },
      { name: 'Soft rubber feet', color: [0.31, 0.34, 0.34, 1] },
    ],
    textures: [woodImage, await labelAtlas()],
  };
}

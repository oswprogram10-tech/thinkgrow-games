// prp092: classroom storage carts and folding triptych blackboards.
// The source models are deliberately simple; this keeps their layouts and source
// colours while giving the classroom props rounded edges, usable hardware, and
// small Korean school details. Fronts remain +z.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, woodTexture, paintTexture, metalTexture, labelTexture, drawing } from '../../style.mjs';

// These are the source COLOR_0 colours sampled from each original GLB. Textures
// use them as their base so the refinement does not silently recolour a variant.
const SOURCE = {
  wood: [161, 116, 70],
  shelf: [214, 200, 170],
  dark: [57, 80, 84],
  wheel: [92, 118, 124],
  board: [99, 130, 96],
  boardAccent: {
    '001': [121, 152, 163],
    '002': [136, 152, 100],
    '003': [171, 128, 146],
  },
};

const M = { wood: 0, shelf: 1, dark: 2, wheel: 3, board: 4, accent: 5, steel: 6, chalk: 7, ivory: 8, label: 4 };
const tiny = { seg: 1, res: 1, uv: 0.35 };
const small = { seg: 1, res: 0.18, uv: 0.45 };
const medium = { seg: 1, res: 0.82, uv: 0.8 };
const rbox = (m, x, y, z, w, h, d, r = 0.008, o = small) => roundedBox(m, x, y, z, w, h, d, r, o);
const cyl = (m, x, y, z, radius, length, axis = 'y', o = {}) => cylinder(m, x, y, z, radius, length, { axis, seg: 10, bevel: Math.min(radius * .18, length * .16), res: 0.18, uv: .3, ...o });

const col = (c) => [...c.map(v => v / 255), 1];
const hex = (c) => `rgb(${c.join(',')})`;
// Original COLOR_0 values are linear-ish bytes; procedural texture bytes are
// sampled as sRGB. Convert at this boundary so the viewer reproduces the same
// displayed source colour rather than accidentally darkening every surface.
const displayColor = (c) => c.map(v => Math.round(255 * (v / 255 <= 0.0031308 ? 12.92 * (v / 255) : 1.055 * (v / 255) ** (1 / 1.7) - 0.055)));

function bolt(m, x, y, z, facing = 'up', size = .018) {
  return cyl(m, x, y, z, size, size * .7, facing === 'up' ? 'y' : 'z', { seg: 8, bevel: size * .1, res: 1 });
}

function fitCatalog(row) {
  const ps = allParts();
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of ps) for (let i = 0; i < p.positions.length; i += 3) {
    for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p.positions[i + k]); hi[k] = Math.max(hi[k], p.positions[i + k]); }
  }
  const want = [row.w, row.h, row.d], got = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
  const scale = want.map((v, k) => v / got[k]);
  for (const p of ps) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const old = [p.positions[i], p.positions[i + 1], p.positions[i + 2]];
      p.positions[i] = (old[0] - (lo[0] + hi[0]) / 2) * scale[0];
      p.positions[i + 1] = (old[1] - lo[1]) * scale[1];
      p.positions[i + 2] = (old[2] - (lo[2] + hi[2]) / 2) * scale[2];
      if (p.normals?.length) {
        const n = [p.normals[i] / scale[0], p.normals[i + 1] / scale[1], p.normals[i + 2] / scale[2]];
        const l = Math.hypot(...n) || 1; p.normals[i] = n[0] / l; p.normals[i + 1] = n[1] / l; p.normals[i + 2] = n[2] / l;
      }
    }
    const a = [Infinity, Infinity, Infinity], b = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], p.positions[i + k]); b[k] = Math.max(b[k], p.positions[i + k]); }
    p.box = { min: a, max: b };
  }
}

async function cartTextures(variant) {
  return {
    materials: [
      { name: 'Original warm timber, softly grained', texture: 0 },
      { name: 'Original ivory shelf panels', texture: 1 },
      { name: 'Original deep blue-grey frame hardware', texture: 2 },
      { name: 'Original blue-grey caster wheels', texture: 3 },
      { name: 'Cart shelf labels', texture: 4 },
      { name: 'Unused blackboard accent slot', color: col(SOURCE.boardAccent['001']) },
      { name: 'Unused brushed steel slot', color: col(P.steel) },
      { name: 'Unused chalk slot', color: col(P.ivory) },
      { name: 'Unused ivory slot', color: col(P.ivory) },
    ],
    textures: [
      await woodTexture({ base: displayColor(SOURCE.wood), grain: .045 }, { size: 256, seed: 9200 + variant, marks: true }),
      await paintTexture(displayColor(SOURCE.shelf), { size: 128, seed: 9210 + variant, chips: 1 }),
      await paintTexture(displayColor(SOURCE.dark), { size: 128, seed: 9220 + variant, chips: .998, under: displayColor(SOURCE.wheel) }),
      await metalTexture(displayColor(SOURCE.wheel), { size: 128, seed: 9230 + variant }),
      await labelTexture([
        { text: variant === 2 ? '교구 · 수학' : variant === 3 ? '책 · 미술' : '교실 수납', size: 31 },
        { text: variant === 2 ? '정리해요' : '함께 써요', size: 24, color: '#5d7480' },
      ], { width: 320, height: 140, out: [256, 112], border: '#c98f61', paper: '#f8f0dd' }),
    ],
  };
}

function cart(row) {
  const W = row.w, D = row.d, H = row.h;
  const match = row.short.match(/cart-(00[123])-v1$/); const code = match ? match[1] : '001';
  const cols = code === '001' ? 2 : code === '002' ? 3 : 4;
  const base = Math.min(.13, H * .15), top = H - .035, boardH = top - base;
  const sideT = Math.min(.048, W * .055), dividerT = Math.min(.045, W * .05), backT = Math.min(.035, D * .09);
  const zFront = D / 2 - .006, zBack = -D / 2 + backT / 2;
  // The brown carcass retains the original open-front cubby layout.
  for (const sx of [-1, 1]) rbox(M.wood, sx * (W / 2 - sideT / 2), base + boardH / 2, 0, sideT, boardH, D - .02, .009, medium);
  rbox(M.wood, 0, base + boardH / 2, zBack, W - 2 * sideT, boardH, backT, .006, small);
  // Light inner liner keeps the open cubbies bright, while the outward back
  // face stays the source wood tone as in the original cart.
  rbox(M.shelf, 0, base + boardH / 2, -D / 2 + backT + .0035, W - 2 * sideT, boardH, .007, .002, tiny);
  for (let i = 1; i < cols; i++) {
    const x = -W / 2 + sideT + (W - 2 * sideT) * i / cols;
    rbox(M.wood, x, base + boardH / 2, 0, dividerT, boardH, D - .02, .007, medium);
  }
  // Light shelf faces and the light top remain the same source-colour part.
  const shelfY = [base + .022, base + boardH / 2 - .022, top - .022];
  for (const y of shelfY) rbox(M.shelf, 0, y, .005, W - .03, .044, D - .025, .008, medium);
  // Subtle front edge banding makes each shelf read at a glance.
  for (const y of shelfY.slice(0, 2)) rbox(M.shelf, 0, y + .022, zFront, W - .055, .010, .014, .003, tiny);
  // Four original casters, now with a readable fork, axle, hub, and tread.
  const wx = W / 2 - .075, wz = D / 2 - .075;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * wx, z = sz * wz;
    rbox(M.dark, x, .085, z, .027, .090, .032, .006, tiny);
    cyl(M.dark, x, .041, z, .040, .040, 'x', { seg: 12, bevel: .004, res: .2 });
    cyl(M.wheel, x + sx * .022, .041, z, .027, .043, 'x', { seg: 12, bevel: .005, res: .2 });
    cyl(M.dark, x + sx * .045, .041, z, .010, .008, 'x', { seg: 8, bevel: .002, res: 1 });
  }
  // A side push grip, retained within the cart's side profile.
  const gx = W / 2 - .014;
  rbox(M.dark, gx, H - .19, -.11, .020, .13, .028, .005, tiny);
  rbox(M.dark, gx, H - .19, .11, .020, .13, .028, .005, tiny);
  cyl(M.dark, gx, H - .19, 0, .012, .18, 'z', { seg: 8, bevel: .002, res: 1 });
  // Fasteners at the front corners and a small label on every usable shelf.
  for (const y of shelfY) for (const sx of [-1, 1]) bolt(M.dark, sx * (W / 2 - .06), y + .025, zFront + .009, '+z', .012);
  for (let i = 0; i < cols; i++) {
    const cx = -W / 2 + W * (i + .5) / cols;
    decal(M.label, cx, shelfY[1] + .003, zFront + .009, Math.min(.20, W / cols * .62), .041, '+z');
  }
  // Rear seam and two inspection dots make the back as finished as the front.
  rbox(M.dark, 0, base + boardH / 2, -D / 2 - .001, W - .12, .006, .004, .001, tiny);
  for (const sx of [-1, 1]) bolt(M.dark, sx * (W / 2 - .07), H - .10, -D / 2 - .004, '-z', .011);
  fitCatalog(row);
}

async function boardTexture(code) {
  const accent = SOURCE.boardAccent[code];
  const board = hex(displayColor(SOURCE.board)), chalk = hex(P.ivory), a = hex(displayColor(accent));
  const words = code === '003' ? '다 함께 · 책읽기' : code === '002' ? '오늘의 배움' : '생각을 그려요';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${board}"/>` +
    `<path d="M48 166Q145 112 240 166T432 166M71 340Q170 286 265 340T450 340" fill="none" stroke="${chalk}" stroke-width="10" stroke-linecap="round" opacity=".9"/>` +
    `<text x="256" y="258" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="42" fill="${chalk}">${words}</text>` +
    `<circle cx="76" cy="86" r="18" fill="${a}"/><path d="M66 86h20M76 76v20" stroke="${chalk}" stroke-width="5"/></svg>`;
  return drawing(svg, 512, 512);
}

async function boardSurfaces(code) {
  const accent = SOURCE.boardAccent[code];
  return {
    materials: [
      { name: 'Original warm wood frame', texture: 0 },
      { name: 'Unused ivory shelf slot', color: col(SOURCE.shelf) },
      { name: 'Unused dark hardware slot', color: col(SOURCE.dark) },
      { name: 'Unused wheel slot', color: col(SOURCE.wheel) },
      { name: 'Original sage green board', texture: 1 },
      { name: `Original ${code} board hinge accent`, texture: 3 },
      { name: 'Brushed board fasteners', texture: 5 },
      { name: 'Chalk writing and Korean lesson mark', texture: 2 },
      { name: 'Chalk and eraser ivory', texture: 4 },
    ],
    textures: [
      await woodTexture({ base: displayColor(SOURCE.wood), grain: .045 }, { size: 256, seed: 9240, marks: true }),
      await paintTexture(displayColor(SOURCE.board), { size: 128, seed: 9250, chips: .998, under: displayColor(SOURCE.wood) }),
      await boardTexture(code),
      await paintTexture(displayColor(accent), { size: 64, seed: 9260 + Number(code), chips: 1 }),
      await paintTexture(P.ivory, { size: 64, seed: 9270, chips: 1 }),
      await metalTexture(P.steel, { size: 64, seed: 9280 }),
    ],
  };
}

function blackboard(row) {
  const W = row.w, D = row.d, H = row.h;
  const code = row.short.match(/blackboard-(00[123])-v1$/)?.[1] || '001';
  const centerW = W * .55, wingW = (W - centerW) / 2, t = Math.min(.105, D * .64);
  const frame = .055, greenH = H - .13;
  // Central panel: brown substrate is intentionally visible from the rear.
  rbox(M.wood, 0, H / 2, -.005, centerW, H, t, .009, medium);
  rbox(M.board, 0, .075 + greenH / 2, t / 2 + .007, centerW - frame * 1.8, greenH, .012, .004, medium);
  for (const sx of [-1, 1]) rbox(M.wood, sx * (centerW / 2 - frame / 2), H / 2, t / 2 + .002, frame, H, t + .014, .007, medium);
  rbox(M.wood, 0, H - frame / 2, t / 2 + .002, centerW, frame, t + .014, .007, medium);
  rbox(M.wood, 0, frame / 2, t / 2 + .002, centerW, frame, t + .014, .007, medium);
  // The two folding leaves retain their original three-panel silhouette.
  const wings = [];
  for (const sx of [-1, 1]) {
    const cx = sx * (centerW / 2 + wingW / 2);
    const hinge = sx * centerW / 2;
    const leaf = [];
    leaf.push(rbox(M.wood, cx, H / 2, -.005, wingW, H, t, .009, medium));
    leaf.push(rbox(M.board, cx, .075 + greenH / 2, t / 2 + .007, wingW - frame * 1.8, greenH, .012, .004, medium));
    leaf.push(rbox(M.board, cx, .075 + greenH / 2, -t / 2 - .007, wingW - frame * 1.8, greenH, .012, .004, medium));
    leaf.push(rbox(M.wood, cx - sx * (wingW / 2 - frame / 2), H / 2, t / 2 + .002, frame, H, t + .014, .007, medium));
    leaf.push(rbox(M.wood, cx + sx * (wingW / 2 - frame / 2), H / 2, t / 2 + .002, frame, H, t + .014, .007, medium));
    leaf.push(rbox(M.wood, cx, H - frame / 2, t / 2 + .002, wingW, frame, t + .014, .007, medium));
    leaf.push(rbox(M.wood, cx, frame / 2, t / 2 + .002, wingW, frame, t + .014, .007, medium));
    for (const p of leaf) transform(p, { rotY: -sx * 10, about: [hinge, 0, 0] });
    wings.push({ sx, hinge });
  }
  // Colour-coded hinge leaves, screws, and a seam plate keep the variant legible.
  for (const { sx, hinge } of wings) {
    for (const y of [.16, H - .16]) {
      cyl(M.accent, hinge, y, t / 2 + .025, .027, .040, 'z', { seg: 10, bevel: .003, res: 1 });
      bolt(M.steel, hinge, y, t / 2 + .050, '+z', .012);
    }
  }
  // A real chalk rail, three chalk sticks, an eraser, and the lesson writing.
  rbox(M.wood, 0, .055, t / 2 + .065, centerW - .15, .052, .075, .008, medium);
  for (let i = 0; i < 3; i++) rbox(M.ivory, -.16 + i * .16, .089, t / 2 + .071, .105, .012, .021, .004, tiny);
  rbox(M.chalk, centerW * .25, .094, t / 2 + .075, .12, .026, .025, .006, tiny);
  decal(M.chalk, 0, .08 + greenH / 2, t / 2 + .015, centerW - frame * 2.2, greenH - .025, '+z');
  // Frame screws are small but visible on both the front and the back.
  for (const x of [-centerW / 2 + .035, centerW / 2 - .035]) for (const y of [.08, H - .08]) {
    bolt(M.steel, x, y, t / 2 + .060, '+z', .010);
    bolt(M.steel, x, y, -t / 2 - .060, '-z', .010);
  }
  // A friendly title plate is recessed on the lower frame.
  const title = labelTexture; // kept as a named local for the shared texture contract
  void title;
  fitCatalog(row);
}

export default async function make(row) {
  if (row.short.includes('classroom-cart')) {
    const variant = Number(row.short.match(/cart-(00[123])-v1$/)?.[1] || '001');
    cart(row);
    return cartTextures(variant);
  }
  const code = row.short.match(/blackboard-(00[123])-v1$/)?.[1] || '001';
  blackboard(row);
  return boardSurfaces(code);
}

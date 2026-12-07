// prp092: classroom storage carts and folding triptych blackboards.
// The source models are deliberately simple; this keeps their layouts and source
// colours while giving the classroom props rounded edges, usable hardware, and
// small Korean school details. Fronts remain +z.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { cartTextures, boardSurfaces } from './_bundle-prp092-materials.mjs';

const M = { wood: 0, shelf: 1, dark: 2, wheel: 3, board: 4, accent: 5, steel: 6, chalk: 7, ivory: 8, label: 4 };
const tiny = { seg: 1, res: 1, uv: 0.35 };
const small = { seg: 1, res: 0.18, uv: 0.45 };
const medium = { seg: 1, res: 0.82, uv: 0.8 };
const rbox = (m, x, y, z, w, h, d, r = 0.008, o = small) => roundedBox(m, x, y, z, w, h, d, r, o);
const cyl = (m, x, y, z, radius, length, axis = 'y', o = {}) => cylinder(m, x, y, z, radius, length, { axis, seg: 10, bevel: Math.min(radius * .18, length * .16), res: 0.18, uv: .3, ...o });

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
  // The existing inner liner keeps its geometry, with the original timber
  // colour on the back of the cubbies as well as the outward rear face.
  rbox(M.wood, 0, base + boardH / 2, -D / 2 + backT + .0035, W - 2 * sideT, boardH, .007, .002, tiny);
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
    // The source leaves are sage on every side; the existing rounded edge
    // pieces retain that colour instead of acquiring the central wood frame.
    leaf.push(rbox(M.board, cx, H / 2, -.005, wingW, H, t, .009, medium));
    leaf.push(rbox(M.board, cx, .075 + greenH / 2, t / 2 + .007, wingW - frame * 1.8, greenH, .012, .004, medium));
    leaf.push(rbox(M.board, cx, .075 + greenH / 2, -t / 2 - .007, wingW - frame * 1.8, greenH, .012, .004, medium));
    leaf.push(rbox(M.board, cx - sx * (wingW / 2 - frame / 2), H / 2, t / 2 + .002, frame, H, t + .014, .007, medium));
    leaf.push(rbox(M.board, cx + sx * (wingW / 2 - frame / 2), H / 2, t / 2 + .002, frame, H, t + .014, .007, medium));
    leaf.push(rbox(M.board, cx, H - frame / 2, t / 2 + .002, wingW, frame, t + .014, .007, medium));
    leaf.push(rbox(M.board, cx, frame / 2, t / 2 + .002, wingW, frame, t + .014, .007, medium));
    for (const p of leaf) transform(p, { rotY: -sx * 10, about: [hinge, 0, 0] });
    wings.push({ sx, hinge });
  }
  // Metal hinges stay neutral; the variant colour belongs to the source chalk.
  for (const { sx, hinge } of wings) {
    for (const y of [.16, H - .16]) {
      cyl(M.steel, hinge, y, t / 2 + .025, .027, .040, 'z', { seg: 10, bevel: .003, res: 1 });
      bolt(M.steel, hinge, y, t / 2 + .050, '+z', .012);
    }
  }
  // A real chalk rail, three chalk sticks, an eraser, and the lesson writing.
  rbox(M.wood, 0, .055, t / 2 + .065, centerW - .15, .052, .075, .008, medium);
  for (let i = 0; i < 3; i++) rbox(i < Number(code) ? M.accent : M.ivory, -.16 + i * .16, .089, t / 2 + .071, .105, .012, .021, .004, tiny);
  rbox(M.ivory, centerW * .25, .094, t / 2 + .075, .12, .026, .025, .006, tiny);
  decal(M.chalk, 0, .08 + greenH / 2, t / 2 + .015, centerW - frame * 2.2, greenH - .025, '+z');
  // Frame screws are small but visible on both the front and the back.
  for (const x of [-centerW / 2 + .035, centerW / 2 - .035]) for (const y of [.08, H - .08]) {
    bolt(M.steel, x, y, t / 2 + .060, '+z', .010);
    bolt(M.steel, x, y, -t / 2 - .060, '-z', .010);
  }
  fitCatalog(row);
}

export default async function make(row) {
  if (row.short.includes('classroom-cart')) {
    const variant = Number(row.short.match(/cart-(00[123])-v1$/)?.[1] || '001');
    cart(row);
    return cartTextures(row, variant);
  }
  const code = row.short.match(/blackboard-(00[123])-v1$/)?.[1] || '001';
  blackboard(row);
  return boardSurfaces(row, code);
}

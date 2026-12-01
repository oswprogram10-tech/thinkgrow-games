import { roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { M, RECTS } from './_bundle-prp133-materials.mjs';

export const soft = (m, x, y, z, w, h, d, r = .005, opt = {}) =>
  roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10, uv: .5, ...opt });
export const tiny = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: .5 });
export const round = (m, x, y, z, radius, length, axis = 'y', seg = 10) =>
  cylinder(m, x, y, z, radius, length, { axis, seg, res: 10 });

// The kit repeats cylinder-pole vertices for every segment. Weld only identical
// position/normal/UV tuples, then discard collapsed triangles, retaining hard edges.
export function compact(parts) {
  for (const part of parts) {
    const positions = [], normals = [], uvs = [], remap = [], seen = new Map();
    for (let i = 0; i < part.positions.length / 3; i++) {
      const values = [...part.positions.slice(i * 3, i * 3 + 3), ...part.normals.slice(i * 3, i * 3 + 3), ...part.uvs.slice(i * 2, i * 2 + 2)];
      const key = values.map(v => Math.round(v * 1e7)).join(',');
      if (!seen.has(key)) {
        seen.set(key, positions.length / 3);
        positions.push(...values.slice(0, 3)); normals.push(...values.slice(3, 6)); uvs.push(...values.slice(6));
      }
      remap.push(seen.get(key));
    }
    const indices = [];
    for (let i = 0; i < part.indices.length; i += 3) {
      const [a, b, c] = part.indices.slice(i, i + 3).map(v => remap[v]);
      if (a !== b && b !== c && a !== c) indices.push(a, b, c);
    }
    part.positions = positions; part.normals = normals; part.uvs = uvs; part.indices = indices;
  }
}

export function sticker(key, x, y, z, w, h, facing = '+z') {
  const part = decal(M.PRINT, x, y, z, w, h, facing), [ax, ay, aw, ah] = RECTS[key];
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (ax + 1 + part.uvs[i] * (aw - 2)) / 512;
    part.uvs[i + 1] = (ay + 1 + part.uvs[i + 1] * (ah - 2)) / 512;
  }
  return part;
}

export function screw(x, y, z, face = '+z', radius = .008) {
  const axis = face === 'up' ? 'y' : face.endsWith('x') ? 'x' : 'z';
  round(M.METAL, x, y, z, radius, .003, axis, 8);
  // A flush dark slot is a four-vertex surface, not a concealed six-face box.
  decal(M.RUBBER, x + (axis === 'x' ? (face === '-x' ? -.0017 : .0017) : 0),
    y + (face === 'up' ? .0017 : 0), z + (axis === 'z' ? (face === '-z' ? -.0017 : .0017) : 0),
    radius * 1.2, .0016, face);
}

export function tray(x, y, z, w, d, h, mat, key) {
  // Real open tray: a thin floor, four walls, a recessed pull and a label.
  soft(mat, x, y + .007, z, w, .014, d, .005);
  for (const s of [-1, 1]) soft(mat, x + s * (w / 2 - .008), y + h / 2, z, .016, h, d, .004);
  for (const s of [-1, 1]) soft(mat, x, y + h / 2, z + s * (d / 2 - .008), w - .025, h, .016, .004);
  tiny(M.RUBBER, x, y + h * .72, z + d / 2 + .0005, .072, .017, .002);
  if (key) sticker(key, x, y + h * .37, z + d / 2 + .0018, Math.min(w - .04, .205), .047);
}

function handle(x, y, z, w, face = '+z') {
  const direction = face === '-z' ? -1 : 1;
  for (const s of [-1, 1]) tiny(M.METAL, x + s * (w / 2 - .009), y, z + direction * .007, .012, .018, .018);
  soft(M.METAL, x, y, z + direction * .018, w, .014, .015, .004);
}

export function frame(row, source, variant, lab) {
  const { w: W, d: D, h: H } = row;
  // Two ivory layers retain the original 60 mm top, with an edge-banding joint.
  soft(M.TOP, 0, H - .0225, 0, W, .045, D, .013, { seg: 2, res: .4, uv: .85 });
  soft(M.TOP, 0, H - .0525, 0, W - .006, .015, D - .006, .004, { res: .65, uv: .85 });
  for (const member of source.members) {
    const [cx, cy, cz] = member.center, [w, h, d] = member.size;
    if (member.min[1] < .00001 && h > .6) {
      const foot = .018;
      soft(M.FRAME, cx, (h + foot) / 2, cz, w, h - foot, d, .005, { res: .8 });
      if (d > .3) {
        // The module variant's closed end panels stay closed and blue-grey.
        soft(M.RUBBER, cx, foot / 2, cz, w, foot, d - .012, .004);
        for (const zz of [-d * .36, d * .36]) for (const yy of [.105, h - .085])
          screw(cx + Math.sign(cx) * (w / 2 + .001), yy, cz + zz, cx < 0 ? '-x' : '+x');
      } else {
        soft(M.RUBBER, cx, foot / 2, cz, w + .002, foot, d + .002, .005);
        tiny(M.METAL, cx, .026, cz, w + .001, .005, d + .001);
        screw(cx, h - .052, cz + Math.sign(cz) * (d / 2 + .001), cz > 0 ? '+z' : '-z', .007);
      }
    } else {
      soft(M.FRAME, cx, cy, cz, w, h, d, .004, { res: 1.5 });
      if (w > .7) for (const sx of [-1, 1]) screw(sx * (w / 2 - .035), cy, cz - d / 2 - .001, '-z', .007);
    }
  }
  const s = source.shelf, sw = s.max[0] - s.min[0], sd = s.max[2] - s.min[2], sy = s.max[1];
  soft(M.WOOD, 0, (s.min[1] + sy) / 2, 0, sw, sy - s.min[1], sd, .012, { res: .6, uv: .8 });
  // The original lower shelf stops short of the frame. Four unobtrusive steel
  // mounting arms now carry it, retaining its exact position and oak outline.
  const uprights = source.members.filter(p => p.min[1] < .00001);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const upright = uprights.find(p => Math.sign(p.center[0]) === sx && (p.size[2] > .3 || Math.sign(p.center[2]) === sz));
    const a = [upright.center[0], upright.size[2] > .3 ? sz * sd * .32 : upright.center[2]];
    const b = [sx * (sw / 2 - .035), sz * (sd / 2 - .04)];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const arm = tiny(M.FRAME, 0, 0, 0, Math.hypot(dx, dz) + .025, .024, .025);
    transform(arm, { rotY: -Math.atan2(dz, dx) * 180 / Math.PI,
      move: [(a[0] + b[0]) / 2, s.min[1] - .012, (a[1] + b[1]) / 2] });
  }
  // Shelf fixings are deliberately outside the stored objects, leaving the oak visible.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) screw(sx * (sw / 2 - .035), sy + .0015, sz * (sd / 2 - .03), 'up', .006);
  const legXs = source.members.filter(p => p.min[1] < .00001).map(p => Math.abs(p.center[0]));
  const lx = Math.min(...legXs), front = D / 2 - .075;
  // Small mounting aprons under the original top, with rolled edges and short labels.
  for (const z of [front, -front]) {
    soft(M.FRAME, 0, H - .078, z, lx * 2 - .035, .037, .024, .004, { res: 1.2 });
    for (const sx of [-1, 1]) screw(sx * (lx - .04), H - .078, z + Math.sign(z) * .0135, z > 0 ? '+z' : '-z', .0055);
  }
  sticker(lab ? 'lab' : 'bench', -.13, H - .078, front + .013, .245, .057);
  sticker('n' + variant, .06, H - .078, front + .0132, .055, .028);
  sticker('ruler', -W * .29, H - .077, front + .0132, .205, .027);
  sticker('warning', 0, H - .078, -front - .013, .245, .056, '-z');
  if (variant === 3) {
    const right = source.members.find(p => p.center[0] > 0 && p.min[1] < .00001);
    if (right) {
      sticker('panel', right.max[0] + .0018, .575, -.03, .25, .125, '+x');
      sticker('serial', right.max[0] + .0018, .105, 0, .08, .04, '+x');
    }
  }
  return { shelfY: sy, shelfW: sw, shelfD: sd, front, H };
}

export function workshop(row, g, variant) {
  const { shelfY: Y, shelfW: W, shelfD: D, H, front } = g;
  const cx = -W * .3, cz = -.015, cw = .34, cd = Math.min(.26, D - .06), ch = .145;
  // Slatted oak tote with a real carrying opening and a crossbar.
  soft(M.WOOD, cx, Y + .008, cz, cw, .016, cd, .005);
  for (const sz of [-1, 1]) {
    soft(M.WOOD, cx, Y + .056, cz + sz * (cd / 2 - .008), cw, .09, .016, .004);
    for (const sx of [-1, 1]) tiny(M.METAL, cx + sx * (cw / 2 - .025), Y + .055, cz + sz * (cd / 2 + .001), .009, .009, .003);
  }
  for (const sx of [-1, 1]) soft(M.WOOD, cx + sx * (cw / 2 - .008), Y + ch / 2, cz, .016, ch, cd, .004);
  soft(M.WOOD, cx, Y + ch - .009, cz, cw - .025, .022, .024, .005);
  sticker('tools', cx, Y + .052, cz + cd / 2 + .002, .232, .058);
  sticker('tools', cx, Y + .052, cz - cd / 2 - .002, .232, .058, '-z');
  // Three distinguishable tools: a mallet, screwdriver and sanding block.
  round(M.WOOD, cx - .095, Y + .119, cz - .04, .012, .19, 'y', 8);
  soft(M.WOOD, cx - .095, Y + .208, cz - .04, .1, .045, .045, .008);
  round(M.METAL, cx + .075, Y + .102, cz + .025, .005, .14, 'y', 8);
  soft(M.NAVY, cx + .075, Y + .18, cz + .025, .026, .075, .028, .008);
  soft(M.BUTTER, cx + .005, Y + .044, cz + .065, .09, .039, .065, .008);
  // A tidy bundle of offcuts: staggered pieces, end grain and a flat assembly drawing.
  for (let i = 0; i < 3; i++) {
    const x = -.015 + i * .018, y = Y + .013 + i * .026, z = -.045 + i * .025;
    soft(M.WOOD, x, y, z, .29 - i * .027, .026, .13, .004);
    tiny(M.WOOD, x + .11 - i * .013, y + .014, z, .006, .001, .108);
  }
  const px = .015, pz = D * .28;
  soft(M.IVORY, px, Y + .003, pz, .24, .006, .12, .0015);
  sticker('plan', px, Y + .0062, pz, .235, .116, 'up');
  if (variant === 2) {
    tiny(M.IVORY, .005, Y + .079, -.02, .024, .002, .185);
    for (const z of [-.112, .072]) tiny(M.IVORY, .005, Y + .04, z, .024, .08, .002);
  }
  // Small loose parts live inside a blue-grey, open sorting tray.
  const bx = W * .295, bz = .005;
  tray(bx, Y, bz, .34, .27, .105, M.FRAME, 'parts');
  if (variant === 3) {
    tiny(M.FRAME, bx + .03, Y + .047, bz, .009, .065, .235);
    tiny(M.FRAME, bx, Y + .04, bz + .07, .307, .05, .008);
  }
  for (let i = 0; i < 3; i++) {
    const x = bx - .09 + i * .08, z = bz - .02;
    soft([M.BUTTER, M.PEACH, M.SAGE][(i + variant - 1) % 3], x, Y + .042, z, .055, .045, .06, .004);
    round(M.METAL, x, Y + .068, z, .012, .005, 'y', 8);
  }
  // A compact under-edge utility drawer, wholly below the catalog work surface.
  const dx = W * .28, dy = H - .133;
  soft(M.FRAME, dx, dy, front - .05, .31, .065, .17, .008);
  handle(dx, dy, front + .036, .095);
  sticker('serial', dx - .105, dy, front + .037, .064, .033);
  // Pencil held in the drawer's narrow side clip, not floating on the tabletop.
  round(M.WOOD, dx + .18, H - .117, front - .05, .005, .125, 'z', 6);
}

function bottle(x, y, z, h, color, variant) {
  const r = h * .205;
  round(color, x, y + h * .34, z, r, h * .68, 'y', 12);
  round(color, x, y + h * .725, z, r * .57, h * .13, 'y', 12);
  round(M.IVORY, x, y + h * .85, z, r * .7, h * .19, 'y', 12);
  sticker('n' + variant, x, y + h * .37, z + r + .0015, r * 1.6, h * .2);
}

function beaker(x, y, z, h) {
  const r = h * .33;
  round(M.SKY, x, y + h / 2, z, r, h, 'y', 12);
  round(M.IVORY, x, y + h + .003, z, r, .004, 'y', 12);
  // Opaque blue contents inset into the pale rim; the interior reads as open.
  round(M.SKY, x, y + h + .0052, z, r * .76, .0015, 'y', 12);
  sticker('gauge', x, y + h * .48, z + r + .001, r * 1.45, h * .5);
}

export function laboratory(row, g, variant) {
  const { shelfY: Y, shelfW: W, shelfD: D, H, front } = g;
  const tx = -W * .29, tz = .065;
  tray(tx, Y, tz, .43, .3, .087, M.FRAME, 'bottles');
  sticker('bottles', tx, Y + .033, tz - .152, .205, .041, '-z');
  if (variant === 3) tiny(M.FRAME, tx + .06, Y + .039, tz, .007, .045, .264);
  bottle(tx - .115, Y + .015, tz - .06, .22, M.SKY, variant);
  bottle(tx + .005, Y + .015, tz - .06, .19, M.BRASS, variant);
  beaker(tx + .12, Y + .015, tz + .035, .13);
  beaker(tx - .04, Y + .015, tz + .068, .1);
  // A six-place test-tube rack with dark collars around the tube openings.
  const rx = .045, rz = .06, rw = .32;
  soft(M.WOOD, rx, Y + .012, rz, rw, .024, .115, .005);
  for (const s of [-1, 1]) tiny(M.WOOD, rx + s * (rw / 2 - .012), Y + .069, rz, .018, .102, .1);
  soft(M.WOOD, rx, Y + .105, rz, rw, .018, .108, .004);
  for (let i = 0; i < 6; i++) {
    const x = rx - .125 + .05 * i;
    round(M.RUBBER, x, Y + .115, rz, .014, .003, 'y', 8);
    round(M.SKY, x, Y + .092, rz, .0095, .147, 'y', 10);
    round((i + variant) % 2 ? M.BUTTER : M.IVORY, x, Y + .169, rz, .012, .013, 'y', 10);
  }
  const bx = W * .29, bz = .025;
  for (let i = 0; i < 2; i++) {
    const bottom = Y + i * .093;
    soft(M.CREAM, bx + i * .012, bottom + .041, bz - i * .008, .34, .082, .28, .008);
    soft(M.IVORY, bx + i * .012, bottom + .087, bz - i * .008, .35, .012, .29, .004);
    tiny(M.RUBBER, bx + i * .012, bottom + .056, bz - i * .008 + .141, .064, .014, .002);
    sticker(i ? 'records' : 'bottles', bx + i * .012, bottom + .025, bz - i * .008 + .142, .205, .039);
    sticker(i ? 'records' : 'bottles', bx + i * .012, bottom + .035, bz - i * .008 - .142, .205, .039, '-z');
  }
  // A bound observation notebook and a short pencil lie on the shelf's front.
  const nz = Math.min(D / 2 - .09, .25);
  soft(M.NAVY, .02, Y + .0095, nz, .25, .019, .13, .003);
  tiny(M.IVORY, .022, Y + .011, nz + .002, .234, .01, .12);
  sticker('records', .02, Y + .0193, nz, .224, .104, 'up');
  if (variant === 2) tiny(M.BUTTER, .1, Y + .02, nz + .045, .018, .002, .05);
  round(M.WOOD, .175, Y + .009, nz, .005, .115, 'z', 6);
  // Two opposed utility handles make the island read correctly from both sides.
  for (const s of [-1, 1]) {
    const z = s * front;
    for (const dx of [-.13, .13]) tiny(M.METAL, W * .27 + dx, H - .11, z, .012, .04, .026);
    soft(M.METAL, W * .27, H - .126, z + s * .018, .285, .014, .018, .004);
  }
}

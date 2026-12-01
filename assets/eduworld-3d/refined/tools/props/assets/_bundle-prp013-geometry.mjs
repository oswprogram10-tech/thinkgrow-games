import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { M, REGIONS } from './_bundle-prp013-materials.mjs';

// Share coincident bevel vertices. These softly mottled materials need no separate UV seam at every box edge.
function compact(p) {
  const seen = new Map(), ps = [], ns = [], us = [], remap = [];
  for (let i = 0; i < p.positions.length / 3; i++) {
    const xyz = p.positions.slice(i * 3, i * 3 + 3), normal = p.normals.slice(i * 3, i * 3 + 3);
    const key = [...xyz, ...normal].map(v => v.toFixed(7)).join(',');
    if (!seen.has(key)) {
      seen.set(key, ps.length / 3); ps.push(...xyz); ns.push(...normal); us.push(...p.uvs.slice(i * 2, i * 2 + 2));
    }
    remap.push(seen.get(key));
  }
  p.positions = ps; p.normals = ns; p.uvs = us; p.indices = p.indices.map(i => remap[i]);
  return p;
}
export const rb = (m, x, y, z, w, h, d, r = .012, options = {}) => compact(roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 6, uv: .7, ...options }));
export const cyl = (m, x, y, z, r, length, axis = 'y', seg = 12) => cylinder(m, x, y, z, r, length, { axis, seg, res: 6 });

export function sticker(key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.atlas, x, y, z, w, h, facing), [u, v, tw, th] = REGIONS[key];
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (u + 1 + p.uvs[i] * (tw - 2)) / 512;
    p.uvs[i + 1] = (v + 1 + p.uvs[i + 1] * (th - 2)) / 512;
  }
  return p;
}

export function local(fn, { rotY = 0, rotX = 0, rotZ = 0, about = [0, 0, 0], move = [0, 0, 0] } = {}) {
  const first = allParts().length;
  fn();
  for (const p of allParts().slice(first)) transform(p, { rotY, rotX, rotZ, about, move });
}

function mesh(material, positions, normals, uvs, indices) {
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const p = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(p);
  return p;
}

// A low point-count tube following a route; all bends are intentional, with no curve overshoot.
export function hose(material, points, radius = .012, sides = 8) {
  const ps = [], ns = [], us = [], ix = [];
  points.forEach((p, i) => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
    let t = b.map((v, k) => v - a[k]);
    const tl = Math.hypot(...t); t = t.map(v => v / tl);
    let n = Math.abs(t[1]) < .92 ? [0, 1, 0] : [1, 0, 0];
    const dot = n.reduce((s, v, k) => s + v * t[k], 0);
    n = n.map((v, k) => v - dot * t[k]);
    const nl = Math.hypot(...n); n = n.map(v => v / nl);
    const q = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]];
    for (let j = 0; j <= sides; j++) {
      const a = j * Math.PI * 2 / sides, d = n.map((v, k) => v * Math.cos(a) + q[k] * Math.sin(a));
      ps.push(...p.map((v, k) => v + d[k] * radius)); ns.push(...d); us.push(j / sides, i / (points.length - 1));
      if (i && j < sides) {
        const k = i * (sides + 1) + j, b = k - sides - 1;
        ix.push(b, k + 1, k, b, b + 1, k + 1);
      }
    }
  });
  return mesh(material, ps, ns, us, ix);
}

// Bevelled rectangular arc, in the XY plane. The C-arm's gap stays on its original -x side.
export function arc(material, cx, cy, cz, radius, width, depth, a0, a1, steps = 48, bevel = .012) {
  const b = Math.min(bevel, width / 3, depth / 3), rw = width / 2, rz = depth / 2;
  const profile = [[rw - b, rz], [-rw + b, rz], [-rw, rz - b], [-rw, -rz + b], [-rw + b, -rz], [rw - b, -rz], [rw, -rz + b], [rw, rz - b]];
  const ps = [], ns = [], us = [], ix = [];
  for (let i = 0; i <= steps; i++) {
    const a = (a0 + (a1 - a0) * i / steps) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    for (let j = 0; j < profile.length; j++) {
      const [r, z] = profile[j], nr = Math.abs(r) > rw - b / 2 ? Math.sign(r) : 0, nz = Math.abs(z) > rz - b / 2 ? Math.sign(z) : 0, len = Math.hypot(nr, nz) || 1;
      ps.push(cx + (radius + r) * c, cy + (radius + r) * s, cz + z);
      ns.push(c * nr / len, s * nr / len, nz / len); us.push(i / steps, j / profile.length);
      if (i) {
        const k = i * 8 + j, next = i * 8 + (j + 1) % 8;
        ix.push(k - 8, k, next, k - 8, next, next - 8);
      }
    }
  }
  for (const i of [0, steps]) {
    const a = (a0 + (a1 - a0) * i / steps) * Math.PI / 180, sign = i ? 1 : -1;
    const base = ps.length / 3;
    for (let j = 0; j < 8; j++) {
      const k = i * 24 + j * 3;
      ps.push(...ps.slice(k, k + 3)); ns.push(-Math.sin(a) * sign, Math.cos(a) * sign, 0); us.push((profile[j][0] / width) + .5, (profile[j][1] / depth) + .5);
    }
    for (let j = 1; j < 7; j++) ix.push(...(i ? [base, base + j + 1, base + j] : [base, base + j, base + j + 1]));
  }
  return mesh(material, ps, ns, us, ix);
}

export function ring(m, x, y, z, radius, width = .018, depth = .035, segments = 32) {
  return arc(m, x, y, z, radius - width / 2, width, depth, 0, 360, segments, Math.min(.006, width / 4));
}

export function screw(x, y, z, facing = '+z') {
  const p = cyl(M.metal, x, y, z, .012, .005, facing.endsWith('x') ? 'x' : 'z', 8);
  if (facing === '+z') rb(M.ink, x, y, z + .003, .012, .0025, .0015, .001);
  return p;
}

export function handle(x, y, z, width = .16, material = M.metal) {
  for (const s of [-1, 1]) rb(material, x + s * (width / 2 - .008), y, z + .018, .018, .025, .045, .006);
  rb(material, x, y, z + .038, width, .018, .021, .007);
}

export function wheel(x, z, radius = .045, floor = .1) {
  cyl(M.rubber, x, floor + radius, z, radius, .038, 'x', 10);
  cyl(M.metal, x + .021, floor + radius, z, radius * .45, .006, 'x', 8);
  rb(M.metal, x, floor + radius * 1.7, z, .032, radius * 1.7, .034, .006);
}

export function clipboard(x, y, z, facing = '+z', scale = 1) {
  local(() => {
    rb(M.teal, 0, 0, 0, .23 * scale, .30 * scale, .014, .018);
    sticker('chart', 0, -.006 * scale, .009, .20 * scale, .26 * scale);
    rb(M.metal, 0, .139 * scale, .015, .09 * scale, .026 * scale, .018, .006);
  }, { rotY: facing === '-z' ? 180 : facing === '+x' ? 90 : facing === '-x' ? -90 : 0, move: [x, y, z] });
}

export function room(row, id) {
  const { w, d } = row, hh = 1.65, t = .1;
  rb(M.floor, 0, .05, 0, w, .1, d, .014, { res: .65, uv: 2.4 });
  // The original has a full left wall, full back, and only the rear half of the right wall.
  rb(M.ivory, 0, .875, -d / 2 + .05, w, 1.55, t, .014, { res: .65 });
  rb(M.ivory, -w / 2 + .05, .875, 0, t, 1.55, d, .014, { res: .65 });
  rb(M.ivory, w / 2 - .05, .875, -d / 4, t, 1.55, d / 2, .014, { res: .65 });
  // Rounded washable skirtings and a coloured crash rail keep the clinical shells warm and legible.
  for (const yy of [.16, .54]) {
    const h = yy === .16 ? .10 : .045, m = yy === .16 ? M.mint : M.teal;
    rb(m, 0, yy, -d / 2 + .107, w - .20, h, .022, .008);
    rb(m, -w / 2 + .107, yy, .015, .022, h, d - .21, .008);
    rb(m, w / 2 - .107, yy, -d / 4 + .015, .022, h, d / 2 - .21, .008);
  }
  rb(M.cream, 0, hh - .018, -d / 2 + .05, w - .02, .036, .10, .012);
  const signX = id === '443' ? -.69 : id === '435' ? -1.62 : -.84;
  rb(M.teal, signX, 1.39, -d / 2 + .112, .79, .31, .023, .023);
  sticker(id, signX, 1.39, -d / 2 + .126, .76, .28);
  rb(M.ivory, w / 2 - .48, .70, -d / 2 + .110, .23, .125, .018, .012);
  sticker('power', w / 2 - .48, .70, -d / 2 + .121, .20, .10);
  sticker('hands', -w / 2 + .104, 1.11, d / 2 - .32, .25, .125, '+x');
  // A little dispenser is mounted to the original left wall, clear of the entrance.
  rb(M.ivory, -w / 2 + .143, .90, d / 2 - .32, .085, .22, .13, .023);
  rb(M.mint, -w / 2 + .191, .92, d / 2 - .32, .014, .073, .09, .004);
  rb(M.navy, -w / 2 + .191, .806, d / 2 - .32, .03, .014, .07, .004);
}

export function monitor(x, z, key = 'vitals', width = .75) {
  rb(M.teal, x, .833, z, .32, .025, .21, .012);
  rb(M.metal, x, .895, z - .035, .055, .12, .04, .008);
  rb(M.navy, x, 1.09, z - .05, width, .40, .065, .027, { seg: 2 });
  sticker(key, x - .009, 1.102, z - .016, width - .09, .315);
  cyl(M.mint, x + width / 2 - .042, .918, z - .012, .009, .004, 'z', 8);
  rb(M.metal, x, .898, z - .013, .11, .007, .006, .002);
}

export function desk(x, z, width, options = {}) {
  rb(M.ivory, x, .765, z, width, .09, .68, .025, { seg: 2 });
  rb(M.mint, x, .746, z + .333, width - .06, .023, .016, .006);
  for (const side of [-1, 1]) {
    const xx = x + side * width * .4;
    rb(M.teal, xx, .416, z, .07, .632, .54, .018);
    for (const zz of [-.22, .22]) rb(M.rubber, xx, .114, z + zz, .081, .028, .09, .008);
  }
  if (options.monitor !== false) {
    monitor(x, z - .18, options.screen || 'vitals', Math.min(.75, width * .72));
    rb(M.navy, x - .10, .824, z + .13, .47, .025, .14, .012);
    for (let i = 0; i < 3; i++) rb(M.sky, x - .10, .838, z + .087 + i * .034, .40, .004, .012, .003);
    rb(M.teal, x + .29, .832, z + .14, .07, .038, .10, .018);
  }
}

export function chair(x, z, { extended = true, side = true, accent = M.navy } = {}) {
  rb(accent, x, .51, z, .60, .12, .60, .035, { seg: 2 });
  rb(M.cushion, x, .57, z + .006, .558, .065, .54, .026, { seg: 2 });
  for (const xx of [-.22, .22]) hose(M.mint, [[x + xx, .604, z - .17], [x + xx, .604, z + .17]], .0018, 4);
  local(() => {
    rb(accent, x, .91, z - .26, .60, .70, .11, .035, { seg: 2 });
    rb(M.cloth, x, .925, z - .198, .54, .64, .055, .026, { seg: 2 });
    rb(M.mint, x, .645, z - .167, .44, .012, .007, .003);
    rb(M.cloth, x, 1.15, z - .149, .39, .10, .055, .023);
    hose(M.mint, [[x - .15, 1.15, z - .120], [x + .15, 1.15, z - .120]], .0018, 4);
  }, { rotX: -5, about: [x, .59, z - .26] });
  for (const s of [-1, 1]) {
    rb(accent, x + s * .24, .292, z, .045, .344, .50, .012);
    rb(M.rubber, x + s * .24, .114, z, .068, .028, .53, .008);
    cyl(M.metal, x + s * .24, .458, z + .20, .016, .052, 'x', 8);
  }
  if (extended) {
    rb(M.cloth, x, .56, z + .45, .56, .12, .65, .037, { seg: 2 });
    rb(M.mint, x, .623, z + .45, .49, .006, .012, .002);
    rb(M.teal, x, .49, z + .61, .43, .035, .25, .010);
    for (const xx of [-.21, .21]) hose(M.mint, [[x + xx, .622, z + .25], [x + xx, .622, z + .67]], .0018, 4);
  }
  if (side) {
    rb(accent, x - .40, .625, z, .20, .45, .25, .028);
    rb(M.cushion, x - .40, .85, z, .22, .055, .31, .021);
    sticker('number', x - .40, .71, z + .127, .17, .084);
    rb(M.metal, x + .34, .65, z - .03, .025, .23, .027, .007);
    rb(M.cushion, x + .33, .769, z, .14, .06, .36, .021);
    cyl(M.mint, x + .33, .813, z + .09, .025, .018, 'y', 10);
  }
}

export function port(x, y, z, radius, accent = M.teal) {
  const n = radius < .16 ? 16 : 24;
  cyl(M.navy, x, y, z, radius, .065, 'z', n);
  cyl(M.ivory, x, y, z + .039, radius * .87, .019, 'z', n);
  ring(accent, x, y, z + .055, radius * .81, radius * .13, .023, n);
  cyl(M.sky, x, y, z + .057, radius * .63, .016, 'z', Math.min(20, n));
  cyl(M.ivory, x, y, z + .069, radius * .20, .016, 'z', 10);
  rb(M.metal, x + radius * .69, y, z + .079, .026, radius * .40, .025, .008);
  for (const a of [45, 165, 285]) {
    const t = a * Math.PI / 180;
    cyl(M.metal, x + Math.cos(t) * radius * .90, y + Math.sin(t) * radius * .90, z + .052, .009, .006, 'z', 8);
  }
}

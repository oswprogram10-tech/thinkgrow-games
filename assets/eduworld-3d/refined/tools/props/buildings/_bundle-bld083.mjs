// Fermentation experience halls: measured open two-bay shells, original 14 cm
// posts, A's gable, and B's 16-segment elliptical roof and low side annex.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import sharedTextures from './_bundle-bld083-art.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const linear = c => [...c.map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }), 1];
const soft = (m, x, y, z, w, h, d, r = .015) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 20 });
const cyl = (m, x, y, z, r, h, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, h, { axis, seg, res: 20 });

function polygon(material, points, reverse = false) {
  if (reverse) points = points.toReversed();
  const a = points[1].map((v, k) => v - points[0][k]), b = points[2].map((v, k) => v - points[0][k]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n); n = n.map(v => v / length);
  const indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const min = [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...points.map(p => p[k])));
  const p = { material, positions: points.flat(), normals: points.flatMap(() => n), indices,
    uvs: points.flatMap(([x, y, z]) => [x, z + y]), box: { min, max } };
  allParts().push(p); return p;
}

function atlas(part, cell, columns = 2, rows = 4) {
  part.uvs = part.uvs.map((v, i) => i % 2 ? (v + Math.floor(cell / columns)) / rows : (v + cell % columns) / columns);
  return part;
}

// A lathed, softly bellied onggi uses fewer points than stacked cylinders.
function vessel(material, x, base, z, radius, height, profile = [[.65, 0], [.88, .12], [1, .43], [.96, .68], [.73, .91], [.76, 1]]) {
  const positions = [], normals = [], uvs = [], indices = [], seg = 10;
  for (let j = 0; j < profile.length; j++) {
    const [r, y] = profile[j], prev = profile[Math.max(0, j - 1)], next = profile[Math.min(profile.length - 1, j + 1)];
    const dr = (next[0] - prev[0]) * radius, dy = (next[1] - prev[1]) * height, scale = Math.hypot(dr, dy) || 1;
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      positions.push(x + c * r * radius, base + y * height, z + s * r * radius);
      normals.push(c * dy / scale, -dr / scale, s * dy / scale); uvs.push(i / seg, 1 - y);
      if (j < profile.length - 1 && i < seg) {
        const k = j * (seg + 1) + i; indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
      }
    }
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - radius, base, z - radius], max: [x + radius, base + height, z + radius] } });
}

export default async function make(row) {
  const B = row.short.includes('-b-'), cx = B ? -.7 : 0, wallW = B ? 7.8704 : 7.22;
  const front = B ? 2.3034 : 2.434, back = B ? -2.3934 : -2.526, top = B ? 3.83 : 3.33;
  const left = cx - wallW / 2, right = cx + wallW / 2, cz = (front + back) / 2, depth = front - back;
  const ex = row.entrance.x, ez = row.entrance.z, floor = .18;
  const materials = [];
  const solid = (name, c) => materials.push({ name, color: linear(c) }) - 1;
  const tex = (name, texture) => materials.push({ name, texture }) - 1;
  const M = {
    wall: solid('Clear painted exterior render', B ? P.peach : P.butter),
    inside: solid('Light ivory workshop interior', P.ivory), trim: solid('Original ivory posts and surrounds', P.cream),
    paint: solid('Painted timber joinery', B ? P.navy : mix(P.teal, P.sage, .2)),
    roof: solid('Original roof form in matte blue green', B ? mix(P.teal, P.navy, .3) : mix(P.navy, P.teal, .18)),
    edge: solid('Roof seams and gutters', B ? P.navy : mix(P.navy, P.charcoal, .22)),
    dark: solid('Fan grilles and potting earth', P.charcoal), metal: solid('Matte rainwater pipes', P.warmGrey),
    clay: solid('Warm terracotta onggi', P.clay), brown: solid('Walnut brown glazed onggi', WOODS.walnut.base),
    brass: solid('Honey coloured handles and floor guides', P.brass), light: solid('Warm workshop lights', P.butter),
    sage: solid('Sage leaves and cloths', P.sage), leaf: solid('Herb foliage', mix(P.teal, P.sage, .4).map(v => v * .77)),
    blush: solid('Cloth jar covers and flowers', P.blush), wood: tex('Oak benches and shelves', 0),
    tile: tex('Cream workshop floor and tiled worktops', 1), brick: tex('Low brick foundation', 2),
    sign: tex('Shared Korean fermentation hall signs', 3), label: tex('Shared Korean neighbourhood labels', 4),
    glass: materials.push({ name: 'Original clean flat jade glass', color: [.3467, .624, .5583, 1] }) - 1,
    clear: materials.push({ name: 'Clean complete display glazing', color: [.3467, .624, .5583, .14], alpha: 'blend' }) - 1,
  };
  const label = (cell, x, y, z, w, h, facing = '+z') => atlas(decal(M.label, x, y, z, w, h, facing), cell);
  const boundsBox = (m, x0, y0, z0, x1, y1, z1) => box(m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0);

  // The slab is only the original building floor, with both front bays open.
  box(M.brick, cx, .09, cz, wallW, .18, depth);
  box(M.tile, cx, .181, cz, wallW - .32, .002, depth - .30, { uv: 2 });
  boundsBox(M.wall, left, floor, back - .015, right, top, back + .135);
  for (const x of [left + .08, right - .08]) box(M.wall, x, (top + floor) / 2, cz, .16, top - floor, depth);
  // Pale inner faces stand 4 mm clear of the outer shell, avoiding z fighting.
  polygon(M.inside, [[left + .164, floor, front], [left + .164, floor, back + .14], [left + .164, top - .1, back + .14], [left + .164, top - .1, front]]);
  polygon(M.inside, [[right - .164, floor, back + .14], [right - .164, floor, front], [right - .164, top - .1, front], [right - .164, top - .1, back + .14]]);
  polygon(M.inside, [[left + .164, floor, back + .139], [right - .164, floor, back + .139], [right - .164, top - .1, back + .139], [left + .164, top - .1, back + .139]]);
  for (const x of [left, cx, right]) {
    box(M.trim, x, (top + floor) / 2, front - .07, .14, top - floor, .14);
    box(M.paint, x, .30, front - .068, .144, .24, .144);
  }
  box(M.wall, cx, top - .105, front - .05, wallW, .45, .15);
  for (const x of [cx - wallW / 4, cx + wallW / 4]) {
    box(M.brass, x, .20, cz, .06, .02, depth - .35);
    for (const dy of [-.12, 0, .12]) box(M.edge, x, top - .155 + dy, front + .03, wallW / 2 - .25, .07, .07);
  }

  if (!B) {
    // Two original straight slopes, x ridge, dark gable ends, 9 cm gutters.
    const x0 = -row.w / 2, x1 = row.w / 2, rz = -.046, e0 = -2.676, e1 = 2.584;
    for (const [z0, z1, y0, y1] of [[e0, rz, 3.33, 4.13], [rz, e1, 4.13, 3.33]]) {
      polygon(M.roof, [[x0, y0, z0], [x0, y1, z1], [x1, y1, z1], [x1, y0, z0]]);
      polygon(M.inside, [[x0, y0 - .09, z0], [x1, y0 - .09, z0], [x1, y1 - .09, z1], [x0, y1 - .09, z1]]);
      for (let x = x0 + .42; x < x1; x += .64) {
        polygon(M.edge, [[x - .009, y0 + .003, z0], [x - .009, y1 + .003, z1], [x + .009, y1 + .003, z1], [x + .009, y0 + .003, z0]]);
      }
    }
    for (const x of [x0, x1]) polygon(M.roof, [[x, 3.23, e0], [x, 3.23, e1], [x, 3.33, e1], [x, 4.13, rz], [x, 3.33, e0]], x === x1);
    for (const z of [e0, e1]) box(M.edge, 0, 3.28, z, row.w, .12, .09);
    const ridge = cyl(M.edge, 0, row.h - Math.sqrt(3) * .025, rz, .05, row.w, 'x', 6);
    transform(ridge, { rotX: 30, about: [0, row.h - Math.sqrt(3) * .025, rz] });
    // The small back-slope vent is below the existing roof ridge.
    const vx = 2.65, vz = -1.72, roofY = 3.33 + .8 * (vz - e0) / (rz - e0);
    box(M.edge, vx, roofY - .025, vz, .30, .13, .30);
    cyl(M.metal, vx, roofY + .14, vz, .065, .28);
    cyl(M.edge, vx, roofY + .29, vz, .12, .035);
  } else {
    // Original elliptical barrel: radius x 4.0852 m, rise .9 m, 16 segments.
    const arc = Array.from({ length: 17 }, (_, i) => [cx + 4.0852 * Math.cos(i * Math.PI / 16), 3.83 + .9 * Math.sin(i * Math.PI / 16)]);
    const z0 = -row.d / 2, z1 = 2.4534;
    for (let i = 0; i < 16; i++) {
      const [x0, y0] = arc[i], [x1, y1] = arc[i + 1];
      polygon(M.roof, [[x0, y0, z0], [x1, y1, z0], [x1, y1, z1], [x0, y0, z1]]);
      polygon(M.inside, [[x0, y0 - .09, z0], [x0, y0 - .09, z1], [x1, y1 - .09, z1], [x1, y1 - .09, z0]]);
    }
    for (const z of [z0, z1]) polygon(M.trim, arc.map(([x, y]) => [x, y, z]), z === z0);
    // Four raised longitudinal seams avoid coincident faces at the crown.
    for (const i of [2, 5, 10, 13]) {
      const [ax, ay] = arc[i], [bx, by] = arc[i + 1], x = (ax + bx) / 2, y = (ay + by) / 2;
      const span = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / span * .008, dy = (by - ay) / span * .008;
      polygon(M.edge, [[x - dx, y - dy + .004, z0], [x + dx, y + dy + .004, z0], [x + dx, y + dy + .004, z1], [x - dx, y - dy + .004, z1]]);
    }
    // Low original side annex and its four 10 cm parapets.
    box(M.brick, 3.8352, .10, -.045, 1.55, .16, 3.6726);
    box(M.wall, 3.8352, 1.28, -.045, 1.4, 2.2, 3.5226);
    box(M.edge, 3.8352, 2.445, -.045, 1.8, .13, 3.9226);
    for (const x of [2.9352, 4.7352]) box(M.trim, x, 2.52, -.045, .10, .28, 3.9226);
    for (const z of [-2.0063, 1.9163]) box(M.trim, 3.8352, 2.52, z, 1.8, .28, .10);
    // A compact rain barrel tank and an extractor sit inside the parapets.
    for (const dx of [-.16, .16]) box(M.metal, 3.80 + dx, 2.565, -.80, .045, .11, .36);
    cyl(M.metal, 3.80, 2.85, -.80, .24, .46, 'y', 10);
    for (const y of [2.67, 3.01]) cyl(M.trim, 3.80, y, -.80, .248, .028, 'y', 10);
    cyl(M.paint, 3.80, 3.10, -.80, .26, .055, 'y', 10);
    cyl(M.metal, 3.82, 2.66, .44, .07, .30);
    cyl(M.paint, 3.82, 2.83, .44, .13, .04);
  }

  // Signboard remains above the central front post, attached to the fascia.
  const signY = B ? 3.855 : 3.355, signZ = B ? row.d / 2 - .05 : 2.605;
  for (const dx of [-.83, .83]) box(M.paint, cx + dx, signY - .13, (front + signZ) / 2, .045, .27, signZ - front);
  soft(M.paint, cx, signY, signZ, 2.75, .75, .09, .018);
  const signFace = B ? row.d / 2 - .001 : signZ + .05;
  atlas(decal(M.sign, cx, signY, signFace, 2.67, .68, '+z'), B ? 1 : 0, 1, 2);
  if (B) {
    // Raised border reaches the measured footprint; the artwork is recessed
    // 1 mm behind it and stands 4 mm in front of its backing, with no overlap.
    for (const dy of [-.355, .355]) box(M.brass, cx, signY + dy, row.d / 2 - .005, 2.72, .035, .01);
    for (const dx of [-1.355, 1.355]) box(M.brass, cx + dx, signY, row.d / 2 - .005, .035, .675, .01);
  }

  function jar(x, base, z, r = .22, h = .52, covered = false) {
    vessel(covered ? M.clay : M.brown, x, base, z, r, h);
    // A single turned lid includes its rim and knob, saving 65 points per jar.
    vessel(covered ? M.blush : M.clay, x, base + h, z, r, .054, [[.82, 0], [.82, .6], [.20, .6], [.20, 1], [0, 1]]);
    if (r > .19) label(2, x, base + h * .51, z + r + .004, r * 1.05, h * .23);
  }

  // Work tables and shelves leave a clear floor-to-ceiling view into the bays.
  const tableX = cx - 1.35, tableZ = .55;
  for (const dx of [-.86, .86]) for (const dz of [-.30, .30]) box(M.paint, tableX + dx, .58, tableZ + dz, .07, .80, .07);
  box(M.wood, tableX, .79, tableZ, 2.0, .10, .74);
  soft(M.tile, tableX, .87, tableZ, 2.14, .07, .86, .018);
  box(M.sage, tableX - .42, .912, tableZ + .09, .40, .014, .40);
  for (const dx of [-.66, .13, .66]) {
    cyl(M.trim, tableX + dx, .98, tableZ, .145, .13, 'y', 10);
    cyl(M.brown, tableX + dx, 1.049, tableZ, .115, .012, 'y', 10);
    box(M.wood, tableX + dx + .075, 1.07, tableZ, .24, .018, .027);
  }
  const sx = cx + 1.55, sz = back + .47;
  for (const dx of [-1.05, 1.05]) box(M.paint, sx + dx, 1.17, sz, .065, 1.98, .36);
  for (const y of [.36, 1.04, 1.72]) {
    box(M.wood, sx, y, sz, 2.16, .055, .40);
    for (const [i, dx] of [-.72, 0, .72].entries()) jar(sx + dx, y + .028, sz, .13, .31, i === 1);
  }
  for (const [i, dx] of [-2.8, -1.9, -.9, .15].entries()) {
    const x = !B && i < 2 ? -2.78 : cx + dx, z = !B && i < 2 ? .15 + i * 1.0 : back + .65;
    jar(x, floor, z, .28, i % 2 ? .62 : .73, i % 2 === 1);
  }
  for (const z of B ? [-.65, .60] : [-.65, 1.25]) jar(cx + 2.75, floor, z, .30, B ? .85 : .72);
  // Low visitor bench inside the right bay, and a second table in the extension.
  const benchX = cx + 1.45, benchZ = 1.44;
  for (const dx of [-.58, .58]) box(M.paint, benchX + dx, .385, benchZ, .065, .41, .35);
  for (const dz of [-.10, .10]) box(M.wood, benchX, .61, benchZ + dz, 1.48, .065, .15);
  if (B) {
    for (const dx of [-.47, .47]) for (const dz of [-.23, .23]) box(M.paint, cx + 1.38 + dx, .56, -.37 + dz, .055, .76, .055);
    soft(M.tile, cx + 1.38, .97, -.37, 1.28, .07, .66);
    jar(cx + 1.13, 1.005, -.37, .13, .30, true);
    box(M.wood, cx + 1.65, 1.02, -.37, .34, .03, .33);
  }
  for (const x of [cx - 1.68, cx + 1.60]) {
    const u = B ? Math.acos((x - cx) / 4.0852) * 16 / Math.PI : 0, i = Math.floor(u), t = u - i;
    const ceiling = B ? 3.83 + .9 * ((1 - t) * Math.sin(i * Math.PI / 16) + t * Math.sin((i + 1) * Math.PI / 16)) - .09 : 4.13 - .8 * Math.abs(-.36 + .046) / 2.63 - .09;
    box(M.metal, x, (ceiling + 2.75) / 2, -.36, .024, ceiling - 2.75, .024);
    cyl(M.paint, x, 2.75, -.36, .22, .075, 'y', 10);
    cyl(M.light, x, 2.704, -.36, .185, .018, 'y', 10);
  }
  box(M.wood, cx - 1.65, 2.31, back + .173, 1.50, .68, .06);
  label(3, cx - 1.65, 2.31, back + .208, 1.42, .60);
  box(M.trim, cx + 1.55, 2.41, back + .172, 1.35, .46, .055);
  label(7, cx + 1.55, 2.41, back + .205, 1.28, .40);

  function windowAt(x, y, z, w, h, facing = '+x', display = false) {
    const start = allParts().length;
    box(M.glass, 0, y, .069, w, h, .018);
    for (const dx of [-1, 1]) box(M.trim, dx * (w / 2 + .0325), y, .038, .065, h + .13, .075);
    for (const dy of [-1, 1]) box(M.trim, 0, y + dy * (h / 2 + .0325), .038, w, .065, .075);
    box(M.trim, 0, y - h / 2 - .07, .094, w + .22, .07, .19);
    if (display) {
      for (const dx of [-1, 1]) box(M.inside, dx * (w / 2 - .065), y, .098, .09, h, .025);
      box(M.wood, 0, y - h / 2 + .05, .12, w - .06, .045, .065);
      for (const dx of [-w * .22, w * .22]) {
        cyl(M.clay, dx, y - h / 2 + .16, .13, .065, .18, 'y', 8);
        cyl(M.trim, dx, y - h / 2 + .26, .13, .07, .022, 'y', 8);
      }
      decal(M.clear, 0, y, .205, w, h, '+z');
    }
    const fz = display ? .222 : .113;
    box(M.trim, 0, y, fz, .035, h, .024);
    box(M.trim, 0, y - h * .065, fz, w, .035, .024);
    const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
    for (const p of allParts().slice(start)) {
      if (display) {
        // Keep the display niche within the original 15 cm roof overhang.
        for (let k = 2; k < p.positions.length; k += 3) {
          p.positions[k] *= .54;
          const n = p.normals.slice(k - 2, k + 1); n[2] /= .54;
          const length = Math.hypot(...n); p.normals.splice(k - 2, 3, ...n.map(v => v / length));
        }
        p.box.min[2] *= .54; p.box.max[2] *= .54;
      }
      transform(p, { rotY, move: [x, 0, z] });
    }
  }
  if (B) {
    for (const z of [-.9961, .9061]) {
      windowAt(4.5352, 1.145, z, .60, .70, '+x');
      windowAt(3.1352, 1.145, z, .60, .70, '-x');
    }
    for (const x of [3.4852, 4.1852]) windowAt(x, 1.22, -1.8063, .266, .65, '-z');
  } else {
    windowAt(right, 1.77, -.05, 1.02, .83, '+x', true);
    // A shallow herb box rests against the side wall beneath the sill.
    box(M.clay, right + .07, 1.23, -.05, .14, .13, .72);
    for (const z of [-.29, -.05, .19]) box(M.leaf, right + .07, 1.37, z, .07, .17, .15);
  }
  for (const x of [cx - 1.75, cx + .20]) windowAt(x, 1.98, back - .015, 1.04, .76, '-z', true);

  // Door face is the catalog entrance plane; the original narrow leaf survives.
  const doorH = B ? 1.40 : 1.60, doorW = B ? .42 : .65;
  if (!B) boundsBox(M.wall, -3.64, .18, 2.304, -2.58, 2.88, 2.484);
  const surroundW = B ? .58 : .81, surroundH = B ? 1.52 : 1.72;
  const doorWall = B ? 1.7163 : 2.484;
  boundsBox(M.trim, ex - surroundW / 2, floor, doorWall, ex + surroundW / 2, floor + surroundH, ez - .115);
  box(M.trim, ex, floor + surroundH / 2, ez - .075, surroundW, surroundH, .08);
  box(M.paint, ex, floor + doorH / 2, ez - .03, doorW, doorH, .06);
  for (const dx of [-doorW * .28, 0, doorW * .28]) box(M.brass, ex + dx, floor + doorH / 2, ez + .007, .018, doorH - .22, .012);
  label(1, ex, floor + doorH * .76, ez + .017, doorW * .76, .16);
  const hx = ex + doorW * .28;
  cyl(M.brass, hx, floor + doorH * .50, ez + .0265, .022, .041, 'z', 8);
  const upper = B ? 1.91 : 2.17, canopyD = B ? .34 : .25, canopyZ = B ? ez - .05 : ez - .10;
  box(M.paint, ex, upper, canopyZ, surroundW + .18, .07, canopyD);
  for (let i = -2; i <= 2; i++) box(M.trim, ex + i * .12, upper + .038, canopyZ, .055, .006, canopyD - .012);
  for (const dx of [-surroundW * .42, surroundW * .42]) box(M.paint, ex + dx, upper - .14, ez - .11, .035, .24, .035);
  if (B) {
    box(M.trim, ex, .07, 1.8963, .90, .14, .28);
    box(M.trim, ex, .04, 2.0163, .90, .08, .28);
  } else box(M.trim, ex, .07, ez - .017, .92, .14, .12);
  const lampX = ex + (B ? .45 : .48), lampY = B ? 1.82 : 1.94;
  box(M.dark, lampX, lampY, ez - .17, .13, .23, .12);
  soft(M.light, lampX, lampY, ez - .092, .095, .16, .045, .008);
  box(M.paint, lampX, lampY + .13, ez - .13, .18, .035, .18);
  const numberX = ex - (B ? .44 : .42);
  box(M.trim, numberX, lampY - .02, ez - .16, .28, .19, .06);
  label(B ? 5 : 0, numberX, lampY - .02, ez - .125, .26, .17);

  function plant(x, base, z, r = .13) {
    vessel(M.clay, x, base, z, r, .23);
    cyl(M.trim, x, base + .225, z, r * .82, .035);
    cyl(M.dark, x, base + .246, z, r * .69, .012);
    for (const [dx, a] of [[-.065, -25], [0, 0], [.065, 25]]) {
      transform(box(M.leaf, x + dx, base + .36, z, .09, .25, .07), { rotZ: a, about: [x + dx, base + .36, z] });
    }
    cyl(M.blush, x, base + .50, z, .048, .04);
  }
  plant(B ? 4.43 : -2.42, B ? 0 : floor, B ? 1.94 : 2.36);
  plant(cx + .28, floor, front - .26);
  // Entry notice board and recycling bin occupy the edge of the open bay.
  const boardX = B ? -4.07 : -.59, boardZ = front - .19;
  for (const dx of [-.21, .21]) {
    transform(box(M.wood, boardX + dx, .58, boardZ, .035, .80, .035), { rotX: -10, about: [boardX + dx, .58, boardZ] });
    transform(box(M.wood, boardX + dx, .58, boardZ - .20, .035, .80, .035), { rotX: 10, about: [boardX + dx, .58, boardZ - .20] });
  }
  box(M.wood, boardX, .73, boardZ + .035, .53, .50, .045);
  label(6, boardX, .73, boardZ + .062, .46, .43);
  const binX = B ? 2.76 : 3.14, binZ = front - .28;
  soft(M.paint, binX, floor + .23, binZ, .30, .46, .29);
  box(M.trim, binX, floor + .475, binZ, .32, .04, .31);
  box(M.dark, binX, floor + .40, binZ + .152, .18, .025, .012);
  label(4, binX, floor + .25, binZ + .153, .25, .14);

  // AC, brackets and pipework meet the back wall rather than floating.
  const acX = cx + 2.63, acY = B ? 2.81 : 2.32;
  const acStart = allParts().length;
  soft(M.trim, acX, acY, back - .095, .64, .42, .16);
  cyl(M.dark, acX - .13, acY, back - .183, .135, .018, 'z', 10);
  cyl(M.metal, acX - .13, acY, back - .198, .112, .014, 'z', 10);
  for (const dx of [-.07, 0, .07]) box(M.trim, acX - .13 + dx, acY, back - .210, .013, .23, .012);
  for (const dy of [-.12, -.04, .04, .12]) box(M.metal, acX + .19, acY + dy, back - .182, .15, .018, .012);
  for (const dx of [-.22, .22]) box(M.metal, acX + dx, acY - .245, back - .095, .045, .07, .17);
  cyl(M.trim, acX + .34, acY - .20, back - .055, .02, .57);
  cyl(M.trim, acX + .21, acY - .475, back - .055, .02, .26, 'x');
  for (const p of allParts().slice(acStart)) {
    for (let k = 2; k < p.positions.length; k += 3) p.positions[k] = back + (p.positions[k] - back) * .65;
    p.box.min[2] = back + (p.box.min[2] - back) * .65;
    p.box.max[2] = back + (p.box.max[2] - back) * .65;
  }
  const pipeZ = back - .08, pipeX = left + .20;
  cyl(M.metal, pipeX, (top + .10) / 2, pipeZ, .032, top - .10);
  for (const y of [.32, 1.43, top - .22]) box(M.paint, pipeX, y, back - .038, .09, .045, .09);
  cyl(M.metal, pipeX, .13, pipeZ - (B ? .020 : .025), .032, .10, 'z');
  cyl(M.metal, pipeX, top - .09, pipeZ, .032, B ? .14 : .22, 'z');
  if (B) box(M.edge, pipeX, top, back - .075, .12, .12, .15);

  // Two comparison passes: lighter bake, efficient onggi lids, recessed signs,
  // visible workshop equipment and all details inside the exact catalog bounds.
  return { materials, textures: await sharedTextures(), bake: { strength: .15 } };
}

// L15 rowing boathouses and canoe operations buildings. A and B share each
// building's construction, retaining their measured original roofs and wings.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld136-art.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const rgba = c => [...c.map(v => Math.pow(v / 255, 2.2)), 1];
const B = box;
const soft = (m, x, y, z, w, h, d, r = .018) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 20 });
const C = (m, x, y, z, r, h, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, h, { axis, seg, res: 20 });

function materials(expanded, office) {
  const mats = [], M = {};
  const add = (name, c, extra = {}) => { M[name] = mats.length; mats.push({ name, ...(c ? { color: rgba(c) } : {}), ...extra }); };
  add('wall', expanded ? mix(office ? PALETTE.mint : PALETTE.peach, PALETTE.ivory, .24) : mix(PALETTE.ivory, PALETTE.butter, .12));
  add('inside', PALETTE.ivory);
  add('trim', PALETTE.ivory);
  add('accent', expanded ? PALETTE.navy : PALETTE.teal);
  add('roof', mix(PALETTE.navy, PALETTE.teal, expanded ? .12 : .32));
  add('seam', mix(PALETTE.navy, PALETTE.teal, .5));
  add('canopy', expanded ? PALETTE.teal : PALETTE.sage);
  add('stone', PALETTE.sand);
  add('steel', PALETTE.warmGrey);
  add('dark', PALETTE.charcoal);
  add('gold', PALETTE.brass);
  add('clay', PALETTE.clay);
  add('green', mix(PALETTE.teal, PALETTE.sage, .35));
  add('leaf', PALETTE.sage);
  add('boat1', expanded ? PALETTE.sky : PALETTE.mint);
  add('boat2', expanded ? PALETTE.peach : PALETTE.butter);
  // Original opaque glazing is already stored in linear RGB. Keep its clean,
  // flat green glass rather than replacing it with a reflection texture.
  M.glass = mats.length; mats.push({ name: 'original clean jade glass', color: [.3467, .624, .5583, 1] });
  add('wood', null, { texture: 1 });
  add('floor', null, { texture: 2 });
  add('lettering', null, { texture: 0 });
  return { M, mats };
}

function surface(m, verts, normal, uv = null) {
  const positions = verts.flat(), normals = verts.flatMap(() => normal), uvs = uv || verts.flatMap(p => [p[0], p[2]]);
  const indices = [];
  for (let i = 1; i < verts.length - 1; i++) {
    const a = verts[0], b = verts[i], c = verts[i + 1], ab = b.map((v, k) => v - a[k]), ac = c.map((v, k) => v - a[k]);
    const cross = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    indices.push(...(cross.reduce((s, v, k) => s + v * normal[k], 0) < 0 ? [0, i + 1, i] : [0, i, i + 1]));
  }
  const min = [0, 1, 2].map(k => Math.min(...verts.map(v => v[k]))), max = [0, 1, 2].map(k => Math.max(...verts.map(v => v[k])));
  const part = { material: m, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part); return part;
}

function line(m, a, b, t = .02) {
  const d = b.map((v, k) => v - a[k]), length = Math.hypot(...d), p = B(m, 0, 0, 0, t, t, length);
  transform(p, { rotX: -Math.asin(d[1] / length) * 180 / Math.PI });
  transform(p, { rotY: Math.atan2(d[0], d[2]) * 180 / Math.PI, move: a.map((v, k) => (v + b[k]) / 2) });
  return p;
}

// A local facade uses u across the wall and n outward from it. All surface
// layers use distinct depths; signs, glass and frames never share a plane.
function face(x, z, side = '+z') {
  const angle = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[side];
  const point = (u, y, n = 0) => {
    const a = angle * Math.PI / 180;
    return [x + u * Math.cos(a) + n * Math.sin(a), y, z - u * Math.sin(a) + n * Math.cos(a)];
  };
  return { side, point, box(m, u, y, n, w, h, d) { return transform(B(m, u, y, n, w, h, d), { rotY: angle, move: [x, 0, z] }); } };
}

function label(M, f, u, y, n, w, h, tile) {
  const p = f.point(u, y, n), q = decal(M.lettering, ...p, w, h, f.side);
  let rect;
  if (tile < 4) rect = [(tile % 2) * 256, Math.floor(tile / 2) * 64, 256, 64];
  else if (tile < 12) rect = [(tile - 4) * 64, 128, 64, 48];
  else rect = [(tile - 12) * 256, 176, 256, 80];
  for (let i = 0; i < q.uvs.length; i += 2) { q.uvs[i] = (rect[0] + q.uvs[i] * rect[2]) / 512; q.uvs[i + 1] = (rect[1] + q.uvs[i + 1] * rect[3]) / 256; }
}

function sign(M, f, u, y, w, h, tile, n = .055) {
  f.box(M.gold, u, y, (n + .0275) / 2, w + .045, h + .045, n + .0275);
  label(M, f, u, y, n + .031, w, h, tile);
}

function window(M, f, u, y, w = .64, h = .7, life = 0) {
  // Casing touches the wall. The pane lies 2 cm behind the mullions.
  f.box(M.trim, u, y, .022, w + .13, h + .13, .045);
  f.box(M.glass, u, y, .087, w, h, .012);
  for (const s of [-1, 1]) {
    f.box(M.trim, u + s * (w / 2 + .0325), y, .075, .065, h + .13, .08);
    f.box(M.trim, u, y + s * (h / 2 + .0325), .075, w, .065, .08);
  }
  f.box(M.trim, u, y, .105, .035, h, .024);
  f.box(M.trim, u, y - .05, .105, w, .035, .024);
  f.box(M.trim, u, y - h / 2 - .07, .09, w + .22, .07, .19);
  // A narrow blind and small sill objects read as life inside the flat glass.
  f.box(M.inside, u - w * .39, y + .04, .097, .065, h * .82, .006);
  if (life % 3 === 0) {
    f.box(M.clay, u + .18, y - h / 2 + .045, .1, .09, .075, .012);
    f.box(M.green, u + .18, y - h / 2 + .12, .101, .08, .08, .012);
  } else if (life % 3 === 1) {
    for (let i = 0; i < 3; i++) f.box([M.boat1, M.gold, M.boat2][i], u + .09 + i * .035, y - h / 2 + .07, .099, .026, .11 + i * .01, .008);
  }
}

function door(M, f, width, height, floor = .18, back = false) {
  f.box(M.trim, 0, floor + height / 2, -.08, width + .16, height + .1, .16);
  f.box(M.accent, 0, floor + height / 2, -.03, width, height, .06);
  for (const s of [-1, 1]) f.box(M.trim, s * (width / 2 + .04), floor + height / 2, -.005, .08, height + .08, .045);
  f.box(M.trim, 0, floor + height + .04, -.005, width, .08, .045);
  for (let i = -1; i <= 1; i++) f.box(M.gold, width * i * .28, floor + height / 2, .005, .018, height - .2, .008);
  f.box(M.glass, 0, floor + height * .71, .009, width * .67, height * .27, .008);
  f.box(M.steel, width * .3, floor + height * .5, .027, .025, .22, .04);
  f.box(M.stone, 0, .055, -.09, width + .24, .11, .24);
  if (!back) {
    f.box(M.gold, 0, floor + height + .33, -.1, .18, .04, .22);
    f.box(M.inside, 0, floor + height + .28, -.025, .14, .07, .065);
    label(M, f, 0, floor + height * .38, .017, Math.min(.33, width * .8), .13, 6);
  } else label(M, f, 0, floor + height * .7, .02, .32, .18, 10);
}

function pot(M, x, z, size = .24, base = 0) {
  C(M.clay, x, base + .14, z, size / 2, .28);
  C(M.gold, x, base + .265, z, size * .53, .035);
  C(M.dark, x, base + .286, z, size * .43, .012);
  B(M.green, x, base + .38, z, .026, .19, .026);
  for (const [dx, dy, dz] of [[-.07, .38, 0], [.07, .43, .02], [0, .49, -.04]]) soft(M.leaf, x + dx, base + dy, z + dz, .14, .11, .09, .035);
}

function bench(M, x, z, w = 1.15, floor = 0) {
  for (const s of [-1, 1]) {
    B(M.accent, x + s * w * .36, floor + .2, z, .07, .4, .27);
    B(M.accent, x + s * w * .36, floor + .46, z - .13, .045, .38, .045);
  }
  for (let i = 0; i < 3; i++) soft(M.wood, x, floor + .42, z - .12 + i * .12, w, .045, .1, .01);
  for (let i = 0; i < 2; i++) B(M.wood, x, floor + .56 + i * .095, z - .145, w, .075, .04);
}

function bin(M, x, z, floor = 0) {
  soft(M.accent, x, floor + .25, z, .29, .5, .28, .025);
  B(M.dark, x, floor + .48, z + .142, .2, .055, .008);
  B(M.trim, x, floor + .51, z, .31, .04, .3);
  label(M, face(x, z + .146), 0, floor + .27, .003, .22, .16, 9);
}

function ac(M, f, u, y, w = .65, h = .4, depth = .2) {
  for (const s of [-1, 1]) {
    f.box(M.steel, u + s * w * .32, y - h / 2 - .06, depth / 2, .045, .045, depth + .03);
    f.box(M.steel, u + s * w * .32, y - h / 2 - .015, .025, .045, .18, .05);
  }
  f.box(M.trim, u, y, depth / 2 + .012, w, h, depth);
  const p = f.point(u - w * .18, y, depth + .018);
  C(M.steel, ...p, h * .34, .016, f.side.endsWith('z') ? 'z' : 'x', 12);
  for (let i = 0; i < 4; i++) f.box(M.seam, u + w * .27, y - h * .27 + i * h * .18, depth + .027, w * .24, .018, .012);
  for (let i = 0; i < 3; i++) f.box(M.trim, u - w * .18, y - h * .22 + i * h * .22, depth + .03, h * .6, .016, .012);
}

function downpipe(M, x, z, top, bottom = .12) {
  C(M.accent, x, (top + bottom) / 2, z, .031, top - bottom);
  for (const y of [.38, top * .5, top - .2]) B(M.steel, x, y, z + .035, .09, .045, .12);
}

function rescueRing(M, f, u, y) {
  f.box(M.accent, u, y + .13, .015, .11, .22, .03);
  // A real hollow rescue ring: twelve arc sections, with four simple tube
  // facets and alternating painted bands. Its rear touches the mounting clip.
  for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) {
    const point = (a, b) => f.point(u + (.17 + .035 * Math.cos(b)) * Math.cos(a), y + (.17 + .035 * Math.cos(b)) * Math.sin(a), .055 + .035 * Math.sin(b));
    const a0 = i * Math.PI / 6, a1 = (i + 1) * Math.PI / 6, b0 = j * Math.PI / 2, b1 = (j + 1) * Math.PI / 2;
    const a = (a0 + a1) / 2, b = (b0 + b1) / 2;
    const origin = f.point(0, 0, 0), normal = f.point(Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)).map((v, k) => v - origin[k]);
    surface(Math.floor(i / 3) % 2 ? M.trim : M.clay, [point(a0, b0), point(a1, b0), point(a1, b1), point(a0, b1)], normal);
  }
}

function gable(M, W, back, front, eave, ridge, zc, H) {
  const run = (front - back) / 2, slope = (ridge - eave) / run;
  for (const side of [-1, 1]) {
    const z = side < 0 ? back : front, n = [0, 1, side * slope], len = Math.hypot(...n);
    surface(M.roof, [[-W / 2, eave, z], [W / 2, eave, z], [W / 2, ridge, zc], [-W / 2, ridge, zc]], n.map(v => v / len));
  }
  for (const s of [-1, 1]) surface(M.roof, [[s * W / 2, eave - .1, back], [s * W / 2, eave - .1, front], [s * W / 2, eave, front], [s * W / 2, ridge, zc], [s * W / 2, eave, back]], [s, 0, 0]);
  for (const z of [back, front]) B(M.roof, 0, eave - .05, z, W, .12, .09);
  C(M.roof, 0, H - .05, zc, .05, W, 'x', 6);
  for (let x = -W / 2 + .55; x < W / 2 - .2; x += .78) for (const z of [back + .045, front - .045]) line(M.seam, [x, eave + .008, z], [x, ridge - .025, zc + Math.sign(z - zc) * .13], .014);
}

function barrel(M, cx, W, back, front, eave, H) {
  const arc = Array.from({ length: 17 }, (_, i) => [cx + W / 2 * Math.cos(i * Math.PI / 16), eave + (H - eave) * Math.sin(i * Math.PI / 16)]);
  for (let i = 0; i < 16; i++) {
    const [x0, y0] = arc[i], [x1, y1] = arc[i + 1], dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy);
    surface(M.roof, [[x0, y0, back], [x0, y0, front], [x1, y1, front], [x1, y1, back]], [dy / l, -dx / l, 0]);
  }
  for (const [z, s] of [[back, -1], [front, 1]]) surface(M.trim, [[cx, eave, z], ...arc.map(([x, y]) => [x, y, z])], [0, 0, s]);
  for (const x of [cx - W / 2 + .045, cx + W / 2 - .045]) B(M.roof, x, eave - .035, (back + front) / 2, .09, .1, front - back);
  for (const fraction of [-.8, -.6, -.4, .4, .6, .8]) {
    const x = cx + W / 2 * fraction, y = eave + (H - eave) * Math.sqrt(1 - fraction * fraction);
    B(M.seam, x, y + .004, (front + back) / 2, .016, .016, front - back - .03);
  }
}

function hip(M, hw, back, front, eave, H) {
  const zc = (back + front) / 2, rw = hw / 2;
  const a = [-hw, eave, front], b = [hw, eave, front], c = [hw, eave, back], d = [-hw, eave, back], e = [-rw, H, zc], f = [rw, H, zc];
  for (const verts of [[a, b, f, e], [c, d, e, f], [b, c, f], [d, a, e]]) {
    const ab = verts[1].map((v, i) => v - verts[0][i]), ac = verts[2].map((v, i) => v - verts[0][i]);
    let n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]], l = Math.hypot(...n); if (n[1] < 0) n = n.map(v => -v);
    surface(M.roof, verts, n.map(v => v / l));
  }
  for (const z of [back, front]) B(M.roof, 0, eave, z, 2 * hw, .12, .1);
  for (const x of [-hw, hw]) B(M.roof, x, eave, zc, .1, .12, front - back);
  for (const s of [-1, 1]) for (const x of [-.8, 0, .8]) line(M.seam, [x, eave + .012, s < 0 ? back + .05 : front - .05], [x, H - .035, zc + s * .14], .014);
}

function boat(M, x, y, z, length, width, color) {
  // A low polygon hull with pointed ends, a real open cockpit, seats and rim.
  const section = [[-length / 2, .015], [-length * .35, width * .43], [0, width / 2], [length * .35, width * .43], [length / 2, .015]];
  for (let i = 0; i < section.length - 1; i++) for (const s of [-1, 1]) {
    const [z0, r0] = section[i], [z1, r1] = section[i + 1];
    surface(color, [[x + s * r0, y, z + z0], [x + s * r1, y, z + z1], [x + s * r1 * .65, y - .17, z + z1], [x + s * r0 * .65, y - .17, z + z0]], [s, .15, 0]);
    line(M.trim, [x + s * r0, y + .006, z + z0], [x + s * r1, y + .006, z + z1], .018);
  }
  surface(color, section.map(([dz, r]) => [x + r * .65, y - .17, z + dz]).concat([...section].reverse().map(([dz, r]) => [x - r * .65, y - .17, z + dz])), [0, 1, 0]);
  for (const dz of [-length * .19, length * .19]) B(M.wood, x, y - .025, z + dz, width * .92, .035, .12);
  for (const dz of [-length * .3, length * .3]) {
    B(M.accent, x, y - .235, z + dz, width + .15, .07, .065);
    for (const s of [-1, 1]) B(M.steel, x + s * (width / 2 + .035), y - .25, z + dz, .04, .22, .08);
  }
}

function oars(M, f, u, floor, count = 3) {
  f.box(M.wood, u, floor + .95, .055, count * .19 + .1, .08, .11);
  for (let i = 0; i < count; i++) {
    const p = u + (i - (count - 1) / 2) * .19;
    f.box(M.wood, p, floor + 1.1, .105, .025, 1.65, .025);
    f.box(i % 2 ? M.boat2 : M.boat1, p, floor + .38, .108, .13, .36, .035);
    f.box(M.gold, p, floor + 1.94, .11, .07, .04, .035);
  }
}

function boathouse(row, M, expanded) {
  const W = expanded ? 7.6744 : 7.12, cx = expanded ? -.7 : 0;
  const back = expanded ? -3.2632 : -3.386, front = expanded ? 3.1732 : 3.294, eave = expanded ? 3.83 : 3.33;
  const depth = front - back, zc = (front + back) / 2, bay = W / 3;
  B(M.stone, cx, .09, zc, W, .18, depth);
  B(M.floor, cx, .184, zc, W - .32, .008, depth - .28, { uv: 1.8 });
  B(M.wall, cx, (eave + .18) / 2, back + .06, W, eave - .18, .15);
  for (const s of [-1, 1]) B(M.wall, cx + s * (W / 2 - .08), (eave + .18) / 2, zc, .16, eave - .18, depth);
  // Lighter interior liners touch the three retained walls. The front stays open.
  B(M.inside, cx, 1.48, back + .143, W - .32, 2.6, .012);
  for (const s of [-1, 1]) B(M.inside, cx + s * (W / 2 - .167), 1.48, zc, .012, 2.6, depth - .2);
  for (let i = 0; i <= 3; i++) B(M.trim, cx - W / 2 + i * bay, (eave + .18) / 2, front - .07, .14, eave - .18, .14);
  B(M.wall, cx, eave - .105, front - .05, W, .45, .15);
  for (let i = 0; i < 3; i++) {
    const x = cx - W / 2 + (i + .5) * bay;
    B(M.gold, x, .2, zc, .06, .02, depth - .35);
    for (let j = 0; j < 3; j++) B(M.roof, x, eave - .155 - j * .12, front + .03, bay - .25, .07, .07);
    B(M.accent, x, .33, front - .065, bay - .15, .12, .035);
    label(M, face(x, front), 0, eave - .57, .065, .38, .18, 7);
    // The doorway occupies the original left pier in A; its bay remains a room.
    const bx = !expanded && i === 0 ? x + .38 : x;
    const len = expanded ? 4.4 : 4.45;
    boat(M, bx, .72, zc - .08, len, .48, i % 2 ? M.boat2 : M.boat1);
    for (const dz of [-1.25, 1.25]) {
      B(M.accent, bx, .33, zc + dz, .67, .08, .13);
      for (const s of [-1, 1]) B(M.accent, bx + s * .29, .28, zc + dz, .045, .2, .045);
    }
    // Ceiling strip fixtures hang from a beam, rather than floating in the bay.
    B(M.wood, x, eave - .24, zc, .065, .1, depth - .06);
    B(M.steel, x, eave - .32, .35, .08, .06, .8);
    B(M.inside, x, eave - .357, .35, .055, .016, .72);
  }
  if (expanded) barrel(M, cx, 7.9744, -3.4132, 3.3232, eave, row.h);
  else gable(M, row.w, -3.536, 3.444, eave, 4.13, -.046, row.h);
  sign(M, face(cx, expanded ? 3.3232 : 3.414), 0, expanded ? 3.855 : 3.355, 2.55, .69, expanded ? 1 : 0);
  for (const s of [-1, 1]) {
    B(M.gold, cx + s, eave - .19, front + .12, .045, .1, .22);
    if (expanded) B(M.gold, cx + s * 1.255, 3.855, 3.4092, .04, .69, .008);
  }
  rescueRing(M, face(cx + W / 6, front), 0, expanded ? 1.8 : 1.6);
  // Rear service door, true frame and threshold, tucked under the same roof.
  door(M, face(cx + W * .3, back - .02, '-z'), .7, 1.8, .18, true);
  downpipe(M, cx - W / 2 + .06, back - .09, eave - .02);
  downpipe(M, cx + W / 2 - .06, back - .09, eave - .02);
  for (const x of [cx - W * .2, cx + W * .2]) {
    const f = face(x, back - .02, '-z');
    f.box(M.accent, 0, 2.58, .014, .72, .36, .025);
    for (let i = 0; i < 4; i++) f.box(M.trim, 0, 2.46 + i * .075, .035, .65, .025, .018);
  }
  oars(M, face(cx - .4, back + .16), 0, .18, 4);
  const equipment = face(cx + W / 2 - .175, 1.4, '-x');
  equipment.box(M.wood, 0, 1.92, .035, 1.25, .07, .07);
  for (const u of [-.36, .17]) {
    equipment.box(M.gold, u, 1.85, .073, .035, .13, .045);
    for (const s of [-1, 1]) equipment.box(M.boat2, u + s * .1, 1.58, .088, .13, .4, .09);
    equipment.box(M.boat2, u, 1.75, .09, .28, .065, .085);
    equipment.box(M.trim, u, 1.53, .14, .29, .035, .012);
  }
  label(M, equipment, 0, 2.14, .018, .72, .25, 8);
  B(M.wood, cx + W * .29, .94, back + .55, .92, .06, .48);
  for (const dx of [-.37, .37]) for (const dz of [-.17, .17]) B(M.accent, cx + W * .29 + dx, .56, back + .55 + dz, .055, .76, .055);
  B(M.dark, cx + W * .29, 1.11, back + .48, .3, .23, .045);
  B(M.boat1, cx + W * .29, 1.11, back + .507, .25, .17, .008);
  bin(M, cx + W / 2 - .45, back + .5, .18);
  pot(M, cx - W / 2 + .5, back + .55, .25, .18);
  if (expanded) {
    const rackX = cx - bay;
    boat(M, rackX, 1.62, zc - .08, 4.4, .48, M.boat2);
    for (const dz of [-1.25, 1.25]) for (const s of [-1, 1]) B(M.accent, rackX + s * .29, .8, zc + dz, .045, 1.24, .045);
    // The low right-hand office and its original narrow parapet roof survive.
    B(M.stone, 3.7372, .1, -.045, 1.55, .16, 4.9773);
    B(M.wall, 3.7372, 1.28, -.045, 1.4, 2.2, 4.8273);
    B(M.roof, 3.7372, 2.445, -.045, 1.8, .13, 5.2273);
    for (const x of [2.8372, 4.6372]) B(M.trim, x, 2.52, -.045, .1, .28, 5.2273);
    for (const z of [-2.65865, 2.56865]) B(M.trim, 3.7372, 2.52, z, 1.8, .28, .1);
    for (const z of [-1.34837, 1.25837]) window(M, face(4.4372, z, '+x'), 0, 1.145, .6, .7, 0);
    for (const x of [3.3872, 4.0872]) window(M, face(x, -2.45865, '-z'), 0, 1.22, .266, .65, 1);
    B(M.trim, row.entrance.x, .94, 2.41865, .58, 1.52, .1);
    door(M, face(row.entrance.x, row.entrance.z), .42, 1.4);
    sign(M, face(3.7372, 2.36865), -.38, 1.88, .4, .25, 4, .024);
    ac(M, face(4.4372, -.05, '+x'), 0, 1.95, .65, .36, .17);
    pot(M, 4.3, 2.46, .22);
    bench(M, 1.86, 2.84, .95, .18);
    C(M.steel, 3.72, 2.82, -1.85, .17, .52);
    C(M.roof, 3.72, 3.09, -1.85, .22, .05);
  } else {
    B(M.wall, -3.06, 1.53, 3.254, 1.06, 2.7, .18);
    B(M.trim, -3.06, 1.04, 3.404, .81, 1.72, .12);
    door(M, face(row.entrance.x, row.entrance.z), .65, 1.6);
    sign(M, face(-3.06, 3.344), 0, 2.53, .4, .25, 4, .023);
    bench(M, .12, 2.88, 1.05, .18);
    pot(M, 3.25, 3.12, .24, .18);
    ac(M, face(3.56, -.15, '+x'), 0, 2.25, .7, .42, .1);
    C(M.steel, -2.4, 3.77, -2.45, .13, .38);
    C(M.roof, -2.4, 3.97, -2.45, .18, .04);
    // Original depth includes the entrance handle, not a new paved apron.
    B(M.steel, row.entrance.x + .2, .98, row.d / 2 - .012, .04, .13, .024);
  }
}

function operations(row, M, expanded) {
  const hw = expanded ? 2.8112 : 2.51, back = expanded ? -2.09085 : -2.22, front = expanded ? 1.34085 : 1.47;
  const top = expanded ? 4.48 : 2.98, floorHeight = expanded ? 4.3 / 3 : 1.4, stories = expanded ? 3 : 2;
  const zc = (front + back) / 2, depth = front - back;
  B(M.stone, 0, .1, zc, hw * 2 + .15, .16, depth + .15);
  B(M.wall, 0, (.18 + top) / 2, zc, hw * 2, top - .18, depth);
  for (const s of [-1, 1]) for (const z of [back + .045, front - .045]) B(M.trim, s * (hw - .035), (.18 + top) / 2, z, .07, top - .18, .12);
  for (let level = 1; level < stories; level++) {
    const y = .18 + level * floorHeight;
    for (const z of [front + .016, back - .016]) B(M.accent, 0, y, z, hw * 2 - .08, .055, .032);
    for (const x of [-hw - .016, hw + .016]) B(M.accent, x, y, zc, .032, .055, depth);
  }
  let life = 0;
  for (let level = 0; level < stories; level++) {
    const y = 1.145 + level * floorHeight;
    for (const x of [-hw * .56, hw * .56]) window(M, face(x, front), 0, y + (expanded ? .00833 : 0), .64, expanded ? .71667 : .7, life++);
    for (const s of [-1, 1]) for (const z of [zc - depth * .27, zc + depth * .27]) window(M, face(s * hw, z, s > 0 ? '+x' : '-x'), 0, y, .6, .7, life++);
  }
  for (const x of [-hw / 2, hw / 2]) window(M, face(x, back, '-z'), 0, 1.22, .6, .65, life++);
  door(M, face(row.entrance.x, row.entrance.z), .72, 1.4);
  rescueRing(M, face(-.69, front), 0, 1.57);
  sign(M, face(.67, front), 0, 1.72, .33, .22, 5, .025);
  sign(M, face(0, front), 0, 2.405, 1.8, .42, expanded ? 3 : 2, .071);
  const canopyW = expanded ? 3.37344 : 3.012, canopyFront = row.d / 2, canopyBack = canopyFront - 1;
  soft(M.canopy, 0, 2.165, (canopyFront + canopyBack) / 2, canopyW, .13, 1, .018);
  for (let x = -canopyW / 2 + .12; x < canopyW / 2 - .06; x += .37) B(M.trim, x, 2.232, (canopyFront + canopyBack) / 2, .13, .004, .97);
  B(M.canopy, 0, 2.105, canopyFront - .025, canopyW, .11, .05);
  for (const x of [-canopyW / 2 + .12, canopyW / 2 - .12]) {
    B(M.accent, x, 2.035, front + .2, .04, .1, .45);
    line(M.accent, [x, 1.85, front + .01], [x, 2.1, front + .45], .035);
  }
  // Original entrance steps, with room for the bench under the canopy.
  B(M.stone, 0, .04, front + .18, .9, .08, .28);
  B(M.trim, 0, .1, front + .3, .9, .08, .28);
  bench(M, -1.48, canopyFront - .4, 1.05);
  pot(M, .72, front + .5, .23);
  bin(M, hw - .25, front + .53);
  sign(M, face(hw - .49, front), 0, 1.8, .63, .42, 12, .025);
  // A complete rear service entrance sits between the original back windows.
  door(M, face(0, back - .025, '-z'), .66, 1.65, .18, true);
  for (const s of [-1, 1]) downpipe(M, s * (hw - .07), back - .075, top - .03);
  ac(M, face(hw, zc, '+x'), 0, 1.84, .62, .37, .16);
  sign(M, face(-hw, zc, '-x'), 0, 1.84, .65, .3, 13, .024);
  for (const x of [-.54, .54]) B(M.clay, x, .24, back - .08, .22, .48, .16);
  if (expanded) {
    B(M.roof, 0, 4.545, zc, 6.0224, .13, 3.8317);
    for (const x of [-3.0112, 3.0112]) B(M.trim, x, 4.62, zc, .1, .28, 3.8317);
    for (const z of [-2.29085, 1.54085]) B(M.trim, 0, 4.62, z, 6.0224, .28, .1);
    // Original rooftop machine stays at its original height and place.
    for (const x of [1.38672, 1.98672]) B(M.steel, x, 4.655, -1.06134, .08, .09, .42);
    B(M.trim, 1.68672, 4.95, -1.06134, .9, .5, .585);
    for (let i = 0; i < 4; i++) B(M.seam, 1.68672, 4.8 + i * .1, -.75484, .72, .035, .028);
    for (const x of [-1.86, -1.46]) B(M.steel, x, 4.67, -.9, .06, .12, .3);
    C(M.steel, -1.66, 4.91, -.9, .31, .4, 'y', 12);
    C(M.trim, -1.66, 5.12, -.9, .32, .035, 'y', 12);
    C(M.accent, -1.66, 4.91, -.9, .316, .032, 'y', 12);
    line(M.accent, [-1.4, 4.77, -.9], [-1.4, 4.77, -1.84], .045);
    B(M.accent, -1.4, 4.69, -1.84, .045, .2, .045);
    sign(M, face(-1.66, 1.34085), 0, 3.36, .5, .19, 11, .025);
  } else {
    hip(M, 2.71, -2.42, 1.67, 2.98, row.h);
    for (const x of [-1.1, 1.1]) {
      B(M.steel, x, 3.335, -1.72, .22, .27, .18);
      B(M.roof, x, 3.475, -1.72, .31, .04, .25);
    }
  }
}

export default async function make(row) {
  const expanded = /-b-v1$/.test(row.short || row.id || '') || /B ·/.test(row.name);
  const office = /-11-/.test(row.short || row.id || '') || /카누/.test(row.name);
  const { M, mats } = materials(expanded, office);
  if (office) operations(row, M, expanded); else boathouse(row, M, expanded);
  return { materials: mats, textures: await bundleTextures(), bake: { strength: .15 } };
}

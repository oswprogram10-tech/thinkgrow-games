import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures, RECTS } from './_bundle-bld457-art.mjs';

const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 30 };

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  positions.forEach((v, i) => { min[i % 3] = Math.min(min[i % 3], v); max[i % 3] = Math.max(max[i % 3], v); });
  return { min, max };
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const part of allParts().slice(first)) transform(part, { rotY: angle, move: [x, y, z] });
}

function label(M, rect, x, y, z, w, h, facing = '+z') {
  const part = decal(M.labels, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = part.uvs.map((q, i) => ((i % 2 ? v : u) + q * (i % 2 ? rh : rw)) / 256);
}

function foliage(M, x, y, z, rx, ry, rz, light = false) {
  const vertices = [[0, ry, 0], [0, -ry, 0], [-rx, 0, 0], [0, 0, rz], [rx, 0, 0], [0, 0, -rz]];
  const positions = vertices.flatMap(p => [x + p[0], y + p[1], z + p[2]]);
  allParts().push({ material: light ? M.leafLight : M.leaf, positions,
    normals: [[0, 1, 0], [0, -1, 0], [-1, 0, 0], [0, 0, 1], [1, 0, 0], [0, 0, -1]].flat(),
    uvs: Array(12).fill(0), indices: [0, 3, 2, 0, 4, 3, 0, 5, 4, 0, 2, 5, 1, 2, 3, 1, 3, 4, 1, 4, 5, 1, 5, 2],
    box: bounds(positions) });
}

function palette(kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [[.94, .86, .68, 1], [.96, .885, .70, 1], [.95, .865, .68, 1]][kind - 1]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('plinth', [.57758, .521, .41254, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('glass', [.34670, .62396, .55834, 1]);
  add('canopy', [.14413, .28744, .34191, 1]);
  add('door', [[.10, .25, .20, 1], [.10, .20, .29, 1], [.30, .115, .060, 1]][kind - 1]);
  add('accent', [[.10, .29, .22, 1], [.12, .235, .34, 1], [.38, .16, .08, 1]][kind - 1]);
  add('brass', [.61721, .40198, .16513, 1]);
  add('iron', rgba(P.charcoal, .38)); add('steel', rgba(P.steel, .52));
  add('pipe', rgba(P.teal, .58)); add('lamp', rgba(P.butter));
  add('curtain', rgba(P.ivory, .92)); add('cloth', rgba([P.blush, P.sky, P.peach][kind - 1], .8));
  add('pot', rgba(P.clay, .8)); add('leaf', rgba(P.sage, .38)); add('leafLight', rgba(P.mint, .57));
  add('wood', [1, 1, 1, 1], { texture: 1 }); add('labels', [1, 1, 1, 1], { texture: 0 });
  return { materials, M };
}

// The source's floor pitch is 1.65 m, including its deliberately miniature door.
// All three share the same x/z plan. Only podium, tower and link levels change.
export function form(row, kind) {
  const podiumFloors = kind === 1 ? 2 : 1, bottom = .16 + podiumFloors * 1.65;
  return { kind, bottom, podiumFloors,
    podium: { x: 0, z: -.26, w: row.w - .4, d: row.d - .92, bottom: .16, floors: podiumFloors },
    towers: [
      { x: -3.2, z: -.46, w: 3.8, d: 4.3, bottom, floors: 10 },
      { x: 3.2, z: -.46, w: 3.8, d: 4.3, bottom, floors: kind === 1 ? 10 : kind === 2 ? 11 : 12 },
    ],
    link: kind === 2 ? { x: 0, z: -.26, w: 3.4, d: 2.5, bottom, floors: 3 }
      : kind === 3 ? { x: 0, z: -.26, w: 4.2, d: 2, bottom: 11.71, floors: 1 } : null,
  };
}

function flatRoof(M, b) {
  const y = b.bottom + b.floors * 1.65, w = b.w + .3, d = b.d + .3;
  box(M.roof, b.x, y + .065, b.z, w, .13, d);
  // Four independent cream parapets: the source has no rooftop equipment.
  for (const s of [-1, 1]) {
    box(M.wall, b.x + s * w / 2, y + .14, b.z, .1, .28, d);
    box(M.wall, b.x, y + .14, b.z + s * d / 2, w, .28, .1);
  }
}

function solid(M, b, bridge = false) {
  const height = b.floors * 1.65;
  box(M.plinth, b.x, b.bottom - .08, b.z, b.w + .08, .16, b.d + .08);
  box(bridge ? M.canopy : M.wall, b.x, b.bottom + height / 2, b.z, b.w, height, b.d);
  for (let floor = 1; floor < b.floors; floor++) {
    box(M.trim, b.x, b.bottom + floor * 1.65 + .0025, b.z, b.w + .09, .075, b.d + .09);
  }
  flatRoof(M, b);
}

function sill(M, width) {
  // An indexed eight-corner solid gives every source window its projecting
  // 70 mm sill without multiplying 24 vertices across almost 300 windows.
  const positions = [], normals = [];
  for (const z of [-.04, .15]) for (const y of [-.49, -.42]) for (const x of [-width / 2, width / 2]) {
    positions.push(x, y, z);
    const n = [Math.sign(x) * .35, y < -.455 ? -.8 : .8, z < 0 ? -.35 : .35], length = Math.hypot(...n);
    normals.push(...n.map(v => v / length));
  }
  allParts().push({ material: M.trim, positions, normals, uvs: Array(16).fill(0),
    indices: [4, 5, 7, 4, 7, 6, 1, 0, 2, 1, 2, 3, 0, 4, 6, 0, 6, 2,
      5, 1, 3, 5, 3, 7, 2, 6, 7, 2, 7, 3, 0, 1, 5, 0, 5, 4], box: bounds(positions) });
}

function pane(M, x, y, z, w, angle, index) {
  const h = .9, gw = w - .13, gh = h - .13;
  local(x, y, z, angle, () => {
    // Twelve indexed rim vertices retain the 65 mm border and 75 mm depth.
    // No full backing panel sits coplanar with the glazing.
    const corners = (ww, hh, zz) => [[-ww / 2, -hh / 2, zz], [ww / 2, -hh / 2, zz], [ww / 2, hh / 2, zz], [-ww / 2, hh / 2, zz]];
    const positions = [...corners(w, h, .0625), ...corners(gw, gh, .0625), ...corners(w, h, -.0125)].flat();
    const indices = [];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      indices.push(i, j, j + 4, i, j + 4, i + 4, j, i, i + 8, j, i + 8, j + 8);
    }
    allParts().push({ material: M.trim, positions, normals: Array.from({ length: 12 }, () => [0, 0, 1]).flat(),
      uvs: Array(24).fill(0), indices, box: bounds(positions) });
    // Clean opaque green source glazing, with original 35 mm cross mullions.
    decal(M.glass, 0, 0, .09, gw, gh, '+z');
    decal(M.trim, 0, 0, .112, .035, gh, '+z');
    decal(M.trim, 0, -.0475, .114, gw, .035, '+z');
    if (index % 4 === 0) {
      for (const s of [-1, 1]) decal(M.curtain, s * (gw / 2 - .033), .012, .099, .045, gh - .03, '+z');
    }
    if (index % 17 === 2) {
      // Small books and a curtain edge sit inside the framed window recess.
      // The glass itself remains a uniform, opaque source-green plane.
      decal(M.cloth, -gw / 2 + .042, .025, .098, .065, gh - .055, '+z');
      for (let i = 0; i < 3; i++) decal(i === 1 ? M.cloth : M.wood,
        -.10 + i * .075, -.29 + i % 2 * .015, .102, .052, .14 + i % 2 * .03, '+z');
    }
    sill(M, w + .09);
    if (index % 23 === 0) {
      decal(M.pot, gw * .21, -.31, .101, .10, .10, '+z');
      foliage(M, gw * .21, -.19, .104, .075, .085, .012, true);
    }
  });
}

function windows(M, b, counter, primary = false, connected = false) {
  const nx = Math.max(1, Math.floor(b.w / 1.2)), nz = Math.max(1, Math.floor(b.d / 1.4));
  for (let floor = 0; floor < b.floors; floor++) {
    const y = b.bottom + .88 + floor * 1.65;
    for (const s of [-1, 1]) {
      for (let i = 0; i < nx; i++) {
        const dx = (i - (nx - 1) / 2) * b.w / (nx + 1);
        if (primary && floor === 0 && s === 1 && Math.abs(dx) < 1) continue;
        pane(M, b.x + dx, y, b.z + s * (b.d / 2 + .025), .79, s === 1 ? 0 : 180, counter.value++);
      }
      // Link end walls are wholly inside the towers; there is no visible glazing
      // there. Omit those buried panes instead of spending the point budget.
      for (let i = 0; !connected && i < nz; i++) {
        const dz = (i - (nz - 1) / 2) * b.d / (nz + 1);
        pane(M, b.x + s * (b.w / 2 + .025), y, b.z + dz, .73, s * 90, counter.value++);
      }
    }
  }
}

function porch(M, row, kind) {
  const x = row.entrance.x, wall = 2.54, door = 2.695;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1 || row.entrance.z < wall || row.entrance.z > 3.26)
    throw Error('Expected source +z entrance beneath the open canopy');
  box(M.canopy, x, 1.69, 2.9, 1.42, .1, .72);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .53, .82, 3.13, .065, 1.64, .065);
    box(M.trim, x + s * .455, .87, 2.6, .07, 1.42, .08);
    box(M.door, x + s * .419, .81, (wall + door) / 2, .02, 1.3, door - wall);
  }
  box(M.trim, x, 1.545, 2.6, .84, .07, .08);
  // Preserve the recessed door behind the open posts, as on the source.
  box(M.door, x, .81, door - .03, .82, 1.3, .06);
  for (const dx of [-.246, 0, .246]) box(M.brass, x + dx, .81, door + .009, .018, 1.1, .012);
  box(M.brass, x + .24, .82, door + .063, .027, .19, .04);
  for (const y of [.76, .88]) box(M.brass, x + .24, y, door + .037, .027, .018, .065);
  box(M.plinth, x, .04, 2.82, 1.34, .08, .5);
  box(M.trim, x, .105, 2.72, 1.1, .05, .3);
  box(M.iron, x, .134, 2.82, .62, .008, .14);
  box(M.canopy, x, 1.62, 3.24, 1.42, .04, .035);
  for (let i = 0; i < 7; i++) box(M.trim, x - .6 + i * .2, 1.62, 3.260 - .001, .032, .035, .002);
  const signZ = kind === 1 ? wall + .03 : 2.769;
  roundedBox(M.accent, x, 1.925, signZ, 2.35, .31, .06, .012, soft);
  label(M, RECTS.names[kind - 1], x, 1.925, signZ + .034, 2.28, .27);
  for (const s of [-1, 1]) {
    box(M.iron, x + s * .64, 1.32, wall + .027, .09, .18, .054);
    roundedBox(M.lamp, x + s * .64, 1.32, wall + .066, .065, .13, .03, .007, soft);
    box(M.accent, x + s * .64, 1.422, wall + .04, .13, .025, .10);
  }
  box(M.accent, x - .94, 1.36, wall + .025, .36, .15, .05);
  label(M, RECTS.numbers[kind - 1], x - .94, 1.36, wall + .054, .33, .12);
  box(M.accent, x + .85, 1.10, wall + .035, .11, .21, .07);
  for (let i = 0; i < 3; i++) decal(M.steel, x + .85, 1.14 - i * .04, wall + .075, .06, .012, '+z');
  label(M, RECTS.entry, x, 1.525, door + .007, .34, .09);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .14 * scale, z, .14 * scale, .28 * scale, { seg: 8, res: 30 });
  cylinder(M.trim, x, .27 * scale, z, .15 * scale, .035 * scale, { seg: 8, res: 30 });
  box(M.wood, x, .39 * scale, z, .025, .25 * scale, .025);
  for (let i = 0; i < 4; i++) foliage(M, x + Math.sin(i * 2.4) * .065 * scale,
    (.38 + i * .06) * scale, z + Math.cos(i * 2.4) * .05 * scale, .13 * scale, .13 * scale, .10 * scale, i % 2 === 0);
}

function street(M, kind) {
  const z = 2.84, bx = -2.82, width = 1.18;
  for (const s of [-1, 1]) {
    box(M.iron, bx + s * .4, .18, z, .055, .36, .27);
    box(M.iron, bx + s * .4, .51, z - .12, .035, .49, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, bx, .385, z - .09 + i * .09, width, .05, .073);
  for (let i = 0; i < 2; i++) box(M.wood, bx, .57 + i * .1, z - .125, width, .075, .035);
  plant(M, -4.64, 2.84, .92); plant(M, 4.64, 2.84, 1.03);
  for (let i = 0; i < 2; i++) {
    const x = 2.83 + i * .38;
    roundedBox(i ? M.accent : M.pipe, x, .22, 2.81, .29, .44, .25, .018, soft);
    box(M.iron, x, .46, 2.81, .32, .04, .28);
    label(M, RECTS.recycling, x, .29, 2.94, .25, .08);
  }
  // Mailboxes and the community notice are flush-mounted with a physical offset.
  for (let i = 0; i < 3; i++) {
    const x = -1.25 - i * .22;
    box(M.accent, x, .92, 2.605, .19, .25, .13);
    box(M.brass, x, .975, 2.678, .125, .018, .012);
  }
  label(M, RECTS.mail, -1.47, .71, 2.547, .48, .105);
  box(M.wood, 1.19, 1.12, 2.574, .52, .36, .068);
  label(M, RECTS.notice, 1.19, 1.12, 2.612, .47, .31);
  // The secondary window shade and flower box pick out each scheme's accent.
  box(M.accent, -4.0444, 1.515, 2.69, .95, .055, .3);
  box(M.accent, -4.0444, 1.465, 2.831, .95, .065, .018);
  for (let i = 0; i < 5; i++) box(M.trim, -4.42 + i * .188, 1.465, 2.843, .03, .05, .006);
  box(M.pot, 1.7333, .445, 2.655, .58, .14, .21);
  for (const s of [-1, 1]) box(M.iron, 1.7333 + s * .22, .39, 2.584, .035, .2, .088);
  for (let i = 0; i < 4; i++) {
    const x = 1.5133 + i * .1467;
    foliage(M, x, .56 + i % 2 * .025, 2.66, .10, .09, .065, i % 2 === 0);
    decal(M.cloth, x, .66 + i % 2 * .025, 2.725, .045, .045, '+z');
  }
}

function utilities(M, f) {
  // The modest condenser sits on the front podium wall, between windows.
  const x = 4.0444, z = 2.54, y = .34;
  for (const s of [-1, 1]) {
    box(M.iron, x + s * .22, y - .18, z + .105, .035, .035, .21);
    box(M.iron, x + s * .22, y - .105, z + .018, .035, .16, .036);
  }
  roundedBox(M.trim, x, y, z + .112, .6, .33, .21, .018, soft);
  cylinder(M.iron, x - .11, y, z + .225, .12, .015, { axis: 'z', seg: 10, res: 30 });
  cylinder(M.steel, x - .11, y, z + .237, .038, .012, { axis: 'z', seg: 8, res: 30 });
  for (let i = 0; i < 4; i++) box(M.steel, x + .19, y - .085 + i * .055, z + .224, .13, .016, .014);
  box(M.pipe, x + .31, y - .075, z + .025, .035, .32, .05);
  for (const s of [-1, 1]) {
    const px = s * 4.94, back = -3.06, top = f.bottom - .12;
    cylinder(M.pipe, px, (top + .14) / 2, back - .08, .03, top - .14, { seg: 8, res: 30 });
    for (const yy of [.4, top - .2]) box(M.iron, px, yy, back - .039, .08, .03, .08);
    box(M.pipe, px, .14, back - .11, .06, .06, .12);
  }
}

function skybridge(M, f) {
  if (f.kind !== 3) return;
  // This is the original bridge balcony, not an added roof terrace.
  box(M.plinth, 0, 11.765, .94, 4.2, .11, .58);
  box(M.trim, 0, 12.3175, 1.23, 4.2, .055, .055);
  for (let i = 0; i < 8; i++) box(M.canopy, -2.1 + i * .6, 12.04, 1.23, .035, .5, .035);
  for (const s of [-1, 1]) {
    box(M.trim, s * 2.1, 12.535, 1.14, .08, 1.65, .08);
    // Narrow underside returns connect the existing posts to their own roof.
    box(M.trim, s * 2.1, 13.32, .94, .08, .08, .48);
  }
}

function towerNumbers(M, f) {
  for (let i = 0; i < f.towers.length; i++) {
    const b = f.towers[i], y = b.bottom + b.floors * 1.65 - 1.43;
    for (const s of [-1, 1]) {
      const z = b.z + s * (b.d / 2 + .027);
      box(M.accent, b.x, y, z, .55, .32, .054);
      label(M, RECTS.towers[i], b.x, y, z + s * .031, .50, .28, s === 1 ? '+z' : '-z');
    }
  }
}

function check(row) {
  const target = [row.w, row.h, row.d], positions = allParts().flatMap(p => p.positions), b = bounds(positions);
  for (let k = 0; k < 3; k++) {
    const expected = k === 1 ? 0 : -target[k] / 2;
    if (Math.abs(b.min[k] - expected) > 1e-6 || Math.abs(b.max[k] - b.min[k] - target[k]) > 1e-6)
      throw Error(`Linked towers exact bounds axis ${k}: ${b.min[k]} .. ${b.max[k]}, target ${target[k]}`);
  }
  const points = positions.length / 3;
  if (points > 15000) throw Error(`Linked towers point budget: ${points}`);
}

export default async function make(row) {
  const kind = Number(row.short.match(/towers-(\d+)/)[1]), f = form(row, kind), { materials, M } = palette(kind);
  solid(M, f.podium);
  for (const b of f.towers) solid(M, b);
  if (f.link) solid(M, f.link, kind === 3);
  const counter = { value: 0 };
  windows(M, f.podium, counter, true);
  for (const b of f.towers) windows(M, b, counter);
  if (f.link) windows(M, f.link, counter, false, true);
  skybridge(M, f); towerNumbers(M, f); porch(M, row, kind); street(M, kind); utilities(M, f);
  check(row);
  // Visual passes: lighten the bake, restore every sill, and make the occupied
  // windows, tower numbers and street fixtures readable without extra roof props.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

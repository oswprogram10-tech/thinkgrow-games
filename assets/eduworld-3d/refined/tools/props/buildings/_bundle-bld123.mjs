// Aquarium / zoo A+B: dimensions below were measured from the original meshes.
// In particular, retain the original roof footprints, offset upper rooms, narrow
// pitched aquarium canopy and the zoo's 2.06558 m radius entrance drum.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld123-art.mjs';

const M = { wall: 0, trim: 1, roof: 2, stone: 3, glass: 4, art: 5, wood: 6,
  metal: 7, dark: 8, accent: 9, light: 10, leaf: 11, soil: 12, name: 13,
  door: 14, labels: 15, flower: 16, inside: 17, gold: 18, curtain: 19 };
const rgb = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const soft = { seg: 1, res: 12 };

function surface(material, points, hint = [0, 1, 0]) {
  let p = points;
  const cross = q => {
    const a = q[1].map((v, k) => v - q[0][k]), b = q[2].map((v, k) => v - q[0][k]);
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  };
  let n = cross(p);
  if (n.reduce((s, v, k) => s + v * hint[k], 0) < 0) { p = [...p].reverse(); n = cross(p); }
  const length = Math.hypot(...n) || 1;
  const part = { material, positions: p.flat(), normals: p.flatMap(() => n.map(v => v / length)),
    uvs: p.flatMap(q => [q[0], q[2]]), indices: p.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3],
    box: { min: [0, 1, 2].map(k => Math.min(...p.map(q => q[k]))), max: [0, 1, 2].map(k => Math.max(...p.map(q => q[k]))) } };
  allParts().push(part);
  return part;
}

function cell(material, x, y, z, w, h, region, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = region;
  p.uvs = [u, v + rh, u + rw, v + rh, u + rw, v, u, v];
  return p;
}
const label = (index, x, y, z, w, h, facing = '+z') => cell(M.labels, x, y, z, w, h,
  [index % 4 / 4, Math.floor(index / 4) / 4, .25, .25], facing);
const name = (aquarium, x, y, z, w, h) => cell(M.name, x, y, z, w, h, [0, aquarium ? 0 : .5, 1, .5]);
const compactName = (aquarium, x, y, z, w, h) => cell(M.name, x, y, z, w, h, [0, aquarium ? 0 : .5, 1, .25]);

function hipRoof(cx, cz, w, d, eave, peak) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  // Original hips have a ridge exactly half the roof width, not a square-pitch ridge.
  const r0 = [cx - w / 4, peak, cz], r1 = [cx + w / 4, peak, cz];
  surface(M.roof, [[x0, eave, z1], [x1, eave, z1], r1, r0], [0, 1, 1]);
  surface(M.roof, [[x1, eave, z0], [x0, eave, z0], r0, r1], [0, 1, -1]);
  surface(M.roof, [[x0, eave, z0], [x0, eave, z1], r0], [-1, 1, 0]);
  surface(M.roof, [[x1, eave, z1], [x1, eave, z0], r1], [1, 1, 0]);
  for (const z of [z0, z1]) box(M.roof, cx, eave, z, w, .12, .10);
  for (const x of [x0, x1]) box(M.roof, x, eave, cz, .10, .12, d);
}

function windowPanel(x, y, wallZ, w = .80, h = 1.15, facing = '-z') {
  const s = facing === '+z' ? 1 : -1, pane = wallZ + s * .104;
  // Original opaque green glass stays one clean, flat pane in the original colour.
  // Recessed cream curtains and a specimen shelf sit behind its independent frame.
  box(M.inside, x, y, wallZ + s * .035, w + .04, h + .04, .065);
  for (const dx of [-1, 1]) box(M.curtain, x + dx * (w / 2 - .055), y, wallZ + s * .076, .10, h, .018);
  box(M.wood, x, y - h * .32, wallZ + s * .075, w - .10, .035, .04);
  decal(M.glass, x, y, pane, w, h, facing);
  for (const dx of [-1, 1]) box(M.trim, x + dx * (w / 2 + .0325), y, wallZ + s * .084, .065, h + .13, .075);
  for (const dy of [-1, 1]) box(M.trim, x, y + dy * (h / 2 + .0325), wallZ + s * .084, w, .065, .075);
  box(M.trim, x, y, wallZ + s * .129, .035, h, .025);
  box(M.trim, x, y - .0475, wallZ + s * .129, w, .035, .025);
  box(M.trim, x, y - h / 2 - .07, wallZ + s * .10, w + .22, .07, .19);
}

function frontDoor(x, frontFace, width = .90, height = 1.92, base = .18, status = 2) {
  const cy = base + height / 2;
  box(M.dark, x, cy, frontFace - .07, width + .15, height + .13, .09);
  box(M.door, x, cy, frontFace - .028, width, height, .056);
  for (const dx of [-1, 1]) box(M.trim, x + dx * (width / 2 + .045), cy, frontFace - .045, .08, height + .16, .10);
  for (const dy of [-1, 1]) box(M.trim, x, cy + dy * (height / 2 + .04), frontFace - .045, width + .17, .08, .10);
  for (const dx of [-.30, 0, .30]) box(M.gold, x + dx * width, cy, frontFace + .007, .018, height - .20, .014);
  for (const y of [base + .39, base + 1.30]) {
    box(M.accent, x, y, frontFace + .009, width * .74, .035, .018);
  }
  // Raised hardware has its own brackets; it is clear of the door leaf.
  for (const dx of [-.28, .28]) box(M.gold, x + dx * width, base + .89, frontFace + .018, .028, .045, .036);
  box(M.gold, x, base + .89, frontFace + .039, width * .62, .045, .025);
  label(status, x, base + 1.55, frontFace + .021, .29, .18);
}

function entryLamp(x, y, wallZ, aquarium) {
  box(M.dark, x, y, wallZ + .026, .12, .22, .055);
  box(M.dark, x, y + .10, wallZ + .106, .035, .035, .16);
  roundedBox(M.light, x, y + .015, wallZ + .17, .15, .18, .12, .02, soft);
  box(M.roof, x, y + .12, wallZ + .17, .20, .035, .17);
  box(M.door, x, y - .29, wallZ + .025, .40, .21, .055);
  label(aquarium ? 0 : 1, x, y - .29, wallZ + .057, .36, .17);
}

function crest(aquarium, x, y, z, scale = 1) {
  if (aquarium) {
    surface(M.trim, [[x - .30 * scale, y, z], [x, y + .16 * scale, z], [x + .30 * scale, y, z], [x, y - .16 * scale, z]], [0, 0, 1]);
    surface(M.trim, [[x - .29 * scale, y, z], [x - .47 * scale, y + .13 * scale, z], [x - .47 * scale, y - .13 * scale, z]], [0, 0, 1]);
    cylinder(M.door, x + .17 * scale, y + .035 * scale, z + .007, .027 * scale, .015, { axis: 'z', seg: 8, res: 5 });
  } else {
    cylinder(M.trim, x, y - .065 * scale, z, .15 * scale, .026, { axis: 'z', seg: 10, res: 5 });
    for (const [dx, dy] of [[-.19, .11], [-.07, .22], [.08, .22], [.20, .11]]) {
      cylinder(M.trim, x + dx * scale, y + dy * scale, z - .009, .065 * scale, .025, { axis: 'z', seg: 8, res: 5 });
    }
  }
}

function emblemBoard(aquarium, z, y = 2.575, width = 1.70, height = .75) {
  // The original green fish / paw sign remains over the original door.
  roundedBox(M.door, 0, y, z + .07, width, height, .14, .022, soft);
  crest(aquarium, 0, y + .12, z + .165, aquarium ? .85 : .83);
  name(aquarium, 0, y - .20, z + .146, width - .13, .20);
}

function entablature(wallW, front, aquarium, expanded) {
  const width = wallW * .78;
  // Same cream canopy depth, 20 cm fascia and 15 x 16 cm columns as the source.
  box(M.trim, 0, 3.05, front + .346, width, .20, 1.042);
  for (const x of [-width / 2 + .025, width / 2 - .025]) box(M.trim, x, 3.05, front + .35, .05, .20, 1.05);
  for (const f of [-.30, -.10, .10, .30]) {
    const x = wallW * f, z = front + .55;
    box(M.trim, x, 1.55, z, .15, 2.80, .16);
    box(M.stone, x, .075, z, .21, .15, .22);
    box(M.trim, x, 2.895, z, .18, .11, .19);
  }
  const signX = expanded ? 1.95 : 0, signW = expanded ? 2.58 : 3.45;
  roundedBox(M.trim, signX, 3.20, front + .839, signW + .10, .40, .052, .015, soft);
  box(M.door, signX, 3.20, front + .862, signW, .35, .012);
  compactName(aquarium, signX, 3.20, front + .874, signW - .035, .32);
  for (const x of [-wallW * .24, wallW * .24]) box(M.light, x, 2.935, front + .35, .25, .025, .11);
}

function aquariumCanopy(frontEdge, front) {
  // Original measured geometry: 1.10 m pitched canopy, 7.18464 m long.
  // Its two slate slopes and ridge are not replaced with a flat porch.
  const z0 = 2 * (front + .30) - frontEdge, z1 = frontEdge;
  surface(M.roof, [[-.55, 3.15, z1], [0, 3.70, z1], [0, 3.70, z0], [-.55, 3.15, z0]], [-1, 1, 0]);
  surface(M.roof, [[0, 3.70, z1], [.55, 3.15, z1], [.55, 3.15, z0], [0, 3.70, z0]], [1, 1, 0]);
  for (const z of [z0, z1]) {
    const n = [0, 0, z === z1 ? 1 : -1];
    surface(M.roof, [[-.55, 3.05, z], [.55, 3.05, z], [.55, 3.15, z], [-.55, 3.15, z]], n);
    surface(M.roof, [[-.55, 3.15, z], [.55, 3.15, z], [0, 3.70, z]], n);
  }
  for (const x of [-.55, .55]) box(M.roof, x, 3.10, (z0 + z1) / 2, .09, .12, z1 - z0);
  cylinder(M.roof, 0, 3.725, (z0 + z1) / 2, .05, z1 - z0, { axis: 'z', seg: 6, res: 20 });
}

function poster(aquarium, x, y, wallZ, w = .64, h = .98) {
  box(M.wood, x, y, wallZ + .025, w + .08, h + .08, .055);
  cell(M.art, x, y, wallZ + .057, w, h, [aquarium ? 0 : .5, 0, .5, 1]);
}

function bench(x, z, width = 1.15) {
  for (const dx of [-width * .36, width * .36]) {
    box(M.metal, x + dx, .20, z, .055, .40, .28);
    box(M.metal, x + dx, .57, z - .115, .045, .46, .045);
  }
  for (const dz of [-.075, .035, .145]) box(M.wood, x, .425, z + dz, width, .055, .095, { uv: 1 });
  for (const y of [.64, .78]) box(M.wood, x, y, z - .115, width, .10, .045, { uv: 1 });
}

function planter(x, z, scale = 1) {
  const h = .26 * scale, r = .16 * scale;
  cylinder(M.accent, x, h / 2, z, r, h, { seg: 8, res: 5 });
  cylinder(M.trim, x, h - .018, z, r + .018, .045, { seg: 8, caps: false, res: 5 });
  cylinder(M.soil, x, h - .005, z, r - .018, .012, { seg: 8, res: 5 });
  for (let i = 0; i < 6; i++) {
    const a = i * 2.39996, len = (.28 + i % 2 * .13) * scale;
    const leaf = surface(i % 2 ? M.leaf : M.accent, [[0, 0, 0], [.06 * scale, len * .55, .025], [0, len, .10 * scale], [-.06 * scale, len * .55, .025]], [0, 0, 1]);
    const back = surface(leaf.material, [[0, 0, 0], [-.06 * scale, len * .55, .025], [0, len, .10 * scale], [.06 * scale, len * .55, .025]], [0, 0, -1]);
    for (const p of [leaf, back]) transform(p, { rotY: a * 180 / Math.PI, move: [x, h, z] });
  }
}

function bin(x, z) {
  roundedBox(M.accent, x, .29, z, .31, .58, .28, .025, soft);
  box(M.trim, x, .59, z, .34, .04, .31);
  box(M.dark, x, .46, z + .147, .19, .055, .012);
  label(5, x, .26, z + .147, .19, .17);
}

function guide(aquarium, x, z) {
  for (const dx of [-.23, .23]) box(M.metal, x + dx, .48, z, .035, .96, .045);
  roundedBox(M.trim, x, 1.02, z, .65, .73, .065, .025, soft);
  cell(M.labels, x, 1.02, z + .038, .59, .66, [aquarium ? 0 : .5, .5, .5, .5]);
}

function windowPlanter(x, back, aquatic) {
  // A shallow mounted box fits wholly beneath the original 19 cm window sill.
  box(M.accent, x, .55, back - .085, .96, .16, .17);
  box(M.trim, x, .64, back - .09, .98, .035, .18);
  box(M.soil, x, .661, back - .09, .88, .012, .13);
  for (const dx of [-.32, .32]) box(M.metal, x + dx, .44, back - .045, .045, .20, .10);
  for (let i = 0; i < 3; i++) {
    const px = x - .27 + i * .27, z = back - .125, h = aquatic ? .25 + i % 2 * .04 : .19 + i % 2 * .04;
    box(M.leaf, px, .667 + h / 2, z, .012, h, .012);
    for (const side of [-1, 1]) {
      const points = [[px, .667, z], [px + side * .10, .667 + h * .55, z - .015], [px + side * .04, .667 + h * .95, z]];
      surface(M.leaf, points, [0, 0, -1]);
      surface(M.leaf, points, [0, 0, 1]);
    }
    if (!aquatic) for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * 2 / 5, b = a + .55, c = a - .55, cy = .667 + h;
      surface(M.flower, [[px, cy, z - .01], [px + Math.cos(b) * .045, cy + Math.sin(b) * .045, z - .015],
        [px + Math.cos(a) * .067, cy + Math.sin(a) * .067, z - .015], [px + Math.cos(c) * .045, cy + Math.sin(c) * .045, z - .015]], [0, 0, -1]);
    }
  }
}

function bicycleStand(x, z) {
  for (const dx of [-.29, .29]) {
    cylinder(M.metal, x + dx, .31, z, .024, .62, { seg: 8, res: 5 });
    box(M.metal, x + dx, .012, z, .10, .024, .12);
  }
  cylinder(M.metal, x, .62, z, .024, .58, { axis: 'x', seg: 8, res: 5 });
}

function acUnit(wallX, z) {
  const x = wallX + .105, y = 1.27;
  for (const dz of [-.28, .28]) box(M.metal, wallX + .10, y - .265, z + dz, .20, .055, .045);
  roundedBox(M.trim, x, y, z, .20, .48, .74, .022, soft);
  cylinder(M.dark, wallX + .211, y, z - .10, .15, .014, { axis: 'x', seg: 12, res: 5 });
  for (let i = -2; i <= 2; i++) box(M.metal, wallX + .224, y, z - .10 + i * .049, .012, .27, .012);
  for (let i = 0; i < 4; i++) box(M.metal, wallX + .224, y - .14 + i * .09, z + .235, .012, .018, .17);
  box(M.gold, wallX + .035, .83, z + .28, .035, .40, .035);
  box(M.gold, wallX + .035, .64, z + .16, .035, .035, .25);
}

function drainpipe(x, back, top) {
  const z = back + .16;
  cylinder(M.accent, x, (top + .16) / 2, z, .031, top - .16, { seg: 8, res: 12 });
  for (const y of [.50, 1.65, top - .25]) box(M.metal, x - .027, y, z, .065, .035, .075);
  cylinder(M.accent, x, top, z + .08, .031, .16, { axis: 'z', seg: 8, res: 12 });
  cylinder(M.accent, x + .0775, top, z, .031, .155, { axis: 'x', seg: 8, res: 12 });
  cylinder(M.accent, x, .16, z + .065, .031, .13, { axis: 'z', seg: 8, res: 12 });
}

function roofVent(x, z, y) {
  box(M.roof, x, y + .015, z, .21, .03, .21);
  cylinder(M.metal, x, y + .105, z, .065, .18, { seg: 8, res: 5 });
  cylinder(M.roof, x, y + .20, z, .105, .035, { seg: 8, res: 5 });
}

function waterTank(x, z, base) {
  for (const dx of [-.22, .22]) box(M.metal, x + dx, base + .10, z, .045, .20, .40);
  cylinder(M.accent, x, base + .39, z, .30, .46, { seg: 12, res: 5 });
  for (const y of [.19, .60]) cylinder(M.metal, x, base + y, z, .31, .035, { seg: 12, caps: false, res: 5 });
  cylinder(M.roof, x, base + .64, z, .14, .06, { seg: 8, res: 5 });
  box(M.accent, x + .31, base + .22, z, .05, .44, .05);
}

function upperRoom(wallW, back, depth, height) {
  const cx = -wallW * .23, cz = back + depth * .38, w = wallW * .42, d = depth * .62;
  box(M.stone, cx, 3.57, cz, w + .15, .16, d + .15);
  box(M.wall, cx, 4.15, cz, w, 1, d);
  for (const side of [-1, 1]) {
    const z = cz + side * d / 2, face = side > 0 ? '+z' : '-z';
    windowPanel(cx, 4.18, z, 1.05, .44, face);
  }
  hipRoof(cx, cz, w + .40, d + .40, 4.65, height);
}

function roundLobby(front, entrance, frontEdge, aquarium) {
  const radius = 2.06558, cz = front + .20, eave = 2.81, capRadius = radius + .12;
  cylinder(M.stone, 0, .08, cz, radius, .16, { seg: 24, res: 12 });
  // Leave the actual door opening in the curved shell, with an attached reveal.
  const gap = Math.asin(.55 / radius);
  for (const side of [-1, 1]) for (let i = 0; i < 10; i++) {
    const a = side * (gap + (Math.PI / 2 - gap) * i / 10), b = side * (gap + (Math.PI / 2 - gap) * (i + 1) / 10);
    const q = (t, y) => [radius * Math.sin(t), y, cz + radius * Math.cos(t)];
    surface(M.wall, [q(a, .16), q(b, .16), q(b, eave), q(a, eave)], [Math.sin((a + b) / 2), 0, Math.cos((a + b) / 2)]);
  }
  const edge = cz + Math.sqrt(radius * radius - .55 * .55);
  for (const x of [-.55, .55]) box(M.trim, x, 1.12, (edge + entrance.z) / 2, .08, 1.90, entrance.z - edge);
  box(M.wall, 0, 2.48, cz + radius - .04, 1.10, .66, .10);
  // Low ellipsoidal dome, original radius / 75 cm rise / 2.81 m spring line.
  const seg = 24, rings = 6;
  for (let r = 0; r < rings; r++) for (let i = 0; i < seg; i++) {
    const a = i * Math.PI * 2 / seg, b = (i + 1) * Math.PI * 2 / seg;
    const t0 = r * Math.PI / (2 * rings), t1 = (r + 1) * Math.PI / (2 * rings);
    const q = (t, angle) => [capRadius * Math.cos(t) * Math.cos(angle), eave + .75 * Math.sin(t), cz + capRadius * Math.cos(t) * Math.sin(angle)];
    surface(M.roof, r === rings - 1 ? [q(t0, a), q(t0, b), [0, eave + .75, cz]] : [q(t0, a), q(t0, b), q(t1, b), q(t1, a)], [Math.cos((a + b) / 2), 1, Math.sin((a + b) / 2)]);
  }
  cylinder(M.roof, 0, eave + .012, cz, capRadius, .07, { seg: 24, caps: false, res: 12 });
  frontDoor(entrance.x, entrance.z, .90, 1.70);
  // The paw sign is in its original place on the drum, not on the flat facade.
  emblemBoard(aquarium, entrance.z - .16, 2.325, 1.30, .75);
  box(M.stone, entrance.x, .07, frontEdge - .125, 1.12, .14, .25);
  entryLamp(.84, 1.96, cz + Math.sqrt(radius * radius - .84 * .84), false);
}

export default async function make(row) {
  const { w: W, d: D, h: H, entrance: E } = row;
  const aquarium = /l18-08/.test(row.short), expanded = /-b-/.test(row.short);
  const wallColor = aquarium ? (expanded ? rgb(P.teal, .94) : rgb(P.butter))
    : expanded ? rgb(P.sage, .88) : rgb(P.peach, .94);
  const accent = aquarium ? expanded ? P.navy : P.teal : expanded ? P.clay : P.teal;
  const materials = [
    { name: 'Clear warm render / distinct A and B colours', color: wallColor },
    { name: 'Cream original-thickness architectural trim', color: rgb(P.cream, .97) },
    { name: 'Original dark slate colour', color: [.12214, .17789, .20156, 1] },
    { name: 'Warm stone foundations and entrance steps', color: rgb(P.sand, .82) },
    { name: 'Original clean opaque green glazing', color: [.34670, .62396, .55834, 1] },
    { name: 'Shared illustrated ecology posters', texture: 2 },
    { name: 'Shared oak visitor furniture', texture: 3 },
    { name: 'Matte dark galvanised hardware', color: rgb(P.steel, .43) },
    { name: 'Hardware recesses', color: rgb(P.charcoal, .60) },
    { name: 'Variant enamel and rainwater fittings', color: rgb(accent, .90) },
    { name: 'Warm entrance lights', color: rgb(P.butter) },
    { name: 'Healthy garden foliage', color: rgb(P.teal, .72) },
    { name: 'Dark potting soil', color: rgb(P.charcoal, .43) },
    { name: 'Shared Korean building names', texture: 0 },
    { name: 'Original dark green entrance doors', color: [.13843, .26225, .22697, 1] },
    { name: 'Shared visitor labels and number plates', texture: 1 },
    { name: 'Flower colour', color: rgb(aquarium ? P.butter : P.blush) },
    { name: 'Light interior window reveals', color: rgb(P.cream) },
    { name: 'Brass door hardware', color: rgb(P.brass, .80) },
    { name: 'Cream curtains behind the glazing', color: rgb(P.ivory) },
  ];
  const wallW = W - .50, back = -D / 2 + .25;
  const front = expanded ? aquarium ? E.z - 1.05 : E.z - 2.42558 : D / 2 - .875;
  const depth = front - back, cz = (front + back) / 2, top = expanded ? 3.68 : 3.38;
  // Enclosed originals remain enclosed. Foundation stays under the actual hall.
  box(M.stone, 0, .09, cz, wallW + .15, .18, depth + .15);
  box(M.wall, 0, (.18 + top) / 2, cz, wallW, top - .18, depth);
  for (const x of [-wallW / 2 + .055, wallW / 2 - .055]) box(M.trim, x, (.18 + top) / 2, front + .025, .11, top - .18, .055);
  if (expanded) {
    box(M.roof, 0, 3.745, cz, W - .10, .13, depth + .40);
    for (const x of [-W / 2 + .05, W / 2 - .05]) box(M.trim, x, 3.82, cz, .10, .28, depth + .40);
    for (const z of [back - .20, front + .20]) box(M.trim, 0, 3.82, z, W - .10, .28, .10);
    upperRoom(wallW, back, depth, H);
    waterTank(W * .31, back + .72, 3.81);
    roofVent(W * .31, front - .52, 3.81);
  } else {
    hipRoof(0, cz, W - .10, depth + .40, 3.38, H);
    const vx = W * .40, vy = 3.38 + .70 * ((W - .10) / 2 - vx) / ((W - .10) / 4);
    for (const x of [-vx, vx]) roofVent(x, cz, vy);
  }
  if (!expanded || aquarium) {
    entablature(wallW, front, aquarium, expanded);
    emblemBoard(aquarium, front);
    // Catalog entrances are approach points 89.5 cm ahead of the source doors.
    // A approach points are outside the footprint; preserve source door setback.
    const doorFace = expanded ? E.z - .895 : front + .155;
    frontDoor(E.x, doorFace);
    box(M.stone, E.x, .04, front + .18, 1.08, .08, .36);
    box(M.trim, E.x, .11, front + .27, .98, .14, .28);
    entryLamp(.68, 2.15, front, aquarium);
    if (expanded) aquariumCanopy(D / 2, front);
    for (const x of [-1.66, 1.66]) windowPanel(x, 1.46, front, .80, 1.15, '+z');
    poster(aquarium, -3.63, 1.64, front);
    poster(aquarium, 3.63, 1.84, front, .54, .84);
  } else {
    roundLobby(front, E, D / 2, false);
    for (const x of [-3.28, 3.28]) windowPanel(x, 1.46, front, .80, 1.15, '+z');
    box(M.door, -3.18, 2.95, front + .04, 2.11, .52, .08);
    name(false, -3.18, 2.95, front + .085, 2.02, .44);
    poster(false, 3.28, 2.75, front, .61, .80);
  }
  // Source rear windows stay at their original positions and retain clean glazing.
  for (const x of [-wallW * .34, wallW * .34]) {
    windowPanel(x, 1.34, back);
    windowPlanter(x, back, aquarium);
  }
  // A real rear staff entrance, with a leaf, frame, raised handle and a step.
  const rearStart = allParts().length;
  frontDoor(0, 0, .78, 1.84, .18, 3);
  for (const p of allParts().slice(rearStart)) transform(p, { rotY: 180, move: [0, 0, back - .045] });
  box(M.stone, 0, .06, back - .12, 1, .12, .24);
  box(M.door, .70, 1.70, back - .025, .48, .23, .055);
  label(3, .70, 1.70, back - .057, .43, .19, '-z');
  // A small striped staff-door rain hood fits within the original rear eave.
  box(M.accent, 0, 2.22, back - .11, 1.12, .055, .22);
  for (let i = 0; i < 8; i++) box(i % 2 ? M.trim : M.accent, -.49 + i * .14, 2.254, back - .11, .14, .012, .22);
  for (const x of [-.40, .40]) box(M.metal, x, 2.14, back - .05, .035, .16, .10);
  acUnit(wallW / 2, cz + .38);
  drainpipe(wallW / 2 + .045, back, top);
  // Wall-mounted vent / service pipe sits inside the eave footprint.
  box(M.metal, -wallW / 2 - .015, 2.43, cz, .035, .42, .69);
  for (let i = 0; i < 4; i++) box(M.trim, -wallW / 2 - .04, 2.29 + i * .09, cz, .025, .035, .60);
  // Street furniture stands on the ground; no plaza or extra base is added.
  bench(3.61, front + .48, 1.08);
  planter(-3.72, front + .53, .95);
  bin(-3.13, front + .51);
  guide(aquarium, expanded && !aquarium ? -2.63 : -1.65, front + .64);
  if (expanded) bicycleStand(2.70, front + .80);
  if (expanded && !aquarium) {
    planter(-2.35, front + 1.14, 1.06);
    planter(2.42, front + 1.15, 1.06);
  } else {
    planter(2.27, front + .62, .78);
    if (expanded) planter(.95, front + .76, .90);
  }
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

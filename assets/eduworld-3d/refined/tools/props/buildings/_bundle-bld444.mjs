import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld444-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Dimensions measured from all three originals. The long depth includes the ladder;
// the house and the left-right ridge sit toward the rear of that footprint.
function form(row) {
  const kind = Number(row.id.slice(-3)) - 1, floor = row.h - 3.2183;
  const cz = -row.d / 2 + 1.37, bw = row.w - .4;
  return { kind, floor, cz, bw, front: cz + 1.125, back: cz - 1.125,
    left: -bw / 2, right: bw / 2, postX: bw * .4,
    eave: floor + 1.05, ridge: floor + 3.15, roofRun: 1.325,
    roofFront: cz + 1.325, roofBack: cz - 1.325 };
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / length)),
    uvs: vertices.flatMap(v => [v[0], v[1] + v[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(p);
  return p;
}

function atlas(material, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((t, k) => (k % 2 ? v + t * rh : u + t * rw) / 256);
  return p;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function beam(material, a, b, width, depth = width) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const p = box(material, 0, 0, 0, width, Math.hypot(dx, dy, dz), depth);
  const across = Math.hypot(dx, dz);
  transform(p, { rotZ: -Math.atan2(across, dy) * 180 / Math.PI,
    rotY: 0 });
  transform(p, { rotY: -Math.atan2(dz, dx) * 180 / Math.PI,
    move: a.map((v, k) => (v + b[k]) / 2) });
  return p;
}

function leaf(material, x, y, z, rx, ry, rz) {
  const vertices = [[x, y + ry, z], [x + rx, y, z], [x, y, z + rz],
    [x - rx, y, z], [x, y, z - rz], [x, y - ry, z]];
  const triangles = [[0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4],
    [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1]];
  for (const ids of triangles) face(material, ids.map(i => vertices[i]));
}

function structure(M, f) {
  // Four 130 mm posts, their broad rat guards, and the original crossed bracing.
  for (const x of [-f.postX, f.postX]) for (const z of [f.cz - .9, f.cz + .9]) {
    const bottom = f.kind === 1 ? .01365 : f.kind === 2 ? .01731 : .01892;
    box(M.foot, x, bottom / 2, z, .14, bottom, .14);
    box(M.post, x, (bottom + f.floor + .1) / 2, z, .13, f.floor + .1 - bottom, .13);
    roundedBox(M.post, x, f.floor - .21, z, .54, .08, .54, .012, soft);
    // Lashings and visible pegged joints are kept on the posts, below the floor.
    for (const yy of [f.floor - .37, f.floor - .32]) {
      box(M.rope, x, yy, z + .067, .136, .016, .014);
      box(M.rope, x + .067, yy, z, .014, .016, .136);
    }
    cylinder(M.peg, x, f.floor - .45, z + .073, .021, .018, { axis: 'z', seg: 6, res: 8 });
  }
  for (const z of [f.cz - .9, f.cz + .9]) {
    beam(M.post, [-f.postX, .12, z], [f.postX, f.floor - .15, z], .07);
    beam(M.post, [f.postX, .12, z - .012], [-f.postX, f.floor - .15, z - .012], .07);
  }
  box(M.foundation, 0, f.floor - .08, f.cz, f.bw + .15, .16, 2.4);
  box(M.timber, 0, f.floor - .03, f.cz, f.bw + .16, .10, 2.41);
  // The original is closed on every face; these are solid walls, not a diorama.
  box(M.wall, 0, f.floor + .525, f.cz, f.bw, 1.05, 2.25);
  for (const x of [f.left, f.right]) {
    box(M.dark, x, f.floor + .525, f.front + .014, .07, 1.05, .07);
    box(M.dark, x, f.floor + .525, f.back - .012, .07, 1.05, .07);
  }
  for (const yy of [.03, .555, 1.08]) {
    box(M.dark, 0, f.floor + yy, f.front + .025, f.bw, .06, .06);
  }
  // Preserve the 25 mm vertical rear battens and subtly finish the side boards.
  for (let x = f.left; x <= f.right + .005; x += .21) {
    box(M.timber, x, f.floor + .525, f.back - .015, .025, 1.05, .03);
  }
  for (const s of [-1, 1]) {
    for (const yy of [.035, 1.015]) box(M.timber, s * (f.bw / 2 + .012), f.floor + yy, f.cz, .025, .045, 2.25);
    for (let z = f.back + .19; z < f.front - .08; z += .26) {
      box(M.boardEdge, s * (f.bw / 2 + .004), f.floor + .525, z, .009, .94, .012);
    }
  }
}

function roof(M, f, row) {
  const xl = -row.w / 2, xr = row.w / 2, bottom = f.eave - .1;
  // Same steep, left-right gable and the same three broad colour bands per slope.
  // No roof texture, fittings, added ridge ornaments, or enlarged roof footprint.
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const t0 = i / 3, t1 = (i + 1) / 3;
    const z0 = f.cz + s * f.roofRun * (1 - t0), z1 = f.cz + s * f.roofRun * (1 - t1);
    const y0 = f.eave + 2.1 * t0, y1 = f.eave + 2.1 * t1;
    const vs = [[xl, y0, z0], [xr, y0, z0], [xr, y1, z1], [xl, y1, z1]];
    face(i % 2 ? M.roofBand : M.roof, s > 0 ? vs : vs.reverse());
  }
  face(M.roof, [[xl, bottom, f.roofBack], [xl, bottom, f.roofFront],
    [xl, f.eave, f.roofFront], [xl, f.ridge, f.cz], [xl, f.eave, f.roofBack]]);
  face(M.roof, [[xr, bottom, f.roofFront], [xr, bottom, f.roofBack],
    [xr, f.eave, f.roofBack], [xr, f.ridge, f.cz], [xr, f.eave, f.roofFront]]);
  box(M.roof, 0, f.eave - .05, f.roofBack, row.w, .12, .09);
  box(M.roof, 0, f.eave - .05, f.roofFront, row.w, .12, .09);
  // Retain all nine thin horizontal binding rods already present on the original.
  for (let i = -4; i <= 4; i++) {
    const z = f.cz + i * f.roofRun / 4, y = f.ridge - Math.abs(i) * 2.1 / 4 + .0275;
    box(M.binding, 0, y, z, row.w, .025, .025);
  }
  const capY = row.h - Math.sqrt(3) * .025;
  const cap = cylinder(M.roof, 0, capY, f.cz, .05, row.w,
    { axis: 'x', seg: 6, res: 8 });
  transform(cap, { rotX: 90, about: [0, capY, f.cz] });
}

function window(M, f, x) {
  const z = f.front, y = f.floor + .58;
  // Flat dark amber panes retain the original brown shutter openings.
  box(M.glass, x, y, z + .046, .37, .35, .016);
  for (const s of [-1, 1]) {
    box(M.post, x + s * .1975, y, z + .04, .025, .40, .06);
    box(M.post, x, y + s * .1875, z + .04, .37, .025, .06);
    box(M.curtain, x + s * .137, y + .025, z + .060, .038, .26, .008);
  }
  // Small jars/books sit behind the unchanged 25 mm slats, with separated planes.
  box(M.grain, x, y - .105, z + .063, .32, .023, .008);
  box(M.cream, x - .065, y - .053, z + .064, .064, .08, .009);
  box(M.accent, x + .072, y - .035, z + .064, .07, .115, .009);
  box(M.brass, x - .065, y - .009, z + .066, .052, .012, .008);
  for (const offset of [-.15, -.05, .05, .15]) {
    box(M.timber, x + offset, y - .005, z + .08, .025, .35, .03);
  }
  box(M.timber, x, y - .215, z + .07, .46, .035, .14);
  // Small cloth sun hoods fasten to the wall below the existing roof, not on it.
  for (let i = 0; i < 5; i++) {
    const p = box(i % 2 ? M.cream : M.awning, x - .208 + i * .104,
      f.floor + .835, z + .095, .104, .022, .19);
    transform(p, { rotX: 11, about: [x, f.floor + .835, z + .095] });
  }
  for (const s of [-1, 1]) beam(M.post,
    [x + s * .22, f.floor + .73, z + .01], [x + s * .22, f.floor + .815, z + .17], .016);
}

function entrance(M, f, row) {
  const e = row.entrance;
  if (e.nx !== 0 || e.nz !== 1) throw Error('Bale entry must face +z');
  const x = e.x, z = e.z, depth = z - .015 - f.front;
  for (const s of [-1, 1]) {
    box(M.cream, x + s * .4, f.floor + .45375, f.front + depth / 2, .08, .9075, depth);
    box(M.dark, x + s * .365, f.floor + .4, z - .055, .015, .8, .04);
  }
  box(M.cream, x, f.floor + .8475, f.front + depth / 2, .72, .12, depth);
  box(M.door, x, f.floor + .39375, z - .03, .72, .7875, .06);
  for (const s of [-1, 0, 1]) box(M.timber, x + s * .216, f.floor + .39375, z + .007, .018, .5875, .014);
  for (const yy of [.16, .62]) {
    box(M.dark, x - .325, f.floor + yy, z + .012, .045, .03, .018);
    cylinder(M.brass, x - .325, f.floor + yy, z + .025, .008, .009, { axis: 'z', seg: 6, res: 8 });
  }
  box(M.brass, x + .245, f.floor + .405, z + .018, .042, .095, .022);
  box(M.brass, x + .215, f.floor + .413, z + .041, .075, .018, .035);
  box(M.timber, x, f.floor + .015, z - .04, .76, .03, .12);
  // The lamp is fixed to the original cream lintel; its back touches that lintel.
  roundedBox(M.dark, x, f.floor + .8475, z + .014, .21, .058, .058, .007, soft);
  box(M.lamp, x, f.floor + .8475, z + .046, .16, .03, .008);

  // Korean sign on the existing vertical eave fascia, with a real backing and air gap.
  const signW = f.kind === 2 ? 1.54 : 1.32, signZ = f.roofFront + .059;
  roundedBox(M.timber, x, f.floor + 1.00, signZ, signW, .15, .028, .009, soft);
  atlas(M.labels, [0, f.kind * 42, 256, 42], x, f.floor + 1.00, signZ + .016, signW - .025, .132);
  for (const s of [-1, 1]) cylinder(M.brass, x + s * (signW / 2 - .045),
    f.floor + 1.00, signZ + .019, .009, .01, { axis: 'z', seg: 6, res: 8 });
  box(M.dark, -f.bw * .28, f.floor + .215, f.front + .033, .26, .12, .06);
  atlas(M.labels, [f.kind * 84, 128, 80, 30], -f.bw * .28, f.floor + .215,
    f.front + .066, .24, .09);
  roundedBox(M.accent, f.bw * .28, f.floor + .215, f.front + .048, .25, .17, .095, .012, soft);
  box(M.dark, f.bw * .28, f.floor + .25, f.front + .099, .18, .016, .008);
}

function ladder(M, f, row) {
  const run = .75, rise = f.floor, length = Math.hypot(run, rise);
  const angle = -Math.atan2(run, rise) * 180 / Math.PI;
  // Exactly reproduce the 80 x 70 mm side rails and keep the foot on y=0.
  const vy = .035 * run / length, vz = .035 * rise / length;
  const bottomZ = row.d / 2 - vz, topZ = bottomZ - run;
  for (const s of [-1, 1]) {
    const p = box(M.post, s * .25, 0, 0, .08, length, .07);
    transform(p, { rotX: angle, move: [0, rise / 2 + vy, (bottomZ + topZ) / 2] });
  }
  const count = f.kind === 1 ? 8 : f.kind === 2 ? 6 : 5;
  for (let i = 1; i <= count; i++) {
    const t = i / (count + .75), y = rise * t + vy;
    const z = bottomZ - run * t;
    box(M.grain, 0, y, z, .50, .045, .10);
    for (const s of [-1, 1]) box(M.peg, s * .20, y + .025, z, .018, .007, .025);
  }
}

function utilities(M, f) {
  // The AC's 160 mm projection fits under the original 200 mm side overhang.
  local(f.right, f.floor + .44, f.cz - .23, 90, () => {
    for (const s of [-1, 1]) {
      box(M.dark, s * .23, -.19, .075, .025, .025, .15);
      box(M.dark, s * .23, -.14, .013, .025, .13, .026);
    }
    roundedBox(M.cream, 0, 0, .085, .57, .31, .15, .014, soft);
    cylinder(M.dark, -.10, 0, .167, .115, .012, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.steel, -.10, 0, .176, .032, .008, { axis: 'z', seg: 8, res: 8 });
    for (let i = -2; i <= 2; i++) box(M.steel, -.10, i * .038, .18, .194, .009, .008);
    for (let i = 0; i < 4; i++) box(M.pipe, .18, -.09 + i * .06, .164, .10, .009, .008);
    box(M.pipe, .33, -.14, .025, .025, .25, .025);
  });
  for (const x of [f.left + .11, f.right - .11]) {
    const z = f.back - .065, top = f.floor + .99;
    cylinder(M.pipe, x, (top + .10) / 2, z, .023, top - .10, { seg: 8, res: 8 });
    box(M.pipe, x, top, (z + f.roofBack) / 2, .046, .046, z - f.roofBack + .04);
    box(M.pipe, x, .105, z - .045, .046, .046, .13);
    for (const y of [.32, f.floor + .18, f.floor + .83]) {
      box(M.dark, x, y, f.back - .03, .065, .022, .09);
    }
  }
  // This educational plaque touches the rear wall between its original battens.
  box(M.post, 0, f.floor + .58, f.back - .042, .76, .215, .045);
  atlas(M.labels, [0, 162, 256, 58], 0, f.floor + .58, f.back - .068, .72, .18, '-z');
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .105 * scale, z, .10 * scale, .21 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, .207 * scale, z, .113 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, .226 * scale, z, .092 * scale, .006, { seg: 8, res: 8 });
  box(M.post, x, .30 * scale, z, .012, .16 * scale, .012);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    leaf(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .045 * scale,
      (.33 + i * .065) * scale, z + Math.sin(a) * .045 * scale,
      .09 * scale, .10 * scale, .07 * scale);
  }
}

function basket(M, x, y, z, r = .13, h = .25) {
  cylinder(M.grain, x, y + h / 2, z, r, h, { seg: 8, res: 8 });
  for (const t of [.16, .5, .84]) cylinder(M.rope, x, y + h * t, z, r + .003, .012, { seg: 8, caps: false, res: 8 });
  cylinder(M.timber, x, y + h + .004, z, r + .009, .025, { seg: 8, res: 8 });
  box(M.dark, x, y + h + .029, z, .08, .025, .025);
}

function streetLife(M, f) {
  // A low bench and useful storage keep the space under the house open.
  const bx = f.left + .52, bz = f.cz + .21, bw = f.kind === 2 ? .88 : .72;
  for (const s of [-1, 1]) {
    box(M.post, bx + s * bw * .34, .13, bz, .045, .26, .23);
    box(M.post, bx + s * bw * .34, .34, bz - .09, .03, .29, .03);
  }
  // The seat now meets the 260 mm legs exactly; cushions rest on its 300 mm top.
  for (let i = 0; i < 3; i++) box(M.grain, bx, .28, bz - .08 + i * .075, bw, .04, .063);
  box(M.grain, bx, .415, bz - .085, bw, .08, .035);
  for (const s of [-1, 1]) {
    roundedBox(M.accent, bx + s * bw * .21, .3225, bz + .002, .22, .045, .17, .012, soft);
  }
  plant(M, f.left + .39, f.front + .43, f.kind === 1 ? 1.05 : .9);
  plant(M, f.right - .43, f.front + .38, .72);
  const binX = f.right - .15, binZ = f.front + .35;
  roundedBox(M.accent, binX, .18, binZ, .23, .36, .22, .018, soft);
  box(M.dark, binX, .368, binZ, .25, .025, .24);
  atlas(M.labels, [0, 221, 128, 35], binX, .23, binZ + .113, .19, .075);
  basket(M, f.right - .48, 0, f.cz - .37);
  if (f.kind === 1) {
    // The tall variant has a little work table and a woven panel stored beneath it.
    const tx = .17, tz = f.cz - .35;
    for (const s of [-1, 1]) box(M.post, tx + s * .26, .29, tz, .04, .58, .31);
    box(M.grain, tx, .60, tz, .68, .055, .40);
    box(M.accent, tx, .635, tz, .31, .018, .26);
    // Two separated layers suggest the small loom mat without coplanar surfaces.
    for (let i = 0; i < 4; i++) box(M.rope, tx, .6455, tz - .09 + i * .06, .30, .003, .007);
    for (let i = 0; i < 5; i++) box(M.grain, tx - .12 + i * .06, .6485, tz, .007, .003, .25);
    basket(M, tx + .20, .6275, tz, .07, .12);
  } else if (f.kind === 2) {
    const x = .46, z = f.cz - .13;
    roundedBox(M.timber, x, .22, z, .76, .40, .47, .015, soft);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      box(M.post, x + sx * .29, .01, z + sz * .17, .055, .02, .055);
    }
    box(M.grain, x, .432, z, .80, .035, .50);
    for (const s of [-1, 1]) box(M.dark, x + s * .25, .245, z + .24, .028, .36, .018);
    box(M.brass, x, .33, z + .26, .055, .07, .025);
    atlas(M.labels, [128, 221, 128, 35], x, .18, z + .247, .30, .075);
    basket(M, -.05, 0, f.cz - .45, .12, .32);
  } else {
    box(M.grain, .21, .13, f.cz - .16, .42, .26, .33);
    for (const yy of [.07, .18]) box(M.post, .21, yy, f.cz + .009, .43, .025, .025);
    for (const sx of [-1, 1]) box(M.timber, .21 + sx * .185, .13, f.cz + .016, .035, .26, .025);
    box(M.dark, .21, .22, f.cz + .026, .13, .025, .012);
  }
}

function checkBounds(row) {
  const ps = allParts().filter(p => !p.decal), dims = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) {
    const lo = Math.min(...ps.map(p => p.box.min[k])), hi = Math.max(...ps.map(p => p.box.max[k]));
    if (Math.abs(hi - lo - dims[k]) > 1e-6 || Math.abs(lo - (k === 1 ? 0 : -dims[k] / 2)) > 1e-6) {
      throw Error(`Bale exact bounds ${k}: ${lo} .. ${hi}; expected ${dims[k]}`);
    }
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`Bale point budget: ${points}`);
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  // Preserve the originals' saturated honey timber, gold roof and cream door frame.
  add('wall', f.kind === 1 ? [.64, .425, .18, 1] : f.kind === 2 ? [.66, .43, .18, 1] : [.63, .41, .17, 1]);
  add('boardEdge', [.57, .365, .145, 1]);
  add('foundation', [.57758, .521, .41254, 1]);
  add('timber', [.61721, .40198, .16513, 1]);
  add('post', f.kind === 1 ? [.28, .112, .055, 1] : [.31399, .13563, .06301, 1]);
  add('dark', [.18447, .08228, .04231, 1]);
  const gold = f.kind === 1 ? [.65, .47, .18, 1] : f.kind === 2 ? [.68, .48, .19, 1] : [.66, .46, .17, 1];
  add('roof', gold); add('roofBand', gold.map((v, k) => k < 3 ? v * .965 : v));
  add('binding', [.61721, .40198, .16513, 1]);
  add('cream', [.94731, .87137, .70838, 1]);
  add('door', f.kind === 1 ? rgba(P.teal, .36) : f.kind === 2 ? [.30, .095, .055, 1] : [.31399, .13563, .06301, 1]);
  add('glass', [.23, .15, .075, 1]);
  add('grain', [1, 1, 1, 1], { texture: 1 });
  add('rope', rgba(WOODS.pine.base, .67)); add('peg', rgba(WOODS.walnut.base, .35));
  add('brass', [.65837, .43966, .14703, 1]);
  add('lamp', rgba(P.butter)); add('curtain', rgba(f.kind === 1 ? P.mint : P.butter));
  add('accent', rgba(f.kind === 1 ? P.teal : f.kind === 2 ? P.clay : P.sage, .50));
  add('awning', rgba(f.kind === 1 ? P.sage : f.kind === 2 ? P.clay : P.butter, .85));
  add('pot', rgba(P.clay, .66)); add('soil', rgba(WOODS.walnut.base, .24));
  add('leaf', rgba(P.sage, .36)); add('leafLight', rgba(P.mint, .46));
  add('steel', rgba(P.steel, .40)); add('pipe', rgba(P.brass, .37));
  add('foot', rgba(P.sand, .63)); add('labels', [1, 1, 1, 1], { texture: 0 });

  structure(M, f);
  roof(M, f, row);
  for (const x of [-f.bw * .28, f.bw * .28]) window(M, f, x);
  entrance(M, f, row);
  ladder(M, f, row);
  utilities(M, f);
  streetLife(M, f);
  checkBounds(row);
  // First comparison: intersecting gable and wall bounds made the .55 bake too dark.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

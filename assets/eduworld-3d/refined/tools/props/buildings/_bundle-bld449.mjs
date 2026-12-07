import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld449-art.mjs';

const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 32 };

// Measured against all three source GLBs, including vertex-colour groups. The
// footprint is set by the original 10 cm podium parapet and 72 cm door canopy.
function form(row) {
  const kind = Number(row.short.match(/podium-(\d+)/)?.[1]);
  if (![1, 2, 3].includes(kind)) throw Error('Unexpected podium row');
  const garden = kind === 2;
  const bw = row.w - .4, bd = row.d - .92, z = -.26;
  const tx = kind === 3 ? -1.5 : 0, tz = kind === 1 ? z : z - .9;
  const tw = garden ? 4.4 : 4.8, td = garden ? 3.7 : 4.4;
  const towerBottom = garden ? 3.76 : 3.46, towerTop = row.h - .28;
  const floors = Math.round((towerTop - towerBottom) / 1.65);
  return { kind, garden, bw, bd, z, front: z + bd / 2, back: z - bd / 2,
    tx, tz, tw, td, towerBottom, towerTop, floors,
    wx: Array.from({ length: 6 }, (_, i) => -bw / 2 + bw * (i + 1) / 7),
    sideZ: Array.from({ length: 4 }, (_, i) => z - bd / 2 + bd * (i + 1) / 5) };
}

function mesh(material, positions, normals, indices, uvs) {
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const p = { material, positions, normals, indices, uvs: uvs || positions.flatMap((_, i) => i % 3 ? [] : [0, 0]), box: { min, max } };
  allParts().push(p);
  return p;
}

function face(material, vertices, normal) {
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  return mesh(material, vertices.flat(), vertices.flatMap(() => normal), indices,
    vertices.length === 4 ? [0, 1, 1, 1, 1, 0, 0, 0] : undefined);
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(material, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 512, (v + rh) / 512, (u + rw) / 512, (v + rh) / 512,
    (u + rw) / 512, v / 512, u / 512, v / 512];
  return p;
}

function foliage(material, x, y, z, rx, ry, rz) {
  const positions = [x, y - ry, z, x - rx, y, z, x, y, z + rz,
    x + rx, y, z, x, y, z - rz, x, y + ry, z];
  const normals = [0, -1, 0, -1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, -1, 0, 1, 0];
  mesh(material, positions, normals,
    [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1, 5, 2, 1, 5, 3, 2, 5, 4, 3, 5, 1, 4]);
}

function windowFrame(M, w, h) {
  const a = w / 2, b = h / 2, t = .065, z = .0625, back = -.0125;
  const front = [[-a, -b, z], [a, -b, z], [a, b, z], [-a, b, z],
    [-a + t, -b + t, z], [a - t, -b + t, z], [a - t, b - t, z], [-a + t, b - t, z]];
  // An indexed ring and three exposed outer edges replace four 24-point boxes.
  // The sill closes the bottom edge; border width/depth retain the source sizes.
  mesh(M.trim, front.flat(), front.flatMap(() => [0, 0, 1]),
    [0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]);
  face(M.trim, [[-a, -b, back], [-a, -b, z], [-a, b, z], [-a, b, back]], [-1, 0, 0]);
  face(M.trim, [[a, -b, z], [a, -b, back], [a, b, back], [a, b, z]], [1, 0, 0]);
  face(M.trim, [[-a, b, z], [a, b, z], [a, b, back], [-a, b, back]], [0, 1, 0]);
}

function sill(M, w, h) {
  const x = (w + .09) / 2, top = -h / 2 + .03, bottom = top - .07;
  const back = -.04, front = .15;
  // Shared corners give these tiny repeated sills soft shading at eight points
  // each. Their source 70 mm height and 190 mm depth remain unchanged.
  const vertices = [[-x, bottom, front], [x, bottom, front], [x, top, front], [-x, top, front],
    [-x, bottom, back], [x, bottom, back], [x, top, back], [-x, top, back]];
  const normals = vertices.flatMap(([vx, vy, vz]) => {
    const n = [Math.sign(vx) * .25, vy === top ? .7 : -.7, vz === front ? .67 : -.67];
    const len = Math.hypot(...n);
    return n.map(v => v / len);
  });
  mesh(M.trim, vertices.flat(), normals,
    [0, 1, 2, 0, 2, 3, 3, 2, 6, 3, 6, 7, 1, 0, 4, 1, 4, 5,
      4, 0, 3, 4, 3, 7, 1, 5, 6, 1, 6, 2]);
}

function window(M, x, y, z, w, h, angle, scene) {
  local(x, y, z, angle, () => {
    windowFrame(M, w, h);
    const pane = decal(M.glass, 0, 0, .049, w - .13, h - .13, '+z');
    pane.decal = true;
    if (scene >= 0) {
      const p = decal(M.rooms, 0, 0, .053, w - .14, h - .14, '+z');
      const u = scene % 2 / 2, v = Math.floor(scene / 2) / 2;
      p.uvs = [u, v + .5, u + .5, v + .5, u + .5, v, u, v];
    }
    // Source 35 mm bars. Their front planes differ by 3 mm at the intersection.
    decal(M.trim, 0, 0, .076, .035, h - .13, '+z');
    decal(M.trim, 0, -.0475, .073, w - .13, .035, '+z');
    sill(M, w, h);
  });
}

function parapet(M, x, y, z, w, d, material = M.wall) {
  // Disjoint corners keep the original 10 cm walls without coplanar overlaps.
  for (const s of [-1, 1]) {
    box(material, x + s * w / 2, y + .14, z, .1, .28, d + .1);
    box(material, x, y + .14, z + s * d / 2, w - .1, .28, .1);
  }
}

function podiumAndTower(M, f, row) {
  box(M.stone, 0, .08, f.z, f.bw + .08, .16, f.bd + .08);
  box(M.wall, 0, 1.81, f.z, f.bw, 3.3, f.bd);
  box(M.trim, 0, 1.8125, f.z, f.bw + .09, .075, f.bd + .09);
  box(M.roof, 0, 3.525, f.z, f.bw + .3, .13, f.bd + .3);
  parapet(M, 0, 3.46, f.z, f.bw + .3, f.bd + .3);

  if (f.garden) {
    // These are the source's green garden surface and two narrow cream beds.
    // No new objects are placed on either roof or on this garden terrace.
    box(M.garden, 0, 3.63, f.z, 7.7, .06, 5.8);
    for (const s of [-1, 1]) box(M.trim, s * 3.73, 3.82, f.z, .22, .3, 5.6);
  }
  box(M.stone, f.tx, f.towerBottom - .08, f.tz, f.tw + .08, .16, f.td + .08);
  box(M.wall, f.tx, (f.towerBottom + f.towerTop) / 2, f.tz,
    f.tw, f.towerTop - f.towerBottom, f.td);
  for (let floor = 1; floor < f.floors; floor++) {
    box(M.trim, f.tx, f.towerBottom + floor * 1.65 + .0025, f.tz,
      f.tw + .09, .075, f.td + .09);
  }
  box(M.roof, f.tx, f.towerTop + .065, f.tz, f.tw + .3, .13, f.td + .3);
  parapet(M, f.tx, f.towerTop, f.tz, f.tw + .3, f.td + .3);

  // The third source also contains a small pavilion buried inside its podium.
  // Retain its separate walls and roof at their source height, still concealed.
  if (f.kind === 3) {
    box(M.stone, 2.5, .08, 1.14, 2.58, .16, 2.58);
    box(M.trim, 2.5, .985, 1.14, 2.5, 1.65, 2.5);
    box(M.roof, 2.5, 1.875, 1.14, 2.8, .13, 2.8);
    parapet(M, 2.5, 1.81, 1.14, 2.8, 2.8);
  }
}

function windows(M, f) {
  let index = 0;
  const scene = () => {
    const n = index++;
    return n % 5 < 3 ? (Math.floor(n / 3) + f.kind) % 4 : -1;
  };
  for (let floor = 0; floor < 2; floor++) {
    const y = 1.04 + floor * 1.65;
    for (let i = 0; i < f.wx.length; i++) {
      window(M, f.wx[i], y, f.back, .79, .9, 180, scene());
      if (floor || i !== 2 && i !== 3) window(M, f.wx[i], y, f.front, .79, .9, 0, scene());
    }
    for (const z of f.sideZ) {
      window(M, f.bw / 2, y, z, .73, .9, 90, scene());
      window(M, -f.bw / 2, y, z, .73, .9, -90, scene());
    }
  }
  const across = f.garden ? 3 : 4, side = f.garden ? 2 : 3;
  for (let floor = 0; floor < f.floors; floor++) {
    const y = f.towerBottom + .88 + floor * 1.65;
    for (let i = 0; i < across; i++) {
      const x = f.tx - f.tw / 2 + f.tw * (i + 1) / (across + 1);
      window(M, x, y, f.tz + f.td / 2, .79, .9, 0, scene());
      window(M, x, y, f.tz - f.td / 2, .79, .9, 180, scene());
    }
    for (let i = 0; i < side; i++) {
      const z = f.tz - f.td / 2 + f.td * (i + 1) / (side + 1);
      window(M, f.tx + f.tw / 2, y, z, .73, .9, 90, scene());
      window(M, f.tx - f.tw / 2, y, z, .73, .9, -90, scene());
    }
  }
}

function entrance(M, f, row) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1 || Math.abs(z - 3.53) > 1e-6) throw Error('Unexpected podium entrance');
  const depth = z - f.front;
  // A short, solid dark passage brings the actual door leaf to the marker.
  for (const s of [-1, 1]) {
    box(M.door, x + s * .4425, .87, f.front + depth / 2, .065, 1.42, depth);
    box(M.trim, x + s * .4425, .87, z - .025, .065, 1.42, .075);
    box(M.trim, x + s * .53, .82, 3.48, .065, 1.64, .065);
  }
  box(M.door, x, 1.5475, f.front + depth / 2, .82, .065, depth);
  box(M.trim, x, 1.5475, z - .025, .82, .065, .075);
  box(M.door, x, .81, z - .03, .82, 1.3, .06);
  for (const dx of [-.246, 0, .246]) box(M.wood, x + dx, .81, z + .009, .018, 1.1, .012);
  box(M.brass, x + .24, .84, z + .035, .028, .19, .025);
  for (const y of [.77, .91]) box(M.brass, x + .24, y, z + .024, .028, .02, .04);
  box(M.glass, x, 1.487, z - .014, .77, .045, .022);
  box(M.stone, x, .04, row.d / 2 - .25, 1.34, .08, .5);
  box(M.trim, x, .12, z - .1, 1.13, .08, .32);
  box(M.dark, x, .164, z - .08, .75, .008, .2);

  // Original full 1.42 x .72 x .10 blue canopy, seated on its two 65 mm posts.
  box(M.canopy, x, 1.69, f.front + .36, 1.42, .1, .72);
  for (const dx of [-.5, -.25, 0, .25, .5]) box(M.trim, x + dx, 1.673, 3.607, .035, .045, .006);
  box(M.door, 0, 1.99, f.front + .032, 2.74, .34, .064);
  atlas(M.labels, [0, (f.kind - 1) * 96, 512, 96], 0, 1.99, f.front + .069, 2.66, .31);
  atlas(M.labels, [(f.kind - 1) * 128, 288, 128, 56], -.86, 1.43, f.front + .012, .32, .14);

  const lx = .83;
  box(M.dark, lx, 1.53, f.front + .04, .15, .24, .08);
  box(M.lamp, lx, 1.53, f.front + .094, .1, .16, .028);
  box(M.dark, lx, 1.67, f.front + .073, .2, .04, .146);
  box(M.brass, .82, 1.1, f.front + .03, .16, .22, .06);
  box(M.dark, .82, 1.14, f.front + .066, .11, .06, .012);
  for (const dx of [-.035, .035]) box(M.trim, .82 + dx, 1.04, f.front + .067, .025, .025, .014);
  box(M.wood, -.92, .91, f.front + .028, .45, .53, .056);
  atlas(M.labels, [0, 344, 256, 112], -.92, .91, f.front + .061, .4, .45);

  for (let i = 0; i < 3; i++) {
    box(M.accent, -1.08 + i * .24, .37, f.front + .055, .22, .3, .11);
    box(M.dark, -1.08 + i * .24, .43, f.front + .115, .15, .02, .01);
    box(M.brass, -1.08 + i * .24, .29, f.front + .115, .055, .025, .01);
  }
  atlas(M.labels, [256, 400, 256, 56], -.84, .56, f.front + .012, .58, .11);

  atlas(M.labels, [(f.kind - 1) * 128, 456, 128, 56], f.tx, row.h - .435,
    f.tz + f.td / 2 + .008, .58, .19);
}

function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .19, z, .05, .38, .28);
    box(M.dark, x + s * width * .36, .47, z - .13, .035, .32, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .105 + i * .105, width, .05, .085);
  for (const y of [.5, .61]) box(M.wood, x, y, z - .13, width, .075, .035);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .12 * scale, z, .14 * scale, .24 * scale, { seg: 8, res: 32 });
  cylinder(M.trim, x, .24 * scale, z, .155 * scale, .035 * scale, { seg: 8, res: 32 });
  cylinder(M.soil, x, .261 * scale, z, .128 * scale, .008, { seg: 8, res: 32 });
  box(M.wood, x, .39 * scale, z, .025, .27 * scale, .025);
  for (let i = 0; i < 5; i++) {
    const angle = i * 2.4;
    foliage(i % 2 ? M.leafLight : M.leaf, x + Math.cos(angle) * .065 * scale,
      (.41 + i % 3 * .08) * scale, z + Math.sin(angle) * .065 * scale, .14 * scale, .14 * scale, .12 * scale);
  }
}

function aircon(M, x, y, z, angle) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.dark, s * .25, -.24, .085, .035, .035, .17);
      box(M.dark, s * .25, -.16, .0175, .035, .16, .035);
    }
    roundedBox(M.trim, 0, 0, .084, .74, .44, .168, .015, soft);
    cylinder(M.dark, -.14, 0, .175, .15, .014, { axis: 'z', seg: 10, res: 32 });
    cylinder(M.steel, -.14, 0, .187, .048, .012, { axis: 'z', seg: 8, res: 32 });
    for (let i = -2; i <= 2; i++) decal(M.steel, -.14, i * .048, .196, .24, .012, '+z');
    for (let i = 0; i < 4; i++) decal(M.pipe, .22, -.115 + i * .076, .176, .17, .018, '+z');
    box(M.pipe, .39, -.19, .018, .04, .48, .036);
  });
}

function utilities(M, f) {
  aircon(M, f.bw / 2, 1.99, .55, 90);
  aircon(M, f.tx + f.tw / 2, f.towerBottom + 1.64, f.tz, 90);
  for (const [floor, side] of [[2, 1], [6, -1]]) {
    aircon(M, f.tx + side * .65, f.towerBottom + floor * 1.65 + 1.64,
      f.tz - f.td / 2, 180);
  }
  // Every pipe lies on a vertical facade and stops below the original roof edge.
  for (const x of [-f.bw / 2 + .16, f.bw / 2 - .16]) {
    const z = f.back - .035, top = 3.4;
    cylinder(M.pipe, x, (top + .12) / 2, z, .032, top - .12, { seg: 8, res: 32 });
    for (const y of [.4, 1.7, 3.2]) box(M.dark, x, y, f.back - .018, .075, .035, .036);
    box(M.pipe, x, .12, f.back - .07, .064, .064, .13);
  }
  const px = f.tx + f.tw / 2 - .14, pz = f.tz - f.td / 2 - .035;
  const y0 = f.towerBottom + .15, y1 = f.towerTop - .04;
  cylinder(M.pipe, px, (y0 + y1) / 2, pz, .032, y1 - y0, { seg: 8, res: 32 });
  for (let i = 1; i < f.floors; i += 3) box(M.dark, px, f.towerBottom + i * 1.65,
    f.tz - f.td / 2 - .018, .075, .035, .036);
}

function flowerBoxes(M, f) {
  for (const x of [f.wx[0], f.wx[5]]) {
    const y = 2.16, z = f.front + .18;
    for (const s of [-1, 1]) {
      box(M.dark, x + s * .22, y - .09, f.front + .14, .035, .04, .28);
      box(M.dark, x + s * .22, y - .005, f.front + .0175, .035, .17, .035);
    }
    box(M.pot, x, y, z, .69, .14, .22);
    decal(M.soil, x, y + .074, z, .62, .16, 'up');
    for (let i = -1; i <= 1; i++) {
      foliage(M.leafLight, x + i * .2, y + .16, z, .14, .1, .11);
      foliage(i === 0 ? M.flower : M.lamp, x + i * .2, y + .25, z + .025, .055, .055, .045);
    }
  }
}

function rod(M, a, b, radius = .014, material = M.accent) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  if (Math.abs(dz) > 1e-8) throw Error('Bicycle rods must be in the frame plane');
  const mid = a.map((v, i) => (v + b[i]) / 2);
  const p = cylinder(material, ...mid, radius, Math.hypot(dx, dy), { seg: 6, res: 32, caps: false });
  transform(p, { rotZ: Math.atan2(-dx, dy) * 180 / Math.PI, about: mid });
}

function wheel(M, x, y, z) {
  const positions = [], normals = [], indices = [], seg = 10, r = .22, inner = .177, depth = .027;
  for (const [radius, dz] of [[r, depth], [inner, depth], [r, -depth], [inner, -depth]]) {
    for (let i = 0; i < seg; i++) {
      const a = i / seg * Math.PI * 2, nx = Math.sin(a), ny = -Math.cos(a);
      positions.push(x + nx * radius, y + ny * radius, z + dz);
      normals.push(nx * .6, ny * .6, Math.sign(dz) * .8);
    }
  }
  for (let i = 0; i < seg; i++) {
    const j = (i + 1) % seg;
    for (const quad of [[i, j, j + seg, i + seg], [i + 2 * seg, i + 3 * seg, j + 3 * seg, j + 2 * seg],
      [i, i + 2 * seg, j + 2 * seg, j], [i + seg, j + seg, j + 3 * seg, i + 3 * seg]]) {
      indices.push(quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]);
    }
  }
  mesh(M.dark, positions, normals, indices);
  for (const angle of [0, Math.PI / 3, 2 * Math.PI / 3]) {
    const dx = Math.cos(angle) * inner, dy = Math.sin(angle) * inner;
    rod(M, [x - dx, y - dy, z], [x + dx, y + dy, z], .005, M.steel);
  }
  cylinder(M.brass, x, y, z, .026, .065, { axis: 'z', seg: 6, res: 32 });
}

function bicycle(M, f) {
  const x = -1.83, z = f.front + .5;
  for (const rx of [x - .33, x + .33]) wheel(M, rx, .22, z);
  const rear = [x - .33, .22, z], crank = [x - .055, .25, z];
  const saddle = [x - .17, .62, z], head = [x + .22, .61, z], front = [x + .33, .22, z];
  for (const [a, b] of [[rear, crank], [rear, saddle], [saddle, crank], [saddle, head],
    [head, crank], [head, front], [saddle, [x - .19, .7, z]], [head, [x + .19, .76, z]]]) rod(M, a, b);
  roundedBox(M.dark, x - .19, .71, z, .21, .045, .13, .01, soft);
  cylinder(M.steel, x + .19, .76, z, .012, .25, { axis: 'z', seg: 6, res: 32 });
  cylinder(M.dark, x + .19, .76, z + .09, .016, .07, { axis: 'z', seg: 6, res: 32 });
  cylinder(M.dark, x + .19, .76, z - .09, .016, .07, { axis: 'z', seg: 6, res: 32 });
  cylinder(M.brass, ...crank, .035, .085, { axis: 'z', seg: 6, res: 32 });
  box(M.dark, crank[0] + .075, crank[1] - .03, z + .06, .11, .025, .045);
  // The bike leans against a small grounded inverted-U rack behind its frame.
  const rz = z - .11;
  for (const s of [-1, 1]) {
    box(M.steel, x + s * .18, .275, rz, .03, .55, .035);
    box(M.dark, x + s * .18, .015, rz, .11, .03, .12);
  }
  box(M.steel, x, .55, rz, .39, .03, .035);
  box(M.steel, x + .17, .47, z - .055, .035, .035, .11);
}

function street(M, f) {
  bench(M, 2.35, f.front + .34, f.garden ? 1.52 : 1.3);
  plant(M, -3.65, f.front + .29, f.garden ? 1.14 : .95);
  plant(M, 3.65, f.front + .3, f.kind === 3 ? 1.05 : .82);
  for (let i = 0; i < 2; i++) {
    const x = -2.75 + i * .4, z = f.front + .2;
    roundedBox(i ? M.accent : M.door, x, .23, z, .31, .46, .25, .018, soft);
    box(M.dark, x, .4775, z, .34, .035, .28);
    atlas(M.labels, [256 + i * 128, 344, 128, 56], x, .28, z + .132, .24, .09);
    box(M.dark, x, .52, z + .04, .11, .05, .018);
  }
  if (f.garden) flowerBoxes(M, f);
  if (f.kind === 3) bicycle(M, f);
}

function exactBounds(row) {
  const ps = allParts(), lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...ps.map(p => p.box.min[k])), max = Math.max(...ps.map(p => p.box.max[k]));
    if (Math.abs(min - lo[k]) > 1e-6 || Math.abs(max - hi[k]) > 1e-6) {
      throw Error(`Podium bounds ${k}: ${min} .. ${max}; expected ${lo[k]} .. ${hi[k]}`);
    }
  }
  const points = ps.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 15000) throw Error(`Podium point budget: ${points}`);
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [[.94, .86, .68, 1], [.96, .885, .7, 1], [.95, .865, .67, 1]][f.kind - 1]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('stone', [.57758, .521, .41254, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('glass', [.346704, .62396, .55834, 1]);
  add('garden', [.23074, .31399, .10946, 1]);
  add('canopy', [.14413, .28744, .34191, 1]);
  add('door', [[.13843, .26225, .22697, 1], [.105, .25, .2, 1], [.1, .19, .29, 1]][f.kind - 1]);
  add('accent', rgba([P.teal, P.sage, P.navy][f.kind - 1], .58));
  add('dark', rgba(P.charcoal, .4)); add('steel', rgba(P.steel, .5));
  add('brass', [.65837, .43966, .14703, 1]); add('pipe', rgba(P.teal, .5));
  add('pot', rgba(f.garden ? P.clay : P.peach, .72));
  add('soil', rgba(WOODS.walnut.base, .23));
  add('leaf', rgba(P.sage, .33)); add('leafLight', rgba(P.mint, .45));
  add('flower', rgba(P.blush, .9));
  add('lamp', rgba(P.butter));
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('labels', [1, 1, 1, 1], { texture: 0 });
  add('rooms', [1, 1, 1, 1], { texture: 1, alpha: 'mask' });

  podiumAndTower(M, f, row);
  windows(M, f);
  entrance(M, f, row);
  utilities(M, f);
  street(M, f);
  exactBounds(row);
  // The first original/refined comparison showed the .55 default darkening the
  // nested frames, floor bands and podium roofs. Preserve their source colours.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { museumTextures } from './_bundle-bld223-art.mjs';

const rgb = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const unit = v => { const l = Math.hypot(...v); return v.map(x => x / l); };

// Plan rules measured from the original meshes, including the asymmetric entrance projections.
function form(row, dinosaur) {
  const B = row.h > 4.5, bw = row.w - .5;
  const back = -row.d / 2 + .25;
  const front = !B ? 2.7075 : dinosaur ? row.entrance.z - 1.05 : row.entrance.z - .23 * bw - .36;
  const bd = front - back, cz = (front + back) / 2;
  return { B, bw, bd, back, front, cz, top: B ? 3.68 : 3.38,
    room: [-.23 * bw, cz - .12 * bd, .42 * bw, .62 * bd],
    porticoWidth: .78 * bw, postX: [-.3, -.1, .1, .3].map(k => k * bw),
    doorZ: Math.min(row.entrance.z, row.d / 2 - .04),
  };
}

function face(material, vertices, uv = 1) {
  const [a, b, c] = vertices, u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
  const n = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))), axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n), uvs: vertices.flatMap(p => [p[axes[0]] / uv, p[axes[1]] / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function atlas(material, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function ellipsoid(material, x, y, z, rx, ry, rz, seg = 8) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      normals.push(...unit([n[0] / rx, n[1] / ry, n[2] / rz])); uvs.push(j / seg, ring / 4);
    }
  }
  const top = positions.length / 3; positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, 1 + j, 2 + j);
    for (let r = 0; r < 2; r++) { const k = 1 + r * (seg + 1) + j; indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2); }
    const k = 1 + 2 * (seg + 1) + j; indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices, box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function rod(material, a, b, radius = .025, seg = 6) {
  const d = b.map((v, k) => v - a[k]), length = Math.hypot(...d), mid = a.map((v, k) => (v + b[k]) / 2);
  const p = cylinder(material, 0, 0, 0, radius, length, { seg, res: 20 });
  const rotX = Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI;
  const rotZ = -Math.atan2(d[0], d[1]) * 180 / Math.PI;
  transform(p, { rotX, rotZ, move: mid });
}

function hipRoof(M, x, z, w, d, eave, peak) {
  const hw = w / 2, hd = d / 2;
  const fl = [x - hw, eave, z + hd], fr = [x + hw, eave, z + hd], bl = [x - hw, eave, z - hd], br = [x + hw, eave, z - hd];
  const rl = [x - hw / 2, peak, z], rr = [x + hw / 2, peak, z];
  face(M.roof, [fl, fr, rr, rl], 1.5); face(M.roof, [br, bl, rl, rr], 1.5);
  face(M.roof, [bl, fl, rl], 1.5); face(M.roof, [fr, br, rr], 1.5);
  for (const s of [-1, 1]) {
    box(M.roofEdge, x, eave, z + s * hd, w, .12, .1);
    box(M.roofEdge, x + s * hw, eave, z, .1, .12, d);
  }
  box(M.roofEdge, x, peak - .012, z, w / 2, .024, .065);
  // Fine standing seams follow each measured slope and stop below the original ridge height.
  const count = Math.max(3, Math.floor(w / 1.15)), rise = peak - eave;
  for (let i = 1; i <= count; i++) {
    const xx = -hw + i * w / (count + 1), k = Math.min(1, (hw - Math.abs(xx)) / (hw / 2));
    const stop = hd * (1 - k) + .08;
    for (const s of [-1, 1]) rod(M.roofEdge,
      [x + xx, eave + rise * .12 / hd + .008, z + s * (hd - .12)],
      [x + xx, eave + rise * (1 - stop / hd) + .008, z + s * stop], .006, 6);
  }
}

function cornerMasonry(M, f) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const z = sz > 0 ? f.front : f.back;
    for (const y of [.45, 1.23, 2.01, 2.79]) {
      box(M.trim, sx * (f.bw / 2 - .13), y, z + sz * .014, .26, .28, .028);
      box(M.trim, sx * (f.bw / 2 + .014), y, z - sz * .13, .028, .28, .26);
    }
  }
}

function rooftopRoom(M, f, row) {
  const [x, z, w, d] = f.room;
  // The complete visible box stands on the roof deck; its original hip eaves and ridge heights are retained.
  box(M.plinth, x, 3.855, z, w + .15, .09, d + .15);
  box(M.wall, x, 4.275, z, w, .75, d);
  hipRoof(M, x, z, w + .4, d + .4, 4.65, row.h);
  box(M.door, x, 4.265, z + d / 2 + .016, .46, .53, .032);
  for (let i = 0; i < 5; i++) box(M.trim, x, 4.08 + i * .085, z + d / 2 + .04, .36, .025, .016);
  box(M.trim, x, 4.005, z + d / 2 + .06, .55, .06, .12);
}

function dome(M, x, z, radius, bottom, height) {
  const seg = 24, rings = 5, positions = [], normals = [], uvs = [], indices = [];
  for (let r = 0; r <= rings; r++) {
    const a = r / rings * Math.PI / 2, rr = Math.cos(a) * radius;
    for (let j = 0; j <= seg; j++) {
      const t = j / seg * Math.PI * 2, dx = Math.cos(t), dz = Math.sin(t);
      positions.push(x + rr * dx, bottom + Math.sin(a) * height, z + rr * dz);
      normals.push(...unit([Math.cos(a) * dx / radius, Math.sin(a) / height, Math.cos(a) * dz / radius]));
      uvs.push(j / seg * radius * Math.PI, r / rings);
    }
  }
  for (let r = 0; r < rings; r++) for (let j = 0; j < seg; j++) {
    const k = r * (seg + 1) + j;
    indices.push(k, k + seg + 1, k + 1, k + 1, k + seg + 1, k + seg + 2);
  }
  allParts().push({ material: M.roofEdge, positions, normals, uvs, indices, box: { min: [x - radius, bottom, z - radius], max: [x + radius, bottom + height, z + radius] } });
  cylinder(M.roofEdge, x, bottom + .025, z, radius, .05, { seg: 24, res: 20, caps: false });
}

function portico(M, f) {
  const z = f.front + .55;
  for (const x of f.postX) {
    // Keep the original 15 x 16 cm columns, with feet reaching the ground and small capitals.
    box(M.trim, x, .075, z, .23, .15, .24);
    box(M.trim, x, 1.55, z, .15, 2.8, .16);
    box(M.trim, x, 2.905, z, .23, .09, .24);
  }
  box(M.wall, 0, 3.025, f.front + .35, f.porticoWidth, .15, 1.05);
  box(M.trim, 0, 3.125, f.front + .35, f.porticoWidth + .025, .05, 1.05);
}

function dinosaurCanopy(M, f, row) {
  // The apparent slant is a long, narrow gable in the source, NOT a flat slab: 45-degree slopes along z.
  const back = -2.36508, front = row.d / 2, eave = 3.15, ridge = 3.7;
  face(M.roof, [[-.55, eave, front], [0, ridge, front], [0, ridge, back], [-.55, eave, back]], 1.3);
  face(M.roof, [[0, ridge, front], [.55, eave, front], [.55, eave, back], [0, ridge, back]], 1.3);
  face(M.roofEdge, [[-.55, 3.05, front], [.55, 3.05, front], [.55, eave, front], [0, ridge, front], [-.55, eave, front]]);
  face(M.roofEdge, [[.55, 3.05, back], [-.55, 3.05, back], [-.55, eave, back], [0, ridge, back], [.55, eave, back]]);
  face(M.roofEdge, [[-.55, 3.05, back], [.55, 3.05, back], [.55, 3.05, front], [-.55, 3.05, front]]);
  for (const s of [-1, 1]) box(M.roofEdge, s * .55, 3.1, (front + back) / 2, .09, .12, front - back);
  cylinder(M.roofEdge, 0, 3.725, (front + back) / 2, .05, front - back, { axis: 'z', seg: 6, res: 20 });
  // Slender new supports make the long arrival canopy believable without changing its profile or span.
  for (const s of [-1, 1]) {
    box(M.trim, s * .51, .055, front - .25, .15, .11, .16);
    box(M.pipe, s * .51, 1.575, front - .25, .07, 2.93, .07);
    rod(M.pipe, [s * .51, 2.7, front - .25], [s * .51, 3.09, front - .65], .023);
  }
  for (const z of [f.front + 1.65, front - .8]) {
    box(M.dark, 0, 3.04, z, .32, .045, .16);
    box(M.lamp, 0, 3.012, z, .25, .015, .1);
  }
}

function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.pot, x, floor + .14 * scale, z, .145 * scale, .28 * scale, { seg: 8, res: 20 });
  cylinder(M.trim, x, floor + .27 * scale, z, .156 * scale, .035 * scale, { seg: 8, res: 20 });
  box(M.wood, x, floor + .39 * scale, z, .025, .26 * scale, .025);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    ellipsoid(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .085 * scale, floor + (.44 + (i % 2) * .11) * scale, z + Math.sin(a) * .07 * scale, .14 * scale, .12 * scale, .09 * scale, 6);
  }
}

function pane(M, x, y, z, w, h, facing, kind = 0) {
  const start = allParts().length;
  // Single flat original green pane; 6.5 cm frame rails and 3.5 cm cross mullions stay separate from it.
  box(M.glass, 0, 0, .04, w - .13, h - .13, .024);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .0325), 0, .04, .065, h, .075);
    box(M.trim, 0, s * (h / 2 - .0325), .04, w - .13, .065, .075);
  }
  box(M.trim, 0, 0, .099, .035, h - .13, .024);
  box(M.trim, 0, -.0475, .099, w - .13, .035, .024);
  box(M.trim, 0, -h / 2 - .005, .083, w + .09, .07, .19);
  if (kind === 0) {
    for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .115), .02, .064, .07, h - .17, .014);
    box(M.pot, w * .23, -h / 2 + .135, .067, .13, .14, .025);
    ellipsoid(M.leaf, w * .23, -h / 2 + .27, .068, .095, .12, .018, 6);
  } else {
    box(M.wood, 0, -.3675, .073, w - .21, .035, .05);
    if (kind === 1) {
      // A mineral display stands in the glazed recess, below the cross bar.
      for (let i = 0; i < 3; i++) {
        const xx = (i - 1) * .22, hh = [.2, .3, .24][i];
        const p = box([M.amber, M.mint, M.lilac][i], xx, -.35 + hh / 2, .069, .13, hh, .025);
        transform(p, { rotZ: (i - 1) * 12, about: [xx, -.35 + hh / 2, .069] });
      }
    } else {
      cylinder(M.brass, -.2, -.24, .066, .11, .018, { axis: 'z', seg: 12, res: 20 });
      cylinder(M.pot, -.2, -.24, .078, .052, .009, { axis: 'z', seg: 8, res: 20 });
      box(M.navy, .21, -.22, .071, .23, .28, .025);
      box(M.cream, .21, -.22, .087, .16, .2, .006);
    }
    box(M.cream, -.17, .29, .059, .25, .23, .014);
    box(M.wood, .18, .28, .059, .14, .27, .014);
  }
  const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function sideBanner(M, f, dinosaur, B) {
  const x = f.bw / 2, z = f.cz, y = 2.15;
  box(M.dark, x + .024, y, z, .048, 1.8, .86);
  atlas(M.art, x + .052, y, z, .8, 1.72, '+x', [dinosaur ? 176 : B ? 88 : 0, 0, 80, 160]);
  for (const yy of [y - .9, y + .9]) box(M.brass, x + .06, yy, z, .05, .045, .94);
}

function entry(M, f, row, round) {
  const x = row.entrance.x, z = f.doorZ, bottom = .14, height = round ? 1.78 : 1.82, width = round ? .9 : .82;
  const start = round ? f.front + .2 + .23 * f.bw - .16 : f.front;
  const depth = z - start;
  for (const s of [-1, 1]) {
    box(M.trim, x + s * (width / 2 + .04), bottom + height / 2, start + depth / 2, .08, height, depth);
    box(M.trim, x + s * (width / 2 + .04), bottom + height / 2, z - .024, .08, height, .08);
  }
  box(M.trim, x, bottom + height - .04, start + depth / 2, width, .08, depth);
  box(M.door, x, bottom + (height - .08) / 2, z - .031, width, height - .08, .062);
  box(M.trim, x, bottom + height - .04, z - .025, width + .16, .08, .09);
  for (const s of [-1, 1]) {
    box(M.brass, x + s * width * .26, bottom + (height - .12) / 2, z + .007, .018, height - .3, .012);
    box(M.glass, x + s * width * .23, 1.26, z + .004, width * .24, .48, .008);
  }
  // A has an out-of-footprint approach point, so its flush push plate fits within the exact envelope.
  const handleDepth = row.entrance.z > row.d / 2 ? .009 : .04;
  box(M.brass, x + width * .3, .94, z + .014 + handleDepth / 2, .026, .21, handleDepth);
  box(M.brass, x - width * .22, .93, z + .014, .17, .018, .012);
  const edge = Math.min(row.d / 2, z + .16), stepBack = z - .18;
  box(M.plinth, x, .04, (edge + stepBack) / 2, width + .22, .08, edge - stepBack);
  box(M.trim, x, .11, z - .067, width + .08, .06, .2);
  box(M.dark, x, .146, z - .067, width - .12, .012, .15);
  // Wall lamps and the number plate attach to the actual entry jambs.
  const lx = x + width / 2 + .16;
  box(M.dark, x + width / 2 + .1, 1.6, z - .055, .12, .035, .11);
  box(M.dark, lx, 1.6, z - .04, .14, .23, .08);
  box(M.lamp, lx, 1.6, z + .005, .1, .15, .012);
  box(M.dark, lx, 1.73, z - .015, .18, .035, .1);
  box(M.signBack, x - width / 2 - .17, 1.58, z - .038, .27, .13, .076);
  atlas(M.labels, x - width / 2 - .17, 1.58, z + .004, .25, .115, '+z', [(round ? 1 : row.short.includes('-04-') ? 2 : 0) * 85, 56, 85, 45]);
}

function frontSign(M, f, row, dinosaur, round) {
  const z = round ? f.front + .2 + .23 * f.bw + .085 : f.front + .105;
  const y = round ? 2.325 : 2.575, w = round ? 1.65 : 1.85;
  roundedBox(M.signBack, 0, y, z, w, .75, .09, .02, { seg: 1, res: 20 });
  atlas(M.signs, 0, y, z + .05, w - .07, .66, '+z', [0, (dinosaur ? 2 : round ? 1 : 0) * 128, 512, 128], 512, 384);
  for (const s of [-1, 1]) {
    const x = s * .52, r = .23 * f.bw;
    const wall = round ? f.front + .2 + Math.sqrt(r * r - x * x) - .005 : f.front;
    const end = z - .035;
    box(M.brass, x, y, (wall + end) / 2, .045, .11, end - wall);
  }
  for (const s of [-1, 1]) {
    box(M.brass, s * w * .36, y + .45, z - .02, .04, .15, .08);
    box(M.dark, s * w * .36, y + .48, z + .045, .2, .045, .17);
    box(M.lamp, s * w * .36, y + .455, z + .07, .14, .012, .08);
  }
}

function frontBoards(M, f, dinosaur, round) {
  if (round) return;
  for (const s of [-1, 1]) {
    const x = s * f.bw * .195, z = f.front + .0275, y = 1.78;
    box(M.brass, x, y, z, .78, .84, .055);
    atlas(M.art, x, y, z + .033, .71, .77, '+z', [dinosaur ? 128 : 0, 168, 128, 88]);
  }
  const z = f.front + .04;
  box(M.signBack, f.bw * .365, 2.07, z, .6, .36, .08);
  atlas(M.labels, f.bw * .365, 2.07, z + .046, .56, .32, '+z', [0, 0, 256, 55]);
}

function rearDoor(M, f) {
  const x = 0, z = f.back;
  for (const s of [-1, 1]) box(M.trim, x + s * .43, 1.02, z - .035, .065, 1.72, .07);
  box(M.trim, x, 1.85, z - .035, .92, .07, .07);
  box(M.door, x, .995, z - .087, .78, 1.67, .055);
  box(M.glass, x, 1.43, z - .12, .55, .38, .012);
  box(M.brass, x - .28, .94, z - .15, .025, .2, .04);
  box(M.plinth, x, .045, z - .125, 1.0, .09, .25);
  box(M.trim, x, .125, z - .09, .88, .07, .18);
  box(M.signBack, x, 2.08, z - .025, .72, .21, .05);
  atlas(M.labels, x, 2.08, z - .055, .68, .18, '-z', [0, 103, 256, 35]);
  box(M.dark, x + .68, 1.65, z - .055, .15, .22, .11);
  box(M.lamp, x + .68, 1.65, z - .118, .1, .14, .016);
}

function bench(M, x, z, w = 1.1) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .34, .195, z, .07, .39, .3);
    box(M.dark, x + s * w * .34, .54, z - .12, .045, .44, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .415, z - .1 + i * .1, w, .06, .08);
  for (let i = 0; i < 2; i++) box(M.wood, x, .6 + i * .1, z - .13, w, .075, .035);
}

function utilities(M, f) {
  const left = -f.bw / 2, acz = f.cz + .3, acy = 2.18;
  for (const s of [-1, 1]) box(M.dark, left - .11, acy - .27, acz + s * .27, .22, .04, .045);
  roundedBox(M.trim, left - .115, acy, acz, .23, .48, .76, .025, { seg: 1, res: 20 });
  cylinder(M.dark, left - .237, acy, acz - .13, .17, .012, { axis: 'x', seg: 12, res: 20 });
  cylinder(M.steel, left - .245, acy, acz - .13, .065, .008, { axis: 'x', seg: 8, res: 20 });
  for (let i = 0; i < 5; i++) box(M.pipe, left - .236, acy - .14 + i * .07, acz + .23, .012, .025, .16);
  box(M.trim, left - .025, acy - .39, acz + .32, .05, .38, .04);
  for (const s of [-1, 1]) {
    const x = s * (f.bw / 2 - .11), top = f.B ? 3.8 : 3.38;
    cylinder(M.pipe, x, (top + .12) / 2, f.back - .09, .035, top - .12, { seg: 8, res: 20 });
    cylinder(M.pipe, x, top, f.back - .16, .035, .14, { axis: 'z', seg: 8, res: 20 });
    cylinder(M.pipe, x, .12, f.back - .12, .035, .08, { axis: 'z', seg: 8, res: 20 });
    for (const y of [.42, 1.65, 2.85]) box(M.dark, x, y, f.back - .05, .08, .035, .1);
  }
  for (let i = 0; i < 2; i++) {
    const x = f.bw * .18 + i * .4, z = f.back - .12;
    box(i ? M.leaf : M.navy, x, .23, z, .31, .46, .2);
    box(M.dark, x, .48, z, .34, .04, .22);
    atlas(M.labels, x, .3, z - .106, .23, .08, '-z', [i ? 128 : 0, 208, 128, 48]);
  }
  if (f.B) {
    const x = f.bw * .26, z = f.cz - .3;
    box(M.dark, x, 3.86, z, .68, .1, .68);
    cylinder(M.steel, x, 4.2, z, .29, .58, { seg: 12, res: 20 });
    for (const y of [3.96, 4.44]) cylinder(M.pipe, x, y, z, .303, .035, { seg: 12, res: 20 });
    cylinder(M.steel, x, 4.51, z, .315, .055, { seg: 12, res: 20 });
    box(M.pipe, x + .36, 4.05, z, .14, .04, .04);
    box(M.pipe, x + .42, 3.98, z, .04, .18, .04);
  } else {
    const x = 2.45, z = -1.45;
    box(M.roofEdge, x, 3.87, z, .32, .18, .32);
    box(M.steel, x, 3.975, z, .4, .04, .39);
    for (let i = 0; i < 3; i++) box(M.dark, x, 3.81 + i * .05, z + .165, .23, .016, .012);
  }
}

function smallBoard(M, f, dinosaur, round) {
  const x = round ? -2.35 : -f.bw * .2, z = round ? f.front + .53 : f.front + .65;
  const angle = 10, y = .35 * Math.cos(angle * Math.PI / 180) + .0175 * Math.sin(angle * Math.PI / 180);
  for (const s of [-1, 1]) {
    const p = box(M.wood, x, y, z + s * .085, .48, .7, .035);
    transform(p, { rotX: -s * angle, about: [x, y, z + s * .085] });
  }
  box(M.brass, x, .15, z, .4, .025, .27);
  cylinder(M.brass, x, y + .35 * Math.cos(angle * Math.PI / 180), z, .028, .49, { axis: 'x', seg: 8, res: 20 });
  const p = atlas(M.labels, x, y + .035, z + .107, .4, .39, '+z', [dinosaur ? 128 : 0, 141, 128, 62]);
  transform(p, { rotX: -angle, about: [x, y, z + .085] });
}

function dinosaurStatue(M, f) {
  const x = 1.62, z = f.front + 2.15, y = .12;
  box(M.plinth, x, .06, z, 1.28, .12, .55);
  ellipsoid(M.leafLight, x, y + .4, z, .39, .22, .17, 8);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rod(M.leafLight, [x + sx * .24, y + .36, z + sz * .1], [x + sx * .25, y, z + sz * .12], .055, 6);
  rod(M.leafLight, [x + .27, y + .42, z], [x + .43, y + .94, z], .075, 8);
  ellipsoid(M.leafLight, x + .49, y + .95, z, .15, .09, .095, 8);
  ellipsoid(M.dark, x + .54, y + .97, z + .086, .015, .015, .009, 6);
  rod(M.leafLight, [x - .3, y + .42, z], [x - .58, y + .2, z], .055, 6);
  for (let i = 0; i < 3; i++) ellipsoid(M.leaf, x - .18 + i * .18, y + .59, z + .04, .045, .015, .055, 6);
}

export async function makeMuseum(row, dinosaur = false) {
  const f = form(row, dinosaur), round = f.B && !dinosaur, materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', rgb(dinosaur ? [232, 206, 144] : f.B ? [222, 193, 131] : [235, 210, 151]));
  add('trim', [.94731, .87137, .70838, 1]); add('cream', rgb(P.cream));
  add('plinth', [.57758, .521, .41254, 1]);
  add('door', round ? [.095, .19, .28, 1] : [.13843, .26225, .22697, 1]);
  add('signBack', round ? [.095, .19, .28, 1] : [.13843, .26225, .22697, 1]);
  add('glass', [.3467, .62396, .55834, 1]);
  add('roof', [.12214, .17789, .20156, 1], { texture: 3 }); add('roofEdge', [.12214, .17789, .20156, 1]);
  add('brass', [.61721, .40198, .16513, 1]); add('steel', rgb(P.steel, .46));
  add('dark', rgb(P.charcoal, .34)); add('pipe', rgb(P.teal, .46));
  add('pot', rgb(P.clay, .77)); add('leaf', rgb(P.sage, .38)); add('leafLight', rgb(P.mint, .53));
  add('curtain', rgb(round ? P.lilac : P.butter)); add('lamp', rgb(P.butter));
  for (const c of ['navy', 'mint', 'lilac']) add(c, rgb(P[c], .8));
  add('amber', rgb(P.brass)); add('wood', [1, 1, 1, 1], { texture: 4 });
  add('signs', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('art', [1, 1, 1, 1], { texture: 2 });

  box(M.plinth, 0, .09, f.cz, f.bw + .15, .18, f.bd + .15);
  box(M.wall, 0, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd, { res: 1.3 });
  cornerMasonry(M, f);
  if (f.B) {
    box(M.roofEdge, 0, 3.745, f.cz, f.bw + .4, .13, f.bd + .4);
    for (const s of [-1, 1]) {
      box(M.trim, s * (f.bw / 2 + .2), 3.82, f.cz, .1, .28, f.bd + .4);
      box(M.trim, 0, 3.82, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
    }
    rooftopRoom(M, f, row);
  } else hipRoof(M, 0, f.cz, f.bw + .4, f.bd + .4, f.top, row.h);

  if (round) {
    const r = .23 * f.bw, z = f.front + .2;
    cylinder(M.trim, 0, 1.485, z, r, 2.65, { seg: 24, res: 20 });
    cylinder(M.plinth, 0, .08, z, r + .025, .16, { seg: 24, res: 20 });
    dome(M, 0, z, r + .12, 2.81, .75);
  } else portico(M, f);
  if (dinosaur) dinosaurCanopy(M, f, row);

  entry(M, f, row, round); frontSign(M, f, row, dinosaur, round); frontBoards(M, f, dinosaur, round);
  if (round) {
    for (const [i, x] of [-.34 * f.bw, .34 * f.bw].entries()) {
      pane(M, x, 1.6, f.front + .002, 1.05, 1.28, '+z', i + 1);
      box(M.signBack, x, 2.35, f.front + .1, 1.18, .07, .2);
      for (const dx of [-.43, .43]) box(M.brass, x + dx, 2.29, f.front + .06, .035, .12, .12);
    }
    box(M.signBack, f.bw * .34, .68, f.front + .04, .62, .31, .08);
    atlas(M.labels, f.bw * .34, .68, f.front + .086, .58, .27, '+z', [0, 0, 256, 55]);
  }
  for (const x of [-.34 * f.bw, .34 * f.bw]) pane(M, x, 1.34, f.back - .0025, .93, 1.28, '-z');
  for (const [i, z] of [f.back + 1.35, f.front - 1.3].entries()) {
    pane(M, f.bw / 2 + .002, 1.5, z, 1.12, 1.28, '+x', i + 1);
    box(M.signBack, f.bw / 2 + .1, 2.24, z, .2, .07, 1.26);
    for (const dz of [-.46, .46]) box(M.brass, f.bw / 2 + .06, 2.18, z + dz, .12, .12, .035);
  }
  sideBanner(M, f, dinosaur, f.B); rearDoor(M, f); utilities(M, f);
  bench(M, -f.bw * .405, f.front + .33, 1.03);
  plant(M, f.bw * .43, f.front + .36, 1.02);
  plant(M, -f.bw * .435, Math.min(f.front + .82, row.d / 2 - .22), .8);
  smallBoard(M, f, dinosaur, round);
  if (dinosaur) dinosaurStatue(M, f);
  return { materials, textures: await museumTextures(), bake: { strength: .15 } };
}

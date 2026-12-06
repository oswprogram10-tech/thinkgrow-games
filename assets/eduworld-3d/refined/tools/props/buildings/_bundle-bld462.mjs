import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld462-art.mjs';

const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 8 };

function form(row) {
  const kind = Number(row.short.match(/houseplex-(\d+)/)[1]) - 2;
  if (![0, 1, 2].includes(kind)) throw Error('Unexpected bld462 house');
  const corner = kind === 1, hall = kind === 2;
  const bw = row.w - (corner ? .95 : .4);
  const bd = row.d - (hall ? 1.72 : corner ? 1.02 : .92);
  const cx = corner ? -.275 : 0, cz = -row.d / 2 + bd / 2 + .2;
  const front = cz + bd / 2, back = cz - bd / 2;
  const entryFront = front + (corner ? .1 : hall ? .8 : 0);
  const ex = row.entrance.x;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1 ||
      Math.abs(row.entrance.z - entryFront - .64) > 1e-6) {
    throw Error('Unexpected houseplex porch entrance');
  }
  return { kind, corner, hall, bw, bd, cx, cz, front, back, entryFront, ex,
    left: cx - bw / 2, right: cx + bw / 2, eave: row.h - .7,
    wx: [-.3, -.1, .1, .3].map(t => cx + bw * t),
    sideZ: [-.25, 0, .25].map(t => cz + bd * t) };
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / len)),
    uvs: vertices.flatMap(v => [v[0], v[1] + v[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(part);
  return part;
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function foliage(material, x, y, z, rx, ry, rz) {
  const seg = 6, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const q = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...q);
      normals.push(...q.map(v => v / len)); uvs.push(j / seg, ring / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, j + 1, j + 2);
    for (let r = 0; r < 2; r++) {
      const k = 1 + r * (seg + 1) + j;
      indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
    }
    const k = 1 + 2 * (seg + 1) + j;
    indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function hipRoof(M, f, height) {
  // The source's four smooth slopes and its left-right, half-width ridge.
  const hw = (f.bw + .3) / 2, hd = (f.bd + .3) / 2;
  const fl = [f.cx - hw, f.eave, f.cz + hd], fr = [f.cx + hw, f.eave, f.cz + hd];
  const bl = [f.cx - hw, f.eave, f.cz - hd], br = [f.cx + hw, f.eave, f.cz - hd];
  const rl = [f.cx - hw / 2, height, f.cz], rr = [f.cx + hw / 2, height, f.cz];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  // Disjoint fascia corners avoid the source's overlapping box end faces.
  for (const s of [-1, 1]) {
    box(M.roof, f.cx + s * hw, f.eave, f.cz, .1, .12, f.bd + .4);
    box(M.roof, f.cx, f.eave, f.cz + s * hd, f.bw + .2, .12, .1);
  }
}

function parapet(M, x, z, w, d, base, height) {
  for (const s of [-1, 1]) {
    box(M.wall, x + s * w / 2, base + height / 2, z, .1, height, d + .1);
    box(M.wall, x, base + height / 2, z + s * d / 2, w - .1, height, .1);
  }
}

function entryBlock(M, f) {
  if (f.corner) {
    const x = f.ex, z = f.front - .75;
    box(M.stone, x, .08, z, 1.18, .16, 1.78);
    box(M.canopy, x, 1.81, z, 1.1, 3.3, 1.7);
    box(M.trim, x, 1.8125, z, 1.19, .075, 1.79);
    box(M.roof, x, 3.525, z, 1.4, .13, 2);
    parapet(M, x, z, 1.4, 2, 3.46, .28);
    // The original pale inset cap stays empty; nothing is added on this roof.
    box(M.trim, x, 3.65, z, 1.2, .18, 1.8);
    window(M, x, 2.665, f.entryFront, .48, 1.03, 0, 2);
  } else if (f.hall) {
    const z = f.front + .15;
    box(M.stone, 0, .08, z, 2.38, .16, 1.38);
    box(M.trim, 0, .985, z, 2.3, 1.65, 1.3);
    box(M.roof, 0, 1.875, z, 2.6, .13, 1.6);
    box(M.canopy, 0, 1.94, z, 2.55, .16, 1.55);
    parapet(M, 0, z, 2.6, 1.6, 1.81, .28);
    // Keep the tall hall panes, separating their frames from the central door.
    for (const s of [-1, 1]) window(M, s * .835, .955, f.entryFront, .67, 1.15, 0, 1);
  }
}

function roomScene(M, w, h, style) {
  // Opaque original jade panes stay flat. Small, shallow silhouettes suggest
  // curtains and belongings through them without reflection or noise textures.
  for (const s of [-1, 1]) decal(M.curtain, s * (w / 2 - .035), .005, .099, .06, h - .025, '+z');
  const bottom = -h / 2;
  if (style === 1) {
    decal(M.wood, 0, bottom + .09, .103, w * .75, .035, '+z');
    for (let i = 0; i < 3; i++) decal([M.accent, M.butter, M.sky][i], (i - 1) * w * .18,
      bottom + .18, .107 + i * .002, w * .12, .13 + i * .025, '+z');
  } else if (style === 2) {
    decal(M.pot, w * .18, bottom + .09, .103, .095, .11, '+z');
    foliage(M.leaf, w * .18, bottom + .23, .108, .105, .115, .006);
  } else if (style === 3) {
    decal(M.wood, -w * .07, bottom + .12, .103, w * .7, .045, '+z');
    decal(M.dark, -w * .12, bottom + .25, .107, w * .37, .2, '+z');
    decal(M.screen, -w * .12, bottom + .26, .111, w * .3, .14, '+z');
  }
}

function window(M, x, y, z, w, h, angle, style = 0) {
  local(x, y, z, angle, () => {
    // Source frame 65 mm, mullions 35 mm and sill 70 x 190 mm.
    // The glass, contents and bars each occupy a separate depth layer.
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .03, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .03, w - .13, .065, .075);
    }
    roomScene(M, w - .13, h - .13, style);
    box(M.trim, 0, 0, .105, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .109, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .085, w + .09, .07, .19);
  });
}

function mainWindows(M, f) {
  for (let floor = 0; floor < 2; floor++) {
    const y = 1.04 + floor * 1.65;
    for (let i = 0; i < 4; i++) {
      window(M, f.wx[i], y, f.back, .79, .9, 180, (i + floor) % 4);
      // Hidden source windows inside the hall's solid projection are omitted.
      if (floor || f.corner || i === 0 || i === 3) {
        window(M, f.wx[i], y, f.front, .79, .9, 0, (i + floor + 1) % 4);
      }
    }
    for (let i = 0; i < 3; i++) {
      window(M, f.left, y, f.sideZ[i], .73, .9, -90, i === 1 ? 2 : 0);
      if (!f.corner || i !== 2) window(M, f.right, y, f.sideZ[i], .73, .9, 90, i === 1 ? 1 : 0);
    }
  }
}

function balconies(M, f) {
  if (f.kind !== 0) return;
  for (const x of [-1.4, 1.4]) {
    const z = f.front + .25, nose = f.front + .49;
    box(M.stone, x, 1.865, z, 1.9, .11, .48);
    box(M.trim, x, 2.4175, nose, 1.9, .055, .055);
    for (const s of [-1, 1]) {
      box(M.trim, x + s * .95, 2.165, z, .045, .55, .48);
      box(M.canopy, x + s * .95, 2.14, nose + .003, .035, .5, .035);
    }
    box(M.canopy, x, 2.14, nose + .003, .035, .5, .035);
    // Compact balcony planters sit on the balcony floor, below the window glass.
    const px = x + (x < 0 ? -.48 : .48);
    box(M.pot, px, 2.005, z + .045, .43, .17, .19);
    box(M.soil, px, 2.094, z + .045, .38, .008, .145);
    for (const s of [-1, 1]) {
      foliage(M.leaf, px + s * .1, 2.18, z + .045, .105, .1, .085);
      foliage(M.flower, px + s * .1, 2.27, z + .045, .047, .04, .042);
    }
    // A folded throw over the existing rail; the source's rail thickness stays.
    box(M.accent, x - .23, 2.32, nose + .028, .28, .25, .016);
  }
}

function doorAndPorch(M, f, row) {
  const x = f.ex, wall = f.entryFront, canopyZ = wall + .36;
  // The marker is the porch mouth: the dark leaf remains in the house wall.
  box(M.trim, x, .87, wall + .05, .98, 1.42, .1);
  box(M.door, x, .81, wall + .125, .82, 1.3, .06);
  for (const dx of [-.246, 0, .246]) box(M.brass, x + dx, .81, wall + .16, .018, 1.1, .012);
  box(M.brass, x + .27, .84, wall + .2, .026, .18, .035);
  for (const y of [.77, .91]) box(M.brass, x + .27, y, wall + .177, .026, .022, .05);
  // Two small steps fill the existing porch footprint, without a paved base.
  box(M.stone, x, .04, wall + .335, 1.34, .08, .65);
  box(M.stone, x, .12, wall + .2, 1.18, .08, .38);
  box(M.dark, x, .164, wall + .2, .65, .008, .22);
  for (const s of [-1, 1]) box(M.trim, x + s * .53, .82, row.entrance.z - .05, .065, 1.64, .065);
  box(M.canopy, x, 1.69, canopyZ, 1.42, .1, .72);
  // A narrow lower lip refines the same solid canopy; its depth stays 72 cm.
  box(M.canopy, x, 1.65, wall + .704, 1.42, .035, .032);

  const onPost = f.corner || f.hall;
  const numberX = x + (onPost ? .53 : .63), numberY = 1.39;
  const numberZ = onPost ? row.entrance.z - .005 : wall + .028;
  const numberW = onPost ? .23 : .3;
  box(M.door, numberX, numberY, numberZ, numberW, .14, .056);
  label(M.labels, [f.kind * 84, 0, 84, 34], numberX, numberY, numberZ + .034, numberW - .02, .118);
  box(M.metal, x - .36, 1.53, wall + .06, .14, .12, .12);
  box(M.lamp, x - .36, 1.53, wall + .128, .105, .075, .018);
  box(M.metal, x - .36, 1.6, wall + .075, .18, .025, .15);
  // Intercom alongside the entrance, joined to the wall by a backplate.
  const onJamb = f.corner || f.hall;
  const ix = f.corner ? x + .455 : x - (f.hall ? .455 : .62);
  const iz = wall + (onJamb ? .13 : .03), iw = onJamb ? .075 : .115;
  box(M.metal, ix, 1.13, iz, iw, .21, .06);
  box(M.screen, ix, 1.17, iz + .035, iw - .03, .07, .012);
  box(M.brass, ix, 1.075, iz + .036, .032, .026, .014);
  const signW = f.hall ? 1.94 : f.corner ? .92 : .8;
  const signH = f.hall ? .235 : f.corner ? .3 : .34;
  const signZ = f.hall ? f.front + .15 + .85 : wall + .0225;
  const signY = f.hall ? 1.95 : f.corner ? 1.93 : 1.995;
  box(M.door, x, signY, signZ, signW + .035, signH + .035, .045);
  const signRect = f.hall ? [0, 128, 512, 128] : [f.kind * 256, 0, 256, 128];
  label(M.sign, signRect, x, signY, signZ + .029, signW, signH, '+z', 512, 256);
}

function mailboxes(M, f) {
  // Every box touches masonry. The corner house uses the clear band between
  // floors; the hall's boxes hang on its solid left side, clear of the glazing.
  const x = f.corner ? f.cx - .27 : f.hall ? -1.15 : -.8;
  const z = f.hall ? f.entryFront - .33 : f.front;
  const y = f.corner ? 1.62 : .95;
  local(x, 0, z, f.hall ? -90 : 0, () => {
    for (let i = 0; i < 4; i++) {
      const xx = (i % 2 - .5) * .22, yy = y + Math.floor(i / 2) * .17;
      box(M.mail, xx, yy, .049, .2, .145, .098);
      box(M.dark, xx, yy + .032, .102, .145, .012, .008);
      label(M.labels, [i * 64, 36, 64, 28], xx, yy - .018, .108, .12, .047);
    }
  });
}

function bench(M, x, z, width = 1) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .35, .17, z, .045, .34, .26);
    box(M.metal, x + s * width * .35, .43, z - .11, .032, .31, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .36, z - .095 + i * .095, width, .05, .075);
  for (const y of [.46, .56]) box(M.wood, x, y, z - .14, width, .075, .035);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .12 * scale, z, .125 * scale, .24 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, .242 * scale, z, .14 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, .263 * scale, z, .115 * scale, .008, { seg: 8, res: 8 });
  box(M.wood, x, .35 * scale, z, .022, .2 * scale, .022);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .04 * scale,
      (.36 + i * .07) * scale, z + Math.sin(a) * .035 * scale, .13 * scale, .14 * scale, .11 * scale);
  }
  foliage(M.flower, x - .04 * scale, .63 * scale, z + .015, .046 * scale, .04 * scale, .045 * scale);
}

function utilities(M, f) {
  // Both the AC and refuse bins fit in the original 20 cm rear eave margin.
  const x = f.cx, z = f.back, y = 1.94;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .24, y - .22, z - .08, .035, .035, .16);
    box(M.metal, x + s * .24, y - .14, z - .025, .035, .16, .05);
  }
  roundedBox(M.trim, x, y, z - .09, .68, .37, .16, .012, soft);
  cylinder(M.dark, x - .12, y, z - .175, .122, .014, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .12, y, z - .19, .035, .018, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .12, y + i * .038, z - .185, .21, .012, .008);
  for (let i = 0; i < 4; i++) box(M.pipe, x + .2, y - .1 + i * .064, z - .175, .14, .018, .01);
  box(M.pipe, x + .38, y - .24, z - .055, .035, .48, .06);
  box(M.roof, f.cx, f.eave - .09, z - .12, f.bw + .05, .055, .055);
  for (const px of [f.left + .14, f.right - .14]) {
    cylinder(M.pipe, px, f.eave / 2, z - .09, .026, f.eave - .18, { seg: 8, res: 8 });
    box(M.pipe, px, f.eave - .095, z - .115, .052, .052, .14);
    box(M.pipe, px, .1, z - .12, .052, .052, .13);
    for (const yy of [.4, 1.7, 3.2]) box(M.metal, px, yy, z - .045, .074, .028, .09);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .38 - i * .34, bz = z - .085;
    box(i ? M.leafLight : M.door, bx, .2, bz, .26, .4, .16);
    box(M.metal, bx, .4175, bz, .28, .035, .18);
    box(M.brass, bx, .33, bz - .084, .085, .018, .015);
    label(M.labels, [i * 128, 100, 128, 32], bx, .235, bz - .099, .22, .067, '-z');
  }
}

function street(M, f) {
  bench(M, f.corner ? f.cx - .15 : f.hall ? 1.85 : 1.55, f.front + .4, f.hall ? .9 : 1);
  plant(M, f.left + .24, f.front + .4, 1.05);
  plant(M, f.corner ? f.ex - .85 : f.hall ? -1.65 : .9, f.front + .42, .75);
  if (f.hall) {
    local(1.15, 0, f.entryFront - .33, 90, () => {
      box(M.door, 0, 1.13, .024, .44, .49, .048);
      label(M.labels, [0, 140, 256, 74], 0, 1.13, .055, .4, .45);
    });
  }
}

function exactBounds(row) {
  const ps = allParts(), lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  const min = [0, 1, 2].map(k => Math.min(...ps.flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  const max = [0, 1, 2].map(k => Math.max(...ps.flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  for (let k = 0; k < 3; k++) if (Math.abs(min[k] - lo[k]) > 1e-6 || Math.abs(max[k] - hi[k]) > 1e-6) {
    throw Error(`bld462 axis ${k}: ${min[k]} .. ${max[k]}, expected ${lo[k]} .. ${hi[k]}`);
  }
  const points = ps.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`bld462 point budget: ${points}`);
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', f.corner ? [.96, .885, .7, 1] : f.hall ? [.945, .867, .69, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('stone', [.57758, .521, .41254, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('canopy', [.14413, .28744, .34191, 1]);
  add('glass', [.3467, .62396, .55834, 1]);
  add('door', f.corner ? [.075, .17, .225, 1] : f.hall ? [.11, .24, .18, 1] : [.13843, .26225, .22697, 1]);
  add('brass', [.65837, .43966, .14703, 1]);
  add('metal', rgba(P.charcoal, .42)); add('dark', rgba(P.charcoal, .27));
  add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('curtain', rgba(f.corner ? P.sky : f.hall ? P.butter : P.cream, .88));
  add('pot', rgba(f.corner ? P.sky : P.clay, .7));
  add('soil', rgba(WOODS.walnut.base, .22));
  add('leaf', [...P.sage.map((v, i) => v / 255 * [.2, .42, .16][i]), 1]);
  add('leafLight', [...P.mint.map((v, i) => v / 255 * [.27, .5, .24][i]), 1]);
  add('flower', rgba(f.corner ? P.butter : P.blush, .85));
  add('accent', rgba(f.corner ? P.lilac : f.hall ? P.mint : P.peach, .75));
  add('butter', rgba(P.butter, .8)); add('sky', rgba(P.sky, .7));
  add('screen', rgba(P.teal, .65)); add('lamp', rgba(P.butter));
  add('mail', rgba(f.corner ? P.navy : f.hall ? P.sage : P.teal, .5));
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('sign', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 });

  box(M.stone, f.cx, .08, f.cz, f.bw + .08, .16, f.bd + .08);
  box(M.wall, f.cx, (f.eave + .16) / 2, f.cz, f.bw, f.eave - .16, f.bd, { res: 1 });
  box(M.trim, f.cx, 1.8125, f.cz, f.bw + .09, .075, f.bd + .09);
  hipRoof(M, f, row.h);
  mainWindows(M, f); entryBlock(M, f); balconies(M, f);
  doorAndPorch(M, f, row); mailboxes(M, f); utilities(M, f); street(M, f);
  exactBounds(row);
  // The first comparison darkened the roof and cream window surrounds with
  // the default .55 bake. Keep their colours and use the requested light bake.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

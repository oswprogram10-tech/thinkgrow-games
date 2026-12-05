import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld397-art.mjs';

const soft = { seg: 1, res: 8 };
const rgba = c => [...c.map(v => v / 255), 1];

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / len)),
    uvs: vertices.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } });
}

function local(x, y, z, angle, make, depth = 1) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) {
    if (depth !== 1) for (let i = 0; i < p.positions.length; i += 3) {
      p.positions[i + 2] *= depth;
      p.normals[i + 2] /= depth;
      const len = Math.hypot(...p.normals.slice(i, i + 3));
      for (let k = 0; k < 3; k++) p.normals[i + k] /= len;
    }
    transform(p, { rotY: angle, move: [x, y, z] });
  }
}

function atlas(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / th : (u + n * rw) / tw);
}

function foliage(material, x, y, z, rx, ry, rz) {
  const seg = 6, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let ring = 1; ring <= 3; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const nn = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...nn);
      normals.push(...nn.map(v => v / len)); uvs.push(j / seg, ring / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, j + 1, j + 2);
    for (let ring = 0; ring < 2; ring++) {
      const k = 1 + ring * (seg + 1) + j;
      indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
    }
    const k = 1 + 2 * (seg + 1) + j;
    indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

// Measured original plans. All roof ridges, wing overlaps, and recessed doors retain their positions.
export function form(row, kind) {
  const barn = kind === 3, courtyard = kind === 1 || kind === 2;
  const bw = row.w - .4, bd = barn ? 3.7 : courtyard ? 2.4 : 2.7;
  const front = row.entrance.z - .14, cz = front - bd / 2;
  return { kind, barn, courtyard, bw, bd, front, back: front - bd, cz,
    eave: barn ? 2.58 : 2.18, ridge: barn ? row.h : row.h - .0683,
    roofW: row.w, roofD: bd + .4, wingX: (row.w - 2.1) / 2,
    wings: kind === 2 ? [-1, 1] : kind === 1 ? [-1] : [] };
}

function gable(M, x, z, w, d, eave, ridge, capTop, material = M.roof) {
  const l = x - w / 2, r = x + w / 2, back = z - d / 2, front = z + d / 2;
  face(material, [[l, eave, front], [r, eave, front], [r, ridge, z], [l, ridge, z]]);
  face(material, [[r, eave, back], [l, eave, back], [l, ridge, z], [r, ridge, z]]);
  // Filled slate/terracotta gable ends are landmarks in the original, rather than plaster triangles.
  face(material, [[l, eave - .1, back], [l, eave - .1, front], [l, eave, front], [l, ridge, z], [l, eave, back]]);
  face(material, [[r, eave - .1, front], [r, eave - .1, back], [r, eave, back], [r, ridge, z], [r, eave, front]]);
  face(material, [[l, eave - .1, back], [r, eave - .1, back], [r, eave - .1, front], [l, eave - .1, front]]);
  for (const zz of [back, front]) box(material, x, eave - .05, zz, w, .12, .09);
  cylinder(material, x, capTop - .05, z, .05, w, { axis: 'x', seg: 8, res: 8 });
}

function gambrel(M, f, row) {
  const back = f.cz - f.roofD / 2, front = f.cz + f.roofD / 2;
  const profile = [[-row.w / 2, f.eave], [-row.w * .34, f.eave + .9], [0, row.h],
    [row.w * .34, f.eave + .9], [row.w / 2, f.eave]];
  for (let i = 0; i < profile.length - 1; i++) {
    const [x0, y0] = profile[i], [x1, y1] = profile[i + 1];
    face(M.roof, [[x0, y0, front], [x1, y1, front], [x1, y1, back], [x0, y0, back]]);
  }
  // Full cream pentagonal ends and the loft window are kept at the original size.
  face(M.wall, [...profile].reverse().map(([x, y]) => [x, y, front]));
  face(M.wall, profile.map(([x, y]) => [x, y, back]));
  for (const s of [-1, 1]) box(M.roof, s * (row.w / 2 - .018), f.eave - .035, f.cz, .036, .07, f.roofD);
}

function shell(M, f, row) {
  box(M.stone, 0, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, 0, (.18 + f.eave) / 2, f.cz, f.bw, f.eave - .18, f.bd);
  if (f.barn) gambrel(M, f, row);
  else gable(M, 0, f.cz, f.roofW, f.roofD, f.eave, f.ridge, row.h);
  for (const s of f.wings) {
    const x = s * f.wingX;
    box(M.stone, x, .1, .6, 1.85, .16, 3.35);
    box(M.wall, x, 1.08, .6, 1.7, 1.8, 3.2);
    gable(M, x, .6, 2.1, 3.6, 1.98, 2.88, 2.9483, M.clayRoof);
  }
  if (f.kind === 0) {
    // Original solid timber veranda, two 90 mm posts, and separate full-depth low gable.
    box(M.deck, 0, .115, f.front + .5, f.bw + .1, .13, 1);
    for (const s of [-1, 1]) box(M.post, s * 2.8, 1.08, f.front + .92, .09, 1.8, .09);
    gable(M, 0, f.front + .5, 6, 1.16, 1.98, 2.33, 2.3983);
    // The original slender posts keep their section; a timber beam and knee braces join them to the roof.
    box(M.post, 0, 1.9, f.front + .92, 5.69, .08, .09);
    for (const s of [-1, 1]) {
      const p = box(M.wood, s * 2.69, 1.9, f.front + .92, .045, .31, .055);
      transform(p, { rotZ: s * 40, about: [s * 2.69, 1.9, f.front + .92] });
    }
    // A narrow outer step meets the veranda, with its foot at ground level.
    box(M.stone, 0, .045, row.d / 2 - .1, 1.04, .09, .2);
  }
}

function window(M, x, y, z, w, h, angle, detailed = false) {
  local(x, y, z, angle, () => {
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .03, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .03, w - .13, .065, .075);
      // Inset curtain edges leave the jade glazing broad, clean, and untextured.
      box(M.curtain, s * (w / 2 - .105), .015, .102, .045, h - .17, .008);
    }
    box(M.trim, 0, 0, .119, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .122, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
    if (detailed) {
      box(M.wood, 0, -h / 2 + .12, .104, w - .2, .025, .014);
      box(M.pot, w * .2, -h / 2 + .18, .108, .09, .11, .012);
      foliage(M.leaf, w * .2, -h / 2 + .3, .115, .065, .09, .009);
      box(M.book, -w * .18, -h / 2 + .17, .11, .12, .07, .012);
    }
  });
}

function windows(M, f) {
  for (const s of [-1, 1]) {
    if (!f.wings.includes(s)) window(M, s * f.bw * .28, 1.185, f.front, .77, .91, 0, true);
    window(M, s * f.bw * .25, 1.22, f.back, .73, .78, 180, true);
    for (const z of [f.cz - f.bd * .27, f.cz + f.bd * .27]) {
      if (f.wings.includes(s) && z > -1) continue;
      window(M, s * f.bw / 2, 1.145, z, f.bd * .2 + .13, .83, s * 90, z > f.cz);
    }
  }
  for (const s of f.wings) {
    const x = s * f.wingX;
    // The original wing windows behind the main house stay concealed by its solid walls.
    for (const side of [-1, 1]) window(M, x + side * .85, 1.145, 1.464, .73, .83, side * 90, true);
  }
  if (f.barn) window(M, 0, 3.24, f.front + .2, .83, .78, 0, true);
}

function nameSign(M, f, row) {
  const x = 0, y = f.kind === 0 ? 1.755 : f.barn ? 2.31 : 1.94;
  const z = f.kind === 0 ? row.d / 2 - .045 : f.front + .0375;
  const w = f.barn ? 1.96 : f.kind === 0 ? 2.15 : 1.73;
  const h = f.kind === 0 ? .24 : .28;
  roundedBox(M.door, x, y, z, w, h, .075, .014, soft);
  atlas(M.sign, [0, f.kind * 64, 512, 64], x, y, z + .04, w - .035, h - .025, '+z', 512, 256);
  if (f.kind === 0) for (const sx of [-.82, .82]) box(M.brass, sx, 1.91, z - .015, .025, .14, .025);
}

function door(M, f, row) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Farmhouse entrance must face +z');
  const x = row.entrance.x, z = row.entrance.z, w = f.barn ? 1.25 : .72, h = f.barn ? 1.75 : 1.4;
  // A dark solid returned jamb bridges the short original recess from facade to door leaf.
  for (const s of [-1, 1]) {
    box(M.door, x + s * (w / 2 + .04), .18 + h / 2, (f.front + z) / 2, .08, h, z - f.front + .06);
    box(M.trim, x + s * (w / 2 + .04), .18 + h / 2, z - .052, .08, h + .08, .075);
  }
  box(M.trim, x, .18 + h + .04, z - .052, w + .16, .08, .075);
  box(M.door, x, .18 + h / 2, z - .015, w, h, .06);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * w * .3, .18 + h / 2, z + .022, .018, h - .2, .012);
  box(M.brass, x + w * .31, .18 + h * .52, z + .05, .028, .17, .025);
  for (const yy of [-.065, .065]) box(M.brass, x + w * .31, .18 + h * .52 + yy, z + .03, .028, .022, .04);
  box(M.trim, x, .175, z, w + .07, .025, .1);
  if (f.barn) for (const s of [-1, 1]) for (const y of [.51, 1.58]) {
    box(M.dark, x + s * (w / 2 - .035), y, z + .025, .1, .034, .018);
    box(M.brass, x + s * (w / 2 - .035), y, z + .038, .015, .018, .012);
  }
  if (f.kind !== 0) {
    box(M.stone, x, .04, z + .2, w + .18, .08, .2);
    box(M.trim, x, .115, z + .07, w + .1, .07, .18);
    box(M.mat, x, .154, z + .085, w - .05, .008, .15);
    const canopyY = .18 + h + .19;
    const canopy = box(M.roof, x, canopyY, f.front + .23, w + .33, .065, .4);
    transform(canopy, { rotX: 9, about: [x, canopyY, f.front + .23] });
    for (const s of [-1, 1]) box(M.post, x + s * (w / 2 + .08), canopyY - .095, f.front + .11, .035, .15, .21);
  } else box(M.mat, x, .187, z + .16, .64, .014, .28);

  local(x, 0, f.front, 0, () => {
    const side = w / 2 + .21;
    box(M.dark, side, 1.49, .07, .13, .19, .14);
    box(M.lamp, side, 1.49, .146, .08, .12, .015);
    box(M.dark, side, 1.6, .09, .17, .035, .19);
    box(M.door, -side, 1.48, .036, .25, .13, .072);
    atlas(M.labels, [f.kind % 2 * 128, Math.floor(f.kind / 2) * 32, 128, 32], -side, 1.48, .075, .23, .106);
    roundedBox(M.mail, -side - .015, 1.05, .07, .24, .27, .14, .012, soft);
    box(M.dark, -side - .015, 1.12, .144, .17, .018, .012);
    atlas(M.labels, [0, 64, 128, 32], -side - .015, 1.01, .143, .2, .06);
  });
}

function bench(M, x, z, w = .88, floor = 0, angle = 0) {
  local(x, floor, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.post, s * w * .35, .19, 0, .05, .38, .28);
      box(M.post, s * w * .35, .49, -.115, .035, .37, .035);
    }
    for (let i = 0; i < 3; i++) box(M.wood, 0, .385, -.1 + i * .095, w, .05, .078);
    for (const y of [.53, .64]) box(M.wood, 0, y, -.11, w, .075, .04);
  });
}

function plant(M, x, z, scale = 1, floor = 0, flowers = false) {
  cylinder(M.pot, x, floor + .105 * scale, z, .115 * scale, .21 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, floor + .211 * scale, z, .13 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, floor + .23 * scale, z, .105 * scale, .008, { seg: 8, res: 8 });
  box(M.post, x, floor + .33 * scale, z, .02, .2 * scale, .02);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leaf : M.lightLeaf, x + Math.cos(a) * .045 * scale,
      floor + (.35 + i * .05) * scale, z + Math.sin(a) * .045 * scale, .11 * scale, .13 * scale, .1 * scale);
    if (flowers) cylinder(M.flower, x + Math.cos(a) * .065 * scale,
      floor + (.46 + i * .035) * scale, z + Math.sin(a) * .05 * scale, .04 * scale, .028, { seg: 6, res: 8 });
  }
}

function crate(M, x, floor, z) {
  box(M.post, x, floor + .025, z, .4, .05, .3);
  for (const s of [-1, 1]) for (const y of [.085, .18]) {
    box(M.wood, x, floor + y, z + s * .138, .4, .07, .025);
    box(M.wood, x + s * .188, floor + y, z, .025, .07, .25);
  }
  for (const s of [-1, 1]) for (const t of [-1, 1]) box(M.post, x + s * .175, floor + .12, z + t * .125, .025, .24, .025);
  for (let i = -1; i <= 1; i++) foliage(M.lightLeaf, x + i * .105, floor + .23, z, .08, .065, .09);
}

function workbench(M, f) {
  // Inside the courtyard against the left wing, leaving a broad walk to the recessed front door.
  local(-1.15, 0, 1.24, 90, () => {
    for (const s of [-1, 1]) for (const t of [-1, 1]) box(M.post, s * .36, .265, .19 + t * .13, .04, .53, .04);
    box(M.wood, 0, .55, .19, .88, .055, .34);
    box(M.wood, 0, .17, .19, .8, .035, .28);
    cylinder(M.pot, -.23, .66, .18, .07, .16, { seg: 8, res: 8 });
    box(M.brass, -.23, .75, .18, .018, .12, .018);
    foliage(M.leaf, -.23, .83, .18, .09, .08, .07);
    box(M.book, .19, .6, .19, .22, .045, .17);
  });
  crate(M, -.8, 0, 1.95);
}

function flowerBox(M, x, z, angle) {
  local(x, 0, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.dark, s * .23, .49, .08, .035, .16, .16);
      box(M.dark, s * .23, .405, .18, .035, .035, .23);
    }
    roundedBox(M.pot, 0, .51, .25, .68, .17, .18, .012, soft);
    box(M.soil, 0, .598, .25, .61, .008, .13);
    for (let i = -2; i <= 2; i++) {
      foliage(i % 2 ? M.leaf : M.lightLeaf, i * .115, .66, .26, .075, .07, .07);
      cylinder(M.flower, i * .115, .72, .26, .035, .025, { seg: 6, res: 8 });
    }
  });
}

function trellis(M, x, z) {
  local(x, 0, z, 0, () => {
    // Short timber trellis fastened directly to the existing blank wall; planter stands on the ground.
    for (const s of [-1, 1]) box(M.wood, s * .25, .82, .026, .035, 1.03, .052);
    for (const y of [.49, .76, 1.03, 1.29]) box(M.wood, 0, y, .058, .65, .035, .025);
    roundedBox(M.pot, 0, .115, .12, .67, .23, .22, .016, soft);
    box(M.soil, 0, .233, .12, .6, .008, .16);
    for (let i = 0; i < 6; i++) {
      const x = Math.sin(i * 1.4) * .16;
      box(M.leaf, x, .3 + i * .145, .085, .019, .2, .019);
      foliage(i % 2 ? M.lightLeaf : M.leaf, x, .34 + i * .145, .095, .115, .11, .043);
    }
    for (let i = 0; i < 3; i++) cylinder(M.flower, -.13 + i * .13, .97 + i * .08, .13, .035, .02, { axis: 'z', seg: 6, res: 8 });
  });
}

function courtyardDetails(M, f) {
  if (f.kind === 0) {
    bench(M, -2.05, 1.31, .78, .18);
    plant(M, 2.52, 1.59, .9, .18, true);
    crate(M, 1.67, .18, 1.46);
    plant(M, -.85, 1.12, .65, .18);
  } else if (f.courtyard) {
    workbench(M, f);
    const benchX = f.kind === 2 ? .91 : 2.1;
    bench(M, benchX, 1.35, .83, 0, f.kind === 2 ? -90 : 0);
    plant(M, .69, .88, .85, 0, true);
    plant(M, f.kind === 2 ? .77 : 2.62, 2.04, .8);
    if (f.kind === 2) trellis(M, f.wingX, 2.2);
    for (const z of [1.03, 1.58, 2.13]) box(M.trim, 0, .018, z, .46, .036, .39);
    // Wall-mounted farm tools on the original blank wing end, all within the eaves.
    local(-f.wingX, 0, 2.2, 0, () => {
      box(M.post, 0, 1.37, .045, .88, .065, .09);
      for (const s of [-1, 1]) {
        box(M.wood, s * .21, .98, .104, .025, .75, .025);
        box(M.brass, s * .21, 1.35, .106, .035, .06, .025);
      }
      box(M.steel, -.21, .57, .108, .16, .18, .025);
      box(M.steel, .21, .58, .108, .23, .035, .025);
      for (let i = -2; i <= 2; i++) box(M.steel, .21 + i * .045, .535, .108, .018, .09, .025);
      box(M.wood, .02, 1.68, .035, .7, .26, .07);
      atlas(M.labels, [0, 96, 128, 80], .02, 1.68, .073, .65, .22);
    });
  } else {
    bench(M, 1.28, 1.94, .88, 0);
    plant(M, -1.93, 1.96, .8, 0, true);
    plant(M, .83, 1.99, .62);
    flowerBox(M, -f.bw * .28, f.front, 0);
  }
}

function services(M, f, row) {
  // AC and bins fit in the original narrow roof overhang, instead of widening the footprint.
  local(0, 0, f.back, 180, () => {
    roundedBox(M.ac, 0, 1.16, .09, .65, .38, .18, .014, soft);
    cylinder(M.steel, -.15, 1.16, .19, .135, .025, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.dark, -.15, 1.16, .208, .108, .012, { axis: 'z', seg: 12, res: 8 });
    for (let i = -2; i <= 2; i++) box(M.ac, -.15 + i * .037, 1.16, .219, .012, .21, .014);
    for (let i = 0; i < 4; i++) box(M.steel, .19, 1.06 + i * .06, .188, .2, .012, .012);
    for (const s of [-1, 1]) box(M.dark, s * .235, .943, .075, .045, .055, .15);
    for (const x of [.48, .81]) {
      roundedBox(x < .6 ? M.bin : M.door, x, .22, .11, .27, .44, .22, .018, soft);
      box(M.dark, x, .447, .11, .29, .025, .23);
      atlas(M.labels, [128, 64, 128, 32], x, .29, .223, .235, .07);
    }
    box(M.steel, -.47, .73, .057, .026, .83, .026);
    box(M.steel, -.285, 1.13, .057, .37, .026, .026);
  }, f.barn ? .86 : 1);
  for (const s of [-1, 1]) {
    const x = s * (f.bw / 2 - .1), z = f.back - .105;
    cylinder(M.gutter, x, 1.09, z, .027, 1.86, { seg: 6, res: 8 });
    box(M.gutter, x, 2.045, z - .035, .054, .11, .12);
    for (const y of [.43, 1.65]) box(M.steel, x, y, z + .04, .075, .04, .08);
    box(M.gutter, x, .15, z - .03, .054, .06, .1);
  }
  const vx = f.barn ? 1.18 : 1.88;
  const vz = f.barn ? f.cz - 1.05 : f.cz - .82;
  const roofY = f.barn ? row.h - vx / (row.w * .34) * .55 : f.ridge - .82 / (f.roofD / 2) * (f.ridge - f.eave);
  cylinder(M.steel, vx, roofY + .095, vz, .075, .27, { seg: 8, res: 8 });
  box(M.roof, vx, roofY + .24, vz, .23, .055, .23);
}

export async function makeFarm(row, kind) {
  const textures = await bundleTextures();
  const materials = [], M = {};
  const mat = (key, color, extra = {}) => { M[key] = materials.length; materials.push({ name: key, color, ...extra }); };
  // Flat original hue families; no procedural speckle on plaster, roofs, or glass.
  mat('wall', [.94, .86, .68, 1]);
  mat('trim', [.985, .935, .79, 1]);
  mat('stone', [.64, .565, .405, 1]);
  mat('roof', [.1221, .1779, .2016, 1]);
  mat('clayRoof', [.4851, .159, .0887, 1]);
  mat('glass', [.3467, .624, .5583, 1]);
  mat('door', [.11, .27, .215, 1]);
  mat('post', [.314, .1356, .063, 1]);
  mat('deck', [.6172, .402, .1651, 1]);
  mat('brass', [.6584, .4397, .147, 1]);
  mat('wood', [1, 1, 1, 1], { texture: 2 });
  mat('pot', rgba(P.clay));
  mat('leaf', [.18, .36, .12, 1]);
  mat('lightLeaf', [.36, .51, .18, 1]);
  mat('flower', rgba(P.peach));
  mat('soil', [.18, .105, .055, 1]);
  mat('curtain', rgba(P.ivory));
  mat('book', rgba(P.teal));
  mat('dark', [.085, .105, .095, 1]);
  mat('steel', [.32, .36, .33, 1]);
  mat('gutter', [.18, .25, .24, 1]);
  mat('ac', rgba(P.cream));
  mat('bin', [.24, .34, .35, 1]);
  mat('mail', [.18, .30, .38, 1]);
  mat('mat', rgba(WOODS.walnut.base));
  mat('lamp', [1, .83, .43, 1]);
  mat('sign', [1, 1, 1, 1], { texture: 0 });
  mat('labels', [1, 1, 1, 1], { texture: 1 });
  const f = form(row, kind);
  shell(M, f, row);
  windows(M, f);
  nameSign(M, f, row);
  door(M, f, row);
  courtyardDetails(M, f);
  services(M, f, row);
  return { materials, textures, bake: { strength: .15 } };
}

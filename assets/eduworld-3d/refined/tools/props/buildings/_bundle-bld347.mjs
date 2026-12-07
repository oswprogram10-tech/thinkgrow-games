import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld347-art.mjs';

const rgba = c => [...c.map(v => v / 255), 1];

// Derived from the original meshes, including their asymmetrical office wing.
// The entrance is a catalog coordinate, not the centre of the open garage.
export function form(row, B) {
  const bw = row.w - (B ? 1.7 : .3), bd = row.d - (B ? .43 : .482);
  const cx = B ? -.7 : 0, cz = B ? -.065 : -.046;
  const front = cz + bd / 2, back = cz - bd / 2;
  const officeX = row.entrance.x, officeFront = row.entrance.z - .15;
  const officeD = B ? (row.d - .43) * .75 : 0;
  return { bw, bd, cx, cz, front, back, left: cx - bw / 2, right: cx + bw / 2,
    eave: B ? 3.83 : 3.33, roofW: bw + .3, roofD: B ? bd + .3 : bd + .3,
    officeX, officeFront, officeD, officeZ: officeFront - officeD / 2,
    roofFront: front + .15, roofBack: back - .15 };
}

function face(material, vertices, normals) {
  const a = vertices[0], u = vertices[1].map((v, k) => v - a[k]), v = vertices[2].map((n, k) => n - a[k]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...cross), normal = cross.map(n => n / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: normals || vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(p);
  return p;
}

function merge(parts) {
  const group = new Set(parts), positions = [], normals = [], uvs = [], indices = [];
  for (const p of parts) {
    const offset = positions.length / 3;
    positions.push(...p.positions); normals.push(...p.normals); uvs.push(...p.uvs);
    indices.push(...p.indices.map(i => i + offset));
  }
  const all = allParts();
  for (let i = all.length - 1; i >= 0; i--) if (group.has(all[i])) all.splice(i, 1);
  all.push({ material: parts[0].material, positions, normals, uvs, indices,
    box: { min: [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k]))), max: [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k]))) } });
}

function atlas(mat, x, y, z, w, h, facing, [u, v, rw, rh], tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing);
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function roof(M, f, row, B) {
  const roofStart = allParts().length;
  const l = f.cx - f.roofW / 2, r = f.cx + f.roofW / 2;
  const b = f.roofBack, z = f.roofFront;
  if (B) {
    const skin = [], rise = row.h - f.eave, at = i => {
      const t = i * Math.PI / 16;
      return [f.cx + Math.cos(t) * f.roofW / 2, f.eave + Math.sin(t) * rise];
    };
    for (let i = 0; i < 16; i++) {
      const [x0, y0] = at(i), [x1, y1] = at(i + 1);
      const normal = i => {
        const t = i * Math.PI / 16, nx = Math.cos(t) / (f.roofW / 2), ny = Math.sin(t) / rise, len = Math.hypot(nx, ny);
        return [nx / len, ny / len, 0];
      };
      skin.push(face(M.roof, [[x1, y1, b], [x1, y1, z], [x0, y0, z], [x0, y0, b]], [...normal(i + 1), ...normal(i + 1), ...normal(i), ...normal(i)]));
      face(M.trim, [[f.cx, f.eave, z], [x0, y0, z], [x1, y1, z]]);
      face(M.trim, [[f.cx, f.eave, b], [x1, y1, b], [x0, y0, b]]);
    }
    merge(skin);
  } else {
    const ridge = row.h - .0683;
    face(M.roof, [[l, f.eave, z], [r, f.eave, z], [r, ridge, f.cz], [l, ridge, f.cz]]);
    face(M.roof, [[r, f.eave, b], [l, f.eave, b], [l, ridge, f.cz], [r, ridge, f.cz]]);
    for (const x of [l, r]) {
      const vertices = [[x, f.eave - .1, b], [x, f.eave - .1, z], [x, f.eave, z], [x, ridge, f.cz], [x, f.eave, b]];
      face(M.roof, x === l ? vertices : vertices.reverse());
    }
    // Original folded ridge cap, kept as a smooth, untextured slate strip.
    face(M.roof, [[l, ridge - .005, f.cz + .06], [r, ridge - .005, f.cz + .06], [r, row.h, f.cz], [l, row.h, f.cz]]);
    face(M.roof, [[r, ridge - .005, f.cz - .06], [l, ridge - .005, f.cz - .06], [l, row.h, f.cz], [r, row.h, f.cz]]);
    box(M.roof, f.cx, f.eave - .05, b, f.roofW, .12, .09);
    box(M.roof, f.cx, f.eave - .05, z, f.roofW, .12, .09);
    // These folded pieces are one roof, so they must not cast false baked
    // bounding-box shadows onto adjacent slopes or the ridge cap.
    merge(allParts().slice(roofStart));
  }
}

function structure(M, f, row, B) {
  box(M.floor, f.cx, .09, f.cz, f.bw, .18, f.bd);
  box(M.wall, f.cx, (.18 + f.eave) / 2, f.back + .06, f.bw, f.eave - .18, .15);
  for (const s of [-1, 1]) box(M.wall, f.cx + s * (f.bw / 2 - .08), (.18 + f.eave) / 2, f.cz, .16, f.eave - .18, f.bd);
  // Light interior render, with the same cut-away front and original wall edges.
  face(M.inner, [[f.left + .163, .18, f.back + .139], [f.right - .163, .18, f.back + .139], [f.right - .163, f.eave, f.back + .139], [f.left + .163, f.eave, f.back + .139]]);
  for (const s of [-1, 1]) {
    const x = f.cx + s * (f.bw / 2 - .164);
    const verts = [[x, .18, f.back + .14], [x, .18, f.front - .08], [x, f.eave, f.front - .08], [x, f.eave, f.back + .14]];
    face(M.inner, s < 0 ? verts.reverse() : verts);
    box(M.plinth, f.cx + s * (f.bw / 2 - .077), .32, f.cz, .17, .22, f.bd);
  }
  box(M.plinth, f.cx, .32, f.back + .056, f.bw, .22, .17);
  for (let i = 0; i <= 3; i++) {
    const x = f.left + f.bw * i / 3;
    box(M.trim, x, (.18 + f.eave) / 2, f.front - .07, .14, f.eave - .18, .14);
    box(M.plinth, x, .32, f.front - .064, .145, .28, .145);
  }
  box(M.wall, f.cx, f.eave - .105, f.front - .05, f.bw, .45, .15);
  for (let i = 0; i < 3; i++) {
    const x = f.left + f.bw * (i + .5) / 3;
    for (let j = 0; j < 3; j++) box(M.roof, x, f.eave - .155 - j * .12, f.front + .03, f.bw / 3 - .25, .07, .07);
    box(M.safety, x, .201, f.cz, .06, .018, f.bd - .35);
    // Beam-mounted linear lamps, clear of the vehicle opening.
    box(M.steel, x, f.eave - .18, f.cz - .35, .08, .1, f.bd - .9);
    box(M.light, x, f.eave - .245, f.cz + .35, .13, .035, 1.05);
  }
  roof(M, f, row, B);
}

function window(M, x, y, z, w, h, facing, slim = false) {
  const start = allParts().length;
  box(M.glass, 0, 0, .083, w - .13, h - .13, .036);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .0325), 0, .04, .065, h, .075);
    box(M.trim, 0, s * (h / 2 - .0325), .04, w - .13, .065, .075);
  }
  box(M.trim, 0, 0, .113, .035, h - .13, .024);
  box(M.trim, 0, -.0475, .113, w - .13, .035, .024);
  box(M.trim, 0, -h / 2 -.005, .0975, w + .09, .07, .19);
  // Original clean green glass with a recessed cream blind and a sill plant.
  box(M.inner, -w / 2 + .12, .02, .108, .065, h - .2, .012);
  box(M.wood, w * .2, -h / 2 + .14, .11, .11, .13, .016);
  box(M.leaf, w * .2, -h / 2 + .25, .113, .16, .12, .018);
  const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  for (const p of allParts().slice(start)) {
    if (slim) for (let i = 2; i < p.positions.length; i += 3) p.positions[i] *= .7;
    transform(p, { rotY, move: [x, y, z] });
  }
}

function door(M, x, wall, leaf, width, height, facing = '+z') {
  const start = allParts().length, depth = Math.abs(leaf - wall), y = .18 + height / 2;
  for (const s of [-1, 1]) box(M.trim, s * (width / 2 + .04), y, depth / 2, .08, height + .08, depth + .025);
  box(M.trim, 0, .18 + height + .04, depth / 2, width + .16, .08, depth + .025);
  box(M.door, 0, y, depth - .03, width, height, .06);
  for (const s of [-1, 0, 1]) box(M.brass, s * width * .3, y, depth + .012, .018, height - .2, .012);
  box(M.brass, width * .29, y, depth + .0335, .025, .22, .027);
  box(M.plinth, 0, .045, depth -.07, width + .3, .09, .16);
  box(M.trim, 0, .13, depth -.06, width + .22, .08, .15);
  atlas(M.art, 0, .18 + height - .21, depth + .022, width * .75, .105, '+z', [3, 165, 120, 25]);
  for (const p of allParts().slice(start)) transform(p, { rotY: facing === '-z' ? 180 : 0, move: [x, 0, wall] });
}

function lamp(M, x, y, z, facing = '+z') {
  const start = allParts().length;
  box(M.dark, 0, 0, .035, .13, .22, .07);
  box(M.light, 0, 0, .078, .09, .15, .016);
  box(M.dark, 0, .125, .055, .17, .03, .13);
  for (const p of allParts().slice(start)) transform(p, { rotY: facing === '-z' ? 180 : 0, move: [x, y, z] });
}

function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.clay, x, floor + .135 * scale, z, .14 * scale, .27 * scale, { seg: 8, res: 5 });
  cylinder(M.trim, x, floor + .255 * scale, z, .15 * scale, .04 * scale, { seg: 8, res: 5 });
  box(M.wood, x, floor + .4 * scale, z, .025, .29 * scale, .025);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4;
    const p = roundedBox(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .075 * scale, floor + (.39 + i % 2 * .12) * scale, z + Math.sin(a) * .065 * scale, .21 * scale, .16 * scale, .13 * scale, .045 * scale, { seg: 1, res: 5 });
    transform(p, { rotY: i * 57, about: [x, floor + .45 * scale, z] });
  }
}

function bench(M, x, z, width = 1.05, floor = .18) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, floor + .18, z, .055, .36, .32);
    box(M.dark, x + s * width * .36, floor + .53, z -.125, .04, .47, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, floor + .37, z -.105 + i * .105, width, .05, .085);
  for (let i = 0; i < 2; i++) box(M.wood, x, floor + .58 + i * .1, z -.14, width, .075, .035);
}

function entry(M, f, row, B, wash) {
  if (B) {
    box(M.floor, f.officeX, .1, f.officeZ, 1.55, .16, f.officeD + .15);
    box(M.wall, f.officeX, 1.28, f.officeZ, 1.4, 2.2, f.officeD);
    box(M.roof, f.officeX, 2.445, f.officeZ, 1.8, .13, f.officeD + .4);
    for (const s of [-1, 1]) {
      box(M.wall, f.officeX + s * .9, 2.52, f.officeZ, .1, .28, f.officeD + .4);
      box(M.wall, f.officeX, 2.52, f.officeZ + s * (f.officeD / 2 + .2), 1.8, .28, .1);
    }
    for (const s of [-1, 1]) for (const side of [-1, 1]) window(M, f.officeX + side * .7, 1.145, f.officeZ + s * f.officeD * .27, .73, .83, side > 0 ? '+x' : '-x');
    for (const s of [-1, 1]) window(M, f.officeX + s * .35, 1.22, f.officeZ - f.officeD / 2, .396, .78, '-z');
    door(M, row.entrance.x, f.officeFront, row.entrance.z, .42, 1.4);
    lamp(M, f.officeX -.46, 1.75, f.officeFront);
    box(M.accent, f.officeX, 1.96, f.officeFront + .105, .84, .07, .3);
    atlas(M.art, f.officeX, 2.2, f.officeFront + .008, .72, .15, '+z', [3, 165, 120, 25]);
    atlas(M.art, f.officeX + .47, 1.48, f.officeFront + .009, .23, .07, '+z', [wash ? 130 : 2, 130, 122, 29]);
    // The original two steps stay separate; the outer one reaches the ground.
    box(M.floor, f.officeX, .04, row.entrance.z + .03, .9, .08, .28);
    box(M.trim, f.officeX, .1, row.entrance.z + .15, .9, .08, .28);
    plant(M, f.officeX + .59, f.officeFront + .28, .8);
    plant(M, f.officeX -.57, f.officeFront + .29, .7);
  } else {
    box(M.wall, row.entrance.x, 1.53, f.front -.04, 1.06, 2.7, .18);
    door(M, row.entrance.x, f.front + .055, row.entrance.z, .65, 1.6);
    lamp(M, row.entrance.x + .42, 2.05, f.front + .055);
    box(M.accent, row.entrance.x, 2.36, f.front + .12, .98, .085, .28);
    atlas(M.art, row.entrance.x, 2.63, f.front + .055, .6, .14, '+z', [wash ? 130 : 2, 130, 122, 29]);
    plant(M, row.entrance.x + .78, f.front -.37, .85, .18);
  }
  // Keep the front sign in its original fascia position, with the bus landmark.
  const sy = B ? 3.855 : 3.355, sz = row.d / 2 -.052, sw = B ? 2.85 : 2.65;
  for (const s of [-1, 1]) box(M.dark, f.cx + s * sw * .35, sy -.12, (f.front + sz) / 2, .045, .28, sz - f.front + .08);
  box(M.accent, f.cx, sy, sz, sw, .75, .08);
  for (const s of [-1, 1]) {
    box(M.trim, f.cx + s * (sw / 2 -.018), sy, row.d / 2 -.026, .036, .75, .052);
    box(M.trim, f.cx, sy + s * .357, row.d / 2 -.026, sw -.072, .036, .052);
  }
  atlas(M.sign, f.cx, sy, row.d / 2 -.007, sw -.085, .64, '+z', [0, (wash ? 2 : 0) * 64 + (B ? 64 : 0), 512, 64], 512, 256);
}

function maintenance(M, f, B) {
  const rear = f.back + .5;
  // Back-wall workbench, drawers, tool board and small supported monitor.
  const x = f.cx + .2;
  box(M.accent, x, .64, rear, 2.05, .92, .53);
  box(M.wood, x, 1.13, rear, 2.18, .08, .63);
  for (let i = 0; i < 4; i++) {
    box(M.trim, x + .45, .33 + i * .21, rear + .273, .9, .023, .016);
    box(M.brass, x + .45, .42 + i * .21, rear + .291, .25, .022, .024);
  }
  box(M.dark, x, 1.75, f.back + .153, 2.15, .94, .04);
  for (let i = 0; i < 5; i++) {
    const xx = x -.83 + i * .32;
    box(M.steel, xx, 1.72, f.back + .187, .034, .37, .02);
    box(M.steel, xx, 1.93, f.back + .189, .11, .065, .025);
    box(M.clay, xx, 1.54, f.back + .195, .07, .13, .028);
  }
  box(M.dark, x -.67, 1.22, rear, .23, .1, .17);
  box(M.dark, x -.67, 1.4, rear, .38, .29, .04);
  box(M.glass, x -.67, 1.41, rear + .025, .31, .2, .016);
  // A pair of low vehicle lift rails with their original lanes left clear.
  const liftZ = f.front -1.7;
  for (const s of [-1, 1]) {
    const xx = f.cx + s * .68;
    box(M.dark, xx, .225, liftZ, .36, .09, 2.45);
    box(M.accent, xx, .31, liftZ, .3, .08, 2.22);
    box(M.safety, xx, .355, liftZ + 1.01, .3, .014, .12);
  }
  // Distinct variant equipment: mobile chest in A, column lift in B.
  const tx = f.right -1, tz = f.front -.95;
  for (const s of [-1, 1]) for (const t of [-1, 1]) cylinder(M.dark, tx + s * .27, .26, tz + t * .18, .08, .045, { axis: 'x', seg: 8, res: 5 });
  roundedBox(M.clay, tx, .63, tz, .72, .63, .48, .035, { seg: 1, res: 5 });
  box(M.dark, tx, .965, tz, .78, .04, .54);
  for (let i = 0; i < 3; i++) {
    box(M.trim, tx, .45 + i * .17, tz + .247, .6, .018, .016);
    box(M.brass, tx, .51 + i * .17, tz + .265, .26, .02, .02);
  }
  if (B) for (const s of [-1, 1]) {
    const xx = f.cx + s * .88;
    box(M.dark, xx, .21, liftZ -.35, .42, .06, .47);
    box(M.accent, xx, 1.3, liftZ -.35, .18, 2.2, .22);
    box(M.safety, xx, .8, liftZ -.223, .19, .3, .026);
    box(M.accent, xx - s * .28, .43, liftZ -.35, .56, .08, .13);
  }
  // Open tyre rack against the back wall, with rubber tyres and cream hubs.
  const rx = f.left + .75;
  for (const s of [-1, 1]) box(M.dark, rx + s * .43, .84, rear, .045, 1.32, .045);
  for (const yy of [.34, 1.02]) {
    box(M.steel, rx, yy, rear, .94, .05, .4);
    for (const s of [-1, 1]) {
      cylinder(M.dark, rx + s * .21, yy + .26, rear, .235, .15, { axis: 'z', seg: 10, res: 5 });
      cylinder(M.steel, rx + s * .21, yy + .26, rear + .081, .11, .018, { axis: 'z', seg: 8, res: 5 });
    }
  }
}

function washing(M, f, B) {
  // Brush gantry within the open wash hall, not across the front wall opening.
  const gx = f.cx + .13, gz = f.front -1.05, half = Math.min(1.02, f.bw / 7);
  for (const s of [-1, 1]) {
    const x = gx + s * half;
    box(M.dark, x, .22, gz, .35, .08, .85);
    box(M.accent, x, 1.4, gz, .16, 2.36, .22);
    cylinder(M.accent, x - s * .17, 1.37, gz, .19, 1.74, { seg: 10, res: 5 });
    for (let i = 0; i < 5; i++) cylinder(i % 2 ? M.glass : M.accent, x - s * .17, .62 + i * .35, gz, .205, .1, { seg: 10, res: 5 });
    box(M.safety, x, .65, gz + .125, .17, .27, .026);
  }
  box(M.accent, gx, 2.6, gz, half * 2 + .24, .18, .32);
  cylinder(M.glass, gx, 2.32, gz, .18, half * 2 -.2, { axis: 'x', seg: 10, res: 5 });
  for (let i = 0; i < 4; i++) box(M.steel, gx -.62 + i * .41, 2.49, gz + .18, .06, .07, .08);
  const z = f.back + .42;
  // Real water-treatment cabinet and detergent bottles on a supported shelf.
  box(M.accent, f.right -.71, .91, z, .89, 1.46, .48);
  box(M.trim, f.right -.71, 1.67, z, .96, .06, .54);
  atlas(M.art, f.right -.71, 1.15, z + .247, .65, .65, '+z', [130, 2, 124, 122]);
  box(M.wood, f.left + .82, 1.14, z, 1.04, .07, .47);
  for (const s of [-1, 1]) box(M.dark, f.left + .82 + s * .37, .65, z, .045, .94, .045);
  for (let i = 0; i < 3; i++) {
    const xx = f.left + .48 + i * .32;
    roundedBox(i % 2 ? M.clay : M.glass, xx, 1.38, z, .22, .41, .19, .03, { seg: 1, res: 5 });
    box(M.trim, xx, 1.61, z, .1, .05, .11);
    box(M.trim, xx, 1.4, z + .103, .13, .13, .016);
  }
  // Floor channels and short grille crossbars, all within the original slab.
  for (const s of [-1, 1]) {
    const xx = gx + s * .7;
    box(M.dark, xx, .19, f.cz + .15, .15, .016, f.bd -.75);
    for (let i = 0; i < 11; i++) box(M.steel, xx, .202, f.back + .53 + i * (f.bd -.95) / 10, .135, .008, .027);
  }
  const hx = f.right -.3, hz = f.front -1.12;
  box(M.dark, hx + .07, 1.34, hz, .2, .42, .13);
  cylinder(M.steel, hx -.02, 1.35, hz, .045, .2, { axis: 'x', seg: 8, res: 5 });
  cylinder(M.accent, hx -.08, 1.35, hz, .29, .075, { axis: 'x', seg: 12, res: 5 });
  cylinder(M.dark, hx -.125, 1.35, hz, .18, .024, { axis: 'x', seg: 12, res: 5 });
  cylinder(M.steel, hx -.15, 1.35, hz, .07, .03, { axis: 'x', seg: 8, res: 5 });
  box(M.dark, hx -.08, .91, hz -.18, .028, .65, .028);
  box(M.brass, hx -.08, .57, hz -.18, .05, .13, .04);
  if (B) {
    box(M.accent, f.cx -1.6, 1.13, f.back + .29, .43, 1.9, .28);
    box(M.glass, f.cx -1.6, 1.63, f.back + .441, .27, .35, .018);
    for (let i = 0; i < 3; i++) box(M.brass, f.cx -1.7 + i * .1, 1.28, f.back + .455, .035, .035, .026);
  }
}

function utilities(M, f, row, B, wash) {
  if (!B) for (const s of [-1, 1]) window(M, f.right, 2.05, f.cz + s * 1.22, 1.12, .7, '+x', true);
  // Back door is framed, with a real leaf, step and light.
  const dx = f.cx + f.bw * .22;
  door(M, dx, f.back -.015, f.back -.083, .68, 1.76, '-z');
  lamp(M, dx -.5, 1.97, f.back -.015, '-z');
  const ax = f.cx -f.bw * .19, ay = 1.75;
  for (const s of [-1, 1]) box(M.dark, ax + s * .3, ay -.29, f.back -.063, .045, .055, .12);
  roundedBox(M.trim, ax, ay, f.back -.07, .9, .5, .12, .025, { seg: 1, res: 5 });
  cylinder(M.dark, ax + .18, ay, f.back -.136, .18, .012, { axis: 'z', seg: 12, res: 5 });
  cylinder(M.steel, ax + .18, ay, f.back -.143, .06, .012, { axis: 'z', seg: 8, res: 5 });
  for (let i = 0; i < 5; i++) box(M.steel, ax -.22, ay -.14 + i * .07, f.back -.137, .19, .018, .012);
  box(M.trim, ax -.4, ay -.38, f.back -.036, .035, .32, .05);
  for (const s of [-1, 1]) {
    const x = f.cx + s * (f.bw / 2 -.15), top = f.eave -.1;
    cylinder(M.pipe, x, (top + .14) / 2, f.back -.073, .029, top -.14, { seg: 8, res: 5 });
    for (const y of [.5, 1.7, 2.9]) box(M.dark, x, y, f.back -.04, .075, .03, .08);
    cylinder(M.pipe, x, top, f.back -.095, .029, .07, { axis: 'z', seg: 8, res: 5 });
    box(M.roof, f.cx + s * (f.roofW / 2 -.03), f.eave -.045, f.cz, .06, .065, f.roofD);
  }
  // Flush louvred roof vents keep the original roof silhouette intact.
  const vx = f.cx + f.bw * .23, vz = f.cz -.8;
  const roofY = B ? f.eave + (row.h - f.eave) * Math.sqrt(1 - ((vx -f.cx) / (f.roofW / 2)) ** 2) : row.h -.0683 - .8 * Math.abs((vz -f.cz) / (f.roofD / 2));
  const ventStart = allParts().length;
  box(M.roof, vx, roofY + .015, vz, .64, .04, .35);
  for (let i = 0; i < 4; i++) box(M.steel, vx -.22 + i * .145, roofY + .043, vz, .045, .016, .26);
  const rotX = B ? 0 : -Math.atan2(.8, f.roofD / 2) * 180 / Math.PI;
  const ratio = (vx -f.cx) / (f.roofW / 2);
  const rotZ = B ? -Math.atan((row.h -f.eave) * ratio / (f.roofW / 2) / Math.sqrt(1 -ratio * ratio)) * 180 / Math.PI : 0;
  for (const p of allParts().slice(ventStart)) transform(p, { rotX, rotZ, about: [vx, roofY, vz] });
  // The two small original rear bins, now with lids and sorting labels.
  for (let i = 0; i < 2; i++) {
    const x = f.left + f.bw * .16 + i * .26, z = f.back + .12;
    box(i ? M.accent : M.plinth, x, .36, z, .2, .36, .22);
    box(M.dark, x, .55, z, .22, .035, .24);
    box(M.trim, x, .43, z + .12, .11, .06, .016);
  }
  const sx = f.right -.35, sz = f.front -.8, benchStart = allParts().length;
  bench(M, 0, 0, B ? 1.04 : 1.2, .18);
  for (const p of allParts().slice(benchStart)) transform(p, { rotY: -90, move: [sx, 0, sz] });
  const px = B ? f.cx + 1.88 : f.cx - .9;
  box(M.trim, px, 1.65, f.back + .16, .8, 1.04, .045);
  atlas(M.art, px, 1.65, f.back + .19, .72, .96, '+z', [wash ? 130 : 2, 2, 122, 122]);
  for (let i = 0; i < 3; i++) {
    const xx = f.left + f.bw * (i + .5) / 3;
    box(M.trim, xx + .32, f.eave -.62, f.front + .077, .26, .17, .025);
    // Three raised cream bay ticks retain readable bay identification at distance.
    for (let j = 0; j <= i; j++) box(M.accent, xx + .32 + (j -i / 2) * .045, f.eave -.62, f.front + .096, .022, .11, .014);
  }
  atlas(M.art, f.cx, 1.48, f.back -.028, .7, .14, '-z', [130, 165, 124, 25]);
  // A supported service board in the first bay, beside the clear vehicle lane.
  const bx = f.left + (B ? .77 : 1.72), bz = f.front -.45;
  for (const s of [-1, 1]) {
    box(M.dark, bx + s * .205, .55, bz, .035, .74, .035);
    box(M.dark, bx + s * .205, .205, bz, .1, .05, .3);
  }
  box(M.trim, bx, .87, bz, .49, .62, .06);
  atlas(M.art, bx, .87, bz + .037, .43, .55, '+z', [wash ? 130 : 2, 2, 122, 122]);
  // The extinguisher is strapped to an existing front column, not freestanding.
  const ex = f.left + f.bw / 3, ez = f.front + .075;
  box(M.dark, ex, .57, f.front + .035, .13, .08, .07);
  cylinder(M.clay, ex, .59, ez, .075, .36, { seg: 8, res: 5 });
  box(M.trim, ex, .6, ez + .074, .09, .12, .014);
  box(M.dark, ex, .8, ez, .1, .04, .08);
  box(M.dark, ex + .085, .66, ez, .025, .29, .025);
}

export default async function make(row) {
  const B = /-b-v1$/.test(row.short || '') || row.name.includes('B ·');
  const wash = row.short.includes('-06-'), f = form(row, B), materials = [], M = {}; // taxi garage (06) takes the second colour set
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) -1;
  add('wall', B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('inner', [.975, .927, .8, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('floor', [.5776, .521, .4125, 1]);
  add('plinth', [.57, .515, .405, 1]);
  add('glass', [.3467, .62396, .55834, 1]);
  add('door', B ? [.045, .17, .21, 1] : [.055, .225, .16, 1]);
  add('accent', B ? (wash ? [.08, .255, .41, 1] : [.075, .22, .31, 1]) : (wash ? [.065, .33, .285, 1] : [.1384, .2623, .227, 1]));
  add('dark', rgba(P.charcoal));
  add('steel', rgba(P.steel));
  add('brass', [.6584, .4397, .147, 1]);
  add('safety', rgba(P.butter));
  add('wood', rgba(WOODS.oak.base));
  add('clay', rgba(P.clay));
  add('leaf', [.16, .37, .17, 1]);
  add('leafLight', [.31, .5, .23, 1]);
  add('light', rgba(P.ivory));
  add('pipe', rgba(P.warmGrey));
  add('sign', [1, 1, 1, 1], { texture: 0 });
  add('art', [1, 1, 1, 1], { texture: 1 });
  structure(M, f, row, B);
  entry(M, f, row, B, wash);
  maintenance(M, f, B);
  utilities(M, f, row, B, wash);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld340-art.mjs';

const soft = { seg: 1, res: 10 };
const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

// Row-derived plan following bld202, remeasured against the enclosed L12 halls.
// A is an elliptical barrel; B is a shallow gable along x with a larger left lobby.
function form(row) {
  const B = row.short.includes('-b-'), volley = row.short.includes('-03-');
  const cx = B ? -.06 : -.0225, cz = B ? -.7525 : -.6375;
  const bw = row.w - (B ? .27 : .345), bd = row.d - (B ? 1.895 : 1.575);
  const front = cz + bd / 2, px = row.entrance.x, pw = bw * (B ? .6 : .45), pd = B ? 1.5 : .95;
  const pz = front + .3;
  return { B, volley, variant: (volley ? 2 : 0) + (B ? 1 : 0), cx, cz, bw, bd,
    front, back: cz - bd / 2, left: cx - bw / 2, right: cx + bw / 2,
    eave: B ? 3.98 : 3.53, ridge: B ? row.h - .0683 : row.h,
    rw: bw + (B ? .1 : .3), rd: bd + .3, edge: row.d / 2,
    px, pw, pd, pz, pf: pz + pd / 2, pl: px - pw / 2, pr: px + pw / 2,
    windows: [px - .3 * pw, px + .3 * pw], ww: .23 * pw + .13,
    sideZ: [-.3, 0, .3].map(t => cz + t * bd), sw: .17 * bd + .13 };
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / len)),
    uvs: vertices.flatMap(p => [p[0] + p[2], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: [x, y, z] });
}

function atlas(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function ellipsoid(material, x, y, z, rx, ry, rz, seg = 8) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const normal = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...normal);
      normals.push(...normal.map(v => v / len)); uvs.push(j / seg, ring / 4);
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
  const part = { material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } };
  allParts().push(part);
  return part;
}

function barrelRoof(M, f) {
  const strips = [], rx = f.rw / 2, ry = f.ridge - f.eave;
  const zb = f.cz - f.rd / 2, zf = f.cz + f.rd / 2;
  const arc = i => {
    const a = Math.PI * i / 16;
    return [f.cx - rx * Math.cos(a), f.eave + ry * Math.sin(a)];
  };
  for (let i = 0; i < 16; i++) {
    const [x0, y0] = arc(i), [x1, y1] = arc(i + 1);
    const p = face(M.slate, [[x0, y0, zf], [x1, y1, zf], [x1, y1, zb], [x0, y0, zb]]);
    p.normals = [i, i + 1, i + 1, i].flatMap(j => {
      const a = Math.PI * j / 16, n = [-Math.cos(a) / rx, Math.sin(a) / ry, 0], len = Math.hypot(...n);
      return n.map(v => v / len);
    });
    strips.push(p);
    for (const end of [-1, 1]) {
      const z = end < 0 ? zb : zf, vertices = [[f.cx, f.eave, z], [x1, y1, z], [x0, y0, z]];
      face(M.trim, end > 0 ? vertices : vertices.reverse());
    }
  }
  // One continuous curved shell avoids false AO between neighboring roof strips.
  const merged = { material: M.slate, positions: [], normals: [], uvs: [], indices: [],
    box: { min: [f.cx - rx, f.eave, zb], max: [f.cx + rx, f.ridge, zf] } };
  for (const p of strips) {
    const base = merged.positions.length / 3;
    merged.positions.push(...p.positions); merged.normals.push(...p.normals); merged.uvs.push(...p.uvs);
    merged.indices.push(...p.indices.map(i => i + base));
    allParts().splice(allParts().indexOf(p), 1);
  }
  allParts().push(merged);
}

function gableRoof(M, f, height) {
  const xl = f.cx - f.rw / 2, xr = f.cx + f.rw / 2;
  const zb = f.cz - f.rd / 2, zf = f.cz + f.rd / 2;
  const slopes = [
    face(M.slate, [[xl, f.eave, zf], [xr, f.eave, zf], [xr, f.ridge, f.cz], [xl, f.ridge, f.cz]]),
    face(M.slate, [[xr, f.eave, zb], [xl, f.eave, zb], [xl, f.ridge, f.cz], [xr, f.ridge, f.cz]]),
    face(M.slate, [[xl, f.eave, zb], [xl, f.eave, zf], [xl, f.ridge, f.cz]]),
    face(M.slate, [[xr, f.eave, zf], [xr, f.eave, zb], [xr, f.ridge, f.cz]]),
  ];
  // Treat the continuous gable shell as one AO part, just like A's barrel.
  // Bounding boxes of opposite slopes otherwise darken a clean slate surface.
  const merged = { material: M.slate, positions: [], normals: [], uvs: [], indices: [],
    box: { min: [xl, f.eave, zb], max: [xr, f.ridge, zf] } };
  for (const p of slopes) {
    const base = merged.positions.length / 3;
    merged.positions.push(...p.positions); merged.normals.push(...p.normals); merged.uvs.push(...p.uvs);
    merged.indices.push(...p.indices.map(i => i + base));
    allParts().splice(allParts().indexOf(p), 1);
  }
  allParts().push(merged);
  const edges = [-1, 1].map(s => box(M.slate, f.cx, f.eave - .05,
    f.cz + s * (f.rd / 2 + .0075), f.rw, .12, .075));
  edges.push(cylinder(M.slate, f.cx, height - .05, f.cz, .05, f.rw, { axis: 'x', seg: 8, res: 20 }));
  // All slope vertices touch an eave or ridge cap. Merge those connected edges
  // into the same AO part so their bounding boxes cannot shade every vertex.
  for (const p of edges) {
    const base = merged.positions.length / 3;
    merged.positions.push(...p.positions); merged.normals.push(...p.normals); merged.uvs.push(...p.uvs);
    merged.indices.push(...p.indices.map(i => i + base));
    allParts().splice(allParts().indexOf(p), 1);
    for (let k = 0; k < 3; k++) {
      merged.box.min[k] = Math.min(merged.box.min[k], p.box.min[k]);
      merged.box.max[k] = Math.max(merged.box.max[k], p.box.max[k]);
    }
  }
  // Original pale, low-wide rooftop equipment, seated farther down the back slope.
  const x = f.cx - .32 * f.bw, z = f.cz - .37 * f.bd;
  const y = f.eave + (f.ridge - f.eave) * (1 - (Math.abs(z - f.cz) - .2925) / (f.rd / 2));
  const roofY = zz => f.eave + (f.ridge - f.eave) * (1 - Math.abs(zz - f.cz) / (f.rd / 2));
  const xb = x - .49, xe = x + .49, zbUnit = z - .325, zfUnit = z + .325;
  // A wedge follows the pitch beneath the level equipment pad; no floating back edge.
  for (const xx of [xb, xe]) {
    const vertices = [[xx, roofY(zbUnit) - .006, zbUnit], [xx, roofY(zfUnit) - .006, zfUnit],
      [xx, y + .025, zfUnit], [xx, y + .025, zbUnit]];
    face(M.steel, xx === xe ? vertices.reverse() : vertices);
  }
  face(M.steel, [[xe, roofY(zbUnit) - .006, zbUnit], [xb, roofY(zbUnit) - .006, zbUnit],
    [xb, y + .025, zbUnit], [xe, y + .025, zbUnit]]);
  box(M.steel, x, y + .025, z, .98, .05, .65);
  box(M.trim, x, y + .11, z, .9, .12, .585); // low flat slab like the original, not a tall box
}

function shell(M, f, row) {
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, f.cx, (.18 + f.eave) / 2, f.cz, f.bw, f.eave - .18, f.bd);
  // A narrow render skirt, with all broad wall surfaces remaining a flat cream.
  box(M.trim, f.cx, .27, f.back - .009, f.bw, .16, .018);
  for (const s of [-1, 1]) box(M.trim, f.cx + s * (f.bw / 2 + .009), .27, f.cz, .018, .16, f.bd);
  if (f.B) gableRoof(M, f, row.h); else barrelRoof(M, f);

  box(M.stone, f.px, .10, f.pz, f.pw + .15, .16, f.pd + .15);
  box(M.trim, f.px, 1.23, f.pz, f.pw, 2.10, f.pd);
  box(M.slate, f.px, 2.345, f.pz, f.pw + .4, .13, f.pd + .4);
  for (const s of [-1, 1]) {
    box(M.wall, f.px + s * (f.pw / 2 + .2), 2.42, f.pz, .1, .28, f.pd + .4);
    box(M.wall, f.px, 2.42, f.pz + s * (f.pd / 2 + .2), f.pw + .4, .28, .1);
  }
  const cw = f.pw + .25;
  // Same solid, full-width 700 mm olive slab, attached directly to the lobby.
  box(M.canopy, f.px, 2.115, f.edge - .35, cw, .13, .70);
  for (const s of [-1, 1]) {
    const x = f.px + s * (cw / 2 - .20);
    box(M.metal, x, 2.03, f.pf + .22, .04, .04, .48);
    box(M.metal, x, 2.105, f.pf + .025, .04, .19, .05);
  }
}

function ball(M, x, y, z, r, volley, display = false) {
  ellipsoid(volley ? M.paper : M.ball, x, y, z, r, r, display ? .022 : r, 8);
  if (display) atlas(M.sports, [volley ? 128 : 0, 0, 128, 128], x, y, z + .024, r * 1.92, r * 1.92);
}

function windowContents(M, w, h, f, scene) {
  const z = .108;
  if (scene < 2) {
    box(M.wood, 0, -.33, z, w - .24, .045, .035);
    box(M.wood, 0, .16, z, w - .24, .035, .035);
    if (scene === 0) {
      for (const s of [-1, 1]) ball(M, s * (w - .38) * .28, -.17, z + .004, .13, f.volley, true);
      box(M.accent, -.14, .34, z, .13, .24, .018);
      box(M.paper, .14, .33, z + .004, .17, .20, .016);
      box(M.gold, -.14, .45, z + .006, .11, .035, .019);
    } else {
      for (let i = -1; i <= 1; i++) {
        box(M.accent, i * (w - .35) * .27, -.265, z, .12, .08, .025);
        cylinder(M.gold, i * (w - .35) * .27, -.15, z, .024, .15, { seg: 6, res: 10 });
        ellipsoid(M.gold, i * (w - .35) * .27, -.045, z + .007, .095, .08, .025, 6);
      }
      atlas(M.sports, [f.volley ? 128 : 0, 128, 128, 128], 0, .34, z + .018, .30, .30);
    }
  } else {
    // Side windows look onto the sports hall: a ball rack, folded bibs, and a plant.
    for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .11), .01, z, .045, h - .18, .012);
    box(M.wood, 0, -h / 2 + .13, z, w - .26, .035, .035);
    if (scene === 2) {
      ball(M, -.16, -h / 2 + .25, z + .008, .10, f.volley, true);
      ball(M, .14, -h / 2 + .25, z + .008, .10, f.volley, true);
    } else if (scene === 3) {
      for (let i = 0; i < 3; i++) box(i % 2 ? M.paper : M.accent, -.13, -h / 2 + .18 + i * .05, z + .004, .30, .045, .018);
      box(M.pot, .23, -h / 2 + .20, z, .10, .13, .018);
      ellipsoid(M.leaf, .23, -h / 2 + .34, z + .008, .095, .12, .012, 6);
    } else {
      atlas(M.sports, [f.volley ? 128 : 0, 128, 128, 128], 0, 0, z + .012, .42, .38);
    }
  }
}

function window(M, x, y, z, w, h, angle, f, scene) {
  local(x, y, z, angle, () => {
    // Original flat jade glass, 65 mm rails and 35 mm mullions; independent planes.
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .03, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .03, w - .13, .065, .075);
    }
    windowContents(M, w, h, f, scene);
    box(M.trim, 0, 0, .132, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .132, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .10, w + .09, .07, .19);
  });
}

function lamp(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    box(M.metal, 0, 0, .05, .13, .20, .10);
    box(M.lamp, 0, 0, .112, .085, .13, .024);
    box(M.metal, 0, .115, .075, .18, .03, .15);
  });
}

function entrance(M, f, row) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1 || Math.abs(z - f.pf - .20) > .0001) throw Error('Unexpected L12 entrance');
  const back = f.pf - .025, depth = z - back;
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .40, .94, back + depth / 2, .08, 1.52, depth);
    box(M.door, x + s * .40, .91, z - .041, .035, 1.40, .09);
  }
  box(M.trim, x, 1.66, back + depth / 2, .88, .08, depth);
  box(M.door, x, .88, z - .03, .72, 1.40, .06);
  for (const s of [-1, 0, 1]) box(M.post, x + s * .216, .88, z + .009, .018, 1.20, .012);
  box(M.gold, x + .23, .91, z + .04, .025, .22, .026);
  for (const yy of [.82, 1.0]) box(M.gold, x + .23, yy, z + .02, .025, .025, .04);
  box(M.stone, x, .04, z + .04, .94, .08, .34);
  box(M.trim, x, .115, z - .015, .85, .07, .25);
  box(M.dark, x, .157, z + .01, .62, .014, .16);
  const lx = x + .61;
  box(M.trim, lx, 1.58, (f.pf + z - .1) / 2, .20, .28, z - .1 - f.pf);
  lamp(M, lx, 1.58, z - .10);
  box(M.accent, x - .61, 1.56, z - .10, .29, .15, .20);
  atlas(M.labels, [f.B ? 128 : 0, f.volley ? 32 : 0, 128, 32], x - .61, 1.56, z + .004, .26, .115);
}

function signs(M, f) {
  // Keep the original upright plaque and the circular cream landmark above the lobby roof.
  const x = f.px, y = 2.695, z = f.pf + .08;
  roundedBox(M.door, x, y, z, 1.80, .75, .09, .018, soft);
  for (const s of [-1, 1]) box(M.metal, x + s * .62, 2.44, z - .055, .035, .30, .035);
  cylinder(M.trim, x, 2.69, f.pf + .1725, .2279, .035, { axis: 'z', seg: 16, res: 10 });
  atlas(M.sports, [f.volley ? 128 : 0, 0, 128, 128], x, 2.69, f.pf + .191, .385, .385);
  // The second comparison moves the Korean name into clear view on the existing
  // cream parapet, above the olive slab and below the original standing emblem.
  const width = f.B ? 3.6 : 3.2, sy = 2.39;
  roundedBox(M.accent, x, sy, f.pf + .272, width, .32, .044, .012, soft);
  atlas(M.sign, [0, f.variant * 64, 512, 64], x, sy, f.pf + .297, width - .06, .28, '+z', 512, 256);
  atlas(M.labels, [0, 64, 256, 32], f.px, 1.79, f.pf + .006, 1.32, .12);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .12 * scale, z, .13 * scale, .24 * scale, { seg: 8, res: 10 });
  cylinder(M.pot, x, .245 * scale, z, .145 * scale, .035 * scale, { seg: 8, res: 10 });
  cylinder(M.soil, x, .265 * scale, z, .12 * scale, .008, { seg: 8, res: 10 });
  box(M.post, x, .40 * scale, z, .025, .27 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    ellipsoid(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .06 * scale,
      (.45 + i * .055) * scale, z + Math.sin(a) * .04 * scale, .14 * scale, .15 * scale, .10 * scale, 6);
  }
}

function bench(M, x, z, width = 1.3) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .36, .20, z, .055, .40, .31);
    box(M.metal, x + s * width * .36, .55, z - .125, .04, .40, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .425, z - .10 + i * .10, width, .05, .08, { uv: .8 });
  for (let i = 0; i < 2; i++) box(M.wood, x, .59 + i * .11, z - .125, width, .08, .035, { uv: .8 });
}

function benchGear(M, x, z, f) {
  if (f.B) {
    roundedBox(M.accent, x + .42, .555, z, .34, .21, .20, .035, soft);
    box(M.gold, x + .42, .668, z, .25, .015, .018);
    for (const s of [-1, 1]) box(M.metal, x + .42 + s * .09, .708, z, .018, .08, .018);
    box(M.metal, x + .42, .748, z, .20, .018, .018);
  }
  const bx = x - (f.B ? .55 : .40);
  cylinder(M.accent, bx, .54, z, .042, .18, { seg: 8, res: 10 });
  cylinder(M.paper, bx, .6425, z, .043, .025, { seg: 8, res: 10 });
  box(M.paper, bx, .55, z + .043, .045, .065, .006);
}

function ballCart(M, x, z, f) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cylinder(M.dark, x + sx * .27, .07, z + sz * .14, .07, .04, { axis: 'x', seg: 8, res: 10 });
    box(M.metal, x + sx * .30, .34, z + sz * .16, .025, .37, .025);
  }
  box(M.wood, x, .155, z, .65, .04, .36);
  for (const zz of [-.16, .16]) {
    box(M.accent, x, .525, z + zz, .65, .035, .028);
    for (let i = -2; i <= 2; i++) box(M.metal, x + i * .12, .34, z + zz, .012, .34, .012);
    box(M.metal, x, .32, z + zz, .61, .018, .018);
  }
  for (const sx of [-1, 1]) box(M.accent, x + sx * .30, .525, z, .028, .035, .34);
  for (let i = -1; i <= 1; i++) ball(M, x + i * .21, .275, z, .10, f.volley);
  ball(M, x, .475, z, .10, f.volley);
}

function bikeRack(M, x, z, f) {
  box(M.steel, x, .035, z, 1.18, .07, .36);
  for (let i = -1; i <= 1; i++) {
    for (const s of [-1, 1]) cylinder(M.metal, x + i * .36, .24, z + s * .13, .022, .41, { seg: 6, res: 10 });
    cylinder(M.metal, x + i * .36, .445, z, .022, .26, { axis: 'z', seg: 6, res: 10 });
  }
  if (f.B) plant(M, x - .75, z, .8);
}

function street(M, f) {
  const bx = f.right - 1.34, bz = f.front + .43;
  bench(M, bx, bz, f.B ? 1.65 : 1.35);
  benchGear(M, bx, bz, f);
  plant(M, f.pl - .26, f.pf + .29, f.B ? 1.05 : .86);
  plant(M, f.pr + .25, f.pf + .26, .79);
  if (!f.B) bikeRack(M, f.left + 1.20, f.front + .46, f);
  else bikeRack(M, f.right - 1.38, f.front + 1.07, f);
  if (f.B) ballCart(M, f.pr + .68, f.front + .67, f);
  const px = f.B ? f.pr + .74 : f.pl - .85;
  roundedBox(M.accent, px, 1.68, f.front + .035, .77, .93, .07, .018, soft);
  atlas(M.labels, [f.volley ? 128 : 0, 96, 128, 96], px, 1.68, f.front + .073, .69, .85);
  lamp(M, px, 2.38, f.front);
}

function rearDoor(M, f) {
  local(f.cx - .23 * f.bw, 0, f.back, 180, () => {
    box(M.door, 0, 1.03, .07, .76, 1.70, .06);
    for (const s of [-1, 1]) box(M.trim, s * .42, 1.09, .04, .08, 1.82, .08);
    box(M.trim, 0, 1.96, .04, .92, .08, .08);
    box(M.gold, .25, 1.03, .12, .026, .22, .026);
    for (const yy of [.94, 1.12]) box(M.gold, .25, yy, .10, .026, .024, .04);
    for (let i = 0; i < 3; i++) box(M.steel, 0, 1.55 + i * .065, .11, .46, .022, .02);
    box(M.stone, 0, .04, .085, 1.0, .08, .13);
    box(M.trim, 0, .13, .06, .88, .10, .12);
    box(M.accent, 0, 2.17, .022, 1.0, .22, .044);
    atlas(M.labels, [0, 224, 256, 32], 0, 2.17, .047, .93, .16);
  });
  lamp(M, f.cx - .23 * f.bw + .65, 1.80, f.back, 180);
}

function utilities(M, f) {
  const x = f.cx + .11 * f.bw, y = 2.30, z = f.back;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .28, y - .27, z - .06, .035, .04, .12);
    box(M.metal, x + s * .28, y - .19, z - .02, .035, .20, .04);
  }
  roundedBox(M.trim, x, y, z - .05, .79, .47, .10, .025, soft);
  cylinder(M.dark, x - .15, y, z - .107, .155, .014, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.steel, x - .15, y, z - .12, .055, .012, { axis: 'z', seg: 8, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .15, y + i * .05, z - .129, .26, .012, .012);
  for (let i = 0; i < 4; i++) box(M.metal, x + .22, y - .11 + i * .075, z - .108, .17, .018, .014);
  box(M.trim, x + .45, y - .32, z - .023, .04, .58, .046);
  const top = f.eave - .08;
  box(M.pipe, f.cx, top, f.back - .055, f.bw, .07, .08);
  for (const s of [-1, 1]) {
    const px = f.cx + s * (f.bw / 2 - .12);
    cylinder(M.pipe, px, (top + .12) / 2, f.back - .065, .032, top - .12, { seg: 8, res: 10 });
    for (let yy = .4; yy < top; yy += 1.1) box(M.metal, px, yy, f.back - .03, .08, .035, .06);
    box(M.pipe, px, .115, f.back - .09, .064, .07, .10);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .43 - i * .40, bz = f.back - .065;
    roundedBox(i ? M.accent : M.pot, bx, .23, bz, .29, .46, .13, .018, soft);
    box(M.dark, bx, .48, bz, .32, .04, .15);
    atlas(M.labels, [i * 128, 192, 128, 32], bx, .30, bz - .072, .23, .08, '-z');
  }
  if (!f.B) {
    const vx = f.cx + .35 * f.bw, vz = f.cz - .27 * f.bd;
    const roofY = f.eave + (f.ridge - f.eave) * Math.sqrt(1 - ((vx - f.cx) / (f.rw / 2)) ** 2);
    box(M.steel, vx, roofY + .025, vz, .46, .20, .39);
    box(M.slate, vx, roofY + .145, vz, .52, .04, .44);
    for (let i = 0; i < 4; i++) box(M.metal, vx - .15 + i * .10, roofY + .05, vz - .205, .025, .08, .02);
  }
}

function exactBounds(row) {
  const parts = allParts().filter(p => !p.decal), target = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...parts.map(p => p.box.min[k])), max = Math.max(...parts.map(p => p.box.max[k]));
    if (Math.abs(max - min - target[k]) > 1e-6 || Math.abs(min - (k === 1 ? 0 : -target[k] / 2)) > 1e-6) {
      throw Error(`L12 exact bounds axis ${k}: ${min} .. ${max}, expected ${target[k]}`);
    }
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`L12 point budget: ${points}`);
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  const accents = [[.40, .14, .065, 1], [.065, .17, .27, 1], [.065, .26, .20, 1], [.28, .10, .17, 1]];
  add('wall', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]); add('stone', [.70, .64, .51, 1]);
  add('slate', [.12214, .17789, .20156, 1]); add('glass', [.34670, .62396, .55834, 1]);
  add('door', f.B ? (f.volley ? [.23, .07, .13, 1] : [.065, .17, .25, 1]) : [.13843, .26225, .22697, 1]);
  add('canopy', [.28315, .36625, .18116, 1]); add('accent', accents[f.variant]);
  add('post', [.61721, .40198, .16513, 1]); add('gold', [.65837, .43966, .14703, 1]);
  add('wood', [.85, .78, .66, 1], { texture: 3 });
  add('metal', rgba(P.charcoal, .42)); add('dark', rgba(P.charcoal, .25));
  add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('paper', rgba(P.cream)); add('lamp', rgba(P.butter)); add('ball', rgba(P.clay, .65));
  add('curtain', rgba(f.B ? P.sky : P.peach, .78)); add('pot', rgba(f.B ? P.teal : P.clay, .70));
  add('soil', rgba(WOODS.walnut.base, .22)); add('leaf', rgba(P.sage, .36)); add('leafLight', rgba(P.mint, .51));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('sports', [1, 1, 1, 1], { texture: 2 });

  shell(M, f, row);
  for (let i = 0; i < 2; i++) window(M, f.windows[i], 1.165, f.pf, f.ww, 1.23, 0, f, i);
  for (let i = 0; i < 3; i++) window(M, f.right, 2.39, f.sideZ[i], f.sw, .78, 90, f, i + 2);
  entrance(M, f, row);
  signs(M, f);
  street(M, f);
  rearDoor(M, f);
  utilities(M, f);
  exactBounds(row);
  // First comparison: the default .55 AO darkened the broad walls and gable slopes.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { scienceTextures } from './_bundle-bld226-art.mjs';

const rgb = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const unit = v => { const n = Math.hypot(...v); return v.map(x => x / n); };

// Measured from all four originals. The long planetarium canopy accounts for most of B's added depth.
function form(row, science) {
  const B = row.short.includes('-b-'), bw = row.w - .5, back = -row.d / 2 + .25;
  const front = B ? row.entrance.z - (science ? .23 * bw + .36 : 1.05) : row.d / 2 - .875;
  const bd = front - back, cz = (front + back) / 2;
  return { B, bw, bd, front, back, cz, top: B ? 3.68 : 3.38, round: B && science,
    room: [-.23 * bw, cz - .12 * bd, .42 * bw, .62 * bd],
    radius: .32 * bd, doorZ: Math.min(row.entrance.z, row.d / 2 - .032),
    signIndex: (science ? 0 : 2) + Number(B),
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

function rod(material, a, b, radius = .022, seg = 6) {
  const d = b.map((v, k) => v - a[k]), length = Math.hypot(...d), mid = a.map((v, k) => (v + b[k]) / 2);
  const p = cylinder(material, 0, 0, 0, radius, length, { seg, res: 20 });
  transform(p, { rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI, move: mid });
}

function ellipsoid(material, x, y, z, rx, ry, rz, seg = 6) {
  const positions = [], normals = [], uvs = [], indices = [], rings = 4;
  for (let r = 0; r <= rings; r++) {
    const a = -Math.PI / 2 + r / rings * Math.PI;
    for (let j = 0; j <= seg; j++) {
      const t = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(t), Math.sin(a), Math.cos(a) * Math.sin(t)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      normals.push(...unit([n[0] / rx, n[1] / ry, n[2] / rz])); uvs.push(j / seg, r / rings);
    }
  }
  for (let r = 0; r < rings; r++) for (let j = 0; j < seg; j++) {
    const k = r * (seg + 1) + j;
    indices.push(k, k + seg + 1, k + 1, k + 1, k + seg + 1, k + seg + 2);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function hipRoof(M, x, z, w, d, eave, peak) {
  const hw = w / 2, hd = d / 2;
  const fl = [x - hw, eave, z + hd], fr = [x + hw, eave, z + hd], bl = [x - hw, eave, z - hd], br = [x + hw, eave, z - hd];
  const rl = [x - hw / 2, peak, z], rr = [x + hw / 2, peak, z];
  face(M.roof, [fl, fr, rr, rl], 1.65); face(M.roof, [br, bl, rl, rr], 1.65);
  face(M.roof, [bl, fl, rl], 1.65); face(M.roof, [fr, br, rr], 1.65);
  for (const s of [-1, 1]) {
    box(M.roofEdge, x, eave, z + s * hd, w, .12, .1);
    box(M.roofEdge, x + s * hw, eave, z, .1, .12, d);
  }
  box(M.roofEdge, x, peak - .014, z, w / 2, .028, .065);
}

function dome(M, x, z, radius, bottom, height, dark = false, observatory = false) {
  const seg = 32, rings = 8, positions = [], normals = [], uvs = [], indices = [], slit = [];
  for (let r = 0; r <= rings; r++) {
    const a = r / rings * Math.PI / 2, rr = Math.cos(a) * radius;
    for (let j = 0; j <= seg; j++) {
      const t = j / seg * Math.PI * 2, dx = Math.cos(t), dz = Math.sin(t);
      positions.push(x + rr * dx, bottom + Math.sin(a) * height, z + rr * dz);
      normals.push(...unit([Math.cos(a) * dx / radius, Math.sin(a) / height, Math.cos(a) * dz / radius]));
      uvs.push(j / seg, r / rings);
    }
  }
  for (let r = 0; r < rings; r++) for (let j = 0; j < seg; j++) {
    const k = r * (seg + 1) + j;
    const into = observatory && r >= 2 && r < 7 && j === 7 ? slit : indices;
    into.push(k, k + seg + 1, k + 1, k + 1, k + seg + 1, k + seg + 2);
  }
  allParts().push({ material: dark ? M.roofEdge : M.dome, positions, normals, uvs, indices,
    box: { min: [x - radius, bottom, z - radius], max: [x + radius, bottom + height, z + radius] } });
  // The observation slit replaces shell triangles; a second surface never sits over the dome.
  if (slit.length) {
    const used = [...new Set(slit)], remap = new Map(used.map((i, n) => [i, n]));
    const ps = used.flatMap(i => positions.slice(i * 3, i * 3 + 3));
    allParts().push({ material: M.door, positions: ps, normals: used.flatMap(i => normals.slice(i * 3, i * 3 + 3)),
      uvs: used.flatMap(i => uvs.slice(i * 2, i * 2 + 2)), indices: slit.map(i => remap.get(i)),
      box: { min: [0, 1, 2].map(k => Math.min(...used.map(i => positions[i * 3 + k]))), max: [0, 1, 2].map(k => Math.max(...used.map(i => positions[i * 3 + k]))) } });
  }
}

function rooftop(M, f, row) {
  if (!f.B) return hipRoof(M, 0, f.cz, f.bw + .4, f.bd + .4, 3.38, 4.08);
  box(M.roofEdge, 0, 3.745, f.cz, f.bw + .4, .13, f.bd + .4);
  for (const s of [-1, 1]) {
    box(M.wall, s * (f.bw / 2 + .2), 3.82, f.cz, .1, .28, f.bd + .4);
    box(M.wall, 0, 3.82, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const [x, z, w, d] = f.room;
  // The original one-metre upper room stays a full box with its own hipped roof.
  box(M.plinth, x, 3.73, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.23, z, w, .84, d);
  hipRoof(M, x, z, w + .4, d + .4, 4.65, row.h);
  box(M.door, x - .42, 4.18, z + d / 2 + .018, .46, .56, .036);
  for (let i = 0; i < 5; i++) box(M.trim, x - .42, 4.01 + i * .08, z + d / 2 + .043, .36, .025, .016);
  box(M.trim, x - .42, 3.89, z + d / 2 + .05, .56, .06, .1);
}

function portico(M, f) {
  if (f.round) return;
  const z = f.front + .55, width = .78 * f.bw;
  for (const k of [-.3, -.1, .1, .3]) {
    const x = k * f.bw;
    box(M.trim, x, .075, z, .22, .15, .24);
    box(M.trim, x, 1.55, z, .15, 2.8, .16);
    box(M.trim, x, 2.905, z, .23, .09, .24);
  }
  box(M.wall, 0, 3.05, f.front + .346, width, .2, 1.042);
  box(M.trim, 0, 3.14, f.front + .35, width + .018, .02, 1.05);
  box(M.trim, 0, 2.96, f.front + .85, width, .02, .05);
  // A second small name strip is readable outside the columns; the original wall sign stays in place.
  box(M.signBack, 0, 3.05, f.front + .87, 1.8, .15, .006);
  atlas(M.signs, 0, 3.05, f.front + .874, 1.73, .13, '+z', [120, f.signIndex * 128 + 22, 365, 62], 512, 512);
  for (const x of [-f.bw * .2, f.bw * .2]) {
    box(M.dark, x, 2.933, f.front + .47, .27, .034, .15);
    box(M.lamp, x, 2.908, f.front + .47, .22, .016, .11);
  }
}

function entranceDrum(M, f) {
  if (!f.round) return;
  const radius = .23 * f.bw, z = f.front + .2;
  cylinder(M.trim, 0, 1.485, z, radius, 2.65, { seg: 32, res: 20 });
  cylinder(M.plinth, 0, .13, z, radius + .025, .26, { seg: 32, res: 20 });
  dome(M, 0, z, radius + .12, 2.81, .75, true);
  cylinder(M.roofEdge, 0, 2.83, z, radius + .12, .07, { seg: 32, res: 20, caps: false });
  // Subtle vertical joints refine the curved masonry without altering the drum radius.
  for (const a of [.35, .7, 1.05, 2.09, 2.44, 2.79]) {
    const x = (radius + .003) * Math.cos(a), zz = z + (radius + .003) * Math.sin(a);
    box(M.domeSeam, x, 1.48, zz, .018, 2.5, .018);
  }
}

function arrivalCanopy(M, f, row, science) {
  if (!f.B || science) return;
  const back = -1.83882, front = row.d / 2, eave = 3.15, ridge = 3.7;
  // The source's apparent slant consists of two 45-degree slopes and triangular gable ends.
  face(M.roof, [[-.55, eave, front], [0, ridge, front], [0, ridge, back], [-.55, eave, back]], 1.4);
  face(M.roof, [[0, ridge, front], [.55, eave, front], [.55, eave, back], [0, ridge, back]], 1.4);
  face(M.roofEdge, [[-.55, 3.05, front], [.55, 3.05, front], [.55, eave, front], [0, ridge, front], [-.55, eave, front]]);
  face(M.roofEdge, [[.55, 3.05, back], [-.55, 3.05, back], [-.55, eave, back], [0, ridge, back], [.55, eave, back]]);
  for (const s of [-1, 1]) {
    box(M.roofEdge, s * .55, 3.1, (front + back) / 2, .09, .12, front - back);
    box(M.trim, s * .47, .055, front - .24, .15, .11, .16);
    box(M.pipe, s * .47, 1.575, front - .24, .07, 2.93, .07);
    rod(M.pipe, [s * .47, 2.7, front - .24], [s * .47, 3.09, front - .61]);
  }
  cylinder(M.roofEdge, 0, 3.725, (front + back) / 2, .05, front - back, { axis: 'z', seg: 6, res: 20 });
  for (const z of [f.doorZ + .55, front - .68]) {
    box(M.dark, 0, 3.023, z, .26, .034, .15);
    box(M.lamp, 0, 3, z, .2, .012, .1);
  }
}

function pane(M, x, y, z, w, h, facing, display = false) {
  const start = allParts().length;
  // One clean, flat original green pane; the 6.5 cm rails and 3.5 cm mullions sit on separate planes.
  box(M.glass, 0, 0, .05, w - .13, h - .13, .024);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .0325), 0, .048, .065, h, .075);
    box(M.trim, 0, s * (h / 2 - .0325), .048, w - .13, .065, .075);
  }
  box(M.trim, 0, 0, .095, .035, h - .13, .024);
  box(M.trim, 0, -.0475, .095, w - .13, .035, .024);
  box(M.trim, 0, -h / 2 - .005, .1, w + .09, .07, .19);
  for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .12), .04, .073, .065, h - .19, .014);
  if (display) {
    box(M.wood, 0, -h / 2 + .2, .076, w - .2, .035, .06);
    cylinder(M.brass, -.18, -h / 2 + .34, .08, .105, .016, { axis: 'z', seg: 12, res: 20 });
    box(M.navy, .18, -h / 2 + .35, .077, .17, .26, .018);
    box(M.cream, .18, -h / 2 + .35, .091, .12, .17, .008);
  } else {
    box(M.pot, w * .23, -h / 2 + .14, .074, .13, .15, .028);
    ellipsoid(M.leaf, w * .23, -h / 2 + .28, .075, .11, .12, .018);
  }
  const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function lamp(M, x, y, z, front = true) {
  const s = front ? 1 : -1;
  box(M.dark, x, y, z + s * .045, .14, .23, .09);
  box(M.lamp, x, y, z + s * .096, .1, .15, .012);
  box(M.dark, x, y + .135, z + s * .06, .19, .04, .15);
}

function entry(M, f, row) {
  const x = row.entrance.x, z = f.doorZ, width = f.round ? .9 : .82, height = f.round ? 1.8 : 1.86, bottom = .14;
  const start = f.round ? f.front + .2 + .23 * f.bw - .15 : f.front;
  // Both A interaction points lie 17.5 cm beyond the maximum catalog depth. Their doors face those points
  // from just inside the exact envelope; B's door leaves occupy the supplied entrance coordinates.
  const depth = z - start;
  for (const s of [-1, 1]) {
    box(M.trim, x + s * (width / 2 + .045), bottom + height / 2, start + depth / 2, .09, height, depth);
    box(M.door, x + s * (width / 2 + .045), 1.03, start + depth * .5, .094, 1.23, depth * .74);
    box(M.trim, x + s * (width / 2 + .045), bottom + height / 2, z - .044, .09, height, .088);
  }
  box(M.trim, x, bottom + height - .045, start + depth / 2, width, .09, depth);
  box(M.door, x, bottom + (height - .12) / 2, z - .031, width, height - .12, .062);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * width * .24, 1.38, z + .004, width * .27, .44, .008);
    box(M.brass, x + s * width * .3, .98, z + .007, .018, height - .3, .012);
  }
  box(M.brass, x, .98, z + .01, .018, height - .3, .012);
  box(M.brass, x + width * .29, .99, z + .021, .028, .22, .016);
  box(M.brass, x - width * .24, .98, z + .017, .18, .018, .018);
  atlas(M.labels, x - .04, .68, z + .004, .46, .064, '+z', [0, 140, 256, 35]);
  const edge = Math.min(row.d / 2, z + .16), stepBack = z - .24;
  box(M.plinth, x, .04, (edge + stepBack) / 2, width + .24, .08, edge - stepBack);
  box(M.trim, x, .11, z - .11, width + .1, .06, .22);
  box(M.dark, x, .146, z - .09, width - .12, .012, .14);
  lamp(M, x + width / 2 + .12, 1.65, z - .11);
  box(M.signBack, x - width / 2 - .13, 1.62, z - .04, .25, .14, .08);
  atlas(M.labels, x - width / 2 - .13, 1.62, z + .004, .23, .125, '+z', [f.signIndex * 64, 56, 64, 40]);
}

function signs(M, f, science) {
  const z = f.round ? f.front + .2 + .23 * f.bw + .085 : f.front + .105;
  const y = f.round ? 2.325 : 2.575, w = f.round ? 1.5 : 1.85;
  roundedBox(M.signBack, 0, y, z, w, .75, .09, .02, { seg: 1, res: 20 });
  atlas(M.signs, 0, y, z + .05, w - .07, .66, '+z', [0, f.signIndex * 128, 512, 128], 512, 512);
  for (const s of [-1, 1]) {
    const mx = s * w * .36;
    const wallZ = f.round ? f.front + .2 + Math.sqrt((.23 * f.bw) ** 2 - mx ** 2) : f.front;
    const mountDepth = z - .045 - wallZ;
    box(M.brass, mx, y, wallZ + mountDepth / 2, .05, .13, mountDepth + .004);
    box(M.brass, s * w * .36, y + .43, z - .025, .04, .12, .09);
    box(M.dark, s * w * .36, y + .47, z + .035, .19, .04, .16);
    box(M.lamp, s * w * .36, y + .443, z + .055, .14, .014, .08);
  }
  if (!f.round) for (const s of [-1, 1]) {
    const x = s * f.bw * .21, yy = 1.83, zz = f.front + .04;
    box(M.brass, x, yy, zz, .85, .88, .06);
    atlas(M.art, x, yy, zz + .035, .78, .8, '+z', [science ? 3 : 131, 168, 122, 85]);
  }
  // A tall, wall-mounted exhibition banner makes the role legible from the side street.
  const x = f.bw / 2, zz = f.cz, yy = 2.03;
  box(M.dark, x + .023, yy, zz, .046, 1.79, .87);
  atlas(M.art, x + .05, yy, zz, .8, 1.7, '+x', [science ? 0 : f.B ? 176 : 88, 0, 80, 160]);
  for (const dy of [-.91, .91]) box(M.brass, x + .055, yy + dy, zz, .06, .035, .96);
  const ix = f.round ? -f.bw * .34 : f.bw * .35;
  box(M.signBack, ix, 1.16, f.front + .035, .8, .24, .07);
  atlas(M.labels, ix, 1.16, f.front + .076, .74, .2, '+z', [0, 0, 256, 52]);
}

function rearDoor(M, f) {
  const z = f.back, x = 0;
  for (const s of [-1, 1]) box(M.trim, x + s * .38, .99, z - .04, .065, 1.62, .08);
  box(M.trim, x, 1.775, z - .04, .83, .07, .08);
  box(M.door, x, .94, z - .092, .69, 1.52, .06);
  for (const xx of [-.22, 0, .22]) box(M.brass, x + xx, .94, z - .13, .018, 1.29, .014);
  box(M.brass, x - .23, .98, z - .155, .026, .2, .04);
  box(M.plinth, x, .04, z - .115, .93, .08, .23);
  box(M.trim, x, .13, z - .075, .79, .1, .15);
  box(M.dark, x, .184, z - .075, .61, .008, .1);
  box(M.signBack, x, 1.97, z - .026, .68, .18, .052);
  atlas(M.labels, x, 1.97, z - .057, .62, .14, '-z', [0, 99, 256, 37]);
  lamp(M, x - .57, 1.63, z, false);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .14 * scale, z, .15 * scale, .28 * scale, { seg: 8, res: 20 });
  cylinder(M.trim, x, .27 * scale, z, .16 * scale, .04 * scale, { seg: 8, res: 20 });
  box(M.wood, x, .39 * scale, z, .026, .28 * scale, .026);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    ellipsoid(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .09 * scale, (.43 + i % 2 * .1) * scale, z + Math.sin(a) * .07 * scale, .14 * scale, .12 * scale, .095 * scale);
  }
}

function bench(M, x, z, width = 1.1) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .36, .19, z, .065, .38, .31);
    box(M.dark, x + s * width * .36, .53, z - .13, .045, .45, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .11 + i * .105, width, .055, .085);
  for (let i = 0; i < 2; i++) box(M.wood, x, .6 + i * .1, z - .14, width, .075, .035);
}

function street(M, f, science) {
  const z = f.front + .43;
  bench(M, f.bw * .33, f.front + (f.round ? .43 : .23), 1.02);
  plant(M, -f.bw * .33, z, f.B ? 1.1 : .94);
  plant(M, f.bw * .43, z + .01, .71);
  if (f.round) {
    for (const s of [-1, 1]) {
      const radius = .23 * f.bw + .025, x = s * radius * .5, dz = f.front + .2 + radius * Math.cos(Math.PI / 6);
      const start = allParts().length;
      box(M.brass, 0, 1.85, 0, .49, .73, .055);
      atlas(M.art, 0, 1.85, .032, .43, .65, '+z', [s < 0 ? 0 : 176, 0, 80, 160]);
      for (const p of allParts().slice(start)) transform(p, { rotY: s * 30, move: [x, 0, dz] });
    }
  }
  // Compact freestanding information stand, with real feet; no paved pad is added.
  const x = -f.bw * .22, zz = z + .12;
  for (const s of [-1, 1]) box(M.dark, x + s * .19, .35, zz, .035, .7, .035);
  for (const s of [-1, 1]) box(M.dark, x + s * .19, .025, zz, .14, .05, .32);
  roundedBox(M.signBack, x, .73, zz, .52, .68, .055, .018, { seg: 1, res: 20 });
  atlas(M.art, x, .74, zz + .032, .46, .51, '+z', [science ? 0 : 88, 0, 80, 160]);
  box(M.brass, x, .45, zz + .035, .46, .035, .018);
}

function utilities(M, f) {
  const left = -f.bw / 2, acz = f.cz + .3, acy = 1.82;
  for (const s of [-1, 1]) box(M.dark, left - .105, acy - .25, acz + s * .26, .21, .04, .045);
  roundedBox(M.trim, left - .12, acy, acz, .2, .46, .72, .025, { seg: 1, res: 20 });
  cylinder(M.dark, left - .227, acy, acz - .11, .155, .012, { axis: 'x', seg: 12, res: 20 });
  cylinder(M.steel, left - .235, acy, acz - .11, .06, .012, { axis: 'x', seg: 8, res: 20 });
  for (let i = 0; i < 5; i++) box(M.steel, left - .229, acy - .14 + i * .07, acz + .23, .014, .025, .17);
  box(M.trim, left - .025, acy - .39, acz + .31, .05, .42, .035);
  for (const s of [-1, 1]) {
    const x = s * (f.bw / 2 - .12), z = f.back - .07, top = f.top - .015;
    cylinder(M.pipe, x, (top + .15) / 2, z, .035, top - .15, { seg: 8, res: 20 });
    for (let y = .43; y < top; y += 1.08) box(M.dark, x, y, f.back - .035, .09, .035, .07);
    cylinder(M.pipe, x, .15, z - .035, .035, .1, { axis: 'z', seg: 8, res: 20 });
  }
  for (let i = 0; i < 2; i++) {
    const x = f.bw * .16 + i * .37, z = f.back - .12;
    box(i ? M.leaf : M.navy, x, .23, z, .29, .46, .2);
    box(M.dark, x, .48, z, .32, .04, .22);
    atlas(M.labels, x, .3, z - .105, .2, .075, '-z', [i ? 130 : 2, 181, 124, 35]);
  }
  if (f.B) {
    const x = f.bw * .32, z = f.cz - .9;
    box(M.dark, x, 3.85, z, .58, .08, .57);
    cylinder(M.steel, x, 4.14, z, .25, .5, { seg: 12, res: 20 });
    for (const yy of [3.94, 4.32]) cylinder(M.pipe, x, yy, z, .263, .035, { seg: 12, res: 20 });
    cylinder(M.steel, x, 4.415, z, .27, .05, { seg: 12, res: 20 });
    box(M.pipe, x + .31, 4.01, z, .13, .04, .04);
    box(M.pipe, x + .36, 3.92, z, .04, .2, .04);
  } else {
    const x = f.bw * .35, z = f.cz - .9, w = .38, d = .34, top = 4.055;
    const roofY = (xx, zz) => 3.38 + .7 * Math.min(1, ((f.bw + .4) / 2 - Math.abs(xx)) / ((f.bw + .4) / 4), ((f.bd + .4) / 2 - Math.abs(zz - f.cz)) / ((f.bd + .4) / 2));
    const corners = [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]];
    for (let i = 0; i < 4; i++) {
      const [ax, az] = corners[i], [bx, bz] = corners[(i + 1) % 4];
      face(M.roofEdge, [[ax, roofY(ax, az) - .002, az], [ax, top, az], [bx, top, bz], [bx, roofY(bx, bz) - .002, bz]]);
    }
    box(M.steel, x, top + .02, z, .44, .04, .4);
    for (let i = 0; i < 3; i++) box(M.dark, x, top + .043, z - .11 + i * .11, .3, .006, .028);
  }
}

export async function makeScience(row, science) {
  const f = form(row, science), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', science ? (f.B ? [.88, .755, .49, 1] : [.895, .795, .565, 1]) : (f.B ? [.875, .77, .535, 1] : [.9, .815, .59, 1]));
  add('trim', [.9473, .8714, .7084, 1]); add('cream', rgb(P.cream));
  add('dome', [.98, .925, .75, 1]); add('domeSeam', [.81, .73, .55, 1]);
  add('plinth', [.66, .555, .38, 1]); add('brick', [.9, .8, .6, 1], { texture: 5 });
  add('door', science ? (f.B ? [.105, .19, .29, 1] : [.1384, .2623, .227, 1]) : (f.B ? [.245, .15, .285, 1] : [.15, .19, .32, 1]));
  add('glass', [.3467, .624, .5583, 1]);
  add('roof', [.1221, .1779, .2016, 1], { texture: 3 }); add('roofEdge', [.1221, .1779, .2016, 1]);
  add('signBack', science ? (f.B ? [.105, .19, .29, 1] : [.1384, .2623, .227, 1]) : (f.B ? [.245, .15, .285, 1] : [.15, .19, .32, 1]));
  add('brass', rgb(P.brass, .77)); add('steel', rgb(P.steel, .5));
  add('pipe', rgb(P.teal, .52)); add('dark', rgb(P.charcoal, .4));
  add('wood', [1, 1, 1, 1], { texture: 4 }); add('pot', rgb(P.clay, .8));
  add('leaf', rgb(P.sage, .42)); add('leafLight', rgb(P.mint, .58));
  add('curtain', rgb(science ? P.peach : P.lilac, .9)); add('navy', rgb(P.navy, .65)); add('lamp', rgb(P.butter));
  add('signs', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 }); add('art', [1, 1, 1, 1], { texture: 2 });

  box(M.plinth, 0, .09, f.cz, f.bw + .15, .18, f.bd + .15);
  box(M.wall, 0, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd);
  box(M.brick, 0, .29, f.cz, f.bw + .012, .22, f.bd + .012, { uv: 1.6 });
  rooftop(M, f, row);
  dome(M, 0, f.cz, f.radius, 3.6, 1.45, false, science);
  portico(M, f); entranceDrum(M, f); arrivalCanopy(M, f, row, science);
  for (const s of [-1, 1]) pane(M, s * .34 * f.bw, 1.34, f.back - .0025, .93, 1.28, '-z', s > 0);
  for (const s of [-1, 1]) pane(M, s * f.bw / 2, 1.62, f.cz + f.bd * .27, .88, 1.18, s > 0 ? '+x' : '-x', true);
  signs(M, f, science); entry(M, f, row); rearDoor(M, f); street(M, f, science); utilities(M, f);
  return { materials, textures: await scienceTextures(), bake: { strength: .15 } };
}

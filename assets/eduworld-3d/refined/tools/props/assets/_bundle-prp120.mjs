import { roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { paintTexture, metalTexture, woodTexture, fabricTexture, labelTexture, drawing } from '../../style.mjs';

// Colours sampled separately from each source GLB. For the reviewed matte bronze
// head, compensate for its original 0.48 metalness: copying its base colour into
// a diffuse material made the same olive much too pale in the game lighting.
const C = {
  bucketWood: [201, 152, 99],
  bucketBand: [156, 171, 183],
  toolWood: [201, 152, 99],
  toolDarkWood: [172, 131, 95],
  toolHead: [132, 133, 88],
  potClay: [172, 131, 95],
  potBand: [158, 121, 88],
  bottleGreen: [115, 166, 126],
  ivory: [255, 248, 223],
  kraft: [232, 213, 160],
  labelBlue: [84, 159, 208],
  tapeOrange: [235, 165, 104],
  clothPink: [230, 162, 179],
  tieRed: [231, 109, 96],
};

const solid = c => c.map(v => v / 255).concat(1);
const linearSolid = c => c.map(v => {
  const s = v / 255;
  return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
}).concat(1);
const shade = (c, k) => c.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]);
    max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
}

function mesh(material, positions, normals, uvs, indices, { decal: isDecal = false } = {}) {
  const part = { material, positions, normals, uvs, indices, ...(isDecal ? { decal: true } : {}) };
  part.box = bounds(positions);
  allParts().push(part);
  return part;
}

// A low sided elliptical cylinder/frustum.  It lets the round props retain the
// original circular silhouette while allowing their catalog width and depth to
// differ by a few millimetres.
function profile(material, cx, cz, rings, { seg = 18, caps = [true, true] } = {}) {
  const P = [], N = [], U = [], I = [];
  const push = (p, n, u, v) => { P.push(...p); N.push(...n); U.push(u, v); return P.length / 3 - 1; };
  const side = [];
  for (const [y, rx, rz] of rings) {
    const row = [];
    for (let s = 0; s <= seg; s++) {
      const a = s / seg * Math.PI * 2, c = Math.cos(a), z = Math.sin(a);
      const nn = Math.hypot(c / Math.max(rx, 1e-5), z / Math.max(rz, 1e-5)) || 1;
      row.push(push([cx + rx * c, y, cz + rz * z], [c / Math.max(rx, 1e-5) / nn, 0, z / Math.max(rz, 1e-5) / nn], s / seg, y));
    }
    side.push(row);
  }
  for (let j = 0; j < side.length - 1; j++) for (let s = 0; s < seg; s++) {
    const q = [side[j][s], side[j][s + 1], side[j + 1][s + 1], side[j + 1][s]];
    I.push(q[0], q[2], q[1], q[0], q[3], q[2]);
  }
  for (const [which, enabled] of caps.entries()) if (enabled) {
    const [y, rx, rz] = rings[which ? rings.length - 1 : 0];
    const n = which ? [0, 1, 0] : [0, -1, 0];
    const center = push([cx, y, cz], n, 0.5, 0.5);
    const row = [];
    for (let s = 0; s <= seg; s++) {
      const a = s / seg * Math.PI * 2;
      row.push(push([cx + rx * Math.cos(a), y, cz + rz * Math.sin(a)], n, .5 + Math.cos(a) * .5, .5 + Math.sin(a) * .5));
    }
    for (let s = 0; s < seg; s++) {
      if (which) I.push(center, row[s + 1], row[s]);
      else I.push(center, row[s], row[s + 1]);
    }
  }
  return mesh(material, P, N, U, I);
}

function disc(material, cx, y, cz, rx, rz, { seg = 18, facing = 'up' } = {}) {
  const P = [cx, y, cz], N = [0, facing === 'up' ? 1 : -1, 0], U = [.5, .5], I = [];
  for (let s = 0; s <= seg; s++) {
    const a = s / seg * Math.PI * 2;
    P.push(cx + rx * Math.cos(a), y, cz + rz * Math.sin(a));
    N.push(...N.slice(0, 3)); U.push(.5 + Math.cos(a) * .5, .5 + Math.sin(a) * .5);
  }
  for (let s = 0; s < seg; s++) I.push(0, facing === 'up' ? s + 2 : s + 1, facing === 'up' ? s + 1 : s + 2);
  return mesh(material, P, N, U, I);
}

function ring(material, cx, cz, y0, y1, outerX, outerZ, innerX, innerZ, { seg = 20 } = {}) {
  const P = [], N = [], U = [], I = [];
  const rows = [];
  const addRow = (rx, rz, y, nfn) => {
    const row = [];
    for (let s = 0; s <= seg; s++) {
      const a = s / seg * Math.PI * 2, c = Math.cos(a), z = Math.sin(a);
      row.push(P.length / 3);
      P.push(cx + rx * c, y, cz + rz * z);
      N.push(...nfn(c, z)); U.push(s / seg, y);
    }
    return row;
  };
  const ob = addRow(outerX, outerZ, y0, (c, z) => [c, 0, z]);
  const ot = addRow(outerX, outerZ, y1, (c, z) => [c, 0, z]);
  const ib = addRow(innerX, innerZ, y0, (c, z) => [-c, 0, -z]);
  const it = addRow(innerX, innerZ, y1, (c, z) => [-c, 0, -z]);
  for (let s = 0; s < seg; s++) {
    const n = s + 1;
    I.push(ob[s], ot[s], ot[n], ob[s], ot[n], ob[n]);
    I.push(ib[s], ib[n], it[n], ib[s], it[n], it[s]);
    I.push(ot[s], it[s], it[n], ot[s], it[n], ot[n]);
    I.push(ob[s], ob[n], ib[n], ob[s], ib[n], ib[s]);
  }
  return mesh(material, P, N, U, I);
}

function ellipsoid(material, cx, cy, cz, rx, ry, rz, { around = 16, rows = 8 } = {}) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rows; j++) {
    const v = j / rows, p = -Math.PI / 2 + v * Math.PI, cp = Math.cos(p), sp = Math.sin(p);
    for (let i = 0; i <= around; i++) {
      const u = i / around, a = u * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      P.push(cx + rx * cp * ca, cy + ry * sp, cz + rz * cp * sa);
      const n = [cp * ca / rx, sp / ry, cp * sa / rz], length = Math.hypot(...n);
      N.push(...n.map(x => x / length)); U.push(u, v);
    }
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < around; i++) {
    const a = j * (around + 1) + i, b = a + 1, c = a + around + 2, d = a + around + 1;
    I.push(a, c, b, a, d, c);
  }
  return mesh(material, P, N, U, I);
}

function smoothNormals(part) {
  const P = part.positions, N = P.map(() => 0);
  for (let i = 0; i < part.indices.length; i += 3) {
    const [a, b, c] = part.indices.slice(i, i + 3).map(x => x * 3);
    const u = [0, 1, 2].map(k => P[b + k] - P[a + k]);
    const v = [0, 1, 2].map(k => P[c + k] - P[a + k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const vertex of [a, b, c]) for (let k = 0; k < 3; k++) N[vertex + k] += n[k];
  }
  for (let i = 0; i < N.length; i += 3) {
    const length = Math.hypot(...N.slice(i, i + 3)) || 1;
    for (let k = 0; k < 3; k++) N[i + k] /= length;
  }
  part.normals = N;
  return part;
}

// A thin ribbon follows the round cloth surface from one side up to the knot
// and back down. There are no upright handles or rectangular bag panels.
function drapedRibbon(material, axis, path, width) {
  const P = [], N = [], U = [], I = [];
  path.forEach(([across, y], j) => {
    for (const side of [-1, 1]) {
      P.push(...(axis === 'x' ? [across, y, side * width / 2] : [side * width / 2, y, across]));
      N.push(0, 1, 0); U.push((side + 1) / 2, j / (path.length - 1));
    }
    if (j) {
      const a = (j - 1) * 2, b = j * 2;
      I.push(...(axis === 'x' ? [a, a + 1, b + 1, a, b + 1, b] : [a, b + 1, a + 1, a, b, b + 1]));
    }
  });
  return smoothNormals(mesh(material, P, N, U, I));
}

function fitParts(parts, { w, d, h }) {
  const boxes = parts.map(p => bounds(p.positions));
  const min = [0, 1, 2].map(k => Math.min(...boxes.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...boxes.map(b => b.max[k])));
  const target = [w, h, d], scale = target.map((v, k) => v / (max[k] - min[k]));
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        part.positions[i + k] = (part.positions[i + k] - min[k]) * scale[k] - (k === 1 ? 0 : target[k] / 2);
        part.normals[i + k] /= scale[k];
      }
      const length = Math.hypot(...part.normals.slice(i, i + 3)) || 1;
      for (let k = 0; k < 3; k++) part.normals[i + k] /= length;
    }
    part.box = bounds(part.positions);
  }
}

function bevelledBlade(material) {
  // The source is an asymmetric trapezoid, with a sloping cutting edge and a
  // narrower lower-right corner. Keep its front and its original left socket.
  const outer = [[-.135, .400], [.105, .350], [.155, .570], [-.135, .600]];
  const inner = [[-.129, .405], [.100, .358], [.147, .565], [-.129, .593]];
  const P = [], N = [], U = [], I = [];
  const face = points => {
    const base = P.length / 3;
    const u = points[1].map((v, k) => v - points[0][k]);
    const v = points[2].map((v, k) => v - points[0][k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const length = Math.hypot(...n);
    for (const p of points) { P.push(...p); N.push(...n.map(x => x / length)); U.push((p[0] + .155) / .31, p[1] / .3); }
    for (let i = 1; i < points.length - 1; i++) I.push(base, base + i, base + i + 1);
  };
  for (const sign of [-1, 1]) {
    const front = inner.map(([x, y]) => [x, y, sign * .032]);
    face(sign > 0 ? front : front.slice().reverse());
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const q = [[...outer[i], sign * .027], [...outer[j], sign * .027], [...inner[j], sign * .032], [...inner[i], sign * .032]];
      face(sign > 0 ? q : q.slice().reverse());
    }
  }
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    face([[...outer[i], -.027], [...outer[j], -.027], [...outer[j], .027], [...outer[i], .027]]);
  }
  return mesh(material, P, N, U, I);
}

function ellipticalBead(material, y, rx, rz, radius, { seg = 28, tube = 6 } = {}) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= tube; j++) for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2, b = j / tube * Math.PI * 2;
    P.push((rx + radius * Math.cos(b)) * Math.cos(a), y + radius * Math.sin(b), (rz + radius * Math.cos(b)) * Math.sin(a));
    const n = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)];
    N.push(...n); U.push(i / seg, j / tube);
  }
  for (let j = 0; j < tube; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 2, d = a + seg + 1;
    I.push(a, c, b, a, d, c);
  }
  return mesh(material, P, N, U, I);
}

function rod(material, a, b, radius = .01, seg = 8) {
  const d = b.map((v, k) => v - a[k]), len = Math.hypot(...d), mid = a.map((v, k) => (v + b[k]) / 2);
  const part = cylinder(material, 0, 0, 0, radius, len, { axis: 'y', seg, res: 1 });
  const n = d.map(v => v / len), helper = Math.abs(n[1]) < .95 ? [0, 1, 0] : [1, 0, 0];
  const u0 = [helper[1] * n[2] - helper[2] * n[1], helper[2] * n[0] - helper[0] * n[2], helper[0] * n[1] - helper[1] * n[0]];
  const ul = Math.hypot(...u0) || 1, u = u0.map(v => v / ul);
  const v = [u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]];
  for (let i = 0; i < part.positions.length; i += 3) {
    const q = part.positions.slice(i, i + 3), no = part.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) {
      part.positions[i + k] = mid[k] + q[0] * u[k] + q[1] * n[k] + q[2] * v[k];
      part.normals[i + k] = no[0] * u[k] + no[1] * n[k] + no[2] * v[k];
    }
  }
  part.box = bounds(part.positions);
  return part;
}

const finish = (c, seed) => paintTexture(c, { size: 128, seed, chips: .999, under: c });
const metalFinish = (c, seed) => metalTexture(c, { size: 128, seed });

async function bucket() {
  const W = .4151, D = .41, H = .485;
  const WOOD = 0, BAND = 1, SEAM = 2;
  profile(WOOD, 0, 0, [[0, .15, .147], [.018, .162, .158], [.286, .181, .178], [.315, .184, .181]], { seg: 24, caps: [true, false] });
  ring(BAND, 0, 0, .038, .063, W / 2, D / 2, .186, .183, { seg: 24 });
  ring(BAND, 0, 0, .276, .301, W / 2, D / 2, .185, .182, { seg: 24 });
  ring(WOOD, 0, 0, .303, .327, .188, .185, .157, .154, { seg: 24 });
  disc(WOOD, 0, .311, 0, .156, .153, { seg: 24 });
  // The bent wooden bail is behind the open mouth, with metal hinge collars.
  rod(WOOD, [-.155, .292, -.028], [-.155, .473, -.028], .012, 8);
  rod(WOOD, [.155, .292, -.028], [.155, .473, -.028], .012, 8);
  rod(WOOD, [-.155, .473, -.028], [.155, .473, -.028], .012, 8);
  for (const x of [-.165, .165]) cylinder(BAND, x, .304, -.006, .021, .022, { axis: 'x', seg: 10, bevel: .002, res: 1 });
  // A few shallow stave seams and paired fasteners give the plain wooden body scale.
  for (const x of [-.105, 0, .105]) rod(SEAM, [x, .075, .179], [x, .277, .179], .0023, 5);
  for (const x of [-.155, .155]) for (const y of [.05, .288]) cylinder(BAND, x, y, .184, .006, .004, { axis: 'z', seg: 8, res: 1 });
  const textures = [await finish(C.bucketWood, 121), await metalFinish(C.bucketBand, 122)];
  return {
    materials: [
      { name: 'Original warm bucket wood', texture: 0 },
      { name: 'Original blue grey iron hoops', texture: 1 },
      { name: 'Subtle wood stave seams', color: solid(shade(C.bucketWood, .66)) },
    ],
    textures,
    bake: { far: .16, strength: .34, rays: 32 },
  };
}

async function tool() {
  const WOOD = 0, DARK = 1, HEAD = 2, EDGE = 3, PATINA = 4;
  // The source handle sits left of the broad olive tool head.
  profile(WOOD, -.115, 0, [[0, .020, .020], [.006, .026, .026], [.608, .026, .026], [.620, .019, .019]], { seg: 16, caps: [true, true] });
  for (const y of [.071, .193, .333]) cylinder(DARK, -.115, y, 0, .0265, .004, { seg: 12, bevel: .001, res: 1 });
  roundedBox(DARK, -.111, .490, 0, .088, .157, .018, .006, { seg: 1, res: 1, uv: .2 });
  bevelledBlade(HEAD);
  // A shallow bright bevel follows the source's angled lower cutting edge.
  const edge = [[-.128, .405, .03205], [.099, .358, .03205], [.100, .364, .03205], [-.128, .411, .03205]];
  mesh(EDGE, edge.flat(), edge.flatMap(() => [0, 0, 1]), [0, 0, 1, 0, 1, 1, 0, 1], [0, 1, 2, 0, 2, 3], { decal: true });
  for (const y of [.441, .548]) for (const sign of [-1, 1]) {
    cylinder(PATINA, -.108, y, sign * .032, .006, .006, { axis: 'z', seg: 10, bevel: .001, res: 1 });
    roundedBox(EDGE, -.108, y, sign * .03475, .006, .0012, .0003, .0001, { seg: 1, res: 1 });
  }
  // Subtle hand-hammered depressions, kept in olive bronze rather than silver.
  for (const [x, y] of [[-.062, .540], [.027, .535], [.075, .487], [-.045, .454]]) {
    decal(PATINA, x, y, .03205, .006, .004, '+z');
  }
  const textures = [await woodTexture({ base: C.toolWood, grain: .045 }, { size: 128, seed: 131 }), await finish(C.toolHead, 132)];
  return {
    materials: [
      { name: 'Original warm wood handle', texture: 0 },
      { name: 'Original dark handle collar', color: linearSolid(C.toolDarkWood) },
      { name: 'Original olive bronze head', texture: 1 },
      { name: 'Soft worn olive cutting bevel', color: linearSolid(shade(C.toolHead, 1.10)) },
      { name: 'Restrained olive patina and socket rivets', color: linearSolid(shade(C.toolHead, .88)) },
    ],
    textures,
    bake: { far: .14, strength: .32, rays: 32 },
  };
}

async function pot() {
  const CLAY = 0, BAND = 1, STAMP = 2;
  profile(CLAY, 0, 0, [[0, .181, .178], [.007, .191, .188], [.030, .1995, .1965], [.315, .1995, .1965], [.340, .198, .195]], { seg: 32, caps: [true, false] });
  for (const y of [.080, .150, .220]) ellipticalBead(BAND, y, .20395, .2008, .006, { seg: 32, tube: 8 });
  ring(CLAY, 0, 0, .334, .350, .1995, .1965, .182, .179, { seg: 32 });
  ellipticalBead(CLAY, .345, .1905, .1875, .005, { seg: 32, tube: 8 });
  // A real recessed inner wall and floor keep the source's open pottery mouth.
  const inside = profile(CLAY, 0, 0, [[.335, .182, .179], [.028, .174, .171]], { seg: 32, caps: [false, false] });
  smoothNormals(inside);
  disc(CLAY, 0, .028, 0, .174, .171, { seg: 32 });
  for (const y of [.040, .116, .185, .263, .302]) ellipticalBead(CLAY, y, .199, .196, .0012, { seg: 24, tube: 6 });
  // Small raised firing marks sit on the original warm-brown horizontal bands.
  for (const y of [.080, .150, .220]) for (const x of [-.075, .075]) {
    ellipsoid(BAND, x, y, .187, .004, .0035, .002, { around: 8, rows: 4 });
  }
  const stamp = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="84"><rect width="120" height="84" fill="${hex(C.potClay)}"/><rect x="8" y="8" width="104" height="68" rx="6" fill="none" stroke="${hex(C.potBand)}" stroke-width="4"/><text x="60" y="58" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="43" fill="${hex(C.potBand)}">도예</text></svg>`, 120, 84);
  decal(STAMP, 0, .284, .197, .044, .031, '+z');
  const textures = [await paintTexture(C.potClay, { size: 128, seed: 141, chips: .985, under: shade(C.potClay, .92) }), await finish(C.potBand, 142), stamp];
  return {
    materials: [
      { name: 'Original dark terracotta body', texture: 0 },
      { name: 'Warm brown earthenware bands', texture: 1 },
      { name: 'Small Korean potter stamp', texture: 2 },
    ],
    textures,
    bake: { far: .15, strength: .35, rays: 32 },
  };
}

async function bottle() {
  const GREEN = 0, IVORY = 1, PRINT = 2, DARK = 3;
  profile(GREEN, 0, 0, [[0, .048, .055], [.012, .061, .065], [.032, .075, .078], [.258, .075, .078], [.276, .068, .072], [.289, .046, .047], [.292, .043, .044]], { seg: 20, caps: [true, true] });
  profile(IVORY, 0, 0, [[.290, .040, .043], [.297, .043, .046], [.319, .037, .040], [.320, .035, .038]], { seg: 18, caps: [true, true] });
  ring(IVORY, 0, 0, .296, .302, .044, .047, .040, .043, { seg: 18 });
  ring(GREEN, 0, 0, .006, .017, .075, .078, .066, .069, { seg: 20 });
  const label = await labelTexture([
    { text: '맑은 하루', size: 29, color: hex(C.bottleGreen) },
    { text: '약초 음료', size: 23, color: hex(shade(C.bottleGreen, .80)) },
  ], { width: 320, height: 140, paper: hex(C.ivory), border: hex(C.bottleGreen), radius: 10, out: [160, 72] });
  decal(PRINT, 0, .145, .0778, .088, .084, '+z');
  roundedBox(DARK, 0, .244, .0770, .052, .003, .002, .0008, { seg: 1, res: 1, uv: .2 });
  const textures = [await finish(C.bottleGreen, 151), await finish(C.ivory, 152), label];
  return {
    materials: [
      { name: 'Original green bottle body', texture: 0 },
      { name: 'Original ivory cap and label', texture: 1 },
      { name: 'Korean bottle label', texture: 2 },
      { name: 'Green embossed batch mark', color: solid(shade(C.bottleGreen, .72)) },
    ],
    textures,
    bake: { far: .10, strength: .30, rays: 32 },
  };
}

async function boxProp() {
  const KRAFT = 0, IVORY = 1, TAPE = 2, PRINT = 3;
  roundedBox(KRAFT, 0, .150, -.01625, .280, .300, .220, .012, { seg: 2, res: .08, uv: .42 });
  roundedBox(TAPE, 0, .3035, -.01625, .036, .007, .220, .0025, { seg: 1, res: 1, uv: .3 });
  // A raised paper label provides the source model's full front depth; its blue
  // star is printed on the outward face below.
  roundedBox(IVORY, 0, .150, .110, .160, .130, .0325, .008, { seg: 2, res: .04, uv: .25 });
  const print = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="220"><rect width="320" height="220" rx="16" fill="${hex(C.ivory)}"/><rect x="8" y="8" width="304" height="204" rx="12" fill="none" stroke="${hex(C.tapeOrange)}" stroke-width="7"/><path d="M160 30l20 55 59 3-46 37 15 57-48-32-48 32 15-57-46-37 59-3z" fill="${hex(C.labelBlue)}"/><text x="160" y="203" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="${hex(C.labelBlue)}">우리 가게</text></svg>`, 160, 112);
  decal(PRINT, 0, .150, .126249, .145, .112, '+z');
  // A pair of short tape edge folds is visible on the top surface.
  roundedBox(TAPE, 0, .3070 - .001, -.01625, .040, .002, .018, .001, { seg: 1, res: 1, uv: .2 });
  const textures = [await finish(C.kraft, 161), await finish(C.ivory, 162), await finish(C.tapeOrange, 163), print];
  return {
    materials: [
      { name: 'Original kraft paper box', texture: 0 },
      { name: 'Original ivory paper label', texture: 1 },
      { name: 'Original orange packing tape', texture: 2 },
      { name: 'Original blue star shop print', texture: 3 },
    ],
    textures,
    bake: { far: .10, strength: .32, rays: 32 },
  };
}

async function cloth(row) {
  const PINK = 0, RED = 1, IVORY = 2, SEAM = 3;
  const firstPart = allParts().length;
  const shell = profile(PINK, 0, 0, [
    [0, .112, .084], [.012, .150, .113], [.042, .179, .136],
    [.085, .197, .157], [.128, .191, .151], [.172, .170, .132],
    [.211, .137, .105], [.244, .085, .064], [.267, .032, .025],
  ], { seg: 40, caps: [true, true] });
  for (let i = 0; i < shell.positions.length; i += 3) {
    const [x, y, z] = shell.positions.slice(i, i + 3), a = Math.atan2(z / .157, x / .197);
    const fold = 1 - (.025 + .050 * (y / .267) ** 2) * Math.sin(a * 6) ** 2;
    shell.positions[i] *= fold; shell.positions[i + 2] *= fold;
    shell.uvs[i / 3 * 2 + 1] /= .18;
  }
  smoothNormals(shell); shell.box = bounds(shell.positions);
  const ribbonPath = [
    [-1, .080], [-.990, .123], [-.910, .167], [-.745, .207],
    [-.505, .244], [-.245, .268], [0, .276], [.245, .268],
    [.505, .244], [.745, .207], [.910, .167], [.990, .123], [1, .080],
  ];
  for (const [axis, radius] of [['x', .20185], ['z', .16295]]) {
    const path = ribbonPath.map(([r, y]) => [r * radius, y]);
    drapedRibbon(IVORY, axis, path, .013);
    // Fine dashed stitches sit within the existing ivory ribbon edges.
    const P = [], N = [], U = [], I = [];
    for (let j = 1; j < path.length; j++) for (const side of [-1, 1]) {
      const a = path[j - 1], b = path[j];
      const ends = [.32, .57].map(t => a.map((v, k) => v + (b[k] - v) * t));
      const base = P.length / 3;
      for (const [along, y] of ends) for (const edge of [-1, 1]) {
        const across = side * .0044 + edge * .00045;
        P.push(...(axis === 'x' ? [along, y + .0005, across] : [across, y + .0005, along]));
        N.push(0, 1, 0); U.push(0, 0);
      }
      I.push(...(axis === 'x' ? [base, base + 1, base + 3, base, base + 3, base + 2] : [base, base + 3, base + 1, base, base + 2, base + 3]));
    }
    smoothNormals(mesh(SEAM, P, N, U, I, { decal: true }));
  }
  // The source's red bow sits on top of the gathered pink cloth.
  ellipsoid(RED, -.059, .300, 0, .0616, .025, .0271, { around: 16, rows: 8 });
  ellipsoid(RED, .059, .300, 0, .0616, .025, .0271, { around: 16, rows: 8 });
  ellipsoid(RED, 0, .294, 0, .026, .023, .030, { around: 14, rows: 6 });
  for (const x of [-.021, .021]) {
    const tail = ellipsoid(RED, x, .271, .032, .016, .009, .040, { around: 12, rows: 4 });
    transform(tail, { rotY: x < 0 ? -18 : 18, about: [x, .271, .032] });
  }
  // A tiny gift tag hangs from the top knot against the folded cloth.
  rod(IVORY, [.018, .280, .028], [.039, .249, .087], .0011, 6);
  const tag = roundedBox(IVORY, .041, .233, .096, .032, .034, .002, .0008, { seg: 1, res: 1, uv: .05 });
  transform(tag, { rotX: -28, rotZ: -8, about: [.041, .233, .096] });
  const tagPrint = decal(4, .041, .233, .0971, .026, .026, '+z');
  transform(tagPrint, { rotX: -28, rotZ: -8, about: [.041, .233, .096] });
  fitParts(allParts().slice(firstPart), row);
  const giftLabel = await labelTexture([{ text: '정성', size: 48, color: hex(shade(C.tieRed, .80)) }], { width: 120, height: 100, paper: hex(C.ivory), border: hex(C.clothPink), radius: 7, out: [96, 80] });
  const textures = [await fabricTexture(C.clothPink, { size: 128, seed: 171 }), await fabricTexture(C.tieRed, { size: 128, seed: 172 }), await finish(C.ivory, 152), giftLabel];
  return {
    materials: [
      { name: 'Original pink cloth bundle', texture: 0 },
      { name: 'Original red tie', texture: 1 },
      { name: 'Original ivory ribbon wrap', texture: 2 },
      { name: 'Fine pink ribbon stitches', color: linearSolid(shade(C.clothPink, .84)) },
      { name: 'Korean gift tag', texture: 3 },
    ],
    textures,
    bake: { far: .12, strength: .34, rays: 32 },
  };
}

export default async function make(row) {
  if (row.short === 'theme-culturalreplica-003') return bucket();
  if (row.short === 'theme-culturalreplica-002') return tool();
  if (row.short === 'theme-culturalreplica-001') return pot();
  if (row.short === 'theme-merchandise-002') return bottle();
  if (row.short === 'theme-merchandise-001') return boxProp();
  if (row.short === 'theme-merchandise-003') return cloth(row);
  throw new Error('Unexpected prp120 asset: ' + row.short);
}

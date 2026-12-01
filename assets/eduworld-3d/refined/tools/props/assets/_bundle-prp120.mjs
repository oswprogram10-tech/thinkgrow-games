import { roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { paintTexture, metalTexture, labelTexture, drawing } from '../../style.mjs';

// Source GLB vertex colours converted from glTF's linear vertex values to the
// nearest sRGB byte used by the procedural textures. Existing faces keep these
// hues; the extra materials below are only used for small seams and hardware.
const C = {
  bucketWood: [201, 152, 99],
  bucketBand: [156, 171, 183],
  toolWood: [201, 152, 99],
  toolDarkWood: [172, 131, 95],
  toolHead: [168, 170, 116],
  potClay: [172, 131, 95],
  potBand: [232, 213, 160],
  bottleGreen: [115, 166, 126],
  ivory: [255, 248, 223],
  kraft: [232, 213, 160],
  labelBlue: [84, 159, 208],
  tapeOrange: [235, 165, 104],
  clothPink: [230, 162, 179],
  tieRed: [231, 109, 96],
};

const solid = c => c.map(v => v / 255).concat(1);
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
      const n = [cp * ca, sp, cp * sa]; N.push(...n); U.push(u, v);
    }
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < around; i++) {
    const a = j * (around + 1) + i, b = a + 1, c = a + around + 2, d = a + around + 1;
    I.push(a, b, c, a, c, d);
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
  const WOOD = 0, DARK = 1, HEAD = 2, EDGE = 3;
  // The source handle sits left of the broad olive tool head.
  profile(WOOD, -.111, 0, [[0, .040, .024], [.018, .044, .026], [.595, .044, .026], [.600, .038, .024]], { seg: 14, caps: [true, true] });
  cylinder(DARK, -.111, .610, 0, .017, .020, { seg: 10, bevel: .002, res: 1 });
  cylinder(DARK, -.111, .108, 0, .026, .009, { seg: 10, bevel: .002, res: 1 });
  cylinder(DARK, -.111, .233, 0, .026, .009, { seg: 10, bevel: .002, res: 1 });
  cylinder(DARK, -.111, .352, 0, .032, .035, { seg: 12, bevel: .003, res: 1 });
  roundedBox(HEAD, .010, .475, 0, .290, .250, .070, .012, { seg: 2, res: .08, uv: .35 });
  roundedBox(EDGE, .010, .357, .031, .238, .012, .006, .003, { seg: 1, res: 1, uv: .2 });
  roundedBox(EDGE, -.112, .491, .031, .010, .118, .006, .002, { seg: 1, res: 1, uv: .2 });
  for (const x of [-.062, .073]) cylinder(HEAD, x, .496, .031, .008, .006, { axis: 'z', seg: 10, bevel: .001, res: 1 });
  const textures = [await finish(C.toolWood, 131), await finish(C.toolHead, 132)];
  return {
    materials: [
      { name: 'Original warm wood handle', texture: 0 },
      { name: 'Original dark handle collar', color: solid(C.toolDarkWood) },
      { name: 'Original olive bronze head', texture: 1 },
      { name: 'Soft worn head edge', color: solid(shade(C.toolHead, .70)) },
    ],
    textures,
    bake: { far: .14, strength: .32, rays: 32 },
  };
}

async function pot() {
  const CLAY = 0, BAND = 1;
  profile(CLAY, 0, 0, [[0, .151, .150], [.018, .159, .157], [.280, .178, .176], [.350, .182, .180]], { seg: 24, caps: [true, false] });
  ring(BAND, 0, 0, .068, .089, .20995, .2068, .180, .177, { seg: 24 });
  ring(BAND, 0, 0, .158, .179, .20995, .2068, .178, .175, { seg: 24 });
  ring(BAND, 0, 0, .248, .269, .20995, .2068, .181, .178, { seg: 24 });
  ring(CLAY, 0, 0, .326, .350, .188, .186, .151, .149, { seg: 24 });
  disc(CLAY, 0, .322, 0, .150, .148, { seg: 24 });
  // Small raised firing marks sit on the existing gold bands.
  for (const y of [.0785, .1685, .2585]) for (const x of [-.075, .075]) {
    ellipsoid(BAND, x, y, .203, .006, .006, .0035, { around: 8, rows: 4 });
  }
  const textures = [await finish(C.potClay, 141), await metalFinish(C.potBand, 142)];
  return {
    materials: [
      { name: 'Original dark terracotta body', texture: 0 },
      { name: 'Original warm gold bands', texture: 1 },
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

async function cloth() {
  const PINK = 0, RED = 1, IVORY = 2, SEAM = 3;
  roundedBox(PINK, 0, .130, 0, .3614, .260, .27136, .065, { seg: 3, res: .045, uv: .28 });
  roundedBox(PINK, 0, .257, 0, .215, .026, .135, .025, { seg: 2, res: .03, uv: .24 });
  // Ivory ribbon wraps around the front/back and peeks over both side folds.
  for (const sx of [-1, 1]) roundedBox(IVORY, sx * .19127, .202, 0, .02116, .146, .050, .004, { seg: 1, res: 1, uv: .18 });
  for (const sz of [-1, 1]) roundedBox(IVORY, 0, .202, sz * .149315, .024, .146, .02727, .004, { seg: 1, res: 1, uv: .18 });
  const frontA = roundedBox(IVORY, -.032, .202, .138, .022, .132, .006, .003, { seg: 1, res: 1, uv: .15 });
  transform(frontA, { rotZ: -13, about: [-.032, .202, .138] });
  const frontB = roundedBox(IVORY, .032, .202, .138, .022, .132, .006, .003, { seg: 1, res: 1, uv: .15 });
  transform(frontB, { rotZ: 13, about: [.032, .202, .138] });
  // Gathered red tie: two soft loops, a centre knot, and a low collar.
  ring(RED, 0, 0, .258, .276, .102, .060, .082, .041, { seg: 16 });
  ellipsoid(RED, -.065, .300, 0, .0566, .025, .0271, { around: 14, rows: 6 });
  ellipsoid(RED, .065, .300, 0, .0566, .025, .0271, { around: 14, rows: 6 });
  ellipsoid(RED, 0, .304, 0, .030, .021, .0271, { around: 14, rows: 6 });
  for (const x of [-.052, .052]) roundedBox(SEAM, x, .275, .028, .006, .020, .004, .001, { seg: 1, res: 1, uv: .1 });
  const textures = [await finish(C.clothPink, 171), await finish(C.tieRed, 172), await finish(C.ivory, 173)];
  return {
    materials: [
      { name: 'Original pink cloth bundle', texture: 0 },
      { name: 'Original red tie', texture: 1 },
      { name: 'Original ivory ribbon wrap', texture: 2 },
      { name: 'Fine pink ribbon seam', color: solid(shade(C.clothPink, .72)) },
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
  if (row.short === 'theme-merchandise-003') return cloth();
  throw new Error('Unexpected prp120 asset: ' + row.short);
}

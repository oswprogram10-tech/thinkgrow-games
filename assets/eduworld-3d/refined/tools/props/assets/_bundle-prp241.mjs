// Forest and meadow hoofed mammals. Each coat/detail palette is read from its own source GLB.
// The animals keep their original +z-facing stance and species-specific outline.
import { allParts, roundedBox } from '../../kit.mjs';

const C = {
  water: { coat: [124, 99, 67], pink: true, muzzle: true },
  roe: { coat: [134, 105, 72], pink: true, antlers: 3 },
  bison: { coat: [108, 82, 57], horns: true },
  boar: { coat: [99, 80, 63], pink: true, muzzle: true, tusks: true },
  moose: { coat: [96, 76, 57], pink: true, paddle: true },
  deer: { coat: [139, 104, 67], pink: true, antlers: 4 },
};
const DARK = [24, 32, 37], BONE = [206, 194, 166], EAR = [171, 112, 104];
const EYE = [16, 22, 27], GLEAM = [235, 214, 183];
const rgba = (rgb) => [...rgb.map((v) => v / 255), 1];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };

function mesh(material, positions, normals, indices) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  const count = positions.length / 3;
  const part = { material, positions, normals, uvs: Array(count * 2).fill(0), indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function ellipsoid(mat, x, y, z, rx, ry, rz, longitude = 12, latitude = 8) {
  const p = [], n = [], ix = [];
  for (let j = 0; j <= latitude; j++) {
    const phi = -Math.PI / 2 + Math.PI * j / latitude, cp = Math.cos(phi), sp = Math.sin(phi);
    for (let i = 0; i <= longitude; i++) {
      const theta = 2 * Math.PI * i / longitude, ct = Math.cos(theta), st = Math.sin(theta);
      p.push(x + rx * cp * ct, y + ry * sp, z + rz * cp * st);
      n.push(...unit([cp * ct / rx, sp / ry, cp * st / rz]));
    }
  }
  const stride = longitude + 1;
  for (let j = 0; j < latitude; j++) for (let i = 0; i < longitude; i++) {
    const a = j * stride + i, b = a + stride;
    ix.push(a, b, b + 1, a, b + 1, a + 1);
  }
  return mesh(mat, p, n, ix);
}

// Low-poly, softly tapered round beams for legs, tails, tines and horns.
function link(mat, a, b, ra, rb = ra, sides = 8) {
  const axis = unit(b.map((v, k) => v - a[k]));
  const u = unit(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  const v = unit(cross(axis, u)), p = [], n = [], ix = [];
  for (const [t, radius] of [[0, ra], [.18, ra * .96], [.78, rb * 1.06], [1, rb]]) {
    const center = a.map((q, k) => q + (b[k] - q) * t);
    for (let i = 0; i < sides; i++) {
      const th = 2 * Math.PI * i / sides, normal = u.map((q, k) => q * Math.cos(th) + v[k] * Math.sin(th));
      p.push(...center.map((q, k) => q + normal[k] * radius)); n.push(...normal);
    }
  }
  for (let j = 0; j < 3; j++) for (let i = 0; i < sides; i++) {
    const a0 = j * sides + i, a1 = j * sides + (i + 1) % sides, b0 = (j + 1) * sides + i, b1 = (j + 1) * sides + (i + 1) % sides;
    ix.push(a0, a1, b1, a0, b1, b0);
  }
  return mesh(mat, p, n, ix);
}

function pad(mat, x, y, z, w, h, d, r) {
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: 2, res: .12, uv: 1 });
}

const PROPORTIONS = {
  water: { bodyY: .52, bodyZ: -.126, headY: .83, headZ: .31, foreZ: .085, hindZ: -.34, bodyX: .40, bodyRY: .14, bodyRZ: .29 },
  roe: { bodyY: .382, bodyZ: -.043, headY: .61, headZ: .337, foreZ: .14, hindZ: -.23, bodyX: .39, bodyRY: .105, bodyRZ: .27 },
  bison: { bodyY: .524, bodyZ: -.023, headY: .834, headZ: .343, foreZ: .155, hindZ: -.20, bodyX: .43, bodyRY: .205, bodyRZ: .30 },
  boar: { bodyY: .525, bodyZ: -.022, headY: .824, headZ: .343, foreZ: .155, hindZ: -.20, bodyX: .48, bodyRY: .17, bodyRZ: .31 },
  moose: { bodyY: .362, bodyZ: -.044, headY: .575, headZ: .337, foreZ: .142, hindZ: -.23, bodyX: .29, bodyRY: .105, bodyRZ: .28 },
  deer: { bodyY: .382, bodyZ: -.044, headY: .607, headZ: .337, foreZ: .14, hindZ: -.23, bodyX: .38, bodyRY: .11, bodyRZ: .28 },
};

function face(m, row, p, colorSpec) {
  const { w, d, h } = row, headY = p.headY * h, headZ = p.headZ * d;
  const big = colorSpec.horns || colorSpec.paddle;
  const headRx = w * (colorSpec.horns ? .245 : colorSpec.paddle ? .18 : .235);
  const headRy = h * (colorSpec.horns ? .105 : .095);
  const headRz = d * (colorSpec.horns ? .090 : .082);
  // The jaw and cheeks touch the neck and retain the source's gently forward-pointing head.
  ellipsoid(m.coat, 0, headY - headRy * .24, headZ + d * .005, headRx * 1.06, headRy * .91, headRz * 1.02, 12, 8);
  ellipsoid(m.coat, 0, headY - headRy * .63, headZ + headRz * .68, headRx * .62, headRy * .48, headRz * .73, 10, 7);
  const snoutY = headY - headRy * (colorSpec.tusks ? .55 : .57);
  const snoutZ = d * .465;
  ellipsoid(colorSpec.muzzle ? 2 : 0, 0, snoutY, snoutZ - d * .020, w * (colorSpec.tusks ? .19 : .155), h * .052, d * (colorSpec.tusks ? .055 : .044), 10, 7);
  // A soft nose pad and paired nostrils sit at the original +z end of the muzzle.
  ellipsoid(1, 0, snoutY + h * .004, d * .492, w * (colorSpec.tusks ? .086 : .055), h * .024, d * .012, 10, 7);
  for (const s of [-1, 1]) {
    ellipsoid(4, s * w * .064, headY + headRy * .12, headZ + headRz * .78, w * .030, h * .018, d * .022, 9, 6);
    ellipsoid(1, s * w * .067, headY + headRy * .12, headZ + headRz * .98, w * .014, h * .012, d * .009, 8, 6);
    ellipsoid(5, s * w * .060, headY + headRy * .15, headZ + headRz * 1.07, w * .007, h * .006, d * .004, 7, 5);
    // Ears angle outward and back. Pink appears only on species whose source has it.
    const earRoot = [s * w * .17, headY + headRy * .50, headZ - headRz * .18];
    const earTip = [s * w * .45, Math.min(h * .92, headY + h * .13), headZ - d * .055];
    const earMid = earRoot.map((v, k) => (v + earTip[k]) / 2);
    ellipsoid(m.coat, ...earMid, w * .075, h * .038, d * .055, 10, 7);
    if (colorSpec.pink) ellipsoid(3, earMid[0] + s * w * .008, earMid[1], earMid[2] + d * .012, w * .036, h * .020, d * .018, 9, 6);
  }
  // Short brow/forelock locks add a finished sculpted transition without changing the outline.
  if (!big) for (const s of [-1, 1]) {
    ellipsoid(0, s * w * .065, headY + headRy * .68, headZ - headRz * .12, w * .045, h * .025, d * .032, 9, 6);
  }
  if (colorSpec.tusks) for (const s of [-1, 1]) {
    const base = [s * w * .105, snoutY - h * .004, d * .423];
    link(2, base, [s * w * .14, snoutY + h * .065, d * .445], w * .040, w * .004, 8);
  }
  return { headY, headZ, headRy, headRz, headRx };
}

function antlers(m, row, p, spec, head) {
  const { w, d, h } = row, z = head.headZ - d * .01, rootY = head.headY + head.headRy * .72;
  if (spec.horns) {
    // Bison horns sweep sideways first, then lift into short sharp tips.
    for (const s of [-1, 1]) {
      const path = [
        [s * w * .18, rootY, z], [s * w * .31, rootY + h * .018, z + d * .012],
        [s * w * .43, rootY + h * .050, z + d * .006], [s * w * .49, h * .91, z],
        [s * w * .50, h * .995, z - d * .012],
      ];
      for (let i = 1; i < path.length; i++) link(2, path[i - 1], path[i], w * (.048 - i * .006), w * (.042 - i * .007), 9);
      ellipsoid(2, s * w * .20, rootY, z, w * .060, h * .035, d * .045, 9, 6);
    }
  } else if (spec.paddle) {
    // The source moose has two broad upright paddles. Bevelled blades and short tines preserve that flag-like shape.
    for (const s of [-1, 1]) {
      link(2, [s * w * .11, rootY, z], [s * w * .20, h * .77, z], w * .043, w * .055, 9);
      pad(2, s * w * .355, h * .85, z, w * .285, h * .235, d * .048, Math.min(w * .035, h * .025));
      for (const [fx, height] of [[.235, .94], [.315, .99], [.405, .975], [.472, .935]]) {
        link(2, [s * w * fx, h * .93, z], [s * w * (fx + .012), h * height, z], w * .037, w * .004, 8);
      }
      // Brow tines curve toward the face, as in the original's lower antler branches.
      link(2, [s * w * .16, h * .77, z], [s * w * .12, h * .84, z + d * .025], w * .034, w * .003, 8);
    }
  } else if (spec.antlers) {
    for (const s of [-1, 1]) {
      const beam = [
        [s * w * .09, rootY, z], [s * w * .17, h * .77, z], [s * w * .30, h * .80, z - d * .008],
        [s * w * .42, h * .83, z - d * .015], [s * w * .49, h * .86, z - d * .02],
      ];
      for (let i = 1; i < beam.length; i++) link(2, beam[i - 1], beam[i], w * (.036 - i * .004), w * (.033 - i * .004), 8);
      const branches = spec.antlers === 3
        ? [[.17, .94], [.29, .965], [.42, .95]]
        : [[.15, .90], [.23, .98], [.33, .95], [.44, .99]];
      for (const [x, top] of branches) {
        const y = x < .2 ? h * .76 : x < .35 ? h * .80 : h * .83;
        link(2, [s * w * x, y, z], [s * w * (x + .012), h * top, z - d * .008], w * .027, w * .003, 8);
      }
      ellipsoid(2, s * w * .10, rootY, z, w * .045, h * .028, d * .032, 8, 6);
    }
  }
}

function tail(m, row, p, species) {
  const { w, d, h } = row, rear = p.bodyZ * d - d * .235;
  if (species === 'bison') {
    const a = [0, p.bodyY * h + h * .05, rear], b = [0, h * .25, -d * .39], c = [0, h * .06, -d * .475];
    link(0, a, b, w * .039, w * .023, 8); link(0, b, c, w * .024, w * .004, 8);
    ellipsoid(0, 0, h * .045, -d * .48, w * .035, h * .035, d * .025, 9, 6);
  } else {
    const a = [0, p.bodyY * h + h * .02, rear], b = [0, p.bodyY * h - h * .025, -d * .40], c = [0, p.bodyY * h - h * .07, -d * .485];
    link(0, a, b, w * .026, w * .015, 7); link(0, b, c, w * .016, w * .003, 7);
    ellipsoid(0, 0, c[1], c[2], w * .022, h * .025, d * .020, 8, 6);
  }
}

function makeAnimal(row, species) {
  const spec = C[species], p = PROPORTIONS[species], { w, d, h } = row;
  const COAT = 0, NOSE = 1, BONE_MAT = 2, PINK = 3, EYE_WHITE = 4, EYE_BLACK = 5;
  const bodyY = p.bodyY * h, bodyZ = p.bodyZ * d;
  const bodyRX = w * p.bodyX, bodyRY = h * p.bodyRY, bodyRZ = d * p.bodyRZ;
  // Deep oval barrel, chest and haunches meet as a single continuous quadruped body.
  ellipsoid(COAT, 0, bodyY, bodyZ, bodyRX, bodyRY, bodyRZ, 14, 9);
  const shoulderZ = bodyZ + bodyRZ * .48;
  const rumpZ = bodyZ - bodyRZ * .56;
  if (species === 'bison') {
    ellipsoid(COAT, 0, bodyY + bodyRY * .63, shoulderZ, w * .405, h * .205, d * .205, 13, 8);
    ellipsoid(COAT, 0, bodyY - bodyRY * .30, bodyZ - d * .015, w * .34, h * .13, d * .22, 12, 7);
    // Layered same-coat locks make the heavy shoulder and hanging beard read as shaggy fur.
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * w * .092;
      ellipsoid(COAT, x, bodyY - h * (.06 + (i % 2) * .025), shoulderZ + d * .065, w * .072, h * .08, d * .075, 9, 6);
    }
  } else if (species === 'boar') {
    ellipsoid(COAT, 0, bodyY + bodyRY * .18, shoulderZ, w * .36, h * .13, d * .22, 12, 7);
    ellipsoid(COAT, 0, bodyY + bodyRY * .27, rumpZ, w * .35, h * .14, d * .17, 12, 7);
  } else if (species === 'moose') {
    ellipsoid(COAT, 0, bodyY - bodyRY * .22, shoulderZ, w * .26, h * .10, d * .17, 12, 7);
    ellipsoid(COAT, 0, bodyY + bodyRY * .12, rumpZ, w * .25, h * .10, d * .15, 12, 7);
  } else {
    ellipsoid(COAT, 0, bodyY - bodyRY * .13, shoulderZ, bodyRX * .84, bodyRY * .82, bodyRZ * .58, 12, 7);
    ellipsoid(COAT, 0, bodyY - bodyRY * .12, rumpZ, bodyRX * .80, bodyRY * .84, bodyRZ * .52, 12, 7);
  }

  const head = face({ coat: COAT, pink: PINK, muzzle: spec.muzzle, tusks: spec.tusks }, row, p, spec);
  const neckA = [0, bodyY + bodyRY * .37, shoulderZ - d * .035];
  const neckB = [0, head.headY - head.headRy * .52, head.headZ - head.headRz * .42];
  const neckRadius = species === 'bison' ? w * .17 : species === 'moose' ? w * .125 : w * .12;
  link(COAT, neckA, neckB, neckRadius, neckRadius * .78, 10);
  ellipsoid(COAT, 0, (neckA[1] + neckB[1]) / 2, (neckA[2] + neckB[2]) / 2, neckRadius * .96, Math.abs(neckB[1] - neckA[1]) * .55, Math.abs(neckB[2] - neckA[2]) * .53 + neckRadius * .55, 11, 7);
  antlers({ coat: COAT, pink: PINK, muzzle: 2, tusks: BONE_MAT }, row, p, spec, head);

  // Four slim legs with rounded knees, visible ankles and split, flat-bottomed hooves.
  const legX = w * (species === 'moose' ? .285 : species === 'boar' ? .31 : .295);
  const footH = Math.min(h * .027, .055), topY = p.bodyY * h - bodyRY * .48;
  const kneeY = species === 'moose' || species === 'deer' || species === 'roe' ? h * .235 : h * .255;
  const ankleY = footH * .83;
  for (const side of [-1, 1]) for (const [zRatio, front] of [[p.foreZ, true], [p.hindZ, false]]) {
    const z = zRatio * d, splay = side * w * .018;
    const upper = [side * legX * .91, topY, z];
    const knee = [side * (legX + splay), kneeY, z + (front ? -d * .008 : d * .008)];
    const ankle = [side * (legX + splay * .55), ankleY, z + (front ? d * .004 : -d * .006)];
    link(COAT, upper, knee, w * (species === 'bison' ? .052 : .042), w * .030, 9);
    ellipsoid(COAT, ...knee, w * .035, h * .024, d * .024, 9, 6);
    link(COAT, knee, ankle, w * .029, w * .022, 8);
    const hoofY = footH * .54;
    for (const toe of [-1, 1]) {
      ellipsoid(NOSE, ankle[0] + toe * w * .014, hoofY, ankle[2] + d * .008,
        w * .044, footH * .47, d * .039, 9, 6);
    }
    // A small dewclaw behind each fetlock follows the dark source detail without changing the stance.
    ellipsoid(NOSE, ankle[0], footH * .83, ankle[2] - d * .038, w * .018, footH * .20, d * .018, 7, 5);
  }
  tail({ coat: COAT }, row, p, species);

  return {
    materials: [
      { name: `${species} original coat`, color: rgba(spec.coat) },
      { name: 'Original charcoal hooves and muzzle marks', color: rgba(DARK) },
      { name: 'Original warm ivory antlers and muzzle', color: rgba(BONE) },
      { name: 'Original rose ear interior', color: rgba(EAR) },
      { name: 'Original warm eye glint', color: rgba(GLEAM) },
      { name: 'Original dark eye', color: rgba(EYE) },
    ],
    textures: [],
  };
}

function fitCatalog(row) {
  const parts = allParts(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i++) {
    const k = i % 3; lo[k] = Math.min(lo[k], p.positions[i]); hi[k] = Math.max(hi[k], p.positions[i]);
  }
  const scale = [row.w / (hi[0] - lo[0]), row.h / (hi[1] - lo[1]), row.d / (hi[2] - lo[2])];
  const shift = [-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2];
  for (const p of parts) {
    p.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] + shift[k]) * scale[k];
        p.normals[i + k] /= scale[k];
        p.box.min[k] = Math.min(p.box.min[k], p.positions[i + k]);
        p.box.max[k] = Math.max(p.box.max[k], p.positions[i + k]);
      }
      const n = unit(p.normals.slice(i, i + 3));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
  }
}

export default async function make(row) {
  const species = {
    'a160-water-deer-001-v1': 'water',
    'a160-roe-deer-001-v1': 'roe',
    'a160-bison-001-v1': 'bison',
    'a160-wild-boar-001-v1': 'boar',
    'a160-moose-001-v1': 'moose',
    'a160-deer-001-v1': 'deer',
  }[row.short];
  if (!species) throw new Error(`Not part of hoofed-animal bundle prp241: ${row.short}`);
  const result = makeAnimal(row, species);
  fitCatalog(row);
  return result;
}

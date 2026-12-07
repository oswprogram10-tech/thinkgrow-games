// Fire and wildland response trucks. The cab stays at -z as in the originals;
// the divided equipment body, rear doors, roof gear and wheel layout are retained.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const M = { body: 0, cream: 1, frame: 2, tyre: 3, rim: 4, glass: 5, dark: 6, red: 7, blue: 8, lamp: 9, print: 10, printBody: 11 };
const rgb = c => [...c.map(v => v / 255), 1];
const COLOR = {
  body: { '001': [171, 95, 90], '002': [170, 125, 90], '003': [166, 109, 134] },
  cream: [218, 206, 175], frame: [85, 104, 112], tyre: [30, 47, 58], rim: [231, 220, 194],
  glass: [142, 198, 210], dark: [9, 18, 32], red: [204, 39, 30], blue: [23, 88, 161],
  lamp: [255, 239, 188], amber: [255, 222, 139],
};

function lowBox(mat, x, y, z, w, h, d) {
  const hx = w / 2, hy = h / 2, hz = d / 2;
  const P = [
    x - hx, y - hy, z - hz, x + hx, y - hy, z - hz, x + hx, y + hy, z - hz, x - hx, y + hy, z - hz,
    x - hx, y - hy, z + hz, x + hx, y - hy, z + hz, x + hx, y + hy, z + hz, x - hx, y + hy, z + hz,
  ];
  const min = Math.min(w, h, d), weights = [min / w, min / h, min / d];
  const N = [], U = [];
  for (const [sx, sy, sz] of [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]) {
    const n = [sx * weights[0], sy * weights[1], sz * weights[2]], len = Math.hypot(...n);
    N.push(...n.map(v => v / len)); U.push(sx > 0 ? 1 : 0, sy > 0 ? 1 : 0);
  }
  const I = [4,5,6,4,6,7, 0,2,1,0,3,2, 1,2,6,1,6,5, 0,4,7,0,7,3, 3,7,6,3,6,2, 0,1,5,0,5,4];
  const part = { material: mat, positions: P, normals: N, uvs: U, indices: I, box: { min: [x-hx,y-hy,z-hz], max: [x+hx,y+hy,z+hz] } };
  allParts().push(part);
  return part;
}

const b = (mat, x, y, z, w, h, d, r = .018) => {
  // Preserve rounded silhouettes on the main shell and broad hatch covers; the many
  // narrow locker rails and small hardware stay economical, crisp low-poly boxes.
  if ((w > .75 && h > .30 && d > .55) || (w > .7 && d > .7 && h > .055 && h < .11)) {
    return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 8, uv: .5 });
  }
  return lowBox(mat, x, y, z, w, h, d);
};
const c = (mat, x, y, z, radius, length, axis = 'y', seg = 12) => cylinder(mat, x, y, z, radius, length, { axis, seg, res: 8, uv: .5 });

function link(mat, a, q, radius = .014, seg = 8) {
  const v = q.map((n, i) => n - a[i]), len = Math.hypot(...v);
  const p = c(mat, 0, 0, 0, radius, len, 'y', seg);
  return transform(p, {
    rotX: Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(v[0], v[1]) * 180 / Math.PI,
    move: a.map((n, i) => (n + q[i]) / 2),
  });
}

function quad(mat, points, normal, uvs = [0, 1, 1, 1, 1, 0, 0, 0]) {
  const part = {
    material: mat, positions: points.flat(), normals: points.flatMap(() => normal), uvs,
    indices: [0, 1, 2, 0, 2, 3], decal: true,
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k])) - .0001), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k])) + .0001) },
  };
  allParts().push(part);
  return part;
}

const PATCH = {
  flame: [0, 0, 128, 128], forest: [128, 0, 128, 128], pump: [256, 0, 128, 128], mark119: [384, 0, 128, 128],
  safety: [0, 128, 128, 128], hose: [128, 128, 128, 128], inspection: [256, 128, 128, 128], badge: [384, 128, 128, 128],
  stripe: [0, 256, 256, 64], serial: [256, 256, 256, 64],
};

async function labelsTexture() {
  const cell = (key, content, bg = '#fff1d1') => {
    const [x, y, w, h] = PATCH[key];
    return `<g transform="translate(${x},${y})"><rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="14" fill="${bg}" stroke="#52636a" stroke-width="5"/>${content}</g>`;
  };
  const label = (text, y = 76, size = 29, color = '#533f35') => `<text x="64" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei, sans-serif" font-size="${size}" font-weight="bold" fill="${color}">${text}</text>`;
  const patches = [
    cell('flame', `<path d="M64 18C83 44 70 48 90 57L94 38C119 79 93 111 64 112C34 112 12 86 37 54L40 72C55 58 43 39 64 18Z" fill="#c1281e"/><path d="M65 67C82 86 77 103 64 105C49 103 49 87 65 67Z" fill="#f4bd55"/>`),
    cell('forest', label('산불 진화', 82, 25) + `<path d="M64 20L76 44L64 40L52 44Z" fill="#52636a"/><path d="M64 35V62" stroke="#52636a" stroke-width="7"/>`),
    cell('pump', label('소방', 77, 34) + label('장비차', 105, 18)),
    cell('mark119', label('119', 88, 42, '#c1281e')),
    cell('safety', label('안전 점검', 79, 23) + label('천천히 · 조심조심', 103, 12)),
    cell('hose', `<circle cx="64" cy="58" r="48" fill="none" stroke="#52636a" stroke-width="9"/><circle cx="64" cy="58" r="37" fill="none" stroke="#533f35" stroke-width="7"/><circle cx="64" cy="58" r="26" fill="none" stroke="#52636a" stroke-width="7"/><circle cx="64" cy="58" r="14" fill="none" stroke="#533f35" stroke-width="6"/><path d="M64 43V23M77 58H96M64 73V93M51 58H32" stroke="#52636a" stroke-width="5"/><circle cx="64" cy="58" r="6" fill="#fff1d1"/>`, '#ffffff'),
    cell('inspection', label('장비 확인', 77, 22) + label('출동 준비 완료', 104, 14)),
    cell('badge', `<path d="M64 18L100 32V62C100 83 83 100 64 111C45 100 28 83 28 62V32Z" fill="#c1281e" stroke="#52636a" stroke-width="5"/>` + `<text x="64" y="69" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" font-weight="bold" fill="#fff1d1">소방</text>`),
    cell('stripe', `<path d="M-30 64L34 0M20 64L84 0M70 64L134 0M120 64L184 0M170 64L234 0M220 64L284 0" stroke="#c1281e" stroke-width="22"/><path d="M-5 64L59 0M45 64L109 0M95 64L159 0M145 64L209 0M195 64L259 0" stroke="#fff1d1" stroke-width="9"/>`),
    cell('serial', `<text x="128" y="23" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="bold" fill="#52636a">RESPONSE UNIT · 119</text><path d="M36 34V60M48 34V60M60 34V60M72 34V60M84 34V60M96 34V60M108 34V60M120 34V60M132 34V60M144 34V60M156 34V60M168 34V60M180 34V60M192 34V60M204 34V60M216 34V60M228 34V60" stroke="#52636a" stroke-width="3"/>`),
  ].join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="320"><rect width="512" height="320" fill="#fff1d1"/>${patches}</svg>`, 512, 320);
}

function stamp(key, x, y, z, w, h, facing = '+z', bodyTint = false) {
  const p = decal(bodyTint ? M.printBody : M.print, x, y, z, w, h, facing), [u, v, sw, sh] = PATCH[key];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + 2 + n * (sh - 4) : u + 2 + n * (sw - 4)) / 512);
  return p;
}

// A shallow, open-centered reel band around the x axis; the dark hose is visible inside it.
function ringBand(mat, x, y, z, outer, inner, depth, seg = 16) {
  const P = [], N = [], U = [], I = [];
  const addSurface = (points, normals, uvs, flip = false) => {
    const base = P.length / 3;
    P.push(...points.flat()); N.push(...normals.flat()); U.push(...uvs.flat());
    for (let i = 0; i < seg; i++) {
      const a = base + i * 2, d = a + 2;
      I.push(...(flip ? [a, d, a + 1, d, d + 1, a + 1] : [a, a + 1, d, d, a + 1, d + 1]));
    }
  };
  for (const [radius, innerWall] of [[outer, false], [inner, true]]) {
    const pts = [], ns = [], uv = [];
    for (let i = 0; i <= seg; i++) {
      const a = i * 2 * Math.PI / seg, yy = Math.cos(a), zz = Math.sin(a), ny = innerWall ? -yy : yy, nz = innerWall ? -zz : zz;
      pts.push([x - depth / 2, y + yy * radius, z + zz * radius], [x + depth / 2, y + yy * radius, z + zz * radius]);
      ns.push([0, ny, nz], [0, ny, nz]); uv.push([i / seg, 0], [i / seg, 1]);
    }
    addSurface(pts, ns, uv, innerWall);
  }
  for (const side of [-1, 1]) {
    const pts = [], ns = [], uv = [];
    for (let i = 0; i <= seg; i++) {
      const a = i * 2 * Math.PI / seg, yy = Math.cos(a), zz = Math.sin(a), xx = x + side * depth / 2;
      pts.push([xx, y + yy * outer, z + zz * outer], [xx, y + yy * inner, z + zz * inner]);
      ns.push([side, 0, 0], [side, 0, 0]); uv.push([i / seg, 1], [i / seg, 0]);
    }
    addSurface(pts, ns, uv, side < 0);
  }
  const part = { material: mat, positions: P, normals: N, uvs: U, indices: I, box: { min: [x - depth / 2, y - outer, z - outer], max: [x + depth / 2, y + outer, z + outer] } };
  allParts().push(part);
  return part;
}

function wheels(row) {
  const wheelZ = [-Math.min(1.08, row.d * .31), Math.min(1.23, row.d * .34)];
  const radius = .215, faceX = row.w / 2, tireX = faceX - .11;
  for (const z of wheelZ) {
    c(M.dark, 0, radius + .01, z, .045, 1.17, 'x', 8); // axle, hidden between the paired tyres
    for (const side of [-1, 1]) {
      const x = side * tireX;
      c(M.tyre, x, radius, z, radius, .14, 'x', 16);
      c(M.frame, side * (faceX - .05), radius, z, .139, .024, 'x', 10);
      c(M.cream, side * (faceX - .018), radius, z, .091, .030, 'x', 8);
      c(M.frame, side * (faceX - .017), radius, z, .036, .034, 'x', 6);
      for (let k = 0; k < 3; k++) {
        const a = k * Math.PI * 2 / 3;
        b(M.lamp, side * (faceX - .02), radius + Math.cos(a) * .064, z + Math.sin(a) * .064, .018, .018, .010, .007);
      }
    }
    // Body-coloured wheel arch lips and a short, sturdy step above each rear tyre.
    for (const side of [-1, 1]) {
      b(M.body, side * .58, .465, z, .18, .055, .51, .022);
      b(M.frame, side * .625, .485, z, .075, .035, .34, .012);
      b(M.cream, side * .625, .505, z, .065, .018, .26, .008);
    }
  }
}

function cab(row) {
  const half = row.d / 2, front = -half, centerZ = front + .70;
  b(M.body, 0, 1.005, centerZ, 1.17, .91, 1.28, .075);
  b(M.body, 0, 1.467, centerZ + .045, 1.19, .115, 1.21, .035);

  // The large forward windscreen follows the original cab's slightly raked front.
  const z0 = front + .075, z1 = front + .235;
  quad(M.glass, [[-.475, .83, z0], [.475, .83, z0], [.445, 1.385, z1], [-.445, 1.385, z1]], [0, 0, -1]);
  for (const side of [-1, 1]) {
    const x = side * .59;
    b(M.frame, x, 1.10, centerZ + .02, .024, .47, .64, .016);
    b(M.glass, x + side * .014, 1.195, centerZ - .01, .018, .31, .43, .028);
    // A body-coloured cab door, lower sill, handle and two restrained hinge plates.
    b(M.body, x + side * .012, .77, centerZ + .17, .026, .25, .57, .012);
    b(M.cream, x + side * .028, .665, centerZ + .17, .024, .025, .60, .008);
    b(M.frame, x + side * .035, .99, centerZ + .36, .025, .025, .11, .009);
    for (const yy of [.67, .91]) b(M.frame, x + side * .034, yy, centerZ - .06, .026, .07, .045, .009);
    // Mirrors on compact stems; both remain within the tire-width envelope.
    link(M.frame, [side * .57, 1.24, front + .34], [side * .69, 1.30, front + .28], .012, 7);
    b(M.frame, side * .70, 1.32, front + .26, .065, .12, .105, .022);
    b(M.glass, side * .704, 1.325, front + .26, .069, .073, .069, .015);
    stamp('mark119', side * .608, .91, centerZ + .27, .19, .16, side > 0 ? '+x' : '-x');
  }

  // Fine windshield seal and paired front wipers sit on top of the opaque blue pane.
  link(M.frame, [-.465, .84, z0 - .004], [.465, .84, z0 - .004], .012, 6);
  for (const x of [-.17, .17]) link(M.dark, [x - .10, .86, z0 - .006], [x + .075, .91, z0 + .035], .009, 6);
  b(M.cream, 0, .64, front + .12, .92, .09, .08, .023);
  b(M.dark, 0, .64, front + .072, .57, .048, .018, .009);
  for (const x of [-.29, -.19, -.09, .01, .11, .21, .31]) b(M.frame, x, .64, front + .06, .024, .025, .02, .006);
  for (const x of [-.43, .43]) {
    b(M.lamp, x, .75, front + .065, .16, .10, .055, .018);
    b(M.red, x * 1.18, .53, front + .09, .105, .045, .05, .012);
  }
  b(M.cream, 0, .475, front + .065, 1.10, .11, .14, .022);
  b(M.frame, 0, .43, front + .06, 1.13, .035, .105, .012);

  // Roof beacon: unmistakable red/blue emergency lenses on a dark mounting rail.
  const top = row.h;
  b(M.dark, 0, top - .135, centerZ - .20, .61, .035, .21, .012);
  b(M.red, .16, top - .065, centerZ - .20, .27, .105, .19, .024);
  b(M.blue, -.16, top - .065, centerZ - .20, .27, .105, .19, .024);
  for (let i = 0; i < 3; i++) {
    const xx = (i - 1) * .075;
    b(i % 2 ? M.blue : M.red, xx, top - .06, centerZ - .20, .035, .035, .195, .012);
  }
  b(M.cream, 0, .525, centerZ + .51, .58, .055, .16, .015);
  stamp('inspection', 0, .555, centerZ + .51, .40, .12, 'up');
}

function cargoShell(row) {
  const half = row.d / 2, start = -half + 1.28, end = half - .085, depth = end - start, z = (start + end) / 2;
  b(M.dark, 0, .46, z, 1.18, .19, depth + .05, .035);
  b(M.body, 0, .98, z, 1.24, .88, depth, .065);
  // The warm ivory roof is kept on top, as on the source vehicles.
  b(M.cream, 0, 1.435, z, 1.25, .075, depth + .02, .028);
  b(M.frame, 0, .545, z, 1.25, .045, depth + .02, .012);
  b(M.cream, 0, .585, z, 1.27, .035, depth + .015, .012);

  // Rear-facing split doors with raised rails, lock bars, grab handles and red corner lamps.
  const rearZ = half - .115;
  for (const sx of [-1, 1]) {
    b(M.body, sx * .315, .99, rearZ, .58, .72, .035, .025);
    b(M.frame, sx * .315, .99, rearZ + .021, .014, .69, .014, .006);
    for (const yy of [.66, 1.30]) b(M.frame, sx * .57, yy, rearZ + .03, .055, .11, .04, .012);
    b(M.red, sx * .49, .625, rearZ + .032, .14, .10, .035, .018);
    b(M.lamp, sx * .49, .755, rearZ + .032, .14, .055, .035, .012);
    for (const yy of [.70, 1.25]) b(M.lamp, sx * .57, yy, rearZ + .056, .022, .022, .014, .005);
  }
  b(M.cream, 0, .99, rearZ + .043, .036, .55, .022, .011);
  b(M.frame, 0, 1.01, rearZ + .058, .024, .43, .024, .01);
  b(M.cream, 0, .48, half - .032, 1.14, .12, .064, .02);
  b(M.frame, 0, .435, half - .038, 1.16, .035, .055, .011);
  for (const sx of [-1, 1]) {
    b(M.red, sx * .48, .49, half - .073, .13, .07, .035, .015);
    stamp('stripe', sx * .43, .88, half - .092, .21, .075, '+z');
  }
  stamp(row.short.includes('hose-reel') ? 'pump' : 'forest', 0, 1.28, half - .093, .34, .20, '+z');
  stamp('safety', 0, .77, half - .094, .40, .14, '+z');

  for (const side of [-1, 1]) {
    const x = side * .632;
    // Long body seams, the lower reflective stripe and a line of small service fasteners.
    for (const yy of [.635, 1.345]) b(M.cream, x, yy, z, .024, .022, depth - .10, .009);
    for (let j = 1; j <= 3; j++) {
      const zz = start + depth * j / 4;
      b(M.frame, x, .99, zz, .018, .71, .018, .007);
      for (const yy of [.72, 1.24]) b(M.cream, x + side * .013, yy, zz, .015, .06, .05, .008);
    }
    // Three matching locker faces with neat pulls; the painted colour remains the original body hue.
    for (let j = 0; j < 3; j++) {
      const zz = start + depth * (.18 + j * .27), doorLen = depth * .235;
      b(M.body, x + side * .014, .99, zz, .018, .53, doorLen, .014);
      b(M.frame, x + side * .026, .99, zz + doorLen * .32, .018, .08, .10, .012);
      link(M.cream, [x + side * .04, 1.04, zz - .045], [x + side * .04, 1.04, zz + .045], .012, 7);
      b(M.frame, x + side * .027, .77, zz - doorLen * .38, .022, .10, .045, .01);
      b(M.frame, x + side * .027, 1.20, zz - doorLen * .38, .022, .10, .045, .01);
    }
    // Small ventilation louvers at the lower aft service bay.
    const ventZ = end - .23;
    for (let j = 0; j < 4; j++) b(M.frame, x + side * .04, .80 + j * .055, ventZ, .018, .018, .24, .007);
    b(M.cream, side * .641, .59, z, .022, .045, depth - .12, .008);
    stamp(row.short.includes('hose-reel') ? 'hose' : 'forest', side * .649, 1.14, z - .18, .36, .16, side > 0 ? '+x' : '-x');
    stamp('serial', side * .649, .71, end - .47, .42, .06, side > 0 ? '+x' : '-x');
  }

  // Rear access grab loop, latch, and hinges are repeated symmetrically.
  for (const side of [-1, 1]) {
    const x = side * .53, y = 1.13;
    link(M.frame, [x, y - .06, rearZ + .065], [x, y + .06, rearZ + .065], .014, 8);
    b(M.cream, side * .59, .91, rearZ + .055, .04, .16, .028, .01);
  }
  b(M.cream, 0, 1.48, end - .16, .48, .025, .22, .008);
  b(M.frame, 0, .28, z, 1.02, .07, depth - .20, .018);
  return { start, end, depth, z, half };
}

function sideStepsAndDetails(row, cargo) {
  for (const side of [-1, 1]) {
    const x = side * .625;
    for (const zz of [-Math.min(1.0, row.d * .29), Math.min(1.05, row.d * .30)]) {
      b(M.frame, side * .62, .44, zz, .20, .055, .43, .018);
      b(M.cream, side * .62, .472, zz, .17, .014, .35, .006);
      for (let k = -1; k <= 1; k++) b(M.dark, side * .62, .482, zz + k * .09, .145, .007, .018, .004);
    }
    // A pair of small cab handles and the side-mounted unit number plate.
    for (const zz of [cargo.start + .08, cargo.end - .07]) {
      link(M.cream, [x, 1.02, zz], [x + side * .025, 1.12, zz], .012, 7);
      link(M.cream, [x + side * .025, 1.12, zz], [x, 1.22, zz], .012, 7);
    }
    b(M.frame, side * .645, .56, cargo.end - .34, .025, .12, .24, .012);
    for (const dz of [-.07, .07]) c(M.lamp, side * .663, .56, cargo.end - .34 + dz, .014, .012, 'x', 6);
  }
  const frontZ = -row.d / 2 + .11;
  for (const side of [-1, 1]) {
    b(M.cream, side * .54, .50, frontZ + .11, .20, .075, .08, .014);
    b(M.red, side * .52, .53, frontZ + .16, .09, .033, .035, .009);
  }
}

function roofRack(row, cargo, kind, code) {
  const y = 1.55, sideX = .47;
  const rear = cargo.end - .18;
  if (kind === 'wildland') {
    const variants = {
      '001': { front: cargo.start + .58, count: 1, cross: 2 },
      '002': { front: cargo.start + .52, count: 2, cross: 3 },
      '003': { front: cargo.start + .40, count: 4, cross: 4 },
    }[code];
    const front = Math.min(variants.front, rear - .45), mid = (front + rear) / 2;
    for (const sx of [-1, 1]) {
      const x = sx * sideX;
      link(M.frame, [x, 1.47, front], [x, y, front], .016, 7);
      link(M.frame, [x, 1.47, rear], [x, y, rear], .016, 7);
      link(M.frame, [x, y, front], [x, y, rear], .018, 8);
    }
    for (const z of [front, rear]) link(M.frame, [-sideX, y, z], [sideX, y, z], .018, 8);
    for (let k = 1; k < variants.cross; k++) {
      const zz = front + (rear - front) * k / variants.cross;
      link(M.cream, [-sideX, 1.505, zz], [sideX, 1.505, zz], .012, 7);
    }
    if (code === '001') {
      b(M.cream, 0, 1.64, mid, .55, .19, .55, .035);
      b(M.frame, 0, 1.742, mid, .29, .018, .40, .008);
      for (const sx of [-1, 1]) b(M.cream, sx * .18, 1.755, mid, .14, .035, .14, .015);
      b(M.frame, 0, 1.51, mid - .31, .30, .055, .10, .014);
      stamp('inspection', 0, 1.738, mid, .28, .09, 'up');
    } else if (code === '002') {
      b(M.cream, -.18, 1.615, mid, .37, .17, .46, .025);
      b(M.cream, .20, 1.67, mid + .04, .30, .25, .39, .028);
      b(M.frame, 0, 1.80, mid, .72, .035, .61, .012);
      for (const sx of [-1, 1]) b(M.cream, sx * .32, 1.58, mid, .11, .20, .34, .018);
      stamp('safety', 0, 1.822, mid, .35, .10, 'up');
    } else {
      // The tall variant retains its multi-tier, individually strapped equipment load.
      b(M.frame, 0, 1.57, mid, .83, .055, .97, .018);
      for (let i = 0; i < 4; i++) {
        const xx = (i - 1.5) * .19, zz = mid + (i % 2 ? .18 : -.18);
        b(M.cream, xx, 1.64 + (i % 2) * .065, zz, .17, .17 + (i % 2) * .07, .34, .022);
        b(M.frame, xx, 1.735 + (i % 2) * .065, zz, .13, .018, .25, .008);
        for (const side of [-1, 1]) b(M.cream, xx + side * .06, 1.72 + (i % 2) * .065, zz, .025, .012, .25, .004);
      }
      stamp('inspection', 0, 1.81, mid, .42, .09, 'up');
    }
    for (const z of [front, rear]) for (const side of [-1, 1]) b(M.cream, side * sideX, 1.49, z, .045, .026, .045, .01);
  } else {
    // Hose-reel pumpers have the source's cleaner roof: access hatches and a short low guide rail.
    const hatchZ = cargo.end - .50;
    b(M.frame, 0, 1.483, hatchZ, .52, .018, .40, .008);
    b(M.cream, 0, 1.50, hatchZ, .45, .018, .33, .008);
    b(M.body, 0, 1.513, hatchZ, .35, .010, .23, .004);
    for (const sx of [-1, 1]) {
      link(M.frame, [sx * .49, 1.48, cargo.start + .20], [sx * .49, 1.58, cargo.start + .20], .014, 7);
      link(M.frame, [sx * .49, 1.58, cargo.start + .20], [sx * .49, 1.58, hatchZ - .23], .014, 7);
    }
    link(M.frame, [-.49, 1.58, cargo.start + .20], [.49, 1.58, cargo.start + .20], .014, 7);
    link(M.frame, [-.49, 1.58, hatchZ - .23], [.49, 1.58, hatchZ - .23], .014, 7);
    if (code === '002') {
      for (const sx of [-1, 1]) {
        link(M.frame, [sx * .54, 1.47, cargo.start + .30], [sx * .54, 1.67, cargo.start + .43], .018, 7);
        link(M.frame, [sx * .54, 1.67, cargo.start + .43], [sx * .54, 1.67, cargo.end - .20], .018, 7);
      }
      b(M.cream, 0, 1.57, hatchZ, .56, .07, .46, .018);
    } else if (code === '003') {
      // Four shallow lidded trays add the same stepped profile as the extended source deck.
      for (let i = 0; i < 4; i++) {
        const zz = cargo.start + .52 + i * .29;
        b(i % 2 ? M.cream : M.body, 0, 1.50 + (i % 2) * .045, zz, .66, .035, .20, .012);
        b(M.frame, 0, 1.525 + (i % 2) * .045, zz, .52, .012, .035, .005);
      }
      stamp('inspection', 0, 1.57, cargo.start + 1.02, .39, .10, 'up');
    } else {
      stamp('inspection', 0, 1.515, hatchZ, .34, .09, 'up');
    }
  }
}

function hoseReel(row, cargo) {
  const z = cargo.start + cargo.depth * .57, y = 1.00;
  for (const side of [-1, 1]) {
    // A raised ivory flange surrounds the side reel; its coiled hose and spoke
    // pattern sit on an inset backing, preserving a readable open centre.
    const backingX = side * .642, faceX = side * .682;
    c(M.dark, backingX, y, z, .274, .026, 'x', 12);
    ringBand(M.cream, faceX, y, z, .278, .218, .065, 14);
    stamp('hose', side * .658, y, z, .42, .42, side > 0 ? '+x' : '-x', true);
    c(M.cream, side * .704, y, z, .063, .020, 'x', 8);
    c(M.frame, side * .719, y, z, .023, .012, 'x', 6);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      b(M.lamp, side * .716, y + Math.cos(a) * .246, z + Math.sin(a) * .246, .020, .020, .012, .005);
    }
    // Reinforced side feet and a clearly readable pump/pressure control panel.
    b(M.frame, side * .65, .70, z, .10, .08, .45, .018);
    const panelZ = cargo.end - .34;
    if (side > 0) {
      b(M.frame, side * .66, .91, panelZ, .035, .30, .37, .022);
      b(M.dark, side * .682, .94, panelZ, .018, .22, .29, .012);
      for (const dz of [-.085, .085]) {
        b(M.cream, side * .701, 1.00, panelZ + dz, .022, .09, .09, .009);
        b(M.red, side * .716, 1.00, panelZ + dz, .014, .026, .026, .006);
      }
      for (const yy of [.82, .88]) b(M.cream, side * .704, yy, panelZ, .015, .018, .22, .006);
      stamp('pump', side * .704, .91, panelZ, .23, .12, '+x');
      // A short hose lead runs from the reel to the pump's lower outlet.
      link(M.tyre, [side * .73, .79, z + .12], [side * .73, .74, z + .25], .019, 8);
      link(M.frame, [side * .74, .74, z + .25], [side * .74, .72, panelZ - .13], .013, 7);
      b(M.cream, side * .727, .72, panelZ - .12, .06, .045, .045, .012);
    }
  }
}

function fit(row) {
  const parts = allParts().filter(p => !p.decal);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i++) {
    const k = i % 3; lo[k] = Math.min(lo[k], p.positions[i]); hi[k] = Math.max(hi[k], p.positions[i]);
  }
  const scale = [row.w, row.h, row.d].map((n, k) => n / (hi[k] - lo[k]));
  const offset = [-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2];
  for (const p of allParts()) {
    p.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] + offset[k]) * scale[k];
        p.normals[i + k] /= scale[k];
        p.box.min[k] = Math.min(p.box.min[k], p.positions[i + k]);
        p.box.max[k] = Math.max(p.box.max[k], p.positions[i + k]);
      }
      const n = Math.hypot(...p.normals.slice(i, i + 3)) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] /= n;
    }
  }
}

export default async function make(row) {
  const code = row.short.match(/-(001|002|003)-v1$/)?.[1];
  if (!code || (!row.short.includes('wildland-fire-vehicle') && !row.short.includes('hose-reel-pumper'))) throw new Error(`Not part of bundle prp146: ${row.short}`);
  const kind = row.short.includes('hose-reel-pumper') ? 'pumper' : 'wildland';
  const body = COLOR.body[code];
  wheels(row);
  cab(row);
  const cargo = cargoShell(row);
  sideStepsAndDetails(row, cargo);
  roofRack(row, cargo, kind, code);
  if (kind === 'pumper') hoseReel(row, cargo);
  // Small reflective chevrons, panel screws, access labels and side marker lamps.
  for (const side of [-1, 1]) {
    for (const z of [cargo.start + .12, cargo.end - .10]) c(M.cream, side * .641, .61, z, .017, .014, 'x', 7);
    for (let i = 0; i < 3; i++) b(i === 1 ? M.lamp : M.red, side * .645, .69, cargo.end - .52 + i * .065, .018, .035, .05, .009);
  }
  fit(row);
  return {
    materials: [
      { name: 'Original variant body paint', color: rgb(body) },
      { name: 'Warm ivory equipment and roof', color: rgb(COLOR.cream) },
      { name: 'Blue-grey structural metal', color: rgb(COLOR.frame) },
      { name: 'Deep charcoal rubber hose and tyres', color: rgb(COLOR.tyre) },
      { name: 'Ivory wheel hubs and trim', color: rgb(COLOR.rim) },
      { name: 'Pale blue opaque glazing', color: rgb(COLOR.glass) },
      { name: 'Dark grille and instrument inset', color: rgb(COLOR.dark) },
      { name: 'Red emergency lens', color: rgb(COLOR.red) },
      { name: 'Blue emergency lens', color: rgb(COLOR.blue) },
      { name: 'Warm headlamp and small fasteners', color: rgb(COLOR.lamp) },
      { name: 'Shared Korean fire-service labels', texture: 0, color: [1, 1, 1, 1] },
      { name: 'Body-toned hose-reel diagram', texture: 0, color: rgb(body) },
    ],
    textures: [await labelsTexture()],
    bake: { strength: .18, far: .32 },
  };
}

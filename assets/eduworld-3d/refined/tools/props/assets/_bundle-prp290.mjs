// Animal-cell teaching models. Retains the original table, coloured frame, cell arrangement,
// and the variant-specific pointer stand and tabletop organelles.
import { allParts, box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const C = {
  membrane: 0,
  cytoplasm: 1,
  foot: 2,
  leg: 3,
  frame: 4,
  orange: 5,
  gold: 6,
  red: 7,
  nucleus: 8,
  golgi: 9,
  teal: 10,
  ivory: 11,
  print: 12,
  brass: 13,
};
const rgba = (c) => [...c, 1];
const rgb = {
  membrane: [0.815, 0.352, 0.407],
  cytoplasm: [0.905, 0.680, 0.474],
  foot: [0.040, 0.054, 0.068],
  leg: [0.034, 0.070, 0.125],
  orange: [0.831, 0.376, 0.138],
  gold: [0.896, 0.584, 0.109],
  red: [0.799, 0.153, 0.117],
  nucleus: [0.407, 0.287, 0.565],
  golgi: [0.089, 0.347, 0.631],
  teal: [0.165, 0.604, 0.624],
  green: [0.216, 0.474, 0.314],
  blue: [0.089, 0.347, 0.631],
  // The original accessory uses metallicFactor 0.48; preserve its darker amber look
  // after this builder writes materials as non-metallic.
  brass: [0.365, 0.243, 0.078],
  ivory: [1.000, 0.939, 0.738],
  ink: [0.034, 0.070, 0.125],
};

function partBounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]);
    max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
}

function ellipsoid(mat, cx, cy, cz, rx, ry, rz, seg = 12, rings = 6) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) {
    const phi = Math.PI * j / rings;
    for (let i = 0; i <= seg; i++) {
      const a = Math.PI * 2 * i / seg, sx = Math.sin(phi) * Math.cos(a), sz = Math.sin(phi) * Math.sin(a), sy = Math.cos(phi);
      P.push(cx + rx * sx, cy + ry * sy, cz + rz * sz);
      const n = [sx / rx, sy / ry, sz / rz], len = Math.hypot(...n);
      N.push(n[0] / len, n[1] / len, n[2] / len);
      U.push(i / seg, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    I.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const p = { material: mat, positions: P, normals: N, uvs: U, indices: I, box: partBounds(P) };
  allParts().push(p);
  return p;
}

function ellipseLoft(mat, cx, cz, profile, seg = 24, cap = true) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < profile.length; j++) {
    const [y, rx, rz] = profile[j];
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, x = Math.cos(a), z = Math.sin(a);
      P.push(cx + x * rx, y, cz + z * rz);
      const n = [x / Math.max(rx, 1e-5), 0.24, z / Math.max(rz, 1e-5)], l = Math.hypot(...n);
      N.push(n[0] / l, n[1] / l, n[2] / l);
      U.push(i / seg, j / Math.max(1, profile.length - 1));
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    // Outside-facing winding for the rounded, side-lit cell shell and its domed cytoplasm.
    I.push(a, b, a + 1, a + 1, b, b + 1);
  }
  if (cap) {
    const bottom = P.length / 3;
    P.push(cx, profile[0][0], cz); N.push(0, -1, 0); U.push(.5, .5);
    const top = P.length / 3;
    P.push(cx, profile.at(-1)[0], cz); N.push(0, 1, 0); U.push(.5, .5);
    for (let i = 0; i < seg; i++) {
      I.push(bottom, i + 1, i);
      const r = (profile.length - 1) * (seg + 1) + i;
      I.push(top, r, r + 1);
    }
  }
  const p = { material: mat, positions: P, normals: N, uvs: U, indices: I, box: partBounds(P) };
  allParts().push(p);
  return p;
}

function dome(mat, cx, baseY, cz, rx, rz, height, seg = 24, rings = 7) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) {
    const theta = (Math.PI / 2) * j / rings, cr = Math.cos(theta), sy = Math.sin(theta);
    for (let i = 0; i <= seg; i++) {
      const a = Math.PI * 2 * i / seg, ca = Math.cos(a), sa = Math.sin(a);
      P.push(cx + cr * rx * ca, baseY + sy * height, cz + cr * rz * sa);
      const n = [cr * ca / rx, sy / height, cr * sa / rz], len = Math.hypot(...n);
      N.push(n[0] / len, n[1] / len, n[2] / len);
      U.push(i / seg, j / rings);
    }
  }
  // Rounded elliptical dome with a normal field that lifts light naturally toward the crown.
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    I.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const p = { material: mat, positions: P, normals: N, uvs: U, indices: I, box: partBounds(P) };
  allParts().push(p);
  return p;
}

function b(mat, x, y, z, w, h, d, r = .004) {
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: .55, uv: .8 });
}
function c(mat, x, y, z, radius, length, axis = 'y', seg = 10) {
  return cylinder(mat, x, y, z, radius, length, { axis, seg, bevel: Math.min(.003, length * .12), res: .2 });
}
function link(mat, a, end, radius = .006) {
  const v = end.map((n, i) => n - a[i]), length = Math.hypot(...v);
  const p = c(mat, 0, 0, 0, radius, length, 'y', 8);
  const turnX = Math.asin(v[2] / length) * 180 / Math.PI;
  const turnZ = Math.atan2(-v[0], v[1]) * 180 / Math.PI;
  const [rx, ry, rz] = [turnX, turnZ, 0].map((x) => x * Math.PI / 180);
  const turn = (q) => {
    let [x, y, z] = q;
    [y, z] = [y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)];
    [x, y] = [x * Math.cos(ry) - y * Math.sin(ry), x * Math.sin(ry) + y * Math.cos(ry)];
    return [x, y, z];
  };
  for (let i = 0; i < p.positions.length; i += 3) {
    const q = turn(p.positions.slice(i, i + 3));
    for (let k = 0; k < 3; k++) p.positions[i + k] = q[k] + (a[k] + end[k]) / 2;
    const n = turn(p.normals.slice(i, i + 3));
    for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
  }
  p.box = partBounds(p.positions);
  return p;
}

async function labelAtlas() {
  const cell = (x, y, width, title, sub, accent) => `<g transform="translate(${x},${y})"><rect x="2" y="2" width="${width - 4}" height="60" rx="11" fill="#fff8e9" stroke="${accent}" stroke-width="4"/><rect x="8" y="9" width="7" height="46" rx="3" fill="${accent}"/><text x="${width / 2 + 4}" y="31" text-anchor="middle" font-size="23" font-weight="bold" fill="#34445d">${title}</text><text x="${width / 2 + 4}" y="51" text-anchor="middle" font-size="11" fill="#655c54">${sub}</text></g>`;
  const mini = (x, y, title, accent) => `<g transform="translate(${x},${y})"><rect x="2" y="2" width="124" height="60" rx="9" fill="#fff8e9" stroke="${accent}" stroke-width="4"/><text x="64" y="39" text-anchor="middle" font-size="18" font-weight="bold" fill="#34445d">${title}</text></g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="#f8efdc"/>` +
    cell(0, 0, 256, '동물 세포', '관찰 모형 · EDU 01', '#d08b8e') + cell(256, 0, 256, '세포 단면', '오늘의 생명과학', '#54a9ae') +
    mini(0, 64, '핵', '#8060a8') + mini(128, 64, '세포질', '#c99152') + mini(256, 64, '골지체', '#3585bc') + mini(384, 64, '세포막', '#d08b8e') +
    `<g transform="translate(0,128)"><rect x="3" y="3" width="506" height="60" rx="10" fill="#f6e4ca" stroke="#c68d61" stroke-width="4"/><text x="256" y="29" text-anchor="middle" font-size="19" font-weight="bold" fill="#5a5260">작은 세포 속, 신기한 기관들!</text><text x="256" y="50" text-anchor="middle" font-size="12" fill="#655c54">핵 · 세포막 · 미토콘드리아 · 골지체</text></g>` +
    `<g transform="translate(0,192)"><rect x="3" y="3" width="506" height="60" rx="10" fill="#eef0e5" stroke="#6f8b8a" stroke-width="4"/><path d="M18 45h50m10 0h50m10 0h50" stroke="#506783" stroke-width="4"/><text x="320" y="31" text-anchor="middle" font-size="18" font-weight="bold" fill="#34445d">생명과학 탐구 교구</text><text x="320" y="50" text-anchor="middle" font-size="12" fill="#655c54">살펴보고, 이름을 붙여 보아요</text></g></svg>`;
  return drawing(svg, 512, 256);
}

const LABELS = {
  title: [0, 0, 256, 64], overview: [256, 0, 256, 64], nucleus: [0, 64, 128, 64], cytoplasm: [128, 64, 128, 64],
  golgi: [256, 64, 128, 64], membrane: [384, 64, 128, 64], message: [0, 128, 512, 64], exploration: [0, 192, 512, 64],
};
function stamp(key, x, y, z, w, h, facing = '+z') {
  const p = decal(C.print, x, y, z, w, h, facing), [u, v, sw, sh] = LABELS[key];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + .8 + n * (sh - 1.6) : u + .8 + n * (sw - 1.6)) / 512);
  return p;
}

function cellBody(row, spec) {
  const { cx = 0, cz = 0, rx, rz, top = .586, nucleusX = -.10, nucleusZ = .02 } = spec;
  const base = .285;
  const pink = [
    [base, rx * .84, rz * .84], [base + .012, rx * .96, rz * .96], [base + .042, rx, rz],
    [base + .105, rx * .95, rz * .95], [base + .135, rx * .87, rz * .86],
  ];
  ellipseLoft(C.membrane, cx, cz, pink, 20, false);
  dome(C.cytoplasm, cx, .397, cz, rx * .90, rz * .90, .089, 20, 6);

  // Rounded, smooth nucleus; a small nucleolus stays on the same purple structure.
  const nry = Math.min(.066, (top - .397 - .089) * .75);
  ellipsoid(C.nucleus, nucleusX, .520, nucleusZ, .095, nry, .078, 14, 7);
  ellipsoid(C.nucleus, nucleusX + .024, .565, nucleusZ - .012, .035, .019, .030, 10, 5);

  // A compact Golgi stack and vesicles, arranged on the back-right of the cell.
  for (let i = 0; i < 3; i++) {
    const yy = .507 + i * .010, zz = -.112 + i * .009;
    b(C.golgi, .074 - i * .008, yy, zz, .125 - i * .015, .010, .024, .006);
  }
  for (const [x, z] of [[.143, -.085], [.150, -.040], [.137, .008]]) ellipsoid(C.golgi, x, .519, z, .012, .010, .014, 8, 4);

  // Three mitochondria with an inset red crista line on each.
  const mitochondria = [
    [-.205, .466, .122, .071, .030, .035, -18],
    [.178, .470, .096, .073, .028, .036, 23],
    [.086, .475, -.173, .065, .026, .033, -30],
  ];
  for (const [x, y, z, ax, ay, az, angle] of mitochondria) {
    const e = ellipsoid(C.orange, x, y, z, ax, ay, az, 12, 6);
    // Small inset stripe follows the organelle's long axis without changing its silhouette.
    const a = angle * Math.PI / 180, l = ax * .68;
    link(C.red, [x - Math.cos(a) * l, y + ay * .34, z - Math.sin(a) * l], [x + Math.cos(a) * l, y + ay * .34, z + Math.sin(a) * l], .0045);
    void e;
  }

  // Ribosomes at the membrane edge; varied placement keeps the original dotted accents.
  const dots = [[-.31, -.06], [-.28, .17], [-.16, -.22], [.02, -.24], [.28, -.12], [.31, .10], [.22, .20], [-.04, .23]];
  for (let i = 0; i < dots.length; i++) {
    const [dx, dz] = dots[i];
    const y = .443 + (i % 3) * .008;
    ellipsoid(C.gold, cx + dx * (rx / .36), y, cz + dz * (rz / .27), .010, .010, .010, 8, 4);
  }

  // One small front-facing membrane key sits on a rounded tab at the cell's edge.
  const tagZ = cz + rz * .79;
  b(C.cytoplasm, cx, .425, tagZ, .135, .045, .012, .009);
  stamp('membrane', cx, .425, tagZ + .007, .105, .034);
}

function table(row, frameColor) {
  // Original four corner feet, square posts, painted fascia and warm ivory tabletop.
  for (const x of [-.421, .421]) for (const z of [-.321, .321]) {
    b(C.foot, x, .0275, z, .084, .055, .084, .010);
    b(C.leg, x, .131, z, .041, .178, .041, .006);
    c(C.leg, x, .211, z, .028, .014, 'y', 8);
  }
  b(C.frame, 0, .250, 0, .950, .064, .750, .014);
  b(C.ivory, 0, .289, 0, .950, .012, .750, .003);

  // Fine top seam and four restrained fasteners echo the original clean frame.
  for (const x of [-.414, .414]) for (const z of [-.319, .319]) c(C.leg, x, .296, z, .007, .003, 'y', 8);
  stamp('title', 0, .250, .3757, .235, .046);
  // Printed classroom key on the customer-facing edge of the ivory top.
  stamp('exploration', -.285, .296, .285, .235, .036, 'up');
  void row;
  void frameColor;
}

function remoteStand() {
  // Original raised green support and gold connector, ending in the purple organelle.
  b(C.frame, .310, .395, -.255, .080, .200, .078, .014);
  b(C.frame, .310, .303, -.255, .105, .026, .102, .009);
  b(C.leg, .310, .500, -.255, .090, .018, .086, .008);
  roundedBox(C.brass, .100, .571, -.192, .400, .016, .014, .006, { seg: 1, res: .8, uv: 1 });
  ellipsoid(C.nucleus, .310, .575, -.255, .061, .050, .061, 14, 7);
  ellipsoid(C.nucleus, .288, .611, -.269, .022, .014, .024, 10, 5);
}

function tabletopOrganelles() {
  const items = [
    { x: -.348, z: .284, mat: C.nucleus, shape: 'round' },
    { x: -.080, z: .300, mat: C.teal, shape: 'round' },
    { x: .257, z: .270, mat: C.orange, shape: 'bean' },
  ];
  for (const item of items) {
    c(C.golgi, item.x, .316, item.z, .049, .040, 'y', 12);
    c(C.leg, item.x, .338, item.z, .038, .004, 'y', 10);
    if (item.shape === 'bean') ellipsoid(item.mat, item.x, .364, item.z, .041, .025, .029, 10, 5);
    else ellipsoid(item.mat, item.x, .364, item.z, .034, .030, .034, 12, 6);
    c(C.gold, item.x + .019, .387, item.z - .009, .006, .006, 'y', 8);
  }
}

export default async function make(row) {
  const variant = row.short.endsWith('-002') ? 1 : row.short.endsWith('-003') ? 2 : 0;
  const frameRGB = variant === 0 ? rgb.teal : variant === 1 ? rgb.green : rgb.blue;
  const frameColor = C.frame;
  table(row, frameColor);

  if (variant === 0) {
    cellBody(row, { rx: .360, rz: .270, top: .586, nucleusX: -.105, nucleusZ: .020 });
  } else if (variant === 1) {
    cellBody(row, { rx: .400, rz: .220, top: .625, nucleusX: .160, nucleusZ: .025 });
    remoteStand();
  } else {
    cellBody(row, { rx: .310, rz: .320, cz: -.035, top: .586, nucleusX: -.105, nucleusZ: -.015 });
    tabletopOrganelles();
  }

  const atlas = await labelAtlas();
  return {
    materials: [
      { name: 'Original cell-membrane pink', color: rgba(rgb.membrane) },
      { name: 'Original warm ivory cytoplasm', color: rgba(rgb.cytoplasm) },
      { name: 'Original charcoal foot pads', color: rgba(rgb.foot) },
      { name: 'Original dark blue table supports', color: rgba(rgb.leg) },
      { name: 'Original variant frame paint', color: rgba(frameRGB) },
      { name: 'Original orange mitochondria', color: rgba(rgb.orange) },
      { name: 'Original golden ribosomes', color: rgba(rgb.gold) },
      { name: 'Original red crista marks', color: rgba(rgb.red) },
      { name: 'Original purple nuclei', color: rgba(rgb.nucleus) },
      { name: 'Original blue Golgi apparatus', color: rgba(rgb.golgi) },
      { name: 'Original teal organelle detail', color: rgba(rgb.teal) },
      { name: 'Original warm ivory tabletop', color: rgba(rgb.ivory) },
      { name: 'Printed Korean science labels', texture: 0, color: [1, 1, 1, 1] },
      { name: 'Original metallic amber accessory, adapted for matte', color: rgba(rgb.brass) },
    ],
    textures: [atlas],
    bake: { strength: 0.12 },
  };
}

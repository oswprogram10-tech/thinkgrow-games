import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, brickTexture, metalTexture, glassTexture, drawing } from '../../style.mjs';

// Three open railway bays under the original barrel roof, with the narrow B-wing to the right.
const rgb = (c) => [...c.map((v) => v / 255), 1];
const ink = (c) => `rgb(${c.join(',')})`;
const soft = { seg: 1, res: 8 };

function quad(material, corners, normal, uv = 1, vertexNormals = null) {
  const positions = corners.flat();
  const a = corners[0], b = corners[1], c = corners[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((x, i) => x - a[i]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const reverse = cross.reduce((s, x, i) => s + x * normal[i], 0) < 0;
  const part = {
    material, positions,
    normals: vertexNormals ? vertexNormals.flat() : corners.flatMap(() => normal),
    uvs: corners.flatMap((p) => Math.abs(normal[2]) > 0.8 ? [p[0] / uv, p[1] / uv] : [p[0] / uv, p[2] / uv]),
    indices: reverse ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3],
    box: { min: [0, 1, 2].map((k) => Math.min(...corners.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...corners.map((p) => p[k]))) },
  };
  allParts().push(part);
  return part;
}

function atlas(material, x, y, z, w, h, facing, cell) {
  const p = decal(material, x, y, z, w, h, facing);
  const u0 = (cell % 2) / 2 + 0.003, u1 = u0 + 0.494;
  const v0 = Math.floor(cell / 2) / 4 + 0.003, v1 = v0 + 0.244;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

function local(x, y, z, facing, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: { '+z': 0, '+x': 90, '-z': 180, '-x': -90 }[facing], move: [x, y, z] });
}

export default async function make(row) {
  const materials = [], textures = [], M = {};
  const color = (name, value) => (M[name] = materials.push({ name, color: rgb(value) }) - 1);
  const tex = async (name, value) => {
    textures.push(await value);
    M[name] = materials.push({ name, texture: textures.length - 1 }) - 1;
  };
  await tex('Warm plaster', plasterTexture(P.cream, { size: 256, seed: 105 }));
  await tex('Clay brick plinth', brickTexture(P.clay, { size: 256, rows: 7, mortar: P.sand, seed: 105 }));
  await tex('Blue grey folded roof', metalTexture(P.navy, { size: 128, seed: 105 }));
  await tex('Opaque reflective glass', glassTexture({ tint: P.sky, curtain: P.ivory, size: 128, seed: 105 }));
  const cream = ink(P.ivory), teal = ink(P.teal), navy = ink(P.navy), charcoal = ink(P.charcoal);
  await tex('Railway maintenance sign', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">
    <rect width="512" height="128" rx="9" fill="${teal}"/>
    <rect x="5" y="5" width="502" height="118" rx="7" fill="none" stroke="${cream}" stroke-width="3"/>
    <g fill="${cream}"><rect x="20" y="24" width="44" height="66" rx="10"/><path d="M22 102 L32 88 M62 102 L52 88" stroke="${cream}" stroke-width="5"/></g>
    <rect x="27" y="33" width="30" height="23" rx="3" fill="${navy}"/><circle cx="31" cy="77" r="4" fill="${navy}"/><circle cx="53" cy="77" r="4" fill="${navy}"/>
    <text x="282" y="65" font-family="WenQuanYi Zen Hei" font-size="44" font-weight="bold" text-anchor="middle" fill="${cream}">철도 차량정비고</text>
    <text x="284" y="100" font-family="WenQuanYi Zen Hei" font-size="20" text-anchor="middle" fill="${cream}">B동 · 차량 점검 · 수리</text>
  </svg>`, 512, 128));
  const label = (cell, text, bg = P.ivory, fg = P.navy, size = 24) => {
    const x = (cell % 2) * 128, y = Math.floor(cell / 2) * 64;
    return `<g transform="translate(${x},${y})"><rect width="128" height="64" fill="${ink(bg)}"/><rect x="4" y="4" width="120" height="56" rx="4" fill="none" stroke="${ink(fg)}" stroke-width="2"/><text x="64" y="42" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" font-weight="bold" fill="${ink(fg)}">${text}</text></g>`;
  };
  await tex('Small labels and room details', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    ${label(0, '23-1', P.navy, P.ivory, 31)}${label(1, '정비사무실', P.ivory, P.teal, 21)}
    ${label(2, '01 점검', P.teal, P.ivory, 27)}${label(3, '02 수리', P.teal, P.ivory, 27)}
    ${label(4, '03 출고', P.teal, P.ivory, 27)}${label(5, '안전제일', P.butter, P.charcoal, 25)}
    <g transform="translate(0,192)"><rect width="128" height="64" fill="${navy}"/><rect x="9" y="7" width="42" height="28" fill="${ink(P.cream)}"/><path d="M15 28 L26 14 L36 24 L45 12 M16 31 H43" stroke="${teal}" fill="none" stroke-width="2"/><rect x="67" y="17" width="12" height="22" fill="${ink(P.peach)}"/><rect x="81" y="13" width="9" height="26" fill="${ink(P.sage)}"/><rect x="93" y="19" width="16" height="20" fill="${ink(P.butter)}"/><rect x="60" y="40" width="59" height="5" fill="${ink(WOODS.oak.base)}"/><rect x="14" y="48" width="67" height="7" fill="${ink(WOODS.oak.base)}"/><rect x="39" y="33" width="26" height="17" rx="2" fill="${charcoal}"/><rect x="42" y="36" width="20" height="11" fill="${ink(P.sky)}"/><path d="M4 0 L40 64 M13 0 L49 64" stroke="${ink(P.sky)}" stroke-opacity=".25" stroke-width="6"/></g>
    <g transform="translate(128,192)"><rect width="128" height="64" fill="${cream}"/><g stroke="${ink(P.warmGrey)}" stroke-width="3"><path d="M8 12 H42 M8 21 H42 M8 30 H42 M8 39 H42 M8 48 H42"/></g><circle cx="86" cy="32" r="25" fill="${navy}"/><circle cx="86" cy="32" r="21" fill="none" stroke="${ink(P.steel)}" stroke-width="2"/><path d="M86 13 Q105 24 87 31 Q110 34 94 47 Q80 47 85 33 Q64 41 67 25 Q74 18 84 30Z" fill="${ink(P.steel)}"/><circle cx="86" cy="32" r="4" fill="${cream}"/></g>
  </svg>`, 256, 256));
  for (const [name, c] of Object.entries({ ivory: P.ivory, mint: P.mint, teal: P.teal, navy: P.navy, sage: P.sage, sand: P.sand, concrete: P.warmGrey, steel: P.steel, charcoal: P.charcoal, butter: P.butter, brass: P.brass, peach: P.peach, clay: P.clay, oak: WOODS.oak.base })) color(name, c);
  const WALL = M['Warm plaster'], BRICK = M['Clay brick plinth'], ROOF = M['Blue grey folded roof'];
  const GLASS = M['Opaque reflective glass'], SIGN = M['Railway maintenance sign'], LABEL = M['Small labels and room details'];
  const cx = -0.7, half = 3.9424, z0 = -row.d / 2, z1 = 3.5636, eave = 3.83;
  const roofPoint = (t, z, offset = 0) => [cx + half * Math.sin(t), eave + 0.899 * Math.cos(t) + offset, z];
  const roofNormal = (t) => {
    const n = [Math.sin(t) / half, Math.cos(t) / 0.899, 0], len = Math.hypot(...n);
    return n.map((v) => v / len);
  };
  // The original broad, shallow barrel is retained; the applied seams sit flush on the roof skin.
  for (let i = 0; i < 24; i++) {
    const t0 = -Math.PI / 2 + Math.PI * i / 24, t1 = -Math.PI / 2 + Math.PI * (i + 1) / 24;
    const n0 = roofNormal(t0), n1 = roofNormal(t1);
    for (let j = 0; j < 2; j++) {
      const a = z0 + (z1 - z0) * j / 2, b = z0 + (z1 - z0) * (j + 1) / 2;
      quad(ROOF, [roofPoint(t0, a), roofPoint(t1, a), roofPoint(t1, b), roofPoint(t0, b)], [0, 1, 0], 2, [n0, n1, n1, n0]);
    }
    quad(M.ivory, [roofPoint(t0, z0, -0.075), roofPoint(t1, z0, -0.075), roofPoint(t1, z1, -0.075), roofPoint(t0, z1, -0.075)], [0, -1, 0]);
    for (const [z, normal] of [[z0, [0, 0, -1]], [z1, [0, 0, 1]]]) {
      const a = roofPoint(t0, z), b = roofPoint(t1, z);
      quad(WALL, [[a[0], eave - 0.07, z], [b[0], eave - 0.07, z], b, a], normal, 2);
      quad(M.ivory, [roofPoint(t0, z, -0.08), roofPoint(t1, z, -0.08), b, a], normal);
    }
    for (const z of [-3.52, -2.12, -0.72, 0.68, 2.08, 3.48]) quad(M.teal, [roofPoint(t0, z - 0.018, 0.001), roofPoint(t1, z - 0.018, 0.001), roofPoint(t1, z + 0.018, 0.001), roofPoint(t0, z + 0.018, 0.001)], [0, 1, 0], 1, [n0, n1, n1, n0]);
  }

  // Hollow working hall: grounded slab, masonry lower courses, plaster above.
  box(M.concrete, cx, 0.09, -0.065, 7.5848, 0.18, 6.9572, { uv: 2 });
  box(WALL, cx, 2.005, -3.4836, 7.5848, 3.65, 0.15, { uv: 2, res: 1.3 });
  for (const x of [-4.4124, 3.0124]) {
    box(WALL, x, 2.005, -0.065, 0.16, 3.65, 6.9572, { uv: 2, res: 1.3 });
    box(BRICK, x, 0.37, -0.065, 0.19, 0.38, 6.9572, { uv: 1.5 });
  }
  box(BRICK, cx, 0.37, -3.5, 7.5848, 0.38, 0.19, { uv: 1.5 });
  for (const x of [-4.4924, -1.9641, 0.5641, 3.0924]) {
    roundedBox(M.ivory, x, 2.005, 3.3436, 0.19, 3.65, 0.21, 0.025, soft);
    box(BRICK, x, 0.38, 3.3436, 0.28, 0.4, 0.27, { uv: 1.5 });
    box(M.teal, x, 0.65, 3.46, 0.2, 0.09, 0.025);
  }
  box(WALL, cx, 3.64, 3.3686, 7.76, 0.38, 0.22, { uv: 2 });
  for (const x of [-3.2283, -0.7, 1.8283]) for (const y of [3.43, 3.54, 3.65]) box(M.teal, x, y, 3.4986, 2.28, 0.055, 0.06);
  roundedBox(M.ivory, cx, 4.035, row.d / 2 - 0.077, 4.05, 0.67, 0.15, 0.035, soft);
  const signFace = quad(SIGN, [[cx - 1.96, 3.74, row.d / 2], [cx + 1.96, 3.74, row.d / 2], [cx + 1.96, 4.33, row.d / 2], [cx - 1.96, 4.33, row.d / 2]], [0, 0, 1]);
  signFace.uvs = [0, 1, 1, 1, 1, 0, 0, 0];

  // Shallow inspection channels, sleepers and steel rails continue all the way into each open bay.
  for (const [bay, x] of [-3.2283, -0.7, 1.8283].entries()) {
    box(M.charcoal, x, 0.182, -0.15, 0.7, 0.008, 5.9);
    for (const side of [-1, 1]) {
      box(M.butter, x + side * 0.385, 0.19, -0.15, 0.035, 0.015, 5.9);
      box(M.steel, x + side * 0.53, 0.229, -0.065, 0.058, 0.058, 6.8);
    }
    for (const z of [-2.95, -2.0, -1.05, -0.1, 0.85, 1.8, 2.75]) box(M.oak, x, 0.19, z, 1.35, 0.022, 0.13);
    box(M.teal, x, 3.225, 3.39, 0.88, 0.26, 0.07);
    box(M.teal, x, 3.4, 3.39, 0.065, 0.16, 0.06);
    atlas(LABEL, x, 3.225, 3.426, 0.83, 0.235, '+z', bay + 2);
    // Rear workbench and steel cupboards, visible through the bays.
    box(M.teal, x, 0.64, -2.91, 1.6, 0.9, 0.43);
    box(M.oak, x, 1.12, -2.89, 1.72, 0.08, 0.53);
    for (const sx of [-0.4, 0.4]) {
      box(M.mint, x + sx, 0.65, -2.685, 0.73, 0.78, 0.018);
      box(M.brass, x + sx + 0.23, 0.7, -2.662, 0.035, 0.16, 0.035);
    }
    box(M.sand, x, 1.69, -3.354, 1.55, 0.72, 0.055);
    for (const [j, h] of [0.3, 0.42].entries()) {
      box(M.steel, x - 0.34 + j * 0.68, 1.69, -3.308, 0.045, h, 0.035);
      box(M.charcoal, x - 0.34 + j * 0.68, 1.47, -3.297, 0.09, 0.13, 0.04);
    }
    box(M.ivory, x, 3.38, 0.2, 0.98, 0.065, 0.15);
    for (const z of [0.13, 0.27]) box(M.butter, x, 3.342, z, 0.85, 0.015, 0.025);
    for (const sx of [-0.35, 0.35]) {
      const top = eave + 0.899 * Math.sqrt(1 - ((x + sx - cx) / half) ** 2) - 0.06;
      box(M.steel, x + sx, (top + 3.41) / 2, 0.2, 0.018, top - 3.41, 0.018);
    }
  }

  function window(x, y, z, w, h, facing, room = false) {
    local(x, y, z, facing, () => {
      box(M.teal, 0, 0, 0, w + 0.15, h + 0.15, 0.08);
      decal(GLASS, 0, 0, 0.041, w, h, '+z');
      if (room) atlas(LABEL, 0, -h * 0.18, 0.043, w * 0.91, h * 0.52, '+z', 6);
      for (const sx of [-1, 1]) box(M.ivory, sx * (w / 2 + 0.018), 0, 0.068, 0.06, h + 0.1, 0.07);
      for (const sy of [-1, 1]) box(M.ivory, 0, sy * (h / 2 + 0.018), 0.068, w + 0.1, 0.06, 0.07);
      box(M.ivory, 0, 0, 0.078, 0.045, h, 0.05);
      decal(M.ivory, 0, h * 0.13, 0.105, w, 0.035, '+z');
      box(M.ivory, 0, -h / 2 - 0.08, 0.04, w + 0.24, 0.1, 0.18);
    });
  }
  for (const z of [-2.35, -0.73, 0.89, 2.45]) window(-4.4974, 2.58, z, 1.03, 0.78, '-x');
  for (const x of [-3.21, -0.7, 1.81]) window(x, 2.68, -3.5626, 1.55, 0.8, '-z');
  for (const x of [-4.3, -1.96, 0.56, 2.95]) box(M.ivory, x, 1.9, -3.575, 0.11, 3.44, 0.085);
  box(M.ivory, -0.7, 1.38, -3.59, 1.22, 0.48, 0.055);
  atlas(LABEL, -0.7, 1.38, -3.619, 1.13, 0.4, '-z', 5);
  box(M.teal, 1.85, 1.36, -3.593, 1.1, 0.57, 0.065);
  for (let i = 0; i < 5; i++) box(M.ivory, 1.85, 1.14 + i * 0.105, -3.636, 0.98, 0.045, 0.035);

  // Original low right-hand office, including the catalog's offset entrance plane.
  const ex = row.entrance.x, ez = row.entrance.z;
  box(M.concrete, ex, 0.09, -0.065, 1.55, 0.18, 5.3679);
  box(WALL, ex, 1.28, -0.065, 1.4, 2.2, 5.2179, { uv: 1.7, res: 1.3 });
  box(BRICK, 4.4024, 0.37, -0.065, 0.08, 0.38, 5.2179, { uv: 1.5 });
  box(BRICK, ex, 0.37, 2.566, 1.4, 0.38, 0.07, { uv: 1.5 });
  roundedBox(ROOF, ex, 2.445, -0.065, 1.8, 0.13, 5.6179, 0.025, soft);
  for (const x of [2.7924, row.w / 2 - 0.05]) box(M.ivory, x, 2.52, -0.065, 0.1, 0.28, 5.6179);
  for (const z of [-2.874, 2.74395]) box(M.ivory, ex, 2.52, z, 1.8, 0.28, 0.1);
  for (const z of [-1.474, 1.344]) window(4.4149, 1.41, z, 0.88, 0.87, '+x', true);
  window(ex, 1.46, -2.729, 0.94, 0.77, '-z', true);

  // Staff entrance, threshold, two grounded steps, brass push bar and shaded porch light.
  roundedBox(M.ivory, ex, 1.2, ez - 0.09, 0.98, 2.12, 0.13, 0.025, soft);
  box(M.teal, ex, 1.19, ez - 0.025, 0.8, 2.02, 0.05);
  decal(GLASS, ex, 1.57, ez + 0.001, 0.6, 0.86, '+z');
  box(M.ivory, ex, 1.13, ez + 0.016, 0.68, 0.055, 0.04);
  for (const x of [ex - 0.32, ex + 0.32]) box(M.mint, x, 1.57, ez + 0.017, 0.04, 0.92, 0.04);
  for (const x of [ex - 0.22, ex, ex + 0.22]) decal(M.mint, x, 0.65, ez + 0.014, 0.025, 0.7, '+z');
  for (const x of [ex - 0.24, ex + 0.24]) box(M.brass, x, 1.035, ez + 0.039, 0.035, 0.045, 0.07);
  box(M.brass, ex, 1.035, ez + 0.076, 0.54, 0.045, 0.035);
  box(M.concrete, ex, 0.09, ez + 0.17, 1.2, 0.18, 0.43);
  box(M.sand, ex, 0.045, ez + 0.42, 1.32, 0.09, 0.24);
  box(M.ivory, ex, 2.27, ez + 0.015, 0.93, 0.23, 0.06);
  atlas(LABEL, ex, 2.27, ez + 0.047, 0.87, 0.2, '+z', 1);
  box(M.navy, 4.29, 1.7, ez - 0.035, 0.28, 0.17, 0.05);
  atlas(LABEL, 4.29, 1.7, ez - 0.008, 0.25, 0.135, '+z', 0);
  box(M.teal, ex, 2.445, ez + 0.17, 1.55, 0.09, 0.67);
  for (let i = 0; i < 6; i++) box(i % 2 ? M.ivory : M.mint, ex - 0.635 + i * 0.254, 2.496, ez + 0.17, 0.254, 0.015, 0.62);
  for (const x of [ex - 0.6, ex + 0.6]) {
    const p = box(M.teal, x, 2.31, ez + 0.065, 0.035, 0.035, 0.39);
    transform(p, { rotX: -35, about: [x, 2.31, ez + 0.065] });
  }
  box(M.charcoal, 4.28, 2.11, ez - 0.02, 0.17, 0.25, 0.12);
  roundedBox(M.butter, 4.28, 2.12, ez + 0.05, 0.125, 0.16, 0.055, 0.018, soft);
  box(M.teal, 4.28, 2.245, ez + 0.045, 0.22, 0.045, 0.18);

  // Gutters, their downpipes and wall clamps all remain inside the supplied outline.
  for (const x of [-4.56, 3.16]) box(M.teal, x, 3.775, -0.065, 0.12, 0.11, 7.1);
  for (const [x, z, top] of [[-4.565, -3.34, 3.8], [4.56, -2.64, 2.59]]) {
    cylinder(M.teal, x, (top + 0.16) / 2, z, 0.036, top - 0.16, { seg: 8, res: 6, caps: false });
    for (const y of [0.55, 1.5, top - 0.35]) box(M.steel, x, y, z, 0.09, 0.045, 0.09);
    box(M.teal, x, 0.14, z + 0.055, 0.072, 0.072, 0.16);
  }
  // Office roof water tank and a low mushroom exhaust on the main roof's shoulder.
  for (const x of [3.53, 4.01]) box(M.charcoal, x, 2.555, -1.86, 0.085, 0.09, 0.66);
  cylinder(M.sage, 3.77, 2.92, -1.86, 0.34, 0.64, { seg: 12, res: 6 });
  for (const y of [2.64, 3.19]) cylinder(M.ivory, 3.77, y, -1.86, 0.354, 0.04, { seg: 12, res: 6 });
  cylinder(M.ivory, 3.77, 3.259, -1.86, 0.18, 0.04, { seg: 12, res: 6 });
  cylinder(M.teal, 4.17, 2.875, -1.86, 0.027, 0.75, { seg: 8, res: 6, caps: false });
  box(M.teal, 3.99, 3.235, -1.86, 0.36, 0.05, 0.05);
  cylinder(M.steel, 2.08, 4.51, -2.31, 0.13, 0.26, { seg: 10, res: 6, caps: false });
  cylinder(M.teal, 2.08, 4.665, -2.31, 0.22, 0.07, { seg: 10, res: 6 });

  // Bracket-mounted outdoor AC with an opaque printed fan and intake grille.
  for (const z of [-0.5, 0.12]) box(M.steel, 4.48, 1.76, z, 0.22, 0.08, 0.07);
  box(M.ivory, 4.49, 2.03, -0.19, 0.24, 0.47, 0.81);
  atlas(LABEL, 4.612, 2.03, -0.19, 0.75, 0.42, '+x', 7);
  box(M.ivory, 4.5, 1.5, -0.61, 0.055, 0.73, 0.055);

  // A rolling tool chest stands on the walkway beside the right inspection lane.
  for (const x of [0.67, 1.13]) for (const z of [2.2, 2.59]) cylinder(M.charcoal, x, 0.25, z, 0.07, 0.06, { axis: 'x', seg: 8, res: 6 });
  roundedBox(M.peach, 0.9, 0.61, 2.4, 0.64, 0.58, 0.51, 0.025, soft);
  box(M.oak, 0.9, 0.935, 2.4, 0.7, 0.07, 0.56);
  for (const y of [0.44, 0.62, 0.8]) {
    box(M.clay, 0.9, y, 2.662, 0.52, 0.02, 0.018);
    box(M.steel, 0.9, y + 0.055, 2.677, 0.25, 0.025, 0.035);
  }
  // A slim rest bench against the office side and two sorted bins behind it.
  for (const z of [0.96, 1.68]) box(M.charcoal, 4.47, 0.24, z, 0.23, 0.48, 0.065);
  for (const x of [4.3799, 4.4899, 4.5999]) box(M.oak, x, 0.49, 1.32, 0.085, 0.055, 0.98);
  for (const z of [0.96, 1.68]) box(M.teal, 4.36, 0.67, z, 0.04, 0.4, 0.045);
  for (const y of [0.68, 0.82]) box(M.oak, 4.38, y, 1.32, 0.05, 0.08, 1.0);
  for (const [x, mat] of [[3.36, M.sage], [3.87, M.teal]]) {
    box(mat, x, 0.32, -3.13, 0.39, 0.64, 0.42);
    box(M.ivory, x, 0.65, -3.13, 0.43, 0.07, 0.46);
    box(M.charcoal, x, 0.45, -3.345, 0.18, 0.08, 0.018);
  }
  // Grounded planter beside the staff steps, deliberately clear of the door path.
  cylinder(M.clay, 4.35, 0.18, 3.3, 0.18, 0.36, { seg: 8, res: 6 });
  cylinder(M.sand, 4.35, 0.35, 3.3, 0.195, 0.06, { seg: 8, res: 6 });
  for (const [x, y, z, r, mat] of [[4.29, 0.5, 3.3, 0.2, M.sage], [4.43, 0.6, 3.27, 0.17, M.mint], [4.31, 0.71, 3.34, 0.14, M.sage]]) roundedBox(mat, x, y, z, r * 1.6, r * 1.6, r * 1.6, r * 0.65, soft);
  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.45 } };
}

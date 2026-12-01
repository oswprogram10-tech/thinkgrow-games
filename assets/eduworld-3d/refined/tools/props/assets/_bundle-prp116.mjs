// Mission placement pads and hand-held exploration tools. Original colour assignments are
// retained per asset; small Korean labels and hardware add a finished, classroom-ready read.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing } from '../../style.mjs';

const SOURCE = {
  blueGrey: [188, 208, 208], ivory: [255, 239, 188], green: [55, 121, 80], teal: [42, 154, 159],
  wood: [149, 80, 32], gold: [179, 119, 38], slate: [85, 104, 121],
};
const rgba = c => [...c.map(v => v / 255), 1];
const M = { blueGrey: 0, ivory: 1, green: 2, teal: 3, wood: 4, gold: 5, slate: 6, steel: 7, dark: 8, print: 9, glass: 10 };

function rb(mat, x, y, z, w, h, d, r = 0.004, options = {}) {
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 0.16, uv: 0.5, ...options });
}
function cyl(mat, x, y, z, radius, length, axis = 'y', options = {}) {
  return cylinder(mat, x, y, z, radius, length, { axis, seg: 12, res: 0.12, uv: 0.35, ...options });
}
function link(mat, a, b, radius, seg = 8) {
  const v = b.map((n, i) => n - a[i]), length = Math.hypot(...v);
  if (length < 1e-5) return;
  const part = cyl(mat, 0, 0, 0, radius, length, 'y', { seg, res: length + 1 });
  return transform(part, {
    rotX: Math.asin(v[2] / length) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI,
    move: a.map((n, i) => (n + b[i]) / 2),
  });
}

// A softly rounded wire hoop, with its plane in XY (axis z) or XZ (axis y).
function torus(mat, x, y, z, major, tube, axis = 'z', around = 32, section = 8, verticalScale = 1) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i <= around; i++) {
    const a = i / around * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    for (let j = 0; j <= section; j++) {
      const t = j / section * Math.PI * 2, ct = Math.cos(t), st = Math.sin(t), rr = major + tube * ct;
      if (axis === 'z') {
        positions.push(x + rr * ca, y + rr * sa, z + tube * st);
        normals.push(ct * ca, ct * sa, st);
      } else {
        positions.push(x + rr * ca, y + tube * verticalScale * st, z - rr * sa);
        const ny = st / verticalScale, len = Math.hypot(ct, ny);
        normals.push(ct * ca / len, ny / len, -ct * sa / len);
      }
      uvs.push(i / around, j / section);
    }
  }
  const row = section + 1;
  for (let i = 0; i < around; i++) for (let j = 0; j < section; j++) {
    const a = i * row + j, b = a + row;
    indices.push(a, b, b + 1, a, b + 1, a + 1);
  }
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  const part = { material: mat, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

const CELLS = {
  place: [0, 0], sort: [256, 0], assembly: [0, 170], magnifier: [256, 170], shovel: [0, 340], net: [256, 340],
};
async function labelAtlas() {
  const labels = [
    ['놓기', '차례대로 놓아요', '01', '#49a6a8'], ['분류', '비슷한 것을 모아요', '02', '#55936a'],
    ['조립', '순서를 맞춰요', '03', '#a17937'], ['관찰', '돋보기  ·  2×', '04', '#b37726'],
    ['작은 삽', '흙을 살펴봐요', '05', '#596d7a'], ['채집망', '살살 담아봐요', '06', '#596d7a'],
  ];
  const cells = labels.map(([title, sub, no, accent], i) => {
    const [x, y] = Object.values(CELLS)[i];
    let icon = '';
    if (i === 0) icon = `<circle cx="${x + 43}" cy="${y + 65}" r="22" fill="none" stroke="${accent}" stroke-width="5"/><circle cx="${x + 43}" cy="${y + 65}" r="9" fill="${accent}"/>`;
    if (i === 1) icon = `<rect x="${x + 24}" y="${y + 48}" width="13" height="35" rx="3" fill="${accent}"/><rect x="${x + 42}" y="${y + 48}" width="13" height="35" rx="3" fill="#9cc786"/><rect x="${x + 60}" y="${y + 48}" width="13" height="35" rx="3" fill="#e4c979"/>`;
    if (i === 2) icon = `<path d="M${x + 24} ${y + 80}l20 -34 20 34z" fill="none" stroke="${accent}" stroke-width="5"/><circle cx="${x + 44}" cy="${y + 68}" r="6" fill="${accent}"/>`;
    if (i === 3) icon = `<circle cx="${x + 42}" cy="${y + 62}" r="20" fill="none" stroke="${accent}" stroke-width="6"/><path d="M${x + 57} ${y + 78}l17 17" stroke="#955f25" stroke-width="7" stroke-linecap="round"/>`;
    if (i === 4) icon = `<path d="M${x + 35} ${y + 47}v27l-15 16h49L54 74V47" fill="none" stroke="${accent}" stroke-width="6" stroke-linejoin="round"/><path d="M${x + 33} ${y + 87}h37" stroke="${accent}" stroke-width="4"/>`;
    if (i === 5) icon = `<circle cx="${x + 43}" cy="${y + 63}" r="21" fill="none" stroke="${accent}" stroke-width="5"/><path d="M${x + 43} ${y + 83}v30" stroke="#955f25" stroke-width="5"/><path d="M${x + 26} ${y + 49}h34M${x + 24} ${y + 61}h38M${x + 26} ${y + 73}h34" stroke="#d4c8a9" stroke-width="2"/>`;
    return `<g><rect x="${x + 8}" y="${y + 8}" width="240" height="154" rx="19" fill="#fff5d9" stroke="${accent}" stroke-width="3"/><rect x="${x + 18}" y="${y + 18}" width="7" height="134" rx="3" fill="${accent}"/>${icon}<text x="${x + 91}" y="${y + 76}" font-family="WenQuanYi Zen Hei, sans-serif" font-size="39" font-weight="bold" fill="#394951">${title}</text><text x="${x + 92}" y="${y + 112}" font-family="WenQuanYi Zen Hei, sans-serif" font-size="17" fill="#5d5144">${sub}</text><text x="${x + 226}" y="${y + 142}" text-anchor="end" font-family="sans-serif" font-size="11" letter-spacing="2" fill="#80745f">MISSION  ${no}</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#fffaf0"/>${cells}</svg>`, 512, 512);
}
function stamp(key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v] = CELLS[key], pad = 12;
  const u0 = (u + pad) / 512, u1 = (u + 256 - pad) / 512, v0 = (v + pad) / 512, v1 = (v + 170 - pad) / 512;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

function screwsOnTop(mat, x, y, z, radius = 0.008) {
  cyl(mat, x, y, z, radius, 0.003, 'y', { seg: 8, res: 0.01 });
  link(M.steel, [x - radius * 0.48, y + 0.0018, z], [x + radius * 0.48, y + 0.0018, z], 0.00075, 6);
}

function flatDisc(mat, x, y, z, radius, height, segments = 48) {
  const positions = [], normals = [], uvs = [], indices = [], bottom = y - height / 2, top = y + height / 2;
  const addFace = (yy, up) => {
    const base = positions.length / 3;
    positions.push(x, yy, z); normals.push(0, up ? 1 : -1, 0); uvs.push(0.5, 0.5);
    for (let i = 0; i < segments; i++) {
      const a = i / segments * Math.PI * 2, px = Math.cos(a), pz = Math.sin(a);
      positions.push(x + radius * px, yy, z + radius * pz); normals.push(0, up ? 1 : -1, 0); uvs.push(0.5 + px * 0.5, 0.5 + pz * 0.5);
    }
    for (let i = 0; i < segments; i++) {
      const cur = base + 1 + i, next = base + 1 + (i + 1) % segments;
      indices.push(base, ...(up ? [next, cur] : [cur, next]));
    }
  };
  addFace(top, true); addFace(bottom, false);
  const sideBase = positions.length / 3;
  for (let i = 0; i < segments; i++) {
    const a0 = i / segments * Math.PI * 2, a1 = (i + 1) / segments * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    for (const [px, py, pz, nx, nz] of [
      [c0, bottom, s0, c0, s0], [c0, top, s0, c0, s0],
      [c1, top, s1, c1, s1], [c1, bottom, s1, c1, s1],
    ]) {
      positions.push(x + radius * px, py, z + radius * pz); normals.push(nx, 0, nz); uvs.push(i / segments, (py - bottom) / height);
    }
    const b = sideBase + i * 4;
    indices.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [x - radius, bottom, z - radius], max: [x + radius, top, z + radius] } });
}

function placementRound() {
  // The original is a low, round pale mint-white disc, not a square plate. Keep the
  // broad teal rim visibly thick and leave the target centre open and light.
  flatDisc(M.blueGrey, 0, 0.0125, 0, 0.420, 0.025, 48);
  // A 60 mm band (7.1% of the disc diameter), retaining the source outer radius
  // and raised 18-44 mm profile. The width grows inward, keeping the pale edge.
  torus(M.teal, 0, 0.031, 0, 0.355, 0.030, 'y', 48, 8, 0.4333333);
  // Alignment marks, fixing screws, an edge index and short printed instructions.
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, r0 = 0.291, r1 = 0.315;
    link(M.steel, [r0 * Math.cos(a), 0.0258, r0 * Math.sin(a)], [r1 * Math.cos(a), 0.0258, r1 * Math.sin(a)], 0.0021, 6);
  }
  for (const [x, z] of [[-0.395, 0], [0.395, 0], [0, -0.395], [0, 0.395]]) screwsOnTop(M.steel, x, 0.0255, z, 0.009);
  // A subtle teal crosshair stays inside the original open target; no dark centre patch.
  link(M.teal, [-0.056, 0.0258, 0], [-0.020, 0.0258, 0], 0.0015, 6);
  link(M.teal, [0.020, 0.0258, 0], [0.056, 0.0258, 0], 0.0015, 6);
  link(M.teal, [0, 0.0258, -0.056], [0, 0.0258, -0.020], 0.0015, 6);
  link(M.teal, [0, 0.0258, 0.020], [0, 0.0258, 0.056], 0.0015, 6);
  cyl(M.teal, 0, 0.0258, 0, 0.006, 0.001, 'y', { seg: 8, res: 0.01 });
}

function placementSort() {
  for (const x of [-0.71, 0.71]) for (const z of [-0.245, 0.245]) rb(M.dark, x, 0.003, z, 0.065, 0.006, 0.055, 0.008);
  rb(M.ivory, 0, 0.028, 0, 1.65, 0.044, 0.65, 0.025, { seg: 2, res: 0.24 });
  const centers = [-0.55, 0, 0.55];
  for (let i = 0; i < centers.length; i++) {
    const x = centers[i];
    rb(M.green, x, 0.056, 0, 0.47, 0.012, 0.50, 0.012, { seg: 2, res: 0.18 });
    // Flush printed prompts, two fine corner marks, and a raised locator dot keep each tray legible.
    stamp('sort', x, 0.06201, -0.154, 0.175, 0.050, 'up');
    for (const sx of [-1, 1]) link(M.ivory, [x + sx * 0.175, 0.0614, 0.155], [x + sx * 0.175, 0.0614, 0.180], 0.0015, 6);
    cyl(M.ivory, x, 0.0614, 0.145, 0.006, 0.0012, 'y', { seg: 8, res: 0.01 });
  }
  for (const x of [-0.79, -0.28, 0.28, 0.79]) screwsOnTop(M.steel, x, 0.0505, 0.299, 0.008);
  // A narrow front legend follows the original pale base rather than repainting its panels.
  stamp('sort', 0, 0.025, 0.325, 0.22, 0.035, '+z');
  for (const x of [-0.275, 0.275]) rb(M.blueGrey, x, 0.025, 0.326, 0.012, 0.036, 0.008, 0.003);
}

function placementAssembly() {
  rb(M.blueGrey, 0, 0.015, 0, 1.10, 0.030, 1.10, 0.028, { seg: 2, res: 0.22 });
  const offsets = [-0.25, 0.25];
  let index = 0;
  for (const x of offsets) for (const z of offsets) {
    rb(M.ivory, x, 0.0675, z, 0.39, 0.075, 0.39, 0.024, { seg: 2, res: 0.16 });
    stamp('assembly', x, 0.10501, z, 0.16, 0.107, 'up');
    // Fine locating studs sit just inside each tile's footprint.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      cyl(M.steel, x + sx * 0.151, 0.104, z + sz * 0.151, 0.005, 0.0016, 'y', { seg: 8, res: 0.01 });
    }
    index++;
  }
  for (const x of [-0.46, 0.46]) for (const z of [-0.46, 0.46]) screwsOnTop(M.steel, x, 0.0308, z, 0.011);
  // A small double seam on the front rim makes the low work board read as a built tray.
  for (const y of [0.009, 0.016]) link(M.ivory, [-0.36, y, 0.5501], [0.36, y, 0.5501], 0.0014, 6);
  stamp('assembly', 0, 0.015, 0.550, 0.25, 0.020, '+z');
}

function magnifyingGlass() {
  // Original brown handle and gold hoop retain their source colours and upright layout.
  rb(M.wood, 0, 0.145, 0, 0.055, 0.29, 0.055, 0.011, { seg: 2, res: 0.12 });
  for (const y of [0.054, 0.073, 0.092]) rb(M.gold, 0, y, 0.0269, 0.045, 0.0022, 0.0012, 0.0005);
  torus(M.gold, 0, 0.45, 0, 0.160, 0.0215, 'z', 40, 10);
  // Leave the aperture genuinely open, as on the source tool, so it reads as clear glass.
  // A soft wood neck, two ferrule bands, four rivets and a tiny use label.
  rb(M.wood, 0, 0.286, 0, 0.052, 0.027, 0.050, 0.008);
  for (const z of [-0.014, 0.014]) cyl(M.gold, 0, 0.294, z, 0.004, 0.005, 'z', { seg: 8, res: 0.01 });
  for (const a of [Math.PI / 4, 3 * Math.PI / 4, 5 * Math.PI / 4, 7 * Math.PI / 4]) {
    cyl(M.steel, 0.160 * Math.cos(a), 0.45 + 0.160 * Math.sin(a), 0.019, 0.0042, 0.004, 'z', { seg: 8, res: 0.01 });
  }
  stamp('magnifier', 0, 0.142, 0.0275, 0.052, 0.076, '+z');
}

function extrudedBlade(mat, outline, z0, z1) {
  const positions = [], normals = [], uvs = [], indices = [], n = outline.length;
  const back = [...outline].reverse();
  for (const [z, normal, poly] of [[z1, [0, 0, 1], outline], [z0, [0, 0, -1], back]]) {
    const base = positions.length / 3;
    for (const [x, y] of poly) { positions.push(x, y, z); normals.push(...normal); uvs.push(x * 8 + 0.5, y * 8); }
    for (let i = 1; i < n - 1; i++) indices.push(base, base + i, base + i + 1);
  }
  for (let i = 0; i < n; i++) {
    const a = outline[i], b = outline[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const base = positions.length / 3, no = [dy / l, -dx / l, 0];
    for (const [x, y, z] of [[a[0], a[1], z1], [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1]]) {
      positions.push(x, y, z); normals.push(...no); uvs.push(x * 8 + 0.5, y * 8);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const xs = positions.filter((_, i) => i % 3 === 0), ys = positions.filter((_, i) => i % 3 === 1), zs = positions.filter((_, i) => i % 3 === 2);
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [Math.min(...xs), Math.min(...ys), Math.min(...zs)], max: [Math.max(...xs), Math.max(...ys), Math.max(...zs)] } });
}

function handShovel() {
  // Tapered slate blade, long brown shaft and the original small loop grip.
  extrudedBlade(M.slate, [[-0.065, 0], [0.065, 0], [0.090, 0.055], [0.043, 0.22], [-0.043, 0.22], [-0.090, 0.055]], -0.025, 0.025);
  cyl(M.wood, 0, 0.385, 0, 0.018, 0.53, 'y', { seg: 12, bevel: 0.002, res: 0.35 });
  torus(M.wood, 0, 0.67, 0, 0.066, 0.017, 'z', 32, 8);
  // Grip rings, shaft ferrules, blade ribs and bright rivets are compactly fitted to the tool.
  for (const y of [0.575, 0.592, 0.609]) cyl(M.wood, 0, y, 0, 0.016, 0.003, 'y', { seg: 12, res: 0.01 });
  cyl(M.steel, 0, 0.158, 0, 0.020, 0.031, 'y', { seg: 12, bevel: 0.002, res: 0.01 });
  link(M.steel, [-0.004, 0.025, 0.0225], [-0.004, 0.198, 0.0225], 0.0022, 6);
  link(M.steel, [-0.052, 0.142, 0.0225], [-0.023, 0.142, 0.0225], 0.0016, 6);
  link(M.steel, [0.023, 0.142, 0.0225], [0.052, 0.142, 0.0225], 0.0016, 6);
  for (const x of [-0.055, 0.055]) cyl(M.gold, x, 0.080, 0.0235, 0.0053, 0.003, 'z', { seg: 8, res: 0.01 });
  stamp('shovel', 0, 0.096, 0.025, 0.075, 0.050, '+z');
  // Soft end cap and narrow collar seams make the handle easy to read at miniature scale.
  cyl(M.gold, 0, 0.656, 0, 0.020, 0.008, 'y', { seg: 12, res: 0.01 });
  cyl(M.wood, 0, 0.748, 0, 0.0045, 0.003, 'y', { seg: 8, res: 0.01 });
}

function handNet() {
  // Original warm wooden pole, slate hoop and ivory grid stay on the same parts.
  rb(M.wood, 0, 0.275, 0, 0.036, 0.55, 0.036, 0.009, { seg: 2, res: 0.15 });
  torus(M.slate, 0, 0.74, 0, 0.198, 0.0176, 'z', 40, 10);
  // Fine, taut crossing cords on both faces; endpoints are clipped to the inside of the hoop.
  const r = 0.177, offsets = [-0.15, -0.10, -0.05, 0, 0.05, 0.10, 0.15];
  for (const side of [-1, 1]) {
    const z = side * 0.004;
    for (const x of offsets) {
      const dy = Math.sqrt(Math.max(0, r * r - x * x));
      link(M.ivory, [x, 0.74 - dy, z], [x, 0.74 + dy, z], 0.00145, 6);
    }
    for (const y of offsets) {
      const dx = Math.sqrt(Math.max(0, r * r - y * y));
      link(M.ivory, [-dx, 0.74 + y, z], [dx, 0.74 + y, z], 0.00145, 6);
    }
  }
  // Ferrule and padded grip, small hoop fasteners, a maker's tab and restrained tie knots.
  rb(M.wood, 0, 0.125, 0, 0.037, 0.15, 0.037, 0.009);
  for (const y of [0.055, 0.068, 0.081]) rb(M.wood, 0, y, 0.0187, 0.031, 0.002, 0.001, 0.0005);
  cyl(M.steel, 0, 0.544, 0, 0.023, 0.027, 'y', { seg: 12, bevel: 0.002, res: 0.01 });
  for (const a of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) {
    cyl(M.steel, 0.198 * Math.cos(a), 0.74 + 0.198 * Math.sin(a), 0.014, 0.0044, 0.004, 'z', { seg: 8, res: 0.01 });
  }
  torus(M.ivory, 0, 0.74, 0.003, 0.179, 0.0011, 'z', 40, 6);
  for (const [x, y] of [[-0.05, 0.69], [0.05, 0.69], [-0.05, 0.79], [0.05, 0.79]]) {
    cyl(M.ivory, x, y, 0.006, 0.0032, 0.002, 'z', { seg: 8, res: 0.01 });
  }
  stamp('net', 0, 0.291, 0.018, 0.027, 0.068, '+z');
  cyl(M.wood, 0, 0.011, 0, 0.018, 0.020, 'y', { seg: 12, bevel: 0.003, res: 0.01 });
}

function fitCatalog(row) {
  const parts = allParts(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i++) {
    const k = i % 3; lo[k] = Math.min(lo[k], p.positions[i]); hi[k] = Math.max(hi[k], p.positions[i]);
  }
  const target = [row.w, row.h, row.d], scale = target.map((n, k) => n / (hi[k] - lo[k]));
  const offset = [-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2];
  for (const p of parts) {
    p.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] + offset[k]) * scale[k];
        p.normals[i + k] /= scale[k];
        p.box.min[k] = Math.min(p.box.min[k], p.positions[i + k]);
        p.box.max[k] = Math.max(p.box.max[k], p.positions[i + k]);
      }
      const len = Math.hypot(...p.normals.slice(i, i + 3)) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] /= len;
    }
  }
}

export default async function make(row) {
  const builders = {
    'mission-placementslot-001': placementRound,
    'mission-placementslot-002': placementSort,
    'mission-placementslot-003': placementAssembly,
    'mission-handtool-001': magnifyingGlass,
    'mission-handtool-002': handShovel,
    'mission-handtool-003': handNet,
  };
  const build = builders[row.short];
  if (!build) throw new Error(`prp116: unexpected asset ${row.short}`);
  build();
  fitCatalog(row);
  const materials = [
    { name: 'Original pale blue-grey placement surface', color: rgba(SOURCE.blueGrey) },
    { name: 'Original warm ivory', color: rgba(SOURCE.ivory) },
    { name: 'Original green sorting pads', color: rgba(SOURCE.green) },
    { name: 'Original teal target ring', color: rgba(SOURCE.teal), ...(row.short === 'mission-placementslot-001' ? { texture: 1 } : {}) },
    { name: 'Original warm brown wood', color: rgba(SOURCE.wood) },
    { name: 'Original golden magnifier rim', color: rgba(SOURCE.gold) },
    { name: 'Original slate tool metal', color: rgba(SOURCE.slate) },
    { name: 'Satin steel details', color: rgba(P.steel) },
    { name: 'Recessed charcoal rubber', color: rgba(P.charcoal) },
    { name: 'Shared mission labels', color: [1, 1, 1, 1], texture: 0 },
    { name: 'Clear pale magnifier lens', color: [0.96, 0.985, 0.98, 1] },
  ];
  const textures = [await labelAtlas()];
  if (row.short === 'mission-placementslot-001') {
    // The source ring's metallic .48 / roughness .34 material renders darker than
    // this kit's matte material. A neutral sRGB multiplier preserves the sampled
    // teal RGB factor while matching the source in the game's comparison light.
    textures.push(await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="#bcbcbc"/></svg>', 8, 8));
  }
  return { materials, textures, bake: row.short === 'mission-placementslot-001' ? { strength: 0.06 } : {} };
}

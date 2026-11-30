// 개방형 실험대 · 기본 균형형. The original 60 mm worktop and four
// 45 mm square legs stay in their original positions; the front is +z.
import { allParts, roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { PALETTE, woodTexture, paintTexture, metalTexture, labelTexture, drawing } from '../../style.mjs';

const TOP = 0, WOOD = 1, FRAME = 2, RUBBER = 3, METAL = 4;
const PLY = 5, LABEL = 6, RULER = 7, SLOT = 8;
const color = (name) => [...PALETTE[name].map((v) => v / 255), 1];
const hex = (name) => '#' + PALETTE[name].map((v) => v.toString(16).padStart(2, '0')).join('');
const small = { seg: 1, res: 1, uv: 0.3 };

// Keep tiny capped fittings lean. The shared cylinder's z-axis permutation
// needs its winding reversed; repair only this asset's generated parts.
function fitting(material, x, y, z, radius, length, options) {
  const p = cylinder(material, x, y, z, radius, length, options), kept = [];
  for (let i = 0; i < p.indices.length; i += 3) {
    const [ia, ib, ic] = p.indices.slice(i, i + 3);
    const a = p.positions.slice(ia * 3, ia * 3 + 3);
    const u = p.positions.slice(ib * 3, ib * 3 + 3).map((v, k) => v - a[k]);
    const v = p.positions.slice(ic * 3, ic * 3 + 3).map((q, k) => q - a[k]);
    const area = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
    if (area > 1e-12) kept.push(...(options.axis === 'z' ? [ia, ic, ib] : [ia, ib, ic]));
  }
  const points = [], normals = [], uvs = [], seen = new Map();
  p.indices = kept.map((i) => {
    const point = p.positions.slice(i * 3, i * 3 + 3), normal = p.normals.slice(i * 3, i * 3 + 3), uv = p.uvs.slice(i * 2, i * 2 + 2);
    const key = [...point, ...normal, ...uv].map((v) => v.toFixed(8)).join(',');
    if (!seen.has(key)) {
      seen.set(key, seen.size); points.push(...point); normals.push(...normal); uvs.push(...uv);
    }
    return seen.get(key);
  });
  Object.assign(p, { positions: points, normals, uvs });
  return p;
}

// Broad plan-view corners and a small rolled edge are independent of slab
// thickness. Three segments per corner keep the silhouette soft and inexpensive.
// Surface graphics replace rectangular areas of the top instead of floating
// above it, so the complete model still ends at exactly the catalog height.
function softSlab(material, W, D, bottom, top, radius, bevel, patches = []) {
  const P = [], N = [], U = [], I = [], outline = [];
  const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let c = 0; c < 4; c++) {
    const [sx, sz] = corners[c], cx = sx * (W / 2 - radius), cz = sz * (D / 2 - radius);
    for (let k = 0; k <= 3; k++) {
      const a = (c * 90 + k * 30) * Math.PI / 180;
      outline.push([cx + Math.cos(a) * radius, cz + Math.sin(a) * radius, Math.cos(a), Math.sin(a)]);
    }
    const last = outline.at(-1), next = corners[(c + 1) % 4];
    const a = (c + 1) * Math.PI / 2;
    const end = [next[0] * (W / 2 - radius) + Math.cos(a) * radius,
      next[1] * (D / 2 - radius) + Math.sin(a) * radius];
    const n = Math.max(1, Math.ceil(Math.hypot(end[0] - last[0], end[1] - last[1]) / 0.3));
    for (let k = 1; k < n; k++) outline.push([
      last[0] + (end[0] - last[0]) * k / n, last[1] + (end[1] - last[1]) * k / n,
      Math.cos(a), Math.sin(a),
    ]);
  }
  const q = Math.SQRT1_2, n = outline.length;
  const profiles = [[bevel, top, 0, 1], [bevel * (1 - q), top - bevel * (1 - q), q, q],
    [0, top - bevel, 1, 0], [0, bottom + bevel, 1, 0],
    [bevel * (1 - q), bottom + bevel * (1 - q), q, -q], [bevel, bottom, 0, -1]];
  for (const [inset, y, nh, ny] of profiles) for (const [px, pz, nx, nz] of outline) {
    const x = px - inset * nx, z = pz - inset * nz;
    P.push(x, y, z); N.push(nx * nh, ny, nz * nh);
    U.push((Math.abs(nx) > Math.abs(nz) && nh ? z : x) / 1.6, (nh ? y : z) / 1.6);
  }
  for (let ring = 0; ring < profiles.length - 1; ring++) for (let i = 0; i < n; i++) {
    const a = ring * n + i, b = ring * n + (i + 1) % n;
    I.push(a, b, b + n, a, b + n, a + n);
  }
  const centre = P.length / 3, last = (profiles.length - 1) * n;
  P.push(0, bottom, 0); N.push(0, -1, 0); U.push(0, 0);
  for (let i = 0; i < n; i++) I.push(centre, last + i, last + (i + 1) % n);
  allParts().push({ material, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [-W / 2, bottom, -D / 2], max: [W / 2, top, D / 2] } });

  function fill(x0, x1, z0, z1) {
    if (x1 - x0 < 1e-6 || z1 - z0 < 1e-6) return;
    const p = decal(material, (x0 + x1) / 2, top, (z0 + z1) / 2, x1 - x0, z1 - z0);
    p.uvs = p.positions.flatMap((_, i, a) => i % 3 ? [] : [a[i] / 0.7, a[i + 2] / 0.7]);
  }
  const xmin = -W / 2 + radius, xmax = W / 2 - radius;
  const zmin = -D / 2 + bevel, zmax = D / 2 - bevel;
  const xs = [...new Set([xmin, xmax, ...patches.flatMap((p) => [p.x0, p.x1])])].sort((a, b) => a - b);
  const zs = [...new Set([zmin, zmax, ...patches.flatMap((p) => [p.z0, p.z1])])].sort((a, b) => a - b);
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const x = (xs[i] + xs[i + 1]) / 2, z = (zs[j] + zs[j + 1]) / 2;
    if (!patches.some((p) => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1)) fill(xs[i], xs[i + 1], zs[j], zs[j + 1]);
  }
  for (const sx of [-1, 1]) {
    const a = sx * (W / 2 - bevel), b = sx * (W / 2 - radius);
    fill(Math.min(a, b), Math.max(a, b), -D / 2 + radius, D / 2 - radius);
  }
  for (const [c, [sx, sz]] of corners.entries()) {
    const cx = sx * (W / 2 - radius), cz = sz * (D / 2 - radius);
    const positions = [cx, top, cz], normals = [0, 1, 0], uvs = [cx / 0.7, cz / 0.7], indices = [];
    for (let k = 0; k <= 3; k++) {
      const a = (c * 90 + k * 30) * Math.PI / 180;
      const x = cx + Math.cos(a) * (radius - bevel), z = cz + Math.sin(a) * (radius - bevel);
      positions.push(x, top, z); normals.push(0, 1, 0); uvs.push(x / 0.7, z / 0.7);
      if (k) indices.push(0, k + 1, k);
    }
    allParts().push({ material, positions, normals, uvs, indices, decal: true,
      box: { min: [cx - radius, top - 0.001, cz - radius], max: [cx + radius, top + 0.001, cz + radius] } });
  }
  for (const p of patches) {
    const part = decal(RULER, (p.x0 + p.x1) / 2, top, (p.z0 + p.z1) / 2, p.x1 - p.x0, p.z1 - p.z0);
    part.uvs = part.uvs.map((v, i) => i % 2 ? p.v0 + v * (p.v1 - p.v0) : v);
  }
}

function worktopDrawing() {
  const ticks = Array.from({ length: 51 }, (_, i) => {
    const x = 5 + i * 4.92, major = i % 5 === 0;
    return `<path d="M${x} 6v${major ? 16 : i % 2 === 0 ? 10 : 7}" stroke-width="${major ? 2 : 1.2}"/>` +
      (major ? `<text x="${x}" y="35" text-anchor="middle" stroke="none">${i}</text>` : '');
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${hex('ivory')}"/>
    <path d="M4 5h248M4 45h248" stroke="${hex('teal')}" stroke-width="1.5"/>
    <g fill="${hex('charcoal')}" stroke="${hex('navy')}" font-family="sans-serif" font-size="13">${ticks}</g>
    <text x="128" y="43" fill="${hex('teal')}" font-family="sans-serif" font-size="7" text-anchor="middle">cm</text>
    <rect x="5" y="85" width="246" height="86" rx="14" fill="none" stroke="${hex('teal')}" stroke-width="3"/>
    <path d="M27 139h28l5 10q3 6-6 6H27q-9 0-6-8z" fill="${hex('sky')}"/>
    <path d="M26 101h27m-22 0v21l-10 25q-3 8 6 8h27q9 0 6-8l-11-25v-21M28 139h27"
      fill="none" stroke="${hex('teal')}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="39" cy="147" r="3" fill="${hex('sky')}"/>
    <g fill="${hex('charcoal')}" font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <text x="156" y="124" font-size="30">안전 실험</text>
      <text x="156" y="152" font-size="21">사용 후 정리</text>
    </g>
  </svg>`, 256, 256);
}

export default async function make({ w: W, d: D, h: H }) {
  const underside = H - 0.06, lx = W / 2 - 0.07, lz = D / 2 - 0.07;

  // Sealed birch ply below a wipe-clean ivory resin skin, with a tiny overhang.
  softSlab(WOOD, W - 0.004, D - 0.004, underside, underside + 0.046, 0.028, 0.005);
  softSlab(TOP, W, D, H - 0.018, H, 0.03, 0.004, [
    { x0: -W / 2 + 0.17, x1: -W / 2 + 0.69, z0: D / 2 - 0.14, z1: D / 2 - 0.083, v0: 0, v1: 48 / 256 },
    { x0: W / 2 - 0.43, x1: W / 2 - 0.17, z0: D / 2 - 0.19, z1: D / 2 - 0.08, v0: 80 / 256, v1: 176 / 256 },
  ]);

  // Two fine laminations on each exposed edge, kept within the top's footprint.
  for (const y of [underside + 0.013, underside + 0.026]) {
    for (const s of [-1, 1]) {
      box(PLY, 0, y, s * (D / 2 - 0.0017), W - 0.074, 0.0016, 0.0009);
      box(PLY, s * (W / 2 - 0.0017), y, 0, 0.0009, 0.0016, D - 0.074);
    }
  }

  // A shallow welded support ring sits directly below the worktop. The whole
  // space below it stays open, as in the original bench (no low stretchers).
  const rail = { seg: 1, res: 0.45, uv: 0.4 };
  for (const sz of [-1, 1]) roundedBox(FRAME, 0, underside - 0.015, sz * lz,
    2 * lx - 0.045, 0.03, 0.026, 0.004, rail);
  for (const sx of [-1, 1]) roundedBox(FRAME, sx * lx, underside - 0.015, 0,
    0.026, 0.03, 2 * lz - 0.045, 0.004, rail);

  // Original leg centres: x = +/-0.83, z = +/-0.305 metres.
  // Rubber pads are the only parts at y=0; the small hex nuts set their height.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * lx, z = sz * lz, bottom = 0.04;
    roundedBox(FRAME, x, (underside + bottom) / 2, z, 0.045, underside - bottom, 0.045, 0.004,
      { seg: 1, res: 0.3, uv: 0.3 });
    roundedBox(RUBBER, x, 0.011, z, 0.052, 0.022, 0.052, 0.006, small);
    fitting(METAL, x, 0.031, z, 0.012, 0.018, { seg: 8, res: 1 });
    fitting(METAL, x, 0.026, z, 0.016, 0.006, { seg: 6, res: 1 });
    // A steel end ferrule closes the square tube around the adjustable stem.
    roundedBox(METAL, x, 0.044, z, 0.0475, 0.014, 0.0475, 0.0025, small);

    // Sleeve, worktop fixing plate, and recessed slotted fasteners on two faces.
    roundedBox(FRAME, x, underside - 0.0275, z, 0.0505, 0.055, 0.0505, 0.0035, small);
    box(METAL, x, underside - 0.003, z, 0.09, 0.006, 0.074);
    const by = underside - 0.027, bx = x + sx * 0.0268, bz = z + sz * 0.0268;
    fitting(METAL, bx, by, z, 0.0065, 0.003, { axis: 'x', seg: 8, res: 1 });
    box(SLOT, bx + sx * 0.0016, by, z, 0.0007, 0.0013, 0.007);
    fitting(METAL, x, by, bz, 0.0065, 0.003, { axis: 'z', seg: 8, res: 1 });
    box(SLOT, x, by, bz + sz * 0.0016, 0.007, 0.0013, 0.0007);
  }

  // A small flush station plate identifies the original +z working side.
  const tagX = W / 2 - 0.23, tagY = underside + 0.025, tagZ = D / 2 - 0.001;
  roundedBox(METAL, tagX, tagY, tagZ - 0.0008, 0.215, 0.037, 0.0016, 0.0006, small);
  decal(LABEL, tagX, tagY, tagZ + 0.0001, 0.20, 0.032, '+z');
  for (const s of [-1, 1]) fitting(METAL, tagX + s * 0.103, tagY, tagZ + 0.0001,
    0.0024, 0.0007, { axis: 'z', seg: 6, res: 1 });

  return {
    materials: [
      { name: 'Ivory wipe-clean work surface', texture: 0 },
      { name: 'Sealed birch plywood edge', texture: 1 },
      { name: 'Mint powder-coated square steel', texture: 2 },
      { name: 'Non-marking rubber levelling pads', color: color('charcoal') },
      { name: 'Brushed steel fixings', texture: 3 },
      { name: 'Fine plywood laminations', color: color('sand') },
      { name: 'Korean station number', texture: 4 },
      { name: 'Inlaid rule and Korean safety reminder', texture: 5 },
      { name: 'Recessed screw slots', color: color('charcoal') },
    ],
    textures: [
      await paintTexture(PALETTE.ivory, { size: 256, seed: 211, chips: 1, under: PALETTE.ivory }),
      await woodTexture('birch', { size: 256, seed: 91, marks: false }),
      await paintTexture(PALETTE.mint, { size: 256, seed: 94, chips: 0.997, under: PALETTE.steel }),
      await metalTexture(PALETTE.steel, { size: 128, seed: 95 }),
      await labelTexture([{ text: '실험대 01', size: 40, color: hex('navy') }],
        { width: 256, height: 64, paper: hex('ivory'), border: hex('teal'), radius: 7, out: [256, 64] }),
      await worktopDrawing(),
    ],
  };
}

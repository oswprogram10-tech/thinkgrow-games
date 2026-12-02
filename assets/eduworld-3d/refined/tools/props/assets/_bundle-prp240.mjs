// Koala and porcupine: preserve each source coat palette and its +z-facing pose.
import { allParts } from '../../kit.mjs';

const rgba = (c) => [...c.map((v) => v / 255), 1];
const COLORS = {
  koala: { coat: [122, 131, 130], nose: [24, 32, 37], eye: [16, 22, 27], glint: [235, 214, 183] },
  porcupine: { coat: [118, 103, 90], nose: [24, 32, 37], eye: [16, 22, 27], glint: [235, 214, 183], quill: [66, 74, 76], tip: [206, 194, 166] },
};

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const n = Math.hypot(...v) || 1; return v.map((x) => x / n); };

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

function ellipsoid(mat, cx, cy, cz, rx, ry, rz, longitude = 12, latitude = 8) {
  const p = [], n = [], ix = [];
  for (let j = 0; j <= latitude; j++) {
    const phi = -Math.PI / 2 + Math.PI * j / latitude, cp = Math.cos(phi), sp = Math.sin(phi);
    for (let i = 0; i <= longitude; i++) {
      const theta = 2 * Math.PI * i / longitude, ct = Math.cos(theta), st = Math.sin(theta);
      p.push(cx + rx * cp * ct, cy + ry * sp, cz + rz * cp * st);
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

// A soft, tapered limb or tail. End rings overlap the body and paw so there are no visible gaps.
function taperedLink(mat, a, b, radiusA, radiusB, sides = 8) {
  const axis = unit(b.map((v, k) => v - a[k]));
  const u = unit(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  const v = unit(cross(axis, u)), positions = [], normals = [], indices = [];
  const rings = [0, 0.16, 0.52, 0.86, 1];
  for (const t of rings) {
    const center = a.map((q, k) => q + (b[k] - q) * t);
    const taper = 0.90 + 0.10 * Math.sin(Math.PI * t);
    const radius = (radiusA + (radiusB - radiusA) * t) * taper;
    for (let i = 0; i < sides; i++) {
      const angle = 2 * Math.PI * i / sides, radial = u.map((q, k) => q * Math.cos(angle) + v[k] * Math.sin(angle));
      positions.push(...center.map((q, k) => q + radial[k] * radius)); normals.push(...radial);
    }
  }
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < sides; i++) {
    const a0 = r * sides + i, a1 = r * sides + (i + 1) % sides, b0 = (r + 1) * sides + i, b1 = (r + 1) * sides + (i + 1) % sides;
    indices.push(a0, a1, b1, a0, b1, b0);
  }
  return mesh(mat, positions, normals, indices);
}

// A compact two-tone quill with a dark root and the original pale, warm tip colour.
function quill(a, b, radius, rootMat, tipMat, sides = 6) {
  const axis = unit(b.map((v, k) => v - a[k]));
  const u = unit(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  const v = unit(cross(axis, u));
  const pointAt = (t, r, i) => {
    const angle = 2 * Math.PI * i / sides;
    return a.map((q, k) => q + (b[k] - q) * t + r * (u[k] * Math.cos(angle) + v[k] * Math.sin(angle)));
  };
  const makeSection = (mat, lo, hi, r0, r1) => {
    const p = [], n = [], ix = [];
    for (const [t, r] of [[lo, r0], [hi, r1]]) for (let i = 0; i < sides; i++) {
      const radial = unit(u.map((q, k) => q * Math.cos(2 * Math.PI * i / sides) + v[k] * Math.sin(2 * Math.PI * i / sides)));
      p.push(...pointAt(t, r, i)); n.push(...radial);
    }
    for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides;
      ix.push(i, next, sides + next, i, sides + next, sides + i);
    }
    mesh(mat, p, n, ix);
  };
  // The original quills read mostly pale: keep the charcoal to a short root band.
  makeSection(rootMat, 0, 0.26, radius, radius * 0.86);
  makeSection(tipMat, 0.26, 1, radius * 0.86, 0.0015);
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
      const old = p.positions.slice(i, i + 3);
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (old[k] + shift[k]) * scale[k];
        p.normals[i + k] /= scale[k];
        p.box.min[k] = Math.min(p.box.min[k], p.positions[i + k]);
        p.box.max[k] = Math.max(p.box.max[k], p.positions[i + k]);
      }
      const length = Math.hypot(...p.normals.slice(i, i + 3)) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] /= length;
    }
  }
}

function makeKoala() {
  const F = 0, N = 1, E = 2, H = 3;
  // Rounded seated body and broad head retain the original koala's upright, compact proportions.
  ellipsoid(F, 0, 0.49, -0.04, 0.17, 0.27, 0.245, 16, 10);
  ellipsoid(F, 0, 0.805, 0.025, 0.178, 0.166, 0.166, 16, 10);
  for (const s of [-1, 1]) {
    ellipsoid(F, s * 0.207, 0.902, -0.015, 0.102, 0.103, 0.074, 12, 8);
    // Inset same-coat ear bowls and a soft raised rim keep the source's grey ear colouring.
    ellipsoid(F, s * 0.213, 0.908, 0.050, 0.057, 0.062, 0.019, 10, 7);
    ellipsoid(F, s * 0.087, 0.816, 0.244, 0.025, 0.021, 0.017, 10, 7);
    ellipsoid(H, s * 0.082, 0.824, 0.257, 0.009, 0.008, 0.006, 8, 6);
    // Forearms hang close to the chest, ending in little rounded paws.
    taperedLink(F, [s * 0.132, 0.625, 0.025], [s * 0.205, 0.414, 0.105], 0.050, 0.043, 10);
    ellipsoid(F, s * 0.196, 0.354, 0.133, 0.052, 0.048, 0.049, 10, 7);
    // Seated haunches, angled shins and forward-set feet keep the original pose.
    ellipsoid(F, s * 0.116, 0.270, -0.118, 0.085, 0.125, 0.133, 12, 8);
    taperedLink(F, [s * 0.145, 0.265, -0.105], [s * 0.184, 0.078, 0.135], 0.058, 0.043, 10);
    ellipsoid(F, s * 0.190, 0.043, 0.155, 0.071, 0.043, 0.105, 12, 7);
    // Three blunt toe tips per foot; same coat shade as the source, with no added colour.
    for (const t of [-1, 0, 1]) ellipsoid(F, s * 0.190 + t * 0.030, 0.030, 0.224, 0.018, 0.022, 0.035, 8, 6);
  }
  // Small cheek tufts stay the coat colour, with no artificial contrasting chest patch.
  for (const s of [-1, 1]) {
    ellipsoid(F, s * 0.155, 0.748, 0.139, 0.028, 0.036, 0.023, 9, 6);
    taperedLink(F, [s * 0.154, 0.706, 0.139], [s * 0.170, 0.682, 0.146], 0.015, 0.001, 6);
  }
  // The dark charcoal oval nose and the cream glints reproduce the source face markings.
  ellipsoid(N, 0, 0.762, 0.241, 0.066, 0.093, 0.052, 12, 9);
}

function makePorcupine() {
  const F = 0, N = 1, E = 2, H = 3, Q = 4, T = 5;
  // Long low body, small forward head, and unmistakable fine rear-pointing tail.
  ellipsoid(F, 0, 0.231, 0.070, 0.168, 0.190, 0.445, 18, 10);
  ellipsoid(F, 0, 0.367, 0.535, 0.098, 0.088, 0.118, 14, 9);
  ellipsoid(F, 0, 0.363, 0.645, 0.048, 0.028, 0.040, 10, 7);
  ellipsoid(N, 0, 0.369, 0.698, 0.030, 0.014, 0.016, 10, 7);
  taperedLink(F, [0, 0.156, -0.285], [0, 0.040, -0.715], 0.040, 0.002, 7);

  // Four short legs, splayed just enough to remain visible under the low oval body.
  for (const s of [-1, 1]) for (const z of [-0.175, 0.365]) {
    const x = s * 0.112, shoulderY = z < 0 ? 0.205 : 0.225;
    taperedLink(F, [s * 0.125, shoulderY, z], [x, 0.050, z + (z < 0 ? -0.025 : 0.018)], 0.035, 0.022, 8);
    ellipsoid(F, x, 0.031, z + (z < 0 ? -0.025 : 0.018), 0.036, 0.025, 0.047, 9, 6);
    for (const toe of [-1, 0, 1]) ellipsoid(F, x + toe * 0.016, 0.022, z + 0.050, 0.009, 0.011, 0.020, 7, 5);
  }

  // Small ears, original eye spacing, and warm ivory eye catches keep the face readable.
  for (const s of [-1, 1]) {
    ellipsoid(F, s * 0.089, 0.433, 0.500, 0.022, 0.022, 0.014, 9, 6);
    ellipsoid(E, s * 0.087, 0.405, 0.634, 0.012, 0.010, 0.008, 8, 6);
    ellipsoid(H, s * 0.084, 0.408, 0.641, 0.0045, 0.0045, 0.003, 7, 5);
  }

  // Seven quill rows form a high central crest and a fan of lateral, backward-sloping spines.
  // Each quill uses the source's charcoal root and muted warm-ivory tip colours.
  const rows = [-0.102, -0.068, -0.034, 0, 0.034, 0.068, 0.102];
  const alongBack = [-0.018, 0.062, 0.142, 0.222, 0.302, 0.382, 0.462];
  for (let ri = 0; ri < rows.length; ri++) for (let zi = 0; zi < alongBack.length; zi++) {
    const x = rows[ri], z = alongBack[zi], side = Math.abs(x) / 0.102;
    const stagger = (ri % 2 ? 0.018 : -0.006) + 0.007 * Math.sin(zi * 1.9 + ri);
    const y = 0.342 + 0.070 * (1 - side) + 0.016 * Math.sin(zi * 1.7 + ri * 0.6);
    const s = Math.sign(x), spread = 0.155 + side * 0.145;
    const top = 0.675 - 0.118 * side + 0.012 * Math.sin(zi * 1.3 + ri);
    const end = [x + s * spread + (x === 0 ? 0.018 * Math.sin(zi * 2) : 0), top, z + stagger - 0.095 - 0.048 * side];
    const start = [x, y, z + stagger * 0.65];
    const length = Math.hypot(...end.map((v, k) => v - start[k]));
    quill(start, end, Math.min(0.020, 0.012 + length * 0.021), Q, T, 6);
  }
  // Sparse edge quills over the shoulders fill the recognizable swept-back outline.
  for (const s of [-1, 1]) for (const z of [0.015, 0.135, 0.255, 0.375]) {
    const start = [s * 0.125, 0.333, z], end = [s * 0.335, 0.438, z - 0.105];
    quill(start, end, 0.014, Q, T, 6);
  }
}

export default async function make(row) {
  const kind = row.short === 'a160-koala-001-v1' ? 'koala' : row.short === 'a160-porcupine-001-v1' ? 'porcupine' : null;
  if (!kind) throw new Error(`Not part of animal bundle prp240: ${row.short}`);
  if (kind === 'koala') makeKoala(); else makePorcupine();
  fitCatalog(row);
  const c = COLORS[kind];
  const materials = [
    { name: kind === 'koala' ? 'Original koala grey coat' : 'Original warm brown coat', color: rgba(c.coat) },
    { name: 'Original charcoal nose', color: rgba(c.nose) },
    { name: 'Original dark eyes', color: rgba(c.eye) },
    { name: 'Original warm ivory eye glints', color: rgba(c.glint) },
  ];
  if (kind === 'porcupine') materials.push(
    { name: 'Original charcoal quill roots', color: rgba(c.quill) },
    { name: 'Original pale warm quill tips', color: rgba(c.tip) },
  );
  return { materials, textures: [] };
}

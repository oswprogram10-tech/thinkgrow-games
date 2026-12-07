// Six catalogue-faithful chairs: shared workmanship, independently sampled original colours.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { fabricTexture, paintTexture, woodTexture, drawing } from '../../style.mjs';
import { ORIGINALS } from './_bundle-prp114-originals.mjs';
import sharp from 'sharp';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
// Originals use linear COLOR_0. Convert only texture pixels, which the loader decodes as sRGB.
const srgb = c => c.map(v => Math.round(255 * (v / 255 <= 0.0031308
  ? v / 255 * 12.92 : 1.055 * (v / 255) ** (1 / 2.4) - 0.055)));
const rb = (m, x, y, z, w, h, d, r = 0.006, opts = {}) =>
  roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 0.8, uv: 0.45, ...opts });

function beam(m, a, b, r, seg = 8) {
  const v = b.map((n, i) => n - a[i]);
  return transform(cylinder(m, 0, 0, 0, r, Math.hypot(...v), { seg, res: 1, uv: 0.45 }), {
    rotX: Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI,
    move: a.map((n, i) => (n + b[i]) / 2),
  });
}

function atlas(m, region, x, y, z, w, h, facing) {
  const part = decal(m, x, y, z, w, h, facing);
  const [u, v, uw, vh] = region;
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = u + part.uvs[i] * uw;
    part.uvs[i + 1] = v + part.uvs[i + 1] * vh;
  }
  return part;
}

function fastener(M, x, y, z, facing = '+z', radius = 0.006) {
  const axis = facing.endsWith('x') ? 'x' : facing === 'up' ? 'y' : 'z';
  const direction = facing.startsWith('-') ? -1 : 1;
  // Compact eight-sided screw head: separate face and rim normals, hidden rear omitted.
  const ax = axis === 'x' ? 0 : axis === 'y' ? 1 : 2, u = (ax + 1) % 3, v = (ax + 2) % 3;
  const P = [], N = [], U = [], I = [];
  const vertex = (a, b, depth, na, nb, nd) => {
    const p = [x, y, z], n = [0, 0, 0]; p[u] += a; p[v] += b; p[ax] += depth * direction;
    n[u] = na; n[v] = nb; n[ax] = nd * direction;
    P.push(...p); N.push(...n); U.push(a / radius / 2 + 0.5, b / radius / 2 + 0.5);
  };
  vertex(0, 0, 0.0011, 0, 0, 1);
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4; vertex(Math.cos(a) * radius, Math.sin(a) * radius, 0.0011, 0, 0, 1);
    I.push(...(direction > 0 ? [0, k + 1, (k + 1) % 8 + 1] : [0, (k + 1) % 8 + 1, k + 1]));
  }
  for (const depth of [-0.0011, 0.0011]) for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4; vertex(Math.cos(a) * radius, Math.sin(a) * radius, depth, Math.cos(a), Math.sin(a), 0);
  }
  for (let k = 0; k < 8; k++) {
    const a = 9 + k, b = 9 + (k + 1) % 8;
    const tri = [a, b, a + 8, b, b + 8, a + 8];
    I.push(...(direction > 0 ? tri : [a, a + 8, b, b, a + 8, b + 8]));
  }
  allParts().push({ material: M.hardware, positions: P, normals: N, uvs: U, indices: I });
  const at = [x, y, z]; at[ax] += 0.00115 * direction;
  atlas(M.atlas, [0.77, 0.04, 0.21, 0.42], ...at, radius * 1.45, radius * 1.45, facing);
}

function rectPath(w, h, r, segments = 4) {
  const path = [];
  for (const [cx, cy, start] of [[w / 2 - r, h / 2 - r, 0], [w / 2 - r, -h / 2 + r, 90],
    [-w / 2 + r, -h / 2 + r, 180], [-w / 2 + r, h / 2 - r, 270]]) {
    for (let i = 0; i <= segments; i++) {
      const a = (start + i / segments * 90) * Math.PI / 180;
      path.push([cx + Math.sin(a) * r, cy + Math.cos(a) * r]);
    }
  }
  return path;
}

function stitchRect(m, w, h, r, place, dash = 0.0065, gap = 0.004) {
  const path = rectPath(w, h, r);
  for (let i = 0; i < path.length; i++) {
    const a = path[i], b = path[(i + 1) % path.length], dx = b[0] - a[0], dy = b[1] - a[1];
    const length = Math.hypot(dx, dy), count = Math.max(1, Math.round(length / (dash + gap)));
    for (let k = 0; k < count; k++) {
      const t = (k + 0.5) / count, at = place(a[0] + dx * t, a[1] + dy * t);
      const part = decal(m, 0, 0, 0, Math.min(dash, length / count * 0.65), 0.0016, '+z');
      transform(part, { rotZ: Math.atan2(dy, dx) * 180 / Math.PI });
      if (at.up) transform(part, { rotX: -90 });
      transform(part, { move: at.pos });
    }
  }
}

function seamRect(m, w, h, r, place) {
  const path = rectPath(w, h, r);
  for (let i = 0; i < path.length; i++) {
    const a = path[i], b = path[(i + 1) % path.length], dx = b[0] - a[0], dy = b[1] - a[1];
    const length = Math.hypot(dx, dy);
    if (length < 0.00001) continue;
    const n = Math.ceil(length / 0.05), thickness = 0.0018;
    for (let k = 0; k < n; k++) {
      const points = [];
      for (const [t, side] of [[k / n, -1], [(k + 1) / n, -1], [(k + 1) / n, 1], [k / n, 1]]) {
        const u = a[0] + dx * t - dy / length * thickness / 2 * side;
        const v = a[1] + dy * t + dx / length * thickness / 2 * side;
        points.push(...place(u, v).pos);
      }
      const part = decal(m, 0, 0, 0, 1, 1, '+z');
      part.positions = points;
    }
  }
}

function bendPanel(part, cx, width, bow) {
  for (let i = 0; i < part.positions.length; i += 3) {
    const u = (part.positions[i] - cx) * 2 / width;
    part.positions[i + 2] += bow * u * u;
    const nx = part.normals[i] - 4 * bow * u / width * part.normals[i + 2];
    const ny = part.normals[i + 1], nz = part.normals[i + 2], length = Math.hypot(nx, ny, nz);
    part.normals[i] = nx / length; part.normals[i + 1] = ny / length; part.normals[i + 2] = nz / length;
  }
}

function frontSurface(part, x, y) {
  let front = -Infinity;
  for (let i = 0; i < part.indices.length; i += 3) {
    const tri = part.indices.slice(i, i + 3).map(k => part.positions.slice(k * 3, k * 3 + 3));
    const [a, b, c] = tri;
    const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(det) < 1e-12) continue;
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / det;
    const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / det;
    if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) front = Math.max(front, u * a[2] + v * b[2] + (1 - u - v) * c[2]);
  }
  if (!Number.isFinite(front)) throw Error('Seam left the backrest surface');
  return front;
}

function seat(M, p) {
  const [w, h, d, y] = p.seat;
  rb(M.fabric, 0, y, 0, w, h, d, 0.016, { seg: 2, res: 0.18 });
  // A welted perimeter and small stitches retain the original coloured seat slab.
  const edgeY = y - h * 0.10;
  for (const side of [-1, 1]) {
    beam(M.thread, [-w / 2 + 0.018, edgeY, side * (d / 2 - 0.0018)],
      [w / 2 - 0.018, edgeY, side * (d / 2 - 0.0018)], 0.0016, 6);
    beam(M.thread, [side * (w / 2 - 0.0018), edgeY, -d / 2 + 0.018],
      [side * (w / 2 - 0.0018), edgeY, d / 2 - 0.018], 0.0016, 6);
  }
  stitchRect(M.thread, w - 0.048, d - 0.048, 0.022,
    (x, z) => ({ pos: [x, y + h / 2 + 0.0006, -z], up: true }));
  // A woven manufacturer's flag on the right seat edge; no sign floating inside the chair.
  atlas(M.atlas, [0.02, 0.54, 0.70, 0.40], w / 2 + 0.0006, y - 0.004, 0.055, 0.054, 0.020, '+x');
  // Discreet Korean library tag fixed directly to the front upholstery apron.
  atlas(M.atlas, [0.02, 0.05, 0.70, 0.39], 0, y - 0.015, d / 2 + 0.00005, 0.096, 0.023, '+z');
}

function back(M, p) {
  const [w, h, d, y, z] = p.back;
  const panels = p.slats ? p.slats.map(x => ({ x, y })) : p.bars ? p.bars.map(y => ({ x: 0, y })) : [{ x: 0, y }];
  for (const c of panels) {
    const bow = w > 0.2 ? (p.bars ? 0.002 : p.rocker ? 0.003 : 0.008) : 0;
    // The basic rocker's wood posts originally show through on the front of its thin panel.
    const panelZ = z - (p.rocker && !p.bars && !p.slats ? 0.003 : 0);
    const panel = rb(M.fabric, c.x, c.y, panelZ, w, h, d, Math.min(0.016, d * 0.28), { seg: 2, res: 0.18 });
    bendPanel(panel, c.x, w, bow);
    const place = (u, v) => ({ pos: [c.x + u, c.y + v, frontSurface(panel, c.x + u, c.y + v) + 0.0007] });
    seamRect(M.thread, w - 0.024, h - 0.026, Math.min(0.013, h * 0.13), place);
    stitchRect(M.thread, w - 0.028, h - 0.030, Math.min(0.014, h * 0.14),
      place, 0.0055, 0.004);
  }
  const [px, pw, pd, low, high, pz] = p.post;
  for (const side of [-1, 1]) {
    const mat = p.rocker ? M.wood : M.frame;
    rb(mat, side * px, (low + high) / 2, pz, pw, high - low, pd, 0.006);
    // Mount shoes and rear-access screws: both remain on the original rear face.
    for (const py of [low + 0.028, Math.min(high - 0.025, y + h * 0.23)]) {
      rb(mat, side * px, py, pz - pd / 2 - 0.002, pw + 0.009, 0.032, 0.006, 0.004);
      fastener(M, side * px, py, pz - pd / 2 - 0.006, '-z', 0.0055);
    }
  }
}

function arms(M, p) {
  const [w, h, d, x, y] = p.arm;
  const seatTop = p.seat[3] + p.seat[1] / 2;
  for (const side of [-1, 1]) {
    rb(M.ivory, side * x, y, 0, w, h, d, 0.011, { seg: 2, res: 0.16 });
    for (const z of [-p.seat[2] * 0.25, p.seat[2] * 0.25]) {
      const footX = side * (p.seat[0] * 0.395);
      beam(M.frame, [footX, seatTop - 0.026, z], [side * x, y - h / 2 + 0.005, z], 0.0125, 8);
      cylinder(M.frame, footX, seatTop - 0.025, z, 0.017, 0.012, { seg: 8, res: 1 });
      fastener(M, side * (x + w / 2 - 0.001), y - 0.004, z, side > 0 ? '+x' : '-x', 0.006);
    }
    // Rounded ivory lower edge and twin inset armrest fasteners.
    for (const z of [-d * 0.32, d * 0.32]) fastener(M, side * x, y + h / 2 + 0.0005, z, 'up', 0.005);
  }
}

function chairBase(M, p) {
  if (p.leg) {
    const [x, z, width, top] = p.leg;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      rb(M.frame, sx * x, top / 2, sz * z, width, top, width, 0.006);
      rb(M.rubber, sx * x, 0.009, sz * z, width + 0.001, 0.018, width + 0.001, 0.004);
      // Stacking/assembly button, small and at a believable joint.
      fastener(M, sx * (x + width / 2), top - 0.032, sz * z, sx > 0 ? '+x' : '-x', 0.0055);
    }
  } else if (p.panel) {
    const [x, width, depth, top] = p.panel;
    for (const side of [-1, 1]) {
      rb(M.frame, side * x, top / 2, 0, width, top, depth, 0.009, { seg: 2, res: 0.14 });
      for (const z of [-depth * 0.38, depth * 0.38]) {
        rb(M.rubber, side * x, 0.006, z, width - 0.008, 0.012, 0.052, 0.004);
        fastener(M, side * (x + width / 2 + 0.0005), top - 0.040, z, side > 0 ? '+x' : '-x');
      }
    }
    const [w, h, d, y, z] = p.bridge;
    rb(M.frame, 0, y, z, w, h, d, 0.007);
    for (const x of [-w * 0.39, w * 0.39]) fastener(M, x, y, z - d / 2 - 0.0005, '-z');
  } else {
    const [x, r, floorZ, topZ, top] = p.sled;
    for (const side of [-1, 1]) {
      beam(M.frame, [side * x, r, -floorZ], [side * x, r, floorZ], r, 8);
      for (const end of [-1, 1]) {
        beam(M.frame, [side * x, r, end * floorZ], [side * x, top, end * topZ], r, 8);
        rb(M.rubber, side * x, 0.006, end * floorZ * 0.78, r * 2.05, 0.012, 0.040, 0.005);
        fastener(M, side * (x + r), top - 0.026, end * topZ, side > 0 ? '+x' : '-x', 0.0055);
      }
    }
  }
}

function runner(M, x, width, depth) {
  // Single continuous rounded rectangular bentwood runner, not overlapping cylinders.
  const height = 0.035, bevel = 0.006, samples = 24, path = [];
  const section = [
    [-width / 2 + bevel, -height / 2, -0.707, -0.707],
    [width / 2 - bevel, -height / 2, 0.707, -0.707],
    [width / 2, -height / 2 + bevel, 0.707, -0.707],
    [width / 2, height / 2 - bevel, 0.707, 0.707],
    [width / 2 - bevel, height / 2, 0.707, 0.707],
    [-width / 2 + bevel, height / 2, -0.707, 0.707],
    [-width / 2, height / 2 - bevel, -0.707, 0.707],
    [-width / 2, -height / 2 + bevel, -0.707, -0.707],
  ];
  const P = [], N = [], U = [], I = [];
  for (let i = 0; i <= samples; i++) {
    const t = -1 + 2 * i / samples, z = t * (depth / 2 - 0.010);
    const y = height / 2 + 0.108 * t * t, angle = Math.atan(0.216 * t / (depth / 2 - 0.010));
    const up = [0, Math.cos(angle), -Math.sin(angle)];
    path.push({ y, z, up });
    const endScale = i === 0 || i === samples ? 0.79 : 1;
    for (const [dx, dy, nx, ny] of section) {
      P.push(x + dx * endScale, y + up[1] * dy * endScale, z + up[2] * dy * endScale);
      N.push(nx, up[1] * ny, up[2] * ny); U.push((z + depth / 2) / 0.8, (dx + dy) / 0.25);
    }
    if (i) for (let k = 0; k < 8; k++) {
      const a = (i - 1) * 8 + k, b = (i - 1) * 8 + (k + 1) % 8;
      I.push(a, b, a + 8, b, b + 8, a + 8);
    }
  }
  // End caps have separate normals so their softly chamfered end-grain reads cleanly.
  for (const i of [0, samples]) {
    const start = P.length / 3, { y, z, up } = path[i], sign = i ? 1 : -1;
    P.push(x, y, z); N.push(0, -up[2] * sign, up[1] * sign); U.push(0.5, 0.5);
    for (const [dx, dy] of section) {
      P.push(x + dx * 0.79, y + up[1] * dy * 0.79, z + up[2] * dy * 0.79);
      N.push(0, -up[2] * sign, up[1] * sign); U.push(dx / width + 0.5, dy / height + 0.5);
    }
    for (let k = 0; k < 8; k++) {
      const tri = [start, start + 1 + k, start + 1 + (k + 1) % 8];
      I.push(...(i ? tri : tri.reverse()));
    }
  }
  const part = { material: M.wood, positions: P, normals: N, uvs: U, indices: I };
  allParts().push(part);
  // A continuous fine glue line across the outer face identifies laminated bentwood.
  const LP = [], LN = [], LU = [], LI = [], side = Math.sign(x);
  for (let i = 1; i < samples; i++) {
    const { y, z, up } = path[i];
    for (const dy of [-0.0007, 0.0007]) {
      LP.push(x + side * (width / 2 + 0.00006), y + up[1] * dy, z + up[2] * dy);
      LN.push(side, 0, 0); LU.push(z, dy);
    }
    if (i > 1) {
      const a = (i - 2) * 2;
      LI.push(...(side > 0 ? [a, a + 1, a + 2, a + 1, a + 3, a + 2]
        : [a, a + 2, a + 1, a + 1, a + 2, a + 3]));
    }
  }
  allParts().push({ material: M.woodEnd, positions: LP, normals: LN, uvs: LU, indices: LI, decal: true });
  return path;
}

function rockerBase(M, p, row) {
  const [x, legW, legD, legZ, low, high] = p.rocker;
  for (const side of [-1, 1]) {
    runner(M, side * x, legW + 0.009, row.d);
    for (const z of [-legZ, legZ]) {
      rb(M.wood, side * x, (low + high) / 2, z, legW, high - low, legD, 0.005);
      // Flush tan dowel plugs and small steel assembly bolts at the runner joint.
      cylinder(M.woodEnd, side * (x + legW / 2 + 0.0005), low + 0.027, z,
        0.006, 0.002, { axis: 'x', seg: 8, res: 1 });
      fastener(M, side * (x + legW / 2 + 0.0007), high - 0.025, z,
        side > 0 ? '+x' : '-x', 0.0055);
    }
  }
}

function fitCatalog(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = min.map(() => -Infinity);
  for (const part of parts) for (let i = 0; i < part.positions.length; i++) {
    min[i % 3] = Math.min(min[i % 3], part.positions[i]); max[i % 3] = Math.max(max[i % 3], part.positions[i]);
  }
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (max[k] - min[k]));
  for (const part of parts) {
    const lo = min.map(() => Infinity), hi = min.map(() => -Infinity);
    for (let i = 0; i < part.positions.length; i++) {
      const k = i % 3, value = (part.positions[i] - min[k]) * scale[k] - (k === 1 ? 0 : target[k] / 2);
      part.positions[i] = value; lo[k] = Math.min(lo[k], value); hi[k] = Math.max(hi[k], value);
    }
    for (let i = 0; i < part.normals.length; i += 3) {
      const n = part.normals.slice(i, i + 3).map((v, k) => v / scale[k]), length = Math.hypot(...n);
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k] / length;
    }
    part.box = { min: lo, max: hi };
  }
}

function compactGeometry() {
  // Merge exact attribute duplicates, especially the kit's repeated cylinder cap centres.
  for (const part of allParts()) {
    const unique = new Map(), remap = [], P = [], N = [], U = [];
    for (let i = 0; i < part.positions.length / 3; i++) {
      const p = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3), uv = part.uvs.slice(i * 2, i * 2 + 2);
      const key = [...p, ...n, ...uv].map(v => Math.round(v * 1e7)).join(',');
      if (!unique.has(key)) { unique.set(key, P.length / 3); P.push(...p); N.push(...n); U.push(...uv); }
      remap.push(unique.get(key));
    }
    const I = [];
    for (let i = 0; i < part.indices.length; i += 3) {
      const [a, b, c] = part.indices.slice(i, i + 3).map(v => remap[v]);
      if (a !== b && b !== c && c !== a) I.push(a, b, c);
    }
    part.positions = P; part.normals = N; part.uvs = U; part.indices = I;
  }
}

async function upholstery(color) {
  const base = srgb(color), tex = await fabricTexture(base, { size: 128, seed: 114 });
  // Retain the weave while making the broad clouding gentler and the original hue clear.
  tex.data = await sharp(tex.data).linear([0.48, 0.48, 0.48], base.map(v => v * 0.52)).jpeg({ quality: 88 }).toBuffer();
  return tex;
}

const ATLAS = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
 <rect width="512" height="256" fill="#eee6d4"/>
 <rect x="10" y="12" width="360" height="103" rx="13" fill="#eee6d4" stroke="#718b90" stroke-width="4"/>
 <text x="190" y="77" text-anchor="middle" font-family="WenQuanYi Zen Hei, sans-serif" font-size="40" fill="#586e72">편히 쉬어요</text>
 <rect x="10" y="137" width="360" height="103" fill="#eee6d4"/>
 <path d="M17 146H363M17 230H363" stroke="#718b90" stroke-width="3" stroke-dasharray="6 6"/>
 <text x="190" y="202" text-anchor="middle" font-family="WenQuanYi Zen Hei, sans-serif" font-size="39" fill="#586e72">도서실 · 쉼</text>
 <rect x="391" y="8" width="115" height="115" fill="#a0b0b3"/>
 <path d="M423 66H477M450 39V93" stroke="#4d6468" stroke-width="11" stroke-linecap="round"/>
</svg>`;

export default async function make(row) {
  const p = ORIGINALS[row.short];
  if (!p) throw Error('Unrecognised prp114 model: ' + row.short);
  const M = { fabric: 0, frame: 1, ivory: 2, thread: 3, hardware: 4, rubber: 5, atlas: 6, wood: 7, woodEnd: 8 };
  const textures = [
    await upholstery(p.main),
    await paintTexture(srgb(p.frame), { size: 128, seed: 214, chips: 1.1 }),
    await paintTexture(srgb(p.ivory), { size: 128, seed: 314, chips: 1.1 }),
    await drawing(ATLAS, 512, 256),
  ];
  const materials = [
    { name: 'Original seat and back colour · woven cover', texture: 0 },
    { name: 'Original blue-grey frame · satin powder coat', texture: 1 },
    { name: 'Original ivory armrests · soft matte paint', texture: 2 },
    { name: 'Matching upholstery thread and welt', color: rgba(p.main, 0.74) },
    { name: 'Blue-grey recessed assembly hardware', color: rgba(p.frame, 0.77) },
    { name: 'Matching rubber glides and stacking pads', color: rgba(p.frame, 0.70) },
    { name: 'Shared Korean woven tags and screw slots', texture: 3 },
  ];
  if (p.rocker) {
    textures.push(await woodTexture({ base: srgb(p.wood), grain: 0.030 }, { size: 128, seed: 414, marks: false }));
    materials.push({ name: 'Original warm tan bentwood and uprights', texture: 4 });
    materials.push({ name: 'Tan dowel endgrain', color: rgba(p.wood, 0.88) });
  }
  seat(M, p); back(M, p); arms(M, p);
  if (p.rocker) rockerBase(M, p, row); else chairBase(M, p);
  compactGeometry();
  fitCatalog(row);
  return { materials, textures, bake: { strength: 0.16, far: 0.20 } };
}

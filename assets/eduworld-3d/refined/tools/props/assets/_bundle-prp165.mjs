import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { drawing } from '../../style.mjs';
import { originalColors, originalLayout } from './_bundle-prp165-source.mjs';

// Every pigment and primary dimension is recovered from this particular original GLB.
const M = { BODY: 0, STEEL: 1, RUBBER: 2, IVORY: 3, GLASS: 4, INK: 5, BUCKET: 6, LABEL: 7, ROD: 8, CLEAT: 9, HUB: 10 };
const small = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.42 });
const round = (m, x, y, z, w, h, d, r = 0.012) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 8, uv: 0.42 });
const cyl = (m, x, y, z, r, length, axis = 'x', seg = 10, bevel = 0) =>
  cylinder(m, x, y, z, r, length, { axis, seg, bevel, res: 3, uv: 0.42 });
const fromPart = (m, p, r = 0.015) => round(m, ...p.center, ...p.size, r);

function bounds(part) {
  part.box = { min: [0, 1, 2].map(k => Math.min(...part.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...part.positions.filter((_, i) => i % 3 === k))) };
}

function beam(m, a, b, w, d = w, rounded = false) {
  const v = b.map((n, k) => n - a[k]), length = Math.hypot(...v);
  const p = rounded ? round(m, 0, 0, 0, w, length, d, Math.min(w, d) * 0.18) : small(m, 0, 0, 0, w, length, d);
  transform(p, { rotX: Math.atan2(v[2], v[1]) * 180 / Math.PI,
    rotZ: -Math.atan2(v[0], Math.hypot(v[1], v[2])) * 180 / Math.PI,
    move: a.map((n, k) => (n + b[k]) / 2) });
  return p;
}

function rod(m, a, b, radius, seg = 8) {
  const v = b.map((n, k) => n - a[k]);
  const p = cyl(m, 0, 0, 0, radius, Math.hypot(...v), 'y', seg);
  transform(p, { rotX: Math.atan2(v[2], v[1]) * 180 / Math.PI,
    rotZ: -Math.atan2(v[0], Math.hypot(v[1], v[2])) * 180 / Math.PI,
    move: a.map((n, k) => (n + b[k]) / 2) });
  return p;
}

function bolt(x, y, z, side, r = 0.012) {
  const p = cyl(M.IVORY, x, y, z, r, 0.006, 'x', 6);
  return p;
}

// One identical safety/hub atlas is embedded in all six models.
async function atlas() {
  const spokes = Array.from({ length: 6 }, (_, i) => {
    const a = i * Math.PI / 3;
    return `<path d="M384 188L${384 + Math.cos(a) * 39} ${188 + Math.sin(a) * 39}" stroke="#52666c" stroke-width="7" stroke-linecap="round"/>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#f3ecd8"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#34434a">
      <rect x="5" y="5" width="246" height="116" rx="10" fill="#f3ecd8" stroke="#697e83" stroke-width="5"/>
      <text x="128" y="54" font-size="34">안전 작업</text><text x="128" y="94" font-size="25">저속 · 주의</text>
      <rect x="261" y="5" width="246" height="116" rx="10" fill="#f3ecd8" stroke="#697e83" stroke-width="5"/>
      <text x="384" y="54" font-size="34">굴착기</text><text x="384" y="94" font-size="25">매일 점검</text>
      <rect x="5" y="133" width="246" height="116" rx="10" fill="#f4e1a8" stroke="#34434a" stroke-width="5"/>
      <path d="M12 238L74 134M65 248L128 134M121 248L185 134M178 248L242 143" stroke="#34434a" stroke-width="19"/>
      <circle cx="384" cy="188" r="51" fill="#eee9d7" stroke="#697e83" stroke-width="5"/>
      <circle cx="384" cy="188" r="43" fill="none" stroke="#52666c" stroke-width="3"/>
      ${spokes}<circle cx="384" cy="188" r="12" fill="#697e83" stroke="#34434a" stroke-width="4"/>
    </g></svg>`, 512, 256);
}

function plate(x, y, z, w, h, side, cell = 0) {
  const p = decal(M.LABEL, x, y, z, w, h, side);
  p.uvs = p.uvs.map((v, i) => (i % 2 ? (cell > 1 ? 0.5 : 0) : (cell % 2 ? 0.5 : 0)) + v * 0.5);
  return p;
}

function hubPrint(x, y, z, diameter, side) {
  const p = decal(M.LABEL, x, y, z, diameter, diameter, side > 0 ? '+x' : '-x');
  p.uvs = p.uvs.map((v, i) => i % 2 ? 0.5 + v * 0.5 : 0.625 + v * 0.25);
}

async function surfaceTexture() {
  // Neutral microtexture keeps each original's blue, pink, green and ivory intact.
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="white"/>
    <path d="M7 15h3m24 27h2m48-32h3M19 92h4m65 22h2M59 68h3M115 41h3" stroke="#f6f6f6" stroke-width="1"/>
    <path d="M16 116h6m72-42h4" stroke="#fafafa" stroke-width="2"/></svg>`, 128, 128);
}

async function glassTexture() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#fafafa"/>
    <path d="M-25 125L70-15h20L-5 125zM34 140L129-1h5L41 140z" fill="white"/></svg>`, 128, 128);
}

function addTracks(l) {
  for (const track of l.tracks) {
    fromPart(M.RUBBER, track, 0.065);
    const side = Math.sign(track.center[0]);
    // Low grousers follow the original tread's footprint; upper pads expose the continuous belt.
    for (let i = 0; i < 9; i++) {
      const z = track.min[2] + 0.15 + i * (track.size[2] - 0.30) / 8;
      small(M.CLEAT, track.center[0], 0.018, z, 0.268, 0.035, 0.055);
      small(M.CLEAT, track.center[0], 0.398, z, 0.255, 0.016, 0.045);
    }
    small(M.STEEL, side * 0.621, 0.316, track.center[2], 0.013, 0.026, track.size[2] - 0.30);
  }
  for (const r of l.rollers) {
    const side = Math.sign(r.center[0]);
    cyl(M.STEEL, ...r.center, r.size[1] / 2, 0.020, 'x', 10);
    cyl(M.INK, r.center[0] + side * 0.010, r.center[1], r.center[2], 0.043, 0.006, 'x', 8);
    bolt(r.center[0] + side * 0.012, r.center[1], r.center[2], side, 0.012);
  }
}

function addWheels(l, W) {
  for (const wheel of l.wheels) {
    const [x, y, z] = wheel.center, side = Math.sign(x), radius = wheel.size[2] / 2;
    // The original 14-sided tire has a 0.660 m diameter and 0.64345 m vertical extent.
    const tire = cyl(M.RUBBER, x, y, z, radius, wheel.size[0], 'x', 14, 0.012);
    transform(tire, { rotX: 90, about: wheel.center });
    cyl(M.HUB, side * 0.663, y, z, 0.198, 0.018, 'x', 12);
    hubPrint(side * 0.673, y, z, 0.27, side);
    cyl(M.STEEL, side * (W / 2 - 0.009), y, z, 0.059, 0.018, 'x', 8);
    for (const a of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) {
      small(M.IVORY, side * 0.677, y + Math.sin(a) * 0.104, z + Math.cos(a) * 0.104, 0.006, 0.018, 0.018);
    }
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const center = [x + side * (wheel.size[0] / 2 + 0.001), y + Math.cos(a) * 0.274, z + Math.sin(a) * 0.274];
      const rib = small(M.CLEAT, ...center, 0.005, 0.018, 0.075);
      transform(rib, { rotX: a * 180 / Math.PI + 15, about: center });
    }
  }
  const zs = [...new Set(l.wheels.map(p => p.center[2]))];
  for (const z of zs) cyl(M.CLEAT, 0, l.wheels[0].center[1], z, 0.035, 1.2272, 'x', 8);
}

function addChassis(l, tracked) {
  fromPart(tracked ? M.STEEL : M.CLEAT, l.chassis, 0.025);
  const slew = l.components.find(p => p.material === 1 && Math.abs(p.size[0] - 1) < 0.0001 && Math.abs(p.size[1] - 0.14) < 0.0001);
  cyl(M.STEEL, ...slew.center, 0.5, slew.size[1], 'y', 14, 0.01);
  cyl(M.INK, 0, slew.center[1] + 0.074, slew.center[2], 0.41, 0.012, 'y', 12);
  fromPart(M.BODY, l.base, 0.027);
}

function pane(p, m, outset = 0, grow = 1) {
  const side = Math.abs(p.size[0]) < 0.0001 ? Math.sign(p.center[0]) : 0;
  const end = side ? 0 : Math.sign(p.center[2] - p.cabZ);
  const right = q => side ? -side * q[2] : end * q[0];
  const bottom = p.points.filter(q => q[1] < p.center[1]).sort((a, b) => right(a) - right(b));
  const top = p.points.filter(q => q[1] > p.center[1]).sort((a, b) => right(a) - right(b));
  const points = [bottom[0], bottom[bottom.length - 1], top[top.length - 1], top[0]];
  const a = points[1].map((v, k) => v - points[0][k]), b = points[3].map((v, k) => v - points[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n), normal = n.map(v => v / len);
  const part = decal(m, 0, 0, 0, 1, 1, '+z');
  part.positions = points.flatMap(q => q.map((v, k) => p.center[k] + (v - p.center[k]) * grow + normal[k] * outset));
  part.normals = Array.from({ length: 4 }, () => normal).flat();
  bounds(part);
  return part;
}

function addCab(l, variant) {
  const c = l.cab, [x, y, z] = c.center;
  const shell = fromPart(M.BODY, c, 0.018);
  // Preserve the source cab's tapered front/rear glazing instead of substituting a square cabin.
  for (let i = 0; i < shell.positions.length; i += 3) {
    const t = (shell.positions[i + 1] - c.min[1]) / c.size[1];
    const q = (shell.positions[i + 2] - c.min[2]) / c.size[2];
    const a = (c.size[2] - 0.27 * t) / c.size[2], b = (0.19 - 0.27 * q) / c.size[1];
    shell.positions[i + 2] = c.min[2] + 0.19 * t + q * (c.size[2] - 0.27 * t);
    const n = shell.normals.slice(i, i + 3), nn = [n[0], n[1] - n[2] * b / a, n[2] / a];
    const len = Math.hypot(...nn); nn.forEach((v, k) => { shell.normals[i + k] = v / len; });
  }
  bounds(shell);
  round(M.BODY, x, c.max[1] + 0.019, z + 0.055, 0.66, 0.042, 0.52, 0.012);
  for (const p of l.panes) {
    const data = { ...p, cabZ: z };
    pane(data, M.INK, -0.0005, 1.035);
    pane(data, M.GLASS, 0.0015);
  }
  for (const side of [-1, 1]) {
    const sx = side * 0.321;
    // Door latch, hinges, access step and handhold sit on the original cab sides.
    small(M.IVORY, sx, l.base.center[1] + 0.05, z + 0.058, 0.022, 0.025, 0.13);
    for (const yy of [y - 0.22, y + 0.20]) small(M.STEEL, sx, yy, z - 0.205, 0.015, 0.04, 0.025);
    round(M.STEEL, side * 0.365, l.base.min[1] - 0.025, z + 0.05, 0.12, 0.032, 0.25, 0.007);
    small(M.INK, side * 0.367, l.base.min[1] - 0.007, z + 0.05, 0.085, 0.004, 0.015);
    beam(M.IVORY, [side * 0.326, y - 0.29, z + 0.22], [side * 0.326, y - 0.08, z + 0.22], 0.015, 0.016);
    small(M.STEEL, side * 0.332, l.base.center[1] + 0.005, z + 0.224, 0.004, 0.19, 0.007);
  }
  plate(0.3345, l.base.center[1] - 0.075, z - 0.10, 0.18, 0.073, '+x', 0);
  const front = l.panes.find(p => p.size[0] > 0.1 && p.center[2] > z);
  beam(M.INK, [-0.17, y - 0.19, front.center[2] + 0.024], [0.12, y - 0.12, front.center[2] + 0.017], 0.009, 0.010);
  plate(0.02, c.max[1] + 0.020, z + 0.317, 0.29, 0.038, '+z', 1);
  for (const mirror of l.mirrors) {
    fromPart(M.BODY, mirror, 0.012);
    const side = Math.sign(mirror.center[0]);
    small(M.STEEL, side * 0.355, mirror.center[1], mirror.center[2], 0.15, 0.018, 0.018);
    decal(M.GLASS, mirror.center[0], mirror.center[1], mirror.max[2] + 0.001, 0.079, 0.052, '+z');
  }
}

function addEngine(l, variant) {
  const e = l.engine;
  // Reviewer fix: beside the cabin, behind its front glazing, with a side-facing service grille.
  const x = e.center[0], y = e.center[1], z = l.cab.center[2] - 0.11;
  round(M.BODY, x, y, z, ...e.size, 0.024);
  round(M.BODY, x, e.max[1] + 0.008, z, e.size[0] - 0.025, 0.022, e.size[2] - 0.025, 0.009);
  const sideX = e.min[0] - 0.0005;
  for (let i = 0; i < 5; i++) small(M.INK, sideX, y - 0.085 + i * 0.045, z - 0.035, 0.004, 0.015, 0.34);
  small(M.IVORY, sideX - 0.0002, y + 0.18, z + 0.15, 0.008, 0.025, 0.085);
  for (const yy of [y - 0.18, y + 0.18]) for (const zz of [z - 0.27, z + 0.28]) bolt(sideX - 0.001, yy, zz, -1, 0.009);
  plate(sideX - 0.002, y - 0.18, z + 0.04, 0.31, 0.085, '-x', 0);
  // Small unpainted cap and a body-coloured raised access seam.
  cyl(M.STEEL, x - 0.04, e.max[1] + 0.030, z - 0.19, 0.034, 0.018, 'y', 8);
  small(M.BODY, x, y - 0.17, z + 0.391, 0.44, 0.014, 0.009);
  if (variant === 2) beam(M.STEEL, [-0.52, l.base.min[1], z - 0.24], [-0.52, y - 0.05, z - 0.33], 0.024, 0.028);
}

function addBoom(l, H, variant) {
  const { foot: a, crown: b, wrist: c } = l;
  beam(M.BODY, a, b, 0.17, 0.16, true);
  beam(M.BODY, b, c, 0.17, 0.14, true);
  for (const [p, r] of [[a, 0.073], [b, 0.1051], [c, 0.064]]) {
    const centerY = p === b ? H - r : p[1];
    cyl(M.STEEL, p[0], centerY, p[2], r, 0.27, 'x', 12, 0.006);
    for (const side of [-1, 1]) bolt(p[0] + side * 0.139, centerY, p[2], side, 0.020);
  }
  // Hydraulic barrel/rod pairs follow the two original links, clear of the windshield.
  const mix = (p, q, t, dx = 0, dz = 0) => p.map((v, k) => v + (q[k] - v) * t + (k === 0 ? dx : k === 2 ? dz : 0));
  rod(M.INK, mix(a, b, 0.10, 0.13, -0.05), mix(a, b, 0.63, 0.13, -0.05), 0.031);
  rod(M.ROD, mix(a, b, 0.61, 0.13, -0.05), mix(a, b, 0.91, 0.13, -0.05), 0.014);
  rod(M.INK, mix(b, c, 0.08, 0.13, 0.04), mix(b, c, 0.58, 0.13, 0.04), 0.026);
  rod(M.ROD, mix(b, c, 0.56, 0.13, 0.04), mix(b, c, 0.89, 0.13, 0.04), 0.013);
  for (const dx of [0.105, 0.121]) beam(M.RUBBER, mix(a, b, 0.12, dx, 0.086), mix(a, b, 0.88, dx, 0.086), 0.008, 0.009);
  if (variant === 1) {
    beam(M.BODY, mix(b, c, 0.31), mix(b, c, 0.51), 0.19, 0.16, true);
    bolt(b[0] + 0.103, mix(b, c, 0.40)[1], mix(b, c, 0.40)[2], 1, 0.018);
  }
  if (variant === 2) beam(M.STEEL, mix(a, b, 0.10, -0.105, 0.04), mix(a, b, 0.84, -0.105, 0.04), 0.026, 0.036);
}

function addBucket(l, D) {
  const b = l.bucket, [x, y, z] = b.center;
  round(M.BUCKET, x, b.min[1] + 0.025, z, b.size[0], 0.05, b.size[2], 0.010);
  for (const side of [-1, 1]) {
    round(M.BODY, x + side * (b.size[0] / 2 - 0.02), y, z, 0.04, b.size[1], b.size[2], 0.012);
    small(M.STEEL, x + side * 0.335, b.min[1] + 0.08, z + 0.01, 0.012, 0.028, 0.37);
  }
  round(M.BODY, x, y - 0.02, b.max[2] - 0.025, b.size[0] - 0.07, b.size[1] - 0.04, 0.05, 0.010);
  small(M.STEEL, x, b.min[1] + 0.055, b.min[2] + 0.02, b.size[0] - 0.06, 0.025, 0.04);
  for (const source of l.teeth) {
    const tooth = small(M.ROD, ...source.center, ...source.size);
    // A softly tapered cutting tip retains the original root size, position and tooth count.
    for (let i = 0; i < tooth.positions.length; i += 3) if (tooth.positions[i + 2] < source.center[2]) {
      tooth.positions[i] = source.center[0] + (tooth.positions[i] - source.center[0]) * 0.78;
      tooth.positions[i + 1] = source.center[1] + (tooth.positions[i + 1] - source.center[1]) * 0.72;
      tooth.positions[i + 2] = -D / 2;
    }
    bounds(tooth);
  }
  for (const side of [-1, 1]) for (const [zz, length] of [[z - 0.10, 0.075], [z + 0.07, 0.036]]) {
    decal(M.STEEL, x + side * 0.3505, b.min[1] + 0.071, zz, length, 0.004, side > 0 ? '+x' : '-x');
  }
  beam(M.BODY, l.wrist, [x, y + 0.09, z + 0.13], 0.09, 0.09);
  for (const side of [-1, 1]) bolt(x + side * 0.061, y + 0.10, z + 0.12, side, 0.021);
}

function fit(row) {
  const parts = allParts(), structural = parts.filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...structural.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...structural.map(p => p.box.max[k])));
  const target = [row.w, row.h, row.d], scales = target.map((v, k) => v / (max[k] - min[k]));
  // Only floating-point/catalog rounding is corrected. A changed wheelbase cannot be hidden by scaling.
  if (scales.some(v => Math.abs(v - 1) > 0.0001)) throw new Error(`${row.short}: unexpected source fit ${scales}`);
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - min[k]) * scales[k] - (k === 1 ? 0 : target[k] / 2);
      const n = part.normals.slice(i, i + 3).map((v, k) => v / scales[k]);
      const len = Math.hypot(...n) || 1; n.forEach((v, k) => { part.normals[i + k] = v / len; });
    }
    bounds(part);
  }
}

function compactParts() {
  // Cylinder cap centres and coincident bevel endpoints need only one identical vertex.
  for (const p of allParts()) {
    const positions = [], normals = [], uvs = [], remap = [], seen = new Map();
    for (let i = 0; i < p.positions.length / 3; i++) {
      const pos = p.positions.slice(i * 3, i * 3 + 3), n = p.normals.slice(i * 3, i * 3 + 3), uv = p.uvs.slice(i * 2, i * 2 + 2);
      const key = [...pos, ...n, ...uv].map(v => v.toFixed(7)).join(',');
      let index = seen.get(key);
      if (index === undefined) { index = positions.length / 3; seen.set(key, index); positions.push(...pos); normals.push(...n); uvs.push(...uv); }
      remap.push(index);
    }
    p.positions = positions; p.normals = normals; p.uvs = uvs;
    p.indices = p.indices.map(i => remap[i]);
  }
}

export default async function make(row) {
  const colors = originalColors(row.short), l = originalLayout(row.short);
  const tracked = row.short.includes('tracked-excavator');
  const variant = row.short.includes('-003-') ? 1 : row.short.includes('-002-') ? 2 : 0;
  const color = key => [...colors[key], 1];
  const materials = [
    { name: 'Original body pigment: cab, engine, boom and bucket sides', color: color('body'), texture: 1 },
    { name: 'Original blue-grey structural steel', color: color('steel'), texture: 1 },
    { name: 'Original tire and track rubber', color: color('rubber'), texture: 1 },
    { name: 'Original ivory door fittings and fasteners', color: color('fitting'), texture: 1 },
    { name: 'Original opaque blue cab glazing', color: color('glass'), texture: 2 },
    { name: 'Original dark seals and hydraulic barrels', color: color('ink'), texture: 1 },
    { name: 'Original dark bucket floor', color: color('cleat'), texture: 1 },
    { name: 'Shared Korean safety and hub details', texture: 0 },
    { name: 'Original warm ivory piston rods', color: color('cream'), texture: 1 },
    { name: 'Original blue-grey tread cleats and axles', color: color('cleat'), texture: 1 },
    { name: 'Original warm ivory wheel hubs', color: color('ivory'), texture: 1 },
  ];
  if (tracked) addTracks(l); else addWheels(l, row.w);
  addChassis(l, tracked);
  addCab(l, variant);
  addEngine(l, variant);
  addBoom(l, row.h, variant);
  addBucket(l, row.d);
  fit(row);
  compactParts();
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds 6000`);
  return { materials, textures: [await atlas(), await surfaceTexture(), await glassTexture()], bake: { strength: 0.16, far: 0.12, rays: 24 } };
}

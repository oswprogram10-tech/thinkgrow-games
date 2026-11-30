// A small two-tier tea tower, its original teapot, bamboo, lantern and pond bridge.
// The street entrance is a working garden gate at the catalog's +z boundary.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, woodTexture, roofTexture,
  concreteTexture, glassTexture, drawing,
} from '../../style.mjs';

const M = {
  wall: 0, timber: 1, roof: 2, stone: 3, glass: 4, art: 5,
  jade: 6, brass: 7, leaf: 8, bamboo: 9, bridge: 10, water: 11,
  oak: 12, cream: 13, dark: 14, pink: 15, light: 16, metal: 17,
};
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
// glTF factors are linear; the shared palette and the JPEG/PNG recipes are sRGB.
const color = c => [...c.map(v => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const soften = { seg: 1, res: 10 };

// A small local mesh helper, for the curved hip roofs and ceramic shapes only.
function surface(material, points, faces, uv = null) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (const face of faces) {
    const v = face.map(i => points[i]);
    const a = v[1].map((n, k) => n - v[0][k]);
    const b = v[2].map((n, k) => n - v[0][k]);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const len = Math.hypot(...n) || 1, start = positions.length / 3;
    v.forEach((p, i) => {
      positions.push(...p); normals.push(...n.map(x => x / len));
      uvs.push(...(uv ? uv[face[i]] : [p[0], p[2]]));
    });
    for (let i = 1; i < v.length - 1; i++) indices.push(start, start + i, start + i + 1);
  }
  const part = { material, positions, normals, uvs, indices, box: {
    min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))),
    max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))),
  } };
  allParts().push(part);
  return part;
}

function beam(mat, a, b, width = 0.045, depth = width) {
  const [dx, dy, dz] = b.map((v, k) => v - a[k]);
  const part = box(mat, 0, 0, 0, width, Math.hypot(dx, dy, dz), depth);
  transform(part, {
    rotX: Math.atan2(dz, Math.hypot(dx, dy)) * 180 / Math.PI,
    rotZ: -Math.atan2(dx, dy) * 180 / Math.PI,
    move: a.map((v, k) => (v + b[k]) / 2),
  });
  return part;
}

function hip(cx, y, cz, w, d, h) {
  const profile = [[1, 0.035], [0.80, 0.09], [0.43, h * 0.62], [0.045, h]];
  const points = [], uv = [], corners = [[-1, -1], [-1, 1], [1, 1], [1, -1]];
  for (const [s, dy] of profile) for (const [x, z] of corners) {
    points.push([cx + x * w * s / 2, y + dy, cz + z * d * s / 2]);
    uv.push([(x * w * s / 2 + z * d * s / 2) / 1.3, dy / 0.78]);
  }
  const faces = [];
  for (let r = 0; r < profile.length - 1; r++) for (let c = 0; c < 4; c++) {
    const k = r * 4 + c, next = r * 4 + (c + 1) % 4;
    faces.push([k, next, next + 4, k + 4]);
  }
  faces.push([12, 13, 14, 15]);
  surface(M.roof, points, faces, uv);
  // Continuous rounded eaves, with a soft upturn on each hip.
  for (const s of [-1, 1]) {
    box(M.timber, cx, y - 0.012, cz + s * (d / 2 - 0.035), w, 0.10, 0.075);
    box(M.timber, cx + s * (w / 2 - 0.035), y - 0.012, cz, 0.075, 0.10, d);
  }
  for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) {
    beam(M.jade, points[r * 4 + c].map((v, k) => v + (k === 1 ? 0.025 : 0)),
      points[(r + 1) * 4 + c].map((v, k) => v + (k === 1 ? 0.025 : 0)), 0.065);
  }
  // Exposed timber rafter ends have a little painted dancheong band.
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) {
    const x = cx - w * 0.43 + i * w * 0.14333;
    box(M.oak, x, y - 0.074, cz + s * (d / 2 - 0.14), 0.07, 0.09, 0.31);
  }
}

function lathe(mat, cx, cz, profile, segments = 12) {
  const positions = [], normals = [], uvs = [], indices = [];
  profile.forEach(([r, y], row) => {
    const before = profile[Math.max(0, row - 1)], after = profile[Math.min(profile.length - 1, row + 1)];
    const dr = after[0] - before[0], dy = after[1] - before[1], len = Math.hypot(dr, dy) || 1;
    for (let i = 0; i <= segments; i++) {
      const a = i / segments * Math.PI * 2;
      positions.push(cx + r * Math.cos(a), y, cz + r * Math.sin(a));
      normals.push(dy / len * Math.cos(a), -dr / len, dy / len * Math.sin(a));
      uvs.push(i / segments, row / (profile.length - 1));
    }
  });
  for (let row = 0; row < profile.length - 1; row++) for (let i = 0; i < segments; i++) {
    const k = row * (segments + 1) + i;
    indices.push(k, k + segments + 1, k + segments + 2, k, k + segments + 2, k + 1);
  }
  const part = { material: mat, positions, normals, uvs, indices, box: {
    min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))),
  } };
  allParts().push(part);
  return part;
}

function atlasRect(x, y, z, w, h, facing, rect) {
  const p = decal(M.art, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => ((i % 2 ? v : u) + n * (i % 2 ? rh : rw)) / 512);
  return p;
}

function windowPane(x, y, z, w, h, facing = '+z', interior = false) {
  const side = facing.endsWith('x');
  const out = facing.startsWith('-') ? -1 : 1;
  const at = (u, v, n) => side ? [x + n * out, y + v, z + u] : [x + u, y + v, z + n * out];
  const part = (mat, u, v, n, bw, bh, bd) => {
    const p = at(u, v, n);
    return box(mat, ...p, side ? bd : bw, bh, side ? bw : bd);
  };
  part(M.timber, 0, 0, 0.02, w + 0.14, h + 0.14, 0.09);
  const glassAt = at(0, 0, 0.073);
  decal(M.glass, ...glassAt, w, h, facing);
  if (interior) {
    const insideAt = at(0, -h * 0.12, 0.075);
    atlasRect(...insideAt, w * 0.88, h * 0.73, facing, [0, 256, 256, 256]);
  }
  for (const s of [-1, 1]) part(M.oak, s * w / 2, 0, 0.09, 0.045, h + 0.05, 0.055);
  // Lattice is close to the glass: one outward face per thin strip is enough.
  for (const v of [-h / 2, 0, h / 2]) {
    decal(M.oak, ...at(0, v, 0.123), w + 0.07, 0.043, facing);
  }
  for (const u of [-w / 6, w / 6]) {
    decal(M.oak, ...at(u, h * 0.14, 0.125), 0.027, h * 0.72, facing);
  }
  part(M.stone, 0, -h / 2 - 0.09, 0.05, w + 0.24, 0.10, 0.25);
}

function plant(x, z, size = 1, flowers = false) {
  const y = 0.18;
  cylinder(M.bridge, x, y + 0.13 * size, z, 0.16 * size, 0.26 * size, { seg: 8, res: 1 });
  cylinder(M.oak, x, y + 0.26 * size, z, 0.175 * size, 0.055 * size, { seg: 8, res: 1 });
  cylinder(M.dark, x, y + 0.29 * size, z, 0.142 * size, 0.015, { seg: 8, res: 1 });
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4, xx = x + Math.cos(a) * 0.08 * size, zz = z + Math.sin(a) * 0.08 * size;
    beam(M.bamboo, [x, y + 0.27 * size, z], [xx, y + (0.56 + i * 0.04) * size, zz], 0.025 * size);
    const cy = y + (0.49 + i * 0.05) * size, r = 0.12 * size;
    const leaf = surface(flowers && i === 1 ? M.pink : M.leaf,
      [[xx, cy + r, zz], [xx - r, cy, zz], [xx, cy, zz + r], [xx + r, cy, zz], [xx, cy, zz - r], [xx, cy - r, zz]],
      [[0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4], [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1]]);
    transform(leaf, { rotY: i * 47, about: [xx, y + 0.5 * size, zz] });
  }
}

function cullBuriedBoxFaces() {
  const parts = allParts();
  const solids = parts.filter(p => !p.decal && p.positions.length >= 72 &&
    p.normals.every((n, i) => {
      const axis = Math.floor(i / 3) * 3;
      return Math.abs(Math.abs(p.normals[axis]) + Math.abs(p.normals[axis + 1]) +
        Math.abs(p.normals[axis + 2]) - 1) < 1e-6;
    }));
  for (const p of parts) {
    if (p.decal || p.positions.length !== 72 || p.indices.length !== 36) continue;
    const positions = [], normals = [], uvs = [], indices = [];
    for (let f = 0; f < 6; f++) {
      const points = Array.from({ length: 4 }, (_, i) => p.positions.slice((f * 4 + i) * 3, (f * 4 + i + 1) * 3));
      const n = p.normals.slice(f * 12, f * 12 + 3);
      const axis = n.findIndex(v => Math.abs(v) > 0.9999);
      const hidden = axis >= 0 && solids.some(q => q !== p &&
        points.every(v => v.every((x, k) => x >= q.box.min[k] - 1e-6 && x <= q.box.max[k] + 1e-6)) &&
        (n[axis] > 0 ? q.box.max[axis] > points[0][axis] + 1e-5 : q.box.min[axis] < points[0][axis] - 1e-5));
      if (hidden) continue;
      const start = positions.length / 3;
      positions.push(...p.positions.slice(f * 12, f * 12 + 12));
      normals.push(...p.normals.slice(f * 12, f * 12 + 12));
      uvs.push(...p.uvs.slice(f * 8, f * 8 + 8));
      for (const index of p.indices.slice(f * 6, f * 6 + 6)) indices.push(start + index - f * 4);
    }
    p.positions = positions; p.normals = normals; p.uvs = uvs; p.indices = indices;
  }
  for (let i = parts.length - 1; i >= 0; i--) if (!parts[i].positions.length) parts.splice(i, 1);
  // Plain colours do not need UV seams or repeated cap-centre vertices.
  for (const p of parts) {
    if (p.material < M.jade) continue;
    const positions = [], normals = [], uvs = [], map = new Map(), remap = [];
    for (let i = 0; i < p.positions.length / 3; i++) {
      const at = p.positions.slice(i * 3, i * 3 + 3), n = p.normals.slice(i * 3, i * 3 + 3);
      const key = [...at, ...n].map(v => v.toFixed(6)).join(',');
      if (!map.has(key)) {
        map.set(key, positions.length / 3); positions.push(...at); normals.push(...n); uvs.push(0, 0);
      }
      remap.push(map.get(key));
    }
    p.positions = positions; p.normals = normals; p.uvs = uvs;
    p.indices = p.indices.map(i => remap[i]);
  }
}

async function signs() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <rect width="512" height="512" fill="${c.cream}"/>
    <rect x="3" y="3" width="506" height="90" rx="9" fill="${c.cream}" stroke="${c.brass}" stroke-width="5"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${c.charcoal}">
      <text x="256" y="48" font-size="31">전통 다원 &amp; 연못 정자</text>
      <text x="256" y="77" font-size="17" letter-spacing="6">차와 연꽃이 머무는 곳</text>
      <rect x="2" y="101" width="250" height="65" rx="6" fill="${c.teal}"/>
      <text x="127" y="143" font-size="28" fill="${c.ivory}">차 한 잔의 쉼</text>
      <rect x="3" y="173" width="120" height="63" rx="5" fill="${c.navy}"/>
      <text x="63" y="218" font-size="40" fill="${c.ivory}">12-3</text>
      <rect x="130" y="173" width="123" height="63" rx="5" fill="${c.sage}"/>
      <text x="192" y="216" font-size="32">영업중</text>
      <rect x="261" y="102" width="246" height="277" rx="5" fill="${c.charcoal}" stroke="${c.brass}" stroke-width="5"/>
      <g fill="${c.cream}">
        <text x="384" y="150" font-size="32">오늘의 차</text>
        <text x="384" y="202" font-size="27">녹차 · 유자차</text>
        <text x="384" y="246" font-size="27">대추차 · 다과</text>
        <text x="384" y="292" font-size="24">잠시 쉬어 가요</text>
        <path d="M349 319h55v23q-27 24-55 0z M405 323q30 0 20 18h-20" fill="none" stroke="${c.butter}" stroke-width="5"/>
        <path d="M365 313q-12-13 0-23 M388 313q-12-13 0-23" fill="none" stroke="${c.cream}" stroke-width="3"/>
      </g>
    </g>
    <g transform="translate(0 256)">
      <rect width="256" height="256" fill="${c.sand}"/>
      <rect x="12" y="10" width="232" height="180" fill="${c.warmGrey}"/>
      <path d="M10 20h236M10 82h236M10 144h236" stroke="${hex(WOODS.walnut.base)}" stroke-width="12"/>
      <g fill="${c.teal}" stroke="${c.cream}" stroke-width="3">
        <path d="M33 48q-8-17 4-25h25q12 8 4 25v19H33z M100 49q-8-13 3-21h24q11 8 3 21v18h-30z"/>
        <path d="M163 50q-6-16 3-24h28q10 8 3 24v17h-34z"/>
      </g>
      <g fill="${c.cream}"><path d="M30 111h31l-7 20H37z M83 111h31l-7 20H90z M136 111h31l-7 20h-17z M188 111h31l-7 20h-17z"/></g>
      <rect x="31" y="157" width="39" height="28" rx="5" fill="${c.clay}"/>
      <rect x="93" y="153" width="30" height="32" rx="5" fill="${c.brass}"/>
      <rect x="159" y="157" width="48" height="28" rx="5" fill="${c.sage}"/>
      <path d="M0 195h256v61H0z" fill="${hex(WOODS.oak.base)}"/>
      <ellipse cx="126" cy="207" rx="74" ry="14" fill="${hex(WOODS.walnut.base)}"/>
      <path d="M97 191q-6-16 8-21h27q14 5 8 21z M139 178l20-10-9 19" fill="${c.teal}"/>
      <path d="M74 197h19l-4 10H78z M166 197h19l-4 10h-11z" fill="${c.cream}"/>
      <path d="M0 0h25l-7 181H0z M256 0h-25l7 181h18z" fill="${c.ivory}"/>
      <path d="M31 12h37L195 248h-39z" fill="${c.sky}" opacity=".18"/>
    </g>
  </svg>`, 512, 512);
}

export default async function make(row) {
  const cx = -0.67, cz = -0.52;
  // Exact catalog footprint; all ornaments and the open gate remain inside it.
  box(M.stone, 0, 0.06, 0, row.w, 0.12, row.d);
  box(M.cream, 0, 0.15, 0, 5.00, 0.06, 4.70);
  for (const s of [-1, 1]) {
    box(M.leaf, s * 2.43, 0.19, 0, 0.13, 0.08, 4.56);
    box(M.leaf, 0, 0.19, s * 2.24, 4.72, 0.08, 0.13);
  }
  // Tower on its original stepped, offset foundation.
  roundedBox(M.stone, cx, 0.285, cz, 3.02, 0.21, 2.76, 0.035, { ...soften, uv: 1.4 });
  box(M.timber, cx, 0.425, cz, 2.91, 0.09, 2.64);
  box(M.wall, cx, 1.32, cz, 2.70, 1.70, 2.40, { res: 0.65, uv: 1.4 });
  for (const x of [-2.005, -1.13, -0.23, 0.665]) {
    box(M.timber, x, 1.32, 0.71, 0.105, 1.74, 0.12);
    box(M.timber, x, 1.32, -1.745, 0.10, 1.74, 0.10);
  }
  for (const x of [-1.985, 0.645]) for (const z of [-1.68, -0.52, 0.65]) {
    box(M.timber, x, 1.32, z, 0.11, 1.74, 0.11);
  }
  for (const y of [0.58, 2.09]) {
    box(M.timber, cx, y, 0.72, 2.78, 0.10, 0.12);
    box(M.timber, cx, y, -1.75, 2.78, 0.10, 0.10);
    for (const x of [-2.04, 0.70]) box(M.timber, x, y, cz, 0.10, 0.10, 2.49);
  }
  // Lower shoji entrance, round tea window, and a display toward the pond.
  box(M.timber, cx, 1.23, 0.757, 0.92, 1.49, 0.10);
  for (const dx of [-0.215, 0.215]) {
    decal(M.glass, cx + dx, 1.29, 0.814, 0.36, 1.16, '+z');
    for (const x of [-0.18, 0, 0.18]) decal(M.oak, cx + dx + x, 1.29, 0.846, 0.025, 1.18, '+z');
    for (const y of [0.73, 1.16, 1.63, 1.86]) decal(M.oak, cx + dx, y, 0.849, 0.38, 0.027, '+z');
    box(M.timber, cx + dx, 0.66, 0.83, 0.39, 0.20, 0.035);
  }
  box(M.brass, cx + 0.085, 1.16, 0.863, 0.035, 0.21, 0.04);
  roundedBox(M.stone, cx, 0.285, 1.00, 1.11, 0.21, 0.48, 0.025, soften);
  // The round window is one of the original building's identifying details.
  cylinder(M.timber, -1.58, 1.32, 0.752, 0.345, 0.09, { axis: 'z', seg: 16, res: 1 });
  cylinder(M.glass, -1.58, 1.32, 0.803, 0.285, 0.024, { axis: 'z', seg: 16, res: 1 });
  box(M.oak, -1.58, 1.32, 0.826, 0.035, 0.54, 0.035);
  box(M.oak, -1.58, 1.32, 0.827, 0.54, 0.035, 0.035);
  windowPane(0.69, 1.29, -0.36, 1.15, 0.86, '+x', true);
  windowPane(-2.035, 1.29, -0.52, 1.02, 0.86, '-x', true);
  for (const x of [-1.55, 0.18]) windowPane(x, 1.29, -1.74, 0.58, 0.86, '-z', true);
  // Front name board, suspended directly from the first eave.
  roundedBox(M.timber, cx, 1.985, 0.89, 2.78, 0.40, 0.12, 0.035, soften);
  atlasRect(cx, 1.99, 0.956, 2.66, 0.35, '+z', [0, 0, 512, 96]);
  hip(cx, 2.23, cz, 3.38, 3.04, 0.63);

  box(M.wall, cx, 3.17, cz, 2.02, 1.08, 1.84, { res: 0.60, uv: 1.3 });
  for (const x of [-1.65, 0.31]) for (const z of [-1.41, 0.37]) box(M.timber, x, 3.17, z, 0.09, 1.09, 0.09);
  for (const z of [-1.45, 0.41]) for (const y of [2.66, 3.64]) box(M.timber, cx, y, z, 2.09, 0.09, 0.08);
  for (const x of [-1.67, 0.33]) for (const y of [2.66, 3.64]) box(M.timber, x, y, cz, 0.08, 0.09, 1.85);
  for (const x of [-1.12, -0.22]) windowPane(x, 3.16, 0.406, 0.47, 0.63, '+z');
  windowPane(0.35, 3.17, -0.52, 0.90, 0.61, '+x');
  windowPane(-1.69, 3.17, -0.52, 0.90, 0.61, '-x');
  windowPane(cx, 3.16, -1.45, 0.90, 0.63, '-z');
  hip(cx, 3.77, cz, 2.60, 2.38, 0.69);

  // Celadon teapot finial, with a real open handle, tapered spout and gold lid.
  box(M.timber, cx, 4.49, cz, 0.85, 0.10, 0.69);
  cylinder(M.brass, cx, 4.555, cz, 0.245, 0.04, { seg: 12, res: 1 });
  lathe(M.jade, cx, cz, [[0, 4.56], [0.19, 4.56], [0.31, 4.66], [0.36, 4.85], [0.30, 5.03], [0.20, 5.09]], 12);
  lathe(M.jade, cx, cz, [[0.23, 5.09], [0.23, 5.13], [0.13, 5.19], [0, 5.19]], 12);
  lathe(M.brass, cx, cz, [[0, 5.18], [0.065, 5.18], [0.065, 5.25], [0, row.h]], 10);
  // Handle lies in the front plane, like the original tea silhouette.
  const hp = [], hf = [], handleX = cx + 0.32;
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    for (const [r, dz] of [[0.25, -0.045], [0.155, -0.045], [0.25, 0.045], [0.155, 0.045]]) {
      hp.push([handleX + Math.cos(a) * r, 4.83 + Math.sin(a) * r, cz + dz]);
    }
  }
  for (let i = 0; i < 12; i++) {
    const k = i * 4, n = (i + 1) % 12 * 4;
    hf.push([k, k + 1, n + 1, n], [k + 2, n + 2, n + 3, k + 3], [k, n, n + 2, k + 2], [k + 1, k + 3, n + 3, n + 1]);
  }
  surface(M.jade, hp, hf);
  const spout = surface(M.jade, [
    [cx - 0.25, 4.70, cz - 0.10], [cx - 0.25, 4.70, cz + 0.10],
    [cx - 0.29, 4.92, cz - 0.10], [cx - 0.29, 4.92, cz + 0.10],
    [cx - 0.58, 5.06, cz - 0.055], [cx - 0.58, 5.06, cz + 0.055],
    [cx - 0.56, 4.93, cz - 0.055], [cx - 0.56, 4.93, cz + 0.055],
  ], [[0, 1, 7, 6], [2, 4, 5, 3], [0, 6, 4, 2], [1, 3, 5, 7], [4, 6, 7, 5]]);
  spout.box.min[0] -= 0.001;

  // Long pond along the original east side, low coping and lotus islands.
  roundedBox(M.stone, 1.59, 0.205, -0.02, 1.52, 0.13, 3.98, 0.055, soften);
  box(M.water, 1.59, 0.262, -0.02, 1.32, 0.026, 3.77);
  for (const x of [0.88, 2.30]) box(M.stone, x, 0.29, -0.02, 0.10, 0.10, 3.98);
  for (const z of [-1.96, 1.92]) box(M.stone, 1.59, 0.29, z, 1.51, 0.10, 0.10);
  for (const [x, z] of [[1.28, -1.36], [1.85, -0.63], [1.36, 1.42]]) {
    cylinder(M.leaf, x, 0.285, z, 0.19, 0.025, { seg: 8, res: 1 });
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI / 3;
      const p = box(M.pink, x, 0.328, z, 0.19, 0.07, 0.06);
      transform(p, { rotY: a * 180 / Math.PI, about: [x, 0.328, z] });
    }
    cylinder(M.light, x, 0.366, z, 0.035, 0.025, { seg: 6, res: 1 });
  }
  for (const [x, z] of [[1.70, -1.60], [1.26, -0.32], [1.88, 1.31]]) {
    const p = decal(M.cream, x, 0.278, z, 0.23, 0.025, 'up');
    transform(p, { rotY: 13, about: [x, 0.278, z] });
  }
  // Vermilion footbridge: an actual little arch, with planks and two rails.
  const bridgeZ = 0.53;
  for (let i = 0; i < 9; i++) {
    const x = 0.78 + (i + 0.5) * 1.54 / 9;
    const y = 0.34 + 0.12 * Math.sin((i + 0.5) / 9 * Math.PI);
    box(M.bridge, x, y, bridgeZ, 1.54 / 9 - 0.012, 0.07, 0.66);
  }
  for (const z of [bridgeZ - 0.31, bridgeZ + 0.31]) {
    const xs = [0.82, 1.55, 2.28];
    for (const x of xs) {
      const base = 0.34 + 0.12 * Math.sin((x - 0.78) / 1.54 * Math.PI);
      box(M.bridge, x, base + 0.24, z, 0.085, 0.48, 0.085);
      box(M.brass, x, base + 0.49, z, 0.105, 0.045, 0.105);
    }
    for (let i = 0; i < 2; i++) {
      const a = xs[i], b = xs[i + 1];
      const y = x => 0.34 + 0.12 * Math.sin((x - 0.78) / 1.54 * Math.PI);
      beam(M.bridge, [a, y(a) + 0.47, z], [b, y(b) + 0.47, z], 0.075);
      beam(M.bridge, [a, y(a) + 0.24, z], [b, y(b) + 0.24, z], 0.045);
    }
  }

  // A curb gate locates the catalog entrance exactly at (0, +2.45).
  roundedBox(M.stone, 0, 0.155, 2.27, 1.36, 0.07, 0.36, 0.025, soften);
  for (const x of [-0.53, 0.53]) {
    box(M.stone, x, 0.28, 2.36, 0.23, 0.20, 0.18);
    box(M.timber, x, 1.13, 2.36, 0.13, 1.72, 0.14);
  }
  box(M.timber, 0, 1.99, 2.36, 1.26, 0.16, 0.17);
  box(M.jade, 0, 2.11, 2.23, 1.44, 0.09, 0.40);
  atlasRect(0, 2.00, 2.447, 1.04, 0.24, '+z', [0, 100, 256, 68]);
  // Open lattice leaves swing into the courtyard, leaving the route visible.
  for (const s of [-1, 1]) {
    const hinge = [s * 0.46, 0, 2.37], old = allParts().length;
    const middle = s * 0.25;
    for (const x of [s * 0.46, s * 0.04]) box(M.timber, x, 1.04, 2.37, 0.05, 1.57, 0.05);
    for (const y of [0.28, 0.75, 1.81]) box(M.timber, middle, y, 2.37, 0.46, 0.06, 0.055);
    box(M.oak, middle, 0.51, 2.37, 0.38, 0.39, 0.035);
    for (const x of [-0.10, 0.05, 0.20]) box(M.oak, middle + x * s, 1.27, 2.37, 0.026, 1.02, 0.035);
    for (const y of [1.08, 1.44]) box(M.oak, middle, y, 2.37, 0.41, 0.025, 0.035);
    box(M.brass, s * 0.10, 0.93, 2.41, 0.045, 0.16, 0.03);
    allParts().slice(old).forEach(p => transform(p, { rotY: -s * 66, about: hinge }));
  }
  // A porch light and number, both fixed to the entrance post.
  box(M.timber, 0.61, 1.63, 2.35, 0.17, 0.26, 0.18);
  box(M.light, 0.61, 1.63, 2.442, 0.12, 0.18, 0.014);
  box(M.jade, 0.61, 1.79, 2.35, 0.23, 0.07, 0.20);
  atlasRect(-0.53, 1.34, 2.436, 0.19, 0.11, '+z', [0, 170, 128, 68]);
  for (const [x, z] of [[0, 1.90], [-0.20, 1.54], [-0.44, 1.23]]) {
    roundedBox(M.stone, x, 0.205, z, 0.52, 0.05, 0.28, 0.035, soften);
  }
  // Menu beside the gate, with two real supports and a hinged rear leg.
  const menuX = -1.11, menuZ = 1.96;
  for (const x of [menuX - 0.24, menuX + 0.24]) {
    beam(M.timber, [x, 0.18, menuZ + 0.10], [x, 1.09, menuZ - 0.07], 0.055);
    beam(M.timber, [x, 0.18, menuZ - 0.31], [x, 1.09, menuZ - 0.07], 0.055);
  }
  box(M.timber, menuX, 0.76, menuZ + 0.01, 0.59, 0.67, 0.07);
  atlasRect(menuX, 0.76, menuZ + 0.051, 0.51, 0.59, '+z', [258, 100, 254, 280]);
  atlasRect(cx + 0.25, 1.48, 0.861, 0.23, 0.12, '+z', [128, 170, 128, 68]);

  // Original stone lantern and bamboo garden, now with articulated leaves.
  const lx = -1.80, lz = 1.28;
  box(M.stone, lx, 0.28, lz, 0.43, 0.20, 0.40);
  cylinder(M.stone, lx, 0.58, lz, 0.09, 0.42, { seg: 8, res: 1 });
  box(M.stone, lx, 0.83, lz, 0.36, 0.09, 0.34);
  box(M.light, lx, 1.00, lz, 0.25, 0.25, 0.25);
  for (const x of [-0.14, 0.14]) for (const z of [-0.14, 0.14]) box(M.stone, lx + x, 1.00, lz + z, 0.04, 0.28, 0.04);
  surface(M.stone, [[lx - 0.27, 1.15, lz - 0.25], [lx - 0.27, 1.15, lz + 0.25], [lx + 0.27, 1.15, lz + 0.25], [lx + 0.27, 1.15, lz - 0.25], [lx, 1.34, lz]],
    [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]]);
  cylinder(M.stone, lx, 1.36, lz, 0.05, 0.07, { seg: 6, res: 1 });
  box(M.leaf, -2.23, 0.23, 0.79, 0.29, 0.10, 1.54);
  for (let i = 0; i < 3; i++) {
    const x = -2.25 + (i % 2) * 0.12, z = 0.24 + i * 0.47, h = 2.40 + (i % 2) * 0.34;
    cylinder(M.bamboo, x, 0.28 + h / 2, z, 0.035, h, { seg: 6, res: 10 });
    for (let j = 1; j <= 4; j++) {
      const y = 0.28 + j * h / 4.7;
      box(M.leaf, x, y, z, 0.080, 0.035, 0.080);
      const dir = j % 2 ? 1 : -1;
      beam(M.bamboo, [x, y, z], [x + 0.12, y + 0.16, z + dir * 0.17], 0.018);
      for (const s of [-1, 1]) {
        const xx = x + 0.13, yy = y + 0.15, zz = z + dir * 0.19;
        const leaf = surface(M.leaf,
          [[xx - 0.055, yy, zz], [xx, yy, zz + 0.18], [xx + 0.055, yy, zz], [xx, yy, zz - 0.18]],
          [[0, 1, 2, 3]]);
        leaf.decal = true;
        transform(leaf, { rotY: dir * (s > 0 ? 35 : -35), rotX: dir * (s > 0 ? 32 : -14), about: [xx, yy, zz] });
      }
    }
  }
  plant(0.59, 1.61, 0.86, true);
  plant(-1.34, -2.10, 0.78);
  // A bank-side bench and small tea tray, safely clear of the footbridge.
  for (const x of [1.06, 2.02]) box(M.timber, x, 0.36, -2.18, 0.09, 0.36, 0.24);
  for (const z of [-2.26, -2.10]) box(M.oak, 1.54, 0.57, z, 1.20, 0.07, 0.13);
  for (const x of [1.06, 2.02]) box(M.timber, x, 0.74, -2.32, 0.06, 0.66, 0.055);
  box(M.oak, 1.54, 0.87, -2.32, 1.20, 0.17, 0.045);
  box(M.timber, 1.58, 0.626, -2.17, 0.33, 0.035, 0.22);
  cylinder(M.jade, 1.58, 0.688, -2.18, 0.065, 0.09, { seg: 8, res: 1 });
  cylinder(M.cream, 1.47, 0.672, -2.13, 0.032, 0.055, { seg: 6, res: 1 });

  // Discreet services at the rear: supported AC, fan grille, pipes and bins.
  for (const x of [-1.05, -0.52]) box(M.metal, x, 0.79, -1.95, 0.06, 0.07, 0.35);
  roundedBox(M.cream, -0.79, 1.06, -1.94, 0.77, 0.48, 0.29, 0.045, soften);
  cylinder(M.dark, -0.93, 1.06, -2.094, 0.16, 0.014, { axis: 'z', seg: 12, res: 1 });
  for (const x of [-1.04, -0.94, -0.84]) box(M.metal, x, 1.06, -2.107, 0.018, 0.30, 0.015);
  for (const y of [0.97, 1.06, 1.15]) box(M.metal, -0.94, y, -2.115, 0.30, 0.018, 0.016);
  for (const y of [0.92, 1.00, 1.08, 1.16]) box(M.metal, -0.57, y, -2.095, 0.12, 0.017, 0.015);
  beam(M.cream, [-0.42, 1.10, -1.96], [-0.31, 1.10, -1.79], 0.045);
  beam(M.cream, [-0.31, 1.10, -1.79], [-0.31, 0.45, -1.79], 0.045);
  for (const x of [-1.93, 0.56]) {
    cylinder(M.jade, x, 1.23, -1.82, 0.033, 1.85, { seg: 6, res: 10 });
    for (const y of [0.65, 1.75]) box(M.metal, x, y, -1.80, 0.09, 0.035, 0.08);
    beam(M.jade, [x, 0.32, -1.82], [x, 0.23, -1.92], 0.06);
  }
  for (const [x, mat] of [[-2.07, M.jade], [-1.67, M.metal]]) {
    roundedBox(mat, x, 0.43, -2.11, 0.29, 0.50, 0.29, 0.035, soften);
    box(M.dark, x, 0.59, -2.263, 0.15, 0.055, 0.015);
    box(M.timber, x, 0.70, -2.11, 0.32, 0.05, 0.32);
  }
  // Vent sits down on the lower roof, never floating above its slope.
  cylinder(M.metal, 0.34, 2.60, -1.34, 0.065, 0.27, { seg: 8, res: 1 });
  cylinder(M.jade, 0.34, 2.745, -1.34, 0.12, 0.055, { seg: 8, res: 1 });

  cullBuriedBoxFaces();
  return {
    materials: [
      { name: 'Warm lime plaster', texture: 0 },
      { name: 'Walnut posts and joinery', texture: 1 },
      { name: 'Celadon giwa tiles', texture: 2 },
      { name: 'Soft granite paving', texture: 3 },
      { name: 'Opaque reflected window glass', texture: 4 },
      { name: 'Korean signs and tea room drawings', texture: 5 },
      { name: 'Celadon glaze and painted eaves', color: color(P.teal) },
      { name: 'Aged brass', color: color(P.brass) },
      { name: 'Sage foliage and lotus pads', color: color(P.sage) },
      { name: 'Bamboo stems', color: color(P.sage).map((v, i) => i === 3 ? v : v * 0.55) },
      { name: 'Soft vermilion bridge and pots', color: color(P.clay) },
      { name: 'Opaque jade pond water', color: color(P.sky) },
      { name: 'Honey oak lattice', color: color(WOODS.oak.base) },
      { name: 'Cream ceramics and courtyard', color: color(P.cream) },
      { name: 'Charcoal recesses', color: color(P.charcoal) },
      { name: 'Lotus blush', color: color(P.blush) },
      { name: 'Warm lantern panels', color: color(P.butter) },
      { name: 'Powder coated service metal', color: color(P.steel) },
    ],
    textures: [
      await plasterTexture(P.cream, { size: 256 }),
      await woodTexture('walnut', { size: 256, marks: false }),
      await roofTexture(P.teal, { rows: 8, size: 256 }),
      await concreteTexture(P.warmGrey, { size: 128, joint: 0 }),
      await glassTexture({ tint: P.sky, size: 128 }),
      await signs(),
    ],
    bake: { rays: 48, far: 0.85, strength: 0.43 },
  };
}

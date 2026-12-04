// Restored SKY-22..24. Measurements below are taken from the original solids,
// including the curved tower sections, CCTV's unequal legs and cantilever,
// and both sides of The Bow's crescent. The accepted SKY-21 lives separately.
import { allParts, box, cylinder, roundedBox, decal } from '../../kit.mjs';
import { PALETTE, drawing, woodTexture } from '../../style.mjs';

const M = { glass: 0, trim: 1, plaza: 2, ivory: 3, metal: 4, label: 5,
  wood: 6, leaf: 7, pot: 8, dark: 9, light: 10, pool: 11, clear: 12 };
const srgb = (c) => [...c.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const normal = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function bounds(P) {
  return { min: [0, 1, 2].map((k) => Math.min(...P.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map((k) => Math.max(...P.filter((_, i) => i % 3 === k))) };
}
function quad(material, a, b, c, d, smooth) {
  const n = normal(cross(sub(b, a), sub(c, a))), positions = [...a, ...b, ...c, ...d];
  const part = { material, positions, normals: smooth ? smooth.flat() : [...n, ...n, ...n, ...n],
    uvs: [0, 0, 1, 0, 1, 1, 0, 1], indices: [0, 1, 2, 0, 2, 3], box: bounds(positions) };
  allParts().push(part); return part;
}
function beam(material, a, b, thickness = 0.07, depth = thickness) {
  const y = normal(sub(b, a)), x = normal(cross(y, Math.abs(y[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), z = cross(x, y);
  const center = mix(a, b, 0.5), p = box(material, 0, 0, 0, thickness, Math.hypot(...sub(b, a)), depth);
  for (let i = 0; i < p.positions.length; i += 3) {
    const v = p.positions.slice(i, i + 3), n = p.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) {
      p.positions[i + k] = center[k] + v[0] * x[k] + v[1] * y[k] + v[2] * z[k];
      p.normals[i + k] = n[0] * x[k] + n[1] * y[k] + n[2] * z[k];
    }
  }
  p.box = bounds(p.positions); return p;
}
// Five-sided original-radius tubes, sharing rings along the curve. This keeps
// the diamond grid attached to the glass without burying straight chords in it.
function curvedTube(material, centers, radius = 0.064) {
  const positions = [], normals = [], uvs = [], indices = [], axes = [], segments = 5;
  for (let j = 0; j < centers.length; j++) {
    const y = normal(sub(centers[Math.min(j + 1, centers.length - 1)], centers[Math.max(0, j - 1)]));
    const x = normal(cross(y, [0, 1, 0])), z = cross(x, y);
    axes.push(y);
    for (let i = 0; i <= segments; i++) {
      const a = Math.PI * 2 * i / segments, n = x.map((v, k) => v * Math.cos(a) + z[k] * Math.sin(a));
      positions.push(...centers[j].map((v, k) => v + n[k] * radius));
      normals.push(...n); uvs.push(i / segments, j / (centers.length - 1));
    }
  }
  for (let j = 0; j < centers.length - 1; j++) for (let i = 0; i < segments; i++) {
    const k = j * (segments + 1) + i;
    indices.push(k, k + segments + 2, k + 1, k, k + segments + 1, k + segments + 2);
  }
  for (const end of [0, centers.length - 1]) {
    const base = positions.length / 3, ring = end * (segments + 1), n = axes[end].map((v) => v * (end === 0 ? -1 : 1));
    positions.push(...centers[end]); normals.push(...n); uvs.push(0.5, 0.5);
    for (let i = 0; i <= segments; i++) {
      positions.push(...positions.slice((ring + i) * 3, (ring + i + 1) * 3));
      normals.push(...n); uvs.push(i / segments, end ? 1 : 0);
    }
    for (let i = 0; i < segments; i++) {
      if (end === 0) indices.push(base, base + i + 1, base + i + 2);
      else indices.push(base, base + i + 2, base + i + 1);
    }
  }
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part); return part;
}
function solid(material, rings) {
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < 4; j++) {
    const k = (j + 1) % 4;
    quad(material, rings[i][j], rings[i + 1][j], rings[i + 1][k], rings[i][k]);
  }
  quad(material, ...rings[0]);
  quad(material, ...[...rings.at(-1)].reverse());
}
function rectRing(x, y, z, w, d) {
  return [[x - w / 2, y, z - d / 2], [x + w / 2, y, z - d / 2],
    [x + w / 2, y, z + d / 2], [x - w / 2, y, z + d / 2]];
}
function oval(material, x, y, z, rx, rz, h) {
  const p = cylinder(material, x, y, z, 1, h, { seg: 40, res: 20 });
  for (let i = 0; i < p.positions.length; i += 3) {
    p.positions[i] = x + (p.positions[i] - x) * rx;
    p.positions[i + 2] = z + (p.positions[i + 2] - z) * rz;
    const n = normal([p.normals[i] / rx, p.normals[i + 1], p.normals[i + 2] / rz]);
    p.normals.splice(i, 3, ...n);
  }
  p.box = bounds(p.positions); return p;
}
function soft(material, x, y, z, w, h, d, r = 0.025) {
  return roundedBox(material, x, y, z, w, h, d, r, { seg: 1, res: 2 });
}

// One identical atlas and oak texture are embedded in all three GLBs.
async function textures() {
  const names = ['마리나 베이 샌즈', 'CCTV 본사', '더 보우'];
  const subtitles = ['스카이파크 · 안내', '방송문화센터 · 안내', '방문객 안내'];
  const signs = names.map((s, i) => `<g transform="translate(0 ${i * 56})"><rect x="1" y="1" width="254" height="54" rx="5" fill="#f8f4e8" stroke="#78b2b0" stroke-width="3"/><text x="128" y="26" text-anchor="middle" font-family="sans-serif" font-size="21" fill="#425a69">${s}</text><text x="128" y="44" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#425a69">${subtitles[i]}</text></g>`).join('');
  const plates = [22, 23, 24, '안내'].map((n, i) => `<g transform="translate(${i * 64} 168)"><rect x="1" y="1" width="62" height="39" rx="3" fill="#5c708c"/><text x="32" y="27" text-anchor="middle" font-family="sans-serif" font-size="23" fill="#f8f4e8">${n}</text></g>`).join('');
  const notices = '<rect x="0" y="212" width="256" height="44" fill="#f8f4e8"/><text x="128" y="231" font-family="sans-serif" text-anchor="middle" font-size="14" fill="#425a69">방문을 환영합니다</text><text x="128" y="248" font-family="sans-serif" text-anchor="middle" font-size="10" fill="#425a69">안내 09:00 - 18:00</text>';
  return [await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${signs}${plates}${notices}</svg>`, 256, 256),
    await woodTexture('oak', { size: 128, seed: 650, marks: false })];
}
function label(x, y, z, w, h, area) {
  const p = decal(M.label, x, y, z, w, h, '+z');
  const [u0, v0, u1, v1] = area;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
}
function plaque(number, x, y, z, w = 1.85) {
  box(M.trim, x, y, z - 0.025, w + 0.07, 0.37, 0.05);
  label(x, y, z + 0.004, w, 0.32, [0, (number - 22) * 56 / 256, 1, ((number - 22) * 56 + 56) / 256]);
}
function pot(x, z, scale = 1, floor = 0.16) {
  cylinder(M.pot, x, floor + 0.16 * scale, z, 0.21 * scale, 0.32 * scale, { seg: 8, res: 3 });
  cylinder(M.ivory, x, floor + 0.31 * scale, z, 0.225 * scale, 0.05 * scale, { seg: 8, res: 3 });
  cylinder(M.dark, x, floor + 0.34 * scale, z, 0.18 * scale, 0.015 * scale, { seg: 8, res: 3 });
  for (let i = 0; i < 3; i++) {
    const dx = (i - 1) * 0.13 * scale, y = floor + (0.57 + (i % 2) * 0.14) * scale;
    beam(M.leaf, [x, floor + 0.34 * scale, z], [x + dx, y, z + dx * 0.3], 0.02 * scale);
    soft(M.leaf, x + dx, y, z + dx * 0.3, 0.30 * scale, 0.23 * scale, 0.24 * scale, 0.06 * scale);
  }
}
function bench(x, z, w = 1.4) {
  for (const dx of [-0.38, 0.38]) {
    box(M.metal, x + dx * w, 0.37, z, 0.055, 0.42, 0.36);
    box(M.metal, x + dx * w, 0.72, z - 0.16, 0.045, 0.56, 0.045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, 0.61, z - 0.13 + i * 0.13, w, 0.07, 0.105, { uv: 0.8 });
  for (const y of [0.81, 0.97]) box(M.wood, x, y, z - 0.17, w, 0.10, 0.045, { uv: 0.8 });
}
function bin(x, z) {
  soft(M.dark, x, 0.48, z, 0.38, 0.64, 0.36);
  box(M.metal, x, 0.81, z, 0.41, 0.055, 0.39);
  box(M.ivory, x, 0.68, z + 0.184, 0.19, 0.055, 0.02);
}
function ac(x, y, z, facing = '-z') {
  const nx = facing === '+x' ? 1 : 0, nz = facing === '-z' ? -1 : 0;
  box(M.ivory, x + nx * 0.14, y, z + nz * 0.14, nx ? 0.28 : 0.75, 0.48, nx ? 0.75 : 0.28);
  for (const dx of [-0.25, 0.25]) {
    box(M.metal, x + (nx ? 0.12 : dx), y - 0.28, z + (nx ? dx : -0.12), nx ? 0.34 : 0.055, 0.07, nx ? 0.055 : 0.34);
  }
  cylinder(M.dark, x + nx * 0.29, y, z + nz * 0.29, 0.16, 0.025, { axis: nx ? 'x' : 'z', seg: 12, res: 3 });
  for (let i = -2; i <= 2; i++) box(M.metal, x + nx * 0.31 + (nx ? 0 : i * 0.06), y, z + nz * 0.31 + (nx ? i * 0.06 : 0), nx ? 0.012 : 0.018, 0.31, nx ? 0.018 : 0.012);
}
function vent(x, y, z, w = 0.65, h = 0.34, facing = '+z') {
  box(M.metal, x, y, z, w, h, 0.48);
  const sign = facing === '-z' ? -1 : 1;
  for (let i = -2; i <= 2; i++) box(M.dark, x, y + i * h / 7, z + sign * 0.246, w * 0.78, h / 15, 0.014);
}

function entrance(row, number, width, rear, arch = true) {
  const { x, z } = row.entrance, side = width / 2 + 0.11, back = Math.min(rear, z - 0.3);
  const top = 2.35, floor = 0.22;
  // The front of both solid glass door leaves is the catalog entrance plane.
  for (const dx of [-width / 4, width / 4]) box(M.glass, x + dx, 1.205, z - 0.0275, width / 2 - 0.028, 1.95, 0.055);
  box(M.trim, x, 1.205, z + 0.024, 0.045, 1.95, 0.045);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * side, (top + 0.18) / 2, z - 0.035, 0.15, top - 0.18, 0.15);
    const pane = [[x + s * side, floor, back], [x + s * side, floor, z - 0.105],
      [x + s * side, top, z - 0.105], [x + s * side, top, back]];
    quad(M.clear, ...(s > 0 ? pane.reverse() : pane));
    beam(M.trim, [x + s * side, top - 0.02, back], [x + s * side, top - 0.02, z - 0.035], 0.10);
    box(M.metal, x + s * 0.15, 1.16, z + 0.045, 0.026, 0.40, 0.035);
    box(M.metal, x + s * side, 1.94, z + 0.073, 0.11, 0.21, 0.06);
    box(M.light, x + s * side, 1.94, z + 0.109, 0.075, 0.14, 0.018);
  }
  box(M.trim, x, 2.285, z - 0.035, width + 0.37, 0.13, 0.15);
  box(M.plaza, x, 0.19, z - 0.035, width + 0.46, 0.06, 0.44);
  box(M.wood, x, 0.226, z + 0.06, width + 0.18, 0.012, 0.25);
  // Keep the small original entrance arch (CCTV has a pitched cap).
  const w = width + 0.50;
  for (let i = 0; i < 12; i++) {
    const a = -w / 2 + w * i / 12, b = -w / 2 + w * (i + 1) / 12;
    const rise = (dx) => arch ? 0.30 * Math.cos(Math.PI * dx / w) ** 2 : 0.30 * (1 - Math.abs(dx) * 2 / w);
    const ya = 2.35 + rise(a), yb = 2.35 + rise(b);
    quad(M.ivory, [x + a, ya, z + 0.22], [x + b, yb, z + 0.22], [x + b, yb, back], [x + a, ya, back]);
    beam(M.trim, [x + a, ya, z + 0.22], [x + b, yb, z + 0.22], 0.07);
  }
  plaque(number, x, 2.40, z + 0.225, width + 0.10);
  // Real room pieces are visible through the new side panes of the foyer.
  box(M.wood, x, 0.64, back + 0.20, width * 0.52, 0.84, 0.24);
  box(M.ivory, x, 1.075, back + 0.20, width * 0.57, 0.055, 0.28);
  box(M.dark, x + 0.12, 1.21, back + 0.20, 0.27, 0.19, 0.035);
  const plateX = x + side + 0.17;
  box(M.metal, plateX, 1.47, z + 0.018, 0.30, 0.23, 0.05);
  const u = (number - 22) / 4;
  label(plateX, 1.47, z + 0.049, 0.28, 0.20, [u, 168 / 256, u + 0.25, 208 / 256]);
}

// Three equal, solid 2.8 x 3.8 m towers: the original back-to-front sweep is
// z = -0.9 sin(pi*t/2), with twenty horizontal sections, from y=.16 to 14.16.
const marinaZ = (y) => -0.9 * Math.sin(Math.PI / 2 * (y - 0.16) / 14);
function marina(row) {
  for (const x of [-4.6, 0, 4.6]) {
    const rings = Array.from({ length: 20 }, (_, i) => {
      const y = 0.16 + 14 * i / 19; return rectRing(x, y, marinaZ(y), 2.8, 3.8);
    });
    solid(M.glass, rings);
    for (let i = 0; i < 20; i++) {
      const y = 0.16 + 14 * i / 19, z = marinaZ(y);
      for (const s of [-1, 1]) {
        box(M.ivory, x, y, z + s * 1.922, 2.8, 0.07, 0.045);
        box(M.ivory, x + s * 1.422, y, z, 0.045, 0.07, 3.8);
      }
    }
    for (const dx of [-1.4, -0.47, 0.47, 1.4]) for (const s of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const y0 = 0.19 + 13.94 * i / 5, y1 = 0.19 + 13.94 * (i + 1) / 5;
        beam(M.ivory, [x + dx, y0, marinaZ(y0) + s * 1.916], [x + dx, y1, marinaZ(y1) + s * 1.916], 0.07);
      }
    }
    // Rear service pipe follows the curved wall instead of disappearing into it.
    for (let i = 0; i < 6; i++) {
      const y0 = 0.22 + i * 2.28, y1 = y0 + 2.28;
      beam(M.metal, [x + 1.26, y0, marinaZ(y0) - 1.96], [x + 1.26, y1, marinaZ(y1) - 1.96], 0.045);
    }
    for (const y of [0.52, 6.80, 13.48]) {
      box(M.metal, x + 1.26, y, marinaZ(y) - 1.93, 0.14, 0.05, 0.14);
    }
  }
  // Exact original boat deck and green top, with the original shallow pool.
  oval(M.ivory, 0, 14.43, -0.5, 7.2, 2.1, 0.54);
  oval(M.leaf, 0, 14.74, -0.5, 6.8, 1.75, 0.08);
  box(M.pool, 0, 14.8025, 0.35, 7.5, 0.025, 0.70);
  entrance(row, 22, 1.65, 1.59049);
  ac(6, 1.42, 0.35, '+x');
  pot(-2.25, 2.20, 1.0); pot(2.25, 2.20, 1.0);
  bench(-5.15, 2.85); bin(6.38, 2.55);
  for (const x of [-4.65, 4.65]) vent(x, 14.7975, -1.25, 0.56, 0.035);
}

const legs = [
  { bottom: [-3.2906086, 0.16, -1.4951304], top: [-1.95, 23, -0.8] },
  { bottom: [3.2894632, 0.16, 1.4945365], top: [1.95, 20.5, 0.8] },
];
function cctv(row) {
  for (const leg of legs) {
    const center = (y) => mix(leg.bottom, leg.top, (y - 0.16) / (leg.top[1] - 0.16));
    solid(M.glass, [rectRing(...leg.bottom, 2.6, 2.8), rectRing(...leg.top, 2.6, 2.8)]);
    for (let i = 0; i < 6; i++) {
      const ya = 0.20 + (leg.top[1] - 0.24) * i / 6, yb = 0.20 + (leg.top[1] - 0.24) * (i + 1) / 6;
      const a = center(ya), b = center(yb);
      for (const s of [-1, 1]) {
        beam(M.trim, [a[0] - 1.3, ya, a[2] + s * 1.425], [b[0] + 1.3, yb, b[2] + s * 1.425]);
        beam(M.trim, [a[0] + 1.3, ya, a[2] + s * 1.425], [b[0] - 1.3, yb, b[2] + s * 1.425]);
        beam(M.trim, [a[0] + s * 1.325, ya, a[2] - 1.4], [b[0] + s * 1.325, yb, b[2] + 1.4]);
        beam(M.trim, [a[0] + s * 1.325, ya, a[2] + 1.4], [b[0] + s * 1.325, yb, b[2] - 1.4]);
      }
    }
  }
  // Original projecting bridge: x -3.25..3.25, z -2.2..2.2, y 18.8..22.
  box(M.glass, 0, 20.4, 0, 6.5, 3.2, 4.4);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const x = -3.25 + i * 1.3;
    beam(M.trim, [x, 18.83, s * 2.235], [x + 1.3, 21.97, s * 2.235]);
    beam(M.trim, [x + 1.3, 18.83, s * 2.235], [x, 21.97, s * 2.235]);
  }
  box(M.trim, -1.95, 23, -0.8, 2.6, 0.0522, 2.8);
  box(M.glass, 0, 1.06, -2.85, 7.6, 1.8, 1.1);
  for (let i = -3; i <= 3; i++) box(M.trim, i, 1.04, -3.42, 0.05, 1.68, 0.05);
  entrance(row, 23, 1.45, 2.70878, false);
  ac(0.75, 1.18, -3.40); vent(-1.35, 22.21, -0.9);
  bench(-2.80, 2.65); pot(1.95, 3.25, 0.85); bin(-4.35, 2.65);
  beam(M.metal, [-3.63, 0.24, -3.46], [-3.63, 1.88, -3.46], 0.05);
  for (const y of [0.46, 1.05, 1.70]) box(M.metal, -3.63, y, -3.43, 0.15, 0.045, 0.13);
}

// The front and back are different arcs. An ellipse or a flat rear wall loses
// the original crescent, whose center depth is only 1.95 m.
const bowPoint = (i, y, back = false, offset = 0) => {
  const a = -Math.PI / 2 + Math.PI * i / 18;
  const n = normal([Math.sin(a) / 4.6, 0, Math.cos(a) / (back ? 0.85 : 2.8)]);
  return [4.6 * Math.sin(a) + n[0] * offset, y, -0.65 + (back ? 0.85 : 2.8) * Math.cos(a) + n[2] * offset];
};
function bow(row) {
  for (let i = 0; i < 18; i++) {
    const a = bowPoint(i, 0.16), b = bowPoint(i + 1, 0.16), c = bowPoint(i + 1, 23.2), d = bowPoint(i, 23.2);
    const e = bowPoint(i, 0.16, true), f = bowPoint(i + 1, 0.16, true), g = bowPoint(i + 1, 23.2, true), h = bowPoint(i, 23.2, true);
    const ns = [i, i + 1].map((k) => {
      const t = -Math.PI / 2 + Math.PI * k / 18; return normal([Math.sin(t) / 4.6, 0, Math.cos(t) / 2.8]);
    });
    quad(M.glass, a, b, c, d, [ns[0], ns[1], ns[1], ns[0]]);
    // Original rear: eight central glazed panels and five inward-facing
    // panels at either end. Those side openings expose the structural cage.
    if (i < 5 || i >= 13) quad(M.glass, e, f, g, h);
    else quad(M.glass, f, e, h, g);
    quad(M.glass, d, c, g, h);
    quad(M.glass, e, f, b, a);
  }
  // Original six arc bays x seven 3.2 m storey groups, with an X in each bay.
  // The rear grid is separate and stays visible through the side openings.
  for (const back of [false, true]) for (let rowIndex = 0; rowIndex < 7; rowIndex++) {
    for (let bay = 0; bay < 6; bay++) for (const reverse of [false, true]) {
      const centers = Array.from({ length: 4 }, (_, j) => {
        const t = j / 3, a = -Math.PI / 2 + Math.PI * (bay + t) / 6;
        return [4.64 * Math.sin(a), 0.3 + (rowIndex + (reverse ? 1 - t : t)) * 3.2,
          -0.65 + (back ? 0.81 : 2.84) * Math.cos(a)];
      });
      curvedTube(M.trim, centers);
    }
  }
  entrance(row, 24, 1.50, 1.97965);
  ac(2.4, 1.40, 0.073);
  pot(-1.90, 2.80); bench(2.95, 2.85, 1.30); bin(-4.30, 1.85);
  // Mount the downpipe on the closed central rear glazing, clear of the open wings.
  beam(M.metal, [-2.35, 0.24, 0.021], [-2.35, 2.75, 0.021], 0.05);
  for (const y of [0.46, 1.45, 2.55]) box(M.metal, -2.35, y, 0.05, 0.15, 0.045, 0.14);
  vent(0.8, 22.86, -0.052, 0.55, 0.24, '-z');
}

export default async function makeRestoredLandmark(row) {
  const number = Number(row.short.match(/sky-(\d+)/)[1]);
  const materials = [
    { name: 'Original clean aqua glass', color: [0.3763, 0.5972, 0.6308, 1] },
    { name: 'Original soft sage structural frame', color: [0.6308, 0.7231, 0.6939, 1] },
    { name: 'Original sand plaza', color: [0.5776, 0.5210, 0.4125, 1] },
    { name: 'Ivory limestone edging', color: srgb(PALETTE.cream) },
    { name: 'Matte steel fixtures', color: srgb(PALETTE.warmGrey) },
    { name: 'Shared Korean signs and address atlas', texture: 0 },
    { name: 'Shared oak benches and reception desk', texture: 1 },
    { name: 'SkyPark planting and potted shrubs', color: [0.2831, 0.3663, 0.1812, 1] },
    { name: 'Terracotta planters', color: srgb(PALETTE.clay) },
    { name: 'Navy fittings and fan grille', color: srgb(PALETTE.navy) },
    { name: 'Warm entrance lamps', color: srgb(PALETTE.butter) },
    { name: 'Original SkyPark pool', color: [0.5089, 0.6795, 0.6654, 1] },
    { name: 'New foyer side glazing', color: [0.3763, 0.5972, 0.6308, 0.52], alpha: 'blend' },
  ];
  // Original plaza only: no enlarged pale base around the restored towers.
  box(M.plaza, 0, 0.08, 0, row.w, 0.16, row.d);
  if (number === 22) marina(row);
  else if (number === 23) cctv(row);
  else if (number === 24) bow(row);
  else throw Error(`Unexpected restored landmark: ${row.short}`);
  return { materials, textures: await textures(), bake: { strength: 0.15 } };
}

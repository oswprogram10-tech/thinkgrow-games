import { box, cylinder, decal, allParts } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const rgb = c => [...c.map(v => v / 255), 1];

function polygon(material, points, wanted) {
  let p = points;
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  let n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
  if (wanted && dot(n, wanted) < 0) { p = [...p].reverse(); n = cross(sub(p[1], p[0]), sub(p[2], p[0])); }
  const len = Math.hypot(...n) || 1;
  n = n.map(v => v / len);
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
  const axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const inds = [];
  for (let i = 1; i < p.length - 1; i++) inds.push(0, i, i + 1);
  const positions = p.flat(), normals = p.flatMap(() => n), uvs = p.flatMap(v => [v[axes[0]], v[axes[1]]]);
  allParts().push({ material, positions, normals, uvs, indices: inds,
    box: { min: [0, 1, 2].map(k => Math.min(...p.map(v => v[k]))), max: [0, 1, 2].map(k => Math.max(...p.map(v => v[k]))) } });
}

function materialsFor(kind, B) {
  const colors = kind === 'road'
    ? { wall: B ? [128, 184, 191] : [226, 204, 160], accent: B ? [199, 224, 218] : [242, 224, 180], door: B ? [24, 83, 91] : [29, 92, 73], sign: [32, 92, 79], safety: [236, 135, 55] }
    : { wall: B ? [160, 202, 198] : [222, 212, 181], accent: B ? [218, 239, 229] : [233, 231, 207], door: B ? [26, 82, 111] : [29, 78, 104], sign: [36, 87, 104], safety: [230, 143, 58] };
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color: rgb(color), ...extra }) - 1;
  add('wall', colors.wall); add('inner', colors.accent); add('trim', [240, 229, 198]);
  add('roof', [49, 72, 77]); add('roofEdge', [62, 83, 86]); add('floor', [159, 153, 137]);
  add('marking', [243, 190, 67]); add('door', colors.door); add('doorPanel', B ? [39, 107, 119] : [43, 119, 91]);
  add('glass', B ? [92, 153, 164] : [89, 144, 153]); add('dark', [52, 58, 58]); add('metal', [111, 125, 125]);
  add('brightMetal', [180, 184, 171]); add('safety', colors.safety); add('white', [247, 235, 204]);
  add('blue', [73, 125, 149]); add('wood', [151, 108, 70]); add('leaf', [88, 137, 73]);
  add('pot', [171, 113, 78]); add('light', [255, 217, 119]); add('signPanel', [58, 125, 103]);
  add('sign', [255, 255, 255], { texture: 0 }); add('platePanel', [245, 237, 207]); add('plate', [255, 255, 255], { texture: 1 });
  return { materials, M };
}

function makeLabelTextures(kind) {
  const title = kind === 'road' ? '도로 관리' : '제설 장비';
  const sub = kind === 'road' ? '안전한 길 · 신속한 정비' : '겨울철 안전 작업';
  return Promise.all([
    labelTexture([{ text: title, size: 58, color: '#fff4d5' }, { text: sub, size: 25, color: '#e8d69e' }],
      { width: 512, height: 144, paper: '#285d55', border: '#e7ca75', radius: 10, out: [512, 144] }),
    labelTexture([{ text: '12-3', size: 54, color: '#31574f' }],
      { width: 220, height: 100, paper: '#f5edcf', border: '#96794c', radius: 8, out: [220, 100] }),
  ]);
}

function door(M, row, { x = row.entrance.x, z = row.entrance.z, w = 0.78, h = 2.08, faceZ = z } = {}) {
  const bottom = 0.16, y = bottom + h / 2, dep = 0.09;
  const frameZ = faceZ - 0.048;
  for (const s of [-1, 1]) box(M.trim, x + s * (w / 2 + 0.045), y, frameZ, 0.075, h + 0.12, 0.12);
  box(M.trim, x, bottom + h + 0.055, frameZ, w + 0.16, 0.085, 0.12);
  box(M.door, x, y, faceZ - 0.02, w, h, dep);
  box(M.doorPanel, x, y + 0.02, faceZ + 0.027, w - 0.15, h - 0.16, 0.018);
  box(M.dark, x, y + 0.02, faceZ + 0.038, 0.045, h - 0.36, 0.014);
  box(M.brightMetal, x + w * 0.31, 1.03, faceZ + 0.045, 0.035, 0.16, 0.035);
  cylinder(M.brightMetal, x + w * 0.31, 1.03, faceZ + 0.052, 0.035, 0.026, { axis: 'z', seg: 8, res: 4 });
  const stepZ = Math.min(faceZ + 0.06, row.d / 2 - 0.16);
  box(M.floor, x, 0.07, stepZ, w + 0.28, 0.14, 0.32);
  box(M.trim, x, 0.15, stepZ + 0.03, w + 0.19, 0.055, 0.26);
  box(M.dark, x + 0.55, 2.26, faceZ - 0.02, 0.14, 0.18, 0.12);
  box(M.light, x + 0.55, 2.26, faceZ + 0.049, 0.085, 0.11, 0.012);
}

function addressPlate(M, x, y, z, w = 0.47, h = 0.23) {
  box(M.trim, x, y, z, w + 0.08, h + 0.06, 0.045);
  box(M.platePanel, x, y, z + 0.024, w + 0.025, h + 0.01, 0.012);
  decal(M.plate, x, y, z + 0.045, w, h, '+z');
}

function signboard(M, x, y, z, w = 2.05, h = 0.55) {
  box(M.signPanel, x, y, z, w + 0.1, h + 0.1, 0.13);
  box(M.trim, x, y + h / 2 + 0.055, z, w + 0.12, 0.035, 0.15);
  decal(M.sign, x, y, z + 0.085, w, h, '+z');
}

function cone(M, x, z, s = 1) {
  box(M.dark, x, 0.045 * s, z, 0.39 * s, 0.09 * s, 0.39 * s);
  cylinder(M.safety, x, 0.34 * s, z, 0.145 * s, 0.52 * s, { seg: 8, res: 6 });
  cylinder(M.white, x, 0.39 * s, z, 0.113 * s, 0.095 * s, { seg: 8, res: 5 });
  cylinder(M.safety, x, 0.62 * s, z, 0.065 * s, 0.11 * s, { seg: 8, res: 5 });
}

function bin(M, x, z, color = 'blue') {
  box(M.dark, x, 0.07, z, 0.46, 0.14, 0.42);
  box(M[color], x, 0.38, z, 0.42, 0.52, 0.38);
  box(M.dark, x, 0.66, z, 0.48, 0.08, 0.44);
  box(M.trim, x, 0.38, z + 0.196, 0.16, 0.12, 0.015);
}

function plant(M, x, z, s = 1) {
  cylinder(M.pot, x, 0.18 * s, z, 0.17 * s, 0.34 * s, { seg: 8, res: 5 });
  cylinder(M.trim, x, 0.35 * s, z, 0.18 * s, 0.055 * s, { seg: 8, res: 5 });
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5;
    cylinder(M.leaf, x + Math.cos(a) * 0.09 * s, 0.52 * s + (i % 2) * 0.08 * s, z + Math.sin(a) * 0.07 * s,
      0.075 * s, 0.28 * s, { seg: 7, res: 5 });
  }
}

function wallUtilities(M, row, B) {
  const W = row.w, D = row.d, sideX = -W / 2 + 0.17, zz = -0.05;
  // Compact bracket-mounted condenser on the outside of the left wall; its outer face stays in the footprint.
  for (const dz of [-0.24, 0.24]) box(M.dark, -W / 2 + 0.17, 2.13, zz + dz, 0.3, 0.045, 0.06);
  box(M.inner, sideX, 2.39, zz, 0.3, 0.49, 0.72);
  box(M.dark, -W / 2 + 0.322, 2.39, zz, 0.016, 0.36, 0.56);
  for (let i = 0; i < 5; i++) box(M.brightMetal, -W / 2 + 0.333, 2.25 + i * 0.07, zz, 0.018, 0.022, 0.5);
  cylinder(M.metal, -W / 2 + 0.339, 2.39, zz - 0.08, 0.12, 0.018, { axis: 'x', seg: 10, res: 4 });
  // A drain pipe follows the rear corner, with small wall clips.
  const px = -W / 2 + 0.055, pz = -D / 2 + 0.055;
  cylinder(M.metal, px, 1.75, pz, 0.045, 3.18, { seg: 8, res: 5 });
  for (const yy of [0.55, 1.65, 2.75]) box(M.dark, px + 0.04, yy, pz + 0.035, 0.09, 0.045, 0.08);
  // Wall-mounted hose reel and a small louvered service vent.
  cylinder(M.safety, -W / 2 + 0.19, 1.26, -0.88, 0.34, 0.12, { axis: 'x', seg: 12, res: 5 });
  cylinder(M.dark, -W / 2 + 0.26, 1.26, -0.88, 0.24, 0.14, { axis: 'x', seg: 10, res: 5 });
  cylinder(M.brightMetal, -W / 2 + 0.34, 1.26, -0.88, 0.07, 0.04, { axis: 'x', seg: 8, res: 4 });
  box(M.metal, W * 0.22, 2.63, -D / 2 + 0.16, 0.55, 0.38, 0.08);
  for (let i = 0; i < 4; i++) box(M.dark, W * 0.22, 2.51 + i * 0.08, -D / 2 + 0.205, 0.43, 0.028, 0.018);
  if (B) {
    // B has a wider rear equipment rack and twin labeled storage bins.
    const bx = W * 0.08, bz = -D / 2 + 0.42;
    for (const x of [bx - 0.65, bx + 0.65]) {
      box(M.wood, x, 0.95, bz, 0.07, 1.45, 0.08);
      box(M.wood, x, 1.61, bz, 1.38, 0.07, 0.09);
      box(M.wood, x, 0.77, bz, 1.38, 0.07, 0.09);
    }
    for (let i = 0; i < 3; i++) box(i % 2 ? M.safety : M.blue, bx, 1.0 + i * 0.18, bz + 0.08, 0.34, 0.14, 0.25);
  }
}

function roadEquipment(M, row, B) {
  const D = row.d, W = row.w;
  // A low work trolley, reflective tool rack, stacked tires and road cones stay clear of the entrance.
  const x = B ? -1.08 : -0.72, z = -0.48;
  box(M.dark, x, 0.25, z, 1.14, 0.08, 0.68);
  box(M.safety, x, 0.58, z, 0.94, 0.58, 0.55);
  box(M.blue, x, 0.91, z, 0.98, 0.08, 0.58);
  box(M.white, x, 0.59, z + 0.284, 0.76, 0.11, 0.02);
  for (const dx of [-0.43, 0.43]) for (const dz of [-0.24, 0.24]) {
    cylinder(M.dark, x + dx, 0.19, z + dz, 0.13, 0.08, { axis: 'x', seg: 10, res: 5 });
  }
  // An open tool rack with long handles and painted shovels.
  const rx = W * 0.29, rz = -D / 2 + 0.32;
  for (const dx of [-0.42, 0.42]) box(M.wood, rx + dx, 1.14, rz, 0.06, 1.95, 0.09);
  for (const yy of [0.34, 1.05, 1.86]) box(M.wood, rx, yy, rz, 0.9, 0.065, 0.1);
  for (let i = 0; i < 4; i++) {
    const tx = rx - 0.3 + i * 0.2;
    box(i % 2 ? M.blue : M.safety, tx, 1.42, rz + 0.1, 0.045, 1.38, 0.04);
    box(M.metal, tx, 0.73, rz + 0.12, 0.26, 0.16, 0.1);
  }
  for (let i = 0; i < (B ? 5 : 3); i++) cone(M, -2.6 + i * 0.92, D * 0.21, i % 2 ? 0.84 : 0.95);
  for (let i = 0; i < 2; i++) {
    const tx = 2.05 + i * 0.49;
    cylinder(M.dark, tx, 0.38 + i * 0.68, -0.75, 0.37, 0.16, { axis: 'x', seg: 12, res: 5 });
    cylinder(M.brightMetal, tx + 0.09, 0.38 + i * 0.68, -0.75, 0.17, 0.18, { axis: 'x', seg: 10, res: 5 });
  }
  bin(M, W * 0.39, D * 0.12, 'blue');
}

function snowEquipment(M, row, B) {
  const D = row.d, W = row.w, x = B ? -0.9 : -0.5, z = -0.32;
  // A compact salt spreader: broad hopper, drive housing and paired wheels.
  box(M.dark, x, 0.28, z, 1.48, 0.12, 0.82);
  box(M.blue, x, 0.68, z, 1.28, 0.72, 0.72);
  box(M.inner, x, 1.08, z, 1.42, 0.14, 0.82);
  box(M.white, x, 0.69, z + 0.371, 0.82, 0.11, 0.018);
  for (const dx of [-0.6, 0.6]) {
    cylinder(M.dark, x + dx, 0.3, z, 0.28, 0.14, { axis: 'x', seg: 10, res: 5 });
    cylinder(M.brightMetal, x + dx + 0.08, 0.3, z, 0.12, 0.16, { axis: 'x', seg: 8, res: 5 });
  }
  // Upright snow shovels with deep blue blades and pale handles on a back-wall rack.
  const rx = W * 0.29, rz = -D / 2 + 0.32;
  for (const dx of [-0.43, 0.43]) box(M.wood, rx + dx, 1.05, rz, 0.06, 1.8, 0.09);
  for (const yy of [0.31, 1.02, 1.78]) box(M.wood, rx, yy, rz, 0.92, 0.065, 0.1);
  for (let i = 0; i < 4; i++) {
    const tx = rx - 0.3 + i * 0.2;
    box(i % 2 ? M.white : M.safety, tx, 1.4, rz + 0.1, 0.045, 1.34, 0.04);
    box(M.blue, tx, 0.7, rz + 0.14, 0.34, 0.2, 0.12);
  }
  // Salt sacks, a brine drum and blue winter-service bins.
  for (let i = 0; i < (B ? 5 : 3); i++) {
    const sx = -2.25 + (i % 3) * 0.52, sy = 0.23 + Math.floor(i / 3) * 0.36;
    box(i % 2 ? M.inner : M.white, sx, sy, -1.25, 0.46, 0.36, 0.42);
    box(M.blue, sx, sy + 0.03, -1.033, 0.28, 0.12, 0.015);
  }
  cylinder(M.blue, W * 0.36, 0.48, -0.9, 0.3, 0.82, { seg: 10, res: 6 });
  for (const yy of [0.17, 0.79]) cylinder(M.brightMetal, W * 0.36, yy, -0.9, 0.31, 0.055, { seg: 10, res: 5 });
  bin(M, W * 0.4, D * 0.12, 'blue');
}

function aGable(M, row) {
  const W = row.w, D = row.d, eave = 3.33, peak = row.h, front = D / 2, back = -D / 2;
  // Solid side/rear walls; the full front remains an open three-bay garage apart from the original staff-door bay.
  box(M.wall, -W / 2 + 0.1, 1.76, 0, 0.2, 3.16, D - 0.2);
  box(M.wall, W / 2 - 0.1, 1.76, 0, 0.2, 3.16, D - 0.2);
  box(M.wall, 0, 1.75, -D / 2 + 0.1, W - 0.2, 3.14, 0.2);
  // End gables follow the original ridge running left-right; neither slope is flattened.
  for (const side of [-1, 1]) polygon(M.wall, [
    [side * (W / 2 - 0.105), eave, back + 0.12], [side * (W / 2 - 0.105), eave, front - 0.12],
    [side * (W / 2 - 0.105), peak - 0.09, 0],
  ], [side, 0, 0]);
  // Two flat slate planes meet at the original long ridge, with a thin underside and solid edge fascia.
  const x0 = -W / 2, x1 = W / 2, mid = 0;
  polygon(M.roof, [[x0, eave, front], [x0, peak, mid], [x1, peak, mid], [x1, eave, front]], [0, 1, 0]);
  polygon(M.roof, [[x1, eave, back], [x1, peak, mid], [x0, peak, mid], [x0, eave, back]], [0, 1, 0]);
  polygon(M.roofEdge, [[x0, eave - 0.09, front - 0.025], [x0, peak - 0.12, mid], [x1, peak - 0.12, mid], [x1, eave - 0.09, front - 0.025]], [0, -1, 0]);
  polygon(M.roofEdge, [[x1, eave - 0.09, back + 0.025], [x1, peak - 0.12, mid], [x0, peak - 0.12, mid], [x0, eave - 0.09, back + 0.025]], [0, -1, 0]);
  box(M.roofEdge, 0, eave - 0.015, front - 0.04, W, 0.13, 0.08);
  box(M.roofEdge, 0, eave - 0.015, back + 0.04, W, 0.13, 0.08);
  // Distinct open bays with the original's light-colored columns and slim overhead rails.
  const postXs = [-0.31 * W, -0.04 * W, 0.23 * W, 0.47 * W];
  for (const x of postXs) {
    box(M.trim, x, 1.62, front - 0.22, 0.16, 3.02, 0.18);
    box(M.marking, x, 0.78, front - 0.12, 0.18, 0.42, 0.19);
  }
  box(M.metal, 0, 3.05, front - 0.23, W * 0.9, 0.13, 0.12);
  box(M.trim, 0, 2.91, front - 0.23, W * 0.9, 0.07, 0.13);
  // Existing left-front personnel entrance, set into its own short wall return without closing the garage.
  const ex = row.entrance.x, ez = row.entrance.z, doorW = 0.76, left = ex - doorW / 2 - 0.12, right = ex + doorW / 2 + 0.12;
  const wallFrontZ = front - 0.08;
  box(M.wall, (-W / 2 + left) / 2, 1.52, wallFrontZ - 0.07, left + W / 2, 2.88, 0.14);
  box(M.wall, (right - 2.78) / 2, 1.52, wallFrontZ - 0.07, -2.78 - right, 2.88, 0.14);
  box(M.wall, ex, 2.65, wallFrontZ - 0.07, right - left, 0.62, 0.14);
  door(M, row, { w: doorW, h: 2.05, faceZ: ez - 0.025 });
  addressPlate(M, ex + 0.63, 2.27, wallFrontZ + 0.005, 0.43, 0.22);
  // Hanging Korean department sign, carefully offset from the fascia face.
  for (const x of [-0.66, 0.66]) box(M.metal, x, 2.93, front - 0.13, 0.035, 0.39, 0.045);
  signboard(M, 0, 2.66, front - 0.115, 1.8, 0.43);
  for (const x of [-2.55, 2.62]) {
    box(M.light, x, 3.0, front - 0.13, 0.23, 0.09, 0.11);
    box(M.dark, x, 3.075, front - 0.13, 0.28, 0.035, 0.13);
  }
  // Painted bay guides reproduce the yellow floor markings visible in the source.
  for (const x of [-2.12, 0.15, 2.14]) box(M.marking, x, 0.184, 0.05, 0.055, 0.012, D * 0.74);
  box(M.marking, 0, 0.184, front - 0.52, W * 0.7, 0.012, 0.055);
}

function archRoof(M, row, f) {
  const { W, D, cx, x0, x1 } = f, back = -D / 2, front = D / 2, eave = 3.83, peak = row.h, steps = 20;
  const profile = [];
  for (let i = 0; i <= steps; i++) {
    const x = x0 + (x1 - x0) * i / steps;
    const u = (x - cx) / (x1 - x0) * 2;
    profile.push([x, eave + (peak - eave) * Math.max(0, 1 - u * u)]);
  }
  const surface = (material, offset, underside = false) => {
    const positions = [], normals = [], uvs = [], indices = [];
    for (let i = 0; i <= steps; i++) {
      const [x, y] = profile[i];
      const slope = i === 0 ? (profile[1][1] - y) / (profile[1][0] - x)
        : i === steps ? (y - profile[i - 1][1]) / (x - profile[i - 1][0])
          : (profile[i + 1][1] - profile[i - 1][1]) / (profile[i + 1][0] - profile[i - 1][0]);
      const n = underside ? [slope, -1, 0] : [-slope, 1, 0], nl = Math.hypot(...n);
      for (const z of [back, front]) {
        positions.push(x, y + offset, z); normals.push(n[0] / nl, n[1] / nl, 0); uvs.push(x, z);
      }
    }
    for (let i = 0; i < steps; i++) {
      const a = i * 2, b = a + 2;
      indices.push(...(underside ? [a, b, b + 1, a, b + 1, a + 1] : [a, a + 1, b + 1, a, b + 1, b]));
    }
    allParts().push({ material, positions, normals, uvs, indices,
      box: { min: [x0, eave + offset, back], max: [x1, peak + offset, front] } });
  };
  surface(M.roof, 0);
  surface(M.roofEdge, -0.1, true);
  // Slim curved front and rear fascia bands make the barrel edge read as a built roof, not a paper surface.
  for (let i = 0; i < steps; i++) {
    const [xa, ya] = profile[i], [xb, yb] = profile[i + 1];
    polygon(M.trim, [[xa, ya, front], [xb, yb, front], [xb, yb - 0.1, front], [xa, ya - 0.1, front]], [0, 0, 1]);
    polygon(M.trim, [[xb, yb, back], [xa, ya, back], [xa, ya - 0.1, back], [xb, yb - 0.1, back]], [0, 0, -1]);
  }
}

function bBarrel(M, row, f) {
  const { W, D, x0, x1 } = f, front = D / 2, back = -D / 2, officeLeft = f.officeLeft;
  const eave = 3.76;
  box(M.wall, -W / 2 + 0.1, 1.91, 0, 0.2, 3.48, D - 0.2);
  box(M.wall, (x0 + officeLeft) / 2, 1.83, -D / 2 + 0.1, officeLeft - x0, 3.3, 0.2);
  // Main entry remains completely open: four slim columns carry the front spring line.
  for (const x of [x0 + 0.22, x0 + (x1 - x0) * 0.32, x0 + (x1 - x0) * 0.66, x1 - 0.14]) {
    box(M.trim, x, 1.92, front - 0.18, 0.17, 3.54, 0.18);
    box(M.marking, x, 0.73, front - 0.1, 0.18, 0.36, 0.19);
  }
  box(M.metal, (x0 + x1) / 2, eave - 0.16, front - 0.19, x1 - x0 - 0.14, 0.16, 0.14);
  archRoof(M, row, f);
  // The original centered garage-bay marker becomes a legible Korean maintenance sign.
  signboard(M, (x0 + x1) / 2, 3.28, front - 0.13, 1.8, 0.43);
  // One-storey side office stays attached on the right under its own smaller flat cap.
  const left = f.officeLeft, right = W / 2, backZ = -0.375 * D, doorZ = row.entrance.z;
  const ox = (left + right) / 2, ow = right - left;
  box(M.wall, right - 0.1, 1.27, (backZ + doorZ) / 2, 0.2, 2.22, doorZ - backZ);
  box(M.wall, left + 0.08, 1.27, (backZ + doorZ) / 2, 0.16, 2.22, doorZ - backZ);
  box(M.wall, ox, 1.25, backZ + 0.1, ow - 0.28, 2.18, 0.2);
  const dx = row.entrance.x, doorW = Math.min(0.75, ow * 0.46), dl = dx - doorW / 2 - 0.1, dr = dx + doorW / 2 + 0.1;
  box(M.wall, (left + dl) / 2, 1.23, doorZ - 0.06, dl - left, 2.12, 0.12);
  box(M.wall, (dr + right) / 2, 1.23, doorZ - 0.06, right - dr, 2.12, 0.12);
  box(M.wall, dx, 2.08, doorZ - 0.06, dr - dl, 0.42, 0.12);
  door(M, row, { w: doorW, h: 1.8, faceZ: doorZ - 0.015 });
  const roofX = right - (ow + 0.18) / 2;
  const roofZ = (backZ - 0.07 + front) / 2;
  box(M.roof, roofX, 2.53, roofZ, ow + 0.18, 0.14, front - backZ + 0.07);
  const roofW = ow + 0.18, roofD = front - backZ + 0.07;
  box(M.trim, roofX, 2.62, front - 0.025, roofW, 0.045, 0.05);
  box(M.trim, roofX, 2.62, backZ - 0.045, roofW, 0.045, 0.05);
  for (const x of [roofX - roofW / 2 + 0.025, roofX + roofW / 2 - 0.025])
    box(M.trim, x, 2.62, roofZ, 0.05, 0.045, roofD);
  // Clean framed side-office windows face +x; glazing is inset behind the rails.
  const winX = W / 2 - 0.035;
  for (const z of [backZ + 0.9, backZ + 2.35]) {
    box(M.glass, winX - 0.025, 1.45, z, 0.035, 0.76, 1.0);
    for (const dz of [-0.52, 0.52]) box(M.trim, winX, 1.45, z + dz, 0.055, 0.86, 0.075);
    for (const yy of [1.0, 1.9]) box(M.trim, winX, yy, z, 0.055, 0.075, 1.08);
    box(M.trim, winX + 0.012, 1.45, z, 0.04, 0.74, 0.045);
  }
  // A small interior work shelf is visible through the glazing.
  box(M.wood, W / 2 - 0.58, 0.86, backZ + 1.25, 0.65, 0.09, 0.8);
  box(M.blue, W / 2 - 0.68, 1.2, backZ + 1.22, 0.28, 0.54, 0.24);
  addressPlate(M, dx - 0.54, 2.05, doorZ + 0.008, 0.4, 0.2);
  signboard(M, ox, 2.2, doorZ + 0.07, Math.min(1.2, ow * 0.72), 0.33);
  // Small olive-free roof vent and wall light belong to the office, not the barrel silhouette.
  box(M.dark, W / 2 - 0.34, 2.74, backZ + 0.72, 0.42, 0.1, 0.46);
  box(M.metal, W / 2 - 0.34, 2.93, backZ + 0.72, 0.24, 0.3, 0.24);
  wallUtilities(M, row, true);
}

function groundAndStreet(M, row, B, kind) {
  const W = row.w, D = row.d;
  box(M.floor, 0, 0.09, 0, W, 0.18, D);
  // Drain-channel strips at the edges and lamps beneath the front beam.
  box(M.dark, 0, 0.19, -D / 2 + 0.34, W - 0.26, 0.025, 0.075);
  box(M.trim, 0, 0.205, -D / 2 + 0.34, W - 0.32, 0.018, 0.025);
  for (const x of [-W * 0.38, W * 0.38]) {
    box(M.dark, x, 3.0, D / 2 - 0.35, 0.28, 0.07, 0.18);
    box(M.light, x, 2.94, D / 2 - 0.35, 0.19, 0.035, 0.12);
  }
  // Small planter, refuse bin and painted service-direction plate sit at the sides, not in the doorway.
  const px = B ? -W * 0.43 : W * 0.43;
  plant(M, px, D * 0.34, 0.82);
  bin(M, B ? -W * 0.38 : W * 0.38, D * 0.31, 'blue');
  box(M.trim, -W / 2 + 0.42, 2.55, D / 2 - 0.22, 0.45, 0.31, 0.08);
  box(M.blue, -W / 2 + 0.42, 2.55, D / 2 - 0.175, 0.34, 0.2, 0.015);
  if (kind === 'road') roadEquipment(M, row, B); else snowEquipment(M, row, B);
}

export async function makeGarage(row, kind, B) {
  const { materials, M } = materialsFor(kind, B);
  const textures = await makeLabelTextures(kind);
  if (B) {
    // Relative plan follows the expanded curved-roof garage and its projecting right-hand office.
    const W = row.w, D = row.d, cx = -0.075 * W, x0 = -W / 2, x1 = 0.35 * W;
    const f = { W, D, cx, x0, x1, officeLeft: 0.32 * W };
    bBarrel(M, row, f);
    groundAndStreet(M, row, true, kind);
  } else {
    aGable(M, row);
    wallUtilities(M, row, false);
    groundAndStreet(M, row, false, kind);
  }
  return { materials, textures, bake: { strength: 0.15 } };
}

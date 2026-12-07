// Leafless seasonal tree: preserve the original straight leader and its three paired branch tiers.
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE as P, WOODS, drawing } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const tint = (c) => [...c.map((v) => v / 255), 1];
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const mul = (a, s) => a.map((v) => v * s);
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const BARK = 0, END = 1, GOLD = 2, CLAY = 3, PEACH = 4, CORD = 5, BOARD = 6, LABEL = 7, BUD = 8, KNOT = 9;
const trunkZ = -0.0247444243;

function bounds(p) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p[i + k]); max[k] = Math.max(max[k], p[i + k]);
  }
  return { min, max };
}

function mesh(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

// Smooth tapered rings, with low segment counts and independently shaded opaque end caps.
function limb(material, path, seg = 8) {
  const p = [], n = [], uv = [], ix = [], frames = [];
  let distance = 0;
  for (let j = 0; j < path.length; j++) {
    const c = path[j].slice(0, 3), before = path[Math.max(0, j - 1)], after = path[Math.min(path.length - 1, j + 1)];
    const axis = unit(sub(after.slice(0, 3), before.slice(0, 3)));
    const x = unit(cross(Math.abs(axis[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1], axis)), z = cross(axis, x);
    const slope = (before[3] - after[3]) / (Math.hypot(...sub(after.slice(0, 3), before.slice(0, 3))) || 1);
    if (j) distance += Math.hypot(...sub(c, before.slice(0, 3)));
    frames.push({ c, axis, x, z, radius: path[j][3] });
    for (let i = 0; i <= seg; i++) {
      const a = TAU * i / seg, radial = add(mul(x, Math.cos(a)), mul(z, Math.sin(a)));
      p.push(...add(c, mul(radial, path[j][3])));
      n.push(...unit(add(radial, mul(axis, slope))));
      uv.push(i / seg, 1 - distance / 0.78);
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    ix.push(a, a + 1, b, a + 1, b + 1, b);
  }
  mesh(material, p, n, uv, ix);
  for (const end of [0, path.length - 1]) {
    const f = frames[end], normal = mul(f.axis, end ? 1 : -1);
    const pp = [...f.c], nn = [...normal], uu = [0.5, 0.5], ii = [];
    for (let i = 0; i < seg; i++) {
      const a = TAU * i / seg;
      pp.push(...add(f.c, mul(add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a))), f.radius)));
      nn.push(...normal); uu.push(0.5 + Math.cos(a) * 0.48, 0.5 + Math.sin(a) * 0.48);
      ii.push(...(end ? [0, i + 1, (i + 1) % seg + 1] : [0, (i + 1) % seg + 1, i + 1]));
    }
    mesh(end && material === BARK ? END : material, pp, nn, uu, ii);
  }
  return frames;
}

function bud(c, direction, length = 0.055) {
  const d = unit(direction);
  limb(BUD, [
    [...add(c, mul(d, -length * 0.15)), length * 0.16],
    [...add(c, mul(d, length * 0.2)), length * 0.25],
    [...add(c, mul(d, length * 0.62)), length * 0.17],
    [...add(c, mul(d, length)), length * 0.025],
  ], 6);
  limb(BARK, [[...add(c, mul(d, -length * 0.11)), length * 0.18], [...add(c, mul(d, length * 0.13)), length * 0.24]], 6);
}

function knot(y, angle, width, height) {
  const normal = [Math.sin(angle), 0, Math.cos(angle)], tangent = [Math.cos(angle), 0, -Math.sin(angle)];
  const radius = 0.14 - y / 3.4 * 0.1, c = [normal[0] * (radius + 0.002), y, trunkZ + normal[2] * (radius + 0.002)];
  const p = [...add(c, mul(normal, 0.001))], n = [...normal], uv = [0.5, 0.5], ix = [];
  for (let i = 0; i < 10; i++) {
    const a = TAU * i / 10, offset = Math.cos(a) * width / 2;
    const v = add(c, add(mul(tangent, offset), [0, Math.sin(a) * height / 2, 0]));
    p.push(...add(v, mul(normal, -offset * offset / (2 * radius))));
    n.push(...normal); uv.push(0.5 + Math.cos(a) * 0.46, 0.5 + Math.sin(a) * 0.46);
    ix.push(0, i + 1, (i + 1) % 10 + 1);
  }
  mesh(KNOT, p, n, uv, ix);
}

// Opaque folded leaves stay on the ground; the branch silhouette remains bare.
function fallenLeaf(material, c, length, width, angle) {
  const x = [Math.cos(angle), 0, Math.sin(angle)], z = [-Math.sin(angle), 0, Math.cos(angle)];
  const outline = [[-0.5, 0], [-0.27, -0.38], [0.13, -0.5], [0.5, 0], [0.13, 0.5], [-0.27, 0.38]];
  const p = [], n = [], uv = [], ix = [];
  for (const side of [1, -1]) {
    const base = p.length / 3;
    p.push(...add(c, [0, side > 0 ? 0.007 : 0, 0])); n.push(0, side, 0); uv.push(0.5, 0.5);
    for (const [a, b] of outline) {
      p.push(...add(c, add(add(mul(x, a * length), mul(z, b * width)), [0, Math.abs(a) * 0.008, 0])));
      n.push(0, side, 0); uv.push(a + 0.5, b + 0.5);
    }
    for (let i = 0; i < outline.length; i++) {
      const a = base + i + 1, b = base + (i + 1) % outline.length + 1;
      ix.push(...(side > 0 ? [base, b, a] : [base, a, b]));
    }
  }
  mesh(material, p, n, uv, ix);
  const stem = add(c, mul(x, -length * 0.53));
  limb(BARK, [[...add(stem, mul(x, -length * 0.10)), 0.0014], [...add(stem, mul(x, length * 0.07)), 0.0018]], 5);
}

async function textures() {
  const barkBase = mix(WOODS.oak.base, P.sand, 0.20);
  const barkDark = mix(barkBase, WOODS.walnut.base, 0.45), barkLight = mix(barkBase, P.sand, 0.38);
  let bark = `<rect width="256" height="256" fill="${hex(barkBase)}"/>`;
  for (let i = 0; i < 21; i++) {
    const x = i * 12.8 + Math.sin(i * 7) * 2.1;
    bark += `<path d="M${x} -8 Q${x + 6} 58 ${x - 1} 119 T${x + 1} 264" fill="none" stroke="${hex(i % 3 ? barkDark : barkLight)}" stroke-width="${i % 3 ? 1.8 : 2.8}" opacity=".60"/>`;
  }
  for (let i = 0; i < 34; i++) {
    const x = (i * 67 + 17) % 256, y = (i * 47 + 23) % 256, length = 3 + i % 5;
    bark += `<path d="M${x} ${y}l${length} -1" stroke="${hex(barkDark)}" stroke-width="1.7" stroke-linecap="round"/><path d="M${x} ${y + 2.2}h${length}" stroke="${hex(barkLight)}" stroke-width="1.2"/>`;
  }
  let rings = `<rect width="128" height="128" fill="${hex(WOODS.birch.base)}"/>`;
  for (const r of [9, 18, 29, 40, 53, 62]) rings += `<ellipse cx="61" cy="65" rx="${r}" ry="${r * 0.92}" fill="none" stroke="${hex(mix(WOODS.oak.base, WOODS.walnut.base, 0.25))}" stroke-width="1.6"/>`;
  rings += `<path d="M61 65l31 -9M22 21l15 17" stroke="${hex(WOODS.oak.base)}" stroke-width="1.1"/>`;
  let leaf = `<rect width="128" height="128" fill="${hex(P.white)}"/><path d="M0 64H128" stroke="${hex(P.brass)}" stroke-width="3.2"/>`;
  for (let i = 1; i <= 5; i++) leaf += `<path d="M${i * 20} 64l-19 -${20 + i * 3}M${i * 20} 64l-19 ${20 + i * 3}" fill="none" stroke="${hex(P.sand)}" stroke-width="2.8"/>`;
  const tag = `<rect width="256" height="128" fill="${hex(P.ivory)}"/><rect x="5" y="5" width="246" height="118" rx="14" fill="none" stroke="${hex(P.sage)}" stroke-width="4"/><path d="M28 97Q19 68 37 59Q50 80 28 97M28 97l9 -23" fill="${hex(P.butter)}" stroke="${hex(P.brass)}" stroke-width="2"/><text x="146" y="57" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="33" fill="${hex(P.charcoal)}">겨울나무</text><text x="147" y="91" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="${hex(P.navy)}">봄을 기다려요</text>`;
  const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`;
  return [
    await drawing(svg(256, 256, bark), 256, 256),
    await drawing(svg(128, 128, rings), 128, 128),
    await drawing(svg(128, 128, leaf), 128, 128),
    await drawing(svg(256, 128, tag), 256, 128),
  ];
}

function fit(row) {
  const parts = allParts(), b = bounds(parts.flatMap((p) => p.positions));
  const scale = [row.w, row.h, row.d].map((s, k) => s / (b.max[k] - b.min[k]));
  const origin = [(b.max[0] + b.min[0]) / 2, b.min[1], (b.max[2] + b.min[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      const n = unit([0, 1, 2].map((k) => part.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) {
        part.positions[i + k] = (part.positions[i + k] - origin[k]) * scale[k];
        part.normals[i + k] = n[k];
      }
    }
    part.box = bounds(part.positions);
  }
}

export default async function make(row) {
  // The leader and the six elbows use the original model's measured endpoints.
  limb(BARK, [[0, 0, trunkZ, 0.14], [0, 0.065, trunkZ, 0.137], [0.004, 0.3, trunkZ, 0.129], [0, 0.9, trunkZ, 0.112], [-0.003, 1.5, trunkZ, 0.096], [0.003, 2.1, trunkZ, 0.078], [0, 2.7, trunkZ, 0.061], [0, 3.38, trunkZ, 0.04], [0, 3.4, trunkZ, 0.034]], 12);
  for (const s of [-1, 1]) {
    limb(BARK, [[s * 0.04, 0.11, trunkZ, 0.046], [s * 0.13, 0.045, trunkZ, 0.028], [s * 0.195, 0.012, trunkZ + 0.015, 0.011]], 7);
    limb(BARK, [[s * 0.035, 0.1, trunkZ + 0.04, 0.035], [s * 0.092, 0.03, 0.105, 0.02], [s * 0.13, 0.011, 0.125, 0.008]], 6);
    limb(BARK, [[s * 0.035, 0.105, trunkZ - 0.04, 0.035], [s * 0.095, 0.032, -0.105, 0.021], [s * 0.145, 0.011, -0.13, 0.008]], 6);
  }

  for (let tier = 0; tier < 3; tier++) for (const s of [-1, 1]) {
    const y = 1.2 + tier * 0.55, x = 0.85 - tier * 0.12, elbowY = 1.7 + tier * 0.6, z = trunkZ + tier * 0.08;
    const start = [0, y, trunkZ], elbow = [s * x, elbowY, z], tip = [s * (x + 0.18), elbowY + 0.45, z - 0.12];
    limb(BARK, [[...start, 0.052 - tier * 0.006], [s * x * 0.32, y + (elbowY - y) * 0.28, trunkZ + tier * 0.018, 0.045 - tier * 0.005], [s * x * 0.75, y + (elbowY - y) * 0.73, z * 0.7 + trunkZ * 0.3, 0.033 - tier * 0.003], [...elbow, 0.026 - tier * 0.002]], 9);
    limb(BARK, [[...elbow, 0.026 - tier * 0.002], [s * (x + 0.035), elbowY + 0.09, z - 0.024, 0.022], [s * (x + 0.12), elbowY + 0.3, z - 0.082, 0.016], [...tip, 0.011]], 7);
    const collar = add(start, mul(unit(sub(elbow, start)), 0.075));
    limb(BARK, [[...add(collar, mul(unit(sub(elbow, start)), -0.03)), 0.062 - tier * 0.007], [...collar, 0.059 - tier * 0.007], [...add(collar, mul(unit(sub(elbow, start)), 0.045)), 0.044 - tier * 0.005]], 8);
    bud(add(elbow, [s * 0.013, 0.05, 0.016]), [s * 0.6, 0.5, 0.3]);
    bud(add(tip, [-s * 0.025, -0.06, 0.016]), [-s * 0.4, 0.7, 0.1]);
    bud(tip, [s * 0.25, 0.92, -0.25], 0.039);
  }

  for (const [y, angle, w, h] of [[0.45, 0.1, 0.042, 0.078], [1.03, -0.4, 0.035, 0.061], [1.88, 0.4, 0.03, 0.057], [2.65, -0.2, 0.024, 0.048], [0.65, 3.2, 0.039, 0.07], [1.6, 2.8, 0.032, 0.062], [2.45, 3.5, 0.025, 0.048]]) knot(y, angle, w, h);

  // Two soft twine wraps, a rounded tag, two eyelets and both printed faces.
  for (const y of [0.9, 0.918]) cylinder(CORD, 0, y, trunkZ, 0.116, 0.009, { seg: 12, res: 1 });
  const tieZ = trunkZ + 0.119;
  for (const s of [-1, 1]) {
    limb(CORD, [[0.01, 0.908, tieZ, 0.0035], [0.01 + s * 0.025, 0.925, tieZ + 0.002, 0.003], [0.01 + s * 0.035, 0.912, tieZ + 0.003, 0.003], [0.01 + s * 0.016, 0.901, tieZ + 0.003, 0.003], [0.01, 0.908, tieZ, 0.0035]], 5);
    limb(CORD, [[0.01, 0.907, tieZ + 0.003, 0.0035], [0.01 + s * 0.012, 0.879, tieZ + 0.004, 0.003], [0.01 + s * 0.025, 0.868, tieZ + 0.005, 0.0025]], 5);
  }
  const tagX = 0.13, tagY = 0.75, tagZ = 0.116, tagW = 0.33, tagH = 0.18;
  roundedBox(BOARD, tagX, tagY, tagZ, tagW, tagH, 0.016, 0.009, { seg: 1, res: 1 });
  for (const s of [-1, 1]) {
    const x = tagX + s * tagW * 0.40;
    cylinder(CORD, x, tagY + 0.066, tagZ + 0.009, 0.006, 0.003, { axis: 'z', seg: 6, res: 1 });
    limb(CORD, [[s * 0.055, 0.91, trunkZ + 0.104, 0.003], [x, 0.86, tagZ + 0.002, 0.003], [x, tagY + 0.066, tagZ + 0.012, 0.003]], 5);
  }
  decal(LABEL, tagX, tagY - 0.005, tagZ + 0.0082, tagW * 0.90, tagH * 0.82, '+z');
  decal(LABEL, tagX, tagY - 0.005, tagZ - 0.0082, tagW * 0.90, tagH * 0.82, '-z');

  const leaves = [[-0.23, 0.045, 0.16, 0.068, 0.25], [0.21, 0.07, 0.15, 0.07, -0.5], [-0.13, 0.125, 0.13, 0.064, -0.2], [0.31, -0.04, 0.14, 0.064, 0.3], [-0.29, -0.055, 0.125, 0.06, -0.6], [0.06, 0.13, 0.11, 0.052, 0.05], [0.17, -0.11, 0.12, 0.056, 0.1], [-0.29, 0.11, 0.145, 0.066, -0.25]];
  leaves.forEach(([x, z, l, w, a], i) => fallenLeaf([GOLD, CLAY, PEACH][i % 3], [x, 0.006 + i % 2 * 0.002, z], l, w, a));

  fit(row);
  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 6000) throw Error(`Tree exceeds 6000-point budget: ${points}`);
  return {
    materials: [
      { name: 'Soft oak bark, furrows and lenticels', texture: 0 },
      { name: 'Pale end grain and branch scars', texture: 1 },
      { name: 'Fallen golden leaves with veins', texture: 2, color: tint(mix(P.butter, P.brass, 0.45)) },
      { name: 'Fallen clay leaves with veins', texture: 2, color: tint(P.clay) },
      { name: 'Fallen peach leaves with veins', texture: 2, color: tint(P.peach) },
      { name: 'Natural soft twine and eyelets', color: tint(P.sand) },
      { name: 'Rounded ivory seasonal tag', color: tint(P.ivory) },
      { name: '겨울나무 · 봄을 기다려요', texture: 3 },
      { name: 'Closed dormant buds', texture: 1, color: tint(P.clay) },
      { name: 'Warm darker knot rings', texture: 1, color: tint(mix(P.sand, WOODS.oak.base, 0.5)) },
    ],
    textures: await textures(),
    bake: { far: 0.24, strength: 0.38 },
  };
}

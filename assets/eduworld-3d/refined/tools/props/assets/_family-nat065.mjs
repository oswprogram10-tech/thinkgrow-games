// Seven wetland species, thirteen catalog forms. Closed opaque leaves and petals,
// species-seeded habits, one shared vein atlas, and exact catalog-space bounds.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const mul = (a, s) => a.map(v => v * s);
const mix = (a, b, t) => add(mul(a, 1 - t), mul(b, t));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const tint = (base, channels) => base.map((v, k) => v * channels[k] / 255).concat(1);
const shade = (color, k) => color.map((v, i) => i === 3 ? v : Math.min(1, v * k));
function random(seed) {
  let state = 2166136261;
  for (const c of seed) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  return () => { state += 0x6D2B79F5; let t = state; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}
function mesh(material, points, indices, uv, tile = 0) {
  const positions = points.flat(), normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3), n = cross(sub(points[b], points[a]), sub(points[c], points[a]));
    for (const index of [a, b, c]) for (let k = 0; k < 3; k++) normals[index * 3 + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...unit(normals.slice(i, i + 3)));
  const uvs = points.flatMap((_, i) => {
    const [u, v] = uv?.[i] || [0.5, 0.5];
    return [(tile % 2 + 0.025 + u * 0.95) / 2, (Math.floor(tile / 2) + 0.025 + v * 0.95) / 2];
  });
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part); return part;
}

function leanParts(first, center, pitch, yaw) {
  const turn = p => {
    const [x, y, z] = p, yy = y * Math.cos(pitch) - z * Math.sin(pitch), zz = y * Math.sin(pitch) + z * Math.cos(pitch);
    return [x * Math.cos(yaw) + zz * Math.sin(yaw), yy, -x * Math.sin(yaw) + zz * Math.cos(yaw)];
  };
  for (const part of allParts().slice(first)) {
    for (let i = 0; i < part.positions.length; i += 3) {
      const p = add(center, turn(sub(part.positions.slice(i, i + 3), center))), n = turn(part.normals.slice(i, i + 3));
      for (let k = 0; k < 3; k++) { part.positions[i + k] = p[k]; part.normals[i + k] = n[k]; }
    }
    part.box = bounds(part.positions);
  }
}

// A closed, smoothly shaded, slightly convex leaf: no invisible alpha cards.
function leaf(material, center, length, width, angle, { kind = 'lance', tilt = 0, arch = 0.025, segments = 10, tile = 0 } = {}) {
  const points = [], uv = [], indices = [], n = segments;
  const place = (x, y, z) => {
    const yy = y * Math.cos(tilt) - z * Math.sin(tilt), zz = y * Math.sin(tilt) + z * Math.cos(tilt);
    return add(center, [x * Math.cos(angle) + zz * Math.sin(angle), yy, -x * Math.sin(angle) + zz * Math.cos(angle)]);
  };
  for (const side of [1, -1]) {
    points.push(place(0, arch * side, 0)); uv.push([0.5, 0.5]);
    for (let j = 0; j < n; j++) {
      const a = j * TAU / n;
      let x = Math.cos(a), z = Math.sin(a);
      if (kind === 'moss') {
        [x, z] = [[0, -1], [0.7, -0.56], [0.28, -0.2], [1, 0.08], [0.35, 0.32],
          [0, 1], [-0.35, 0.32], [-1, 0.08], [-0.28, -0.2], [-0.7, -0.56]][j];
      } else if (kind === 'kidney') {
        const notch = 1 - 0.6 * Math.exp(-Math.pow((a - Math.PI / 2) / 0.38, 2));
        const scallop = 1 + 0.012 * Math.cos(a * 7);
        x *= notch * scallop; z *= notch * scallop;
      } else if (kind === 'round') { const scallop = 1 + 0.035 * Math.cos(a * 8); x *= scallop; z *= scallop; }
      else if (kind !== 'oval') { x *= 0.78 + 0.22 * Math.abs(Math.cos(a)); }
      points.push(place(x * width / 2, side * 0.007, z * length / 2));
      uv.push([0.5 + x * 0.48, 0.5 + z * 0.48]);
    }
  }
  const bottom = n + 1;
  for (let j = 0; j < n; j++) {
    const a = 1 + j, b = 1 + (j + 1) % n;
    indices.push(0, b, a, bottom, bottom + a, bottom + b);
    indices.push(a, b, bottom + b, a, bottom + b, bottom + a);
  }
  return mesh(material, points, indices, uv, tile);
}

function tube(material, path, radius = 0.008, sides = 4) {
  const axis = unit(sub(path.at(-1), path[0]));
  const u = unit(cross(axis, Math.abs(axis[1]) < 0.85 ? [0, 1, 0] : [1, 0, 0])), v = cross(axis, u);
  const points = [], uv = [], indices = [];
  path.forEach((p, i) => {
    for (let j = 0; j < sides; j++) {
      const a = j * TAU / sides, r = radius * (1 - i / path.length * 0.22);
      points.push(add(p, add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r)))); uv.push([j / sides, i / (path.length - 1)]);
    }
  });
  for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = i * sides + (j + 1) % sides, c = b + sides, d = a + sides;
    indices.push(a, b, c, a, c, d);
  }
  const start = points.length; points.push(path[0], path.at(-1)); uv.push([0.5, 0.5], [0.5, 0.5]);
  for (let j = 0; j < sides; j++) indices.push(start, (j + 1) % sides, j, start + 1, (path.length - 1) * sides + j, (path.length - 1) * sides + (j + 1) % sides);
  return mesh(material, points, indices, uv, 0);
}

function bead(material, center, rx, ry = rx, rz = rx, sides = 6) {
  const points = [add(center, [0, ry, 0])], uv = [[0.5, 0]], indices = [];
  for (let ring = 1; ring <= 2; ring++) for (let i = 0; i < sides; i++) {
    const a = i * TAU / sides, e = ring * Math.PI / 3;
    points.push(add(center, [Math.cos(a) * rx * Math.sin(e), Math.cos(e) * ry, Math.sin(a) * rz * Math.sin(e)]));
    uv.push([i / sides, ring / 3]);
  }
  const bottom = points.length; points.push(add(center, [0, -ry, 0])); uv.push([0.5, 1]);
  for (let i = 0; i < sides; i++) {
    const a = 1 + i, b = 1 + (i + 1) % sides, c = a + sides, d = b + sides;
    indices.push(0, b, a, a, b, d, a, d, c, bottom, c, d);
  }
  return mesh(material, points, indices, uv, 3);
}

// Curved, closed blades and falls have a central fold and a rounded widening profile.
function ribbon(material, path, width, { tile = 0, roll = 0, petal = false } = {}) {
  const points = [], uv = [], indices = [], rows = 5;
  const widths = petal ? [0.12, 0.62, 1, 0.83, 0.22] : [0.33, 0.95, 0.85, 0.46, 0.015];
  const direction = unit(sub(path.at(-1), path[0]));
  let across = unit(cross(direction, [0, 1, 0]));
  if (Math.hypot(direction[0], direction[2]) < 0.05) across = [Math.cos(roll), 0, Math.sin(roll)];
  else across = unit(add(mul(across, Math.cos(roll)), mul(cross(across, direction), Math.sin(roll))));
  const normal = unit(cross(across, direction));
  for (const side of [1, -1]) for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1), a = mix(path[0], path[1], t), b = mix(path[1], path[2], t), p = mix(a, b, t);
    for (let j = 0; j < 3; j++) {
      const x = j - 1, fold = (1 - Math.abs(x)) * width * (petal ? 0.12 : 0.16) * Math.sin(Math.PI * t);
      points.push(add(p, add(mul(across, x * width * widths[i] / 2), mul(normal, fold + side * 0.0025))));
      uv.push([j / 2, 1 - t]);
    }
  }
  const bottom = rows * 3;
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < 2; j++) {
    const a = i * 3 + j, b = a + 1, c = b + 3, d = a + 3;
    indices.push(a, b, c, a, c, d, bottom + a, bottom + c, bottom + b, bottom + a, bottom + d, bottom + c);
  }
  const boundary = [0, 1, 2, 5, 8, 11, 14, 13, 12, 9, 6, 3];
  for (let j = 0; j < boundary.length; j++) {
    const a = boundary[j], b = boundary[(j + 1) % boundary.length];
    indices.push(a, bottom + a, bottom + b, a, bottom + b, b);
  }
  return mesh(material, points, indices, uv, tile);
}

function floret(center, radius, angle) {
  const first = allParts().length;
  const points = [], uv = [], indices = [], n = 20;
  for (const side of [1, -1]) {
    points.push(add(center, [0, side * 0.008, 0])); uv.push([0.5, 0.5]);
    for (let i = 0; i < n; i++) {
      const a = i * TAU / n + angle, r = radius * (0.82 + 0.18 * Math.cos((a - angle) * 5));
      points.push(add(center, [Math.cos(a) * r, side * 0.007 + radius * 0.12, Math.sin(a) * r]));
      uv.push([0.5 + Math.cos(a) * 0.48, 0.5 + Math.sin(a) * 0.48]);
    }
  }
  for (let i = 0; i < n; i++) {
    const a = i + 1, b = (i + 1) % n + 1;
    indices.push(0, b, a, n + 1, n + 1 + a, n + 1 + b, a, b, n + 1 + b, a, n + 1 + b, n + 1 + a);
  }
  mesh(3, points, indices, uv, 2);
  bead(4, add(center, [0, 0.024, 0]), radius * 0.23, 0.013, radius * 0.23, 5);
  leanParts(first, center, 0.28 + 0.2 * Math.sin(angle * 1.6), angle);
}

function forgetMeNot(rand, wide) {
  const count = wide ? 9 : 7;
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996 + rand() * 0.5, r = (i ? 0.17 + rand() * 0.15 : 0.05) * (wide ? 1.12 : 1);
    const root = [Math.cos(a) * r * 0.68, 0, Math.sin(a) * r * 0.68];
    const tip = [Math.cos(a) * r, 0.72 + rand() * 0.2, Math.sin(a) * r];
    const middle = mix(root, tip, 0.5); middle[1] += 0.04;
    tube(2, [root, middle, tip], 0.009);
    for (let j = 0; j < 3; j++) {
      const at = mix(root, tip, 0.18 + j * 0.19), direction = a + j * 2.45 + (rand() - 0.5) * 0.5;
      const center = add(at, [Math.sin(direction) * 0.07, 0.035, Math.cos(direction) * 0.07]);
      leaf((i + j) % 3 ? 0 : 1, center, 0.17 + rand() * 0.045, 0.067 + rand() * 0.015, direction,
        { tilt: -0.2 - rand() * 0.35, arch: 0.015 });
    }
    for (let j = 0; j < 2; j++) {
      const direction = a + j * 2.1 + 0.6, flower = add(tip, [Math.sin(direction) * 0.065, j * 0.04, Math.cos(direction) * 0.065]);
      tube(2, [mix(root, tip, 0.78), flower], 0.005);
      floret(flower, 0.042 + rand() * 0.01, direction);
    }
    const bud = add(tip, [-0.023, 0.045, 0.018]);
    tube(2, [tip, bud], 0.0045); bead(3, bud, 0.014, 0.023, 0.014, 5);
  }
}

function groundcover(rand, wide, kidney) {
  const count = kidney ? (wide ? 29 : 23) : (wide ? 30 : 25);
  const crowns = kidney ? [[-0.21, -0.16], [0.16, 0.19], [0.24, -0.2]] : [[-0.17, -0.23], [0.18, 0.11], [-0.19, 0.19], [0.21, -0.22]];
  if (wide) crowns.push([0.04, 0.32]);
  for (let i = 0; i < crowns.length - 1; i++) tube(2, [[...crowns[i].slice(0, 1), 0.025, crowns[i][1]], [crowns[i + 1][0], 0.025, crowns[i + 1][1]]], 0.007);
  for (let i = 0; i < count; i++) {
    const crown = crowns[i % crowns.length], a = i * 2.39996 + rand() * 0.9;
    const r = 0.02 + Math.sqrt(rand()) * 0.16;
    const h = 0.34 + rand() * 0.51 + (i % 5 === 0 ? 0.12 : 0);
    const center = [crown[0] + Math.cos(a) * r, h, crown[1] + Math.sin(a) * r];
    const root = [crown[0], 0, crown[1]];
    tube(2, [root, mix(root, center, 0.62), center], kidney ? 0.008 : 0.009);
    const radius = (kidney ? 0.1 : 0.105) + rand() * 0.03;
    leaf(i % 4 === 0 ? 1 : 0, center, radius * (kidney ? 1.75 : 2), radius * (kidney ? 2.35 : 2), a,
      { kind: kidney ? 'kidney' : 'round', tilt: kidney ? -0.18 + (rand() - 0.5) * 1.05 : (rand() - 0.5) * 0.7,
        arch: kidney ? 0.025 : 0.014, segments: kidney ? 20 : 12, tile: 1 });
  }
  // Small, species-appropriate umbels stay beneath the leaf canopy.
  for (let i = 0; i < 3; i++) {
    const [x, z] = crowns[i], top = [x + 0.05, 0.38 + rand() * 0.15, z - 0.05];
    tube(2, [[x, 0, z], top], 0.005);
    for (let j = 0; j < 3; j++) bead(3, add(top, [Math.cos(j * TAU / 3) * 0.018, 0, Math.sin(j * TAU / 3) * 0.018]), 0.012, 0.018, 0.012, 4);
  }
}

function iris(rand, wide) {
  const crowns = wide ? [[-0.25, -0.14], [0.22, 0.08], [-0.04, 0.24]] : [[-0.17, -0.12], [0.17, 0.02], [-0.02, 0.16]];
  crowns.forEach(([x, z], i) => {
    for (let j = 0; j < 5; j++) {
      const a = j * TAU / 5 + i * 0.9 + rand() * 0.5, reach = 0.24 + rand() * 0.2, height = 0.35 + rand() * 0.42;
      ribbon(j % 3 ? 0 : 1, [[x, 0, z], [x + Math.sin(a) * reach * 0.45, height * 0.76, z + Math.cos(a) * reach * 0.45],
        [x + Math.sin(a) * reach, height, z + Math.cos(a) * reach]], 0.043 + rand() * 0.019);
    }
  });
  const flowers = wide ? 4 : 3;
  for (let i = 0; i < flowers; i++) {
    const crown = crowns[i % crowns.length], a = i * 2.4 + rand() * 0.4;
    const center = [crown[0] + Math.sin(a) * 0.055, 0.75 + rand() * 0.08, crown[1] + Math.cos(a) * 0.06];
    tube(2, [[crown[0], 0, crown[1]], mix([crown[0], 0, crown[1]], center, 0.6), center], 0.011);
    leaf(1, add(center, [0.013, -0.11, -0.01]), 0.11, 0.038, a, { tilt: -1.12, arch: 0.012 });
    for (let j = 0; j < 3; j++) {
      const angle = a + j * TAU / 3, radial = [Math.sin(angle), 0, Math.cos(angle)];
      ribbon(3, [center, add(center, add(mul(radial, 0.19), [0, 0.05, 0])), add(center, add(mul(radial, 0.23), [0, -0.23, 0]))], 0.145,
        { petal: true, tile: 2 });
      ribbon(5, [center, add(center, add(mul(radial, 0.07), [0, 0.18, 0])), add(center, add(mul(radial, 0.13), [0, 0.24, 0]))], 0.093,
        { petal: true, tile: 2, roll: 0.28 });
      ribbon(4, [add(center, [0, 0.012, 0]), add(center, add(mul(radial, 0.075), [0, 0.012, 0])), add(center, add(mul(radial, 0.12), [0, -0.022, 0]))], 0.022,
        { petal: true, tile: 2 });
    }
  }
}

function parnassia(rand, wide) {
  const roots = [[-0.13, -0.06], [0.12, 0.07], [0.03, -0.14]];
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4 + rand() * 0.2, r = 0.1 + rand() * 0.11;
    const center = [Math.sin(a) * r, 0.1 + rand() * 0.13, Math.cos(a) * r];
    tube(2, [[center[0] * 0.25, 0, center[2] * 0.25], center], 0.008);
    leaf(i % 3 ? 0 : 1, center, 0.2 + rand() * 0.05, 0.17 + rand() * 0.04, a,
      { kind: 'kidney', tilt: -0.25, arch: 0.025, segments: 18, tile: 1 });
  }
  const count = wide ? 5 : 4;
  for (let i = 0; i < count; i++) {
    const [x, z] = roots[i % roots.length], a = i * 2.39996;
    const center = [x + Math.sin(a) * 0.08, 0.67 + rand() * 0.28, z + Math.cos(a) * 0.08];
    tube(2, [[x, 0, z], [x, center[1] * 0.58, z], center], 0.008);
    leaf(0, [x + 0.018, center[1] * 0.43, z], 0.1, 0.072, a, { kind: 'kidney', tilt: -0.9, segments: 8, tile: 1 });
    const flowerStart = allParts().length;
    for (let j = 0; j < 5; j++) {
      const angle = a + j * TAU / 5;
      leaf(3, add(center, [Math.sin(angle) * 0.077, 0.008, Math.cos(angle) * 0.077]), 0.205, 0.16, angle,
        { kind: 'oval', tilt: -0.15, arch: 0.015, segments: 12, tile: 2 });
      bead(4, add(center, [Math.sin(angle) * 0.027, 0.034, Math.cos(angle) * 0.027]), 0.009, 0.013, 0.009, 4);
    }
    bead(5, add(center, [0, 0.027, 0]), 0.022, 0.02, 0.022, 5);
    leanParts(flowerStart, center, 0.65 + rand() * 0.28, 0.55 + Math.sin(a) * 0.7);
  }
}

function sphagnum(rand, wide) {
  const count = wide ? 16 : 14;
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996 + rand() * 0.5, r = Math.sqrt((i + 0.5) / count) * 0.38;
    const x = Math.cos(a) * r, z = Math.sin(a) * r * (wide ? 1.12 : 1), height = 0.47 + rand() * 0.45;
    tube(2, [[x, 0, z], [x + 0.01, height * 0.8, z]], 0.011);
    for (let j = 0; j < 5; j++) {
      const angle = a + j * TAU / 5, reach = 0.045 + rand() * 0.02;
      leaf((i + j) % 3 ? 0 : 1, [x + Math.sin(angle) * reach, height + (rand() - 0.5) * 0.2, z + Math.cos(angle) * reach], 0.16, 0.052, angle,
        { kind: 'moss', tilt: -0.5 - rand() * 0.6, arch: 0.024, segments: 10, tile: 3 });
    }
    leaf(0, [x - 0.025, height * 0.48, z + 0.015], 0.13, 0.029, a,
      { tilt: -0.6, arch: 0.018, segments: 6, tile: 3 });
  }
}

function carex(rand) {
  const crowns = [[-0.24, 0.14], [0.19, 0.11], [0.17, -0.28]];
  crowns.forEach(([x, z], i) => {
    for (let j = 0; j < 15; j++) {
      const a = j * 2.39996 + i * 1.1 + rand() * 0.5, reach = 0.24 + rand() * 0.27;
      const height = j % 4 === 0 ? 0.85 + rand() * 0.14 : 0.48 + rand() * 0.4;
      ribbon(j % 3 ? 0 : 1, [[x, 0, z], [x + Math.sin(a) * reach * 0.2, height * 0.85, z + Math.cos(a) * reach * 0.2],
        [x + Math.sin(a) * reach, height, z + Math.cos(a) * reach]], 0.021 + rand() * 0.014);
    }
    for (let j = 0; j < 2; j++) {
      const a = i * 1.6 + j * 1.4, top = [x + Math.sin(a) * 0.13, 0.64 + rand() * 0.22, z + Math.cos(a) * 0.13];
      tube(2, [[x, 0, z], mix([x, 0, z], top, 0.6), top], 0.006);
      bead(3, top, 0.013, 0.07, 0.013, 5);
      bead(4, add(top, [0.008, -0.095, -0.003]), 0.016, 0.045, 0.016, 5);
    }
  });
}

let atlas;
async function veinAtlas() {
  // Four opaque grayscale tiles. Species colours come from palette-derived material
  // tints; all thirteen GLBs embed these same small leaf/petal/moss texture bytes.
  atlas ??= texture(128, (u, v) => {
    const tile = Math.floor(u * 2) + Math.floor(v * 2) * 2, x = (u * 2 % 1) - 0.5, y = (v * 2 % 1) - 0.5;
    const grain = Math.sin(u * 967 + Math.sin(v * 233) * 3) * Math.sin(v * 877) * 2;
    let value = 246 + grain;
    if (tile === 0) {
      if (Math.abs(x) < 0.018) value -= 25;
      const vein = Math.abs(((y + Math.abs(x) * 0.85 + 1) * 8) % 1 - 0.5);
      if (vein < 0.055 && Math.abs(x) < 0.4) value -= 13;
      value -= Math.abs(x) * 14;
    } else if (tile === 1) {
      const radius = Math.hypot(x, y), angle = Math.atan2(y, x);
      if (Math.abs(Math.sin(angle * 5)) * radius < 0.011) value -= 26;
      if (Math.abs(((radius + Math.sin(angle * 5) * 0.018) * 13) % 1 - 0.5) < 0.06) value -= 10;
      value -= radius * 9;
    } else if (tile === 2) {
      value += 5;
      value -= Math.pow(Math.max(0, 1 - Math.abs(x) * 2.1), 4) * 8;
      if (Math.abs(Math.sin((x + 0.08 * Math.sin(y * 5)) * 48)) < 0.11) value -= 5;
      if (Math.sin(u * 613) * Math.sin(v * 829) > 0.91) value -= 8;
    } else {
      const scale = Math.abs(((y + Math.abs(x) * 0.7 + 2) * 18) % 1 - 0.5);
      value -= scale < 0.09 ? 33 : 4;
      if (Math.abs(x) < 0.028) value -= 22;
    }
    return [value, value, value];
  }, { png: true });
  return atlas;
}

function fitCatalog(row, firstPart) {
  const parts = allParts().slice(firstPart), box = bounds(parts.flatMap(p => p.positions));
  const target = [Number(row.w), Number(row.h), Number(row.d)], scale = target.map((v, k) => v / (box.max[k] - box.min[k]));
  const offset = [(box.max[0] + box.min[0]) / 2, box.min[1], (box.max[2] + box.min[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - offset[k]) * scale[k];
      const normal = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = normal[k];
    }
    part.box = bounds(part.positions);
  }
}

export default async function make(row) {
  const identity = `${row.short} ${row.name}`;
  const species = ['myosotis', 'hydrocotyle', 'centella', 'iris', 'parnassia', 'sphagnum'].find(s => identity.includes(s)) || 'carex';
  const wide = /002|넓게|비대칭/.test(identity), rand = random(`nat065:${species}:${wide ? 'spread' : 'basic'}`);
  const firstPart = allParts().length;
  const greens = {
    myosotis: tint(PALETTE.sage, [0.42, 0.68, 0.31]),
    hydrocotyle: tint(PALETTE.sage, [0.49, 0.79, 0.28]),
    centella: tint(PALETTE.sage, [0.34, 0.66, 0.32]),
    iris: tint(PALETTE.sage, [0.4, 0.65, 0.27]),
    parnassia: tint(PALETTE.sage, [0.42, 0.7, 0.3]),
    sphagnum: tint(PALETTE.sage, [0.54, 0.75, 0.24]),
    carex: tint(PALETTE.sage, [0.45, 0.65, 0.29]),
  };
  const green = greens[species];
  const flower = species === 'myosotis' ? tint(PALETTE.sky, [0.22, 0.43, 0.98])
    : species === 'iris' ? tint(PALETTE.sky, [0.27, 0.39, 0.98])
    : species === 'parnassia' ? tint(PALETTE.ivory, [1, 1, 1])
    : species === 'centella' ? tint(PALETTE.blush, [0.68, 0.39, 0.52])
    : species === 'carex' ? tint(PALETTE.brass, [0.62, 0.64, 0.39])
    : tint(PALETTE.butter, [0.69, 0.76, 0.4]);
  const materials = [
    { name: `${species} mature veined leaf`, color: green, texture: 0 },
    { name: `${species} fresh leaf`, color: shade(green, 1.17), texture: 0 },
    { name: `${species} living stems`, color: shade(green, 0.8), texture: 0 },
    { name: `${species} petals or seed scales`, color: flower, texture: 0 },
    { name: `${species} pollen or seed accents`, color: tint(PALETTE.butter, [0.94, 0.78, 0.21]), texture: 0 },
    { name: `${species} upright petals or ovary`, color: species === 'iris' ? shade(flower, 1.17) : shade(green, 1.08), texture: 0 },
  ];
  if (species === 'myosotis') forgetMeNot(rand, wide);
  else if (species === 'hydrocotyle' || species === 'centella') groundcover(rand, wide, species === 'centella');
  else if (species === 'iris') iris(rand, wide);
  else if (species === 'parnassia') parnassia(rand, wide);
  else if (species === 'sphagnum') sphagnum(rand, wide);
  else carex(rand);
  fitCatalog(row, firstPart);
  return { materials, textures: [await veinAtlas()], bake: { strength: 0.25, far: Math.max(0.008, Number(row.h) * 0.13) } };
}

import { allParts } from '../../kit.mjs';
import { paintTexture, drawing } from '../../style.mjs';
import { original, bounds } from './_bundle-prp235-source.mjs';

// These are connected anatomical components of each animal's own source GLB.
const ROUND = {
  'animals-farmanimal-003': [0, 17, 18, 19],
  'animals-farmanimal-002': [0, 2, 6, 10, 14, 17, 18, 19, 29, 30, 31],
  'animals-bird-003': [0, 1, 2, 4, 8, 11, 15],
  'animals-aquaticlife-002': [0, 1, 2, 3, 4, 5, 6, 7],
};

const plus = (a, b) => a.map((x, k) => x + b[k]);
const sub = (a, b) => a.map((x, k) => x - b[k]);
const mul = (a, k) => a.map(x => x * k);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const keyOf = (a, b) => a < b ? `${a}:${b}` : `${b}:${a}`;

// Round the original organic surface, then refit every anatomical component to
// its measured source bounds. Pose, extremities and colour assignments survive.
function round(component) {
  const P = Array.from({ length: component.positions.length / 3 }, (_, i) => component.positions.slice(i * 3, i * 3 + 3));
  const neighbours = P.map(() => new Set()), edges = new Map(), triangles = [];
  for (let i = 0; i < component.indices.length; i += 3) {
    const tri = component.indices.slice(i, i + 3);
    if (new Set(tri).size < 3) continue;
    triangles.push({ ids: tri, color: component.faceColors[i / 3] });
    for (let k = 0; k < 3; k++) {
      const a = tri[k], b = tri[(k + 1) % 3], opposite = tri[(k + 2) % 3], key = keyOf(a, b);
      neighbours[a].add(b); neighbours[b].add(a);
      if (!edges.has(key)) edges.set(key, { a, b, opposite: [] });
      edges.get(key).opposite.push(opposite);
    }
  }
  const boundary = P.map(() => []);
  for (const e of edges.values()) if (e.opposite.length === 1) {
    boundary[e.a].push(e.b); boundary[e.b].push(e.a);
  }
  const Q = P.map((p, i) => {
    if (boundary[i].length === 2) return plus(mul(p, 0.75), mul(plus(P[boundary[i][0]], P[boundary[i][1]]), 0.125));
    const n = neighbours[i].size;
    if (!n) return [...p];
    const beta = n === 3 ? 3 / 16 : 3 / (8 * n);
    return plus(mul(p, 1 - n * beta), mul([...neighbours[i]].reduce((sum, id) => plus(sum, P[id]), [0, 0, 0]), beta));
  });
  for (const e of edges.values()) {
    e.id = Q.length;
    Q.push(e.opposite.length === 2
      ? plus(mul(plus(P[e.a], P[e.b]), 3 / 8), mul(plus(P[e.opposite[0]], P[e.opposite[1]]), 1 / 8))
      : mul(plus(P[e.a], P[e.b]), 0.5));
  }
  const I = [], faceColors = [];
  for (const { ids: [a, b, c], color } of triangles) {
    const ab = edges.get(keyOf(a, b)).id, bc = edges.get(keyOf(b, c)).id, ca = edges.get(keyOf(c, a)).id;
    I.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
    faceColors.push(color, color, color, color);
  }
  const current = bounds(Q.flat());
  return { ...component,
    positions: Q.flatMap(p => p.map((v, k) => component.c[k] + (v - current.c[k]) * component.s[k] / (current.s[k] || 1))),
    indices: I, faceColors,
  };
}

function smoothNormals(component) {
  const P = component.positions, N = new Array(P.length).fill(0);
  for (let i = 0; i < component.indices.length; i += 3) {
    const ids = component.indices.slice(i, i + 3), p = ids.map(id => P.slice(id * 3, id * 3 + 3));
    const n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    for (const id of ids) for (let k = 0; k < 3; k++) N[id * 3 + k] += n[k];
  }
  for (let i = 0; i < N.length; i += 3) {
    const n = unit(N.slice(i, i + 3));
    for (let k = 0; k < 3; k++) N[i + k] = n[k];
  }
  return N;
}

// Split by source face colour after smoothing normals, so patch boundaries have
// the original hue and location without introducing hard geometric edges.
function addComponent(component, material) {
  const normals = smoothNormals(component), groups = new Map();
  for (let i = 0; i < component.indices.length; i += 3) {
    const rgb = component.faceColors[i / 3], mi = material(rgb);
    if (!groups.has(mi)) groups.set(mi, { material: mi, positions: [], normals: [], uvs: [], indices: [], vertices: new Map(), sourceIndex: component.index });
    const part = groups.get(mi);
    for (const id of component.indices.slice(i, i + 3)) {
      if (!part.vertices.has(id)) {
        part.vertices.set(id, part.positions.length / 3);
        const p = component.positions.slice(id * 3, id * 3 + 3);
        part.positions.push(...p); part.normals.push(...normals.slice(id * 3, id * 3 + 3));
        part.uvs.push(p[0] * 5 + p[2] * 2, p[1] * 5 + p[2] * 2);
      }
      part.indices.push(part.vertices.get(id));
    }
  }
  for (const part of groups.values()) {
    delete part.vertices;
    const b = bounds(part.positions); part.box = { min: b.min, max: b.max };
    allParts().push(part);
  }
}

function tube(material, path, radius, sides = 5) {
  if (path.length < 2) return;
  const positions = [], normals = [], uvs = [], indices = [];
  path.forEach((p, i) => {
    const tangent = unit(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(0, i - 1)]));
    const a = unit(cross(tangent, Math.abs(tangent[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), b = cross(tangent, a);
    for (let j = 0; j <= sides; j++) {
      const theta = j * Math.PI * 2 / sides, n = plus(mul(a, Math.cos(theta)), mul(b, Math.sin(theta)));
      positions.push(...plus(p, mul(n, radius))); normals.push(...n); uvs.push(j / sides, i / (path.length - 1));
      if (i && j < sides) {
        const x = (i - 1) * (sides + 1) + j, y = i * (sides + 1) + j;
        indices.push(x, x + 1, y, x + 1, y + 1, y);
      }
    }
  });
  const B = bounds(positions);
  // Hairline relief must not cast shadows as if its whole enclosing box were a
  // solid object. The kit excludes decal-marked detail from the occluder list.
  allParts().push({ material, positions, normals, uvs, indices, box: { min: B.min, max: B.max }, detail: true, decal: true });
}

// Project fine relief onto the actual refined surface, so it cannot float above
// an ellipsoid guessed from a bounding box. Coordinates are fractions of bounds.
function surface(component, axis, sign, u, v, lift = 0.0005) {
  const inPlane = [0, 1, 2].filter(k => k !== axis), o = [...component.c], d = [0, 0, 0];
  o[inPlane[0]] += u * component.s[inPlane[0]] / 2;
  o[inPlane[1]] += v * component.s[inPlane[1]] / 2;
  o[axis] = (sign > 0 ? component.max[axis] : component.min[axis]) + sign * component.s[axis];
  d[axis] = -sign;
  let distance = Infinity, normal;
  for (let i = 0; i < component.indices.length; i += 3) {
    const [a, b, c] = component.indices.slice(i, i + 3).map(id => component.positions.slice(id * 3, id * 3 + 3));
    const ab = sub(b, a), ac = sub(c, a), h = cross(d, ac), det = ab.reduce((sum, x, k) => sum + x * h[k], 0);
    if (Math.abs(det) < 1e-10) continue;
    const inv = 1 / det, q = sub(o, a), p = q.reduce((sum, x, k) => sum + x * h[k], 0) * inv;
    if (p < -1e-6 || p > 1.000001) continue;
    const t = cross(q, ab), r = d.reduce((sum, x, k) => sum + x * t[k], 0) * inv;
    if (r < -1e-6 || p + r > 1.000001) continue;
    const hit = ac.reduce((sum, x, k) => sum + x * t[k], 0) * inv;
    if (hit >= 0 && hit < distance) { distance = hit; normal = unit(cross(ab, ac)); }
  }
  return Number.isFinite(distance) ? plus(plus(o, mul(d, distance)), mul(normal, lift)) : null;
}

function relief(component, material, axis, sign, coords, radius = 0.0015) {
  const path = coords.map(([u, v]) => surface(component, axis, sign, u, v, radius * 0.18)).filter(Boolean);
  tube(material, path, radius);
}

function details(row, components, material) {
  const C = i => components[i], rgb = i => C(i).faceColors[0], own = i => material(rgb(i));
  if (row.short === 'animals-farmanimal-003') {
    // Small muzzle lip, ear folds, hoof clefts, and strands within the dark tuft.
    relief(C(19), own(19), 2, 1, [[-0.55, -0.35], [-0.3, -0.43], [0, -0.46], [0.3, -0.43], [0.55, -0.35]], 0.0024);
    for (const id of [24, 25]) relief(C(id), own(id), 2, 1, [[-0.2, -0.45], [0, 0], [0.15, 0.4]], 0.002);
    for (const id of [3, 7, 11, 15]) relief(C(id), own(id), 2, 1, [[0, -0.45], [0, 0], [0, 0.4]], 0.002);
    for (const x of [-0.25, 0, 0.25]) relief(C(27), own(27), 2, 1, [[x, -0.7], [x + 0.1, -0.2], [x, 0.5]], 0.0015);
  } else if (row.short === 'animals-farmanimal-002') {
    relief(C(19), own(19), 2, 1, [[-0.5, -0.4], [0, -0.46], [0.5, -0.4]], 0.0015);
    // Three beard locks follow its original tapered chin, never a hanging box.
    for (const x of [-0.35, 0, 0.35]) relief(C(31), own(31), 2, 1, [[x, 0.6], [x * 0.65, 0], [x * 0.3, -0.6]], 0.0012);
    for (const id of [3, 7, 11, 15]) relief(C(id), own(id), 2, 1, [[0, -0.4], [0, 0], [0, 0.4]], 0.0012);
  } else if (row.short === 'animals-bird-003') {
    // Wing contours and barbs use blue-grey on blue-grey, keeping the original
    // ivory primary-feather accents in their own separate source components.
    for (const [id, s] of [[4, -1], [11, 1]]) {
      relief(C(id), own(id), 0, s, [[0.45, 0.5], [0.2, 0.2], [-0.05, -0.2], [-0.3, -0.55]], 0.0016);
      for (const z of [-0.35, 0, 0.35]) relief(C(id), own(id), 0, s, [[0.15, z + 0.2], [-0.1, z], [-0.4, z - 0.15]], 0.001);
    }
    // Fine bill seam and nostril dimples retain the bill's original gold.
    for (const s of [-1, 1]) relief(C(3), own(3), 0, s, [[0, -0.6], [0, -0.1], [0, 0.5]], 0.0008);
  } else if (row.short === 'animals-aquaticlife-002') {
    // Recess-scale scute divisions lie on the low smooth dome, not on plates or
    // blocks stacked above it. The same original shell green forms each seam.
    const shell = C(0), seam = own(0);
    for (const z of [-0.48, 0, 0.48]) {
      relief(shell, seam, 1, 1, [[0, z - 0.23], [0.3, z - 0.1], [0.3, z + 0.1], [0, z + 0.23], [-0.3, z + 0.1], [-0.3, z - 0.1], [0, z - 0.23]], 0.0012);
      for (const s of [-1, 1]) relief(shell, seam, 1, 1, [[s * 0.3, z], [s * 0.55, z + 0.07], [s * 0.78, z + 0.12]], 0.0012);
    }
    relief(C(2), own(2), 2, 1, [[-0.5, -0.28], [0, -0.35], [0.5, -0.28]], 0.0014);
    for (const [id, s] of [[3, -1], [4, -1], [5, 1], [6, 1]]) {
      relief(C(id), own(id), 1, 1, [[-s * 0.6, -0.25], [0, 0], [s * 0.55, 0.1]], 0.0015);
    }
  }
}

async function anatomicalTexture() {
  // One atlas for fine hair, horn growth rings, feather barbs and small scales.
  // All bands multiply the model's own extracted RGB without changing its hue.
  let marks = '';
  for (let i = 0; i < 16; i++) {
    marks += `<path d="M${i * 8 + 2} 3l2 13m-1 6l1 7"/>`;
    marks += `<path d="M0 ${34 + i * 1.8}h128"/>`;
  }
  for (let i = 0; i < 8; i++) marks += `<path d="M${i * 16} 64l16 15-16 15m16-30l16 15-16 15"/>`;
  for (let y = 98; y < 128; y += 10) for (let x = -6; x < 128; x += 12) marks += `<path d="M${x} ${y}l6-3 6 3v5l-6 3-6-3z"/>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="white"/><g fill="none" stroke="#eeeeee" stroke-width="0.65">${marks}</g></svg>`, 128, 128);
}

async function shellTexture() {
  // A subtle seam pattern is drawn directly on the shell, preserving a smooth
  // low dome and the olive colour of the original shell material.
  let seams = '';
  const path = points => `<path d="${points.map(([x, z], i) => `${i ? 'L' : 'M'}${128 + x * 128} ${128 + z * 128}`).join(' ')}"/>`;
  for (const z of [-0.48, 0, 0.48]) {
    seams += path([[0, z - 0.23], [0.3, z - 0.1], [0.3, z + 0.1], [0, z + 0.23], [-0.3, z + 0.1], [-0.3, z - 0.1], [0, z - 0.23]]);
    for (const s of [-1, 1]) seams += path([[s * 0.3, z], [s * 0.55, z + 0.07], [s * 0.82, z + 0.12]]);
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="white"/><g fill="none" stroke="#d8d8d8" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">${seams}<ellipse cx="128" cy="128" rx="112" ry="113"/></g></svg>`, 256, 256);
}

function fitToCatalog(row, source) {
  const B = bounds(allParts().flatMap(p => p.positions)), target = [row.w, row.h, row.d], scale = target.map((v, k) => v / B.s[k]);
  for (const part of allParts()) {
    for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      part.positions[i + k] = (part.positions[i + k] - B.c[k]) * scale[k] + (k === 1 ? row.h / 2 : 0);
      if (k === 1 && Math.abs(part.positions[i + k]) < 1e-12) part.positions[i + k] = 0;
    }
    for (let i = 0; i < part.normals.length; i += 3) {
      const normal = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = normal[k];
    }
    const box = bounds(part.positions); part.box = { min: box.min, max: box.max };
  }
  // Require every anatomical component to keep its original centre and size.
  // Detail added on top is deliberately excluded from this anatomy comparison.
  for (const component of source.components) {
    const actual = bounds(allParts().filter(p => p.sourceIndex === component.index).flatMap(p => p.positions));
    for (let k = 0; k < 3; k++) {
      if (Math.abs(actual.s[k] - component.s[k]) > Math.max(0.0001, component.s[k] * 0.03)
        || Math.abs(actual.c[k] - component.c[k]) > Math.max(0.0001, component.s[k] * 0.03)) {
        throw new Error(`${row.short}: source part ${component.index} changed its anatomical bounds`);
      }
    }
  }
}

export default async function organic(row) {
  const source = original(row.short), materials = [], known = new Map();
  const material = (rgb, type = '') => {
    const key = rgb.map(v => Math.round(v * 255)).join(',') + type;
    if (!known.has(key)) {
      known.set(key, materials.length);
      materials.push({ name: `${row.short} original RGB ${key}`, color: [...rgb, 1], texture: type === ' shell' ? 2 : type ? 1 : 0 });
    }
    return known.get(key);
  };
  const components = source.components.map(component => ROUND[row.short].includes(component.index) ? round(component) : component);
  for (const component of components) {
    const horn = (row.short === 'animals-farmanimal-002' && [29, 30].includes(component.index))
      || (row.short === 'animals-farmanimal-003' && [28, 29].includes(component.index));
    const feather = row.short === 'animals-bird-003' && [4, 11].includes(component.index);
    const scale = row.short === 'animals-aquaticlife-002' && [2, 3, 4, 5, 6].includes(component.index);
    const shell = row.short === 'animals-aquaticlife-002' && component.index === 0;
    addComponent(component, rgb => material(rgb, shell ? ' shell' : horn ? ' horn' : feather ? ' feather' : scale ? ' scale' : ''));
    if (shell) for (const p of allParts().filter(p => p.sourceIndex === component.index)) for (let i = 0; i < p.uvs.length; i += 2) {
      const pos = p.positions.slice(i / 2 * 3, i / 2 * 3 + 3);
      p.uvs[i] = (pos[0] - component.min[0]) / component.s[0];
      p.uvs[i + 1] = (pos[2] - component.min[2]) / component.s[2];
    }
    if (horn || feather || scale) {
      const band = horn ? 1 : feather ? 2 : 3;
      for (const p of allParts().filter(p => p.sourceIndex === component.index)) for (let i = 0; i < p.uvs.length; i += 2) {
        const pos = p.positions.slice(i / 2 * 3, i / 2 * 3 + 3);
        const u = (pos[2] - component.min[2]) / component.s[2], v = (pos[1] - component.min[1]) / component.s[1];
        p.uvs[i] = u * 0.98 + 0.01; p.uvs[i + 1] = (band + v * 0.9 + 0.05) / 4;
      }
    }
  }
  details(row, components, material);
  fitToCatalog(row, source);
  const textures = [await paintTexture([255, 255, 255], { seed: 235, size: 128, chips: 1 }), await anatomicalTexture()];
  if (row.short === 'animals-aquaticlife-002') textures.push(await shellTexture());
  return {
    materials,
    textures,
    bake: { strength: 0.1, far: Math.min(0.16, row.h * 0.08) },
  };
}

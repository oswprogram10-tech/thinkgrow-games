import { allParts } from '../../kit.mjs';
import { paintTexture } from '../../style.mjs';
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

export default async function organic(row) {
  const source = original(row.short), materials = [], known = new Map();
  const material = rgb => {
    const key = rgb.map(v => Math.round(v * 255)).join(',');
    if (!known.has(key)) {
      known.set(key, materials.length);
      materials.push({ name: `${row.short} original RGB ${key}`, color: [...rgb, 1], texture: 0 });
    }
    return known.get(key);
  };
  for (const component of source.components) {
    addComponent(ROUND[row.short].includes(component.index) ? round(component) : component, material);
  }
  return {
    materials,
    // Identical neutral micrograin, reused across the four animals without tint.
    textures: [await paintTexture([255, 255, 255], { seed: 235, size: 128, chips: 1 })],
    bake: { strength: 0.16, far: Math.min(0.16, row.h * 0.08) },
  };
}

// Source geometry is retained, including every terrace, wave, fin and crown.
// Welding only removes duplicate triangle vertices. Smooth tube normals and
// the invisible sharp normals of 4 cm floor plates do not need separate points.
import { readFileSync } from 'node:fs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

export function readGlb(file) {
  const bytes = readFileSync(file), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length).toString('utf8'));
  const binary = bytes.subarray(28 + length);
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const stride = view.byteStride || width * size, offset = (view.byteOffset || 0) + (a.byteOffset || 0);
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const value = binary[read](offset + i * stride + k * size);
      return a.normalized && a.componentType !== 5126 ? value / (2 ** (8 * size) - 1) : value;
    }));
  }
  return { bytes, json, accessor };
}

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

const keyOf = v => v.map(x => x.toFixed(6)).join('/');
const dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0);
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };

export function originalParts(short) {
  const { json, accessor } = readGlb(`${ORIGINALS}/${short}.glb`);
  if (json.nodes.length !== 1 || json.nodes[0].rotation || json.nodes[0].scale || json.nodes[0].translation?.some(v => v !== 0)) {
    throw Error('Unexpected source transform');
  }
  const parts = [];
  for (const primitive of json.meshes[0].primitives) {
    const P = accessor(primitive.attributes.POSITION), N = accessor(primitive.attributes.NORMAL);
    const C = primitive.attributes.COLOR_0 === undefined ? P.map(() => [1, 1, 1, 1]) : accessor(primitive.attributes.COLOR_0);
    const I = primitive.indices === undefined ? P.map((_, i) => i) : accessor(primitive.indices).flat();
    const parents = Array.from({ length: I.length / 3 }, (_, i) => i), seen = new Map();
    const root = t => { while (parents[t] !== t) { parents[t] = parents[parents[t]]; t = parents[t]; } return t; };
    for (let t = 0; t < parents.length; t++) for (let k = 0; k < 3; k++) {
      const v = I[3 * t + k], key = keyOf([...P[v], ...C[v]]);
      if (seen.has(key)) parents[root(t)] = root(seen.get(key));
      else seen.set(key, t);
    }
    const groups = new Map();
    for (let t = 0; t < parents.length; t++) {
      const r = root(t);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(t);
    }
    for (const triangles of groups.values()) {
      const sourceBounds = bounds(triangles.flatMap(t => I.slice(3 * t, 3 * t + 3).flatMap(v => P[v])));
      const thinPlate = short.includes('sky-18') && sourceBounds.max[1] - sourceBounds.min[1] < .05;
      const smoothStructure = /sky-(19|20)/.test(short) && primitive.material === 1
        && triangles.length > 100 && C[I[3 * triangles[0]]][0] < .7;
      const positions = [], normals = [], uvs = [], indices = [], vertices = new Map(), sums = [];
      for (const t of triangles) {
        const ids = I.slice(3 * t, 3 * t + 3), [a, b, c] = ids.map(v => P[v]);
        const ab = b.map((v, k) => v - a[k]), ac = c.map((v, k) => v - a[k]);
        const area = Math.hypot(ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]);
        for (const v of ids) {
          const key = keyOf(P[v]), clusters = vertices.get(key) || [];
          let cluster = clusters.find(q => thinPlate || smoothStructure || dot(q.normal, N[v]) > .45);
          if (!cluster) {
            cluster = { index: positions.length / 3, normal: N[v] };
            clusters.push(cluster); vertices.set(key, clusters);
            positions.push(...P[v]); normals.push(...N[v]); uvs.push(0, 0); sums.push([0, 0, 0]);
          }
          const index = cluster.index;
          for (let k = 0; k < 3; k++) sums[index][k] += N[v][k] * area;
          indices.push(index);
        }
      }
      sums.forEach((s, i) => { const n = norm(s); for (let k = 0; k < 3; k++) normals[3 * i + k] = n[k]; });
      const material = json.materials[primitive.material], pbr = material.pbrMetallicRoughness;
      const factor = pbr.baseColorFactor || [1, 1, 1, 1], sourceColor = C[I[3 * triangles[0]]];
      const color = [0, 1, 2].map(k => sourceColor[k] * factor[k] * (1 - (pbr.metallicFactor > .3 ? pbr.metallicFactor : 0)));
      color.push((factor[3] ?? 1) * (sourceColor[3] ?? 1));
      parts.push({ positions, normals, uvs, indices, color, sourceMaterial: primitive.material,
        alpha: material.alphaMode === 'BLEND' ? 'blend' : undefined, box: bounds(positions) });
    }
  }
  return parts;
}

if (process.argv[1]?.endsWith('_bundle-bld064-source.mjs')) {
  for (const n of [17, 18, 19, 20]) {
    const parts = originalParts(`landmark-sky-${n}-v1`);
    console.log(JSON.stringify({ n, parts: parts.length, points: parts.reduce((s, p) => s + p.positions.length / 3, 0),
      entry: parts.filter(p => p.box.max[1] < 2.8 && p.box.min[2] > 1).map(p => ({
        color: p.color.map(v => +v.toFixed(3)), min: p.box.min.map(v => +v.toFixed(5)), max: p.box.max.map(v => +v.toFixed(5)),
      })),
    }));
  }
}

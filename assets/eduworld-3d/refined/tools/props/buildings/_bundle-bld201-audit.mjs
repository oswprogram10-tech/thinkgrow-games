import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld201';
const ORIGINAL = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const REFINED = fileURLToPath(new URL('../../../', import.meta.url));

export const rows = () => readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

export function readGlb(path) {
  const data = readFileSync(path);
  const length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length).toString('utf8'));
  return { json, data };
}

export function accessor(json, data, index) {
  const a = json.accessors[index], view = json.bufferViews[a.bufferView];
  const dimensions = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const types = { 5121: ['readUInt8', 1, 255], 5123: ['readUInt16LE', 2, 65535], 5125: ['readUInt32LE', 4, 4294967295], 5126: ['readFloatLE', 4, 1] };
  const [read, bytes, normalization] = types[a.componentType];
  const start = 28 + data.readUInt32LE(12) + (view.byteOffset || 0) + (a.byteOffset || 0);
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: dimensions }, (_, k) => data[read](start + i * (view.byteStride || dimensions * bytes) + k * bytes) / (a.normalized ? normalization : 1)));
}

function components(json, data) {
  for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
    const P = accessor(json, data, primitive.attributes.POSITION), C = accessor(json, data, primitive.attributes.COLOR_0);
    const I = accessor(json, data, primitive.indices).flat(), triangles = [];
    for (let i = 0; i < I.length; i += 3) triangles.push(I.slice(i, i + 3));
    const vertices = new Map(), neighbors = triangles.map(() => new Set());
    triangles.forEach((tri, i) => {
      for (const v of tri) {
        const key = P[v].map(n => n.toFixed(4)).join(',') + ':' + C[v].map(n => n.toFixed(4)).join(',');
        for (const j of vertices.get(key) || []) { neighbors[i].add(j); neighbors[j].add(i); }
        if (!vertices.has(key)) vertices.set(key, []);
        vertices.get(key).push(i);
      }
    });
    const visited = new Set();
    for (let i = 0; i < triangles.length; i++) {
      if (visited.has(i)) continue;
      const stack = [i], found = [];
      visited.add(i);
      while (stack.length) {
        const t = stack.pop(); found.push(...triangles[t]);
        for (const j of neighbors[t]) if (!visited.has(j)) { visited.add(j); stack.push(j); }
      }
      const min = [0, 1, 2].map(k => Math.min(...found.map(v => P[v][k]))), max = [0, 1, 2].map(k => Math.max(...found.map(v => P[v][k])));
      console.log(JSON.stringify({ material: primitive.material, color: f(C[found[0]]), min: f(min), max: f(max), triangles: found.length / 3 }));
    }
  }
}

const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  const m = Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) m[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return m;
}
function matrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1 - 2 * y * y - 2 * z * z) * s[0], (2 * x * y + 2 * z * w) * s[0], (2 * x * z - 2 * y * w) * s[0], 0,
    (2 * x * y - 2 * z * w) * s[1], (1 - 2 * x * x - 2 * z * z) * s[1], (2 * y * z + 2 * x * w) * s[1], 0,
    (2 * x * z + 2 * y * w) * s[2], (2 * y * z - 2 * x * w) * s[2], (1 - 2 * x * x - 2 * y * y) * s[2], 0, ...t, 1];
}
const point = (m, p) => [0, 1, 2].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
const f = a => a.map(v => +v.toFixed(5));

function geometry(json) {
  const parts = [];
  const visit = (index, parent) => {
    const node = json.nodes[index], world = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const p of json.meshes[node.mesh].primitives) {
      const a = json.accessors[p.attributes.POSITION], corners = [];
      for (const x of [a.min[0], a.max[0]]) for (const y of [a.min[1], a.max[1]]) for (const z of [a.min[2], a.max[2]]) corners.push(point(world, [x, y, z]));
      const min = [0, 1, 2].map(k => Math.min(...corners.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...corners.map(p => p[k])));
      parts.push({ name: node.name || json.meshes[node.mesh].name || index, material: p.material, points: a.count, min, max });
    }
    (node.children || []).forEach(c => visit(c, world));
  };
  (json.scenes[json.scene || 0].nodes || []).forEach(n => visit(n, identity()));
  return parts;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const original = process.argv.includes('--original');
  const verify = process.argv.includes('--verify');
  let sharedTextures;
  for (const row of rows()) {
    const path = original ? join(ORIGINAL, row.short + '.glb') : join(REFINED, basename(row.path));
    const { json, data } = readGlb(path), parts = geometry(json);
    const points = (json.meshes || []).reduce((n, mesh) => n + mesh.primitives.reduce((s, p) => s + json.accessors[p.attributes.POSITION].count, 0), 0);
    const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.min[k]))), max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.max[k])));
    console.log(JSON.stringify({ short: row.short, KB: +(data.length / 1024).toFixed(2), bytes: data.length, points, textures: json.textures?.length || 0, min: f(min), max: f(max), size: f([max[0] - min[0], max[2] - min[2], max[1] - min[1]]), entrance: row.entrance }));
    if (original) {
      console.log('MATERIALS', JSON.stringify(json.materials));
      for (const p of parts) console.log(JSON.stringify({ ...p, min: f(p.min), max: f(p.max) }));
      if (process.argv.includes('--components')) components(json, data);
    } else {
      if (points > 10000 || data.length > 450 * 1024 || (json.textures?.length || 0) > 6) throw Error(`Budget exceeded: ${row.short}`);
      const measured = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
      if (measured.some((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) > 0.00002) || Math.abs(min[1]) > 0.00001 || Math.abs(min[0] + max[0]) > 0.00001 || Math.abs(min[2] + max[2]) > 0.00001) throw Error(`Exact bounds failed: ${row.short}`);
      if (verify) {
        const sharp = (await import('sharp')).default;
        const textureHashes = [], textureSizes = [];
        for (const [i, image] of (json.images || []).entries()) {
          const view = json.bufferViews[image.bufferView], start = 28 + data.readUInt32LE(12) + (view.byteOffset || 0);
          const bytes = data.subarray(start, start + view.byteLength), meta = await sharp(bytes).metadata();
          if (meta.width > (i === 0 ? 512 : 256) || meta.height > 256) throw Error(`Texture dimensions exceeded: ${row.short}/${i}`);
          textureHashes.push(createHash('sha256').update(bytes).digest('hex'));
          textureSizes.push(`${meta.width}x${meta.height}`);
        }
        sharedTextures ??= textureHashes;
        if (JSON.stringify(sharedTextures) !== JSON.stringify(textureHashes)) throw Error(`Bundle textures are not shared: ${row.short}`);
        const { reset, allParts } = await import('../../kit.mjs');
        const make = (await import('./_bundle-bld201.mjs')).default;
        reset();
        const { materials, bake } = await make(row);
        const doorMaterial = materials.findIndex(m => m.name === 'Dark saturated painted doors');
        const door = allParts().find(p => p.material === doorMaterial && Math.abs(p.box.max[2] - row.entrance.z) < 1e-7 && Math.abs((p.box.min[0] + p.box.max[0]) / 2 - row.entrance.x) < 1e-7);
        if (!door || row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error(`Catalog entrance failed: ${row.short}`);
        if (bake?.strength !== 0.15) throw Error(`Brightness correction missing: ${row.short}`);
        console.log(JSON.stringify({ verified: row.short, door: { x: row.entrance.x, z: door.box.max[2], nx: 0, nz: 1 }, textures: textureSizes, shade: bake.strength }));
      }
    }
  }
  if (verify) console.log('PASS: exact centered bounds, floor y=0, catalog doors, 10000-point / 450-KB budgets, six identical shared textures, and shade strength 0.15.');
}

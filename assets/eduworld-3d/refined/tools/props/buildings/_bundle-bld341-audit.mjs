import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const ROOT = new URL('../../../', import.meta.url);
const rows = readFileSync(`${RUN}/oc/runs/bld341/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

function load(file) {
  const buffer = readFileSync(file), length = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + length).toString('utf8'));
  return { json, bin: buffer.subarray(28 + length), bytes: buffer.length };
}

const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const row = i % 4, col = Math.floor(i / 4);
    return [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + row] * b[col * 4 + k], 0);
  });
}
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1], s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, ...t, 1];
}
function values(json, bin, ai) {
  const a = json.accessors[ai], view = json.bufferViews[a.bufferView];
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const bytes = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const read = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: components }, (_, j) =>
    bin[read]((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || bytes * components) + j * bytes)));
}
function worldMeshes(json, bin) {
  const result = [];
  const visit = (ni, parent) => {
    const node = json.nodes[ni], m = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const p of json.meshes[node.mesh].primitives) {
      const points = values(json, bin, p.attributes.POSITION).map(v => [0, 1, 2].map(k =>
        m[k] * v[0] + m[4 + k] * v[1] + m[8 + k] * v[2] + m[12 + k]));
      const min = [0, 1, 2].map(k => Math.min(...points.map(p => p[k])));
      const max = [0, 1, 2].map(k => Math.max(...points.map(p => p[k])));
      result.push({ name: node.name || json.meshes[node.mesh].name || String(ni), material: p.material,
        points: points.length, min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) });
    }
    for (const child of node.children || []) visit(child, m);
  };
  for (const ni of json.scenes[json.scene || 0].nodes) visit(ni, identity());
  return result;
}

const original = process.argv.includes('--original');
let sharedTextureHashes;
for (const row of rows) {
  const file = original ? `${RUN}/refine/orig-bld/${row.short}.glb` : new URL(basename(row.path), ROOT);
  const { json, bin, bytes } = load(file), meshes = worldMeshes(json, bin);
  const min = [0, 1, 2].map(k => Math.min(...meshes.map(m => m.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...meshes.map(m => m.max[k])));
  const f = v => +v.toFixed(5), pts = json.meshes.reduce((s, m) => s + m.primitives.reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0), 0);
  console.log(JSON.stringify({ short: row.short, KB: +(bytes / 1024).toFixed(2), points: pts,
    textures: json.textures?.length || 0, min: min.map(f), max: max.map(f), size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]].map(f), entrance: row.entrance }));
  if (original) {
    console.log('MATERIALS', JSON.stringify(json.materials.map((m, i) => ({ i, name: m.name, ...m.pbrMetallicRoughness, alphaMode: m.alphaMode }))));
    for (const m of meshes) console.log(JSON.stringify({ ...m, min: m.min.map(f), max: m.max.map(f), center: m.center.map(f), size: m.size.map(f) }));
    if (process.argv.includes('--roof-normals') && row.short.includes('-04-')) for (const mesh of json.meshes) for (const p of mesh.primitives) {
      const positions = values(json, bin, p.attributes.POSITION), normals = values(json, bin, p.attributes.NORMAL), colors = values(json, bin, p.attributes.COLOR_0);
      const seen = new Set();
      for (let i = 0; i < positions.length; i++) if (positions[i][1] > 3.55 && colors[i][0] < .2) {
        const key = normals[i].map(v => +v.toFixed(4)).join(',');
        if (!seen.has(key)) { seen.add(key); console.log('ROOF NORMAL', key, 'at', positions[i].map(f)); }
      }
    }
    if (process.argv.includes('--parts') && row.short.includes('-04-')) {
      console.log('NODES', JSON.stringify(json.nodes));
      for (const mesh of json.meshes) for (const p of mesh.primitives) {
        const positions = values(json, bin, p.attributes.POSITION), colors = values(json, bin, p.attributes.COLOR_0);
        const indices = p.indices === undefined ? positions.map((_, i) => i) : values(json, bin, p.indices).flat();
        const groups = new Map();
        for (let i = 0; i < indices.length; i += 3) {
          const ids = indices.slice(i, i + 3), color = colors[ids[0]].map(v => +v.toFixed(5)).join(',');
          if (!groups.has(color)) groups.set(color, []);
          groups.get(color).push(ids);
        }
        for (const [color, triangles] of groups) {
          const sets = [], points = new Map();
          const root = i => sets[i] === i ? i : sets[i] = root(sets[i]);
          for (const tri of triangles) {
            const ids = tri.map(i => {
              const key = positions[i].map(v => v.toFixed(4)).join(',');
              if (!points.has(key)) { const n = sets.length; sets.push(n); points.set(key, n); }
              return points.get(key);
            });
            for (const i of ids.slice(1)) sets[root(i)] = root(ids[0]);
          }
          const components = new Map();
          for (const [key, i] of points) {
            const r = root(i);
            if (!components.has(r)) components.set(r, []);
            components.get(r).push(key.split(',').map(Number));
          }
          for (const pts of components.values()) {
            const min = [0, 1, 2].map(k => Math.min(...pts.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...pts.map(p => p[k])));
            console.log('PART', JSON.stringify({ color, vertices: pts.length, center: min.map((v, k) => f((v + max[k]) / 2)), size: min.map((v, k) => f(max[k] - v)), min, max }));
          }
        }
      }
    }
  } else {
    const hashes = [];
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView];
      const data = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength), metadata = await sharp(data).metadata();
      hashes.push(createHash('sha256').update(data).digest('hex'));
      console.log('TEXTURE', metadata.width, metadata.height);
      if (metadata.width > (hashes.length === 1 ? 512 : 256) || metadata.height > 256) throw Error(`Texture too large: ${row.short}`);
    }
    sharedTextureHashes ??= hashes;
    if (JSON.stringify(hashes) !== JSON.stringify(sharedTextureHashes)) throw Error('Bundle textures differ');
    if (pts > 10000 || bytes > 450 * 1024 || (json.textures?.length || 0) > 6) throw Error(`Budget exceeded: ${row.short}`);
    for (const [axis, expected] of [[0, row.w], [2, row.d], [1, row.h]]) {
      if (Math.abs(max[axis] - min[axis] - expected) > .00001) throw Error(`Size mismatch: ${row.short}`);
    }
    if (Math.abs(min[1]) > .00001 || Math.abs(max[0] + min[0]) > .00001 || Math.abs(max[2] + min[2]) > .00001) throw Error(`Placement mismatch: ${row.short}`);
    let entranceFace = false;
    for (const mesh of json.meshes) for (const p of mesh.primitives) if (json.materials[p.material].name === 'door') {
      const points = values(json, bin, p.attributes.POSITION), normals = values(json, bin, p.attributes.NORMAL);
      entranceFace ||= [-.36, .36].every(dx => [.18, 1.58].every(y => points.some((p, i) =>
        Math.abs(p[0] - row.entrance.x - dx) < .00001 && Math.abs(p[1] - y) < .00001 && Math.abs(p[2] - row.entrance.z) < .00001 && normals[i][2] > .999)));
    }
    if (!entranceFace) throw Error(`Entrance face mismatch: ${row.short}`);
    const manifest = JSON.parse(readFileSync(new URL(`manifest/building-${row.short}.json`, ROOT), 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw Error(`Manifest mismatch: ${row.short}`);
    console.log('PASS exact bounds, centered, y=0, entrance x/z/+z, budgets, shared textures, manifest');
  }
}

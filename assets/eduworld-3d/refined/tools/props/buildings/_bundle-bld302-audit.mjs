import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld302';
const originals = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

function glb(file) {
  const bytes = readFileSync(file);
  const length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length).toString());
  return { bytes, json, bin: bytes.subarray(28 + length) };
}

function attribute(g, index) {
  const a = g.json.accessors[index], v = g.json.bufferViews[a.bufferView];
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const formats = { 5126: [4, 'readFloatLE'], 5125: [4, 'readUInt32LE'], 5123: [2, 'readUInt16LE'], 5121: [1, 'readUInt8'] };
  const [size, method] = formats[a.componentType], stride = v.byteStride || size * components;
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: components }, (_, j) =>
    g.bin[method]((v.byteOffset || 0) + (a.byteOffset || 0) + i * stride + j * size)));
}

function transform(p, node) {
  if (node.matrix) {
    const m = node.matrix;
    return [0, 1, 2].map(k => m[k] * p[0] + m[k + 4] * p[1] + m[k + 8] * p[2] + m[k + 12]);
  }
  const s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0], q = node.rotation || [0, 0, 0, 1];
  const [x, y, z] = p.map((v, i) => v * s[i]), [qx, qy, qz, qw] = q;
  const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
  return [x + qw * tx + qy * tz - qz * ty + t[0], y + qw * ty + qz * tx - qx * tz + t[1], z + qw * tz + qx * ty - qy * tx + t[2]];
}

function parts(g) {
  const j = g.json, result = [];
  function visit(index, ancestors) {
    const n = j.nodes[index], chain = [n, ...ancestors];
    if (n.mesh !== undefined) {
      for (const p of j.meshes[n.mesh].primitives) {
        const positions = attribute(g, p.attributes.POSITION).map(v => chain.reduce((q, node) => transform(q, node), v));
        const min = [0, 1, 2].map(k => Math.min(...positions.map(v => v[k])));
        const max = [0, 1, 2].map(k => Math.max(...positions.map(v => v[k])));
        const mat = j.materials?.[p.material];
        result.push({ name: n.name || j.meshes[n.mesh].name, material: mat?.name, color: mat?.pbrMetallicRoughness?.baseColorFactor,
          metal: mat?.pbrMetallicRoughness?.metallicFactor, alpha: mat?.alphaMode, min, max, points: positions.length });
      }
    }
    for (const child of n.children || []) visit(child, chain);
  }
  for (const index of j.scenes[j.scene || 0].nodes) visit(index, []);
  return result;
}

if (process.argv[2] === 'original' || process.argv[2] === 'components') {
  for (const row of rows) {
    const g = glb(`${originals}/${row.short}.glb`), ps = parts(g);
    console.log(`\n${row.short}: ${row.name}`);
    for (const p of ps) console.log(JSON.stringify({ ...p, min: p.min.map(v => +v.toFixed(4)), max: p.max.map(v => +v.toFixed(4)) }));
    if (process.argv[2] === 'components') for (const mesh of g.json.meshes) for (const p of mesh.primitives) {
      const positions = attribute(g, p.attributes.POSITION), colors = p.attributes.COLOR_0 === undefined ? null : attribute(g, p.attributes.COLOR_0);
      const ids = p.indices === undefined ? positions.map((_, i) => i) : attribute(g, p.indices).flat();
      const parent = positions.map((_, i) => i), weld = new Map();
      const root = i => parent[i] === i ? i : parent[i] = root(parent[i]);
      const union = (a, b) => { parent[root(a)] = root(b); };
      positions.forEach((v, i) => {
        const key = v.map(n => n.toFixed(5)).join(',');
        if (weld.has(key)) union(i, weld.get(key)); else weld.set(key, i);
      });
      for (let i = 0; i < ids.length; i += 3) { union(ids[i], ids[i + 1]); union(ids[i], ids[i + 2]); }
      const groups = new Map();
      positions.forEach((v, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
      for (const group of groups.values()) {
        const min = [0, 1, 2].map(k => +Math.min(...group.map(i => positions[i][k])).toFixed(4));
        const max = [0, 1, 2].map(k => +Math.max(...group.map(i => positions[i][k])).toFixed(4));
        const uniqueColors = colors ? [...new Set(group.map(i => colors[i].map(v => +v.toFixed(4)).join(',')))] : [];
        console.log(JSON.stringify({ material: p.material, points: group.length, min, max, colors: uniqueColors.slice(0, 6) }));
      }
    }
  }
} else {
  const { reset, allParts, sizeCheck } = await import('../../kit.mjs');
  const make = (await import('./_bundle-bld302.mjs')).default;
  const imageSets = [];
  for (const row of rows) {
    const g = glb(`${refined}${basename(row.path)}`), ps = parts(g);
    const points = g.json.meshes.flatMap(m => m.primitives).reduce((n, p) => n + g.json.accessors[p.attributes.POSITION].count, 0);
    const min = [0, 1, 2].map(k => Math.min(...ps.map(p => p.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...ps.map(p => p.max[k])));
    for (const [k, dimension] of [[0, row.w], [1, row.h], [2, row.d]]) {
      assert.ok(Math.abs((max[k] - min[k]) - dimension) < 2e-5, `${row.short}: exact dimension ${k}`);
    }
    assert.ok(Math.abs(min[1]) < 1e-6, 'Floor at zero');
    assert.ok(Math.abs(min[0] + max[0]) < 2e-5 && Math.abs(min[2] + max[2]) < 2e-5, 'Centred footprint');
    assert.ok(points <= 10000 && g.bytes.length <= 450 * 1024, 'Town building geometry/file budget');
    assert.ok((g.json.textures?.length || 0) <= 6, 'Texture budget');
    reset();
    const made = await make(row);
    assert.equal(allParts().reduce((n, p) => n + p.positions.length / 3, 0), points, 'Built output matches current script');
    const door = allParts().find(p => made.materials[p.material].name === 'Entrance door leaf');
    assert.ok(door, 'Physical entrance door');
    assert.ok(Math.abs((door.box.min[0] + door.box.max[0]) / 2 - row.entrance.x) < 1e-7, 'Door x');
    assert.ok(Math.abs(door.box.max[2] - (row.d / 2 - .19)) < 1e-7, 'Door front on the entrance approach');
    assert.ok(Math.abs(row.entrance.z - row.d / 2 - .2) < 1e-7, 'Source interaction point is outside the AABB');
    imageSets.push(made.textures.map(t => t.data.toString('base64')));
    console.log(`${row.short}: ${(g.bytes.length / 1024).toFixed(1)} KB | ${points} points | ${g.json.textures?.length || 0} textures | ${sizeCheck(row).line}`);
  }
  for (const set of imageSets.slice(1)) assert.deepEqual(set, imageSets[0], 'Bundle textures shared exactly');
  console.log('PASS: exact bounds, centring, ground, entrances, budgets, shared textures, and current outputs.');
}

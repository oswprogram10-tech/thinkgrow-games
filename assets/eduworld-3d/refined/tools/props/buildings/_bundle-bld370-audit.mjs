import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const shorts = ['04-a', '04-b', '05-a', '05-b'].map(s => `bld-cct-t15-${s}-v1`);
const round = a => a.map(v => +v.toFixed(4));
function glb(file) {
  const bytes = fs.readFileSync(file), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length).toString());
  const bin = bytes.subarray(28 + length);
  function data(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const width = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const method = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: size }, (_, k) => bin[method]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || size * width) + k * width)));
  }
  const meshes = [];
  function walk(index, apply = p => p) {
    const n = json.nodes[index];
    const local = p => {
      if (n.matrix) return [0, 1, 2].map(k => n.matrix[k] * p[0] + n.matrix[4 + k] * p[1] + n.matrix[8 + k] * p[2] + n.matrix[12 + k]);
      let v = p.map((x, k) => x * (n.scale?.[k] ?? 1));
      if (n.rotation) {
        const [x, y, z, w] = n.rotation, [vx, vy, vz] = v;
        const t = [2 * (y * vz - z * vy), 2 * (z * vx - x * vz), 2 * (x * vy - y * vx)];
        v = [vx + w * t[0] + y * t[2] - z * t[1], vy + w * t[1] + z * t[0] - x * t[2], vz + w * t[2] + x * t[1] - y * t[0]];
      }
      return v.map((x, k) => x + (n.translation?.[k] || 0));
    };
    const world = p => apply(local(p));
    if (n.mesh !== undefined) for (const p of json.meshes[n.mesh].primitives) {
      const points = data(p.attributes.POSITION).map(world);
      const min = [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...points.map(p => p[k])));
      const colors = p.attributes.COLOR_0 !== undefined ? data(p.attributes.COLOR_0) : [];
      meshes.push({ name: n.name || json.meshes[n.mesh].name, material: p.material, min, max, count: points.length, points, colors, indices: p.indices === undefined ? points.map((_, i) => i) : data(p.indices).flat() });
    }
    for (const child of n.children || []) walk(child, world);
  }
  for (const n of json.scenes[json.scene || 0].nodes) walk(n);
  return { bytes, json, meshes };
}

if (process.argv.includes('--pixels')) {
  const { default: sharp } = await import('sharp');
  const { data, info } = await sharp(`${scratch}/oc/runs/bld370/cmp.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const dominant = (row, wall) => {
    const counts = new Map();
    for (let y = row * 380 + 155; y < row * 380 + 315; y++) for (let x = 550; x < 900; x++) {
      const i = (y * info.width + x) * info.channels, c = [...data.subarray(i, i + 3)];
      const match = wall ? c[0] > c[1] + 2 && c[1] > c[2] + 8 && c[0] < 240 : c[0] + 7 < c[1] && c[1] <= c[2] && c[2] < 180;
      if (!match) continue;
      const key = c.map(v => Math.round(v / 4) * 4).join(',');
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 3);
  };
  console.log(JSON.stringify({ width: info.width, height: info.height }));
  for (let i = 0; i < 8; i++) console.log(JSON.stringify({ model: shorts[Math.floor(i / 2)], version: i % 2 ? 'refined' : 'original', wall: dominant(i, true), roof: dominant(i, false) }));
} else if (process.argv.includes('--original') || process.argv.includes('--original-details')) {
  for (const short of shorts) {
    const g = glb(`${scratch}/refine/orig-bld/${short}.glb`);
    console.log(JSON.stringify({ short, materials: g.json.materials.map((m, i) => ({ i, name: m.name, ...m.pbrMetallicRoughness, alpha: m.alphaMode })) }));
    for (const m of g.meshes) console.log(JSON.stringify({ name: m.name, mat: m.material, min: round(m.min), max: round(m.max), points: m.count }));
    if (process.argv.includes('--original-details')) for (const m of g.meshes) {
      const parent = m.points.map((_, i) => i), seen = new Map();
      const root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
      const join = (a, b) => parent[root(b)] = root(a);
      m.points.forEach((p, i) => { const key = [...round(p), ...(m.colors[i] || [])].join(','); if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i); });
      for (let i = 0; i < m.indices.length; i += 3) { join(m.indices[i], m.indices[i + 1]); join(m.indices[i], m.indices[i + 2]); }
      const components = new Map();
      m.points.forEach((p, i) => { const k = root(i); if (!components.has(k)) components.set(k, []); components.get(k).push(i); });
      for (const ids of components.values()) {
        const min = [0, 1, 2].map(k => Math.min(...ids.map(i => m.points[i][k]))), max = [0, 1, 2].map(k => Math.max(...ids.map(i => m.points[i][k])));
        if (Math.max(...max.map((v, k) => v - min[k])) < 0.3) continue;
        console.log(JSON.stringify({ mat: m.material, min: round(min), max: round(max), color: m.colors[ids[0]] ? round(m.colors[ids[0]]) : null }));
      }
    }
  }
} else {
  const { buildingRow } = await import('../../build.mjs');
  const { reset, allParts, sizeCheck } = await import('../../kit.mjs');
  const { default: sharp } = await import('sharp');
  let sharedHashes;
  for (const short of shorts) {
    const row = buildingRow('model:ew3d-' + short);
    reset();
    const { default: make } = await import(`./${short}.mjs`);
    const made = await make(row), parts = allParts();
    const g = glb(path.join(refined, path.basename(row.path)));
    const min = [0, 1, 2].map(k => Math.min(...g.meshes.map(m => m.min[k]))), max = [0, 1, 2].map(k => Math.max(...g.meshes.map(m => m.max[k])));
    const dimensions = [row.w, row.h, row.d];
    for (let k = 0; k < 3; k++) assert(Math.abs(max[k] - min[k] - dimensions[k]) < 0.00001, `${short}: exact dimension ${k}`);
    assert(Math.abs(min[1]) < 0.00001);
    assert(Math.abs(min[0] + max[0]) < 0.00001 && Math.abs(min[2] + max[2]) < 0.00001);
    const positions = new Set(g.json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
    const points = [...positions].reduce((sum, index) => sum + g.json.accessors[index].count, 0);
    assert(points <= 10000 && g.bytes.length <= 450 * 1024 && made.textures.length <= 6);
    assert.equal(points, parts.reduce((sum, p) => sum + p.positions.length / 3, 0), 'GLB contains the current complete geometry');
    assert.equal(g.json.textures.length, made.textures.length);
    const binOffset = 28 + g.bytes.readUInt32LE(12), hashes = [], textureSizes = [];
    for (const [i, image] of g.json.images.entries()) {
      const v = g.json.bufferViews[image.bufferView], imageBytes = g.bytes.subarray(binOffset + v.byteOffset, binOffset + v.byteOffset + v.byteLength);
      const meta = await sharp(imageBytes).metadata();
      assert(meta.width <= (i === 0 ? 512 : 256) && meta.height <= 256);
      textureSizes.push(`${meta.width}x${meta.height}`);
      hashes.push(createHash('sha256').update(imageBytes).digest('hex'));
    }
    if (sharedHashes) assert.deepEqual(hashes, sharedHashes, 'Texture bytes are shared across all four models');
    else sharedHashes = hashes;
    const manifest = JSON.parse(fs.readFileSync(path.join(refined, 'manifest', `building-${short}.json`), 'utf8'));
    assert.equal(manifest[row.id].file, path.basename(row.path));
    assert.equal(manifest[row.id].path, row.path);
    const glass = made.materials.find(m => m.name === 'Clean original opaque jade panes');
    assert.deepEqual(glass.color, [.3467, .624, .5583, 1]);
    assert.equal(glass.texture, undefined);
    assert.equal(made.materials.find(m => m.name === 'Original smooth dark slate').texture, undefined);
    assert.equal(made.bake.strength, .15);
    const leaf = parts.find(p => made.materials[p.material].name === 'Entrance dark enamel' && Math.abs((p.box.min[0] + p.box.max[0]) / 2 - row.entrance.x) < 0.001 && Math.abs(p.box.max[2] - (row.d / 2 - .05)) < 0.001);
    assert(leaf, `${short}: door aligned directly behind catalog entrance`);
    console.log(JSON.stringify({ short, KB: +(g.bytes.length / 1024).toFixed(1), points, textures: made.textures.length, textureSizes, size: sizeCheck(row).line, min: round(min), max: round(max), entrance: row.entrance, doorFaceZ: +(row.d / 2 - .05).toFixed(4), doorVerified: true }));
  }
}

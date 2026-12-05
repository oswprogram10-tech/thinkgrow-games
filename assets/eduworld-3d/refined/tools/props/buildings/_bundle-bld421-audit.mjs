import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const R = fileURLToPath(new URL('../../../', import.meta.url));
const shorts = [1, 2, 3].map(n => `bld-res-urban-student-cluster-00${n}-v1`);

function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
}

function glb(path) {
  const bytes = readFileSync(path), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length)), bin = bytes.subarray(28 + length);
  const sizes = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const types = { 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] };
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView], [width, read, scale] = types[a.componentType];
    const n = sizes[a.type], offset = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || n * width;
    return Array.from({ length: a.count * n }, (_, i) => bin[read](offset + Math.floor(i / n) * stride + i % n * width) / (a.normalized ? scale : 1));
  }
  return { bytes, json, bin, accessor };
}

function originalParts(short) {
  const { json, accessor } = glb(`${ROOT}/${short}.glb`), groups = new Map();
  for (const mesh of json.meshes) for (const p of mesh.primitives) {
    const P = accessor(p.attributes.POSITION), C = p.attributes.COLOR_0 === undefined ? null : accessor(p.attributes.COLOR_0);
    const stride = C ? (json.accessors[p.attributes.COLOR_0].type === 'VEC4' ? 4 : 3) : 0;
    const I = p.indices === undefined ? Array.from({ length: P.length / 3 }, (_, i) => i) : accessor(p.indices);
    const source = json.materials[p.material], f = source.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    for (let i = 0; i < I.length; i += 3) {
      const color = f.map((v, k) => +(v * (C && k < stride ? C[I[i] * stride + k] : 1)).toFixed(5));
      const key = `${p.material}:${color.join(',')}`;
      if (!groups.has(key)) groups.set(key, { color, source, triangles: [] });
      groups.get(key).triangles.push(I.slice(i, i + 3).map(v => P.slice(v * 3, v * 3 + 3)));
    }
  }
  return [...groups.values()].map(g => {
    const roots = g.triangles.map((_, i) => i), seen = new Map();
    const root = i => roots[i] === i ? i : roots[i] = root(roots[i]);
    g.triangles.forEach((tri, i) => tri.forEach(p => {
      const key = p.map(v => v.toFixed(4)).join(',');
      if (seen.has(key)) roots[root(i)] = root(seen.get(key)); else seen.set(key, i);
    }));
    const pieces = new Map();
    g.triangles.forEach((tri, i) => {
      const r = root(i);
      if (!pieces.has(r)) pieces.set(r, []);
      pieces.get(r).push(...tri.flat());
    });
    return { color: g.color, source: g.source, components: [...pieces.values()].map(bounds) };
  });
}

if (process.argv[2] === 'original') {
  for (const short of shorts) {
    const { json } = glb(`${ROOT}/${short}.glb`);
    console.log(JSON.stringify({ short, nodes: json.nodes, groups: originalParts(short).map(g => ({
      color: g.color, source: g.source, count: g.components.length,
      components: (g.components.length > 30 ? g.components.filter((b, i) => i < 4 || i >= g.components.length - 4 ||
        b.max[1] - b.min[1] > 1.3 || b.max[0] - b.min[0] > 1.2 || b.max[2] - b.min[2] > 1.2) : g.components)
        .map(b => ({ min: b.min.map(v => +v.toFixed(4)), max: b.max.map(v => +v.toFixed(4)) })),
    })) }));
  }
} else {
  const textureHashes = new Set();
  for (const short of shorts) {
    const row = buildingRow(`model:ew3d-${short}`), { bytes, json, bin, accessor } = glb(`${R}/ew3d-${short}.glb`);
    let points = 0;
    const positions = [];
    for (const mesh of json.meshes) for (const p of mesh.primitives) {
      const P = accessor(p.attributes.POSITION), N = accessor(p.attributes.NORMAL), I = accessor(p.indices);
      const count = json.accessors[p.attributes.POSITION].count;
      points += count; positions.push(...P);
      assert(P.every(Number.isFinite) && N.every(Number.isFinite), `${short}: nonfinite geometry`);
      assert(I.every(v => Number.isInteger(v) && v >= 0 && v < count), `${short}: invalid indices`);
      assert.equal(I.length % 3, 0);
      for (let i = 0; i < N.length; i += 3) assert(Math.abs(Math.hypot(...N.slice(i, i + 3)) - 1) < .001, `${short}: invalid normal`);
    }
    assert(points <= 10000 && bytes.length <= 450 * 1024, `${short}: exceeds model budget`);
    assert((json.textures?.length || 0) <= 6, `${short}: exceeds texture budget`);
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView], encoded = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
      const meta = await sharp(encoded).metadata();
      assert(meta.width <= 512 && meta.height <= 256, `${short}: oversized texture`);
      textureHashes.add(createHash('sha256').update(encoded).digest('hex'));
    }
    const b = bounds(positions), lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
    for (let k = 0; k < 3; k++) {
      assert(Math.abs(b.min[k] - lo[k]) < .00001 && Math.abs(b.max[k] - hi[k]) < .00001, `${short}: exact bounds mismatch axis ${k}`);
    }
    const door = json.materials.findIndex(m => m.name === 'door leaf at catalog entrance');
    const leaf = json.meshes.flatMap(m => m.primitives).find(p => p.material === door);
    assert(leaf, `${short}: missing entrance leaf`);
    const db = bounds(accessor(leaf.attributes.POSITION));
    assert(Math.abs((db.min[0] + db.max[0]) / 2 - row.entrance.x) < .00001);
    assert(Math.abs(db.max[2] - row.entrance.z) < .00001, `${short}: misplaced entrance`);
    assert(row.entrance.nx === 0 && row.entrance.nz === 1);
    const originalGlass = originalParts(short).find(g => g.source.alphaMode === 'BLEND');
    if (originalGlass) assert(json.materials.some(m => m.alphaMode === 'BLEND'), `${short}: lost transparent source glass`);
    const manifest = JSON.parse(readFileSync(`${R}/manifest/building-${short}.json`));
    assert.equal(manifest[row.id].file, `ew3d-${short}.glb`);
    console.log(`${short}: ${(bytes.length / 1024).toFixed(1)} KB; ${points} points; ${json.textures?.length || 0} textures`);
    console.log(`  ${(b.max[0] - b.min[0]).toFixed(3)} x ${(b.max[2] - b.min[2]).toFixed(3)} x ${(b.max[1] - b.min[1]).toFixed(3)} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${b.min[1].toFixed(3)}`);
    console.log(`  Entrance leaf: x=${((db.min[0] + db.max[0]) / 2).toFixed(3)}, z=${db.max[2].toFixed(3)}, normal +z`);
  }
  assert(textureHashes.size <= 6, 'Textures must be reused across the bundle');
  console.log(`PASS: exact bounds, centering, grounding, entrance leaves, geometry, budgets, manifests; ${textureHashes.size} shared texture images.`);
}

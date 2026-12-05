import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

export const originalDir = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const refinedDir = fileURLToPath(new URL('../../../', import.meta.url));
export const shorts = ['bld-cct-l16-12-a-v1', 'bld-cct-l16-12-b-v1'];

export function glb(file) {
  const buffer = fs.readFileSync(file);
  const length = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + length));
  const binary = buffer.subarray(28 + length);
  return { json, binary, bytes: buffer.length };
}

export function accessor(asset, index) {
  const a = asset.json.accessors[index], v = asset.json.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const format = { 5120: ['readInt8', 1], 5121: ['readUInt8', 1], 5122: ['readInt16LE', 2], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] }[a.componentType];
  const out = [];
  for (let i = 0; i < a.count; i++) for (let j = 0; j < width; j++) {
    out.push(asset.binary[format[0]]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * format[1]) + j * format[1]));
  }
  return out;
}

export function originalParts(asset) {
  const parts = [];
  for (const mesh of asset.json.meshes) for (const p of mesh.primitives) {
    const P = accessor(asset, p.attributes.POSITION), N = accessor(asset, p.attributes.NORMAL);
    const C = accessor(asset, p.attributes.COLOR_0), I = accessor(asset, p.indices);
    const ca = asset.json.accessors[p.attributes.COLOR_0];
    const divisor = ca.normalized ? ({ 5121: 255, 5123: 65535 }[ca.componentType] || 1) : 1;
    const parents = P.map((_, i) => i).filter(i => i % 3 === 0).map(i => i / 3);
    const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
    const join = (a, b) => { parents[root(b)] = root(a); };
    const at = new Map();
    for (let i = 0; i < P.length / 3; i++) {
      const key = P.slice(i * 3, i * 3 + 3).map(n => n.toFixed(5)).join(',');
      if (at.has(key)) join(at.get(key), i); else at.set(key, i);
    }
    for (let i = 0; i < I.length; i += 3) { join(I[i], I[i + 1]); join(I[i], I[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < P.length / 3; i++) { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); }
    const stride = ca.type === 'VEC4' ? 4 : 3;
    for (const indices of groups.values()) {
      const remap = new Map(indices.map((n, i) => [n, i]));
      const positions = indices.flatMap(i => P.slice(i * 3, i * 3 + 3));
      const colors = indices.flatMap(i => C.slice(i * stride, i * stride + 3).map(n => n / divisor));
      const color = colors.slice(0, 3);
      const min = [0, 1, 2].map(k => Math.min(...indices.map(i => P[i * 3 + k])));
      const max = [0, 1, 2].map(k => Math.max(...indices.map(i => P[i * 3 + k])));
      const triangles = [];
      for (let i = 0; i < I.length; i += 3) if (remap.has(I[i])) triangles.push(remap.get(I[i]), remap.get(I[i + 1]), remap.get(I[i + 2]));
      parts.push({ sourceMaterial: p.material, positions, normals: indices.flatMap(i => N.slice(i * 3, i * 3 + 3)),
        indices: triangles, colors, color, box: { min, max } });
    }
  }
  return parts;
}

function summary(file, detailed) {
  const a = glb(file), j = a.json;
  let points = 0;
  for (const m of j.meshes) for (const p of m.primitives) points += j.accessors[p.attributes.POSITION].count;
  const out = { file, KB: +(a.bytes / 1024).toFixed(2), points, textures: j.textures?.length || 0 };
  if (detailed) {
    out.materials = j.materials;
    out.nodes = j.nodes.map((n, i) => ({ i, ...n, mesh: n.mesh === undefined ? undefined : {
      index: n.mesh, name: j.meshes[n.mesh].name,
      primitives: j.meshes[n.mesh].primitives.map(p => ({ material: p.material, count: j.accessors[p.attributes.POSITION].count,
        min: j.accessors[p.attributes.POSITION].min, max: j.accessors[p.attributes.POSITION].max }))
    } }));
  } else {
    const mins = [Infinity, Infinity, Infinity], maxs = [-Infinity, -Infinity, -Infinity];
    for (const m of j.meshes) for (const p of m.primitives) {
      const v = j.accessors[p.attributes.POSITION];
      for (let k = 0; k < 3; k++) { mins[k] = Math.min(mins[k], v.min[k]); maxs[k] = Math.max(maxs[k], v.max[k]); }
    }
    out.min = mins; out.max = maxs;
    out.size = [maxs[0] - mins[0], maxs[2] - mins[2], maxs[1] - mins[1]].map(v => +v.toFixed(6));
  }
  return out;
}

async function verifyFinal() {
  const { reset, allParts, sizeCheck } = await import('../../kit.mjs');
  const { buildingRow } = await import('../../build.mjs');
  const { default: make } = await import('./_bundle-bld239.mjs');
  let sharedImages;
  for (const s of shorts) {
    const row = buildingRow(`model:ew3d-${s}`);
    const file = path.join(refinedDir, `ew3d-${s}.glb`), a = glb(file), j = a.json;
    let points = 0;
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const m of j.meshes) for (const p of m.primitives) {
      points += j.accessors[p.attributes.POSITION].count;
      for (const attr of ['POSITION', 'NORMAL', 'TEXCOORD_0']) {
        const values = accessor(a, p.attributes[attr]);
        assert(values.every(Number.isFinite), `${s}: non-finite ${attr}`);
        if (attr === 'POSITION') for (let i = 0; i < values.length; i += 3) for (let k = 0; k < 3; k++) {
          min[k] = Math.min(min[k], values[i + k]); max[k] = Math.max(max[k], values[i + k]);
        }
      }
    }
    assert(points <= 10000, `${s}: point budget`);
    assert(a.bytes <= 450 * 1024, `${s}: size budget`);
    assert(j.textures.length <= 6, `${s}: texture budget`);
    const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    dimensions.forEach((v, i) => assert(Math.abs(v - [row.w, row.d, row.h][i]) < 1e-6, `${s}: exact dimension ${i}`));
    assert(Math.abs(min[1]) < 1e-7, `${s}: ground`);
    assert(Math.abs(min[0] + max[0]) < 1e-6 && Math.abs(min[2] + max[2]) < 1e-6, `${s}: centered`);
    const images = j.images.map(im => {
      const v = j.bufferViews[im.bufferView]; return a.binary.subarray(v.byteOffset, v.byteOffset + v.byteLength);
    });
    const textureSizes = [];
    for (const [i, buffer] of images.entries()) {
      const md = await sharp(buffer).metadata();
      assert(Math.max(md.width, md.height) <= (i === 0 ? 512 : 256));
      textureSizes.push(`${md.width}x${md.height}`);
      if (sharedImages) assert(buffer.equals(sharedImages[i]), `${s}: shared bundle texture ${i}`);
    }
    sharedImages ??= images;
    reset();
    const output = await make(row), parts = allParts();
    assert.equal(output.bake.strength, .15);
    const door = parts.find(p => output.materials[p.material].name === 'door' &&
      Math.abs(p.box.max[2] - row.entrance.z) < 1e-7 && Math.abs(p.box.max[1] - 1.58) < 1e-7 &&
      Math.abs(p.box.max[0] - p.box.min[0] - .72) < 1e-7);
    assert(door, `${s}: entrance door plane`);
    assert(Math.abs((door.box.min[0] + door.box.max[0]) / 2 - row.entrance.x) < 1e-7);
    assert.equal(row.entrance.nx, 0); assert.equal(row.entrance.nz, 1);
    assert.equal(parts.reduce((sum, p) => sum + p.positions.length / 3, 0), points, `${s}: latest model`);
    assert.deepEqual(output.materials.find(m => m.name === 'glass').color, [.3467, .624, .5583, 1]);
    console.log(JSON.stringify({ short: s, KB: +(a.bytes / 1024).toFixed(2), points,
      textures: textureSizes, size: sizeCheck(row).line, entrance: row.entrance, verified: true }));
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--verify')) {
    await verifyFinal();
    process.exit(0);
  }
  if (process.argv.includes('--roof')) {
    const pieces = originalParts(glb(path.join(originalDir, `${shorts[1]}.glb`)));
    for (const i of [40, 41, 42, 43]) {
      const p = pieces[i];
      const unique = new Map();
      for (let j = 0; j < p.positions.length; j += 3) {
        const v = p.positions.slice(j, j + 3).map(n => +n.toFixed(5));
        const n = p.normals.slice(j, j + 3).map(n => +n.toFixed(5));
        unique.set([...v, ...n].join(','), { v, n });
      }
      console.log(JSON.stringify({ i, vertices: [...unique.values()] }));
    }
    process.exit(0);
  }
  if (process.argv.includes('--parts')) {
    for (const s of shorts) {
      const a = glb(path.join(originalDir, `${s}.glb`));
      console.log(s);
      for (const [i, p] of originalParts(a).entries()) console.log(JSON.stringify({ i, m: p.sourceMaterial, n: p.positions.length / 3,
        color: p.color.map(n => +n.toFixed(4)), min: p.box.min.map(n => +n.toFixed(5)), max: p.box.max.map(n => +n.toFixed(5)) }));
    }
    process.exit(0);
  }
  const detailed = process.argv.includes('--originals');
  console.log(JSON.stringify(shorts.map(s => summary(path.join(detailed ? originalDir : refinedDir, `${detailed ? '' : 'ew3d-'}${s}.glb`), detailed)), null, 2));
}

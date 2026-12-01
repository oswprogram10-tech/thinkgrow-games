// Bundle-local inspection and strict delivery checks; never writes shared files.
import { readFileSync, statSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp041';
const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function glb(file) {
  const data = readFileSync(file);
  if (data.readUInt32LE(0) !== 0x46546c67) throw Error(`Invalid GLB: ${file}`);
  const n = data.readUInt32LE(12);
  const json = JSON.parse(data.toString('utf8', 20, 20 + n));
  const bin = data.subarray(28 + n);
  return { json, bin };
}

function bounds(json, primitive) {
  const a = json.accessors[primitive.attributes.POSITION];
  return { min: a.min, max: a.max };
}

function inspectOriginals() {
  for (const row of rows) {
    const { json } = glb(`${ORIGINALS}/${row.short}.glb`);
    console.log(JSON.stringify({ short: row.short, nodes: json.nodes,
      materials: json.materials?.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor })),
      meshes: json.meshes.map(m => ({ name: m.name, parts: m.primitives.map(p => ({ material: p.material, ...bounds(json, p) })) })) }));
  }
}

function inspectInteriorParts() {
  for (const row of rows.filter(r => r.short.includes('coat-cabinet'))) {
    const { json, bin } = glb(`${ORIGINALS}/${row.short}.glb`), parts = [];
    for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
      const a = json.accessors[primitive.attributes.POSITION], view = json.bufferViews[a.bufferView];
      const points = [], keys = new Map(), parent = [], remap = [];
      const root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
      for (let i = 0; i < a.count; i++) {
        const xyz = [0, 1, 2].map(k => bin.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + k * 4));
        const key = xyz.map(n => n.toFixed(5)).join(',');
        if (!keys.has(key)) { keys.set(key, points.length); parent.push(points.length); points.push(xyz); }
        remap.push(keys.get(key));
      }
      const indices = [];
      if (primitive.indices !== undefined) {
        const ia = json.accessors[primitive.indices], iv = json.bufferViews[ia.bufferView];
        const bytes = ia.componentType === 5125 ? 4 : 2;
        for (let i = 0; i < ia.count; i++) indices.push(bytes === 4 ? bin.readUInt32LE((iv.byteOffset || 0) + (ia.byteOffset || 0) + i * bytes) : bin.readUInt16LE((iv.byteOffset || 0) + (ia.byteOffset || 0) + i * bytes));
      } else for (let i = 0; i < a.count; i++) indices.push(i);
      for (let i = 0; i < indices.length; i += 3) {
        const r = root(remap[indices[i]]);
        for (const j of [i + 1, i + 2]) parent[root(remap[indices[j]])] = r;
      }
      const groups = new Map();
      points.forEach((xyz, i) => { const key = root(i); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(xyz); });
      for (const group of groups.values()) parts.push({ material: primitive.material,
        min: [0, 1, 2].map(k => +Math.min(...group.map(p => p[k])).toFixed(4)),
        max: [0, 1, 2].map(k => +Math.max(...group.map(p => p[k])).toFixed(4)), points: group.length });
    }
    console.log(JSON.stringify({ short: row.short, parts }));
  }
}

async function audit() {
  let failed = false;
  const imageSets = [];
  for (const row of rows) {
    const file = resolve(REFINED, basename(row.path));
    const { json, bin } = glb(file);
    let points = 0, geometryOK = true;
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const mesh of json.meshes) for (const p of mesh.primitives) {
      const a = json.accessors[p.attributes.POSITION], v = json.bufferViews[a.bufferView];
      points += a.count;
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const n = bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12) + k * 4);
        min[k] = Math.min(min[k], n); max[k] = Math.max(max[k], n);
        geometryOK &&= Number.isFinite(n);
      }
      for (const attr of Object.values(p.attributes)) geometryOK &&= json.accessors[attr].count === a.count;
      const ia = json.accessors[p.indices], iv = json.bufferViews[ia.bufferView], ibytes = ia.componentType === 5125 ? 4 : 2;
      geometryOK &&= ia.count % 3 === 0;
      for (let i = 0; i < ia.count; i++) {
        const offset = (iv.byteOffset || 0) + (ia.byteOffset || 0) + i * ibytes;
        const index = ibytes === 4 ? bin.readUInt32LE(offset) : bin.readUInt16LE(offset);
        geometryOK &&= index < a.count;
      }
    }
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const textures = json.textures?.length || 0, bytes = statSync(file).size;
    const dimensionsOK = size.every((n, i) => Math.abs(n - [row.w, row.d, row.h][i]) < 0.000002);
    const centered = Math.abs(min[0] + max[0]) < 0.000002 && Math.abs(min[2] + max[2]) < 0.000002;
    const grounded = Math.abs(min[1]) < 0.000002;
    const imageInfo = [];
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView], data = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const info = await sharp(data).metadata();
      imageInfo.push({ width: info.width, height: info.height, hash: createHash('sha256').update(data).digest('hex') });
    }
    imageSets.push(imageInfo.map(i => i.hash));
    const imagesOK = imageInfo.every(i => i.width <= 512 && i.height <= 512);
    const opaque = json.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
    const ok = dimensionsOK && centered && grounded && geometryOK && imagesOK && opaque && points <= 6000 && bytes <= 300000 && textures <= 6;
    failed ||= !ok;
    console.log(JSON.stringify({ short: row.short, KB: +(bytes / 1024).toFixed(1), bytes, points, textures,
      size: `${size.map(n => n.toFixed(4)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(4)}`,
      centered, geometryOK, imagesOK, opaque, ok }));
  }
  const sharedTextureSet = imageSets.every(set => JSON.stringify(set) === JSON.stringify(imageSets[0]));
  console.log(JSON.stringify({ sharedTextureSet, sharedTextures: imageSets[0]?.length || 0 }));
  failed ||= !sharedTextureSet;
  if (failed) process.exitCode = 1;
}

if (process.argv[2] === 'originals') inspectOriginals();
else if (process.argv[2] === 'interiors') inspectInteriorParts();
else await audit();

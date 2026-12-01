import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

export const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
export const rows = readFileSync(join(ROOT, 'oc/runs/prp035/list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function glb(path) {
  const data = readFileSync(path);
  if (data.readUInt32LE(0) !== 0x46546c67) throw Error('Invalid GLB: ' + path);
  const json = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString());
  const binStart = 28 + data.readUInt32LE(12);
  return { data, json, bin: data.subarray(binStart) };
}

function components(json, bin, primitive) {
  const a = json.accessors[primitive.attributes.POSITION], view = json.bufferViews[a.bufferView];
  const at = i => [0, 1, 2].map(k => bin.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + k * 4));
  const verts = Array.from({ length: a.count }, (_, i) => at(i));
  const parent = verts.map((_, i) => i), byPosition = new Map();
  const root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
  const union = (i, j) => { parent[root(i)] = root(j); };
  verts.forEach((v, i) => { const key = v.map(n => n.toFixed(5)).join(','); if (byPosition.has(key)) union(i, byPosition.get(key)); else byPosition.set(key, i); });
  const ia = json.accessors[primitive.indices], iv = json.bufferViews[ia.bufferView];
  const index = i => ia.componentType === 5125 ? bin.readUInt32LE((iv.byteOffset || 0) + (ia.byteOffset || 0) + i * 4) : bin.readUInt16LE((iv.byteOffset || 0) + (ia.byteOffset || 0) + i * 2);
  for (let i = 0; i < ia.count; i += 3) { union(index(i), index(i + 1)); union(index(i), index(i + 2)); }
  const groups = new Map();
  verts.forEach((v, i) => { const key = root(i); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(v); });
  return [...groups.values()].map(g => {
    const min = [0, 1, 2].map(k => Math.min(...g.map(v => v[k]))), max = [0, 1, 2].map(k => Math.max(...g.map(v => v[k])));
    return { center: min.map((n, k) => +((n + max[k]) / 2).toFixed(4)), size: min.map((n, k) => +(max[k] - n).toFixed(4)) };
  });
}

async function report(row, original = false) {
  const file = original ? join(ROOT, 'refine/orig-bld', row.short + '.glb') : join(REFINED, basename(row.path));
  const { data, json, bin } = glb(file);
  const positions = json.meshes.flatMap(mesh => mesh.primitives.map(p => json.accessors[p.attributes.POSITION]));
  const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  const points = positions.reduce((sum, a) => sum + a.count, 0);
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const textures = (json.images || []).map(image => {
    const v = json.bufferViews[image.bufferView];
    return createHash('sha256').update(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)).digest('hex').slice(0, 12);
  });
  console.log(JSON.stringify({ short: row.short, KB: +(data.length / 1024).toFixed(2), bytes: data.length, points, size, floor: min[1], center: [(max[0] + min[0]) / 2, (max[2] + min[2]) / 2], textures: textures.length, textureHashes: textures }));
  if (original) {
    console.log(JSON.stringify(json.meshes.map(m => ({ name: m.name, parts: m.primitives.map(p => { const a = json.accessors[p.attributes.POSITION]; return { material: json.materials?.[p.material]?.name, points: a.count, min: a.min, max: a.max }; }) }))));
    for (const primitive of json.meshes.flatMap(m => m.primitives)) console.log(JSON.stringify({ material: primitive.material, components: components(json, bin, primitive) }));
  } else {
    if (points > 6000 || data.length > 300000 || textures.length > 6) throw Error('Bundle budget exceeded: ' + row.short);
    if (size.some((n, k) => Math.abs(n - [row.w, row.d, row.h][k]) > 0.000002)) throw Error('Wrong exact dimensions: ' + row.short);
    if (Math.abs(min[1]) > 0.000002 || Math.abs(max[0] + min[0]) > 0.000002 || Math.abs(max[2] + min[2]) > 0.000002) throw Error('Wrong floor or center: ' + row.short);
    if (json.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw Error('Unexpected transparency');
    const actualMin = [Infinity, Infinity, Infinity], actualMax = [-Infinity, -Infinity, -Infinity];
    for (const a of positions) {
      const v = json.bufferViews[a.bufferView];
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const n = bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12) + k * 4);
        if (!Number.isFinite(n)) throw Error('Invalid vertex');
        actualMin[k] = Math.min(actualMin[k], n); actualMax[k] = Math.max(actualMax[k], n);
      }
    }
    if (min.some((n, k) => Math.abs(n - actualMin[k]) > .000002) || max.some((n, k) => Math.abs(n - actualMax[k]) > .000002)) throw Error('Position bounds disagree with actual geometry');
    for (const image of json.images || []) {
      const v = json.bufferViews[image.bufferView];
      const meta = await sharp(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)).metadata();
      if (meta.width > 512 || meta.height > 512 || meta.hasAlpha) throw Error('Texture size or opacity mismatch');
    }
    const manifest = JSON.parse(readFileSync(join(REFINED, 'manifest', 'asset-' + row.short + '.json'), 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path) || manifest[row.id]?.path !== row.path) throw Error('Manifest mismatch');
  }
  return textures;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let sharedTextures;
  for (const row of rows) {
    const hashes = await report(row, process.argv.includes('--originals'));
    if (!process.argv.includes('--originals')) {
      if (sharedTextures && JSON.stringify(sharedTextures) !== JSON.stringify(hashes)) throw Error('Bundle textures were not reused');
      sharedTextures = hashes;
    }
  }
  if (!process.argv.includes('--originals')) console.log('PASS: six exact centered bounds, y=0, all budgets, opaque textures <=512px, shared texture bytes, and six manifests.');
}

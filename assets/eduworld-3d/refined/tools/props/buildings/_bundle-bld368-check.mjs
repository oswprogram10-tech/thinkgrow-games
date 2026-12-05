import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = fs.readFileSync(`${scratch}/oc/runs/bld368/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, library, name, w, d, h, entrance] = line.split('\t');
  return { id, short, library, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});
function glb(file) {
  const bytes = fs.readFileSync(file);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw Error(`Invalid GLB: ${file}`);
  return { json: JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString()), bytes };
}
function values(j, bytes, index) {
  const a = j.accessors[index], v = j.bufferViews[a.bufferView], n = { VEC3: 3, VEC4: 4, SCALAR: 1 }[a.type];
  const width = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  const start = 28 + bytes.readUInt32LE(12) + (v.byteOffset || 0) + (a.byteOffset || 0);
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => {
    const x = bytes[read](start + i * (v.byteStride || n * width) + k * width);
    return a.normalized ? x / (a.componentType === 5121 ? 255 : 65535) : x;
  }));
}

if (process.argv.includes('--original')) {
  for (const row of rows.filter(r => !process.argv.includes('--first') || r === rows[0])) {
    const { json: j, bytes } = glb(`${scratch}/refine/orig-bld/${row.short}.glb`);
    console.log(JSON.stringify({ short: row.short, materials: j.materials.map((m, i) => ({ i, name: m.name, ...m.pbrMetallicRoughness, alphaMode: m.alphaMode })) }));
    console.log(JSON.stringify(j.nodes.filter(n => n.mesh !== undefined).map(n => ({ name: n.name, t: n.translation, r: n.rotation, s: n.scale,
      primitives: j.meshes[n.mesh].primitives.map(p => ({ mat: p.material, min: j.accessors[p.attributes.POSITION].min, max: j.accessors[p.attributes.POSITION].max })) }))));
    for (const p of j.meshes.flatMap(m => m.primitives)) {
      const ps = values(j, bytes, p.attributes.POSITION), cs = values(j, bytes, p.attributes.COLOR_0), groups = new Map();
      ps.forEach((v, i) => { const key = cs[i].map(c => +c.toFixed(4)).join(','); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(v); });
      console.log(JSON.stringify({ material: p.material, colors: [...groups].map(([color, ps]) => ({ color, count: ps.length,
        min: [0, 1, 2].map(k => +Math.min(...ps.map(p => p[k])).toFixed(4)), max: [0, 1, 2].map(k => +Math.max(...ps.map(p => p[k])).toFixed(4)),
        coordinates: [0, 1, 2].map(k => [...new Set(ps.map(p => +p[k].toFixed(4)))].sort((a, b) => a - b)).map(a => a.length > 34 ? `${a.length} values` : a) })) }));
    }
  }
} else {
  let sharedImages;
  for (const row of rows) {
    const file = path.join(refined, path.basename(row.library));
    const { json: j, bytes } = glb(file);
    const positions = [...new Set(j.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))].map(i => j.accessors[i]);
    const points = positions.reduce((n, a) => n + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const wanted = [row.w, row.d, row.h];
    const centered = Math.abs(min[0] + max[0]) < 1e-5 && Math.abs(min[2] + max[2]) < 1e-5;
    const exact = size.every((n, i) => Math.abs(n - wanted[i]) < 1e-5) && Math.abs(min[1]) < 1e-5;
    let geometryValid = true;
    for (const p of j.meshes.flatMap(m => m.primitives)) {
      const ps = values(j, bytes, p.attributes.POSITION), ns = values(j, bytes, p.attributes.NORMAL);
      const indices = values(j, bytes, p.indices).flat();
      geometryValid &&= ps.flat().every(Number.isFinite) && ns.flat().every(Number.isFinite)
        && ns.every(n => Math.abs(Math.hypot(...n) - 1) < 1e-5)
        && indices.every(i => i >= 0 && i < ps.length) && indices.length % 3 === 0;
    }
    const imageHashes = [], imageSizes = [];
    for (const image of j.images || []) {
      const view = j.bufferViews[image.bufferView], start = 28 + bytes.readUInt32LE(12) + (view.byteOffset || 0);
      const data = bytes.subarray(start, start + view.byteLength), metadata = await sharp(data).metadata();
      imageHashes.push(createHash('sha256').update(data).digest('hex'));
      imageSizes.push([metadata.width, metadata.height]);
    }
    sharedImages ??= imageHashes;
    const reusedTextures = JSON.stringify(sharedImages) === JSON.stringify(imageHashes);
    const textureSizesValid = imageSizes.every(([w, h], i) => w <= (i === 0 || i === 4 ? 512 : 256) && h <= 256);
    const manifest = JSON.parse(fs.readFileSync(path.join(refined, 'manifest', `building-${row.short}.json`), 'utf8'));
    const manifestValid = manifest[row.id]?.file === path.basename(file) && manifest[row.id]?.path === row.library;
    const valid = points <= 10000 && bytes.length <= 450 * 1024 && (j.textures?.length || 0) <= 6 && centered && exact
      && geometryValid && textureSizesValid && reusedTextures && manifestValid;
    console.log(JSON.stringify({ short: row.short, KB: +(bytes.length / 1024).toFixed(2), points, textures: j.textures?.length || 0,
      size: size.map(n => +n.toFixed(6)), floor: min[1], centered, exact, geometryValid, imageSizes, reusedTextures, manifestValid, valid }));
    if (!valid) process.exitCode = 1;
  }
}

import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp050';
const ORIGINAL = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const REFINED = fileURLToPath(new URL('../../../', import.meta.url));

function parse(file) {
  const bytes = readFileSync(file);
  return { bytes, doc: JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString()) };
}

function components(bytes, doc, primitive) {
  const binary = 28 + bytes.readUInt32LE(12);
  const pa = doc.accessors[primitive.attributes.POSITION], pv = doc.bufferViews[pa.bufferView];
  const points = Array.from({ length: pa.count }, (_, i) => [0, 1, 2].map(k =>
    bytes.readFloatLE(binary + (pv.byteOffset || 0) + (pa.byteOffset || 0) + i * (pv.byteStride || 12) + 4 * k)));
  const parents = points.map((_, i) => i), seen = new Map();
  const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
  const join = (a, b) => { parents[root(a)] = root(b); };
  points.forEach((p, i) => {
    const key = p.map(n => n.toFixed(5)).join(',');
    if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
  });
  const ia = doc.accessors[primitive.indices], iv = doc.bufferViews[ia.bufferView], step = ia.componentType === 5125 ? 4 : 2;
  const indices = Array.from({ length: ia.count }, (_, i) => bytes[step === 4 ? 'readUInt32LE' : 'readUInt16LE'](
    binary + (iv.byteOffset || 0) + (ia.byteOffset || 0) + i * step));
  for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
  const groups = new Map();
  points.forEach((p, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(p); });
  return [...groups.values()].map(ps => ({
    min: [0, 1, 2].map(k => +Math.min(...ps.map(p => p[k])).toFixed(4)),
    max: [0, 1, 2].map(k => +Math.max(...ps.map(p => p[k])).toFixed(4)),
  }));
}

const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

if (process.argv.includes('--originals')) {
  for (const row of rows) {
    const { bytes, doc } = parse(`${ORIGINAL}/${row.short}.glb`);
    console.log(JSON.stringify({ short: row.short, nodes: doc.nodes,
      meshes: doc.meshes.map(mesh => mesh.primitives.map(p => ({
        mat: doc.materials?.[p.material]?.name,
        points: doc.accessors[p.attributes.POSITION].count,
        min: doc.accessors[p.attributes.POSITION].min,
        max: doc.accessors[p.attributes.POSITION].max,
        parts: components(bytes, doc, p),
      }))) }));
  }
} else {
  let sharedImages;
  for (const row of rows) {
    const { bytes, doc } = parse(`${REFINED}/${basename(row.path)}`);
    const ids = new Set(doc.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
    const positions = [...ids].map(i => doc.accessors[i]);
    const points = positions.reduce((sum, a) => sum + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
    const actual = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const wanted = [row.w, row.d, row.h];
    const imageHashes = [], imageSizes = [];
    let imagesOk = true;
    for (const image of doc.images || []) {
      const view = doc.bufferViews[image.bufferView];
      const start = 28 + bytes.readUInt32LE(12) + (view.byteOffset || 0);
      const data = bytes.subarray(start, start + view.byteLength);
      const metadata = await sharp(data).metadata(), stats = await sharp(data).stats();
      imagesOk &&= metadata.width <= 512 && metadata.height <= 512 && stats.isOpaque;
      imageSizes.push(`${metadata.width}x${metadata.height}`);
      imageHashes.push(createHash('sha256').update(data).digest('hex'));
    }
    sharedImages ??= imageHashes;
    const reused = JSON.stringify(imageHashes) === JSON.stringify(sharedImages);
    const manifest = JSON.parse(readFileSync(`${REFINED}/manifest/asset-${row.short}.json`, 'utf8'));
    const ok = points <= 6000 && bytes.length <= 300000 && (doc.textures?.length || 0) <= 6 &&
      actual.every((n, i) => Math.abs(n - wanted[i]) < 1e-6) && Math.abs(min[1]) < 1e-6 &&
      Math.abs(min[0] + max[0]) < 1e-6 && Math.abs(min[2] + max[2]) < 1e-6 &&
      imagesOk && reused && !doc.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE') &&
      manifest[row.id]?.file === basename(row.path);
    console.log(JSON.stringify({ short: row.short, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(1),
      points, textures: doc.textures?.length || 0, size: actual.map(n => +n.toFixed(6)),
      min: min.map(n => +n.toFixed(6)), max: max.map(n => +n.toFixed(6)), imageSizes,
      allTexturesReused: reused, opaque: imagesOk, manifest: !!manifest[row.id], ok }));
    if (!ok) process.exitCode = 1;
  }
}

import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { rows, readGlb, accessor, bounds, pieces, ORIGINALS, REFINED } from './_bundle-bld110-source.mjs';

function triangleKeys(parts) {
  const keys = new Map();
  for (const p of parts) for (let i = 0; i < p.indices.length; i += 3) {
    // Four decimal places tolerate only the original's 0.00004 m rounding.
    const key = p.indices.slice(i, i + 3).map(v => p.positions.slice(v * 3, v * 3 + 3).map(x => x.toFixed(4)).join(',')).sort().join('|');
    keys.set(key, (keys.get(key) || 0) + 1);
  }
  return keys;
}

export async function audit() {
  let imageHashes;
  let failed = false;
  for (const row of rows()) {
    const data = readGlb(new URL(row.path.split('/').pop(), REFINED));
    const primitives = data.json.meshes.flatMap(m => m.primitives);
    const parts = primitives.map(p => ({ positions: accessor(data, p.attributes.POSITION), indices: accessor(data, p.indices) }));
    const positions = parts.flatMap(p => p.positions), bbox = bounds(positions);
    const points = primitives.reduce((n, p) => n + data.json.accessors[p.attributes.POSITION].count, 0);
    const size = [bbox.max[0] - bbox.min[0], bbox.max[2] - bbox.min[2], bbox.max[1] - bbox.min[1]];
    const source = pieces(readGlb(`${ORIGINALS}/${row.short}.glb`));
    const architecture = source.filter(p => p.material !== 2 || Math.abs(p.sourceColor[0] - 0.3467) < 0.001);
    const want = triangleKeys(architecture), found = triangleKeys(parts);
    const missing = [...want].reduce((n, [key, count]) => n + Math.max(0, count - (found.get(key) || 0)), 0);
    const glass = data.json.materials.find(m => m.name === 'Original clean jade opaque glazing');
    const sourceGlass = source.find(p => Math.abs(p.sourceColor[0] - 0.3467) < 0.001).sourceColor;
    const glassPreserved = sourceGlass.every((v, k) => Math.abs(v - glass.pbrMetallicRoughness.baseColorFactor[k]) < 0.00001) && !glass.pbrMetallicRoughness.baseColorTexture && !glass.alphaMode;
    const images = [];
    for (const image of data.json.images) {
      const v = data.json.bufferViews[image.bufferView], buffer = data.bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
      const metadata = await sharp(buffer).metadata();
      images.push({ width: metadata.width, height: metadata.height, hash: createHash('sha256').update(buffer).digest('hex') });
    }
    const hashes = images.map(i => i.hash);
    imageHashes ??= hashes;
    const shared = hashes.every((h, i) => h === imageHashes[i]);
    const resolution = images.every((i, index) => i.width <= (index === 4 ? 512 : 256) && i.height <= 256);
    const sizeMatches = size.every((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) < 0.00001);
    const centered = Math.abs(bbox.min[0] + bbox.max[0]) < 0.00001 && Math.abs(bbox.min[2] + bbox.max[2]) < 0.00001;
    const ok = points <= 10000 && data.bytes.length <= 450 * 1024 && images.length <= 6 && sizeMatches && centered && Math.abs(bbox.min[1]) < 0.00001 && !missing && glassPreserved && shared && resolution;
    console.log(JSON.stringify({ short: row.short, KB: +(data.bytes.length / 1024).toFixed(1), points, size: size.map(x => +x.toFixed(5)), floor: bbox.min[1], centered, missingArchitectureTriangles: missing, glassPreserved, textures: images.length, textureDimensions: images.map(i => [i.width, i.height]), sharedTextures: shared, ok }));
    if (!ok) failed = true;
  }
  if (failed) process.exitCode = 1;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await audit();

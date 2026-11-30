// Binary audit for this building only; deliberately never modifies an asset.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

for (const path of process.argv.slice(2)) {
  const b = readFileSync(path);
  if (b.readUInt32LE(0) !== 0x46546c67) throw Error('Not a GLB');
  const jsonLength = b.readUInt32LE(12);
  const g = JSON.parse(b.subarray(20, 20 + jsonLength).toString('utf8'));
  const binStart = 20 + jsonLength + 8;
  const positionAccessors = (g.meshes ?? []).flatMap((m) => m.primitives.map((p) => g.accessors[p.attributes.POSITION]));
  const points = positionAccessors.reduce((n, a) => n + a.count, 0);
  const min = [0, 1, 2].map((k) => Math.min(...positionAccessors.map((a) => a.min?.[k] ?? Infinity)));
  const max = [0, 1, 2].map((k) => Math.max(...positionAccessors.map((a) => a.max?.[k] ?? -Infinity)));
  const images = await Promise.all((g.images ?? []).map(async (im) => {
    const view = g.bufferViews[im.bufferView];
    const meta = await sharp(b.subarray(binStart + (view.byteOffset ?? 0), binStart + (view.byteOffset ?? 0) + view.byteLength)).metadata();
    return { width: meta.width, height: meta.height };
  }));
  const result = { path, bytes: b.length, KB: +(b.length / 1024).toFixed(2), points, textures: g.textures?.length ?? 0,
    images, min, max, sizeXYZ: max.map((n, k) => +(n - min[k]).toFixed(4)),
    opaque: (g.materials ?? []).every((m) => !m.alphaMode || m.alphaMode === 'OPAQUE') };
  console.log(JSON.stringify(result, null, 2));
  if (path.includes('/refined/ew3d-bld-ind-blacksmith-001-')) {
    if (points > 10000 || b.length > 450 * 1024 || (g.textures?.length ?? 0) > 6) throw Error('Town budget exceeded');
    if (images.some((im) => im.width > 256 || im.height > 256)) throw Error('Texture size exceeded');
    const expected = [5.1, 5.45, 4.8];
    if (max.some((n, k) => Math.abs(n - min[k] - expected[k]) > 0.005) || Math.abs(min[1]) > 0.005) throw Error('Catalog bounds exceeded');
  }
}

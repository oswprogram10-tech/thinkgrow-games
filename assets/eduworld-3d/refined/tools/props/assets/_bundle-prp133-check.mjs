import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import sharp from 'sharp';
import { ROOT, sourceOf } from './_bundle-prp133-materials.mjs';

const rows = readFileSync(`${ROOT}/oc/runs/prp133/list.tsv`, 'utf8').trim().split('\n').map(l => {
  const [id, short, path, name, w, d, h] = l.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
let failures = 0;
for (const row of rows) {
  const bytes = readFileSync(`/home/user/thinkgrow-games/assets/eduworld-3d/refined/${basename(row.path)}`);
  const length = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + length));
  const bin = bytes.subarray(28 + length), positions = new Set();
  for (const mesh of json.meshes) for (const p of mesh.primitives) positions.add(p.attributes.POSITION);
  const points = [...positions].reduce((s, i) => s + json.accessors[i].count, 0);
  const min = [0, 1, 2].map(k => Math.min(...[...positions].map(i => json.accessors[i].min[k])));
  const max = [0, 1, 2].map(k => Math.max(...[...positions].map(i => json.accessors[i].max[k])));
  const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const sizeOK = dimensions.every((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) < 1e-6);
  const centered = Math.abs(min[0] + max[0]) < 1e-6 && Math.abs(min[2] + max[2]) < 1e-6 && Math.abs(min[1]) < 1e-6;
  const textureCount = json.textures?.length || 0, source = sourceOf(row), colors = [];
  let imageOK = true;
  for (let i = 0; i < json.images.length; i++) {
    const image = json.images[i], bv = json.bufferViews[image.bufferView];
    const data = bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
    const meta = await sharp(data).metadata();
    if (meta.width > 512 || meta.height > 512) imageOK = false;
    if (i < 3) {
      const stats = await sharp(data).stats(), mean = stats.channels.slice(0, 3).map(c => +c.mean.toFixed(2));
      const original = [source.top, source.frame, source.shelf][i].rgb.map(v => +v.toFixed(2));
      colors.push({ part: ['ivory top', 'blue-grey frame', 'tan oak shelf'][i], original, textureMean: mean });
    }
  }
  const ok = points <= 6000 && bytes.length <= 300000 && textureCount <= 6 && sizeOK && centered && imageOK;
  if (!ok) failures++;
  console.log(JSON.stringify({ short: row.short, ok, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(1), points,
    textures: textureCount, dimensions, catalog: [row.w, row.d, row.h], floor: min[1], centered, imageOK, colors }));
}
if (failures) process.exitCode = 1;

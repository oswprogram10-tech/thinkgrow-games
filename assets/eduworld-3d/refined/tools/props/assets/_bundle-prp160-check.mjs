import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { SCRATCH, glb, accessor, originalLook, readOriginalLook } from './_bundle-prp160-source.mjs';

const root = new URL('../../../', import.meta.url);
const rows = readFileSync(`${SCRATCH}/oc/runs/prp160/list.tsv`, 'utf8').trim().split('\n').map((l) => l.split('\t'));
const shared = new Map();
let failures = 0;
for (const [id, short, library, name, w, d, h] of rows) {
  const { data, json, binary } = glb(new URL(basename(library), root));
  const indices = [...new Set(json.meshes.flatMap((m) => m.primitives.map((p) => p.attributes.POSITION)))];
  const points = indices.reduce((n, i) => n + json.accessors[i].count, 0);
  const min = [0, 1, 2].map((k) => Math.min(...indices.map((i) => json.accessors[i].min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...indices.map((i) => json.accessors[i].max[k])));
  const size = max.map((v, k) => v - min[k]), want = [+w, +h, +d];
  const dimensionsOK = size.every((v, k) => Math.abs(v - want[k]) < 0.000001) && Math.abs(min[1]) < 0.000001 && Math.abs(min[0] + max[0]) < 0.000001 && Math.abs(min[2] + max[2]) < 0.000001;
  const textures = json.textures?.length || 0, images = [];
  const look = originalLook(short);
  if (JSON.stringify(look) !== JSON.stringify(readOriginalLook(short))) throw new Error(`${short}: stored source palette differs from its own original GLB`);
  for (let i = 0; i < json.images.length; i++) {
    const v = json.bufferViews[json.images[i].bufferView];
    const image = data.subarray(binary + (v.byteOffset || 0), binary + (v.byteOffset || 0) + v.byteLength);
    const meta = await sharp(image).metadata();
    const hash = createHash('sha256').update(image).digest('hex');
    if (i > 0) {
      if (shared.has(i) && shared.get(i) !== hash) throw new Error(`Texture ${i} is not reused by ${short}`);
      shared.set(i, hash);
    }
    const entry = { width: meta.width, height: meta.height };
    if (i < 5) {
      const names = ['body', 'frame', 'rubber', 'ivory', 'dark'];
      const stats = await sharp(image).stats();
      entry.meanRGB = stats.channels.slice(0, 3).map((c) => +c.mean.toFixed(2));
      entry.sourceRGB = look.rgb[names[i]].map((v) => +v.toFixed(2));
      if (entry.meanRGB.some((v, k) => Math.abs(v - entry.sourceRGB[k]) > 3)) throw new Error(`${short}: ${names[i]} colour drift`);
    }
    images.push(entry);
  }
  const sane = json.meshes.every((m) => m.primitives.every((p) => {
    const positions = accessor({ data, json, binary }, p.attributes.POSITION);
    return positions.every((v) => v.every(Number.isFinite));
  }));
  const ok = points <= 6000 && data.length <= 300000 && textures <= 6 && dimensionsOK && sane && images.every((i) => i.width <= 512 && i.height <= 512);
  if (!ok) failures++;
  console.log(JSON.stringify({ short, name, bytes: data.length, KB: +(data.length / 1024).toFixed(2), points, textures, sizeLine: `${size[0].toFixed(4)} x ${size[2].toFixed(4)} x ${size[1].toFixed(4)} (catalog ${w} x ${d} x ${h}), floor at ${min[1].toFixed(4)}`, centered: dimensionsOK, images, ok }));
}
if (failures) throw new Error(`${failures} models failed hard bundle checks`);
console.log('PASS: six models; source colours, shared textures, exact centered bounds, 6000 points / 300000 bytes / 6 textures.');

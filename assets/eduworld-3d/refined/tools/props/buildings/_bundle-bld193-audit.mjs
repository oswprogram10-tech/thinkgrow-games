// Read-only final geometry, texture, entrance and budget checks for this bundle.
import { readFileSync } from 'node:fs';
import { reset, allParts, sizeCheck } from '../../kit.mjs';
import { buildingRow } from '../../build.mjs';

const root = new URL('../../../', import.meta.url);
for (const suffix of ['04-a', '04-b', '05-a', '05-b']) {
  const short = `bld-cct-c09-${suffix}-v1`, row = buildingRow(`model:ew3d-${short}`);
  const b = readFileSync(new URL(`ew3d-${short}.glb`, root));
  const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
  const accessors = j.meshes.flatMap(m => m.primitives.map(p => j.accessors[p.attributes.POSITION]));
  const points = accessors.reduce((n, a) => n + a.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
  const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  reset();
  const make = (await import(`./${short}.mjs`)).default;
  const { textures, materials, bake } = await make(row);
  const e = row.entrance;
  const door = allParts().find(p => materials[p.material].name === 'Saturated teal shop doors'
    && Math.abs(p.box.min[0] + p.box.max[0] - e.x * 2) < 1e-7
    && Math.abs(p.box.max[2] - e.z) < 1e-7);
  const exact = got.every((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) < 1e-6)
    && Math.abs(min[0] + max[0]) < 1e-6 && Math.abs(min[2] + max[2]) < 1e-6 && Math.abs(min[1]) < 1e-7;
  const textureSizes = j.images.map(im => {
    const v = j.bufferViews[im.bufferView];
    const start = 28 + b.readUInt32LE(12) + v.byteOffset;
    const image = b.subarray(start, start + v.byteLength);
    return im.mimeType === 'image/png' ? [image.readUInt32BE(16), image.readUInt32BE(20)] : ['jpeg'];
  });
  const result = { short, KB: +(b.length / 1024).toFixed(1), bytes: b.length, points,
    size: sizeCheck(row).line, min, max, exact, entrance: e, doorAtEntrance: !!door,
    textures: textures.length, textureSizes, bake: bake || { strength: .55 } };
  console.log(JSON.stringify(result));
  if (!exact || !door || points > 10000 || b.length > 450 * 1024 || textures.length > 6) process.exitCode = 1;
}

import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const file = new URL('../../../ew3d-bld-cct-l11-01-b-v1.glb', import.meta.url);
const b = readFileSync(file);
const jsonLength = b.readUInt32LE(12);
const j = JSON.parse(b.subarray(20, 20 + jsonLength).toString());
const binary = 28 + jsonLength;
const positions = j.meshes.flatMap(m => m.primitives.map(p => j.accessors[p.attributes.POSITION]));
const points = positions.reduce((sum, a) => sum + a.count, 0);
const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
const images = await Promise.all(j.images.map(async i => {
  const v = j.bufferViews[i.bufferView];
  const start = binary + (v.byteOffset || 0);
  const m = await sharp(b.subarray(start, start + v.byteLength)).metadata();
  return { width: m.width, height: m.height, bytes: v.byteLength, alpha: m.hasAlpha };
}));
const dimensions = { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] };
const expected = { w: 7.2444, d: 6.5918, h: 4.8983 };
const sizeMatches = Object.keys(expected).every(k => Math.abs(dimensions[k] - expected[k]) < .0001);
const centered = Math.abs(min[0] + max[0]) < .0001 && Math.abs(min[2] + max[2]) < .0001;
const doorMat = j.materials.findIndex(m => m.name === 'Deep teal painted metal');
const doorPrimitive = j.meshes.flatMap(m => m.primitives).find(p => p.material === doorMat);
const da = j.accessors[doorPrimitive.attributes.POSITION], dv = j.bufferViews[da.bufferView];
const doorOffset = binary + (dv.byteOffset || 0) + (da.byteOffset || 0);
let door = null;
for (let i = 0; i + 24 <= da.count; i += 24) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let v = i; v < i + 24; v++) for (let k = 0; k < 3; k++) {
    const value = b.readFloatLE(doorOffset + v * 12 + k * 4);
    lo[k] = Math.min(lo[k], value);
    hi[k] = Math.max(hi[k], value);
  }
  if (Math.abs(hi[0] - lo[0] - .92) < .0001 && Math.abs(hi[1] - lo[1] - 1.98) < .0001) {
    door = { x: +((lo[0] + hi[0]) / 2).toFixed(4), frontZ: +hi[2].toFixed(4), normal: [0, 0, 1] };
  }
}
const doorMatches = !!door && door.x === -1.1759 && door.frontZ === 2.8459;
const result = {
  KB: +(b.length / 1024).toFixed(2), bytes: b.length, points,
  min, max, dimensions, textures: j.textures.length, images,
  opaque: j.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE'),
  sizeMatches, centered, door, doorMatches,
};
console.log(JSON.stringify(result, null, 2));
if (points > 10000 || b.length > 450 * 1024 || j.textures.length > 6 || Math.abs(min[1]) > .0001
  || !sizeMatches || !centered || !doorMatches || images.some(i => i.alpha)) process.exitCode = 1;

// Read-only numerical check for this building; no other workers' assets touched.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const path = new URL('../../../ew3d-bld-edu-gymnasium-001-v1.glb', import.meta.url);
const buffer = readFileSync(path);
const jsonLength = buffer.readUInt32LE(12);
const gltf = JSON.parse(buffer.subarray(20, 20 + jsonLength));
const binStart = 28 + jsonLength;
const primitives = gltf.meshes.flatMap((m) => m.primitives);
const points = primitives.reduce((n, p) => n + gltf.accessors[p.attributes.POSITION].count, 0);
const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
const errors = [];
for (const primitive of primitives) {
  const a = gltf.accessors[primitive.attributes.POSITION];
  const view = gltf.bufferViews[a.bufferView];
  for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
    const value = buffer.readFloatLE(binStart + (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
    if (!Number.isFinite(value)) errors.push('Non-finite vertex');
    bounds.min[k] = Math.min(bounds.min[k], value);
    bounds.max[k] = Math.max(bounds.max[k], value);
  }
}
const textures = [];
for (const image of gltf.images || []) {
  const view = gltf.bufferViews[image.bufferView];
  const data = buffer.subarray(binStart + (view.byteOffset || 0), binStart + (view.byteOffset || 0) + view.byteLength);
  const metadata = await sharp(data).metadata();
  textures.push({ width: metadata.width, height: metadata.height, format: metadata.format });
}
const dims = bounds.max.map((v,k)=>v-bounds.min[k]);
if (points > 10000) errors.push('Over 10,000 points');
if (buffer.length > 450 * 1024) errors.push('Over 450 KiB');
if (buffer.length > 450000) errors.push('Over 450 decimal KB');
if (textures.length > 6) errors.push('Over six textures');
for (const [i,t] of textures.entries()) if (Math.max(t.width,t.height) > (i === 4 ? 512 : 256)) errors.push('Oversized texture ' + i);
for (const [k,want] of [5.2,5.42,4.9].entries()) if (Math.abs(dims[k]-want)>0.005) errors.push('Wrong dimension ' + k);
if (Math.abs(bounds.min[1]) > 0.005) errors.push('Not on floor');
if (Math.abs(bounds.min[0]+bounds.max[0])>0.005 || Math.abs(bounds.min[2]+bounds.max[2])>0.005) errors.push('Not centred');
if (gltf.materials.some(m=>m.alphaMode && m.alphaMode!=='OPAQUE')) errors.push('Non-opaque material');
const result = {
  file:path.pathname,bytes:buffer.length,KB:Number((buffer.length/1000).toFixed(2)),
  KiB:Number((buffer.length/1024).toFixed(2)),points,textures,bounds,
  dimensions:{w:dims[0],d:dims[2],h:dims[1]},
  errors,
};
console.log(JSON.stringify(result,null,2));
if(errors.length)process.exitCode=1;

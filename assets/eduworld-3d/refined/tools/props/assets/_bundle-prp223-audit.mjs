// Run directly after a sequential bundle build. No files are modified here.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadOriginal } from './_bundle-prp223-source.mjs';

const rows = [
  ['ceramic-artist-001', 0.8075, 0.4876, 1.7661],
  ['ceramic-artist-002', 0.7175, 0.6363, 1.8008],
  ['woodcraft-artist-001', 0.6395, 0.5899, 1.75],
  ['woodcraft-artist-002', 0.6519, 0.6265, 1.784],
  ['metal-jewellery-craftsperson-001', 0.7773, 0.3005, 1.696],
  ['metal-jewellery-craftsperson-002', 0.903, 0.3501, 1.73],
];
const directory = fileURLToPath(new URL('../../../', import.meta.url));
let failures = 0;
for (const [name, w, d, h] of rows) {
  const short = `c132-${name}-v1`, bytes = readFileSync(`${directory}/ew3d-${short}.glb`);
  let gltf, binary;
  for (let at = 12; at < bytes.length;) {
    const length = bytes.readUInt32LE(at), type = bytes.readUInt32LE(at + 4);
    at += 8;
    if (type === 0x4e4f534a) gltf = JSON.parse(bytes.subarray(at, at + length).toString());
    if (type === 0x004e4942) binary = bytes.subarray(at, at + length);
    at += length;
  }
  let points = 0;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const mesh of gltf.meshes) for (const p of mesh.primitives) {
    const a = gltf.accessors[p.attributes.POSITION], view = gltf.bufferViews[a.bufferView];
    points += a.count;
    for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
      const value = binary.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
      min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
    }
  }
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], target = [w, d, h];
  const dimensionsOK = size.every((v, k) => Math.abs(v - target[k]) < 1e-6) && Math.abs(min[1]) < 1e-7 && Math.abs(min[0] + max[0]) < 1e-7 && Math.abs(min[2] + max[2]) < 1e-7;
  const original = loadOriginal(short);
  const sourceColors = [...new Set(original.components.map(p => p.color.map(c => Math.round(c * 255)).join(',')))];
  const outputColors = gltf.materials.map(m => m.pbrMetallicRoughness.baseColorFactor.slice(0, 3).map(c => Math.round(c * 255)).join(','));
  const colorsOK = sourceColors.every(c => outputColors.includes(c));
  const textures = gltf.textures?.length || 0;
  const ok = points <= 6000 && bytes.length <= 300000 && textures <= 6 && dimensionsOK && colorsOK;
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${short} | ${(bytes.length / 1024).toFixed(1)} KiB / ${bytes.length} bytes | ${points} POSITION points | ${textures} textures | ${size.map(v => v.toFixed(6)).join(' x ')} (catalog ${target.join(' x ')}) | floor ${min[1].toFixed(7)} | source palette ${colorsOK ? 'preserved' : 'MISSING'} | bounds ${dimensionsOK ? 'exact' : 'OFF'}`);
}
if (failures) process.exitCode = 1;

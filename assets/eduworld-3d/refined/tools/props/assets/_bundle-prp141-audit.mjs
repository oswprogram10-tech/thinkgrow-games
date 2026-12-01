import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { ORIGINALS, ORIGINAL_PARTS } from './_bundle-prp141-materials.mjs';
import { PALETTE } from '../../style.mjs';

const root = new URL('../../../', import.meta.url);
const sizes = {
  'v96-three-box-sedan-001-v1': [1.2964, 2.785, 1.1637],
  'v96-three-box-sedan-003-v1': [1.3419, 3.005, 1.2137],
  'v96-three-box-sedan-002-v1': [1.3192, 2.895, 1.1887],
  'v96-passenger-minivan-001-v1': [1.2964, 3.035, 1.3037],
  'v96-passenger-minivan-003-v1': [1.3419, 3.255, 1.3537],
  'v96-passenger-minivan-002-v1': [1.3192, 3.145, 1.3287],
};

const textureHashes = new Map();
for (const [short, [w, d, h]] of Object.entries(sizes)) {
  const filename = new URL(`ew3d-${short}.glb`, root), glb = readFileSync(filename);
  const json = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12))), binary = 28 + glb.readUInt32LE(12);
  const primitives = json.meshes.flatMap((m) => m.primitives), positions = [...new Set(primitives.map((p) => p.attributes.POSITION))];
  const points = positions.reduce((n, i) => n + json.accessors[i].count, 0), textures = json.textures?.length || 0;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const index of positions) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
      const x = glb.readFloatLE(binary + (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
      if (!Number.isFinite(x)) throw Error(`${short}: invalid position`);
      min[k] = Math.min(min[k], x); max[k] = Math.max(max[k], x);
    }
  }
  const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], expected = [w, d, h];
  if (glb.length > 300000 || points > 6000 || textures > 6) throw Error(`${short}: HARD BUDGET FAILED`);
  if (got.some((x, i) => Math.abs(x - expected[i]) > 0.00001) || Math.abs(min[1]) > 0.000001 || Math.abs(min[0] + max[0]) > 0.000001 || Math.abs(min[2] + max[2]) > 0.000001) throw Error(`${short}: bounds/floor/centering failed: ${JSON.stringify({ min, max, got, expected })}`);
  for (let i = 0; i < json.images.length; i++) {
    const view = json.bufferViews[json.images[i].bufferView], image = glb.subarray(binary + view.byteOffset, binary + view.byteOffset + view.byteLength);
    const hash = createHash('sha256').update(image).digest('hex');
    const dimensions = await sharp(image).metadata();
    if (Math.max(dimensions.width, dimensions.height) > 512) throw Error(`${short}: texture resolution exceeds 512`);
    if (textureHashes.has(i) && textureHashes.get(i) !== hash) throw Error(`${short}: shared texture ${i} differs`);
    textureHashes.set(i, hash);
  }
  if (json.materials.some((m) => m.alphaMode === 'BLEND' || (m.pbrMetallicRoughness.baseColorFactor?.[3] ?? 1) !== 1)) throw Error(`${short}: transparent material`);
  const look = ORIGINALS[short], body = json.materials[0].pbrMetallicRoughness.baseColorFactor;
  const white = PALETTE.white.map((x) => { const v = x / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  if (body.slice(0, 3).some((x, i) => Math.abs(x * white[i] - look.paint[i]) > 0.000001)) throw Error(`${short}: paint hue differs`);
  if (json.materials.some((m) => m.pbrMetallicRoughness.baseColorFactor?.some((x) => x < 0 || x > 1))) throw Error(`${short}: invalid material factor`);
  const originalPath = `/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/${short}.glb`;
  const source = readFileSync(originalPath), original = JSON.parse(source.toString('utf8', 20, 20 + source.readUInt32LE(12))), originalBinary = 28 + source.readUInt32LE(12), sourceColors = [];
  for (const primitive of original.meshes.flatMap((m) => m.primitives)) {
    const a = original.accessors[primitive.attributes.COLOR_0], v = original.bufferViews[a.bufferView], width = a.type === 'VEC4' ? 4 : 3, factor = original.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
    for (let i = 0; i < a.count; i++) {
      const c = [0, 1, 2].map((k) => source.readFloatLE(originalBinary + (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * 4) + k * 4) * factor[k]);
      if (!sourceColors.some((q) => q.every((x, k) => Math.abs(x - c[k]) < 1e-6))) sourceColors.push(c);
    }
  }
  for (const expectedColor of [look.paint, ...Object.values(ORIGINAL_PARTS)]) if (!sourceColors.some((c) => c.every((x, i) => Math.abs(x - expectedColor[i]) < 1e-6))) throw Error(`${short}: stored colour does not match its own original`);
  console.log(`${short}\t${(glb.length / 1024).toFixed(1)} KiB (${glb.length} bytes)\t${points} points\t${textures} textures\t${got.map((x) => x.toFixed(4)).join(' x ')} (catalog ${w} x ${d} x ${h}), floor at ${min[1].toFixed(4)}`);
}
console.log(`PASS: six models, exact dimensions and floor, all hard budgets, four byte-identical shared textures. ${fileURLToPath(root)}`);

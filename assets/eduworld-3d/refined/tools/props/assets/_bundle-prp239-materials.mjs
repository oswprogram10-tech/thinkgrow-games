import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

function chunks(glb) {
  if (glb.readUInt32LE(0) !== 0x46546c67 || glb.readUInt32LE(4) !== 2) throw new Error('Expected a GLB 2 source');
  let offset = 12, json, binary;
  while (offset < glb.length) {
    const length = glb.readUInt32LE(offset), type = glb.readUInt32LE(offset + 4);
    const body = glb.subarray(offset + 8, offset + 8 + length);
    if (type === 0x4e4f534a) json = JSON.parse(body.toString('utf8'));
    if (type === 0x004e4942) binary = body;
    offset += length + 8;
  }
  if (!json || !binary) throw new Error('Source GLB has no JSON or BIN chunk');
  return { json, binary };
}

function colorHistogram(json, binary, primitive) {
  const accessor = json.accessors[primitive.attributes.COLOR_0];
  const view = json.bufferViews[accessor.bufferView];
  const components = accessor.type === 'VEC4' ? 4 : 3;
  const width = accessor.componentType === 5126 ? 4 : accessor.componentType === 5121 ? 1 : 2;
  const stride = view.byteStride || components * width;
  const start = (view.byteOffset || 0) + (accessor.byteOffset || 0);
  const counts = new Map();
  for (let i = 0; i < accessor.count; i++) {
    const rgb = [];
    for (let c = 0; c < 3; c++) {
      const at = start + i * stride + c * width;
      const value = accessor.componentType === 5126 ? binary.readFloatLE(at)
        : accessor.componentType === 5121 ? binary.readUInt8(at) / (accessor.normalized ? 255 : 1)
          : binary.readUInt16LE(at) / (accessor.normalized ? 65535 : 1);
      rgb.push(value);
    }
    const key = rgb.map(v => Math.round(v * 255)).join(',');
    const entry = counts.get(key) || { rgb, count: 0 };
    entry.count++;
    counts.set(key, entry);
  }
  return [...counts.values()].sort((a, b) => b.count - a.count).map(item => item.rgb);
}

export async function sourcePalette(row) {
  const glb = await readFile(join(ORIGINALS, `${row.short}.glb`));
  const { json, binary } = chunks(glb);
  const primitives = json.meshes?.[0]?.primitives || [];
  if (primitives.length < 2) throw new Error(`${row.short}: source is missing the expected color primitives`);
  return {
    body: colorHistogram(json, binary, primitives[0]),
    eyes: colorHistogram(json, binary, primitives[1]),
  };
}

export function sourceMaterial(name, color, gain = 1) {
  return { name, color: [...color.map(value => value * gain), 1] };
}

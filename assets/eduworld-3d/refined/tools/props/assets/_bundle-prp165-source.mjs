import { readFileSync } from 'node:fs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

function readSource(short) {
  const data = readFileSync(`${ORIGINALS}/${short}.glb`);
  const jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
  const binary = 28 + jsonLength;
  const groups = json.meshes[0].primitives.map((primitive) => {
    const accessor = json.accessors[primitive.attributes.COLOR_0];
    const view = json.bufferViews[accessor.bufferView];
    const factor = json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor || [1, 1, 1, 1];
    const colors = new Map();
    for (let i = 0; i < accessor.count; i++) {
      const offset = binary + (view.byteOffset || 0) + (accessor.byteOffset || 0) + i * (view.byteStride || 16);
      const color = [0, 1, 2].map((k) => data.readFloatLE(offset + k * 4) * factor[k]);
      const key = color.map((c) => c.toFixed(7)).join(',');
      const entry = colors.get(key) || { color, count: 0 };
      entry.count++;
      colors.set(key, entry);
    }
    return [...colors.values()];
  });
  return groups;
}

export function originalColors(short) {
  const groups = readSource(short);
  const pick = (group, predicate) => {
    const found = groups[group].filter(({ color }) => predicate(color)).sort((a, b) => b.count - a.count)[0];
    if (!found) throw new Error(`${short}: could not read a required original colour`);
    return found.color;
  };
  return {
    // The changing body pigment is sampled from this exact model, never its sibling.
    body: pick(0, ([r, g, b]) => r > 0.35 && r < 0.8 && g > 0.34 && b > 0.3 && Math.max(r, g, b) - Math.min(r, g, b) > 0.12),
    track: pick(0, ([r, g, b]) => r > 0.08 && r < 0.18 && g > 0.13 && g < 0.22 && b > 0.16 && b < 0.25),
    steel: pick(1, ([r, g, b]) => r > 0.25 && r < 0.42 && g > 0.30 && g < 0.49 && b > 0.32 && b < 0.51),
    ivory: pick(2, ([r, g, b]) => r > 0.8 && g > 0.75 && b > 0.62),
    glass: pick(2, ([r, g, b]) => r > 0.45 && r < 0.65 && g > 0.65 && g < 0.86 && b > 0.7 && b < 0.9),
    ink: pick(1, ([r, g, b]) => r < 0.08 && g < 0.12 && b < 0.18),
    cream: pick(0, ([r, g, b]) => r > 0.8 && g > 0.75 && b > 0.62),
  };
}

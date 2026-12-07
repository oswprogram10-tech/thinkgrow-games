// Read each variant's own original. These GLBs store their material colours in COLOR_0;
// their baseColorFactors are white, so sampling only the factors loses the wood/ivory distinction.
import { readFileSync } from 'node:fs';
import { PALETTE as P, woodTexture, paintTexture } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const BOOKS = [P.sky, P.peach, P.butter, P.teal, P.sage, P.blush, P.navy, P.clay];
const rgba = (rgb) => [...rgb.map((v) => v / 255), 1];
const srgb = (rgb) => rgb.map((v) => {
  const c = v / 255;
  return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
});

export function originalLook(row) {
  const bytes = readFileSync(`${ORIGINALS}/${row.short}.glb`);
  const jsonLength = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + jsonLength));
  const bin = 28 + jsonLength;
  const colors = new Map();
  for (const primitive of json.meshes.flatMap((mesh) => mesh.primitives)) {
    const a = json.accessors[primitive.attributes.COLOR_0], v = json.bufferViews[a.bufferView];
    const width = a.type === 'VEC4' ? 4 : 3, step = a.componentType === 5126 ? 4 : 1;
    const factor = json.materials[primitive.material]?.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    for (let i = 0; i < a.count; i++) {
      const start = bin + (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * step);
      const rgb = [0, 1, 2].map((k) => Math.round(factor[k] * (step === 4 ? bytes.readFloatLE(start + k * step) * 255 : bytes.readUInt8(start + k))));
      const key = rgb.join(','), sample = colors.get(key) || { rgb, count: 0 };
      sample.count++;
      colors.set(key, sample);
    }
  }
  const samples = [...colors.values()];
  const warm = samples.filter(({ rgb: [r, g, b] }) => r > g && g > b).sort((a, b) => b.rgb[0] - a.rgb[0]);
  if (warm.length !== 2) throw Error(`Expected own original ivory and tan samples: ${row.short}`);
  const rail = samples.find(({ rgb: [r, g, b] }) => b > g && g > r)?.rgb;
  const wheelPrimitive = json.meshes.flatMap((mesh) => mesh.primitives).find((p) => p.material === 1);
  const wheelBounds = wheelPrimitive && json.accessors[wheelPrimitive.attributes.POSITION];
  const xs = [...new Set(json.nodes.filter((n) => n.extras?.kind === 'shelf-surface').map((n) => n.translation[0]))];
  return {
    panel: warm[0].rgb, wood: warm[1].rgb, rail,
    wheel: wheelBounds ? {
      xs, y: (wheelBounds.min[1] + wheelBounds.max[1]) / 2,
      radius: (wheelBounds.max[1] - wheelBounds.min[1]) / 2,
      front: wheelBounds.max[2], back: wheelBounds.min[2],
    } : null,
  };
}

export async function makeMaterials(look, labelTexture) {
  // Correct sRGB encoding preserves the original linear vertex colours in the game's loader.
  // The same deterministic texture recipes and atlas are reused throughout the bundle.
  return {
    materials: [
      { name: `Original ivory shelf boards ${look.panel.join('/')}`, texture: 0 },
      { name: `Original tan wood frame and backs ${look.wood.join('/')}`, texture: 1 },
      { name: `Original blue-grey archive rails and crank ${look.rail?.join('/') || 'bookend'}`, texture: 2 },
      { name: 'Rubber rollers', color: rgba(P.charcoal) },
      { name: 'Fasteners', color: rgba(P.brass) },
      { name: 'Korean shelf and book labels', texture: 3 },
      ...BOOKS.map((color, i) => ({ name: `Book cover ${i + 1}`, color: rgba(color) })),
    ],
    textures: [
      await paintTexture(srgb(look.panel), { seed: 72, size: 256, chips: 1 }),
      await woodTexture({ base: srgb(look.wood), grain: 0.035 }, { seed: 79, size: 256, marks: true }),
      await paintTexture(srgb(look.rail || P.navy), { seed: 67, size: 128, chips: 1 }),
      labelTexture,
    ],
  };
}

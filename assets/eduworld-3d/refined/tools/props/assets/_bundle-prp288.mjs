import { roundedBox, cylinder, box, decal } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { source, colorKey, originalBands, exactEnvelope } from './_bundle-prp288-source.mjs';
import { stamp, glyph, textures } from './_bundle-prp288-print.mjs';

const round = (m, c, s, radius = 0.005, options = {}) => roundedBox(m, ...c, ...s, radius, { seg: 1, res: 10, uv: 0.8, ...options });
const disc = (m, x, y, z, radius, length, axis = 'z', segments = 8, bevel = 0) => {
  const part = cylinder(m, x, y, z, radius, length, { axis, seg: segments, res: 10, bevel, uv: 0.12 });
  // The kit swaps y and z for this axis; compensate for the reversed handedness.
  if (axis === 'z') for (let i = 0; i < part.indices.length; i += 3) [part.indices[i + 1], part.indices[i + 2]] = [part.indices[i + 2], part.indices[i + 1]];
  return part;
};
const srgbLinear = value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;

export default async function make(row) {
  const original = source(row.short), table = row.short.endsWith('002'), circular = row.short.endsWith('003');
  const materials = [], ids = new Map();
  const material = (name, color, texture = 1, metallic = 0) => {
    const key = texture + ':' + colorKey(color) + ':' + metallic;
    if (!ids.has(key)) {
      // The writer uses metallic=0. Account for the original metal's diffuse loss.
      const attenuation = metallic > 0.3 ? 1 - metallic : 1;
      ids.set(key, materials.length);
      materials.push({ name, texture, color: [...color.slice(0, 3).map(v => v * attenuation), 1] });
    }
    return ids.get(key);
  };
  const ink = material('Rubber and screw recesses', PALETTE.charcoal.map(v => srgbLinear(v / 255)));
  const print = material('Shared Korean teaching labels', [1, 1, 1], 3);
  const parts = [];
  for (const p of original.solids) {
    const peg = p.material === 1 && p.points > 100;
    const wood = p.material === 0 && p.size[0] > (table ? 0.8 : 0.9) && p.color[0] < 0.9 && p.color[0] > 0.5;
    const m = material(peg ? 'Original brass peg' : wood ? 'Original warm wood board' : 'Original painted support', p.color, wood ? 0 : p.material === 1 ? 2 : 1, p.metallic);
    const built = { ...p, m, peg, wood }; parts.push(built);
    if (peg) {
      const axis = table ? 'y' : 'z', k = table ? 1 : 2;
      const surface = table ? 0.36225 : 0.00878;
      const start = surface - 0.001, end = p.max[k];
      const center = [...p.center]; center[k] = (start + end) / 2;
      const radius = p.size[0] / 2;
      disc(m, ...center, radius, end - start, axis, 12, 0.0012);
      const cap = [...p.center]; cap[k] = end + 0.00025;
      const capMaterial = material('Fine peg head machining', p.color, 3, p.metallic);
      stamp(capMaterial, 'peg', ...cap, radius * 1.35, radius * 1.35, table ? 'up' : '+z');
    } else {
      round(m, p.center, p.size, Math.min(0.007, Math.min(...p.size) * 0.18), { seg: p.size[0] > 0.8 ? 2 : 1 });
    }
  }
  originalBands(original, color => material('Original coloured elastic', color));
  const board = parts.find(p => p.wood || (circular && p.material === 0 && p.size[0] > 0.9));
  const etched = material('Subtle engraved board border', board.color.map(v => v * 0.87), board.wood ? 0 : 1);
  const coordinates = material('Coordinates printed on original board colour', board.color, 3);
  const pegs = parts.filter(p => p.peg);
  const peg = parts.find(p => p.peg), fitting = peg.m;
  const fittingPrint = material('Brass fastener slots', peg.color, 3, peg.metallic);
  const screw = (x, y, z, facing = '+z', radius = 0.006) => {
    const axis = facing === 'up' ? 'y' : 'z';
    disc(fitting, x, y, z, radius, 0.0024, axis, 8);
    stamp(fittingPrint, 'screw', x, y + (axis === 'y' ? 0.001 : 0), z + (facing === '+z' ? 0.001 : facing === '-z' ? -0.001 : 0), radius * 1.4, radius * 1.4, facing);
  };
  if (table) {
    const feet = parts.filter(p => p.material === 0 && p.center[1] < 0.04);
    for (const foot of feet) {
      // Recessed nonslip pads retain the original boot's outer size and colour.
      round(ink, [foot.center[0], 0.003, foot.center[2]], [foot.size[0] * 0.83, 0.006, foot.size[2] * 0.83], 0.002);
      screw(foot.center[0], 0.17, foot.center[2] + 0.0246, '+z', 0.004);
      round(foot.m, [foot.center[0], foot.max[1], foot.center[2]], [0.062, 0.006, 0.062], 0.002);
    }
    stamp(print, 'title', 0, 0.311, 0.349, 0.25, 0.042, 'up');
    stamp(print, 'care', 0, 0.264, -0.3935, 0.3, 0.046, '-z');
    for (const x of [-0.473, 0.473]) for (const z of [-0.341, 0.341]) screw(x, 0.3107, z, 'up');
    for (const x of [-0.4, 0.4]) for (const z of [-0.274, 0.274]) screw(x, 0.3633, z, 'up', 0.0045);
    stamp(print, 'task', 0.48, 0.3101, 0, 0.052, 0.12, 'up');
    for (const z of [-0.293, 0.293]) box(etched, 0, board.max[1] + 0.0003, z, 0.838, 0.0008, 0.0015);
    for (const x of [-0.419, 0.419]) box(etched, x, board.max[1] + 0.0003, 0, 0.0015, 0.0008, 0.587);
    const xs = [...new Set(pegs.map(p => p.center[0].toFixed(6)))].map(Number).sort((a, b) => a - b);
    const zs = [...new Set(pegs.map(p => p.center[2].toFixed(6)))].map(Number).sort((a, b) => a - b);
    xs.forEach((x, i) => glyph(coordinates, i + 1, x, board.max[1] + 0.0009, 0.282, 'up', 0.019));
    zs.forEach((z, i) => glyph(coordinates, String.fromCharCode(65 + i), -0.4, board.max[1] + 0.0009, z, 'up', 0.019));
    // Two thin exposed plywood laminations on the board's front and rear edges.
    for (const z of [board.min[2] - 0.0002, board.max[2] + 0.0002]) for (const y of [0.323, 0.348])
      decal(etched, 0, y, z, 0.855, 0.0013, z > 0 ? '+z' : '-z');
  } else {
    const feet = parts.filter(p => p.material === 0 && p.center[1] < 0.05);
    for (const foot of feet) {
      for (const z of [-0.15, 0.15]) round(ink, [foot.center[0], 0.003, z], [foot.size[0] * 0.75, 0.006, 0.065], 0.002);
      for (const z of [-0.075, 0.075]) screw(foot.center[0], foot.max[1] + 0.001, z, 'up');
      const support = parts.find(p => p.material === 1 && !p.peg && Math.abs(p.center[0] - foot.center[0]) < 0.01);
      round(support.m, [foot.center[0], foot.max[1] + 0.0015, support.center[2]], [0.084, 0.006, 0.076], 0.0025);
      for (const dx of [-0.032, 0.032]) screw(foot.center[0] + dx, foot.max[1] + 0.0052, support.center[2], 'up', 0.004);
      const grip = material('Grip channels in original foot colour', foot.color.map(v => v * 0.85));
      for (const z of [0.126, 0.151]) decal(grip, foot.center[0], foot.max[1] + 0.00025, z, 0.132, 0.002, 'up');
    }
    stamp(print, circular ? 'circleTitle' : 'title', 0, 1.058, board.max[2] + 0.001, circular ? 0.28 : 0.215, 0.034);
    stamp(print, 'rule', 0, 0.214, board.max[2] + 0.001, 0.23, 0.037);
    stamp(print, 'inventory', 0.31, 0.22, board.max[2] + 0.001, 0.09, 0.045);
    stamp(print, circular ? 'circleTask' : 'task', 0, 0.696, board.min[2] - 0.001, 0.265, 0.166, '-z');
    stamp(print, 'care', 0, 0.319, board.min[2] - 0.001, 0.3, 0.055, '-z');
    for (const x of [-0.437, 0.437]) for (const y of [0.206, 1.057]) {
      screw(x, y, board.max[2] + 0.001);
      screw(x, y, board.min[2] - 0.001, '-z');
    }
    for (const y of [0.185, 1.079]) box(etched, 0, y, board.max[2] + 0.0003, 0.918, 0.0015, 0.0008);
    for (const x of [-0.459, 0.459]) box(etched, x, 0.632, board.max[2] + 0.0003, 0.0015, 0.894, 0.0008);
    if (circular) {
      const cy = pegs.reduce((s, p) => s + p.center[1], 0) / pegs.length;
      for (let i = 0; i < pegs.length; i++) {
        const p = pegs[i], angle = Math.atan2(p.center[0], p.center[1] - cy);
        const value = ((3 - i + 12) % 12) || 12;
        glyph(coordinates, value, p.center[0] + Math.sin(angle) * 0.043, p.center[1] + Math.cos(angle) * 0.043, board.max[2] + 0.0009, '+z', 0.022);
      }
    } else {
      const xs = [...new Set(pegs.map(p => p.center[0].toFixed(6)))].map(Number).sort((a, b) => a - b);
      const ys = [...new Set(pegs.map(p => p.center[1].toFixed(6)))].map(Number).sort((a, b) => b - a);
      xs.forEach((x, i) => glyph(coordinates, i + 1, x, 1.016, board.max[2] + 0.0009));
      ys.forEach((y, i) => glyph(coordinates, String.fromCharCode(65 + i), -0.406, y, board.max[2] + 0.0009));
    }
    if (board.wood) for (const side of [-1, 1]) for (const z of [-0.027, -0.009])
      decal(etched, side * (board.size[0] / 2 - 0.001), board.center[1], z, 0.0013, board.size[1] - 0.025, side > 0 ? '+x' : '-x');
  }
  exactEnvelope(row);
  return { materials, textures: await textures(), bake: { strength: 0.08, far: 0.12 } };
}

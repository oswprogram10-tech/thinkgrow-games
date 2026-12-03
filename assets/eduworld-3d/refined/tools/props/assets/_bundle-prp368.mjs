import { allParts, roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { WOODS, woodTexture, labelTexture, drawing } from '../../style.mjs';
import { ORIGINAL, readGlb, components, compactPart } from './_bundle-prp368-source.mjs';

// The original stores its colours per vertex rather than in baseColorFactor.
// Keep every source part, including the complete curved graph and red trace.
export default async function make(row) {
  const original = readGlb(ORIGINAL);
  const groups = original.parts.map(components);
  const materials = [], textures = [], lookup = new Map();
  function material(name, color, metallic = 0) {
    const rgb = color.map(v => v * (metallic > 0.3 ? 1 - metallic : 1));
    const key = rgb.join(',');
    if (!lookup.has(key)) { lookup.set(key, materials.length); materials.push({ name, color: [...rgb, 1] }); }
    return lookup.get(key);
  }
  const sourceMaterial = (part, name) => {
    const src = original.json.materials[part.material].pbrMetallicRoughness;
    return material(name, part.colors.slice(0, 3).map((v, k) => v * src.baseColorFactor[k]), src.metallicFactor);
  };
  const rubber = sourceMaterial(groups[0][0], 'Original charcoal rubber');
  const teal = sourceMaterial(groups[0][4], 'Original turquoise enamel');
  const orange = sourceMaterial(groups[0][12], 'Original warm orange wood');
  const navy = sourceMaterial(groups[1][0], 'Original dark blue metal, metallic compensated');
  const brass = sourceMaterial(groups[1][4], 'Original brass, metallic compensated');
  const steel = sourceMaterial(groups[1][6], 'Original grey metal, metallic compensated');
  const ivory = sourceMaterial(groups[2][0], 'Original warm ivory');
  const ink = sourceMaterial(groups[2][18], 'Original recording red');
  const toSrgb = v => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
  const woodColor = groups[0][12].colors.slice(0, 3).map(toSrgb);
  textures.push(await woodTexture({ base: woodColor, grain: WOODS.oak.grain * 0.28 }, { size: 128, marks: false }));
  const wood = materials.length; materials.push({ name: 'Orange beam, fine original-tone grain', texture: 0 });

  const simple = { seg: 1, res: 4 };
  const replaceBox = (part, mat, radius) => roundedBox(mat, ...part.center, ...part.size, radius, simple);
  for (let gi = 0; gi < groups.length; gi++) for (let ci = 0; ci < groups[gi].length; ci++) {
    const part = groups[gi][ci], mat = sourceMaterial(part, `Original ${gi}-${ci}`);
    const shouldRound = (gi === 0 && [0, 1, 2, 3, 4, 7, 8, 10, 11, 12].includes(ci)) || (gi === 1 && [0, 1, 2, 3, 5, 7, 11].includes(ci)) || (gi === 2 && ci === 0);
    if (shouldRound) {
      const shaped = gi === 0 && ci === 4 ? { ...part, size: [part.size[0], part.size[1], part.size[2] - 0.006] } : part;
      replaceBox(shaped, gi === 0 && ci === 12 ? wood : mat, Math.min(...part.size) * 0.12);
    }
    else {
      const smooth = (gi === 1 && ci === 12) || (gi === 2 && ci >= 12 && ci <= 18);
      const copy = compactPart(part, smooth);
      delete copy.colors;
      allParts().push({ ...copy, material: mat });
    }
  }

  // Slim corner caps retain the exact footprint around the recessed apron.
  const base = groups[0][4];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(teal, sx * 0.64, base.center[1], sz * (base.size[2] / 2 - 0.0015), 0.08, 0.066, 0.003);
  }

  // Mounting hardware sits on its actual support surface; nothing is detached.
  function screw(x, y, z, r = 0.008, axis = 'y') {
    cylinder(steel, x, y, z, r, 0.004, { axis, seg: 6, res: 1 });
    if (axis === 'y') decal(rubber, x, y + 0.0028, z, r * 1.25, 0.0015, 'up');
    else if (axis === 'x') decal(rubber, x + 0.0028, y, z, r * 1.25, 0.0015, '+x');
    else decal(rubber, x, y, z + 0.0028, r * 1.25, 0.0015, '+z');
  }
  for (const ci of [7, 8, 10, 11]) {
    const p = groups[0][ci], y = p.box.max[1] + 0.0015;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) screw(p.center[0] + sx * p.size[0] * 0.32, y, p.center[2] + sz * p.size[2] * 0.31, 0.007);
  }
  // Bearings and retaining rings keep the original axis and flange sizes.
  for (const ci of [6, 8]) {
    const p = groups[1][ci];
    for (const side of [-1, 1]) {
      const x = p.center[0] + side * (p.size[0] / 2 + 0.0016);
      cylinder(steel, x, p.center[1], p.center[2], 0.054, 0.004, { axis: 'x', seg: 20, caps: false, res: 1 });
      cylinder(brass, x + side * 0.001, p.center[1], p.center[2], 0.031, 0.005, { axis: 'x', seg: 16, res: 1 });
    }
  }
  // Shallow face rings around the original teal drum flanges.
  for (const ci of [5, 6]) {
    const p = groups[0][ci], x = p.center[0] + (ci === 5 ? -1 : 1) * (p.size[0] / 2 + 0.001);
    cylinder(teal, x, p.center[1], p.center[2], p.size[1] * 0.471, 0.003, { axis: 'x', seg: 32, caps: false, res: 1 });
    // Flush slotted heads on the solid flange, offset to avoid coplanar faces.
    const side = ci === 5 ? -1 : 1;
    for (let i = 0; i < 3; i++) {
      const angle = (i * 120 + 35) * Math.PI / 180, radius = p.size[1] * 0.425;
      const y = p.center[1] + Math.cos(angle) * radius, z = p.center[2] + Math.sin(angle) * radius;
      const face = p.center[0] + side * (p.size[0] / 2 + 0.0012), positions = [face, y, z], normals = [side, 0, 0], uvs = [0.5, 0.5], indices = [];
      for (let j = 0; j < 8; j++) {
        const a = j * Math.PI / 4;
        positions.push(face, y + Math.cos(a) * 0.007, z + Math.sin(a) * 0.007);
        normals.push(side, 0, 0); uvs.push(0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a));
        indices.push(...(side > 0 ? [0, j + 1, (j + 1) % 8 + 1] : [0, (j + 1) % 8 + 1, j + 1]));
      }
      allParts().push({ material: steel, positions, normals, uvs, indices, box: { min: [face - 0.0005, y - 0.007, z - 0.007], max: [face + 0.0005, y + 0.007, z + 0.007] } });
      decal(rubber, face + side * 0.001, y, z, 0.008, 0.0013, side > 0 ? '+x' : '-x');
    }
  }
  // Beam fasteners, suspension eye washer and the bob's original faceted form.
  const beam = groups[0][12];
  for (const x of [groups[1][9].center[0], groups[1][10].center[0]]) screw(x, beam.center[1], beam.box.max[2] + 0.002, 0.01, 'z');
  const bob = groups[2][19];
  cylinder(brass, bob.center[0], bob.box.max[1] - 0.008, bob.center[2], 0.021, 0.018, { seg: 12, res: 1 });
  const knob = groups[0][9];
  cylinder(orange, knob.box.max[0] + 0.0018, knob.center[1], knob.center[2], 0.061, 0.004, { axis: 'x', seg: 16, res: 1 });
  screw(knob.box.max[0] + 0.004, knob.center[1], knob.center[2], 0.011, 'x');

  // Short Korean labels use a shared small atlas and stay off the lesson graph.
  textures.push(await labelTexture([{ text: '지진 기록계', size: 43 }, { text: '흔들림을 기록해요', size: 23 }], { width: 360, height: 118, out: [360, 118], paper: '#fff0cf', border: '#5d999b', radius: 9 }));
  const label = materials.length; materials.push({ name: 'Korean instrument identification', texture: 1 });
  decal(label, 0, base.center[1] + 0.002, base.box.max[2] - 0.0014, 0.37, 0.079, '+z');
  textures.push(await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="384" height="96"><rect width="384" height="96" rx="7" fill="#fff0cf"/><g fill="#42545a" font-family="WenQuanYi Zen Hei" text-anchor="middle"><text x="96" y="40" font-size="26">기록 원통</text><text x="96" y="71" font-size="17">종이 · 기록선</text><text x="288" y="40" font-size="26">흔들림 추</text><text x="288" y="71" font-size="17">천천히 관찰해요</text></g></svg>', 384, 96));
  const smallLabel = materials.length; materials.push({ name: 'Korean part labels', texture: 2 });
  for (const [x, u0] of [[-0.37, 0], [0.37, 0.5]]) {
    const p = decal(smallLabel, x, groups[2][0].box.max[1] + 0.002, 0.27, 0.235, 0.1175, 'up');
    for (let i = 0; i < p.uvs.length; i += 2) p.uvs[i] = u0 + p.uvs[i] * 0.5;
  }

  // Match the exact catalog rather than relying on the build's tolerance.
  const actualMin = [0, 1, 2].map(k => Math.min(...allParts().flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  const actualMax = [0, 1, 2].map(k => Math.max(...allParts().flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  const scale = [row.w / (actualMax[0] - actualMin[0]), row.h / (actualMax[1] - actualMin[1]), row.d / (actualMax[2] - actualMin[2])];
  for (const part of allParts()) {
    for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - (k === 1 ? actualMin[k] : (actualMin[k] + actualMax[k]) / 2)) * scale[k];
    part.box = { min: [0, 1, 2].map(k => Math.min(...part.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...part.positions.filter((_, i) => i % 3 === k))) };
  }
  return { materials, textures, bake: { strength: 0.08 } };
}

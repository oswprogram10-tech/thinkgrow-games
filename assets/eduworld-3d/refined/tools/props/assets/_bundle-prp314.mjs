import { allParts, roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { readOriginal } from './_bundle-prp314-source.mjs';
import { sharedTextures, atlasUV, titleUV } from './_bundle-prp314-textures.mjs';

const snap = (n) => +n.toFixed(6);
const simple = { seg: 1, res: 10, uv: 0.18 };

export default async function make(row) {
  const variant = Number(row.short.slice(-3));
  const { components } = readOriginal(row.short);
  const materials = [], lookup = new Map();
  const material = (name, color, texture = 0) => {
    const key = `${texture}:${color.join(',')}`;
    if (!lookup.has(key)) {
      lookup.set(key, materials.length);
      materials.push({ name, color, texture });
    }
    return lookup.get(key);
  };
  const originalMaterial = (p, scale = 1, texture = p.metallic > 0.3 ? 1 : 0) => material(
    `Original ${p.sourceMaterial} · ${p.color.slice(0, 3).map((v) => v.toFixed(4)).join('/')}`,
    p.color.map((v, k) => k === 3 ? 1 : v * scale * (p.metallic > 0.3 ? 1 - p.metallic : 1)), texture,
  );
  const paperSource = components.find((p) => p.sourceMaterial === 0 && p.size[0] > 1 && p.size[1] < 0.02);
  const apron = components[4], foot = components[0];
  const paper = originalMaterial(paperSource, 1, 2);
  const titleMat = originalMaterial(paperSource, 1, 3);
  const footMat = originalMaterial(foot), footSeam = originalMaterial(foot, 0.72);
  const frameMat = originalMaterial(apron), frameSeam = originalMaterial(apron, 0.82);
  const screwMat = originalMaterial(components.find((p) => p.sourceMaterial === 1), 1, 2);
  const printOn = (p) => originalMaterial(p, 1, 2);
  const label = (mat, tile, x, y, z, w, h, face = '+z') => atlasUV(decal(mat, x, y, z, w, h, face), tile);
  const title = (tile, x, y, z, w, h, face = '+z') => titleUV(decal(titleMat, x, y, z, w, h, face), tile);
  const soft = (mat, x, y, z, w, h, d, r = 0.003) => roundedBox(mat, x, y, z, w, h, d, Math.min(r, w / 3, h / 3, d / 3), simple);
  const disc = (mat, x, y, z, radius, length, axis = 'y', seg = 12) => cylinder(mat, x, y, z, radius, length, { axis, seg, res: 10 });
  const sourceGeometry = (p, mat) => {
    const part = {
      material: mat, positions: [...p.positions], normals: [...p.normals], indices: [...p.indices],
      uvs: p.positions.flatMap((v, i) => i % 3 === 0 ? [v / 0.18, p.positions[i + 1] / 0.18] : []),
      box: { min: [...p.min], max: [...p.max] }, source: p.id,
    };
    allParts().push(part); return part;
  };

  for (const p of components) {
    const mat = originalMaterial(p);
    if (variant === 3 && p.sourceMaterial === 2 && p.size[0] > 0.13) {
      // Original 16-sided drums, at exactly their original centres and size;
      // only the rim receives a small rounded edge. Numerals remain source meshes.
      const built = cylinder(mat, ...p.center.map(snap), snap(p.size[1] / 2), snap(p.size[0]), { axis: 'x', seg: 16, bevel: 0.004, res: 10 });
      built.source = p.id;
    } else if (p.isBox && p.sourceMaterial !== 2) {
      const radius = p.id < 4 ? 0.006 : p.id === 4 ? 0.006 : p.size[1] < 0.02 ? 0.002 : p.size[0] > 0.8 ? 0.008 : 0.003;
      const size = p.size.map(snap);
      if (p.id === 4) size[2] -= 0.002;
      const built = soft(mat, ...p.center.map(snap), ...size, radius);
      built.source = p.id;
    } else sourceGeometry(p, mat);
  }

  // Preserve all four original 45 mm posts and 85 mm rubber feet. Add sole
  // mould lines and mounting screws without reducing their thickness.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(footSeam, sx * 0.495, 0.016, sz * 0.27 + 0.0426, 0.070, 0.0015, 0.0004);
    label(screwMat, 28, sx * 0.495, 0.193, sz * 0.27 + 0.0228, 0.010, 0.010);
  }
  // End protectors retain the exact 650 mm footprint and let the printed face
  // sit just proud of its surface while remaining INSIDE the catalog bounds.
  for (const x of [-0.5375, 0.5375]) soft(frameMat, x, 0.25, 0, 0.025, 0.065, 0.65, 0.004);
  box(frameSeam, 0, 0.274, 0.32405, 1.025, 0.0017, 0.0003);
  for (const x of [-0.505, 0.505]) label(printOn(apron), 28, x, 0.247, 0.3248, 0.012, 0.012);
  title(variant - 1, 0, 0.248, 0.3248, 0.29, 0.031);

  if (variant === 1) {
    const housing = components[6], housingMat = originalMaterial(housing);
    const rearMat = printOn(housing);
    title(0, 0, 0.516, 0.0808, 0.40, 0.026);
    // Each button keeps its own green/grey cap. A matching stem joins the
    // originally raised button to the tabletop; the ivory mounting ring is flush.
    for (const p of components.filter((p) => p.sourceMaterial === 2 && p.size[0] > 0.04)) {
      disc(originalMaterial(p, 0.84), p.center[0], 0.303, p.center[2], 0.024, 0.016, 'y', 10);
      label(paper, 4 + Math.round((p.center[0] + 0.385) / 0.11), p.center[0], 0.2958, 0.165, 0.059, 0.029, 'up');
    }
    label(paper, 18, 0, 0.2960, 0.286, 0.15, 0.022, 'up');
    soft(housingMat, 0, 0.412, -0.200, 0.77, 0.158, 0.007, 0.004);
    label(rearMat, 29, 0, 0.429, -0.204, 0.25, 0.060, '-z');
    label(paper, 3, 0, 0.365, -0.2042, 0.13, 0.034, '-z');
    for (const x of [-0.355, 0.355]) for (const y of [0.352, 0.473]) label(rearMat, 28, x, y, -0.2042, 0.011, 0.011, '-z');
    // Side carry handles are attached at both ends, with the same grey as this
    // original's inactive button caps. No colour is taken from another variant.
    const inactive = components.find((p) => p.sourceMaterial === 2 && p.color[0] > 0.3 && p.color[0] < 0.4);
    const handleMat = originalMaterial(inactive, 0.9, 1);
    for (const side of [-1, 1]) {
      soft(handleMat, side * 0.495, 0.410, -0.060, 0.014, 0.016, 0.123, 0.004);
      for (const z of [-0.113, -0.007]) box(handleMat, side * 0.482, 0.410, z, 0.024, 0.016, 0.016);
      label(rearMat, 29, side * 0.4758, 0.482, -0.060, 0.14, 0.032, side > 0 ? '+x' : '-x');
    }
    // Small screws on the navy display bezels; the 10110010 geometry is untouched.
    const bezel = components[7];
    for (let i = 0; i < 8; i++) {
      // Thin navy backing joins the exact source numerals to their bezels.
      box(originalMaterial(bezel), -0.385 + i * 0.11, 0.415, 0.0935, 0.081, 0.156, 0.002);
      for (const y of [0.348, 0.483]) label(printOn(bezel), 28, -0.385 + i * 0.11, y, 0.0946, 0.006, 0.006);
    }
  } else if (variant === 2) {
    const panel = components[6], panelMat = originalMaterial(panel);
    const green = components[7], greenMat = originalMaterial(green);
    title(1, 0, 0.843, -0.1266, 0.40, 0.047);
    const panelEdge = originalMaterial(panel, 0.94);
    for (const x of [-0.419, 0.419]) soft(panelEdge, x, 0.605, -0.1270, 0.004, 0.557, 0.002, 0.0005);
    for (const y of [0.324, 0.887]) soft(panelEdge, 0, y, -0.1270, 0.832, 0.004, 0.002, 0.0005);
    for (const x of [-0.399, 0.399]) for (const y of [0.393, 0.865]) label(paper, 28, x, y, -0.1268, 0.012, 0.012);
    for (const y of [0.485, 0.715]) {
      for (const [dy, tile] of [[-0.026, 12], [0.026, 13]]) {
        label(paper, tile, -0.375, y + dy, -0.1266, 0.072, 0.025);
        soft(panelMat, -0.30, y + dy, -0.126, 0.065, 0.036, 0.008, 0.002);
        const input = components.find((p) => p.sourceMaterial === 2 && p.color[2] > 0.6);
        label(printOn(input), 28, -0.319, y + dy, -0.1024, 0.008, 0.008);
        // Insulated standoffs touch the source's brass wires and the board.
        disc(panelMat, -0.18, y + dy, -0.115, 0.007, 0.026, 'z', 8);
      }
      soft(greenMat, 0.012, y, -0.123, 0.080, 0.094, 0.012, 0.003);
      const wire = components.find((p) => p.sourceMaterial === 1 && p.color[0] > 0.6);
      disc(originalMaterial(wire), 0.074, y, -0.0997, 0.007, 0.024, 'x', 10);
      label(printOn(green), 15, 0.006, y, -0.0765, 0.047, 0.022);
      disc(greenMat, 0.300, y, -0.119, 0.029, 0.020, 'z', 12);
      label(paper, 14, 0.300, y - 0.061, -0.1266, 0.063, 0.025);
    }
    for (const p of components.filter((p) => p.sourceMaterial === 2 && p.center[2] > 0.15)) {
      disc(originalMaterial(p, 0.84), p.center[0], 0.303, p.center[2], 0.024, 0.016, 'y', 12);
    }
    label(paper, 18, -0.08, 0.2960, 0.272, 0.18, 0.027, 'up');
    for (const x of [-0.272, 0.272]) {
      for (const z of [-0.270, 0.009]) label(printOn(green), 28, x, 0.3657, z, 0.016, 0.016, 'up');
      box(originalMaterial(green, 0.84), x, 0.312, 0.0452, 0.125, 0.0015, 0.0006);
    }
    label(paper, 3, 0, 0.624, -0.1735, 0.22, 0.050, '-z');
    label(paper, 31, 0, 0.574, -0.1736, 0.14, 0.028, '-z');
    for (const x of [-0.272, 0.272]) {
      soft(footMat, x, 0.389, -0.1735, 0.040, 0.070, 0.004, 0.001);
      for (const y of [0.373, 0.410]) label(screwMat, 28, x, y, -0.1758, 0.010, 0.010, '-z');
    }
  } else {
    const plinth = components[6];
    // The four original red/orange/yellow/green drums keep their own pigments.
    const drums = components.filter((p) => p.sourceMaterial === 2 && p.size[0] > 0.13);
    for (let i = 0; i < drums.length; i++) {
      const p = drums[i], cap = originalMaterial(p, 0.93);
      for (const side of [-1, 1]) {
        disc(cap, p.center[0] + side * 0.069, p.center[1], 0, 0.086, 0.004, 'x', 16);
        label(printOn(p), 30, p.center[0] + side * 0.0711, p.center[1], 0, 0.120, 0.120, side > 0 ? '+x' : '-x');
        label(printOn(p), 28, p.center[0] + side * 0.0712, p.center[1], 0, 0.024, 0.024, side > 0 ? '+x' : '-x');
      }
      label(paper, 24 + i, p.center[0], 0.3858, 0.153, 0.073, 0.030, 'up');
    }
    for (const p of components.filter((p) => p.sourceMaterial === 0 && p.size[0] < 0.07 && p.center[2] > 0.1)) {
      if (Math.abs(p.center[0] + 0.1) < 0.001 || Math.abs(p.center[0] - 0.3) < 0.001) {
        box(originalMaterial(p), p.center[0], p.center[1], 0.1067, 0.055, 0.060, 0.001);
      }
    }
    box(originalMaterial(plinth, 0.88), 0, 0.310, 0.2003, 0.86, 0.0018, 0.0006);
    title(3, 0, 0.339, 0.2007, 0.27, 0.032);
    for (const x of [-0.425, 0.425]) label(printOn(plinth), 28, x, 0.341, 0.2006, 0.012, 0.012);
    title(2, 0, 0.340, -0.2007, 0.32, 0.040, '-z');
    label(paper, 31, 0, 0.2960, -0.257, 0.13, 0.025, 'up');
    // Bolted sockets under the original 16 mm drum supports.
    const shaft = components.find((p) => p.sourceMaterial === 1 && p.size[0] < 0.02);
    for (const x of [-0.3, -0.1, 0.1, 0.3]) disc(originalMaterial(shaft), x, 0.387, 0, 0.017, 0.004, 'y', 10);
  }

  const textures = await sharedTextures();
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000 || textures.length > 6) throw new Error(`${row.short}: budget exceeded (${points} points, ${textures.length} textures)`);
  return { materials, textures, bake: { strength: 0.075 } };
}

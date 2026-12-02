import { allParts, roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { readOriginal } from './_bundle-prp316-source.mjs';
import { sharedTextures, atlasUV, titleUV } from './_bundle-prp316-textures.mjs';

const snap = (n) => +n.toFixed(6);
const simple = { seg: 1, res: 10, uv: 0.22 };

export default async function make(row) {
  const variant = Number(row.short.slice(-3));
  const { components } = readOriginal(row.short);
  const materials = [], lookup = new Map();
  const material = (name, color, texture = 0, alpha) => {
    const key = `${texture}:${alpha || 'opaque'}:${color.join(',')}`;
    if (!lookup.has(key)) {
      lookup.set(key, materials.length); materials.push({ name, color, texture, ...(alpha ? { alpha } : {}) });
    }
    return lookup.get(key);
  };
  const originalMaterial = (p, scale = 1, texture = p.metallic > 0.3 ? 1 : 0) => material(
    `Source ${p.sourceMaterial} · ${p.color.slice(0, 3).map((n) => n.toFixed(4)).join('/')}`,
    p.color.map((v, k) => k === 3 ? 1 : v * scale * (p.metallic > 0.3 ? 1 - p.metallic : 1)), texture,
  );
  const foot = components[0], apron = components[4], top = components[5];
  const poles = components.filter((p) => p.sourceMaterial === 1 && !p.isBox && p.size[0] < 0.03);
  const globes = components.filter((p) => p.sourceMaterial === 2 && p.size[2] > 0.06 && p.size[0] > 0.06);
  const sun = globes.find((p) => p.center[0] < -0.4);
  const earth = globes.find((p) => p.size[0] > 0.13 && p.center[0] > -0.1);
  const moon = components.find((p) => p.sourceMaterial === 2 && p.size[1] > 0.06 && p.size[0] < 0.062);
  const paper = originalMaterial(top, 1, 2), titleMat = originalMaterial(top, 1, 3);
  const footMat = originalMaterial(foot), footSeam = originalMaterial(foot, 0.78);
  const frameMat = originalMaterial(apron), frameSeam = originalMaterial(apron, 0.84);
  const soft = (mat, x, y, z, w, h, d, r = 0.003) => roundedBox(mat, x, y, z, w, h, d, Math.min(r, w / 3, h / 3, d / 3), simple);
  const disc = (mat, x, y, z, radius, length, axis = 'y', seg = 12) => cylinder(mat, x, y, z, radius, length, { axis, seg, res: 10 });
  const label = (mat, tile, x, y, z, w, h, face = 'up') => atlasUV(decal(mat, x, y, z, w, h, face), tile);
  const sourceGeometry = (p, mat, smooth = false) => {
    const P = [], N = [], U = [], I = [], vertices = new Map();
    const radius = p.size.map((n) => n / 2);
    for (const index of p.indices) {
      const xyz = p.positions.slice(index * 3, index * 3 + 3);
      let normal = p.normals.slice(index * 3, index * 3 + 3);
      if (smooth) {
        normal = xyz.map((n, k) => (n - p.center[k]) / (radius[k] ** 2));
        const length = Math.hypot(...normal) || 1; normal = normal.map((n) => n / length);
      }
      const key = [...xyz, ...normal].map((n) => Math.round(n * 1e7)).join(',');
      if (!vertices.has(key)) {
        vertices.set(key, P.length / 3); P.push(...xyz); N.push(...normal);
        U.push(xyz[0] / 0.13, xyz[1] / 0.13);
      }
      I.push(vertices.get(key));
    }
    const part = { material: mat, positions: P, normals: N, uvs: U, indices: I, box: { min: [...p.min], max: [...p.max] }, source: p.id };
    allParts().push(part); return part;
  };

  for (const p of components) {
    // This is a lesson's shadow volume, not a glass furniture panel: retain its
    // original scalar opacity and complete source geometry so the Moon remains
    // visible. No alpha texture or substitute diagram is introduced.
    const mat = p.sourceMaterial === 3
      ? material('Source educational shadow volume · original 13% opacity', [...p.color.slice(0, 3), p.alpha], 0, 'blend')
      : originalMaterial(p);
    if (p.isBox) {
      const radius = p.id < 4 ? 0.006 : p.id === 4 ? 0.006 : p.id === 5 ? 0.002 : 0.003;
      const size = p.size.map(snap);
      if (p.id === 4) size[2] -= 0.002;
      const part = soft(mat, ...p.center.map(snap), ...size, radius); part.source = p.id;
    } else {
      const part = sourceGeometry(p, mat, p.sourceMaterial === 2 && p.size[1] > 0.02 && p.size[0] < 0.2);
      if (p.doubleSided) {
        // The writer has no doubleSided switch. The same source faces, reversed,
        // reproduce the original two-sided shadow volume without changing it.
        const indices = [];
        for (let i = 0; i < part.indices.length; i += 3) indices.push(part.indices[i], part.indices[i + 2], part.indices[i + 1]);
        allParts().push({
          material: mat, positions: [...part.positions], normals: part.normals.map((n) => -n),
          uvs: [...part.uvs], indices, box: { min: [...p.min], max: [...p.max] }, sourceBack: p.id,
        });
      }
    }
  }

  // A fine bed beneath the separate ivory top closes the original half-mm gap.
  box(frameSeam, 0, 0.2828, 0, 1.11, 0.0008, 0.61);
  // Rounded end protectors keep the exact original depth while allowing labels
  // to sit visibly above the broad front and rear faces, inside the footprint.
  for (const x of [-0.5575, 0.5575]) soft(frameMat, x, 0.25, 0, 0.035, 0.065, 0.65, 0.004);
  // Rubber sole mould lines, original full-width feet, and square-tube fixing heads.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 0.52, z = sz * 0.27;
    box(footSeam, x, 0.014, z + 0.0426, 0.069, 0.0018, 0.0004);
    box(footSeam, x + 0.0426, 0.014, z, 0.0004, 0.0018, 0.069);
    const leg = components.find((p) => p.sourceMaterial === 1 && p.isBox);
    label(originalMaterial(leg, 1, 2), 3, x, 0.195, z + 0.0226, 0.011, 0.011, '+z');
  }
  // The turquoise/green/blue apron remains on the same four faces.
  box(frameSeam, 0, 0.274, 0.3242, 1.08, 0.0015, 0.0003);
  box(frameSeam, 0, 0.274, -0.3242, 1.08, 0.0015, 0.0003);
  titleUV(decal(titleMat, 0, 0.249, 0.3248, 0.405, 0.044, '+z'), variant - 1);
  titleUV(decal(titleMat, 0, 0.249, -0.3248, 0.30, 0.038, '-z'), 3);
  for (const x of [-0.527, 0.527]) {
    label(paper, 3, x, 0.249, 0.3248, 0.011, 0.011, '+z');
    label(paper, 3, x, 0.249, -0.3248, 0.011, 0.011, '-z');
  }

  // Brass or grey sockets, fastening screws and lock collars attach to every
  // original 24 / 18 mm rod. The rods themselves retain their exact bounds.
  for (const p of poles) {
    const mat = originalMaterial(p), x = snap(p.center[0]), r = p.size[0] / 2;
    disc(mat, x, 0.299, 0, r + 0.010, 0.008, 'y', 12);
    disc(originalMaterial(p, 0.90), x, 0.306, 0, r + 0.004, 0.010, 'y', 12);
    const nearTop = snap(p.max[1] - (p.center[0] < -0.4 ? 0.081 : 0.006));
    disc(mat, x, nearTop, 0, r + 0.003, 0.012, 'y', 12);
    for (const sx of [-1, 1]) {
      label(paper, 3, x + sx * (r + 0.004), 0.3032, 0, 0.005, 0.005);
    }
    // Index marks are physical machining details, not replacement lesson arrows.
    for (const dx of [-0.004, 0, 0.004]) box(originalMaterial(p, 0.78), x + dx, nearTop, r + 0.0031, 0.0008, 0.007, 0.0003);
    // A small captive thumbscrew locks each globe's original support shaft.
    disc(mat, x, nearTop, r + 0.005, 0.0028, 0.006, 'z', 8);
    disc(mat, x, nearTop, r + 0.009, 0.005, 0.004, 'z', 10);
  }
  if (variant === 3) {
    const orbit = components.find((p) => p.sourceMaterial === 1 && p.size[0] > 0.5);
    const pole = poles.find((p) => p.size[1] > 0.3), brass = originalMaterial(orbit);
    // A tiny split clamp joins the unchanged source orbit ring to the existing
    // Moon post. It does not add spokes or alter the tilted turquoise lesson arm.
    disc(brass, snap(pole.center[0]), 0.535, 0, 0.0135, 0.014, 'y', 12);
    disc(brass, 0.272, 0.535, 0, 0.0055, 0.029, 'x', 10);
  }
  // Names sit in front of their own bodies, preserving each arrangement.
  for (const [p, tile, number] of [[sun, 0, 12], [earth, 1, variant === 1 ? 14 : 13], [moon, 2, variant === 1 ? 13 : 14]]) {
    const x = snap(p.center[0]);
    label(paper, tile, x, 0.2959, 0.114, 0.135, 0.074);
    label(paper, number, x, 0.2956, -0.044, 0.030, 0.024);
  }
  label(paper, variant + 3, -0.007, 0.2959, 0.222, 0.235, 0.089);
  label(paper, 10, 0.407, 0.2956, -0.239, 0.141, 0.055);
  label(paper, 7, -0.405, 0.2956, -0.243, 0.131, 0.059);
  label(originalMaterial(top, 1, 2), 11, -0.476, 0.2958, 0.240, 0.038, 0.013);
  // Delicate alignment graduations are confined to the tabletop, below the
  // original rays and ring; every source arrow and diagram vertex is retained.
  for (let i = 0; i < 6; i++) label(paper, 9, -0.375 + i * 0.15, 0.2956, 0.287, 0.150, 0.016);

  const textures = await sharedTextures();
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000 || textures.length > 6) throw new Error(`${row.short}: budget exceeded (${points} points, ${textures.length} textures)`);
  return { materials, textures, bake: { strength: 0.10 } };
}

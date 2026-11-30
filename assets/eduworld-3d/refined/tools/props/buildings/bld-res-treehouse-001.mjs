import { allParts, box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE, woodTexture, sidingTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';

// One raised cabin, its living tree, and the original little satellite tree deck.
// All dimensions are metres; the entrance remains on the middle of the +z edge.
export default async function make(row) {
  const textures = await Promise.all([
    woodTexture('oak', { size: 256, seed: 321, marks: false }),
    woodTexture('walnut', { size: 256, seed: 325, marks: false }),
    sidingTexture(PALETTE.sand, { size: 256, boards: 7, seed: 329 }),
    roofTexture(PALETTE.clay, { size: 256, rows: 7, seed: 331 }),
    glassTexture({ size: 128, tint: PALETTE.sky, curtain: PALETTE.ivory }),
    drawing(atlas(), 256, 256),
  ]);
  const materials = [];
  const color = (rgb) => [...rgb.map(v => v / 255), 1];
  const mat = (name, rgb, texture) => {
    materials.push({ name, ...(rgb ? { color: color(rgb) } : {}), ...(texture !== undefined ? { texture } : {}) });
    return materials.length - 1;
  };
  const OAK = mat('Honey oak with grain', null, 0);
  const BARK = mat('Living walnut bark', null, 1);
  const SIDING = mat('Sand painted timber siding', null, 2);
  const ROOF = mat('Muted terracotta shingles', null, 3);
  const GLASS = mat('Opaque reflected sky glass', null, 4);
  const ART = mat('Korean signs and reading room', null, 5);
  const CREAM = mat('Ivory window joinery', PALETTE.ivory);
  const SAGE = mat('Sage foliage with leafy grain', null, 5);
  const TEAL = mat('Deep teal foliage', PALETTE.teal);
  const DARK = mat('Charcoal ironwork', PALETTE.charcoal);
  const STONE = mat('Warm stone edging', PALETTE.warmGrey);
  const GRASS = mat('Soft sage lawn', PALETTE.sage);
  const CLAY = mat('Terracotta flowerpots', PALETTE.clay);
  const BRASS = mat('Brass fittings', PALETTE.brass);
  const PEACH = mat('Peach cushions and flowers', PALETTE.peach);
  const NAVY = mat('Navy utilities', PALETTE.navy);
  const STEEL = mat('Painted utility steel', PALETTE.steel);
  const BUTTER = mat('Warm porch light', PALETTE.butter);
  const LEAF = mat('Living green leaves', null, 5);
  const LEAF_DARK = mat('Canopy green leaf shadows', PALETTE.sage, 5);
  const LEAF_LIGHT = mat('Canopy sunlit sage leaves', PALETTE.ivory, 5);
  const BARREL_LID = mat('Dark sage rain barrel cover', PALETTE.sage.map(v => v * 0.65));
  const rounded = (m, x, y, z, w, h, d, r = 0.025) =>
    roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10, uv: 1.2 });
  const cyl = (m, x, y, z, r, h, options = {}) => {
    const p = cylinder(m, x, y, z, r, h, { seg: 10, res: 10, ...options });
    // Turn the same walnut grain along trunks and limbs rather than around them.
    if (m === BARK) for (let i = 0; i < p.uvs.length; i += 2) {
      [p.uvs[i], p.uvs[i + 1]] = [p.uvs[i + 1], p.uvs[i]];
    }
    return p;
  };
  const beam = (m, a, b, radius = 0.04, seg = 8) => {
    const delta = b.map((v, k) => v - a[k]), length = Math.hypot(...delta);
    const p = cyl(m, 0, 0, 0, radius, length, { seg });
    transform(p, { rotX: Math.acos(delta[1] / length) * 180 / Math.PI });
    transform(p, { rotY: Math.atan2(delta[0], delta[2]) * 180 / Math.PI, move: a.map((v, k) => (v + b[k]) / 2) });
    return p;
  };
  const art = (x, y, z, w, h, facing, rect) => {
    const p = decal(ART, x, y, z, w, h, facing);
    const [u, v, rw, rh] = rect.map(n => n / 256);
    p.uvs = [u, v + rh, u + rw, v + rh, u + rw, v, u, v];
    return p;
  };
  const leaf = (m, x, y, z, rx, ry, rz, seed = 0) => {
    const P = [], N = [], U = [], I = [], sides = 12, rings = 6;
    for (let j = 0; j <= rings; j++) {
      const t = Math.PI * j / rings;
      for (let i = 0; i <= sides; i++) {
        const a = 2 * Math.PI * i / sides;
        const wave = 1 + 0.065 * Math.sin(a * 3 + seed) * Math.sin(t);
        const dx = Math.sin(t) * Math.cos(a) * wave, dy = Math.cos(t), dz = Math.sin(t) * Math.sin(a) * wave;
        P.push(x + dx * rx, y + dy * ry, z + dz * rz);
        const n = [dx / rx, dy / ry, dz / rz], l = Math.hypot(...n);
        N.push(...n.map(v => v / l));
        // Leaf swatches share the sign atlas, keeping the six-texture budget.
        U.push((1 + i / sides * 62) / 256, (219 + j / rings * 36) / 256);
        if (i < sides && j < rings) {
          const k = j * (sides + 1) + i;
          I.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1);
        }
      }
    }
    const min = [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k)));
    const max = [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k)));
    allParts().push({ material: m, positions: P, normals: N, uvs: U, indices: I, box: { min, max } });
  };
  const pot = (x, bottom, z, scale = 1, flowers = false) => {
    cyl(CLAY, x, bottom + 0.13 * scale, z, 0.16 * scale, 0.26 * scale);
    cyl(CLAY, x, bottom + 0.25 * scale, z, 0.183 * scale, 0.055 * scale);
    cyl(BARK, x, bottom + 0.281 * scale, z, 0.15 * scale, 0.012 * scale);
    leaf(SAGE, x, bottom + 0.40 * scale, z, 0.23 * scale, 0.20 * scale, 0.21 * scale, x);
    if (flowers) for (const dx of [-0.10, 0.07]) {
      cyl(PEACH, x + dx * scale, bottom + 0.55 * scale, z + dx * 0.4, 0.075 * scale, 0.04 * scale, { seg: 6 });
    }
  };
  const window = (x, y, z, w, h, facing) => {
    const start = allParts().length;
    rounded(BARK, 0, 0, -0.022, w + 0.16, h + 0.16, 0.11);
    decal(GLASS, 0, 0, 0.039, w, h, '+z');
    // The lower half depicts the room beyond the opaque reflected glass.
    art(0, -h * 0.15, 0.041, w * 0.76, h * 0.54, '+z', [0, 154, 256, 62]);
    for (const s of [-1, 1]) {
      box(CREAM, s * (w / 2 + 0.019), 0, 0.062, 0.065, h + 0.12, 0.07);
      box(CREAM, 0, s * (h / 2 + 0.019), 0.062, w + 0.11, 0.065, 0.07);
    }
    box(CREAM, 0, 0, 0.070, 0.045, h, 0.065);
    box(CREAM, 0, 0.055, 0.070, w, 0.040, 0.065);
    rounded(OAK, 0, -h / 2 - 0.09, 0.105, w + 0.25, 0.09, 0.25);
    const angle = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
    for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
  };

  // The existing rectangular lawn plinth fixes the exact catalog footprint.
  rounded(STONE, 0, 0.07, 0, row.w, 0.14, row.d, 0.045);
  rounded(GRASS, 0, 0.19, 0, row.w - 0.20, 0.10, row.d - 0.20, 0.045);
  for (const x of [-0.47, 0, 0.47]) rounded(STONE, x, 0.258, 1.88, 0.39, 0.036, 0.34, 0.035);

  // A substantial living tree: flared roots, trunk, branches, and an exposed crown stump.
  const rootCollar = cyl(BARK, -0.76, 0.78, -0.16, 0.59, 1.08, { seg: 12 });
  for (let i = 0; i < rootCollar.positions.length; i += 3) {
    const widen = 1 + 0.43 * (1.32 - rootCollar.positions[i + 1]) / 1.08;
    rootCollar.positions[i] = -0.76 + (rootCollar.positions[i] + 0.76) * widen;
    rootCollar.positions[i + 2] = -0.16 + (rootCollar.positions[i + 2] + 0.16) * widen;
    if (Math.abs(rootCollar.normals[i + 1]) < 0.01) {
      const slope = 0.59 * 0.43 / 1.08, norm = Math.hypot(1, slope);
      rootCollar.normals[i] /= norm;
      rootCollar.normals[i + 1] = slope / norm;
      rootCollar.normals[i + 2] /= norm;
    }
  }
  transform(rootCollar, {}); // Refresh its bounds for the shade bake.
  cyl(BARK, -0.76, 2.61, -0.16, 0.43, 4.74, { seg: 12, uv: 1.3 });
  for (let i = 0; i < 5; i++) {
    const a = 2 * Math.PI * i / 5;
    beam(BARK, [-0.76, 1.20, -0.16], [-0.76 + Math.cos(a) * 0.96, 0.30, -0.16 + Math.sin(a) * 0.89], 0.20);
  }
  for (const x of [-1.66, 0.12]) beam(BARK, [-0.76, 0.74, -0.16], [x, 1.31, 0.95], 0.11);
  box(BARK, -0.76, 1.25, -0.16, 2.56, 0.20, 0.27);
  box(BARK, -0.76, 1.25, -0.16, 0.27, 0.20, 2.80);
  rounded(OAK, -0.76, 1.355, -0.05, 2.88, 0.15, 3.39, 0.035);
  // Deck seams are geometry, kept broad enough to read at street distance.
  for (let i = 0; i < 9; i++) box(BARK, -2.05 + i * 0.32, 1.432, 1.46, 0.012, 0.004, 0.43);

  // Original one-storey cabin and red gable, retaining the left offset and tall tree silhouette.
  box(SIDING, -0.76, 2.315, -0.12, 2.40, 1.77, 2.84, { uv: 1.6, res: 0.7 });
  for (const x of [-1.94, 0.42]) for (const z of [-1.52, 1.28]) box(OAK, x, 2.31, z, 0.11, 1.78, 0.10);
  box(BARK, -0.76, 1.49, -0.12, 2.44, 0.12, 2.88);
  prism(ROOF, SIDING, -0.76, 3.20, -0.12, 2.84, 3.20, 0.84, { ridge: 'z', slab: 0.085, res: 0.7, uv: 1.3 });
  for (const end of [-1, 1]) for (const s of [-1, 1]) {
    beam(OAK, [-0.76, 4.065, end * 1.60 - 0.12], [-0.76 + s * 1.42, 3.20, end * 1.60 - 0.12], 0.045);
  }
  box(ROOF, -0.76, 4.07, -0.12, 0.13, 0.09, 3.26);
  // The small front vestibule brings the real entrance onto x=0, z=+d/2.
  box(SIDING, 0, 2.29, 1.73, 0.93, 1.72, 1.00);
  box(OAK, 0, 1.37, 1.78, 1.17, 0.12, 1.00);
  rounded(BARK, 0, 2.25, 2.180, 0.85, 1.66, 0.09);
  rounded(CREAM, 0, 2.25, 2.224, 0.73, 1.56, 0.045);
  box(TEAL, 0, 2.25, 2.247, 0.61, 1.45, 0.020);
  decal(GLASS, 0, 2.52, 2.275, 0.45, 0.66, '+z');
  box(CREAM, 0, 2.52, 2.278, 0.035, 0.67, 0.004);
  box(CREAM, 0, 2.51, 2.278, 0.45, 0.035, 0.004);
  box(OAK, 0, 1.82, 2.278, 0.46, 0.25, 0.004);
  box(BRASS, 0.245, 2.18, 2.275, 0.045, 0.17, 0.010);
  prism(ROOF, SIDING, 0, 3.16, 1.72, 1.28, 1.08, 0.34, { ridge: 'z', slab: 0.065, res: 10, uv: 1.2 });
  rounded(BARK, 0, 3.185, 2.239, 1.52, 0.40, 0.07, 0.035);
  art(0, 3.185, 2.279, 1.43, 0.34, '+z', [0, 0, 256, 80]);
  // Vertical access stays within the footprint, as on the original raised treehouse.
  for (const x of [-0.36, 0.36]) box(OAK, x, 0.94, 2.20, 0.085, 1.40, 0.10);
  for (let i = 0; i < 5; i++) box(OAK, 0, 0.37 + i * 0.225, 2.20, 0.68, 0.065, 0.15);
  // Porch lamp, number plate, and letter slot.
  box(OAK, 0.49, 2.65, 2.19, 0.18, 0.38, 0.10);
  rounded(OAK, -0.51, 2.57, 2.207, 0.26, 0.21, 0.09, 0.018);
  box(DARK, 0.52, 2.75, 2.19, 0.09, 0.12, 0.14);
  rounded(BUTTER, 0.52, 2.63, 2.22, 0.15, 0.19, 0.11, 0.025);
  box(DARK, 0.52, 2.75, 2.20, 0.22, 0.035, 0.15);
  art(-0.51, 2.57, 2.255, 0.22, 0.17, '+z', [0, 84, 90, 62]);
  box(BRASS, 0, 1.90, 2.277, 0.19, 0.025, 0.004);

  // Retain a round front window; add larger inhabited side and rear windows.
  cyl(BARK, -1.38, 2.35, 1.329, 0.34, 0.10, { axis: 'z', seg: 12 });
  cyl(CREAM, -1.38, 2.35, 1.39, 0.285, 0.035, { axis: 'z', seg: 12 });
  cyl(GLASS, -1.38, 2.35, 1.414, 0.23, 0.017, { axis: 'z', seg: 12, uv: 0.46 });
  box(CREAM, -1.38, 2.35, 1.426, 0.034, 0.46, 0.025);
  box(CREAM, -1.38, 2.35, 1.426, 0.46, 0.034, 0.025);
  rounded(OAK, -1.38, 1.97, 1.41, 0.83, 0.085, 0.24);
  window(0.449, 2.37, -0.52, 1.06, 0.84, '+x');
  window(-0.77, 2.36, -1.549, 1.18, 0.84, '-z');
  window(-1.97, 2.35, -0.35, 1.02, 0.79, '-x');
  // Mint side awning and its timber brackets.
  const canopy = box(TEAL, 0.70, 2.94, -0.52, 0.56, 0.065, 1.29);
  transform(canopy, { rotZ: -9, about: [0.44, 2.94, -0.52] });
  for (const z of [-1.05, 0.01]) beam(OAK, [0.47, 2.66, z], [0.89, 2.88, z], 0.027);
  // A broad planted sill is visible from the street, above the little bridge.
  box(CLAY, 0.65, 1.74, -0.52, 0.28, 0.20, 0.92);
  box(BARK, 0.65, 1.844, -0.52, 0.22, 0.012, 0.84);
  for (const z of [-0.78, -0.27]) {
    box(DARK, 0.59, 1.62, z, 0.30, 0.06, 0.055);
    leaf(LEAF, 0.66, 1.92, z, 0.18, 0.16, 0.22, z);
    box(PEACH, 0.69, 2.04, z, 0.09, 0.065, 0.10);
  }

  // Gutters, connected downpipe, rear condenser on real brackets, and a roof vent.
  for (const x of [-2.17, 0.65]) box(TEAL, x, 3.16, -0.12, 0.09, 0.09, 3.22);
  cyl(TEAL, -1.90, 2.22, -1.65, 0.038, 1.82, { seg: 8 });
  beam(TEAL, [-2.17, 3.16, -1.65], [-1.90, 3.10, -1.65], 0.038);
  beam(TEAL, [-1.90, 1.32, -1.65], [-1.90, 0.93, -1.65], 0.038);
  beam(TEAL, [-1.90, 0.93, -1.65], [-1.83, 0.82, -1.84], 0.038);
  // A covered rain barrel makes the treehouse's water collection legible.
  cyl(TEAL, -1.78, 0.505, -1.91, 0.22, 0.53, { seg: 12 });
  for (const y of [0.31, 0.70]) cyl(DARK, -1.78, y, -1.91, 0.227, 0.025, { seg: 12 });
  cyl(BARREL_LID, -1.78, 0.79, -1.91, 0.24, 0.055, { seg: 12 });
  beam(BRASS, [-1.78, 0.39, -2.11], [-1.78, 0.39, -2.19], 0.024, 6);
  rounded(STEEL, 0.01, 1.86, -1.76, 0.62, 0.39, 0.33, 0.035);
  for (const x of [-0.22, 0.24]) {
    box(DARK, x, 1.64, -1.75, 0.045, 0.055, 0.37);
    box(DARK, x, 1.73, -1.56, 0.045, 0.22, 0.045);
  }
  cyl(DARK, -0.09, 1.88, -1.935, 0.135, 0.018, { axis: 'z', seg: 12 });
  for (const a of [0, 60, 120]) transform(box(STEEL, -0.09, 1.88, -1.948, 0.23, 0.020, 0.014), { rotZ: a, about: [-0.09, 1.88, -1.948] });
  for (let i = 0; i < 4; i++) box(DARK, 0.18, 1.77 + i * 0.055, -1.94, 0.13, 0.012, 0.012);
  cyl(STEEL, -1.64, 3.72, -0.83, 0.09, 0.36, { seg: 8 });
  cyl(TEAL, -1.64, 3.91, -0.83, 0.15, 0.07, { seg: 8 });

  // A short timber bridge to the original separate little tree platform.
  cyl(BARK, 1.61, 1.34, -0.22, 0.27, 2.20, { seg: 10 });
  cyl(OAK, 1.61, 1.355, -0.22, 0.65, 0.15, { seg: 12 });
  for (const z of [-0.44, 0]) box(BARK, 0.93, 1.31, z, 0.65, 0.09, 0.07);
  for (const x of [0.80, 1.00]) box(OAK, x, 1.39, -0.22, 0.17, 0.085, 0.62);
  for (const z of [-0.55, 0.11]) {
    for (const x of [0.68, 1.18]) box(OAK, x, 1.66, z, 0.055, 0.54, 0.055);
    beam(CREAM, [0.68, 1.89, z], [1.18, 1.89, z], 0.018, 6);
  }
  leaf(LEAF_DARK, 1.61, 2.49, -0.22, 0.61, 0.28, 0.58, 4);
  leaf(LEAF, 1.34, 2.66, -0.21, 0.38, 0.26, 0.40, 1);
  leaf(LEAF_LIGHT, 1.79, 2.67, -0.20, 0.39, 0.25, 0.38, 3);

  // Low rails leave the front doorway and ladder unobstructed.
  for (const x of [-2.12, -0.74]) {
    box(OAK, x, 1.76, 1.59, 0.075, 0.65, 0.075);
  }
  box(OAK, -1.43, 2.07, 1.59, 1.46, 0.075, 0.075);
  box(OAK, -1.43, 1.74, 1.59, 1.40, 0.050, 0.055);
  for (const x of [-1.89, -1.66, -1.43, -1.20, -0.97]) box(CREAM, x, 1.76, 1.59, 0.028, 0.57, 0.028);
  pot(-1.84, 1.43, 1.12, 0.72, true);
  pot(1.88, 0.24, 1.60, 0.95, true);

  // Ground-level bench, recycling bin, and the familiar little roofed mailbox.
  const benchStart = allParts().length;
  for (const x of [-1.92, -1.08]) for (const z of [0.93, 1.31]) box(DARK, x, 0.445, z, 0.065, 0.41, 0.065);
  for (const z of [0.94, 1.08, 1.22, 1.36]) box(OAK, -1.50, 0.67, z, 1.13, 0.07, 0.11);
  for (const x of [-1.96, -1.04]) box(DARK, x, 0.85, 0.91, 0.055, 0.62, 0.055);
  for (const y of [0.91, 1.08]) box(OAK, -1.50, y, 0.91, 1.14, 0.11, 0.055);
  for (const part of allParts().slice(benchStart)) transform(part, { move: [0, 0, 0.53] });
  rounded(NAVY, 1.97, 0.50, 0.70, 0.35, 0.52, 0.34, 0.035);
  rounded(TEAL, 1.97, 0.77, 0.70, 0.38, 0.065, 0.37, 0.025);
  art(1.97, 0.55, 0.877, 0.21, 0.19, '+z', [94, 84, 78, 62]);
  box(BARK, 1.36, 0.79, 1.58, 0.09, 1.10, 0.09);
  rounded(OAK, 1.36, 1.40, 1.58, 0.49, 0.42, 0.37, 0.025);
  prism(ROOF, SIDING, 1.36, 1.61, 1.58, 0.64, 0.52, 0.25, { ridge: 'z', slab: 0.055, res: 10 });
  box(DARK, 1.36, 1.48, 1.773, 0.28, 0.033, 0.014);
  art(1.36, 1.31, 1.774, 0.27, 0.13, '+z', [176, 84, 80, 62]);

  // Tiered broad foliage follows the original outline, with rounded overlapping leaf masses.
  // A visible brown neck and forks connect the crown to the tree through the cabin.
  beam(BARK, [-0.76, 4.12, -0.16], [-1.32, 4.48, 0.08], 0.10);
  beam(BARK, [-0.76, 4.12, -0.16], [-0.14, 4.49, -0.05], 0.10);
  leaf(LEAF_DARK, -0.76, 4.60, -0.16, 1.10, 0.36, 1.02, 2);
  leaf(LEAF, -1.48, 4.60, -0.28, 0.58, 0.38, 0.62, 4);
  leaf(LEAF, -0.08, 4.60, -0.29, 0.58, 0.39, 0.60, 2);
  leaf(LEAF_DARK, -0.77, 4.58, 0.55, 0.70, 0.34, 0.52, 1);
  leaf(LEAF, -0.85, 4.64, -0.88, 0.71, 0.35, 0.49, 3);
  leaf(LEAF, -0.83, 4.96, -0.19, 0.90, 0.39, 0.86, 1);
  leaf(LEAF_LIGHT, -1.30, 4.96, 0.23, 0.47, 0.31, 0.47, 2);
  leaf(LEAF_LIGHT, -0.26, 5.00, 0.06, 0.47, 0.35, 0.47, 3);
  leaf(LEAF_LIGHT, -0.76, 5.23, -0.18, 0.63, 0.25, 0.62, 4);
  cyl(BARK, -0.76, 5.07, -0.16, 0.32, 1.38, { seg: 12 });
  cyl(OAK, -0.76, 5.766, -0.16, 0.33, 0.025, { seg: 12 });
  // Original brass weather indicator; its top establishes the exact 5.92 m height.
  cyl(BRASS, -0.76, 5.835, -0.16, 0.019, 0.17, { seg: 6 });
  beam(BRASS, [-1.01, 5.85, -0.16], [-0.48, 5.85, -0.16], 0.018, 6);
  box(BRASS, -0.98, 5.85, -0.16, 0.10, 0.105, 0.025);

  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Treehouse exceeds its 10000-point budget: ${points}`);
  return { materials, textures, bake: { rays: 48, far: 0.8, strength: 0.40 } };
}

function atlas() {
  const hex = name => '#' + PALETTE[name].map(v => v.toString(16).padStart(2, '0')).join('');
  const p = Object.fromEntries(Object.keys(PALETTE).map(k => [k, hex(k)]));
  const forest = PALETTE.sage.map((v, k) => Math.round(v * [0.44, 0.68, 0.44][k]));
  const leaves = Array.from({ length: 4 }, (_, tile) =>
    [[9, 9, -28], [28, 5, 24], [48, 11, -35], [16, 28, 32], [39, 28, -25], [59, 33, 30]]
      .map(([x, y, angle], i) => `<g transform="translate(${tile * 64 + x} ${218 + y}) rotate(${angle})"><ellipse rx="9" ry="4.5" fill="${i % 2 ? p.sage : p.teal}" opacity="${i % 2 ? '.68' : '.34'}"/><path d="M-7 0H7" stroke="${p.sage}" stroke-width=".8" opacity=".55"/></g>`).join('')
  ).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
    <rect width="256" height="256" fill="${p.ivory}"/>
    <rect x="2" y="2" width="252" height="76" rx="10" fill="${p.cream}" stroke="${p.teal}" stroke-width="4"/>
    <text x="128" y="38" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="31" fill="${p.charcoal}">트리하우스</text>
    <text x="128" y="64" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${p.navy}">숲속 나무위의 집</text>
    <rect x="1" y="85" width="88" height="60" rx="8" fill="${p.navy}"/>
    <text x="45" y="126" text-anchor="middle" font-family="sans-serif" font-size="34" fill="${p.ivory}">12-3</text>
    <rect x="95" y="85" width="76" height="60" rx="6" fill="${p.cream}"/>
    <path d="M125 94l9 15-8-2-4 7-8-5 8-1z M149 123h-17l5-5-4-7 8-4-2 8z M111 129l8-14 2 7 8 0v9l-6-5-4 8z" fill="${p.teal}"/>
    <rect x="177" y="85" width="78" height="60" rx="5" fill="${p.cream}"/>
    <text x="216" y="125" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="${p.charcoal}">우편</text>
    <g transform="translate(0 154) scale(1 ${62 / 102}) translate(0 -154)">
    <rect x="0" y="154" width="256" height="102" fill="${p.sky}"/>
    <rect x="25" y="177" width="206" height="79" fill="${p.sand}"/>
    <path d="M0 154h40l-8 102H0z M256 154h-40l8 102h32z" fill="${p.ivory}"/>
    <path d="M35 156l-9 97 M20 156l-7 97 M236 156l8 97" stroke="${p.cream}" stroke-width="4"/>
    <rect x="53" y="190" width="80" height="6" rx="2" fill="${p.navy}"/>
    <rect x="56" y="171" width="10" height="19" fill="${p.teal}"/>
    <rect x="70" y="168" width="11" height="22" fill="${p.clay}"/>
    <rect x="85" y="173" width="9" height="17" fill="${p.lilac}"/>
    <rect x="97" y="166" width="12" height="24" fill="${p.navy}"/>
    <rect x="112" y="171" width="10" height="19" fill="${p.butter}"/>
    <rect x="145" y="204" width="61" height="34" rx="11" fill="${p.peach}"/>
    <rect x="140" y="218" width="72" height="27" rx="8" fill="${p.blush}"/>
    <rect x="156" y="206" width="18" height="15" rx="4" fill="${p.ivory}"/>
    <rect x="87" y="227" width="49" height="6" fill="${p.navy}"/>
    <path d="M98 233v17m28-17v17" stroke="${p.navy}" stroke-width="4"/>
    <rect x="55" y="224" width="16" height="18" rx="3" fill="${p.clay}"/>
    <path d="M63 225v-25m0 13l-11-10m11 16l12-12" stroke="${p.teal}" stroke-width="5"/>
    <path d="M35 159l150 95 M76 156l145 94" stroke="${p.white}" stroke-width="5" opacity=".25"/>
    </g>
    <rect x="0" y="218" width="256" height="38" fill="rgb(${forest})"/>
    ${leaves}
  </svg>`;
}

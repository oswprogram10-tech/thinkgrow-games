// Corner-sofa bundle: retain the original L layout, cushion counts and leg frames.
// Each colour below was read independently from that original GLB's COLOR_0
// accessor (the original material factors are white). Values are linear RGB.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, fabricTexture, woodTexture, labelTexture, drawing } from '../../style.mjs';

const LOOKS = {
  'interior-200-corner-sofa-001-v1': {
    seats: 2, frame: 'legs',
    cloth: [0.47353, 0.59720, 0.63760, 1],
    wood: [0.63076, 0.45641, 0.27468, 1],
    ivory: [0.83880, 0.78354, 0.66539, 1],
  },
  'interior-200-corner-sofa-003-v1': {
    seats: 4, frame: 'sled',
    cloth: [0.67244, 0.50289, 0.57112, 1],
    wood: [0.63076, 0.45641, 0.27468, 1],
    ivory: [0.83880, 0.78354, 0.66539, 1],
  },
  'interior-200-corner-sofa-002-v1': {
    seats: 3, frame: 'braced',
    cloth: [0.53328, 0.59720, 0.39157, 1],
    wood: [0.63076, 0.45641, 0.27468, 1],
    ivory: [0.83880, 0.78354, 0.66539, 1],
  },
};

const tint = (c, k = 1) => c.map((v, i) => i === 3 ? 1 : Math.min(1, v * k));
const linear = c => [...c.map(v => {
  v /= 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}), 1];

// A low-sided tube following a rounded rectangle. The seam's hollow bounding
// box must not act as a solid occluder; surface details are excluded from AO
// blockers, just like decals. The actual GLB bounds are checked after export.
function welt(mat, center, width, height, corner, plane = 'xz', radius = 0.0026) {
  const path = [];
  for (const [x, y, start] of [
    [width / 2 - corner, height / 2 - corner, 0],
    [-width / 2 + corner, height / 2 - corner, 90],
    [-width / 2 + corner, -height / 2 + corner, 180],
    [width / 2 - corner, -height / 2 + corner, 270],
  ]) {
    for (let i = 0; i <= 3; i++) {
      const a = (start + i * 30) * Math.PI / 180;
      path.push([x + Math.cos(a) * corner, y + Math.sin(a) * corner]);
    }
  }
  const P = [], N = [], U = [], I = [], sides = 5;
  const place = (a, b, depth) => plane === 'xz' ? [a, depth, b]
    : plane === 'xy' ? [a, b, depth] : [depth, b, a];
  for (let i = 0; i <= path.length; i++) {
    const p = path[i % path.length], prev = path[(i + path.length - 1) % path.length], next = path[(i + 1) % path.length];
    const dx = next[0] - prev[0], dy = next[1] - prev[1], length = Math.hypot(dx, dy);
    for (let j = 0; j < sides; j++) {
      const a = j * Math.PI * 2 / sides, ca = Math.cos(a), sa = Math.sin(a);
      const normal = place(dy / length * ca, -dx / length * ca, sa);
      const at = place(p[0], p[1], 0);
      P.push(...at.map((v, k) => v + center[k] + normal[k] * radius));
      N.push(...normal); U.push(i / path.length, j / sides);
    }
  }
  for (let i = 0; i < path.length; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = i * sides + (j + 1) % sides;
    const c = b + sides, d = a + sides;
    const ab = [0, 1, 2].map(k => P[b * 3 + k] - P[a * 3 + k]);
    const ac = [0, 1, 2].map(k => P[c * 3 + k] - P[a * 3 + k]);
    const cross = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    const outward = cross.reduce((sum, v, k) => sum + v * N[a * 3 + k], 0) >= 0;
    I.push(...(outward ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
  }
  const min = [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k)));
  const part = { material: mat, positions: P, normals: N, uvs: U, indices: I, box: { min, max }, decal: true };
  allParts().push(part);
  return part;
}

export default async function make(row) {
  const look = LOOKS[row.short];
  if (!look) throw new Error(`Unknown prp126 sofa: ${row.short}`);
  const sx = row.w / 2.34, sz = row.d / 1.32;
  const WOOD = 0, FABRIC = 1, IVORY = 2, SEAM = 3, ARMSEAM = 4;
  const PLUG = 5, RUBBER = 6, METAL = 7, LABEL = 8, PILLOW = 9, STITCH = 10, EMBROIDERY = 11;
  const fine = { seg: 1, res: 4, uv: 0.65 };
  const soft = { seg: 2, res: 4, uv: 0.65 };
  const rb = (mat, x, y, z, w, h, d, r, opts = fine) => roundedBox(mat, x * sx, y, z * sz, w * sx, h, d * sz, r, opts);
  const bx = (mat, x, y, z, w, h, d) => box(mat, x * sx, y, z * sz, w * sx, h, d * sz, { uv: 0.65 });
  const seam = (mat, x, y, z, w, h, plane, r = 0.025, tube = 0.0026) =>
    welt(mat, [x * sx, y, z * sz], w * (plane === 'yz' ? sz : sx), h * (plane === 'xz' ? sz : 1), r, plane, tube);
  const plug = (x, y, z, axis = 'z') => cylinder(PLUG, x * sx, y, z * sz, 0.0065, 0.0025, { axis, seg: 6, res: 2 });

  // Two original warm-wood plinths; the right-hand return faces the same +z.
  rb(WOOD, -0.33, 0.28, -0.265, 1.65, 0.20, 0.78, 0.022, soft);
  // Three millimetres of upholstery overhang leave room for flush front joinery.
  rb(WOOD, 0.77, 0.28, 0.0835, 0.72, 0.20, 1.147, 0.022, soft);
  // Fine routed apron reveals, with a narrow original-wood edge above them.
  bx(PLUG, -0.33, 0.225, 0.1255, 1.55, 0.004, 0.0018);
  bx(PLUG, 0.77, 0.225, 0.6600 - 0.001, 0.62, 0.004, 0.0018);
  bx(WOOD, -0.33, 0.361, 0.126, 1.53, 0.010, 0.004);
  bx(WOOD, 0.77, 0.361, 0.657, 0.61, 0.010, 0.004);

  // Ivory armrests remain ivory, including their softly padded top surface.
  for (const x of [-1.105, 0.445]) {
    rb(IVORY, x, 0.50, -0.265, 0.13, 0.34, 0.78, 0.018, soft);
    seam(ARMSEAM, x, 0.668, -0.265, 0.088, 0.696, 'xz', 0.025, 0.0020);
    plug(x, 0.363, 0.1265);
  }

  // Continuous upholstered back and the tall upholstered outer chaise side.
  rb(FABRIC, -0.33, 0.66, -0.585, 1.65, 0.52, 0.15, 0.030, { ...soft, res: 0.44 });
  rb(FABRIC, 1.10, 0.66, 0.085, 0.14, 0.55, 1.15, 0.029, { ...soft, res: 0.44 });
  seam(SEAM, -0.33, 0.66, -0.5075, 1.565, 0.446, 'xy', 0.026);
  seam(SEAM, -0.33, 0.66, -0.6570, 1.618, 0.488, 'xy', 0.026);
  seam(SEAM, 1.0275, 0.66, 0.085, 1.063, 0.475, 'yz', 0.026);
  seam(SEAM, 1.1670, 0.66, 0.085, 1.116, 0.516, 'yz', 0.026);

  // Preserve 2 / 4 / 3 separate main seat pads and the full-length return pad.
  const step = 1.65 / look.seats;
  for (let i = 0; i < look.seats; i++) {
    const x = -1.155 + step * (i + 0.5), width = step - 0.025;
    rb(FABRIC, x, 0.40, -0.25, width, 0.12, 0.72, 0.033, soft);
    seam(SEAM, x, 0.455, -0.25, width - 0.032, 0.688, 'xz', 0.037, 0.0030);
    // A tailored channel follows each seat division without splitting the back.
    if (i > 0) {
      const stitches = decal(STITCH, (-1.155 + step * i) * sx, 0.687, -0.5075 * sz, 0.012, 0.365, '+z');
      stitches.uvs = [0, 1, 0.25, 1, 0.25, 0, 0, 0];
    }
  }
  rb(FABRIC, 0.77, 0.40, 0.10, 0.695, 0.12, 1.09, 0.033, soft);
  seam(SEAM, 0.77, 0.455, 0.10, 0.663, 1.058, 'xz', 0.037, 0.0030);
  // Concealed zipper, small pull and a woven care tab on the return cushion.
  bx(SEAM, 0.77, 0.379, 0.646, 0.23, 0.004, 0.0018);
  rb(METAL, 0.886, 0.375, 0.6475, 0.011, 0.014, 0.0025, 0.002);
  rb(IVORY, 0.455, 0.388, 0.648, 0.036, 0.026, 0.0025, 0.001);

  // Underframes follow the individual originals: posts, sleds, or braced posts.
  const modules = [
    { cx: -0.33, cz: -0.265, w: 1.65, d: 0.78 },
    { cx: 0.77, cz: 0.085, w: 0.72, d: 1.15 },
  ];
  for (const m of modules) {
    if (look.frame === 'sled') {
      for (const side of [-1, 1]) {
        const x = m.cx + side * (m.w / 2 - 0.09);
        rb(WOOD, x, 0.104, m.cz, 0.055, 0.192, m.d - 0.08, 0.010);
        for (const end of [-1, 1]) bx(RUBBER, x, 0.004, m.cz + end * (m.d / 2 - 0.09), 0.045, 0.008, 0.060);
        plug(x, 0.137, m.cz + (m.d / 2 - 0.039));
      }
      rb(WOOD, m.cx, 0.136, m.cz - m.d * 0.37, m.w - 0.16, 0.065, 0.040, 0.008);
    } else {
      const inset = look.frame === 'braced' ? 0.08 : 0.07;
      for (const side of [-1, 1]) {
        const x = m.cx + side * (m.w / 2 - inset);
        for (const end of [-1, 1]) {
          const z = m.cz + end * (m.d / 2 - inset);
          rb(WOOD, x, 0.104, z, 0.045, 0.192, 0.045, 0.006);
          bx(RUBBER, x, 0.004, z, 0.042, 0.008, 0.042);
        }
        if (look.frame === 'braced') rb(WOOD, x, 0.130, m.cz, 0.045, 0.035, m.d - 0.10, 0.007);
      }
      if (look.frame === 'braced') rb(WOOD, m.cx, 0.136, m.cz - m.d * 0.33, m.w - 0.16, 0.055, 0.040, 0.008);
    }
    // Flush wooden joinery plugs on each apron, not contrasting metal hardware.
    for (const side of [-1, 1]) plug(m.cx + side * (m.w / 2 - 0.09), 0.28, m.cz + m.d / 2 + (m.cz < 0 ? 0.0018 : -0.0018));
  }

  // One small loose pillow, in the variant's own upholstery hue.
  const px = look.seats === 4 ? -0.875 : -0.85, py = 0.624, pz = -0.377;
  const pillow = rb(PILLOW, px, py, pz, 0.310, 0.315, 0.105, 0.045, soft);
  transform(pillow, { rotX: -12, rotZ: look.seats === 4 ? -8 : 7, about: [px * sx, py, pz * sz] });
  const pillowWelt = seam(SEAM, px, py, pz + 0.050, 0.267, 0.273, 'xy', 0.043, 0.0026);
  transform(pillowWelt, { rotX: -12, rotZ: look.seats === 4 ? -8 : 7, about: [px * sx, py, pz * sz] });
  const embroidery = decal(EMBROIDERY, px * sx, py + 0.007, (pz + 0.054) * sz, 0.120 * sx, 0.135, '+z');
  embroidery.uvs = [0.25, 1, 1, 1, 1, 0, 0.25, 0];
  transform(embroidery, { rotX: -12, rotZ: look.seats === 4 ? -8 : 7, about: [px * sx, py, pz * sz] });

  // A modest library-lounge badge, repeated texture across all three variants.
  decal(LABEL, -0.765 * sx, 0.284, 0.127 * sz, 0.202 * sx, 0.073, '+z');

  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`prp126 point budget exceeded: ${points}`);
  return {
    materials: [
      { name: 'Original warm tan wood · fine grain', color: tint(look.wood, 1.025), texture: 1 },
      { name: 'Original variant upholstery · woven', color: tint(look.cloth, 1.055), texture: 0 },
      { name: 'Original ivory arm upholstery', color: tint(look.ivory, 1.055), texture: 0 },
      { name: 'Matching upholstery welt and stitching', color: tint(look.cloth, 0.77) },
      { name: 'Ivory arm top stitching', color: tint(look.ivory, 0.84) },
      { name: 'Wood joinery and routed reveals', color: tint(look.wood, 0.76) },
      { name: 'Non-marking foot glides', color: linear(PALETTE.charcoal) },
      { name: 'Small zipper pull', color: linear(PALETTE.brass) },
      { name: 'Woven library lounge badge', texture: 2 },
      { name: 'Loose pillow · matching original hue', color: tint(look.cloth, 1.095), texture: 0 },
      { name: 'Twin needle channel stitches', color: tint(look.cloth, 1.055), texture: 3 },
      { name: 'Tone on tone leaf embroidery', color: tint(look.cloth, 1.095), texture: 3 },
    ],
    textures: [
      // 256 samples resolve the recipe's 64-thread weave; 128 aliases it away.
      await fabricTexture([250, 250, 250], { size: 256, seed: 126 }),
      await woodTexture({ base: [255, 255, 255], grain: 0.025 }, { size: 128, seed: 126, marks: false }),
      await labelTexture([{ text: '도서 쉼터', size: 42 }, { text: '편히 쉬어요', size: 26 }], {
        width: 320, height: 128, paper: '#ece5d5', border: '#d0b48f', radius: 12, out: [256, 104],
      }),
      await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#fafafa"/><path d="M22 0V256M42 0V256" fill="none" stroke="#b0b0b0" stroke-width="5" stroke-dasharray="4 8"/><g fill="none" stroke="#b8b8b8" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"><path d="M129 198Q151 140 188 66M151 151Q111 148 114 112Q150 115 159 136M166 119Q198 121 208 90Q176 87 166 119M178 94Q148 89 154 63Q180 65 184 81"/><path d="M116 215Q158 224 202 211" stroke-dasharray="3 7"/></g></svg>', 256, 256),
    ],
    bake: { strength: 0.22, far: 0.18 },
  };
}

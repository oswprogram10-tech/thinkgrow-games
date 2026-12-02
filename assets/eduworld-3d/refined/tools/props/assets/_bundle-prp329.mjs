// Prism-and-light classroom demonstration tables. Geometry, lesson colours, and part placement follow each source GLB.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const rgb = (c) => [...c.map((v) => v / 255), 1];
const spectrum = [
  [204, 39, 30], [212, 96, 35], [229, 149, 28],
  [55, 121, 80], [23, 88, 161], [104, 73, 144],
];
const stripeZ = [-0.17, -0.102, -0.034, 0.034, 0.102, 0.17];

function beam(material, x0, z0, x1, z1, y, width = 0.008) {
  const dx = x1 - x0, dz = z1 - z0;
  const length = Math.hypot(dx, dz), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const part = roundedBox(material, cx, y, cz, length, width, width, width * 0.36, { seg: 1, res: 0.25 });
  transform(part, { rotY: -Math.atan2(dz, dx) * 180 / Math.PI, about: [cx, y, cz] });
}

function screw(material, x, y, z, face = 'up', radius = 0.006) {
  if (face === 'up') cylinder(material, x, y, z, radius, 0.002, { axis: 'y', seg: 8, res: 0.2 });
  else if (face === 'x') cylinder(material, x, y, z, radius, 0.002, { axis: 'x', seg: 8, res: 0.2 });
  else cylinder(material, x, y, z, radius, 0.002, { axis: 'z', seg: 8, res: 0.2 });
}

function glassBlock(materials, bounds) {
  const [x0, x1, y0, y1, z0, z1] = bounds;
  const x = (x0 + x1) / 2, y = (y0 + y1) / 2, z = (z0 + z1) / 2;
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  // Pale acrylic corner rails preserve the source prism's bounds while leaving its lesson visible through the body.
  const t = 0.012;
  for (const yy of [y0 + t / 2, y1 - t / 2]) for (const zz of [z0 + t / 2, z1 - t / 2]) {
    box(materials.glassEdge, x, yy, zz, w, t, t);
  }
  for (const xx of [x0 + t / 2, x1 - t / 2]) for (const yy of [y0 + t / 2, y1 - t / 2]) {
    box(materials.glassEdge, xx, yy, z, t, t, d);
  }
  for (const xx of [x0 + t / 2, x1 - t / 2]) for (const zz of [z0 + t / 2, z1 - t / 2]) {
    box(materials.glassEdge, xx, y, zz, t, h, t);
  }
  // Small opaque pale-blue upper/lower windows cue acrylic faces but leave the central lesson path unobstructed.
  for (const xx of [x0 + 0.0015, x1 - 0.0015]) for (const yy of [y0 + 0.043, y1 - 0.043]) {
    box(materials.glassFace, xx, yy, z, 0.003, 0.05, d - 0.018);
  }
  // A fine diagonal highlight cues the source's polished acrylic surface without hiding the prism contents.
  const streak = box(materials.glassEdge, x, y + h * 0.02, z, w * 0.9, 0.003, d * 0.52, { res: 0.25 });
  transform(streak, { rotY: -11, about: [x, y + h * 0.02, z] });
}

async function makeScene(row, kind) {
  const W = row.w, D = row.d, H = row.h;
  const edgeColor = kind === '001' ? [42, 154, 159] : kind === '003' ? [23, 88, 161] : [55, 121, 80];
  const material = {
    top: 0, edge: 1, frame: 2, foot: 3, brass: 4, beam: 5, panel: 6,
    glassFace: 7, glassEdge: 8, block: 9, slit: 10, label: 11,
  };
  const materials = [
    { name: 'Original warm ivory tabletop', color: rgb([255, 239, 188]) },
    { name: 'Original variant-colour edge', color: rgb(edgeColor) },
    { name: 'Original deep navy frame', color: rgb([9, 18, 32]) },
    { name: 'Original near-black feet', color: rgb([10, 14, 17]) },
    // Source fitting material has metallicFactor 0.48. With the non-metallic writer, keep its gold readable by scaling accordingly.
    { name: 'Darkened original brass', color: rgb([120, 82, 27]) },
    { name: 'Original cream light ray', color: rgb([255, 239, 188]) },
    { name: 'Original warm ivory instrument board', color: rgb([231, 220, 194]) },
    { name: 'Original pale acrylic face', color: rgb([201, 211, 204]) },
    { name: 'Original pale acrylic edge', color: rgb([188, 208, 208]) },
    { name: 'Original blue slit housing', color: rgb([23, 88, 161]) },
    { name: 'Original cream slit', color: rgb([255, 239, 188]) },
    { name: 'Printed Korean study labels', texture: 0 },
    ...spectrum.map((c, i) => ({ name: `Original spectrum band ${i + 1}`, color: rgb(c) })),
  ];
  const MAT = { ...material, red: 12, orange: 13, yellow: 14, green: 15, blue: 16, violet: 17 };
  const rayMats = [MAT.red, MAT.orange, MAT.yellow, MAT.green, MAT.blue, MAT.violet];
  const partsOpt = { seg: 1, res: 0.5 };
  const detailOpt = { seg: 1, res: 0.5 };

  // The 6.5 cm coloured apron and thin warm-ivory top preserve the source's clear, tiered tabletop profile.
  roundedBox(MAT.edge, 0, 0.44, 0, W, 0.065, D, 0.012, partsOpt);
  roundedBox(MAT.top, 0, 0.479, 0, W - 0.025, 0.012, D - 0.025, 0.005, { seg: 1, res: 0.5 });
  // Original four square legs, four broad ground shoes, and the small dark crossbar under the tabletop.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 0.47, z = sz * 0.255;
    roundedBox(MAT.frame, x, 0.225, z, 0.045, 0.37, 0.045, 0.008, detailOpt);
    roundedBox(MAT.foot, x, 0.0275, z, 0.085, 0.055, 0.085, 0.008, detailOpt);
    // Two tiny rivets make each shoe read as a fitted rubber foot rather than a loose block.
    screw(MAT.frame, x, 0.056, z, 'z', 0.004);
  }
  roundedBox(MAT.frame, 0, 0.405, -0.08, 0.14, 0.025, 0.16, 0.004, detailOpt);
  // Fine top edge band and evenly spaced fixing heads, all kept within the original tabletop outline.
  for (const x of [-0.47, 0.47]) for (const z of [-0.27, 0.27]) screw(MAT.brass, x, 0.485, z, 'up', 0.0055);
  for (const sx of [-1, 1]) for (const z of [-0.12, 0.12]) {
    roundedBox(MAT.edge, sx * (W / 2 - 0.008), 0.441, z, 0.004, 0.037, 0.005, 0.0015, { seg: 1, res: 0.2 });
  }

  // The source's left-hand navy lamp housing, brass collar, and straight cream beam are kept on the same end.
  roundedBox(MAT.frame, -0.43, 0.605, 0, 0.14, 0.24, 0.16, 0.009, { seg: 1, res: 0.5 });
  roundedBox(MAT.frame, -0.43, 0.605, 0.082, 0.092, 0.16, 0.003, 0.002, { seg: 1, res: 0.12 });
  for (let i = 0; i < 5; i++) roundedBox(MAT.foot, -0.43, 0.55 + i * 0.022, 0.084, 0.055, 0.003, 0.002, 0.001, { seg: 1, res: 0.2 });
  cylinder(MAT.brass, -0.335, 0.625, 0, 0.035, 0.05, { axis: 'x', seg: 12, bevel: 0.003, res: 0.12 });
  cylinder(MAT.brass, -0.305, 0.625, 0, 0.022, 0.012, { axis: 'x', seg: 12, bevel: 0.002, res: 0.1 });
  cylinder(MAT.beam, -0.215, 0.625, 0, 0.0055, 0.19, { axis: 'x', seg: 8, res: 0.2 });
  // Tiny housing details: a warm indicator, an inset control, and corner fasteners.
  cylinder(MAT.brass, -0.43, 0.535, 0.082, 0.008, 0.003, { axis: 'z', seg: 8, res: 0.2 });
  cylinder(MAT.beam, -0.43, 0.535, 0.084, 0.0038, 0.002, { axis: 'z', seg: 8, res: 0.2 });
  for (const y of [0.5, 0.71]) screw(MAT.brass, -0.43, y, 0.082, 'z', 0.0045);

  let prismBounds;
  if (kind === '003') {
    // Slit spectrometer: source's blue housing stays opaque blue, with its narrow cream aperture in place.
    roundedBox(MAT.block, 0, 0.625, 0, 0.16, 0.28, 0.19, 0.012, { seg: 1, res: 0.5 });
    roundedBox(MAT.slit, -0.079, 0.625, 0, 0.004, 0.11, 0.013, 0.0015, { seg: 1, res: 0.5 });
    // The incoming beam terminates at the slit; the spectrum fans from the housing's far face.
    beam(MAT.beam, -0.31, 0, -0.082, 0, 0.625, 0.007);
    for (let i = 0; i < 6; i++) beam(rayMats[i], 0.081, 0, 0.32, stripeZ[i], 0.625, 0.0075);
    // Original cream receiver panel; the six saturated bands remain in their exact order on both faces.
    roundedBox(MAT.panel, 0.38, 0.625, 0, 0.045, 0.28, 0.46, 0.008, { seg: 1, res: 0.5 });
    for (let i = 0; i < 6; i++) for (const x of [0.428, 0.472]) {
      roundedBox(rayMats[i], x, 0.625, stripeZ[i], 0.012, 0.19, 0.04, 0.0025, { seg: 1, res: 0.5 });
    }
    // Slit scale marks follow the source's small vertical index window.
    for (let i = 0; i < 5; i++) roundedBox(MAT.panel, 0.0825, 0.575 + i * 0.024, 0.019, 0.002, 0.002, 0.018, 0.0008, { seg: 1, res: 0.2 });
  } else {
    prismBounds = [-0.1546, 0.0741, 0.4821, 0.7799, -0.125, 0.145];
    glassBlock(MAT, prismBounds);
    if (kind === '001') {
      for (let i = 0; i < 6; i++) beam(rayMats[i], 0.09, 0, 0.35, stripeZ[i], 0.625, 0.0075);
      // The single-prism model's original warm-ivory spectrum display plate.
      roundedBox(MAT.panel, 0.45, 0.655, 0, 0.035, 0.34, 0.42, 0.007, { seg: 1, res: 0.5 });
      for (let i = 0; i < 6; i++) for (const x of [0.428, 0.472]) {
        roundedBox(rayMats[i], x, 0.635, stripeZ[i], 0.012, 0.23, 0.04, 0.0025, { seg: 1, res: 0.5 });
      }
      for (const y of [0.51, 0.8]) for (const z of [-0.19, 0.19]) screw(MAT.brass, 0.428, y, z, 'x', 0.0045);
      decal(MAT.label, 0.45, 0.79, 0.211, 0.14, 0.035, '+z');
    } else {
      // Two original acrylic prisms, with the six-colour fan between them and the short recombined output ray.
      const second = [0.2057, 0.4347, 0.4821, 0.7799, -0.145, 0.145];
      glassBlock(MAT, second);
      for (let i = 0; i < 6; i++) beam(rayMats[i], 0.045, 0, 0.32, stripeZ[i] * 0.8, 0.625, 0.0075);
      cylinder(MAT.beam, 0.405, 0.625, 0, 0.0055, 0.17, { axis: 'x', seg: 8, res: 0.2 });
      for (const b of [prismBounds, second]) {
        const cx = (b[0] + b[1]) / 2;
        for (const y of [0.5, 0.75]) for (const z of [b[4] + 0.025, b[5] - 0.025]) screw(MAT.brass, cx, y, z, 'x', 0.0035);
      }
    }
  }

  // Practical Korean lab labels and small printed bench ID; the original warm ivory stays the label ground.
  decal(MAT.label, 0.31, 0.486, 0.215, 0.2, 0.052, 'up');
  const label = await labelTexture([{ text: kind === '003' ? '빛의 슬릿' : kind === '002' ? '빛의 재결합' : '빛의 분광', size: 34, color: '#263344' }], { paper: '#fff0bc', border: '#bd7726', width: 320, height: 112, out: [256, 96] });
  return { materials, textures: [label], bake: { strength: 0.12 } };
}

export default async function make(row) {
  const kind = row.short?.match(/-(001|002|003)$/)?.[1] ?? row.id?.match(/-(001|002|003)$/)?.[1];
  if (!kind) throw new Error(`Unsupported prism optics asset: ${row.short ?? row.id}`);
  return makeScene(row, kind);
}

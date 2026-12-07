import { roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE as P, fabricTexture, labelTexture } from '../../style.mjs';

// Sampled independently from each original's COLOR_0: cushion, teal supports, and tan stripe parts.
const SOURCE = {
  'interior-200-ottoman-001-v1': { top: [121 / 255, 152 / 255, 163 / 255, 1] },
  'interior-200-ottoman-003-v1': { top: [171 / 255, 128 / 255, 146 / 255, 1] },
  'interior-200-ottoman-002-v1': { top: [136 / 255, 152 / 255, 100 / 255, 1] },
};
const FRAME = [92 / 255, 118 / 255, 124 / 255, 1];
const TAN = [214 / 255, 200 / 255, 170 / 255, 1];
const shade = (c, k) => c.map((v, i) => i === 3 ? v : v * k);
const rb = (m, x, y, z, w, h, d, r = .004, res = .55) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res, uv: .34 });

function supports(row, variant) {
  const baseW = row.w * (variant === 3 ? .80 : variant === 2 ? .81 : .84);
  const baseD = row.d * (variant === 3 ? .824 : variant === 2 ? .79 : .80);
  if (variant === 3) {
    const panelW = .042, panelD = baseD * .92;
    for (const side of [-1, 1]) rb(2, side * (baseW / 2 - panelW / 2), .11, 0, panelW, .22, panelD, .006, .45);
    const railW = baseW - panelW, railD = .032;
    for (const side of [-1, 1]) rb(2, 0, .17, side * (baseD / 2 - railD / 2), railW, .06, railD, .004, .5);
    for (const x of [-baseW * .31, baseW * .31]) rb(2, x, .075, 0, .025, .15, baseD * .78, .004, .4);
    return { baseW, baseD, panelW, panelD };
  }

  const legW = variant === 2 ? .058 : .052, legD = variant === 2 ? .054 : .050;
  const xs = [-baseW / 2 + legW / 2, baseW / 2 - legW / 2];
  const zs = [-baseD / 2 + legD / 2, baseD / 2 - legD / 2];
  for (const x of xs) for (const z of zs) {
    rb(2, x, .11, z, legW, .22, legD, .005, .5);
    rb(3, x, .010, z, legW * .82, .020, legD * .82, .004, .45);
  }
  const railH = .060, railY = .170;
  for (const z of zs) rb(2, 0, railY, z, baseW - legW, railH, .030, .004, .5);
  for (const x of xs) rb(2, x, railY, 0, .030, railH, baseD - legD, .004, .5);
  if (variant === 2) {
    // The divided version has a central bearer and two short gussets under its upholstered top.
    rb(2, 0, .108, 0, .034, .216, baseD * .90, .004, .5);
    for (const side of [-1, 1]) rb(2, side * baseW * .22, .115, 0, .020, .17, baseD * .68, .003, .4);
  }
  return { baseW, baseD, legW, legD, xs, zs };
}

export async function makeOttoman(row) {
  const variant = row.short.endsWith('-003-v1') ? 3 : row.short.endsWith('-002-v1') ? 2 : 1;
  const source = SOURCE[row.short];
  if (!source) throw new Error(`Missing source colors for ${row.short}`);

  // The source's upholstery block runs from y=.20 to .40; its thin tan stripes rise to the catalog top.
  roundedBox(0, 0, .30, 0, row.w, .20, row.d, .015, { seg: 2, res: .75, uv: .34 });
  supports(row, variant);

  const count = variant === 3 ? 3 : variant === 2 ? 2 : 1;
  const centers = count === 1 ? [0] : count === 2 ? [-row.w * .11, row.w * .11] : [-row.w * .225, 0, row.w * .225];
  const stripeW = variant === 3 ? .016 : .018;
  for (const x of centers) roundedBox(1, x, .402, 0, stripeW, .006, row.d * .74, .003, { seg: 1, res: .6, uv: .3 });

  // Front face piping stitches, corner fasteners, and a small Korean rest-room care plate.
  for (let i = 0; i < 19; i++) {
    const x = -row.w * .40 + i * row.w * .80 / 18;
    roundedBox(4, x, .224, row.d / 2 - .001, .008, .0016, .0018, .0007, { seg: 1, res: .5, uv: .3 });
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    cylinder(5, x * (row.w / 2 - .034), .392, z * (row.d / 2 - .034), .0045, .004, { axis: 'y', seg: 8, res: 1 });
  }
  const plateW = Math.min(.108, row.w * .18);
  roundedBox(1, 0, .283, row.d / 2 - .003, plateW, .044, .004, .003, { seg: 1, res: .4, uv: .3 });
  decal(6, 0, .283, row.d / 2 - .0008, plateW - .010, .035, '+z');
  // Fasteners on the support rails, flush rubber glides, and the source's teal frame stay visually distinct.
  const support = variant === 3 ? null : supports;
  void support;
  for (const x of [-row.w * .33, row.w * .33]) {
    cylinder(5, x, .166, row.d * .40, .004, .003, { axis: 'z', seg: 8, res: 1 });
  }

  const textures = [
    await fabricTexture([255, 255, 255], { seed: 125, size: 128 }),
    await labelTexture([{ text: '편안한 쉼', size: 48 }], { width: 256, height: 80, out: [256, 80], border: '#b9a98e', paper: '#fffaf0' }),
  ];
  const materials = [
    { name: 'Original cushion upholstery', color: source.top, texture: 0 },
    { name: 'Original warm tan stripe and care plate', color: TAN },
    { name: 'Original teal support frame', color: FRAME },
    { name: 'Teal rubber foot glides', color: shade(FRAME, .72) },
    { name: 'Warm ivory cushion stitching', color: [238 / 255, 226 / 255, 202 / 255, 1] },
    { name: 'Brushed cushion fasteners', color: [184 / 255, 177 / 255, 160 / 255, 1] },
    { name: 'Korean furniture care label', color: [1, 1, 1, 1], texture: 1 },
  ];
  return { materials, textures };
}

import { roundedBox, box, cylinder, allParts, transform } from '../../kit.mjs';
import { PALETTE, woodTexture, paintTexture, metalTexture } from '../../style.mjs';
import { atlasTexture, sticker, paletteColor, verticalGrain } from './_bundle-prp066-details.mjs';

// Every entry was sampled independently from its own original GLB.  The source
// materials are white and the actual part colours live in linear COLOR_0.
const ORIGINAL = {
  'interior-200-choir-riser-001-v1': {
    wood: [0.630757153, 0.456411034, 0.274677306],
    finish: [0.473531485, 0.597201765, 0.637596846], steps: 2,
  },
  'interior-200-choir-riser-003-v1': {
    wood: [0.630757153, 0.456411034, 0.274677306],
    finish: [0.672443151, 0.502886474, 0.571124852], steps: 4,
  },
  'interior-200-choir-riser-002-v1': {
    wood: [0.630757153, 0.456411034, 0.274677306],
    finish: [0.533276379, 0.597201765, 0.391572475], steps: 3,
  },
  'interior-200-artboard-rack-001-v1': {
    wood: [0.630757153, 0.456411034, 0.274677306],
    finish: [0.838799000, 0.783537805, 0.665387273], slots: 5,
  },
  'interior-200-artboard-rack-003-v1': {
    wood: [0.630757153, 0.456411034, 0.274677306],
    finish: [0.838799000, 0.783537805, 0.665387273], slots: 7,
  },
  'interior-200-artboard-rack-002-v1': {
    wood: [0.630757153, 0.456411034, 0.274677306],
    finish: [0.838799000, 0.783537805, 0.665387273], slots: 6,
  },
};
const toSrgb = (c) => c.map((v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));
const bevel = { seg: 1, res: 10, uv: 0.8 };

// Wood, metal and the opaque labels/illustrations atlas use exactly the same
// recipes across both families.  Only the original finish differs by model.
async function materialsFor(original, rack) {
  return {
    materials: [
      { name: 'Original warm wood', texture: 0 },
      { name: rack ? 'Original ivory caps' : 'Original coloured treads', texture: 1 },
      { name: 'Brushed fixings', texture: 2 },
      { name: 'School labels and drawings', texture: 3 },
      { name: 'Rubber glides and clips', color: paletteColor('charcoal') },
      { name: 'Inset seams', color: [...original.wood.map((v) => v * 0.75), 1] },
      { name: 'Tread grip', color: [...original.finish.map((v) => v * 0.72), 1] },
    ],
    textures: [
      await woodTexture({ base: toSrgb(original.wood), grain: 0.025 }, { size: 128, seed: 66, marks: true }),
      rack
        ? await woodTexture({ base: toSrgb(original.finish), grain: 0.018 }, { size: 128, seed: 67, marks: true })
        : await paintTexture(toSrgb(original.finish), { size: 128, seed: 68, chips: 1.1 }),
      await metalTexture(PALETTE.steel, { size: 64, seed: 66 }),
      await atlasTexture(),
    ],
    bake: { far: 0.20, strength: 0.30 },
  };
}

function screw(x, y, z, axis = 'z', facing = '+z', radius = 0.007) {
  cylinder(2, x, y, z, radius, 0.002, { axis, seg: 8, res: 1 });
  const offset = facing.startsWith('-') ? -0.0011 : 0.0011;
  sticker(3, 'screw', x + (axis === 'x' ? offset : 0), y, z + (axis === 'z' ? offset : 0), radius * 1.65, radius * 1.65, facing);
}

function makeRiser(row, original) {
  const { w: W, d: D, h: H } = row;
  const N = original.steps, tread = D / N, cap = 0.028;
  const rise = (H - cap) / N, floorGap = 0.012;

  // As in the original, every step is a separate floor-standing wooden block;
  // the lowest step is at +z and the highest one at -z.
  for (let i = 0; i < N; i++) {
    const z = D / 2 - (i + 0.5) * tread;
    const front = D / 2 - i * tread;
    const bodyH = (i + 1) * rise, top = bodyH + cap;
    roundedBox(0, 0, (bodyH + floorGap) / 2, z, W - 0.004, bodyH - floorGap, tread - 0.004, 0.009,
      { seg: 1, res: 0.42, uv: 1.25 });
    roundedBox(1, 0, bodyH + (cap - 0.001) / 2, z, W, cap - 0.001, tread, 0.010,
      { seg: 2, res: 0.60, uv: 1.25 });

    // Two rounded rubberised strips use a darker shade of this very tread colour.
    // They finish at the catalog height, including on the highest step.
    for (const dz of [0.050, 0.073]) {
      roundedBox(6, 0, top - 0.0006, front - dz, W - 0.14, 0.0012, 0.010, 0.0005, bevel);
    }
    for (const sx of [-1, 1]) {
      roundedBox(4, sx * (W / 2 - 0.11), floorGap / 2, z, 0.075, floorGap, tread - 0.08, 0.004, bevel);
      screw(sx * W * 0.43, bodyH - 0.075, front - 0.0012);
    }
    sticker(3, `n${i + 1}`, -W / 2 + 0.18, bodyH - 0.076, front - 0.0001, 0.062, 0.054, '+z');

    // Fine seams and small latches distinguish the modular/braced variants.
    if (N > 2) {
      box(5, 0, bodyH / 2, front - 0.001, 0.002, bodyH - 0.055, 0.0008);
      sticker(3, 'latch', 0, bodyH - 0.072, front - 0.0001, 0.055, 0.042, '+z');
    }
  }

  // Front service plate, rear inventory label and side lifting grips all fit
  // inside the unchanged envelope; only small hardware covers the wood.
  roundedBox(2, 0, 0.087, D / 2 - 0.0018, 0.335, 0.078, 0.0018, 0.0008, bevel);
  sticker(3, 'musicTitle', 0, 0.087, D / 2 - 0.0007, 0.310, 0.061, '+z');
  sticker(3, 'musicCare', W * 0.23, rise - 0.069, D / 2 - 0.0001, 0.270, 0.054, '+z');
  sticker(3, 'musicInventory', 0, H * 0.55, -D / 2 + 0.0008, 0.260, 0.065, '-z');
  for (const side of [-1, 1]) {
    sticker(3, 'grip', side * (W / 2 - 0.001), H * 0.48, -D / 2 + tread * 0.52, 0.180, 0.054, side > 0 ? '+x' : '-x');
    if (N === 3) {
      // Short lower straps are visible on the reinforced variant's wooden sides.
      sticker(3, 'latch', side * (W / 2 - 0.001), 0.078, D * 0.20, 0.095, 0.052, side > 0 ? '+x' : '-x');
    }
  }
}

function storedBoard(x, z, height, depth, painting, angle) {
  const start = allParts().length, bottom = 0.0486, thickness = 0.019;
  verticalGrain(roundedBox(1, x, bottom + height / 2, z, thickness, height, depth, 0.005,
    { seg: 1, res: 0.50, uv: 0.9 }));
  // Both faces carry a clipped drawing, like the artboards used in a classroom.
  for (const side of [-1, 1]) {
    sticker(3, painting, x + side * (thickness / 2 + 0.0003), bottom + height * 0.51, z,
      depth * 0.78, height * 0.67, side > 0 ? '+x' : '-x');
  }
  const clipZ = z + depth / 2 - 0.055, top = bottom + height;
  roundedBox(4, x, top + 0.006, clipZ, 0.030, 0.030, 0.038, 0.004, bevel);
  // Three low-poly steel bars form the binder clip's raised wire loop.
  for (const side of [-1, 1]) {
    cylinder(2, x + side * 0.011, top + 0.030, clipZ, 0.002, 0.030, { seg: 6, caps: false, res: 1 });
  }
  cylinder(2, x, top + 0.045, clipZ, 0.002, 0.022, { axis: 'x', seg: 6, caps: false, res: 1 });
  // A small end-grain mark on the exposed leading edge adds wear without dirt.
  box(5, x, bottom + 0.06, z + depth / 2 - 0.0003, thickness * 0.55, 0.004, 0.0008);
  for (const part of allParts().slice(start)) transform(part, { rotZ: angle, about: [x, bottom, z] });
}

function makeRack(row, original) {
  const { w: W, d: D, h: H } = row;
  const slots = original.slots, t = 0.045 * W / 1.1, backT = 0.045 * D / 0.55;
  const cap = 0.045, insideH = H - cap * 2;
  const uprights = [-W / 2 + t / 2];
  for (let i = 1; i < slots; i++) uprights.push(-W / 2 + W * i / slots);
  uprights.push(W / 2 - t / 2);

  // Five, seven and six open vertical storage bays respectively.  The original
  // brown sides, back and dividers stay brown; both horizontal caps stay ivory.
  for (let i = 0; i < uprights.length; i++) {
    const outer = i === 0 || i === uprights.length - 1;
    const x = uprights[i] + (i === 0 ? 0.001 : i === uprights.length - 1 ? -0.001 : 0);
    verticalGrain(roundedBox(0, x, H / 2, 0, outer ? t - 0.002 : t, insideH, D - 0.004, 0.006,
      { seg: 1, res: 0.45, uv: 1.1 }));
    // Front edges have a narrow, matching wood laminate seam.
    box(5, x + t * 0.20, H / 2, D / 2 - 0.0004, 0.0012, insideH - 0.07, 0.0006);
  }
  verticalGrain(roundedBox(0, 0, H / 2, -D / 2 + backT / 2 + 0.001, W - 0.006, insideH,
    backT - 0.002, 0.005, { seg: 1, res: 0.38, uv: 1.1 }));
  roundedBox(1, 0, (cap + 0.008) / 2, 0, W, cap - 0.008, D - 0.004, 0.007,
    { seg: 2, res: 0.45, uv: 1.1 });
  roundedBox(1, 0, H - cap / 2 - 0.00075, 0, W, cap - 0.0015, D - 0.004, 0.009,
    { seg: 2, res: 0.45, uv: 1.1 });
  // The thin rear edge band reaches H; the top stickers/seams sit within that H.
  roundedBox(1, 0, H - 0.00075, -D / 2 + 0.013, W - 0.012, 0.0015, 0.018, 0.0006, bevel);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    roundedBox(4, sx * (W / 2 - 0.075), 0.004, sz * (D / 2 - 0.0275), 0.070, 0.008, 0.055, 0.003, bevel);
  }

  // Friendly inventory marks and individual bay numbers are large enough to read.
  sticker(3, 'artTitle', -W * 0.23, H - 0.0010, 0.005, 0.240, 0.100, 'up');
  for (let i = 1; i < slots; i++) {
    box(5, -W / 2 + W * i / slots, H - 0.00115, 0, 0.0015, 0.0005, D * 0.77);
  }
  const centers = [];
  for (let i = 0; i < slots; i++) {
    const left = uprights[i] + t / 2, right = uprights[i + 1] - t / 2;
    const center = (left + right) / 2;
    centers.push(center);
    sticker(3, `n${i + 1}`, center, 0.027, D / 2 - 0.001, 0.047, 0.026, '+z');
    // Low rubber lining cushions the leading edge of each stored board.
    roundedBox(4, center, cap + 0.0018, D / 2 - 0.075, Math.min(0.085, right - left - 0.01), 0.0036, 0.042, 0.0015, bevel);
  }
  // A small hanging tag leaves the open bays clearly visible.
  roundedBox(2, 0.12, H - 0.076, D / 2 - 0.0015, 0.235, 0.063, 0.002, 0.0008, bevel);
  sticker(3, 'artTitle', 0.12, H - 0.076, D / 2 - 0.0002, 0.220, 0.052, '+z');
  for (const sx of [-1, 1]) {
    sticker(3, 'grip', sx * (W / 2 - 0.001), 0.72, 0.0, 0.170, 0.051, sx > 0 ? '+x' : '-x');
    sticker(3, 'artSide', sx * (W / 2 - 0.001), 0.42, -0.012, 0.190, 0.120, sx > 0 ? '+x' : '-x');
    for (const y of [0.15, H - 0.15]) {
      sticker(3, 'screw', sx * (W / 2 - 0.001), y, -D / 2 + 0.095, 0.014, 0.014, sx > 0 ? '+x' : '-x');
    }
  }
  sticker(3, 'artInventory', 0, H - 0.20, -D / 2 + 0.001, 0.270, 0.070, '-z');
  for (const sx of [-1, 1]) for (const y of [0.13, H - 0.13]) {
    sticker(3, 'screw', sx * (W / 2 - 0.10), y, -D / 2 + 0.001, 0.015, 0.015, '-z');
  }

  // Leave several bays empty to preserve the original layout.  Artboards vary in
  // height, depth, lean and illustration and stand on the lower ivory shelf.
  const occupied = slots === 7 ? [0, 2, 4, 6] : slots === 6 ? [0, 2, 4] : [0, 2, 4];
  occupied.forEach((slot, i) => {
    const height = [0.91, 1.03, 0.82, 0.96][i], depth = D * [0.67, 0.72, 0.61, 0.68][i];
    storedBoard(centers[slot], D / 2 - 0.053 - depth / 2, height, depth,
      ['sea', 'flowers', 'tree', 'sea'][i], i % 2 ? 1.1 : -1.0);
  });
}

export default async function make(row) {
  const original = ORIGINAL[row.short];
  if (!original) throw new Error(`Unknown prp066 model: ${row.short}`);
  const rack = Boolean(original.slots);
  if (rack) makeRack(row, original);
  else makeRiser(row, original);
  return materialsFor(original, rack);
}

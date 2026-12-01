// PRP132: science / craft work furniture.  The three suffix variants keep the
// silhouettes of the supplied rolling and electronics benches, while adding
// rounded edge bands, practical frames, small fasteners, labels and equipment.
import { roundedBox, cylinder, decal } from '../../kit.mjs';
import { woodTexture, paintTexture, metalTexture, labelTexture } from '../../style.mjs';

// Original GLB vertex colours are linear values. Convert those sampled colour
// values to sRGB before creating textures so each surface retains its original
// warm ivory, tan wood or blue-grey paint rather than drifting darker.
const srgb = v => Math.round((v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055) * 255);
const sourceRGB = c => c.map(srgb);
const TOP_TONE = { base: sourceRGB([0.8387989998, 0.7835378051, 0.6653872728]), grain: 0.016 };
const SHELF_TONE = { base: sourceRGB([0.6307571530, 0.4564110339, 0.2746773064]), grain: 0.028 };
const FRAME_TONE = sourceRGB([0.3613067865, 0.4620769918, 0.4851499498]);
const DARK_FRAME_TONE = sourceRGB([0.2232279629, 0.3139887154, 0.3277781009]);
const ELECTRONICS_ACCENTS = [
  sourceRGB([0.4735314846, 0.5972017646, 0.6375968456]), // original 001: pale blue upper shelf
  sourceRGB([0.6724431515, 0.5028864741, 0.5711248517]), // original 003: pink upper shelf
  sourceRGB([0.5332763791, 0.5972017646, 0.3915724754]), // original 002: green upper shelf
];

const rb = (mat, x, y, z, w, h, d, r = 0.006, opts = {}) =>
  roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 0.16, ...opts });

function wheel(mat, x, y, z) {
  // The end of the small caster faces the front, so the wheel reads in the
  // game's slightly-right front view as well as from the rear.
  cylinder(mat, x, y, z, 0.032, 0.038, { axis: 'z', seg: 8, bevel: 0.004, res: 1 });
  rb(mat, x, 0.072, z, 0.022, 0.055, 0.022, 0.005, { res: 1 });
}

function frontBolts(mat, xs, y, z) {
  for (const x of xs) cylinder(mat, x, y, z, 0.008, 0.004, { axis: 'z', seg: 8, bevel: 0.001, res: 1 });
}

function rollingBase(row, kind, variant, M) {
  const { W, D, H } = { W: row.w, D: row.d, H: row.h };
  const { TOP, SHELF, FRAME, DARK, RUBBER, METAL, LABEL } = M;
  const lx = W / 2 - 0.09;
  const lz = D / 2 - 0.055;
  const tube = 0.038;

  // The reference has a warm wood/panel top right out to the envelope.
  roundedBox(TOP, 0, H - 0.03, 0, W, 0.06, D, 0.018, { uv: 1.1, res: 0.10, seg: 2 });
  // An inset maker's strip and a stamped work-surface label are flush with the
  // top, keeping the catalog envelope exact.
  rb(METAL, -W * 0.24, H - 0.0035, -D / 2 + 0.12, W * 0.30, 0.007, 0.028, 0.003, { res: 1 });
  decal(LABEL, -W * 0.22, H + 0.0006, D * 0.18, 0.34, 0.10, 'up');
  decal(LABEL, -W * 0.23, H - 0.029, D / 2 + 0.0008, 0.34, 0.075, '+z');

  if (variant === 1) {
    // Broad end cheeks are the distinctive multi-level/module version.
    const panelH = Math.min(0.60, H - 0.18);
    const panelY = 0.12 + panelH / 2;
    for (const sx of [-1, 1]) {
      rb(FRAME, sx * (W / 2 - 0.048), panelY, 0, 0.078, panelH, D - 0.10, 0.014, { res: 0.13 });
      // Three shallow ventilation grooves are visible on the customer side.
      for (let i = 0; i < 3; i++) rb(DARK, sx * (W / 2 - 0.088), 0.30 + i * 0.065, D / 2 - 0.058, 0.004, 0.018, 0.026, 0.002, { res: 1 });
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      rb(DARK, sx * lx, 0.11, sz * lz, tube, 0.12, tube, 0.007, { res: 1 });
      wheel(RUBBER, sx * lx, 0.032, sz * lz);
    }
    decal(LABEL, W / 2 - 0.01, 0.48, 0, 0.20, 0.105, '+x');
    decal(LABEL, -W / 2 + 0.01, 0.48, 0, 0.20, 0.105, '-x');
  } else {
    // 001 is the open four-leg cart; 002 is its reinforced tube-frame sibling.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      rb(DARK, sx * lx, (0.075 + H - 0.06) / 2, sz * lz, tube, H - 0.135, tube, 0.008, { res: 0.12 });
      wheel(RUBBER, sx * lx, 0.032, sz * lz);
    }
    if (variant === 2) {
      const railY = 0.15;
      rb(FRAME, 0, railY, -lz, 2 * lx - tube, 0.032, 0.026, 0.006, { res: 0.12 });
      rb(FRAME, 0, railY, lz, 2 * lx - tube, 0.032, 0.026, 0.006, { res: 0.12 });
      for (const sx of [-1, 1]) rb(FRAME, sx * lx, railY, 0, 0.026, 0.032, 2 * lz - tube, 0.006, { res: 0.12 });
    }
  }

  // The low working shelf is present on every rolling-workbench variant.
  const shelfW = W - (variant === 1 ? 0.28 : 0.24);
  const shelfD = D - 0.14;
  rb(SHELF, 0, 0.238, 0, shelfW, 0.046, shelfD, 0.010, { uv: 0.8, res: 0.12, seg: 2 });
  rb(SHELF, 0, 0.213, D / 2 - 0.10, shelfW - 0.06, 0.020, 0.025, 0.004, { res: 1 });

  // A compact steel tool tote with a fitted lid, front grip and two catches
  // makes the lower storage shelf read as an active workshop.
  const shelfTop = 0.261, tx = -W * 0.27, tz = -0.025, toteW = 0.29, toteD = 0.19, toteH = 0.092;
  const toteFront = tz + toteD / 2 + 0.002;
  rb(DARK, tx, shelfTop + toteH / 2, tz, toteW, toteH, toteD, 0.009, { res: 1 });
  rb(FRAME, tx, shelfTop + toteH + 0.007, tz, toteW + 0.012, 0.014, toteD + 0.01, 0.004, { res: 1 });
  // A low, integrated grip is joined directly to the tote face.
  rb(METAL, tx, shelfTop + 0.052, toteFront + 0.004, 0.108, 0.014, 0.014, 0.004, { res: 1 });

  if (variant === 1) {
    // A narrow front stretcher and two visible fasteners make the panel version
    // read as assembled furniture instead of a pair of untextured slabs.
    rb(DARK, 0, 0.13, D / 2 - 0.09, W - 0.25, 0.028, 0.022, 0.005, { res: 0.12 });
    frontBolts(METAL, [-W / 2 + 0.09, W / 2 - 0.09], 0.145, D / 2 - 0.045);
  } else {
    frontBolts(METAL, [-lx, lx], 0.21, D / 2 - 0.045);
  }

  // Small caster brakes and a U-shaped carry handle sit under the top.
  for (const sx of [-1, 1]) {
    rb(METAL, sx * lx, H - 0.085, D / 2 - 0.075, 0.030, 0.014, 0.020, 0.004, { res: 1 });
    rb(METAL, sx * (lx + 0.026), H - 0.12, D / 2 - 0.075, 0.012, 0.055, 0.012, 0.004, { res: 1 });
  }
  rb(METAL, W / 2 - 0.17, H - 0.105, D / 2 - 0.058, 0.10, 0.014, 0.014, 0.004, { res: 1 });
  rb(METAL, W / 2 - 0.12, H - 0.135, D / 2 - 0.058, 0.014, 0.052, 0.014, 0.004, { res: 1 });
  rb(METAL, W / 2 - 0.07, H - 0.105, D / 2 - 0.058, 0.10, 0.014, 0.014, 0.004, { res: 1 });

  // A low-profile vise/tool tray is flush with the top plane rather than
  // changing the original table silhouette.
  rb(DARK, W * 0.22, H - 0.006, -D / 2 + 0.14, 0.25, 0.012, 0.10, 0.004, { res: 1 });
  rb(METAL, W * 0.22, H - 0.006, -D / 2 + 0.19, 0.16, 0.012, 0.018, 0.003, { res: 1 });
}

function electronicsBase(row, variant, M) {
  const { W, D, H } = { W: row.w, D: row.d, H: row.h };
  const { TOP, FRAME, ACCENT, DARK, RUBBER, METAL, LABEL } = M;
  const lx = W / 2 - 0.09;
  const lz = D / 2 - 0.055;
  const topY = 0.76;
  const upperD = Math.min(0.40, D - 0.06);
  const upperZ = -D / 2 + 0.01 + upperD / 2;

  roundedBox(TOP, 0, topY, 0, W, 0.06, D, 0.018, { uv: 1.1, res: 0.10, seg: 2 });
  roundedBox(ACCENT, 0, H - 0.0225, upperZ, W - 0.10, 0.045, upperD, 0.014, { uv: 0.7, res: 0.12, seg: 2 });

  // Two rear uprights carry the original raised module.  The collar blocks,
  // bolts and upper-edge band keep its load-bearing construction legible.
  const postZ = -D / 2 + 0.075;
  const postBottom = 0.79;
  const postTop = H - 0.045;
  for (const sx of [-1, 1]) {
    rb(FRAME, sx * (W / 2 - 0.15), (postBottom + postTop) / 2, postZ, 0.038, postTop - postBottom, 0.038, 0.007, { res: 0.13 });
    rb(METAL, sx * (W / 2 - 0.15), postBottom + 0.01, postZ, 0.060, 0.014, 0.060, 0.004, { res: 1 });
  }
  frontBolts(METAL, [-W / 2 + 0.15, W / 2 - 0.15], H - 0.06, upperZ + upperD / 2 - 0.025);

  if (variant === 1) {
    // The modular version replaces the open legs with two broad end panels.
    const panelH = 0.73;
    for (const sx of [-1, 1]) rb(FRAME, sx * (W / 2 - 0.048), panelH / 2, 0, 0.076, panelH, D - 0.11, 0.014, { res: 0.13 });
    decal(LABEL, W / 2 - 0.01, 0.45, 0, 0.20, 0.105, '+x');
    decal(LABEL, -W / 2 + 0.01, 0.45, 0, 0.20, 0.105, '-x');
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 3; i++) rb(DARK, sx * (W / 2 - 0.089), 0.30 + i * 0.065, D / 2 - 0.065, 0.004, 0.018, 0.024, 0.002, { res: 1 });
    }
  } else {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      rb(FRAME, sx * lx, 0.365, sz * lz, 0.038, 0.70, 0.038, 0.008, { res: 0.13 });
      rb(RUBBER, sx * lx, 0.018, sz * lz, 0.052, 0.036, 0.052, 0.010, { res: 1 });
    }
    if (variant === 2) {
      const railY = 0.14;
      rb(FRAME, 0, railY, -lz, 2 * lx - 0.04, 0.032, 0.026, 0.006, { res: 0.12 });
      rb(FRAME, 0, railY, lz, 2 * lx - 0.04, 0.032, 0.026, 0.006, { res: 0.12 });
      for (const sx of [-1, 1]) rb(FRAME, sx * lx, railY, 0, 0.026, 0.032, 2 * lz - 0.04, 0.006, { res: 0.12 });
      rb(DARK, 0, 0.18, 0, W - 0.26, 0.022, 0.030, 0.004, { res: 1 });
    }
  }

  // A compact, front-facing test controller makes the electronics use clear;
  // it stays below the raised shelf and within the original bench envelope.
  const boxX = -W * 0.24;
  const boxZ = -D / 2 + 0.19;
  rb(DARK, boxX, 0.855, boxZ, 0.28, 0.13, 0.13, 0.012, { res: 0.10 });
  rb(ACCENT, boxX, 0.885, boxZ + 0.067, 0.16, 0.055, 0.006, 0.004, { res: 1 });
  decal(LABEL, boxX, 0.885, boxZ + 0.071, 0.13, 0.035, '+z');
  for (const x of [boxX - 0.09, boxX + 0.09]) cylinder(METAL, x, 0.835, boxZ + 0.064, 0.016, 0.006, { axis: 'z', seg: 8, bevel: 0.002, res: 1 });
  // A pair of tidy cable clips and a short front edge label.
  for (const x of [-W * 0.06, W * 0.02]) rb(METAL, x, 0.812, D / 2 - 0.055, 0.022, 0.018, 0.016, 0.004, { res: 1 });
  decal(LABEL, W * 0.22, 0.76, D / 2 + 0.0008, 0.31, 0.070, '+z');
}

export default async function make(row) {
  const short = row.short || '';
  const kind = short.includes('electronics-bench') ? 'electronics' : 'rolling';
  const match = short.match(/-(001|002|003)-v1(?:\.mjs)?$/);
  const code = match ? match[1] : '001';
  const variant = code === '003' ? 1 : code === '002' ? 2 : 0;

  const TOP = 0, FRAME = 1, ACCENT = 2, DARK = 3, RUBBER = 4, METAL = 5, LABEL = 6;
  const topTexture = await woodTexture(TOP_TONE, { seed: 132, size: 256 });
  const frameTexture = await paintTexture(FRAME_TONE, { seed: 132, size: 128, chips: 1 });
  const accentTexture = await paintTexture(kind === 'electronics' ? ELECTRONICS_ACCENTS[variant] : DARK_FRAME_TONE, { seed: 132 + variant, size: 128, chips: 1 });
  const darkTexture = await paintTexture(DARK_FRAME_TONE, { seed: 141, size: 128, chips: 1 });
  const metalTextureData = await metalTexture([174, 181, 181], { seed: 132, size: 96 });
  const label = await labelTexture(
    kind === 'electronics'
      ? [{ text: '전기 실험', size: 43 }, { text: variant === 1 ? '분할 모듈' : '안전 작업대', size: 31, color: '#47616a' }]
      : [{ text: '공작 작업대', size: 43 }, { text: variant === 1 ? '모듈 보관' : '안전 사용', size: 31, color: '#47616a' }],
    { paper: '#fff8e8', border: kind === 'electronics' ? '#9cb9c2' : '#d3a36d', out: [256, 112] },
  );

  if (kind === 'electronics') electronicsBase(row, variant, { TOP, FRAME, ACCENT, DARK, RUBBER, METAL, LABEL });
  else {
    // Rolling benches keep the original material assignment: the low shelf is
    // warm wood and the tube frame is blue-grey.  They are deliberately not
    // interchangeable with the electronics bench's raised colour module.
    rollingBase(row, kind, variant, {
      TOP, SHELF: 1, FRAME: 2, DARK, RUBBER, METAL, LABEL,
    });
  }

  const materials = kind === 'electronics'
    ? [
        { name: 'Warm wood top', texture: 0 },
        { name: 'Blue grey frame', texture: 1 },
        { name: 'Variant upper module', texture: 2 },
        { name: 'Control details', texture: 3 },
        { name: 'Rubber feet', color: [0.18, 0.20, 0.20, 1] },
        { name: 'Brushed fasteners', texture: 4 },
        { name: 'Korean labels', texture: 5 },
      ]
    : [
        { name: 'Warm wood top', texture: 0 },
        { name: 'Dark shelf wood', texture: 1 },
        { name: 'Blue grey frame', texture: 2 },
        { name: 'Deep frame detail', texture: 3 },
        { name: 'Rubber casters', color: [0.16, 0.19, 0.19, 1] },
        { name: 'Brushed fasteners', texture: 4 },
        { name: 'Korean labels', texture: 5 },
      ];
  return { materials, textures: [topTexture, kind === 'rolling' ? await woodTexture(SHELF_TONE, { seed: 133, size: 256 }) : frameTexture, kind === 'rolling' ? frameTexture : accentTexture, darkTexture, metalTextureData, label] };
}

// Shared refinement for the six ㄱ자/ㄷ자 desks. The silhouette is deliberately made from
// the same L or U top as the source models; the improvements are edge treatment, hardware,
// modest under-desk reinforcement, and a few useful desk-top details.
import { roundedBox, cylinder, decal } from '../../kit.mjs';
import { labelTexture, drawing } from '../../style.mjs';

// These are the source GLB's two vertex colours, kept in the same linear values on the same
// major parts: warm ivory work surfaces and blue-grey frame/panels.
const IVORY = [0.838799, 0.783538, 0.665387, 1];
const FRAME = [0.361307, 0.462077, 0.485150, 1];
const RUBBER = [0.145, 0.155, 0.16, 1];
const STEEL = [0.69, 0.71, 0.72, 1];
const PAPER = [0.94, 0.91, 0.82, 1];
const PENCIL = [0.78, 0.34, 0.25, 1];

const clampTop = { res: 0.20, seg: 2, uv: 1.1 };
const smallRound = { res: 0.22, seg: 1, uv: 0.35 };

function suffixVariant(short) {
  if (short.includes('-003-')) return 1;
  if (short.includes('-002-')) return 2;
  return 0;
}

function addTop(row, kind, mat, W, D, H) {
  const T = 0.06;
  const notchZ = kind === 'L' ? -D * 0.05 : -D * 0.20;
  const topY = H - T / 2;
  if (kind === 'L') {
    const backD = notchZ + D / 2;
    const backZ = (-D / 2 + notchZ) / 2;
    const armW = W * 0.30;
    const armX = W * 0.35;
    const armD = D / 2 - notchZ;
    const armZ = (notchZ + D / 2) / 2;
    roundedBox(mat.TOP, 0, topY, backZ, W, T, backD, 0.018, clampTop);
    roundedBox(mat.TOP, armX, topY, armZ, armW, T, armD, 0.018, clampTop);
    // Subtle solid edge bands make the two source slabs read as one joined worktop.
    roundedBox(mat.TOP, 0, H - T - 0.008, notchZ, W * 0.985, 0.016, 0.018, 0.004, smallRound);
    roundedBox(mat.TOP, armX, H - T - 0.008, D / 2 - 0.009, armW * 0.93, 0.016, 0.018, 0.004, smallRound);
    return { workX: armX, workZ: armZ, edgeZ: D / 2, notchZ, armW, armD };
  }

  const backD = D * 0.30;
  const backZ = -D * 0.35;
  const sideW = W * 0.25;
  const sideX = W * 0.375;
  const sideD = D * 0.70;
  const sideZ = D * 0.15;
  roundedBox(mat.TOP, 0, topY, backZ, W, T, backD, 0.018, clampTop);
  for (const sx of [-1, 1]) roundedBox(mat.TOP, sx * sideX, topY, sideZ, sideW, T, sideD, 0.018, clampTop);
  // Rounded inner edge bands retain the open approach in the original U layout.
  for (const sx of [-1, 1]) roundedBox(mat.TOP, sx * (W * 0.25), H - T - 0.008, sideZ, 0.018, 0.016, sideD * 0.94, 0.004, smallRound);
  roundedBox(mat.TOP, 0, H - T - 0.008, -D * 0.20, W * 0.985, 0.016, 0.018, 0.004, smallRound);
  return { workX: sideX, workZ: sideZ, edgeZ: D / 2, notchZ: -D * 0.20, sideW, sideD };
}

function addFeetAndBolts(mat, W, D, H, x, z, tube = 0.045) {
  const legTop = H - 0.06, footH = 0.018;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    roundedBox(mat.FRAME, sx * x, (footH + legTop) / 2, sz * z, tube, legTop - footH, tube, 0.007, smallRound);
    roundedBox(mat.RUBBER, sx * x, footH / 2, sz * z, tube + 0.012, footH, tube + 0.012, 0.006, smallRound);
    // Small cap/bolt at the top of each leg.
    cylinder(mat.METAL, sx * x, legTop - 0.018, sz * z, 0.007, 0.006, { axis: 'y', seg: 8, bevel: 0.001, res: 0.12 });
  }
}

function addOpenFrame(mat, W, D, H, kind, variant) {
  const x = W / 2 - Math.min(0.07, W * 0.045);
  const z = D / 2 - Math.min(0.07, D * 0.055);
  if (variant === 0) {
    addFeetAndBolts(mat, W, D, H, x, z, 0.045);
    // Small under-top corner plates are characteristic of the simple four-leg version.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) roundedBox(mat.STEEL, sx * x, H - 0.071, sz * z, 0.075, 0.012, 0.055, 0.004, smallRound);
    return;
  }

  if (variant === 1) {
    // The modular version keeps the source's two full-depth side panels and rear apron.
    const px = W / 2 - Math.min(0.095, W * 0.05);
    const panelT = 0.060;
    for (const sx of [-1, 1]) {
      roundedBox(mat.FRAME, sx * px, (H - 0.06) / 2, 0, panelT, H - 0.06, D - 0.078, 0.012, { res: 0.23, seg: 2, uv: 0.55 });
      // Three inset ventilation slots on each side panel.
      for (const zz of [-0.15, 0, 0.15]) roundedBox(mat.RUBBER, sx * (px + sx * (panelT / 2 + 0.003)), 0.22, zz, 0.006, 0.012, Math.min(0.09, D * 0.07), 0.002, smallRound);
    }
    roundedBox(mat.FRAME, 0, 0.46, -D / 2 + 0.15, W - 0.17, 0.065, 0.040, 0.008, smallRound);
    for (const sx of [-1, 1]) cylinder(mat.METAL, sx * (W / 2 - 0.16), 0.46, -D / 2 + 0.172, 0.008, 0.006, { axis: 'z', seg: 8, bevel: 0.001, res: 0.12 });
    return;
  }

  // Reinforced / split version: four legs, low side rails, and a back rail.
  const rx = W / 2 - Math.min(0.077, W * 0.045);
  const rz = D / 2 - Math.min(0.084, D * 0.065);
  addFeetAndBolts(mat, W, D, H, rx, rz, 0.045);
  for (const sx of [-1, 1]) roundedBox(mat.FRAME, sx * rx, 0.13, 0, 0.030, 0.026, D - 0.12, 0.006, smallRound);
  roundedBox(mat.FRAME, 0, 0.46, -D / 2 + 0.15, W - 0.15, 0.055, 0.040, 0.007, smallRound);
  for (const sx of [-1, 1]) cylinder(mat.METAL, sx * rx, 0.13, 0.12, 0.006, 0.006, { axis: 'y', seg: 8, bevel: 0.001, res: 0.12 });
}

function addCableTray(mat, W, D, H, kind, variant) {
  // A shallow tray lives under the rear edge without changing the source's approach space.
  const trayW = kind === 'L' ? W * 0.55 : W * 0.58;
  roundedBox(mat.RUBBER, 0, H - 0.145, -D / 2 + 0.105, trayW, 0.018, 0.10, 0.005, smallRound);
  if (variant === 2) roundedBox(mat.STEEL, 0, H - 0.12, -D / 2 + 0.155, trayW * 0.82, 0.012, 0.018, 0.004, smallRound);
}

function addTopDetails(mat, label, print, W, D, H, kind, top) {
  const x = top.workX;
  const z = top.workZ;
  const mw = Math.min(0.26, top.armW ? top.armW * 0.55 : top.sideW * 0.55);
  const md = Math.min(0.17, D * 0.16);
  // A thin desk mat, notebook, printed page, and pencil: all fit below the exact top height.
  roundedBox(mat.RUBBER, x, H - 0.003, z, mw * 1.08, 0.006, md * 1.10, 0.004, smallRound);
  roundedBox(mat.PAPER, x, H - 0.010, z, mw, 0.014, md, 0.006, smallRound);
  decal(mat.PRINT, x, H + 0.0004, z, mw * 0.84, md * 0.72, 'up');
  cylinder(mat.PENCIL, x - mw * 0.28, H - 0.008, z - md * 0.56, 0.006, mw * 0.76, { axis: 'x', seg: 8, bevel: 0.001, res: 0.12 });

  // Cable grommet in the back corner of the worktop.
  const gx = kind === 'L' ? -W * 0.31 : 0;
  const gz = kind === 'L' ? -D * 0.42 : -D * 0.35;
  cylinder(mat.RUBBER, gx, H - 0.0045, gz, 0.023, 0.009, { axis: 'y', seg: 12, bevel: 0.002, res: 0.12 });
  cylinder(mat.STEEL, gx, H - 0.0045, gz, 0.012, 0.009, { axis: 'y', seg: 12, bevel: 0.002, res: 0.12 });

  // A small Korean edge label makes the purpose legible at room scale.
  const lx = kind === 'L' ? W * 0.35 : W * 0.375;
  decal(mat.LABEL, lx, H - 0.031, D / 2 + 0.0005, Math.min(0.23, W * 0.14), 0.040, '+z');
}

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h;
  const kind = row.short.includes('-l-desk-') ? 'L' : 'U';
  const variant = suffixVariant(row.short);
  const mat = { TOP: 0, FRAME: 1, RUBBER: 2, STEEL: 3, PAPER: 4, PENCIL: 5, LABEL: 6, PRINT: 7 };
  const top = addTop(row, kind, mat, W, D, H);
  addOpenFrame(mat, W, D, H, kind, variant);
  addCableTray(mat, W, D, H, kind, variant);

  const labelText = kind === 'L' ? 'ㄱ자 책상' : 'ㄷ자 책상';
  const variantText = variant === 0 ? '기본 균형형' : variant === 1 ? '다단 모듈형' : '보강 분할형';
  const label = await labelTexture([{ text: labelText, size: 42 }, { text: variantText, size: 28, color: '#a75f59' }], { width: 360, height: 120, border: '#d7a59b', out: [256, 88] });
  const print = await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="140"><rect width="240" height="140" rx="12" fill="#fffaf0"/><path d="M24 38h192M24 62h192M24 86h150M24 110h172" stroke="#c6b7a0" stroke-width="5"/><circle cx="202" cy="103" r="14" fill="#d88979"/></svg>', 192, 112);
  addTopDetails(mat, label, print, W, D, H, kind, top);

  return {
    materials: [
      { name: 'Warm ivory worktop', color: IVORY },
      { name: 'Original blue-grey frame', color: FRAME },
      { name: 'Rubber feet and mat', color: RUBBER },
      { name: 'Brushed hardware', color: STEEL },
      { name: 'Notebook paper', color: PAPER },
      { name: 'Pencil', color: PENCIL },
      { name: 'Korean desk label', texture: 0 },
      { name: 'Notebook lines', texture: 1 },
    ],
    textures: [label, print],
  };
}

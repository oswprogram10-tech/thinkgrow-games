// prp097: matching garment racks (3/4/5 hangers) and wooden folding market stands (1/2/3 rails).
import { allParts, transform, box } from '../../kit.mjs';
import { M, materials } from './_bundle-prp097-materials.mjs';
import { soft, beam, wire, panel, disc, print, fit } from './_bundle-prp097-geometry.mjs';

function hanger(x, apex, width, z = 0) {
  const bottom = apex - 0.104;
  beam(M.wood, [x - width / 2, bottom, z], [x, apex, z], 0.012, 0.018);
  beam(M.wood, [x, apex, z], [x + width / 2, bottom, z], 0.012, 0.018);
  beam(M.wood, [x - width / 2, bottom, z], [x + width / 2, bottom, z], 0.01, 0.016);
  const points = [[x, apex - 0.005, z], [x, apex + 0.024, z]];
  for (let i = 0; i <= 7; i++) { const a = -Math.PI / 2 + i / 7 * Math.PI * 1.45; points.push([x + 0.014 + Math.cos(a) * 0.014, apex + 0.037 + Math.sin(a) * 0.014, z]); }
  wire(M.metal, points, 0.0027);
  return bottom;
}

function tee(x, top, z, dress = false) {
  const cloth = dress ? M.fabricB : M.fabricA;
  const outline = dress
    ? [[-0.13, -0.41], [0.13, -0.41], [0.085, -0.15], [0.139, -0.04], [0.127, 0.02], [0.053, 0.069], [0.027, 0.058], [-0.027, 0.058], [-0.053, 0.069], [-0.127, 0.02], [-0.139, -0.04], [-0.085, -0.15]]
    : [[-0.098, -0.27], [0.098, -0.27], [0.1, -0.045], [0.137, -0.064], [0.166, 0.018], [0.078, 0.068], [0.038, 0.082], [0.026, 0.058], [-0.026, 0.058], [-0.038, 0.082], [-0.078, 0.068], [-0.166, 0.018], [-0.137, -0.064], [-0.1, -0.045]];
  panel(cloth, x, top - 0.077, z, outline, 0.024);
  wire(M.seam, [[x - 0.033, top - 0.005, z + 0.013], [x - 0.02, top - 0.027, z + 0.013], [x + 0.02, top - 0.027, z + 0.013], [x + 0.033, top - 0.005, z + 0.013]], 0.003, 6);
  const hem = dress ? top - 0.476 : top - 0.335;
  beam(M.seam, [x - (dress ? 0.12 : 0.086), hem, z + 0.0125], [x + (dress ? 0.12 : 0.086), hem, z + 0.0125], 0.002, 0.0015);
  if (!dress) {
    soft(M.fabricB, x + 0.04, top - 0.157, z + 0.015, 0.045, 0.046, 0.005, 0.003);
    disc(M.seam, x + 0.04, top - 0.143, z + 0.018, 0.0025);
  } else {
    beam(M.seam, [x - 0.085, top - 0.2, z + 0.013], [x + 0.085, top - 0.2, z + 0.013], 0.004, 0.0015);
  }
  // A few fine folds and an ivory care ticket; both front and back remain actual woven cloth.
  const fold = dress ? M.foldB : M.foldA;
  for (const side of [-1, 1]) {
    const dy = dress ? 0.17 : 0.075;
    beam(fold, [x + side * 0.066, hem + 0.015, z + 0.0122], [x + side * 0.057, hem + dy, z + 0.0122], 0.0025, 0.001);
  }
  const tagX = x + (dress ? 0.073 : 0.072), tagY = top - (dress ? 0.23 : 0.1);
  wire(M.seam, [[tagX - 0.008, tagY + 0.045, z + 0.017], [tagX + 0.003, tagY + 0.02, z + 0.02]], 0.0012, 5);
  soft(M.top, tagX + 0.003, tagY, z + 0.022, 0.039, 0.051, 0.003, 0.003);
  print(M.print, dress ? 4 : 3, tagX + 0.003, tagY, z + 0.0236, 0.035, 0.045);
}

function rack(row, variant) {
  const { w: W, d: D, h: H } = row, postX = W / 2 - 0.028, railY = H - 0.02165, count = variant + 2;
  for (const side of [-1, 1]) {
    const x = side * postX;
    soft(M.frame, x, 0.030, 0, 0.056, 0.048, D - 0.024, 0.012, { seg: 2 });
    for (const end of [-1, 1]) soft(M.rubber, x, 0.024, end * (D / 2 - 0.019), 0.056, 0.048, 0.038, 0.009);
    soft(M.frame, x, (railY + 0.046) / 2, 0, 0.038, railY - 0.046, 0.044, 0.009, { res: 0.3 });
    soft(M.frame, x, 0.091, 0, 0.049, 0.085, 0.054, 0.01);
    soft(M.metal, x, H * 0.58, 0, 0.041, 0.018, 0.047, 0.004);
    for (const y of [0.095, H * 0.58 + 0.033, H - 0.09]) disc(M.metal, x, y, 0.026, 0.0055);
    soft(M.trim, x, H - 0.065, 0, 0.044, 0.027, 0.05, 0.006);
  }
  soft(M.frame, 0, railY, 0, 2 * postX, 0.0433, 0.05, 0.012, { res: 0.28, seg: 2 });
  const spread = W * 0.637;
  for (let i = 0; i < count; i++) {
    const x = -spread / 2 + spread * i / (count - 1), z = i % 2 ? -0.012 : 0.008, apex = H - 0.083;
    const bottom = hanger(x, apex, W * 0.192, z);
    if (i === 0 || i === count - 1) tee(x, apex, z, i === count - 1);
    else if (i !== Math.floor(count / 2)) {
      wire(M.seam, [[x + 0.035, bottom + 0.002, z + 0.012], [x + 0.035, bottom - 0.035, z + 0.012]], 0.0017, 5);
      soft(M.top, x + 0.035, bottom - 0.065, z + 0.013, 0.046, 0.061, 0.004, 0.004);
      print(M.print, i === 1 ? 2 : i === 2 ? 3 : 4, x + 0.035, bottom - 0.065, z + 0.0152, 0.041, 0.055);
    }
  }
  // A friendly small sign hangs from the crossbar, facing the catalog front (+z).
  const signX = -spread / 2 + spread * Math.floor(count / 2) / (count - 1);
  for (const dx of [-0.07, 0.07]) wire(M.seam, [[signX + dx, H - 0.185, 0.029], [signX + dx, H - 0.247, 0.029]], 0.0018, 5);
  soft(M.top, signX, H - 0.285, 0.036, 0.222, 0.076, 0.006, 0.006);
  print(M.print, 0, signX, H - 0.285, 0.0392, 0.212, 0.066);
}

function stand(row, variant) {
  const { w: W, d: D, h: H } = row, legX = W * 0.385185185, under = H - 0.055, topY = 0.68235, lowY = 0.01235, out = D * 0.35483871, angle = Math.atan2(2 * out, topY - lowY);
  soft(M.top, 0, H - 0.0275, 0, W, 0.055, D, 0.016, { seg: 2, res: 0.24 });
  for (const sz of [-1, 1]) soft(M.wood, 0, under - 0.017, sz * (D * 0.32), W * 0.79, 0.033, 0.024, 0.006);
  for (const sx of [-1, 1]) {
    const x = sx * legX;
    for (const dir of [-1, 1]) {
      beam(M.wood, [x, lowY + 0.006, dir * out], [x, topY, -dir * out], 0.045 * W / 1.35, 0.045 * D / 0.62, { uv: 0.7 });
      const cap = soft(M.rubber, x, lowY + 0.009, dir * out, 0.047 * W / 1.35, 0.017, 0.047 * D / 0.62, 0.004);
      transform(cap, { rotX: -dir * angle * 180 / Math.PI, about: [x, lowY + 0.009, dir * out] });
      soft(M.metal, x, under - 0.004, dir * (out - 0.006), 0.065, 0.026, 0.046, 0.004);
    }
    disc(M.metal, x + sx * 0.034, (topY + lowY) / 2, 0, 0.023, 'x', 0.006);
    disc(M.rubber, x + sx * 0.038, (topY + lowY) / 2, 0, 0.008, 'x', 0.003);
    // Two-piece locking stay and its rivet at the underside of each folding trestle.
    beam(M.metal, [x + sx * 0.027, under - 0.048, -out * 0.7], [x + sx * 0.027, under - 0.1, 0], 0.012, 0.007);
    beam(M.metal, [x + sx * 0.027, under - 0.1, 0], [x + sx * 0.027, under - 0.048, out * 0.7], 0.012, 0.007);
    disc(M.metal, x + sx * 0.034, under - 0.1, 0, 0.009, 'x');
  }
  for (let i = 0; i < variant; i++) {
    const y = H * 0.3275 + i * 0.12, z = -out + (y - lowY) * Math.tan(angle);
    beam(M.frame, [-legX, y, z], [legX, y, z], 0.022, 0.025, { res: 0.35 });
    for (const sx of [-1, 1]) soft(M.metal, sx * (legX - 0.018), y, z, 0.018, 0.029, 0.032, 0.004);
  }
  // Cloth runner stops well inside both ends, retaining the full catalog display surface height.
  const runnerX = -W * 0.18, rw = W * 0.27;
  soft(M.fabricA, runnerX, H + 0.0005, 0, rw, 0.0014, D - 0.012, 0.0006, { res: 10 });
  panel(M.fabricA, runnerX, H - 0.05, D / 2 - 0.006, [[-rw / 2, -0.11], [rw / 2, -0.11], [rw / 2, 0.048], [-rw / 2, 0.048]], 0.005, 0.001);
  for (const dx of [-rw * 0.4, rw * 0.4]) {
    beam(M.seam, [runnerX + dx, H + 0.0013, -D / 2 + 0.019], [runnerX + dx, H + 0.0013, D / 2 - 0.009], 0.0025, 0.001);
    beam(M.seam, [runnerX + dx, H - 0.151, D / 2 - 0.003], [runnerX + dx, H - 0.003, D / 2 - 0.003], 0.0025, 0.001);
  }
  // Small visible running stitches finish the cloth hem without adding an extra texture.
  for (let i = 0; i < 12; i++) box(M.seam, runnerX - rw * 0.43 + rw * 0.86 * i / 11, H - 0.151, D / 2 - 0.0032, 0.006, 0.0016, 0.001);
  // Spare price ticket and its string lie flat, leaving the tabletop free for the game's display items.
  const tx = W * 0.16, tz = D * 0.12;
  soft(M.top, tx, H + 0.0018, tz, 0.15, 0.0016, 0.044, 0.0006);
  print(M.print, variant === 1 ? 6 : 7, tx, H + 0.00265, tz, 0.144, 0.039, 'up');
  const string = wire(M.seam, [[tx - 0.07, 0, 0], [tx - 0.09, 0.015, 0], [tx - 0.115, 0.008, 0], [tx - 0.12, -0.01, 0], [tx - 0.1, -0.016, 0]], 0.0012, 5);
  transform(string, { rotX: 90, move: [0, H + 0.0017, tz] });
  // Clip-on price card, edge strip and a carrying handle tucked below the rear lip.
  soft(M.trim, W * 0.19, H - 0.046, D / 2 - 0.002, W * 0.27, 0.016, 0.005, 0.002);
  for (const dx of [-0.08, 0.08]) soft(M.metal, W * 0.19 + dx, H - 0.071, D / 2 - 0.008, 0.012, 0.055, 0.014, 0.003);
  soft(M.top, W * 0.19, H - 0.105, D / 2 - 0.006, 0.265, 0.068, 0.009, 0.008);
  print(M.print, 1, W * 0.19, H - 0.105, D / 2 - 0.0013, 0.25, 0.06);
  wire(M.rubber, [[-0.083, under - 0.01, -D / 2 + 0.027], [-0.083, under - 0.055, -D / 2 + 0.027], [-0.066, under - 0.067, -D / 2 + 0.027], [0.066, under - 0.067, -D / 2 + 0.027], [0.083, under - 0.055, -D / 2 + 0.027], [0.083, under - 0.01, -D / 2 + 0.027]], 0.005, 8);
  if (variant > 1) {
    print(M.print, 10, W * 0.3, under - 0.043, -D / 2 + 0.025, 0.09, 0.034, '-z');
  }
}

export default async function make(row) {
  const variant = Number(row.short.match(/-(\d{3})-v1$/)?.[1]);
  if (variant < 1 || variant > 3) throw new Error(`prp097: unknown variant ${row.short}`);
  const isRack = row.short.includes('garment-rack');
  const result = await materials(row, variant);
  if (isRack) rack(row, variant); else stand(row, variant);
  fit(row);
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`prp097: ${row.short} has ${points} points, limit 6000`);
  return { ...result, bake: { strength: 0.28, far: 0.15 } };
}

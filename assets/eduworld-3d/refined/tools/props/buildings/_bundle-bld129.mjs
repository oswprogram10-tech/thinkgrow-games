import { box, roundedBox, cylinder } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { GLASS, DOOR_GLASS, ROOF, CANOPY, rgb, bundleTextures, patch, pot, bench, hipRoof, framedWindow } from './_bundle-bld129-details.mjs';

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const expanded = H > 10, business = row.short.includes('-09-'), look = (business ? 2 : 0) + (expanded ? 1 : 0);
  const textures = await bundleTextures(), materials = [], M = {};
  const col = (key, value) => { M[key] = materials.push({ name: key, color: value }) - 1; };
  const pal = (key, value, k) => col(key, rgb(value, k));
  pal('wall', expanded ? P.peach : P.butter);
  pal('trim', P.cream);
  pal('accent', business ? (expanded ? P.clay : P.navy) : (expanded ? P.navy : P.teal));
  pal('stone', P.sand);
  pal('metal', P.warmGrey, 0.8);
  pal('white', P.ivory);
  pal('pot', expanded ? P.clay : P.teal);
  pal('leaf', P.teal, 0.56);
  pal('flower', business ? P.butter : P.blush);
  pal('soil', P.charcoal, 0.55);
  pal('brass', P.brass, 0.8);
  col('glass', GLASS);
  col('doorGlass', DOOR_GLASS);
  col('roof', ROOF);
  col('canopy', CANOPY);
  for (const [key, texture] of [['sign', 0], ['labels', 1], ['interior', 2], ['wood', 3]]) M[key] = materials.push({ name: key, texture }) - 1;

  // Original dimensions, including the offset canopy and the back roof edge.
  const bw = W - 0.5, bd = D - 1.025, bz = -0.2625, front = row.entrance.z - 0.22, back = bz - bd / 2;
  const tx = expanded ? -bw * 0.09 : 0, tz = -0.4125;
  const tw = bw * (expanded ? 0.75 : 0.83), td = bd * (expanded ? 0.8 : 0.86);
  const floors = expanded ? 5 : 3, towerBase = 2.62, floorH = 1.45, towerTop = towerBase + floors * floorH;
  const gf = tz + td / 2, gb = tz - td / 2;

  // The original solid podium remains solid, with the same roof and canopy.
  box(M.stone, 0, 0.09, bz, W - 0.35, 0.18, D - 0.875);
  box(M.wall, 0, 1.33, bz, bw, 2.3, bd);
  box(M.accent, 0, 0.255, front + 0.008, bw, 0.15, 0.016);
  for (const sx of [-1, 1]) box(M.accent, sx * (bw / 2 + 0.008), 0.255, bz, 0.016, 0.15, bd);
  box(M.accent, 0, 0.255, back - 0.008, bw, 0.15, 0.016);
  box(M.roof, 0, 2.545, bz, W - 0.1, 0.13, D - 0.625);
  for (const s of [-1, 1]) {
    box(M.trim, s * (W / 2 - 0.05), 2.62, bz, 0.1, 0.28, D - 0.625);
    box(M.trim, 0, 2.62, bz + s * (D - 0.625) / 2, W - 0.1, 0.28, 0.1);
  }

  // Clean, flat original glazing, original 55 mm posts and 80 mm floor bands.
  box(M.stone, tx, 2.54, tz, tw + 0.15, 0.16, td + 0.15);
  box(M.glass, tx, (towerBase + towerTop) / 2, tz, tw, towerTop - towerBase, td);
  const gridHalf = tw / 2 - 0.15, bay = gridHalf / 2;
  for (let j = 0; j < 5; j++) box(M.trim, tx - gridHalf + j * bay, (towerBase + towerTop) / 2, gf + 0.0225, 0.055, towerTop - towerBase, 0.045);
  for (const s of [-1, 1]) box(M.trim, tx + s * (tw / 2 + 0.0225), (towerBase + towerTop) / 2, tz + td / 2 - 0.12, 0.045, towerTop - towerBase, 0.055);
  for (let i = 0; i < floors; i++) {
    const y = towerBase + i * floorH;
    box(M.trim, tx, y + floorH + 0.04, tz, tw + 0.06, 0.08, td + 0.06);
    // Small, deliberately varied interior scenes between the structural frames.
    for (let j = 0; j < 4; j++) patch(M.interior, tx - gridHalf + bay * (j + 0.5), y + 0.71, gf + 0.005, bay - 0.055, 1.29, '+z', [((i + j + look) % 2) * 128, Math.floor(((i + j + look) % 4) / 2) * 128, 128, 128]);
    for (const s of [-1, 1]) {
      patch(M.interior, tx + s * (tw / 2 + 0.005), y + 0.71, tz + 0.08, td * 0.69, 1.29, s > 0 ? '+x' : '-x', [(i % 2) * 128, (business ? 1 : 0) * 128, 128, 128]);
    }
    box(M.accent, tx + tw / 2 + 0.013, y + 0.93, gf - 0.32, 0.026, 0.19, 0.25);
    patch(M.labels, tx + tw / 2 + 0.029, y + 0.93, gf - 0.32, 0.23, 0.17, '+x', [i * 48, 208, 48, 48]);
    patch(M.interior, tx, y + 0.71, gb - 0.005, tw * 0.75, 1.29, '-z', [(i % 2) * 128, 128, 128, 128]);
  }
  box(M.roof, tx, towerTop + 0.065, tz, tw + 0.4, 0.13, td + 0.4);
  for (const s of [-1, 1]) {
    box(M.trim, tx + s * (tw / 2 + 0.2), towerTop + 0.14, tz, 0.1, 0.28, td + 0.4);
    box(M.trim, tx, towerTop + 0.14, tz + s * (td / 2 + 0.2), tw + 0.4, 0.28, 0.1);
  }

  // Original B rooftop room, shortened hip ridge, eaves, and exact 12 m apex.
  if (expanded) {
    const px = tx - 0.3, pz = -0.4625, pw = tw * 0.58, pd = td * 0.65;
    box(M.stone, px, 10.02, pz, pw + 0.15, 0.16, pd + 0.15);
    box(M.wall, px, 10.7, pz, pw, 1.2, pd);
    hipRoof(M.roof, px, 11.3, pz, pw + 0.4, pd + 0.4, 0.7);
    for (const s of [-1, 1]) {
      box(M.roof, px + s * (pw / 2 + 0.2), 11.3, pz, 0.1, 0.12, pd + 0.4);
      box(M.roof, px, 11.3, pz + s * (pd / 2 + 0.2), pw + 0.4, 0.12, 0.1);
    }
    framedWindow(M, '+z', px, 10.76, pz + pd / 2, pw * 0.44, 0.48, business ? 1 : 0);
    for (let i = 0; i < 4; i++) box(M.metal, px + pw / 2 + 0.012, 10.58 + i * 0.09, pz, 0.024, 0.025, 0.46);
  } else {
    // A's very low vents stay below the existing parapet, preserving its height.
    for (const dx of [-0.65, 0.65]) {
      box(M.metal, tx + dx, towerTop + 0.175, tz - 0.7, 0.35, 0.09, 0.4);
      box(M.white, tx + dx, towerTop + 0.235, tz - 0.7, 0.43, 0.03, 0.48);
    }
  }

  // Same green canopy, same projection, height and width as the source.
  const cw = bw * 0.6, cz = D / 2 - 0.425, ez = row.entrance.z;
  roundedBox(M.canopy, 0, 2.115, cz, cw, 0.13, 0.85, 0.025, { seg: 1, res: 6 });
  for (const sx of [-1, 1]) box(M.trim, sx * (cw / 2 - 0.09), 2.183, cz, 0.045, 0.006, 0.76);
  box(M.accent, 0, 2.27, D / 2 - 0.07, cw - 0.12, 0.36, 0.12);
  patch(M.sign, 0, 2.27, D / 2 - 0.008, cw - 0.18, 0.33, '+z', [0, look * 64, 512, 64], [512, 256]);
  for (const sx of [-1, 1]) box(M.metal, sx * (cw / 2 - 0.35), 2.04, front + 0.14, 0.045, 0.045, 0.28);

  // Door leaf is at the catalog entrance; return jambs physically meet the wall.
  for (const sx of [-1, 1]) box(M.trim, sx * 0.505, 1.09, ez - 0.115, 0.1, 1.82, 0.27);
  box(M.trim, 0, 1.95, ez - 0.115, 1.11, 0.1, 0.27);
  box(M.doorGlass, 0, 1.045, ez - 0.035, 0.91, 1.73, 0.07);
  for (const x of [-0.415, 0, 0.415]) box(M.brass, x, 1.045, ez + 0.009, 0.018, 1.65, 0.018);
  for (const y of [0.23, 1.87]) box(M.brass, 0, y, ez + 0.009, 0.85, 0.025, 0.018);
  box(M.brass, 0.285, 1.07, ez + 0.055, 0.025, 0.38, 0.026);
  for (const y of [0.9, 1.24]) box(M.brass, 0.285, y, ez + 0.028, 0.025, 0.025, 0.055);
  box(M.stone, 0, 0.045, ez + 0.16, 1.36, 0.09, 0.37);
  box(M.trim, 0, 0.135, ez + 0.045, 1.18, 0.09, 0.25);
  patch(M.labels, -0.205, 1.46, ez + 0.021, 0.35, 0.145, '+z', [0, 152, 96, 40]);

  // The little original office window remains in its original position.
  framedWindow(M, '+z', -bw * 0.28, 1.475, front, 1.1, 0.75, business ? 1 : 0);
  box(M.accent, -bw * 0.28, 1.015, front + 0.028, 1.22, 0.1, 0.056);
  box(M.accent, 0.77, 1.69, front + 0.025, 0.39, 0.26, 0.05);
  patch(M.labels, 0.77, 1.69, front + 0.054, 0.34, 0.22, '+z', [look * 64, 0, 64, 42]);
  box(M.metal, 0.77, 2, front + 0.06, 0.1, 0.09, 0.12);
  box(M.brass, 0.77, 1.94, front + 0.135, 0.18, 0.045, 0.19);
  roundedBox(M.white, 0.77, 1.885, front + 0.135, 0.11, 0.1, 0.11, 0.02, { seg: 1, res: 3 });
  box(M.accent, -0.77, 1.14, front + 0.05, 0.28, 0.28, 0.1);
  box(M.metal, -0.77, 1.205, front + 0.105, 0.21, 0.018, 0.012);
  patch(M.labels, -0.77, 1.09, front + 0.104, 0.19, 0.1, '+z', [192, 152, 64, 40]);

  pot(M, -0.91, 0, ez + 0.12, 0.88, !expanded);
  pot(M, 0.99, 0, ez + 0.12, 0.9, expanded);
  bench(M, bw / 2 - 0.85, ez + 0.13, business ? 1.35 : 1.1);
  const binX = -bw / 2 + 0.35;
  roundedBox(M.accent, binX, 0.3, ez + 0.09, 0.34, 0.6, 0.31, 0.03, { seg: 1, res: 3 });
  box(M.metal, binX, 0.615, ez + 0.09, 0.36, 0.05, 0.33);
  box(M.soil, binX, 0.48, ez + 0.25, 0.22, 0.055, 0.012);
  // A wall-mounted information board on the right remains readable beside the bench.
  const infoX = bw / 2 - 0.85;
  box(M.accent, infoX, 1.48, front + 0.03, 0.68, 0.66, 0.06);
  patch(M.labels, infoX, 1.48, front + 0.064, 0.6, 0.54, '+z', [expanded ? 128 : 0, 48, 128, 96]);

  // Side wall: the outdoor condenser and its brackets have real wall contact.
  box(M.white, bw / 2 + 0.11, 1.08, -0.7, 0.22, 0.59, 0.86);
  for (const dz of [-0.3, 0.3]) box(M.metal, bw / 2 + 0.115, 0.76, -0.7 + dz, 0.23, 0.06, 0.07);
  cylinder(M.metal, bw / 2 + 0.226, 1.08, -0.79, 0.22, 0.012, { axis: 'x', seg: 10, res: 5 });
  cylinder(M.white, bw / 2 + 0.236, 1.08, -0.79, 0.06, 0.008, { axis: 'x', seg: 8, res: 5 });
  for (let i = -2; i <= 2; i++) box(M.white, bw / 2 + 0.235, 1.08 + i * 0.065, -0.79, 0.012, 0.014, 0.35);
  for (let i = 0; i < 4; i++) box(M.metal, bw / 2 + 0.225, 0.9 + i * 0.1, -0.4, 0.012, 0.02, 0.13);
  framedWindow(M, '+x', bw / 2, 1.55, 0.8, 0.9, 0.65, 2);
  for (const sx of [-1, 1]) {
    cylinder(M.metal, sx * (bw / 2 + 0.06), 1.35, back + 0.2, 0.035, 2.4, { seg: 8, res: 5 });
    for (const y of [0.6, 2.1]) box(M.metal, sx * (bw / 2 + 0.028), y, back + 0.2, 0.09, 0.055, 0.09);
  }
  cylinder(M.metal, tx - tw / 2 - 0.055, (towerBase + towerTop) / 2, gb + 0.1, 0.03, towerTop - towerBase, { seg: 8, res: 10 });

  // A real framed back door, threshold, step and lever, plus rear office windows.
  const rearX = bw * 0.28, rearFace = back - 0.045;
  box(M.accent, rearX, 1.02, rearFace + 0.015, 0.84, 1.74, 0.06);
  for (const sx of [-1, 1]) box(M.trim, rearX + sx * 0.465, 1.04, rearFace, 0.09, 1.9, 0.09);
  box(M.trim, rearX, 1.95, rearFace, 1.02, 0.08, 0.09);
  box(M.stone, rearX, 0.065, back - 0.095, 1.14, 0.13, 0.23);
  box(M.brass, rearX - 0.25, 1.03, rearFace - 0.055, 0.18, 0.025, 0.06);
  box(M.glass, rearX, 1.52, rearFace - 0.02, 0.51, 0.36, 0.016);
  patch(M.labels, rearX, 1.16, rearFace - 0.02, 0.39, 0.16, '-z', [96, 152, 96, 40]);
  framedWindow(M, '-z', -bw * 0.3, 1.52, back, 1.03, 0.68, 1);
  framedWindow(M, '-z', 0, 1.52, back, 1.03, 0.68, 3);

  // A compact rooftop cistern sits on the original podium's exposed right edge.
  const tankX = (tx + tw / 2 + W / 2 - 0.12) / 2, tankZ = -1.15;
  for (const dx of [-0.14, 0.14]) box(M.metal, tankX + dx, 2.66, tankZ, 0.07, 0.1, 0.42);
  cylinder(M.white, tankX, 3, tankZ, 0.23, 0.58, { seg: 10, res: 5 });
  for (const y of [2.76, 3.25]) cylinder(M.metal, tankX, y, tankZ, 0.236, 0.035, { seg: 10, res: 5 });
  cylinder(M.metal, tankX, 3.31, tankZ, 0.09, 0.04, { seg: 8, res: 5 });
  box(M.metal, tankX, 2.79, tankZ + 0.3, 0.05, 0.16, 0.17);

  // A small planted trough rests on the front roof terrace, below the glazing.
  const planterX = tx - tw * 0.27, planterZ = gf + 0.31;
  roundedBox(M.pot, planterX, 2.715, planterZ, 0.94, 0.21, 0.27, 0.025, { seg: 1, res: 3 });
  box(M.soil, planterX, 2.82, planterZ, 0.85, 0.012, 0.21);
  for (const dx of [-0.29, 0, 0.29]) {
    roundedBox(M.leaf, planterX + dx, 2.91, planterZ, 0.28, 0.19, 0.22, 0.06, { seg: 1, res: 3 });
    if (business) box(M.flower, planterX + dx, 3.015, planterZ, 0.065, 0.04, 0.065);
  }

  return { materials, textures, bake: { strength: 0.15 } };
}

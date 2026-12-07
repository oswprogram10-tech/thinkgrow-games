// Six original passenger cars, with their individual colours and original layout.
// These source models have red lamps at +z and yellow lamps at -z; retain that
// literal orientation, even though the library viewer calls +z the front.
import { cylinder, decal } from '../../kit.mjs';
import { ORIGINALS, MAT as M, materialsFor } from './_bundle-prp141-materials.mjs';
import { roundedBox, turnedX, coachwork, surface, roundedProfile, stripe, bar, atlas, normalizeBounds } from './_bundle-prp141-geometry.mjs';

const small = { seg: 1, res: 10 }, soft = { seg: 2, res: 10 };
const rgbNormal = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };

function sidePane(material, side, x, polygon, r = 0.012) {
  const p = roundedProfile(polygon, r, 2), z0 = Math.min(...polygon.map((q) => q[0])), z1 = Math.max(...polygon.map((q) => q[0])), y0 = Math.min(...polygon.map((q) => q[1])), y1 = Math.max(...polygon.map((q) => q[1]));
  return surface(material, p.map(([z, y]) => [side * x, y, z]), [side, 0, 0], p.flatMap(([z, y]) => [side > 0 ? 1 - (z - z0) / (z1 - z0) : (z - z0) / (z1 - z0), 1 - (y - y0) / (y1 - y0)]));
}

function slopingPane(material, width, y0, y1, zAt, normal) {
  const p = roundedProfile([[-width / 2, y0], [width / 2, y0], [width / 2, y1], [-width / 2, y1]], 0.016, 2);
  return surface(material, p.map(([x, y]) => [x, y, zAt(y)]), normal, p.flatMap(([x, y]) => [x / width + 0.5, 1 - (y - y0) / (y1 - y0)]));
}

function wheel(side, z, B, variant) {
  const y = 0.25, center = [B, y, z];
  // Rounded tread and ivory rims keep the original's light wheel centers.
  turnedX(M.TIRE, side, center, [[-0.065, 0, -1, 0], [-0.065, 0.225, -1, 0], [-0.05, 0.245, -0.6, 0.8], [-0.035, 0.25, 0, 1], [0.035, 0.25, 0, 1], [0.055, 0.243, 0.6, 0.8], [0.065, 0.225, 1, 0], [0.065, 0.148, 1, 0]], 20);
  turnedX(M.RIM, side, center, [[0.066, 0.157, 1, 0], [0.066, 0, 1, 0]], 16);
  turnedX(M.RIM, side, center, [[0.067, 0.144, 0, 1], [0.078, 0.146, 0.6, 0.8], [0.084, 0.139, 1, 0], [0.084, 0.11, 1, 0]], 20);
  const spokes = variant === 0 ? 3 : variant === 1 ? 4 : 5;
  for (let i = 0; i < spokes; i++) {
    const a = i / spokes * Math.PI * 2 + 0.15, b = a + 0.15;
    bar(M.BUMPER, [side * (B + 0.087), y + Math.cos(a) * 0.026, z + Math.sin(a) * 0.026], [side * (B + 0.087), y + Math.cos(b) * 0.126, z + Math.sin(b) * 0.126], 0.018);
  }
  turnedX(M.BUMPER, side, center, [[0.087, 0.043, 0, 1], [0.097, 0.037, 1, 0], [0.097, 0, 1, 0]], 12);
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + Math.PI / 4;
    const cy = y + Math.cos(a) * 0.028, cz = z + Math.sin(a) * 0.028;
    surface(M.HANDLE, Array.from({ length: 5 }, (_, j) => [side * (B + 0.098), cy + Math.cos(j / 5 * Math.PI * 2) * 0.006, cz + Math.sin(j / 5 * Math.PI * 2) * 0.006]), [side, 0, 0]);
  }
  // A valve stem and shallow tread marks; all remain within the original tire.
  bar(M.ARM, [side * (B + 0.08), y + 0.111, z - 0.052], [side * (B + 0.09), y + 0.127, z - 0.058], 0.009);
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2;
    const p = [side * (B + 0.057), y + Math.cos(a) * 0.235, z + Math.sin(a) * 0.235], q = [side * (B + 0.058), y + Math.cos(a + 0.027) * 0.218, z + Math.sin(a + 0.027) * 0.218];
    stripe(M.CHASSIS, [p, q], [side, 0, 0], 0.006);
  }
}

function lamp(end, x, D, material, lens) {
  const z = end * (D / 2 - 0.018), y = 0.5737;
  roundedBox(M.BUMPER, x, y, z - end * 0.014, 0.193, 0.114, 0.036, 0.012, soft);
  roundedBox(material, x, y, end * (D / 2 - 0.0125), 0.17, 0.09, 0.025, 0.009, soft);
  const p = decal(lens, x, y, end * (D / 2 + 0.00005), 0.145, 0.065, end > 0 ? '+z' : '-z');
  atlas(p, [274, 218, 220, 60]);
  for (const k of [-1, 1]) roundedBox(M.HANDLE, x, y + k * 0.033, end * (D / 2 - 0.0001), 0.12, 0.003, 0.001, 0.0004, small);
}

export default async function make(row) {
  const look = ORIGINALS[row.short];
  if (!look) throw Error(`prp141: unknown original ${row.short}`);
  const { van, variant } = look, { w: W, d: D, h: H } = row;
  const B = (W / 2 - 0.175) / 0.91, C = B * 0.91, L = D - 0.135;
  const base = 0.3437, belt = 0.7337, cabinBase = 0.6937, glassBottom = 0.7637, glassTop = H - 0.06;
  const front0 = -L * 0.26, front1 = front0 + 0.24, rear0 = L * (van ? 0.36 : 0.23), rear1 = rear0 - (van ? 0.12 : 0.23), wheelZ = L * 0.32;

  roundedBox(M.CHASSIS, 0, 0.2937, 0, B * 1.48, 0.12, L * 0.86, 0.025, small);
  for (const z of [-wheelZ, wheelZ]) cylinder(M.CHASSIS, 0, 0.25, z, 0.034, B * 2.04, { axis: 'x', seg: 8, res: 10 });
  for (let i = 0; i <= variant; i++) roundedBox(M.BUMPER, 0, 0.232, (i - variant / 2) * 0.3, B * 1.7, 0.023, 0.04, 0.006, small);

  const body = [[-L / 2, base], [-L / 2, 0.5837], [-L * 0.38, belt], [L * 0.4, belt], [L / 2, 0.6237], [L / 2, base]];
  // Small wheel openings reveal the top of the original four tires.
  for (const z of [wheelZ, -wheelZ]) {
    const radius = 0.268, start = Math.asin((base - 0.25) / radius);
    for (let i = 0; i <= 10; i++) {
      const a = start + (Math.PI - 2 * start) * i / 10; body.push([z + radius * Math.cos(a), 0.25 + radius * Math.sin(a)]);
    }
  }
  coachwork(M.BODY, B, body, 0.016);
  coachwork(M.BODY, C, [[front0, cabinBase], [front1, H], [rear1, H], [rear0, cabinBase]], 0.016);

  const panes = van ? 3 : 2, topStart = front1 + 0.025, topEnd = rear1 - 0.025, cabinLength = rear0 - front0;
  for (const side of [-1, 1]) {
    for (let i = 0; i < panes; i++) {
      const t0 = topStart + (topEnd - topStart) * i / panes + (i ? 0.025 : 0), t1 = topStart + (topEnd - topStart) * (i + 1) / panes - (i < panes - 1 ? 0.025 : 0);
      const b0 = i ? t0 : front0 + 0.055, b1 = i < panes - 1 ? t1 : rear0 - 0.055;
      sidePane(M.GAP, side, C + 0.006, [[b0 - 0.007, glassBottom - 0.007], [t0 - 0.007, glassTop + 0.007], [t1 + 0.007, glassTop + 0.007], [b1 + 0.007, glassBottom - 0.007]]);
      sidePane(M.GLASS, side, C + 0.007, [[b0, glassBottom], [t0, glassTop], [t1, glassTop], [b1, glassBottom]]);
      const z0 = i ? topStart + (topEnd - topStart) * i / panes : front0 + 0.055, z1 = i < panes - 1 ? topStart + (topEnd - topStart) * (i + 1) / panes : rear0 - 0.055;
      stripe(M.GAP, [[side * (B + 0.001), 0.716, z0], [side * (B + 0.001), 0.455, z0 + 0.025], [side * (B + 0.001), 0.432, z0 + 0.055], [side * (B + 0.001), 0.432, z1 - 0.04], [side * (B + 0.001), 0.456, z1 - 0.015], [side * (B + 0.001), 0.716, z1]], [side, 0, 0], 0.005);
      const handleZ = front0 + (i + 0.58) / panes * cabinLength;
      roundedBox(M.GAP, side * (B + 0.002), 0.6037, handleZ, 0.006, 0.035, 0.15, 0.01, small);
      roundedBox(M.HANDLE, side * (B + 0.014), 0.6077, handleZ, 0.021, 0.022, 0.126, 0.008, small);
      cylinder(M.BUMPER, side * (B + 0.026), 0.608, handleZ + 0.049, 0.006, 0.002, { axis: 'x', seg: 6, res: 10 });
    }
    stripe(M.GAP, [[side * (B + 0.002), 0.72, front0 + 0.05], [side * (B + 0.002), 0.72, rear0 - 0.05]], [side, 0, 0], 0.005);
    roundedBox(M.BUMPER, side * (B - 0.004), 0.372, 0, 0.023, 0.024, wheelZ * 2 - 0.54, 0.008, small);
    // Mirror arms retain their original forward-cabin location and exact width.
    const mirrorZ = front0 + 0.17;
    roundedBox(M.ARM, side * (C + 0.055), 0.7737, mirrorZ, 0.11, 0.024, 0.024, 0.007, small);
    roundedBox(M.BODY, side * (W / 2 - 0.055), 0.7937, mirrorZ, 0.11, 0.08, 0.1, 0.018, soft);
    roundedBox(M.BUMPER, side * (W / 2 - 0.055), 0.7937, mirrorZ + 0.051, 0.078, 0.055, 0.006, 0.014, small);
    decal(M.GLASS, side * (W / 2 - 0.055), 0.7937, mirrorZ + 0.0541, 0.063, 0.039, '+z');
    // Fuel cap and small amber fender repeater.
    const fuel = rear0 + (L / 2 - rear0) * 0.48;
    sidePane(M.GAP, side, B + 0.001, [[fuel - 0.06, 0.605], [fuel - 0.06, 0.687], [fuel + 0.06, 0.687], [fuel + 0.06, 0.605]], 0.018);
    sidePane(M.BODY, side, B + 0.002, [[fuel - 0.054, 0.611], [fuel - 0.054, 0.681], [fuel + 0.054, 0.681], [fuel + 0.054, 0.611]], 0.015);
    roundedBox(M.HEAD, side * (B + 0.003), 0.642, front0 - 0.11, 0.008, 0.023, 0.053, 0.007, small);
    if (van) {
      roundedBox(M.GAP, side * (B + 0.002), 0.658, 0.38, 0.006, 0.026, 0.28, 0.009, small);
      roundedBox(M.RIM, side * (B + 0.013), 0.6837, 0.38, 0.022, 0.025, 0.25, 0.008, small);
      stripe(M.GAP, [[side * (B + 0.003), 0.69, -0.02], [side * (B + 0.003), 0.69, rear0 - 0.02]], [side, 0, 0], 0.004);
    }
    for (const z of [-wheelZ, wheelZ]) wheel(side, z, B, variant);
  }

  const t = (y) => (y - cabinBase) / (H - cabinBase), frontAt = (y) => front0 + (front1 - front0) * t(y) - 0.009, rearAt = (y) => rear0 + (rear1 - rear0) * t(y) + 0.009;
  const nf = rgbNormal([0, (front1 - front0) / (H - cabinBase), -1]), nr = rgbNormal([0, (rear0 - rear1) / (H - cabinBase), 1]);
  slopingPane(M.GAP, C * 1.75, glassBottom - 0.008, glassTop + 0.008, (y) => frontAt(y) + 0.001, nf);
  slopingPane(M.GLASS, C * 1.72, glassBottom, glassTop, frontAt, nf);
  slopingPane(M.GAP, C * 1.75, glassBottom - 0.008, glassTop + 0.008, (y) => rearAt(y) - 0.001, nr);
  slopingPane(M.GLASS, C * 1.72, glassBottom, glassTop, rearAt, nr);
  for (const x of [-0.21, 0.21]) {
    const y = glassBottom + 0.028;
    bar(M.ARM, [x - 0.02, y - 0.009, frontAt(y - 0.009) - 0.003], [x + 0.06, y + 0.035, frontAt(y + 0.035) - 0.003], 0.008);
    stripe(M.ARM, [[x - 0.065, y + 0.037, frontAt(y + 0.037) - 0.005], [x + 0.13, y + 0.059, frontAt(y + 0.059) - 0.005]], nf, 0.009);
  }
  const stickerY = glassBottom + 0.064, stickerX = -C * 0.55;
  const sticker = surface(M.PRINT, [[stickerX - 0.058, stickerY - 0.025, frontAt(stickerY - 0.025) - 0.006], [stickerX + 0.058, stickerY - 0.025, frontAt(stickerY - 0.025) - 0.006], [stickerX + 0.058, stickerY + 0.025, frontAt(stickerY + 0.025) - 0.006], [stickerX - 0.058, stickerY + 0.025, frontAt(stickerY + 0.025) - 0.006]], nf, [0, 1, 1, 1, 1, 0, 0, 0]);
  atlas(sticker, [274, 6, 220, 88]);
  if (van) {
    const y = glassBottom + 0.038;
    stripe(M.ARM, [[-0.17, y, rearAt(y) + 0.004], [0.11, y + 0.012, rearAt(y + 0.012) + 0.004]], nr, 0.008);
  }

  // Hood/trunk panel gaps and the original one/two/three shallow ivory strips.
  for (const x of [-B * 0.74, B * 0.74]) stripe(M.GAP, [[x, belt + 0.001, -L * 0.375], [x, belt + 0.001, front0 - 0.018]], [0, 1, 0], 0.004);
  stripe(M.GAP, [[-B * 0.74, belt + 0.001, front0 - 0.018], [B * 0.74, belt + 0.001, front0 - 0.018]], [0, 1, 0], 0.004);
  for (let i = 0; i <= variant; i++) roundedBox(M.RIM, 0, belt + 0.002, -L * 0.38 + 0.034 + i * 0.045, B * 1.48, 0.006, 0.018, 0.003, small);
  if (!van) {
    for (const x of [-B * 0.74, B * 0.74]) stripe(M.GAP, [[x, belt + 0.001, rear0 + 0.018], [x, belt + 0.001, L * 0.393]], [0, 1, 0], 0.004);
    stripe(M.GAP, [[-B * 0.74, belt + 0.001, L * 0.393], [B * 0.74, belt + 0.001, L * 0.393]], [0, 1, 0], 0.004);
  }
  for (const end of [-1, 1]) {
    roundedBox(M.BODY, 0, 0.54, end * (L / 2 + 0.022), B * 1.9, 0.16, 0.078, 0.018, soft);
    roundedBox(M.BUMPER, 0, 0.4237, end * (L / 2 + 0.025), B * 1.8, 0.08, 0.07, 0.02, soft);
    roundedBox(M.CHASSIS, 0, 0.4187, end * (L / 2 + 0.061), B * 1.48, 0.027, 0.006, 0.003, small);
    for (const x of [-B * 0.64, B * 0.64]) lamp(end, x, D, end > 0 ? M.TAIL : M.HEAD, end > 0 ? M.LENS_TAIL : M.LENS_HEAD);
    roundedBox(M.GAP, 0, 0.514, end * (D / 2 - 0.005), 0.294, 0.067, 0.006, 0.009, small);
    atlas(decal(M.PRINT, 0, 0.514, end * (D / 2 - 0.0015), 0.277, 0.052, end > 0 ? '+z' : '-z'), [1, look.plate * 48 + 1, 254, 46]);
    for (const side of [-1, 1]) {
      const x = side * B * 0.68, z = end * (L / 2 + 0.061);
      surface(M.CHASSIS, Array.from({ length: 7 }, (_, i) => [x + Math.cos(i / 7 * Math.PI * 2) * 0.007, 0.425 + Math.sin(i / 7 * Math.PI * 2) * 0.007, z]), [0, 0, end]);
    }
    stripe(M.WEAR, [[B * 0.72, 0.408, end * (L / 2 + 0.061)], [B * 0.79, 0.411, end * (L / 2 + 0.061)]], [0, 0, end], 0.0025);
    cylinder(M.HANDLE, 0, 0.604, end * (L / 2 + 0.069), 0.016, 0.003, { axis: 'z', seg: 10, res: 10 });
    if (end < 0) {
      for (let i = 0; i < 3; i++) roundedBox(M.BUMPER, 0, 0.558 + i * 0.012, end * (L / 2 + 0.069), 0.235, 0.005, 0.002, 0.0008, small);
    } else {
      roundedBox(M.HANDLE, 0, 0.638, end * (L / 2 + 0.058), 0.092, 0.012, 0.012, 0.004, small);
    }
  }

  normalizeBounds(row);
  return { ...await materialsFor(look), bake: { strength: 0.18, far: 0.12, rays: 32 } };
}

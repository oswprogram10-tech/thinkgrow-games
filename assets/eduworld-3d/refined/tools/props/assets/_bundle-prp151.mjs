import { allParts, transform } from '../../kit.mjs';
import { softBox, profile, rod, quad, wheelRing, sticker, fit } from './_bundle-prp151-geometry.mjs';
import { materialsFor, CELLS } from './_bundle-prp151-materials.mjs';

// Original traffic direction is -z. Keep the +z catalog view at the tailgate.
const Y = 0.2437319780454559;
const interpolate = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);

function pane(m, corners, normal) {
  const center = corners.reduce((a, p) => a.map((v, k) => v + p[k] / 4), [0, 0, 0]);
  const seal = corners.map(p => p.map((v, k) => center[k] + (v - center[k]) * 1.045 - normal[k] * 0.001));
  quad(m.frame, seal, normal);
  const p = quad(m.glass, corners, normal); p.clearGlass = true; return p;
}

function wheels(m, truck, bodyHalf, wheelZ, variant) {
  const r = truck ? 0.27 : 0.25, y = r, thick = 0.13;
  for (const sz of [-1, 1]) {
    rod(m.frame, [-bodyHalf, y, sz * wheelZ], [bodyHalf, y, sz * wheelZ], 0.055);
    for (const sx of [-1, 1]) {
      const x = sx * bodyHalf, z = sz * wheelZ;
      wheelRing(m.rubber, x, y, z, [[-thick / 2, r * 0.59], [-thick / 2, r * 0.87], [-0.046, r], [0.046, r], [thick / 2, r * 0.87], [thick / 2, r * 0.59]], 16);
      const outer = x + sx * (thick / 2 + 0.005);
      const hub = wheelRing(m.ivory, Math.abs(outer), y, z, [[-0.007, r * 0.60], [0.007, r * 0.60], [0.008, 0.003]], 16);
      if (sx < 0) transform(hub, { rotY: 180, about: [0, y, z] });
      softBox(m.steel, outer + sx * 0.012, y, z, 0.015, 0.062, 0.062, 0.012);
      const vents = 5 + variant;
      for (let i = 0; i < vents; i++) {
        const t = i * Math.PI * 2 / vents;
        const cy = y + Math.cos(t) * r * 0.38, cz = z + Math.sin(t) * r * 0.38;
        softBox(m.frame, outer + sx * 0.013, cy, cz, 0.01, 0.024, 0.024, 0.009);
      }
      // Small tread bars sit on the dark sidewall, clear of the floor.
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6, c = Math.cos(a), s = Math.sin(a);
        rod(m.frame, [outer, y + c * r * 0.73, z + s * r * 0.73], [outer, y + c * r * 0.87, z + s * r * 0.87], 0.008);
      }
    }
  }
}

function lamps(m, b, bodyHalf, truck) {
  const end = b + 0.055, y = truck ? 0.546731 : 0.573731, lx = bodyHalf * 0.64;
  for (const sz of [-1, 1]) {
    softBox(m.steel, 0, truck ? 0.396731 : 0.423731, sz * (b + 0.025), bodyHalf * 1.8, 0.08, 0.07, 0.022);
    for (const sx of [-1, 1]) {
      softBox(m.body, sx * lx, y, sz * (b + 0.02), 0.205, 0.125, 0.06, 0.018);
      softBox(sz > 0 ? m.red : m.headlight, sx * lx, y, sz * (end), 0.17, 0.09, 0.025, 0.017);
      softBox(m.ivory, sx * (lx + 0.054), y - 0.019, sz * (end + 0.0128), 0.025, 0.016, 0.002, 0.001);
    }
    softBox(m.frame, 0, y - 0.018, sz * (b + 0.037), 0.32, 0.1, 0.022, 0.008);
    sticker(m.print, truck ? CELLS.plateRoad : CELLS.platePolice, 0, y - 0.018, sz * (b + 0.049), 0.29, 0.072, sz > 0 ? '+z' : '-z');
  }
  // Three inset grille slots preserve the coloured bonnet above them.
  for (let i = 0; i < 3; i++) softBox(m.dark, 0, y + 0.058 + i * 0.018, -b - 0.006, 0.30, 0.009, 0.009, 0.003);
}

function mirrors(m, cx, z, y) {
  for (const s of [-1, 1]) {
    rod(m.dark, [s * (cx - 0.14), y - 0.02, z], [s * (cx - 0.03), y - 0.01, z], 0.02);
    softBox(m.body, s * cx, y, z, 0.11, 0.08, 0.1, 0.019);
    // Reflective faces look toward the driver, as on the original mirrors.
    sticker(m.glass, [0, 0, 512, 512], s * cx, y, z + 0.0505, 0.073, 0.049, '+z');
  }
}

function windscreen(m, halfCab, bottomY, topY, bottomZ, topZ, rear = false) {
  const nx = 0, dy = topY - bottomY, dz = topZ - bottomZ;
  const n = rear ? [nx, -dz / Math.hypot(dy, dz), dy / Math.hypot(dy, dz)] : [nx, dz / Math.hypot(dy, dz), -dy / Math.hypot(dy, dz)];
  const corners = [[halfCab * 0.86, bottomY, bottomZ], [-halfCab * 0.86, bottomY, bottomZ], [-halfCab * 0.86, topY, topZ], [halfCab * 0.86, topY, topZ]];
  pane(m, corners, n);
  if (!rear) for (const s of [-1, 1]) {
    const a = interpolate(corners[s < 0 ? 1 : 0], corners[s < 0 ? 2 : 3], 0.06);
    a[0] = s * halfCab * 0.45;
    const b = [...a]; b[0] += s * halfCab * 0.28; b[1] += 0.073; b[2] += dz / dy * 0.073;
    rod(m.dark, a.map((v, k) => v + n[k] * 0.005), b.map((v, k) => v + n[k] * 0.005), 0.011);
  }
}

function police(m, row, v) {
  const b = (row.d - 0.135) / 2, bw = 0.52 + 0.0125 * v, cab = bw * 0.91;
  const roof = 1.163731978 + v * 0.025, front = -b * 0.52, back = b * 0.46;
  const ft = front + 0.24, bt = back - 0.23;
  softBox(m.frame, 0, 0.293731978, 0, bw * 1.48, 0.12, b * 1.72, 0.035);
  profile(m.body, bw, [[0.343731978, -b], [0.583731978, -b], [0.733731978, -b * 0.76], [0.733731978, b * 0.8], [0.623731978, b], [0.343731978, b]], 0.035);
  profile(m.body, cab, [[0.693731978, front], [roof, ft], [roof, bt], [0.693731978, back]], 0.025);
  wheels(m, false, bw, 0.848 + v * 0.0352, v);
  lamps(m, b, bw, false);
  mirrors(m, cab + 0.12, front + 0.17, 0.793731978);
  const low = 0.763731978, high = roof - 0.06;
  const frontBottom = front + 0.055, frontTop = ft + 0.025, backBottom = back - 0.055, backTop = bt - 0.025, divider = -0.035;
  for (const s of [-1, 1]) {
    const x = s * (cab + 0.006), n = [s, 0, 0];
    pane(m, [[x, low, frontBottom], [x, high, frontTop], [x, high, divider - 0.025], [x, low, divider - 0.025]], n);
    pane(m, [[x, low, divider + 0.025], [x, high, divider + 0.025], [x, high, backTop], [x, low, backBottom]], n);
    softBox(m.ivory, s * (bw + 0.005), 0.613731978, 0, 0.018, 0.15, 0.95, 0.008);
    sticker(m.print, CELLS.police, s * (bw + 0.015), 0.616731978, 0.03, 0.65, 0.105, s > 0 ? '+x' : '-x');
    for (const z of [frontBottom + 0.23, backBottom - 0.23]) {
      softBox(m.dark, s * (bw + 0.008), 0.705, z, 0.014, 0.035, 0.145, 0.012);
      softBox(m.handle, s * (bw + 0.019), 0.709, z, 0.018, 0.021, 0.112, 0.008);
    }
    for (const z of [divider, front + 0.07, back - 0.06]) rod(m.frame, [s * (bw + 0.002), 0.42, z], [s * (bw + 0.002), 0.726, z], 0.006);
    rod(m.steel, [s * (bw + 0.006), 0.42, front + 0.07], [s * (bw + 0.006), 0.42, back - 0.06], 0.013);
    // The fuel flap remains on the coloured rear quarter.
    softBox(m.steel, s * (bw + 0.002), 0.666, b * 0.68, 0.005, 0.074, 0.095, 0.012);
    softBox(m.body, s * (bw + 0.006), 0.666, b * 0.68, 0.006, 0.061, 0.082, 0.011);
  }
  const windowT0 = (low - 0.693731978) / (roof - 0.693731978), windowT1 = (high - 0.693731978) / (roof - 0.693731978);
  windscreen(m, cab, low, high, front + 0.24 * windowT0 - 0.008, front + 0.24 * windowT1 - 0.008);
  windscreen(m, cab, low, high, back - 0.23 * windowT0 + 0.008, back - 0.23 * windowT1 + 0.008, true);
  // Roof pads and feet close the original gap beneath the warning light.
  for (const s of [-1, 1]) softBox(m.steel, s * 0.23, roof + 0.045, 0, 0.065, 0.105, 0.12, 0.012);
  softBox(m.dark, 0, roof + 0.12, 0, 0.64, 0.055, 0.16, 0.014);
  for (const [s, mat] of [[-1, m.blueBeacon], [1, m.redBeacon]]) {
    softBox(mat, s * 0.1728, roof + 0.185, 0, 0.2048, 0.09, 0.14, 0.024);
    for (const zz of [-0.071, 0.071]) for (const dx of [-0.055, 0, 0.055]) softBox(mat, s * 0.1728 + dx, roof + 0.184, zz, 0.009, 0.052, 0.004, 0.002);
  }
  softBox(m.headlight, 0, roof + 0.169, 0, 0.1024, 0.06, 0.13, 0.015);
  sticker(m.print, CELLS.badge, 0, 0.736, -b * 0.7, 0.14, 0.14, 'up');
  sticker(m.print, CELLS.patrol, 0, 0.735, b * 0.69, 0.22, 0.10, 'up');
  for (let i = 0; i <= v; i++) softBox(m.ivory, 0, 0.663731978, -b * 0.76 + i * 0.036, bw * 1.48, 0.022, 0.02, 0.006);
  // An antenna, rain channels and small bumper fixings finish the patrol equipment.
  rod(m.dark, [0.27, roof + 0.007, bt - 0.07], [0.27, roof + 0.172, bt - 0.09], 0.008);
  for (const s of [-1, 1]) {
    rod(m.body, [s * (cab - 0.015), roof + 0.002, ft + 0.025], [s * (cab - 0.015), roof + 0.002, bt - 0.025], 0.012);
    for (const zz of [-1, 1]) softBox(m.handle, s * bw * 0.82, 0.424, zz * (b + 0.061), 0.016, 0.016, 0.008, 0.003);
  }
}

function cargo(m, v) {
  for (let i = 0; i < 2 + v; i++) {
    const x = 0.28 - 0.22 * i;
    softBox(m.ivory, x, 0.608731, 0.55, 0.18, 0.24, 0.60, 0.022);
    softBox(m.handle, x, 0.725, 0.55, 0.17, 0.02, 0.59, 0.009);
    for (const z of [0.36, 0.74]) {
      softBox(m.steel, x, 0.741, z, 0.18, 0.014, 0.027, 0.004);
      softBox(m.steel, x, 0.63, 0.854, 0.04, 0.05, 0.013, 0.004);
    }
    sticker(m.print, CELLS.equipment, x, 0.62, 0.852, 0.14, 0.067, '+z');
  }
}

function truck(m, row, v) {
  const b = (row.d - 0.135) / 2, bw = 0.585, cab = 0.53235;
  const roof = 1.368730536 + v * 0.025, front = -b * 0.988, back = -b * 0.412;
  const ft = front + 0.19, bt = back - 0.08;
  const bedFront = -b * 0.28, bedBack = b * 0.96, bedMiddle = (bedFront + bedBack) / 2, bedDepth = bedBack - bedFront;
  softBox(m.frame, 0, 0.317230536, 0, 0.8658, 0.12, b * 1.72, 0.03);
  softBox(m.body, 0, 0.568730536, -b * 0.7, bw * 2, 0.30, b * 0.6, 0.036);
  profile(m.body, cab, [[0.708730536, front], [roof, ft], [roof, bt], [0.708730536, back]], 0.024);
  softBox(m.wood, 0, 0.438730536, bedMiddle, bw * 2, 0.13, bedDepth, 0.018);
  for (const s of [-1, 1]) softBox(m.body, s * 0.565, 0.628730536, bedMiddle, 0.04, 0.32, bedDepth, 0.012);
  softBox(m.body, 0, 0.628730536, bedBack, 1.17, 0.32, 0.04, 0.012);
  wheels(m, true, bw, b * 0.64, v);
  lamps(m, b, bw, true);
  mirrors(m, 0.65235, front + 0.17, 0.808730536);
  const low = 0.778730536, high = roof - 0.06;
  for (const s of [-1, 1]) {
    const x = s * (cab + 0.006), n = [s, 0, 0];
    if (v === 1) {
      const mid = -b * 0.65;
      pane(m, [[x, low, front + 0.055], [x, high, ft + 0.025], [x, high, mid - 0.025], [x, low, mid - 0.025]], n);
      pane(m, [[x, low, mid + 0.025], [x, high, mid + 0.025], [x, high, bt - 0.025], [x, low, back - 0.055]], n);
    } else pane(m, [[x, low, front + 0.055], [x, high, ft + 0.025], [x, high, bt - 0.025], [x, low, back - 0.055]], n);
    softBox(m.ivory, s * 0.5382, 0.748730536, -b * 0.7, 0.035, 0.025, 0.16, 0.008);
    sticker(m.print, CELLS.road, s * 0.586, 0.633, -b * 0.73, 0.54, 0.105, s > 0 ? '+x' : '-x');
    softBox(m.dark, s * 0.54, 0.72, -b * 0.55, 0.012, 0.035, 0.14, 0.008);
    softBox(m.handle, s * 0.553, 0.725, -b * 0.55, 0.018, 0.022, 0.11, 0.008);
    rod(m.frame, [s * 0.586, 0.44, -b * 0.44], [s * 0.586, 0.709, -b * 0.44], 0.006);
    softBox(m.steel, s * 0.587, 0.428, -b * 0.48, 0.10, 0.025, 0.20, 0.01);
    for (const z of [bedFront + 0.16, bedMiddle, bedBack - 0.16]) {
      softBox(m.body, s * 0.589, 0.628, z, 0.018, 0.27, 0.034, 0.006);
      for (const yy of [0.53, 0.73]) softBox(m.steel, s * 0.603, yy, z, 0.009, 0.017, 0.017, 0.004);
    }
    rod(m.steel, [s * 0.565, 0.791, bedFront + 0.02], [s * 0.565, 0.791, bedBack - 0.025], 0.018);
    softBox(m.steel, s * 0.39, 0.521, bedBack + 0.023, 0.13, 0.055, 0.018, 0.005);
    softBox(m.steel, s * 0.48, 0.729, bedBack + 0.026, 0.06, 0.09, 0.018, 0.008);
  }
  const windowT0 = (low - 0.708730536) / (roof - 0.708730536), windowT1 = (high - 0.708730536) / (roof - 0.708730536);
  windscreen(m, cab, low, high, front + 0.19 * windowT0 - 0.008, front + 0.19 * windowT1 - 0.008);
  windscreen(m, cab, low, high, back - 0.08 * windowT0 + 0.008, back - 0.08 * windowT1 + 0.008, true);
  for (let i = 0; i <= v; i++) softBox(m.ivory, 0, 0.718730536, -b * 0.4 + i * 0.035, 0.9126, 0.045, 0.025, 0.006);
  for (const x of [-0.39, -0.13, 0.13, 0.39]) {
    rod(m.wood, [x, 0.505, bedFront + 0.025], [x, 0.505, bedBack - 0.025], 0.008);
    for (const z of [bedFront + 0.08, bedBack - 0.08]) softBox(m.steel, x, 0.507, z, 0.014, 0.005, 0.014, 0.002);
  }
  cargo(m, v);
  const signZ = b * 0.84, signY = 1.643230536;
  for (const s of [-1, 1]) {
    rod(m.steel, [s * 0.44, 0.438730536, signZ], [s * 0.44, 1.813230536, signZ], 0.05);
    softBox(m.steel, s * 0.44, 0.526, signZ, 0.12, 0.04, 0.12, 0.012);
    softBox(m.steel, s * 0.44, 1.44, signZ, 0.075, 0.055, 0.085, 0.008);
  }
  softBox(m.frame, 0, signY, signZ, 0.98, 0.46, 0.055, 0.018);
  sticker(m.print, CELLS.arrow, 0, signY, signZ + 0.028, 0.94, 0.405, '+z');
  // Keep the plain dark reverse of the original arrow board.
  for (const s of [-1, 1]) softBox(m.steel, s * 0.44, signY, signZ - 0.03, 0.045, 0.27, 0.01, 0.006);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) softBox(m.steel, sx * 0.44, signY + sy * 0.185, signZ + 0.03, 0.018, 0.018, 0.009, 0.004);
  sticker(m.print, CELLS.caution, 0, 0.651, bedBack + 0.0208, 0.58, 0.11, '+z');
  // A shovel lies on the free part of the deck; cases retain their original places.
  rod(m.wood, [-0.34, 0.537, bedFront + 0.24], [-0.34, 0.537, 0.12], 0.029);
  softBox(m.steel, -0.34, 0.53, bedFront + 0.16, 0.17, 0.035, 0.22, 0.025);
  sticker(m.print, CELLS.tools, -0.34, 0.552, bedFront + 0.16, 0.12, 0.055, 'up');
  for (const s of [-1, 1]) {
    // Closed tie-down eyes and a thin chain retain the load behind the tailgate.
    for (const z of [bedFront + 0.25, bedBack - 0.23]) {
      rod(m.steel, [s * 0.54, 0.80, z - 0.035], [s * 0.54, 0.836, z], 0.009);
      rod(m.steel, [s * 0.54, 0.836, z], [s * 0.54, 0.80, z + 0.035], 0.009);
    }
    rod(m.steel, [s * 0.522, 0.72, bedBack - 0.03], [s * 0.495, 0.67, bedBack - 0.10], 0.009);
  }
  // A compact work kit is tied into the clear space ahead of the original cases.
  softBox(m.ivory, 0.24, 0.59, bedFront + 0.23, 0.25, 0.17, 0.24, 0.022);
  softBox(m.handle, 0.24, 0.68, bedFront + 0.23, 0.25, 0.025, 0.24, 0.008);
  rod(m.steel, [0.19, 0.699, bedFront + 0.23], [0.29, 0.699, bedFront + 0.23], 0.018);
  sticker(m.print, CELLS.tools, 0.24, 0.595, bedFront + 0.351, 0.19, 0.08, '+z');
  // Low amber side reflectors do not replace any original coloured panels.
  for (const s of [-1, 1]) for (const z of [bedFront + 0.12, bedBack - 0.12]) softBox(m.amber, s * 0.589, 0.481, z, 0.008, 0.032, 0.08, 0.009);
}

export default async function make(row) {
  const { materials, textures, ids } = await materialsFor(row.short);
  const variant = Number(row.short.match(/-(\d{3})-v1$/)[1]) - 1;
  if (row.short.includes('police-patrol-car')) police(ids, row, variant);
  else truck(ids, row, variant);
  fit(row);
  // A convex cab's broad bounding box otherwise falsely occludes its own glazing.
  // The build still bakes the parts; keep only these four-point glass colours unoccluded.
  for (const p of allParts()) if (p.clearGlass) {
    let colors;
    Object.defineProperty(p, 'colors', { configurable: true, get: () => colors, set: (next) => { colors = next.map(() => 1); } });
  }
  if (textures.length > 6) throw Error('prp151 texture budget exceeded');
  return { materials, textures, bake: { strength: 0.25, far: 0.14 } };
}

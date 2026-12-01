// Source-matched gliders and light aircraft. The source nose is -Z; never rotate the assembly.
import { transform } from '../../kit.mjs';
import { originalModel } from './_bundle-prp168-source.mjs';
import { M, materialsFor } from './_bundle-prp168-materials.mjs';
import { soft, disk, rod, path, ellipsoid, plate, outline, mesh, atlasDecal, atlasUV, finish } from './_bundle-prp168-geometry.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
const unit = v => { const n = Math.hypot(...v) || 1; return v.map(x => x / n); };

function upper(component, x, z) {
  const [cx, cy, cz] = component.center, [rx, ry, rz] = component.size.map(v => v / 2);
  return cy + ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2 - ((z - cz) / rz) ** 2));
}

function canopyRim(body, canopy) {
  const points = [];
  for (let j = 0; j <= 36; j++) {
    const z = canopy.min[2] + canopy.size[2] * j / 36;
    if (upper(canopy, 0, z) <= upper(body, 0, z) + 0.001) continue;
    let a = 0, b = canopy.size[0] / 2 * Math.sqrt(Math.max(0, 1 - ((z - canopy.center[2]) / (canopy.size[2] / 2)) ** 2));
    for (let i = 0; i < 18; i++) {
      const x = (a + b) / 2;
      if (upper(canopy, x, z) > upper(body, x, z)) a = x; else b = x;
    }
    const x = (a + b) / 2; points.push([x, upper(canopy, x, z) + 0.002, z]);
  }
  const sampled = points.filter((_, i) => i % 3 === 0 || i === points.length - 1);
  for (const sign of [-1, 1]) path(M.bodySeam, sampled.map(p => [p[0] * sign, p[1], p[2]]), 0.0055, 5);
  if (sampled.length > 1) for (const t of [0.18, 0.81]) {
    const rim = sampled[Math.round(t * (sampled.length - 1))], arc = [];
    for (let i = 0; i <= 10; i++) {
      const x = rim[0] * (i / 5 - 1); arc.push([x, upper(canopy, x, rim[2]) + 0.004, rim[2]]);
    }
    path(M.body, arc, 0.006, 5);
  }
  // Pair of flush latches follows the canopy edge, so it cannot float beside the fuselage.
  const latch = sampled[Math.floor(sampled.length * 0.60)];
  if (latch) for (const sign of [-1, 1]) {
    soft(M.steel, sign * (latch[0] + 0.003), latch[1] + 0.002, latch[2], 0.022, 0.014, 0.065, 0.005);
    disk(M.navy, sign * (latch[0] + 0.016), latch[1] + 0.004, latch[2], 0.009, 0.009, 'x', 6);
  }
}

function curvedHullLabel(body, side, zCenter, width, height, cell) {
  const P = [], N = [], U = [], I = [], baseAngle = 0.29, rx = body.size[0] / 2, ry = body.size[1] / 2, rz = body.size[2] / 2;
  for (let j = 0; j <= 2; j++) for (let i = 0; i <= 6; i++) {
    const u = i / 6, v = j / 2, z = zCenter + (0.5 - u) * width * side, a = baseAngle + (v - 0.5) * height / ry;
    const f = Math.sqrt(Math.max(0, 1 - ((z - body.center[2]) / rz) ** 2));
    const n = unit([side * Math.cos(a) / rx, Math.sin(a) / ry, (z - body.center[2]) / (rz * rz)]);
    const at = [side * rx * f * Math.cos(a), body.center[1] + ry * f * Math.sin(a), z];
    P.push(...at.map((p, k) => p + n[k] * 0.0017)); N.push(...n); U.push(u, 1 - v);
  }
  for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) {
    const a = j * 7 + i, b = a + 7;
    I.push(a, a + 1, b + 1, a, b + 1, b);
  }
  const p = mesh(M.print, P, I, U, N, true); atlasUV(p, cell);
}

function landingGear(original, variant) {
  const sourceWheels = original.groups[0].filter(c => c.min[1] < 0.001);
  for (const wheel of sourceWheels) {
    const [x, y, z] = wheel.center, side = Math.sign(x), r = wheel.size[2] / 2;
    const tyre = disk(M.tyre, x, y, z, r, wheel.size[0], 'x', 12, 0.009);
    for (let i = 1; i < tyre.positions.length; i += 3) tyre.positions[i] = y + (tyre.positions[i] - y) * wheel.size[1] / (2 * r);
    transform(tyre, {});
    // Two slim tread grooves run around the crown, clear of the bevelled shoulders.
    for (const offset of [-0.026, 0.026]) {
      const P = [], N = [], U = [], I = [];
      for (let i = 0; i <= 20; i++) {
        const a = i * TAU / 20, ny = Math.cos(a), nz = Math.sin(a);
        for (const edge of [-1, 1]) {
          P.push(x + offset + edge * 0.0013, Math.max(0.0002, y + (wheel.size[1] / 2 + 0.0005) * ny), z + (r + 0.0005) * nz);
          N.push(0, ny, nz); U.push(edge > 0 ? 1 : 0, i / 20);
        }
      }
      for (let i = 0; i < 20; i++) { const a = i * 2; I.push(a, a + 3, a + 1, a, a + 2, a + 3); }
      mesh(M.navy, P, I, U, N, true);
    }
    const a = [side * 0.185, 0.72699135, z], b = [x, y, z];
    rod(M.steel, a, b, 0.025, 8);
    rod(M.navy, mix(a, b, 0.57), mix(a, b, 0.80), 0.028, 8);
    // The original ivory hub, blue spokes and small outer axle cap remain on every wheel.
    const hx = x + side * (wheel.size[0] / 2 + 0.008);
    disk(M.wing, hx, y, z, 0.072, 0.018, 'x', 12, 0.002);
    for (let i = 0; i < variant + 2; i++) {
      const a = i * TAU / (variant + 2);
      rod(M.navy, [hx + side * 0.011, y, z], [hx + side * 0.011, y + Math.sin(a) * 0.052, z + Math.cos(a) * 0.052], 0.005, 5);
    }
    disk(M.steel, hx + side * 0.013, y, z, 0.0276, 0.018, 'x', 10);
    // Retained hex fasteners at the gear mounting bosses.
    disk(M.steel, a[0], a[1], z + 0.029, 0.037, 0.013, 'z', 8);
    disk(M.wing, a[0], a[1], z + 0.038, 0.012, 0.009, 'z', 6);
  }
}

function wingDetails(wing, isGlider) {
  const span = wing.size[0] / 2, top = wing.max[1] + 0.0014;
  const zBack = wing.max[2] - 0.036, zFlap = zBack - (isGlider ? 0.07 : 0.11);
  const perimeter = outline(wing, 1);
  const leadingAt = x => {
    const hits = [];
    for (let i = 0; i < perimeter.length; i++) {
      const a = perimeter[i], b = perimeter[(i + 1) % perimeter.length];
      if (x < Math.min(a[0], b[0]) || x > Math.max(a[0], b[0]) || Math.abs(a[0] - b[0]) < 0.00001) continue;
      hits.push(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]));
    }
    return Math.min(...hits);
  };
  for (const sign of [-1, 1]) {
    // Fine pressed panel/rib lines terminate before the moving control surface.
    for (const t of [0.19, 0.36, 0.53, 0.70, 0.86]) {
      const x = sign * span * t;
      rod(M.wingSeam, [x, top - 0.0003, leadingAt(x) + 0.025], [x, top - 0.0003, zFlap - 0.022], 0.0018, 4).decal = true;
    }
    // Aileron seam, end returns and three hinge straps; the large surface stays original ivory.
    const x0 = span * 0.35, x1 = span * 0.88;
    rod(M.wingSeam, [sign * x0, top, zFlap], [sign * x1, top, zFlap - 0.006], 0.003, 5);
    for (const x of [x0, x1]) rod(M.wingSeam, [sign * x, top, zFlap], [sign * x, top, zBack], 0.003, 5);
    for (const t of [0.43, 0.64, 0.83]) {
      soft(M.wing, sign * span * t, top + 0.002, zFlap, 0.035, 0.008, 0.04, 0.003);
      disk(M.steel, sign * span * t, top + 0.007, zFlap, 0.006, 0.004, 'y', 6);
    }
    // Root anti-slip notice, a wing inspection hatch and small navigation-light covers.
    atlasDecal(M.print, 5, sign * Math.min(0.43, span * 0.23), top + 0.003, wing.center[2] + 0.015, 0.28, 0.076);
    disk(M.wingSeam, sign * span * 0.59, top, wing.center[2] - 0.035, 0.052, 0.003, 'y', 12);
    disk(M.wing, sign * span * 0.59, top + 0.002, wing.center[2] - 0.035, 0.045, 0.003, 'y', 12);
    for (const dx of [-0.026, 0.026]) disk(M.steel, sign * span * 0.59 + dx, top + 0.005, wing.center[2] - 0.035, 0.0045, 0.003, 'y', 6);
    soft(M.wing, sign * (span - 0.057), top + 0.008, zBack - 0.035, 0.065, 0.02, 0.065, 0.007);
    soft(sign < 0 ? M.red : M.green, sign * (span - 0.057), top + 0.019, zBack - 0.035, 0.037, 0.013, 0.036, 0.006);
  }
}

function tailDetails(tail, fin, variant) {
  const top = tail.max[1] + 0.0012, trail = tail.center[2] + tail.size[2] * 0.29;
  for (const sign of [-1, 1]) {
    rod(M.wingSeam, [sign * 0.10, top, trail - 0.025], [sign * 0.61, top, trail + 0.043], 0.003, 5);
    for (const x of [0.24, 0.52]) soft(M.wing, sign * x, top + 0.002, trail, 0.03, 0.008, 0.028, 0.003);
    const fx = sign * (fin.size[0] / 2 + 0.0018), z0 = fin.max[2] - 0.11;
    rod(M.bodySeam, [fx, fin.min[1] + 0.12, z0], [fx, fin.max[1] - 0.07, z0 - 0.04], 0.0035, 5);
    atlasDecal(M.print, variant + 1, fx, fin.max[1] - 0.19, fin.center[2] + 0.035, 0.22, 0.072, sign > 0 ? '+x' : '-x');
  }
}

function bodyDetails(body, isGlider) {
  for (const side of [-1, 1]) curvedHullLabel(body, side, body.center[2] + body.size[2] * 0.15, 0.44, 0.105, isGlider ? 0 : 1);
  for (const side of [-1, 1]) curvedHullLabel(body, side, body.center[2] + body.size[2] * 0.32, 0.18, 0.051, 6);
  // A flush cowling joint sits behind the source nose, with a tiny service cover on either side.
  const z = body.min[2] + body.size[2] * 0.15, f = Math.sqrt(1 - ((z - body.center[2]) / (body.size[2] / 2)) ** 2), points = [];
  for (let i = 0; i <= 16; i++) {
    const a = i * TAU / 16; points.push([body.size[0] / 2 * f * Math.cos(a), body.center[1] + body.size[1] / 2 * f * Math.sin(a), z]);
  }
  path(M.bodySeam, points, 0.003, 5);
  for (const a of [0.35, 2.79, 3.49, 5.93]) {
    const x = body.size[0] / 2 * f * Math.cos(a), y = body.center[1] + body.size[1] / 2 * f * Math.sin(a);
    disk(M.steel, x, y, z - 0.0015, 0.006, 0.007, 'z', 6);
  }
  if (!isGlider) for (const side of [-1, 1]) {
    const zc = body.min[2] + body.size[2] * 0.24;
    for (let i = 0; i < 3; i++) {
      const zz = zc + (i - 1) * 0.055, xx = side * body.size[0] / 2 * Math.sqrt(1 - ((zz - body.center[2]) / (body.size[2] / 2)) ** 2);
      soft(M.ink, xx, body.center[1] + 0.013, zz, 0.01, 0.035, 0.026, 0.004);
    }
    const exhaustZ = body.min[2] + body.size[2] * 0.26;
    const a = [side * 0.125, body.center[1] - 0.105, exhaustZ], b = [side * 0.15, body.center[1] - 0.18, exhaustZ + 0.045];
    rod(M.steel, a, b, 0.016, 8);
    disk(M.ink, b[0], b[1] - 0.001, b[2], 0.011, 0.004, 'y', 8);
  }
  if (isGlider) {
    // Glider tow socket is recessed into the nose; it does not add a motor or a propeller.
    const zc = body.min[2] + 0.027;
    disk(M.steel, 0, body.center[1], zc, 0.024, 0.025, 'z', 10);
    disk(M.ink, 0, body.center[1], zc - 0.014, 0.012, 0.004, 'z', 8);
  } else {
    const zc = body.center[2] + body.size[2] * 0.24, y = upper(body, 0, zc);
    disk(M.bodySeam, 0, y + 0.0005, zc, 0.041, 0.004, 'y', 12);
    disk(M.steel, 0, y + 0.004, zc, 0.032, 0.007, 'y', 10);
    soft(M.navy, 0, y + 0.009, zc, 0.031, 0.006, 0.006, 0.002);
  }
}

function flightInstruments(wing, isGlider, variant) {
  const x = -wing.size[0] * (isGlider ? 0.22 : 0.28), y = wing.center[1] - 0.008, z = wing.min[2] + 0.065;
  // A small pitot mast at the original leading edge; the opening faces the source nose (-Z).
  rod(M.steel, [x, y, z + 0.06], [x, y, z - 0.10], 0.007, 6);
  rod(M.navy, [x, y, z - 0.10], [x, y, z - 0.15], 0.004, 6);
  soft(M.wing, x, y + 0.005, z + 0.035, 0.032, 0.021, 0.072, 0.005);
  if (isGlider && variant > 1) {
    // Flush spoiler covers distinguish the longer reinforced/transport gliders.
    for (const side of [-1, 1]) {
      const xx = side * wing.size[0] * 0.22, zz = wing.center[2] - 0.038;
      soft(M.wingSeam, xx, wing.max[1] + 0.001, zz, 0.30, 0.003, 0.031, 0.001);
      soft(M.wing, xx, wing.max[1] + 0.003, zz, 0.287, 0.004, 0.024, 0.0015);
      for (const dx of [-0.11, 0.11]) disk(M.steel, xx + dx, wing.max[1] + 0.006, zz, 0.004, 0.003, 'y', 6);
    }
  }
}

function propeller(original, variant) {
  const frame = original.groups[1], spinner = frame[frame.length - 1], z = spinner.center[2] + 0.01, y = spinner.center[1];
  const radius = variant === 1 ? 0.47 : variant === 2 ? 0.505 : 0.54;
  const angles = variant === 1 ? [0, 180] : variant === 2 ? [180, 60, 300] : [0, 90, 180, 270];
  for (const angle of angles) {
    const p = soft(M.navy, (radius + 0.035) / 2, y, z, radius - 0.035, 0.055, 0.055, 0.014);
    transform(p, { rotZ: angle, about: [0, y, z] });
  }
  disk(M.steel, 0, y, spinner.center[2], 0.065, spinner.size[2], 'z', 16, 0.009);
  disk(M.steel, 0, y, spinner.min[2] + 0.012, 0.03, 0.024, 'z', 12, 0.004);
}

export default async function make(row) {
  if (!/^v96-(glider|propeller-airplane)-00[123]-v1$/.test(row.short)) throw new Error(`Unknown prp168 model ${row.short}`);
  const original = originalModel(row), variant = +row.short.match(/-(\d{3})-v1$/)[1], isGlider = row.short.includes('glider');
  const [sourceBody, , details] = original.groups, [body, wing, tail, fin] = sourceBody, canopy = details[0];
  ellipsoid(M.body, body);
  plate(M.wing, wing, 1);
  plate(M.wing, tail, 1);
  plate(M.body, fin, 0, 0.006);
  // Retain the original pink glider's paired vertical wingtip fences.
  if (isGlider && variant === 3) for (const winglet of sourceBody.slice(4, 6)) plate(M.body, winglet, 0, 0.005);
  ellipsoid(M.glass, canopy, { around: 24, rings: 12, texture: true });
  canopyRim(body, canopy);
  landingGear(original, variant);
  wingDetails(wing, isGlider);
  tailDetails(tail, fin, variant);
  bodyDetails(body, isGlider);
  flightInstruments(wing, isGlider, variant);
  if (!isGlider) propeller(original, variant);
  // Original ivory aerial/equipment pads distinguish the three glider variants.
  if (isGlider) for (const c of sourceBody.filter(c => c.size[0] < 0.06 && c.size[1] < 0.03 && c.min[1] > 1)) soft(M.wing, ...c.center, ...c.size, 0.003);
  finish(row);
  const result = await materialsFor(original);
  if (result.textures.length > 6) throw new Error('prp168 texture budget exceeded');
  return { ...result, bake: { rays: 32, far: 0.09, strength: 0.19 } };
}

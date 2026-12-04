// Harbour maintenance and quarantine buildings. Original loading bays, gable /
// barrel roofs, roof plant, thresholds and off-centre entrances are retained.
import { allParts, box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { sourceParts } from './_bundle-bld189-source.mjs';
import { bundleTextures } from './_bundle-bld189-art.mjs';

const near = (a, b) => Math.abs(a - b) < 0.003;
const linear = rgb => [...rgb.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];

export default async function make(row) {
  const quarantine = row.short.includes('-09-'), expanded = row.short.includes('-b-');
  const variant = (quarantine ? 2 : 0) + (expanded ? 1 : 0);
  const materials = [], add = (name, rgb) => { materials.push({ name, color: linear(rgb) }); return materials.length - 1; };
  const M = {
    wall: materials.push({ name: 'Original clear cream plaster', color: [0.947, 0.871, 0.708, 1] }) - 1,
    roof: materials.push({ name: 'Original dark slate roof', color: [0.122, 0.178, 0.202, 1] }) - 1,
    door: materials.push({ name: 'Saturated green personnel doors', color: expanded ? [0.085, 0.17, 0.235, 1] : [0.138, 0.262, 0.227, 1] }) - 1,
    stone: add('Warm sand thresholds', PALETTE.sand),
    trim: add('Warm ivory window frames', PALETTE.ivory),
    accent: add('Harbour identity', PALETTE[quarantine ? expanded ? 'sage' : 'sky' : expanded ? 'clay' : 'teal']),
    second: add('Secondary pastel details', PALETTE[quarantine ? expanded ? 'butter' : 'mint' : expanded ? 'butter' : 'mint']),
    steel: add('Matte steel fittings', PALETTE.steel),
    navy: add('Dark blue frames and brackets', PALETTE.navy),
    dark: add('Vent interiors and rubber', PALETTE.charcoal),
    brass: add('Warm brass door hardware', PALETTE.brass),
    leaf: add('Plant foliage', PALETTE.sage),
    clay: add('Terracotta pots', PALETTE.clay),
    inner: add('Pale interior shelves', PALETTE.cream),
    signs: materials.push({ name: 'Shared Korean harbour signs', texture: 0 }) - 1,
    utility: materials.push({ name: 'Shared maintenance and quarantine symbols', texture: 1 }) - 1,
    wood: materials.push({ name: 'Oak bench slats', texture: 2 }) - 1,
    glass: materials.push({ name: 'Clean flat sky glass', color: [...linear(PALETTE.sky).slice(0, 3), 0.48], alpha: 'blend' }) - 1,
  };
  const source = sourceParts(row.short), shell = source.find(p => p.size[0] > 7 && p.size[1] > 3 && p.size[2] > 7);
  const front = shell.max[2], back = shell.min[2], wallX = shell.max[0], eave = shell.max[1], dx = row.entrance.x;
  const B = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d);
  const soft = (m, x, y, z, w, h, d, r = 0.018) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 20 });
  const C = (m, x, y, z, r, length, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, length, { axis, seg, res: 20 });
  function atlas(m, x, y, z, w, h, rect, facing = '+z', sheet = [512, 256]) {
    const p = decal(m, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
    p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / sheet[1] : (u + n * rw) / sheet[0]);
    return p;
  }
  function plate(x, y, z, w, h, rect, facing = '+z') {
    if (facing === '+z' && z > front && z < front + 0.06) z = front + 0.019;
    B(M.navy, x, y, z, w + 0.05, h + 0.05, 0.038);
    atlas(M.signs, x, y, z + (facing === '-z' ? -0.024 : 0.024), w, h, rect, facing);
  }
  const art = (x, y, z, w, h, tile, facing = '+z') => atlas(M.utility, x, y, z, w, h, [[0, 0, 128, 128], [128, 0, 128, 128], [0, 128, 128, 128], [128, 128, 128, 128]][tile], facing, [256, 256]);

  // The barrel originals bury most of their low vent boxes. Turn each complete
  // unit a quarter turn and seat it toward the eave, retaining its full size.
  if (expanded) {
    const roof = source.find(p => p.size[0] > 8 && p.size[1] > 1 && p.color[0] < 0.13);
    const samples = new Map();
    for (let i = 0; i < roof.positions.length; i += 3) samples.set(roof.positions[i], Math.max(samples.get(roof.positions[i]) ?? -Infinity, roof.positions[i + 1]));
    const profile = [...samples].sort((a, b) => a[0] - b[0]);
    const roofY = x => {
      for (let i = 1; i < profile.length; i++) if (x <= profile[i][0]) {
        const [xa, ya] = profile[i - 1], [xb, yb] = profile[i];
        return ya + (yb - ya) * (x - xa) / (xb - xa);
      }
      return profile.at(-1)[1];
    };
    for (const body of source.filter(p => near(p.size[0], 0.9) && near(p.size[1], 0.5) && p.center[1] > 4)) {
      const old = [...body.center], x = Math.sign(old[0]) * (row.w / 2 - 0.36);
      const bottom = roofY(Math.sign(x) * (Math.abs(x) - 0.2925)) + 0.018;
      for (const p of source.filter(p => Math.abs(p.center[0] - old[0]) < 0.01 && p.center[1] > 4.3 && p.size[0] < 1)) {
        for (let i = 0; i < p.positions.length; i += 3) {
          const ox = p.positions[i] - old[0], oz = p.positions[i + 2] - old[2];
          p.positions[i] = x + oz;
          p.positions[i + 1] += bottom + 0.25 - old[1];
          p.positions[i + 2] = old[2] - ox;
          const nx = p.normals[i], nz = p.normals[i + 2]; p.normals[i] = nz; p.normals[i + 2] = -nx;
        }
        p.min = [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k)));
        p.max = [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k)));
        p.center = p.min.map((v, k) => (v + p.max[k]) / 2);
        p.size = p.min.map((v, k) => p.max[k] - v);
      }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const footX = x + sx * 0.22, top = bottom, foot = roofY(footX);
        B(M.navy, footX, (top + foot) / 2, old[2] + sz * 0.32, 0.06, top - foot + 0.01, 0.07);
      }
    }
  }

  // Keep the source solids. Convert only the monolithic wall into a closed shell
  // with actual new window openings so objects can be seen behind flat glazing.
  for (const p of source) {
    if (p === shell) continue;
    let m = M.brass;
    if (near(p.color[0], 0.947)) m = M.wall;
    else if (near(p.color[0], 0.578)) m = M.stone;
    else if (near(p.color[0], 0.138)) m = M.door;
    else if (p.color[0] < 0.13) m = M.roof;
    const positions = [...p.positions];
    // The three original roof strips overlap by 15 cm on the same slopes.
    // Meet at their centre lines instead, preserving the ridge and outer eaves.
    const trimRoof = !expanded && p.color[0] < 0.13 && p.center[1] > 3.4 && p.size[0] > row.w * 0.30 && p.size[0] < row.w * 0.40;
    const seam = shell.size[0] / 6;
    // The shallow personnel doorway is extended to its exact catalog entrance.
    const entry = Math.abs(p.center[0] - dx) < 0.42 && p.max[1] < 2 && p.center[2] > front;
    const shiftZ = entry ? row.entrance.z - (front + 0.175) : 0;
    for (let i = 0; i < positions.length; i += 3) {
      if (trimRoof) {
        const lo = p.center[0] < -1 ? -row.w / 2 : p.center[0] > 1 ? seam : -seam;
        const hi = p.center[0] > 1 ? row.w / 2 : p.center[0] < -1 ? -seam : seam;
        positions[i] = Math.max(lo, Math.min(hi, positions[i]));
      }
      positions[i + 2] += shiftZ;
      // Separate the original fine roof seams from their supporting slope.
      if (p.positions.length === 12 && p.center[1] > 3) for (let k = 0; k < 3; k++) positions[i + k] += p.normals[i + k] * 0.004;
    }
    const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
    const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
    const part = { material: m, positions, normals: [...p.normals], indices: [...p.indices], uvs: [], box: { min, max } };
    for (let i = 0; i < positions.length; i += 3) part.uvs.push(positions[i], positions[i + 1]);
    allParts().push(part);
  }

  const faces = {
    front: { x: 0, z: front, nx: 0, nz: 1, rx: 1, rz: 0, facing: '+z' },
    back: { x: 0, z: back, nx: 0, nz: -1, rx: -1, rz: 0, facing: '-z' },
    right: { x: wallX, z: 0, nx: 1, nz: 0, rx: 0, rz: -1, facing: '+x' },
    left: { x: -wallX, z: 0, nx: -1, nz: 0, rx: 0, rz: 1, facing: '-x' },
  };
  function F(m, face, u, y, out, w, h, d) {
    const f = faces[face];
    return B(m, f.x + f.rx * u + f.nx * out, y, f.z + f.rz * u + f.nz * out, f.nx ? d : w, h, f.nx ? w : d);
  }
  function D(m, face, u, y, out, w, h) {
    const f = faces[face];
    return decal(m, f.x + f.rx * u + f.nx * out, y, f.z + f.rz * u + f.nz * out, w, h, f.facing);
  }
  function wall(face, lo, hi, holes) {
    const us = [...new Set([lo, hi, ...holes.flatMap(h => [h.x - h.w / 2, h.x + h.w / 2])])].sort((a, b) => a - b);
    const ys = [...new Set([0.18, eave, ...holes.flatMap(h => [h.y - h.h / 2, h.y + h.h / 2])])].sort((a, b) => a - b);
    for (let i = 1; i < us.length; i++) for (let j = 1; j < ys.length; j++) {
      const u = (us[i] + us[i - 1]) / 2, y = (ys[j] + ys[j - 1]) / 2;
      if (!holes.some(h => Math.abs(u - h.x) < h.w / 2 && Math.abs(y - h.y) < h.h / 2)) F(M.wall, face, u, y, -0.08, us[i] - us[i - 1], ys[j] - ys[j - 1], 0.16);
    }
  }
  const sideHoles = [{ x: -1.42, y: 1.99, w: 1.28, h: 0.94 }, { x: 1.65, y: 1.99, w: 1.28, h: 0.94 }];
  const rearHoles = [{ x: -2.15, y: 2.05, w: 1.42, h: 1.02 }, { x: 2.15, y: 2.05, w: 1.42, h: 1.02 }];
  wall('front', -wallX, wallX, []);
  wall('right', -front + 0.16, -back - 0.16, sideHoles);
  wall('left', back + 0.16, front - 0.16, sideHoles);
  wall('back', -wallX, wallX, [...rearHoles, { x: 0, y: 1.12, w: 0.86, h: 1.88 }]);

  function window(face, h, index) {
    const { x, y, w, h: height } = h;
    F(M.inner, face, x, y, -0.24, w, height, 0.035);
    F(M.navy, face, x, y - height * 0.24, -0.15, w - 0.12, 0.035, 0.12);
    // Legible silhouettes behind the glass: binders, sample bottles or tool cases.
    for (let i = 0; i < 4; i++) F(i % 2 ? M.second : M.accent, face, x - w * 0.31 + i * w * 0.2, y - height * 0.08, -0.13, w * 0.115, height * (i % 2 ? 0.40 : 0.31), 0.065);
    D(M.glass, face, x, y, 0.012, w - 0.035, height - 0.035);
    for (const s of [-1, 1]) {
      F(M.trim, face, x + s * (w / 2 + 0.017), y, 0.015, 0.055, height + 0.09, 0.065);
      F(M.trim, face, x, y + s * (height / 2 + 0.017), 0.015, w, 0.055, 0.065);
    }
    F(M.trim, face, x, y, 0.04, 0.045, height, 0.035);
    F(M.stone, face, x, y - height / 2 - 0.055, 0.025, w + 0.16, 0.055, 0.09);
    if (index === 0) F(M.accent, face, x, y + height / 2 + 0.11, 0.020, w + 0.16, 0.09, 0.10);
  }
  sideHoles.forEach((h, i) => { window('right', h, i); window('left', h, i); });
  rearHoles.forEach((h, i) => window('back', h, i));

  // The coloured dado makes the four variants distinct without losing cream walls.
  for (const side of ['left', 'right']) F(M.accent, side, (side === 'left' ? 1 : -1) * (back + front) / 2, 0.41, 0.008, front - back - 0.01, 0.29, 0.016);
  for (const s of [-1, 1]) F(M.accent, 'back', s * (wallX + 0.48) / 2, 0.41, 0.008, wallX - 0.49, 0.29, 0.016);
  for (const s of [-1, 1]) {
    F(M.trim, 'front', s * (wallX - 0.075), (eave + 0.18) / 2, 0.012, 0.12, eave - 0.18, 0.025);
    F(M.accent, 'front', s * (wallX - 0.075), 0.42, 0.028, 0.12, 0.36, 0.014);
  }

  // Existing three loading doors and their separate platforms remain in place.
  const bays = source.filter(p => near(p.size[0], 1.4) && near(p.size[1], 1.8)).sort((a, b) => a.center[0] - b.center[0]);
  bays.forEach((p, i) => {
    const x = p.center[0], z = p.max[2];
    for (const s of [-1, 1]) B(M.trim, x + s * 0.747, 1.46, front + 0.075, 0.065, 1.86, 0.15);
    B(M.accent, x, 2.42, front + 0.09, 1.61, 0.15, 0.19);
    plate(x, 2.68, front + 0.035, 0.39, 0.20, [i * 64, 192, 64, 32]);
    plate(x, 2.96, front + 0.035, 1.29, 0.22, [(i + (quarantine ? 3 : 0)) * 64, 224, 64, 32]);
    // Standoffs join the original projecting shutter to its wall.
    B(M.roof, x, 1.45, front + 0.035, 1.36, 1.79, 0.07);
    B(M.steel, x + 0.44, 1.20, z + 0.047, 0.04, 0.20, 0.055);
    B(M.stone, x, 0.225, row.d / 2 - 0.45, 1.55, 0.45, 0.82);
    B(M.accent, x, 0.30, row.d / 2 - 0.032, 1.46, 0.14, 0.025);
    for (const s of [-1, 1]) B(M.dark, x + s * 0.62, 0.33, row.d / 2 - 0.017, 0.10, 0.33, 0.032);
    B(M.second, x, 0.637, row.d / 2 - 0.13, 1.47, 0.012, 0.06);
  });
  plate(0.25, expanded ? 3.78 : 3.30, front + 0.038, quarantine ? 4.30 : 5.13, 0.48, [0, variant * 48, 512, 48]);
  if (expanded) {
    const z = front + 0.15;
    C(M.accent, 0, 4.66, z + 0.017, 0.245, 0.034, 'z', 12);
    if (quarantine) {
      B(M.trim, 0, 4.66, z + 0.044, 0.075, 0.31, 0.021);
      B(M.trim, 0, 4.66, z + 0.057, 0.31, 0.075, 0.021);
    } else {
      C(M.brass, 0, 4.76, z + 0.044, 0.055, 0.025, 'z');
      B(M.brass, 0, 4.63, z + 0.047, 0.038, 0.22, 0.025);
      B(M.brass, 0, 4.56, z + 0.050, 0.25, 0.045, 0.025);
      for (const s of [-1, 1]) B(M.brass, s * 0.12, 4.60, z + 0.050, 0.035, 0.11, 0.025);
    }
  }

  // Main entrance: extend the original jamb, add a small striped weather canopy.
  const doorZ = row.entrance.z;
  for (const s of [-1, 1]) B(M.wall, dx + s * 0.38, 1.04, (front + doorZ - 0.055) / 2, 0.055, 1.72, doorZ - front - 0.055);
  B(M.stone, dx, 0.09, front + 0.26, 0.97, 0.18, 0.57);
  B(M.brass, dx, 0.94, doorZ + 0.037, 0.44, 0.033, 0.035);
  B(M.accent, dx, 2.035, front + 0.24, 1.05, 0.065, 0.55);
  for (let i = 0; i < 7; i++) B(i % 2 ? M.trim : M.second, dx - 0.45 + i * 0.15, 2.071, front + 0.24, 0.142, 0.010, 0.55);
  for (const s of [-1, 1]) B(M.navy, dx + s * 0.39, 1.94, front + 0.10, 0.035, 0.15, 0.20);
  soft(M.navy, dx + 0.49, 1.76, front + 0.075, 0.14, 0.23, 0.13);
  B(M.second, dx + 0.49, 1.76, front + 0.145, 0.095, 0.15, 0.016);
  plate(dx, 2.285, front + 0.031, 0.75, 0.16, [3 * 64, 192, 64, 32]);
  plate(dx, 1.45, doorZ + 0.017, 0.40, 0.13, [(quarantine ? 5 : 4) * 64, 192, 64, 32]);

  // A real framed rear door, complete with leaf, transom, handle, step and light.
  F(M.door, 'back', 0, 1.12, -0.02, 0.82, 1.88, 0.055);
  for (const s of [-1, 1]) F(M.trim, 'back', s * 0.45, 1.14, 0.015, 0.055, 1.98, 0.07);
  F(M.trim, 'back', 0, 2.11, 0.015, 0.96, 0.055, 0.07);
  F(M.brass, 'back', -0.27, 1.12, 0.045, 0.04, 0.20, 0.04);
  F(M.stone, 'back', 0, 0.09, 0.018, 1.04, 0.18, 0.18);
  F(M.accent, 'back', 0, 2.23, 0.025, 1.10, 0.06, 0.17);
  F(M.navy, 'back', 0.63, 1.91, 0.045, 0.15, 0.23, 0.08);
  F(M.second, 'back', 0.63, 1.91, 0.091, 0.10, 0.15, 0.015);

  // Attached AC, conduits, rainwater fittings and the original low rooftop vents.
  const acX = -wallX + 1.16;
  for (const x of [acX - 0.31, acX + 0.31]) B(M.navy, x, 0.81, back - 0.034, 0.05, 0.16, 0.09);
  soft(M.trim, acX, 1.18, back - 0.034, 0.92, 0.62, 0.12, 0.025);
  art(acX - 0.12, 1.18, back - 0.099, 0.49, 0.49, 0, '-z');
  for (let i = 0; i < 6; i++) B(M.steel, acX + 0.32, 0.98 + i * 0.067, back - 0.104, 0.14, 0.024, 0.014);
  C(M.steel, acX + 0.52, 1.77, back - 0.036, 0.025, 1.22);
  for (const x of [-wallX + 0.23, wallX - 0.23]) {
    C(M.steel, x, (eave + 0.10) / 2, back - 0.035, 0.032, eave - 0.10);
    for (const y of [0.39, 1.51, 2.73]) B(M.navy, x, y, back - 0.012, 0.11, 0.036, 0.07);
  }
  B(M.roof, 0, eave - 0.07, back - 0.043, wallX * 2, 0.085, 0.07);

  // Readable occupational details and street furniture sit within the footprint.
  const iconX = bays[2].center[0] + 1.0;
  B(M.accent, iconX, 1.77, front + 0.025, 0.49, 0.73, 0.05);
  art(iconX, 1.77, front + 0.055, 0.44, 0.64, quarantine ? 2 : 1);
  const benchX = (bays[1].center[0] + bays[2].center[0]) / 2, benchZ = front + 0.39;
  for (const s of [-1, 1]) {
    B(M.navy, benchX + s * 0.29, 0.23, benchZ, 0.055, 0.46, 0.35);
    B(M.navy, benchX + s * 0.29, 0.57, benchZ - 0.17, 0.045, 0.65, 0.045);
  }
  for (let i = 0; i < 3; i++) B(M.wood, benchX, 0.47, benchZ - 0.12 + i * 0.12, 0.79, 0.055, 0.105);
  for (let i = 0; i < 2; i++) B(M.wood, benchX, 0.72 + i * 0.12, benchZ - 0.18, 0.79, 0.095, 0.04);
  const gap = bays[1].center[0] - bays[0].center[0] - 1.65;
  const gapX = (bays[0].center[0] + bays[1].center[0]) / 2;
  const binX = gapX + gap * 0.27;
  soft(M.accent, binX, 0.29, front + 0.36, 0.34, 0.58, 0.34);
  soft(M.roof, binX, 0.60, front + 0.36, 0.37, 0.045, 0.37, 0.008);
  B(M.trim, binX, 0.36, front + 0.535, 0.13, 0.14, 0.012);
  // A small service trolley in the other half of the same bay gap. Its wheels
  // touch y=0 and its cabinet sits on the chassis, clear of the loading docks.
  const cartX = gapX - gap * 0.24, cartZ = front + 0.42;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) C(M.dark, cartX + sx * 0.18, 0.055, cartZ + sz * 0.12, 0.055, 0.035, 'x');
  B(M.navy, cartX, 0.112, cartZ, 0.43, 0.055, 0.33);
  soft(M.accent, cartX, 0.33, cartZ, 0.42, 0.38, 0.30, 0.014);
  B(M.steel, cartX, 0.537, cartZ, 0.46, 0.035, 0.34);
  if (quarantine) {
    art(cartX, 0.34, cartZ + 0.157, 0.24, 0.25, 2);
    for (const s of [-1, 1]) {
      C(M.trim, cartX + s * 0.105, 0.60, cartZ, 0.033, 0.09);
      C(M.second, cartX + s * 0.105, 0.654, cartZ, 0.036, 0.018);
    }
    if (expanded) B(M.navy, cartX, 0.61, cartZ - 0.09, 0.10, 0.11, 0.07);
  } else {
    for (const y of [0.27, 0.41]) {
      B(M.navy, cartX, y - 0.05, cartZ + 0.157, 0.34, 0.014, 0.012);
      B(M.brass, cartX, y, cartZ + 0.172, 0.13, 0.018, 0.025);
    }
    if (expanded) {
      C(M.second, cartX, 0.65, cartZ, 0.09, 0.27, 'x');
      B(M.navy, cartX, 0.565, cartZ, 0.20, 0.025, 0.12);
      C(M.brass, cartX + 0.15, 0.65, cartZ, 0.033, 0.05, 'x');
    } else {
      B(M.second, cartX - 0.05, 0.575, cartZ, 0.23, 0.045, 0.13);
      B(M.brass, cartX + 0.12, 0.565, cartZ, 0.035, 0.02, 0.21);
    }
  }
  function pot(x, z, bottom = 0, scale = 1) {
    C(M.clay, x, bottom + 0.14 * scale, z, 0.16 * scale, 0.28 * scale);
    C(M.stone, x, bottom + 0.285 * scale, z, 0.14 * scale, 0.02 * scale);
    C(M.leaf, x, bottom + 0.43 * scale, z, 0.11 * scale, 0.29 * scale);
    for (const s of [-1, 1]) soft(M.second, x + s * 0.10 * scale, bottom + 0.46 * scale, z, 0.16 * scale, 0.15 * scale, 0.10 * scale, 0.035);
  }
  pot(dx - 0.07, front + 0.77, 0, 0.85);
  pot(wallX - 0.27, front + 0.40, 0, 0.80);

  // Model-level checks keep new fittings within the original catalog envelope.
  const built = allParts().filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...built.map(p => p.box.min[k]))), max = [0, 1, 2].map(k => Math.max(...built.map(p => p.box.max[k])));
  for (const [k, size] of [[0, row.w], [1, row.h], [2, row.d]]) if (Math.abs(max[k] - min[k] - size) > 0.001) throw Error(`Bundle envelope axis ${k}: ${max[k] - min[k]} != ${size}`);
  if (Math.abs(min[1]) > 0.001 || Math.abs(min[0] + max[0]) > 0.001 || Math.abs(min[2] + max[2]) > 0.001) throw Error('Building must be centred and grounded');
  const entryLeaf = built.find(p => p.material === M.door && near(p.box.max[0] - p.box.min[0], 0.65));
  if (!entryLeaf || Math.abs((entryLeaf.box.min[0] + entryLeaf.box.max[0]) / 2 - dx) > 0.001 || Math.abs(entryLeaf.box.max[2] - row.entrance.z) > 0.001 || row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Catalog entrance mismatch');
  if (allParts().reduce((sum, p) => sum + p.positions.length / 3, 0) > 10000) throw Error('Bundle point budget exceeded');
  return { materials, textures: await bundleTextures(), bake: { strength: 0.15 } };
}

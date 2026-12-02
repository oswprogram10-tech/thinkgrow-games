// Marine-debris exhibits: each variant reads its OWN source colors and part bounds.
// The original fish, grid wires, arrows, bottles and pull rings are copied verbatim.
import { allParts, roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { PALETTE, paintTexture, metalTexture, drawing } from '../../style.mjs';
import { originalParts, source, bounds } from './_bundle-prp331-source.mjs';
import sharp from 'sharp';

const small = { seg: 1, res: 10, uv: 0.24 };
const ATLAS = {
  title: [0, 0, 512, 72],
  plastic: [0, 80, 168, 58], metal: [172, 80, 168, 58], net: [344, 80, 168, 58],
  bottle: [0, 152, 128, 112], can: [136, 152, 128, 112],
  instruction: [0, 280, 512, 56],
  number1: [0, 352, 96, 56], number2: [104, 352, 96, 56], number3: [208, 352, 96, 56],
  maintenance: [0, 424, 256, 72],
};

async function sharedTextures() {
  const ink = '#50585c', paper = '#fff9e8';
  const text = (x, y, content, size, anchor = 'middle', fill = ink) => `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${fill}" font-family="WenQuanYi Zen Hei" font-size="${size}">${content}</text>`;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${paper}"/>`;
  for (const [name, [x, y, w, h]] of Object.entries(ATLAS)) {
    svg += `<rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="${h - 4}" rx="8" fill="${paper}" stroke="#b2c3ba" stroke-width="2"/>`;
    if (name === 'title') svg += text(x + w / 2, y + 45, '해양 쓰레기 분류', 36);
    if (name === 'plastic') svg += text(x + w / 2, y + 37, '플라스틱', 29);
    if (name === 'metal') svg += text(x + w / 2, y + 37, '금속 캔', 29);
    if (name === 'net') svg += text(x + w / 2, y + 37, '폐어구', 29);
    if (name === 'instruction') svg += text(x + w / 2, y + 36, '비우고 · 헹구고 · 분리해요', 27);
    if (name.startsWith('number')) svg += text(x + w / 2, y + 38, `0${name.at(-1)}`, 37);
    if (name === 'maintenance') svg += text(x + w / 2, y + 30, '해양 환경 교구', 25) + text(x + w / 2, y + 57, 'EDU · 03', 21);
    if (name === 'bottle') svg += text(x + w / 2, y + 36, 'PET', 32) + text(x + w / 2, y + 69, '분리배출', 22) + `<path d="M${x + 30} ${y + 88}h68" stroke="#78b2b0" stroke-width="5"/>`;
    if (name === 'can') svg += text(x + w / 2, y + 38, 'ALU', 32) + text(x + w / 2, y + 70, '금속 캔', 24) + `<path d="M${x + 24} ${y + 89}q15 -10 30 0t30 0t28 0" fill="none" stroke="#5c708c" stroke-width="5"/>`;
  }
  svg += '</svg>';
  // Neutralize the recipe's warm white, so textures never tint source hues.
  // A very shallow finish retains grain without making large pale panels cloudy.
  const paint = await paintTexture(PALETTE.white, { seed: 331, size: 128, chips: 1 });
  const metal = await metalTexture(PALETTE.white, { seed: 331, size: 128 });
  return [
    { mime: 'image/png', data: await sharp(paint.data).grayscale().linear(0.35, 169).png().toBuffer() },
    { mime: 'image/png', data: await sharp(metal.data).grayscale().linear(0.6, 108).png().toBuffer() },
    await drawing(svg, 512, 512),
  ];
}

function cropUv(part, region) {
  const [x, y, w, h] = ATLAS[region];
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (x + 3 + part.uvs[i] * (w - 6)) / 512;
    part.uvs[i + 1] = (y + 3 + part.uvs[i + 1] * (h - 6)) / 512;
  }
  return part;
}

function copyOriginal(part, material) {
  // Weld only identical positions AND normals: all original outlines and faces survive.
  const positions = [], normals = [], uvs = [], indices = [], vertices = new Map();
  for (const old of part.indices) {
    const p = part.positions.slice(old * 3, old * 3 + 3), n = part.normals.slice(old * 3, old * 3 + 3);
    const key = [...p, ...n].map(v => v.toFixed(7)).join(',');
    if (!vertices.has(key)) {
      vertices.set(key, positions.length / 3);
      positions.push(...p); normals.push(...n); uvs.push(p[0] / 0.18, p[1] / 0.18);
    }
    indices.push(vertices.get(key));
  }
  const result = { material, positions, normals, uvs, indices, box: { min: part.min, max: part.max } };
  allParts().push(result);
  return result;
}

function weldSoftEdges(part) {
  if (part.decal) return;
  const positions = [], normals = [], uvs = [], lookup = new Map(), remap = [];
  for (let i = 0; i < part.positions.length / 3; i++) {
    const p = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3);
    const key = [...p, ...n].map(v => v.toFixed(7)).join(',');
    if (!lookup.has(key)) {
      lookup.set(key, positions.length / 3); positions.push(...p); normals.push(...n); uvs.push(...part.uvs.slice(i * 2, i * 2 + 2));
    }
    remap.push(lookup.get(key));
  }
  part.indices = part.indices.map(i => remap[i]);
  Object.assign(part, { positions, normals, uvs });
}

function sleeve(material, part, region, height, offset = 0) {
  const [x, y, z] = part.center, radius = part.size[2] / 2 + 0.00035;
  const step = part.positions.length / 3 === 120 ? 36 : 30;
  const angles = [-2 * step, -step, 0, step, 2 * step], P = [], N = [], U = [], I = [];
  for (const sy of [-1, 1]) for (let i = 0; i < angles.length; i++) {
    const a = angles[i] * Math.PI / 180;
    P.push(x + Math.sin(a) * radius, y + offset + sy * height / 2, z + Math.cos(a) * radius);
    N.push(Math.sin(a), 0, Math.cos(a)); U.push(i / (angles.length - 1), sy < 0 ? 1 : 0);
  }
  for (let i = 0; i < angles.length - 1; i++) I.push(i, i + 1, i + 6, i, i + 6, i + 5);
  const result = { material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P), decal: true };
  allParts().push(cropUv(result, region));
}

function fishEtching(material, fish, points, width = 0.0008) {
  const P = [], N = [], U = [], I = [], [cx, cy, cz] = fish.center, [w, h, d] = fish.size;
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i], next = points[Math.min(i + 1, points.length - 1)], prev = points[Math.max(0, i - 1)];
    const dx = next[0] - prev[0], dy = next[1] - prev[1], length = Math.hypot(dx, dy) || 1;
    for (const sign of [-1, 1]) {
      const px = x - sign * dy / length * width / 2, py = y + sign * dx / length * width / 2;
      const z = Math.sqrt(Math.max(0, 1 - (px / (w / 2)) ** 2 - (py / (h / 2)) ** 2)) * d / 2;
      P.push(cx + px, cy + py, cz + z + 0.00025); N.push(0, 0, 1); U.push(0, 0);
    }
    if (i) { const k = i * 2; I.push(k - 2, k - 1, k + 1, k - 2, k + 1, k); }
  }
  allParts().push({ material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P), decal: true });
}

export default async function make(row) {
  const glb = source(row.short), original = originalParts(glb), variant = Number(row.short.slice(-3));
  const materials = [], cache = new Map(), originalMaterials = [];
  function material(color, name, texture = 0, metallic = 0) {
    // Source vertex colors are linear; retain them on their original parts.
    // Only the original metal's response needs compensation for the matte writer.
    const scale = metallic > 0.3 ? 1 - metallic : 1;
    const c = color.map(v => Math.min(1, v * scale));
    const key = `${c.join(',')}/${texture}`;
    if (!cache.has(key)) { cache.set(key, materials.length); materials.push({ name, color: [...c, 1], texture }); }
    return cache.get(key);
  }
  original.forEach((part, i) => {
    const src = glb.json.materials[part.material].pbrMetallicRoughness;
    const color = part.color.map((v, k) => v * (src.baseColorFactor?.[k] ?? 1));
    const mi = material(color, `Original ${i}: ${glb.json.materials[part.material].name}`, part.material === 1 ? 1 : 0, src.metallicFactor || 0);
    originalMaterials.push(mi);
    const boxShape = part.positions.length / 3 === 36 && part.size.every(v => v > 0.005);
    if (boxShape) {
      const r = Math.min(0.006, Math.min(...part.size) * 0.23);
      const size = [...part.size];
      // Recess the apron by 1 mm to seat its labels and flush screw heads.
      if (part.size[0] > 1.09) size[2] = row.d - 0.002;
      roundedBox(mi, ...part.center, ...size, r, small);
    } else copyOriginal(part, mi);
  });
  const paintParts = original.filter(p => p.material === 0), foot = paintParts[0], table = paintParts[4], ivory = paintParts[5];
  const navyPart = original.find(p => p.material === 1), can = original.find(p => p.material === 1 && p.positions.length / 3 === 144);
  const bottle = original.find(p => p.material === 2 && p.positions.length / 3 === 120 && p.size[1] > 0.1);
  const cap = original[original.indexOf(bottle) + 1];
  const netParts = original.filter(p => p.material === 2 && p.size[1] < 0.009 && Math.max(p.size[0], p.size[2]) > 0.13);
  const netBounds = bounds(netParts.flatMap(p => p.positions));
  const BODY = originalMaterials[original.indexOf(bottle)], CAP = originalMaterials[original.indexOf(cap)];
  const FRAME = originalMaterials[original.indexOf(table)], NAVY = originalMaterials[original.indexOf(navyPart)];
  const IVORY = originalMaterials[original.indexOf(ivory)], NET = originalMaterials[original.indexOf(netParts[0])];
  const CAN = originalMaterials[original.indexOf(can)];
  const HARDWARE = material(can.color.map(v => v * 0.61), 'Satin steel fasteners', 1);
  const SEAM = material(foot.color, 'Dark recessed seams');
  const LABEL = materials.length; materials.push({ name: 'Shared Korean exhibit labels', texture: 2 });
  function label(region, x, y, z, w, h, facing = '+z') { cropUv(decal(LABEL, x, y, z, w, h, facing), region); }
  function screw(x, y, z, axis = 'z', radius = 0.0031) {
    cylinder(HARDWARE, x, y, z, radius, 0.0012, { axis, seg: 8, res: 1 });
    if (axis === 'z') box(SEAM, x, y, z + 0.0007, radius * 1.1, 0.00065, 0.0003);
    if (axis === 'y') box(SEAM, x, y + 0.0007, z, radius * 1.1, 0.0003, 0.00065);
  }

  // Original 45 mm legs and 85 mm feet stay their exact thickness and positions.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 0.495, z = sz * 0.32;
    roundedBox(NAVY, x, 0.208, z, 0.058, 0.016, 0.058, 0.003, small);
    screw(x, 0.199, z + 0.0234, 'z', 0.003);
    box(SEAM, x, 0.0455, z + 0.0427, 0.064, 0.001, 0.0004);
  }
  label('title', 0, 0.250, 0.3742, 0.45, 0.048);
  for (const x of [-0.25, 0.25]) {
    screw(x, 0.25, 0.37415);
    cylinder(HARDWARE, x, 0.25, -0.3744, 0.0031, 0.0012, { axis: 'z', seg: 8, res: 1 });
  }
  label('maintenance', 0.34, 0.25, -0.3742, 0.16, 0.044, '-z');

  // Detail the original decagonal PET body and its blue neck without enlarging them.
  sleeve(LABEL, bottle, 'bottle', 0.035, -0.004);
  const [bx, by, bz] = bottle.center;
  for (const y of [by - 0.043, by + 0.035]) {
    cylinder(BODY, bx, y, bz, 0.0271, 0.002, { seg: 10, caps: false, res: 1 });
  }
  cylinder(CAP, cap.center[0], cap.min[1] + 0.003, cap.center[2], 0.0118, 0.0025, { seg: 10, caps: false, res: 1 });
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    box(CAP, cap.center[0] + Math.sin(a) * 0.0115, cap.center[1] + 0.004, cap.center[2] + Math.cos(a) * 0.0115, 0.0008, 0.013, 0.0008);
  }

  // Original can, original raised cream pull ring, a printed sleeve and rolled seams.
  sleeve(LABEL, can, 'can', 0.038, -0.004);
  for (const y of [can.min[1] + 0.005, can.max[1] - 0.003]) cylinder(HARDWARE, can.center[0], y, can.center[2], 0.0351, 0.0025, { seg: 12, caps: false, res: 1 });
  cylinder(CAN, can.center[0], can.max[1] + 0.0009, can.center[2], 0.029, 0.002, { seg: 12, res: 1 });
  roundedBox(SEAM, can.center[0], can.max[1] + 0.001, can.center[2] - 0.011, 0.014, 0.001, 0.009, 0.0004, small);

  // Four knots follow the exact original grid, not a new mesh pattern.
  const nx = (netBounds.min[0] + netBounds.max[0]) / 2, nz = (netBounds.min[2] + netBounds.max[2]) / 2;
  for (const x of [nx - 0.0682, nx + 0.0668]) for (const z of [nz - 0.068, nz + 0.067]) cylinder(NET, x, netBounds.max[1] - 0.0008, z, 0.0041, 0.0028, { seg: 6, res: 1 });

  // Discreet display mounts connect the original lesson pieces to their surfaces.
  const surfaceY = variant === 1 ? 0.365 : variant === 2 ? 0.445 : 0.4875;
  for (const item of [bottle, can]) {
    const gap = item.min[1] - surfaceY;
    cylinder(IVORY, item.center[0], surfaceY + gap / 2, item.center[2], item === bottle ? 0.023 : 0.03, gap + 0.001, { seg: 10, res: 1 });
  }
  const netSurface = variant === 1 ? 0.365 : variant === 2 ? 0.345 : 0.4875;
  for (const x of [nx - 0.0682, nx + 0.0668]) for (const z of [nz - 0.068, nz + 0.067]) cylinder(IVORY, x, (netSurface + netBounds.min[1]) / 2, z, 0.0045, netBounds.min[1] - netSurface + 0.001, { seg: 6, res: 1 });

  if (variant === 1) {
    const fishSource = original.find(p => p.material === 2 && p.positions.length / 3 === 360);
    const GILL = material(fishSource.color.map(v => v * 0.66), 'Orange fish engraved gills');
    const TRAYSEAM = material(table.color.map(v => v * 0.79), 'Teal tray insert seams');
    for (const [i, x] of [-0.33, 0, 0.33].entries()) {
      label(['plastic', 'metal', 'net'][i], x, 0.325, 0.2104, 0.226, 0.037);
      for (const sx of [-1, 1]) screw(x + sx * 0.126, 0.325, 0.2108, 'z', 0.0024);
      const fish = original.find(p => p.material === 2 && p.positions.length / 3 === 360 && Math.abs(p.center[0] - x) < 0.001);
      cylinder(IVORY, x, (0.365 + fish.min[1]) / 2, fish.center[2], 0.011, fish.min[1] - 0.365 + 0.001, { seg: 8, res: 1 });
      fishEtching(GILL, fish, [[0.016, -0.008], [0.012, -0.004], [0.011, 0], [0.012, 0.004], [0.016, 0.008]]);
      fishEtching(GILL, fish, [[-0.018, -0.001], [-0.006, 0.004], [0.003, 0.001]]);
      box(TRAYSEAM, x, 0.350, 0.2102, 0.244, 0.0012, 0.0004);
      for (const sx of [-1, 1]) box(TRAYSEAM, x + sx * 0.1442, 0.348, 0, 0.0004, 0.001, 0.36);
    }
    label('instruction', 0, 0.2956, 0.294, 0.55, 0.046, 'up');
  }
  if (variant === 2) {
    const platform = paintParts[6];
    const EDGE = material(platform.color.map(v => v * 0.83), 'Warm tan platform joinery');
    label('plastic', -0.345, 0.369, 0.2754, 0.225, 0.044);
    label('metal', -0.13, 0.4456, -0.214, 0.175, 0.043, 'up');
    label('net', 0.25, 0.320, 0.2755, 0.23, 0.034);
    label('instruction', 0, 0.2956, 0.322, 0.5, 0.042, 'up');
    for (const x of [-0.458, -0.022]) screw(x, 0.37, 0.2757, 'z', 0.0028);
    box(EDGE, -0.24, 0.310, 0.27525, 0.444, 0.0013, 0.0005);
    box(EDGE, -0.24, 0.310, -0.27525, 0.444, 0.0013, 0.0005);
    box(EDGE, -0.4902, 0.310, 0, 0.0004, 0.0013, 0.492);
    for (const x of [-0.467, -0.013]) for (const z of [-0.251, 0.251]) screw(x, 0.4453, z, 'y', 0.0025);
  }
  if (variant === 3) {
    for (const [i, x] of [-0.28, 0, 0.28].entries()) {
      label(['plastic', 'metal', 'net'][i], x, 0.4881, 0.088, 0.185, 0.039, 'up');
      // A shallow bracket ties each original floating shelf into the backboard.
      box(HARDWARE, x, 0.454, -0.028, 0.036, 0.017, 0.205);
      box(HARDWARE, x, 0.452, -0.123, 0.036, 0.045, 0.008);
      screw(x, 0.46, -0.1178, 'z', 0.0026);
    }
    label('title', 0, 0.907, -0.1271, 0.53, 0.058);
    for (const x of [-0.418, 0.418]) for (const y of [0.35, 0.93]) screw(x, y, -0.1266, 'z', 0.0035);
    label('instruction', 0, 0.2957, 0.234, 0.56, 0.047, 'up');
    label('maintenance', 0, 0.52, -0.1729, 0.22, 0.061, '-z');
  }
  // The kit pads thin part bounds for AO. Use actual bounds for exact catalog size.
  for (const p of allParts()) { weldSoftEdges(p); const b = bounds(p.positions); p.box = { min: b.min, max: b.max }; }
  return { materials, textures: await sharedTextures(), bake: { strength: 0.06 } };
}

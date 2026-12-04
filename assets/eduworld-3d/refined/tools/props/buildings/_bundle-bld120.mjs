// L18 conservatories: retain the original 16-facet barrel, 2.78 m eaves,
// eight 50 mm roof ribs, opaque jade glazing, and centered flower sign.
// Both sizes of each botanical collection use this one construction.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, woodTexture, concreteTexture, drawing } from '../../style.mjs';

const GLASS = [0.3467040658, 0.6239603758, 0.5583403707, 1];
const DOOR_GLASS = [0.1384316087, 0.2622506618, 0.2269658744, 1];
const rgba = c => [...c.map(v => v / 255), 1];
const blend = (a, b, t) => a.map((v, i) => i === 3 ? 1 : v * (1 - t) + b[i] * t);
const M = { glass: 0, frame: 1, fascia: 2, accent: 3, stone: 4, wood: 5,
  clay: 6, green: 7, leaf: 8, soil: 9, metal: 10, ink: 11, light: 12,
  atlas: 13, doorGlass: 14, innerLeaf: 15, innerPot: 16, flower: 17 };

function geometry(material) {
  return { material, positions: [], normals: [], uvs: [], indices: [] };
}
function quad(part, corners, wanted) {
  const sub = (a, b) => a.map((v, k) => v - b[k]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let n = cross(sub(corners[1], corners[0]), sub(corners[2], corners[0]));
  let length = Math.hypot(...n) || 1;
  n = n.map(v => v / length);
  if (wanted && n.reduce((sum, v, k) => sum + v * wanted[k], 0) < 0) { corners = [...corners].reverse(); n = n.map(v => -v); }
  const base = part.positions.length / 3;
  for (const p of corners) { part.positions.push(...p); part.normals.push(...n); }
  part.uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
  part.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}
function finish(part) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]); max[k] = Math.max(max[k], part.positions[i + k]);
  }
  part.box = { min, max }; allParts().push(part); return part;
}

function barrel(material, rx, rise, eave, back, front) {
  const p = geometry(material);
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 16, b = (i + 1) * Math.PI / 16;
    const x0 = -rx * Math.cos(a), y0 = eave + rise * Math.sin(a);
    const x1 = -rx * Math.cos(b), y1 = eave + rise * Math.sin(b);
    quad(p, [[x0, y0, back], [x0, y0, front], [x1, y1, front], [x1, y1, back]], [0, 1, 0]);
  }
  return finish(p);
}

function archEnd(material, rx, rise, eave, z, normal) {
  const p = geometry(material);
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 16, b = (i + 1) * Math.PI / 16;
    const points = [[0, eave, z], [-rx * Math.cos(a), eave + rise * Math.sin(a), z], [-rx * Math.cos(b), eave + rise * Math.sin(b), z]];
    if (normal > 0) points.reverse();
    const base = p.positions.length / 3;
    for (const point of points) { p.positions.push(...point); p.normals.push(0, 0, normal); p.uvs.push(point[0], point[1]); }
    p.indices.push(base, base + 1, base + 2);
  }
  finish(p);
}

function archRib(material, rx, rise, eave, z) {
  const p = geometry(material), t = 0.025;
  const station = a => {
    const x = -rx * Math.cos(a), y = eave + rise * Math.sin(a);
    const normal = [-Math.cos(a) / rx, Math.sin(a) / rise], l = Math.hypot(...normal);
    const nx = normal[0] / l, ny = normal[1] / l;
    return [[x + nx * t, y + ny * t, z - t], [x + nx * t, y + ny * t, z + t],
      [x - nx * t, y - ny * t, z + t], [x - nx * t, y - ny * t, z - t]];
  };
  for (let i = 0; i < 16; i++) {
    const a = station(i * Math.PI / 16), b = station((i + 1) * Math.PI / 16);
    for (let k = 0; k < 4; k++) quad(p, [a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]]);
  }
  finish(p);
}

function atlasDecal(x, y, z, w, h, rect, facing = '+z') {
  const p = decal(M.atlas, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((value, i) => i % 2 ? (v + value * rh) / 512 : (u + value * rw) / 512);
  return p;
}

function leaf(x, y, z, w, h, angle = 0, material = M.leaf, yaw = 0) {
  const p = geometry(material);
  const points = [[0, -h / 2, 0], [-w / 2, 0, 0], [0, h / 2, 0.025], [w / 2, 0, 0]];
  quad(p, points, [0, 0, 1]);
  // A separate reverse face makes the little exterior leaves visible from behind.
  quad(p, [...points].reverse(), [0, 0, -1]);
  finish(p); transform(p, { rotZ: angle, rotY: yaw, move: [x, y, z] });
}

function pot(x, ground, z, scale, desert, accent = M.clay) {
  const radius = 0.16 * scale, height = 0.27 * scale;
  cylinder(accent, x, ground + height / 2, z, radius, height, { seg: 8, res: 2 });
  cylinder(accent, x, ground + height - 0.025 * scale, z, radius * 1.12, 0.055 * scale, { seg: 8, res: 2 });
  cylinder(M.soil, x, ground + height + 0.004, z, radius * 0.84, 0.012, { seg: 8, res: 2 });
  if (desert) {
    cylinder(M.green, x, ground + height + 0.23 * scale, z, 0.08 * scale, 0.45 * scale, { seg: 8, res: 2, bevel: 0.035 * scale });
    cylinder(M.green, x + 0.105 * scale, ground + height + 0.22 * scale, z, 0.04 * scale, 0.2 * scale, { axis: 'x', seg: 6, res: 2 });
    cylinder(M.green, x + 0.19 * scale, ground + height + 0.3 * scale, z, 0.04 * scale, 0.19 * scale, { seg: 6, res: 2 });
    cylinder(M.flower, x, ground + height + 0.47 * scale, z, 0.045 * scale, 0.04 * scale, { seg: 6, res: 2 });
  } else {
    cylinder(M.green, x, ground + height + 0.23 * scale, z, 0.023 * scale, 0.46 * scale, { seg: 6, res: 2 });
    for (let j = 0; j < 5; j++) {
      const angle = j * 72 * Math.PI / 180;
      leaf(x + Math.cos(angle) * 0.13 * scale, ground + height + (0.26 + (j % 2) * 0.11) * scale,
        z + Math.sin(angle) * 0.11 * scale, 0.2 * scale, 0.43 * scale, j % 2 ? -40 : 40, j % 2 ? M.leaf : M.green, j * 72);
    }
  }
}

// Recessed botanical silhouettes are behind the front face of the mullions.
// Their flat jade backing remains the source model's opaque glazing colour.
function specimen(x, z, desert, turn = 0, scale = 1) {
  const partsBefore = allParts().length;
  box(M.innerPot, 0, 0.47, 0.013, 0.66, 0.06, 0.023);
  for (const sx of [-1, 1]) box(M.innerLeaf, sx * 0.26, 0.325, 0.014, 0.035, 0.29, 0.018);
  box(M.innerPot, 0, 0.64, 0.012, 0.33, 0.28, 0.018);
  box(M.innerLeaf, 0, 1.05, 0.017, 0.035, 0.6, 0.012);
  if (desert) {
    roundedBox(M.innerLeaf, 0, 1.13, 0.02, 0.14, 0.75, 0.025, 0.06, { seg: 1, res: 2 });
    box(M.innerLeaf, 0.15, 1.15, 0.021, 0.26, 0.085, 0.016);
    roundedBox(M.innerLeaf, 0.27, 1.31, 0.021, 0.09, 0.34, 0.025, 0.04, { seg: 1, res: 2 });
  } else {
    for (let j = 0; j < 4; j++) leaf((j % 2 ? 1 : -1) * 0.16, 1.02 + j * 0.13, 0.023, 0.22, 0.48, j % 2 ? -47 : 47, M.innerLeaf);
  }
  for (const p of allParts().slice(partsBefore)) {
    for (let i = 0; i < p.positions.length; i += 3) {
      p.positions[i] *= scale;
      p.positions[i + 1] = 0.18 + (p.positions[i + 1] - 0.18) * scale;
      p.positions[i + 2] *= scale * 0.30;
    }
    transform(p, { rotY: turn, move: [x, 0, z] });
  }
}

function bench(x, z) {
  for (const sx of [-1, 1]) {
    box(M.accent, x + sx * 0.52, 0.27, z, 0.055, 0.54, 0.24);
    box(M.accent, x + sx * 0.52, 0.64, z - 0.13, 0.045, 0.56, 0.045);
  }
  for (let j = 0; j < 3; j++) {
    box(M.wood, x, 0.54, z - 0.095 + j * 0.095, 1.22, 0.055, 0.075, { uv: 0.9 });
    box(M.wood, x, 0.68 + j * 0.105, z - 0.13, 1.22, 0.075, 0.035, { uv: 0.9 });
  }
}

async function sharedTextures() {
  const signs = [
    ['#356c60', '열대식물원', '온실 · TROPICAL HOUSE', 'A'],
    ['#347988', '열대식물원', '온실 · 아열대 수집원', 'B'],
    ['#a85d43', '사막식물 온실', 'DESERT BOTANICAL HOUSE', 'A'],
    ['#79618f', '사막식물 온실', '다육식물 · DESERT HOUSE', 'B'],
  ];
  const flower = (cx, cy) => Array.from({ length: 5 }, (_, j) => {
    const a = (j * 72 - 90) * Math.PI / 180;
    return `<ellipse cx="${cx + Math.cos(a) * 18}" cy="${cy + Math.sin(a) * 18}" rx="13" ry="15" fill="#fff0bc"/>`;
  }).join('') + `<circle cx="${cx}" cy="${cy}" r="10" fill="#e1ae4e"/>`;
  const body = signs.map(([bg, title, subtitle, variant], i) => `<g transform="translate(0 ${i * 100})">
    <rect width="512" height="100" fill="${bg}"/><rect x="6" y="5" width="500" height="90" rx="5" fill="none" stroke="#f4deb1" stroke-width="3"/>
    ${flower(52, 46)}<text x="287" y="51" text-anchor="middle" font-size="43" fill="#fff6df">${title}</text>
    <text x="282" y="79" text-anchor="middle" font-size="18" fill="#f8e6bc">${subtitle}</text>
    <circle cx="474" cy="25" r="13" fill="#f4deb1"/><text x="474" y="31" text-anchor="middle" font-size="18" fill="${bg}">${variant}</text></g>`).join('');
  const small = [
    ['관람 안내', '09:00–18:00'], ['관리실', 'STAFF'], ['12-3', '식물원길'], ['12-4', '식물원길'],
    ['영업중', '어서 오세요'], ['열대 식물', 'TROPICAL'], ['사막 식물', 'DESERT'], ['분리수거', 'RECYCLE'],
  ].map(([a, b], i) => {
    const x = i % 4 * 128, y = 400 + Math.floor(i / 4) * 56;
    return `<g transform="translate(${x} ${y})"><rect x="2" y="2" width="124" height="52" rx="4" fill="#fff3d8" stroke="#4d776a" stroke-width="3"/><text x="64" y="27" font-size="22" text-anchor="middle" fill="#355d50">${a}</text><text x="64" y="45" font-size="12" text-anchor="middle" fill="#806a4b">${b}</text></g>`;
  }).join('');
  return [
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><g font-family="WenQuanYi Zen Hei">${body}${small}</g></svg>`, 512, 512),
    await woodTexture('oak', { size: 128, marks: false }),
    await concreteTexture(PALETTE.sand, { size: 128, seed: 120 }),
  ];
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const desert = /l18-03/.test(row.short || row.id), expanded = /-b-v1/.test(row.short || row.id);
  const variant = (desert ? 2 : 0) + (expanded ? 1 : 0);
  const accent = desert ? (expanded ? PALETTE.lilac : PALETTE.clay) : (expanded ? PALETTE.teal : PALETTE.teal);
  const fascia = desert ? (expanded ? PALETTE.butter : PALETTE.peach) : (expanded ? PALETTE.mint : PALETTE.cream);
  const materials = [
    { name: 'Original flat jade glass', color: GLASS },
    { name: 'Original 50 mm cream greenhouse frame', color: rgba(PALETTE.cream) },
    { name: 'Collection coloured curved end fascia', color: rgba(fascia) },
    { name: 'Collection doors and brackets', color: rgba(accent) },
    { name: 'Sandstone threshold', texture: 2 }, { name: 'Shared oak bench slats', texture: 1 },
    { name: 'Terracotta pots', color: rgba(desert ? PALETTE.clay : PALETTE.peach) },
    { name: 'Botanical green', color: rgba(PALETTE.teal.map((c, i) => c * (i === 0 ? 0.65 : 0.85))) },
    { name: 'Fresh leaves', color: rgba(PALETTE.sage) }, { name: 'Pot soil', color: rgba(PALETTE.charcoal) },
    { name: 'Matte service metal', color: rgba(PALETTE.steel) }, { name: 'Dark ventilation openings', color: rgba(PALETTE.navy) },
    { name: 'Warm porch lamp', color: rgba(PALETTE.butter) }, { name: 'Shared Korean sign atlas', texture: 0 },
    { name: 'Original dark door glass', color: DOOR_GLASS },
    { name: 'Plant collection seen through jade glazing', color: blend(GLASS, rgba(PALETTE.teal), 0.48) },
    { name: 'Planters seen through jade glazing', color: blend(GLASS, rgba(PALETTE.sand), 0.35) },
    { name: 'Small botanical flowers', color: rgba(expanded ? PALETTE.blush : PALETTE.butter) },
  ];
  const E = row.entrance || { x: 0, z: D / 2 - 0.19, nx: 0, nz: 1 };
  if (E.nx !== 0 || E.nz !== 1) throw Error('The L18 source entrances must face +z.');
  const front = E.z - 0.25, back = -D / 2 + 0.22, side = W / 2 - 0.16;
  const eave = 2.78, rise = H - eave - 0.025, roofFront = E.z - 0.15;

  // The slab is only under the building. Its original two entrance steps
  // provide the extreme front edge; the original barrel provides the rear.
  box(M.stone, 0, 0.10, (back + front) / 2, W - 0.05, 0.16, front - back + 0.1);
  box(M.stone, E.x, 0.04, D / 2 - 0.14, 0.94, 0.08, 0.28);
  box(M.stone, E.x, 0.11, E.z - 0.055, 0.94, 0.08, 0.29);

  // Individual opaque panes, not a new facade over an open diorama.
  for (const sx of [-1, 1]) {
    box(M.glass, sx * side, 1.48, (front + back) / 2, 0.045, 2.6, front - back);
    box(M.frame, sx * side, 0.24, (front + back) / 2, 0.065, 0.12, front - back + 0.08);
    box(M.frame, sx * side, eave - 0.035, (front + back) / 2, 0.05, 0.07, front - back + 0.08);
    box(M.frame, sx * side, 1.64, (front + back) / 2, 0.052, 0.035, front - back);
    for (let j = 0; j <= 6; j++) {
      const z = back + (front - back) * j / 6;
      box(M.frame, sx * side, 1.48, z, 0.05, 2.6, 0.05);
    }
  }
  for (const [z, normal] of [[front, 1], [back, -1]]) {
    box(M.glass, 0, 1.48, z, side * 2, 2.6, 0.04);
    box(M.frame, 0, 0.25, z + normal * 0.025, side * 2, 0.14, 0.05);
    box(M.frame, 0, 2.745, z + normal * 0.025, side * 2, 0.07, 0.05);
    box(M.frame, 0, 1.68, z + normal * 0.025, side * 2, 0.035, 0.05);
    for (let j = 0; j <= 6; j++) {
      if (j === 3 && normal > 0) continue;
      const x = (j / 6 * 2 - 1) * (W / 2 - 0.1);
      box(M.frame, x, 1.48, z + normal * 0.025, 0.05, 2.6, 0.05);
    }
  }

  barrel(M.glass, W / 2, rise, eave, -D / 2, roofFront);
  archEnd(M.fascia, W / 2, rise, eave, roofFront + 0.002, 1);
  archEnd(M.fascia, W / 2, rise, eave, -D / 2, -1);
  box(M.fascia, 0, eave - 0.018, (front + roofFront) / 2, W - 0.06, 0.036, roofFront - front + 0.004);
  box(M.fascia, 0, eave - 0.018, (-D / 2 + back) / 2, W - 0.06, 0.036, back + D / 2);
  for (let j = 0; j < 8; j++) archRib(M.frame, W / 2 - 0.1, rise, eave, -D / 2 + 0.1 + (roofFront + D / 2 - 0.2) * j / 7);
  // Collection vents enrich the original solid curved fascia without
  // changing its outline: A has horizontal slats, B has vertical slats.
  for (const sx of [-1, 1]) {
    const x = sx * W * 0.235, z = roofFront;
    box(M.frame, x, 3.10, z + 0.018, 0.60, 0.27, 0.034);
    box(M.accent, x, 3.10, z + 0.039, 0.51, 0.19, 0.008);
    for (let j = 0; j < (expanded ? 4 : 3); j++) {
      if (expanded) box(M.frame, x - 0.18 + j * 0.12, 3.10, z + 0.048, 0.022, 0.19, 0.012);
      else box(M.frame, x, 3.04 + j * 0.06, z + 0.048, 0.51, 0.018, 0.012);
    }
  }

  // Door face is at the actual entrance, not the catalog depth midpoint.
  const dz = E.z, dh = 1.72, dy = 0.18 + dh / 2;
  for (const sx of [-1, 1]) box(M.frame, E.x + sx * 0.5, dy, (front + dz) / 2, 0.06, dh, dz - front + 0.04);
  box(M.frame, E.x, 1.91, (front + dz) / 2, 1.06, 0.075, dz - front + 0.04);
  box(M.accent, E.x, 1.03, dz - 0.031, 0.94, 1.7, 0.062);
  box(M.doorGlass, E.x, 1.14, dz + 0.004, 0.75, 1.29, 0.012);
  for (const sx of [-1, 1]) box(M.frame, E.x + sx * 0.37, 1.14, dz + 0.016, 0.027, 1.29, 0.018);
  box(M.frame, E.x, 1.14, dz + 0.017, 0.027, 1.29, 0.018);
  box(M.metal, E.x + 0.28, 1.06, dz + 0.062, 0.035, 0.23, 0.035);
  for (const y of [0.96, 1.16]) box(M.metal, E.x + 0.28, y, dz + 0.038, 0.032, 0.022, 0.06);
  atlasDecal(E.x, 1.48, dz + 0.029, 0.32, 0.14, [0, 456, 128, 56]);
  // Thin, attached entrance shade, below the original sign position.
  box(M.accent, E.x, 1.96, (front + dz) / 2, 1.26, 0.045, dz - front + 0.10);
  for (let j = 0; j < 6; j++) box(j % 2 ? M.frame : M.accent, E.x - 0.525 + j * 0.21, 1.927, dz + 0.035, 0.21, 0.055, 0.035);
  box(M.accent, 0, 2.34, front + 0.09, 2.30, 0.64, 0.14);
  atlasDecal(0, 2.34, front + 0.164, 2.23, 0.57, [0, variant * 100, 512, 100]);
  box(M.accent, 0.73, 1.77, front + 0.065, 0.10, 0.14, 0.13);
  box(M.light, 0.73, 1.75, front + 0.144, 0.095, 0.10, 0.04);
  box(M.accent, -0.77, 1.67, front + 0.05, 0.30, 0.21, 0.10);
  atlasDecal(-0.77, 1.67, front + 0.104, 0.27, 0.17, [expanded ? 384 : 256, 400, 128, 56]);

  for (const x of [-W * 0.32, -W * 0.19, W * 0.19, W * 0.32]) specimen(x, front + 0.025, desert, 0, expanded ? 1.1 : 1);
  for (const z of [back + (front - back) * 0.23, back + (front - back) * 0.64]) specimen(side + 0.025, z, desert, 90, expanded ? 1.13 : 1);

  // A real rear service door, threshold and lamp remain readable in rear views.
  box(M.frame, 0, 1.08, back - 0.045, 1.02, 1.80, 0.09);
  box(M.accent, 0, 1.07, back - 0.10, 0.88, 1.68, 0.04);
  box(M.doorGlass, 0, 1.47, back - 0.124, 0.63, 0.56, 0.012);
  box(M.metal, -0.29, 1.04, back - 0.154, 0.12, 0.025, 0.04);
  box(M.stone, 0, 0.09, -D / 2 + 0.11, 1.10, 0.18, 0.22);
  atlasDecal(0, 0.73, back - 0.124, 0.46, 0.20, [128, 400, 128, 56], '-z');
  box(M.accent, 0, 2.02, back - 0.035, 0.19, 0.10, 0.13);
  box(M.light, 0, 2.0, back - 0.109, 0.13, 0.06, 0.035);

  // Small slope vents touch the curved roof and stay below its crown.
  for (const sx of [-1, 1]) {
    const vx = sx * W * 0.31, vz = back + (front - back) * (expanded ? 0.33 : 0.27);
    const vy = eave + rise * Math.sqrt(1 - (vx / (W / 2)) ** 2);
    cylinder(M.accent, vx, vy + 0.055, vz, 0.13, 0.25, { seg: 8, res: 2 });
    cylinder(M.frame, vx, vy + 0.19, vz, 0.19, 0.035, { seg: 8, res: 2 });
  }
  for (const sx of [-1, 1]) {
    box(M.accent, sx * (W / 2 - 0.07), 2.755, (back + front) / 2, 0.09, 0.08, front - back + 0.12);
    cylinder(M.accent, sx * (W / 2 - 0.055), 1.44, back + 0.12, 0.032, 2.6, { seg: 8, res: 3 });
    box(M.accent, sx * (W / 2 - 0.09), 0.25, back + 0.12, 0.10, 0.05, 0.075);
  }
  const az = back + 1.32;
  box(M.accent, side + 0.035, 1.72, az, 0.07, 0.07, 0.9);
  box(M.metal, side + 0.084, 2.02, az, 0.12, 0.55, 0.78);
  cylinder(M.ink, side + 0.147, 2.02, az - 0.13, 0.19, 0.008, { axis: 'x', seg: 10, res: 2 });
  cylinder(M.metal, side + 0.153, 2.02, az - 0.13, 0.047, 0.008, { axis: 'x', seg: 8, res: 2 });
  for (let j = 0; j < 5; j++) box(M.frame, side + 0.151, 1.84 + j * 0.085, az + 0.235, 0.012, 0.024, 0.21);

  // All street furniture fits in the source model's shallow entrance strip.
  const streetZ = D / 2 - 0.21;
  bench(-W * 0.31, streetZ - 0.02);
  pot(W * 0.32, 0, streetZ, 0.92, desert);
  pot(-W * 0.42, 0, streetZ, 0.72, desert);
  if (expanded) pot(W * 0.43, 0, streetZ, 0.68, desert, M.accent);
  box(M.accent, 1.25, 0.67, front + 0.16, 0.58, 1.0, 0.065);
  atlasDecal(1.25, 0.88, front + 0.198, 0.51, 0.25, [0, 400, 128, 56]);
  atlasDecal(1.25, 0.53, front + 0.198, 0.51, 0.23, [desert ? 256 : 128, 456, 128, 56]);
  for (const sx of [-1, 1]) box(M.accent, 1.25 + sx * 0.21, 0.17, front + 0.16, 0.05, 0.34, 0.07);
  box(M.accent, -1.25, 0.275, streetZ, 0.31, 0.55, 0.27);
  box(M.frame, -1.25, 0.57, streetZ, 0.34, 0.04, 0.29);
  atlasDecal(-1.25, 0.35, streetZ + 0.141, 0.25, 0.11, [384, 456, 128, 56]);

  return { materials, textures: await sharedTextures(), bake: { strength: 0.15 } };
}

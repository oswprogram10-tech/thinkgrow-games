// prp163: the original bus silhouettes, equipment counts, door sides and -Z driving direction.
// Source colours were read separately from every original GLB's COLOR_0 attributes;
// their material factors are white. These values are linear, not display/sRGB colours.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, paintTexture, drawing } from '../../style.mjs';

const SOURCES = {
  'v96-bonnet-school-bus-001-v1': { body: [0.4507857859134674, 0.5972017645835876, 0.6444796919822693], equipment: 1, coach: false },
  'v96-bonnet-school-bus-002-v1': { body: [0.5457244515419006, 0.6172065734863281, 0.3967552185058594], equipment: 2, coach: false },
  'v96-bonnet-school-bus-003-v1': { body: [0.68668532371521, 0.5028864741325378, 0.577580451965332], equipment: 3, coach: false },
  'v96-luggage-coach-001-v1': { body: [0.4507857859134674, 0.5972017645835876, 0.6444796919822693], equipment: 1, coach: true },
  'v96-luggage-coach-002-v1': { body: [0.5457244515419006, 0.6172065734863281, 0.3967552185058594], equipment: 2, coach: true },
  'v96-luggage-coach-003-v1': { body: [0.68668532371521, 0.5028864741325378, 0.577580451965332], equipment: 3, coach: true },
};
const C = {
  ivory: [0.8549926280975342, 0.8069522380828857, 0.68668532371521], steel: [0.3325, 0.4072, 0.4397],
  rubber: [0.12477181851863861, 0.16513219475746155, 0.1946178376674652], frame: [0.11697066575288773, 0.18447498977184296, 0.22696587443351746],
  glass: [0.5583, 0.7758, 0.8228], windshield: [0.5149, 0.7157, 0.7682],
  red: [0.6584, 0.3467, 0.3185], lamp: [1, 0.8714, 0.5457],
};
const linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const srgb = v => v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
const hex = c => '#' + c.map(v => Math.round(srgb(v) * 255).toString(16).padStart(2, '0')).join('');
const fine = { seg: 1, res: 20, uv: 0.36 };
const soft = { seg: 2, res: 20, uv: 0.6 };
function rb(m, x, y, z, w, h, d, r = 0.008, opts = fine) {
  const p = roundedBox(m, x, y, z, w, h, d, r, opts);
  // The kit duplicates rounded edge vertices between box faces. Neutral mottled paint
  // does not need those UV seams: weld coincident position/normal pairs, retaining
  // exactly the same bevel surface and every triangle, with substantially less data.
  const seen = new Map(), P = [], N = [], U = [], remap = [];
  for (let i = 0; i < p.positions.length / 3; i++) {
    const pos = p.positions.slice(i * 3, i * 3 + 3), normal = p.normals.slice(i * 3, i * 3 + 3);
    const key = [...pos, ...normal].map(v => Math.round(v * 1e7)).join(',');
    if (!seen.has(key)) {
      seen.set(key, P.length / 3);
      P.push(...pos); N.push(...normal); U.push(...p.uvs.slice(i * 2, i * 2 + 2));
    }
    remap.push(seen.get(key));
  }
  p.positions = P; p.normals = N; p.uvs = U; p.indices = p.indices.map(i => remap[i]);
  return p;
}

// One identical three-texture set is embedded in each member of the bundle.
// Neutral paint is colour-corrected in the material factors, keeping the originals' exact hues.
async function sharedTextures() {
  const ivory = hex(C.ivory), dark = hex(C.frame), steel = hex(C.steel), rubber = hex(C.rubber);
  const text = (str, y = 75, size = 19) => `<text x="64" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei, sans-serif" font-weight="bold" font-size="${size}" fill="${dark}">${str}</text>`;
  const sign = (str, small = '') => `<rect x="3" y="35" width="122" height="58" rx="8" fill="${ivory}"/><rect x="7" y="39" width="114" height="50" rx="6" fill="none" stroke="${steel}" stroke-width="2"/>${text(str, small ? 62 : 72, 18)}${small ? text(small, 81, 13) : ''}`;
  const plate = n => `<rect x="5" y="37" width="118" height="54" rx="5" fill="${ivory}"/><rect x="9" y="41" width="110" height="46" rx="3" fill="none" stroke="${dark}" stroke-width="2"/>${text('새싹 ' + n, 74, 25)}<circle cx="15" cy="64" r="2" fill="${steel}"/><circle cx="113" cy="64" r="2" fill="${steel}"/>`;
  const wheel = `<rect width="128" height="128" fill="${rubber}"/><circle cx="64" cy="64" r="61" fill="${steel}"/><circle cx="64" cy="64" r="55" fill="${ivory}"/><circle cx="64" cy="64" r="43" fill="${steel}"/>${Array.from({ length: 6 }, (_, i) => `<g transform="rotate(${i * 60} 64 64)"><rect x="58" y="19" width="12" height="36" rx="5" fill="${ivory}"/><circle cx="64" cy="43" r="2.6" fill="${dark}"/></g>`).join('')}<circle cx="64" cy="64" r="18" fill="${ivory}"/><circle cx="64" cy="64" r="11" fill="${steel}"/>`;
  const vent = `<rect width="128" height="128" rx="8" fill="${steel}"/>${Array.from({ length: 9 }, (_, i) => `<rect x="12" y="${12 + 12 * i}" width="104" height="5" rx="2.5" fill="${dark}"/>`).join('')}<circle cx="7" cy="7" r="2" fill="${ivory}"/><circle cx="121" cy="121" r="2" fill="${ivory}"/>`;
  const cells = [
    sign('어린이 통학'), sign('즐거운 여행'), sign('안전 운행'), sign('비상문', '손잡이를 당겨요'),
    plate('01'), plate('02'), plate('03'), sign('수하물', '짐을 확인해요'),
    wheel, vent, sign('천천히'), sign('승차문', '차례차례 타요'),
    sign('정기 점검'), sign('안전 거리'), sign('구급함'), sign('출발 전 확인'),
  ];
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${ivory}"/>${cells.map((s, i) => `<g transform="translate(${i % 4 * 128} ${Math.floor(i / 4) * 128})">${s}</g>`).join('')}</svg>`;
  const glass = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#f5f5f5"/></linearGradient></defs><rect width="128" height="128" fill="url(#g)"/><path d="M15 0H29L100 128H86Z" fill="#fff"/><path d="M37 0H42L113 128H108Z" fill="#fff"/><path d="M0 118H128" stroke="#ededed" stroke-width="2"/></svg>`;
  return [
    await paintTexture(PALETTE.white, { size: 128, seed: 163, chips: 1 }),
    await drawing(glass, 128, 128),
    await drawing(atlas, 512, 512),
  ];
}

function tile(mat, cell, x, y, z, w, h, face, { crop = false } = {}) {
  const p = decal(mat, x, y, z, w, h, face);
  const ox = (cell % 4) * 128, oy = Math.floor(cell / 4) * 128;
  // Rectangular signs occupy the middle of their square tile. Avoid shrinking their lettering.
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (ox + 2 + p.uvs[i] * 124) / 512;
    p.uvs[i + 1] = (oy + (crop ? 34 : 2) + p.uvs[i + 1] * (crop ? 60 : 124)) / 512;
  }
  return p;
}

function wheelDisk(mat, side, x, y, z, r) {
  const P = [x, y, z], N = [side, 0, 0], U = [0.125, 0.625], I = [], n = 20;
  for (let i = 0; i <= n; i++) {
    const a = i * Math.PI * 2 / n, u = Math.cos(a), v = Math.sin(a);
    P.push(x, y + r * v, z + side * r * u);
    N.push(side, 0, 0);
    U.push((64 + 61 * u) / 512, (320 - 61 * v) / 512);
    if (i < n) I.push(0, i + 2, i + 1);
  }
  allParts().push({ material: mat, positions: P, normals: N, uvs: U, indices: I, decal: true,
    box: { min: [x - 0.001, y - r, z - r], max: [x + 0.001, y + r, z + r] } });
}

function wheelRim(mat, side, x, y, z) {
  const P = [], N = [], U = [], I = [], n = 20;
  for (let i = 0; i <= n; i++) {
    const a = i * 2 * Math.PI / n;
    for (const r of [0.181, 0.151]) {
      P.push(x, y + r * Math.sin(a), z + side * r * Math.cos(a));
      N.push(side, 0, 0); U.push(0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a));
    }
    if (i < n) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  allParts().push({ material: mat, positions: P, normals: N, uvs: U, indices: I, decal: true,
    box: { min: [x - 0.001, y - 0.181, z - 0.181], max: [x + 0.001, y + 0.181, z + 0.181] } });
}

export default async function make(row) {
  const source = SOURCES[row.short];
  if (!source) throw new Error('Not a member of bus bundle prp163: ' + row.short);
  const { body, coach, equipment: variant } = source;
  const W = row.w, D = row.d, H = row.h, L = D - 0.135, Y = H - 2.00298;
  const BODY = 0, IVORY = 1, STEEL = 2, RUBBER = 3, FRAME = 4, GLASS = 5, WINDSCREEN = 6,
    RED = 7, LAMP = 8, PRINT = 9;
  const paintFactor = c => [...c.map((v, i) => v / linear(PALETTE.white[i] / 255)), 1];
  const materials = [
    { name: 'Original body paint ' + row.short, texture: 0, color: paintFactor(body) },
    { name: 'Original warm ivory roof, hubs and luggage doors', texture: 0, color: paintFactor(C.ivory) },
    { name: 'Original steel roof equipment and bumpers', texture: 0, color: paintFactor(C.steel) },
    { name: 'Original charcoal tyres', texture: 0, color: paintFactor(C.rubber) },
    { name: 'Original dark frame and entry door', texture: 0, color: paintFactor(C.frame) },
    { name: 'Original opaque blue side windows', texture: 1, color: [...C.glass, 1] },
    { name: 'Original opaque windscreen and door glass', texture: 1, color: [...C.windshield, 1] },
    { name: 'Original red rear lamps', color: [...C.red, 1] },
    { name: 'Original warm front lamps and reflectors', color: [...C.lamp, 1] },
    { name: 'Shared Korean markings, fasteners, wheel hubs and grilles', texture: 2 },
  ];

  // Four original wheel centres; the tyres touch y=0, and original hub rims establish width.
  const axleZ = L * 0.34, tyreR = 0.27298;
  rb(FRAME, 0, 0.329 + Y, 0, 0.9028, 0.12, L * 0.86, 0.025);
  for (const z of [-axleZ, axleZ]) {
    cylinder(STEEL, 0, tyreR, z, 0.052, 1.25, { axis: 'x', seg: 10, res: 20 });
    for (const s of [-1, 1]) {
      cylinder(RUBBER, s * 0.61, tyreR, z, tyreR, 0.13, { axis: 'x', seg: 24, bevel: 0.018, res: 20 });
      cylinder(STEEL, s * 0.684, tyreR, z, 0.181, 0.052, { axis: 'x', seg: 20, caps: false, res: 20 });
      // An open annulus frames a recessed hub: no coplanar cap obscures the spokes/bolts.
      wheelRim(STEEL, s, s * (W / 2), tyreR, z);
      wheelDisk(PRINT, s, s * (W / 2 - 0.001), tyreR, z, 0.164);
      // Narrow moulded sidewall rings, expressed as a textured disc on the hub.
      rb(RUBBER, s * 0.65, 0.35, z + 0.32, 0.028, 0.16, 0.025, 0.005);
    }
  }

  // Original cabin and bonnet dimensions, with softened panel edges.
  rb(BODY, 0, 1.14298 + Y, coach ? 0 : 0.31, 1.22, 1.3, coach ? L : L - 0.62, 0.045, soft);
  if (!coach) rb(BODY, 0, 0.74298 + Y, -L / 2 + 0.31, 1.1102, 0.4, 0.62, 0.035, soft);
  rb(IVORY, 0, 1.82798 + Y, 0.2, 1.255, 0.07, L * 0.8, 0.025, soft);
  // Body-coloured panel joints and the slender existing lower safety rail.
  for (const s of [-1, 1]) {
    rb(STEEL, s * 0.616, 0.525 + Y, coach ? 0 : 0.3, 0.024, 0.04, coach ? L - 0.04 : L - 0.66, 0.009);
    rb(BODY, s * 0.615, coach ? 1.014 : 0.85, 0.3, 0.02, 0.025, L - 0.84, 0.007);
  }

  // Original four/five/six-window layouts and pale-blue faces on the same panels.
  const count = variant + 3, first = coach ? L * 0.37 : L * 0.37 + 0.0806,
    last = coach ? -L * 0.34 : -L * 0.34 + 0.5208, windowY = (coach ? 1.32298 : 1.16298) + Y;
  for (const s of [-1, 1]) for (let i = 0; i < count; i++) {
    const z = first + (last - first) * i / (count - 1);
    rb(STEEL, s * 0.618, windowY, z, 0.024, 0.502, 0.414, 0.009);
    const pane = decal(GLASS, s * 0.631, windowY, z, 0.386, 0.474, s > 0 ? '+x' : '-x');
    // Each pane has its own full reflection UVs rather than repeating a texture across the bus.
    if (pane.uvs.length !== 8) throw new Error('Unexpected pane UVs');
    box(STEEL, s * 0.633, windowY + 0.115, z, 0.004, 0.009, 0.384);
    box(IVORY, s * 0.636, windowY + 0.126, z + 0.095, 0.006, 0.022, 0.038);
  }

  // The actual driving face remains -Z, matching the original front-direction node.
  const windZ = coach ? -L / 2 - 0.013 : -L / 2 + 0.607;
  rb(STEEL, 0, 1.33298 + Y, windZ + 0.002, 1.069, 0.612, 0.028, 0.016);
  decal(WINDSCREEN, 0, 1.33298 + Y, windZ - 0.013, 1.031, 0.574, '-z');
  for (const s of [-1, 1]) {
    const p = rb(FRAME, s * 0.245, 1.115, windZ - 0.018, 0.29, 0.012, 0.009, 0.004);
    transform(p, { rotZ: s * 13, about: [s * 0.245, 1.115, windZ - 0.018] });
    rb(STEEL, s * 0.28, 1.09, windZ - 0.02, 0.022, 0.027, 0.01, 0.005);
    // Compact mirrors fit inside the original hub-to-hub width.
    rb(STEEL, s * 0.632, 1.37, windZ + 0.07, 0.075, 0.019, 0.028, 0.007);
    rb(FRAME, s * 0.662, 1.397, windZ + 0.061, 0.075, 0.15, 0.036, 0.014);
    decal(WINDSCREEN, s * 0.662, 1.397, windZ + 0.042, 0.054, 0.123, '-z');
  }
  tile(PRINT, coach ? 1 : 0, 0, 1.71, windZ - 0.014, 0.63, 0.103, '-z', { crop: true });

  // Original single passenger door on -X; add an actual handle, seal, hinges and a treaded step.
  const doorZ = -L * 0.28, doorX = -0.626;
  rb(FRAME, doorX, 0.95298 + Y, doorZ, 0.025, 0.89, 0.42, 0.012);
  decal(WINDSCREEN, -0.64, 1.12298 + Y, doorZ, 0.31, 0.4, '-x');
  box(STEEL, -0.643, 0.933, doorZ, 0.008, 0.015, 0.36);
  rb(IVORY, -0.651, 0.871, doorZ + 0.137, 0.023, 0.115, 0.018, 0.007);
  for (const y of [0.665, 1.29]) rb(STEEL, -0.647, y, doorZ - 0.2, 0.026, 0.055, 0.026, 0.007);
  rb(STEEL, -0.656, 0.472, doorZ, 0.095, 0.045, 0.438, 0.012);
  tile(PRINT, 9, -0.656, 0.496, doorZ, 0.075, 0.382, 'up');
  tile(PRINT, 11, -0.644, 0.728, doorZ, 0.29, 0.115, '-x', { crop: true });

  // Ivory luggage doors exist only on the original coach's -X side.
  if (coach) for (let i = 0; i < variant + 2; i++) {
    const z = L * 0.3 - i * 0.6;
    rb(STEEL, -0.625, 0.66298, z, 0.024, 0.29, 0.53, 0.009);
    rb(IVORY, -0.64, 0.66298, z, 0.024, 0.27, 0.51, 0.012);
    rb(STEEL, -0.655, 0.744, z, 0.016, 0.033, 0.106, 0.007);
    box(FRAME, -0.664, 0.743, z, 0.005, 0.011, 0.064);
    for (const dz of [-0.19, 0.19]) box(STEEL, -0.654, 0.556, z + dz, 0.007, 0.022, 0.04);
    if (i === 0) tile(PRINT, 7, -0.653, 0.632, z, 0.28, 0.098, '-x', { crop: true });
  }

  // Preserve the original one/two/three roof boxes, now with gaskets, vents and panel screws.
  for (let i = 0; i < variant; i++) {
    const z = 0.6 - i * 0.45;
    rb(FRAME, 0, 1.855 + Y, z, 0.626, 0.025, 0.276, 0.009);
    rb(STEEL, 0, H - 0.0804, z, 0.6832, 0.1592, 0.32, 0.023, soft);
    tile(PRINT, 9, 0, H - 0.0006, z, 0.555, 0.225, 'up');
    for (const s of [-1, 1]) box(IVORY, s * 0.297, H - 0.0004, z + 0.118, 0.01, 0.0008, 0.01);
    for (const s of [-1, 1]) {
      tile(PRINT, 9, s * 0.342, H - 0.08, z, 0.215, 0.071, s > 0 ? '+x' : '-x');
    }
  }

  // Existing bumper positions and paired warm front/red rear lamp lenses.
  for (const end of [-1, 1]) {
    const face = end > 0 ? '+z' : '-z', z = end * (L / 2 + 0.0275);
    rb(STEEL, 0, 0.493, z, 1.26, 0.08, 0.065, 0.021);
    for (const s of [-1, 1]) {
      rb(RUBBER, s * 0.49, 0.493, z + end * 0.033, 0.13, 0.059, 0.012, 0.006);
      rb(STEEL, s * 0.3904, 0.64298, end * (L / 2 + 0.0225), 0.196, 0.112, 0.09, 0.017);
      rb(end > 0 ? RED : LAMP, s * 0.3904, 0.64298, end * (D / 2 - 0.0125), 0.17, 0.09, 0.025, 0.012);
      box(IVORY, s * 0.3904, 0.662, end * (D / 2 - 0.0004), 0.125, 0.009, 0.0007);
    }
    rb(STEEL, 0, 0.64, end * (L / 2 + 0.041), 0.32, 0.145, 0.05, 0.012);
    tile(PRINT, variant + 3, 0, 0.64, end * (D / 2), 0.30, 0.125, face, { crop: true });
  }

  // Rear emergency/service panel: body colour stays on the original solid rear face.
  rb(STEEL, 0, 1.163, L / 2 + 0.001, 0.625, 0.842, 0.018, 0.025);
  rb(BODY, 0, 1.163, L / 2 + 0.012, 0.603, 0.819, 0.014, 0.021);
  tile(PRINT, 3, 0, 1.433, L / 2 + 0.020, 0.417, 0.17, '+z', { crop: true });
  rb(IVORY, 0.225, 1.058, L / 2 + 0.029, 0.022, 0.115, 0.024, 0.007);
  for (const y of [0.882, 1.46]) rb(STEEL, -0.308, y, L / 2 + 0.022, 0.025, 0.071, 0.025, 0.006);
  tile(PRINT, 2, 0, 1.682, L / 2 + 0.001, 0.66, 0.205, '+z', { crop: true });

  // Short Korean route names, small reflectors and a rear service vent; no added colour bands.
  for (const s of [-1, 1]) {
    tile(PRINT, coach ? 1 : 0, s * 0.611, coach ? 1.702 : 1.597, 0.2, 0.84, 0.175, s > 0 ? '+x' : '-x', { crop: true });
    for (const z of [L / 2 - 0.16, -L / 2 + (coach ? 0.18 : 0.79)]) {
      rb(LAMP, s * 0.623, 0.58, z, 0.014, 0.033, 0.09, 0.007);
    }
    tile(PRINT, 9, s * 0.612, 0.725, L / 2 - 0.32, 0.31, 0.14, s > 0 ? '+x' : '-x');
  }
  if (!coach) {
    // Bonnet shut line, latch and intake stay on the original coloured bonnet.
    for (const s of [-1, 1]) {
      box(STEEL, s * 0.5555, 0.872, -L / 2 + 0.28, 0.006, 0.008, 0.43);
      rb(STEEL, s * 0.56, 0.804, -L / 2 + 0.13, 0.013, 0.054, 0.034, 0.005);
    }
    tile(PRINT, 9, 0, 0.805, -L / 2 - 0.001, 0.42, 0.13, '-z');
  }
  return { materials, textures: await sharedTextures(), bake: { rays: 32, far: 0.16, strength: 0.22 } };
}

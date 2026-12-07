import { allParts, roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { PALETTE, drawing, paintTexture, metalTexture } from '../../style.mjs';
import { sourceParts } from './_bundle-prp281-source.mjs';

// All dimensions and main colours come from this individual original, including
// its vertex colours (the original material base factors alone are all white).
const M = { BODY: 0, IVORY: 1, BASE: 2, ENAMEL: 3, STEEL: 4, CONTROL: 5, PANEL: 6, LABEL: 7, BOWL: 8, GASKET: 9 };
const fine = { seg: 1, res: 1, uv: 0.25 };
const large = { seg: 2, res: 0.22, uv: 0.35 };
const color = values => [...values, 1];
// Texture pixels are sRGB; source vertex colours and material factors are linear.
const rgb = values => values.map(v => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
const matte = part => part.color.map(v => v * (part.metallic > 0.3 ? 1 - part.metallic : 1));

function bounds(part) {
  part.box = {
    min: [0, 1, 2].map(k => Math.min(...part.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...part.positions.filter((_, i) => i % 3 === k))),
  };
  return part;
}

function rounded(material, x, y, z, w, h, d, radius = 0.004, options = fine) {
  return roundedBox(material, x, y, z, w, h, d, radius, options);
}

function sourceBox(part, material, radius = 0.004, options = fine) {
  const [x, y, z] = part.center, [w, h, d] = part.size;
  return rounded(material, x, y, z, w, h, d, radius, options);
}

function sourceCylinder(part, material, segments = 24, bevel = 0.002) {
  const [x, y, z] = part.center;
  return cylinder(material, x, y, z, part.size[0] / 2, part.size[1], { seg: segments, bevel, res: 1, uv: 0.3 });
}

function sourceMesh(source, material) {
  const part = { material, positions: [...source.positions], normals: [...source.normals], indices: [...source.indices], uvs: source.positions.flatMap((_, i) => i % 3 === 0 ? [source.positions[i] * 3, source.positions[i + 1] * 3] : []) };
  allParts().push(bounds(part));
  return part;
}

function orientedDisc(material, center, axis, radius, thickness, segments = 10) {
  const length = Math.hypot(...axis), y = axis.map(v => v / length);
  const reference = Math.abs(y[2]) < 0.8 ? [0, 0, 1] : [1, 0, 0];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const tangent = cross(y, reference), t = Math.hypot(...tangent), x = tangent.map(v => v / t), z = cross(x, y);
  const part = cylinder(material, 0, 0, 0, radius, thickness, { seg: segments, res: 1 });
  for (let i = 0; i < part.positions.length; i += 3) {
    const p = part.positions.slice(i, i + 3), n = part.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) {
      part.positions[i + k] = center[k] + x[k] * p[0] + y[k] * p[1] + z[k] * p[2];
      part.normals[i + k] = x[k] * n[0] + y[k] * n[1] + z[k] * n[2];
    }
  }
  bounds(part);
  return { x, y, z };
}

function tapDetails(part) {
  // Locate the original end-cap centre rather than moving or thinning the tap.
  const lateral = part.size[0] < part.size[2] ? 0 : 2;
  const verts = [];
  for (let i = 0; i < part.positions.length; i += 3) {
    if (Math.abs(part.positions[i + lateral] - part.min[lateral]) < 1e-6) verts.push(part.positions.slice(i, i + 3));
  }
  let tip, elbow;
  if (lateral === 2) {
    tip = verts.reduce((a, b) => a[0] < b[0] ? a : b);
    elbow = verts.filter(v => v[0] > tip[0] + part.size[0] * 0.4).reduce((a, b) => a[1] > b[1] ? a : b);
  } else {
    tip = verts.reduce((a, b) => a[2] > b[2] ? a : b);
    elbow = verts.reduce((a, b) => a[2] < b[2] ? a : b);
  }
  tip = [...tip]; elbow = [...elbow];
  tip[lateral] = part.center[lateral]; elbow[lateral] = part.center[lateral];
  const axis = tip.map((v, k) => v - elbow[k]), length = Math.hypot(...axis), direction = axis.map(v => v / length);
  const r = part.size[lateral] * 0.36;
  const frame = orientedDisc(M.BASE, tip, direction, r, 0.0009, 10);
  const face = tip.map((v, k) => v + direction[k] * 0.00065);
  orientedDisc(M.STEEL, face, direction, r * 0.77, 0.0006, 10);
  for (const offset of [-0.42, 0, 0.42]) {
    const center = face.map((v, k) => v + direction[k] * 0.00045 + frame.x[k] * r * offset);
    orientedDisc(M.BASE, center, direction, r * 0.11, 0.00035, 6);
  }
}

function lathe(material, x, z, profile, segments = 24, smooth = false) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < profile.length - 1; j++) {
    const [r0, y0] = profile[j], [r1, y1] = profile[j + 1];
    const length = Math.hypot(r1 - r0, y1 - y0) || 1;
    const radial = (y1 - y0) / length, vertical = (r0 - r1) / length, start = P.length / 3;
    for (let edge = 0; edge < 2; edge++) for (let i = 0; i <= segments; i++) {
      const [r, y] = profile[j + edge], a = i * 2 * Math.PI / segments;
      let nr = radial, ny = vertical;
      if (smooth) {
        const prev = profile[Math.max(0, j + edge - 1)], next = profile[Math.min(profile.length - 1, j + edge + 1)];
        const len = Math.hypot(next[0] - prev[0], next[1] - prev[1]) || 1;
        nr = (next[1] - prev[1]) / len; ny = (prev[0] - next[0]) / len;
      }
      P.push(x + r * Math.cos(a), y, z + r * Math.sin(a));
      N.push(nr * Math.cos(a), ny, nr * Math.sin(a));
      U.push((x + r * Math.cos(a)) * 3, (z + r * Math.sin(a)) * 3);
    }
    for (let i = 0; i < segments; i++) {
      const a = start + i, b = a + segments + 1;
      I.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I };
  allParts().push(bounds(part));
  return part;
}

function ring(material, part, inside = 0.78, segments = 24) {
  const [x, , z] = part.center, radius = part.size[0] / 2;
  const low = part.min[1], high = part.max[1], b = Math.min(0.0025, part.size[1] * 0.08), r = radius * inside;
  return lathe(material, x, z, [
    [radius - b, low], [radius, low + b], [radius, high - b],
    [radius - b, high], [r + b, high], [r, high - b], [r, low + b], [r + b, low], [radius - b, low],
  ], segments);
}

function control(part) {
  const [x, y, z] = part.center, radius = part.size[0] / 2;
  const profile = Array.from({ length: 9 }, (_, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 8;
    return [radius * Math.cos(a), y + radius * Math.sin(a)];
  });
  lathe(M.CONTROL, x, z, profile, 12, true);
  // A recessed-looking seam around the original spherical push button.
  const h = radius * 0.12, bandY = y + radius * 0.28;
  const bandR = Math.sqrt(radius * radius - (bandY - y) ** 2) + 0.00015;
  lathe(M.CONTROL, x, z, [[bandR - 0.0005, bandY - h / 2], [bandR, bandY], [bandR - 0.0005, bandY + h / 2]], 12);
}

function screw(x, y, z, radius = 0.006, facing = 'up') {
  cylinder(M.STEEL, x, y, z, radius, 0.002, { seg: 8, axis: facing === 'up' ? 'y' : 'z', res: 1 });
  if (facing === 'up') box(M.BASE, x, y + 0.0011, z, radius * 1.1, 0.0004, radius * 0.22);
  else box(M.BASE, x, y, z + 0.0011, radius * 1.1, radius * 0.22, 0.0004);
}

function plateBolts(part) {
  const [x, , z] = part.center;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    screw(x + sx * (part.size[0] / 2 - 0.035), part.max[1] + 0.0005, z + sz * (part.size[2] / 2 - 0.035));
  }
}

function label(cell, x, y, z, width, height, facing = '+z') {
  const p = decal(M.LABEL, x, y, z, width, height, facing);
  const u = cell % 2 / 2, v = Math.floor(cell / 2) / 2;
  p.uvs = p.uvs.map((value, i) => (i % 2 ? v : u) + value / 2);
}

function drainDetails(part) {
  sourceCylinder(part, M.BASE, 16, 0.0007);
  // Small slots, the steel rim and two fixing heads read as a removable strainer.
  const [x, , z] = part.center, y = part.max[1] + 0.0003, r = part.size[0] / 2;
  const rim = { ...part, min: [x - r * 0.97, y - 0.001, z - r * 0.97], max: [x + r * 0.97, y, z + r * 0.97], center: [x, y - 0.0005, z], size: [r * 1.94, 0.001, r * 1.94] };
  ring(M.STEEL, rim, 0.84, 16);
  for (const dz of [-0.45, 0, 0.45]) box(M.ENAMEL, x, y + 0.0002, z + dz * r, r * 0.9, 0.0004, r * 0.09);
}

function bowl(lower, upper, floor, drain, button, tap) {
  sourceCylinder(lower, M.BOWL, 24, 0.0025);
  ring(M.BOWL, upper);
  sourceCylinder(floor, M.ENAMEL, 24, 0.001);
  drainDetails(drain);
  sourceMesh(tap, M.STEEL);
  tapDetails(tap);
  control(button);
}

function servicePanel(column, y, h) {
  const x = column.center[0], z = column.min[2] - 0.0005, width = column.size[0] * 0.69;
  // A hairline gasket is mostly covered by a same-colour powder-coated panel.
  rounded(M.GASKET, x, y, z, width, h, 0.001, 0.001);
  rounded(M.BODY, x, y, z - 0.0006, width - 0.004, h - 0.004, 0.0008, 0.0003);
  for (const side of [-1, 1]) {
    cylinder(M.STEEL, x + side * (width / 2 - 0.012), y + h / 2 - 0.018, z - 0.0013, 0.004, 0.001, { seg: 8, axis: 'z', res: 1 });
  }
}

function doubleFountain(p) {
  sourceBox(p[5], M.BASE, 0.004);
  sourceBox(p[0], M.BODY, 0.006, large);
  sourceBox(p[1], M.BODY, 0.004);
  sourceBox(p[2], M.BODY, 0.004);
  bowl(p[6], p[7], p[3], p[8], p[14], p[9]);
  bowl(p[10], p[11], p[4], p[12], p[15], p[13]);
  plateBolts(p[5]);
  label(0, p[0].center[0], 0.407, p[0].max[2] + 0.001, 0.117, 0.046);
  servicePanel(p[0], 0.271, 0.23);
  for (const arm of [p[1], p[2]]) {
    screw(arm.center[0], arm.center[1], arm.max[2] + 0.001, 0.006, '+z');
  }
}

function refillFountain(p) {
  sourceBox(p[4], M.BASE, 0.004);
  sourceBox(p[0], M.BODY, 0.006, large);
  sourceBox(p[1], M.IVORY, 0.005);
  sourceBox(p[14], M.GASKET, 0.004);
  sourceBox(p[15], M.PANEL, 0.003);
  sourceMesh(p[5], M.STEEL);
  tapDetails(p[5]);
  sourceBox(p[6], M.STEEL, 0.003);
  for (const i of [7, 8, 9]) sourceBox(p[i], M.BASE, 0.002);
  sourceCylinder(p[3], M.BODY, 20, 0.003);
  bowl(p[10], p[11], p[2], p[12], p[16], p[13]);
  plateBolts(p[4]);
  label(1, 0, 1.15, p[15].max[2] + 0.0008, 0.141, 0.071);
  label(2, 0, 0.422, p[0].max[2] + 0.001, 0.147, 0.06);
  servicePanel(p[0], 0.54, 0.47);
  // Screws in the backplate, shelf lip and canopy; small seam under the cap.
  for (const x of [-0.099, 0.099]) for (const y of [0.875, 1.309]) screw(x, y, p[14].max[2] + 0.0015, 0.005, '+z');
  for (const x of [-0.147, 0.147]) screw(x, p[6].max[1] + 0.0005, 0.121, 0.005);
  rounded(M.ENAMEL, 0, 1.388, 0.0928, 0.29, 0.005, 0.002, 0.0007);
  for (const x of [-0.156, 0.156]) for (const z of [-0.279, 0.056]) screw(x, p[1].max[1] - 0.0014, z, 0.004);
}

function roundFountain(p) {
  sourceCylinder(p[8], M.BASE, 12, 0.003);
  sourceCylinder(p[0], M.BODY, 24, 0.003);
  // Keep the original six separate full-thickness ivory flutes.
  for (let i = 2; i <= 7; i++) sourceBox(p[i], M.IVORY, 0.0025);
  const lower = p[9], [x, , z] = lower.center, r = lower.size[0] / 2;
  lathe(M.BOWL, x, z, [[0, lower.min[1]], [r * 0.88, lower.min[1]], [r * 0.88, lower.center[1] - 0.001], [r, lower.center[1]], [r, lower.max[1] - 0.002], [r * 0.88, lower.max[1]], [0, lower.max[1]]]);
  ring(M.BOWL, p[10]);
  sourceCylinder(p[1], M.ENAMEL, 24, 0.001);
  drainDetails(p[11]);
  sourceMesh(p[12], M.STEEL);
  tapDetails(p[12]);
  control(p[13]);
  label(0, 0, 0.994, 0.1785, 0.103, 0.041);
  // Mountings stay inside the original twelve-sided base footprint.
  for (const x of [-0.18, 0.18]) for (const z of [-0.18, 0.18]) screw(x, p[8].max[1] + 0.0004, z, 0.006);
}

async function labelAtlas() {
  const ink = '#' + PALETTE.charcoal.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const cells = [
    ['식수대', '물을 아껴 써요'], ['물병 리필', '병을 놓고 채워요'],
    ['반려동물', '깨끗하게 이용해요'], ['음용수', '사용 후 꼭 잠가요'],
  ].map(([title, sub], i) => {
    const x = i % 2 * 256, y = Math.floor(i / 2) * 128;
    const icons = [
      '<path d="M36 26C26 42 18 53 18 64a18 18 0 0036 0c0-11-8-22-18-38z" fill="#2a9a9f"/><path d="M26 64q0 11 9 12" fill="none" stroke="#e7dcc2" stroke-width="3" stroke-linecap="round"/>',
      '<path d="M28 30h18v13l7 10v31q0 7-7 7H28q-7 0-7-7V53l7-10z" fill="none" stroke="#2a9a9f" stroke-width="4"/><path d="M29 25h16M25 66h24" stroke="#2a9a9f" stroke-width="5" stroke-linecap="round"/>',
      '<ellipse cx="36" cy="70" rx="16" ry="13" fill="#2a9a9f"/><ellipse cx="19" cy="51" rx="6" ry="9" fill="#2a9a9f" transform="rotate(-25 19 51)"/><ellipse cx="31" cy="42" rx="6" ry="9" fill="#2a9a9f"/><ellipse cx="44" cy="43" rx="6" ry="9" fill="#2a9a9f"/><ellipse cx="55" cy="53" rx="6" ry="9" fill="#2a9a9f" transform="rotate(25 55 53)"/>',
      '<path d="M36 27v49m-12-13 12 13 12-13M20 87h32" fill="none" stroke="#2a9a9f" stroke-width="5" stroke-linecap="round"/>',
    ];
    return `<g transform="translate(${x} ${y})"><rect width="256" height="128" fill="#e7dcc2"/><rect x="4" y="4" width="248" height="120" rx="12" fill="none" stroke="#a9b9b5" stroke-width="3"/>${icons[i]}<text x="151" y="59" font-family="WenQuanYi Zen Hei" font-size="33" text-anchor="middle" fill="${ink}">${title}</text><text x="138" y="97" font-family="WenQuanYi Zen Hei" font-size="20" text-anchor="middle" fill="${ink}">${sub}</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${cells}</svg>`, 512, 256);
}

export default async function make(row) {
  const p = sourceParts(row.short, true), suffix = row.short.slice(-3);
  let refs;
  if (suffix === '002') { doubleFountain(p); refs = { body: p[0], ivory: p[6], base: p[5], enamel: p[3], steel: p[9], control: p[14], panel: p[6] }; }
  else if (suffix === '003') { refillFountain(p); refs = { body: p[0], ivory: p[1], base: p[4], enamel: p[2], steel: p[5], control: p[16], panel: p[15] }; }
  else if (suffix === '001') { roundFountain(p); refs = { body: p[0], ivory: p[2], base: p[8], enamel: p[1], steel: p[12], control: p[13], panel: p[2] }; }
  else throw new Error(`Unsupported fountain ${row.short}`);

  // Normalize the tiny original export rounding to the exact catalog size.
  const min = [0, 1, 2].map(k => Math.min(...p.map(part => part.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...p.map(part => part.max[k])));
  const scale = [row.w, row.h, row.d].map((target, k) => target / (max[k] - min[k]));
  const origin = [(max[0] + min[0]) / 2, min[1], (max[2] + min[2]) / 2];
  for (const part of allParts()) {
    part.positions = part.positions.map((v, i) => (v - origin[i % 3]) * scale[i % 3]);
    bounds(part);
  }
  const textures = [
    await paintTexture(rgb(refs.body.color), { seed: 281, size: 128, chips: 1 }),
    await paintTexture(rgb(refs.ivory.color), { seed: 282, size: 128, chips: 1 }),
    await metalTexture(rgb(matte(refs.steel)), { seed: 283, size: 128 }),
    await labelAtlas(),
    await paintTexture(rgb(matte(p[suffix === '001' ? 10 : suffix === '002' ? 7 : 11])), { seed: 284, size: 128, chips: 1 }),
  ];
  return {
    materials: [
      { name: 'Original body paint, fine powder coat', texture: 0 },
      { name: 'Original ivory cap and flutes', texture: 1 },
      { name: 'Original dark metal base and drain', color: color(matte(refs.base)) },
      { name: 'Original pale blue-grey enamel wells', color: color(refs.enamel.color) },
      { name: 'Original slate steel, matte-calibrated', texture: 2 },
      { name: 'Original turquoise push controls', color: color(refs.control.color) },
      { name: 'Original cream refill panel', color: color(refs.panel.color) },
      { name: 'Shared Korean water-use labels', texture: 3 },
      { name: 'Original warm silver-ivory basins, matte-calibrated', texture: 4 },
      { name: 'Niche gasket and fine service seams', color: color(p[suffix === '003' ? 14 : suffix === '002' ? 5 : 8].color) },
    ],
    textures,
    bake: { strength: 0.04 },
  };
}

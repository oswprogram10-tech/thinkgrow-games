// A small dwelling over its garage: original offset masses, low gable and right-hand exterior stair.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE as P, brickTexture, plasterTexture, roofTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

const color = (name) => [...P[name].map((v) => v / 255), 1];
const hex = (name) => '#' + P[name].map((v) => v.toString(16).padStart(2, '0')).join('');
const rect = (x, y, w, h, fill, rest = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${hex(fill)}" ${rest}/>`;

async function windowsTexture() {
  const glass = await glassTexture({ tint: P.teal, curtain: P.ivory, size: 128 });
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="256" height="256">`;
  for (let i = 0; i < 4; i++) {
    const x = (i % 2) * 128, y = Math.floor(i / 2) * 128;
    svg += `<g transform="translate(${x} ${y})"><image xlink:href="data:${glass.mime};base64,${glass.data.toString('base64')}" width="128" height="128"/>`;
    svg += rect(18, 25, 92, 97, i === 1 ? 'navy' : 'warmGrey', 'opacity=".58"');
    if (i === 0 || i === 2) {
      svg += rect(22, 67, 79, 7, 'sand') + rect(26, 73, 5, 43, 'sand') + rect(92, 73, 5, 43, 'sand');
      for (let j = 0; j < 6; j++) svg += rect(28 + j * 9, 45 + (j % 2) * 4, 7, 22 - (j % 2) * 4, ['peach', 'sage', 'butter', 'blush', 'sky', 'cream'][j]);
      svg += rect(76, 81, 23, 32, 'teal', 'rx="5"') + rect(78, 111, 4, 12, 'sand');
    } else if (i === 1) {
      svg += rect(22, 90, 86, 25, 'sand', 'rx="6"') + rect(26, 82, 30, 19, 'ivory', 'rx="5"') + rect(61, 82, 39, 19, 'blush', 'rx="5"');
      svg += rect(89, 56, 3, 31, 'brass') + `<path d="M79 57 L86 40 H95 L104 57 Z" fill="${hex('butter')}"/>`;
    } else {
      svg += rect(25, 39, 78, 6, 'sand') + rect(25, 76, 78, 6, 'sand');
      for (let j = 0; j < 3; j++) svg += rect(30 + 24 * j, 52, 18, 23, ['clay', 'sage', 'butter'][j]);
      svg += rect(30, 87, 49, 27, 'peach') + rect(78, 95, 22, 19, 'sand');
    }
    svg += `<path d="M0 0 H22 L16 128 H0 Z M128 0 H106 L112 128 H128 Z" fill="${hex('ivory')}" opacity=".92"/>`;
    svg += `<path d="M24 0 H49 L109 128 H84 Z" fill="${hex('sky')}" opacity=".26"/></g>`;
  }
  return drawing(svg + '</svg>', 256, 256);
}

async function labelsTexture() {
  const text = (x, y, words, size, fill = 'navy') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" text-anchor="middle" fill="${hex(fill)}">${words}</text>`;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${rect(0, 0, 256, 256, 'ivory')}`;
  svg += rect(3, 3, 250, 82, 'sage', 'rx="9"') + rect(7, 7, 242, 74, 'ivory', 'rx="6"');
  svg += text(128, 42, '부속 주거동', 38) + text(128, 69, '차고 위 주거 · ADU', 17);
  svg += rect(3, 91, 121, 57, 'navy', 'rx="6"') + text(63, 129, '12-3', 34, 'ivory');
  svg += rect(131, 91, 122, 57, 'teal', 'rx="6"') + text(192, 126, '우편', 28, 'ivory');
  svg += rect(3, 157, 117, 96, 'steel', 'rx="6"');
  svg += `<circle cx="61" cy="205" r="39" fill="${hex('charcoal')}"/><circle cx="61" cy="205" r="31" fill="${hex('warmGrey')}"/>`;
  for (let i = 0; i < 7; i++) svg += `<path d="M61 205 Q31 178 61 172 Q73 183 61 205" fill="${hex('steel')}" transform="rotate(${i * 360 / 7} 61 205)"/>`;
  svg += `<circle cx="61" cy="205" r="8" fill="${hex('charcoal')}"/>`;
  svg += rect(131, 157, 122, 43, 'cream') + text(192, 185, '차고', 28);
  svg += rect(131, 207, 122, 46, 'sage', 'rx="5"') + text(192, 237, '분리수거', 21);
  return drawing(svg + '</svg>', 256, 256);
}

export default async function make(row) {
  const M = { brick: 0, plaster: 1, roof: 2, glass: 3, wood: 4, labels: 5, ivory: 6, teal: 7, sage: 8, grey: 9, dark: 10, clay: 11, brass: 12, leaf: 13, peach: 14, butter: 15, steel: 16 };
  const materials = [
    { name: 'Soft clay running-bond garage brick', texture: 0 },
    { name: 'Warm cream upper dwelling render', texture: 1 },
    { name: 'Muted slate gable shingles', texture: 2 },
    { name: 'Opaque reflected glass with curtains and rooms', texture: 3 },
    { name: 'Oak entrance and bench', texture: 4 },
    { name: 'Korean house plaques and utility details', texture: 5 },
    ...['ivory', 'teal', 'sage', 'warmGrey', 'charcoal', 'clay', 'brass', 'sage', 'peach', 'butter', 'steel'].map((name) => ({ name, color: color(name) })),
  ];
  const textures = [
    await brickTexture(P.clay, { rows: 11, size: 256 }),
    await plasterTexture(P.cream, { size: 256 }),
    await roofTexture(P.navy, { rows: 7, size: 256 }),
    await windowsTexture(),
    await woodTexture('oak', { size: 128, marks: false }),
    await labelsTexture(),
  ];
  const soft = (material, x, y, z, w, h, d, r = 0.025) => roundedBox(material, x, y, z, w, h, d, r, { seg: 1, res: 10 });
  const tube = (material, x, y, z, r, length, axis = 'y') => cylinder(material, x, y, z, r, length, { axis, seg: 8, res: 10 });
  const crop = (part, x, y, w, h) => {
    part.uvs = part.uvs.map((v, i) => (i % 2 ? y + v * h : x + v * w) / 256);
    return part;
  };
  const label = (x, y, z, w, h, area, facing = '+z') => crop(decal(M.labels, x, y, z, w, h, facing), ...area);
  const angles = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 };
  const put = (part, x, y, z, facing) => transform(part, { rotY: angles[facing], move: [x, y, z] });
  const window = (x, y, z, w, h, facing, room = 0) => {
    const add = (m, a, b, c, sx, sy, sz) => put(box(m, a, b, c, sx, sy, sz), x, y, z, facing);
    add(M.dark, 0, 0, 0.025, w + 0.12, h + 0.12, 0.055);
    const pane = crop(decal(M.glass, 0, 0, 0.058, w, h, '+z'), (room % 2) * 128 + 1, Math.floor(room / 2) * 128 + 1, 126, 126);
    put(pane, x, y, z, facing);
    for (const sx of [-1, 1]) add(M.ivory, sx * (w / 2 + 0.013), 0, 0.07, 0.065, h + 0.14, 0.075);
    for (const sy of [-1, 1]) add(M.ivory, 0, sy * (h / 2 + 0.027), 0.07, w + 0.15, 0.065, 0.075);
    add(M.ivory, 0, 0, 0.08, 0.035, h, 0.045);
    add(M.ivory, 0, -0.035, 0.08, w, 0.032, 0.045);
    add(M.ivory, 0, -h / 2 - 0.09, 0.065, w + 0.24, 0.075, 0.21);
  };
  const plant = (x, y, z, scale = 1, flowers = false) => {
    tube(M.clay, x, y + 0.14 * scale, z, 0.15 * scale, 0.28 * scale);
    tube(M.ivory, x, y + 0.255 * scale, z, 0.164 * scale, 0.05 * scale);
    tube(M.dark, x, y + 0.282 * scale, z, 0.133 * scale, 0.012);
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3;
      soft(M.leaf, x + Math.cos(a) * 0.075 * scale, y + (0.38 + (i % 2) * 0.06) * scale, z + Math.sin(a) * 0.075 * scale, 0.16 * scale, 0.23 * scale, 0.13 * scale, 0.045 * scale);
      if (flowers) tube(i % 2 ? M.butter : M.peach, x + Math.cos(a) * 0.075 * scale, y + 0.51 * scale, z + Math.sin(a) * 0.075 * scale, 0.045 * scale, 0.045 * scale);
    }
  };
  const rail = (x, y0, z0, y1, z1, thickness = 0.045) => {
    const dy = y1 - y0, dz = z1 - z0;
    transform(box(M.teal, 0, 0, 0, thickness, Math.hypot(dy, dz), thickness), { rotX: Math.atan2(dz, dy) * 180 / Math.PI, move: [x, (y0 + y1) / 2, (z0 + z1) / 2] });
  };

  // Offset lower garage and smaller upper dwelling, matching the original masses.
  box(M.grey, -0.3725, 0.08, -0.535, 3.88, 0.16, 3.18);
  box(M.brick, -0.3725, 0.985, -0.535, 3.8, 1.65, 3.1, { uv: 1.6, res: 0.7 });
  box(M.ivory, -0.5725, 1.73, -0.735, 3.52, 0.16, 3.02);
  soft(M.plaster, -0.5725, 2.635, -0.735, 3.4, 1.65, 2.9, 0.035);
  for (const x of [-2.2475, 1.1025]) box(M.ivory, x, 2.62, 0.728, 0.075, 1.64, 0.065);

  // Shallow original gable, defined ridge cap, eaves and supported rainwater pipes.
  const roof = prism(M.roof, M.plaster, -0.5725, 3.42, -0.735, 3.76, 3.2, 0.6383, { ridge: 'x', slab: 0.06, res: 0.8, uv: 1.4 });
  // Gable masonry ends at the dwelling walls, leaving the slate's original 18 cm overhang.
  transform(roof[2], { move: [0.18, 0, 0] });
  transform(roof[3], { move: [-0.18, 0, 0] });
  box(M.roof, -0.5725, row.h - 0.035, -0.735, 3.76, 0.07, 0.105);
  for (const z of [-2.34245, 0.87245]) {
    tube(M.teal, -0.5725, 3.425, z, 0.0375, 3.76, 'x');
    for (const x of [-2.205, 1.06]) box(M.teal, x, 3.38, z, 0.065, 0.08, 0.065);
  }
  for (const [x, z] of [[-2.21, 0.83], [1.065, -2.26]]) {
    tube(M.teal, x, 1.735, z, 0.035, 3.31);
    for (const y of [0.45, 1.65, 2.9]) box(M.steel, x, y, z > 0 ? 0.765 : -2.22, 0.095, 0.042, z > 0 ? 0.23 : 0.19);
    tube(M.teal, x, 0.10, z + (z > 0 ? 0.06 : -0.025), 0.035, 0.15, 'z');
  }
  tube(M.steel, -1.45, 3.81, -1.58, 0.105, 0.30);
  tube(M.teal, -1.45, 3.98, -1.58, 0.15, 0.05);

  // Wide sectional garage door with small windows and a sturdy lintel.
  box(M.dark, -0.9475, 0.825, 1.037, 2.38, 1.40, 0.04);
  soft(M.teal, -0.9475, 0.825, 1.071, 2.25, 1.31, 0.055, 0.025);
  for (let i = 1; i <= 5; i++) box(M.sage, -0.9475, 0.17 + i * 0.22, 1.103, 2.24, 0.018, 0.008);
  for (const x of [-2.135, 0.24]) box(M.ivory, x, 0.84, 1.08, 0.085, 1.48, 0.12);
  box(M.ivory, -0.9475, 1.55, 1.08, 2.46, 0.12, 0.14);
  for (const x of [-1.76, -1.23, -0.70, -0.17]) {
    box(M.ivory, x, 1.31, 1.113, 0.40, 0.22, 0.025);
    crop(decal(M.glass, x, 1.31, 1.13, 0.34, 0.165, '+z'), 130, 130, 123, 123);
  }
  box(M.brass, -0.9475, 0.51, 1.118, 0.22, 0.045, 0.035);
  label(-1.95, 1.72, 1.028, 0.42, 0.15, [133, 159, 118, 39]);

  // Main +z door sits exactly on the catalog entrance plane; an enclosed little porch connects it to the garage.
  const { x: ex, z: ez } = row.entrance;
  box(M.grey, ex, 0.08, (1.0 + ez) / 2, 1.05, 0.16, ez - 1.0);
  soft(M.plaster, ex, 0.93, (1.0 + ez) / 2, 1.05, 1.54, ez - 1.0, 0.025);
  box(M.dark, ex, 0.89, ez + 0.001, 0.80, 1.46, 0.016);
  box(M.wood, ex, 0.88, ez + 0.006, 0.72, 1.42, 0.018, { uv: 1.2 });
  for (const x of [ex - 0.405, ex + 0.405]) box(M.ivory, x, 0.89, ez + 0.028, 0.07, 1.50, 0.075);
  box(M.ivory, ex, 1.62, ez + 0.028, 0.88, 0.065, 0.075);
  crop(decal(M.glass, ex, 1.15, ez + 0.018, 0.43, 0.55, '+z'), 2, 2, 123, 123);
  box(M.ivory, ex, 1.15, ez + 0.029, 0.025, 0.55, 0.025);
  box(M.brass, ex + 0.235, 0.85, ez + 0.048, 0.035, 0.18, 0.038);
  box(M.grey, ex, 0.04, 1.75, 1.28, 0.08, 0.59);
  box(M.ivory, ex, 0.12, ez + 0.035, 0.91, 0.08, 0.24);
  soft(M.teal, ex, 1.77, 1.55, 1.28, 0.10, 0.84, 0.025);
  box(M.ivory, ex, 1.705, 1.935, 1.25, 0.065, 0.07);
  for (const x of [ex - 0.59, ex + 0.59]) box(M.ivory, x, 0.905, 1.89, 0.052, 1.65, 0.052);
  box(M.dark, ex + 0.47, 1.42, ez + 0.045, 0.11, 0.20, 0.07);
  soft(M.butter, ex + 0.47, 1.43, ez + 0.085, 0.075, 0.13, 0.06, 0.02);
  label(ex - 0.49, 1.38, ez + 0.02, 0.27, 0.135, [5, 93, 117, 53]);
  soft(M.teal, 0.45, 0.93, 1.70, 0.23, 0.28, 0.10, 0.018);
  label(0.45, 0.93, 1.755, 0.19, 0.12, [133, 93, 118, 53]);
  box(M.dark, 0.45, 1.013, 1.756, 0.16, 0.018, 0.009);

  // The house name belongs to the upper dwelling, immediately below its two street windows.
  soft(M.wood, -0.74, 1.985, 0.768, 1.85, 0.34, 0.055, 0.02);
  label(-0.74, 1.985, 0.8, 1.79, 0.31, [3, 3, 250, 82]);
  window(-1.43, 2.72, 0.715, 0.68, 0.84, '+z', 0);
  window(-0.22, 2.72, 0.715, 0.68, 0.84, '+z', 1);
  window(-1.43, 2.72, -2.185, 0.68, 0.84, '-z', 1);
  window(-0.22, 2.72, -2.185, 0.68, 0.84, '-z', 2);
  window(-2.2725, 2.72, -1.35, 0.65, 0.84, '-x', 0);
  window(-2.2725, 2.72, -0.25, 0.65, 0.84, '-x', 2);
  window(1.1275, 2.72, -1.28, 0.65, 0.84, '+x', 2);

  // Ten fully grounded treads ascend to a real landing and side entrance.
  const stairX = 2.0275, zFront = row.d / 2, run = 0.19, rise = 0.181;
  for (let i = 0; i < 10; i++) {
    const top = (i + 1) * rise, z = zFront - run * (i + 0.5);
    box(M.grey, stairX, top / 2, z, 0.80, top, run);
    box(M.ivory, stairX, top - 0.018, z + run / 2 - 0.025, 0.80, 0.036, 0.05);
  }
  box(M.grey, 1.7775, 1.74, 0.245, 1.30, 0.14, 0.75);
  for (const z of [-0.055, 0.50]) box(M.grey, 2.29, 0.845, z, 0.17, 1.69, 0.15);
  for (const x of [1.6275, 2.4275]) {
    for (const i of [0, 3, 6, 9]) {
      const y = (i + 1) * rise, z = zFront - run * (i + 0.5);
      box(M.teal, x, y + 0.35, z, 0.05, 0.70, 0.05);
    }
    rail(x, rise + 0.70, zFront - run / 2, 1.81 + 0.70, zFront - run * 9.5);
    rail(x, rise + 0.35, zFront - run / 2, 1.81 + 0.35, zFront - run * 9.5, 0.027);
  }
  for (const z of [-0.1075, 0.245, 0.5975]) box(M.teal, 2.4275, 2.15, z, 0.045, 0.70, 0.045);
  box(M.teal, 2.4275, 2.50, 0.245, 0.045, 0.045, 0.75);
  box(M.teal, 1.7775, 2.50, -0.1075, 1.30, 0.045, 0.045);
  for (const x of [1.28, 1.65, 2.04]) box(M.teal, x, 2.15, -0.1075, 0.035, 0.70, 0.035);
  put(box(M.ivory, 0, 0, 0, 0.69, 1.45, 0.075), 1.15, 2.535, 0.245, '+x');
  put(box(M.wood, 0, 0, 0.045, 0.58, 1.34, 0.035), 1.15, 2.535, 0.245, '+x');
  put(crop(decal(M.glass, 0, 0.25, 0.065, 0.35, 0.48, '+z'), 130, 2, 123, 123), 1.15, 2.535, 0.245, '+x');
  box(M.brass, 1.23, 2.49, 0.035, 0.04, 0.13, 0.03);
  soft(M.teal, 1.49, 3.31, 0.245, 0.78, 0.07, 0.86, 0.015);
  box(M.butter, 1.185, 3.08, -0.17, 0.08, 0.12, 0.09);

  // Bracketed outdoor AC, service conduit and a tidy rear utility corner.
  for (const x of [-1.55, -0.91]) box(M.steel, x, 1.05, -2.24, 0.07, 0.10, 0.26);
  soft(M.ivory, -1.23, 1.31, -2.24, 0.85, 0.48, 0.24, 0.035);
  label(-1.35, 1.31, -2.365, 0.39, 0.39, [5, 159, 113, 92], '-z');
  for (let i = 0; i < 5; i++) box(M.grey, -0.96, 1.18 + i * 0.06, -2.367, 0.17, 0.018, 0.012);
  tube(M.ivory, -0.78, 1.61, -2.23, 0.025, 0.68);
  soft(M.grey, 0.94, 1.15, -2.18, 0.25, 0.39, 0.12, 0.02);
  tube(M.steel, 0.94, 0.54, -2.15, 0.018, 0.77);
  for (let i = 0; i < 2; i++) {
    const x = 0.34 + i * 0.43;
    soft(i ? M.teal : M.sage, x, 0.265, -2.23, 0.34, 0.53, 0.25, 0.035);
    box(M.dark, x, 0.535, -2.23, 0.36, 0.04, 0.27);
    label(x, 0.34, -2.359, 0.27, 0.12, [133, 209, 118, 42], '-z');
  }

  // Flowers below the front window; plants, a slim rear bench and a parked bicycle.
  box(M.wood, -1.43, 2.23, 0.88, 0.79, 0.12, 0.23);
  box(M.dark, -1.43, 2.295, 0.88, 0.69, 0.01, 0.17);
  for (let i = 0; i < 5; i++) {
    tube(M.leaf, -1.73 + i * 0.15, 2.35, 0.88, 0.075, 0.12);
    tube(i % 2 ? M.butter : M.peach, -1.73 + i * 0.15, 2.43, 0.88, 0.052, 0.045);
  }
  plant(-2.02, 0, 1.28, 0.85, true);
  plant(1.91, 1.81, -0.015, 0.55);
  for (const x of [-0.58, 0.08]) box(M.teal, x, 0.21, -2.21, 0.065, 0.42, 0.19);
  for (const z of [-2.14, -2.25]) box(M.wood, -0.25, 0.45, z, 0.98, 0.06, 0.085);
  box(M.wood, -0.25, 0.69, -2.33, 0.98, 0.15, 0.045);
  for (const x of [-0.65, 0.15]) box(M.teal, x, 0.55, -2.32, 0.045, 0.51, 0.045);
  const bikeX = -2.355;
  for (const z of [-0.54, 0.24]) {
    // Twelve inexpensive tire segments give a genuinely open wheel, with three steel spoke diameters.
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, b = (i + 1) * Math.PI / 6;
      const y0 = 0.301 + Math.cos(a) * 0.28, y1 = 0.301 + Math.cos(b) * 0.28;
      const z0 = z + Math.sin(a) * 0.28, z1 = z + Math.sin(b) * 0.28;
      transform(box(M.dark, 0, 0, 0, 0.055, Math.hypot(y1 - y0, z1 - z0) + 0.008, 0.04), { rotX: Math.atan2(z1 - z0, y1 - y0) * 180 / Math.PI, move: [bikeX, (y0 + y1) / 2, (z0 + z1) / 2] });
    }
    for (let i = 0; i < 3; i++) transform(box(M.steel, 0, 0, 0, 0.012, 0.52, 0.012), { rotX: i * 60, move: [bikeX - 0.03, 0.301, z] });
    tube(M.steel, bikeX, 0.301, z, 0.035, 0.072, 'x');
  }
  const bikeBeam = (y0, z0, y1, z1) => {
    const dy = y1 - y0, dz = z1 - z0;
    transform(box(M.teal, 0, 0, 0, 0.035, Math.hypot(dy, dz), 0.035), { rotX: Math.atan2(dz, dy) * 180 / Math.PI, move: [bikeX - 0.05, (y0 + y1) / 2, (z0 + z1) / 2] });
  };
  for (const coords of [[0.32, -0.54, 0.35, -0.13], [0.35, -0.13, 0.73, -0.33], [0.73, -0.33, 0.32, -0.54], [0.35, -0.13, 0.72, 0.16], [0.72, 0.16, 0.73, -0.33], [0.32, 0.24, 0.88, 0.13]]) bikeBeam(...coords);
  box(M.dark, bikeX - 0.03, 0.79, -0.34, 0.08, 0.05, 0.24);
  box(M.steel, bikeX - 0.03, 0.88, 0.12, 0.10, 0.035, 0.035);

  return { materials, textures, bake: { rays: 48, far: 0.75, strength: 0.44 } };
}

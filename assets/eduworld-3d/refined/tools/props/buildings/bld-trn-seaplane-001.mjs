// 수상비행기 부두 & 폰툰 계류장: retain the offset gabled cabin, starboard
// water/pontoon and rooftop floatplane display of the original town landmark.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, sidingTexture, roofTexture, woodTexture,
  concreteTexture, glassTexture, drawing } from '../../style.mjs';

const linear = (c) => [...c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const css = (c) => `rgb(${c.map(Math.round).join(',')})`;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const M = { wall: 0, roof: 1, wood: 2, stone: 3, glass: 4, print: 5,
  ivory: 6, navy: 7, teal: 8, coral: 9, butter: 10, metal: 11, dark: 12,
  water: 13, ripple: 14, leaf: 15, soil: 16, mint: 17 };
const SOFT = { seg: 1, res: 5 };
const ATLAS = {
  sign: [0, 0, 512, 88], room: [0, 96, 128, 96], gear: [128, 96, 128, 96],
  timetable: [256, 96, 104, 128], open: [368, 96, 136, 40],
  number: [368, 144, 64, 40], fan: [440, 144, 64, 64],
  dock: [0, 200, 128, 48], bin: [136, 200, 112, 48],
  plate: [368, 216, 136, 32],
};

function printed(name, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, a, b] = ATLAS[name];
  p.uvs = p.uvs.map((q, i) => (i % 2 ? v + q * b : u + q * a) / (i % 2 ? 256 : 512));
  return p;
}

function face(facing, plane) {
  const isX = facing.endsWith('x'), s = facing.startsWith('-') ? -1 : 1;
  const at = (u, y, o) => isX ? [plane + s * o, y, -s * u] : [s * u, y, plane + s * o];
  return {
    box(m, u, y, o, w, h, d) { return box(m, ...at(u, y, o), ...(isX ? [d, h, w] : [w, h, d])); },
    glass(u, y, o, w, h) { return decal(M.glass, ...at(u, y, o), w, h, facing); },
    print(name, u, y, o, w, h) { return printed(name, ...at(u, y, o), w, h, facing); },
  };
}

function windowAt(f, u, y, w, h, interior) {
  f.box(M.navy, u, y, 0.019, w + 0.10, h + 0.10, 0.038);
  f.glass(u, y, 0.042, w, h);
  if (interior) f.print(interior, u, y - 0.04, 0.044, w * 0.82, h * 0.78);
  for (const sx of [-1, 1]) f.box(M.ivory, u + sx * (w / 2 - 0.022), y, 0.057, 0.046, h + 0.025, 0.04);
  for (const sy of [-1, 1]) f.box(M.ivory, u, y + sy * h / 2, 0.057, w + 0.045, 0.045, 0.04);
  f.box(M.ivory, u, y, 0.066, 0.038, h, 0.035);
  f.box(M.ivory, u, y - h / 2 - 0.065, 0.067, w + 0.18, 0.075, 0.20);
}

function lifering(x, y, z, r = 0.22) {
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, cx = x + Math.sin(a) * r, cy = y + Math.cos(a) * r;
    const p = box(i % 2 ? M.ivory : M.coral, cx, cy, z, r * 0.86, r * 0.37, 0.075);
    transform(p, { rotZ: -i * 45, about: [cx, cy, z] });
  }
  box(M.metal, x, y - r - 0.06, z - 0.035, 0.27, 0.035, 0.12);
}

function planter(x, z) {
  roundedBox(M.coral, x, 0.435, z, 0.28, 0.31, 0.28, 0.025, SOFT);
  box(M.soil, x, 0.595, z, 0.23, 0.016, 0.23);
  for (const [dx, dz, h] of [[-0.065, 0, 0.31], [0.065, 0.03, 0.39], [0, -0.05, 0.26]]) {
    const p = cylinder(M.leaf, x + dx, 0.60 + h / 2, z + dz, 0.075, h, { seg: 7, res: 2 });
    transform(p, { rotZ: dx < 0 ? 15 : -12, about: [x + dx, 0.60, z + dz] });
  }
}

async function makePrint() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
  const text = (x, y, t, size, fill = c.navy, anchor = 'middle') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" text-anchor="${anchor}" fill="${fill}">${t}</text>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${c.ivory}"/>
    <rect x="2" y="2" width="508" height="84" rx="11" fill="${c.navy}"/>
    <path d="M18 68 Q32 56 46 68 T74 68 T102 68" fill="none" stroke="${c.mint}" stroke-width="4"/>
    <path d="M30 36 L76 36 M53 20 L53 54 M38 52 L68 52" stroke="${c.butter}" stroke-width="6" stroke-linecap="round"/>
    ${text(302, 38, '수상비행기 부두', 32, c.ivory)}
    ${text(302, 70, '&amp; 폰툰 계류장', 24, c.butter)}
    <g transform="translate(0 96)"><rect width="128" height="96" fill="${c.sky}"/>
      <rect x="6" y="8" width="72" height="48" rx="3" fill="${c.ivory}"/>
      <path d="M12 41 L31 24 L50 40 L72 18 M18 49 L45 29 L64 46" fill="none" stroke="${c.teal}" stroke-width="5"/>
      <circle cx="31" cy="24" r="5" fill="${c.clay}"/><circle cx="64" cy="46" r="5" fill="${c.clay}"/>
      <rect x="8" y="69" width="113" height="8" fill="${css(WOODS.oak.base)}"/>
      <rect x="86" y="42" width="26" height="25" rx="3" fill="${c.navy}"/><rect x="92" y="47" width="14" height="12" fill="${c.mint}"/>
      <path d="M5 3 L29 3 L83 92 L60 92 Z" fill="${c.white}" opacity=".24"/></g>
    <g transform="translate(128 96)"><rect width="128" height="96" fill="${c.sky}"/>
      <path d="M8 37 H120 M8 74 H120" stroke="${css(WOODS.oak.base)}" stroke-width="7"/>
      <path d="M18 12 H39 V33 H18 Z M52 12 H73 V33 H52 Z M89 11 H110 V33 H89 Z" fill="${c.clay}"/>
      <path d="M26 12 V32 M60 12 V32 M97 11 V32" stroke="${c.ivory}" stroke-width="4"/>
      <rect x="13" y="48" width="31" height="22" fill="${c.butter}"/><rect x="53" y="47" width="21" height="23" fill="${c.ivory}"/>
      <path d="M87 65 Q103 39 116 65" fill="none" stroke="${c.navy}" stroke-width="8"/>
      <path d="M5 3 L26 3 L80 92 L59 92 Z" fill="${c.white}" opacity=".22"/></g>
    <rect x="258" y="98" width="100" height="124" rx="4" fill="${c.navy}"/>
    ${text(308, 120, '운항 안내', 17, c.ivory)}
    ${text(308, 148, '09:00', 21, c.butter)}${text(308, 174, '13:00', 21, c.butter)}
    ${text(308, 201, '구명조끼 착용', 11, c.ivory)}
    <rect x="370" y="98" width="132" height="36" rx="5" fill="${c.mint}"/>${text(436, 124, '매표 · 안내', 23)}
    <rect x="370" y="146" width="60" height="36" rx="5" fill="${c.navy}"/>${text(400, 172, '12-3', 20, c.ivory)}
    <rect x="442" y="146" width="60" height="60" rx="4" fill="${c.steel}"/><circle cx="472" cy="176" r="25" fill="${c.navy}"/>
    <g stroke="${c.steel}" stroke-width="3"><path d="M449 164 H495 M447 176 H497 M449 188 H495 M460 152 V200 M472 151 V201 M484 152 V200"/></g>
    <rect x="2" y="202" width="124" height="44" rx="5" fill="${c.navy}"/>${text(64, 231, '폰툰 01 →', 21, c.ivory)}
    <rect x="138" y="202" width="108" height="44" rx="5" fill="${c.mint}"/>${text(192, 231, '분리수거', 22)}
    ${text(436, 239, '물가 안전선', 19)}
    </svg>`, 512, 256);
}

export default async function make(row) {
  if (row.entrance.x !== 0 || row.entrance.nz !== 1) throw Error('Expected centred front entrance');
  const textures = await Promise.all([
    sidingTexture(mix(P.teal, P.navy, 0.20), { size: 256, boards: 7 }),
    roofTexture(P.navy, { size: 256, rows: 8 }),
    woodTexture('oak', { size: 256, marks: false }),
    concreteTexture(P.sand, { size: 128, joint: 0.6 }),
    glassTexture({ size: 128, tint: P.sky }), makePrint(),
  ]);
  const materials = ['salt-painted lap siding', 'slate roof', 'oak pontoon planks', 'warm concrete', 'opaque reflected glass', 'Korean signs and visible rooms'].map((name, texture) => ({ name, texture }));
  for (const [name, color] of Object.entries({ ivory: P.ivory, navy: P.navy, teal: P.teal,
    coral: P.clay, butter: P.butter, metal: P.steel, dark: P.charcoal,
    water: mix(P.teal, P.sky, 0.45), ripple: P.sky, leaf: P.sage,
    soil: WOODS.walnut.base, mint: P.mint })) materials.push({ name, color: linear(color) });

  // The plinth fixes the exact centred catalog footprint and y=0 contact.
  roundedBox(M.stone, 0, 0.09, 0, row.w, 0.18, row.d, 0.025, { seg: 1, res: 1.1, uv: 1.2 });
  box(M.ivory, 0, 0.21, 0, 4.76, 0.06, 4.36);
  box(M.stone, -0.63, 0.265, 0, 3.40, 0.05, 4.28, { uv: 1.3 });
  box(M.water, 1.65, 0.295, -0.04, 1.34, 0.06, 4.02);
  for (const z of [-2.08, 2.00]) box(M.ivory, 1.65, 0.33, z, 1.46, 0.12, 0.10);
  box(M.ivory, 2.35, 0.33, -0.04, 0.08, 0.12, 4.18);
  for (const [x, z, w] of [[2.10, -1.16, 0.26], [1.90, 1.15, 0.36], [2.10, 0.64, 0.25], [1.30, -1.72, 0.35]]) box(M.ripple, x, 0.329, z, w, 0.008, 0.025);

  // Original single compact cabin, offset left; cream corner posts and a belt rail.
  box(M.wall, -0.65, 1.535, -0.06, 3.05, 2.51, 3.68, { uv: 1.1, res: 0.75 });
  box(M.navy, -0.65, 0.39, -0.06, 3.10, 0.22, 3.72);
  for (const x of [-2.15, 0.85]) for (const z of [-1.88, 1.76]) box(M.ivory, x, 1.57, z, 0.11, 2.56, 0.11);
  for (const y of [0.54, 1.33, 2.73]) box(M.ivory, -0.65, y, -0.06, 3.13, 0.065, 3.76);
  prism(M.roof, M.wall, -0.65, 2.79, -0.06, 3.34, 3.98, 0.93, { ridge: 'z', slab: 0.09, uv: 1.4, res: 0.8 });
  for (const x of [-2.31, 1.01]) box(M.navy, x, 2.77, -0.06, 0.10, 0.11, 4.03);
  box(M.navy, -0.65, 3.735, -0.06, 0.13, 0.08, 4.04);

  const front = face('+z', 1.78), back = face('-z', -1.90), left = face('-x', -2.175), right = face('+x', 0.875);
  windowAt(front, -1.41, 1.94, 1.00, 0.87, 'room');
  for (const u of [-1.05, 0.05, 1.13]) windowAt(left, u, 1.96, 0.68, 0.90, u > 0 ? 'gear' : undefined);
  for (const u of [-1.02, 0.38]) windowAt(right, u, 1.94, 0.90, 0.87, u < 0 ? 'room' : 'gear');
  for (const u of [-0.18, 1.48]) windowAt(back, u, 1.96, 0.84, 0.91, 'room');

  // A shallow projecting vestibule puts the actual door on (0,+2.26), facing +z.
  box(M.wall, 0, 1.30, 1.97, 1.10, 2.04, 0.46);
  box(M.navy, 0, 1.31, 2.213, 0.99, 2.06, 0.044);
  box(M.ivory, 0, 1.31, 2.236, 0.88, 1.97, 0.016);
  decal(M.glass, 0, 1.45, row.entrance.z - 0.014, 0.75, 1.55, '+z');
  box(M.teal, 0, 0.57, 2.253, 0.78, 0.28, 0.012);
  box(M.ivory, 0, 1.38, 2.254, 0.76, 0.052, 0.012);
  box(M.metal, 0.27, 1.24, 2.254, 0.028, 0.29, 0.012);
  printed('open', 0, 1.87, 2.259, 0.60, 0.18);
  box(M.stone, 0, 0.28, 2.10, 1.14, 0.12, 0.32);
  box(M.butter, 0, 0.347, 2.19, 0.94, 0.014, 0.10);
  for (let i = 0; i < 7; i++) {
    const x = -0.54 + i * 0.18, m = i % 2 ? M.ivory : M.coral;
    box(m, x, 2.36, 1.99, 0.18, 0.065, 0.52);
    box(m, x, 2.30, 2.232, 0.18, 0.09, 0.04);
  }
  box(M.navy, -0.65, 2.76, 1.89, 2.89, 0.53, 0.18);
  printed('sign', -0.65, 2.76, 1.986, 2.78, 0.48);
  box(M.navy, 0.69, 2.22, 1.91, 0.23, 0.21, 0.15);
  box(M.butter, 0.69, 2.21, 2.005, 0.16, 0.17, 0.045);
  box(M.ivory, 0.69, 2.335, 2.005, 0.25, 0.06, 0.16);
  box(M.navy, -0.79, 2.20, 1.81, 0.35, 0.24, 0.066);
  printed('number', -0.79, 2.20, 1.845, 0.31, 0.20);
  box(M.ivory, -0.78, 1.51, 1.90, 0.34, 0.46, 0.12);
  printed('timetable', -0.78, 1.51, 1.966, 0.29, 0.39);

  // Waiting bench fixed to the apron, lifering, planter and recycling bin.
  for (const x of [-1.91, -1.10]) {
    box(M.navy, x, 0.46, 2.00, 0.055, 0.36, 0.28);
    box(M.navy, x, 0.73, 1.88, 0.055, 0.53, 0.055);
  }
  for (const z of [1.91, 2.01, 2.11]) box(M.wood, -1.505, 0.66, z, 1.02, 0.055, 0.085, { uv: 0.6 });
  for (const y of [0.81, 0.95]) box(M.wood, -1.505, y, 1.87, 1.02, 0.10, 0.045, { uv: 0.6 });
  lifering(-1.47, 1.25, 1.89, 0.20);
  planter(-2.12, 1.99);
  roundedBox(M.mint, 0.70, 0.52, 2.01, 0.28, 0.47, 0.30, 0.025, SOFT);
  box(M.navy, 0.70, 0.78, 2.01, 0.31, 0.05, 0.33);
  printed('bin', 0.70, 0.55, 2.166, 0.24, 0.10);

  // Floating timber platform, connecting gangway, cleats, fenders and boarding ladder.
  for (const z of [-0.52, 0.52]) roundedBox(M.navy, 1.44, 0.393, z, 1.06, 0.16, 0.24, 0.04, SOFT);
  box(M.wood, 1.05, 0.51, 0.0, 0.39, 0.09, 0.70, { uv: 0.55 });
  for (let i = 0; i < 8; i++) box(M.wood, 1.45, 0.535, -0.64 + i * 0.18, 1.06, 0.10, 0.166, { uv: 0.55 });
  for (const x of [0.97, 1.92]) for (const z of [-0.61, 0.62]) {
    box(M.wood, x, 0.79, z, 0.10, 0.56, 0.10);
    box(M.ivory, x, 1.08, z, 0.13, 0.055, 0.13);
    box(M.navy, x, 0.63, z, 0.16, 0.10, 0.16);
  }
  for (const z of [-0.61, 0.62]) for (const s of [-1, 1]) {
    const rope = box(M.ivory, 1.445 + s * 0.2375, 0.935, z, 0.485, 0.024, 0.024);
    transform(rope, { rotZ: s * 10.73, about: [1.445 + s * 0.2375, 0.935, z] });
  }
  for (const z of [-0.40, 0.40]) {
    box(M.metal, 1.68, 0.60, z, 0.17, 0.025, 0.11);
    box(M.metal, 1.68, 0.635, z, 0.045, 0.07, 0.045);
    box(M.metal, 1.68, 0.675, z, 0.22, 0.035, 0.055);
    box(M.ivory, 2.005, 0.56, z, 0.018, 0.22, 0.018);
    cylinder(M.navy, 2.005, 0.435, z, 0.10, 0.07, { axis: 'x', seg: 8, res: 2 });
  }
  box(M.navy, 1.45, 0.83, 0.665, 0.64, 0.23, 0.065);
  printed('dock', 1.45, 0.83, 0.702, 0.60, 0.20);
  for (const z of [-0.20, 0.20]) {
    box(M.metal, 2.035, 0.53, z, 0.035, 0.54, 0.035);
    box(M.metal, 1.985, 0.79, z, 0.135, 0.035, 0.035);
    box(M.metal, 1.935, 0.68, z, 0.035, 0.23, 0.035);
  }
  for (const y of [0.33, 0.49, 0.65]) box(M.metal, 2.035, y, 0, 0.045, 0.035, 0.42);
  for (const z of [-1.43, 1.44]) {
    cylinder(M.coral, 1.59, 0.43, z, 0.16, 0.21, { seg: 8, res: 2 });
    cylinder(M.ivory, 1.59, 0.59, z, 0.115, 0.17, { seg: 8, res: 2 });
    cylinder(M.butter, 1.59, 0.72, z, 0.045, 0.10, { seg: 8, res: 2 });
  }
  box(M.wood, 1.93, 0.425, -0.85, 0.19, 0.37, 0.19);
  box(M.navy, 1.93, 1.65, -0.85, 0.045, 2.65, 0.045);
  for (let i = 0; i < 4; i++) cylinder(i % 2 ? M.ivory : M.coral, 1.985 + i * 0.11, 2.82 - i * 0.025, -0.85, 0.12 - i * 0.018, 0.115, { axis: 'x', seg: 8, res: 2 });

  // Gutters and strapped downpipes; AC unit is supported on actual brackets.
  for (const [x, z] of [[-2.27, 1.48], [0.98, -1.65]]) {
    box(M.navy, x, 1.50, z, 0.065, 2.40, 0.065);
    for (const y of [0.55, 1.63, 2.49]) box(M.metal, x, y, z, 0.09, 0.035, 0.09);
    box(M.navy, x, 0.34, z + 0.045, 0.065, 0.09, 0.15);
  }
  roundedBox(M.ivory, -1.48, 0.91, -2.045, 0.74, 0.48, 0.27, 0.025, SOFT);
  printed('fan', -1.48, 0.91, -2.184, 0.43, 0.39, '-z');
  for (const x of [-1.76, -1.20]) box(M.metal, x, 0.62, -2.00, 0.055, 0.12, 0.30);
  box(M.ivory, -1.94, 1.01, -1.975, 0.045, 0.67, 0.045);
  box(M.ivory, -0.63, 1.00, -1.955, 0.84, 0.28, 0.07);
  printed('plate', -0.63, 1.00, -1.994, 0.76, 0.20, '-z');
  cylinder(M.metal, 0.25, 3.29, -1.34, 0.075, 0.38, { seg: 8, res: 2 });
  cylinder(M.navy, 0.25, 3.50, -1.34, 0.13, 0.06, { seg: 8, res: 2 });

  // Raised ridge skylight and a securely mounted floatplane: same rooftop silhouette.
  box(M.ivory, -0.65, 3.79, -0.06, 1.20, 0.56, 1.48);
  decal(M.glass, -0.65, 3.84, 0.686, 0.98, 0.28, '+z');
  box(M.navy, -0.65, 4.09, -0.06, 1.34, 0.08, 1.62);
  for (const x of [-1.17, -0.13]) for (const z of [-0.64, 0.54]) box(M.navy, x, 4.225, z, 0.07, 0.23, 0.10);
  for (const x of [-1.20, -0.10]) {
    roundedBox(M.metal, x, 4.40, -0.09, 0.31, 0.24, 2.36, 0.10, SOFT);
    box(M.coral, x, 4.425, 1.065, 0.31, 0.13, 0.08);
    for (const z of [-0.58, 0.52]) {
      const cx = x + (x < -0.65 ? 0.155 : -0.155);
      const p = box(M.navy, cx, 4.75, z, 0.045, 0.57, 0.055);
      transform(p, { rotZ: x < -0.65 ? -33.98 : 33.98, about: [cx, 4.75, z] });
    }
  }
  roundedBox(M.butter, -0.65, 5.09, 0.00, 0.63, 0.55, 1.25, 0.13, SOFT);
  roundedBox(M.butter, -0.65, 5.06, -0.88, 0.34, 0.31, 0.89, 0.10, SOFT);
  roundedBox(M.coral, -0.65, 5.07, 0.83, 0.53, 0.42, 0.40, 0.08, SOFT);
  box(M.navy, -0.65, 5.25, 0.633, 0.54, 0.24, 0.018);
  decal(M.glass, -0.65, 5.25, 0.644, 0.46, 0.18, '+z');
  for (const x of [-0.969, -0.331]) {
    box(M.navy, x, 5.25, 0.20, 0.016, 0.24, 0.69);
    decal(M.glass, x + (x < -0.65 ? -0.010 : 0.010), 5.25, 0.20, 0.61, 0.18, x < -0.65 ? '-x' : '+x');
  }
  roundedBox(M.butter, -0.65, 5.46, 0.02, 3.46, 0.11, 0.73, 0.045, SOFT);
  for (const x of [-2.27, 0.97]) box(M.coral, x, 5.465, 0.02, 0.22, 0.115, 0.73);
  for (const x of [-1.95, -1.46, 0.16, 0.65]) box(M.ivory, x, 5.522, 0.02, 0.018, 0.006, 0.60);
  for (const x of [-1.225, -0.075]) for (const z of [-0.20, 0.25]) {
    const strut = box(M.navy, x, 5.185, z, 0.036, 0.75, 0.04);
    transform(strut, { rotZ: x < -0.65 ? 51.71 : -51.71, about: [x, 5.185, z] });
  }
  roundedBox(M.coral, -0.65, 5.12, -1.12, 1.40, 0.075, 0.43, 0.03, SOFT);
  box(M.coral, -0.65, row.h - 0.31, -1.14, 0.11, 0.62, 0.49);
  box(M.butter, -0.65, 5.64, -1.14, 0.116, 0.08, 0.38);
  cylinder(M.navy, -0.65, 5.08, 1.105, 0.13, 0.18, { axis: 'z', seg: 10, res: 2 });
  for (let i = 0; i < 3; i++) {
    const blade = roundedBox(M.dark, -0.65, 5.36, 1.205, 0.075, 0.48, 0.055, 0.022, SOFT);
    transform(blade, { rotZ: i * 120 + 12, about: [-0.65, 5.08, 1.205] });
  }
  cylinder(M.metal, -0.65, 5.08, 1.255, 0.095, 0.08, { axis: 'z', seg: 10, res: 2 });
  return { materials, textures, bake: { rays: 48, far: 0.85, strength: 0.47 } };
}

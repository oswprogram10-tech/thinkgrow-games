// 마을 중앙은행: retain the original columned hall, three roof steps, rooftop coin,
// lower polygonal vault wing, left-hand ATM and little bullion display.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, concreteTexture, paintTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, s) => a.map((v) => v * s);
const rgb = (a) => `rgb(${a.map(Math.round).join(',')})`;
const linear = (a) => [...a.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const C = {
  green: shade(mix(P.teal, P.sage, 0.24), 0.67),
  door: mix(P.teal, P.navy, 0.20),
  vault: mix(P.navy, P.charcoal, 0.48),
  leaf: shade(mix(P.sage, P.teal, 0.28), 0.72),
  soil: shade(WOODS.walnut.base, 0.57),
};
const M = { wall: 0, stone: 1, roof: 2, glass: 3, print: 4, wood: 5,
  ivory: 6, teal: 7, dark: 8, steel: 9, brass: 10, gold: 11, vault: 12,
  leaf: 13, grass: 14, clay: 15, flower: 16, soil: 17, light: 18 };
const CELL = {
  name: [0, 0, 384, 64], welcome: [384, 0, 128, 64],
  teller: [0, 64, 96, 160], office: [96, 64, 96, 160],
  atm: [192, 64, 80, 112], hours: [272, 64, 80, 112],
  atmScreen: [198, 70, 68, 48],
  coin: [352, 64, 96, 96], fan: [448, 64, 64, 64],
  open: [192, 176, 80, 32], number: [272, 176, 80, 32],
  atmTitle: [352, 160, 96, 32], vault: [352, 192, 96, 32],
  bin: [448, 128, 64, 64], bullion: [192, 208, 160, 32],
  community: [0, 224, 192, 32],
};

function atlas() {
  const cream = rgb(P.ivory), ink = rgb(P.charcoal), teal = rgb(C.green), gold = rgb(P.brass);
  const sky = rgb(mix(P.sky, P.teal, 0.23)), white = rgb(P.white);
  const text = (x, y, size, str, fill = ink) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" fill="${fill}">${str}</text>`;
  const panel = (name, bg, body) => {
    const [x, y, w, h] = CELL[name];
    return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${bg}"/>${body}</svg>`;
  };
  const room = (office = false) => `<rect x="5" y="6" width="86" height="148" fill="${sky}"/>
    <rect x="12" y="15" width="72" height="78" fill="${rgb(P.cream)}"/>
    <path d="M15 18 V91 M81 18 V91" stroke="${rgb(P.sand)}" stroke-width="5"/>
    <rect x="17" y="32" width="28" height="21" rx="2" fill="${rgb(P.teal)}"/>
    ${text(31, 47, 12, office ? '상담' : '창구', cream)}
    <path d="M47 17 H70 V24 H47Z" fill="${gold}"/><path d="M59 6 V18" stroke="${ink}" stroke-width="2"/>
    <rect x="18" y="98" width="64" height="32" fill="${rgb(WOODS.oak.base)}"/>
    <rect x="13" y="93" width="74" height="7" rx="2" fill="${cream}"/>
    <rect x="47" y="69" width="25" height="20" rx="2" fill="${ink}"/><rect x="50" y="72" width="19" height="13" fill="${rgb(P.sky)}"/>
    <path d="M59 89 V94 M52 94 H66" stroke="${ink}" stroke-width="3"/>
    <rect x="22" y="86" width="13" height="7" fill="${rgb(P.peach)}"/>
    <path d="M7 133 H89 M26 130 L22 155 M74 130 L79 155" stroke="${rgb(P.warmGrey)}" stroke-width="2"/>
    <rect x="8" y="119" width="11" height="17" rx="2" fill="${rgb(P.clay)}"/>
    <path d="M14 121 V96 M14 108 Q1 96 7 93 Q20 92 14 108 M14 115 Q27 101 29 108 Q26 122 14 115" fill="${rgb(C.leaf)}" stroke="${rgb(C.leaf)}" stroke-width="2"/>
    <path d="M2 79 L77 3 H90 L3 103Z M53 158 L96 114 V132 L69 158Z" fill="${white}" opacity=".22"/>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" font-family="WenQuanYi Zen Hei" font-weight="bold">
    <rect width="512" height="256" fill="${cream}"/>
    ${panel('name', teal, `<rect x="3" y="3" width="378" height="58" rx="5" fill="none" stroke="${gold}" stroke-width="2"/>${text(192, 45, 42, '마을 중앙은행', cream)}`)}
    ${panel('welcome', cream, `${text(64, 27, 21, '우리 동네')}${text(64, 50, 19, '든든한 이웃', teal)}`)}
    ${panel('teller', sky, room())}${panel('office', sky, room(true))}
    ${panel('atm', cream, `<rect x="6" y="6" width="68" height="48" rx="4" fill="${ink}"/><rect x="11" y="11" width="58" height="38" rx="2" fill="${rgb(P.sky)}"/>${text(40, 28, 13, '어서오세요', teal)}${text(40, 43, 10, '입금 · 출금', teal)}<rect x="10" y="64" width="37" height="27" rx="3" fill="${rgb(P.steel)}"/>${[0, 1, 2].flatMap((y) => [0, 1, 2].map((x) => `<rect x="${15 + x * 9}" y="${68 + y * 7}" width="6" height="4" rx="1" fill="${ink}"/>`)).join('')}<rect x="53" y="64" width="18" height="6" rx="2" fill="${teal}"/><rect x="53" y="79" width="18" height="4" fill="${ink}"/><rect x="15" y="99" width="50" height="5" rx="2" fill="${ink}"/>`)}
    ${panel('hours', cream, `<rect x="3" y="3" width="74" height="106" rx="3" fill="none" stroke="${gold}" stroke-width="2"/>${text(40, 23, 17, '영업시간', teal)}${text(40, 44, 13, '평일 월~금')}${text(40, 65, 20, '09:00')}${text(40, 85, 20, '16:00')}${text(40, 103, 10, '토·일·공휴일 휴무')}`)}
    ${panel('coin', rgb(P.brass), `<circle cx="48" cy="48" r="43" fill="${rgb(P.butter)}" stroke="${rgb(P.brass)}" stroke-width="4"/><circle cx="48" cy="48" r="35" fill="none" stroke="${gold}" stroke-width="2"/>${text(48, 66, 54, '₩', teal)}`)}
    ${panel('fan', cream, `<circle cx="27" cy="32" r="24" fill="${ink}"/><circle cx="27" cy="32" r="20" fill="none" stroke="${rgb(P.steel)}" stroke-width="2"/>${[0, 72, 144, 216, 288].map((a) => `<path d="M27 32 Q11 23 20 14 Q34 17 27 32" fill="${rgb(P.warmGrey)}" transform="rotate(${a} 27 32)"/>`).join('')}<circle cx="27" cy="32" r="5" fill="${rgb(P.steel)}"/>${[14, 22, 30, 38, 46].map((y) => `<path d="M55 ${y} H62" stroke="${ink}" stroke-width="2"/>`).join('')}`)}
    ${panel('open', cream, `<rect x="3" y="3" width="74" height="26" rx="4" fill="none" stroke="${teal}" stroke-width="2"/>${text(40, 24, 20, '영업중', teal)}`)}
    ${panel('number', teal, `${text(40, 25, 25, '24-1', cream)}`)}
    ${panel('atmTitle', teal, `${text(48, 24, 22, 'ATM 365', cream)}`)}
    ${panel('vault', cream, `${text(48, 24, 19, '안심 금고', teal)}`)}
    ${panel('bin', rgb(P.sage), `<path d="M32 10 L43 26 H36 L30 19 L23 30 H14Z M48 31 L53 44 H35 V37 H43 L37 28Z M29 50 H13 L21 35 L27 38 L22 44 H33Z" fill="${cream}"/>`)}
    ${panel('bullion', cream, `${text(80, 24, 18, '차곡차곡 모으는 꿈', teal)}`)}
    ${panel('community', cream, `${text(96, 24, 19, '동네와 함께 자라요', teal)}`)}
  </svg>`, 512, 256);
}

function label(name, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, a, b] = CELL[name];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + n * b : u + n * a) / (i % 2 ? 256 : 512));
  return p;
}

function face(facing, plane) {
  const isX = facing.endsWith('x'), s = facing.startsWith('-') ? -1 : 1;
  const at = (u, y, o) => isX ? [plane + s * o, y, -s * u] : [s * u, y, plane + s * o];
  return {
    box(mat, u, y, o, w, h, d) { return box(mat, ...at(u, y, o), ...(isX ? [d, h, w] : [w, h, d])); },
    glass(u, y, o, w, h) { return decal(M.glass, ...at(u, y, o), w, h, facing); },
    label(name, u, y, o, w, h) { return label(name, ...at(u, y, o), w, h, facing); },
  };
}

function windowAt(f, u, y, w, h, scene = 'office') {
  f.box(M.dark, u, y, 0.016, w + 0.055, h + 0.055, 0.03);
  f.box(M.ivory, u, y, 0.038, w, h, 0.056);
  f.glass(u, y, 0.068, w - 0.105, h - 0.105);
  if (scene) f.label(scene, u, y - h * 0.10, 0.070, w - 0.125, h * 0.66);
  f.box(M.teal, u, y, 0.081, 0.027, h - 0.09, 0.024);
  f.box(M.teal, u, y + h * 0.24, 0.081, w - 0.09, 0.035, 0.024);
  f.box(M.stone, u, y - h / 2 - 0.027, 0.066, w + 0.15, 0.075, 0.18);
  f.box(M.ivory, u, y + h / 2 + 0.022, 0.04, w + 0.09, 0.05, 0.10);
}

function plant(x, z, h = 0.76, flowers = false) {
  box(M.stone, x, 0.19, z, 0.40, 0.06, 0.40);
  cylinder(M.clay, x, 0.31, z, 0.16, 0.26, { seg: 8, res: 3 });
  cylinder(M.ivory, x, 0.445, z, 0.175, 0.045, { seg: 8, res: 3 });
  cylinder(M.soil, x, 0.471, z, 0.143, 0.008, { seg: 8, res: 3 });
  cylinder(M.wood, x, (0.47 + h - 0.17) / 2, z, 0.025, h - 0.64, { seg: 6, res: 3 });
  for (const [dx, dz, dy, w, height] of [[0.025, -0.01, 0.13, 0.27, 0.26], [-0.08, 0.025, 0.18, 0.25, 0.24], [0.07, 0.08, 0.20, 0.22, 0.22]]) {
    roundedBox(M.leaf, x + dx, h - dy, z + dz, w, height, w, 0.09, { seg: 1, res: 3 });
  }
  if (flowers) for (const dx of [-0.06, 0.065]) {
    cylinder(M.flower, x + dx, h - 0.04, z + 0.01, 0.064, 0.045, { seg: 6, res: 3 });
    cylinder(M.gold, x + dx, h - 0.012, z + 0.01, 0.022, 0.015, { seg: 6, res: 3 });
  }
}

function vault() {
  // Polygonal safe face is the defining feature of the original low right wing.
  cylinder(M.stone, 1.44, 1.38, 0.49, 0.66, 0.14, { axis: 'z', seg: 12, res: 3 });
  cylinder(M.dark, 1.44, 1.38, 0.568, 0.55, 0.025, { axis: 'z', seg: 12, res: 3 });
  cylinder(M.vault, 1.44, 1.38, 0.59, 0.49, 0.035, { axis: 'z', seg: 12, res: 3 });
  for (const a of [0, 120, 240]) {
    const p = box(M.steel, 1.44, 1.55, 0.632, 0.055, 0.36, 0.045);
    transform(p, { rotZ: a, about: [1.44, 1.38, 0.632] });
  }
  for (let i = 0; i < 12; i++) {
    const a = (i + 0.5) * Math.PI / 6;
    const x = 1.44 + Math.cos(a) * 0.33, y = 1.38 + Math.sin(a) * 0.33;
    const p = box(M.steel, x, y, 0.654, 0.184, 0.035, 0.045);
    transform(p, { rotZ: a * 180 / Math.PI + 90, about: [x, y, 0.654] });
  }
  cylinder(M.brass, 1.44, 1.38, 0.665, 0.15, 0.075, { axis: 'z', seg: 10, res: 3 });
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    box(M.brass, 1.44 + Math.cos(a) * 0.594, 1.38 + Math.sin(a) * 0.594, 0.567, 0.042, 0.042, 0.022);
  }
  for (const y of [0.94, 1.80]) roundedBox(M.steel, 2.035, y, 0.55, 0.10, 0.23, 0.16, 0.025, { seg: 1, res: 3 });
  box(M.ivory, 1.44, 2.115, 0.465, 0.82, 0.20, 0.05);
  label('vault', 1.44, 2.115, 0.493, 0.77, 0.18);
}

function entrance(row) {
  const x = row.entrance.x, front = row.entrance.z;
  // A narrow glazed vestibule joins the original recessed hall to the catalog doorway.
  box(M.stone, x, 0.205, 1.57, 1.10, 0.09, 1.76);
  box(M.stone, x, 0.275, 1.05, 1.02, 0.14, 0.42);
  box(M.stone, x, 0.41, 0.78, 1.02, 0.12, 0.25);
  roundedBox(M.stone, x, 0.20, front - 0.10, 1.12, 0.08, 0.20, 0.022, { seg: 1, res: 3 });
  for (const s of [-1, 1]) {
    box(M.teal, x + s * 0.49, 1.245, 1.56, 0.07, 1.99, 1.76);
    const f = face(s > 0 ? '+x' : '-x', x + s * 0.528);
    f.glass(-s * 1.57, 1.36, 0.002, 1.54, 1.65);
    f.box(M.teal, -s * 1.57, 1.36, 0.010, 0.035, 1.67, 0.025);
    f.box(M.teal, -s * 1.57, 0.72, 0.010, 1.56, 0.045, 0.025);
  }
  box(M.ivory, x, 1.23, front - 0.065, 1.06, 2.00, 0.11);
  box(M.teal, x, 1.225, front - 0.022, 0.94, 1.93, 0.025);
  decal(M.glass, x, 1.39, front - 0.007, 0.79, 1.58, '+z');
  box(M.teal, x, 1.39, front - 0.004, 0.032, 1.62, 0.008);
  box(M.teal, x, 0.58, front - 0.004, 0.83, 0.07, 0.008);
  box(M.steel, x, 0.365, front - 0.004, 0.83, 0.18, 0.008);
  box(M.brass, x, 1.05, front - 0.005, 0.57, 0.035, 0.010);
  label('open', x + 0.20, 1.83, front - 0.001, 0.30, 0.12);
  label('hours', x - 0.20, 1.46, front - 0.001, 0.29, 0.40);
  box(M.ivory, x, 2.28, 1.56, 1.10, 0.08, 1.78);
  box(M.teal, x, 2.328, 1.43, 0.90, 0.016, 1.42);
  // A shallow striped awning leaves the hall windows visible above the entrance.
  for (let i = 0; i < 8; i++) {
    const u = x - 0.48125 + i * 0.1375;
    const p = box(i % 2 ? M.ivory : M.teal, u, 2.336, 2.235, 0.1375, 0.025, 0.40);
    transform(p, { rotX: 8, about: [u, 2.336, 2.235] });
    box(i % 2 ? M.ivory : M.teal, u, 2.265, front - 0.025, 0.1375, 0.08, 0.05);
  }
  for (const s of [-1, 1]) {
    box(M.dark, x + s * 0.42, 2.18, 2.23, 0.04, 0.09, 0.18);
    box(M.light, x + s * 0.42, 2.115, 2.28, 0.10, 0.07, 0.14);
  }
}

export default async function make(row) {
  // The original three shallow paving tiers establish the exact centered footprint.
  box(M.stone, 0, 0.05, 0, row.w, 0.10, row.d, { uv: 1.25, res: 1 });
  box(M.grass, 0, 0.13, 0, 4.96, 0.06, 4.66);
  box(M.stone, 0, 0.19, 0, 4.60, 0.06, 4.30, { uv: 1.25 });
  // Entry pavement reaches the footprint edge rather than ending in the grass strip.
  box(M.stone, 0, 0.16, 2.28, 1.20, 0.12, 0.34);
  box(M.stone, -0.67, 0.37, -0.57, 3.06, 0.30, 2.62);
  box(M.wall, -0.67, 1.74, -0.57, 2.90, 2.44, 2.46, { uv: 1.2, res: 0.65 });
  // Lightly rusticated stone courses and corner blocks soften the institutional facade.
  for (const y of [0.70, 1.02, 1.34, 1.66, 1.98, 2.30, 2.62]) {
    box(M.stone, -2.126, y, -0.57, 0.012, 0.014, 2.45);
    box(M.stone, -0.67, y, -1.806, 2.90, 0.014, 0.012);
  }
  for (const x of [-2.055, 0.715]) for (const y of [0.70, 1.10, 1.50, 1.90, 2.30, 2.70]) {
    box(M.ivory, x, y, -1.775, 0.15, 0.34, 0.10);
  }
  box(M.roof, -0.67, 3.04, -0.57, 3.02, 0.16, 2.58);
  roundedBox(M.ivory, -0.67, 3.19, -0.57, 3.14, 0.14, 2.70, 0.035, { seg: 1, res: 4 });
  roundedBox(M.roof, -0.67, 3.42, -0.57, 2.70, 0.32, 2.26, 0.04, { seg: 1, res: 4, uv: 1.2 });
  roundedBox(M.roof, -0.67, 3.73, -0.57, 2.02, 0.30, 1.70, 0.04, { seg: 1, res: 4, uv: 1.2 });
  for (const [y, w, d] of [[3.29, 2.73, 2.29], [3.61, 2.05, 1.73]]) box(M.teal, -0.67, y, -0.57, w, 0.035, d);
  box(M.stone, -0.67, 3.99, -0.57, 1.24, 0.22, 0.96);
  box(M.brass, -0.67, 4.20, -0.57, 0.72, 0.20, 0.44);
  const coinY = row.h - 0.62;
  cylinder(M.brass, -0.67, coinY, -0.57, 0.62, 0.20, { axis: 'z', seg: 16, bevel: 0.018, res: 3 });
  for (const s of [-1, 1]) {
    cylinder(M.gold, -0.67, coinY, -0.57 + s * 0.105, 0.505, 0.018, { axis: 'z', seg: 16, res: 3 });
    label('coin', -0.67, coinY, -0.57 + s * 0.116, 0.85, 0.85, s > 0 ? '+z' : '-z');
  }
  // Four original pilasters, with real plinths, capitals and brass collars.
  for (const x of [-1.84, -1.12, -0.22, 0.50]) {
    box(M.ivory, x, 1.67, 0.73, 0.20, 2.30, 0.18);
    box(M.stone, x, 0.58, 0.76, 0.29, 0.14, 0.26);
    box(M.brass, x, 2.84, 0.75, 0.29, 0.10, 0.23);
    box(M.ivory, x, 2.935, 0.75, 0.33, 0.09, 0.25);
  }
  const front = face('+z', 0.66), back = face('-z', -1.80), left = face('-x', -2.12);
  for (const x of [-1.48, -0.67, 0.14]) windowAt(front, x, 1.72, 0.53, 1.94, 'teller');
  for (const x of [-1.47, 0.12]) windowAt(back, -x, 1.74, 0.86, 1.40);
  for (const z of [-1.20, 0.02]) windowAt(left, z, 1.75, 0.77, 1.35);
  roundedBox(M.roof, -0.67, 3.065, 0.82, 2.88, 0.37, 0.14, 0.035, { seg: 1, res: 4 });
  label('name', -0.67, 3.065, 0.893, 2.76, 0.33);
  label('number', 0.64, 2.53, 0.774, 0.29, 0.13);
  entrance(row);
  // Original flat-roofed safe annex, kept visibly lower than the banking hall.
  box(M.stone, 1.48, 0.37, -0.57, 1.24, 0.30, 2.06);
  box(M.vault, 1.42, 1.38, -0.57, 1.28, 1.72, 1.98, { res: 0.70, uv: 1.2 });
  roundedBox(M.ivory, 1.45, 2.32, -0.57, 1.34, 0.16, 2.10, 0.025, { seg: 1, res: 4 });
  box(M.roof, 1.45, 2.425, -0.57, 1.30, 0.05, 2.06);
  vault();
  // Small roof vent and compact water tank, both fully seated on the low wing roof.
  box(M.stone, 1.43, 2.50, -1.12, 0.68, 0.10, 0.68);
  cylinder(M.steel, 1.43, 2.76, -1.12, 0.25, 0.42, { seg: 10, res: 3 });
  for (const y of [2.59, 2.90]) cylinder(M.ivory, 1.43, y, -1.12, 0.26, 0.035, { seg: 10, res: 3 });
  cylinder(M.steel, 1.43, 2.985, -1.12, 0.19, 0.035, { seg: 10, res: 3 });
  box(M.steel, 1.77, 2.59, -0.27, 0.29, 0.28, 0.31);
  box(M.dark, 1.77, 2.745, -0.27, 0.40, 0.04, 0.39);
  for (const y of [2.51, 2.57, 2.63]) box(M.dark, 1.77, y, -0.108, 0.22, 0.025, 0.014);
  // The ATM remains on the original left-hand forecourt.
  box(M.stone, -1.77, 0.26, 1.75, 0.69, 0.08, 0.64);
  roundedBox(M.roof, -1.77, 0.84, 1.75, 0.55, 1.08, 0.46, 0.035, { seg: 1, res: 3 });
  roundedBox(M.gold, -1.77, 1.43, 1.75, 0.65, 0.16, 0.56, 0.025, { seg: 1, res: 3 });
  label('atm', -1.77, 0.96, 1.984, 0.43, 0.60);
  label('atmTitle', -1.77, 1.43, 2.033, 0.59, 0.125);
  box(M.dark, -1.77, 1.10, 1.99, 0.40, 0.29, 0.03);
  label('atmScreen', -1.77, 1.10, 2.007, 0.375, 0.265);
  const keypad = box(M.steel, -1.82, 0.78, 2.025, 0.25, 0.025, 0.12);
  transform(keypad, { rotX: 18, about: [-1.82, 0.78, 2.025] });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const p = box(M.dark, -1.875 + c * 0.055, 0.800, 1.995 + r * 0.028, 0.032, 0.012, 0.018);
    transform(p, { rotX: 18, about: [-1.82, 0.78, 2.025] });
  }
  box(M.teal, -1.60, 0.91, 1.999, 0.075, 0.025, 0.03);
  box(M.dark, -1.77, 0.49, 1.987, 0.32, 0.075, 0.015);
  box(M.ivory, -1.77, 0.449, 2.008, 0.36, 0.025, 0.065);
  // Original six-bar bullion stack, now presented as a labelled savings sculpture.
  roundedBox(M.stone, 1.45, 0.34, 1.38, 0.88, 0.24, 0.72, 0.025, { seg: 1, res: 3 });
  for (let level = 0; level < 3; level++) for (let i = 0; i < 3 - level; i++) {
    box(M.brass, 1.45 + (i - (2 - level) / 2) * 0.25, 0.535 + level * 0.15, 1.38, 0.215, 0.15, 0.44 - level * 0.05);
    box(M.gold, 1.45 + (i - (2 - level) / 2) * 0.25, 0.612 + level * 0.15, 1.38, 0.17, 0.008, 0.32 - level * 0.05);
  }
  label('bullion', 1.45, 0.345, 1.744, 0.80, 0.16);
  plant(-0.88, 1.89, 0.81, true);
  plant(2.20, 1.91, 0.90);
  // Rainwater goods and collars attach directly to the wall corners.
  for (const [x, z, top, dx, dz] of [[-2.19, -1.73, 3.18, 0.065, 0], [0.68, -1.90, 3.18, 0, 0.09], [2.15, -1.48, 2.40, -0.075, 0]]) {
    cylinder(M.teal, x, (top + 0.24) / 2, z, 0.035, top - 0.24, { seg: 8, res: 4 });
    for (const y of [0.52, 1.53, top - 0.18]) {
      box(M.steel, x, y, z, 0.09, 0.035, 0.09);
      box(M.steel, x + dx / 2, y, z + dz / 2, Math.abs(dx) + 0.045, 0.025, Math.abs(dz) + 0.045);
    }
    box(M.teal, x, 0.26, z - 0.055, 0.07, 0.07, 0.17);
  }
  // Wall-mounted AC has a drawn grille, proper brackets and a visible service line.
  for (const z of [-1.05, -0.47]) box(M.steel, 2.18, 0.77, z, 0.34, 0.055, 0.06);
  roundedBox(M.ivory, 2.20, 1.07, -0.76, 0.30, 0.55, 0.78, 0.028, { seg: 1, res: 3 });
  label('fan', 2.353, 1.07, -0.76, 0.70, 0.47, '+x');
  box(M.teal, 2.10, 0.82, -1.18, 0.055, 0.95, 0.055);
  // Quiet rear bench: oak slats, a supported back and four feet on the paving.
  box(M.stone, -0.66, 0.19, -2.13, 1.54, 0.06, 0.52);
  for (const z of [-2.02, -2.14, -2.26]) box(M.wood, -0.66, 0.62, z, 1.35, 0.055, 0.095, { uv: 0.70 });
  for (const x of [-1.16, -0.16]) {
    for (const z of [-2.03, -2.25]) box(M.dark, x, 0.405, z, 0.055, 0.37, 0.055);
    box(M.dark, x, 0.72, -2.00, 0.055, 0.74, 0.055);
  }
  for (const y of [0.82, 1.00]) box(M.wood, -0.66, y, -2.00, 1.35, 0.13, 0.055, { uv: 0.70 });
  box(M.stone, 1.30, 0.25, -1.99, 0.45, 0.06, 0.43);
  box(M.grass, 1.30, 0.58, -1.99, 0.38, 0.60, 0.35);
  box(M.dark, 1.30, 0.91, -1.99, 0.41, 0.06, 0.38);
  label('bin', 1.30, 0.62, -2.168, 0.26, 0.29, '-z');
  label('community', -0.67, 2.75, -1.809, 1.58, 0.22, '-z');

  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Bank exceeds town budget: ${points} points`);
  return {
    materials: [
      { name: 'Warm cream rendered walls', texture: 0 }, { name: 'Fine sandstone and paving', texture: 1 },
      { name: 'Muted green painted roof and ATM', texture: 2 }, { name: 'Opaque reflected glass', texture: 3 },
      { name: 'Korean signs, bank rooms and fittings', texture: 4 }, { name: 'Oak bench slats', texture: 5 },
      { name: 'Ivory frames and capitals', color: linear(P.ivory) }, { name: 'Teal doors and rainwater goods', color: linear(C.door) },
      { name: 'Charcoal fittings', color: linear(P.charcoal) }, { name: 'Matte steel', color: linear(P.steel) },
      { name: 'Warm brass', color: linear(P.brass) }, { name: 'Butter gold highlights', color: linear(P.butter) },
      { name: 'Slate blue safe wing', color: linear(C.vault) }, { name: 'Soft green foliage', color: linear(C.leaf) },
      { name: 'Sage grass and recycling bin', color: linear(P.sage) }, { name: 'Terracotta pots', color: linear(P.clay) },
      { name: 'Blush flowers', color: linear(P.blush) }, { name: 'Potting earth', color: linear(C.soil) },
      { name: 'Warm porch lights', color: linear(P.butter) },
    ],
    textures: [
      await plasterTexture(P.cream, { seed: 91021, size: 256 }),
      await concreteTexture(mix(P.sand, P.ivory, 0.42), { joint: 0.5, seed: 121021, size: 128 }),
      await paintTexture(C.green, { seed: 31021, chips: 0.998, under: P.teal, size: 128 }),
      await glassTexture({ tint: mix(P.sky, P.teal, 0.22), curtain: P.ivory, seed: 111021, size: 128 }),
      await atlas(),
      await woodTexture('oak', { seed: 3021, marks: false, size: 128 }),
    ],
    bake: { rays: 48, far: 1.2, strength: 0.36 },
  };
}

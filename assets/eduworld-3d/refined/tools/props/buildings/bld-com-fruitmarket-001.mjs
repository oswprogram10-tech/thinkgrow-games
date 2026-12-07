// Original silhouette: left-hand two-tier cream shop, green flat roof and belts,
// giant rooftop apple and carrot, three stepped fruit stands and a watermelon.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, concreteTexture, woodTexture,
  glassTexture, drawing } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, k) => a.map((v) => v * k);
const rgb = (a) => `rgb(${a.map(Math.round).join(',')})`;
const linear = (a) => [...a.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const C = {
  green: shade(mix(P.teal, P.sage, 0.36), 0.71),
  leaf: shade(mix(P.sage, P.teal, 0.22), 0.78),
  apple: shade(mix(P.blush, P.clay, 0.28), 0.86),
  orange: mix(P.clay, P.peach, 0.55),
  earth: shade(WOODS.walnut.base, 0.55),
};
const M = { wall: 0, paving: 1, wood: 2, glass: 3, print: 4, scene: 5,
  green: 6, ivory: 7, mint: 8, apple: 9, orange: 10, butter: 11,
  leaf: 12, steel: 13, dark: 14, clay: 15, soil: 16, sand: 17, brass: 18 };
const SIGN = {
  name: [0, 0, 512, 80], kind: [0, 84, 256, 44],
  open: [256, 84, 96, 44], number: [352, 84, 96, 44],
  apple: [0, 132, 128, 40], citrus: [128, 132, 128, 40], pear: [256, 132, 128, 40],
  menu: [0, 176, 112, 80], recycle: [116, 176, 60, 60],
  side: [180, 176, 268, 52], hours: [388, 132, 124, 40],
};

async function signTexture() {
  const cream = rgb(P.ivory), green = rgb(C.green), ink = rgb(P.charcoal);
  const gold = rgb(P.brass), red = rgb(C.apple);
  const text = (x, y, size, str, color = green) => `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="middle">${str}</text>`;
  const panel = (name, bg, body) => {
    const [x, y, w, h] = SIGN[name];
    return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${bg}"/>${body}</svg>`;
  };
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" font-family="WenQuanYi Zen Hei" font-weight="bold">
    <rect width="512" height="256" fill="${cream}"/>
    ${panel('name', green, `<rect x="5" y="5" width="502" height="70" rx="9" fill="none" stroke="${gold}" stroke-width="3"/>${text(256, 57, 53, '파머스마켓', cream)}`)}
    ${panel('kind', cream, `${text(128, 33, 29, '과일 청과상점')}`)}
    ${panel('open', cream, `<rect x="3" y="3" width="90" height="38" rx="5" fill="none" stroke="${green}" stroke-width="2"/>${text(48, 32, 28, '영업중')}`)}
    ${panel('number', green, `${text(48, 33, 29, '12-3', cream)}`)}
    ${['apple', 'citrus', 'pear'].map((n, i) => panel(n, cream, `${text(64, 17, 15, ['사과', '감귤', '배'][i], ink)}${text(64, 35, 18, ['3,000원', '2,000원', '4,000원'][i], red)}`)).join('')}
    ${panel('menu', green, `<rect x="3" y="3" width="106" height="74" rx="4" fill="none" stroke="${gold}" stroke-width="2"/>${text(56, 24, 21, '오늘의 과일', cream)}${text(56, 48, 18, '제철 한 바구니', cream)}${text(56, 69, 14, '싱싱함을 담아요', cream)}`)}
    ${panel('recycle', rgb(P.sage), `<path d="M28 6 L42 25 H33 L28 18 L18 32 H8Z M45 28 L55 46 H32 V37 H42 L36 28Z M28 51 H7 L18 33 L25 38 L19 44 H31Z" fill="${cream}"/>`)}
    ${panel('side', green, `${text(134, 36, 30, '제철 과일 · 채소', cream)}`)}
    ${panel('hours', cream, `${text(62, 16, 14, '매일 신선하게')}${text(62, 34, 17, '09:00–20:00', ink)}`)}
  </svg>`, 512, 256);
}

async function sceneTexture() {
  const cream = rgb(P.ivory), green = rgb(C.green), ink = rgb(P.charcoal);
  const oak = rgb(WOODS.oak.base), walnut = rgb(WOODS.walnut.base);
  const sky = rgb(mix(P.sky, P.teal, 0.12));
  const reflection = `<path d="M2 55 L54 2 H66 L2 72Z M65 126 L126 65 V82 L83 126Z" fill="${cream}" opacity=".21"/>`;
  const fruit = (x, y, color, pear = false) => `<${pear ? 'ellipse' : 'circle'} cx="${x}" cy="${y}" ${pear ? 'rx="7" ry="9"' : 'r="7"'} fill="${rgb(color)}"/><path d="M${x} ${y - 5} l1 -6" stroke="${walnut}" stroke-width="2"/><path d="M${x + 1} ${y - 8} q8 -7 8 0Z" fill="${green}"/>`;
  const display = `<rect x="4" y="4" width="120" height="120" fill="${rgb(P.cream)}"/>
    <path d="M15 8 V121 M113 8 V121" stroke="${rgb(P.sand)}" stroke-width="9"/>
    ${[35, 75].map((y, row) => `<rect x="14" y="${y}" width="100" height="25" rx="2" fill="${oak}"/><path d="M16 ${y + 6} H111 M16 ${y + 17} H111" stroke="${walnut}" stroke-width="2"/>${[29, 52, 75, 98].map((x) => fruit(x, y - 4, row ? P.butter : C.apple, !!row)).join('')}`).join('')}
    <rect x="11" y="106" width="106" height="15" fill="${green}"/><path d="M64 3 V19" stroke="${ink}" stroke-width="2"/><path d="M51 23 Q64 10 77 23Z" fill="${rgb(P.brass)}"/>${reflection}`;
  const counter = `<rect x="4" y="4" width="120" height="120" fill="${rgb(P.cream)}"/>
    <path d="M12 15 H116 V21 H12Z M12 53 H116 V59 H12Z" fill="${walnut}"/>
    ${[22, 45, 68, 91].map((x, i) => `<rect x="${x}" y="25" width="15" height="26" rx="2" fill="${rgb(i % 2 ? P.peach : P.sage)}"/><rect x="${x + 2}" y="31" width="11" height="10" fill="${cream}"/>`).join('')}
    <rect x="12" y="87" width="104" height="34" fill="${oak}"/><rect x="9" y="82" width="110" height="8" rx="2" fill="${cream}"/>
    <path d="M22 94 H57 V115 H22Z M70 94 H106 V115 H70Z" fill="none" stroke="${walnut}" stroke-width="2"/>
    <path d="M39 67 H68 L61 82 H46Z" fill="${rgb(P.steel)}"/><rect x="51" y="61" width="7" height="8" fill="${ink}"/>
    <rect x="85" y="65" width="16" height="17" fill="${rgb(P.clay)}"/><path d="M93 68 V46 M93 60 Q78 46 85 45 Q97 48 93 60 M93 60 Q108 45 110 53 Q108 64 93 60" fill="${rgb(C.leaf)}"/>${reflection}`;
  const room = `<rect x="4" y="4" width="120" height="120" fill="${rgb(P.cream)}"/>
    <path d="M15 2 V126 M113 2 V126" stroke="${rgb(P.sand)}" stroke-width="20"/><path d="M64 0 V30" stroke="${ink}" stroke-width="2"/><path d="M48 34 Q64 17 80 34Z" fill="${rgb(P.butter)}"/>
    <rect x="28" y="57" width="31" height="29" fill="${green}"/><path d="M33 79 Q43 58 54 77" fill="none" stroke="${rgb(P.sage)}" stroke-width="3"/>
    <rect x="72" y="95" width="30" height="6" fill="${oak}"/><path d="M78 101 V124 M97 101 V124" stroke="${walnut}" stroke-width="4"/>${reflection}`;
  const fan = `<rect width="128" height="128" fill="${cream}"/><circle cx="47" cy="64" r="39" fill="${ink}"/><circle cx="47" cy="64" r="34" fill="none" stroke="${rgb(P.steel)}" stroke-width="2"/>
    ${[0, 72, 144, 216, 288].map((a) => `<path d="M47 64 Q17 57 31 33 Q58 34 47 64" fill="${rgb(P.warmGrey)}" transform="rotate(${a} 47 64)"/>`).join('')}
    <circle cx="47" cy="64" r="7" fill="${rgb(P.steel)}"/>${[36, 47, 58, 69, 80, 91].map((y) => `<path d="M94 ${y} H119" stroke="${rgb(P.warmGrey)}" stroke-width="4"/>`).join('')}`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${sky}"/>
    <svg width="128" height="128">${display}</svg><svg x="128" width="128" height="128">${counter}</svg>
    <svg y="128" width="128" height="128">${room}</svg><svg x="128" y="128" width="128" height="128">${fan}</svg>
  </svg>`, 256, 256);
}

function label(name, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, a, b] = SIGN[name];
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * b) / 256 : (u + n * a) / 512);
  return p;
}
function scene(i, x, y, z, w, h, facing = '+z') {
  const p = decal(M.scene, x, y, z, w, h, facing);
  p.uvs = p.uvs.map((n, k) => (n + (k % 2 ? Math.floor(i / 2) : i % 2)) / 2);
  return p;
}
function face(facing, plane) {
  const isX = facing.endsWith('x'), s = facing.startsWith('-') ? -1 : 1;
  const at = (u, y, o) => isX ? [plane + s * o, y, -s * u] : [s * u, y, plane + s * o];
  return {
    box(m, u, y, o, w, h, d) { return box(m, ...at(u, y, o), ...(isX ? [d, h, w] : [w, h, d])); },
    glass(u, y, o, w, h) { return decal(M.glass, ...at(u, y, o), w, h, facing); },
    scene(i, u, y, o, w, h) { return scene(i, ...at(u, y, o), w, h, facing); },
  };
}
function windowAt(f, u, y, w, h, inside = null, split = true) {
  f.box(M.wood, u, y, 0.024, w + 0.08, h + 0.07, 0.045);
  f.box(M.ivory, u, y, 0.045, w, h, 0.045);
  f.glass(u, y, 0.069, w - 0.08, h - 0.08);
  if (inside !== null) f.scene(inside, u, y, 0.070, w - 0.10, h - 0.10);
  if (split) f.box(M.green, u, y, 0.079, 0.024, h - 0.06, 0.020);
  f.box(M.paving, u, y - h / 2 - 0.032, 0.045, w + 0.14, 0.07, 0.16);
  f.box(M.ivory, u, y + h / 2 + 0.022, 0.030, w + 0.08, 0.04, 0.09);
}

function bounds(p) {
  p.box = {
    min: [0, 1, 2].map((k) => Math.min(...p.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map((k) => Math.max(...p.positions.filter((_, i) => i % 3 === k))),
  };
  return p;
}

// A small smooth profile of revolution; few rings keep all the loose fruit cheap.
function lathe(m, x, bottom, z, profile, seg = 12, { lobes = 0, depth = 1 } = {}) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length; j++) {
    const [y, r] = profile[j], lo = profile[Math.max(0, j - 1)], hi = profile[Math.min(profile.length - 1, j + 1)];
    const slope = (hi[1] - lo[1]) / Math.max(0.001, hi[0] - lo[0]);
    for (let i = 0; i <= seg; i++) {
      const a = i * Math.PI * 2 / seg, c = Math.cos(a), s = Math.sin(a), rr = r * (1 + lobes * Math.cos(5 * a));
      positions.push(x + c * rr, bottom + y, z + s * rr * depth);
      const len = Math.hypot(c, slope, s / depth);
      normals.push(c / len, -slope / len, s / depth / len); uvs.push(i / seg, j / (profile.length - 1));
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i;
    indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
  }
  for (const [j, up] of [[0, false], [profile.length - 1, true]]) {
    const [y, r] = profile[j], at = positions.length / 3;
    positions.push(x, bottom + y, z); normals.push(0, up ? 1 : -1, 0); uvs.push(0.5, 0.5);
    for (let i = 0; i <= seg; i++) {
      const a = i * Math.PI * 2 / seg, rr = r * (1 + lobes * Math.cos(a * 5));
      positions.push(x + Math.cos(a) * rr, bottom + y, z + Math.sin(a) * rr * depth);
      normals.push(0, up ? 1 : -1, 0); uvs.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
    }
    for (let i = 0; i < seg; i++) indices.push(...(up ? [at, at + i + 2, at + i + 1] : [at, at + i + 1, at + i + 2]));
  }
  const part = bounds({ material: m, positions, normals, uvs, indices });
  allParts().push(part); return part;
}

function leaf(m, base, tip, width) {
  const dx = tip[0] - base[0], dy = tip[1] - base[1], dz = tip[2] - base[2];
  const l = Math.hypot(dx, dz) || 1, side = [-dz / l * width / 2, 0, dx / l * width / 2];
  const mid = base.map((v, k) => v + [dx, dy, dz][k] * 0.52);
  const positions = [...base, ...mid.map((v, k) => v + side[k]), ...tip, ...mid.map((v, k) => v - side[k]), mid[0], mid[1] + width * 0.15, mid[2]];
  positions.push(...positions);
  const normals = [1, -1].flatMap((s) => Array.from({ length: 5 }, () => [0, s, 0]).flat());
  const indices = [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4, 5, 9, 6, 6, 9, 7, 7, 9, 8, 8, 9, 5];
  const uv = [0.5, 1, 0, 0.5, 0.5, 0, 1, 0.5, 0.5, 0.5];
  allParts().push(bounds({ material: m, positions, normals, uvs: [...uv, ...uv], indices }));
}

function roofFruit(H) {
  roundedBox(M.wood, -0.87, 3.07, -0.325, 2.24, 0.38, 1.24, 0.035, { seg: 1, res: 10, uv: 1.2 });
  box(M.sand, -0.87, 3.255, -0.325, 2.20, 0.025, 1.20);
  label('name', -0.87, 3.075, 0.302, 2.12, 0.30);
  label('name', -0.87, 3.075, -0.952, 2.12, 0.30, '-z');
  lathe(M.apple, -1.25, 3.26, -0.325, [[0, 0.24], [0.12, 0.52], [0.40, 0.72], [0.83, 0.77], [1.27, 0.76], [1.58, 0.62], [1.76, 0.38], [1.82, 0.18]], 16, { lobes: 0.025 });
  cylinder(M.wood, -1.25, 5.40, -0.325, 0.062, 0.72, { seg: 8, res: 10 });
  leaf(M.leaf, [-1.22, 5.40, -0.325], [-0.65, 5.53, -0.32], 0.28);
  const carrot = -0.21, cz = -0.225;
  lathe(M.butter, carrot, 3.26, cz, [[0, 0.10], [0.32, 0.23], [0.52, 0.29]], 12);
  lathe(M.orange, carrot, 3.78, cz, [[0, 0.29], [0.60, 0.44], [0.96, 0.43]], 12);
  lathe(M.butter, carrot, 4.74, cz, [[0, 0.43], [0.20, 0.32]], 12);
  for (const [bottom, r, height] of [[4.90, 0.30, 0.40], [5.20, 0.24, 0.36], [5.48, 0.18, H - 5.48]]) {
    lathe(M.leaf, carrot, bottom, cz, [[0, r], [height * 0.82, r * 0.23], [height, 0.008]], 8);
  }
  for (const [yy, rr] of [[3.94, 0.34], [4.20, 0.39], [4.47, 0.43]]) {
    box(M.clay, carrot - 0.08, yy, cz + rr, 0.17, 0.022, 0.018);
  }
}

function entrance(row) {
  const x = row.entrance.x, front = row.entrance.z, back = 1.12, mid = (front + back) / 2, len = front - back;
  box(M.paving, x, 0.225, front - 0.14, 1.12, 0.19, 0.28);
  box(M.paving, x, 0.315, mid, 1.07, 0.07, len);
  box(M.green, x, 0.358, front - 0.16, 0.90, 0.018, 0.30);
  for (const s of [-1, 1]) {
    const f = face(s > 0 ? '+x' : '-x', x + s * 0.50), u = -s * mid;
    f.box(M.green, u, 1.30, 0, len, 1.96, 0.06);
    f.glass(u, 1.40, 0.031, len - 0.10, 1.62);
    f.box(M.ivory, u, 1.40, 0.04, 0.035, 1.66, 0.025);
    f.box(M.ivory, u, 0.56, 0.04, len - 0.06, 0.055, 0.025);
  }
  box(M.ivory, x, 1.335, front - 0.060, 1.06, 1.97, 0.06);
  box(M.green, x, 1.335, front - 0.023, 0.95, 1.86, 0.026);
  decal(M.glass, x, 1.40, front - 0.007, 0.82, 1.58, '+z');
  scene(1, x, 1.30, front - 0.0065, 0.78, 1.23);
  box(M.green, x, 0.61, front - 0.005, 0.84, 0.045, 0.008);
  box(M.steel, x, 0.48, front - 0.005, 0.83, 0.12, 0.008);
  box(M.brass, x, 1.10, front - 0.004, 0.59, 0.034, 0.008);
  for (const y of [0.82, 1.79]) box(M.brass, x - 0.447, y, front - 0.004, 0.024, 0.085, 0.008);
  label('open', x, 1.91, front - 0.0003, 0.40, 0.183);
  label('hours', x, 1.53, front - 0.0003, 0.43, 0.139);
  roundedBox(M.green, x, 2.36, mid, 1.15, 0.10, len, 0.02, { seg: 1, res: 10 });
  for (let i = 0; i < 7; i++) {
    const sx = x - 0.48 + i * 0.16;
    if (i % 2 === 0) box(M.ivory, sx, 2.415, mid, 0.16, 0.01, len - 0.03);
  }
  box(M.wood, x, 2.40, front - 0.025, 1.12, 0.23, 0.05);
  label('kind', x, 2.40, front - 0.0001, 1.05, 0.181);
  label('number', x + 0.415, 2.14, front - 0.0003, 0.20, 0.092);
  for (const s of [-1, 1]) {
    box(M.dark, x + s * 0.45, 2.20, front - 0.07, 0.045, 0.12, 0.08);
    box(M.butter, x + s * 0.45, 2.15, front - 0.055, 0.085, 0.065, 0.09);
  }
}

function fruitStand() {
  for (let i = 0; i < 3; i++) {
    const z = -0.19 - i * 0.60, top = 0.88 + i * 0.40, color = [M.apple, M.orange, M.butter][i];
    box(M.wood, 1.58, (top + 0.28) / 2, z, 1.40, top - 0.28, 0.52, { uv: 0.8 });
    box(M.soil, 1.58, top + 0.005, z, 1.30, 0.018, 0.43);
    for (const yy of [top - 0.25, top - 0.11]) box(M.sand, 1.58, yy, z + 0.267, 1.30, 0.07, 0.018);
    for (const s of [-1, 1]) box(M.wood, 1.58 + s * 0.68, top + 0.05, z, 0.05, 0.13, 0.52);
    box(M.wood, 1.58, top + 0.015, z + 0.24, 1.38, 0.07, 0.035);
    label(['apple', 'citrus', 'pear'][i], 1.58, top - 0.13, z + 0.280, 0.44, 0.138);
    for (let row = 0; row < 2; row++) for (let col = 0; col < 5; col++) {
      const x = 1.10 + col * 0.24 + (row % 2 ? 0.015 : 0), fz = z - 0.10 + row * 0.20;
      lathe(color, x, top + 0.014, fz, i === 2 ? [[0, 0.047], [0.07, 0.086], [0.14, 0.061], [0.19, 0.025]] : [[0, 0.055], [0.05, 0.096], [0.12, 0.087], [0.16, 0.038]], 8);
      if (row === 1 && col % 2 === 0) box(M.wood, x, top + (i === 2 ? 0.217 : 0.187), fz, 0.014, 0.035, 0.014);
    }
  }
  // Real legs and slatted sides keep the stepped stand readable from the back.
  for (const x of [0.94, 2.22]) for (const z of [-1.56, -0.01]) box(M.green, x, 0.56, z, 0.06, 0.56, 0.06);
  for (const y of [0.52, 0.77, 1.02, 1.51]) box(M.sand, 1.58, y, -1.66, 1.30, 0.055, 0.02);
  for (const x of [0.925, 2.235]) box(M.wood, x, 0.98, -1.67, 0.05, 1.40, 0.045);
  label('side', 1.58, 1.28, -1.696, 1.20, 0.233, '-z');
  for (let i = 0; i < 3; i++) for (const y of [0.48 + i * 0.40, 0.69 + i * 0.40]) {
    box(M.sand, 2.289, y, -0.19 - i * 0.60, 0.018, 0.055, 0.43);
  }
  // An open return crate sits on the rear pavement, clear of the stepped display.
  box(M.wood, 1.58, 0.30, -2.03, 0.90, 0.04, 0.40);
  for (const z of [-2.215, -1.845]) box(M.wood, 1.58, 0.46, z, 0.90, 0.28, 0.03);
  for (const x of [1.145, 2.015]) box(M.wood, x, 0.46, -2.03, 0.03, 0.28, 0.34);
  for (const s of [-1, 1]) decal(M.soil, 1.58, 0.55, -2.03 + s * 0.201, 0.20, 0.035, s > 0 ? '+z' : '-z');
}

function watermelon() {
  const x = 1.58, z = 1.15;
  roundedBox(M.paving, x, 0.40, z, 1.12, 0.24, 0.64, 0.02, { seg: 1, res: 10 });
  roundedBox(M.green, x, 0.62, z, 1.04, 0.20, 0.36, 0.02, { seg: 1, res: 10 });
  box(M.ivory, x, 0.735, z, 1.0, 0.035, 0.31);
  const p = { material: M.apple, positions: [], normals: [], uvs: [], indices: [] };
  const tri = [[x - 0.47, 0.75], [x + 0.47, 0.75], [x, 1.48]];
  for (const s of [-1, 1]) {
    const base = p.positions.length / 3;
    for (const [px, py] of tri) { p.positions.push(px, py, z + s * 0.14); p.normals.push(0, 0, s); p.uvs.push((px - x) / 0.94 + 0.5, (py - 0.75) / 0.73); }
    p.indices.push(...(s > 0 ? [base, base + 1, base + 2] : [base, base + 2, base + 1]));
  }
  for (let i = 0; i < 3; i++) {
    const a = tri[i], b = tri[(i + 1) % 3], k = p.positions.length / 3, nx = b[1] - a[1], ny = a[0] - b[0], len = Math.hypot(nx, ny);
    for (const [pt, sz] of [[a, -1], [a, 1], [b, 1], [b, -1]]) { p.positions.push(...pt, z + sz * 0.14); p.normals.push(nx / len, ny / len, 0); p.uvs.push(0, 0); }
    p.indices.push(k, k + 2, k + 1, k, k + 3, k + 2);
  }
  allParts().push(bounds(p));
  for (const s of [-1, 1]) for (const [dx, yy] of [[-0.25, 0.86], [0, 0.85], [0.25, 0.86], [-0.13, 1.05], [0.13, 1.05], [0, 1.25]]) {
    const seed = decal(M.dark, x + dx, yy, z + s * 0.141, 0.031, 0.052, s > 0 ? '+z' : '-z');
    transform(seed, { rotZ: dx * 70, about: [x + dx, yy, z + s * 0.141] });
  }
}

function plant(x, z, height = 0.9) {
  lathe(M.clay, x, 0.28, z, [[0, 0.11], [0.25, 0.16]], 8);
  cylinder(M.ivory, x, 0.53, z, 0.17, 0.045, { seg: 8, res: 10 });
  cylinder(M.soil, x, 0.555, z, 0.14, 0.009, { seg: 8, res: 10 });
  box(M.wood, x, (0.56 + height) / 2, z, 0.025, height - 0.56, 0.025);
  for (const [dx, dz, dy] of [[-0.14, 0, -0.03], [0.14, 0.05, 0.05], [0, -0.12, 0.12], [0.03, 0.13, -0.10]]) {
    leaf(M.leaf, [x, height - 0.10, z], [x + dx * 1.6, height + dy, z + dz * 1.6], 0.16);
  }
  roundedBox(M.leaf, x, height - 0.015, z, 0.33, 0.25, 0.31, 0.105, { seg: 1, res: 10 });
  for (const s of [-1, 1]) lathe(M.butter, x + s * 0.105, height - 0.075, z + 0.13, [[0, 0.018], [0.035, 0.041], [0.075, 0.034], [0.10, 0.012]], 8);
}

function streetDetails() {
  // A-frame produce board; all four feet meet the raised pavement.
  const board = box(M.wood, -1.03, 0.85, 1.96, 0.55, 0.74, 0.06);
  transform(board, { rotX: -8, about: [-1.03, 0.85, 1.96] });
  const front = label('menu', -1.03, 0.85, 1.993, 0.47, 0.59);
  transform(front, { rotX: -8, about: [-1.03, 0.85, 1.96] });
  for (const x of [-1.26, -0.80]) for (const [z, angle] of [[1.97, -8], [1.70, 12]]) {
    const leg = box(M.wood, x, 0.74, z, 0.04, 0.92, 0.045);
    transform(leg, { rotX: angle, about: [x, 0.74, z] });
  }
  box(M.brass, -1.03, 1.23, 1.88, 0.56, 0.035, 0.12);
  plant(-2.05, 1.96, 1.0);
  plant(0.84, 1.97, 0.86);
  // A small rear bench, useful in the neighbourhood's service alley.
  for (const x of [-1.70, -0.62]) {
    for (const z of [-2.03, -2.25]) box(M.green, x, 0.48, z, 0.05, 0.40, 0.05);
    box(M.green, x, 0.78, -1.98, 0.05, 0.85, 0.05);
  }
  for (const z of [-2.02, -2.13, -2.24]) box(M.wood, -1.16, 0.70, z, 1.38, 0.065, 0.09, { uv: 0.9 });
  for (const y of [0.91, 1.11]) box(M.wood, -1.16, y, -1.97, 1.38, 0.12, 0.06, { uv: 0.9 });
  for (const [x, m] of [[0.01, M.mint], [0.39, M.sand]]) {
    roundedBox(m, x, 0.56, -2.08, 0.30, 0.56, 0.34, 0.025, { seg: 1, res: 10 });
    box(M.green, x, 0.87, -2.08, 0.33, 0.07, 0.37);
    box(M.dark, x, 0.875, -2.268, 0.12, 0.026, 0.007);
    label('recycle', x, 0.59, -2.252, 0.19, 0.19, '-z');
  }
}

function services() {
  for (const z of [-1.41, -0.83]) box(M.steel, -2.43, 0.96, z, 0.26, 0.05, 0.055);
  roundedBox(M.ivory, -2.45, 1.23, -1.12, 0.25, 0.49, 0.76, 0.025, { seg: 1, res: 10 });
  scene(3, -2.577, 1.23, -1.12, 0.70, 0.44, '-x');
  box(M.ivory, -2.36, 1.81, -1.56, 0.04, 1.49, 0.04);
  // Wall clips, lower elbows and roof outlets make the downpipes feel installed.
  for (const [x, z] of [[-2.375, -1.68], [0.49, -1.87]]) {
    cylinder(M.green, x, 1.56, z, 0.031, 2.56, { seg: 8, res: 10 });
    for (const y of [0.48, 1.38, 2.55]) box(M.steel, x, y, z, 0.085, 0.027, 0.085);
    box(M.green, x, 2.82, z, 0.11, 0.07, 0.14);
    box(M.green, x, 0.31, z - 0.045, 0.065, 0.065, 0.14);
  }
  cylinder(M.green, -0.94, 2.80, -1.90, 0.036, 2.88, { axis: 'x', seg: 8, res: 10 });
  box(M.green, -2.375, 2.80, -1.79, 0.07, 0.07, 0.26);
  // A compact rooftop water tank and a louvred ventilation hood.
  box(M.paving, 0.14, 2.925, -1.37, 0.57, 0.09, 0.57);
  cylinder(M.steel, 0.14, 3.22, -1.37, 0.225, 0.50, { seg: 10, res: 10 });
  for (const y of [3.03, 3.41]) cylinder(M.ivory, 0.14, y, -1.37, 0.235, 0.035, { seg: 10, res: 10 });
  cylinder(M.steel, 0.14, 3.495, -1.37, 0.19, 0.05, { seg: 10, res: 10 });
  box(M.steel, -2.00, 3.03, -1.40, 0.28, 0.30, 0.31);
  box(M.green, -2.00, 3.20, -1.40, 0.39, 0.04, 0.40);
  for (const y of [2.96, 3.04, 3.12]) box(M.dark, -2.00, y, -1.56, 0.22, 0.02, 0.012);
}

function compactParts() {
  for (const p of allParts()) {
    const seen = new Map(), remap = [], positions = [], normals = [], uvs = [];
    for (let i = 0; i < p.positions.length / 3; i++) {
      const xyz = p.positions.slice(i * 3, i * 3 + 3), n = p.normals.slice(i * 3, i * 3 + 3), uv = p.uvs.slice(i * 2, i * 2 + 2);
      const key = [...xyz, ...n, ...uv].map((v) => Math.round(v * 1e6)).join(',');
      if (!seen.has(key)) { seen.set(key, positions.length / 3); positions.push(...xyz); normals.push(...n); uvs.push(...uv); }
      remap.push(seen.get(key));
    }
    const indices = [];
    for (let i = 0; i < p.indices.length; i += 3) {
      const [a, b, c] = p.indices.slice(i, i + 3).map((v) => remap[v]);
      if (a !== b && b !== c && c !== a) indices.push(a, b, c);
    }
    Object.assign(p, { positions, normals, uvs, indices });
  }
}

export default async function make(row) {
  roundedBox(M.paving, 0, 0.09, 0, row.w, 0.18, row.d, 0.022, { seg: 1, res: 10, uv: 1.2 });
  box(M.paving, 0, 0.23, 0, 5.04, 0.10, 4.64, { res: 1.1, uv: 1.2 });
  box(M.green, -0.87, 0.44, -0.325, 2.98, 0.32, 3.03);
  box(M.wall, -0.87, 1.64, -0.325, 2.90, 2.08, 2.95, { uv: 1.3, res: 0.8 });
  box(M.green, -0.87, 1.77, -0.325, 3.00, 0.18, 3.05);
  box(M.orange, -0.87, 1.89, -0.325, 3.00, 0.06, 3.05);
  roundedBox(M.green, -0.87, 2.78, -0.325, 3.06, 0.20, 3.11, 0.024, { seg: 1, res: 10 });
  box(M.ivory, -0.87, 2.674, -0.325, 2.99, 0.035, 3.04);
  const front = face('+z', 1.15), back = face('-z', -1.80), left = face('-x', -2.32), right = face('+x', 0.58);
  windowAt(front, -1.79, 1.15, 0.77, 0.98, 0, false);
  windowAt(front, -0.86, 1.15, 0.64, 0.98, 1, false);
  windowAt(front, -1.80, 2.34, 0.56, 0.50, 2, false);
  windowAt(front, 0.06, 2.34, 0.56, 0.50, null, false);
  windowAt(back, 1.78, 1.17, 0.68, 0.91, 1);
  windowAt(back, 0.13, 1.17, 0.68, 0.91, 0);
  windowAt(back, 1.78, 2.33, 0.60, 0.48, 2);
  windowAt(back, 0.13, 2.33, 0.60, 0.48, null);
  windowAt(left, 0.39, 1.15, 0.79, 0.98, 0);
  windowAt(left, -0.92, 2.33, 0.60, 0.48, 2);
  windowAt(right, 0.38, 1.15, 0.94, 0.98, 0);
  windowAt(right, 0.64, 2.33, 0.64, 0.48, 2);
  label('side', 0.635, 1.99, -0.38, 1.65, 0.32, '+x');
  label('side', -0.87, 1.99, -1.806, 2.34, 0.33, '-z');
  box(M.ivory, -1.35, 1.675, 1.205, 1.83, 0.085, 0.10);
  // Original broad shop canopy, now an ivory and sage striped produce awning.
  for (let i = 0; i < 10; i++) {
    const x = -2.10 + i * 0.19, m = i % 3 === 0 ? M.ivory : M.green;
    const p = box(m, x, 1.77, 1.47, 0.19, 0.035, 0.60);
    transform(p, { rotX: 9, about: [x, 1.77, 1.47] });
    box(m, x, 1.685, 1.765, 0.19, 0.09, 0.032);
  }
  for (const x of [-2.07, -0.58]) box(M.wood, x, 1.66, 1.40, 0.045, 0.10, 0.46);
  box(M.wood, -1.35, 2.00, 1.213, 1.85, 0.28, 0.10);
  label('kind', -1.35, 2.00, 1.265, 1.78, 0.25);
  entrance(row);
  roofFruit(row.h);
  fruitStand();
  watermelon();
  streetDetails();
  services();
  compactParts();
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Fruit market exceeds the town budget: ${points} points`);
  return {
    materials: [
      { name: 'Cream lime plaster', texture: 0 }, { name: 'Warm jointed paving and stone sills', texture: 1 },
      { name: 'Oak produce crates, sign plinth and bench', texture: 2 }, { name: 'Opaque sky glass with curtain edges', texture: 3 },
      { name: 'Korean fruit market signboards and prices', texture: 4 }, { name: 'Produce behind glass, rooms and condenser fan', texture: 5 },
      { name: 'Muted green roof, belts and canvas', color: linear(C.green) }, { name: 'Ivory frames, canvas and rind', color: linear(P.ivory) },
      { name: 'Mint recycling bin', color: linear(P.mint) }, { name: 'Dusty apple red', color: linear(C.apple) },
      { name: 'Soft carrot orange', color: linear(C.orange) }, { name: 'Butter pears and warm door lights', color: linear(P.butter) },
      { name: 'Soft green leaves', color: linear(C.leaf) }, { name: 'Matte service steel', color: linear(P.steel) },
      { name: 'Charcoal grilles and watermelon seeds', color: linear(P.charcoal) }, { name: 'Clay flower pots', color: linear(P.clay) },
      { name: 'Potting soil and crate shadows', color: linear(C.earth) }, { name: 'Kraft and crate slats', color: linear(P.sand) },
      { name: 'Brass push bar and hinges', color: linear(P.brass) },
    ],
    textures: [
      await plasterTexture(P.cream, { size: 256, seed: 910031 }),
      await concreteTexture(mix(P.sand, P.ivory, 0.48), { size: 128, joint: 0.5, seed: 121031 }),
      await woodTexture('oak', { size: 128, marks: false, seed: 3031 }),
      await glassTexture({ size: 128, tint: mix(P.sky, P.teal, 0.08), curtain: P.ivory, seed: 111031 }),
      await signTexture(), await sceneTexture(),
    ],
    bake: { rays: 48, far: 1.2, strength: 0.34 },
  };
}

// Six railway facilities. Their footprints and main-part coordinates follow the original GLBs.
// +z is the working/front side; all image recipes are shared by the entire bundle.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, paintTexture, woodTexture, metalTexture, concreteTexture, drawing } from '../../style.mjs';

const P = PALETTE;
const M = { teal: 0, ivory: 1, gold: 2, navy: 3, rubber: 4, steel: 5, wood: 6, ground: 7,
  label: 8, grip: 9, peach: 10, lilac: 11, mint: 12, clay: 13, sand: 14, tealGrip: 15 };
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const rgb = c => [...c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const fine = { seg: 1, res: 10, uv: 0.45 };
const rb = (m, x, y, z, w, h, d, r = 0.012, extra = {}) => roundedBox(m, x, y, z, w, h, d, r, { ...fine, ...extra });
const block = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.45 });
const pin = (m, x, y, z, r, length, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, length, { axis, seg, res: 10 });

function rod(m, a, b, radius = 0.018, seg = 8) {
  const delta = b.map((v, k) => v - a[k]), length = Math.hypot(...delta), n = delta.map(v => v / length);
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const u0 = cross(Math.abs(n[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], n), ul = Math.hypot(...u0);
  const u = u0.map(v => v / ul), v = cross(u, n), center = a.map((q, k) => (q + b[k]) / 2);
  const p = pin(m, 0, 0, 0, radius, length, 'y', seg);
  for (let i = 0; i < p.positions.length; i += 3) {
    const at = p.positions.slice(i, i + 3), normal = p.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) {
      p.positions[i + k] = center[k] + at[0] * u[k] + at[1] * n[k] + at[2] * v[k];
      p.normals[i + k] = normal[0] * u[k] + normal[1] * n[k] + normal[2] * v[k];
    }
  }
  return transform(p, {});
}

function bolt(x, y, z, axis = 'y', r = 0.012) {
  // A low hexagonal head. Small fasteners have no wasteful bevel rings.
  return pin(M.steel, x, y, z, r, 0.009, axis, 6);
}

const CELLS = [
  ['lift', '수하물 승강기', 'LIFT  500 · 최대 300 kg'],
  ['slow', '천천히 올려요', '발끝 · 손 끼임 조심'],
  ['step', '가동 발판', 'STEP  499 · 발끝 조심'],
  ['snow', '동절기 작업', '제설 장비  369'],
  ['hump', '조차장 험프', 'YARD  361 · 점검 통로'],
  ['neutral', '중성 구간', 'NEUTRAL  495'],
  ['heat', '차축 온도', '감지 중  493'],
  ['check', '점검 완료', '2026. 11  ·  철도 시설'],
  ['control', '상승 ↑   하강 ↓', '정지  ●'],
  ['power', '전원 확인', '전기 설비 · 점검함'],
  ['clear', '가까이 가지 않아요', '작업 중 · 안전 거리'],
  ['snowflake', '제설', '동절기 준비 완료'],
  ['n', 'N', '절연 구간'],
  ['status', '온도  24°C', '정상  ●'],
  ['stripe', '', ''],
  ['vent', '', ''],
];

function sticker(key, x, y, z, w, h, facing = '+z') {
  const i = CELLS.findIndex(c => c[0] === key), col = i % 2, row = Math.floor(i / 2);
  const p = decal(M.label, x, y, z, w, h, facing);
  p.uvs = p.uvs.map((v, k) => k % 2 ? (row * 64 + 2 + v * 60) / 512 : (col * 256 + 2 + v * 252) / 512);
  return p;
}

async function atlas() {
  const ivory = hex(P.ivory), navy = hex(P.navy), teal = hex(P.teal), gold = hex(P.brass);
  const cells = CELLS.map(([key, title, sub], i) => {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 64;
    let content;
    if (key === 'stripe') {
      content = `<rect width="256" height="64" fill="${gold}"/>` + Array.from({ length: 9 }, (_, j) => `<path d="M${j * 40 - 40} 64l42-64h20l-42 64z" fill="${navy}"/>`).join('');
    } else if (key === 'n') {
      // Wide artwork compensates for this tile's square physical sign, keeping the N easy to see.
      content = `<rect width="256" height="64" fill="${ivory}"/><rect x="7" y="5" width="242" height="54" rx="6" fill="none" stroke="${teal}" stroke-width="4"/><path d="M61 53V11h35l66 30V11h33v42h-34L94 23v30z" fill="${navy}"/>`;
    } else if (key === 'vent') {
      content = `<rect width="256" height="64" fill="${teal}"/>` + Array.from({ length: 5 }, (_, j) => `<rect x="12" y="${6 + j * 11}" width="232" height="5" rx="2" fill="${navy}"/><path d="M14 ${11 + j * 11}h228" stroke="${ivory}" stroke-width="1"/>`).join('');
    } else {
      content = `<rect width="256" height="64" fill="${ivory}"/><rect x="5" y="5" width="246" height="54" rx="6" fill="none" stroke="${key === 'slow' || key === 'clear' ? gold : teal}" stroke-width="3"/>` +
        `<text x="128" y="30" font-family="WenQuanYi Zen Hei" font-size="${key === 'n' ? 29 : 22}" font-weight="bold" text-anchor="middle" fill="${navy}">${title}</text>` +
        `<text x="128" y="49" font-family="WenQuanYi Zen Hei" font-size="12" text-anchor="middle" fill="${navy}">${sub}</text>`;
    }
    return `<svg x="${x}" y="${y}" width="256" height="64" viewBox="0 0 256 64">${content}</svg>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${ivory}"/>${cells}</svg>`, 512, 512);
}

async function surfaces() {
  const paint = (name, color) => ({ name, texture: 0, color: rgb(color) });
  const materials = [paint('Teal powder-coated steel', P.teal), paint('Warm ivory enamel', P.ivory),
    paint('Ochre safety paint', P.brass), paint('Navy recess and joints', P.navy), paint('Rubber bumpers', P.charcoal),
    { name: 'Brushed rail and fasteners', texture: 2 }, { name: 'Oak railway sleepers', texture: 1 },
    { name: 'Warm concrete slab', texture: 3, color: [0.83, 0.83, 0.83, 1] },
    { name: 'Shared Korean equipment labels', texture: 4 }, { name: 'Embossed nonslip ivory', texture: 5 },
    paint('Peach luggage and reflectors', P.peach), paint('Lilac luggage', P.lilac), paint('Mint status indicators', P.mint),
    paint('Clay stop buttons', P.clay), paint('Sand trim', P.sand),
    { name: 'Teal embossed lift deck', texture: 5, color: rgb(P.teal) }];
  const grip = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${hex(P.ivory)}"/>` +
    Array.from({ length: 8 }, (_, i) => Array.from({ length: 8 }, (_, j) => `<path d="M${j * 16 + (i % 2) * 8 - 4} ${i * 16 + 5}l7-4m-5 10l7-4" stroke="${hex(P.warmGrey)}" stroke-width="1.5" stroke-linecap="round"/>`).join('')).join('') + '</svg>';
  const textures = [await paintTexture(P.white, { size: 128, chips: 0.996, seed: 240 }),
    await woodTexture('oak', { size: 128, marks: false, seed: 241 }), await metalTexture(P.steel, { size: 128, seed: 242 }),
    await concreteTexture(P.sand, { size: 128, seed: 243 }), await atlas(), await drawing(grip, 128, 128)];
  return { materials, textures, bake: { far: 0.24, strength: 0.4 } };
}

function foundation(row) {
  rb(M.ground, 0, 0.04, 0, row.w, 0.08, row.d, 0.025, { seg: 2, res: 0.7, uv: 1.5 });
  // Narrow expansion joints and four small lifting pockets retain the original plain slab footprint.
  for (const x of [-1.65, 1.65]) decal(M.sand, x, 0.0802, 0, 0.008, row.d - 0.12, 'up');
  for (const x of [-2.22, 2.22]) for (const z of [-1.23, 1.23]) {
    block(M.sand, x, 0.081, z, 0.08, 0.002, 0.04);
    decal(M.navy, x, 0.0821, z, 0.038, 0.008, 'up');
  }
}

function track() {
  for (let i = 0; i < 7; i++) {
    const z = -1.1 + i * 2.2 / 6;
    rb(M.wood, 0, 0.1, z, 1.1, 0.04, 0.1, 0.009, { uv: 0.6 });
    for (const x of [-0.38, 0.38]) {
      block(M.teal, x, 0.124, z, 0.15, 0.008, 0.085);
      for (const dx of [-0.056, 0.056]) bolt(x + dx, 0.133, z, 'y', 0.009);
    }
  }
  for (const x of [-0.38, 0.38]) {
    rb(M.teal, x, 0.136, 0, 0.108, 0.018, 2.4, 0.005);
    rb(M.teal, x, 0.172, 0, 0.03, 0.063, 2.4, 0.006);
    rb(M.steel, x, 0.207, 0, 0.062, 0.026, 2.4, 0.008);
    // Joint bars and paired horizontal fishplate bolts on the visible outer rail faces.
    block(M.teal, x + Math.sign(x) * 0.023, 0.173, -0.69, 0.016, 0.04, 0.23);
    for (const z of [-0.76, -0.62]) bolt(x + Math.sign(x) * 0.034, 0.175, z, 'x', 0.009);
  }
}

function serviceBox(x = 0.7, top = 0.45) {
  rb(M.navy, x, 0.104, 0, 0.27, 0.035, 0.61, 0.012);
  rb(M.ivory, x, (0.12 + top - 0.015) / 2, 0, 0.25, top - 0.135, 0.6, 0.021);
  rb(M.ivory, x, top - 0.0075, 0, 0.265, 0.015, 0.615, 0.007);
  rb(M.sand, x, 0.275, 0.303, 0.206, 0.244, 0.009, 0.008);
  for (const y of [0.192, 0.35]) pin(M.steel, x - 0.098, y, 0.311, 0.009, 0.035);
  rb(M.navy, x + 0.065, 0.274, 0.313, 0.013, 0.053, 0.012, 0.004);
  bolt(x + 0.065, 0.318, 0.314, 'z', 0.008);
  sticker('check', x, top - 0.054, 0.31, 0.19, 0.066);
}

function lift(row) {
  for (const x of [-1, 1]) for (const z of [-0.7, 0.7]) {
    rb(M.teal, x, 1.04, z, 0.09, 1.92, 0.09, 0.014, { res: 0.4 });
    rb(M.navy, x, 0.102, z, 0.19, 0.044, 0.18, 0.012);
    for (const dx of [-0.063, 0.063]) bolt(x + dx, 0.128, z);
    rb(M.steel, x - Math.sign(x) * 0.055, 1.1, z - Math.sign(z) * 0.045, 0.018, 1.7, 0.018, 0.004);
    rb(M.navy, x - Math.sign(x) * 0.06, 0.625, z - Math.sign(z) * 0.045, 0.065, 0.18, 0.065, 0.01);
  }
  rb(M.ivory, 0, 2.054, 0, 2.15, 0.108, 1.55, 0.025, { seg: 2, res: 0.6 });
  // Separate folded roof sheets make real seams without exceeding the catalog roof height.
  for (let i = 0; i < 4; i++) rb(M.ivory, -0.801 + i * 0.534, 2.114, 0, 0.529, 0.012, 1.51, 0.004);
  rb(M.teal, 0, 1.992, 0, 1.99, 0.045, 1.39, 0.01);
  sticker('lift', 0, 2.06, 0.776, 1.05, 0.1);
  sticker('slow', 0, 2.06, -0.776, 1.05, 0.1, '-z');
  rb(M.teal, 0, 0.625, 0, 1.85, 0.15, 1.2, 0.028, { seg: 2, res: 0.5 });
  rb(M.tealGrip, 0, 0.704, 0, 1.72, 0.009, 1.06, 0.004, { uv: 0.3 });
  sticker('stripe', 0, 0.66, 0.602, 1.65, 0.043);
  sticker('slow', 0, 0.595, 0.602, 0.62, 0.062);
  for (const x of [-0.73, 0.73]) {
    rb(M.rubber, x, 0.633, 0.615, 0.125, 0.072, 0.025, 0.012);
    for (const dx of [-0.037, 0.037]) bolt(x + dx, 0.634, 0.633, 'z', 0.007);
  }
  for (const z of [-0.7, 0.7]) {
    rod(M.ivory, [-1, 0.2, z], [1, 1.85, z], 0.025, 8);
    for (const [x, y] of [[-1, 0.2], [1, 1.85]]) pin(M.steel, x, y, z + Math.sign(z) * 0.032, 0.033, 0.015, 'z');
  }
  for (const x of [-0.78, 0.78]) {
    pin(M.navy, x, 1.904, -0.05, 0.07, 0.075, 'z', 10);
    rod(M.steel, [x, 0.71, -0.05], [x, 1.9, -0.05], 0.008, 6);
  }
  rb(M.ivory, 1.081, 1.14, 0.713, 0.155, 0.31, 0.105, 0.021);
  sticker('control', 1.081, 1.218, 0.767, 0.139, 0.082);
  pin(M.mint, 1.049, 1.115, 0.771, 0.019, 0.012, 'z');
  pin(M.clay, 1.113, 1.065, 0.771, 0.024, 0.014, 'z');
  rod(M.rubber, [1.08, 1.3, 0.7], [1.027, 1.91, 0.7], 0.011, 6);
  // Two small travelling cases make the purpose of the lowered platform immediately legible.
  for (const [x, z, w, h, mat] of [[-0.34, -0.2, 0.47, 0.43, M.peach], [0.28, -0.17, 0.38, 0.34, M.lilac]]) {
    const bottom = 0.725;
    for (const dx of [-w * 0.33, w * 0.33]) pin(M.rubber, x + dx, 0.721, z, 0.022, 0.03, 'x');
    rb(mat, x, bottom + h / 2, z, w, h, 0.29, 0.045, { seg: 2 });
    for (const dx of [-w * 0.3, w * 0.3]) block(M.sand, x + dx, bottom + h / 2, z + 0.147, 0.018, h - 0.05, 0.006);
    for (const dx of [-0.06, 0.06]) rb(M.navy, x + dx, bottom + h + 0.019, z, 0.017, 0.047, 0.022, 0.005);
    rb(M.navy, x, bottom + h + 0.039, z, 0.13, 0.017, 0.022, 0.005);
    block(M.gold, x + w * 0.29, bottom + h * 0.6, z + 0.155, 0.035, 0.028, 0.01);
    block(M.sand, x, bottom + h - 0.033, z + 0.148, w - 0.08, 0.008, 0.006);
    for (const dx of [-w * 0.41, w * 0.41]) {
      rb(M.steel, x + dx, bottom + 0.052, z + 0.13, 0.035, 0.057, 0.027, 0.011);
    }
    sticker('check', x, bottom + 0.12, z + 0.148, w * 0.43, 0.063);
  }
}

function footplate(row) {
  rb(M.teal, 0, 0.119, 0, 2.5, 0.078, 0.8, 0.021, { res: 0.5 });
  for (const x of [-1.02, 1.02]) {
    rb(M.navy, x, 0.177, 0.02, 0.13, 0.045, 0.77, 0.012);
    pin(M.steel, x, 0.187, 0.04, 0.022, 0.76, 'z');
    for (const z of [-0.29, 0.29]) rb(M.teal, x, 0.193, z, 0.2, 0.046, 0.14, 0.01);
  }
  rb(M.ivory, 0, 0.27, 0, 3.2, 0.14, 1.1, 0.035, { seg: 2, res: 0.5 });
  rb(M.grip, 0, 0.344, 0, 3.07, 0.008, 0.97, 0.004, { uv: 0.27 });
  for (const z of [-0.526, 0.526]) rb(M.ivory, 0, 0.345, z, 3.14, 0.01, 0.047, 0.004);
  for (const x of [-1.576, 1.576]) rb(M.ivory, x, 0.345, 0, 0.047, 0.01, 1.02, 0.004);
  rb(M.gold, 0, 0.25, 0.6, 2.5, 0.06, 0.5, 0.016, { res: 0.5 });
  sticker('stripe', 0, 0.281, 0.765, 2.34, 0.11, 'up');
  for (let i = 0; i < 9; i++) block(M.ivory, -1.1 + i * 0.275, 0.283, 0.612, 0.16, 0.004, 0.05);
  pin(M.steel, 0, 0.269, 0.549, 0.013, 2.4, 'x');
  for (const x of [-1.13, -0.4, 0.4, 1.13]) bolt(x, 0.282, 0.687, 'y', 0.012);
  sticker('step', 0, 0.349, -0.235, 0.88, 0.2, 'up');
  sticker('check', 1.02, 0.349, -0.27, 0.39, 0.12, 'up');
  for (const x of [-1.27, 1.27]) {
    rb(M.navy, x, 0.348, 0.19, 0.29, 0.004, 0.087, 0.02);
    rb(M.steel, x, 0.349, 0.19, 0.19, 0.002, 0.026, 0.005);
    for (const dx of [-0.107, 0.107]) bolt(x + dx, 0.344, 0.19, 'y', 0.008);
  }
  for (const x of [-1.48, 1.48]) for (const z of [-0.42, 0.42]) bolt(x, 0.345, z);
  for (const x of [-1.25, 1.25]) rb(M.rubber, x, 0.216, 0.36, 0.1, 0.065, 0.13, 0.018);
  for (const x of [-1.45, 1.45]) {
    // Removable deck retainers with visible hinge pins on both narrow ends.
    rb(M.steel, x, 0.268, 0.554, 0.12, 0.074, 0.016, 0.009);
    pin(M.navy, x, 0.244, 0.568, 0.012, 0.085, 'x');
    bolt(x, 0.286, 0.567, 'z', 0.009);
  }
  decal(M.sand, 0, 0.3481, 0.014, 0.005, 0.8, 'up');
}

function winter(row) {
  track();
  serviceBox();
  for (const x of [-0.51, 0.51]) for (const z of [-0.38, 0.38]) {
    pin(M.rubber, x, 0.27, z, 0.137, 0.12, 'x', 10);
    pin(M.steel, x + Math.sign(x) * 0.067, 0.27, z, 0.068, 0.018, 'x', 8);
  }
  rb(M.teal, 0, 0.55, 0, 1.6, 0.6, 1.1, 0.038, { seg: 2, res: 0.45 });
  rb(M.navy, 0, 0.29, -0.02, 1.5, 0.1, 1.03, 0.025);
  rb(M.ivory, 0, 1.1425, -0.2, 1.1, 0.585, 0.6, 0.036, { seg: 2 });
  rb(M.ivory, 0, row.h - 0.0075, -0.2, 1.12, 0.015, 0.62, 0.007);
  for (const x of [-0.267, 0.267]) {
    rb(M.ivory, x, 1.142, 0.106, 0.513, 0.49, 0.012, 0.018);
    rb(M.navy, x + (x < 0 ? 0.19 : -0.19), 1.136, 0.122, 0.018, 0.115, 0.018, 0.006);
    for (const y of [0.97, 1.31]) pin(M.steel, x + Math.sign(x) * 0.23, y, 0.121, 0.011, 0.062);
  }
  sticker('snow', 0, 1.32, 0.114, 0.79, 0.16);
  sticker('vent', 0.557, 1.16, -0.2, 0.43, 0.25, '+x');
  sticker('vent', -0.557, 1.16, -0.2, 0.43, 0.25, '-x');
  sticker('check', 0, 1.12, -0.507, 0.52, 0.14, '-z');
  block(M.navy, 0, 1.11, 0.113, 0.009, 0.42, 0.003);
  for (const x of [-0.48, 0.48]) {
    for (const y of [0.97, 1.31]) bolt(x, y, 0.125, 'z', 0.009);
  }
  // Folded rain gutters, a rear outlet and a tow pin finish the working vehicle.
  for (const x of [-0.54, 0.54]) rb(M.sand, x, 1.425, -0.2, 0.022, 0.018, 0.57, 0.007);
  rb(M.navy, 0.48, 0.628, -0.558, 0.14, 0.16, 0.022, 0.013);
  pin(M.steel, 0.48, 0.628, -0.586, 0.037, 0.04, 'z', 10);
  rb(M.teal, 0, 0.361, -0.596, 0.19, 0.08, 0.12, 0.017);
  pin(M.steel, 0, 0.4, -0.619, 0.02, 0.074);
  rb(M.gold, 0, 0.63, 0.8, 2, 0.7, 0.15, 0.045, { seg: 2, res: 0.45 });
  rb(M.steel, 0, 0.312, 0.887, 1.94, 0.055, 0.025, 0.009);
  for (const x of [-0.86, -0.58, -0.29, 0, 0.29, 0.58, 0.86]) bolt(x, 0.334, 0.908, 'z');
  for (const x of [-0.87, 0.87]) {
    rb(M.ivory, x, 0.756, 0.88, 0.12, 0.26, 0.009, 0.008);
    sticker('stripe', x, 0.758, 0.886, 0.105, 0.18);
  }
  sticker('snowflake', 0, 0.785, 0.878, 0.73, 0.19);
  // A rolled upper lip, sacrificial blade segments and a few shallow scrape marks.
  rb(M.gold, 0, 0.958, 0.879, 1.9, 0.042, 0.052, 0.019);
  for (const x of [-0.66, 0, 0.66]) block(M.navy, x, 0.31, 0.902, 0.008, 0.043, 0.003);
  for (const [x, w] of [[-0.57, 0.23], [0.2, 0.3], [0.65, 0.16]]) {
    block(M.sand, x, 0.387, 0.877, w, 0.006, 0.004);
  }
  for (const x of [-0.65, 0.65]) {
    rb(M.teal, x, 0.64, 0.72, 0.06, 0.57, 0.05, 0.01);
    rod(M.navy, [x, 0.43, 0.46], [x, 0.49, 0.7], 0.045, 8);
    rod(M.steel, [x, 0.48, 0.59], [x, 0.52, 0.76], 0.021, 8);
    pin(M.steel, x, 0.52, 0.727, 0.042, 0.11, 'x');
  }
  for (const x of [-0.68, 0.68]) {
    rb(M.navy, x, 0.61, 0.561, 0.18, 0.16, 0.03, 0.018);
    rb(M.ivory, x, 0.63, 0.582, 0.13, 0.09, 0.025, 0.019);
  }
  sticker('snow', -0.806, 0.64, -0.03, 0.7, 0.17, '-x');
  sticker('vent', 0.806, 0.6, -0.04, 0.71, 0.22, '+x');
  for (const x of [-0.66, 0.66]) {
    pin(M.navy, x, 0.871, 0.15, 0.059, 0.038);
    pin(M.gold, x, 0.916, 0.15, 0.045, 0.065);
  }
  rod(M.rubber, [0.79, 0.52, 0.25], [0.86, 0.5, 0.5], 0.014, 6);
  rod(M.rubber, [0.86, 0.5, 0.5], [0.8, 0.59, 0.7], 0.014, 6);
}

function hump(row) {
  for (const x of [-2.08, -0.32]) {
    rb(M.teal, x, 0.365, -0.45, 0.09, 0.57, 0.64, 0.014);
    rb(M.navy, x, 0.103, -0.45, 0.24, 0.046, 0.7, 0.015);
    for (const z of [-0.68, -0.22]) bolt(x + 0.075, 0.131, z);
    rb(M.ivory, x + 0.049, 0.4, -0.45, 0.013, 0.23, 0.42, 0.005);
    sticker('check', x + 0.057, 0.4, -0.45, 0.37, 0.17, '+x');
    for (const y of [0.25, 0.54]) bolt(x, y, -0.123, 'z');
  }
  rb(M.teal, -1.2, 0.71, -0.45, 2.2, 0.12, 0.62, 0.025, { seg: 2, res: 0.5 });
  for (const z of [-0.71, -0.19]) rb(M.teal, -1.2, 0.777, z, 2.14, 0.018, 0.055, 0.006);
  for (let i = 0; i < 7; i++) {
    const x = -2.146 + i * 1.892 / 6;
    rb(M.ivory, x, 0.7935, -0.45, 0.1, 0.027, 0.6, 0.009);
    rb(M.navy, x, 0.8085, -0.45, 0.017, 0.003, 0.42, 0.001);
    for (const z of [-0.68, -0.22]) bolt(x, 0.805, z, 'y', 0.009);
  }
  rod(M.steel, [-2.04, 0.25, -0.45], [-1.54, 0.65, -0.45], 0.018, 8);
  rod(M.steel, [-0.36, 0.25, -0.45], [-0.86, 0.65, -0.45], 0.018, 8);
  sticker('hump', -1.2, 0.711, -0.138, 0.79, 0.103);
  sticker('clear', -1.2, 0.711, -0.762, 0.8, 0.103, '-z');
  for (const z of [-0.754, -0.146]) block(M.gold, -1.2, 0.757, z, 2.06, 0.013, 0.008);
  for (const x of [-1.79, -0.61]) {
    for (const dx of [-0.06, 0.06]) rod(M.steel, [x + dx, 0.648, -0.13], [x + dx, 0.586, -0.09], 0.009, 6);
    rod(M.steel, [x - 0.06, 0.586, -0.09], [x + 0.06, 0.586, -0.09], 0.009, 6);
  }
  for (const x of [-2.22, -0.18]) sticker('stripe', x, 0.709, -0.138, 0.115, 0.085);
  for (const x of [-1.89, -0.51]) {
    pin(M.steel, x, 0.667, -0.126, 0.024, 0.014, 'z');
    rb(M.navy, x, 0.626, -0.153, 0.09, 0.035, 0.06, 0.01);
  }
}

function neutral(row) {
  track();
  serviceBox();
  for (const x of [-1, 1]) {
    rb(M.teal, x, (0.08 + row.h - 0.035) / 2, 0, 0.12, row.h - 0.115, 0.12, 0.016, { res: 0.5 });
    rb(M.teal, x, row.h - 0.0175, 0, 0.14, 0.035, 0.14, 0.012);
    rb(M.navy, x, 0.111, 0, 0.28, 0.062, 0.26, 0.014);
    for (const dx of [-0.095, 0.095]) for (const z of [-0.083, 0.083]) bolt(x + dx, 0.147, z);
    rb(M.gold, x, 0.32, 0, 0.125, 0.18, 0.125, 0.008);
    rb(M.ivory, x, 2.1335, 0, 0.7, 0.05, 0.05, 0.008);
    for (const dx of [-0.25, 0.25]) {
      pin(M.steel, x + dx, 2.208, 0, 0.018, 0.13);
      for (const y of [2.176, 2.212, 2.248]) pin(M.ivory, x + dx, y, 0, 0.046, 0.018, 'y', 10);
    }
    for (const sx of [-1, 1]) {
      const endX = x + sx * 0.9;
      rb(M.teal, endX, 0.095, 0, 0.18, 0.03, 0.17, 0.01);
      rod(M.teal, [endX, 0.11, 0], [x, 2.5, 0], 0.025, 8);
      rod(M.steel, [endX + (x - endX) * 0.055, 0.2415, 0],
        [endX + (x - endX) * 0.15, 0.4685, 0], 0.036, 8);
      bolt(endX, 0.117, 0.058);
    }
    pin(M.steel, x, 2.5, 0.081, 0.047, 0.025, 'z');
    rb(M.ivory, x, 1.92, 0.083, 0.44, 0.16, 0.025, 0.015);
    rb(M.ivory, x, 1.92, -0.083, 0.44, 0.16, 0.025, 0.015);
    sticker('neutral', x, 1.92, 0.097, 0.419, 0.14);
    sticker('power', x, 1.92, -0.097, 0.41, 0.14, '-z');
    // A narrow maintenance tag and conduit clips sit below the railway sign.
    sticker('stripe', x, 0.32, 0.064, 0.11, 0.135);
    for (const y of [0.65, 1.25, 1.64]) {
      rb(M.steel, x, y, -0.067, 0.14, 0.018, 0.014, 0.004);
    }
  }
  rod(M.teal, [-1, 2.5085, 0], [1, 2.5085, 0], 0.025, 8);
  rb(M.ivory, 0, 2.48, 0.04, 0.37, 0.3, 0.035, 0.025);
  sticker('n', 0, 2.48, 0.06, 0.346, 0.271);
  sticker('n', 0, 2.48, 0.02, 0.346, 0.271, '-z');
  rod(M.rubber, [0.7, 0.12, -0.2], [1, 0.12, -0.2], 0.012, 6);
  rod(M.rubber, [1, 0.12, -0.2], [1.03, 0.36, -0.06], 0.012, 6);
  sticker('power', 0.834, 0.282, -0.015, 0.38, 0.18, '+x');
}

function heat(row) {
  track();
  serviceBox();
  rb(M.gold, -0.7, 0.23, 0, 0.25, 0.22, 0.3, 0.024, { seg: 2 });
  rb(M.gold, 0.563, 0.23, 0, 0.046, 0.22, 0.3, 0.012);
  for (const [x, sign] of [[-0.568, 1], [0.531, -1]]) {
    pin(M.navy, x, 0.245, 0, 0.06, 0.025, 'x', 12);
    pin(M.steel, x + sign * 0.014, 0.245, 0, 0.043, 0.014, 'x', 12);
    pin(M.navy, x + sign * 0.023, 0.245, 0, 0.03, 0.01, 'x', 12);
    pin(M.mint, x + sign * 0.029, 0.252, -0.009, 0.01, 0.003, 'x', 8);
    rb(M.gold, x + sign * 0.012, 0.312, 0, 0.08, 0.022, 0.18, 0.009);
    for (const z of [-0.091, 0.091]) bolt(x, 0.253, z, 'x', 0.007);
  }
  rb(M.sand, 0.83, 0.285, 0, 0.012, 0.25, 0.49, 0.005);
  sticker('heat', 0.837, 0.32, -0.005, 0.43, 0.14, '+x');
  sticker('status', 0.837, 0.193, -0.005, 0.36, 0.09, '+x');
  for (const z of [-0.22, 0.22]) bolt(0.837, 0.366, z, 'x', 0.009);
  sticker('check', -0.7, 0.341, 0, 0.21, 0.13, 'up');
  for (const z of [-0.11, 0.11]) {
    bolt(-0.816, 0.26, z, 'x', 0.008);
    rb(M.navy, -0.7, 0.348, z, 0.16, 0.015, 0.016, 0.005);
  }
  for (const x of [-0.7, 0.7]) {
    rb(M.teal, x, 0.105, 0, 0.3, 0.05, 0.34, 0.011);
    for (const z of [-0.13, 0.13]) bolt(x, 0.134, z, 'y', 0.009);
  }
  // Protected conduit ties the opposed optical heads together, below rail-head height.
  rod(M.rubber, [-0.7, 0.13, -0.16], [-0.7, 0.102, -0.28], 0.013, 6);
  rod(M.rubber, [-0.7, 0.102, -0.28], [0.7, 0.102, -0.28], 0.013, 6);
  rod(M.rubber, [0.7, 0.102, -0.28], [0.7, 0.16, -0.25], 0.013, 6);
  sticker('stripe', -0.7, 0.232, 0.152, 0.21, 0.072);
  for (const x of [-0.86, 0.88]) {
    rb(M.gold, x, 0.17, 0, 0.026, 0.16, 0.3, 0.011);
    rb(M.gold, x, 0.247, 0, 0.026, 0.026, 0.32, 0.011);
  }
  pin(M.mint, 0.84, 0.383, -0.02, 0.014, 0.009, 'x');
}

const BUILDERS = { 'fac-mf-500-v1': lift, 'fac-mf-499-v1': footplate, 'fac-mf-369-v1': winter,
  'fac-mf-361-v1': hump, 'fac-mf-495-v1': neutral, 'fac-mf-493-v1': heat };

export default async function make(row) {
  const makeModel = BUILDERS[row.short];
  if (!makeModel) throw Error(`prp024: unknown asset ${row.short}`);
  foundation(row);
  makeModel(row);
  const out = await surfaces();
  // Also catch excessive geometry before a slow bake. Final GLB accessor counts are verified separately.
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`prp024 ${row.short}: ${points} points exceed 10000`);
  return out;
}

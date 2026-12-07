// prp054: the original one/three/two-door play shops and two/four/three-door play kitchens.
// All geometry starts in the original 001 dimensions and is scaled to the catalog row at the end.
import { allParts, roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { PALETTE as P, WOODS, woodTexture, paintTexture, metalTexture, fabricTexture, tileTexture, drawing } from '../../style.mjs';

const M = { wood: 0, oak: 1, paint: 2, cream: 3, metal: 4, dark: 5, peach: 6, butter: 7,
  mint: 8, ink: 9, print: 10, cloth: 11, tile: 12, white: 13 };
const fast = { seg: 1, res: 2, uv: 0.7 };
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
// GLTF factors are linear, while the shared texture and palette are sRGB.
// A direct byte ratio washes the blue/pink/green lacquer out in the room renderer.
const linear = v => v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4;
const ratio = (color, base) => [...color.map((v, i) => Math.min(1, linear(v) / linear(base[i]))), 1];
const painted = (name, color) => ({ name, texture: 1, color: ratio(color, P.ivory) });
const rects = {
  shop: [0, 0, 512, 88], welcome: [0, 88, 256, 64], kitchen: [256, 88, 256, 64],
  receipt: [0, 152, 96, 128], screen: [96, 152, 160, 96], menu: [256, 152, 128, 160],
  soap: [384, 152, 128, 64], burner: [384, 216, 128, 128], toy: [0, 280, 128, 48],
  dishes: [128, 280, 128, 48], tidy: [0, 328, 128, 48], dial: [128, 328, 64, 64],
  recipe: [192, 312, 192, 152], safe: [384, 444, 128, 68], market: [0, 400, 192, 112],
};

async function printAtlas() {
  const c = Object.fromEntries(Object.entries(P).map(([name, rgb]) => [name, hex(rgb)]));
  const text = (x, y, value, size, color = c.navy, extra = '') =>
    `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" text-anchor="middle" fill="${color}" ${extra}>${value}</text>`;
  const paper = (name, fill = c.ivory) => {
    const [x, y, w, h] = rects[name];
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
  };
  const apple = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M0,-8 C-22,-24 -35,-2 -23,18 C-15,33 -6,25 0,28 C10,31 25,22 27,7 C31,-15 12,-22 0,-8" fill="${c.clay}"/><path d="M0,-8 Q-1,-25 13,-26 Q13,-13 0,-8" fill="${c.teal}"/></g>`;
  const bowl = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-31,0 Q-24,35 0,35 Q24,35 31,0Z" fill="${c.teal}"/><ellipse cy="0" rx="31" ry="7" fill="${c.cream}"/><path d="M-12,-11 Q-20,-22 -12,-32 M6,-11 Q-2,-22 6,-32" fill="none" stroke="${c.clay}" stroke-width="4" stroke-linecap="round"/></g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${c.ivory}"/>
    ${paper('shop', c.cream)}<path d="M12,13H500 M12,75H500" stroke="${c.teal}" stroke-width="4"/>
    ${apple(66, 43, 0.65)}${text(267, 62, '놀이가게', 54)}<circle cx="455" cy="44" r="19" fill="${c.butter}"/>
    <path d="M445,45l7,7 15,-18" fill="none" stroke="${c.teal}" stroke-width="5" stroke-linecap="round"/>
    ${paper('welcome', c.cream)}${text(128, 131, '어서 오세요', 32)}
    ${paper('kitchen', c.cream)}${text(384, 131, '꼬마 주방', 34)}
    ${paper('receipt')}<path d="M8,160H88 M8,249H88" stroke="${c.sand}" stroke-width="2"/>
    ${text(48, 181, '영수증', 20)}${text(48, 207, '사과 1', 16)}${text(48, 228, '우유 1', 16)}${text(48, 270, '합계 2,000', 14)}
    ${paper('screen', c.navy)}${text(176, 207, '2,000', 38, c.mint)}
    <path d="M111,226h27m11,0h27m11,0h27m11,0h17" stroke="${c.sky}" stroke-width="8"/>
    ${paper('menu', c.cream)}${text(320, 180, '놀이 메뉴', 21)}
    ${apple(278, 213, 0.37)}${text(335, 219, '500', 21)}
    <rect x="268" y="243" width="20" height="26" rx="3" fill="${c.sky}"/>
    ${text(335, 263, '1,000', 20)}${text(320, 294, '차례차례', 18, c.teal)}
    ${paper('soap', c.mint)}${text(448, 194, '손 씻기', 25)}
    ${paper('burner', c.navy)}<circle cx="448" cy="280" r="51" fill="${c.charcoal}"/>
    <g fill="none" stroke="${c.steel}" stroke-width="4"><circle cx="448" cy="280" r="40"/><circle cx="448" cy="280" r="27"/><circle cx="448" cy="280" r="13"/></g>
    ${paper('toy', c.cream)}${text(64, 312, '장난감', 25)}
    ${paper('dishes', c.cream)}${text(192, 312, '그릇', 25)}
    ${paper('tidy', c.cream)}${text(64, 360, '정리해요', 23)}
    ${paper('dial', c.cream)}<circle cx="160" cy="360" r="25" fill="${c.teal}"/><path d="M160,360l10,-15" stroke="${c.ivory}" stroke-width="5" stroke-linecap="round"/>
    ${paper('recipe', c.cream)}${text(288, 344, '오늘의 요리', 25)}${bowl(289, 394, 0.83)}
    ${text(288, 448, '씻고 · 썰고 · 냠냠', 16)}
    ${paper('safe', c.cream)}${text(448, 472, '안전한', 22)}${text(448, 497, '놀이', 22)}
    ${paper('market', c.cream)}${apple(38, 451, 0.67)}${text(121, 449, '놀이', 25)}${text(121, 482, '마켓', 25)}
    </svg>`;
  return drawing(svg, 512, 512);
}

function rb(mat, x, y, z, w, h, d, radius = 0.007, options = {}) {
  return roundedBox(mat, x, y, z, w, h, d, radius, { ...fast, ...options });
}

function print(key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing);
  const [a, b, width, height] = rects[key];
  p.uvs = p.uvs.map((v, i) => (i % 2 ? b + 0.7 + v * (height - 1.4) : a + 0.7 + v * (width - 1.4)) / 512);
  return p;
}

const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
function putPart(material, positions, normals, uvs, indices) {
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const p = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(p);
  return p;
}

// A continuous low-poly bent tube: considerably cheaper than overlapping cylinders at each bend.
function tube(mat, path, r, sides = 8, ref = [1, 0, 0]) {
  const positions = [], normals = [], uvs = [], indices = [];
  path.forEach((p, i) => {
    const tangent = norm(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(0, i - 1)]));
    const a = norm(cross(tangent, ref)), b = norm(cross(tangent, a));
    for (let j = 0; j < sides; j++) {
      const theta = j / sides * Math.PI * 2;
      const n = a.map((v, k) => v * Math.cos(theta) + b[k] * Math.sin(theta));
      positions.push(...p.map((v, k) => v + n[k] * r)); normals.push(...n); uvs.push(j / sides, i / path.length);
    }
  });
  for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = i * sides + (j + 1) % sides, c = a + sides, d = b + sides;
    indices.push(a, b, d, a, d, c);
  }
  for (const end of [0, path.length - 1]) {
    const offset = positions.length / 3;
    const tangent = norm(end ? sub(path[end], path[end - 1]) : sub(path[0], path[1]));
    positions.push(...path[end]); normals.push(...tangent); uvs.push(0.5, 0.5);
    for (let j = 0; j < sides; j++) {
      positions.push(...positions.slice((end * sides + j) * 3, (end * sides + j + 1) * 3));
      normals.push(...tangent); uvs.push(j / sides, 0);
    }
    for (let j = 0; j < sides; j++) {
      const a = offset + 1 + j, b = offset + 1 + (j + 1) % sides;
      indices.push(...(end ? [offset, a, b] : [offset, b, a]));
    }
  }
  return putPart(mat, positions, normals, uvs, indices);
}

function screw(x, y, z, facing = '+z') {
  cylinder(M.metal, x, y, z, 0.005, 0.002, { axis: facing.includes('x') ? 'x' : 'z', seg: 6, res: 2 });
  if (facing === '+z' || facing === '-z') {
    box(M.dark, x, y, z + (facing === '+z' ? 0.0011 : -0.0011), 0.005, 0.0009, 0.0003);
  }
}

function handle(x, y, face, front, length, vertical = false) {
  const r = 0.0065, z = front - r;
  const path = []; // Path order follows the complete bow, from one mount to the other.
  for (const [u, dz] of [[-0.5, face + 0.003], [-0.48, z - 0.01], [-0.40, z], [0, z], [0.40, z], [0.48, z - 0.01], [0.5, face + 0.003]]) {
    path.push(vertical ? [x, y + u * length, dz] : [x + u * length, y, dz]);
  }
  tube(M.metal, path, r, 8, vertical ? [1, 0, 0] : [0, 1, 0]);
  for (const s of [-1, 1]) cylinder(M.metal, x + (vertical ? 0 : s * length / 2),
    y + (vertical ? s * length / 2 : 0), face + 0.0015, 0.010, 0.003, { axis: 'z', seg: 8, res: 2 });
}

function feet(width, back, front) {
  for (const x of [-width / 2 + 0.041, width / 2 - 0.041]) for (const z of [back + 0.043, front - 0.043]) {
    rb(M.dark, x, 0.006, z, 0.045, 0.012, 0.044, 0.004);
  }
}

function shop(variant) {
  const count = variant === 3 ? 3 : variant === 2 ? 2 : 1;
  // Same carcass, shelves, front doors, two rear uprights, and flat canopy as the original.
  rb(M.wood, -0.4875, 0.279, 0.0185, 0.025, 0.502, 0.50);
  rb(M.wood, 0.4875, 0.279, 0.0185, 0.025, 0.502, 0.50);
  box(M.wood, 0, 0.28, -0.219, 0.95, 0.50, 0.025, { uv: 0.7 });
  rb(M.cream, 0, 0.032, 0.0185, 1.0, 0.04, 0.50);
  for (const y of [0.265, 0.506]) rb(M.cream, 0, y, 0.0185, 0.95, 0.019, 0.50, 0.005);
  rb(M.oak, 0, 0.066, 0.271, 0.97, 0.019, 0.012, 0.004);
  const cell = 1.0 / count;
  for (let i = 0; i < count; i++) {
    const x = -0.5 + cell * (i + 0.5), width = cell - 0.025;
    box(M.oak, x, 0.265, 0.2785, width + 0.004, 0.505, 0.036, { uv: 0.7 });
    rb(M.paint, x, 0.265, 0.284, width, 0.493, 0.028, 0.009);
    handle(x + cell * 0.273, 0.265, 0.298, 0.3365, 0.151, true);
    for (const y of [0.105, 0.43]) {
      rb(M.metal, x - width / 2 + 0.01, y, 0.301, 0.014, 0.025, 0.006, 0.003);
    }
    print(i === 0 ? 'toy' : 'tidy', x - cell * 0.045, 0.445, 0.2985, Math.min(0.16, cell * 0.67), 0.045);
    if (i < count - 1) box(M.wood, x + cell / 2, 0.28, 0.015, 0.022, 0.47, 0.47, { uv: 0.7 });
  }
  const badgeWidth = Math.min(0.25, cell * 0.58);
  print('market', -0.5 + cell * 0.37, 0.258, 0.2986, badgeWidth, badgeWidth * 112 / 192);
  feet(1, -0.2315, 0.2685);
  rb(M.cream, 0, 0.555, 0.0185, 1.06, 0.050, 0.56, 0.018, { seg: 2, res: 0.55 });
  rb(M.oak, 0, 0.535, 0.019, 1.015, 0.012, 0.53, 0.005);
  for (const x of [-0.45, 0.45]) {
    rb(M.wood, x, 0.918, -0.1315, 0.040, 0.676, 0.040, 0.008);
    rb(M.oak, x, 0.604, -0.1315, 0.052, 0.049, 0.052, 0.008);
    screw(x, 0.615, -0.1045);
  }
  rb(M.paint, 0, 1.27, -0.0615, 1.05, 0.055, 0.55, 0.017, { seg: 2, res: 0.6 });
  rb(M.oak, 0, 1.2435, -0.0615, 1.018, 0.008, 0.518, 0.003);
  rb(M.cream, 0, 1.192, 0.139, 0.44, 0.102, 0.018, 0.014, { seg: 2 });
  print('shop', 0, 1.192, 0.1485, 0.413, 0.071);
  for (const x of [-0.174, 0.174]) rb(M.metal, x, 1.248, 0.139, 0.006, 0.028, 0.009, 0.002);
  rb(M.paint, 0, 1.251, 0.212, 0.999, 0.029, 0.004, 0.001);
  for (let i = 1; i < 9; i += 2) decal(M.cream, -0.444 + i * 0.111, 1.251, 0.2141,
    0.111, 0.027, '+z');
  // Low toy till, a printed display, receipt, and push buttons, all resting on the top.
  rb(M.paint, -0.30, 0.603, 0.020, 0.20, 0.046, 0.15, 0.014);
  rb(M.cream, -0.30, 0.654, -0.014, 0.165, 0.072, 0.055, 0.011);
  print('screen', -0.30, 0.656, 0.0141, 0.142, 0.052);
  for (let i = 0; i < 3; i++) rb([M.butter, M.peach, M.mint][i], -0.345 + i * 0.045, 0.634, 0.061,
    0.032, 0.012, 0.033, 0.005);
  print('receipt', -0.224, 0.627, 0.045, 0.037, 0.071, 'up');
  // Service bell and a small wooden menu stand.
  cylinder(M.oak, 0.031, 0.587, 0.078, 0.034, 0.014, { seg: 10, bevel: 0.003, res: 2 });
  cylinder(M.butter, 0.031, 0.602, 0.078, 0.025, 0.020, { seg: 10, bevel: 0.004, res: 2 });
  cylinder(M.metal, 0.031, 0.617, 0.078, 0.008, 0.009, { seg: 8, res: 2 });
  rb(M.oak, 0.314, 0.587, -0.018, 0.155, 0.014, 0.068, 0.005);
  rb(M.wood, 0.314, 0.675, -0.018, 0.122, 0.169, 0.014, 0.007);
  print('menu', 0.314, 0.675, -0.0105, 0.108, 0.151);
  // Rear joinery stays visible instead of adding a second front.
  for (const x of [-0.454, 0.454]) for (const y of [0.104, 0.459]) screw(x, y, -0.2325, '-z');
  print('tidy', 0, 0.43, -0.2326, 0.16, 0.047, '-z');
  for (const s of [-1, 1]) {
    rb(M.cream, s * 0.501, 0.265, 0.018, 0.003, 0.013, 0.46, 0.001);
    screw(s * 0.502, 0.455, 0.18, s > 0 ? '+x' : '-x');
  }
}

function roundRect(w, d, r, y, z) {
  const result = [];
  for (let corner = 0; corner < 4; corner++) {
    const a0 = corner * Math.PI / 2;
    const x = (corner === 0 || corner === 3 ? 1 : -1) * (w / 2 - r);
    const c = (corner < 2 ? 1 : -1) * (d / 2 - r);
    for (let j = 0; j <= 3; j++) {
      const a = a0 + j / 3 * Math.PI / 2;
      result.push([x + r * Math.cos(a), y, z + c + r * Math.sin(a)]);
    }
  }
  return result;
}

function sink() {
  const outer = roundRect(0.485, 0.365, 0.036, 0.552, -0.036);
  const inner = roundRect(0.441, 0.321, 0.028, 0.552, -0.036);
  const bottom = roundRect(0.371, 0.251, 0.028, 0.396, -0.036);
  const positions = [], normals = [], uvs = [], indices = [];
  function quad(points, desired) {
    let n = norm(cross(sub(points[1], points[0]), sub(points[2], points[0])));
    if (n.reduce((sum, v, k) => sum + v * desired[k], 0) < 0) points = [...points].reverse();
    n = norm(cross(sub(points[1], points[0]), sub(points[2], points[0])));
    const base = positions.length / 3;
    points.forEach(p => { positions.push(...p); normals.push(...n); uvs.push(p[0], p[2]); });
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    quad([outer[i], outer[j], inner[j], inner[i]], [0, 1, 0]);
    const a = inner[i], b = inner[j];
    quad([a, b, bottom[j], bottom[i]], [-(a[0] + b[0]) / 2, 0.1, -((a[2] + b[2]) / 2 + 0.036)]);
  }
  putPart(M.metal, positions, normals, uvs, indices);
  rb(M.metal, 0, 0.393, -0.036, 0.371, 0.008, 0.251, 0.025);
  cylinder(M.dark, 0, 0.398, -0.046, 0.019, 0.002, { seg: 10, res: 2 });
  cylinder(M.metal, 0, 0.3995, -0.046, 0.013, 0.001, { seg: 8, res: 2 });
}

function kitchen(variant) {
  const count = variant === 3 ? 4 : variant === 2 ? 3 : 2;
  const switches = variant === 3 ? 3 : variant === 2 ? 2 : 1;
  rb(M.wood, -0.461, 0.281, -0.036, 0.028, 0.538, 0.50, 0.009);
  rb(M.wood, 0.461, 0.281, -0.036, 0.028, 0.538, 0.50, 0.009);
  box(M.wood, 0, 0.281, -0.272, 0.894, 0.538, 0.028, { uv: 0.7 });
  rb(M.cream, 0, 0.034, -0.036, 0.91, 0.044, 0.47, 0.008);
  rb(M.cream, 0, 0.073, 0.208, 0.925, 0.024, 0.014, 0.004);
  feet(0.95, -0.286, 0.214);
  // Four real worktop sections leave the same central basin opening as the original.
  for (const x of [-0.359, 0.359]) rb(M.cream, x, 0.5325, -0.036, 0.232, 0.035, 0.50, 0.012);
  rb(M.cream, 0, 0.5325, -0.255, 0.486, 0.035, 0.062, 0.012);
  rb(M.cream, 0, 0.5325, 0.184, 0.486, 0.035, 0.060, 0.012);
  const cell = 0.95 / count;
  for (let i = 0; i < count; i++) {
    const x = -0.475 + (i + 0.5) * cell, width = cell - 0.022;
    box(M.oak, x, 0.340, 0.2285, width + 0.002, 0.59, 0.029, { uv: 0.7 });
    rb(M.paint, x, 0.340, 0.232, width - 0.008, 0.576, 0.024, 0.010);
    handle(x, 0.340, 0.244, 0.286, Math.min(0.136, width * 0.62));
    print(i === 0 ? 'dishes' : 'tidy', x, 0.535, 0.2445, Math.min(0.135, width * 0.70), 0.040);
    for (const y of [0.15, 0.55]) cylinder(M.metal, x - width / 2 + 0.009, y, 0.247,
      0.004, 0.022, { axis: 'y', seg: 6, res: 2 });
  }
  sink();
  // Safe rounded bent spout, retaining its central position and original height.
  cylinder(M.metal, 0, 0.561, -0.211, 0.024, 0.022, { seg: 10, res: 2 });
  tube(M.metal, [[0, 0.562, -0.211], [0, 0.757, -0.211], [0, 0.778, -0.204],
    [0, 0.782, -0.184], [0, 0.782, -0.055], [0, 0.772, -0.037], [0, 0.745, -0.037]], 0.012, 8);
  for (let i = 0; i < switches; i++) {
    cylinder(M.metal, 0.11 + i * 0.04, 0.564, -0.211, 0.015, 0.028, { seg: 8, res: 2 });
    rb(i % 2 ? M.peach : M.mint, 0.11 + i * 0.04, 0.582, -0.203, 0.012, 0.012, 0.038, 0.005);
  }
  // Original left-hand row of burners: two, four, or three.
  const burners = switches + 1;
  rb(M.metal, -0.37, 0.555, -0.111 + (burners - 2) * 0.045, 0.108, 0.012, burners * 0.09 + 0.008, 0.012);
  for (let i = 0; i < burners; i++) {
    const z = -0.156 + i * 0.09;
    cylinder(M.dark, -0.37, 0.564, z, 0.039, 0.006, { seg: 10, res: 2 });
    print('burner', -0.37, 0.5675, z, 0.070, 0.070, 'up');
  }
  rb(M.wood, 0, 0.800, -0.256, 0.930, 0.430, 0.055, 0.013, { seg: 2, res: 0.6 });
  rb(M.tile, 0, 0.800, -0.224, 0.850, 0.350, 0.018, 0.008);
  rb(M.oak, 0, 0.600, -0.191, 0.850, 0.035, 0.140, 0.008);
  print('kitchen', 0.18, 0.942, -0.2145, 0.300, 0.058);
  print('recipe', 0.23, 0.773, -0.2142, 0.222, 0.176);
  // Keep the original small left ledge switches; add a rail, folded tea towel, and spoon.
  for (let i = 0; i < switches; i++) {
    rb(M.cream, -0.2975 + i * 0.07, 0.636, -0.194, 0.045, 0.018, 0.020, 0.004);
    print('dial', -0.2975 + i * 0.07, 0.646, -0.194, 0.028, 0.028, 'up');
  }
  tube(M.metal, [[-0.378, 0.831, -0.207], [-0.378, 0.831, -0.180], [-0.153, 0.831, -0.180],
    [-0.153, 0.831, -0.207]], 0.006, 6, [0, 1, 0]);
  rb(M.cloth, -0.309, 0.748, -0.173, 0.105, 0.168, 0.012, 0.008);
  for (const x of [-0.347, -0.334]) box(M.mint, x, 0.746, -0.1665, 0.004, 0.150, 0.001);
  for (const y of [0.673, 0.681]) decal(M.mint, -0.309, y, -0.1663, 0.093, 0.002, '+z');
  rb(M.oak, -0.186, 0.757, -0.174, 0.012, 0.136, 0.012, 0.005);
  rb(M.oak, -0.186, 0.699, -0.174, 0.035, 0.050, 0.010, 0.004);
  // Soap sits on the right of the basin, inside the catalog footprint.
  rb(M.mint, 0.352, 0.600, -0.175, 0.065, 0.099, 0.058, 0.013);
  rb(M.metal, 0.352, 0.659, -0.175, 0.017, 0.021, 0.017, 0.004);
  rb(M.cream, 0.363, 0.672, -0.175, 0.044, 0.010, 0.017, 0.004);
  print('soap', 0.352, 0.605, -0.1455, 0.055, 0.027);
  rb(M.butter, 0.353, 0.5625, 0.089, 0.065, 0.025, 0.046, 0.009);
  decal(M.mint, 0.353, 0.558, 0.1121, 0.049, 0.007, '+z');
  for (const x of [-0.408, 0.408]) for (const y of [0.640, 0.963]) screw(x, y, -0.2846, '-z');
  print('safe', 0.27, 0.712, -0.2847, 0.126, 0.067, '-z');
  for (const x of [-0.419, 0.419]) screw(x, 0.115, -0.2846, '-z');
}

export default async function make(row) {
  const variant = Number(row.short.match(/-(\d{3})-v\d+$/)?.[1] || 1);
  const accent = variant === 3 ? P.blush : variant === 2 ? P.sage : P.sky;
  const isKitchen = row.short.includes('play-kitchen');
  if (isKitchen) kitchen(variant); else shop(variant);
  const scales = isKitchen ? [row.w / 0.95, row.h / 1.015, row.d / 0.572] : [row.w / 1.06, row.h / 1.2975, row.d / 0.673];
  for (const p of allParts()) {
    p.positions = p.positions.map((v, i) => v * scales[i % 3]);
    p.normals = p.normals.reduce((out, _, i, a) => {
      if (i % 3 === 0) out.push(...norm([a[i] / scales[0], a[i + 1] / scales[1], a[i + 2] / scales[2]]));
      return out;
    }, []);
    p.box = { min: p.box.min.map((v, i) => v * scales[i]), max: p.box.max.map((v, i) => v * scales[i]) };
  }
  return {
    materials: [
      { name: 'Warm pine plywood / subtle grain', texture: 0, color: ratio(WOODS.pine.base, WOODS.birch.base) },
      { name: 'Oak edge banding', texture: 0, color: ratio(WOODS.oak.base, WOODS.birch.base) },
      painted('Original variant lacquer', accent), painted('Warm cream laminate', P.cream),
      { name: 'Brushed teal hardware', texture: 2, color: ratio(P.teal, P.steel) },
      painted('Rubber and recesses', P.charcoal), painted('Peach play button', P.peach),
      painted('Butter play button', P.butter), painted('Mint play detail', P.mint),
      painted('Navy printed trim', P.navy), { name: 'Shared Korean print atlas', texture: 3 },
      { name: 'Woven tea towel', texture: 4 },
      { name: 'Variant ceramic tiles', texture: 5, color: ratio(accent, P.ivory) },
      painted('Ivory plastic', P.ivory),
    ],
    textures: [await woodTexture({ ...WOODS.birch, grain: WOODS.birch.grain * 0.55 }, { size: 256, seed: 54, marks: true }),
      await paintTexture(P.ivory, { size: 128, seed: 54, chips: 0.999, under: P.sand }),
      await metalTexture(P.steel, { size: 64, seed: 54 }), await printAtlas(),
      await fabricTexture(P.cream, { size: 64, seed: 54 }),
      await tileTexture(P.ivory, { size: 128, count: 4, grout: P.sand, seed: 54 })],
    bake: { strength: 0.38, far: 0.23 },
  };
}

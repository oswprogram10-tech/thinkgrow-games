// C13 repair shops: retain the original hipped A roofs, the B roof terraces and offset gabled rooms,
// the wraparound B canopies, the window layout and the small work counter left of each entrance.
// Every dimension is in metres. The narrow glazed entry returns meet the catalog entrance exactly.
import { allParts, box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE as P, woodTexture, roofTexture, drawing } from '../../style.mjs';

const linear = (c) => [...c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), 1];
const css = (c) => `rgb(${c.join(',')})`;
const GLASS = [0.3467040658, 0.6239603758, 0.5583403707, 1];
const GLASS_CSS = '#9fcfc5';
const FONT = 'WenQuanYi Zen Hei';

function registry() {
  const materials = [], id = {};
  const color = (key, c) => { id[key] = materials.push({ name: key, color: linear(c) }) - 1; };
  const texture = (key, index, color) => { id[key] = materials.push({ name: key, texture: index, ...(color ? { color } : {}) }) - 1; };
  return { materials, id, color, texture };
}

// Five deterministic textures are shared by all four models. Walls and glass have no noise.
async function sharedTextures() {
  const chair = `<g fill="none" stroke="${css(P.teal)}" stroke-width="7" stroke-linejoin="round"><path d="M27 83V33H64V83M23 66H73M29 83V108M67 83V108"/><path d="M30 45H62M30 55H62" stroke-width="4"/></g>`;
  const umbrella = `<g stroke="${css(P.navy)}" stroke-width="5" stroke-linecap="round" fill="${css(P.butter)}"><path d="M14 68Q47 2 81 68Q70 57 59 68Q47 55 36 68Q25 56 14 68Z"/><path d="M47 35V97Q47 117 63 103" fill="none"/></g>`;
  const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${[0, 1].map((i) => `<g transform="translate(0 ${i * 128})"><rect width="512" height="128" fill="${css(P.ivory)}"/><path d="M100 20V108" stroke="${css(P.sand)}" stroke-width="2"/>${i ? umbrella : chair}<text x="304" y="72" font-family="${FONT}" font-size="57" font-weight="bold" text-anchor="middle" fill="${css(P.charcoal)}">${i ? '우산수리점' : '가구수선점'}</text><text x="304" y="106" font-family="${FONT}" font-size="21" text-anchor="middle" fill="${css(P.teal)}">${i ? '우산 · 양산 · 살대 교체' : '의자 · 원목가구 · 생활수선'}</text></g>`).join('')}</svg>`;
  const labels = [
    ['영업중', '10:00 ~ 18:00'], ['수선 접수', '의자 · 원목가구'], ['우산 수리', '살대 · 손잡이'],
    ['12-3', '우리 동네'], ['12-4', '우리 동네'], ['14-1', '우리 동네'], ['14-2', '우리 동네'], ['분리수거', '깨끗한 골목'],
  ];
  const labelSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${labels.map(([title, sub], i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 64})"><rect width="128" height="64" fill="${css(i === 0 ? P.teal : P.ivory)}"/><rect x="3" y="3" width="122" height="58" rx="5" fill="none" stroke="${css(P.brass)}" stroke-width="2"/><text x="64" y="31" text-anchor="middle" font-family="${FONT}" font-size="${i >= 3 && i <= 6 ? 29 : 25}" fill="${css(i === 0 ? P.ivory : P.charcoal)}">${title}</text><text x="64" y="51" text-anchor="middle" font-family="${FONT}" font-size="12" fill="${css(i === 0 ? P.ivory : P.teal)}">${sub}</text></g>`).join('')}</svg>`;
  // Flat mint panes with silhouettes of the shop's work behind the glass; no reflected streaks.
  const windowSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <defs><clipPath id="p"><rect width="128" height="128"/></clipPath></defs>
    <g clip-path="url(#p)"><rect width="128" height="128" fill="${GLASS_CSS}"/>
      <path d="M9 14H119M10 95H119" stroke="${css(P.cream)}" stroke-width="4"/>
      <g stroke="${css(P.clay)}" stroke-width="5" fill="${css(P.butter)}"><path d="M22 84V47H49V84M20 76H54M24 83V106M48 83V106"/><path d="M76 86V35H104V86M73 76H109M79 85V106M103 85V106"/></g>
      <rect x="8" y="108" width="112" height="10" fill="${css(P.sand)}"/>
    </g>
    <g transform="translate(128 0)" clip-path="url(#p)"><rect width="128" height="128" fill="${GLASS_CSS}"/>
      <path d="M10 23H118M12 111H116" stroke="${css(P.cream)}" stroke-width="4"/>
      ${[28, 64, 101].map((x, i) => `<path d="M${x} 41V99Q${x} 111 ${x + 10} 102" fill="none" stroke="${css(P.navy)}" stroke-width="3"/><path d="M${x - 10} 47Q${x} 30 ${x + 10} 47L${x + 6} 88H${x - 6}Z" fill="${css([P.butter, P.peach, P.lilac][i])}"/>`).join('')}
    </g>
    <g transform="translate(0 128)" clip-path="url(#p)"><rect width="128" height="128" fill="${GLASS_CSS}"/>
      <path d="M6 8H28V121H6M100 8H122V121H100" fill="${css(P.ivory)}"/>
      <path d="M10 10V117M17 10V117M111 10V117M118 10V117" stroke="${css(P.sand)}" stroke-width="2"/>
      <path d="M66 96V54M65 78Q33 55 39 46Q68 48 66 78M66 68Q92 37 100 48Q91 75 66 68" stroke="${css(P.teal)}" stroke-width="3" fill="${css(P.sage)}"/>
      <path d="M50 97H81L77 119H55Z" fill="${css(P.clay)}"/>
    </g>
    <g transform="translate(128 128)" clip-path="url(#p)"><rect width="128" height="128" fill="${GLASS_CSS}"/>
      <path d="M8 44H119M8 91H119" stroke="${css(P.sand)}" stroke-width="6"/>
      ${[0, 1, 2, 3].map((i) => `<rect x="${15 + i * 25}" y="${i % 2 ? 61 : 57}" width="17" height="31" rx="2" fill="${css([P.cream, P.peach, P.butter, P.lilac][i])}"/>`).join('')}
      <path d="M23 20H99M34 19V35M55 19V38M78 19V33M96 19V36" stroke="${css(P.navy)}" stroke-width="4"/>
    </g></svg>`;
  return [
    await woodTexture('oak', { size: 256, marks: false, seed: 70 }),
    await roofTexture(P.white, { size: 256, rows: 8, seed: 70 }),
    await drawing(signs, 512, 256), await drawing(windowSvg, 256, 256), await drawing(labelSvg, 256, 256),
  ];
}

function cell(mat, x, y, z, w, h, facing, i, cols, rows) {
  const p = decal(mat, x, y, z, w, h, facing), u = i % cols / cols, v = Math.floor(i / cols) / rows;
  p.uvs = [u, v + 1 / rows, u + 1 / cols, v + 1 / rows, u + 1 / cols, v, u, v];
  return p;
}

function face(mat, vertices, uv = 1) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((w, i) => w - a[i]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...cross), n = cross.map((q) => q / len);
  const p = {
    material: mat, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap((p) => [p[0] / uv, (Math.abs(n[1]) > 0.2 ? p[2] : p[1]) / uv]),
    indices: vertices.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2],
    box: { min: [0, 1, 2].map((k) => Math.min(...vertices.map((q) => q[k]))), max: [0, 1, 2].map((k) => Math.max(...vertices.map((q) => q[k]))) },
  };
  allParts().push(p); return p;
}

function hipRoof(m, cx, cz, w, d) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const a = [x0, 2.63, z0], b = [x1, 2.63, z0], c = [x1, 2.63, z1], e = [x0, 2.63, z1];
  const l = [cx - w / 4, 3.33, cz], r = [cx + w / 4, 3.33, cz];
  face(m, [a, l, r, b], 1.8); face(m, [e, c, r, l], 1.8);
  face(m, [a, e, l], 1.8); face(m, [b, r, c], 1.8);
  for (const z of [z0, z1]) box(m, cx, 2.63, z, w, 0.12, 0.10);
  for (const x of [x0, x1]) box(m, x, 2.63, cz, 0.10, 0.12, d);
}

function frontWindow(M, x, y, z, w, h, content) {
  box(M.glass, x, y, z + 0.102, w, h, 0.012);
  if (content !== undefined) cell(M.display, x, y, z + 0.110, w - 0.008, h - 0.008, '+z', content, 2, 2);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * (w / 2 + 0.0325), y, z + 0.096, 0.065, h + 0.13, 0.075);
    box(M.trim, x, y + s * (h / 2 + 0.0325), z + 0.096, w, 0.065, 0.075);
  }
  box(M.trim, x, y, z + 0.121, 0.035, h, 0.024);
  box(M.trim, x, y - 0.0475, z + 0.121, w, 0.035, 0.024);
  box(M.trim, x, y - h / 2 - 0.07, z + 0.095, w + 0.22, 0.07, 0.19);
}

function sideWindow(M, x, y, z, w, h, content) {
  const start = allParts().length;
  frontWindow(M, 0, y, 0, w, h, content);
  for (const p of allParts().slice(start)) transform(p, { rotY: 90, move: [x, 0, z] });
}

function plant(M, x, y, z, size = 1, flowers = false) {
  const r = 0.14 * size, h = 0.25 * size;
  cylinder(M.pot, x, y + h / 2, z, r, h, { seg: 8, res: 10 });
  cylinder(M.soil, x, y + h + 0.002, z, r * 0.85, 0.012, { seg: 8, res: 10 });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, xx = x + Math.cos(a) * r * 0.45, zz = z + Math.sin(a) * r * 0.45;
    box(M.green, xx, y + h + 0.12 * size, zz, 0.022 * size, 0.25 * size, 0.022 * size);
    const leaf = box(M.leaf, xx, y + h + 0.18 * size, zz, 0.15 * size, 0.05 * size, 0.075 * size);
    transform(leaf, { rotY: i * 90, rotZ: i % 2 ? 30 : -30, about: [xx, y + h + 0.18 * size, zz] });
    if (flowers) box(i % 2 ? M.flower : M.yellow, xx, y + h + 0.26 * size, zz, 0.075 * size, 0.06 * size, 0.07 * size);
  }
}

function chair(M, x, z) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.wood, x + sx * 0.15, 0.215, z + sz * 0.14, 0.042, 0.43, 0.042);
  roundedBox(M.wood, x, 0.445, z, 0.39, 0.05, 0.37, 0.012, { seg: 1, res: 10, uv: 1 });
  for (const sx of [-1, 1]) box(M.wood, x + sx * 0.15, 0.68, z - 0.14, 0.04, 0.46, 0.04);
  for (const y of [0.69, 0.83]) box(M.accent, x, y, z - 0.14, 0.34, 0.075, 0.045);
  box(M.wood, x, 0.20, z + 0.14, 0.32, 0.035, 0.035);
}

function umbrella(M, x, y, z, radius = 0.32) {
  const base = 0.81, tip = y + 0.18;
  cylinder(M.brass, x, (tip + base) / 2, z, 0.012, tip - base, { seg: 8, res: 10 });
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, b = (i + 1) * Math.PI / 4;
    face(i % 2 ? M.yellow : M.flower, [[x, y + 0.17, z], [x + Math.cos(b) * radius, y, z + Math.sin(b) * radius], [x + Math.cos(a) * radius, y, z + Math.sin(a) * radius]]);
  }
  cylinder(M.brass, x, y + 0.185, z, 0.018, 0.05, { seg: 8, res: 10 });
}

function workCounter(M, G, furniture) {
  const x = G.cx - G.w * 0.32, z = G.front + 0.58;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.wood, x + sx * 0.43, 0.055, z + sz * 0.17, 0.075, 0.11, 0.075);
  box(M.wood, x, 0.43, z, 1.0, 0.66, 0.45, { uv: 1.2 });
  roundedBox(M.wood, x, 0.785, z, 1.02, 0.05, 0.48, 0.012, { seg: 1, res: 10, uv: 1.2 });
  for (const dx of [-0.25, 0.25]) {
    box(M.accent, x + dx, 0.57, z + 0.233, 0.44, 0.24, 0.016);
    box(M.brass, x + dx, 0.60, z + 0.256, 0.15, 0.018, 0.03);
  }
  cell(M.labels, x, 0.33, z + 0.231, 0.65, 0.26, '+z', furniture ? 1 : 2, 2, 4);
  if (furniture) {
    chair(M, G.cx - G.w / 2 + 0.23, G.front + 0.55);
    box(M.metal, x + 0.27, 0.865, z - 0.05, 0.20, 0.11, 0.12);
    box(M.dark, x + 0.27, 0.923, z - 0.05, 0.14, 0.018, 0.14);
    box(M.wood, x - 0.20, 0.84, z + 0.02, 0.30, 0.04, 0.20);
  } else {
    umbrella(M, x, 1.22, z - 0.02);
    const bx = G.cx - G.w / 2 + 0.25, bz = G.front + 0.53;
    cylinder(M.accent, bx, 0.22, bz, 0.135, 0.44, { seg: 8, res: 10 });
    cylinder(M.dark, bx, 0.445, bz, 0.112, 0.014, { seg: 8, res: 10 });
    for (let i = 0; i < 3; i++) {
      const ux = bx + (i - 1) * 0.065;
      const folded = box([M.yellow, M.flower, M.accent][i], ux, 0.68, bz, 0.055, 0.46, 0.06);
      transform(folded, { rotZ: (i - 1) * 8, about: [ux, 0.47, bz] });
      box(M.brass, ux, 0.96, bz, 0.013, 0.16, 0.013);
      box(M.brass, ux + 0.025, 1.045, bz, 0.063, 0.018, 0.018);
    }
  }
}

function entrance(M, G, row, number) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C13 entrances must face +z');
  // A short storm porch under the existing canopy reaches the catalog door without moving the main facade.
  const length = z - G.front, mid = (z + G.front) / 2;
  for (const s of [-1, 1]) {
    box(M.trim, x + s * 0.44, 0.18, mid, 0.065, 0.08, length);
    box(M.trim, x + s * 0.44, 1.875, mid, 0.065, 0.075, length);
    box(M.glass, x + s * 0.44, 1.03, mid, 0.012, 1.62, length - 0.04);
    box(M.trim, x + s * 0.4075, 1.02, z - 0.023, 0.065, 1.76, 0.075);
  }
  box(M.trim, x, 1.875, z - 0.023, 0.75, 0.075, 0.075);
  box(M.accent, x, 1.015, z - 0.025, 0.72, 1.75, 0.05);
  box(M.glass, x, 1.245, z + 0.005, 0.55, 1.08, 0.010);
  for (const dx of [-0.15, 0.15]) box(M.wood, x + dx, 0.40, z + 0.009, 0.020, 0.35, 0.012);
  for (const y of [0.92, 1.10]) box(M.brass, x + 0.255, y, z + 0.025, 0.024, 0.025, 0.05);
  box(M.brass, x + 0.255, 1.01, z + 0.054, 0.025, 0.22, 0.018);
  cell(M.labels, x - 0.03, 1.27, z + 0.012, 0.37, 0.185, '+z', 0, 2, 4);
  box(M.stone, x, 0.04, z + 0.10, 0.94, 0.08, 0.28);
  box(M.trim, x, 0.11, z - 0.02, 0.84, 0.06, 0.30);
  box(M.dark, x, 0.144, z - 0.06, 0.57, 0.009, 0.18);
  const lx = x - 0.44;
  box(M.dark, lx, 1.69, z + 0.025, 0.12, 0.20, 0.055);
  box(M.light, lx, 1.69, z + 0.060, 0.085, 0.14, 0.025);
  box(M.accent, lx, 1.805, z + 0.055, 0.16, 0.035, 0.13);
  box(M.accent, x + 0.62, 1.55, G.front + 0.025, 0.26, 0.19, 0.05);
  cell(M.labels, x + 0.62, 1.55, G.front + 0.052, 0.24, 0.17, '+z', number, 2, 4);
}

function canopyAndSign(M, G, row, furniture, B) {
  const back = G.front - 0.02, front = row.d / 2 - (B ? 0 : 0.015);
  const width = G.w + (B ? 0.45 : 0.20), depth = front - back, y = B ? 2.215 : 2.015;
  box(M.awning, G.cx, y, (front + back) / 2, width, 0.13, depth);
  const count = Math.floor(width / 0.42);
  for (let i = 0; i < count; i++) {
    const x = G.cx - width / 2 + 0.15 + i * (width - 0.30) / (count - 1);
    box(M.trim, x, y + 0.068, (front + back) / 2, 0.15, 0.006, depth - 0.025);
  }
  const edge = front - (B ? 0.019 : 0.004);
  box(M.awning, G.cx, y - 0.105, edge, width, 0.08, 0.03);
  for (let i = 0; i < count; i++) {
    const x = G.cx - width / 2 + 0.15 + i * (width - 0.30) / (count - 1);
    box(M.trim, x, y - 0.105, edge + 0.017, 0.15, 0.08, 0.004);
  }
  if (B) {
    for (const s of [-1, 1]) box(M.wood, G.cx + s * (G.w / 2 + 0.125), 1.075, front - 0.10, 0.10, 2.15, 0.10);
    const sideX = G.cx + G.w / 2 + 0.20;
    box(M.awning, sideX, y, G.cz, 0.65, 0.13, G.d + 0.25);
    for (let i = 0; i < 7; i++) box(M.trim, sideX, y + 0.068, G.cz - G.d / 2 + 0.12 + i * (G.d - 0.24) / 6, 0.63, 0.006, 0.15);
  }
  const sy = B ? 2.705 : 2.545, sz = G.front + 0.395;
  for (const x of [-0.64, 0.64]) box(M.dark, G.cx + x, sy, G.front + 0.19, 0.045, 0.10, 0.38);
  roundedBox(M.accent, G.cx, sy, sz, 2.28, 0.71, 0.09, 0.035, { seg: 1, res: 10 });
  cell(M.sign, G.cx, sy, sz + 0.047, 2.15, 0.57, '+z', furniture ? 0 : 1, 1, 2);
}

function rearAndUtilities(M, G, B) {
  const back = G.cz - G.d / 2, right = G.cx + G.w / 2;
  const x = G.cx - G.w * 0.29;
  box(M.accent, x, 0.905, back - 0.095, 0.65, 1.45, 0.06);
  for (const s of [-1, 1]) box(M.trim, x + s * 0.365, 0.965, back - 0.04, 0.08, 1.57, 0.08);
  box(M.trim, x, 1.71, back - 0.04, 0.65, 0.08, 0.08);
  for (const dx of [-0.19, 0, 0.19]) box(M.wood, x + dx, 0.92, back - 0.13, 0.018, 1.22, 0.012);
  box(M.brass, x - 0.21, 0.93, back - 0.15, 0.025, 0.05, 0.03);
  box(M.stone, x, 0.05, back - 0.12, 0.88, 0.10, 0.24);
  // Rainwater pipes meet the original roof edge with a short horizontal elbow and wall clips.
  const top = B ? 4.15 : 2.59;
  for (const px of [G.cx - G.w / 2 + 0.15, right - 0.15]) {
    cylinder(M.metal, px, (top + 0.12) / 2, back - 0.065, 0.028, top - 0.12, { seg: 8, res: 10 });
    box(M.metal, px, top, back - 0.15, 0.06, 0.07, 0.20);
    for (const y of [0.35, top - 0.42]) box(M.accent, px, y, back - 0.035, 0.085, 0.038, 0.07);
  }
  const ay = B ? 2.83 : 2.16;
  box(M.trim, right + 0.11, ay, G.cz, 0.22, 0.44, 0.64);
  for (const z of [G.cz - 0.24, G.cz + 0.24]) box(M.metal, right + 0.10, ay - 0.255, z, 0.20, 0.07, 0.045);
  cylinder(M.metal, right + 0.229, ay, G.cz - 0.10, 0.15, 0.014, { axis: 'x', seg: 12, res: 10 });
  for (const y of [-0.08, 0, 0.08]) box(M.dark, right + 0.240, ay + y, G.cz - 0.10, 0.008, 0.012, 0.24);
  for (const z of [0.12, 0.18, 0.24]) box(M.metal, right + 0.227, ay, G.cz + z, 0.012, 0.24, 0.018);
  // A small back-wall louvre and a bin keep the rear useful as well.
  box(M.accent, G.cx + 0.30, G.top - 0.46, back - 0.020, 0.85, 0.25, 0.04);
  for (const y of [-0.065, 0, 0.065]) box(M.dark, G.cx + 0.30, G.top - 0.46 + y, back - 0.046, 0.70, 0.018, 0.012);
  const bx = G.cx + G.w * 0.22;
  cylinder(M.accent, bx, 0.25, back - 0.115, 0.115, 0.50, { seg: 8, res: 10 });
  box(M.dark, bx, 0.515, back - 0.115, 0.25, 0.04, 0.25);
  cell(M.labels, bx, 0.28, back - 0.233, 0.19, 0.095, '-z', 7, 2, 4);
  // Wall-side bench, within the roof footprint; all four feet rest on the ground.
  const lx = G.cx - G.w / 2;
  for (const z of [G.cz - 0.42, G.cz + 0.42]) for (const xx of [lx - 0.055, lx - 0.205]) box(M.metal, xx, 0.205, z, 0.035, 0.41, 0.045);
  for (const xx of [lx - 0.05, lx - 0.13, lx - 0.21]) box(M.wood, xx, 0.435, G.cz, 0.07, 0.05, 1.04);
  box(M.wood, lx - 0.025, 0.64, G.cz, 0.035, 0.25, 1.04);
}

function windowPlanter(M, x, y, z, w, flowers) {
  // The two L brackets run from the wall to the box, immediately below the sill.
  for (const s of [-1, 1]) {
    box(M.metal, x + s * w * 0.35, y - 0.075, z + 0.115, 0.035, 0.035, 0.23);
    box(M.metal, x + s * w * 0.35, y + 0.005, z + 0.018, 0.035, 0.16, 0.035);
  }
  box(M.wood, x, y, z + 0.18, w, 0.16, 0.19, { uv: 1.1 });
  box(M.soil, x, y + 0.085, z + 0.18, w - 0.05, 0.015, 0.14);
  for (let i = 0; i < 5; i++) {
    const px = x - w * 0.38 + i * w * 0.19;
    box(M.green, px, y + 0.16, z + 0.18, 0.018, 0.15, 0.018);
    const leaf = box(M.leaf, px, y + 0.20 + (i % 2) * 0.025, z + 0.18, 0.115, 0.07, 0.09);
    transform(leaf, { rotZ: i % 2 ? 25 : -25, about: [px, y + 0.20 + (i % 2) * 0.025, z + 0.18] });
    if (flowers) box(i % 2 ? M.flower : M.yellow, px, y + 0.255, z + 0.18, 0.065, 0.055, 0.06);
  }
}

function shopSideDetails(M, G, furniture, B) {
  const start = allParts().length;
  // A small board over the existing wall-side bench, made in a local +z frame then turned to the left wall.
  box(M.wood, 0, 1.48, 0.025, 0.87, 0.62, 0.05, { uv: 1.2 });
  box(M.trim, 0, 1.48, 0.055, 0.78, 0.53, 0.01);
  if (furniture) {
    box(M.accent, -0.23, 1.44, 0.074, 0.035, 0.30, 0.026);
    box(M.metal, -0.23, 1.60, 0.079, 0.18, 0.065, 0.036);
    box(M.wood, 0.04, 1.50, 0.077, 0.055, 0.28, 0.026);
    box(M.metal, 0.04, 1.36, 0.081, 0.070, 0.11, 0.035);
    const saw = box(M.metal, 0.24, 1.46, 0.079, 0.075, 0.27, 0.028);
    transform(saw, { rotZ: -14, about: [0.24, 1.46, 0.079] });
    box(M.accent, 0.28, 1.63, 0.083, 0.12, 0.07, 0.036);
  } else {
    box(M.brass, 0, 1.69, 0.075, 0.64, 0.025, 0.035);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.235;
      box(M.brass, x, 1.60, 0.09, 0.018, 0.17, 0.018);
      box([M.yellow, M.flower, M.accent][i], x, 1.39, 0.092, 0.085, 0.30, 0.045);
      box(M.dark, x, 1.245, 0.094, 0.040, 0.045, 0.035);
    }
  }
  for (const p of allParts().slice(start)) transform(p, { rotY: -90, move: [G.cx - G.w / 2, 0, G.cz] });
  if (B) {
    for (const dx of [-0.31, 0.30]) windowPlanter(M, G.cx + G.w * dx, 3.045, G.front, G.w * 0.16, !furniture);
  } else {
    windowPlanter(M, G.cx + G.w * 0.30, 0.41, G.front, G.w * 0.18, !furniture);
  }
}

function rooftop(M, G, row, B) {
  if (!B) {
    box(M.trim, G.cx, 2.61, G.cz, G.w + 0.40, 0.04, G.d + 0.40);
    hipRoof(M.roof, G.cx, G.cz, G.w + 0.40, G.d + 0.40);
    const z = G.cz - 0.65, y = 2.63 + 0.70 * (1 - 0.65 / ((G.d + 0.40) / 2));
    cylinder(M.metal, G.cx + 0.75, y + 0.055, z, 0.08, 0.16, { seg: 8, res: 10 });
    box(M.metal, G.cx + 0.75, y + 0.145, z, 0.23, 0.035, 0.23);
    return;
  }
  box(M.roof, G.cx, 4.195, G.cz, G.w + 0.40, 0.13, G.d + 0.40);
  for (const s of [-1, 1]) {
    box(M.wall, G.cx + s * (G.w / 2 + 0.20), 4.27, G.cz, 0.10, 0.28, G.d + 0.40);
    box(M.wall, G.cx, 4.27, G.cz + s * (G.d / 2 + 0.20), G.w + 0.40, 0.28, 0.10);
    box(M.trim, G.cx + s * (G.w / 2 + 0.20), 4.415, G.cz, 0.10, 0.01, G.d + 0.40);
    box(M.trim, G.cx, 4.415, G.cz + s * (G.d / 2 + 0.20), G.w + 0.40, 0.01, 0.10);
  }
  const rw = G.w * 0.36, rd = G.d * 0.55, rx = G.cx - G.w * 0.25, rz = G.cz - G.d * 0.20;
  box(M.stone, rx, 4.22, rz, rw + 0.15, 0.16, rd + 0.15);
  box(M.wall, rx, 4.625, rz, rw, 0.65, rd);
  prism(M.roof, M.roof, rx, 4.95, rz, rw + 0.40, rd + 0.40, 0.70, { ridge: 'x', slab: 0.08, uv: 1.8, res: 1 });
  cylinder(M.roof, rx, row.h - 0.05, rz, 0.05, rw + 0.40, { axis: 'x', seg: 12, res: 10 });
  for (const s of [-1, 1]) box(M.roof, rx, 4.90, rz + s * (rd / 2 + 0.20), rw + 0.40, 0.12, 0.09);
  const tx = G.cx + G.w * 0.25, tz = G.cz - 0.30;
  box(M.stone, tx, 4.30, tz, 0.58, 0.08, 0.58);
  cylinder(M.metal, tx, 4.62, tz, 0.26, 0.56, { seg: 12, res: 10 });
  for (const y of [4.38, 4.83]) cylinder(M.dark, tx, y, tz, 0.266, 0.025, { seg: 12, res: 10 });
  cylinder(M.metal, tx, 4.925, tz, 0.27, 0.05, { seg: 12, res: 10 });
  box(M.metal, tx + 0.29, 4.47, tz, 0.10, 0.055, 0.06);
}

async function make(row, furniture) {
  const B = row.short.includes('-b-'), R = registry();
  const wall = furniture ? (B ? P.peach : P.cream) : (B ? P.mint : P.sky);
  R.color('wall', wall); R.color('trim', P.ivory);
  R.color('accent', furniture ? (B ? P.navy : P.teal) : (B ? P.teal : P.navy));
  R.color('awning', furniture ? (B ? P.clay : P.sage) : (B ? P.lilac : P.butter));
  R.color('stone', P.sand); R.color('metal', P.steel); R.color('brass', P.brass); R.color('dark', P.charcoal);
  R.color('pot', P.clay); R.color('soil', P.charcoal); R.color('green', P.teal); R.color('leaf', P.sage);
  R.color('flower', P.blush); R.color('yellow', P.butter); R.color('light', P.butter);
  R.id.glass = R.materials.push({ name: 'Original flat mint glazing', color: GLASS }) - 1;
  R.texture('wood', 0); R.texture('roof', 1, [0.1221387759, 0.1778884232, 0.2015562505, 1]);
  R.texture('sign', 2); R.texture('display', 3); R.texture('labels', 4);
  const M = R.id;
  const G = { cx: B ? -0.1375 : 0, cz: B ? -0.5375 : -0.3225, w: row.w - (B ? 0.775 : 0.50), d: row.d - (B ? 1.575 : 1.145), top: B ? 4.13 : 2.63 };
  G.front = G.cz + G.d / 2;
  box(M.stone, G.cx, 0.09, G.cz, G.w + 0.15, 0.18, G.d + 0.15);
  box(M.wall, G.cx, (G.top + 0.18) / 2, G.cz, G.w, G.top - 0.18, G.d, { res: 0.9 });
  box(M.trim, G.cx, 0.30, G.front + 0.025, G.w, 0.20, 0.05);
  for (const s of [-1, 1]) box(M.trim, G.cx + s * (G.w / 2 - 0.045), (G.top + 0.18) / 2, G.front + 0.02, 0.09, G.top - 0.18, 0.04);
  for (const dx of [-0.31, 0.30]) frontWindow(M, G.cx + G.w * dx, 1.155, G.front, G.w * 0.24, 1.08, furniture ? 0 : 1);
  for (const dz of [-0.245, 0.245]) sideWindow(M, G.cx + G.w / 2, 1.14, G.cz + G.d * dz, 0.65, 0.85, 3);
  if (B) {
    for (const dx of [-0.31, 0, 0.30]) frontWindow(M, G.cx + G.w * dx, 3.555, G.front, G.w * 0.20, 0.62, 2);
    box(M.trim, G.cx, 2.41, G.front + 0.022, G.w, 0.10, 0.044);
  }
  rooftop(M, G, row, B);
  entrance(M, G, row, furniture ? (B ? 4 : 3) : (B ? 6 : 5));
  canopyAndSign(M, G, row, furniture, B);
  workCounter(M, G, furniture);
  plant(M, G.cx + G.w * 0.40, 0, G.front + 0.49, 1, !furniture);
  rearAndUtilities(M, G, B);
  shopSideDetails(M, G, furniture, B);
  return { materials: R.materials, textures: await sharedTextures(), bake: { strength: 0.15 } };
}

export const makeFurniture = (row) => make(row, true);
export const makeUmbrella = (row) => make(row, false);

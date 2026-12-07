// Neighbourhood ice rink: retain the original single barrel-vault hall and shallow entrance porch.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, brickTexture, paintTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map((v) => v * k / 255), 1];
const css = (c) => `rgb(${c.join(',')})`;
const round = { seg: 1, res: 20 };
const font = 'WenQuanYi Zen Hei';

function cell(mat, x, y, z, w, h, facing, rect) {
  const p = decal(mat, x, y, z, w, h, facing);
  const [u, v, du, dv] = rect.map((n) => n / 256);
  p.uvs = [u, v + dv, u + du, v + dv, u + du, v, u, v];
  return p;
}

function surface(material, quads) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (const { corners, normal, uv } of quads) {
    const base = positions.length / 3;
    corners.forEach((p, i) => { positions.push(...p); normals.push(...(Array.isArray(normal[0]) ? normal[i] : normal)); uvs.push(...uv[i]); });
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function foliage(material, cx, cy, cz, rx, ry, rz) {
  const positions = [], normals = [], uvs = [], indices = [], seg = 7, rings = 4;
  for (let j = 0; j <= rings; j++) {
    const a = j / rings * Math.PI;
    for (let i = 0; i <= seg; i++) {
      const b = i / seg * Math.PI * 2;
      const v = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)];
      positions.push(cx + v[0] * rx, cy + v[1] * ry, cz + v[2] * rz);
      const n = [v[0] / rx, v[1] / ry, v[2] / rz], len = Math.hypot(...n);
      normals.push(...n.map((k) => k / len));
      uvs.push(i / seg, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i;
    indices.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices, box: { min: [cx - rx, cy - ry, cz - rz], max: [cx + rx, cy + ry, cz + rz] } });
}

function barrel(roof, wall, trim, width, back, front) {
  const half = width / 2, count = 16;
  const height = (x) => 3.50 + 1.16 * (1 - (x / half) ** 2);
  const normal = (x) => {
    const slope = 2 * 1.16 * x / (half * half), len = Math.hypot(slope, 1);
    return [slope / len, 1 / len, 0];
  };
  const top = [], ends = [], rims = [];
  for (let i = 0; i < count; i++) {
    const x0 = -half + width * i / count, x1 = -half + width * (i + 1) / count;
    const y0 = height(x0), y1 = height(x1);
    for (let j = 0; j < 6; j++) {
      const z0 = back + (front - back) * j / 6, z1 = back + (front - back) * (j + 1) / 6;
      top.push({ corners: [[x0, y0, z0], [x0, y0, z1], [x1, y1, z1], [x1, y1, z0]], normal: [normal(x0), normal(x0), normal(x1), normal(x1)], uv: [[x0 / 2, z0 / 2], [x0 / 2, z1 / 2], [x1 / 2, z1 / 2], [x1 / 2, z0 / 2]] });
    }
    for (const side of [-1, 1]) {
      const z = side > 0 ? front : back;
      const corners = [[x0, 3.42, z], [x1, 3.42, z], [x1, y1 - 0.105, z], [x0, y0 - 0.105, z]];
      const rim = [[x0, y0 - 0.105, z], [x1, y1 - 0.105, z], [x1, y1, z], [x0, y0, z]];
      if (side < 0) { corners.reverse(); rim.reverse(); }
      ends.push({ corners, normal: [0, 0, side], uv: corners.map((p) => [p[0] / 2, p[1] / 2]) });
      rims.push({ corners: rim, normal: [0, 0, side], uv: rim.map((p) => [p[0], p[1]]) });
    }
  }
  surface(roof, top);
  surface(wall, ends);
  surface(trim, rims);
  // Long, thin standing seams emphasise the original curved roof without changing its silhouette.
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.73;
    cylinder(trim, x, height(x), (front + back) / 2, 0.02, front - back - 0.06, { axis: 'z', seg: 8, caps: false, res: 20 });
  }
  return height;
}

function skate(x, y, color, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M0 0h12v15l20 5q7 3 4 12H0z" fill="${color}" stroke="${css(P.navy)}" stroke-width="1.7"/><path d="M7 9h7M7 14h8M14 20l7 1M22 23l6 1" stroke="${css(P.ivory)}" stroke-width="2"/><path d="M5 34v7m23-7v7M-3 42h41l4-5" fill="none" stroke="${css(P.steel)}" stroke-width="3"/></g>`;
}

async function signTexture() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">
    <rect width="512" height="128" rx="12" fill="${css(P.teal)}"/>
    <rect x="5" y="5" width="502" height="118" rx="9" fill="${css(P.ivory)}"/>
    <circle cx="54" cy="62" r="39" fill="${css(P.sky)}"/>
    ${skate(33, 36, css(P.ivory), 1.05)}
    <text x="162" y="49" font-family="${font}" font-size="21" text-anchor="middle" fill="${css(P.teal)}">우리동네</text>
    <text x="327" y="80" font-family="${font}" font-size="68" font-weight="bold" text-anchor="middle" fill="${css(P.navy)}">빙상장</text>
    <text x="293" y="108" font-family="${font}" font-size="19" text-anchor="middle" fill="${css(P.teal)}">아이스링크 · 스케이트 교실</text>
    <path d="M464 15v18m-8-13 16 8m-16 0 16-8" stroke="${css(P.sky)}" stroke-width="3"/>
  </svg>`, 512, 128);
}

async function detailTexture() {
  const locker = [P.sky, P.mint, P.lilac, P.sky].map((c, i) => `<rect x="${136 + i * 28}" y="132" width="26" height="49" rx="2" fill="${css(c)}" stroke="${css(P.ivory)}"/><path d="M${151 + i * 28} 152v7" stroke="${css(P.navy)}" stroke-width="2"/>`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${css(P.ivory)}"/>
    <rect x="2" y="2" width="124" height="58" rx="4" fill="${css(P.navy)}"/>
    <text x="64" y="26" text-anchor="middle" font-family="${font}" font-size="19" fill="${css(P.ivory)}">이용 안내</text>
    <text x="64" y="47" text-anchor="middle" font-family="${font}" font-size="15" fill="${css(P.butter)}">10:00–20:00</text>
    <rect x="130" y="2" width="124" height="58" rx="4" fill="${css(P.mint)}"/>
    <text x="192" y="26" text-anchor="middle" font-family="${font}" font-size="19" fill="${css(P.navy)}">강습 접수</text>
    <text x="192" y="47" text-anchor="middle" font-family="${font}" font-size="14" fill="${css(P.navy)}">스케이트 대여</text>
    <rect x="2" y="66" width="60" height="42" rx="3" fill="${css(P.teal)}"/>
    <text x="32" y="94" text-anchor="middle" font-family="${font}" font-size="22" fill="${css(P.ivory)}">13-1</text>
    <rect x="66" y="66" width="60" height="42" rx="3" fill="${css(P.butter)}"/>
    <text x="96" y="93" text-anchor="middle" font-family="${font}" font-size="17" fill="${css(P.navy)}">운영중</text>
    <rect x="130" y="66" width="124" height="42" rx="3" fill="${css(P.sky)}"/>
    <text x="192" y="93" text-anchor="middle" font-family="${font}" font-size="17" fill="${css(P.navy)}">안전모 착용</text>
    <rect x="0" y="116" width="128" height="140" fill="${css(P.sky)}"/>
    <rect x="7" y="123" width="114" height="93" fill="${css(P.mint)}"/>
    <rect x="8" y="142" width="112" height="5" fill="${css(P.navy)}"/>
    ${skate(17, 139, css(P.ivory), 0.72)}${skate(66, 139, css(P.peach), 0.72)}
    <rect x="8" y="192" width="112" height="5" fill="${css(P.navy)}"/>
    ${skate(17, 188, css(P.lilac), 0.72)}${skate(66, 188, css(P.ivory), 0.72)}
    <path d="M9 249h110v-23H9z" fill="${css(WOODS.oak.base)}"/>
    <text x="64" y="242" text-anchor="middle" font-family="${font}" font-size="13" fill="${css(P.navy)}">대여 · 반납</text>
    <rect x="128" y="116" width="128" height="140" fill="${css(P.sky)}"/>
    <rect x="134" y="124" width="116" height="72" fill="${css(P.cream)}"/>${locker}
    <path d="M134 195h116v17H134z" fill="${css(P.ivory)}"/>
    <path d="M134 211h116" stroke="${css(P.peach)}" stroke-width="5"/>
    <path d="M130 215h126v41H130z" fill="${css(P.sky)}"/>
    <ellipse cx="202" cy="238" rx="33" ry="9" fill="none" stroke="${css(P.ivory)}" stroke-width="2"/>
    <path d="M137 189v16m26-16v16m26-16v16m26-16v16m26-16v16" stroke="${css(P.navy)}" stroke-width="3"/>
    <path d="M12 121 6 205 23 205 39 121M102 121 66 220 75 220 115 121M145 123l-12 72h12l19-72M234 124l-38 103h11l39-103" fill="${css(P.white)}" opacity=".25"/>
  </svg>`, 256, 256);
}

export default async function make(row) {
  const materials = [], textures = [];
  const color = (name, c, k = 1) => materials.push({ name, color: rgb(c, k) }) - 1;
  const tex = async (name, promise) => {
    const texture = textures.push(await promise) - 1;
    return materials.push({ name, texture }) - 1;
  };
  const WALL = await tex('Warm cream render', plasterTexture(P.cream, { size: 256 }));
  const BRICK = await tex('Sand brick plinth', brickTexture(P.sand, { rows: 10, mortar: P.cream, size: 256 }));
  const ROOF = await tex('Teal painted barrel roof', paintTexture(P.teal, { size: 256, chips: 0.993 }));
  const GLASS = await tex('Opaque reflected sky glass', glassTexture({ tint: P.sky, size: 128 }));
  const SIGN = await tex('Korean rink sign', signTexture());
  const DETAIL = await tex('Rink reception and information', detailTexture());
  const IVORY = color('Ivory enamel trim', P.ivory);
  const TEAL = color('Teal window frames', P.teal);
  const MINT = color('Mint canopy stripes', P.mint);
  const NAVY = color('Blue grey recess', P.navy);
  const STEEL = color('Brushed service metal', P.steel);
  const STONE = color('Sand coloured concrete', P.sand);
  const WOOD = color('Oak bench slats', WOODS.oak.base);
  const CLAY = color('Terracotta planters', P.clay);
  const LEAF = color('Sage foliage', P.sage);
  const GREEN = color('Teal foliage shade', P.teal);
  const SOIL = color('Walnut potting soil', WOODS.walnut.base, 0.70);
  const WARM = color('Butter porch lamps', P.butter);
  const DARK = color('Charcoal vents and rubber', P.charcoal);
  const ex = row.entrance.x, doorZ = row.entrance.z;

  // Body and foundation match the original hall. The porch occupies the original +z entrance position.
  box(STONE, 0, 0.11, -0.54, 10.14, 0.22, 8.40);
  roundedBox(WALL, 0, 1.835, -0.54, 10.00, 3.31, 8.30, 0.055, { seg: 1, res: 1.05, uv: 2 });
  box(BRICK, 0, 0.47, -0.54, 10.025, 0.55, 8.325, { uv: 2.2 });
  box(IVORY, 0, 0.765, -0.54, 10.055, 0.075, 8.35);
  const roofHeight = barrel(ROOF, WALL, TEAL, row.w, -row.d / 2, 3.72);

  // Corner piers and simple eave gutters connect all the service details to the hall.
  for (const sx of [-1, 1]) {
    for (const z of [-4.60, 3.52]) box(IVORY, sx * 4.94, 1.89, z, 0.16, 3.18, 0.17);
    cylinder(TEAL, sx * 5.105, 3.455, -0.57, 0.055, 8.52, { axis: 'z', seg: 8, res: 20 });
    cylinder(STEEL, sx * 4.87, 1.78, -4.76, 0.043, 3.22, { seg: 8, res: 20 });
    for (const y of [0.42, 1.55, 2.72, 3.35]) box(TEAL, sx * 4.87, y, -4.715, 0.13, 0.045, 0.16);
    box(STEEL, sx * 4.87, 3.40, -4.73, 0.10, 0.08, 0.22);
    box(STONE, sx * 4.87, 0.11, -4.73, 0.24, 0.22, 0.22);
  }

  // High side windows retain the three-bay rhythm of the source model.
  function sideWindow(side, z) {
    const x = side * 5.015, facing = side > 0 ? '+x' : '-x';
    box(NAVY, x, 2.09, z, 0.055, 1.18, 1.76);
    decal(GLASS, side * 5.047, 2.09, z, 1.59, 1.01, facing);
    for (const dz of [-0.86, 0, 0.86]) box(IVORY, side * 5.073, 2.09, z + dz, 0.085, 1.20, 0.065);
    for (const y of [1.51, 2.09, 2.67]) box(IVORY, side * 5.073, y, z, 0.085, 0.06, 1.78);
    box(STONE, side * 5.09, 1.46, z, 0.22, 0.10, 1.91);
    box(TEAL, side * 5.072, 2.76, z, 0.16, 0.07, 1.88);
  }
  for (const side of [-1, 1]) for (const z of [-3.15, -0.48, 2.19]) sideWindow(side, z);

  // Front vestibule, with two illustrated opaque windows: skate hire and a glimpse of the rink.
  roundedBox(WALL, ex, 1.35, 3.95, 4.84, 2.34, 0.94, 0.045, { ...round, uv: 1.5 });
  box(BRICK, ex, 0.35, 3.98, 4.88, 0.34, 0.98, { uv: 2 });
  roundedBox(IVORY, ex, 2.59, 4.02, 5.08, 0.13, 1.13, 0.035, round);
  box(TEAL, ex, 2.66, 4.02, 4.89, 0.035, 0.97);
  for (const sx of [-1, 1]) box(IVORY, ex + sx * 2.34, 1.38, 4.46, 0.15, 2.36, 0.13);
  for (const [dx, rect] of [[-1.59, [0, 116, 128, 140]], [1.59, [128, 116, 128, 140]]]) {
    const x = ex + dx;
    box(TEAL, x, 1.32, 4.465, 1.37, 1.69, 0.09);
    cell(DETAIL, x, 1.24, 4.515, 1.20, 1.36, '+z', rect);
    decal(GLASS, x, 2.035, 4.516, 1.20, 0.20, '+z');
    for (const dd of [-0.66, 0.66]) box(IVORY, x + dd, 1.32, 4.535, 0.075, 1.72, 0.07);
    for (const y of [0.49, 1.94, 2.15]) box(IVORY, x, y, 4.535, 1.39, 0.065, 0.07);
    box(STONE, x, 0.425, 4.55, 1.53, 0.11, 0.23);
  }

  // The door plane is exactly the catalog entrance; opaque glass and push bars read at street distance.
  box(NAVY, ex, 1.205, doorZ - 0.035, 1.50, 2.09, 0.07);
  for (const sx of [-1, 1]) {
    decal(GLASS, ex + sx * 0.345, 1.225, doorZ + 0.012, 0.60, 1.84, '+z');
    box(TEAL, ex + sx * 0.705, 1.205, doorZ + 0.030, 0.075, 2.09, 0.065);
    box(TEAL, ex + sx * 0.346, 0.36, doorZ + 0.04, 0.64, 0.17, 0.065);
    box(STEEL, ex + sx * 0.19, 1.20, doorZ + 0.073, 0.034, 0.40, 0.045);
    box(STEEL, ex + sx * 0.346, 0.94, doorZ + 0.08, 0.50, 0.035, 0.04);
  }
  box(TEAL, ex, 1.205, doorZ + 0.035, 0.055, 2.09, 0.075);
  for (const y of [0.20, 2.23]) box(TEAL, ex, y, doorZ + 0.035, 1.51, 0.075, 0.075);
  cell(DETAIL, ex + 0.34, 1.64, doorZ + 0.020, 0.36, 0.24, '+z', [66, 66, 60, 42]);
  cell(DETAIL, ex - 0.89, 1.85, 4.493, 0.36, 0.25, '+z', [2, 66, 60, 42]);
  roundedBox(STONE, ex, 0.055, 4.60, 1.87, 0.11, 0.52, 0.025, round);
  roundedBox(IVORY, ex, 0.15, 4.48, 1.65, 0.10, 0.42, 0.022, round);
  box(DARK, ex, 0.204, 4.47, 1.31, 0.012, 0.27);
  for (let i = -5; i <= 5; i++) box(STEEL, ex + i * 0.10, 0.212, 4.47, 0.025, 0.005, 0.23);

  // Broad striped awning, attached braces, lit entrance, and the Korean name board.
  for (let i = 0; i < 11; i++) {
    const x = ex - 2.65 + (i + 0.5) * 5.30 / 11;
    box(i % 2 ? IVORY : MINT, x, 2.31, 4.6125, 5.30 / 11, 0.075, 0.55);
    box(i % 2 ? IVORY : MINT, x, 2.245, 4.853, 5.30 / 11, 0.13, 0.063);
  }
  for (const sx of [-1, 1]) {
    box(TEAL, ex + sx * 2.27, 2.17, 4.55, 0.07, 0.24, 0.29);
    const bracket = box(TEAL, ex + sx * 2.27, 2.11, 4.59, 0.06, 0.07, 0.38);
    transform(bracket, { rotX: -35, about: [ex + sx * 2.27, 2.11, 4.59] });
    box(TEAL, ex + sx * 0.93, 2.04, 4.49, 0.17, 0.27, 0.10);
    roundedBox(WARM, ex + sx * 0.93, 2.04, 4.565, 0.12, 0.18, 0.08, 0.018, round);
  }
  roundedBox(TEAL, ex, 2.98, 4.43, 4.91, 0.76, 0.16, 0.045, round);
  decal(SIGN, ex, 2.98, 4.516, 4.77, 0.66, '+z');
  for (const sx of [-1, 1]) {
    box(TEAL, ex + sx * 1.83, 3.41, 4.42, 0.055, 0.16, 0.055);
    box(TEAL, ex + sx * 1.83, 3.48, 4.48, 0.055, 0.055, 0.17);
    box(WARM, ex + sx * 1.83, 3.445, 4.56, 0.26, 0.065, 0.14);
  }

  // Small venue panels sit against the hall wall beside the porch, reusing the sign atlas.
  for (const sx of [-1, 1]) {
    const x = ex + sx * 3.69;
    roundedBox(IVORY, x, 2.10, 3.65, 0.91, 1.49, 0.09, 0.035, round);
    box(sx < 0 ? MINT : TEAL, x, 2.10, 3.704, 0.78, 1.36, 0.02);
    const icon = decal(SIGN, x, 2.36, 3.72, 0.64, 0.64, '+z');
    icon.uvs = [0.023, 0.81, 0.19, 0.81, 0.19, 0.16, 0.023, 0.16];
    cell(DETAIL, x, 1.73, 3.72, 0.71, 0.34, '+z', sx < 0 ? [130, 2, 124, 58] : [130, 66, 124, 42]);
  }
  // A mounted ice-crystal medallion echoes the source model's small circular front emblem.
  cylinder(TEAL, ex, 3.96, 3.744, 0.29, 0.06, { axis: 'z', seg: 8, res: 20 });
  for (const angle of [0, 60, 120]) {
    const arm = box(IVORY, ex, 3.96, 3.782, 0.43, 0.025, 0.018);
    transform(arm, { rotZ: angle, about: [ex, 3.96, 3.782] });
    for (const end of [-1, 1]) for (const branch of [-1, 1]) {
      const x = ex + end * 0.17, y = 3.96 + branch * 0.035;
      const twig = box(IVORY, x, y, 3.782, 0.105, 0.022, 0.018);
      transform(twig, { rotZ: -end * branch * 45, about: [x, y, 3.782] });
      transform(twig, { rotZ: angle, about: [ex, 3.96, 3.782] });
    }
  }

  // Street furniture stays within the original footprint, with clear room in front of the entrance.
  function bench(x, z) {
    for (const dx of [-0.62, 0.62]) {
      box(TEAL, x + dx, 0.23, z, 0.075, 0.46, 0.39);
      box(TEAL, x + dx, 0.66, z - 0.17, 0.065, 0.64, 0.065);
    }
    for (const dz of [-0.14, 0, 0.14]) box(WOOD, x, 0.47, z + dz, 1.70, 0.065, 0.12);
    for (const y of [0.70, 0.88]) roundedBox(WOOD, x, y, z - 0.19, 1.70, 0.13, 0.065, 0.018, round);
  }
  bench(3.67, 4.17);
  function planter(x, z) {
    const pot = cylinder(CLAY, x, 0.235, z, 0.245, 0.47, { seg: 8, res: 20 });
    for (let i = 0; i < pot.positions.length; i += 3) {
      const taper = 0.72 + pot.positions[i + 1] / 0.47 * 0.28;
      pot.positions[i] = x + (pot.positions[i] - x) * taper;
      pot.positions[i + 2] = z + (pot.positions[i + 2] - z) * taper;
    }
    cylinder(IVORY, x, 0.435, z, 0.263, 0.07, { seg: 8, res: 20 });
    cylinder(SOIL, x, 0.472, z, 0.222, 0.018, { seg: 8, res: 20 });
    box(WOOD, x, 0.63, z, 0.035, 0.32, 0.035);
    for (const [dx, dy, dz, r] of [[0, 0.81, 0, 0.23], [-0.13, 0.68, 0.01, 0.18], [0.12, 0.65, -0.04, 0.19]]) {
      foliage(dy > 0.8 ? LEAF : GREEN, x + dx, dy, z + dz, r, r * 1.15, r);
    }
  }
  planter(-2.93, 4.21);
  planter(2.77, 4.20);
  // Reception notice on a timber A-frame, two visible legs at each side.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const leg = box(WOOD, -3.72 + sx * 0.29, 0.55, 4.18 + sz * 0.15, 0.055, 1.10, 0.055);
    transform(leg, { rotX: sz * 13, about: [-3.72 + sx * 0.29, 0, 4.18 + sz * 0.15], move: [0, 0.007, 0] });
  }
  const board = [
    box(TEAL, -3.72, 0.70, 4.365, 0.70, 0.67, 0.07),
    cell(DETAIL, -3.72, 0.71, 4.406, 0.61, 0.31, '+z', [130, 2, 124, 58]),
    cell(DETAIL, -3.72, 0.46, 4.406, 0.61, 0.20, '+z', [130, 66, 124, 42]),
  ];
  for (const p of board) transform(p, { rotX: 13, about: [-3.72, 0, 4.365] });
  for (const y of [0.37, 0.94]) {
    const rail = box(WOOD, -3.72, y, 4.33, 0.64, 0.065, 0.055);
    transform(rail, { rotX: 13, about: [-3.72, 0, 4.33], move: [0, 0.007, 0] });
  }
  box(STEEL, -3.72, 0.96, 4.18, 0.70, 0.035, 0.06);
  for (const [x, mat] of [[-4.48, MINT], [-4.88, TEAL]]) {
    roundedBox(mat, x, 0.31, 4.05, 0.32, 0.62, 0.35, 0.035, round);
    box(IVORY, x, 0.64, 4.05, 0.35, 0.07, 0.38);
    box(DARK, x, 0.52, 4.229, 0.20, 0.08, 0.018);
    box(IVORY, x, 0.34, 4.23, 0.15, 0.10, 0.015);
  }

  // Back-of-house: service doors, a louvred cooling grille and a bracket-mounted condenser.
  box(NAVY, -2.53, 1.20, -4.708, 1.56, 2.13, 0.07);
  for (const dx of [-0.39, 0.39]) {
    box(TEAL, -2.53 + dx, 1.20, -4.756, 0.71, 2.00, 0.035);
    box(STEEL, -2.53 + dx * 0.20, 1.18, -4.784, 0.035, 0.29, 0.035);
    for (let i = 0; i < 4; i++) box(NAVY, -2.53 + dx, 0.43 + i * 0.105, -4.779, 0.49, 0.035, 0.014);
  }
  box(STONE, -2.53, 0.10, -4.68, 1.77, 0.20, 0.34);
  box(IVORY, 0.1, 2.48, -4.73, 2.26, 0.68, 0.10);
  box(NAVY, 0.1, 2.48, -4.786, 2.07, 0.51, 0.018);
  for (let i = 0; i < 6; i++) box(STEEL, 0.1, 2.27 + i * 0.082, -4.81, 2.07, 0.042, 0.04);
  roundedBox(IVORY, 3.12, 1.39, -4.707, 1.25, 0.77, 0.23, 0.045, round);
  for (const x of [2.66, 3.58]) box(STEEL, x, 0.97, -4.72, 0.065, 0.10, 0.26);
  cylinder(NAVY, 2.95, 1.39, -4.83, 0.28, 0.026, { axis: 'z', seg: 12, res: 20 });
  cylinder(STEEL, 2.95, 1.39, -4.85, 0.215, 0.022, { axis: 'z', seg: 10, res: 20 });
  cylinder(NAVY, 2.95, 1.39, -4.867, 0.066, 0.018, { axis: 'z', seg: 8, res: 20 });
  for (let i = -2; i <= 2; i++) box(IVORY, 2.95, 1.39 + i * 0.075, -4.873, 0.46, 0.018, 0.015);
  for (let i = 0; i < 4; i++) box(STEEL, 3.55, 1.18 + i * 0.13, -4.833, 0.16, 0.032, 0.014);
  box(IVORY, 3.94, 1.38, -4.74, 0.055, 1.72, 0.11);
  box(IVORY, 3.76, 1.75, -4.74, 0.39, 0.055, 0.11);
  // A low exhaust, seated in a flashing block on the original curved roof.
  const ventY = roofHeight(3.46);
  box(TEAL, 3.46, ventY + 0.015, -2.03, 0.59, 0.21, 0.56);
  cylinder(STEEL, 3.46, ventY + 0.17, -2.03, 0.18, 0.25, { seg: 10, res: 20 });
  cylinder(IVORY, 3.46, ventY + 0.31, -2.03, 0.24, 0.07, { seg: 10, res: 20 });

  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.45 } };
}

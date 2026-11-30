// 다목적 실내체육관 B: keep the broad one-storey hall, shallow hipped roof, and offset +Z entry.
// A warmer sports-centre frontage, framed gym windows, and practical service details refine the source massing.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, roofTexture, glassTexture, concreteTexture, drawing,
} from '../../style.mjs';

const linear = (v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const color = (c) => [...c.map(linear), 1];
const hex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const font = 'WenQuanYi Zen Hei';
const soft = { seg: 1, res: 0.3 };

function meshSurface(material, points, hint, uvScale = 1.4) {
  let q = points.slice();
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  let n = cross(sub(q[1], q[0]), sub(q[2], q[0]));
  if (n.reduce((sum, v, i) => sum + v * hint[i], 0) < 0) q = [q[0], ...q.slice(1).reverse()];
  n = cross(sub(q[1], q[0]), sub(q[2], q[0]));
  const len = Math.hypot(...n) || 1, normal = n.map((v) => v / len);
  const positions = q.flat(), normals = q.flatMap(() => normal), uvs = q.flatMap((p) => [p[0] / uvScale, p[2] / uvScale]);
  const indices = [];
  for (let i = 1; i < q.length - 1; i++) indices.push(0, i, i + 1);
  const min = [0, 1, 2].map((k) => Math.min(...q.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...q.map((p) => p[k])));
  allParts().push({ material, positions, normals, uvs, indices, box: { min, max } });
}

function sportsAtlas(glass) {
  const glassUri = `data:${glass.mime};base64,${glass.data.toString('base64')}`;
  const cell = (x, art) => `<g transform="translate(${x} 128)"><image href="${glassUri}" width="128" height="128" preserveAspectRatio="none"/>${art}</g>`;
  const title = `<rect width="512" height="128" fill="#467c7b"/><rect x="5" y="5" width="502" height="118" rx="12" fill="none" stroke="#f8f4e8" stroke-width="4" opacity=".92"/>
    <circle cx="64" cy="64" r="43" fill="#d6a679" stroke="#fffaf0" stroke-width="4"/><path d="M23 64h82M64 23v82M35 34q29 30 58 60M94 34Q64 64 35 94" fill="none" stroke="#6d5745" stroke-width="3"/>
    <text x="301" y="42" font-family="${font}" font-size="24" fill="#f7e7b2" text-anchor="middle">우리동네 생활체육</text>
    <text x="310" y="83" font-family="${font}" font-size="43" font-weight="bold" fill="#fffaf0" text-anchor="middle">다목적 실내체육관</text>
    <text x="307" y="109" font-family="${font}" font-size="18" fill="#dcebe1" text-anchor="middle">배드민턴 · 농구 · 탁구</text>`;
  const basketball = `<rect x="0" y="74" width="128" height="54" fill="#d4b78e" opacity=".87"/><path d="M0 91h128M20 74v54M108 74v54M64 74v54" stroke="#f8f4e8" stroke-width="2" opacity=".9"/><rect x="76" y="21" width="31" height="24" rx="2" fill="#fffaf0" stroke="#54718a" stroke-width="3"/><path d="M91 45v10m-14 0h28" stroke="#de9d63" stroke-width="4"/><circle cx="91" cy="59" r="5" fill="#d99757"/><text x="33" y="31" font-family="${font}" font-size="13" fill="#455d6a">실내 코트</text>`;
  const badminton = `<rect x="0" y="76" width="128" height="52" fill="#c8b895" opacity=".88"/><path d="M0 93h128M0 116h128M18 76v52M110 76v52M64 76v52" stroke="#fffaf0" stroke-width="2"/><path d="M62 37q22 0 28 18M69 34l-8 13m12-17-8 15m15-13-9 15m14-10-9 12" fill="none" stroke="#d9a36c" stroke-width="3"/><path d="M92 54l-9 9" stroke="#526e7c" stroke-width="3"/><text x="36" y="27" font-family="${font}" font-size="13" fill="#455d6a">라켓 운동</text>`;
  const activity = `<rect x="0" y="77" width="128" height="51" fill="#d1bb98" opacity=".88"/><path d="M0 96h128M28 79v46M100 79v46" stroke="#fffaf0" stroke-width="2"/><rect x="12" y="54" width="42" height="13" rx="5" fill="#86b6a5"/><rect x="72" y="54" width="42" height="13" rx="5" fill="#8da9c2"/><circle cx="31" cy="43" r="9" fill="#e6be82"/><circle cx="92" cy="43" r="9" fill="#e6be82"/><path d="M31 52v17m-9-9h18M92 52v17m-9-9h18" stroke="#667f7c" stroke-width="4"/><text x="65" y="22" font-family="${font}" font-size="13" fill="#455d6a">생활체육 프로그램</text>`;
  const number = `<rect x="12" y="15" width="104" height="98" rx="9" fill="#f6f1e4" stroke="#668c83" stroke-width="4"/><text x="64" y="58" font-family="${font}" font-size="25" font-weight="bold" fill="#3f665f" text-anchor="middle">12-4</text><text x="64" y="84" font-family="${font}" font-size="14" fill="#5d6d69" text-anchor="middle">동네 체육관</text>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${title}${cell(0, basketball)}${cell(128, badminton)}${cell(256, activity)}${cell(384, number)}</svg>`, 512, 256);
}

export default async function make(row) {
  const materials = [], textures = [], M = {};
  const solid = (key, c) => { M[key] = materials.push({ name: key, color: color(c) }) - 1; };
  const textured = async (key, image) => {
    textures.push(await image);
    M[key] = materials.push({ name: key, texture: textures.length - 1 }) - 1;
  };
  await textured('Warm cream gym render', plasterTexture(P.cream, { seed: 312, size: 256 }));
  await textured('Deep teal standing seam roof', roofTexture(P.navy, { rows: 9, seed: 313, size: 256 }));
  const windowGlass = await glassTexture({ tint: P.sky, curtain: P.ivory, seed: 314, size: 128 });
  await textured('Opaque reflected glazing', Promise.resolve(windowGlass));
  await textured('Fine sand forecourt concrete', concreteTexture(P.sand, { joint: 0.7, seed: 315, size: 128 }));
  await textured('Gym sign and illustrated room windows', sportsAtlas(windowGlass));
  for (const [key, c] of Object.entries({
    ivory: P.ivory, cream: P.cream, teal: P.teal, mint: P.mint, sage: P.sage, navy: P.navy,
    charcoal: P.charcoal, steel: P.steel, sand: P.sand, warmGrey: P.warmGrey, peach: P.peach,
    butter: P.butter, clay: P.clay, sky: P.sky, white: P.white, red: P.blush, wood: WOODS.oak.base,
    woodLight: WOODS.birch.base, leaf: P.sage, leaf2: [143, 181, 136], rubber: [96, 107, 108],
  })) solid(key, c);

  const B = (key, x, y, z, w, h, d, options) => box(M[key], x, y, z, w, h, d, options);
  const R = (key, x, y, z, w, h, d, radius = 0.025) => roundedBox(M[key], x, y, z, w, h, d, radius, soft);
  const C = (key, x, y, z, radius, length, options = {}) => cylinder(M[key], x, y, z, radius, length, { seg: 8, res: 0.45, ...options });
  const W = row.w, D = row.d, H = row.h, entrance = row.entrance;
  const ex = entrance.x, doorZ = entrance.z, sideX = W / 2 - 0.25, frontZ = doorZ, backZ = -doorZ;
  const wallH = 3.65, eaveY = wallH, ridgeY = H, ridgeHalf = (W - D) / 2;
  const zHalf = D / 2, xHalf = W / 2;
  const atlasDecal = (x, y, z, w, h, rect, facing = '+z') => {
    const p = decal(M['Gym sign and illustrated room windows'], x, y, z, w, h, facing);
    const [rx, ry, rw, rh] = rect;
    const u0 = rx / 512, u1 = (rx + rw) / 512, v0 = ry / 256, v1 = (ry + rh) / 256;
    p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
    return p;
  };
  const faceBox = (face, key, u, y, off, du, dy, dn) => {
    if (face === '+z') return B(key, u, y, frontZ + off, du, dy, dn);
    if (face === '-z') return B(key, u, y, backZ - off, du, dy, dn);
    if (face === '+x') return B(key, sideX + off, y, u, dn, dy, du);
    return B(key, -sideX - off, y, u, dn, dy, du);
  };
  const faceDecal = (face, u, y, off, du, dy, material = M.glass) => {
    if (face === '+z') return decal(material, u, y, frontZ + off, du, dy, '+z');
    if (face === '-z') return decal(material, u, y, backZ - off, du, dy, '-z');
    if (face === '+x') return decal(material, sideX + off, y, u, du, dy, '+x');
    return decal(material, -sideX - off, y, u, du, dy, '-x');
  };

  // Original broad, one-storey hall and ground-level plinth.
  B('Fine sand forecourt concrete', 0, 0.12, 0, W - 0.16, 0.24, D - 0.40, { uv: 1.4 });
  B('Warm cream gym render', 0, wallH / 2, 0, W - 0.52, wallH, frontZ * 2, { uv: 2.2, res: 1.8 });
  B('teal', 0, 0.50, frontZ - 0.01, W - 0.56, 0.38, 0.07);
  B('teal', 0, 0.50, backZ + 0.01, W - 0.56, 0.38, 0.07);
  for (const s of [-1, 1]) B('teal', s * (sideX - 0.01), 0.50, 0, 0.07, 0.38, D - 0.98);
  B('ivory', 0, 0.72, frontZ + 0.025, W - 0.50, 0.055, 0.09);
  B('ivory', 0, 0.72, backZ - 0.025, W - 0.50, 0.055, 0.09);
  for (const s of [-1, 1]) B('ivory', s * (sideX + 0.025), 0.72, 0, 0.09, 0.055, D - 0.92);
  for (const sx of [-1, 1]) for (const z of [frontZ - 0.14, backZ + 0.14]) {
    B('ivory', sx * (sideX - 0.10), 1.92, z, 0.19, 3.43, 0.18);
  }

  // Four hipped slate roof planes preserve the low, broad source silhouette.
  meshSurface(M['Deep teal standing seam roof'], [
    [-xHalf, eaveY, zHalf], [xHalf, eaveY, zHalf], [ridgeHalf, ridgeY, 0], [-ridgeHalf, ridgeY, 0],
  ], [0, 1, 1]);
  meshSurface(M['Deep teal standing seam roof'], [
    [xHalf, eaveY, -zHalf], [-xHalf, eaveY, -zHalf], [-ridgeHalf, ridgeY, 0], [ridgeHalf, ridgeY, 0],
  ], [0, 1, -1]);
  meshSurface(M['Deep teal standing seam roof'], [
    [-xHalf, eaveY, -zHalf], [-xHalf, eaveY, zHalf], [-ridgeHalf, ridgeY, 0],
  ], [-1, 1, 0]);
  meshSurface(M['Deep teal standing seam roof'], [
    [xHalf, eaveY, zHalf], [xHalf, eaveY, -zHalf], [ridgeHalf, ridgeY, 0],
  ], [1, 1, 0]);
  // Eave fascia, a short ridge cap, and fine raised standing seams.
  B('navy', 0, eaveY - 0.03, zHalf - 0.055, W - 0.11, 0.18, 0.11);
  B('navy', 0, eaveY - 0.03, -zHalf + 0.055, W - 0.11, 0.18, 0.11);
  for (const s of [-1, 1]) B('navy', s * (xHalf - 0.055), eaveY - 0.03, 0, 0.11, 0.18, D - 0.11);
  B('teal', 0, ridgeY - 0.05, 0, Math.max(0.75, W - D) + 0.35, 0.10, 0.18);
  const rise = ridgeY - eaveY;
  const seams = [-4.0, -2.0, 0, 2.0, 4.0];
  for (const side of [-1, 1]) for (const x0 of seams) {
    const n = [0, zHalf, side * rise], normalLen = Math.hypot(...n), nSide = n.map((v) => v / normalLen);
    const x1 = x0 * ridgeHalf / xHalf;
    const A = [x0, eaveY + nSide[1] * 0.015, side * (zHalf - 0.02) + nSide[2] * 0.015];
    const Q = [x1, ridgeY - 0.006, side * 0.006];
    const dir = Q.map((v, i) => v - A[i]), length = Math.hypot(...dir), unit = dir.map((v) => v / length);
    let across = [unit[1] * nSide[2] - unit[2] * nSide[1], unit[2] * nSide[0] - unit[0] * nSide[2], unit[0] * nSide[1] - unit[1] * nSide[0]];
    const al = Math.hypot(...across); across = across.map((v) => v / al * 0.018);
    meshSurface(M.teal, [A.map((v, i) => v - across[i]), A.map((v, i) => v + across[i]), Q.map((v, i) => v + across[i]), Q.map((v, i) => v - across[i])], [0, 1, 1], 1);
  }

  // Gutters and downpipes sit at the outer eaves; corner shoes meet the ground.
  B('steel', 0, 3.57, zHalf - 0.10, W - 0.32, 0.085, 0.12);
  B('steel', 0, 3.57, -zHalf + 0.10, W - 0.32, 0.085, 0.12);
  for (const sx of [-1, 1]) B('steel', sx * (xHalf - 0.10), 3.57, 0, 0.12, 0.085, D - 0.40);
  for (const sx of [-1, 1]) {
    const px = sx * (sideX + 0.07);
    C('steel', px, 1.85, frontZ - 0.22, 0.035, 3.42);
    C('steel', px, 1.85, backZ + 0.22, 0.035, 3.42);
    for (const y of [0.38, 1.42, 2.48, 3.38]) for (const z of [frontZ - 0.22, backZ + 0.22]) B('teal', px, y, z, 0.09, 0.035, 0.09);
    B('steel', px, 0.05, frontZ - 0.22, 0.11, 0.10, 0.12);
    B('steel', px, 0.05, backZ + 0.22, 0.11, 0.10, 0.12);
  }

  // Front windows: illustrated, opaque panes show courts and activities behind the glass.
  function frontWindow(x, y, w, h, cellIndex) {
    faceBox('+z', 'navy', x, y, 0.045, w + 0.16, h + 0.16, 0.07);
    atlasDecal(x, y, frontZ + 0.083, w, h, [cellIndex * 128, 128, 128, 128]);
    for (const sx of [-1, 1]) faceBox('+z', 'ivory', x + sx * (w / 2 + 0.035), y, 0.11, 0.07, h + 0.16, 0.06);
    for (const sy of [-1, 1]) faceBox('+z', 'ivory', x, y + sy * (h / 2 + 0.035), 0.11, w + 0.16, 0.07, 0.06);
    faceBox('+z', 'ivory', x, y, 0.12, 0.035, h, 0.04);
    faceBox('+z', 'ivory', x, y - h * 0.12, 0.12, w, 0.035, 0.04);
    faceBox('+z', 'sand', x, y - h / 2 - 0.10, 0.12, w + 0.24, 0.10, 0.22);
    faceBox('+z', 'teal', x, y + h / 2 + 0.13, 0.09, w + 0.24, 0.075, 0.12);
  }
  frontWindow(-4.08, 1.82, 1.70, 1.28, 0);
  frontWindow(0.52, 1.82, 1.78, 1.28, 1);
  frontWindow(3.35, 1.82, 1.72, 1.28, 2);

  // Clerestory windows keep the long sports hall bright while retaining its solid walls.
  function sideWindow(face, z, y, w, h) {
    faceBox(face, 'navy', z, y, 0.04, w + 0.12, h + 0.12, 0.07);
    faceDecal(face, z, y, 0.083, w, h, M['Opaque reflected glazing']);
    for (const sz of [-1, 1]) faceBox(face, 'ivory', z + sz * (w / 2 + 0.025), y, 0.105, 0.055, h + 0.12, 0.055);
    for (const sy of [-1, 1]) faceBox(face, 'ivory', z, y + sy * (h / 2 + 0.025), 0.105, w + 0.12, 0.055, 0.055);
    faceBox(face, 'ivory', z, y, 0.115, 0.035, h, 0.035);
    faceBox(face, 'sand', z, y - h / 2 - 0.09, 0.11, w + 0.18, 0.09, 0.19);
  }
  for (const face of ['+x', '-x']) for (const z of [-2.75, 0, 2.75]) sideWindow(face, z, 2.08, 1.35, 1.12);
  for (const x of [-4.1, -1.4, 1.4, 4.1]) {
    faceBox('-z', 'navy', x, 2.02, 0.04, 1.05, 0.94, 0.07);
    faceDecal('-z', x, 2.02, 0.083, 0.93, 0.82, M['Opaque reflected glazing']);
    for (const sx of [-1, 1]) faceBox('-z', 'ivory', x + sx * 0.51, 2.02, 0.105, 0.055, 1.02, 0.055);
    for (const sy of [-1, 1]) faceBox('-z', 'ivory', x, 2.02 + sy * 0.48, 0.105, 1.08, 0.055, 0.055);
    faceBox('-z', 'sand', x, 1.45, 0.11, 1.20, 0.09, 0.18);
  }

  // Offset glazed entry: the door's outer plane remains at the catalog entrance point.
  const doorW = 1.48, doorH = 2.12, doorY = 1.20;
  B('navy', ex, doorY, doorZ - 0.025, doorW + 0.20, doorH + 0.14, 0.09);
  B('ivory', ex, doorY, doorZ + 0.018, doorW + 0.10, doorH + 0.08, 0.07);
  B('teal', ex, doorY, doorZ - 0.025, doorW, doorH, 0.055);
  for (const sx of [-1, 1]) {
    faceDecal('+z', ex + sx * 0.35, 1.49, 0.006, 0.57, 1.22, M['Opaque reflected glazing']);
    B('ivory', ex + sx * 0.35, 1.49, doorZ + 0.027, 0.035, 1.24, 0.035);
    B('ivory', ex + sx * 0.35, 2.10, doorZ + 0.027, 0.58, 0.035, 0.035);
    B('steel', ex + sx * 0.18, 1.09, doorZ + 0.055, 0.026, 0.42, 0.035);
    B('steel', ex + sx * 0.18, 0.43, doorZ + 0.04, 0.46, 0.12, 0.035);
  }
  B('ivory', ex, 2.27, doorZ + 0.02, doorW + 0.10, 0.07, 0.07);
  B('steel', ex, 0.28, doorZ + 0.09, 1.55, 0.10, 0.18);
  B('Fine sand forecourt concrete', ex, 0.09, doorZ + 0.20, 1.92, 0.18, 0.40, { uv: 0.6 });
  B('Fine sand forecourt concrete', ex, 0.045, doorZ + 0.30, 2.18, 0.09, 0.24, { uv: 0.6 });
  // Weather hood, striped underside, and warm practical lamps.
  const awnX = -0.20, awnW = 6.80;
  B('teal', awnX, 2.62, doorZ + 0.23, awnW, 0.11, 0.40);
  for (let i = 0; i < 7; i++) B(i % 2 ? 'ivory' : 'mint', awnX - awnW / 2 + (i + 0.5) * awnW / 7, 2.69, doorZ + 0.23, awnW / 7, 0.035, 0.35);
  B('mint', awnX, 2.52, doorZ + 0.40, awnW, 0.18, 0.06);
  for (const bx of [-3.12, 1.95]) {
    const brace = B('steel', bx, 2.45, doorZ + 0.20, 0.04, 0.40, 0.04);
    transform(brace, { rotX: 28, about: [bx, 2.45, doorZ + 0.20] });
  }
  B('navy', ex, 3.20, doorZ + 0.065, 5.55, 0.70, 0.12);
  atlasDecal(ex, 3.20, doorZ + 0.132, 5.38, 0.58, [0, 0, 512, 128]);
  for (const sx of [-1, 1]) {
    B('steel', ex + sx * 2.68, 3.20, doorZ + 0.14, 0.07, 0.78, 0.08);
    B('butter', ex + sx * 0.96, 2.40, doorZ + 0.12, 0.18, 0.23, 0.08);
    B('ivory', ex + sx * 0.96, 2.40, doorZ + 0.16, 0.12, 0.15, 0.035);
  }
  // Address tile and opening-hours plaque beside the actual door.
  B('ivory', ex - 0.96, 1.78, doorZ + 0.045, 0.43, 0.46, 0.055);
  atlasDecal(ex - 0.96, 1.78, doorZ + 0.078, 0.39, 0.40, [384, 128, 128, 128]);
  B('navy', ex + 1.04, 1.72, doorZ + 0.04, 0.55, 0.34, 0.045);
  B('white', ex + 1.04, 1.72, doorZ + 0.067, 0.49, 0.28, 0.02);

  // A small ball medallion and activity pennants make the broad front read as a neighbourhood gym.
  C('peach', 3.74, 3.08, frontZ + 0.085, 0.34, 0.10, { axis: 'z', seg: 12 });
  B('navy', 3.74, 3.08, frontZ + 0.15, 0.025, 0.64, 0.025);
  B('navy', 3.74, 3.08, frontZ + 0.15, 0.64, 0.025, 0.025);
  for (const [x, mat] of [[-4.88, 'mint'], [4.84, 'sky']]) {
    B('steel', x, 2.43, frontZ + 0.07, 0.035, 1.28, 0.04);
    B(mat, x, 2.43, frontZ + 0.10, 0.48, 1.04, 0.035);
    B('ivory', x, 2.39, frontZ + 0.125, 0.27, 0.07, 0.025);
    B('butter', x, 2.18, frontZ + 0.125, 0.17, 0.07, 0.025);
  }

  // Exterior basketball goal, fixed to the clear central bay of the east wall.
  B('ivory', sideX + 0.07, 2.94, -0.05, 0.12, 0.72, 0.88);
  B('sky', sideX + 0.14, 2.94, -0.05, 0.035, 0.56, 0.72);
  B('navy', sideX + 0.17, 2.94, -0.05, 0.025, 0.035, 0.60);
  C('peach', sideX + 0.20, 2.47, -0.05, 0.20, 0.07, { axis: 'x', seg: 12 });
  C('rubber', sideX + 0.225, 2.47, -0.05, 0.115, 0.02, { axis: 'x', seg: 10 });
  for (let i = -2; i <= 2; i++) B('ivory', sideX + 0.23, 2.28, -0.05 + i * 0.055, 0.025, 0.30, 0.018);
  B('steel', sideX + 0.12, 2.57, -0.05, 0.16, 0.06, 0.08);

  // Service-side equipment: bracketed air conditioner, conduit, and wall meters.
  const acX = sideX + 0.08;
  B('steel', acX, 0.98, -2.84, 0.30, 0.10, 0.94);
  R('ivory', acX + 0.02, 1.39, -2.84, 0.28, 0.68, 0.90, 0.035);
  C('navy', acX + 0.15, 1.39, -2.84, 0.25, 0.025, { axis: 'x', seg: 12 });
  C('steel', acX + 0.15, 1.39, -2.84, 0.19, 0.035, { axis: 'x', seg: 10 });
  C('navy', acX + 0.15, 1.39, -2.84, 0.045, 0.04, { axis: 'x', seg: 8 });
  for (const z of [-3.16, -2.52]) B('steel', acX, 1.02, z, 0.25, 0.09, 0.06);
  for (let i = 0; i < 5; i++) B('navy', acX + 0.16, 1.39, -3.06 + i * 0.11, 0.012, 0.40, 0.022);
  B('steel', -sideX - 0.08, 1.16, -2.20, 0.22, 0.42, 0.54);
  B('ivory', -sideX - 0.205, 1.16, -2.20, 0.025, 0.31, 0.38);
  for (const y of [0.98, 1.16, 1.34]) B('teal', -sideX - 0.225, y, -2.20, 0.018, 0.025, 0.32);

  // Rear staff door, safety light, louvred exhaust panel, and recycling bins.
  B('navy', 2.52, 1.17, backZ - 0.035, 1.26, 2.10, 0.08);
  B('teal', 2.52, 1.17, backZ - 0.09, 1.12, 1.96, 0.045);
  for (const y of [0.62, 0.84, 1.06, 1.28]) B('ivory', 2.52, y, backZ - 0.12, 0.78, 0.035, 0.025);
  B('steel', 2.91, 1.08, backZ - 0.15, 0.035, 0.22, 0.035);
  B('Fine sand forecourt concrete', 2.52, 0.10, backZ - 0.17, 1.56, 0.20, 0.30);
  B('ivory', -0.15, 2.43, backZ - 0.07, 2.24, 0.63, 0.12);
  B('navy', -0.15, 2.43, backZ - 0.14, 2.06, 0.46, 0.025);
  for (let i = 0; i < 6; i++) B('steel', -0.15, 2.25 + i * 0.072, backZ - 0.17, 2.04, 0.025, 0.022);
  for (const [x, mat] of [[-1.30, 'mint'], [-0.67, 'sky']]) {
    R(mat, x, 0.37, backZ - 0.12, 0.46, 0.54, 0.34, 0.03);
    B('ivory', x, 0.66, backZ - 0.12, 0.49, 0.06, 0.37);
    B('navy', x, 0.48, backZ - 0.30, 0.28, 0.07, 0.025);
    for (const y of [0.26, 0.36, 0.46]) B('steel', x, y, backZ - 0.32, 0.29, 0.018, 0.018);
  }

  // Roof ventilation and two duct caps are seated directly on the rear slope.
  const ventX = 2.05, ventZ = -2.45;
  const ventT = (zHalf - Math.abs(ventZ)) / zHalf;
  const ventY = eaveY + (ridgeY - eaveY) * ventT;
  B('steel', ventX, ventY + 0.055, ventZ, 0.75, 0.12, 0.55);
  B('teal', ventX, ventY + 0.17, ventZ, 0.56, 0.19, 0.38);
  C('steel', ventX, ventY + 0.36, ventZ, 0.16, 0.27);
  C('ivory', ventX, ventY + 0.51, ventZ, 0.22, 0.055);
  for (const x of [-2.45, -1.75]) {
    const z = -3.05, t = (zHalf - Math.abs(z)) / zHalf, y = eaveY + (ridgeY - eaveY) * t;
    B('navy', x, y + 0.045, z, 0.34, 0.09, 0.38);
    C('steel', x, y + 0.17, z, 0.105, 0.22);
    C('ivory', x, y + 0.29, z, 0.15, 0.045);
  }

  // A bench, two rooted planters, and a simple cycle stand give the entry a lived-in scale.
  const benchX = 4.40, benchZ = 4.18;
  for (const x of [benchX - 0.57, benchX + 0.57]) {
    B('steel', x, 0.23, benchZ, 0.06, 0.44, 0.34);
    B('steel', x, 0.65, benchZ - 0.13, 0.055, 0.60, 0.06);
  }
  for (const z of [benchZ - 0.11, benchZ, benchZ + 0.11]) B('wood', benchX, 0.46, z, 1.28, 0.065, 0.09);
  for (const y of [0.69, 0.84]) B('wood', benchX, y, benchZ - 0.17, 1.28, 0.095, 0.055);
  function planter(x, z) {
    C('clay', x, 0.19, z, 0.20, 0.38, { seg: 9 });
    C('ivory', x, 0.38, z, 0.22, 0.05, { seg: 9 });
    C('rubber', x, 0.407, z, 0.17, 0.018, { seg: 8 });
    B('wood', x, 0.59, z, 0.035, 0.34, 0.035);
    R('leaf', x, 0.77, z, 0.31, 0.34, 0.30, 0.09);
    R('leaf2', x - 0.12, 0.65, z + 0.04, 0.25, 0.26, 0.24, 0.08);
    R('sage', x + 0.12, 0.65, z - 0.05, 0.24, 0.27, 0.24, 0.08);
    C('butter', x + 0.06, 0.89, z + 0.10, 0.035, 0.05, { seg: 7 });
  }
  planter(-4.83, 4.30);
  planter(3.15, 4.30);
  for (const x of [1.95, 2.62]) {
    B('steel', x, 0.29, 4.35, 0.045, 0.58, 0.05);
    B('steel', x, 0.58, 4.35, 0.06, 0.05, 0.62);
  }
  B('steel', 2.285, 0.60, 4.35, 0.67, 0.04, 0.04);
  B('sand', 0, 0.035, 4.42, 2.30, 0.07, 0.34);

  // Soft bay lighting, wall numbers, and a few small information plates finish the public face.
  for (const x of [-4.88, -0.72, 4.72]) {
    B('steel', x, 2.67, frontZ + 0.06, 0.16, 0.22, 0.11);
    R('butter', x, 2.67, frontZ + 0.13, 0.11, 0.13, 0.045, 0.018);
  }
  B('navy', 4.76, 1.25, frontZ + 0.045, 0.54, 0.38, 0.06);
  B('ivory', 4.76, 1.25, frontZ + 0.083, 0.46, 0.30, 0.025);
  B('teal', 4.76, 1.25, frontZ + 0.101, 0.39, 0.06, 0.016);

  return { materials, textures, bake: { rays: 32, far: 0.85, strength: 0.48 } };
}

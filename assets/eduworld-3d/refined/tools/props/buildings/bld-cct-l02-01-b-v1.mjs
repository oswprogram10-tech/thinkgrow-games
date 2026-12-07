// 종합역사박물관 B: preserve the low, sprawling hall, round front canopy, and
// single raised roof pavilion while making the expanded museum feel lived in.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, roofTexture, concreteTexture,
  woodTexture, glassTexture, drawing,
} from '../../style.mjs';

const rgb = (c) => [...c.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const hex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const soft = { seg: 1, res: 10 };

function atlasDecal(material, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect;
  p.uvs = [u / 512, (v + rh) / 512, (u + rw) / 512, (v + rh) / 512,
    (u + rw) / 512, v / 512, u / 512, v / 512];
  return p;
}

function surface(material, points, outward) {
  let q = points.slice();
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  let n = cross(sub(q[1], q[0]), sub(q[2], q[0]));
  if (n.reduce((s, v, i) => s + v * outward[i], 0) < 0) {
    q = [q[0], ...q.slice(1).reverse()];
    n = cross(sub(q[1], q[0]), sub(q[2], q[0]));
  }
  const len = Math.hypot(...n) || 1, normal = n.map((v) => v / len);
  const positions = q.flat(), normals = q.flatMap(() => normal);
  const uvs = q.flatMap((p) => [p[0] / 1.5, p[2] / 1.5]), indices = [];
  for (let i = 1; i < q.length - 1; i++) indices.push(0, i, i + 1);
  const min = [0, 1, 2].map((k) => Math.min(...q.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...q.map((p) => p[k])));
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function hipRoof(mat, cx, cz, w, d, eaveY, peakY) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const ridge = w * 0.55, rx0 = cx - ridge / 2, rx1 = cx + ridge / 2;
  surface(mat, [[x0, eaveY, z1], [x1, eaveY, z1], [rx1, peakY, cz], [rx0, peakY, cz]], [0, 1, 1]);
  surface(mat, [[x1, eaveY, z0], [x0, eaveY, z0], [rx0, peakY, cz], [rx1, peakY, cz]], [0, 1, -1]);
  surface(mat, [[x0, eaveY, z0], [x0, eaveY, z1], [rx0, peakY, cz]], [-1, 1, 0]);
  surface(mat, [[x1, eaveY, z1], [x1, eaveY, z0], [rx1, peakY, cz]], [1, 1, 0]);
}

function roundCap(material, cx, cz) {
  const rings = [[2.062, 2.81], [2.062, 2.95], [1.76, 3.21], [1.22, 3.43], [0.44, 3.55], [0, 3.56]];
  const seg = 24, positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < rings.length; j++) {
    const [r, y] = rings[j], lo = rings[Math.max(0, j - 1)], hi = rings[Math.min(rings.length - 1, j + 1)];
    const dr = hi[0] - lo[0], dy = hi[1] - lo[1], len = Math.hypot(dr, dy);
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      positions.push(cx + r * c, y, cz + r * s);
      normals.push(dy * c / len, -dr / len, dy * s / len);
      uvs.push((cx + r * c) / 1.5, (cz + r * s) / 1.5);
    }
  }
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i;
    indices.push(a, a + seg + 2, a + 1, a, a + seg + 1, a + seg + 2);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [cx - 2.062, 2.81, cz - 2.062], max: [cx + 2.062, 3.56, cz + 2.062] } });
}

async function museumAtlas() {
  const glass = await glassTexture({ tint: P.sky, curtain: P.ivory, seed: 208, size: 128 });
  const glassData = `data:${glass.mime};base64,${glass.data.toString('base64')}`;
  const text = (x, y, size, value, fill = P.navy, weight = 'normal') =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${hex(fill)}" font-weight="${weight}">${value}</text>`;
  const cell = (x, title, scene) => {
    let art = `<g transform="translate(${x} 88)"><rect width="128" height="128" fill="${hex(P.ivory)}"/>` +
      `<image x="5" y="5" width="118" height="118" href="${glassData}"/>` +
      `<rect x="11" y="13" width="106" height="100" fill="${hex(P.cream)}" opacity=".90"/>`;
    if (scene === 'jar') {
      art += `<rect x="19" y="78" width="90" height="26" rx="3" fill="${hex(P.sand)}"/>` +
        `<path d="M48 46h31l-3 14 10 11-5 25H47l-5-25 10-11z" fill="${hex(P.clay)}" stroke="${hex(P.navy)}" stroke-width="3"/>` +
        `<path d="M50 45h28v8H50zM48 67h34" fill="none" stroke="${hex(P.brass)}" stroke-width="4"/>`;
    } else if (scene === 'village') {
      art += `<path d="M18 91V57l23-20 23 20v34zM66 91V48l24-20 25 20v43z" fill="${hex(P.peach)}" stroke="${hex(P.clay)}" stroke-width="4"/>` +
        `<path d="M14 58l27-25 27 25M61 49l29-26 31 26" fill="none" stroke="${hex(P.teal)}" stroke-width="7"/>` +
        `<rect x="32" y="65" width="13" height="17" fill="${hex(P.sky)}"/><rect x="80" y="57" width="14" height="15" fill="${hex(P.sky)}"/>`;
    } else if (scene === 'photo') {
      art += `<rect x="23" y="24" width="82" height="74" fill="${hex(WOODS.oak.base)}" stroke="${hex(P.brass)}" stroke-width="5"/>` +
        `<rect x="30" y="31" width="68" height="60" fill="${hex(P.sand)}"/>` +
        `<path d="M32 80l20-26 15 16 12-11 18 22z" fill="${hex(P.teal)}"/>` +
        `<circle cx="78" cy="45" r="8" fill="${hex(P.butter)}"/>`;
    } else {
      art += `<rect x="21" y="39" width="86" height="59" fill="${hex(WOODS.oak.base)}"/>` +
        `<path d="M18 39h92M26 58h78M26 78h78M30 97h70" stroke="${hex(P.brass)}" stroke-width="5"/>` +
        `<path d="M42 23h27l-3 12 9 8-4 17H39l-4-17 10-8z" fill="${hex(P.clay)}"/>` +
        `<rect x="82" y="25" width="20" height="28" rx="2" fill="${hex(P.lilac)}"/>`;
    }
    art += `<rect x="6" y="104" width="116" height="19" rx="3" fill="${hex(P.ivory)}" opacity=".94"/>` +
      text(64, 119, 13, title, P.navy, 'bold') + `</g>`;
    return art;
  };
  const label = (x, fill, title, sub = '') =>
    `<g transform="translate(${x} 230)"><rect x="3" y="2" width="122" height="58" rx="7" fill="${hex(fill)}" stroke="${hex(P.ivory)}" stroke-width="4"/>` +
    text(64, 27, 23, title, P.navy, 'bold') + (sub ? text(64, 48, 12, sub, P.charcoal) : '') + `</g>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${hex(P.ivory)}"/>
    <rect x="4" y="4" width="504" height="72" rx="11" fill="${hex(P.teal)}" stroke="${hex(P.brass)}" stroke-width="4"/>
    <path d="M25 58L48 24l23 34M30 57h37" fill="none" stroke="${hex(P.butter)}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="48" cy="22" r="7" fill="${hex(P.butter)}"/>
    ${text(296, 42, 37, '종합역사박물관', P.ivory, 'bold')}
    ${text(297, 64, 14, '우리 동네의 시간과 기억', P.butter)}
    ${cell(0, '도자기와 공예', 'jar')}${cell(128, '옛 마을 풍경', 'village')}
    ${cell(256, '기록 사진', 'photo')}${cell(384, '생활 유물', 'objects')}
    ${label(0, P.butter, '12-8', '박물관 번호')}
    ${label(128, P.sage, '관람중', '10:00–18:00')}
    ${label(256, P.lilac, '기획전', '우리 동네의 옛 모습')}
    ${label(384, P.peach, '자료실', '월요일 휴관')}
    <rect x="8" y="304" width="240" height="196" rx="8" fill="${hex(P.sky)}" stroke="${hex(P.teal)}" stroke-width="4"/>
    <path d="M27 458H230M36 434H220M48 411H207" stroke="${hex(P.ivory)}" stroke-width="5"/>
    <path d="M53 434V382h26v52m17 0v-71h28v71m17 0v-43h29v43m18 0v-61h22v61" fill="${hex(P.clay)}" stroke="${hex(P.ivory)}" stroke-width="4"/>
    <circle cx="53" cy="345" r="14" fill="${hex(P.butter)}"/><path d="M53 360v44" stroke="${hex(P.teal)}" stroke-width="4"/>
    ${text(128, 485, 18, '동네의 발자취', P.navy, 'bold')}
    <rect x="264" y="304" width="240" height="196" rx="8" fill="${hex(P.cream)}" stroke="${hex(P.brass)}" stroke-width="4"/>
    <rect x="282" y="323" width="204" height="120" rx="5" fill="${hex(P.ivory)}"/>
    <path d="M300 410l35-47 29 29 26-22 40 40z" fill="${hex(P.sage)}"/>
    <circle cx="437" cy="351" r="15" fill="${hex(P.butter)}"/>
    ${text(384, 469, 19, '전시 안내 · 관람객 환영', P.teal, 'bold')}
    ${text(384, 489, 13, '전시실 1  ·  향토자료실', P.charcoal)}
  </svg>`, 512, 512);
}

export default async function make(row) {
  const materials = [], textures = [], M = {};
  const solid = (name, c) => { M[name] = materials.push({ name, color: rgb(c) }) - 1; };
  const textured = async (name, texture) => {
    textures.push(await texture);
    M[name] = materials.push({ name, texture: textures.length - 1 }) - 1;
  };
  await textured('Warm limestone plaster', plasterTexture(P.cream, { seed: 207, size: 256 }));
  M.wall = M['Warm limestone plaster'];
  await textured('Blue grey standing seam roof', roofTexture(P.navy, { rows: 7, seed: 208, size: 256 }));
  M.roof = M['Blue grey standing seam roof'];
  await textured('Museum forecourt stone', concreteTexture(P.sand, { seed: 209, size: 128, joint: 0.7 }));
  M.paving = M['Museum forecourt stone'];
  await textured('Oak entrance joinery', woodTexture('oak', { seed: 210, size: 128, marks: false }));
  M.wood = M['Oak entrance joinery'];
  await textured('Opaque reflected museum glass', glassTexture({ tint: P.sky, curtain: P.ivory, seed: 211, size: 128 }));
  M.glass = M['Opaque reflected museum glass'];
  await textured('Korean museum sign and exhibition atlas', museumAtlas());
  M.atlas = M['Korean museum sign and exhibition atlas'];
  for (const [name, c] of Object.entries({
    ivory: P.ivory, cream: P.cream, stone: P.sand, teal: P.teal, sage: P.sage,
    mint: P.mint, navy: P.navy, charcoal: P.charcoal, brass: P.brass,
    steel: P.steel, butter: P.butter, clay: P.clay, peach: P.peach,
    lilac: P.lilac, sky: P.sky, blush: P.blush, soil: WOODS.walnut.base,
  })) solid(name, c);

  const B = (name, x, y, z, w, h, d, options) => box(M[name], x, y, z, w, h, d, options);
  const R = (name, x, y, z, w, h, d, r = 0.025) => roundedBox(M[name], x, y, z, w, h, d, r, soft);
  const C = (name, x, y, z, radius, length, options = {}) => cylinder(M[name], x, y, z, radius, length, { seg: 8, res: 0.45, ...options });
  const front = 1.487132, back = -3.619068, side = 4.2216;
  const rotundaZ = 1.687132;
  const entrance = row.entrance ?? { x: 0, z: row.d / 2, nx: 0, nz: 1 };

  // The source's broad rectangular hall and projecting round entry retain
  // their measured dimensions. Thin paved pockets furnish the two front wings.
  R('paving', 0, 0.09, -1.065968, 8.5932, 0.18, 5.2562, 0.025);
  C('paving', 0, 0.09, rotundaZ, 1.99, 0.18, { seg: 24, res: 0.8 });
  for (const x of [-3.19, 3.19]) R('paving', x, 0.035, 2.25, 2.40, 0.07, 1.45, 0.015);
  B('wall', 0, 1.93, -1.065968, 8.4432, 3.50, 5.1062, { uv: 1.5, res: 0.90 });
  B('stone', 0, 0.31, -1.065968, 8.51, 0.26, 5.18);
  B('ivory', 0, 3.635, -1.065968, 8.55, 0.11, 5.22);
  for (const x of [-4.16, 4.16]) for (const z of [-3.55, 1.42]) B('ivory', x, 1.95, z, 0.10, 3.26, 0.10);

  // Flat parapet deck and one large, offset hipped roof lantern, exactly as
  // in the source. A slim coping defines the full catalog width and rear edge.
  B('navy', 0, 3.745, -1.065968, 8.8432, 0.13, 5.5062, { uv: 1.4 });
  for (const x of [-row.w / 2 + 0.05, row.w / 2 - 0.05]) {
    B('wall', x, 3.82, -1.065968, 0.10, 0.28, 5.5062);
    B('ivory', x, 3.975, -1.065968, 0.10, 0.03, 5.5062);
  }
  for (const z of [-row.d / 2 + 0.05, 1.687132]) {
    B('wall', 0, 3.82, z, 8.8432, 0.28, 0.10);
    B('ivory', 0, 3.975, z, 8.8432, 0.03, 0.10);
  }

  function pavilion(x, z, w, d, eave) {
    const h = eave - 3.80;
    B('wall', x, (eave + 3.80) / 2, z, w, h, d, { uv: 1.0 });
    B('ivory', x, eave - 0.055, z, w + 0.08, 0.11, d + 0.08);
    const fz = z + d / 2 + 0.018;
    B('navy', x, eave - 0.43, fz, 0.72, 0.43, 0.055);
    atlasDecal(M.atlas, [256, 88, 128, 128], x, eave - 0.43, fz + 0.031, 0.62, 0.35);
    B('roof', x, eave, z, w + 0.30, 0.07, d + 0.30);
    hipRoof(M.roof, x, z, w + 0.30, d + 0.30, eave + 0.03, row.h);
    B('navy', x, eave + 0.005, z + d / 2 + 0.11, w + 0.30, 0.075, 0.10);
    B('navy', x, eave + 0.005, z - d / 2 - 0.11, w + 0.30, 0.075, 0.10);
    B('navy', x - w / 2 - 0.11, eave + 0.005, z, 0.10, 0.075, d + 0.30);
    B('navy', x + w / 2 + 0.11, eave + 0.005, z, 0.10, 0.075, d + 0.30);
  }
  pavilion(-1.941936, -1.678712, 3.546144, 3.165844, 4.65);

  // Exhibition windows contain softly reflected views of real-looking local
  // artifacts rather than empty panes.
  function frontWindow(x, y, w, h, cell, faceZ, sillY = y - h / 2 - 0.085) {
    B('navy', x, y, faceZ + 0.035, w + 0.14, h + 0.14, 0.075);
    atlasDecal(M.atlas, [cell * 128, 88, 128, 128], x, y, faceZ + 0.078, w - 0.10, h - 0.10);
    for (const s of [-1, 1]) B('ivory', x + s * (w / 2 + 0.025), y, faceZ + 0.087, 0.055, h + 0.14, 0.055);
    for (const s of [-1, 1]) B('ivory', x, y + s * (h / 2 + 0.025), faceZ + 0.087, w + 0.15, 0.055, 0.055);
    B('ivory', x, y, faceZ + 0.105, 0.035, h - 0.10, 0.035);
    B('ivory', x, y - 0.03, faceZ + 0.105, w - 0.08, 0.035, 0.035);
    B('paving', x, sillY, faceZ + 0.10, w + 0.25, 0.10, 0.23);
  }
  function sideWindow(sx, z, y, w, h, cell, faceX) {
    const face = faceX + sx * 0.025;
    B('navy', face + sx * 0.025, y, z, 0.075, h + 0.12, w + 0.12);
    atlasDecal(M.atlas, [cell * 128, 88, 128, 128], face + sx * 0.067, y, z, w - 0.10, h - 0.10, sx > 0 ? '+x' : '-x');
    for (const s of [-1, 1]) B('ivory', face + sx * 0.07, y, z + s * (w / 2 + 0.02), 0.052, h + 0.12, 0.052);
    for (const s of [-1, 1]) B('ivory', face + sx * 0.07, y + s * (h / 2 + 0.02), z, 0.052, 0.052, w + 0.13);
    B('ivory', face + sx * 0.095, y, z, 0.035, h - 0.08, 0.035);
    B('paving', face + sx * 0.085, y - h / 2 - 0.07, z, 0.20, 0.09, w + 0.22);
  }
  function backWindow(x, y, w, h, z) {
    B('navy', x, y, z - 0.025, w + 0.12, h + 0.12, 0.075);
    decal(M.glass, x, y, z - 0.068, w, h, '-z');
    for (const sx of [-1, 1]) B('ivory', x + sx * (w / 2 + 0.018), y, z - 0.084, 0.045, h + 0.12, 0.045);
    for (const sy of [-1, 1]) B('ivory', x, y + sy * (h / 2 + 0.02), z - 0.084, w + 0.12, 0.045, 0.045);
    B('ivory', x, y, z - 0.105, 0.035, h - 0.07, 0.03);
    B('paving', x, y - h / 2 - 0.07, z - 0.095, w + 0.21, 0.09, 0.20);
  }
  frontWindow(-2.96, 1.80, 1.42, 1.62, 0, front);
  frontWindow(2.96, 1.80, 1.42, 1.62, 3, front);
  sideWindow(-1, -2.40, 1.82, 1.12, 1.42, 3, -side);
  sideWindow(-1, -0.30, 1.82, 1.12, 1.42, 2, -side);
  sideWindow(1, -2.10, 1.82, 1.12, 1.42, 1, side);
  sideWindow(1, 0.12, 1.82, 1.12, 1.42, 0, side);
  for (const x of [-2.87, -0.42, 1.45]) backWindow(x, 1.94, 1.15, 1.36, back);

  // Signboard and the entrance room project from the middle of the front wing;
  // the door's outer plane lands at the catalog entrance point and faces +z.
  R('wood', 2.96, 3.20, front + 0.055, 2.04, 0.48, 0.13, 0.028);
  atlasDecal(M.atlas, [0, 0, 512, 80], 2.96, 3.20, front + 0.126, 1.94, 0.38);
  R('wood', -2.96, 3.20, front + 0.055, 1.80, 0.50, 0.13, 0.028);
  atlasDecal(M.atlas, [256, 230, 128, 60], -2.96, 3.20, front + 0.126, 1.62, 0.37);

  C('wall', 0, 1.495, rotundaZ, 1.941936, 2.63, { seg: 24, res: 0.65, uv: 1.5 });
  C('stone', 0, 0.27, rotundaZ, 1.985, 0.20, { seg: 24, res: 0.8 });
  C('ivory', 0, 2.77, rotundaZ, 1.97, 0.08, { seg: 24, res: 0.8 });
  roundCap(M.roof, 0, rotundaZ);
  C('navy', 0, 2.82, rotundaZ, 2.062, 0.07, { seg: 24, res: 0.8 });
  // Opaque side panes follow the rotunda tangent instead of floating across it.
  for (const s of [-1, 1]) {
    const a = s * 43 * Math.PI / 180, x = 1.97 * Math.sin(a), z = rotundaZ + 1.97 * Math.cos(a);
    const start = allParts().length;
    B('navy', x, 1.43, z, 0.76, 1.42, 0.055);
    atlasDecal(M.atlas, [s < 0 ? 128 : 256, 88, 128, 128], x, 1.43, z + 0.033, 0.65, 1.31);
    for (const k of [-1, 1]) B('ivory', x + k * 0.355, 1.43, z + 0.04, 0.055, 1.45, 0.045);
    for (const y of [0.70, 2.16]) B('ivory', x, y, z + 0.04, 0.80, 0.055, 0.045);
    B('ivory', x, 1.43, z + 0.05, 0.035, 1.40, 0.035);
    for (const p of allParts().slice(start)) transform(p, { rotY: s * 43, about: [x, 1.43, z] });
  }
  // The museum name stays on the same small board above the original door.
  R('wood', 0, 2.46, 3.664, 1.92, 0.50, 0.16, 0.035);
  atlasDecal(M.atlas, [0, 0, 512, 80], 0, 2.46, 3.751, 1.80, 0.39);
  // Double glazed door, recessed brass pulls, a warm lamp and two low steps.
  const dx = entrance.x, dz = entrance.z - 0.035;
  B('wall', dx, 1.14, 3.60, 1.40, 2.06, 0.30);
  B('navy', dx, 1.15, dz - 0.085, 1.34, 2.10, 0.11);
  B('wood', dx, 1.15, dz - 0.018, 1.20, 1.96, 0.045);
  decal(M.glass, dx, 1.37, dz + 0.025, 1.04, 1.36, '+z');
  for (const s of [-1, 1]) {
    B('ivory', dx + s * 0.60, 1.15, dz + 0.008, 0.065, 2.08, 0.055);
    B('ivory', dx + s * 0.27, 1.37, dz + 0.035, 0.035, 1.36, 0.035);
    B('brass', dx + s * 0.45, 1.00, dz + 0.062, 0.035, 0.24, 0.035);
  }
  B('ivory', dx, 2.18, dz + 0.008, 1.27, 0.075, 0.055);
  B('ivory', dx, 1.15, dz + 0.045, 0.035, 2.00, 0.035);
  B('brass', dx, 0.59, dz + 0.055, 1.04, 0.12, 0.025);
  atlasDecal(M.atlas, [128, 230, 128, 60], dx, 1.70, dz + 0.06, 0.49, 0.20);
  atlasDecal(M.atlas, [0, 230, 128, 60], -0.85, 2.00, 3.66, 0.34, 0.18);
  R('paving', dx, 0.05, 3.679525, 1.66, 0.10, 0.37905, 0.018);
  R('paving', dx, 0.14, 3.67, 1.42, 0.10, 0.25, 0.015);
  for (const s of [-1, 1]) {
    B('navy', s * 0.88, 2.10, 3.50, 0.16, 0.17, 0.20);
    R('butter', s * 0.88, 2.10, 3.615, 0.11, 0.12, 0.05, 0.018);
    B('navy', s * 0.88, 2.21, 3.59, 0.20, 0.035, 0.12);
  }
  // Two slim exhibition banners hang from the front cornice.
  for (const [x, rect] of [[-3.94, [0, 304, 256, 208]], [3.94, [256, 304, 256, 208]]]) {
    B('navy', x, 2.22, front + 0.038, 0.35, 1.48, 0.07);
    atlasDecal(M.atlas, rect, x, 2.22, front + 0.079, 0.30, 1.40);
    B('brass', x, 3.00, front + 0.07, 0.42, 0.045, 0.12);
  }

  // A bench, potted evergreens, and a small bicycle stand ground the entry.
  const benchX = -3.00, benchZ = 2.03;
  for (const x of [benchX - 0.40, benchX + 0.40]) {
    for (const z of [benchZ - 0.13, benchZ + 0.13]) B('navy', x, 0.24, z, 0.055, 0.43, 0.055);
    B('navy', x, 0.64, benchZ - 0.22, 0.055, 0.50, 0.055);
    B('brass', x, 0.42, benchZ, 0.07, 0.07, 0.38);
  }
  for (const z of [benchZ - 0.12, benchZ, benchZ + 0.12]) R('wood', benchX, 0.46, z, 1.16, 0.065, 0.095, 0.014);
  for (const y of [0.68, 0.84]) B('wood', benchX, y, benchZ - 0.22, 1.16, 0.10, 0.045);

  function plant(x, z, height = 0.82) {
    C('clay', x, 0.16, z, 0.19, 0.30, { seg: 9 });
    C('peach', x, 0.31, z, 0.21, 0.06, { seg: 9 });
    C('soil', x, 0.346, z, 0.165, 0.014, { seg: 9 });
    C('sage', x, 0.53, z, 0.035, 0.38, { seg: 7 });
    for (const [dx0, dz0, dy, mat] of [[-0.12, 0.01, -0.12, 'sage'], [0.10, 0.04, -0.02, 'mint'], [0.01, -0.06, 0.11, 'sage']]) {
      const leaf = R(mat, x + dx0, height + dy, z + dz0, 0.24, 0.40, 0.22, 0.08);
      transform(leaf, { rotZ: dx0 < 0 ? 12 : -10, about: [x + dx0, height + dy, z + dz0] });
    }
  }
  plant(-4.00, 2.06, 0.72);
  plant(4.00, 2.06, 0.78);
  // A short U-shaped bicycle rack sits clear of the door and windows.
  for (const x of [2.82, 3.52]) {
    B('navy', x, 0.025, 2.10, 0.16, 0.05, 0.16);
    C('steel', x, 0.30, 2.10, 0.035, 0.60);
    B('steel', x, 0.60, 2.10, 0.07, 0.07, 0.07);
  }
  C('steel', 3.17, 0.60, 2.10, 0.035, 0.70, { axis: 'x' });

  // Rear staff door, AC condenser, drainpipes, meters and recycling bins.
  B('navy', 2.88, 1.15, back - 0.028, 1.02, 2.00, 0.055);
  B('wood', 2.88, 1.15, back - 0.07, 0.88, 1.88, 0.035);
  B('teal', 2.88, 1.49, back - 0.095, 0.70, 1.06, 0.015);
  B('brass', 3.20, 1.06, back - 0.12, 0.035, 0.22, 0.025);
  R('paving', 2.88, 0.10, back - 0.12, 1.18, 0.16, 0.24, 0.015);
  for (const x of [-4.30, 4.30]) {
    C('steel', x, 1.95, -2.85, 0.035, 3.38, { seg: 7, res: 0.38 });
    for (const y of [0.38, 1.50, 2.65, 3.55]) B('ivory', x, y, -2.85, 0.10, 0.045, 0.10);
  }
  // Compact AC, safely bracketed off the rear service wall.
  for (const z of [-2.65, -2.07]) B('steel', 4.29, 0.62, z, 0.24, 0.09, 0.055);
  R('ivory', 4.30, 0.98, -2.36, 0.26, 0.58, 0.84, 0.035);
  C('navy', 4.445, 0.98, -2.36, 0.22, 0.025, { axis: 'x', seg: 12 });
  C('steel', 4.462, 0.98, -2.36, 0.14, 0.015, { axis: 'x', seg: 12 });
  for (let i = 0; i < 5; i++) B('navy', 4.467, 0.98, -2.66 + i * 0.15, 0.008, 0.43, 0.015);
  B('steel', 4.27, 0.67, -1.42, 0.14, 0.38, 0.31);
  C('ivory', 4.35, 0.72, -1.42, 0.085, 0.025, { axis: 'x', seg: 8 });
  C('brass', 4.37, 0.72, -1.42, 0.018, 0.12, { axis: 'x', seg: 6 });
  for (const [x, mat] of [[-0.48, 'teal'], [0.08, 'navy']]) {
    R(mat, x, 0.40, back - 0.10, 0.42, 0.55, 0.28, 0.025);
    B('ivory', x, 0.69, back - 0.10, 0.45, 0.055, 0.29);
    B('navy', x, 0.55, back - 0.245, 0.25, 0.06, 0.008);
    for (const y of [0.23, 0.32, 0.41]) B('steel', x, y, back - 0.245, 0.28, 0.018, 0.004);
  }
  // Rooftop tank and two short capped exhausts occupy the open service deck.
  B('paving', 2.65, 3.87, -2.36, 0.92, 0.12, 0.88);
  for (const x of [2.33, 2.97]) B('steel', x, 4.02, -2.36, 0.07, 0.20, 0.07);
  C('sage', 2.65, 4.31, -2.36, 0.42, 0.60, { seg: 10, res: 0.3 });
  C('ivory', 2.65, 4.64, -2.36, 0.43, 0.06, { seg: 10, res: 0.25 });
  C('teal', 2.65, 4.37, -2.36, 0.435, 0.08, { seg: 10, res: 0.25 });
  for (const x of [-0.55, 0.08]) {
    B('paving', x + 2.1, 3.87, 0.48, 0.30, 0.12, 0.30);
    C('steel', x + 2.1, 4.12, 0.48, 0.09, 0.38, { seg: 8, res: 0.25 });
    C('navy', x + 2.1, 4.33, 0.48, 0.16, 0.055, { seg: 8, res: 0.2 });
    for (const z of [0.39, 0.48, 0.57]) B('steel', x + 2.1, 4.16, z, 0.20, 0.025, 0.025);
  }

  return {
    materials, textures,
    bake: { rays: 48, far: 1.0, strength: 0.43 },
  };
}

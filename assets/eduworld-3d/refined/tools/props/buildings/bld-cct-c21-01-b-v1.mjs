// 복사·출력점 B: retain the original two-storey shop, raised roof kiosk,
// flat parapet and broad red street canopy while making the print shop legible.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, roofTexture, concreteTexture,
  glassTexture, drawing,
} from '../../style.mjs';

const rgb = (c) => [...c.map((v) => v / 255), 1];
const hx = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const soft = { seg: 1, res: 0.78 };

function roofQuad(material, vertices, outward) {
  let v = vertices.slice();
  const sub = (a, b) => a.map((q, i) => q - b[i]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a.reduce((s, q, i) => s + q * b[i], 0);
  let n = cross(sub(v[1], v[0]), sub(v[2], v[0]));
  if (dot(n, outward) < 0) {
    v = v.length === 3 ? [v[0], v[2], v[1]] : [v[0], v[3], v[2], v[1]];
    n = cross(sub(v[1], v[0]), sub(v[2], v[0]));
  }
  const len = Math.hypot(...n) || 1, normal = n.map((q) => q / len);
  const part = {
    material, positions: v.flat(), normals: v.flatMap(() => normal),
    uvs: v.flatMap((q) => [q[0] / 1.1, q[2] / 1.1]), indices: v.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3],
    box: { min: [0, 1, 2].map((k) => Math.min(...v.map((q) => q[k]))), max: [0, 1, 2].map((k) => Math.max(...v.map((q) => q[k]))) },
  };
  allParts().push(part);
  return part;
}

function artDecal(material, x, y, z, w, h, facing, rect, size = 512) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((q, i) => ((i % 2 ? v + q * rh : u + q * rw) / size));
  return p;
}

async function printShopArt() {
  const glass = await glassTexture({ tint: [176, 210, 221], curtain: P.ivory, seed: 211, size: 128 });
  const glassUri = `data:${glass.mime};base64,${glass.data.toString('base64')}`;
  const ink = hx(P.charcoal), teal = hx(P.teal), ivory = hx(P.ivory), cream = hx(P.cream), wood = hx(WOODS.oak.base);
  const text = (x, y, value, size, color = ink, weight = 'normal') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" font-weight="${weight}" fill="${color}">${value}</text>`;
  const rect = (x, y, w, h, color, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="512" height="512">`;
  svg += rect(0, 0, 512, 512, ivory);
  // Main enamel sign: plain neighborhood typography and a compact printer pictogram.
  svg += rect(0, 0, 512, 128, teal, 8) + `<rect x="7" y="7" width="498" height="114" rx="6" fill="none" stroke="${ivory}" stroke-width="4"/>`;
  svg += `<g transform="translate(30 19)"><rect x="8" y="10" width="72" height="58" rx="6" fill="${cream}"/><rect x="18" y="0" width="52" height="29" rx="3" fill="#e5dfce"/><path d="M20 42h48v34H20z" fill="#f8f4e8"/><path d="M29 51h30M29 59h24" stroke="${teal}" stroke-width="4"/><circle cx="67" cy="34" r="4" fill="#e88f72"/></g>`;
  svg += text(319, 65, '동네 복사·출력', 48, ivory, 'bold') + text(319, 99, '복사 · 컬러출력 · 제본', 20, '#f4dfaa');

  // Two warm-lit shop displays: copy machine, paper stacks, sample cards and shelves.
  for (const [ox, label] of [[0, '복사 · 제본'], [256, '컬러 출력']]) {
    svg += `<g transform="translate(${ox} 128)"><image href="${glassUri}" x="0" y="0" width="256" height="192" preserveAspectRatio="none"/>`;
    svg += rect(12, 25, 232, 154, '#fff6e5', 6) + rect(12, 25, 232, 27, '#e7e0cf', 5);
    svg += text(128, 46, label, 18, teal, 'bold');
    svg += `<path d="M20 102h216M20 153h216" stroke="${wood}" stroke-width="8"/>`;
    if (ox === 0) {
      svg += rect(30, 68, 86, 58, '#bac8c7', 6) + rect(40, 59, 68, 19, '#f7f3e8', 3) + rect(42, 88, 63, 8, '#809a9b', 2);
      svg += rect(49, 102, 48, 18, '#f4eee0', 2) + text(72, 115, '복사', 12, teal, 'bold');
      svg += rect(132, 74, 94, 24, '#f6f0df', 2) + rect(137, 69, 84, 5, '#d6c8ab') + rect(132, 99, 94, 27, '#e7ddc7', 2);
      svg += text(179, 117, 'A4 용지', 14, ink);
      svg += rect(36, 133, 28, 14, '#dfb77a', 2) + rect(70, 133, 28, 14, '#96c7bd', 2) + rect(104, 133, 28, 14, '#e6977e', 2);
    } else {
      for (let i = 0; i < 4; i++) {
        const x = 30 + i * 49;
        svg += rect(x, 67, 37, 45, ['#e8b3a3', '#a9cbb8', '#e9d091', '#b9b0d6'][i], 3);
        svg += `<path d="M${x + 7} 79h23M${x + 7} 87h18M${x + 7} 95h21" stroke="#fff9ec" stroke-width="4"/>`;
      }
      svg += rect(35, 120, 84, 25, '#f7f0df', 3) + text(77, 138, '컬러 샘플', 14, teal);
      svg += rect(133, 119, 88, 27, '#f4e6ca', 3) + text(177, 138, '제본 가능', 13, ink);
    }
    svg += `<path d="M16 12L112 178M145 12l95 151" stroke="#fff" stroke-width="7" opacity=".22"/></g>`;
  }

  // Upper-floor windows use a restrained opaque reflection with curtain edges.
  for (let i = 0; i < 4; i++) {
    const x = i * 128;
    svg += `<g transform="translate(${x} 320)"><image href="${glassUri}" x="0" y="0" width="128" height="128" preserveAspectRatio="none"/><rect x="8" y="9" width="112" height="110" rx="4" fill="#fffaf0" opacity=".20"/><path d="M64 8v112M8 64h112" stroke="${ivory}" stroke-width="5"/><path d="M13 15h32M82 112h29" stroke="#fff" stroke-width="4" opacity=".8"/></g>`;
  }
  svg += rect(0, 448, 128, 64, '#365c62', 5) + text(64, 490, '21-07', 27, ivory, 'bold');
  svg += rect(128, 448, 192, 64, '#fff5dd', 7) + text(224, 489, '영업중', 30, teal, 'bold');
  svg += rect(320, 448, 192, 64, '#e9dfc9', 6) + text(416, 476, '빠른 인쇄', 18, teal, 'bold') + text(416, 499, '문서 · 사진', 15, ink);
  svg += `</svg>`;
  return drawing(svg, 512, 512);
}

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h, ex = row.entrance.x, ez = row.entrance.z;
  const M = { wall: 0, roof: 1, stone: 2, art: 3, trim: 4, teal: 5, red: 6, dark: 7, metal: 8, brass: 9, wood: 10, leaf: 11, pot: 12, warm: 13, brick: 14, blue: 15 };
  const textures = [
    await plasterTexture([239, 229, 203], { seed: 211, size: 256 }),
    await roofTexture([83, 105, 112], { rows: 8, seed: 212, size: 256 }),
    await concreteTexture(P.sand, { seed: 213, size: 128 }),
    await printShopArt(),
  ];
  const materials = [
    { name: 'Warm cream rendered walls', texture: 0 }, { name: 'Deep blue-grey tiled roof', texture: 1 },
    { name: 'Warm concrete and cut stone', texture: 2 }, { name: 'Print displays and Korean shop lettering', texture: 3 },
    { name: 'Ivory painted window frames', color: rgb(P.ivory) }, { name: 'Muted teal joinery', color: rgb(P.teal) },
    { name: 'Terracotta red canopy', color: rgb([196, 119, 91]) }, { name: 'Recesses and dark glass edges', color: rgb(P.charcoal) },
    { name: 'Painted steel', color: rgb(P.steel) }, { name: 'Warm brass fittings', color: rgb(P.brass) },
    { name: 'Oak street furniture', color: rgb(WOODS.oak.base) }, { name: 'Leaf green', color: rgb(P.sage) },
    { name: 'Clay planters', color: rgb(P.clay) }, { name: 'Warm lamp glass', color: rgb(P.butter) },
    { name: 'Soft warm brick base', color: rgb([190, 139, 116]) }, { name: 'Dusty blue utility paint', color: rgb([127, 158, 170]) },
  ];
  const B = (mat, x, y, z, w, h, d, opt) => box(M[mat], x, y, z, w, h, d, opt);
  const R = (mat, x, y, z, w, h, d, r = 0.025) => roundedBox(M[mat], x, y, z, w, h, d, r, soft);
  const C = (mat, x, y, z, radius, length, opt = {}) => cylinder(M[mat], x, y, z, radius, length, { seg: 8, res: 0.4, ...opt });
  const A = (key, x, y, z, w, h, facing = '+z') => artDecal(M.art, x, y, z, w, h, facing, key);

  const front = ez, back = -D / 2 + 0.055, side = W / 2 - 0.20;
  const bodyD = front - back, bodyZ = (front + back) / 2;
  // Original two-storey rectangular mass, raised roof kiosk and full flat parapet.
  B('stone', 0, 0.09, bodyZ, W - 0.34, 0.18, bodyD + 0.04);
  B('wall', 0, 2.36, bodyZ, W - 0.40, 4.12, bodyD, { uv: 1.5, res: 0.82 });
  B('brick', 0, 0.30, bodyZ, W - 0.35, 0.38, bodyD + 0.05, { uv: 1.1 });
  B('stone', 0, 0.52, bodyZ, W - 0.34, 0.07, bodyD + 0.06);
  // Broad, level roof deck with the same raised cream edge as the original.
  B('roof', 0, 4.56, 0, W, 0.12, D);
  for (const z of [-D / 2 + 0.06, D / 2 - 0.06]) B('wall', 0, 4.70, z, W, 0.23, 0.12);
  for (const x of [-W / 2 + 0.06, W / 2 - 0.06]) B('wall', x, 4.70, 0, 0.12, 0.23, D - 0.20);
  for (const z of [-D / 2 + 0.06, D / 2 - 0.06]) B('stone', 0, 4.84, z, W - 0.08, 0.07, 0.12);
  for (const x of [-W / 2 + 0.06, W / 2 - 0.06]) B('stone', x, 4.84, 0, 0.12, 0.07, D - 0.20);
  B('wall', 0, 4.82, -0.20, 1.97, 0.40, 1.73);
  B('trim', 0, 5.04, -0.20, 2.02, 0.05, 1.78);
  const eave = 5.065, ridge = H, halfD = 0.88, cx = 0, cz = -0.20;
  // A compact gable roof on the rooftop service room, kept within the catalog height.
  roofQuad(M.roof, [[cx - 1.00, eave, cz - halfD], [cx - 1.00, eave, cz + halfD], [cx, ridge, cz + halfD], [cx, ridge, cz - halfD]], [-1, 1, 0]);
  roofQuad(M.roof, [[cx + 1.00, eave, cz + halfD], [cx + 1.00, eave, cz - halfD], [cx, ridge, cz - halfD], [cx, ridge, cz + halfD]], [1, 1, 0]);
  roofQuad(M.roof, [[cx - 1.00, eave, cz + halfD], [cx + 1.00, eave, cz + halfD], [cx, ridge, cz + halfD]], [0, 0, 1]);
  roofQuad(M.roof, [[cx + 1.00, eave, cz - halfD], [cx - 1.00, eave, cz - halfD], [cx, ridge, cz - halfD]], [0, 0, -1]);
  B('roof', 0, H - 0.018, cz, 1.52, 0.035, 0.08);

  // Second-floor frontage: preserve the three-window cadence and the small center sign.
  const upperY = 4.08, upperW = 0.93, upperH = 0.74, wallFace = front + 0.045;
  for (const [i, x] of [-1.76, -0.04, 1.68].entries()) {
    const z = wallFace + 0.03;
    B('dark', x, upperY, z, upperW + 0.10, upperH + 0.10, 0.07);
    A([0, 320, 128, 128], x, upperY, z + 0.04, upperW, upperH);
    for (const s of [-1, 1]) {
      B('trim', x + s * (upperW / 2 + 0.035), upperY, z + 0.055, 0.07, upperH + 0.13, 0.08);
      B('trim', x, upperY + s * (upperH / 2 + 0.035), z + 0.055, upperW + 0.12, 0.07, 0.08);
    }
    B('trim', x, upperY, z + 0.069, 0.035, upperH, 0.035);
    B('trim', x, upperY, z + 0.071, upperW, 0.03, 0.03);
    R('stone', x, upperY - upperH / 2 - 0.085, z + 0.08, upperW + 0.18, 0.10, 0.18, 0.018);
    B('trim', x, upperY + upperH / 2 + 0.11, z + 0.03, upperW + 0.12, 0.09, 0.11);
  }
  // Opaque storefront panes with print stock, machine silhouettes and timber sills.
  function frontWindow(x, key, w = 1.30, h = 1.30, y = 1.36) {
    const z = front + 0.072;
    B('dark', x, y, z, w + 0.13, h + 0.13, 0.075);
    A(key, x, y, z + 0.043, w, h);
    for (const s of [-1, 1]) {
      B('trim', x + s * (w / 2 + 0.035), y, z + 0.065, 0.07, h + 0.15, 0.08);
      B('trim', x, y + s * (h / 2 + 0.035), z + 0.065, w + 0.14, 0.07, 0.08);
    }
    B('trim', x, y, z + 0.08, 0.045, h, 0.04);
    B('trim', x, y + 0.12, z + 0.08, w, 0.035, 0.04);
    R('stone', x, y - h / 2 - 0.09, z + 0.09, w + 0.22, 0.11, 0.20, 0.018);
    B('teal', x, y + h / 2 + 0.105, z + 0.02, w + 0.18, 0.10, 0.12);
  }
  frontWindow(-1.69, [0, 128, 256, 192], 1.34, 1.28, 1.34);
  frontWindow(1.53, [256, 128, 256, 192], 1.30, 1.28, 1.34);

  // Door exactly at the catalog entrance; recessed dark jamb, glass, handle, threshold and warm sconce.
  R('trim', ex, 1.12, ez + 0.045, 1.04, 2.15, 0.16, 0.028);
  B('teal', ex, 1.12, ez + 0.14, 0.84, 1.96, 0.065);
  A([128, 320, 128, 128], ex, 1.49, ez + 0.18, 0.66, 1.08);
  for (const dx of [-0.35, 0.35]) B('trim', ex + dx, 1.48, ez + 0.208, 0.035, 1.07, 0.035);
  B('trim', ex, 1.04, ez + 0.211, 0.72, 0.035, 0.035);
  B('trim', ex, 1.91, ez + 0.211, 0.72, 0.035, 0.035);
  B('metal', ex + 0.27, 1.04, ez + 0.235, 0.035, 0.28, 0.025);
  B('brass', ex + 0.21, 1.04, ez + 0.252, 0.14, 0.035, 0.035);
  A([128, 448, 192, 64], ex, 1.78, ez + 0.225, 0.37, 0.12);
  B('stone', ex, 0.08, ez + 0.16, 1.18, 0.16, 0.48);
  B('stone', ex, 0.035, ez + 0.32, 1.30, 0.07, 0.20);
  B('dark', ex, 0.124, ez + 0.25, 0.75, 0.012, 0.20);
  A([0, 448, 128, 64], ex + 0.37, 2.28, ez + 0.11, 0.47, 0.24);
  R('dark', ex - 0.67, 2.18, ez + 0.14, 0.17, 0.24, 0.11, 0.028);
  R('warm', ex - 0.67, 2.18, ez + 0.205, 0.105, 0.15, 0.035, 0.018);

  // Wide rust-red canopy and two slender posts, the original street-facing signature.
  const canopyW = W - 0.22, canopyY = 2.72, canopyZ = D / 2 - 0.30;
  for (let i = 0; i < 12; i++) {
    const x = -canopyW / 2 + (i + 0.5) * canopyW / 12;
    const awningMat = i % 2 ? 'red' : 'trim';
    const p = B(awningMat, x, canopyY, canopyZ, canopyW / 12 + 0.008, 0.075, 0.58);
    transform(p, { rotX: 7, about: [x, canopyY, canopyZ] });
    B(awningMat, x, 2.60, D / 2 - 0.025, canopyW / 12 + 0.008, 0.17, 0.045);
  }
  B('wood', 0, 2.65, front + 0.12, canopyW - 0.16, 0.11, 0.10);
  for (const x of [-W / 2 + 0.28, W / 2 - 0.28]) {
    B('wood', x, 1.30, D / 2 - 0.12, 0.075, 2.60, 0.075);
    B('wood', x, 2.58, D / 2 - 0.28, 0.075, 0.07, 0.36);
    B('stone', x, 0.06, D / 2 - 0.12, 0.24, 0.12, 0.24);
  }
  // Upper sign mounted above the canopy, with brackets visible from the street.
  for (const x of [-1.55, 1.55]) B('teal', x, 3.23, front + 0.10, 0.055, 0.35, 0.08);
  R('trim', 0, 3.32, front + 0.14, 3.72, 0.60, 0.14, 0.035);
  A([0, 0, 512, 128], 0, 3.32, front + 0.22, 3.55, 0.54);
  // Little wall plaque beside the entrance, over the canopy fascia line.
  R('teal', 2.23, 2.97, front + 0.07, 0.50, 0.27, 0.08, 0.018);
  A([0, 448, 128, 64], 2.23, 2.97, front + 0.12, 0.43, 0.19);

  // Side windows keep the visible right elevation active, with frame and projecting sill.
  function sideWindow(sx, z, y = 3.35, w = 0.84, h = 0.88) {
    const x = sx * (side + 0.025), facing = sx > 0 ? '+x' : '-x', face = x + sx * 0.04;
    B('dark', face, y, z, 0.075, h + 0.12, w + 0.12);
    A([256, 320, 128, 128], face + sx * 0.04, y, z, w, h, facing);
    for (const s of [-1, 1]) {
      B('trim', face + sx * 0.05, y + s * (h / 2 + 0.035), z, 0.09, 0.07, w + 0.14);
      B('trim', face + sx * 0.05, y, z + s * (w / 2 + 0.035), 0.09, h + 0.14, 0.07);
    }
    B('trim', face + sx * 0.06, y, z, 0.045, h, 0.04);
    R('stone', face + sx * 0.03, y - h / 2 - 0.08, z, 0.12, 0.10, w + 0.20, 0.018);
  }
  sideWindow(1, 1.04, 3.63, 0.92, 0.82);
  sideWindow(1, -0.67, 3.63, 0.92, 0.82);
  sideWindow(1, 1.04, 1.31, 0.94, 1.16);
  sideWindow(1, -0.67, 1.31, 0.94, 1.16);
  sideWindow(-1, 0.00, 3.65, 0.96, 0.82);
  sideWindow(-1, -0.45, 1.32, 0.96, 1.12);

  // Roof rainwater details: gutters sit on the parapet and pipes terminate at grade.
  for (const x of [-W / 2 + 0.11, W / 2 - 0.11]) {
    C('metal', x, 2.37, back + 0.04, 0.032, 4.48);
    for (const y of [0.47, 1.45, 2.48, 3.43, 4.48]) B('brass', x - Math.sign(x) * 0.035, y, back + 0.075, 0.08, 0.035, 0.09);
    C('metal', x, 4.54, back + 0.05, 0.032, 0.10, { axis: 'z' });
  }
  B('metal', 0, 4.56, D / 2 - 0.055, W - 0.20, 0.045, 0.07);
  // Small rooftop exhaust and a low water tank, visually subordinate to the original gable.
  B('stone', -0.68, 4.66, -1.50, 0.57, 0.08, 0.54);
  R('blue', -0.68, 4.89, -1.50, 0.48, 0.43, 0.46, 0.06);
  B('trim', -0.68, 5.12, -1.50, 0.38, 0.035, 0.35);
  A([320, 448, 192, 64], -0.68, 4.89, -1.258, 0.32, 0.12, '+z');
  B('stone', 0.70, 4.65, -1.42, 0.34, 0.055, 0.34);
  C('metal', 0.70, 4.80, -1.42, 0.075, 0.25);
  C('roof', 0.70, 4.95, -1.42, 0.13, 0.045);

  // Condenser on right wall: solid housing, slatted grille, pipes and metal brackets.
  const acX = side + 0.015;
  R('trim', acX + 0.04, 1.84, -1.50, 0.25, 0.55, 0.78, 0.035);
  B('metal', acX + 0.11, 1.84, -1.50, 0.025, 0.42, 0.66);
  C('metal', acX + 0.14, 1.84, -1.50, 0.15, 0.025, { axis: 'x' });
  for (let i = 0; i < 5; i++) B('dark', acX + 0.155, 1.63 + i * 0.09, -1.50, 0.018, 0.02, 0.59);
  for (const z of [-1.80, -1.20]) B('metal', acX + 0.025, 1.53, z, 0.30, 0.045, 0.055);
  C('metal', acX + 0.09, 1.94, -0.99, 0.025, 0.82, { axis: 'z' });
  C('metal', acX + 0.09, 1.55, -0.99, 0.025, 0.20, { axis: 'y' });

  // Neat, compact street props fit between the shop and canopy posts.
  const propZ = D / 2 - 0.20;
  // Paper sample stand / parcel crate at the left, recalling the original box prop.
  R('wood', -2.24, 0.26, propZ, 0.56, 0.42, 0.34, 0.035);
  for (let i = 0; i < 4; i++) B(i % 2 ? 'trim' : 'stone', -2.24, 0.49 + i * 0.035, propZ + 0.02, 0.34, 0.018, 0.24);
  B('teal', -2.24, 0.18, propZ + 0.18, 0.42, 0.045, 0.035);
  // Low bicycle rack and a tiny printed A-board by the storefront.
  for (const x of [0.94, 1.31, 1.68]) {
    C('metal', x, 0.18, propZ, 0.018, 0.36);
    C('metal', x, 0.35, propZ, 0.018, 0.36, { axis: 'z' });
  }
  const board = R('wood', -0.97, 0.46, propZ, 0.45, 0.70, 0.06, 0.02);
  A([320, 448, 192, 64], -0.97, 0.48, propZ + 0.04, 0.37, 0.40);
  transform(board, { rotX: -5, about: [-0.97, 0.46, propZ] });
  for (const x of [-1.78, 2.28]) {
    R('pot', x, 0.18, propZ, 0.30, 0.34, 0.28, 0.045);
    C('leaf', x, 0.46, propZ, 0.12, 0.28);
    for (const dx of [-0.10, 0.04, 0.12]) {
      const leaf = R('leaf', x + dx, 0.61 + Math.abs(dx) * 0.2, propZ, 0.13, 0.19, 0.11, 0.035);
      transform(leaf, { rotZ: dx < 0 ? -20 : 22, about: [x + dx, 0.61 + Math.abs(dx) * 0.2, propZ] });
    }
  }
  // Meter box and a slim rear service door finish the quieter back elevation.
  B('trim', 1.84, 1.42, back - 0.015, 0.42, 0.59, 0.035);
  B('metal', 1.84, 1.42, back - 0.035, 0.32, 0.45, 0.018);
  C('dark', 1.84, 1.55, back - 0.045, 0.085, 0.01, { axis: 'z' });
  B('trim', ex + 0.60, 1.10, back - 0.018, 0.83, 2.05, 0.04);
  B('teal', ex + 0.60, 1.10, back - 0.043, 0.69, 1.91, 0.018);
  B('brass', ex + 0.83, 1.06, back - 0.025, 0.03, 0.20, 0.012);
  B('stone', ex + 0.60, 0.07, back + 0.12, 1.03, 0.14, 0.24);

  return { materials, textures, bake: { rays: 48, far: 1.05, strength: 0.48 } };
}

import { allParts, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, drawing } from '../../style.mjs';

const rgba = (color) => [...color.map((v) => v / 255), 1];

function face(material, vertices) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...cross) || 1, normal = cross.map((n) => n / length), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = {
    material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap((p) => [p[0] / 1.5, (p[1] + p[2]) / 1.5]), indices,
    box: { min: [0, 1, 2].map((k) => Math.min(...vertices.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...vertices.map((p) => p[k]))) },
  };
  allParts().push(part);
  return part;
}

function wall(material, axis, fixed, lo, hi, bottom, top, holes = []) {
  const levels = [...new Set([bottom, top, ...holes.flatMap((h) => [Math.max(bottom, h.y0), Math.min(top, h.y1)])])]
    .filter((y) => y >= bottom && y <= top).sort((a, b) => a - b);
  for (let j = 1; j < levels.length; j++) {
    const y0 = levels[j - 1], y1 = levels[j];
    if (y1 - y0 < 0.001) continue;
    const open = holes.filter((h) => h.y0 < y1 && h.y1 > y0).map((h) => [Math.max(lo, h.lo), Math.min(hi, h.hi)]).sort((a, b) => a[0] - b[0]);
    let cursor = lo;
    for (const [a, b] of [...open, [hi, hi]]) {
      if (a > cursor + 0.001) {
        const span = a - cursor, center = (cursor + a) / 2;
        if (axis === 'z') box(material, center, (y0 + y1) / 2, fixed, span, y1 - y0, 0.16);
        else box(material, fixed, (y0 + y1) / 2, center, 0.16, y1 - y0, span);
      }
      cursor = Math.max(cursor, b);
    }
  }
}

function atlas(mat, x, y, z, w, h, region, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = region;
  p.uvs = p.uvs.map((value, i) => i % 2 ? (v + value * rh) / 256 : (u + value * rw) / 512);
  return p;
}

function signArt(trade) {
  const printing = trade === 'print';
  const name = printing ? '인쇄소' : '간판 제작점';
  const subtitle = printing ? '복사 · 제본 · 명함' : '디자인 · 제작 · 시공';
  const bg = printing ? '#285c50' : '#36566b';
  const emblem = printing
    ? '<path d="M25 29h49v31H25z" fill="#f3ead4"/><path d="M32 19h35v12H32zm-8 43h51v15H24z" fill="#d8b86e"/><path d="M35 67h28" stroke="#36566b" stroke-width="4"/>'
    : '<path d="M21 24h57v39H21z" fill="#f0c176"/><path d="M28 32h43v23H28z" fill="#d96d50"/><path d="M49 63v13m-17 0h35" stroke="#f3ead4" stroke-width="5"/><circle cx="38" cy="43" r="4" fill="#b6d8c5"/><circle cx="61" cy="43" r="4" fill="#b6d8c5"/>';
  const tile = (x, y, title, sub, color) => `<g transform="translate(${x} ${y})"><rect x="3" y="3" width="250" height="122" rx="13" fill="${color}" stroke="#e0bd72" stroke-width="4"/>${emblem}<text x="169" y="52" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${printing ? 34 : 29}" fill="#fff7e8">${title}</text><path d="M94 66h147" stroke="#e0bd72" stroke-width="2"/><text x="169" y="96" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#f3d995">${sub}</text></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="${bg}"/>${tile(0, 0, name, subtitle, bg)}${tile(256, 0, name, subtitle, bg)}${tile(0, 128, name, '동네 단골 · 정성 작업', '#754b36')}${tile(256, 128, name, '예약 · 상담 환영', '#795244')}</svg>`;
}

async function artTextures() {
  const sign = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="#31594e"/>` +
    `<g transform="translate(0 0)"><rect x="3" y="3" width="250" height="122" rx="13" fill="#285c50" stroke="#e0bd72" stroke-width="4"/><path d="M25 29h49v31H25z" fill="#f3ead4"/><path d="M32 19h35v12H32zm-8 43h51v15H24z" fill="#d8b86e"/><path d="M35 67h28" stroke="#36566b" stroke-width="4"/><text x="166" y="52" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="36" fill="#fff7e8">인쇄소</text><path d="M94 66h146" stroke="#e0bd72" stroke-width="2"/><text x="166" y="96" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#f3d995">복사 · 제본 · 명함</text></g>` +
    `<g transform="translate(256 0)"><rect x="3" y="3" width="250" height="122" rx="13" fill="#36566b" stroke="#e0bd72" stroke-width="4"/><path d="M21 24h57v39H21z" fill="#f0c176"/><path d="M28 32h43v23H28z" fill="#d96d50"/><path d="M49 63v13m-17 0h35" stroke="#f3ead4" stroke-width="5"/><circle cx="38" cy="43" r="4" fill="#b6d8c5"/><circle cx="61" cy="43" r="4" fill="#b6d8c5"/><text x="169" y="48" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="27" fill="#fff7e8">간판 제작점</text><path d="M94 66h146" stroke="#e0bd72" stroke-width="2"/><text x="169" y="96" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#f3d995">디자인 · 제작 · 시공</text></g>` +
    `<g transform="translate(0 128)"><rect x="3" y="3" width="250" height="122" rx="13" fill="#754b36" stroke="#e0bd72" stroke-width="4"/><path d="M25 29h49v31H25z" fill="#f3ead4"/><path d="M32 19h35v12H32zm-8 43h51v15H24z" fill="#d8b86e"/><text x="166" y="52" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="34" fill="#fff7e8">인쇄소</text><path d="M94 66h146" stroke="#e0bd72" stroke-width="2"/><text x="166" y="96" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#f3d995">동네 단골 · 정성 작업</text></g>` +
    `<g transform="translate(256 128)"><rect x="3" y="3" width="250" height="122" rx="13" fill="#795244" stroke="#e0bd72" stroke-width="4"/><path d="M21 24h57v39H21z" fill="#f0c176"/><path d="M28 32h43v23H28z" fill="#d96d50"/><path d="M49 63v13m-17 0h35" stroke="#f3ead4" stroke-width="5"/><text x="169" y="48" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="27" fill="#fff7e8">간판 제작점</text><path d="M94 66h146" stroke="#e0bd72" stroke-width="2"/><text x="169" y="96" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#f3d995">예약 · 상담 환영</text></g></svg>`, 512, 256);
  const labels = await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="#f7efd9"/><rect x="8" y="8" width="240" height="112" rx="14" fill="#31594e" stroke="#d5ad62" stroke-width="5"/><text x="128" y="78" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="35" fill="#fff7e8">영업중</text><rect x="264" y="8" width="240" height="112" rx="14" fill="#36566b" stroke="#d5ad62" stroke-width="5"/><text x="384" y="78" text-anchor="middle" font-family="sans-serif" font-size="40" fill="#fff7e8">12-3</text><rect x="8" y="136" width="240" height="112" rx="14" fill="#754b36" stroke="#d5ad62" stroke-width="5"/><text x="128" y="205" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="31" fill="#fff7e8">택배 수령</text><rect x="264" y="136" width="240" height="112" rx="14" fill="#795244" stroke="#d5ad62" stroke-width="5"/><text x="384" y="205" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="#fff7e8">맞춤 상담</text></svg>', 512, 256);
  return [sign, labels];
}

function hippedRoof(M, row, cz, depth) {
  const x = row.w / 2, zf = cz + depth / 2, zb = cz - depth / 2, eave = 2.63;
  const fl = [-x, eave, zf], fr = [x, eave, zf], bl = [-x, eave, zb], br = [x, eave, zb];
  const rl = [-x / 2, row.h, cz], rr = [x / 2, row.h, cz];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  box(M.roofEdge, 0, eave, zf, row.w, 0.12, 0.09);
  box(M.roofEdge, 0, eave, zb, row.w, 0.12, 0.09);
  for (const s of [-1, 1]) box(M.roofEdge, s * (x - 0.05), eave, cz, 0.10, 0.12, depth);
}

function rooftopGable(M, f, row) {
  const rw = f.bw * 0.36, rd = f.bd * 0.55, x = f.cx - f.bw * 0.25, z = f.cz - f.bd * 0.20;
  const bottom = 4.26, eave = 4.95, ridge = row.h, roofW = rw + 0.36, roofD = rd + 0.36;
  box(M.trim, x, 4.29, z, rw + 0.14, 0.06, rd + 0.14);
  box(M.upper, x, (bottom + eave) / 2, z, rw, eave - bottom, rd);
  const lx = x - roofW / 2, rx = x + roofW / 2, back = z - roofD / 2, front = z + roofD / 2;
  face(M.roof, [[lx, eave, front], [rx, eave, front], [rx, ridge, z], [lx, ridge, z]]);
  face(M.roof, [[rx, eave, back], [lx, eave, back], [lx, ridge, z], [rx, ridge, z]]);
  face(M.upper, [[lx, eave, front], [rx, eave, front], [x, ridge, front]]);
  face(M.upper, [[rx, eave, back], [lx, eave, back], [x, ridge, back]]);
  box(M.roofEdge, x, eave - 0.015, front, roofW, 0.10, 0.08);
  box(M.roofEdge, x, eave - 0.015, back, roofW, 0.10, 0.08);
  // A low access door and louver stay on the rooftop block's front gable end.
  box(M.door, x + 0.22, 4.61, front - 0.012, 0.43, 0.48, 0.035);
  for (const s of [-1, 1]) box(M.trim, x + 0.22 + s * 0.24, 4.61, front + 0.015, 0.045, 0.55, 0.045);
  box(M.trim, x + 0.22, 4.89, front + 0.015, 0.52, 0.045, 0.045);
  for (let i = 0; i < 3; i++) box(M.steel, x - 0.3, 4.48 + i * 0.075, front + 0.018, 0.31, 0.022, 0.025);
}

function windowFront(M, x, y, z, w, h, trade, upper = false) {
  const glassZ = z + 0.075, rimZ = z + 0.118;
  box(M.glass, x, y, glassZ, w - 0.13, h - 0.13, 0.022);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * (w / 2 - 0.0325), y, rimZ, 0.065, h, 0.075);
    box(M.trim, x, y + s * (h / 2 - 0.0325), rimZ, w - 0.13, 0.065, 0.075);
  }
  box(M.trim, x, y, rimZ + 0.038, 0.035, h - 0.13, 0.023);
  box(M.trim, x, y - 0.06, rimZ + 0.039, w - 0.13, 0.035, 0.023);
  box(M.trim, x, y - h / 2 - 0.045, z + 0.12, w + 0.13, 0.07, 0.17);
  if (!upper) {
    box(M.wood, x, y - h * 0.22, z + 0.113, w - 0.2, 0.035, 0.24);
    if (trade === 'print') {
      const colors = [M.paper, M.mint, M.blush, M.butter];
      for (let i = 0; i < 4; i++) {
        const px = x + (i - 1.5) * Math.min(0.2, (w - 0.18) / 4);
        box(colors[i], px, y - 0.17, z + 0.13, 0.13, 0.2 + (i % 2) * 0.06, 0.035);
      }
      for (const s of [-1, 1]) cylinder(s < 0 ? M.sky : M.lilac, x + s * w * 0.28, y + 0.25, z + 0.14, 0.09, 0.19, { axis: 'x', seg: 8, res: 8 });
    } else {
      for (let i = 0; i < 3; i++) {
        const px = x + (i - 1) * w * 0.27, color = [M.sky, M.coral, M.mint][i];
        box(M.wood, px, y - 0.04, z + 0.13, w * 0.22, 0.43, 0.035);
        box(color, px, y - 0.04, z + 0.154, w * 0.18, 0.34, 0.012);
      }
    }
  } else {
    for (const s of [-1, 1]) box(M.lilac, x + s * (w / 2 - 0.13), y, z + 0.108, 0.07, h - 0.16, 0.012);
  }
}

function windowSide(M, x, y, z, w, h, trade) {
  const paneX = x + 0.075, trimX = x + 0.118;
  box(M.glass, paneX, y, z, 0.022, h - 0.13, w - 0.13);
  for (const s of [-1, 1]) {
    box(M.trim, trimX, y, z + s * (w / 2 - 0.0325), 0.075, h, 0.065);
    box(M.trim, trimX, y + s * (h / 2 - 0.0325), z, 0.075, 0.065, w - 0.13);
  }
  box(M.trim, trimX + 0.038, y, z, 0.023, h - 0.13, 0.035);
  box(M.trim, trimX + 0.039, y - 0.06, z, 0.023, 0.035, w - 0.13);
  box(M.trim, x + 0.12, y - h / 2 - 0.045, z, 0.17, 0.07, w + 0.13);
  if (trade === 'sign') for (let i = -1; i <= 1; i++) box(i ? M.coral : M.sky, x + 0.113, y + i * 0.23, z, 0.035, 0.12, 0.12);
}

function mainDoor(M, x, wallFront, entrance, tall) {
  const z = entrance.z, h = tall ? 1.96 : 1.94, cy = 0.16 + h / 2;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * 0.47, cy, (wallFront + z) / 2, 0.09, h, z - wallFront);
    box(M.trim, x + s * 0.46, cy, z + 0.012, 0.075, h + 0.03, 0.09);
  }
  box(M.trim, x, 0.16 + h + 0.025, (wallFront + z) / 2, 1.02, 0.07, z - wallFront + 0.02);
  box(M.trim, x, 0.16 + h + 0.025, z + 0.012, 0.99, 0.07, 0.09);
  box(M.door, x, cy, z - 0.035, 0.82, h, 0.07);
  box(M.glass, x - 0.19, cy + 0.22, z + 0.006, 0.23, 0.48, 0.016);
  for (const s of [-1, 1]) box(M.brass, x + s * 0.29, cy, z + 0.012, 0.018, h - 0.24, 0.016);
  box(M.brass, x + 0.27, 0.99, z + 0.055, 0.035, 0.16, 0.035);
  box(M.stone, x, 0.055, z - 0.01, 1.03, 0.11, 0.34);
  box(M.stone, x, 0.12, z - 0.18, 0.92, 0.12, 0.20);
  box(M.dark, x, 0.19, z - 0.24, 0.64, 0.018, 0.15);
  box(M.steel, x + 0.65, 1.69, wallFront + 0.08, 0.20, 0.26, 0.11);
  box(M.light, x + 0.65, 1.69, wallFront + 0.145, 0.13, 0.16, 0.018);
  box(M.trim, x + 0.62, 1.56, wallFront + 0.025, 0.30, 0.17, 0.07);
  atlas(M.labels, x + 0.62, 1.56, wallFront + 0.064, 0.27, 0.13, [256, 0, 240, 112]);
  atlas(M.labels, x - 0.64, 1.8, wallFront + 0.035, 0.30, 0.12, [0, 0, 240, 112]);
}

function rearDoor(M, x, z) {
  const faceZ = z - 0.08;
  for (const s of [-1, 1]) box(M.trim, x + s * 0.38, 0.96, z - 0.035, 0.07, 1.58, 0.08);
  box(M.trim, x, 1.74, z - 0.035, 0.83, 0.07, 0.08);
  box(M.door, x, 0.93, faceZ, 0.66, 1.46, 0.07);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * 0.20, 0.92, faceZ - 0.04, 0.018, 1.22, 0.014);
  box(M.brass, x - 0.2, 0.94, faceZ - 0.075, 0.03, 0.17, 0.04);
  box(M.stone, x, 0.055, z - 0.13, 0.86, 0.11, 0.24);
  box(M.steel, x + 0.55, 1.72, z - 0.08, 0.16, 0.20, 0.12);
  box(M.light, x + 0.55, 1.72, z - 0.15, 0.11, 0.13, 0.018);
  box(M.signCase, x, 1.96, z - 0.105, 0.52, 0.22, 0.055);
  atlas(M.labels, x, 1.96, z - 0.134, 0.47, 0.17, [0, 128, 240, 112], '-z');
}

function canopyAndSign(M, f, row, tall, trade, signMat) {
  const width = tall ? row.w - 0.325 : row.w - 0.05, depth = tall ? 1.35 : 0.90;
  const y = tall ? 2.215 : 2.015, front = f.front, z = front + depth / 2 - (tall ? 0.025 : 0.02);
  box(M.canopy, f.cx, y, z, width, 0.13, depth);
  const edgeZ = z + depth / 2 - 0.0175;
  box(M.canopyEdge, f.cx, y - 0.015, edgeZ, width, 0.075, 0.035);
  const count = Math.max(5, Math.floor(width / 0.42));
  for (let i = 0; i < count; i += 2) {
    const x = f.cx - width / 2 + (i + 0.5) * width / count;
    box(M.trim, x, y - 0.015, edgeZ - 0.01, width / count * 0.48, 0.075, 0.012);
  }
  if (tall) {
    for (const s of [-1, 1]) box(M.post, f.cx + s * (width / 2 - 0.10), 1.075, row.d / 2 - 0.10, 0.10, 2.15, 0.10);
    // The broad, post-supported canopy wraps the original right-hand corner.
    box(M.canopy, f.right + 0.20, y, f.cz, 0.65, 0.13, f.bd + 0.25);
    for (const s of [-1, 1]) box(M.post, f.right + 0.20 + s * 0.24, 1.075, f.cz, 0.10, 2.15, 0.10);
  }
  const signY = tall ? 2.705 : 2.57, signZ = tall ? front + 0.395 : front + 0.10;
  const signW = tall ? 1.65 : 1.55, signH = tall ? 0.75 : 0.62;
  box(signMat, f.cx, signY, signZ, signW, signH, 0.10);
  for (const s of [-1, 1]) box(M.brass, f.cx + s * (signW / 2 - 0.10), signY, signZ + 0.055, 0.035, signH - 0.05, 0.015);
  atlas(M.sign, f.cx, signY, signZ + 0.056, signW - 0.09, signH - 0.075, [trade === 'print' ? 0 : 256, tall ? 128 : 0, 256, 128]);
}

function streetDetails(M, f, row, tall, trade) {
  const front = f.front;
  // A small printed A-board and crate occupy the left end of the original shop apron.
  const boardX = f.left + 0.48, boardZ = front + (tall ? 0.48 : 0.42);
  box(M.wood, boardX, 0.43, boardZ, 0.42, 0.63, 0.075);
  box(trade === 'print' ? M.mint : M.sky, boardX, 0.45, boardZ + 0.041, 0.34, 0.47, 0.012);
  atlas(M.labels, boardX, 0.45, boardZ + 0.049, 0.30, 0.25,
    trade === 'print' ? [0, 0, 240, 112] : [256, 128, 240, 112]);
  box(M.wood, boardX - 0.16, 0.18, boardZ, 0.045, 0.36, 0.06);
  box(M.wood, boardX + 0.16, 0.18, boardZ, 0.045, 0.36, 0.06);
  box(M.paper, f.right - 0.27, 0.19, front + 0.30, 0.35, 0.36, 0.27);
  for (let i = 0; i < 3; i++) box(i === 1 ? M.coral : M.paper, f.right - 0.36 + i * 0.09, 0.39, front + 0.30, 0.045, 0.055, 0.20);
  // Two terracotta pots, clipped within the catalogue footprint.
  for (const [x, z, scale] of [[f.left + 0.24, front + 0.37, 1], [f.right - 0.22, front + 0.32, 0.8]]) {
    cylinder(M.pot, x, 0.13 * scale, z, 0.13 * scale, 0.26 * scale, { seg: 8, res: 6 });
    cylinder(M.brass, x, 0.265 * scale, z, 0.14 * scale, 0.035 * scale, { seg: 8, res: 6 });
    box(M.leaf, x, 0.43 * scale, z, 0.035 * scale, 0.30 * scale, 0.035 * scale);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      box(i % 2 ? M.sage : M.mint, x + Math.cos(a) * 0.09 * scale, 0.39 * scale, z + Math.sin(a) * 0.06 * scale, 0.14 * scale, 0.07 * scale, 0.06 * scale);
    }
  }
  // A compact cycle stand and a pair of delivery bins give the side/rear elevation street life.
  const rackX = f.right - 0.55, rackZ = front + 0.48;
  for (const s of [-1, 1]) cylinder(M.steel, rackX + s * 0.2, 0.20, rackZ, 0.025, 0.40, { seg: 8, res: 6 });
  const hoop = cylinder(M.steel, rackX, 0.32, rackZ, 0.20, 0.025, { axis: 'x', seg: 10, res: 6, caps: false });
  transform(hoop, { rotX: 90, about: [rackX, 0.32, rackZ] });
  for (let i = 0; i < 2; i++) {
    const x = f.cx + 0.65 + i * 0.37, z = f.back + 0.09;
    box(i ? M.sage : M.navy, x, 0.22, z, 0.28, 0.44, 0.18);
    box(M.steel, x, 0.455, z, 0.31, 0.03, 0.19);
  }
}

function services(M, f, row, tall, trade) {
  const bodyTop = tall ? 4.13 : 2.63, back = f.back;
  // Wall-mounted condenser on the right wall; brackets reach back to the masonry.
  const acX = f.right + 0.09, acZ = f.cz - 0.48, acY = tall ? 2.95 : 1.90;
  for (const s of [-1, 1]) box(M.steel, f.right + 0.035, acY - 0.22, acZ + s * 0.22, 0.19, 0.045, 0.055);
  box(M.trim, acX, acY, acZ, 0.18, 0.43, 0.60);
  cylinder(M.dark, acX + 0.10, acY, acZ - 0.09, 0.14, 0.018, { axis: 'x', seg: 10, res: 6 });
  cylinder(M.steel, acX + 0.112, acY, acZ - 0.09, 0.046, 0.02, { axis: 'x', seg: 8, res: 6 });
  for (let i = 0; i < 5; i++) box(M.steel, acX + 0.105, acY - 0.14 + i * 0.07, acZ + 0.20, 0.014, 0.02, 0.12);
  // Restrained back-corner downpipes and gutter elbows.
  for (const sx of [-1, 1]) {
    const x = f.cx + sx * (f.bw / 2 - 0.08), z = back - 0.04;
    cylinder(M.pipe, x, (bodyTop + 0.18) / 2, z, 0.032, bodyTop - 0.18, { seg: 8, res: 8 });
    for (const y of [0.42, bodyTop - 0.25]) box(M.steel, x, y, z + 0.04, 0.075, 0.035, 0.075);
  }
  if (tall) {
    const tx = f.cx + f.bw * 0.28, tz = f.cz - 0.45;
    box(M.dark, tx, 4.31, tz, 0.64, 0.10, 0.58);
    cylinder(M.steel, tx, 4.56, tz, 0.25, 0.48, { seg: 10, res: 8 });
    for (const y of [4.34, 4.78]) cylinder(M.pipe, tx, y, tz, 0.26, 0.035, { seg: 10, res: 8 });
    cylinder(M.steel, tx, 4.815, tz, 0.265, 0.04, { seg: 10, res: 8 });
    box(M.pipe, tx + 0.30, 4.47, tz, 0.08, 0.04, 0.04);
    box(M.pipe, tx + 0.34, 4.38, tz, 0.04, 0.18, 0.04);
    const ventX = f.cx + f.bw * 0.30, ventZ = f.cz + 0.62;
    box(M.steel, ventX, 4.40, ventZ, 0.52, 0.24, 0.42);
    box(M.roofEdge, ventX, 4.53, ventZ, 0.58, 0.04, 0.47);
    for (let i = 0; i < 4; i++) box(M.dark, ventX, 4.34 + i * 0.045, ventZ + 0.22, 0.38, 0.018, 0.012);
  } else {
    const ventZ = f.cz - 1.18, ventY = 3.015;
    box(M.steel, f.cx + 0.70, ventY, ventZ, 0.42, 0.13, 0.31);
    box(M.roofEdge, f.cx + 0.70, ventY + 0.075, ventZ, 0.47, 0.025, 0.35);
    for (let i = 0; i < 3; i++) box(M.dark, f.cx + 0.70, ventY - 0.035 + i * 0.035, ventZ + 0.16, 0.30, 0.012, 0.012);
  }
  // Back gutter reaches the footprint edge; the left B downpipe also sets the exact outer corner.
  if (tall) {
    box(M.roofEdge, -row.w / 2 + 0.05, 4.18, back - 0.04, 0.10, 0.09, 0.10);
    cylinder(M.pipe, -row.w / 2 + 0.05, 2.15, back - 0.04, 0.05, 3.9, { seg: 8, res: 8 });
  } else {
    box(M.roofEdge, 0, 2.59, -row.d / 2 + 0.05, row.w, 0.08, 0.10);
  }
}

export default async function make(row, trade) {
  trade ??= row.name?.includes('간판') || row.short?.includes('-03-') ? 'sign' : 'print';
  const tall = row.h > 4, { w, d, h } = row;
  const f = {
    cx: tall ? -0.1375 : 0, cz: tall ? -0.5375 : -0.315,
    bw: w - (tall ? 0.775 : 0.5), bd: d - (tall ? 1.575 : 1.13),
  };
  f.left = f.cx - f.bw / 2; f.right = f.cx + f.bw / 2;
  f.front = f.cz + f.bd / 2; f.back = f.cz - f.bd / 2;
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => { M[key] = materials.length; materials.push({ name, color, ...extra }); };
  const printing = trade === 'print', accent = printing ? [40, 91, 78] : [53, 82, 103];
  add('wall', 'Warm cream masonry', rgba(tall ? [220, 205, 170] : [230, 219, 188]));
  add('upper', 'Upper floor warm ivory render', rgba(tall ? [226, 213, 182] : [230, 219, 188]));
  add('trim', 'Cream stone window and door frames', rgba([247, 238, 213]));
  add('roof', 'Original dark blue slate roofing', [0.122, 0.178, 0.202, 1]);
  add('roofEdge', 'Slate roof fascias and dark louvres', [0.105, 0.154, 0.176, 1]);
  add('canopy', tall ? 'Terracotta shop awning' : 'Original sage-green shop awning', tall ? [0.485, 0.159, 0.089, 1] : rgba([110, 133, 77]));
  add('post', 'Warm golden canopy posts and edge stripes', rgba([182, 145, 82]));
  add('door', 'Saturated dark entrance doors', printing ? [0.095, 0.24, 0.20, 1] : [0.10, 0.22, 0.32, 1]);
  add('glass', 'Flat clean mint glazing', [0.347, 0.624, 0.558, 1]);
  add('stone', 'Pale limestone plinth and steps', rgba([211, 194, 158]));
  add('wood', 'Oak fittings, display shelves and boards', rgba([156, 111, 75]));
  add('brass', 'Brass handles and warm fittings', rgba(PALETTE.brass));
  add('steel', 'Matte charcoal metal and racks', rgba([91, 96, 96]));
  add('light', 'Warm door lights', rgba(PALETTE.butter));
  add('sign', 'Korean shop sign atlas', [1, 1, 1, 1], { texture: 0 });
  add('labels', 'Korean hours and street number labels', [1, 1, 1, 1], { texture: 1 });
  add('paper', 'Bright paper and printing stock', rgba([246, 238, 215]));
  add('mint', 'Mint paper stock and signage samples', rgba(PALETTE.mint));
  add('blush', 'Blush paper stock and signage samples', rgba(PALETTE.blush));
  add('butter', 'Butter paper stock', rgba(PALETTE.butter));
  add('sky', 'Clear sky-blue sign samples', rgba(PALETTE.sky));
  add('coral', 'Coral sign samples', rgba([217, 109, 80]));
  add('lilac', 'Soft lilac paper rolls', rgba(PALETTE.lilac));
  add('signCase', 'Dark green-brown sign casing', [...accent.map((v) => v / 255), 1]);
  add('pot', 'Terracotta planters', rgba(PALETTE.clay));
  add('sage', 'Sage foliage and samples', rgba(PALETTE.sage));
  add('leaf', 'Mint foliage highlights', rgba(PALETTE.mint));
  add('dark', 'Roof equipment and condenser details', [0.29, 0.33, 0.34, 1]);
  add('vent', 'Low wide rooftop vent', [0.39, 0.43, 0.44, 1]);
  add('pipe', 'Dark painted drainpipes', [0.25, 0.31, 0.32, 1]);
  add('canopyEdge', 'Canopy fascia', tall ? [0.39, 0.12, 0.07, 1] : rgba([98, 126, 73]));
  add('mat', 'Dark doorway mat', [0.16, 0.19, 0.18, 1]);
  add('navy', 'Dark blue delivery bins', [0.12, 0.20, 0.28, 1]);
  const textures = await artTextures();
  const storeyTop = tall ? 4.13 : 2.63;
  box(M.stone, f.cx, 0.10, f.cz, f.bw + 0.14, 0.20, f.bd + 0.14);
  box(M.stone, f.cx, 0.205, f.cz, f.bw - 0.18, 0.035, f.bd - 0.18);

  const lowerOpenings = [
    { lo: (tall ? f.cx - f.bw * 0.31 : -1.29) - (tall ? 1.25 : 1.08) / 2, hi: (tall ? f.cx - f.bw * 0.31 : -1.29) + (tall ? 1.25 : 1.08) / 2, y0: 0.60, y1: 1.75 },
    { lo: (tall ? f.cx + f.bw * 0.30 : 1.29) - (tall ? 1.25 : 1.08) / 2, hi: (tall ? f.cx + f.bw * 0.30 : 1.29) + (tall ? 1.25 : 1.08) / 2, y0: 0.60, y1: 1.75 },
    { lo: row.entrance.x - 0.44, hi: row.entrance.x + 0.44, y0: 0.16, y1: tall ? 2.20 : 2.12 },
  ];
  const upperXs = tall ? [-0.31, 0, 0.30].map((v) => f.cx + v * f.bw) : [];
  const upperOpenings = upperXs.map((x) => ({ lo: x - f.bw * 0.10 / 2, hi: x + f.bw * 0.10 / 2, y0: 3.14, y1: 3.96 }));
  const groundTop = tall ? 2.15 : storeyTop;
  const baseFrontHoles = lowerOpenings.map((v) => ({ ...v, y1: Math.min(v.y1, groundTop) }));
  wall(M.wall, 'z', f.front, f.left + 0.08, f.right - 0.08, 0.20, groundTop, baseFrontHoles);
  wall(M.wall, 'z', f.back, f.left + 0.08, f.right - 0.08, 0.20, groundTop,
    [{ lo: f.cx - f.bw * 0.28 - 0.36, hi: f.cx - f.bw * 0.28 + 0.36, y0: 0.18, y1: 1.72 }]);
  wall(M.wall, 'x', f.left, f.back + 0.08, f.front - 0.08, 0.20, groundTop, []);
  wall(M.wall, 'x', f.right, f.back + 0.08, f.front - 0.08, 0.20, groundTop,
    [{ lo: f.cz - f.bd * 0.27 - 0.38, hi: f.cz - f.bd * 0.27 + 0.38, y0: 0.64, y1: 1.67 },
      { lo: f.cz + f.bd * 0.22 - 0.38, hi: f.cz + f.bd * 0.22 + 0.38, y0: 0.64, y1: 1.67 }]);
  if (tall) {
    wall(M.upper, 'z', f.front, f.left + 0.08, f.right - 0.08, groundTop, storeyTop, upperOpenings);
    wall(M.upper, 'z', f.back, f.left + 0.08, f.right - 0.08, groundTop, storeyTop, []);
    wall(M.upper, 'x', f.left, f.back + 0.08, f.front - 0.08, groundTop, storeyTop, []);
    wall(M.upper, 'x', f.right, f.back + 0.08, f.front - 0.08, groundTop, storeyTop,
      [{ lo: f.cz - f.bd * 0.27 - 0.38, hi: f.cz - f.bd * 0.27 + 0.38, y0: 2.85, y1: 3.65 }]);
    // Original flat roof deck with a thin light parapet; do not enlarge the roof form.
    box(M.roof, f.cx, 4.195, f.cz, f.bw + 0.40, 0.13, f.bd + 0.40);
    for (const s of [-1, 1]) {
      box(M.upper, f.cx + s * (f.bw / 2 + 0.20), 4.31, f.cz, 0.10, 0.26, f.bd + 0.40);
      box(M.upper, f.cx, 4.31, f.cz + s * (f.bd / 2 + 0.20), f.bw + 0.40, 0.26, 0.10);
    }
    rooftopGable(M, f, row);
  } else hippedRoof(M, row, f.cz, d - 0.73);

  const lowXs = [lowerOpenings[0], lowerOpenings[1]].map((v) => (v.lo + v.hi) / 2);
  const lowW = tall ? 1.25 : 1.08;
  lowXs.forEach((x) => windowFront(M, x, 1.17, f.front, lowW, 1.15, trade));
  upperXs.forEach((x) => windowFront(M, x, 3.55, f.front, f.bw * 0.20, 0.82, trade, true));
  for (const z of [f.cz - f.bd * 0.27, f.cz + f.bd * 0.22]) windowSide(M, f.right, 1.15, z, 0.76, 1.03, trade);
  if (tall) windowSide(M, f.right, 3.25, f.cz - f.bd * 0.27, 0.76, 0.80, trade);
  mainDoor(M, row.entrance.x, f.front, row.entrance, tall);
  rearDoor(M, f.cx - f.bw * 0.28, f.back);
  canopyAndSign(M, f, row, tall, trade, M.signCase);
  streetDetails(M, f, row, tall, trade);
  services(M, f, row, tall, trade);
  return { materials, textures, bake: { strength: 0.15 } };
}

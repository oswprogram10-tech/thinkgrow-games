import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, woodTexture, brickTexture, drawing } from '../../style.mjs';

// C01 06/07: the catalog's existing corner shops, measured from their source meshes.
// A keeps its low hip roof. B keeps its two storeys, parapet, offset gabled room,
// full-depth red porch on 100 mm posts, and right-hand return canopy.
const mix = (a, b, f) => a.map((v, i) => v * (1 - f) + b[i] * f);
const linear = (c) => c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const css = (c) => `rgb(${c.map(Math.round).join(',')})`;
const font = 'font-family="WenQuanYi Zen Hei"';

function registry() {
  const materials = [], textures = [], id = {};
  return {
    id, materials, textures,
    color(name, color) { return id[name] = materials.push({ name, color: [...linear(color), 1] }) - 1; },
    original(name, color) { return id[name] = materials.push({ name, color: [...color, 1] }) - 1; },
    async texture(name, image) {
      textures.push(await image);
      return id[name] = materials.push({ name, texture: textures.length - 1 }) - 1;
    },
  };
}

// Both atlases, oak, and the brick skirting are identical in all four GLBs.
// Only the large sign atlas uses 512 px; every small-detail image is <= 256 px.
async function sharedTextures(R) {
  await R.texture('oak', woodTexture('oak', { size: 128, marks: false, seed: 92 }));
  await R.texture('brick', brickTexture(P.clay, { size: 128, rows: 5, mortar: P.sand, seed: 92 }));
  const colors = [P.teal, mix(P.teal, P.charcoal, 0.35), P.clay, P.navy];
  const titles = ['쌀·잡곡가게', '쌀·잡곡가게', '달걀 판매점', '달걀 판매점'];
  const subs = ['우리 땅에서 자란 곡식', '매일 도정 · 산지 직송', '매일 만나는 신선한 달걀', '농장에서 온 건강한 달걀'];
  let signs = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">';
  for (let i = 0; i < 4; i++) {
    const x = i % 2 * 256, y = Math.floor(i / 2) * 128;
    signs += `<g transform="translate(${x} ${y})"><rect width="256" height="128" fill="${css(colors[i])}"/><rect x="6" y="6" width="244" height="116" rx="4" fill="none" stroke="${css(P.cream)}" stroke-width="2"/>`;
    if (i < 2) {
      signs += `<path d="M128 32v-18m0 12l-10-9m10 5l10-9" stroke="${css(P.butter)}" stroke-width="3" fill="none"/><ellipse cx="119" cy="17" rx="5" ry="2.6" fill="${css(P.butter)}"/><ellipse cx="137" cy="14" rx="5" ry="2.6" fill="${css(P.butter)}"/>`;
    } else {
      signs += `<ellipse cx="127" cy="23" rx="9" ry="12" fill="${css(P.ivory)}"/><path d="M143 28q9-9 17-1" stroke="${css(P.butter)}" stroke-width="3" fill="none"/>`;
    }
    signs += `<text x="128" y="76" ${font} text-anchor="middle" font-size="34" font-weight="bold" fill="${css(P.ivory)}">${titles[i]}</text><text x="128" y="104" ${font} text-anchor="middle" font-size="14" fill="${css(P.cream)}">${subs[i]}</text></g>`;
  }
  await R.texture('signs', drawing(signs + '</svg>', 512, 256));
  const labels = ['영업중', '국산쌀', '잡곡', '현미', '신선란', '유정란', '26-1', '26-2', '27-1', '27-2', '분리수거', '국산', '산지직송', '배달', '09-19', '도정실'];
  let tags = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">';
  for (let i = 0; i < labels.length; i++) {
    const x = i % 4 * 64, y = Math.floor(i / 4) * 64;
    tags += `<g transform="translate(${x} ${y})"><rect width="64" height="64" fill="${css(i >= 6 && i <= 9 ? P.navy : P.cream)}"/><rect x="3" y="3" width="58" height="58" rx="3" fill="none" stroke="${css(P.brass)}" stroke-width="2"/><text x="32" y="39" ${font} font-size="${labels[i].length > 3 ? 13 : 17}" text-anchor="middle" fill="${css(i >= 6 && i <= 9 ? P.ivory : P.charcoal)}">${labels[i]}</text></g>`;
  }
  await R.texture('labels', drawing(tags + '</svg>', 256, 256));
}

function cell(mat, x, y, z, w, h, face, i, cols, rows) {
  const p = decal(mat, x, y, z, w, h, face), u = i % cols / cols, v = Math.floor(i / cols) / rows;
  p.uvs = [u, v + 1 / rows, u + 1 / cols, v + 1 / rows, u + 1 / cols, v, u, v];
  return p;
}
const tag = (R, x, y, z, w, h, i, face = '+z') => cell(R.id.labels, x, y, z, w, h, face, i, 4, 4);
const tube = (m, x, y, z, radius, length, axis = 'y', seg = 8) => cylinder(m, x, y, z, radius, length, { axis, seg, res: 10 });

function face(mat, vertices, uvScale = 1) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]), b = vertices[2].map((v, k) => v - vertices[0][k]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n); n = n.map((v) => v / len);
  const p = {
    material: mat, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap((v) => [v[0] / uvScale, v[2] / uvScale]),
    indices: vertices.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3],
    box: { min: [0, 1, 2].map((k) => Math.min(...vertices.map((v) => v[k]))), max: [0, 1, 2].map((k) => Math.max(...vertices.map((v) => v[k]))) },
  };
  allParts().push(p); return p;
}

function beam(mat, a, b, width = 0.025, depth = width) {
  const mid = a.map((v, k) => (v + b[k]) / 2), d = b.map((v, k) => v - a[k]), len = Math.hypot(...d);
  const p = box(mat, ...mid, width, len, depth);
  return transform(p, { rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI, rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI, about: mid });
}

function hipRoof(R, C, H) {
  const { cx, cz, bw, bd } = C, w = bw + 0.4, d = bd + 0.4, y = 2.63, ry = H - 0.018;
  const fl = [cx - w / 2, y, cz + d / 2], fr = [cx + w / 2, y, cz + d / 2];
  const bl = [cx - w / 2, y, cz - d / 2], br = [cx + w / 2, y, cz - d / 2];
  const rl = [cx - w / 4, ry, cz], rr = [cx + w / 4, ry, cz];
  face(R.id.roof, [fl, fr, rr, rl]); face(R.id.roof, [fr, br, rr]);
  face(R.id.roof, [br, bl, rl, rr]); face(R.id.roof, [bl, fl, rl]);
  for (const s of [-1, 1]) {
    box(R.id.roof, cx, y, cz + s * d / 2, w, 0.12, 0.1);
    box(R.id.roof, cx + s * w / 2, y, cz, 0.1, 0.12, d);
  }
  // Thin standing seams follow the original slopes; they do not enlarge the roof.
  for (const s of [-1, 1]) for (let i = -3; i <= 3; i++) {
    const x = cx + i * w / 9;
    const endX = Math.max(rl[0], Math.min(rr[0], x));
    beam(R.id.roofSeam, [x, y + 0.009, cz + s * (d / 2 - 0.03)], [endX, ry - 0.008, cz + s * 0.035], 0.018, 0.014);
  }
  tube(R.id.roofSeam, cx, H - 0.018, cz, 0.018, w / 2, 'x');
}

function upperRoof(R, C, H) {
  const { cx, cz, bw, bd } = C, w = bw + 0.4, d = bd + 0.4;
  box(R.id.roof, cx, 4.195, cz, w, 0.13, d);
  for (const s of [-1, 1]) {
    box(R.id.trim, cx + s * w / 2, 4.27, cz, 0.1, 0.28, d);
    box(R.id.trim, cx, 4.27, cz + s * d / 2, w, 0.28, 0.1);
    box(R.id.sill, cx + s * w / 2, 4.405, cz, 0.1, 0.01, d);
    box(R.id.sill, cx, 4.405, cz + s * d / 2, w, 0.01, 0.1);
  }
  const rw = bw * 0.36, rd = bd * 0.55, rx = cx - bw / 4, rz = cz - bd / 5;
  box(R.id.stone, rx, 4.22, rz, rw + 0.15, 0.16, rd + 0.15);
  box(R.id.upper, rx, 4.625, rz, rw, 0.65, rd);
  const ew = rw + 0.4, ed = rd + 0.4, ey = 4.95, py = 5.65;
  face(R.id.roof, [[rx - ew / 2, ey, rz + ed / 2], [rx + ew / 2, ey, rz + ed / 2], [rx + ew / 2, py, rz], [rx - ew / 2, py, rz]]);
  face(R.id.roof, [[rx + ew / 2, ey, rz - ed / 2], [rx - ew / 2, ey, rz - ed / 2], [rx - ew / 2, py, rz], [rx + ew / 2, py, rz]]);
  for (const s of [-1, 1]) {
    face(R.id.roof, [[rx + s * ew / 2, ey - 0.1, rz - ed / 2], [rx + s * ew / 2, ey - 0.1, rz + ed / 2], [rx + s * ew / 2, py, rz]].map((v, i, a) => a[s < 0 ? i : 2 - i]));
    box(R.id.roof, rx, 4.9, rz + s * ed / 2, ew, 0.12, 0.09);
    for (let i = -2; i <= 2; i++) beam(R.id.roofSeam, [rx + i * ew / 6, ey + 0.006, rz + s * (ed / 2 - 0.02)], [rx + i * ew / 6, py + 0.004, rz + s * 0.025], 0.018, 0.014);
  }
  const crestY = H - Math.sqrt(3) * 0.025;
  transform(tube(R.id.roofSeam, rx, crestY, rz, 0.05, ew, 'x', 6), { rotX: 30, about: [rx, crestY, rz] });
  // A louvred rooftop-room vent, plus a short tank beside (never above) its ridge.
  box(R.id.trim, rx, 4.62, rz + rd / 2 + 0.028, 0.48, 0.28, 0.056);
  box(R.id.metal, rx, 4.62, rz + rd / 2 + 0.059, 0.38, 0.19, 0.009);
  for (let i = -1; i <= 1; i++) box(R.id.trim, rx, 4.62 + i * 0.052, rz + rd / 2 + 0.072, 0.39, 0.018, 0.022);
  const tx = cx + bw * 0.28, tz = cz - bd * 0.16;
  for (const dx of [-0.22, 0.22]) box(R.id.metal, tx + dx, 4.34, tz, 0.07, 0.16, 0.45);
  tube(R.id.tank, tx, 4.69, tz, 0.34, 0.58, 'y', 12);
  for (const y of [4.43, 4.64, 4.94]) tube(R.id.metal, tx, y, tz, 0.348, 0.028, 'y', 12);
  tube(R.id.tank, tx, 5.005, tz, 0.22, 0.1, 'y', 10);
  box(R.id.pipe, tx + 0.26, 4.47, tz + 0.26, 0.045, 0.42, 0.045);
}

// Window frames retain the source's 65 mm borders, 35 mm muntins and 75 mm depth.
function window(R, C, x, y, z, w, h, facing = '+z', products = false, eggShop = false) {
  const side = facing === '+x', start = allParts().length;
  const paneW = w - 0.13, paneH = h - 0.13;
  box(R.id.glass, 0, y, 0.047, paneW, paneH, 0.036);
  for (const s of [-1, 1]) {
    box(R.id.trim, s * (w / 2 - 0.0325), y, 0, 0.065, h, 0.075);
    box(R.id.trim, 0, y + s * (h / 2 - 0.0325), 0, w - 0.13, 0.065, 0.075);
  }
  box(R.id.trim, 0, y, 0.073, 0.035, paneH, 0.024);
  box(R.id.trim, 0, y - 0.0475, 0.073, paneW, 0.035, 0.024);
  box(R.id.sill, 0, y - h / 2 - 0.005, 0.06, w + 0.09, 0.07, 0.19);
  if (products) {
    // Display goods sit in the deep lower frame; the mint panes stay flat and clean.
    box(R.id.oak, 0, y - h / 2 + 0.16, 0.095, paneW - 0.04, 0.045, 0.14);
    if (eggShop) {
      for (let i = -1; i <= 1; i++) {
        box(R.id.carton, i * paneW * 0.28, y - h / 2 + 0.205, 0.105, paneW * 0.24, 0.05, 0.11);
        for (let j = -1; j <= 1; j++) egg(R.id.egg, i * paneW * 0.28 + j * 0.045, y - h / 2 + 0.26, 0.11, 0.021, 0.066);
      }
    } else {
      for (let i = -1; i <= 1; i++) {
        roundedBox(i === 0 ? R.id.sackDark : R.id.sack, i * paneW * 0.29, y - h / 2 + 0.30, 0.105, paneW * 0.22, 0.23, 0.12, 0.035, { res: 5, seg: 1 });
        tag(R, i * paneW * 0.29, y - h / 2 + 0.31, 0.17, 0.11, 0.10, i + 2);
      }
    }
  }
  for (const p of allParts().slice(start)) transform(p, { rotY: side ? 90 : 0, about: [0, 0, 0], move: [x, 0, z] });
}

function egg(mat, x, y, z, r = 0.035, h = 0.095) {
  const Pp = [], N = [], U = [], I = [], seg = 7;
  // Five small rings including the poles: 40 vertices per egg.
  for (let j = 0; j <= 4; j++) {
    const a = j / 4 * Math.PI, rr = Math.sin(a) * r * (1 - Math.cos(a) * 0.12);
    for (let i = 0; i <= seg; i++) {
      const t = i / seg * Math.PI * 2, nx = Math.sin(a) * Math.cos(t), nz = Math.sin(a) * Math.sin(t);
      Pp.push(x + rr * Math.cos(t), y + Math.cos(a) * h / 2, z + rr * Math.sin(t));
      N.push(nx, Math.cos(a), nz); U.push(i / seg, j / 4);
    }
  }
  for (let j = 0; j < 4; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i; I.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1);
  }
  allParts().push({ material: mat, positions: Pp, normals: N, uvs: U, indices: I, box: { min: [x - r, y - h / 2, z - r], max: [x + r, y + h / 2, z + r] } });
}

function doorway(R, C, row, B) {
  const { x, z } = row.entrance, wall = C.front, top = B ? 2.04 : 1.91, bottom = 0.14, height = top - bottom;
  // A narrow, weatherproof door return connects the original wall to the catalog entrance.
  for (const s of [-1, 1]) box(R.id.wall, x + s * 0.405, (top + bottom) / 2, (wall + z) / 2, 0.07, height, z - wall);
  box(R.id.trim, x, top - 0.025, (wall + z) / 2, 0.88, 0.05, z - wall + 0.055);
  for (const s of [-1, 1]) box(R.id.trim, x + s * 0.4075, (top + bottom) / 2, z - 0.02, 0.065, height, 0.075);
  box(R.id.door, x, (top + bottom) / 2 - 0.015, z - 0.025, 0.72, height - 0.10, 0.05);
  for (const dx of [-0.216, 0, 0.216]) box(R.id.brass, x + dx, (top + bottom) / 2 - 0.015, z + 0.009, 0.018, height - 0.26, 0.012);
  for (const dy of [-0.10, 0.10]) box(R.id.brass, x + 0.24, 0.98 + dy, z + 0.034, 0.025, 0.022, 0.06);
  tube(R.id.brass, x + 0.24, 0.98, z + 0.065, 0.014, 0.22);
  box(R.id.stone, x, 0.04, z - 0.06, 1.0, 0.08, 0.52);
  box(R.id.sill, x, 0.10, z - 0.115, 0.9, 0.08, 0.31);
  box(R.id.door, x - 0.13, 1.38, z + 0.024, 0.30, 0.16, 0.024);
  tag(R, x - 0.13, 1.38, z + 0.042, 0.28, 0.14, 0);
  // Porch light is fixed to the return, with a visible mounting plate and hood.
  box(R.id.metal, x + 0.50, 1.70, wall + 0.025, 0.13, 0.22, 0.05);
  box(R.id.lamp, x + 0.50, 1.70, wall + 0.080, 0.09, 0.16, 0.06);
  box(R.id.metal, x + 0.50, 1.81, wall + 0.08, 0.16, 0.035, 0.14);
  box(R.id.door, x + 0.55, 1.35, wall + 0.045, 0.24, 0.17, 0.05);
  tag(R, x + 0.55, 1.35, wall + 0.076, 0.22, 0.15, C.sign + 6);
}

function rearDoor(R, C) {
  const x = C.cx - C.bw * 0.29, z = C.back;
  for (const s of [-1, 1]) box(R.id.trim, x + s * 0.3725, 0.965, z - 0.04, 0.065, 1.57, 0.08);
  box(R.id.trim, x, 1.7175, z - 0.04, 0.68, 0.065, 0.08);
  box(R.id.door, x, 0.905, z - 0.105, 0.65, 1.45, 0.06);
  for (const dx of [-0.195, 0, 0.195]) box(R.id.brass, x + dx, 0.905, z - 0.145, 0.018, 1.25, 0.012);
  tube(R.id.brass, x - 0.2, 0.95, z - 0.18, 0.021, 0.045, 'z');
  const maxD = C.depth / 2 + z;
  box(R.id.sill, x, 0.06, z - maxD / 2, 0.92, 0.12, maxD);
  box(R.id.trim, x, 1.96, z - 0.09, 1.02, 0.065, 0.18);
  box(R.id.lamp, x + 0.55, 1.68, z - 0.065, 0.10, 0.15, 0.10);
  tag(R, x + 0.55, 1.39, z - 0.038, 0.20, 0.14, 13, '-z');
}

function canopy(R, C, B) {
  const cy = B ? 2.215 : 2.015, cw = B ? C.bw + 0.45 : C.bw + 0.2, cd = B ? 1.35 : 0.9;
  const z = C.front + cd / 2 - (B ? 0.025 : 0.02);
  box(R.id.awning, C.cx, cy, z - 0.003, cw, 0.13, cd - 0.006);
  if (B) {
    box(R.id.awning, C.cx + C.bw / 2 + 0.2, cy, C.cz, 0.65, 0.13, C.bd + 0.25);
    for (const s of [-1, 1]) {
      const x = C.cx + s * (cw / 2 - 0.1);
      box(R.id.oak, x, 1.075, z + cd / 2 - 0.1, 0.1, 2.15, 0.1);
      box(R.id.brass, x, 0.055, z + cd / 2 - 0.1, 0.1, 0.11, 0.1);
    }
  }
  const edge = z + cd / 2;
  for (let x = C.cx - cw / 2 + 0.12; x < C.cx + cw / 2 - 0.06; x += 0.30) box(R.id.stripe, x, cy, edge - 0.003, 0.085, 0.10, 0.006);
  // Original signboard location, dimensions and thickness, carried on two short stems.
  const sy = B ? 2.705 : 2.545, sz = C.front + (B ? 0.395 : 0.395);
  for (const dx of [-0.53, 0.53]) box(R.id.door, C.cx + dx, (cy + 0.065 + sy - 0.30) / 2, sz, 0.045, sy - 0.30 - cy - 0.065, 0.07);
  roundedBox(R.id.signEdge, C.cx, sy, sz, 1.65, 0.75, 0.09, 0.025, { seg: 1, res: 5 });
  cell(R.id.signs, C.cx, sy, sz + 0.051, 1.58, 0.68, '+z', C.sign, 2, 2);
}

function shopCounter(R, C, eggShop, B) {
  const x = C.cx - C.bw * 0.32, z = C.front + 0.58;
  for (const dx of [-0.43, 0.43]) box(R.id.oak, x + dx, 0.10, z, 0.065, 0.20, 0.34);
  box(R.id.oak, x, 0.375, z, 1.05, 0.55, 0.45, { uv: 0.6 });
  box(R.id.sill, x, 0.65, z, 1.07, 0.045, 0.46);
  for (const dx of [-0.35, 0, 0.35]) box(R.id.sackDark, x + dx, 0.40, z + 0.229, 0.012, 0.43, 0.012);
  if (eggShop) {
    for (let i = 0; i < 4; i++) {
      const xx = x - 0.38 + i * 0.25;
      box(R.id.carton, xx, 0.705, z, 0.21, 0.065, 0.25);
      for (const dx of [-0.055, 0.055]) for (const dz of [-0.065, 0.035]) egg(i % 2 ? R.id.egg : R.id.sack, xx + dx, 0.775, z + dz);
      for (const dz of [-0.115, 0.115]) box(R.id.oak, xx, 0.75, z + dz, 0.22, 0.04, 0.025);
    }
    tag(R, x, 0.40, z + 0.237, 0.35, 0.23, 4);
  } else {
    for (let i = 0; i < 4; i++) {
      const xx = x - 0.38 + i * 0.25;
      tube(R.id.oak, xx, 0.735, z, 0.10, 0.16, 'y', 8);
      tube(i % 2 ? R.id.grainDark : R.id.grain, xx, 0.818, z, 0.087, 0.016, 'y', 8);
      box(R.id.brass, xx + 0.02, 0.84, z + 0.018, 0.045, 0.018, 0.065);
      beam(R.id.brass, [xx + 0.02, 0.85, z + 0.035], [xx + 0.07, 0.91, z + 0.11], 0.018);
    }
    tag(R, x, 0.40, z + 0.237, 0.35, 0.23, 1);
  }
  if (B) {
    const sx = C.cx + C.bw * 0.33;
    for (const dx of [-0.30, 0.30]) box(R.id.oak, sx + dx, 0.02, C.front + 0.55, 0.07, 0.04, 0.46);
    box(R.id.oak, sx, 0.10, C.front + 0.55, 0.86, 0.12, 0.46);
    if (eggShop) {
      for (let j = 0; j < 3; j++) {
        box(R.id.carton, sx, 0.20 + j * 0.13, C.front + 0.55, 0.58, 0.10, 0.34);
        for (const dx of [-0.22, 0, 0.22]) box(R.id.oak, sx + dx, 0.255 + j * 0.13, C.front + 0.55, 0.025, 0.025, 0.34);
      }
      tag(R, sx, 0.33, C.front + 0.727, 0.27, 0.14, 5);
    } else {
      for (const dx of [-0.22, 0.22]) {
        roundedBox(R.id.sack, sx + dx, 0.39, C.front + 0.55, 0.35, 0.46, 0.30, 0.065, { seg: 1, res: 5 });
        tube(R.id.brass, sx + dx, 0.625, C.front + 0.55, 0.07, 0.02);
        tag(R, sx + dx, 0.40, C.front + 0.706, 0.19, 0.18, dx < 0 ? 1 : 3);
      }
    }
  }
}

function plant(R, x, z, size = 1) {
  tube(R.id.pot, x, 0.11 * size, z, 0.12 * size, 0.22 * size, 'y', 8);
  tube(R.id.sackDark, x, 0.218 * size, z, 0.10 * size, 0.018 * size);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    beam(R.id.leaf, [x, 0.22 * size, z], [x + Math.cos(a) * 0.09 * size, (0.40 + (i % 2) * 0.08) * size, z + Math.sin(a) * 0.09 * size], 0.035 * size, 0.055 * size);
  }
}

function flowerBox(R, x, y, z, facing = '+z', warm = false) {
  const start = allParts().length;
  for (const dx of [-0.22, 0.22]) {
    box(R.id.metal, dx, y - 0.07, 0.075, 0.035, 0.22, 0.15);
    box(R.id.metal, dx, y - 0.16, 0.12, 0.035, 0.035, 0.24);
  }
  box(R.id.oak, 0, y, 0.115, 0.61, 0.18, 0.21);
  box(R.id.sackDark, 0, y + 0.095, 0.115, 0.55, 0.02, 0.16);
  box(R.id.trim, 0, y + 0.10, 0.225, 0.64, 0.035, 0.025);
  for (let i = -1; i <= 1; i++) {
    const xx = i * 0.18, yy = y + 0.24 + (i === 0 ? 0.035 : 0);
    tube(R.id.leaf, xx, (y + 0.1 + yy) / 2, 0.12, 0.009, yy - y - 0.1);
    beam(R.id.leaf, [xx, y + 0.14, 0.12], [xx + 0.065, y + 0.21, 0.13], 0.035, 0.015);
    tube(warm ? R.id.flowerWarm : R.id.flower, xx, yy, 0.12, 0.047, 0.028, 'z', 8);
    tube(R.id.grain, xx, yy, 0.139, 0.017, 0.018, 'z', 6);
  }
  for (const p of allParts().slice(start)) transform(p, { rotY: facing === '+x' ? 90 : 0, about: [0, 0, 0], move: [x, 0, z] });
}

function services(R, C, B, eggShop) {
  const left = C.cx - C.bw / 2, right = C.cx + C.bw / 2;
  // Gutter outlets and downpipes remain inside the original roof overhangs.
  for (const x of [left + 0.12, right - 0.12]) {
    const z = C.back - 0.075, top = B ? 4.18 : 2.61;
    tube(R.id.pipe, x, top / 2, z, 0.026, top - 0.04);
    box(R.id.pipe, x, 0.09, C.back - 0.12, 0.052, 0.052, 0.14);
    for (const y of B ? [0.6, 2.1, 3.7] : [0.6, 2.15]) box(R.id.metal, x, y, z + 0.025, 0.085, 0.035, 0.07);
  }
  // Rear AC unit is wall-mounted on two brackets, with a grille and a service conduit.
  const ax = C.cx + C.bw * 0.25, az = C.back - 0.105;
  for (const dx of [-0.28, 0.28]) box(R.id.metal, ax + dx, 1.83, az + 0.035, 0.04, 0.12, 0.23);
  roundedBox(R.id.trim, ax, 2.12, az, 0.82, 0.48, 0.20, 0.035, { seg: 1, res: 5 });
  tube(R.id.metal, ax + 0.16, 2.12, az - 0.107, 0.17, 0.015, 'z', 12);
  tube(R.id.pipe, ax + 0.16, 2.12, az - 0.119, 0.118, 0.012, 'z', 10);
  for (let i = -2; i <= 2; i++) box(R.id.trim, ax + 0.16 + i * 0.052, 2.12, az - 0.133, 0.012, 0.27 - Math.abs(i) * 0.035, 0.014);
  for (let i = 0; i < 4; i++) box(R.id.pipe, ax - 0.25, 2.015 + i * 0.067, az - 0.107, 0.18, 0.015, 0.014);
  box(R.id.pipe, ax + 0.44, 1.70, C.back - 0.055, 0.04, 0.82, 0.04);
  const mx = C.cx - C.bw * 0.29 - 0.57;
  box(R.id.bin, mx, 1.14, C.back - 0.075, 0.22, 0.31, 0.15);
  box(R.id.metal, mx, 1.21, C.back - 0.157, 0.15, 0.018, 0.014);
  box(R.id.trim, mx, 1.325, C.back - 0.075, 0.26, 0.045, 0.18);
  tag(R, mx, 1.09, C.back - 0.157, 0.11, 0.08, 11, '-z');
  // Narrow bicycle stands fit between the side wall and existing eave line.
  for (let j = 0; j < 3; j++) {
    const z = C.cz + 0.1 + j * 0.32, x = left - 0.13;
    for (const dz of [-0.09, 0.09]) tube(R.id.metal, x, 0.23, z + dz, 0.018, 0.46);
    tube(R.id.metal, x, 0.46, z, 0.018, 0.18, 'z');
  }
  box(R.id.metal, left - 0.13, 0.025, C.cz + 0.42, 0.11, 0.05, 1.0);
  const bx = right + 0.125, bz = C.back + 0.45;
  roundedBox(R.id.bin, bx, 0.29, bz, 0.22, 0.58, 0.29, 0.025, { seg: 1, res: 5 });
  box(R.id.metal, bx, 0.6, bz, 0.24, 0.045, 0.31);
  tag(R, bx + 0.116, 0.33, bz, 0.21, 0.20, 10, '+x');
  plant(R, C.cx + C.bw * 0.39, C.front + 0.54, B ? 1.0 : 0.85);
  plant(R, left + 0.37, C.back - 0.13, 0.68);
  // A small slatted waiting bench on A; B uses the same corner for bulk stock.
  if (!B) {
    const x = C.cx + C.bw * 0.25, z = C.front + 0.48;
    for (const dx of [-0.34, 0.34]) for (const dz of [-0.09, 0.09]) box(R.id.metal, x + dx, 0.18, z + dz, 0.04, 0.36, 0.04);
    for (const dz of [-0.085, 0, 0.085]) box(R.id.oak, x, 0.38, z + dz, 0.86, 0.045, 0.07);
    for (const dx of [-0.34, 0.34]) box(R.id.metal, x + dx, 0.48, z - 0.12, 0.035, 0.24, 0.035);
    box(R.id.oak, x, 0.56, z - 0.12, 0.86, 0.10, 0.035);
    // A short roof vent is recessed on the back slope, below the original ridge.
    const vx = C.cx + C.bw * 0.24, vz = C.cz - 0.55;
    tube(R.id.pipe, vx, 3.04, vz, 0.07, 0.30);
    tube(R.id.roof, vx, 3.20, vz, 0.11, 0.035);
  }
}

export default async function make(row) {
  const eggShop = row.short.includes('-07-'), B = row.short.includes('-b-');
  const bw = eggShop ? (B ? 6.16 : 5.5) : (B ? 4.816 : 4.3);
  const bd = eggShop ? (B ? 3.627 : 3.9) : (B ? 3.6921 : 3.97);
  const cx = B ? -0.1375 : 0, cz = B ? -0.5375 : -0.315;
  const C = { cx, cz, bw, bd, front: cz + bd / 2, back: cz - bd / 2, depth: row.d, sign: (eggShop ? 2 : 0) + (B ? 1 : 0) };
  const R = registry();
  await sharedTextures(R);
  const wall = eggShop ? (B ? mix(P.mint, P.ivory, 0.20) : mix(P.butter, P.cream, 0.30)) : (B ? mix(P.peach, P.cream, 0.24) : P.cream);
  R.color('wall', wall); R.color('upper', B ? mix(wall, P.ivory, 0.18) : wall);
  R.color('trim', P.ivory); R.color('sill', P.cream); R.color('stone', P.sand);
  R.original('glass', [0.347, 0.624, 0.558]);
  R.original('roof', [0.122, 0.178, 0.202]);
  R.color('roofSeam', mix(P.navy, P.teal, 0.20));
  R.original('awning', B ? [0.485, 0.159, 0.089] : [0.283, 0.366, 0.181]);
  R.color('stripe', B ? P.peach : P.sage); R.original('door', [0.138, 0.262, 0.227]);
  R.color('signEdge', [P.teal, P.teal, P.clay, P.navy][C.sign]);
  R.color('brass', P.brass); R.color('metal', P.charcoal); R.color('pipe', P.warmGrey);
  R.color('tank', eggShop ? P.sky : P.teal); R.color('lamp', P.butter);
  R.color('sack', WOODS.birch.base); R.color('sackDark', WOODS.walnut.base);
  R.color('grain', P.butter); R.color('grainDark', P.clay);
  R.color('carton', P.sage); R.color('egg', P.ivory);
  R.color('leaf', mix(P.sage, P.teal, 0.40)); R.color('pot', P.clay); R.color('bin', eggShop ? P.teal : P.navy);
  R.color('flower', P.blush); R.color('flowerWarm', P.peach);

  box(R.id.stone, cx, 0.10, cz, bw + 0.15, 0.16, bd + 0.15);
  box(R.id.wall, cx, B ? 2.155 : 1.405, cz, bw, B ? 3.95 : 2.45, bd);
  // A shallow brick plinth gives the render a material change without wall noise.
  for (const s of [-1, 1]) {
    box(R.id.brick, cx, 0.30, cz + s * (bd / 2 + 0.008), bw, 0.24, 0.016, { uv: 1.5 });
    box(R.id.brick, cx + s * (bw / 2 + 0.008), 0.30, cz, 0.016, 0.24, bd, { uv: 1.5 });
  }
  if (B) {
    box(R.id.sill, cx, 2.73, C.front + 0.018, bw, 0.085, 0.036);
    box(R.id.sill, cx + bw / 2 + 0.018, 2.73, cz, 0.036, 0.085, bd);
    upperRoof(R, C, row.h);
  } else hipRoof(R, C, row.h);

  const xs = [cx - bw * 0.31, cx + bw * 0.30], winW = (bw * 0.24) + 0.13;
  for (const x of xs) window(R, C, x, 1.155, C.front + 0.045, winW, 1.21, '+z', true, eggShop);
  for (const z of [cz - bd * 0.27, cz + bd * 0.22]) window(R, C, cx + bw / 2 + 0.04, 1.14, z, 0.78, 0.98, '+x');
  if (B) for (const x of [xs[0], cx, xs[1]]) window(R, C, x, 3.555, C.front + 0.045, (bw * 0.20) + 0.13, 0.75);
  if (B) flowerBox(R, eggShop ? xs[1] : xs[0], 3.025, C.front, '+z', eggShop);
  else flowerBox(R, cx + bw / 2, 0.46, cz + bd * 0.22, '+x', eggShop);
  doorway(R, C, row, B); rearDoor(R, C); canopy(R, C, B);
  shopCounter(R, C, eggShop, B); services(R, C, B, eggShop);

  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`${row.short}: ${points} points exceeds the 10,000 point budget`);
  console.log(`${row.short}: ${points} points, ${R.textures.length} shared textures; door face (${row.entrance.x}, ${row.entrance.z}), normal (0, 1)`);
  return { materials: R.materials, textures: R.textures, bake: { strength: 0.15 } };
}

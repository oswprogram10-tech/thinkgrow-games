// prp267: original counter layouts and per-part vertex colours, with soft joinery and library details.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, paintTexture, woodTexture, metalTexture, drawing } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const linear = x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
const rgb = c => [...c.map(x => linear(x / 255)), 1];
const opts = { seg: 1, res: 8, uv: 0.8 };
const rb = (m, x, y, z, w, h, d, r = 0.006) => roundedBox(m, x, y, z, w, h, d, r, opts);

function original(short) {
  const b = readFileSync(ORIGINALS + short + '.glb');
  const length = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + length));
  const bin = b.subarray(28 + length), primitive = j.meshes[0].primitives[0];
  const read = name => {
    const a = j.accessors[primitive.attributes[name]], v = j.bufferViews[a.bufferView];
    const width = a.type === 'VEC4' ? 4 : 3;
    if (a.componentType !== 5126) throw new Error('Unexpected original accessor format');
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
      bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * 4) + k * 4)));
  };
  const positions = read('POSITION'), colors = read('COLOR_0');
  const pieces = [];
  for (let i = 0; i < positions.length; i += 36) {
    const p = positions.slice(i, i + 36);
    const min = [0, 1, 2].map(k => Math.min(...p.map(v => v[k])));
    const max = [0, 1, 2].map(k => Math.max(...p.map(v => v[k])));
    pieces.push({ center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v), color: colors[i], positions: p });
  }
  return pieces;
}

function tile(index, x, y, z, w, h, facing = '+z', turn = 0) {
  const p = decal(14, x, y, z, w, h, facing), c = index % 4, r = Math.floor(index / 4);
  const u0 = (c * 128 + 1) / 512, u1 = (c * 128 + 127) / 512;
  const v0 = (r * 128 + 1) / 512, v1 = (r * 128 + 127) / 512;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  if (turn) transform(p, { rotY: turn, about: [x, y, z] });
  return p;
}

async function atlas() {
  const text = (x, y, s, t, fill = '#526875') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei, sans-serif" font-size="${s}" text-anchor="middle" fill="${fill}">${t}</text>`;
  const signs = [
    ['안내', 'INFORMATION'], ['대출 · 반납', '함께 읽어요'], ['신간 도서', '새로 온 책'], ['계산 안내', '카드 · 현금'],
    ['이용 안내', '무엇이든 물어보세요'], ['추천 도서', '이달의 책'], ['바다 여행', '자연 관찰'], ['숲속 이야기', '그림책'],
    ['우리 동네', '함께 살아요'], ['대출 확인', '03   :   12'], ['통풍구', ''], ['도서관', 'LIBRARY'],
    ['01  그림책', ''], ['02  이야기', ''], ['대출 확인', ''], ['읽는 즐거움', 'BOOK CLUB'],
  ];
  const bookColors = ['#eee3bf', '#b8d4b5', '#e9b9ba'];
  let body = '<rect width="512" height="512" fill="#f8f4e8"/>';
  signs.forEach(([a, b], i) => {
    const c = i % 4, r = Math.floor(i / 4);
    let t = `<rect x="3" y="3" width="122" height="122" rx="9" fill="#f8f4e8"/>`;
    if (i >= 6 && i <= 8) {
      t = `<rect width="128" height="128" fill="${bookColors[i - 6]}"/><rect x="6" y="6" width="116" height="116" rx="5" fill="none" stroke="#f8f4e8" stroke-width="2"/>`;
      t += `<path d="M27 82 Q42 48 62 75 Q84 37 105 83Z" fill="#f8f4e8"/><circle cx="91" cy="31" r="10" fill="#d7ae70"/>`;
      t += text(64, 27, 16, a) + text(64, 111, 10, b);
    } else if (i === 9) {
      t = '<rect width="128" height="128" rx="8" fill="#586b75"/><rect x="8" y="8" width="112" height="51" rx="5" fill="#d2e3d9"/>' + text(64, 31, 13, a) + text(64, 50, 16, b);
      for (let q = 0; q < 12; q++) t += `<rect x="${13 + (q % 3) * 36}" y="${68 + Math.floor(q / 3) * 13}" width="29" height="8" rx="2" fill="${q === 11 ? '#bbd0b2' : '#e5dfd0'}"/>`;
    } else if (i === 10) {
      t = '<rect width="128" height="128" fill="#b6b4ae"/>';
      for (let q = 0; q < 6; q++) t += `<rect x="15" y="${14 + q * 19}" width="98" height="5" rx="2" fill="#787c78"/>`;
      for (const x of [6, 122]) for (const y of [6, 122]) t += `<circle cx="${x}" cy="${y}" r="2" fill="#666e70"/>`;
    } else if (i === 14) {
      t += text(64, 24, 15, a);
      for (let q = 0; q < 6; q++) t += `<path d="M14 ${40 + q * 11} H111" stroke="#b2b8ad" stroke-width="1.4"/>`;
      t += '<rect x="83" y="101" width="25" height="13" rx="2" fill="none" stroke="#c4908a"/>';
    } else {
      t += `<rect x="7" y="7" width="114" height="114" rx="7" fill="none" stroke="#b9b1a0" stroke-width="1.5"/>`;
      t += '<path d="M46 32 Q55 27 64 32 Q73 27 82 32 V48 Q73 43 64 48 Q55 43 46 48Z M64 32V48" fill="none" stroke="#778f82" stroke-width="2.5"/>';
      t += text(64, b ? 77 : 80, i === 4 ? 17 : 23, a) + (b ? text(64, 100, i === 4 ? 8 : 10, b) : '');
    }
    body += `<g transform="translate(${c * 128} ${r * 128})">${t}</g>`;
  });
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${body}</svg>`, 512, 512);
}

// Thin hardware stays within each original countertop's overhang.
function screw(x, y, z, side = '+z') {
  const p = cylinder(12, x, y, z, 0.0065, 0.002, { axis: 'z', seg: 8, res: 8 });
  if (side === '-z') transform(p, { rotY: 180, about: [x, y, z] });
  const dz = side === '-z' ? -0.0012 : 0.0012;
  box(13, x, y, z + dz, 0.006, 0.0011, 0.0008);
}

function handle(x, y, z, w = 0.13) {
  rb(12, x - w / 2 + 0.01, y, z, 0.016, 0.016, 0.025, 0.004);
  rb(12, x + w / 2 - 0.01, y, z, 0.016, 0.016, 0.025, 0.004);
  rb(12, x, y, z - 0.014, w, 0.014, 0.016, 0.005);
}

function rearDoors(z, w, top, cx = 0) {
  for (const s of [-1, 1]) {
    const x = cx + s * w * 0.245;
    rb(0, x, top * 0.48, z - 0.002, w * 0.477, top * 0.82, 0.016, 0.009);
    handle(x - s * w * 0.15, top * 0.75, z - 0.01);
    for (const y of [top * 0.22, top * 0.69]) rb(12, cx + s * (w / 2 - 0.035), y, z - 0.017, 0.018, 0.044, 0.008, 0.003);
  }
  tile(10, cx + w * 0.3, 0.2, z - 0.012, 0.21, 0.09, '-z');
  tile(11, cx - w * 0.3, 0.145, z - 0.012, 0.12, 0.052, '-z');
}

function cablePort(x, y, z) {
  cylinder(12, x, y - 0.0004, z, 0.024, 0.001, { seg: 12, axis: 'y', res: 8 });
  cylinder(13, x, y + 0.0002, z, 0.018, 0.0005, { seg: 12, axis: 'y', res: 8 });
  rb(12, x, y + 0.0007, z + 0.011, 0.033, 0.001, 0.007, 0.0003);
}

function topInset(x, y, z, w = 0.34, d = 0.22, index = 14) {
  // Flush writing pad / information insert: no change to the original height.
  tile(index, x, y + 0.00015, z, w, d, 'up');
}

function book(x, bottom, z, w, h, index = 6, facing = '+z', d = 0.058) {
  rb(8 + index % 3, x, bottom + h / 2, z, w, h, d, 0.004);
  rb(11, x, bottom + h / 2, z + 0.001, w - 0.013, h - 0.018, d + 0.001, 0.002);
  const f = facing === '+z' ? 1 : -1;
  box(8 + index % 3, x, bottom + h / 2, z + f * (d / 2 + 0.003), w, h, 0.006);
  tile(index, x, bottom + h / 2, z + f * (d / 2 + 0.0062), w - 0.006, h - 0.006, facing);
}

function shelfBooks(upper = false) {
  for (let i = 0; i < 4; i++) book(-0.48 + i * 0.29, 0.5225, 0.32, 0.19, 0.225 + (i % 2) * 0.027, 6 + i % 3);
  for (let i = 0; i < 3; i++) {
    const h = 0.032 + i * 0.006, y = 0.2425 + h / 2, x = -0.45 + i * 0.41;
    rb(8 + i, x, y, 0.33, 0.32, h, 0.205, 0.005);
    box(11, x, y, 0.434, 0.295, h - 0.016, 0.002);
    for (const dy of [-0.004, 0.004]) box(3, x, y + dy, 0.4351, 0.283, 0.0006, 0.0004);
    tile(6 + i, x, y + h / 2 + 0.0001, 0.33, 0.29, 0.18, 'up');
  }
  for (const x of [-0.63, 0.55]) {
    rb(12, x, 0.568, 0.32, 0.012, 0.09, 0.12, 0.003);
    rb(12, x + (x < 0 ? 0.033 : -0.033), 0.527, 0.32, 0.075, 0.008, 0.12, 0.003);
  }
  tile(12, -0.35, 0.497, 0.4651, 0.22, 0.03);
  tile(13, 0.32, 0.217, 0.4651, 0.22, 0.03);
  for (const x of [-0.73, 0.73]) for (const y of [0.22, 0.5]) screw(x, y, 0.4651);
  if (upper) {
    for (let i = 0; i < 3; i++) book(-0.35 + i * 0.29, 1.06, -0.28, 0.2, 0.29 + (i % 2) * 0.045, 6 + i);
    rb(12, -0.5, 1.102, -0.28, 0.018, 0.083, 0.17, 0.004);
    rb(12, 0.42, 1.102, -0.28, 0.018, 0.083, 0.17, 0.004);
    tile(5, 0.02, 1.579, 0.0351, 0.3, 0.039);
  }
}

function curved(pieces, row) {
  // Same annular footprint as the original's fourteen wedges, with a smooth continuous edge.
  const sx = row.w / 1.8255279064178467, sz = row.d / 0.7426528930664062;
  const center = -0.6286735439160839, angle = 1.15, n = 40;
  function ring(material, y0, y1, outer = 1, inner = 0.63, bevel = 0.008) {
    const P = [], N = [], U = [], I = [];
    const profile = [[inner + bevel, y0, 0, -1], [outer - bevel, y0, 0, -1], [outer, y0 + bevel, 1, 0], [outer, y1 - bevel, 1, 0], [outer - bevel, y1, 0, 1], [inner + bevel, y1, 0, 1], [inner, y1 - bevel, -1, 0], [inner, y0 + bevel, -1, 0], [inner + bevel, y0, 0, -1]];
    for (let q = 0; q < profile.length; q++) {
      const [r, y, nr, ny] = profile[q];
      for (let i = 0; i <= n; i++) {
        const a = -angle + i * angle * 2 / n, sn = Math.sin(a), co = Math.cos(a);
        P.push(r * sn * sx, y, (center + r * co) * sz); N.push(nr * sn, ny, nr * co); U.push((a + angle) / (angle * 2), y);
      }
    }
    for (let q = 0; q < profile.length - 1; q++) for (let i = 0; i < n; i++) {
      const a = q * (n + 1) + i, c = a + n + 1;
      I.push(a, a + 1, c + 1, a, c + 1, c);
    }
    for (const sign of [-1, 1]) {
      const a = sign * angle, sn = Math.sin(a), co = Math.cos(a), base = P.length / 3;
      for (const [r, y] of [[inner, y0], [outer, y0], [outer, y1], [inner, y1]]) {
        P.push(r * sn * sx, y, (center + r * co) * sz); N.push(sign * co, 0, -sign * sn); U.push(r, y);
      }
      I.push(...(sign > 0 ? [base, base + 2, base + 1, base, base + 3, base + 2] : [base, base + 1, base + 2, base, base + 2, base + 3]));
    }
    const min = [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k))), max = [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k)));
    allParts().push({ material, positions: P, normals: N, uvs: U, indices: I, box: { min, max } });
  }
  ring(0, 0, 0.95, 1, 0.63, 0.007);
  ring(1, 0.95, 1.01, 1, 0.63, 0.007);
  for (const a of [-0.8, -0.4, 0, 0.4, 0.8]) {
    const x = Math.sin(a) * 1.0005 * sx, z = (center + Math.cos(a) * 1.0005) * sz;
    const p = box(3, x, 0.46, z, 0.002, 0.86, 0.001);
    transform(p, { rotY: a * 180 / Math.PI, about: [x, 0.46, z] });
  }
  // A printed sign follows the curve rather than hovering in front of it.
  {
    const P = [], N = [], U = [], I = [], count = 12;
    for (let i = 0; i <= count; i++) {
      const a = (i / count - 0.5) * 0.36, r = 1.0002;
      for (const upper of [false, true]) {
        P.push(Math.sin(a) * r * sx, 0.67 + (upper ? 0.082 : -0.082), (center + Math.cos(a) * r) * sz);
        N.push(Math.sin(a), 0, Math.cos(a));
        U.push((1 + i / count * 126) / 512, (upper ? 1 : 127) / 512);
      }
      if (i < count) { const k = i * 2; I.push(k, k + 2, k + 3, k, k + 3, k + 1); }
    }
    allParts().push({ material: 14, positions: P, normals: N, uvs: U, indices: I, decal: true, box: { min: [-0.18, 0.588, 0.35], max: [0.18, 0.752, 0.372] } });
  }
  for (const s of [-1, 1]) {
    const a = s * 0.45, x = Math.sin(a) * 0.628 * sx, z = (center + Math.cos(a) * 0.628) * sz;
    const p = rb(12, x, 0.7, z, 0.11, 0.015, 0.02, 0.004);
    transform(p, { rotY: a * 180 / Math.PI, about: [x, 0.7, z] });
  }
  for (const a of [-0.82, 0, 0.82]) {
    const x = Math.sin(a) * 0.629 * sx, z = (center + Math.cos(a) * 0.629) * sz;
    const p = box(3, x, 0.47, z, 0.0018, 0.82, 0.001);
    transform(p, { rotY: a * 180 / Math.PI, about: [x, 0.47, z] });
  }
  topInset(0, 1.01, (center + 0.82) * sz, 0.28, 0.16, 14);
  for (const x of [-0.71, 0.71]) {
    const z = (center + Math.sqrt(1 - (x / sx) ** 2)) * sz;
    const start = allParts().length;
    screw(x, 0.88, z + 0.001);
    for (const p of allParts().slice(start)) transform(p, { rotY: Math.asin(x / sx) * 180 / Math.PI, about: [x, 0.88, z + 0.001] });
  }
}

export default async function make(row) {
  const pieces = original(row.short), number = Number(row.short.match(/counter-(\d+)/)[1]);
  const originalColors = [];
  for (const p of pieces) if (!originalColors.some(c => c.every((v, k) => Math.abs(v - p.color[k]) < 1e-6))) originalColors.push(p.color);
  const neutral = PALETTE.white.map(v => linear(v / 255));
  const materials = Array.from({ length: 15 }, (_, i) => ({ name: 'Counter detail ' + i, color: rgb(PALETTE.ivory) }));
  originalColors.forEach((c, i) => materials[i] = { name: ['Original body colour', 'Original ivory worktop', 'Original warm wood'][i], color: [...c.slice(0, 3).map((v, k) => v / neutral[k]), 1], texture: i === 2 || (i === 0 && number === 4) ? 1 : 0 });
  materials[3] = { name: 'Fine panel joint', color: [...originalColors[0].slice(0, 3).map(v => v * 0.76), 1] };
  materials[8] = { name: 'Book sage', color: rgb(PALETTE.sage) };
  materials[9] = { name: 'Book blush', color: rgb(PALETTE.blush) };
  materials[10] = { name: 'Book butter', color: rgb(PALETTE.butter) };
  materials[11] = { name: 'Paper page edges', color: rgb(PALETTE.ivory) };
  materials[12] = { name: 'Brushed hardware', texture: 2, color: [1, 1, 1, 1] };
  materials[13] = { name: 'Hardware recess', color: rgb(PALETTE.charcoal) };
  materials[14] = { name: 'Shared Korean library graphics', texture: 3 };
  materials[14].color = [1, 1, 1, 1];

  if (number === 5) curved(pieces, row);
  else {
    const seen = new Set();
    pieces.forEach((p, i) => {
      const key = p.center.concat(p.size).map(x => x.toFixed(5)).join(',');
      if (seen.has(key)) return; // Two original shelf side cheeks are duplicated exactly.
      seen.add(key);
      const material = originalColors.findIndex(c => c.every((v, k) => Math.abs(v - p.color[k]) < 1e-6));
      const radius = i === 1 ? 0.012 : Math.min(0.009, Math.min(...p.size) * 0.2);
      roundedBox(material, ...p.center, ...p.size, radius, { ...opts, seg: i === 1 ? 2 : 1 });
    });
    if (number === 1) {
      tile(0, -0.23, 0.64, 0.5152, 0.46, 0.23);
      for (const x of [-0.9, 0.43]) box(3, x, 0.49, 0.5151, 0.002, 0.77, 0.0008);
      rearDoors(-0.065, 1.9, 0.91, -0.23);
      rearDoors(-0.55, 0.39, 0.91, 0.99);
      topInset(-0.61, 0.99, 0.27, 0.35, 0.24);
      cablePort(0.99, 0.99, -0.36);
      tile(4, 0.99, 0.61, 0.5002, 0.24, 0.22);
      for (const x of [-1.13, 0.67]) screw(x, 0.16, 0.516);
    }
    if (number === 3) {
      tile(1, 0, 0.3, 0.3157, 0.63, 0.25);
      for (const x of [-0.7, 0.7]) screw(x, 0.43, 0.316);
      rearDoors(-0.29, 1.9, 0.71);
      topInset(-0.63, 0.79, 0.08, 0.35, 0.23);
      topInset(0.64, 0.79, 0.07, 0.24, 0.18, 9);
      // A recessed returns slot above the original ivory face panel.
      rb(12, 0.5, 0.615, 0.292, 0.52, 0.039, 0.006, 0.007);
      rb(13, 0.5, 0.615, 0.2958, 0.48, 0.019, 0.003, 0.004);
      for (const x of [-0.83, 0.83]) box(3, x, 0.4, 0.2901, 0.002, 0.55, 0.0008);
    }
    if (number === 2) {
      tile(3, -0.27, 0.59, 0.2902, 0.42, 0.23);
      rearDoors(-0.29, 1.6, 0.91);
      // The original tan raised block remains a tan raised block, with drawer joinery.
      box(2, 0.5, 1.112, 0.3251, 0.49, 0.003, 0.0007);
      rb(12, 0.5, 1.07, 0.317, 0.13, 0.014, 0.012, 0.004);
      rb(13, 0.64, 1.134, 0.3255, 0.15, 0.011, 0.004, 0.002);
      rb(11, 0.64, 1.087, 0.329, 0.075, 0.092, 0.0018, 0.0006);
      tile(14, 0.64, 1.087, 0.3301, 0.07, 0.087);
      topInset(0.5, 1.18, -0.025, 0.23, 0.27, 9);
      topInset(-0.42, 0.99, 0.08, 0.29, 0.23, 14);
      rb(13, -0.02, 1.025, 0.1, 0.15, 0.07, 0.19, 0.014);
      tile(9, -0.02, 1.0601, 0.1, 0.13, 0.17, 'up');
      for (const x of [-0.73, 0.73]) screw(x, 0.16, 0.291);
    }
    if (number === 4 || number === 6) {
      shelfBooks(number === 6);
      tile(2, 0, 0.89, 0.1852, 0.36, 0.125);
      rearDoors(-0.395, 1.6, 0.98);
      if (number === 4) topInset(0.46, 1.06, -0.15, 0.25, 0.19, 14);
    }
  }

  // Include printed faces in the exact catalog envelope, not just the kit's solid-part check.
  const parts = allParts();
  const minimum = [0, 1, 2].map(k => Math.min(...parts.map(p => Math.min(...p.positions.filter((_, i) => i % 3 === k)))));
  const maximum = [0, 1, 2].map(k => Math.max(...parts.map(p => Math.max(...p.positions.filter((_, i) => i % 3 === k)))));
  const target = [row.w, row.h, row.d], lower = [-row.w / 2, 0, -row.d / 2];
  const scale = target.map((v, k) => v / (maximum[k] - minimum[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - minimum[k]) * scale[k] + lower[k];
    }
    p.box = {
      min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))),
    };
  }
  const points = parts.reduce((s, p) => s + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds 6000`);
  const paint = await paintTexture(PALETTE.white, { size: 128, chips: 1, seed: 267 });
  // Quiet laminate microtexture: retain the material, avoid cloudy/chalky panels.
  paint.data = await sharp(paint.data).linear([0.22, 0.22, 0.22], PALETTE.white.map(v => v * 0.78)).png().toBuffer();
  paint.mime = 'image/png';
  const wood = await woodTexture({ ...WOODS.oak, base: PALETTE.white, grain: 0.026 }, { size: 128, seed: 267, marks: true });
  // Match the effective mean colour in linear light, including the neutral texture's actual pixels.
  const means = [];
  for (const texture of [paint, wood]) {
    const { data, info } = await sharp(texture.data).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const mean = [0, 0, 0];
    for (let i = 0; i < data.length; i += info.channels) for (let k = 0; k < 3; k++) mean[k] += linear(data[i + k] / 255);
    means.push(mean.map(v => v / (info.width * info.height)));
  }
  originalColors.forEach((c, i) => {
    materials[i].color = [...c.slice(0, 3).map((v, k) => v / means[materials[i].texture][k]), 1];
  });
  return {
    materials,
    textures: [
      paint,
      wood,
      await metalTexture(PALETTE.steel, { size: 64, seed: 267 }),
      await atlas(),
    ],
    bake: { strength: 0.012 },
  };
}

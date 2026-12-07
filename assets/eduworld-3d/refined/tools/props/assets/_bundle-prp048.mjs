// Library search desks and open-front returns. Original silhouettes, +z fronts,
// catalogue dimensions, and variant-specific frames are retained as one family.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

const rgb = c => c.map(v => v / 255).concat(1);
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const BIRCH = 0, OAK = 1, FRAME = 2, ACCENT = 3, RUBBER = 4, METAL = 5;
const PAPER = 6, INK = 7, MINT = 8, PEACH = 9, BLUSH = 10, SAGE = 11, PRINT = 12;
const small = { seg: 1, res: 2, uv: 0.6 };
const soft = (m, x, y, z, w, h, d, r = 0.004, opts = small) =>
  roundedBox(m, x, y, z, w, h, d, r, opts);

// One identical opaque atlas is embedded in all six GLBs. Everything uses only
// the furniture palette, including screen artwork, book jackets and Korean type.
const A = {
  screen: [0, 0, 256, 160], keyboard: [256, 0, 256, 128],
  guide: [256, 128, 128, 96], story: [384, 128, 128, 96],
  returns: [0, 160, 256, 64], search: [0, 224, 256, 48],
  gentle: [0, 272, 256, 48], card: [256, 224, 256, 64],
  n1: [0, 320, 128, 48], n2: [128, 320, 128, 48], n3: [256, 320, 128, 48],
  book: [0, 368, 256, 64], service: [256, 368, 256, 64],
  sockets: [0, 432, 192, 48], pages: [192, 432, 192, 48],
  screw: [384, 320, 48, 48], vents: [256, 288, 256, 32],
  spine1: [0, 480, 128, 32], spine2: [128, 480, 128, 32],
  spine3: [256, 480, 128, 32], mouse: [432, 320, 64, 48],
};

function print(key, x, y, z, w, h, facing = '+z', turn) {
  const p = decal(PRINT, x, y, z, w, h, facing);
  const [ax, ay, aw, ah] = A[key];
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (ax + aw * p.uvs[i]) / 512;
    p.uvs[i + 1] = (ay + ah * p.uvs[i + 1]) / 512;
  }
  if (turn) transform(p, { ...turn, about: [x, y, z] });
  return p;
}

async function atlas() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
  const text = (x, y, value, size = 20, color = c.navy, anchor = 'middle') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" font-size="${size}" font-family="WenQuanYi Zen Hei, sans-serif" font-weight="600">${value}</text>`;
  const rect = (x, y, w, h, color, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">` + rect(0, 0, 512, 512, c.ivory);
  // Search interface: large Korean title, input field, magnifying glass, results.
  s += rect(0, 0, 256, 160, c.navy, 8) + rect(5, 5, 246, 150, c.ivory, 7);
  s += rect(5, 5, 246, 39, c.teal, 6) + text(117, 33, '도서 검색', 25, c.white);
  s += `<circle cx="230" cy="24" r="5" fill="${c.butter}"/>`;
  s += rect(17, 55, 222, 32, c.white, 7) + text(28, 76, '읽고 싶은 책을 찾아요', 15, c.navy, 'start');
  s += `<circle cx="220" cy="68" r="6" fill="none" stroke="${c.navy}" stroke-width="3"/><path d="M225 73l6 7" stroke="${c.navy}" stroke-width="3"/>`;
  for (let i = 0; i < 3; i++) {
    s += rect(21 + i * 74, 99, 18, 37, [c.peach, c.mint, c.lilac][i], 2);
    s += rect(45 + i * 74, 104, 40, 5, c.sage, 2) + rect(45 + i * 74, 116, 31, 4, c.sand, 2);
    s += rect(45 + i * 74, 127, 23, 4, c.steel, 2);
  }
  // Recessed keyboard keys; the printed rows avoid hundreds of tiny meshes.
  s += rect(256, 0, 256, 128, c.steel, 10);
  for (let row = 0; row < 5; row++) for (let col = 0; col < 13; col++) {
    const x = 264 + col * 18.4, y = 7 + row * 19;
    s += rect(x, y, 15, 15, c.warmGrey, 2) + rect(x, y - 1, 15, 14, c.ivory, 2);
    if (row < 4) s += text(x + 7.5, y + 9, ['1234567890←+=', 'QWERTYUIOP[]', 'ASDFGHJKL;↵', 'ZXCVBNM,./↑'][row][col] || '·', 6);
  }
  s += rect(300, 104, 117, 14, c.ivory, 3) + text(452, 116, '한 / 영', 9);
  s += rect(256, 128, 128, 96, c.peach, 6) + text(320, 154, '이용 안내', 18);
  s += `<path d="M281 172q17-9 33 0v30q-16-9-33 0zM320 172q17-9 33 0v30q-16-9-33 0z" fill="${c.ivory}" stroke="${c.navy}" stroke-width="2"/>`;
  s += rect(384, 128, 128, 96, c.mint, 6) + text(448, 152, '숲속 이야기', 17);
  s += `<path d="M399 205l24-37 24 37zM441 209l25-42 25 42z" fill="${c.sage}"/><circle cx="486" cy="164" r="8" fill="${c.butter}"/>`;
  s += rect(0, 160, 256, 64, c.teal, 6) + text(128, 204, '도서 반납', 36, c.ivory);
  s += rect(0, 224, 256, 48, c.ivory, 4) + text(128, 258, '도서 검색', 29);
  s += rect(0, 272, 256, 48, c.ivory, 4) + text(128, 302, '책을 살며시 넣어 주세요', 19);
  s += rect(256, 224, 256, 64, c.ivory, 4) + text(325, 247, '도서관', 17) + text(325, 270, 'LIBRARY', 11);
  for (let i = 0; i < 48; i++) s += rect(388 + i * 2.2, 233, i % 3 === 0 ? 1.8 : 0.9, 38, c.navy);
  for (let i = 0; i < 3; i++) {
    s += rect(i * 128, 320, 128, 48, [c.sky, c.sage, c.blush][i], 5);
    s += text(i * 128 + 64, 355, '0' + (i + 1), 33);
  }
  s += rect(0, 368, 256, 64, c.butter, 5) + text(128, 407, '오늘도 책과 함께', 24);
  s += rect(256, 368, 256, 64, c.ivory, 4) + text(384, 392, '도서관 비품', 19) + text(384, 415, 'LIBRARY  ·  048', 14);
  s += rect(0, 432, 192, 48, c.ivory, 5);
  for (let i = 0; i < 3; i++) {
    s += `<circle cx="${28 + i * 63}" cy="456" r="17" fill="${c.steel}"/>`;
    s += rect(21 + i * 63, 451, 4, 10, c.charcoal, 2) + rect(31 + i * 63, 451, 4, 10, c.charcoal, 2);
  }
  for (let y = 434; y < 480; y += 5) s += rect(192, y, 192, 1, c.sand);
  s += rect(384, 320, 48, 48, c.steel) + `<circle cx="408" cy="344" r="15" fill="${c.warmGrey}"/><path d="M399 344h18M408 335v18" stroke="${c.charcoal}" stroke-width="3"/>`;
  s += rect(256, 288, 256, 32, c.sand);
  for (let i = 0; i < 10; i++) s += rect(265 + i * 24, 297, 16, 4, c.charcoal, 2) + rect(265 + i * 24, 307, 16, 4, c.warmGrey, 2);
  for (let i = 0; i < 3; i++) {
    s += rect(i * 128, 480, 128, 32, [c.peach, c.mint, c.lilac][i], 2);
    s += rect(i * 128 + 7, 486, 3, 20, c.ivory, 1) + rect(i * 128 + 117, 486, 3, 20, c.ivory, 1);
    s += text(i * 128 + 64, 502, ['책과 함께', '숲속 이야기', '우리의 과학'][i], 16);
  }
  s += rect(432, 320, 64, 48, c.ivory) + `<path d="M464 320v25M433 345h62" stroke="${c.warmGrey}" stroke-width="1.5"/>`;
  s += rect(460, 325, 8, 13, c.teal, 4);
  return drawing(s + '</svg>', 512, 512);
}

function screw(x, y, z, facing = '+z', size = 0.012) {
  cylinder(METAL, x, y, z, size / 2, 0.002, { axis: 'z', seg: 8, res: 2 });
  print('screw', x, y, z + (facing === '-z' ? -0.0011 : 0.0011), size * 0.9, size * 0.9, facing);
}

function book(x, y, z, w, d, thick, mat, key, rotation = 0) {
  const start = allParts().length;
  // Actual cover boards and a separate spine leave the inset page block exposed.
  for (const cy of [y + 0.0015, y + thick - 0.0015])
    soft(mat, x, cy, z, w, 0.003, d, 0.0012);
  box(mat, x, y + thick / 2, z - d / 2 + 0.002, w - 0.002, thick - 0.003, 0.004);
  box(PAPER, x + 0.001, y + thick / 2, z + 0.001, w - 0.006, thick - 0.006, d - 0.007);
  print('pages', x + 0.002, y + thick / 2, z + d / 2 - 0.0022, w - 0.012, thick - 0.007);
  print('pages', x + w / 2 - 0.0017, y + thick / 2, z + 0.001, d - 0.012, thick - 0.007, '+x');
  print(key, x, y + thick + 0.0003, z, w * 0.88, d * 0.87, 'up');
  print(['spine1', 'spine2', 'spine3'][mat % 3], x, y + thick / 2, z - d / 2 - 0.0002, w * 0.86, thick * 0.82, '-z');
  if (rotation) for (const p of allParts().slice(start)) transform(p, { rotY: rotation, about: [x, y, z] });
}

function searchDesk({ w: W, d: D, h: H }, v) {
  const topY = H - 0.13, legTop = H - 0.19, modular = v === 3;
  const lx = W * (v === 1 ? 0.4363636364 : v === 2 ? 0.4272727273 : 0.4181818182);
  const lz = D * (v === 1 ? 0.3923076923 : 0.3769230769);
  soft(BIRCH, 0, topY - 0.03, 0, W, 0.06, D, 0.018, { seg: 2, res: 0.5, uv: 1.2 });
  // Continuous front edge band and matching corner construction.
  soft(OAK, 0, topY - 0.049, D / 2 - 0.004, W - 0.045, 0.009, 0.006, 0.002);
  if (modular) {
    for (const sx of [-1, 1]) {
      soft(FRAME, sx * lx, 0.016 + (legTop - 0.016) / 2, 0, W * 0.05, legTop - 0.016, D * 0.877, 0.008,
        { seg: 1, res: 0.25, uv: 0.6 });
      soft(RUBBER, sx * lx, 0.008, 0, W * 0.052, 0.016, D * 0.84, 0.005);
    }
  } else {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      soft(FRAME, sx * lx, 0.018 + (legTop - 0.018) / 2, sz * lz, W * 0.04091, legTop - 0.018, D * 0.06923, 0.006,
        { seg: 1, res: 0.3, uv: 0.6 });
      soft(RUBBER, sx * lx, 0.009, sz * lz, W * 0.045, 0.018, D * 0.076, 0.005);
    }
  }
  for (const sz of [-1, 1]) soft(FRAME, 0, legTop - 0.015, sz * lz, lx * 2, 0.03, 0.023, 0.004);
  if (v !== 1) soft(FRAME, 0, H * 0.5315, -D * (v === 3 ? 0.38 : 0.33), lx * 2, v === 3 ? 0.065 : 0.055, 0.035, 0.005);
  if (v === 2) for (const sx of [-1, 1]) soft(FRAME, sx * lx, 0.13, 0, W * 0.04091, 0.035, D * 0.846, 0.006);
  // Keep the original shallow raised rear shelf, on two short metal posts.
  const shelfZ = -D * 0.2153846154;
  for (const sx of [-1, 1]) {
    soft(METAL, sx * W * 0.2, H - 0.085, shelfZ, W * 0.02364, 0.09, 0.03, 0.004);
    soft(FRAME, sx * W * 0.2, topY + 0.004, shelfZ, 0.048, 0.008, 0.05, 0.004);
    screw(sx * lx, legTop - 0.048, modular ? D * 0.4387 + 0.001 : lz + D * 0.03462 + 0.001);
  }
  soft(ACCENT, 0, H - 0.02, shelfZ, W * 0.5454545455, 0.04, D * 0.4615384615, 0.013,
    { seg: 2, res: 1, uv: 0.6 });
  // A low, inset catalogue touch display uses the shelf as its housing.
  soft(INK, 0, H - 0.002, shelfZ, W * 0.435, 0.005, D * 0.355, 0.009);
  print('screen', 0, H + 0.0008, shelfZ, W * 0.415, D * 0.325, 'up');
  const shelfFront = shelfZ + D * 0.2307692308;
  cylinder(MINT, W * 0.233, H - 0.019, shelfFront + 0.0006, 0.004, 0.002,
    { axis: 'z', seg: 8, res: 2 });
  for (const sx of [-1, 1]) screw(sx * W * 0.25, H - 0.019, shelfFront + 0.0003, '+z', 0.008);
  // Desktop input equipment remains comfortably below the original shelf.
  const kz = D * 0.215;
  soft(METAL, -W * 0.035, topY + 0.008, kz, W * 0.405, 0.016, D * 0.215, 0.009);
  print('keyboard', -W * 0.035, topY + 0.0163, kz, W * 0.391, D * 0.197, 'up');
  soft(ACCENT, W * 0.302, topY + 0.002, kz, W * 0.145, 0.004, D * 0.252, 0.009);
  soft(PAPER, W * 0.302, topY + 0.016, kz - 0.006, 0.047, 0.027, 0.076, 0.015, { seg: 2, res: 2 });
  print('mouse', W * 0.302, topY + 0.0297, kz - 0.015, 0.031, 0.032, 'up');
  // Grommet, visible cord run and low-profile power distribution on the rear.
  cylinder(RUBBER, W * 0.345, topY + 0.001, -D * 0.2, 0.018, 0.002, { seg: 12, res: 2 });
  soft(RUBBER, W * 0.302, topY + 0.002, D * 0.023, 0.004, 0.004, D * 0.23, 0.001);
  soft(RUBBER, W * 0.3235, topY + 0.002, -D * 0.095, W * 0.047, 0.004, 0.004, 0.001);
  soft(RUBBER, W * 0.345, topY + 0.002, -D * 0.148, 0.004, 0.004, D * 0.11, 0.001);
  soft(RUBBER, W * 0.2175, topY + 0.045, shelfZ, 0.004, 0.088, 0.004, 0.001);
  soft(METAL, W * 0.214, topY + 0.04, shelfZ, 0.013, 0.007, 0.012, 0.002);
  soft(RUBBER, W * 0.28125, topY + 0.002, -D * 0.2, W * 0.1275, 0.004, 0.004, 0.001);
  soft(RUBBER, W * 0.2175, topY + 0.002, -D * 0.2077, 0.004, 0.004, D * 0.022, 0.001);
  soft(PAPER, W * 0.14, legTop - 0.041, -lz, W * 0.24, 0.042, 0.026, 0.006);
  print('sockets', W * 0.14, legTop - 0.041, -lz - 0.0133, W * 0.222, 0.035, '-z');
  print('search', 0, topY - 0.026, D / 2 + 0.0003, 0.25, 0.042);
  print('service', -W * 0.22, legTop - 0.015, -lz - 0.0121, 0.15, 0.026, '-z');
  book(-W * 0.359, topY, D * 0.12, W * 0.141, D * 0.267, 0.018, PEACH, 'guide', v === 3 ? -6 : 4);
  // Small stamped station marker, beside the guide rather than filling the desk.
  print('n' + v, -W * 0.369, topY + 0.0004, D * 0.353, 0.081, 0.03, 'up');
}

function returnsCabinet({ w: W, d: D, h: H }, v) {
  const ow = W * 0.9195402299, t = W * 0.0517241379;
  const back = -D * 0.4453125, front = D * 0.4140625, cd = front - back, cz = (front + back) / 2;
  const bodyTop = H - 0.06, floor = 0.055;
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    soft(RUBBER, sx * (ow / 2 - t / 2), 0.008, sz * D * 0.36, t + 0.004, 0.016, 0.058, 0.005);
  for (const sx of [-1, 1]) {
    soft(OAK, sx * (ow / 2 - t / 2), (bodyTop + 0.016) / 2, cz, t, bodyTop - 0.016, cd, 0.008,
      { seg: 1, res: 0.28, uv: 1.3 });
    // Birch edge tape protects the exposed upright panel edges.
    soft(BIRCH, sx * (ow / 2 - t / 2), (bodyTop + floor) / 2, front + 0.001, t + 0.001, bodyTop - floor, 0.007, 0.003);
    for (const y of [0.11, bodyTop - 0.12]) screw(sx * (ow / 2 - t / 2), y, front + 0.0055);
  }
  soft(OAK, 0, (bodyTop + floor) / 2, back + t / 2, ow - t, bodyTop - floor, t, 0.006,
    { seg: 1, res: 0.28, uv: 1.3 });
  soft(BIRCH, 0, 0.035, cz, ow, 0.04, cd, 0.007);
  soft(BIRCH, 0, bodyTop - 0.016, cz, ow, 0.032, cd, 0.007);
  soft(BIRCH, 0, H - 0.03, 0, W, 0.06, D, 0.019, { seg: 2, res: 0.5, uv: 1.2 });
  soft(OAK, 0, H - 0.05, D / 2 - 0.006, W - 0.04, 0.008, 0.008, 0.003);
  // Original blue-green rail with the variant's one/two/three coloured badges.
  const railY = H * (0.83 / 1.11), railZ = D * 0.453125;
  soft(FRAME, 0, railY, railZ, W * 0.7126436782, 0.13, 0.035, 0.009,
    { seg: 2, res: 1, uv: 0.6 });
  for (const sx of [-1, 1]) {
    soft(METAL, sx * (ow / 2 - t), railY, front - 0.016, t, 0.047, 0.08, 0.006);
    screw(sx * W * 0.329, railY, railZ + 0.018);
  }
  const n = v;
  for (let i = 0; i < n; i++) {
    const bx = -W * 0.25 + i * W * 0.077;
    soft(ACCENT, bx, railY, railZ + 0.020, W * 0.064, 0.033, 0.006, 0.003);
    print('n' + (i + 1), bx, railY, railZ + 0.0233, W * 0.059, 0.026);
  }
  print('returns', W * (v === 3 ? 0.12 : 0.075), railY, railZ + 0.018, W * (v === 3 ? 0.31 : 0.40), 0.085);
  // A shallow sloping soft landing guide behind the original open-front rail.
  const chute = soft(ACCENT, 0, railY - 0.084, D * 0.18, W * 0.65, 0.012, D * 0.36, 0.005);
  transform(chute, { rotX: -12, about: [0, railY - 0.084, D * 0.18] });
  print('gentle', 0, H + 0.0005, D * 0.19, W * 0.57, D * 0.128, 'up');
  // Removable receiving basket. Its low front keeps the open cabinet legible.
  const bw = W * 0.66, bd = D * 0.59, bz = -D * 0.012, by = floor + 0.012;
  soft(MINT, 0, by, bz, bw, 0.024, bd, 0.012);
  for (const sx of [-1, 1]) soft(MINT, sx * (bw / 2 - 0.009), by + 0.086, bz, 0.018, 0.17, bd, 0.008);
  soft(MINT, 0, by + 0.086, bz - bd / 2 + 0.009, bw, 0.17, 0.018, 0.008);
  soft(MINT, 0, by + 0.062, bz + bd / 2 - 0.009, bw, 0.126, 0.018, 0.008);
  soft(FRAME, 0, by + 0.126, bz + bd / 2 - 0.009, bw, 0.008, 0.021, 0.003);
  soft(FRAME, 0, by + 0.073, bz + bd / 2 + 0.0005, bw * 0.24, 0.027, 0.003, 0.009);
  soft(PAPER, 0, by + 0.060, bz + bd / 2 + 0.0025, bw * 0.20, 0.004, 0.003, 0.001);
  print('book', 0, by + 0.024, bz + bd / 2 + 0.0007, bw * 0.66, 0.039);
  // Two offset stacks with visible page blocks and individually drawn jackets.
  book(-W * 0.14, by + 0.012, -D * 0.003, W * 0.29, D * 0.39, 0.045, PEACH, 'guide', -5);
  book(-W * 0.14, by + 0.057, -D * 0.005, W * 0.28, D * 0.37, 0.043, BLUSH, 'story', 4);
  book(-W * 0.14, by + 0.100, -D * 0.004, W * 0.275, D * 0.375, 0.041, SAGE, 'guide', -3);
  book(-W * 0.14, by + 0.141, -D * 0.002, W * 0.267, D * 0.37, 0.040, ACCENT, 'story', 3);
  book(W * 0.16, by + 0.012, -D * 0.023, W * 0.225, D * 0.33, 0.049, ACCENT, 'story', 5);
  book(W * 0.16, by + 0.061, -D * 0.023, W * 0.23, D * 0.35, 0.047, PEACH, 'guide', -3);
  book(W * 0.16, by + 0.108, -D * 0.021, W * 0.22, D * 0.335, 0.043, BLUSH, 'guide', 2);
  // Fastened rear service cover, ventilation and a library inventory sticker.
  soft(OAK, 0, H * 0.43, back - 0.002, W * 0.64, H * 0.50, 0.008, 0.009,
    { seg: 1, res: 0.3, uv: 1.3 });
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) screw(sx * W * 0.29, H * 0.43 + sy * H * 0.216, back - 0.0072, '-z');
  print('service', 0, H * 0.54, back - 0.0063, W * 0.34, H * 0.075, '-z');
  print('vents', 0, H * 0.77, back - 0.0004, W * 0.48, H * 0.052, '-z');
  print('card', 0, H * 0.31, back - 0.0063, W * 0.33, H * 0.069, '-z');
  if (v === 2) for (const sx of [-1, 1]) soft(METAL, sx * (ow / 2 - t / 2), 0.079, front + 0.005, t + 0.004, 0.035, 0.008, 0.003);
}

// Include decals in the strict bounds; avoid relying on sizeCheck's tolerance.
// This only absorbs sub-millimetre surface offsets used to prevent z-fighting.
function fitCatalog(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]);
  }
  const dims = [row.w, row.h, row.d], scale = dims.map((n, k) => n / (max[k] - min[k]));
  if (dims.some((n, k) => Math.abs(max[k] - min[k] - n) > 0.004)) throw Error('Unexpected library prop bounds');
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
        lo[k] = Math.min(lo[k], p.positions[i + k]); hi[k] = Math.max(hi[k], p.positions[i + k]);
        p.normals[i + k] /= scale[k];
      }
      const length = Math.hypot(...p.normals.slice(i, i + 3)) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] /= length;
    }
    p.box = { min: lo, max: hi };
  }
  const points = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`Library prop exceeds point budget: ${points}`);
}

export default async function make(row) {
  const v = Number(row.short.match(/-(00[123])-v1$/)?.[1] || 1);
  const accent = v === 3 ? P.blush : v === 2 ? P.sage : P.sky;
  if (row.short.includes('catalogue-station')) searchDesk(row, v);
  else returnsCabinet(row, v);
  fitCatalog(row);
  return {
    materials: [
      { name: 'Birch edge-banded surfaces', texture: 0 },
      { name: 'Warm oak joinery', texture: 1, color: rgb(P.sand) },
      { name: 'Teal powder-coated frame', texture: 2 },
      { name: 'Variant coloured enamel', texture: 3, color: rgb(accent) },
      { name: 'Rubber glides and cable', color: rgb(P.charcoal) },
      { name: 'Brushed hardware', texture: 4 },
      { name: 'Book paper and input plastic', texture: 3, color: rgb(P.ivory) },
      { name: 'Screen bezel', color: rgb(P.navy) },
      { name: 'Mint receiving basket', texture: 3, color: rgb(P.mint) },
      { name: 'Peach book cloth', texture: 3, color: rgb(P.peach) },
      { name: 'Blush book cloth', texture: 3, color: rgb(P.blush) },
      { name: 'Sage book cloth', texture: 3, color: rgb(P.sage) },
      { name: 'Shared Korean library graphics', texture: 5 },
    ],
    textures: [
      await woodTexture('birch', { size: 128, seed: 48 }),
      await woodTexture('oak', { size: 128, seed: 48 }),
      await paintTexture(P.teal, { size: 128, seed: 48, chips: 0.995, under: P.steel }),
      await paintTexture(P.white, { size: 128, seed: 49, chips: 0.999, under: P.ivory }),
      await metalTexture(P.steel, { size: 64, seed: 48 }),
      await atlas(),
    ],
    bake: { strength: 0.43, far: 0.24 },
  };
}

import { PALETTE as P, paintTexture, fabricTexture, woodTexture, drawing } from '../../style.mjs';

const hex = name => '#' + P[name].map(v => v.toString(16).padStart(2, '0')).join('');

async function vinylTiles() {
  // 45 cm tiles with thin cream joints; broad kit grout overwhelmed these small rooms.
  let svg = `<rect width="192" height="192" fill="${hex('sand')}"/>`;
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) {
    svg += `<rect x="${x * 64 + 1}" y="${y * 64 + 1}" width="62" height="62" fill="${hex((x + y) % 3 ? 'butter' : 'cream')}" opacity="0.07"/>`;
    svg += `<path d="M${x * 64} ${y * 64 + 64}V${y * 64}H${x * 64 + 64}" fill="none" stroke="${hex('cream')}" stroke-width="1.1"/>`;
    for (let i = 0; i < 4; i++) svg += `<circle cx="${x * 64 + 9 + i * 13}" cy="${y * 64 + 12 + ((i * 17 + x * 7) % 41)}" r="0.65" fill="${hex('cream')}" opacity="0.15"/>`;
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192">${svg}</svg>`, 192, 192);
}

async function atlas() {
  const C = Object.fromEntries(Object.keys(P).map(k => [k, hex(k)]));
  const rect = (x, y, w, h, fill, r = 0, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
  const text = (x, y, s, str, fill = C.navy, extra = '') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${s}" text-anchor="middle" fill="${fill}" ${extra}>${str}</text>`;
  const line = (x, y, x2, y2, stroke = C.teal, width = 2) => `<path d="M${x} ${y}L${x2} ${y2}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"/>`;
  const circle = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  let s = rect(0, 0, 512, 512, C.ivory);
  const signs = [['안과 의안 제작실', '맞춤 제작 · 정밀 작업', 'teal'], ['양성자 치료동', '준비실 · 안전 확인', 'teal'],
    ['어린이 병원학교', '오늘도 함께 배워요', 'butter'], ['어린이 재활병동', '한 걸음씩 · 천천히', 'peach'],
    ['언어치료실', '또박또박 · 함께 말해요', 'mint'], ['외상소생 구역', '진료 준비 · 장비 점검', 'peach']];
  signs.forEach(([title, sub, color], i) => {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 64;
    s += rect(x + 2, y + 2, 252, 60, C.ivory, 9) + rect(x + 3, y + 3, 9, 58, C[color], 4);
    s += text(x + 136, y + 29, 22, title) + text(x + 136, y + 50, 12, sub, C.teal);
    s += circle(x + 22, y + 23, 4, C[color]) + circle(x + 22, y + 40, 3, C[color]);
  });
  // A clipped chart and a tray of clean iris swatches, shared by the medical props.
  s += rect(4, 196, 120, 120, C.white, 5) + rect(31, 195, 66, 12, C.steel, 4);
  s += text(64, 230, 19, '건강 기록') + text(64, 250, 12, '확인 ✓  준비 ✓');
  for (let i = 0; i < 4; i++) s += line(17, 265 + 11 * i, 112, 265 + 11 * i, C.sky, 2);
  s += rect(132, 196, 120, 120, C.cream, 8) + text(192, 216, 15, '색상 견본');
  [C.teal, C.navy, C.brass, C.sage, C.clay, C.sky].forEach((c, i) => {
    const x = 155 + (i % 3) * 36, y = 244 + Math.floor(i / 3) * 40;
    s += circle(x, y, 15, C.white) + circle(x, y, 9, c) + circle(x, y, 4, C.charcoal) + circle(x - 3, y - 4, 2, C.white);
  });
  s += rect(258, 194, 124, 124, C.navy, 7) + text(288, 214, 12, '상태', C.mint);
  for (let i = 0; i < 3; i++) s += line(266, 235 + i * 22, 373, 235 + i * 22, C.teal, 1);
  s += `<path d="M266 246H282L287 236L293 259L301 220L307 246H324L331 240L337 247H351L357 230L364 247H374" fill="none" stroke="${C.mint}" stroke-width="3"/>`;
  s += text(294, 304, 18, '72', C.butter) + text(351, 304, 18, '98', C.sky);
  s += rect(388, 196, 120, 120, C.cream, 5) + text(448, 221, 18, '함께 말해요');
  ['가', '나', '다'].forEach((t, i) => { s += rect(395 + i * 36, 236, 32, 40, C[['mint', 'butter', 'peach'][i]], 5) + text(411 + i * 36, 264, 25, t); });
  s += `<path d="M402 291Q448 318 494 291" fill="none" stroke="${C.teal}" stroke-width="4"/>`;
  // Opaque mirrors, with soft diagonal highlights and no alpha blending.
  s += rect(0, 320, 128, 128, C.sky) + `<path d="M4 393L75 322H104L4 422Z M53 448L128 373V391L71 448Z" fill="${C.white}"/>`;
  s += rect(2, 322, 124, 124, 'none', 7, `stroke="${C.steel}" stroke-width="3"`);
  s += rect(132, 324, 120, 120, C.cream, 6) + text(192, 347, 16, '차근차근');
  for (let i = 0; i < 3; i++) {
    const x = 154 + i * 38; s += circle(x, 369, 7, C.clay) + line(x, 378, x, 403, C.teal, 5);
    s += line(x, 383, x - 9, 394 - i * 5, C.teal, 4) + line(x, 383, x + 11, 382 - i * 4, C.teal, 4);
    s += line(x, 402, x - 9, 425, C.navy, 4) + line(x, 402, x + 9, 422 - i * 4, C.navy, 4);
  }
  s += rect(260, 324, 120, 120, C.ivory, 7) + text(320, 346, 17, '오늘의 배움');
  s += circle(280, 368, 11, C.butter) + `<path d="M268 411L294 378L321 410L342 385L370 416" fill="${C.mint}"/>`;
  s += text(320, 438, 17, '1 + 2 = 3', C.teal);
  s += rect(388, 324, 120, 56, C.ivory, 5) + text(448, 348, 17, '멸균 도구') + text(448, 369, 11, '사용 전 확인', C.teal);
  s += rect(388, 388, 120, 56, C.ivory, 5) + text(448, 412, 17, '정리 · 청결') + text(448, 432, 11, '손을 깨끗이', C.teal);
  ['01', '02', '03', '1', '2', '3', '후~'].forEach((t, i) => {
    const x = i * 64; s += rect(x + 3, 451, 58, 58, C[['mint', 'sky', 'peach', 'butter', 'butter', 'butter', 'mint', 'peach'][i]], 8);
    s += text(x + 32, 487, i < 6 ? 28 : 18, t) + line(x + 16, 496, x + 48, 496, C.ivory, 2);
  });
  s += rect(448, 448, 64, 64, C.sand);
  s += `<path d="M463 456C454 456 453 470 457 482L458 495Q464 504 470 494L471 479C477 465 471 455 463 456Z M495 456C504 456 505 470 501 482L500 495Q494 504 488 494L487 479C481 465 487 455 495 456Z" fill="${C.teal}"/>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${s}</svg>`, 512, 512);
}

export async function bundleMaterials() {
  const textures = [
    await paintTexture(P.cream, { size: 128, seed: 808, chips: 0.9995, under: P.ivory }),
    await paintTexture(P.teal, { size: 128, seed: 809, chips: 0.998, under: P.sky }),
    await vinylTiles(),
    await fabricTexture(P.ivory, { size: 128, seed: 811 }),
    await woodTexture('birch', { size: 128, seed: 812, marks: false }),
    await atlas(),
  ];
  const rgb = n => [...P[n].map(v => Math.pow(v / 255, 2.2)), 1];
  // glTF colour factors are linear; compensate for the shared cream/ivory base
  // rather than desaturating mint plastic into beige or peach fabric into cream.
  const tint = (n, base = 'cream') => [...P[n].map((v, i) => Math.pow(v / P[base][i], 2.2)), 1];
  const materials = [
    { name: 'Warm hygienic enamel', texture: 0 },
    { name: 'Teal powder-coated frame', texture: 1 },
    { name: 'Sand vinyl floor tiles', texture: 2 },
    { name: 'Clean woven cotton', texture: 3 },
    { name: 'Birch teaching accessories', texture: 4 },
    { name: 'Shared Korean labels and equipment graphics', texture: 5 },
    { name: 'Mint moulded plastic', texture: 0, color: tint('mint') },
    { name: 'Butter safety accents', texture: 0, color: tint('butter') },
    { name: 'Peach textile and safety details', texture: 3, color: tint('peach', 'ivory') },
    { name: 'Soft navy instrument panels', color: rgb('navy') },
    { name: 'Clean steel fittings', texture: 0, color: tint('steel') },
    { name: 'Rubber foot pads', color: rgb('charcoal') },
    { name: 'White ceramic', color: rgb('white') },
    { name: 'Sky blue opaque glass', color: rgb('sky') },
    { name: 'Lilac details', texture: 3, color: tint('lilac', 'ivory') },
    { name: 'Honey brass adjustment hardware', color: rgb('brass') },
  ];
  return { materials, textures };
}

export const M = { cream: 0, teal: 1, floor: 2, fabric: 3, wood: 4, label: 5, mint: 6, butter: 7, peach: 8, navy: 9, steel: 10, rubber: 11, white: 12, sky: 13, lilac: 14, brass: 15 };

import { PALETTE as P, paintTexture, fabricTexture, metalTexture, tileTexture, glassTexture, drawing } from '../../style.mjs';

export const M = Object.freeze({
  ivory: 0, cream: 1, teal: 2, mint: 3, navy: 4, sky: 5, butter: 6, sage: 7,
  peach: 8, rubber: 9, metal: 10, cloth: 11, cushion: 12, floor: 13, glass: 14,
  ink: 15, paper: 16, atlas: 17, lilac: 18, brass: 19, skyCloth: 20,
});

// Every member of this bundle embeds the same six small, opaque textures.
export const REGIONS = {
  '443': [0, 0, 128, 64], '435': [128, 0, 128, 64],
  '196': [256, 0, 128, 64], '450': [384, 0, 128, 64],
  '451': [0, 64, 128, 64], '247': [128, 64, 128, 64],
  rest: [256, 64, 128, 64], hands: [384, 64, 128, 64],
  vitals: [0, 128, 256, 128], breath: [256, 128, 256, 128],
  pump: [0, 256, 128, 128], chart: [128, 256, 128, 128],
  exercise: [256, 256, 128, 128], rehab: [384, 256, 128, 128],
  sterile: [0, 384, 64, 64], wipes: [64, 384, 64, 64],
  dial: [128, 384, 128, 128],
  service: [256, 384, 128, 64], power: [384, 384, 64, 64],
  cup: [448, 384, 64, 64],
  number: [256, 448, 128, 64], calm: [384, 448, 128, 64],
};

const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, `rgb(${v.join(',')})`]));
const rect = (x, y, w, h, fill, r = 0, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
const text = (x, y, value, size = 14, fill = C.navy, more = '') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${size}" fill="${fill}" ${more}>${value}</text>`;
const line = (x1, y1, x2, y2, color, width = 2) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${color}" stroke-width="${width}" fill="none"/>`;

async function labelAtlas() {
  let s = rect(0, 0, 512, 512, C.ivory);
  const titles = [
    ['443', '폐기능 검사실', 'LUNG FUNCTION', '01'],
    ['435', '하이브리드 수술실', 'HYBRID OPERATING', '02'],
    ['196', '항암 주간주사실', 'DAY CARE', '03'],
    ['450', '혈액 성분채집실', 'BLOOD COMPONENTS', '04'],
    ['451', '혈장 교환치료실', 'PLASMA EXCHANGE', '05'],
    ['247', '호흡 재활치료실', 'BREATHING EXERCISE', '06'],
  ];
  for (const [id, title, en, num] of titles) {
    const [x, y] = REGIONS[id];
    s += rect(x + 2, y + 2, 124, 60, C.ivory, 6);
    s += rect(x + 4, y + 4, 5, 56, C.teal, 2);
    s += text(x + 16, y + 16, `CARE / ${num}`, 9, C.teal);
    s += text(x + 16, y + 36, title, title.length > 8 ? 12 : 13);
    s += text(x + 16, y + 51, en, 7, C.navy);
  }
  for (const [key, title, sub] of [
    ['rest', '편하게 쉬세요', 'REST &amp; CARE'], ['hands', '손을 깨끗이', 'CLEAN HANDS'],
    ['service', '정기 점검 완료', 'CARE SERVICE / 2026'], ['number', '01  준비 완료', 'READY FOR YOU'],
    ['calm', '천천히 숨 쉬어요', 'BREATHE IN · BREATHE OUT'],
  ]) {
    const [x, y] = REGIONS[key];
    s += rect(x + 2, y + 2, 124, 60, C.ivory, 5);
    s += rect(x + 7, y + 10, 20, 4, C.mint, 2);
    s += text(x + 64, y + 34, title, 13, C.navy, 'text-anchor="middle"');
    s += text(x + 64, y + 51, sub, 7, C.teal, 'text-anchor="middle"');
  }
  // Clinical displays are drawn once, then cropped out of this shared atlas.
  for (const [key, heading, value] of [['vitals', '생체 신호', '72'], ['breath', '폐기능 검사', '98']]) {
    const [x, y, w, h] = REGIONS[key];
    s += rect(x + 1, y + 1, w - 2, h - 2, C.navy, 7);
    s += text(x + 13, y + 24, heading, 15, C.ivory);
    s += text(x + 203, y + 51, value, 29, C.mint, 'text-anchor="middle"');
    s += text(x + 201, y + 68, key === 'vitals' ? 'bpm' : '%', 10, C.sky, 'text-anchor="middle"');
    for (let i = 0; i < 6; i++) s += line(x + 12, y + 37 + 13 * i, x + 168, y + 37 + 13 * i, C.steel, .35);
    for (let i = 0; i < 12; i++) s += line(x + 12 + i * 14, y + 35, x + 12 + i * 14, y + 110, C.steel, .35);
    s += key === 'vitals'
      ? `<path d="M${x + 12} ${y + 77}h25l6 -6 6 9 5 -34 7 53 7 -22h26l8 -9 7 9h48" stroke="${C.mint}" fill="none" stroke-width="3"/>`
      : `<path d="M${x + 16} ${y + 100}Q${x + 52} ${y + 17} ${x + 83} ${y + 57}T${x + 166} ${y + 99}" stroke="${C.mint}" fill="none" stroke-width="3"/>`;
    s += text(x + 186, y + 97, '정상', 13, C.ivory);
    s += rect(x + 14, y + 116, 74, 3, C.teal, 1);
  }
  {
    const [x, y] = REGIONS.pump;
    s += rect(x + 1, y + 1, 126, 126, C.ivory, 6) + rect(x + 7, y + 8, 114, 73, C.navy, 5);
    s += text(x + 15, y + 27, '주입 상태', 13, C.ivory);
    s += text(x + 16, y + 59, '100', 28, C.mint) + text(x + 77, y + 58, 'mL/h', 10, C.sky);
    s += text(x + 15, y + 75, '준비 완료', 9, C.ivory);
    for (let i = 0; i < 4; i++) s += rect(x + 10 + i * 29, y + 93, 21, 22, i === 3 ? C.teal : C.sky, 4);
  }
  {
    const [x, y] = REGIONS.chart;
    s += rect(x + 2, y + 2, 124, 124, C.ivory, 4);
    s += text(x + 13, y + 24, '진료 기록', 17);
    s += text(x + 13, y + 41, 'CARE / 01', 9, C.teal);
    for (let i = 0; i < 5; i++) {
      s += rect(x + 14, y + 52 + i * 13, 6, 6, i === 3 ? C.peach : C.mint, 1);
      s += line(x + 27, y + 57 + i * 13, x + 103 - (i % 2) * 20, y + 57 + i * 13, C.steel, 2);
    }
    s += text(x + 82, y + 119, '확인 ✓', 10, C.teal);
  }
  {
    const [x, y] = REGIONS.exercise;
    s += rect(x + 2, y + 2, 124, 124, C.ivory, 4);
    s += text(x + 64, y + 22, '호흡 운동', 17, C.navy, 'text-anchor="middle"');
    s += `<path d="M${x + 61} ${y + 35}v28c-6 -4 -12 -2 -12 8v20c-21 5 -27 -5 -22 -23 5 -17 18 -29 25 -25l5 8v-16M${x + 67} ${y + 35}v28c6 -4 12 -2 12 8v20c21 5 27 -5 22 -23 -5 -17 -18 -29 -25 -25l-5 8v-16" fill="${C.mint}" stroke="${C.teal}" stroke-width="2"/>`;
    s += text(x + 64, y + 113, '하나 · 둘 · 셋', 12, C.navy, 'text-anchor="middle"');
  }
  {
    const [x, y] = REGIONS.rehab;
    s += rect(x + 2, y + 2, 124, 124, C.navy, 6);
    s += text(x + 14, y + 24, '호흡 조절', 15, C.ivory);
    for (let i = 0; i < 5; i++) s += rect(x + 14 + i * 20, y + 92 - i * 12, 12, 12 + i * 12, i < 3 ? C.mint : C.sky, 3);
    s += text(x + 64, y + 117, '천천히 · 편안히', 11, C.ivory, 'text-anchor="middle"');
  }
  for (const [key, title, mark] of [['sterile', '멸균', '+'], ['wipes', '위생', '✓'], ['cup', '검사', '01']]) {
    const [x, y] = REGIONS[key];
    s += rect(x + 2, y + 2, 60, 60, C.ivory, 5);
    s += text(x + 32, y + 29, mark, 24, C.teal, 'text-anchor="middle"');
    s += text(x + 32, y + 51, title, 13, C.navy, 'text-anchor="middle"');
  }
  {
    const [x, y] = REGIONS.power;
    s += rect(x + 2, y + 2, 60, 60, C.ivory, 5);
    for (const xx of [20, 44]) {
      s += `<circle cx="${x + xx}" cy="${y + 32}" r="10" fill="${C.steel}"/><circle cx="${x + xx - 3}" cy="${y + 32}" r="1.8" fill="${C.navy}"/><circle cx="${x + xx + 3}" cy="${y + 32}" r="1.8" fill="${C.navy}"/>`;
    }
  }
  {
    const [x, y] = REGIONS.dial;
    s += rect(x, y, 128, 128, C.ivory);
    s += `<circle cx="${x + 64}" cy="${y + 64}" r="52" fill="${C.sky}" stroke="${C.teal}" stroke-width="4"/>`;
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      s += line(x + 64 + Math.sin(a) * 44, y + 64 - Math.cos(a) * 44, x + 64 + Math.sin(a) * 49, y + 64 - Math.cos(a) * 49, C.navy, 2);
    }
    s += line(x + 64, y + 64, x + 87, y + 37, C.navy, 4);
    s += `<circle cx="${x + 64}" cy="${y + 64}" r="5" fill="${C.ivory}"/>`;
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${s}</svg>`, 512, 512);
}

export async function makeMaterials() {
  // GLTF factors are linear. Converting the prescribed sRGB palette keeps its clear teal/navy hues in room light.
  const tint = c => [...c.map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }), 1];
  const paint = (name, color) => ({ name, texture: 0, color: tint(color) });
  return {
    materials: [
      paint('Ivory enamel', P.ivory), paint('Warm cream wall panels', P.cream),
      paint('Teal equipment frame', P.teal), paint('Mint trim', P.mint),
      paint('Navy controls', P.navy), paint('Sky blue fittings', P.sky),
      paint('Butter instrument lids', P.butter), paint('Sage platform', P.sage),
      paint('Peach connectors', P.peach), { name: 'Soft rubber', color: tint(P.charcoal) },
      { name: 'Brushed stainless steel', texture: 2 },
      { name: 'Ivory upholstery', texture: 1, color: tint(P.ivory) },
      { name: 'Teal upholstery', texture: 1, color: tint(P.teal) },
      { name: 'Warm clinical floor', texture: 3 },
      { name: 'Opaque mint privacy glass', texture: 5 },
      { name: 'Dark recessed fittings', color: tint(P.navy) },
      paint('Paper and sterile packaging', P.white), { name: 'Korean signs and controls', texture: 4 },
      paint('Lilac therapy accents', P.lilac),
      paint('Warm brass supply container', P.brass),
      { name: 'Sky blue folded linen', texture: 1, color: tint(P.sky) },
    ],
    textures: [
      await paintTexture(P.white, { seed: 13013, size: 128, chips: .998, under: P.ivory }),
      await fabricTexture(P.white, { seed: 13113, size: 128 }),
      await metalTexture(P.steel, { seed: 13213, size: 128 }),
      await tileTexture(P.cream, { count: 4, grout: P.ivory, seed: 13313, size: 128 }),
      await labelAtlas(),
      await glassTexture({ tint: P.mint, curtain: P.mint, seed: 13413, size: 128 }),
    ],
  };
}

// One shared set of six material images for the healthcare room scenes.
import { PALETTE as P, paintTexture, woodTexture, fabricTexture, metalTexture, drawing } from '../../style.mjs';

export const REGIONS = {
  youth: [0, 0, 256, 48], shock: [256, 0, 256, 48],
  lab: [0, 48, 256, 48], pano: [256, 48, 256, 48],
  memory: [0, 96, 256, 48], trauma: [256, 96, 256, 48],
  monitor: [0, 144, 160, 96], xray: [160, 144, 160, 96], furnace: [320, 144, 192, 96],
  calendar: [0, 240, 128, 128], breathe: [128, 240, 128, 128],
  chart: [256, 240, 128, 128], board: [384, 240, 128, 128],
  books: [0, 368, 128, 48], tools: [128, 368, 128, 48],
  care: [256, 368, 128, 48], controls: [384, 368, 128, 48],
  youthBook: [0, 416, 128, 48], labMat: [128, 416, 128, 48],
  clock: [256, 416, 128, 48], calm: [384, 416, 128, 48],
  warning: [0, 464, 128, 48], foot: [128, 464, 128, 48],
  bed: [256, 464, 128, 48], service: [384, 464, 128, 48],
};

export const hex = (c) => '#' + c.map((n) => Math.round(n).toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, c]) => [k, hex(c)]));
const text = (x, y, value, size = 14, color = C.navy, extra = '') =>
  `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei, sans-serif" font-size="${size}" fill="${color}" ${extra}>${value}</text>`;
const rect = (x, y, w, h, color, r = 0, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}" ${extra}/>`;
const line = (x, y, xx, yy, color, width = 2) =>
  `<path d="M${x} ${y}L${xx} ${yy}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;

async function atlas() {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${rect(0, 0, 512, 512, C.ivory)}`;
  const section = (key, body, bg = C.ivory) => {
    const [x, y, w, h] = REGIONS[key];
    s += `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${rect(0, 0, w, h, bg)}${body}</svg>`;
  };
  const titles = [
    ['youth', '청소년 정신건강 병동', '함께 이야기해요', C.teal, '01'],
    ['shock', '체외충격파 쇄석실', '편안하게 치료해요', C.teal, '02'],
    ['lab', '치과 기공실', '꼼꼼하게 만들어요', C.brass, '03'],
    ['pano', '치과 파노라마 촬영실', '잠깐만 가만히 있어요', C.teal, '04'],
    ['memory', '치매 전문 병동', '오늘도 반가워요', C.sage, '05'],
    ['trauma', '트라우마 회복센터', '내 마음의 쉼터', C.teal, '06'],
  ];
  for (const [key, name, sub, accent, number] of titles) section(key,
    rect(2, 2, 252, 44, C.ivory, 7, `stroke="${accent}" stroke-width="2"`) +
    rect(8, 8, 29, 32, accent, 5) + text(22.5, 29, number, 15, C.ivory, 'text-anchor="middle"') +
    text(45, 23, name, 17, C.navy) + text(46, 38, sub, 10, C.navy));

  section('monitor', rect(5, 5, 150, 86, C.navy, 7) + text(12, 22, '준비 완료', 12, C.mint) +
    text(146, 22, '01', 12, C.butter, 'text-anchor="end"') +
    `<path d="M12 57H37L42 45L48 72L56 36L64 57H88L94 48L101 66L107 57H148" fill="none" stroke="${C.mint}" stroke-width="3"/>` +
    text(12, 82, '치료 상태', 9, C.ivory) + text(148, 82, '정상', 10, C.mint, 'text-anchor="end"'), C.navy);
  let teeth = '';
  for (let i = 0; i < 13; i++) {
    const x = 19 + i * 10, y = 42 - Math.sin(i / 12 * Math.PI) * 15;
    teeth += `<path d="M${x} ${y}q-4 -4 -3 -10q5 -5 9 0q1 7 -3 12l-1 6z" fill="${C.ivory}"/>`;
    teeth += `<path d="M${x} ${y + 9}q-4 4 -3 10q5 5 9 0q1 -7 -3 -12l-1 -6z" fill="${C.sky}"/>`;
  }
  section('xray', rect(5, 5, 150, 86, C.navy, 5) + text(10, 18, '파노라마 · 준비', 10, C.mint) + teeth +
    line(80, 21, 80, 78, C.teal, 1) + text(12, 87, 'L', 9, C.butter) + text(145, 87, 'R', 9, C.butter), C.navy);
  section('furnace', rect(5, 5, 182, 86, C.navy, 7) + text(14, 24, '기공로', 14, C.butter) +
    text(176, 24, '대기', 12, C.mint, 'text-anchor="end"') + text(18, 63, '075', 35, C.butter) +
    text(100, 62, '°C', 21, C.ivory) + rect(16, 74, 155, 7, C.teal, 3), C.navy);

  let calendar = rect(5, 5, 118, 118, C.cream, 8) + rect(5, 5, 118, 29, C.teal, 7) +
    text(64, 25, '오늘의 하루', 15, C.ivory, 'text-anchor="middle"') +
    text(64, 75, '12', 46, C.navy, 'text-anchor="middle"') + text(64, 94, '화요일', 16, C.navy, 'text-anchor="middle"');
  for (let i = 0; i < 5; i++) calendar += rect(16 + i * 20, 105, 13, 8, i === 1 ? C.teal : C.sand, 3);
  section('calendar', calendar);
  section('breathe', text(64, 23, '천천히 숨 쉬어요', 14, C.navy, 'text-anchor="middle"') +
    `<circle cx="64" cy="68" r="32" fill="${C.mint}"/><circle cx="64" cy="68" r="23" fill="${C.teal}"/>` +
    `<path d="M49 68q15 -14 30 0q-15 14 -30 0" fill="${C.ivory}"/>` +
    text(64, 114, '들이쉬고 · 내쉬고', 12, C.navy, 'text-anchor="middle"'), C.cream);
  let chart = rect(5, 5, 118, 118, C.white, 5) + rect(14, 12, 100, 22, C.teal, 3) +
    text(64, 28, '돌봄 기록', 14, C.white, 'text-anchor="middle"');
  for (let i = 0; i < 4; i++) chart += rect(16, 47 + i * 16, 7, 7, C.mint, 1) + line(30, 51 + i * 16, 105, 51 + i * 16, C.steel, 2);
  chart += text(64, 119, '함께 살펴요', 10, C.navy, 'text-anchor="middle"');
  section('chart', chart);
  section('board', text(64, 21, '마음 이야기', 17, C.ivory, 'text-anchor="middle"') +
    rect(10, 32, 49, 40, C.butter, 3) + text(35, 56, '기쁨', 16, C.navy, 'text-anchor="middle"') +
    rect(69, 32, 49, 40, C.blush, 3) + text(94, 56, '걱정', 16, C.navy, 'text-anchor="middle"') +
    rect(29, 83, 72, 31, C.ivory, 3) + text(65, 104, '함께 나눠요', 13, C.navy, 'text-anchor="middle"'), C.sage);

  section('books', rect(4, 4, 120, 40, C.cream, 5) + text(64, 29, '마음 노트', 18, C.navy, 'text-anchor="middle"'));
  section('tools', rect(4, 4, 120, 40, C.cream, 4) + text(64, 28, '기공 도구', 18, C.navy, 'text-anchor="middle"'));
  section('care', rect(4, 4, 120, 40, C.mint, 4) + text(64, 28, '안심 돌봄', 18, C.navy, 'text-anchor="middle"'));
  section('controls', text(12, 19, '준비', 12, C.mint) + text(115, 19, '정상', 12, C.mint, 'text-anchor="end"') +
    rect(12, 29, 68, 7, C.teal, 3) + rect(87, 26, 13, 13, C.butter, 6) + rect(107, 26, 13, 13, C.mint, 6), C.navy);
  section('youthBook', rect(4, 4, 120, 40, C.peach, 3) + line(12, 8, 12, 39, C.clay) +
    text(71, 28, '나의 하루', 19, C.navy, 'text-anchor="middle"'));
  let tools = rect(5, 5, 118, 38, C.sky, 4);
  for (let i = 0; i < 3; i++) tools += line(19 + i * 35, 13, 39 + i * 35, 34, C.ivory, 4);
  section('labMat', tools, C.sky);
  section('clock', text(64, 22, '오늘도 반가워요', 13, C.navy, 'text-anchor="middle"') +
    text(64, 41, '12 / 01   화요일', 13, C.navy, 'text-anchor="middle"'), C.mint);
  section('calm', text(64, 21, '편안하게 쉬어요', 15, C.navy, 'text-anchor="middle"') +
    `<path d="M0 48L27 27L49 43L78 28L108 45L128 34V48z" fill="${C.sage}"/>` +
    `<circle cx="108" cy="15" r="8" fill="${C.butter}"/>`, C.mint);
  section('warning', `<path d="M17 8L3 36H31z" fill="${C.brass}"/>` + text(17, 30, '!', 21, C.navy, 'text-anchor="middle"') +
    text(78, 29, '표면 주의', 17, C.navy, 'text-anchor="middle"'), C.butter);
  section('foot', rect(20, 8, 22, 31, C.teal, 10) + rect(78, 8, 22, 31, C.teal, 10) +
    text(64, 43, '여기에 서요', 10, C.navy, 'text-anchor="middle"'), C.cream);
  section('bed', rect(3, 3, 122, 42, C.ivory, 3, `stroke="${C.teal}" stroke-width="2"`) +
    text(17, 30, '01', 24, C.teal) + text(84, 29, '안심 침상', 15, C.navy, 'text-anchor="middle"'));
  section('service', text(64, 20, '정기 점검 완료', 14, C.navy, 'text-anchor="middle"') +
    text(64, 37, 'CARE • 2026', 11, C.teal, 'text-anchor="middle"'));
  return drawing(s + '</svg>', 512, 512);
}

// Factors are linear, so the game's sRGB output keeps the palette's clear teal and gold.
const lin = (v) => v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4;
const tint = (c) => [...c.map((v) => Math.min(1, lin(v) / lin(P.white[0]))), 1];
export async function healthcareMaterials() {
  const materials = [], M = {};
  const add = (name, texture, color) => { M[name] = materials.length; materials.push({ name, texture, ...(color ? { color } : {}) }); };
  for (const name of ['cream', 'ivory', 'teal', 'navy', 'mint', 'sage', 'butter', 'brass', 'peach', 'lilac', 'charcoal', 'sand', 'blush']) add(name, 0, tint(P[name]));
  add('wood', 1);
  for (const name of ['teal', 'ivory', 'sage', 'mint', 'peach']) add('cloth-' + name, 2, tint(P[name]));
  add('metal', 3); add('print', 4); add('floor', 5);
  const textures = [
    await paintTexture(P.white, { size: 128, chips: 0.997, seed: 120 }),
    await woodTexture('birch', { size: 256, seed: 12, marks: true }),
    await fabricTexture(P.white, { size: 128, seed: 120 }),
    await metalTexture(P.steel, { size: 128, seed: 120 }),
    await atlas(),
    await paintTexture(P.sand, { size: 128, chips: 1, under: P.sand, seed: 121 }),
  ];
  return { materials, textures, M };
}

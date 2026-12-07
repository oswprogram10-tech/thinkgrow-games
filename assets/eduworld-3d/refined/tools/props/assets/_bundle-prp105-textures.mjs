import { PALETTE as P, paintTexture, fabricTexture, metalTexture, drawing } from '../../style.mjs';
import { source } from './_bundle-prp105-source.mjs';

export const rgba = c => [...c.slice(0, 3), 1];
export const hex = c => '#' + c.slice(0, 3).map(v => {
  const s = v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  return Math.round(Math.max(0, Math.min(1, s)) * 255).toString(16).padStart(2, '0');
}).join('');
const phex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

export const CELLS = {
  adventure: [0, 0, 256, 64], collection: [256, 0, 256, 64],
  observe: [0, 64, 256, 64], together: [256, 64, 256, 64],
  leafLabel: [0, 128, 128, 48], shellLabel: [128, 128, 128, 48], rockLabel: [256, 128, 128, 48],
  screw: [384, 128, 64, 64], care: [448, 128, 64, 64],
  leaf: [0, 192, 128, 128], shell: [128, 192, 128, 128], crystal: [256, 192, 128, 128],
  map: [384, 192, 128, 128],
  n1: [0, 320, 128, 64], n2: [128, 320, 128, 64], n3: [256, 320, 128, 64],
  story: [384, 320, 128, 64],
};
export const glyphCell = i => [i * 64, 384, 64, 128];

async function prints() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, phex(v)]));
  const ivory = hex(source('seasonal-reward-collectiondisplay-002').colors[0]);
  const paper = source('seasonal-reward-garland-003').colors;
  const cards = [
    ['adventure', '탐험의 기억'], ['collection', '작은 발견'], ['observe', '자연 관찰'], ['together', '우리 반 전시'],
    ['leafLabel', '01  나뭇잎'], ['shellLabel', '02  조개'], ['rockLabel', '03  광물'],
    ['n1', '01  발견'], ['n2', '02  탐구'], ['n3', '03  함께'], ['story', '관찰 기록'],
  ].map(([key, text], i) => {
    const [x, y, w, h] = CELLS[key];
    return `<g transform="translate(${x},${y})"><rect width="${w}" height="${h}" fill="${ivory}"/>
      <rect x="4" y="4" width="${w - 8}" height="${h - 8}" rx="6" fill="none" stroke="${c.brass}" stroke-width="2"/>
      <text x="${w / 2}" y="${h * 0.66}" text-anchor="middle" font-size="${w === 256 ? 31 : 19}" fill="${c.navy}">${text}</text></g>`;
  }).join('');
  const glyphs = [...'우리함께축하해요'].map((text, i) => {
    const color = paper[1 + i % 3], bg = hex(color), ink = i % 3 === 0 ? c.navy : ivory;
    return `<g transform="translate(${i * 64},384)"><rect width="64" height="128" fill="${bg}"/>
      <path d="M7 12h50M7 114h50M6 18v88M58 18v88" fill="none" stroke="${ink}" stroke-width="1.3" stroke-dasharray="3 4"/>
      <path d="M32 15l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" fill="${ink}"/>
      <text x="32" y="83" text-anchor="middle" font-size="36" fill="${ink}">${text}</text>
      <path d="M25 101h14" stroke="${ink}" stroke-width="2"/></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${ivory}"/>
    <g font-family="WenQuanYi Zen Hei, sans-serif">${cards}
    <rect x="384" y="128" width="64" height="64" fill="${c.steel}"/>
    <circle cx="416" cy="160" r="23" fill="${c.steel}" stroke="${c.warmGrey}" stroke-width="3"/>
    <path d="M402 160h28m-14-14v28" stroke="${c.charcoal}" stroke-width="4"/>
    <text x="480" y="155" font-size="14" text-anchor="middle" fill="${c.navy}">소중히</text>
    <text x="480" y="175" font-size="14" text-anchor="middle" fill="${c.navy}">살펴요</text>
    <g transform="translate(0,192)"><rect width="128" height="128" fill="${ivory}"/>
      <path d="M64 103C18 100 18 40 99 18c10 54-3 78-35 85z" fill="${c.sage}" stroke="${c.teal}" stroke-width="3"/>
      <path d="M46 113L88 35M58 88L37 69M67 70L93 65M76 53L60 44" fill="none" stroke="${c.teal}" stroke-width="2"/></g>
    <g transform="translate(128,192)"><rect width="128" height="128" fill="${ivory}"/>
      <path d="M64 103C42 94 16 66 21 44C34 6 101 7 108 44c4 20-24 53-44 59z" fill="${c.peach}" stroke="${c.clay}" stroke-width="3"/>
      ${[30, 45, 63, 81, 99].map((x, i) => `<path d="M64 99Q${x} 55 ${x} ${25 + Math.abs(i - 2) * 9}" fill="none" stroke="${c.clay}" stroke-width="2"/>`).join('')}
      <path d="M54 105h21" stroke="${c.clay}" stroke-width="4"/></g>
    <g transform="translate(256,192)"><rect width="128" height="128" fill="${ivory}"/>
      <path d="M28 95V43l22-25 18 26v54l-17 13z" fill="${c.sky}" stroke="${c.navy}" stroke-width="2"/>
      <path d="M68 98V61l20-29 17 26v36l-19 17z" fill="${c.lilac}" stroke="${c.navy}" stroke-width="2"/>
      <path d="M50 18v92M28 43l22 9 18-8M88 32v77M68 61l20 10 17-13" fill="none" stroke="${c.navy}" stroke-width="1.5"/>
      <text x="64" y="124" font-size="11" text-anchor="middle" fill="${c.navy}">관찰 표본</text></g>
    <g transform="translate(384,192)"><rect width="128" height="128" fill="${ivory}"/>
      <path d="M9 88Q22 45 45 53t31-28 42 26M12 115l40-30 18 5 44-15" fill="none" stroke="${c.sage}" stroke-width="12"/>
      <path d="M21 99Q55 105 57 61t49-40" fill="none" stroke="${c.clay}" stroke-width="3" stroke-dasharray="5 4"/>
      <circle cx="22" cy="99" r="5" fill="${c.teal}"/><path d="M101 12v23m-9-17 9-6 9 6" fill="none" stroke="${c.navy}" stroke-width="2"/>
      <text x="38" y="21" text-anchor="middle" font-size="14" fill="${c.navy}">탐험 지도</text></g>
    ${glyphs}</g></svg>`, 512, 512);
}

export async function materialsFor(model) {
  // Neutral recipes are shared by the whole bundle. The factors retain each source part's exact hue.
  const neutral = P.white.map(() => 255);
  const textures = [
    await paintTexture(neutral, { size: 128, seed: 105, chips: 1 }),
    await fabricTexture(neutral, { size: 128, seed: 106 }),
    await metalTexture(neutral, { size: 64, seed: 107 }),
    await prints(),
  ];
  const materials = [], ids = {};
  for (let i = 0; i < model.colors.length; i++) {
    ids['source' + i] = materials.length;
    materials.push({ name: `Original part colour ${i + 1}`, color: rgba(model.colors[i]), texture: 0 });
  }
  const add = (name, color, texture = 0) => {
    const id = materials.length; materials.push({ name, color: rgba(color), texture }); return id;
  };
  for (let i = 0; i < model.colors.length; i++) {
    ids['cloth' + i] = add(`Original colour ${i + 1}, woven cloth`, model.colors[i], 1);
    ids['shade' + i] = add(`Original colour ${i + 1}, seam recess`, model.colors[i].map(v => v * 0.76));
  }
  const linear = c => c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); });
  ids.ivory = add('Ivory paper and fine stitching', linear(P.ivory));
  ids.brass = add('Small warm brass fittings', linear(P.brass), 2);
  ids.steel = add('Brushed fasteners', linear(P.steel), 2);
  ids.rubber = add('Dark soft pads', linear(P.charcoal));
  ids.sage = add('Pressed leaf', linear(P.sage));
  ids.sky = add('Paper specimen detail', linear(P.sky));
  ids.navy = add('Printed ink', linear(P.navy));
  ids.peach = add('Shell specimen', linear(P.peach));
  ids.clay = add('Fine shell ribs', linear(P.clay));
  ids.print = materials.length; materials.push({ name: 'Shared Korean labels and collection cards', texture: 3 });
  return { materials, textures, ids };
}

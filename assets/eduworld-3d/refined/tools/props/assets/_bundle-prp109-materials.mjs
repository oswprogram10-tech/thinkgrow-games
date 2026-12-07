import { readFileSync } from 'node:fs';
import { PALETTE, WOODS, paintTexture, woodTexture, metalTexture, drawing } from '../../style.mjs';

// The source models use white material factors and their actual paints in COLOR_0.
// Read the current model itself; a sibling's colour never supplies its trim or wood.
const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
export function originalColours(short) {
  const b = readFileSync(ORIGINALS + short + '.glb');
  const length = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + length));
  const binary = b.subarray(28 + length);
  const colour = (primitive, vertex) => {
    const p = j.meshes[0].primitives[primitive], a = j.accessors[p.attributes.COLOR_0];
    const v = j.bufferViews[a.bufferView], n = a.type === 'VEC4' ? 4 : 3;
    const offset = (v.byteOffset || 0) + (a.byteOffset || 0) + vertex * (v.byteStride || n * 4);
    const factor = j.materials[p.material].pbrMetallicRoughness.baseColorFactor || [1, 1, 1, 1];
    return [0, 1, 2].map(k => binary.readFloatLE(offset + k * 4) * factor[k]).concat(1);
  };
  if (short.includes('-desk-')) return {
    rubber: colour(0, 0), trim: colour(0, 4 * 36), ivory: colour(0, 5 * 36),
    leg: colour(1, 0), brass: short.endsWith('003') ? colour(1, 4 * 36) : null,
  };
  return {
    wood: colour(0, 0), ivory: colour(0, 2 * 36),
    red: short.endsWith('003') ? colour(0, 6 * 36) : null,
    blue: short.endsWith('003') ? colour(0, 13 * 36) : null,
    yellow: short.endsWith('003') ? colour(0, 20 * 36) : null,
  };
}

const linear = rgb => rgb.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }).concat(1);
const hex = rgb => '#' + rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const ink = hex(PALETTE.navy), paper = hex(PALETTE.ivory), brass = hex(PALETTE.brass);
const labels = [
  ['함께 써요', '01  ·  02'], ['선생님', '학습 자료'], ['학생 책상', '01'], ['동화', '책을 제자리에'],
  ['자연', '관찰하고 배워요'], ['우리 이야기', '서로 나누어요'], ['책 나눔', '반대쪽도 읽어요'], ['학습 자료', '소중히 써요'],
  ['문구', '연필 · 지우개'], ['01', '동화'], ['02', '자연'], ['03', '이야기'],
  ['책을 제자리에', '다 읽으면 꼭!'], ['도서관', '우리 반 책장'], ['교구', '모두의 물건'], ['읽는 즐거움', '차근차근'],
];
export const regions = {
  ...Object.fromEntries(labels.map((_, i) => ['label' + i, [(i % 4) * 128, Math.floor(i / 4) * 36, 128, 36]])),
  ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => ['book' + i, [i * 64, 160, 64, 192]])),
  pages: [0, 368, 128, 128], basket: [128, 368, 128, 128], note: [256, 368, 128, 128],
};

async function atlasTexture() {
  const names = ['별과 달', '숲 속', '우리 동네', '하루', '바다', '한글', '숫자', '이야기'];
  const colours = [PALETTE.butter, PALETTE.mint, PALETTE.peach, PALETTE.blush, PALETTE.sky, PALETTE.sage, PALETTE.lilac, PALETTE.sand];
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${paper}"/><g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${ink}">`;
  labels.forEach((l, i) => {
    const [x, y, w, h] = regions['label' + i];
    svg += `<g transform="translate(${x},${y})"><rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="5" fill="${paper}" stroke="${brass}" stroke-width="1.5"/><text x="64" y="17" font-size="14">${l[0]}</text><text x="64" y="29" font-size="8.5">${l[1]}</text></g>`;
  });
  names.forEach((name, i) => {
    const x = i * 64, col = hex(colours[i]);
    svg += `<g transform="translate(${x},160)"><rect x="3" y="3" width="58" height="186" rx="3" fill="${paper}" stroke="${brass}"/><path d="M8 21H56M8 166H56" stroke="${col}" stroke-width="7"/><text x="32" y="54" font-size="12">${name}</text><circle cx="32" cy="104" r="21" fill="${col}"/><path d="M18 115L29 88L43 115Z" fill="${paper}"/><circle cx="43" cy="85" r="5" fill="${brass}"/><text x="32" y="151" font-size="8">우리 반 도서</text><text x="32" y="180" font-size="8">0${i + 1}</text></g>`;
  });
  svg += '</g><g stroke="' + hex(PALETTE.sand) + '" stroke-width="1">';
  for (let y = 372; y < 496; y += 4) svg += `<path d="M2 ${y}H126"/>`;
  for (let y = 370; y < 496; y += 7) svg += `<path d="M130 ${y}H254" stroke-width="2"/>`;
  for (let x = 132; x < 256; x += 10) svg += `<path d="M${x} 369V496"/>`;
  for (let y = 396; y < 488; y += 12) svg += `<path d="M266 ${y}H374"/>`;
  svg += `</g><text x="320" y="390" font-family="WenQuanYi Zen Hei" font-size="13" fill="${ink}" text-anchor="middle">읽고 싶은 책</text><path d="M270 410l7 7 12-14M270 446l7 7 12-14" fill="none" stroke="${hex(PALETTE.teal)}" stroke-width="2"/></svg>`;
  return drawing(svg, 512, 512);
}

async function desktopTexture() {
  // The white field multiplies the original ivory without recolouring the laminate.
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="white"/>';
  svg += '<g stroke="' + hex(PALETTE.sand) + '" stroke-width="1">';
  for (let i = 0; i <= 40; i++) {
    const x = 23 + i * 7.5;
    svg += `<path d="M${x} 242v-${i % 5 ? 5 : 10}"/>`;
  }
  svg += `</g><rect x="366" y="204" width="121" height="37" rx="6" fill="white" stroke="${hex(PALETTE.teal)}" stroke-width="2"/><text x="426" y="219" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="11" fill="${ink}">함께 배워요</text><path d="M378 232H474" stroke="${hex(PALETTE.sand)}" stroke-width="1"/></svg>`;
  return drawing(svg, 512, 256);
}

export async function makeMaterials(row) {
  const source = originalColours(row.short), materials = [], M = {};
  const add = (key, color, texture) => {
    M[key] = materials.length;
    materials.push({ name: key, color, ...(texture === undefined ? {} : { texture }) });
  };
  add('WOOD', source.wood || linear(WOODS.oak.base), 1);
  add('IVORY', source.ivory, 0);
  add('TRIM', source.trim || source.wood, 0);
  add('LEG', source.leg || linear(PALETTE.navy), 3);
  add('RUBBER', source.rubber || linear(PALETTE.charcoal));
  add('BRASS', source.brass || linear(PALETTE.brass), 3);
  add('STEEL', linear(PALETTE.steel), 3);
  add('PRINT', [1, 1, 1, 1], 2);
  add('DESKTOP', source.ivory, 4);
  add('RED', source.red || linear(PALETTE.blush), 0);
  add('BLUE', source.blue || linear(PALETTE.sky), 0);
  add('YELLOW', source.yellow || linear(PALETTE.butter), 0);
  for (const key of ['mint', 'peach', 'navy', 'lilac', 'sage', 'sand']) add(key.toUpperCase(), linear(PALETTE[key]), 0);
  return {
    M, materials,
    textures: [
      await paintTexture([255, 255, 255], { size: 128, chips: 1, seed: 109 }),
      await woodTexture({ base: [255, 255, 255], grain: WOODS.oak.grain * 0.55 }, { size: 128, marks: true, seed: 109 }),
      await atlasTexture(),
      await metalTexture([255, 255, 255], { size: 64, seed: 109 }),
      await desktopTexture(),
    ],
  };
}

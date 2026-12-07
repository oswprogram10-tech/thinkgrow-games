// Six identical texture sources throughout the healthcare bundle; the printed faces share one atlas.
import { PALETTE as P, paintTexture, fabricTexture, metalTexture, tileTexture, drawing } from '../../style.mjs';

const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
export const M = { ivory: 0, teal: 1, mint: 2, sky: 3, butter: 4, peach: 5, lilac: 6, navy: 7, rubber: 8, steel: 9, cloth: 10, blanket: 11, floor: 12, print: 13, white: 14, blush: 15 };
export const TILES = {
  nicu: [0, 0, 256, 48], rehab: [256, 0, 256, 48], exercise: [0, 48, 256, 48],
  angio: [256, 48, 256, 48], child: [0, 96, 256, 48], eye: [256, 96, 256, 48],
  ecg: [0, 144, 256, 128], activity: [256, 144, 256, 128],
  chart: [0, 272, 128, 160], steps: [128, 272, 128, 160], shapes: [256, 272, 128, 160],
  circle: [270, 313, 41, 42], square: [325, 313, 44, 42], triangle: [266, 358, 46, 43],
  soap: [384, 272, 128, 40], gauze: [384, 312, 128, 40], swab: [384, 352, 128, 40], record: [384, 392, 128, 40],
  keys: [0, 432, 128, 80], walk: [128, 432, 128, 80], checked: [256, 432, 128, 80], care: [384, 432, 128, 80],
};

async function atlas() {
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${C.ivory}"/>`];
  const text = (x, y, str, size = 16, color = C.navy, extra = '') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${color}" ${extra}>${str}</text>`;
  const tile = (name, content, fill = C.ivory) => {
    const [x, y, w, h] = TILES[name];
    out.push(`<g transform="translate(${x},${y})"><rect width="${w}" height="${h}" fill="${fill}"/>${content}</g>`);
  };
  for (const [key, name, num] of [
    ['nicu', '신생아 집중치료실', '01'], ['rehab', '심장 재활운동실', '02'], ['exercise', '심폐운동 부하검사실', '03'],
    ['angio', '심혈관 조영실', '04'], ['child', '아동 발달평가센터', '05'], ['eye', '안과 엑시머레이저실', '06'],
  ]) {
    tile(key, `<rect x="4" y="4" width="248" height="40" rx="8" fill="${C.teal}"/><circle cx="24" cy="24" r="14" fill="${C.ivory}"/>${text(24, 29, num, 13, C.navy, 'text-anchor="middle"')}${text(45, 30, name, name.length > 10 ? 17 : 19, C.white)}`);
  }
  tile('ecg', `<path d="M10 33H246M10 57H246M10 81H246M10 105H246M38 23V115M72 23V115M106 23V115M140 23V115M174 23V115" fill="none" stroke="${C.teal}" stroke-width="1"/>${text(12, 18, '심박수 · 안정', 12, C.ivory)}<path d="M11 69H43L51 62L58 70L67 69L75 43L84 93L91 70H122L129 63L136 70H148L157 43L166 93L173 70H188" fill="none" stroke="${C.mint}" stroke-width="3.5" stroke-linejoin="round"/>${text(195, 63, '72', 33, C.mint)}${text(196, 81, 'bpm', 12, C.ivory)}${text(12, 117, '산소 98%     호흡 18', 14, C.ivory)}`, C.navy);
  tile('activity', `<rect x="6" y="6" width="244" height="27" rx="5" fill="${C.mint}"/>${text(128, 25, '같은 모양을 찾아요', 18, C.navy, 'text-anchor="middle"')}<rect x="13" y="41" width="68" height="62" rx="8" fill="${C.sky}"/><circle cx="47" cy="72" r="21" fill="${C.peach}"/><rect x="93" y="41" width="68" height="62" rx="8" fill="${C.butter}"/><rect x="109" y="54" width="36" height="36" rx="5" fill="${C.mint}"/><rect x="173" y="41" width="68" height="62" rx="8" fill="${C.sky}"/><path d="M207 51L184 91H230Z" fill="${C.lilac}"/>${text(128, 120, '하나 · 둘 · 셋', 14, C.navy, 'text-anchor="middle"')}`);
  tile('chart', `<rect x="7" y="6" width="114" height="148" rx="5" fill="${C.white}" stroke="${C.sand}"/>${text(16, 27, '건강 기록', 18)}<rect x="16" y="39" width="96" height="5" rx="2" fill="${C.mint}"/>${[58, 77, 96, 115, 134].map((y, i) => `<rect x="16" y="${y - 8}" width="8" height="8" rx="2" fill="${i < 3 ? C.teal : C.sand}"/><path d="M33 ${y - 3}H108" stroke="${C.steel}" stroke-width="2"/>`).join('')}`);
  tile('steps', `${text(64, 25, '천천히 운동해요', 16, C.navy, 'text-anchor="middle"')}<path d="M22 125H106" stroke="${C.teal}" stroke-width="6"/><circle cx="62" cy="54" r="11" fill="${C.peach}"/><path d="M62 68L61 96M61 80L36 89M61 80L87 69M61 96L41 123M61 96L87 121" stroke="${C.teal}" stroke-width="8" stroke-linecap="round"/>${text(64, 150, '준비 · 운동 · 휴식', 13, C.navy, 'text-anchor="middle"')}`);
  tile('shapes', `${text(64, 24, '함께 찾아요', 19, C.navy, 'text-anchor="middle"')}<circle cx="34" cy="61" r="17" fill="${C.peach}"/><rect x="74" y="44" width="33" height="33" rx="5" fill="${C.mint}"/><path d="M34 91L14 125H54Z" fill="${C.butter}"/><path d="M89 93L109 111L89 130L70 111Z" fill="${C.lilac}"/>${text(64, 151, '동그라미  네모', 14, C.navy, 'text-anchor="middle"')}`);
  for (const [key, name] of [['soap', '손 소독'], ['gauze', '거즈'], ['swab', '면봉'], ['record', '기록']]) {
    tile(key, `<rect x="4" y="4" width="120" height="32" rx="6" fill="none" stroke="${C.teal}" stroke-width="3"/>${text(64, 27, name, 21, C.navy, 'text-anchor="middle"')}`);
  }
  tile('keys', `<rect x="3" y="3" width="122" height="74" rx="8" fill="${C.sky}"/>${[0, 1, 2, 3].map(y => [0, 1, 2, 3, 4, 5, 6, 7].map(x => `<rect x="${9 + 14 * x}" y="${10 + 14 * y}" width="10" height="9" rx="2" fill="${C.ivory}"/>`).join('')).join('')}<rect x="39" y="66" width="51" height="5" rx="2" fill="${C.teal}"/>`);
  tile('walk', `<path d="M12 40H84M65 19L90 40L65 61" stroke="${C.teal}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/><rect x="101" y="12" width="11" height="22" rx="5" fill="${C.teal}"/><rect x="108" y="46" width="11" height="22" rx="5" fill="${C.teal}"/>`, C.cream);
  tile('checked', `${text(64, 28, '점검 완료', 23, C.navy, 'text-anchor="middle"')}<path d="M17 47L26 57L43 39" fill="none" stroke="${C.teal}" stroke-width="5"/>${text(80, 57, '2026 · 12', 14, C.navy, 'text-anchor="middle"')}`);
  tile('care', `<path d="M15 23H42V50H15Z" fill="${C.mint}"/><path d="M21 36H36M28 29V43" stroke="${C.teal}" stroke-width="4"/>${text(83, 30, '함께', 18, C.navy, 'text-anchor="middle"')}${text(83, 54, '건강해요', 17, C.navy, 'text-anchor="middle"')}`);
  out.push('</svg>');
  return drawing(out.join(''), 512, 512);
}

export async function materialSet() {
  const paint = (name, color) => ({ name, texture: 0, color: [...P[color].map(v => v / 255), 1] });
  return {
    materials: [
      paint('Warm cream powder coat', 'cream'), { name: 'Teal enamel', texture: 1 },
      paint('Mint wall protection', 'mint'), paint('Sky blue plastic', 'sky'), paint('Butter accent', 'butter'),
      paint('Peach accent', 'peach'), paint('Lilac accent', 'lilac'), paint('Navy controls', 'navy'),
      { name: 'Quiet rubber feet and grips', color: [...P.charcoal.map(v => v / 255), 1] },
      { name: 'Brushed steel fittings', texture: 3 },
      { name: 'Ivory woven upholstery', texture: 2 },
      { name: 'Mint woven covers', texture: 2, color: [...P.mint.map(v => v / 255), 1] },
      { name: 'Warm clean floor tiles', texture: 4 }, { name: 'Shared Korean print atlas', texture: 5 },
      paint('White end caps', 'white'), paint('Blush accent', 'blush'),
    ],
    textures: [
      await paintTexture(P.white, { size: 128, seed: 707, chips: 0.997, under: P.steel }),
      await paintTexture(P.teal, { size: 128, seed: 708, chips: 0.998, under: P.mint }),
      await fabricTexture(P.ivory, { size: 128, seed: 709 }),
      await metalTexture(P.steel, { size: 128, seed: 710 }),
      await tileTexture(P.sand, { size: 128, seed: 711, count: 2, grout: P.cream }),
      await atlas(),
    ],
  };
}

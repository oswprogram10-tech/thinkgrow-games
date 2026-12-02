import { drawing, PALETTE } from '../../style.mjs';
import { srgb } from './_bundle-prp268-original.mjs';

const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const color = name => hex(PALETTE[name]);
const text = (x, y, size, content, fill = color('navy'), extra = '') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei, sans-serif" font-size="${size}" fill="${fill}" ${extra}>${content}</text>`;
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;

export async function chalkAtlas(face) {
  const green = hex(srgb(face)), chalk = color('ivory'), yellow = color('butter');
  const body = `<rect width="512" height="512" fill="${green}"/>
    <g stroke="${chalk}" opacity=".035" fill="none" stroke-width="8" stroke-linecap="round">
      <path d="M45 92 Q172 78 275 92 M68 188 Q280 165 444 184 M24 364 Q123 345 221 363 M294 435 Q398 412 479 425"/>
    </g>
    ${text(30, 48, 28, '함께 배우는 교실', chalk)}
    ${text(378, 44, 13, '오늘의 배움', chalk)}
    <path d="M30 62 Q156 66 289 61" fill="none" stroke="${yellow}" stroke-width="2.5" stroke-linecap="round"/>
    ${text(35, 104, 23, '생각을 나눠요', chalk)}
    ${text(40, 145, 18, '1  관찰하기', chalk)}
    ${text(40, 181, 18, '2  질문하기', chalk)}
    ${text(40, 217, 18, '3  함께 정리하기', chalk)}
    <g fill="none" stroke="${chalk}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">
      <circle cx="382" cy="135" r="37"/><path d="M382 98 V172 M347 135 H419 M346 190 Q380 178 417 190"/>
      <path d="M443 101 l5 10 12 2 -9 8 2 12 -10 -6 -10 6 2 -12 -9 -8 12 -2 Z"/>
    </g>
    ${text(363, 225, 23, '2 + 3 = 5', yellow)}
    ${text(27, 302, 23, '오늘의 약속', chalk)}
    <path d="M26 317 H218" stroke="${yellow}" stroke-width="2"/>
    ${text(31, 361, 20, '귀 기울여 듣기', chalk)}
    ${text(31, 403, 20, '차례대로 말하기', chalk)}
    <g fill="none" stroke="${chalk}" stroke-width="2.5"><path d="M76 451 Q109 424 140 451 Q109 478 76 451 Z"/><path d="M109 438 V479"/></g>
    ${text(283, 302, 23, '함께 해봐요', chalk)}
    <path d="M283 317 H475" stroke="${yellow}" stroke-width="2"/>
    ${text(293, 360, 22, '3 + 2 = 5', chalk)}
    <g fill="none" stroke="${chalk}" stroke-width="2.5"><path d="M303 414 l31 -40 31 40 Z"/><rect x="388" y="378" width="44" height="39" rx="3"/><circle cx="369" cy="462" r="23"/></g>
    ${text(425, 480, 17, '짝꿍!', yellow)}`;
  return drawing(svg(512, 512, body), 512, 512);
}

export async function whiteAtlas(face) {
  const ivory = hex(srgb(face)), navy = color('navy'), teal = color('teal');
  return drawing(svg(512, 512, `<rect width="512" height="512" fill="${ivory}"/>
    ${text(30, 45, 27, '생각 모으기')}
    <path d="M30 59 Q150 62 273 58" stroke="${teal}" stroke-width="3" fill="none"/>
    ${text(34, 99, 19, '우리 반을 더 즐겁게 만드는 방법')}
    <g fill="${teal}"><circle cx="43" cy="139" r="4"/><circle cx="43" cy="178" r="4"/><circle cx="43" cy="217" r="4"/></g>
    ${text(62, 146, 18, '친구의 말을 끝까지 들어요')}
    ${text(62, 185, 18, '궁금한 것은 함께 찾아요')}
    ${text(62, 224, 18, '쓴 물건은 제자리에 놓아요')}
    <path d="M420 133 Q401 105 383 123 Q373 141 421 170 Q469 141 457 123 Q441 105 420 133 Z" fill="none" stroke="${color('blush')}" stroke-width="3"/>
    ${text(376, 202, 17, '좋은 생각!', teal)}
    ${text(28, 304, 24, '오늘의 배움')}
    <path d="M28 319 H226" fill="none" stroke="${teal}" stroke-width="2.5"/>
    ${text(40, 352, 20, '모양을 찾아요')}
    <g fill="none" stroke-width="3" stroke-linejoin="round"><path d="M47 413 l27 -40 27 40 Z" stroke="${teal}"/><circle cx="139" cy="396" r="21" stroke="${navy}"/><rect x="183" y="376" width="38" height="38" rx="3" stroke="${color('clay')}"/></g>
    ${text(55, 452, 16, '세모 · 동그라미 · 네모')}
    ${text(64, 483, 16, '함께 찾아볼까요?', teal)}
    <g transform="translate(256 270)">
      <rect x="12" y="13" width="230" height="211" rx="4" fill="none" stroke="${color('sand')}" stroke-width="2"/>
      ${text(31, 57, 26, '생각 카드')}${text(32, 102, 19, '관찰 → 질문 → 발견')}
      <path d="M33 131 H220 M33 160 H220 M33 189 H173" stroke="${navy}" opacity=".35" stroke-width="2"/>
    </g>`), 512, 512);
}

export async function noticeAtlas(paper) {
  const ivory = hex(srgb(paper)), navy = color('navy'), clay = color('clay');
  return drawing(svg(512, 256, `<rect width="512" height="256" fill="${ivory}"/>
    <rect x="14" y="14" width="228" height="228" rx="3" fill="none" stroke="${color('sand')}" stroke-width="2"/>
    ${text(32, 54, 26, '우리 반 소식', clay)}
    <path d="M30 70 H226" stroke="${color('sand')}" stroke-width="2"/>
    ${text(33, 104, 20, '이번 주 배움')}${text(33, 136, 18, '책 읽고 생각 나누기')}
    <g fill="none" stroke="${navy}" opacity=".55" stroke-width="1.5"><rect x="34" y="158" width="188" height="55" rx="2"/><path d="M34 176 H222 M70 158 V213 M108 158 V213 M146 158 V213 M184 158 V213"/></g>
    ${text(44, 171, 12, '월  화  수  목  금')}${text(83, 234, 15, '함께해요!', clay)}
    <rect x="270" y="14" width="228" height="228" rx="3" fill="none" stroke="${color('sand')}" stroke-width="2"/>
    ${text(287, 55, 26, '책 친구 모임', clay)}
    ${text(288, 91, 18, '목요일 · 도서실')}
    <g stroke="${navy}" stroke-width="2.5" fill="none" stroke-linejoin="round"><path d="M312 122 Q346 112 384 128 Q423 112 458 122 V179 Q421 171 384 187 Q347 171 312 179 Z"/><path d="M384 128 V187 M325 136 Q350 132 371 142 M397 142 Q422 132 445 136 M325 151 Q350 147 371 157 M397 157 Q422 147 445 151"/></g>
    ${text(291, 219, 18, '좋아하는 책을 가져와요')}`), 512, 256);
}

// Identical image across all five GLBs: small, readable handling and inventory labels.
export async function labelsAtlas() {
  const cream = color('cream'), ink = color('navy'), sand = color('sand');
  let body = `<rect width="512" height="256" fill="${cream}"/>`;
  const labels = [['함께 배우는 교실', '소중히 사용해요'], ['천천히 펼쳐요', '손 끼임 주의'], ['바퀴 잠금 · 회전 고정', '수업 후 제자리에'], ['오늘의 배움', '모두 함께 생각해요'], ['학습 교구  03', '교실 · 도서실'], ['분필 · 지우개', '사용 후 정리해요']];
  labels.forEach(([a, b], i) => {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 85;
    body += `<rect x="${x + 6}" y="${y + 5}" width="244" height="73" rx="7" fill="none" stroke="${sand}" stroke-width="2"/>` +
      text(x + 128, y + 35, 20, a, ink, 'text-anchor="middle"') + text(x + 128, y + 61, 15, b, ink, 'text-anchor="middle"');
  });
  return drawing(svg(512, 256, body), 512, 256);
}

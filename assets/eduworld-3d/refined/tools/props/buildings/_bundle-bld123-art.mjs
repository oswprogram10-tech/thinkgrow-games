// Four byte-identical, small textures shared by all four L18 halls.
import { PALETTE as P, drawing, woodTexture } from '../../style.mjs';

const css = c => `rgb(${c.join(',')})`;
const ink = css(P.navy), cream = css(P.cream), mint = css(P.mint);
const green = 'rgb(48,88,76)';
const text = (x, y, size, value, color = ink) => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" text-anchor="middle" fill="${color}">${value}</text>`;

export async function bundleTextures() {
  const names = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
    <rect width="256" height="64" fill="${green}"/><rect y="64" width="256" height="64" fill="${css(P.clay)}"/>
    <g fill="none" stroke="${mint}" stroke-width="2"><rect x="3" y="3" width="250" height="58" rx="5"/><rect x="3" y="67" width="250" height="58" rx="5"/></g>
    ${text(128, 29, 27, '수족관 전시동', cream)}${text(128, 49, 11, '작은 바다 · 생태 관찰', cream)}
    ${text(128, 93, 27, '동물원 교육관', cream)}${text(128, 113, 11, '동물 친구들과 배우는 생명', cream)}
  </svg>`;
  const labels = ['18-08', '18-09', '관람중', '관리실', '관람 안내', '분리수거', '생태 교실', '입장권'];
  let atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${cream}"/>`;
  labels.forEach((value, i) => {
    const x = i % 4 * 64, y = Math.floor(i / 4) * 64;
    atlas += `<rect x="${x + 2}" y="${y + 3}" width="60" height="58" rx="5" fill="${i < 4 ? green : css(P.butter)}" stroke="${mint}" stroke-width="2"/>${text(x + 32, y + 36, value.length > 4 ? 12 : 14, value, i < 4 ? cream : ink)}`;
  });
  for (let i = 0; i < 2; i++) {
    const x = i * 128;
    atlas += `<rect x="${x + 3}" y="132" width="122" height="120" rx="5" fill="${mint}" stroke="${green}" stroke-width="3"/>${text(x + 64, 156, 19, '관람 안내')}${text(x + 64, 180, 14, '10:00 – 18:00')}${text(x + 64, 203, 13, i ? '동물 생태 교실' : '바다 생물 관찰')}${text(x + 64, 229, 11, '천천히 둘러보세요')}`;
  }
  atlas += '</svg>';
  const art = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="128" height="256" fill="${css(P.sky)}"/><rect x="128" width="128" height="256" fill="${css(P.sage)}"/>
    ${text(64, 28, 17, '바다 친구들')}${text(192, 28, 17, '동물 친구들')}
    <path d="M0 189 Q35 170 67 189 T128 189 V256 H0Z" fill="${css(P.teal)}"/>
    <path d="M0 220 Q40 204 78 220 T128 220 V256 H0Z" fill="${css(P.sand)}"/>
    <g fill="${css(P.butter)}"><path d="M27 86 Q61 52 94 86 Q61 118 27 86 Z M27 86 L10 70 V102Z"/><path d="M53 150 Q77 125 104 150 Q78 174 53 150 Z M53 150 L39 138 V162Z"/></g>
    <g fill="${ink}"><circle cx="81" cy="83" r="3"/><circle cx="94" cy="147" r="2.5"/></g>
    <g stroke="${green}" stroke-width="5" fill="none"><path d="M13 226 Q8 191 23 171 M25 227 Q42 195 34 181 M114 226 Q98 201 110 180"/></g>
    <g fill="${cream}"><circle cx="17" cy="126" r="4"/><circle cx="24" cy="112" r="3"/><circle cx="109" cy="61" r="3"/></g>
    <path d="M128 212 Q168 192 205 211 T256 214 V256 H128Z" fill="${css(P.teal)}"/>
    <g fill="${css(P.butter)}"><ellipse cx="181" cy="121" rx="30" ry="23"/><circle cx="211" cy="108" r="18"/><path d="M157 134 L147 166 H163 L176 137 M184 140 L190 169 H202 L200 132Z"/><path d="M215 91 L212 74 L224 88Z"/></g>
    <g fill="${css(P.clay)}"><circle cx="212" cy="106" r="3"/><ellipse cx="169" cy="117" rx="6" ry="9"/><ellipse cx="189" cy="126" rx="5" ry="7"/></g>
    <g fill="${green}"><path d="M139 218 V177 H144 V218Z M239 219 V168 H244 V219Z"/><ellipse cx="141" cy="173" rx="11" ry="22"/><ellipse cx="241" cy="165" rx="12" ry="24"/></g>
    ${text(64, 245, 11, '함께 지켜요, 우리 바다')}${text(192, 245, 11, '생명을 아끼는 마음')}
  </svg>`;
  return [await drawing(names, 256, 128), await drawing(atlas, 256, 256), await drawing(art, 256, 256),
    await woodTexture('oak', { size: 128, marks: false })];
}

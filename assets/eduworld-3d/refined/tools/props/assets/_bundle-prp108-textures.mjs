import { PALETTE, WOODS, paintTexture, woodTexture, metalTexture, drawing } from '../../style.mjs';

const rgb = c => `rgb(${c.join(',')})`;
const C = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, rgb(v)]));
const font = 'font-family="WenQuanYi Zen Hei"';
const text = (x, y, s, value, color = C.charcoal) =>
  `<text x="${x}" y="${y}" ${font} font-size="${s}" text-anchor="middle" fill="${color}">${value}</text>`;

async function atlas() {
  const label = (x, y, title, sub, accent) => `<g transform="translate(${x},${y})">
    <rect x="3" y="5" width="250" height="54" rx="9" fill="${C.ivory}"/>
    <rect x="3" y="5" width="8" height="54" rx="4" fill="${accent}"/>
    ${text(131, 31, 21, title)}${text(131, 49, 12, sub, C.navy)}</g>`;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="white"/>
    ${label(0, 0, '과학 · 01', '관찰하고 발견해요', C.teal)}
    ${label(256, 0, '목공 · 02', '함께 만드는 즐거움', C.brass)}
    ${label(0, 64, '미술 · 03', '상상을 그려요', C.peach)}
    ${label(256, 64, '실험 · 03', '바르게 앉아요', C.sky)}
    ${label(0, 128, '2학년 1반 · 14번', '우리 교실', C.teal)}
    ${label(256, 128, '편안히 앉아요', '01 · 함께 쓰는 의자', C.mint)}
    ${label(0, 192, '물', '사용 후 잠가요', C.sky)}
    ${label(256, 192, '전원', '사용 후 꺼요', C.clay)}
    <g transform="translate(0,256) scale(.625,1)"><rect x="2" y="2" width="252" height="124" rx="3" fill="${C.ivory}"/>
      <path d="M13 25H111M13 31H83" stroke="${C.warmGrey}" stroke-width="1"/>
      ${text(189, 22, 14, '나의 작은 정원', C.navy)}
      <path d="M16 101Q49 74 82 101T151 100T241 99" fill="none" stroke="${C.sage}" stroke-width="9"/>
      <path d="M58 99V55m-13 18q12 -22 25 -10M147 101V63m-10 14q12 -19 24 -8" fill="none" stroke="${C.teal}" stroke-width="3"/>
      <circle cx="58" cy="49" r="15" fill="${C.blush}"/><circle cx="147" cy="54" r="12" fill="${C.butter}"/>
      <circle cx="58" cy="49" r="5" fill="${C.butter}"/><circle cx="147" cy="54" r="4" fill="${C.clay}"/>
      <path d="M200 39l9 -9 9 9 -9 9z" fill="${C.sky}"/><path d="M202 44l-11 17" stroke="${C.navy}" stroke-width="1"/>
    </g>
    <g transform="translate(160,256) scale(.75,1)"><rect x="2" y="2" width="252" height="124" rx="3" fill="${C.ivory}"/>
      ${text(128, 22, 16, '작은 책꽂이 · 만들기', C.navy)}
      <g fill="none" stroke="${C.navy}" stroke-width="1.5"><path d="M51 91V49l71 -14 76 25v39l-76 -25zM51 49l71 25 76 -14M122 74v39M51 91l71 22 76 -14"/>
      <path d="M37 48V94m-5 -46h10m-10 46h10M51 114l71 13m-71 -17v8m71 6v6" stroke-width=".7"/></g>
      ${text(31, 76, 9, '120', C.navy)}${text(83, 123, 9, '180', C.navy)}
    </g>
    <g transform="translate(352,256)"><rect x="2" y="2" width="156" height="124" rx="3" fill="${C.ivory}"/>
      ${text(80, 24, 18, '관찰 기록', C.navy)}
      <path d="M16 36H144M87 46H143M87 59H143M87 72H143M17 103H143M17 114H113" stroke="${C.warmGrey}" stroke-width="1"/>
      <path d="M26 88Q25 51 67 47Q69 81 26 88Z" fill="${C.mint}" stroke="${C.teal}" stroke-width="1.5"/>
      <path d="M24 92L61 54M35 80l-3 -14m13 3l13 3M45 69l-2 -13" stroke="${C.teal}" fill="none" stroke-width="1"/>
      ${text(117, 89, 10, '잎의 모양', C.navy)}
    </g>
    <g transform="translate(0,384)"><rect width="256" height="128" fill="white"/>
      <rect x="10" y="10" width="236" height="108" rx="3" fill="none" stroke="#bfc4c4" stroke-width="1"/>`;
  for (let x = 22; x <= 238; x += 12) svg += `<path d="M${x} 10V118" stroke="#e0e3e3" stroke-width=".65"/>`;
  for (let y = 22; y <= 106; y += 12) svg += `<path d="M10 ${y}H246" stroke="#e0e3e3" stroke-width=".65"/>`;
  svg += `<path d="M15 20v-5h5m216 0h5v5m0 88v5h-5m-216 0h-5v-5" stroke="#8b9696" fill="none" stroke-width="1.5"/></g>
    <g transform="translate(256,384)"><rect x="1" y="1" width="254" height="30" rx="3" fill="${C.sand}"/>`;
  for (let i = 0; i <= 50; i++) svg += `<path d="M${7 + i * 4.8} 3v${i % 5 ? 6 : 12}" stroke="${C.charcoal}" stroke-width=".7"/>`;
  for (let i = 0; i <= 10; i++) svg += text(7 + i * 24, 26, 8, String(i));
  svg += `</g><g transform="translate(256,416)"><rect x="3" y="2" width="122" height="28" rx="4" fill="${C.ivory}"/>${text(64, 22, 20, '도구')}</g>
    <g transform="translate(384,416)"><rect x="3" y="2" width="122" height="28" rx="4" fill="${C.ivory}"/>${text(64, 22, 20, '재료')}</g>
    <g transform="translate(256,448)"><rect x="1" y="1" width="126" height="30" rx="4" fill="${C.butter}"/>${text(64, 23, 19, '손 조심')}</g>
    <g transform="translate(384,448)"><rect width="64" height="64" fill="${C.sky}"/>
      <path d="M10 8V56M10 13h16m-16 11h10m-10 11h16m-16 11h10" fill="none" stroke="${C.navy}" stroke-width="2"/>
      ${text(42, 36, 12, '50')}${text(42, 50, 10, 'mL')}</g>
    <g transform="translate(448,448)"><rect width="32" height="32" fill="white"/>
      <circle cx="16" cy="16" r="11" fill="#c6cbd0" stroke="#6e7a86" stroke-width="1.5"/><path d="M10 16h12m-6 -6v12" stroke="#536473" stroke-width="2"/></g>
    <g transform="translate(480,448)"><rect width="32" height="32" fill="white"/>
      <circle cx="16" cy="16" r="10" fill="#74766f"/><circle cx="15" cy="15" r="7" fill="#626660"/>
      <path d="M8 13q8 -9 16 0" fill="none" stroke="#a1a39b" stroke-width="1"/></g>
    <rect x="256" y="480" width="64" height="32" fill="white"/>
    <g transform="translate(320,480)"><rect width="64" height="32" fill="${C.ivory}"/>
      <path d="M0 7H64M0 23H64M8 0V32M24 0V32M40 0V32M56 0V32" stroke="${C.teal}" stroke-opacity=".45" stroke-width="3"/>
      <path d="M0 3H64M0 29H64" stroke="${C.warmGrey}" stroke-width=".7"/></g></svg>`;
  return drawing(svg, 512, 512);
}

let shared;
export function bundleTextures() {
  // Neutral texture modulation keeps the source's linear colour factors exact.
  // These four byte-identical images are reused by every member of the bundle.
  return shared ??= Promise.all([
    paintTexture([255, 255, 255], { size: 128, seed: 108, chips: 1 }),
    woodTexture({ base: [255, 255, 255], grain: WOODS.oak.grain }, { size: 256, seed: 108, marks: true }),
    metalTexture([255, 255, 255], { size: 128, seed: 108 }),
    atlas(),
  ]);
}

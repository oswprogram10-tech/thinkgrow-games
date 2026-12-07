import { drawing, woodTexture } from '../../style.mjs';

const font = 'font-family="WenQuanYi Zen Hei" text-anchor="middle"';
const colors = ['#245d4b', '#294f70', '#78503c', '#733b55'];
function sign(index) {
  const x = index % 2 * 256, y = Math.floor(index / 2) * 128, drive = index > 1;
  return `<g transform="translate(${x} ${y})">
    <rect width="256" height="128" fill="${colors[index]}"/>
    <rect x="4" y="4" width="248" height="120" rx="5" fill="none" stroke="#e5ca8b" stroke-width="2"/>
    <g ${font} fill="#fff1cf" font-weight="bold">
      <text x="156" y="${drive ? 46 : 58}" font-size="${drive ? 28 : 32}">${drive ? '자동차극장' : '돔영상관'}</text>
      <text x="156" y="${drive ? 78 : 87}" font-size="${drive ? 21 : 15}">${drive ? '운영동' : index ? '몰입형 영상 · 제2관' : '별빛 속으로 · 제1관'}</text>
      <text x="128" y="113" font-size="13">${drive ? '입장권 · 상영 안내' : '우리 동네 미디어 극장'}</text>
    </g>
  </g>`;
}
function poster(index) {
  const x = index % 2 * 128, y = Math.floor(index / 2) * 128, drive = index > 1;
  return `<g transform="translate(${x} ${y})">
    <rect width="128" height="128" fill="${colors[index]}"/>
    <rect x="5" y="5" width="118" height="118" fill="none" stroke="#ddbb7c" stroke-width="2"/>
    <g fill="#ffe7ad"><circle cx="22" cy="35" r="2"/><circle cx="102" cy="38" r="2"/><circle cx="91" cy="55" r="1.5"/>
      <path d="M39 28 L40 33 L45 34 L40 35 L39 40 L38 35 L33 34 L38 33 Z"/>
    </g>
    ${drive ? '<rect x="28" y="34" width="72" height="41" rx="2" fill="#f5e9c7"/><path d="M59 42 L59 66 L78 54 Z" fill="#bf7655"/><path d="M23 89 L31 80 H50 L58 89 V100 H21 V89 M73 89 L81 80 H100 L108 89 V100 H71 V89" fill="#bcd2c2"/><circle cx="29" cy="101" r="4" fill="#e5bb78"/><circle cx="51" cy="101" r="4" fill="#e5bb78"/><circle cx="79" cy="101" r="4" fill="#e5bb78"/><circle cx="101" cy="101" r="4" fill="#e5bb78"/>'
      : '<circle cx="64" cy="69" r="28" fill="#ddb66e"/><ellipse cx="64" cy="69" rx="43" ry="10" fill="none" stroke="#b8d3d4" stroke-width="4" transform="rotate(-23 64 69)"/><path d="M32 98 Q64 78 97 98" fill="none" stroke="#eedbb2" stroke-width="2"/>'}
    <g ${font} fill="#fff0d1"><text x="64" y="23" font-size="15" font-weight="bold">${drive ? '별빛 자동차극장' : '오늘의 돔영상'}</text>
      <text x="64" y="116" font-size="12">${drive ? '해 질 무렵 만나요' : index ? '우주를 만나는 시간' : '반짝이는 작은 우주'}</text></g>
  </g>`;
}

let cached;
export function bundleTextures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${[0, 1, 2, 3].map(sign).join('')}</svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff0d0"/>
      ${colors.map((c, i) => `<rect x="${i % 2 * 128}" y="${Math.floor(i / 2) * 32}" width="128" height="32" fill="${c}"/>`).join('')}
      <rect y="64" width="128" height="64" fill="#245d4b"/><rect x="128" y="64" width="128" height="64" fill="#733b55"/>
      <rect y="160" width="128" height="32" fill="#315d4d"/><rect x="128" y="160" width="128" height="32" fill="#7b6549"/>
      <g ${font} fill="#fff0ce" font-weight="bold">
        <text x="64" y="23" font-size="22">7-06 A</text><text x="192" y="23" font-size="22">7-06 B</text>
        <text x="64" y="55" font-size="22">7-07 A</text><text x="192" y="55" font-size="22">7-07 B</text>
        <text x="64" y="87" font-size="19">상영 안내</text><text x="192" y="87" font-size="19">입장 안내</text>
        <text x="64" y="110" font-size="13">11:00 · 14:00 · 16:00</text><text x="192" y="110" font-size="14">주차 · 매표 · 매점</text>
        <text x="64" y="182" font-size="19">재활용</text><text x="192" y="182" font-size="17">일반 쓰레기</text>
      </g>
      <g ${font} fill="#315c50">
        <text x="128" y="149" font-size="18">매표소 · 안내 데스크</text>
        <text x="128" y="212" font-size="18">후문 · 비상구</text>
        <text x="64" y="244" font-size="21">운영중</text><text x="192" y="243" font-size="16">다음 상영 14:00</text>
      </g>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${[0, 1, 2, 3].map(poster).join('')}</svg>`, 256, 256),
    woodTexture('oak', { seed: 387, size: 128, marks: false }),
  ]);
  return cached;
}

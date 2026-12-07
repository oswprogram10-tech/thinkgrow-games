import { drawing, woodTexture } from '../../style.mjs';

// The same four images are used by all four models; walls, roofs and glass stay flat.
let shared;
const font = 'font-family="WenQuanYi Zen Hei" text-anchor="middle"';
const bicycle = (x, y, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})" fill="none" stroke="#fff2d5" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><circle cx="-23" cy="10" r="14"/><circle cx="25" cy="10" r="14"/><path d="M-23 10L-11-15L4 10ZM-11-15H15L4 10M25 10L12-24H23M-17-21H-6"/></g>`;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="128" fill="#315f55"/><rect y="128" width="512" height="128" fill="#34596a"/>
      ${[0, 128].map(y => `<rect x="6" y="${y + 6}" width="500" height="116" rx="5" fill="none" stroke="#dec18b" stroke-width="3"/>`).join('')}
      ${bicycle(64, 68, 1.12)}
      <text x="310" y="54" ${font} font-size="43" font-weight="bold" fill="#fff2d5">자전거 여행자</text>
      <text x="310" y="103" ${font} font-size="43" font-weight="bold" fill="#fff2d5">지원센터</text>
      <rect x="36" y="157" width="55" height="74" rx="6" fill="none" stroke="#fff2d5" stroke-width="5"/><path d="M52 153V147H75V153M66 166L52 193H67L59 217L79 187H64Z" fill="#dec18b"/>
      <text x="310" y="182" ${font} font-size="43" font-weight="bold" fill="#fff2d5">전동자전거</text>
      <text x="310" y="231" ${font} font-size="43" font-weight="bold" fill="#fff2d5">충전보관소</text>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['9-4A', '9-4B', '9-5A', '9-5B'].map((t, i) => `<rect x="${i % 2 * 128 + 3}" y="${Math.floor(i / 2) * 32 + 2}" width="122" height="28" rx="3" fill="#315f55"/><text x="${i % 2 * 128 + 64}" y="${Math.floor(i / 2) * 32 + 24}" ${font} font-size="24" fill="#fff2d5">${t}</text>`).join('')}
      <rect x="3" y="67" width="250" height="30" rx="3" fill="#315f55"/><text x="128" y="90" ${font} font-size="22" fill="#fff2d5">이용안내 09–18시</text>
      <text x="128" y="123" ${font} font-size="21" fill="#34596a">직원 출입구</text>
      <rect x="3" y="132" width="122" height="57" rx="3" fill="#315f55"/><text x="64" y="155" ${font} font-size="20" fill="#fff2d5">여행 안내</text><text x="64" y="178" ${font} font-size="17" fill="#dec18b">지도 · 공기주입</text>
      <rect x="131" y="132" width="122" height="57" rx="3" fill="#34596a"/><text x="192" y="155" ${font} font-size="20" fill="#fff2d5">안전 충전</text><text x="192" y="178" ${font} font-size="17" fill="#dec18b">충전 · 보관</text>
      <text x="64" y="215" ${font} font-size="20" fill="#315f55">종이</text><text x="192" y="215" ${font} font-size="20" fill="#34596a">재활용</text>
      <rect x="3" y="227" width="122" height="26" rx="3" fill="#315f55"/><text x="64" y="247" ${font} font-size="18" fill="#fff2d5">자전거 길</text><rect x="131" y="227" width="122" height="26" rx="3" fill="#34596a"/><text x="192" y="247" ${font} font-size="18" fill="#fff2d5">충전중</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 378 }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="128" height="256" fill="#f2ead6"/><rect x="128" width="128" height="256" fill="#e1eee6"/>
      <rect x="4" y="4" width="120" height="248" rx="4" fill="none" stroke="#315f55" stroke-width="3"/><rect x="132" y="4" width="120" height="248" rx="4" fill="none" stroke="#34596a" stroke-width="3"/>
      <text x="64" y="30" ${font} font-size="20" fill="#315f55">자전거길</text>
      <path d="M22 47Q88 63 60 111T96 197" fill="none" stroke="#a4c9d5" stroke-width="16"/>
      <path d="M95 51L95 87L38 117L38 160L86 188" fill="none" stroke="#52865b" stroke-width="6" stroke-linejoin="round"/>
      <g fill="#c7774e" stroke="#fff7de" stroke-width="2"><circle cx="95" cy="51" r="7"/><circle cx="38" cy="117" r="7"/><circle cx="86" cy="188" r="7"/></g>
      <text x="64" y="223" ${font} font-size="16" fill="#315f55">강변 · 마을</text><text x="64" y="244" ${font} font-size="15" fill="#315f55">안전하게 천천히</text>
      <text x="192" y="30" ${font} font-size="20" fill="#34596a">안전 충전</text>
      <rect x="168" y="54" width="48" height="76" rx="5" fill="#34596a"/><rect x="181" y="46" width="22" height="10" rx="2" fill="#34596a"/><path d="M194 64L179 94H192L186 118L207 85H193Z" fill="#dec18b"/>
      <path d="M163 151L177 164L218 143" fill="none" stroke="#52865b" stroke-width="6"/>
      <text x="192" y="192" ${font} font-size="15" fill="#34596a">전원 확인</text><text x="192" y="216" ${font} font-size="15" fill="#34596a">정품 충전기</text><text x="192" y="240" ${font} font-size="15" fill="#34596a">충전 후 분리</text>
    </svg>`, 256, 256),
  ]);
}

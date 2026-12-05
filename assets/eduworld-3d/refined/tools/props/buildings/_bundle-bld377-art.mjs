import { drawing, woodTexture } from '../../style.mjs';

let cached;
export async function bundleTextures() {
  if (cached) return cached;
  const bike = (x, y, k, ink) => `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><circle cx="-28" cy="10" r="17"/><circle cx="30" cy="10" r="17"/><path d="M-28 10L-10-20L9 10H-28L-6-9H22L30 10M-15-22H-4M17-30H25L22-9"/></g>`;
  const signs = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#174f43"/><rect y="128" width="512" height="128" fill="#153e56"/>
    ${[0, 128].map(y => `<g transform="translate(0 ${y})">
      <g fill="none" stroke="#e9d9ac" stroke-width="2"><rect x="5" y="5" width="246" height="118" rx="5"/><rect x="261" y="5" width="246" height="118" rx="5"/></g>
      ${bike(43,58,.55,'#f8efce')}${bike(384,29,.39,'#f8efce')}
      <g font-family="WenQuanYi Zen Hei" fill="#fff2d0" text-anchor="middle">
        <text x="161" y="49" font-size="27">공공자전거</text><text x="161" y="86" font-size="29">운영센터</text>
        <text x="384" y="84" font-size="30">자전거 대여소</text><text x="384" y="112" font-size="14">우리 동네 · 함께 달려요</text>
      </g></g>`).join('')}</svg>`, 512, 256);
  const labels = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#fff1d1"/>
    <g font-family="WenQuanYi Zen Hei" fill="#174b43" text-anchor="middle">
      <rect width="128" height="40" fill="#174b43"/><rect x="128" width="128" height="40" fill="#153e56"/>
      <text x="64" y="29" font-size="26" fill="#fff1d1">09-2</text><text x="192" y="29" font-size="26" fill="#fff1d1">09-3</text>
      <text x="128" y="68" font-size="24">영업중 · 어서 오세요</text><text x="128" y="103" font-size="24">관계자 출입문</text>
      <text x="128" y="137" font-size="23">자전거 점검 · 공기 주입</text>
      <rect y="148" width="128" height="40" fill="#1e6250"/><rect x="128" y="148" width="128" height="40" fill="#294b6a"/>
      <text x="64" y="176" font-size="23" fill="#fff4d5">재활용</text><text x="192" y="176" font-size="23" fill="#fff4d5">일반쓰레기</text>
      <text x="128" y="215" font-size="22">안전모 · 대여 안내</text><text x="128" y="245" font-size="19">매일 09:00 – 18:00</text>
    </g></svg>`, 256, 256);
  const displays = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#719f87"/>
    <g fill="none" stroke="#e8dcc0" stroke-width="2"><path d="M0 83H256M0 171H256"/></g>
    <g fill="#edb56e" stroke="#735d44" stroke-width="2"><path d="M20 63V48Q20 25 42 25T64 48V63Z"/><path d="M91 63V48Q91 25 113 25T135 48V63Z"/><path d="M165 63V48Q165 25 187 25T209 48V63Z"/></g>
    <g stroke="#f6ecd5" stroke-width="4"><path d="M33 33V54M105 33V54M179 33V54"/></g>
    ${bike(61,125,.87,'#e8d4a8')}${bike(183,125,.87,'#243f43')}
    <g fill="#243f43"><rect x="20" y="193" width="73" height="42" rx="3"/><rect x="158" y="193" width="73" height="42" rx="3"/></g>
    <g fill="#8bc5bb"><rect x="25" y="198" width="63" height="31"/><rect x="163" y="198" width="63" height="31"/></g>
    <g fill="none" stroke="#f3deaa" stroke-width="3"><path d="M30 221L45 208L62 217L81 202M168 216L180 223L198 204L221 214"/></g>
    <g fill="#524b39"><path d="M51 235H62V243H76V247H37V243H51Z"/><path d="M189 235H200V243H214V247H175V243H189Z"/></g>
  </svg>`, 256, 256);
  cached = [signs, labels, displays, await woodTexture('oak', { size: 128, seed: 377, marks: false })];
  return cached;
}

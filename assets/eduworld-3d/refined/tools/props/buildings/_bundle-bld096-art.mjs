import { drawing, labelTexture, woodTexture, PALETTE } from '../../style.mjs';

let cached;
export async function bundleTextures() {
  if (cached) return cached;
  const signs = await Promise.all([
    labelTexture([{ text: '요가스튜디오', size: 38, color: '#f8f4e8' }, { text: '호흡 · 균형 · 휴식', size: 17, color: '#f0dea0' }],
      { width: 320, height: 112, paper: '#527e70', border: '#b2decd', radius: 6, out: [256, 96] }),
    labelTexture([{ text: '필라테스센터', size: 38, color: '#f8f4e8' }, { text: '바른 자세 · 건강한 움직임', size: 15, color: '#f0dea0' }],
      { width: 320, height: 112, paper: '#5c708c', border: '#b0d0e0', radius: 6, out: [256, 96] }),
  ]);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f8f4e8"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#52776d">
      <text x="64" y="17" font-size="13">수련 시간 안내</text><text x="64" y="34" font-size="12">07:00 ~ 21:00</text>
      <text x="192" y="17" font-size="13">필라테스 예약</text><text x="192" y="34" font-size="12">09:00 ~ 21:00</text>
      <rect x="1" y="49" width="94" height="34" rx="4" fill="#527e70"/>
      <text x="48" y="72" fill="#f8f4e8" font-size="20">영업중</text>
      <rect x="97" y="49" width="78" height="34" fill="#5c708c"/><text x="136" y="72" fill="#f8f4e8" font-size="21">12-3</text>
      <text x="216" y="63" font-size="12">관계자</text><text x="216" y="78" font-size="12">출입문</text>
      <rect x="3" y="87" width="122" height="102" fill="#b2decd"/><rect x="131" y="87" width="122" height="102" fill="#ccc0e2"/>
      <text x="64" y="105" font-size="14">오늘도 깊은 호흡</text><text x="192" y="105" font-size="14">나를 위한 움직임</text>
      <circle cx="64" cy="120" r="7" fill="#527e70"/><path d="M64 128v22m-24-14 24 9 24-9m-41 31 17-17 17 17M40 168h48" fill="none" stroke="#527e70" stroke-width="5" stroke-linecap="round"/>
      <path d="M151 160h82m-72 0v15m61-15v15M167 150h48m-18 0 13-25m-17 16-20-11" fill="none" stroke="#5c708c" stroke-width="5" stroke-linecap="round"/><circle cx="215" cy="119" r="7" fill="#5c708c"/>
      <text x="64" y="183" font-size="10">요가 · 명상 · 스트레칭</text><text x="192" y="183" font-size="10">1:1 레슨 · 소그룹 수업</text>
    </g>
    <rect y="192" width="256" height="64" fill="#9fcfc5"/>
    <path d="M0 246h128m0 0h128" stroke="#eedfc4" stroke-width="8"/>
    <g fill="#7897a7"><rect x="10" y="210" width="13" height="31" rx="5"/><rect x="27" y="202" width="13" height="39" rx="5"/></g>
    <rect x="45" y="215" width="15" height="26" rx="5" fill="#ccc0e2"/><rect x="67" y="225" width="37" height="6" rx="2" fill="#f8f4e8"/><rect x="69" y="233" width="33" height="7" rx="2" fill="#f2c4aa"/>
    <path d="M112 231v-23m0 7-9-8m9 14 8-11" fill="none" stroke="#73946e" stroke-width="4"/><path d="M105 231h14l-2 10h-10z" fill="#ce9678"/>
    <path d="M138 233h106m-95 0v12m84-12v12m-81-12v-29m0 4h-10" fill="none" stroke="#5c708c" stroke-width="4"/>
    <rect x="162" y="222" width="63" height="8" rx="3" fill="#ccc0e2"/><path d="M171 217h42m-38-4h34" stroke="#f8f4e8" stroke-width="4"/>
  </svg>`;
  cached = [...signs, await drawing(svg, 256, 256), await woodTexture('oak', { size: 128, marks: false })];
  return cached;
}

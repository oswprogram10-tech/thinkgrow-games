import { PALETTE, drawing, woodTexture, roofTexture } from '../../style.mjs';

// Every variant embeds these same four small images. The 512 px image is the
// Korean signboard atlas; all other images are at most 256 px.
export async function makeTextures() {
  const font = 'font-family="WenQuanYi Zen Hei, sans-serif"';
  const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#f8f4e8"/>
    <rect x="3" y="3" width="506" height="76" rx="6" fill="#507f7e"/>
    <path d="M22 59 L43 23 L64 59Z" fill="#f8f4e8"/>
    <circle cx="59" cy="26" r="8" fill="#ceb070"/>
    <text x="286" y="58" ${font} font-size="58" font-weight="bold" text-anchor="middle" fill="#f8f4e8">기념관</text>
    <rect x="3" y="84" width="506" height="76" rx="6" fill="#9c6657"/>
    <path d="M19 105 Q37 96 53 108 Q69 96 87 105 V139 Q69 131 53 142 Q37 131 19 139Z" fill="#f8f4e8"/>
    <path d="M53 109 V137" stroke="#ceb070" stroke-width="3"/>
    <text x="292" y="139" ${font} font-size="58" font-weight="bold" text-anchor="middle" fill="#f8f4e8">문학관</text>
    <rect x="3" y="165" width="249" height="39" rx="4" fill="#507f7e"/>
    <text x="128" y="193" ${font} font-size="24" text-anchor="middle" fill="#f8f4e8">마을의 기억 · 상설전시</text>
    <rect x="260" y="165" width="249" height="39" rx="4" fill="#9c6657"/>
    <text x="384" y="193" ${font} font-size="24" text-anchor="middle" fill="#f8f4e8">책과 이야기 · 문학전시</text>
    <rect x="3" y="210" width="121" height="43" rx="4" fill="#5c708c"/>
    <text x="64" y="242" ${font} font-size="29" text-anchor="middle" fill="#f8f4e8">20-6</text>
    <rect x="131" y="210" width="121" height="43" rx="4" fill="#5c708c"/>
    <text x="192" y="242" ${font} font-size="29" text-anchor="middle" fill="#f8f4e8">20-7</text>
    <rect x="259" y="210" width="121" height="43" rx="4" fill="#507f7e"/>
    <text x="320" y="240" ${font} font-size="25" text-anchor="middle" fill="#f8f4e8">관람안내</text>
    <rect x="387" y="210" width="122" height="43" rx="4" fill="#9c6657"/>
    <text x="448" y="240" ${font} font-size="25" text-anchor="middle" fill="#f8f4e8">책 반납</text>
  </svg>`;
  const posters = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f8f4e8"/>
    <rect x="4" y="4" width="120" height="31" fill="#507f7e"/>
    <text x="64" y="26" ${font} font-size="20" text-anchor="middle" fill="#f8f4e8">마을의 기억</text>
    <rect x="12" y="45" width="104" height="91" fill="#b0d0e0"/>
    <circle cx="94" cy="63" r="12" fill="#f0dea0"/>
    <path d="M12 114 L38 88 L67 111 L91 87 L116 109 V136 H12Z" fill="#bacca8"/>
    <path d="M28 115 V96 L53 79 L78 96 V115Z" fill="#ce9678"/>
    <path d="M24 96 L53 74 L82 96Z" fill="#5c708c"/>
    <path d="M42 115 V98 H53 V115 M60 100 H69 V108 H60Z" fill="#f8f4e8"/>
    <text x="64" y="159" ${font} font-size="18" text-anchor="middle" fill="#507f7e">우리 동네 옛 모습</text>
    <path d="M15 175 H113 M15 183 H100 M15 191 H108" stroke="#b0aaa2" stroke-width="3"/>
    <text x="64" y="220" ${font} font-size="15" text-anchor="middle" fill="#507f7e">상설전시 · 무료관람</text>
    <text x="64" y="244" ${font} font-size="15" text-anchor="middle" fill="#5c708c">09:00 ~ 18:00</text>
    <rect x="132" y="4" width="120" height="31" fill="#9c6657"/>
    <text x="192" y="26" ${font} font-size="20" text-anchor="middle" fill="#f8f4e8">동네 문학 산책</text>
    <rect x="141" y="45" width="103" height="110" fill="#ecc0c4"/>
    <path d="M151 89 Q173 77 191 90 Q213 77 234 89 V133 Q213 122 191 135 Q172 122 151 133Z" fill="#f8f4e8"/>
    <path d="M191 91 V130 M158 98 L181 98 M158 106 H181 M158 114 H177 M201 97 H226 M201 106 H227 M201 114 H222" stroke="#b0aaa2" stroke-width="2"/>
    <path d="M204 81 L222 53 L227 56 L210 84 L202 89Z" fill="#ceb070"/>
    <text x="192" y="179" ${font} font-size="18" text-anchor="middle" fill="#9c6657">작가와의 만남</text>
    <text x="192" y="204" ${font} font-size="16" text-anchor="middle" fill="#5c708c">토요일 14:00</text>
    <text x="192" y="227" ${font} font-size="15" text-anchor="middle" fill="#9c6657">책과 함께 쉬어가요</text>
    <text x="192" y="246" ${font} font-size="13" text-anchor="middle" fill="#5c708c">09:00 ~ 18:00</text>
  </svg>`;
  return [
    await drawing(signs, 512, 256),
    await drawing(posters, 256, 256),
    await woodTexture('oak', { size: 128, seed: 140, marks: false }),
    await roofTexture(PALETTE.white, { size: 128, rows: 5, seed: 140 }),
  ];
}

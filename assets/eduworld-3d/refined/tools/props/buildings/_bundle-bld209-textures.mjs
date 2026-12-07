import { drawing, woodTexture, tileTexture, roofTexture, PALETTE } from '../../style.mjs';

// Every variant embeds these same five images. The only 512 px image is the nameboard.
export const LABELS = {
  map: [0, 0, 160, 160], fossil: [160, 0, 96, 112],
  hours: [160, 112, 96, 48], addressA: [0, 160, 80, 32],
  addressB: [80, 160, 80, 32], open: [160, 160, 96, 32],
  trail: [0, 192, 160, 32], recycle: [160, 192, 96, 32],
  care: [0, 224, 160, 32], staff: [160, 224, 96, 32],
};

export async function bundleTextures() {
  const signs = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="128" fill="#385e52"/><rect y="128" width="512" height="128" fill="#7d4534"/>
    <g fill="none" stroke="#ceb070" stroke-width="3"><rect x="5" y="5" width="502" height="118" rx="5"/><rect x="5" y="133" width="502" height="118" rx="5"/></g>
    <g fill="#f0dea0"><path d="M22 83L31 41L52 24L74 43L85 83H65L60 55L49 47L39 63L40 83Z"/><path d="M22 211L31 169L52 152L74 171L85 211H65L60 183L49 175L39 191L40 211Z"/></g>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#f8f4e8">
      <text x="292" y="65" font-size="45" font-weight="bold">동굴방문자센터</text>
      <text x="292" y="102" font-size="20" fill="#f0dea0">동굴 탐방 · 지질 이야기</text>
      <text x="292" y="193" font-size="45" font-weight="bold">동굴방문자센터</text>
      <text x="292" y="230" font-size="20" fill="#f0dea0">탐험 안내 · 자연 배움터</text>
    </g></svg>`, 512, 256);
  const labels = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f2ead6"/>
    <rect x="4" y="4" width="152" height="152" rx="5" fill="#e8dcaf" stroke="#8e744e" stroke-width="3"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#385e52"><text x="80" y="25" font-size="18" font-weight="bold">동굴 탐방 안내</text><text x="80" y="145" font-size="10">안내소 → 입구 → 종유석길</text></g>
    <path d="M20 117Q48 100 42 83T76 59T119 63L140 43" fill="none" stroke="#385e52" stroke-width="8" stroke-linecap="round"/>
    <path d="M26 116Q47 103 42 83T76 59T119 63L140 43" fill="none" stroke="#f2c4aa" stroke-width="3" stroke-dasharray="4 5"/>
    <g fill="#ce9678" stroke="#f2ead6" stroke-width="2"><circle cx="23" cy="115" r="7"/><circle cx="64" cy="60" r="7"/><circle cx="117" cy="64" r="7"/></g>
    <path d="M121 108L132 85L143 108Z" fill="#60775b"/><path d="M12 48L23 33L33 48M117 32L128 17L138 32" fill="none" stroke="#9cab7c" stroke-width="3"/>
    <rect x="162" y="3" width="92" height="106" rx="4" fill="#385e52"/>
    <path d="M226 50C227 21 181 25 181 55C181 83 222 84 223 56C223 35 192 36 193 55C193 68 212 68 211 54C211 47 203 48 202 55" fill="none" stroke="#f0dea0" stroke-width="5" stroke-linecap="round"/>
    <text x="208" y="99" font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#f2ead6" font-size="13">암모나이트</text>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#385e52"><text x="208" y="130" font-size="13">관람 안내</text><text x="208" y="149" font-size="14">09:00–18:00</text></g>
    <rect y="160" width="80" height="32" fill="#385e52"/><rect x="80" y="160" width="80" height="32" fill="#7d4534"/><rect x="160" y="160" width="96" height="32" fill="#385e52"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#f8f4e8"><text x="40" y="184" font-size="23">17-12</text><text x="120" y="184" font-size="23">17-14</text><text x="208" y="183" font-size="19">관람중</text></g>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#385e52"><text x="80" y="214" font-size="18">탐방로 → 250m</text><text x="208" y="214" font-size="17">분리수거</text><text x="80" y="247" font-size="18">동굴을 지켜요</text><text x="208" y="247" font-size="17">직원 전용</text></g>
  </svg>`, 256, 256);
  const slate = await roofTexture([110, 128, 136], { size: 128, rows: 6, seed: 209 });
  // Retain the original slate colour, with quiet joints instead of strong relief.
  const roof = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#62757c"/><image width="128" height="128" opacity=".28" href="data:${slate.mime};base64,${slate.data.toString('base64')}"/></svg>`, 128, 128);
  return [signs, labels, await woodTexture('oak', { size: 128, marks: false }),
    await tileTexture(PALETTE.sand, { size: 128, count: 4, grout: PALETTE.butter }),
    roof];
}

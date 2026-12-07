// The same three small textures are used by all six characters.
import { PALETTE, fabricTexture, paintTexture, drawing } from '../../style.mjs';

export const TILES = {
  traveller: [0, 0, 256, 96], driver: [256, 0, 256, 96],
  pilot: [0, 96, 256, 96], capTrain: [256, 96, 128, 96], capPilot: [384, 96, 128, 96],
  backpack: [0, 192, 256, 160], luggage: [256, 192, 256, 160],
  checklist: [0, 352, 256, 160], checklistActive: [256, 352, 256, 160],
};

const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<defs><style>text{font-family:'WenQuanYi Zen Hei';fill:#71858d} .badge{font-size:40px;font-weight:bold} .small{font-size:20px}</style></defs>
<rect width="512" height="512" fill="#eee7d8"/>
<g fill="none" stroke="#b1bfc0" stroke-width="3">
 <rect x="6" y="6" width="244" height="84" rx="9"/>
 <rect x="262" y="6" width="244" height="84" rx="9"/>
 <rect x="6" y="102" width="244" height="84" rx="9"/>
</g>
<g class="badge" text-anchor="middle"><text x="128" y="59">여행객</text><text x="384" y="59">기관사</text><text x="128" y="155">조종사</text></g>
<g transform="translate(256,96)" fill="#a7b5ba"><rect x="37" y="14" width="54" height="57" rx="12"/><rect x="45" y="24" width="38" height="21" rx="3" fill="#eee7d8"/><circle cx="49" cy="58" r="5" fill="#eee7d8"/><circle cx="79" cy="58" r="5" fill="#eee7d8"/><path d="M43 68l-12 13h10l10-10h26l10 10h10L85 68z"/></g>
<g transform="translate(384,96)" fill="#a7b5ba"><path d="M7 39h40l17-19 17 19h40l-8 12H80L64 73 48 51H15z"/><circle cx="64" cy="43" r="9" fill="#eee7d8"/></g>
<g transform="translate(0,192)">
 <rect x="6" y="6" width="244" height="148" rx="9" fill="#eee7d8" stroke="#c7bdab" stroke-width="2"/>
 <circle cx="54" cy="69" r="33" fill="none" stroke="#9dadb5" stroke-width="3"/>
 <path d="M21 69h66M54 36v66M54 36q-31 33 0 66M54 36q31 33 0 66M27 52h54M27 86h54" fill="none" stroke="#9dadb5" stroke-width="2"/>
 <text x="169" y="60" text-anchor="middle" font-size="27">즐거운 여행</text>
 <text x="169" y="91" text-anchor="middle" font-size="21">SEOUL · 01</text>
 <text x="128" y="133" text-anchor="middle" font-size="20">함께 떠나요</text>
</g>
<g transform="translate(256,192)">
 <rect x="7" y="7" width="242" height="146" rx="13" fill="#eee7d8" stroke="#a7b5ba" stroke-width="3"/>
 <path d="M40 48q0-23 23-23t23 23q0 20-23 48Q40 68 40 48z" fill="#a7b5ba"/>
 <circle cx="63" cy="48" r="8" fill="#eee7d8"/>
 <text x="169" y="63" text-anchor="middle" font-size="31">여행 중</text>
 <text x="128" y="124" text-anchor="middle" font-size="25">서울 → 부산</text>
</g>
<g transform="translate(0,352)">
 <text x="128" y="30" text-anchor="middle" font-size="27" font-weight="bold">비행 전 점검</text>
 <path d="M18 65h220M18 111h220" fill="none" stroke="#9dadb5" stroke-width="3"/>
 <path d="M20 47l7 6 12-15M20 93l7 6 12-15" fill="none" stroke="#9ba77d" stroke-width="4"/>
 <text x="50" y="56" font-size="20">날씨 · 경로</text><text x="50" y="102" font-size="20">연료 · 장비</text>
 <text x="128" y="147" text-anchor="middle" font-size="18">안전하게 출발해요</text>
</g>
<g transform="translate(256,352)">
 <text x="128" y="29" text-anchor="middle" font-size="27" font-weight="bold">출발 확인</text>
 <path d="M18 62h220M18 102h220M18 142h220" fill="none" stroke="#9dadb5" stroke-width="3"/>
 <path d="M20 45l7 6 12-15M20 85l7 6 12-15M20 125l7 6 12-15" fill="none" stroke="#9ba77d" stroke-width="4"/>
 <text x="50" y="53" font-size="20">날씨 · 경로</text><text x="50" y="93" font-size="20">연료 · 장비</text><text x="50" y="133" font-size="20">안전 · 통신</text>
</g>
</svg>`;

export async function bundleTextures() {
  return [
    await fabricTexture(PALETTE.white, { seed: 194, size: 128 }),
    await paintTexture(PALETTE.white, { seed: 194, size: 128, chips: 1 }),
    await drawing(atlas, 512, 512),
  ];
}

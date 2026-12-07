import { drawing, woodTexture, WOODS } from '../../style.mjs';

let cached;
export function bundleTextures() {
  return cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
      <rect width="256" height="64" fill="#234e48"/>
      <rect y="64" width="256" height="64" fill="#294358"/>
      <g fill="none" stroke="#d8b46c" stroke-width="2">
        <rect x="4" y="17" width="248" height="30" rx="2"/>
        <rect x="4" y="81" width="248" height="30" rx="2"/>
      </g>
      <g fill="#fff1cd" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="22">
        <text x="128" y="40">해안 소형 방풍 주택</text>
        <text x="128" y="104">계절 침수 대응 주택</text>
      </g>
    </svg>`, 256, 128),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      <g fill="#234e48"><rect width="128" height="40"/><rect y="40" width="128" height="40"/></g>
      <g fill="#294358"><rect x="128" width="128" height="40"/><rect x="128" y="40" width="128" height="40"/></g>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <g fill="#fff0c8" font-size="30"><text x="64" y="31">12-9</text><text x="192" y="31">12-10</text></g>
        <g fill="#fff0c8" font-size="20"><text x="64" y="68">우편함</text><text x="192" y="68">비상함</text></g>
        <g fill="#3d5653" font-size="19"><text x="64" y="108">재활용</text><text x="192" y="108">일반</text></g>
        <g fill="#38566a" font-size="18"><text x="64" y="150">해풍 주의</text><text x="192" y="150">수위 확인</text></g>
        <g fill="#f3e5b7" font-size="17"><rect y="164" width="256" height="36" fill="#294358"/><text x="128" y="189">침수 대비 · 높은 곳으로</text></g>
      </g>
      <rect y="208" width="40" height="48" fill="#f3dfaa"/>
      <path d="M3 212h30m-30 8h15m-15 8h30m-30 8h15m-15 8h30m-30 8h15" fill="none" stroke="#6e5140" stroke-width="3"/>
      <rect x="48" y="208" width="208" height="48" fill="#cfc6ac"/>
      <path d="M58 226h188m-188 12h188" stroke="#5d6e67" stroke-width="3"/>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 256, seed: 402, marks: false }),
  ]);
}

// Match the original warm honey-coloured deck while retaining the shared oak recipe.
export const deckTint = [.61721, .40198, .16513].map((v, i) => v / (WOODS.oak.base[i] / 255));

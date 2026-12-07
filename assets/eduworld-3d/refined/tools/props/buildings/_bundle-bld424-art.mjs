import { PALETTE as P, WOODS, drawing, woodTexture } from '../../style.mjs';

const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

export async function textures() {
  const oak = hex(WOODS.oak.base), walnut = hex(WOODS.walnut.base), cream = hex(P.cream), ivory = hex(P.ivory);
  const navy = hex(P.navy), teal = hex(P.teal), clay = hex(P.clay);
  const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${cream}"/>
    <rect x="0" y="0" width="256" height="64" fill="${walnut}"/>
    <rect x="5" y="5" width="246" height="54" rx="3" fill="${navy}" stroke="${oak}" stroke-width="2"/>
    <text x="128" y="44" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="35" fill="${ivory}">한옥 · 고택</text>
    <rect x="0" y="68" width="156" height="80" fill="${walnut}"/>
    <rect x="4" y="72" width="148" height="72" fill="${cream}" stroke="${oak}" stroke-width="2"/>
    <text x="78" y="101" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="${walnut}">여러 채가 연결된</text>
    <text x="78" y="131" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" fill="${walnut}">고택</text>
    <rect x="160" y="68" width="96" height="44" rx="4" fill="${navy}"/>
    <text x="208" y="99" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="${ivory}">24-6</text>
    <rect x="160" y="116" width="96" height="68" fill="${teal}"/>
    <text x="208" y="143" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="${ivory}">고택 마당</text>
    <text x="208" y="169" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="${ivory}">신발을 벗고 오세요</text>
    <rect x="0" y="152" width="152" height="104" fill="${cream}" stroke="${oak}" stroke-width="4"/>
    <text x="76" y="178" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="${walnut}">오래된 집의 하루</text>
    <path d="M14 207Q44 187 76 202Q108 187 138 207L126 211H26Z" fill="${navy}"/>
    <path d="M30 212V237H122V212M52 213V237M101 213V237" stroke="${walnut}" stroke-width="4" fill="none"/>
    <rect x="66" y="218" width="21" height="20" fill="${oak}"/>
    <text x="76" y="250" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="10" fill="${walnut}">한옥 · 생활문화</text>
    <rect x="160" y="190" width="96" height="66" fill="${teal}"/>
    <path d="M193 219L208 199L223 219M198 204L208 199L211 210M223 218V239H211M221 233L211 239L217 246M204 239H189V221M189 230V221L198 224" fill="none" stroke="${ivory}" stroke-width="3"/>
    <text x="208" y="252" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="10" fill="${ivory}">분리수거</text>
  </svg>`;
  // The cut-out lattice is separate from the complete, flat-colour opaque pane.
  // A single atlas serves both the wide and narrow original window sizes.
  const lattice = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
    <g fill="none" stroke="${oak}" stroke-width="4">
      <path d="M25 0V128M51 0V128M77 0V128M103 0V128M0 32H128M0 64H128M0 96H128"/>
      <path d="M170 0V128M214 0V128M128 32H256M128 64H256M128 96H256"/>
    </g>
  </svg>`;
  return [await woodTexture('walnut', { size: 128, seed: 424, marks: false }),
    await woodTexture('oak', { size: 128, seed: 425, marks: false }),
    await drawing(signs, 256, 256), await drawing(lattice, 256, 128)];
}

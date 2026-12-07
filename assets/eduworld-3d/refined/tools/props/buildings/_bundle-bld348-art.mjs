import { PALETTE as P, drawing, brickTexture, woodTexture } from '../../style.mjs';

let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${['택시 배차사무소', '택시 배차사무소', '버스 충전 관리동', '버스 충전 관리동'].map((title, i) => {
        const y = i * 64, bg = ['#285b52', '#304c70', '#265b5a', '#704940'][i];
        const icon = i < 2
          ? `<path d="M17 ${y + 39}h54l-7-16H27z" fill="#eac35b"/><path d="M35 ${y + 24}l4-8h17l4 8" fill="none" stroke="#eac35b" stroke-width="3"/><circle cx="30" cy="40" r="5" transform="translate(0 ${y})" fill="#fff0cf"/><circle cx="59" cy="40" r="5" transform="translate(0 ${y})" fill="#fff0cf"/>`
          : `<rect x="22" y="${y + 12}" width="43" height="35" rx="5" fill="#b2decd"/><rect x="28" y="${y + 17}" width="31" height="12" rx="2" fill="#265b5a"/><circle cx="30" cy="49" r="4" transform="translate(0 ${y})" fill="#fff0cf"/><circle cx="57" cy="49" r="4" transform="translate(0 ${y})" fill="#fff0cf"/><path d="M46 ${y + 30}l-7 9h8l-5 8 13-12h-9l5-5" fill="#eac35b"/>`;
        return `<rect y="${y}" width="512" height="64" fill="${bg}"/><rect x="4" y="${y + 4}" width="504" height="56" rx="4" fill="none" stroke="#dfc78b" stroke-width="2"/>${icon}<text x="288" y="${y + 44}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="42" fill="#fff2d3">${title}</text>`;
      }).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2e7cb"/>
      ${['28-1', '28-2', '29-1', '29-2'].map((t, i) => `<rect x="${i * 64 + 2}" y="2" width="60" height="28" rx="4" fill="${['#285b52', '#304c70', '#265b5a', '#704940'][i]}"/><text x="${i * 64 + 32}" y="24" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="bold" fill="#fff2d3">${t}</text>`).join('')}
      <rect x="2" y="34" width="124" height="28" rx="4" fill="#285b52"/><rect x="130" y="34" width="124" height="28" rx="4" fill="#265b5a"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="20" fill="#fff2d3"><text x="64" y="55">배차 접수</text><text x="192" y="55">충전 관리</text></g>
      <rect x="2" y="66" width="124" height="78" rx="5" fill="#e9ddbd"/><rect x="130" y="66" width="124" height="78" rx="5" fill="#d5e3d6"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#294e53"><text x="64" y="89" font-size="19" font-weight="bold">택시 운행 안내</text><text x="64" y="114" font-size="17">배차 · 분실물</text><text x="64" y="136" font-size="16">안전하게 모셔요</text><text x="192" y="89" font-size="19" font-weight="bold">전기버스 충전</text><text x="192" y="114" font-size="17">충전 현황 · 점검</text><text x="192" y="136" font-size="16">깨끗한 마을버스</text></g>
      <rect x="2" y="148" width="124" height="42" rx="4" fill="#285b52"/><rect x="130" y="148" width="124" height="42" rx="4" fill="#265b5a"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff2d3" font-size="21"><text x="64" y="177">기사 대기실</text><text x="192" y="177">충전 제어반</text></g>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#294e53" font-size="19"><text x="64" y="211">종이</text><text x="192" y="211">재활용</text><text x="64" y="240">직원 출입구</text><text x="192" y="240">고전압 주의</text></g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 348 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 348 }),
  ]);
}

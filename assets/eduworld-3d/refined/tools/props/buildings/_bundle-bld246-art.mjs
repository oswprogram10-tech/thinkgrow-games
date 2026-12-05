import { drawing, tileTexture, woodTexture, PALETTE as P } from '../../style.mjs';

let cache;
export function bundleTextures() {
  return cache ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${['수산 종자 부화장', '순환여과 육상양식장', '해조류 종묘 배양동', '어류 백신·검역 사육동'].map((name, i) => `<g transform="translate(0 ${i * 64})">
        <rect width="512" height="64" rx="5" fill="${['#155b65', '#244d67', '#3e643c', '#255c64'][i]}"/>
        <rect x="5" y="5" width="502" height="54" rx="3" fill="none" stroke="#e8ce8b" stroke-width="2"/>
        <path d="M18 36q13-16 27 0-14 15-27 0m27 0 8-9v18z" fill="#a5d9ca"/>
        <circle cx="24" cy="33" r="2" fill="#244d67"/>
        <text x="280" y="41" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i === 3 ? 29 : 32}" fill="#fff0c8">${name}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f4e8c9"/>
      ${['24-1', '24-2', '24-3', '24-4'].map((n, i) => `<g transform="translate(${i * 64} 0)"><rect x="2" y="2" width="60" height="28" rx="3" fill="#255c64"/><text x="32" y="23" text-anchor="middle" font-size="18" font-family="sans-serif" fill="#fff0cf">${n}</text></g>`).join('')}
      <rect x="0" y="32" width="128" height="64" fill="#1e424b"/>
      <text x="8" y="50" font-family="sans-serif" font-size="12" fill="#c8e4d2">DO 7.8</text><text x="8" y="69" font-family="sans-serif" font-size="12" fill="#c8e4d2">pH 7.2</text><text x="8" y="87" font-family="sans-serif" font-size="12" fill="#f5d697">20.5 °C</text>
      <path d="M72 78 82 68 87 72 95 53 104 58 111 45 121 50" fill="none" stroke="#81c5b0" stroke-width="2"/>
      <rect x="128" y="32" width="128" height="64" fill="#e6c86c"/><path d="m145 72 15-28 15 28z" fill="#244d67"/><text x="160" y="67" text-anchor="middle" font-family="sans-serif" font-size="19" fill="#f4e8c9">!</text><text x="210" y="58" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#244d67">위생 구역</text><text x="211" y="77" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="11" fill="#244d67">출입 전 소독</text>
      <rect x="0" y="96" width="128" height="48" fill="#e6efdf"/><text x="64" y="116" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#24595b">해양생명 연구소</text><text x="64" y="134" text-anchor="middle" font-family="sans-serif" font-size="10" fill="#24595b">MARINE CULTURE LAB</text>
      <rect x="128" y="96" width="128" height="48" fill="#f5e4bd"/><text x="192" y="118" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#24595b">관찰 중</text><text x="192" y="135" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="10" fill="#24595b">생명을 소중히</text>
      <rect x="0" y="144" width="128" height="48" fill="#1e424b"/><path d="M8 178 18 170 27 175 35 154 42 164 53 161 62 178 72 171 84 176 93 150 105 170 120 165" fill="none" stroke="#92d0b4" stroke-width="2"/><text x="10" y="157" font-family="sans-serif" font-size="9" fill="#f4e8c9">QUARANTINE · 03</text>
      <rect x="128" y="144" width="128" height="48" fill="#e8edd8"/><text x="192" y="163" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#24595b">종묘 배양</text><path d="M152 184q-10-20 0-14 10-8 0-14m22 28q-9-18 0-14 10-9 0-15m23 29q-8-19 0-15 8-8 0-15m23 30q-9-20 0-15 9-9 0-15" fill="none" stroke="#52794b" stroke-width="3"/>
      <rect x="0" y="192" width="128" height="32" fill="#e6c86c"/><text x="64" y="214" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#244d67">여과 · 순환</text>
      <rect x="128" y="192" width="128" height="32" fill="#f0e5ce"/><text x="192" y="214" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#244d67">수산 종자 01</text>
      <rect x="0" y="224" width="128" height="32" fill="#245c64"/><text x="64" y="246" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#fff0cf">자원 순환</text>
      <rect x="128" y="224" width="128" height="32" fill="#52794b"/><text x="192" y="246" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#fff0cf">일반 쓰레기</text>
    </svg>`, 256, 256),
    tileTexture(P.cream, { count: 4, grout: P.sand, size: 128 }),
    woodTexture('oak', { size: 128, marks: false }),
  ]);
}

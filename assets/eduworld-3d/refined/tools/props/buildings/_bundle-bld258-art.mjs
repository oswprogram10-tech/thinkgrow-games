import { drawing, brickTexture, woodTexture, PALETTE as P } from '../../style.mjs';

const text = (s, x, y, size, color = '#fff2d5') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${color}">${s}</text>`;
let shared;

// All four shops use the same four images, including the complete Korean sign atlas.
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['전자제품 종합상가', '가전 · 컴퓨터 · 음향', '#294e43', true],
        ['전자제품 종합상가', '디지털 가전 · 체험 전시장', '#273e61', true],
        ['가구전문 쇼핑센터', '소파 · 원목가구 · 조명', '#6b4033', false],
        ['가구전문 쇼핑센터', '리빙 · 홈스타일링', '#395d4c', false],
      ].map(([name, line, bg, electronics], i) => `<g transform="translate(0,${i * 64})">
        <rect width="512" height="64" fill="${bg}"/>
        <rect x="3" y="3" width="506" height="58" rx="4" fill="none" stroke="#dcb677" stroke-width="2"/>
        ${electronics ? '<rect x="15" y="15" width="38" height="26" rx="3" fill="none" stroke="#fff2d5" stroke-width="3"/><path d="M27 49 H44 M35 41 V49 M36 18 L29 30 H39 L33 38" fill="none" stroke="#f3cf7c" stroke-width="3"/>' : '<path d="M18 29 V42 H55 V29 M23 30 V18 H50 V30 M18 35 H55 M24 42 V48 M49 42 V48" fill="none" stroke="#fff2d5" stroke-width="4" stroke-linejoin="round"/>'}
        ${text(name, 284, 34, 32)}${text(line, 284, 53, 14, '#edce91')}
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff2d5"/>
      ${['18-71', '18-72', '18-81', '18-82'].map((s, i) => `<rect x="${i * 64 + 1}" y="1" width="62" height="35" rx="3" fill="#294e43"/>${text(s, i * 64 + 32, 26, 19)}`).join('')}
      <rect y="40" width="128" height="36" fill="#315946"/>${text('영업중', 64, 66, 24)}
      <rect x="128" y="40" width="128" height="36" fill="#294e43"/>${text('직원 출입구', 192, 65, 18)}
      <rect y="80" width="128" height="72" fill="#273e61"/>${text('신제품 체험', 64, 107, 21)}${text('가전 상담', 64, 137, 23)}
      <rect x="128" y="80" width="128" height="72" fill="#8c4938"/>${text('우리집 가구', 192, 107, 21)}${text('리빙 전시', 192, 137, 23)}
      <rect y="155" width="84" height="26" fill="#e8ca82"/>${text('체험 상품', 42, 174, 16, '#294e43')}
      <rect x="86" y="155" width="84" height="26" fill="#fff2d5"/>${text('전시 가구', 128, 174, 16, '#6b4033')}
      <rect x="172" y="155" width="84" height="26" fill="#fff2d5"/>${text('배송 · 설치', 214, 174, 14, '#294e43')}
      <rect y="184" width="128" height="32" fill="#294e43"/>${text('수리 · 접수', 64, 207, 21)}
      <rect x="128" y="184" width="128" height="32" fill="#6b4033"/>${text('가구 배송', 192, 207, 21)}
      ${text('종이', 42, 243, 21, '#294e43')}${text('플라스틱', 128, 243, 17, '#294e43')}${text('비상구', 213, 243, 19, '#294e43')}
    </svg>`, 256, 256),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 258 }),
    woodTexture('oak', { size: 128, marks: false, seed: 258 }),
  ]);
}

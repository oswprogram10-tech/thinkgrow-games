import { decal } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture, concreteTexture } from '../../style.mjs';

let texturePromise;
export function bundleTextures() {
  texturePromise ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
      <rect width="512" height="512" fill="#f2ead6"/>
      ${[
        ['공항소방대 건물', 'AIRPORT FIRE · 출동 대기', '#b86c5a', '#f0dea0', true],
        ['공항소방대 건물', 'AIRPORT FIRE · 확장 구조대', '#497e78', '#f2c4aa', true],
        ['공항 지상장비 정비동', 'GROUND SUPPORT · 안전제일', '#427e80', '#f0dea0', false],
        ['공항 지상장비 정비동', 'GROUND SUPPORT · 확장 정비실', '#556b8c', '#f2c4aa', false],
      ].map(([title, sub, bg, edge, fire], i) => `<g transform="translate(0 ${i * 96})">
        <rect x="3" y="3" width="506" height="84" rx="6" fill="${bg}" stroke="${edge}" stroke-width="4"/>
        <circle cx="45" cy="44" r="29" fill="#f8f4e8"/>
        ${fire ? '<path d="M42 16c6 12 19 18 15 30-1 9-8 15-16 15-14 0-21-15-14-26 1 10 7 9 9 4 4-7-1-13 6-23Z" fill="#ce9678"/><text x="45" y="56" text-anchor="middle" font-family="sans-serif" font-size="18" font-weight="bold" fill="#5c708c">119</text>' : '<path d="m24 42 17-4 10-15 6 2-5 17 17 7-2 5-18-4-11 12-5-2 5-15-14 2Z" fill="#5c708c"/>'}
        <text x="292" y="40" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${fire ? 38 : 33}" font-weight="bold" fill="#fff5de">${title}</text>
        <text x="292" y="67" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="17" fill="#fff0bf">${sub}</text>
      </g>`).join('')}
      ${['01', '02', '03', '119', '11-06', '11-07', '출입', '안전'].map((text, i) => `<g transform="translate(${i * 64} 392)"><rect x="2" y="2" width="60" height="52" rx="4" fill="${i === 3 ? '#b86c5a' : '#556b8c'}" stroke="#f0dea0" stroke-width="3"/><text x="32" y="36" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-weight="bold" font-size="${i === 4 || i === 5 ? 17 : 27}" fill="#fff5de">${text}</text></g>`).join('')}
      ${['공구 보관', '보호구 착용', '출동 대기', '정비 중'].map((text, i) => `<g transform="translate(${i * 128} 456)"><rect x="2" y="2" width="124" height="46" rx="3" fill="#f0dea0" stroke="#5c708c" stroke-width="3"/><text x="64" y="31" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="20" fill="#4b6668">${text}</text></g>`).join('')}
    </svg>`, 512, 512),
    woodTexture('oak', { size: 128, seed: 152, marks: false }),
    concreteTexture(P.sand, { size: 128, seed: 152, joint: 0 }),
  ]);
  return texturePromise;
}

export function label(M, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(M.sign, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 512, (v + rh) / 512, (u + rw) / 512, (v + rh) / 512,
    (u + rw) / 512, v / 512, u / 512, v / 512];
  return p;
}

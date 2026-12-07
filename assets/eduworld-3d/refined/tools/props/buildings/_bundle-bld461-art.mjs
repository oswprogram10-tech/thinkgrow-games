import { drawing, woodTexture } from '../../style.mjs';

let cached;
export function bundleTextures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#193f48"/>
      ${['독립 주방 세대', '공용 생활시설', '도심형 현관'].map((text, i) => `<g transform="translate(0 ${i * 64})">
        <rect x="3" y="3" width="506" height="58" rx="5" fill="${['#28594f', '#343e67', '#23566b'][i]}" stroke="#dbbd80" stroke-width="2"/>
        <text x="256" y="29" text-anchor="middle" fill="#fff5d9" font-family="WenQuanYi Zen Hei" font-size="29">장기체류형 레지던스</text>
        <text x="256" y="53" text-anchor="middle" fill="#f2d5a5" font-family="WenQuanYi Zen Hei" font-size="20">${text}</text>
      </g>`).join('')}
      <text x="256" y="235" text-anchor="middle" fill="#fff5d9" font-family="WenQuanYi Zen Hei" font-size="30">RESIDENCE · 37</text>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff3d9"/>
      ${[0, 1, 2].map(i => `<g transform="translate(${i * 85} 0)"><rect x="2" y="2" width="81" height="36" rx="4" fill="${['#28594f', '#343e67', '#23566b'][i]}"/><text x="42.5" y="29" fill="#fff3d9" text-anchor="middle" font-family="sans-serif" font-size="28">37-${i + 1}</text></g>`).join('')}
      <g fill="#294d4d" text-anchor="middle" font-family="WenQuanYi Zen Hei"><text x="128" y="59" font-size="20">우편함 · MAIL</text>
      <text x="64" y="83" font-size="18">재활용</text><text x="192" y="83" font-size="18">일반쓰레기</text>
      ${['입주 안내', '공용 주방', '도심 생활'].map((t, i) => `<g transform="translate(${i * 85} 88)"><rect x="3" y="3" width="79" height="69" rx="3" fill="#e1ecd7" stroke="#78958a"/><text x="42.5" y="27" font-size="16">${t}</text><text x="42.5" y="48" font-size="12">편안한 우리 집</text><path d="M15 58h55M15 64h41" stroke="#78958a" stroke-width="2"/></g>`).join('')}
      <text x="128" y="183" font-size="20">출입구 · ENTRANCE</text><text x="128" y="213" font-size="19">관리실 · SERVICE</text>
      <text x="128" y="244" font-size="18">함께 쓰는 생활 공간</text></g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 461 }),
  ]);
  return cached;
}

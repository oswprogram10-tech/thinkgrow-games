import { drawing, woodTexture } from '../../style.mjs';

let shared;
export async function textures() {
  if (shared) return shared;
  const names = ['에펠탑', 'N서울타워', '도쿄 스카이트리', '도쿄타워'];
  const english = ['TOUR EIFFEL · 1889', 'N SEOUL TOWER · 남산', 'TOKYO SKYTREE · 2012', 'TOKYO TOWER · 1958'];
  const colors = ['#76583b', '#285b5c', '#436474', '#9a4430'];
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="#f2ead6"/>';
  for (let i = 0; i < 4; i++) {
    const y = i * 48;
    svg += `<rect x="3" y="${y + 2}" width="506" height="44" rx="4" fill="${colors[i]}" stroke="#dfc897" stroke-width="2"/>`;
    svg += `<text x="256" y="${y + 26}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" font-weight="bold" fill="#fff2d2">${names[i]}</text>`;
    svg += `<text x="256" y="${y + 40}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="10" fill="#f4d7a2">${english[i]}</text>`;
  }
  for (let i = 0; i < 4; i++) {
    const x = i * 128;
    svg += `<rect x="${x + 3}" y="194" width="122" height="28" rx="3" fill="${colors[i]}" stroke="#d9bc7c" stroke-width="2"/><text x="${x + 64}" y="214" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff2d2">전망 ${i + 1}호</text>`;
  }
  svg += '<rect x="3" y="226" width="168" height="28" rx="3" fill="#285b5c"/><text x="87" y="245" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#fff2d2">전망대 입구 ↑</text>';
  svg += '<rect x="175" y="226" width="168" height="28" rx="3" fill="#f2ead6" stroke="#76583b" stroke-width="2"/><text x="259" y="245" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#285b5c">관람 안내 · 09–22</text>';
  svg += '<rect x="347" y="226" width="162" height="28" rx="3" fill="#f2ead6" stroke="#76583b" stroke-width="2"/><text x="428" y="245" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#76583b">서울 · 세계 전망길</text></svg>';
  shared = [await drawing(svg, 512, 256), await woodTexture('walnut', { size: 128, marks: false })];
  return shared;
}

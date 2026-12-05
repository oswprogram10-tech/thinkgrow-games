import { drawing, woodTexture } from '../../style.mjs';

const font = 'WenQuanYi Zen Hei';
const text = (x, y, value, size, color = '#fff7df', anchor = 'middle') =>
  `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${value}</text>`;

// The same three image recipes are shared by all four models; only the large sign atlas is 512 px.
export async function bundleTextures() {
  const names = ['게임콘텐츠 제작센터', '게임콘텐츠 제작센터', '지역미디어센터', '지역미디어센터'];
  const colors = ['#225b53', '#86533a', '#305974', '#734d65'];
  const subtitles = ['게임 만들기 · 창작 교실', '함께 만드는 게임 연구실', '촬영 · 편집 · 우리 동네 소식', '시민 방송 · 열린 스튜디오'];
  const sign = names.map((name, i) => `<g transform="translate(0 ${i * 64})">
    <rect width="512" height="64" rx="3" fill="${colors[i]}"/>
    <rect x="4" y="4" width="504" height="56" rx="2" fill="none" stroke="#edd7a1" stroke-width="2"/>
    ${text(256, 33, name, 29)}${text(256, 53, subtitles[i], 13, '#ecd8ad')}</g>`).join('');
  const posters = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#fff3d9"/>
    <rect x="0" y="0" width="128" height="144" fill="#b7d4bc"/>
    <rect x="7" y="7" width="114" height="130" fill="#f6e7c3"/>
    ${text(64, 28, '게임 창작 교실', 15, '#285e54')}
    <rect x="28" y="44" width="72" height="49" rx="9" fill="#3d6970"/>
    <path d="M43 59h8v-8h8v8h8v8h-8v8h-8v-8h-8" fill="#efe7c9"/>
    <circle cx="83" cy="60" r="4" fill="#e6ad72"/><circle cx="91" cy="71" r="4" fill="#ddbf70"/>
    ${text(64, 115, '우리의 상상을', 13, '#285e54')}${text(64, 131, '게임으로!', 13, '#285e54')}
    <rect x="128" y="0" width="128" height="144" fill="#b3c8d5"/>
    <rect x="135" y="7" width="114" height="130" fill="#f5e6c5"/>
    ${text(192, 28, '시민 미디어 교실', 14, '#30526e')}
    <rect x="153" y="47" width="55" height="40" rx="5" fill="#42637b"/>
    <path d="M208 56l24-12v47l-24-12z" fill="#42637b"/>
    <circle cx="181" cy="67" r="12" fill="#a5d2c5"/>
    ${text(192, 115, '오늘의 이야기를', 13, '#30526e')}${text(192, 131, '함께 담아요', 13, '#30526e')}
    <rect x="0" y="144" width="128" height="32" fill="#29594d"/>${text(64, 167, '문 열었어요', 18)}
    <rect x="128" y="144" width="128" height="32" fill="#a17847"/>${text(192, 167, '관계자 출입', 17)}
    <rect x="0" y="176" width="64" height="32" fill="#315e59"/>${text(32, 200, '28-8', 21)}
    <rect x="64" y="176" width="64" height="32" fill="#8b5a3d"/>${text(96, 200, '28-9', 21)}
    <rect x="128" y="176" width="64" height="32" fill="#355f79"/>${text(160, 200, '29-8', 21)}
    <rect x="192" y="176" width="64" height="32" fill="#744f68"/>${text(224, 200, '29-9', 21)}
    <rect x="0" y="208" width="128" height="48" fill="#507a62"/>${text(64, 230, '분리수거', 17)}${text(64, 247, '종이 · 플라스틱', 11)}
    <rect x="128" y="208" width="128" height="48" fill="#f4dfa8"/>${text(192, 232, '마을 소식', 18, '#4d655a')}${text(192, 248, '함께 배우는 우리 동네', 10, '#4d655a')}
  </svg>`;
  return [await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${sign}</svg>`, 512, 256),
    await drawing(posters, 256, 256), await woodTexture('oak', { size: 128, marks: false })];
}

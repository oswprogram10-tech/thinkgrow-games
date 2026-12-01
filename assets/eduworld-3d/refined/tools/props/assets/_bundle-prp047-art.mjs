import { PALETTE as P, drawing } from '../../style.mjs';

const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const font = 'WenQuanYi Zen Hei';
const text = (x, y, s, value, fill = C.navy) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="${font}" font-size="${s}" fill="${fill}">${value}</text>`;

// Identical atlas and page texture for all five models; no external image assets.
export async function libraryAtlas() {
  const titles = ['숲속 친구', '달빛 산책', '바다 여행', '작은 씨앗', '우주 탐험', '마음 색깔', '공룡 친구', '우리 동네'];
  const colors = ['mint', 'navy', 'sky', 'butter', 'lilac', 'blush', 'sage', 'peach'];
  const pictures = [
    `<path d="M21 105 48 52 75 105M60 105 88 43 117 105" fill="${C.teal}"/><circle cx="54" cy="84" r="15" fill="${C.clay}"/><circle cx="48" cy="69" r="6" fill="${C.clay}"/><circle cx="62" cy="69" r="6" fill="${C.clay}"/><circle cx="50" cy="82" r="2" fill="${C.charcoal}"/><circle cx="59" cy="82" r="2" fill="${C.charcoal}"/>`,
    `<circle cx="83" cy="62" r="24" fill="${C.butter}"/><circle cx="93" cy="54" r="20" fill="${C.navy}"/><path d="M0 105Q35 78 68 105T140 105V128H0Z" fill="${C.teal}"/><path d="m25 55 3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z" fill="${C.butter}"/>`,
    `<path d="M0 83Q16 70 32 83T64 83T96 83T128 83V128H0Z" fill="${C.teal}"/><ellipse cx="60" cy="81" rx="28" ry="13" fill="${C.butter}"/><path d="m82 82 20-13v27Z" fill="${C.peach}"/><circle cx="45" cy="78" r="3" fill="${C.navy}"/><circle cx="94" cy="53" r="7" fill="${C.ivory}"/>`,
    `<path d="M0 104Q64 79 128 103V128H0Z" fill="${C.clay}"/><path d="M65 105V66" stroke="${C.teal}" stroke-width="5"/><ellipse cx="49" cy="71" rx="19" ry="10" transform="rotate(25 49 71)" fill="${C.sage}"/><ellipse cx="80" cy="61" rx="19" ry="10" transform="rotate(-25 80 61)" fill="${C.teal}"/>`,
    `<circle cx="29" cy="68" r="17" fill="${C.peach}"/><ellipse cx="29" cy="68" rx="26" ry="6" fill="none" stroke="${C.ivory}" stroke-width="4"/><path d="m76 104-5-34 19-25 18 25-5 34-13-10Z" fill="${C.ivory}"/><circle cx="90" cy="72" r="8" fill="${C.sky}"/><path d="m81 104 9 16 9-16" fill="${C.clay}"/>`,
    `<path d="M64 110 26 79Q10 55 34 51 51 47 64 65 78 46 96 52 118 60 99 81Z" fill="${C.clay}"/><circle cx="32" cy="100" r="8" fill="${C.butter}"/><circle cx="105" cy="47" r="8" fill="${C.teal}"/>`,
    `<path d="M23 104V83Q23 62 48 65H66V49Q66 34 84 42L98 54 89 64H80V103Z" fill="${C.teal}"/><path d="m27 73 8-16 10 10 9-17 11 15" fill="${C.butter}"/><circle cx="84" cy="49" r="2" fill="${C.charcoal}"/>`,
    `<path d="m16 79 25-21 25 21v34H16Zm53-9 22-20 23 20v43H69Z" fill="${C.clay}"/><path d="M10 80 41 52 72 80M64 72 91 45 119 72" fill="none" stroke="${C.ivory}" stroke-width="7"/><path d="M34 112V88h14v24M83 82h15v15H83Z" fill="${C.butter}"/>`,
  ];
  let body = `<rect width="512" height="512" fill="${C.ivory}"/>`;
  for (let i = 0; i < 8; i++) {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 128;
    body += `<g transform="translate(${x} ${y})"><rect width="128" height="128" fill="${C[colors[i]]}"/><rect x="5" y="5" width="118" height="118" rx="5" fill="none" stroke="${C.ivory}" stroke-width="2"/>${text(64, 28, 18, titles[i], i === 1 ? C.ivory : C.navy)}${pictures[i]}<rect x="10" y="113" width="25" height="6" rx="2" fill="${C.ivory}"/></g>`;
  }
  for (const [i, title] of ['오늘의 그림책', '차곡차곡 문서함'].entries()) {
    body += `<g transform="translate(${i * 256} 256)"><rect width="256" height="64" rx="7" fill="${C.ivory}"/><rect x="3" y="3" width="250" height="58" rx="6" fill="none" stroke="${C.teal}" stroke-width="3"/>${text(128, 42, 28, title)}</g>`;
  }
  const kinds = ['알림장', '학습지', '독서', '모둠', '보관'];
  for (let i = 0; i < 30; i++) {
    const x = i % 5 * 102.4, y = 320 + Math.floor(i / 5) * 16;
    body += `<g transform="translate(${x} ${y})"><rect width="102.4" height="16" fill="${C.ivory}"/><rect x="1" y="1" width="19" height="14" rx="2" fill="${C[['teal', 'clay', 'navy', 'teal', 'clay'][i % 5]]}"/>${text(10, 12, 10, String(i + 1).padStart(2, '0'), C.white)}${text(58, 12, 11, kinds[i % 5])}<path d="M96 5v6" stroke="${C.sand}"/></g>`;
  }
  for (const [i, value] of ['이야기', '자연 · 과학', '함께 읽기', '새로 온 책'].entries()) {
    body += `<g transform="translate(${i * 128} 416)"><rect width="128" height="32" rx="4" fill="${C.ivory}"/>${text(64, 23, 19, value)}</g>`;
  }
  for (const [i, value] of ['도서관 · 안전하게 사용해요', '정리한 뒤 제자리에'].entries()) {
    body += `<g transform="translate(${i * 256} 448)"><rect width="256" height="32" fill="${C.cream}"/>${text(128, 22, 16, value)}</g>`;
  }
  for (const [i, value] of ['독서 기록', '미술 활동', '우리 모둠', '안내 자료'].entries()) {
    body += `<g transform="translate(${i * 128} 480)"><rect width="128" height="32" fill="${C[['mint', 'peach', 'butter', 'sky'][i]]}"/>${text(64, 22, 17, value)}</g>`;
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${body}</svg>`, 512, 512);
}

export function paperTexture() {
  let lines = '';
  for (let y = 3; y < 128; y += 5) lines += `<path d="M0 ${y}H128" stroke="${y % 3 ? C.sand : C.cream}" stroke-width=".6"/>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${C.ivory}"/>${lines}</svg>`, 128, 128);
}

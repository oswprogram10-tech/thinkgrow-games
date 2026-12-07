import { PALETTE, WOODS, drawing, woodTexture, roofTexture } from '../../style.mjs';

// All four buildings use the same four images, including the Korean label atlas.
export const LABELS = {
  treeA: [0, 0, 512, 64], treeB: [0, 64, 512, 64],
  rockA: [0, 128, 512, 64], rockB: [0, 192, 512, 64],
  treeMap: [0, 256, 256, 160], rockMap: [256, 256, 256, 160],
  hours: [0, 416, 128, 48], open: [128, 416, 128, 48],
  addressA: [256, 416, 128, 48], addressB: [384, 416, 128, 48],
  paper: [0, 464, 128, 48], waste: [128, 464, 128, 48],
  treeTitle: [256, 464, 128, 48], rockTitle: [384, 464, 128, 48],
};

const rgb = c => `rgb(${c.join(',')})`;
let cache;
export async function bundleTextures() {
  if (cache) return cache;
  cache = (async () => {
    const p = Object.fromEntries(Object.entries(PALETTE).map(([k, c]) => [k, rgb(c)]));
    const darkGreen = rgb(PALETTE.teal.map(v => Math.round(v * .55)));
    const darkBlue = rgb(PALETTE.navy.map(v => Math.round(v * .7)));
    const walnut = rgb(WOODS.walnut.base);
    const rows = [
      { y: 0, name: '수목원 방문자센터', sub: '숲길 안내 · 식물 이야기', bg: darkGreen, tree: true },
      { y: 64, name: '수목원 방문자센터', sub: '씨앗 도서관 · 생태 교실', bg: darkGreen, tree: true },
      { y: 128, name: '지질공원 해설센터', sub: '돌과 땅의 시간을 만나요', bg: darkBlue },
      { y: 192, name: '지질공원 해설센터', sub: '암석 전시 · 지구 탐구실', bg: walnut },
    ];
    const signs = rows.map(({ y, name, sub, bg, tree }) => `<g transform="translate(0 ${y})"><rect width="512" height="64" rx="4" fill="${bg}"/><rect x="3" y="3" width="506" height="58" rx="3" fill="none" stroke="${p.brass}" stroke-width="2"/>${tree
      ? `<path d="M28 42V17M28 31L15 22M28 25L40 14" stroke="${p.butter}" stroke-width="3"/><ellipse cx="20" cy="20" rx="9" ry="5" fill="${p.sage}" transform="rotate(30 20 20)"/><ellipse cx="37" cy="16" rx="9" ry="5" fill="${p.mint}" transform="rotate(-30 37 16)"/>`
      : `<path d="M9 40L25 16L39 24L47 40Z" fill="${p.sand}"/><path d="M15 32L40 30M18 26L35 24" stroke="${p.clay}" stroke-width="3"/>`}
      <text x="278" y="32" text-anchor="middle" font-size="29" font-weight="bold" fill="${p.ivory}">${name}</text><text x="278" y="52" text-anchor="middle" font-size="13" fill="${p.butter}">${sub}</text></g>`).join('');
    const maps = `<g transform="translate(0 256)"><rect x="2" y="2" width="252" height="156" rx="7" fill="${p.cream}"/><text x="128" y="24" text-anchor="middle" font-size="19" fill="${darkGreen}">수목원 산책 안내</text><path d="M30 123Q50 60 105 88T221 49M105 88L146 38M105 88L190 131" fill="none" stroke="${p.clay}" stroke-width="9" stroke-linecap="round"/>${[[40,45],[85,43],[165,70],[207,103],[65,124]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="14" fill="${p.sage}"/><path d="M${x} ${y-5}V${y+10}" stroke="${darkGreen}" stroke-width="3"/>`).join('')}<rect x="108" y="120" width="38" height="21" rx="3" fill="${darkGreen}"/><text x="128" y="151" text-anchor="middle" font-size="11" fill="${darkGreen}">현위치 · 숲길을 따라 걸어요</text></g>
      <g transform="translate(256 256)"><rect x="2" y="2" width="252" height="156" rx="7" fill="${p.cream}"/><text x="128" y="24" text-anchor="middle" font-size="19" fill="${darkBlue}">지층 속 시간 여행</text><path d="M17 124V65L68 49L119 67L171 42L238 61V124Z" fill="${p.sand}"/><path d="M17 84L68 66L119 84L171 59L238 78V95L171 77L119 101L68 83L17 101Z" fill="${p.clay}"/><path d="M17 115L68 96L119 115L171 91L238 109V124H17Z" fill="${p.teal}"/><circle cx="192" cy="54" r="17" fill="none" stroke="${darkBlue}" stroke-width="3"/><path d="M192 54q-12-10-12 2t20 2t-8-4" fill="none" stroke="${darkBlue}" stroke-width="2"/><text x="128" y="149" text-anchor="middle" font-size="12" fill="${darkBlue}">퇴적암 · 화성암 · 변성암</text></g>`;
    const small = [
      [0,416,'09:00 – 18:00',darkBlue,p.ivory], [128,416,'관람 안내',darkGreen,p.ivory],
      [256,416,'17-06',darkBlue,p.ivory], [384,416,'17-07',walnut,p.ivory],
      [0,464,'재활용',p.teal,darkBlue], [128,464,'일반 쓰레기',p.sand,darkBlue],
      [256,464,'씨앗 나눔',darkGreen,p.ivory], [384,464,'암석 관찰',darkBlue,p.ivory],
    ].map(([x,y,text,bg,fg])=>`<g transform="translate(${x} ${y})"><rect x="2" y="2" width="124" height="44" rx="5" fill="${bg}"/><text x="64" y="31" text-anchor="middle" font-size="${text.length>9?14:20}" fill="${fg}">${text}</text></g>`).join('');
    const atlas = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><g font-family="WenQuanYi Zen Hei, sans-serif">${signs}${maps}${small}</g></svg>`,512,512);
    const specimens = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128"><rect width="256" height="128" fill="${p.cream}"/><g stroke="${darkGreen}" stroke-width="2" fill="${p.sage}"><path d="M29 105V25M29 79Q4 73 14 53Q34 55 29 79M29 58Q50 49 53 33Q29 30 29 58M80 105V28M80 81Q58 69 64 52Q83 57 80 81M80 62Q105 54 107 33Q79 32 80 62"/></g><path d="M139 102L155 55L183 38L205 55L224 101Z" fill="${p.clay}"/><path d="M145 84L212 73M150 71L200 61M142 96L219 86" stroke="${p.butter}" stroke-width="5"/><path d="M152 113H215M15 113H108" stroke="${darkBlue}" stroke-width="3"/></svg>`,256,128);
    const slate = PALETTE.charcoal.map((v,i)=>(v*.65+PALETTE.teal[i]*.35)*1.14);
    return [atlas, await woodTexture('oak',{size:128,marks:false}),
      await roofTexture(slate,{rows:5,size:128}), specimens];
  })();
  return cache;
}

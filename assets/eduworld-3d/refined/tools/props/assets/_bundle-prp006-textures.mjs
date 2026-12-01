import { PALETTE, paintTexture, metalTexture, fabricTexture, tileTexture, woodTexture, drawing } from '../../style.mjs';

export const hex = (name) => '#' + PALETTE[name].map(v => v.toString(16).padStart(2, '0')).join('');

// One opaque 512-pixel atlas is shared by all six rooms. No separate sign textures.
export async function healthcareTextures() {
  const c = hex;
  const label = (top, bottom = '', accent = 'teal') => `<rect x="2" y="2" width="124" height="60" rx="7" fill="${c('ivory')}" stroke="${c(accent)}" stroke-width="3"/><text x="64" y="${bottom ? 28 : 39}" text-anchor="middle" font-size="${top.length > 8 ? 14 : 18}" fill="${c('navy')}">${top}</text>${bottom ? `<text x="64" y="49" text-anchor="middle" font-size="12" fill="${c(accent)}">${bottom}</text>` : ''}`;
  const grid = `<path d="M0 16H128M0 32H128M0 48H128M16 0V64M32 0V64M48 0V64M64 0V64M80 0V64M96 0V64M112 0V64" fill="none" stroke="${c('teal')}" stroke-width=".5" opacity=".5"/>`;
  const monitor = (sleep = false) => `<rect width="128" height="64" fill="${c('navy')}"/>${grid}<text x="7" y="12" font-size="9" fill="${c('ivory')}">${sleep ? '수면 기록' : '관찰 중'}</text><path d="${sleep ? 'M3 30Q10 16 17 30T31 30T45 30T59 30T73 30T87 30' : 'M3 32H18L23 28L29 36L35 17L40 43L46 31H60L66 28L72 34L78 30H88'}" stroke="${c('mint')}" fill="none" stroke-width="2.5"/><path d="M4 51Q15 44 26 51T48 51T70 51T89 51" stroke="${c('butter')}" fill="none" stroke-width="1.5"/><text x="95" y="29" font-size="16" fill="${c('mint')}">${sleep ? 'N2' : '98'}</text><text x="95" y="49" font-size="12" fill="${c('butter')}">${sleep ? '22:30' : '72'}</text>`;
  const cells = [
    label('무균 처리실', '청결 구역'),
    label('마음 쉼터', '편안히 쉬어요', 'peach'),
    label('소아 집중 돌봄', '조용히 살펴요'),
    label('수면검사실', '좋은 꿈 꿔요', 'lilac'),
    label('수술기구 세척', '깨끗하게 · 안전하게'),
    label('수중 재활치료', '한 걸음씩 함께해요'),
    label('손을 씻어요', '청결한 손 · 건강한 하루'),
    `<rect width="128" height="64" fill="${c('ivory')}"/><rect x="5" y="4" width="118" height="14" rx="2" fill="${c('teal')}"/><text x="64" y="15" text-anchor="middle" font-size="10" fill="${c('white')}">돌봄 기록</text><path d="M10 28H117M10 39H117M10 50H117M36 21V57M78 21V57" stroke="${c('sky')}"/><path d="M43 26l5 4 8-8M85 37h19M43 48h24" stroke="${c('navy')}" fill="none" stroke-width="2"/>`,
    monitor(),
    monitor(true),
    `<rect width="128" height="64" fill="${c('navy')}"/><text x="9" y="20" font-size="12" fill="${c('mint')}">세척 중</text><text x="9" y="46" font-size="22" fill="${c('ivory')}">93°</text><path d="M71 44H118M71 50H104" stroke="${c('mint')}" stroke-width="5"/>`,
    `<rect width="128" height="64" fill="${c('teal')}"/><rect x="6" y="6" width="116" height="52" rx="5" fill="${c('sky')}"/><path d="M13 49L55 9H76L25 57ZM68 57L119 10V25L84 57Z" fill="${c('white')}" opacity=".36"/>`,
    `<rect width="128" height="64" fill="${c('teal')}"/><g fill="none" stroke="${c('mint')}" stroke-width="1.5" opacity=".65"><path d="M-12 14Q4 8 20 14T52 14T84 14T116 14T148 14M-12 34Q4 28 20 34T52 34T84 34T116 34T148 34M-12 54Q4 48 20 54T52 54T84 54T116 54T148 54"/></g>`,
    label('01', '포근한 자리', 'peach'),
    label('02', '포근한 자리', 'sky'),
    label('멸균 보관', '사용 전 확인'),
    label('손 위생', '입실 전 꼭!'),
    label('멸균', 'CLEAN'),
    `<rect width="128" height="64" fill="${c('peach')}"/><text x="64" y="22" font-size="15" text-anchor="middle" fill="${c('navy')}">함께 쉬어요</text><path d="M32 48Q45 25 61 45Q77 24 95 48" fill="${c('butter')}"/><circle cx="51" cy="42" r="2" fill="${c('navy')}"/><circle cx="76" cy="42" r="2" fill="${c('navy')}"/>`,
    `<rect width="128" height="64" rx="5" fill="${c('steel')}"/>${Array.from({length:4},(_,r)=>Array.from({length:12},(_,k)=>`<rect x="${5+k*10}" y="${5+r*12}" width="8" height="8" rx="1.5" fill="${c('ivory')}"/>`).join('')).join('')}<rect x="34" y="54" width="60" height="6" rx="2" fill="${c('ivory')}"/>`,
    label('세척 완료', '깨끗한 기구'),
    label('손 소독', '한 번 눌러요'),
    label('수심 0.9 m', '선생님과 함께'),
    label('담요 · 수건', '포근하게 덮어요', 'lilac'),
    label('천천히 걸어요', '미끄럼 주의', 'clay'),
    `<rect width="128" height="64" fill="${c('sky')}"/><circle cx="94" cy="22" r="15" fill="${c('butter')}"/><circle cx="101" cy="17" r="13" fill="${c('sky')}"/><path d="M24 14l3 8 9 1-7 6 2 9-7-5-8 5 2-9-7-6 10-1ZM64 35l2 5 5 1-4 3 1 6-4-3-5 3 1-6-4-3 6-1Z" fill="${c('ivory')}"/><text x="66" y="59" text-anchor="middle" font-size="10" fill="${c('navy')}">좋은 꿈 꿔요</text>`,
    `<rect width="128" height="64" fill="${c('steel')}"/>${Array.from({length:12},(_,i)=>`<path d="M8 ${5+i*5}H120" stroke="${c('navy')}" stroke-width="2"/>`).join('')}`,
    label('안전 확인', '사용 후 정리해요'),
    `<rect width="128" height="64" fill="${c('sky')}"/><g stroke="${c('ivory')}" stroke-width="2" fill="none"><path d="M6 19H122M6 44H122M15 9V54M34 9V54M53 9V54M72 9V54M91 9V54M110 9V54"/><path d="M12 27h11m-9 0v10m20-10h11m-9 0v10m20-10h11m-9 0v10m20-10h11m-9 0v10m20-10h11m-9 0v10"/></g>`,
    `<rect width="128" height="64" fill="${c('cream')}"/><circle cx="64" cy="32" r="29" fill="${c('white')}" stroke="${c('navy')}" stroke-width="3"/>${Array.from({length:12},(_,i)=>`<circle cx="${64+24*Math.sin(i*Math.PI/6)}" cy="${32-24*Math.cos(i*Math.PI/6)}" r="1.6" fill="${c('navy')}"/>`).join('')}<path d="M64 14V32L78 38" stroke="${c('navy')}" stroke-width="3" fill="none"/>`,
    label('확인 완료', '오늘도 건강하게'),
    `<rect width="128" height="64" fill="${c('steel')}"/>${Array.from({length:4},(_,r)=>Array.from({length:14},(_,k)=>`<rect x="${3+k*9}" y="${4+r*15}" width="4" height="10" rx="2" fill="${c('navy')}"/>`).join('')).join('')}`,
  ];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><g font-family="WenQuanYi Zen Hei">${cells.map((s,i)=>`<g transform="translate(${i%4*128} ${Math.floor(i/4)*64})">${s}</g>`).join('')}</g></svg>`;
  return [
    await paintTexture(PALETTE.white, {seed:606, size:128, chips:0.999}),
    await metalTexture(PALETTE.steel, {seed:607, size:128}),
    await fabricTexture(PALETTE.white, {seed:608, size:128}),
    await tileTexture(PALETTE.sand, {count:4, seed:609, size:128}),
    await woodTexture('birch', {seed:610, size:128, marks:false}),
    await drawing(svg,512,512),
  ];
}

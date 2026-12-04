import { PALETTE as P, drawing, woodTexture, tileTexture } from '../../style.mjs';

const css = c => `rgb(${c.join(',')})`;
export const signRect = i => [(i % 2) / 2, Math.floor(i / 2) / 4, 0.5, 0.25];
export const tagRect = i => [(i % 4) / 4, 0.5 + Math.floor(i / 4) / 4, 0.25, 0.25];
export const artRect = i => [(i % 2) / 2, Math.floor(i / 2) / 2, 0.5, 0.5];

// Every member of the bundle uses the same four texture images.
export async function finishes(craft, expanded) {
  const materials = [], textures = [], M = {};
  const color = (name, c, k = 1) => {
    M[name] = materials.push({ name, color: [...c.map(v => v / 255 * k), 1] }) - 1;
  };
  const tex = async (name, image) => {
    textures.push(await image);
    M[name] = materials.push({ name, texture: textures.length - 1 }) - 1;
  };
  const print = craft === 'print';
  color('wall', print ? (expanded ? P.peach : P.butter) : (expanded ? P.lilac : P.mint), 0.96);
  color('inside', P.ivory);
  color('trim', P.cream);
  const roofColor = print ? (expanded ? P.navy : P.teal) : (expanded ? P.teal : P.navy);
  const roofTone = print ? (expanded ? 0.41 : 0.32) : (expanded ? 0.34 : 0.40);
  color('roof', roofColor, roofTone);
  color('seam', roofColor, roofTone * 1.16);
  color('accent', print ? (expanded ? P.clay : P.teal) : (expanded ? P.navy : P.teal), 0.76);
  color('floor', P.sand, 0.88);
  color('steel', P.steel, 0.62);
  color('dark', P.charcoal, 0.55);
  color('brass', P.brass);
  color('leaf', P.sage, 0.66);
  color('leafLight', P.mint, 0.75);
  color('pot', P.clay);
  color('light', P.butter);
  color('white', P.white);
  color('mint', P.mint);
  color('peach', P.peach);
  color('blush', P.blush);
  color('sky', P.sky);
  color('lilac', P.lilac);
  // The originals' annex panes are opaque, flat green, without a glass texture.
  M.glass = materials.push({ name: 'Original clean green glass', color: [0.3467, 0.624, 0.5583, 1] }) - 1;
  await tex('wood', woodTexture('oak', { size: 128, marks: false, seed: 81 }));
  await tex('tile', tileTexture(P.cream, { size: 128, count: 4, grout: P.sand, seed: 81 }));
  const signs = [
    ['판화공방', '종이에 새기는 우리 동네', P.teal],
    ['판화공방', '판화 · 종이 · 함께 만드는 시간', P.clay],
    ['보석공예 공방', '반짝이는 작은 손작업', P.teal],
    ['보석공예 공방', '은과 보석으로 만드는 이야기', P.navy],
  ];
  const tags = ['영업중', '체험 수업', '12-8', '12-9', '분리수거', '판화 전시', '보석 전시', '손 씻기'];
  await tex('labels', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">` +
    signs.map(([name, sub, c], i) => {
      const x = i % 2 * 256, y = Math.floor(i / 2) * 64;
      return `<rect x="${x}" y="${y}" width="256" height="64" fill="${css(c.map(v => Math.round(v * 0.65)))}"/>` +
        `<rect x="${x + 3}" y="${y + 3}" width="250" height="58" rx="4" stroke="${css(P.cream)}" fill="none"/>` +
        `<text x="${x + 128}" y="${y + 33}" font-family="WenQuanYi Zen Hei" font-size="${name.length > 5 ? 29 : 33}" text-anchor="middle" fill="${css(P.ivory)}">${name}</text>` +
        `<text x="${x + 128}" y="${y + 51}" font-family="WenQuanYi Zen Hei" font-size="11" text-anchor="middle" fill="${css(P.cream)}">${sub}</text>`;
    }).join('') + tags.map((t, i) => {
      const x = i % 4 * 128, y = 128 + Math.floor(i / 4) * 64;
      return `<rect x="${x}" y="${y}" width="128" height="64" fill="${css(P.cream)}"/>` +
        `<rect x="${x + 3}" y="${y + 3}" width="122" height="58" rx="4" fill="none" stroke="${css(P.teal)}" stroke-width="3"/>` +
        `<text x="${x + 64}" y="${y + 40}" font-family="WenQuanYi Zen Hei" font-size="24" text-anchor="middle" fill="${css(P.navy)}">${t}</text>`;
    }).join('') + '</svg>', 512, 256));
  await tex('art', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">` +
    `<rect width="256" height="256" fill="${css(P.ivory)}"/>` +
    `<g stroke="${css(P.teal)}" stroke-width="4" fill="none"><rect x="8" y="8" width="112" height="112"/>` +
    `<path d="M64 108V28M64 75Q20 78 30 48Q54 44 64 68M64 56Q100 56 98 28Q76 26 64 47M64 94Q104 95 106 68Q78 64 64 88"/></g>` +
    `<g transform="translate(128 0)"><rect x="8" y="8" width="112" height="112" fill="${css(P.sky)}"/>` +
    `<circle cx="84" cy="39" r="17" fill="${css(P.butter)}"/><path d="M8 101L40 62L69 96L89 76L120 112H8" fill="${css(P.teal)}"/>` +
    `<path d="M10 111H118" stroke="${css(P.cream)}" stroke-width="4"/></g>` +
    `<g transform="translate(0 128)"><rect x="8" y="8" width="112" height="112" fill="${css(P.blush)}"/>` +
    `<path d="M27 32L64 98L101 32M27 32H101L82 17H46Z M46 17L45 32L64 98L83 32L82 17" fill="none" stroke="${css(P.ivory)}" stroke-width="3"/>` +
    `<circle cx="23" cy="94" r="7" fill="${css(P.brass)}"/><circle cx="103" cy="94" r="7" fill="${css(P.brass)}"/></g>` +
    `<g transform="translate(128 128)"><rect x="8" y="8" width="112" height="112" fill="${css(P.navy)}"/>` +
    `<path d="M33 25Q25 88 64 91Q103 88 95 25" fill="none" stroke="${css(P.brass)}" stroke-width="4"/>` +
    `<path d="M64 76L78 91L64 109L50 91Z" fill="${css(P.mint)}" stroke="${css(P.ivory)}" stroke-width="2"/>` +
    `<circle cx="30" cy="103" r="5" fill="${css(P.brass)}"/><circle cx="98" cy="103" r="5" fill="${css(P.brass)}"/></g></svg>`, 256, 256));
  return { materials, textures, M };
}

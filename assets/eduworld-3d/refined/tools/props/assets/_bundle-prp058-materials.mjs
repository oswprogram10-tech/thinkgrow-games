import { PALETTE as P, woodTexture, paintTexture, fabricTexture, metalTexture, drawing } from '../../style.mjs';

const hex = c => `#${c.map(n => n.toString(16).padStart(2, '0')).join('')}`;
const rgba = c => [...c.map(n => n / 255), 1];
const linear = c => c.map(n => { const v = n / 255; return (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * 255; });
const labels = [
  ['햇살 건조', '바람이 솔솔'], ['손을 깨끗이', '비누로 30초'],
  ['비누', '손 씻기'], ['수건', '보송보송'],
  ['접을 때 조심', '손가락 주의'], ['매일 뽀송', '자연 건조'],
  ['01', '나의 수건'], ['02', '나의 수건'],
  ['03', '나의 수건'], ['04', '나의 수건'],
  ['관리 안내', '사용 후 닦아요'], ['면 100%', '부드러운 수건'],
  ['깨끗한 습관', '함께 지켜요'], ['빨래집게', '차곡차곡'],
  ['COTTON', '매일 산뜻하게'], ['점검 완료', '안전하게 써요'],
];

let textureCache;
async function commonTextures() {
  if (!textureCache) textureCache = (async () => {
    const cells = labels.map(([a, b], i) => {
      const x = (i % 2) * 256, y = Math.floor(i / 2) * 64;
      return `<g transform="translate(${x} ${y})"><rect width="256" height="64" fill="${hex(P.ivory)}"/>` +
        `<rect x="4" y="4" width="248" height="56" rx="8" fill="none" stroke="${hex(P.teal)}" stroke-width="2"/>` +
        `<text x="128" y="30" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="${hex(P.navy)}">${a}</text>` +
        `<text x="128" y="52" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="${hex(P.teal)}">${b}</text></g>`;
    }).join('');
    const mirror = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="384">` +
      `<defs><linearGradient id="m" x2="0" y2="1"><stop stop-color="${hex(P.sky)}"/><stop offset="1" stop-color="${hex(P.mint)}"/></linearGradient></defs>` +
      `<rect width="256" height="384" fill="url(#m)"/><path d="M-40 270L210 -20H245L-10 300Z" fill="${hex(P.ivory)}" opacity=".34"/>` +
      `<path d="M75 410L290 150V192L110 410Z" fill="${hex(P.white)}" opacity=".26"/>` +
      `<path d="M7 12H249V372" fill="none" stroke="${hex(P.white)}" stroke-width="3" opacity=".5"/></svg>`;
    return [await metalTexture(P.white, { size: 128, seed: 5801 }),
      await woodTexture('oak', { size: 256, seed: 5802, marks: false }),
      await fabricTexture(P.white, { size: 128, seed: 5803 }),
      await paintTexture(P.white, { size: 128, seed: 5804, chips: 0.997, under: P.cream }),
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${cells}</svg>`, 512, 512),
      await drawing(mirror, 128, 192)];
  })();
  return textureCache;
}

export async function looks(variant, family = 'rack') {
  const door = [P.teal, P.sage, P.blush][variant];
  // Source vanity 001 front-face COLOR_0; its WoodAndPanels material multiplier is white.
  const originalBlue = [0.47353148460388184, 0.5972017645835876, 0.637596845626831];
  // Cancel the shared paint's off-white tint so its texture retains the source blue's lightness and hue.
  const paintCarrier = linear(P.white).map(v => v / 255);
  const bluePaint = originalBlue.map((v, i) => v / paintCarrier[i] * 255);
  const cloth = [P.blush, P.butter, P.mint][variant];
  const accent = [P.teal, P.sage, P.lilac][variant];
  const materials = [], M = {};
  const add = (key, color, texture, shade = 1) => {
    M[key] = materials.length;
    materials.push({ name: `prp058-${key}`, ...(color ? { color: rgba(color.map(v => v * shade)) } : {}), ...(texture === undefined ? {} : { texture }) });
  };
  add('wood', null, 1);
  add('frame', P.teal, 0);
  add('steel', P.steel, 0);
  add('rubber', P.navy, 3);
  add('ivory', P.ivory, 3);
  add('door', family === 'vanity' && variant === 0 ? bluePaint : linear(door), 3);
  add('basin', P.sky, 3, 0.92);
  add('cloth', cloth, 2);
  add('clothLight', P.ivory, 2);
  add('accent', accent, 3);
  add('teal', P.teal, 3);
  add('cream', P.cream, 3);
  add('shadow', P.charcoal);
  add('paper', null, 4);
  add('mirror', null, 5);
  add('peach', P.peach, 3);
  add('butter', P.butter, 3);
  return { materials, textures: await commonTextures(), M };
}

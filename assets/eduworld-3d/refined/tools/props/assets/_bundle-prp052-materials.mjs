import { PALETTE, woodTexture, paintTexture, fabricTexture, metalTexture, drawing } from '../../style.mjs';

const C = PALETTE;
const css = (c) => `rgb(${c.join(',')})`;
// The room renderer expects linear material factors; preserve the palette's
// intended saturation instead of applying its sRGB values as linear light.
const tint = (c) => [...c.map((n) => n / 255 <= 0.04045 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4), 1];

export const M = {
  wood: 0, ivory: 1, accent: 2, mint: 3, blue: 4, peach: 5, butter: 6,
  ink: 7, rubber: 8, metal: 9, print: 10, cloth: 11, pad: 12, binding: 13,
};

async function printAtlas() {
  const ink = css(C.navy), paper = css(C.ivory);
  const colors = [C.mint, C.sky, C.peach, C.butter, C.lilac];
  const icons = [
    `<circle cx="37" cy="31" r="17" fill="${css(C.mint)}"/><rect x="72" y="15" width="31" height="31" rx="5" fill="${css(C.peach)}"/><path d="M64 48 L84 79 H44 Z" fill="${css(C.sky)}"/>`,
    `<g fill="${ink}" font-size="30" font-family="sans-serif" text-anchor="middle"><text x="29" y="40">1</text><text x="64" y="40">2</text><text x="99" y="40">3</text></g><g fill="${css(C.teal)}"><circle cx="29" cy="64" r="6"/><circle cx="57" cy="64" r="6"/><circle cx="71" cy="64" r="6"/><circle cx="90" cy="57" r="6"/><circle cx="106" cy="57" r="6"/><circle cx="98" cy="72" r="6"/></g>`,
    `<rect x="25" y="61" width="78" height="20" rx="5" fill="${css(C.mint)}"/><rect x="37" y="39" width="54" height="20" rx="5" fill="${css(C.butter)}"/><rect x="49" y="17" width="30" height="20" rx="5" fill="${css(C.peach)}"/>`,
    `<rect x="28" y="20" width="68" height="58" rx="6" fill="${css(C.sky)}"/><rect x="20" y="27" width="68" height="57" rx="6" fill="${paper}" stroke="${ink}" stroke-width="3"/><circle cx="65" cy="45" r="9" fill="${css(C.butter)}"/><path d="M27 73 L46 50 L62 67 L75 55 L82 73Z" fill="${css(C.sage)}"/>`,
    `<path d="M25 78 A39 39 0 0 1 103 78" fill="none" stroke="${css(C.blush)}" stroke-width="13"/><path d="M38 78 A26 26 0 0 1 90 78" fill="none" stroke="${css(C.butter)}" stroke-width="12"/><path d="M50 78 A14 14 0 0 1 78 78" fill="none" stroke="${css(C.mint)}" stroke-width="11"/>`,
    `<path d="M23 20 H105 V80 H23Z M50 20V80 M78 20V80 M23 50H105" fill="none" stroke="${css(C.teal)}" stroke-width="5" stroke-linejoin="round"/><rect x="29" y="63" width="15" height="11" rx="2" fill="${css(C.blush)}"/><rect x="56" y="63" width="16" height="11" rx="2" fill="${css(C.sky)}"/>`,
    `<path d="M29 29 Q64 20 99 29 L92 58 Q82 62 79 80 H49 Q45 62 36 58Z" fill="${css(C.white)}" stroke="${css(C.sky)}" stroke-width="4"/><path d="M37 36 Q64 45 91 36 M48 53 Q64 61 80 53" fill="none" stroke="${css(C.mint)}" stroke-width="4"/><circle cx="64" cy="70" r="5" fill="${css(C.butter)}"/>`,
    `<rect x="22" y="46" width="84" height="35" rx="9" fill="${css(C.mint)}"/><ellipse cx="64" cy="47" rx="20" ry="6" fill="${ink}"/><path d="M52 46 L48 22 L76 17 L81 46Z" fill="${css(C.white)}" stroke="${css(C.sky)}" stroke-width="2"/>`,
    `<rect x="24" y="57" width="80" height="21" rx="6" fill="${css(C.sky)}"/><rect x="30" y="33" width="69" height="22" rx="6" fill="${css(C.peach)}"/><path d="M34 49H92 M29 72H99" stroke="${paper}" stroke-width="3"/>`,
    `<path d="M44 23 L53 30 H75 L84 23 L108 42 L94 59 L84 51 V81 H44 V51 L34 59 L20 42Z" fill="${css(C.butter)}" stroke="${css(C.clay)}" stroke-width="3"/><path d="M53 30 Q64 47 75 30" fill="none" stroke="${css(C.clay)}" stroke-width="3"/>`,
    `<rect x="44" y="38" width="42" height="44" rx="10" fill="${css(C.sky)}"/><path d="M58 38V24 H86 M61 23V17 H88V24" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round"/><path d="M65 50V70 M55 60H75" stroke="${paper}" stroke-width="5"/>`,
    `<circle cx="64" cy="48" r="27" fill="${css(C.peach)}"/><path d="M56 23 Q58 13 69 18 Q76 23 64 29" fill="none" stroke="${css(C.clay)}" stroke-width="3"/><circle cx="54" cy="47" r="3" fill="${ink}"/><circle cx="75" cy="47" r="3" fill="${ink}"/><path d="M56 60 Q64 66 73 59" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`,
    `<path d="M30 69 Q18 44 42 40 Q46 18 67 31 Q91 20 96 44 Q118 60 97 73Z" fill="${css(C.sky)}"/><path d="M57 51L63 63L76 42" fill="none" stroke="${paper}" stroke-width="5" stroke-linecap="round"/>`,
    `<path d="M30 43 H91 L101 77 H21Z" fill="${css(C.mint)}"/><path d="M30 43 L44 24 H78 L91 43" fill="${css(C.peach)}"/><path d="M43 57H80 M40 67H85" stroke="${paper}" stroke-width="4"/>`,
  ];
  const names = ['모양놀이', '수놀이', '쌓기놀이', '그림카드', '색깔놀이', '우리 교구', '기저귀', '물티슈', '수건', '여벌옷', '위생용품', '보송보송', '폭신한 매트', '사용 후 정리'];
  const tiles = names.map((name, i) => `<g transform="translate(${(i % 4) * 128} ${Math.floor(i / 4) * 128})">
    <rect width="128" height="128" fill="${paper}"/>
    <rect x="3" y="3" width="122" height="122" rx="10" fill="${paper}" stroke="${css(colors[i % 5])}" stroke-width="3"/>
    ${icons[i]}<rect x="5" y="91" width="118" height="31" rx="5" fill="${paper}" stroke="${css(colors[i % 5])}" stroke-width="2"/>
    <text x="64" y="113" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i < 5 ? 16 : name.length > 6 ? 16 : 20}" fill="${ink}">${i < 5 ? String(i + 1).padStart(2, '0') + ' ' : ''}${name}</text></g>`).join('');
  const screw = `<g transform="translate(256 384)"><rect width="128" height="128" fill="${css(C.sand)}"/><circle cx="64" cy="64" r="49" fill="${css(C.steel)}"/><circle cx="64" cy="64" r="40" fill="none" stroke="${css(C.warmGrey)}" stroke-width="3"/><path d="M42 64 H86 M64 42V86" stroke="${ink}" stroke-width="8" stroke-linecap="round"/></g>`;
  const spines = `<g transform="translate(384 384)">${['모양', '숫자', '그림', '색깔'].map((name, i) => `<g transform="translate(${i * 32} 0)"><rect width="32" height="128" fill="${css(colors[i])}"/><path d="M3 13H29 M3 115H29" stroke="${paper}" stroke-width="4"/><text x="16" y="43" text-anchor="middle" fill="${ink}" font-family="WenQuanYi Zen Hei" font-size="18">${name[0]}</text><text x="16" y="65" text-anchor="middle" fill="${ink}" font-family="WenQuanYi Zen Hei" font-size="18">${name[1]}</text><rect x="7" y="86" width="18" height="12" rx="2" fill="${paper}"/></g>`).join('')}</g>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${tiles}${screw}${spines}</svg>`, 512, 512);
}

export async function bundleMaterials(accent, padColor) {
  return {
    materials: [
      { name: 'Warm pine grain', texture: 0 },
      { name: 'Cream washable enamel', texture: 1, color: tint(C.cream) },
      { name: 'Original variant colour', texture: 1, color: tint(accent) },
      { name: 'Mint learning pieces', texture: 1, color: tint(C.mint) },
      { name: 'Sky learning pieces', texture: 1, color: tint(C.sky) },
      { name: 'Peach learning pieces', texture: 1, color: tint(C.peach) },
      { name: 'Butter learning pieces', texture: 1, color: tint(C.butter) },
      { name: 'Inset and seam ink', color: tint(C.navy) },
      { name: 'Recessed rubber feet', color: tint(C.charcoal) },
      { name: 'Satin handles and hardware', texture: 3 },
      { name: 'Korean illustrated labels', texture: 4 },
      { name: 'Woven cream liners and towels', texture: 2, color: tint(C.cream) },
      { name: 'Soft changing pad', texture: 2, color: tint(padColor) },
      { name: 'Woven contrast edging', texture: 2, color: tint(C.teal) },
    ],
    // Identical recipes and seeds deliberately share these five images in every GLB.
    textures: [
      await woodTexture('pine', { seed: 174, size: 256, marks: true }),
      await paintTexture(C.white, { seed: 178, size: 128, chips: 1 }),
      await fabricTexture(C.white, { seed: 174, size: 128 }),
      await metalTexture(C.steel, { seed: 174, size: 128 }),
      await printAtlas(),
    ],
  };
}

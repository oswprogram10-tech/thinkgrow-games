import { PALETTE as P, paintTexture, metalTexture, fabricTexture, drawing } from '../../style.mjs';

export const M = { body: 0, wing: 1, steel: 2, tyre: 3, navy: 4, glass: 5, wingSeam: 6, bodySeam: 7, ink: 8, red: 9, green: 10, print: 11 };
const neutral = P.white.map(() => P.white[0]);
const whiteLinear = ((P.white[0] / 255 + 0.055) / 1.055) ** 2.4;
const glassLinear = (((P.white[0] - 6) / 255 + 0.055) / 1.055) ** 2.4;
const rgb = (c, factor = 1) => [...c.map(v => v * factor), 1];

async function atlas() {
  const labels = [
    ['하늘 학교', '글라이더 · 안전 비행'], ['하늘 학교', '소형 비행기 · 안전 비행'],
    ['HL · 1681', '기체 등록 번호'], ['HL · 1682', '기체 등록 번호'],
    ['HL · 1683', '기체 등록 번호'], ['밟지 마세요', 'NO STEP'],
    ['점검 완료', '비행 전 확인'], ['구조 손잡이', '여기에서 여세요'],
  ];
  const cells = labels.map(([title, subtitle], i) => {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 128;
    return `<g transform="translate(${x} ${y})"><rect x="3" y="3" width="250" height="122" rx="12" fill="rgb(${P.ivory})"/><rect x="8" y="8" width="240" height="112" rx="10" fill="none" stroke="rgb(${P.navy})" stroke-width="3"/><text x="128" y="61" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="32" font-weight="bold" fill="rgb(${P.navy})">${title}</text><text x="128" y="94" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="rgb(${P.charcoal})">${subtitle}</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="rgb(${P.ivory})"/>${cells}</svg>`, 512, 512);
}

export async function materialsFor(original) {
  const [body, frame, details] = original.groups;
  // Colours come from THIS GLB's material factors multiplied by its own COLOR_0 accessors.
  const c = { body: body[0].color, wing: body[1].color, tyre: body.find(p => p.min[1] < 0.001).color, steel: frame[0].color, navy: frame[2].color, glass: details[0].color };
  const textures = [
    await paintTexture(neutral, { size: 128, seed: 1681, chips: 1 }),
    await metalTexture(neutral, { size: 64, seed: 1682 }),
    await fabricTexture(neutral, { size: 64, seed: 1683 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128"><defs><linearGradient id="g" x2="0.2" y2="1"><stop stop-color="rgb(${[0, 0, 0].map(() => P.white[0])})"/><stop offset="1" stop-color="rgb(${[0, 0, 0].map(() => P.white[0] - 12)})"/></linearGradient></defs><rect width="256" height="128" fill="url(#g)"/><path d="M18 128L104 0H126L40 128Z M150 128L236 0H243L158 128Z" fill="rgb(${[0, 0, 0].map(() => P.white[0])})"/></svg>`, 256, 128),
    await atlas(),
  ];
  return {
    materials: [
      { name: 'Own original body and vertical tail paint', color: rgb(c.body, 1 / whiteLinear), texture: 0 },
      { name: 'Own original ivory wings and wheel hubs', color: rgb(c.wing, 1 / whiteLinear), texture: 0 },
      { name: 'Own original blue-grey landing gear metal', color: rgb(c.steel, 1 / whiteLinear), texture: 1 },
      { name: 'Own original dark rubber tyres', color: rgb(c.tyre, 1 / whiteLinear), texture: 2 },
      { name: 'Own original navy propeller and hub spokes', color: rgb(c.navy, 1 / whiteLinear), texture: 0 },
      { name: 'Own original opaque blue canopy with reflected streaks', color: rgb(c.glass, 1 / glassLinear), texture: 3 },
      { name: 'Fine ivory surface joints', color: rgb(c.wing, 0.73) },
      { name: 'Fine body panel joints', color: rgb(c.body, 0.71) },
      { name: 'Small dark gasket recesses', color: rgb(c.navy, 0.65) },
      { name: 'Port navigation lamp', color: rgb(P.blush.map(v => v / 255)) },
      { name: 'Starboard navigation lamp', color: rgb(P.mint.map(v => v / 255)) },
      { name: 'Shared Korean aviation placard atlas', texture: 4 },
    ],
    textures,
  };
}

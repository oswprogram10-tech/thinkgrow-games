import { PALETTE as P, WOODS, paintTexture, metalTexture, woodTexture, drawing } from '../../style.mjs';
import { srgbToLinear } from './_bundle-prp149-source.mjs';

export const M = { body: 0, tyre: 1, chassis: 2, steel: 3, ivory: 4, glass: 5, handle: 6, tail: 7, head: 8, trim: 9, wood: 10, print: 11 };

export const CELLS = {
  freight: [0, 0, 256, 96], water: [256, 0, 256, 96],
  plate: [0, 96, 256, 64], safety: [256, 96, 256, 64],
  load: [0, 160, 256, 80], valve: [256, 160, 256, 80],
  gauge: [0, 240, 128, 128], lamp: [128, 240, 128, 128],
  stripes: [256, 240, 256, 64], tread: [256, 304, 256, 64],
  serial: [0, 368, 256, 64], rib: [256, 368, 256, 64],
  reflect: [0, 432, 256, 80], latch: [256, 432, 256, 80],
};

let shared;
async function textures() {
  if (shared) return shared;
  const css = c => `rgb(${c.join(',')})`;
  const ivory = css(P.ivory), navy = css(P.navy), charcoal = css(P.charcoal), steel = css(P.steel);
  const glass = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${css(P.white)}"/><path d="M-15 40L50-15H77L-15 73M54 143L143 54V73L73 143" fill="${ivory}" opacity=".44"/><path d="M8 120H119" stroke="${navy}" stroke-width="2" opacity=".08"/></svg>`;
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <defs><pattern id="chev" width="36" height="64" patternUnits="userSpaceOnUse" patternTransform="skewX(-25)"><rect width="36" height="64" fill="${ivory}"/><rect width="15" height="64" fill="${css(P.peach)}"/></pattern></defs>
    <rect width="512" height="512" fill="${ivory}"/>
    <g font-family="WenQuanYi Zen Hei, sans-serif" fill="${charcoal}" text-anchor="middle">
      <g><rect x="7" y="7" width="242" height="82" rx="12" fill="${ivory}" stroke="${navy}" stroke-width="3"/><path d="M23 56h44V35H39v21m28-13h17l12 13v13H23V56" fill="${css(P.sky)}"/><circle cx="39" cy="69" r="8" fill="${navy}"/><circle cx="80" cy="69" r="8" fill="${navy}"/><text x="168" y="43" font-size="26" font-weight="bold">화물 운송</text><text x="168" y="70" font-size="16">안전하게 · 천천히</text></g>
      <g><rect x="263" y="7" width="242" height="82" rx="12" fill="${ivory}" stroke="${navy}" stroke-width="3"/><path d="M298 22c-9 13-21 26-21 37a21 21 0 0 0 42 0c0-11-12-24-21-37" fill="${css(P.sky)}"/><text x="413" y="44" font-size="27" font-weight="bold">물 운반</text><text x="413" y="71" font-size="16">밸브를 꼭 잠가요</text></g>
      <rect x="6" y="101" width="244" height="54" rx="6" fill="${css(P.butter)}" stroke="${navy}" stroke-width="3"/><text x="128" y="138" font-size="31" font-weight="bold">80가 0149</text>
      <rect x="262" y="101" width="244" height="54" rx="6" fill="${ivory}" stroke="${navy}" stroke-width="2"/><text x="384" y="137" font-size="29" font-weight="bold">안전 운행</text>
      <rect x="7" y="167" width="242" height="66" rx="7" fill="${ivory}" stroke="${navy}" stroke-width="2"/><text x="128" y="196" font-size="25">적재 확인</text><text x="128" y="220" font-size="16">고정 끈을 확인해요</text>
      <rect x="263" y="167" width="242" height="66" rx="7" fill="${ivory}" stroke="${navy}" stroke-width="2"/><text x="384" y="196" font-size="25">밸브 잠금</text><text x="384" y="220" font-size="16">출발 전 확인</text>
      <circle cx="64" cy="304" r="57" fill="${steel}"/><circle cx="64" cy="304" r="48" fill="${ivory}" stroke="${navy}" stroke-width="4"/>
      <path d="M28 316l8-3m-4-27 8 4m9-23 4 8m25-8-4 8m23 12-8 4m11 24-9-2" stroke="${navy}" stroke-width="3"/><path d="M64 304l22-24" stroke="${css(P.clay)}" stroke-width="5" stroke-linecap="round"/><circle cx="64" cy="304" r="5" fill="${navy}"/><text x="64" y="337" font-size="13">kPa</text>
      <rect x="132" y="245" width="120" height="118" rx="15" fill="${ivory}"/><g stroke="${css(P.butter)}" stroke-width="3"><path d="M146 254v100m14-100v100m14-100v100m14-100v100m14-100v100m14-100v100m14-100v100m14-100v100"/></g>
      <rect x="256" y="240" width="256" height="64" fill="url(#chev)"/>
      <rect x="256" y="304" width="256" height="64" fill="${css(P.charcoal)}"/><path d="M254 318l28 13-28 13m44-26 28 13-28 13m44-26 28 13-28 13m44-26 28 13-28 13m44-26 28 13-28 13m44-26 28 13-28 13" stroke="${navy}" stroke-width="5" fill="none"/>
      <text x="128" y="392" font-size="18">정기 점검 완료</text><text x="128" y="417" font-size="16">TG · 149 / 01</text>
      <rect x="256" y="368" width="256" height="64" fill="${steel}"/><path d="M260 378h248m-248 12h248m-248 12h248m-248 12h248m-248 12h248" stroke="${ivory}" stroke-width="3"/>
      <rect x="7" y="440" width="242" height="64" rx="9" fill="${ivory}"/><rect x="15" y="447" width="226" height="50" rx="4" fill="${css(P.peach)}"/><path d="M32 451l-13 36m37-36-17 41m40-41-17 41m40-41-17 41m40-41-17 41m40-41-17 41m40-41-17 41m40-41-17 41m40-41-17 41" stroke="${ivory}" stroke-width="2"/>
      <rect x="272" y="443" width="224" height="55" rx="10" fill="${steel}" stroke="${navy}" stroke-width="3"/><path d="M302 454v34m164-34v34M316 470h136" stroke="${ivory}" stroke-width="5"/><circle cx="287" cy="471" r="4" fill="${navy}"/><circle cx="481" cy="471" r="4" fill="${navy}"/>
    </g></svg>`;
  shared = [
    await paintTexture(P.white, { size: 128, chips: 1, seed: 149 }),
    await metalTexture(P.white, { size: 128, seed: 149 }),
    await woodTexture({ ...WOODS.oak, base: [204, 179, 146], grain: 0.038 }, { size: 128, seed: 149, marks: false }),
    await drawing(glass, 128, 128),
    await drawing(atlas, 512, 512),
  ];
  return shared;
}

export async function surfaces(source) {
  // Textures are decoded from sRGB by the game. Divide out their neutral base so
  // a source linear colour stays on the same hue and brightness as the original.
  const white = P.white.map(v => srgbToLinear(v / 255));
  const material = (name, color, texture = 0, neutral = white) => ({ name, color: [...color.map((v, k) => v / neutral[k]), 1], texture });
  return {
    materials: [
      material('Original variant paint — cab / mirrors / cargo', source.paint),
      material('Original blue charcoal tyre rubber', source.tyre),
      material('Original chassis enamel', source.chassis),
      material('Original frame brushed metal', source.steel, 1),
      material('Original ivory hubs and tank lids', source.ivory),
      material('Opaque original blue window glass', source.glass, 3),
      material('Original light ivory handles', source.handle, 1),
      material('Original warm red rear lenses', source.tail),
      { name: 'Original butter headlamps', color: [...source.head, 1] },
      material('Original dark mirror supports / seals', source.trim),
      { name: 'Original warm tan deck wood grain', texture: 2 },
      { name: 'Shared Korean vehicle fittings atlas', texture: 4 },
    ],
    textures: await textures(),
  };
}

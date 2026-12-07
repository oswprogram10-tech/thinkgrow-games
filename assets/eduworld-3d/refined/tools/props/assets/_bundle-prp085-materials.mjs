import { PALETTE, WOODS, woodTexture, paintTexture, metalTexture, fabricTexture, drawing } from '../../style.mjs';

// Independently sampled COLOR_0 × baseColorFactor from each original GLB.
// These are linear glTF colours: retaining them avoids changing the wood, ivory,
// or the blue / pink / green enamel when a neutral detail texture is applied.
const ORIGINALS = {
  'interior-200-kitchen-wall-cabinet-001-v1': {
    doors: 2, wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505],
    ivory: [0.8387990593910217, 0.7835378050804138, 0.6653872728347778],
    paint: [0.47353148460388184, 0.5972017645835876, 0.637596845626831],
    metal: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724],
  },
  'interior-200-kitchen-wall-cabinet-003-v1': {
    doors: 4, wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505],
    ivory: [0.8387990593910217, 0.7835378050804138, 0.6653872728347778],
    paint: [0.672443151473999, 0.5028864741325378, 0.5711248517036438],
    metal: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724],
  },
  'interior-200-kitchen-wall-cabinet-002-v1': {
    doors: 3, wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505],
    ivory: [0.8387990593910217, 0.7835378050804138, 0.6653872728347778],
    paint: [0.533276379108429, 0.5972017645835876, 0.3915724754333496],
    metal: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724],
  },
  'interior-200-kitchen-island-001-v1': {
    doors: 2, wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505],
    ivory: [0.8387990593910217, 0.7835378050804138, 0.6653872728347778],
    paint: [0.47353148460388184, 0.5972017645835876, 0.637596845626831],
    metal: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724],
  },
  'interior-200-kitchen-island-003-v1': {
    doors: 4, wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505],
    ivory: [0.8387990593910217, 0.7835378050804138, 0.6653872728347778],
    paint: [0.672443151473999, 0.5028864741325378, 0.5711248517036438],
    metal: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724],
  },
  'interior-200-kitchen-island-002-v1': {
    doors: 3, wood: [0.6307571530342102, 0.4564110338687897, 0.2746773064136505],
    ivory: [0.8387990593910217, 0.7835378050804138, 0.6653872728347778],
    paint: [0.533276379108429, 0.5972017645835876, 0.3915724754333496],
    metal: [0.3613067865371704, 0.46207699179649353, 0.48514994978904724],
  },
};

export const M = {
  WOOD: 0, IVORY: 1, PAINT: 2, FACE: 3, METAL: 4, PAPER: 5,
  WOOD_INK: 6, IVORY_INK: 7, COUNTER: 8, METAL_INK: 9, RUBBER: 10, CLOTH: 11,
};

export const CELLS = {
  dishes: [0, 0, 256, 72], cups: [256, 0, 256, 72],
  bowls: [0, 72, 256, 72], tools: [256, 72, 256, 72],
  maker: [0, 144, 256, 72], care: [256, 144, 256, 72],
  screw: [0, 216, 40, 40], keyhole: [40, 216, 40, 40],
  stitch: [80, 216, 256, 40], counter: [0, 256, 512, 256],
};

function atlasSvg() {
  const cream = `rgb(${PALETTE.ivory.join(',')})`;
  const labels = [
    ['01', '식기', 0, 0, '<path d="M28 22v24m-7-24v10q7 8 14 0V22m-7 24v8m19-32q13 9 0 23v9"/>'],
    ['02', '컵', 256, 0, '<path d="M20 24h30v22q-15 13-30 0zm30 2h10q8 12-10 14m-34 16h40"/>'],
    ['03', '그릇', 0, 72, '<ellipse cx="37" cy="31" rx="22" ry="7"/><path d="M15 31q4 24 22 24t22-24m-32 26h20"/>'],
    ['04', '도구', 256, 72, '<path d="M24 20l28 35m-6-34L22 54m-3-30l11-7 10 12-11 8zm33-5q16 8 1 20"/>'],
  ];
  const labelArt = labels.map(([n, text, x, y, icon]) => `<g transform="translate(${x} ${y})"><rect x="2" y="2" width="252" height="68" rx="8" fill="${cream}"/><path d="M72 13v46" stroke="#cbc4b4"/><g fill="none" stroke="#788b8c" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">${icon}</g><text x="84" y="46" font-family="WenQuanYi Zen Hei" font-size="32" fill="#62584b">${text}</text><text x="218" y="43" font-family="sans-serif" font-size="18" fill="#8b8980">${n}</text></g>`).join('');
  let grain = '';
  for (let i = 0; i < 80; i++) {
    const x = (i * 83 + 17) % 512, y = 256 + ((i * 43 + 19) % 256);
    grain += `<circle cx="${x}" cy="${y}" r="${i % 3 === 0 ? 0.8 : 0.45}" fill="#f1f1f1"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="white"/>${labelArt}
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#756959">
      <rect x="2" y="146" width="252" height="68" rx="9" fill="${cream}"/>
      <text x="128" y="176" font-size="22">우리 주방</text><text x="128" y="200" font-size="14">가구 · 검수 완료</text>
      <rect x="258" y="146" width="252" height="68" rx="9" fill="${cream}"/>
      <text x="384" y="176" font-size="23">행주</text><text x="384" y="200" font-size="15">깨끗이 말려요</text>
    </g>
    <g transform="translate(0 216)"><circle cx="20" cy="20" r="11" fill="#dddddd" stroke="#9d9d9d" stroke-width="2"/><path d="M14 20h12m-6-6v12" stroke="#757575" stroke-width="2"/></g>
    <g transform="translate(40 216)" fill="#707070"><circle cx="20" cy="13" r="7"/><path d="M16 15h8l2 17H14z"/></g>
    <g transform="translate(80 216)"><path d="M3 13h250m-250 15h250" stroke="#abb4b2" stroke-width="2"/><path d="M5 7h246m-246 28h246" stroke="#b9bcb4" stroke-width="1" stroke-dasharray="3 4"/></g>
    ${grain}
    <g transform="translate(379 278)" fill="none" stroke="#bcbcbc" stroke-width="1.1" stroke-linecap="round">
      <path d="M2 4h25v13H2zM0 18h29m-18-9 7 4 8-7"/>
      <text x="36" y="15" font-family="WenQuanYi Zen Hei" font-size="8" stroke="none" fill="#a9a9a9">사용 후 닦아요</text>
    </g>
    <path d="M42 471l28-1m7 0h9m-53-6h15" stroke="#f0f0f0" stroke-width="0.5"/>
  </svg>`;
}

const doorSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="512">
  <rect width="256" height="512" fill="white"/>
  <rect x="11" y="11" width="234" height="490" rx="6" fill="none" stroke="#e9e9e9" stroke-width="1.8"/>
  <path d="M15 494V18q0-3 4-3h218" fill="none" stroke="#fafafa" stroke-width="1.2"/>
  <path d="M31 487h13m3 0h5m150-471h15" stroke="#f5f5f5" stroke-width="0.8"/>
  <g fill="#bcbcbc" stroke="#eeeeee" stroke-width="0.65">
    <rect x="96" y="446" width="15" height="3" rx="1.5"/>
    <rect x="121" y="446" width="15" height="3" rx="1.5"/>
    <rect x="146" y="446" width="15" height="3" rx="1.5"/>
  </g>
</svg>`;

let shared;
async function commonTextures() {
  shared ??= Promise.all([
    woodTexture({ ...WOODS.oak, base: [255, 255, 255], grain: 0.038 }, { seed: 85, size: 128, marks: false }),
    paintTexture([255, 255, 255], { seed: 85, size: 128, chips: 1 }),
    drawing(doorSvg, 256, 512),
    metalTexture([255, 255, 255], { seed: 85, size: 64 }),
    drawing(atlasSvg(), 512, 512),
    fabricTexture([255, 255, 255], { seed: 85, size: 128 }),
  ]);
  return shared;
}

export async function materialsFor(short, island) {
  const look = ORIGINALS[short];
  if (!look) throw new Error(`prp085: unknown model ${short}`);
  const rgba = c => [...c, 1];
  const all = await commonTextures();
  const textures = island ? all : all.slice(0, 5);
  const materials = [
    { name: 'Original warm tan wood · fine oak grain', texture: 0, color: rgba(look.wood) },
    { name: 'Original ivory shelves and countertop', texture: 1, color: rgba(look.ivory) },
    { name: 'Original coloured doors · matte enamel', texture: 1, color: rgba(look.paint) },
    { name: 'Original door colour · fine routed edge', texture: 2, color: rgba(look.paint) },
    { name: 'Original blue-grey handles · brushed metal', texture: 3, color: rgba(look.metal) },
    { name: 'Korean kitchen organisation labels', texture: 4 },
    { name: 'Recessed joinery marks on original wood', texture: 4, color: rgba(look.wood) },
    { name: 'Stamped marks on ivory fittings', texture: 4, color: rgba(look.ivory) },
    { name: 'Ivory worktop · tiny care mark and fine mineral flecks', texture: 4, color: rgba(look.ivory) },
    { name: 'Flush screw heads and keyholes in original blue-grey metal', texture: 4, color: rgba(look.metal) },
    { name: 'Small door-stop bumpers', color: [...PALETTE.charcoal.map(v => (v / 255) ** 2.2), 1] },
    ...(island ? [{ name: 'Folded ivory cotton tea towel', texture: 5, color: rgba(look.ivory) }] : []),
  ];
  return { materials, textures, look };
}

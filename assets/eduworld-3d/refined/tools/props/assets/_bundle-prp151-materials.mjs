import { PALETTE, paintTexture, metalTexture, woodTexture, drawing } from '../../style.mjs';

// Each entry was checked independently against that original GLB's COLOR_0,
// as its three named materials use a white baseColorFactor.
const ORIGINALS = {
  'v96-police-patrol-car-001-v1': { body: [115, 152, 164], ivory: [218, 206, 175], glass: [142, 198, 210] },
  'v96-police-patrol-car-002-v1': { body: [139, 157, 101], ivory: [218, 206, 175], glass: [142, 198, 210] },
  'v96-police-patrol-car-003-v1': { body: [175, 128, 147], ivory: [218, 206, 175], glass: [142, 198, 210] },
  'v96-road-maintenance-truck-001-v1': { body: [115, 152, 164], ivory: [218, 206, 175], glass: [142, 198, 210], wood: [154, 115, 73] },
  'v96-road-maintenance-truck-002-v1': { body: [139, 157, 101], ivory: [218, 206, 175], glass: [142, 198, 210], wood: [154, 115, 73] },
  'v96-road-maintenance-truck-003-v1': { body: [175, 128, 147], ivory: [218, 206, 175], glass: [142, 198, 210], wood: [154, 115, 73] },
};
const linear = (v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const srgb = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const hex = (c) => '#' + c.map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
export const CELLS = {
  police: [0, 0, 256, 64], road: [256, 0, 256, 64],
  platePolice: [0, 64, 256, 64], plateRoad: [256, 64, 256, 64],
  arrow: [0, 128, 512, 192], caution: [0, 320, 256, 64],
  equipment: [256, 320, 256, 64], badge: [0, 384, 128, 128],
  tools: [128, 384, 128, 64], stripes: [256, 384, 256, 64],
  patrol: [128, 448, 128, 64], maintenance: [256, 448, 256, 64],
};

async function atlas() {
  const navy = hex(PALETTE.navy), ivory = hex(ORIGINALS['v96-police-patrol-car-001-v1'].ivory.map(v => srgb(v / 255)));
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${ivory}"/>
    <g font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle" fill="${navy}">
      <text x="128" y="46" font-size="45" font-weight="bold">경찰 112</text>
      <text x="384" y="42" font-size="36" font-weight="bold">도로 보수</text>
      <rect x="5" y="69" width="246" height="54" rx="7" fill="#f8f4e8" stroke="${navy}" stroke-width="3"/>
      <rect x="261" y="69" width="246" height="54" rx="7" fill="#f8f4e8" stroke="${navy}" stroke-width="3"/>
      <text x="128" y="109" font-size="34">112 가 0101</text><text x="384" y="109" font-size="34">서울 80 바 53</text>
      <rect x="0" y="128" width="512" height="192" fill="#607885"/>
      <g fill="#ead08e"><path d="M140 151 L57 207 L140 263 L155 241 L103 207 L155 173 Z"/>
        <rect x="168" y="194" width="35" height="28" rx="4"/><rect x="228" y="194" width="35" height="28" rx="4"/>
        <rect x="288" y="194" width="35" height="28" rx="4"/><rect x="348" y="194" width="35" height="28" rx="4"/>
        <rect x="408" y="194" width="35" height="28" rx="4"/></g>
      <text x="292" y="285" font-size="30" fill="#fff2c8">작업중 · 서행</text>
      <text x="128" y="363" font-size="40" font-weight="bold">천천히 안전하게</text>
      <text x="384" y="346" font-size="26">안전 장비</text><text x="384" y="374" font-size="20">잠금 확인 ✓</text>
      <path d="M64 397 L106 413 L100 465 Q89 491 64 503 Q39 491 28 465 L22 413 Z" fill="#d5b46f" stroke="${navy}" stroke-width="4"/>
      <path d="M64 419 L71 438 L91 440 L75 453 L80 474 L64 463 L48 474 L53 453 L37 440 L57 438 Z" fill="${navy}"/>
      <text x="192" y="425" font-size="30">공구함</text><text x="192" y="489" font-size="25">순찰 중</text>
      <text x="384" y="489" font-size="30">안전 점검 053</text>
    </g>
    <rect x="256" y="384" width="256" height="64" fill="#e6c482"/>
    <g stroke="#647883" stroke-width="24">${[220, 284, 348, 412, 476, 540].map(x => `<path d="M${x} 450 l48 -70"/>`).join('')}</g>
  </svg>`, 512, 512);
}

export async function materialsFor(short) {
  const original = ORIGINALS[short]; if (!original) throw Error(`Unknown prp151 asset ${short}`);
  const materials = [], ids = {};
  const add = (key, rgb, texture) => {
    const neutral = texture === 0 || texture === 1 ? PALETTE.white : null;
    ids[key] = materials.length;
    materials.push({ name: `prp151-${key}`, color: [...rgb.map((v, i) => v / 255 / (neutral ? linear(neutral[i] / 255) : 1)), 1], ...(texture === undefined ? {} : { texture }) });
  };
  add('body', original.body, 0); add('ivory', original.ivory, 0);
  add('rubber', [32, 42, 50]); add('frame', [30, 47, 58], 1);
  add('steel', [85, 104, 112], 1); add('dark', [9, 18, 32]);
  add('handle', [231, 220, 194], 1); add('red', [168, 88, 81], 0);
  add('headlight', [255, 222, 139]); add('redBeacon', [204, 39, 30], 0);
  add('blueBeacon', [23, 88, 161], 0); add('amber', [202, 157, 80]);
  ids.glass = materials.length; materials.push({ name: 'prp151-opaque-blue-glass', texture: 2 });
  ids.print = materials.length; materials.push({ name: 'prp151-shared-Korean-label-atlas', texture: 3 });
  add('cone', PALETTE.peach.map(v => linear(v / 255) * 255), 0);
  const tint = hex(original.glass.map(v => srgb(v / 255)));
  const textures = [
    await paintTexture(PALETTE.white, { size: 64, chips: 1, seed: 151 }),
    await metalTexture(PALETTE.white, { size: 64, seed: 151 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${tint}"/><path d="M-30 100 L80 -10 M10 138 L120 28" stroke="#e4f4f4" opacity=".32" stroke-width="9"/><path d="M0 121 H128" stroke="#a3c8d1" opacity=".25" stroke-width="5"/></svg>`, 128, 128),
    await atlas(),
  ];
  if (original.wood) {
    ids.wood = materials.length; materials.push({ name: 'prp151-original-warm-tan-bed', texture: 4 });
    textures.push(await woodTexture({ base: original.wood.map(v => srgb(v / 255)), grain: 0.035 }, { size: 128, seed: 151, marks: false }));
  }
  return { materials, textures, ids };
}

import { readFileSync } from 'node:fs';
import { PALETTE, WOODS, woodTexture, paintTexture, drawing } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const hex = rgb => '#' + rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const srgb = rgb => rgb.slice(0, 3).map(v => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
const rgba = rgb => [...rgb.slice(0, 3), 1];
const palette = name => rgba(PALETTE[name].map(v => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)));

// Read each individual original, including vertex colours multiplied by its material.
// The catalogue exports store the main colours in COLOR_0, not baseColorFactor.
export function originalColours(short) {
  const buffer = readFileSync(ORIGINALS + short + '.glb');
  const length = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + length).toString());
  const binary = buffer.subarray(28 + length);
  const read = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5126: 4, 5123: 2, 5121: 1 }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const at = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * bytes) + k * bytes;
      const value = a.componentType === 5126 ? binary.readFloatLE(at) : a.componentType === 5123 ? binary.readUInt16LE(at) : binary.readUInt8(at);
      return a.normalized ? value / (a.componentType === 5121 ? 255 : 65535) : value;
    }));
  };
  const groups = [];
  for (const primitive of json.meshes[0].primitives) {
    const points = read(primitive.attributes.POSITION), colours = read(primitive.attributes.COLOR_0);
    const factor = json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
    const byColour = new Map();
    points.forEach((p, i) => {
      const colour = colours[i].slice(0, 3).map((v, k) => v * factor[k]);
      const key = colour.map(v => v.toFixed(6)).join();
      const g = byColour.get(key) || { colour, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
      p.forEach((v, k) => { g.min[k] = Math.min(g.min[k], v); g.max[k] = Math.max(g.max[k], v); });
      byColour.set(key, g);
    });
    groups.push([...byColour.values()]);
  }
  const face = groups[0].find(g => g.max[1] > 1.4 && g.min[1] > 0.68);
  const wood = groups[0].find(g => g.max[1] > 1.52 && g.min[1] > 0.6 && g.min[1] < 0.68);
  const supply = groups[0].find(g => g.min[1] > 0.69 && g.max[1] < 0.73);
  const frame = groups[0].find(g => g.min[1] < 0.01)?.colour || wood.colour;
  const tyre = groups[1].find(g => g.max[1] < 0.09)?.colour;
  if (!face || !wood || !supply) throw new Error('Original colour groups not recognized: ' + short);
  return { wood: wood.colour, face: face.colour, supply: supply.colour, frame, tyre: tyre || PALETTE.charcoal.map(v => v / 255) };
}

function boardArtwork(colours, easel) {
  const bg = hex(srgb(colours.face)), ink = easel ? hex(PALETTE.navy) : hex(PALETTE.ivory);
  const secondary = easel ? hex(PALETTE.teal) : hex(PALETTE.butter);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="320">
    <rect width="512" height="320" fill="${bg}"/>
    <g font-family="WenQuanYi Zen Hei" fill="${ink}">
      <text x="${easel ? 140 : 29}" y="51" font-size="28">${easel ? '오늘의 배움' : '함께 생각해요'}</text>
      <path d="${easel ? 'M140 64 Q222 68 309 63' : 'M30 64 Q115 68 212 63'}" fill="none" stroke="${secondary}" stroke-width="3" stroke-linecap="round"/>
      <text x="${easel ? 147 : 37}" y="118" font-size="23">${easel ? '가  나  다' : '1 + 2 = 3'}</text>
      <text x="${easel ? 147 : 34}" y="279" font-size="15">${easel ? '차근차근, 즐겁게!' : '서로의 생각을 들어요'}</text>
    </g>
    <g fill="none" stroke="${secondary}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="${easel ? 198 : 361}" cy="216" r="18"/>
      <path d="${easel ? 'M242 235 L260 198 L278 235 Z M306 200 H339 V233 H306 Z' : 'M396 235 L414 198 L432 235 Z M451 200 H484 V233 H451 Z'}"/>
      <path d="${easel ? 'M148 146 Q207 150 274 145' : 'M42 146 Q101 150 168 145'}" opacity=".35" stroke-width="1.5"/>
    </g>
    <g fill="${ink}" opacity=".12"><ellipse cx="${easel ? 247 : 139}" cy="181" rx="64" ry="3"/><ellipse cx="${easel ? 239 : 131}" cy="188" rx="45" ry="2"/></g>
    <g transform="translate(${easel ? -82 : 0} 0)"><g fill="${secondary}"><circle cx="452" cy="49" r="14"/></g>
    <g fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round"><path d="M452 23 V18 M452 80 V75 M426 49 H421 M483 49 H478 M433 30 L429 26 M471 68 L475 72 M433 68 L429 72 M471 30 L475 26"/></g></g>
  </svg>`;
}

function atlasArtwork(wood) {
  const ivory = hex(PALETTE.ivory), ink = hex(PALETTE.navy), line = hex(PALETTE.sky);
  const labels = [
    [0, 0, 256, 64, '우리 반 생각 칠판', 23], [256, 0, 256, 64, '함께 배우는 시간', 23],
    [0, 64, 256, 64, '사용 후 정리해요', 23], [256, 64, 128, 64, '바퀴 잠금', 20], [384, 64, 128, 64, '접힘 주의', 20],
    [0, 128, 128, 64, '01', 34], [128, 128, 128, 64, '02', 34], [256, 128, 128, 64, '03', 34], [384, 128, 128, 64, '안전 확인', 20],
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${hex(srgb(wood))}"/>
    ${labels.map(([x,y,w,h,text,size]) => `<rect x="${x+2}" y="${y+2}" width="${w-4}" height="${h-4}" rx="9" fill="${ivory}" stroke="${line}" stroke-width="2"/><text x="${x+w/2}" y="${y+h/2+size*.36}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${ink}">${text}</text>`).join('')}
    <g stroke="${ink}" stroke-width="1.2">${Array.from({length:51}, (_,i) => `<path d="M${6+i*10} 254 V${i%5===0?232:244}"/>`).join('')}</g>
    <g font-family="sans-serif" fill="${ink}" font-size="15">${Array.from({length:11}, (_,i) => `<text x="${6+i*50}" y="224" text-anchor="middle">${i*5}</text>`).join('')}</g>
  </svg>`;
}

export async function materialsFor(row, easel) {
  const colours = originalColours(row.short);
  const textures = [
    await woodTexture({ base: srgb(colours.wood), grain: WOODS.oak.grain * .4 }, { seed: 93, size: 128, marks: true }),
    await paintTexture(srgb(colours.frame), { seed: 93, size: 128, chips: 1 }),
    await drawing(boardArtwork(colours, easel), 512, 320),
    await drawing(atlasArtwork(colours.wood), 512, 256),
  ];
  const materials = [
    { name: 'Original warm tan wood, fine grain', texture: 0 },
    { name: 'Original frame colour, matte powder coat', texture: 1 },
    { name: easel ? 'Original ivory teaching face' : 'Original green chalk face', color: rgba(colours.face) },
    { name: 'Writing on original face colour', texture: 2 },
    { name: 'Original variant supply colour', color: rgba(colours.supply) },
    { name: 'Original caster rubber', color: rgba(colours.tyre) },
    { name: 'Small brushed steel hardware', color: palette('steel') },
    { name: 'Cream felt and chalk', color: palette('ivory') },
    { name: 'Korean labels and engraved ruler', texture: 3 },
    { name: 'Recessed hardware slots', color: palette('charcoal') },
  ];
  return { materials, textures };
}

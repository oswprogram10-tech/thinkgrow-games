import { PALETTE, paintTexture, metalTexture, woodTexture, drawing } from '../../style.mjs';

// Read independently from COLOR_0 in each original GLB. All original material factors are white.
// Values below are linear; the shared neutral texture is compensated in the material factor.
export const ORIGINALS = {
  'v96-quadcopter-drone-001-v1': { body: [0.4507857859, 0.5972017646, 0.6444796920], frame: [0.3324515224, 0.4072402120, 0.4396571815], blade: [0.1169706658, 0.1844749898, 0.2269658744], rotors: 2, guards: false, cargo: false },
  'v96-quadcopter-drone-002-v1': { body: [0.5457244515, 0.6172065735, 0.3967552185], frame: [0.3324515224, 0.4072402120, 0.4396571815], blade: [0.1169706658, 0.1844749898, 0.2269658744], rotors: 2, guards: true, cargo: false, reinforced: true },
  'v96-quadcopter-drone-003-v1': { body: [0.6866853237, 0.5028864741, 0.5775804520], frame: [0.3324515224, 0.4072402120, 0.4396571815], blade: [0.1169706658, 0.1844749898, 0.2269658744], wood: [0.6038273573, 0.4507857859, 0.2874408364], ivory: [0.8549926281, 0.8069522381, 0.6866853237], rotors: 2, guards: true, cargo: true },
  'v96-helicopter-001-v1': { body: [0.4507857859, 0.5972017646, 0.6444796920], frame: [0.3324515224, 0.4072402120, 0.4396571815], blade: [0.1169706658, 0.1844749898, 0.2269658744], glass: [0.5149176717, 0.7156934738, 0.7681511641], cx: 0, cz: -0.5976229508, tail: 2, radius: 1.65, rotors: 2 },
  'v96-helicopter-002-v1': { body: [0.5457244515, 0.6172065735, 0.3967552185], frame: [0.3324515224, 0.4072402120, 0.4396571815], blade: [0.1169706658, 0.1844749898, 0.2269658744], glass: [0.5149176717, 0.7156934738, 0.7681511641], cx: 0.4380921507, cz: -0.4225354391, tail: 2.1, radius: 1.8, rotors: 3 },
  'v96-helicopter-003-v1': { body: [0.6866853237, 0.5028864741, 0.5775804520], frame: [0.3324515224, 0.4072402120, 0.4396571815], blade: [0.1169706658, 0.1844749898, 0.2269658744], glass: [0.5149176717, 0.7156934738, 0.7681511641], cx: 0, cz: -0.2838333025, tail: 2.2, radius: 1.95, rotors: 4 },
};

const linear = x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
const srgb = x => Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055));
const hex = rgb => '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join('');
const neutral = linear(PALETTE.white[0] / 255);
const factor = rgb => [...rgb.map(v => v / neutral), 1];
const color = rgb => [...rgb.map(v => linear(v / 255)), 1];

async function atlas() {
  const labels = [
    '안전 비행', '비행 점검', '에듀 항공', '탑승구',
    'DR-01', 'DR-02', 'DR-03', '회전 주의',
    'HL-01', 'HL-02', 'HL-03', '열림 →',
    '운반함', '적재 확인', 'BATTERY', 'GPS',
    '01', '02', '03', '04',
    '점검 완료', 'NO STEP', '카메라', 'LOCK',
    '＋', '−', 'AIR', '급유구',
    '←', '→', 'UP', 'EDU',
  ];
  const tiles = labels.map((text, i) => {
    const x = i % 4 * 128, y = Math.floor(i / 4) * 64;
    const warning = [7, 21].includes(i), bg = warning ? hex(PALETTE.butter) : hex(PALETTE.ivory);
    return `<g transform="translate(${x} ${y})"><rect width="128" height="64" fill="${bg}"/><rect x="5" y="6" width="118" height="52" rx="9" fill="none" stroke="${hex(PALETTE.navy)}" stroke-width="2"/><text x="64" y="41" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${text.length > 6 ? 19 : 23}" font-weight="bold" fill="${hex(PALETTE.navy)}">${text}</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${tiles}</svg>`, 512, 512);
}

export async function makeMaterials(source) {
  const glass = [0.5149176717, 0.7156934738, 0.7681511641].map(srgb);
  const textures = [
    await paintTexture(PALETTE.white, { seed: 170, size: 128, chips: 1 }),
    await metalTexture(PALETTE.white, { seed: 170, size: 128 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${hex(glass)}"/><path d="M-28 106 L82 -4 L96 -4 L-14 106Z M27 132 L137 22 L143 29 L33 139Z" fill="${hex(PALETTE.ivory)}" opacity=".17"/><path d="M0 112 Q64 124 128 112" fill="none" stroke="${hex(PALETTE.sky)}" stroke-width="2"/></svg>`, 128, 128),
    await atlas(),
  ];
  const materials = [
    { name: 'Original body paint', texture: 0, color: factor(source.body) },
    { name: 'Original blue-grey frame', texture: 1, color: factor(source.frame) },
    { name: 'Original navy propellers', texture: 0, color: factor(source.blade) },
    { name: 'Opaque original blue glazing', texture: 2 },
    { name: 'Shared Korean aviation labels', texture: 3 },
    { name: 'Recessed paint seams', texture: 0, color: factor(source.body.map(v => v * 0.65)) },
    { name: 'Rubber and camera barrel', color: color(PALETTE.charcoal) },
    { name: 'Small ivory markings', color: source.ivory ? [...source.ivory, 1] : color(PALETTE.ivory) },
    { name: 'Fasteners', texture: 1, color: color(PALETTE.steel) },
    { name: 'Navigation red', color: color(PALETTE.clay) },
    { name: 'Navigation green', color: color(PALETTE.teal) },
    { name: 'Warm warning paint', color: color(PALETTE.butter) },
  ];
  if (source.wood) {
    textures.push(await woodTexture({ base: source.wood.map(srgb), grain: 0.035 }, { seed: 170, size: 128, marks: false }));
    materials.push({ name: 'Original warm timber cargo floor', texture: 4 });
  }
  return { materials, textures };
}

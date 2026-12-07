import { PALETTE, paintTexture, metalTexture, woodTexture, drawing } from '../../style.mjs';

export const ATLAS = {
  glass: [0, 0, 128, 128], route: [128, 0, 384, 64], destination: [128, 64, 384, 64],
  accessible: [0, 128, 64, 64], caution: [64, 128, 192, 48], freight: [256, 128, 256, 80],
  water: [0, 208, 256, 80], grain: [256, 208, 256, 80], inspection: [0, 288, 192, 64],
  hazard: [192, 288, 320, 32], bolt: [192, 320, 32, 32],
  number1: [224, 320, 96, 32], number2: [320, 320, 96, 32], number3: [416, 320, 96, 32],
  wheel: [0, 352, 128, 128], tread: [192, 352, 128, 32], vent: [128, 384, 128, 128], panel: [256, 384, 256, 128],
};

const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, hex(v)]));
const text = (x, y, label, size, fill = C.charcoal, weight = 'normal') =>
  `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${size}" font-weight="${weight}" text-anchor="middle" fill="${fill}">${label}</text>`;

async function atlas() {
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><defs>
    <linearGradient id="glass" x2="0.15" y2="1"><stop stop-color="#ffffff"/><stop offset="1" stop-color="#f2f5f5"/></linearGradient>
    <clipPath id="hazard"><rect x="192" y="288" width="320" height="32"/></clipPath>
    </defs><rect width="512" height="512" fill="${C.ivory}"/>
    <rect width="128" height="128" fill="url(#glass)"/><path d="M9 128L68 0H89L30 128M99 128L128 62V89L111 128" fill="#ffffff"/>
    <path d="M8 9H120M8 118H120" stroke="#e9eeee" stroke-width="2"/>
    <rect x="130" y="2" width="380" height="60" rx="9" fill="${C.charcoal}"/>
    ${text(320, 43, '01  배움역 ↔ 숲공원', 28, C.butter, 'bold')}
    <rect x="130" y="66" width="380" height="60" rx="8" fill="${C.charcoal}"/>
    ${text(320, 105, '배움마을 트램', 30, C.ivory, 'bold')}
    <rect x="2" y="130" width="60" height="60" rx="12" fill="${C.navy}"/>
    <circle cx="29" cy="141" r="5" fill="${C.ivory}"/><path d="M29 151V165H42L49 178M30 155H42M25 161A12 12 0 1 0 39 178" fill="none" stroke="${C.ivory}" stroke-width="5" stroke-linecap="round"/>
    <rect x="66" y="130" width="188" height="44" rx="6" fill="${C.butter}"/>${text(160, 160, '발 빠짐 주의', 24)}
    <rect x="258" y="130" width="252" height="76" rx="6" fill="${C.ivory}" stroke="${C.navy}" stroke-width="2"/>
    ${text(384, 165, '배움철도', 30, C.navy, 'bold')}${text(384, 191, '화물 01 · 적재 20 t', 17)}
    <rect x="2" y="210" width="252" height="76" rx="7" fill="${C.ivory}" stroke="${C.navy}" stroke-width="2"/>
    ${text(128, 245, '생활용수', 31, C.navy, 'bold')}${text(128, 272, '물 운반 전용 · 20 000 L', 16)}
    <rect x="258" y="210" width="252" height="76" rx="7" fill="${C.ivory}" stroke="${C.navy}" stroke-width="2"/>
    ${text(384, 245, '곡물 운반', 31, C.navy, 'bold')}${text(384, 272, '건조 유지 · 최대 24 t', 17)}
    <rect x="2" y="290" width="188" height="60" rx="5" fill="${C.ivory}" stroke="${C.sage}" stroke-width="3"/>
    ${text(96, 316, '정기점검 완료', 21, C.navy, 'bold')}${text(96, 338, '2026.12   ✓', 17)}
    <rect x="192" y="288" width="320" height="32" fill="${C.butter}"/><g clip-path="url(#hazard)">`;
  for (let x = 176; x < 536; x += 40) svg += `<path d="M${x} 320l32-32h18l-32 32z" fill="${C.charcoal}"/>`;
  svg += `</g><rect x="192" y="320" width="32" height="32" fill="#ffffff"/><path d="M208 324l10 6v12l-10 6-10-6v-12z" fill="#d4d5d3" stroke="#848b8c" stroke-width="1.5"/><path d="M203 340l10-10" stroke="#697479" stroke-width="2"/>
    <rect x="224" y="320" width="288" height="32" fill="${C.charcoal}"/>
    ${text(272, 344, 'TG 01', 22, C.ivory)}${text(368, 344, 'TG 02', 22, C.ivory)}${text(464, 344, 'TG 03', 22, C.ivory)}
    <rect x="0" y="352" width="128" height="128" fill="#ffffff"/><circle cx="64" cy="416" r="61" fill="#ffffff" stroke="#a8aca7" stroke-width="4"/>`;
  for (let i = 0; i < 5; i++) svg += `<path d="M58 395L51 368Q64 361 77 368L70 395Z" fill="#465a60" transform="rotate(${i * 72} 64 416)"/>`;
  svg += `<circle cx="64" cy="416" r="14" fill="#a1aaa5"/><circle cx="64" cy="416" r="7" fill="#e5e8e0"/><path d="M60 420l8-8" stroke="#6e7b7c" stroke-width="2"/>
    <rect x="192" y="352" width="128" height="32" rx="3" fill="${C.steel}"/>`;
  for (let x = 199; x < 315; x += 12) svg += `<path d="M${x} 360l5 8-5 8" fill="none" stroke="${C.charcoal}" stroke-width="2"/>`;
  svg += '<rect x="128" y="384" width="128" height="128" rx="7" fill="#ffffff" stroke="#e4e7e5" stroke-width="3"/>';
  for (let y = 403; y <= 489; y += 14) svg += `<path d="M142 ${y}H242" stroke="#9ea8a9" stroke-width="5" stroke-linecap="round"/><path d="M143 ${y + 3}H241" stroke="#d5dad8" stroke-width="2"/>`;
  svg += '<rect x="256" y="384" width="256" height="128" rx="9" fill="#ffffff" stroke="#c7cfce" stroke-width="3"/><path d="M265 399H503M265 501H503" stroke="#edf0ed" stroke-width="2"/>';
  for (const x of [267, 501]) for (const y of [396, 500]) svg += `<circle cx="${x}" cy="${y}" r="3" fill="#9ba6a5"/><path d="M${x - 1} ${y + 1}l2-2" stroke="#6f7c7e"/>`;
  svg += '</svg>';
  return drawing(svg, 512, 512);
}

export async function railwayTextures(withWood = false) {
  // Neutral surface recipes are identical in all six GLBs; their measured original colors tint the materials.
  const textures = [
    await paintTexture([255, 255, 255], { size: 128, seed: 155, chips: 1 }),
    await metalTexture([255, 255, 255], { size: 64, seed: 155 }),
    await atlas(),
  ];
  if (withWood) textures.push(await woodTexture({ base: [255, 255, 255], grain: 0.045 }, { size: 128, seed: 155, marks: false }));
  return textures;
}

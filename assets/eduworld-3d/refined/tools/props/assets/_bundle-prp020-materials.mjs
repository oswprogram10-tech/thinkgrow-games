import { PALETTE as P, WOODS, paintTexture, metalTexture, concreteTexture, woodTexture, drawing } from '../../style.mjs';
import { decal } from '../../kit.mjs';

export const M = { floor: 0, teal: 1, ivory: 2, steel: 3, ink: 4, mint: 5, butter: 6, clay: 7, navy: 8, sage: 9, brass: 10, sky: 11, peach: 12, print: 13, wood: 14, sand: 15, cream: 16, joint: 17 };
const hex = c => '#' + c.map(x => x.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const tint = (a, b = P.ivory) => [...a.map((v, i) => linear(v / 255) / linear(b[i] / 255)), 1];

// One opaque print atlas is shared, byte for byte, by all six transport facilities.
export const CELLS = {
  exit: [0, 0, 256, 64], door: [256, 0, 128, 64], alarm: [384, 0, 128, 64],
  pump: [0, 64, 256, 64], voltage: [256, 64, 128, 64], ballast: [384, 64, 128, 64],
  collector: [0, 128, 256, 64], light1: [256, 128, 128, 64], light2: [384, 128, 128, 64],
  light3: [0, 192, 128, 64], crate: [128, 192, 128, 64],
  washScreen: [256, 192, 128, 128], runwayScreen: [384, 192, 128, 128],
  controls: [0, 256, 128, 128], wash: [128, 256, 128, 64],
  inspection: [128, 320, 128, 64], vent: [256, 320, 128, 64], carton: [384, 320, 128, 64],
  gauge: [0, 384, 64, 64], hazard: [64, 384, 192, 32], bay: [64, 416, 192, 32],
  route: [256, 384, 256, 64], number: [384, 448, 128, 64],
  water: [0, 448, 256, 64], keyboard: [256, 448, 128, 64],
};

function atlasSvg() {
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${C.ivory}"/>`];
  const text = (x, y, t, size = 20, fill = C.navy, anchor = 'middle') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" font-weight="bold" text-anchor="${anchor}" fill="${fill}">${t}</text>`;
  const cell = (name, body, fill = C.ivory) => {
    const [x, y, w, h] = CELLS[name];
    out.push(`<g transform="translate(${x},${y})"><rect width="${w}" height="${h}" fill="${fill}"/>${body}</g>`);
  };
  const tag = (name, title, small, bg = C.ivory, fg = C.navy, size = 22) => {
    const [, , w, h] = CELLS[name];
    cell(name, `<rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="6" fill="none" stroke="${fg}" stroke-width="2"/>` + text(w / 2, 28, title, size, fg) + text(w / 2, 49, small, 13, fg), bg);
  };
  cell('exit', `<rect x="6" y="6" width="244" height="52" rx="7" fill="none" stroke="${C.ivory}" stroke-width="2"/><path d="M13 49V16h16v33" stroke="${C.ivory}" fill="none" stroke-width="3"/><circle cx="43" cy="17" r="4" fill="${C.ivory}"/><path d="m40 25-8 9h-9m16-9 10 7h9M39 30l8 10-5 10m-4-17-9 13h-9" stroke="${C.ivory}" fill="none" stroke-width="4" stroke-linecap="round"/>` + text(156, 29, '피난 연결통로', 23, C.ivory) + text(156, 49, '안전하게 이동해요', 13, C.ivory), C.teal);
  tag('door', '피난문', '밀어주세요');
  tag('alarm', '비상벨', '도움이 필요할 때', C.peach, C.charcoal, 24);
  tag('pump', '배수 펌프', 'P-01  ·  수위 자동 조절', C.teal, C.ivory, 29);
  cell('voltage', `<path d="M18 7 38 42H2Z" fill="${C.navy}"/><path d="m21 13-9 15h8l-4 10 13-17h-9Z" fill="${C.butter}"/>` + text(81, 29, '고전압', 22) + text(64, 53, '전원 공급 · 01', 15), C.butter);
  tag('ballast', '세척 자갈', '분류 · 정리 보관', C.cream, C.navy, 22);
  tag('collector', '충전 레일', '01 · 정위치 확인', C.navy, C.ivory, 29);
  tag('light1', '유도등 01', '정상 · 자동');
  tag('light2', '활주로 02', '정상 · 자동');
  tag('light3', '예비등 03', '대기 · 자동');
  tag('crate', '세척 완료', '자갈 · 20 kg', C.ivory, C.navy, 21);
  tag('wash', '세척 관리', '깨끗한 자갈 보관', C.mint, C.navy, 22);
  tag('inspection', '✓ 점검 완료', '2026.12 · 설비팀', C.ivory, C.teal, 20);
  cell('washScreen', text(64, 21, '세척 관리', 17, C.ivory) + `<path d="M15 33h98v42H15Z" fill="none" stroke="${C.sky}" stroke-width="2"/><path d="M16 64h22V49h20v15h22V43h32" fill="none" stroke="${C.mint}" stroke-width="3"/><circle cx="24" cy="96" r="7" fill="${C.mint}"/>` + text(77, 100, '정상 운전', 15, C.ivory) + text(64, 120, 'AUTO  08:30', 12, C.sky), C.navy);
  cell('runwayScreen', text(64, 20, '등화 점검', 17, C.ivory) + `<rect x="48" y="31" width="31" height="68" rx="4" fill="${C.steel}"/><path d="M63 36v59" stroke="${C.ivory}" stroke-width="3" stroke-dasharray="7 5"/>${[38, 56, 74, 92].map(y => `<circle cx="38" cy="${y}" r="3" fill="${C.butter}"/><circle cx="89" cy="${y}" r="3" fill="${C.mint}"/>`).join('')}` + text(64, 118, 'AUTO · OK', 14, C.ivory), C.navy);
  cell('controls', text(64, 22, '자동 / 수동', 17) + `<rect x="10" y="32" width="108" height="37" rx="5" fill="${C.navy}"/><path d="M19 58h17V43h18v15h17V43h17v15h20" stroke="${C.mint}" stroke-width="3" fill="none"/>${[27, 64, 101].map((x, i) => `<circle cx="${x}" cy="89" r="9" fill="${[C.teal, C.butter, C.clay][i]}"/>`).join('')}` + text(64, 119, '설비 제어', 17));
  cell('vent', Array.from({ length: 6 }, (_, i) => `<rect x="8" y="${6 + i * 9}" width="112" height="4" rx="2" fill="${C.charcoal}"/><path d="M9 ${11 + i * 9}h110" stroke="${C.sky}" stroke-width="1"/>`).join(''), C.navy);
  cell('carton', `<path d="M0 8h128M0 55h128M64 0v64" stroke="${C.brass}" stroke-width="3"/><path d="M22 41V21m-6 6 6-7 6 7m11 14V21m-6 6 6-7 6 7" fill="none" stroke="${C.navy}" stroke-width="3"/>` + text(90, 39, '20', 24), C.sand);
  cell('gauge', `<circle cx="32" cy="32" r="29" fill="${C.ivory}" stroke="${C.navy}" stroke-width="3"/>${Array.from({ length: 9 }, (_, i) => { const a = (i / 8 * 270 - 225) * Math.PI / 180; return `<path d="M${32 + Math.cos(a) * 21} ${32 + Math.sin(a) * 21}l${Math.cos(a) * 4} ${Math.sin(a) * 4}" stroke="${C.navy}" stroke-width="2"/>`; }).join('')}<path d="M32 32 45 18" stroke="${C.clay}" stroke-width="3"/><circle cx="32" cy="32" r="3" fill="${C.navy}"/>` + text(32, 48, 'V', 12));
  cell('hazard', Array.from({ length: 12 }, (_, i) => `<path d="m${i * 24 - 30} 32 26-32h12l-26 32Z" fill="${C.navy}"/>`).join(''), C.butter);
  cell('bay', `<rect x="6" y="5" width="29" height="21" rx="4" fill="none" stroke="${C.navy}" stroke-width="2"/><path d="M10 10h21M10 19h21m-18 7v3m15-3v3" stroke="${C.navy}" stroke-width="2"/><path d="m19 11-4 7h5l-2 6 8-10h-6l3-3" fill="${C.navy}"/>` + text(113, 23, '충전 위치', 20), C.butter);
  cell('route', `<path d="M17 43h39V23h15L48 4 25 23h15v20Z" fill="${C.ivory}"/>` + text(161, 39, '피난 통로', 27, C.ivory), C.teal);
  cell('water', `<path d="M0 14q21-14 42 0t42 0 42 0 42 0 42 0 46 0M-15 39q22-12 44 0t44 0 44 0 44 0 44 0 44 0" fill="none" stroke="${C.mint}" stroke-width="3"/><path d="M25 56h35m92-29h40m37 26h19" stroke="${C.ivory}" stroke-width="2"/>`, C.teal);
  cell('keyboard', Array.from({ length: 4 }, (_, y) => Array.from({ length: 11 }, (_, x) => `<rect x="${5 + x * 11}" y="${5 + y * 13}" width="8" height="9" rx="1" fill="${C.ivory}"/>`).join('')).join('') + `<rect x="35" y="46" width="54" height="10" rx="2" fill="${C.ivory}"/>`, C.navy);
  cell('number', text(64, 23, '설비 01', 20) + Array.from({ length: 23 }, (_, i) => `<path d="M${12 + i * 4.5} 32v19" stroke="${C.navy}" stroke-width="${i % 3 === 0 ? 3 : 1}"/>`).join(''));
  out.push('</svg>');
  return out.join('');
}

export function stamp(name, x, y, z, w, h, facing = '+z') {
  const [u, v, tw, th] = CELLS[name], part = decal(M.print, x, y, z, w, h, facing);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (u + 0.6 + part.uvs[i] * (tw - 1.2)) / 512;
    part.uvs[i + 1] = (v + 0.6 + part.uvs[i + 1] * (th - 1.2)) / 512;
  }
  return part;
}

export async function bundleMaterials() {
  return {
    materials: [
      { name: 'Sand concrete paving', texture: 0 }, { name: 'Teal powder coat', texture: 1 },
      { name: 'Ivory enamel', texture: 2 }, { name: 'Brushed fittings', texture: 3 },
      { name: 'Rubber and recesses', texture: 2, color: tint(P.charcoal) },
      ...['mint', 'butter', 'clay', 'navy', 'sage'].map(k => ({ name: k + ' enamel', texture: 2, color: tint(P[k]) })),
      { name: 'Brass contact metal', texture: 3, color: tint(P.brass, P.steel) },
      ...['sky', 'peach'].map(k => ({ name: k + ' enamel', texture: 2, color: tint(P[k]) })),
      { name: 'Korean facility print atlas', texture: 4 }, { name: 'Ochre oak storage crates', texture: 5, color: tint(P.brass, WOODS.oak.base) },
      { name: 'Sand painted masonry', texture: 2, color: tint(P.sand) },
      { name: 'Cream enamel', texture: 2, color: tint(P.cream) },
      { name: 'Recessed paving joints', texture: 0, color: tint(P.warmGrey, P.sand) },
    ],
    textures: [
      await concreteTexture(P.sand, { size: 128, joint: 0, seed: 2020 }),
      await paintTexture(P.teal, { size: 128, seed: 2021, chips: 0.998, under: P.sky }),
      await paintTexture(P.ivory, { size: 128, seed: 2022, chips: 0.999, under: P.sand }),
      await metalTexture(P.steel, { size: 128, seed: 2023 }),
      await drawing(atlasSvg(), 512, 512),
      await woodTexture('oak', { size: 128, seed: 2024 }),
    ],
    bake: { strength: 0.43, far: 0.28 },
  };
}

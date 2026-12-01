import { PALETTE as P, paintTexture, metalTexture, concreteTexture, drawing } from '../../style.mjs';

export const M = {
  teal: 0, cream: 1, mint: 2, steel: 3, concrete: 4, rubber: 5,
  butter: 6, clay: 7, navy: 8, ivory: 9, print: 10, sky: 11,
};

export const TAG = {
  slide: 0, queue: 1, intake: 2, filter: 3, drain: 4, gate: 5,
  pto: 6, pressure: 7, heli: 8, careful: 9, mooring: 10, berth: 11,
  one: 12, two: 13, three: 14, stop: 15, dial: 16, control: 17,
  flow: 18, hazard: 19, service: 20, power: 21, deck: 22, grip: 23,
  rescue: 24, lock: 25, test: 26, vacuum: 27, mesh: 28, rubber: 29,
  serial: 30, hose: 31,
};

const hex = (c) => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const rgb = c => [...c.map(v => v / 255), 1];

async function atlas() {
  const words = [
    ['해상대피', 'SLIDE 01'], ['차례차례', '손잡이를 잡아요'],
    ['해수 취수', 'INTAKE 02'], ['필터 점검', '깨끗한 바닷물'],
    ['해안 배수', 'DRAIN 03'], ['수문 제어', '천천히 열어요'],
    ['파력 시험', 'PTO 04'], ['압력 확인', '시험 전 점검'],
    ['생존 훈련', 'HELIDECK 05'], ['미끄럼 주의', '천천히 걸어요'],
    ['자동 계류', 'MOORING 06'], ['접안 확인', '흡착 중 접근 주의'],
    ['01', '취수'], ['02', '순환'], ['03', '배수'], ['비상 정지', 'STOP'],
    null, null, null, null, ['점검 완료', '2026 · 12'], ['전원', '운전 · 대기'],
    ['안전 구역', 'HELIDECK'], null, ['구명 장비', '함께 연습해요'],
    ['잠금 확인', 'LOCK'], ['시험 운전', 'READY'], ['흡착 압력', 'VACUUM'],
    null, null, ['해양 훈련', 'MF / 031'], ['유압 호스', 'HYDRAULIC'],
  ];
  let body = `<rect width="512" height="512" fill="${C.cream}"/>`;
  for (let i = 0; i < 32; i++) {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 64;
    let cell = '';
    if (words[i]) {
      const [a, b] = words[i], caution = [9, 15, 25].includes(i);
      cell = `<rect x="2" y="2" width="124" height="60" rx="7" fill="${caution ? C.butter : C.ivory}" stroke="${C.teal}" stroke-width="2"/>
        <rect x="7" y="9" width="4" height="45" rx="2" fill="${caution ? C.clay : C.teal}"/>
        <text x="68" y="29" text-anchor="middle" font-size="${a.length > 5 ? 17 : 20}" font-weight="bold" fill="${C.navy}">${a}</text>
        <text x="68" y="48" text-anchor="middle" font-size="${b.length > 12 ? 9 : 11}" fill="${C.navy}">${b}</text>`;
    } else if (i === TAG.dial) {
      cell = `<rect width="128" height="64" fill="${C.cream}"/><circle cx="64" cy="32" r="29" fill="${C.ivory}" stroke="${C.navy}" stroke-width="2"/>
        <path d="M43 39 A23 23 0 1 1 86 39" fill="none" stroke="${C.teal}" stroke-width="5"/>
        <path d="M64 32L77 17" stroke="${C.clay}" stroke-width="3"/><circle cx="64" cy="32" r="3" fill="${C.navy}"/>
        <text x="64" y="49" text-anchor="middle" font-size="9" fill="${C.navy}">MPa</text>`;
      for (let t = 0; t < 9; t++) {
        const a = (140 + t * 32) * Math.PI / 180;
        cell += `<path d="M${64 + Math.cos(a) * 22} ${32 + Math.sin(a) * 22}L${64 + Math.cos(a) * 26} ${32 + Math.sin(a) * 26}" stroke="${C.navy}" stroke-width="1.4"/>`;
      }
    } else if (i === TAG.control) {
      cell = `<rect width="128" height="64" fill="${C.navy}"/><rect x="6" y="5" width="72" height="36" rx="3" fill="${C.mint}"/>
        <text x="42" y="21" text-anchor="middle" font-size="11" fill="${C.navy}">정상 운전</text><text x="42" y="35" text-anchor="middle" font-size="13" fill="${C.navy}">0.82</text>
        <circle cx="96" cy="16" r="6" fill="${C.mint}"/><circle cx="115" cy="16" r="6" fill="${C.butter}"/>
        <text x="99" y="36" text-anchor="middle" font-size="10" fill="${C.cream}">운전</text>
        <path d="M9 51H73" stroke="${C.steel}" stroke-width="3"/><circle cx="98" cy="51" r="7" fill="${C.clay}"/>`;
    } else if (i === TAG.flow) {
      cell = `<rect width="128" height="64" fill="${C.cream}"/><path d="M18 32H105M88 16L106 32L88 48" stroke="${C.teal}" stroke-width="9" fill="none" stroke-linecap="round"/>`;
    } else if (i === TAG.hazard) {
      cell = `<rect width="128" height="64" fill="${C.butter}"/>`;
      for (let n = -2; n < 9; n++) cell += `<path d="M${n * 25} 64l42 -64h12l-42 64z" fill="${C.navy}"/>`;
    } else if (i === TAG.grip) {
      cell = `<rect width="128" height="64" fill="${C.navy}"/>`;
      for (let n = 0; n < 7; n++) cell += `<path d="M6 ${5 + 9 * n}H122" stroke="${C.steel}" stroke-width="2"/>`;
    } else if (i === TAG.mesh) {
      cell = `<rect width="128" height="64" fill="${C.teal}"/>`;
      for (let n = 0; n < 16; n++) for (let k = 0; k < 7; k++) cell += `<circle cx="${4 + 8 * n}" cy="${6 + 8 * k}" r="1.3" fill="${C.navy}"/>`;
    } else if (i === TAG.rubber) {
      cell = `<rect width="128" height="64" fill="${C.teal}"/><rect x="6" y="5" width="116" height="54" rx="10" fill="${C.mint}"/>`;
      for (let n = 0; n < 6; n++) cell += `<path d="M${19 + n * 18} 13v38" stroke="${C.teal}" stroke-width="2"/>`;
    }
    body += `<svg x="${x}" y="${y}" width="128" height="64" viewBox="0 0 128 64">${cell}</svg>`;
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" font-family="Noto Sans CJK KR,WenQuanYi Zen Hei,sans-serif">${body}</svg>`, 512, 512);
}

export async function surfaces() {
  return {
    materials: [
      { name: 'Marine teal enamel', texture: 0, color: rgb(P.navy) },
      { name: 'Warm cream enamel', texture: 1 },
      { name: 'Mint filter and seals', texture: 2, color: rgb(P.teal) },
      { name: 'Brushed marine steel', texture: 3 },
      { name: 'Warm cast concrete', texture: 4, color: rgb(P.sand) },
      { name: 'Matte rubber', color: rgb(P.charcoal) },
      { name: 'Safety ochre paint', texture: 1, color: rgb(P.brass) },
      { name: 'Warm coral controls', texture: 1, color: rgb(P.clay) },
      { name: 'Navy inset', color: rgb(P.navy) },
      { name: 'Ivory markings', color: rgb(P.ivory) },
      { name: 'Shared Korean equipment atlas', texture: 5 },
      { name: 'Sky service panels', texture: 2, color: rgb(P.sky) },
    ],
    textures: [
      await paintTexture(P.teal, { size: 128, seed: 3101, chips: 0.997, under: P.steel }),
      await paintTexture(P.cream, { size: 128, seed: 3102, chips: 0.997, under: P.steel }),
      await paintTexture(P.mint, { size: 128, seed: 3103, chips: 0.998, under: P.teal }),
      await metalTexture(P.steel, { size: 128, seed: 3104 }),
      await concreteTexture(P.sand, { size: 128, seed: 3105 }),
      await atlas(),
    ],
  };
}

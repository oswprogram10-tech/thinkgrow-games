import { drawing, tileTexture, woodTexture, PALETTE } from '../../style.mjs';

const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const p = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, hex(v)]));
const font = 'WenQuanYi Zen Hei';
let cached;

// The same four small images are embedded in every member of this bundle.
export async function bundleTextures() {
  if (!cached) cached = Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['예방접종 전용센터', '예방접종 · 예진 · 백신 상담', p.teal, p.ivory],
        ['보건소 건강증진동', '건강상담 · 운동 · 영양 관리', p.navy, p.ivory],
        ['보건지소', '우리 동네 가까운 건강 주치의', p.sage, p.navy],
        ['공중보건 검사소', '검체 접수 · 공중보건 검사', p.teal, p.ivory],
      ].map(([name, sub, bg, fg], i) => `<g transform="translate(0 ${i * 64})">
        <rect width="512" height="64" fill="${bg}"/>
        <rect x="3" y="3" width="506" height="58" rx="6" fill="none" stroke="${p.ivory}" stroke-width="2"/>
        <rect x="14" y="10" width="45" height="44" rx="8" fill="${p.ivory}"/>
        <path d="M31 18h11v10h10v11H42v10H31V39H21V28h10z" fill="${p.clay}"/>
        <text x="282" y="32" text-anchor="middle" font-family="${font}" font-size="29" font-weight="bold" fill="${fg}">${name}</text>
        <text x="282" y="51" text-anchor="middle" font-family="${font}" font-size="12" fill="${fg}">${sub}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      ${[
        ['업무중', '어서오세요'], ['접수', '09:00–18:00'], ['2–8°C', '백신 보관'], ['검체', '검사 접수'],
        ['건강', '손 씻기'], ['진료', '건강 상담'], ['재활용', '분리 배출'], ['소모품', '의료 용품'],
        ['12-5', '예방접종'], ['12-6', '건강증진'], ['12-7', '보건지소'], ['12-8', '보건검사'],
        ['상담', '예약 안내'], ['예진', '진료 안내'], ['screen', ''], ['건강 수칙', '함께 지켜요'],
      ].map(([a, b], i) => {
        const x = (i % 4) * 64, y = Math.floor(i / 4) * 64;
        if (a === 'screen') return `<g transform="translate(${x} ${y})"><rect width="64" height="64" fill="${p.navy}"/><path d="M3 14H61M3 29H61M3 44H61M3 59H61M14 3V61M29 3V61M44 3V61M59 3V61" stroke="${p.teal}" stroke-width=".5"/><path d="M3 37h12l4-7 5 17 7-28 5 18h25" fill="none" stroke="${p.mint}" stroke-width="2"/><text x="6" y="13" font-family="${font}" font-size="8" fill="${p.ivory}">72 bpm</text></g>`;
        return `<g transform="translate(${x} ${y})"><rect width="64" height="64" fill="${i >= 8 && i <= 11 ? p.navy : p.ivory}"/><rect x="3" y="3" width="58" height="58" rx="5" stroke="${p.teal}" stroke-width="2" fill="none"/><text x="32" y="29" text-anchor="middle" font-family="${font}" font-size="${a.length > 4 ? 12 : 17}" font-weight="bold" fill="${i >= 8 && i <= 11 ? p.ivory : p.navy}">${a}</text><text x="32" y="48" text-anchor="middle" font-family="${font}" font-size="9" fill="${i >= 8 && i <= 11 ? p.mint : p.navy}">${b}</text></g>`;
      }).join('')}
    </svg>`, 256, 256),
    tileTexture(PALETTE.ivory, { count: 4, grout: PALETTE.sand, size: 128, seed: 530 }),
    woodTexture('birch', { size: 128, marks: false, seed: 531 }),
  ]);
  return cached;
}

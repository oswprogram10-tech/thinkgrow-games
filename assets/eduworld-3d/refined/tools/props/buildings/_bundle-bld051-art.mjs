// One shared sign atlas, one shared label atlas, and two small material textures.
import { PALETTE as P, drawing, concreteTexture, woodTexture } from '../../style.mjs';

const css = c => `rgb(${c.join(',')})`;
let cache;

export async function transportTextures() {
  if (cache) return cache;
  const names = ['삭도 케이블 정비동', '삭도 캐빈 보관고', '모노레일 분기기 점검소', '산악철도 제동시험 지원동'];
  const captions = ['케이블 점검 · 정성껏 관리합니다', '캐빈 보관 · 안전한 내일을 준비해요', '선로 점검 · 정확한 분기', '제동 시험 · 안전 운행'];
  const accents = [P.teal, P.navy, P.teal, P.clay];
  const signs = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${names.map((name, i) => `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" fill="${css(accents[i])}"/><rect x="4" y="4" width="504" height="56" rx="6" fill="none" stroke="${css(P.ivory)}" stroke-width="2"/><text x="256" y="34" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i === 3 ? 30 : 33}" fill="${css(P.ivory)}">${name}</text><text x="256" y="53" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="${css(P.ivory)}">${captions[i]}</text></g>`).join('')}</svg>`, 512, 256);

  const texts = ['51-1', '51-2', '51-3', '51-4', '운영중', '분리수거', '정비중', '안전제일'];
  const icon = i => {
    if (i < 8) return `<rect x="3" y="5" width="58" height="54" rx="5" fill="${css(i < 4 ? P.navy : P.ivory)}" stroke="${css(P.teal)}" stroke-width="2"/><text x="32" y="38" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i < 4 ? 18 : 13}" fill="${css(i < 4 ? P.ivory : P.navy)}">${texts[i]}</text>`;
    if (i < 12) {
      const plot = [
        'M8 40 Q14 17 20 37 T32 34 T44 30 T56 27',
        'M10 44 V28 H20 V44 M26 44 V22 H36 V44 M42 44 V16 H52 V44',
        'M15 50 V15 M47 50 V15 M16 40 L46 19 M16 30 L46 48',
        'M11 45 A23 23 0 1 1 53 45 M32 34 L44 19',
      ][i - 8];
      return `<rect x="2" y="2" width="60" height="60" rx="4" fill="${css(P.navy)}"/><path d="M8 12 H56 M8 50 H56" stroke="${css(P.sky)}" stroke-width="1"/><path d="${plot}" fill="none" stroke="${css(i === 11 ? P.butter : P.mint)}" stroke-width="3"/><text x="32" y="60" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="8" fill="${css(P.ivory)}">${['장력 확인', '보관 현황', '분기 확인', '제동 압력'][i - 8]}</text><circle cx="53" cy="7" r="2" fill="${css(P.butter)}"/>`;
    }
    const paths = [
      `<path d="M8 18 H56 M12 26 H52 M16 34 H48" stroke="${css(P.teal)}" stroke-width="4"/><circle cx="32" cy="46" r="11" fill="none" stroke="${css(P.navy)}" stroke-width="3"/><path d="M25 46 H39 M32 39 V53" stroke="${css(P.navy)}" stroke-width="2"/>`,
      `<path d="M8 13 H56 M32 13 V22" stroke="${css(P.navy)}" stroke-width="3"/><rect x="15" y="24" width="34" height="28" rx="8" fill="${css(P.sky)}" stroke="${css(P.navy)}" stroke-width="3"/><path d="M32 26 V47 M18 43 H46" stroke="${css(P.ivory)}" stroke-width="3"/>`,
      `<path d="M14 56 V8 M23 56 V8 M42 56 V42 L24 12 M51 56 V39 L33 8" fill="none" stroke="${css(P.navy)}" stroke-width="3"/><path d="M9 20 H29 M9 32 H36 M9 44 H54" stroke="${css(P.clay)}" stroke-width="3"/>`,
      `<circle cx="32" cy="32" r="20" fill="none" stroke="${css(P.navy)}" stroke-width="4"/><circle cx="32" cy="32" r="6" fill="${css(P.clay)}"/><path d="M12 13 L6 24 V41 L12 51 M52 13 L58 24 V41 L52 51 M32 12 V26 M32 38 V52 M12 32 H26 M38 32 H52" fill="none" stroke="${css(P.teal)}" stroke-width="4"/>`,
    ];
    return `<rect x="2" y="2" width="60" height="60" rx="5" fill="${css(P.ivory)}" stroke="${css(P.teal)}" stroke-width="2"/>${paths[i - 12]}`;
  };
  const labels = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${css(P.ivory)}"/>${Array.from({ length: 16 }, (_, i) => `<g transform="translate(${i % 4 * 64} ${Math.floor(i / 4) * 64})">${icon(i)}</g>`).join('')}</svg>`, 256, 256);
  cache = [signs, labels, await concreteTexture(P.sand, { size: 128, seed: 151 }), await woodTexture('oak', { size: 128, marks: false })];
  return cache;
}

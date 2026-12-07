import { PALETTE as P, drawing, woodTexture, roofTexture, brickTexture } from '../../style.mjs';

const text = (x, y, size, value, fill = '#fff0cc') => `<text x="${x}" y="${y}" font-size="${size}" font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${fill}">${value}</text>`;
const cup = '<path d="M24 51h63l-6 42H31Z" fill="#fff0cc"/><path d="M85 56h14v24H84M41 40V22m21 18V19" fill="none" stroke="#fff0cc" stroke-width="5" stroke-linecap="round"/>';
let shared;
export function bundleTextures() {
  return shared ??= makeTextures();
}

async function makeTextures() {
  const brand = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    ${[false, true].map((italian, i) => `<g transform="translate(0 ${i * 128})"><rect width="512" height="128" fill="${italian ? '#3d6c58' : '#356951'}"/><rect x="4" y="4" width="504" height="120" rx="4" fill="none" stroke="#e4c78d" stroke-width="3"/>${cup}<path d="M112 18v91" stroke="#d7bf89" stroke-width="2"/><g font-weight="bold">${text(307, 61, italian ? 47 : 54, italian ? '이탈리아요리점' : '일본요리점')}</g>${text(308, 99, 23, italian ? '파스타 · 피자 · 와인' : '초밥 · 덮밥 · 정식')}</g>`).join('')}
    </svg>`, 512, 256);
  const labels = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f5e7c3"/>
    <rect x="3" y="3" width="122" height="58" rx="4" fill="#356951"/>${text(64, 29, 23, '영업중')}${text(64, 51, 13, '11:00–21:00')}
    ${['02-1', '02-2', '03-1', '03-2'].map((s, i) => `<g transform="translate(${128 + i % 2 * 64} ${Math.floor(i / 2) * 64})">${text(32, 23, 12, '동네길', '#356951')}${text(32, 48, 22, s, '#356951')}</g>`).join('')}
    ${text(64, 89, 19, '직원 출입구', '#356951')}
    <rect x="4" y="98" width="120" height="28" fill="#d1b881"/>${text(64, 119, 18, '분리배출', '#356951')}
    ${[false, true].map((italian, i) => `<g transform="translate(${i * 128} 128)"><rect x="3" y="3" width="122" height="122" rx="4" fill="${italian ? '#8c4f3d' : '#356951'}"/>${text(64, 26, 19, '오늘의 메뉴')}${text(64, 54, 21, italian ? '파스타' : '초밥 정식')}${text(64, 80, 18, italian ? '화덕 피자' : '연어 덮밥')}${text(64, 108, 12, '따뜻한 한 끼')}</g>`).join('')}
    </svg>`, 256, 256);
  const displays = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#9fcfc5"/>
    ${[0, 1, 2, 3].map(i => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 128})"><path d="M2 0h12l-3 120H2m124-120h-12l3 120h9" fill="#e6e1c5"/><path d="M18 101h92v6H18" fill="#aa9978"/>
      ${i < 2 ? (i ? '<ellipse cx="67" cy="91" rx="26" ry="6" fill="#efe3bb"/><path d="M44 72h46q-2 23-23 24Q47 94 44 72" fill="#64877a"/><path d="M49 70h36" stroke="#e6d5a7" stroke-width="6"/><path d="M53 68h28" stroke="#c28e74" stroke-width="5"/>' : '<ellipse cx="67" cy="94" rx="34" ry="5" fill="#efe3bb"/><g fill="#f2e3ba"><rect x="35" y="78" width="17" height="14" rx="4"/><rect x="58" y="78" width="17" height="14" rx="4"/><rect x="81" y="78" width="17" height="14" rx="4"/></g><path d="M36 78h15m8 0h15m8 0h15" stroke="#c17c65" stroke-width="7"/>') : (i === 2 ? '<ellipse cx="67" cy="91" rx="32" ry="7" fill="#efe3bb"/><ellipse cx="67" cy="85" rx="26" ry="11" fill="#d9af65"/><g fill="#b76e55"><circle cx="53" cy="83" r="3.5"/><circle cx="76" cy="85" r="3.5"/><circle cx="65" cy="79" r="3.5"/></g><path d="M56 88l8 3m7-9 8 2" stroke="#648b69" stroke-width="3"/>' : '<path d="M45 64h16l3 34H42Z" fill="#668c76"/><path d="M49 49h8v18h-8Z" fill="#668c76"/><path d="M81 64h15l3 34H78Z" fill="#b79578"/><path d="M85 49h7v18h-7Z" fill="#b79578"/><path d="M45 80h17m18 0h18" stroke="#e5d7ae" stroke-width="12"/>')}
      <path d="M35 20h20m-20 5h13" stroke="#bfdcd0" stroke-width="2"/></g>`).join('')}
    </svg>`, 256, 256);
  return Promise.all([brand, labels,
    woodTexture('oak', { size: 128, marks: false, seed: 216 }),
    roofTexture([98, 117, 124], { size: 256, rows: 6, seed: 216 }),
    brickTexture([181, 130, 105], { size: 128, rows: 6, seed: 216, mortar: [218, 193, 155] }),
    displays]);
}

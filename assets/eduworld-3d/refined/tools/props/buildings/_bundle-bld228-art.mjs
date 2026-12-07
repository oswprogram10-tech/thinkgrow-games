import { PALETTE as P, drawing, roofTexture, woodTexture, brickTexture } from '../../style.mjs';
import sharp from 'sharp';

const font = 'WenQuanYi Zen Hei';
const text = (x, y, size, value, fill = '#fff1cf') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="${font}" font-size="${size}" font-weight="bold" fill="${fill}">${value}</text>`;
const cup = '<path d="M26 56H79L73 91H32Z" fill="#fff1cf"/><path d="M79 62H88V80H77M40 43V31M56 43V27M71 43V33" fill="none" stroke="#fff1cf" stroke-width="5" stroke-linecap="round"/>';
const burger = '<path d="M30 84Q32 61 60 61Q88 61 90 84Z" fill="#e9b564"/><path d="M29 90H91L83 101H36Z" fill="#618147"/><rect x="31" y="99" width="58" height="9" rx="4" fill="#995f3e"/><path d="M32 110H88Q86 122 60 122Q34 122 32 110Z" fill="#e9b564"/><path d="M43 72L47 73M58 67L62 69M72 73L76 72" stroke="#fff0c4" stroke-width="3"/>';
const pizza = '<path d="M23 77Q57 47 98 76L61 120Z" fill="#efca77"/><path d="M23 77Q57 47 98 76" fill="none" stroke="#b97b45" stroke-width="9" stroke-linecap="round"/><g fill="#b75e45"><circle cx="46" cy="82" r="6"/><circle cx="73" cy="79" r="6"/><circle cx="62" cy="99" r="6"/></g><path d="M43 96L47 100M80 91L75 94M59 77L62 80" stroke="#5d855c" stroke-width="4"/>';
const chicken = '<path d="M62 88L83 108M80 106L86 103M82 108L80 114" fill="none" stroke="#fff1cf" stroke-width="11" stroke-linecap="round"/><path d="M34 66Q49 55 65 70Q83 87 64 101Q52 109 40 95Q25 84 34 66Z" fill="#ce924f"/><path d="M37 74L44 77M55 70L60 75M49 89L56 92" stroke="#f2bd6d" stroke-width="4" stroke-linecap="round"/>';

let shared;
async function quietRoof() {
  const texture = await roofTexture(P.white, { size: 256, rows: 7, seed: 228 });
  // Retain the shared roof recipe, but keep its fine joints subordinate to the original slate colour.
  return { mime: 'image/png', data: await sharp(texture.data).linear(.3, 178.5).png({ palette: true, colours: 32 }).toBuffer() };
}

export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
      ${[
        ['햄버거가게', '수제 버거 · 감자튀김', '#315f55'],
        ['피자가게', '갓 구운 동네 피자', '#466845'],
        ['피자가게', '화덕 피자 · 2층 식사', '#294f48'],
        ['치킨가게', '바삭한 치킨 · 포장', '#376b56'],
      ].map(([name, subtitle, bg], i) => `<g transform="translate(0 ${i * 128})"><rect width="512" height="128" fill="${bg}"/><rect x="6" y="6" width="500" height="116" rx="6" stroke="#d5b875" stroke-width="3" fill="none"/>${cup}${text(299, 68, 61, name)}${text(299, 106, 24, subtitle, '#eed99c')}</g>`).join('')}
    </svg>`, 512, 512),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff1cf"/>
      ${['06-1', '06-2', '06-2B', '06-3'].map((n, i) => `<g transform="translate(${i * 64} 0)"><rect x="2" y="2" width="60" height="36" rx="4" fill="#315f55"/>${text(32, 27, n.length > 4 ? 15 : 21, n)}</g>`).join('')}
      <rect x="2" y="42" width="252" height="37" rx="5" fill="#315f55"/>${text(128, 69, 25, '영업중 11–21시')}
      ${text(128, 108, 24, '직원 출입구', '#365a50')}
      ${['수제버거', '오늘의 피자', '바삭 치킨'].map((n, i) => `<g transform="translate(${i * 85} 128)"><rect x="2" y="2" width="81" height="94" rx="4" fill="#315f55"/>${text(42, 27, 16, n)}${text(42, 52, 16, i === 1 ? '갓 구워요' : '따뜻하게')}${text(42, 77, 16, '포장 가능')}</g>`).join('')}
      ${text(64, 248, 20, '분리배출', '#365a50')}${text(192, 248, 20, '주문 · 픽업', '#365a50')}
    </svg>`, 256, 256),
    quietRoof(),
    woodTexture('oak', { size: 128, seed: 228, marks: false }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#9fcfc5"/>
      ${[burger, pizza, chicken].map((food, i) => `<g transform="translate(${i === 1 ? 128 : 0} ${i === 2 ? 128 : 0})"><path d="M7 5V117H15V5M113 5V117H121V5" fill="#e8ddae"/><path d="M16 116H112" stroke="#be9b64" stroke-width="5"/>${food}<rect x="94" y="91" width="13" height="24" rx="2" fill="#f2ead6"/><path d="M99 91V82H106" fill="none" stroke="#7f9d83" stroke-width="3"/></g>`).join('')}
      <g transform="translate(128 128)"><path d="M8 3H28V119L16 110L8 118ZM100 3H120V118L111 111L100 119Z" fill="#e8ddae"/><path d="M13 5V105M21 5V109M105 5V109M114 5V105" stroke="#dac995" stroke-width="2"/><rect x="73" y="97" width="16" height="20" rx="2" fill="#ba865d"/><path d="M81 98V72M81 88Q58 80 67 72Q78 69 81 83M81 80Q98 60 103 72Q106 81 81 88" stroke="#648c67" stroke-width="4" fill="#7eab79"/></g>
    </svg>`, 256, 256),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 228 }),
  ]);
}

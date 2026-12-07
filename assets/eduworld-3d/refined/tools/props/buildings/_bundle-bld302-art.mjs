import { drawing, woodTexture } from '../../style.mjs';

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`;
const text = (x, y, s, fill, value, anchor = 'middle', weight = 400) => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${s}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${value}</text>`;
let cached;

export function bundleTextures() {
  cached ??= (async () => {
    const signs = [
      ['사진전시관', '동네의 빛을 담다', '#174d47', '#f1ce88'],
      ['사진전시관', '마을 사진 아카이브', '#59303e', '#f2cd95'],
      ['소규모 화랑', '그림이 머무는 곳', '#784735', '#f6d89d'],
      ['소규모 화랑', '오늘 만나는 작은 예술', '#293e68', '#efd5b2'],
    ].map(([name, sub, color, gold], i) => {
      const x = i % 2 * 256, y = Math.floor(i / 2) * 128;
      return `<g transform="translate(${x},${y})"><rect width="256" height="128" fill="${color}"/>` +
        `<rect x="5" y="5" width="246" height="118" rx="4" fill="none" stroke="${gold}" stroke-width="2"/>` +
        `<path d="M17 78L37 39L61 78Z" fill="#f5e5bf"/><circle cx="48" cy="39" r="8" fill="${gold}"/>` +
        text(151, 62, 32, '#fff1d0', name, 'middle', 600) + text(151, 91, 12, gold, sub) + '</g>';
    }).join('');

    const addresses = ['6-1', '6-2', '7-1', '7-2'].map((n, i) => {
      const x = i % 2 * 128, y = Math.floor(i / 2) * 32;
      return `<rect x="${x}" y="${y}" width="128" height="32" rx="3" fill="#244e56"/>` + text(x + 64, y + 24, 23, '#f8ebcf', n);
    }).join('');
    const labels = addresses +
      '<rect y="64" width="256" height="34" fill="#f3e6c9"/>' + text(128, 88, 22, '#254a45', '관람중 · 10–18시') +
      '<rect y="98" width="256" height="34" fill="#ede0c5"/>' + text(128, 122, 22, '#41524c', '직원 출입구') +
      '<rect y="132" width="128" height="34" fill="#29495b"/>' + text(64, 156, 18, '#faf0dc', '종이') +
      '<rect x="128" y="132" width="128" height="34" fill="#52715b"/>' + text(192, 156, 18, '#faf0dc', '분리수거') +
      '<rect y="166" width="128" height="90" fill="#244d49"/><rect x="128" y="166" width="128" height="90" fill="#344260"/>' +
      text(64, 193, 19, '#f3d49e', '기획 사진전') + text(64, 224, 18, '#fff0d0', '마을의 하루') + text(64, 246, 12, '#d8dcb7', '어서 오세요') +
      text(192, 193, 19, '#f3d49e', '이달의 전시') + text(192, 224, 18, '#fff0d0', '작은 풍경') + text(192, 246, 12, '#d8dcb7', '천천히 둘러보세요');

    const artwork =
      // Two photographic prints: a Korean ridge landscape and neighbourhood rooftops.
      '<rect width="128" height="128" fill="#a2c7c2"/><circle cx="92" cy="28" r="13" fill="#f4dba7"/>' +
      '<path d="M0 88L33 37L68 85L92 53L128 97V128H0Z" fill="#557977"/>' +
      '<path d="M0 109L45 66L84 107L106 85L128 110V128H0Z" fill="#28504e"/><path d="M29 116L62 87L83 116Z" fill="#e1d8b7"/>' +
      '<g transform="translate(128,0)"><rect width="128" height="128" fill="#cbd3c9"/>' +
      '<rect y="86" width="128" height="42" fill="#797c74"/><rect x="9" y="67" width="40" height="41" fill="#e3d1ad"/>' +
      '<path d="M3 69L30 44L56 69Z" fill="#48575a"/><rect x="58" y="50" width="55" height="59" fill="#d7b898"/>' +
      '<path d="M51 52L86 25L120 52Z" fill="#8a5d4c"/><path d="M0 117L128 104V128H0Z" fill="#b6aaa0"/>' +
      '<path d="M19 82H30V99H19ZM36 82H44V91H36ZM67 67H79V82H67ZM91 67H103V82H91ZM82 91H95V109H82Z" fill="#385d5d"/></g>' +
      // Paintings retain broad, readable colour patches at town-view scale.
      '<g transform="translate(0,128)"><rect width="128" height="128" fill="#e7cb99"/><circle cx="93" cy="32" r="19" fill="#bd7153"/>' +
      '<path d="M0 86L47 49L94 94L128 66V128H0Z" fill="#829a79"/><path d="M0 110L36 85L79 113L115 87L128 104V128H0Z" fill="#3f7775"/>' +
      '<path d="M43 128Q37 99 71 91Q84 77 75 66" fill="none" stroke="#eadcba" stroke-width="9"/></g>' +
      '<g transform="translate(128,128)"><rect width="128" height="128" fill="#d4b9b4"/><rect y="96" width="128" height="32" fill="#b18a6c"/>' +
      '<path d="M47 76Q33 115 66 117Q100 115 81 76Z" fill="#416f80"/>' +
      '<path d="M64 82L47 28M66 82L90 24M65 73L67 14" stroke="#526e4b" stroke-width="5"/>' +
      '<circle cx="46" cy="28" r="14" fill="#ead2a5"/><circle cx="90" cy="25" r="14" fill="#bc7258"/><circle cx="67" cy="15" r="11" fill="#ece0bb"/></g>';

    // Round two: retain the source slate colour across the broad hip planes.
    // Fine mortar lines replace the first render's excessively coarse quilted tiles.
    const slateJoints = '<rect width="128" height="128" fill="#fffefd"/>' +
      Array.from({ length: 8 }, (_, i) => {
        const y = i * 16, x = i % 2 ? 16 : 0;
        return `<path d="M0 ${y + .5}H128" stroke="#e4e3df" stroke-width=".8"/>` +
          Array.from({ length: 4 }, (_, j) => `<path d="M${x + j * 32} ${y + 1}V${y + 16}" stroke="#efeeeb" stroke-width=".6"/>`).join('');
      }).join('');

    return Promise.all([
      drawing(svg(512, 256, signs), 512, 256),
      drawing(svg(256, 256, labels), 256, 256),
      drawing(svg(256, 256, artwork), 256, 256),
      drawing(svg(128, 128, slateJoints), 128, 128),
      woodTexture('oak', { seed: 302, marks: false, size: 128 }),
    ]);
  })();
  return cached;
}

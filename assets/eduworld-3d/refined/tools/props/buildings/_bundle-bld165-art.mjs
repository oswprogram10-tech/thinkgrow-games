// The same four compact textures are reused by every shop in this bundle.
import { drawing, roofTexture, woodTexture, PALETTE as P } from '../../style.mjs';

export const SIGN_TILES = [[0, 0, 256, 96], [256, 0, 256, 96], [0, 96, 256, 96], [256, 96, 256, 96]];
export const LABEL_TILES = {
  open: [0, 192, 64, 32], number: [0, 224, 64, 32],
  iceMenu: [64, 192, 96, 64], gelatoMenu: [160, 192, 96, 64],
  poster: [256, 192, 96, 64], staff: [352, 192, 96, 32], return: [352, 224, 96, 32],
  upstairs: [448, 192, 64, 64],
};
export const DISPLAY_TILES = { ice: [0, 0, 128, 160], gelato: [128, 0, 128, 160], curtain: [0, 160, 128, 96], shelf: [128, 160, 128, 96] };

const rgb = c => `rgb(${c.map(Math.round).join(',')})`;
const css = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, rgb(v)]));
const font = 'WenQuanYi Zen Hei';
const darkTeal = rgb(P.teal.map(v => v * 0.49));
const plum = rgb(P.lilac.map(v => v * 0.48));
const rust = rgb(P.clay.map(v => v * 0.64));
const pane = 'rgb(159,207,197)'; // sRGB equivalent of the source's flat opaque turquoise glass.

function coneIcon(x, y, kind) {
  return `<g transform="translate(${x} ${y})"><path d="M-13 5L0 31L13 5Z" fill="${css.butter}" stroke="${css.clay}" stroke-width="1.5"/>
    <path d="M-9 10L5 23M-4 8L10 17M-7 19L7 9" stroke="${css.clay}" stroke-width="1"/>
    <circle cx="-7" cy="0" r="10" fill="${kind ? css.mint : css.blush}"/><circle cx="7" cy="0" r="10" fill="${css.cream}"/>
    <circle cx="0" cy="-13" r="11" fill="${kind ? css.butter : css.peach}"/></g>`;
}

function sign(x, y, name, subtitle, bg, edge, gelato) {
  return `<g transform="translate(${x} ${y})"><rect x="2" y="2" width="252" height="92" rx="8" fill="${bg}" stroke="${edge}" stroke-width="4"/>
    <path d="M49 16v62" stroke="${edge}" stroke-width="1"/>${coneIcon(26, 46, gelato)}
    <g font-family="${font}" text-anchor="middle" fill="${css.ivory}"><text x="149" y="44" font-size="${gelato ? 32 : 27}" font-weight="bold">${name}</text>
    <text x="150" y="70" font-size="12">${subtitle}</text></g></g>`;
}

function menu(x, title, second, colors) {
  return `<g transform="translate(${x} 192)"><rect x="1" y="1" width="94" height="62" rx="4" fill="${darkTeal}" stroke="${css.butter}" stroke-width="2"/>
    <g font-family="${font}" text-anchor="middle" fill="${css.ivory}"><text x="48" y="17" font-size="12">${title}</text><text x="48" y="59" font-size="9">${second}</text></g>
    ${colors.map((c, i) => `<path d="M${20 + i * 27} 35l6 12l6-12Z" fill="${css.butter}"/><circle cx="${26 + i * 27}" cy="30" r="8" fill="${c}"/>`).join('')}</g>`;
}

export async function bundleTextures() {
  const signs = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${css.cream}"/>
    ${sign(0, 0, '아이스크림가게', '딸기 · 바닐라 · 초코', darkTeal, css.blush, false)}
    ${sign(256, 0, '아이스크림가게', '두 스쿱의 행복 · 2층 쉼터', plum, css.butter, false)}
    ${sign(0, 96, '젤라토가게', '매일 만드는 신선한 젤라토', darkTeal, css.butter, true)}
    ${sign(256, 96, '젤라토가게', '피스타치오 · 망고 · 우유', rust, css.mint, true)}
    <rect x="1" y="193" width="62" height="30" rx="5" fill="${darkTeal}"/><text x="32" y="214" font-family="${font}" font-size="17" text-anchor="middle" fill="${css.ivory}">영업중</text>
    <rect x="1" y="225" width="62" height="30" rx="4" fill="${plum}"/><text x="32" y="247" font-family="${font}" font-size="20" text-anchor="middle" fill="${css.ivory}">12-7</text>
    ${menu(64, '오늘의 아이스크림', '한 스쿱 3,000', [css.blush, css.cream, css.clay])}
    ${menu(160, '오늘의 젤라토', '매일 신선하게', [css.sage, css.butter, css.ivory])}
    <g transform="translate(256 192)"><rect x="2" y="2" width="92" height="60" rx="5" fill="${css.butter}"/>${coneIcon(20, 26, true)}
    <text x="63" y="24" font-family="${font}" font-size="13" text-anchor="middle" fill="${darkTeal}">수제</text><text x="63" y="44" font-family="${font}" font-size="13" text-anchor="middle" fill="${darkTeal}">디저트</text></g>
    <g font-family="${font}" text-anchor="middle" fill="${darkTeal}"><text x="400" y="213" font-size="13">직원 출입구</text><text x="400" y="246" font-size="13">분리수거</text></g>
    <rect x="451" y="195" width="58" height="58" rx="5" fill="${darkTeal}"/><g font-family="${font}" text-anchor="middle" fill="${css.ivory}"><text x="480" y="220" font-size="18">2F</text><text x="480" y="242" font-size="13">쉼터</text></g>
  </svg>`, 512, 256);

  const displays = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${pane}"/>
    ${[0, 128].map((x, j) => `<g transform="translate(${x} 0)">
      <path d="M6 0v128M122 0v128" stroke="${css.cream}" stroke-width="7"/>
      <path d="M10 12h108M10 15h108" stroke="${css.teal}" stroke-width="2"/>
      <path d="M22 16v17M98 16v17" stroke="${darkTeal}" stroke-width="2"/><path d="M14 35h16l-3-7h-10ZM90 35h16l-3-7h-10Z" fill="${css.butter}"/>
      <rect x="14" y="83" width="100" height="44" rx="3" fill="${css.cream}"/><rect x="17" y="80" width="94" height="8" fill="${css.steel}"/>
      ${[0, 1, 2, 3, 4].map((i) => `<rect x="${20 + i * 18}" y="70" width="15" height="14" rx="3" fill="${[css.blush, css.butter, css.sage, css.clay, css.ivory][(i + j * 2) % 5]}"/><path d="M${19 + i * 18} 85h17" stroke="${darkTeal}" stroke-width="1"/>`).join('')}
      <path d="M18 133h92" stroke="${css.sand}" stroke-width="4"/>
      <text x="64" y="114" font-family="${font}" font-size="11" text-anchor="middle" fill="${darkTeal}">${j ? '수제 젤라토' : '달콤한 하루'}</text>
      <rect x="17" y="140" width="94" height="13" fill="${j ? css.butter : css.blush}"/>
    </g>`).join('')}
    <g transform="translate(0 160)"><path d="M0 0h28l-8 96H0ZM128 0h-28l8 96h20Z" fill="${css.ivory}"/><path d="M8 0v89M17 0l-4 87M120 0v89M111 0l4 87" stroke="${css.sand}" stroke-width="2"/>
      <path d="M53 88h24l-4-20H57Z" fill="${css.clay}"/><path d="M65 70V47m0 15l-12-13m12 5l12-15" stroke="${darkTeal}" stroke-width="3"/>
      <ellipse cx="53" cy="46" rx="11" ry="5" fill="${css.sage}"/><ellipse cx="77" cy="37" rx="10" ry="5" fill="${css.mint}"/></g>
    <g transform="translate(128 160)"><rect x="12" y="64" width="104" height="5" fill="${css.sand}"/>
      ${[0, 1, 2, 3].map(i => `<rect x="${19 + i * 24}" y="36" width="16" height="28" rx="2" fill="${[css.butter, css.blush, css.mint, css.cream][i]}"/><rect x="${21 + i * 24}" y="43" width="12" height="10" fill="${css.ivory}"/>`).join('')}
      <path d="M15 78h98" stroke="${css.cream}" stroke-width="3"/></g>
  </svg>`, 256, 256);

  return [signs, displays,
    await woodTexture('oak', { size: 128, marks: false }),
    await roofTexture(P.steel, { size: 128, rows: 8, seed: 165 }),
  ];
}

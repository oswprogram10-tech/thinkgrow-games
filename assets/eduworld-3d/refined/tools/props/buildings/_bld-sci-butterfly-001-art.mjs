import { PALETTE as P, WOODS, drawing } from '../../style.mjs';

const rgb = (c) => `rgb(${c.join(',')})`;
const C = Object.fromEntries(Object.entries(P).map(([key, c]) => [key, rgb(c)]));

export const CELLS = {
  name: [0, 0, 512, 128], habitat: [0, 136, 248, 248], exhibit: [256, 136, 256, 184],
  info: [256, 328, 128, 144], address: [392, 328, 120, 52], open: [392, 388, 120, 40],
  wing: [0, 392, 248, 48], service: [0, 448, 144, 56], recycle: [152, 448, 96, 56], garden: [392, 436, 120, 68],
};

function butterfly(x, y, scale, upper = C.butter, lower = C.blush) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <path d="M0 0C-10-26-32-26-31-8C-31 4-15 9 0 0M0 0C10-26 32-26 31-8C31 4 15 9 0 0" fill="${upper}" stroke="${C.navy}" stroke-width="1.8"/>
    <path d="M0 0C-26-2-24 24-11 22L0 6M0 0C26-2 24 24 11 22L0 6" fill="${lower}" stroke="${C.navy}" stroke-width="1.8"/>
    <path d="M0-10V11M-1-10L-5-17M1-10L5-17" fill="none" stroke="${C.navy}" stroke-width="3" stroke-linecap="round"/>
    <circle cx="-20" cy="-9" r="4" fill="${C.teal}"/><circle cx="20" cy="-9" r="4" fill="${C.teal}"/>
  </g>`;
}

function fern(x, y, scale, color = C.sage) {
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="${color}">
    <path d="M0 0Q-8-54 5-100Q16-55 0 0M-1-9Q-56-31-42-72Q-7-62-1-9M2-13Q55-39 43-78Q9-61 2-13M-4-6Q-48-8-55-38Q-20-42-4-6M3-6Q46-4 55-35Q24-40 3-6"/>
    <path d="M0 2V-83" stroke="${C.teal}" stroke-width="3" fill="none"/>
  </g>`;
}

// One opaque signboard atlas also contains the reflected habitat and specimen-room drawings.
export async function makeArt(glass) {
  const image = `data:${glass.mime};base64,${glass.data.toString('base64')}`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="512" height="512" viewBox="0 0 512 512">
    <rect width="512" height="512" fill="${C.ivory}"/>
    <rect x="4" y="4" width="504" height="120" rx="17" fill="${C.ivory}" stroke="${C.teal}" stroke-width="7"/>
    ${butterfly(53, 66, 1.05)}
    <g font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle" fill="${C.navy}">
      <text x="292" y="56" font-size="47" font-weight="bold">곤충 생태관</text>
      <text x="292" y="104" font-size="37">나비 돔 온실</text>
    </g>
    <svg x="0" y="136" width="248" height="248" viewBox="0 0 248 248">
      <rect width="248" height="248" fill="${C.teal}"/>
      <image xlink:href="${image}" width="248" height="248" opacity=".66"/>
      <path d="M0 219Q65 199 124 220T248 218V248H0Z" fill="${C.sand}"/>
      <path d="M125 223Q113 156 132 81M128 140L159 108M125 173L99 148" stroke="${rgb(WOODS.oak.base)}" stroke-width="7" fill="none"/>
      ${fern(43, 238, 1.35)}${fern(207, 237, 1.3, C.mint)}${fern(118, 242, .65, C.sage)}
      ${butterfly(83, 84, .72)}${butterfly(171, 126, .48, C.peach, C.lilac)}
      <g fill="${C.blush}"><circle cx="36" cy="168" r="7"/><circle cx="48" cy="161" r="7"/><circle cx="53" cy="174" r="7"/></g>
      <circle cx="44" cy="169" r="5" fill="${C.butter}"/>
      <path d="M18 0H51L0 111V67M184 0H204L33 248H13" fill="${C.white}" opacity=".21"/>
      <path d="M11 9H237" stroke="${C.ivory}" stroke-width="3" opacity=".55"/>
    </svg>
    <svg x="256" y="136" width="256" height="184" viewBox="0 0 256 184">
      <rect width="256" height="184" fill="${C.navy}"/>
      <rect x="9" y="14" width="238" height="110" rx="4" fill="${C.cream}"/>
      <g stroke="${rgb(WOODS.oak.base)}" stroke-width="5" fill="${C.ivory}"><rect x="17" y="24" width="104" height="90"/><rect x="135" y="24" width="104" height="90"/></g>
      ${butterfly(69, 67, .85)}${butterfly(187, 67, .85, C.mint, C.lilac)}
      <path d="M54 103H84M172 103H202" stroke="${C.sand}" stroke-width="4"/>
      <rect x="7" y="140" width="242" height="12" fill="${rgb(WOODS.oak.base)}"/>
      <g fill="${C.sage}" stroke="${C.ivory}" stroke-width="2"><rect x="22" y="120" width="25" height="20"/><rect x="55" y="127" width="20" height="13"/><rect x="209" y="117" width="23" height="23"/></g>
      <g fill="${C.peach}"><rect x="98" y="126" width="11" height="14"/><rect x="113" y="121" width="9" height="19"/></g>
      <path d="M15 0H47L0 91V58M201 0H218L93 184H76" fill="${C.white}" opacity=".14"/>
      <image xlink:href="${image}" width="256" height="184" opacity=".13"/>
    </svg>
    <g font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle" fill="${C.navy}">
      <rect x="259" y="331" width="122" height="138" rx="8" fill="${C.ivory}" stroke="${C.teal}" stroke-width="4"/>
      <text x="320" y="358" font-size="24" font-weight="bold">관람 안내</text>
      <text x="320" y="389" font-size="20">10:00–18:00</text>
      <text x="320" y="416" font-size="16">월요일 휴관</text>
      <text x="320" y="444" font-size="15">나비를 아껴요</text>
      <rect x="394" y="330" width="116" height="48" rx="7" fill="${C.navy}"/>
      <text x="452" y="362" font-size="22" fill="${C.ivory}">생태로 12</text>
      <rect x="394" y="390" width="116" height="36" rx="5" fill="${C.teal}"/>
      <text x="452" y="416" font-size="25" fill="${C.ivory}">관람중</text>
      <rect x="3" y="395" width="242" height="42" rx="5" fill="${C.teal}"/>
      <text x="124" y="426" font-size="29" fill="${C.ivory}">곤충 관찰실</text>
      <rect x="3" y="451" width="138" height="50" rx="5" fill="${C.cream}" stroke="${C.teal}" stroke-width="3"/>
      <text x="72" y="485" font-size="29">관리실</text>
      <rect x="155" y="451" width="90" height="50" rx="5" fill="${C.ivory}"/>
      <text x="200" y="482" font-size="19">분리수거</text>
      <rect x="395" y="439" width="114" height="62" rx="7" fill="${C.ivory}" stroke="${C.teal}" stroke-width="3"/>
      <text x="452" y="466" font-size="22">나비 정원</text><text x="452" y="489" font-size="14">꽃을 지켜 주세요</text>
    </g>
  </svg>`, 512, 512);
}

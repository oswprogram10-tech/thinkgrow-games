import { drawing, woodTexture } from '../../style.mjs';

let cached;

// Every member embeds these same four images. The 512-wide image is only for
// the long Korean signboards; the other drawings are at most 256 pixels.
export async function bundleTextures() {
  if (!cached) cached = Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <defs><style>text{font-family:'WenQuanYi Zen Hei',sans-serif;text-anchor:middle}</style></defs>
      <rect width="512" height="256" fill="#f2ead6"/>
      ${['연속 상가', '공용 중앙현관', '주거층 후퇴'].map((name, i) => `
        <g transform="translate(0 ${i * 48})">
          <rect width="512" height="48" rx="3" fill="${['#28594c', '#285a69', '#694b37'][i]}"/>
          <rect x="4" y="3" width="504" height="42" rx="2" fill="none" stroke="#ceb070" stroke-width="1.5"/>
          <text x="256" y="19" font-size="16" fill="#f2e4bc">중층 상업시설 위 주거</text>
          <text x="256" y="40" font-size="24" fill="#fff3d1">${name}</text>
        </g>`).join('')}
      ${['동네 서점', '이웃 빵집', '봄날 꽃집', '마을 식품'].map((name, i) => `
        <g transform="translate(${i * 128} 144)">
          <rect width="128" height="40" fill="#305e6a"/>
          <path d="M5 5H123M5 35H123" stroke="#ddcba2" stroke-width="1"/>
          <text x="64" y="27" font-size="23" fill="#fff3d1">${name}</text>
        </g>`).join('')}
      ${['오늘의 책', '갓 구운 빵', '꽃과 식물', '신선한 식품'].map((name, i) => `
        <g transform="translate(${i * 128} 184)">
          <rect width="128" height="40" fill="${i % 2 ? '#a9593e' : '#3d695b'}"/>
          <text x="64" y="27" font-size="20" fill="#fff3d1">${name}</text>
        </g>`).join('')}
      ${['24-1', '24-2', '24-3', '공동현관'].map((name, i) => `
        <g transform="translate(${i * 128} 224)">
          <rect width="128" height="32" fill="${['#28594c', '#285a69', '#694b37', '#28594c'][i]}"/>
          <text x="64" y="25" font-size="${i === 3 ? 22 : 27}" fill="#fff3d1">${name}</text>
        </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      ${[0, 1, 2, 3].map(i => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 128})">
        <path d="M2 2H13L10 109H2ZM115 2H126V109H118Z" fill="${['#eadcba', '#decddd', '#d2ded0', '#e8d3b4'][i]}"/>
        <path d="M7 6V100M121 6V100" stroke="#a5b8a4" stroke-width="2"/>
        <path d="M25 108H103V113H25Z" fill="#a08c65"/>
        ${i === 0 ? `<path d="M77 107L73 91H96L92 107Z" fill="#b36e4c"/><path d="M85 93V66M85 80Q63 69 70 61Q86 62 85 77Q94 54 104 64Q102 79 87 82" fill="#46704b" stroke="#46704b" stroke-width="3"/>` : ''}
        ${i === 1 ? `<path d="M29 81H42V107H29Z" fill="#b47d66"/><path d="M44 74H58V107H44Z" fill="#c6ac6f"/><path d="M61 82H73V107H61Z" fill="#739d9e"/><path d="M77 77H92V107H77Z" fill="#aa91ae"/>` : ''}
        ${i === 2 ? `<path d="M42 96V68H88V96Z" fill="#5a7871"/><path d="M47 73H83V91H47Z" fill="#b6d6c3"/><path d="M61 96V107H69V96M96 107V92H109V107Z" fill="#a28a66"/><path d="M28 105V88H38V105Z" fill="#c19a70"/>` : ''}
        ${i === 3 ? `<path d="M29 107V99Q37 78 47 99V107ZM53 107V97Q63 77 73 97V107ZM80 107V99Q89 83 99 99V107Z" fill="#c7a46d"/><path d="M34 95L42 91M59 94L67 90M86 96L94 93" stroke="#e9d8a6" stroke-width="3"/>` : ''}
      </g>`).join('')}
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <defs><style>text{font-family:'WenQuanYi Zen Hei',sans-serif;text-anchor:middle}</style></defs>
      <rect width="256" height="256" fill="#efe4c8"/>
      ${['영업중', '재활용', '종이'].map((name, i) => `<g transform="translate(${i * 85} 0)">
        <rect width="85" height="32" fill="${i ? '#3d695b' : '#a9593e'}"/>
        <text x="42.5" y="23" font-size="21" fill="#fff3d1">${name}</text></g>`).join('')}
      <g transform="translate(0 32)">
        <rect width="128" height="88" fill="#e6d7b4"/>
        <text x="64" y="22" font-size="18" fill="#31564c">입주민 안내</text>
        <path d="M13 34H115M13 47H105M13 60H111M13 73H83" stroke="#879678" stroke-width="3"/>
      </g>
      <g transform="translate(128 32)">
        <rect width="128" height="88" fill="#31564c"/>
        <text x="64" y="25" font-size="21" fill="#fff1cc">우리 동네</text>
        <text x="64" y="48" font-size="17" fill="#e4c68a">책 · 빵 · 꽃</text>
        <text x="64" y="73" font-size="15" fill="#fff1cc">어서 오세요</text>
      </g>
      <g transform="translate(0 128)">
        <rect width="96" height="80" fill="#c0c6be"/>
        <circle cx="48" cy="40" r="34" fill="#687b77"/>
        <g fill="none" stroke="#b6c0b9" stroke-width="2">
          <circle cx="48" cy="40" r="28"/><circle cx="48" cy="40" r="20"/>
          <path d="M14 40H82M48 6V74M24 16L72 64M24 64L72 16"/>
        </g><circle cx="48" cy="40" r="7" fill="#c4c6b8"/>
      </g>
      <g transform="translate(96 128)">
        <rect width="96" height="80" fill="#c0c6be"/>
        ${Array.from({ length: 8 }, (_, i) => `<path d="M8 ${9 + i * 8}H88" stroke="#657d77" stroke-width="3"/>`).join('')}
      </g>
      <rect x="192" y="128" width="64" height="32" fill="#b78c55"/>
      <text x="224" y="150" font-size="18" fill="#fff3d1">우편함</text>
      <text x="224" y="181" font-size="18" fill="#31564c">상가</text>
      <rect y="224" width="256" height="32" fill="#31564c"/>
      <text x="128" y="247" font-size="22" fill="#fff3d1">주거 출입구 · 공동현관</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 465, marks: false }),
  ]);
  return cached;
}

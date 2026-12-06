import { drawing, woodTexture } from '../../style.mjs';

let cached;
// All three towers share the same three small embedded images. Glass and large
// plaster/roof surfaces deliberately have no textures.
export async function bundleTextures() {
  if (!cached) cached = Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
      <defs><style>text{font-family:'WenQuanYi Zen Hei',sans-serif;text-anchor:middle}</style></defs>
      <rect width="512" height="512" fill="#f2ead6"/>
      ${['넓은 저층부', '공용 정원층', '편심 타워'].map((name, i) => `
        <g transform="translate(0 ${i * 96})">
          <rect width="512" height="96" rx="6" fill="${['#285d55', '#456039', '#294e66'][i]}"/>
          <rect x="7" y="7" width="498" height="82" rx="3" fill="none" stroke="#ceb070" stroke-width="2"/>
          <text x="256" y="48" font-size="35" fill="#fff3d1">포디움 주거</text>
          <text x="256" y="77" font-size="23" fill="#f2e4bc">10${i + 1} · ${name}</text>
        </g>`).join('')}
      ${['21-1', '21-2', '21-3'].map((name, i) => `
        <g transform="translate(${i * 128} 288)">
          <rect width="128" height="56" fill="${['#285d55', '#456039', '#294e66'][i]}"/>
          <text x="64" y="39" font-size="37" fill="#fff3d1">${name}</text>
        </g>`).join('')}
      <rect x="384" y="288" width="128" height="56" fill="#294e66"/>
      <text x="448" y="325" font-size="28" fill="#fff3d1">공동현관</text>
      <g transform="translate(0 344)">
        <rect width="256" height="112" fill="#e4d4aa"/>
        <text x="128" y="35" font-size="27" fill="#31534b">입주민 안내</text>
        <path d="M25 47H231M25 65H182M25 79H218M25 93H151" stroke="#819475" stroke-width="5"/>
      </g>
      <g transform="translate(256 344)">
        <rect width="128" height="56" fill="#285d55"/><rect x="128" width="128" height="56" fill="#294e66"/>
        <text x="64" y="38" font-size="29" fill="#fff3d1">재활용</text>
        <text x="192" y="38" font-size="29" fill="#fff3d1">종이</text>
        <text x="128" y="91" font-size="27" fill="#31534b">우 편 함</text>
      </g>
      ${['101', '102', '103'].map((text, i) => `<text x="${64 + i * 128}" y="498" font-size="43" fill="#31534b">${text}</text>`).join('')}
      <text x="448" y="495" font-size="26" fill="#31534b">관리실</text>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      ${[0, 1, 2, 3].map(i => `<g transform="translate(${(i % 2) * 128} ${Math.floor(i / 2) * 128})">
        <path d="M3 2H15L12 108H3ZM113 2H125V108H116Z" fill="${['#e7d8ae', '#d9cfdf', '#dfd9bc', '#cbded1'][i]}"/>
        <path d="M6 6V99M120 6V99" stroke="#9caf9f" stroke-width="2"/>
        ${i === 0 ? `<path d="M29 106H97V111H29Z" fill="#9c8b64"/><path d="M81 106L77 90H95L92 106Z" fill="#b47c5c"/><path d="M86 91V69M85 82Q63 69 71 62Q87 63 86 77Q95 56 103 64Q102 79 88 81" fill="#456d4c" stroke="#456d4c" stroke-width="3"/>` : ''}
        ${i === 1 ? `<path d="M24 105H103V110H24Z" fill="#9c8b64"/><path d="M29 80H41V104H29Z" fill="#a57b6d"/><path d="M43 74H57V104H43Z" fill="#bca66c"/><path d="M60 82H72V104H60Z" fill="#7da6a3"/><path d="M76 78H89V104H76Z" fill="#b096ad"/>` : ''}
        ${i === 2 ? `<path d="M26 105V101H105V105M63 101V95H68V101" fill="#a79370"/><path d="M43 95V66H87V95Z" fill="#607b72"/><path d="M47 70H83V91H47Z" fill="#a8d1bd"/><path d="M94 101V90H106V101Z" fill="#b47c5c"/>` : ''}
        ${i === 3 ? `<path d="M28 106H99V111H28Z" fill="#9c8b64"/><path d="M34 105L30 90H47L43 105Z" fill="#b47c5c"/><path d="M38 92V67M38 78Q21 63 27 61Q40 60 38 73Q51 60 56 68Q54 82 40 83" fill="#4c7350" stroke="#4c7350" stroke-width="3"/><path d="M73 104V88Q83 79 93 88V104Z" fill="#bba76e"/>` : ''}
      </g>`).join('')}
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 449, marks: false }),
  ]);
  return cached;
}

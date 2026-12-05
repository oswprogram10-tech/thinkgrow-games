import { PALETTE as P, drawing, roofTexture, woodTexture, brickTexture } from '../../style.mjs';

// Six images shared by both offices and both variants; only the large sign atlas is 512 px.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[0, 1, 2, 3].map(i => {
        const x = i % 2 * 256, y = Math.floor(i / 2) * 128, B = i > 1, architecture = i % 2;
        return `<g transform="translate(${x} ${y})">
          <rect width="256" height="128" fill="${B ? '#314c64' : '#315e50'}"/>
          <rect x="5" y="5" width="246" height="118" rx="4" fill="none" stroke="#dec18b" stroke-width="2"/>
          <path d="M112 17H121L125 12H136L140 17H146V36H112Z" fill="#f2ead6"/>
          <circle cx="129" cy="26" r="8" fill="${B ? '#314c64' : '#315e50'}"/>
          <circle cx="129" cy="26" r="5" fill="#a9c9bc"/>
          <text x="128" y="73" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${architecture ? 29 : 34}" fill="#fff1d2">${architecture ? '건축설계사무소' : '디자인사무소'}</text>
          <text x="128" y="105" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#e6d1a7">${architecture ? (B ? '공간 · 모형 · 설계' : '우리 동네 건축가') : (B ? '색채 · 그래픽 · 제품' : '일상을 그리는 작업실')}</text>
        </g>`;
      }).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['21-8A', '21-8B', '21-9A', '21-9B'].map((text, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 32})"><rect x="3" y="2" width="122" height="28" rx="3" fill="${i % 2 ? '#314c64' : '#315e50'}"/><text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="23" fill="#fff1d2">${text}</text></g>`).join('')}
      <rect x="3" y="67" width="250" height="30" rx="3" fill="#315e50"/>
      <text x="128" y="90" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff1d2">상담중 09–18시</text>
      <text x="128" y="122" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#314c64">직원 출입구</text>
      <rect x="3" y="132" width="122" height="57" rx="3" fill="#315e50"/>
      <text x="64" y="155" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff1d2">디자인 상담</text>
      <text x="64" y="179" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#e6d1a7">로고 · 색채 · 제품</text>
      <rect x="131" y="132" width="122" height="57" rx="3" fill="#314c64"/>
      <text x="192" y="155" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff1d2">건축 상담</text>
      <text x="192" y="179" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#e6d1a7">설계 · 모형 · 공간</text>
      <text x="64" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#315e50">종이</text>
      <text x="192" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#314c64">재활용</text>
      <rect x="3" y="226" width="250" height="28" rx="3" fill="#314c64"/>
      <text x="128" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff1d2">동네 작업실 · 방문 환영</text>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="white"/>
      <g transform="translate(0 0)">
        <path d="M9 8H20V91H9ZM108 8H118V91H108Z" fill="#e5efdf"/>
        <rect x="29" y="19" width="31" height="33" fill="#e7dcce"/><circle cx="44" cy="33" r="9" fill="#ca9379"/><path d="M33 47L48 34L57 47" fill="#8b9cbd"/>
        <rect x="70" y="19" width="28" height="33" fill="#d1decd"/><path d="M74 47L82 27L95 47Z" fill="#a99bc3"/>
        <rect x="23" y="82" width="84" height="5" fill="#b7a28c"/>
        <path d="M30 87V115M101 87V115" stroke="#9baaa1" stroke-width="4"/>
        <rect x="40" y="59" width="37" height="23" rx="2" fill="#718c90"/><rect x="44" y="62" width="29" height="15" fill="#b9d9dd"/>
        <path d="M58 82V86" stroke="#718c90" stroke-width="5"/>
        <rect x="83" y="72" width="6" height="10" fill="#d0ae94"/><path d="M86 72V59M84 73L81 62M88 72L91 61" stroke="#a39174" stroke-width="2"/>
        <path d="M13 101H113" stroke="#d7e2d8" stroke-width="3"/>
      </g>
      <g transform="translate(128 0)">
        <path d="M10 8H20V92H10ZM109 8H119V92H109Z" fill="#e5efdf"/>
        <rect x="27" y="19" width="67" height="36" fill="#bfd7dc"/>
        <path d="M33 48V26H59V48ZM63 48V26H88V48ZM33 36H88M45 26V48M75 26V48" fill="none" stroke="#f8f8ec" stroke-width="2"/>
        <path d="M23 87L104 70L108 76L28 93Z" fill="#b3a18d"/>
        <path d="M34 91L28 116M94 79L101 116" fill="none" stroke="#9baaa1" stroke-width="4"/>
        <path d="M39 80L87 70L92 77L44 87Z" fill="#e0e8dc"/>
        <path d="M45 81L84 73M52 79L54 83M62 77L64 81M73 75L75 79" stroke="#a1bcc9"/>
        <path d="M20 101H111" stroke="#d7e2d8" stroke-width="3"/>
      </g>
      <g transform="translate(0 128)">
        <path d="M9 8H19V93H9ZM109 8H119V93H109Z" fill="#e5efdf"/>
        <rect x="28" y="18" width="71" height="35" fill="#e7ddcd"/>
        ${['#c59a85', '#b6c8a0', '#98b8c8', '#b3a0c8'].map((c, i) => `<rect x="${33 + i * 16}" y="24" width="12" height="22" fill="${c}"/>`).join('')}
        <path d="M24 86H107M30 87V116M100 87V116" stroke="#b7a28c" stroke-width="4"/>
        <rect x="37" y="65" width="31" height="20" fill="#748b8f"/><rect x="40" y="68" width="25" height="12" fill="#c5dce3"/>
        <rect x="75" y="77" width="21" height="4" fill="#b6c8a0"/><rect x="77" y="73" width="21" height="4" fill="#c59a85"/><rect x="74" y="69" width="21" height="4" fill="#b3a0c8"/>
        <path d="M15 101H113" stroke="#d7e2d8" stroke-width="3"/>
      </g>
      <g transform="translate(128 128)">
        <path d="M9 8H19V93H9ZM109 8H119V93H109Z" fill="#e5efdf"/>
        <rect x="31" y="17" width="65" height="31" fill="#c5dbe0"/>
        <path d="M40 41V24H83V41ZM40 32H83M60 24V41" fill="none" stroke="#faf7e9" stroke-width="2"/>
        <path d="M23 86H106M30 88V115M100 88V115" stroke="#b7a28c" stroke-width="4"/>
        <rect x="38" y="82" width="57" height="4" fill="#b5cba5"/>
        <path d="M44 81V66L62 54L81 66V81Z" fill="#efe5cc"/>
        <path d="M40 67L62 52L85 67" fill="none" stroke="#82979b" stroke-width="5"/>
        <path d="M53 81V69H62V81M68 70H76V77H68Z" fill="#9dbfc9"/>
        <path d="M16 101H113" stroke="#d7e2d8" stroke-width="3"/>
      </g>
    </svg>`, 256, 256),
    roofTexture(P.white, { size: 256, rows: 5, seed: 278 }),
    woodTexture('oak', { size: 128, seed: 278, marks: false }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 278 }),
  ]);
}

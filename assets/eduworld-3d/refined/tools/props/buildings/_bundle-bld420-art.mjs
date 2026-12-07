import { drawing, woodTexture } from '../../style.mjs';

// Every building uses the same sign atlas, neighbourhood labels and oak texture.
let cached;
export function bundleTextures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#27544f"/>
      ${[
        ['낮은 연결동', '#28584f'],
        ['평탄한 공용출입', '#294f69'],
        ['정원과 큰 공용홀', '#3b6249'],
      ].map(([subtitle, bg], i) => `<g transform="translate(0 ${i * 80})">
        <rect x="2" y="2" width="508" height="76" rx="6" fill="${bg}"/>
        <rect x="5" y="5" width="502" height="70" rx="4" fill="none" stroke="#d7c18c" stroke-width="2"/>
        <path d="M17 37 L43 17 L69 37 M24 34 V61 H62 V34 M39 61 V45 H49 V61" fill="none" stroke="#f8eaca" stroke-width="5" stroke-linejoin="round"/>
        <text x="286" y="39" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="35" font-weight="bold" fill="#fff2d6">고령자 독립생활 주거</text>
        <text x="286" y="64" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="21" fill="#e2d6b3">${subtitle}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2e7cd"/>
      ${['34-1', '34-2', '34-3'].map((number, i) => `<g transform="translate(${i * 80} 0)">
        <rect x="2" y="2" width="76" height="36" rx="4" fill="#31594f"/>
        <text x="40" y="30" font-family="WenQuanYi Zen Hei" font-size="27" text-anchor="middle" fill="#fff1cd">${number}</text>
      </g>`).join('')}
      <rect y="44" width="256" height="32" fill="#31594f"/>
      <text x="128" y="68" font-family="WenQuanYi Zen Hei" font-size="22" text-anchor="middle" fill="#fff4d8">공용 출입구</text>
      <rect y="80" width="256" height="32" fill="#f7edda"/>
      <text x="128" y="104" font-family="WenQuanYi Zen Hei" font-size="20" text-anchor="middle" fill="#385e55">천천히 · 함께 걷는 길</text>
      <g transform="translate(0 120)">
        <rect width="124" height="68" rx="4" fill="#fff2d4" stroke="#386252" stroke-width="3"/>
        <text x="62" y="24" font-family="WenQuanYi Zen Hei" font-size="22" text-anchor="middle" fill="#2e554a">우리집 소식</text>
        <path d="M12 35 H110 M12 46 H88 M12 56 H103" fill="none" stroke="#9b9d75" stroke-width="3"/>
      </g>
      <g transform="translate(128 120)">
        <rect width="124" height="68" rx="4" fill="#edf0d5" stroke="#386252" stroke-width="3"/>
        <text x="62" y="25" font-family="WenQuanYi Zen Hei" font-size="23" text-anchor="middle" fill="#315c4d">쉼 정원</text>
        <text x="62" y="50" font-family="WenQuanYi Zen Hei" font-size="15" text-anchor="middle" fill="#567357">이웃과 쉬어가요</text>
      </g>
      <rect y="196" width="128" height="28" fill="#35586b"/>
      <rect x="128" y="196" width="128" height="28" fill="#55714d"/>
      <text x="64" y="217" font-family="WenQuanYi Zen Hei" font-size="19" text-anchor="middle" fill="#fff2cf">일반</text>
      <text x="192" y="217" font-family="WenQuanYi Zen Hei" font-size="19" text-anchor="middle" fill="#fff2cf">재활용</text>
      <rect y="230" width="256" height="26" fill="#f1d9a1"/>
      <text x="128" y="250" font-family="WenQuanYi Zen Hei" font-size="19" text-anchor="middle" fill="#31594f">우편함 · MAIL</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 420, marks: false }),
  ]);
  return cached;
}

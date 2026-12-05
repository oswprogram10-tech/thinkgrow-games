import { PALETTE as P, drawing, woodTexture, brickTexture } from '../../style.mjs';

// Every image is byte-identical across the four branches. Only the main sign atlas is 512 px.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['신용협동조합', '우리 동네 신협', '#275d4e'],
        ['지역금융 지점', '함께하는 금융', '#284e68'],
        ['신용협동조합', '조합원 상담센터', '#244d68'],
        ['지역금융 지점', '든든한 이웃 금융', '#59435f'],
      ].map(([name, sub, bg], i) => `<g transform="translate(${i % 2 * 256},${Math.floor(i / 2) * 128})">
        <rect width="256" height="128" fill="${bg}"/>
        <rect x="4" y="4" width="248" height="120" rx="4" fill="none" stroke="#ceb070" stroke-width="2"/>
        <path d="M12 37L31 23L50 37ZM17 41H22V60H17ZM28 41H33V60H28ZM39 41H44V60H39ZM13 64H49V69H13Z" fill="#fff1ce"/>
        <text x="148" y="46" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" font-weight="bold" fill="#fff6de">${name}</text>
        <text x="148" y="68" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#eddaad">${sub}</text>
        <path d="M26 93H230" stroke="#ceb070" stroke-width="2"/>
        <text x="128" y="115" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#fff1ce">저축 · 대출 · 생활금융</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['14-21', '14-22', '14-31', '14-32'].map((number, i) => `<g transform="translate(${i % 2 * 128},${Math.floor(i / 2) * 36})">
        <rect x="2" y="2" width="124" height="32" rx="3" fill="${i % 2 ? '#244d68' : '#275d4e'}"/>
        <text x="64" y="26" text-anchor="middle" font-family="sans-serif" font-size="25" font-weight="bold" fill="#fff3d2">${number}</text>
      </g>`).join('')}
      <rect x="2" y="74" width="252" height="28" rx="3" fill="#275d4e"/>
      <text x="128" y="95" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff3d2">영업중 · 09:00–16:00</text>
      <text x="128" y="128" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#285966">직원 출입구</text>
      <g transform="translate(0,140)">
        <rect x="2" y="2" width="78" height="112" rx="4" fill="#dbd4bd"/>
        <rect x="6" y="5" width="70" height="22" rx="3" fill="#285966"/>
        <text x="41" y="22" text-anchor="middle" font-family="sans-serif" font-size="17" font-weight="bold" fill="#fff3d2">365 ATM</text>
        <rect x="12" y="33" width="58" height="37" rx="3" fill="#293e49"/>
        <rect x="17" y="37" width="48" height="27" rx="2" fill="#91c8bb"/>
        <text x="41" y="55" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="10" fill="#285966">환영합니다</text>
        <path d="M16 79H40M16 86H40M16 93H40" stroke="#778784" stroke-width="3"/>
        <path d="M49 82H66M17 105H65" stroke="#293e49" stroke-width="4"/>
      </g>
      <g transform="translate(88,140)">
        <rect x="2" y="2" width="164" height="64" rx="4" fill="#fff3d2" stroke="#ceb070" stroke-width="3"/>
        <text x="84" y="26" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#275d4e">금융 상담</text>
        <text x="84" y="51" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#285966">저축 · 대출 · 공제</text>
      </g>
      <text x="123" y="228" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#285966">종이</text>
      <text x="211" y="228" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#275d4e">재활용</text>
      <text x="171" y="251" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#59435f">조합원과 함께 자라는 마을</text>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <defs><g id="room"><rect width="128" height="128" fill="#9fcfc5"/>
        <path d="M0 0H12V111H0ZM116 0H128V111H116Z" fill="#eee1bf"/>
        <path d="M5 0V110M122 0V110" stroke="#d4c5a2" stroke-width="2"/>
      </g></defs>
      <g><use href="#room"/>
        <rect x="17" y="87" width="92" height="27" fill="#c2a06f"/>
        <rect x="15" y="83" width="96" height="6" rx="2" fill="#e4c695"/>
        <rect x="26" y="61" width="31" height="23" rx="2" fill="#4d686b"/>
        <rect x="30" y="65" width="23" height="15" fill="#c2e2d7"/>
        <path d="M41 84V87" stroke="#4d686b" stroke-width="3"/>
        <path d="M77 83V65H89V83M93 83V69H102V83" fill="#faf0ce" stroke="#a79577" stroke-width="2"/>
        <path d="M83 68V78M97 72V79" stroke="#75998d" stroke-width="2"/>
      </g>
      <g transform="translate(128,0)"><use href="#room"/>
        <rect x="18" y="91" width="44" height="22" rx="5" fill="#d7ba99"/>
        <rect x="21" y="74" width="38" height="27" rx="5" fill="#d7ba99"/>
        <path d="M23 113V122M57 113V122" stroke="#7c7d70" stroke-width="3"/>
        <rect x="75" y="100" width="29" height="4" fill="#bd9a67"/>
        <path d="M80 104V120M99 104V120" stroke="#7c7d70" stroke-width="3"/>
        <rect x="82" y="85" width="14" height="15" fill="#c89677"/>
        <path d="M89 85V65M89 76L80 69M89 77L99 68" stroke="#60856a" stroke-width="4"/>
      </g>
      <g transform="translate(0,128)"><use href="#room"/>
        <rect x="24" y="53" width="39" height="59" fill="#c6b087"/>
        <path d="M26 76H61M26 97H61" stroke="#8c8169" stroke-width="3"/>
        <path d="M32 57V72M41 57V72M52 56V72M34 81V93M44 81V93M54 81V93" stroke="#f3e7c8" stroke-width="5"/>
        <rect x="73" y="90" width="36" height="5" fill="#c3a175"/>
        <rect x="78" y="72" width="25" height="17" rx="2" fill="#546c75"/>
        <path d="M79 95V118M104 95V118" stroke="#8c8169" stroke-width="3"/>
      </g>
      <g transform="translate(128,128)"><use href="#room"/>
        <path d="M18 94H108" stroke="#d7ba8a" stroke-width="7"/>
        <path d="M23 98V120M102 98V120" stroke="#8c8169" stroke-width="3"/>
        <rect x="27" y="70" width="29" height="21" rx="2" fill="#546c75"/>
        <rect x="32" y="74" width="19" height="13" fill="#c2e2d7"/>
        <path d="M67 88L77 84L89 89L78 93Z" fill="#faf0ce"/>
        <path d="M91 93V77H101V93" fill="#c89677"/>
        <path d="M96 76V61M96 67L88 62M96 70L104 60" stroke="#60856a" stroke-width="3"/>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 350 }),
    brickTexture(P.sand, { size: 128, rows: 6, mortar: P.cream, seed: 350 }),
  ]);
}

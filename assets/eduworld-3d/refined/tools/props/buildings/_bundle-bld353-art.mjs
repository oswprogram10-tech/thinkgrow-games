import { drawing, woodTexture, brickTexture, PALETTE as P } from '../../style.mjs';

// The same five images are reused by all four offices. Only the sign atlas is 512 px.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['세무사사무소', '기장 · 세금신고 · 상담', '#285c4d', false],
        ['법률사무소', '법률상담 · 소송 · 자문', '#294f6a', true],
        ['세무사사무소', '든든한 우리 동네 세무', '#244d68', false],
        ['법률사무소', '생활 속의 든든한 법률', '#59435f', true],
      ].map(([name, sub, bg, law], i) => `<g transform="translate(${i % 2 * 256},${Math.floor(i / 2) * 128})">
        <rect width="256" height="128" rx="3" fill="${bg}"/>
        <rect x="4" y="4" width="248" height="120" rx="3" fill="none" stroke="#ceb070" stroke-width="2"/>
        ${law ? '<path d="M31 13V48M16 48H46M12 23H50M18 23L11 37H25ZM44 23L37 37H51Z" fill="none" stroke="#f4dfac" stroke-width="3"/>' : '<rect x="13" y="12" width="33" height="37" rx="3" fill="none" stroke="#f4dfac" stroke-width="3"/><path d="M19 20H40M19 28H24M30 28H35M19 36H24M30 36H35M19 43H39" stroke="#f4dfac" stroke-width="3"/>'}
        <text x="150" y="36" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" font-weight="bold" fill="#fff6de">${name}</text>
        <text x="150" y="54" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#eddaad">${sub}</text>
        <path d="M21 79H235" stroke="#ceb070" stroke-width="2"/>
        <text x="128" y="104" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff1ce">예약 상담 · 09:00–18:00</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['14-81', '14-82', '14-91', '14-92'].map((number, i) => `<g transform="translate(${i % 2 * 128},${Math.floor(i / 2) * 36})">
        <rect x="2" y="2" width="124" height="32" rx="3" fill="${i % 2 ? '#244d68' : '#285c4d'}"/>
        <text x="64" y="26" text-anchor="middle" font-family="sans-serif" font-size="25" font-weight="bold" fill="#fff3d2">${number}</text>
      </g>`).join('')}
      <rect x="2" y="74" width="252" height="28" rx="3" fill="#285c4d"/>
      <text x="128" y="95" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff3d2">상담중 · 평일 09:00–18:00</text>
      <text x="128" y="128" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#285966">직원 출입구</text>
      <g transform="translate(0,140)">
        <rect x="2" y="2" width="124" height="65" rx="3" fill="#fff2ce" stroke="#ceb070" stroke-width="3"/>
        <text x="64" y="27" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#285c4d">세무 상담</text>
        <text x="64" y="51" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#285966">기장 · 신고</text>
      </g>
      <g transform="translate(128,140)">
        <rect x="2" y="2" width="124" height="65" rx="3" fill="#fff2ce" stroke="#ceb070" stroke-width="3"/>
        <text x="64" y="27" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#294f6a">법률 상담</text>
        <text x="64" y="51" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#59435f">소송 · 자문</text>
      </g>
      <text x="64" y="228" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#285966">종이</text>
      <text x="192" y="228" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#285c4d">재활용</text>
      <text x="64" y="251" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#285966">서류함</text>
      <text x="192" y="251" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#59435f">예약 상담</text>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <defs><g id="pane"><rect width="128" height="128" fill="#9fcfc5"/>
        <path d="M0 0H9V115H0ZM119 0H128V115H119Z" fill="#eee1bf"/>
        <path d="M4 0V113M124 0V113" stroke="#d4c5a2" stroke-width="2"/>
      </g></defs>
      <g><use href="#pane"/>
        <rect x="16" y="92" width="95" height="25" fill="#c2a06f"/>
        <rect x="14" y="87" width="99" height="6" rx="2" fill="#e4c695"/>
        <rect x="25" y="64" width="33" height="23" rx="2" fill="#4d686b"/>
        <rect x="29" y="68" width="25" height="15" fill="#c2e2d7"/>
        <path d="M40 87V90" stroke="#4d686b" stroke-width="3"/>
        <path d="M71 87V68H84V87M90 87V72H102V87" fill="#faf0ce" stroke="#a79577" stroke-width="2"/>
        <path d="M75 73V82M95 76V83" stroke="#75998d" stroke-width="2"/>
      </g>
      <g transform="translate(128,0)"><use href="#pane"/>
        <rect x="22" y="52" width="44" height="65" fill="#c6b087"/>
        <path d="M24 77H64M24 99H64" stroke="#8c8169" stroke-width="3"/>
        <path d="M31 57V73M42 57V73M54 57V73M31 82V95M44 82V95M55 82V95" stroke="#f3e7c8" stroke-width="5"/>
        <path d="M73 98H109M91 98V71M77 77H105M81 77L76 89H86ZM101 77L96 89H106Z" fill="none" stroke="#b5985e" stroke-width="3"/>
      </g>
      <g transform="translate(0,128)"><use href="#pane"/>
        <rect x="19" y="91" width="43" height="22" rx="5" fill="#d7ba99"/>
        <rect x="22" y="74" width="37" height="27" rx="5" fill="#d7ba99"/>
        <path d="M25 113V122M56 113V122" stroke="#7c7d70" stroke-width="3"/>
        <rect x="76" y="99" width="28" height="4" fill="#bd9a67"/>
        <path d="M80 103V121M99 103V121" stroke="#7c7d70" stroke-width="3"/>
        <rect x="83" y="85" width="13" height="14" fill="#c89677"/>
        <path d="M89 85V65M89 76L80 69M89 77L99 68" stroke="#60856a" stroke-width="4"/>
      </g>
      <g transform="translate(128,128)"><use href="#pane"/>
        <rect x="21" y="64" width="40" height="53" rx="2" fill="#bec6bc"/>
        <path d="M22 81H60M22 99H60" stroke="#8a9c94" stroke-width="2"/>
        <path d="M36 73H46M36 90H46M36 108H46" stroke="#71877f" stroke-width="3"/>
        <rect x="72" y="98" width="35" height="5" fill="#c3a175"/>
        <path d="M76 103V120M103 103V120" stroke="#8c8169" stroke-width="3"/>
        <path d="M77 96L87 89L100 94L90 99Z" fill="#faf0ce"/>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 353 }),
    brickTexture(P.sand, { size: 128, rows: 6, mortar: P.cream, seed: 353 }),
  ]);
}

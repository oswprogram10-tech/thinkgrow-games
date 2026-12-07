import { PALETTE as P, drawing, woodTexture, brickTexture } from '../../style.mjs';

// The same six images are embedded in every model; only the sign atlas is 512 px.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['게임기', '전문점', '콘솔 · 게임 · 컨트롤러', '#315f55', false],
        ['전자', '부품점', '부품 · 공구 · 수리 상담', '#345e70', true],
        ['게임기', '전문점', '신작 체험 · 기기 점검', '#51476b', false],
        ['전자', '부품점', '회로 · 조립 · 전자 공작', '#31594d', true],
      ].map(([a, b, sub, bg, chip], i) => `<g transform="translate(${i % 2 * 256},${Math.floor(i / 2) * 128})">
        <rect width="256" height="128" fill="${bg}"/>
        <rect x="4" y="4" width="248" height="120" rx="5" fill="none" stroke="#ceb070" stroke-width="2"/>
        ${chip
          ? '<rect x="21" y="41" width="34" height="34" rx="3" fill="none" stroke="#f2ead6" stroke-width="4"/><path d="M27 31V40M39 31V40M50 31V40M27 76V86M39 76V86M50 76V86M10 47H20M10 59H20M10 70H20M56 47H66M56 59H66M56 70H66" stroke="#f2ead6" stroke-width="4"/><path d="M30 49H47V66H30Z" fill="#9fcfc5"/>'
          : '<path d="M23 46H53Q61 47 64 60L67 73Q68 82 60 82L49 72H28L18 82Q9 82 11 73L15 57Q17 46 23 46Z" fill="#f2ead6"/><path d="M23 54V69M16 61H30" stroke="#315f55" stroke-width="4"/><circle cx="52" cy="57" r="3" fill="#ce9678"/><circle cx="58" cy="64" r="3" fill="#345e70"/>'}
        <text x="156" y="45" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="32" font-weight="bold" fill="#fff3d2">${a}</text>
        <text x="156" y="80" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="31" font-weight="bold" fill="#fff3d2">${b}</text>
        <path d="M73 90H239" stroke="#ceb070" stroke-width="1.5"/>
        <text x="128" y="112" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#f0dea0">${sub}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['10-61', '10-62', '10-71', '10-72'].map((t, i) => `<g transform="translate(${i % 2 * 128},${Math.floor(i / 2) * 32})"><rect x="2" y="2" width="124" height="28" rx="3" fill="${i < 2 ? '#315f55' : '#345e70'}"/><text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-size="23" font-weight="bold" fill="#fff3d2">${t}</text></g>`).join('')}
      <rect x="2" y="66" width="252" height="28" rx="3" fill="#315f55"/>
      <text x="128" y="87" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff3d2">영업중 · 10–19시</text>
      <text x="128" y="120" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#345e70">직원 출입구</text>
      <g transform="translate(0,128)"><rect x="2" y="2" width="124" height="60" rx="4" fill="#51476b"/><text x="64" y="26" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff3d2">신작 체험</text><text x="64" y="50" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#e1c58b">콘솔 · 게임 · 수리</text></g>
      <g transform="translate(128,128)"><rect x="2" y="2" width="124" height="60" rx="4" fill="#345e70"/><text x="64" y="26" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff3d2">전자 공작</text><text x="64" y="50" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#e1c58b">부품 · 공구 · 상담</text></g>
      <text x="64" y="216" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#315f55">종이</text>
      <text x="192" y="216" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#345e70">재활용</text>
      <text x="64" y="246" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#51476b">체험 환영</text>
      <text x="192" y="246" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#345e70">수리 접수</text>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <defs>
        <g id="room"><rect width="128" height="128" fill="#9fcfc5"/><path d="M0 110H128V128H0Z" fill="#d7bc93"/><path d="M9 37H119M9 91H119M9 111H119" stroke="#b28c5e" stroke-width="3"/><path d="M14 93V110M115 93V110" stroke="#88694e" stroke-width="3"/></g>
        <g id="pad"><path d="M10 0H32Q39 0 41 10L44 23Q44 29 38 29L29 22H13L6 29Q0 29 0 23L3 9Q4 0 10 0Z" fill="#f2ead6"/><path d="M10 6V17M5 11H16" stroke="#344c60" stroke-width="3"/><circle cx="31" cy="7" r="2.4" fill="#ce9678"/><circle cx="37" cy="13" r="2.4" fill="#51476b"/></g>
        <g id="chip"><rect x="4" y="4" width="22" height="22" rx="2" fill="#344c60"/><path d="M8 0V4M15 0V4M22 0V4M8 26V30M15 26V30M22 26V30M0 8H4M0 15H4M0 22H4M26 8H30M26 15H30M26 22H30" stroke="#c5a56c" stroke-width="2"/><rect x="9" y="9" width="12" height="12" fill="#7c9d83"/></g>
      </defs>
      <g><use href="#room"/><rect x="16" y="50" width="22" height="38" rx="3" fill="#f2ead6"/><path d="M20 57H34M20 63H34M29 69V82" stroke="#344c60" stroke-width="3"/><use href="#pad" x="58" y="58"/>${[17, 42, 67, 92].map((x, i) => `<rect x="${x}" y="10" width="17" height="25" rx="1" fill="${['#b0d0e0', '#ccbfe2', '#e0bb94', '#f2ead6'][i]}"/><path d="M${x + 3} 15H${x + 14}M${x + 3} 29H${x + 14}" stroke="#51476b" stroke-width="2"/>`).join('')}<path d="M17 103H44M64 103H107" stroke="#f2ead6" stroke-width="5"/></g>
      <g transform="translate(128,0)"><use href="#room"/><rect x="15" y="51" width="43" height="32" rx="2" fill="#344c60"/><rect x="19" y="55" width="35" height="23" fill="#b0d0e0"/><path d="M21 72L30 63L38 69L47 59L53 66" fill="none" stroke="#f2ead6" stroke-width="2"/><path d="M36 84V90" stroke="#344c60" stroke-width="4"/><use href="#pad" x="67" y="58"/><rect x="20" y="12" width="27" height="22" rx="2" fill="#ccbfe2"/><rect x="57" y="12" width="22" height="22" rx="2" fill="#e0bb94"/><rect x="89" y="12" width="20" height="22" rx="2" fill="#f2ead6"/><path d="M22 102H107" stroke="#f2ead6" stroke-width="5"/></g>
      <g transform="translate(0,128)"><use href="#room"/><use href="#chip" x="17" y="54"/><use href="#chip" x="75" y="54"/>${[17, 48, 79].map((x, i) => `<rect x="${x}" y="12" width="25" height="22" fill="${i % 2 ? '#d7bc93' : '#f2ead6'}"/><path d="M${x + 5} 18H${x + 20}M${x + 5} 25H${x + 20}" stroke="#b28c5e" stroke-width="2"/>`).join('')}<path d="M18 103H52M76 103H110" stroke="#f2ead6" stroke-width="5"/></g>
      <g transform="translate(128,128)"><use href="#room"/><rect x="16" y="51" width="31" height="36" rx="3" fill="#d7bc93"/><rect x="21" y="56" width="21" height="14" fill="#344c60"/><path d="M24 60H39" stroke="#9fcfc5" stroke-width="2"/><circle cx="32" cy="78" r="5" fill="#344c60"/><rect x="66" y="58" width="46" height="28" fill="#7c9d83"/><use href="#chip" x="72" y="57"/><path d="M102 62V81M107 62V81" stroke="#c5a56c" stroke-width="2"/><path d="M20 13V32M32 13V32M44 13V32M70 13V32M89 13V32M104 13V32" stroke="#344c60" stroke-width="3"/><path d="M17 20H47M68 20H108" stroke="#ce9678" stroke-width="6"/><path d="M17 103H52M67 103H112" stroke="#f2ead6" stroke-width="5"/></g>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128">
      <rect width="128" height="128" fill="#ffffff"/>
      <path d="M0 0H128M0 32H128M0 64H128M0 96H128M0 128H128M0 0V32M43 0V32M86 0V32M21 32V64M64 32V64M107 32V64M0 64V96M43 64V96M86 64V96M21 96V128M64 96V128M107 96V128" fill="none" stroke="#d9dedb" stroke-width="1"/>
    </svg>`, 128, 128),
    woodTexture('oak', { size: 128, marks: false, seed: 287 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 287 }),
  ]);
}

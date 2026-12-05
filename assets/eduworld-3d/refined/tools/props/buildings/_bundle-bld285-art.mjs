import { PALETTE as P, drawing, brickTexture, woodTexture } from '../../style.mjs';

// All four shops embed the same six images; only the main sign atlas exceeds 256 px.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['컴퓨터가게', 'PC · 노트북 · 수리', '#315f55', false],
        ['휴대전화', '판매점 · 개통 상담', '#345e70', true],
        ['컴퓨터가게', '조립 · 점검 · 업그레이드', '#344c69', false],
        ['휴대전화', '판매점 · 기기 체험', '#514d70', true],
      ].map(([name, sub, bg, phone], i) => `<g transform="translate(${i % 2 * 256},${Math.floor(i / 2) * 128})">
        <rect width="256" height="128" fill="${bg}"/>
        <rect x="4" y="4" width="248" height="120" rx="5" fill="none" stroke="#ceb070" stroke-width="2"/>
        ${phone
          ? '<rect x="18" y="29" width="31" height="55" rx="5" fill="none" stroke="#f2ead6" stroke-width="4"/><path d="M28 35H39M30 77H37" stroke="#f2ead6" stroke-width="3"/><rect x="24" y="43" width="19" height="24" rx="2" fill="#9fcfc5"/>'
          : '<path d="M14 32H57V64H14ZM35 65V79M24 80H46" stroke="#f2ead6" stroke-width="4" fill="none"/><path d="M20 40H49V56H20Z" fill="#9fcfc5"/>'}
        ${phone
          ? `<text x="156" y="47" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="31" font-weight="bold" fill="#fff3d2">${name}</text><text x="156" y="80" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="28" font-weight="bold" fill="#fff3d2">판매점</text><path d="M73 89H239" stroke="#ceb070" stroke-width="1.5"/><text x="156" y="112" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#f0dea0">${i > 1 ? '개통 · 상담 · 기기 체험' : '개통 · 요금 상담'}</text>`
          : `<text x="156" y="57" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" font-weight="bold" fill="#fff3d2">${name}</text><path d="M73 71H239" stroke="#ceb070" stroke-width="1.5"/><text x="156" y="96" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#f0dea0">${sub}</text>`}
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['10-21', '10-22', '10-31', '10-32'].map((t, i) => `<g transform="translate(${i % 2 * 128},${Math.floor(i / 2) * 32})"><rect x="2" y="2" width="124" height="28" rx="3" fill="${i < 2 ? '#315f55' : '#345e70'}"/><text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-size="23" font-weight="bold" fill="#fff3d2">${t}</text></g>`).join('')}
      <rect x="2" y="66" width="252" height="28" rx="3" fill="#315f55"/>
      <text x="128" y="87" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff3d2">영업중 · 10–19시</text>
      <text x="128" y="120" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#345e70">직원 출입구</text>
      <g transform="translate(0,128)"><rect x="2" y="2" width="124" height="60" rx="4" fill="#315f55"/><text x="64" y="26" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff3d2">PC 수리</text><text x="64" y="50" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#e1c58b">조립 · 점검 · 상담</text></g>
      <g transform="translate(128,128)"><rect x="2" y="2" width="124" height="60" rx="4" fill="#345e70"/><text x="64" y="26" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff3d2">휴대전화</text><text x="64" y="50" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#e1c58b">개통 · 요금 상담</text></g>
      <text x="64" y="216" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#315f55">종이</text>
      <text x="192" y="216" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#345e70">재활용</text>
      <text x="64" y="246" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#315f55">수리 접수</text>
      <text x="192" y="246" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#345e70">체험 환영</text>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <defs>
        <g id="room"><rect width="128" height="128" fill="#9fcfc5"/><path d="M0 110H128V128H0Z" fill="#d7bc93"/><path d="M7 89H121M7 111H121" stroke="#b28c5e" stroke-width="4"/><path d="M13 91V110M115 91V110" stroke="#88694e" stroke-width="3"/></g>
        <g id="monitor"><rect width="43" height="30" rx="2" fill="#344c60"/><rect x="4" y="4" width="35" height="21" fill="#b0d0e0"/><path d="M22 31V37M12 38H32" stroke="#344c60" stroke-width="4"/><path d="M7 19L17 10L25 17L31 12L37 19" stroke="#e9ebd4" stroke-width="2" fill="none"/></g>
        <g id="phone"><rect width="19" height="35" rx="3" fill="#344c60"/><rect x="3" y="5" width="13" height="23" rx="1" fill="#c0a8d5"/><path d="M7 3H12M8 31H11" stroke="#f2ead6" stroke-width="1.5"/></g>
      </defs>
      <g><use href="#room"/><use href="#monitor" x="15" y="50"/><use href="#monitor" x="69" y="50"/><path d="M17 103H55M72 103H111" stroke="#f2ead6" stroke-width="5"/><rect x="16" y="13" width="20" height="21" rx="2" fill="#e0bb94"/><rect x="44" y="13" width="20" height="21" rx="2" fill="#b0d0e0"/><rect x="72" y="13" width="20" height="21" rx="2" fill="#ccbfe2"/><path d="M12 37H116" stroke="#b28c5e" stroke-width="3"/></g>
      <g transform="translate(128,0)"><use href="#room"/><rect x="16" y="52" width="28" height="35" rx="2" fill="#f2ead6"/><circle cx="30" cy="66" r="8" fill="#344c60"/><circle cx="30" cy="66" r="4" fill="#8fb8bb"/><path d="M21 80H39" stroke="#b1a487" stroke-width="2"/><use href="#monitor" x="65" y="49"/><path d="M62 103H112" stroke="#f2ead6" stroke-width="5"/><rect x="20" y="15" width="84" height="17" rx="2" fill="#344c60"/><path d="M28 20H95M28 25H95" stroke="#b0d0e0" stroke-width="2"/></g>
      <g transform="translate(0,128)"><use href="#room"/>${[18, 48, 78].map((x, i) => `<use href="#phone" x="${x}" y="51"/><path d="M${x - 2} 88H${x + 22}L${x + 18} 83H${x + 2}Z" fill="#f2ead6"/>`).join('')}<rect x="14" y="16" width="27" height="17" rx="2" fill="#ccbfe2"/><rect x="51" y="16" width="27" height="17" rx="2" fill="#e0bb94"/><rect x="88" y="16" width="23" height="17" rx="2" fill="#f2ead6"/><path d="M12 36H116" stroke="#b28c5e" stroke-width="3"/></g>
      <g transform="translate(128,128)"><use href="#room"/><rect x="16" y="45" width="42" height="42" rx="3" fill="#344c60"/><rect x="20" y="50" width="34" height="30" fill="#b0d0e0"/><use href="#phone" x="77" y="51"/><path d="M74 88H100L96 83H78Z" fill="#f2ead6"/><path d="M20 17H33V32H20ZM43 17H56V32H43ZM66 17H79V32H66ZM89 17H102V32H89Z" stroke="#e0bb94" stroke-width="4" fill="#ccbfe2"/><path d="M12 37H116" stroke="#b28c5e" stroke-width="3"/></g>
    </svg>`, 256, 256),
    // Fine slate joints keep the measured roof colour; a broad dark texture washed it out in comparison 2.
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128">
      <rect width="128" height="128" fill="#ffffff"/>
      <path d="M0 0H128M0 32H128M0 64H128M0 96H128M0 128H128M0 0V32M43 0V32M86 0V32M21 32V64M64 32V64M107 32V64M0 64V96M43 64V96M86 64V96M21 96V128M64 96V128M107 96V128" fill="none" stroke="#d9dedb" stroke-width="1"/>
      <path d="M1 2H127M1 34H127M1 66H127M1 98H127" stroke="#f4f6f2" stroke-width="1"/>
    </svg>`, 128, 128),
    woodTexture('oak', { size: 128, marks: false, seed: 285 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 285 }),
  ]);
}

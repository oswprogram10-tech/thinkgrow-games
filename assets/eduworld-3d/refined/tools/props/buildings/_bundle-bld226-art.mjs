import { drawing, roofTexture, woodTexture, brickTexture, PALETTE as P } from '../../style.mjs';

// The entire bundle shares these six images. Only the large Korean sign atlas is 512 px.
let shared;
export function scienceTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
      ${[
        ['#245747', '우주과학관', '우주를 향한 작은 호기심'],
        ['#234460', '우주과학관', '별과 행성을 만나는 여행'],
        ['#353f69', '천체투영관', '오늘 밤 별빛을 만나요'],
        ['#50375e', '천체투영관', '돔 안에서 떠나는 우주여행'],
      ].map(([bg, title, subtitle], i) => `<g transform="translate(0,${i * 128})">
        <rect width="512" height="128" fill="${bg}"/>
        <rect x="5" y="5" width="502" height="118" rx="5" fill="none" stroke="#d8ad61" stroke-width="3"/>
        <ellipse cx="52" cy="58" rx="33" ry="12" transform="rotate(-28 52 58)" fill="none" stroke="#ecd494" stroke-width="3"/>
        <circle cx="52" cy="58" r="19" fill="#eed8a0"/>
        <path d="M76 23V35M70 29H82" stroke="#fff1c5" stroke-width="3"/>
        <text x="296" y="65" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="57" font-weight="bold" fill="#fff0c6">${title}</text>
        <text x="296" y="104" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#f0d697">${subtitle}</text>
      </g>`).join('')}
    </svg>`, 512, 512),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f4dfac"/>
      <rect x="2" y="2" width="252" height="50" rx="3" fill="#25495b"/>
      <text x="128" y="25" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff0c8">관람 안내 09–18시</text>
      <text x="128" y="45" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#fff0c8">매주 월요일 휴관</text>
      ${['09-1', '09-2', '10-1', '10-2'].map((t, i) => `<rect x="${i * 64 + 2}" y="57" width="60" height="38" rx="3" fill="${['#245747', '#234460', '#353f69', '#50375e'][i]}"/><text x="${i * 64 + 32}" y="84" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff0c8">${t}</text>`).join('')}
      <text x="128" y="126" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#25495b">직원 출입구</text>
      <rect x="2" y="140" width="252" height="35" rx="3" fill="#25495b"/>
      <text x="128" y="165" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff0c8">어서 오세요</text>
      <rect x="2" y="181" width="124" height="35" rx="3" fill="#234460"/>
      <text x="64" y="206" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff0c8">재활용</text>
      <rect x="130" y="181" width="124" height="35" rx="3" fill="#245747"/>
      <text x="192" y="206" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff0c8">일반</text>
      <text x="128" y="246" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#25495b">오늘의 별자리 14:00</text>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#eed9a6"/>
      <rect width="80" height="160" fill="#254e60"/>
      <path d="M29 89L31 45Q40 18 49 45L51 89L40 81Z" fill="#f4e8c7"/>
      <path d="M30 65L19 88L30 83M50 65L61 88L50 83" fill="#d7a65f"/>
      <circle cx="40" cy="54" r="7" fill="#76b5b1"/>
      <path d="M33 89L40 114L47 89" fill="#e7ac5f"/>
      <text x="40" y="143" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#fff0c7">우주 탐험</text>
      <rect x="88" width="80" height="160" fill="#353f69"/>
      <path d="M100 51L119 77L148 64L141 33M119 77L128 109L151 121" fill="none" stroke="#a5bbc7" stroke-width="2"/>
      ${[[100,51],[119,77],[148,64],[141,33],[128,109],[151,121]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#f7dea0"/>`).join('')}
      <text x="128" y="146" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#fff0c7">별빛 여행</text>
      <rect x="176" width="80" height="160" fill="#50375e"/>
      <circle cx="216" cy="66" r="24" fill="#d9b477"/>
      <ellipse cx="216" cy="66" rx="35" ry="10" fill="none" stroke="#f6dfa6" stroke-width="4" transform="rotate(-26 216 66)"/>
      <path d="M193 27V39M187 33H199M241 104V116M235 110H247" stroke="#f6dfa6" stroke-width="2"/>
      <text x="216" y="146" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#fff0c7">행성 이야기</text>
      <rect x="3" y="168" width="122" height="85" rx="3" fill="#254e60"/>
      <circle cx="25" cy="199" r="11" fill="#e1b870"/>
      ${[0,1,2,3,4].map(i => `<ellipse cx="25" cy="199" rx="${24+i*13}" ry="${10+i*7}" fill="none" stroke="#a2beb8" stroke-width="1"/><circle cx="${48+i*13}" cy="${189+i*3}" r="${3+i%3}" fill="${i%2 ? '#e6be9d' : '#a7ccc2'}"/>`).join('')}
      <text x="64" y="242" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#fff0c7">태양계 교실</text>
      <rect x="131" y="168" width="122" height="85" rx="3" fill="#353f69"/>
      <path d="M146 206Q192 158 238 206L238 216H146Z" fill="#e8d8ab"/>
      <path d="M151 209L169 190L192 201L217 187L234 208" fill="none" stroke="#7b9fba" stroke-width="2"/>
      <text x="192" y="242" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#fff0c7">돔 상영 안내</text>
    </svg>`, 256, 256),
    roofTexture(P.white, { size: 128, rows: 7, seed: 226 }),
    woodTexture('oak', { size: 128, marks: false, seed: 226 }),
    brickTexture(P.sand, { size: 128, rows: 7, mortar: P.cream, seed: 226 }),
  ]);
}

import { drawing } from '../../style.mjs';

let shared;

export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
      ${[
        ['관광버스 여객안내동', '관광 안내 · 승차권 발권', '#205b43', '#e9cd87'],
        ['관광버스 승차안내', '노선 안내 · 편안한 여행', '#244d67', '#eed18c'],
        ['장거리버스 휴게터미널', '장거리 노선 · 잠시 쉬어가는 곳', '#80513b', '#f0d38f'],
        ['장거리버스 종합휴게소', '승차권 · 편의시설 안내', '#315b68', '#efd18b'],
      ].map(([title, sub, bg, gold], i) => `<g transform="translate(0 ${i * 128})">
        <rect width="512" height="128" fill="${bg}"/>
        <rect x="7" y="7" width="498" height="114" rx="8" fill="none" stroke="${gold}" stroke-width="4"/>
        <path d="M35 36h46a7 7 0 0 1 7 7v31H28V43a7 7 0 0 1 7-7zm3 7v18h15V43zm22 0v18h19V43zM39 76a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm36 0a5 5 0 1 0 0 10 5 5 0 0 0 0-10z" fill="#fff3d8"/>
        <text x="300" y="62" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${i === 2 ? 32 : 35}" fill="#fff6df">${title}</text>
        <text x="300" y="94" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="${gold}">${sub}</text>
      </g>`).join('')}
    </svg>`, 512, 512),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['관광 노선 안내', '마을 순환  ·  10분', '전망대  ·  18분', '온천마을  ·  32분', '#28634f'],
        ['관광버스 승차권', '시내 관광  ·  1번', '해안 코스  ·  2번', '산책 코스  ·  3번', '#315e77'],
        ['장거리 운행 안내', '서울  ·  09:10', '부산  ·  10:25', '강릉  ·  11:40', '#85523c'],
        ['휴게터미널 안내', '출발  ·  1번 승강장', '매표소  ·  왼쪽', '휴게실  ·  24시간', '#35666c'],
      ].map(([title, a, b, c, bg], i) => `<g transform="translate(${i % 2 * 256} ${Math.floor(i / 2) * 128})">
        <rect x="3" y="3" width="250" height="122" rx="5" fill="#fff9e9" stroke="#d4bd8a" stroke-width="3"/>
        <path d="M5 8a4 4 0 0 1 4-4h238a4 4 0 0 1 4 4v23H5z" fill="${bg}"/>
        <text x="128" y="23" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" font-weight="bold" fill="#fff5dc">${title}</text>
        <path d="M16 43h224M16 69h224M16 95h224" stroke="#ddd2b7" stroke-width="1"/>
        <text x="18" y="59" font-family="WenQuanYi Zen Hei" font-size="16" fill="#455349">${a}</text>
        <text x="18" y="85" font-family="WenQuanYi Zen Hei" font-size="16" fill="#455349">${b}</text>
        <text x="18" y="112" font-family="WenQuanYi Zen Hei" font-size="16" fill="#455349">${c}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
      <rect width="256" height="128" fill="#fff7e6"/>
      ${[
        ['12-3', '#215b43'], ['01', '#31566a'],
        ['승차 안내', '#315e4c'], ['출입구', '#31566a'],
        ['직원 전용', '#76503c'], ['휴게실', '#315e68'],
        ['영업중', '#28634f'], ['출구 →', '#31566a'],
      ].map(([text, color], i) => {
        const x = i % 2 * 128, y = Math.floor(i / 2) * 32;
        return `<g transform="translate(${x} ${y})"><rect x="2" y="2" width="124" height="28" rx="3" fill="${color}"/><text x="64" y="23" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${text.length > 4 ? 17 : 21}" font-weight="bold" fill="#fff6df">${text}</text></g>`;
      }).join('')}
    </svg>`, 256, 128),
  ]);
}

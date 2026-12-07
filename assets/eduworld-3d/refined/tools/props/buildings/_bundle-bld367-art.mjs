import { drawing, woodTexture } from '../../style.mjs';

// Every model embeds the same six images; the signs select cells of these atlases.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${['관광버스 여객안내동', '관광버스 여객안내동', '장거리버스 휴게터미널', '장거리버스 휴게터미널'].map((name, i) => `<g transform="translate(0 ${i * 64})">
        <rect width="512" height="64" rx="3" fill="${['#275d50', '#2c4d70', '#24655f', '#416c45'][i]}"/>
        <rect x="3" y="3" width="506" height="58" rx="2" fill="none" stroke="#dfc28d" stroke-width="2"/>
        <rect x="17" y="11" width="39" height="35" rx="6" fill="#fff2d3"/>
        <rect x="22" y="16" width="29" height="15" rx="2" fill="#60958a"/>
        <circle cx="25" cy="48" r="4" fill="#fff2d3"/><circle cx="48" cy="48" r="4" fill="#fff2d3"/>
        <path d="M24 38H30M44 38H50" stroke="#a5673e" stroke-width="3"/>
        <text x="283" y="33" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${i >= 2 ? 31 : 33}" fill="#fff4db">${name}</text>
        <text x="283" y="53" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#e7ca93">${['단체 관광 안내 · A', '관광버스 승하차 · B', '장거리 승객 쉼터 · A', '휴게 · 매점 · 승차권 · B'][i]}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['01-7A', '01-7B', '01-8A', '01-8B'].map((text, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 32})">
        <rect x="2" y="2" width="124" height="28" rx="3" fill="${['#275d50', '#2c4d70', '#24655f', '#416c45'][i]}"/>
        <text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-size="23" font-weight="bold" fill="#fff3d5">${text}</text>
      </g>`).join('')}
      <rect x="2" y="66" width="124" height="28" fill="#275d50"/><rect x="130" y="66" width="124" height="28" fill="#2c4d70"/>
      <text x="64" y="87" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff4db">출발 →</text>
      <text x="192" y="87" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff4db">← 도착</text>
      <text x="128" y="118" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#2c4d70">관계자 출입구</text>
      <rect x="2" y="130" width="252" height="28" rx="2" fill="#2c4d70"/>
      <text x="128" y="151" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff4db">승차권 · 교통카드</text>
      <text x="64" y="182" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#275d50">종이</text>
      <text x="192" y="182" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#2c4d70">재활용</text>
      <rect x="2" y="194" width="124" height="28" fill="#275d50"/><rect x="130" y="194" width="124" height="28" fill="#24655f"/>
      <text x="64" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff4db">출입구</text>
      <text x="192" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff4db">버스 안내</text>
      <text x="64" y="246" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#2c4d70">매표소</text>
      <text x="192" y="246" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#24655f">노선도</text>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f3ead5"/>
      <rect x="3" y="3" width="250" height="122" rx="4" fill="#c8dfcf"/>
      <text x="128" y="26" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" font-weight="bold" fill="#275d50">우리 동네 버스 노선</text>
      <path d="M22 53H194V101H67V72H232M22 99H117V46H231" fill="none" stroke="#33796d" stroke-width="5"/>
      <path d="M24 54H193V101H67" fill="none" stroke="#cf8756" stroke-width="3"/>
      ${[[35, 53], [83, 53], [145, 53], [193, 74], [167, 101], [98, 101], [67, 83], [117, 72], [231, 46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff5de" stroke="#33796d" stroke-width="2"/>`).join('')}
      <circle cx="117" cy="53" r="7" fill="#d98d52" stroke="#fff5de" stroke-width="2"/>
      <text x="135" y="85" font-family="WenQuanYi Zen Hei" font-size="14" fill="#275d50">현 위치</text>
      <rect x="3" y="131" width="122" height="122" rx="3" fill="#2c4d70"/>
      <text x="64" y="153" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff3d5">버스 시간표</text>
      ${['서울  09:10', '부산  10:20', '대전  11:35', '광주  12:10'].map((s, i) => `<text x="64" y="${177 + i * 22}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="${i ? '#fff3d5' : '#e8c47e'}">${s}</text>`).join('')}
      <rect x="131" y="131" width="122" height="122" rx="3" fill="#24655f"/>
      <text x="192" y="155" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff3d5">승차권 발매</text>
      <rect x="147" y="168" width="90" height="42" rx="3" fill="#fff3d5"/>
      <path d="M158 177V200M164 177V200M173 177V200M177 177V200M184 177V200M194 177V200M202 177V200M208 177V200M216 177V200M224 177V200" stroke="#2c4d70" stroke-width="2"/>
      <text x="192" y="234" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff3d5">카드를 대주세요</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 367, marks: false }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="192">
      ${[['관광버스', '여객안내'], ['관광버스', '여객안내'], ['장거리버스', '휴게터미널'], ['장거리버스', '휴게터미널']].map((lines, i) => `<g transform="translate(${i % 2 * 256} ${Math.floor(i / 2) * 96})">
        <rect width="256" height="96" rx="3" fill="${['#275d50', '#2c4d70', '#24655f', '#416c45'][i]}"/>
        <rect x="3" y="3" width="250" height="90" rx="2" fill="none" stroke="#dfc28d" stroke-width="2"/>
        <text x="128" y="36" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="32" font-weight="bold" fill="#fff4db">${lines[0]}</text>
        <text x="128" y="70" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="32" font-weight="bold" fill="#fff4db">${lines[1]}</text>
        <text x="128" y="88" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#e7ca93">${['TOUR BUS · A', 'TOUR BUS · B', 'INTERCITY REST · A', 'INTERCITY REST · B'][i]}</text>
      </g>`).join('')}
    </svg>`, 512, 192),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      ${[
        ['관광 안내', '경주  08:30', '전주  09:10', '속초  10:00', '여수  11:20'],
        ['단체 승차', '1호차  A구역', '2호차  B구역', '3호차  C구역', '4호차  D구역'],
        ['장거리 출발', '부산  09:40', '강릉  10:15', '광주  11:00', '포항  12:30'],
        ['휴게 안내', '매점  24시간', '수유실  안쪽', '샤워실  뒤편', '탑승  15분 전'],
      ].map((lines, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 128})">
        <rect width="128" height="128" rx="3" fill="${['#275d50', '#2c4d70', '#24655f', '#416c45'][i]}"/>
        <rect x="3" y="3" width="122" height="122" rx="2" fill="none" stroke="#e0c28d" stroke-width="2"/>
        <text x="64" y="24" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" font-weight="bold" fill="#fff3d5">${lines[0]}</text>
        <path d="M12 32H116" stroke="#dfbe82" stroke-width="1"/>
        ${lines.slice(1).map((line, j) => `<text x="64" y="${52 + j * 22}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="${j ? '#fff3d5' : '#e7c478'}">${line}</text>`).join('')}
      </g>`).join('')}
    </svg>`, 256, 256),
  ]);
}

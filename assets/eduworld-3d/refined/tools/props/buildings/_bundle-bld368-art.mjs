import { drawing, woodTexture } from '../../style.mjs';

const colors = ['#275d50', '#284966', '#85533f', '#30646a'];
const font = 'font-family="WenQuanYi Zen Hei"';
const names = ['택시 승차장 대합동', '택시 승차장 대합동', '전세버스 승하차센터', '전세버스 승하차센터'];
const subtitles = ['우리 동네 안심 택시 · A', '편안하게 기다리는 곳 · B', '설레는 여행의 시작 · A', '함께 떠나는 즐거운 여행 · B'];
function vehicle(bus, x, y, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="#fff1ce">
    ${bus ? '<rect x="2" y="4" width="47" height="27" rx="5"/><path d="M7 9H44V20H7Z" fill="#527b76"/><path d="M18 9V20M32 9V20" stroke="#fff1ce" stroke-width="2"/>' : '<path d="M3 17L9 8H38L45 17H49V31H0V20Z"/><path d="M12 11H23V19H8ZM26 11H35L41 19H26Z" fill="#527b76"/><rect x="20" y="3" width="11" height="4" rx="1"/>'}
    <circle cx="10" cy="31" r="5" fill="#284552"/><circle cx="39" cy="31" r="5" fill="#284552"/>
    <circle cx="10" cy="31" r="2"/><circle cx="39" cy="31" r="2"/>
  </g>`;
}
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${names.map((name, i) => `<g transform="translate(0 ${i * 64})">
        <rect width="512" height="64" rx="3" fill="${colors[i]}"/>
        <rect x="3" y="3" width="506" height="58" rx="2" fill="none" stroke="#e2c58e" stroke-width="2"/>
        ${vehicle(i > 1, 15, 13, .95)}
        <text x="286" y="32" text-anchor="middle" ${font} font-weight="bold" font-size="30" fill="#fff4db">${name}</text>
        <text x="286" y="53" text-anchor="middle" ${font} font-size="15" fill="#e8cb94">${subtitles[i]}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['1-09A', '1-09B', '1-10A', '1-10B'].map((text, i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 32})">
        <rect x="2" y="2" width="124" height="28" rx="3" fill="${colors[i]}"/>
        <text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="23" fill="#fff3d5">${text}</text>
      </g>`).join('')}
      ${['승차 →', '← 하차'].map((t, i) => `<rect x="${i * 128 + 2}" y="66" width="124" height="28" fill="${colors[i]}"/>
        <text x="${i * 128 + 64}" y="87" text-anchor="middle" ${font} font-size="22" fill="#fff4db">${t}</text>`).join('')}
      <text x="128" y="118" text-anchor="middle" ${font} font-size="23" fill="#284966">관계자 출입구</text>
      ${['택시 호출', '승차권 안내'].map((t, i) => `<rect x="${i * 128 + 2}" y="130" width="124" height="28" fill="${colors[i * 2]}"/>
        <text x="${i * 128 + 64}" y="151" text-anchor="middle" ${font} font-size="21" fill="#fff4db">${t}</text>`).join('')}
      ${['종이', '재활용'].map((t, i) => `<text x="${i * 128 + 64}" y="182" text-anchor="middle" ${font} font-size="22" fill="${colors[i]}">${t}</text>`).join('')}
      ${['대기실', '짐 보관'].map((t, i) => `<rect x="${i * 128 + 2}" y="194" width="124" height="28" fill="${colors[i + 2]}"/>
        <text x="${i * 128 + 64}" y="215" text-anchor="middle" ${font} font-size="22" fill="#fff4db">${t}</text>`).join('')}
      ${['출입구', '안내'].map((t, i) => `<rect x="${i * 128 + 2}" y="226" width="124" height="28" fill="${colors[i]}"/>
        <text x="${i * 128 + 64}" y="247" text-anchor="middle" ${font} font-size="22" fill="#fff4db">${t}</text>`).join('')}
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['택시 이용 안내', '버스 승차 안내'].map((title, i) => `<g transform="translate(0 ${i * 128})">
        <rect x="3" y="3" width="250" height="122" rx="4" fill="${colors[i * 2]}"/>
        <text x="128" y="26" text-anchor="middle" ${font} font-size="23" font-weight="bold" fill="#fff4db">${title}</text>
        <path d="M12 35H244" stroke="#dfbd77" stroke-width="2"/>
        ${(i ? ['09:00   시내 관광   01', '10:30   체험 학습   02', '13:00   마을 여행   03'] : ['도착 순서대로 승차해요', '안전띠를 꼭 착용해요', '분실물은 안내실로']).map((line, k) => `<text x="128" y="${59 + k * 25}" text-anchor="middle" ${font} font-size="18" fill="${k ? '#fff4db' : '#e5c572'}">${line}</text>`).join('')}
      </g>`).join('')}
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 368, marks: false }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="192">
      ${names.map((name, i) => `<g transform="translate(${i % 2 * 256} ${Math.floor(i / 2) * 96})">
        <rect width="256" height="96" fill="${colors[i]}"/>
        <rect x="3" y="3" width="250" height="90" rx="2" fill="none" stroke="#e2c58e" stroke-width="2"/>
        ${vehicle(i > 1, 103, 7, 1)}
        <text x="128" y="67" text-anchor="middle" ${font} font-weight="bold" font-size="${i < 2 ? 27 : 24}" fill="#fff4db">${i < 2 ? '택시 승차장' : '전세버스 센터'}</text>
        <text x="128" y="86" text-anchor="middle" ${font} font-size="16" fill="#e8cb94">${i < 2 ? '대합동 · TAXI' : '승하차 안내 · BUS'}</text>
      </g>`).join('')}
    </svg>`, 512, 192),
  ]);
}

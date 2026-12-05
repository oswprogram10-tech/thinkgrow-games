import { drawing, woodTexture } from '../../style.mjs';

export const MAIN = {
  ferryA: [0, 0, 256, 128], ferryB: [256, 0, 256, 128],
  riverA: [0, 128, 256, 128], riverB: [256, 128, 256, 128],
};
export const LABELS = {
  timetable: [0, 0, 128, 96], route: [128, 0, 128, 96],
  tickets: [0, 96, 128, 32], waiting: [128, 96, 128, 32],
  boarding: [0, 128, 128, 32], rescue: [128, 128, 128, 32],
  rubbish: [0, 160, 128, 32], recycle: [128, 160, 128, 32],
  service: [0, 192, 128, 32], welcome: [128, 192, 128, 32],
  ferryA: [0, 224, 64, 32], ferryB: [64, 224, 64, 32],
  riverA: [128, 224, 64, 32], riverB: [192, 224, 64, 32],
};

function namePanel(x, y, title, subtitle, color, ferry) {
  return `<g transform="translate(${x} ${y})">
    <rect x="2" y="2" width="252" height="124" rx="7" fill="${color}"/>
    <rect x="7" y="7" width="242" height="114" rx="4" fill="none" stroke="#e7cc8a" stroke-width="2"/>
    <text x="128" y="51" font-size="${ferry ? 31 : 27}" font-weight="bold" fill="#fff2d0" text-anchor="middle">${title}</text>
    <path d="M18 68H238" stroke="#a9cbb7" stroke-width="1.5"/>
    <path d="M21 93H65L58 105H30Z M27 89V81H57V89 M40 81V75" fill="none" stroke="#efcf83" stroke-width="3"/>
    ${ferry ? '<path d="M34 84h17m-13-3v8m10-8v8" stroke="#efcf83" stroke-width="2"/>' : '<path d="M23 109q7-5 14 0t14 0t14 0" fill="none" stroke="#b2d6cb" stroke-width="2"/>'}
    <text x="158" y="96" font-size="16" fill="#efe4bf" text-anchor="middle">${subtitle}</text>
    <text x="158" y="114" font-size="10" fill="#c5d8cc" letter-spacing="1" text-anchor="middle">${ferry ? 'CAR FERRY TERMINAL' : 'RIVER CRUISE TERMINAL'}</text>
  </g>`;
}

const mainSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
  <rect width="512" height="256" fill="#e9ddba"/>
  <g font-family="WenQuanYi Zen Hei, sans-serif">
    ${namePanel(0, 0, '차도선 터미널', '차량 · 여객  01', '#285e4c', true)}
    ${namePanel(256, 0, '차도선 터미널', '차량 · 여객  02', '#204e62', true)}
    ${namePanel(0, 128, '강 유람선 터미널', '강변 순환  01', '#3c6857', false)}
    ${namePanel(256, 128, '강 유람선 터미널', '강변 야경  02', '#2b5270', false)}
  </g></svg>`;

function smallPanel(x, y, text, bg = '#f7edcf', ink = '#29574f') {
  return `<g transform="translate(${x} ${y})"><rect x="1" y="1" width="126" height="30" rx="3" fill="${bg}" stroke="${ink}" stroke-width="1.5"/><text x="64" y="22" font-size="17" text-anchor="middle" fill="${ink}">${text}</text></g>`;
}

const labelsSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
  <rect width="256" height="256" fill="#f4ead3"/>
  <g font-family="WenQuanYi Zen Hei, sans-serif">
    <rect x="2" y="2" width="124" height="92" rx="3" fill="#faf0d5" stroke="#3a6e60" stroke-width="3"/>
    <rect x="4" y="4" width="120" height="25" fill="#3a6e60"/>
    <text x="64" y="22" font-size="17" text-anchor="middle" fill="#fff3d6">출항 시간표</text>
    <g fill="#33584f" font-size="13"><text x="12" y="47">09:00</text><text x="72" y="47">첫 배</text><text x="12" y="66">11:30</text><text x="72" y="66">순 환</text><text x="12" y="85">17:00</text><text x="72" y="85">막 배</text></g>
    <rect x="130" y="2" width="124" height="92" rx="3" fill="#f2edd9" stroke="#497d83" stroke-width="3"/>
    <text x="192" y="22" font-size="16" text-anchor="middle" fill="#28595d">강변 뱃길 안내</text>
    <path d="M138 79Q164 32 186 59T247 39" stroke="#b3d9d6" fill="none" stroke-width="16"/>
    <path d="M139 76Q164 29 186 56T246 36" stroke="#507c70" fill="none" stroke-width="2" stroke-dasharray="3 3"/>
    <g fill="#d5a249" stroke="#fff3d6" stroke-width="2"><circle cx="145" cy="67" r="5"/><circle cx="192" cy="59" r="5"/><circle cx="242" cy="40" r="5"/></g>
    <g fill="#34564f" font-size="10"><text x="134" y="90">터미널</text><text x="177" y="82">강변공원</text><text x="218" y="31">선착장</text></g>
    ${smallPanel(0, 96, '매표소 · TICKETS')}
    ${smallPanel(128, 96, '대합실 · WAITING')}
    ${smallPanel(0, 128, '승선 입구 ↑', '#285f50', '#fff0c4')}
    ${smallPanel(128, 128, '구명 장비', '#e9bb76', '#754329')}
    ${smallPanel(0, 160, '일반 쓰레기', '#dce4ce')}
    ${smallPanel(128, 160, '분리 배출', '#d5e9e3')}
    ${smallPanel(0, 192, '직원 출입구')}
    ${smallPanel(128, 192, '어서 오세요', '#f4e3bb')}
    ${['12-8A', '12-8B', '12-9A', '12-9B'].map((n, i) => `<g transform="translate(${i * 64} 224)"><rect x="1" y="1" width="62" height="30" rx="3" fill="#254f61" stroke="#e7ce93" stroke-width="2"/><text x="32" y="22" font-size="16" fill="#fff1cd" text-anchor="middle">${n}</text></g>`).join('')}
  </g></svg>`;

export async function bundleTextures() {
  return [
    await drawing(mainSvg, 512, 256),
    await drawing(labelsSvg, 256, 256),
    await woodTexture('oak', { size: 256, marks: false, seed: 283 }),
  ];
}

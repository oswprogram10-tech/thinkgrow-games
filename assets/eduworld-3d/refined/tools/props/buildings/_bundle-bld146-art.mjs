import { PALETTE as P, drawing, tileTexture, woodTexture, roofTexture } from '../../style.mjs';

const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const dark = hex(P.teal.map((v, i) => v * 0.55 + P.navy[i] * 0.3));
const white = hex(P.ivory), ink = hex(P.charcoal);

// Every model embeds these same four small images. Glass and large plaster walls are untextured.
export const REGIONS = {
  wc: [0, 0, 256, 48], bath: [0, 48, 256, 96],
  male: [0, 144, 64, 56], female: [64, 144, 64, 56], access: [128, 144, 64, 56],
  open: [192, 144, 64, 56], wcNumber: [0, 200, 128, 28], bathNumber: [128, 200, 128, 28],
  service: [0, 228, 128, 28], hours: [128, 228, 128, 28],
};

export async function sharedTextures() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${white}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="1" y="1" width="254" height="46" rx="5" fill="${dark}"/>
      <rect x="5" y="5" width="246" height="38" rx="3" fill="none" stroke="${white}" stroke-width="1.5"/>
      <text x="128" y="34" font-size="31" fill="${white}">공중화장실</text>
      <rect x="1" y="49" width="254" height="94" rx="5" fill="${dark}"/>
      <rect x="5" y="53" width="246" height="86" rx="3" fill="none" stroke="${white}" stroke-width="1.5"/>
      <text x="128" y="128" font-size="34" fill="${white}">공중목욕탕</text>
      <rect x="2" y="146" width="60" height="52" rx="5" fill="${hex(P.navy)}"/>
      <circle cx="32" cy="156" r="5" fill="${white}"/><path d="M24 164h16v17h-5v12h-6v-12h-5z" fill="${white}"/>
      <rect x="66" y="146" width="60" height="52" rx="5" fill="${hex(P.clay)}"/>
      <circle cx="96" cy="156" r="5" fill="${white}"/><path d="M92 163h8l9 20h-10v10h-6v-10H83z" fill="${white}"/>
      <rect x="130" y="146" width="60" height="52" rx="5" fill="${dark}"/>
      <g fill="none" stroke="${white}" stroke-width="4"><circle cx="157" cy="181" r="11"/><path d="M157 164v12h12l6 12m-18-18h13"/></g>
      <circle cx="158" cy="155" r="5" fill="${white}"/>
      <rect x="194" y="146" width="60" height="52" rx="5" fill="${hex(P.butter)}"/>
      <text x="224" y="169" font-size="15" fill="${ink}">영업중</text>
      <text x="224" y="188" font-size="11" fill="${ink}">어서오세요</text>
      <g fill="${ink}" font-size="19">
        <text x="64" y="221">24-05</text><text x="192" y="221">24-06</text>
        <text x="64" y="249" font-size="16">관리실 · 점검중</text>
        <text x="192" y="247" font-size="13">06:00 — 22:00</text>
      </g>
    </g>
  </svg>`;
  return [
    await drawing(svg, 256, 256),
    await tileTexture(P.ivory, { count: 4, grout: P.sand, size: 128, seed: 146 }),
    await woodTexture('oak', { size: 128, marks: false, seed: 146 }),
    await roofTexture(P.navy.map((v, i) => v * 0.65 + P.charcoal[i] * 0.35), { rows: 6, size: 128, seed: 146 }),
  ];
}

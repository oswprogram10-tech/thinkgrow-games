// 초고속 레이저 연구동 (ultrafast laser lab): the ring lab in coral and butter, an optical table with a red beam
// behind the front window and the glowing laser cavity in the round ring window; a low glass bay on the left.
import { ringLab } from './_bundle-bld002-ring.mjs';
import { P, css, mix, dark, atlasSvg } from './_bundle-bld002.mjs';

const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
const accent = mix(P.peach, P.clay, 0.45), A = css(accent), beam = css(dark(P.clay, 0.95)), red = css([228, 96, 88]);

const scene1 = `
  <rect width="128" height="96" fill="${css(mix(P.navy, P.lilac, 0.35))}"/><rect width="128" height="12" fill="${c.navy}"/>
  <rect x="0" y="58" width="128" height="10" fill="${c.charcoal}"/><rect x="0" y="68" width="128" height="28" fill="${css(dark(P.steel, 0.75))}"/>
  ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<circle cx="${8 + i * 14}" cy="63" r="1.3" fill="${c.steel}"/>`).join('')}
  <path d="M10 50H44L60 34L92 34L108 50H122" stroke="${red}" stroke-width="2.5" fill="none"/>
  <path d="M10 50H44L60 34L92 34L108 50H122" stroke="#ffd2c8" stroke-width="1" fill="none"/>
  ${[[44, 50], [60, 34], [92, 34], [108, 50]].map(([x, y]) => `<rect x="${x - 3}" y="${y - 6}" width="6" height="12" fill="${c.steel}"/><rect x="${x - 1}" y="${y + 6}" width="2" height="${58 - y - 6}" fill="${c.steel}"/>`).join('')}
  <rect x="4" y="40" width="10" height="18" fill="${A}"/><rect x="72" y="16" width="34" height="14" rx="2" fill="${c.butter}"/>
  <text x="89" y="26" font-family="WenQuanYi Zen Hei" font-size="8" text-anchor="middle" fill="${c.charcoal}">작동중</text>`;
const big = `
  <rect width="128" height="128" fill="${css(mix(P.peach, P.sand, 0.4))}"/>
  <circle cx="64" cy="64" r="58" fill="${css(dark(P.navy, 0.55))}"/>
  <circle cx="64" cy="64" r="40" fill="none" stroke="${red}" stroke-width="6"/>
  <circle cx="64" cy="64" r="40" fill="none" stroke="#ffe0d6" stroke-width="2"/>
  <circle cx="64" cy="64" r="24" fill="none" stroke="${c.butter}" stroke-width="3" stroke-dasharray="6 5"/>
  <circle cx="64" cy="64" r="8" fill="#fff4e8"/>
  ${[0, 1, 2, 3, 4, 5].map((i) => { const a = (i * Math.PI) / 3; return `<rect x="${64 + 40 * Math.cos(a) - 4}" y="${64 + 40 * Math.sin(a) - 4}" width="8" height="8" fill="${c.steel}"/>`; }).join('')}
  <path d="M20 40A50 50 0 0 1 60 12" stroke="#fff" stroke-width="6" opacity=".2" fill="none"/>`;
const notice = `<rect width="64" height="32" fill="${c.butter}"/><path d="M6 27L15 6L24 27Z" fill="${c.charcoal}"/><path d="M10 24L15 13L20 24Z" fill="${c.butter}"/>
  <text x="44" y="14" font-family="WenQuanYi Zen Hei" font-size="9" text-anchor="middle" fill="${c.charcoal}">레이저</text>
  <text x="44" y="26" font-family="WenQuanYi Zen Hei" font-size="9" text-anchor="middle" fill="${beam}">작동중</text>`;
const screen = `<rect width="64" height="32" fill="${c.navy}"/><rect x="3" y="3" width="58" height="26" fill="${A}"/>
  <text x="32" y="15" font-family="WenQuanYi Zen Hei" font-size="9" text-anchor="middle" fill="${c.white}">실험 예약</text>
  <rect x="10" y="19" width="44" height="7" rx="2" fill="${c.white}"/>`;

const theme = {
  wall: mix(P.cream, P.peach, 0.3), wall2: P.ivory, inner: [248, 232, 222], accent, accent2: P.butter, trim: dark(P.navy, 0.9), tank: P.butter,
  sign: { name: '초고속 레이저 연구동', sub: 'ULTRAFAST LASER LAB', size: 40, icon: `<path d="M-22 10L22 -10" stroke="#fff" stroke-width="6"/><circle cx="-22" cy="10" r="7" fill="#fff"/><path d="M14 -18L26 -4M22 -20L30 -10" stroke="#fff" stroke-width="3"/>` },
};
theme.atlas = atlasSvg({ accent, accent2: P.butter, scene1, big, plate: ['과학로', '277'], notice, band: `<rect width="128" height="32" fill="${A}"/>`, extra: screen, wallBg: theme.wall });

export default async function make(row) {
  return ringLab(row, {
    x0: -3.32, x1: 2.68, z0: -2.44, z1: 2.15, h: 3.02,
    clere: { x0: -1.67, x1: 1.03, z0: -2.17, z1: -0.51, y1: 3.62 },
    canopy: [-0.68, 0.67],
    ring: { x: 1.66, y: 1.7 },
    posts: [0.57, 2.74], postZ: [-0.46, 1.09], frameTop: 3.72, canopyX: [0.52, 2.93],
    console: { x0: 2.62, x1: 3.78, z0: -0.14, z1: 0.91 },
    annex: { x0: -3.78, xi: -1.39, z0: -0.96, z1: 0.96, h: 1.98, roof: false },
    bench: [-3.25, -1.86],
    backWin: [-1.7, -0.32, 1.06],
    roofUnits: [[-3.0, -2.3, -1.9, -1.3]],
    tank: [2.0, -1.55, 0.45],
  }, theme);
}

// 전자현미경 센터 (electron microscope centre): the ring lab in sky blue, the microscope column behind the front
// window and a magnified pollen grain in the round ring window.
import { ringLab } from './_bundle-bld002-ring.mjs';
import { P, css, mix, dark, atlasSvg } from './_bundle-bld002.mjs';

const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
const accent = mix(P.sky, P.teal, 0.35), A = css(accent), Ad = css(dark(accent, 0.65));

const scene1 = `
  <rect width="128" height="96" fill="${c.ivory}"/><rect width="128" height="12" fill="${c.sky}"/>
  <rect x="0" y="66" width="128" height="30" fill="${css(mix(P.steel, P.ivory, 0.3))}"/>
  <rect x="20" y="16" width="22" height="44" rx="5" fill="${c.white}" stroke="${c.steel}" stroke-width="2"/>
  <rect x="17" y="28" width="28" height="6" fill="${A}"/><rect x="17" y="44" width="28" height="5" fill="${A}"/>
  <rect x="10" y="58" width="44" height="12" rx="2" fill="${Ad}"/><rect x="14" y="70" width="36" height="22" fill="${c.white}"/>
  <rect x="62" y="30" width="42" height="28" rx="2" fill="${c.charcoal}"/><rect x="65" y="33" width="36" height="22" fill="${css(dark(P.steel, 0.55))}"/>
  <circle cx="83" cy="44" r="8" fill="${c.steel}"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M83 44L${83 + 11 * Math.cos(i * 0.785)} ${44 + 11 * Math.sin(i * 0.785)}" stroke="${c.white}" stroke-width="1.5"/>`).join('')}
  <rect x="58" y="62" width="64" height="5" fill="${c.charcoal}"/>
  <rect x="108" y="40" width="12" height="22" rx="3" fill="${c.white}" stroke="${c.steel}"/>
  <circle cx="114" cy="74" r="7" fill="${c.navy}"/><rect x="108" y="52" width="12" height="16" rx="4" fill="${c.white}"/>`;
const big = `
  <rect width="128" height="128" fill="${c.cream}"/>
  <circle cx="64" cy="64" r="58" fill="${css(dark(P.navy, 0.7))}"/>
  <circle cx="64" cy="64" r="34" fill="${c.butter}"/>
  ${Array.from({ length: 18 }, (_, i) => { const a = (i * Math.PI * 2) / 18; return `<path d="M${64 + 32 * Math.cos(a)} ${64 + 32 * Math.sin(a)}L${64 + 44 * Math.cos(a)} ${64 + 44 * Math.sin(a)}" stroke="${c.butter}" stroke-width="5" stroke-linecap="round"/>`; }).join('')}
  ${[[52, 52], [74, 50], [60, 74], [78, 72], [46, 66], [64, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${css(dark(P.butter, 0.85))}"/>`).join('')}
  <path d="M20 40A50 50 0 0 1 60 12" stroke="#fff" stroke-width="6" opacity=".25" fill="none"/>
  <text x="64" y="118" font-family="WenQuanYi Zen Hei" font-size="9" text-anchor="middle" fill="${c.white}">꽃가루 x 3000</text>`;
const notice = `<rect width="64" height="32" fill="${c.white}"/><rect x="2" y="2" width="60" height="28" fill="none" stroke="${A}" stroke-width="2"/>
  <text x="32" y="14" font-family="WenQuanYi Zen Hei" font-size="9" text-anchor="middle" fill="${c.navy}">관람 예약</text>
  <text x="32" y="26" font-family="WenQuanYi Zen Hei" font-size="8" text-anchor="middle" fill="${c.charcoal}">10:00~17:00</text>`;
const screen = `<rect width="64" height="32" fill="${c.navy}"/><rect x="3" y="3" width="58" height="26" fill="${A}"/>
  <text x="32" y="15" font-family="WenQuanYi Zen Hei" font-size="9" text-anchor="middle" fill="${c.white}">시료 접수</text>
  <rect x="10" y="19" width="44" height="7" rx="2" fill="${c.white}"/>`;
const band = `<rect width="128" height="32" fill="${A}"/>`;

const theme = {
  wall: mix(P.cream, P.sand, 0.35), wall2: P.ivory, inner: [224, 236, 244], accent, accent2: P.butter, trim: P.navy, tank: P.sky,
  sign: { name: '전자현미경 센터', sub: 'ELECTRON MICROSCOPE CENTER', icon: `<circle r="22" fill="none" stroke="#fff" stroke-width="5"/><circle r="9" fill="#fff"/><path d="M-6 26H6" stroke="#fff" stroke-width="5"/>` },
};
theme.atlas = atlasSvg({ accent, accent2: P.butter, scene1, big, plate: ['과학로', '275-1'], notice, band, extra: screen, wallBg: theme.wall });

export default async function make(row) {
  return ringLab(row, {
    x0: -3.24, x1: 2.76, z0: -2.44, z1: 2.15, h: 3.02,
    clere: { x0: -1.59, x1: 1.11, z0: -2.17, z1: -0.51, y1: 3.62 },
    canopy: [-0.76, 0.75],
    ring: { x: 1.78, y: 1.7 },
    posts: [0.65, 2.82], postZ: [-0.46, 1.09], frameTop: 3.72, canopyX: [0.61, 3.01],
    console: { x0: 2.82, x1: 3.86, z0: -0.14, z1: 0.91 },
    annex: { x0: -3.86, xi: -1.2, z0: -1.06, z1: 1.11, h: 2.76, roof: true },
    bench: [-3.24, -1.69],
    backWin: [-1.6, -0.2, 1.2],
    roofUnits: [[-3.55, -2.62, -0.48, 0.53], [-2.31, -1.38, -0.48, 0.53]],
    tank: [2.1, -1.5, 0.45],
  }, theme);
}

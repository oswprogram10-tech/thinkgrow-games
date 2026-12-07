// 공기질 관측 모니터: a mint plinth, a pole carrying a weather-hooded monitor head (display with PM2.5 / PM10 / CO2 /
// temperature / humidity and the four-grade colour bar, grade LEDs, louvred intake, fan grille, radiation shield,
// particle intake, solar panel), a legend board (Korean PM2.5 grades) leaning on the front, and desk items: a plant,
// dust-filter slides, an air sample jar and a dial hygrometer. Front +z.
import { roundedBox, cylinder, decal, transform, box, allParts, texture, fbm, noise } from '../../kit.mjs';
import { PALETTE as P, paintTexture, metalTexture, drawing } from '../../style.mjs';

const c = (a, k = 1) => [...a.map((v) => (v / 255) * k), 1];
const grp = (fn, opt) => { const n = allParts().length; fn(); for (const p of allParts().slice(n)) transform(p, opt); };
const FONT = 'font-family="WenQuanYi Zen Hei"';
const GRADE = ['#5f9fd8', '#6cc07c', '#f2b24c', '#e4695f'];

const displaySvg = () => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="276"><rect width="512" height="276" fill="#2d394d"/>
<rect x="0" y="0" width="512" height="44" fill="#3d4d66"/><text x="256" y="31" ${FONT} font-size="26" fill="#f4efe0" text-anchor="middle">공기질 관측 모니터</text>
<g ${FONT}>
<text x="22" y="76" font-size="19" fill="#b9c6d8">초미세먼지 PM2.5</text><text x="22" y="124" font-size="50" fill="#f4efe0">18</text><text x="84" y="122" font-size="17" fill="#b9c6d8">㎍/㎥</text>
<rect x="150" y="96" width="62" height="30" rx="15" fill="${GRADE[1]}"/><text x="181" y="118" font-size="19" fill="#1f2b3a" text-anchor="middle">보통</text>
<text x="22" y="156" font-size="19" fill="#b9c6d8">미세먼지 PM10</text><text x="22" y="204" font-size="50" fill="#f4efe0">41</text><text x="84" y="202" font-size="17" fill="#b9c6d8">㎍/㎥</text>
<rect x="150" y="176" width="62" height="30" rx="15" fill="${GRADE[1]}"/><text x="181" y="198" font-size="19" fill="#1f2b3a" text-anchor="middle">보통</text>
<line x1="244" y1="62" x2="244" y2="214" stroke="#52627c" stroke-width="2"/>
<text x="266" y="76" font-size="19" fill="#b9c6d8">이산화탄소 CO2</text><text x="266" y="118" font-size="38" fill="#f4efe0">620</text><text x="342" y="116" font-size="17" fill="#b9c6d8">ppm</text>
<text x="266" y="156" font-size="19" fill="#b9c6d8">온도</text><text x="266" y="198" font-size="38" fill="#f4efe0">22℃</text>
<text x="372" y="156" font-size="19" fill="#b9c6d8">습도</text><text x="372" y="198" font-size="38" fill="#f4efe0">45%</text></g>
${GRADE.map((g, i) => `<rect x="${22 + i * 118}" y="228" width="112" height="16" rx="8" fill="${g}"/>`).join('')}
<polygon points="${22 + 118 + 40},224 ${22 + 118 + 52},224 ${22 + 118 + 46},234" fill="#fff"/>
<g ${FONT} font-size="13" fill="#d8e0ec" text-anchor="middle">${['좋음', '보통', '나쁨', '매우나쁨'].map((t, i) => `<text x="${78 + i * 118}" y="262">${t}</text>`).join('')}</g></svg>`;

const legendSvg = () => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="200"><rect width="512" height="200" fill="#fffaf0"/><rect x="5" y="5" width="502" height="190" rx="18" fill="none" stroke="#9ccbbd" stroke-width="5"/>
<text x="256" y="46" ${FONT} font-size="32" fill="#5d5144" text-anchor="middle">초미세먼지(PM2.5) 등급</text>
${[['좋음', '0~15', 0], ['보통', '16~35', 1], ['나쁨', '36~75', 2], ['매우나쁨', '76~', 3]].map(([t, r, i]) => `<rect x="${20 + i * 120}" y="66" width="112" height="96" rx="14" fill="${GRADE[i]}"/><circle cx="${76 + i * 120}" cy="100" r="15" fill="#fff" opacity="0.85"/><circle cx="${76 + i * 120}" cy="100" r="9" fill="${GRADE[i]}"/><circle cx="${70 + i * 120}" cy="97" r="2.4" fill="#fff"/><circle cx="${82 + i * 120}" cy="97" r="2.4" fill="#fff"/><path d="M${68 + i * 120} ${(i < 2 ? 104 : 108)} q8 ${(i < 2 ? 7 : -7)} 16 0" stroke="#fff" stroke-width="2.4" fill="none"/><text x="${76 + i * 120}" y="140" ${FONT} font-size="${i === 3 ? 21 : 24}" fill="#27323f" text-anchor="middle">${t}</text><text x="${76 + i * 120}" y="158" ${FONT} font-size="15" fill="#27323f" text-anchor="middle">${r}</text>`).join('')}
<text x="256" y="186" ${FONT} font-size="15" fill="#7a6d5e" text-anchor="middle">단위: ㎍/㎥ (공기 1㎥ 속 먼지의 무게)</text></svg>`;

const solarSvg = () => `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="144"><rect width="256" height="144" fill="#d9dee3"/>
${Array.from({ length: 4 }, (_, j) => Array.from({ length: 8 }, (_, i) => `<rect x="${6 + i * 31}" y="${6 + j * 34}" width="29" height="32" rx="2" fill="${(i + j) % 2 ? '#4a6c9a' : '#52769f'}"/><line x1="${6 + i * 31 + 10}" y1="${6 + j * 34}" x2="${6 + i * 31 + 10}" y2="${38 + j * 34}" stroke="#c7d3e0" stroke-width="1"/><line x1="${6 + i * 31 + 20}" y1="${6 + j * 34}" x2="${6 + i * 31 + 20}" y2="${38 + j * 34}" stroke="#c7d3e0" stroke-width="1"/>`).join('')).join('')}
<polygon points="0,144 60,144 150,0 90,0" fill="#fff" opacity="0.08"/></svg>`;

const filterSvg = () => `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="160"><rect width="256" height="160" fill="#fffaf0"/><rect x="4" y="4" width="248" height="152" rx="14" fill="none" stroke="#9ccbbd" stroke-width="5"/>
<text x="128" y="32" ${FONT} font-size="22" fill="#5d5144" text-anchor="middle">먼지는 얼마나 작을까?</text>
<circle cx="62" cy="96" r="42" fill="#e9c9a4" stroke="#b78e66" stroke-width="3"/><text x="62" y="152" ${FONT} font-size="14" fill="#5d5144" text-anchor="middle">머리카락 70㎛</text>
<circle cx="150" cy="96" r="9" fill="#9aa3ad"/><text x="150" y="152" ${FONT} font-size="14" fill="#5d5144" text-anchor="middle">PM10</text><text x="150" y="126" ${FONT} font-size="12" fill="#5d5144" text-anchor="middle">10㎛ 이하</text>
<circle cx="208" cy="96" r="3.6" fill="#d8665c"/><text x="208" y="152" ${FONT} font-size="14" fill="#5d5144" text-anchor="middle">PM2.5</text><text x="208" y="126" ${FONT} font-size="12" fill="#5d5144" text-anchor="middle">2.5㎛ 이하</text></svg>`;
const dialSvg = () => `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#d7dfe6"/><circle cx="64" cy="64" r="56" fill="#fffdf6" stroke="#8d9aa8" stroke-width="5"/>
${Array.from({ length: 11 }, (_, i) => { const a = (-210 + i * 24) * Math.PI / 180; return `<line x1="${64 + Math.cos(a) * 44}" y1="${64 + Math.sin(a) * 44}" x2="${64 + Math.cos(a) * 52}" y2="${64 + Math.sin(a) * 52}" stroke="#5d5144" stroke-width="${i % 5 ? 2 : 3.5}"/>`; }).join('')}
<text x="64" y="50" ${FONT} font-size="15" fill="#5d5144" text-anchor="middle">습도</text><text x="64" y="94" ${FONT} font-size="14" fill="#7a6d5e" text-anchor="middle">%</text>
<text x="30" y="92" ${FONT} font-size="11" fill="#5d5144" text-anchor="middle">20</text><text x="98" y="92" ${FONT} font-size="11" fill="#5d5144" text-anchor="middle">80</text><text x="64" y="34" ${FONT} font-size="11" fill="#5d5144" text-anchor="middle">50</text>
<line x1="64" y1="64" x2="76" y2="38" stroke="#d8665c" stroke-width="3" stroke-linecap="round"/><circle cx="64" cy="64" r="5" fill="#8d9aa8"/></svg>`;

export default async function make({ w: W, d: D, h: H }) {
  const materials = [], tx = [];
  const tex = (name, t) => { materials.push({ name, texture: tx.push(t) - 1 }); return materials.length - 1; };
  const col = (name, color) => { materials.push({ name, color }); return materials.length - 1; };
  const MINT = tex('Plinth', paintTexture(P.mint, { seed: 5 })), IVORY = tex('Case', paintTexture(P.ivory, { seed: 8, chips: 0.97 })), STEEL = tex('Steel', metalTexture(P.steel));
  const DISPLAY = tex('Display', drawing(displaySvg(), 512, 276)), LEGEND = tex('Legend', drawing(legendSvg(), 512, 200)), SOLAR = tex('Solar', drawing(solarSvg(), 256, 144));
  const FILTER = tex('Filter', drawing(filterSvg(), 256, 160)), DIAL = tex('Dial', drawing(dialSvg(), 128, 128));
  const NAVY = col('Bezel', c(P.navy, 0.62)), GREY = col('Grey', c(P.warmGrey, 0.9)), CHAR = col('Rubber', c(P.charcoal, 0.8)), CLAY = col('Pot', c(P.clay)), SOIL = col('Soil', [0.3, 0.22, 0.17, 1]);
  const LEAF = col('Leaf', c(P.sage, 0.92)), GLASS = col('Glass', c([196, 214, 222])), SKY = col('Sky', c(P.sky)), BUTTER = col('Butter', c(P.butter)), BLUSH = col('Blush', c(P.blush));
  const LED = GRADE.map((g, i) => col('Led' + i, [[0.37, 0.62, 0.85, 1], [0.42, 0.75, 0.49, 1], [0.95, 0.7, 0.3, 1], [0.89, 0.41, 0.37, 1]][i]));
  const WHITE = col('White', c(P.white)), CREAM = col('Cream', c(P.cream));
  const px = 0, pz = -0.12;                       // the pole
  // --- plinth: a mint slab with a recessed toe, an ivory deck, bolts
  roundedBox(CHAR, 0, 0.012, 0, W - 0.05, 0.024, D - 0.05, 0.008, { seg: 1, res: 0.5 });
  roundedBox(MINT, 0, 0.045, 0, W, 0.05, D, 0.018, { seg: 3, res: 0.25, uv: 0.5 });
  roundedBox(IVORY, 0, 0.0715, 0, W - 0.07, 0.007, D - 0.07, 0.003, { seg: 1, res: 0.3, uv: 0.5 });
  // --- pole with flange, bolts, a cable conduit, junction box
  cylinder(SKY, px, 0.085, pz, 0.056, 0.026, { bevel: 0.008, seg: 18, uv: 0.2 });
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; cylinder(STEEL, px + Math.cos(a) * 0.043, 0.101, pz + Math.sin(a) * 0.043, 0.0065, 0.007, { seg: 6, uv: 0.1 }); }
  cylinder(STEEL, px, 0.45, pz, 0.026, 0.74, { seg: 16, uv: 0.2, res: 0.5 });
  cylinder(SKY, px, 0.74, pz, 0.031, 0.018, { seg: 16, bevel: 0.004, uv: 0.2 });
  cylinder(GREY, px + 0.002, 0.42, pz - 0.04, 0.0075, 0.69, { seg: 8, uv: 0.2, res: 0.5 });
  for (const y of [0.2, 0.42, 0.64]) roundedBox(STEEL, px + 0.002, y, pz - 0.034, 0.02, 0.012, 0.016, 0.004, { seg: 1, res: 1 });
  roundedBox(SKY, px, 0.3, pz + 0.046, 0.085, 0.11, 0.04, 0.012, { seg: 2, res: 0.2, uv: 0.2 });
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) cylinder(STEEL, px + sx * 0.031, 0.3 + sy * 0.042, pz + 0.067, 0.0055, 0.004, { axis: 'z', seg: 6, uv: 0.1 });
  roundedBox(CREAM, px, 0.31, pz + 0.0675, 0.05, 0.028, 0.003, 0.001, { seg: 1, res: 1 });
  // --- monitor head
  const hy = 0.98, hz = pz;
  roundedBox(MINT, 0, hy, hz, 0.62, 0.44, 0.16, 0.03, { seg: 3, res: 0.15, uv: 0.5 });
  roundedBox(NAVY, 0, hy + 0.012, hz + 0.0775, 0.545, 0.295, 0.012, 0.012, { seg: 2, res: 0.3 });
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) cylinder(STEEL, sx * 0.272, hy + 0.012 + sy * 0.145, hz + 0.0835, 0.0055, 0.004, { axis: 'z', seg: 6, uv: 0.1 });
  roundedBox(GREY, 0, hy - 0.205, hz + 0.0, 0.64, 0.004, 0.17, 0.001, { seg: 1, res: 1 });
  roundedBox(GREY, 0, hy + 0.205, hz + 0.0, 0.64, 0.004, 0.17, 0.001, { seg: 1, res: 1 });
  decal(DISPLAY, 0, hy + 0.012, hz + 0.0842, 0.5, 0.27, '+z');
  // grade LEDs and a number plate under the display
  [0, 1, 2, 3].forEach((i) => { cylinder(LED[i], -0.215 + i * 0.054, hy - 0.178, hz + 0.0815, 0.0125, 0.008, { axis: 'z', seg: 12, bevel: 0.002, uv: 0.1 }); });
  cylinder(WHITE, -0.215 + 0.054, hy - 0.178, hz + 0.0865, 0.0058, 0.002, { axis: 'z', seg: 8, uv: 0.1 });
  roundedBox(CREAM, 0.225, hy - 0.178, hz + 0.0805, 0.12, 0.032, 0.004, 0.003, { seg: 1, res: 1 });
  roundedBox(GREY, 0.225, hy - 0.178, hz + 0.0825, 0.1, 0.006, 0.002, 0.001, { seg: 1, res: 1 });
  roundedBox(GREY, 0.225, hy - 0.168, hz + 0.0825, 0.1, 0.004, 0.002, 0.001, { seg: 1, res: 1 });
  // intake louvres on the +x side, a fan grille on -x
  box(NAVY, 0.311, hy, hz, 0.004, 0.3, 0.14);
  for (let i = 0; i < 7; i++) roundedBox(STEEL, 0.318, hy - 0.126 + i * 0.042, hz, 0.014, 0.014, 0.13, 0.004, { seg: 1, res: 1 });
  cylinder(NAVY, -0.311, hy, hz, 0.085, 0.004, { axis: 'x', seg: 20, uv: 0.2 });
  for (const r of [0.082, 0.056, 0.03]) cylinder(IVORY, -0.316, hy, hz, r, 0.006, { axis: 'x', seg: 20, uv: 0.2 }), cylinder(NAVY, -0.3185, hy, hz, r - 0.01, 0.002, { axis: 'x', seg: 20, uv: 0.2 });
  box(IVORY, -0.318, hy, hz, 0.005, 0.17, 0.008); box(IVORY, -0.318, hy, hz, 0.005, 0.008, 0.17);
  cylinder(STEEL, -0.32, hy, hz, 0.011, 0.006, { axis: 'x', seg: 8, uv: 0.1 });
  // rain/sun hood, solar panel, antenna
  roundedBox(SKY, 0, 1.213, hz - 0.005, 0.7, 0.022, 0.25, 0.009, { seg: 2, res: 0.3, uv: 0.5 });
  for (const sx of [-1, 1]) roundedBox(STEEL, sx * 0.13, 1.233, hz - 0.045, 0.016, 0.02, 0.016, 0.004, { seg: 1, res: 1 });
  grp(() => { roundedBox(GREY, 0, 0, 0, 0.42, 0.014, 0.24, 0.005, { seg: 1, res: 0.5 }); decal(SOLAR, 0, 0.0075, 0, 0.39, 0.215, 'up'); }, { rotX: 18, move: [0, 1.285, hz - 0.01] });
  cylinder(STEEL, 0.29, 1.285, hz - 0.07, 0.005, 0.1, { seg: 6, uv: 0.1 }); cylinder(CHAR, 0.29, 1.34, hz - 0.07, 0.009, 0.01, { seg: 8, uv: 0.1 });
  // under the head: radiation shield (stacked plates) and a particle intake pipe with a mesh cap
  cylinder(STEEL, -0.2, 0.74, hz, 0.012, 0.05, { seg: 8, uv: 0.1 });
  for (let i = 0; i < 5; i++) cylinder(WHITE, -0.2, 0.745 - i * 0.017, hz, 0.043 - i * 0.002, 0.007, { seg: 14, bevel: 0.002, uv: 0.2 });
  cylinder(SKY, 0.2, 0.715, hz, 0.02, 0.07, { seg: 12, uv: 0.2, bevel: 0.003 });
  cylinder(NAVY, 0.2, 0.678, hz, 0.014, 0.012, { seg: 12, uv: 0.1 }); cylinder(CREAM, 0.2, 0.752, hz, 0.026, 0.008, { seg: 12, bevel: 0.002, uv: 0.2 });
  // --- legend board leaning on the front of the plinth, with a lip
  grp(() => { roundedBox(MINT, 0, 0, 0, 0.56, 0.2, 0.016, 0.006, { seg: 2, res: 0.3, uv: 0.5 }); decal(LEGEND, 0, 0, 0.0085, 0.53, 0.188, '+z'); }, { rotX: -32, move: [0, 0.165, 0.215] });
  roundedBox(MINT, 0, 0.088, 0.268, 0.56, 0.02, 0.02, 0.007, { seg: 1, res: 0.3, uv: 0.5 });
  for (const sx of [-1, 1]) roundedBox(MINT, sx * 0.2, 0.11, 0.155, 0.02, 0.07, 0.07, 0.006, { seg: 1, res: 0.3, uv: 0.5 });
  // --- desk items. left front: a potted plant (plants freshen the air)
  const fx = -0.325, fz = 0.2;
  cylinder(CLAY, fx, 0.112, fz, 0.047, 0.07, { seg: 14, bevel: 0.006, uv: 0.2 }); cylinder(CLAY, fx, 0.152, fz, 0.052, 0.014, { seg: 14, bevel: 0.004, uv: 0.2 }); cylinder(SOIL, fx, 0.1605, fz, 0.043, 0.002, { seg: 12, uv: 0.2 });
  for (let i = 0; i < 6; i++) grp(() => roundedBox(LEAF, 0, 0.05, 0, 0.046, 0.1, 0.007, 0.003, { seg: 1, res: 1 }), { rotZ: (i % 2 ? -1 : 1) * (14 + (i % 3) * 9), rotY: i * 62, move: [fx, 0.158 + (i % 3) * 0.006, fz] });
  // right front: a small standing card comparing dust with a hair
  grp(() => { roundedBox(MINT, 0, 0, 0, 0.17, 0.11, 0.012, 0.005, { seg: 1, res: 0.5, uv: 0.5 }); decal(FILTER, 0, 0, 0.0065, 0.16, 0.1, '+z'); }, { rotX: -22, move: [0.325, 0.135, 0.19] });
  roundedBox(MINT, 0.325, 0.088, 0.14, 0.17, 0.014, 0.03, 0.005, { seg: 1, res: 0.5, uv: 0.5 });
  // back left: a dial hygrometer on a stand; back right: an air sample jar
  roundedBox(SKY, -0.285, 0.0975, -0.2, 0.09, 0.035, 0.07, 0.01, { seg: 1, res: 0.3 });
  grp(() => { roundedBox(CREAM, 0, 0, 0, 0.1, 0.1, 0.022, 0.03, { seg: 2, res: 0.3, uv: 0.5 }); decal(DIAL, 0, 0, 0.0115, 0.088, 0.088, '+z'); }, { rotX: -10, move: [-0.285, 0.165, -0.2] });
  cylinder(GLASS, 0.285, 0.12, -0.2, 0.036, 0.09, { seg: 14, bevel: 0.006, uv: 0.2 }); cylinder(MINT, 0.285, 0.1735, -0.2, 0.039, 0.018, { seg: 14, bevel: 0.004, uv: 0.2 });
  cylinder(SKY, 0.285, 0.11, -0.2, 0.0345, 0.034, { seg: 12, uv: 0.2 });
  roundedBox(BLUSH, 0.285, 0.115, -0.163, 0.04, 0.024, 0.002, 0.001, { seg: 1, res: 1 });
  return { materials, textures: await Promise.all(tx) };
}

// 마을 문화예술 극장. Preserve the original compact Art Deco hall, its
// arched auditorium roof, tall rear stage house, central fin and entrance marquee.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, roofTexture, concreteTexture,
  glassTexture, woodTexture, drawing,
} from '../../style.mjs';

const linear = c => [...c.map(v => {
  const s = v / 255;
  return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
}), 1];
const ink = c => `rgb(${c.map(Math.round).join(',')})`;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const C = {
  rose: mix(P.blush, P.clay, .32), wine: mix(P.blush, P.navy, .42),
  green: mix(P.sage, P.teal, .48), dark: mix(P.charcoal, P.navy, .16), wood: WOODS.oak.base,
};
const CELL = {
  sign: [0, 0, 512, 112], foyer: [0, 120, 160, 160], rehearsal: [168, 120, 160, 160],
  gallery: [336, 120, 168, 160], poster: [0, 288, 132, 200],
  ticket: [140, 288, 164, 80], number: [312, 288, 88, 58], open: [408, 288, 96, 58],
  notice: [140, 376, 220, 112], stage: [368, 376, 136, 48], recycle: [368, 432, 136, 56],
};

function theatreAtlas() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, ink(v)]));
  const rose = ink(C.rose), wood = ink(C.wood), dark = ink(C.dark);
  const text = (x, y, size, value, fill = c.navy, extra = '') =>
    `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${fill}" ${extra}>${value}</text>`;
  const reflection = `<path d="M0 0H22L0 49ZM119 0H133L28 160H14Z" fill="${c.white}" opacity=".16"/>
    <path d="M0 0H10L7 110H0ZM160 0H150L153 110H160Z" fill="${c.ivory}" opacity=".8"/>`;
  const foyer = `<rect width="160" height="160" fill="${c.sky}"/><rect y="111" width="160" height="49" fill="${wood}"/>
    <path d="M0 139L60 116M45 160L91 111M116 160L145 123" stroke="${c.sand}" stroke-width="2"/>
    <rect x="10" y="12" width="48" height="83" rx="22" fill="${c.butter}"/><path d="M17 91V34Q34 14 51 34V91Z" fill="${c.peach}"/>
    <rect x="78" y="22" width="68" height="73" fill="${c.cream}" stroke="${c.brass}" stroke-width="4"/>
    <path d="M85 82Q110 36 139 79V90H85Z" fill="${c.lilac}"/><circle cx="113" cy="48" r="13" fill="${c.mint}"/>
    <rect x="24" y="108" width="112" height="14" rx="3" fill="${c.navy}"/><path d="M34 123V143M126 123V143" stroke="${dark}" stroke-width="5"/>${reflection}`;
  const rehearsal = `<rect width="160" height="160" fill="${c.cream}"/><rect x="8" y="12" width="144" height="88" fill="${c.sky}"/>
    <path d="M52 12V100M106 12V100M9 71H151" stroke="${c.ivory}" stroke-width="5"/>
    <rect y="111" width="160" height="49" fill="${wood}"/><path d="M17 109V132M46 109V132M75 109V132M104 109V132M133 109V132" stroke="${rose}" stroke-width="8"/>
    <path d="M18 133H143M26 149H135" stroke="${c.brass}" stroke-width="3"/>
    <circle cx="77" cy="48" r="11" fill="${c.peach}"/><path d="M65 60H89L97 95H57Z" fill="${c.blush}"/>
    <path d="M69 94L57 111M84 94L98 108M64 64L48 78M89 64L104 76" stroke="${c.navy}" stroke-width="5" stroke-linecap="round"/>${reflection}`;
  const gallery = `<rect width="168" height="160" fill="${c.ivory}"/><rect y="112" width="168" height="48" fill="${c.sand}"/>
    <rect x="13" y="17" width="58" height="76" fill="${c.butter}" stroke="${c.brass}" stroke-width="4"/>
    <circle cx="44" cy="49" r="18" fill="${c.peach}"/><path d="M21 80L39 57L49 71L60 58L68 82Z" fill="${ink(C.green)}"/>
    <rect x="91" y="17" width="62" height="76" fill="${c.mint}" stroke="${c.brass}" stroke-width="4"/>
    <path d="M98 75Q116 33 146 66V86H98Z" fill="${c.lilac}"/><circle cx="127" cy="42" r="13" fill="${c.peach}"/>
    <path d="M9 113H159" stroke="${wood}" stroke-width="6"/><path d="M26 126H142" stroke="${c.cream}" stroke-width="3"/>${reflection}`;
  const poster = `<rect width="132" height="200" fill="${c.navy}"/><rect x="6" y="6" width="120" height="188" fill="${c.cream}" stroke="${c.brass}" stroke-width="4"/>
    ${text(66, 29, 18, '이번 주 공연', c.navy, 'text-anchor="middle" font-weight="bold"')}
    <rect x="18" y="42" width="96" height="99" fill="${c.lilac}"/><path d="M23 126L45 84L61 105L80 69L109 126Z" fill="${c.teal}"/>
    <circle cx="86" cy="65" r="12" fill="${c.butter}"/><path d="M30 154H102M38 164H94" stroke="${rose}" stroke-width="5" stroke-linecap="round"/>
    ${text(66, 186, 14, '마을 예술 한마당', c.navy, 'text-anchor="middle"')}`;
  const labels = `<g transform="translate(140 288)"><rect width="164" height="80" rx="8" fill="${c.butter}" stroke="${c.brass}" stroke-width="4"/>
    ${text(82, 33, 22, '매표소', c.navy, 'text-anchor="middle" font-weight="bold"')}${text(82, 61, 16, '공연 · 전시 안내', c.navy, 'text-anchor="middle"')}</g>
    <g transform="translate(312 288)"><rect width="88" height="58" rx="6" fill="${c.navy}"/><rect x="4" y="4" width="80" height="50" rx="4" fill="none" stroke="${c.ivory}" stroke-width="2"/>
    ${text(44, 39, 28, '12-8', c.ivory, 'text-anchor="middle" font-weight="bold"')}</g>
    <g transform="translate(408 288)"><rect width="96" height="58" rx="7" fill="${c.mint}" stroke="${c.teal}" stroke-width="3"/>${text(48, 38, 20, '어서 오세요', c.navy, 'text-anchor="middle"')}</g>
    <g transform="translate(140 376)"><rect width="220" height="112" rx="5" fill="${c.navy}" stroke="${c.brass}" stroke-width="4"/>
    ${text(110, 28, 19, '오늘의 마을무대', c.ivory, 'text-anchor="middle"')}
    <path d="M18 39H202" stroke="${c.brass}" stroke-width="2"/>
    ${text(110, 68, 21, '작은 음악회  ·  18:00', c.butter, 'text-anchor="middle"')}
    ${text(110, 94, 15, '공연 전에는 문을 열어 둡니다', c.ivory, 'text-anchor="middle"')}</g>
    <g transform="translate(368 376)"><rect width="136" height="48" rx="5" fill="${c.navy}" stroke="${c.brass}" stroke-width="3"/>
    ${text(68, 32, 21, '무대 출입구', c.ivory, 'text-anchor="middle"')}</g>
    <g transform="translate(368 432)"><rect width="136" height="56" rx="5" fill="${c.mint}" stroke="${c.teal}" stroke-width="3"/>
    ${text(68, 36, 24, '분리수거', c.navy, 'text-anchor="middle"')}</g>`;
  const sign = `<rect x="3" y="3" width="506" height="106" rx="12" fill="${c.navy}" stroke="${c.brass}" stroke-width="5"/>
    <rect x="12" y="12" width="488" height="88" rx="8" fill="none" stroke="${c.ivory}" stroke-width="2"/>
    <path d="M39 77V49Q62 20 85 49V77M47 77V51Q62 33 77 51V77" fill="none" stroke="${c.butter}" stroke-width="5"/>
    <path d="M50 78H74" stroke="${c.peach}" stroke-width="5"/>
    ${text(295, 57, 42, '마을 문화예술 극장', c.ivory, 'text-anchor="middle" font-weight="bold"')}
    ${text(295, 87, 21, '공연  ·  전시  ·  영화', c.butter, 'text-anchor="middle"')}`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${c.ivory}"/>
    <svg x="0" y="0" width="512" height="112" viewBox="0 0 512 112">${sign}</svg>
    <svg x="0" y="120" width="160" height="160" viewBox="0 0 160 160">${foyer}</svg>
    <svg x="168" y="120" width="160" height="160" viewBox="0 0 160 160">${rehearsal}</svg>
    <svg x="336" y="120" width="168" height="160" viewBox="0 0 168 160">${gallery}</svg>
    <svg x="0" y="288" width="132" height="200" viewBox="0 0 132 200">${poster}</svg>${labels}
  </svg>`, 512, 512);
}

function atlasCell(M, key, x, y, z, w, h, facing = '+z') {
  const [u, v, sw, sh] = CELL[key], part = decal(M.print, x, y, z, w, h, facing);
  part.uvs = part.uvs.map((n, i) => i % 2 ? (v + n * sh) / 512 : (u + n * sw) / 512);
  return part;
}

const TURN = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 };

function windowAt(M, x, y, z, w, h, facing = '+z', scene = null) {
  const start = allParts().length;
  box(M.dark, 0, 0, .018, w + .18, h + .16, .11);
  decal(M.glass, 0, 0, .093, w, h, '+z');
  if (scene) atlasCell(M, scene, 0, -.03, .095, w * .90, h * .86);
  for (const dx of [-w / 2, w / 2]) box(M.ivory, dx, 0, .115, .045, h + .055, .035);
  for (const dy of [-h / 2, h / 2]) box(M.ivory, 0, dy, .115, w + .055, .045, .035);
  if (w > .60) box(M.ivory, 0, 0, .119, .035, h, .028);
  box(M.stone, 0, -h / 2 - .075, .07, w + .23, .085, .22);
  for (const p of allParts().slice(start)) transform(p, { rotY: TURN[facing], move: [x, y, z] });
}

function semicircle(material, x, baseY, z, radius, depth, rise, segments = 18) {
  // A lightweight half-barrel roof: curved outer skin plus softly coloured end faces.
  const P0 = [], N0 = [], U0 = [], I0 = [];
  for (let j = 0; j <= 1; j++) for (let i = 0; i <= segments; i++) {
    const a = Math.PI * i / segments, r = radius;
    P0.push(x + Math.cos(a) * r, baseY + Math.sin(a) * rise, z + (j ? depth / 2 : -depth / 2));
    const len = Math.hypot(Math.cos(a) / radius, Math.sin(a) / rise);
    N0.push(Math.cos(a) / radius / len, Math.sin(a) / rise / len, 0); U0.push(i / segments * 3, j * 1.5);
  }
  for (let i = 0; i < segments; i++) I0.push(i, i + 1, segments + 2 + i, i, segments + 2 + i, segments + 1 + i);
  const skin = { material, positions: P0, normals: N0, uvs: U0, indices: I0 };
  transform(skin, {}); allParts().push(skin);
  for (const end of [-1, 1]) {
    const pts = [[x, baseY, z + end * depth / 2]];
    for (let i = 0; i <= segments; i++) {
      const a = Math.PI * i / segments;
      pts.push([x + Math.cos(a) * radius, baseY + Math.sin(a) * rise, z + end * depth / 2]);
    }
    const positions = pts.flat(), normals = pts.flatMap(() => [0, 0, end]), uvs = pts.flatMap((p) => [(p[0] - x) / (2 * radius) + .5, (p[1] - baseY) / radius]);
    const indices = [];
    for (let i = 1; i <= segments; i++) indices.push(0, end > 0 ? i : i + 1, end > 0 ? i + 1 : i);
    const face = { material, positions, normals, uvs, indices };
    transform(face, {}); allParts().push(face);
  }
}

function roofRib(material, x, baseY, z, radius, rise, depth, segments = 16) {
  const P0 = [], N0 = [], U0 = [], I0 = [];
  for (let i = 0; i <= segments; i++) {
    const a = Math.PI * i / segments;
    for (const side of [-1, 1]) {
      P0.push(x + Math.cos(a) * (radius + .018), baseY + Math.sin(a) * (rise + .018), z + side * depth / 2);
      N0.push(Math.cos(a), Math.sin(a), 0); U0.push(i / segments, (side + 1) / 2);
    }
  }
  for (let i = 0; i < segments; i++) {
    const k = i * 2; I0.push(k, k + 2, k + 3, k, k + 3, k + 1);
  }
  const p = { material, positions: P0, normals: N0, uvs: U0, indices: I0 };
  transform(p, {}); allParts().push(p);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.clay, x, .305, z, .17 * scale, .31, { seg: 9, res: .2 });
  cylinder(M.ivory, x, .50, z, .19 * scale, .05, { seg: 9, res: .2 });
  cylinder(M.soil, x, .528, z, .145 * scale, .012, { seg: 8, res: .2 });
  for (const [dx, dz, h] of [[-.08, .01, .42], [.07, .03, .55], [.00, -.07, .46]]) {
    const leaf = cylinder(M.leaf, x + dx * scale, .53 + h * scale / 2, z + dz * scale, .075 * scale, h * scale, { seg: 6, res: 10 });
    transform(leaf, { rotZ: dx < 0 ? 16 : -12, about: [x + dx * scale, .54, z + dz * scale] });
  }
  for (const dx of [-.065, .065]) {
    cylinder(dx < 0 ? M.peach : M.butter, x + dx * scale, .54 + .50 * scale, z + .02, .045 * scale, .025, { axis: 'z', seg: 7, res: .2 });
  }
}

export default async function make(row) {
  const textures = [
    await plasterTexture(P.cream, { size: 128, seed: 91081 }),
    await roofTexture(C.rose, { rows: 8, size: 128, seed: 101081 }),
    await concreteTexture(P.sand, { joint: .55, size: 128, seed: 12081 }),
    await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128, seed: 11081 }),
    await woodTexture('oak', { size: 128, seed: 3081, marks: false }),
    await theatreAtlas(),
  ];
  const materials = [
    { name: 'Warm cream theatre plaster', texture: 0 },
    { name: 'Dusty rose auditorium roof tiles', texture: 1 },
    { name: 'Warm stone paving and window sills', texture: 2 },
    { name: 'Opaque reflected glass', texture: 3 },
    { name: 'Oak street bench and joinery', texture: 4 },
    { name: 'Korean theatre sign and room scenes', texture: 5 },
  ];
  const M = {};
  for (const [name, color] of [
    ['ivory', P.ivory], ['cream', P.cream], ['butter', P.butter], ['peach', P.peach],
    ['blush', P.blush], ['mint', P.mint], ['teal', P.teal], ['navy', P.navy],
    ['charcoal', P.charcoal], ['brass', P.brass], ['steel', P.steel], ['clay', P.clay],
    ['sage', P.sage], ['rose', C.rose], ['wine', C.wine], ['dark', C.dark],
    ['leaf', C.green], ['soil', WOODS.walnut.base.map(v => v * .58)], ['wood', WOODS.oak.base],
  ]) M[name] = materials.push({ name, color: linear(color) }) - 1;
  Object.assign(M, { wall: 0, roof: 1, stone: 2, glass: 3, timber: 4, print: 5 });

  const front = row.entrance?.z ?? row.d / 2, ex = row.entrance?.x ?? 0;
  const bodyFront = .86, bodyBack = -2.02;
  // Original envelope: low auditorium at the front, taller stage house behind it.
  box(M.stone, 0, .075, 0, row.w, .15, row.d, { uv: 1, res: .85 });
  box(M.ivory, 0, .17, 0, 5.02, .04, 4.72);
  box(M.stone, 0, .185, -.17, 4.76, .07, 4.10);
  box(M.stone, 0, .24, -.17, 4.72, .10, 4.06, { uv: .9 });
  box(M.wall, 0, 1.635, .02, 4.28, 2.83, 1.68, { uv: 1.3, res: .85 });
  box(M.wall, 0, 2.30, -1.42, 3.84, 4.16, 1.20, { uv: 1.3, res: .85 });
  box(M.stone, 0, .44, .02, 4.30, .44, 1.72, { uv: 1 });
  box(M.stone, 0, .44, -1.42, 3.88, .44, 1.24, { uv: 1 });
  box(M.ivory, 0, .685, .02, 4.34, .05, 1.76);
  box(M.ivory, 0, .685, -1.42, 3.92, .05, 1.28);
  box(M.wine, 0, 3.10, .02, 4.38, .12, 1.76);
  box(M.brass, 0, 3.20, .02, 4.44, .08, 1.84);
  box(M.ivory, 0, 3.26, .02, 4.16, .04, 1.62);
  box(M.wine, 0, 4.45, -1.42, 3.92, .14, 1.28);
  roundedBox(M.brass, 0, 4.57, -1.42, 3.96, .10, 1.32, .02, { seg: 1, res: 10 });
  box(M.charcoal, 0, 4.64, -1.42, 3.72, .04, 1.08);

  // The original tall, evenly spaced Art Deco ribs are preserved on every side.
  for (const side of [-1, 1]) {
    const x = side * 2.155;
    for (const z of [-.68, -.02, .64]) {
      box(M.ivory, x, 1.86, z, .085, 2.36, .11);
      box(M.brass, x + side * .046, 1.86, z + .07, .018, 2.15, .022);
    }
  }
  for (const x of [-1.96, -1.08, 1.08, 1.96]) {
    box(M.ivory, x, 1.86, bodyFront + .025, .16, 2.36, .10);
    box(M.brass, x, 1.86, bodyFront + .088, .045, 2.16, .025);
  }
  for (const x of [-1.42, -.48, .48, 1.42]) {
    box(M.ivory, x, 2.53, -2.047, .21, 3.70, .055);
    box(M.ivory, x, 3.79, -.794, .21, 1.18, .055);
    box(M.brass, x, 3.81, -.754, .045, 1.05, .025);
  }

  // The shallow barrel roof and its three gilded ribs match the source roof form.
  box(M.wine, 0, 3.165, -.07, 3.16, .23, 1.58);
  semicircle(M.roof, 0, 3.28, -.07, 1.52, 1.50, .88, 18);
  for (const z of [-.44, .10, .64]) roofRib(M.brass, 0, 3.28, z, 1.55, .92, .06, 16);
  box(M.wine, 0, 3.33, .72, 3.08, .10, .08);
  // Small capped roof spotlights stay at the two front roof corners.
  for (const x of [-1.92, 1.92]) {
    const z = .58;
    box(M.brass, x, 3.35, z, .31, .14, .33);
    cylinder(M.charcoal, x, 3.63, z, .105, .43, { seg: 8, res: 10 });
    cylinder(M.teal, x, 3.855, z, .15, .055, { seg: 10, res: 10 });
    cylinder(M.mint, x, 3.90, z, .13, .04, { seg: 10, res: 10 });
  }
  // The central stepped fin is the tallest feature, exactly 5.55 metres high.
  box(M.wine, 0, 3.48, 1.15, 1.04, .36, .42);
  box(M.brass, 0, 3.70, 1.15, 1.14, .075, .48);
  box(M.wine, 0, 3.2625, 1.15, 1.20, .075, .58);
  roundedBox(M.wine, 0, 4.36, 1.14, .52, 1.60, .40, .025, { seg: 1, res: 10 });
  box(M.butter, 0, 4.36, 1.355, .26, 1.42, .025);
  for (const side of [-1, 1]) box(M.brass, side * .275, 4.36, 1.14, .045, 1.42, .29);
  box(M.brass, 0, 5.16, 1.14, .65, .08, .49);
  box(M.brass, 0, 5.335, 1.14, .12, .27, .12);
  box(M.brass, 0, 5.50, 1.14, .12, .10, .12);
  box(M.brass, 0, 5.39, 1.14, .39, .08, .10);

  // Original stepped rear roof lantern, with acoustic exhaust cowls at each end.
  box(M.wine, 0, 4.77, -1.42, 2.32, .22, .52);
  box(M.brass, 0, 4.915, -1.42, 2.40, .07, .60);
  box(M.teal, 0, 4.985, -1.42, 1.92, .07, .32);
  for (const x of [-1.55, 1.55]) {
    cylinder(M.steel, x, 4.79, -1.42, .10, .26, { seg: 8, res: 10 });
    cylinder(M.navy, x, 4.925, -1.42, .135, .035, { seg: 8, res: 10 });
    cylinder(M.ivory, x, 4.96, -1.42, .15, .045, { seg: 8, res: 10 });
  }

  // Upper front glass, framed playbills and glimpses of the rehearsal/gallery rooms.
  windowAt(M, -1.48, 1.54, bodyFront, .54, 1.04, '+z', 'foyer');
  windowAt(M, -1.52, 2.58, bodyFront, .48, .48);
  windowAt(M, 1.52, 2.58, bodyFront, .48, .48);
  for (const z of [-.35, .33]) {
    windowAt(M, -2.14, 1.84, z, .40, 1.14, '-x', 'rehearsal');
    windowAt(M, 2.14, 1.84, z, .40, 1.14, '+x', 'gallery');
  }
  for (const x of [-.95, .95]) windowAt(M, x, 3.48, bodyBack, .63, .54, '-z');

  // Broad stepped marquee connects to the front wall and carries the Korean name.
  box(M.wine, 0, 2.92, 1.51, 3.28, .61, 1.33);
  box(M.brass, 0, 2.92, 2.20, 3.34, .57, .07);
  box(M.brass, 0, 3.26, 1.54, 3.42, .08, 1.42);
  atlasCell(M, 'sign', 0, 2.92, 2.242, 3.24, .50);
  for (const x of [-1.57, 1.57]) for (const y of [2.69, 3.14]) {
    cylinder(M.butter, x, y, 2.246, .025, .018, { axis: 'z', seg: 8, res: 10 });
  }
  // Striped lower canopy and brass supports shelter the new glazed vestibule.
  for (const side of [-1, 1]) box(M.stone, ex + side * .72, .245, 1.66, .24, .19, 1.57, { uv: .9 });
  roundedBox(M.teal, ex, 2.54, 1.66, 1.80, .13, 1.57, .035, { seg: 1, res: 10 });
  for (let i = 0; i < 9; i++) {
    const x = ex - .80 + i * .20, mat = i % 2 ? M.ivory : M.blush;
    box(mat, x, 2.61, 1.66, .19, .018, 1.49);
    box(mat, x, 2.49, 2.425, .19, .12, .045);
  }
  for (const side of [-1, 1]) {
    box(M.brass, side * .72, 2.39, 1.84, .045, .20, .17);
    box(M.teal, ex + side * .72, 1.39, 1.66, .10, 2.10, 1.57);
    decal(M.glass, ex + side * .773, 1.40, 1.67, 1.35, 1.87, side > 0 ? '+x' : '-x');
    box(M.ivory, ex + side * .773, 1.40, 1.67, .024, 1.90, .035);
    for (const y of [.44, 2.35]) box(M.ivory, ex + side * .773, y, 1.67, .025, .045, 1.35);
    box(M.ivory, ex + side * .72, 1.40, 2.42, .055, 1.95, .045);
  }

  // Double door fronts sit on the required entrance, (0, +2.45), facing +z.
  box(M.stone, ex, .38, 2.30, 1.45, .02, .26);
  box(M.ivory, ex, .409, 2.31, 1.43, .018, .27);
  box(M.wine, ex, 1.39, front - .105, 1.38, 2.00, .15);
  box(M.teal, ex, 1.40, front - .063, 1.29, 1.93, .045);
  for (const side of [-1, 1]) {
    decal(M.glass, ex + side * .322, 1.50, front - .012, .55, 1.42, '+z');
    box(M.ivory, ex + side * .62, 1.43, front - .016, .035, 1.92, .025);
  }
  box(M.ivory, ex, 1.43, front - .016, .035, 1.92, .025);
  box(M.ivory, ex, 2.36, front - .016, 1.30, .045, .025);
  box(M.teal, ex, 2.425, front - .04, 1.44, .10, .06);
  box(M.brass, ex, .72, front - .016, 1.30, .11, .025);
  for (const x of [-.10, .10]) box(M.brass, ex + x, 1.26, front - .009, .025, .30, .018);
  // Grounded shallow treads climb to the 40 cm sill without entering the door glass.
  for (const [bottom, top, z, w, d] of [[.15, .25, 1.89, 1.70, .40], [.25, .31, 2.10, 1.62, .36], [.31, .37, 2.30, 1.54, .30]]) {
    box(M.stone, ex, (bottom + top) / 2, z, w, top - bottom, d);
    box(M.rose, ex, top + .006, z, .72, .012, d - .045);
  }

  // Two warm door lamps are mounted directly on the outer vestibule jambs.
  for (const x of [-.72, .72]) {
    box(M.navy, x, 2.15, 2.425, .12, .23, .04);
    box(M.butter, x, 2.15, 2.443, .075, .15, .008);
  }
  box(M.navy, -.94, 1.72, .95, .35, .23, .18);
  atlasCell(M, 'number', -.94, 1.72, 1.045, .31, .19);
  box(M.brass, 1.52, 1.54, .90, .53, .87, .08);
  atlasCell(M, 'poster', 1.52, 1.54, .945, .47, .79);
  box(M.brass, 1.52, 2.12, .90, .73, .24, .08);
  atlasCell(M, 'ticket', 1.52, 2.12, .946, .67, .18);
  atlasCell(M, 'open', -.31, 1.93, front - .009, .50, .18);
  // The source's round ticket kiosk becomes a connected counter beside the door.
  cylinder(M.stone, 1.52, .18, 1.10, .31, .06, { seg: 10, res: 10 });
  cylinder(M.wine, 1.52, .49, 1.10, .26, .56, { seg: 10, res: 10 });
  cylinder(M.brass, 1.52, .805, 1.10, .29, .07, { seg: 10, res: 10 });
  box(M.wine, 1.52, .63, 1.36, .50, .27, .04);
  atlasCell(M, 'notice', 1.52, .63, 1.384, .46, .23);

  // Source queue rail and rose carpet are kept to either side of the entrance.
  for (const side of [-1, 1]) {
    for (const z of [1.94, 2.30]) {
    cylinder(M.brass, ex + side * .98, .44, z, .043, .58, { seg: 8, res: 10 });
      cylinder(M.butter, ex + side * .98, .72, z, .06, .04, { seg: 8, res: 10 });
    }
    box(M.brass, ex + side * .98, .70, 2.12, .035, .035, .36);
    box(M.rose, ex + side * 1.11, .157, 1.80, .30, .014, .91);
  }

  // Oak bench, flowering pots and a small bin give the forecourt a lived-in scale.
  for (const x of [-2.14, -1.40]) {
    for (const z of [1.32, 1.60]) box(M.dark, x, .35, z, .055, .40, .055);
    box(M.dark, x, .77, 1.30, .055, .45, .055);
  }
  for (const z of [1.32, 1.46, 1.60]) box(M.timber, -1.77, .60, z, .94, .055, .115, { uv: .75 });
  for (const y of [.79, .94]) roundedBox(M.timber, -1.77, y, 1.30, .94, .09, .045, .01, { seg: 1, res: 10 });
  plant(M, -2.32, 2.02, .78);
  plant(M, 2.28, 2.02, .78);
  roundedBox(M.teal, 1.77, .42, 2.05, .32, .54, .33, .025, { seg: 1, res: 10 });
  box(M.navy, 1.77, .715, 2.05, .34, .045, .35);
  box(M.charcoal, 1.77, .62, 2.221, .18, .09, .012);
  atlasCell(M, 'recycle', 1.77, .43, 2.226, .27, .11);

  // Rainwater is caught by the cornice and led down clipped pipes to the paving.
  for (const side of [-1, 1]) {
    const x = side * 2.17, z = -.69;
    cylinder(M.teal, x, 1.78, z, .033, 3.12, { seg: 8, res: 10 });
    box(M.teal, x, 3.18, z + .07, .075, .06, .18);
    for (const y of [.53, 1.53, 2.60]) box(M.ivory, x, y, z, .09, .035, .10);
    box(M.teal, x, .22, z + .10, .07, .14, .20);
  }
  // Bracketed outdoor AC: rounded housing, fan guard, fins and wall refrigerant line.
  box(M.steel, 2.21, 2.42, -.05, .20, .06, .79);
  roundedBox(M.ivory, 2.31, 2.72, -.05, .30, .54, .82, .025, { seg: 1, res: 10 });
  cylinder(M.navy, 2.472, 2.72, -.23, .17, .024, { axis: 'x', seg: 10, res: 10 });
  cylinder(M.steel, 2.488, 2.72, -.23, .13, .018, { axis: 'x', seg: 10, res: 10 });
  cylinder(M.ivory, 2.501, 2.72, -.23, .035, .02, { axis: 'x', seg: 8, res: 10 });
  for (let i = 0; i < 4; i++) box(M.teal, 2.497, 2.57 + i * .095, -.23, .016, .018, .29);
  for (let i = 0; i < 4; i++) box(M.steel, 2.493, 2.53 + i * .11, .20, .024, .018, .20);
  box(M.ivory, 2.20, 1.79, -.52, .065, 1.77, .065);

  // Rear stage door and stoop turn the original blank back into a plausible service side.
  box(M.wine, 0, 1.23, -2.075, .92, 1.92, .18);
  box(M.teal, 0, 1.24, -2.173, .78, 1.78, .035);
  box(M.brass, .31, 1.23, -2.198, .035, .25, .02);
  box(M.stone, 0, .22, -2.20, 1.17, .14, .27);
  for (const x of [-.36, .36]) box(M.ivory, x, 1.24, -2.196, .035, 1.78, .025);
  box(M.navy, 0, 2.36, -2.078, .80, .26, .14);
  atlasCell(M, 'stage', 0, 2.36, -2.158, .74, .20, '-z');
  box(M.navy, .67, 2.19, -2.079, .13, .24, .14);
  box(M.butter, .67, 2.19, -2.158, .075, .16, .025);
  // A fixed pipe connects the stage-house cornice to a drain shoe at ground level.
  cylinder(M.teal, 1.78, 2.40, -2.05, .029, 4.24, { seg: 8, res: 10 });
  box(M.teal, 1.78, 4.51, -2.035, .065, .06, .10);
  for (const y of [.57, 2.42, 4.21]) box(M.brass, 1.78, y, -2.045, .075, .03, .12);
  box(M.teal, 1.78, .22, -2.10, .06, .14, .16);

  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Neighbourhood theatre exceeds town budget: ${points} points`);
  return { materials, textures, bake: { rays: 48, far: 1.2, strength: .40 } };
}

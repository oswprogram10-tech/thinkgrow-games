// 영화 촬영 스튜디오 & 야외 세트장. Keep the original flat-roofed charcoal
// two-storey studio, butter-yellow bands, coral base, rooftop projector and street lights.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, brickTexture, concreteTexture,
  glassTexture, drawing,
} from '../../style.mjs';

const rgb = (c) => [...c.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const ink = (c) => `rgb(${c.map(Math.round).join(',')})`;
const tube = { seg: 8, res: 10 };
const lowTube = { seg: 8, res: 20 };
const CELL = {
  sign: [0, 0, 512, 120],
  stage: [0, 128, 192, 176],
  control: [200, 128, 192, 176],
  exterior: [0, 312, 192, 176],
  poster: [200, 312, 142, 176],
  number: [350, 312, 70, 56],
  open: [426, 312, 86, 56],
  notice: [350, 376, 162, 112],
};

function studioAtlas() {
  const ivory = ink(P.ivory), cream = ink(P.cream), charcoal = ink(P.charcoal);
  const navy = ink(P.navy), teal = ink(P.teal), mint = ink(P.mint);
  const butter = ink(P.butter), peach = ink(P.peach), sage = ink(P.sage);
  const walnut = ink(WOODS.walnut.base), steel = ink(P.steel), clay = ink(P.clay);
  const text = (x, y, size, value, fill = charcoal, extra = '') =>
    `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${fill}" ${extra}>${value}</text>`;
  const camera = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 38 L-20 77 M0 38 L23 77 M0 38 L0 77" stroke="${charcoal}" stroke-width="5"/>
    <rect x="-22" y="5" width="48" height="31" rx="4" fill="${navy}" stroke="${ivory}" stroke-width="3"/>
    <circle cx="2" cy="20" r="11" fill="${teal}" stroke="${ivory}" stroke-width="3"/>
    <path d="M-17 4 L-12 -8 H8 L15 5" fill="${walnut}" stroke="${charcoal}" stroke-width="3"/>
    <rect x="24" y="14" width="17" height="11" rx="3" fill="${butter}"/>
  </g>`;
  const sign = `<g><rect x="3" y="3" width="506" height="114" rx="12" fill="${navy}" stroke="${ink(P.brass)}" stroke-width="5"/>
    <rect x="12" y="12" width="488" height="96" rx="8" fill="none" stroke="${ivory}" stroke-width="2"/>
    <g fill="${butter}"><circle cx="30" cy="31" r="4"/><circle cx="30" cy="89" r="4"/><circle cx="482" cy="31" r="4"/><circle cx="482" cy="89" r="4"/></g>
    ${text(256, 59, 54, '영화 촬영 스튜디오', ivory, 'text-anchor="middle" font-weight="bold"')}
    ${text(256, 98, 29, '야외 세트장  ·  소품 제작', butter, 'text-anchor="middle"')}</g>`;
  const stage = `<g><rect width="192" height="176" fill="${ink(P.sky)}"/><rect y="116" width="192" height="60" fill="${ink(P.sand)}"/>
    <rect x="11" y="18" width="170" height="98" fill="${ink(P.peach)}" stroke="${ivory}" stroke-width="5"/>
    <path d="M11 98 Q50 75 91 97 T181 92 V116 H11Z" fill="${sage}"/>
    <rect x="27" y="33" width="46" height="40" fill="${mint}"/><path d="M25 73 H76" stroke="${walnut}" stroke-width="5"/>
    <path d="M116 52 H162 V97 H116Z" fill="${butter}" stroke="${clay}" stroke-width="4"/>
    <path d="M109 51 L139 29 L169 51" fill="${clay}" stroke="${ivory}" stroke-width="4"/>
    ${camera(91, 78, .55)}${text(95, 165, 15, '작은 마을 세트', charcoal, 'text-anchor="middle"')}</g>`;
  const control = `<g><rect width="192" height="176" fill="${ink(P.sky)}"/><rect y="117" width="192" height="59" fill="${ink(P.cream)}"/>
    <rect x="12" y="20" width="168" height="94" rx="4" fill="${charcoal}" stroke="${ivory}" stroke-width="5"/>
    <rect x="22" y="31" width="66" height="48" fill="${ink(P.mint)}"/><rect x="96" y="31" width="70" height="48" fill="${ink(P.peach)}"/>
    <path d="M27 68 L48 48 L64 61 L82 39 M101 67 L123 47 L139 57 L164 40" fill="none" stroke="${ivory}" stroke-width="4"/>
    <path d="M23 91 H169" stroke="${ink(P.brass)}" stroke-width="5"/><circle cx="45" cy="101" r="5" fill="${butter}"/><circle cx="66" cy="101" r="5" fill="${teal}"/><circle cx="87" cy="101" r="5" fill="${clay}"/>
    ${text(96, 163, 15, '편집 · 조명 조정실', charcoal, 'text-anchor="middle"')}</g>`;
  const exterior = `<g><rect width="192" height="176" fill="${ink(P.sky)}"/><rect y="126" width="192" height="50" fill="${sage}"/>
    <circle cx="148" cy="36" r="20" fill="${butter}"/><path d="M13 121 V66 L51 43 L88 66 V121Z" fill="${ink(P.clay)}" stroke="${ivory}" stroke-width="4"/>
    <path d="M8 67 L51 37 L94 67" fill="none" stroke="${walnut}" stroke-width="7"/><rect x="26" y="79" width="19" height="22" fill="${ink(P.sky)}"/><rect x="58" y="81" width="19" height="40" fill="${walnut}"/>
    <path d="M109 122 V79 M103 122 H116 M108 81 L130 72" stroke="${charcoal}" stroke-width="4"/><path d="M128 69 L152 64 L146 82 L126 80Z" fill="${ivory}" stroke="${navy}" stroke-width="3"/>
    ${text(96, 162, 15, '골목 야외 촬영 세트', charcoal, 'text-anchor="middle"')}</g>`;
  const poster = `<g><rect width="142" height="176" fill="${ink(P.cream)}" stroke="${ink(P.brass)}" stroke-width="6"/>
    <rect x="9" y="10" width="124" height="28" fill="${navy}"/>${text(71, 30, 17, '오늘의 장면', ivory, 'text-anchor="middle"')}
    <rect x="15" y="49" width="112" height="76" fill="${ink(P.sky)}"/><circle cx="102" cy="65" r="13" fill="${butter}"/>
    <path d="M19 120 L51 83 L74 105 L92 89 L123 120Z" fill="${sage}"/>${camera(67, 105, .45)}
    ${text(71, 149, 14, '우리 동네 한 컷', charcoal, 'text-anchor="middle"')}${text(71, 166, 11, '촬영 준비 중', teal, 'text-anchor="middle"')}</g>`;
  const number = `<g><rect width="70" height="56" rx="5" fill="${navy}" stroke="${ivory}" stroke-width="3"/>${text(35, 38, 25, '12-7', ivory, 'text-anchor="middle"')}</g>`;
  const open = `<g><rect width="86" height="56" rx="5" fill="${ink(P.mint)}" stroke="${teal}" stroke-width="3"/>${text(43, 36, 20, '영업중', navy, 'text-anchor="middle"')}</g>`;
  const notice = `<g><rect width="162" height="112" rx="6" fill="${navy}" stroke="${ink(P.brass)}" stroke-width="4"/>
    ${text(81, 26, 17, '오늘 촬영 안내', ivory, 'text-anchor="middle"')}
    <path d="M14 37 H148" stroke="${ink(P.brass)}" stroke-width="2"/>
    ${text(81, 64, 18, '골목 장면  ·  14:00', butter, 'text-anchor="middle"')}
    ${text(81, 91, 14, '조용히 지나가 주세요', ivory, 'text-anchor="middle"')}</g>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${ivory}"/>
    <svg x="0" y="0" width="512" height="120" viewBox="0 0 512 120">${sign}</svg>
    <svg x="0" y="128" width="192" height="176" viewBox="0 0 192 176">${stage}</svg>
    <svg x="200" y="128" width="192" height="176" viewBox="0 0 192 176">${control}</svg>
    <svg x="0" y="312" width="192" height="176" viewBox="0 0 192 176">${exterior}</svg>
    <svg x="200" y="312" width="142" height="176" viewBox="0 0 142 176">${poster}</svg>
    <svg x="350" y="312" width="70" height="56" viewBox="0 0 70 56">${number}</svg>
    <svg x="426" y="312" width="86" height="56" viewBox="0 0 86 56">${open}</svg>
    <svg x="350" y="376" width="162" height="112" viewBox="0 0 162 112">${notice}</svg>
  </svg>`, 512, 512);
}

function face(facing, plane) {
  const isX = facing.endsWith('x'), side = facing.startsWith('-') ? -1 : 1;
  const point = (u, y, out = 0) => isX ? [plane + side * out, y, -side * u] : [side * u, y, plane + side * out];
  return {
    box(mat, u, y, out, w, h, d) { return box(mat, ...point(u, y, out), ...(isX ? [d, h, w] : [w, h, d])); },
    glass(u, y, out, w, h) { return decal(M.glass, ...point(u, y, out), w, h, facing); },
    label(cell, u, y, out, w, h) { return atlasLabel(cell, ...point(u, y, out), w, h, facing); },
  };
}

let M;
function atlasLabel(name, x, y, z, w, h, facing = '+z') {
  const part = decal(M.print, x, y, z, w, h, facing), [u, v, a, b] = CELL[name];
  part.uvs = part.uvs.map((n, i) => (i % 2 ? v + n * b : u + n * a) / 512);
  return part;
}

function windowAt(f, u, y, w, h, scene = null, divided = true) {
  f.box(M.dark, u, y, 0.025, w + 0.15, h + 0.15, 0.10);
  f.box(M.ivory, u, y, 0.069, w + 0.035, h + 0.035, 0.035);
  if (scene) f.label(scene, u, y, 0.091, w - 0.018, h - 0.018);
  else f.glass(u, y, 0.091, w - 0.018, h - 0.018);
  for (const dx of [-w / 2, w / 2]) f.box(M.teal, u + dx, y, 0.105, 0.045, h + 0.035, 0.035);
  for (const dy of [-h / 2, h / 2]) f.box(M.teal, u, y + dy, 0.105, w + 0.035, 0.045, 0.035);
  if (divided) {
    f.box(M.ivory, u, y, 0.109, 0.035, h, 0.03);
    f.box(M.ivory, u, y + h * 0.08, 0.109, w, 0.035, 0.03);
  }
  f.box(M.stone, u, y - h / 2 - 0.075, 0.074, w + 0.23, 0.085, 0.19);
}

function plant(x, z, s = 1) {
  cylinder(M.clay, x, 0.31, z, 0.17 * s, 0.27, { ...lowTube, seg: 10 });
  cylinder(M.ivory, x, 0.45, z, 0.19 * s, 0.045, { ...lowTube, seg: 10 });
  cylinder(M.soil, x, 0.476, z, 0.145 * s, 0.012, { ...lowTube, seg: 10 });
  for (const [dx, dz, h] of [[-0.09, 0.02, 0.46], [0.07, 0.04, 0.57], [0, -0.06, 0.40]]) {
    const leaf = roundedBox(M.leaf, x + dx * s, 0.47 + h * s / 2, z + dz * s, 0.16 * s, h * s, 0.12 * s, 0.035, { seg: 1, res: 0.13 });
    transform(leaf, { rotZ: dx < 0 ? 15 : -12, about: [x + dx * s, 0.47, z + dz * s] });
  }
  for (const dx of [-0.08, 0.07]) {
    cylinder(M.peach, x + dx * s, 0.96 * s, z + 0.02, 0.05 * s, 0.035, { ...lowTube, seg: 7 });
    cylinder(M.butter, x + dx * s, 0.98 * s, z + 0.02, 0.018 * s, 0.014, { ...lowTube, seg: 7 });
  }
}

export default async function make(row) {
  const textures = [
    await plasterTexture(P.navy, { size: 128, seed: 91071 }),
    await brickTexture(P.clay, { rows: 9, mortar: P.cream, size: 128, seed: 81071 }),
    await concreteTexture(P.sand, { joint: 0.55, size: 128, seed: 12071 }),
    await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128, seed: 11071 }),
    await studioAtlas(),
  ];
  const materials = [
    { name: 'Soft charcoal studio render', texture: 0 },
    { name: 'Coral running-bond brick base', texture: 1 },
    { name: 'Warm concrete paving and sills', texture: 2 },
    { name: 'Opaque reflected studio glass', texture: 3 },
    { name: 'Korean studio sign and set scenes', texture: 4 },
  ];
  M = { wall: 0, brick: 1, stone: 2, glass: 3, print: 4 };
  const color = (key, c) => M[key] = materials.push({ name: key, color: rgb(c) }) - 1;
  color('ivory', P.ivory);
  color('butter', P.butter);
  color('teal', P.teal);
  color('navy', P.navy);
  color('charcoal', P.charcoal);
  color('dark', P.charcoal.map(v => v * 0.72));
  color('brass', P.brass);
  color('steel', P.steel);
  color('walnut', WOODS.oak.base);
  color('leaf', P.sage);
  color('peach', P.peach);
  color('clay', P.clay);
  color('soil', WOODS.walnut.base.map(v => v * 0.55));

  const soft = { seg: 1, res: 10 };
  const cx = -0.72, frontZ = 1.56;

  // Match the original raised apron, small left-hand block and open right-hand yard.
  box(M.stone, 0, 0.10, 0, row.w, 0.20, row.d, { uv: 1, res: 0.9 });
  box(M.stone, 0, 0.25, 0, 5.00, 0.10, 4.60, { uv: 1, res: 1 });
  roundedBox(M.brick, cx, 0.56, -0.12, 3.20, 0.52, 3.44, 0.025, { seg: 1, res: 0.9 });
  roundedBox(M.wall, cx, 1.78, -0.12, 3.12, 2.96, 3.36, 0.035, { seg: 1, res: 0.85, uv: 1.55 });
  box(M.brick, cx, 0.56, -0.12, 3.20, 0.52, 3.44, { uv: 1.3 });
  box(M.butter, cx, 2.03, -0.12, 3.20, 0.14, 3.44);
  box(M.ivory, cx, 2.11, -0.12, 3.18, 0.025, 3.42);
  box(M.butter, cx, 3.21, -0.12, 3.24, 0.22, 3.48);
  roundedBox(M.charcoal, cx, 3.36, -0.12, 3.28, 0.08, 3.52, 0.02, soft);
  box(M.navy, cx, 3.405, -0.12, 3.10, 0.01, 3.34);
  // Acoustic wall ribs retain the original soundstage's vertical rhythm.
  for (const z of [-1.35, -0.45, 0.45]) {
    box(M.charcoal, -2.305, 1.95, z, 0.08, 2.27, 0.10);
    box(M.charcoal, 0.865, 1.40, z, 0.07, 1.14, 0.08);
  }
  for (const x of [-2.04, -1.48, 0.20, 0.64]) box(M.charcoal, x, 1.40, 1.585, 0.10, 1.14, 0.07);

  const front = face('+z', frontZ), back = face('-z', -1.80);
  const left = face('-x', -2.28), right = face('+x', 0.84);

  // The original three upper bays: two editing rooms and a centre film display.
  windowAt(front, -1.72, 2.59, 0.68, 0.56, 'control', false);
  windowAt(front, 0.36, 2.59, 0.68, 0.56, 'stage', false);
  windowAt(front, -0.66, 2.59, 0.68, 0.56, 'exterior', false);
  windowAt(front, -1.46, 1.36, 0.90, 0.82, 'stage', false);
  // High side windows leave the acoustically insulated studio walls believable.
  for (const z of [-0.95, 0.65]) {
    windowAt(left, z, 2.63, 0.65, 0.44, null, true);
    windowAt(right, -z, 2.63, 0.65, 0.44, null, true);
  }
  for (const x of [-1.55, 0.10]) windowAt(back, -x, 2.60, 0.65, 0.47, null, true);

  // A single brass-edged Korean nameplate sits flush to the roof fascia.
  roundedBox(M.navy, cx, 3.16, 1.66, 3.05, 0.46, 0.10, 0.025, soft);
  atlasLabel('sign', cx, 3.16, 1.717, 2.94, 0.41);

  // Glazed vestibule places the double door at the catalog entrance, facing +z.
  const entrance = row.entrance || { x: 0, z: 2.4 };
  box(M.stone, entrance.x, 0.34, 2.10, 1.26, 0.08, 0.60);
  box(M.ivory, entrance.x, 0.39, 2.28, 1.20, 0.025, 0.24);
  box(M.stone, entrance.x, 0.36, 2.04, 1.20, 0.12, 0.28);
  box(M.ivory, entrance.x, 0.43, 2.04, 1.23, 0.025, 0.29);
  for (const s of [-1, 1]) {
    box(M.teal, entrance.x + s * 0.52, 1.39, 1.97, 0.085, 1.98, 0.83);
    box(M.ivory, entrance.x + s * 0.52, 1.39, 2.36, 0.075, 1.98, 0.08);
    decal(M.glass, entrance.x + s * 0.565, 1.40, 1.98, 0.69, 1.75, s > 0 ? '+x' : '-x');
  }
  // Door leaves and glass sit on the +z entrance plane (z = 2.4).
  box(M.navy, entrance.x, 1.39, 2.34, 1.02, 1.98, 0.10);
  decal(M.glass, entrance.x, 1.41, entrance.z - 0.011, 0.88, 1.83, '+z');
  for (const x of [-0.47, 0, 0.47]) box(M.ivory, entrance.x + x, 1.39, 2.39, 0.035, 1.98, 0.02);
  for (const y of [0.43, 2.36]) box(M.ivory, entrance.x, y, 2.39, 1.04, 0.06, 0.02);
  box(M.teal, entrance.x, 0.54, 2.39, 0.93, 0.16, 0.02);
  for (const x of [-0.13, 0.13]) box(M.brass, entrance.x + x, 1.24, 2.392, 0.035, 0.28, 0.016);
  atlasLabel('open', entrance.x - 0.24, 1.92, 2.396, 0.31, 0.20);
  // Small striped canopy and two shallow, grounded steps.
  roundedBox(M.navy, entrance.x, 2.44, 1.97, 1.28, 0.10, 0.84, 0.025, soft);
  for (let i = 0; i < 7; i++) {
    const x = entrance.x - 0.54 + i * 0.18, mat = i % 2 ? M.ivory : M.butter;
    const stripe = box(mat, x, 2.498, 1.97, 0.18, 0.016, 0.78);
    transform(stripe, { rotX: 5, about: [x, 2.44, 1.97] });
    box(mat, x, 2.42, 2.377, 0.18, 0.12, 0.03);
  }
  for (const x of [entrance.x - 0.52, entrance.x + 0.52]) box(M.brass, x, 2.31, 2.08, 0.03, 0.20, 0.39);
  // Warm sconce, address plate, and set notice flank the door.
  box(M.navy, -0.80, 2.02, frontZ + 0.09, 0.18, 0.24, 0.10);
  box(M.brass, -0.80, 2.02, frontZ + 0.152, 0.13, 0.18, 0.03);
  box(M.butter, -0.80, 2.02, frontZ + 0.173, 0.085, 0.12, 0.012);
  box(M.navy, -0.80, 1.68, frontZ + 0.075, 0.32, 0.23, 0.08);
  atlasLabel('number', -0.80, 1.68, frontZ + 0.12, 0.28, 0.20);

  // Preserve the source's giant film reel, clapperboard and amber roof spotlight.
  box(M.charcoal, -1.16, 3.59, -0.22, 1.40, 0.38, 0.92);
  cylinder(M.steel, -1.16, 4.78, -0.20, 1.06, 0.28, { ...tube, axis: 'z', seg: 20 });
  cylinder(M.navy, -1.16, 4.78, -0.041, 0.91, 0.045, { ...tube, axis: 'z', seg: 20 });
  cylinder(M.brass, -1.16, 4.78, -0.005, 0.205, 0.045, { ...tube, axis: 'z', seg: 12 });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    cylinder(M.ivory, -1.16 + Math.cos(a) * 0.47, 4.78 + Math.sin(a) * 0.47, -0.006, 0.16, 0.028, { ...tube, axis: 'z', seg: 10 });
  }
  roundedBox(M.charcoal, 0.06, 3.98, 0.23, 1.08, 1.16, 0.24, 0.025, soft);
  for (const y of [3.86, 4.22]) box(M.ivory, 0.06, y, 0.357, 0.88, 0.11, 0.025);
  const lid = box(M.charcoal, 0.06, 4.67, 0.23, 1.08, 0.22, 0.28);
  transform(lid, { rotZ: -7, about: [0.06, 4.67, 0.23] });
  for (let i = 0; i < 5; i++) {
    const p = box(i % 2 ? M.charcoal : M.ivory, -0.36 + i * 0.21, 4.67, 0.379, 0.21, 0.19, 0.02);
    transform(p, { rotZ: -7, about: [0.06, 4.67, 0.23] });
  }
  box(M.brass, 0.06, 4.91, 0.22, 0.10, 0.28, 0.12);
  cylinder(M.brass, 0.06, 4.79, 0.19, 0.07, 0.58, { ...tube, seg: 8 });
  cylinder(M.clay, 0.06, 5.26, 0.19, 0.30, 0.50, { ...tube, axis: 'z', seg: 12 });
  cylinder(M.butter, 0.06, 5.26, 0.463, 0.255, 0.055, { ...tube, axis: 'z', seg: 12 });
  // Low service fittings stay behind the landmark sculpture.
  box(M.stone, 0.16, 3.46, -1.13, 0.54, 0.12, 0.52);
  cylinder(M.ivory, 0.16, 3.73, -1.13, 0.22, 0.43, { ...tube, seg: 12 });
  cylinder(M.steel, 0.16, 3.96, -1.13, 0.24, 0.045, { ...tube, seg: 12 });
  cylinder(M.steel, -1.75, 3.56, -1.27, 0.09, 0.32, { ...tube, seg: 10 });
  cylinder(M.navy, -1.75, 3.74, -1.27, 0.15, 0.045, { ...tube, seg: 10 });

  // Rainwater pipes are fixed to the front corner and rear service wall.
  for (const [x, z] of [[-2.32, 1.48], [0.78, -1.82]]) {
    cylinder(M.teal, x, 1.82, z, 0.035, 2.96, { ...tube, seg: 8 });
    for (const y of [0.50, 1.55, 2.87]) box(M.ivory, x, y, z, 0.09, 0.035, 0.09);
    box(M.teal, x, 0.35, z + (z > 0 ? 0.06 : -0.06), 0.07, 0.07, 0.15);
  }
  // Rear service door and loading notice.
  back.box(M.navy, 0.05, 1.35, 0.045, 0.88, 1.96, 0.10);
  back.box(M.teal, 0.05, 1.35, 0.102, 0.76, 1.84, 0.025);
  back.glass(0.05, 1.53, 0.12, 0.46, 1.15);
  back.box(M.brass, 0.29, 1.24, 0.13, 0.035, 0.28, 0.035);
  back.label('notice', 1.35, 1.45, 0.035, 1.02, 0.71);

  // Wall-mounted AC on the right service side, with fan guard and brackets.
  for (const x of [-1.88, -1.22]) box(M.steel, x, 0.98, -1.95, 0.08, 0.06, 0.30);
  box(M.ivory, -1.55, 1.29, -1.97, 0.88, 0.52, 0.30);
  cylinder(M.navy, -1.74, 1.29, -2.139, 0.17, 0.025, { ...tube, axis: 'z', seg: 12 });
  cylinder(M.steel, -1.74, 1.29, -2.157, 0.135, 0.018, { ...tube, axis: 'z', seg: 12 });
  cylinder(M.ivory, -1.74, 1.29, -2.172, 0.035, 0.014, { ...tube, axis: 'z', seg: 8 });
  for (let i = 0; i < 5; i++) box(M.navy, -1.74, 1.16 + i * 0.065, -2.173, 0.24, 0.012, 0.012);
  for (let i = 0; i < 5; i++) box(M.steel, -1.27, 1.12 + i * 0.08, -2.129, 0.18, 0.018, 0.02);

  // A-frame slate, old-fashioned studio spotlight and a flowering street planter.
  roundedBox(M.walnut, -1.43, 0.96, 2.02, 0.62, 0.74, 0.10, 0.025, soft);
  box(M.navy, -1.43, 0.96, 2.078, 0.54, 0.66, 0.025);
  atlasLabel('poster', -1.43, 0.96, 2.094, 0.50, 0.62);
  for (const s of [-1, 1]) {
    const leg = box(M.walnut, -1.43 + s * 0.20, 0.62, 1.99, 0.045, 0.64, 0.045);
    transform(leg, { rotX: s * 9, about: [-1.43 + s * 0.20, 0.62, 1.99] });
  }
  box(M.brass, -1.43, 1.35, 2.03, 0.68, 0.035, 0.09);
  // The original tall spotlight is planted in the rear half of the outdoor yard.
  box(M.navy, 1.66, 0.41, -0.85, 0.84, 0.22, 0.84);
  cylinder(M.steel, 1.66, 1.39, -0.85, 0.075, 1.74, tube);
  for (const y of [0.73, 1.80, 2.15]) cylinder(M.brass, 1.66, y, -0.85, 0.095, 0.045, tube);
  cylinder(M.navy, 1.66, 2.56, -0.89, 0.42, 0.42, { ...tube, axis: 'z', seg: 12 });
  cylinder(M.butter, 1.66, 2.56, -0.65, 0.345, 0.055, { ...tube, axis: 'z', seg: 12 });
  for (const dx of [-0.39, 0.39]) box(M.steel, 1.66 + dx, 2.30, -0.86, 0.045, 0.50, 0.07);
  box(M.steel, 1.66, 2.06, -0.86, 0.82, 0.045, 0.07);
  // Camera dolly on two rails mirrors the source's smaller front prop.
  for (const x of [1.37, 1.95]) box(M.steel, x, 0.34, 1.15, 0.06, 0.08, 1.40);
  box(M.navy, 1.66, 0.46, 1.20, 0.80, 0.14, 0.70);
  for (const x of [1.37, 1.95]) for (const z of [0.98, 1.43]) cylinder(M.charcoal, x, 0.414, z, 0.07, 0.075, { ...tube, axis: 'x' });
  box(M.steel, 1.66, 0.88, 1.20, 0.12, 0.72, 0.12);
  roundedBox(M.charcoal, 1.66, 1.43, 1.20, 0.44, 0.42, 0.50, 0.025, soft);
  cylinder(M.brass, 1.66, 1.43, 1.51, 0.16, 0.16, { ...tube, axis: 'z', seg: 10 });
  cylinder(M.teal, 1.66, 1.43, 1.60, 0.105, 0.025, { ...tube, axis: 'z', seg: 10 });
  box(M.navy, 1.66, 1.69, 1.20, 0.29, 0.10, 0.16);
  plant(-2.08, 2.08, 0.78);

  // A small recycling bin and timber waiting bench fit along the open yard edge.
  roundedBox(M.teal, 2.22, 0.57, 2.04, 0.36, 0.54, 0.36, 0.03, soft);
  box(M.navy, 2.22, 0.865, 2.04, 0.39, 0.05, 0.39);
  box(M.ivory, 2.22, 0.63, 2.231, 0.22, 0.14, 0.02);
  for (const z of [-0.28, 0.40]) {
    box(M.navy, 2.27, 0.48, z, 0.24, 0.36, 0.045);
    box(M.navy, 2.40, 0.73, z, 0.045, 0.55, 0.045);
  }
  for (const x of [2.16, 2.27, 2.38]) box(M.walnut, x, 0.68, 0.06, 0.085, 0.065, 0.85);
  for (const y of [0.84, 0.99]) box(M.walnut, 2.40, y, 0.06, 0.045, 0.10, 0.85);

  // A lightweight, visibly braced storefront flat suggests the outdoor street set.
  box(M.walnut, 1.67, 1.12, -1.98, 1.18, 1.64, 0.10);
  box(M.ivory, 1.67, 1.15, -1.918, 1.08, 1.55, 0.025);
  atlasLabel('exterior', 1.67, 1.15, -2.036, 1.06, 1.52, '-z');
  box(M.clay, 1.67, 1.89, -1.91, 1.26, 0.12, 0.20);
  const setFront = face('+z', -1.90);
  windowAt(setFront, 1.43, 1.31, 0.39, 0.50, null, true);
  setFront.box(M.teal, 1.94, 0.99, 0.03, 0.34, 1.20, 0.025);
  setFront.glass(1.94, 1.16, 0.05, 0.25, 0.62);
  for (const x of [1.18, 2.16]) {
    box(M.walnut, x, 0.35, -2.14, 0.075, 0.10, 0.42);
    const brace = box(M.walnut, x, 0.93, -2.10, 0.045, 1.23, 0.045);
    transform(brace, { rotX: -14, about: [x, 0.93, -2.10] });
  }

  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Cinema studio exceeds the town budget: ${points} points`);
  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.40 } };
}

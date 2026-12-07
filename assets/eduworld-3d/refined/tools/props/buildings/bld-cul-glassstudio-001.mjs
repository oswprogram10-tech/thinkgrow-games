// 유리공예 & 스테인드글라스 공방. Preserve the original low studio, faceted
// jewel spire and paired kiln stacks; dress it as a lived-in Korean craft shop.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, brickTexture, concreteTexture,
  roofTexture, glassTexture, drawing,
} from '../../style.mjs';

const rgb = (c) => [...c.map((v) => v / 255), 1];
const ink = (c) => `rgb(${c.map(Math.round).join(',')})`;
const tube = { seg: 8, res: 0.16 };
const lowTube = { seg: 8, res: 0.22 };
const CELL = {
  sign: [0, 0, 512, 112],
  display: [0, 118, 244, 174],
  workroom: [250, 118, 256, 174],
  rose: [0, 298, 120, 120],
  poster: [126, 298, 148, 206],
  open: [280, 298, 108, 64],
  number: [396, 298, 108, 64],
  side: [280, 370, 224, 134],
};

function glassAtlas() {
  const cream = ink(P.cream), ivory = ink(P.ivory), charcoal = ink(P.charcoal);
  const teal = ink(P.teal), mint = ink(P.mint), sky = ink(P.sky);
  const navy = ink(P.navy), lilac = ink(P.lilac), butter = ink(P.butter);
  const peach = ink(P.peach), sage = ink(P.sage), clay = ink(P.clay);
  const oak = ink(WOODS.oak.base), walnut = ink(WOODS.walnut.base);
  const text = (x, y, size, value, fill = charcoal, anchor = 'middle', extra = '') =>
    `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${fill}" text-anchor="${anchor}" ${extra}>${value}</text>`;
  const flower = (x, y, r) => `<g transform="translate(${x} ${y})">${Array.from({ length: 6 }, (_, i) => {
    const a = i * 60;
    return `<path d="M0 0 C${r * .72} ${-r * .4} ${r * .72} ${-r * 1.25} 0 ${-r * 1.18} C${-r * .72} ${-r * 1.25} ${-r * .72} ${-r * .4} 0 0Z" fill="${[teal, sky, lilac, butter, mint, peach][i]}" stroke="${ivory}" stroke-width="2" transform="rotate(${a})"/>`;
  }).join('')}<circle r="${r * .22}" fill="${butter}" stroke="${charcoal}" stroke-width="2"/></g>`;
  const shelfGoods = (ox, oy, scale = 1) => `<g transform="translate(${ox} ${oy}) scale(${scale})">
    <path d="M8 78 H224 M8 130 H224" stroke="${oak}" stroke-width="8"/>
    <path d="M12 74 H220 M12 126 H220" stroke="${ink(P.brass)}" stroke-width="3"/>
    <rect x="20" y="23" width="48" height="49" fill="${sky}" stroke="${charcoal}" stroke-width="3"/>
    <path d="M20 61 L40 28 L68 62Z" fill="${teal}" stroke="${ivory}" stroke-width="3"/><path d="M40 28 L48 72" stroke="${ivory}" stroke-width="3"/>
    <rect x="83" y="30" width="46" height="42" fill="${cream}" stroke="${charcoal}" stroke-width="3"/>
    <path d="M83 56 L106 31 L129 56Z" fill="${lilac}" stroke="${ivory}" stroke-width="3"/><path d="M106 31 V72" stroke="${ivory}" stroke-width="3"/>
    <path d="M150 36 Q169 22 190 37 L187 70 H153Z" fill="${mint}" stroke="${charcoal}" stroke-width="3"/><path d="M160 38 L178 68 M182 37 L158 67" stroke="${ivory}" stroke-width="3"/>
    <rect x="20" y="89" width="39" height="36" rx="8" fill="${peach}" stroke="${charcoal}" stroke-width="3"/><path d="M26 108 Q40 91 53 108" fill="none" stroke="${ivory}" stroke-width="4"/>
    <path d="M81 102 Q104 78 127 102 V125 H81Z" fill="${sky}" stroke="${teal}" stroke-width="4"/><path d="M92 101 L105 121 L118 101" fill="none" stroke="${ivory}" stroke-width="4"/>
    <rect x="152" y="91" width="41" height="34" fill="${butter}" stroke="${charcoal}" stroke-width="3"/><path d="M152 108 H193 M172 91 V125" stroke="${ivory}" stroke-width="3"/>
  </g>`;
  const sign = `<rect x="4" y="4" width="504" height="104" rx="12" fill="${teal}" stroke="${ink(P.brass)}" stroke-width="6"/>
    <rect x="14" y="13" width="484" height="86" rx="8" fill="none" stroke="${ivory}" stroke-width="2"/>
    <path d="M25 23 L38 36 L25 49 L12 36Z M487 23 L500 36 L487 49 L474 36Z" fill="${butter}" stroke="${ivory}" stroke-width="2"/>
    ${text(256, 55, 31, '유리공예 · 스테인드글라스', ivory, 'middle', 'font-weight="bold"')}
    ${text(256, 87, 19, '빛을 빚는 작은 공방', butter)}`;
  const display = `<rect width="244" height="174" fill="${sky}"/><rect x="8" y="8" width="228" height="158" fill="${cream}" stroke="${ivory}" stroke-width="5"/>
    <path d="M13 139 Q58 118 101 139 T232 133 V166 H13Z" fill="${sage}"/><circle cx="201" cy="30" r="14" fill="${butter}"/>
    ${shelfGoods(0, 8, 1)}<path d="M13 82 L231 82" stroke="${walnut}" stroke-width="5"/>
    ${text(122, 160, 14, '유리등 · 창문 장식 · 작은 소품', teal)}`;
  const workroom = `<rect width="256" height="174" fill="${sky}"/><rect x="8" y="8" width="240" height="158" fill="${cream}" stroke="${ivory}" stroke-width="5"/>
    <rect x="20" y="18" width="84" height="80" fill="${navy}" stroke="${oak}" stroke-width="6"/>
    <path d="M21 19 L62 57 L21 97Z" fill="${teal}" stroke="${ivory}" stroke-width="3"/><path d="M103 19 L62 57 L103 97Z" fill="${lilac}" stroke="${ivory}" stroke-width="3"/>
    <path d="M21 97 L62 57 L103 97Z" fill="${butter}" stroke="${ivory}" stroke-width="3"/><path d="M21 19 L62 57 L103 19Z" fill="${peach}" stroke="${ivory}" stroke-width="3"/>
    <path d="M20 111 H236 M20 145 H236" stroke="${oak}" stroke-width="8"/><path d="M24 108 H232" stroke="${ink(P.brass)}" stroke-width="3"/>
    <path d="M130 106 Q135 77 151 97 L158 108 M165 107 Q171 80 187 98 L194 108 M202 108 Q210 78 227 96 L231 108" fill="none" stroke="${teal}" stroke-width="6"/>
    <path d="M129 106 H238 V142 H129Z" fill="${walnut}"/><path d="M140 119 H224" stroke="${butter}" stroke-width="4"/>
    ${text(133, 160, 13, '작업대 · 유리 조각 · 납선 공예', teal)}`;
  const rose = `<circle cx="60" cy="60" r="57" fill="${navy}" stroke="${ink(P.brass)}" stroke-width="5"/>
    <circle cx="60" cy="60" r="47" fill="${teal}" stroke="${ivory}" stroke-width="3"/>
    ${Array.from({ length: 8 }, (_, i) => `<path d="M60 60 L60 14 A46 46 0 0 1 ${60 + Math.cos((i + 1) * Math.PI / 4) * 46} ${60 + Math.sin((i + 1) * Math.PI / 4) * 46}Z" fill="${[sky, lilac, butter, mint, peach, teal, sky, sage][i]}" stroke="${ivory}" stroke-width="2"/>`).join('')}
    ${flower(60, 60, 17)}<circle cx="60" cy="60" r="5" fill="${charcoal}"/>`;
  const poster = `<rect width="148" height="206" fill="${ink(P.cream)}" stroke="${ink(P.brass)}" stroke-width="6"/>
    <rect x="9" y="9" width="130" height="35" rx="4" fill="${navy}"/>${text(74, 33, 18, '오늘의 유리 공예', ivory)}
    <rect x="17" y="54" width="114" height="101" fill="${sky}" stroke="${teal}" stroke-width="4"/>
    <path d="M20 140 L73 63 L128 140Z" fill="${mint}" stroke="${ivory}" stroke-width="3"/><path d="M20 140 L73 103 L128 140Z" fill="${lilac}" stroke="${ivory}" stroke-width="3"/>
    ${flower(74, 103, 24)}<path d="M14 169 H134" stroke="${ink(P.brass)}" stroke-width="3"/>
    ${text(74, 187, 14, '빛을 담은 작은 조각', teal)}${text(74, 201, 11, '체험 수업 · 예약 환영', charcoal)}`;
  const open = `<rect width="108" height="64" rx="8" fill="${mint}" stroke="${teal}" stroke-width="4"/>${text(54, 43, 25, '영업중', navy)}`;
  const number = `<rect width="108" height="64" rx="7" fill="${navy}" stroke="${ink(P.brass)}" stroke-width="4"/>${text(54, 43, 25, '12-4', ivory)}`;
  const side = `<rect width="224" height="134" fill="${sky}"/><rect x="8" y="8" width="208" height="118" fill="${cream}"/>
    <path d="M12 92 H212 M12 117 H212" stroke="${oak}" stroke-width="7"/><path d="M20 25 H73 V90 H20Z" fill="${navy}" stroke="${teal}" stroke-width="4"/>
    <path d="M20 25 L46 58 L20 90Z" fill="${butter}" stroke="${ivory}" stroke-width="3"/><path d="M73 25 L46 58 L73 90Z" fill="${lilac}" stroke="${ivory}" stroke-width="3"/>
    <rect x="100" y="34" width="34" height="56" rx="10" fill="${peach}" stroke="${charcoal}" stroke-width="3"/><rect x="151" y="41" width="42" height="49" fill="${teal}" stroke="${charcoal}" stroke-width="3"/>
    ${text(112, 113, 12, '유리 화병 · 조명', teal)}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${ivory}"/>
    <svg x="0" y="0" width="512" height="112" viewBox="0 0 512 112">${sign}</svg>
    <svg x="0" y="118" width="244" height="174" viewBox="0 0 244 174">${display}</svg>
    <svg x="250" y="118" width="256" height="174" viewBox="0 0 256 174">${workroom}</svg>
    <svg x="0" y="298" width="120" height="120" viewBox="0 0 120 120">${rose}</svg>
    <svg x="126" y="298" width="148" height="206" viewBox="0 0 148 206">${poster}</svg>
    <svg x="280" y="298" width="108" height="64" viewBox="0 0 108 64">${open}</svg>
    <svg x="396" y="298" width="108" height="64" viewBox="0 0 108 64">${number}</svg>
    <svg x="280" y="370" width="224" height="134" viewBox="0 0 224 134">${side}</svg>
  </svg>`;
  return drawing(svg, 512, 512);
}

function atlasLabel(mat, cell, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, a, b] = CELL[cell];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + n * b : u + n * a) / 512);
  return p;
}

function face(facing, plane, M) {
  const isX = facing.endsWith('x'), sign = facing.startsWith('-') ? -1 : 1;
  const at = (u, y, out = 0) => isX ? [plane + sign * out, y, -sign * u] : [sign * u, y, plane + sign * out];
  return {
    box(mat, u, y, out, w, h, d) { return box(mat, ...at(u, y, out), ...(isX ? [d, h, w] : [w, h, d])); },
    glass(u, y, out, w, h) { return decal(M.glass, ...at(u, y, out), w, h, facing); },
    art(cell, u, y, out, w, h) { return atlasLabel(M.print, cell, ...at(u, y, out), w, h, facing); },
  };
}

function windowAt(f, M, u, y, w, h, scene = null, divided = true) {
  f.box(M.dark, u, y, 0.025, w + 0.14, h + 0.14, 0.09);
  f.box(M.ivory, u, y, 0.071, w + 0.035, h + 0.035, 0.035);
  if (scene) f.art(scene, u, y, 0.094, w - 0.02, h - 0.02);
  else f.glass(u, y, 0.094, w - 0.02, h - 0.02);
  for (const dx of [-w / 2, w / 2]) f.box(M.teal, u + dx, y, 0.104, 0.042, h + 0.035, 0.032);
  for (const dy of [-h / 2, h / 2]) f.box(M.teal, u, y + dy, 0.104, w + 0.035, 0.042, 0.032);
  if (divided) {
    f.box(M.ivory, u, y, 0.108, 0.028, h, 0.026);
    f.box(M.ivory, u, y + h * 0.12, 0.108, w, 0.028, 0.026);
  }
  f.box(M.stone, u, y - h / 2 - 0.075, 0.066, w + 0.20, 0.085, 0.17);
}

function polygonBand(materialsByFace, cx, cz, y0, y1, r0, r1, sides = 8, phase = Math.PI / 8) {
  const grouped = new Map();
  const point = (r, y, i) => [cx + Math.cos(phase + (i % sides) * Math.PI * 2 / sides) * r, y,
    cz + Math.sin(phase + (i % sides) * Math.PI * 2 / sides) * r];
  for (let i = 0; i < sides; i++) {
    const mat = materialsByFace[i % materialsByFace.length];
    if (!grouped.has(mat)) grouped.set(mat, { material: mat, positions: [], normals: [], uvs: [], indices: [] });
    const part = grouped.get(mat), base = part.positions.length / 3;
    const q = [point(r0, y0, i), point(r1, y1, i), point(r1, y1, i + 1), point(r0, y0, i + 1)];
    const a = q[1].map((v, k) => v - q[0][k]), b = q[2].map((v, k) => v - q[0][k]);
    let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const len = Math.hypot(...n) || 1; n = n.map((v) => v / len);
    part.positions.push(...q.flat());
    part.normals.push(...n, ...n, ...n, ...n);
    part.uvs.push(0, 1, 0, 0, 1, 0, 1, 1);
    part.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  for (const part of grouped.values()) {
    const xs = [], ys = [], zs = [];
    for (let i = 0; i < part.positions.length; i += 3) { xs.push(part.positions[i]); ys.push(part.positions[i + 1]); zs.push(part.positions[i + 2]); }
    part.box = { min: [Math.min(...xs), Math.min(...ys), Math.min(...zs)], max: [Math.max(...xs), Math.max(...ys), Math.max(...zs)] };
    allParts().push(part);
  }
}

function plant(M, x, z, flower = false, scale = 1) {
  cylinder(M.clay, x, 0.28 * scale, z, 0.16 * scale, 0.25 * scale, lowTube);
  cylinder(M.ivory, x, 0.415 * scale, z, 0.18 * scale, 0.035 * scale, lowTube);
  cylinder(M.soil, x, 0.436 * scale, z, 0.14 * scale, 0.012 * scale, lowTube);
  for (const [dx, dz, h] of [[-0.09, 0.02, 0.37], [0.07, 0.04, 0.48], [0, -0.06, 0.34]]) {
    const leaf = roundedBox(M.leaf, x + dx * scale, 0.44 * scale + h * scale / 2, z + dz * scale,
      0.15 * scale, h * scale, 0.12 * scale, 0.025, { seg: 1, res: 0.2 });
    transform(leaf, { rotZ: dx < 0 ? 13 : -10, about: [x + dx * scale, 0.44 * scale, z + dz * scale] });
  }
  if (flower) for (const dx of [-0.08, 0.07]) {
    cylinder(M.peach, x + dx * scale, 0.89 * scale, z + 0.02, 0.045 * scale, 0.025, { ...lowTube, seg: 7 });
    cylinder(M.butter, x + dx * scale, 0.91 * scale, z + 0.02, 0.017 * scale, 0.012, { ...lowTube, seg: 7 });
  }
}

function addKiln(M, x, z, small = false) {
  const hScale = small ? 0.72 : 1;
  const top = (y) => 0.30 + (y - 0.30) * hScale;
  const rScale = small ? 0.76 : 1;
  const r = (v) => v * rScale;
  box(M.stone, x, 0.18, z, r(0.92), 0.12, r(0.94));
  polygonBand([M.kiln, M.clay, M.oven], x, z, top(0.24), top(0.53), r(0.42), r(0.39), 10, 0);
  polygonBand([M.kiln, M.oven, M.clay, M.kiln], x, z, top(0.53), top(2.10), r(0.39), r(0.30), 10, 0);
  polygonBand([M.dark, M.brass], x, z, top(2.10), top(2.25), r(0.34), r(0.34), 10, 0);
  polygonBand([M.dark, M.oven], x, z, top(2.25), top(2.48), r(0.34), r(0.30), 10, 0);
  polygonBand([M.dark], x, z, top(2.48), top(3.95), r(0.30), r(0.22), 10, 0);
  polygonBand([M.kiln, M.brass], x, z, top(3.95), top(4.10), r(0.25), r(0.30), 10, 0);
  cylinder(M.dark, x, top(4.10) + 0.018, z, r(0.22), 0.036 * hScale, { ...tube, seg: 10 });
  for (const y of [0.86, 1.78]) {
    polygonBand([M.steel], x, z, top(y), top(y + 0.06), r(0.397), r(0.393), 10, 0);
  }
  // A little fire-viewing mouth and its amber glass sit flush on the kiln's front.
  const front = z + r(0.392);
  box(M.dark, x, top(1.05), front, r(0.28), 0.38 * hScale, 0.04);
  box(M.light, x, top(1.05), front + 0.023, r(0.16), 0.19 * hScale, 0.018);
  box(M.oven, x, top(0.79), front + 0.027, r(0.31), 0.045, 0.03);
}

export default async function make(row) {
  const textures = [
    await plasterTexture(P.cream, { size: 192, seed: 91241 }),
    await brickTexture([190, 132, 112], { rows: 9, mortar: P.cream, size: 128, seed: 81241 }),
    await concreteTexture(P.sand, { joint: 0.55, size: 128, seed: 12241 }),
    await roofTexture([94, 105, 113], { rows: 8, size: 128, seed: 10241 }),
    await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128, seed: 11241 }),
    await glassAtlas(),
  ];
  const materials = [
    { name: 'Warm ivory plaster', texture: 0 }, { name: 'Rose brick lower course', texture: 1 },
    { name: 'Stone paving and ceramic sills', texture: 2 }, { name: 'Slate flat roof', texture: 3 },
    { name: 'Opaque reflected workshop glass', texture: 4 }, { name: 'Korean glass studio signs and craft displays', texture: 5 },
  ];
  const M = { wall: 0, brick: 1, stone: 2, roof: 3, glass: 4, print: 5 };
  const color = (key, name, c) => M[key] = materials.push({ name, color: rgb(c) }) - 1;
  color('ivory', 'Soft ivory trim', P.ivory);
  color('teal', 'Deep teal painted wood', P.teal);
  color('dark', 'Charcoal ironwork', P.charcoal);
  color('brass', 'Muted brass fittings', P.brass);
  color('walnut', 'Warm walnut joinery', WOODS.walnut.base);
  color('clay', 'Clay kiln ceramic', P.clay);
  color('kiln', 'Kiln red clay', [180, 104, 84]);
  color('oven', 'Kiln face terracotta', [192, 119, 95]);
  color('stoneKiln', 'Kiln firebrick', [171, 115, 95]);
  color('darkKiln', 'Charcoal kiln flues', P.navy);
  color('steel', 'Warm steel hardware', P.steel);
  color('light', 'Amber furnace light', P.butter);
  color('leaf', 'Leaf green', P.sage);
  color('soil', 'Potting soil', WOODS.walnut.base.map((v) => v * 0.56));
  color('peach', 'Warm lamp glass', P.peach);
  color('jewelTeal', 'Stained glass turquoise', P.teal);
  color('jewelSky', 'Stained glass blue', P.sky);
  color('jewelLilac', 'Stained glass lilac', P.lilac);
  color('jewelMint', 'Stained glass mint', P.mint);
  color('jewelButter', 'Stained glass butter', P.butter);
  color('jewelPeach', 'Stained glass coral', P.peach);
  color('jewelSage', 'Stained glass sage', P.sage);
  color('jewelBlue', 'Stained glass deep blue', P.navy);
  color('jewelGold', 'Stained glass gold', P.brass);
  color('jewelIvory', 'Stained glass ivory', P.ivory);
  color('oak', 'Oak window shelf', WOODS.oak.base);

  // Full lot pad and low one-storey box preserve the original compact massing.
  box(M.stone, 0, 0.07, 0, row.w, 0.14, row.d, { uv: 1, res: 0.65 });
  box(M.brick, 0, 0.22, 0, 3.98, 0.18, 4.26);
  box(M.ivory, 0, 0.315, 0, 3.88, 0.035, 4.18);

  // The body has a real front opening, a simple back, and connected side returns.
  const wallBottom = 0.32, wallTop = 3.48, wallH = wallTop - wallBottom, wallY = (wallTop + wallBottom) / 2;
  box(M.wall, 0, wallY, -2.02, 3.76, wallH, 0.12, { uv: 1.3, res: 0.8 });
  for (const x of [-1.82, 1.82]) box(M.wall, x, wallY, 0, 0.12, wallH, 4.12, { uv: 1.3, res: 0.8 });
  for (const x of [-1.28, 1.28]) box(M.wall, x, wallY, 2.02, 1.08, wallH, 0.12, { uv: 1.3, res: 0.8 });
  box(M.wall, 0, 2.91, 2.02, 1.48, 1.14, 0.12, { uv: 1.3, res: 0.8 });
  // Rose-brick plinth and teal belt make the walls feel grounded.
  box(M.brick, 0, 0.49, 0, 3.82, 0.33, 4.20);
  box(M.ivory, 0, 0.665, 0, 3.88, 0.055, 4.23);
  box(M.teal, 0, 0.72, 0, 3.84, 0.045, 4.20);

  // Dark, projecting flat cap and the matching narrow eaves retain the original roof silhouette.
  box(M.roof, 0, 3.57, 0, 4.08, 0.18, 4.38, { uv: 1.2 });
  box(M.brass, 0, 3.675, 0, 3.94, 0.035, 4.24);

  const front = face('+z', 2.08, M), back = face('-z', -2.08, M);
  const left = face('-x', -1.88, M), right = face('+x', 1.88, M);

  // Big workshop display windows, with small true frames, mullions and projecting sills.
  windowAt(front, M, -1.20, 1.48, 0.90, 1.26, 'display', false);
  windowAt(front, M, 1.20, 1.48, 0.90, 1.26, 'workroom', false);
  front.box(M.ivory, -1.20, 0.795, 0.08, 1.05, 0.06, 0.18);
  front.box(M.ivory, 1.20, 0.795, 0.08, 1.05, 0.06, 0.18);
  // Four small coloured transom panes echo the jewel spire above the door.
  for (let i = 0; i < 4; i++) {
    const x = -0.48 + i * 0.32, mat = [M.teal, M.sky, M.lilac, M.butter][i];
    box(mat, x, 2.69, 2.155, 0.27, 0.19, 0.035);
    box(M.ivory, x, 2.69, 2.18, 0.035, 0.21, 0.018);
  }
  atlasLabel(M.print, 'rose', 0, 2.68, 2.19, 0.34, 0.34);

  // A readable Korean signboard sits below the roofline, centred over the entrance.
  box(M.walnut, 0, 3.16, 2.14, 3.38, 0.60, 0.13);
  box(M.teal, 0, 3.16, 2.218, 3.28, 0.52, 0.035);
  atlasLabel(M.print, 'sign', 0, 3.16, 2.24, 3.20, 0.49);
  for (const x of [-1.63, 1.63]) {
    cylinder(M.brass, x, 3.16, 2.22, 0.035, 0.035, { axis: 'z', seg: 8 });
  }

  // Front door lies at the catalog entrance and the short side walls make a tiny vestibule.
  const entrance = row.entrance || { x: 0, z: 2.4 };
  for (const s of [-1, 1]) {
    box(M.wall, entrance.x + s * 0.57, 1.46, 2.23, 0.12, 2.28, 0.34);
    box(M.teal, entrance.x + s * 0.565, 1.43, 2.385, 0.045, 2.05, 0.025);
  }
  box(M.stone, entrance.x, 0.16, 2.275, 1.40, 0.12, 0.25);
  box(M.stone, entrance.x, 0.255, 2.155, 1.30, 0.10, 0.24);
  box(M.ivory, entrance.x, 0.31, 2.36, 1.18, 0.035, 0.08);
  box(M.walnut, entrance.x, 1.32, 2.33, 1.06, 1.98, 0.075);
  box(M.teal, entrance.x, 1.32, 2.375, 0.98, 1.90, 0.025);
  box(M.ivory, entrance.x, 0.81, 2.39, 0.90, 0.82, 0.018);
  box(M.walnut, entrance.x, 0.81, 2.39, 0.80, 0.72, 0.015);
  decal(M.glass, entrance.x, 1.62, 2.39, 0.76, 0.72, '+z');
  box(M.ivory, entrance.x, 1.235, 2.39, 0.83, 0.035, 0.018);
  box(M.ivory, entrance.x - 0.42, 1.65, 2.39, 0.025, 0.76, 0.018);
  box(M.ivory, entrance.x + 0.42, 1.65, 2.39, 0.025, 0.76, 0.018);
  box(M.brass, entrance.x + 0.31, 1.28, 2.38, 0.035, 0.28, 0.025);
  cylinder(M.brass, entrance.x + 0.31, 1.26, 2.38, 0.055, 0.035, { axis: 'z', seg: 8 });
  atlasLabel(M.print, 'open', entrance.x, 2.02, 2.40, 0.36, 0.20);
  // Small striped canopy: alternating canvas panels and a neat scalloped front edge.
  roundedBox(M.walnut, entrance.x, 2.49, 2.15, 1.47, 0.12, 0.48, 0.025, { seg: 1, res: 0.20 });
  for (let i = 0; i < 7; i++) {
    const x = entrance.x - 0.60 + i * 0.20;
    const stripe = box(i % 2 ? M.ivory : M.teal, x, 2.535, 2.15, 0.195, 0.022, 0.43);
    transform(stripe, { rotX: 5, about: [x, 2.49, 2.15] });
    box(i % 2 ? M.ivory : M.teal, x, 2.475, 2.38, 0.195, 0.105, 0.035);
  }
  // Warm sconces and a house number plaque flank the entry.
  box(M.walnut, -0.83, 2.16, 2.14, 0.18, 0.24, 0.08);
  box(M.brass, -0.83, 2.16, 2.19, 0.13, 0.17, 0.035);
  box(M.light, -0.83, 2.16, 2.215, 0.08, 0.11, 0.018);
  atlasLabel(M.print, 'number', 0.82, 2.12, 2.16, 0.38, 0.23);

  // Side and back glazing shows that the studio wraps around the original box.
  windowAt(left, M, -0.96, 2.25, 0.78, 0.84, 'side', true);
  windowAt(left, M, 0.66, 2.25, 0.78, 0.84, null, true);
  windowAt(right, M, -0.95, 2.25, 0.72, 0.82, 'side', true);
  windowAt(back, M, -1.06, 2.12, 0.82, 0.92, 'display', true);
  windowAt(back, M, 0.92, 2.12, 0.82, 0.92, null, true);
  // A rear service door and little delivery notice.
  back.box(M.walnut, 0, 1.34, 0.035, 0.92, 2.02, 0.08);
  back.box(M.teal, 0, 1.34, 0.082, 0.82, 1.92, 0.025);
  back.glass(0, 1.62, 0.099, 0.56, 0.76);
  back.box(M.brass, 0.30, 1.25, 0.105, 0.035, 0.28, 0.025);

  // Rooftop retains the signature stained-glass lantern-like tiered spire.
  const jewelFaces = [M.jewelBlue, M.jewelTeal, M.jewelSky, M.jewelMint, M.jewelLilac, M.jewelTeal, M.jewelSky, M.jewelBlue];
  const crownFaces = [M.jewelLilac, M.jewelBlue, M.jewelTeal, M.jewelMint, M.jewelSky, M.jewelTeal, M.jewelBlue, M.jewelLilac];
  polygonBand(crownFaces, 0, -0.12, 3.66, 3.91, 0.82, 0.70, 8);
  polygonBand(jewelFaces, 0, -0.12, 3.91, 4.15, 0.70, 0.58, 8);
  polygonBand(jewelFaces, 0, -0.12, 4.15, 4.72, 0.58, 0.44, 8);
  polygonBand(jewelFaces, 0, -0.12, 4.72, 5.26, 0.44, 0.30, 8);
  polygonBand(jewelFaces, 0, -0.12, 5.26, 5.70, 0.30, 0.15, 8);
  polygonBand([M.jewelGold, M.jewelButter], 0, -0.12, 5.70, 5.86, 0.15, 0, 8);
  for (let i = 0; i < 8; i++) {
    const a = Math.PI / 8 + i * Math.PI / 4;
    cylinder(M.brass, Math.cos(a) * 0.61, 4.48, -0.12 + Math.sin(a) * 0.61, 0.018, 0.62, { ...tube, seg: 6 });
  }

  // A small rooftop water tank, twin vents and a capped rain gutter sit clear of the spire.
  box(M.stone, -1.42, 3.75, -1.63, 0.66, 0.12, 0.62);
  box(M.brass, -1.42, 3.82, -1.63, 0.58, 0.035, 0.54);
  cylinder(M.ivory, -1.42, 4.06, -1.63, 0.25, 0.43, { ...tube, seg: 10, bevel: 0.025 });
  cylinder(M.ivory, -1.42, 4.29, -1.63, 0.27, 0.05, { ...tube, seg: 10 });
  cylinder(M.teal, -1.42, 3.86, -1.63, 0.28, 0.035, { ...tube, seg: 10 });
  for (const [x, z, h] of [[1.40, -1.53, 0.34], [-0.76, -1.69, 0.24]]) {
    cylinder(M.steel, x, 3.70 + h / 2, z, 0.09, h, { ...tube, seg: 8 });
    cylinder(M.ivory, x, 3.70 + h, z, 0.13, 0.035, { ...tube, seg: 8 });
  }
  cylinder(M.steel, 0, 3.66, -2.11, 0.045, 4.04, { axis: 'x', seg: 10, res: 1 });

  // Original right-hand furnace pair, now believable glass kilns with banding and fire windows.
  addKiln(M, 2.08, 0.50, false);
  addKiln(M, 2.06, -1.22, true);

  // Downpipes and small rain shoes follow the building corners without leaving the lot.
  for (const [x, z] of [[-1.92, 1.82], [1.92, -1.83], [-1.92, -1.83]]) {
    cylinder(M.teal, x, 1.93, z, 0.034, 3.30, { ...tube, seg: 8 });
    for (const y of [0.54, 1.46, 2.42, 3.34]) box(M.brass, x, y, z, 0.085, 0.035, 0.075);
    box(M.teal, x, 0.30, z + (z > 0 ? 0.065 : -0.065), 0.07, 0.085, 0.14);
  }

  // Wall-mounted AC condenser, protective grille and drain hose on the right service wall.
  for (const z of [-1.18, -0.54]) box(M.steel, 2.00, 0.90, z, 0.19, 0.055, 0.12);
  box(M.ivory, 2.09, 1.31, -0.86, 0.37, 0.48, 0.78);
  box(M.steel, 2.285, 1.31, -0.86, 0.025, 0.39, 0.68);
  cylinder(M.dark, 2.31, 1.31, -0.86, 0.15, 0.035, { axis: 'x', seg: 10 });
  cylinder(M.steel, 2.335, 1.31, -0.86, 0.12, 0.02, { axis: 'x', seg: 10 });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, z = -0.86 + Math.cos(a) * 0.09, y = 1.31 + Math.sin(a) * 0.09;
    box(M.dark, 2.35, y, z, 0.018, 0.11, 0.018);
  }
  cylinder(M.ivory, 2.36, 1.31, -0.86, 0.032, 0.018, { axis: 'x', seg: 8 });

  // A-frame class board, small planters, recycling bin, glass crates and a back-edge bench.
  roundedBox(M.walnut, -1.48, 0.80, 1.88, 0.57, 0.77, 0.10, 0.025, { seg: 1, res: 0.18 });
  box(M.teal, -1.48, 0.80, 1.938, 0.49, 0.68, 0.025);
  atlasLabel(M.print, 'poster', -1.48, 0.80, 1.956, 0.45, 0.63);
  for (const s of [-1, 1]) {
    const leg = box(M.walnut, -1.48 + s * 0.19, 0.44, 1.84, 0.04, 0.62, 0.04);
    transform(leg, { rotX: s * 8, about: [-1.48 + s * 0.19, 0.44, 1.84] });
  }
  plant(M, -2.02, 1.83, true, 0.88);
  plant(M, 1.48, 1.88, false, 0.82);
  box(M.teal, 1.55, 0.40, 1.12, 0.38, 0.48, 0.38);
  box(M.ivory, 1.55, 0.66, 1.12, 0.40, 0.055, 0.40);
  box(M.brass, 1.55, 0.43, 1.32, 0.20, 0.15, 0.025);
  for (const x of [1.20, 1.66]) {
    box(M.walnut, x, 0.29, 1.55, 0.30, 0.22, 0.28);
    box(M.brass, x, 0.405, 1.55, 0.30, 0.022, 0.28);
    box(M.sky, x, 0.43, 1.55, 0.14, 0.055, 0.14);
  }
  for (const x of [-1.44, -0.54]) for (const z of [-2.27, -2.04]) box(M.walnut, x, 0.31, z, 0.05, 0.28, 0.05);
  for (const z of [-2.27, -2.15, -2.03]) box(M.walnut, -0.99, 0.49, z, 0.98, 0.06, 0.09);
  for (const y of [0.64, 0.78]) box(M.walnut, -0.99, y, -2.27, 0.98, 0.095, 0.05);

  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Glass studio exceeds the town budget: ${points} points`);
  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.38 } };
}

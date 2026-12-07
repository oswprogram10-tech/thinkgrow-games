// 물레방아 목공소: preserve the steep half-timbered mill, tall chimney,
// side waterwheel and narrow race, with a warmer, lived-in neighbourhood shopfront.
import { box, roundedBox, cylinder, decal, prism, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, roofTexture, concreteTexture,
  glassTexture, brickTexture, woodTexture, drawing,
} from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const linear = (c, k = 1) => [...c.map((v) => {
  const s = (v * k) / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const rgb = (c) => `rgb(${c.map(Math.round).join(',')})`;

const M = {
  wall: 0, stone: 1, roof: 2, glass: 3, print: 4, woodgrain: 5,
  timber: 6, ivory: 7, dark: 8, brass: 9, steel: 10, water: 11,
  leaf: 12, soil: 13, warm: 14, terracotta: 15, brick: 16,
};
const C = {
  wall: mix(P.cream, P.butter, 0.12),
  roof: mix(P.sage, P.teal, 0.23),
  oak: WOODS.oak.base,
  walnut: WOODS.walnut.base,
  teal: mix(P.teal, P.navy, 0.16),
  leaf: mix(P.sage, P.teal, 0.18),
  water: mix(P.sky, P.teal, 0.32),
};

const CELL = {
  sign: [0, 0, 512, 118],
  frontWindow: [0, 126, 250, 174],
  sideWindow: [256, 126, 250, 174],
  open: [0, 308, 130, 54],
  number: [136, 308, 92, 54],
  woodMark: [234, 308, 136, 78],
  notice: [0, 372, 512, 112],
};

function atlas() {
  const ink = rgb(P.charcoal), cream = rgb(P.ivory), brass = rgb(P.brass);
  const teal = rgb(C.teal), oak = rgb(C.oak), walnut = rgb(C.walnut);
  const sky = rgb(mix(P.sky, P.teal, 0.12)), sage = rgb(P.sage);
  const text = (x, y, size, str, fill = ink, anchor = 'middle') =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${str}</text>`;
  const shopWindow = (woodshop = false) => `<rect width="250" height="174" fill="${sky}"/>
    <rect x="9" y="8" width="232" height="158" fill="${cream}" stroke="${walnut}" stroke-width="5"/>
    <rect x="18" y="18" width="214" height="118" fill="${woodshop ? '#d3c3a1' : '#e7dfc9'}"/>
    <path d="M22 54H228M22 91H228M22 128H228" stroke="${oak}" stroke-width="7"/>
    ${woodshop
      ? `<path d="M34 37H211M52 24V52M86 24V52M120 24V52M154 24V52M188 24V52" stroke="${walnut}" stroke-width="5"/>
         <rect x="44" y="65" width="42" height="22" rx="3" fill="${rgb(P.sand)}"/><rect x="99" y="63" width="55" height="25" rx="3" fill="${rgb(P.butter)}"/><rect x="168" y="67" width="42" height="19" rx="3" fill="${rgb(P.clay)}"/>
         <path d="M51 112H202" stroke="${brass}" stroke-width="8"/>${text(125, 157, 15, '나무결을 살리는 손작업', walnut)}`
      : `<rect x="28" y="35" width="194" height="75" fill="${sage}"/><path d="M37 48H212M37 72H212M37 96H212" stroke="${oak}" stroke-width="5"/>
         <path d="M52 39V107M98 39V107M145 39V107M190 39V107" stroke="${walnut}" stroke-width="4"/>
         <rect x="61" y="115" width="47" height="13" fill="${oak}"/><rect x="132" y="115" width="58" height="13" fill="${walnut}"/>${text(125, 155, 15, '목재 건조 · 재단 작업실', walnut)}`}
    <path d="M18 19L110 18L34 131Z" fill="#ffffff" opacity=".22"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" font-family="WenQuanYi Zen Hei,sans-serif">
    <rect width="512" height="512" fill="${cream}"/>
    <g><rect x="3" y="3" width="506" height="112" rx="12" fill="${teal}" stroke="${brass}" stroke-width="5"/><rect x="11" y="11" width="490" height="96" rx="8" fill="none" stroke="${cream}" stroke-width="2"/>
      <path d="M33 23V95M478 23V95" stroke="${brass}" stroke-width="3"/>
      <circle cx="69" cy="59" r="24" fill="${rgb(P.butter)}"/><path d="M69 40V78M52 59H86M57 47L81 71M81 47L57 71" stroke="${walnut}" stroke-width="5"/>
      ${text(281, 58, 40, '물레방아 목공소', cream)}${text(281, 91, 19, '동네 목수 · 짜맞춤 · 생활 목공', rgb(P.butter))}</g>
    <g transform="translate(0 126)">${shopWindow(true)}</g><g transform="translate(256 126)">${shopWindow(false)}</g>
    <g><rect x="3" y="310" width="124" height="50" rx="7" fill="${cream}" stroke="${teal}" stroke-width="4"/>${text(65, 343, 24, '영업중', teal)}</g>
    <g><rect x="138" y="310" width="88" height="50" rx="7" fill="${teal}" stroke="${brass}" stroke-width="3"/>${text(182, 344, 24, '12-4', cream)}</g>
    <g transform="translate(234 308)"><rect width="136" height="78" rx="7" fill="${rgb(P.sand)}" stroke="${walnut}" stroke-width="4"/><path d="M19 52L66 19L113 52M28 48V67H103V48M58 67V44H75V67" fill="none" stroke="${walnut}" stroke-width="6"/>${text(68, 75, 12, '수제 가구', ink)}</g>
    <g><rect x="3" y="374" width="506" height="108" rx="9" fill="${rgb(P.sand)}" stroke="${teal}" stroke-width="4"/><path d="M28 399H484" stroke="${brass}" stroke-width="4"/>
      ${text(256, 430, 21, '좋은 나무로 오래 쓰는 물건을 만듭니다', walnut)}${text(256, 463, 17, '맞춤 선반  ·  의자 수리  ·  작은 목공 교실', teal)}</g>
  </svg>`;
  return drawing(svg, 512, 512);
}

function atlasDecal(cell, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, cw, ch] = CELL[cell];
  p.uvs = [u, v + ch, u + cw, v + ch, u + cw, v, u, v].map((n) => n / 512);
  return p;
}

function face(facing, plane) {
  const isX = facing.endsWith('x'), sign = facing.startsWith('-') ? -1 : 1;
  const at = (u, y, o = 0) => isX ? [plane + sign * o, y, -sign * u] : [sign * u, y, plane + sign * o];
  return {
    box(m, u, y, o, w, h, d) { return box(m, ...at(u, y, o), ...(isX ? [d, h, w] : [w, h, d])); },
    glass(u, y, o, w, h) { return decal(M.glass, ...at(u, y, o), w, h, facing); },
    art(cell, u, y, o, w, h) { return atlasDecal(cell, ...at(u, y, o), w, h, facing); },
  };
}

function windowAt(f, u, y, w, h, art = null, divided = true) {
  f.box(M.timber, u, y, 0.025, w + 0.13, h + 0.13, 0.08);
  f.box(M.ivory, u, y, 0.071, w + 0.015, h + 0.015, 0.035);
  if (art) f.art(art, u, y, 0.093, w - 0.035, h - 0.035);
  else f.glass(u, y, 0.093, w - 0.035, h - 0.035);
  if (divided) {
    f.box(M.timber, u, y, 0.106, 0.035, h - 0.025, 0.022);
    f.box(M.timber, u, y + 0.06, 0.106, w - 0.025, 0.035, 0.022);
  }
  f.box(M.stone, u, y - h / 2 - 0.067, 0.048, w + 0.19, 0.075, 0.17);
  f.box(M.ivory, u, y + h / 2 + 0.050, 0.035, w + 0.12, 0.055, 0.12);
}

function plant(x, z, flower = false) {
  cylinder(M.terracotta, x, 0.31, z, 0.18, 0.25, { seg: 8, res: 8 });
  cylinder(M.ivory, x, 0.45, z, 0.20, 0.045, { seg: 8, res: 8 });
  cylinder(M.soil, x, 0.48, z, 0.15, 0.018, { seg: 8, res: 8 });
  for (const [dx, dz, dy] of [[-.10, 0, .10], [.09, .04, .16], [0, -.08, .04], [.03, .09, .24]]) {
    roundedBox(M.leaf, x + dx, 0.80 + dy, z + dz, .22, .20, .18, .055, { seg: 1, res: .22 });
  }
  if (flower) for (const dx of [-.10, .08]) {
    cylinder(M.warm, x + dx, 1.12, z + .04, .055, .035, { seg: 6, res: 8 });
    cylinder(M.brass, x + dx, 1.145, z + .04, .018, .018, { seg: 6, res: 8 });
  }
}

function millWheel(cx, cy, cz) {
  // Ten separated oak spokes and twelve paddles keep the wheel unmistakable at street scale.
  for (let i = 0; i < 10; i++) {
    const a = i * 36, r = 0.62, rad = (a * Math.PI) / 180;
    const s = box(M.woodgrain, cx, cy + Math.cos(rad) * r, cz + Math.sin(rad) * r, .105, 1.02, .12, { uv: .65 });
    transform(s, { rotX: a, about: [cx, cy + Math.cos(rad) * r, cz + Math.sin(rad) * r] });
  }
  for (let i = 0; i < 12; i++) {
    const a = i * 30, rad = (a * Math.PI) / 180, r = 1.10;
    const py = cy + Math.cos(rad) * r, pz = cz + Math.sin(rad) * r;
    const paddle = box(M.timber, cx, py, pz, .17, .19, .32, { uv: .45 });
    transform(paddle, { rotX: a, about: [cx, py, pz] });
    // Pale paddle faces catch light without adding a texture or obscuring the spokes.
    const cap = box(M.woodgrain, cx + .092, py, pz, .018, .14, .26);
    transform(cap, { rotX: a, about: [cx + .092, py, pz] });
  }
  cylinder(M.timber, cx, cy, cz, 0.24, .24, { axis: 'x', seg: 10, bevel: .025, res: 8 });
  cylinder(M.brass, cx + .14, cy, cz, .095, .08, { axis: 'x', seg: 8, res: 8 });
}

export default async function make(row) {
  // Full paving slab is the catalog footprint datum; the wheel race stays inside it.
  box(M.stone, 0, .08, 0, row.w, .16, row.d, { uv: 1.0, res: .75 });
  box(M.stone, 0, .174, 0, row.w - .16, .028, row.d - .16, { uv: .8 });
  for (const x of [-2.48, 2.48]) box(M.timber, x, .205, 0, .075, .035, 4.62);
  for (const z of [-2.33, 2.33]) box(M.timber, 0, .205, z, 4.90, .035, .075);
  // Low stone foundation and the familiar cream, timber-framed two-storey body.
  box(M.brick, 0, .72, 0, 3.88, 1.12, 3.68, { uv: .72 });
  box(M.wall, 0, 2.20, 0, 3.82, 1.92, 3.62, { uv: 1.0, res: .66 });
  box(M.timber, 0, 1.36, 0, 3.96, .13, 3.76, { uv: .8 });
  box(M.timber, 0, 3.17, 0, 3.98, .16, 3.79, { uv: .8 });
  for (const x of [-1.87, -1.28, -.56, .56, 1.28, 1.87]) {
    box(M.timber, x, 2.26, 1.84, .105, 1.72, .12, { uv: .7 });
    box(M.timber, x, 2.26, -1.84, .105, 1.72, .12, { uv: .7 });
  }
  for (const z of [-1.67, 0, 1.67]) {
    box(M.timber, 1.94, 2.25, z, .11, 1.72, .11);
    box(M.timber, -1.94, 2.25, z, .11, 1.72, .11);
  }

  // Deep green tiled roof and the front-facing triangular gable echo the source model.
  prism(M.roof, M.wall, 0, 3.20, 0, 4.48, 4.12, 1.50, { ridge: 'z', slab: .14, uv: 1.0, res: .7 });
  for (const x of [-2.20, 2.20]) {
    box(M.timber, x, 3.18, 0, .10, .13, 4.18);
  }
  box(M.timber, 0, 4.73, 0, .16, .11, 4.10);
  // Gable-end bargeboards and a small round saw-blade motif above the shop sign.
  for (const s of [-1, 1]) {
    const rafter = box(M.timber, s * 1.12, 3.95, 2.04, .085, 2.70, .12);
    transform(rafter, { rotZ: s * 56, about: [s * 1.12, 3.95, 2.04] });
  }
  cylinder(M.brass, 0, 3.89, 2.12, .27, .07, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.timber, 0, 3.89, 2.17, .12, .035, { axis: 'z', seg: 10, res: 8 });
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, x = Math.cos(a) * .18, y = Math.sin(a) * .18;
    const tooth = box(M.ivory, x, 3.89 + y, 2.19, .045, .12, .025);
    transform(tooth, { rotZ: -i * 45, about: [x, 3.89 + y, 2.19] });
  }

  // Tall square chimney, capped at the original 5.38 m silhouette.
  box(M.stone, -1.56, 4.51, -1.13, .48, 1.50, .52, { uv: .55 });
  box(M.timber, -1.56, 5.31, -1.13, .64, .14, .68);
  box(M.dark, -1.56, 5.3625, -1.13, .32, .035, .34);

  // Shopfront: framed display windows, a broad Korean sign and a glazed central door.
  const front = face('+z', 1.84), back = face('-z', -1.84);
  const left = face('-x', -1.94), right = face('+x', 1.94);
  windowAt(front, -1.20, 1.02, .82, .72, 'frontWindow', true);
  windowAt(front, 1.20, 1.02, .82, .72, 'sideWindow', true);
  windowAt(front, -1.04, 2.22, .78, .78, 'sideWindow', true);
  windowAt(front, 1.04, 2.22, .78, .78, 'frontWindow', true);
  roundedBox(M.timber, 0, 2.91, 1.98, 2.90, .47, .17, .035, { seg: 1, res: .72 });
  box(M.brass, 0, 2.91, 2.074, 2.80, .39, .025);
  atlasDecal('sign', 0, 2.91, 2.091, 2.74, .35);
  // Door's front plane sits at the prescribed entrance on the +z edge.
  box(M.timber, 0, 1.20, 2.355, 1.02, 2.05, .14);
  box(M.ivory, 0, 1.20, 2.432, .91, 1.94, .025);
  box(M.dark, 0, 1.20, 2.429, .78, 1.82, .018);
  decal(M.glass, 0, 1.49, 2.441, .64, 1.15, '+z');
  box(M.woodgrain, 0, .68, 2.438, .72, .37, .018);
  box(M.brass, .27, 1.23, 2.437, .035, .31, .016);
  box(M.brass, .27, 1.22, 2.437, .095, .055, .015);
  box(M.timber, 0, 2.28, 2.31, 1.15, .09, .18);
  box(M.stone, 0, .25, 2.31, 1.28, .12, .24);
  box(M.ivory, 0, .315, 2.31, 1.17, .025, .20);
  box(M.stone, 0, .39, 2.08, 1.20, .12, .25);
  box(M.ivory, 0, .455, 2.08, 1.09, .025, .21);
  atlasDecal('open', 0, 2.06, 2.45, .47, .19);
  atlasDecal('number', .57, 2.03, 2.42, .32, .19);
  // Warm lantern above the door and a tiny hanging hours plaque.
  box(M.dark, -.73, 2.35, 2.08, .13, .22, .10);
  roundedBox(M.warm, -.73, 2.35, 2.14, .075, .13, .035, .012, { seg: 1, res: .08 });

  // Side/rear windows keep the workshop legible from both viewer angles.
  windowAt(left, -.92, 2.27, .84, .78, 'frontWindow', true);
  windowAt(left, .75, 2.27, .76, .72, null, true);
  windowAt(right, -1.18, 2.30, .72, .70, 'sideWindow', true);
  windowAt(right, 1.16, 2.25, .72, .72, null, true);
  windowAt(back, -.90, 2.20, .78, .72, 'frontWindow', true);
  windowAt(back, .88, 2.20, .78, .72, null, true);

  // A narrow timber awning shades the door; muted stripes make the entry pop.
  for (let i = 0; i < 8; i++) {
    const x = -.56 + i * .16, m = i % 2 ? M.ivory : M.teal;
    const canopy = box(m, x, 2.49, 2.20, .16, .055, .40);
    transform(canopy, { rotX: 7, about: [x, 2.49, 2.20] });
    box(m, x, 2.405, 2.38, .16, .12, .04);
  }
  for (const x of [-.57, .57]) box(M.timber, x, 2.32, 2.20, .045, .25, .42);

  // Rain goods follow the eaves; the pipes hug the timbered corners.
  for (const x of [-2.19, 2.19]) cylinder(M.steel, x, 3.18, 0, .04, 4.02, { axis: 'z', seg: 8, res: 8 });
  for (const [x, z] of [[-1.91, 1.78], [-1.91, -1.76], [1.91, -1.76]]) {
    cylinder(M.teal, x, 1.82, z, .037, 2.92, { seg: 8, res: 8 });
    for (const y of [.48, 1.46, 2.45, 3.17]) box(M.steel, x, y, z, .08, .035, .08);
    box(M.teal, x, .36, z + (z > 0 ? .06 : -.06), .08, .09, .15);
  }

  // Water race at the right edge, with a raised flume feeding the mill wheel.
  box(M.dark, 2.13, .235, 0, .84, .12, 4.56);
  box(M.water, 2.13, .305, 0, .66, .045, 4.38);
  for (const x of [1.70, 2.53]) box(M.timber, x, .38, 0, .10, .24, 4.60);
  for (const z of [-1.96, -1.30, -.63, .04, .71, 1.38, 2.02]) {
    box(M.ivory, 2.11, .334, z, .40, .008, .035);
  }
  box(M.timber, 2.13, 2.78, -1.10, .40, .16, 1.18);
  box(M.water, 2.13, 2.872, -1.10, .29, .025, 1.02);
  for (const x of [1.90, 2.36]) box(M.timber, x, 1.80, -1.10, .07, 1.95, .07);

  const wheelX = 2.11, wheelY = 1.60, wheelZ = .02;
  // Supporting trestle rises directly from the slab and straddles the watercourse.
  for (const z of [-1.18, 1.22]) {
    box(M.timber, 2.43, 1.40, z, .12, 2.44, .13);
    box(M.brass, 2.43, .31, z, .20, .08, .22);
  }
  box(M.timber, 2.43, 2.67, .02, .14, .16, 2.55);
  box(M.timber, 2.43, .57, .02, .14, .14, 2.55);
  cylinder(M.timber, wheelX, wheelY, wheelZ, .08, .62, { axis: 'x', seg: 8, res: 8 });
  millWheel(wheelX, wheelY, wheelZ);
  // Small iron collars and bolt heads on both wheel cheeks.
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, y = wheelY + Math.cos(a) * .25, z = wheelZ + Math.sin(a) * .25;
    cylinder(M.brass, 2.245, y, z, .025, .025, { axis: 'x', seg: 6, res: 8 });
  }

  // Sawn lumber on a low rack, two crates, a bench, planters and a tidy metal bin.
  for (const z of [1.66, 2.10]) box(M.timber, -1.72, .34, z, .90, .12, .10);
  for (const x of [-2.10, -1.35]) box(M.walnut, x, .57, 1.88, .08, .44, .08);
  for (let i = 0; i < 5; i++) {
    const y = .47 + i * .11;
    box(M.woodgrain, -1.72, y, 1.88, .82, .085, .38, { uv: .5 });
  }
  box(M.woodgrain, -1.64, .82, 1.88, .62, .055, .32);
  for (const [x, z] of [[-2.18, -1.88], [2.22, -1.88]]) {
    box(M.timber, x, .42, z, .46, .48, .42);
    box(M.woodgrain, x, .68, z, .50, .055, .46);
    for (const xx of [-.13, 0, .13]) box(M.brass, x + xx, .44, z + .216, .018, .30, .012);
  }
  for (const x of [-1.95, -1.08]) box(M.timber, x, .42, -1.96, .07, .50, .07);
  for (const z of [-2.08, -1.94, -1.80]) box(M.woodgrain, -1.52, .70, z, .98, .07, .09);
  plant(-2.20, 1.45, true);
  plant(-2.16, -1.06, false);
  roundedBox(M.steel, 1.54, .49, 1.86, .34, .49, .34, .025, { seg: 1, res: .22 });
  box(M.dark, 1.54, .755, 1.86, .37, .045, .37);
  atlasDecal('woodMark', 1.54, .50, 2.036, .25, .16);

  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Watermill woodworking shop exceeds the town point budget: ${points}`);
  return {
    materials: [
      { name: 'Warm lime plaster', texture: 0 }, { name: 'Pale stone paving and sills', texture: 1 },
      { name: 'Moss-green roof tiles', texture: 2 }, { name: 'Opaque reflected shop glass', texture: 3 },
      { name: 'Korean sign and workshop displays', texture: 4 }, { name: 'Oak grain', texture: 5 },
      { name: 'Dark stained mill timber', color: linear(C.walnut) }, { name: 'Ivory enamel', color: linear(P.ivory) },
      { name: 'Charcoal iron', color: linear(P.charcoal) }, { name: 'Soft brass fittings', color: linear(P.brass) },
      { name: 'Galvanized rain goods', color: linear(P.steel) }, { name: 'Mill-race water', color: linear(C.water) },
      { name: 'Sage leaves', color: linear(C.leaf) }, { name: 'Potting soil', color: linear(C.walnut, .62) },
      { name: 'Warm lantern light', color: linear(P.butter) }, { name: 'Terracotta pots', color: linear(P.clay) },
      { name: 'Soft brick foundation', texture: 1 },
    ],
    textures: [
      await plasterTexture(C.wall, { size: 256, seed: 910071 }),
      await concreteTexture(mix(P.sand, P.ivory, .44), { joint: .62, size: 128, seed: 121071 }),
      await roofTexture([94, 121, 86], { rows: 9, size: 128, seed: 101071 }),
      await glassTexture({ tint: mix(P.sky, P.teal, .12), curtain: P.ivory, size: 128, seed: 111071 }),
      await atlas(),
      await woodTexture('oak', { seed: 3071, marks: false, size: 128 }),
    ],
    bake: { rays: 48, far: 1.2, strength: .38 },
  };
}

// A small Korean apiary and honey shop.  Keep the original two-storey gable
// mass, the three little hives around the paving, and the tall rooftop tank,
// then make the street face read as a welcoming neighbourhood shop.
import { box, roundedBox, cylinder, decal, prism, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, roofTexture, concreteTexture,
  glassTexture, brickTexture, drawing,
} from '../../style.mjs';

const rgb = (c, k = 1) => `rgb(${c.map((v) => Math.round(v * k)).join(',')})`;
const linear = (c, k = 1) => [...c.map((v) => {
  const s = (v * k) / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);

// Six texture slots: building surfaces, opaque window glass, and one atlas for
// the sign, jar displays, small notices, and the bee emblem.
const M = {
  wall: 0, roof: 1, stone: 2, glass: 3, art: 4, brick: 5,
  cream: 6, teal: 7, honey: 8, wood: 9, dark: 10, brass: 11,
  steel: 12, leaf: 13, soil: 14, butter: 15, bee: 16, red: 17,
};

const C = {
  wall: mix(P.cream, P.butter, 0.22),
  roof: mix(P.clay, P.peach, 0.14),
  honey: [218, 157, 66],
  wood: WOODS.oak.base,
  darkWood: mix(WOODS.walnut.base, P.charcoal, 0.15),
  leaf: mix(P.sage, P.teal, 0.26),
};

function crop(material, x, y, z, w, h, rect, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect;
  p.uvs = [u, v + rh, u + rw, v + rh, u + rw, v, u, v]
    .map((n, i) => n / 512);
  return p;
}

function atlas() {
  const ink = rgb(P.charcoal), cream = rgb(P.ivory), teal = rgb(P.teal);
  const honey = rgb(C.honey), wood = rgb(C.wood), sage = rgb(P.sage);
  const sky = rgb(P.sky), butter = rgb(P.butter), brass = rgb(P.brass);
  const text = (x, y, size, str, fill = ink, anchor = 'middle') =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${str}</text>`;
  const jar = (x, y, col, label) => `<rect x="${x - 12}" y="${y - 15}" width="24" height="29" rx="5" fill="${col}" stroke="${wood}" stroke-width="3"/><rect x="${x - 13}" y="${y - 17}" width="26" height="6" rx="2" fill="${brass}"/><rect x="${x - 8}" y="${y - 3}" width="16" height="10" rx="2" fill="${cream}"/>${text(x, y + 5, 7, label, ink)}`;
  const bee = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse rx="22" ry="15" fill="${honey}" stroke="${ink}" stroke-width="3"/><path d="M-9-13L-17-31Q-2-38 7-18M10-12L20-30Q34-25 20-10" fill="${sky}" stroke="${ink}" stroke-width="3"/><path d="M-5-14V14M7-14V14" stroke="${ink}" stroke-width="5"/><circle cx="18" cy="-2" r="2.8" fill="${ink}"/></g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" font-family="WenQuanYi Zen Hei,sans-serif">
    <rect width="512" height="512" fill="${cream}"/>
    <g><rect x="4" y="4" width="504" height="112" rx="16" fill="${teal}" stroke="${brass}" stroke-width="6"/>
      ${bee(61, 62, .78)}<g font-weight="bold">${text(300, 56, 42, '양봉 꿀벌 농장', cream)}${text(300, 96, 28, '&amp; 허니숍  ·  HONEY SHOP', '#f4df9e')}</g></g>
    <g transform="translate(0 126)"><rect width="256" height="178" fill="${sky}"/><rect x="9" y="9" width="238" height="160" fill="${cream}" stroke="${wood}" stroke-width="6"/>
      <path d="M20 54H236M20 126H236" stroke="${wood}" stroke-width="8"/><path d="M25 51H232" stroke="${brass}" stroke-width="4"/>
      ${jar(47, 85, honey, '꿀')}${jar(92, 85, butter, '밤')}${jar(137, 85, P.peach ? rgb(P.peach) : honey, '꽃')}
      <rect x="162" y="68" width="61" height="52" rx="4" fill="${sage}" stroke="${teal}" stroke-width="4"/><path d="M171 104Q190 66 214 104" fill="none" stroke="${wood}" stroke-width="7"/><path d="M176 99H210" stroke="${honey}" stroke-width="8"/>
      ${text(128, 151, 16, '국산 벌꿀 · 작은 선물', wood)}<path d="M11 18L128 9 55 166Z" fill="#fff" opacity=".28"/></g>
    <g transform="translate(256 126)"><rect width="256" height="178" fill="${sky}"/><rect x="9" y="9" width="238" height="160" fill="${cream}" stroke="${wood}" stroke-width="6"/>
      <rect x="24" y="30" width="208" height="83" rx="5" fill="${sage}"/><path d="M39 90H216M55 49V95M88 49V95M121 49V95M154 49V95M187 49V95" stroke="${wood}" stroke-width="7"/><path d="M27 111H229" stroke="${brass}" stroke-width="8"/>
      ${bee(72, 61, .44)}${bee(164, 62, .44)}${text(128, 144, 17, '벌통 · 채밀 작업실', wood)}${text(128, 164, 12, '오늘도 달콤하게', teal)}</g>
    <g transform="translate(0 304)"><rect width="256" height="104" rx="10" fill="${teal}" stroke="${brass}" stroke-width="5"/>${text(128, 33, 24, '오늘의 꿀', cream)}${text(128, 62, 17, '아카시아  ·  야생화', '#f4df9e')}${text(128, 87, 15, '한 병의 작은 햇살', cream)}</g>
    <g transform="translate(256 304)"><rect width="128" height="52" rx="8" fill="${cream}" stroke="${teal}" stroke-width="5"/>${text(64, 35, 24, '영업중', teal)}</g>
    <g transform="translate(384 304)"><rect width="128" height="52" rx="8" fill="${teal}" stroke="${brass}" stroke-width="5"/>${text(64, 35, 26, '12-3', cream)}</g>
    <g transform="translate(256 356)"><rect width="256" height="52" fill="${sage}"/><path d="M20 25H92M164 25H236" stroke="${wood}" stroke-width="5"/>${text(128, 32, 15, '체험 예약 · 선물 포장', ink)}</g>
    <g transform="translate(0 408)"><rect width="512" height="104" fill="${cream}"/><path d="M18 20H494" stroke="${brass}" stroke-width="5"/>${text(256, 56, 19, '벌을 아끼고, 동네와 나누는 달콤한 하루', teal)}${bee(74, 82, .38)}${bee(438, 82, .38)}</g>
  </svg>`;
  return drawing(svg, 512, 512);
}

function face(facing, plane) {
  const isX = facing.endsWith('x'), sign = facing.startsWith('-') ? -1 : 1;
  const at = (u, y, o = 0) => isX ? [plane + sign * o, y, -sign * u] : [sign * u, y, plane + sign * o];
  return {
    box(m, u, y, o, w, h, d) { return box(m, ...at(u, y, o), ...(isX ? [d, h, w] : [w, h, d])); },
    glass(u, y, o, w, h) { return decal(M.glass, ...at(u, y, o), w, h, facing); },
    crop(u, y, o, w, h, rect) { return crop(M.art, ...at(u, y, o), w, h, rect, facing); },
  };
}

function windowAt(f, u, y, w, h, scene = null, split = true) {
  f.box(M.wood, u, y, 0.035, w + 0.16, h + 0.16, 0.12);
  f.box(M.cream, u, y, 0.106, w + 0.025, h + 0.025, 0.045);
  if (scene) f.crop(u, y, 0.137, w - 0.04, h - 0.04, scene);
  else f.glass(u, y, 0.137, w - 0.04, h - 0.04);
  if (split) {
    f.box(M.teal, u, y, 0.16, 0.035, h - 0.02, 0.026);
    f.box(M.teal, u, y + h * 0.10, 0.16, w - 0.02, 0.035, 0.026);
  }
  f.box(M.stone, u, y - h / 2 - 0.075, 0.08, w + 0.22, 0.075, 0.18);
  f.box(M.cream, u, y + h / 2 + 0.06, 0.07, w + 0.16, 0.06, 0.16);
}

function compactParts() {
  for (const part of allParts()) {
    const unique = new Map(), remap = [], positions = [], normals = [], uvs = [];
    for (let i = 0; i < part.positions.length / 3; i++) {
      const p = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3), uv = part.uvs.slice(i * 2, i * 2 + 2);
      const key = [...p, ...n, ...uv].map((v) => Math.round(v * 1e6)).join(',');
      if (!unique.has(key)) { unique.set(key, positions.length / 3); positions.push(...p); normals.push(...n); uvs.push(...uv); }
      remap.push(unique.get(key));
    }
    const indices = [];
    for (let i = 0; i < part.indices.length; i += 3) {
      const [a, b, c] = part.indices.slice(i, i + 3).map((v) => remap[v]);
      if (a !== b && b !== c && c !== a) indices.push(a, b, c);
    }
    Object.assign(part, { positions, normals, uvs, indices });
  }
}

function plant(x, z, h = 0.78, flower = false) {
  cylinder(M.honey, x, 0.29, z, 0.16, 0.28, { seg: 8, res: 8 });
  cylinder(M.cream, x, 0.445, z, 0.18, 0.045, { seg: 8, res: 8 });
  cylinder(M.soil, x, 0.474, z, 0.13, 0.012, { seg: 8, res: 8 });
  for (const [dx, dz, dy] of [[-.08, 0, .04], [.07, .015, .11], [0, -.06, .08]]) {
    roundedBox(M.leaf, x + dx, h - dy, z + dz, .21, .18, .16, .05, { seg: 1, res: .18 });
  }
  if (flower) for (const dx of [-.08, .07]) cylinder(M.red, x + dx, h + .08, z + .02, .05, .025, { seg: 6, res: 8 });
}

function hive(x, z, scale = 1) {
  const w = .48 * scale, d = .42 * scale;
  box(M.wood, x, .25 * scale, z, w + .10 * scale, .10 * scale, d + .10 * scale);
  box(M.honey, x, .57 * scale, z, w, .55 * scale, d);
  for (const y of [.43, .57, .71]) box(M.dark, x, y * scale, z + d / 2 + .008 * scale, w * .75, .018 * scale, .018 * scale);
  box(M.wood, x, .87 * scale, z, w + .08 * scale, .10 * scale, d + .08 * scale);
  prism(M.roof, null, x, .92 * scale, z, w + .16 * scale, d + .14 * scale, .14 * scale, { ridge: 'z', slab: .03, uv: .5, res: .18 });
  cylinder(M.bee, x + .18 * scale, .58 * scale, z + .22 * scale, .07 * scale, .035 * scale, { axis: 'z', seg: 8, res: 8 });
}

export default async function make(row) {
  // The original has a compact cream shop, a front gable, three apiary boxes,
  // and a conspicuous tank.  The full plinth is also the catalog datum.
  box(M.stone, 0, .08, 0, row.w, .16, row.d, { uv: 1.2, res: .7 });
  box(M.leaf, 0, .175, 0, row.w - .18, .025, row.d - .18, { uv: 1.1 });
  // A pale path makes the prescribed front entrance legible without changing
  // the footprint or the building's street-side massing.
  box(M.stone, 0, .198, 1.10, 1.05, .026, 2.34, { uv: .7 });
  box(M.stone, -1.42, .198, 0, .55, .026, 3.65, { uv: .7 });

  // Main two-storey shop mass and its familiar orange gable roof.
  box(M.brick, 0, .48, 0, 3.34, .64, 3.08, { uv: .8 });
  box(M.wall, 0, 1.92, 0, 3.28, 2.78, 3.02, { uv: 1.0, res: .72 });
  box(M.cream, 0, 2.98, 0, 3.36, .10, 3.10);
  prism(M.roof, M.wall, 0, 3.02, 0, 3.58, 3.42, .93, { ridge: 'z', slab: .10, uv: 1.05, res: .62 });

  const front = face('+z', 1.52), back = face('-z', -1.52);
  const left = face('-x', -1.64), right = face('+x', 1.64);

  // Upper gable: three honeycomb-shaped windows keep the original silhouette.
  for (const x of [-.72, 0, .72]) {
    cylinder(M.teal, x, 3.48 + (x === 0 ? .08 : 0), 1.60, .22, .055, { axis: 'z', seg: 6, res: 8 });
    cylinder(M.glass, x, 3.48 + (x === 0 ? .08 : 0), 1.635, .16, .018, { axis: 'z', seg: 6, res: 8 });
  }
  // A broad, separate fascia plaque carries the Korean name at street scale.
  box(M.wood, 0, 2.77, 1.68, 2.96, .56, .14);
  box(M.teal, 0, 2.77, 1.762, 2.86, .48, .025);
  crop(M.art, 0, 2.77, 1.78, 2.81, .46, [0, 0, 512, 116]);

  // Shop windows: shelves and honey jars are visible through opaque glass.
  windowAt(front, -.98, 1.46, 1.18, 1.14, [0, 126, 256, 178], true);
  windowAt(front, 1.10, 1.48, .60, 1.08, [256, 126, 256, 178], true);

  // Front entrance is exactly at row.entrance (0, 2.4), with a projecting
  // shallow vestibule, glazed door, push bar, light, address plate, and steps.
  box(M.wood, 0, 1.18, 1.92, 1.10, 1.98, .80, { uv: .85 });
  box(M.cream, 0, 1.18, 2.34, 1.02, 1.90, .06);
  decal(M.glass, 0, 1.42, 2.375, .72, 1.30, '+z');
  box(M.teal, 0, .72, 2.385, .84, .06, .025);
  box(M.brass, .30, 1.18, 2.385, .035, .36, .025);
  box(M.brass, .30, 1.18, 2.385, .10, .06, .025);
  crop(M.art, 0, 1.91, 2.41, .44, .17, [256, 304, 128, 52]);
  crop(M.art, 0, 1.70, 2.412, .27, .12, [384, 304, 128, 52]);
  box(M.stone, 0, .245, 2.22, 1.34, .12, .28);
  box(M.cream, 0, .32, 2.22, 1.24, .025, .25);
  box(M.stone, 0, .37, 2.02, 1.25, .12, .27);
  box(M.cream, 0, .44, 2.02, 1.15, .025, .24);
  box(M.wood, 0, 2.38, 2.11, 1.30, .10, .48);
  for (let i = 0; i < 8; i++) {
    const stripe = box(i % 2 ? M.cream : M.teal, -.56 + i * .16, 2.34, 2.11, .16, .07, .46);
    transform(stripe, { rotX: 8, about: [-.56 + i * .16, 2.34, 2.11] });
  }
  box(M.dark, -.72, 2.02, 2.37, .10, .20, .06);
  box(M.butter, -.72, 2.02, 2.385, .065, .11, .02);
  box(M.teal, .74, 2.03, 2.37, .38, .17, .025);
  crop(M.art, .74, 2.03, 2.387, .32, .13, [384, 304, 128, 52]);

  // Framed side and rear glazing make the building read from either viewer angle.
  windowAt(left, -.46, 1.48, .82, .88, [0, 126, 256, 178], true);
  windowAt(left, .58, 3.00, .72, .58, [256, 126, 256, 178], true);
  windowAt(right, -.52, 1.48, .82, .88, null, true);
  windowAt(right, .62, 3.00, .72, .58, [256, 126, 256, 178], true);
  windowAt(back, -.74, 1.42, .82, .90, null, true);
  windowAt(back, .62, 1.42, .82, .90, [0, 126, 256, 178], true);
  windowAt(back, 0, 3.00, .82, .58, null, true);

  // A compact outdoor condenser and its cable are mounted to the right wall.
  for (const z of [-.82, -.30]) right.box(M.steel, z, .85, .16, .14, .07, .18);
  right.box(M.cream, -.56, 1.20, .23, .78, .48, .40);
  right.box(M.steel, -.56, 1.20, .45, .70, .38, .035);
  for (const y of [1.06, 1.16, 1.27, 1.38]) right.box(M.dark, -.56, y, .475, .58, .018, .018);
  cylinder(M.dark, 1.89, 1.20, -.56, .14, .035, { axis: 'x', seg: 10, res: 8 });
  cylinder(M.steel, 1.915, 1.20, -.56, .035, .04, { axis: 'x', seg: 8, res: 8 });

  // Gutters and two downpipes are clipped close to the walls.
  cylinder(M.steel, 0, 3.02, 1.72, .04, 3.48, { axis: 'x', seg: 8, res: 8 });
  cylinder(M.steel, 0, 3.02, -1.72, .04, 3.48, { axis: 'x', seg: 8, res: 8 });
  for (const [x, z] of [[-1.69, 1.63], [1.69, -1.63]]) {
    cylinder(M.teal, x, 1.62, z, .035, 3.05, { seg: 8, res: 8 });
    for (const y of [.55, 1.55, 2.55, 3.08]) box(M.steel, x, y, z, .08, .03, .08);
  }

  // Rooftop tank: the small plinth touches the back roof plane and the vent
  // stops at the catalog height, preserving the original tall roof feature.
  box(M.stone, .72, 3.72, -.34, .70, .14, .62);
  box(M.brass, .72, 3.82, -.34, .62, .04, .55);
  cylinder(M.honey, .72, 4.305, -.34, .28, 1.03, { seg: 12, bevel: .04, res: 8 });
  cylinder(M.cream, .72, 4.85, -.34, .30, .07, { seg: 12, res: 8 });
  cylinder(M.wood, .72, 4.895, -.34, .12, .06, { seg: 10, res: 8 });
  cylinder(M.brass, .72, 5.15, -.34, .055, .51, { seg: 8, res: 8 });
  cylinder(M.wood, .72, 5.42 - .025, -.34, .07, .05, { seg: 8, res: 8 });

  // Three small apiary boxes remain around the shop, now with painted lids,
  // entrance bars and tiny bee emblems instead of undifferentiated blocks.
  hive(-1.68, 1.62, .92);
  hive(1.43, 1.40, .86);
  hive(1.48, -1.54, .74);
  plant(-2.05, 1.96, .82, true);
  plant(2.04, 1.95, .73, false);

  // A low bench, recycling bin, honey crates, and a simple bicycle rack make
  // the apron feel occupied while leaving the central door clear.
  for (const x of [-1.20, -.38]) for (const z of [-2.12, -1.92]) box(M.teal, x, .39, z, .055, .38, .055);
  for (const z of [-2.12, -2.00, -1.88]) box(M.wood, -.79, .58, z, .88, .065, .09);
  for (const y of [.76, .91]) box(M.wood, -.79, y, -2.12, .88, .09, .045);
  roundedBox(M.teal, .60, .48, 2.00, .42, .52, .40, .035, { seg: 1, res: .22 });
  box(M.dark, .60, .76, 2.00, .45, .04, .43);
  crop(M.art, .60, .53, 2.212, .24, .14, [0, 304, 256, 104]);
  for (const x of [1.62, 1.88]) {
    box(M.steel, x, .32, 2.02, .04, .50, .04);
    const hoop = box(M.steel, x, .57, 2.16, .04, .04, .30);
    transform(hoop, { rotX: 90, about: [x, .57, 2.16] });
  }

  compactParts();
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Apiary exceeds the town budget: ${points} points`);
  return {
    materials: [
      { name: 'Warm plaster', texture: 0 }, { name: 'Clay gable roof', texture: 1 },
      { name: 'Paving and sills', texture: 2 }, { name: 'Opaque reflected glass', texture: 3 },
      { name: 'Honey shop sign and displays', texture: 4 }, { name: 'Soft brick base', texture: 5 },
      { name: 'Ivory paint', color: linear(P.ivory) }, { name: 'Teal trim', color: linear(P.teal) },
      { name: 'Honey gold', color: linear(C.honey) }, { name: 'Oak wood', color: linear(C.wood) },
      { name: 'Charcoal iron', color: linear(P.charcoal) }, { name: 'Brass fittings', color: linear(P.brass) },
      { name: 'Galvanized steel', color: linear(P.steel) }, { name: 'Plant leaves', color: linear(C.leaf) },
      { name: 'Potting soil', color: linear(WOODS.walnut.base, .68) }, { name: 'Warm light', color: linear(P.butter) },
      { name: 'Bee yellow', color: linear(P.butter, .96) }, { name: 'Flower red', color: linear(P.blush, .82) },
    ],
    textures: [
      await plasterTexture(C.wall, { size: 256, seed: 910241 }),
      await roofTexture([180, 101, 70], { rows: 9, size: 128, seed: 101241 }),
      await concreteTexture(mix(P.sand, P.ivory, .45), { joint: .55, size: 128, seed: 121241 }),
      await glassTexture({ tint: mix(P.sky, P.teal, .12), curtain: P.ivory, size: 128, seed: 111241 }),
      await atlas(),
      await brickTexture(mix(P.clay, P.cream, .18), { rows: 10, mortar: P.cream, size: 128, seed: 811241 }),
    ],
    bake: { rays: 48, far: 1.2, strength: .38 },
  };
}

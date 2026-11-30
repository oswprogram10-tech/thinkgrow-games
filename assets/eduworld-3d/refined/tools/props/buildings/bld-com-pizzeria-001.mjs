// Keep the original two-storey pizzeria, red hipped roof, rooftop tank, and
// right-hand wood-fired oven with its tall flue; dress it as a working academy.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, concreteTexture, roofTexture,
  glassTexture, brickTexture, drawing,
} from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, k) => a.map((v) => v * k);
const linear = (a) => [...a.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];

const M = {
  wall: 0, paving: 1, roof: 2, glass: 3, print: 4, brick: 5,
  ivory: 6, teal: 7, sage: 8, clay: 9, walnut: 10, dark: 11,
  brass: 12, steel: 13, leaf: 14, soil: 15, red: 16, ovenDark: 17,
  light: 18, upper: 19,
};
const C = {
  upper: mix(P.butter, P.cream, 0.36),
  teal: shade(mix(P.teal, P.navy, 0.24), 0.84),
  leaf: shade(mix(P.sage, P.teal, 0.24), 0.8),
  oven: mix(P.clay, [177, 91, 70], 0.28),
  soil: shade(WOODS.walnut.base, 0.58),
};

const CELL = {
  sign: [0, 0, 512, 116],
  display: [0, 122, 220, 180],
  counter: [224, 122, 220, 180],
  class: [0, 308, 220, 188],
  menu: [224, 308, 142, 188],
  open: [370, 308, 132, 54],
  number: [370, 368, 132, 54],
  recycle: [370, 428, 132, 68],
};

function rgb(a) { return `rgb(${a.map(Math.round).join(',')})`; }

function shopAtlas() {
  const ink = rgb(P.charcoal), cream = rgb(P.ivory), teal = rgb(C.teal);
  const gold = rgb(P.brass), wood = rgb(WOODS.oak.base), peach = rgb(P.peach);
  const sage = rgb(P.sage), clay = rgb(C.oven), sky = rgb(P.sky);
  const text = (x, y, size, str, color = ink, anchor = 'middle') =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${str}</text>`;
  const pizza = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#c37c43" stroke="#f0d39a" stroke-width="${r * 0.20}"/>
    <circle cx="${x}" cy="${y}" r="${r * 0.73}" fill="#e6ac5c"/>
    ${[[-.35, -.25], [.24, -.36], [.36, .18], [-.2, .35], [.02, .04]].map(([dx, dy]) =>
      `<circle cx="${x + dx * r}" cy="${y + dy * r}" r="${r * .10}" fill="#c85e49"/>`).join('')}`;
  const windowBase = (w, h) => `<rect width="${w}" height="${h}" fill="#b5d2dc"/><rect x="7" y="7" width="${w - 14}" height="${h - 14}" fill="#f6eddb"/>
    <path d="M8 8 L${w * .42} 8 L8 ${h * .5}Z" fill="#fff" opacity=".42"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" font-family="WenQuanYi Zen Hei" font-weight="bold">
    <rect width="512" height="512" fill="${cream}"/>
    <g><rect x="2" y="2" width="508" height="112" rx="12" fill="${teal}" stroke="${gold}" stroke-width="5"/>
      <path d="M20 16 H492 V100 H20Z" fill="none" stroke="${cream}" stroke-width="2"/>
      ${text(256, 54, 38, '요리 아카데미', cream)}${text(256, 91, 25, '화덕 피자집  ·  PIZZA CLASS', '#f2dea8')}</g>
    <g transform="translate(0 122)"><rect width="220" height="180" fill="${sky}"/>${windowBase(220, 180)}
      <path d="M12 58 H208 M12 105 H208" stroke="${wood}" stroke-width="8"/>
      <path d="M17 53 H204 V61 H17Z M17 100 H204 V108 H17Z" fill="${gold}"/>
      <path d="M25 25 H73 V49 H25Z M87 24 H137 V49 H87Z M151 25 H195 V49 H151Z" fill="${sage}" stroke="${wood}" stroke-width="3"/>
      <circle cx="49" cy="37" r="8" fill="#d9634e"/><circle cx="110" cy="37" r="8" fill="#d9634e"/><circle cx="172" cy="37" r="8" fill="#d9634e"/>
      ${pizza(53, 82, 25)}<rect x="92" y="70" width="48" height="26" rx="4" fill="${peach}"/><path d="M97 84 Q116 63 135 84" fill="none" stroke="#d59a61" stroke-width="5"/>
      <path d="M17 119 H203 V164 H17Z" fill="${wood}"/><path d="M17 119 H203 V127 H17Z" fill="${gold}"/>
      ${text(110, 145, 14, '반죽 · 치즈 · 제철 채소', cream)}<path d="M2 80 L95 4 H109 L2 96Z" fill="#fff" opacity=".20"/>
    </g>
    <g transform="translate(224 122)"><rect width="220" height="180" fill="${sky}"/>${windowBase(220, 180)}
      <path d="M15 111 H205 V162 H15Z" fill="${wood}"/><path d="M15 107 H205 V116 H15Z" fill="${gold}"/>
      <rect x="28" y="42" width="164" height="60" rx="6" fill="#f4e7cf" stroke="${teal}" stroke-width="5"/>
      <path d="M56 101 V63 H166 V101" fill="#b45841" stroke="${clay}" stroke-width="8"/>
      <path d="M74 97 V76 Q111 39 148 76 V97Z" fill="#342f2b"/><path d="M88 96 Q111 66 134 96Z" fill="#efb96c"/>
      ${pizza(111, 89, 17)}${text(111, 145, 14, '갓 구운 화덕 피자', cream)}
      <path d="M4 86 L89 6 H104 L4 103Z" fill="#fff" opacity=".18"/>
    </g>
    <g transform="translate(0 308)"><rect width="220" height="188" fill="#b5d2dc"/><rect x="8" y="8" width="204" height="172" fill="#f7eedb"/>
      <path d="M20 53 H200 M20 105 H200" stroke="${wood}" stroke-width="7"/>
      <path d="M31 24 H83 V49 H31Z M98 24 H181 V49 H98Z" fill="#d8c5a0" stroke="${gold}" stroke-width="3"/>
      ${text(57, 42, 13, '레시피', teal)}${text(139, 42, 13, '조리 실습', teal)}
      <path d="M36 84 Q44 57 60 76 L71 93 H31Z" fill="${cream}" stroke="${teal}" stroke-width="3"/><path d="M39 76 Q49 57 61 75" fill="none" stroke="${gold}" stroke-width="4"/>
      <path d="M112 64 H180 V98 H112Z" fill="${sage}"/><path d="M122 70 V91 M140 70 V91 M158 70 V91 M176 70 V91" stroke="${wood}" stroke-width="3"/>
      <path d="M17 119 H203 V164 H17Z" fill="${wood}"/><path d="M25 126 H195" stroke="${gold}" stroke-width="5"/>
      ${[40, 72, 106, 140, 174].map((x, i) => `<path d="M${x} 135 Q${x - 10} 148 ${x} 160 Q${x + 10} 148 ${x} 135Z" fill="${[peach, sage, sky, '#efd183', '#d5a383'][i]}"/>`).join('')}
      ${text(110, 176, 12, '오늘의 수업 · 함께 굽는 즐거움', teal)}
    </g>
    <g transform="translate(224 308)"><rect width="142" height="188" fill="#314d48" stroke="${gold}" stroke-width="5"/>
      ${text(71, 29, 18, '오늘의 메뉴', cream)}<path d="M13 39 H129" stroke="${gold}" stroke-width="2"/>
      ${text(14, 67, 13, '마르게리타', '#f3dfb4', 'start')}${text(128, 67, 13, '12,000', cream, 'end')}
      ${text(14, 92, 13, '고르곤졸라', '#f3dfb4', 'start')}${text(128, 92, 13, '14,000', cream, 'end')}
      ${text(14, 117, 13, '바질 토마토', '#f3dfb4', 'start')}${text(128, 117, 13, '13,000', cream, 'end')}
      ${pizza(71, 155, 25)}${text(71, 183, 11, '화덕에서 바로 구워요', cream)}
    </g>
    <g transform="translate(370 308)"><rect width="132" height="54" rx="8" fill="#eff4dc" stroke="${teal}" stroke-width="5"/>${text(66, 38, 27, '영업중', teal)}</g>
    <g transform="translate(370 368)"><rect width="132" height="54" rx="6" fill="${teal}" stroke="${gold}" stroke-width="4"/>${text(66, 37, 28, '12-3', cream)}</g>
    <g transform="translate(370 428)"><rect width="132" height="68" rx="5" fill="${sage}" stroke="${cream}" stroke-width="4"/>
      <path d="M27 24 L44 14 L43 22 L55 22 L49 31 L40 30 L33 39Z M70 18 L82 24 L75 28 L82 39 L70 39 L66 31 L57 31Z M52 49 L52 39 L61 43 L69 37 L73 48 L65 54 L66 62Z" fill="${cream}"/>
      ${text(99, 41, 14, '분리배출', teal)}
    </g>
  </svg>`;
  return drawing(svg, 512, 512);
}

function label(name, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, a, b] = CELL[name];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + n * b : u + n * a) / 512);
  return p;
}

function face(facing, plane) {
  const isX = facing.endsWith('x'), sign = facing.startsWith('-') ? -1 : 1;
  const at = (u, y, o = 0) => isX ? [plane + sign * o, y, -sign * u] : [sign * u, y, plane + sign * o];
  return {
    box(m, u, y, o, w, h, d) { return box(m, ...at(u, y, o), ...(isX ? [d, h, w] : [w, h, d])); },
    glass(u, y, o, w, h) { return decal(M.glass, ...at(u, y, o), w, h, facing); },
    label(name, u, y, o, w, h) { return label(name, ...at(u, y, o), w, h, facing); },
  };
}

function windowAt(f, u, y, w, h, scene = null, split = true) {
  f.box(M.walnut, u, y, 0.055, w + 0.10, h + 0.10, 0.10);
  f.box(M.ivory, u, y, 0.112, w, h, 0.035);
  if (scene) f.label(scene, u, y, 0.132, w - 0.025, h - 0.025);
  else f.glass(u, y, 0.132, w - 0.025, h - 0.025);
  if (split) {
    f.box(M.teal, u, y, 0.145, 0.035, h - 0.02, 0.025);
    f.box(M.teal, u, y, 0.145, w - 0.02, 0.035, 0.025);
  }
  f.box(M.paving, u, y - h / 2 - 0.065, 0.095, w + 0.16, 0.085, 0.22);
  f.box(M.ivory, u, y + h / 2 + 0.05, 0.075, w + 0.10, 0.055, 0.15);
}

function roofQuad(material, points) {
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  let p = points;
  let n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
  if (n[1] < 0) { p = [p[0], p[3], p[2], p[1]]; n = cross(sub(p[1], p[0]), sub(p[2], p[0])); }
  const len = Math.hypot(...n) || 1; n = n.map((v) => v / len);
  const part = {
    material,
    positions: p.flat(), normals: [...n, ...n, ...n, ...n],
    uvs: [0, 1, 1, 1, 1, 0, 0, 0], indices: [0, 1, 2, 0, 2, 3],
    box: { min: [0, 1, 2].map((k) => Math.min(...p.map((q) => q[k]))), max: [0, 1, 2].map((k) => Math.max(...p.map((q) => q[k]))) },
  };
  allParts().push(part);
}

function hipRoof(cx, cz, eave, w, d, rise) {
  const x = w / 2, z = d / 2, tx = w * 0.28, tz = d * 0.035;
  const b = (dx, dz) => [cx + dx, eave, cz + dz];
  const t = (dx, dz) => [cx + dx, eave + rise, cz + dz];
  roofQuad(M.roof, [b(-x, z), b(x, z), t(tx, tz), t(-tx, tz)]);
  roofQuad(M.roof, [b(x, -z), b(-x, -z), t(-tx, -tz), t(tx, -tz)]);
  roofQuad(M.roof, [b(-x, -z), b(-x, z), t(-tx, tz), t(-tx, -tz)]);
  roofQuad(M.roof, [b(x, z), b(x, -z), t(tx, -tz), t(tx, tz)]);
  // Broad, soft-edged eaves preserve the low, hipped silhouette of the original.
  box(M.clay, cx, eave - 0.015, cz + z, w, 0.11, 0.10);
  box(M.clay, cx, eave - 0.015, cz - z, w, 0.11, 0.10);
  box(M.clay, cx + x, eave - 0.015, cz, 0.10, 0.11, d);
  box(M.clay, cx - x, eave - 0.015, cz, 0.10, 0.11, d);
  box(M.clay, cx, eave + rise - 0.015, cz, w * 0.57, 0.07, 0.13);
}

function plant(x, z, h = 0.72, flower = false) {
  const potTop = 0.43;
  cylinder(M.clay, x, 0.30, z, 0.17, 0.25, { seg: 8, res: 10 });
  cylinder(M.ivory, x, potTop, z, 0.18, 0.045, { seg: 8, res: 10 });
  cylinder(M.soil, x, potTop + 0.026, z, 0.14, 0.012, { seg: 8, res: 10 });
  box(M.walnut, x, 0.19, z, 0.39, 0.06, 0.39);
  for (const [dx, dz, dy, s] of [[-0.08, 0, 0.04, 0.22], [0.07, 0.015, 0.12, 0.23], [0, -0.06, 0.09, 0.24]]) {
    roundedBox(M.leaf, x + dx, h - dy, z + dz, s, 0.20, s, 0.065, { seg: 1, res: 0.09 });
  }
  if (flower) for (const dx of [-0.08, 0.07]) {
    cylinder(M.red, x + dx, h + 0.08, z + 0.02, 0.055, 0.03, { seg: 6, res: 10 });
    cylinder(M.brass, x + dx, h + 0.10, z + 0.02, 0.018, 0.012, { seg: 6, res: 10 });
  }
}

function compactParts() {
  for (const part of allParts()) {
    const unique = new Map(), remap = [], positions = [], normals = [], uvs = [];
    for (let i = 0; i < part.positions.length / 3; i++) {
      const p = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3), uv = part.uvs.slice(i * 2, i * 2 + 2);
      const key = [...p, ...n, ...uv].map((v) => Math.round(v * 1e6)).join(',');
      if (!unique.has(key)) {
        unique.set(key, positions.length / 3);
        positions.push(...p); normals.push(...n); uvs.push(...uv);
      }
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

export default async function make(row) {
  const cx = -0.50, cz = -0.15;
  // Full footprint plinth is the catalog datum: centred and standing on y=0.
  box(M.paving, 0, 0.085, 0, row.w, 0.17, row.d, { uv: 1.1, res: 0.65 });
  box(M.brick, cx, 0.36, cz, 3.86, 0.36, 3.48, { uv: 0.8 });
  box(M.ivory, cx, 0.555, cz, 3.91, 0.075, 3.52);
  box(M.wall, cx, 1.40, cz, 3.80, 1.66, 3.34, { uv: 1.25, res: 0.72 });
  box(M.teal, cx, 2.255, cz, 3.87, 0.10, 3.42);
  box(M.upper, cx, 3.34, cz, 3.80, 2.08, 3.34, { uv: 1.1, res: 0.85 });
  box(M.ivory, cx, 4.34, cz, 3.91, 0.08, 3.46);
  hipRoof(cx, cz, 4.36, 4.06, 3.66, 0.49);

  const front = face('+z', cz + 3.34 / 2), back = face('-z', cz - 3.34 / 2);
  const left = face('-x', cx - 3.80 / 2), right = face('+x', cx + 3.80 / 2);

  // Upper-floor windows: framed lesson rooms, soft ceramic sills and visible class activity.
  for (const x of [-1.47, 0.44]) {
    windowAt(front, x, 3.56, 0.76, 0.70, 'class', true);
    box(M.walnut, x, 4.00, 1.77, 0.86, 0.055, 0.12);
  }
  // Large shop sign sits on the upper façade, above the original striped shop canopy.
  roundedBox(M.walnut, cx, 2.76, 1.59, 3.40, 0.53, 0.13, 0.035, { seg: 1, res: 0.10 });
  roundedBox(M.teal, cx, 2.76, 1.665, 3.31, 0.45, 0.025, 0.025, { seg: 1, res: 0.10 });
  label('sign', cx, 2.76, 1.682, 3.27, 0.42);
  for (const x of [cx - 1.56, cx + 1.56]) box(M.brass, x, 2.76, 1.69, 0.035, 0.36, 0.015);

  // Ground-floor shop glazing: window art shows the dough, ingredients and the serving counter.
  windowAt(front, -1.43, 1.34, 1.14, 1.15, 'display', true);
  windowAt(front, 0.94, 1.34, 0.70, 1.15, 'counter', false);

  // The entrance vestibule reaches the catalog entrance at +z; its glazed door faces the street.
  for (const s of [-1, 1]) {
    box(M.ivory, s * 0.59, 1.34, 1.92, 0.12, 1.95, 0.82);
    box(M.teal, s * 0.59, 1.34, 1.92, 0.035, 1.82, 0.69);
    const sideGlass = decal(M.glass, s * 0.615, 1.45, 1.94, 0.60, 1.40, s > 0 ? '+x' : '-x');
    sideGlass.uvs = sideGlass.uvs.map((n, i) => i % 2 ? n : n);
  }
  box(M.paving, 0, 0.225, 2.12, 1.36, 0.09, 0.54);
  // Two broad, shallow tiled steps lead up to the door threshold.
  box(M.paving, 0, 0.29, 2.27, 1.30, 0.22, 0.25);
  box(M.ivory, 0, 0.405, 2.27, 1.31, 0.035, 0.26);
  box(M.paving, 0, 0.225, 2.02, 1.42, 0.09, 0.24);
  box(M.ivory, 0, 0.274, 2.02, 1.43, 0.025, 0.25);
  const door = face('+z', 2.22);
  door.box(M.walnut, 0, 1.385, 0, 1.12, 2.03, 0.09);
  door.box(M.ivory, 0, 1.385, 0.052, 1.03, 1.95, 0.035);
  door.box(M.teal, 0, 1.37, 0.078, 0.93, 1.88, 0.035);
  door.glass(0, 1.60, 0.099, 0.69, 1.24);
  door.box(M.teal, 0, 0.705, 0.105, 0.88, 0.065, 0.025);
  door.box(M.brass, 0.34, 1.30, 0.116, 0.035, 0.38, 0.03);
  door.box(M.brass, 0.34, 1.30, 0.14, 0.10, 0.075, 0.055);
  door.label('open', 0, 1.98, 0.103, 0.45, 0.18);
  door.label('number', 0, 1.77, 0.103, 0.31, 0.13);
  // A small over-door canopy and seven alternating canvas stripes continue the original awning.
  roundedBox(M.walnut, 0, 2.43, 2.07, 1.42, 0.10, 0.58, 0.025, { seg: 1, res: 0.10 });
  for (let i = 0; i < 18; i++) {
    const x = -2.18 + i * 0.19, mat = i % 2 ? M.ivory : M.teal;
    const p = box(mat, x, 2.39, 1.82, 0.19, 0.035, 0.61);
    transform(p, { rotX: 8, about: [x, 2.39, 1.82] });
    box(mat, x, 2.32, 2.12, 0.19, 0.095, 0.035);
  }
  for (const x of [-2.10, 1.10]) box(M.brass, x, 2.27, 1.72, 0.045, 0.16, 0.055);

  // Warm wall lamp and separate address plaque flank the door without obscuring it.
  box(M.walnut, -0.76, 2.00, 2.345, 0.17, 0.23, 0.07);
  box(M.brass, -0.76, 1.99, 2.37, 0.12, 0.13, 0.025);
  box(M.light, -0.76, 1.99, 2.39, 0.075, 0.09, 0.012);
  label('number', 0.77, 2.06, 2.373, 0.36, 0.15);

  // Wall-side views stay simple but get framed windows, stone sills and a service condenser.
  windowAt(left, -0.42, 1.36, 0.84, 0.92, null, true);
  windowAt(left, 0.68, 3.48, 0.74, 0.72, 'class', true);
  windowAt(right, 0.80, 3.48, 0.78, 0.72, 'class', true);
  windowAt(right, -0.10, 1.34, 0.78, 0.90, null, true);
  windowAt(back, -1.25, 3.48, 0.76, 0.70, 'class', true);
  windowAt(back, 0.22, 3.48, 0.76, 0.70, null, true);
  windowAt(back, -1.25, 1.35, 0.84, 0.95, null, true);
  windowAt(back, 0.24, 1.35, 0.84, 0.95, 'display', true);

  // Compact outdoor AC: brackets, protective grille and cable conduit, mounted on the right wall.
  const rx = right;
  for (const z of [-1.17, -0.51]) rx.box(M.steel, -z, 0.91, 0.16, 0.12, 0.055, 0.16);
  rx.box(M.ivory, 0.82, 1.27, 0.24, 0.80, 0.50, 0.45);
  rx.box(M.steel, 0.82, 1.27, 0.48, 0.75, 0.43, 0.035);
  cylinder(M.dark, 1.89, 1.27, -0.82, 0.16, 0.035, { axis: 'x', seg: 10, res: 10 });
  cylinder(M.steel, 1.914, 1.27, -0.82, 0.035, 0.04, { axis: 'x', seg: 8, res: 10 });
  for (const y of [1.12, 1.19, 1.35, 1.42]) rx.box(M.dark, 0.82, y, 0.50, 0.62, 0.018, 0.018);
  box(M.ivory, 1.47, 0.99, -0.32, 0.045, 0.48, 0.045);

  // Gutters and two clipped downpipes connect the roof edge to the paved plinth.
  cylinder(M.steel, cx, 4.32, 1.70, 0.043, 4.02, { axis: 'x', seg: 8, res: 10 });
  cylinder(M.steel, cx, 4.32, -2.00, 0.043, 4.02, { axis: 'x', seg: 8, res: 10 });
  for (const [x, z] of [[-2.39, 1.57], [1.39, -1.72]]) {
    cylinder(M.teal, x, 2.30, z, 0.035, 4.04, { seg: 8, res: 10 });
    for (const y of [0.52, 1.58, 2.78, 4.08]) box(M.steel, x, y, z, 0.09, 0.035, 0.08);
  }

  // Distinctive rooftop tank stays low on the roof; its small plinth touches the roof plane.
  box(M.paving, -0.83, 4.77, -0.48, 0.68, 0.18, 0.62);
  box(M.brass, -0.83, 4.875, -0.48, 0.61, 0.035, 0.56);
  cylinder(M.ivory, -0.83, 5.105, -0.48, 0.27, 0.43, { seg: 12, bevel: 0.045, res: 10 });
  cylinder(M.ivory, -0.83, 5.337, -0.48, 0.29, 0.065, { seg: 12, bevel: 0.018, res: 10 });
  cylinder(M.teal, -0.83, 4.91, -0.48, 0.285, 0.04, { seg: 12, res: 10 });
  box(M.teal, -0.83, 5.08, -0.197, 0.12, 0.16, 0.035);

  // The right-hand domed oven, firebox and tall flue preserve the original side feature.
  box(M.brick, 1.78, 0.56, 0.56, 1.13, 0.68, 1.22, { uv: 0.72 });
  box(M.ivory, 1.78, 0.925, 0.56, 1.19, 0.09, 1.27);
  roundedBox(M.clay, 1.78, 1.33, 0.58, 0.98, 0.73, 0.98, 0.30, { seg: 2, res: 0.08 });
  box(M.ovenDark, 1.78, 1.22, 1.083, 0.47, 0.43, 0.055);
  roundedBox(M.walnut, 1.78, 1.22, 1.115, 0.50, 0.46, 0.035, 0.12, { seg: 1, res: 0.06 });
  box(M.ovenDark, 1.78, 1.22, 1.137, 0.39, 0.34, 0.02);
  cylinder(M.brass, 1.78, 1.12, 1.15, 0.13, 0.025, { axis: 'z', seg: 10, res: 10 });
  cylinder(M.red, 1.78, 1.12, 1.17, 0.095, 0.018, { axis: 'z', seg: 10, res: 10 });
  cylinder(M.clay, 1.82, 3.37, 0.59, 0.145, 3.92, { seg: 10, res: 10 });
  for (const y of [1.72, 3.20, 4.72]) cylinder(M.brass, 1.82, y, 0.59, 0.17, 0.055, { seg: 10, res: 10 });
  cylinder(M.clay, 1.82, 5.325, 0.59, 0.205, 0.13, { seg: 10, bevel: 0.012, res: 10 });
  cylinder(M.ovenDark, 1.82, 5.41, 0.59, 0.15, 0.02, { seg: 10, res: 10 });

  // A-frame specials board, seated at the left of the steps, with two planted feet.
  roundedBox(M.walnut, -1.42, 0.83, 2.055, 0.56, 0.76, 0.08, 0.035, { seg: 1, res: 0.08 });
  roundedBox(M.dark, -1.42, 0.83, 2.103, 0.48, 0.67, 0.025, 0.025, { seg: 1, res: 0.08 });
  label('menu', -1.42, 0.83, 2.119, 0.44, 0.63);
  for (const x of [-1.63, -1.21]) {
    for (const [z, a] of [[1.94, -8], [2.17, 8]]) {
      const leg = box(M.walnut, x, 0.47, z, 0.045, 0.60, 0.045);
      transform(leg, { rotX: a, about: [x, 0.47, z] });
    }
  }
  box(M.brass, -1.42, 1.235, 2.04, 0.58, 0.035, 0.09);

  // Basil and flowers in ceramic pots, a recycling bin, flour crates, and a rear waiting bench.
  plant(-2.12, 1.98, 0.88, true);
  plant(2.18, 1.91, 0.77, false);
  box(M.sage, 1.32, 0.47, 2.02, 0.39, 0.54, 0.36);
  box(M.teal, 1.32, 0.755, 2.02, 0.42, 0.065, 0.39);
  box(M.ivory, 1.32, 0.49, 2.209, 0.29, 0.27, 0.018);
  label('recycle', 1.32, 0.49, 2.22, 0.27, 0.14);
  for (const x of [1.55, 1.97]) {
    box(M.walnut, x, 0.29, 1.43, 0.30, 0.24, 0.29);
    box(M.brass, x, 0.42, 1.43, 0.30, 0.025, 0.29);
  }
  // Back-edge bench sits on the paving clear of the rear wall.
  for (const x of [-0.95, 0.08]) for (const z of [-2.25, -2.00]) box(M.teal, x, 0.37, z, 0.055, 0.38, 0.055);
  for (const z of [-2.25, -2.13, -2.01]) box(M.walnut, -0.435, 0.59, z, 1.12, 0.065, 0.09);
  for (const y of [0.77, 0.93]) box(M.walnut, -0.435, y, -2.25, 1.12, 0.11, 0.055);

  compactParts();
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Pizzeria exceeds the town budget: ${points} points`);
  return {
    materials: [
      { name: 'Warm plaster', texture: 0 }, { name: 'Paving, sills and step stone', texture: 1 },
      { name: 'Terracotta hipped roof', texture: 2 }, { name: 'Opaque sky-reflecting glass', texture: 3 },
      { name: 'Korean sign, shop windows and menu', texture: 4 }, { name: 'Oven brickwork', texture: 5 },
      { name: 'Ivory ceramic', color: linear(P.ivory) }, { name: 'Deep teal paint and awning', color: linear(C.teal) },
      { name: 'Sage green', color: linear(P.sage) }, { name: 'Wood-fired oven clay', color: linear(C.oven) },
      { name: 'Warm walnut', color: linear(WOODS.walnut.base) }, { name: 'Charcoal iron', color: linear(P.charcoal) },
      { name: 'Brass fittings', color: linear(P.brass) }, { name: 'Matte galvanized steel', color: linear(P.steel) },
      { name: 'Herb leaves', color: linear(C.leaf) }, { name: 'Potting soil', color: linear(C.soil) },
      { name: 'Oven fire glow', color: linear(P.red) }, { name: 'Oven mouth shadow', color: linear([66, 53, 47]) },
      { name: 'Warm door light', color: linear(P.butter) }, { name: 'Soft buttercream upper story', color: linear(C.upper) },
    ],
    textures: [
      await plasterTexture(P.cream, { size: 256, seed: 910181 }),
      await concreteTexture(mix(P.sand, P.ivory, 0.45), { joint: 0.55, size: 128, seed: 121181 }),
      await roofTexture([174, 91, 70], { rows: 9, size: 128, seed: 101181 }),
      await glassTexture({ tint: mix(P.sky, P.teal, 0.12), curtain: P.ivory, size: 128, seed: 111181 }),
      await shopAtlas(),
      await brickTexture(mix(P.clay, P.cream, 0.20), { rows: 9, mortar: P.cream, size: 128, seed: 81181 }),
    ],
    bake: { rays: 48, far: 1.2, strength: 0.36 },
  };
}

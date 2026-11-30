// 만화 & 애니메이션 뮤지엄. Preserve the original two-storey block, lower yellow-roofed
// wing, rooftop pencil and comic page, and the round pavement sign. Front is +z.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, brickTexture, concreteTexture,
  glassTexture, woodTexture, drawing,
} from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const ink = c => `rgb(${c.join(',')})`;
const C = Object.fromEntries(Object.entries(P).map(([k, c]) => [k, ink(c)]));
const soft = { seg: 1, res: 20 };
const turn = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 };
const normal = { '+z': [0, 0, 1], '-z': [0, 0, -1], '+x': [1, 0, 0], '-x': [-1, 0, 0] };

function moved(x, y, z, f, d) {
  const n = normal[f];
  return [x + n[0] * d, y, z + n[2] * d];
}
function faceBox(m, x, y, z, w, h, d, f = '+z') {
  return transform(box(m, 0, 0, 0, w, h, d), { rotY: turn[f], move: [x, y, z] });
}
function atlas(m, rect, x, y, z, w, h, f = '+z') {
  const p = decal(m, x, y, z, w, h, f);
  const [u, v, sw, sh] = rect.map(v => v / 512);
  p.uvs = [u, v + sh, u + sw, v + sh, u + sw, v, u, v];
  return p;
}
// A tapered kit cylinder, with its normals corrected to the sloping pencil tip.
function cone(m, x, bottom, z, r0, r1, h, seg = 8) {
  const p = cylinder(m, x, bottom + h / 2, z, r0, h, { seg, res: 20 });
  const slope = (r0 - r1) / h, norm = Math.hypot(1, slope);
  for (let i = 0; i < p.positions.length; i += 3) {
    const t = (p.positions[i + 1] - bottom) / h;
    const s = (r0 + (r1 - r0) * t) / r0;
    p.positions[i] = x + (p.positions[i] - x) * s;
    p.positions[i + 2] = z + (p.positions[i + 2] - z) * s;
    if (Math.abs(p.normals[i + 1]) < 0.5) {
      p.normals[i] /= norm;
      p.normals[i + 1] = slope / norm;
      p.normals[i + 2] /= norm;
    }
  }
  p.box = { min: [x - r0, bottom, z - r0], max: [x + r0, bottom + h, z + r0] };
  return p;
}

// The only 512 px texture is the museum's large signboard drawing. Smaller signs,
// comic art and a reflected exhibit interior share its unused space.
async function signDrawing() {
  const text = (x, y, s, t, fill = C.navy, extra = '') =>
    `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${s}" fill="${fill}" ${extra}>${t}</text>`;
  const comic = `<g transform="translate(0 96)">
    <rect width="192" height="240" rx="4" fill="${C.ivory}"/>
    <rect x="10" y="10" width="79" height="91" rx="3" fill="${C.sky}" stroke="${C.navy}" stroke-width="4"/>
    <rect x="99" y="10" width="83" height="91" rx="3" fill="${C.blush}" stroke="${C.navy}" stroke-width="4"/>
    <rect x="10" y="111" width="172" height="65" rx="3" fill="${C.butter}" stroke="${C.navy}" stroke-width="4"/>
    <rect x="10" y="186" width="172" height="44" rx="3" fill="${C.peach}" stroke="${C.navy}" stroke-width="4"/>
    <circle cx="49" cy="61" r="24" fill="${C.ivory}"/>
    <path d="M30 45 L34 22 L47 40 M52 39 L67 22 L69 47" fill="${C.ivory}"/>
    <circle cx="40" cy="59" r="3" fill="${C.navy}"/><circle cx="57" cy="59" r="3" fill="${C.navy}"/>
    <path d="M43 71 Q49 76 55 70" stroke="${C.navy}" stroke-width="3" fill="none"/>
    <path d="M119 38 H166 V65 H148 L137 79 V65 H119 Z" fill="${C.ivory}"/>
    ${text(143, 59, 24, '!', C.navy, 'text-anchor="middle" font-weight="bold"')}
    <path d="M30 155 L52 127 L72 155 L94 125 L118 155 L143 130 L166 155" fill="none" stroke="${C.navy}" stroke-width="5"/>
    ${text(96, 216, 23, '상상이 자라요', C.navy, 'text-anchor="middle"')}
  </g>`;
  const banner = `<g transform="translate(200 96)">
    <rect width="136" height="240" fill="${C.mint}"/>
    ${text(68, 34, 18, '기획 전시', C.navy, 'text-anchor="middle"')}
    <path d="M25 54 H111 V117 H72 L53 138 V117 H25 Z" fill="${C.ivory}"/>
    ${text(68, 99, 34, '상상', C.navy, 'text-anchor="middle"')}
    ${text(68, 171, 27, '놀이터', C.navy, 'text-anchor="middle"')}
    ${text(68, 211, 14, '그리고 · 움직여요', C.navy, 'text-anchor="middle"')}
    <path d="M20 225 H116" stroke="${C.teal}" stroke-width="4"/>
  </g>`;
  const bang = `<g transform="translate(344 96)">
    <rect width="160" height="144" fill="${C.butter}"/>
    <g transform="scale(1 .82)">
    <path d="M80 8 L92 43 L125 20 L119 58 L153 61 L126 87 L154 114 L117 117 L127 157 L92 136 L80 168 L66 136 L32 155 L38 117 L7 112 L32 86 L7 60 L43 55 L34 19 L67 43 Z" fill="${C.ivory}"/>
    ${text(80, 127, 112, '!', C.navy, 'text-anchor="middle" font-weight="bold"')}
    </g>
  </g>`;
  const medallion = `<g transform="translate(352 248)">
    <rect width="152" height="88" fill="${C.butter}"/>
    ${text(76, 66, 64, '톡!', C.navy, 'text-anchor="middle" font-weight="bold"')}
  </g>`;
  const room = `<g transform="translate(0 344)">
    <rect width="256" height="160" fill="${C.sky}"/>
    <rect y="111" width="256" height="49" fill="${C.sand}"/>
    <rect x="12" y="17" width="92" height="104" fill="${C.cream}" stroke="${C.navy}" stroke-width="4"/>
    <rect x="20" y="25" width="76" height="70" fill="${C.blush}"/>
    <circle cx="58" cy="57" r="22" fill="${C.ivory}"/>
    <path d="M40 43 L43 25 L54 39 M61 38 L74 24 L77 45" fill="${C.ivory}"/>
    <circle cx="50" cy="55" r="2.5" fill="${C.navy}"/><circle cx="65" cy="55" r="2.5" fill="${C.navy}"/>
    <path d="M52 67 Q58 72 64 67" fill="none" stroke="${C.navy}" stroke-width="2"/>
    ${text(58, 113, 12, '첫 번째 이야기', C.navy, 'text-anchor="middle"')}
    <rect x="118" y="22" width="124" height="100" fill="${ink(WOODS.oak.base)}"/>
    <rect x="123" y="28" width="114" height="38" fill="${C.cream}"/>
    <rect x="123" y="73" width="114" height="40" fill="${C.cream}"/>
    ${[0, 1].map(row => Array.from({ length: 8 }, (_, i) => {
      const colors = [C.teal, C.peach, C.butter, C.lilac, C.blush];
      const x = 128 + i * 13, y = 32 + row * 46;
      return `<rect x="${x}" y="${y + i % 3 * 3}" width="10" height="${31 - i % 3 * 3}" fill="${colors[(i + row) % colors.length]}"/><path d="M${x + 2} ${y + 8} H${x + 8}" stroke="${C.ivory}" stroke-width="2"/>`;
    }).join('')).join('')}
    <path d="M20 0 H43 L4 143 H0 V96 Z M213 0 H228 L180 160 H165 Z" fill="${C.ivory}" opacity=".22"/>
  </g>`;
  const plaques = `<g transform="translate(264 344)">
    <rect width="120" height="56" rx="5" fill="${C.navy}"/>
    ${text(60, 39, 35, '12-3', C.ivory, 'text-anchor="middle"')}
    <rect y="64" width="120" height="48" rx="5" fill="${C.cream}"/>
    ${text(60, 96, 23, '분리수거', C.navy, 'text-anchor="middle"')}
    <rect y="120" width="120" height="40" rx="5" fill="${C.mint}"/>
    ${text(60, 149, 25, '열려 있어요', C.navy, 'text-anchor="middle"')}
  </g>`;
  const hours = `<g transform="translate(392 344)">
    <rect width="112" height="160" rx="5" fill="${C.navy}"/>
    ${text(56, 27, 18, '오늘의 전시', C.ivory, 'text-anchor="middle"')}
    <path d="M17 39 H95 V86 H64 L48 101 V86 H17 Z" fill="${C.butter}"/>
    ${text(56, 72, 26, '만화!', C.navy, 'text-anchor="middle"')}
    ${text(56, 123, 16, '10:00–18:00', C.ivory, 'text-anchor="middle"')}
    ${text(56, 147, 14, '어서 오세요', C.mint, 'text-anchor="middle"')}
  </g>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${C.ivory}"/>
    <rect width="512" height="88" rx="8" fill="${C.ivory}"/>
    <path d="M15 80 H497" stroke="${C.teal}" stroke-width="5"/>
    ${text(256, 38, 38, '만화 &amp; 애니메이션', C.navy, 'text-anchor="middle"')}
    ${text(256, 72, 32, '뮤지엄', C.navy, 'text-anchor="middle"')}
    ${comic}${banner}${bang}${medallion}${room}${plaques}${hours}
  </svg>`, 512, 512);
}

export default async function make(row) {
  const materials = [], textures = [], M = {};
  const color = (name, c, k = 1) => M[name] = materials.push({ name, color: rgb(c, k) }) - 1;
  const tex = async (name, promise) => {
    const index = textures.push(await promise) - 1;
    M[name] = materials.push({ name, texture: index }) - 1;
  };
  await tex('cream render', plasterTexture(P.cream, { size: 128 }));
  await tex('warm brick', brickTexture(P.sand, { rows: 8, mortar: P.cream, size: 128 }));
  await tex('pavement stone', concreteTexture(P.steel, { size: 128, joint: 0.5 }));
  await tex('opaque reflected glass', glassTexture({ tint: P.sky, size: 128 }));
  await tex('oak', woodTexture('oak', { size: 128 }));
  await tex('museum sign drawing', signDrawing());
  for (const name of ['ivory', 'navy', 'charcoal', 'mint', 'teal', 'butter', 'blush', 'peach', 'sage', 'clay', 'steel', 'brass']) {
    color(name, P[name], name === 'navy' ? 0.63 : name === 'teal' ? 0.85 : 1);
  }
  color('pencil walnut', WOODS.walnut.base);
  color('soil', WOODS.walnut.base, 0.68);
  const plaster = M['cream render'], brick = M['warm brick'], stone = M['pavement stone'];
  const glass = M['opaque reflected glass'], art = M['museum sign drawing'];
  const smallCylinder = { seg: 8, res: 20 };

  // Original footprint and silhouette; generous pavement stays inside the plot.
  box(stone, 0, 0.06, 0, row.w, 0.12, row.d, { uv: 1, res: 1 });
  box(M.ivory, 0, 0.145, 0, 5.00, 0.05, 4.60);
  roundedBox(plaster, -0.72, 2.005, -0.15, 3.20, 3.67, 3.42, 0.045, { seg: 1, res: 0.85, uv: 1.8 });
  box(brick, -0.72, 0.365, -0.15, 3.23, 0.39, 3.45, { uv: 1.6 });
  box(M.navy, -0.72, 2.075, -0.15, 3.28, 0.12, 3.50);
  box(M.ivory, -0.72, 2.16, -0.15, 3.30, 0.05, 3.52);
  box(M.navy, -0.72, 3.84, -0.15, 3.40, 0.14, 3.62);
  roundedBox(stone, -0.72, 3.955, -0.15, 3.46, 0.11, 3.68, 0.035, { ...soft, uv: 1.5 });
  box(M.ivory, -0.72, 4.018, -0.15, 3.23, 0.016, 3.45);
  roundedBox(plaster, 1.53, 1.65, -0.40, 1.46, 2.96, 2.72, 0.035, { seg: 1, res: 1, uv: 1.8 });
  box(brick, 1.53, 0.365, -0.4, 1.49, 0.39, 2.75, { uv: 1.6 });
  box(M.brass, 1.53, 3.125, -0.40, 1.58, 0.10, 2.86);
  roundedBox(M.butter, 1.53, 3.205, -0.40, 1.64, 0.09, 2.92, 0.027, soft);

  function window(x, y, z, w, h, f = '+z', fill = M.ivory, mullion = true) {
    faceBox(M.navy, ...moved(x, y, z, f, 0.025), w + 0.13, h + 0.12, 0.10, f);
    decal(glass, ...moved(x, y, z, f, 0.081), w, h, f);
    for (const s of [-1, 1]) {
      const local = s * (w / 2 + 0.018);
      const dx = Math.cos(turn[f] * Math.PI / 180) * local;
      const dz = -Math.sin(turn[f] * Math.PI / 180) * local;
      faceBox(fill, ...moved(x + dx, y, z + dz, f, 0.106), 0.055, h + 0.03, 0.05, f);
      faceBox(fill, ...moved(x, y + s * (h / 2 - 0.017), z, f, 0.106), w, 0.055, 0.05, f);
    }
    if (mullion) faceBox(fill, ...moved(x, y, z, f, 0.108), 0.04, h, 0.05, f);
    faceBox(stone, ...moved(x, y - h / 2 - 0.072, z, f, 0.065), w + 0.23, 0.085, 0.25, f);
  }

  // Three colourful upper bays echo the original comic-like elevation.
  window(-1.79, 2.92, 1.56, 0.72, 0.84, '+z', M.mint);
  window(0.35, 2.92, 1.56, 0.72, 0.84, '+z', M.blush);
  faceBox(M.navy, -0.72, 2.92, 1.615, 0.87, 0.98, 0.10);
  atlas(art, [344, 96, 160, 144], -0.72, 2.92, 1.671, 0.75, 0.86);
  box(stone, -0.72, 2.39, 1.62, 0.99, 0.085, 0.25);
  roundedBox(M.teal, -0.72, 3.615, 1.645, 3.17, 0.55, 0.14, 0.035, soft);
  atlas(art, [0, 0, 512, 88], -0.72, 3.615, 1.722, 3.04, 0.49);
  for (const x of [-1.76, 0.30]) {
    box(M.brass, x, 3.90, 1.74, 0.035, 0.045, 0.20);
    box(M.navy, x, 3.88, 1.82, 0.15, 0.05, 0.12);
    box(M.butter, x, 3.847, 1.82, 0.11, 0.016, 0.085);
  }
  // A sill-mounted flower box breaks up the straight museum facade. Its base
  // rests on the stone sill and the two brackets enter the wall behind it.
  box(M.mint, -1.79, 2.53, 1.70, 0.73, 0.15, 0.19);
  box(M.soil, -1.79, 2.607, 1.70, 0.66, 0.012, 0.14);
  for (const x of [-2.04, -1.54]) box(M.brass, x, 2.44, 1.64, 0.035, 0.14, 0.24);
  for (let i = 0; i < 3; i++) {
    const x = -2.02 + i * 0.23, h = i === 1 ? 0.24 : 0.18;
    box(M.teal, x, 2.61 + h / 2, 1.70, 0.014, h, 0.014);
    transform(box(M.sage, x + 0.025, 2.69, 1.70, 0.12, 0.035, 0.035), {
      rotZ: i % 2 ? -28 : 28, about: [x, 2.69, 1.70],
    });
    cylinder(i === 1 ? M.peach : M.blush, x, 2.61 + h, 1.72, 0.055, 0.025, { seg: 6, res: 20, axis: 'z' });
    cylinder(M.butter, x, 2.61 + h, 1.738, 0.022, 0.015, { seg: 6, res: 20, axis: 'z' });
  }

  window(-1.48, 1.25, 1.56, 1.40, 1.05, '+z', M.ivory, false);
  atlas(art, [0, 344, 256, 160], -1.48, 1.25, 1.647, 1.29, 0.91);
  box(M.ivory, -1.48, 1.25, 1.691, 0.045, 1.04, 0.035);
  // Framed side and rear windows are visible when walking around the museum.
  for (const z of [-1.03, 0.65]) {
    window(-2.32, 2.93, z, 0.80, 0.79, '-x', M.mint);
    window(-2.32, 1.24, z, 0.80, 0.96, '-x');
  }
  for (const x of [-1.63, 0.13]) {
    window(x, 2.93, -1.86, 0.80, 0.79, '-z', M.mint);
    window(x, 1.25, -1.86, 0.80, 0.97, '-z');
  }
  window(2.26, 1.24, -0.89, 0.88, 1.0, '+x', M.butter);
  window(1.55, 1.28, -1.76, 0.74, 1.02, '-z', M.butter);
  // Exhibition banners, held by a top and bottom rod rather than floating quads.
  for (const [x, z, f] of [[1.53, 0.96, '+z'], [2.26, 0.50, '+x']]) {
    faceBox(M.teal, ...moved(x, 2.02, z, f, 0.06), 0.76, 1.67, 0.06, f);
    atlas(art, [200, 96, 136, 240], ...moved(x, 2.02, z, f, 0.095), 0.69, 1.56, f);
    for (const y of [1.17, 2.87]) faceBox(M.brass, ...moved(x, y, z, f, 0.09), 0.85, 0.045, 0.07, f);
  }

  // A small glazed entrance bay brings the original recessed facade out to the
  // specified street entrance (0, +2.4). Handle and awning stay inside the plot.
  const ex = row.entrance.x, front = row.entrance.z;
  box(stone, ex, 0.205, 2.03, 1.23, 0.07, 0.74);
  box(M.ivory, ex, 0.265, 2.18, 1.12, 0.05, 0.44);
  for (const s of [-1, 1]) {
    box(M.teal, ex + s * 0.53, 1.255, 1.98, 0.085, 2.03, 0.78);
    decal(glass, ex + s * 0.577, 1.27, 1.99, 0.63, 1.71, s > 0 ? '+x' : '-x');
    box(M.ivory, ex + s * 0.53, 1.27, 2.363, 0.075, 2.02, 0.074);
  }
  box(M.navy, ex, 1.265, front - 0.078, 1.01, 2.03, 0.07);
  decal(glass, ex, 1.285, front - 0.038, 0.88, 1.89, '+z');
  box(M.teal, ex, 0.42, front - 0.022, 0.92, 0.25, 0.035);
  box(M.ivory, ex, 2.24, front - 0.018, 1.11, 0.075, 0.036);
  box(M.ivory, ex, 1.22, front - 0.019, 0.035, 1.9, 0.038);
  box(M.brass, ex + 0.21, 1.18, front - 0.009, 0.31, 0.045, 0.018);
  for (const dx of [0.075, 0.345]) box(M.brass, ex + dx, 1.18, front - 0.025, 0.025, 0.055, 0.045);
  atlas(art, [264, 464, 120, 40], ex - 0.23, 1.63, front - 0.015, 0.42, 0.14);
  roundedBox(M.clay, ex, 2.335, 1.99, 1.38, 0.11, 0.82, 0.03, soft);
  for (let i = 0; i < 5; i++) box(i % 2 ? M.blush : M.peach, ex - 0.55 + i * 0.275, 2.395, 2.01, 0.266, 0.015, 0.76);
  box(M.blush, ex, 2.285, 2.365, 1.38, 0.085, 0.06);
  for (const sx of [-0.53, 0.53]) {
    const length = Math.hypot(0.26, 0.68);
    const p = box(M.brass, ex + sx, 2.15, 1.92, 0.035, length, 0.035);
    transform(p, { rotX: Math.atan2(0.68, 0.26) * 180 / Math.PI, about: [ex + sx, 2.15, 1.92] });
  }
  box(M.butter, ex, 0.296, 2.33, 0.84, 0.012, 0.13);
  for (const x of [-0.29, -0.10, 0.10, 0.29]) box(M.brass, ex + x, 0.306, 2.33, 0.08, 0.008, 0.095);
  // Address, warm porch lamp, and a visitor information board.
  box(M.navy, -0.71, 1.85, 1.67, 0.30, 0.19, 0.06);
  atlas(art, [264, 344, 120, 56], -0.71, 1.85, 1.704, 0.27, 0.15);
  box(M.navy, 0.65, 1.96, 1.69, 0.14, 0.24, 0.12);
  box(M.butter, 0.65, 1.95, 1.761, 0.095, 0.16, 0.035);
  box(M.navy, 0.65, 2.09, 1.72, 0.20, 0.04, 0.18);
  box(M['oak'], -0.84, 0.67, 2.08, 0.49, 0.81, 0.07);
  atlas(art, [392, 344, 112, 160], -0.84, 0.69, 2.121, 0.43, 0.68);
  for (const sx of [-1, 1]) {
    const leg = box(M['oak'], -0.84 + sx * 0.20, 0.49, 2.00, 0.04, 0.68, 0.045);
    transform(leg, { rotX: -12, about: [-0.84 + sx * 0.20, 0.49, 2.00] });
  }

  // The original rooftop pencil sculpture and upright four-panel comic page.
  const px = -1.43, pz = -0.25;
  cylinder(M.navy, px, 4.20, pz, 0.43, 0.35, { seg: 10, res: 20 });
  cylinder(M.blush, px, 4.41, pz, 0.39, 0.10, { seg: 10, res: 20 });
  cylinder(M['pencil walnut'], px, 4.81, pz, 0.205, 0.72, { seg: 6, res: 20 });
  for (const x of [-0.063, 0.063]) box(M.brass, px + x, 4.81, pz + 0.181, 0.013, 0.57, 0.008);
  cylinder(M.steel, px, 5.21, pz, 0.223, 0.16, { seg: 10, res: 20 });
  cone(M.brass, px, 5.29, pz, 0.215, 0.051, 0.43, 6);
  cone(M.charcoal, px, 5.72, pz, 0.052, 0, row.h - 5.72, 6);
  for (const z of [-0.49, -0.19]) box(M.navy, -0.20, 4.15, z, 0.08, 0.25, 0.08);
  roundedBox(M.navy, -0.20, 4.80, -0.34, 1.04, 1.41, 0.15, 0.025, soft);
  atlas(art, [0, 96, 192, 240], -0.20, 4.80, -0.258, 0.91, 1.27);
  atlas(art, [200, 96, 136, 240], -0.20, 4.80, -0.422, 0.80, 1.25, '-z');

  // A yellow round speech sign on the original dark pedestal.
  box(M.navy, 1.48, 0.225, 1.97, 0.85, 0.11, 0.55);
  box(M.steel, 1.48, 0.65, 1.97, 0.085, 0.75, 0.085);
  cylinder(M.navy, 1.48, 1.36, 1.97, 0.46, 0.15, { ...smallCylinder, seg: 12, axis: 'z' });
  cylinder(M.butter, 1.48, 1.36, 2.057, 0.39, 0.035, { ...smallCylinder, seg: 12, axis: 'z' });
  atlas(art, [352, 248, 152, 88], 1.48, 1.38, 2.078, 0.60, 0.35);

  // Neighbourhood furniture: oak slats, planted pots, and a sorting bin.
  for (const x of [-1.97, -1.21]) {
    box(M.navy, x, 0.37, 2.02, 0.055, 0.40, 0.34);
    box(M.navy, x, 0.71, 1.87, 0.045, 0.38, 0.045);
  }
  for (const z of [1.91, 2.035, 2.16]) roundedBox(M['oak'], -1.59, 0.58, z, 1.05, 0.055, 0.105, 0.012, soft);
  for (const y of [0.74, 0.88]) roundedBox(M['oak'], -1.59, y, 1.87, 1.05, 0.105, 0.045, 0.012, soft);
  function plant(x, z, scale = 1) {
    const y0 = 0.17;
    cylinder(M.clay, x, y0 + 0.145 * scale, z, 0.18 * scale, 0.29 * scale, smallCylinder);
    cylinder(M.peach, x, y0 + 0.285 * scale, z, 0.195 * scale, 0.055 * scale, smallCylinder);
    cylinder(M.soil, x, y0 + 0.312 * scale, z, 0.16 * scale, 0.012, smallCylinder);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      const leaf = roundedBox(i % 2 ? M.sage : M.teal, x + Math.cos(a) * 0.075 * scale, y0 + 0.47 * scale, z + Math.sin(a) * 0.075 * scale, 0.12 * scale, 0.34 * scale, 0.07 * scale, 0.03 * scale, soft);
      transform(leaf, { rotZ: Math.cos(a) * 23, rotX: Math.sin(a) * 23, about: [x, y0 + 0.32 * scale, z] });
    }
  }
  plant(-2.29, 2.00, 0.77);
  plant(0.73, 1.90, 0.78);
  plant(2.03, 1.29, 0.95);
  roundedBox(M.mint, 2.13, 0.47, 1.75, 0.33, 0.60, 0.36, 0.035, soft);
  box(M.navy, 2.13, 0.79, 1.75, 0.37, 0.055, 0.39);
  box(M.charcoal, 2.13, 0.79, 1.91, 0.21, 0.08, 0.015);
  atlas(art, [264, 408, 120, 48], 2.13, 0.56, 1.935, 0.28, 0.11);

  // Visible utility fittings: wall AC with fan and grille, brackets, downpipes,
  // and small roof extractors. Every item is mounted on the wall or roof.
  for (const z of [-1.49, 0.03]) {
    cylinder(M.steel, -2.385, 1.97, z, 0.032, 3.57, smallCylinder);
    for (const y of [0.54, 2.22, 3.52]) box(M.navy, -2.374, y, z, 0.065, 0.045, 0.10);
    box(M.steel, -2.34, 3.75, z, 0.13, 0.065, 0.065);
  }
  box(M.ivory, -0.66, 0.91, -2.045, 0.78, 0.49, 0.31);
  cylinder(M.navy, -0.82, 0.92, -2.211, 0.165, 0.018, { ...smallCylinder, axis: 'z', seg: 12 });
  cylinder(M.steel, -0.82, 0.92, -2.226, 0.14, 0.012, { ...smallCylinder, axis: 'z', seg: 12 });
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    const x = -0.82 + Math.sin(a) * 0.067, y = 0.92 + Math.cos(a) * 0.067;
    transform(box(M.navy, x, y, -2.237, 0.045, 0.14, 0.013), { rotZ: -i * 120, about: [x, y, -2.237] });
  }
  cylinder(M.ivory, -0.82, 0.92, -2.24, 0.045, 0.012, { ...smallCylinder, axis: 'z' });
  for (const y of [0.78, 0.85, 0.92, 0.99, 1.06]) box(M.steel, -0.41, y, -2.21, 0.22, 0.018, 0.025);
  for (const x of [-0.92, -0.43]) {
    box(M.navy, x, 0.64, -2.04, 0.045, 0.055, 0.43);
    box(M.navy, x, 0.56, -1.88, 0.045, 0.20, 0.045);
  }
  box(M.ivory, -0.13, 0.92, -1.99, 0.07, 0.12, 0.25);
  cylinder(M.steel, -0.13, 1.30, -1.965, 0.024, 0.66, smallCylinder);
  cylinder(M.steel, 0.37, 4.18, -1.21, 0.12, 0.31, smallCylinder);
  cylinder(M.navy, 0.37, 4.35, -1.21, 0.19, 0.045, smallCylinder);
  box(M.navy, 1.60, 3.30, -1.25, 0.50, 0.10, 0.46);
  box(M.steel, 1.60, 3.40, -1.25, 0.39, 0.12, 0.34);
  for (const z of [-1.34, -1.25, -1.16]) box(M.navy, 1.60, 3.466, z, 0.32, 0.018, 0.027);

  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Museum exceeds point budget: ${points}`);
  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.44 } };
}

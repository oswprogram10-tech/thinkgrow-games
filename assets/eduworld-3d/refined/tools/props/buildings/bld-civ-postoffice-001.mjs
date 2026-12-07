// 마을 우체국: the original crow-stepped brick house, tiled green roof, low sorting wing,
// striped entrance canopy, twin post boxes and little delivery van. One shared sign atlas.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, brickTexture, roofTexture, plasterTexture, concreteTexture, glassTexture, drawing } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, k) => a.map((v) => v * k);
const rgb = (a) => `rgb(${a.map(Math.round).join(',')})`;
// Palette values are sRGB; glTF baseColorFactor is linear (textures already carry sRGB).
const color = (a) => [...a.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const C = {
  red: [P.clay[0] * 0.96, P.clay[1] * 0.58, P.clay[2] * 0.64],
  roof: mix(shade(P.teal, 0.54), shade(P.sage, 0.57), 0.32),
  blue: mix(P.teal, P.navy, 0.32),
  leaf: shade(P.sage, 0.68),
};
const M = { brick: 0, roof: 1, trim: 2, paving: 3, glass: 4, print: 5, red: 6, blue: 7, dark: 8, steel: 9, brass: 10, wood: 11, leaf: 12, grass: 13, flower: 14, tape: 15, earth: 16 };
const CELLS = {
  sign: [0, 0, 320, 80], emblem: [320, 0, 128, 80], number: [448, 0, 64, 40], open: [448, 40, 64, 40],
  hours: [0, 80, 128, 128], postcode: [128, 80, 128, 128], postbox: [256, 80, 64, 128],
  van: [320, 80, 128, 64], parcel: [320, 144, 64, 64], slot: [384, 144, 128, 32],
  plate: [384, 176, 64, 32], trolley: [448, 176, 64, 32], fan: [256, 208, 64, 48],
};

function signAtlas() {
  const cream = rgb(P.ivory), ink = rgb(shade(P.charcoal, 0.8)), red = rgb(C.red), blue = rgb(P.navy), gold = rgb(P.brass);
  const text = (x, y, s, str, fill = ink, extra = '') => `<text x="${x}" y="${y}" font-size="${s}" fill="${fill}" text-anchor="middle" ${extra}>${str}</text>`;
  const panel = (name, fill, contents) => {
    const [x, y, w, h] = CELLS[name];
    return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${fill}"/>${contents}</svg>`;
  };
  // An original envelope and a single curved, swallow-like stroke; no real postal logo.
  const bird = `<rect x="18" y="28" width="80" height="43" rx="5" fill="none" stroke="${red}" stroke-width="5"/><path d="M20 32 L58 56 L96 32 M20 68 L43 49 M96 68 L74 49" fill="none" stroke="${red}" stroke-width="4"/><path d="M21 21 Q49 33 66 13 Q75 31 107 10 Q88 41 58 30 Q42 34 21 21Z" fill="${gold}"/>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" font-family="WenQuanYi Zen Hei" font-weight="bold">
    <rect width="512" height="256" fill="${cream}"/>
    ${panel('sign', red, `<rect x="5" y="5" width="310" height="70" rx="7" fill="none" stroke="${cream}" stroke-width="3"/>${text(160, 51, 49, '우 체 국', cream)}${text(160, 70, 12, '마을 POST OFFICE', cream)}`)}
    ${panel('emblem', cream, bird)}
    ${panel('number', blue, `<rect x="3" y="3" width="58" height="34" rx="4" fill="none" stroke="${cream}" stroke-width="2"/>${text(32, 28, 23, '12-3', cream)}`)}
    ${panel('open', cream, `<rect x="3" y="3" width="58" height="34" rx="4" fill="none" stroke="${red}" stroke-width="2"/>${text(32, 27, 17, '영업중', red)}`)}
    ${panel('hours', cream, `<rect x="4" y="4" width="120" height="120" rx="5" fill="none" stroke="${red}" stroke-width="3"/><rect x="5" y="5" width="118" height="29" fill="${red}"/>${text(64, 26, 22, '영업시간', cream)}${text(64, 52, 16, '평일 월~금')}${text(64, 77, 24, '09:00')}${text(64, 101, 24, '18:00')}${text(64, 119, 12, '토·일·공휴일 휴무', red)}`)}
    ${panel('postcode', cream, `<rect x="4" y="4" width="120" height="120" rx="5" fill="none" stroke="${blue}" stroke-width="3"/><rect x="5" y="5" width="118" height="27" fill="${blue}"/>${text(64, 25, 21, '우편번호', cream)}${text(64, 53, 22, '안내', blue)}${[0, 1, 2, 3, 4].map((i) => `<rect x="${12 + i * 22}" y="65" width="18" height="25" fill="none" stroke="${red}" stroke-width="2"/>${text(21 + i * 22, 84, 17, String(i + 1), red)}`).join('')}${text(64, 108, 12, '다섯 자리로 보내요')}${text(64, 121, 9, '주소와 함께 적어 주세요')}`)}
    ${panel('postbox', red, `${text(32, 25, 19, '우편', cream)}<rect x="10" y="38" width="44" height="26" rx="3" fill="none" stroke="${cream}" stroke-width="3"/><path d="M11 40 L32 54 L53 40" fill="none" stroke="${cream}" stroke-width="3"/>${text(32, 85, 13, 'POST', cream)}${text(32, 106, 10, '수거 16:00', cream)}<path d="M10 114 H54" stroke="${cream}" stroke-width="2"/>`)}
    ${panel('van', cream, `<g transform="translate(-4 -4) scale(.64)">${bird}</g>${text(96, 30, 22, '우편', red)}${text(96, 49, 11, 'POST', red)}`)}
    ${panel('parcel', cream, `${text(32, 15, 12, '소포', blue)}<path d="M7 22 H45 M7 27 H51 M7 32 H40" stroke="${ink}" stroke-width="2"/>${[0, 2, 5, 9, 11, 15, 20, 23, 27, 29, 34, 38, 42].map((x) => `<rect x="${9 + x}" y="40" width="${x % 3 ? 2 : 1}" height="15" fill="${ink}"/>`).join('')}`)}
    ${panel('slot', cream, `${text(64, 23, 17, '우편물 넣는 곳', red)}`)}
    ${panel('plate', cream, `${text(32, 23, 14, '12가 0624')}`)}
    ${panel('trolley', cream, `${text(32, 23, 19, '소포', red)}`)}
    ${panel('fan', rgb(P.cream), `<circle cx="25" cy="24" r="19" fill="${ink}"/><circle cx="25" cy="24" r="16" fill="none" stroke="${rgb(P.steel)}" stroke-width="2"/>${[0, 60, 120, 180, 240, 300].map((a) => `<path d="M25 24 Q12 18 20 9 Q29 11 25 24" fill="${rgb(P.warmGrey)}" transform="rotate(${a} 25 24)"/>`).join('')}<circle cx="25" cy="24" r="4" fill="${rgb(P.steel)}"/>${[12, 18, 24, 30, 36].map((y) => `<path d="M49 ${y} H60" stroke="${ink}" stroke-width="2"/>`).join('')}`)}
  </svg>`, 512, 256);
}

function label(name, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, a, b] = CELLS[name];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + n * b : u + n * a) / (i % 2 ? 256 : 512));
  return p;
}

function face(facing, plane) {
  const isX = facing.endsWith('x'), side = facing.startsWith('-') ? -1 : 1;
  const point = (u, y, offset) => isX ? [plane + side * offset, y, -side * u] : [side * u, y, plane + side * offset];
  return {
    box(mat, u, y, o, w, h, d) { return box(mat, ...point(u, y, o), ...(isX ? [d, h, w] : [w, h, d])); },
    glass(u, y, o, w, h) { return decal(M.glass, ...point(u, y, o), w, h, facing); },
    label(name, u, y, o, w, h) { return label(name, ...point(u, y, o), w, h, facing); },
  };
}

function windowAt(f, u, y, w = 0.82, h = 0.94) {
  f.box(M.dark, u, y, 0.018, w + 0.045, h + 0.04, 0.035);
  f.box(M.trim, u, y, 0.045, w, h, 0.065);
  f.glass(u, y, 0.080, w - 0.12, h - 0.12);
  f.box(M.trim, u, y, 0.089, 0.034, h - 0.10, 0.028);
  f.box(M.trim, u, y + h * 0.12, 0.089, w - 0.10, 0.032, 0.028);
  f.box(M.trim, u, y - h / 2 - 0.025, 0.07, w + 0.12, 0.075, 0.17);
  f.box(M.trim, u, y + h / 2 + 0.025, 0.04, w + 0.09, 0.055, 0.10);
}

function parcel(x, bottom, z, w, h, d) {
  box(M.wood, x, bottom + h / 2, z, w, h, d);
  box(M.tape, x, bottom + h + 0.002, z, w * 0.16, 0.006, d + 0.006);
  box(M.tape, x, bottom + h / 2, z + d / 2 + 0.002, w * 0.16, h, 0.006);
  label('parcel', x - w * 0.12, bottom + h * 0.60, z + d / 2 + 0.007, w * 0.39, h * 0.50);
}

function plant(x, z, h = 0.66, flowering = false) {
  box(M.paving, x, 0.13, z, 0.29, 0.02, 0.29);
  cylinder(M.red, x, 0.255, z, 0.145, 0.23, { seg: 8, res: 1 });
  cylinder(M.trim, x, 0.365, z, 0.157, 0.045, { seg: 8, res: 1 });
  cylinder(M.earth, x, 0.390, z, 0.125, 0.008, { seg: 8, res: 1 });
  for (const [dx, dz, scale] of [[-0.08, -0.03, 0.8], [0.07, 0.02, 1], [0, 0.08, 0.69]]) {
    const leaf = cylinder(M.leaf, x + dx, 0.39 + (h - 0.39) * scale / 2, z + dz, 0.10, (h - 0.39) * scale, { seg: 6, res: 1 });
    transform(leaf, { rotZ: dx < 0 ? 20 : -20, about: [x + dx, 0.39, z + dz] });
  }
  if (flowering) for (const dx of [-0.07, 0.065]) cylinder(M.flower, x + dx, h - 0.015, z + 0.01, 0.065, 0.045, { seg: 6, res: 1 });
}

function postbox(x) {
  cylinder(M.dark, x, 0.17, 2.07, 0.19, 0.10, { seg: 10, res: 1 });
  roundedBox(M.red, x, 0.66, 2.07, 0.33, 0.88, 0.34, 0.045, { seg: 1, res: 2 });
  roundedBox(M.red, x, 1.12, 2.07, 0.38, 0.14, 0.39, 0.055, { seg: 1, res: 2 });
  box(M.dark, x, 0.982, 2.246, 0.235, 0.055, 0.016);
  box(M.trim, x, 1.027, 2.255, 0.27, 0.033, 0.035);
  label('postbox', x, 0.65, 2.244, 0.255, 0.51);
  box(M.brass, x + 0.115, 0.57, 2.252, 0.025, 0.05, 0.014);
}

function deliveryVan() {
  const x = 1.72;
  box(M.dark, x, 0.37, 1.62, 0.69, 0.11, 1.30);
  roundedBox(M.red, x, 0.64, 1.62, 0.77, 0.52, 1.27, 0.055, { seg: 1, res: 2 });
  roundedBox(M.red, x, 1.015, 1.28, 0.77, 0.69, 0.73, 0.055, { seg: 1, res: 2 });
  roundedBox(M.red, x, 0.94, 1.91, 0.73, 0.54, 0.49, 0.065, { seg: 1, res: 2 });
  box(M.trim, x, 1.365, 1.28, 0.75, 0.055, 0.72);
  box(M.tape, x, 0.83, 1.28, 0.785, 0.115, 0.745);
  decal(M.glass, x, 1.015, 2.158, 0.58, 0.265, '+z');
  for (const s of [-1, 1]) {
    const f = face(s > 0 ? '+x' : '-x', x + s * 0.39);
    f.glass(s * -1.91, 1.015, 0.005, 0.32, 0.26);
    f.label('van', s * -1.28, 1.105, 0.005, 0.56, 0.28);
    box(M.steel, x + s * 0.381, 0.79, 1.91, 0.022, 0.025, 0.115);
    box(M.red, x + s * 0.43, 0.99, 2.10, 0.12, 0.032, 0.03);
    box(M.dark, x + s * 0.48, 1.005, 2.10, 0.055, 0.11, 0.055);
    for (const z of [1.10, 2.05]) {
      cylinder(M.dark, x + s * 0.39, 0.315, z, 0.175, 0.12, { axis: 'x', seg: 10, res: 1 });
      cylinder(M.steel, x + s * 0.457, 0.315, z, 0.078, 0.018, { axis: 'x', seg: 8, res: 1 });
    }
    box(M.trim, x + s * 0.26, 0.665, 2.263, 0.14, 0.095, 0.025);
    box(M.red, x + s * 0.30, 0.65, 0.971, 0.09, 0.14, 0.022);
  }
  box(M.steel, x, 0.465, 2.279, 0.80, 0.08, 0.045);
  box(M.steel, x, 0.465, 0.96, 0.80, 0.08, 0.045);
  box(M.dark, x, 0.65, 2.264, 0.22, 0.07, 0.025);
  label('plate', x, 0.52, 2.306, 0.27, 0.092);
  label('van', x, 1.06, 0.909, 0.53, 0.26, '-z');
  box(M.steel, x, 1.0, 0.909, 0.016, 0.57, 0.018);
  for (const dx of [-0.12, 0.12]) {
    const wiper = box(M.dark, x + dx, 0.927, 2.163, 0.15, 0.012, 0.008);
    transform(wiper, { rotZ: -15, about: [x + dx, 0.927, 2.163] });
  }
}

export default async function make(row) {
  // Pavement determines the exact catalog footprint; everything remains inside it.
  box(M.paving, 0, 0.06, 0, row.w, 0.12, row.d, { uv: 1, res: 0.9 });
  for (const s of [-1, 1]) {
    box(M.grass, s * 2.47, 0.132, 0, 0.19, 0.024, 4.70);
    box(M.trim, s * 2.585, 0.125, 0, 0.03, 0.05, 4.90);
  }
  box(M.grass, 0, 0.132, -2.32, 4.75, 0.024, 0.19);
  box(M.trim, 0, 0.125, -2.435, 5.14, 0.05, 0.03);
  box(M.trim, 0, 0.125, 2.435, 5.14, 0.05, 0.03);
  // Dark stone plinth and the original tall left-hand house.
  box(M.paving, -0.58, 0.24, -0.18, 3.16, 0.24, 3.80);
  box(M.brick, -0.58, 2.065, -0.18, 3.16, 3.65, 3.80, { uv: 1.65, res: 0.85 });
  box(M.trim, -0.58, 2.44, -0.18, 3.19, 0.065, 3.83);
  box(M.trim, -0.58, 0.405, -0.18, 3.19, 0.07, 3.83);
  // Original lower right-hand flat-roofed sorting room.
  box(M.paving, 1.59, 0.24, -0.56, 1.20, 0.24, 3.04);
  box(M.brick, 1.59, 1.405, -0.56, 1.20, 2.21, 3.04, { uv: 1.65, res: 0.9 });
  box(M.trim, 1.59, 2.53, -0.56, 1.32, 0.12, 3.17);
  box(M.roof, 1.59, 2.62, -0.56, 1.34, 0.08, 3.19, { uv: 1.4 });
  for (const z of [-2.14, 1.02]) box(M.trim, 1.59, 2.69, z, 1.34, 0.12, 0.07);
  box(M.trim, 2.225, 2.69, -0.56, 0.07, 0.12, 3.19);
  box(M.trim, 1.62, 2.765, -0.66, 0.78, 0.17, 0.90);
  decal(M.glass, 1.62, 2.853, -0.66, 0.64, 0.75, 'up');
  box(M.trim, 1.62, 2.863, -0.66, 0.035, 0.025, 0.76);
  // Green ridge roof and real stair-step gable shoulders with individual cream copings.
  prism(M.roof, M.brick, -0.58, 3.86, -0.21, 3.42, 3.94, 1.02, { ridge: 'z', slab: 0.085, uv: 1.45, res: 1.2 });
  roundedBox(M.roof, -0.58, 4.925, -0.21, 0.14, 0.10, 3.96, 0.04, { seg: 1, res: 5, uv: 1.45 });
  const widths = [3.33, 2.71, 2.09, 1.47, 0.85];
  for (let i = 0; i < widths.length; i++) {
    const y = 3.80 + i * 0.24, w = widths[i], top = y + 0.24;
    box(M.brick, -0.58, y + 0.12, 1.775, w, 0.24, 0.19, { uv: 1.65 });
    if (i < widths.length - 1) for (const s of [-1, 1]) {
      const shoulder = (w - widths[i + 1]) / 2;
      box(M.trim, -0.58 + s * (w / 2 - shoulder / 2), top + 0.0225, 1.775, shoulder + 0.08, 0.045, 0.27);
    } else box(M.trim, -0.58, top + 0.025, 1.775, w + 0.10, 0.05, 0.27);
  }
  cylinder(M.brass, -0.58, 5.10, 1.775, 0.032, 0.10, { seg: 8, res: 1 });
  box(M.trim, -0.58, 4.40, 1.895, 1.00, 0.66, 0.06);
  label('emblem', -0.58, 4.40, 1.928, 0.90, 0.56);

  const front = face('+z', 1.72), back = face('-z', -2.08), left = face('-x', -2.16), wing = face('+x', 2.19);
  windowAt(front, -1.45, 1.47, 0.84, 1.01);
  for (const x of [-1.45, 0.28]) windowAt(front, x, 3.38, 0.86, 0.82);
  for (const x of [-1.42, 0.24]) for (const y of [1.48, 3.18]) windowAt(back, -x, y, 0.83, 0.96);
  for (const y of [1.48, 3.18]) windowAt(left, -0.52, y, 0.96, 0.96);
  windowAt(wing, 0.35, 1.56, 0.91, 1.03);
  windowAt(face('-z', -2.08), -1.58, 1.56, 0.74, 0.96);

  // A shallow glazed entrance connects the original facade to the catalog entrance (0,+2.45).
  box(M.paving, 0, 0.15, 2.08, 1.14, 0.06, 0.74);
  roundedBox(M.paving, 0, 0.18, 2.34, 1.22, 0.12, 0.19, 0.035, { seg: 1, res: 1.5 });
  for (const s of [-1, 1]) {
    box(M.blue, s * 0.49, 1.14, 2.08, 0.075, 1.98, 0.69);
    const f = face(s > 0 ? '+x' : '-x', s * 0.53);
    f.glass(s * -2.08, 1.46, 0.001, 0.53, 1.15);
    box(M.trim, s * 0.52, 0.56, 2.08, 0.035, 0.08, 0.69);
  }
  box(M.trim, 0, 1.17, 2.39, 1.05, 2.04, 0.095);
  box(M.blue, 0, 1.15, 2.422, 0.89, 1.98, 0.026);
  decal(M.glass, 0, 1.43, 2.437, 0.72, 1.18, '+z');
  box(M.blue, 0, 1.43, 2.442, 0.032, 1.19, 0.014);
  box(M.blue, 0, 0.83, 2.442, 0.79, 0.05, 0.014);
  box(M.steel, 0, 0.36, 2.442, 0.76, 0.18, 0.014);
  box(M.brass, 0.23, 1.10, 2.443, 0.028, 0.28, 0.014);
  label('open', 0.18, 1.76, 2.447, 0.27, 0.17);
  label('hours', -0.17, 1.39, 2.447, 0.32, 0.44);
  // Muted red-and-ivory fabric stripes; canopy and valance stay inside the footprint.
  for (let i = 0; i < 10; i++) {
    const x = -0.5985 + i * 0.133, mat = i % 2 ? M.trim : M.red;
    const stripe = box(mat, x, 2.395, 2.066, 0.133, 0.045, 0.73);
    transform(stripe, { rotX: 16, about: [x, 2.395, 2.066] });
    box(mat, x, 2.242, 2.423, 0.133, 0.11, 0.03);
  }
  roundedBox(M.trim, -0.58, 2.66, 1.815, 2.12, 0.39, 0.12, 0.04, { seg: 1, res: 3 });
  label('sign', -0.58, 2.66, 1.879, 2.02, 0.33);
  box(M.trim, 0.765, 1.45, 1.785, 0.43, 0.50, 0.06);
  label('postcode', 0.765, 1.45, 1.818, 0.39, 0.46);
  label('number', 0.77, 2.18, 1.785, 0.31, 0.19);
  // Door lantern, below the canopy and fixed to the left porch cheek.
  box(M.dark, -0.63, 2.075, 1.805, 0.055, 0.05, 0.17);
  box(M.dark, -0.63, 2.075, 1.89, 0.11, 0.22, 0.055);
  box(M.dark, -0.63, 2.17, 1.99, 0.045, 0.05, 0.23);
  box(M.tape, -0.63, 2.065, 2.08, 0.13, 0.18, 0.13);
  for (const y of [1.955, 2.175]) box(M.dark, -0.63, y, 2.08, 0.18, 0.04, 0.18);
  // Sorting-room service door and a clearly visible wall mail slot.
  box(M.trim, 1.58, 1.28, 1.00, 0.90, 1.96, 0.10);
  box(M.blue, 1.58, 1.28, 1.057, 0.76, 1.80, 0.035);
  box(M.brass, 1.83, 1.19, 1.09, 0.025, 0.25, 0.025);
  label('trolley', 1.58, 2.10, 1.079, 0.40, 0.18);
  box(M.trim, -1.01, 0.87, 1.79, 0.39, 0.18, 0.10);
  box(M.dark, -1.01, 0.89, 1.849, 0.30, 0.045, 0.025);
  label('slot', -1.01, 0.79, 1.853, 0.36, 0.09);
  for (const x of [-1.94, -1.34]) postbox(x);

  // Parcel trolley rests on four small wheels beside the sorting door.
  const cartX = 0.87, cartZ = 1.94;
  box(M.steel, cartX, 0.275, cartZ, 0.42, 0.065, 0.53);
  for (const x of [cartX - 0.17, cartX + 0.17]) for (const z of [cartZ - 0.20, cartZ + 0.20]) cylinder(M.dark, x, 0.185, z, 0.065, 0.055, { axis: 'x', seg: 8, res: 1 });
  for (const x of [cartX - 0.18, cartX + 0.18]) box(M.steel, x, 0.69, cartZ - 0.27, 0.027, 0.80, 0.027);
  box(M.blue, cartX, 1.09, cartZ - 0.27, 0.40, 0.045, 0.045);
  parcel(cartX, 0.3075, cartZ, 0.35, 0.30, 0.43);
  parcel(cartX + 0.02, 0.6075, cartZ - 0.02, 0.29, 0.24, 0.33);
  // Paved parking bay, cream corner marks and wheel stop.
  box(M.dark, 1.72, 0.132, 1.62, 1.18, 0.024, 1.53);
  for (const x of [1.17, 2.27]) box(M.tape, x, 0.146, 1.62, 0.028, 0.004, 1.42);
  for (const z of [0.91, 2.33]) box(M.tape, 1.72, 0.146, z, 1.12, 0.004, 0.028);
  box(M.paving, 1.72, 0.19, 0.98, 0.61, 0.08, 0.10);
  deliveryVan();

  // Rainwater goods: gutters, downpipes, feet and visible retaining collars.
  for (const x of [-2.26, 1.10]) box(M.roof, x, 3.83, -0.21, 0.12, 0.10, 3.95);
  for (const [x, z, top] of [[-2.245, 1.56, 3.83], [0.95, -2.17, 3.83], [2.28, -1.99, 2.69]]) {
    cylinder(M.blue, x, (top + 0.19) / 2, z, 0.035, top - 0.19, { seg: 8, res: 5 });
    for (const y of [0.52, 1.82, top - 0.18]) box(M.steel, x, y, z, 0.086, 0.035, 0.086);
    box(M.blue, x, 0.20, z + (z > 0 ? 0.05 : -0.05), 0.07, 0.07, 0.15);
  }
  // Outdoor AC, attached to the sorting wing, with an illustrated fan and support brackets.
  roundedBox(M.trim, 2.35, 1.10, -1.36, 0.31, 0.55, 0.76, 0.03, { seg: 1, res: 2 });
  label('fan', 2.508, 1.10, -1.36, 0.66, 0.44, '+x');
  for (const z of [-1.63, -1.09]) box(M.steel, 2.33, 0.80, z, 0.39, 0.06, 0.055);
  box(M.blue, 2.23, 0.70, -1.76, 0.035, 0.75, 0.045);
  // Bench on the quiet rear pavement; slats, legs and back are all grounded or joined.
  for (const z of [-2.19, -2.295, -2.40]) box(M.wood, -0.62, 0.52, z, 1.35, 0.065, 0.085);
  for (const x of [-1.13, -0.11]) {
    box(M.dark, x, 0.305, -2.30, 0.055, 0.37, 0.29);
    box(M.dark, x, 0.64, -2.14, 0.045, 0.66, 0.045);
  }
  for (const y of [0.72, 0.88]) box(M.wood, -0.62, y, -2.14, 1.35, 0.115, 0.045);
  plant(0.72, 2.08, 0.72, true);
  plant(-2.27, 2.04, 0.63, true);
  plant(1.91, -2.28, 0.73);

  // Assert the stricter town budget before the builder bakes or writes anything.
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Post office exceeds the town budget: ${points} points`);
  return {
    materials: [
      { name: 'Salmon running-bond brick', texture: 0 }, { name: 'Muted green roof tiles', texture: 1 },
      { name: 'Ivory plaster and frames', texture: 2 }, { name: 'Warm stone pavement', texture: 3 },
      { name: 'Opaque reflected glass', texture: 4 }, { name: 'Post office sign and detail atlas', texture: 5 },
      { name: 'Postal terracotta red', color: color(C.red) }, { name: 'Blue painted doors and pipes', color: color(C.blue) },
      { name: 'Charcoal fittings and rubber', color: color(shade(P.charcoal, 0.73)) }, { name: 'Brushed light metal', color: color(P.steel) },
      { name: 'Warm brass fittings', color: color(P.brass) }, { name: 'Oak bench and kraft parcels', color: color(WOODS.oak.base) },
      { name: 'Soft green leaves', color: color(C.leaf) }, { name: 'Sage grass border', color: color(P.sage) },
      { name: 'Blush flowers', color: color(P.blush) }, { name: 'Butter paint and parcel tape', color: color(P.butter) },
      { name: 'Potting soil', color: color(shade(WOODS.walnut.base, 0.6)) },
    ],
    textures: [
      await brickTexture(mix(P.clay, P.blush, 0.10), { rows: 10, mortar: P.cream, seed: 813, size: 256 }),
      await roofTexture(C.roof, { rows: 8, seed: 1013, size: 256 }),
      await plasterTexture(P.ivory, { seed: 913, size: 128 }),
      await concreteTexture(P.sand, { joint: 0.5, seed: 1213, size: 128 }),
      await glassTexture({ tint: mix(P.sky, P.teal, 0.18), size: 128, seed: 1113 }),
      await signAtlas(),
    ],
    bake: { rays: 48, far: 1.2, strength: 0.39 },
  };
}

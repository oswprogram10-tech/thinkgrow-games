// Preserve the original small barrel-roof hangar, octagonal control tower,
// windsock and parked trainer, with a neighbourhood museum entrance at +z.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, concreteTexture,
  metalTexture, glassTexture, drawing,
} from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, k) => a.map((v) => v * k);
const css = (a) => `rgb(${a.map(Math.round).join(',')})`;
const linear = (a) => [...a.map((v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}), 1];

const C = {
  wall: mix(P.ivory, P.cream, 0.45),
  coral: mix(P.clay, P.blush, 0.48),
  roof: mix(P.navy, P.sky, 0.16),
  roofStripe: mix(P.navy, P.sky, 0.43),
  leaf: mix(P.sage, P.teal, 0.35),
};
const M = {
  wall: 0, paving: 1, roof: 2, glass: 3, atlas: 4, sign: 5,
  ivory: 6, navy: 7, teal: 8, coral: 9, gold: 10, steel: 11,
  dark: 12, sage: 13, leaf: 14, soil: 15, wood: 16, butter: 17,
  roofStripe: 18, sky: 19,
};
const CELLS = {
  model: [0, 0, 128, 128], engine: [128, 0, 128, 128],
  poster: [0, 130, 96, 78], number: [100, 132, 60, 28],
  open: [100, 164, 60, 24], service: [164, 132, 88, 44],
  wingNo: [100, 192, 28, 16],
  welcome: [0, 212, 128, 44], hangar: [132, 188, 120, 64],
};

function mesh(material, positions, normals, uvs, indices) {
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  for (let k = 0; k < 3; k++) if (max[k] - min[k] < 0.002) {
    min[k] -= 0.001;
    max[k] += 0.001;
  }
  const p = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(p);
  return p;
}

function atlas(name, x, y, z, w, h, facing = '+z') {
  const p = decal(M.atlas, x, y, z, w, h, facing);
  const [u, v, sw, sh] = CELLS[name];
  p.uvs = p.uvs.map((a, i) => (i % 2 ? v + a * sh : u + a * sw) / 256);
  return p;
}

// Local curved surfaces avoid changing the shared shape kit. Each narrow panel
// has its own occlusion bounds rather than a solid box around the whole arch.
function barrel() {
  const cx = -0.76, eave = 2.24, rx = 1.44, ry = 1.22, segments = 12;
  const point = (a, z, lift = 0) => [cx + (rx + lift) * Math.cos(a), eave + (ry + lift) * Math.sin(a), z];
  const normal = (a) => {
    const x = Math.cos(a) / rx, y = Math.sin(a) / ry, len = Math.hypot(x, y);
    return [x / len, y / len, 0];
  };
  for (let band = 0; band < 4; band++) {
    const z0 = -1.88 + band * 0.66, z1 = z0 + 0.66;
    for (let i = 0; i < segments; i++) {
      const a = i * Math.PI / segments, b = (i + 1) * Math.PI / segments;
      mesh(band % 2 ? M.roofStripe : M.roof,
        [...point(a, z0), ...point(b, z0), ...point(b, z1), ...point(a, z1)],
        [...normal(a), ...normal(b), ...normal(b), ...normal(a)],
        [a, z0, b, z0, b, z1, a, z1], [0, 1, 2, 0, 2, 3]);
    }
  }
  for (const [z, sign] of [[0.76, 1], [-1.88, -1]]) {
    const ps = [cx, eave, z], ns = [0, 0, sign], uv = [0.5, 0], ix = [];
    for (let i = 0; i <= segments; i++) {
      const a = i * Math.PI / segments;
      ps.push(...point(a, z)); ns.push(0, 0, sign);
      uv.push((1 + Math.cos(a)) / 2, Math.sin(a));
      if (i < segments) ix.push(...(sign > 0 ? [0, i + 1, i + 2] : [0, i + 2, i + 1]));
    }
    mesh(M.wall, ps, ns, uv, ix);
  }
  // Thin standing seams follow the arch, including a softened front flashing.
  for (const z of [-1.86, -1.22, -0.56, 0.10, 0.74]) for (let i = 0; i < segments; i++) {
    const a = i * Math.PI / segments, b = (i + 1) * Math.PI / segments;
    mesh(M.navy,
      [...point(a, z - 0.014, 0.016), ...point(b, z - 0.014, 0.016),
        ...point(b, z + 0.014, 0.016), ...point(a, z + 0.014, 0.016)],
      [...normal(a), ...normal(b), ...normal(b), ...normal(a)],
      [0, 0, 1, 0, 1, 1, 0, 1], [0, 1, 2, 0, 2, 3]);
  }
}

function face(facing, plane) {
  const isX = facing.endsWith('x'), sign = facing.startsWith('-') ? -1 : 1;
  const at = (u, y, out = 0) => isX
    ? [plane + sign * out, y, -sign * u]
    : [sign * u, y, plane + sign * out];
  return {
    box(m, u, y, out, w, h, d) { return box(m, ...at(u, y, out), ...(isX ? [d, h, w] : [w, h, d])); },
    decal(m, u, y, out, w, h) { return decal(m, ...at(u, y, out), w, h, facing); },
    atlas(name, u, y, out, w, h) { return atlas(name, ...at(u, y, out), w, h, facing); },
  };
}

function windowAt(f, u, y, w, h, scene = null) {
  f.box(M.navy, u, y, 0.024, w + 0.12, h + 0.12, 0.07);
  f.box(M.ivory, u, y, 0.067, w + 0.035, h + 0.035, 0.035);
  f.decal(M.glass, u, y, 0.087, w, h);
  if (scene) f.atlas(scene, u, y, 0.089, w - 0.018, h - 0.018);
  f.box(M.ivory, u, y, 0.102, 0.027, h, 0.025);
  f.box(M.ivory, u, y + h * 0.23, 0.102, w, 0.027, 0.025);
  f.box(M.paving, u, y - h / 2 - 0.075, 0.067, w + 0.18, 0.08, 0.19);
  f.box(M.ivory, u, y + h / 2 + 0.065, 0.045, w + 0.14, 0.06, 0.14);
}

function plant(x, z, scale = 1) {
  const bottom = 0.22, ph = 0.28 * scale, r = 0.15 * scale;
  cylinder(M.coral, x, bottom + ph / 2, z, r, ph, { seg: 8, res: 10 });
  cylinder(M.ivory, x, bottom + ph - 0.018, z, r + 0.018, 0.045, { seg: 8, res: 10 });
  cylinder(M.soil, x, bottom + ph + 0.007, z, r - 0.02, 0.014, { seg: 8, res: 10 });
  box(M.wood, x, bottom + ph + 0.13 * scale, z, 0.025, 0.28 * scale, 0.025);
  for (const [dx, dy, dz, m] of [[-0.065, 0.12, 0, M.leaf], [0.065, 0.18, 0.015, M.sage], [0, 0.26, -0.025, M.leaf]]) {
    roundedBox(m, x + dx * scale, bottom + ph + dy * scale, z + dz * scale,
      0.21 * scale, 0.23 * scale, 0.22 * scale, 0.065 * scale, { seg: 1, res: 10 });
  }
}

function downpipe(x, z) {
  cylinder(M.steel, x, 1.225, z, 0.035, 1.95, { seg: 8, res: 10 });
  for (const y of [0.54, 1.34, 2.10]) box(M.ivory, x, y, z, 0.10, 0.04, 0.10);
  cylinder(M.steel, x, 0.27, z - 0.055, 0.035, 0.13, { axis: 'z', seg: 8, res: 10 });
}

function tower() {
  const x = -1.48, z = -1.16;
  cylinder(M.wall, x, 3.66, z, 0.44, 1.32, { seg: 8, res: 0.44, uv: 1 });
  cylinder(M.navy, x, 4.39, z, 0.65, 0.14, { seg: 8, res: 10 });
  cylinder(M.ivory, x, 4.455, z, 0.64, 0.045, { seg: 8, res: 10 });
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, b = (i + 1) * Math.PI / 4, mid = (a + b) / 2;
    const at = (a, y) => [x + 0.62 * Math.cos(a), y, z + 0.62 * Math.sin(a)];
    mesh(M.glass, [...at(a, 4.48), ...at(a, 4.98), ...at(b, 4.98), ...at(b, 4.48)],
      Array.from({ length: 4 }, () => [Math.cos(mid), 0, Math.sin(mid)]).flat(),
      [0, 1, 0, 0, 1, 0, 1, 1], [0, 1, 2, 0, 2, 3]);
    box(M.ivory, x + 0.622 * Math.cos(a), 4.73, z + 0.622 * Math.sin(a), 0.035, 0.53, 0.035);
  }
  cylinder(M.ivory, x, 5.05, z, 0.68, 0.14, { seg: 8, bevel: 0.022, res: 10 });
  cylinder(M.steel, x, 5.40, z, 0.025, 0.56, { seg: 8, res: 10 });
  // A tapered, striped windsock remains attached to the top-of-roof pole.
  for (let band = 0; band < 3; band++) {
    const xa = x + band * 0.17, xb = xa + 0.17;
    const r0 = 0.105 - band * 0.016, r1 = r0 - 0.016;
    const y0 = 5.48 - band * 0.012, y1 = y0 - 0.012;
    const ps = [], ns = [], uv = [], ix = [];
    for (const [xx, yy, r] of [[xa, y0, r0], [xb, y1, r1]]) for (let i = 0; i <= 8; i++) {
      const a = i * Math.PI / 4;
      ps.push(xx, yy + r * Math.cos(a), z + r * Math.sin(a));
      ns.push(0, Math.cos(a), Math.sin(a)); uv.push(i / 8, xx);
    }
    for (let i = 0; i < 8; i++) ix.push(i, i + 10, i + 9, i, i + 1, i + 10);
    mesh(band % 2 ? M.ivory : M.coral, ps, ns, uv, ix);
  }
}

function trainer() {
  const x = 1.54, z = 0.36;
  // Wheels touch the runway; gear struts connect the axle to the fuselage.
  box(M.steel, x, 0.40, z + 0.17, 0.57, 0.045, 0.045);
  for (const dx of [-0.27, 0.27]) {
    cylinder(M.dark, x + dx, 0.32, z + 0.17, 0.10, 0.075, { axis: 'x', seg: 10, res: 10 });
    cylinder(M.steel, x + dx, 0.32, z + 0.17, 0.043, 0.079, { axis: 'x', seg: 10, res: 10 });
    const p = box(M.steel, x + dx * 0.65, 0.48, z + 0.17, 0.035, 0.30, 0.035);
    transform(p, { rotZ: dx < 0 ? -30 : 30, about: [x + dx * 0.65, 0.48, z + 0.17] });
  }
  cylinder(M.dark, x, 0.285, z - 0.44, 0.065, 0.055, { axis: 'x', seg: 8, res: 10 });
  box(M.steel, x, 0.425, z - 0.44, 0.03, 0.20, 0.035);
  roundedBox(M.coral, x, 0.68, z, 0.33, 0.28, 1.22, 0.09, { seg: 1, res: 10 });
  roundedBox(M.butter, x, 0.69, z + 0.16, 1.40, 0.06, 0.32, 0.025, { seg: 1, res: 10 });
  roundedBox(M.butter, x, 0.735, z - 0.49, 0.66, 0.045, 0.22, 0.02, { seg: 1, res: 10 });
  box(M.coral, x, 0.94, z - 0.51, 0.055, 0.39, 0.25);
  box(M.ivory, x, 1.055, z - 0.51, 0.059, 0.045, 0.20);
  roundedBox(M.sky, x, 0.875, z + 0.05, 0.265, 0.18, 0.39, 0.045, { seg: 1, res: 10 });
  box(M.ivory, x, 0.961, z + 0.04, 0.025, 0.018, 0.34);
  box(M.ivory, x, 0.88, z + 0.232, 0.27, 0.025, 0.025);
  cylinder(M.gold, x, 0.68, z + 0.65, 0.135, 0.13, { axis: 'z', seg: 10, res: 10 });
  cylinder(M.steel, x, 0.68, z + 0.735, 0.043, 0.07, { axis: 'z', seg: 8, res: 10 });
  const prop = box(M.dark, x, 0.68, z + 0.78, 0.65, 0.038, 0.024);
  transform(prop, { rotZ: -12, about: [x, 0.68, z + 0.78] });
  for (const dx of [-0.60, 0.60]) box(M.coral, x + dx, 0.724, z + 0.16, 0.075, 0.008, 0.28);
  atlas('wingNo', x + 0.43, 0.723, z + 0.16, 0.18, 0.103, 'up');
  atlas('wingNo', x + 0.029, 0.96, z - 0.51, 0.17, 0.097, '+x');
  // Chocks make the outdoor exhibit feel safely parked rather than airborne.
  for (const dx of [-0.27, 0.27]) box(M.gold, x + dx, 0.25, z + 0.30, 0.15, 0.06, 0.08);
}

async function artwork(glass) {
  const ivory = css(P.ivory), navy = css(P.navy), teal = css(P.teal);
  const gold = css(P.butter), coral = css(C.coral), wood = css(WOODS.oak.base);
  const ink = css(P.charcoal), sky = css(P.sky);
  const text = (x, y, s, t, c = navy) => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" fill="${c}">${t}</text>`;
  const plane = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-6-32 H6 L10-5 42 7 V14 L9 8 7 29 20 36 V42 L0 37-20 42 V36 L-7 29-9 8-42 14 V7 L-10-5Z" fill="${gold}" stroke="${navy}" stroke-width="3"/><rect x="-4" y="-14" width="8" height="16" rx="3" fill="${teal}"/></g>`;
  const sign = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128" font-family="WenQuanYi Zen Hei, sans-serif" font-weight="bold"><rect width="512" height="128" fill="${navy}"/><rect x="5" y="5" width="502" height="118" rx="8" fill="none" stroke="${gold}" stroke-width="3"/>${text(256, 68, 49, '항공 과학관 &amp; 격납고', ivory)}${text(256, 104, 18, '하늘을 배우는 우리 동네 과학관', gold)}</svg>`, 512, 128);
  const pane = (x, body) => `<g transform="translate(${x} 0)"><image href="data:${glass.mime};base64,${glass.data.toString('base64')}" width="128" height="128"/><rect x="9" y="21" width="110" height="90" fill="${ivory}"/><rect x="15" y="85" width="98" height="15" fill="${wood}"/><path d="M24 100 V115 M104 100 V115" stroke="${navy}" stroke-width="5"/>${body}<path d="M10 62 61 10 H75 L10 76 M77 127 119 85 V99 L91 127" fill="${ivory}" opacity=".28"/></g>`;
  const atlasTex = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" font-family="WenQuanYi Zen Hei, sans-serif" font-weight="bold"><rect width="256" height="256" fill="${ivory}"/>
    ${pane(0, `${text(64, 17, 13, '비행 체험', navy)}${plane(64, 60, 0.65)}<path d="M20 38H36 M92 38H108" stroke="${teal}" stroke-width="4"/>`)}
    ${pane(128, `${text(64, 17, 13, '엔진 전시', navy)}<circle cx="64" cy="58" r="26" fill="${navy}"/><circle cx="64" cy="58" r="18" fill="${sky}"/>${Array.from({ length: 8 }, (_, i) => `<path d="M64 58 L62 37 72 43Z" fill="${teal}" transform="rotate(${i * 45} 64 58)"/>`).join('')}<circle cx="64" cy="58" r="6" fill="${gold}"/><rect x="59" y="83" width="10" height="8" fill="${coral}"/>`)}
    <g transform="translate(0 130)"><rect width="96" height="78" rx="4" fill="${navy}"/>${text(48, 20, 16, '오늘의 체험', ivory)}${text(48, 43, 13, '종이비행기', gold)}${text(48, 64, 12, '10:00 · 14:00', ivory)}</g>
    <g transform="translate(100 132)"><rect width="60" height="28" rx="3" fill="${navy}"/>${text(30, 21, 19, '12-3', ivory)}</g>
    <g transform="translate(100 164)"><rect width="60" height="24" rx="3" fill="${teal}"/>${text(30, 18, 15, '관람중', ivory)}</g>
    <g transform="translate(164 132)"><rect width="88" height="44" rx="3" fill="${teal}"/>${text(44, 18, 14, '정비실', ivory)}${text(44, 35, 10, '관계자 출입', ivory)}</g>
    <g transform="translate(100 192)"><rect width="28" height="16" fill="${gold}"/>${text(14, 13, 14, '01', navy)}</g>
    <g transform="translate(0 212)"><rect width="128" height="44" rx="3" fill="${navy}"/>${text(64, 19, 14, '비행기 야외전시', ivory)}${text(64, 36, 10, '눈으로 관찰해요', gold)}</g>
    <g transform="translate(132 188)"><rect width="120" height="64" rx="4" fill="${navy}"/>${text(60, 24, 20, '격납고 01', ivory)}${text(60, 47, 12, 'AVIATION MUSEUM', gold)}</g>
  </svg>`, 256, 256);
  return { sign, atlasTex };
}

export default async function make(row) {
  if (row.entrance.x !== 0 || row.entrance.z !== 2.45 || row.entrance.nz !== 1) {
    throw new Error('Hangar entrance must be centred on the +z footprint edge.');
  }
  const glass = await glassTexture({ tint: mix(P.sky, P.teal, 0.12), curtain: P.ivory, size: 128 });
  const art = await artwork(glass);
  const textures = [
    await plasterTexture(C.wall, { size: 128, seed: 910301 }),
    await concreteTexture(mix(P.sand, P.steel, 0.38), { size: 128, joint: 0.65, seed: 121301 }),
    await metalTexture(C.roof, { size: 128, seed: 61301 }),
    glass, art.atlasTex, art.sign,
  ];

  // Exact original apron: a low stone edge, lawn, pale forecourt and right runway.
  box(M.paving, 0, 0.05, 0, row.w, 0.10, row.d, { uv: 1.25 });
  box(M.sage, 0, 0.13, 0, 4.96, 0.06, 4.66);
  box(M.paving, -0.79, 0.19, 0, 3.02, 0.06, 4.30, { uv: 1.3, res: 0.85 });
  box(M.dark, 1.51, 0.19, 0, 1.58, 0.06, 4.30);
  for (const z of [-1.68, -0.84, 0, 0.84, 1.68]) box(M.ivory, 1.54, 0.226, z, 0.09, 0.012, 0.45);
  for (const x of [0.79, 2.23]) box(M.ivory, x, 0.224, 0, 0.025, 0.008, 4.13);

  // Original one-storey hangar and its rounded, striped barrel roof.
  box(M.navy, -0.76, 0.33, -0.56, 2.86, 0.22, 2.58);
  box(M.wall, -0.76, 1.34, -0.56, 2.76, 1.80, 2.48, { uv: 1.2, res: 0.66 });
  box(M.coral, -0.76, 2.18, -0.56, 2.88, 0.12, 2.64);
  barrel();
  tower();

  const front = face('+z', 0.68), back = face('-z', -1.80);
  const left = face('-x', -2.14), right = face('+x', 0.62);
  // The retained broad navy hangar door now has two sliding leaves, hardware,
  // and glazed exhibit panels rather than reading as an ordinary shop wall.
  box(M.navy, -1.30, 1.22, 0.713, 1.50, 1.56, 0.06);
  for (const x of [-2.045, -1.275, -0.555]) box(M.steel, x, 1.22, 0.749, 0.028, 1.56, 0.025);
  for (const x of [-1.36, -1.19]) {
    box(M.gold, x, 0.79, 0.774, 0.025, 0.19, 0.025);
    for (const y of [0.72, 0.86]) box(M.gold, x, y, 0.760, 0.06, 0.025, 0.04);
  }
  for (const x of [-1.90, -0.68]) box(M.dark, x, 2.075, 0.765, 0.10, 0.09, 0.07);
  windowAt(front, -1.64, 1.42, 0.53, 1.05, 'model');
  windowAt(front, -0.91, 1.42, 0.53, 1.05, 'engine');
  for (const z of [-1.25, -0.24]) windowAt(left, z, 1.40, 0.65, 0.76);
  windowAt(back, 1.63, 1.42, 0.55, 0.77);
  windowAt(right, 0.93, 1.65, 0.62, 0.55, 'engine');
  windowAt(right, -0.10, 1.65, 0.62, 0.55);

  roundedBox(M.ivory, -0.76, 2.72, 0.80, 2.57, 0.56, 0.10, 0.028, { seg: 1, res: 10 });
  decal(M.sign, -0.76, 2.72, 0.853, 2.47, 0.49, '+z');
  // Retain the little gold winged emblem above the hangar doors.
  cylinder(M.gold, -0.76, 3.18, 0.79, 0.145, 0.04, { axis: 'z', seg: 10, res: 10 });
  box(M.gold, -0.76, 3.18, 0.80, 0.84, 0.055, 0.035);
  for (const dx of [-0.34, 0.34]) box(M.gold, -0.76 + dx, 3.14, 0.80, 0.17, 0.035, 0.04);
  box(M.steel, -0.76, 2.055, 0.755, 2.48, 0.045, 0.085);

  // A light glazed vestibule connects the retained hangar to the exact game door.
  box(M.paving, 0, 0.25, 1.55, 1.20, 0.06, 1.80);
  for (const x of [-0.55, 0.55]) {
    box(M.ivory, x, 0.47, 1.54, 0.09, 0.38, 1.74);
    box(M.ivory, x, 2.22, 1.54, 0.09, 0.17, 1.74);
    for (const z of [0.75, 1.31, 1.88, 2.365]) box(M.teal, x, 1.44, z, 0.065, 1.80, 0.055);
    const f = face(x < 0 ? '-x' : '+x', x);
    for (const z of [1.03, 1.595, 2.12]) f.decal(M.glass, x < 0 ? z : -z, 1.43, 0.048, 0.47, 1.48);
  }
  for (const x of [-0.60, 0.60]) box(M.ivory, x, 1.31, 2.365, 0.12, 2.10, 0.17);
  roundedBox(M.teal, 0, 2.38, 1.53, 1.34, 0.10, 1.84, 0.025, { seg: 1, res: 10 });
  for (let i = 0; i < 7; i++) box(i % 2 ? M.ivory : M.teal,
    -0.57 + i * 0.19, 2.315, 2.420, 0.19, 0.09, 0.05);
  box(M.navy, 0, 1.28, 2.375, 1.00, 1.98, 0.10);
  box(M.ivory, 0, 1.28, 2.428, 0.87, 1.86, 0.015);
  decal(M.glass, 0, 1.40, 2.438, 0.72, 1.48, '+z');
  box(M.teal, 0, 0.62, 2.438, 0.80, 0.055, 0.012);
  for (const x of [-0.49, 0.49]) box(M.teal, x, 1.28, 2.425, 0.045, 2.04, 0.05);
  box(M.teal, 0, 2.285, 2.425, 1.03, 0.065, 0.05);
  box(M.gold, 0.275, 1.20, 2.439, 0.035, 0.30, 0.018);
  for (const y of [1.08, 1.32]) box(M.gold, 0.275, y, 2.43, 0.075, 0.025, 0.025);
  box(M.gold, 0, 1.16, 2.439, 0.57, 0.03, 0.018);
  atlas('open', -0.13, 1.80, 2.440, 0.34, 0.136);
  atlas('number', 0.12, 2.09, 2.440, 0.30, 0.14);
  box(M.paving, 0, 0.235, 2.29, 1.20, 0.07, 0.32);
  box(M.ivory, 0, 0.284, 2.35, 1.04, 0.028, 0.20);
  box(M.navy, -0.61, 1.98, 2.36, 0.14, 0.22, 0.14);
  box(M.butter, -0.61, 1.98, 2.437, 0.085, 0.13, 0.014);

  // Working side: guttering, connected downpipes, a supported condenser and vent.
  for (const x of [-2.205, 0.685]) {
    cylinder(M.steel, x, 2.20, -0.56, 0.042, 2.62, { axis: 'z', seg: 8, res: 10 });
    downpipe(x, -1.78);
  }
  box(M.teal, -0.83, 1.15, -1.845, 0.86, 1.45, 0.08);
  for (const x of [-1.30, -0.36]) box(M.ivory, x, 1.15, -1.86, 0.075, 1.58, 0.11);
  box(M.ivory, -0.83, 1.94, -1.86, 1.02, 0.07, 0.11);
  atlas('service', -0.83, 1.57, -1.889, 0.63, 0.315, '-z');
  box(M.gold, -0.52, 1.13, -1.90, 0.035, 0.17, 0.03);
  box(M.paving, -0.83, 0.30, -1.98, 1.06, 0.16, 0.37);
  for (const x of [-0.02, 0.53]) box(M.steel, x, 0.67, -1.99, 0.055, 0.10, 0.37);
  roundedBox(M.ivory, 0.25, 0.97, -2.00, 0.72, 0.50, 0.33, 0.035, { seg: 1, res: 10 });
  cylinder(M.dark, 0.13, 0.97, -2.18, 0.16, 0.035, { axis: 'z', seg: 10, res: 10 });
  cylinder(M.steel, 0.13, 0.97, -2.20, 0.07, 0.015, { axis: 'z', seg: 10, res: 10 });
  for (const dx of [-0.10, 0, 0.10]) box(M.steel, 0.13 + dx, 0.97, -2.212, 0.014, 0.28, 0.014);
  for (const y of [0.89, 1.05]) box(M.steel, 0.13, y, -2.215, 0.28, 0.014, 0.014);
  for (const y of [0.86, 0.94, 1.02, 1.10]) box(M.steel, 0.40, y, -2.177, 0.17, 0.02, 0.025);
  box(M.ivory, 0.59, 1.30, -1.90, 0.04, 0.62, 0.06);
  cylinder(M.steel, 0.10, 3.34, -0.84, 0.085, 0.40, { seg: 8, res: 10 });
  cylinder(M.ivory, 0.10, 3.56, -0.84, 0.15, 0.045, { seg: 8, res: 10 });
  atlas('hangar', -0.76, 2.74, -1.889, 1.44, 0.70, '-z');

  trainer();
  // A low plaque alongside the runway identifies the outdoor trainer exhibit.
  box(M.teal, 0.96, 0.44, 1.55, 0.045, 0.44, 0.045);
  box(M.navy, 0.96, 0.69, 1.55, 0.51, 0.21, 0.065);
  atlas('welcome', 0.96, 0.69, 1.584, 0.47, 0.162);

  // Timber waiting bench, activity board, planting and paired waste bins.
  for (const x of [-1.98, -1.17]) for (const z of [1.06, 1.34]) box(M.teal, x, 0.425, z, 0.045, 0.41, 0.045);
  for (const z of [1.04, 1.18, 1.32]) box(M.wood, -1.575, 0.66, z, 1.02, 0.065, 0.12);
  for (const x of [-1.98, -1.17]) box(M.teal, x, 0.81, 1.01, 0.045, 0.44, 0.045);
  for (const y of [0.81, 0.97]) box(M.wood, -1.575, y, 1.01, 1.02, 0.115, 0.04);
  const notice = box(M.wood, -1.57, 0.79, 1.91, 0.57, 0.82, 0.07);
  transform(notice, { rotX: -9, about: [-1.57, 0.38, 1.91] });
  const print = atlas('poster', -1.57, 0.80, 1.953, 0.49, 0.60);
  transform(print, { rotX: -9, about: [-1.57, 0.38, 1.91] });
  for (const x of [-1.80, -1.34]) {
    box(M.wood, x, 0.40, 1.93, 0.045, 0.36, 0.045);
    const leg = box(M.wood, x, 0.54, 1.76, 0.045, 0.65, 0.045);
    transform(leg, { rotX: 18, about: [x, 0.54, 1.76] });
  }
  plant(-2.17, 0.83, 0.9);
  plant(-0.83, 2.12, 0.85);
  for (const [x, m] of [[-2.18, M.teal], [-2.18, M.sage]]) {
    const z = m === M.teal ? 1.56 : 2.01;
    roundedBox(m, x, 0.46, z, 0.32, 0.47, 0.31, 0.035, { seg: 1, res: 10 });
    box(M.ivory, x, 0.71, z, 0.34, 0.045, 0.33);
    box(M.dark, x, 0.585, z + 0.158, 0.18, 0.05, 0.012);
  }

  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Hangar exceeds town budget: ${points} points`);
  const materials = [
    { name: 'Warm ivory plaster', texture: 0 },
    { name: 'Stone apron and window sills', texture: 1 },
    { name: 'Muted blue standing-seam metal', texture: 2 },
    { name: 'Opaque reflected glazing', texture: 3 },
    { name: 'Korean labels and illustrated exhibits', texture: 4 },
    { name: 'Aviation museum Korean signboard', texture: 5 },
    ...[
      ['Ivory frames', P.ivory], ['Navy flashings', P.navy], ['Teal joinery', P.teal],
      ['Coral trainer and windsock', C.coral], ['Brass fittings', P.brass],
      ['Galvanised steel', P.steel], ['Runway and rubber', P.charcoal],
      ['Sage planting strip', P.sage], ['Leaf green', C.leaf],
      ['Potting soil', shade(WOODS.walnut.base, 0.55)], ['Oak bench', WOODS.oak.base],
      ['Butter-yellow wings and light', P.butter], ['Roof alternate stripe', C.roofStripe],
      ['Cockpit sky glass', P.sky],
    ].map(([name, c]) => ({ name, color: linear(c) })),
  ];
  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.38 } };
}

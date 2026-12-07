// B hangar: retain the original two open bays, shallow barrel vault and low
// right-hand office. The personnel door follows the actual catalog entrance.
import { allParts, box, roundedBox, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, metalTexture, concreteTexture,
  glassTexture, drawing } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const css = c => `rgb(${c.map(Math.round).join(',')})`;
const linear = c => [...c.map(v => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const C = {
  wall: mix(P.ivory, P.cream, 0.32), roof: mix(P.navy, P.teal, 0.26),
  roofRib: mix(P.navy, P.sky, 0.36), coral: mix(P.clay, P.peach, 0.5),
  leaf: mix(P.sage, P.teal, 0.35), paving: mix(P.sand, P.steel, 0.38),
};
const M = {
  wall: 0, roof: 1, paving: 2, glass: 3, atlas: 4, sign: 5,
  ivory: 6, navy: 7, teal: 8, mint: 9, coral: 10, butter: 11,
  steel: 12, dark: 13, wood: 14, sage: 15, leaf: 16, brass: 17,
  rib: 18, sky: 19, white: 20,
};
const CELLS = {
  workshop: [0, 0, 128, 104], office: [128, 0, 128, 104],
  safety: [0, 108, 126, 44], service: [130, 108, 126, 44],
  number: [0, 156, 64, 34], open: [68, 156, 82, 34],
  bay: [154, 156, 102, 34], recycling: [0, 194, 64, 26],
  waste: [68, 194, 64, 26], notice: [136, 194, 120, 62],
  plane: [0, 226, 128, 30],
};
const b = (m, x, y, z, w, h, d, opts) => box(M[m], x, y, z, w, h, d, opts);
const soft = (m, x, y, z, w, h, d, r = 0.025) =>
  roundedBox(M[m], x, y, z, w, h, d, r, { seg: 1, res: 20 });
// Compact capped cylinders keep repeated small utilities within the town budget.
function tube(m, x, y, z, r, len, axis = 'y', seg = 8) {
  const ps = [], ns = [], uv = [], ix = [];
  const turn = (a, q, c) => axis === 'x' ? [q, -a, c] : axis === 'z' ? [a, -c, q] : [a, q, c];
  const vertex = (a, q, c, na, nq, nc, u, v) => {
    const p = turn(a, q, c); ps.push(x + p[0], y + p[1], z + p[2]);
    ns.push(...turn(na, nq, nc)); uv.push(u, v);
  };
  for (const side of [-1, 1]) for (let i = 0; i <= seg; i++) {
    const a = i * Math.PI * 2 / seg, c = Math.cos(a), s = Math.sin(a);
    vertex(r * c, side * len / 2, r * s, c, 0, s, i / seg, side > 0 ? 1 : 0);
  }
  for (let i = 0; i < seg; i++) ix.push(i, i + seg + 2, i + 1, i, i + seg + 1, i + seg + 2);
  for (const side of [-1, 1]) {
    const start = ps.length / 3;
    vertex(0, side * len / 2, 0, 0, side, 0, 0.5, 0.5);
    for (let i = 0; i <= seg; i++) {
      const a = i * Math.PI * 2 / seg, c = Math.cos(a), s = Math.sin(a);
      vertex(r * c, side * len / 2, r * s, 0, side, 0, (c + 1) / 2, (s + 1) / 2);
      if (i < seg) ix.push(...(side > 0 ? [start, start + i + 2, start + i + 1] : [start, start + i + 1, start + i + 2]));
    }
  }
  return mesh(m, ps, ns, uv, ix);
}

function mesh(material, positions, normals, uvs, indices) {
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  for (let k = 0; k < 3; k++) if (max[k] - min[k] < 0.002) {
    // Numerical thickness for baking stays inside the exact catalog envelope.
    min[k] = Math.max([-6.232, 0, -4.28065][k], min[k] - 0.001);
    max[k] = Math.min([6.232, 4.73, 4.28065][k], max[k] + 0.001);
  }
  const part = { material: M[material], positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function stamp(name, x, y, z, w, h, facing = '+z') {
  const part = decal(M.atlas, x, y, z, w, h, facing);
  const [u, v, sw, sh] = CELLS[name];
  part.uvs = part.uvs.map((a, i) => (i % 2 ? v + a * sh : u + a * sw) / 256);
  return part;
}

function facade(facing, plane) {
  const isX = facing.endsWith('x'), s = facing.startsWith('-') ? -1 : 1;
  const at = (u, y, out = 0) => isX ? [plane + s * out, y, -s * u] : [s * u, y, plane + s * out];
  return {
    box(m, u, y, out, w, h, d) { return b(m, ...at(u, y, out), ...(isX ? [d, h, w] : [w, h, d])); },
    pane(u, y, out, w, h) { return decal(M.glass, ...at(u, y, out), w, h, facing); },
    art(name, u, y, out, w, h) { return stamp(name, ...at(u, y, out), w, h, facing); },
  };
}

function windowAt(face, u, y, w, h, scene) {
  face.box('navy', u, y, 0.017, w + 0.15, h + 0.15, 0.055);
  face.box('ivory', u, y, 0.054, w + 0.055, h + 0.055, 0.035);
  face.pane(u, y, 0.074, w, h);
  if (scene) face.art(scene, u, y, 0.075, w - 0.016, h - 0.016);
  face.box('ivory', u, y, 0.085, 0.035, h, 0.024);
  face.box('ivory', u, y + h * 0.21, 0.085, w, 0.032, 0.024);
  face.box('paving', u, y - h / 2 - 0.075, 0.043, w + 0.20, 0.075, 0.16);
}

// Each narrow roof panel has its own bounds, so the open hangar does not bake
// as a solid cuboid. Smooth ellipse normals keep the very low original vault.
function barrelRoof() {
  const cx = -0.7, rx = 5.532, ry = 0.9, eave = 3.83, count = 12;
  const z0 = -4.28065, z1 = 4.19065;
  const pt = (a, z, inner = false) => [cx + (rx - (inner ? 0.055 : 0)) * Math.cos(a),
    eave + (ry - (inner ? 0.065 : 0)) * Math.sin(a), z];
  const n = a => { const x = Math.cos(a) / rx, y = Math.sin(a) / ry, l = Math.hypot(x, y); return [x / l, y / l, 0]; };
  for (let i = 0; i < count; i++) {
    const a = i * Math.PI / count, q = (i + 1) * Math.PI / count;
    for (let j = 0; j < 4; j++) {
      const za = z0 + (z1 - z0) * j / 4, zb = z0 + (z1 - z0) * (j + 1) / 4;
      mesh('roof', [...pt(a, za), ...pt(q, za), ...pt(q, zb), ...pt(a, zb)],
        [...n(a), ...n(q), ...n(q), ...n(a)], [a * 3, za / 2, q * 3, za / 2, q * 3, zb / 2, a * 3, zb / 2], [0, 1, 2, 0, 2, 3]);
      mesh('ivory', [...pt(a, za, true), ...pt(q, za, true), ...pt(q, zb, true), ...pt(a, zb, true)],
        [...n(a), ...n(q), ...n(q), ...n(a)].map(v => -v), [0, 0, 1, 0, 1, 1, 0, 1], [0, 2, 1, 0, 3, 2]);
    }
    for (const [z, s] of [[z0, -1], [z1, 1]]) {
      const outerA = pt(a, z), outerB = pt(q, z), innerA = pt(a, z, true), innerB = pt(q, z, true);
      mesh('ivory', [...outerA, ...outerB, ...innerB, ...innerA], Array.from({ length: 4 }, () => [0, 0, s]).flat(),
        [0, 0, 1, 0, 1, 1, 0, 1], s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]);
      mesh('wall', [cx, eave, z - s * 0.03, ...pt(a, z - s * 0.03, true), ...pt(q, z - s * 0.03, true)],
        [0, 0, s, 0, 0, s, 0, 0, s], [0.5, 0, a / Math.PI, Math.sin(a), q / Math.PI, Math.sin(q)],
        s > 0 ? [0, 1, 2] : [0, 2, 1]);
    }
    for (const z of [-4.12, -2.49, -0.86, 0.77, 2.40, 4.03]) {
      const lift = p => [p[0], Math.min(4.73, p[1] + 0.012), p[2]];
      mesh('rib', [...lift(pt(a, z - 0.015)), ...lift(pt(q, z - 0.015)), ...lift(pt(q, z + 0.015)), ...lift(pt(a, z + 0.015))],
        [...n(a), ...n(q), ...n(q), ...n(a)], [0, 0, 1, 0, 1, 1, 0, 1], [0, 1, 2, 0, 2, 3]);
    }
  }
}

function plant(x, z, floor = 0.16) {
  tube('coral', x, floor + 0.14, z, 0.17, 0.28);
  tube('ivory', x, floor + 0.275, z, 0.18, 0.045);
  tube('dark', x, floor + 0.30, z, 0.15, 0.012);
  b('wood', x, floor + 0.43, z, 0.025, 0.28, 0.025);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4, yy = floor + 0.47 + (i % 2) * 0.10;
    const p = b(i % 2 ? 'sage' : 'leaf', x + Math.cos(a) * 0.085, yy, z + Math.sin(a) * 0.085, 0.22, 0.065, 0.12);
    transform(p, { rotY: i * 72, rotZ: i % 2 ? -24 : 24, about: [x, yy, z] });
  }
}

function trainer() {
  const x = -3.38, z = 1.64;
  const first = allParts().length;
  // Small maintenance trainer: supported undercarriage, chocks and stopped prop.
  b('steel', x, 0.50, z + 0.35, 1.02, 0.055, 0.055);
  for (const dx of [-0.46, 0.46]) {
    tube('dark', x + dx, 0.32, z + 0.35, 0.16, 0.11, 'x', 10);
    tube('steel', x + dx * 1.015, 0.32, z + 0.35, 0.07, 0.12, 'x', 8);
    const leg = b('steel', x + dx * 0.67, 0.61, z + 0.35, 0.045, 0.52, 0.045);
    transform(leg, { rotZ: dx < 0 ? -30 : 30, about: [x + dx * 0.67, 0.61, z + 0.35] });
    b('butter', x + dx, 0.20, z + 0.54, 0.25, 0.08, 0.13);
  }
  tube('dark', x, 0.265, z - 1.05, 0.105, 0.07, 'x', 8);
  b('steel', x, 0.47, z - 1.05, 0.04, 0.30, 0.04);
  soft('coral', x, 0.85, z, 0.54, 0.44, 2.57, 0.17);
  soft('butter', x, 0.89, z + 0.20, 3.60, 0.075, 0.59, 0.035);
  soft('butter', x, 0.93, z - 1.08, 1.22, 0.06, 0.39, 0.025);
  b('coral', x, 1.14, z - 1.08, 0.08, 0.53, 0.40);
  b('ivory', x, 1.345, z - 1.08, 0.085, 0.07, 0.34);
  soft('sky', x, 1.15, z + 0.09, 0.43, 0.30, 0.66, 0.08);
  b('ivory', x, 1.30, z + 0.05, 0.035, 0.025, 0.57);
  b('ivory', x, 1.16, z + 0.424, 0.43, 0.035, 0.025);
  for (const dx of [-1.63, 1.63]) b('coral', x + dx, 0.933, z + 0.20, 0.14, 0.012, 0.54);
  tube('ivory', x, 0.85, z + 1.32, 0.22, 0.19, 'z', 10);
  tube('brass', x, 0.85, z + 1.44, 0.075, 0.10, 'z', 8);
  const prop = soft('navy', x, 0.85, z + 1.49, 0.88, 0.055, 0.035, 0.015);
  transform(prop, { rotZ: -14, about: [x, 0.85, z + 1.49] });
  stamp('plane', x + 0.91, 0.935, z + 0.20, 0.65, 0.15, 'up');
  // A little more wingspan reads clearly from the street and still clears the
  // original bay posts. Scale from the floor so the tyres and chocks stay seated.
  for (const part of allParts().slice(first)) {
    const origin = [x, 0.16, z];
    part.positions = part.positions.map((v, i) => origin[i % 3] + (v - origin[i % 3]) * 1.12);
    part.box.min = part.box.min.map((v, k) => origin[k] + (v - origin[k]) * 1.12);
    part.box.max = part.box.max.map((v, k) => origin[k] + (v - origin[k]) * 1.12);
  }
}

async function artwork(glass) {
  const col = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
  const font = 'font-family="WenQuanYi Zen Hei, sans-serif"';
  const text = (x, y, size, value, fill = col.navy) => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle">${value}</text>`;
  const pane = (x, contents) => `<g transform="translate(${x} 0)"><image href="data:${glass.mime};base64,${glass.data.toString('base64')}" width="128" height="104"/><rect x="10" y="12" width="108" height="84" fill="${col.cream}"/><rect x="12" y="77" width="104" height="11" fill="${css(WOODS.oak.base)}"/>${contents}<path d="M7 56 56 7h15L7 71m58 33 56-48v14l-42 34" fill="${col.ivory}" opacity=".30"/></g>`;
  const atlas = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" ${font}>
    <rect width="256" height="256" fill="${col.ivory}"/>
    ${pane(0, `<rect x="18" y="20" width="92" height="43" fill="${col.teal}"/><path d="M30 32v20m18-20v13m18-13v20m18-20v13m18-13v20" stroke="${col.ivory}" stroke-width="4"/><rect x="20" y="65" width="25" height="11" rx="2" fill="${col.clay}"/><path d="m56 69 21-10 24 12-24-5Z" fill="${col.navy}"/><path d="M23 89v9m79-9v9" stroke="${col.navy}" stroke-width="4"/>`)}
    ${pane(128, `<rect x="18" y="21" width="51" height="38" fill="${col.sky}"/><path d="m24 45 35-8-18-5 3 20" fill="none" stroke="${col.navy}" stroke-width="2"/><rect x="79" y="18" width="27" height="46" fill="${col.sand}"/><path d="M81 32h23M81 48h23" stroke="${col.ivory}" stroke-width="3"/><rect x="78" y="36" width="6" height="10" fill="${col.teal}"/><rect x="87" y="34" width="5" height="12" fill="${col.clay}"/><rect x="95" y="37" width="6" height="9" fill="${col.butter}"/><rect x="37" y="62" width="31" height="15" rx="2" fill="${col.navy}"/><path d="M50 77v5m-9 0h19" stroke="${col.navy}" stroke-width="3"/>`)}
    <rect x="0" y="108" width="126" height="44" rx="4" fill="${col.navy}"/>${text(63, 127, 16, '안전제일', col.ivory)}${text(63, 144, 10, '정비 중 · 천천히', col.butter)}
    <rect x="130" y="108" width="126" height="44" rx="4" fill="${col.teal}"/>${text(193, 127, 16, '항공정비 접수', col.ivory)}${text(193, 144, 10, 'B동 사무실 →', col.ivory)}
    <rect x="0" y="156" width="64" height="34" rx="4" fill="${col.navy}"/>${text(32, 180, 23, '11-2', col.ivory)}
    <rect x="68" y="156" width="82" height="34" rx="4" fill="${col.ivory}" stroke="${col.teal}" stroke-width="3"/>${text(109, 180, 20, '접수중', col.teal)}
    <rect x="154" y="156" width="102" height="34" rx="4" fill="${col.butter}"/>${text(205, 180, 20, 'B · 정비동')}
    <rect x="0" y="194" width="64" height="26" fill="${col.teal}"/>${text(32, 212, 13, '재활용', col.ivory)}
    <rect x="68" y="194" width="64" height="26" fill="${col.navy}"/>${text(100, 212, 13, '일반쓰레기', col.ivory)}
    <rect x="136" y="194" width="120" height="62" rx="3" fill="${col.ivory}" stroke="${col.teal}" stroke-width="3"/>${text(196, 213, 13, '오늘의 정비')}${text(196, 232, 11, '기체 점검 · 안전 교육')}${text(196, 248, 11, '09:00 — 18:00')}
    <rect x="0" y="226" width="128" height="30" fill="${col.butter}"/>${text(64, 248, 20, 'TG · 11')}
  </svg>`, 256, 256);
  const sign = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128" ${font}>
    <rect width="512" height="128" rx="9" fill="${col.teal}"/><rect x="5" y="5" width="502" height="118" rx="7" fill="none" stroke="${col.ivory}" stroke-width="3"/>
    <circle cx="58" cy="64" r="40" fill="${col.ivory}"/><path d="M54 31h9l3 26 25 13v8L65 69l-2 20 11 7v5l-16-5-16 5v-5l11-7-2-20-25 9v-8l25-13Z" fill="${col.navy}"/>
    ${text(299, 63, 48, '항공기 격납고', col.ivory)}${text(299, 99, 22, 'B동 · 우리동네 항공정비', col.cream)}
  </svg>`, 512, 128);
  return { atlas, sign };
}

export default async function make(row) {
  const { x: ex, z: ez, nx, nz } = row.entrance;
  if (Math.abs(ex - 5.282) > 0.00001 || Math.abs(ez - 3.16924) > 0.00001 || nx !== 0 || nz !== 1)
    throw new Error('This hangar must retain its right-hand +z office entrance.');
  const glass = await glassTexture({ tint: mix(P.sky, P.teal, 0.12), curtain: P.ivory, size: 128, seed: 111111 });
  const art = await artwork(glass);
  const textures = [
    await plasterTexture(C.wall, { size: 256, seed: 91111 }),
    await metalTexture(C.roof, { size: 128, seed: 61111 }),
    await concreteTexture(C.paving, { size: 128, joint: 0.75, seed: 121111 }),
    glass, art.atlas, art.sign,
  ];
  const materials = [
    { name: 'Warm ivory rendered hangar walls', texture: 0 },
    { name: 'Muted slate teal standing seam roof', texture: 1 },
    { name: 'Speckled concrete apron and sills', texture: 2 },
    { name: 'Opaque sky reflected glazing', texture: 3 },
    { name: 'Korean labels and glazed workshop rooms', texture: 4 },
    { name: 'Korean aircraft hangar signboard', texture: 5 },
    ...[
      ['Ivory steel frames', P.ivory], ['Navy equipment and flashings', P.navy],
      ['Teal painted joinery', P.teal], ['Mint steel cabinets', P.mint],
      ['Soft coral trainer and terracotta', C.coral], ['Butter yellow safety and wings', P.butter],
      ['Galvanised metal', P.steel], ['Charcoal recesses and tyres', P.charcoal],
      ['Oak worktops and waiting bench', WOODS.oak.base], ['Sage leaves', P.sage],
      ['Deep sage leaves', C.leaf], ['Brass handles and hardware', P.brass],
      ['Blue roof seams', C.roofRib], ['Opaque cockpit blue', P.sky],
      ['Porcelain lamps', P.white],
    ].map(([name, color]) => ({ name, color: linear(color) })),
  ];

  // Source footprint is a main shed plus the narrower, set-back right wing.
  b('paving', -0.7, 0.08, -0.045, 10.94, 0.16, 8.30, { uv: 1.5, res: 1.8 });
  b('paving', -0.7, 0.08, 4.15, 10.94, 0.16, 0.2613, { uv: 1.5 });
  b('paving', ex, 0.08, -0.045, 1.90, 0.16, 6.55, { uv: 1.5 });
  b('paving', ex, 0.065, 3.63, 1.90, 0.13, 1.12, { uv: 1.5 });
  b('paving', ex, 0.065, -3.67, 1.90, 0.13, 0.90, { uv: 1.5 });
  const mainBack = -4.14565, mainFront = 4.04065;
  b('wall', -6.002, 1.995, -0.045, 0.16, 3.67, 8.1713, { uv: 1.7, res: 1.8 });
  b('wall', 4.602, 1.995, -0.045, 0.16, 3.67, 8.1713, { uv: 1.7, res: 1.8 });
  b('wall', -0.7, 1.995, mainBack + 0.075, 10.764, 3.67, 0.15, { uv: 1.7, res: 1.8 });
  // The shallow vault overhangs the walls; these closure boards meet its inner
  // skin and prevent a daylight gap under the long eaves.
  for (const x of [-6.002, 4.602]) b('wall', x, 3.91, -0.045, 0.16, 0.18, 8.1713, { uv: 1.7 });
  for (const x of [-6.092, 4.692]) {
    b('coral', x, 0.32, -0.045, 0.045, 0.32, 8.14);
    b('ivory', x, 0.51, -0.045, 0.055, 0.055, 8.14);
  }
  b('coral', -0.7, 0.32, mainBack - 0.015, 10.78, 0.32, 0.045);
  b('ivory', -0.7, 0.51, mainBack - 0.025, 10.80, 0.055, 0.06);
  barrelRoof();

  // The broad original opening stays open, divided by its slim central post.
  for (const x of [-6.07, -0.7, 4.67]) {
    b('ivory', x, 1.995, mainFront - 0.045, 0.15, 3.67, 0.20);
    b('navy', x, 0.32, mainFront + 0.025, 0.19, 0.32, 0.10);
    b('butter', x, 0.52, mainFront + 0.034, 0.17, 0.10, 0.12);
  }
  b('wall', -0.7, 3.635, mainFront - 0.035, 10.77, 0.39, 0.18, { uv: 1.6 });
  for (const y of [3.46, 3.60, 3.74]) b('navy', -0.7, y, mainFront + 0.071, 10.43, 0.045, 0.065);
  b('ivory', -0.7, 3.375, mainFront + 0.015, 10.76, 0.10, 0.20);
  // Roof trusses, interior pilasters, suspended strip lights and bay floor lines.
  for (const z of [-2.80, 0.05, 2.90]) {
    for (const x of [-5.86, 4.46]) b('ivory', x, 1.99, z, 0.12, 3.65, 0.13);
    b('ivory', -0.7, 3.37, z, 10.36, 0.12, 0.12);
  }
  for (const x of [-3.39, 1.99]) {
    for (const dx of [-0.46, 0.46]) b('steel', x + dx, 3.15, 1.22, 0.025, 0.34, 0.025);
    soft('navy', x, 2.985, 1.22, 1.20, 0.075, 0.16, 0.015);
    b('white', x, 2.943, 1.22, 1.06, 0.018, 0.12);
    b('butter', x, 0.168, -0.08, 0.055, 0.014, 7.80);
    for (const z of [3.67, 3.87]) b('butter', x, 0.17, z, 4.85, 0.014, 0.045);
  }
  soft('navy', -0.7, 4.01, 4.20665, 3.90, 0.73, 0.14, 0.035);
  decal(M.sign, -0.7, 4.01, 4.28065, 3.77, 0.64, '+z');
  // Two tiny floodlights are attached to the fascia rather than hovering.
  for (const x of [-3.18, 1.78]) {
    b('steel', x, 3.94, 4.13, 0.08, 0.22, 0.11);
    soft('navy', x, 3.98, 4.19, 0.32, 0.14, 0.15, 0.02);
    b('white', x, 3.97, 4.268, 0.24, 0.075, 0.012);
  }

  // Rear windows and the long left wall give the working shed a finished back.
  const back = facade('-z', mainBack);
  for (const x of [-3.45, 0.1, 2.65]) windowAt(back, -x, 2.35, 1.65, 0.82, 'workshop');
  const left = facade('-x', -6.082);
  for (const z of [-2.60, 0, 2.50]) windowAt(left, z, 2.22, 1.55, 0.92);
  for (const x of [-4.85, -0.7, 3.45]) b('ivory', x, 1.99, mainBack - 0.04, 0.09, 3.65, 0.07);

  // Original low office extension, with a recessed front door at (ex, ez).
  const af = ez - 0.055, ab = -3.18424;
  b('wall', ex, 1.28, -0.045, 1.55, 2.24, 6.27848, { uv: 1.3 });
  b('coral', ex, 0.31, -0.045, 1.59, 0.30, 6.31);
  b('ivory', ex, 0.50, -0.045, 1.63, 0.06, 6.33);
  b('roof', ex, 2.48, -0.045, 1.80, 0.13, 6.52848, { uv: 1.3 });
  for (const x of [4.382, 6.182]) b('ivory', x, 2.52, -0.045, 0.10, 0.28, 6.52848);
  for (const z of [-3.30924, 3.21924]) b('ivory', ex, 2.52, z, 1.80, 0.28, 0.10);
  for (const z of [-2.80, -0.80, 1.25, 2.80]) b('ivory', 6.07, 1.44, z, 0.055, 1.80, 0.055);
  const officeSide = facade('+x', 6.057), officeBack = facade('-z', ab);
  for (const z of [-1.70, 1.61]) windowAt(officeSide, -z, 1.36, 0.79, 0.90, z < 0 ? 'workshop' : 'office');
  for (const x of [4.93, 5.63]) windowAt(officeBack, -x, 1.36, 0.40, 0.78, 'office');
  b('navy', ex, 1.22, ez - 0.045, 1.01, 2.12, 0.09);
  soft('teal', ex, 1.22, ez - 0.015, 0.88, 1.99, 0.06, 0.025);
  decal(M.glass, ex, 1.43, ez + 0.016, 0.70, 1.27, '+z');
  stamp('office', ex, 1.43, ez + 0.018, 0.69, 1.25);
  for (const x of [ex - 0.47, ex + 0.47]) b('ivory', x, 1.23, ez - 0.012, 0.055, 2.13, 0.09);
  b('ivory', ex, 2.29, ez - 0.012, 1.0, 0.055, 0.09);
  b('steel', ex, 1.05, ez + 0.049, 0.61, 0.035, 0.05);
  b('brass', ex + 0.28, 1.16, ez + 0.062, 0.035, 0.28, 0.04);
  stamp('open', ex - 0.04, 1.77, ez + 0.026, 0.42, 0.17);
  b('paving', ex, 0.10, ez + 0.25, 1.16, 0.20, 0.56);
  b('paving', ex, 0.205, ez + 0.13, 1.03, 0.09, 0.29);
  b('ivory', ex, 0.254, ez + 0.18, 0.99, 0.014, 0.07);
  // Mint rain canopy, striped valance, visible brackets and warm door lamp.
  soft('teal', ex, 2.36, ez + 0.16, 1.25, 0.10, 0.61, 0.025);
  for (let i = 0; i < 7; i++) b(i % 2 ? 'ivory' : 'mint', ex - 0.54 + i * 0.18, 2.295, ez + 0.45, 0.18, 0.09, 0.045);
  for (const dx of [-0.48, 0.48]) {
    const brace = b('steel', ex + dx, 2.20, ez + 0.10, 0.035, 0.27, 0.035);
    transform(brace, { rotX: -42, about: [ex + dx, 2.20, ez + 0.10] });
  }
  b('navy', ex + 0.62, 2.02, ez - 0.005, 0.18, 0.25, 0.13);
  b('butter', ex + 0.62, 2.02, ez + 0.065, 0.12, 0.16, 0.018);
  b('navy', ex + 0.61, 1.65, ez - 0.035, 0.29, 0.17, 0.09);
  stamp('number', ex + 0.61, 1.65, ez + 0.012, 0.27, 0.145);
  b('navy', ex, 2.59, 3.232, 1.38, 0.30, 0.07);
  stamp('service', ex, 2.59, 3.272, 1.32, 0.26);

  // Working interior: an oak workbench, tool board, drawers, bottles and trolley.
  b('mint', 2.55, 0.65, -2.85, 2.15, 0.98, 0.64);
  b('wood', 2.55, 1.17, -2.85, 2.25, 0.08, 0.74);
  b('teal', 2.55, 1.87, -3.97, 2.38, 1.02, 0.07);
  for (let i = 0; i < 6; i++) {
    const x = 1.66 + i * 0.35;
    b('steel', x, 1.92, -3.916, 0.055, 0.34 + (i % 2) * 0.08, 0.035);
    b('butter', x, 2.13, -3.901, 0.11, 0.08, 0.035);
  }
  for (const x of [1.92, 2.55, 3.18]) {
    b('ivory', x, 0.70, -2.518, 0.58, 0.70, 0.025);
    b('steel', x, 0.93, -2.496, 0.26, 0.035, 0.025);
  }
  for (const [x, m] of [[1.88, 'coral'], [2.38, 'butter'], [3.16, 'sky']]) {
    b(m, x, 1.31, -2.83, 0.27, 0.20, 0.29);
  }
  soft('teal', 2.93, 0.65, 2.47, 0.95, 0.74, 0.57, 0.03);
  b('wood', 2.93, 1.045, 2.47, 1.01, 0.055, 0.61);
  for (const y of [0.47, 0.67, 0.87]) {
    b('mint', 2.93, y, 2.763, 0.84, 0.16, 0.025);
    b('steel', 2.93, y + 0.025, 2.783, 0.37, 0.025, 0.02);
  }
  for (const x of [2.57, 3.29]) tube('dark', x, 0.235, 2.47, 0.075, 0.44, 'z', 8);
  b('brass', 3.0, 1.10, 2.46, 0.32, 0.055, 0.08);
  b('navy', 1.87, 2.54, -3.944, 1.49, 0.56, 0.104);
  stamp('safety', 1.87, 2.54, -3.89, 1.43, 0.50);
  b('navy', 4.515, 1.72, 3.37, 0.04, 0.56, 0.62);
  stamp('notice', 4.493, 1.72, 3.37, 0.56, 0.50, '-x');
  b('navy', 1.95, 3.11, mainFront + 0.085, 1.20, 0.35, 0.055);
  for (const x of [1.51, 2.39]) b('steel', x, 3.295, mainFront + 0.055, 0.035, 0.14, 0.045);
  stamp('bay', 1.95, 3.11, mainFront + 0.119, 1.13, 0.30);
  trainer();

  // Connected gutters and rainwater pipes wrap the original shed and annex.
  for (const x of [-6.13, 4.73]) {
    tube('steel', x, 3.78, -0.045, 0.046, 8.30, 'z', 8);
    tube('steel', x, 1.97, -3.91, 0.035, 3.54, 'y', 8);
    for (const y of [0.65, 2.0, 3.35]) b('ivory', x, y, -3.91, 0.10, 0.045, 0.10);
    tube('steel', x, 0.20, -3.98, 0.035, 0.18, 'z', 8);
  }
  tube('steel', 6.13, 1.41, -2.91, 0.031, 2.44, 'y', 8);
  for (const y of [0.54, 1.56, 2.44]) b('ivory', 6.13, y, -2.91, 0.085, 0.04, 0.10);
  tube('steel', 6.13, 2.63, -2.94, 0.031, 0.16, 'z', 8);
  // Low roof vents stay well below the barrel crest and sit on visible collars.
  for (const z of [-1.55, 0.76]) {
    b('steel', 5.29, 2.565, z, 0.48, 0.05, 0.45);
    tube('steel', 5.29, 2.72, z, 0.115, 0.28, 'y', 10);
    tube('navy', 5.29, 2.88, z, 0.19, 0.055, 'y', 10);
    tube('ivory', 5.29, 2.919, z, 0.21, 0.025, 'y', 10);
  }
  // Rear-mounted condenser with bracket feet, fan grille and connected conduit.
  for (const x of [5.03, 5.66]) b('steel', x, 0.50, -3.37, 0.055, 0.10, 0.44);
  soft('ivory', 5.34, 0.83, -3.41, 0.92, 0.56, 0.38, 0.03);
  tube('navy', 5.15, 0.83, -3.611, 0.185, 0.022, 'z', 10);
  tube('steel', 5.15, 0.83, -3.629, 0.065, 0.018, 'z', 8);
  for (const x of [5.03, 5.15, 5.27]) b('steel', x, 0.83, -3.642, 0.018, 0.31, 0.018);
  for (const y of [0.72, 0.83, 0.94]) b('steel', 5.58, y, -3.608, 0.21, 0.022, 0.02);
  b('ivory', 5.91, 1.04, -3.24, 0.045, 1.04, 0.07);

  // A compact oak bench sits beside the door, leaving its approach clear.
  for (const x of [5.87, 6.13]) for (const z of [3.33, 3.98]) b('navy', x, 0.35, z, 0.045, 0.44, 0.045);
  for (const x of [5.87, 6.0, 6.13]) b('wood', x, 0.59, 3.655, 0.105, 0.055, 0.88);
  for (const z of [3.33, 3.98]) b('navy', 5.82, 0.80, z, 0.045, 0.56, 0.045);
  for (const y of [0.79, 0.97]) b('wood', 5.82, y, 3.655, 0.045, 0.12, 0.88);
  for (const [x, color, label] of [[4.78, 'teal', 'recycling'], [5.25, 'navy', 'waste']]) {
    soft(color, x, 0.44, -3.83, 0.36, 0.62, 0.36, 0.03);
    b('ivory', x, 0.77, -3.83, 0.38, 0.055, 0.38);
    b('dark', x, 0.65, -4.016, 0.22, 0.055, 0.012);
    stamp(label, x, 0.47, -4.019, 0.27, 0.11, '-z');
  }
  plant(-5.73, 3.56);
  plant(5.87, -3.77, 0.13);

  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Hangar exceeds 10,000 point budget: ${points}`);
  console.log(`Hangar geometry: ${points} points; personnel door (${ex}, ${ez}) facing +z`);
  return { materials, textures, bake: { rays: 48, far: 1.0, strength: 0.36 } };
}

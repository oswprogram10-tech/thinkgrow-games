// A small Korean agricultural supply shop. Preserve the original single storey,
// low hipped roof, central entrance, two shop windows and full-width green canopy.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, roofTexture, brickTexture,
  woodTexture, glassTexture, drawing,
} from '../../style.mjs';

const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const text = (x, y, value, size, color = P.charcoal, extra = '') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${hex(color)}" ${extra}>${value}</text>`;
const rect = (x, y, w, h, color, r = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${hex(color)}"/>`;
const soft = { seg: 1, res: 10 };

// All small graphics share a 256 px atlas. The shop glass is opaque glassTexture,
// with shelves painted over its lower half; the reflection continues over goods.
async function makeAtlas() {
  const g = await glassTexture({ tint: P.sky, curtain: P.ivory, seed: 222, size: 128 });
  const image = `data:${g.mime};base64,${g.data.toString('base64')}`;
  const regions = {
    seeds: [0, 0, 128, 112], tools: [128, 0, 128, 112],
    glass: [0, 112, 64, 96], open: [64, 112, 96, 40],
    sack: [160, 112, 96, 48], number: [64, 160, 64, 32],
    fan: [128, 160, 64, 64], notice: [192, 160, 64, 96],
    seedlings: [0, 208, 96, 48], storage: [96, 224, 96, 32],
  };
  const glass = (x, y, w, h) => `<image href="${image}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`;
  const sprout = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M0 8V-9" stroke="${hex(P.teal)}" stroke-width="3"/><ellipse cx="-5" cy="-8" rx="7" ry="3.5" transform="rotate(28 -5 -8)" fill="${hex(P.sage)}"/><ellipse cx="5" cy="-13" rx="7" ry="3.5" transform="rotate(-30 5 -13)" fill="${hex(P.teal)}"/></g>`;
  let svg = rect(0, 0, 256, 256, P.ivory);
  svg += glass(0, 0, 128, 112) + glass(128, 0, 128, 112) + glass(0, 112, 64, 96);
  // Seed packets and small pots, visible behind the left window.
  svg += rect(10, 34, 108, 68, P.cream, 2);
  for (let row = 0; row < 2; row++) for (let i = 0; i < 5; i++) {
    const x = 16 + i * 20, y = 40 + row * 27;
    svg += rect(x, y, 14, 22, [P.butter, P.peach, P.mint, P.ivory, P.sand][i], 1);
    svg += sprout(x + 7, y + 14, 0.43) + rect(x + 3, y + 17, 8, 2, P.teal);
  }
  svg += rect(10, 63, 108, 3, WOODS.oak.base) + rect(10, 92, 108, 4, WOODS.oak.base);
  svg += text(64, 25, '씨앗 · 모종', 13, P.charcoal);
  // Tools and watering cans in the other display window.
  svg += rect(138, 34, 108, 68, P.cream, 2);
  for (let i = 0; i < 4; i++) {
    const x = 150 + i * 25;
    svg += `<path d="M${x} 43V75" stroke="${hex(WOODS.oak.base)}" stroke-width="3"/>`;
    svg += i % 2 ? `<path d="M${x - 6} 72H${x + 6}V81H${x - 6}Z" fill="${hex(P.steel)}"/>` : `<path d="M${x - 7} 73H${x + 7}M${x - 6} 73V81M${x} 73V81M${x + 6} 73V81" fill="none" stroke="${hex(P.charcoal)}" stroke-width="2"/>`;
  }
  svg += rect(138, 83, 108, 3, WOODS.oak.base);
  for (let i = 0; i < 3; i++) {
    svg += rect(149 + i * 30, 88, 17, 15, [P.teal, P.butter, P.peach][i], 3);
    svg += `<path d="M${166 + i * 30} 96l7 -4" stroke="${hex(P.teal)}" stroke-width="3"/>`;
  }
  svg += text(192, 25, '원예도구', 13, P.charcoal);
  for (const x of [0, 128]) svg += `<path d="M${x + 15} 15L${x + 108} 103M${x + 36} 10L${x + 119} 89" stroke="${hex(P.white)}" stroke-width="6" opacity=".20"/>`;
  svg += rect(64, 112, 96, 40, P.ivory, 3) + text(112, 138, '영업중', 24, P.teal);
  svg += rect(160, 112, 96, 48, P.ivory, 3) + text(208, 134, '텃밭흙', 20, P.teal) + text(208, 151, '20 L', 12, P.charcoal);
  svg += rect(64, 160, 64, 32, P.navy, 3) + text(96, 183, '22-1', 22, P.ivory);
  svg += rect(128, 160, 64, 64, P.steel, 4);
  svg += `<circle cx="160" cy="192" r="27" fill="${hex(P.warmGrey)}"/>`;
  for (let i = 0; i < 5; i++) svg += `<ellipse cx="160" cy="182" rx="6" ry="13" transform="rotate(${i * 72} 160 192)" fill="${hex(P.charcoal)}"/>`;
  for (const r of [12, 19, 26]) svg += `<circle cx="160" cy="192" r="${r}" fill="none" stroke="${hex(P.steel)}" stroke-width="1.5"/>`;
  svg += `<circle cx="160" cy="192" r="5" fill="${hex(P.steel)}"/>`;
  svg += rect(192, 160, 64, 96, P.sage, 3) + rect(196, 164, 56, 88, P.ivory, 2);
  svg += text(224, 183, '봄 모종', 14, P.teal) + sprout(224, 215, 1.3) + text(224, 243, '텃밭 상담', 11);
  svg += rect(0, 208, 96, 48, P.cream, 2) + text(48, 233, '모종', 22, P.teal) + text(48, 250, '건강한 새싹', 10);
  svg += rect(96, 224, 96, 32, P.teal, 2) + text(144, 247, '창고', 22, P.ivory);
  return { texture: await drawing(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="256" height="256">${svg}</svg>`, 256, 256), regions };
}

// A hipped roof needs trapezoids; keep all four slopes in one convex part so
// the kit's bounding-box shade bake does not shadow one slope with another.
function hipRoof(material, w, d, eaveY, ridgeY, ridgeHalf) {
  const p = { material, positions: [], normals: [], uvs: [], indices: [] };
  const corners = [[-w / 2, eaveY, d / 2], [w / 2, eaveY, d / 2], [w / 2, eaveY, -d / 2], [-w / 2, eaveY, -d / 2]];
  const left = [-ridgeHalf, ridgeY, 0], right = [ridgeHalf, ridgeY, 0];
  const faces = [[corners[0], corners[1], right, left], [corners[1], corners[2], right], [corners[2], corners[3], left, right], [corners[3], corners[0], left]];
  for (let fi = 0; fi < faces.length; fi++) {
    const f = faces[fi], base = p.positions.length / 3;
    const a = f[1].map((v, i) => v - f[0][i]), b = f[2].map((v, i) => v - f[0][i]);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const len = Math.hypot(...n);
    for (const v of f) {
      p.positions.push(...v); p.normals.push(...n.map((q) => q / len));
      p.uvs.push((fi % 2 ? v[2] : v[0]) / 1.7, (ridgeY - v[1]) / 0.29);
    }
    for (let i = 1; i < f.length - 1; i++) p.indices.push(base, base + i, base + i + 1);
  }
  p.box = { min: [-w / 2, eaveY, -d / 2], max: [w / 2, ridgeY, d / 2] };
  allParts().push(p);
}

function atlasDecal(material, regions, key, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, sw, sh] = regions[key];
  p.uvs = p.uvs.map((q, i) => (i % 2 ? v + q * sh : u + q * sw) / 256);
  return p;
}

// A low-poly hose loop in the yz plane. A flat printed circle would disappear
// from oblique street views, so the hose has a small, solid circular section.
function hoseLoop(material, cx, cy, cz, radius, tube = 0.014) {
  const p = { material, positions: [], normals: [], uvs: [], indices: [] }, segments = 16, sides = 4;
  for (let j = 0; j <= sides; j++) for (let i = 0; i <= segments; i++) {
    const a = i / segments * Math.PI * 2, b = j / sides * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    p.positions.push(cx + tube * sb, cy + (radius + tube * cb) * c, cz + (radius + tube * cb) * s);
    p.normals.push(sb, cb * c, cb * s); p.uvs.push(i / segments, j / sides);
  }
  for (let j = 0; j < sides; j++) for (let i = 0; i < segments; i++) {
    const k = j * (segments + 1) + i;
    p.indices.push(k, k + 1, k + segments + 2, k, k + segments + 2, k + segments + 1);
  }
  p.box = { min: [cx - tube, cy - radius - tube, cz - radius - tube], max: [cx + tube, cy + radius + tube, cz + radius + tube] };
  allParts().push(p);
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row, atlas = await makeAtlas();
  const materials = [], textures = [], M = {};
  const color = (name, c) => { M[name] = materials.length; materials.push({ name, color: [...c.map((v) => v / 255), 1] }); };
  const textured = (name, tex) => { M[name] = materials.length; materials.push({ name, texture: textures.length }); textures.push(tex); };
  textured('Cream lime render', await plasterTexture(P.cream, { seed: 221, size: 256 }));
  M.wall = M['Cream lime render'];
  textured('Slate hipped roof', await roofTexture(P.navy, { rows: 7, seed: 222, size: 256 })); M.roof = M['Slate hipped roof'];
  textured('Low warm brick plinth', await brickTexture(P.clay, { rows: 6, mortar: P.sand, seed: 223, size: 256 })); M.brick = M['Low warm brick plinth'];
  textured('Oak crates and tool handles', await woodTexture('oak', { seed: 224, size: 128, marks: false })); M.wood = M['Oak crates and tool handles'];
  const sign = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="104">${rect(0, 0, 512, 104, P.teal, 5)}<rect x="5" y="5" width="502" height="94" rx="4" fill="none" stroke="${hex(P.ivory)}" stroke-width="3"/><path d="M40 70V31M40 48C17 45 15 27 19 25C36 24 44 38 40 48M40 39C41 19 60 16 64 19C66 32 54 41 40 39" fill="${hex(P.butter)}" stroke="${hex(P.butter)}" stroke-width="3"/>${text(291, 59, '농자재 판매점', 48, P.ivory, 'font-weight="bold"')}${text(291, 86, '씨앗 · 모종 · 비료 · 원예도구', 18, P.ivory)}</svg>`;
  textured('Korean agricultural supply sign', await drawing(sign, 512, 104)); M.sign = M['Korean agricultural supply sign'];
  textured('Glass merchandise and neighbourhood labels', atlas.texture); M.atlas = M['Glass merchandise and neighbourhood labels'];
  for (const [name, c] of Object.entries({ ivory: P.ivory, teal: P.teal, sage: P.sage, mint: P.mint, butter: P.butter, clay: P.clay, peach: P.peach, navy: P.navy, charcoal: P.charcoal, steel: P.steel, grey: P.warmGrey, sand: P.sand, brass: P.brass, soil: WOODS.walnut.base })) color(name, c);
  const B = (m, x, y, z, w, h, d, opt) => box(M[m], x, y, z, w, h, d, opt);
  const R = (m, x, y, z, w, h, d, r = 0.02) => roundedBox(M[m], x, y, z, w, h, d, r, soft);
  const C = (m, x, y, z, r, h, opt = {}) => cylinder(M[m], x, y, z, r, h, { seg: 8, res: 10, ...opt });
  const A = (key, x, y, z, w, h, facing = '+z') => atlasDecal(M.atlas, atlas.regions, key, x, y, z, w, h, facing);
  const zf = 2.30, zb = -2.33, side = 2.43, ex = row.entrance.x, ez = row.entrance.z;

  // Foundation and a single storey: no extra wings or floors.
  B('grey', 0, 0.055, -0.015, 4.98, 0.11, 4.75);
  B('brick', 0, 0.30, -0.015, 4.88, 0.45, 4.65, { uv: 1.5 });
  B('wall', 0, 1.55, -0.015, side * 2, 2.23, zf - zb, { uv: 1.6, res: 0.72 });
  B('ivory', 0, 0.535, -0.015, 4.93, 0.065, 4.70);
  for (const sx of [-1, 1]) for (const sz of [zb + 0.055, zf - 0.055]) B('ivory', sx * (side - 0.025), 1.59, sz, 0.105, 2.10, 0.105);
  B('ivory', 0, 2.605, -0.015, 5.02, 0.105, 4.81);
  // The roof sets the exact footprint. Its ridge cap sets the catalog height.
  hipRoof(M.roof, W, D, 2.68, H - 0.030, 0.65);
  B('navy', 0, 2.66, 0, W, 0.055, D);
  R('navy', 0, H - 0.030, 0, 1.42, 0.060, 0.105, 0.023);
  // Rain gutters terminate in drainpipes, not in mid-air.
  for (const z of [-D / 2 + 0.026, D / 2 - 0.026]) B('steel', 0, 2.655, z, W - 0.08, 0.06, 0.052);
  for (const x of [-2.50, 2.50]) {
    C('steel', x, 1.33, -2.405, 0.034, 2.52);
    C('steel', x, 2.61, -2.47, 0.034, 0.16, { axis: 'z' });
    C('steel', x, 0.085, -2.46, 0.034, 0.14, { axis: 'z' });
    for (const y of [0.5, 1.55, 2.42]) B('grey', x - Math.sign(x) * 0.035, y, -2.365, 0.12, 0.034, 0.115);
  }
  // A small mushroom exhaust sits through a flashing on the rear roof slope.
  B('steel', 1.23, 3.075, -0.92, 0.31, 0.035, 0.29);
  C('steel', 1.23, 3.16, -0.92, 0.075, 0.22);
  C('navy', 1.23, 3.285, -0.92, 0.14, 0.045);

  // Recessed opaque shop windows, with painted merchandise and separate frames.
  function frontWindow(x, key) {
    const w = 1.54, h = 1.24, y = 1.36;
    B('teal', x, y, zf + 0.023, w + 0.14, h + 0.14, 0.065);
    A(key, x, y, zf + 0.060, w, h);
    for (const s of [-1, 1]) {
      B('ivory', x + s * (w / 2 + 0.022), y, zf + 0.067, 0.065, h + 0.13, 0.07);
      B('ivory', x, y + s * (h / 2 + 0.022), zf + 0.067, w + 0.11, 0.065, 0.07);
    }
    B('ivory', x, y, zf + 0.074, 0.038, h, 0.035);
    B('ivory', x, 1.69, zf + 0.075, w, 0.038, 0.035);
    R('sand', x, 0.684, zf + 0.105, w + 0.24, 0.075, 0.20, 0.018);
    // Slim shutter head with its roller lip.
    B('sage', x, 2.055, zf + 0.06, w + 0.22, 0.11, 0.13);
    B('teal', x, 2.024, zf + 0.132, w + 0.16, 0.018, 0.012);
  }
  frontWindow(-1.44, 'seeds'); frontWindow(1.44, 'tools');

  // Door leaf's outward face is exactly the supplied entrance plane (+z).
  for (const s of [-1, 1]) B('ivory', ex + s * 0.49, 1.12, ez - 0.025, 0.08, 2.03, 0.115);
  B('ivory', ex, 2.095, ez - 0.025, 1.06, 0.105, 0.115);
  B('ivory', ex, 0.15, ez - 0.025, 1.06, 0.08, 0.115);
  B('teal', ex, 1.10, ez - 0.015, 0.88, 1.93, 0.03);
  A('glass', ex, 1.335, ez + 0.015, 0.68, 1.28);
  for (const s of [-1, 1]) B('mint', ex + s * 0.36, 1.335, ez + 0.017, 0.04, 1.34, 0.04);
  B('mint', ex, 1.62, ez + 0.017, 0.72, 0.038, 0.04);
  B('mint', ex, 0.425, ez + 0.005, 0.72, 0.43, 0.025);
  B('ivory', ex, 0.67, ez + 0.021, 0.76, 0.035, 0.022);
  B('ivory', ex, 1.998, ez + 0.022, 0.76, 0.04, 0.024);
  B('brass', ex + 0.28, 1.10, ez + 0.055, 0.028, 0.30, 0.028);
  B('brass', ex + 0.23, 1.10, ez + 0.070, 0.15, 0.027, 0.027);
  for (const y of [0.99, 1.21]) B('brass', ex + 0.28, y, ez + 0.030, 0.037, 0.037, 0.075);
  A('open', ex - 0.03, 1.77, ez + 0.026, 0.40, 0.167);
  B('grey', ex, 0.045, 2.4275, 1.16, 0.09, 0.315);
  B('sand', ex, 0.115, 2.385, 1.02, 0.05, 0.23);
  B('charcoal', ex, 0.144, 2.385, 0.72, 0.009, 0.19);
  A('number', ex, 2.097, ez + 0.034, 0.21, 0.091);
  B('charcoal', 0.65, 1.99, zf + 0.055, 0.16, 0.18, 0.11);
  R('butter', 0.65, 1.99, zf + 0.12, 0.12, 0.13, 0.05, 0.018);
  B('charcoal', 0.65, 2.068, zf + 0.105, 0.20, 0.035, 0.13);

  // Shallow full-width striped canopy kept inside the catalog depth.
  for (let i = 0; i < 12; i++) {
    const x = -2.46 + (i + 0.5) * 0.41, mat = i % 2 ? 'ivory' : 'sage';
    const p = B(mat, x, 2.29, 2.40, 0.41, 0.044, 0.335);
    transform(p, { rotX: 12, about: [x, 2.29, 2.40] });
    B(mat, x, 2.19, D / 2 - 0.015, 0.41, 0.14, 0.03);
  }
  for (const x of [-2.15, 2.15]) {
    B('teal', x, 2.22, 2.34, 0.035, 0.18, 0.035);
    B('teal', x, 2.19, 2.425, 0.035, 0.035, 0.19);
  }
  // Sign is mounted just ahead of the roof, with two visible mounting feet.
  for (const x of [-1.12, 1.12]) B('teal', x, 2.59, 2.445, 0.06, 0.44, 0.08);
  R('ivory', 0, 2.80, 2.493, 3.42, 0.69, 0.13, 0.035);
  decal(M.sign, 0, 2.80, 2.562, 3.27, 0.664, '+z');
  for (const y of [2.57, 3.03]) {
    B('teal', 0, y, 2.424, 3.12, 0.035, 0.018);
    for (const x of [-1.44, 1.44]) C('steel', x, y, 2.410, 0.023, 0.018, { axis: 'z' });
  }

  // Low oak display crate replaces the original undetailed front box.
  const crateX = -1.48, crateZ = 2.428;
  B('wood', crateX, 0.12, crateZ, 1.42, 0.12, 0.28);
  for (const x of [crateX - 0.66, crateX + 0.66]) B('wood', x, 0.31, crateZ, 0.07, 0.40, 0.28);
  for (const y of [0.22, 0.36, 0.49]) B('wood', crateX, y, crateZ + 0.137, 1.42, 0.085, 0.035);
  B('soil', crateX, 0.465, crateZ, 1.23, 0.04, 0.20);
  A('seedlings', crateX, 0.35, crateZ + 0.157, 0.48, 0.24);
  for (let i = 0; i < 5; i++) {
    const x = crateX - 0.50 + i * 0.25;
    C('clay', x, 0.56, crateZ, 0.085, 0.16);
    C('soil', x, 0.645, crateZ, 0.074, 0.015);
    B('teal', x, 0.73, crateZ, 0.018, 0.17, 0.018);
    const a = B(i % 2 ? 'mint' : 'sage', x - 0.045, 0.755, crateZ, 0.16, 0.055, 0.12);
    transform(a, { rotZ: -30, about: [x - 0.045, 0.755, crateZ] });
    const b = B('teal', x + 0.045, 0.79, crateZ, 0.16, 0.05, 0.11);
    transform(b, { rotZ: 28, about: [x + 0.045, 0.79, crateZ] });
  }
  // Stacked potting mix sacks, with seams and their own product labels.
  for (let i = 0; i < 3; i++) {
    const x = 1.50 + (i % 2) * 0.10, y = 0.18 + i * 0.205;
    R(i % 2 ? 'sage' : 'sand', x, y, 2.445, 0.95 - i * 0.08, 0.205, 0.25, 0.055);
    B('ivory', x, y + 0.077, 2.576, 0.69 - i * 0.06, 0.016, 0.012);
    A('sack', x, y - 0.008, 2.574, 0.42, 0.15);
  }
  // A narrow notice board beside the entrance leaves the step clear.
  B('wood', 2.17, 0.61, 2.438, 0.32, 1.10, 0.035);
  A('notice', 2.17, 0.68, 2.459, 0.28, 0.42);
  for (const x of [2.04, 2.30]) B('wood', x, 0.28, 2.42, 0.035, 0.56, 0.035);

  // Both original side windows retained. A cheap local coordinate frame maps
  // their horizontal dimension along z, keeping every sill physically attached.
  function sideWindow(sx, z, w = 0.90, h = 1.08, y = 1.46) {
    const x = sx * (side + 0.027), f = sx > 0 ? '+x' : '-x';
    B('teal', x, y, z, 0.06, h + 0.12, w + 0.12);
    A('glass', sx * (side + 0.061), y, z, w, h, f);
    for (const s of [-1, 1]) {
      B('ivory', sx * (side + 0.075), y, z + s * (w / 2 + 0.023), 0.08, h + 0.13, 0.06);
      B('ivory', sx * (side + 0.075), y + s * (h / 2 + 0.023), z, 0.08, 0.06, w + 0.13);
    }
    B('ivory', sx * (side + 0.08), y, z, 0.045, h, 0.035);
    B('ivory', sx * (side + 0.08), y + 0.12, z, 0.045, 0.035, w);
    R('sand', sx * (side + 0.105), y - h / 2 - 0.065, z, 0.21, 0.075, w + 0.25, 0.018);
  }
  for (const sx of [-1, 1]) for (const z of [-1.28, 1.10]) sideWindow(sx, z);
  // Outdoor condenser, brackets, return lines and legible fan grille.
  R('ivory', 2.535, 0.64, -1.28, 0.22, 0.44, 0.78, 0.035);
  A('fan', 2.65, 0.64, -1.35, 0.39, 0.39, '+x');
  for (const z of [-1.57, -0.98]) {
    B('steel', 2.53, 0.389, z, 0.25, 0.045, 0.055);
    B('steel', 2.46, 0.31, z, 0.045, 0.19, 0.055);
  }
  for (let i = 0; i < 4; i++) B('grey', 2.652, 0.53 + i * 0.055, -1.03, 0.012, 0.018, 0.12);
  B('ivory', 2.482, 1.10, -0.80, 0.052, 1.02, 0.06);
  B('ivory', 2.49, 0.72, -0.91, 0.045, 0.04, 0.25);
  // A garden hose reel and a watering can make the shop's purpose readable
  // from the side as well as from the merchandise in the front windows.
  B('steel', 2.47, 0.95, 0, 0.10, 0.34, 0.13);
  C('sage', 2.535, 0.95, 0, 0.235, 0.05, { axis: 'x' });
  for (const r of [0.115, 0.16, 0.205]) hoseLoop(M.teal, 2.565, 0.95, 0, r);
  C('brass', 2.59, 0.95, 0, 0.045, 0.07, { axis: 'x' });
  C('teal', 2.59, 0.62, 0.19, 0.015, 0.55);
  C('brass', 2.59, 0.33, 0.19, 0.024, 0.075);
  C('butter', 2.55, 0.11, 0.53, 0.10, 0.22);
  C('sand', 2.55, 0.224, 0.53, 0.075, 0.014);
  hoseLoop(M.butter, 2.55, 0.25, 0.53, 0.105, 0.012);
  const spout = C('butter', 2.55, 0.16, 0.73, 0.024, 0.25, { axis: 'z' });
  transform(spout, { rotX: -28, about: [2.55, 0.16, 0.73] });
  const rose = C('brass', 2.55, 0.22, 0.842, 0.046, 0.035, { axis: 'z' });
  transform(rose, { rotX: -28, about: [2.55, 0.22, 0.842] });

  // Rear service entrance, wall-mounted tools, meter, bins and a low bench.
  B('ivory', 0, 1.05, zb - 0.024, 1.02, 2.08, 0.07);
  B('teal', 0, 1.04, zb - 0.066, 0.84, 1.96, 0.025);
  for (const x of [-0.23, 0, 0.23]) B('mint', x, 1.04, zb - 0.082, 0.025, 1.80, 0.015);
  B('brass', -0.27, 1.02, zb - 0.113, 0.032, 0.18, 0.036);
  for (const y of [0.96, 1.08]) B('brass', -0.27, y, zb - 0.0925, 0.04, 0.03, 0.065);
  A('storage', 0, 1.76, zb - 0.085, 0.42, 0.14, '-z');
  B('grey', 0, 0.045, -2.45, 1.14, 0.09, 0.27);
  B('sage', 0, 2.15, -2.445, 1.18, 0.07, 0.25);
  B('steel', 1.45, 1.78, zb - 0.06, 0.36, 0.48, 0.12);
  C('ivory', 1.45, 1.84, zb - 0.129, 0.093, 0.015, { axis: 'z' });
  B('grey', 1.45, 2.20, zb - 0.036, 0.028, 0.39, 0.028);
  B('wood', 1.52, 1.27, zb - 0.06, 1.12, 0.09, 0.07);
  for (const x of [1.08, 1.96]) B('steel', x, 1.27, zb - 0.025, 0.045, 0.05, 0.10);
  for (let i = 0; i < 3; i++) {
    const x = 1.16 + i * 0.36;
    B('wood', x, 0.84, zb - 0.11, 0.033, 0.89, 0.035);
    if (i < 2) {
      B('steel', x, 0.37, zb - 0.11, 0.18, 0.22, 0.035);
      B('steel', x, 1.32, zb - 0.10, 0.13, 0.025, 0.035);
    } else {
      B('steel', x, 0.40, zb - 0.11, 0.26, 0.035, 0.035);
      for (let j = 0; j < 4; j++) B('steel', x - 0.10 + j * 0.066, 0.345, zb - 0.11, 0.018, 0.12, 0.025);
    }
  }
  for (let i = 0; i < 2; i++) {
    const x = -1.98 + i * 0.48;
    R(i ? 'sage' : 'navy', x, 0.23, -2.43, 0.33, 0.44, 0.27, 0.035);
    R('ivory', x, 0.465, -2.43, 0.36, 0.05, 0.29, 0.015);
    B('charcoal', x, 0.49, -2.43, 0.12, 0.026, 0.055);
  }
  // Tiny slatted resting bench against the quieter left side.
  for (const z of [-0.36, 0.36]) B('teal', -2.56, 0.20, z, 0.15, 0.40, 0.055);
  for (let i = 0; i < 3; i++) B('wood', -2.49 - i * 0.067, 0.418, 0, 0.055, 0.045, 1.05);
  B('wood', -2.456, 0.67, 0, 0.035, 0.20, 1.05);
  // Compact planted tub by the rear corner, entirely inside the eaves.
  C('clay', -2.54, 0.17, 1.91, 0.12, 0.31);
  C('soil', -2.54, 0.33, 1.91, 0.105, 0.018);
  for (let i = 0; i < 3; i++) {
    B('teal', -2.54, 0.48 + i * 0.08, 1.91, 0.015, 0.29, 0.015);
    const p = B(i % 2 ? 'mint' : 'sage', -2.54, 0.53 + i * 0.09, 1.91, 0.16, 0.045, 0.11);
    transform(p, { rotY: i * 60, rotZ: 25 - i * 25, about: [-2.54, 0.53 + i * 0.09, 1.91] });
  }

  return { materials, textures, bake: { rays: 48, far: 1.05, strength: 0.46 } };
}

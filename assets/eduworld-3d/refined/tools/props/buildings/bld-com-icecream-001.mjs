// A neighbourhood gelateria: retain the mint two-storey block, low right wing,
// pink awning, two parasols and the three-scoop rooftop cone of the original.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, tileTexture, woodTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const css = (c, k = 1) => `rgb(${c.map(v => Math.round(v * k)).join(',')})`;
const soft = { seg: 1, res: 10, uv: 1 };
const tube = { seg: 8, res: 10 };

function bounds(positions) {
  return {
    min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))),
  };
}

function mesh(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

// A low-resolution turned profile, used for the waffle cone, scoops and pots.
function lathe(material, x, z, profile, segments = 12, uv = 1) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length; j++) {
    const [y, r] = profile[j], a = profile[Math.max(0, j - 1)], b = profile[Math.min(profile.length - 1, j + 1)];
    const dy = b[0] - a[0], dr = a[1] - b[1], len = Math.hypot(dy, dr) || 1;
    for (let i = 0; i <= segments; i++) {
      const angle = i / segments * Math.PI * 2, c = Math.cos(angle), s = Math.sin(angle);
      positions.push(x + c * r, y, z + s * r);
      normals.push(c * dy / len, dr / len, s * dy / len);
      uvs.push(i / segments * 2 * Math.PI * Math.max(r, 0.1) / uv, y / uv);
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + segments + 1;
    indices.push(a, b, a + 1, a + 1, b, b + 1);
  }
  return mesh(material, positions, normals, uvs, indices);
}

function scoop(material, x, y, z, r, stretch = 1) {
  const profile = [];
  for (let j = 0; j <= 7; j++) {
    const a = -Math.PI / 2 + j / 7 * Math.PI;
    profile.push([y + Math.sin(a) * r * stretch, Math.max(0.001, Math.cos(a) * r)]);
  }
  return lathe(material, x, z, profile, 12);
}

function cell(material, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing);
  const [u, v, dw, dh] = rect.map(n => n / 256);
  p.uvs = [u, v + dh, u + dw, v + dh, u + dw, v, u, v];
  return p;
}

function rod(material, a, b, width = 0.014) {
  const d = b.map((v, k) => v - a[k]), length = Math.hypot(...d);
  const part = box(material, 0, 0, 0, width, length, width);
  transform(part, { rotZ: -Math.atan2(d[0], Math.hypot(d[1], d[2])) * 180 / Math.PI });
  // This helper's rods lie in either the xy or yz plane.
  if (Math.abs(d[2]) > 0.0001) transform(part, { rotX: Math.atan2(d[2], d[1]) * 180 / Math.PI });
  return transform(part, { move: a.map((v, k) => (v + b[k]) / 2) });
}

function window(M, x, y, z, w, h, face = '+z', art = null) {
  // Local front-facing assembly; rotate the complete assembly onto other walls.
  const start = allParts().length, depth = 0.035;
  box(M.navy, 0, 0, -0.009, w + 0.09, h + 0.08, 0.025);
  decal(M.glass, 0, 0, 0.008, w, h, '+z');
  if (art) cell(M.art, art, 0, 0, 0.010, w - 0.014, h - 0.014);
  for (const s of [-1, 1]) {
    box(M.ivory, s * (w / 2 + 0.017), 0, depth, 0.045, h + 0.09, 0.055);
    box(M.ivory, 0, s * (h / 2 + 0.017), depth, w + 0.078, 0.045, 0.055);
  }
  box(M.wood, 0, -h / 2 - 0.067, 0.05, w + 0.18, 0.065, 0.16);
  if (w > 0.76) box(M.ivory, 0, 0, 0.04, 0.038, h, 0.05);
  const angle = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[face];
  for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: [x, y, z] });
}

function plant(M, x, z, scale = 1, base = 0.18) {
  lathe(M.clay, x, z, [[base, 0.10 * scale], [base + 0.21 * scale, 0.15 * scale], [base + 0.24 * scale, 0.15 * scale]], 8);
  cylinder(M.soil, x, base + 0.23 * scale, z, 0.125 * scale, 0.018, tube);
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2, r = 0.10 * scale, y = base + (0.39 + (i % 2) * 0.10) * scale;
    const lx = x + Math.cos(a) * r, lz = z + Math.sin(a) * r;
    const leaf = lathe(i % 2 ? M.sage : M.mint, lx, lz,
      [[y - 0.16 * scale, 0.002], [y - 0.04 * scale, 0.048 * scale],
        [y + 0.07 * scale, 0.034 * scale], [y + 0.16 * scale, 0.002]], 6);
    transform(leaf, { rotZ: -Math.cos(a) * 28, rotX: Math.sin(a) * 24, about: [lx, y, lz] });
    const stemY = base + 0.225 * scale;
    rod(M.sage, [x, stemY, z], [lx, y - 0.05 * scale, lz], 0.014 * scale);
  }
}

function parasol(M, x, z, canopy) {
  const floor = 0.18, tableY = 0.76, rimY = 1.71, topY = 1.99, r = 0.51;
  cylinder(M.wood, x, (floor + topY) / 2, z, 0.025, topY - floor, tube);
  cylinder(M.steel, x, floor + 0.025, z, 0.17, 0.05, tube);
  cylinder(M.wood, x, tableY, z, 0.32, 0.065, { ...tube, seg: 12 });
  cylinder(M.ivory, x, tableY + 0.035, z, 0.31, 0.008, { ...tube, seg: 12 });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, b = (i + 1) / 8 * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    const positions = [x, topY, z, x + c * r, rimY, z + s * r, x + cb * r, rimY, z + sb * r,
      x + c * r, rimY - 0.06, z + s * r, x + cb * r, rimY - 0.06, z + sb * r];
    const n = [Math.cos((a + b) / 2) * 0.45, 0.89, Math.sin((a + b) / 2) * 0.45];
    mesh(i % 2 ? M.ivory : canopy, positions, [...n, ...n, ...n, c, 0, s, cb, 0, sb],
      [0.5, 0, 0, 1, 1, 1, 0, 1, 1, 1], [0, 2, 1, 1, 2, 4, 1, 4, 3]);
  }
  cylinder(canopy, x, topY + 0.02, z, 0.035, 0.07, tube);
  // Two compact stools keep the entrance route clear.
  for (const side of [-1, 1]) {
    const sx = x + side * 0.37;
    box(M.steel, sx, 0.34, z, 0.07, 0.32, 0.07);
    cylinder(canopy, sx, 0.51, z, 0.14, 0.055, tube);
  }
}

function graphics() {
  const C = Object.fromEntries(Object.entries(P).map(([key, value]) => [key, css(value)]));
  const font = 'font-family="WenQuanYi Zen Hei"';
  const cone = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-13 2 L13 2 L0 32Z" fill="${C.clay}"/><path d="M-8 9L7 16M-5 17L4 23M8 8L-6 20" fill="none" stroke="${C.sand}" stroke-width="2"/><circle cx="-7" cy="0" r="10" fill="${C.mint}"/><circle cx="7" cy="0" r="10" fill="${C.butter}"/><circle cy="-11" r="11" fill="${C.blush}"/></g>`;
  const sign = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="104"><rect width="512" height="104" rx="12" fill="${C.ivory}"/><rect x="5" y="5" width="502" height="94" rx="10" fill="none" stroke="${C.blush}" stroke-width="5"/>${cone(57, 43, 1.05)}<text x="292" y="49" ${font} font-size="48" font-weight="bold" letter-spacing="10" text-anchor="middle" fill="${C.navy}">젤라토</text><text x="292" y="82" ${font} font-size="25" text-anchor="middle" letter-spacing="4" fill="${C.teal}">아이스크림 가게</text></svg>`;
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${C.ivory}"/>
    <g><rect width="128" height="144" fill="${C.sky}"/><rect x="7" y="24" width="114" height="112" fill="${C.cream}"/>
    <rect x="13" y="48" width="102" height="7" fill="${css(WOODS.oak.base)}"/>
    ${[22, 39, 87, 103].map((x, i) => `<path d="M${x - 5} 46L${x + 5} 46L${x} 31Z" fill="${C.clay}"/><circle cx="${x}" cy="30" r="6" fill="${[C.blush, C.butter, C.mint, C.lilac][i]}"/>`).join('')}
    <path d="M30 0V20M95 0V20" stroke="${C.navy}" stroke-width="2"/><path d="M21 24Q30 8 39 24ZM86 24Q95 8 104 24Z" fill="${C.brass}"/>
    <path d="M9 88L119 88L124 112L4 112Z" fill="${C.steel}"/><path d="M13 85L115 85L119 106L9 106Z" fill="${C.teal}"/>
    ${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${14 + i * 16}" y="90" width="13" height="12" rx="3" fill="${[C.blush, C.ivory, C.sage, C.butter, C.clay, C.lilac][i]}"/><rect x="${16 + i * 16}" y="108" width="9" height="4" fill="${C.ivory}"/>`).join('')}
    <rect x="8" y="115" width="112" height="25" fill="${C.mint}"/><path d="M10 118H119M10 129H119M35 115V140M65 115V140M95 115V140" stroke="${C.ivory}" stroke-width="2"/>
    <path d="M4 12L60 0L12 80M78 0L123 0L66 91" fill="none" stroke="${C.white}" stroke-width="5" opacity=".4"/></g>
    <g transform="translate(128)"><rect width="128" height="144" fill="${C.sky}"/><rect x="8" y="8" width="112" height="128" fill="${C.cream}"/>
    <path d="M21 0V33M95 0V33" stroke="${C.navy}" stroke-width="2"/><path d="M12 35Q21 18 30 35ZM86 35Q95 18 104 35Z" fill="${C.brass}"/>
    <rect x="18" y="46" width="32" height="34" fill="${C.blush}"/><rect x="23" y="51" width="22" height="24" fill="${C.ivory}"/>${cone(34, 58, 0.38)}
    <path d="M19 98H110V104H19Z" fill="${css(WOODS.oak.base)}"/><path d="M33 104V134M94 104V134" stroke="${C.navy}" stroke-width="4"/>
    <path d="M15 105V126H35V109M98 109V126H118V105" stroke="${C.teal}" stroke-width="6" fill="none"/>
    <path d="M48 80L63 80L57 96Z" fill="${C.clay}"/><circle cx="56" cy="78" r="8" fill="${C.blush}"/>
    <rect x="82" y="83" width="13" height="14" rx="3" fill="${C.ivory}"/><path d="M85 84L82 70" stroke="${C.clay}" stroke-width="2"/>
    <path d="M3 0L55 0L6 88M84 0L121 0L80 70" fill="none" stroke="${C.white}" stroke-width="5" opacity=".4"/></g>
    <g transform="translate(0 144)"><rect width="96" height="112" rx="4" fill="${C.navy}"/><rect x="4" y="4" width="88" height="104" rx="3" fill="none" stroke="${C.cream}" stroke-width="2"/>
    <text x="48" y="23" ${font} font-size="14" text-anchor="middle" fill="${C.ivory}">오늘의 맛</text>
    ${['딸기', '우유', '말차'].map((t, i) => `<circle cx="19" cy="${42 + i * 19}" r="6" fill="${[C.blush, C.ivory, C.sage][i]}"/><text x="38" y="${46 + i * 19}" ${font} font-size="12" fill="${C.ivory}">${t}</text>`).join('')}
    <text x="48" y="101" ${font} font-size="11" text-anchor="middle" fill="${C.butter}">한 컵 3,500</text></g>
    <g transform="translate(96 144)"><rect width="80" height="32" rx="4" fill="${C.teal}"/><text x="40" y="22" ${font} font-size="18" text-anchor="middle" fill="${C.ivory}">영업중</text></g>
    <g transform="translate(176 144)"><rect width="80" height="32" rx="4" fill="${C.navy}"/><text x="40" y="23" ${font} font-size="19" text-anchor="middle" fill="${C.ivory}">24-8</text></g>
    <g transform="translate(96 176)"><rect width="80" height="80" fill="${C.steel}"/><circle cx="40" cy="40" r="32" fill="${C.navy}"/><circle cx="40" cy="40" r="27" fill="${C.warmGrey}"/>
    ${[0, 1, 2, 3].map(i => `<path d="M40 40Q7 29 29 16Q48 14 40 40Z" fill="${C.charcoal}" transform="rotate(${i * 90} 40 40)"/>`).join('')}
    ${[14, 24, 34, 44, 54, 64].map(x => `<path d="M${x} 9V71" stroke="${C.steel}" stroke-width="2"/>`).join('')}<circle cx="40" cy="40" r="5" fill="${C.steel}"/></g>
    <g transform="translate(176 176)"><rect width="80" height="40" fill="${C.cream}"/><text x="40" y="16" ${font} font-size="12" text-anchor="middle" fill="${C.navy}">분리수거</text><path d="M21 24H59M28 30H52" stroke="${C.teal}" stroke-width="3"/></g>
    <g transform="translate(176 216)"><rect width="80" height="40" fill="${C.blush}"/><text x="40" y="17" ${font} font-size="12" text-anchor="middle" fill="${C.navy}">젤라토</text><text x="40" y="32" ${font} font-size="11" text-anchor="middle" fill="${C.navy}">11:00 - 20:00</text></g>
  </svg>`;
  return { sign, atlas };
}

export default async function make(row) {
  const materials = [], textures = [], M = {};
  const color = (name, c, k = 1) => M[name] = materials.push({ name, color: rgb(c, k) }) - 1;
  const tex = async (name, promise, tint = null) => {
    const texture = textures.push(await promise) - 1;
    M[name] = materials.push({ name, texture, ...(tint ? { color: rgb(tint) } : {}) }) - 1;
  };
  await tex('plaster', plasterTexture(P.ivory, { size: 128 }));
  M.mintWall = materials.push({ name: 'Mint painted plaster', texture: 0, color: rgb(P.mint.map((v, i) => v / P.ivory[i] * 255)) }) - 1;
  await tex('tile', tileTexture(P.cream, { count: 5, size: 128, grout: P.sand }));
  await tex('wood', woodTexture('oak', { size: 128, marks: false }));
  await tex('glass', glassTexture({ size: 128, tint: P.sky, curtain: P.cream }));
  const images = graphics();
  await tex('sign', drawing(images.sign, 512, 104));
  await tex('art', drawing(images.atlas, 256, 256));
  for (const key of ['ivory', 'cream', 'mint', 'blush', 'butter', 'sage', 'clay', 'sand', 'teal', 'navy', 'steel', 'brass', 'charcoal']) color(key, P[key]);
  color('soil', WOODS.walnut.base, 0.66);

  // Original low bordered terrace, exactly centred on the catalog footprint.
  box(M.sand, 0, 0.045, 0, row.w, 0.09, row.d);
  box(M.mint, 0, 0.115, 0, row.w - 0.14, 0.05, row.d - 0.14);
  box(M.tile, 0, 0.16, 0, row.w - 0.32, 0.04, row.d - 0.32, { uv: 1.7 });

  // Two-storey main block and its original right-hand one-storey wing.
  box(M.plaster, -0.56, 1.10, -0.49, 2.92, 1.84, 2.78, { uv: 2, res: 0.85 });
  box(M.mintWall, -0.56, 2.705, -0.49, 2.92, 1.19, 2.78, { uv: 2, res: 0.85 });
  box(M.blush, -0.56, 0.29, -0.49, 3.00, 0.22, 2.86);
  box(M.wood, -0.56, 2.065, -0.49, 3.08, 0.09, 2.91);
  box(M.ivory, -0.56, 2.13, -0.49, 3.04, 0.05, 2.87);
  for (const x of [-1.99, 0.87]) for (const z of [-1.84, 0.86]) {
    box(M.cream, x, 1.16, z, 0.11, 1.70, 0.11);
    box(M.ivory, x, 2.72, z, 0.09, 1.11, 0.09);
  }
  box(M.mintWall, 1.45, 0.995, -0.82, 1.08, 1.63, 1.76, { res: 0.8, uv: 1.6 });
  box(M.blush, 1.45, 0.29, -0.82, 1.16, 0.22, 1.84);
  roundedBox(M.wood, 1.45, 1.865, -0.82, 1.18, 0.11, 1.87, 0.03, soft);
  box(M.ivory, 1.45, 1.94, -0.82, 1.14, 0.04, 1.83);
  for (const x of [0.96, 1.95]) box(M.ivory, x, 1.075, 0.07, 0.075, 1.44, 0.075);

  // Flat warm roof with alternating pink parapet caps, as on the original.
  roundedBox(M.ivory, -0.56, 3.35, -0.49, 3.10, 0.14, 2.96, 0.035, soft);
  box(M.clay, -0.56, 3.435, -0.49, 2.91, 0.03, 2.77);
  for (const z of [-1.92, 0.94]) box(M.cream, -0.56, 3.49, z, 3.10, 0.16, 0.08);
  for (const x of [-2.07, 0.95]) box(M.cream, x, 3.49, -0.49, 0.08, 0.16, 2.78);
  for (let i = 0; i < 5; i++) box(M.blush, -1.92 + i * 0.68, 3.59, 0.94, 0.32, 0.12, 0.12);
  for (let i = 0; i < 4; i++) box(M.blush, 0.95, 3.59, -1.65 + i * 0.69, 0.12, 0.12, 0.30);

  // The familiar giant three-scoop sign, now with a real waffle pattern.
  const cx = -0.61, cz = -0.52;
  lathe(M.ivory, cx, cz, [[3.45, 0.46], [3.57, 0.43], [3.60, 0.33]], 12);
  lathe(M.wood, cx, cz, [[3.59, 0.19], [4.27, 0.48], [4.30, 0.49]], 16, 0.65);
  cylinder(M.sand, cx, 4.29, cz, 0.51, 0.075, { ...tube, seg: 16 });
  // Thin diagonal ribbons follow both spirals of the tapered cone.
  for (const direction of [-1, 1]) for (let stripe = 0; stripe < 9; stripe++) {
    const positions = [], normals = [], uvs = [], indices = [];
    for (let j = 0; j <= 4; j++) {
      const t = j / 4, y = 3.63 + t * 0.61, r = 0.19 + (y - 3.59) / 0.68 * 0.29 + 0.002;
      const a = stripe / 9 * Math.PI * 2 + direction * t * 1.6;
      for (const s of [-1, 1]) {
        const angle = a + s * 0.018 / r;
        positions.push(cx + Math.cos(angle) * r, y, cz + Math.sin(angle) * r);
        normals.push(Math.cos(angle), -0.35, Math.sin(angle)); uvs.push(t, (s + 1) / 2);
      }
      if (j < 4) { const k = j * 2; indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
    mesh(M.sand, positions, normals, uvs, indices);
  }
  scoop(M.mint, cx - 0.25, 4.48, cz + 0.08, 0.33, 0.88);
  scoop(M.butter, cx + 0.25, 4.48, cz + 0.08, 0.33, 0.88);
  scoop(M.blush, cx, 4.89, cz - 0.03, 0.37, 1.04);
  cylinder(M.clay, cx + 0.27, 4.995, cz - 0.18, 0.045, 0.77, tube); // top is exactly 5.38 m
  scoop(M.clay, cx, 5.26, cz - 0.03, 0.07, 0.8);

  // Main sign and the original striped awning.
  roundedBox(M.wood, -0.56, 2.32, 0.955, 2.88, 0.45, 0.10, 0.035, soft);
  decal(M.sign, -0.56, 2.32, 1.007, 2.79, 0.41, '+z');
  for (let i = 0; i < 10; i++) {
    const x = -1.94 + (i + 0.5) * 0.278, mat = i % 2 ? M.ivory : M.blush;
    const p = box(mat, x, 2.045, 1.18, 0.278, 0.045, 0.68);
    transform(p, { rotX: 19, about: [x, 2.045, 1.18] });
    box(mat, x, 1.865, 1.501, 0.278, 0.14, 0.04);
  }
  for (const x of [-1.88, 0.76]) rod(M.brass, [x, 1.70, 0.93], [x, 1.93, 1.43], 0.022);
  box(M.ivory, -0.56, 2.12, 0.995, 2.91, 0.10, 0.13); // awning roller box

  // The shop counter and the annex's little seating room, drawn behind opaque glass.
  window(M, -1.25, 1.135, 0.914, 1.18, 1.10, '+z', [0, 0, 128, 144]);
  box(M.tile, -1.25, 0.42, 0.94, 1.33, 0.25, 0.12, { uv: 0.8 });
  window(M, 1.45, 1.12, 0.075, 0.77, 1.14, '+z', [128, 0, 128, 144]);
  window(M, 2.005, 1.12, -0.83, 1.18, 1.14, '+x', [128, 0, 128, 144]);
  for (const x of [-1.49, -0.56, 0.37]) window(M, x, 2.96, 0.915, 0.49, 0.60);
  for (const z of [-1.16, -0.09]) window(M, 0.915, 2.85, z, 0.52, 0.66, '+x');
  for (const x of [-1.35, 0.12]) window(M, x, 2.80, -1.895, 0.63, 0.74, '-z');
  window(M, -2.035, 2.80, -0.54, 0.66, 0.74, '-x');
  window(M, -1.15, 1.30, -1.895, 0.78, 0.78, '-z');

  // A slim glazed entry joins the shop to its exact catalog entrance (0,+2.4).
  // The pale side walls and shallow striped roof keep the terrace feeling open.
  for (const s of [-1, 1]) {
    box(M.cream, s * 0.50, 1.11, 1.63, 0.07, 1.86, 1.46);
    window(M, s * 0.54, 1.25, 1.62, 1.04, 1.17, s > 0 ? '+x' : '-x', s > 0 ? [0, 0, 128, 144] : [128, 0, 128, 144]);
    box(M.blush, s * 0.50, 0.29, 1.63, 0.085, 0.22, 1.46);
  }
  roundedBox(M.ivory, 0, 2.075, 1.66, 1.16, 0.09, 1.48, 0.035, soft);
  for (let i = 0; i < 6; i++) box(i % 2 ? M.ivory : M.blush, -0.48 + i * 0.192, 2.128, 1.67, 0.192, 0.025, 1.43);
  box(M.navy, 0, 1.10, 2.345, 0.92, 1.84, 0.04);
  decal(M.glass, 0, 1.16, 2.367, 0.77, 1.54, '+z');
  for (const x of [-0.445, 0.445]) box(M.wood, x, 1.13, 2.36, 0.075, 1.90, 0.075);
  for (const y of [0.22, 2.045]) box(M.wood, 0, y, 2.36, 0.96, 0.075, 0.075);
  box(M.wood, 0, 0.40, 2.37, 0.82, 0.29, 0.05);
  box(M.brass, 0, 1.04, 2.391, 0.60, 0.035, 0.016);
  for (const x of [-0.25, 0.25]) box(M.brass, x, 1.04, 2.3765, 0.025, 0.035, 0.027);
  cell(M.art, [96, 144, 80, 32], 0, 1.61, 2.373, 0.44, 0.176);
  cell(M.art, [176, 216, 80, 40], 0, 0.67, 2.373, 0.39, 0.195);
  box(M.tile, 0, 0.205, 2.31, 0.97, 0.05, 0.18, { uv: 0.5 });
  box(M.sand, 0, 0.188, 2.17, 1.08, 0.016, 0.13);
  box(M.navy, 0.70, 1.84, 2.06, 0.11, 0.13, 0.11);
  roundedBox(M.butter, 0.70, 1.77, 2.07, 0.14, 0.13, 0.13, 0.025, soft);
  box(M.brass, 0.58, 1.87, 1.99, 0.22, 0.025, 0.035);
  box(M.navy, 0.565, 1.96, 2.08, 0.06, 0.135, 0.32);
  cell(M.art, [176, 144, 80, 32], 0.597, 1.96, 2.08, 0.30, 0.12, '+x');

  // A supported blade sign for neighbours arriving from the side street.
  box(M.brass, 1.99, 2.055, -0.14, 0.045, 0.24, 0.045);
  box(M.brass, 2.12, 2.16, -0.14, 0.30, 0.035, 0.035);
  box(M.brass, 2.25, 2.09, -0.14, 0.035, 0.16, 0.035);
  roundedBox(M.wood, 2.25, 1.91, -0.14, 0.07, 0.35, 0.56, 0.025, soft);
  cell(M.art, [176, 216, 80, 40], 2.287, 1.91, -0.14, 0.50, 0.28, '+x');
  cell(M.art, [176, 216, 80, 40], 2.213, 1.91, -0.14, 0.50, 0.28, '-x');

  // The two original parasol tables, with seats, and a hand-lettered A-board.
  parasol(M, -1.82, 1.78, M.blush);
  parasol(M, 1.62, 1.43, M.mint);
  const menu = box(M.wood, -0.78, 0.74, 2.055, 0.45, 0.68, 0.055);
  const menuArt = cell(M.art, [0, 144, 96, 112], -0.78, 0.75, 2.085, 0.39, 0.57);
  for (const part of [menu, menuArt]) transform(part, { rotX: -9, about: [-0.78, 0.74, 2.055] });
  for (const x of [-0.96, -0.60]) {
    rod(M.wood, [x, 0.18, 1.88], [x, 1.065, 2.07], 0.035);
    rod(M.wood, [x, 0.18, 2.20], [x, 1.065, 2.07], 0.035);
  }
  box(M.brass, -0.78, 0.65, 2.06, 0.42, 0.018, 0.22);
  plant(M, -2.16, 0.91, 0.90);
  plant(M, 2.12, 0.25, 1.05);
  plant(M, -1.90, -2.13, 0.77);

  // A small rear bench and practical Korean alley service fittings.
  for (const x of [-1.22, -0.30]) for (const z of [-2.21, -1.99]) box(M.navy, x, 0.36, z, 0.05, 0.36, 0.05);
  for (const x of [-1.22, -0.30]) box(M.navy, x, 0.52, -2.10, 0.05, 0.035, 0.34);
  for (let j = 0; j < 3; j++) box(M.wood, -0.76, 0.555, -2.23 + j * 0.11, 1.15, 0.045, 0.09);
  for (const x of [-1.22, -0.30]) box(M.navy, x, 0.72, -2.25, 0.045, 0.45, 0.045);
  for (const y of [0.76, 0.90]) box(M.wood, -0.76, y, -2.25, 1.16, 0.10, 0.035);
  for (const [x, mat] of [[0.55, M.mint], [0.98, M.blush]]) {
    roundedBox(mat, x, 0.435, -2.12, 0.33, 0.51, 0.33, 0.025, soft);
    box(M.navy, x, 0.705, -2.12, 0.35, 0.045, 0.35);
    cell(M.art, [176, 176, 80, 40], x, 0.48, -2.291, 0.27, 0.135, '-z');
  }
  // AC on brackets, with a drawn fan grille and refrigerant conduit.
  roundedBox(M.ivory, 0.14, 1.39, -2.075, 0.77, 0.52, 0.33, 0.035, soft);
  cell(M.art, [96, 176, 80, 80], 0.03, 1.39, -2.243, 0.43, 0.43, '-z');
  for (let i = 0; i < 5; i++) box(M.steel, 0.40, 1.25 + i * 0.065, -2.245, 0.16, 0.015, 0.014);
  for (const x of [-0.10, 0.40]) {
    box(M.steel, x, 1.095, -2.06, 0.05, 0.07, 0.37);
    box(M.steel, x, 1.20, -1.90, 0.05, 0.26, 0.05);
  }
  box(M.cream, 0.67, 1.28, -1.90, 0.055, 1.40, 0.055);
  box(M.cream, 0.59, 1.66, -2.00, 0.20, 0.045, 0.045);
  box(M.cream, 0.67, 1.66, -1.955, 0.045, 0.045, 0.15);
  for (const x of [-1.90, 0.80]) {
    cylinder(M.teal, x, 1.81, -1.975, 0.028, 2.86, tube);
    for (const y of [0.60, 1.65, 2.80]) box(M.brass, x, y, -1.944, 0.085, 0.045, 0.17);
    box(M.teal, x, 0.37, -2.02, 0.055, 0.055, 0.12);
  }
  box(M.teal, -0.56, 3.255, -1.97, 2.98, 0.08, 0.07);
  // The small cap on the original wing becomes a real roof vent.
  cylinder(M.steel, 1.47, 2.10, -0.84, 0.14, 0.30, tube);
  lathe(M.blush, 1.47, -0.84, [[2.18, 0.28], [2.23, 0.28], [2.39, 0.12], [2.42, 0.07]], 10);
  cylinder(M.brass, 1.47, 2.455, -0.84, 0.06, 0.07, tube);
  for (const x of [-1.47, 0.22]) {
    cylinder(M.steel, x, 3.59, -1.43, 0.075, 0.28, tube);
    cylinder(M.ivory, x, 3.75, -1.43, 0.12, 0.045, tube);
  }

  return { materials, textures, bake: { rays: 48, far: 0.85, strength: 0.40 } };
}

// 다온 소형 사무소: retain the original cream podium, three mint curtain-wall
// tiers, central green entrance canopy and two flat roofs. Front is +z.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, brickTexture, glassTexture,
  concreteTexture, drawing } from '../../style.mjs';

const rgb = c => `rgb(${c.join(',')})`;
const color = c => [...c.map(v => v / 255), 1];
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, rgb(v)]));
const font = 'WenQuanYi Zen Hei';

// Reused opaque drawings: four little offices, with reflections and curtains
// drawn over their contents. Ordinary panes underneath use glassTexture.
function roomDrawing() {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">`;
  for (let k = 0; k < 4; k++) {
    const x = (k % 2) * 128, y = Math.floor(k / 2) * 128;
    s += `<g transform="translate(${x} ${y})">
      <rect width="128" height="128" fill="${C.teal}"/>
      <rect y="8" width="128" height="75" fill="${C.mint}"/>
      <path d="M12 84h104v44H12z" fill="${C.sky}"/>
      <rect x="17" y="67" width="91" height="6" rx="2" fill="${C.sand}"/>
      <path d="M24 72v34m76-34v34" stroke="${C.navy}" stroke-width="5"/>
      <rect x="34" y="42" width="34" height="24" rx="3" fill="${C.navy}"/>
      <rect x="38" y="45" width="26" height="16" fill="${C.sky}"/>
      <path d="M51 65v4m-10 1h20" stroke="${C.charcoal}" stroke-width="3"/>
      <rect x="71" y="61" width="16" height="5" fill="${C.ivory}"/>
      <rect x="75" y="57" width="16" height="4" fill="${C.butter}"/>
      <path d="M43 99v18m-12 1h24" stroke="${C.navy}" stroke-width="4"/>
      <rect x="31" y="79" width="25" height="19" rx="5" fill="${k === 1 ? C.lilac : C.navy}"/>
      <rect x="87" y="51" width="11" height="15" rx="2" fill="${C.clay}"/>
      <path d="M93 54V32m0 10q-16-14-13-2q3 9 13 9m0-6q15-16 14-3q-3 9-14 9" fill="${C.sage}" stroke="${C.sage}" stroke-width="3"/>
      <rect x="13" y="12" width="97" height="5" fill="${C.ivory}"/>
      <path d="M89 18l-32 64M109 18L77 82" stroke="${C.white}" stroke-opacity=".28" stroke-width="7"/>
      <path d="M0 0h13l6 128H0zm128 0h-12l-5 128h17z" fill="${C.ivory}"/>`;
    if (k === 1) s += `<rect x="14" y="20" width="99" height="66" fill="${C.cream}" fill-opacity=".88"/><path d="M14 25h99m-99 10h99m-99 10h99m-99 10h99m-99 10h99m-99 10h99" stroke="${C.sand}" stroke-width="2"/>`;
    if (k === 2) s += `<rect x="15" y="25" width="22" height="38" fill="${C.sand}"/><path d="M20 31v24m6-24v24m6-24v24" stroke="${C.peach}" stroke-width="4"/>`;
    if (k === 3) s += `<rect x="75" y="21" width="28" height="22" fill="${C.ivory}"/><path d="M79 28h19m-19 6h13" stroke="${C.sage}" stroke-width="3"/>`;
    s += '</g>';
  }
  return s + '</svg>';
}

function signDrawing() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${C.ivory}"/>
    <rect x="3" y="3" width="506" height="94" rx="8" fill="${C.navy}"/>
    <path d="M24 72V29h29v43m-22-33h5m7 0h5m-17 12h5m7 0h5m-10 11v10" fill="none" stroke="${C.ivory}" stroke-width="4"/>
    <text x="288" y="75" font-family="${font}" font-size="70" text-anchor="middle" fill="${C.ivory}">다온 사무소</text>
    <rect y="100" width="256" height="80" fill="${C.ivory}"/>
    <text x="128" y="132" font-family="${font}" font-size="24" text-anchor="middle" fill="${C.navy}">방문을 환영합니다</text>
    <text x="128" y="161" font-family="${font}" font-size="20" text-anchor="middle" fill="${C.navy}">평일 09:00~18:00</text>
    <rect x="256" y="100" width="128" height="80" rx="5" fill="${C.navy}"/>
    <text x="320" y="153" font-family="${font}" font-size="41" text-anchor="middle" fill="${C.ivory}">20-1</text>
    <rect x="384" y="100" width="128" height="80" fill="${C.teal}"/>
    <text x="448" y="150" font-family="${font}" font-size="31" text-anchor="middle" fill="${C.ivory}">사무소</text>
    <rect y="180" width="128" height="76" fill="${C.cream}"/>
    <circle cx="64" cy="218" r="30" fill="${C.steel}" stroke="${C.warmGrey}" stroke-width="3"/>
    <g fill="${C.navy}"><path d="M64 218q-25-32-5-25q13 7 5 25M64 218q38-12 21 5q-12 9-21-5M64 218q-6 39-14 16q-3-14 14-16"/><circle cx="64" cy="218" r="5"/></g>
    <rect x="128" y="180" width="128" height="76" fill="${C.teal}"/>
    <text x="192" y="225" font-family="${font}" font-size="26" text-anchor="middle" fill="${C.ivory}">분리수거</text>
    <rect x="256" y="180" width="256" height="76" fill="${C.ivory}"/>
    <text x="384" y="209" font-family="${font}" font-size="24" text-anchor="middle" fill="${C.navy}">소형 사무소 · 안내</text>
    <text x="384" y="239" font-family="${font}" font-size="19" text-anchor="middle" fill="${C.navy}">2F 사무실  /  3F 회의실</text>
  </svg>`;
}

export default async function make(row) {
  const M = { plaster: 0, brick: 1, glass: 2, concrete: 3, signs: 4, room: 5,
    trim: 6, teal: 7, sage: 8, navy: 9, metal: 10, dark: 11, wood: 12,
    clay: 13, leaf: 14, mint: 15, light: 16, butter: 17 };
  const materials = [
    { name: 'Warm cream render', texture: 0 },
    { name: 'Sand running-bond masonry', texture: 1 },
    { name: 'Opaque mint reflected glass', texture: 2 },
    { name: 'Stone sills steps and flat roofs', texture: 3 },
    { name: 'Korean office sign and small notices', texture: 4 },
    { name: 'Opaque office interiors with reflections', texture: 5 },
    ...[['Ivory aluminium', P.ivory], ['Original teal facade', P.teal],
      ['Sage entrance canopy', P.sage], ['Navy fittings', P.navy],
      ['Galvanised metal', P.steel], ['Charcoal recess', P.charcoal],
      ['Oak bench slats', WOODS.oak.base], ['Terracotta pots', P.clay],
      ['Sage leaves', P.sage], ['Mint leaves', P.mint],
      ['Warm porch light', P.cream], ['Butter detail', P.butter]]
      .map(([name, c]) => ({ name, color: color(c) })),
  ];
  const textures = [
    await plasterTexture(P.cream, { size: 128 }),
    await brickTexture(P.sand, { rows: 10, mortar: P.cream, size: 128 }),
    await glassTexture({ tint: P.teal, curtain: P.ivory, size: 128 }),
    await concreteTexture(P.warmGrey, { size: 128, joint: 0.5 }),
    await drawing(signDrawing(), 512, 256),
    await drawing(roomDrawing(), 256, 256),
  ];

  function printed(mat, x, y, z, w, h, face, rect) {
    const p = decal(mat, x, y, z, w, h, face);
    if (rect) {
      const [u, v, uw, vh, tw, th] = rect;
      p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * vh) / th : (u + n * uw) / tw);
    }
    return p;
  }
  const sign = (x, y, z, w, h, face, r) => printed(M.signs, x, y, z, w, h, face, [...r, 512, 256]);
  const room = (x, y, z, w, h, face, k) => printed(M.room, x, y, z, w, h, face,
    [(k % 2) * 128, Math.floor(k / 2) * 128, 128, 128, 256, 256]);

  // The exact original overall envelope is set by the podium cornice, rear
  // cornice edge, canopy front and roof cap: 6.620 x 5.645 x 7.250 m.
  box(M.concrete, 0, 0.09, -0.2025, 6.27, 0.18, 4.89);
  box(M.plaster, 0, 1.33, -0.1925, 6.12, 2.30, 4.76, { res: 0.85, uv: 2 });
  box(M.brick, 0, 0.38, 2.1975, 6.12, 0.40, 0.035, { uv: 1.4 });
  box(M.brick, 0, 0.38, -2.59, 6.12, 0.40, 0.035, { uv: 1.4 });
  for (const side of [-1, 1]) box(M.brick, side * 3.07, 0.38, -0.1925, 0.035, 0.40, 4.76, { uv: 1.4 });

  box(M.concrete, 0, 2.545, -0.2625, 6.52, 0.13, 5.02, { uv: 2 });
  for (const x of [-3.26, 3.26]) box(M.trim, x, 2.62, -0.2625, 0.10, 0.28, 5.02);
  for (const z of [-2.7725, 2.2475]) box(M.trim, 0, 2.62, z, 6.52, 0.28, 0.10);
  box(M.trim, 0, 2.47, -0.2625, 6.42, 0.075, 4.98);

  // The tower has the same setback and three 1.45 m curtain-wall tiers.
  box(M.teal, 0, 4.795, -0.4125, 5.08, 4.35, 3.973, { res: 0.9 });
  box(M.trim, 0, 2.62, -0.4125, 5.23, 0.12, 4.123);
  const levels = [3.37, 4.82, 6.27];
  for (const y of [2.69, 4.11, 5.56, 7.01]) {
    box(M.trim, 0, y, -0.4125, 5.18, 0.085, 4.073);
  }
  // Continuous front mullions preserve the original easily recognised grid.
  for (const x of [-2.39, -1.195, 0, 1.195, 2.39]) {
    box(M.trim, x, 4.795, 1.625, 0.065, 4.35, 0.10);
  }
  for (let f = 0; f < 3; f++) for (let c = 0; c < 4; c++) {
    const x = -1.7925 + c * 1.195, y = levels[f];
    decal(M.glass, x, y, 1.582, 1.105, 1.26, '+z');
    if (!((f === 1 && c === 1) || (f === 2 && c === 3))) {
      room(x, y - 0.04, 1.586, 1.04, 1.16, '+z', (f + c) % 4);
    }
    box(M.concrete, x, y - 0.656, 1.639, 1.16, 0.065, 0.18);
  }

  // Framed side/rear windows and projecting sills, also visible from behind.
  function window(x, y, z, w, h, face, k) {
    const side = face.endsWith('x'), sg = face.startsWith('-') ? -1 : 1;
    const b = (mat, u, v, depth, a, bh, bd) => side
      ? box(mat, x + sg * depth, y + v, z - sg * u, bd, bh, a)
      : box(mat, x + sg * u, y + v, z + sg * depth, a, bh, bd);
    // A single opaque frame backplate gives the same visible four-sided rim
    // as four bars, freeing points for the street plants and service details.
    b(M.trim, 0, 0, 0.035, w + 0.12, h + 0.12, 0.08);
    decal(M.glass, x + (side ? sg * 0.078 : 0), y, z + (side ? 0 : sg * 0.078), w - 0.08, h - 0.08, face);
    if (k !== 1) room(x + (side ? sg * 0.082 : 0), y - 0.025, z + (side ? 0 : sg * 0.082), w - 0.13, h - 0.13, face, k);
    b(M.concrete, 0, -h / 2 - 0.055, 0.08, w + 0.18, 0.075, 0.25);
    b(M.trim, 0, 0, 0.09, 0.045, h, 0.06);
  }
  for (const side of [-1, 1]) for (let f = 0; f < 3; f++) for (let c = 0; c < 2; c++) {
    window(side * 2.54, levels[f], -1.04 + c * 1.79, 1.32, 1.18, side > 0 ? '+x' : '-x', (c + f + 1) % 4);
  }
  for (let f = 0; f < 3; f++) for (let c = 0; c < 3; c++) {
    window(-1.65 + c * 1.65, levels[f], -2.399, 1.35, 1.17, '-z', (c + f + 2) % 4);
  }

  // Flat roof with low vent caps. Nothing goes above the original 7.25 m cap.
  box(M.concrete, 0, 7.035, -0.4125, 5.48, 0.13, 4.373, { uv: 2 });
  for (const x of [-2.74, 2.74]) roundedBox(M.trim, x, 7.11, -0.4125, 0.10, 0.28, 4.373, 0.025, { seg: 1, res: 8 });
  for (const z of [-2.599, 1.774]) roundedBox(M.trim, 0, 7.11, z, 5.48, 0.28, 0.10, 0.025, { seg: 1, res: 8 });
  for (const x of [-1.05, 1.05]) {
    cylinder(M.metal, x, 7.15, -1.05, 0.17, 0.10, { seg: 10, res: 1 });
    cylinder(M.navy, x, 7.22, -1.05, 0.25, 0.045, { seg: 10, res: 1 });
  }

  const ex = row.entrance.x, ez = row.entrance.z;
  // Two grounded steps meet the real entrance coordinate, with a clear path.
  roundedBox(M.concrete, ex, 0.04, ez + 0.225, 1.55, 0.08, 0.62, 0.025, { seg: 1, res: 3 });
  box(M.concrete, ex, 0.12, ez + 0.14, 1.36, 0.08, 0.42);
  box(M.navy, ex, 1.15, ez - 0.045, 1.15, 2.02, 0.08);
  decal(M.glass, ex, 1.15, ez, 1.01, 1.88, '+z');
  for (const x of [-0.575, 0, 0.575]) box(M.teal, ex + x, 1.16, ez + 0.025, 0.06, 2.02, 0.06);
  for (const y of [0.18, 1.00, 2.15]) box(M.teal, ex, y, ez + 0.03, 1.20, 0.065, 0.07);
  for (const x of [-0.12, 0.12]) {
    box(M.metal, ex + x, 1.12, ez + 0.075, 0.028, 0.36, 0.035);
    for (const y of [0.96, 1.28]) box(M.metal, ex + x, y, ez + 0.05, 0.028, 0.028, 0.07);
  }
  sign(ex, 1.62, ez + 0.007, 0.80, 0.25, '+z', [0, 100, 256, 80]);
  sign(ex + 0.91, 1.81, 2.208, 0.43, 0.27, '+z', [256, 100, 128, 80]);
  box(M.navy, ex + 0.91, 2.09, 2.235, 0.26, 0.23, 0.11);
  roundedBox(M.light, ex + 0.91, 2.09, 2.302, 0.19, 0.16, 0.045, 0.025, { seg: 1, res: 1 });
  box(M.navy, ex + 0.91, 2.225, 2.28, 0.32, 0.055, 0.20);
  box(M.metal, ex + 0.90, 1.18, 2.24, 0.26, 0.34, 0.12);
  box(M.dark, ex + 0.90, 1.25, 2.306, 0.19, 0.035, 0.012);
  box(M.butter, ex + 0.90, 1.08, 2.31, 0.05, 0.035, 0.018);
  box(M.navy, -1.03, 1.58, 2.23, 0.69, 0.26, 0.10);
  sign(-1.03, 1.58, 2.286, 0.64, 0.19, '+z', [256, 180, 256, 76]);

  // Original low green canopy, now with a readable, original Korean sign.
  roundedBox(M.sage, 0, 2.295, 2.4025, 3.70, 0.13, 0.84, 0.035, { seg: 1, res: 5 });
  box(M.sage, 0, 2.26, 2.765, 3.70, 0.40, 0.11);
  sign(0, 2.26, 2.822, 3.56, 0.36, '+z', [0, 0, 512, 100]);
  for (const x of [-1.5, 1.5]) {
    box(M.navy, x, 2.16, 2.23, 0.045, 0.17, 0.38);
    box(M.light, x, 2.203, 2.51, 0.25, 0.035, 0.14);
  }
  window(-2.13, 1.39, 2.188, 1.18, 0.86, '+z', 2);
  window(2.17, 1.48, 2.188, 1.21, 0.93, '+z', 0);

  // Oak bench with two connected metal legs, a slatted seat and back.
  for (const x of [1.65, 2.64]) {
    box(M.navy, x, 0.23, 2.51, 0.065, 0.46, 0.30);
    box(M.navy, x, 0.64, 2.37, 0.06, 0.66, 0.055);
  }
  for (const z of [2.39, 2.53, 2.67]) roundedBox(M.wood, 2.145, 0.475, z, 1.27, 0.065, 0.105, 0.018, { seg: 1, res: 3 });
  for (const y of [0.71, 0.87]) box(M.wood, 2.145, y, 2.375, 1.27, 0.12, 0.045);

  function planter(x, z, r, h, base = 0) {
    cylinder(M.clay, x, base + h / 2, z, r, h, { seg: 8, res: 1 });
    cylinder(M.clay, x, base + h - 0.015, z, r + 0.025, 0.07, { seg: 8, res: 1 });
    cylinder(M.dark, x, base + h + 0.022, z, r * 0.82, 0.012, { seg: 8, res: 1 });
    box(M.wood, x, base + h + 0.30, z, 0.038, 0.60, 0.038);
    for (let a = 0; a < 5; a++) {
      const angle = a * Math.PI * 2 / 5;
      const leaf = roundedBox(a % 2 ? M.leaf : M.mint, x + Math.cos(angle) * r * 0.64,
        base + h + 0.20 + (a % 3) * 0.15, z + Math.sin(angle) * r * 0.64,
        r * 1.70, 0.10, r * 0.78, 0.045, { seg: 1, res: 1 });
      transform(leaf, { rotY: a * 72, rotZ: a % 2 ? 28 : -23,
        about: [x, base + h + 0.29, z] });
    }
  }
  planter(-2.77, 2.49, 0.19, 0.33);
  planter(-1.30, 2.49, 0.16, 0.26);
  planter(3.00, 2.50, 0.15, 0.32);

  // The service strip at the rear corner leaves every side window clear.
  // Side AC units sit on real brackets, with opaque fan drawings.
  for (const y of [3.15, 4.80]) {
    for (const z of [-2.23, -1.80]) {
      box(M.navy, 2.74, y - 0.34, z, 0.43, 0.055, 0.065);
      box(M.navy, 2.575, y - 0.24, z, 0.045, 0.25, 0.065);
    }
    roundedBox(M.trim, 2.77, y, -2.015, 0.39, 0.55, 0.62, 0.04, { seg: 1, res: 2 });
    sign(2.968, y, -1.99, 0.46, 0.40, '+x', [0, 180, 128, 76]);
    for (const z of [-2.29, -2.25]) box(M.metal, 2.974, y, z, 0.015, 0.35, 0.017);
  }
  // Downpipes are tied to both wall and roof gutter, ending near the plinth.
  for (const x of [-2.95, 2.95]) {
    cylinder(M.metal, x, 1.36, -2.66, 0.045, 2.36, { seg: 8, res: 3 });
    for (const y of [0.55, 1.48, 2.38]) box(M.navy, x, y, -2.622, 0.14, 0.05, 0.12);
    cylinder(M.metal, x, 0.17, -2.70, 0.045, 0.18, { axis: 'z', seg: 8, res: 1 });
  }
  cylinder(M.metal, -2.62, 4.88, -2.435, 0.04, 4.43, { seg: 8, res: 5 });
  for (const y of [3.1, 4.75, 6.6]) box(M.navy, -2.62, y, -2.412, 0.12, 0.055, 0.12);
  box(M.metal, -2.62, 7.01, -2.46, 0.09, 0.09, 0.34);

  // The back is a working service frontage rather than a blank model face.
  box(M.teal, -1.20, 1.10, -2.598, 0.97, 1.84, 0.065);
  for (const x of [-1.71, -0.69]) box(M.trim, x, 1.10, -2.62, 0.06, 1.90, 0.08);
  box(M.trim, -1.20, 2.05, -2.62, 1.08, 0.07, 0.10);
  box(M.metal, -0.84, 1.1, -2.655, 0.03, 0.22, 0.035);
  box(M.concrete, -1.20, 0.09, -2.66, 1.25, 0.18, 0.31);
  for (let i = 0; i < 5; i++) box(M.navy, -1.20, 0.59 + i * 0.08, -2.638, 0.67, 0.028, 0.012);
  sign(-1.20, 1.68, -2.64, 0.51, 0.30, '-z', [384, 100, 128, 80]);
  box(M.metal, -2.20, 1.43, -2.628, 0.38, 0.49, 0.10);
  cylinder(M.trim, -2.20, 1.52, -2.695, 0.105, 0.025, { axis: 'z', seg: 12, res: 1 });
  box(M.navy, -2.20, 1.52, -2.711, 0.13, 0.035, 0.012);
  for (const [cy, h] of [[0.69, 0.99], [2.12, 0.90]]) {
    cylinder(M.metal, -2.20, cy, -2.63, 0.023, h, { seg: 8, res: 2 });
  }
  for (let i = 0; i < 2; i++) {
    const x = 1.56 + i * 0.63;
    roundedBox(i ? M.sage : M.teal, x, 0.35, -2.70, 0.49, 0.66, 0.20, 0.035, { seg: 1, res: 2 });
    box(M.navy, x, 0.70, -2.70, 0.54, 0.065, 0.23);
    sign(x, 0.40, -2.804, 0.43, 0.22, '-z', [128, 180, 128, 76]);
    for (const dx of [-0.16, 0.16]) cylinder(M.dark, x + dx, 0.065, -2.71, 0.065, 0.045, { axis: 'x', seg: 8, res: 1 });
  }
  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.43 } };
}

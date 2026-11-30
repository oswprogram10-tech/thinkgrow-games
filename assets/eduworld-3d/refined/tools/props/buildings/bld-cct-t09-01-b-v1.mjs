// Expanded neighbourhood bicycle shop: two cream storeys, a terracotta
// wraparound veranda, three upper front windows, a parapet and a gabled roof cap.
import { box, roundedBox, cylinder, decal, prism, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, brickTexture, roofTexture,
  glassTexture, drawing,
} from '../../style.mjs';

const rgba = (c, shade = 1) => [...c.map(v => v / 255 * shade), 1];
const css = c => `rgb(${c.join(',')})`;
const FONT = 'WenQuanYi Zen Hei';

// The kit has no open wheel shape. A small local torus keeps the bicycle's
// spokes visible while using only 85 points per tyre.
function ring(material, x, y, z, radius, thickness, segments = 16) {
  const positions = [], normals = [], uvs = [], indices = [], sides = 4;
  for (let i = 0; i <= segments; i++) {
    const a = i / segments * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    for (let j = 0; j <= sides; j++) {
      const b = j / sides * Math.PI * 2, cb = Math.cos(b), sb = Math.sin(b);
      positions.push(x + (radius + thickness * cb) * ca, y + (radius + thickness * cb) * sa, z + thickness * sb);
      normals.push(ca * cb, sa * cb, sb); uvs.push(i / segments, j / sides);
      if (i < segments && j < sides) {
        const k = i * (sides + 1) + j;
        indices.push(k, k + sides + 1, k + sides + 2, k, k + sides + 2, k + 1);
      }
    }
  }
  const extent = radius + thickness;
  const part = { material, positions, normals, uvs, indices,
    box: { min: [x - extent, y - extent, z - thickness], max: [x + extent, y + extent, z + thickness] } };
  allParts().push(part); return part;
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const M = {
    wall: 0, canopy: 1, brick: 2, concrete: 3, glass: 4, art: 5,
    ivory: 6, clay: 7, slate: 8, teal: 9, navy: 10, dark: 11,
    steel: 12, wood: 13, mint: 14, sage: 15, butter: 16,
    white: 17, peach: 18, tyre: 19, sign: 20,
  };
  const mat = (name, color, shade) => ({ name, color: rgba(color, shade) });
  const materials = [
    { name: 'Cream lime render', texture: 0 },
    { name: 'Terracotta tiled veranda', texture: 1 },
    { name: 'Warm running-bond brick', texture: 2 },
    mat('Concrete steps and plinth', P.warmGrey),
    { name: 'Opaque reflected glass', texture: 3 },
    { name: 'Bicycles, rooms and Korean notices', texture: 4 },
    mat('Ivory enamel trim', P.ivory), mat('Terracotta edges and pots', P.clay),
    mat('Muted slate roof', P.navy, 0.82), mat('Teal enamel', P.teal),
    mat('Deep blue paint', P.navy), mat('Recesses and grilles', P.charcoal),
    mat('Steel fittings', P.steel), mat('Oak furnishings', WOODS.oak.base),
    mat('Mint accents', P.mint), mat('Sage foliage', P.sage),
    mat('Warm lamp and reflectors', P.butter), mat('Porcelain trim', P.white),
    mat('Peach canvas and flowers', P.peach), mat('Rubber tyres', P.charcoal, 0.72),
    { name: 'Korean bicycle sales and repairs sign', texture: 5 },
  ];
  const b = (m, x, y, z, w, h, d, options) => box(M[m], x, y, z, w, h, d, options);
  const soft = (m, x, y, z, w, h, d, radius = 0.025) =>
    roundedBox(M[m], x, y, z, w, h, d, radius, { seg: 1, res: 5 });
  const tube = (m, x, y, z, r, length, axis = 'y', seg = 8) =>
    cylinder(M[m], x, y, z, r, length, { axis, seg, res: 5 });
  const stamp = (x, y, z, w, h, facing, tile) => {
    const p = decal(M.art, x, y, z, w, h, facing);
    const [u, v, tw, th] = tile.map(n => n / 256);
    p.uvs = [u, v + th, u + tw, v + th, u + tw, v, u, v];
    return p;
  };

  const bicycleArt = (x, y, scale, colour) => `<g transform="translate(${x} ${y}) scale(${scale})" fill="none" stroke="${colour}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="-30" cy="0" r="21"/><circle cx="30" cy="0" r="21"/>
    <path d="M-30 0l17-31L7 0h-37l17-31h34L7 0m14-31 9 31m-43-31-3-9h-11m48 9 2-12h12"/>
    <path d="M-28 0h56M-30-18v36M30-18v36" stroke-width="1" opacity=".5"/>
  </g>`;

  // Only this large sign uses 512 px; every detail lives on the 256 px atlas.
  const signTexture = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">
    <rect width="512" height="128" rx="12" fill="${css(P.teal)}"/>
    <rect x="5" y="5" width="502" height="118" rx="10" fill="none" stroke="${css(P.ivory)}" stroke-width="4"/>
    <circle cx="61" cy="64" r="43" fill="${css(P.cream)}"/>
    ${bicycleArt(61, 73, 0.67, css(P.navy))}
    <g font-family="${FONT}" text-anchor="middle" fill="${css(P.ivory)}">
      <text x="304" y="66" font-size="43" font-weight="bold">자전거 판매수리점</text>
      <text x="304" y="100" font-size="20">동네 자전거 · 판매 · 정비 · 용품</text>
    </g>
  </svg>`, 512, 128);

  const detailTexture = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${css(P.ivory)}"/>
    <defs><linearGradient id="shop" x1="0" x2="0" y1="0" y2="1">
      <stop stop-color="${css(P.sky)}"/><stop offset="1" stop-color="${css(P.cream)}"/>
    </linearGradient></defs>
    <g>
      <rect width="128" height="104" fill="url(#shop)"/>
      <rect x="3" y="78" width="122" height="26" fill="${css(P.sand)}"/>
      <rect x="8" y="8" width="49" height="17" rx="3" fill="${css(P.butter)}"/>
      <text x="32" y="20" text-anchor="middle" font-family="${FONT}" font-size="10" fill="${css(P.navy)}">새 자전거</text>
      <path d="M82 19h37m-37 28h37m-37 28h37" stroke="${css(WOODS.oak.base)}" stroke-width="4"/>
      <path d="M87 17q1-14 12-10t11 10z" fill="${css(P.peach)}"/>
      <rect x="88" y="31" width="10" height="13" rx="2" fill="${css(P.teal)}"/>
      <rect x="104" y="32" width="9" height="12" rx="2" fill="${css(P.butter)}"/>
      ${bicycleArt(48, 80, 0.79, css(P.teal))}
      <path d="M6 2l25 42m-6-42 23 40" stroke="${css(P.white)}" stroke-width="5" opacity=".35"/>
    </g>
    <g transform="translate(128 0)">
      <rect width="128" height="104" fill="url(#shop)"/>
      <rect x="9" y="8" width="109" height="48" rx="3" fill="${css(P.sand)}"/>
      <g fill="${css(P.navy)}"><rect x="18" y="15" width="5" height="23" rx="2"/><rect x="33" y="20" width="5" height="23" rx="2"/>
        <path d="M49 18l4-6 4 6-2 6v16h-4V24z"/><rect x="67" y="20" width="6" height="23" rx="2"/>
        <circle cx="93" cy="31" r="16" fill="none" stroke="${css(P.navy)}" stroke-width="4"/></g>
      <rect x="5" y="60" width="118" height="7" fill="${css(WOODS.oak.base)}"/>
      <path d="M14 67v29m102-29v29" stroke="${css(P.navy)}" stroke-width="5"/>
      <rect x="25" y="72" width="25" height="20" fill="${css(P.peach)}"/><rect x="62" y="73" width="27" height="20" fill="${css(P.mint)}"/>
      <text x="65" y="54" text-anchor="middle" font-family="${FONT}" font-size="10" fill="${css(P.navy)}">정비 작업실</text>
      <path d="M4 2l27 43m-7-43 24 42" stroke="${css(P.white)}" stroke-width="5" opacity=".32"/>
    </g>
    <g transform="translate(0 112)">
      <rect width="96" height="72" fill="${css(P.sky)}"/>
      <path d="M0 49h96v23H0z" fill="${css(P.cream)}"/>
      <path d="M7 2v65m9-65v65m65-65v65m9-65v65" stroke="${css(P.peach)}" stroke-width="7"/>
      <rect x="32" y="36" width="33" height="24" rx="2" fill="${css(WOODS.oak.base)}"/>
      <path d="M36 42h25m-25 8h25" stroke="${css(P.ivory)}" stroke-width="3"/>
      <path d="M22 1l19 32m-4-32 18 30" stroke="${css(P.white)}" stroke-width="4" opacity=".4"/>
    </g>
    <g transform="translate(104 112)">
      <rect x="2" y="2" width="68" height="44" rx="5" fill="${css(P.ivory)}" stroke="${css(P.clay)}" stroke-width="3"/>
      <text x="36" y="28" text-anchor="middle" font-family="${FONT}" font-size="19" font-weight="bold" fill="${css(P.clay)}">영업중</text>
      <text x="36" y="40" text-anchor="middle" font-family="sans-serif" font-size="8" fill="${css(P.navy)}">OPEN</text>
    </g>
    <g transform="translate(184 112)">
      <rect x="1" y="1" width="70" height="46" rx="4" fill="${css(P.navy)}" stroke="${css(P.ivory)}" stroke-width="2"/>
      <text x="36" y="32" text-anchor="middle" font-family="${FONT}" font-size="24" fill="${css(P.ivory)}">12-3</text>
    </g>
    <g transform="translate(104 168)">
      <rect width="72" height="88" rx="4" fill="${css(P.navy)}"/>
      <rect x="3" y="3" width="66" height="82" rx="3" fill="none" stroke="${css(P.sand)}" stroke-width="3"/>
      <g text-anchor="middle" font-family="${FONT}" fill="${css(P.ivory)}">
        <text x="36" y="24" font-size="16">안전 점검</text><text x="36" y="45" font-size="12">브레이크</text>
        <text x="36" y="62" font-size="12">타이어 수리</text><text x="36" y="79" font-size="10" fill="${css(P.butter)}">편하게 오세요</text>
      </g>
    </g>
    <g transform="translate(184 168)">
      <rect width="72" height="88" fill="${css(P.butter)}"/>
      ${bicycleArt(36, 42, 0.51, css(P.navy))}
      <text x="36" y="70" text-anchor="middle" font-family="${FONT}" font-size="12" fill="${css(P.navy)}">자전거 용품</text>
    </g>
    <g transform="translate(0 192)">
      <rect width="96" height="64" rx="4" fill="${css(P.ivory)}"/>
      <g text-anchor="middle" font-family="${FONT}" fill="${css(P.navy)}">
        <text x="48" y="25" font-size="17">수리 접수</text><text x="48" y="46" font-size="12">10:00~19:00</text>
      </g>
    </g>
  </svg>`, 256, 256);

  // The door leaf's outside face is exactly the catalog entrance plane.
  const dx = row.entrance.x, dz = row.entrance.z;
  const shellFront = dz - 0.07, shellW = W - 0.48, shellD = D - 0.7071;
  const shellZ = shellFront - shellD / 2, shellBack = shellFront - shellD;
  b('concrete', 0, 0.08, shellZ, shellW, 0.16, shellD);
  b('wall', 0, 2.255, shellZ, shellW, 4.15, shellD, { uv: 1.6, res: 1.05 });
  b('brick', 0, 0.365, shellZ, shellW + 0.016, 0.37, shellD + 0.016, { uv: 1.2, res: 1.0 });
  b('ivory', 0, 0.575, shellZ, shellW + 0.035, 0.045, shellD + 0.035);
  for (const sx of [-1, 1]) {
    b('ivory', sx * (shellW / 2 - 0.045), 2.25, shellFront + 0.015, 0.09, 4.10, 0.055);
    b('ivory', sx * (shellW / 2 - 0.045), 2.25, shellBack - 0.015, 0.09, 4.10, 0.055);
  }
  b('ivory', 0, 4.305, shellZ, shellW + 0.09, 0.09, shellD + 0.07);

  // A flat roof with a real low parapet, all coping inside the exact envelope.
  b('slate', 0, 4.34, 0, W, 0.14, D);
  for (const sz of [-1, 1]) {
    b('wall', 0, 4.50, sz * (D / 2 - 0.075), W - 0.15, 0.18, 0.12);
    b('ivory', 0, 4.605, sz * (D / 2 - 0.075), W, 0.03, 0.15);
  }
  for (const sx of [-1, 1]) {
    b('wall', sx * (W / 2 - 0.075), 4.50, 0, 0.12, 0.18, D - 0.15);
    b('ivory', sx * (W / 2 - 0.075), 4.605, 0, 0.15, 0.03, D - 0.15);
  }
  // Offset toward the rear-left, as on the original roof.
  const capX = -0.80, capZ = -0.75;
  b('wall', capX, 4.72, capZ, 2.16, 0.64, 2.10, { uv: 1.3 });
  b('ivory', capX, 5.035, capZ, 2.22, 0.06, 2.16);
  const capRoof = prism(M.slate, M.wall, capX, 5.04, capZ, 2.40, 2.34, 0.65,
    { ridge: 'x', slab: 0.065, res: 1.2, uv: 1.8 });
  const roofTop = Math.max(...capRoof.flatMap(p => p.positions.filter((_, i) => i % 3 === 1)));
  for (const p of capRoof) transform(p, { move: [0, H - roofTop, 0] });
  // Bake both roof slopes as one surface; separate broad bounding boxes would
  // cast false patches onto one another across the ridge.
  const [slopeA, slopeB] = capRoof;
  const slopeOffset = slopeA.positions.length / 3;
  slopeA.positions.push(...slopeB.positions);
  slopeA.normals.push(...slopeB.normals); slopeA.uvs.push(...slopeB.uvs);
  slopeA.indices.push(...slopeB.indices.map(i => i + slopeOffset));
  slopeA.box = {
    min: slopeA.box.min.map((v, k) => Math.min(v, slopeB.box.min[k])),
    max: slopeA.box.max.map((v, k) => Math.max(v, slopeB.box.max[k])),
  };
  allParts().splice(allParts().indexOf(slopeB), 1);
  soft('slate', capX, H - 0.022, capZ, 2.40, 0.044, 0.09, 0.014);

  // Retain the substantial terracotta veranda and its two slim timber posts.
  const canopyFront = D / 2, canopyY = 2.54, canopyDepth = 0.90;
  b('canopy', 0, canopyY, canopyFront - canopyDepth / 2, W, 0.16, canopyDepth, { uv: 1.55 });
  for (const sx of [-1, 1]) {
    b('canopy', sx * (W / 2 - 0.20), canopyY, shellZ, 0.40, 0.16, shellD + 0.10, { uv: 1.55 });
    b('wood', sx * 2.58, 1.27, canopyFront - 0.13, 0.075, 2.46, 0.075);
    b('ivory', sx * 2.58, 0.06, canopyFront - 0.13, 0.15, 0.12, 0.15);
    b('clay', sx * 2.58, 2.47, canopyFront - 0.13, 0.13, 0.14, 0.15);
  }
  b('clay', 0, 2.535, canopyFront - 0.045, W, 0.17, 0.09);
  for (let i = 0; i < 15; i++) {
    const stripeW = W / 15, x = -W / 2 + (i + 0.5) * stripeW;
    b(i % 2 ? 'ivory' : 'peach', x, 2.435, canopyFront - 0.02, stripeW - 0.006, 0.075, 0.025);
  }

  // Sign remains below the upper sills and above the veranda.
  soft('teal', 0, 2.98, shellFront + 0.095, 4.14, 0.54, 0.10, 0.035);
  decal(M.sign, 0, 2.98, shellFront + 0.148, 4.04, 0.50, '+z');

  // Face helpers also handle the rear correctly; glass sits outside the dark
  // backing, so no opaque box can bury it.
  function face(facing) {
    const side = facing.endsWith('x'), s = facing[0] === '+' ? 1 : -1;
    const at = (u, y, off) => side
      ? [s * (shellW / 2 + off), y, u]
      : [u, y, (s > 0 ? shellFront : shellBack) + s * off];
    return {
      at,
      b: (m, u, y, off, w, h, t) => b(m, ...at(u, y, off), side ? t : w, h, side ? w : t),
      glass: (u, y, off, w, h) => decal(M.glass, ...at(u, y, off), w, h, facing),
      art: (u, y, off, w, h, tile) => stamp(...at(u, y, off), w, h, facing, tile),
    };
  }
  function windowAt(facing, u, y, width, height, tile, cross = true) {
    const f = face(facing);
    f.b('dark', u, y, 0.018, width + 0.16, height + 0.16, 0.07);
    f.glass(u, y, 0.057, width, height);
    if (tile) f.art(u, y, 0.061, width - 0.025, height - 0.025, tile);
    for (const s of [-1, 1]) f.b('ivory', u + s * (width / 2 + 0.035), y, 0.07, 0.07, height + 0.14, 0.075);
    for (const yy of [y - height / 2 - 0.035, y + height / 2 + 0.035]) f.b('ivory', u, yy, 0.07, width + 0.14, 0.07, 0.075);
    if (cross) {
      f.b('ivory', u, y, 0.085, 0.035, height, 0.04);
      f.b('ivory', u, y - 0.06, 0.085, width, 0.035, 0.04);
    }
    f.b('white', u, y - height / 2 - 0.10, 0.09, width + 0.24, 0.075, 0.19);
    f.b('steel', u, y - height / 2 - 0.155, 0.10, width + 0.25, 0.025, 0.20);
    return f;
  }
  for (const x of [-1.62, 0, 1.62]) windowAt('+z', x, 3.83, 1.04, 0.72, [0, 112, 96, 72]);
  windowAt('+z', -1.58, 1.40, 1.38, 1.13, [0, 0, 128, 104], false);
  windowAt('+z', 1.56, 1.40, 1.38, 1.13, [128, 0, 128, 104], false);
  for (const x of [-1.58, 1.56]) {
    b('steel', x, 2.105, shellFront + 0.07, 1.58, 0.12, 0.12);
    for (const yy of [2.08, 2.115, 2.15]) b('ivory', x, yy, shellFront + 0.135, 1.48, 0.012, 0.018);
  }
  windowAt('+x', 0.95, 1.42, 1.02, 0.89, [0, 0, 128, 104], false);
  windowAt('+x', -0.70, 3.68, 1.04, 0.75);
  windowAt('-x', 0.85, 1.42, 1.05, 0.85, [128, 0, 128, 104], false);
  windowAt('-x', -0.55, 3.68, 1.04, 0.75);
  windowAt('-z', -1.20, 3.66, 1.06, 0.76);
  windowAt('-z', -1.24, 1.41, 1.04, 0.83);

  // Small planted sills brighten the side elevations without crowding the
  // main lettering. Each box has a bottom, brackets, foliage and five blooms.
  for (const [facing, u] of [['+x', -0.70], ['-x', -0.55]]) {
    const f = face(facing);
    f.b('wood', u, 3.075, 0.14, 0.82, 0.16, 0.16);
    for (const du of [-0.27, 0.27]) f.b('steel', u + du, 3.025, 0.09, 0.035, 0.22, 0.18);
    f.b('sage', u, 3.185, 0.15, 0.77, 0.07, 0.14);
    for (let i = 0; i < 5; i++) {
      f.b(i % 2 ? 'peach' : 'butter', u - 0.30 + i * 0.15, 3.245 + i % 2 * 0.025, 0.15, 0.075, 0.065, 0.075);
    }
  }
  const sideShop = face('+x');
  sideShop.b('wood', 0.95, 2.99, 0.075, 0.48, 0.57, 0.09);
  sideShop.art(0.95, 2.99, 0.123, 0.44, 0.53, [184, 168, 72, 88]);

  // Teal public door, a horizontal push bar, an open sign and two ascending steps.
  b('dark', dx, 1.19, dz - 0.045, 1.04, 2.18, 0.09);
  b('teal', dx, 1.19, dz - 0.025, 0.86, 2.06, 0.05);
  for (const s of [-1, 1]) b('ivory', dx + s * 0.475, 1.19, dz - 0.005, 0.09, 2.18, 0.075);
  b('ivory', dx, 2.27, dz - 0.005, 1.04, 0.09, 0.075);
  decal(M.glass, dx, 1.59, dz + 0.002, 0.67, 1.02, '+z');
  b('ivory', dx, 1.055, dz + 0.016, 0.72, 0.035, 0.025);
  for (const x of [dx - 0.18, dx + 0.18]) b('steel', x, 1.11, dz + 0.044, 0.025, 0.04, 0.07);
  b('steel', dx, 1.11, dz + 0.083, 0.39, 0.028, 0.028);
  b('steel', dx, 0.34, dz + 0.01, 0.69, 0.13, 0.025);
  b('concrete', dx, 0.04, dz + 0.26, 1.22, 0.08, 0.30);
  b('concrete', dx, 0.08, dz + 0.10, 1.08, 0.16, 0.30);
  b('dark', dx, 0.165, dz + 0.09, 0.78, 0.01, 0.17);
  stamp(dx - 0.10, 1.65, dz + 0.012, 0.34, 0.22, '+z', [104, 112, 72, 48]);
  b('navy', dx - 0.69, 2.23, shellFront + 0.09, 0.37, 0.25, 0.055);
  stamp(dx - 0.69, 2.23, shellFront + 0.12, 0.35, 0.23, '+z', [184, 112, 72, 48]);
  b('dark', dx + 0.69, 2.23, shellFront + 0.09, 0.18, 0.23, 0.10);
  b('butter', dx + 0.69, 2.23, shellFront + 0.15, 0.12, 0.15, 0.025);
  b('navy', dx + 0.69, 2.36, shellFront + 0.13, 0.21, 0.035, 0.16);

  // Back service entrance, with its own threshold, lamp and visible window.
  const rear = face('-z'), serviceX = 0.95;
  rear.b('ivory', serviceX, 1.10, 0.025, 0.98, 2.12, 0.065);
  rear.b('teal', serviceX, 1.10, 0.07, 0.81, 1.97, 0.04);
  rear.glass(serviceX, 1.54, 0.093, 0.59, 0.76);
  rear.b('steel', serviceX - 0.25, 1.06, 0.115, 0.025, 0.29, 0.04);
  rear.b('concrete', serviceX, 0.06, 0.085, 1.08, 0.12, 0.23);
  rear.b('navy', serviceX, 2.28, 0.07, 0.43, 0.22, 0.055);
  rear.art(serviceX, 2.28, 0.101, 0.41, 0.20, [0, 192, 96, 64]);
  rear.b('dark', serviceX + 0.65, 1.91, 0.07, 0.14, 0.19, 0.10);
  rear.b('butter', serviceX + 0.65, 1.91, 0.126, 0.08, 0.12, 0.02);
  // Rear ventilation hood, mail slot and electricity meter are all wall fixed.
  rear.b('steel', 0.95, 3.62, 0.035, 0.56, 0.36, 0.07);
  rear.b('dark', 0.95, 3.62, 0.074, 0.46, 0.27, 0.014);
  for (let i = 0; i < 4; i++) rear.b('ivory', 0.95, 3.515 + i * 0.07, 0.09, 0.47, 0.022, 0.026);
  rear.b('steel', 0.95, 3.83, 0.075, 0.61, 0.045, 0.15);
  rear.b('peach', 0.19, 1.48, 0.04, 0.26, 0.32, 0.08);
  rear.b('dark', 0.19, 1.54, 0.084, 0.18, 0.022, 0.012);
  rear.b('ivory', 1.91, 1.25, 0.045, 0.30, 0.43, 0.09);
  rear.b('navy', 1.91, 1.34, 0.094, 0.19, 0.12, 0.012);
  rear.b('steel', 1.91, 1.07, 0.04, 0.045, 0.09, 0.045);

  // Condenser is attached to the side wall on steel brackets, within W.
  const acX = shellW / 2 + 0.075, acZ = -1.37;
  soft('ivory', acX, 1.96, acZ, 0.24, 0.58, 0.77, 0.025);
  tube('dark', acX + 0.128, 1.96, acZ + 0.09, 0.19, 0.016, 'x', 12);
  tube('steel', acX + 0.14, 1.96, acZ + 0.09, 0.13, 0.01, 'x', 10);
  for (const y of [1.80, 1.88, 1.96, 2.04, 2.12]) b('ivory', acX + 0.149, y, acZ + 0.09, 0.018, 0.018, 0.34);
  for (const z of [acZ - 0.28, acZ + 0.28]) {
    b('steel', acX, 1.64, z, 0.27, 0.045, 0.055);
    b('steel', shellW / 2 + 0.025, 1.73, z, 0.035, 0.22, 0.055);
  }
  for (const sx of [-1, 1]) {
    const px = sx * (shellW / 2 + 0.055), pz = shellBack + 0.17;
    tube('teal', px, 2.28, pz, 0.033, 4.20);
    for (const y of [0.52, 1.50, 2.75, 3.95]) b('steel', px, y, pz, 0.085, 0.035, 0.09);
    tube('teal', px, 0.15, pz - 0.04, 0.034, 0.12, 'z');
    b('steel', sx * (W / 2 - 0.15), 4.39, shellZ, 0.055, 0.08, shellD);
  }

  // Rooftop tank on a plinth, connected pipe, and two short exhaust cowls.
  b('concrete', 1.64, 4.46, -1.55, 0.77, 0.10, 0.74);
  tube('teal', 1.64, 4.81, -1.55, 0.31, 0.60, 'y', 12);
  for (const y of [4.57, 4.82, 5.07]) tube('steel', 1.64, y, -1.55, 0.315, 0.035, 'y', 12);
  tube('ivory', 1.64, 5.13, -1.55, 0.33, 0.05, 'y', 12);
  tube('steel', 1.95, 4.52, -1.55, 0.027, 0.29, 'x');
  for (const x of [0.82, 1.24]) {
    tube('steel', x, 4.62, 0.75, 0.065, 0.42);
    tube('slate', x, 4.85, 0.75, 0.12, 0.045);
  }

  function beam(x1, y1, x2, y2, z, thickness, material) {
    const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
    const p = b(material, cx, cy, z, Math.hypot(x2 - x1, y2 - y1), thickness, thickness);
    transform(p, { rotZ: Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI, about: [cx, cy, z] });
    return p;
  }
  // An adult bicycle: open tyres, spokes, two frame triangles, fork, saddle,
  // kickstand, a basket, bell and small reflectors. Both wheels meet the ground.
  const bx = -1.63, bz = 2.40, wheelY = 0.292, wheelRadius = 0.27;
  const rx = bx - 0.43, fx = bx + 0.43;
  for (const x of [rx, fx]) {
    ring(M.tyre, x, wheelY, bz, wheelRadius, 0.022);
    ring(M.steel, x, wheelY, bz + 0.013, wheelRadius - 0.031, 0.008);
    tube('steel', x, wheelY, bz, 0.026, 0.085, 'z');
    for (let i = 0; i < 4; i++) {
      const spoke = b('steel', x, wheelY, bz + 0.021, 0.47, 0.008, 0.008);
      transform(spoke, { rotZ: i * 45, about: [x, wheelY, bz + 0.021] });
    }
  }
  const crankX = bx - 0.02, crankY = 0.33, saddleX = bx - 0.19, saddleY = 0.72, headX = bx + 0.28;
  for (const [x1, y1, x2, y2] of [
    [rx, wheelY, saddleX, saddleY], [saddleX, saddleY, crankX, crankY],
    [crankX, crankY, rx, wheelY], [saddleX, saddleY, headX, 0.72],
    [headX, 0.72, crankX, crankY], [headX, 0.72, fx, wheelY],
  ]) beam(x1, y1, x2, y2, bz + 0.041, 0.037, 'teal');
  beam(saddleX, saddleY, saddleX - 0.02, 0.81, bz + 0.041, 0.025, 'steel');
  soft('dark', saddleX - 0.03, 0.825, bz + 0.041, 0.23, 0.045, 0.13, 0.015);
  beam(headX, 0.72, headX + 0.02, 0.86, bz + 0.041, 0.025, 'steel');
  b('dark', headX + 0.02, 0.87, bz + 0.041, 0.25, 0.03, 0.035);
  tube('butter', headX - 0.01, 0.90, bz + 0.041, 0.025, 0.025);
  tube('steel', crankX, crankY, bz + 0.066, 0.07, 0.018, 'z');
  beam(crankX, crankY, crankX + 0.10, crankY - 0.055, bz + 0.083, 0.018, 'steel');
  b('dark', crankX + 0.10, crankY - 0.055, bz + 0.083, 0.10, 0.025, 0.035);
  beam(crankX, crankY, crankX + 0.12, 0.025, bz - 0.045, 0.015, 'steel');
  b('butter', fx + 0.04, 0.59, bz + 0.045, 0.06, 0.05, 0.045);
  b('clay', rx - 0.045, 0.60, bz + 0.045, 0.055, 0.04, 0.045);
  b('wood', bx + 0.47, 0.72, bz, 0.24, 0.025, 0.20);
  for (const x of [bx + 0.36, bx + 0.58]) b('wood', x, 0.79, bz, 0.025, 0.14, 0.20);
  for (const z of [bz - 0.09, bz + 0.09]) b('wood', bx + 0.47, 0.79, z, 0.24, 0.14, 0.025);
  for (let i = 0; i < 4; i++) b('ivory', bx + 0.38 + i * 0.06, 0.79, bz + 0.105, 0.012, 0.13, 0.012);

  // A simple anchored U rack beside a clear doorway.
  for (const x of [0.73, 1.13]) {
    tube('steel', x, 0.29, 2.36, 0.022, 0.58);
    b('steel', x, 0.018, 2.36, 0.10, 0.035, 0.13);
  }
  tube('steel', 0.93, 0.58, 2.36, 0.022, 0.40, 'x');

  // Proper A-frame board, with its text in the same proportions as the face.
  const boardX = 1.88, boardZ = 2.39;
  for (const s of [-1, 1]) for (const sx of [-1, 1]) {
    const leg = b('wood', boardX + sx * 0.23, 0.355, boardZ + s * 0.075, 0.035, 0.71, 0.035);
    transform(leg, { rotX: s * 12, about: [boardX, 0.71, boardZ] });
    transform(leg, { move: [0, -leg.box.min[1], 0] });
  }
  b('wood', boardX, 0.43, boardZ + 0.092, 0.52, 0.60, 0.05);
  stamp(boardX, 0.43, boardZ + 0.12, 0.47, 0.56, '+z', [104, 168, 72, 88]);
  tube('steel', boardX, 0.73, boardZ, 0.018, 0.53, 'x');
  tube('clay', 2.34, 0.15, 2.30, 0.14, 0.30);
  tube('ivory', 2.34, 0.31, 2.30, 0.15, 0.04);
  tube('sage', 2.34, 0.49, 2.30, 0.018, 0.34);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2;
    const leaf = b(i % 2 ? 'mint' : 'sage', 2.34 + Math.cos(a) * 0.06,
      0.47 + (i % 3) * 0.055, 2.30 + Math.sin(a) * 0.06, 0.17, 0.045, 0.075);
    transform(leaf, { rotZ: i % 2 ? -25 : 25, rotY: i * 72, about: [2.34, 0.47, 2.30] });
  }
  // Rear recycling bins stay in the shallow strip between wall and footprint.
  for (const [i, x] of [-0.26, 0.22].entries()) {
    b(i ? 'mint' : 'peach', x, 0.22, shellBack - 0.10, 0.37, 0.44, 0.18);
    b('ivory', x, 0.455, shellBack - 0.10, 0.40, 0.045, 0.20);
    b('navy', x, 0.28, shellBack - 0.195, 0.18, 0.13, 0.012);
    b('steel', x, 0.455, shellBack - 0.10, 0.12, 0.025, 0.055);
  }

  return {
    materials,
    textures: [
      await plasterTexture(P.cream, { size: 256, seed: 37 }),
      await roofTexture(P.clay, { size: 256, rows: 8, seed: 43 }),
      await brickTexture(P.clay, { size: 256, rows: 9, mortar: P.sand, seed: 47 }),
      await glassTexture({ tint: P.sky, curtain: P.ivory, seed: 59, size: 128 }),
      detailTexture, signTexture,
    ],
    bake: { rays: 48, far: 0.65, strength: 0.38 },
  };
}

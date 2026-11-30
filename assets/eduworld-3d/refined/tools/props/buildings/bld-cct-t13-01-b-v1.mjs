// Harbor control center B: keep the tall solid tower, offset low service wing,
// and rooftop beacon mast, adding the language of a working neighborhood VTS.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, concreteTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';

const rgba = (c) => [...c.map((v) => v / 255), 1];
const hex = (c) => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
const soft = { seg: 1, res: 16 };

function signsAndRooms() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" font-family="WenQuanYi Zen Hei">
    <rect width="256" height="256" fill="${c.ivory}"/>
    <g transform="translate(0 0)">
      <rect width="128" height="128" fill="${c.navy}"/><rect x="5" y="5" width="118" height="118" rx="5" fill="${c.sky}"/>
      <path d="M5 73h118v50H5z" fill="${c.teal}"/><path d="M8 78h112v13H8z" fill="${c.navy}"/>
      <path d="M9 94l22-8 15 8 19-18 14 10 17-17 22 13" fill="none" stroke="${c.ivory}" stroke-width="3"/>
      <path d="M10 116h108M23 106h16v12H23zM71 101h18v17H71z" fill="${c.sand}"/>
      <rect x="12" y="12" width="42" height="31" rx="3" fill="${c.navy}"/><path d="M18 35l9-13 7 8 7-10 8 6" fill="none" stroke="${c.butter}" stroke-width="2"/>
      <rect x="65" y="13" width="50" height="29" rx="3" fill="${c.navy}"/><path d="M70 35l10-9 8 5 8-13 13 10" fill="none" stroke="${c.mint}" stroke-width="2"/>
      <path d="M10 57h108M25 44v31m39-31v31m40-31v31" stroke="${c.ivory}" stroke-width="3"/>
    </g>
    <g transform="translate(128 0)">
      <rect width="128" height="128" fill="${c.sky}"/><path d="M0 76h128v52H0z" fill="${c.teal}"/>
      <path d="M5 84h116M9 94h110M15 107h99" stroke="${c.navy}" stroke-width="2"/>
      <path d="M18 116l13-20 12 9 14-26 15 23 17-14 20 13" fill="none" stroke="${c.butter}" stroke-width="3"/>
      <path d="M40 73V30h48v43M43 34h42v35H43z" fill="${c.cream}" stroke="${c.navy}" stroke-width="3"/>
      <rect x="49" y="40" width="30" height="18" fill="${c.navy}"/><path d="M51 54l7-7 6 4 8-8 5 4" fill="none" stroke="${c.mint}" stroke-width="2"/>
      <path d="M48 64h31m-23 9v8m16-8v8" stroke="${c.navy}" stroke-width="3"/>
      <path d="M4 13h120" stroke="${c.ivory}" stroke-width="7" opacity=".35"/>
    </g>
    <g transform="translate(0 128)">
      <rect width="128" height="64" fill="${c.navy}"/><rect x="3" y="3" width="122" height="58" rx="4" fill="${c.teal}"/>
      <text x="64" y="28" text-anchor="middle" font-size="17" fill="${c.ivory}">VTS · 24시간</text>
      <text x="64" y="49" text-anchor="middle" font-size="13" fill="${c.butter}">항로 감시 · 안전 운항</text>
    </g>
    <g transform="translate(128 128)">
      <rect width="64" height="64" rx="4" fill="${c.navy}"/><text x="32" y="23" text-anchor="middle" font-size="12" fill="${c.mint}">항만로</text>
      <text x="32" y="51" text-anchor="middle" font-size="25" font-weight="bold" fill="${c.ivory}">13-01</text>
    </g>
    <g transform="translate(192 128)">
      <rect width="64" height="64" rx="4" fill="${c.cream}"/><rect x="5" y="6" width="54" height="52" rx="3" fill="${c.teal}"/>
      <text x="32" y="25" text-anchor="middle" font-size="12" fill="${c.ivory}">관제동</text>
      <text x="32" y="44" text-anchor="middle" font-size="11" fill="${c.butter}">관계자 출입</text>
    </g>
    <g transform="translate(0 192)">
      <rect width="128" height="64" fill="${c.cream}"/><rect x="4" y="4" width="120" height="56" rx="5" fill="${c.navy}"/>
      <text x="64" y="29" text-anchor="middle" font-size="17" fill="${c.ivory}">항만관제센터</text>
      <text x="64" y="49" text-anchor="middle" font-size="12" fill="${c.mint}">직원 출입 · B동</text>
    </g>
    <g transform="translate(128 192)">
      <rect width="128" height="64" fill="${c.sand}"/><path d="M13 50h102M18 42h15V19h28v23h10V13h33v29" fill="none" stroke="${c.teal}" stroke-width="4"/>
      <circle cx="88" cy="31" r="10" fill="${c.ivory}" stroke="${c.navy}" stroke-width="2"/><path d="M88 31l5-5m-5 5v-7" stroke="${c.navy}" stroke-width="2"/>
      <text x="64" y="59" text-anchor="middle" font-size="10" fill="${c.navy}">해안 통신망</text>
    </g>
  </svg>`;
  return drawing(svg, 256, 256);
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const { x: ex, z: ez } = row.entrance;
  const materials = [];
  const mat = (name, color, texture) => {
    materials.push({ name, ...(color ? { color: rgba(color) } : {}), ...(texture === undefined ? {} : { texture }) });
    return materials.length - 1;
  };
  const WALL = mat('Warm sea-salt plaster', null, 0);
  const STONE = mat('Harbor concrete and sill stone', null, 1);
  const ROOF = mat('Blue-grey service roof membrane', null, 2);
  const GLASS = mat('Opaque reflected harbor glazing', null, 3);
  const SIGN = mat('Korean harbor control signboard', null, 4);
  const ATLAS = mat('Control-room illustrations and site plates', null, 5);
  const IVORY = mat('Ivory window frames and roof trim', P.ivory);
  const TEAL = mat('Harbor teal doors and equipment', P.teal);
  const NAVY = mat('Deep blue recesses and rubber', P.navy);
  const STEEL = mat('Matte aluminium fittings', P.steel);
  const BRASS = mat('Warm brass handles and lamps', P.brass);
  const MINT = mat('Mint service equipment', P.mint);
  const SAGE = mat('Sage planters and foliage', P.sage);
  const CLAY = mat('Muted terracotta pots', P.clay);
  const WOOD = mat('Pale timber bench', P.sand);
  const BUTTER = mat('Warm entrance and mast lights', P.butter);
  const BLUSH = mat('Mast warning beacon', P.blush);
  const textures = [
    await plasterTexture(P.cream, { size: 256, seed: 139 }),
    await concreteTexture(P.sand, { size: 128, joint: 0.5, seed: 149 }),
    await roofTexture(P.navy, { size: 128, rows: 7, seed: 157 }),
    await glassTexture({ tint: P.sky, curtain: P.ivory, seed: 163, size: 128 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="104">
      <rect width="512" height="104" rx="10" fill="${hex(P.teal)}"/>
      <rect x="4" y="4" width="504" height="96" rx="8" fill="${hex(P.navy)}" stroke="${hex(P.ivory)}" stroke-width="3"/>
      <path d="M20 70q26-36 53 0M23 75h48M45 54V35m-12 9h24" fill="none" stroke="${hex(P.mint)}" stroke-width="4"/>
      <circle cx="45" cy="56" r="13" fill="none" stroke="${hex(P.butter)}" stroke-width="2"/>
      <text x="302" y="56" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="39" font-weight="bold" fill="${hex(P.ivory)}">항만관제센터</text>
      <text x="302" y="82" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" letter-spacing="2" fill="${hex(P.mint)}">B · 확장 관제동   |   HARBOR VTS</text>
    </svg>`, 512, 104),
    await signsAndRooms(),
  ];

  function patch(x, y, z, w, h, facing, region) {
    const part = decal(ATLAS, x, y, z, w, h, facing);
    for (let i = 0; i < part.uvs.length; i += 2) {
      part.uvs[i] = (region[0] + part.uvs[i] * region[2]) / 256;
      part.uvs[i + 1] = (region[1] + part.uvs[i + 1] * region[3]) / 256;
    }
    return part;
  }

  function window(x, y, z, w, h, facing = '+z', scene = null) {
    const alongZ = facing.endsWith('z'), sign = facing.startsWith('-') ? -1 : 1;
    const front = 0.045;
    const slab = (m, offset, ww, hh, dd) => box(m,
      x + (alongZ ? 0 : sign * offset), y, z + (alongZ ? sign * offset : 0),
      alongZ ? ww : dd, hh, alongZ ? dd : ww);
    slab(NAVY, 0.025, w + 0.14, h + 0.14, 0.085);
    if (scene) patch(x + (alongZ ? 0 : sign * 0.078), y, z + (alongZ ? sign * 0.078 : 0), w - 0.09, h - 0.09, facing, scene);
    else decal(GLASS, x + (alongZ ? 0 : sign * 0.078), y, z + (alongZ ? sign * 0.078 : 0), w - 0.09, h - 0.09, facing);
    // Sturdy painted surround, a transom, central mullion and projecting sill.
    for (const s of [-1, 1]) slab(IVORY, front, 0.055, h + 0.03, 0.07);
    const sideOffset = alongZ ? w / 2 : w / 2;
    if (alongZ) {
      for (const s of [-1, 1]) box(IVORY, x + s * sideOffset, y, z + sign * front, 0.055, h + 0.03, 0.07);
      box(IVORY, x, y + h / 2, z + sign * front, w + 0.08, 0.055, 0.07);
      box(IVORY, x, y - h / 2, z + sign * front, w + 0.08, 0.055, 0.07);
      box(IVORY, x, y, z + sign * front, 0.045, h, 0.07);
      box(STONE, x, y - h / 2 - 0.07, z + sign * 0.085, w + 0.24, 0.10, 0.23);
    } else {
      for (const s of [-1, 1]) box(IVORY, x + sign * front, y, z + s * sideOffset, 0.07, h + 0.03, 0.055);
      box(IVORY, x + sign * front, y + h / 2, z, 0.07, 0.055, w + 0.08);
      box(IVORY, x + sign * front, y - h / 2, z, 0.07, 0.055, w + 0.08);
      box(IVORY, x + sign * front, y, z, 0.07, h, 0.045);
      box(STONE, x + sign * 0.085, y - h / 2 - 0.07, z, 0.23, 0.10, w + 0.24);
    }
  }

  function plant(x, z) {
    cylinder(CLAY, x, 0.34, z, 0.20, 0.36, { seg: 10, res: 1 });
    cylinder(IVORY, x, 0.52, z, 0.225, 0.07, { seg: 10, res: 1 });
    cylinder(NAVY, x, 0.56, z, 0.18, 0.018, { seg: 8, res: 1 });
    for (const [dx, dz, y] of [[-0.09, 0.02, 0.72], [0.08, 0.06, 0.78], [0.02, -0.07, 0.90]]) {
      const leaf = roundedBox(SAGE, x + dx, y, z + dz, 0.20, 0.34, 0.17, 0.075, soft);
      transform(leaf, { rotZ: dx * 90, about: [x + dx, y, z + dz] });
    }
  }

  // A thin full-footprint plinth preserves the original spread, while the
  // taller tower and offset extension retain the characteristic two-part form.
  box(STONE, 0, 0.08, 0, W, 0.16, D, { uv: 1.6 });
  const towerBack = -1.70, towerFront = ez;
  const towerW = 5.20, towerD = towerFront - towerBack;
  const towerZ = (towerFront + towerBack) / 2;
  box(WALL, ex, (0.16 + 8.52) / 2, towerZ, towerW, 8.36, towerD, { uv: 1.8, res: 0.95 });
  box(STONE, ex, 0.25, towerZ, towerW + 0.06, 0.18, towerD + 0.06, { uv: 1.4 });

  // The low service wing forms the broad right-hand shoulder and its framed
  // dark roof deck, matching the original extension rather than a new annex.
  const wingMinX = ex + 0.10, wingMaxX = W / 2, wingW = wingMaxX - wingMinX;
  const wingX = (wingMinX + wingMaxX) / 2, wingBack = -1.70, wingFront = 0.99;
  const wingZ = (wingFront + wingBack) / 2, wingD = wingFront - wingBack;
  box(WALL, wingX, 1.15, wingZ, wingW, 1.98, wingD, { uv: 1.45, res: 0.8 });
  box(ROOF, wingX, 2.19, wingZ, wingW, 0.12, wingD, { uv: 1.2 });
  // Parapet is deliberately low, leaving the dark roof inset visible as in the source.
  box(WALL, wingX, 2.36, wingFront - 0.055, wingW, 0.24, 0.11);
  box(WALL, wingX, 2.36, wingBack + 0.055, wingW, 0.24, 0.11);
  box(WALL, wingMinX + 0.055, 2.36, wingZ, 0.11, 0.24, wingD - 0.22);
  box(WALL, wingMaxX - 0.055, 2.36, wingZ, 0.11, 0.24, wingD - 0.22);
  box(IVORY, wingX, 2.495, wingFront - 0.055, wingW + 0.03, 0.035, 0.14);
  box(IVORY, wingX, 2.495, wingBack + 0.055, wingW + 0.03, 0.035, 0.14);
  box(IVORY, wingMinX + 0.055, 2.495, wingZ, 0.14, 0.035, wingD - 0.18);
  box(IVORY, wingMaxX - 0.055, 2.495, wingZ, 0.14, 0.035, wingD - 0.18);

  // Broad coping and shallow roof fascia echo the original upper overhang.
  roundedBox(IVORY, ex, 8.61, 0.07, 6.29, 0.18, 3.58, 0.035, soft);
  box(ROOF, ex, 8.715, 0.07, 6.08, 0.035, 3.38);
  for (const z of [-1.70, 1.78]) box(TEAL, ex, 8.55, z, 6.12, 0.10, 0.075);

  // Actual front door sits on the supplied entrance coordinate and faces +Z.
  box(NAVY, ex, 1.18, ez + 0.045, 1.20, 2.28, 0.14);
  box(TEAL, ex, 1.17, ez + 0.125, 1.02, 2.08, 0.08);
  decal(GLASS, ex, 1.52, ez + 0.171, 0.82, 0.76, '+z');
  box(IVORY, ex, 1.52, ez + 0.184, 0.045, 0.82, 0.04);
  box(IVORY, ex, 1.91, ez + 0.184, 0.86, 0.045, 0.04);
  box(TEAL, ex, 0.55, ez + 0.176, 0.90, 0.62, 0.045);
  box(IVORY, ex, 0.86, ez + 0.195, 0.90, 0.045, 0.035);
  for (const side of [-1, 1]) {
    box(IVORY, ex + side * 0.49, 1.18, ez + 0.18, 0.055, 2.18, 0.08);
    box(BRASS, ex + side * 0.32, 1.12, ez + 0.205, 0.035, 0.32, 0.035);
  }
  box(STONE, ex, 0.23, ez + 0.10, 1.32, 0.14, 0.34);
  box(STONE, ex, 0.31, ez + 0.38, 1.20, 0.14, 0.26);
  box(STONE, ex, 0.39, ez + 0.62, 1.10, 0.14, 0.22);
  roundedBox(TEAL, ex, 2.36, ez + 0.20, 1.52, 0.14, 0.50, 0.035, soft);
  box(IVORY, ex, 2.285, ez + 0.30, 1.30, 0.025, 0.24);

  // Door light, intercom and the facility number sit beside the entrance.
  box(NAVY, ex - 0.76, 1.86, ez + 0.08, 0.20, 0.32, 0.12);
  roundedBox(BUTTER, ex - 0.76, 1.86, ez + 0.15, 0.13, 0.21, 0.055, 0.024, soft);
  box(TEAL, ex + 0.77, 1.43, ez + 0.09, 0.15, 0.25, 0.10);
  box(BRASS, ex + 0.77, 1.47, ez + 0.15, 0.07, 0.035, 0.025);
  box(NAVY, ex + 1.67, 1.92, wingFront + 0.04, 0.56, 0.36, 0.07);
  patch(ex + 1.67, 1.92, wingFront + 0.08, 0.49, 0.29, '+z', [128, 128, 64, 64]);

  // Big Korean name sign: high contrast, legible lettering, and a simple
  // abstract beacon mark rather than a copied real-world logo.
  roundedBox(NAVY, ex, 3.00, towerFront + 0.065, 3.72, 0.78, 0.15, 0.045, soft);
  decal(SIGN, ex, 3.00, towerFront + 0.145, 3.58, 0.66, '+z');
  for (const side of [-1, 1]) box(IVORY, ex + side * 1.84, 3.00, towerFront + 0.14, 0.035, 0.56, 0.035);

  // Lower wing windows look into a small harbor office and a chart room.
  window(0.73, 1.40, wingFront + 0.015, 1.02, 0.86, '+z', [0, 0, 128, 128]);
  window(2.35, 1.40, wingFront + 0.015, 1.03, 0.86, '+z', [128, 0, 128, 128]);
  // Warm, thin upper control-room band is the landmark's working face.
  for (let i = 0; i < 4; i++) {
    const x = ex - 1.62 + i * 1.08;
    window(x, 7.40, towerFront + 0.01, 0.96, 1.08, '+z', i % 2 ? [128, 0, 128, 128] : [0, 0, 128, 128]);
  }
  // Tall tower side glazing: small rooms, separated by broad plaster piers.
  for (const side of [-1, 1]) {
    const x = ex + side * (towerW / 2 + 0.005);
    for (const [z, y] of [[-1.12, 3.46], [-0.12, 4.95], [0.70, 6.17]]) {
      window(x, y, z, 0.62, 0.82, side > 0 ? '+x' : '-x', [0, 0, 128, 128]);
    }
  }
  for (const x of [ex - 1.63, ex - 0.12, ex + 1.38]) window(x, 5.18, -1.705, 0.82, 0.98, '-z', [128, 0, 128, 128]);

  // Rain gutters/downpipes are fixed to the front corners and rear return.
  for (const x of [ex - 2.46, ex + 2.44]) {
    cylinder(TEAL, x, 4.34, towerFront + 0.02, 0.037, 8.18, { seg: 8, res: 1 });
    for (const y of [0.55, 2.72, 5.35, 7.90]) box(STEEL, x, y, towerFront + 0.035, 0.11, 0.045, 0.085);
    cylinder(TEAL, x, 0.24, towerFront + 0.11, 0.038, 0.17, { axis: 'z', seg: 8, res: 1 });
  }
  for (const x of [ex - 2.44, ex + 2.43]) {
    cylinder(TEAL, x, 4.33, -1.72, 0.034, 8.08, { seg: 8, res: 1 });
    for (const y of [0.68, 4.20, 7.88]) box(STEEL, x, y, -1.72, 0.10, 0.045, 0.08);
  }
  // Subtle control-room equipment on the exposed wall of the low wing.
  for (const [x, z] of [[3.50, -0.55], [3.50, 0.34]]) {
    box(STEEL, x - 0.13, 0.87, z, 0.22, 0.08, 0.72);
    box(STEEL, x - 0.13, 0.99, z, 0.08, 0.30, 0.08);
  }
  roundedBox(IVORY, 3.46, 1.08, -0.10, 0.24, 0.58, 0.78, 0.035, soft);
  cylinder(NAVY, 3.58, 1.08, -0.10, 0.17, 0.04, { axis: 'x', seg: 10, res: 1 });
  cylinder(STEEL, 3.581, 1.08, -0.10, 0.065, 0.01, { axis: 'x', seg: 8, res: 1 });
  for (const y of [0.95, 1.02, 1.09, 1.16, 1.23]) box(TEAL, 3.57, y, 0.30, 0.018, 0.025, 0.38);

  // Rooftop water tank, paired ventilators, and the original tall beacon mast.
  for (const x of [1.18, 1.80]) box(STEEL, x, 8.84, -0.66, 0.075, 0.28, 0.54);
  cylinder(MINT, 1.49, 9.17, -0.66, 0.31, 0.52, { seg: 12, res: 1 });
  for (const y of [8.94, 9.39]) cylinder(STEEL, 1.49, y, -0.66, 0.32, 0.04, { seg: 12, res: 1 });
  cylinder(IVORY, 1.49, 9.47, -0.66, 0.14, 0.08, { seg: 10, res: 1 });
  for (const x of [-1.75, -1.24]) {
    cylinder(STEEL, x, 8.91, -0.70, 0.10, 0.34, { seg: 8, res: 1 });
    cylinder(IVORY, x, 9.10, -0.70, 0.14, 0.045, { seg: 8, res: 1 });
  }
  cylinder(NAVY, ex, 9.35, 0.10, 0.036, 1.30, { seg: 8, res: 1 });
  box(STEEL, ex, 9.32, 0.10, 0.78, 0.05, 0.06);
  box(TEAL, ex, 9.66, 0.10, 0.52, 0.045, 0.05);
  for (const x of [ex - 0.39, ex + 0.39]) roundedBox(BLUSH, x, 9.34, 0.10, 0.105, 0.105, 0.10, 0.035, soft);
  cylinder(BLUSH, ex, 9.91, 0.10, 0.09, 0.16, { seg: 8, res: 1 });
  cylinder(IVORY, ex, 9.995, 0.10, 0.04, 0.01, { seg: 8, res: 1 });
  for (const x of [ex - 2.55, ex + 2.52]) cylinder(STEEL, x, 8.79, 0.10, 0.045, 0.18, { seg: 8, res: 1 });

  // A sheltered street edge: bench, planted pots, and two neatly paired bins.
  for (const x of [-2.72, -1.72]) box(NAVY, x, 0.36, 1.53, 0.07, 0.44, 0.07);
  for (let i = 0; i < 4; i++) box(WOOD, -2.22, 0.57, 1.37 + i * 0.11, 1.10, 0.06, 0.09);
  for (const x of [-2.72, -1.72]) box(NAVY, x, 0.73, 1.26, 0.06, 0.66, 0.06);
  for (let i = 0; i < 3; i++) box(WOOD, -2.22, 0.76 + i * 0.12, 1.27, 1.10, 0.075, 0.045);
  plant(-3.25, 1.53);
  plant(1.98, 1.52);
  for (const [x, m] of [[2.88, TEAL], [3.34, MINT]]) {
    roundedBox(m, x, 0.42, 0.42, 0.36, 0.52, 0.40, 0.045, soft);
    box(NAVY, x, 0.70, 0.42, 0.39, 0.06, 0.43);
    box(IVORY, x, 0.47, 0.633, 0.17, 0.10, 0.015);
  }

  return {
    materials,
    textures,
    bake: { rays: 48, far: 1.2, strength: 0.46 },
  };
}

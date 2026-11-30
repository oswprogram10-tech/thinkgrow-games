// A single-storey hanji workshop: preserve the original gable, rooftop scroll and
// brush, and the narrow outdoor papermaking / drying apron on its right.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, woodTexture, roofTexture,
  glassTexture, concreteTexture, drawing,
} from '../../style.mjs';

const rgb = (c) => `rgb(${c.join(',')})`;
const color = (c) => [...c.map((v) => v / 255), 1];
const W = WOODS.walnut.base;
const M = {
  wall: 0, wood: 1, roof: 2, glass: 3, stone: 4, print: 5,
  ivory: 6, teal: 7, sage: 8, steel: 9, brass: 10, clay: 11,
  dark: 12, water: 13, peach: 14, lilac: 15, butter: 16,
};
const soft = { seg: 1, res: 10 };

function label(region, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing);
  const [u, v, a, b] = region;
  p.uvs = p.uvs.map((t, i) => i % 2 ? (v + t * b) / 256 : (u + t * a) / 512);
  return p;
}

function pole(mat, x, y, z, r, length, axis = 'y', seg = 8) {
  return cylinder(mat, x, y, z, r, length, { axis, seg, res: 10 });
}

function taper(mat, x, y, z, bottom, top, height) {
  const p = pole(mat, x, y, z, bottom, height);
  const slope = (bottom - top) / height;
  for (let i = 0; i < p.positions.length; i += 3) {
    const t = (p.positions[i + 1] - y) / height + 0.5;
    const k = 1 + (top / bottom - 1) * t;
    p.positions[i] = x + (p.positions[i] - x) * k;
    p.positions[i + 2] = z + (p.positions[i + 2] - z) * k;
    if (Math.abs(p.normals[i + 1]) < 0.5) {
      const l = Math.hypot(1, slope);
      p.normals[i] /= l;
      p.normals[i + 1] = slope / l;
      p.normals[i + 2] /= l;
    }
  }
  return transform(p, {});
}

function plant(x, z, size = 1) {
  taper(M.clay, x, 0.22 + 0.15 * size, z, 0.10 * size, 0.15 * size, 0.30 * size);
  pole(M.clay, x, 0.22 + 0.30 * size, z, 0.16 * size, 0.045 * size);
  pole(M.dark, x, 0.22 + 0.325 * size, z, 0.125 * size, 0.012);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5;
    const leaf = roundedBox(i % 2 ? M.sage : M.teal,
      x + Math.cos(a) * 0.075 * size, 0.22 + (0.49 + (i % 2) * 0.08) * size,
      z + Math.sin(a) * 0.075 * size, 0.095 * size, 0.34 * size, 0.045 * size,
      0.019 * size, soft);
    transform(leaf, { rotZ: Math.cos(a) * 28, rotX: Math.sin(a) * 28,
      about: [x, 0.22 + 0.33 * size, z] });
  }
}

async function signAtlas() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, rgb(v)]));
  const walnut = rgb(W);
  const window = (x, workshop) => `<g transform="translate(${x} 72)">
    <rect width="128" height="160" fill="${c.sky}"/>
    <rect y="28" width="128" height="132" fill="${c.sand}"/>
    <rect x="11" y="36" width="106" height="112" fill="${c.cream}"/>
    <path d="M0 0H128V30L0 9Z" fill="${c.white}" opacity=".42"/>
    <path d="M0 0H13L20 126H0ZM128 0H116L109 126H128Z" fill="${c.ivory}"/>
    ${workshop ? `
      <rect x="20" y="51" width="88" height="61" rx="3" fill="${walnut}"/>
      <rect x="25" y="56" width="78" height="51" fill="${c.ivory}"/>
      <path d="M30 62H98M30 72H98M30 82H98M30 92H98M36 59V102M49 59V102M62 59V102M75 59V102M88 59V102" stroke="${c.sand}"/>
      <rect x="15" y="121" width="98" height="9" fill="${walnut}"/>
      <path d="M22 130V160M106 130V160" stroke="${walnut}" stroke-width="6"/>
      <rect x="38" y="113" width="45" height="8" fill="${c.butter}"/>
      <path d="M90 121L96 82M94 121L102 89" stroke="${c.brass}" stroke-width="4"/>
      ` : `
      <path d="M15 76H113M15 123H113" stroke="${walnut}" stroke-width="7"/>
      <rect x="23" y="40" width="17" height="32" rx="3" fill="${c.blush}"/>
      <rect x="44" y="43" width="17" height="29" rx="3" fill="${c.sage}"/>
      <rect x="65" y="39" width="17" height="33" rx="3" fill="${c.butter}"/>
      <rect x="86" y="45" width="17" height="27" rx="3" fill="${c.lilac}"/>
      <path d="M31 44V69M52 47V69M73 43V69M94 49V69" stroke="${c.ivory}" stroke-width="3"/>
      <rect x="24" y="94" width="34" height="23" fill="${c.ivory}"/>
      <path d="M28 100H54M28 106H54M28 112H54" stroke="${c.sand}"/>
      <rect x="69" y="93" width="34" height="24" fill="${c.peach}"/>
      <path d="M73 98H99M73 105H99M73 112H99" stroke="${c.cream}"/>
      <rect x="29" y="137" width="68" height="19" fill="${c.teal}"/>
      `}
    <path d="M18 8L54 0M42 160L123 79M63 160L128 95" stroke="${c.white}" stroke-width="5" opacity=".26"/>
  </g>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${c.ivory}"/>
    <rect x="3" y="3" width="506" height="66" rx="6" fill="${c.cream}" stroke="${c.teal}" stroke-width="5"/>
    <text x="256" y="36" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="${walnut}">한지 &amp; 전통 수제 종이 공방</text>
    <text x="256" y="58" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="${c.charcoal}">종이 뜨기 · 한지 소품 · 체험</text>
    <g transform="translate(0 72)">
      <rect width="128" height="160" fill="${c.ivory}"/>
      <path d="M12 14H116M12 146H116" stroke="${c.sand}" stroke-width="2"/>
      <text x="64" y="65" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="49" fill="${walnut}">한</text>
      <text x="64" y="119" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="49" fill="${walnut}">지</text>
      <rect x="90" y="123" width="19" height="22" rx="2" fill="${c.clay}"/>
      <text x="99" y="139" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="${c.ivory}">手</text>
    </g>
    ${window(128, false)}${window(256, true)}
    <g transform="translate(384 72)">
      <rect width="128" height="64" rx="4" fill="${c.teal}"/>
      <text x="64" y="28" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="${c.ivory}">종이 뜨기</text>
      <text x="64" y="51" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${c.ivory}">체험 공방</text>
    </g>
    <g transform="translate(384 136)">
      <rect width="96" height="48" fill="${c.ivory}"/>
      <text x="48" y="23" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="${c.teal}">영업중</text>
      <text x="48" y="40" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="${walnut}">10:00–18:00</text>
    </g>
    <g transform="translate(384 184)">
      <rect width="80" height="48" rx="4" fill="${c.navy}"/>
      <text x="40" y="17" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="${c.ivory}">종이길</text>
      <text x="40" y="40" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="${c.ivory}">12-3</text>
    </g>
  </svg>`, 512, 256);
}

export default async function make(row) {
  const textures = [
    await plasterTexture(P.cream, { size: 256 }),
    await woodTexture('walnut', { size: 256, marks: false }),
    await roofTexture(P.navy, { size: 256, rows: 8 }),
    await glassTexture({ tint: P.sky, size: 128 }),
    await concreteTexture(P.warmGrey, { size: 128, joint: 1 }),
    await signAtlas(),
  ];
  const materials = [
    { name: 'Warm lime plaster', texture: 0 },
    { name: 'Oiled walnut frames and beams', texture: 1 },
    { name: 'Muted blue slate roof tiles', texture: 2 },
    { name: 'Opaque reflected workshop glass', texture: 3 },
    { name: 'Worn stone foundation', texture: 4 },
    { name: 'Korean signboard and glazed paper displays', texture: 5 },
    ...[['Hanji paper', P.ivory], ['Painted teal', P.teal], ['Soft sage', P.sage],
      ['Galvanised steel', P.steel], ['Aged brass', P.brass], ['Terracotta', P.clay],
      ['Dark recesses', P.charcoal], ['Pulp vat water', P.sky],
      ['Peach paper', P.peach], ['Lilac paper', P.lilac], ['Butter paper', P.butter]]
      .map(([name, c]) => ({ name, color: color(c) })),
  ];

  // The full existing paving footprint sets exact width/depth and the floor.
  box(M.stone, 0, 0.07, 0, row.w, 0.14, row.d);
  box(M.ivory, 0, 0.18, 0, row.w - 0.16, 0.08, row.d - 0.16);
  const cx = -0.35, front = 1.82, back = -2.10;
  box(M.wall, cx, 1.50, -0.14, 3.55, 2.56, 3.92, { res: 0.85, uv: 2 });
  box(M.stone, cx, 0.34, -0.14, 3.59, 0.24, 3.96);
  for (const x of [-2.10, 1.40]) for (const z of [back + 0.03, front - 0.02]) {
    box(M.wood, x, 1.59, z, 0.13, 2.74, 0.13);
  }
  for (const z of [back - 0.015, front + 0.015]) {
    box(M.wood, cx, 2.77, z, 3.62, 0.17, 0.13);
    box(M.wood, cx, 0.53, z, 3.60, 0.10, 0.10);
  }
  for (const x of [-2.12, 1.42]) box(M.wood, x, 2.77, -0.14, 0.12, 0.16, 4.0);

  // Same front-facing gable and oversized scroll silhouette as the original.
  prism(M.roof, M.wall, cx, 2.87, -0.15, 3.96, 4.20, 0.93,
    { ridge: 'z', slab: 0.09, uv: 1.5, res: 0.9 });
  for (const z of [-2.20, 1.955]) {
    for (const s of [-1, 1]) {
      const rafter = box(M.wood, cx + s * 0.99, 3.335, z, 2.19, 0.105, 0.10);
      transform(rafter, { rotZ: -s * Math.atan2(0.93, 1.98) * 180 / Math.PI,
        about: [cx + s * 0.99, 3.335, z] });
    }
    box(M.wood, cx, 3.22, z, 0.105, 0.70, 0.08);
  }
  pole(M.roof, cx, 3.82, -0.15, 0.075, 4.20, 'z', 10);
  for (const x of [-2.36, 1.66]) {
    box(M.steel, x, 2.84, -0.15, 0.09, 0.075, 4.22);
  }

  // Window recesses, thick timber frames, small-scale hanji lattice and sills.
  function frontWindow(x, width, region) {
    box(M.dark, x, 1.52, front + 0.025, width + 0.10, 1.39, 0.075);
    label(region, x, 1.52, front + 0.067, width, 1.29);
    for (const sx of [-1, 1]) box(M.wood, x + sx * width / 2, 1.52, front + 0.095, 0.065, 1.42, 0.095);
    for (const y of [0.845, 2.195]) box(M.wood, x, y, front + 0.095, width + 0.065, 0.065, 0.095);
    box(M.wood, x, 1.52, front + 0.10, 0.035, 1.31, 0.07);
    box(M.wood, x, 1.82, front + 0.10, width, 0.035, 0.07);
    roundedBox(M.stone, x, 0.80, front + 0.13, width + 0.20, 0.105, 0.26, 0.025, soft);
  }
  frontWindow(-1.31, 0.99, [128, 72, 128, 160]);
  frontWindow(0.94, 0.67, [256, 72, 128, 160]);
  // Tied, hand-cut paper bundles rest on the projecting display sill.
  for (let i = 0; i < 4; i++) {
    box([M.ivory, M.peach, M.sage, M.ivory][i], -1.30 + (i % 2) * 0.025,
      0.873 + i * 0.028, 2.005, 0.43, 0.026, 0.14);
  }
  box(M.brass, -1.30, 0.975, 2.005, 0.025, 0.008, 0.145);

  // Native entrance coordinate: outer handle ends exactly at z = +2.28.
  const dx = row.entrance.x, doorFace = row.entrance.z - 0.08;
  box(M.dark, dx, 1.36, 2.01, 1.13, 2.10, 0.38);
  box(M.teal, dx, 1.36, doorFace - 0.035, 0.98, 2.02, 0.07);
  decal(M.glass, dx, 1.65, doorFace + 0.002, 0.81, 1.28, '+z');
  for (const x of [-0.54, 0.54]) box(M.wood, dx + x, 1.38, 2.04, 0.09, 2.14, 0.36);
  box(M.wood, dx, 2.43, 2.04, 1.17, 0.10, 0.36);
  for (const x of [-0.42, 0, 0.42]) box(M.wood, dx + x, 1.66, doorFace + 0.02, 0.035, 1.32, 0.035);
  for (const y of [1.0, 1.66, 2.30]) box(M.wood, dx, y, doorFace + 0.022, 0.87, 0.035, 0.04);
  box(M.brass, dx, 0.48, doorFace + 0.014, 0.83, 0.12, 0.02);
  pole(M.brass, dx + 0.31, 1.36, row.entrance.z - 0.015, 0.015, 0.30);
  for (const y of [1.23, 1.49]) box(M.brass, dx + 0.31, y, doorFace + 0.035, 0.04, 0.035, 0.07);
  label([384, 136, 96, 48], dx - 0.15, 1.87, doorFace + 0.045, 0.46, 0.23);
  roundedBox(M.stone, dx, 0.25, 2.095, 1.31, 0.06, 0.37, 0.018, soft);
  box(M.stone, dx, 0.32, 2.065, 1.15, 0.08, 0.30);

  roundedBox(M.wood, -0.35, 2.64, 1.936, 3.34, 0.46, 0.13, 0.03, soft);
  label([0, 0, 512, 72], -0.35, 2.64, 2.003, 3.20, 0.43);

  // A short striped eave awning, mounted firmly below the shop fascia.
  for (let i = 0; i < 8; i++) {
    const a = box(i % 2 ? M.ivory : M.sage, -1.93 + (i + 0.5) * 0.395,
      2.38, 1.993, 0.395, 0.055, 0.43);
    transform(a, { rotX: 12, about: [-0.35, 2.38, 1.993] });
    box(i % 2 ? M.ivory : M.sage, -1.93 + (i + 0.5) * 0.395,
      2.295, 2.19, 0.395, 0.12, 0.025);
  }

  // Warm porch lantern and an address plaque beside the centered doorway.
  box(M.wood, -1.96, 2.16, 1.91, 0.08, 0.25, 0.12);
  box(M.dark, -1.96, 2.14, 2.02, 0.18, 0.25, 0.16);
  box(M.butter, -1.96, 2.14, 2.108, 0.125, 0.17, 0.015);
  box(M.dark, -1.96, 2.29, 2.02, 0.22, 0.065, 0.20);
  label([384, 184, 80, 48], -1.96, 1.89, 1.909, 0.22, 0.15);

  // Glazed workroom on the side and a quieter framed window at the back.
  function sideWindow(x, z, side) {
    const face = side > 0 ? '+x' : '-x';
    box(M.wood, x, 1.73, z, 0.10, 1.20, 1.34);
    decal(M.glass, x + side * 0.052, 1.73, z, 1.20, 1.05, face);
    for (const dz of [-0.61, 0, 0.61]) box(M.wood, x + side * 0.065, 1.73, z + dz, 0.06, 1.15, 0.045);
    box(M.wood, x + side * 0.065, 1.74, z, 0.06, 0.045, 1.22);
    box(M.stone, x + side * 0.10, 1.08, z, 0.26, 0.10, 1.48);
  }
  sideWindow(1.45, -0.87, 1);
  sideWindow(-2.15, -0.18, -1);
  box(M.wood, -0.74, 1.77, -2.135, 1.34, 1.14, 0.09);
  decal(M.glass, -0.74, 1.77, -2.183, 1.20, 1.0, '-z');
  box(M.wood, -0.74, 1.77, -2.20, 0.045, 1.06, 0.045);
  box(M.wood, -0.74, 1.77, -2.20, 1.24, 0.045, 0.045);
  box(M.stone, -0.74, 1.15, -2.17, 1.48, 0.10, 0.20);
  box(M.wood, -0.74, 1.285, -2.18, 1.17, 0.17, 0.16);
  box(M.dark, -0.74, 1.375, -2.18, 1.05, 0.012, 0.13);
  for (const x of [-1.12, -0.74, -0.36]) {
    pole(M.sage, x, 1.48, -2.22, 0.125, 0.07, 'z');
    pole(M.teal, x + 0.065, 1.42, -2.22, 0.095, 0.07, 'z');
    pole(M.peach, x - 0.025, 1.52, -2.27, 0.035, 0.012, 'z');
  }

  // Open timber pulp vat and the removable mesh mould laid across its rim.
  const vx = 1.96, vz = 1.20;
  box(M.wood, vx, 0.57, vz, 0.83, 0.70, 1.12);
  box(M.dark, vx, 0.927, vz, 0.70, 0.025, 0.98);
  box(M.water, vx, 0.946, vz, 0.64, 0.016, 0.91);
  for (const x of [vx - 0.39, vx + 0.39]) box(M.wood, x, 0.975, vz, 0.065, 0.11, 1.16);
  for (const z of [vz - 0.55, vz + 0.55]) box(M.wood, vx, 0.975, z, 0.83, 0.11, 0.065);
  for (const y of [0.40, 0.78]) box(M.steel, vx, y, vz + 0.565, 0.79, 0.035, 0.018);
  for (const y of [0.40, 0.78]) box(M.steel, vx + 0.422, y, vz, 0.018, 0.035, 1.10);
  for (const z of [vz - 0.27, vz + 0.27]) box(M.dark, vx + 0.421, 0.58, z, 0.012, 0.64, 0.012);
  const mould = [];
  mould.push(box(M.ivory, vx, 1.075, vz + 0.12, 0.57, 0.025, 0.62));
  for (const x of [vx - 0.32, vx + 0.32]) mould.push(box(M.brass, x, 1.08, vz + 0.12, 0.055, 0.065, 0.73));
  for (const z of [vz - 0.22, vz + 0.46]) mould.push(box(M.brass, vx, 1.08, z, 0.66, 0.065, 0.055));
  for (const p of mould) transform(p, { rotX: -9, about: [vx, 1.08, vz + 0.12] });

  // Three drying screens, not another wing: each has feet, braces and clips.
  for (let i = 0; i < 3; i++) {
    const z = 0.37 - i * 0.77, x = 2.06;
    box(M.wood, x, 0.30, z, 0.51, 0.16, 0.14);
    for (const dz of [-0.32, 0.32]) box(M.wood, x, 1.20, z + dz, 0.085, 1.96, 0.055);
    for (const y of [0.69, 2.14]) box(M.wood, x, y, z, 0.085, 0.065, 0.69);
    box(i === 1 ? M.butter : M.ivory, x + 0.047, 1.43, z, 0.018, 1.32, 0.57);
    for (const dz of [-0.22, 0.22]) box(M.brass, x + 0.067, 2.045, z + dz, 0.025, 0.095, 0.045);
    box(M.wood, x - 0.14, 0.46, z, 0.29, 0.06, 0.06);
    if (i !== 1) {
      // Flat, pressed botanical inclusions in the finished handmade sheets.
      box(M.sage, x + 0.060, 1.36, z, 0.003, 0.57, 0.012);
      for (let j = 0; j < 4; j++) {
        const s = j % 2 ? 1 : -1;
        const ly = 1.20 + j * 0.12, lz = z + s * 0.05;
        const leaf = decal(i === 0 ? M.sage : M.clay,
          x + 0.063, ly, lz, 0.09, 0.18, '+x');
        leaf.positions = [x + 0.063, ly - 0.09, lz,
          x + 0.063, ly, lz - 0.045,
          x + 0.063, ly + 0.09, lz,
          x + 0.063, ly, lz + 0.045];
        transform(leaf, { rotX: s * 35, about: [x + 0.063, ly, lz] });
      }
    }
  }
  box(M.wood, 1.92, 0.55, -0.40, 0.07, 0.07, 2.25);

  // Rooftop billboard: actual rolled ends, hanging paper, mortised stand and seal.
  box(M.wood, -0.15, 3.91, -0.02, 2.25, 0.22, 1.34);
  for (const x of [-1.06, 0.66]) for (const z of [-0.46, 0.43]) {
    const bottom = 3.80 - Math.abs(x + 0.35) * 0.93 / 1.98 - 0.06;
    box(M.wood, x, (bottom + 3.86) / 2, z, 0.16, 3.86 - bottom, 0.16);
  }
  for (const x of [-1.03, 0.33]) box(M.wood, x, 4.72, -0.32, 0.16, 1.73, 0.18);
  box(M.ivory, -0.35, 4.92, -0.25, 1.16, 1.32, 0.075);
  label([0, 72, 128, 160], -0.35, 4.92, -0.210, 1.08, 1.25);
  label([0, 72, 128, 160], -0.35, 4.92, -0.290, 1.08, 1.25, '-z');
  pole(M.ivory, -0.35, 5.57, -0.25, 0.18, 1.72, 'x', 12);
  pole(M.ivory, -0.35, 4.28, -0.25, 0.09, 1.20, 'x', 10);
  for (const x of [-1.225, 0.525]) pole(M.brass, x, 5.57, -0.25, 0.085, 0.035, 'x', 10);
  roundedBox(M.clay, 0.70, 4.225, 0.40, 0.49, 0.41, 0.46, 0.035, soft);
  box(M.brass, 0.70, 4.445, 0.40, 0.43, 0.045, 0.40);
  pole(M.brass, 0.70, 4.85, 0.40, 0.068, 0.82);
  pole(M.steel, 0.70, 5.28, 0.40, 0.083, 0.13);
  taper(M.ivory, 0.70, 5.40, 0.40, 0.083, 0.135, 0.14);
  taper(M.dark, 0.70, 5.665, 0.40, 0.135, 0.012, 0.39);

  // Utilitarian rear: drainpipes, brackets, AC fan, connected roof ventilator.
  for (const x of [-2.27, 1.55]) {
    pole(M.steel, x, 1.56, -2.08, 0.045, 2.62);
    box(M.steel, x, 2.84, -2.08, 0.22, 0.075, 0.09);
    for (const y of [0.55, 1.70, 2.58]) box(M.wood, x, y, -2.08, 0.15, 0.045, 0.12);
    pole(M.steel, x, 0.27, -2.11, 0.047, 0.13, 'z');
  }
  roundedBox(M.ivory, 0.72, 1.24, -2.175, 0.80, 0.53, 0.19, 0.035, soft);
  pole(M.steel, 0.59, 1.24, -2.285 + 0.024, 0.20, 0.012, 'z', 12);
  pole(M.dark, 0.59, 1.24, -2.285 + 0.016, 0.165, 0.008, 'z', 12);
  for (let i = 0; i < 3; i++) {
    const blade = box(M.steel, 0.59, 1.24, -2.274, 0.045, 0.28, 0.008);
    transform(blade, { rotZ: i * 60, about: [0.59, 1.24, -2.274] });
  }
  for (let i = 0; i < 4; i++) box(M.steel, 0.98, 1.10 + i * 0.085, -2.274, 0.16, 0.025, 0.008);
  for (const x of [0.43, 1.00]) box(M.steel, x, 0.93, -2.19, 0.065, 0.07, 0.18);
  pole(M.steel, 0.91, 3.45, -1.30, 0.09, 0.43);
  pole(M.teal, 0.91, 3.69, -1.30, 0.16, 0.065, 'y', 10);

  // Side bench, paper recycling box, folded stock and a welcoming front pot.
  for (const z of [-0.26, 0.64]) {
    box(M.dark, -2.31, 0.43, z, 0.14, 0.42, 0.07);
  }
  for (const x of [-2.40, -2.27]) box(M.wood, x, 0.65, 0.19, 0.115, 0.08, 1.12);
  box(M.wood, -2.18, 0.88, 0.19, 0.065, 0.24, 1.12);
  for (const z of [-0.26, 0.64]) box(M.dark, -2.20, 0.73, z, 0.045, 0.36, 0.045);
  box(M.sage, 1.60, 0.46, -1.87, 0.31, 0.48, 0.30);
  box(M.teal, 1.60, 0.72, -1.87, 0.35, 0.06, 0.34);
  box(M.dark, 1.60, 0.753, -1.87, 0.20, 0.01, 0.045);
  plant(-1.88, 2.04, 0.88);

  // Small, well-supported workshop notice board in the side apron.
  box(M.wood, 1.43, 0.62, 1.98, 0.075, 0.80, 0.09);
  box(M.wood, 1.43, 0.27, 1.98, 0.46, 0.10, 0.31);
  roundedBox(M.wood, 1.43, 0.94, 2.01, 0.59, 0.40, 0.09, 0.025, soft);
  label([384, 72, 128, 64], 1.43, 0.94, 2.057, 0.53, 0.32);

  return { materials, textures, bake: { rays: 48, far: 1.15, strength: 0.46 } };
}

// A lived-in Korean windmill cottage: preserve the original one-storey gabled
// house, octagonal mill, red four-sail rotor, roofed well and golden sheaves.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, roofTexture, woodTexture,
  glassTexture, concreteTexture, drawing } from '../../style.mjs';

// Texture pixels are sRGB; glTF's untextured baseColorFactor is linear. Apply
// the same palette in both, rather than washing painted details toward white.
const rgb = c => [...c.map(n => {
  const s = n / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const hex = c => '#' + c.map(n => Math.round(n).toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const M = { wall: 0, roof: 1, wood: 2, glass: 3, art: 4, stone: 5,
  ivory: 6, sage: 7, teal: 8, dark: 9, steel: 10, brass: 11, clay: 12,
  leaf: 13, butter: 14, blush: 15, sky: 16, soil: 17, sail: 18 };
const soft = { seg: 1, res: 10 };

function atlasRect(x, y, z, w, h, facing, [u, v, sw, sh]) {
  const part = decal(M.art, x, y, z, w, h, facing);
  part.uvs = [u / 256, (v + sh) / 256, (u + sw) / 256, (v + sh) / 256,
    (u + sw) / 256, v / 256, u / 256, v / 256];
  return part;
}

function tapered(mat, x, bottom, z, rb, rt, height, seg = 8) {
  const p = cylinder(mat, x, bottom + height / 2, z, rb, height, { seg, res: 0.6 });
  const slope = (rb - rt) / height;
  for (let i = 0; i < p.positions.length; i += 3) {
    const t = (p.positions[i + 1] - bottom) / height;
    const scale = 1 + (rt / rb - 1) * t;
    p.positions[i] = x + (p.positions[i] - x) * scale;
    p.positions[i + 2] = z + (p.positions[i + 2] - z) * scale;
    if (Math.abs(p.normals[i + 1]) < 0.1) {
      const n = Math.hypot(1, slope);
      p.normals[i] /= n; p.normals[i + 1] = slope / n; p.normals[i + 2] /= n;
    }
  }
  return transform(p, {});
}

function beam(mat, a, b, width, depth = width) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const length = Math.hypot(dx, dy, dz);
  const p = box(mat, 0, 0, 0, width, length, depth);
  const horizontal = Math.hypot(dx, dz);
  transform(p, { rotX: Math.atan2(horizontal, dy) * 180 / Math.PI });
  return transform(p, { rotY: Math.atan2(dx, dz) * 180 / Math.PI,
    move: a.map((n, k) => (n + b[k]) / 2) });
}

function planter(x, y, z, size = 0.28, flowers = false) {
  tapered(M.clay, x, y, z, size * 0.37, size * 0.5, size * 0.7);
  cylinder(M.clay, x, y + size * 0.67, z, size * 0.53, size * 0.1, { seg: 8, res: 1 });
  cylinder(M.soil, x, y + size * 0.73, z, size * 0.44, 0.012, { seg: 8, res: 1 });
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    const px = x + Math.cos(a) * size * 0.2, pz = z + Math.sin(a) * size * 0.2;
    tapered(M.leaf, px, y + size * 0.7, pz, size * 0.27, size * 0.09, size * (i === 1 ? 1.05 : 0.72), 5);
    if (flowers) cylinder(i === 1 ? M.blush : M.butter, px, y + size * 1.5, pz,
      size * 0.12, size * 0.13, { seg: 6, res: 1 });
  }
}

// Local coordinates: u goes right as viewed from outside, t projects outward.
function faceFrame(x, y, z, facing) {
  const [rx, rz, nx, nz] = {
    '+z': [1, 0, 0, 1], '-z': [-1, 0, 0, -1],
    '+x': [0, -1, 1, 0], '-x': [0, 1, -1, 0],
  }[facing];
  return {
    pos: (u, v, t) => [x + rx * u + nx * t, y + v, z + rz * u + nz * t],
    block: (mat, u, v, t, w, h, d) => box(mat,
      x + rx * u + nx * t, y + v, z + rz * u + nz * t,
      rx ? w : d, h, rx ? d : w),
  };
}

function window(x, y, z, w, h, facing, { shutters = false, flowerbox = false, room = true } = {}) {
  const f = faceFrame(x, y, z, facing);
  f.block(M.wood, 0, 0, 0.028, w + 0.13, h + 0.13, 0.095);
  f.block(M.dark, 0, 0, 0.079, w + 0.035, h + 0.035, 0.018);
  const at = f.pos(0, 0, 0.092);
  decal(M.glass, ...at, w, h, facing);
  if (room) {
    const p = f.pos(0, -h * 0.06, 0.094);
    atlasRect(...p, w * 0.78, h * 0.78, facing, [0, 112, 128, 144]);
  }
  f.block(M.ivory, 0, 0, 0.105, 0.038, h, 0.035);
  f.block(M.ivory, 0, -h * 0.13, 0.106, w, 0.035, 0.035);
  f.block(M.stone, 0, -h / 2 - 0.105, 0.07, w + 0.25, 0.11, 0.24);
  if (shutters) for (const s of [-1, 1]) {
    f.block(M.sage, s * (w / 2 + 0.17), 0, 0.023, 0.17, h + 0.1, 0.07);
    for (const v of [-h * 0.3, 0, h * 0.3]) f.block(M.ivory,
      s * (w / 2 + 0.17), v, 0.064, 0.14, 0.022, 0.018);
  }
  if (flowerbox) {
    f.block(M.teal, 0, -h / 2 - 0.19, 0.12, w + 0.08, 0.19, 0.23);
    f.block(M.soil, 0, -h / 2 - 0.09, 0.12, w - 0.02, 0.018, 0.17);
    for (const u of [-w * 0.29, 0, w * 0.29]) {
      const p = f.pos(u, -h / 2 - 0.065, 0.13);
      tapered(M.leaf, p[0], p[1], p[2], 0.11, 0.075, 0.17, 5);
      cylinder(M.blush, p[0], p[1] + 0.17, p[2], 0.065, 0.07, { seg: 6, res: 1 });
    }
  }
}

async function artTexture() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <defs><linearGradient id="glass" x2="0" y2="1"><stop stop-color="${C.sky}"/><stop offset="1" stop-color="${C.navy}"/></linearGradient></defs>
    <rect width="256" height="256" fill="${C.ivory}"/>
    <rect x="3" y="3" width="250" height="58" rx="7" fill="${C.ivory}" stroke="${C.teal}" stroke-width="3"/>
    <text x="128" y="31" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="28" font-weight="bold" fill="${C.navy}">풍차 주거 하우스</text>
    <text x="128" y="49" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="11" fill="${C.charcoal}">주거 결합형 · 바람이 쉬는 집</text>
    <rect x="2" y="66" width="76" height="44" rx="5" fill="${C.navy}"/>
    <text x="40" y="97" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="${C.ivory}">12-3</text>
    <rect x="82" y="66" width="76" height="44" rx="4" fill="${C.teal}"/>
    <text x="120" y="95" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="${C.ivory}">우편</text>
    <rect x="162" y="66" width="92" height="44" fill="${C.sage}"/>
    <text x="208" y="95" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="${C.navy}">분리수거</text>
    <rect x="0" y="112" width="128" height="144" fill="url(#glass)"/>
    <rect x="15" y="207" width="98" height="42" rx="3" fill="${hex(WOODS.walnut.base)}"/>
    <path d="M18 226H110M57 210V247M90 210V247" stroke="${C.sand}" stroke-width="3"/>
    <path d="M23 216V222M30 212V222M38 215V222M46 211V222" stroke="${C.peach}" stroke-width="6"/>
    <path d="M66 234V244M74 232V244M82 236V244" stroke="${C.mint}" stroke-width="5"/>
    <path d="M96 207V185" stroke="${C.brass}" stroke-width="4"/>
    <path d="M84 185L91 170H103L111 185Z" fill="${C.butter}"/>
    <rect x="64" y="199" width="16" height="10" rx="3" fill="${C.clay}"/>
    <path d="M71 201V183M71 191Q53 177 59 177Q72 177 71 191M72 194Q91 178 85 181Q74 181 72 194" fill="${C.sage}" stroke="${C.sage}" stroke-width="3"/>
    <path d="M0 112H21L13 229H0ZM128 112H107L115 229H128Z" fill="${C.cream}"/>
    <path d="M5 115L2 222M14 115L9 220M121 115L126 222M113 115L119 220" stroke="${C.sand}" stroke-width="2"/>
    <path d="M25 125L100 155M22 137L101 169" stroke="${C.ivory}" opacity=".23" stroke-width="6"/>
    <rect x="128" y="112" width="128" height="144" fill="${C.ivory}"/>
    <circle cx="187" cy="172" r="45" fill="${C.warmGrey}"/>
    <g fill="${C.charcoal}"><path d="M187 170Q154 127 169 133Q200 132 193 168Z"/>
    <path d="M190 172Q238 151 223 171Q214 192 192 180Z"/>
    <path d="M186 178Q186 226 173 209Q158 187 180 175Z"/></g>
    <g stroke="${C.steel}" stroke-width="2"><path d="M145 142H229M143 151H232M141 160H233M141 169H233M141 178H233M143 187H231M147 196H227M156 205H219"/>
    <path d="M157 137V207M167 130V214M177 128V216M187 127V217M197 128V216M207 132V213M217 139V207"/></g>
    <circle cx="187" cy="172" r="7" fill="${C.steel}"/>
    <path d="M142 238H235M142 245H235" stroke="${C.warmGrey}" stroke-width="3"/>
  </svg>`, 256, 256);
}

export default async function make(row) {
  const hx = -0.42, hz = 0.08;
  // The whole original garden plinth is retained, and fixes the catalog bounds.
  roundedBox(M.stone, 0, 0.06, 0, row.w, 0.12, row.d, 0.045, soft);
  box(M.sage, 0, 0.14, 0, row.w - 0.16, 0.04, row.d - 0.16);
  box(M.stone, hx, 0.255, hz, 3.5, 0.23, 3.88, { uv: 1.2 });
  box(M.wall, hx, 1.51, hz, 3.48, 2.3, 3.88, { uv: 2, res: 0.78 });
  // Timber corner posts, foot beam and eaves keep the original cottage outline.
  for (const x of [hx - 1.72, hx + 1.72]) for (const z of [hz - 1.92, hz + 1.92]) {
    box(M.wood, x, 1.51, z, 0.105, 2.32, 0.105, { uv: 1 });
  }
  for (const z of [hz - 1.96, hz + 1.96]) {
    box(M.wood, hx, 2.61, z, 3.57, 0.12, 0.1);
    box(M.wood, hx, 0.45, z, 3.51, 0.09, 0.07);
  }
  prism(M.roof, M.wall, hx, 2.66, hz, 3.82, 4.24, 0.94,
    { ridge: 'z', slab: 0.09, uv: 1.6, res: 0.85 });
  for (const z of [-2.055, 2.215]) for (const s of [-1, 1]) {
    beam(M.wood, [hx, 3.61, z], [hx + s * 1.92, 2.66, z], 0.09, 0.10);
  }
  cylinder(M.clay, hx, 3.63, hz, 0.065, 4.26, { axis: 'z', seg: 8, res: 1 });

  // Glazed domestic rooms, with furniture painted beneath opaque reflections.
  window(-1.40, 1.50, 2.022, 0.65, 0.95, '+z', { shutters: true, flowerbox: true });
  window(0.86, 1.50, 2.022, 0.55, 0.95, '+z');
  for (const z of [-0.95, 0.95]) window(1.322, 1.55, z, 0.82, 1.03, '+x', { flowerbox: z < 0 });
  for (const z of [-0.90, 0.95]) window(-2.162, 1.55, z, 0.78, 1.0, '-x');
  for (const x of [-1.30, 0.47]) window(x, 1.53, -1.862, 0.82, 0.99, '-z', { shutters: x > 0 });

  // Shallow entry at the specified x=0, +z boundary. All fittings stay inside
  // the original footprint, including the handles and the entry's top step.
  box(M.stone, 0, 0.18, 2.08, 1.42, 0.08, 0.40);
  box(M.stone, 0, 0.235, 2.12, 1.15, 0.11, 0.32);
  for (const x of [-0.47, 0.47]) box(M.wood, x, 1.25, 2.135, 0.105, 2.05, 0.29);
  box(M.wood, 0, 2.25, 2.135, 1.045, 0.10, 0.29);
  roundedBox(M.teal, 0, 1.25, 2.244, 0.83, 1.91, 0.055, 0.025, soft);
  for (const x of [-0.25, 0.25]) box(M.sage, x, 0.80, 2.274, 0.25, 0.55, 0.008);
  box(M.wood, 0, 1.69, 2.274, 0.56, 0.59, 0.008);
  decal(M.glass, 0, 1.69, 2.279, 0.44, 0.47, '+z');
  box(M.ivory, 0, 1.69, 2.279, 0.025, 0.47, 0.002);
  cylinder(M.brass, 0.29, 1.18, 2.274, 0.025, 0.012, { axis: 'z', seg: 8, res: 1 });
  box(M.brass, 0.255, 1.18, 2.277, 0.10, 0.025, 0.006);
  const canopy = box(M.teal, 0, 2.32, 2.07, 1.24, 0.095, 0.41);
  transform(canopy, { rotX: 6, about: [0, 2.32, 2.07] });
  for (const x of [-0.48, 0.48]) beam(M.wood, [x, 2.05, 2.025], [x, 2.29, 2.22], 0.055);

  roundedBox(M.wood, hx, 2.91, 2.213, 1.97, 0.43, 0.07, 0.035, soft);
  atlasRect(hx, 2.91, 2.251, 1.87, 0.37, '+z', [0, 0, 256, 64]);
  box(M.dark, 0.70, 2.22, 2.065, 0.37, 0.23, 0.065);
  atlasRect(0.70, 2.22, 2.100, 0.34, 0.205, '+z', [0, 64, 80, 48]);
  // Wall lantern and mailbox next to the front door.
  box(M.dark, -0.69, 2.13, 2.065, 0.13, 0.28, 0.07);
  box(M.dark, -0.69, 2.17, 2.13, 0.045, 0.045, 0.16);
  roundedBox(M.butter, -0.69, 2.09, 2.18, 0.16, 0.22, 0.15, 0.035, soft);
  for (const y of [1.97, 2.21]) box(M.dark, -0.69, y, 2.18, 0.21, 0.035, 0.19);
  roundedBox(M.teal, -0.75, 0.78, 2.10, 0.30, 0.37, 0.15, 0.02, soft);
  box(M.dark, -0.75, 0.90, 2.179, 0.22, 0.025, 0.01);
  atlasRect(-0.75, 0.75, 2.181, 0.21, 0.12, '+z', [80, 64, 80, 48]);
  planter(0.92, 0.16, 2.11, 0.28, true);

  // Tapered octagonal mill, mounted through the roof ridge, with a green cap.
  const tz = -0.32;
  cylinder(M.wood, hx, 3.66, tz, 0.70, 0.23, { seg: 8, res: 1 });
  tapered(M.wall, hx, 3.62, tz, 0.63, 0.46, 1.37);
  cylinder(M.ivory, hx, 4.88, tz, 0.49, 0.09, { seg: 8, res: 1 });
  tapered(M.teal, hx, 4.96, tz, 0.60, 0.49, 0.19);
  tapered(M.teal, hx, 5.15, tz, 0.49, 0.20, 0.15);
  cylinder(M.brass, hx, 5.31, tz, 0.09, 0.04, { seg: 8, res: 1 });
  window(hx, 4.12, tz + 0.567, 0.22, 0.39, '+z', { room: false });
  window(hx, 4.18, tz - 0.565, 0.22, 0.39, '-z', { room: false });
  // Radial frames with four coral sailcloth panels and ivory cross battens.
  const hub = [hx, 4.80, 0.45];
  cylinder(M.dark, hx, 4.80, 0.27, 0.085, 0.44, { axis: 'z', seg: 8, res: 1 });
  for (const angle of [0, 90, 180, 270]) {
    const rotate = p => transform(p, { rotZ: angle, about: hub });
    rotate(box(M.wood, hx, 5.36, hub[2], 0.075, 1.12, 0.10));
    rotate(box(M.sail, hx + 0.17, 5.525, hub[2] + 0.015, 0.40, 0.77, 0.055));
    for (const x of [hx - 0.04, hx + 0.38]) rotate(box(M.wood, x, 5.525, hub[2] + 0.045, 0.035, 0.77, 0.035));
    for (const y of [5.14, 5.525, 5.905]) rotate(box(M.ivory, hx + 0.17, y, hub[2] + 0.068, 0.42, 0.03, 0.025));
  }
  cylinder(M.brass, hx, 4.80, 0.54, 0.15, 0.16, { axis: 'z', seg: 10, res: 1 });
  cylinder(M.wood, hx, 4.80, 0.63, 0.065, 0.04, { axis: 'z', seg: 8, res: 1 });

  // Original garden well: tiled shelter, stone ring, visible water and winch.
  const wx = 1.94, wz = 0.93;
  cylinder(M.stone, wx, 0.44, wz, 0.37, 0.55, { seg: 10, caps: false, res: 1 });
  for (const y of [0.345, 0.535]) cylinder(M.ivory, wx, y, wz, 0.371, 0.014,
    { seg: 10, caps: false, res: 1 });
  for (const [row, y] of [[0, 0.25], [1, 0.44]]) for (let i = 0; i < 5; i++) {
    const angle = i * 72 + row * 36;
    const a = angle * Math.PI / 180;
    const center = [wx + Math.sin(a) * 0.368, y, wz + Math.cos(a) * 0.368];
    const joint = box(M.ivory, ...center, 0.014, 0.17, 0.018);
    transform(joint, { rotY: angle, about: center });
  }
  cylinder(M.dark, wx, 0.62, wz, 0.315, 0.015, { seg: 10, res: 1 });
  cylinder(M.sky, wx, 0.635, wz, 0.275, 0.015, { seg: 10, res: 1 });
  // Short blocks make an actual open coping ring (the kit's cylinder is solid).
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI * 2 / 10;
    const p = box(M.ivory, wx + Math.sin(a) * 0.335, 0.725,
      wz + Math.cos(a) * 0.335, 0.22, 0.11, 0.10);
    transform(p, { rotY: i * 36, about: [wx + Math.sin(a) * 0.335, 0.725, wz + Math.cos(a) * 0.335] });
  }
  for (const z of [wz - 0.29, wz + 0.29]) box(M.wood, wx, 1.12, z, 0.07, 1.35, 0.07);
  prism(M.roof, M.ivory, wx, 1.75, wz, 0.90, 0.93, 0.29,
    { ridge: 'z', slab: 0.055, uv: 1.2, res: 1 });
  cylinder(M.wood, wx, 1.37, wz, 0.065, 0.70, { axis: 'z', seg: 8, res: 1 });
  cylinder(M.brass, wx, 1.37, wz, 0.075, 0.15, { axis: 'z', seg: 8, res: 1 });
  box(M.brass, wx, 1.04, wz, 0.019, 0.62, 0.019);
  box(M.dark, wx + 0.10, 1.29, wz + 0.37, 0.21, 0.035, 0.035);
  box(M.dark, wx + 0.20, 1.23, wz + 0.37, 0.035, 0.14, 0.035);
  // Golden tied sheaves remain beside the well, echoing the source silhouette.
  for (const [x, z] of [[1.93, -0.13], [1.95, -0.74]]) {
    tapered(M.butter, x, 0.16, z, 0.16, 0.065, 0.33, 7);
    tapered(M.butter, x, 0.49, z, 0.065, 0.17, 0.40, 7);
    cylinder(M.clay, x, 0.51, z, 0.087, 0.07, { seg: 7, res: 1 });
    for (const s of [-1, 0, 1]) box(M.brass, x + s * 0.07, 0.92, z, 0.025, 0.14, 0.035);
  }

  // Rainwater goods and an AC condenser on load-bearing brackets at the rear.
  for (const x of [-2.35, 1.51]) cylinder(M.teal, x, 2.64, hz, 0.045, 4.26, { axis: 'z', seg: 8, res: 1 });
  for (const x of [-2.23, 1.40]) {
    cylinder(M.teal, x, 1.47, -1.91, 0.035, 2.27, { seg: 8, res: 1 });
    for (const y of [0.72, 2.11]) box(M.steel, x, y, -1.945, 0.11, 0.05, 0.07);
    beam(M.teal, [x, 0.34, -1.91], [x, 0.20, -2.04], 0.065);
    beam(M.teal, [x, 2.59, -1.91], [x + (x < 0 ? -0.12 : 0.11), 2.64, -1.91], 0.065);
  }
  roundedBox(M.ivory, -0.38, 0.84, -2.015, 0.76, 0.55, 0.29, 0.045, soft);
  atlasRect(-0.38, 0.84, -2.166, 0.65, 0.47, '-z', [128, 112, 128, 144]);
  for (const x of [-0.64, -0.12]) {
    box(M.steel, x, 0.52, -2.02, 0.055, 0.08, 0.34);
    box(M.steel, x, 0.64, -1.89, 0.055, 0.29, 0.055);
  }
  beam(M.ivory, [-0.77, 0.78, -2.00], [-0.90, 0.78, -2.00], 0.045);
  beam(M.ivory, [-0.90, 0.78, -2.00], [-0.90, 1.20, -1.90], 0.045);
  // Small flashed roof vent clear of the tower and rotor.
  const flashing = box(M.steel, 0.62, 3.12, -1.23, 0.30, 0.045, 0.29);
  transform(flashing, { rotZ: -Math.atan2(0.94, 1.91) * 180 / Math.PI, about: [0.62, 3.12, -1.23] });
  cylinder(M.steel, 0.62, 3.35, -1.23, 0.085, 0.60, { seg: 8, res: 1 });
  cylinder(M.dark, 0.62, 3.65, -1.23, 0.13, 0.06, { seg: 8, res: 1 });

  // Quiet garden bench, pots and covered sorting bin at the back.
  for (const x of [-1.78, -1.02]) {
    box(M.teal, x, 0.375, -2.03, 0.065, 0.43, 0.22);
    box(M.teal, x, 0.66, -1.94, 0.055, 0.65, 0.055);
  }
  for (const z of [-2.13, -2.02, -1.91]) box(M.wood, -1.40, 0.61, z, 0.99, 0.06, 0.09);
  for (const y of [0.79, 0.94]) box(M.wood, -1.40, y, -1.93, 0.99, 0.11, 0.05);
  roundedBox(M.teal, 1.91, 0.42, -1.70, 0.39, 0.49, 0.36, 0.035, soft);
  roundedBox(M.ivory, 1.91, 0.68, -1.70, 0.43, 0.065, 0.40, 0.025, soft);
  atlasRect(1.91, 0.46, -1.884, 0.32, 0.15, '-z', [160, 64, 96, 48]);
  planter(2.06, 0.16, 1.77, 0.27, true);
  planter(-2.18, 0.16, 2.04, 0.30, true);
  planter(0.58, 0.16, -2.05, 0.28);
  for (const [x, z, angle] of [[1.55, 1.98, -7], [1.64, 1.54, 6]]) {
    const paver = box(M.stone, x, 0.183, z, 0.35, 0.046, 0.29);
    transform(paver, { rotY: angle, about: [x, 0.183, z] });
  }

  return {
    materials: [
      { name: 'Warm lime plaster', texture: 0 }, { name: 'Weathered coral roof tiles', texture: 1 },
      { name: 'Walnut timber and mill spars', texture: 2 }, { name: 'Opaque curtained glass', texture: 3 },
      { name: 'Korean home signs and furnished rooms', texture: 4 }, { name: 'Soft concrete and well stone', texture: 5 },
      { name: 'Ivory window bars and sail battens', color: rgb(P.ivory) },
      { name: 'Sage shutters and garden', color: rgb(P.sage) },
      { name: 'Teal painted metal', color: rgb(P.teal) },
      { name: 'Charcoal fittings', color: rgb(P.charcoal) },
      { name: 'Brushed steel utilities', color: rgb(P.steel) },
      { name: 'Warm brass hardware', color: rgb(P.brass) },
      { name: 'Clay pots and red sails', color: rgb(P.clay) },
      { name: 'Garden foliage', color: rgb(P.sage.map(n => n * 0.72)) },
      { name: 'Warm light and wheat', color: rgb(P.butter) },
      { name: 'Blush garden flowers', color: rgb(P.blush) },
      { name: 'Still well water', color: rgb(P.sky) },
      { name: 'Dark garden soil', color: rgb(WOODS.walnut.base.map(n => n * 0.65)) },
      { name: 'Coral red sailcloth', color: rgb(P.clay.map((n, i) => n * 0.7 + P.blush[i] * 0.3)) },
    ],
    textures: [await plasterTexture(P.cream, { size: 256 }),
      await roofTexture(P.clay, { size: 256, rows: 7 }),
      await woodTexture('walnut', { size: 128, marks: false }),
      await glassTexture({ size: 128, tint: P.sky }), await artTexture(),
      await concreteTexture(P.warmGrey, { size: 128, joint: 0.5 })],
    bake: { rays: 48, far: 0.85, strength: 0.44 },
  };
}

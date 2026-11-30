import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, concreteTexture, paintTexture,
  glassTexture, drawing,
} from '../../style.mjs';

const rgb = c => [...c.map(v => v / 255), 1];
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const M = {
  wall: 0, canopy: 1, paving: 2, glass: 3, print: 4,
  ivory: 5, teal: 6, navy: 7, steel: 8, sand: 9, wood: 10,
  charcoal: 11, clay: 12, sage: 13, mint: 14, peach: 15, butter: 16,
};
const SOFT = { seg: 1, res: 0.8 };

function patch(x, y, z, w, h, facing, rect, texW = 512, texH = 512) {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((a, i) => i % 2 ? (v + a * rh) / texH : (u + a * rw) / texW);
  return p;
}

function stationAtlas() {
  const txt = (x, y, size, value, fill = C.navy, extra = '') =>
    `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei, sans-serif" font-size="${size}" fill="${fill}" ${extra}>${value}</text>`;
  const bottles = Array.from({ length: 7 }, (_, i) => {
    const x = 30 + i * 29, top = 101 + (i % 3) * 7, color = [C.mint, C.butter, C.peach, C.sky][i % 4];
    return `<rect x="${x}" y="${top}" width="20" height="56" rx="4" fill="${color}" stroke="${C.navy}" stroke-width="2"/><rect x="${x + 5}" y="${top - 8}" width="10" height="10" rx="2" fill="${C.teal}"/><rect x="${x + 4}" y="${top + 17}" width="12" height="11" rx="2" fill="${C.ivory}"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${C.ivory}"/>
    <g>
      <rect x="7" y="7" width="498" height="96" rx="12" fill="${C.cream}" stroke="${C.teal}" stroke-width="7"/>
      <path d="M44 27 C31 46 23 56 23 68 A22 22 0 0 0 67 68 C67 56 57 41 44 27Z" fill="${C.sage}"/>
      <path d="M34 68 Q35 79 48 82" fill="none" stroke="${C.ivory}" stroke-width="5" stroke-linecap="round"/>
      ${txt(287, 66, 61, '새봄 주유소', C.navy, 'text-anchor="middle" font-weight="bold"')}
      ${txt(287, 91, 21, '셀프 · 휘발유 · 경유', C.teal, 'text-anchor="middle"')}
      <rect x="8" y="111" width="128" height="74" rx="8" fill="${C.teal}"/>
      ${txt(72, 158, 30, '영업중', C.ivory, 'text-anchor="middle"')}
      <rect x="143" y="111" width="128" height="74" rx="8" fill="${C.navy}"/>
      ${txt(207, 158, 31, '07-24', C.ivory, 'text-anchor="middle"')}
      <rect x="278" y="111" width="226" height="74" rx="8" fill="${C.sand}"/>
      ${txt(391, 147, 27, '사무실 · 결제', C.navy, 'text-anchor="middle" font-weight="bold"')}
      ${txt(391, 169, 17, '카드 / 현금', C.charcoal, 'text-anchor="middle"')}
      <rect x="8" y="194" width="244" height="310" rx="6" fill="${C.sky}"/>
      <rect x="20" y="210" width="220" height="206" fill="${C.cream}"/>
      <rect x="28" y="220" width="204" height="185" fill="${C.navy}"/>
      <rect x="28" y="379" width="204" height="26" fill="${C.teal}"/>
      ${[0, 1, 2].map(i => `<rect x="35" y="${256 + i * 48}" width="190" height="7" fill="${C.ivory}"/>`).join('')}
      ${bottles}
      <path d="M24 204 L62 204 L193 416 L169 416 M127 204 L145 204 L242 365 L242 398Z" fill="${C.white}" opacity=".18"/>
      <rect x="264" y="194" width="240" height="310" rx="6" fill="${C.sky}"/>
      <rect x="278" y="211" width="212" height="194" fill="${C.cream}"/>
      <rect x="292" y="229" width="84" height="67" rx="3" fill="${C.teal}"/>
      <rect x="299" y="236" width="70" height="48" fill="${C.navy}"/>
      <rect x="306" y="244" width="56" height="29" fill="${C.sky}"/>
      <path d="M334 285 V302 M321 303 H347" stroke="${C.navy}" stroke-width="5"/>
      <circle cx="438" cy="252" r="28" fill="${C.ivory}" stroke="${C.sand}" stroke-width="5"/>
      <path d="M438 232 V253 L453 261" fill="none" stroke="${C.navy}" stroke-width="4"/>
      <rect x="286" y="327" width="195" height="57" fill="${C.sand}"/>
      <rect x="286" y="321" width="195" height="10" fill="${C.ivory}"/>
      <rect x="300" y="345" width="61" height="30" rx="3" fill="${C.peach}"/>
      <rect x="377" y="340" width="88" height="41" rx="3" fill="${C.navy}"/>
      <path d="M28 194 L67 194 L218 504 L193 504 M265 194 L302 194 L449 504 L425 504" stroke="${C.white}" stroke-width="9" opacity=".27"/>
    </g>
  </svg>`;
}

function tube(a, b, radius = 0.025, material = M.steel) {
  const d = b.map((v, i) => v - a[i]), len = Math.hypot(...d);
  const part = cylinder(material, 0, 0, 0, radius, len, { seg: 8, res: 10 });
  transform(part, {
    rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI,
    move: a.map((v, i) => (v + b[i]) / 2),
  });
  return part;
}

function windowFront(x, y, z, w, h, room) {
  box(M.navy, x, y, z - 0.016, w + 0.12, h + 0.12, 0.08);
  decal(M.glass, x, y, z + 0.027, w, h, '+z');
  patch(x, y, z + 0.031, w - 0.035, h - 0.035, '+z', room, 512, 512);
  for (const s of [-1, 1]) {
    box(M.ivory, x + s * (w / 2 + 0.035), y, z + 0.048, 0.06, h + 0.12, 0.07);
    box(M.ivory, x, y + s * (h / 2 + 0.035), z + 0.048, w + 0.12, 0.06, 0.07);
  }
  box(M.teal, x, y, z + 0.056, 0.035, h, 0.035);
  box(M.steel, x, y - h / 2 - 0.11, z + 0.06, w + 0.22, 0.055, 0.18);
  box(M.sand, x, y - h / 2 - 0.17, z, w + 0.28, 0.09, 0.26);
}

export default async function make(row) {
  const textures = [
    await plasterTexture(P.cream, { size: 256, seed: 93 }),
    await paintTexture(P.sage, { size: 128, seed: 37, chips: 1, under: P.sand }),
    await concreteTexture(P.sand, { size: 128, seed: 127, joint: 0.8 }),
    await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128, seed: 113 }),
    await drawing(stationAtlas(), 512, 512),
  ];
  const materials = [
    { name: 'Warm cream station render', texture: 0 },
    { name: 'Sage enamel canopy', texture: 1 },
    { name: 'Sandstone and concrete', texture: 2 },
    { name: 'Opaque reflected shop glass', texture: 3 },
    { name: 'Korean station signs and interior display', texture: 4 },
    ...[
      ['Ivory enamel', P.ivory], ['Petrol teal', P.teal], ['Slate blue', P.navy],
      ['Galvanized steel', P.steel], ['Warm trim', P.sand], ['Oak service wood', WOODS.oak.base],
      ['Charcoal rubber', P.charcoal], ['Terracotta', P.clay], ['Leaf green', P.sage],
      ['Fresh mint', P.mint], ['Soft safety peach', P.peach], ['Amber lighting', P.butter],
    ].map(([name, color]) => ({ name, color: rgb(color) })),
  ];

  const W = row.w, D = row.d, H = row.h;
  const bodyW = 5.1872, bodyD = 5.077, bodyZ = -0.65, bodyH = 2.76;
  const bodyFront = bodyZ + bodyD / 2;
  const front = D / 2;

  // The original low office block, its flat roof and the broad two-post canopy remain the silhouette.
  box(M.paving, 0, 0.085, bodyZ, bodyW - 0.04, 0.17, bodyD - 0.04);
  box(M.wall, 0, bodyH / 2, bodyZ, bodyW, bodyH, bodyD, { uv: 2.4, res: 0.72 });
  box(M.paving, 0, 0.31, bodyZ, bodyW - 0.08, 0.26, bodyD - 0.08);
  box(M.ivory, 0, 0.47, bodyZ, bodyW - 0.04, 0.055, bodyD - 0.04);
  box(M.navy, 0, 2.80, bodyZ, bodyW - 0.08, 0.10, bodyD - 0.08, { res: 1.1 });
  // Raised parapet, a narrow pale coping and a clean flat roof.
  for (const s of [-1, 1]) {
    box(M.wall, s * (bodyW / 2 - 0.055), 2.91, bodyZ, 0.11, 0.16, bodyD - 0.12);
    box(M.ivory, s * (bodyW / 2 - 0.055), 3.00, bodyZ, 0.14, 0.035, bodyD - 0.10);
  }
  for (const z of [bodyZ - bodyD / 2 + 0.06, bodyFront - 0.06]) {
    box(M.wall, 0, 2.91, z, bodyW - 0.10, 0.16, 0.12);
    box(M.ivory, 0, 3.00, z + (z < 0 ? 0.01 : 0), bodyW - 0.08, 0.035, 0.14);
  }

  // Slightly softened canopy slab with the original full span and two slender front supports.
  roundedBox(M.canopy, 0, H - 0.075, 0, W, 0.15, D, 0.045, { seg: 2, res: 0.9 });
  box(M.teal, 0, 3.055, front - 0.10, W - 0.06, 0.30, 0.18);
  box(M.ivory, 0, 2.887, front - 0.10, W - 0.11, 0.035, 0.19);
  box(M.butter, 0, 2.895, front - 0.202, W - 0.20, 0.018, 0.012);
  for (const s of [-1, 1]) {
    const x = s * 3.48, z = front - 0.39;
    box(M.wood, x, 1.635, z, 0.12, 3.27, 0.12, { uv: 1.2 });
    roundedBox(M.sand, x, 0.15, z, 0.22, 0.30, 0.22, 0.035, SOFT);
    box(M.ivory, x, 3.245, z, 0.19, 0.07, 0.19);
    // Canopy edge rails and low-glare service lights.
    box(M.teal, s * (W / 2 - 0.055), 3.055, 0, 0.11, 0.30, D - 0.20);
    box(M.ivory, s * 1.48, 3.262, -0.12, 0.68, 0.025, 0.22);
    box(M.butter, s * 1.48, 3.245, -0.12, 0.58, 0.014, 0.16);
  }
  patch(0, 3.05, front - 0.001, 3.55, 0.28, '+z', [0, 0, 512, 104]);

  // Main front display windows with a softly illustrated fluids shelf and the cashier's desk behind glass.
  const displayY = 1.52, windowZ = bodyFront + 0.045;
  windowFront(-1.95, displayY, windowZ, 1.08, 1.22, [8, 194, 244, 310]);
  windowFront(1.95, displayY, windowZ, 1.08, 1.22, [264, 194, 240, 310]);

  // A compact forward vestibule brings the working entrance close to the canopy's front approach.
  const vestibuleW = 2.82, vestibuleD = 1.30, vestibuleZ = (bodyFront + front - 0.01) / 2;
  for (const s of [-1, 1]) box(M.wall, s * (vestibuleW / 2 - 0.055), 1.38, vestibuleZ, 0.11, 2.76, vestibuleD, { uv: 1.4 });
  // Door and sidelights are real openings in a light front shell rather than panels hidden behind a solid wall.
  box(M.wall, 0, 2.46, front - 0.055, vestibuleW, 0.60, 0.10);
  for (const s of [-1, 1]) {
    box(M.wall, s * 0.70, 1.08, front - 0.055, 0.20, 2.16, 0.10);
    box(M.wall, s * 1.355, 1.08, front - 0.055, 0.11, 2.16, 0.10);
    box(M.wall, s * 1.10, 0.275, front - 0.055, 0.45, 0.55, 0.10);
  }
  box(M.teal, 0, 2.52, front - 0.035, 2.20, 0.37, 0.04);
  patch(0, 2.52, front - 0.001, 1.98, 0.28, '+z', [278, 111, 226, 74]);
  // Framed glass door, push bar, address plate and matching narrow sidelights.
  const doorY = 1.08, doorZ = front - 0.065;
  box(M.navy, 0, doorY, doorZ, 0.98, 2.10, 0.07);
  box(M.teal, 0, doorY, doorZ + 0.034, 0.84, 2.02, 0.025);
  decal(M.glass, 0, 1.29, front - 0.008, 0.69, 1.42, '+z');
  box(M.ivory, 0, 0.29, front - 0.015, 0.78, 0.08, 0.018);
  box(M.ivory, -0.47, doorY, front - 0.015, 0.055, 2.14, 0.025);
  box(M.ivory, 0.47, doorY, front - 0.015, 0.055, 2.14, 0.025);
  box(M.ivory, 0, 2.15, front - 0.015, 0.98, 0.055, 0.025);
  box(M.steel, 0.23, 1.03, front - 0.004, 0.42, 0.038, 0.008);
  for (const x of [0.04, 0.42]) box(M.steel, x, 1.03, front - 0.004, 0.025, 0.06, 0.008);
  patch(0.75, 1.90, front - 0.002, 0.38, 0.23, '+z', [143, 111, 128, 74]);
  for (const s of [-1, 1]) {
    box(M.navy, s * 1.10, 1.31, front - 0.055, 0.45, 1.64, 0.07);
    decal(M.glass, s * 1.10, 1.31, front - 0.006, 0.35, 1.48, '+z');
    box(M.ivory, s * 1.10, 1.31, front - 0.025, 0.055, 1.61, 0.025);
    box(M.ivory, s * 1.10, 2.12, front - 0.025, 0.45, 0.055, 0.025);
    // Warm wall lamps and the little crash bollards picked out in the original render.
    box(M.navy, s * 1.355, 2.05, front - 0.012, 0.11, 0.26, 0.02);
    roundedBox(M.butter, s * 1.355, 2.05, front - 0.004, 0.075, 0.15, 0.008, 0.004, SOFT);
  }
  // Two compact concrete steps stay under the existing canopy footprint.
  box(M.paving, 0, 0.055, 2.99, 1.28, 0.11, 0.36);
  box(M.paving, 0, 0.13, 2.77, 1.12, 0.15, 0.34);
  box(M.ivory, 0, 0.117, 2.99, 1.20, 0.018, 0.28);
  box(M.navy, 0, 0.012, 3.125, 0.88, 0.024, 0.06);

  // Roof-top water tank, paired vents, service hatch and tidy plumbing.
  box(M.steel, -1.63, 3.045, -2.36, 0.52, 0.30, 0.48);
  box(M.teal, -1.63, 3.205, -2.36, 0.58, 0.045, 0.54);
  box(M.ivory, -1.63, 3.045, -2.115, 0.22, 0.13, 0.018);
  for (const x of [-0.65, 0.75]) {
    box(M.steel, x, 2.975, -2.15, 0.36, 0.05, 0.36);
    cylinder(M.steel, x, 3.075, -2.15, 0.105, 0.17, { seg: 10, res: 8 });
    cylinder(M.navy, x, 3.165, -2.15, 0.15, 0.025, { seg: 10, res: 8 });
    cylinder(M.ivory, x, 3.185, -2.15, 0.17, 0.028, { seg: 10, res: 8 });
  }
  box(M.steel, 1.62, 2.94, -2.20, 0.36, 0.08, 0.36);

  // A compact service meter and conduit give the otherwise plain rear wall a useful purpose.
  const bodyBack = bodyZ - bodyD / 2;
  box(M.ivory, 0.84, 1.24, bodyBack + 0.10, 0.88, 0.74, 0.16);
  box(M.navy, 0.84, 1.24, bodyBack + 0.013, 0.70, 0.56, 0.018);
  box(M.teal, 0.84, 1.44, bodyBack + 0.012, 0.58, 0.18, 0.012);
  for (const x of [0.66, 0.84, 1.02]) {
    box(M.ivory, x, 1.08, bodyBack + 0.012, 0.035, 0.10, 0.012);
    box(M.steel, x, 0.98, bodyBack + 0.012, 0.07, 0.025, 0.016);
  }
  for (const x of [-1.72, 1.82]) {
    tube([x, 0.16, bodyBack + 0.045], [x, 2.42, bodyBack + 0.045], 0.025, M.teal);
    for (const y of [0.48, 1.34, 2.25]) box(M.ivory, x, y, bodyBack + 0.03, 0.10, 0.04, 0.04);
  }

  // Rainwater downpipe with clips; side-mounted AC is bracketed, not hovering.
  tube([bodyW / 2 - 0.03, 2.66, -2.98], [bodyW / 2 - 0.03, 0.18, -2.98], 0.035, M.teal);
  for (const y of [0.42, 1.30, 2.24]) box(M.ivory, bodyW / 2 + 0.012, y, -2.98, 0.08, 0.045, 0.12);
  box(M.steel, 2.83, 1.10, -1.10, 0.42, 0.68, 0.88);
  box(M.ivory, 2.85, 1.11, -1.10, 0.38, 0.61, 0.79);
  cylinder(M.navy, 3.055, 1.11, -1.10, 0.23, 0.025, { axis: 'x', seg: 10, res: 8 });
  cylinder(M.steel, 3.074, 1.11, -1.10, 0.17, 0.018, { axis: 'x', seg: 10, res: 8 });
  for (const angle of [0, 60, 120]) {
    const blade = box(M.steel, 3.09, 1.11, -1.10, 0.022, 0.41, 0.025);
    transform(blade, { rotX: angle, about: [3.09, 1.11, -1.10] });
  }
  for (const z of [-1.42, -0.78]) {
    box(M.steel, 2.78, 0.70, z, 0.46, 0.055, 0.07);
    box(M.steel, 2.70, 0.82, z, 0.06, 0.22, 0.06);
  }

  // Useful but quiet service-side detail: a labelled utility cabinet and rear wall light.
  box(M.ivory, -2.57, 1.54, -0.20, 0.08, 0.54, 0.72);
  box(M.navy, -2.615, 1.54, -0.20, 0.022, 0.40, 0.56);
  for (let i = 0; i < 5; i++) box(M.steel, -2.633, 1.37 + i * 0.075, -0.20, 0.025, 0.022, 0.51);
  box(M.teal, 2.58, 1.95, 1.18, 0.025, 0.31, 0.24);
  roundedBox(M.butter, 2.60, 1.95, 1.18, 0.035, 0.18, 0.13, 0.014, SOFT);

  // A small bench and two leafy pots make the waiting spot feel cared for, without blocking the door.
  for (const x of [3.20, 3.61]) {
    for (const z of [-1.55, -0.98]) box(M.navy, x, 0.24, z, 0.055, 0.48, 0.055);
    box(M.navy, x, 0.43, -1.265, 0.07, 0.06, 0.64);
    box(M.navy, x, 0.68, -1.52, 0.05, 0.52, 0.05);
  }
  for (let i = 0; i < 4; i++) box(M.wood, 3.405, 0.46, -1.49 + i * 0.15, 0.52, 0.055, 0.10);
  for (const [x, z] of [[-2.91, 2.38], [2.92, 2.33]]) {
    cylinder(M.clay, x, 0.19, z, 0.20, 0.38, { seg: 10, res: 8 });
    cylinder(M.sand, x, 0.40, z, 0.22, 0.055, { seg: 10, res: 8 });
    cylinder(M.charcoal, x, 0.43, z, 0.17, 0.012, { seg: 10, res: 8 });
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4, lx = x + Math.cos(a) * 0.11, lz = z + Math.sin(a) * 0.11;
      tube([x, 0.43, z], [lx, 0.68 + (i % 2) * 0.08, lz], 0.018, M.sage);
      const leaf = box(i % 2 ? M.mint : M.sage, lx, 0.64 + (i % 2) * 0.08, lz, 0.19, 0.12, 0.085);
      transform(leaf, { rotY: i * 47, rotZ: i % 2 ? -20 : 20, about: [lx, 0.64 + (i % 2) * 0.08, lz] });
    }
  }
  // Paired street bollards reprise the small pale props beside the original entrance.
  for (const x of [-2.82, 2.82]) {
    roundedBox(M.ivory, x, 0.38, 1.83, 0.25, 0.76, 0.24, 0.035, SOFT);
    box(M.teal, x, 0.51, 1.957, 0.17, 0.13, 0.025);
    box(M.paving, x, 0.045, 1.83, 0.32, 0.09, 0.30);
  }

  return { materials, textures, bake: { rays: 48, far: 1.15, strength: 0.44 } };
}

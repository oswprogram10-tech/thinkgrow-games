// A working neighbourhood salt shop: retain the two-storey timber shed, blue
// gable, giant salt / shaker roof sign, and three right-hand crystallising pans.
import { box, roundedBox, cylinder as kitCylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, sidingTexture, roofTexture, woodTexture,
  glassTexture, concreteTexture, drawing } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, k) => a.map(v => v * k);
const C = {
  timber: mix(WOODS.oak.base, WOODS.walnut.base, .44),
  roof: mix(P.navy, P.teal, .35),
  teal: shade(P.teal, .73),
  ink: shade(P.navy, .64),
  soil: shade(WOODS.walnut.base, .48),
  water: mix(P.sky, P.teal, .82),
};
const rgb = a => `rgb(${a.map(Math.round).join(',')})`;
const linear = a => [...a.map(v => {
  const c = v / 255;
  return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
}), 1];
const M = { wall: 0, roof: 1, wood: 2, glass: 3, stone: 4, print: 5,
  ivory: 6, teal: 7, steel: 8, brass: 9, ink: 10, water: 11,
  salt: 12, mint: 13, clay: 14, leaf: 15, soil: 16, sand: 17 };
const REG = {
  main: [0, 0, 512, 112], open: [0, 116, 90, 40], number: [94, 116, 84, 40],
  sack: [182, 116, 90, 50], pan: [278, 116, 136, 44], recycle: [420, 116, 88, 58],
  fan: [0, 176, 112, 80], hours: [116, 178, 170, 72], process: [292, 180, 216, 70],
};

async function signAtlas() {
  const ivory = rgb(P.ivory), teal = rgb(C.teal), ink = rgb(C.ink), gold = rgb(P.brass);
  const t = (x, y, size, text, color = teal) =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="middle">${text}</text>`;
  const panel = (key, bg, contents) => {
    const [x, y, w, h] = REG[key];
    return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${bg}"/>${contents}</svg>`;
  };
  const sun = `<circle cx="49" cy="31" r="13" fill="${gold}"/>
    <path d="M17 83 L49 42 L79 83Z" fill="${rgb(P.sand)}"/>
    <path d="M24 81 L49 49 L72 81Z" fill="${ivory}"/>
    <path d="M17 91 Q32 82 48 91 T79 91" fill="none" stroke="${teal}" stroke-width="4"/>`;
  const main = `<rect x="5" y="5" width="502" height="102" rx="12" stroke="${gold}" stroke-width="3" fill="none"/>${sun}
    ${t(299, 51, 48, '천일염 염전')}${t(299, 92, 35, '&amp; 솔트 팩토리')}`;
  const fan = `<circle cx="40" cy="40" r="33" fill="${ink}"/>
    ${[0, 72, 144, 216, 288].map(a => `<path d="M40 40 Q9 35 23 15 Q43 15 40 40" fill="${rgb(P.steel)}" transform="rotate(${a} 40 40)"/>`).join('')}
    <circle cx="40" cy="40" r="30" stroke="${rgb(P.warmGrey)}" stroke-width="2" fill="none"/>
    <circle cx="40" cy="40" r="6" fill="${ivory}"/>
    ${[21, 31, 41, 51, 61].map(y => `<path d="M83 ${y} H103" stroke="${rgb(P.warmGrey)}" stroke-width="4"/>`).join('')}`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" font-family="WenQuanYi Zen Hei, sans-serif" font-weight="bold">
    <rect width="512" height="256" fill="${ivory}"/>
    ${panel('main', ivory, main)}
    ${panel('open', teal, t(45, 29, 25, '영업중', ivory))}
    ${panel('number', teal, t(42, 29, 25, '28-3', ivory))}
    ${panel('sack', ivory, `${t(45, 24, 22, '천일염')}${t(45, 43, 14, '바다의 선물', ink)}`)}
    ${panel('pan', teal, t(68, 31, 25, '천일염 결정지', ivory))}
    ${panel('recycle', rgb(P.mint), `<path d="M39 8 L53 27 H43 L38 20 L27 35 H16Z M61 26 L74 48 H48 V39 H58 L52 30Z M37 52 H12 L25 31 L33 36 L26 44 H40Z" fill="${teal}"/>`)}
    ${panel('fan', ivory, fan)}
    ${panel('hours', ivory, `${t(85, 27, 23, '소금 가게 · 체험')}${t(85, 56, 21, '09:00–18:00', ink)}`)}
    ${panel('process', teal, `${t(108, 29, 23, '햇살 · 바람 · 바다', ivory)}${t(108, 56, 21, '천천히 만든 소금', ivory)}`)}
  </svg>`, 512, 256);
}

function label(key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing);
  const [u, v, a, b] = REG[key];
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * b) / 256 : (u + n * a) / 512);
  return p;
}

function wrappedLabel(key, x, y, z, radius, w, h, rotation = 0) {
  const positions = [], normals = [], uvs = [], indices = [];
  const [u, v, a, b] = REG[key], segments = 8;
  for (let j = 0; j < 2; j++) for (let i = 0; i <= segments; i++) {
    const angle = rotation + (i / segments - .5) * w / radius;
    const nx = Math.sin(angle), nz = Math.cos(angle);
    positions.push(x + radius * nx, y + (j - .5) * h, z + radius * nz);
    normals.push(nx, 0, nz);
    uvs.push((u + a * i / segments) / 512, (v + b * (1 - j)) / 256);
  }
  for (let i = 0; i < segments; i++) indices.push(i, i + 1, i + segments + 2, i, i + segments + 2, i + segments + 1);
  allParts().push({ material: M.print, positions, normals, uvs, indices, decal: true,
    box: { min: [x - radius, y - h / 2, z - radius], max: [x + radius, y + h / 2, z + radius] } });
}

// Use rotation instead of swapping Y/Z, preserving outward cylinder winding.
function cylinder(m, x, y, z, r, h, options = {}) {
  if (options.axis !== 'z') return kitCylinder(m, x, y, z, r, h, { seg: 10, res: 10, ...options });
  return transform(kitCylinder(m, x, y, z, r, h, { seg: 10, res: 10, ...options, axis: 'y' }),
    { rotX: 90, about: [x, y, z] });
}

// A closed lathed silhouette gives the salt heaps and shaker softened profiles
// with very few vertices. All radial normals follow the actual tapered profile.
function lathe(m, x, y, z, profile, segments = 12) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length; j++) {
    const [r, h] = profile[j], a = profile[Math.max(0, j - 1)], b = profile[Math.min(profile.length - 1, j + 1)];
    const dr = b[0] - a[0], dh = b[1] - a[1], len = Math.hypot(dr, dh) || 1;
    for (let i = 0; i <= segments; i++) {
      const angle = i / segments * Math.PI * 2, c = Math.cos(angle), s = Math.sin(angle);
      positions.push(x + r * c, y + h, z + r * s);
      normals.push(dh / len * c, -dr / len, dh / len * s);
      uvs.push(i / segments, h);
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < segments; i++) {
    const k = j * (segments + 1) + i;
    indices.push(k, k + segments + 2, k + 1, k, k + segments + 1, k + segments + 2);
  }
  const r = Math.max(...profile.map(p => p[0]));
  const part = { material: m, positions, normals, uvs, indices,
    box: { min: [x - r, y + profile[0][1], z - r], max: [x + r, y + profile.at(-1)[1], z + r] } };
  allParts().push(part);
  return part;
}

function mound(x, y, z, r, h) {
  return lathe(M.salt, x, y, z, [[0, 0], [r * .92, 0], [r, h * .05],
    [r * .73, h * .31], [r * .39, h * .67], [.025, h], [0, h]], 8);
}

function face(orientation, plane) {
  const isX = orientation.endsWith('x'), sign = orientation.startsWith('-') ? -1 : 1;
  const at = (u, y, offset) => isX ? [plane + sign * offset, y, -sign * u] : [sign * u, y, plane + sign * offset];
  return {
    b(m, u, y, o, w, h, d) { return box(m, ...at(u, y, o), ...(isX ? [d, h, w] : [w, h, d])); },
    d(m, u, y, o, w, h) { return decal(m, ...at(u, y, o), w, h, orientation); },
    l(key, u, y, o, w, h) { return label(key, ...at(u, y, o), w, h, orientation); },
  };
}

function window(f, u, y, w, h, shop = false) {
  f.b(M.wood, u, y, .025, w + .13, h + .13, .07);
  f.b(M.ivory, u, y, .065, w, h, .045);
  f.d(M.glass, u, y, .089, w - .09, h - .09);
  if (shop) {
    for (const sy of [y - h * .30, y + h * .10]) {
      f.b(M.wood, u, sy, .105, w - .13, .04, .035);
      const n = Math.max(2, Math.floor(w / .28));
      for (let i = 0; i < n; i++) {
        const x = u + (i - (n - 1) / 2) * .255;
        f.b(M.salt, x, sy + .13, .114, .16, .22, .025);
        f.b(M.sand, x, sy + .247, .116, .13, .025, .027);
        f.b(i % 2 ? M.teal : M.brass, x, sy + .13, .129, .12, .06, .006);
      }
    }
  }
  f.b(M.teal, u, y, .133, .038, h - .04, .035);
  f.b(M.ivory, u, y + h * .22, .132, w - .03, .032, .03);
  f.b(M.stone, u, y - h / 2 - .06, .09, w + .22, .10, .22);
}

function plant(x, z) {
  roundedBox(M.clay, x, .385, z, .29, .33, .29, .025, { res: 10, seg: 1 });
  box(M.soil, x, .554, z, .23, .02, .23);
  for (const [dx, dz, a] of [[-.07, 0, -23], [.07, .03, 27], [0, -.045, 3]]) {
    transform(box(M.leaf, x + dx, .73, z + dz, .075, .37, .055),
      { rotZ: a, about: [x + dx, .56, z + dz] });
  }
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  // The plinth fixes the exact collision footprint and grounds every detail.
  box(M.stone, 0, .07, 0, W, .14, D, { uv: 1.35 });
  box(M.ivory, 0, .175, 0, W - .12, .07, D - .12);
  box(M.wall, -.56, 1.65, -.02, 3.32, 2.88, 3.72, { uv: 1.30, res: .85 });
  box(M.stone, -.56, .34, -.02, 3.36, .26, 3.76, { uv: 1.2 });
  for (const x of [-2.18, 1.06]) for (const z of [-1.84, 1.80])
    box(M.wood, x, 1.70, z, .10, 2.80, .11, { uv: 1.0 });
  // The characteristic cream storey band wraps the shed but clears the door.
  for (const z of [-1.901, 1.861]) {
    if (z < 0) box(M.ivory, -.56, 1.61, z, 3.35, .085, .055);
    else {
      box(M.ivory, -1.37, 1.61, z, 1.72, .085, .055);
      box(M.ivory, .82, 1.61, z, .51, .085, .055);
    }
  }
  for (const x of [-2.241, 1.121]) box(M.ivory, x, 1.61, -.02, .055, .085, 3.75);

  prism(M.roof, M.wall, -.56, 3.10, -.02, 3.68, 4.16, .77,
    { ridge: 'z', slab: .085, uv: 1.42, res: .9 });
  const angle = Math.atan2(.77, 1.84) * 180 / Math.PI;
  for (const z of [-2.125, 2.085]) for (const s of [-1, 1]) {
    const x = -.56 + s * .92;
    transform(box(M.teal, x, 3.485, z, 1.995, .095, .07), { rotZ: -s * angle, about: [x, 3.485, z] });
  }
  cylinder(M.teal, -.56, 3.885, -.02, .061, 4.16, { axis: 'z', seg: 8 });
  for (const x of [-2.40, 1.28]) cylinder(M.teal, x, 3.075, -.02, .052, 4.20, { axis: 'z', seg: 8 });

  // The original rooftop landmark stays a salt mound and a very large shaker.
  box(M.wood, -.57, 3.91, -.15, 2.34, .44, 1.10, { uv: 1.2 });
  roundedBox(M.sand, -.57, 4.17, -.15, 2.48, .10, 1.20, .035, { res: 10, seg: 1 });
  mound(-1.22, 4.22, -.15, .55, 1.52);
  lathe(M.salt, .22, 4.22, -.15, [[0, 0], [.25, 0], [.30, .07], [.30, 1.12], [.26, 1.26], [0, 1.26]]);
  cylinder(M.teal, .22, 5.14, -.15, .306, .37, { seg: 12 });
  lathe(M.steel, .22, 5.48, -.15, [[0, 0], [.29, 0], [.34, .06], [.34, .20], [.29, .32], [.18, H - 5.48 - .008], [0, H - 5.48 - .008]]);
  for (const [dx, dz] of [[0, 0], [-.11, 0], [.11, 0], [0, -.11], [0, .11]])
    cylinder(M.ink, .22 + dx, H - .004, -.15 + dz, .027, .008, { seg: 6 });
  wrappedLabel('sack', .22, 5.14, -.15, .308, .36, .20);
  wrappedLabel('sack', .22, 5.14, -.15, .308, .36, .20, Math.PI);
  for (const x of [-1.75, -.63, .63]) box(M.brass, x, 3.94, .409, .045, .15, .018);

  const front = face('+z', 1.84), right = face('+x', 1.10);
  const back = face('-z', -1.88), left = face('-x', -2.22);
  roundedBox(M.teal, -.56, 2.98, 1.981, 3.19, .63, .16, .045, { res: 10, seg: 1 });
  label('main', -.56, 2.98, 2.063, 3.08, .54);
  // Keep the original round sun / salt crest beneath the front gable peak.
  cylinder(M.brass, -.56, 3.52, 2.095, .17, .045, { axis: 'z', seg: 12 });
  cylinder(M.teal, -.56, 3.52, 2.121, .135, .012, { axis: 'z', seg: 12 });
  for (const [x, y, size] of [[-.61, 3.49, .09], [-.51, 3.49, .07], [-.56, 3.57, .055]])
    transform(box(M.salt, x, y, 2.131, size, size, .018), { rotZ: 45, about: [x, y, 2.131] });
  window(front, -1.69, 2.29, .61, .55);
  window(front, .67, 2.29, .53, .55);
  window(front, -1.38, 1.22, 1.12, 1.18, true);
  // A short entrance surround brings the door onto the catalog entrance line.
  box(M.wood, 0, 1.235, 2.035, 1.05, 2.05, .42);
  box(M.teal, 0, 1.24, 2.246, .89, 1.97, .056);
  decal(M.glass, 0, 1.45, 2.276, .72, 1.29, '+z');
  box(M.wood, 0, .53, 2.276, .74, .34, .007);
  box(M.ivory, 0, 1.05, 2.278, .75, .04, .004);
  box(M.brass, .26, 1.20, 2.279, .045, .34, .002);
  label('open', -.02, 1.58, 2.280, .40, .178);
  box(M.stone, 0, .235, 2.06, 1.17, .05, .44);
  box(M.ivory, 0, .285, 2.035, 1.06, .05, .37);
  label('number', .75, 1.92, 1.905, .31, .15);
  box(M.ink, .75, 2.16, 1.92, .11, .20, .14);
  roundedBox(M.brass, .75, 2.16, 2.015, .17, .18, .10, .025, { res: 10, seg: 1 });
  box(M.ivory, .75, 2.16, 2.071, .11, .12, .014);
  label('hours', 0, .53, 2.280, .51, .216);

  // A striped canvas shade sits above the bags in the shop window.
  for (let i = 0; i < 7; i++) {
    const x = -2.073 + (i + .5) * .198;
    transform(box(i % 2 ? M.ivory : M.teal, x, 1.97, 2.015, .198, .055, .44),
      { rotX: 12, about: [x, 1.97, 2.015] });
    box(i % 2 ? M.ivory : M.teal, x, 1.87, 2.228, .198, .12, .035);
  }
  for (const x of [-2.06, -.70])
    transform(box(M.brass, x, 1.81, 2.04, .025, .025, .37), { rotX: -26, about: [x, 1.81, 2.04] });

  // Three shallow working salt pans keep the original right-hand side layout.
  box(M.stone, 1.78, .265, -.02, 1.13, .11, 3.87, { uv: 1.0 });
  for (const [i, z] of [-1.27, -.02, 1.23].entries()) {
    box(M.ink, 1.78, .331, z, 1.04, .035, 1.14);
    box(M.water, 1.78, .355, z, .94, .018, 1.02);
    for (const [x, zz, w] of [[1.59, z - .28, .24], [1.94, z + .31, .19]])
      box(M.ivory, x, .365, zz, w, .002, .011);
    for (const x of [1.253, 2.307]) box(M.stone, x, .375, z, .065, .12, 1.20);
    for (const zz of [z - .57, z + .57]) box(M.stone, 1.78, .375, zz, 1.12, .12, .065);
    mound(1.79 + (i % 2 ? .07 : -.06), .365, z + .05, .27, .46 + i * .035);
    for (const [dx, dz, a] of [[-.27, -.27, 20], [.28, .20, 40], [-.18, .27, 15]])
      transform(box(M.salt, 1.78 + dx, .385, z + dz, .10, .045, .09), { rotY: a, about: [1.78 + dx, .385, z + dz] });
  }
  box(M.teal, 1.78, .43, 1.851, 1.06, .22, .055);
  label('pan', 1.78, .43, 1.882, .99, .19);
  // A rake rests in the nearest pan, with its teeth meeting the salt bed.
  box(M.wood, 2.12, 1.04, 1.57, .045, 1.32, .045);
  box(M.wood, 2.12, .425, 1.57, .39, .085, .10);
  for (const x of [1.97, 2.045, 2.12, 2.195, 2.27]) box(M.brass, x, .378, 1.60, .025, .045, .09);
  cylinder(M.teal, 1.23, .50, -.04, .028, 3.55, { axis: 'z', seg: 8 });
  for (const z of [-1.28, -.02, 1.23]) {
    cylinder(M.brass, 1.33, .50, z - .31, .022, .20, { axis: 'x', seg: 8 });
    box(M.teal, 1.23, .45, z - .31, .075, .13, .08);
  }
  window(right, -.85, 2.24, .72, .72);
  window(right, .83, 2.24, .72, .72);
  window(right, .05, 1.16, 1.46, .68, true);
  right.b(M.teal, .03, 2.86, .04, 2.23, .29, .07);
  right.l('process', .03, 2.86, .079, 2.10, .235);

  // The rear and far wall are finished as a working neighbourhood workshop.
  window(back, .65, 2.29, .99, .65);
  window(back, -.67, 2.29, .66, .65);
  window(left, .74, 2.24, .83, .70);
  window(left, -.82, 2.24, .83, .70);
  window(left, .78, 1.17, 1.20, .67, true);
  back.b(M.wood, .90, 1.02, .038, 1.13, 1.47, .08);
  back.b(M.teal, .90, 1.02, .086, 1.00, 1.34, .035);
  back.b(M.ivory, .90, 1.43, .109, .82, .35, .018);
  back.b(M.brass, .55, 1.02, .116, .04, .19, .023);
  back.l('process', -.65, 1.45, .016, 1.20, .39);
  box(M.stone, -.90, .24, -2.02, 1.24, .06, .35);
  // Condenser and brackets are attached to the left wall, clear of the paving.
  left.b(M.steel, -.73, 1.12, .105, .75, .57, .19);
  left.l('fan', -.73, 1.12, .203, .70, .50);
  for (const u of [-1.0, -.46]) {
    left.b(M.ink, u, .79, .12, .04, .10, .22);
    left.b(M.ink, u, .89, .035, .04, .30, .05);
  }
  for (const x of [-2.31, 1.18]) {
    cylinder(M.teal, x, 1.66, -1.98, .038, 2.82, { seg: 8 });
    cylinder(M.teal, x, .275, -1.91, .038, .18, { axis: 'z', seg: 8 });
    for (const y of [.55, 1.68, 2.78]) box(M.steel, x, y, -1.98, .105, .035, .10);
  }
  cylinder(M.teal, -2.355, 3.07, -1.98, .038, .11, { axis: 'x', seg: 8 });
  cylinder(M.teal, 1.23, 3.07, -1.98, .038, .12, { axis: 'x', seg: 8 });
  cylinder(M.steel, -1.53, 3.68, -1.12, .085, .45, { seg: 8 });
  cylinder(M.ink, -1.53, 3.92, -1.12, .135, .06, { seg: 8 });

  // A little salt pallet, potted coastal plants, recycling and a timber bench.
  box(M.wood, -1.49, .28, 2.04, 1.05, .14, .37, { uv: 1.0 });
  for (const x of [-1.78, -1.27]) {
    roundedBox(M.salt, x, .49, 2.04, .40, .29, .31, .045, { res: 10, seg: 1 });
    box(M.sand, x, .642, 2.04, .32, .032, .24);
    label('sack', x, .49, 2.199, .29, .16);
  }
  roundedBox(M.wood, -.82, .24, 2.055, .33, .06, .34, .02, { res: 10, seg: 1 });
  mound(-.82, .27, 2.055, .145, .25);
  plant(-2.28, 1.76);
  plant(.84, 2.05);
  roundedBox(M.mint, 1.73, .48, -2.06, .38, .54, .35, .035, { res: 10, seg: 1 });
  box(M.teal, 1.73, .77, -2.06, .41, .055, .38);
  label('recycle', 1.73, .50, -2.238, .24, .17, '-z');
  for (const x of [-.16, .70]) box(M.teal, x, .405, -2.06, .065, .39, .28);
  for (const z of [-2.17, -2.06, -1.95]) box(M.wood, .27, .63, z, 1.14, .06, .09);
  for (const x of [-.16, .70]) box(M.teal, x, .76, -1.94, .045, .34, .045);
  for (const y of [.78, .91]) box(M.wood, .27, y, -1.94, 1.14, .10, .045);

  return {
    materials: [
      { name: 'Warm weathered timber siding', texture: 0 },
      { name: 'Muted blue roof shingles', texture: 1 },
      { name: 'Oak frames and working tools', texture: 2 },
      { name: 'Opaque shop glass and reflections', texture: 3 },
      { name: 'Paving and salt-pan concrete', texture: 4 },
      { name: 'Korean shop signs and small printed details', texture: 5 },
      ...[['Ivory painted trim', P.ivory], ['Sea teal joinery', C.teal],
        ['Galvanised hardware', P.steel], ['Brass fittings', P.brass], ['Dark hardware', C.ink],
        ['Still salt water', C.water], ['Sun-dried salt', P.white], ['Mint recycling', P.mint],
        ['Terracotta planters', P.clay], ['Coastal greenery', P.sage], ['Potting soil', C.soil],
        ['Sandstone accents', P.sand]].map(([name, c]) => ({ name, color: linear(c) })),
    ],
    textures: [await sidingTexture(C.timber, { size: 256, boards: 7 }),
      await roofTexture(C.roof, { size: 128, rows: 6 }), await woodTexture('oak', { size: 128 }),
      await glassTexture({ tint: P.sky, size: 128 }), await concreteTexture(P.sand, { size: 128, joint: .5 }),
      await signAtlas()],
    bake: { rays: 48, far: .90, strength: .40 },
  };
}

// A Korean medicinal mushroom growing house.  Keep the original compact timber
// workshop, green gable roof, raised roof platform and oversized mushroom trio.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, roofTexture, concreteTexture,
  glassTexture, brickTexture, drawing,
} from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, t) => a.map(v => v * t);
const css = c => `rgb(${c.map(Math.round).join(',')})`;
const linear = c => [...c.map(v => {
  const s = v / 255;
  return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
}), 1];

const C = {
  wall: mix(P.clay, P.sand, .34),
  roof: mix(P.sage, P.teal, .16),
  wood: mix(WOODS.walnut.base, P.charcoal, .10),
  dark: shade(P.navy, .68),
  capRed: shade(mix(P.clay, P.blush, .22), .88),
  capGold: mix(P.butter, P.clay, .12),
  capBlue: mix(P.sky, P.teal, .18),
  leaf: mix(P.sage, P.teal, .28),
  soil: shade(WOODS.walnut.base, .62),
};

const M = {
  wall: 0, roof: 1, stone: 2, glass: 3, print: 4, brick: 5,
  cream: 6, wood: 7, dark: 8, teal: 9, red: 10, gold: 11,
  blue: 12, steel: 13, brass: 14, leaf: 15, soil: 16, butter: 17,
  clay: 18, mint: 19, sage: 20, ivory: 21,
};

const ART = {
  sign: [0, 0, 512, 124],
  roomA: [0, 128, 256, 166],
  roomB: [256, 128, 256, 166],
  open: [0, 300, 150, 72],
  number: [154, 300, 126, 72],
  service: [284, 300, 228, 96],
  compost: [0, 376, 236, 128],
};

function crop(material, x, y, z, w, h, rect, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u, v + rh, u + rw, v + rh, u + rw, v, u, v].map(n => n / 512);
  return p;
}

async function printedAtlas() {
  const ivory = css(P.ivory), ink = css(C.dark), teal = css(P.teal), wood = css(C.wood);
  const gold = css(P.brass), sage = css(P.sage), sky = css(P.sky), clay = css(P.clay);
  const text = (x, y, size, value, color = ink) =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="middle">${value}</text>`;
  const mushroom = (x, y, scale, cap, stem = ivory) => `<g transform="translate(${x} ${y}) scale(${scale})">
    <path d="M-8 0 Q-9-17-6-25 L6-25 Q9-15 8 0Z" fill="${stem}" stroke="${wood}" stroke-width="2"/>
    <path d="M-24-24 Q-23-45 0-45 Q23-45 24-24 Q0-17-24-24Z" fill="${cap}" stroke="${wood}" stroke-width="2"/>
    <circle cx="-9" cy="-34" r="2.4" fill="${ivory}"/><circle cx="7" cy="-37" r="2" fill="${ivory}"/>
  </g>`;
  const shelves = (kind) => `<rect width="256" height="166" fill="${sky}"/>
    <rect x="7" y="7" width="242" height="152" rx="5" fill="${ivory}" stroke="${wood}" stroke-width="5"/>
    <path d="M22 52H234M22 105H234" stroke="${wood}" stroke-width="6"/>
    ${kind === 'jar' ? [0,1,2,3,4].map(i => `<g transform="translate(${44+i*39} 0)">
      <rect x="-11" y="26" width="22" height="24" rx="4" fill="${i%2?P.teal:P.butter}" stroke="${wood}" stroke-width="2"/>
      <rect x="-8" y="21" width="16" height="6" rx="2" fill="${gold}"/>
      <rect x="-7" y="34" width="14" height="8" fill="${ivory}"/></g>`).join('') : [0,1,2,3,4,5].map(i =>
      mushroom(34 + i*38, 98 + (i%2)*7, .65, i%2 ? css(C.capGold) : css(C.capRed))).join('')}
    <path d="M20 147H236" stroke="${teal}" stroke-width="7"/>
    ${text(128, 143, 14, kind === 'jar' ? '건조 · 소포장' : '표고 · 영지 재배', wood)}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" font-family="WenQuanYi Zen Hei,sans-serif" font-weight="bold">
    <rect width="512" height="512" fill="${ivory}"/>
    <g><rect x="4" y="4" width="504" height="116" rx="15" fill="${teal}" stroke="${gold}" stroke-width="5"/>
      <path d="M45 80Q43 48 49 37L65 37Q71 53 69 80Z" fill="${ivory}"/><path d="M30 43Q33 16 57 15Q81 18 84 43Q56 52 30 43Z" fill="${clay}" stroke="${ivory}" stroke-width="3"/>
      <circle cx="46" cy="31" r="3" fill="${ivory}"/><circle cx="65" cy="27" r="3" fill="${ivory}"/>
       ${text(315, 55, 50, '약용버섯재배하우스', ivory)}${text(315, 98, 28, '청정 재배 · 동네 버섯농장', '#f4df9e')}</g>
    <g transform="translate(0 128)">${shelves('jar')}</g>
    <g transform="translate(256 128)">${shelves('grow')}</g>
    <g transform="translate(0 300)"><rect width="150" height="72" rx="9" fill="${sage}" stroke="${gold}" stroke-width="3"/>${text(75, 48, 30, '영업중', ivory)}</g>
    <g transform="translate(154 300)"><rect width="126" height="72" rx="9" fill="${teal}" stroke="${gold}" stroke-width="3"/>${text(63, 47, 28, '15-2', ivory)}</g>
    <g transform="translate(284 300)"><rect width="228" height="96" rx="7" fill="${ivory}" stroke="${teal}" stroke-width="4"/>${text(114, 38, 22, '약용 종균 · 재배실', ink)}${text(114, 72, 18, '표고 · 영지 · 상황버섯', teal)}</g>
    <g transform="translate(0 376)"><rect width="236" height="128" rx="6" fill="${sage}" stroke="${gold}" stroke-width="4"/>
      ${text(118, 40, 22, '버섯 배지 순환', ivory)}<path d="M76 62H159L145 83H90Z" fill="${wood}"/><path d="M91 61Q92 47 102 43M119 61Q120 42 132 38M145 61Q145 48 154 45" fill="none" stroke="${ivory}" stroke-width="4"/>
      ${text(118, 111, 17, '퇴비 · 분리배출', ivory)}</g>
  </svg>`;
  return drawing(svg, 512, 512);
}

function face(orientation, plane) {
  const isX = orientation.endsWith('x'), sign = orientation.startsWith('-') ? -1 : 1;
  const at = (u, y, out = 0) => isX ? [plane + sign * out, y, -sign * u] : [sign * u, y, plane + sign * out];
  return {
    box(m, u, y, out, w, h, d) { return box(m, ...at(u, y, out), ...(isX ? [d, h, w] : [w, h, d])); },
    glass(u, y, out, w, h) { return decal(M.glass, ...at(u, y, out), w, h, orientation); },
    crop(u, y, out, w, h, rect) { return crop(M.print, ...at(u, y, out), w, h, rect, orientation); },
  };
}

function windowAt(f, u, y, w, h, scene = null) {
  f.box(M.wood, u, y, .045, w + .15, h + .15, .12);
  f.box(M.cream, u, y, .11, w + .035, h + .035, .045);
  f.glass(u, y, .137, w - .04, h - .04);
  if (scene) f.crop(u, y, .143, w - .075, h - .08, scene);
  f.box(M.teal, u, y, .174, .032, h - .02, .028);
  f.box(M.teal, u, y + h * .12, .174, w - .025, .032, .028);
  f.box(M.stone, u, y - h / 2 - .07, .13, w + .23, .085, .22);
}

function capMesh(material, x, baseY, z, radius, height, segments = 8) {
  // A shallow turned mushroom cap with a broad rim and domed crown.
  const profile = [[radius * .78, 0], [radius, height * .12], [radius * .92, height * .26],
    [radius * .76, height * .48], [radius * .49, height * .73], [radius * .18, height * .92]];
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length; j++) {
    const [r, yy] = profile[j], prev = profile[Math.max(0, j - 1)], next = profile[Math.min(profile.length - 1, j + 1)];
    const dr = next[0] - prev[0], dy = next[1] - prev[1], len = Math.hypot(dr, dy) || 1;
    for (let i = 0; i < segments; i++) {
      const a = i / segments * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      positions.push(x + r * c, baseY + yy, z + r * s);
      normals.push(dy / len * c, -dr / len, dy / len * s);
      uvs.push(i / segments, yy / height);
    }
  }
  const tip = positions.length / 3;
  positions.push(x, baseY + height, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < segments; i++) {
    const a = j * segments + i, b = j * segments + (i + 1) % segments;
    const c = (j + 1) * segments + (i + 1) % segments, d = (j + 1) * segments + i;
    indices.push(a, c, b, a, d, c);
  }
  const start = (profile.length - 1) * segments;
  for (let i = 0; i < segments; i++) indices.push(start + i, tip, start + (i + 1) % segments);
  const part = { material, positions, normals, uvs, indices,
    box: { min: [x - radius, baseY, z - radius], max: [x + radius, baseY + height, z + radius] } };
  allParts().push(part);
  cylinder(M.cream, x, baseY + .018, z, radius * .77, .036, { seg: 8, res: 8 });
  return part;
}

function mushroom(x, z, base, radius, height, stemHeight, capMaterial, spots = false) {
  const stemRadius = Math.max(.085, radius * .20), top = base + stemHeight;
  cylinder(M.cream, x, base + stemHeight / 2, z, stemRadius, stemHeight, { seg: 10, bevel: .025, res: 8 });
  cylinder(M.brass, x, base + stemHeight * .24, z, stemRadius * 1.10, .045, { seg: 10, res: 8 });
  capMesh(capMaterial, x, top - .08, z, radius, height, 12);
  if (spots) {
    const s = radius / .78;
    for (const [dx, dy, dz] of [[-.22, .15, .39], [.22, .15, .39], [0, .24, .43], [-.42, .07, .56], [.42, .07, .56]]) {
      cylinder(M.ivory, x + dx * s, top - .08 + dy * s, z + dz * s, .045 * s, .018 * s, { axis: 'z', seg: 8, res: 8 });
    }
  }
}

function planter(x, z, w = .46, h = .38) {
  roundedBox(M.teal, x, .20 + h / 2, z, w, h, w * .84, .045, { seg: 1, res: .18 });
  box(M.dark, x, .20 + h, z, w * .90, .035, w * .74);
  box(M.soil, x, .22 + h, z, w * .78, .018, w * .63);
  for (let i = 0; i < 3; i++) {
    const dx = (i - 1) * w * .24, mz = z + (i % 2 ? .06 : -.04), scale = .62 + (i % 2) * .12;
    mushroom(x + dx, mz, .23 + h, w * .28, w * .34, w * .56, i % 2 ? M.gold : M.red, i === 1);
  }
}

function compactGeometry() {
  for (const p of allParts()) {
    const unique = new Map(), remap = [], positions = [], normals = [], uvs = [];
    for (let i = 0; i < p.positions.length / 3; i++) {
      const pos = p.positions.slice(i * 3, i * 3 + 3), normal = p.normals.slice(i * 3, i * 3 + 3), uv = p.uvs.slice(i * 2, i * 2 + 2);
      const key = [...pos, ...normal, ...uv].map(v => Math.round(v * 1e6)).join(',');
      if (!unique.has(key)) {
        unique.set(key, positions.length / 3); positions.push(...pos); normals.push(...normal); uvs.push(...uv);
      }
      remap.push(unique.get(key));
    }
    const indices = [];
    for (let i = 0; i < p.indices.length; i += 3) {
      const [a, b, c] = p.indices.slice(i, i + 3).map(v => remap[v]);
      if (a !== b && b !== c && c !== a) indices.push(a, b, c);
    }
    Object.assign(p, { positions, normals, uvs, indices });
  }
}

export default async function make(row) {
  const W = row.w, D = row.d, ex = row.entrance.x, ez = row.entrance.z;
  // The original full-size plinth and squat, dark timber shed stay intact.
  box(M.stone, 0, .09, 0, W, .18, D, { uv: 1.25, res: 2.4 });
  box(M.cream, 0, .195, 0, W - .14, .035, D - .14);
  box(M.brick, 0, .40, -.10, 3.66, .38, 3.52, { uv: .8 });
  box(M.wall, 0, 1.76, -.10, 3.58, 2.38, 3.48, { uv: 1.0, res: 1.5 });
  for (const x of [-1.76, 1.76]) for (const z of [-1.80, 1.60])
    box(M.wood, x, 1.77, z, .12, 2.38, .12, { uv: .8 });
  for (const y of [.72, 2.80]) box(M.wood, 0, y, 1.66, 3.52, .09, .11);

  // The low green gable, exposed timber gable face, and its small raised roof deck.
  prism(M.roof, M.wood, 0, 2.99, -.10, 3.92, 3.82, .78,
    { ridge: 'z', slab: .105, uv: 1.0, res: 1.5 });
  box(M.wood, 0, 3.02, 1.835, 3.82, .12, .09);
  box(M.wood, 0, 3.02, -2.035, 3.82, .12, .09);
  box(M.wood, 0, 3.81, -.10, 2.78, .18, 1.78, { uv: .75 });
  box(M.roof, 0, 3.925, -.10, 2.70, .085, 1.70, { uv: .8 });
  for (const x of [-1.27, 1.27]) for (const z of [-.86, .66])
    box(M.dark, x, 3.81, z, .09, .14, .09);

  // A legible Korean farm sign is tucked under the gable, with the original round ports below it.
  roundedBox(M.wood, 0, 2.78, 1.77, 3.32, .55, .13, .035, { seg: 1, res: .1 });
  box(M.teal, 0, 2.78, 1.846, 3.22, .47, .025);
  crop(M.print, 0, 2.78, 1.862, 3.16, .43, ART.sign);
  // A screened humidity vent in the exposed gable makes the growing room read as a working farm.
  for (const x of [-.30, .30]) box(M.wood, x, 3.39, 1.82, .06, .28, .12);
  for (const y of [3.2725, 3.5075]) box(M.wood, 0, y, 1.82, .66, .045, .12);
  box(M.dark, 0, 3.39, 1.888, .53, .21, .025);
  for (const y of [3.33, 3.37, 3.41, 3.45]) box(M.cream, 0, y, 1.91, .45, .018, .018);
  const front = face('+z', 1.64);
  windowAt(front, -1.03, 1.55, .98, 1.12, ART.roomA);
  windowAt(front, 1.03, 1.55, .98, 1.12, ART.roomB);

  // Round inspection ports keep the original workshop's porthole rhythm.
  // Set them in the narrow wall bays outside the display windows so they read clearly.
  for (const x of [-1.59, 1.59]) {
    cylinder(M.gold, x, .80, 1.78, .18, .10, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.glass, x, .80, 1.842, .135, .018, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.cream, x, .80, 1.857, .018, .022, { axis: 'z', seg: 8, res: 8 });
  }

  // Central glazed door lands on the catalog entrance; red striped rain hood, lantern and two steps.
  for (const x of [ex - .51, ex + .51]) box(M.wood, x, 1.26, ez - .28, .09, 2.08, .48);
  box(M.wood, ex, 2.28, ez - .28, 1.10, .12, .48);
  box(M.teal, ex, 1.25, ez - .075, .87, 1.98, .075);
  decal(M.glass, ex, 1.57, ez - .033, .61, .99, '+z');
  box(M.cream, ex, .70, ez - .028, .77, .065, .025);
  box(M.brass, ex + .27, 1.08, ez - .018, .045, .35, .028);
  box(M.brass, ex + .27, 1.08, ez - .03, .11, .055, .035);
  crop(M.print, ex, 1.95, ez - .025, .42, .18, ART.open);
  box(M.stone, ex, .235, ez - .33, 1.28, .13, .44);
  box(M.cream, ex, .315, ez - .24, 1.14, .04, .26);
  box(M.stone, ex, .37, ez - .61, 1.18, .11, .30);
  box(M.red, ex, 2.42, ez - .39, 1.34, .13, .39);
  for (let i = 0; i < 8; i++) box(i % 2 ? M.cream : M.red, ex - .60 + i * .17, 2.335, ez - .39, .17, .055, .37);
  box(M.dark, .72, 2.08, 1.76, .10, .22, .08);
  roundedBox(M.butter, .72, 2.08, 1.815, .10, .12, .035, .02, { seg: 1, res: .1 });
  crop(M.print, .88, 2.32, 1.775, .29, .16, ART.number);
  crop(M.print, -.83, 2.34, 1.77, .42, .18, ART.service);

  // Deep side and rear windows read as insulated mushroom rooms with visible racks.
  const right = face('+x', 1.79), left = face('-x', -1.79), rear = face('-z', -1.84);
  windowAt(right, -.58, 1.62, 1.05, 1.18, ART.roomB);
  windowAt(right, 1.05, 1.62, .83, 1.05, ART.roomA);
  windowAt(left, -.38, 1.62, 1.12, 1.14, ART.roomA);
  windowAt(rear, -.72, 1.60, 1.02, 1.12, ART.roomB);
  windowAt(rear, .70, 1.60, 1.02, 1.12, ART.roomA);

  // Downpipes, eave gutters, and two small screened extractor stacks sit close to the structure.
  cylinder(M.steel, 0, 2.985, 1.91, .038, 3.80, { axis: 'x', seg: 8, res: 8 });
  cylinder(M.steel, 0, 2.985, -2.01, .038, 3.80, { axis: 'x', seg: 8, res: 8 });
  for (const [x, z] of [[-1.83, 1.72], [1.83, -1.92]]) {
    cylinder(M.teal, x, 1.62, z, .037, 2.85, { seg: 8, res: 8 });
    cylinder(M.teal, x, .24, z + (z > 0 ? .12 : -.12), .037, .26, { axis: 'z', seg: 8, res: 8 });
    for (const y of [.46, 1.45, 2.48, 2.98]) box(M.steel, x, y, z, .09, .03, .08);
  }
  for (const x of [-1.62, 1.62]) {
    const y = 3.10;
    cylinder(M.teal, x, y + .17, -.90, .105, .38, { seg: 10, res: 8 });
    cylinder(M.steel, x, y + .37, -.90, .17, .055, { seg: 10, res: 8 });
    for (const dy of [-.06, 0, .06]) box(M.cream, x, y + .37 + dy, -.90, .22, .018, .018);
  }

  // A compact outdoor condenser and conduit on the right wall.
  right.box(M.steel, -.61, 1.08, .18, .82, .53, .34);
  right.box(M.cream, -.61, 1.08, .37, .75, .43, .035);
  right.box(M.dark, -.61, 1.08, .395, .12, .36, .018);
  for (const y of [.93, 1.02, 1.11, 1.20, 1.29]) right.box(M.steel, -.61, y, .41, .60, .018, .018);
  cylinder(M.brass, 1.97, 1.08, .61, .105, .035, { axis: 'x', seg: 10, res: 8 });
  cylinder(M.dark, 1.995, 1.08, .61, .034, .04, { axis: 'x', seg: 8, res: 8 });

  // Iconic roof mushrooms: a large spotted red cap, an amber companion, and a little blue one.
  mushroom(.20, -.40, 3.9675, .78, .6195, 1.373, M.red, true);
  mushroom(-.78, -.36, 3.9675, .49, .45, .95, M.gold, false);
  mushroom(.98, -.30, 3.9675, .33, .32, .77, M.blue, false);
  // Simple mushroom icons and a pressure gauge give the grow-house roof a working, not ornamental, feel.
  cylinder(M.teal, -1.12, 4.12, .38, .12, .20, { seg: 10, res: 8 });
  cylinder(M.cream, -1.12, 4.24, .16, .105, .025, { seg: 10, res: 8 });
  cylinder(M.brass, -1.12, 4.38, .38, .11, .025, { axis: 'z', seg: 10, res: 8 });
  cylinder(M.ivory, -1.12, 4.38, .398, .075, .012, { axis: 'z', seg: 10, res: 8 });
  box(M.red, -1.12, 4.38, .408, .012, .06, .01);

  // A right-side substrate bed with the three little mushrooms from the original street prop.
  roundedBox(M.mint, 1.72, .43, 1.30, 1.14, .48, .78, .06, { seg: 1, res: .2 });
  box(M.soil, 1.72, .685, 1.30, .99, .035, .63);
  for (let i = 0; i < 3; i++) {
    const x = 1.35 + i * .36, z = 1.28 + (i % 2 ? .13 : -.13), h = .56 + (i % 2) * .16;
    mushroom(x, z, .71, .19 + (i % 2) * .03, .18 + (i % 2) * .04, h, i === 1 ? M.gold : M.clay, i === 1);
  }
  planter(-2.07, 1.77, .45, .34);
  // Leafy pots, a modest bench, mushroom crates and a neat waste-sorting bin finish the apron.
  for (const [x, z] of [[-2.16, 1.13], [2.16, .28]]) {
    roundedBox(M.clay, x, .36, z, .36, .31, .36, .04, { seg: 1, res: .15 });
    box(M.soil, x, .525, z, .29, .018, .29);
    for (const [dx, dy, dz] of [[-.09, .20, 0], [.07, .28, .03], [0, .17, -.08]])
      roundedBox(M.leaf, x + dx, .61 + dy, z + dz, .17, .34, .12, .045, { seg: 1, res: .14 });
  }
  for (const x of [-2.32, -1.78]) for (const z of [-1.09, -.48]) box(M.dark, x, .38, z, .055, .36, .055);
  for (const z of [-1.10, -.92, -.74]) box(M.wood, -2.05, .59, z, .62, .055, .09);
  box(M.wood, -2.05, .78, -1.11, .62, .07, .045);
  box(M.wood, -2.05, .93, -1.11, .62, .07, .045);
  box(M.wood, 2.02, .43, -.95, .55, .43, .43);
  box(M.brick, 2.02, .66, -.95, .49, .035, .37);
  crop(M.print, 2.02, .51, -.727, .31, .18, ART.compost, '-z');
  roundedBox(M.teal, -.68, .45, 2.00, .38, .49, .38, .035, { seg: 1, res: .15 });
  box(M.dark, -.68, .71, 2.00, .40, .035, .40);
  crop(M.print, -.68, .49, 2.196, .27, .14, ART.compost);

  compactGeometry();
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`Mushroom house exceeds town point budget: ${points}`);
  return {
    materials: [
      { name: 'Warm mushroom-house plaster', texture: 0 }, { name: 'Muted sage gable roof', texture: 1 },
      { name: 'Pale concrete and sills', texture: 2 }, { name: 'Opaque grow-room glass', texture: 3 },
      { name: 'Korean farm sign and room scenes', texture: 4 }, { name: 'Warm brick footing', texture: 5 },
      ...[
        ['Ivory trim', P.ivory], ['Walnut framing', C.wood], ['Deep frame shadow', C.dark],
        ['Teal door and planters', P.teal], ['Spotted red mushroom caps', C.capRed],
        ['Amber mushroom caps', C.capGold], ['Blue mushroom caps', C.capBlue],
        ['Galvanized metal', P.steel], ['Brass fittings', P.brass], ['Green leaves', C.leaf],
        ['Dark compost', C.soil], ['Warm lantern light', P.butter], ['Clay pots', P.clay],
        ['Mint enamel', P.mint], ['Sage painted details', P.sage], ['Ivory mushroom spots', P.ivory],
      ].map(([name, color]) => ({ name, color: linear(color) })),
    ],
    textures: [
      await plasterTexture(C.wall, { size: 256, seed: 93017 }),
      await roofTexture(C.roof, { rows: 8, size: 192, seed: 103017 }),
      await concreteTexture(mix(P.sand, P.ivory, .42), { joint: .6, size: 128, seed: 123017 }),
      await glassTexture({ tint: mix(P.sky, P.teal, .14), curtain: P.ivory, size: 128, seed: 113017 }),
      await printedAtlas(),
      await brickTexture(mix(P.clay, P.cream, .3), { rows: 9, mortar: P.cream, size: 128, seed: 83017 }),
    ],
    bake: { rays: 48, far: 1.1, strength: .36 },
  };
}

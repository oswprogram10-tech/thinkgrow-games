// Neighbourhood magic and board-game shop. Preserve the purple two-storey
// gable, lower right wing, crystal ball, rabbit's top hat, cards and red die.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, concreteTexture, roofTexture,
  glassTexture, woodTexture, drawing,
} from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (c, k) => c.map((v) => v * k);
const rgb = (c) => `rgb(${c.map(Math.round).join(',')})`;
const linear = (c) => [...c.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const C = {
  wall: mix(P.lilac, P.ivory, 0.16),
  roof: mix(P.navy, P.lilac, 0.30),
  ink: mix(P.navy, P.charcoal, 0.36),
  red: mix(P.clay, P.blush, 0.47),
  leaf: mix(P.sage, P.teal, 0.35),
  soil: shade(WOODS.walnut.base, 0.60),
};
const M = {
  wall: 0, stone: 1, roof: 2, glass: 3, wood: 4, print: 5,
  ivory: 6, cream: 7, ink: 8, brass: 9, red: 10, teal: 11,
  mint: 12, steel: 13, leaf: 14, clay: 15, soil: 16,
  butter: 17, lilac: 18, sky: 19,
};
const CELLS = {
  sign: [0, 0, 512, 104], magic: [0, 112, 248, 168], games: [256, 112, 248, 168],
  open: [0, 288, 100, 48], number: [108, 288, 84, 48],
  demo: [200, 288, 156, 48], play: [364, 288, 140, 48],
  menu: [0, 344, 156, 160], card: [164, 344, 88, 132],
  star: [264, 344, 80, 80], recycle: [352, 344, 152, 72],
  room: [264, 432, 240, 72],
};

// One large sign drawing also holds the small printed shop details and opaque
// window illustrations; the other five maps are small reusable material recipes.
async function shopAtlas() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, rgb(v)]));
  const ink = rgb(C.ink), red = rgb(C.red), wood = rgb(WOODS.oak.base);
  const star = (x, y, r) => `<path d="M${x} ${y-r}l${r*.25} ${r*.74} ${r*.75} ${r*.26}-${r*.75} ${r*.25}-${r*.25} ${r*.75}-${r*.25}-${r*.75}-${r*.75}-${r*.25} ${r*.75}-${r*.26}z" fill="${c.butter}"/>`;
  const heart = (x, y, s) => `<path d="M${x} ${y+s*.37}C${x-s*1.3} ${y-s*.43} ${x-s*.38} ${y-s*1.07} ${x} ${y-s*.54}C${x+s*.38} ${y-s*1.07} ${x+s*1.3} ${y-s*.43} ${x} ${y+s*.37}z" fill="${red}"/>`;
  const magic = `<rect width="248" height="168" fill="${c.sky}"/><rect x="8" y="8" width="232" height="152" fill="${c.cream}"/>
    <path d="M18 21h212v131H18z" fill="${c.sand}"/><path d="M17 85h216M17 149h216" stroke="${wood}" stroke-width="8"/>
    <ellipse cx="62" cy="74" rx="34" ry="9" fill="${ink}"/><rect x="39" y="31" width="47" height="45" rx="4" fill="${ink}"/><rect x="39" y="59" width="47" height="10" fill="${red}"/>
    <g transform="translate(119 28) rotate(-9 20 25)"><rect width="36" height="53" rx="3" fill="${c.ivory}"/>${heart(18,29,12)}</g>
    <path d="M179 72l37-40" stroke="${ink}" stroke-width="8"/><path d="M207 42l9-10" stroke="${c.ivory}" stroke-width="8"/>
    <ellipse cx="53" cy="136" rx="22" ry="8" fill="${c.brass}"/><circle cx="53" cy="117" r="17" fill="${c.teal}"/>
    <rect x="99" y="108" width="34" height="36" rx="3" fill="${red}"/><circle cx="110" cy="119" r="3" fill="${c.ivory}"/><circle cx="122" cy="133" r="3" fill="${c.ivory}"/>
    <rect x="157" y="105" width="54" height="39" rx="4" fill="${c.lilac}"/>${star(183,122,12)}
    <path d="M0 0h75L14 168H0zM190 0h15l-59 168h-15z" fill="${c.white}" opacity=".19"/>`;
  const games = `<rect width="248" height="168" fill="${c.sky}"/><rect x="8" y="8" width="232" height="152" fill="${c.cream}"/>
    <path d="M17 20h214v132H17z" fill="${c.sand}"/><path d="M17 84h214M17 149h214" stroke="${wood}" stroke-width="8"/>
    <rect x="25" y="33" width="43" height="45" rx="3" fill="${c.teal}"/><path d="M34 43h26v25H34z" fill="${c.ivory}"/><path d="M34 43l26 25m0-25L34 68" stroke="${c.brass}" stroke-width="3"/>
    <rect x="75" y="45" width="38" height="33" rx="3" fill="${red}"/><circle cx="87" cy="56" r="3" fill="${c.ivory}"/><circle cx="101" cy="68" r="3" fill="${c.ivory}"/>
    <rect x="121" y="28" width="42" height="50" rx="3" fill="${c.navy}"/>${star(142,52,13)}
    <rect x="172" y="42" width="48" height="36" rx="3" fill="${c.sage}"/><path d="M181 58l9-10 10 19 11-10" fill="none" stroke="${c.ivory}" stroke-width="4"/>
    <rect x="26" y="122" width="72" height="20" rx="3" fill="${c.lilac}"/><rect x="29" y="104" width="65" height="16" rx="3" fill="${c.butter}"/>
    <path d="M124 141l7-24h14l7 24z" fill="${red}"/><circle cx="138" cy="110" r="8" fill="${red}"/>
    <path d="M165 141l7-24h14l7 24z" fill="${c.teal}"/><circle cx="179" cy="110" r="8" fill="${c.teal}"/>
    <rect x="207" y="111" width="17" height="30" rx="2" fill="${c.peach}"/>
    <path d="M0 0h75L14 168H0zM190 0h15l-59 168h-15z" fill="${c.white}" opacity=".19"/>`;
  const small = (name, text, bg, fg, size = 26) => {
    const [x, y, w, h] = CELLS[name];
    return `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="4" fill="${bg}"/><rect x="3" y="3" width="${w-6}" height="${h-6}" rx="3" fill="none" stroke="${fg}" stroke-width="2"/><text x="${w/2}" y="${h/2+size*.35}" text-anchor="middle" font-size="${size}" fill="${fg}">${text}</text></g>`;
  };
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" font-family="WenQuanYi Zen Hei">
    <rect width="512" height="512" fill="${c.ivory}"/>
    <rect x="2" y="2" width="508" height="100" rx="9" fill="${ink}"/><rect x="8" y="8" width="496" height="88" rx="6" fill="none" stroke="${c.brass}" stroke-width="3"/>
    <text x="256" y="67" text-anchor="middle" font-size="44" font-weight="bold" fill="${c.ivory}">마술 트릭 &amp; 보드게임 숍</text>
    <g transform="translate(0 112)">${magic}</g><g transform="translate(256 112)">${games}</g>
    ${small('open','영업중',c.butter,ink,25)}${small('number','12-3',ink,c.ivory,25)}
    ${small('demo','2F 놀이방',c.cream,ink,25)}${small('play','보드게임',c.teal,c.ivory,26)}
    <g transform="translate(0 344)"><rect width="156" height="160" fill="${ink}"/><rect x="5" y="5" width="146" height="150" rx="3" fill="none" stroke="${c.brass}" stroke-width="3"/>
    <text x="78" y="35" text-anchor="middle" font-size="24" fill="${c.ivory}">오늘의 놀이</text><path d="M20 47h116" stroke="${c.brass}" stroke-width="2"/>
    <text x="78" y="77" text-anchor="middle" font-size="23" fill="${c.butter}">마술 체험</text><text x="78" y="106" text-anchor="middle" font-size="20" fill="${c.ivory}">보드게임 한 판</text>
    <text x="78" y="137" text-anchor="middle" font-size="18" fill="${c.mint}">함께 놀아요!</text></g>
    <g transform="translate(164 344)"><rect x="1" y="1" width="86" height="130" rx="6" fill="${c.ivory}"/><rect x="5" y="5" width="78" height="122" rx="4" fill="none" stroke="${c.brass}" stroke-width="2"/>
    <text x="12" y="25" font-size="19" fill="${red}">A</text>${heart(44,72,29)}<text x="61" y="119" font-size="19" fill="${red}">A</text></g>
    <g transform="translate(264 344)"><rect width="80" height="80" fill="${c.teal}"/>${star(40,40,27)}</g>
    ${small('recycle','분리수거',c.mint,ink,26)}
    <g transform="translate(264 432)"><rect width="240" height="72" fill="${c.sky}"/><rect x="8" y="4" width="224" height="64" fill="${c.cream}"/>
    <path d="M120 4v9" stroke="${ink}" stroke-width="3"/><path d="M104 22l7-10h18l7 10z" fill="${c.butter}"/>
    <path d="M35 59V36h28v23m114 0V36h28v23" fill="${c.teal}" stroke="${ink}" stroke-width="3"/>
    <path d="M59 50h121v7H59zM74 57v12m91-12v12" fill="${wood}" stroke="${wood}" stroke-width="4"/>
    <path d="M86 39h65l15 11H72z" fill="${c.mint}" stroke="${c.ivory}" stroke-width="2"/>
    <circle cx="101" cy="43" r="4" fill="${red}"/><circle cx="136" cy="46" r="4" fill="${c.navy}"/>
    <path d="M0 0h62L28 72H0z" fill="${c.white}" opacity=".18"/></g>
  </svg>`, 512, 512);
}

function print(cell, x, y, z, w, h, facing = '+z') {
  const [u, v, sw, sh] = CELLS[cell], p = decal(M.print, x, y, z, w, h, facing);
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * sh) / 512 : (u + n * sw) / 512);
  return p;
}
const soft = (m, x, y, z, w, h, d, r = 0.025) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10 });
function cyl(m, x, y, z, r, h, axis = 'y', seg = 10) {
  const p = cylinder(m, x, y, z, r, h, { axis, seg, res: 10 });
  // The kit's z-axis placement swaps y and z, so its triangles need the same
  // winding correction already applied by the kit to x-axis cylinders.
  if (axis === 'z') for (let i = 0; i < p.indices.length; i += 3) {
    [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
  }
  return p;
}
function orient(start, x, y, z, facing) {
  const angle = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function windowAt(x, y, z, w, h, facing = '+z', contents) {
  const start = allParts().length;
  box(M.ink, 0, 0, 0.015, w + 0.12, h + 0.12, 0.085);
  decal(M.glass, 0, 0, 0.060, w - 0.02, h - 0.02, '+z');
  if (contents) print(contents, 0, -0.015, 0.063, w - 0.10, h - 0.11);
  for (const s of [-1, 1]) {
    box(M.ivory, s * w / 2, 0, 0.082, 0.055, h + 0.08, 0.055);
    box(M.ivory, 0, s * h / 2, 0.082, w + 0.09, 0.055, 0.055);
  }
  box(M.wood, 0, -h / 2 - 0.063, 0.09, w + 0.20, 0.105, 0.20, { uv: 0.8 });
  box(M.brass, 0, 0, 0.097, 0.028, h - 0.03, 0.035);
  if (!contents) box(M.ivory, 0, -0.04, 0.096, w - 0.04, 0.028, 0.035);
  orient(start, x, y, z, facing);
}

function stripedAwning(cx, y, z, w, d, color = M.red) {
  for (let i = 0; i < 8; i++) {
    const x = cx - w / 2 + (i + 0.5) * w / 8, m = i % 2 ? M.cream : color;
    const p = box(m, x, y, z, w / 8 + 0.002, 0.055, d);
    transform(p, { rotX: 10, about: [x, y, z] });
    box(m, x, y - d * 0.09 - 0.04, z + d / 2 - 0.015, w / 8 + 0.002, 0.10, 0.04);
  }
  for (const sx of [-1, 1]) box(M.brass, cx + sx * (w / 2 - 0.08), y - 0.13, z - d * 0.32, 0.03, 0.22, 0.035);
}

function orb(x, y, z, radius, height) {
  const p = cylinder(M.teal, x, y, z, radius, height, { seg: 12, res: 0.12 });
  for (let i = 0; i < p.positions.length; i += 3) {
    const t = Math.max(-1, Math.min(1, (p.positions[i + 1] - y) / (height / 2)));
    const k = Math.sqrt(1 - t * t), dx = (p.positions[i] - x) / radius, dz = (p.positions[i + 2] - z) / radius;
    p.positions[i] = x + dx * radius * k;
    p.positions[i + 2] = z + dz * radius * k;
    const n = [dx * k / radius, t / (height / 2), dz * k / radius], len = Math.hypot(...n) || 1;
    p.normals.splice(i, 3, ...n.map((v) => v / len));
  }
  p.box = { min: [x-radius, y-height/2, z-radius], max: [x+radius, y+height/2, z+radius] };
}

function planter(x, z) {
  cyl(M.clay, x, 0.34, z, 0.165, 0.28, 'y', 8);
  cyl(M.cream, x, 0.484, z, 0.18, 0.045, 'y', 8);
  cyl(M.soil, x, 0.51, z, 0.145, 0.012, 'y', 8);
  box(M.wood, x, 0.66, z, 0.022, 0.30, 0.022);
  for (const [dx, cy] of [[0, 0.90], [-0.08, 0.74], [0.08, 0.78]]) {
    soft(M.leaf, x + dx, cy, z, 0.23, 0.26, 0.21, 0.07);
  }
}

// Compact fully buried box faces before writing the GLB. The original bounds
// stay on each part for the shade bake, including the hidden solid joinery.
function removeBuriedFaces() {
  const parts = allParts();
  const solids = parts.filter((p) => !p.decal && p.positions.length >= 72 &&
    p.normals.every((n) => Math.abs(n) < 1e-6 || Math.abs(Math.abs(n) - 1) < 1e-6));
  for (const p of parts) {
    if (p.decal) continue;
    const kept = [];
    for (let t = 0; t < p.indices.length; t += 3) {
      const ids = p.indices.slice(t, t + 3);
      const buried = solids.some((other) => other !== p && ids.every((v) =>
        [0, 1, 2].every((axis) => {
          const at = p.positions[v * 3 + axis] + p.normals[v * 3 + axis] * 0.001;
          return at > other.box.min[axis] + 0.00001 && at < other.box.max[axis] - 0.00001;
        })));
      if (!buried) kept.push(...ids);
    }
    const map = new Map(), positions = [], normals = [], uvs = [];
    for (const v of kept) if (!map.has(v)) {
      map.set(v, positions.length / 3);
      positions.push(...p.positions.slice(v * 3, v * 3 + 3));
      normals.push(...p.normals.slice(v * 3, v * 3 + 3));
      uvs.push(...p.uvs.slice(v * 2, v * 2 + 2));
    }
    p.positions = positions; p.normals = normals; p.uvs = uvs;
    p.indices = kept.map((v) => map.get(v));
  }
}

export default async function make(row) {
  // The catalogue envelope is supplied by a low, centred paving plinth.
  box(M.stone, 0, 0.07, 0, row.w, 0.14, row.d, { uv: 1.2, res: 1.2 });
  box(M.cream, 0, 0.17, 0, 4.93, 0.06, 4.50);
  box(M.wall, -0.58, 1.82, -0.13, 3.40, 3.24, 3.34, { uv: 1.25, res: 0.85 });
  box(M.ink, -0.58, 0.35, -0.13, 3.46, 0.29, 3.40);
  for (const y of [0.52, 2.27, 3.42]) {
    box(M.brass, -0.58, y, -0.13, 3.48, 0.06, 3.42);
    box(M.cream, -0.58, y + 0.045, -0.13, 3.44, 0.025, 3.38);
  }
  for (const x of [-2.22, 1.06]) for (const z of [-1.75, 1.49]) {
    box(M.lilac, x, 1.91, z, 0.12, 3.05, 0.12);
    box(M.cream, x, 0.64, z, 0.17, 0.23, 0.17);
  }

  // Original lower right-hand wing and turquoise rooftop crystal-ball display.
  box(M.wall, 1.65, 1.29, -0.52, 1.20, 2.18, 1.88, { uv: 1.2, res: 0.8 });
  box(M.ink, 1.65, 0.34, -0.52, 1.24, 0.28, 1.92);
  soft(M.brass, 1.65, 2.42, -0.52, 1.36, 0.12, 2.04, 0.025);
  box(M.cream, 1.65, 2.49, -0.52, 1.28, 0.035, 1.96);
  cyl(M.ink, 1.65, 2.54, -0.52, 0.45, 0.10, 'y', 12);
  cyl(M.brass, 1.65, 2.60, -0.52, 0.40, 0.05, 'y', 12);
  orb(1.65, 2.89, -0.52, 0.44, 0.78);
  const glint = soft(M.ivory, 1.50, 3.05, -0.143, 0.065, 0.14, 0.018, 0.02);
  transform(glint, { rotY: -20, rotX: -25, about: [1.50, 3.05, -0.143] });
  windowAt(1.65, 1.43, 0.425, 0.88, 1.05, '+z', 'games');
  windowAt(2.255, 1.43, -0.52, 1.15, 1.05, '+x', 'games');
  stripedAwning(1.65, 2.12, 0.59, 1.16, 0.37, M.teal);
  box(M.ink, 1.65, 2.29, 0.447, 0.98, 0.21, 0.04);
  print('play', 1.65, 2.29, 0.469, 0.92, 0.18);

  // Slate-lilac gable and the familiar rabbit's top hat. The squat roof base
  // intersects both slopes so every decorative part has visible support.
  prism(M.roof, M.wall, -0.58, 3.45, -0.13, 3.68, 3.68, 0.66, { ridge: 'z', slab: 0.085, uv: 1.2, res: 0.80 });
  cyl(M.brass, -0.58, 3.70, 1.731, 0.205, 0.045, 'z', 12);
  print('star', -0.58, 3.70, 1.756, 0.275, 0.275);
  box(M.ink, -0.58, 4.02, -0.15, 1.64, 0.32, 1.48);
  box(M.brass, -0.58, 4.205, -0.15, 1.76, 0.07, 1.60);
  cyl(M.ink, -0.66, 4.31, -0.15, 0.72, 0.14, 'y', 12);
  cyl(M.ink, -0.66, 4.83, -0.15, 0.55, 0.90, 'y', 12);
  cyl(M.red, -0.66, 4.49, -0.15, 0.561, 0.20, 'y', 12);
  soft(M.brass, -0.66, 4.49, 0.421, 0.19, 0.16, 0.04, 0.018);
  cyl(M.ivory, -0.66, 5.30, -0.15, 0.57, 0.055, 'y', 12);
  cyl(M.ivory, -0.66, 5.43, -0.15, 0.23, 0.22, 'y', 10);
  for (const x of [-0.80, -0.52]) {
    soft(M.ivory, x, row.h - 0.20, -0.15, 0.15, 0.40, 0.14, 0.055);
    soft(M.red, x, row.h - 0.19, -0.072, 0.06, 0.27, 0.015, 0.015);
  }
  for (const x of [-0.73, -0.59]) cyl(M.ink, x, 5.445, 0.077, 0.018, 0.012, 'z', 8);
  soft(M.red, -0.66, 5.392, 0.085, 0.043, 0.03, 0.016, 0.008);
  // Printed ace and a second card, plus a wand resting across the hat's base.
  box(M.brass, 0.10, 4.28, -0.31, 0.38, 0.08, 0.26);
  const secondCard = allParts().length;
  soft(M.ivory, 0, 0, 0, 0.45, 0.83, 0.05, 0.025);
  box(M.teal, 0, 0, 0.028, 0.38, 0.75, 0.012);
  box(M.teal, 0, 0, -0.028, 0.38, 0.75, 0.012);
  print('star', 0, 0, 0.036, 0.30, 0.30);
  print('star', 0, 0, -0.036, 0.30, 0.30, '-z');
  for (const p of allParts().slice(secondCard)) transform(p, { rotZ: -24, rotY: 10, move: [0.22, 4.76, -0.40] });
  const cardStart = allParts().length;
  soft(M.ivory, 0, 0, 0, 0.46, 0.85, 0.055, 0.025);
  print('card', 0, 0, 0.030, 0.43, 0.81);
  print('card', 0, 0, -0.030, 0.43, 0.81, '-z');
  for (const p of allParts().slice(cardStart)) transform(p, { rotZ: -8, rotY: 10, move: [0.14, 4.74, -0.25] });
  cyl(M.ink, -0.58, 4.29, 0.48, 0.042, 1.20, 'x', 8);
  for (const x of [-1.25, 0.09]) cyl(M.ivory, x, 4.29, 0.48, 0.044, 0.16, 'x', 8);

  // A small projecting vestibule brings the entrance to (0, +d/2). The
  // portico keeps the original muted red posts and flat canopy.
  for (const sx of [-1, 1]) box(M.wall, sx * 0.55, 1.23, 1.93, 0.10, 2.06, 0.78);
  box(M.stone, 0, 0.23, 1.95, 1.35, 0.06, 0.78);
  box(M.stone, 0, 0.17, 2.26, 1.46, 0.06, 0.18);
  box(M.brass, 0, 0.273, 2.23, 1.13, 0.026, 0.21);
  box(M.ink, 0, 1.27, 2.26, 1.02, 2.00, 0.10);
  box(M.teal, 0, 1.27, 2.312, 0.90, 1.96, 0.045);
  decal(M.glass, 0, 1.51, 2.337, 0.69, 1.22, '+z');
  for (const sx of [-1, 1]) box(M.ivory, sx * 0.47, 1.27, 2.28, 0.055, 2.04, 0.14);
  box(M.ivory, 0, 2.27, 2.28, 1.04, 0.07, 0.14);
  box(M.brass, 0, 1.09, 2.345, 0.68, 0.045, 0.01);
  box(M.brass, 0.31, 1.24, 2.345, 0.035, 0.28, 0.01);
  box(M.brass, 0, 0.40, 2.34, 0.78, 0.12, 0.014);
  print('open', 0, 1.65, 2.341, 0.43, 0.21);
  for (const sx of [-1, 1]) {
    box(M.red, sx * 0.62, 1.27, 2.22, 0.16, 2.10, 0.22);
    box(M.brass, sx * 0.62, 0.31, 2.22, 0.21, 0.13, 0.25);
    box(M.cream, sx * 0.62, 2.25, 2.22, 0.22, 0.10, 0.25);
  }
  soft(M.red, 0, 2.35, 1.95, 1.51, 0.16, 0.80, 0.035);
  box(M.brass, 0, 2.265, 2.16, 1.29, 0.035, 0.35);
  box(M.butter, 0, 2.247, 2.17, 0.22, 0.025, 0.13);
  box(M.ink, 0.59, 1.94, 2.342, 0.30, 0.18, 0.012);
  print('number', 0.59, 1.94, 2.350, 0.27, 0.15);
  for (const x of [-0.62, 0.62]) {
    box(M.ink, x, 2.13, 2.337, 0.13, 0.18, 0.020);
    box(M.butter, x, 2.13, 2.348, 0.085, 0.115, 0.004);
    box(M.brass, x, 2.235, 2.335, 0.17, 0.035, 0.025);
  }

  // Framed display glazing, the original three upper windows, and the Korean fascia.
  windowAt(-1.54, 1.43, 1.545, 1.06, 1.14, '+z', 'magic');
  stripedAwning(-1.54, 2.13, 1.72, 1.32, 0.44);
  for (const x of [-1.69, -0.64, 0.41]) windowAt(x, 3.10, 1.545, 0.61, 0.53, '+z', x === -0.64 ? 'room' : undefined);
  soft(M.brass, -0.58, 2.55, 1.64, 3.36, 0.51, 0.15, 0.025);
  print('sign', -0.58, 2.55, 1.719, 3.25, 0.45);
  for (const z of [-1.03, 0.30]) {
    windowAt(-2.285, 1.44, z, 0.84, 1.08, '-x', 'games');
    windowAt(-2.285, 2.98, z, 0.68, 0.69, '-x');
  }
  for (const x of [-1.51, 0.31]) windowAt(x, 2.98, -1.805, 0.81, 0.69, '-z');
  windowAt(-1.43, 1.48, -1.805, 1.11, 1.05, '-z', 'games');
  box(M.wood, -1.43, 2.30, -1.84, 1.36, 0.28, 0.065);
  print('demo', -1.43, 2.30, -1.876, 1.26, 0.23, '-z');
  box(M.ink, 0.28, 1.17, -1.835, 0.76, 1.90, 0.10);
  box(M.teal, 0.28, 1.17, -1.90, 0.65, 1.78, 0.04);
  decal(M.glass, 0.28, 1.53, -1.923, 0.43, 0.66, '-z');
  box(M.brass, 0.06, 1.12, -1.935, 0.03, 0.24, 0.025);

  // Freestanding red die is retained on its original forecourt plinth.
  soft(M.ink, 1.65, 0.27, 1.39, 0.95, 0.14, 0.95, 0.025);
  soft(M.red, 1.65, 0.75, 1.39, 0.78, 0.82, 0.78, 0.065);
  cyl(M.ivory, 1.65, 0.75, 1.787, 0.085, 0.018, 'z', 8);
  for (const s of [-1, 1]) cyl(M.ivory, 1.65 + s * 0.18, 1.168, 1.39 + s * 0.18, 0.074, 0.018, 'y', 8);
  for (const [dy, dz] of [[-0.19, -0.19], [0, 0], [0.19, 0.19]]) cyl(M.ivory, 2.047, 0.75 + dy, 1.39 + dz, 0.072, 0.018, 'x', 8);

  // Timber notice board, rooted pots and a rear bench occupy the existing apron.
  box(M.wood, -1.84, 0.82, 2.04, 0.60, 0.92, 0.10);
  print('menu', -1.84, 0.84, 2.095, 0.51, 0.82);
  for (const x of [-2.07, -1.61]) {
    box(M.wood, x, 0.40, 2.02, 0.055, 0.40, 0.09);
    box(M.wood, x, 0.24, 2.02, 0.10, 0.08, 0.35);
  }
  planter(-0.93, 2.07);
  planter(2.26, 0.77);
  soft(M.wood, -1.45, 0.65, -2.12, 1.10, 0.075, 0.33, 0.025);
  for (const x of [-1.86, -1.04]) {
    box(M.ink, x, 0.42, -2.12, 0.055, 0.44, 0.20);
    box(M.ink, x, 0.78, -1.99, 0.045, 0.70, 0.045);
  }
  for (const y of [0.89, 1.08]) box(M.wood, -1.45, y, -1.99, 1.10, 0.11, 0.055);

  // Gutters, strapped rainwater pipes, bracketed AC and a capped roof vent.
  for (const x of [-2.39, 1.23]) cyl(M.ink, x, 3.43, -0.13, 0.055, 3.65, 'z', 8);
  for (const x of [-2.38, 1.16]) {
    cyl(M.teal, x, 1.82, -1.62, 0.035, 3.22, 'y', 8);
    for (const y of [0.48, 1.70, 3.16]) box(M.brass, x, y, -1.66, 0.10, 0.04, 0.13);
    box(M.teal, x, 0.23, -1.70, 0.07, 0.07, 0.20);
  }
  for (const x of [-0.04, 0.56]) box(M.steel, x, 2.02, -1.96, 0.055, 0.06, 0.32);
  soft(M.cream, 0.26, 2.30, -2.015, 0.86, 0.53, 0.33, 0.035);
  cyl(M.ink, 0.10, 2.30, -2.19, 0.19, 0.025, 'z', 12);
  cyl(M.steel, 0.10, 2.30, -2.209, 0.145, 0.018, 'z', 12);
  for (const x of [-0.02, 0.06, 0.14, 0.22]) box(M.ink, x, 2.30, -2.226, 0.018, 0.31, 0.012);
  for (const y of [2.17, 2.25, 2.33, 2.41]) box(M.steel, 0.48, y, -2.19, 0.20, 0.022, 0.025);
  box(M.cream, 0.80, 1.52, -1.88, 0.045, 1.47, 0.06);
  box(M.cream, 0.66, 2.22, -1.88, 0.31, 0.045, 0.06);
  box(M.stone, 2.05, 2.55, -1.18, 0.36, 0.10, 0.36);
  cyl(M.steel, 2.05, 2.71, -1.18, 0.115, 0.25, 'y', 8);
  cyl(M.ink, 2.05, 2.85, -1.18, 0.17, 0.055, 'y', 8);
  box(M.teal, 1.92, 0.56, -1.89, 0.44, 0.65, 0.42);
  for (const x of [1.77, 2.07]) box(M.ink, x, 0.218, -1.89, 0.065, 0.036, 0.29);
  soft(M.ink, 1.92, 0.91, -1.89, 0.48, 0.08, 0.46, 0.025);
  print('recycle', 1.92, 0.61, -2.106, 0.35, 0.17, '-z');

  removeBuriedFaces();
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Magic shop exceeds town budget: ${points} points`);
  return {
    materials: [
      { name: 'Lavender rendered walls', texture: 0 }, { name: 'Warm paved stone', texture: 1 },
      { name: 'Blue-lilac roof tiles', texture: 2 }, { name: 'Opaque sky glass and curtain edges', texture: 3 },
      { name: 'Oak joinery and bench', texture: 4 }, { name: 'Korean signs and magic-shop displays', texture: 5 },
      ...[['Ivory frames', P.ivory], ['Cream trim', P.cream], ['Deep blue hat and reveals', C.ink],
        ['Matte brass fittings', P.brass], ['Muted red canopy and die', C.red], ['Turquoise crystal and doors', P.teal],
        ['Mint paint', P.mint], ['Steel fixtures', P.steel], ['Soft green foliage', C.leaf],
        ['Terracotta planters', P.clay], ['Potting soil', C.soil], ['Warm entrance lamp', P.butter],
        ['Lavender pilasters', P.lilac], ['Sky blue paint', P.sky]].map(([name, color]) => ({ name, color: linear(color) })),
    ],
    textures: [
      await plasterTexture(C.wall, { seed: 7361, size: 256 }),
      await concreteTexture(mix(P.sand, P.ivory, 0.35), { seed: 7362, joint: 0.5, size: 128 }),
      await roofTexture(C.roof, { seed: 7363, rows: 7, size: 128 }),
      await glassTexture({ tint: mix(P.sky, P.teal, 0.17), curtain: P.ivory, seed: 7364, size: 128 }),
      await woodTexture('oak', { seed: 7365, size: 128, marks: false }),
      await shopAtlas(),
    ],
    bake: { rays: 48, far: 1.2, strength: 0.34 },
  };
}

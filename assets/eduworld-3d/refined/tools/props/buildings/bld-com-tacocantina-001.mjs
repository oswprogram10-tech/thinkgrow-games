// A small, single-storey neighbourhood cantina. The original's flat-roofed ochre
// block, enormous sombrero / taco / chilli roof sign and cactus patio are retained.
// The entrance projects to the catalogue's (0, +2.4) street entrance.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, tileTexture, woodTexture,
  glassTexture, drawing,
} from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const ink = (c) => `rgb(${c.join(',')})`;
const font = 'WenQuanYi Zen Hei';

function bounds(positions) {
  return {
    min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))),
  };
}

// Low-resolution turned sculpture / terracotta. Each profile band has its own
// normal, so the hat's thin brim and the planter rims keep their crisp silhouette.
function lathe(material, x, z, profile, seg = 12) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length - 1; j++) {
    const [y0, r0, dx0 = 0] = profile[j], [y1, r1, dx1 = 0] = profile[j + 1];
    const dy = y1 - y0, dr = r1 - r0;
    const length = Math.hypot(dy, dr) || 1;
    const nr = Math.abs(dy) / length, ny = -dr / length;
    const base = positions.length / 3;
    for (const [y, r, dx] of [[y0, r0, dx0], [y1, r1, dx1]]) {
      for (let i = 0; i <= seg; i++) {
        const a = i * Math.PI * 2 / seg, c = Math.cos(a), s = Math.sin(a);
        positions.push(x + dx + r * c, y, z + r * s);
        normals.push(c * nr, ny, s * nr);
        uvs.push(i / seg, y);
      }
    }
    for (let i = 0; i < seg; i++) {
      const a = base + i, b = a + seg + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

function cell(mat, x, y, z, w, h, region, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing);
  const [u, v, sw, sh] = region.map(n => n / 256);
  p.uvs = [u, v + sh, u + sw, v + sh, u + sw, v, u, v];
  return p;
}

function spear(mat, x, y, z, dx, dy, dz, width = 0.10) {
  const len = Math.hypot(dx, dz) || 1;
  const side = [-dz / len * width, 0, dx / len * width];
  const mid = [x + dx * .45, y + dy * .45, z + dz * .45];
  const pts = [[x, y, z], mid.map((v, i) => v + side[i]),
    [x + dx, y + dy, z + dz], mid.map((v, i) => v - side[i]),
    [mid[0], mid[1] + .025, mid[2]], [mid[0], mid[1] - .018, mid[2]]];
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i < 4; i++) for (const back of [false, true]) {
    const tri = back ? [pts[(i + 1) % 4], pts[i], pts[5]] : [pts[i], pts[(i + 1) % 4], pts[4]];
    const a = tri[1].map((v, k) => v - tri[0][k]), b = tri[2].map((v, k) => v - tri[0][k]);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const l = Math.hypot(...n) || 1, base = positions.length / 3;
    for (const p of tri) { positions.push(...p); normals.push(...n.map(v => v / l)); uvs.push(0, 0); }
    indices.push(base, base + 1, base + 2);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices, box: bounds(positions) });
}

export default async function make(row) {
  const materials = [], textures = [], M = {};
  const color = (key, c, k = 1) => { M[key] = materials.push({ name: key, color: rgb(c, k) }) - 1; };
  const tex = async (key, promise) => {
    textures.push(await promise);
    M[key] = materials.push({ name: key, texture: textures.length - 1 }) - 1;
  };
  await tex('Apricot lime plaster', plasterTexture(P.peach, { size: 256, seed: 731 }));
  await tex('Terracotta tile', tileTexture(P.clay, { count: 6, size: 128, grout: P.sand }));
  await tex('Oiled oak', woodTexture('oak', { size: 128, seed: 27, marks: false }));
  const glass = await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 });
  await tex('Opaque reflected glass', glass);

  await tex('Korean cantina signboard', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">
    <rect width="512" height="128" rx="10" fill="${ink(P.cream)}"/>
    <rect x="5" y="5" width="502" height="118" rx="8" fill="none" stroke="${ink(P.teal)}" stroke-width="5"/>
    <path d="M20 15h472M20 112h472" stroke="${ink(P.clay)}" stroke-width="2"/>
    <g transform="translate(44 66)">
      <path d="M-24 6Q0-34 24 6L20 19H-20Z" fill="${ink(P.sage)}"/>
      <path d="M-25 9Q0-23 25 9L21 22H-21Z" fill="${ink(P.butter)}" stroke="${ink(P.clay)}" stroke-width="2"/>
      <circle cx="-10" cy="9" r="3" fill="${ink(P.clay)}"/><circle cx="7" cy="6" r="3" fill="${ink(P.clay)}"/>
    </g>
    <text x="286" y="72" text-anchor="middle" font-family="${font}" font-size="43" font-weight="bold" fill="${ink(P.charcoal)}">타코 &amp; 멕시칸 칸티나</text>
    <text x="285" y="99" text-anchor="middle" font-family="${font}" font-size="12" letter-spacing="2" fill="${ink(P.navy)}">TACOS · FRESH SALSA · CANTINA</text>
  </svg>`, 512, 128));

  // Two opaque illustrated panes use the shared glass recipe as their sky and
  // curtain background. Furniture, tacos, bottled salsa and reflections are baked
  // into the drawing rather than relying on transparency in the game loader.
  const pane = (bar) => `<image href="data:${glass.mime};base64,${glass.data.toString('base64')}" x="0" y="0" width="128" height="128"/>
    <rect x="9" y="17" width="110" height="96" fill="${ink(P.navy)}" opacity=".72"/>
    <rect x="12" y="20" width="104" height="52" fill="${ink(P.sand)}" opacity=".65"/>
    <path d="M8 5v120h10V5M110 5v120h10V5" fill="${ink(P.cream)}"/>
    <path d="M30 7v21M94 7v21" stroke="${ink(P.charcoal)}" stroke-width="2"/>
    <path d="M20 29q10-13 20 0v5H20M84 29q10-13 20 0v5H84" fill="${ink(P.butter)}"/>
    ${bar ? `<path d="M20 57h88M20 80h88" stroke="${ink(WOODS.walnut.base)}" stroke-width="5"/>
      ${[28, 44, 61, 79, 97].map((x, i) => `<rect x="${x - 4}" y="${i % 2 ? 40 : 37}" width="8" height="18" rx="2" fill="${ink([P.teal, P.clay, P.sage][i % 3])}"/><rect x="${x - 2}" y="${i % 2 ? 35 : 32}" width="4" height="7" fill="${ink(P.cream)}"/><rect x="${x - 5}" y="66" width="10" height="11" rx="2" fill="${ink(P.butter)}"/>`).join('')}
      <rect x="13" y="89" width="102" height="8" fill="${ink(WOODS.oak.base)}"/>
      <path d="M23 97v19M103 97v19" stroke="${ink(P.charcoal)}" stroke-width="4"/>`
      : `<path d="M26 88v25M98 88v25M29 97H17V76M97 97h14V76" stroke="${ink(P.clay)}" stroke-width="5" fill="none"/>
      <ellipse cx="64" cy="86" rx="35" ry="6" fill="${ink(WOODS.oak.base)}"/>
      <path d="M64 91v28" stroke="${ink(P.charcoal)}" stroke-width="4"/>
      <ellipse cx="58" cy="82" rx="15" ry="3" fill="${ink(P.ivory)}"/>
      <path d="M46 80q10-15 21 0" fill="${ink(P.butter)}" stroke="${ink(P.sage)}" stroke-width="3"/>
      <rect x="83" y="70" width="7" height="12" rx="2" fill="${ink(P.peach)}"/>`}
    <path d="M12 16L81 113H94L25 16M75 16l39 55v-13L83 16" fill="${ink(P.white)}" opacity=".18"/>`;
  await tex('Dining windows and small signs', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <g>${pane(false)}</g><g transform="translate(128 0)">${pane(true)}</g>
    <g transform="translate(0 128)">
      <rect width="128" height="128" rx="4" fill="${ink(P.navy)}"/>
      <rect x="5" y="5" width="118" height="118" rx="3" fill="none" stroke="${ink(P.sand)}" stroke-width="2"/>
      <text x="64" y="25" text-anchor="middle" font-family="${font}" font-size="18" fill="${ink(P.ivory)}">오늘의 타코</text>
      <path d="M34 55q29-41 60 0L88 68H39Z" fill="${ink(P.sage)}"/>
      <path d="M32 59q32-32 63 0L89 72H38Z" fill="${ink(P.butter)}"/>
      <text x="64" y="94" text-anchor="middle" font-family="${font}" font-size="14" fill="${ink(P.ivory)}">타코 · 부리토</text>
      <text x="64" y="114" text-anchor="middle" font-family="${font}" font-size="13" fill="${ink(P.butter)}">신선한 살사!</text>
    </g>
    <rect x="128" y="128" width="128" height="32" fill="${ink(P.teal)}"/>
    <text x="192" y="151" text-anchor="middle" font-family="${font}" font-size="23" fill="${ink(P.ivory)}">영업중</text>
    <rect x="128" y="160" width="128" height="32" fill="${ink(P.navy)}"/>
    <text x="192" y="183" text-anchor="middle" font-family="${font}" font-size="23" fill="${ink(P.ivory)}">18-7</text>
    <rect x="128" y="192" width="128" height="32" fill="${ink(P.butter)}"/>
    <text x="192" y="215" text-anchor="middle" font-family="${font}" font-size="21" fill="${ink(P.charcoal)}">TACOS</text>
    <rect x="128" y="224" width="128" height="32" fill="${ink(P.cream)}"/>
    <text x="192" y="245" text-anchor="middle" font-family="${font}" font-size="15" fill="${ink(P.charcoal)}">11:30 - 21:00</text>
  </svg>`, 256, 256));

  for (const [name, c, k] of [
    ['Cream', P.cream], ['Ivory', P.ivory], ['Teal', P.teal], ['Sage', P.sage],
    ['Mint', P.mint], ['Butter', P.butter], ['Blush', P.blush], ['Clay', P.clay],
    ['Chilli', P.clay, .87], ['Navy', P.navy], ['Charcoal', P.charcoal],
    ['Stone', P.sand], ['Steel', P.steel], ['Brass', P.brass],
    ['Straw', P.brass], ['Cactus green', P.sage, .72], ['Cactus ribs', P.sage],
    ['Soil', WOODS.walnut.base, .64],
  ]) color(name, c, k);

  // The game's soft lighting lifts pale materials substantially; gently toned oak
  // keeps the door, sills and shop furniture distinct from the rendered walls.
  materials[M['Oiled oak']].color = [.82, .78, .73, 1];

  const plaster = M['Apricot lime plaster'], tile = M['Terracotta tile'], wood = M['Oiled oak'];
  const glassMat = M['Opaque reflected glass'], atlas = M['Dining windows and small signs'];
  const round = { seg: 1, res: 10, uv: .7 };
  const tube = { seg: 8, res: 10 };

  // Exact catalogue footprint and ground contact. The original has an inset
  // single-storey block on a square paved base, leaving a cactus patio at +x.
  box(M.Stone, 0, .06, 0, row.w, .12, row.d);
  box(M.Cream, 0, .135, 0, row.w - .08, .03, row.d - .08);
  for (const x of [-1.95, -.65, .65, 1.95]) box(M.Stone, x, .151, 0, .009, .002, 4.70);
  for (const z of [-1.6, -.8, 0, .8, 1.6]) box(M.Stone, 0, .151, z, 5.10, .002, .009);
  box(plaster, -.48, 1.655, -.27, 3.70, 3.01, 3.54, { res: .75, uv: 1.3 });
  box(tile, -.48, .43, -.27, 3.73, .56, 3.57, { uv: 1.25 });
  box(M.Teal, -.48, .735, -.27, 3.76, .07, 3.60);
  box(M.Teal, -.48, 2.37, -.27, 3.75, .075, 3.59);
  roundedBox(M.Clay, -.48, 3.19, -.27, 3.90, .16, 3.74, .025, { ...round, res: 1.4 });
  box(M.Cream, -.48, 3.30, -.27, 3.88, .06, 3.72, { res: 1.1 });
  box(M.Stone, -.48, 3.335, -.27, 3.68, .01, 3.52);

  function window(face, x, y, z, w, h, scene = 0) {
    const start = allParts().length;
    box(wood, 0, 0, 0, w, h, .07, { uv: .7 });
    decal(glassMat, 0, 0, .036, w - .12, h - .12, '+z');
    cell(atlas, 0, 0, .038, w - .12, h - .12, [scene * 128, 0, 128, 128]);
    for (const s of [-1, 1]) {
      box(wood, s * (w / 2 - .035), 0, .037, .07, h, .075, { uv: .7 });
      box(wood, 0, s * (h / 2 - .035), .037, w, .07, .075, { uv: .7 });
    }
    box(M.Cream, 0, -h / 2 - .025, .048, w + .15, .075, .22);
    box(M.Cream, 0, h / 2 + .028, .005, w + .10, .055, .12);
    box(wood, 0, h * .22, .059, w - .10, .035, .045);
    const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[face];
    for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
  }
  window('+z', -1.46, 1.49, 1.52, 1.21, 1.24);
  window('+z', .94, 1.49, 1.52, .60, 1.24, 1);
  window('-x', -2.35, 1.48, -.96, .88, 1.21);
  window('-x', -2.35, 1.48, .42, .88, 1.21, 1);
  window('+x', 1.39, 1.48, .26, .91, 1.21, 1);
  window('-z', -.91, 1.48, -2.06, 1.31, 1.21, 1);

  // A shallow, glazed entrance bay takes the door all the way to the specified
  // +z footprint edge; its oak jambs, push bar and step remain within the bounds.
  box(M.Stone, 0, .185, 2.08, 1.27, .07, .64);
  box(tile, 0, .225, 2.11, 1.15, .01, .56);
  for (const s of [-1, 1]) {
    box(wood, s * .506, 1.225, 1.94, .075, 1.99, .85, { uv: .7 });
    decal(glassMat, s * .548, 1.30, 1.94, .66, 1.62, s > 0 ? '+x' : '-x');
    box(wood, s * .506, .48, 1.94, .08, .50, .85, { uv: .7 });
  }
  box(wood, 0, 1.235, 2.345, 1.02, 2.01, .055, { uv: .7 });
  decal(glassMat, 0, 1.39, 2.374, .84, 1.48, '+z');
  for (const x of [-.475, .475]) box(wood, x, 1.235, 2.365, .065, 2.01, .045, { uv: .7 });
  for (const y of [.263, .62, 2.207]) box(wood, 0, y, 2.365, 1.02, .065, .045, { uv: .7 });
  box(M.Brass, 0, 1.12, 2.39, .64, .034, .02);
  for (const x of [-.28, .28]) box(M.Brass, x, 1.12, 2.377, .027, .065, .026);
  cell(atlas, 0, 1.70, 2.376, .43, .108, [128, 128, 128, 32]);
  cell(atlas, 0, 1.47, 2.376, .48, .12, [128, 224, 128, 32]);
  cell(atlas, .32, 2.205, 2.391, .26, .065, [128, 160, 128, 32]);

  // Full shop awning, striped in the same teal as the original's wraparound band.
  for (let i = 0; i < 12; i++) {
    const x = -2.22 + (i + .5) * 3.53 / 12;
    const p = box(i % 2 ? M.Cream : M.Teal, x, 2.465, 1.94, 3.53 / 12 + .002, .06, .90);
    transform(p, { rotX: 11, about: [x, 2.465, 1.94] });
    box(i % 2 ? M.Cream : M.Teal, x, 2.34, 2.377, 3.53 / 12 + .002, .14, .045);
  }
  for (const x of [-2.17, 1.26]) {
    const p = box(M.Brass, x, 2.27, 1.94, .025, .025, .83);
    transform(p, { rotX: -12, about: [x, 2.27, 1.94] });
  }
  roundedBox(wood, -.47, 2.82, 1.555, 3.44, .59, .115, .035, round);
  decal(M['Korean cantina signboard'], -.47, 2.82, 1.614, 3.32, .52, '+z');
  for (const x of [-1.83, -.48, .87]) {
    box(M.Brass, x, 3.11, 1.62, .025, .09, .12);
    box(M.Cream, x, 3.08, 1.70, .13, .06, .13);
  }
  box(M.Brass, .62, 2.10, 1.60, .10, .25, .12);
  box(M.Butter, .62, 2.10, 1.674, .075, .17, .045);
  box(M.Clay, .62, 2.24, 1.67, .16, .055, .15);

  // Small fiesta flags replace the original bright squares, with a physical cord.
  box(M.Brass, -.48, 3.135, 1.653, 3.62, .012, .012);
  const flagColors = [M.Blush, M.Sage, M.Butter, M.Teal, M.Blush, M.Sage, M.Butter];
  for (let i = 0; i < 7; i++) box(flagColors[i], -2.06 + i * .51, 3.075, 1.661, .18, .12, .012);
  box(M.Brass, 1.435, 2.89, -.18, .012, .012, 3.25);
  for (let i = 0; i < 6; i++) box(flagColors[i], 1.444, 2.80, -1.50 + i * .53, .014, .17, .21);

  // Signature roof sculptures: broad sombrero, upright golden taco and a slender
  // chilli on its own mounting post. Nothing depends on floating geometry.
  box(M.Clay, -.98, 3.395, -.39, .91, .11, .91);
  lathe(M.Straw, -1.04, -.40, [[3.45, 0], [3.45, .48], [3.49, .65], [3.57, 1.00], [3.64, 1.04], [3.72, 1.00], [3.75, .48]], 18);
  lathe(M.Chilli, -1.04, -.40, [[3.58, 1.014], [3.635, 1.043], [3.665, 1.025]], 18);
  lathe(M.Straw, -1.04, -.40, [[3.71, .48], [4.03, .45], [4.40, .39], [4.85, .31], [5.04, .27], [5.14, .20], [5.19, 0]], 16);
  lathe(M.Teal, -1.04, -.40, [[3.84, .471], [4.05, .452]], 16);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI * 2 / 12;
    const stitch = box(M.Butter, -1.04 + Math.cos(a) * .464, 3.945,
      -.40 + Math.sin(a) * .464, .045, .022, .012);
    transform(stitch, { rotY: 90 - i * 30, about: [-1.04 + Math.cos(a) * .464, 3.945, -.40 + Math.sin(a) * .464] });
  }
  lathe(M.Blush, -1.04, -.40, [[5.00, .280], [5.13, .212], [5.20, .11], [5.22, 0]], 16);
  box(M.Clay, .24, 3.445, .49, 1.45, .21, .62);
  for (const [x, y] of [[-.24, 4.73], [.08, 4.79], [.42, 4.75], [.69, 4.64]])
    roundedBox(M['Cactus green'], x, y, .435, .35, .27, .19, .05, round);
  for (const [x, y] of [[-.16, 4.87], [.25, 4.91], [.56, 4.83]]) {
    const topping = box(M.Chilli, x, y, .44, .16, .15, .13);
    transform(topping, { rotZ: x < 0 ? -12 : 12, about: [x, y, .44] });
  }
  roundedBox(M.Straw, .20, 4.13, .54, 1.12, 1.21, .22, .075, round);
  for (const [x, y, s] of [[-.16, 4.46, .035], [.12, 4.61, .043], [.52, 4.42, .03], [-.22, 4.04, .035], [.55, 3.87, .045], [.11, 3.69, .03]])
    box(M.Clay, x, y, .653, s, s * .8, .009);
  cell(atlas, .20, 4.11, .655, .88, .22, [128, 192, 128, 32]);
  cylinder(M.Brass, .26, 3.98, -.83, .035, 1.28, tube);
  lathe(M.Chilli, .22, -.83, [[4.40, .15], [4.50, .21], [4.76, .19], [5.03, .15, .025], [5.28, .105, .065], [5.52, .055, .105], [5.67, .012, .13]], 12);
  cylinder(M.Sage, .35, row.h - .075, -.83, .026, .15, tube);

  // Cactus patio: saguaro-shaped display with ribs, grounded in a tiled planter.
  box(tile, 2.005, .32, -.41, 1.02, .34, 1.02, { uv: 1.25 });
  box(M.Clay, 2.005, .505, -.41, 1.09, .07, 1.09);
  box(M.Soil, 2.005, .543, -.41, .94, .012, .94);
  lathe(M['Cactus green'], 2.01, -.41, [[.55, .155], [3.24, .155], [3.34, .12], [3.39, .05], [3.40, 0]], 10);
  for (const [x, bottom, top] of [[1.61, 1.91, 2.85], [2.40, 1.58, 2.54]]) {
    cylinder(M['Cactus green'], (2.01 + x) / 2, bottom, -.41, .10, Math.abs(x - 2.01), { ...tube, axis: 'x' });
    lathe(M['Cactus green'], x, -.41, [[bottom, .105], [top - .11, .105], [top - .03, .075], [top, 0]], 8);
    box(M['Cactus ribs'], x, (bottom + top - .10) / 2, -.301, .015, top - bottom - .10, .012);
  }
  for (const dx of [-.075, 0, .075]) box(M['Cactus ribs'], 2.01 + dx, 1.87, -.258, .012, 2.47, .012);

  // Front round planter remains where the original has its colourful street pot.
  lathe(tile, 1.87, 1.70, [[.15, .23], [.18, .26], [.60, .35], [.66, .38], [.70, .38], [.70, .30]], 10);
  cylinder(M.Soil, 1.87, .687, 1.70, .30, .015, { ...tube, seg: 10 });
  for (let i = 0; i < 7; i++) {
    const a = i * Math.PI * 2 / 7;
    spear(i % 2 ? M.Sage : M.Mint, 1.87, .70, 1.70, Math.cos(a) * .27, .31 + (i % 3) * .06, Math.sin(a) * .27, .065);
  }
  cylinder(M.Sage, 1.87, 1.02, 1.70, .018, .40, tube);
  lathe(M.Blush, 1.87, 1.70, [[1.19, 0], [1.22, .075], [1.28, .06], [1.31, 0]], 8);

  // A produce crate beside the cactus: low oak slats, limes and two bottles of
  // house salsa. It sits on the paving, below the dining window's sill.
  box(wood, 2.02, .18, .70, .65, .06, .43, { uv: .7 });
  for (const x of [1.72, 2.32]) box(wood, x, .325, .70, .045, .29, .43, { uv: .7 });
  for (const y of [.25, .385]) for (const z of [.497, .903])
    box(wood, 2.02, y, z, .65, .09, .035, { uv: .7 });
  for (const [x, z, y] of [[1.84, .65, .38], [2.00, .59, .38], [1.88, .80, .39], [2.03, .77, .43]])
    lathe(M.Sage, x, z, [[y - .075, 0], [y - .05, .066], [y + .03, .075], [y + .075, 0]], 8);
  for (const [x, z, mat] of [[2.18, .61, M.Chilli], [2.18, .79, M.Teal]]) {
    cylinder(mat, x, .41, z, .045, .31, tube);
    cylinder(mat, x, .595, z, .021, .06, tube);
    cylinder(M.Brass, x, .635, z, .025, .025, tube);
    cylinder(M.Cream, x, .43, z, .046, .065, tube);
  }
  cell(atlas, 2.02, .385, .923, .32, .08, [128, 192, 128, 32]);

  // A small oak bench and a legible A-frame menu, clear of the centre entrance.
  for (const x of [-1.88, -1.10]) {
    for (const z of [1.73, 1.99]) box(M.Navy, x, .315, z, .045, .33, .045);
    box(M.Navy, x, .49, 1.86, .05, .035, .40);
    box(M.Navy, x, .67, 1.72, .04, .52, .04);
  }
  for (const z of [1.73, 1.85, 1.97]) box(wood, -1.49, .525, z, 1.00, .055, .10, { uv: .7 });
  for (const y of [.70, .84]) box(wood, -1.49, y, 1.725, 1.00, .105, .045, { uv: .7 });
  const menuStart = allParts().length;
  box(wood, -2.13, .64, 2.13, .51, .72, .05, { uv: .7 });
  cell(atlas, -2.13, .64, 2.158, .43, .64, [0, 128, 128, 128]);
  for (const x of [-2.34, -1.92]) box(wood, x, .57, 2.13, .045, .84, .05, { uv: .7 });
  for (const p of allParts().slice(menuStart)) transform(p, { rotX: -8, about: [-2.13, .98, 2.13] });
  for (const x of [-2.34, -1.92]) {
    const p = box(wood, x, .57, 1.94, .045, .84, .045, { uv: .7 });
    transform(p, { rotX: 10, about: [x, .98, 1.94] });
  }

  // Rear service entrance, condenser on brackets, downspout, restaurant vent.
  box(wood, .67, 1.16, -2.074, .78, 2.02, .075, { uv: .7 });
  box(M.Teal, .67, 1.17, -2.118, .66, 1.87, .025);
  decal(glassMat, .67, 1.66, -2.133, .49, .63, '-z');
  box(M.Brass, .91, 1.04, -2.155, .025, .24, .035);
  box(M.Stone, .67, .19, -2.22, .92, .08, .36);
  roundedBox(M.Ivory, .65, 2.62, -2.19, .97, .48, .32, .035, round);
  cylinder(M.Charcoal, .47, 2.62, -2.357, .165, .014, { ...tube, seg: 12, axis: 'z' });
  cylinder(M.Steel, .47, 2.62, -2.368, .12, .012, { ...tube, axis: 'z' });
  for (let i = -2; i <= 2; i++) box(M.Ivory, .47, 2.62 + i * .052, -2.378, .31, .012, .012);
  for (let i = 0; i < 5; i++) box(M.Steel, .92, 2.49 + i * .057, -2.356, .20, .012, .012);
  for (const x of [.29, 1.02]) {
    box(M.Steel, x, 2.343, -2.19, .04, .07, .35);
    box(M.Steel, x, 2.43, -2.07, .04, .24, .04);
  }
  cylinder(M.Cream, 1.23, 1.60, -2.12, .024, 2.02, tube);
  cylinder(M.Clay, -2.36, 1.73, -2.15, .044, 2.99, tube);
  for (const y of [.47, 1.54, 2.78]) cylinder(M.Brass, -2.36, y, -2.15, .055, .045, tube);
  box(M.Clay, -2.34, 3.17, -2.08, .14, .13, .21);
  cylinder(M.Clay, -2.36, .235, -2.19, .044, .13, { ...tube, axis: 'z' });
  box(M.Steel, .78, 3.68, -1.41, .29, .68, .31);
  box(M.Charcoal, .78, 4.025, -1.41, .39, .09, .41);
  roundedBox(M.Steel, .78, 4.095, -1.41, .52, .08, .50, .025, round);
  for (const y of [3.92, 3.98]) box(M.Steel, .78, y, -1.626, .38, .016, .018);

  // Paired bins on the service side, with lids and handles rather than loose cubes.
  for (const [x, mat] of [[-1.91, M.Teal], [-1.43, M.Sage]]) {
    box(mat, x, .46, -2.18, .37, .60, .32);
    roundedBox(M.Charcoal, x, .78, -2.18, .41, .055, .36, .02, round);
    box(M.Cream, x, .57, -2.349, .12, .08, .015);
    box(M.Charcoal, x, .812, -2.18, .12, .025, .032);
  }

  return { materials, textures, bake: { rays: 48, far: 1.1, strength: .43 } };
}

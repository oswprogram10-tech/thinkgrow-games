// A small neighbourhood clothing shop: retain the original low hip roof, cream
// single-storey block, sage canopy, central teal entrance and pavement clothes rail.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, concreteTexture, roofTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const ink = (c, k = 1) => `rgb(${c.map(v => Math.round(v * k)).join(',')})`;
const soft = { seg: 1, res: 5 };

function atlas(mat, x, y, z, w, h, face, rect, tw, th) {
  const p = decal(mat, x, y, z, w, h, face);
  const [sx, sy, sw, sh] = rect;
  const u0 = (sx + 0.5) / tw, u1 = (sx + sw - 0.5) / tw;
  const v0 = (sy + 0.5) / th, v1 = (sy + sh - 0.5) / th;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

function rod(mat, a, b, radius = 0.018) {
  const d = b.map((v, i) => v - a[i]), c = a.map((v, i) => (v + b[i]) / 2);
  const part = cylinder(mat, ...c, radius, Math.hypot(...d), { seg: 8, res: 5 });
  transform(part, {
    about: c,
    rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI,
  });
  return part;
}

// The kit has gable roofs; these six small tessellated triangles make the original
// hipped silhouette without oversized overlapping slabs or a change to its bounds.
function hipRoof(mat) {
  const nw = [-2.4, 2.67, -2.34], ne = [2.4, 2.67, -2.34];
  const sw = [-2.4, 2.67, 1.71], se = [2.4, 2.67, 1.71];
  const l = [-0.45, 3.30, -0.315], r = [0.45, 3.30, -0.315];
  const faces = [[sw, se, r], [sw, r, l], [ne, nw, l], [ne, l, r], [nw, sw, l], [se, ne, r]];
  for (const [a, b, c] of faces) {
    const ab = b.map((v, i) => v - a[i]), ac = c.map((v, i) => v - a[i]);
    const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    const len = Math.hypot(...n), normal = n.map(v => v / len);
    const positions = [], normals = [], uvs = [], indices = [];
    const point = (u, v) => a.map((p, i) => p + ab[i] * u + ac[i] * v);
    const triangle = (ps) => {
      const k = positions.length / 3;
      for (const p of ps) {
        positions.push(...p); normals.push(...normal);
        uvs.push((Math.abs(normal[0]) > 0.1 ? p[2] : p[0]) / 1.25, (Math.abs(normal[0]) > 0.1 ? p[0] : p[2]) / 1.25);
      }
      indices.push(k, k + 1, k + 2);
    };
    const steps = 4;
    for (let i = 0; i < steps; i++) for (let j = 0; j < steps - i; j++) {
      triangle([point(i / steps, j / steps), point((i + 1) / steps, j / steps), point(i / steps, (j + 1) / steps)]);
      if (i + j < steps - 1) triangle([point((i + 1) / steps, j / steps), point((i + 1) / steps, (j + 1) / steps), point(i / steps, (j + 1) / steps)]);
    }
    allParts().push({ material: mat, positions, normals, uvs, indices,
      box: { min: [0, 1, 2].map(i => Math.min(a[i], b[i], c[i])), max: [0, 1, 2].map(i => Math.max(a[i], b[i], c[i])) } });
  }
}

async function glazingAtlas() {
  // glassTexture is baked beneath the drawn room, garments and reflected streaks.
  // The resulting image is fully opaque, as required by the game's material loader.
  const glass = await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 });
  const bg = `data:${glass.mime};base64,${glass.data.toString('base64')}`;
  const shirt = (x, y, c, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-10 0 -22 9 -17 21 -10 17 -10 47 10 47 10 17 17 21 22 9 10 0 5 4 -5 4Z" fill="${ink(c)}" stroke="${ink(c, 0.78)}" stroke-width="1.3"/><path d="M-5 4Q0 12 5 4" fill="none" stroke="${ink(P.ivory)}" stroke-width="2"/><path d="M-7 41H7" stroke="${ink(c, 0.87)}"/></g>`;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="256" height="256">`;
  for (let k = 0; k < 4; k++) {
    const x = (k % 2) * 128, y = Math.floor(k / 2) * 128;
    svg += `<g transform="translate(${x} ${y})"><image xlink:href="${bg}" width="128" height="128"/>`;
    if (k === 0) {
      svg += `<rect x="13" y="14" width="102" height="91" rx="3" fill="${ink(P.navy, 0.92)}"/><path d="M20 30H108M23 30V102M105 30V102" fill="none" stroke="${ink(WOODS.oak.base)}" stroke-width="3"/>`;
      for (let i = 0; i < 3; i++) svg += `<path d="M${37 + i * 28} 30v4l-9 7h18l-9-7" fill="none" stroke="${ink(P.brass)}" stroke-width="1.5"/>` + shirt(37 + i * 28, 40, [P.blush, P.cream, P.sky][i], 0.63);
      svg += `<rect x="18" y="88" width="92" height="7" fill="${ink(WOODS.oak.base)}"/><rect x="25" y="80" width="29" height="8" rx="2" fill="${ink(P.sage)}"/><rect x="25" y="73" width="29" height="7" rx="2" fill="${ink(P.cream)}"/><rect x="68" y="78" width="29" height="10" rx="2" fill="${ink(P.peach)}"/>`;
    } else if (k === 1) {
      svg += `<rect x="14" y="14" width="100" height="92" rx="3" fill="${ink(P.navy, 0.92)}"/><path d="M64 13V25M52 25H76L82 32H46Z" fill="${ink(P.butter)}"/><ellipse cx="65" cy="104" rx="27" ry="6" fill="${ink(WOODS.oak.base)}"/><path d="M65 91V103" stroke="${ink(P.brass)}" stroke-width="3"/><circle cx="65" cy="39" r="7" fill="${ink(P.cream)}"/><path d="M57 49 48 57 53 65 56 60 57 72 43 94Q65 100 87 94L73 72 74 60 77 65 82 57 73 49 69 54 61 54Z" fill="${ink(P.blush)}" stroke="${ink(P.peach, 0.86)}" stroke-width="1.5"/><path d="M57 72H73" stroke="${ink(P.ivory)}" stroke-width="3"/><rect x="90" y="82" width="16" height="20" fill="${ink(P.sand)}"/><path d="M94 82V77Q98 72 102 77V82" fill="none" stroke="${ink(P.brass)}" stroke-width="2"/>`;
    } else if (k === 3) {
      svg += `<rect x="16" y="20" width="96" height="85" fill="${ink(P.navy, 0.92)}"/><path d="M25 39H103M29 39V103M99 39V103" fill="none" stroke="${ink(WOODS.oak.base)}" stroke-width="3"/>`;
      svg += shirt(48, 45, P.butter, 0.72) + shirt(81, 45, P.lilac, 0.72);
      svg += `<rect x="25" y="96" width="78" height="6" fill="${ink(WOODS.oak.base)}"/>`;
    }
    svg += `<path d="M18 16 64 16 22 99 18 99Z" fill="${ink(P.white)}" opacity="0.13"/><path d="M107 25 113 25 62 109 56 109Z" fill="${ink(P.ivory)}" opacity="0.2"/></g>`;
  }
  return drawing(svg + '</svg>', 256, 256);
}

async function signsAtlas() {
  const text = (x, y, value, size, c = P.ivory) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${ink(c)}">${value}</text>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${ink(P.ivory)}"/>
    <rect x="0" y="0" width="512" height="112" rx="8" fill="${ink(P.teal, 0.72)}"/>
    <rect x="5" y="5" width="502" height="102" rx="6" fill="none" stroke="${ink(P.sage)}" stroke-width="3"/>
    <path d="M38 26 17 40 26 59 38 51 38 86 75 86 75 51 87 59 96 40 75 26 65 33 48 33Z" fill="${ink(P.cream)}"/>
    ${text(301, 63, '동네 의류점', 56)}${text(301, 93, '일반 의류 · 매일 입는 옷', 19, P.cream)}
    <rect x="0" y="120" width="128" height="128" rx="7" fill="${ink(P.navy, 0.80)}"/>
    ${text(64, 151, '봄옷', 26)}${text(64, 179, '왔어요', 25, P.butter)}${text(64, 211, '편하게', 17)}${text(64, 234, '둘러보세요', 17)}
    <rect x="136" y="120" width="120" height="55" rx="6" fill="${ink(P.cream)}"/>
    ${text(196, 155, '영업중', 29, P.teal)}
    <rect x="264" y="120" width="112" height="55" rx="5" fill="${ink(P.navy)}"/>
    ${text(320, 158, '12-3', 31)}
    <rect x="384" y="120" width="120" height="55" rx="5" fill="${ink(P.cream)}"/>
    ${text(444, 155, '옷 수선', 25, P.navy)}
    <rect x="136" y="184" width="120" height="64" fill="${ink(P.sage)}"/>
    ${text(196, 209, '매일', 19, P.navy)}${text(196, 237, '10:00–20:00', 17, P.navy)}
    <rect x="264" y="184" width="112" height="64" fill="${ink(P.ivory)}"/>
    ${text(320, 222, '분리수거', 20, P.navy)}
    <rect x="384" y="184" width="120" height="64" fill="${ink(P.cream)}"/>
    ${text(444, 223, '관계자 출입', 17, P.navy)}
  </svg>`, 512, 256);
}

export default async function make(row) {
  const materials = [], textures = [];
  const color = (name, c, k = 1) => materials.push({ name, color: rgb(c, k) }) - 1;
  const tex = async (name, recipe) => { const index = textures.push(await recipe) - 1; return materials.push({ name, texture: index }) - 1; };
  const wall = await tex('Warm cream fine plaster', plasterTexture(P.cream, { size: 256 }));
  const stone = await tex('Speckled stone plinth and steps', concreteTexture(P.sand, { size: 128 }));
  const roof = await tex('Muted slate hip roof', roofTexture(P.navy.map(v => v * 1.10), { rows: 7, size: 256 }));
  const glass = await tex('Opaque reflected glass with clothing displays', glazingAtlas());
  const signs = await tex('Korean shop signboard and small notices', signsAtlas());
  const wood = await tex('Oak rail, bench and notice board', woodTexture('oak', { size: 128, marks: false }));
  const ivory = color('Ivory window joinery', P.ivory);
  const sage = color('Sage canopy fabric', P.sage);
  const teal = color('Teal entrance and sign edging', P.teal, 0.78);
  const navy = color('Slate flashing and recesses', P.navy, 0.79);
  const brass = color('Warm brass fittings', P.brass);
  const steel = color('Painted steel equipment', P.steel);
  const clay = color('Terracotta pots', P.clay);
  const leaf = color('Sage foliage', P.sage, 0.82);
  const leaf2 = color('Teal foliage', P.teal, 0.88);
  const soil = color('Potting soil', WOODS.walnut.base, 0.68);
  const light = color('Warm door and sign lights', P.butter);
  const shirts = [P.cream, P.blush, P.sky, P.butter].map((c, i) => color('Pastel garment ' + i, c));

  const sign = (x, y, z, w, h, rect, face = '+z') => atlas(signs, x, y, z, w, h, face, rect, 512, 256);
  const pane = (x, y, z, w, h, k, face = '+z') => atlas(glass, x, y, z, w, h, face, [(k % 2) * 128, Math.floor(k / 2) * 128, 128, 128], 256, 256);

  // The original body is set back beneath a deep front canopy: preserve that plan.
  box(stone, 0, 0.09, -0.315, 4.45, 0.18, 3.70, { uv: 1.2 });
  box(wall, 0, 1.405, -0.315, 4.30, 2.45, 3.55, { uv: 1.6, res: 0.75 });
  box(stone, 0, 0.255, -0.315, 4.34, 0.15, 3.59, { uv: 1.2 });
  for (const x of [-2.125, 2.125]) box(ivory, x, 1.45, 1.481, 0.075, 2.25, 0.055);
  box(ivory, 0, 2.575, -0.315, 4.41, 0.11, 3.68);
  box(navy, 0, 2.625, -0.315, 4.80, 0.09, 4.05);
  hipRoof(roof);
  roundedBox(navy, 0, 3.305, -0.315, 1.02, 0.05, 0.12, 0.02, soft);
  for (const sx of [-1, 1]) for (const z of [-2.315, 1.685]) {
    rod(navy, [sx * 2.372, 2.683, z], [sx * 0.45, 3.307, -0.315], 0.016);
  }
  // A rain gutter behind the roof, its downpipe, and a short vent on the rear slope.
  box(navy, 0, 2.60, -2.278, 4.70, 0.09, 0.105);
  cylinder(navy, 2.10, 1.40, -2.185, 0.036, 2.42, { seg: 8, res: 5 });
  rod(navy, [2.10, 2.60, -2.185], [2.10, 2.60, -2.275], 0.036);
  rod(navy, [2.10, 0.19, -2.185], [2.10, 0.13, -2.27], 0.036);
  for (const y of [0.48, 1.45, 2.35]) box(steel, 2.10, y, -2.152, 0.10, 0.04, 0.08);
  box(navy, 1.40, 2.975, -1.20, 0.31, 0.045, 0.31);
  cylinder(steel, 1.40, 3.09, -1.20, 0.09, 0.27, { seg: 10, res: 5 });
  cylinder(navy, 1.40, 3.235, -1.20, 0.145, 0.055, { seg: 10, res: 5 });

  // Two substantial display windows with cream frames, a high transom and sills.
  for (const [x, k] of [[-1.32, 0], [1.32, 1]]) {
    box(navy, x, 1.305, 1.483, 1.34, 1.50, 0.065);
    pane(x, 1.315, 1.524, 1.18, 1.33, k);
    for (const dx of [-0.64, 0.64]) box(ivory, x + dx, 1.305, 1.555, 0.065, 1.50, 0.10);
    for (const y of [0.59, 2.02]) box(ivory, x, y, 1.555, 1.34, 0.065, 0.10);
    box(ivory, x - 0.32, 1.305, 1.567, 0.036, 1.37, 0.035);
    box(ivory, x, 1.78, 1.568, 1.22, 0.036, 0.035);
    roundedBox(stone, x, 0.555, 1.555, 1.45, 0.085, 0.28, 0.018, soft);
    box(teal, x, 0.385, 1.491, 1.21, 0.18, 0.038);
  }

  // A shallow central vestibule brings the working door to the catalog entrance.
  const doorZ = row.entrance.z;
  box(stone, 0, 0.04, 1.94, 1.20, 0.08, 0.80);
  roundedBox(stone, 0, 0.105, 1.91, 1.05, 0.07, 0.74, 0.012, soft);
  for (const sx of [-1, 1]) {
    box(wall, sx * 0.46, 1.14, 1.77, 0.075, 2.00, 0.64);
    box(teal, sx * 0.46, 1.14, doorZ - 0.015, 0.085, 2.00, 0.11);
  }
  box(teal, 0, 2.11, doorZ - 0.015, 1.00, 0.09, 0.11);
  box(teal, 0, 1.135, doorZ - 0.046, 0.84, 1.92, 0.07);
  pane(0, 1.335, doorZ + 0.003, 0.68, 1.33, 2);
  box(ivory, 0, 0.625, doorZ + 0.006, 0.71, 0.045, 0.035);
  box(teal, 0, 0.385, doorZ + 0.006, 0.74, 0.43, 0.035);
  box(brass, 0.245, 1.105, doorZ + 0.052, 0.032, 0.35, 0.028);
  for (const y of [0.96, 1.25]) box(brass, 0.245, y, doorZ + 0.027, 0.032, 0.026, 0.065);
  box(stone, 0, 0.16, doorZ, 0.92, 0.04, 0.13);
  sign(-0.05, 1.52, doorZ + 0.009, 0.35, 0.16, [136, 120, 120, 55]);
  sign(-0.05, 0.89, doorZ + 0.010, 0.31, 0.16, [136, 184, 120, 64]);
  // A compact porch light and the street number live beside, not over, the handle.
  box(teal, 0.61, 2.015, 1.51, 0.13, 0.25, 0.12);
  roundedBox(light, 0.61, 2.02, 1.585, 0.09, 0.16, 0.06, 0.018, soft);
  box(navy, 0.61, 2.125, 1.585, 0.16, 0.045, 0.13);
  box(teal, 0.63, 1.72, 1.491, 0.29, 0.155, 0.075);
  sign(0.63, 1.72, 1.530, 0.27, 0.135, [264, 120, 112, 55]);

  // Sage and ivory striped canvas, a clean valance and visible wall-mounted arms.
  const awningY = 2.235, awningZ = 1.875, awningDepth = 0.90, stripes = 10;
  for (let i = 0; i < stripes; i++) {
    const p = box(i % 2 ? ivory : sage, -2.25 + (i + 0.5) * 4.5 / stripes, awningY, awningZ, 4.5 / stripes, 0.045, awningDepth);
    transform(p, { rotX: 8, about: [0, awningY, awningZ] });
    roundedBox(i % 2 ? ivory : sage, -2.25 + (i + 0.5) * 4.5 / stripes, 2.135, 2.309, 4.5 / stripes, 0.13, 0.045, 0.012, soft);
  }
  box(teal, 0, 2.215, 1.461, 4.51, 0.12, 0.13);
  for (const x of [-1.97, 0.66, 1.97]) {
    rod(teal, [x, 1.97, 1.49], [x, 2.18, 2.20], 0.018);
  }
  for (const x of [-0.90, 0.90]) box(teal, x, 2.40, 1.87, 0.055, 0.35, 0.08);
  roundedBox(teal, 0, 2.645, 1.925, 2.71, 0.66, 0.105, 0.035, soft);
  sign(0, 2.645, 1.981, 2.60, 0.57, [0, 0, 512, 112]);
  for (const x of [-0.98, 0.98]) {
    box(navy, x, 2.98, 1.98, 0.035, 0.08, 0.16);
    box(ivory, x, 2.95, 2.06, 0.22, 0.055, 0.13);
    box(light, x, 2.919, 2.06, 0.15, 0.008, 0.09);
  }

  // Original street rail, now planted firmly on feet, with four pastel garments.
  const rackX = -1.40, rackZ = 2.045;
  for (const x of [rackX - 0.56, rackX + 0.56]) {
    box(navy, x, 0.035, rackZ, 0.15, 0.07, 0.35);
    // Posts meet the rubber feet exactly; the original pass left a small visible gap.
    cylinder(brass, x, 0.795, rackZ, 0.018, 1.45, { seg: 8, res: 5 });
  }
  rod(brass, [rackX - 0.60, 1.52, rackZ], [rackX + 0.60, 1.52, rackZ], 0.022);
  for (let i = 0; i < 4; i++) {
    const x = rackX - 0.405 + i * 0.27, m = shirts[i];
    rod(wood, [x, 1.505, rackZ], [x - 0.10, 1.375, rackZ], 0.009);
    rod(wood, [x, 1.505, rackZ], [x + 0.10, 1.375, rackZ], 0.009);
    box(m, x, 1.115, rackZ, 0.185, 0.47, 0.047);
    for (const s of [-1, 1]) {
      const sleeve = box(m, x + s * 0.12, 1.305, rackZ, 0.105, 0.16, 0.047);
      transform(sleeve, { rotZ: s * 27, about: [x + s * 0.12, 1.305, rackZ] });
    }
    box(ivory, x, 1.352, rackZ + 0.027, 0.07, 0.028, 0.01);
    box(ivory, x + 0.045, 1.16, rackZ + 0.029, 0.027, 0.043, 0.008);
  }

  // Low oak waiting bench and an A-board occupy the right side of the forecourt.
  for (const x of [0.87, 1.47]) for (const z of [1.735, 1.915]) box(teal, x, 0.20, z, 0.045, 0.40, 0.045);
  for (let i = 0; i < 3; i++) roundedBox(wood, 1.17, 0.425, 1.715 + i * 0.095, 0.82, 0.055, 0.08, 0.012, soft);
  for (const x of [1.65, 2.05]) {
    rod(wood, [x, 0.025, 1.91], [x, 0.77, 2.085], 0.023);
    rod(wood, [x, 0.025, 2.26], [x, 0.77, 2.085], 0.023);
    for (const z of [1.91, 2.26]) box(navy, x, 0.016, z, 0.065, 0.032, 0.070);
  }
  const board = roundedBox(wood, 1.85, 0.47, 2.15, 0.49, 0.62, 0.055, 0.018, soft);
  const notice = sign(1.85, 0.47, 2.181, 0.415, 0.53, [0, 120, 128, 128]);
  for (const p of [board, notice]) transform(p, { rotX: -12, about: [1.85, 0.47, 2.15] });
  rod(brass, [1.62, 0.78, 2.085], [2.08, 0.78, 2.085], 0.012);

  function planter(x, z, r, h, flowers = false) {
    cylinder(clay, x, h / 2, z, r, h, { seg: 10, res: 5 });
    cylinder(clay, x, h - 0.02, z, r + 0.025, 0.065, { seg: 10, res: 5 });
    cylinder(soil, x, h + 0.015, z, r - 0.018, 0.012, { seg: 10, res: 5 });
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      const lx = x + Math.cos(a) * r * 0.55, lz = z + Math.sin(a) * r * 0.55;
      rod(leaf2, [x, h, z], [lx, h + 0.33, lz], 0.009);
      const p = roundedBox(i % 2 ? leaf : leaf2, lx, h + 0.24, lz, r * 0.65, 0.28, 0.055, 0.023, soft);
      transform(p, { rotY: -a * 180 / Math.PI, rotZ: 20 * Math.cos(a), about: [lx, h + 0.24, lz] });
      if (flowers && i % 2 === 0) roundedBox(shirts[1], lx, h + 0.38, lz, 0.09, 0.07, 0.085, 0.027, soft);
    }
  }
  planter(2.08, 1.48, 0.15, 0.27, true);

  // Keep the pair of original right-side windows; add a smaller tailoring window.
  for (const [z, k] of [[0.47, 3], [-1.27, 2]]) {
    box(navy, 2.175, 1.36, z, 0.07, 1.22, 0.92);
    pane(2.218, 1.36, z, 0.78, 1.08, k, '+x');
    for (const dz of [-0.445, 0.445]) box(ivory, 2.245, 1.36, z + dz, 0.08, 1.22, 0.06);
    for (const y of [0.78, 1.94]) box(ivory, 2.245, y, z, 0.08, 0.06, 0.92);
    box(ivory, 2.255, 1.36, z, 0.05, 1.10, 0.035);
    box(ivory, 2.255, 1.37, z, 0.05, 0.035, 0.81);
    roundedBox(stone, 2.25, 0.735, z, 0.24, 0.08, 1.02, 0.012, soft);
  }
  box(ivory, 2.179, 2.20, 0.47, 0.06, 0.22, 0.65);
  sign(2.215, 2.20, 0.47, 0.61, 0.19, [384, 120, 120, 55], '+x');

  // Rear staff door, a small transom, AC on brackets, pipework and recycling bin.
  const rearZ = -2.09, rearX = -1.24;
  box(stone, rearX, 0.07, -2.205, 0.97, 0.14, 0.26);
  box(ivory, rearX, 1.12, rearZ - 0.025, 0.96, 1.98, 0.07);
  box(teal, rearX, 1.10, rearZ - 0.07, 0.80, 1.88, 0.065);
  pane(rearX, 1.60, rearZ - 0.107, 0.61, 0.60, 2, '-z');
  for (const x of [rearX - 0.20, rearX, rearX + 0.20]) box(brass, x, 0.73, rearZ - 0.109, 0.018, 0.90, 0.013);
  box(brass, rearX - 0.24, 1.02, rearZ - 0.15, 0.035, 0.26, 0.04);
  for (const y of [0.92, 1.12]) box(brass, rearX - 0.24, y, rearZ - 0.13, 0.028, 0.028, 0.055);
  sign(rearX, 1.23, rearZ - 0.109, 0.55, 0.12, [384, 184, 120, 64], '-z');
  box(navy, 0.03, 1.85, rearZ - 0.023, 0.93, 0.63, 0.06);
  pane(0.03, 1.85, rearZ - 0.060, 0.81, 0.50, 2, '-z');
  for (const x of [-0.405, 0.465]) box(ivory, x, 1.85, rearZ - 0.075, 0.06, 0.63, 0.09);
  for (const y of [1.56, 2.14]) box(ivory, 0.03, y, rearZ - 0.075, 0.93, 0.06, 0.09);
  box(ivory, 0.03, 1.85, rearZ - 0.085, 0.035, 0.52, 0.035);
  box(stone, 0.03, 1.51, rearZ - 0.075, 1.02, 0.065, 0.20);

  roundedBox(ivory, 1.27, 1.00, -2.195, 0.82, 0.55, 0.22, 0.025, soft);
  for (const x of [0.96, 1.58]) {
    box(steel, x, 0.69, -2.185, 0.055, 0.07, 0.25);
    box(steel, x, 0.78, -2.105, 0.055, 0.22, 0.045);
  }
  cylinder(navy, 1.15, 1.01, -2.312, 0.205, 0.012, { axis: 'z', seg: 12, res: 5 });
  for (let i = 0; i < 3; i++) {
    const p = box(steel, 1.15, 1.01, -2.322, 0.055, 0.29, 0.008);
    transform(p, { rotZ: i * 60 + 15, about: [1.15, 1.01, -2.322] });
  }
  for (let i = 0; i < 5; i++) box(ivory, 1.15, 0.87 + i * 0.07, -2.330, 0.34, 0.012, 0.009);
  for (let i = 0; i < 6; i++) box(navy, 1.54, 0.86 + i * 0.05, -2.309, 0.15, 0.015, 0.012);
  rod(steel, [1.69, 0.93, -2.14], [1.88, 0.93, -2.14], 0.023);
  rod(steel, [1.88, 0.93, -2.14], [1.88, 0.32, -2.14], 0.023);
  roundedBox(steel, 0.68, 0.72, -2.15, 0.22, 0.31, 0.11, 0.018, soft);
  box(navy, 0.68, 0.79, -2.211, 0.14, 0.10, 0.012);
  rod(steel, [0.68, 0.88, -2.119], [0.68, 1.42, -2.119], 0.014);
  roundedBox(teal, 0.01, 0.235, -2.18, 0.34, 0.47, 0.27, 0.025, soft);
  roundedBox(sage, 0.01, 0.49, -2.18, 0.38, 0.055, 0.30, 0.016, soft);
  box(navy, 0.01, 0.526, -2.18, 0.11, 0.023, 0.035);
  sign(0.01, 0.29, -2.319, 0.27, 0.14, [264, 184, 112, 64], '-z');

  return { materials, textures, bake: { rays: 48, far: 0.9, strength: 0.45 } };
}

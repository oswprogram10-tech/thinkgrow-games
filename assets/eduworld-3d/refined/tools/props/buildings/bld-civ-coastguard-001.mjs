// 해양경찰·해안경비대 인명구조 기지: a compact coastal station with its original
// square rescue-house massing, orange safety bands and rooftop lighthouse lookout.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, roofTexture, concreteTexture, glassTexture, drawing } from '../../style.mjs';

const linear = (rgb) => [...rgb.map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, k) => a.map((v) => v * k);
const rgb = (a) => `rgb(${a.map(Math.round).join(',')})`;
const C = {
  coast: mix(P.teal, P.navy, 0.28), coral: mix(P.clay, P.peach, 0.28),
  deep: shade(P.navy, 0.81), leaf: shade(P.sage, 0.76),
  soil: shade(WOODS.walnut.base, 0.62),
};
const M = { wall: 0, roof: 1, stone: 2, glass: 3, print: 4, coast: 5, coral: 6, ivory: 7, steel: 8, dark: 9, gold: 10, leaf: 11, wood: 12, sky: 13, soil: 14, red: 15 };
const SOFT = { seg: 1, res: 0.75 };
const ATLAS = { sign: [0, 0, 360, 82], mark: [368, 0, 72, 72], number: [448, 0, 64, 38], notice: [0, 88, 128, 112], door: [136, 88, 128, 56], service: [272, 88, 96, 80], fan: [376, 88, 64, 64], buoy: [440, 88, 72, 72], plate: [136, 152, 128, 96], radio: [272, 176, 96, 72], hours: [376, 160, 136, 88] };

function print(name, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, a, b] = ATLAS[name];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + n * b : u + n * a) / (i % 2 ? 256 : 512));
  return p;
}

function face(facing, plane) {
  const isX = facing.endsWith('x'), side = facing.startsWith('-') ? -1 : 1;
  const point = (u, y, out = 0) => isX ? [plane + side * out, y, -side * u] : [side * u, y, plane + side * out];
  return {
    box(mat, u, y, out, w, h, d) { const p = point(u, y, out); return box(mat, ...p, ...(isX ? [d, h, w] : [w, h, d])); },
    glass(u, y, out, w, h) { return decal(M.glass, ...point(u, y, out), w, h, facing); },
    print(name, u, y, out, w, h) { return print(name, ...point(u, y, out), w, h, facing); },
  };
}

function windowAt(f, u, y, w = 0.9, h = 0.96) {
  f.box(M.dark, u, y, 0.018, w + 0.08, h + 0.08, 0.045);
  f.box(M.coast, u, y, 0.046, w + 0.015, h + 0.015, 0.055);
  f.glass(u, y, 0.078, w - 0.105, h - 0.105);
  f.box(M.ivory, u - w / 2 + 0.05, y, 0.086, 0.045, h - 0.02, 0.028);
  f.box(M.ivory, u + w / 2 - 0.05, y, 0.086, 0.045, h - 0.02, 0.028);
  f.box(M.ivory, u, y, 0.087, 0.035, h - 0.09, 0.03);
  f.box(M.ivory, u, y - 0.08, 0.088, w - 0.07, 0.035, 0.03);
  f.box(M.ivory, u, y + h / 2 + 0.04, 0.05, w + 0.10, 0.055, 0.09);
  f.box(M.stone, u, y - h / 2 - 0.075, 0.055, w + 0.18, 0.09, 0.19);
}

function planter(x, z, flowering = false) {
  roundedBox(M.stone, x, 0.30, z, 0.42, 0.30, 0.38, 0.045, SOFT);
  box(M.dark, x, 0.455, z, 0.34, 0.022, 0.30);
  for (const [dx, dz, h] of [[-0.08, -0.03, 0.38], [0.08, 0.02, 0.46], [0, 0.08, 0.32]]) {
    const cy = 0.46 + h / 2, leaf = cylinder(M.leaf, x + dx, cy, z + dz, 0.105, h, { seg: 7, res: 2 });
    transform(leaf, { rotZ: dx < 0 ? 12 : -12, about: [x + dx, cy, z + dz] });
  }
  if (flowering) for (const [dx, mat] of [[-0.10, M.gold], [0.10, M.coral]]) cylinder(mat, x + dx, 0.89, z + 0.02, 0.055, 0.04, { seg: 7, res: 2 });
}

function lifebuoy(x, y, z) {
  // Eight short tangential blocks make a dimensional square-round rescue ring, held on a wall bracket.
  const r = 0.29;
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, px = x + Math.sin(a) * r, py = y + Math.cos(a) * r;
    const p = box(i % 2 ? M.ivory : M.coral, px, py, z, 0.235, 0.135, 0.095);
    transform(p, { rotZ: -a * 180 / Math.PI, about: [px, py, z] });
  }
  box(M.steel, x, y - 0.34, z - 0.025, 0.28, 0.035, 0.15);
  print('buoy', x, y, z + 0.052, 0.39, 0.39);
}

function bin(x, z, mat, label) {
  roundedBox(mat, x, 0.48, z, 0.34, 0.62, 0.35, 0.035, SOFT);
  box(M.dark, x, 0.80, z, 0.38, 0.065, 0.38);
  box(M.dark, x, 0.84, z, 0.18, 0.012, 0.12);
  print(label, x, 0.48, z + 0.179, 0.24, 0.30);
}

function bench(x, z) {
  for (const yy of [0.48, 0.58, 0.72, 0.84]) box(M.wood, x, yy, z, 1.06, yy < 0.65 ? 0.055 : 0.075, yy < 0.65 ? 0.31 : 0.055);
  for (const dx of [-0.43, 0.43]) {
    box(M.dark, x + dx, 0.31, z, 0.055, 0.36, 0.25);
    box(M.dark, x + dx, 0.66, z - 0.12, 0.045, 0.57, 0.045);
  }
}

export default async function make(row) {
  if (Math.abs(row.entrance.x) > 0.001 || row.entrance.nz !== 1) throw new Error('Expected a centred +z entrance.');

  // Exact catalog footprint, with a low pale-stone apron and a dark kerb line.
  roundedBox(M.stone, 0, 0.07, 0, row.w, 0.14, row.d, 0.035, { seg: 1, res: 0.85 });
  box(M.ivory, 0, 0.145, 0, row.w - 0.12, 0.018, row.d - 0.12);
  box(M.coast, 0, 0.16, 0, row.w - 0.24, 0.018, row.d - 0.24);

  // Preserve the original single-storey square base, broad flat navy roof and orange rescue stripe.
  roundedBox(M.wall, 0, 1.69, -0.18, 4.26, 2.76, 3.66, 0.07, { seg: 1, res: 0.85, uv: 1.25 });
  box(M.stone, 0, 0.31, -0.18, 4.32, 0.30, 3.72);
  box(M.ivory, 0, 0.49, -0.18, 4.30, 0.055, 3.70);
  box(M.coral, 0, 2.91, -0.18, 4.42, 0.22, 3.82);
  box(M.ivory, 0, 3.04, -0.18, 4.49, 0.055, 3.89);
  roundedBox(M.roof, 0, 3.19, -0.16, 4.66, 0.25, 4.22, 0.045, { seg: 1, res: 0.9, uv: 1.4 });
  box(M.coast, 0, 3.335, -0.16, 4.58, 0.045, 4.14);

  // Tiny ocean-blue entrance porch with actual threshold, paired shallow steps, door and fabric awning.
  box(M.wall, 0, 1.35, 1.88, 1.39, 2.34, 0.72);
  box(M.stone, 0, 0.18, 2.02, 1.55, 0.08, 0.48);
  roundedBox(M.stone, 0, 0.115, 2.145, 1.34, 0.15, 0.23, 0.025, { seg: 1, res: 0.8 });
  box(M.ivory, 0, 0.205, 1.94, 1.22, 0.045, 0.38);
  box(M.coast, 0, 1.235, 2.207, 1.08, 2.03, 0.08);
  box(M.ivory, 0, 1.24, 2.252, 0.94, 1.94, 0.025);
  decal(M.glass, 0, 1.34, 2.269, 0.78, 1.58, '+z');
  box(M.coast, 0, 1.34, 2.274, 0.038, 1.58, 0.018);
  box(M.coast, 0, 0.53, 2.274, 0.79, 0.055, 0.018);
  box(M.steel, 0, 0.35, 2.274, 0.78, 0.19, 0.018);
  box(M.gold, 0.27, 1.22, 2.275, 0.025, 0.24, 0.018);
  print('door', -0.12, 1.82, 2.278, 0.34, 0.16);
  // Striped rescue-blue awning, tucked below the nameboard.
  for (let i = 0; i < 9; i++) {
    const x = -0.72 + i * 0.18, mat = i % 2 ? M.ivory : M.coast;
    box(mat, x, 2.38, 1.92, 0.18, 0.055, 0.62);
    box(mat, x, 2.29, 2.215, 0.18, 0.14, 0.045);
  }
  box(M.ivory, -0.65, 2.10, 1.68, 0.055, 0.08, 0.13);
  box(M.gold, -0.65, 2.10, 1.75, 0.09, 0.12, 0.08);
  box(M.ivory, -0.65, 2.10, 1.80, 0.13, 0.035, 0.09);

  // Front windows and the broad Korean station sign above the porch.
  const front = face('+z', 1.65), back = face('-z', -2.01), left = face('-x', -2.13), right = face('+x', 2.13);
  windowAt(front, -1.32, 1.39, 0.91, 1.04);
  windowAt(front, 1.16, 1.39, 0.82, 1.04);
  for (const z of [-1.12, 0.48]) windowAt(right, z, 1.48, 0.94, 1.03);
  for (const z of [-1.22, 0.58]) windowAt(left, z, 1.48, 0.89, 0.98);
  windowAt(back, -0.82, 1.43, 0.92, 1.0);
  windowAt(back, 0.84, 1.43, 0.92, 1.0);
  // Secondary rear service door with a small landing and a radio-room placard.
  box(M.coast, 0, 1.12, -2.035, 0.91, 1.84, 0.075);
  decal(M.glass, 0, 1.26, -2.076, 0.67, 1.34, '-z');
  box(M.gold, 0.22, 1.13, -2.081, 0.025, 0.22, 0.018);
  print('radio', 0, 2.08, -2.08, 0.60, 0.30, '-z');
  box(M.stone, 0, 0.17, -2.12, 1.08, 0.10, 0.27);

  // Mounted signboard has two return brackets, so it reads as a real fascia, not a floating decal.
  for (const x of [-1.26, 1.26]) box(M.steel, x, 2.73, 1.94, 0.09, 0.11, 0.58);
  roundedBox(M.coast, 0, 2.74, 2.225, 2.88, 0.50, 0.085, 0.035, { seg: 1, res: 0.7 });
  print('sign', 0, 2.74, 2.271, 2.76, 0.40);
  box(M.coast, -1.91, 2.24, 1.70, 0.48, 0.31, 0.07);
  print('number', -1.91, 2.24, 1.741, 0.40, 0.24);
  box(M.ivory, 1.96, 2.16, 1.70, 0.48, 0.34, 0.07);
  print('notice', 1.96, 2.16, 1.741, 0.40, 0.29);
  lifebuoy(1.98, 1.22, 1.77);

  // Back and sides stay useful: salt-resistant sills, gutters, straps and downpipes.
  for (const x of [-2.17, 2.17]) box(M.coast, x, 3.35, -0.16, 0.12, 0.12, 4.02);
  for (const [x, z] of [[-2.17, 1.49], [2.17, -1.70], [-2.17, -1.75]]) {
    cylinder(M.coast, x, 1.77, z, 0.036, 2.98, { seg: 8, res: 4 });
    for (const y of [0.50, 1.70, 2.88]) box(M.steel, x, y, z, 0.085, 0.035, 0.085);
    box(M.coast, x, 0.28, z + (z > 0 ? 0.07 : -0.07), 0.10, 0.13, 0.13);
  }
  // An attached outdoor AC unit with a visible fan grille and proper wall brackets.
  roundedBox(M.ivory, 2.29, 1.25, -0.48, 0.31, 0.58, 0.83, 0.035, SOFT);
  print('fan', 2.452, 1.25, -0.48, 0.53, 0.49, '+x');
  for (const z of [-0.78, -0.18]) box(M.steel, 2.24, 0.91, z, 0.28, 0.055, 0.055);
  box(M.steel, 2.30, 0.86, -0.48, 0.27, 0.04, 0.76);

  // Original lookout/beacon silhouette: broad orange roof plinth, white tower, glazed lantern and mast.
  box(M.coral, 0.24, 3.51, -0.38, 1.88, 0.32, 1.48);
  box(M.coast, 0.24, 3.70, -0.38, 1.67, 0.09, 1.28);
  cylinder(M.ivory, 0.24, 4.16, -0.38, 0.56, 0.92, { seg: 10, res: 0.18 });
  cylinder(M.coral, 0.24, 3.88, -0.38, 0.58, 0.14, { seg: 10, res: 0.08 });
  // Octagonal control-room panes, held between chunky painted sill and lintel rings.
  cylinder(M.coast, 0.24, 4.77, -0.38, 0.57, 0.66, { seg: 10, res: 0.12 });
  cylinder(M.sky, 0.24, 4.77, -0.38, 0.535, 0.56, { seg: 10, res: 0.12 });
  cylinder(M.ivory, 0.24, 5.13, -0.38, 0.63, 0.10, { seg: 10, res: 0.08 });
  cylinder(M.coral, 0.24, 5.22, -0.38, 0.70, 0.12, { seg: 10, res: 0.08 });
  box(M.ivory, 0.24, 5.31, -0.38, 1.52, 0.10, 1.44);
  box(M.coast, 0.24, 5.38, -0.38, 0.88, 0.10, 0.86);
  box(M.ivory, 0.24, 5.47, -0.38, 0.38, 0.12, 0.38);
  cylinder(M.steel, 0.24, 5.66, -0.38, 0.035, 0.34, { seg: 8, res: 0.1 });
  cylinder(M.coral, 0.24, 5.82, -0.38, 0.075, 0.12, { seg: 8, res: 0.04 });
  // Short galvanized safety rail around the beacon service deck; posts begin on the roof slab.
  for (const [x, z] of [[-0.98, -1.12], [1.46, -1.12], [-0.98, 0.53], [1.46, 0.53]]) {
    cylinder(M.steel, x, 3.57, z, 0.025, 0.42, { seg: 8, res: 0.1 });
    box(M.ivory, x, 3.79, z, 0.06, 0.035, 0.06);
  }
  box(M.steel, 0.24, 3.77, -1.12, 2.48, 0.035, 0.035);
  box(M.steel, -0.98, 3.77, -0.30, 0.035, 0.035, 1.65);
  box(M.steel, 1.46, 3.77, -0.30, 0.035, 0.035, 1.65);
  // A short lighthouse cap and glazed door bands on the tower's visible faces.
  for (const a of [0, 90, 180, 270]) {
    const rad = (a * Math.PI) / 180, x = 0.24 + Math.sin(rad) * 0.552, z = -0.38 + Math.cos(rad) * 0.552;
    box(M.ivory, x, 4.77, z, 0.045, 0.59, 0.045);
  }

  // Rooftop vents are planted on the deck with collars; small marine vents echo the original beacon fittings.
  for (const [x, z, h] of [[-1.55, -1.48, 0.42], [1.56, -1.53, 0.32]]) {
    box(M.steel, x, 3.48, z, 0.37, 0.14, 0.34);
    cylinder(M.coast, x, 3.62 + h / 2, z, 0.095, h, { seg: 8, res: 0.1 });
    box(M.ivory, x, 3.62 + h, z, 0.24, 0.055, 0.24);
  }
  // Compact water tank behind the lantern, strapped to the roof and kept below the roofline of the mast.
  roundedBox(M.ivory, -1.62, 3.69, -0.16, 0.66, 0.58, 0.64, 0.08, SOFT);
  box(M.coast, -1.62, 3.98, -0.16, 0.68, 0.06, 0.66);
  for (const y of [3.54, 3.84]) box(M.steel, -1.62, y, -0.16, 0.70, 0.035, 0.68);

  // Rescue-ready street edge: leafy pots, two sorted bins and a quiet rear waiting bench.
  planter(2.19, 1.98, true);
  bin(-2.17, 1.98, M.coast, 'service');
  bench(0.15, -2.12);
  // Pair of low safety bollards beside the public threshold, grounded in the stone landing.
  for (const x of [-0.78, 0.78]) {
    cylinder(M.coral, x, 0.42, 2.08, 0.095, 0.52, { seg: 8, res: 0.1 });
    cylinder(M.ivory, x, 0.69, 2.08, 0.105, 0.055, { seg: 8, res: 0.05 });
  }
  // Small ladder rungs on the back face reach the roof's service hatch.
  for (let y = 0.40; y <= 2.55; y += 0.34) box(M.steel, 1.68, y, -2.055, 0.44, 0.035, 0.035);
  for (const x of [1.49, 1.87]) cylinder(M.coast, x, 1.50, -2.06, 0.025, 2.25, { seg: 8, res: 0.1 });

  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Coastguard station exceeds the town budget: ${points} points`);

  const baseGlass = await glassTexture({ tint: mix(P.sky, P.teal, 0.23), curtain: P.ivory, seed: 1181, size: 128 });
  const rooms = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <image href="data:${baseGlass.mime};base64,${baseGlass.data.toString('base64')}" width="256" height="256"/>
    <path d="M24 33H230V184H24Z" fill="${rgb(P.cream)}" opacity=".22"/>
    <path d="M34 171H220V188H34Z" fill="${rgb(P.navy)}" opacity=".72"/><path d="M48 188V225M207 188V225" stroke="${rgb(P.navy)}" stroke-width="7"/>
    <rect x="42" y="79" width="42" height="74" rx="5" fill="${rgb(C.coral)}"/><path d="M49 91H77M49 104H77" stroke="${rgb(P.ivory)}" stroke-width="6"/>
    <rect x="91" y="93" width="126" height="9" fill="${rgb(P.sand)}"/><rect x="91" y="129" width="126" height="9" fill="${rgb(P.sand)}"/>
    <path d="M100 92V63H157V92M163 128V105H210V128" fill="none" stroke="${rgb(P.navy)}" stroke-width="7"/>
    <circle cx="179" cy="63" r="21" fill="${rgb(P.ivory)}" stroke="${rgb(C.coral)}" stroke-width="7"/><circle cx="179" cy="63" r="7" fill="${rgb(P.sky)}"/>
    <path d="M31 22L204 22L33 151Z" fill="${rgb(P.ivory)}" opacity=".16"/>
  </svg>`, 256, 256);
  const ink = rgb(C.deep), paper = rgb(P.ivory), coast = rgb(C.coast), coral = rgb(C.coral), gold = rgb(P.brass);
  const centered = (x, y, size, text, fill = ink) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="bold" fill="${fill}">${text}</text>`;
  const signPanel = `<rect x="4" y="4" width="352" height="74" rx="9" fill="${coast}" stroke="${gold}" stroke-width="4"/>${centered(180, 37, 26, '해양경찰 · 해안경비대', paper)}${centered(180, 66, 19, '인명구조 기지  ·  119 구조대', paper)}`;
  const atlas = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" font-family="WenQuanYi Zen Hei">
    <rect width="512" height="256" fill="${paper}"/>
    <svg x="0" y="0" width="360" height="82">${signPanel}</svg>
    <svg x="368" y="0" width="72" height="72"><circle cx="36" cy="36" r="29" fill="${paper}" stroke="${coral}" stroke-width="11"/><circle cx="36" cy="36" r="13" fill="${coast}"/><path d="M36 7V18M65 36H54M36 65V54M7 36H18" stroke="${paper}" stroke-width="5"/></svg>
    <svg x="448" y="0" width="64" height="38"><rect x="2" y="2" width="60" height="34" rx="4" fill="${ink}"/>${centered(32, 27, 20, '12-3', paper)}</svg>
    <svg x="0" y="88" width="128" height="112"><rect x="3" y="3" width="122" height="106" rx="7" fill="${paper}" stroke="${coral}" stroke-width="5"/>${centered(64, 27, 18, '해상 안전', coast)}<path d="M18 47Q47 34 67 50T110 48V78H18Z" fill="${coast}"/><path d="M18 65Q47 52 67 68T110 66" fill="none" stroke="${paper}" stroke-width="5"/>${centered(64, 99, 16, '구조 장비 안내', ink)}</svg>
    <svg x="136" y="88" width="128" height="56"><rect x="2" y="2" width="124" height="52" rx="4" fill="${paper}" stroke="${coral}" stroke-width="4"/>${centered(64, 24, 17, '구조대 출입구', coast)}${centered(64, 45, 13, '당기세요  ·  VHF 16', ink)}</svg>
    <svg x="272" y="88" width="96" height="80"><rect x="5" y="5" width="86" height="70" rx="5" fill="${paper}" stroke="${coast}" stroke-width="4"/>${centered(48, 31, 18, '구명조끼', coral)}${centered(48, 57, 16, '구조 장비', ink)}</svg>
    <svg x="376" y="88" width="64" height="64"><circle cx="32" cy="32" r="25" fill="${paper}" stroke="${ink}" stroke-width="4"/><circle cx="32" cy="32" r="18" fill="none" stroke="${coast}" stroke-width="3"/>${[0,45,90,135].map(a=>`<path d="M32 13V51" stroke="${coral}" stroke-width="2" transform="rotate(${a} 32 32)"/>`).join('')}<circle cx="32" cy="32" r="4" fill="${ink}"/></svg>
    <svg x="440" y="88" width="72" height="72"><circle cx="36" cy="36" r="30" fill="${paper}" stroke="${coral}" stroke-width="9"/><circle cx="36" cy="36" r="14" fill="${coast}"/><path d="M36 7V20M65 36H52M36 65V52M7 36H20" stroke="${paper}" stroke-width="5"/></svg>
    <svg x="136" y="152" width="128" height="96"><rect x="4" y="4" width="120" height="88" rx="6" fill="${paper}" stroke="${coast}" stroke-width="4"/>${centered(64, 32, 18, '분리수거', coast)}<path d="M26 46H102M26 58H94" stroke="${ink}" stroke-width="4"/><path d="M36 65L41 84H85L90 65" fill="none" stroke="${coral}" stroke-width="4"/></svg>
    <svg x="272" y="176" width="96" height="72"><rect x="4" y="4" width="88" height="64" rx="5" fill="${coast}"/>${centered(48, 30, 22, 'VHF', paper)}${centered(48, 55, 18, 'CH 16', paper)}</svg>
    <svg x="376" y="160" width="136" height="88"><rect x="3" y="3" width="130" height="82" rx="5" fill="${paper}" stroke="${coral}" stroke-width="4"/>${centered(68, 31, 18, '구조 장비', coast)}${centered(68, 57, 15, '정리함', ink)}<path d="M23 67H113" stroke="${coast}" stroke-width="4"/></svg>
  </svg>`, 512, 256);

  return {
    materials: [
      { name: 'Warm salt-air plaster', texture: 0 }, { name: 'Deep harbour slate roof', texture: 1 },
      { name: 'Pale concrete and stone', texture: 2 }, { name: 'Opaque rescue-room windows', texture: 3 },
      { name: 'Korean station and safety signs', texture: 4 },
      ...[
        ['Harbour blue trim', C.coast], ['Signal coral', C.coral], ['Warm white frames', P.ivory],
        ['Brushed metal fittings', P.steel], ['Charcoal rubber', P.charcoal], ['Brass details', P.brass],
        ['Coastal planting', C.leaf], ['Oak bench', WOODS.oak.base], ['Sea-glass blue', P.sky],
        ['Potting soil', C.soil], ['Emergency red', P.blush],
      ].map(([name, color]) => ({ name, color: linear(color) })),
    ],
    textures: [
      await plasterTexture(P.cream, { seed: 1183, size: 256 }),
      await roofTexture(C.deep, { rows: 8, seed: 1187, size: 256 }),
      await concreteTexture(P.steel, { joint: 0.55, seed: 1189, size: 128 }),
      rooms,
      atlas,
    ],
    bake: { rays: 48, far: 1.2, strength: 0.42 },
  };
}

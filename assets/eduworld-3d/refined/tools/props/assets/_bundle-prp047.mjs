// Shared construction for the two sloping displays and three six-tier document sorters.
// All external extrema are provided by the original-sized top, base and inset feet.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, woodTexture, paintTexture, metalTexture } from '../../style.mjs';
import { libraryAtlas, paperTexture } from './_bundle-prp047-art.mjs';

const M = { wood: 0, edge: 1, accent: 2, brass: 3, paper: 4, art: 5, rubber: 6, ink: 7, mint: 8, sky: 9, peach: 10, butter: 11, lilac: 12, teal: 13, clay: 14 };
const opts = { seg: 1, res: 2, uv: .6 };
const soft = (m, x, y, z, w, h, d, r = .004) => roundedBox(m, x, y, z, w, h, d, r, opts);
const rgb = c => [...c.map(v => v / 255), 1];
function image(x, y, z, w, h, rect, facing = '+z') {
  const p = decal(M.art, x, y, z, w, h, facing);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (rect[0] + p.uvs[i] * rect[2]) / 512;
    p.uvs[i + 1] = (rect[1] + p.uvs[i + 1] * rect[3]) / 512;
  }
  return p;
}
function screw(x, y, z, facing = '+z') {
  const axis = facing.includes('x') ? 'x' : 'z';
  cylinder(M.brass, x, y, z, .0043, .0022, { axis, seg: 6, res: 2 });
  const p = decal(M.ink, x, y, z + (facing === '+z' ? .0012 : facing === '-z' ? -.0012 : 0), .0045, .0008, facing);
  if (facing.includes('x')) transform(p, { move: [facing === '+x' ? .0012 : -.0012, 0, 0] });
}

function carcass(row, levels, accent) {
  const { w: W, d: D, h: H } = row, t = .045, step = (H - t) / levels;
  // Keep the catalog envelope, including y=0, while leaving room for surface labels.
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    soft(M.rubber, sx * (W / 2 - .038), .004, sz * (D / 2 - .035), .052, .008, .047, .003);
  soft(M.edge, 0, .012, 0, W, .008, D, .003);
  soft(M.wood, 0, .0305, 0, W, .029, D - .006, .006);
  soft(M.wood, 0, H - t / 2, 0, W, t, D - .006, .007);
  for (const sx of [-1, 1]) soft(M.wood, sx * (W / 2 - t / 2 - .0015), H / 2, -.001, t - .003, H - .024, D - .003, .007);
  soft(M.edge, 0, H / 2, -D / 2 + .016, W - .04, H - .025, .03, .004);
  for (let i = 1; i < levels; i++) {
    soft(M.wood, 0, i * step + t / 2, .0155, W - .055, t, D - .037, .005);
    decal(accent, 0, i * step + t / 2, D / 2 - .002, W - .058, .012, '+z');
  }
  decal(accent, 0, .023, D / 2 - .002, W - .06, .016, '+z');
  decal(accent, 0, H - .023, D / 2 - .002, W - .06, .016, '+z');
  for (const sx of [-1, 1]) for (const y of [.085, H - .082]) screw(sx * (W / 2 - .024), y, D / 2 - .0015);
  // Back-panel joints and fixings stay inside the exact original depth.
  for (let i = 1; i < levels; i++) {
    decal(M.clay, 0, i * step + t / 2, -D / 2 + .00035, W - .092, .0018, '-z');
    for (const sx of [-1, 1]) decal(accent, sx * (W / 2 - .001), i * step + t / 2, .004, D - .075, .0035, sx > 0 ? '+x' : '-x');
  }
  for (const sx of [-1, 1]) for (const y of [.075, H - .065]) screw(sx * (W / 2 - .063), y, -D / 2 + .0014, '-z');
  image(0, H - .102, -D / 2 + .00015, .29, .036, [0, 448, 256, 32], '-z');
  return { t, step, front: D / 2 };
}

function book(x, y, z, w, h, index, lean = 12) {
  const start = allParts().length, cover = [M.teal, M.sky, M.peach, M.butter, M.lilac, M.clay, M.mint, M.peach][index % 8];
  soft(cover, x, y + h / 2, z, w, h, .017, .004);
  box(M.paper, x + .001, y + h / 2, z + .001, w - .008, h - .009, .019, { uv: .11 });
  const title = index % 8;
  image(x, y + h / 2, z + .0115, w - .005, h - .005, [title % 4 * 128, Math.floor(title / 4) * 128, 128, 128]);
  // A small library accession strip and a cloth bookmark are individual parts.
  decal(M.butter, x + w * .32, y + .031, z + .0125, .024, .012, '+z');
  if (index % 3 === 0) box(M.clay, x - w * .22, y + .005, z + .013, .008, .028, .0015);
  for (const p of allParts().slice(start)) transform(p, { rotX: -lean, about: [x, y, z] });
}

function display(row, variant) {
  const { w: W, d: D, h: H } = row, n = variant === 3 ? 4 : 3;
  const { front } = carcass(row, n, M.accent), inner = W - .105;
  for (let i = 0; i < n; i++) {
    // The original has shallow rising decks and 8 cm retaining lips at +z.
    const cy = .18 + .3 * i, z = -.005, depth = D * .83;
    const p = soft(M.wood, 0, cy, z, inner, .02, depth, .004);
    transform(p, { rotX: 18, about: [0, cy, z] });
    soft(M.accent, 0, cy - .025, front - .018, inner, .071, .022, .006);
    soft(M.edge, 0, cy + .011, front - .018, inner - .006, .008, .025, .003);
    image(-inner * .32, cy - .025, front - .0058, .19, .031, [(i % 4) * 128, 416, 128, 32]);
    const count = i % 2 ? 2 : 3, gap = inner / (count + .5), bw = Math.min(.22, gap * .81);
    for (let j = 0; j < count; j++) {
      const bh = Math.min(.205, (i + 1) * (H - .045) / n - (cy - .031) - .018) - .008 * (j % 3);
      book((j - (count - 1) / 2) * gap, cy - .031, front - .06, bw, bh, i * 2 + j + (variant === 2 ? 2 : 0));
    }
    // Rearward shelf stops are useful even on the partially empty deck.
    soft(M.brass, inner / 2 - .034, cy + .03, -.02, .007, .055, .072, .002);
  }
  image(0, H - .023, front - .0008, .265, .033, [0, 256, 256, 64]);
}

function documentPacket(x, y, z, w, index, tray) {
  const color = [M.mint, M.peach, M.sky, M.butter, M.lilac][index % 5];
  const thick = .018 + .006 * (index % 3), depth = .215;
  if (tray) {
    box(color, x, y + .01, z, w, .018, depth + .018);
    soft(color, x, y + .026, z + depth / 2, w, .037, .012, .004);
    image(x, y + .026, z + depth / 2 + .0065, Math.min(.105, w * .68), .02, [(index % 4) * 128, 480, 128, 32]);
    decal(M.ink, x, y + .040, z + depth / 2 + .0066, .026, .004, '+z');
    box(M.paper, x, y + .023 + thick / 2, z - .006, w - .017, thick, depth - .02, { uv: .13 });
  } else {
    box(color, x, y + .006, z, w, .008, depth);
    box(M.paper, x, y + .011 + thick / 2, z, w - .008, thick, depth - .009, { uv: .13 });
    box(color, x, y + .014 + thick, z, w, .005, depth);
    box(color, x + w * .23, y + .014 + thick, z + depth / 2 + .007, w * .27, .007, .024);
  }
  return tray ? y + .023 + thick : y + .0165 + thick;
}

function binder(x, base, z, height, index) {
  const color = [M.teal, M.clay, M.sky, M.lilac][index % 4];
  // Upright ring-binders occupy a small corner, with room to reach into the cubby.
  for (const dx of [-.017, .017]) box(color, x + dx, base + height / 2, z, .004, height, .16);
  box(M.paper, x, base + height / 2, z, .028, height - .009, .148, { uv: .13 });
  box(color, x, base + height / 2, z + .081, .039, height, .009);
  image(x, base + height * .67, z + .086, .029, .018, [(index % 4) * 128, 480, 128, 32]);
  decal(M.ink, x, base + .03, z + .0861, .013, .013, '+z');
}

function sorter(row, variant) {
  const { w: W, d: D, h: H } = row, cols = variant === 1 ? 3 : variant === 3 ? 5 : 4, rows = 6;
  const { t, step, front } = carcass(row, rows, M.accent), pitch = W / cols;
  for (let c = 1; c < cols; c++) soft(M.wood, -W / 2 + c * pitch, H / 2, .015, t, H - .025, D - .04, .005);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c, x = -W / 2 + (c + .5) * pitch, base = t + r * step;
    const number = (rows - 1 - r) * cols + c;
    image(x, base - (r ? .022 : .015), front - .0008, Math.min(.12, pitch * .7), .019, [(number % 5) * 102.4 + .5, 320 + Math.floor(number / 5) * 16 + .4, 101.4, 15.2]);
    // Leave some genuinely empty compartments so the original six-by-N layout is clear.
    const occupied = (i + variant) % 5 !== 3;
    const stackTop = occupied ? documentPacket(x + (c % 2 ? .007 : -.006), base - .001, -.006, Math.min(pitch - .075, .255), i + variant, i % 4 === 0) : base;
    if (!occupied && r % 2 === 0) {
      binder(x - pitch * .16, base + .001, -.006, .126, i + variant);
      binder(x + .014, base + .001, -.01, .139, i + variant + 1);
    }
    if (occupied && i % 7 === 2) {
      const bw = Math.min(pitch - .08, .19);
      box(M.paper, x, stackTop + .007, -.014, bw - .005, .014, .19, { uv: .13 });
      box(M.butter, x, stackTop + .016, -.014, bw, .004, .196);
    }
  }
  image(0, H - .022, front - .0008, .27, .033, [256, 256, 256, 64]);
}

export default async function make(row) {
  const variant = Number(row.short.match(/-(\d{3})-v1$/)?.[1] || 1);
  const isDisplay = row.short.includes('picturebook-display');
  const accent = isDisplay ? (variant === 3 ? P.teal : P.clay) : [P.teal, P.clay, P.navy][variant - 1];
  const materials = [
    { name: 'Warm fine-grained wood', texture: variant === 2 ? 1 : 0 },
    { name: 'Honey edge band and rear panel', texture: 1 },
    { name: 'Library color trim', texture: 2, color: rgb(accent) },
    { name: 'Brass fittings', texture: 3 },
    { name: 'Fine paper edges', texture: 5 },
    { name: 'Shared Korean library print atlas', texture: 4 },
    { name: 'Nonmarking foot pads', color: rgb(P.charcoal) },
    { name: 'Screwdriver slots', color: rgb(P.navy) },
    ...['mint', 'sky', 'peach', 'butter', 'lilac', 'teal', 'clay'].map(c => ({ name: `${c} painted covers and trays`, texture: 2, color: rgb(P[c]) })),
  ];
  if (isDisplay) display(row, variant); else sorter(row, variant);
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds bundle budget`);
  return {
    materials,
    textures: [await woodTexture('pine', { size: 128, seed: 47 }), await woodTexture('oak', { size: 128, seed: 48 }), await paintTexture(P.ivory, { size: 128, seed: 47, chips: .995, under: P.sand }), await metalTexture(P.brass, { size: 64 }), await libraryAtlas(), await paperTexture()],
    bake: { strength: .38, far: .23 },
  };
}

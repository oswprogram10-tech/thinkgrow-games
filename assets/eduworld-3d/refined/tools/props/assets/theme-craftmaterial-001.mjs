// Refined wooden craft blocks (공예·제작 재료 · 나무 블록).
// The original is three simple blocks: a low block at the left, a slightly taller
// block at the right, and a broad block resting across their rear edges.  Keep that
// friendly little arrangement, but give each piece softened edges, wood grain, and
// the small marks of a classroom craft set.
import { roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, woodTexture, paintTexture, labelTexture, drawing } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map((v) => Math.pow(Math.min(1, (v / 255) * k), 2.2)), 1];
const hex = (c, k = 1) => '#' + c.map((v) => Math.round(Math.min(255, v * k)).toString(16).padStart(2, '0')).join('');

export default async function make({ w: W, d: D, h: H }) {
  const materials = [], textures = [];
  const col = (name, colour, k = 1) => (materials.push({ name, color: rgb(colour, k) }), materials.length - 1);
  const tex = (name, image) => (textures.push(image), materials.push({ name, texture: textures.length - 1 }), materials.length - 1);

  // Two related woods preserve the original's warm/pale grouping while the paint
  // and paper textures make the tiny accents legible in the room viewer.
  const OAK = tex('Warm oak grain', await woodTexture('oak', { size: 256, seed: 17 }));
  const BIRCH = tex('Birch grain', await woodTexture('birch', { size: 256, seed: 23 }));
  const PINE = tex('Pine end grain', await woodTexture('pine', { size: 192, seed: 31 }));
  const MINT_PAINT = tex('Mint paint', await paintTexture(PALETTE.mint, { size: 128, seed: 47, chips: 0.96 }));
  const LABEL = tex('Craft label', await labelTexture([
    { text: '나무 블록', size: 44, color: '#765d4b' },
    { text: '만들기', size: 27, color: '#c06d6b' },
  ], { width: 320, height: 132, border: '#e2ad91', out: [256, 96] }));
  const MARKS = tex('Shape marks', await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
    <rect width="256" height="128" rx="18" fill="${hex(PALETTE.cream)}"/>
    <path d="M28 99L67 28l39 71z" fill="${hex(PALETTE.peach, 0.98)}" stroke="${hex(PALETTE.clay, 0.92)}" stroke-width="5" stroke-linejoin="round"/>
    <circle cx="156" cy="66" r="32" fill="${hex(PALETTE.sky, 0.98)}" stroke="${hex(PALETTE.teal, 0.9)}" stroke-width="5"/>
    <path d="M208 35l7 19 20 1-16 13 5 20-16-11-17 11 6-20-16-13 20-1z" fill="${hex(PALETTE.butter)}" stroke="${hex(PALETTE.brass, 0.9)}" stroke-width="4" stroke-linejoin="round"/>
  </svg>`, 256, 128));

  const DARK = col('Pencil marks', PALETTE.charcoal, 0.7);
  const PEACH = col('Peach inlay', PALETTE.peach, 0.96);
  const SKY = col('Sky inlay', PALETTE.sky, 0.96);
  const BLUSH = col('Blush inlay', PALETTE.blush, 0.95);
  const BUTTER = col('Butter dowels', PALETTE.butter, 0.96);

  const small = { seg: 1, res: 1, uv: 0.12 };
  const bevel = { seg: 2, res: 0.04 };

  // Exact original envelopes, with only the edges softened.  The bodies alone
  // establish the catalog bounds; every decoration is inset into a face.
  roundedBox(OAK, -0.1125, 0.055, -0.005, 0.2, 0.11, 0.2, 0.009, { ...bevel, uv: 0.42 });
  roundedBox(BIRCH, 0.1175, 0.065, 0.015, 0.19, 0.13, 0.18, 0.009, { ...bevel, uv: 0.4 });
  roundedBox(OAK, 0.0275, 0.18, -0.005, 0.28, 0.12, 0.12, 0.01, { ...bevel, uv: 0.34 });

  // Painted edge bands: shallow, rounded inlays on the front faces make the
  // three pieces read as a cared-for craft kit rather than anonymous boxes.
  roundedBox(PEACH, -0.1125, 0.022, 0.094, 0.14, 0.008, 0.002, 0.0008, small);
  roundedBox(SKY, 0.1175, 0.029, 0.104, 0.13, 0.008, 0.002, 0.0008, small);
  roundedBox(BLUSH, 0.1175, 0.096, 0.104, 0.13, 0.008, 0.002, 0.0008, small);
  roundedBox(PEACH, -0.1125, 0.022, -0.104, 0.14, 0.008, 0.002, 0.0008, small);
  roundedBox(SKY, 0.1175, 0.029, -0.074, 0.13, 0.008, 0.002, 0.0008, small);
  roundedBox(BLUSH, 0.0275, 0.137, -0.064, 0.18, 0.008, 0.002, 0.0008, small);

  // A small end-grain patch on each exposed outside end, plus a pencil tick
  // scale on the taller right block.  These are all flush with their faces.
  roundedBox(PINE, -0.2115, 0.055, -0.005, 0.002, 0.064, 0.12, 0.0006, small);
  roundedBox(PINE, 0.2115, 0.065, 0.015, 0.002, 0.076, 0.11, 0.0006, small);
  roundedBox(PINE, 0.1175, 0.1292, 0.065, 0.13, 0.0016, 0.055, 0.0004, small);
  for (const [x, y] of [[0.055, 0.043], [0.082, 0.043], [0.109, 0.043], [0.136, 0.043], [0.163, 0.043]]) {
    roundedBox(DARK, x, y, 0.1038, 0.0015, 0.022, 0.001, 0.0003, small);
  }
  for (const x of [-0.19, -0.035]) {
    cylinder(DARK, x, 0.082, 0.094, 0.006, 0.002, { axis: 'z', seg: 8, bevel: 0.0006, res: 1 });
  }

  // The broad upper block gets the cheerful shape stamp seen on many school
  // craft pieces.  It is on the front and top, so it remains readable from the
  // viewer's normal +z angle and gives the back view a plain wooden reverse.
  decal(MARKS, 0.0275, 0.18, 0.0551, 0.205, 0.064, '+z');
  decal(MARKS, 0.0275, 0.2401, -0.012, 0.19, 0.052, 'up');
  decal(LABEL, -0.1125, 0.064, 0.0951, 0.112, 0.032, '+z');
  decal(LABEL, 0.0275, 0.18, -0.0651, 0.14, 0.03, '-z');

  // Three tiny dowel holes/inlays on the top edge of the upper block.  Their
  // tops stop exactly at the wood surface, so they do not change the catalog
  // height or make anything float.
  for (const [x, mat] of [[-0.0525, BUTTER], [0.0275, SKY], [0.1075, PEACH]]) {
    cylinder(mat, x, 0.2385, 0.035, 0.009, 0.003, { seg: 8, bevel: 0.001, res: 1 });
  }

  return { materials, textures, bake: { strength: 0.52 } };
}

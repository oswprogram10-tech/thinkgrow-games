import { box, roundedBox, cylinder, decal } from '../../kit.mjs';
import {
  PALETTE,
  concreteTexture,
  glassTexture,
  labelTexture,
  paintTexture,
  plasterTexture,
  roofTexture,
} from '../../style.mjs';

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const textures = [
    await plasterTexture(PALETTE.cream, { seed: 117, size: 256 }),
    await concreteTexture(PALETTE.sand, { seed: 119, size: 256 }),
    await glassTexture({ tint: [156, 194, 202], curtain: PALETTE.ivory, seed: 117, size: 128 }),
    await paintTexture([120, 178, 176], { seed: 117, size: 256, chips: 0.985 }),
    await roofTexture([92, 104, 112], { rows: 8, seed: 117, size: 256 }),
    await labelTexture([
      { text: '비즈니스호텔', size: 48, color: '#fffaf0' },
      { text: 'BUSINESS HOTEL  ·  24H', size: 19, color: '#f2d99f' },
    ], { width: 512, height: 128, paper: '#527f7e', border: '#ead6a6', radius: 8, out: [512, 128] }),
  ];
  const materials = [
    { name: 'warm ivory render', color: [1, 1, 1, 1], texture: 0 },
    { name: 'sandstone and paving', color: [1, 1, 1, 1], texture: 1 },
    { name: 'hotel glazing', color: [1, 1, 1, 1], texture: 2 },
    { name: 'painted teal', color: [1, 1, 1, 1], texture: 3 },
    { name: 'charcoal roof', color: [1, 1, 1, 1], texture: 4 },
    { name: 'hotel sign', color: [1, 1, 1, 1], texture: 5 },
    { name: 'ivory trim', color: [...PALETTE.ivory.map((v) => v / 255), 1] },
    { name: 'soft coral canopy', color: [...PALETTE.clay.map((v) => v / 255), 1] },
    { name: 'birch wood', color: [...PALETTE.sand.map((v) => v / 255), 1] },
    { name: 'brass details', color: [...PALETTE.brass.map((v) => v / 255), 1] },
    { name: 'warm room light', color: [...PALETTE.butter.map((v) => v / 255), 1] },
    { name: 'deep teal', color: [...PALETTE.navy.map((v) => v / 255), 1] },
    { name: 'sage foliage', color: [...PALETTE.sage.map((v) => v / 255), 1] },
    { name: 'steel hardware', color: [...PALETTE.steel.map((v) => v / 255), 1] },
  ];
  const M = {
    wall: 0, stone: 1, glass: 2, teal: 3, roof: 4, sign: 5,
    ivory: 6, coral: 7, wood: 8, brass: 9, light: 10, dark: 11, leaf: 12, steel: 13,
  };

  const zf = D / 2, xb = W / 2;
  const makeWindow = (face, u, y, width, height, sill = true) => {
    const isFront = face === 'front', isBack = face === 'back';
    const side = face === 'right' || face === 'left';
    const sign = face === 'right' || isFront ? 1 : -1;
    const ground = y < 2.7;
    const wall = ground
      ? side ? (W - 0.38) / 2 : (D - 0.56) / 2
      : side ? 2.72 : 2.53;
    const normal = side ? [sign, 0, 0] : [0, 0, sign];
    const at = (du, dy, depth = 0.045) => side
      ? [sign * (wall + depth), y + dy, u + du]
      : [u + du, y + dy, sign * (wall + depth)];
    const horizontal = (du, dy, w, hh, depth = 0.11, mat = M.ivory) => {
      const p = at(du, dy, 0.075);
      box(mat, p[0], p[1], p[2], side ? depth : w, hh, side ? w : depth);
    };
    const pane = at(0, 0, 0.045);
    box(M.glass, pane[0], pane[1], pane[2], side ? 0.055 : width, height, side ? width : 0.055);
    const rail = 0.055;
    for (const s of [-1, 1]) {
      const p = at(s * (width / 2 + rail / 2), 0, 0.095);
      box(M.ivory, p[0], p[1], p[2], side ? 0.11 : rail, height + rail * 2, side ? rail : 0.11);
    }
    for (const s of [-1, 1]) horizontal(0, s * (height / 2 + rail / 2), width + rail * 2, rail);
    const mullion = at(0, 0, 0.115);
    box(M.ivory, mullion[0], mullion[1], mullion[2], side ? 0.12 : 0.035, height, side ? 0.035 : 0.12);
    if (sill) {
      const p = at(0, -height / 2 - 0.11, 0.13);
      box(M.stone, p[0], p[1], p[2], side ? 0.26 : width + 0.24, 0.12, side ? width + 0.24 : 0.26);
    }
    if (isFront || isBack) {
      const p = at(width * 0.31, -height * 0.27, 0.13);
      box(M.light, p[0], p[1], p[2], 0.12, 0.14, 0.035);
    }
    return { normal, at, horizontal };
  };

  const makeAc = (face, u, y) => {
    if (face === 'right' || face === 'left') {
      const s = face === 'right' ? 1 : -1;
      const outer = y < 2.7 ? (W - 0.38) / 2 : 2.72;
      box(M.steel, s * (outer - 0.04), y - 0.28, u, 0.13, 0.08, 0.72);
      roundedBox(M.ivory, s * (outer + 0.07), y, u, 0.2, 0.5, 0.76, 0.035, { seg: 2, res: 0.25 });
      box(M.steel, s * (outer + 0.174), y, u, 0.025, 0.34, 0.52);
      for (let k = 0; k < 4; k++) box(M.steel, s * (outer + 0.19), y - 0.12 + k * 0.08, u, 0.02, 0.018, 0.42);
    } else {
      const s = face === 'back' ? -1 : 1, outer = y < 2.7 ? (D - 0.56) / 2 : 2.53;
      box(M.steel, u, y - 0.28, s * (outer - 0.04), 0.72, 0.08, 0.13);
      roundedBox(M.ivory, u, y, s * (outer + 0.07), 0.76, 0.5, 0.2, 0.035, { seg: 2, res: 0.25 });
      box(M.steel, u, y, s * (outer + 0.174), 0.52, 0.34, 0.025);
      for (let k = 0; k < 4; k++) box(M.steel, u - 0.18 + k * 0.12, y, s * (outer + 0.19), 0.018, 0.34, 0.02);
    }
  };

  const makePipe = (x, z) => {
    cylinder(M.steel, x, 1.5, z, 0.045, 2.95, { seg: 8, res: 1 });
    for (const y of [0.24, 2.7]) box(M.stone, x, y, z, 0.14, 0.07, 0.14);
  };

  const pot = (x, z, flower) => {
    roundedBox(M.stone, x, 0.28, z, 0.42, 0.48, 0.42, 0.055, { seg: 2, res: 0.25 });
    box(M.wood, x, 0.51, z, 0.46, 0.07, 0.46);
    roundedBox(M.leaf, x, 0.72, z, 0.36, 0.38, 0.34, 0.12, { seg: 2, res: 0.2 });
    box(flower, x - 0.1, 0.93, z, 0.11, 0.1, 0.11);
    box(M.light, x + 0.08, 0.88, z + 0.04, 0.09, 0.09, 0.09);
  };

  // A shallow stone plinth sets the original footprint and the cream lobby podium.
  box(M.stone, 0, 0.08, 0, W, 0.16, D, { uv: 1.3, res: 0.8 });
  box(M.wall, 0, 1.48, 0, W - 0.38, 2.48, D - 0.56, { uv: 1.4, res: 0.55 });
  box(M.stone, 0, 0.34, 0, W - 0.28, 0.2, D - 0.42);
  box(M.ivory, 0, 2.72, 0, W - 0.32, 0.16, D - 0.46);

  // The dark flat deck and pale rim preserve the hotel's broad podium roof.
  box(M.roof, 0, 2.88, 0, W - 0.12, 0.16, D - 0.12, { uv: 1.4, res: 0.8 });
  box(M.ivory, 0, 2.99, zf - 0.12, W - 0.12, 0.14, 0.16);
  box(M.ivory, 0, 2.99, -zf + 0.12, W - 0.12, 0.14, 0.16);
  box(M.ivory, xb - 0.12, 2.99, 0, 0.16, 0.14, D - 0.36);
  box(M.ivory, -xb + 0.12, 2.99, 0, 0.16, 0.14, D - 0.36);

  // Sea-glass tower with the original two broad horizontal floor bands.
  const towerBottom = 3.03, towerTop = 7.02;
  box(M.teal, 0, (towerBottom + towerTop) / 2, 0, 5.44, towerTop - towerBottom, 5.06, { uv: 1.2, res: 0.6 });
  box(M.ivory, 0, 5.02, 2.57, 5.5, 0.14, 0.1);
  box(M.ivory, 0, 5.02, -2.57, 5.5, 0.14, 0.1);
  box(M.ivory, 2.75, 5.02, 0, 0.1, 0.14, 5.16);
  box(M.ivory, -2.75, 5.02, 0, 0.1, 0.14, 5.16);
  box(M.ivory, 0, 6.99, 0, 5.56, 0.12, 5.18);

  const frontRows = [4.38, 5.9];
  for (const y of frontRows) for (const x of [-1.92, -0.64, 0.64, 1.92]) makeWindow('front', x, y, 0.98, 1.14, true);
  for (const y of frontRows) for (const z of [-1.7, 0, 1.7]) {
    makeWindow('right', z, y, 1.02, 1.14, true);
    makeWindow('left', z, y, 1.02, 1.14, true);
  }
  for (const y of frontRows) for (const x of [-1.65, 0, 1.65]) makeWindow('back', x, y, 1.1, 1.14, true);

  // Front hotel plaque, framed rather than attached as a floating label.
  box(M.dark, 0, 3.48, 2.59, 3.62, 0.62, 0.12);
  box(M.ivory, 0, 3.48, 2.66, 3.5, 0.54, 0.035);
  decal(M.sign, 0, 3.48, 2.682, 3.46, 0.5, 'front');

  // Lobby windows and the slightly projecting, glazed entrance vestibule.
  makeWindow('front', -2.12, 1.43, 1.38, 1.5, true);
  makeWindow('front', 2.12, 1.43, 1.38, 1.5, true);
  const doorZ = zf - 0.345;
  box(M.ivory, 0, 1.28, doorZ, 1.54, 2.26, 0.16);
  box(M.teal, 0, 1.28, doorZ + 0.09, 1.36, 2.08, 0.045);
  box(M.glass, 0, 1.51, doorZ + 0.12, 1.22, 1.45, 0.035);
  box(M.ivory, 0, 0.99, doorZ + 0.15, 0.04, 1.03, 0.055);
  box(M.ivory, -0.31, 1.48, doorZ + 0.16, 0.025, 1.28, 0.05);
  box(M.brass, 0.43, 1.19, doorZ + 0.17, 0.045, 0.38, 0.045);
  box(M.brass, 0.43, 1.19, doorZ + 0.2, 0.08, 0.045, 0.055);
  box(M.stone, 0, 0.2, doorZ + 0.08, 1.75, 0.16, 0.46);
  box(M.ivory, 0, 0.1, doorZ + 0.16, 1.92, 0.16, 0.3);
  box(M.wood, -0.92, 1.88, zf - 0.14, 0.15, 0.3, 0.12);
  box(M.light, -0.92, 1.9, zf - 0.065, 0.09, 0.19, 0.035);
  box(M.wood, 0.92, 1.88, zf - 0.14, 0.15, 0.3, 0.12);
  box(M.light, 0.92, 1.9, zf - 0.065, 0.09, 0.19, 0.035);
  box(M.dark, 0.88, 1.16, zf + 0.035, 0.22, 0.3, 0.05);
  box(M.light, 0.88, 1.16, zf + 0.065, 0.12, 0.14, 0.025);

  // Coral entrance canopy, slim birch supports, room number and planted edge.
  box(M.coral, 0, 2.52, 2.78, 4.66, 0.18, 0.6);
  box(M.ivory, 0, 2.41, 3.02, 4.68, 0.06, 0.08);
  for (const x of [-2.04, 2.04]) {
    box(M.wood, x, 1.3, 2.93, 0.13, 2.48, 0.13);
    box(M.ivory, x, 0.17, 2.93, 0.3, 0.12, 0.3);
  }
  box(M.dark, 1.28, 1.94, 2.846, 0.58, 0.34, 0.06);
  box(M.brass, 1.28, 1.94, 2.881, 0.5, 0.26, 0.02);
  box(M.dark, 1.28, 1.94, 2.895, 0.42, 0.2, 0.018);
  // Segmented numerals on the entrance plate: 17.
  const segment = (x, y, w, hh) => box(M.ivory, x, y, 2.908, w, hh, 0.018);
  const digit = (x, value) => {
    const sets = { 1: ['b', 'c'], 7: ['a', 'b', 'c'] }[value];
    if (sets.includes('a')) segment(x, 2.02, 0.12, 0.025);
    if (sets.includes('g')) segment(x, 1.94, 0.12, 0.025);
    if (sets.includes('d')) segment(x, 1.86, 0.12, 0.025);
    if (sets.includes('f')) segment(x - 0.05, 1.99, 0.022, 0.07);
    if (sets.includes('b')) segment(x + 0.05, 1.99, 0.022, 0.07);
    if (sets.includes('e')) segment(x - 0.05, 1.89, 0.022, 0.07);
    if (sets.includes('c')) segment(x + 0.05, 1.89, 0.022, 0.07);
  };
  digit(1.17, 1);
  digit(1.39, 7);
  for (const x of [-2.72, 2.72]) pot(x, 2.72, x < 0 ? M.coral : M.light);

  // Side hotel windows, compact condensers and downpipes; rear service glazing.
  for (const side of ['right', 'left']) {
    makeWindow(side, -1.8, 1.55, 1.05, 1.22, true);
    makeWindow(side, 0, 1.55, 1.05, 1.22, true);
    makeWindow(side, 1.8, 1.55, 1.05, 1.22, true);
    makeAc(side, -0.9, 1.62);
    makePipe(side === 'right' ? 3.22 : -3.22, 2.7);
    makePipe(side === 'right' ? 3.22 : -3.22, -2.7);
  }
  makeWindow('back', -1.95, 1.52, 1.35, 1.35, true);
  makeWindow('back', 1.95, 1.52, 1.35, 1.35, true);
  makeAc('back', 0, 1.42);
  box(M.roof, 0, 7.09, -1.1, 3.7, 0.12, 3.3);
  roundedBox(M.stone, -1.28, 7.1, -1.25, 0.78, 0.28, 0.7, 0.08, { seg: 3, res: 0.2 });
  cylinder(M.steel, -1.28, 7.225, -1.25, 0.16, 0.04, { seg: 10, res: 0.1 });
  cylinder(M.steel, 1.05, 7.13, -1.22, 0.13, 0.22, { seg: 8, res: 0.5 });
  cylinder(M.dark, 1.05, 7.23, -1.22, 0.18, 0.04, { seg: 8, res: 0.1 });

  return { materials, textures, bake: { rays: 48, far: 0.8, strength: 0.5 } };
}

import { PALETTE, woodTexture, paintTexture, fabricTexture, metalTexture, labelTexture } from '../../style.mjs';

export const M = { wood: 0, edge: 1, seat: 2, frame: 3, metal: 4, rubber: 5, trim: 6, label: 7, brass: 8 };
const LOOKS = {
  1: { color: 'sky', frame: 'cream', wood: 'oak', label: '배움 01' },
  2: { color: 'sage', frame: 'teal', wood: 'birch', label: '배움 02' },
  3: { color: 'blush', frame: 'teal', wood: 'birch', label: '독서 03', fabric: true },
  4: { color: 'butter', frame: 'teal', wood: 'pine', label: '회전 04', fabric: true },
  5: { color: 'lilac', frame: 'teal', wood: 'birch', label: '접이 05' },
  6: { color: 'mint', frame: 'teal', wood: 'oak', label: '쉼 06' },
};

export async function materialsFor(kind) {
  const look = LOOKS[kind], hex = (key) => '#' + PALETTE[key].map((n) => n.toString(16).padStart(2, '0')).join('');
  const textures = [
    await woodTexture(look.wood, { size: 256, seed: 112, marks: true }),
    await woodTexture('birch', { size: 256, seed: 113, marks: false }),
    await (look.fabric ? fabricTexture(PALETTE[look.color], { size: 256, seed: 114 }) :
      paintTexture(PALETTE[look.color], { size: 256, seed: 114, chips: 0.997 })),
    await paintTexture(PALETTE[look.frame], { size: 128, seed: 115, chips: 0.997 }),
    await metalTexture(PALETTE.steel, { size: 128, seed: 116 }),
    await paintTexture(PALETTE.warmGrey, { size: 128, seed: 117, chips: 1 }),
    await fabricTexture(PALETTE.ivory, { size: 128, seed: 118 }),
    await labelTexture([{ text: look.label, size: 43, color: hex('navy') }], {
      width: 260, height: 100, paper: hex('ivory'), border: hex(look.color), radius: 15, out: [256, 96],
    }),
  ];
  const materials = [
    { name: `${look.wood} joinery`, texture: M.wood },
    { name: 'Birch plywood edges', texture: M.edge },
    { name: `${look.color} ${look.fabric ? 'woven upholstery' : 'matte shell'}`, texture: M.seat },
    { name: `${look.frame} powder-coated frame`, texture: M.frame },
    { name: 'Brushed steel fasteners', texture: M.metal },
    { name: 'Soft floor-safe rubber', texture: M.rubber },
    { name: 'Ivory piping and stitching', texture: M.trim },
    { name: 'Korean seat identifier', texture: M.label },
    { name: 'Warm brass fittings', color: [...PALETTE.brass.map((v) => v / 255), 1] },
  ];
  return { materials, textures };
}

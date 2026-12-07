import { PALETTE, WOODS, woodTexture, paintTexture, fabricTexture, metalTexture, labelTexture } from '../../style.mjs';

export const M = { wood: 0, edge: 1, seat: 2, frame: 3, metal: 4, rubber: 5, trim: 6, label: 7, brass: 4 };
const LOOKS = {
  1: { color: 'sky', frame: 'sky', wood: 'oak', seatTone: [118, 151, 163], frameTone: [118, 151, 163], woodTone: [161, 116, 70], label: '배움 01' },
  2: { color: 'sage', frame: 'teal', wood: 'birch', seatTone: [134, 156, 100], frameTone: [93, 116, 122], label: '배움 02' },
  3: { color: 'blush', frame: 'teal', wood: 'birch', seatTone: [173, 125, 136], frameTone: [93, 116, 122], woodTone: [206, 194, 166], label: '독서 03', fabric: true },
  4: { color: 'butter', frame: 'teal', wood: 'pine', seatTone: [171, 139, 88], frameTone: [93, 116, 122], darkTone: [62, 84, 88], woodTone: [171, 139, 88], label: '회전 04' },
  5: { color: 'lilac', frame: 'teal', wood: 'birch', seatTone: [130, 128, 168], frameTone: [93, 116, 122], label: '접이 05' },
  6: { color: 'mint', frame: 'teal', wood: 'oak', seatTone: [101, 147, 128], frameTone: [93, 116, 122], woodTone: [161, 116, 70], label: '쉼 06' },
};

const linear = (v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
// The source library's COLOR_0 channels are linear; counteract the sRGB decode
// of the pale palette textures so the refined material lands on that same hue.
const factor = (rgb, base) => [...rgb.map((v, i) => (v / 255) / linear(base[i])), 1];

export async function materialsFor(kind) {
  const look = LOOKS[kind], hex = (key) => '#' + PALETTE[key].map((n) => n.toString(16).padStart(2, '0')).join('');
  const textures = [
    await woodTexture('birch', { size: 128, seed: 112, marks: true }),
    await (look.fabric ? fabricTexture(PALETTE.ivory, { size: 128, seed: 114 }) :
      paintTexture(PALETTE.ivory, { size: 128, seed: 114, chips: 0.997 })),
    await paintTexture(PALETTE.ivory, { size: 96, seed: 115, chips: 0.997 }),
    await metalTexture(PALETTE.steel, { size: 64, seed: 116 }),
    await paintTexture(PALETTE.ivory, { size: 64, seed: 117, chips: 1 }),
    await labelTexture([{ text: look.label, size: 43, color: hex('navy') }], {
      width: 260, height: 100, paper: hex('ivory'), border: hex(look.color), radius: 15, out: [128, 48],
    }),
  ];
  const materials = [
    { name: `${look.wood} joinery`, texture: 0, color: factor(look.woodTone || WOODS[look.wood].base, WOODS.birch.base) },
    { name: 'Birch plywood edges', texture: 0, color: factor(look.woodTone || WOODS[look.wood].base, WOODS.birch.base) },
    { name: `${look.color} ${look.fabric ? 'woven upholstery' : 'matte shell'}`, texture: 1, color: factor(look.seatTone, PALETTE.ivory) },
    { name: `${look.frame} powder-coated frame`, texture: 2, color: factor(look.frameTone, PALETTE.ivory) },
    { name: 'Brushed steel fasteners', texture: 3, color: factor(look.frameTone, PALETTE.steel) },
    { name: 'Soft floor-safe rubber', texture: 4, color: factor(look.darkTone || look.frameTone, PALETTE.ivory) },
    { name: 'Ivory piping and stitching', color: [...PALETTE.ivory.map((v) => v / 255), 1] },
    { name: 'Korean seat identifier', texture: 5 },
  ];
  return { materials, textures };
}

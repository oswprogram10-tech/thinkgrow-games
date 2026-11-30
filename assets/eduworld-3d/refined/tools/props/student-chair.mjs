// Student chair (목재 학생 의자): square wooden legs with rubber foot caps, a painted seat with a wooden apron frame, side and
// back stretchers, a back of two posts and painted rails or slats with screw heads, a handle slot, a name tag and a bag hook.
// The sitter faces +z. Variants: 0 sky seat + birch (panel back), 1 sage seat + oak (wide, slatted, seat pad), 2 peach seat + pine (vertical slats, bag hook).
import { roundedBox, cylinder, decal, transform } from '../kit.mjs';
import { PALETTE, woodTexture, paintTexture, fabricTexture, labelTexture } from '../style.mjs';

const LOOKS = [
  { paint: PALETTE.sky, wood: 'birch', back: 'panel', tag: ['3학년 2반', '14번'] },
  { paint: PALETTE.sage, wood: 'oak', back: 'slats', pad: PALETTE.butter, tag: ['5학년 1반', '7번'] },
  { paint: PALETTE.peach, wood: 'pine', back: 'bars', hook: true, tag: ['4학년 3반', '21번'] },
];

export default async function make({ w: W, d: D, h: H, variant }) {
  const look = LOOKS[variant % LOOKS.length];
  const WOOD = 0, PAINT = 1, RUBBER = 2, STEEL = 3, TAG = 4, PAD = 5, BAG = 6;
  const SH = H * 0.6, st = 0.03, o = { uv: 0.3, res: 0.2, seg: 1 }; // seat height, seat thickness
  const lx = W / 2 - 0.021, fz = D / 2 - 0.03, bz = -D / 2 + 0.052, leg = 0.034, foot = 0.016;
  // seat: a painted slab with softly rounded edges, a darker front lip, a wooden apron under it
  roundedBox(PAINT, 0, SH - st / 2, 0.012, W - 0.01, st, D - 0.025, 0.012, { uv: 0.4, res: 0.1, seg: 3 });
  roundedBox(WOOD, 0, SH - st - 0.018, 0.012, W - 2 * leg - 0.04, 0.034, D - 0.12, 0.006, o).box; // (hidden core under the seat, the apron's middle)
  for (const sz of [-1, 1]) roundedBox(WOOD, 0, SH - st - 0.021, sz === 1 ? fz : bz, 2 * lx - leg, 0.04, 0.018, 0.005, o);
  for (const sx of [-1, 1]) roundedBox(WOOD, sx * lx, SH - st - 0.021, 0, 0.018, 0.04, fz - bz, 0.005, o);
  // legs: front legs short, back legs run up into the back posts; rubber caps
  for (const sx of [-1, 1]) {
    roundedBox(WOOD, sx * lx, foot + (SH - st - foot) / 2, fz, leg, SH - st - foot, leg, 0.008, o);
    roundedBox(RUBBER, sx * lx, foot / 2, fz, leg + 0.008, foot, leg + 0.008, 0.006, { res: 1, seg: 1 });
    roundedBox(WOOD, sx * lx, foot + (H - 0.003 - foot) / 2, bz, leg, H - 0.003 - foot, leg, 0.008, o);
    roundedBox(RUBBER, sx * lx, foot / 2, bz, leg + 0.008, foot, leg + 0.008, 0.006, { res: 1, seg: 1 });
    roundedBox(WOOD, sx * lx, 0.15, (fz + bz) / 2, 0.02, 0.024, fz - bz, 0.007, o); // side stretcher
  }
  roundedBox(WOOD, 0, 0.17, bz, 2 * lx - leg, 0.022, 0.02, 0.007, o);
  roundedBox(WOOD, 0, 0.17, fz, 2 * lx - leg, 0.022, 0.02, 0.007, o);
  // back
  const bx = lx, topY = H - 0.003, bw = 2 * lx - leg, bzc = bz;
  if (look.back === 'panel') {
    const ph = 0.15, py = topY - ph / 2 - 0.01;
    roundedBox(PAINT, 0, py, bzc, bw + 0.03, ph, 0.02, 0.008, { uv: 0.4, res: 0.1, seg: 2 });
    roundedBox(PAINT, 0, py - ph / 2 - 0.045, bzc, bw, 0.045, 0.016, 0.006, { uv: 0.4, res: 0.1, seg: 1 });
    roundedBox(RUBBER, 0, py + 0.02, bzc + 0.0, 0.1, 0.022, 0.024, 0.01, { res: 1, seg: 1 }); // hand slot (dark)
    for (const sx of [-1, 1]) for (const sy of [-0.05, 0.05]) cylinder(STEEL, sx * (bw / 2 - 0.004), py + sy, bzc + 0.011, 0.005, 0.003, { axis: 'z', seg: 8, res: 1 });
    decal(TAG, 0, py - 0.025, bzc + 0.0102 + 0.001, 0.12, 0.05, '+z');
  } else if (look.back === 'slats') {
    [0, 1, 2].forEach((i) => {
      const y = topY - 0.04 - i * 0.075, s = roundedBox(PAINT, 0, y, bzc, bw + 0.02, 0.055, 0.016, 0.007, { uv: 0.4, res: 0.1, seg: 2 });
      transform(s, { rotX: -3, about: [0, topY, bzc] });
      for (const sx of [-1, 1]) cylinder(STEEL, sx * (bw / 2 - 0.004), y, bzc + 0.009, 0.004, 0.003, { axis: 'z', seg: 8, res: 1 });
    });
    decal(TAG, 0, topY - 0.04 - 0.075 + 0.002, bzc + 0.015, 0.1, 0.045, '+z');
  } else {
    roundedBox(PAINT, 0, topY - 0.03, bzc, bw + 0.03, 0.06, 0.02, 0.008, { uv: 0.4, res: 0.1, seg: 2 });
    for (let i = 0; i < 5; i++) roundedBox(WOOD, -bw / 2 + 0.02 + (i * (bw - 0.04)) / 4, topY - 0.06 - 0.1, bzc, 0.026, 0.19, 0.014, 0.005, o);
    roundedBox(PAINT, 0, topY - 0.06 - 0.18, bzc, bw, 0.024, 0.016, 0.006, { uv: 0.4, res: 0.1, seg: 1 });
    decal(TAG, 0, topY - 0.03, bzc + 0.0102 + 0.0, 0.12, 0.05, '+z');
  }
  // seat pad, bag hook
  if (look.pad) roundedBox(PAD, 0, SH + 0.01, 0.015, W - 0.1, 0.02, D - 0.12, 0.009, { uv: 0.3, res: 0.1, seg: 2 });
  if (look.hook) {
    const hx = lx - 0.002, hz = bz - leg / 2;
    roundedBox(STEEL, hx, H - 0.14, hz - 0.002, 0.024, 0.034, 0.006, 0.0025, { res: 1, seg: 1 });
    roundedBox(STEEL, hx, H - 0.14, hz - 0.016, 0.012, 0.012, 0.028, 0.004, { res: 1, seg: 1 });
    roundedBox(STEEL, hx, H - 0.13, hz - 0.03, 0.012, 0.03, 0.012, 0.004, { res: 1, seg: 1 });
  }
  return {
    materials: [{ name: 'Wood', texture: 0 }, { name: 'Paint', texture: 1 }, { name: 'Rubber', color: [0.32, 0.31, 0.3, 1] }, { name: 'Steel', color: [0.72, 0.73, 0.74, 1] }, { name: 'Tag', texture: 2 }, { name: 'Pad', texture: 3 }, { name: 'Bag', color: [0.9, 0.7, 0.6, 1] }],
    textures: [await woodTexture(look.wood, { size: 256 }), await paintTexture(look.paint), await labelTexture([{ text: look.tag[0], size: 36 }, { text: look.tag[1], size: 36, color: '#c0605a' }], { out: [128, 56] }), await fabricTexture(look.pad || look.paint)],
  };
}

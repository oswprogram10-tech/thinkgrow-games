// Student desk (교실 학생 책상): a birch-type top with rounded edges, a powder-coated square-tube frame (legs, apron,
// side rails, foot bar), an open steel book box toward the student (+z), rubber feet, a bag hook, a name sticker.
// Variants: 0 mint frame + birch, 1 sky frame + oak, 2 butter frame + pine (with a pencil groove).
import { roundedBox, decal } from '../kit.mjs';
import { PALETTE, woodTexture, paintTexture, labelTexture } from '../style.mjs';

const LOOKS = [
  { frame: PALETTE.mint, wood: 'birch', label: ['3학년 2반', '14번'] },
  { frame: PALETTE.sky, wood: 'oak', label: ['5학년 1반', '7번'] },
  { frame: PALETTE.butter, wood: 'pine', label: ['4학년 3반', '21번'], groove: true },
];

export default async function make({ w: W, d: D, h: H, variant }) {
  const look = LOOKS[variant % LOOKS.length];
  const WOOD = 0, PAINT = 1, RUBBER = 2, STEEL = 3, LABEL = 4;
  // top, 3 cm, rounded edge
  roundedBox(WOOD, 0, H - 0.015, 0, W, 0.03, D, 0.012, { uv: 1.2, res: 0.09, seg: 3 });
  if (look.groove) roundedBox(RUBBER, 0, H + 0.0005, -D / 2 + 0.05, W * 0.5, 0.002, 0.018, 0.0009, { res: 1, seg: 1 }); // pencil groove (a dark inset line)
  // frame: square tube legs with rubber feet, an apron under the top, a low rail each side and a foot bar
  const lx = W / 2 - 0.06, lz = D / 2 - 0.06, tube = 0.032, legTop = H - 0.03, foot = 0.022, o = { uv: 0.3, res: 0.16, seg: 1 };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    roundedBox(PAINT, sx * lx, foot + (legTop - foot) / 2, sz * lz, tube, legTop - foot, tube, 0.008, o);
    roundedBox(RUBBER, sx * lx, foot / 2, sz * lz, tube + 0.008, foot, tube + 0.008, 0.007, { res: 1, seg: 1 });
  }
  for (const sz of [-1, 1]) roundedBox(PAINT, 0, legTop - 0.022, sz * lz, 2 * lx - tube, 0.026, 0.02, 0.006, o);
  for (const sx of [-1, 1]) {
    roundedBox(PAINT, sx * lx, legTop - 0.022, 0, 0.02, 0.026, 2 * lz - tube, 0.006, o);
    roundedBox(PAINT, sx * lx, 0.15, 0, 0.022, 0.022, 2 * lz - tube, 0.007, o);
  }
  roundedBox(PAINT, 0, 0.15, -0.06, 2 * lx - tube, 0.022, 0.022, 0.007, o);
  // book box under the top, open toward the student
  const bx = Math.min(0.86, W - 0.24), bz0 = -lz + 0.02, bz1 = lz - 0.06, by0 = H - 0.205, bh = 0.13, t = 0.012, bd = bz1 - bz0, bc = (bz0 + bz1) / 2, ob = { uv: 0.3, res: 0.1, seg: 1 };
  roundedBox(PAINT, 0, by0 + t / 2, bc, bx, t, bd, 0.004, ob);
  roundedBox(PAINT, 0, by0 + bh / 2, bz0 + t / 2, bx, bh, t, 0.004, ob);
  for (const sx of [-1, 1]) roundedBox(PAINT, sx * (bx / 2 - t / 2), by0 + bh / 2, bc, t, bh, bd, 0.004, ob);
  roundedBox(PAINT, 0, by0 + 0.022, bz1 - t / 2, bx, 0.032, t, 0.005, ob);
  // bag hook on the right, name sticker on the top (front right)
  const hk = { res: 1, seg: 1 };
  roundedBox(STEEL, lx + 0.03, legTop - 0.06, lz - 0.04, 0.03, 0.014, 0.014, 0.005, hk);
  roundedBox(STEEL, lx + 0.043, legTop - 0.085, lz - 0.04, 0.012, 0.05, 0.012, 0.005, hk);
  roundedBox(STEEL, lx + 0.052, legTop - 0.105, lz - 0.04, 0.026, 0.012, 0.012, 0.005, hk);
  decal(LABEL, W / 2 - 0.25, H + 0.0012, D / 2 - 0.1, 0.24, 0.105);
  return {
    materials: [{ name: 'Top', texture: 0 }, { name: 'Frame', texture: 1 }, { name: 'Rubber', color: [0.32, 0.31, 0.3, 1] }, { name: 'Hook', color: [0.72, 0.73, 0.74, 1] }, { name: 'Sticker', texture: 2 }],
    textures: [await woodTexture(look.wood), await paintTexture(look.frame), await labelTexture([{ text: look.label[0], size: 40 }, { text: look.label[1], size: 38, color: '#c0605a' }])],
  };
}

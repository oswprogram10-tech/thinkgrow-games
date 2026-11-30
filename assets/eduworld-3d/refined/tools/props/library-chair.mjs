// Library chair (쌓아 보관하는 의자): a moulded-plastic stacking chair, a curved three-panel back with a hand slot and vent
// slots, a seat with a rolled front edge, splayed steel-tube legs with rubber glides, side and cross rails, stack bumpers,
// rivets on the back brace, a sticker with the library name. The sitter faces +z.
// Variants: 0 mint shell, 1 lilac shell with armrests (wide), 2 butter shell with a perforated seat and linking clips.
import { roundedBox, cylinder, decal, transform } from '../kit.mjs';
import { PALETTE, paintTexture, metalTexture, labelTexture } from '../style.mjs';

const LOOKS = [
  { shell: PALETTE.mint, leg: PALETTE.steel, tag: ['도서관', '12번'] },
  { shell: PALETTE.lilac, leg: PALETTE.warmGrey, arms: true, tag: ['도서관', '독서실'] },
  { shell: PALETTE.butter, leg: PALETTE.steel, perf: true, tag: ['우리 도서관', '07'] },
];
const deg = (r) => (r * 180) / Math.PI;

export default async function make({ w: W, d: D, h: H, variant }) {
  const look = LOOKS[variant % LOOKS.length];
  const SHELL = 0, LEG = 1, RUBBER = 2, DARK = 3, TAG = 4;
  const SH = H * 0.6, st = 0.03, tube = 0.012, glide = 0.014;
  const lx = W / 2 - 0.045, fzTop = D / 2 - 0.065, fzBot = D / 2 - 0.013, bzTop = -D / 2 + 0.1, bzBot = -D / 2 + 0.018, s1 = { res: 1, seg: 1 };
  // a splayed tube from (xt, yt, zt) down to (xb, yb, zb)
  const rod = (mat, [xt, yt, zt], [xb, yb, zb], r = tube / 2) => {
    const L = Math.hypot(xt - xb, yt - yb, zt - zb), p = cylinder(mat, 0, 0, 0, r, L, { seg: 10, res: 1 });
    transform(p, { rotX: -deg(Math.atan2(zb - zt, yt - yb)), rotZ: deg(Math.atan2(xb - xt, yt - yb)), move: [(xt + xb) / 2, (yt + yb) / 2, (zt + zb) / 2] }); return p;
  };
  // seat shell: slab, rolled front edge, an underside rim
  roundedBox(SHELL, 0, SH - st / 2, 0.0, W - 0.02, st, D - 0.07, 0.013, { uv: 0.5, res: 0.1, seg: 3 });
  cylinder(SHELL, 0, SH - st / 2 - 0.003, D / 2 - 0.038, 0.019, W - 0.05, { axis: 'x', seg: 12, bevel: 0.01, res: 1 }); // waterfall roll
  roundedBox(SHELL, 0, SH - st - 0.011, -0.01, W - 0.1, 0.022, D - 0.2, 0.008, { uv: 0.5, res: 0.1, seg: 1 }); // moulded underside
  if (look.perf) for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) roundedBox(DARK, -0.12 + i * 0.06 - (j % 2) * 0.0, SH + 0.0006, -0.06 + j * 0.07, 0.03, 0.002, 0.012, 0.0009, s1); // seat perforation slots
  // back: three panels forming a curve, the centre tilted back a little
  const bw = W - 0.09, ph = 0.25, py = H - 0.008 - ph / 2, bz = -D / 2 + 0.07, panelW = bw / 3;
  const panel = (cx, rotY, wid) => { const p = roundedBox(SHELL, cx, py, bz + (Math.abs(cx) > 0 ? 0.012 : 0), wid, ph, 0.02, 0.009, { uv: 0.5, res: 0.1, seg: 2 }); transform(p, { rotY, rotX: -6, about: [cx, py, bz], }); return p; };
  panel(0, 0, panelW + 0.01); panel(-panelW, -14, panelW); panel(panelW, 14, panelW);
  // hand slot, vent slots, logo sticker on the back
  transform(roundedBox(DARK, 0, py + 0.085, bz + 0.0, 0.1, 0.02, 0.024, 0.009, s1), { rotX: -6, about: [0, py, bz] });
  for (let i = 0; i < 4; i++) { const v = roundedBox(DARK, -0.045 + i * 0.03, py - 0.0, bz + 0.0, 0.012, 0.05, 0.024, 0.005, s1); transform(v, { rotX: -6, about: [0, py, bz] }); }
  decal(TAG, 0, py - 0.075, bz + 0.0185, 0.1, 0.044, '+z');
  // back brace (a flat bar joining the posts) with rivets, posts to the floor behind the seat
  for (const sx of [-1, 1]) {
    rod(LEG, [sx * (bw / 2 - 0.02), py + 0.1, bz - 0.022], [sx * lx, SH - st - 0.03, bzTop - 0.03], tube * 0.5);
    rod(LEG, [sx * lx, SH - st - 0.03, bzTop - 0.03], [sx * (lx + 0.01), glide, bzBot], tube / 2);
    rod(LEG, [sx * lx, SH - st - 0.02, fzTop], [sx * (lx + 0.01), glide, fzBot], tube / 2);
    cylinder(RUBBER, sx * (lx + 0.01), glide / 2, bzBot, 0.012, glide, { seg: 10, bevel: 0.004, res: 1 }); cylinder(RUBBER, sx * (lx + 0.01), glide / 2, fzBot, 0.012, glide, { seg: 10, bevel: 0.004, res: 1 });
    const side = rod(LEG, [sx * (lx + 0.007), 0.2, fzBot - 0.012], [sx * (lx + 0.007), 0.2, bzBot + 0.012], tube / 2 * 0.9); // side rail
    cylinder(RUBBER, sx * (lx - 0.004), SH - st - 0.02, bzTop + 0.02, 0.011, 0.016, { axis: 'x', seg: 8, bevel: 0.003, res: 1 }); // stack bumper
    cylinder(RUBBER, sx * (bw / 2 - 0.03), py + ph / 2 - 0.02, bz - 0.022, 0.009, 0.014, { axis: 'z', seg: 8, bevel: 0.003, res: 1 }); // back bumper
  }
  roundedBox(LEG, 0, py - ph / 2 + 0.03, bz - 0.014, bw - 0.04, 0.026, 0.008, 0.003, { uv: 0.2, res: 0.2, seg: 1 });
  for (const sx of [-1, 0, 1]) cylinder(LEG, sx * (bw / 2 - 0.05), py - ph / 2 + 0.03, bz - 0.0192, 0.006, 0.004, { axis: 'z', seg: 8, bevel: 0.0012, res: 1 }); // rivets
  roundedBox(LEG, 0, 0.2, fzBot - 0.012, 2 * lx + 0.014, tube * 0.9, tube * 0.9, 0.004, { uv: 0.2, res: 0.3, seg: 1 }); // front cross rail
  roundedBox(LEG, 0, SH - st - 0.05, fzTop - 0.01, 2 * lx, 0.014, 0.01, 0.004, { uv: 0.2, res: 0.3, seg: 1 }); // seat cross brace
  if (look.arms) for (const sx of [-1, 1]) {
    roundedBox(SHELL, sx * (W / 2 - 0.02), SH + 0.17, -0.02, 0.04, 0.026, D * 0.48, 0.012, { uv: 0.5, res: 0.1, seg: 2 });
    rod(SHELL, [sx * (W / 2 - 0.02), SH + 0.16, 0.12], [sx * (W / 2 - 0.02), SH - 0.02, 0.12], 0.011);
    roundedBox(SHELL, sx * (W / 2 - 0.02), SH + 0.1, -D / 2 + 0.1, 0.03, 0.14, 0.03, 0.01, { uv: 0.5, res: 0.1, seg: 1 });
  }
  if (look.perf) for (const sx of [-1, 1]) roundedBox(DARK, sx * (lx + 0.012), 0.24, 0.0, 0.016, 0.014, 0.05, 0.005, s1); // stack-link clips
  return {
    materials: [{ name: 'Shell', texture: 0 }, { name: 'Legs', texture: 1 }, { name: 'Rubber', color: [0.34, 0.33, 0.33, 1] }, { name: 'Slot', color: [0.5, 0.5, 0.5, 1] }, { name: 'Tag', texture: 2 }],
    textures: [await paintTexture(look.shell, { seed: 21 }), await metalTexture(look.leg), await labelTexture([{ text: look.tag[0], size: 40 }, { text: look.tag[1], size: 32, color: '#c0605a' }], { out: [128, 56] })],
  };
}

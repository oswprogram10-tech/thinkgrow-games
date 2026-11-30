// Reading table (원형 모둠 테이블): a round or oval wooden top with a painted edge band and a lighter inlay, a central
// column with a base (disc, 4 or 6 spokes) with rubber feet, a cable grommet, a group-number tag, and on top an open book,
// a book stack, a pencil cup, a small reading lamp, a bookend and a leafy plant.
// Variants: 0 birch + mint, round, disc base; 1 oak + lilac, oval, six spokes, lamp; 2 pine + sage, oval, four spokes.
import { roundedBox, cylinder, decal, transform } from '../kit.mjs';
import { PALETTE, woodTexture, paintTexture, labelTexture, drawing } from '../style.mjs';

const LOOKS = [
  { wood: 'birch', paint: PALETTE.mint, base: 'disc', tag: ['1모둠', '독서 테이블'] },
  { wood: 'oak', paint: PALETTE.lilac, base: 6, lamp: true, tag: ['2모둠', '책 읽는 곳'] },
  { wood: 'pine', paint: PALETTE.sage, base: 4, tag: ['3모둠', '조용히 읽어요'] },
];
// squash a part in x and z about the origin (for an oval from a circle), fixing normals and bounds
function squash(p, sx, sz) {
  for (let i = 0; i < p.positions.length; i += 3) {
    p.positions[i] *= sx; p.positions[i + 2] *= sz;
    let nx = p.normals[i] / sx, ny = p.normals[i + 1], nz = p.normals[i + 2] / sz; const l = Math.hypot(nx, ny, nz) || 1;
    p.normals[i] = nx / l; p.normals[i + 1] = ny / l; p.normals[i + 2] = nz / l;
  }
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]); }
  p.box = { min, max }; return p;
}
const PAGES = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="170"><rect width="256" height="170" fill="#f3e9cf"/><rect x="125" width="6" height="170" fill="#d8c9a2"/>${[0, 1].map((s) => [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<rect x="${s ? 142 : 16}" y="${20 + i * 15}" width="${i === 8 ? 40 : 96 - (i % 3) * 8}" height="4" rx="2" fill="#9d8f78"/>`).join('')).join('')}<rect x="150" y="20" width="84" height="46" rx="4" fill="#b9d8e6"/><circle cx="170" cy="36" r="8" fill="#f2d98a"/><path d="M152 66 l22 -18 l16 12 l14 -10 l28 16z" fill="#a9cba0"/></svg>`;

export default async function make({ w: W, d: D, h: H, variant }) {
  const look = LOOKS[variant % LOOKS.length];
  const WOOD = 0, BAND = 1, RUBBER = 2, STEEL = 3, BRASS = 4, PAGES_M = 5, TAG = 6, COV1 = 7, COV2 = 8, COV3 = 9, SHADE = 10, LEAF = 11, CREAM = 12;
  const rx = W / 2, rz = D / 2, R = Math.max(rx, rz), sx = rx / R, sz = rz / R, s1 = { res: 1, seg: 1 };
  const top = H - 0.028, tt = 0.036; // top thickness
  // top: painted band (edge) + wood inlay on the surface, a lower rim ring
  squash(cylinder(BAND, 0, top - tt / 2, 0, R, tt, { seg: 56, bevel: 0.012, res: 1 }), sx, sz);
  squash(cylinder(WOOD, 0, top - 0.003, 0, R - 0.014, 0.007, { seg: 56, bevel: 0.002, res: 1, uv: 1.2 }), sx, sz);
  squash(cylinder(BAND, 0, top - tt - 0.016, 0, R * 0.74, 0.03, { seg: 40, bevel: 0.01, res: 1 }), sx, sz); // underside boss
  // column, collar, base
  cylinder(BAND, 0, (top - tt) / 2 + 0.03, 0, 0.055, top - tt - 0.04, { seg: 20, bevel: 0.004, res: 0.3 });
  cylinder(BAND, 0, top - tt - 0.035, 0, 0.085, 0.03, { seg: 20, bevel: 0.008, res: 1 });
  cylinder(STEEL, 0, 0.12, 0, 0.0575, 0.012, { seg: 20, res: 1 }); // a steel trim ring
  const footR = Math.min(rx, rz) * 0.62;
  if (look.base === 'disc') {
    cylinder(BAND, 0, 0.02, 0, footR * 0.62, 0.04, { seg: 32, bevel: 0.012, res: 1 });
    cylinder(RUBBER, 0, 0.004, 0, footR * 0.62 + 0.004, 0.008, { seg: 32, bevel: 0.003, res: 1 });
    cylinder(BAND, 0, 0.055, 0, 0.1, 0.03, { seg: 20, bevel: 0.01, res: 1 });
  } else {
    cylinder(BAND, 0, 0.035, 0, 0.1, 0.07, { seg: 20, bevel: 0.015, res: 1 });
    const n = look.base;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 360 + (n === 4 ? 45 : 0), ar = (a * Math.PI) / 180, len = footR, cx = Math.sin(ar) * (len / 2 + 0.03), cz = Math.cos(ar) * (len / 2 + 0.03);
      const sp = roundedBox(BAND, 0, 0.026, 0, 0.055, 0.04, len, 0.015, { uv: 0.3, res: 0.2, seg: 2 }); transform(sp, { rotY: a, move: [cx, 0, cz] });
      const cap = roundedBox(RUBBER, 0, 0.007, 0, 0.06, 0.014, 0.06, 0.006, s1); transform(cap, { move: [0, 0, len - 0.02], rotY: 0 }); transform(cap, { rotY: a, move: [Math.sin(ar) * 0.03, 0, Math.cos(ar) * 0.03] });
    }
  }
  // cable grommet and number tag on the top
  cylinder(BRASS, 0.0, top + 0.0005, -rz * 0.18, 0.028, 0.002, { seg: 20, res: 1 }); cylinder(RUBBER, 0, top + 0.0012, -rz * 0.18, 0.02, 0.002, { seg: 16, res: 1 });
  decal(TAG, 0, top + 0.0012, rz * 0.55, 0.2, 0.0875, 'up');
  // things on the table: an open book, a book stack, a pencil cup, a plant, a bookend and book, a mug and a notebook
  const bx = -rx * 0.42, bzz = rz * 0.2; // open book, slightly turned
  roundedBox(COV1, bx, top + 0.006, bzz, 0.3, 0.012, 0.21, 0.004, s1);
  decal(PAGES_M, bx, top + 0.0128, bzz, 0.28, 0.186, 'up');
  const lay = (m, x, y, z, w, h, d, rot = 0) => { const b = roundedBox(m, x, y, z, w, h, d, Math.min(0.004, h / 2 - 0.0005), s1); if (rot) transform(b, { rotY: rot, about: [x, y, z] }); return b; };
  const stackX = rx * 0.34, stackZ = -rz * 0.38; // a flat pile of two books with a bookmark ribbon
  let y = top;
  for (const [m, w, h, a] of [[COV2, 0.21, 0.016, 8], [COV3, 0.19, 0.012, -6]]) { lay(m, stackX, y + h / 2, stackZ, w, h, w * 0.72, a); lay(CREAM, stackX + 0.002, y + h / 2, stackZ + 0.0, w - 0.012, h - 0.006, w * 0.72 + 0.004, a); y += h; }
  lay(COV1, stackX + 0.02, y + 0.001, stackZ + 0.09, 0.006, 0.002, 0.08, 8); // ribbon
  const cx = -rx * 0.2, cz = -rz * 0.45; // a pencil case with a zip, two pencils and an eraser
  lay(BAND, cx, top + 0.014, cz, 0.2, 0.028, 0.07, -4); lay(STEEL, cx, top + 0.0285, cz, 0.17, 0.001, 0.006, -4);
  cylinder(BRASS, cx + 0.12, top + 0.004, cz + 0.06, 0.0035, 0.17, { axis: 'x', seg: 6, res: 1 }); cylinder(COV2, cx + 0.12, top + 0.004, cz + 0.075, 0.0035, 0.16, { axis: 'x', seg: 6, res: 1 });
  lay(CREAM, cx - 0.08, top + 0.008, cz + 0.1, 0.034, 0.016, 0.016, 12);
  const mx = rx * 0.56, mz = rz * 0.18; // a mug on a coaster (28 mm tall)
  cylinder(BRASS, mx, top + 0.0015, mz, 0.05, 0.003, { seg: 20, res: 1 }); cylinder(BAND, mx, top + 0.017, mz, 0.034, 0.028, { seg: 16, bevel: 0.004, res: 1 }); lay(BAND, mx + 0.042, top + 0.017, mz, 0.014, 0.018, 0.006);
  if (look.lamp) { // sticky note pad and a small ruler
    lay(SHADE, rx * 0.1, top + 0.008, -rz * 0.2, 0.076, 0.016, 0.076, 14); lay(COV1, -rx * 0.55, top + 0.002, rz * 0.5, 0.3, 0.003, 0.03, -80);
  } else lay(COV3, rx * 0.12, top + 0.01, -rz * 0.2, 0.15, 0.02, 0.105, -12); // a notebook
  const pages = await drawing(PAGES, 256, 170);
  return {
    materials: [{ name: 'Wood', texture: 0 }, { name: 'Band', texture: 1 }, { name: 'Rubber', color: [0.34, 0.33, 0.32, 1] }, { name: 'Steel', color: [0.74, 0.75, 0.77, 1] }, { name: 'Brass', color: [0.84, 0.72, 0.46, 1] }, { name: 'Pages', texture: 2 }, { name: 'Tag', texture: 3 },
      { name: 'Cover1', color: [0.62, 0.74, 0.82, 1] }, { name: 'Cover2', color: [0.92, 0.72, 0.74, 1] }, { name: 'Cover3', color: [0.88, 0.82, 0.58, 1] }, { name: 'Shade', color: [0.96, 0.86, 0.6, 1] }, { name: 'Leaf', color: [0.58, 0.72, 0.52, 1] }, { name: 'Paper', color: [0.96, 0.93, 0.85, 1] }],
    textures: [await woodTexture(look.wood, { size: 256 }), await paintTexture(look.paint), pages, await labelTexture([{ text: look.tag[0], size: 44, color: '#c0605a' }, { text: look.tag[1], size: 30 }], { out: [160, 70] })],
  };
}

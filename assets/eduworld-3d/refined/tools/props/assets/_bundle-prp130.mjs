// prp130: console table family. Preserve the ivory worktop, blue-grey frame, and
// oak-toned lower shelf found on the corresponding source models.
import sharp from 'sharp';
import { box, cylinder, decal, roundedBox } from '../../kit.mjs';
import { PALETTE as P, WOODS, labelTexture, paintTexture, woodTexture } from '../../style.mjs';

const M = { top: 0, frame: 1, shelf: 2, steel: 3, rubber: 4, label: 5, teal: 6, blush: 7, butter: 8 };
const ORIGINAL = { top: [236, 229, 213], frame: [162, 181, 185], shelf: [208, 180, 143] };
const linear = (n) => n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
const fromSrgb = (rgb) => rgb.map((n) => linear(n / 255));
const ratio = (target, base) => target.map((n, i) => linear(n / 255) / linear(base[i] / 255));

const round = (m, x, y, z, w, h, d, r = 0.005, opts = {}) =>
  roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 0.5, uv: 0.5, ...opts });
const bolt = (x, y, z, side = 1, size = 0.009) => {
  cylinder(M.steel, x, y, z, size / 2, 0.0025, { axis: 'z', seg: 8, res: 1 });
  // A narrow, shallow slot makes each small round fastener read clearly.
  box(M.rubber, x, y, z + side * 0.0014, size * 0.48, 0.0012, 0.0006);
};

function frontLabel(x, y, z, width = 0.22) {
  round(M.frame, x, y, z, width + 0.012, 0.054, 0.006, 0.004, { res: 1 });
  decal(M.label, x, y, z + 0.0034, width, 0.044, '+z');
}

function feet(x, z, postW, postD) {
  round(M.rubber, x, 0.008, z, postW + 0.012, 0.016, postD + 0.012, 0.005, { res: 1 });
  round(M.frame, x, 0.019, z, postW + 0.004, 0.008, postD + 0.004, 0.003, { res: 1 });
}

function tabletop(W, D, H) {
  // The source has a broad, plain ivory slab. A rounded edge band and softened
  // corners refine it while the outer bounds stay at the catalog dimensions.
  round(M.top, 0, H - 0.025, 0, W, 0.05, D, 0.013, { seg: 2, res: 0.22, uv: 1 });
  round(M.top, 0, H - 0.046, 0, W - 0.018, 0.008, D - 0.018, 0.004, { res: 0.3 });
}

function plainBalanced(W, D, H) {
  const legW = 0.032, legD = 0.032;
  const lx = W / 2 - 0.052, lz = D / 2 - 0.047;
  const y0 = 0.022, y1 = H - 0.05, cy = (y0 + y1) / 2, legH = y1 - y0;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * lx, z = sz * lz;
    round(M.frame, x, cy, z, legW, legH, legD, 0.006, { res: 0.55 });
    feet(x, z, legW, legD);
    // A compact corner shoe and a pair of flush fixing heads at the top joint.
    round(M.frame, x, H - 0.063, z, legW + 0.012, 0.021, legD + 0.012, 0.004, { res: 0.8 });
    bolt(x, H - 0.067, z + sz * (legD / 2 + 0.006), sz);
  }
  // Narrow apron rails keep the top supported while preserving the original
  // open, four-post silhouette from the front and rear.
  const railY = H - 0.083;
  for (const sz of [-1, 1]) {
    const z = sz * lz;
    round(M.frame, 0, railY, z, W - 2 * lx - legW * 0.28, 0.024, 0.021, 0.006, { res: 0.65 });
    for (const sx of [-1, 1]) bolt(sx * (W / 2 - 0.11), railY, z + sz * 0.011, sz);
  }
  for (const sx of [-1, 1])
    round(M.frame, sx * lx, railY, 0, 0.021, 0.024, D - 2 * lz - legD * 0.3, 0.006, { res: 0.65 });
  // One discreet key hook is attached underneath the front right rail.
  const hx = W / 2 - 0.16, hz = D / 2 - 0.073;
  round(M.steel, hx, H - 0.107, hz, 0.032, 0.009, 0.009, 0.003, { res: 1 });
  round(M.steel, hx, H - 0.126, hz, 0.009, 0.035, 0.009, 0.004, { res: 1 });
  round(M.steel, hx - 0.01, H - 0.143, hz, 0.028, 0.009, 0.009, 0.004, { res: 1 });
  frontLabel(0, H - 0.084, D / 2 - 0.016);
}

function modularShelf(W, D, H) {
  const panelW = 0.10, panelD = D - 0.027, panelH = H - 0.05;
  const lx = W / 2 - panelW / 2 - 0.008;
  for (const sx of [-1, 1]) {
    const x = sx * lx;
    round(M.frame, x, panelH / 2 + 0.025, 0, panelW, panelH, panelD, 0.008, { res: 0.32 });
    round(M.rubber, x, 0.008, 0, panelW + 0.008, 0.016, panelD * 0.94, 0.005, { res: 0.5 });
    // Shallow panel seam and visible rail attachment bolts on each end cheek.
    for (const sz of [-1, 1]) {
      round(M.frame, x, 0.11, sz * (panelD / 2 - 0.004), panelW * 0.58, 0.008, 0.003, 0.002, { res: 1 });
      bolt(x, H - 0.105, sz * (panelD / 2 + 0.0004), sz, 0.008);
      bolt(x, 0.267, sz * (panelD / 2 + 0.0004), sz, 0.008);
    }
  }
  const braceY = H * 0.735;
  round(M.frame, 0, braceY, D / 2 - 0.045, W - 2 * panelW - 0.02, 0.025, 0.024, 0.006, { res: 0.45 });
  round(M.frame, 0, H - 0.082, 0, W - 2 * panelW - 0.012, 0.024, 0.026, 0.006, { res: 0.45 });
  frontLabel(0, H - 0.083, D / 2 - 0.02);

  // The original tan lower board remains a warm oak shelf, with a soft edge,
  // underside support cleats and four small fixing heads.
  const shelfW = W - 0.12, shelfD = D * 0.55, shelfY = H * 0.333;
  round(M.shelf, 0, shelfY, 0, shelfW, 0.036, shelfD, 0.009, { seg: 2, res: 0.3, uv: 0.7 });
  for (const sx of [-1, 1]) {
    round(M.frame, sx * (shelfW / 2 - 0.02), shelfY - 0.027, 0, 0.024, 0.018, shelfD - 0.02, 0.004, { res: 0.45 });
    for (const sz of [-1, 1]) bolt(sx * (shelfW / 2 - 0.035), shelfY + 0.018, sz * (shelfD / 2 - 0.018), sz, 0.0075);
  }
  // A small tidy stack gives the modular shelf a clear, everyday purpose.
  const bookX = -shelfW * 0.23, bookZ = -shelfD * 0.18;
  round(M.teal, bookX, shelfY + 0.023, bookZ, 0.115, 0.018, 0.108, 0.003, { res: 1 });
  round(M.blush, bookX + 0.014, shelfY + 0.041, bookZ + 0.004, 0.104, 0.017, 0.098, 0.003, { res: 1 });
  round(M.top, bookX + 0.014, shelfY + 0.050, bookZ + 0.004, 0.096, 0.002, 0.002, 0.0008, { res: 1 });
}

function reinforcedShelf(W, D, H) {
  const postW = 0.027, postD = 0.027;
  const lx = W / 2 - 0.066, lz = D / 2 - 0.045;
  const y0 = 0.022, y1 = H - 0.05, legH = y1 - y0, cy = (y0 + y1) / 2;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * lx, z = sz * lz;
    round(M.frame, x, cy, z, postW, legH, postD, 0.005, { res: 0.55 });
    feet(x, z, postW, postD);
    round(M.frame, x, H - 0.064, z, postW + 0.01, 0.02, postD + 0.01, 0.004, { res: 0.8 });
    bolt(x, H - 0.067, z + sz * (postD / 2 + 0.005), sz, 0.008);
    // Extra low side rails are the reinforced variant's visible second tier.
    round(M.frame, x, 0.095, 0, 0.021, 0.021, D - 2 * lz + postD, 0.005, { res: 0.6 });
  }
  const railY = H * 0.75;
  for (const sz of [-1, 1])
    round(M.frame, 0, railY, sz * lz, 2 * lx - postW, 0.023, 0.021, 0.005, { res: 0.45 });
  round(M.frame, 0, H - 0.084, 0, 2 * lx - postW, 0.024, 0.024, 0.006, { res: 0.45 });
  frontLabel(0, H - 0.084, D / 2 - 0.018);

  const shelfW = W - 0.12, shelfD = D * 0.49, shelfY = H * 0.335;
  round(M.shelf, 0, shelfY, 0, shelfW, 0.034, shelfD, 0.008, { seg: 2, res: 0.3, uv: 0.7 });
  for (const sx of [-1, 1]) {
    round(M.frame, sx * (shelfW / 2 - 0.018), shelfY - 0.026, 0, 0.022, 0.018, shelfD - 0.015, 0.004, { res: 0.45 });
    for (const sz of [-1, 1]) bolt(sx * (shelfW / 2 - 0.03), shelfY + 0.016, sz * (shelfD / 2 - 0.016), sz, 0.0075);
  }
  // Matching stacked books, tucked toward the left so most of the oak board stays visible.
  const bookX = -shelfW * 0.25, bookZ = -shelfD * 0.14;
  round(M.butter, bookX, shelfY + 0.021, bookZ, 0.12, 0.016, 0.102, 0.003, { res: 1 });
  round(M.teal, bookX + 0.012, shelfY + 0.039, bookZ + 0.004, 0.108, 0.016, 0.094, 0.003, { res: 1 });
  round(M.top, bookX + 0.012, shelfY + 0.047, bookZ + 0.004, 0.099, 0.002, 0.002, 0.0008, { res: 1 });
}

async function materials() {
  const label = await labelTexture([{ text: '콘솔 테이블', size: 41 }, { text: '함께 두는 작은 자리', size: 28, color: '#566d75' }], {
    width: 320, height: 112, paper: '#fffaf0', border: '#a2b5b9', radius: 12, out: [256, 96],
  });
  const opaqueLabel = {
    mime: 'image/jpeg',
    data: await sharp(label.data).flatten({ background: '#fffaf0' }).jpeg({ quality: 90, chromaSubsampling: '4:4:4' }).toBuffer(),
  };
  return {
    materials: [
      { name: 'Original warm ivory worktop', texture: 0, color: [...ratio(ORIGINAL.top, P.white), 1] },
      { name: 'Original blue grey powder coated frame', texture: 0, color: [...ratio(ORIGINAL.frame, P.white), 1] },
      { name: 'Original warm oak shelf', texture: 1, color: [...ratio(ORIGINAL.shelf, WOODS.oak.base), 1] },
      { name: 'Satin steel fasteners and key hook', color: [...fromSrgb(P.steel), 1] },
      { name: 'Soft rubber foot pads', color: [...fromSrgb(P.charcoal), 1] },
      { name: 'Shared Korean console label', texture: 2 },
      { name: 'Teal book cover', color: [...fromSrgb(P.teal), 1] },
      { name: 'Blush book cover', color: [...fromSrgb(P.blush), 1] },
      { name: 'Butter book cover', color: [...fromSrgb(P.butter), 1] },
    ],
    textures: [
      await paintTexture(P.white, { seed: 130, size: 128, chips: 1, under: P.white }),
      await woodTexture('oak', { seed: 130, size: 128, marks: true }),
      opaqueLabel,
    ],
    bake: { strength: 0.42, far: 0.22 },
  };
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  tabletop(W, D, H);
  if (row.short.includes('console-table-001')) plainBalanced(W, D, H);
  else if (row.short.includes('console-table-003')) modularShelf(W, D, H);
  else if (row.short.includes('console-table-002')) reinforcedShelf(W, D, H);
  else throw new Error(`Unexpected prp130 console table: ${row.short}`);
  return materials();
}

// Kitchen wall cabinets and matching islands. Preserve the original closed
// 2 / 4 / 3-door layouts, +z fronts, wood carcasses, and ivory horizontal panels.
import { box, cylinder } from '../../kit.mjs';
import { M, materialsFor } from './_bundle-prp085-materials.mjs';
import { soft, pull, sticker, counterTop } from './_bundle-prp085-geometry.mjs';

function verticalGrain(part) {
  for (let i = 0; i < part.uvs.length; i += 2) {
    [part.uvs[i], part.uvs[i + 1]] = [part.uvs[i + 1], part.uvs[i]];
  }
  return part;
}

function carcass(W, D, z, count, back) {
  const t = 0.045, mid = 0.39, height = 0.78;
  // The original ivory shelf ends remain visible on the wood sides and rear.
  for (const y of [t / 2, mid, height - t / 2]) {
    soft(M.IVORY, 0, y, z, W, t, D, 0.0035, { res: 0.3 });
  }
  for (const [lo, hi] of [[t, mid - t / 2], [mid + t / 2, height - t]]) {
    const cy = (lo + hi) / 2, h = hi - lo;
    for (const sign of [-1, 1]) {
      verticalGrain(soft(M.WOOD, sign * (W / 2 - t / 2), cy, z, t, h, D, 0.003, { uv: 0.7 }));
    }
    verticalGrain(soft(M.WOOD, 0, cy, back + t / 2 + 0.004, W - 2 * t, h, t, 0.003, { uv: 0.85, res: 0.3 }));
    for (let i = 1; i < count; i++) {
      box(M.WOOD, -W / 2 + W / count * i, cy, z, t, h, D - 0.02, { uv: 0.7 });
    }
    // Countersunk assembly heads and a fine edge joint on the rear panels.
    for (const x of [-W / 2 + 0.075, W / 2 - 0.075]) {
      for (const y of [lo + 0.04, hi - 0.04]) {
        sticker(M.WOOD_INK, 'screw', x, y, back + 0.0034, 0.014, 0.014, '-z');
      }
    }
  }
  sticker(M.PAPER, 'maker', -W / 2 + 0.16, 0.115, back + 0.0033, 0.145, 0.041, '-z');
}

function doors({ W, count, scaleX, frontZ, outerZ, island }) {
  const cell = W / count, margin = 0.0125 * scaleX, thickness = 0.035;
  const labels = count === 2 ? ['dishes', 'cups'] : count === 3 ? ['dishes', 'bowls', 'tools'] : ['dishes', 'cups', 'bowls', 'tools'];
  for (let i = 0; i < count; i++) {
    const cx = -W / 2 + cell * (i + 0.5), width = cell - 2 * margin;
    soft(M.PAINT, cx, 0.39, frontZ - thickness / 2, width, 0.755, thickness, 0.008, { seg: 2, res: 0.3 });
    // A fine routed perimeter is drawn in neutral white, tinted by this exact
    // model's original enamel colour, including the door's broad front face.
    const face = { x: cx, y: 0.39, z: frontZ + 0.0004, w: width - 0.018, h: 0.737 };
    // FACE uses a dedicated 0..1 texture, so no atlas remapping here.
    sticker(M.FACE, [0, 0, 512, 512], face.x, face.y, face.z, face.w, face.h);
    const hx = cx + cell * 0.27, hy = 0.39;
    const pullHeight = !island && count === 4 ? 0.14 : 0.16;
    pull(hx, hy, frontZ, outerZ, pullHeight, 0.0065);
    // The two mounting pads give the pull a proper attachment to the door.
    for (const y of [hy - pullHeight / 2 + 0.015, hy + pullHeight / 2 - 0.015]) {
      cylinder(M.METAL, hx, y, frontZ + 0.0025, 0.010, 0.005, { axis: 'z', seg: 8, res: 1 });
      sticker(M.METAL_INK, 'screw', hx, y, frontZ + 0.0052, 0.009, 0.009);
    }
    const labelW = Math.min(0.145, width * 0.49), labelH = labelW * 72 / 256;
    soft(M.IVORY, cx, 0.638, frontZ + 0.0018, labelW + 0.006, labelH + 0.005, 0.003, 0.0014, { res: 1 });
    sticker(M.PAPER, labels[i], cx, 0.638, frontZ + 0.0035, labelW, labelH);
    // Small hinge knuckles in the left reveal and resilient closing bumpers.
    for (const y of [0.17, 0.61]) {
      cylinder(M.METAL, cx - width / 2 - 0.002, y, frontZ - 0.005, 0.0035, 0.032, { seg: 8, axis: 'y', res: 1 });
      box(M.RUBBER, cx + width / 2 - 0.006, y, frontZ - thickness - 0.001, 0.007, 0.007, 0.003);
    }
  }
}

function wallMounts(W, back) {
  for (const x of [-W * 0.32, W * 0.32]) {
    soft(M.METAL, x, 0.665, back + 0.0014, 0.06, 0.077, 0.002, 0.0008, { res: 1 });
    sticker(M.METAL_INK, 'keyhole', x, 0.672, back + 0.00025, 0.035, 0.042, '-z');
    for (const dx of [-0.021, 0.021]) {
      sticker(M.METAL_INK, 'screw', x + dx, 0.645, back + 0.0002, 0.011, 0.011, '-z');
    }
  }
}

function teaTowel(W, depthScale) {
  const sideX = W / 2, x = sideX + 0.031, y = 0.642, z = -0.04 * depthScale;
  // Rail fits entirely underneath the existing worktop overhang.
  for (const dz of [-0.157, 0.157]) {
    cylinder(M.METAL, sideX + 0.014, y, z + dz, 0.006, 0.028, { axis: 'x', seg: 8, res: 1 });
  }
  cylinder(M.METAL, x, y, z, 0.007, 0.33, { axis: 'z', seg: 8, res: 1 });
  soft(M.CLOTH, x + 0.006, y - 0.116, z + 0.012, 0.013, 0.24, 0.222, 0.006, { res: 0.4 });
  soft(M.CLOTH, x + 0.013, y - 0.073, z + 0.008, 0.013, 0.152, 0.222, 0.0055, { res: 0.4 });
  sticker(M.IVORY_INK, 'stitch', x + 0.0131, y - 0.207, z + 0.012, 0.203, 0.026, '+x');
  sticker(M.IVORY_INK, 'stitch', x + 0.0197, y - 0.132, z + 0.008, 0.203, 0.022, '+x');
  sticker(M.PAPER, 'care', sideX + 0.0005, 0.704, z, 0.092, 0.026, '+x');
}

export default async function make(row) {
  const { w: W, d: D, h: H, short } = row;
  const island = short.includes('kitchen-island');
  const { materials, textures, look } = await materialsFor(short, island);
  const xs = W / (island ? 1.8 : 1.25), ds = D / (island ? 0.98 : 0.388);
  const bodyW = island ? 1.6 * xs : W;
  const bodyD = (island ? 0.8 : 0.32) * ds;
  const bodyZ = island ? 0 : -0.034 * ds;
  const back = bodyZ - bodyD / 2;
  const doorFront = (island ? 0.4295 : 0.1555) * ds;
  const pullFront = (island ? 0.468 : 0.194) * ds;
  carcass(bodyW, bodyD, bodyZ, look.doors, back);
  doors({ W: bodyW, count: look.doors, scaleX: xs, frontZ: doorFront, outerZ: pullFront, island });
  // A discreet stock-and-care marker on the right gable uses the same warm
  // paper and cabinet colour code as the maker's mark, without changing shape.
  sticker(M.PAPER, 'maker', bodyW / 2, 0.615, bodyZ, 0.12, 0.034, '+x');
  if (island) {
    counterTop(W, D, H);
    teaTowel(bodyW, ds);
  } else {
    wallMounts(bodyW, back);
  }
  return { materials, textures, bake: { strength: 0.32, far: 0.19, rays: 40 } };
}

import { M, ORIGINALS, materialsFor } from './_bundle-prp078-materials.mjs';
import { soft, smallBox, tube, verticalWood, print, screw, plateStack, mug, takeawayCup, tray, napkins, bag, orderBox } from './_bundle-prp078-geometry.mjs';

function servingCart({ w: W, d: D, h: H }, look) {
  const sx = W / 0.99, sz = D / 0.5, centre = 0.07 * sx, width = 0.85 * sx;
  const px = [-0.305 * sx, 0.445 * sx], pz = [-0.2 * sz, 0.2 * sz];
  const surfaces = Array.from({ length: look.shelves }, (_, i) => 0.1953 + i * 0.62 / (look.shelves - 1));
  for (const x of px) for (const z of pz) {
    tube(M.FRAME, x, 0.4828, z, 0.018, 0.73, 'y', 10);
    tube(M.STEEL, x, 0.15, z, 0.021, 0.012, 'y', 10);
    soft(M.FRAME, x, 0.849, z, 0.034, 0.012, 0.034, 0.004);
  }
  // Keep the original projecting left handgrip and offset tray footprint.
  const gripX = -W / 2 + 0.07 * sx;
  soft(M.FRAME, gripX, H - 0.0156, 0, 0.14 * sx, 0.0312, 0.036, 0.009);
  for (let i = 0; i < 4; i++) smallBox(M.RUBBER, gripX - 0.035 * sx + i * 0.021 * sx, H - 0.0156, 0.0181, 0.0024, 0.016, 0.001);
  tube(M.STEEL, -0.356 * sx, H - 0.019, 0, 0.019, 0.009, 'x', 10);

  // Rubber tyres, hub caps, offset caster forks and two foot-operated brakes.
  for (const [ix, x0] of [-0.295 * sx, 0.435 * sx].entries()) for (const [iz, z] of [-0.19 * sz, 0.19 * sz].entries()) {
    const y = 0.0435;
    tube(M.RUBBER, x0, y, z, 0.0435, 0.033, 'x', 12);
    for (const side of [-1, 1]) tube(M.FRAME, x0 + side * 0.017, y, z, 0.023, 0.002, 'x', 10);
    tube(M.STEEL, x0 + 0.019, y, z, 0.008, 0.003, 'x', 8);
    smallBox(M.FRAME, x0, 0.104, z, 0.018, 0.056, 0.023);
    tube(M.STEEL, x0, 0.128, z, 0.021, 0.008, 'y', 10);
    if (iz === 1) {
      soft(M.STEEL, x0, 0.084, z + 0.023, 0.027, 0.009, 0.026, 0.003);
      smallBox(M.RUBBER, x0, 0.089, z + 0.025, 0.02, 0.002, 0.017);
    }
  }

  surfaces.forEach((top, i) => {
    soft(M.IVORY, centre, top - 0.0175, 0, width, 0.035, D, 0.008, 0.36);
    for (const side of [-1, 1]) {
      const z = side * (D / 2 - 0.015 * sz);
      soft(M.RAIL, centre, top + 0.0225, z, width, 0.045, 0.025 * sz, 0.005, 0.42);
      for (const x of px) {
        smallBox(M.STEEL, x, top - 0.014, z, 0.023, 0.024, 0.019);
      }
    }
    // A paper maintenance tag and a narrow rolled shelf-edge seam.
    print(i === look.shelves - 1 ? 0 : i === 0 ? 1 : 2, centre, top + 0.022, D / 2 - 0.0018 * sz, 0.147, 0.033);
    if (i < look.shelves - 1) {
      const base = top + 0.001;
      if (i === 0) {
        tray(centre - width * 0.2, base, 0.009, width * 0.35, D * 0.54);
        mug(centre - width * 0.255, base + 0.011, 0.016);
        mug(centre - width * 0.105, base + 0.011, -0.021, M.MINT);
        napkins(centre + width * 0.26, base, 0.025, 0.16, 0.12);
      } else if (i === 1) {
        plateStack(centre - width * 0.22, base, 0.005, 0.078, 3);
        orderBox(centre + width * 0.2, base, -0.015, 0.17, i + 1);
      } else {
        takeawayCup(centre - 0.13, base, 0.012, M.BLUSH, 3);
        takeawayCup(centre + 0.015, base, -0.035, M.MINT, 4);
        napkins(centre + 0.24, base, 0.035, 0.13, 0.095);
      }
    }
  });
  // The top remains below its original rail/handle height: only shallow crockery and folded linen.
  const top = surfaces.at(-1);
  plateStack(centre - width * 0.24, top + 0.001, 0, 0.073, 3);
  napkins(centre + width * 0.23, top + 0.001, 0.018, 0.18, 0.125);
  print(30, centre + width * 0.23, top + 0.016, 0.018, 0.105, 0.0525, 'up');
}

function pickupShelf({ w: W, d: D, h: H }, look) {
  const n = look.columns, t = 0.045, pitch = (H - t) / 3, zFront = D / 2;
  const boardYs = Array.from({ length: 4 }, (_, i) => i * pitch);
  // Same two/three/four-column open front, warm wooden sides/dividers/back, and ivory shelves.
  const uprights = [-W / 2 + t / 2, ...Array.from({ length: n - 1 }, (_, i) => -W / 2 + (i + 1) * W / n), W / 2 - t / 2];
  uprights.forEach((x) => verticalWood(x, H / 2, 0, t, H, D));
  for (let r = 0; r < 3; r++) {
    const low = boardYs[r] + t, high = boardYs[r + 1];
    verticalWood(0, (low + high) / 2, -D / 2 + t / 2, W - 2 * t, high - low, t);
    // Small rear assembly screws stay inside the catalog footprint.
    for (const x of [-W / 2 + 0.09, W / 2 - 0.09]) screw(x, low + 0.022, -D / 2 + 0.0018, '-z');
  }
  boardYs.forEach((y) => {
    for (let c = 0; c < n; c++) {
      const left = c === 0 ? -W / 2 + t : -W / 2 + c * W / n + t / 2;
      const right = c === n - 1 ? W / 2 - t : -W / 2 + (c + 1) * W / n - t / 2;
      soft(M.IVORY, (left + right) / 2, y + t / 2, -0.0015, right - left, t, D - 0.003, 0.005, 0.4);
    }
  });

  for (const x of uprights) for (const y of [0.11, pitch + 0.1, 2 * pitch + 0.1, H - 0.09]) {
    screw(x, y, zFront - 0.0017);
  }
  // A modest hanging pickup sign fits entirely within the original upper opening.
  soft(M.PAPER, 0, H - 0.091, zFront - 0.014, 0.32, 0.075, 0.012, 0.007);
  print(4, 0, H - 0.091, zFront - 0.0075, 0.306, 0.065);
  for (const x of [-0.12, 0.12]) smallBox(M.BRASS, x, H - 0.044, zFront - 0.014, 0.01, 0.025, 0.008);

  for (let r = 0; r < 3; r++) for (let c = 0; c < n; c++) {
    const x = -W / 2 + (c + 0.5) * W / n, surface = boardYs[r] + t, cellW = W / n - t;
    const number = (2 - r) * n + c + 1;
    const edgeY = boardYs[r] + t / 2;
    // Brass clips, printed collection numbers and thin shelf-liner seams.
    smallBox(M.BRASS, x, edgeY, zFront - 0.0021, 0.057, 0.036, 0.001);
    print(8 + number - 1, x, edgeY, zFront - 0.0014, 0.051, 0.032);
    for (const side of [-1, 1]) smallBox(M.STEEL, x + side * (cellW / 2 - 0.012), surface + 0.028, -0.03, 0.008, 0.009, 0.014);

    // Keep the wide variants airy like the originals: every cubby still has a number tag,
    // while a curated handful carries the heavier takeaway display pieces.
    const decorate = n === 3 ? (r * n + c) % 3 === 0 : n === 4 ? (r * n + c) % 6 === 0 : true;
    if (!decorate) continue;

    const style = (r + c) % 4;
    if (style === 0) {
      bag(x - cellW * 0.09, surface + 0.001, 0.018, Math.min(0.145, cellW * 0.59), 0.198 + (c % 2) * 0.018, number);
      if (cellW > 0.35) takeawayCup(x + cellW * 0.28, surface + 0.001, 0.02, M.MINT, number);
    } else if (style === 1) {
      tray(x, surface + 0.001, 0.01, Math.min(cellW * 0.86, 0.29), 0.19);
      takeawayCup(x - Math.min(0.064, cellW * 0.19), surface + 0.012, 0.005, M.MINT, number);
      takeawayCup(x + Math.min(0.064, cellW * 0.19), surface + 0.012, -0.015, M.BLUSH, number);
    } else if (style === 2) {
      orderBox(x, surface + 0.001, 0, Math.min(0.19, cellW * 0.73), number);
      napkins(x, surface + 0.071, 0.005, 0.105, 0.075);
    } else {
      // Leave some cubbies available, with a short friendly instruction card on the back.
      print(5, x, surface + 0.16, -D / 2 + t + 0.001, Math.min(cellW * 0.78, 0.24), 0.055);
    }
  }
  // Recessed front scuff guards and a small inspection sticker on the right end panel.
  for (const x of [-W / 2 + t / 2, W / 2 - t / 2]) smallBox(M.RUBBER, x, 0.013, zFront - 0.0014, t * 0.72, 0.015, 0.001);
  print(29, W / 2 - 0.0005, 0.16, 0, 0.11, 0.055, '+x');
}

export default async function make(row) {
  const look = ORIGINALS[row.short];
  if (!look) throw new Error(`prp078: unknown asset ${row.short}`);
  const appearance = await materialsFor(look);
  if (look.shelves) servingCart(row, look);
  else pickupShelf(row, look);
  return { ...appearance, bake: { strength: 0.28, far: 0.15, rays: 32 } };
}

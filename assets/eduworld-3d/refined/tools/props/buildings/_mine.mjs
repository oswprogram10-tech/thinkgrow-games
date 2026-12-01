// Small shared extras for the town shops of this batch (own file). Everything works on the ctx that _cct.mjs' shop() passes to `extra`.
export const col = (c, name, rgb) => c.M[name] ?? (c.color(name, rgb), c.M[name]);
/** A little rooftop water tank on legs near the back of the hip roof (Korean classic). */
export function roofTank(c, x, z) {
  const { box, cylinder, M, wh, h, d } = c, rise = (h - wh - 0.06) * (1 - Math.abs(z) / (d / 2)), y0 = wh + 0.04 + Math.max(0, rise) - 0.05;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.metal, x + sx * 0.2, y0 + 0.07, z + sz * 0.2, 0.03, 0.14, 0.03);
  box(M.metal, x, y0 + 0.145, z, 0.5, 0.025, 0.5);
  cylinder(M.tank, x, y0 + 0.3, z, 0.25, 0.29, { seg: 10, res: 5 }); cylinder(M.white, x, y0 + 0.46, z, 0.27, 0.04, { seg: 10, res: 5 });
  cylinder(M.metal, x + 0.16, y0 + 0.22, z + 0.1, 0.02, 0.2, { seg: 6, res: 5 });
}
/** Flower bucket: a pail with blooms. */
export function bucket(c, x, z, kinds) {
  const { box, cylinder, M } = c;
  cylinder(M.metal, x, 0.13, z, 0.1, 0.26, { seg: 8, res: 5 }); box(M.leaf, x, 0.3, z, 0.17, 0.12, 0.17);
  kinds.forEach((k, i) => { const a = (i / kinds.length) * 6.28; box(k, x + Math.cos(a) * 0.05, 0.4 + (i % 2) * 0.04, z + Math.sin(a) * 0.05, 0.06, 0.06, 0.06); });
}
/** Vending machine against a wall face f: u along the wall, depth `dp`. */
export function vending(c, f, u, body, dp = 0.3) {
  const { M } = c, g = c.F(f), a = col(c, 'vbody', body), b = col(c, 'vglass', [226, 236, 240]), r = col(c, 'vred', [226, 120, 110]), bl = col(c, 'vblue', [120, 170, 214]), y = col(c, 'vyel', [244, 214, 120]);
  g.box(a, u, 0.82, dp / 2, 0.58, 1.64, dp); g.box(b, u, 1.18, dp + 0.004, 0.46, 0.7, 0.012);
  [[-0.14, r], [0, bl], [0.14, y]].forEach(([dx, m]) => [0, 1, 2].forEach((i) => g.box(m, u + dx, 0.98 + i * 0.22, dp + 0.014, 0.08, 0.15, 0.02)));
  g.box(M.dark, u, 0.38, dp + 0.004, 0.4, 0.1, 0.012); g.box(M.metal, u + 0.2, 0.7, dp + 0.004, 0.06, 0.12, 0.012);
  g.box(M.trim, u, 1.62, dp + 0.004, 0.5, 0.04, 0.012);
}
/** A pile of produce boxes. items: [[mat, x, y, z], ...] */
export const crates = (c, x, z, mats) => {
  const { box, M } = c;
  box(M.crate, x, 0.1, z, 0.46, 0.2, 0.28); box(M.crate, x + 0.02, 0.3, z, 0.4, 0.2, 0.26);
  mats.forEach((m, i) => box(m, x - 0.15 + (i % 4) * 0.1, (i < 4 ? 0.23 : 0.43), z, 0.09, 0.07, 0.09));
};

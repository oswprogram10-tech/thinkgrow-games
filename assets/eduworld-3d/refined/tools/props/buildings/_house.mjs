// A configurable town house: walls, plinth, roof, windows, door, porch and the lived-in details.
import { P, decal, kbox, cylinder, registry, commonColors, rgb, shade, mix, B, D, win, door, canopy, ac, utilities, pipeDown, gutter, mailbox, hipRoof, gable, roofY, chimney, tank, vent, plant, tree, bicycle, path, sign, atlas } from './_h.mjs';
import { brickTexture, plasterTexture, roofTexture, glassTexture, concreteTexture, sidingTexture } from '../../style.mjs';

/** cfg: wall {kind:'plaster'|'brick'|'siding', color}, roof {color, type:'gable'|'hip', pitch}, floors, trim, doorColor, shutter, ... */
export async function house(row, cfg) {
  const { w: W, d: D_, h: H } = row, R = registry(), I = R.id;
  const wallC = cfg.wall.color, roofC = cfg.roof.color, shut = cfg.shutter ?? P.sage;
  commonColors(R, { trim: cfg.trim ?? P.ivory, door: cfg.doorColor ?? P.teal, canopy: cfg.canopy ?? shade(roofC, 1.05), shutterDark: shade(shut, 0.8), redDark: [190, 110, 104], roofCap: shade(roofC, 0.85),
    chimney: cfg.chimney ?? [214, 158, 136], doorLight: [186, 212, 206], brass: P.brass, stone: [214, 208, 196], glow: [255, 240, 190], tank: [200, 218, 226], tankBand: [150, 176, 190], potRim: shade(P.clay, 1.08), trunk: [150, 118, 96], binGreen: [140, 188, 150], binBlue: [150, 186, 214], binLid: [96, 110, 116], bike: P.mint, shutter: shut, ...(cfg.colors || {}) });
  const wk = cfg.wall.kind;
  await R.tex('wall', wk === 'brick' ? brickTexture(wallC, { rows: 11, seed: cfg.seed ?? 81 }) : wk === 'siding' ? sidingTexture(wallC, { boards: 8, seed: cfg.seed ?? 95 }) : plasterTexture(wallC, { seed: cfg.seed ?? 91 }));
  await R.tex('roof', roofTexture(roofC, { rows: 8, seed: cfg.seed ?? 101 }));
  await R.tex('glass', glassTexture({ tint: cfg.glass ?? [182, 208, 220], curtain: cfg.curtain ?? P.ivory }));
  await R.tex('atlas', atlas(cfg.signs || {}));
  await R.tex('conc', concreteTexture(P.warmGrey, { joint: 0.5 }));
  const uvw = wk === 'brick' ? 1 : wk === 'siding' ? 1.2 : 2;
  const ox = cfg.ox ?? 0.2, zb = -D_ / 2 + (cfg.backIn ?? 0.28), zf = D_ / 2 - (cfg.frontIn ?? 0.6);
  const hx = W / 2 - ox, fl = cfg.floors ?? 1, wallH = cfg.wallH, fh = wallH / fl, cz = (zb + zf) / 2, wd = zf - zb;
  const cx = cfg.cx ?? 0;
  // body
  kbox(I.wall, cx, wallH / 2, cz, hx * 2, wallH, wd, { uv: uvw, res: 0.8 });
  kbox(I.conc, cx, 0.13, cz, hx * 2 + 0.07, 0.26, wd + 0.07, { uv: 1, res: 1 });
  if (fl > 1) for (let f = 1; f < fl; f++) kbox(I.trim, cx, f * fh, cz, hx * 2 + 0.05, 0.06, wd + 0.05);
  kbox(I.trim, cx, wallH - 0.02, cz, hx * 2 + 0.04, 0.05, wd + 0.04);
  for (const sx of [-1, 1]) for (const zz of [zb, zf]) kbox(I.trim, cx + sx * hx, wallH / 2, zz, 0.07, wallH, 0.07); // corner boards
  // roof
  const ey = wallH, rh = cfg.rise ?? (H - wallH), rw = hx * 2 + 2 * (W / 2 - hx), rd = D_ - (D_ / 2 - zf) * 0 ;
  let roof;
  const rz0 = zb - 0.0 - (cfg.backIn ?? 0.28) + 0.0 + (D_ / 2 + zb) * 0, rzF = zf + (cfg.eaveF ?? 0.4);
  const rCz = (-D_ / 2 + rzF) / 2, rD = rzF + D_ / 2;
  if (cfg.roof.type === 'hip') { hipRoof(R, I.roof, cx, ey, rCz, W, rD, rh, { ix: cfg.roof.ix ?? 0.9, iz: cfg.roof.iz ?? 0.9, uv: 1.2 }); roof = null; }
  else { gable(R, I.roof, I.wall, cx, ey, rCz, W, rD, rh, { ridge: 'x', uv: 1.2 }); roof = (z) => roofY(ey, rCz, rD, rh, z); }
  gutter(R, cx, ey - 0.06, rzF - 0.02, W - 0.1); gutter(R, cx, ey - 0.06, -D_ / 2 + 0.02, W - 0.1);
  pipeDown(R, cx + hx - 0.05, zf + 0.06, ey - 0.06); pipeDown(R, cx - hx + 0.05, zb - 0.06, ey - 0.06);
  // windows
  const wy = (f) => f * fh + (cfg.winY ?? 0.95) , ww = cfg.winW ?? 0.55, wh = cfg.winH ?? 0.7;
  (cfg.front || []).forEach(([u, f, o]) => win(R, '+z', zf, u, wy(f), ww, wh, { shutter: o?.shut ? shut : undefined, flowers: o?.fl, bars: o?.bars, ...(o?.ww ? {} : {}) }));
  (cfg.back || []).forEach(([u, f, o]) => win(R, '-z', zb, u, wy(f), ww, wh, { shutter: o?.shut ? shut : undefined, flowers: o?.fl }));
  (cfg.side || []).forEach(([z, f, o]) => { win(R, '+x', cx + hx, z, wy(f), ww, wh, { flowers: o?.fl }); win(R, '-x', cx - hx, z, wy(f), ww, wh, { flowers: o?.fl }); });
  // door, porch, steps
  const du = cfg.doorX ?? 0, dh = cfg.doorH ?? 1.5;
  door(R, zf, du, { h: dh, w: 0.82, leaf: I.door });
  const pw = cfg.porchW ?? 1.5, pd = cfg.porchD ?? (D_ / 2 - zf);
  kbox(I.conc, du, 0.07, zf + pd / 2, pw, 0.14, pd, { uv: 1 });
  kbox(I.conc, du, 0.035, zf + pd - 0.12, pw * 0.8, 0.07, 0.24, { uv: 1 });
  { const m = decal(I.atlas, du, 0.146, zf + Math.min(pd, 0.9) / 2, 0.55, 0.28, 'up'); m.uvs = [0, 0.75, 0.5, 0.75, 0.5, 0.5, 0, 0.5]; }
  canopy(R, zf, du, pw, dh + 0.42, Math.min(pd, 0.9) - 0.02, { posts: true });
  sign('+z', I.atlas, zf, du + 0.72, dh * 0.82, 0.052, 0.34, 0);
  sign('+z', I.atlas, zf, du + 0.72, dh * 0.82 - 0.2, 0.052, 0.3, 1);
  mailbox(R, '+z', zf, du - 0.8, 1.0);
  { const px = du - 0.62, pz = zf + 0.22; kbox(I.wood, px, 0.14 + 0.14, pz, 0.34, 0.28, 0.26); kbox(I.trim, px, 0.28 + 0.1, pz + 0.01, 0.26, 0.2, 0.2); kbox(I.trim, px, 0.57, pz, 0.05, 0.005, 0.27); sign('+z', I.atlas, pz + 0.1, px, 0.4, 0.003, 0.2, 2); }
  return { R, I, ex: { hx, zb, zf, cx, ey, roof, rCz, rD, fh, fl } };
}

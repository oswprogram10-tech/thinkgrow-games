import { box, cylinder, decal } from '../../kit.mjs';
import { PALETTE as P, glassTexture, concreteTexture, labelTexture, drawing } from '../../style.mjs';
import { ctx, plain, hex, bench, bin, planter } from './_tt.mjs';

export async function shelter(row, o) {
  const { w: W, d: D, h: H } = row, c = ctx(), m = plain(c);
  const glass = c.tex('Glass', await glassTexture({ seed: 112 })), conc = c.tex('Conc', await concreteTexture(P.warmGrey, { joint: 1.0 }));
  const sign = c.tex('Sign', await labelTexture([{ text: o.sign, size: 70, color: hex(o.accent, 0.78) }], { width: 640, height: 120, border: hex(o.accent), out: [512, 96] }));
  const info = c.tex('Info', await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="192"><rect width="256" height="192" fill="#fbf7ea"/><rect width="256" height="34" fill="${hex(o.accent, 0.9)}"/><text x="128" y="25" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff" text-anchor="middle">${o.board}</text>` +
    o.rows.map((r, i) => `<text x="14" y="${62 + i * 28}" font-family="WenQuanYi Zen Hei" font-size="17" fill="#5d5144">${r[0]}</text><text x="236" y="${62 + i * 28}" font-family="WenQuanYi Zen Hei" font-size="17" fill="${hex(o.accent, 0.8)}" text-anchor="end">${r[1]}</text><rect x="8" y="${70 + i * 28}" width="240" height="1.5" fill="#e3dccb"/>`).join('') + '</svg>', 256, 192));
  const accent = c.col('Accent', o.accent), roof = c.col('Roof', o.roof), post = c.col('Post', P.ivory), frame = c.col('Frame', o.frame || P.warmGrey, 0.9), ad = c.col('Ad', P.butter, 0.97), adB = c.col('AdB', P.blush, 0.97);
  const led = c.col('Led', [60, 62, 66]), ledT = c.col('LedT', [255, 170, 80]), ledG = c.col('LedG', [150, 230, 160]);
  const hx = W / 2, hz = D / 2;
  box(conc, 0, 0.05, 0, W, 0.1, D, { uv: 1.0 }); box(c.col('Curb', P.sand, 0.92), 0, 0.12, hz - 0.08, W, 0.04, 0.12);
  // roof: slab with a raised rim and a front fascia carrying the sign; rain gutter at the back and a downpipe
  box(roof, 0, H - 0.07, 0, W, 0.14, D, { uv: 1.0, res: 0.8 });
  box(accent, 0, H - 0.17, hz - 0.03, W, 0.34, 0.06); box(roof, 0, H + 0.0 - 0.0 - 0.0, 0, W - 0.2, 0.0001 + 0.0, D - 0.2);
  decal(sign, 0, H - 0.17, hz + 0.001, 1.9, 0.3, '+z');
  box(post, 0, H - 0.16, -hz + 0.04, W, 0.04, 0.08);
  for (const sx of [-1, 1]) { box(post, sx * (hx - 0.03), H - 0.17, 0, 0.06, 0.2, D); }
  // posts
  for (const sx of [-1, 1]) for (const z of [hz - 0.18, -hz + 0.12]) { box(post, sx * (hx - 0.14), (H - 0.15) / 2 + 0.1, z, 0.1, H - 0.25, 0.1); box(frame, sx * (hx - 0.14), 0.14, z, 0.14, 0.08, 0.14); }
  cylinder(m.metal, hx - 0.06, (H - 0.2) / 2, -hz + 0.05, 0.03, H - 0.25, { seg: 6, res: 1 });
  // back and side glass panels (frame + glass, both faces), mid rail, stickers
  const n = 3, pw = (W - 0.6) / n;
  for (let i = 0; i < n; i++) {
    const x = -(W - 0.6) / 2 + pw * (i + 0.5);
    box(frame, x, 1.2, -hz + 0.12, pw - 0.04, 2.0, 0.04);
    for (const [f, off] of [['+z', 0.04], ['-z', -0.04]]) decal(glass, x, 1.22, -hz + 0.12 + off, pw - 0.14, 1.8, f);
    box(frame, x, 1.0, -hz + 0.12, pw - 0.04, 0.04, 0.06);
    if (i === 0 || i === 2) { box(i === 0 ? ad : adB, x, 1.0 + 0.4 - 0.3 - 0.1, -hz + 0.15, 0.3, 0.3, 0.01); }
  }
  for (const sx of [-1, 1]) {
    const x = sx * (hx - 0.14);
    for (const [zz, len] of [[0, D - 0.9]]) { box(frame, x, 1.2, -hz + 0.12 + (D - 0.9) / 2 * 0 + 0.0 - 0.0 + (D - 0.4) / 2 * 0, 0.04, 2.0, 0.0001); }
  }
  // side panel (the -x end is closed with glass, the +x end holds an advertising lightbox)
  box(frame, -hx + 0.14, 1.2, -0.05, 0.04, 2.0, D - 0.5); decal(glass, -hx + 0.11, 1.22, -0.05, D - 0.6, 1.8, '-x'); decal(glass, -hx + 0.17, 1.22, -0.05, D - 0.6, 1.8, '+x');
  box(post, hx - 0.18, 1.15, -0.2, 0.08, 1.9, 1.5); box(m.glow, hx - 0.225, 1.15, -0.2, 0.01, 1.75, 1.35); decal(info, hx - 0.135, 1.15, -0.2, 1.3, 1.55, '+x'); decal(info, hx - 0.225, 1.15, -0.2, 1.3, 1.55, '-x');
  // bench with armrests, shelf bench legs; bus-info LED display under the roof
  bench(m, -0.5, -hz + 0.42, Math.min(2.2, W - 1.8));
  box(frame, -0.5 - Math.min(2.2, W - 1.8) / 2 + 0.01, 0.62, -hz + 0.42, 0.04, 0.04, 0.38); 
  box(led, hx - 0.8, H - 0.38, hz - 0.35, 0.8, 0.22, 0.06); box(ledT, hx - 0.95, H - 0.38, hz - 0.31, 0.28, 0.05, 0.01); box(ledG, hx - 0.58, H - 0.38, hz - 0.31, 0.2, 0.05, 0.01);
  for (const x of [hx - 0.95, hx - 0.65]) box(led, x, H - 0.18, hz - 0.35, 0.02, 0.1, 0.02);
  // route sign pole at the kerb, number disc, plate, bell button
  const px = -hx + 0.35, pz = hz - 0.2;
  cylinder(m.metal, px, 1.15, pz, 0.035, 2.3, { seg: 6, res: 1 }); cylinder(accent, px, 2.15, pz + 0.03, 0.3, 0.05, { axis: 'z', seg: 14, res: 1 }); cylinder(m.white, px, 2.15, pz + 0.06, 0.24, 0.03, { axis: 'z', seg: 14, res: 1 });
  box(m.white, px, 2.15, pz + 0.085, 0.06, 0.2, 0.02); box(m.red, px, 1.75, pz + 0.04, 0.4, 0.22, 0.03); box(m.white, px, 1.75, pz + 0.06, 0.34, 0.16, 0.01); box(m.red, px, 1.2, pz + 0.05, 0.08, 0.08, 0.04);
  // timetable board on the back, bin, planter, bike
  box(frame, 0.55 + 0.0, 1.35, -hz + 0.2, 0.8, 0.62, 0.03); decal(info, 0.55, 1.35, -hz + 0.22, 0.74, 0.56, '+z');
  bin(m, hx - 0.45, hz - 0.45); planter(m, -hx + 0.9, hz - 0.4, 0.7);
  return { materials: c.materials, textures: c.textures };
}

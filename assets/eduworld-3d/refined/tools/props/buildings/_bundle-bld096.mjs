// Both A/B variants of each studio share this implementation and texture set.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { originalParts, append, bounds } from './_bundle-bld096-original.mjs';
import { bundleTextures } from './_bundle-bld096-art.mjs';

const linear = (color) => [...color.map((x) => { const v = x / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }), 1];
const close = (c, value) => Math.abs(c[0] - value) < .004;
const center = (b, k) => (b.min[k] + b.max[k]) / 2;
const span = (b, k) => b.max[k] - b.min[k];

function atlas(material, x, y, z, w, h, facing, rect) {
  const p = decal(material, x, y, z, w, h, facing);
  const [rx, ry, rw, rh] = rect, u0 = (rx + .5) / 256, u1 = (rx + rw - .5) / 256, v0 = (ry + .5) / 256, v1 = (ry + rh - .5) / 256;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0]; return p;
}

export default async function make(row) {
  const pilates = row.short.includes('-03-'), expanded = row.short.includes('-b-');
  const source = originalParts(row), materials = [];
  const add = (name, color, extra = {}) => { materials.push({ name, ...(color ? { color } : {}), ...extra }); return materials.length - 1; };
  const TRIM = add('Ivory window frames', linear(PALETTE.ivory));
  const DARK = add('Dark powder coated fittings', linear(PALETTE.charcoal));
  const MINT = add('Mint foliage and recycling', linear(PALETTE.mint));
  const LEAF = add('Sage planting', linear(PALETTE.sage).map((c, i) => i < 3 ? c * .65 : c));
  const CLAY = add('Terracotta flower pots', linear(PALETTE.clay));
  const WOOD = add('Oak bench and notice frames', null, { texture: 3 });
  const ATLAS = add('Shared opening hours and studio illustrations', null, { texture: 2 });
  const SIGN = add(pilates ? 'Korean Pilates sign' : 'Korean yoga sign', null, { texture: pilates ? 1 : 0 });
  const SKY = add('Sky blue small fittings', linear(PALETTE.sky));
  const ACCENT = add('Studio accent', linear(pilates ? (expanded ? PALETTE.sky : PALETTE.lilac) : (expanded ? PALETTE.peach : PALETTE.mint)));
  const GLOW = add('Warm entrance light', linear(PALETTE.butter));
  const palette = new Map();
  let main, sign, canopy;
  const windows = [];
  for (const part of source) {
    const b = part.box, c = part.color;
    const glass = part.originalMaterial === 2 && close(c, .347);
    // The old unlettered circular badge becomes a Korean name at the same fascia.
    if (part.originalMaterial === 2 && !glass) continue;
    if (part.originalMaterial === 0 && close(c, .863) && span(b, 1) > 3) main = part;
    if (part.originalMaterial === 1 && close(c, .138) && b.min[1] > 2.3 && span(b, 0) > 1) sign = part;
    if (part.originalMaterial === 1 && close(c, .283)) canopy = part;
    let color = c;
    if (part.originalMaterial === 0 && close(c, .863)) color = linear(pilates ? (expanded ? PALETTE.sky : PALETTE.lilac) : (expanded ? PALETTE.peach : PALETTE.cream));
    const key = color.map((x) => x.toFixed(5)).join(',') + (part.alpha || '');
    if (!palette.has(key)) palette.set(key, add(glass ? 'Original clean flat teal glass' : 'Preserved shell finish ' + palette.size, color, part.alpha ? { alpha: part.alpha } : {}));
    append(part, palette.get(key));
    if (glass) windows.push(part);
  }
  if (!main || !sign || !canopy) throw new Error('Studio massing could not be identified: ' + row.short);
  const m = main.box, e = row.entrance, porchFront = e.z - .1;
  // Widen only the sign itself; its original height, location and canopy remain.
  for (let i = 0; i < sign.positions.length; i += 3) sign.positions[i] = e.x + (sign.positions[i] - e.x) * 1.46;
  sign.box = bounds(sign.positions);
  const sb = sign.box;
  decal(SIGN, center(sb, 0), center(sb, 1), sb.max[2] + .008, span(sb, 0) - .045, span(sb, 1) - .045, '+z');

  // Cream pinstripes stay on the existing full-width sage canopy, with no added roof.
  const cb = canopy.box;
  for (let x = cb.min[0] + .15; x < cb.max[0] - .09; x += .36)
    decal(TRIM, x, cb.max[1] + .006, center(cb, 2), .085, span(cb, 2) - .04, 'up');

  for (const p of windows) {
    const b = p.box;
    if (span(b, 2) < .06) {
      // Small still-life below the clear upper pane, behind the original mullions.
      atlas(ATLAS, center(b, 0), b.min[1] + .23, b.max[2] + .007, span(b, 0) * .87, .38, '+z', [pilates ? 128 : 0, 192, 128, 64]);
    }
  }

  function plant(x, z, size = 1) {
    cylinder(CLAY, x, .14 * size, z, .16 * size, .28 * size, { seg: 8, res: 1 });
    cylinder(DARK, x, .283 * size, z, .135 * size, .012 * size, { seg: 8, res: 1 });
    box(LEAF, x, .43 * size, z, .025, .3 * size, .025);
    for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * 2 / 5;
      const leaf = box(j % 2 ? LEAF : MINT, x + Math.cos(a) * .085 * size, (.46 + (j % 2) * .07) * size, z + Math.sin(a) * .085 * size, .1 * size, .045 * size, .27 * size);
      transform(leaf, { rotY: j * 72, rotX: 25 + j * 3, about: [x, .46 * size, z] });
    }
  }

  function bench(x, z, width = 1.18) {
    for (const sx of [-1, 1]) {
      box(DARK, x + sx * (width / 2 - .13), .225, z, .055, .45, .32);
      box(DARK, x + sx * (width / 2 - .13), .68, z - .14, .045, .5, .045);
    }
    for (const dz of [-.12, 0, .12]) box(WOOD, x, .46, z + dz, width, .055, .105, { uv: .7 });
    for (const y of [.7, .85]) box(WOOD, x, y, z - .145, width, .105, .045, { uv: .7 });
  }

  // Entrance fittings use the porch wall, with a real standoff at every mounting.
  box(TRIM, e.x + .59, 1.82, porchFront + .035, .1, .18, .07);
  box(DARK, e.x + .59, 1.86, porchFront + .095, .18, .065, .09);
  roundedBox(GLOW, e.x + .59, 1.77, porchFront + .095, .12, .15, .09, .015, { seg: 1, res: 1 });
  box(DARK, e.x - .61, 1.88, porchFront + .024, .34, .18, .045);
  atlas(ATLAS, e.x - .61, 1.88, porchFront + .051, .31, .145, '+z', [96, 48, 80, 36]);
  box(TRIM, e.x, 1.3, e.z - .032, .32, .15, .018);
  atlas(ATLAS, e.x, 1.3, e.z - .019, .3, .125, '+z', [0, 48, 96, 36]);
  box(DARK, e.x + .2, .88, e.z + .026, .025, .32, .03);
  for (const y of [.75, 1.01]) box(DARK, e.x + .2, y, e.z - .003, .026, .025, .066);
  plant(e.x - (expanded ? 1.95 : 1.6), e.z - .08, .9);
  plant(e.x + (expanded ? 2.05 : 1.62), e.z - .12, expanded ? 1.15 : .95);

  const bx = m.max[0] - .95, bz = m.max[2] + .53;
  bench(bx, bz, expanded ? 1.42 : 1.15);
  // A framed lesson board lives on the exposed wall to the right of the porch.
  const posterX = m.max[0] - .91;
  box(WOOD, posterX, 2.66, m.max[2] + .035, .88, .94, .07, { uv: .6 });
  atlas(ATLAS, posterX, 2.66, m.max[2] + .075, .78, .83, '+z', [pilates ? 128 : 0, 84, 128, 108]);

  // Outdoor AC, wall brackets, fan guard, louvres and a connected condensate run.
  const ax = m.max[0] - .76, ay = 1.58, az = m.max[2] + .16;
  roundedBox(TRIM, ax, ay, az, .8, .47, .29, .025, { seg: 1, res: 1 });
  cylinder(DARK, ax - .16, ay, az + .152, .155, .018, { axis: 'z', seg: 12, res: 1 });
  cylinder(SKY, ax - .16, ay, az + .166, .115, .012, { axis: 'z', seg: 10, res: 1 });
  box(TRIM, ax - .16, ay, az + .177, .29, .025, .012);
  box(TRIM, ax - .16, ay, az + .178, .025, .29, .012);
  for (let j = 0; j < 5; j++) box(DARK, ax + .22, ay - .135 + j * .065, az + .153, .19, .012, .013);
  for (const dx of [-.27, .27]) {
    box(DARK, ax + dx, ay - .3, m.max[2] + .16, .04, .09, .31);
    box(DARK, ax + dx, ay - .25, m.max[2] + .025, .04, .22, .045);
  }
  box(TRIM, ax + .43, .78, m.max[2] + .065, .035, 1.56, .035);
  box(TRIM, ax + .405, 1.56, m.max[2] + .065, .085, .035, .035);

  // Back door includes the leaf, reveal, threshold, hinges, handle and a step.
  const rear = m.min[2], rx = expanded ? .65 : .4;
  box(TRIM, rx, .99, rear - .025, .94, 1.9, .05);
  box(ACCENT, rx, .98, rear - .057, .8, 1.75, .025);
  box(DARK, rx + .27, .97, rear - .084, .035, .18, .025);
  box(TRIM, rx, .045, rear - .105, 1.02, .09, .18);
  for (const y of [.39, 1.55]) box(DARK, rx - .385, y, rear - .076, .035, .09, .018);
  atlas(ATLAS, rx, 1.34, rear - .074, .36, .22, '-z', [176, 48, 80, 36]);
  box(DARK, rx, 2.11, rear - .045, .27, .1, .08);
  box(GLOW, rx, 2.09, rear - .09, .19, .055, .015);
  for (let j = 0; j < 2; j++) {
    const x = m.min[0] + .62 + j * .42;
    box(j ? SKY : MINT, x, .285, rear - .072, .32, .57, .13);
    box(DARK, x, .59, rear - .072, .35, .055, .15);
    box(TRIM, x, .37, rear - .142, .16, .12, .012);
  }
  // Rain pipes fit under the preserved roof edge and reach the ground.
  const px = m.min[0] - .065, pz = rear + .24, pipeTop = expanded ? 3.91 : 3.58;
  cylinder(TRIM, px, pipeTop / 2, pz, .038, pipeTop, { seg: 8, res: 4 });
  for (const y of [.35, 1.65, 3.05]) box(DARK, px + .025, y, pz, .105, .045, .07);
  if (!expanded) {
    for (const x of [-.8, .8]) {
      box(DARK, x, 3.69, -.65, .44, .06, .4);
      box(TRIM, x, 3.755, -.65, .55, .07, .5);
    }
  }

  // Prevent a later detail pass from silently extending the collision envelope.
  const bb = bounds(allParts().flatMap((p) => p.positions));
  const expected = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) if (Math.abs(span(bb, k) - expected[k]) > .0002)
    throw new Error('Detail outside catalog envelope on axis ' + k + ': ' + span(bb, k));
  return { materials, textures: await bundleTextures() };
}

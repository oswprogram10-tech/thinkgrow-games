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
  let main, sign, canopy, GLASS;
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
    if (glass) { windows.push(part); GLASS = palette.get(key); }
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
  box(WOOD, posterX, 2.015, m.max[2] + .025, .88, .27, .05, { uv: .6 });
  atlas(ATLAS, posterX, 2.015, m.max[2] + .055, .8, .22, '+z', [pilates ? 128 : 0, 0, 128, 48]);

  if (!expanded) {
    // A's compact porch has a planted window box, fixed beneath the left pane.
    const win = windows.filter((p) => span(p.box, 2) < .06).sort((a, b) => a.box.min[0] - b.box.min[0])[0].box;
    const x = center(win, 0), z = porchFront + .08;
    box(CLAY, x, .45, z, .61, .18, .16);
    box(DARK, x, .544, z, .54, .012, .12);
    for (const dx of [-.21, .21]) box(DARK, x + dx, .31, porchFront + .055, .035, .22, .11);
    for (let j = 0; j < 5; j++) {
      const fx = x - .23 + j * .115;
      box(LEAF, fx, .6 + (j % 2) * .025, z, .045, .13, .045);
      roundedBox(j % 2 ? ACCENT : GLOW, fx, .69 + (j % 2) * .025, z, .08, .08, .08, .025, { seg: 1, res: 1 });
    }
  } else if (!pilates) {
    // B yoga: a low open basket and three individually rolled loan mats.
    const x = e.x + 1.28, z = e.z + .12;
    box(WOOD, x, .045, z, .39, .09, .3, { uv: .5 });
    for (const dx of [-.18, .18]) box(WOOD, x + dx, .18, z, .03, .27, .3, { uv: .5 });
    for (const dz of [-.135, .135]) for (const y of [.12, .23]) box(WOOD, x, y, z + dz, .36, .065, .025, { uv: .5 });
    for (let j = 0; j < 3; j++) {
      const mx = x - .115 + j * .115, height = .41 + j * .045;
      cylinder(j === 1 ? SKY : ACCENT, mx, .09 + height / 2, z, .049, height, { seg: 8, res: 1 });
      cylinder(DARK, mx, .094 + height, z, .018, .009, { seg: 8, res: 1 });
    }
  } else {
    // B Pilates: two slim U stands between the entrance pavilion and the bench.
    const x = m.max[0] - 2.03, z = m.max[2] + .67;
    for (const dz of [-.15, .15]) {
      for (const dx of [-.18, .18]) cylinder(DARK, x + dx, .285, z + dz, .022, .57, { seg: 8, res: 1 });
      cylinder(DARK, x, .57, z + dz, .022, .36, { axis: 'x', seg: 8, res: 1 });
    }
  }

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
  for (const x of [rx - 1.7, rx + 1.62]) {
    // High service glazing, with the same flat teal as the catalog panes.
    const y = 2.46, w = 1.03, h = .61;
    box(GLASS, x, y, rear - .027, w, h, .025);
    for (const dy of [-1, 1]) box(TRIM, x, y + dy * (h / 2 + .04), rear - .035, w + .16, .08, .1);
    for (const dx of [-1, 1]) box(TRIM, x + dx * (w / 2 + .04), y, rear - .035, .08, h, .1);
    box(TRIM, x, y, rear - .063, .045, h, .03);
    box(TRIM, x, y - h / 2 - .09, rear - .07, w + .2, .06, .14);
    atlas(ATLAS, x, y - .16, rear - .043, w - .07, .2, '-z', [pilates ? 128 : 0, 192, 128, 64]);
  }
  for (let j = 0; j < 2; j++) {
    const x = m.min[0] + .62 + j * .42;
    box(j ? SKY : MINT, x, .285, rear - .072, .32, .57, .13);
    box(DARK, x, .59, rear - .072, .35, .055, .15);
    box(TRIM, x, .37, rear - .142, .16, .12, .012);
  }
  // Rain pipes fit under the preserved roof edge and reach the ground.
  const px = Math.max(m.min[0] - .065, -row.w / 2 + .043), pz = rear + .24, pipeTop = expanded ? 3.91 : 3.58;
  cylinder(TRIM, px, pipeTop / 2, pz, .038, pipeTop, { seg: 8, res: 4 });
  for (const y of [.35, 1.65, 3.05]) box(DARK, px + .025, y, pz, .105, .045, .07);
  if (!expanded) {
    for (const x of [-.8, .8]) {
      box(DARK, x, 3.69, -.65, .44, .06, .4);
      box(TRIM, x, 3.755, -.65, .55, .07, .5);
    }
  } else {
    // Refine the existing low rooftop vent rather than adding a taller object.
    const vent = source.find((p) => p.originalMaterial === 0 && close(p.color, .947) && p.box.min[1] > 4);
    if (vent) for (let j = 0; j < 3; j++)
      box(DARK, center(vent.box, 0), vent.box.min[1] + .035 + j * .055, vent.box.max[2] + .006, span(vent.box, 0) * .68, .012, .012);
  }

  // Prevent a later detail pass from silently extending the collision envelope.
  const bb = bounds(allParts().flatMap((p) => p.positions));
  const expected = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) if (Math.abs(span(bb, k) - expected[k]) > .0002)
    throw new Error('Detail outside catalog envelope on axis ' + k + ': ' + span(bb, k));
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw new Error('Studio point budget exceeded: ' + points);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

// Dairy / tofu neighbourhood shops, shared across their A and B variants.
// Source geometry preserves the hipped A roof and the B rooftop gable, parapet,
// wraparound terracotta canopy and separate original 10 cm posts exactly.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { sourceParts, bounds } from './_bundle-bld093-source.mjs';
import { sharedTextures, RECTS } from './_bundle-bld093-art.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const linear = c => c.map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; });
const soft = { seg: 1, res: 10 };
const mid = b => b.min.map((v, i) => (v + b.max[i]) / 2);
const span = b => b.max.map((v, i) => v - b.min[i]);

function materialsFor(dairy, extended) {
  const materials = [], M = {};
  const add = (name, rgb, gain = 1) => {
    M[name] = materials.length;
    materials.push({ name: 'bld093-' + name, color: [...linear(rgb).map(v => v * gain), 1] });
  };
  add('wall', dairy ? (extended ? mix(P.cream, P.sky, .62) : P.cream) :
    (extended ? mix(P.cream, P.peach, .65) : mix(P.cream, P.butter, .30)));
  add('trim', P.ivory); add('base', P.sand);
  add('accent', dairy ? (extended ? P.navy : P.teal) : (extended ? P.clay : mix(P.teal, P.sage, .65)), .75);
  add('sign', dairy ? (extended ? P.navy : P.teal) : mix(P.sage, P.teal, .20), .50);
  add('steel', P.steel, .72); add('dark', P.charcoal, .72);
  add('gold', P.brass); add('yellow', P.butter); add('clay', P.clay);
  add('mint', P.mint); add('sky', P.sky); add('blush', P.blush);
  add('leaf', P.sage, .56); add('soil', WOODS.walnut.base, .30); add('light', P.white);
  for (const [name, texture] of [['wood', 0], ['roof', 1], ['tile', 2], ['atlas', 3]]) {
    M[name] = materials.length; materials.push({ name: 'bld093-shared-' + name, texture });
  }
  const originals = new Map();
  const original = (p, key) => {
    if (!originals.has(key)) {
      const metallic = p.pbr?.metallicFactor || 0, factor = p.pbr?.baseColorFactor || [1, 1, 1, 1];
      originals.set(key, materials.length);
      materials.push({ name: 'bld093-original-' + key,
        color: p.color.map((v, i) => v * factor[i] * (i < 3 && metallic > .3 ? 1 - metallic : 1)),
        ...(p.alpha === 'BLEND' ? { alpha: 'blend' } : {}) });
    }
    return originals.get(key);
  };
  return { materials, M, original };
}

function label(M, which, x, y, z, w, h, facing = '+z') {
  const p = decal(M.atlas, x, y, z, w, h, facing), [a, b, rw, rh] = RECTS[which];
  p.uvs = p.uvs.map((v, i) => ((i % 2 ? b : a) + v * (i % 2 ? rh : rw)) / 256);
  return p;
}

function local(x, y, z, facing, make) {
  const start = allParts().length; make();
  for (const p of allParts().slice(start)) transform(p,
    { rotY: { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing], move: [x, y, z] });
}

function rod(material, a, b, radius = .025) {
  const d = b.map((v, i) => v - a[i]), length = Math.hypot(...d);
  const p = cylinder(material, 0, 0, 0, radius, length, { seg: 8, res: 10 });
  transform(p, { rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI,
    rotX: Math.asin(d[2] / length) * 180 / Math.PI, move: a.map((v, i) => (v + b[i]) / 2) });
  return p;
}

function lamp(M, x, y, z, facing = '+z') {
  local(x, y, z, facing, () => {
    box(M.accent, 0, 0, .025, .13, .20, .05);
    box(M.accent, 0, .08, .085, .19, .035, .17);
    roundedBox(M.light, 0, -.005, .105, .105, .125, .08, .012, soft);
  });
}

function plant(M, x, z, scale = 1, floor = 0) {
  const start = allParts().length;
  cylinder(M.clay, 0, .115, 0, .12, .23, { seg: 8, res: 10 });
  cylinder(M.gold, 0, .22, 0, .133, .035, { seg: 8, res: 10 });
  cylinder(M.soil, 0, .242, 0, .11, .008, { seg: 8, res: 10 });
  box(M.leaf, 0, .37, 0, .024, .25, .024);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4, c = Math.cos(a), s = Math.sin(a), y = .29 + i * .038;
    const q = [[0, y, 0], [c * .11 - s * .05, y + .05, s * .11 + c * .05],
      [c * .21, y + .13, s * .21], [c * .11 + s * .05, y + .05, s * .11 - c * .05]];
    const positions = [...q.flat(), ...q.flat()], n = [-c * .3, Math.sqrt(.91), -s * .3];
    allParts().push({ material: i % 2 ? M.leaf : M.mint, positions,
      normals: [...q.flatMap(() => n), ...q.flatMap(() => n.map(v => -v))],
      uvs: [0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0],
      indices: [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6], box: bounds(positions) });
  }
  for (const p of allParts().slice(start)) {
    p.positions = p.positions.map((v, i) => v * scale + [x, floor, z][i % 3]); p.box = bounds(p.positions);
  }
}

function bottle(M, x, y, z, cap = M.sky, scale = 1) {
  cylinder(M.trim, x, y + .10 * scale, z, .06 * scale, .20 * scale, { seg: 8, res: 10 });
  cylinder(M.trim, x, y + .215 * scale, z, .034 * scale, .05 * scale, { seg: 6, res: 10 });
  cylinder(cap, x, y + .247 * scale, z, .038 * scale, .023 * scale, { seg: 6, res: 10 });
  box(cap, x, y + .105 * scale, z + .058 * scale, .065 * scale, .055 * scale, .008 * scale);
}

function menu(M, x, z, dairy) {
  roundedBox(M.wood, x, .36, z, .45, .66, .06, .016, soft);
  label(M, dairy ? 'dairyMenu' : 'tofuMenu', x, .52, z + .034, .39, .16);
  // Keep lettering in its intended aspect ratio; a little product relief fills
  // the lower part of the wooden A-board without stretching the Korean text.
  if (dairy) {
    box(M.trim, x, .255, z + .035, .13, .19, .009);
    box(M.trim, x, .365, z + .035, .065, .04, .009);
    box(M.sky, x, .395, z + .038, .075, .022, .011);
    box(M.mint, x, .26, z + .044, .11, .05, .007);
  } else {
    box(M.gold, x, .195, z + .035, .28, .025, .009);
    box(M.trim, x, .27, z + .038, .24, .13, .012);
    box(M.yellow, x, .341, z + .039, .22, .012, .013);
  }
  for (const s of [-1, 1]) {
    rod(M.wood, [x + s * .18, .01, z - .17], [x + s * .18, .67, z], .021);
    box(M.gold, x + s * .20, .24, z - .07, .022, .025, .20);
  }
}

function entry(M, row, shell) {
  const { x, z } = row.entrance, wall = shell.max[2], depth = z - wall;
  // The leaf's outer face is exactly at the navigation entrance. Return jambs
  // connect it to the existing wall, beneath the original full-width canopy.
  for (const s of [-1, 1]) box(M.trim, x + s * .40, .94, wall + depth / 2, .08, 1.52, depth + .025);
  box(M.trim, x, 1.66, wall + depth / 2, .72, .08, depth + .025);
  box(M.accent, x, .90, z - .03, .72, 1.44, .06);
  for (const s of [-1, 1]) {
    box(M.gold, x + s * .25, .88, z + .010, .018, 1.22, .015);
    box(M.mint, x + s * .12, 1.20, z + .012, .16, .42, .016);
  }
  box(M.gold, x, .47, z + .012, .64, .035, .016);
  box(M.accent, x, .36, z + .018, .57, .13, .025);
  for (const y of [.76, 1.0]) box(M.steel, x + .24, y, z + .036, .035, .035, .06);
  box(M.steel, x + .24, .88, z + .067, .035, .28, .035);
  label(M, 'open', x, 1.49, z + .027, .62, .115);
  box(M.base, x, .07, z - .035, .98, .14, .32);
  box(M.trim, x, .035, z + .15, 1.06, .07, .14);
  box(M.tile, x, .07, wall + depth / 2 - .07, .72, .14, depth);
  lamp(M, x + .60, 1.68, wall);
  const number = (row.short.includes('-08-') ? 0 : 2) + (row.short.includes('-b-v1') ? 1 : 0);
  box(M.trim, x + .64, 1.39, wall + .025, .32, .15, .05);
  label(M, 'number' + number, x + .64, 1.39, wall + .053, .29, .115);
}

function windowLife(M, p, dairy) {
  const b = p.box, c = mid(b), s = span(b), front = s[2] < .08;
  const w = front ? s[0] : s[2], face = front ? '+z' : '+x', upper = c[1] > 2;
  local(front ? c[0] : b.max[0], c[1], front ? b.max[2] : c[2], face, () => {
    // Flat, shallow merchandise silhouettes occupy the lower panes, behind
    // the original raised muntins. The original untextured glass is retained.
    const shelf = upper ? -s[1] * .32 : -.34;
    box(M.wood, 0, shelf, .007, w * .87, .026, .012);
    if (upper) {
      for (let i = 0; i < 4; i++) box([M.sky, M.blush, M.yellow, M.mint][i],
        (i - 1.5) * w * .16, shelf + .072, .012, w * .10, .12 + i % 2 * .03, .010);
      for (const side of [-1, 1]) box(M.trim, side * w * .43, .025, .006, w * .065, s[1] * .76, .008);
    } else if (dairy) {
      for (let i = 0; i < 4; i++) {
        const x = (i < 2 ? -.32 + i * .15 : .17 + (i - 2) * .15) * w;
        // The shoulders and neck read as milk bottles from a street view.
        const outline = [[-.045, .018], [.045, .018], [.045, .145], [.024, .17],
          [.024, .198], [-.024, .198], [-.024, .17], [-.045, .145]];
        const positions = outline.flatMap(([a, b]) => [x + a * w, shelf + b, .018]);
        allParts().push({ material: M.trim, positions, normals: outline.flatMap(() => [0, 0, 1]),
          uvs: outline.flatMap(([a, b]) => [a + .5, b]),
          indices: [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 6, 0, 6, 7], box: bounds(positions), decal: true });
        box(i % 2 ? M.mint : M.sky, x, shelf + .205, .012, w * .055, .026, .011);
        box(i % 2 ? M.mint : M.sky, x, shelf + .11, .022, w * .065, .035, .004);
      }
    } else {
      for (const side of [-1, 1]) {
        box(M.gold, side * w * .25, shelf + .025, .012, w * .31, .035, .016);
        box(M.trim, side * w * .25, shelf + .10, .015, w * .26, .12, .013);
        box(M.yellow, side * w * .25, shelf + .165, .016, w * .24, .012, .014);
      }
    }
  });
}

function windowBox(M, p, dairy) {
  const b = p.box, c = mid(b), w = span(b)[0] * .67, z = b.max[2] + .11;
  box(M.wood, c[0], b.min[1] - .06, z, w, .13, .17);
  box(M.gold, c[0], b.min[1] + .012, z, w + .025, .025, .19);
  box(M.soil, c[0], b.min[1] + .026, z, w - .06, .008, .13);
  for (const side of [-1, 1]) {
    box(M.accent, c[0] + side * w * .34, b.min[1] - .16, z - .075, .035, .12, .16);
    for (const y of [.07, .14]) {
      const leaf = box(M.leaf, c[0] + side * w * .28, b.min[1] + y, z, .18, .035, .12);
      transform(leaf, { rotZ: side * 22, about: mid(leaf.box) });
    }
    box(dairy ? M.blush : M.yellow, c[0] + side * w * .28, b.min[1] + .19, z, .075, .065, .075);
  }
}

function display(M, p, dairy) {
  const b = p.box, c = mid(b), s = span(b), top = b.max[1] + .02;
  box(M.tile, c[0], b.max[1] + .01, c[2], s[0] + .025, .02, s[2] + .015);
  for (const side of [-1, 1]) box(M.accent, c[0] + side * .39, .05, c[2], .10, .10, .32);
  for (const y of [.22, .41]) box(M.gold, c[0], y, b.max[2] + .005, s[0] * .90, .016, .012);
  if (dairy) {
    for (let i = 0; i < 4; i++) bottle(M, c[0] + (i - 1.5) * .23, top, c[2], i % 2 ? M.mint : M.sky);
  } else {
    for (let i = 0; i < 3; i++) {
      const x = c[0] + (i - 1) * .30;
      box(M.gold, x, top + .018, c[2], .26, .035, .30);
      roundedBox(M.trim, x, top + .095, c[2], .22, .12, .24, .012, soft);
      box(M.yellow, x, top + .158, c[2], .20, .008, .22);
    }
  }
}

function sign(M, p, shell, dairy) {
  const b = p.box, c = mid(b), s = span(b);
  for (const side of [-1, 1]) box(M.accent, c[0] + side * s[0] * .34, c[1],
    (shell.max[2] + b.min[2]) / 2, .055, .075, b.min[2] - shell.max[2] + .01);
  for (const side of [-1, 1]) box(M.gold, c[0] + side * (s[0] / 2 - .018), c[1], b.max[2] + .009, .035, s[1], .018);
  for (const side of [-1, 1]) box(M.gold, c[0], c[1] + side * (s[1] / 2 - .018), b.max[2] + .009, s[0] - .07, .035, .018);
  label(M, dairy ? 'dairy' : 'tofu', c[0], c[1], b.max[2] + .022, s[0] - .08, s[1] - .08);
}

function canopyStripes(M, p) {
  const b = p.box, s = span(b);
  if (s[0] < 3) return;
  for (let x = b.min[0] + .20; x < b.max[0] - .12; x += .44) {
    // Narrow top stripes sit 4 mm proud; original depth, colour and fascia stay.
    decal(M.trim, x, b.max[1] + .004, b.max[2] - .20, .12, .32, 'up');
  }
}

function utilities(M, row, shell, extended) {
  const c = mid(shell), back = shell.min[2], x = shell.min[0] - .065;
  cylinder(M.accent, x, (shell.max[1] + .16) / 2, back + .22, .032, shell.max[1] - .16, { seg: 8, res: 10 });
  for (const y of [.43, shell.max[1] - .34]) box(M.steel, x + .025, y, back + .22, .09, .045, .075);
  box(M.accent, x + .033, .18, back + .22, .12, .075, .075);
  const acY = extended ? 2.58 : 1.29;
  local(c[0] + 1.08, acY, back, '-z', () => {
    for (const s of [-1, 1]) box(M.steel, s * .27, -.24, .10, .045, .07, .20);
    roundedBox(M.trim, 0, 0, .105, .74, .43, .19, .02, soft);
    cylinder(M.dark, -.14, 0, .207, .148, .012, { axis: 'z', seg: 12, res: 10 });
    cylinder(M.steel, -.14, 0, .217, .117, .006, { axis: 'z', seg: 8, res: 10 });
    for (const a of [0, 45, 90, 135]) transform(box(M.trim, -.14, 0, .224, .25, .014, .008),
      { rotZ: a, about: [-.14, 0, .224] });
    for (let i = 0; i < 5; i++) box(M.steel, .21, -.12 + i * .058, .207, .17, .015, .012);
    box(M.gold, -.14, 0, .232, .035, .035, .012);
  });
  box(M.steel, c[0] + 1.52, (acY + .40) / 2, back - .028, .022, acY - .40, .05);
  box(M.trim, c[0] + 1.52, .48, back - .035, .11, .17, .07);
  box(M.accent, c[0] + 1.52, .48, back - .074, .055, .08, .012);
  // A real service-door landing fits inside the narrow original rear margin.
  const doorX = extended ? -1.6121 : -1.3166;
  box(M.base, doorX, .045, back - .10, .91, .09, .20);
  box(M.trim, doorX, .125, back - .075, .80, .16, .15);
  label(M, 'delivery', doorX, 1.87, back - .005, .73, .137, '-z');
  lamp(M, doorX + .61, 1.64, back, '-z');
  // Rear bench stays within the original footprint instead of adding paving.
  local(c[0] + 1.02, 0, back - .105, '-z', () => {
    for (const s of [-1, 1]) {
      box(M.accent, s * .38, .22, 0, .04, .44, .18);
      box(M.accent, s * .38, .57, -.067, .04, .35, .04);
    }
    for (const z of [-.052, .052]) box(M.wood, 0, .45, z, .97, .045, .08);
    for (const y of [.60, .71]) box(M.wood, 0, y, -.08, .97, .075, .035);
  });
  local(c[0] - .13, 0, back - .115, '-z', () => {
    roundedBox(M.accent, 0, .23, 0, .28, .46, .21, .024, soft);
    box(M.dark, 0, .475, 0, .30, .035, .23);
    box(M.trim, 0, .28, .108, .12, .10, .01);
    box(M.steel, 0, .51, 0, .10, .025, .035);
  });
}

function shopWallDetails(M, shell, dairy, extended) {
  const y = extended ? 3.05 : 2.10, z = (shell.min[2] + shell.max[2]) / 2;
  local(shell.max[0], y, z, '+x', () => {
    box(M.sign, 0, 0, .022, .72, .31, .044);
    label(M, dairy ? 'dairyMenu' : 'tofuMenu', 0, 0, .048, .68, .255);
    for (const s of [-1, 1]) box(M.gold, s * .33, 0, .052, .018, .25, .012);
  });
}

function roofLife(M, originals, shell, extended) {
  if (extended) {
    const y = 4.26, x = 1.22, z = (shell.min[2] + shell.max[2]) / 2 - .38;
    for (const s of [-1, 1]) box(M.steel, x + s * .20, y + .07, z, .07, .14, .44);
    cylinder(M.steel, x, y + .48, z, .30, .70, { seg: 12, res: 10 });
    for (const yy of [y + .17, y + .75]) cylinder(M.accent, x, yy, z, .308, .035, { seg: 12, res: 10 });
    cylinder(M.steel, x, y + .845, z, .32, .04, { seg: 12, res: 10 });
    cylinder(M.accent, x, y + .89, z, .055, .05, { seg: 8, res: 10 });
    box(M.steel, x - .37, y + .28, z, .15, .07, .07);
    box(M.steel, x - .445, y + .14, z, .07, .28, .07);
  } else {
    // Intersect the actual source roof to seat the little vent on its slope.
    const x = -1.47, z = shell.min[2] + .70; let y = 0;
    for (const p of originals.filter(p => p.sourceMaterial === 1 && p.color[0] < .13)) {
      for (let i = 0; i < p.indices.length; i += 3) {
        const [a, b, c] = p.indices.slice(i, i + 3).map(n => p.positions.slice(n * 3, n * 3 + 3));
        const det = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
        if (Math.abs(det) < 1e-8) continue;
        const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det;
        const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det;
        if (u >= 0 && v >= 0 && u + v <= 1) y = Math.max(y, u * a[1] + v * b[1] + (1 - u - v) * c[1]);
      }
    }
    cylinder(M.steel, x, y + .06, z, .085, .21, { seg: 8, res: 10 });
    cylinder(M.accent, x, y + .175, z, .12, .035, { seg: 8, res: 10 });
  }
}

export default async function make(row) {
  const dairy = row.short.includes('-08-'), extended = row.short.includes('-b-v1');
  const { materials, M, original } = materialsFor(dairy, extended);
  const originals = sourceParts(row), shell = originals.find(p => p.sourceMaterial === 0 && span(p.box)[1] > 2).box;
  const front = shell.max[2], windows = [];
  let board, counter;
  for (const p of originals) {
    const b = p.box, c = mid(b), s = span(b), [r, g] = p.color;
    // Remove only the legacy front door and steps, the generic cup logo, and
    // four placeholder counter cylinders. Their replacements occupy these places.
    const frontDoor = c[2] > front && Math.abs(c[0] - row.entrance.x) < .46 && b.max[1] < 1.80 && s[0] < 1.05;
    const logo = p.sourceMaterial === 2 && r > .9 && c[1] > 2;
    const stock = p.sourceMaterial === 1 && c[0] < -.8 && c[2] > front && b.min[1] >= .64 && b.max[1] < .80;
    if (frontDoor || logo || stock) continue;
    if (p.sourceMaterial === 0) p.material = r > .9 ? M.trim : r > .7 ? M.wall : M.base;
    else if (p.sourceMaterial === 2) {
      p.material = original(p, 'clean-flat-mint-glass'); windows.push(p);
    } else if (r < .13) p.material = M.roof;
    else if (r < .15 && g > .25) {
      const isSign = b.min[1] > 2;
      p.material = isSign ? M.sign : M.accent;
      if (isSign) board = p;
    } else if ((r > .45 && g < .20) || (r > .27 && r < .30 && c[1] > 1.9)) {
      p.material = original(p, 'original-full-width-canopy'); canopyStripes(M, p);
    } else if (r > .64) p.material = M.gold;
    else {
      p.material = M.wood;
      if (c[2] > front && s[0] > 1 && b.max[1] < .7) counter = p;
    }
    allParts().push(p);
  }
  entry(M, row, shell);
  sign(M, board, shell, dairy);
  for (const p of windows) windowLife(M, p, dairy);
  if (extended) {
    const upper = windows.filter(p => mid(p.box)[1] > 2);
    for (const p of [upper[0], upper[2]]) windowBox(M, p, dairy);
  }
  display(M, counter, dairy);
  menu(M, extended ? 1.20 : 1.21, row.entrance.z + .015, dairy);
  plant(M, extended ? -2.44 : -2.12, row.entrance.z - .08, .82);
  plant(M, extended ? 2.11 : 2.05, row.entrance.z - .02, .85);
  utilities(M, row, shell, extended);
  shopWallDetails(M, shell, dairy, extended);
  roofLife(M, originals, shell, extended);
  // The source has large enclosing boxes: the default 0.55 bake over-darkens
  // their nested trim, glass and entry returns in the game's lighting.
  return { materials, textures: await sharedTextures(), bake: { strength: .15 } };
}

// Six measured craftsperson figures. Each variant reads its own original colours, meshes, pose and carried items.
import { allParts, roundedBox } from '../../kit.mjs';
import { original, bounds } from './_bundle-prp224-source.mjs';
import { materialsFor, sharedTextures } from './_bundle-prp224-materials.mjs';
import { measuredMesh, measuredRoundedBox, exactCatalog, surface, surfacePath, disk, line, atlasDecal, boxFrame, add } from './_bundle-prp224-geometry.mjs';

const LOOKUP = {
  'textile-craftsperson-001': { nose: 50, apron: 51, straps: [52, 53], pocket: 54, pouch: 55, basket: 56, walls: [57, 58], yarn: [59, 60, 61], handles: [62, 63], face: 64, badge: 71, label: 0 },
  'textile-craftsperson-002': { nose: 45, apron: 46, straps: [47, 48], pocket: 49, pouch: 50, basket: 51, walls: [52, 53], yarn: [54, 55, 56, 57], handles: [58, 59], face: 60, badge: 67, label: 0 },
  'sculptor-001': { nose: 43, apron: 44, straps: [45, 46], pocket: 47, pouch: 48, loops: [49, 50, 51], sculpture: 52, face: 53, badge: 60, label: 1 },
  'sculptor-002': { nose: 46, apron: 47, straps: [48, 49], pocket: 50, pouch: 51, loops: [52, 53, 54, 55], sculpture: 56, face: 57, badge: 64, label: 1 },
  'painter-artist-001': { nose: 50, apron: 51, straps: [52, 53], pocket: 54, hat: 55, brim: 56, pouch: 57, loops: [58, 59, 60], palette: 61, shaft: 62, ferrule: 63, bristles: 64, face: 65, badge: 72, paints: [73, 74, 75, 76], label: 2 },
  'painter-artist-002': { nose: 45, apron: 46, straps: [47, 48], pocket: 49, hat: 50, brim: 51, pouch: 52, loops: [53, 54, 55, 56], palette: 57, shaft: 58, ferrule: 59, bristles: 60, face: 61, badge: 68, paints: [69, 70, 71, 72], label: 2 },
};

function stitchRect(c, material, inset = 0.008, facing = '+z', dashed = false) {
  const [x0, y0] = c.min, [x1, y1] = c.max;
  const points = [[x0 + inset, y0 + inset], [x1 - inset, y0 + inset], [x1 - inset, y1 - inset], [x0 + inset, y1 - inset], [x0 + inset, y0 + inset]];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = dashed ? Math.ceil(length / 0.014) : Math.max(2, Math.ceil(length / 0.025));
    for (let j = 0; j < n; j++) {
      const start = j / n, end = (j + (dashed ? 0.48 : 1)) / n;
      surfacePath(c, material, [a.map((v, k) => v + (b[k] - v) * start), a.map((v, k) => v + (b[k] - v) * end)], dashed ? 0.001 : 0.0017, facing);
    }
  }
}

function sourceTexture(c, l) {
  const i = c.index;
  if (i <= 16 || [26, 27, 28, l.apron, l.pocket, l.pouch, ...l.straps, ...(l.loops || []), l.hat, l.brim].includes(i)) return 0;
  if ((l.yarn || []).includes(i)) return 4;
  if ([l.basket, ...(l.walls || []), l.palette, l.shaft].includes(i)) return 1;
  if ([l.sculpture, l.ferrule, l.bristles, ...(l.paints || [])].includes(i)) return 2;
  return undefined;
}

function smoothFigure(parts, l, m) {
  const rounded = [l.apron, l.pocket, l.pouch, l.brim, ...(l.walls || []), ...(l.loops || [])];
  for (const c of parts) {
    const material = m.material('Original part ' + c.index, c.color, sourceTexture(c, l));
    // Soften the measured boxes without changing any part's size, pose or source colour.
    if (rounded.includes(c.index) && c.positions.length === 108 && c.indices.length === 36) measuredRoundedBox(c, material, c.index === l.apron ? 0.007 : 0.004);
    else measuredMesh(c, material, { spherical: (l.yarn || []).includes(c.index), crease: c.index === 39 ? 180 : 75, uv: c.index < 14 ? 0.22 : 0.14, projection: c.index === l.palette ? 'up' : '+z' });
  }
}

function commonDetails(parts, l, m) {
  const apron = parts[l.apron], pocket = parts[l.pocket], pouch = parts[l.pouch], shirt = parts[13], skin = parts[39], face = parts[l.face];
  const thread = m.shade('Matching apron thread', apron.color, 0.79);
  const shirtThread = m.shade('Matching shirt thread', shirt.color, 0.82);
  const pocketThread = m.shade('Pocket top stitching', pocket.color, 1.12);
  const shade = m.shade('Pouch edge binding', pouch.color, 0.78);
  const ivory = face.color;
  const brass = m.material('Tiny strap fasteners', m.palette('brass'));
  const metal = m.material('Small tool steel', m.palette('steel'));
  const darkMetal = m.material('Tool engraving', m.palette('charcoal'));
  const badgeMat = m.material('Original ivory name patch', parts[l.badge].color, 3);

  stitchRect(apron, thread, 0.008, '+z', true);
  stitchRect(pocket, pocketThread, 0.007, '+z', true);
  stitchRect(pouch, shade, 0.008, '+z', false);
  // Quiet panel darts and a double-stitched waist seam make the bib read as sewn cloth.
  const apronDetail = m.shade('Apron panel stitching in its original ivory', apron.color, 0.91);
  const waistFront = apron.min[1] + apron.size[1] * 0.69;
  surfacePath(apron, apronDetail, [[apron.min[0] + 0.025, waistFront], [apron.center[0], waistFront + 0.007], [apron.max[0] - 0.025, waistFront]], 0.0022);
  for (const side of [-1, 1]) {
    const x = apron.center[0] + side * Math.min(0.105, apron.size[0] * 0.31);
    surfacePath(apron, apronDetail, [[x, waistFront - 0.014], [x - side * 0.006, apron.min[1] + 0.05]], 0.0018);
  }
  const hemY = apron.min[1] + 0.018;
  surfacePath(apron, thread, [[apron.min[0] + 0.018, hemY], [apron.max[0] - 0.018, hemY]], 0.0024);
  const pocketTop = pocket.max[1] - 0.004;
  surfacePath(pocket, shirtThread, [[pocket.min[0] + 0.009, pocketTop], [pocket.max[0] - 0.009, pocketTop]], 0.0032);
  for (const x of [pocket.min[0] + 0.009, pocket.max[0] - 0.009]) {
    const p = surface(pocket, x, pocket.max[1] - 0.013);
    if (p) disk(thread, p, 0.0022, 0.0022, [0, 0, 1], 8);
  }
  for (const i of l.straps) {
    const strap = parts[i], x = strap.center[0], y = apron.max[1] - 0.019;
    // Existing front straps retain their material; hardware stays flush with the apron.
    const at = [x, y, apron.max[2] + 0.0018];
    disk(brass, at, 0.005, 0.005, [0, 0, 1], 10);
    disk(thread, add(at, [0, 0, 0.0002]), 0.0017, 0.0017, [0, 0, 1], 8);
  }
  atlasDecal(badgeMat, l.label, [apron.center[0], apron.min[1] + 0.075, apron.max[2] + 0.0013], 0.072, 0.038);
  for (const side of [-1, 1]) {
    const x = shirt.center[0] + side * 0.068, y = shirt.max[1] - 0.02;
    surfacePath(shirt, shirtThread, [[x - side * 0.02, y + 0.001], [x, y - 0.013], [x + side * 0.032, y - 0.022]], 0.003);
  }
  // Two small original-colour fasteners and an embroidered yoke define the work tunic above its bib.
  const shirtButtons = m.shade('Tunic fasteners in original cloth tone', shirt.color, 0.72);
  for (const dy of [0.025, 0.066]) {
    const p = surface(shirt, shirt.center[0], shirt.max[1] - dy);
    if (p) {
      disk(brass, p, 0.0038, 0.0038, [0, 0, 1], 10);
      disk(shirtButtons, [p[0], p[1] - 0.009, p[2]], 0.0022, 0.0022, [0, 0, 1], 8);
    }
  }
  const yokeY = shirt.max[1] - 0.09;
  surfacePath(shirt, shirtThread, [[shirt.min[0] + 0.035, yokeY - 0.018], [shirt.center[0], yokeY], [shirt.max[0] - 0.035, yokeY - 0.018]], 0.003);
  // Narrow cuff seams, laid directly on the existing sleeves in their individual poses.
  for (const i of [16, 28]) {
    const c = parts[i];
    surfacePath(c, shirtThread, [[c.center[0] - 0.031, c.center[1]], [c.center[0], c.center[1] - 0.013], [c.center[0] + 0.031, c.center[1]]], 0.002);
    const cuff = surface(c, c.center[0], c.min[1] + c.size[1] * 0.12);
    if (cuff) disk(shirtButtons, cuff, 0.0042, 0.0042, [0, 0, 1], 10);
  }
  // Back collar, work-shirt yoke and an apron tie follow the existing torso surface.
  const backCurve = (width, y, bow, samples = 13) => Array.from({ length: samples }, (_, i) => {
    const t = i / (samples - 1);
    return [shirt.center[0] + (t - 0.5) * width, y - Math.sin(t * Math.PI) * bow];
  });
  surfacePath(shirt, shirtThread, backCurve(0.145, shirt.max[1] - 0.027, 0.026), 0.0025, '-z');
  surfacePath(shirt, shirtThread, backCurve(shirt.size[0] * 0.70, shirt.max[1] - 0.102, -0.012), 0.002, '-z');
  const waistY = shirt.min[1] + 0.105, tie = m.material('Apron waist tie in its original cloth colour', apron.color, 0);
  surfacePath(shirt, tie, backCurve(shirt.size[0] * 0.77, waistY, 0.007), 0.008, '-z');
  const knot = surface(shirt, shirt.center[0] + 0.018, waistY - 0.007, '-z');
  if (knot) disk(thread, knot, 0.006, 0.0045, [0, 0, -1], 10);
  for (const side of [-1, 1]) {
    surfacePath(shirt, tie, [[shirt.center[0] + 0.018, waistY - 0.007], [shirt.center[0] + 0.018 + side * 0.018, waistY - 0.024], [shirt.center[0] + 0.018 + side * 0.023, waistY - 0.053]], 0.006, '-z');
  }
  const pantsThread = m.shade('Trouser seams', parts[1].color, 1.19);
  for (const i of [1, 7]) {
    const c = parts[i];
    const xy = Array.from({ length: 12 }, (_, j) => {
      const t = j / 11, y = c.min[1] + 0.065 + t * (c.size[1] - 0.13);
      return [c.center[0] + (i === 1 ? -1 : 1) * 0.026, y];
    });
    surfacePath(c, pantsThread, xy, 0.0018, '-z');
  }
  // A thin sole and top laces remain within each original small shoe's measured footprint.
  for (const i of [0, 6]) {
    const foot = parts[i], mat = m.shade('Original navy shoe sole', foot.color, 0.86);
    const sole = measuredMesh(foot, mat, { crease: 75 });
    delete sole.sourceIndex;
    for (let k = 1; k < sole.positions.length; k += 3) sole.positions[k] = foot.min[1] + (sole.positions[k] - foot.min[1]) * 0.16;
    sole.box = bounds(sole.positions);
    const lace = m.shade('Navy shoelaces', foot.color, 1.4);
    for (let j = 0; j < 3; j++) {
      const z = foot.center[2] + 0.028 + j * 0.012;
      surfacePath(foot, lace, [[foot.center[0] - 0.023, z], [foot.center[0] + 0.023, z + 0.003]], 0.0025, 'up');
    }
  }
  // Two subtle eye catchlights and inner ears keep the original facial proportions and expression.
  const eyeLight = m.material('Small eye catchlight', ivory);
  for (const i of [l.face + 1, l.face + 3]) {
    const pupil = parts[i];
    disk(eyeLight, [pupil.center[0] - 0.002, pupil.center[1] + 0.0038, pupil.max[2] + 0.0005], 0.0019, 0.0025, [0, 0, 1], 8);
  }
  const earShade = m.shade('Inner ears', skin.color, 0.88);
  for (const i of [40, 41]) {
    const ear = parts[i], p = surface(ear, ear.center[0], ear.center[1]);
    if (p) disk(earShade, p, ear.size[0] * 0.17, ear.size[1] * 0.23, [0, 0, 1], 10);
  }
  const nails = m.shade('Tiny fingernails', skin.color, 1.12);
  for (const i of [21, 23, 33, 35]) {
    const finger = parts[i], p = surface(finger, finger.center[0], finger.min[1] + 0.015);
    if (p) disk(nails, p, 0.0034, 0.005, [0, 0, 1], 8);
  }
  // A compact tool identifier sewn to the existing side pouch.
  const smallTag = m.material('Pouch woven tag', ivory, 3);
  atlasDecal(smallTag, 4, [pouch.center[0], pouch.min[1] + 0.045, pouch.max[2] + 0.0014], pouch.size[0] * 0.44, 0.038);
  return { thread, shade, brass, metal, darkMetal, ivory, badgeMat, shirtThread };
}

function textileDetails(parts, l, m, common) {
  const basket = parts[l.basket], wood = basket.color;
  const grainDark = m.shade('Basket joinery and slats', wood, 0.83);
  const edge = m.shade('Basket rounded rim', wood, 1.035, 1);
  for (const i of l.walls) {
    const wall = parts[i], facing = i === l.walls[0] ? '-z' : '+z';
    stitchRect(wall, grainDark, 0.009, facing, false);
    for (let row = 1; row <= 3; row++) {
      const y = wall.min[1] + wall.size[1] * row / 4;
      surfacePath(wall, grainDark, [[wall.min[0] + 0.006, y], [wall.max[0] - 0.006, y]], 0.0014, facing);
    }
    for (const x of [wall.min[0] + 0.017, wall.max[0] - 0.017]) for (const y of [wall.min[1] + 0.02, wall.max[1] - 0.025]) {
      const p = surface(wall, x, y, facing);
      if (p) disk(grainDark, p, 0.0026, 0.0026, facing === '-z' ? [0, 0, -1] : [0, 0, 1], 8);
    }
    roundedBox(edge, wall.center[0], wall.max[1] - 0.006, wall.center[2], wall.size[0] - 0.003, 0.012, wall.size[2], 0.004, { seg: 1, res: 2, uv: 0.25 });
  }
  const label = m.material('Ivory craft supply tag', common.ivory, 3), front = parts[l.walls[1]];
  atlasDecal(label, 3, [front.center[0], front.center[1] - 0.012, front.max[2] + 0.0018], 0.076, 0.052);
  // Each original ball keeps its own blue, sage, rose or lilac. Fine crossings give the yarn a wound appearance.
  for (const i of l.yarn) {
    const ball = parts[i], seam = m.shade('Yarn crossings ' + i, ball.color, 0.84);
    for (const shift of [-0.016, 0, 0.016]) {
      const xy = Array.from({ length: 9 }, (_, j) => {
        const t = (j / 8 - 0.5) * 1.5;
        return [ball.center[0] + Math.sin(t) * ball.size[0] * 0.46, ball.center[1] + shift + Math.cos(t) * ball.size[1] * 0.16];
      });
      surfacePath(ball, seam, xy, 0.0014);
    }
  }
  const handle = parts[l.handles[0]], handleSeam = m.shade('Basket handle stitching', handle.color, 1.12);
  for (const side of [-1, 1]) {
    const x = handle.center[0] + side * handle.size[0] * 0.34;
    const p = surface(handle, x, basket.max[1] + 0.018);
    if (p) disk(common.brass, p, 0.0033, 0.0033, [0, 0, 1], 8);
  }
  const pouch = parts[l.pouch];
  // Needle case and a fine ruler rest inside the original side pouch, below the original shoulder/hand envelope.
  const needle = m.material('Needle case, original handle blue', handle.color, 2);
  roundedBox(needle, pouch.center[0] - 0.022, pouch.max[1] + 0.018, pouch.center[2], 0.016, 0.068, 0.017, 0.004, { seg: 1, res: 2 });
  for (let j = 0; j < 4; j++) line(handleSeam, [pouch.center[0] - 0.029, pouch.max[1] + j * 0.008, pouch.center[2] + 0.009], [pouch.center[0] - 0.015, pouch.max[1] + j * 0.008, pouch.center[2] + 0.009], 0.0011);
}

function sculptorDetails(parts, l, m, common) {
  const clay = parts[l.sculpture], incised = m.shade('Fine modelling strokes', clay.color, 0.86);
  const softClay = m.shade('Clay smoothing marks', clay.color, 1.025);
  // Shallow marks on the same unfinished oval sculpture, with no change to its shape or hand contact.
  for (let j = 0; j < 3; j++) {
    const xy = Array.from({ length: 15 }, (_, i) => {
      const t = i / 14;
      return [clay.center[0] - 0.075 + t * 0.15, clay.center[1] - 0.05 + j * 0.047 + Math.sin(t * Math.PI) * 0.012];
    });
    surfacePath(clay, incised, xy, 0.0017);
  }
  for (const side of [-1, 1]) {
    const p = surface(clay, clay.center[0] + side * 0.065, clay.center[1] + 0.057);
    if (p) disk(softClay, p, 0.008, 0.016, [0, 0, 1], 12);
  }
  for (const i of l.loops) stitchRect(parts[i], common.shade, 0.006, '+z', false);
  const pouch = parts[l.pouch], toolWood = m.material('Warm wooden modelling tool', pouch.color, 1);
  const toolSteel = common.metal;
  for (let j = 0; j < 2; j++) {
    const x = pouch.center[0] + (j - 0.5) * 0.033, y = pouch.max[1] + 0.013, z = pouch.center[2] - 0.002;
    roundedBox(toolWood, x, y, z, 0.012, 0.067, 0.012, 0.004, { seg: 1, res: 2 });
    roundedBox(toolSteel, x, y + 0.037, z, 0.01, 0.02, 0.008, 0.003, { seg: 1, res: 2 });
  }
  // Small traces of dry clay at the lower apron hem, kept in the original warm material family.
  const apron = parts[l.apron], dust = m.shade('Apron clay traces', apron.color, 1.11);
  for (let i = 0; i < 4; i++) {
    const x = apron.min[0] + 0.04 + i * 0.061, y = apron.min[1] + 0.042 + (i % 2) * 0.012;
    const p = surface(apron, x, y);
    if (p) disk(dust, p, 0.003 + (i % 2) * 0.002, 0.005, [0, 0, 1], 8);
  }
}

function painterDetails(parts, l, m, common) {
  const palette = parts[l.palette], wood = palette.color;
  const groove = m.shade('Palette thumb recess', wood, 0.67);
  const hole = surface(palette, palette.center[0] + 0.055, palette.center[2] - 0.028, 'up');
  if (hole) {
    disk(groove, hole, 0.013, 0.009, [0, 1, 0], 12);
    disk(m.shade('Worn palette hole rim', wood, 1.07), add(hole, [0.003, 0.0003, -0.001]), 0.007, 0.005, [0, 1, 0], 10);
  }
  for (const i of l.paints) {
    const paint = parts[i], highlight = m.shade('Original paint stroke ' + i, paint.color, 1.12);
    const p = surface(paint, paint.center[0] - 0.003, paint.center[2], 'up');
    if (p) disk(highlight, p, 0.007, 0.002, [0, 1, 0], 10);
  }
  // Brush ferrule and bristles use their own original colour on exactly the original angled blocks.
  if (l.shaft !== undefined) {
    const shaft = parts[l.shaft], grain = m.shade('Brush handle grain', shaft.color, 0.86);
    surfacePath(shaft, grain, [[shaft.center[0], shaft.min[1] + 0.025], [shaft.center[0], shaft.max[1] - 0.025]], 0.0018);
    for (const y of [shaft.min[1] + 0.03, shaft.max[1] - 0.032]) surfacePath(shaft, grain, [[shaft.min[0] + 0.004, y], [shaft.max[0] - 0.004, y]], 0.0022);
  }
  for (const [index, count, factor, name] of [[l.ferrule, 2, 0.79, 'Brush crimp seams'], [l.bristles, 7, 0.83, 'Individual bristle groups']]) {
    if (index === undefined) continue;
    const c = parts[index], ink = m.shade(name, c.color, factor), inset = c.size[0] * 0.17;
    for (let j = 1; j <= count; j++) {
      const y = c.min[1] + c.size[1] * j / (count + 1);
      surfacePath(c, ink, [[c.min[0] + inset, y], [c.max[0] - inset, y]], index === l.ferrule ? 0.002 : 0.0014);
    }
  }
  const hat = parts[l.hat], hatSeam = m.shade('Cap panel seams', hat.color, 0.89);
  for (const side of [-1, 1]) {
    const xy = Array.from({ length: 8 }, (_, j) => {
      const t = j / 7;
      return [hat.center[0] + side * (0.035 + 0.052 * t), hat.max[1] - 0.025 - t * hat.size[1] * 0.59];
    });
    surfacePath(hat, hatSeam, xy, 0.0018);
  }
  const brim = parts[l.brim];
  surfacePath(brim, hatSeam, [[brim.min[0] + 0.018, brim.center[2] + 0.018], [brim.center[0], brim.max[2] - 0.014], [brim.max[0] - 0.018, brim.center[2] + 0.018]], 0.0018, 'up');
  // The cap's back band remains the same lilac or mint as this individual original.
  const backBand = Array.from({ length: 13 }, (_, j) => [hat.center[0] + (j / 12 - 0.5) * hat.size[0] * 0.77, hat.min[1] + 0.024]);
  surfacePath(hat, hatSeam, backBand, 0.0022, '-z');
  for (const i of l.loops) stitchRect(parts[i], common.shade, 0.006);
  const apron = parts[l.apron];
  for (let j = 0; j < 6; j++) {
    const paint = parts[l.paints[j % l.paints.length]], mat = m.material('Small used paint fleck ' + j, paint.color, 2);
    const x = apron.center[0] + (j % 3 - 1) * 0.081, y = apron.min[1] + 0.044 + Math.floor(j / 3) * 0.048;
    const p = surface(apron, x, y);
    if (p) disk(mat, p, 0.003 + (j % 2) * 0.002, 0.006, [0, 0, 1], 8);
  }
}

export default async function make(row) {
  const key = row.short.replace(/^c132-/, '').replace(/-v1$/, ''), l = LOOKUP[key];
  if (!l) throw Error('Not a prp224 asset: ' + row.short);
  const source = original(row.short), parts = source.components, m = materialsFor();
  smoothFigure(parts, l, m);
  const common = commonDetails(parts, l, m);
  if (l.basket !== undefined) textileDetails(parts, l, m, common);
  if (l.sculpture !== undefined) sculptorDetails(parts, l, m, common);
  if (l.palette !== undefined) painterDetails(parts, l, m, common);
  exactCatalog(row, source);
  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 6000) throw Error('prp224 point budget exceeded: ' + points);
  return { materials: m.materials, textures: await sharedTextures(), bake: { strength: 0.19, far: 0.075, rays: 32 } };
}

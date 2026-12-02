// Three related classroom ecology exhibits. Original geometry is the measuring
// template: preserve every terrain layer, organism, arrow, plant, and sun position.
import { allParts, roundedBox, decal, cylinder } from '../../kit.mjs';
import { readOriginal, copyPart, ellipsoid, oval, rod, curve, treeTier, surfaceY, surfaceAt, fitToCatalog, keyOf, bounds } from './_bundle-prp294-geometry.mjs';
import { makeTextures, linearPalette } from './_bundle-prp294-textures.mjs';

export default async function make(row) {
  const variant = Number(row.short.slice(-3)) - 1, forest = variant === 0;
  const original = await readOriginal(row.short), [wood, metal, life] = original.groups;
  const terrain = life[0], height = (x, z) => surfaceY(terrain, x, z);
  const textures = await makeTextures(), materials = [], cache = new Map();
  function material(color, texture = 0, metallic = 0, name = 'Original colour') {
    const correction = metallic > 0.3 ? 1 - metallic : 1;
    const rgba = [color[0] * correction, color[1] * correction, color[2] * correction, 1];
    const key = `${keyOf(rgba)}:${texture}`;
    if (!cache.has(key)) { cache.set(key, materials.length); materials.push({ name, color: rgba, ...(texture === null ? {} : { texture }) }); }
    return cache.get(key);
  }
  const originalMat = (g, texture = 0) => material(g.colors[0], texture, g.originalMaterial.pbrMetallicRoughness.metallicFactor, g.originalMaterial.name);
  const copy = (g, texture = 0, options) => copyPart(g, (c, m) => material(c, texture, m.pbrMetallicRoughness.metallicFactor, m.name), options);
  const cream = material(linearPalette('ivory')), dark = material(linearPalette('charcoal'), null), pink = material(linearPalette('peach'));
  const eye = forest ? material([0.0343, 0.0704, 0.1248, 1], null) : originalMat(life[16], null);
  const label = material([1, 1, 1, 1], 2, 0, 'Shared Korean exhibit label atlas');
  const woodColor = wood[0].colors.find((_, i) => wood[0].positions[i * 3 + 1] === original.box.min[1]);
  const base = material(woodColor, 0, 0, 'This variant original plinth colour');
  const topOfPlinth = 0.10588235408067703;
  roundedBox(base, 0, topOfPlinth / 2, 0, original.box.size[0] - .002, topOfPlinth, .894, .007, { seg: 1, res: .4, uv: .35 });
  copy(wood[0], 1, { include: c => keyOf(c) !== keyOf(woodColor), uv: p => [p[0] * 1.2, p[1] * 2 + p[2] * .15] });
  copy(terrain, 0, { uv: p => [p[0] / .3, p[2] / .3], smooth: true });

  function atlas(part, rect) {
    const [x, y, w, h] = rect;
    for (let i = 0; i < part.uvs.length; i += 2) { part.uvs[i] = (x + part.uvs[i] * w) / 512; part.uvs[i + 1] = (y + part.uvs[i + 1] * h) / 512; }
    return part;
  }
  function restOnTerrain(part, x, z, w = part.box.max[0] - part.box.min[0], d = part.box.max[2] - part.box.min[2]) {
    const ground = height(x, z), dx = (height(x + .004, z) - height(x - .004, z)) / .008, dz = (height(x, z + .004) - height(x, z - .004)) / .008;
    let lift = 0;
    for (const a of [-w / 2, 0, w / 2]) for (const b of [-d / 2, 0, d / 2]) lift = Math.max(lift, height(x + a, z + b) - ground - dx * a - dz * b);
    // Keep the plaque and its print on the same plane. Independently draping
    // their different tessellations caused the ink to intersect the backing.
    for (let i = 0; i < part.positions.length; i += 3) part.positions[i + 1] += dx * (part.positions[i] - x) + dz * (part.positions[i + 2] - z) + lift + .0001;
    part.box = bounds(part.positions); return part;
  }
  function chip(col, r, x, z, w = .15, d = .040, y = height(x, z)) {
    restOnTerrain(roundedBox(cream, x, y + .003, z, w, .009, d, .004, { seg: 1, res: 1 }), x, z, w, d);
    restOnTerrain(atlas(decal(label, x, y + .0079, z, w - .004, d - .002), [col * 128 + 3, r * 64 + 3, 122, 58]), x, z, w, d);
  }
  // Recessed front plate fits inside the catalog footprint; all added furniture
  // hardware sits in the coloured plinth, below the original landscape strata.
  roundedBox(cream, 0, .054, .4476, .60, .068, .0034, .0016, { seg: 1, res: 1 });
  atlas(decal(label, 0, .054, .44935, .585, .063, '+z'), [3, variant * 64 + 2, 506, 60]);
  const brass = originalMat(life.at(-4));
  for (const x of [-.315, .315]) {
    cylinder(brass, x, .054, .448, .005, .002, { axis: 'z', seg: 8, res: 1 });
    rod(dark, [x - .002, .054, .4491], [x + .002, .054, .4491], .0006, 5);
  }
  atlas(decal(label, 0, .053, -.448, .28, .043, '-z'), [variant * 128 + 3, 387, 122, 58]);

  // The pole is the original width. Its metallic vertex colour is compensated
  // for the matte GLB writer, rather than becoming a bright yellow-white pole.
  copy(metal[0]);
  const sunIndex = forest ? 16 : variant === 1 ? 20 : 23;
  const sun = life[sunIndex], sunMat = originalMat(sun), pole = originalMat(metal[0]);
  ellipsoid(sunMat, sun.box, { seg: 20, rings: 10 });
  const [sx, sy, sz] = sun.box.center, [sw, sh, sd] = sun.box.size;
  const sunZ = (x, y) => sz + sd / 2 * Math.sqrt(Math.max(.05, 1 - ((x - sx) / (sw / 2)) ** 2 - ((y - sy) / (sh / 2)) ** 2));
  for (const side of [-1, 1]) {
    const x = sx + side * .019, y = sy + .005;
    oval(eye, x, y, sunZ(x, y), .007, .011, .004, { seg: 8, rings: 4 });
    oval(cream, x - .001, y + .002, sunZ(x, y) + .002, .002, .003, .0015, { seg: 6, rings: 4 });
  }
  curve(pole, Array.from({ length: 7 }, (_, i) => {
    const x = sx - .020 + i / 6 * .040, y = sy - .021 + .009 * ((i - 3) / 3) ** 2;
    return [x, y, sunZ(x, y) + .001];
  }), .0015);
  cylinder(pole, sx, height(sx, sz) + .002, sz, .014, .012, { seg: 10, res: 1 });
  roundedBox(cream, sx, .437, sz + .010, .076, .027, .004, .0015, { seg: 1, res: 1 });
  atlas(decal(label, sx, .437, sz + .0121, .072, .025, '+z'), [387, 323, 122, 58]);

  // Keep both original arrow shafts and their separate conical heads.
  for (let i = sunIndex + 1; i < life.length; i++) copy(life[i]);
  for (const x of [-.32, .045]) {
    const z = .29689;
    rod(brass, [x, height(x, z) - .001, z], [x, .204, z], .004, 7);
  }

  if (forest) {
    for (let i = 1; i < wood.length; i++) copy(wood[i], 1, { uv: p => [p[0] * 8 + p[2] * 4, p[1] * 2] });
    for (let i = 1; i <= 9; i++) treeTier(originalMat(life[i], 4), life[i].box);
    // Grounded tufts and small moss pebbles, kept clear of the original animals.
    const grass = originalMat(life[1]), moss = originalMat(terrain);
    for (const [x, z] of [[-.52, -.09], [-.06, -.14], [.44, -.09], [-.43, .07], [.48, .20]]) {
      const y = height(x, z);
      for (const dx of [-.011, 0, .011]) curve(grass, [[x, y - .002, z], [x + dx, y + .022 - Math.abs(dx), z - .005]], .0025);
      oval(moss, x + .015, y + .001, z + .006, .033, .009, .025, { seg: 8, rings: 4 });
    }
    const bunny = life[10], bunnyMat = originalMat(bunny);
    for (let i = 10; i <= 12; i++) ellipsoid(bunnyMat, life[i].box);
    for (let i = 11; i <= 12; i++) {
      const b = life[i].box;
      oval(pink, b.center[0], b.center[1] + .010, b.max[2] - .0028, .012, .081, .003, { seg: 10, rings: 6 });
    }
    const [bx, by, bz] = bunny.box.center;
    const bunnyZ = (x, y) => bz + bunny.box.size[2] / 2 * Math.sqrt(Math.max(.05, 1 - ((x - bx) / (bunny.box.size[0] / 2)) ** 2 - ((y - by) / (bunny.box.size[1] / 2)) ** 2));
    for (const side of [-1, 1]) {
      const x = bx + side * .027, y = by + .014;
      oval(eye, x, y, bunnyZ(x, y), .008, .010, .004, { seg: 8, rings: 4 });
      oval(cream, x - .001, y + .002, bunnyZ(x, y) + .002, .0024, .003, .001, { seg: 6, rings: 4 });
      oval(bunnyMat, bx + side * .041, bunny.box.min[1] + .013, bz + .020, .042, .024, .047, { seg: 10, rings: 6 });
    }
    oval(pink, bx, by + .001, bunnyZ(bx, by + .001) + .0006, .010, .006, .004, { seg: 8, rings: 4 });
    curve(eye, [[bx, by - .002, bunnyZ(bx, by - .002) + .001], [bx, by - .008, bunnyZ(bx, by - .008) + .001], [bx + .007, by - .011, bunnyZ(bx + .007, by - .011) + .001]], .0009);

    const fox = life[13], foxMat = originalMat(fox), [fx, fy, fz] = fox.box.center;
    ellipsoid(foxMat, fox.box);
    for (let i = 14; i <= 15; i++) {
      copy(life[i]); const b = life[i].box;
      oval(pink, b.center[0], b.center[1] + .002, b.max[2] - .009, .019, .027, .003, { seg: 8, rings: 4 });
    }
    oval(cream, fox.box.max[0] - .022, fy - .010, fz, .041, .028, .055, { seg: 12, rings: 6 });
    oval(eye, fox.box.max[0] - .002, fy - .006, fz, .011, .010, .015, { seg: 8, rings: 4 });
    for (const side of [-1, 1]) {
      oval(eye, fx + .067, fy + .019, fz + side * .036, .008, .009, .004, { seg: 8, rings: 4 });
      curve(foxMat, [[fx + .051, fy - .014, fz + side * .029], [fx + .073, fy - .020, fz + side * .022], [fx + .088, fy - .013, fz + side * .014]], .0012);
    }
    chip(0, 3, -.454, .374, .164);
    chip(0, 4, -.228, .374, .136);
    chip(1, 4, .274, .374, .136);
    chip(2, 5, -.17, -.047, .145, .039);
  } else {
    const pond = life[1];
    ellipsoid(originalMat(pond, 3), pond.box, { seg: 24, rings: 8, uv: p => [(p[0] - pond.box.min[0]) / pond.box.size[0], (p[2] - pond.box.min[2]) / pond.box.size[2]] });
    for (let i = 2; i <= 13; i++) copy(life[i], i % 4 === 2 ? 0 : 4, {
      uv: p => [.51 + .47 * ((p[0] - life[i].box.min[0]) / Math.max(.001, life[i].box.size[0])), .752 + .244 * (1 - (p[1] - life[i].box.min[1]) / Math.max(.001, life[i].box.size[1]))],
    });
    // A thin raised centre vein follows each original leaf, including its bend.
    for (const i of [3, 4, 5, 7, 8, 9, 11, 12, 13]) {
      const b = life[i].box, leftLeaf = i % 4 !== 0, a = leftLeaf ? b.max[0] : b.min[0], tip = leftLeaf ? b.min[0] : b.max[0];
      const points = Array.from({ length: 5 }, (_, k) => {
        const t = .16 + k / 4 * .66, x = a + (tip - a) * t, y = b.center[1] + (t - .5) * .016;
        return [x, y, surfaceAt(life[i], x, y, 2) + .0003];
      });
      curve(originalMat(life[2]), points, .00065);
    }
    function fish(index) {
      const body = life[index], tail = life[index + 1], eyeball = life[index + 2], b = body.box, [x, y, z] = b.center;
      const skin = originalMat(body, 4), plain = originalMat(body), gill = material(body.colors[0].map(v => v * .72), null);
      ellipsoid(skin, b, { uv: p => [.502 + .496 * (p[0] - b.min[0]) / b.size[0], .502 + .244 * (1 - (p[1] - b.min[1]) / b.size[1])] });
      copy(tail);
      ellipsoid(originalMat(eyeball, null), eyeball.box, { seg: 10, rings: 6 });
      oval(cream, eyeball.box.center[0] - .001, eyeball.box.center[1] + .002, eyeball.box.max[2] - .001, b.size[0] * .018, b.size[0] * .024, .0015, { seg: 6, rings: 4 });
      const back = { ...eyeball.box, center: [eyeball.box.center[0], eyeball.box.center[1], 2 * z - eyeball.box.center[2]] };
      ellipsoid(originalMat(eyeball, null), back, { seg: 10, rings: 6 });
      const surface = (xx, yy, side) => z + side * b.size[2] / 2 * Math.sqrt(Math.max(.02, 1 - ((xx - x) / (b.size[0] / 2)) ** 2 - ((yy - y) / (b.size[1] / 2)) ** 2));
      for (const side of [-1, 1]) {
        curve(gill, Array.from({ length: 6 }, (_, i) => {
          const t = (i / 5 - .5) * 1.1, xx = x + b.size[0] * .23 - Math.cos(t) * b.size[0] * .035, yy = y + Math.sin(t) * b.size[1] * .34;
          return [xx, yy, surface(xx, yy, side) + side * .0006];
        }), .0010);
        oval(plain, x - b.size[0] * .04, y - b.size[1] * .08, surface(x - b.size[0] * .04, y - b.size[1] * .08, side), b.size[0] * .27, b.size[1] * .20, .004, { seg: 10, rings: 4 });
        const tb = tail.box;
        for (const v of [-.35, 0, .35]) curve(gill, [[tb.max[0] - .002, y, z + side * .0008], [tb.min[0] + .003, y + tb.size[1] * v, z + side * .0008]], .00065);
      }
    }
    fish(14); fish(17);
    // Use the same measured turtle shell and separate two flippers. The small
    // head fits wholly inside the original combined animal envelope.
    if (variant === 2) {
      const shell = life[20], b = shell.box;
      ellipsoid(originalMat(shell, 4), b, { seg: 20, rings: 8, uv: p => [.004 + .492 * (p[0] - b.min[0]) / b.size[0], .504 + .492 * (p[2] - b.min[2]) / b.size[2]] });
      for (let i = 21; i <= 22; i++) ellipsoid(originalMat(life[i]), life[i].box, { seg: 12, rings: 6 });
      const green = originalMat(life[21]), hx = b.center[0], hy = b.center[1];
      oval(green, hx, hy, -.066, .041, .024, .025, { seg: 12, rings: 6 });
      for (const s of [-1, 1]) oval(eye, hx + s * .009, hy + .006, -.055, .0045, .005, .003, { seg: 8, rings: 4 });
      for (const i of [21, 22]) {
        const f = life[i].box;
        for (const dx of [-.012, 0, .012]) curve(originalMat(shell), [[f.center[0] + dx, f.max[1] - .002, f.max[2] - .012], [f.center[0] + dx, f.max[1] - .004, f.max[2] - .002]], .0007);
      }
      chip(1, 5, .11, -.292, .117, .036);
    }
    const sand = originalMat(terrain), reed = originalMat(life[2]);
    for (const [x, z] of [[-.49, .04], [.51, .07], [.48, -.30], [-.28, -.35], [.52, .30]]) {
      const y = height(x, z);
      oval(sand, x, y + .002, z, .029, .010, .020, { seg: 8, rings: 4 });
      oval(sand, x + .022, y + .001, z + .012, .016, .006, .012, { seg: 8, rings: 4 });
    }
    for (const i of [2, 6, 10]) {
      const b = life[i].box, x = b.center[0], z = b.center[2], y = height(x, z);
      oval(reed, x, y + .002, z, .035, .010, .027, { seg: 8, rings: 4 });
    }
    chip(0, 3, -.454, .374, .164);
    chip(2, 4, -.205, .374, .176);
    chip(3, 4, .274, .374, .176);
    chip(0, 5, .518, -.145, .105, .036);
  }

  // Small calibration strip and honest handling wear fit an educational exhibit.
  restOnTerrain(atlas(decal(label, .536, height(.536, .19) + .001, .19, .142, .024), [4, 451, 504, 58]), .536, .19);
  fitToCatalog(original, row);
  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 6000 || textures.length > 6) throw Error(`Food web exceeds hard budget: ${points} points, ${textures.length} textures`);
  return { materials, textures, bake: { strength: .12 } };
}

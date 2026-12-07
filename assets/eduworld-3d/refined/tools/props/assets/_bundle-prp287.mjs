// Three measured moon-phase teaching aids; front, original colours and all original parts are retained.
import { roundedBox, cylinder as kitCylinder, decal, box, allParts } from '../../kit.mjs';
import { readOriginal, moon, globe, land, orbit, catalogSize } from './_bundle-prp287-source.mjs';
import { commonTextures, boardPrinting, tablePrinting, railPrinting } from './_bundle-prp287-textures.mjs';

const rounded = { seg: 1, res: 2, uv: 0.3 };
function cylinder(material, x, y, z, radius, length, options = {}) {
  const part = kitCylinder(material, x, y, z, radius, length, options);
  // The kit's z-axis placement reflects its y-axis mesh. Correct its winding here.
  if (options.axis === 'z') for (let i = 0; i < part.indices.length; i += 3) {
    [part.indices[i + 1], part.indices[i + 2]] = [part.indices[i + 2], part.indices[i + 1]];
  }
  return part;
}
const centerBox = (p, material, radius = 0.006) => roundedBox(material, ...p.center, ...p.size, Math.min(radius, Math.min(...p.size) * 0.22), rounded);
function tag(material, index, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), x0 = index % 2 / 2, y0 = Math.floor(index / 2) / 4;
  p.uvs = p.uvs.map((v, i) => i % 2 ? y0 + v / 4 : x0 + v / 2);
  return p;
}

export default async function make(row) {
  const source = await readOriginal(row.short), variant = Number(row.short.slice(-3));
  const textures = await commonTextures(), materials = [], map = new Map();
  function material(name, color, metallic = 0, texture = 0) {
    // Original metal base colours need their diffuse fraction because the kit exports metalness zero.
    const factor = metallic > 0.3 ? 1 - metallic : 1;
    const key = color.join(',') + ':' + factor + ':' + texture;
    if (map.has(key)) return map.get(key);
    const index = materials.length;
    materials.push({ name, color: [...color.map((v) => v * factor), 1], ...(texture === null ? {} : { texture }) });
    map.set(key, index); return index;
  }
  const originalMaterial = (part, name = 'Original enamel') => material(name, part.color, part.metallic);
  const printMaterial = (name, texture) => { const index = materials.length; materials.push({ name, texture }); return index; };
  const LABEL = printMaterial('Korean instruction and service labels', 3);
  const moons = source.learning.filter((p) => p.colours.some((c) => c[0] > 0.9) && p.colours.some((c) => c[0] < 0.1));
  const light = moons[0].colours.find((c) => c[0] > 0.9), dark = moons[0].colours.find((c) => c[0] < 0.1);
  const LIT = material('Original ivory lunar hemisphere · crater glaze', light, 0, 1);
  const DARK = material('Original navy lunar hemisphere · crater glaze', dark, 0, 1);
  const steelPart = source.metal.find((p) => p.color[0] > 0.25 && p.color[0] < 0.5);
  const STEEL = originalMaterial(steelPart, 'Original grey metal · diffuse compensated');
  const NAVY = material('Dark engraved seams', dark, 0, null);
  const bolt = (x, y, z, axis = 'y', radius = 0.004, direction = 1) => {
    cylinder(STEEL, x, y, z, radius, 0.0024, { axis, seg: 6, res: 2 });
    if (axis === 'z') box(NAVY, x, y, z + direction * 0.0013, radius * 1.25, radius * 0.23, 0.0003);
    else box(NAVY, x, y + 0.0013, z, radius * 1.25, 0.0003, radius * 0.23);
  };

  // Refine every source slab, apron, foot, upright and rail in its original place and colour.
  for (const p of source.paint) centerBox(p, originalMaterial(p));
  const ring = source.metal.find((p) => p.positions.length / 3 > 1000);
  for (const p of source.metal) {
    const mat = originalMaterial(p, 'Original frame / rotating shaft');
    if (p === ring) { orbit(p, mat, variant === 1); continue; }
    const axis = p.size.indexOf(Math.max(...p.size));
    const isSquareLeg = p.color[0] < 0.1;
    if (isSquareLeg) {
      centerBox(p, mat, 0.004);
      // A slim sleeve seam at the foot of each original square post.
      box(mat, p.center[0], p.min[1] + 0.018, p.center[2], p.size[0] + 0.002, 0.009, p.size[2] + 0.002);
    } else {
      cylinder(mat, ...p.center, p.size[(axis + 1) % 3] / 2, p.size[axis], { axis: ['x', 'y', 'z'][axis], seg: 8, res: 2 });
      if (axis === 1) {
        cylinder(STEEL, p.center[0], p.min[1] + 0.004, p.center[2], Math.min(p.size[0] * 1.05, 0.022), 0.008, { seg: 8, res: 2 });
      } else if (axis === 2 && p.size[0] < 0.02) {
        cylinder(mat, p.center[0], p.center[1], p.min[2] + p.size[2] * 0.54, p.size[0] * 0.83, 0.014, { axis: 'z', seg: 8, res: 2 });
      }
    }
  }
  for (const p of moons) moon(p, LIT, DARK);
  const earth = source.learning.find((p) => p.color[2] > 0.5 && p.color[0] < 0.15);
  if (earth) {
    globe(earth, material('Original ocean blue · longitude and latitude', earth.color, 0, 2));
    source.learning.filter((p) => p.color[1] > 0.3 && p.color[0] < 0.2 && p.color[2] < 0.3).forEach((p, i) => land(p, earth, originalMaterial(p, 'Original green land patch ' + (i + 1)), i));
  }
  const sun = source.learning.find((p) => p.color[0] > 0.7 && p.color[0] < 0.97 && p.color[1] > 0.4 && p.color[2] < 0.2);
  if (sun) globe(sun, material('Original golden sun · fine teaching-globe parallels', sun.color, 0, 2));

  if (variant === 1) {
    const panel = source.paint[0];
    textures.push(await boardPrinting(panel, moons, earth, panel.color, light));
    const PRINT = printMaterial('Blue face · Korean phase names and orbit scale', textures.length - 1);
    decal(PRINT, panel.center[0], panel.center[1], panel.max[2] + 0.00025, panel.size[0] - 0.012, panel.size[1] - 0.012, '+z');
    for (const x of [panel.min[0] + 0.027, panel.max[0] - 0.027]) for (const y of [panel.min[1] + 0.027, panel.max[1] - 0.027]) {
      bolt(x, y, panel.max[2] + 0.0018, 'z');
      cylinder(STEEL, x, y, panel.min[2] - 0.0012, 0.004, 0.002, { axis: 'z', seg: 8, res: 2 });
    }
    // Small reverse-side teaching and inspection labels leave the original blue back visible.
    tag(LABEL, 0, 0, 0.79, panel.min[2] - 0.0003, 0.32, 0.08, '-z');
    tag(LABEL, 7, 0, 0.67, panel.min[2] - 0.0003, 0.29, 0.0725, '-z');
    tag(LABEL, 6, 0, 0.30, panel.min[2] - 0.0003, 0.19, 0.0475, '-z');
    for (const foot of source.paint.slice(1)) {
      for (const dz of [-0.12, 0.12]) bolt(foot.center[0], foot.max[1] + 0.0013, foot.center[2] + dz);
      // Fine mould parting seam in the same turquoise enamel.
      const mat = originalMaterial(foot);
      roundedBox(mat, foot.center[0], 0.015, foot.max[2] - 0.003, foot.size[0] - 0.018, 0.002, 0.002, 0.0006, rounded);
    }
  } else {
    const top = source.paint.find((p) => p.color[0] > 0.9), frame = source.paint.find((p) => p.size[0] === source.extent.size[0]);
    textures.push(await tablePrinting(top, moons, top.color, dark, variant === 3));
    const TOP = printMaterial('Original ivory worktop · printed observation guide', textures.length - 1);
    decal(TOP, top.center[0], top.max[1] + 0.00025, top.center[2], top.size[0] - 0.006, top.size[2] - 0.006, 'up');
    // The original cream laminate and coloured edge band remain distinct, with a small join line.
    for (const x of [top.min[0] + 0.024, top.max[0] - 0.024]) for (const z of [top.min[2] + 0.024, top.max[2] - 0.024]) bolt(x, top.max[1] + 0.0018, z);
    for (const leg of source.metal.filter((p) => p.color[0] < 0.1)) {
      bolt(leg.center[0], frame.min[1] + 0.024, leg.max[2] + 0.0016, 'z', 0.0035);
    }
    // Small flush-mounted fasteners on both coloured edge bands. These also keep the
    // physical envelope outside the applied labels, so both measured bounds agree.
    for (const side of [-1, 1]) for (const x of [frame.min[0] + 0.035, frame.max[0] - 0.035]) {
      bolt(x, frame.center[1], frame.center[2] + side * (frame.size[2] / 2 + 0.0008), 'z', 0.0035, side);
    }
    tag(LABEL, 5, -frame.size[0] * 0.29, frame.center[1], frame.min[2] - 0.0003, 0.19, 0.0475, '-z');
    if (variant === 2) {
      const rail = source.paint.find((p) => p.center[2] > 0.15 && p.size[0] > 0.8);
      textures.push(await railPrinting(rail.color, light));
      const PRINT = printMaterial('Original navy front rail · eight Korean moon phases', textures.length - 1);
      decal(PRINT, rail.center[0], rail.center[1], rail.max[2] + 0.00025, rail.size[0] - 0.012, rail.size[1] - 0.007, '+z');
      for (const x of [rail.min[0] + 0.013, rail.max[0] - 0.013]) bolt(x, rail.center[1], rail.max[2] + 0.0018, 'z', 0.003);
    } else {
      tag(LABEL, 0, 0, frame.center[1], frame.max[2] + 0.0003, 0.27, 0.053, '+z');
      // A short index collar makes the sun's distinct original thicker post read as an adjustable mount.
      cylinder(STEEL, sun.center[0], top.max[1] + 0.018, sun.center[2], 0.014, 0.018, { seg: 8, res: 2 });
    }
  }

  catalogSize(source, row);
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000 || textures.length > 6) throw new Error(`Bundle budget exceeded: ${points} points / ${textures.length} textures`);
  return { materials, textures, bake: { strength: 0.12 } };
}

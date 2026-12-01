import { allParts, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { readOriginal, addOriginal, finishGeometry, softBox } from './_bundle-prp177-source.mjs';
import { bundleTextures, atlasUV } from './_bundle-prp177-textures.mjs';

const near = (a, b) => Math.abs(a - b) < 0.0002;
const colorNear = (a, b) => a.every((v, i) => near(v, b[i]));
const linear = n => { n /= 255; return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; };

export default async function make(row) {
  const rescue = row.short.includes('mountain-rescue');
  const variant = Number(row.short.match(/-(00[123])-v1$/)[1]) - 1;
  const source = readOriginal(row.short);
  const materials = source.colors.map((color, i) => ({ name: 'Original-' + i, color: [...color, 1] }));
  const material = c => {
    const i = source.colors.findIndex(a => colorNear(a, c));
    if (i < 0) throw new Error('Missing colour in this original: ' + c.join(','));
    return i;
  };
  const IVORY = material([0.85499, 0.80695, 0.68669]);
  const METAL = material([0.33245, 0.40724, 0.43966]);
  const NAVY = material([0.03434, 0.07036, 0.12477]);
  const GLASS = material([0.55834, 0.77582, 0.82279]);
  const TIRE = material([0.12477, 0.16513, 0.19462]);
  const TEAL = material([0.1912, 0.41254, 0.39676]);
  const BODY = source.components.find(c => c.axisBox && c.size[1] > 0.8 && c.size[2] > 1.5).materials.keys().next().value;
  const addMat = (name, color, texture) => {
    const id = materials.length; materials.push({ name, ...(color ? { color: [...color, 1] } : {}), ...(texture !== undefined ? { texture } : {}) }); return id;
  };
  const ATLAS = addMat('Service labels and hardware atlas', null, 1);
  const RUBBER = TIRE;
  const WHITE = addMat('Reflector highlight', PALETTE.ivory.map(linear));
  // Neutral, very fine paint grain without changing a vehicle's original hue.
  const surfaceCorrection = 1 / linear(PALETTE.white[0]);
  for (const id of [BODY, IVORY]) {
    materials[id].texture = 0;
    materials[id].color = [...source.colors[id].map(c => Math.min(1, c * surfaceCorrection)), 1];
  }
  materials[GLASS].texture = 2;
  addOriginal(source);

  const small = softBox;
  const thin = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d);
  const sticker = (tile, x, y, z, w, h, facing) => atlasUV(decal(ATLAS, x, y, z, w, h, facing), tile);
  const cargo = source.components.find(c => c.axisBox && c.size[1] > 0.8 && c.size[2] > 1.5);
  const [cx, cy, cz] = cargo.center, [bw, bh, bd] = cargo.size;
  const back = cz + bd / 2;
  const floor = cy - bh / 2, roof = cy + bh / 2;
  const cab = source.components.find(c => !c.axisBox && c.size[0] > 1 && c.size[1] > 0.6 && c.center[2] < 0);
  const cabY = cab.center[1], cabZ = cab.center[2];
  const wheels = source.nodes.filter(n => n.extras?.kind === 'static-wheel-reference');
  const wheelY = wheels[0].translation[1], radius = rescue ? 0.3 : 0.26;
  const frontLight = source.components.find(c => [...c.materials.keys()].some(m => colorNear(source.colors[m], [1, 0.87137, 0.54572])));
  const frontZ = frontLight.center[2] - frontLight.size[2] / 2;
  const frontY = frontLight.center[1];

  // Cab doors: body-coloured lower leaves, perimeter seams, original ivory pulls,
  // sill steps, mirror lenses and small indicator markers on both sides.
  for (const side of [-1, 1]) {
    const face = side > 0 ? '+x' : '-x';
    const sx = side * 0.562;
    for (const z of [cabZ - cab.size[2] * 0.29, cabZ + cab.size[2] * 0.32]) {
      thin(METAL, sx, floor + 0.135, z, 0.003, 0.245, 0.006);
    }
    thin(METAL, sx, floor + 0.018, cabZ + 0.012, 0.003, 0.007, cab.size[2] * 0.63);
    small(METAL, side * 0.588, floor - 0.025, cabZ + 0.22, 0.065, 0.028, 0.27);
    for (const z of [-0.065, 0, 0.065]) thin(RUBBER, side * 0.588, floor - 0.009, cabZ + 0.22 + z, 0.045, 0.002, 0.017);
    const mirror = source.components.find(c => c.axisBox && near(c.size[0], 0.11) && near(c.size[1], 0.08) && c.center[0] * side > 0);
    if (mirror) sticker(8, mirror.center[0], mirror.center[1], mirror.center[2] - 0.0502, 0.085, 0.052, '-z');
    sticker(4, side * 0.563, floor + 0.20, cabZ + 0.04, 0.23, 0.095, face);
    thin(WHITE, side * 0.563, floor + 0.10, cabZ - 0.28, 0.002, 0.036, 0.047);
  }

  // Real opaque glass is preserved on precisely the original window polygons.
  // Map the reflection texture over each individual pane, then add two wipers.
  const glassParts = allParts().filter(p => p.material === GLASS);
  for (const pane of glassParts) {
    const normal = pane.normals.slice(0, 3).map(Math.abs);
    const ax = normal[0] > normal[2] ? 2 : 0;
    const lo = Math.min(...pane.positions.filter((_, i) => i % 3 === ax));
    const hi = Math.max(...pane.positions.filter((_, i) => i % 3 === ax));
    const yl = Math.min(...pane.positions.filter((_, i) => i % 3 === 1));
    const yh = Math.max(...pane.positions.filter((_, i) => i % 3 === 1));
    pane.uvs = Array.from({ length: pane.positions.length / 3 }, (_, i) => [
      (pane.positions[i * 3 + ax] - lo) / (hi - lo), 1 - (pane.positions[i * 3 + 1] - yl) / (yh - yl),
    ]).flat();
  }
  const windscreen = source.components.find(c => c.size[0] > 0.8 && c.size[1] > 0.5 && c.size[2] < 0.2 && c.center[2] < cabZ);
  const glassBottom = windscreen.box.min[1];
  const slope = windscreen.size[2] / windscreen.size[1];
  for (const side of [-1, 1]) {
    const y = glassBottom + 0.065;
    const z = windscreen.box.min[2] + 0.065 * slope - 0.006;
    const p = thin(NAVY, side * 0.22, y, z, 0.29, 0.012, 0.009);
    transform(p, { rotZ: side * 10, about: [side * 0.22, y, z] });
  }
  sticker(6, 0, frontY - 0.015, frontZ + 0.025, 0.29, 0.095, '-z');
  sticker(4, 0, frontY - 0.115, frontZ + 0.028, 0.25, 0.065, '-z');

  // Side service lettering occupies the original coloured side, below the existing
  // green medical cross. The colour of all compartment doors remains unchanged.
  for (const side of [-1, 1]) {
    const face = side > 0 ? '+x' : '-x';
    sticker(rescue ? 1 : 0, side * 0.562, cy - bh * 0.22, cz - 0.02, 0.42, Math.min(0.29, bh * 0.31), face);
    sticker(rescue ? 3 : 2, side * 0.5625, cy + bh * 0.30, cz + bd * 0.27, 0.28, 0.145, face);
    // Two small flush latches and individually modelled hinge knuckles.
    for (const z of [cz - bd * 0.32, cz + bd * 0.30]) {
      sticker(5, side * 0.563, cy - bh * 0.015, z, 0.115, 0.10, face);
      thin(METAL, side * 0.562, cy - bh * 0.30, z + 0.055, 0.004, 0.08, 0.014);
      thin(IVORY, side * 0.565, cy - bh * 0.30, z + 0.055, 0.005, 0.035, 0.018);
    }
    // Short retroreflector inserts sit within the existing ivory skirt.
    for (const z of [cz - bd * 0.38, cz + bd * 0.39]) {
      thin(TEAL, side * 0.581, floor + 0.045, z, 0.002, 0.022, 0.115);
    }
  }

  // Rear door locks, asymmetric small service labels, hinge plates, rain gutter,
  // number plate, reverse-light inserts and bumper grip pads.
  for (const side of [-1, 1]) {
    for (const y of [floor + bh * 0.25, floor + bh * 0.78]) {
      small(METAL, side * 0.48, y, back + 0.015, 0.05, 0.075, 0.025, 0.004);
      thin(IVORY, side * 0.48, y, back + 0.029, 0.028, 0.024, 0.002);
    }
    sticker(5, side * 0.118, floor + bh * 0.43, back + 0.010, 0.09, 0.11, '+z');
    thin(WHITE, side * 0.3584, frontY + 0.006, row.d / 2 - 0.0002, 0.029, 0.059, 0.0003);
    thin(RUBBER, side * 0.30, floor - 0.001, row.d / 2 - 0.047, 0.18, 0.008, 0.036);
  }
  sticker(rescue ? 1 : 0, -0.25, floor + bh * 0.76, back + 0.013, 0.30, 0.24, '+z');
  sticker(rescue ? 3 : 2, 0.25, floor + bh * 0.74, back + 0.013, 0.26, 0.12, '+z');
  sticker(4, 0, frontY - 0.025, row.d / 2 - 0.005, 0.27, 0.095, '+z');
  small(IVORY, 0, roof - 0.035, back + 0.022, 1.10, 0.024, 0.035, 0.006);

  // Original wheels, ivory rims and spokes remain at their original centres and
  // radius. Tiny steel fasteners and tread markers add legibility without bulk.
  for (const wheel of wheels) {
    const [x, y, z] = wheel.translation, side = Math.sign(x);
    for (let i = 0; i < 4; i++) {
      const angle = i * Math.PI / 2;
      const yy = y + Math.sin(angle) * radius * 0.31, zz = z + Math.cos(angle) * radius * 0.31;
      const bolt = cylinder(IVORY, side * 0.657, yy, zz, 0.011, 0.004, { axis: 'x', seg: 6, res: 4 });
      bolt.decal = true;
    }
  }

  if (rescue) {
    // Preserve the original single/double/triple warm wooden rooftop crates.
    // Add ivory lid latches, securing webbing and small equipment inventory labels.
    const lids = source.components.filter(c => c.axisBox && near(c.size[1], 0.035) && c.center[1] > 1.7);
    for (const lid of lids) {
      const [x, y, z] = lid.center;
      for (const zz of [-0.15, 0.15]) {
        thin(NAVY, x, y + 0.018, z + zz, 0.205, 0.001, 0.017);
        small(METAL, x, y - 0.115, z + zz, 0.225, 0.025, 0.018, 0.004);
      }
      sticker(11, x, y - 0.11, z + 0.241, 0.16, 0.078, '+z');
      thin(METAL, x, y - 0.022, z - 0.252, 0.055, 0.035, 0.005);
    }
    // Small rescue rope and a first-aid marking on the original roof carrier.
    const rackZ = 0.52875;
    sticker(9, 0, roof + 0.001, rackZ + 0.44, 0.20, 0.13, 'up');
  } else {
    // The box ambulance keeps its tall patient compartment and original roof bar.
    // A discreet oxygen-service hatch is added below the medical symbol.
    for (const side of [-1, 1]) {
      sticker(15, side * 0.564, floor + 0.21, cz + bd * 0.33, 0.13, 0.15, side > 0 ? '+x' : '-x');
    }
  }

  const points = finishGeometry(row);
  const textures = await bundleTextures();
  if (textures.length > 6) throw new Error('Hard texture budget exceeded');
  console.log(`prp177 source palette retained; variant ${variant + 1}; ${points} points; ${textures.length} textures`);
  return { materials, textures, bake: { strength: 0.24, far: 0.13, rays: 32 } };
}

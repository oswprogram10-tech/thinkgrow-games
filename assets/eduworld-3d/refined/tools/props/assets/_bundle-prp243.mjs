// Six large mammals: original anatomy and original linear coat colours, with
// smooth tangent patches and small, embedded species-specific surface details.
import { drawing } from '../../style.mjs';
import { loadOriginal, emitComponent, colourKey, curve, tube, fitCatalog, add, mul, unit, cross } from './_bundle-prp243-geometry.mjs';

const ANIMALS = {
  giraffe: { head: 18, muzzle: 19, ears: [24, 26], inner: [25, 27], feet: [3, 7, 11, 15], neck: 17, tail: 29, horns: [30, 31] },
  dromedary: { head: 18, muzzle: 19, ears: [24, 25], feet: [3, 7, 11, 15], neck: 17, tail: 27, humps: [28] },
  'bactrian-camel': { head: 18, muzzle: 19, ears: [24, 25], feet: [3, 7, 11, 15], neck: 17, tail: 27, humps: [28, 29] },
  yak: { head: 18, muzzle: 19, ears: [24, 25], feet: [3, 7, 11, 15], neck: 17, tail: 27, horns: [28, 29], shoulder: 30, skirts: [31, 32], forelock: 33 },
  zebra: { head: 14, bridge: 15, muzzle: 16, ears: [21, 23], inner: [22, 24], feet: [3, 6, 9, 12], neck: 13, tail: 26, mane: 27 },
  elephant: { head: 14, muzzle: 15, ears: [18, 19], feet: [3, 6, 9, 12], neck: 13, tail: 20, fan: 21, tusks: [22, 23], trunk: 24 },
};

async function coatTexture(elephant) {
  // The same neutral texture recipe is reused throughout the bundle. The tint
  // comes only from this model's source COLOR_0, without a palette conversion.
  let marks = '';
  for (let i = 0; i < (elephant ? 70 : 150); i++) {
    const x = (i * 73.331 + 11) % 256, y = (i * 49.71 + 7) % 256;
    marks += elephant
      ? `<path d="M${x - 6} ${y} q6 -2 13 0"/>`
      : `<path d="M${x} ${y} q-1 3 ${i % 2 ? 1 : -1} 7"/>`;
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#fff"/><g fill="none" stroke="#747474" stroke-opacity=".075" stroke-width=".65" stroke-linecap="round">${marks}</g></svg>`, 256, 256);
}

export default async function make(row) {
  const animal = row.short.replace(/^a160-/, '').replace(/-001-v1$/, ''), look = ANIMALS[animal];
  if (!look) throw Error('Unknown prp243 animal: ' + animal);
  const source = loadOriginal(row.short), parts = source.components, materials = [], materialMap = new Map();
  const bodyColour = parts[0].colours[0], darkColour = parts[look.feet[0]].colours[0];
  function material(colour, texture = false, name = 'original') {
    const key = colourKey(colour) + ':' + texture;
    if (!materialMap.has(key)) {
      materialMap.set(key, materials.length);
      materials.push({ name: `${animal}-${name}-${colourKey(colour)}`, color: [...colour.slice(0, 3), 1], ...(texture ? { texture: 0 } : {}) });
    }
    return materialMap.get(key);
  }
  const coat = material(bodyColour, true, 'coat');
  const crease = material(mul(bodyColour, 0.84), false, 'soft-crease');
  const raised = material(mul(bodyColour, 1.025), true, 'raised-fur');
  material(darkColour, false, 'feet');
  const hoofLine = material(mul(darkColour, animal === 'elephant' ? 0.83 : 1.23), false, 'foot-ridge');
  const r = Math.min(row.w * 0.006, row.h * 0.0021);
  const subdivided = new Set([0, look.neck, look.head, look.bridge, look.muzzle, look.fan, look.trunk, look.tail, look.mane, look.shoulder, look.forelock, ...(look.skirts || []), ...(look.humps || []), ...(look.horns || []), ...look.ears, ...(look.inner || [])]);
  if (look.humps || animal === 'elephant') for (const index of look.feet) subdivided.add(index);
  parts.forEach((part, i) => emitComponent(part, c => material(c, colourKey(c) === colourKey(bodyColour) || (i === 0 && part.colours.length > 1), i === 0 ? 'coat-marking' : 'source-part'), { subdivide: subdivided.has(i), amount: i === 0 ? 0.55 : 0.7 }));
  source.eyes.forEach(part => emitComponent(part, c => material(c, false, 'eyes'), { subdivide: false }));

  const head = parts[look.head], muzzle = parts[look.muzzle];
  // Rounded eyelid rims and short eyebrows; retain the tiny original eye size.
  const eyeBalls = source.eyes.filter(e => e.colours[0][0] < 0.1);
  for (const eye of eyeBalls) {
    const centre = eye.box.centre, side = Math.sign(centre[0]);
    const anchor = source.nodes.find(n => n.name === (side < 0 ? 'eye.left' : 'eye.right'));
    const normal = unit(anchor.extras.normal), horizontal = unit(cross([0, 1, 0], normal)), vertical = unit(cross(normal, horizontal));
    const radius = Math.max(...eye.box.size) * 0.49;
    const lid = [];
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI * (0.03 + 0.94 * i / 12);
      lid.push(add(add(centre, mul(normal, radius * 0.13)), add(mul(horizontal, Math.cos(a) * radius), mul(vertical, Math.sin(a) * radius))));
    }
    tube(coat, lid, r * 0.65);
    const ey = (centre[1] - head.box.min[1]) / head.box.size[1], ez = (centre[2] - head.box.min[2]) / head.box.size[2];
    curve(crease, head, 0, side, [[ey + 0.055, ez - 0.07], [ey + 0.085, ez], [ey + 0.055, ez + 0.065]], r * 0.54, 8);
  }

  // Preserve each ear's base colour and original inset colour. Add a soft inner
  // fold rather than a contrasting replacement ear panel.
  for (let i = 0; i < look.ears.length; i++) {
    const ear = parts[look.ears[i]];
    curve(crease, ear, 2, 1, [[0.46, 0.2], [0.62, 0.53], [0.5, 0.82]], r * 0.75, 9);
  }
  // A fine philtrum, two crescent nostril rims, and the original mouth corners.
  if (animal !== 'elephant') {
    curve(crease, muzzle, 2, 1, [[0.47, 0.55], [0.5, 0.42], [0.5, 0.35]], r * 0.56, 7);
    curve(crease, muzzle, 2, 1, [[0.21, 0.34], [0.5, 0.25], [0.79, 0.34]], r * 0.65, 12);
    for (const sign of [-1, 1]) {
      const cx = sign < 0 ? 0.24 : 0.76;
      curve(coat, muzzle, 2, 1, [[cx - 0.06, 0.59], [cx, 0.67], [cx + 0.06, 0.59]], r * 0.9, 9);
      for (let j = 0; j < 3; j++) curve(raised, muzzle, 0, sign, [[0.35 + j * 0.1, 0.72], [0.37 + j * 0.1, 0.78], [0.36 + j * 0.1, 0.82]], r * 0.4, 4);
    }
  }

  // Keratin growth ridges, split toes, and small coronet folds are attached to
  // the source feet, never enlarged or placed below the ground plane.
  for (const index of look.feet) {
    const foot = parts[index];
    for (const sign of [-1, 1]) curve(hoofLine, foot, 0, sign, [[0.58, 0.2], [0.73, 0.5], [0.58, 0.81]], r * 0.7, 9);
    if (animal === 'elephant') {
      for (const u of [0.26, 0.5, 0.74]) curve(hoofLine, foot, 2, 1, [[u - 0.075, 0.18], [u, 0.8], [u + 0.075, 0.18]], r * 0.95, 10);
    } else if (animal !== 'zebra') {
      curve(hoofLine, foot, 2, 1, [[0.5, 0.1], [0.5, 0.44], [0.5, 0.79]], r * 0.65, 7);
    } else {
      curve(hoofLine, foot, 2, 1, [[0.2, 0.58], [0.5, 0.72], [0.8, 0.58]], r * 0.6, 9);
    }
  }
  const tail = parts[look.tail];
  for (const sign of [-1, 1]) for (let j = 0; j < 3; j++) {
    const u = 0.29 + j * 0.2;
    curve(animal === 'elephant' ? crease : material(mul(tail.colours[0], 1.13)), tail, 0, sign, [[0.18, u], [0.48, u - 0.05], [0.82, u + 0.04]], r * 0.42, 6);
  }

  if (animal === 'giraffe') {
    for (const hornIndex of look.horns) {
      const horn = parts[hornIndex];
      for (const h of [0.3, 0.55, 0.77]) curve(crease, horn, 2, 1, [[0.22, h], [0.5, h + 0.025], [0.78, h]], r * 0.55, 7);
    }
    for (const sign of [-1, 1]) for (let i = 0; i < 6; i++) {
      const u = 0.18 + i * 0.12;
      curve(raised, parts[look.neck], 0, sign, [[u, 0.28], [u + 0.008, 0.4], [u + 0.02, 0.47]], r * 0.48, 5);
    }
  }
  if (look.humps) {
    for (const index of look.humps) for (const sign of [-1, 1]) for (let i = 0; i < 10; i++) {
      const z = 0.16 + i * 0.073, y = 0.76 + Math.sin(i * 2.4) * 0.055;
      const end = y - 0.11 - i % 4 * 0.024;
      curve(crease, parts[index], 0, sign, [[y, z], [y - 0.055, z - 0.025], [end, z + 0.018]], r * 0.68, 6);
      if (i % 3 === 1) curve(raised, parts[index], 0, sign, [[y - 0.04, z + 0.035], [y - 0.07, z + 0.018], [end + 0.025, z + 0.018]], r * 0.6, 4);
    }
    for (const sign of [-1, 1]) for (let i = 0; i < 4; i++) {
      const h = 0.2 + i * 0.15;
      curve(crease, parts[look.neck], 0, sign, [[h, 0.35], [h + 0.012, 0.47], [h + 0.018, 0.57]], r * 0.6, 7);
    }
  }
  if (animal === 'yak') {
    for (const index of look.skirts) {
      const side = Math.sign(parts[index].box.centre[0]);
      for (let i = 0; i < 16; i++) {
        const z = 0.1 + i * 0.053 + Math.sin(i * 2.1) * 0.009, top = 0.75 + i % 4 * 0.025;
        const end = 0.13 + (i * 7) % 5 * 0.045;
        curve(i % 3 ? crease : raised, parts[index], 0, side, [[top, z], [0.44, z - 0.026], [end, z + 0.015]], r * 1.05, 7);
        if (i % 5 === 2) curve(raised, parts[index], 0, side, [[end + 0.14, z + 0.035], [end + 0.06, z + 0.025], [end, z + 0.015]], r * 0.7, 4);
      }
    }
    for (const index of look.horns) for (const sign of [-1, 1]) {
      const horn = parts[index], hornShade = material(mul(horn.colours[0], 0.84));
      for (let i = 0; i < 4; i++) curve(hornShade, horn, 2, sign, [[0.18 + i * 0.16, 0.35], [0.2 + i * 0.16, 0.48], [0.22 + i * 0.16, 0.62]], r * 0.5, 5);
    }
    for (const sign of [-1, 1]) for (let i = 0; i < 6; i++) curve(crease, parts[look.forelock], 2, sign, [[0.18 + i * 0.12, 0.71], [0.2 + i * 0.12, 0.49], [0.22 + i * 0.12, 0.28]], r * 0.6, 5);
  }
  if (animal === 'zebra') {
    const mane = parts[look.mane], maneShade = material(mul(mane.colours[0], 1.2));
    for (const sign of [-1, 1]) for (let i = 0; i < 8; i++) {
      const z = 0.15 + i * 0.09;
      curve(maneShade, mane, 0, sign, [[0.19, z], [0.5, z - 0.025], [0.81, z - 0.05]], r * 0.6, 7);
    }
  }
  if (animal === 'elephant') {
    const trunk = parts[look.trunk], fan = parts[look.fan];
    for (let i = 0; i < 13; i++) {
      const y = 0.13 + i * 0.056;
      curve(crease, trunk, 2, 1, [[0.2, y], [0.5, y - 0.02], [0.8, y]], r * 0.85, 10);
    }
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const x = sign < 0 ? 0.07 + i * 0.068 : 0.93 - i * 0.068;
        curve(crease, fan, 2, 1, [[0.5 + sign * 0.12, 0.65], [x, 0.55], [x + sign * 0.015, 0.26]], r * 0.75, 11);
      }
      for (let i = 0; i < 3; i++) {
        const y = 0.45 + i * 0.055;
        curve(crease, head, 0, sign, [[y, 0.62], [y - 0.025, 0.7], [y - 0.03, 0.76]], r * 0.65, 8);
      }
      const outline = sign < 0 ? [[0.3, 0.84], [0.09, 0.76], [0.055, 0.48], [0.19, 0.22]] : [[0.7, 0.84], [0.91, 0.76], [0.945, 0.48], [0.81, 0.22]];
      curve(crease, fan, 2, 1, outline, r * 0.65, 12);
      curve(crease, fan, 2, -1, outline, r * 0.55, 12);
      for (let i = 0; i < 3; i++) curve(crease, parts[0], 0, sign, [[0.4 + i * 0.055, 0.78], [0.36 + i * 0.055, 0.83], [0.34 + i * 0.055, 0.87]], r * 0.65, 7);
    }
    for (const index of look.tusks) {
      const tusk = parts[index], shade = material(mul(tusk.colours[0], 0.94));
      for (const sign of [-1, 1]) curve(shade, tusk, 0, sign, [[0.8, 0.19], [0.5, 0.48], [0.5, 0.8]], r * 0.45, 12);
    }
  }

  const { points } = fitCatalog(row);
  console.log(`  prp243 ${animal}: ${parts.length} original body parts, ${points} points, source colours retained`);
  return { materials, textures: [await coatTexture(animal === 'elephant')], bake: { rays: 24, far: Math.min(0.16, row.w * 0.16), strength: 0.14 } };
}

// Turkey: every original organic part is loaded and measured separately. The
// warm coat, ivory wing strokes, olive-brown fan, gold bill/feet and rose wattle
// retain their own source colours, placement, proportions and orientation.
import { allParts } from '../../kit.mjs';
import { readGlb, components, ORIGINAL } from './_bundle-prp256-source.mjs';
import { refineSource, ellipsoid, tube, finishSize, surfaceAt, dot, mix } from './_bundle-prp256-geometry.mjs';
import { makeTextures } from './_bundle-prp256-textures.mjs';

export default async function make(row) {
  const source = readGlb(ORIGINAL), anatomy = components(source.primitives.find((p) => p.material === 0));
  const eyes = components(source.primitives.find((p) => p.material === 2));
  const originalColor = (part) => [...part.colors.slice(0, 3), 1];
  const coat = originalColor(anatomy[0]), ivory = originalColor(anatomy[5]), gold = originalColor(anatomy[3]), fan = originalColor(anatomy[21]), rose = originalColor(anatomy[34]);
  const darken = (c, a) => c.map((v, i) => i === 3 ? v : v * a);
  const BODY = 0, HEAD = 1, WING = 2, IVORY = 3, BILL = 4, LEG = 5, TAIL = 6, FAN = 7, WATTLE = 8, EYE = 9, GLINT = 10, SEAM = 11, CLAW = 12, SCALE = 13;
  const materials = [
    { name: 'Original warm brown breast · fine overlapping plumage', color: coat, texture: 0 },
    { name: 'Original warm brown head and neck', color: coat },
    { name: 'Original warm brown folded wings · swept flight feathers', color: coat, texture: 4 },
    { name: 'Original ivory wing flight-feather strokes', color: ivory },
    { name: 'Original golden beak', color: gold },
    { name: 'Original golden legs and toes · fine scales', color: gold, texture: 2 },
    { name: 'Original warm brown lower tail feathers', color: coat, texture: 1 },
    { name: 'Original olive-brown upright tail fan · quills and barbs', color: fan, texture: 1 },
    { name: 'Original rose wattle · fine skin', color: rose, texture: 3 },
    { name: 'Original dark eyes', color: originalColor(eyes[0]) },
    { name: 'Original cream eye reflections', color: originalColor(eyes[1]) },
    { name: 'Golden bill mouth line and nostrils', color: darken(gold, 0.59) },
    { name: 'Soft horn tips of golden toes', color: darken(gold, 1.12) },
    { name: 'Golden shank scutes · same original golden skin', color: gold },
  ];

  refineSource(anatomy[0], BODY, { name: 'body' });
  refineSource(anatomy[1], HEAD, { name: 'neck' });
  refineSource(anatomy[2], HEAD, { name: 'head' });
  refineSource(anatomy[3], BILL, { name: 'beak' });
  for (const [wingIndex, side] of [[4, -1], [11, 1]]) {
    const wing = anatomy[wingIndex];
    refineSource(wing, WING, { name: `wing.${side}`, rounds: 0, uvAt: (p) => [(p[2] - wing.box.min[2]) / wing.box.size[2], 1 - (p[1] - wing.box.min[1]) / wing.box.size[1]] });
    for (let i = 1; i <= 3; i++) refineSource(anatomy[wingIndex + i], IVORY, { name: `ivory-flight-feather.${side}.${i}` });
    const leg = anatomy[side < 0 ? 8 : 15];
    const shank = refineSource(leg, LEG, { name: `leg.${side}`, uvAt: (p) => [Math.atan2(p[0] - leg.box.center[0], p[2] - leg.box.center[2]) / (Math.PI * 2), (p[1] - leg.box.min[1]) / leg.box.size[1] * 2] });
    for (const y of [0.090, 0.108, 0.126, 0.144]) {
      const x = side * (0.119 - (y - 0.046) * 0.19), z = surfaceAt(shank, 2, x, y);
      if (z !== null) ellipsoid(SCALE, [x, y, z - 0.001], [0.0125, 0.0044, 0.0034], { seg: 6, rows: 4, name: `shank-scute.${side}` });
    }
    refineSource(anatomy[side < 0 ? 9 : 16], LEG, { name: `front-toes.${side}`, rounds: 1 });
    refineSource(anatomy[side < 0 ? 10 : 17], LEG, { name: `rear-toe.${side}`, rounds: 1 });
  }
  for (let i = 18; i <= 20; i++) {
    const feather = anatomy[i];
    refineSource(feather, TAIL, { name: `lower-tail.${i - 18}`, uvAt: (p) => [(p[0] - feather.box.min[0]) / feather.box.size[0], (p[2] - feather.box.min[2]) / feather.box.size[2]] });
  }
  for (let i = 21; i <= 33; i++) {
    const feather = anatomy[i], angle = (27 - i) * Math.PI / 15, direction = [Math.sin(angle), Math.cos(angle), 0];
    const q = [];
    for (let j = 0; j < feather.positions.length; j += 3) q.push(dot(feather.positions.slice(j, j + 3), direction));
    const qmin = Math.min(...q), qmax = Math.max(...q);
    refineSource(feather, FAN, { name: `fan.${i - 21}`, rounds: 1, uvAt: (p) => {
      const t = (dot(p, direction) - qmin) / (qmax - qmin), zCenter = -0.2067 - 0.06555 * t;
      return [0.5 + (p[2] - zCenter) / 0.145, 1 - t];
    } });
  }
  const wattle = refineSource(anatomy[34], WATTLE, { name: 'wattle' });
  for (let i = 0; i < eyes.length; i++) refineSource(eyes[i], i % 2 ? GLINT : EYE, { rounds: 0, name: `eye.${i}` });

  // A delicate split bill and a pair of shallow nostrils sit on the original
  // golden bill; the original wedge outline and all three extents are retained.
  const beak = anatomy[3].box, by = beak.center[1] - 0.0045;
  tube(SEAM, [[-0.037, by + 0.001, 0.416], [-0.025, by, 0.446], [0, by - 0.001, 0.482], [0.025, by, 0.446], [0.037, by + 0.001, 0.416]], [0.0007, 0.001, 0.0012, 0.001, 0.0007], { seg: 5, name: 'bill-split' });
  for (const side of [-1, 1]) ellipsoid(SEAM, [side * 0.023, 0.733, 0.421], [0.009, 0.0018, 0.005], { seg: 8, rows: 4, name: `nostril.${side}` });

  // Tiny connected caruncles, confined to the source wattle's own skin.
  for (const [x, y, s] of [[-0.014, 0.566, 0.008], [0.019, 0.582, 0.010], [-0.022, 0.601, 0.008], [0.011, 0.614, 0.009]]) {
    const z = surfaceAt(wattle, 2, x, y);
    if (z !== null) ellipsoid(WATTLE, [x, y, z - s * 0.10], [s, s * 1.1, s * 0.55], { seg: 6, rows: 4, name: 'wattle-caruncle' });
  }

  // Rounded horn tips follow the original three-toed footprint, rather than
  // adding longer claws or changing the bird's stance.
  for (const side of [-1, 1]) {
    const ankle = [side * 0.119, 0.012, 0.104624];
    for (const offset of [-0.08092, 0, 0.08092]) {
      const toeEnd = [side * 0.119 + offset, 0.0093, offset === 0 ? 0.27122 : 0.23552];
      const a = mix(ankle, toeEnd, 0.91), b = mix(ankle, toeEnd, 0.975);
      tube(CLAW, [a, b, toeEnd], [0.0061, 0.0050, 0.0010], { seg: 6, name: `toe-horn.${side}` });
    }
  }

  finishSize(row);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`prp256 geometry exceeds the 6000-point budget: ${points}`);
  return { materials, textures: await makeTextures(), bake: { strength: 0.18, far: 0.075, rays: 32 } };
}

// Cobra: the original tan coil and neck, warmer tan hood and green head retain
// their own vertex colours and individually measured anatomy. Front stays +z.
import { allParts } from '../../kit.mjs';
import { readGlb, components } from './_bundle-prp260-source.mjs';
import { coil, refineSource, ellipsoid, tube, surface, section, scute, finishSize } from './_bundle-prp260-geometry.mjs';
import { makeTextures } from './_bundle-prp260-textures.mjs';

export default async function make(row) {
  const source = readGlb(), anatomy = components(source.primitives.find((p) => p.material === 0)), eyes = components(source.primitives.find((p) => p.material === 2));
  if (anatomy.length !== 4 || eyes.length !== 4) throw Error('Unexpected cobra anatomy');
  const original = (part) => [...part.colors.slice(0, 3), 1], tan = original(anatomy[0]), hoodColor = original(anatomy[2]), green = original(anatomy[3]);
  const shade = (color, factor) => color.map((v, k) => k === 3 ? v : v * factor);
  const BODY = 0, HOOD = 1, HEAD = 2, BELLY = 3, EYE = 4, GLINT = 5, MOUTH = 6, RIB = 7, LID = 8, MARK = 9;
  const materials = [
    { name: 'Original ochre-tan coil and neck · small overlapping scales', color: tan, texture: 0 },
    { name: 'Original warm tan hood · fine radial scales', color: hoodColor, texture: 1 },
    { name: 'Original sage-green head · broad head shields', color: green, texture: 2 },
    { name: 'Tan ventral scutes · same original neck colour', color: shade(tan, 1.055) },
    { name: 'Original small dark eyes', color: original(eyes[0]) },
    { name: 'Original warm eye glints', color: original(eyes[1]) },
    { name: 'Green mouth crease and nostrils', color: shade(green, 0.52) },
    { name: 'Hood folds · same original warm tan', color: hoodColor },
    { name: 'Green eye sockets · same original head colour', color: green },
    { name: 'Subtle ochre hood markings · original warm tan hue', color: shade(hoodColor, 0.78) },
  ];
  coil(anatomy[0], BODY);
  const neck = refineSource(anatomy[1], BODY, { name: 'neck', rounds: 1 });
  const hoodBox = anatomy[2].box, headBox = anatomy[3].box;
  const hood = ellipsoid(HOOD, hoodBox.center, hoodBox.size, { segments: 32, rings: 20, name: 'hood',
    uvAt: (p) => [(p[0] - hoodBox.min[0]) / hoodBox.size[0], 1 - (p[1] - hoodBox.min[1]) / hoodBox.size[1]] });
  const head = ellipsoid(HEAD, headBox.center, headBox.size, { segments: 28, rings: 14, name: 'head',
    uvAt: (p) => [(p[0] - headBox.min[0]) / headBox.size[0], (p[2] - headBox.min[2]) / headBox.size[2]] });
  for (let i = 0; i < eyes.length; i++) {
    if (i % 2 === 0) {
      const center = eyes[i].box.center, at = surface(head, 2, 1, center);
      ellipsoid(LID, [center[0], center[1], (at[2] + center[2]) / 2 - 0.001], [0.0125, 0.0127, center[2] - at[2] + 0.010], { segments: 8, rings: 4, name: `eye-socket.${i}` });
    }
    refineSource(eyes[i], i % 2 ? GLINT : EYE, { rounds: 0, name: `eye.${i}` });
  }

  // Broad belly shields follow the front of the original rising neck, through
  // the hood's centre and up to the underside of the green head.
  for (let i = 0; i < 37; i++) {
    const y = 0.22 + i * 0.016, cut = section(neck, 1, y);
    scute(BELLY, neck, [cut.center[0], y, 0], cut.size[0] * 0.74, 0.0125, 0.0023, 1, `ventral-shield.${i}`);
  }

  // Delicate raised folds on both faces of the hood are embedded in its skin.
  for (const sign of [-1, 1]) for (const side of [-1, 1]) for (let k = 0; k < 5; k++) {
    const path = [];
    for (let i = 0; i < 7; i++) {
      const t = i / 6, x = hoodBox.center[0] + side * (0.038 + t * (0.060 + k * 0.010)), y = 0.465 + k * 0.038 + t * (0.085 - k * 0.004);
      const p = surface(hood, 2, sign, [x, y, 0], -0.00035);
      if (p) path.push(p);
    }
    if (path.length === 7) tube(RIB, path, path.map((_, i) => i === 0 || i === 6 ? 0.0003 : 0.0014), { sides: 4, name: `hood-fold.${sign}.${side}.${k}` });
  }

  // A quiet pair of tonal ocelli follows the back of the hood. Its small ochre
  // outlines preserve the original uninterrupted tan colour over most of it.
  for (const side of [-1, 1]) {
    const path = [];
    for (let i = 0; i <= 24; i++) {
      const a = i / 24 * Math.PI * 2;
      path.push(surface(hood, 2, -1, [hoodBox.center[0] + side * 0.050 + Math.cos(a) * 0.023, 0.665 + Math.sin(a) * 0.029, 0], -0.00035));
    }
    tube(MARK, path, 0.00145, { sides: 4, name: `hood-ocellus.${side}` });
  }
  const bridge = [];
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    bridge.push(surface(hood, 2, -1, [hoodBox.center[0] + (t - 0.5) * 0.060, 0.650 - Math.sin(t * Math.PI) * 0.009, 0], -0.0004));
  }
  tube(MARK, bridge, [0.0007, 0.0012, 0.0014, 0.0015, 0.0014, 0.0012, 0.0007], { sides: 4, name: 'hood-marking-bridge' });

  // Small, closed mouth and two recessed-looking nostrils retain the original
  // gentle expression and do not extend the muzzle.
  const mouth = [];
  for (let i = 0; i <= 16; i++) {
    const x = headBox.center[0] + (i / 16 - 0.5) * 0.123, y = 0.8425 + Math.pow((i - 8) / 8, 2) * 0.004;
    const p = surface(head, 2, 1, [x, y, 0], -0.00015);
    if (p) mouth.push(p);
  }
  tube(MOUTH, mouth, mouth.map((_, i) => i === 0 || i === mouth.length - 1 ? 0.00035 : 0.0008), { sides: 5, name: 'closed-mouth' });
  for (const side of [-1, 1]) {
    const p = surface(head, 2, 1, [headBox.center[0] + side * 0.025, 0.865, 0], -0.00055);
    if (p) ellipsoid(MOUTH, p, [0.0047, 0.0024, 0.0021], { segments: 8, rings: 4, name: `nostril.${side}` });
  }

  finishSize(row);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0), textures = await makeTextures();
  if (points > 6000 || textures.length > 6) throw Error(`prp260 budget exceeded: ${points} points, ${textures.length} textures`);
  return { materials, textures, bake: { strength: 0.12, far: 0.045, rays: 32 } };
}

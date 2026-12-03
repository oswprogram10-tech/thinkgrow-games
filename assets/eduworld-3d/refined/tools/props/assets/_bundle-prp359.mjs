import { allParts, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const color = (rgb) => [...rgb, 1];

function sphere(material, cx, cy, cz, radius, latitudes = 12, longitudes = 16) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let lat = 0; lat <= latitudes; lat++) {
    const theta = (Math.PI * lat) / latitudes, st = Math.sin(theta), ct = Math.cos(theta);
    for (let lon = 0; lon <= longitudes; lon++) {
      const phi = (Math.PI * 2 * lon) / longitudes, x = st * Math.cos(phi), z = st * Math.sin(phi);
      positions.push(cx + x * radius, cy + ct * radius, cz + z * radius);
      normals.push(x, ct, z);
      uvs.push(lon / longitudes, lat / latitudes);
    }
  }
  for (let lat = 0; lat < latitudes; lat++) for (let lon = 0; lon < longitudes; lon++) {
    const a = lat * (longitudes + 1) + lon, b = a + longitudes + 1;
    // Outward-facing winding keeps the smooth metal balls full and round in the game's renderer.
    indices.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const part = { material, positions, normals, uvs, indices,
    box: { min: [cx - radius, cy - radius, cz - radius], max: [cx + radius, cy + radius, cz + radius] } };
  allParts().push(part);
}

function rod(material, from, to, radius, seg = 8) {
  const delta = to.map((v, i) => v - from[i]), length = Math.hypot(...delta);
  const mid = from.map((v, i) => (v + to[i]) / 2);
  const part = cylinder(material, mid[0], mid[1], mid[2],
    radius, length, { seg, caps: true, res: 0.5 });
  const [dx, dy, dz] = delta;
  const rotX = Math.asin(Math.max(-1, Math.min(1, dz / length))) * 180 / Math.PI;
  const rotZ = Math.atan2(-dx, dy) * 180 / Math.PI;
  transform(part, { rotX, rotZ, about: mid });
}

const screw = (material, x, y, z) => cylinder(material, x, y, z, 0.0055, 0.003, { seg: 8, res: 1 });

export default async function make(row) {
  const brassVariant = row.short.endsWith('-003');
  const W = row.w, D = row.d, H = row.h;
  const baseH = brassVariant ? 0.10268 : 0.102;
  const wood = [0.584, 0.314, 0.125];
  const blue = [0.089, 0.347, 0.631];
  const steel = [0.332 * 0.52, 0.407 * 0.52, 0.474 * 0.52];
  const brass = [0.701 * 0.78, 0.468 * 0.78, 0.15 * 0.78];
  const rope = [0.034, 0.07, 0.125];
  const mats = brassVariant
    ? { base: 0, steel: 1, ball: 2, cord: 3, label: 4 }
    : { base: 0, steel: 1, ball: 1, cord: 2, label: 3 };
  const materials = brassVariant
    ? [
      { name: 'Original blue platform', color: color(blue) },
      { name: 'Darkened steel frame', color: color(steel) },
      { name: 'Darkened brass rails and pendulums', color: color(brass) },
      { name: 'Navy suspension cords', color: color(rope) },
      { name: 'Korean experiment plaque', texture: 0 },
    ]
    : [
      { name: 'Original warm wood', color: color(wood) },
      { name: 'Darkened steel rails and pendulums', color: color(steel) },
      { name: 'Navy suspension cords', color: color(rope) },
      { name: 'Korean experiment plaque', texture: 0 },
    ];

  // The second original has an offset, narrower blue plinth; the overall cradle stays centred by its long rails.
  const baseX = brassVariant ? -0.02994 : 0;
  const baseW = brassVariant ? 0.84012 : W;
  roundedBox(mats.base, baseX, baseH / 2, 0, baseW, baseH, D, 0.012, { seg: 2, res: 0.12 });

  const topY = H - 0.013;
  const frameZ = brassVariant ? 0.167 : 0.18;
  const postX = brassVariant ? [-0.36, 0.416] : [-0.37, 0.37];
  const postSize = 0.026;
  const postTop = H - 0.024;
  const postMat = brassVariant ? mats.steel : mats.base;
  for (const x of postX) for (const z of [-frameZ, frameZ]) {
    roundedBox(postMat, x, (baseH + postTop) / 2, z, postSize, postTop - baseH, postSize, 0.006,
      { seg: 1, res: 0.3 });
    // Slim joint collars sit directly over the uprights, as visible fittings rather than extra frame members.
    roundedBox(brassVariant ? mats.ball : mats.steel, x, topY - 0.056, z,
      0.034, 0.018, 0.034, 0.004, { seg: 1, res: 1 });
  }

  const railCenterX = brassVariant ? 0.028 : 0;
  const railLength = brassVariant ? 0.844 : 0.78;
  const railZ = [-frameZ, frameZ];
  const railMat = brassVariant ? mats.ball : mats.steel;
  for (const z of railZ) {
    cylinder(railMat, railCenterX, topY, z, 0.013, railLength,
      { axis: 'x', seg: 16, caps: true, res: 0.4 });
    // End collars create a neat, capped finish at each end of the two top bars.
    for (const side of [-1, 1]) cylinder(mats.steel, railCenterX + side * (railLength / 2 - 0.003), topY, z,
      0.013, 0.006, { axis: 'x', seg: 12, caps: true, res: 1 });
  }

  // Four small mounting screws on the plinth, aligned with the feet of the upright frame.
  for (const x of postX) for (const z of [-frameZ, frameZ]) screw(mats.steel, x, baseH + 0.0015, z);

  const radius = 0.024;
  const equilibriumY = brassVariant ? 0.321 : 0.342;
  const ballZ = brassVariant ? 0.018 : 0.02;
  const ropeAnchorZ = brassVariant ? 0.155 : 0.168;
  const cordTop = topY - 0.016;
  const balls = brassVariant
    ? [-0.216, -0.136, -0.056, 0.024].map((x) => ({ x, y: equilibriumY }))
    : [-0.24, -0.16, -0.08, 0, 0.08, 0.16, 0.24].map((x) => ({ x, y: equilibriumY }));
  for (const ball of balls) {
    sphere(mats.ball, ball.x, ball.y, 0, radius);
    // Paired cords stay attached to the original front/back beams and to the upper surface of each ball.
    for (const side of [-1, 1]) {
      rod(mats.cord, [ball.x, cordTop, side * ropeAnchorZ],
        [ball.x, ball.y + 0.018, side * ballZ], 0.0028, 8);
    }
    cylinder(mats.steel, ball.x, ball.y + radius + 0.0015, 0, 0.0065, 0.004,
      { seg: 8, res: 1 });
  }

  if (brassVariant) {
    // The fifth brass ball is pulled outward and upward, as in the source's in-motion demonstration pose.
    const swung = { x: 0.379, y: 0.5 };
    sphere(mats.ball, swung.x, swung.y, 0, radius);
    for (const side of [-1, 1]) {
      rod(mats.cord, [0.12, cordTop, side * ropeAnchorZ],
        [swung.x, swung.y + 0.018, side * ballZ], 0.0028, 8);
    }
    cylinder(mats.steel, swung.x, swung.y + radius + 0.0015, 0, 0.0065, 0.004,
      { seg: 8, res: 1 });
  }

  const plaque = brassVariant
    ? await labelTexture([
      { text: '뉴턴의 요람', size: 39 },
      { text: '황동 5구 · 충돌 실험', size: 30, color: '#46617a' },
    ], { width: 440, height: 140, paper: '#fff9e9', border: '#517ca0', radius: 16, out: [256, 82] })
    : await labelTexture([
      { text: '뉴턴의 요람', size: 39 },
      { text: '목재 7구 · 운동 실험', size: 30, color: '#77503b' },
    ], { width: 440, height: 140, paper: '#fff5e3', border: '#986a49', radius: 16, out: [256, 82] });
  decal(mats.label, baseX, baseH * 0.52, D / 2 + 0.0015, 0.245, 0.055, '+z');

  return { materials, textures: [plaque], bake: { strength: 0.12 } };
}

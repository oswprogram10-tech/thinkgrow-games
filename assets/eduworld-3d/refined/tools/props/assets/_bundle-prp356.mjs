// Refined educational pendulum stands.  The two catalogue models share the same
// square-tube stand; their original lesson arrangements and colour assignments
// are kept separate below.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const rgb = (r, g, b) => [r, g, b, 1];

// The source pendulum bobs are low-poly ellipsoids.  Keeping the facets here is
// intentional: they retain the friendly toy-like silhouette of the originals.
function ellipsoid(material, cx, cy, cz, rx, ry, rz, { seg = 12, rings = 5 } = {}) {
  const positions = [], normals = [], uvs = [], indices = [];
  const addVertex = (phi, theta) => {
    const cp = Math.cos(phi), sp = Math.sin(phi), ct = Math.cos(theta), st = Math.sin(theta);
    const p = [cx + rx * cp * ct, cy + ry * sp, cz + rz * cp * st];
    const n = [cp * ct / rx, sp / ry, cp * st / rz];
    const nl = Math.hypot(...n);
    positions.push(...p); normals.push(n[0] / nl, n[1] / nl, n[2] / nl);
    uvs.push(theta / (Math.PI * 2), (phi + Math.PI / 2) / Math.PI);
    return positions.length / 3 - 1;
  };
  for (let j = 0; j < rings; j++) {
    const p0 = -Math.PI / 2 + (Math.PI * j) / rings;
    const p1 = -Math.PI / 2 + (Math.PI * (j + 1)) / rings;
    for (let s = 0; s < seg; s++) {
      const t0 = (Math.PI * 2 * s) / seg, t1 = (Math.PI * 2 * (s + 1)) / seg;
      const a = addVertex(p0, t0), b = addVertex(p1, t0), c = addVertex(p1, t1);
      indices.push(a, b, c);
      const d = addVertex(p0, t0), e = addVertex(p1, t1), f = addVertex(p0, t1);
      indices.push(d, e, f);
    }
  }
  const box = { min: [cx - rx, cy - ry, cz - rz], max: [cx + rx, cy + ry, cz + rz] };
  const part = { material, positions, normals, uvs, indices, box };
  allParts().push(part);
  return part;
}

// A cylinder whose local y axis joins two points.  It is used for both the
// coloured articulated arms and the two depth-spaced strings of each 3-ball stand.
function rod(material, a, b, radius, { seg = 8, bevel = 0.001 } = {}) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const length = Math.hypot(dx, dy, dz), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const pitch = Math.atan2(dz, Math.hypot(dx, dy)) * 180 / Math.PI;
  const yaw = Math.atan2(-dx, dy) * 180 / Math.PI;
  const part = cylinder(material, mid[0], mid[1], mid[2], radius, length, { axis: 'y', seg, bevel, caps: true, res: 0.1 });
  transform(part, { rotX: pitch, rotZ: yaw, about: mid });
  return part;
}

function standFrame({ W, D, top, base, post, foot, bolt, label }) {
  const postX = W * 0.410255, postZ = D / 2 - 0.04361;
  const footWidth = 0.08718, footX = W / 2 - footWidth / 2, footZ = D / 2 - footWidth / 2;
  const feetY = 0.028205;
  // Four broad feet, with the same outside bounds and ground contact as the source.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    roundedBox(foot, sx * footX, feetY, sz * footZ, footWidth, 0.05641, footWidth, 0.009, { seg: 2, res: 0.08 });
  }
  // Two lower and two upper cross rails.
  for (const z of [-postZ, postZ]) {
    roundedBox(base, 0, 0.07692, z, 0.96410, 0.05128, 0.08205, 0.008, { seg: 2, res: 0.12 });
    roundedBox(top, 0, 1.476925, z, 0.90256, 0.04615, 0.04615, 0.007, { seg: 2, res: 0.10 });
  }
  // The four slim uprights sit on the lower rails and meet the upper rails.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    roundedBox(post, sx * postX, (0.10256 + 1.476925) / 2, sz * postZ, 0.04615, 1.476925 - 0.10256, 0.04615, 0.007, { seg: 2, res: 0.14 });
  }
  // Small front-facing fasteners are inset into the existing rail faces, so the
  // stand keeps exactly the original footprint and depth.
  for (const [y, faceZ] of [[0.07692, postZ + 0.0410256], [1.476925, postZ + 0.023075]]) for (const x of [-0.40, 0.40]) {
    cylinder(bolt, x, y, faceZ - 0.0025, 0.009, 0.005, { axis: 'z', seg: 8, bevel: 0.0008, res: 0.1 });
  }
  // A low, wide face plate reads as a real instrument label on the narrow rail.
  decal(label, 0, 1.476925, postZ + 0.023075 + 0.0005, Math.min(0.42, W * 0.46), 0.040, '+z');
}

function makeDouble(row, mats) {
  const { W, D, H } = { W: row.w, D: row.d, H: row.h };
  standFrame({ W, D, top: mats.blue, base: mats.blue, post: mats.post, foot: mats.foot, bolt: mats.post, label: mats.label });
  // Original articulated arm: teal upper link, orange lower link, with three
  // brass pivot housings and the red terminal bob.
  const topPivot = [0, 1.477, 0], elbow = [-0.205, 0.944, 0], end = [0.123, 0.472, 0];
  rod(mats.teal, elbow, topPivot, 0.026, { seg: 8, bevel: 0.002 });
  rod(mats.orange, end, elbow, 0.026, { seg: 8, bevel: 0.002 });
  ellipsoid(mats.brass, 0, 1.477, 0, 0.051, 0.0512, 0.041, { seg: 10, rings: 4 });
  ellipsoid(mats.brass, -0.205, 0.944, 0, 0.051, 0.0515, 0.041, { seg: 10, rings: 4 });
  ellipsoid(mats.brass, 0.123, 0.472, 0, 0.051, 0.051, 0.041, { seg: 10, rings: 4 });
  ellipsoid(mats.red, 0.123, 0.4715, 0, 0.080, 0.082, 0.080, { seg: 12, rings: 5 });
}

function makeTriple(row, mats) {
  const { W } = { W: row.w };
  standFrame({ W, D: row.d, top: mats.brown, base: mats.teal, post: mats.post, foot: mats.foot, bolt: mats.post, label: mats.label });
  // Each source pendulum has two slim strings: one from each depth edge of the
  // upper rail to the same centred bob.  This preserves the front/back identity
  // and the depth swing visible in the original.
  const pendula = [
    { anchor: -0.3077, bob: [-0.3612, 0.8845, 0], colour: mats.red, rx: 0.063, ry: 0.0645 },
    { anchor: 0, bob: [-0.0231, 0.7080, 0], colour: mats.orange, rx: 0.063, ry: 0.0650 },
    { anchor: 0.3077, bob: [0.3360, 0.5338, 0], colour: mats.yellow, rx: 0.063, ry: 0.0645 },
  ];
  for (const p of pendula) {
    const anchorY = 1.477;
    rod(mats.string, [p.bob[0], p.bob[1], -0.052], [p.anchor, anchorY, -0.205], 0.0063, { seg: 6, bevel: 0.0008 });
    rod(mats.string, [p.bob[0], p.bob[1], 0.052], [p.anchor, anchorY, 0.205], 0.0063, { seg: 6, bevel: 0.0008 });
    ellipsoid(p.colour, p.bob[0], p.bob[1], 0, p.rx, p.ry, 0.063, { seg: 10, rings: 4 });
  }
}

export default async function make(row) {
  const triple = row.id.includes('pendulum-001');
  // Colours are the source GLB vertex colours, kept on their original parts.
  // The source metal factor was about 0.48; metal-derived colours are darkened
  // here because the refined writer intentionally emits matte non-metallic PBR.
  const darkMetal = rgb(0.034 * 0.52, 0.070 * 0.52, 0.125 * 0.52);
  const footColour = rgb(0.040, 0.054, 0.068);
  const label = triple
    ? await labelTexture([{ text: '길이 비교 · 진자', size: 74, color: '#4e3929' }], { width: 800, height: 108, paper: '#fff4d3', border: '#ad7040', radius: 12, out: [512, 48] })
    : await labelTexture([{ text: '관절 이중 진자', size: 74, color: '#4e3929' }], { width: 800, height: 108, paper: '#fff4d3', border: '#ad7040', radius: 12, out: [512, 48] });
  if (triple) {
    const mats = {
      foot: 0, teal: 1, brown: 2, post: 3, string: 4, red: 5, orange: 6, yellow: 7, label: 8,
    };
    makeTriple(row, mats);
    return {
      materials: [
        { name: 'Rubber feet', color: footColour },
        { name: 'Turquoise lower rails', color: rgb(0.165, 0.604, 0.624) },
        { name: 'Warm wood upper rails', color: rgb(0.584, 0.314, 0.125) },
        { name: 'Navy uprights', color: darkMetal },
        { name: 'Pendulum strings', color: rgb(0.332 * 0.52, 0.407 * 0.52, 0.474 * 0.52) },
        { name: 'Red bob', color: rgb(0.799, 0.153, 0.117) },
        { name: 'Orange bob', color: rgb(0.831, 0.376, 0.138) },
        { name: 'Yellow bob', color: rgb(0.896, 0.584, 0.109) },
        { name: 'Korean lesson label', texture: 0 },
      ],
      textures: [label],
      bake: { strength: 0.12 },
    };
  }
  const mats = { foot: 0, blue: 1, post: 2, brass: 3, teal: 4, orange: 5, red: 6, label: 7 };
  makeDouble(row, mats);
  return {
    materials: [
      { name: 'Rubber feet', color: footColour },
      { name: 'Blue painted rails', color: rgb(0.089, 0.347, 0.631) },
      { name: 'Navy uprights', color: darkMetal },
      { name: 'Brass pivots', color: rgb(0.701 * 0.52, 0.468 * 0.52, 0.150 * 0.52) },
      { name: 'Teal upper arm', color: rgb(0.165, 0.604, 0.624) },
      { name: 'Orange lower arm', color: rgb(0.831, 0.376, 0.138) },
      { name: 'Red bob', color: rgb(0.799, 0.153, 0.117) },
      { name: 'Korean lesson label', texture: 0 },
    ],
    textures: [label],
    bake: { strength: 0.12 },
  };
}

import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { original, preserve, softenBox, onFace, patch, rod, ring, bucketLabel, collar, frontSurface, fit, tile, face } from './_bundle-prp204-geometry.mjs';
import { textures as sharedTextures, accents } from './_bundle-prp204-textures.mjs';

const near = (a, b) => Math.abs(a - b) < 0.0001;
const mul = (c, f) => c.map((v, k) => k === 3 ? v : v * f);

export default async function make(row) {
  const { components: cs, refs } = original(row.short);
  const greenhouse = row.short.includes('greenhouse'), garden = row.short.includes('landscape');
  const role = greenhouse ? 0 : garden ? 1 : 2;
  const torso = cs.find(c => c.count === 276 && c.size[1] > 0.4);
  const head = cs.find(c => c.count === 360 && c.size[1] > 0.3 && c.center[1] > row.h * 0.8);
  const badge = cs.find(c => c.count === 36 && c.size[0] > 0.08 && c.size[0] < 0.1 && c.center[1] > row.h * 0.6);
  const hat = cs.find(c => c.count === 216 && c.center[1] > row.h * 0.9);
  const pouch = cs.find(c => c.count === 36 && c.size[0] > 0.12 && c.size[0] < 0.15 && c.size[1] > 0.16 && c.size[1] < 0.19);
  const ivory = cs.find(c => near(c.color[0], 0.85499)).color;
  const navy = cs.find(c => c.center[1] < 0.1).color;
  const wood = cs.find(c => near(c.color[0], 0.60383)).color;
  const metal = cs.find(c => near(c.color[0], 0.33245)).color;
  const materials = [], cache = new Map();
  const mat = (name, color, texture) => {
    const key = color.join(',') + ':' + texture;
    if (cache.has(key)) return cache.get(key);
    const index = materials.length; materials.push({ name, color, ...(texture === undefined ? {} : { texture }) }); cache.set(key, index); return index;
  };
  const shirt = mat('Source workwear colour · woven cotton', torso.color, 0);
  const cream = mat('Source ivory apron and straps · cotton', ivory, 0);
  const woodMat = mat('Source warm tan wood and leather', wood, 1);
  const steel = mat('Source blue-grey equipment · brushed metal', metal, 2);
  const stitch = (name, color) => mat(name, color, 4);
  const shirtSeam = stitch('Workwear topstitching', torso.color), ivorySeam = stitch('Ivory apron stitching', ivory);
  const pouchSeam = stitch('Tan pouch stitching', wood), pantsSeam = stitch('Navy work-trouser stitching', navy);
  const label = mat('Shared Korean job and tool labels', [1, 1, 1, 1], 3);
  const stitchMetal = stitch('Brushed tool finish', metal);
  const trim = mat('Same-hue recessed garment seams', mul(torso.color, 0.88));
  const pin = mat('Small warm brass hardware', [...accents.brass, 1], 2);
  const white = mat('Original ivory · tiny highlights', ivory);
  const soil = mat('Clean potting mix', [...accents.soil, 1], 1);

  // Retain every original component. Materials come from THIS GLB's COLOR_0, including skin and hair.
  for (const c of cs) {
    let material;
    if (c.color.slice(0, 3).every((v, k) => near(v, torso.color[k]))) material = shirt;
    else if (near(c.color[0], wood[0])) material = woodMat;
    else if (near(c.color[0], metal[0])) material = steel;
    else if (near(c.color[0], ivory[0]) && c.size[0] > 0.07) material = cream;
    else if (near(c.color[0], navy[0]) && c.center[1] < row.h * 0.6) material = mat('Source navy trousers and footwear', c.color, 0);
    else material = mat('Source linear colour ' + c.color.slice(0, 3).map(v => v.toFixed(5)).join('/'), c.color);
    if (c.count === 36 && c !== badge) softenBox(c, material);
    else preserve(c, material, { crease: c === head || c.color[0] === head.color[0] ? 74 : 52 });
  }

  // Thin back yoke and centre seams follow the source surface without a broad decal background.
  const backY = torso.max[1] - 0.1;
  const paths = [
    [-0.3, 0, 0.3].map(x => frontSurface(torso, torso.center[0] + torso.size[0] * x, backY, 0.001, -1)),
    [backY, torso.center[1], torso.min[1] + 0.055].map(y => frontSurface(torso, torso.center[0], y, 0.001, -1))
  ];
  for (const points of paths) for (let i = 1; i < points.length; i++) if (points[i - 1] && points[i]) rod(trim, points[i - 1], points[i], 0.00065, 6);
  const apron = cs.find(c => c.count === 36 && near(c.color[0], ivory[0]) && c.size[1] > 0.45);
  if (apron) {
    onFace(apron, ivorySeam, 0, { width: 0.98, height: 0.98 });
    const pocket = cs.find(c => c.count === 36 && near(c.color[0], torso.color[0]) && c.size[0] > 0.22 && c.size[0] < 0.26 && c.size[1] < 0.14);
    onFace(pocket, shirtSeam, 1, { width: 0.99, height: 0.99 });
  } else {
    for (const panel of cs.filter(c => c.count === 36 && near(c.color[0], torso.color[0]) && c.size[1] > 0.34)) {
      onFace(panel, shirtSeam, 5, { width: 0.98, height: 0.98 });
    }
  }
  if (badge) onFace(badge, label, role, { width: 0.94, height: 0.88 });
  collar(torso, shirt, trim);
  for (const dy of [0.09, 0.125]) {
    const y = torso.max[1] - dy;
    if (apron && y < apron.max[1] + 0.012) continue;
    const p = frontSurface(torso, torso.center[0], y, 0.0015);
    if (p) cylinder(cream, ...p, 0.003, 0.0015, { axis: 'z', seg: 7, res: 2 });
  }
  if (pouch) {
    onFace(pouch, pouchSeam, 4, { width: 0.96, height: 0.96 });
    const f = face(pouch);
    for (const s of [-1, 1]) cylinder(pin, f.center[0] + s * f.width * 0.33, pouch.max[1] - 0.03, pouch.max[2] + 0.0015, 0.004, 0.002, { axis: 'z', seg: 8, res: 2 });
    // A short pencil tucked into the existing pouch, wholly within the torso silhouette.
    const px = pouch.center[0] - pouch.size[0] * 0.24, py = pouch.max[1], pz = pouch.center[2];
    rod(woodMat, [px, py - 0.02, pz], [px - 0.008, py + 0.036, pz], 0.003, 6);
    rod(pin, [px - 0.008, py + 0.028, pz], [px - 0.009, py + 0.038, pz], 0.0032, 6);
  }
  // Stitch only the original shoes: added soles would alter the small rounded foot silhouette.
  for (const shoe of cs.filter(c => c.count === 288 && c.center[1] < 0.1)) {
    onFace(shoe, pantsSeam, 6, { width: 0.7, height: 0.56 });
  }
  for (const leg of cs.filter(c => c.count === 240 && c.center[1] < 0.6 && c.size[1] > 0.7)) onFace(leg, pantsSeam, 10, { width: 0.9, height: 0.95 });
  if (hat) {
    const seam = mat('Cap stitching · same original hat hue', mul(hat.color, 0.88));
    for (const side of [-1, 1]) {
      const points = [0.024, 0.05, 0.079].map(dy => frontSurface(hat, hat.center[0] + side * 0.045, hat.max[1] - dy, 0.001));
      for (let i = 1; i < points.length; i++) if (points[i - 1] && points[i]) rod(seam, points[i - 1], points[i], 0.0008, 6);
    }
  }
  for (const eyeName of ['eye.left', 'eye.right']) {
    const e = refs[eyeName];
    cylinder(white, e[0] - 0.002, e[1] + 0.004, e[2] - 0.0015, 0.0022, 0.0018, { seg: 7, axis: 'z', res: 2 });
  }

  if (greenhouse) {
    const tray = cs.find(c => c.count === 36 && near(c.color[0], metal[0]) && c.size[0] > 0.5);
    patch(stitchMetal, [tray.center[0], tray.max[1] + 0.0007, tray.center[2]], tray.size[0] * 0.92, tray.size[2] * 0.9, 8, { u: [1, 0, 0], v: [0, 0, -1] });
    const slot = mat('Small tray drainage slots', mul(navy, 0.8));
    for (const x of [-0.16, -0.055, 0.055, 0.16]) patch(slot, [tray.center[0] + x, tray.max[1] + 0.001, tray.max[2] - 0.025], 0.015, 0.003, undefined, { u: [1, 0, 0], v: [0, 0, -1] });
    const pots = cs.filter(c => c.count === 36 && near(c.color[0], wood[0]) && c.size[0] < 0.08);
    for (let i = 0; i < pots.length; i++) {
      const p = pots[i];
      roundedBox(soil, p.center[0], p.max[1] + 0.0005, p.center[2], p.size[0] * 0.82, 0.002, p.size[2] * 0.84, 0.003, { seg: 1, res: 2 });
      onFace(p, pouchSeam, 13, { width: 0.94, height: 0.96 });
      const px = p.center[0] + p.size[0] * 0.32, py = p.max[1] + 0.026, pz = p.center[2] + p.size[2] * 0.28;
      roundedBox(white, px, py - 0.015, pz, 0.004, 0.04, 0.003, 0.001, { seg: 1, res: 2 });
      tile(decal(label, px, py + 0.003, pz + 0.002, 0.029, 0.024, '+z'), i % 2 ? 4 : 3);
    }
    const leaves = cs.filter(c => c.count === 72 && near(c.color[0], 0.32778));
    for (const leaf of leaves) onFace(leaf, stitch('Leaf veins · original green', leaf.color), 9, { width: 0.83, height: 0.78 });
    for (const s of [-1, 1]) for (const z of [tray.min[2] + 0.025, tray.max[2] - 0.025]) cylinder(pin, s * (tray.size[0] / 2 - 0.03), tray.max[1] + 0.001, z, 0.004, 0.002, { seg: 8, res: 2 });
  } else if (garden) {
    const shaft = cs.find(c => near(c.color[0], wood[0]) && c.size[1] > 0.9);
    const rake = cs.find(c => near(c.color[0], metal[0]) && c.size[0] > 0.2);
    cylinder(steel, shaft.center[0], shaft.min[1] + 0.026, shaft.center[2], shaft.size[0] * 0.54, 0.05, { seg: 10, res: 2 });
    cylinder(pin, shaft.center[0], rake.center[1], rake.max[2] + 0.001, 0.004, 0.003, { axis: 'z', seg: 8, res: 2 });
    for (const tooth of cs.filter(c => near(c.color[0], metal[0]) && c.size[1] > 0.08)) onFace(tooth, stitchMetal, 14, { width: 0.7, height: 0.7 });
  } else {
    const bucket = cs.find(c => c.count === 360 && near(c.color[0], metal[0]));
    bucketLabel(bucket, label, 6);
    // Rolled rim and base seam stay within the original bucket envelope.
    ring(steel, [bucket.center[0], bucket.max[1] - 0.003, bucket.center[2]], bucket.size[0] / 2 - 0.004, 0.003);
    ring(steel, [bucket.center[0], bucket.min[1] + 0.01, bucket.center[2]], bucket.size[0] / 2 - 0.004, 0.002);
    for (const s of [-1, 1]) cylinder(pin, bucket.center[0] + s * bucket.size[0] * 0.4, bucket.max[1] - 0.022, bucket.center[2] + bucket.size[0] * 0.29, 0.005, 0.003, { axis: 'z', seg: 8, res: 2 });
  }

  fit(row);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds the 6000 point budget`);
  return { materials, textures: await sharedTextures(), bake: { strength: 0.16, far: 0.045, rays: 32 } };
}

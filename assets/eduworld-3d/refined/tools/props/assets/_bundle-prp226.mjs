// Six source-measured science figures. The paired variants share this builder,
// but every main colour, body component and carried object comes from that GLB.
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { loadOriginal, surfaceZ } from './_bundle-prp226-source.mjs';
import { sourcePart, atlas, surfaceDecal, snap, cylindricalUV, finish, OPT } from './_bundle-prp226-geometry.mjs';
import sharedTextures, { REGIONS as R } from './_bundle-prp226-textures.mjs';

const same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 0.0001);
const scaled = (c, v) => c.map(n => Math.min(1, n * v));

export default async function make(row) {
  const source = loadOriginal(row.short), C = source.components;
  const family = row.short.includes('ecological') ? 'ecology' : row.short.includes('astronomy') ? 'astronomy' : 'survey';
  const familyIndex = { ecology: 0, astronomy: 1, survey: 2 }[family];
  const torso = C[13], shirt = torso.color, pants = C[0].color;
  const badge = C.find(c => c.indices.length === 36 && c.size[0] > 0.08 && c.size[0] < 0.10 && c.size[1] > 0.06 && c.size[1] < 0.07 && c.center[1] > 1.15);
  if (!badge) throw Error(`Missing original ivory name badge: ${row.short}`);
  const ivory = badge.color;
  const steelPart = C.find(c => c.material === 1 && c.size[0] < 0.04 && c.size[1] > 0.40);
  const steel = steelPart?.color || C.find(c => c.material === 1 && c.size[2] < 0.03 && c.color[2] > c.color[0]).color;
  const materials = [], materialMap = new Map();
  const mat = (name, color, texture) => {
    const key = color.join(',') + ':' + texture;
    if (!materialMap.has(key)) { materialMap.set(key, materials.length); materials.push({ name, color: [...color, 1], ...(texture === undefined ? {} : { texture }) }); }
    return materialMap.get(key);
  };
  const shirtMat = mat('Original jacket colour / woven cloth', shirt, 0);
  const ivoryMat = mat('Original ivory canvas', ivory, 0);
  const metalMat = mat('Original blue-grey equipment metal', steel);
  const darkMat = mat('Original navy shoe / trim', pants);
  const snapMat = mat('Matte brass press studs', PALETTE.brass.map(v => v / 255));
  const jacketPrint = mat('Original jacket / tailoring and topstitch', shirt, 1);
  const ivoryPrint = mat('Original ivory / sewn canvas details', ivory, 1);
  const badgePrint = mat('Ivory Korean role badge', ivory, 2);

  for (const c of C) {
    const fabric = same(c.color, shirt) || same(c.color, pants) || same(c.color, ivory);
    sourcePart(c, mat(`Original RGB ${c.color.map(v => Math.round(v * 255)).join('/')}`, c.color, fabric ? 0 : undefined));
  }

  // Add seam prints to the existing coloured front panels, preserving both the
  // panel colour and the original two ivory horizontal safety strips.
  const panels = C.filter(c => c.indices.length === 36 && same(c.color, shirt) && c.size[0] > 0.12 && c.size[0] < 0.15 && c.size[1] > 0.33);
  for (const panel of panels) atlas(jacketPrint, panel.center[0], panel.center[1], panel.max[2] + 0.0007, panel.size[0] * 0.96, panel.size[1] * 0.98, R.jacket);
  atlas(badgePrint, badge.center[0], badge.center[1], badge.max[2] + 0.0008, badge.size[0] * 0.97, badge.size[1] * 0.89, [0, familyIndex / 4, 1, 0.25]);

  // A small center placket, inset zipper pull, two collar buttons and shoulder
  // stitching all follow the source torso rather than a generic body template.
  const tx = torso.center[0], ty = torso.center[1], top = torso.max[1];
  for (let i = 0; i < 2; i++) snap(snapMat, torso, tx, top - 0.045 - i * 0.025, 0.0035);
  const zipY = ty - 0.11, zipZ = surfaceZ(torso, tx, zipY);
  roundedBox(metalMat, tx, zipY, zipZ + 0.002, 0.009, 0.020, 0.003, 0.001, OPT);
  roundedBox(shirtMat, tx, zipY - 0.016, zipZ + 0.002, 0.010, 0.014, 0.003, 0.001, OPT);
  surfaceDecal(jacketPrint, torso, tx, ty - 0.018, torso.size[0] * 0.84, torso.size[1] * 0.86, R.back, true);

  // The original shirt cuffs retain their original extents, even in the raised
  // left-arm pose. Add an inset tab and a small snap on each sleeve end.
  const cuffs = C.filter(c => same(c.color, shirt) && c.size[0] > 0.10 && c.size[0] < 0.112 && c.size[1] > 0.10 && c.size[1] < 0.12 && c.size[2] < 0.105);
  for (const cuff of cuffs) {
    surfaceDecal(jacketPrint, cuff, cuff.center[0], cuff.center[1] - 0.017, 0.052, 0.021, R.cuff);
    snap(snapMat, cuff, cuff.center[0] + 0.014, cuff.center[1] - 0.017, 0.0031);
  }

  // Keep each small original foot. The sole welt is tonal, and all laces are
  // placed on the actual upper surface without enlarging the shoes.
  const shoePrint = mat('Original navy shoe / sewn upper', pants, 1);
  for (const shoe of [C[0], C[6]]) {
    surfaceDecal(shoePrint, shoe, shoe.center[0], shoe.center[1] - 0.005, shoe.size[0] * 0.50, shoe.size[1] * 0.32, R.shoe);
  }

  // Existing hats receive panel stitching via a cylindrical UV projection.
  const hat = C.find(c => c.size[0] > 0.30 && c.size[0] < 0.33 && c.size[1] > 0.16 && c.max[1] > row.h - 0.005);
  if (!hat) throw Error(`Missing original hat: ${row.short}`);
  const builtHat = allParts().find(p => p.sourceId === hat.id);
  builtHat.material = mat('Original hat colour / stitched panels', hat.color, 4);
  cylindricalUV(builtHat, hat);
  // Tiny hat vent eyelets, inset from the crown edges.
  for (const side of [-1, 1]) snap(metalMat, hat, hat.center[0] + side * hat.size[0] * 0.23, hat.center[1] - 0.008, 0.0033);

  // Original ivory backpacks and back pockets are kept in place and detailed.
  const pack = C.find(c => c.indices.length === 36 && same(c.color, ivory) && c.size[0] > 0.29 && c.size[1] > 0.33 && c.center[2] < torso.center[2]);
  if (pack) {
    atlas(ivoryPrint, pack.center[0], pack.center[1], pack.min[2] - 0.0007, pack.size[0] * 0.97, pack.size[1] * 0.98, R.pack, '-z');
    const pocket = C.find(c => c !== pack && same(c.color, ivory) && c.indices.length === 36 && c.size[0] > 0.22 && c.size[1] > 0.14 && c.size[1] < 0.17 && c.center[2] < pack.center[2]);
    if (pocket) {
      atlas(ivoryPrint, pocket.center[0], pocket.center[1], pocket.min[2] - 0.0008, pocket.size[0] * 0.97, pocket.size[1] * 0.96, R.pocket, '-z');
      atlas(badgePrint, pocket.center[0], pocket.center[1] - 0.018, pocket.min[2] - 0.0016, pocket.size[0] * 0.53, 0.036, [0, 0.75, 1, 0.25], '-z');
      const pullX = pocket.center[0] - pocket.size[0] * 0.35, pullY = pocket.max[1] - 0.019;
      roundedBox(metalMat, pullX, pullY, pocket.min[2] - 0.0012, 0.009, 0.023, 0.004, 0.0013, OPT);
      roundedBox(ivoryMat, pullX, pullY - 0.002, pocket.min[2] - 0.0030, 0.003, 0.010, 0.002, 0.0005, OPT);
    }
    for (const side of [-1, 1]) {
      const x = pack.center[0] + side * pack.size[0] * 0.35, y = pack.max[1] - 0.048;
      snap(metalMat, pack, x, y, 0.0045, true);
      roundedBox(ivoryMat, x, y + 0.007, pack.min[2] + 0.005, 0.023, 0.037, 0.006, 0.002, OPT);
    }
  }

  const straps = C.filter(c => same(c.color, steel) && c.size[0] < 0.04 && c.size[1] > 0.40 && c.size[2] > 0.3);
  for (const strap of straps) {
    const x = strap.center[0], y = torso.max[1] - 0.072, z = surfaceZ(strap, x, y);
    roundedBox(metalMat, x, y, z + 0.001, 0.027, 0.030, 0.005, 0.002, OPT);
    roundedBox(ivoryMat, x, y, z + 0.004, 0.015, 0.017, 0.002, 0.0006, OPT);
  }

  if (family === 'ecology') {
    const handle = C.find(c => c.size[0] > 0.03 && c.size[0] < 0.034 && c.size[1] > 0.33 && c.size[2] < 0.033);
    const ring = C.find(c => same(c.color, steel) && c.size[0] > 0.16 && c.size[1] > 0.15 && c.size[2] < 0.026);
    if (!handle || !ring) throw Error('Missing original magnifier');
    const woodMat = mat('Original warm wooden magnifier handle / grain', handle.color, 5);
    allParts().find(p => p.sourceId === handle.id).material = woodMat;
    for (const t of [0.13, 0.19, 0.25]) cylinder(woodMat, handle.center[0], handle.min[1] + handle.size[1] * t, handle.center[2], handle.size[0] * 0.48, 0.004, { seg: 8, res: 10 });
    cylinder(metalMat, handle.center[0], handle.max[1] - 0.025, handle.center[2], handle.size[0] * 0.48, 0.027, { seg: 10, res: 10 });
    // Keep the magnifier's own open circular shape. The thin glass sits inside
    // its original rim and uses the specified opaque pale-blue treatment.
    const lensMat = mat('Opaque pale blue optical glass', PALETTE.sky.map(v => v / 255));
    cylinder(lensMat, ...ring.center, ring.size[0] * 0.408, 0.003, { axis: 'z', seg: 24, res: 10 });
    const glintMat = mat('Ivory lens reflection', ivory);
    const p = decal(glintMat, ring.center[0] - 0.022, ring.center[1] + 0.024, ring.center[2] + 0.0021, 0.005, 0.055, '+z');
    // Lean the streak within the lens, keeping its entire extent inside the rim.
    const angle = -0.45;
    for (let i = 0; i < p.positions.length; i += 3) {
      const x = p.positions[i] - (ring.center[0] - 0.022), y = p.positions[i + 1] - (ring.center[1] + 0.024);
      p.positions[i] = ring.center[0] - 0.022 + x * Math.cos(angle) - y * Math.sin(angle);
      p.positions[i + 1] = ring.center[1] + 0.024 + x * Math.sin(angle) + y * Math.cos(angle);
    }
  }

  if (family === 'astronomy') {
    const board = C.find(c => same(c.color, ivory) && c.size[0] > 0.34 && c.size[1] > 0.27 && c.size[1] < 0.29 && c.size[2] < 0.04);
    if (!board) throw Error('Missing original astronomy clipboard');
    const chartMat = mat('Ivory star-chart page / Korean observation log', ivory, 3);
    atlas(chartMat, board.center[0], board.center[1], board.max[2] + 0.0008, board.size[0] * 0.95, board.size[1] * 0.94, [0, 0, 1, 1]);
    const clip = C.find(c => same(c.color, steel) && c.size[0] > 0.12 && c.size[0] < 0.14 && c.size[1] > 0.025 && c.size[1] < 0.028);
    if (clip) {
      for (const side of [-1, 1]) snap(snapMat, clip, clip.center[0] + side * 0.043, clip.center[1], 0.0034);
      roundedBox(darkMat, clip.center[0], clip.center[1], clip.max[2] + 0.001, 0.046, 0.003, 0.002, 0.0006, OPT);
    }
  }

  if (family === 'survey') {
    const sections = C.filter(c => c.size[0] > 0.043 && c.size[0] < 0.046 && c.size[1] > 0.10 && c.size[1] < 0.104 && c.center[0] > torso.center[0] + 0.2);
    if (sections.length !== 5) throw Error(`Expected 5 original staff sleeves, got ${sections.length}`);
    for (const section of sections) {
      const printMat = mat('Original-colour survey staff / engraved scale', section.color, 1);
      surfaceDecal(printMat, section, section.center[0], section.center[1], section.size[0] * 0.55, section.size[1] * 0.94, R.scale);
    }
    const topSleeve = sections.slice().sort((a, b) => b.center[1] - a.center[1])[0];
    snap(snapMat, topSleeve, topSleeve.center[0], topSleeve.max[1] - 0.013, 0.0034);
  }

  // Tiny eye catchlights are kept inside the original iris footprints.
  const catchlight = mat('Original ivory eye catchlight', ivory);
  for (const name of ['eye.left', 'eye.right']) {
    const [x, y, z] = source.nodes[name];
    decal(catchlight, x - 0.0021, y + 0.0040, z + 0.0002, 0.0030, 0.0030, '+z');
  }

  finish(row, source);
  const textures = await sharedTextures();
  if (textures.length > 6) throw Error('Hard texture budget exceeded');
  console.log(`prp226 source jacket RGB: ${shirt.map(v => v.toFixed(5)).join(', ')}; ${textures.length} bundle-shared textures`);
  return { materials, textures, bake: { strength: 0.15, far: 0.055, rays: 32 } };
}

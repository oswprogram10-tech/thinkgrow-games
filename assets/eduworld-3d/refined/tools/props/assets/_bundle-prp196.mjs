// Construction, plumbing, and electrical workers. Original body parts and pose are retained;
// details add the small, readable equipment a primary-school work site needs.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, fabricTexture, paintTexture, metalTexture, woodTexture, drawing } from '../../style.mjs';
import { readOriginal, sourcePart } from './_bundle-prp196-source.mjs';

const SOURCE_COLORS = {
  dark: [25, 38, 50], pale: [218, 204, 175], wood: [154, 108, 62], helmet: [177, 149, 100], fitting: [85, 109, 118],
};
const key = c => c.map(v => Math.round(v * 255)).join('/');
const rgb = c => c.map(v => v / 255);
const linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const whiteLinear = PALETTE.white.map(v => linear(v / 255));
const woodLinear = [214, 184, 144].map(v => linear(v / 255));
const tiny = { seg: 1, res: 0.22, uv: 0.16 };
const rb = (m, x, y, z, w, h, d, r = 0.006, options = {}) => roundedBox(m, x, y, z, w, h, d, r, { ...tiny, ...options });
const flat = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.16 });

function beam(m, a, b, width, depth = width, r = 0.004) {
  const v = b.map((q, i) => q - a[i]), length = Math.hypot(...v);
  const p = rb(m, 0, 0, 0, width, length, depth, r);
  return transform(p, {
    rotX: Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(v[0], v[1]) * 180 / Math.PI,
    move: a.map((q, i) => (q + b[i]) / 2),
  });
}

async function labelsTexture() {
  const paper = `rgb(${PALETTE.ivory.join(',')})`, ink = `rgb(${PALETTE.navy.join(',')})`, accent = `rgb(${PALETTE.teal.join(',')})`;
  const cells = [
    ['목공', '측정하고 만들어요'], ['배관', '누수를 찾아요'], ['전기', '절연을 확인해요'], ['안전 작업', '천천히 함께해요'],
  ];
  const svg = cells.map(([title, sub], i) => {
    const x = (i % 2) * 128, y = Math.floor(i / 2) * 64;
    return `<g transform="translate(${x} ${y})"><rect x="3" y="3" width="122" height="58" rx="9" fill="${paper}" stroke="${accent}" stroke-width="3"/><text x="64" y="28" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="${ink}">${title}</text><text x="64" y="48" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="10" fill="${ink}">${sub}</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">${svg}</svg>`, 256, 128);
}

function atlasDecal(material, tile, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), col = tile % 2, row = Math.floor(tile / 2);
  p.uvs = p.uvs.map((v, i) => (v * 0.94 + 0.03 + (i % 2 ? row : col)) / 2);
  return p;
}

function fitExact(row) {
  const solids = allParts().filter(p => !p.decal), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of solids) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], p.positions[i + k]); hi[k] = Math.max(hi[k], p.positions[i + k]);
  }
  const scale = [row.w / (hi[0] - lo[0]), row.h / (hi[1] - lo[1]), row.d / (hi[2] - lo[2])];
  const center = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
      const n = [p.normals[i] / scale[0], p.normals[i + 1] / scale[1], p.normals[i + 2] / scale[2]], length = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / length;
    }
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]); }
    p.box = { min, max };
  }
}

function findColor(cs, color) { return cs.find(c => key(c.color) === key(color)); }

export default async function make(row) {
  const original = readOriginal(row.short), cs = original.components, role = row.short.includes('carpenter') ? 'carpenter' : row.short.includes('plumbing') ? 'plumbing' : 'electrical';
  const active = row.short.includes('-002-'), torso = cs[13], cloth = torso.color, dark = rgb(SOURCE_COLORS.dark), pale = rgb(SOURCE_COLORS.pale), wood = rgb(SOURCE_COLORS.wood), helmet = rgb(SOURCE_COLORS.helmet), fitting = rgb(SOURCE_COLORS.fitting);
  const hair = cs[40]?.color || cs[36].color, skin = cs.find(c => c.color !== cloth && key(c.color) !== key(dark) && c.center[1] > 0.9 && c.center[1] < 1.35)?.color || cs[36].color;
  const materials = [], materialMap = new Map();
  function mat(color, kind = 'paint', name = 'source colour') {
    const factorBase = kind === 'wood' ? woodLinear : whiteLinear, texture = kind === 'fabric' ? 0 : kind === 'metal' ? 2 : kind === 'wood' ? 3 : 1;
    const cache = `${key(color)}:${kind}`;
    if (!materialMap.has(cache)) {
      const factor = color.map((v, i) => Math.min(1, v / factorBase[i]));
      materialMap.set(cache, materials.length);
      materials.push({ name: `${name} ${key(color)}`, texture, color: [...factor, 1] });
    }
    return materialMap.get(cache);
  }
  const clothMat = mat(cloth, 'fabric', 'original uniform');
  const clothShade = mat(cloth.map(v => v * 0.76), 'fabric', 'uniform seam');
  const darkMat = mat(dark, 'fabric', 'original trousers');
  const darkShade = mat(dark.map(v => v * 0.74), 'paint', 'sole detail');
  const skinMat = mat(skin, 'paint', 'original skin');
  const hairMat = mat(hair, 'paint', 'original hair');
  const paleMat = mat(pale, 'paint', 'original pale trim');
  const woodMat = mat(wood, 'wood', 'original tool wood');
  const woodShade = mat(wood.map(v => v * 0.78), 'wood', 'wood edge');
  const helmetMat = mat(helmet, 'paint', 'original helmet');
  const metalMat = mat(fitting, 'metal', 'original blue grey fittings');
  const metalShade = mat(fitting.map(v => v * 0.72), 'metal', 'metal shadow');
  const printMat = materials.length; materials.push({ name: 'Korean role and safety labels', texture: 4 });

  // Keep every original component and its source colour on the same component.
  for (const c of cs) {
    const k = key(c.color);
    const kind = k === key(cloth) || k === key(dark) ? 'fabric' : k === key(fitting) ? 'metal' : k === key(wood) ? 'wood' : 'paint';
    allParts().push(sourcePart(c, mat(c.color, kind, 'original component')));
  }

  const bodyX = torso.center[0], bodyY = torso.center[1], front = torso.max[2] + 0.004, back = torso.min[2] - 0.004;
  // Collar, placket, buttons, stitched pocket and a clipped pencil.
  beam(paleMat, [bodyX - .052, torso.max[1] - .012, front], [bodyX, torso.max[1] - .055, front + .003], .018, .010, .004);
  beam(paleMat, [bodyX + .052, torso.max[1] - .012, front], [bodyX, torso.max[1] - .055, front + .003], .018, .010, .004);
  flat(clothShade, bodyX, bodyY - .015, front + .004, .007, torso.size[1] * .53, .006);
  flat(paleMat, bodyX, bodyY - .102, front + .006, torso.size[0] * .70, .008, .005);
  // Fine workwear stitch lines at the shoulder yoke and lower back.
  flat(clothShade, bodyX, torso.max[1] - .072, front + .003, torso.size[0] * .76, .0035, .004);
  flat(clothShade, bodyX, torso.max[1] - .072, back - .003, torso.size[0] * .76, .0035, .004);
  flat(clothShade, bodyX, torso.min[1] + .048, back - .003, torso.size[0] * .68, .0035, .004);
  flat(clothShade, bodyX, bodyY - .012, back - .003, .0035, torso.size[1] * .55, .004);
  for (let i = 0; i < 3; i++) cylinder(metalMat, bodyX, torso.max[1] - .105 - i * .052, front + .009, .006, .006, { axis: 'z', seg: 8, bevel: .001, res: 1 });
  const pocketX = bodyX + .095, pocketY = bodyY + .01;
  rb(clothShade, pocketX, pocketY, front + .006, .082, .062, .007, .004);
  flat(paleMat, pocketX, pocketY + .027, front + .011, .064, .004, .004);
  cylinder(woodMat, pocketX + .022, pocketY + .042, front + .015, .004, .072, { axis: 'y', seg: 6, res: 1 });
  flat(metalMat, pocketX + .022, pocketY + .072, front + .016, .010, .004, .004);

  // Tool belt: buckle, pouch rivets, and a stitched lower edge make the original belt read as equipment.
  const belt = cs.find(c => key(c.color) === key(wood) && c.size[0] > .25) || cs.find(c => key(c.color) === key(wood));
  if (belt) {
    const bz = belt.center[1], bzFront = belt.max[2] + .006;
    rb(paleMat, belt.center[0], bz, bzFront, .055, .035, .009, .004);
    flat(woodShade, belt.center[0], bz, bzFront + .006, .028, .020, .004);
    for (const x of [-.13, -.065, .065, .13]) cylinder(metalMat, belt.center[0] + x, bz + .004, bzFront + .008, .005, .006, { axis: 'z', seg: 6, res: 1 });
    flat(woodShade, belt.center[0], bz - .024, bzFront + .006, belt.size[0] * .74, .004, .004);
  }

  // Hard-hat band, vents, and a small safety badge; the helmet remains the original warm tan.
  const hat = cs.find(c => key(c.color) === key(helmet) && c.center[1] > 1.45);
  if (hat) {
    const hz = hat.max[2] + .004;
    flat(woodShade, hat.center[0], hat.center[1] - .053, hz, hat.size[0] * .73, .014, .006);
    for (const x of [-.052, 0, .052]) flat(darkShade, hat.center[0] + x, hat.center[1] + .018, hat.max[2] - .004, .012, .006, .006);
    atlasDecal(printMat, 3, hat.center[0], hat.center[1] + .012, hz + .003, .052, .028);
  }

  // Sole line, laces, and ankle tabs; all remain inside the original shoe silhouette.
  for (const shoe of [cs[0], cs[6]]) {
    flat(darkShade, shoe.center[0], shoe.min[1] + .018, shoe.center[2] + shoe.size[2] * .18, shoe.size[0] * .72, .006, .012);
    for (let i = 0; i < 2; i++) flat(paleMat, shoe.center[0] + (i - .5) * .024, shoe.max[1] - .018, shoe.center[2] + .028, .009, .004, .018);
  }
  // Short cuff stitches on the visible forearm blocks, mapped from this source pose.
  for (const arm of cs.filter(c => key(c.color) === key(cloth) && c.center[1] > .82 && c.center[1] < 1.36 && c.size[1] > .20 && c.size[1] < .43 && c.size[0] < .25)) {
    const z = arm.max[2] + .003, y = arm.min[1] + .045;
    flat(clothShade, arm.center[0], y, z, arm.size[0] * .72, .004, .004);
    flat(paleMat, arm.center[0], arm.min[1] + .030, z + .002, arm.size[0] * .62, .006, .004);
  }

  const roleTile = role === 'carpenter' ? 0 : role === 'plumbing' ? 1 : 2;
  atlasDecal(printMat, roleTile, bodyX + .015, bodyY + .015, front + .012, .135, .044);
  atlasDecal(printMat, 3, bodyX, bodyY + .045, back, .145, .042, '-z');

  if (role === 'carpenter') {
    // A tape measure and hammer collar use the original blue-grey tool colour; wood remains the source wood tone.
    const x = (belt?.center[0] || bodyX) + (active ? .12 : -.12), y = (belt?.center[1] || bodyY) + .036, z = (belt?.max[2] || front) + .016;
    cylinder(metalMat, x, y, z, .022, .014, { axis: 'z', seg: 8, bevel: .002, res: 1 });
    flat(paleMat, x, y, z + .009, .026, .010, .004);
    const tool = cs.find(c => key(c.color) === key(fitting) && c.center[1] > 1.05);
    if (tool) {
      cylinder(woodMat, tool.center[0], tool.center[1] - .014, tool.center[2] + .012, .006, .105, { axis: 'y', seg: 6, res: 1 });
      flat(metalMat, tool.center[0], tool.center[1] + .040, tool.center[2] + .012, .033, .012, .010);
    }
  } else if (role === 'plumbing') {
    // Pipe couplers and wrench jaws sit alongside the source tool, without changing the raised-arm pose.
    const tools = cs.filter(c => key(c.color) === key(fitting) && c.center[1] > 1.05);
    tools.slice(0, 2).forEach((tool, i) => {
      cylinder(paleMat, tool.center[0], tool.center[1], tool.max[2] + .010, .014, .012, { axis: 'z', seg: 8, bevel: .002, res: 1 });
      cylinder(metalMat, tool.center[0], tool.center[1], tool.max[2] + .017, .020, .008, { axis: 'z', seg: 8, bevel: .001, res: 1 });
      flat(metalShade, tool.center[0] + (i ? .018 : -.018), tool.center[1], tool.max[2] + .022, .006, .026, .006);
    });
    if (belt) {
      cylinder(paleMat, belt.center[0] - .105, belt.center[1] + .028, belt.max[2] + .020, .020, .020, { axis: 'z', seg: 8, bevel: .002, res: 1 });
      cylinder(metalMat, belt.center[0] - .105, belt.center[1] + .028, belt.max[2] + .032, .026, .008, { axis: 'z', seg: 8, bevel: .001, res: 1 });
    }
    const hand = original.nodes.find(n => n.name === 'grip.left')?.translation;
    if (active && hand) {
      beam(metalMat, [hand[0] - .035, hand[1] + .018, hand[2] + .012], [hand[0] + .050, hand[1] + .018, hand[2] + .012], .010, .010, .003);
      flat(metalMat, hand[0] - .043, hand[1] + .018, hand[2] + .014, .018, .036, .008);
    }
  } else {
    // The source toolbox stays on its original side. Add its handle, latches, panel seam, and cable reel.
    const toolbox = cs.find(c => key(c.color) === key(cloth) && c.center[1] < .82 && c.size[0] > .20);
    if (toolbox) {
      const z = toolbox.max[2] + .006, y = toolbox.max[1] - .026;
      flat(clothShade, toolbox.center[0], y, z, toolbox.size[0] * .76, .006, .007);
      for (const side of [-1, 1]) {
        rb(metalMat, toolbox.center[0] + side * toolbox.size[0] * .29, toolbox.max[1] - .035, z + .008, .018, .024, .009, .004);
        beam(metalMat, [toolbox.center[0] + side * toolbox.size[0] * .19, toolbox.max[1] + .004, toolbox.center[2]], [toolbox.center[0] + side * toolbox.size[0] * .19, toolbox.max[1] + .045, toolbox.center[2]], .009, .009, .003);
      }
      cylinder(darkShade, toolbox.center[0], toolbox.center[1], z + .010, .026, .008, { axis: 'z', seg: 10, bevel: .001, res: 1 });
      flat(paleMat, toolbox.center[0], toolbox.center[1], z + .016, .006, .036, .004);
      flat(paleMat, toolbox.center[0], toolbox.max[1] - .060, z + .013, toolbox.size[0] * .68, .008, .006);
      atlasDecal(printMat, 2, toolbox.center[0], toolbox.center[1], z + .018, toolbox.size[0] * .52, toolbox.size[1] * .31);
      for (const side of [-1, 1]) {
        flat(clothShade, toolbox.center[0] + side * toolbox.size[0] * .40, toolbox.center[1] - toolbox.size[1] * .10, z + .009, .004, toolbox.size[1] * .44, .004);
        cylinder(metalMat, toolbox.center[0] + side * toolbox.size[0] * .36, toolbox.max[1] - .070, z + .016, .0045, .004, { axis: 'z', seg: 6, res: 1 });
      }
    }
    // Insulated screwdriver and two small cable ties on the belt.
    const bx = belt?.center[0] || bodyX, by = belt?.center[1] || bodyY;
    cylinder(metalMat, bx + .17, by + .045, (belt?.max[2] || front) + .012, .004, .070, { axis: 'y', seg: 6, res: 1 });
    flat(clothShade, bx + .17, by + .076, (belt?.max[2] || front) + .013, .018, .026, .006);
    for (const x of [-.09, -.045]) flat(paleMat, bx + x, by + .040, (belt?.max[2] || front) + .012, .018, .008, .006);
  }

  fitExact(row);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} POSITION points exceeds 6000`);
  const textures = [
    await fabricTexture(PALETTE.white, { seed: 196, size: 96 }),
    await paintTexture(PALETTE.white, { seed: 197, size: 96, chips: 1, under: PALETTE.white }),
    await metalTexture(PALETTE.white, { seed: 198, size: 96 }),
    await woodTexture('oak', { seed: 199, size: 96, marks: false }),
    await labelsTexture(),
  ];
  if (textures.length > 6) throw Error(`${row.short}: texture budget exceeded`);
  console.log(`${row.short}: ${points} POSITION points`);
  return { materials, textures, bake: { strength: .12, far: .18, rays: 32 } };
}

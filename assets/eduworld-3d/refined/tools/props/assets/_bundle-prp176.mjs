// Mountain bicycles and front-box cargo tricycles, retaining their source orientation and paint.
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, paintTexture, metalTexture, woodTexture, drawing } from '../../style.mjs';
import { rod, wheelLoop, path, fitExact } from './_bundle-prp176-geometry.mjs';

const M = { paint: 0, steel: 1, spoke: 2, tyre: 3, saddle: 4, ivory: 5, wood: 6, label: 7, seam: 8 };
const ORIGINAL = {
  '001': { paint: [115, 152, 164], top: 1.0119, gear: 1 },
  '002': { paint: [139, 157, 101], top: 1.0369, gear: 2 },
  '003': { paint: [175, 128, 147], top: 1.0619, gear: 3 },
};
const STEEL = [85, 104, 112], SPOKE = [85, 104, 121], TYRE = [10, 14, 17];
const SADDLE = [30, 47, 58], IVORY = [218, 206, 175], WOOD = [154, 115, 73];
const whiteLinear = ((PALETTE.white[0] / 255 + 0.055) / 1.055) ** 2.4;
const tint = c => [...c.map(v => v / 255 / whiteLinear), 1];
const rgba = c => [...c.map(v => v / 255), 1];

let textureCache;
async function sharedTextures() {
  if (!textureCache) {
    const ivory = `rgb(${PALETTE.ivory.join(',')})`, navy = `rgb(${PALETTE.navy.join(',')})`, steel = `rgb(${PALETTE.steel.join(',')})`;
    const text = (x, y, size, value) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${size}" fill="${navy}">${value}</text>`;
    const labels = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="${ivory}"/>` +
      `<g fill="none" stroke="${steel}" stroke-width="4"><rect x="5" y="5" width="246" height="118" rx="12"/><rect x="261" y="5" width="246" height="118" rx="12"/><rect x="5" y="133" width="246" height="118" rx="12"/><rect x="261" y="133" width="246" height="118" rx="12"/></g>` +
      `<g>${text(128, 57, 36, '안전 주행')}${text(128, 91, 20, '천천히 함께')}${text(384, 57, 36, '산악 자전거')}${text(384, 91, 20, '단단히 점검')}${text(128, 185, 34, '안전 운반')}${text(128, 220, 19, '짐을 고정해요')}${text(384, 185, 34, '우리동네')}${text(384, 220, 19, '소중히 담아요')}</g></svg>`;
    textureCache = [
      await paintTexture(PALETTE.white, { size: 128, seed: 1761, chips: 1, under: PALETTE.white }),
      await metalTexture(PALETTE.white, { size: 128, seed: 1762 }),
      await woodTexture({ base: PALETTE.white, grain: 0.035 }, { size: 128, seed: 1763, marks: false }),
      await drawing(labels, 512, 256),
    ];
  }
  return textureCache;
}

function rb(material, x, y, z, w, h, d, r = .008, res = 10) {
  return roundedBox(material, x, y, z, w, h, d, r, { seg: 1, res, uv: .25 });
}
function bolt(material, x, y, z, axis = 'x', radius = .006) {
  const half = .003;
  const a = [x, y, z], b = [x, y, z], k = { x: 0, y: 1, z: 2 }[axis];
  a[k] -= half; b[k] += half;
  return rod(material, a, b, radius, 6, true);
}
function label(cell, x, y, z, w, h, facing = '+z') {
  const p = decal(M.label, x, y, z, w, h, facing), col = cell % 2, row = Math.floor(cell / 2);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (p.uvs[i] + col) / 2;
    p.uvs[i + 1] = (p.uvs[i + 1] + row) / 2;
  }
  return p;
}

function wheel(x, z, radius, rearWheel = false) {
  const y = radius, halfWidth = rearWheel ? .04162 : .02162;
  wheelLoop(M.tyre, [x, y, z], radius - .022, .022, 40, 8, halfWidth / .022);
  wheelLoop(M.spoke, [x, y, z], radius - .046, .007, 24, 4, 1.4);
  const axleHalf = rearWheel ? .07 : .05;
  rod(M.spoke, [x - axleHalf, y, z], [x + axleHalf, y, z], .026, 10);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, cross = i % 2 ? .014 : -.014;
      const inner = [x + side * .019, y + Math.cos(a + cross) * .031, z + Math.sin(a + cross) * .031];
      const outer = [x + side * .008, y + Math.cos(a) * (radius - .052), z + Math.sin(a) * (radius - .052)];
      rod(M.spoke, inner, outer, .00165, 4, false);
    }
    if (side > 0) bolt(M.spoke, x + side * (axleHalf - .002), y, z, 'x', .010);
  }
  // The little valve stem is tucked between the original spokes.
  rod(M.tyre, [x + .008, y - radius + .044, z], [x + .008, y - radius + .067, z], .0035, 5);
}

function frame(row, cfg, cargo) {
  const R = row.d / 2 - .65, bbY = R + .02, bbZ = cargo ? .12 : .12;
  const seatTop = cfg.top, seatNode = [0, seatTop - .17, .24];
  const bb = [0, bbY, bbZ], head = [0, R + .61, -.36], rear = [0, R, .65], front = [0, R, -.65];
  const handleY = 1.0294;

  if (cargo) {
    // The original cargo trike has paired steering wheels under the front box and one rear drive wheel.
    wheel(0, .65, R);
    wheel(-.35, -.65, R, true); wheel(.35, -.65, R, true);
    // Front cross axle, paired steering forks, and low box supports.
    rod(M.steel, [-.42, R, -.65], [.42, R, -.65], .019, 10);
    for (const s of [-1, 1]) {
      rod(M.paint, seatNode, [s * .035, R, .65], .018, 8);
      rod(M.steel, bb, [s * .035, R, .65], .016, 8);
      rod(M.steel, [s * .06, R + .50, -.42], [s * .35, R, -.65], .018, 8);
      rod(M.steel, [s * .25, R + .045, -.65], [s * .29, .4694, -.30], .016, 8);
    }
  } else {
    wheel(0, -.65, R); wheel(0, .65, R);
  }

  // The familiar diamond frame, with the steering head still at the source's -z end.
  rod(M.paint, bb, seatNode, .024, 10);
  rod(M.paint, bb, head, .024, 10);
  rod(M.paint, seatNode, head, .023, 10);
  if (!cargo) {
    for (const s of [-1, 1]) {
      rod(M.steel, [s * .018, seatNode[1], .24], [s * .036, R, .65], .012, 8);
      rod(M.steel, [s * .018, bbY, bbZ], [s * .036, R, .65], .012, 8);
    }
  }
  // Headset, fork legs, and source-coloured fork sleeves.
  rod(M.steel, [0, R + .50, -.43], [0, head[1] + .025, -.34], .027, 10);
  for (const s of [-1, 1]) {
    rod(M.steel, [s * .04, R + .54, -.42], [s * .05, R + .08, -.64], .016, 8);
    if (!cargo) rod(M.ivory, [s * .05, .4594, -.54], [s * .05, .6794, -.42], .019, 8);
  }
  rod(M.steel, head, [0, handleY, -.40], .018, 10);
  // Seat post and a softly edged dark saddle, raised on the individual source variants.
  rod(M.steel, [0, seatTop - .04, .24], [0, seatTop - .17, .24], .019, 8);
  rod(M.steel, [0, seatTop - .19, .24], [0, seatTop - .16, .24], .025, 8);
  rb(M.saddle, 0, seatTop - .020, .24, .32, .04, .16, .015);
  for (const s of [-1, 1]) rod(M.steel, [s * .036, seatTop - .04, .17], [s * .036, seatTop - .04, .31], .004, 5);
  rod(M.saddle, [-.22, handleY, -.40], [.22, handleY, -.40], .014, 10);
  for (const s of [-1, 1]) {
    rod(M.saddle, [s * .142, handleY, -.40], [s * .22, handleY, -.40], .019, 10);
    rod(M.steel, [s * .13, handleY - .008, -.425], [s * .195, handleY - .045, -.45], .0045, 6);
    path(M.tyre, [[s * .16, handleY - .02, -.43], [s * .12, .93, -.44], [s * .045, .85, -.40], [s * .04, .64, -.49]], .0024, 5);
  }
  cylinder(M.spoke, .09, handleY + .010, -.39, .016, .016, { axis: 'y', seg: 10, res: .1 });
  bolt(M.spoke, 0, handleY + .018, -.39, 'y', .006);

  // Crank, chainring, pedals, chain, kickstand and small fastening points.
  rod(M.steel, [-.13, bbY, bbZ], [.13, bbY, bbZ], .014, 10);
  wheelLoop(M.spoke, [.064, bbY, bbZ], .063, .004, 16, 4, 1);
  wheelLoop(M.spoke, [.055, R, .65], .035, .004, 14, 4, 1);
  for (const s of [-1, 1]) {
    rod(M.steel, [s * .025, bbY, bbZ], [s * .145, bbY + (s > 0 ? .035 : -.035), bbZ], .010, 8);
    rb(M.saddle, s * .15, bbY + (s > 0 ? .035 : -.035), bbZ, .082, .025, .11, .007);
    for (let i = 0; i < 3; i++) rod(M.spoke, [s * .15 - .027, bbY + (s > 0 ? .049 : -.049), bbZ - .03 + i * .03], [s * .15 + .027, bbY + (s > 0 ? .049 : -.049), bbZ - .03 + i * .03], .001, 4, false);
    bolt(M.spoke, s * .17, bbY + (s > 0 ? .035 : -.035), bbZ, 'x', .007);
  }
  path(M.spoke, [[.074, bbY + .063, bbZ], [.074, R + .032, .65], [.074, R - .032, .65], [.074, bbY - .062, bbZ], [.074, bbY + .063, bbZ]], .0032, 4);
  rod(M.steel, [.06, bbY + .004, bbZ + .025], [.18, .013, bbZ + .19], .009, 7);
  rb(M.tyre, .18, .008, bbZ + .19, .024, .012, .034, .003);
  for (const [x, y, z] of [[0, seatNode[1], .24], [0, head[1], -.36], [0, bbY, bbZ]]) bolt(M.spoke, x + .03, y, z, 'x', .008);

  if (!cargo) {
    // The original ivory bottle and diagonal fork accents stay on their source parts.
    rod(M.ivory, [.04, .5394, .11], [.04, .7194, -.12], .040, 12);
    rod(M.ivory, [.04, .7194, -.12], [.04, .7509, -.0953], .025, 10);
    for (const s of [-1, 1]) {
      rod(M.steel, [s * .075, .55, .085], [s * .075, .70, -.10], .0045, 5);
      rod(M.steel, [s * .075, .55, .085], [s * .035, .54, .11], .0045, 5);
      rod(M.steel, [s * .035, .70, -.10], [s * .075, .70, -.10], .0045, 5);
    }
    label(1, .082, .635, -.012, .10, .07, '+x');
  }
  return { R, bbY, bbZ, seatTop, seatNode, head, rear, front, handleY };
}

function mountain(row, cfg, variant) {
  const P = frame(row, cfg, false), { R, bbY, bbZ, seatTop } = P;
  // Two distinctly equipped original rack variants; the basic model stays unladen.
  if (variant !== '001') {
    const y = .62, z0 = .36, z1 = .84, w = variant === '003' ? .26 : .23;
    for (const s of [-1, 1]) {
      rod(M.steel, [s * w / 2, y, z0], [s * w / 2, y, z1], .012, 8);
      rod(M.steel, [s * w / 2, y, z0], [s * w / 2, y - .09, z0], .012, 8);
      rod(M.steel, [s * w / 2, y, z1], [s * w / 2, y - .09, z1], .012, 8);
      rod(M.steel, [s * .04, R + .02, .65], [s * w / 2, y - .02, z0 + .03], .010, 7);
      bolt(M.spoke, s * w / 2, y, z0, 'x', .006);
    }
    const bars = variant === '003' ? 5 : 3;
    for (let i = 0; i < bars; i++) {
      const z = z0 + .035 + i * (z1 - z0 - .07) / Math.max(1, bars - 1);
      rod(M.steel, [-w / 2, y, z], [w / 2, y, z], .009, 6);
    }
    if (variant === '002') {
      // Reinforced frame stays and an additional cross-brace distinguish the expansion model.
      for (const s of [-1, 1]) rod(M.paint, [s * .018, bbY + .06, bbZ + .015], [s * .07, seatTop - .13, .43], .013, 8);
      rod(M.steel, [-w / 2, y + .016, .60], [w / 2, y + .016, .60], .007, 6);
    } else {
      for (const s of [-1, 1]) rb(M.saddle, s * .07, y + .014, .60, .018, .008, .26, .003);
    }
    label(0, 0, y + .016, z1 - .06, .15, .065, 'up');
  }
}

function cargoBox(variant, cfg) {
  const z = -.58, w = .67, d = .60, floor = .4694, base = .5194;
  const top = variant === '001' ? .7894 : variant === '002' ? .8244 : .8594;
  const wallH = top - base, t = .014;
  rb(M.wood, 0, floor + .025, z, w, .05, d, .010);
  // Open-topped, pastel side walls and end panels reproduce the original front box.
  for (const s of [-1, 1]) rb(M.paint, s * (w / 2 - t / 2), base + wallH / 2, z, t, wallH, d, .006);
  for (const s of [-1, 1]) rb(M.paint, 0, base + wallH / 2, z + s * (d / 2 - t / 2), w - 2 * t, wallH, t, .006);
  for (const s of [-1, 1]) {
    rod(M.paint, [-w / 2 + .02, top - .009, z + s * (d / 2 - .014)], [w / 2 - .02, top - .009, z + s * (d / 2 - .014)], .008, 6);
    rod(M.paint, [s * (w / 2 - .014), top - .009, z - d / 2 + .02], [s * (w / 2 - .014), top - .009, z + d / 2 - .02], .008, 6);
  }
  // Exterior panel seams, corner rivets, and a restrained timber floor pattern.
  for (const s of [-1, 1]) {
    for (const u of [-1, 1]) {
      bolt(M.steel, s * (w / 2 - .026), base + .035, z + u * (d / 2 + .003), 'z', .0055);
      bolt(M.steel, s * (w / 2 + .003), base + .035, z + u * (d / 2 - .026), 'x', .0055);
    }
    rod(M.seam, [s * (w / 2 + .001), base + .04, z - d * .30], [s * (w / 2 + .001), top - .035, z - d * .30], .0028, 5, false);
    rod(M.seam, [s * (w / 2 + .001), base + .04, z + d * .30], [s * (w / 2 + .001), top - .035, z + d * .30], .0028, 5, false);
  }
  for (const x of [-.22, 0, .22]) rb(M.wood, x, base + .001, z, .006, .003, d - .05, .001);
  if (variant === '001') rb(M.ivory, .201, .6294, -.884, .03, .256, .012, .003);
  if (variant === '003') for (const x of [-.201, 0, .201]) rb(M.ivory, x, .6644, -.884, .03, .312, .012, .003);
  if (variant === '002') {
    rb(M.ivory, 0, .8394, z, .69, .035, .62, .010);
    for (const x of [-.27, .27]) for (const zz of [-.24, .24]) bolt(M.steel, x, .858, z + zz, 'y', .0055);
    label(2, 0, .8576, z, .20, .09, 'up');
  }
  // A readable Korean cargo-care label on both ends, set above the source paint rather than replacing it.
  label(2, 0, base + wallH * .72, z + d / 2 + .008, .28, .11, '+z');
  label(2, 0, base + wallH * .72, z - d / 2 - .008, .28, .11, '-z');
  // Small tie-down loops sit inside the original box and leave its open silhouette clear.
  for (const x of [-.25, .25]) {
    rod(M.steel, [x, base + .008, z - .20], [x, base + .045, z - .20], .004, 6);
    rod(M.steel, [x - .025, base + .045, z - .20], [x + .025, base + .045, z - .20], .004, 6);
  }
}

function tricycle(row, cfg, variant) {
  const P = frame(row, cfg, true), { R, bbY, bbZ } = P;
  cargoBox(variant, cfg);
  if (variant === '002') {
    for (const s of [-1, 1]) rod(M.paint, [s * .02, bbY + .055, bbZ + .02], [s * .23, R + .32, -.33], .013, 8);
  }
}

export default async function make(row) {
  const suffix = row.short.match(/-(001|002|003)-v1$/)?.[1];
  const cfg = ORIGINAL[suffix];
  if (!cfg) throw new Error(`Unknown prp176 model: ${row.short}`);
  const variant = suffix, cargo = row.short.includes('front-box-cargo-tricycle');
  if (cargo) tricycle(row, cfg, variant); else mountain(row, cfg, variant);
  fitExact(row);
  const count = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (count > 6000) {
    const byMaterial = new Map();
    for (const p of allParts()) byMaterial.set(p.material, (byMaterial.get(p.material) || 0) + p.positions.length / 3);
    throw new Error(`${row.short}: ${count} position points exceeds 6000; by material ${JSON.stringify([...byMaterial])}`);
  }
  const bodyName = cargo ? 'Original cargo-box and frame paint' : 'Original mountain-bike frame paint';
  const materials = [
    { name: bodyName, texture: 0, color: tint(cfg.paint) },
    { name: 'Original blue-grey frame metal', texture: 1, color: tint(STEEL) },
    { name: 'Original spoke and hub steel', texture: 1, color: tint(SPOKE) },
    { name: 'Original near-black tyres', texture: 0, color: tint(TYRE) },
    { name: 'Original dark saddle and grips', texture: 0, color: tint(SADDLE) },
    { name: 'Original ivory fork, bottle and box fittings', texture: 0, color: tint(IVORY) },
    { name: 'Original warm tan cargo-box floor', texture: 2, color: tint(WOOD) },
    { name: 'Small Korean cycling and cargo labels', texture: 3 },
    { name: 'Painted seams in the original hue', texture: 0, color: [...tint(cfg.paint).slice(0, 3).map(v => v * .78), 1] },
  ];
  return { materials, textures: await sharedTextures(), bake: { rays: 32, far: .055, strength: .18 } };
}

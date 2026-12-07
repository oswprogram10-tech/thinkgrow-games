// Library reading displays. Layouts and support heights follow the original GLBs.
import { roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, woodTexture, paintTexture, metalTexture } from '../../style.mjs';
import { PRINT, printAtlas } from './_bundle-prp050-print.mjs';

const M = { wood: 0, paint: 1, metal: 2, paper: 3, rubber: 4, print: 5, ink: 6, edge: 7, trim: 8 };
const compact = { seg: 1, res: 10, uv: .65 };
const looks = {
  '001': { color: P.teal, wood: 'oak' },
  '003': { color: P.navy, wood: 'pine' },
  '002': { color: P.clay, wood: 'oak' },
};

function soft(mat, x, y, z, w, h, d, r = .004, options = {}) {
  return roundedBox(mat, x, y, z, w, h, d, r, { ...compact, ...options });
}

function verticalGrain(part) {
  // The recipe's grain runs along U: upright timber should follow its long axis.
  for (let i = 0; i < part.uvs.length; i += 2) {
    [part.uvs[i], part.uvs[i + 1]] = [part.uvs[i + 1], part.uvs[i]];
  }
  return part;
}

function print(kind, id, x, y, z, w, h, facing = '+z') {
  const part = decal(M.print, x, y, z, w, h, facing);
  const [sx, sy, sw, sh] = PRINT[kind][id % PRINT[kind].length];
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (sx + .7 + part.uvs[i] * (sw - 1.4)) / 512;
    part.uvs[i + 1] = (sy + .7 + part.uvs[i + 1] * (sh - 1.4)) / 512;
  }
  return part;
}

function screw(x, y, z, facing = '+z', radius = .006) {
  const axis = facing === 'up' ? 'y' : facing.endsWith('x') ? 'x' : 'z';
  cylinder(M.metal, x, y, z, radius, .002, { axis, seg: 8, res: 10 });
  if (facing === 'up') box(M.ink, x, y + .0011, z, radius * 1.2, .0004, .0013);
  else if (axis === 'z') box(M.ink, x, y, z + (facing === '-z' ? -.0011 : .0011), radius * 1.2, .0013, .0004);
  else box(M.ink, x + (facing === '-x' ? -.0011 : .0011), y, z, .0004, .0013, radius * 1.2);
}

function paperOnRail(x, y, width, height, page) {
  // The two leaves straddle the rail; a rounded folded edge and two working clips hold them.
  const center = [x, y - height / 2 + .004, .041];
  const front = box(M.paper, ...center, width, height, .008, { uv: .18 });
  const image = print('newspaper', page, x, center[1], center[2] + .0043, width - .008, height - .008);
  for (const part of [front, image]) transform(part, { rotX: -5, about: [x, y, .018] });
  box(M.paper, x, y - height * .37, -.029, width - .009, height * .73, .006, { uv: .18 });
  print('newspaper', (page + 1) % 4, x, y - height * .37, -.0322, width - .018, height * .70, '-z');
  cylinder(M.paper, x, y + .002, 0, .020, width, { axis: 'x', seg: 8, res: 10 });
  for (const sx of [-1, 1]) {
    const cx = x + sx * width * .37;
    soft(M.metal, cx, y + .008, .023, .027, .038, .018, .004);
    box(M.rubber, cx, y - .009, .033, .024, .005, .003);
    cylinder(M.metal, cx, y + .024, .025, .005, .030, { axis: 'x', seg: 6, res: 10 });
    for (const side of [-1, 1]) {
      cylinder(M.metal, cx + side * .008, y + .038, .026, .0017, .026,
        { axis: 'y', seg: 6, res: 10, caps: false });
    }
    cylinder(M.metal, cx, y + .051, .026, .0017, .016,
      { axis: 'x', seg: 6, res: 10, caps: false });
  }
  // The slightly offset lower leaves make the paper thickness legible.
  box(M.edge, x, center[1] - height / 2 + .003, .050, width - .006, .0015, .002);
}

function newspapers({ w: W, d: D, h: H }, variant) {
  const count = variant === '003' ? 5 : variant === '002' ? 4 : 3;
  const postX = W * .42, postW = W * .045, postD = D * .09;
  soft(M.paint, 0, .041, 0, W, .058, D, .014, { seg: 2, res: .4 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    soft(M.rubber, sx * W * .38, .006, sz * D * .35, .075, .012, .066, .004);
  }
  const postTop = Math.min(H, 1.16);
  for (const sx of [-1, 1]) {
    verticalGrain(soft(M.wood, sx * postX, (.07 + postTop) / 2, 0, postW, postTop - .07, postD, .005, { res: .36 }));
    soft(M.metal, sx * postX, .076, 0, postW + .038, .012, postD + .05, .005);
    for (const dz of [-.027, .027]) screw(sx * postX, .083, dz, 'up', .005);
    soft(M.paint, sx * postX, postTop - .010, 0, postW + .001, .020, postD + .001, .004);
    for (const y of [.16, count === 5 ? 1.11 : 1.055]) screw(sx * postX, y, postD / 2 + .001);
  }
  for (let i = 0; i < count; i++) {
    const y = .55 + i * .15;
    cylinder(M.paint, 0, y, 0, .0156, postX * 2, { axis: 'x', seg: 12, res: .5 });
    for (const sx of [-1, 1]) {
      soft(M.metal, sx * (postX - .025), y, 0, .025, count === 5 && i === 4 ? .030 : .038, .040, .004);
    }
  }
  if (count === 3) {
    paperOnRail(-W * .18, .85, W * .31, .26, 0);
    paperOnRail(W * .20, .55, W * .28, .24, 1);
  } else if (count === 5) {
    paperOnRail(-W * .20, 1.0, W * .31, .25, 2);
    paperOnRail(W * .19, .70, W * .30, .25, 0);
    paperOnRail(-W * .18, .55, W * .25, .20, 1);
  } else {
    paperOnRail(W * .18, 1.0, W * .32, .25, 1);
    paperOnRail(-W * .18, .70, W * .32, .25, 3);
  }
  // A small restock pile, the use label, and post-mounted inventory tags.
  box(M.paper, W * .17, .082, D * .09, W * .28, .022, D * .36, { uv: .18 });
  print('newspaper', 3, W * .17, .0932, D * .09, W * .27, D * .34, 'up');
  for (const y of [.076, .081, .086]) box(M.edge, W * .17, y, D * .27 + .0002, W * .27, .0007, .001);
  print('label', 0, -W * .18, .0706, D * .30, W * .25, D * .115, 'up');
  print('label', 6, postX, postTop - .092, postD / 2 + .0014, postW * .83, .026);
  print('label', 1, -W * .18, .0706, -D * .31, W * .25, D * .105, 'up');
  const labelX = count === 4 ? -W * .25 : W * .25;
  const labelY = count === 5 ? 1.137 : count === 4 ? 1.0 : .85;
  soft(M.paint, labelX, labelY, .028, .195, .045, .008, .003);
  print('label', 0, labelX, labelY, .0323, .184, .036);
}

function magazine(x, y, z, width, depth, cover, angle = 35, shift = 0, fan = 0) {
  const pivot = [x, y, z];
  const parts = [
    box(M.paper, x, y + .020, z + shift, width, .012, depth, { uv: .16 }),
    box(M.paint, x, y + .027, z + shift, width + .003, .002, depth + .003),
    print('cover', cover, x, y + .0282, z + shift, width + .001, depth + .001, 'up'),
    box(M.edge, x, y + .018, z + shift + depth / 2 + .0004, width - .007, .001, .001),
  ];
  for (const part of parts) transform(part, { rotY: fan, rotX: angle, about: pivot });
}

function magazines({ w: W, d: D, h: H }, variant) {
  const tiers = variant === '003' ? 4 : variant === '002' ? 3 : 2;
  const side = .025, inner = W - side * 2;
  for (const sx of [-1, 1]) {
    verticalGrain(soft(M.wood, sx * (W / 2 - side / 2), (H + .012) / 2, 0, side, H - .012, D - .004, .005, { res: .36 }));
    // A contrasting narrow edge band protects the two front uprights.
    soft(M.paint, sx * (W / 2 - .014), H / 2, D / 2 - .0035, .012, H - .038, .006, .002);
    for (const y of [.10, H - .093]) screw(sx * (W / 2 - .014), y, D / 2 - .0016, '+z', .0045);
  }
  verticalGrain(soft(M.wood, 0, H / 2, -D / 2 + .011, inner, H - .035, .018, .003, { res: .4 }));
  soft(M.wood, 0, .0285, 0, W, .033, D, .006, { res: .4 });
  soft(M.wood, 0, H - .0225, 0, W, .045, D - .004, .007, { res: .4 });
  for (let i = 1; i < tiers; i++) {
    const shelfY = .0225 + i * (H - .045) / tiers;
    soft(M.wood, 0, shelfY, 0, inner, .045, D - .008, .004, { res: .4 });
    soft(M.trim, 0, shelfY, -D / 2 + .001, inner, .018, .0018, .0007);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    soft(M.rubber, sx * (W / 2 - .06), .006, sz * (D / 2 - .05), .070, .012, .060, .004);
  }
  for (let j = 0; j < tiers; j++) {
    const y = .18 + j * .30, lipY = .155 + j * .30;
    const tray = soft(M.wood, 0, y, 0, inner, .022, D * .84, .004, { res: .5 });
    transform(tray, { rotX: 35, about: [0, y, 0] });
    soft(M.paint, 0, lipY, D / 2 - .014, inner, .080, .024, .006, { res: .5 });
    box(M.metal, 0, lipY + .036, D / 2 - .014, inner - .025, .004, .025);
    print('label', [3, 4, 5, 2][j], 0, lipY, D / 2 - .0016, .205, .044);
    for (const sx of [-1, 1]) screw(sx * (inner / 2 - .025), lipY, D / 2 - .0016, '+z', .0045);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * inner * .29;
      const depth = Math.min(.232 + (i % 2) * .014, D * .75);
      const cover = (j * 3 + i + (variant === '002' ? 2 : variant === '003' ? 1 : 0)) % 8;
      const onShelf = (tiers === 2 && j === 1) || (tiers === 3 && j === 2);
      if (onShelf) {
        // These original trays cross a carcass shelf. Stock the existing shelf above,
        // so the books rest on a solid surface instead of intersecting that shelf.
        const shelfTop = .045 + (tiers - 1) * (H - .045) / tiers;
        const angle = 70, radians = angle * Math.PI / 180;
        const py = shelfTop + .003 - .020 * Math.cos(radians) + depth / 2 * Math.sin(radians);
        const pz = -D / 2 + .024 + depth / 2 * Math.cos(radians) - .020 * Math.sin(radians);
        magazine(x, py, pz, inner * [.205, .218, .198][i], depth, cover, angle, 0);
      } else {
        magazine(x, y, 0, inner * [.205, .218, .198][i], depth, cover, 35,
          -.008 + i * .006, (i - 1) * 2.5 * (j % 2 ? -1 : 1));
      }
    }
    if ((tiers === 2 && j === 1) || (tiers === 3 && j === 2)) {
      const shelfTop = .045 + (tiers - 1) * (H - .045) / tiers;
      for (const sx of [-1, 1]) {
        box(M.metal, sx * inner * .42, shelfTop + .004, -D * .22, .055, .008, .10);
        soft(M.paint, sx * inner * .44, shelfTop + .064, -D * .22, .008, .12, .10, .003);
      }
    }
  }
  // Small assembly details on the back are finished too.
  for (const sx of [-1, 1]) for (const y of [.085, H - .080]) {
    screw(sx * (W / 2 - .055), y, -D / 2 + .0016, '-z', .0045);
  }
  print('label', 6, W * .29, .105, -D / 2 - .0004 + .001, .16, .040, '-z');
  print('label', 2, 0, H - .0225, D / 2 - .0006, .27, .032);
}

export default async function make(row) {
  const variant = row.short.match(/-(00[123])-v1$/)?.[1] || '001';
  const look = looks[variant];
  const materials = [
    { name: 'Warm finely grained timber', texture: 0, color: [...WOODS[look.wood].base.map((c, i) => c / WOODS.birch.base[i]), 1] },
    { name: 'Matte coloured powder coating', texture: 1, color: [...look.color.map(c => c / 255), 1] },
    { name: 'Brass clamps and slotted fixings', texture: 2 },
    { name: 'Fine paper and stacked leaves', texture: 3 },
    { name: 'Soft charcoal rubber', texture: 4 },
    { name: 'Shared Korean library print atlas', texture: 5 },
    { name: 'Fastener slots', color: [...P.charcoal.map(c => c / 255), 1] },
    { name: 'Paper edge fine rules', color: [...P.sand.map(c => c / 255), 1] },
    { name: 'Birch rear joint edging', texture: 0 },
  ];
  if (row.short.includes('newspaper')) newspapers(row, variant); else magazines(row, variant);
  return { materials, textures: [
    await woodTexture('birch', { size: 256, seed: 50, marks: true }),
    await paintTexture(P.white, { size: 128, seed: 50, chips: .998, under: P.cream }),
    await metalTexture(P.brass, { size: 128, seed: 50 }),
    await paintTexture(P.ivory, { size: 128, seed: 52, chips: 1 }),
    await paintTexture(P.charcoal, { size: 64, seed: 53, chips: 1 }),
    await printAtlas(),
  ] };
}

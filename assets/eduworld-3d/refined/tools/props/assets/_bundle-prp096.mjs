import { roundedBox, box, cylinder, decal, allParts } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, paintTexture, metalTexture } from '../../style.mjs';
import { original, originalParts, attribute } from './_bundle-prp096-source.mjs';
import { printAtlas, displayGlass, CUTS } from './_bundle-prp096-prints.mjs';

const LOW = { seg: 1, res: 3, uv: .8 };
const srgb = value => value <= .0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - .055;
const sourceRGB = colour => colour.slice(0, 3).map(v => Math.max(0, Math.min(255, srgb(v) * 255)));
const rgba = c => c.map(v => v / 255).concat(1);
const centre = part => part.min.map((v, k) => (v + part.max[k]) / 2);
const dimensions = part => part.max.map((v, k) => v - part.min[k]);
const shape = (material, part, radius = .006, options = LOW) => {
  const [x, y, z] = centre(part), [w, h, d] = dimensions(part);
  return roundedBox(material, x, y, z, w, h, d, radius, options);
};

function stamp(material, cut, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [sx, sy, sw, sh] = cut;
  p.uvs = p.uvs.map((v, i) => i % 2 ? (sy + v * sh) / 512 : (sx + v * sw) / 512);
  return p;
}

function screw(material, x, y, z, facing = '+z', radius = .006) {
  const axis = facing === 'up' ? 'y' : facing.endsWith('x') ? 'x' : 'z';
  cylinder(material, x, y, z, radius, .0025, { axis, seg: 8, res: 2 });
  const dark = material + 1;
  if (axis === 'z') box(dark, x, y, z + (facing === '-z' ? -.0015 : .0015), radius * 1.25, .0013, .0005);
  else if (axis === 'y') box(dark, x, y + .0015, z, radius * 1.25, .0005, .0013);
  else box(dark, x + (facing === '-x' ? -.0015 : .0015), y, z, .0005, .0013, radius * 1.25);
}

function rivet(material, x, y, z) {
  const radius = .0028, positions = [x, y, z], normals = [0, 0, 1], uvs = [.5, .5], indices = [];
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
    positions.push(x + c * radius, y + s * radius, z);
    normals.push(0, 0, 1); uvs.push(.5 + c * .5, .5 + s * .5);
    indices.push(0, i + 1, (i + 1) % 8 + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices, box: { min: [x - radius, y - radius, z - .0002], max: [x + radius, y + radius, z + .0002] } });
}

function sourceHookPart(glb, material) {
  const primitive = glb.json.meshes[0].primitives.find(p => p.material === 1);
  const ps = attribute(glb, primitive.attributes.POSITION), ns = attribute(glb, primitive.attributes.NORMAL);
  const min = [0, 1, 2].map(k => Math.min(...ps.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...ps.map(p => p[k])));
  const part = { material, positions: ps.flat(), normals: ns.flat(), uvs: ps.flatMap(p => [p[0], p[1]]), indices: primitive.indices === undefined ? ps.map((_, i) => i) : attribute(glb, primitive.indices).flat(), box: { min, max } };
  allParts().push(part);
}

function fitExact(row) {
  const parts = allParts(), solids = parts.filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...solids.map(p => p.box.min[k]))), max = [0, 1, 2].map(k => Math.max(...solids.map(p => p.box.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const move = [-row.w / 2, 0, -row.d / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - min[k]) * scale[k] + move[k];
      const n = [0, 1, 2].map(k => part.normals[i + k] / scale[k]), len = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k] / len;
    }
    for (const bound of ['min', 'max']) part.box[bound] = part.box[bound].map((v, k) => (v - min[k]) * scale[k] + move[k]);
  }
}

async function makeSlat(row, glb, pieces) {
  const FRAME = 0, WOOD = 1, SLATS = 2, PRINT = 3, STEEL = 4, DARK = 5, RUBBER = 6, PAPER = 7;
  const body = pieces.filter(p => p.material === 0), hooks = pieces.filter(p => p.material === 1);
  const posts = body.slice(0, 2), back = body[2], slats = body.slice(3, -2), feet = body.slice(-2);
  const frame = sourceRGB(posts[0].colour), wood = sourceRGB(back.colour), accent = sourceRGB(slats[0].colour);
  for (const part of posts) shape(FRAME, part, .007, { ...LOW, res: .45 });
  shape(WOOD, back, .004, { ...LOW, res: .45, uv: 1.3 });
  for (const part of slats) {
    shape(SLATS, part, .006, { ...LOW, res: .45 });
    for (const x of [part.min[0] + .048, part.max[0] - .048]) rivet(STEEL, x, centre(part)[1], part.max[2] + .0008);
  }
  for (const part of feet) {
    shape(FRAME, part, .008);
    const [x] = centre(part), [w, , d] = dimensions(part);
    for (const side of [-1, 1]) {
      const z = side * (d / 2 - .008);
      roundedBox(RUBBER, x, .008, z, w - .014, .016, .016, .004, LOW);
      roundedBox(FRAME, x, .036, z, w - .006, .060, .014, .004, LOW);
    }
    screw(STEEL, x, .0715, -.10, 'up');
    screw(STEEL, x, .0715, .10, 'up');
  }
  sourceHookPart(glb, FRAME);
  for (const post of posts) {
    const [x, , z] = centre(post), front = post.max[2];
    for (const y of [.12, .77, 1.47]) screw(STEEL, x, y, front + .0015);
    // A fine folded seam down the outside of each powder-coated upright.
    box(FRAME, x + (x < 0 ? -.018 : .018), .78, z, .002, 1.40, .002);
  }
  const hookCount = hooks.length / 3;
  const priceSlat = slats.filter(p => p.max[1] < .644).at(-1);
  const assortment = row.short.includes('-003-') ? 1 : row.short.includes('-002-') ? 2 : 0;
  for (let i = 0; i < hookCount; i++) {
    const hook = hooks[i * 3 + 2], x = hook.min[0] + .033, y = .855;
    const product = (i + assortment) % 4;
    roundedBox(FRAME, hook.max[0] - .020, .995, .017, .028, .040, .030, .006, LOW);
    const filled = i < Math.min(hookCount - 1, 3);
    if (filled) {
      roundedBox(PAPER, x, y - .095, .064, .108, .192, .033, .010, LOW);
      stamp(PRINT, CUTS.product(product), x, y - .095, .0815, .104, .186);
      roundedBox(STEEL, x, y + .023, .047, .013, .048, .050, .005, LOW);
    }
    const ticketX = Math.min(x, priceSlat.max[0] - .063);
    stamp(PRINT, CUTS.price([0, 3, 1, 2][product]), ticketX, centre(priceSlat)[1], priceSlat.max[2] + .0012, .116, .034);
  }
  const [bx] = centre(back), topSlat = slats.at(-1);
  stamp(PRINT, CUTS.slatTitle, bx, centre(topSlat)[1], topSlat.max[2] + .0012, .267, .063);
  stamp(PRINT, CUTS.safety, bx + .27, .16, back.min[2] - .0012, .225, .056, '-z');
  for (const x of [back.min[0] + .06, back.max[0] - .06]) for (const y of [.1, 1.45]) screw(STEEL, x, y, back.min[2] - .0015, '-z', .005);
  return {
    materials: [
      { name: 'Original blue-grey uprights feet and hooks', texture: 0 },
      { name: 'Original warm tan wood backing', texture: 1 },
      { name: 'Original variant slat colour', texture: 2 },
      { name: 'Shared Korean stationery and care labels', texture: 3 },
      { name: 'Brushed fasteners', texture: 4 },
      { name: 'Screw slots', color: rgba(PALETTE.charcoal) },
      { name: 'Inset rubber floor pads', color: rgba(PALETTE.warmGrey) },
      { name: 'Paper package edges', color: rgba(PALETTE.cream) },
    ],
    textures: [
      await paintTexture(frame, { size: 128, seed: 96, chips: 1 }),
      await woodTexture({ ...WOODS.oak, base: wood }, { size: 128, seed: 96, marks: false }),
      await paintTexture(accent, { size: 128, seed: 196, chips: 1 }),
      await printAtlas(),
      await metalTexture(PALETTE.steel, { size: 64, seed: 96 }),
    ],
    bake: { strength: .14, far: .14 },
  };
}

async function makeCounter(row, glb, pieces) {
  const WOOD = 0, IVORY = 1, PRINT = 2, GLASS = 3, STEEL = 4, DARK = 5, RUBBER = 6, SKY = 7, BLUSH = 8, SAGE = 9;
  const wood = sourceRGB(pieces[0].colour);
  const ivoryPiece = pieces.find(p => p.material === 0 && p.colour[0] > .8), ivory = sourceRGB(ivoryPiece.colour);
  const glassSource = pieces.find(p => p.material === 3), glassColour = sourceRGB(glassSource.colour);
  const variant = +row.short.match(/-(\d{3})-v1$/)[1], columns = variant === 3 ? 3 : variant === 2 ? 2 : 1;
  const sx = row.w / 1.56, sz = row.d / .71, bodyW = 1.5 * sx, bodyD = .65 * sz;
  const t = .045 * sx, backZ = -bodyD / 2, frontZ = bodyD / 2;
  // The original's exact three shelf levels, closed wood sides/back, and variant partitions.
  roundedBox(WOOD, 0, .5, backZ + .0225 * sz, bodyW, 1, .045 * sz, .007, { ...LOW, res: .4, uv: 1.3 });
  for (const side of [-1, 1]) roundedBox(WOOD, side * (bodyW / 2 - t / 2), .5, 0, t, 1, bodyD, .007, { ...LOW, res: .4, uv: 1.3 });
  for (let col = 1; col < columns; col++) roundedBox(WOOD, -bodyW / 2 + bodyW * col / columns, .5, 0, t, 1, bodyD, .006, LOW);
  for (const y of [.0225, .5, .9775]) roundedBox(IVORY, 0, y, 0, bodyW, .045, bodyD, .008, LOW);
  roundedBox(IVORY, 0, 1.025, 0, row.w, .05, row.d, .012, { ...LOW, seg: 2 });
  const pane = roundedBox(GLASS, 0, .63, frontZ, bodyW, .735, .012 * sz, .004, LOW);
  // Glass UVs are one illustration over the original full front pane, rather than repeated tiles.
  for (let i = 0; i < pane.positions.length; i += 3) {
    pane.uvs[i / 3 * 2] = (pane.positions[i] + bodyW / 2) / bodyW;
    pane.uvs[i / 3 * 2 + 1] = 1 - (pane.positions[i + 1] - .2625) / .735;
  }
  // Preserve the original two side glass sheets, inset within the wood sides.
  for (const side of [-1, 1]) roundedBox(GLASS, side * (.715 * sx), .63, 0, .018 * sx, .735, bodyD, .003, LOW);
  // Ivory shelf nosings stay ivory. Wood partition faces stay warm wood.
  for (const y of [.5, .9775]) roundedBox(IVORY, 0, y, frontZ + .008 * sz, bodyW - .018, .045, .018, .004, LOW);
  for (let col = 1; col < columns; col++) roundedBox(WOOD, -bodyW / 2 + bodyW * col / columns, .523, frontZ + .008 * sz, t, .95, .018, .004, LOW);
  for (const side of [-1, 1]) roundedBox(WOOD, side * (bodyW / 2 - t / 2), .523, frontZ + .008 * sz, t, .95, .018, .004, LOW);
  for (const side of [-1, 1]) for (const y of [.535, .943]) {
    roundedBox(STEEL, side * (bodyW / 2 - t - .009), y, frontZ + .009, .025, .015, .013, .004, LOW);
  }
  // Shallow lipped merchandising trays on the existing bottom shelf.
  for (let col = 0; col < columns; col++) {
    const x = -bodyW / 2 + (col + .5) * bodyW / columns, width = bodyW / columns - .085;
    roundedBox(IVORY, x, .0505, frontZ - .118, width, .011, .245, .004, LOW);
    roundedBox(IVORY, x, .066, frontZ + .008, width, .020, .014, .004, LOW);
  }
  // Stock physically on the lower shelf, visible below the front glazing.
  const stockCount = columns === 1 ? 4 : columns * 2;
  for (let i = 0; i < stockCount; i++) {
    const x = -bodyW / 2 + (i + .5) * bodyW / stockCount;
    const width = Math.min(.16, bodyW / stockCount * .56), height = [.135, .165, .145][i % 3];
    const material = [SKY, BLUSH, SAGE][i % 3];
    roundedBox(material, x, .056 + height / 2, frontZ - .100, width, height, .125, .009, LOW);
    box(IVORY, x, .056 + height - .018, frontZ - .0368, width * .84, .003, .001);
    stamp(PRINT, CUTS.product((i + 2) % 4), x, .056 + height / 2, frontZ - .0365, width * .89, height * .9);
  }
  screw(STEEL, bodyW / 2 - .106, .926, frontZ + .016, '+z', .009);
  for (let col = 0; col < columns; col++) {
    const x = -bodyW / 2 + (col + .5) * bodyW / columns;
    stamp(PRINT, CUTS.price((col + 2) % 4), x, .5, frontZ + .0185, Math.min(.22, bodyW / columns * .65), .035);
  }
  // Rear access doors: a centre seam, matching wood drawer fronts, metal pulls, key lock and hinge screws.
  const doorCount = columns === 3 ? 3 : 2;
  for (let i = 0; i < doorCount; i++) {
    const width = (bodyW - .12) / doorCount, x = -bodyW / 2 + .06 + (i + .5) * width;
    roundedBox(WOOD, x, .741, backZ - .001, width - .010, .406, .006, .004, LOW);
    roundedBox(DARK, x + width * .29, .76, backZ - .006, .025, .104, .004, .007, LOW);
    roundedBox(STEEL, x + width * .29, .76, backZ - .016, .014, .075, .018, .006, LOW);
    stamp(PRINT, CUTS.number(i), x - width * .25, .88, backZ - .005, .062, .031, '-z');
  }
  for (const side of [-1, 1]) {
    const x = side * (bodyW / 2 - .025);
    for (const y of [.13, .87]) screw(STEEL, x, y, backZ - .004, '-z', .005);
    for (const y of [.60, .875]) cylinder(STEEL, x, y, backZ - .008, .006, .047, { axis: 'y', seg: 8, res: 2 });
    for (const z of [-bodyD / 2 + .055, bodyD / 2 - .055]) roundedBox(RUBBER, side * (bodyW / 2 - .060), .006, z, .068, .012, .068, .004, LOW);
  }
  screw(STEEL, .015, .905, backZ - .006, '-z', .012);
  roundedBox(variant === 3 ? WOOD : IVORY, 0, .5, backZ - .006, bodyW - .014, .018, .008, .003, LOW);
  stamp(PRINT, CUTS.care, bodyW * .22, .15, backZ - .0012, .238, .060, '-z');
  stamp(PRINT, CUTS.shopTitle, -bodyW * .28, .9775, frontZ + .0185, .235, .032);
  return {
    materials: [
      { name: 'Original warm tan cabinet wood', texture: 0 },
      { name: 'Original ivory top shelves and edge bands', texture: 1 },
      { name: 'Shared Korean stationery price and care prints', texture: 2 },
      { name: 'Opaque original-tint display glass with stock and reflection', texture: 3 },
      { name: 'Brushed service handles and screws', texture: 4 },
      { name: 'Recessed pulls and screw slots', color: rgba(PALETTE.charcoal) },
      { name: 'Inset floor protectors', color: rgba(PALETTE.warmGrey) },
      { name: 'Blue eraser carton', color: rgba(PALETTE.sky) },
      { name: 'Pink paper carton', color: rgba(PALETTE.blush) },
      { name: 'Green memo carton', color: rgba(PALETTE.sage) },
    ],
    textures: [
      await woodTexture({ ...WOODS.oak, base: wood }, { size: 128, seed: 96, marks: false }),
      await paintTexture(ivory, { size: 128, seed: 96, chips: 1 }),
      await printAtlas(),
      await displayGlass(glassColour, columns),
      await metalTexture(PALETTE.steel, { size: 64, seed: 96 }),
    ],
    bake: { strength: .30, far: .17 },
  };
}

export default async function make(row) {
  const glb = original(row.short), pieces = originalParts(glb);
  const result = row.short.includes('slatwall') ? await makeSlat(row, glb, pieces) : await makeCounter(row, glb, pieces);
  fitExact(row);
  return result;
}

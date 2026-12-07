// Six faithful mascots: source-bound soft forms, original colours, and useful little details.
import { allParts } from '../../kit.mjs';
import { drawing, fabricTexture, paintTexture, woodTexture, PALETTE } from '../../style.mjs';
import { readOriginal, colourKey, boundsOf } from './_bundle-prp212-source.mjs';
import { softBox, softDisc, sourceMesh, oval, tube, patch, surface, surfaceLine, ring, fitCatalog, TAU } from './_bundle-prp212-geometry.mjs';
export { readOriginal } from './_bundle-prp212-source.mjs';

// The same four texture images are embedded in every member of the bundle.
// Neutral recipe textures multiply each ORIGINAL's own linear material/vertex colour.
async function labelAtlas() {
  const ink = '#97abb2', light = '#c6d0d0';
  const text = (s, y, size = 17) => `<text x="64" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${ink}">${s}</text>`;
  const book = `<path d="M23 58q21-10 41 1 21-11 41-1v33q-21-8-41 1-20-9-41-1zM64 59v33" fill="none" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><path d="M31 67l23 3m-23 7 23 3m20-10 23-3m-23 13 23-3" stroke="${light}" stroke-width="2"/>`;
  const compass = `<circle cx="64" cy="64" r="43" fill="none" stroke="${ink}" stroke-width="4"/><path d="M64 26v12m0 52v12M26 64h12m52 0h12M47 82l12-24 24-12-12 24z" fill="none" stroke="${ink}" stroke-width="3"/><path d="M59 58l12 12" stroke="${ink}" stroke-width="3"/>`;
  const map = `<path d="M22 97q17-32 37-27t20-25l28-20" fill="none" stroke="${ink}" stroke-width="3" stroke-dasharray="5 4"/><circle cx="22" cy="97" r="5" fill="${ink}"/><path d="M104 17v20m0-20 12 6-12 6" fill="none" stroke="${ink}" stroke-width="3"/>`;
  const tiles = [
    text('책 요정', 26, 22) + book + text('함께 읽어요', 116, 13),
    text('오늘의 이야기', 25, 16) + `<path d="M19 43h90M19 57h90M19 71h90M19 85h70M19 99h80" stroke="${light}" stroke-width="2"/>` + text('01', 120, 10),
    text('이야기 날개', 65, 16),
    text('우리의 도서관', 53, 17) + `<path d="M34 80h60m-55 7h50" stroke="${ink}" stroke-width="2"/>` + text('책 친구', 111, 14),
    text('탐험 기록', 69, 22),
    text('길 안내', 69, 24),
    text('안내 도우미', 69, 19),
    text('탐험대', 30, 19) + compass,
    text('여기서 시작!', 24, 15) + map,
    compass,
    text('함께 가요', 69, 21),
    text('책 친구', 32, 20) + book,
    text('도서관', 70, 22),
    text('01', 69, 25),
    text('02', 69, 25),
    `<path d="M17 30h94M17 48h94M17 66h94M17 84h94M17 102h94" stroke="${ink}" stroke-width="4"/>`,
  ];
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="white"/>${tiles.map((s, i) => `<g transform="translate(${i % 4 * 128} ${Math.floor(i / 4) * 128})">${s}</g>`).join('')}</svg>`, 512, 512);
}

function shapePart(c, mat, kind) {
  if (kind === 'box') return softBox(mat, c.centre, c.size, Math.min(.012, c.size[2] * .25), c.size[2] > .07 ? 2 : 1);
  if (kind === 'largeOval') return oval(mat, c.centre, c.size, 24, 12);
  if (kind === 'oval') return oval(mat, c.centre, c.size, 16, 8);
  return sourceMesh(c, mat, kind !== 'flat');
}

export default async function make(row) {
  const cs = readOriginal(row.short), isBook = row.short.includes('book-fairy');
  const isExpedition = row.short.includes('expedition-helper'), isRabbit = row.short.includes('rabbit-guide');
  const activity = row.short.includes('-002-');
  const materials = [], materialMap = new Map();
  const textures = [await fabricTexture([255, 255, 255], { size: 128, seed: 212 }),
    await paintTexture([255, 255, 255], { size: 128, chips: 1, seed: 212 }),
    await woodTexture({ base: [255, 255, 255], grain: .025 }, { size: 128, marks: false, seed: 212 }),
    await labelAtlas()];
  const material = (colour, kind = 'paint', suffix = '') => {
    const key = colourKey(colour) + ':' + kind + ':' + suffix;
    if (!materialMap.has(key)) {
      materialMap.set(key, materials.length);
      materials.push({ name: `${kind}-${colourKey(colour)}${suffix}`, color: [...colour, 1], texture: kind === 'fabric' ? 0 : kind === 'wood' ? 2 : kind === 'label' ? 3 : 1 });
    }
    return materialMap.get(key);
  };
  const find = (key, test = () => true) => cs.find(c => colourKey(c.colour) === key && test(c));
  const matching = (key, test = () => true) => cs.filter(c => colourKey(c.colour) === key && test(c));
  const own = (key, multiplier = 1, kind = 'paint') => {
    const c = find(key); if (!c) throw Error('Missing source colour ' + key + ' in ' + row.short);
    return material(c.colour.map(v => Math.min(1, v * multiplier)), kind);
  };
  const body = cs.find(c => c.size[1] > .45 && c.size[0] > (isBook ? .18 : .4));
  const bodyKey = colourKey(body.colour), skinKey = '218,204,175';
  const head = find(skinKey, c => c.size[1] > .25 && c.centre[1] > .75 && c.centre[1] < .95);
  const blue = own('85,109,118'), ivory = own(skinKey), ink = own('25,38,50');
  const bodyMat = own(bodyKey, 1, 'fabric'), seam = own(bodyKey, .75, 'fabric'), thread = own(bodyKey, 1.1, 'fabric');
  const paperPrint = material(find(skinKey).colour, 'label');
  const garmentPrint = material(body.colour, 'label');
  const pack = cs.find(c => c.size[0] > .2 && c.size[1] > .2 && c.size[2] > .1 && c.centre[2] < -.15 && c.size[1] < .35);

  // Read, classify, and rebuild every single source component at its own centre and size.
  for (const c of cs) {
    const key = colourKey(c.colour), [w, h, d] = c.size;
    let kind = 'source', surfaceKind = key === bodyKey ? 'fabric' : 'paint';
    if (isExpedition && key === '154,108,62') surfaceKind = h > .6 ? 'wood' : 'fabric';
    if (c === head || c === body && !isBook) kind = 'largeOval';
    else if (c.centre[1] < .08 || key === skinKey && h > .09 && h < .12 || isRabbit && h > .2 && c.centre[1] > 1) kind = 'oval';
    else if (c.positions.length === 36) kind = 'box';
    else if (c.sourceMaterial === 2 && h < .17 && w > .06 && d < .03) kind = 'flat';
    if (isExpedition && key === '154,108,62' && h > .15 && h < .25 && c.centre[1] > 1) kind = 'oval';
    const mat = material(c.colour, surfaceKind);
    const before = allParts().length;
    if (c === pack) {
      // The flap and pocket below complete the original pack's exact outer bounds.
      softBox(mat, [c.centre[0], c.centre[1], c.centre[2] + .003], [w, h, d - .006], .016, 2);
    } else if (isExpedition && key === '154,108,62' && h < .06 && c.centre[1] > 1) softDisc(mat, c);
    else shapePart(c, mat, kind);
    const made = allParts().slice(before);
    for (const p of made) { p.sourceId = c.id; p.sourceKind = kind; }
    const b = boundsOf(made.flatMap(p => p.positions));
    // A pack is a composite (body, flap, pocket); all other body parts are exact.
    if (c !== pack && c.size.some((v, k) => Math.abs((b.max[k] - b.min[k]) / v - 1) > .001)) throw Error('Part bounds changed: ' + c.id);
  }

  // The ivory eye sockets reach the new smooth head, with original pupil positions intact.
  for (const eye of matching(skinKey, c => c.size[0] > .03 && c.size[0] < .04 && c.centre[1] > .78)) {
    const at = surface(head, eye.centre[0], eye.centre[1], -.001);
    const front = eye.max[2] - .003, back = Math.min(at[2], eye.min[2]);
    oval(ivory, [eye.centre[0], eye.centre[1], (back + front) / 2], [eye.size[0] * .86, eye.size[1] * .88, front - back], 12, 6, true);
  }
  const glint = material(PALETTE.ivory.map(v => v / 255));
  for (const pupil of matching('25,38,50', c => c.size[0] < .025 && c.centre[1] > .8)) {
    oval(glint, [pupil.centre[0] - .003, pupil.centre[1] + .007, pupil.max[2] - .0003], [.005, .007, .0005], 8, 4, true);
  }

  // Fine toe stitching and a moulded sole line follow each ORIGINAL small shoe.
  for (const foot of cs.filter(c => c.centre[1] < .08)) {
    ring(blue, foot, foot.min[1] + foot.size[1] * .28, .0014, 1.004, 20);
    const y = foot.centre[1] + foot.size[1] * .2;
    surfaceLine(blue, foot, [foot.centre[0] - foot.size[0] * .27, y], [foot.centre[0] + foot.size[0] * .27, y], .0012);
    for (let i = -1; i <= 1; i++) {
      const p = surface(foot, foot.centre[0] + i * .012, y, .002);
      tube(ink, [[p[0], p[1] - .003, p[2]], [p[0], p[1] + .003, p[2]]], .0008, 4);
    }
  }

  if (isBook) {
    const covers = matching(bodyKey, c => c.size[1] > .4 && c.centre[1] < .6);
    const pages = matching(skinKey, c => c.size[1] > .35 && c.centre[1] < .6);
    const wings = matching(skinKey, c => c.size[0] > .3 && c.size[1] < .3);
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i], z = p.max[2] + .001;
      patch(paperPrint, [p.centre[0], p.centre[1], z], [p.size[0] * .86, p.size[1] * .91], activity ? 0 : i);
      patch(paperPrint, [p.centre[0], p.centre[1], p.min[2] - .001], [p.size[0] * .8, p.size[1] * .82], i + 3, '-z');
      // Page edges are layered, never moved from the original ivory faces.
      for (const sy of [-1, 1]) for (let j = 0; j < 3; j++) {
        const y = p.centre[1] + sy * (p.size[1] / 2 - .006 - j * .003);
        tube(ivory, [[p.min[0] + .012, y, z], [p.max[0] - .012, y, z]], .00065, 4);
      }
      const x = p.max[0] - .025;
      softBox(bodyMat, [x, p.max[1] - .07, z + .0002], [.012, .085, .002], .0008);
    }
    for (const p of wings) {
      const z = p.max[2] + .0007;
      for (const sy of [-1, 1]) tube(thread, [[p.min[0] + .014, p.centre[1] + sy * .123, z], [p.max[0] - .014, p.centre[1] + sy * .123, z]], .0009);
      patch(paperPrint, [p.centre[0], p.max[1] - .026, z + .0002], [.15, .035], 2);
      patch(paperPrint, [p.centre[0], p.centre[1], p.min[2] - .001], [.13, .1], 3, '-z');
      patch(paperPrint, [p.max[0] - .033, p.min[1] + .025, z + .0002], [.025, .025], p.centre[0] < 0 ? 13 : 14);
      // Stitched wing attachment through the same original hinge position.
      const x = p.centre[0] - Math.sign(p.centre[0]) * .135;
      for (const y of [p.centre[1] - .075, p.centre[1] + .075]) oval(blue, [x, y, z], [.009, .009, .003], 8, 4, true);
    }
    for (const c of covers) {
      const z = c.min[2] - .0007;
      tube(seam, [[c.min[0] + .014, c.min[1] + .018, z], [c.min[0] + .014, c.max[1] - .018, z], [c.max[0] - .014, c.max[1] - .018, z], [c.max[0] - .014, c.min[1] + .018, z]], .0011);
      patch(garmentPrint, [c.centre[0], c.centre[1] + .055, z - .0002], [c.size[0] * .7, .14], 11, '-z');
      patch(garmentPrint, [c.centre[0], c.min[1] + .05, z - .0002], [c.size[0] * .7, .04], 12, '-z');
    }
    if (!activity) tube(seam, [[0, .245, -.097], [0, .69, -.097]], .0022);
  }

  if (!isBook) {
    // Garment seams hug the exact smooth torso and leave the slim limbs unobscured.
    for (const back of [false, true]) {
      const y = body.min[1] + .1;
      surfaceLine(seam, body, [body.centre[0] - .13, y], [body.centre[0] + .13, y], .0013, back);
      if (!pack || !back) surfaceLine(seam, body, [body.centre[0], body.min[1] + .09], [body.centre[0], body.max[1] - .07], .0011, back);
    }
    const neckY = isExpedition ? .678 : .665;
    surfaceLine(seam, body, [body.centre[0] - .12, neckY], [body.centre[0] + .12, neckY], .0015);
    // Little stitches along the lower hem, projected onto the cloth instead of floating.
    for (let i = -3; i <= 3; i++) {
      const x = body.centre[0] + i * .026, y = body.min[1] + .108;
      surfaceLine(thread, body, [x - .003, y - .002], [x + .003, y + .002], .0007, false, 2);
    }
  }

  if (pack) {
    const packMat = own(colourKey(pack.colour), 1, 'fabric');
    const packSeam = own(colourKey(pack.colour), .72, 'fabric');
    const x = pack.centre[0], y = pack.centre[1], z = pack.min[2];
    // Rounded flap, gusseted pocket, two fasteners, zipper pull, edge stitching, and a tiny badge.
    softBox(packMat, [x, pack.max[1] - .048, z + .005], [pack.size[0] - .018, .086, .01], .004);
    softBox(packMat, [x, pack.min[1] + .075, z + .004], [pack.size[0] - .05, .105, .008], .003);
    for (const sx of [-1, 1]) {
      const xx = x + sx * (pack.size[0] / 2 - .045);
      softBox(packSeam, [xx, y + .012, z + .001], [.019, .052, .002], .0008);
      oval(ivory, [xx, y + .006, z - .0004], [.009, .009, .002], 8, 4, true);
    }
    tube(packSeam, [[x - .087, y - .035, z - .0006], [x + .087, y - .035, z - .0006]], .0013);
    tube(blue, [[x + .065, y - .034, z - .001], [x + .071, y - .05, z - .001], [x + .059, y - .052, z - .001]], .0014);
    const packPrint = material(pack.colour, 'label');
    patch(packPrint, [x, pack.max[1] - .047, z - .0008], [.09, .055], isExpedition ? 7 : 12, '-z');
    for (const sx of [-1, 1]) tube(packSeam, [[x + sx * (pack.size[0] / 2 - .017), pack.min[1] + .025, z + .001], [x + sx * (pack.size[0] / 2 - .017), pack.max[1] - .025, z + .001]], .001);
  }

  if (isExpedition) {
    const tan = own('154,108,62', 1, 'fabric'), tanSeam = own('154,108,62', .76, 'fabric');
    const crown = find('154,108,62', c => c.centre[1] > 1 && c.size[1] > .15);
    const brim = find('154,108,62', c => c.size[1] < .06 && c.centre[1] > 1);
    // A bound brim and a curved narrow band keep the original warm tan hat.
    // The source disc has a polygonal rim. Its ring sits just inside that existing rim.
    tube(tanSeam, Array.from({ length: 33 }, (_, i) => {
      const a = i / 32 * TAU; return [brim.centre[0] + brim.size[0] * .486 * Math.cos(a), brim.max[1] - .003, brim.centre[2] + brim.size[2] * .486 * Math.sin(a)];
    }), .0018);
    ring(tanSeam, crown, 1.071, .004, 1.002, 28);
    ring(tanSeam, crown, 1.092, .0012, 1.004, 28);
    for (const sx of [-1, 1]) {
      const p = surface(crown, crown.centre[0] + sx * .12, 1.105, .001);
      oval(tanSeam, p, [.012, .005, .0018], 8, 4, true);
    }
    const hatAt = surface(crown, crown.centre[0], 1.078, .002);
    patch(material(find('154,108,62').colour, 'label'), hatAt, [.031, .031], 9);
    if (!activity) {
      const star = find('154,108,62', c => c.centre[1] < .6 && c.centre[2] > .2);
      // The same star becomes a neatly stitched applique, with a central embroidered knot.
      oval(tan, [star.centre[0], star.centre[1] + .003, star.max[2] - .0003], [.014, .014, .0015], 8, 4, true);
      const lower = surface(body, body.centre[0], .315, .0015);
      patch(garmentPrint, lower, [.09, .032], 10);
    } else {
      const board = find(skinKey, c => c.size[0] > .2 && c.size[1] < .25 && c.centre[0] < -.2);
      patch(paperPrint, [board.centre[0], board.max[1] - .023, board.max[2] + .001], [.17, .027], 4);
      for (const side of [-1, 1]) oval(blue, [board.centre[0] + side * .096, board.min[1] + .018, board.max[2] + .001], [.006, .006, .002], 8, 4, true);
      const staff = find('154,108,62', c => c.size[1] > .6);
      // Wrapped grip and ferrule follow the staff's slant by using its original end centres.
      const axis = staff.positions.reduce((a, p) => p[1] > a[1] ? p : a, staff.positions[0]);
      const bottom = staff.positions.reduce((a, p) => p[1] < a[1] ? p : a, staff.positions[0]);
      for (const t of [.05, .85, .89, .93]) {
        const cy = bottom[1] + (axis[1] - bottom[1]) * t;
        const cx = bottom[0] + (axis[0] - bottom[0]) * t, cz = bottom[2] + (axis[2] - bottom[2]) * t;
        tube(own('154,108,62', .75, 'wood'), Array.from({ length: 13 }, (_, i) => {
          const a = i / 12 * TAU; return [cx + .013 * Math.cos(a), cy, cz + .013 * Math.sin(a)];
        }), .0013);
      }
    }
    // Quiet panel seams on the same original head and tunic, mostly visible from behind.
    surfaceLine(ivory, head, [head.centre[0], .7], [head.centre[0], 1.02], .0008, true);
  }

  if (isRabbit) {
    for (const ear of matching(bodyKey, c => c.size[1] > .2 && c.centre[1] > 1)) {
      const x = ear.centre[0];
      surfaceLine(thread, ear, [x, ear.min[1] + .035], [x, ear.max[1] - .035], .0012);
      for (const side of [-1, 1]) surfaceLine(seam, ear, [x + side * .018, ear.min[1] + .055], [x + side * .018, ear.max[1] - .055], .0007);
      surfaceLine(thread, ear, [x, ear.min[1] + .05], [x, ear.max[1] - .05], .0008, true);
    }
    const board = find(skinKey, c => c.size[0] > .2 && c.size[1] > .15 && c.size[1] < .25 && c.centre[2] > .23);
    patch(paperPrint, [board.centre[0], board.max[1] - .026, board.max[2] + .001], [board.size[0] * .83, .028], activity ? 5 : 6);
    for (const sx of [-1, 1]) oval(blue, [board.centre[0] + sx * board.size[0] * .43, board.min[1] + .019, board.max[2] + .001], [.007, .007, .002], 8, 4, true);
    if (!activity) patch(paperPrint, [board.centre[0], board.min[1] + .045, board.max[2] + .001], [.13, .035], 10);
    // Handheld-board corner protectors, kept within the original board outline.
    for (const sx of [-1, 1]) tube(blue, [[board.centre[0] + sx * (board.size[0] / 2 - .012), board.min[1] + .03, board.max[2] + .0007], [board.centre[0] + sx * (board.size[0] / 2 - .012), board.min[1] + .012, board.max[2] + .0007], [board.centre[0] + sx * (board.size[0] / 2 - .03), board.min[1] + .012, board.max[2] + .0007]], .0011);
    // A small cloth name tab under the held item, plus a rear head seam.
    patch(garmentPrint, surface(body, 0, .33, .0015), [.105, .03], 12);
    surfaceLine(ivory, head, [0, .65], [0, 1.02], .0008, true);
  }

  if (!isBook) for (const side of [-1, 1]) {
    const x = body.centre[0] + side * body.size[0] * .27;
    surfaceLine(seam, body, [x, body.min[1] + .15], [x, body.max[1] - .12], .001, true);
  }

  fitCatalog(row);
  return { materials, textures, bake: { strength: .19, far: .035 } };
}

// The local fishing-life and immigration museums: keep each source building's
// silhouette, original hipped roof/canopy, and roof lantern/vestibule intact.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, roofTexture, woodTexture, brickTexture, drawing } from '../../style.mjs';
import { readGlb, pieces, center, dimensions, ORIGINALS } from './_bundle-bld112-source.mjs';

const linear = c => [...c.map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }), 1];
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const close = (a, b, eps = .002) => Math.abs(a - b) < eps;
const soft = { seg: 1, res: 12 };
const tube = { seg: 8, res: 20 };

const LOOKS = {
  'bld-cct-l02-09-a-v1': { wall: [239, 220, 166], trim: [250, 240, 211], roof: [86, 123, 130], door: [47, 105, 102], accent: [45, 104, 104], kind: 0, art: 0 },
  'bld-cct-l02-09-b-v1': { wall: [170, 218, 195], trim: [243, 239, 215], roof: [178, 112, 82], door: [43, 88, 111], accent: [43, 88, 111], kind: 0, art: 1 },
  'bld-cct-l02-10-a-v1': { wall: [236, 191, 164], trim: [250, 240, 215], roof: [77, 118, 143], door: [80, 98, 132], accent: [80, 98, 132], kind: 1, art: 2 },
  'bld-cct-l02-10-b-v1': { wall: [177, 212, 187], trim: [246, 235, 209], roof: [126, 91, 81], door: [44, 99, 103], accent: [44, 99, 103], kind: 1, art: 3 },
};

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const text = (x, y, size, value, color = P.charcoal, weight = 'normal') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${hex(color)}" font-weight="${weight}">${value}</text>`;

let cachedTextures;
async function sharedTextures() {
  if (cachedTextures) return cachedTextures;
  const signs = [
    ['어촌생활박물관', '바다와 마을의 오래된 기억', P.teal, '바다 이야기'],
    ['어촌생활박물관', '어부의 하루와 포구의 풍경', P.clay, '포구의 기록'],
    ['이민사박물관', '새로운 삶을 찾아 떠난 사람들', P.navy, '이주의 역사'],
    ['이민사박물관', '여러 세대가 이어 온 삶의 기록', P.clay, '함께 만든 고향'],
  ];
  const logo = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    ${signs.map(([name, sub, c, tag], i) => {
      const y = i * 64;
      return `<g transform="translate(0 ${y})"><rect width="512" height="64" fill="${hex(c)}"/><rect x="5" y="5" width="502" height="54" rx="6" fill="none" stroke="${hex(P.ivory)}" stroke-width="3"/><circle cx="38" cy="32" r="17" fill="${hex(P.butter)}"/><path d="M19 37Q38 17 57 37M22 43H54" fill="none" stroke="${hex(P.ivory)}" stroke-width="3"/>${text(275, 31, 29, name, P.ivory, 'bold')}${text(275, 50, 13, sub, P.butter)}<rect x="421" y="13" width="74" height="38" rx="6" fill="${hex(P.ivory)}"/>${text(458, 38, 16, tag, c, 'bold')}</g>`;
    }).join('')}
    </svg>`, 512, 256);
  const art = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${hex(P.ivory)}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <g transform="translate(0 0)"><rect x="5" y="5" width="118" height="118" rx="5" fill="${hex(P.sky)}"/><circle cx="95" cy="27" r="12" fill="${hex(P.butter)}"/><path d="M15 78Q47 57 75 78T120 76V108H15Z" fill="${hex(P.teal)}"/><path d="M24 75L48 45L77 75ZM43 75V91M83 74Q98 59 112 73" fill="${hex(P.clay)}" stroke="${hex(P.navy)}" stroke-width="3"/>${text(64, 116, 12, '포구의 풍경', P.navy, 'bold')}</g>
      <g transform="translate(128 0)"><rect x="5" y="5" width="118" height="118" rx="5" fill="${hex(P.butter)}"/><path d="M25 47H103L92 86Q86 104 64 104Q42 104 36 86Z" fill="${hex(P.clay)}" stroke="${hex(P.navy)}" stroke-width="3"/><path d="M31 51H98M38 75H91M43 87H86" stroke="${hex(P.cream)}" stroke-width="4"/>${text(64, 116, 12, '바닷가 생활유물', P.navy, 'bold')}</g>
      <g transform="translate(0 128)"><rect x="5" y="5" width="118" height="118" rx="5" fill="${hex(P.peach)}"/><rect x="25" y="34" width="78" height="57" rx="3" fill="${hex(P.navy)}"/><rect x="33" y="41" width="62" height="38" fill="${hex(P.sky)}"/><path d="M39 73L53 57L66 69L78 52L91 73Z" fill="${hex(P.sage)}"/><circle cx="83" cy="49" r="6" fill="${hex(P.butter)}"/>${text(64, 111, 12, '가족의 옛 사진', P.navy, 'bold')}</g>
      <g transform="translate(128 128)"><rect x="5" y="5" width="118" height="118" rx="5" fill="${hex(P.mint)}"/><path d="M25 43H102V96H25Z" fill="${hex(P.clay)}" stroke="${hex(P.navy)}" stroke-width="3"/><path d="M37 43V32H90V43M37 57H89M37 74H89M37 87H75" fill="none" stroke="${hex(P.ivory)}" stroke-width="4"/><circle cx="63" cy="103" r="7" fill="${hex(P.brass)}"/>${text(64, 117, 11, '이민자의 편지와 짐', P.navy, 'bold')}</g>
    </g></svg>`, 256, 256);
  cachedTextures = [
    await roofTexture(mix(P.navy, P.teal, .25), { size: 128, rows: 8, seed: 112 }),
    await woodTexture('oak', { size: 128, seed: 112, marks: false }),
    await brickTexture(P.sand, { size: 128, rows: 6, mortar: P.cream, seed: 112 }),
    logo, art,
  ];
  return cachedTextures;
}

function atlas(m, rect, x, y, z, w, h, facing = '+z', size = [512, 256]) {
  const p = decal(m, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / size[0], (v + rh) / size[1], (u + rw) / size[0], (v + rh) / size[1],
    (u + rw) / size[0], v / size[1], u / size[0], v / size[1]];
  return p;
}

function face(facing, at, draw) {
  const start = allParts().length, angle = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  draw();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: at });
}

function importSource(row, mats, look) {
  const src = pieces(readGlb(`${ORIGINALS}/${row.short}.glb`));
  let wall = null;
  const sourceRoof = [];
  for (const p of src) {
    const c = p.sourceColor, size = dimensions(p), at = center(p), r = c[0];
    if (Math.abs(r - .86316) < .004 && size[0] > 5 && size[1] > 2) { p.material = mats.wall; wall ||= p; }
    else if (Math.abs(r - .57758) < .004) p.material = mats.stone;
    else if (Math.abs(r - .94731) < .004) p.material = mats.trim;
    else if (Math.abs(r - .12214) < .004 || Math.abs(r - .11786) < .004) { p.material = mats.roof; sourceRoof.push(p); }
    else if (Math.abs(r - .34670) < .004) p.material = mats.glass;
    else if (Math.abs(r - .13843) < .004) p.material = mats.door;
    else if (Math.abs(r - .61721) < .004) p.material = mats.wood;
    else if (Math.abs(r - .65837) < .004) p.material = mats.brass;
    else p.material = mats.trim;
    for (let i = 0; i < p.positions.length; i += 3) {
      const nx = p.normals[i], ny = p.normals[i + 1];
      p.uvs[i / 3 * 2] = (Math.abs(ny) > .5 ? p.positions[i] : Math.abs(nx) > .5 ? p.positions[i + 2] : p.positions[i]) / 1.5;
      p.uvs[i / 3 * 2 + 1] = (Math.abs(ny) > .5 ? p.positions[i + 2] : p.positions[i + 1]) / 1.5;
    }
    p.box = { min: p.box.min.slice(), max: p.box.max.slice() };
    allParts().push(p);
  }
  if (!wall) throw Error(`Museum wall missing: ${row.short}`);
  return { src, wall, sourceRoof };
}

function moveFrontDoor(parts, row, wall, mats) {
  const doors = parts.filter(p => p.material === mats.door && dimensions(p)[1] > 1.05 && dimensions(p)[0] < 1.2 && Math.abs(center(p)[1] - .9) < .3);
  if (!doors.length) return null;
  const door = doors.reduce((best, p) => Math.abs(center(p)[2] - row.entrance.z) < Math.abs(center(best)[2] - row.entrance.z) ? p : best);
  const at = center(door), target = Math.min(row.entrance.z, row.d / 2 - .007), shift = target - door.box.max[2];
  if (Math.abs(shift) > .12) {
    for (const p of parts) {
      const c = center(p), col = p.sourceColor?.[0];
      const nearbyTrim = Math.abs(c[0] - at[0]) < .52 && Math.abs(c[1] - at[1]) < .33 && Math.abs(c[2] - at[2]) < .15 &&
        (Math.abs(col - .61721) < .004 || Math.abs(col - .65837) < .004);
      const nearbyStep = Math.abs(col - .57758) < .004 && dimensions(p)[0] > .7 && dimensions(p)[1] < .13 &&
        Math.abs(c[0] - at[0]) < .5 && Math.abs(c[2] - at[2]) < .24;
      if (p === door || nearbyTrim || nearbyStep) {
        for (let i = 2; i < p.positions.length; i += 3) p.positions[i] += shift;
        p.box.min[2] += shift; p.box.max[2] += shift;
      }
    }
  }
  return { x: row.entrance.x, plane: target, y: at[1], original: at[2], shift };
}

function placedWindow(m, side, wallAt, u, y, w, h, variant) {
  const front = side === '+z' ? wallAt + .006 : side === '-z' ? wallAt - .006 : side === '+x' ? wallAt + .006 : wallAt - .006;
  const orient = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[side];
  const start = allParts().length;
  box(m.glass, u, y, front, w - .14, h - .14, .016);
  box(m.recess, u, y, front - (side === '-z' ? -.018 : .018), w - .08, h - .08, .012);
  for (const s of [-1, 1]) {
    box(m.trim, u + s * (w / 2 - .035), y, front + .028, .07, h + .02, .06);
    box(m.trim, u, y + s * (h / 2 - .035), front + .028, w, .07, .06);
  }
  box(m.trim, u, y - .035, front + .035, w - .15, .032, .026);
  box(m.stone, u, y - h / 2 - .06, front + .04, w + .13, .075, .15);
  // A simple sill display, set toward the wall side of the opaque pane.
  box(variant % 2 ? m.curtain : m.wood, u - w * .31, y + .015, front - .012, .12, h - .22, .012);
  for (let i = 0; i < 3; i++) box([m.artifact, m.brass, m.wood][(i + variant) % 3], u + (i - 1) * .11, y - .22, front - .01, .07, .13 + (i % 2) * .06, .012);
  for (const p of allParts().slice(start)) transform(p, { rotY: orient, about: [u, y, front] });
  // Rotation about the face origin leaves the sill and muntins square to it.
}

function addDoor(m, door, row, type) {
  const x = door?.x ?? row.entrance.x, plane = door?.plane ?? Math.min(row.entrance.z, row.d / 2 - .007), w = .92, h = 2.04;
  // This compact face dresses the source door in place (or fills the supplied
  // front entrance when its source panel was set back behind the portico).
  const f = plane - .055;
  box(m.trim, x, 1.05, f - .026, w + .16, h + .12, .065);
  box(m.door, x, 1.04, f + .005, w, h, .026);
  box(m.glass, x, 1.60, f + .022, .64, .66, .012);
  for (const sx of [-1, 1]) box(m.trim, x + sx * .34, 1.60, f + .032, .035, .66, .018);
  box(m.trim, x, 1.60, f + .033, .62, .028, .018);
  box(m.wood, x, .53, f + .024, .68, .67, .018);
  box(m.brass, x + .28, 1.04, f + .039, .035, .17, .028);
  box(m.brass, x, 1.27, f + .036, .58, .035, .028);
  for (const y of [.36, 1.90]) box(m.brass, x, y, f + .025, .68, .025, .022);
  // Two short landing treads fit within the registered footprint.
  box(m.stone, x, .105, plane - .105, 1.20, .17, .20);
  box(m.stone, x, .045, plane - .245, 1.30, .09, .20);
  box(m.mat, x, .196, plane - .11, .74, .012, .13);
  box(m.trim, x - .66, 1.88, f - .005, .13, .07, .07);
  box(m.light, x - .66, 1.87, f + .035, .09, .12, .035);
  box(m.accent, x + .72, 2.0, f - .005, .32, .22, .045);
  atlas(m.sign, [type * 128, 216, 128, 40], x + .72, 2.0, f + .021, .28, .16);
}

function signboard(m, row, kind, front, y = 3.0, w = 2.82) {
  const z = Math.min(row.d / 2 - .014, front + .86);
  box(m.brass, 0, y, z - .04, w + .12, .43, .07);
  box(m.accent, 0, y, z - .03, w, .37, .035);
  atlas(m.sign, [0, kind * 64, 512, 64], 0, y, z - .008, w - .06, .31);
  for (const x of [-w * .36, w * .36]) {
    box(m.brass, x, y + .26, z - .03, .035, .12, .08);
    box(m.light, x, y + .32, z - .004, .11, .035, .04);
  }
}

function porchLife(m, row, kind, artIndex, front, wallBack, variant) {
  // Timber-backed museum panels and artifact plinths sit beneath the original
  // open portico rather than closing the original facade.
  for (const [i, x] of [-2.32, 2.32].entries()) {
    const z = Math.min(row.d / 2 - .13, front + .17);
    box(m.brick, x, .46, z, .66, .84, .34);
    box(m.stone, x, .90, z, .78, .06, .42);
    box(m.wood, x, 1.54, wallBack + .11, .83, 1.17, .06);
    box(m.trim, x, 1.54, wallBack + .15, .73, 1.07, .02);
    atlas(m.art, [i * 128, (artIndex % 2) * 128, 128, 128], x, 1.54, wallBack + .164, .69, 1.01, '+z', [256, 256]);
    box(m.brass, x, 2.18, wallBack + .13, .52, .045, .04);
    cylinder(m.artifact, x, 1.18, z, .17, .52, { seg: 10, res: 8 });
    cylinder(m.brass, x, 1.46, z, .12, .04, { seg: 10, res: 8 });
    box(m.accent, x, 1.70, z + .18, .58, .20, .035);
    atlas(m.art, [i * 128, (artIndex % 2) * 128, 128, 128], x, 1.70, z + .201, .52, .15, '+z', [256, 256]);
  }
  // Slatted bench, recycling bin and small planters flank the visitor route.
  const bx = -1.05, bz = Math.min(row.d / 2 - .36, front + .42);
  for (const x of [bx - .42, bx + .42]) {
    box(m.metal, x, .21, bz, .055, .42, .30);
    box(m.metal, x, .53, bz - .11, .045, .40, .055);
  }
  for (let i = 0; i < 3; i++) box(m.wood, bx, .43, bz - .12 + i * .12, 1.12, .055, .09);
  for (const y of [.57, .72]) box(m.wood, bx, y, bz - .13, 1.12, .09, .04);
  const binX = 1.22, binZ = Math.min(row.d / 2 - .27, front + .32);
  roundedBox(m.accent, binX, .29, binZ, .34, .58, .34, .024, soft);
  box(m.metal, binX, .60, binZ, .38, .045, .38);
  box(m.brass, binX, .36, binZ + .177, .20, .13, .018);
  atlas(m.sign, [kind * 128, 216, 128, 40], binX, .36, binZ + .188, .18, .10);
  for (const [i, x] of [-3.55, 3.55].entries()) {
    const z = Math.min(row.d / 2 - .23, front + .34), scale = .82;
    cylinder(i ? m.potB : m.potA, x, .14, z, .17, .28, { seg: 8, res: 10 });
    cylinder(m.soil, x, .285, z, .14, .014, { seg: 8, res: 10 });
    cylinder(m.leaf, x, .53, z, .025, .46, { seg: 6, res: 10 });
    for (const [dx, dy, dz] of [[-.11, .44, 0], [.10, .52, .03], [0, .68, -.03]]) {
      roundedBox(m.leaf, x + dx, dy, z + dz, .23, .18, .20, .05, soft);
      cylinder(i ? m.flower2 : m.flower, x + dx, dy + .12, z + dz, .045, .035, { seg: 7, res: 10 });
    }
    void scale;
  }
}

function serviceDetails(m, row, wall, variant) {
  const b = wall.box, sideX = b.max[0], midZ = (b.min[2] + b.max[2]) / 2;
  // Two framed side windows with clear original-color panes and exhibit items.
  for (const [i, z] of [midZ - 1.25, midZ + 1.25].entries()) placedWindow(m, '+x', sideX, z, 1.55, .92, 1.16, variant + i);
  placedWindow(m, '-x', b.min[0], midZ, 1.55, .94, 1.18, variant);
  // A real service door at the rear: casing, leaf, upper lite, latch and sill.
  const rear = b.min[2] - .006;
  box(m.trim, 0, 1.08, rear - .025, 1.06, 2.16, .07);
  box(m.door, 0, 1.08, rear - .066, .86, 1.94, .025);
  box(m.glass, 0, 1.62, rear - .084, .55, .55, .012);
  box(m.wood, 0, .52, rear - .085, .66, .78, .018);
  box(m.brass, .28, 1.03, rear - .096, .035, .18, .026);
  box(m.stone, 0, .075, rear - .16, 1.14, .15, .24);
  box(m.stone, 0, .04, rear - .29, 1.2, .08, .20);
  // AC cabinet, fan hub, slatted grille, brackets and condensate line on the
  // side wall; the casing touches the rendered wall, no floating hardware.
  const x = sideX + .01, z = midZ - .75;
  roundedBox(m.trim, x, 2.52, z, .22, .72, .88, .035, soft);
  cylinder(m.metal, x + .13, 2.52, z, .23, .022, { axis: 'x', seg: 10, res: 8 });
  cylinder(m.steel, x + .15, 2.52, z, .17, .018, { axis: 'x', seg: 10, res: 8 });
  for (const dy of [-.13, -.06, .06, .13]) box(m.trim, x + .17, 2.52 + dy, z, .022, .018, .51);
  for (const zz of [-.3, -.1, .1, .3]) box(m.steel, x + .17, 2.52, z + zz, .02, .38, .016);
  for (const y of [2.2, 2.82]) box(m.metal, x + .04, y, z, .28, .055, .98);
  cylinder(m.trim, x + .06, 1.15, z + .47, .023, 1.05, { seg: 7, res: 10 });
  // Downpipe with wall collars and bent shoes at the roof corners.
  for (const sign of [-1, 1]) {
    const px = sign * (sideX - .11), pz = b.min[2] + .08;
    cylinder(m.drain, px, (row.h - .12) / 2, pz, .035, row.h - .20, { seg: 8, res: 10 });
    for (const y of [.38, 1.65, row.h - .42]) box(m.metal, px, y, pz + .04, .10, .035, .085);
  }
  // A narrow roof vent sits on the upper roof plane, below the original ridge.
  if (row.short.endsWith('-b-v1')) {
    const vx = Math.min(row.w / 2 - .55, 3.0), vz = b.min[2] + .75, vy = 3.84;
    box(m.roofEdge, vx, vy, vz, .42, .07, .40);
    cylinder(m.metal, vx, vy + .16, vz, .105, .25, { seg: 8, res: 10 });
    box(m.roofEdge, vx, vy + .30, vz, .30, .035, .28);
  }
}

export default async function make(row) {
  const look = LOOKS[row.short];
  if (!look) throw Error(`No bld112 look for ${row.short}`);
  const materials = [], M = {};
  const add = (key, name, color, texture = undefined) => {
    M[key] = materials.length;
    materials.push({ name, ...(color ? { color: linear(color) } : {}), ...(texture === undefined ? {} : { texture }) });
  };
  add('wall', 'Pastel museum plaster', look.wall);
  add('trim', 'Warm ivory trim', look.trim);
  add('stone', 'Sandstone plinth and sills', P.sand);
  add('glass', 'Original clean flat jade glass', [.3467040658, .6239603758, .5583403707]);
  add('roof', 'Original roof form with soft tile texture', look.roof, 0);
  add('roofEdge', 'Roof edge', mix(look.roof, P.charcoal, .18));
  add('wood', 'Museum woodwork', null, 1);
  add('accent', 'Marine/immigration deep accent', look.accent);
  add('brass', 'Brass and warm signage', P.brass);
  add('metal', 'Weathered visitor metal', P.warmGrey);
  add('recess', 'Recess', mix(look.wall, P.charcoal, .16));
  add('door', 'Door leaf', look.door);
  add('artifact', 'Museum display wood', null, 1);
  add('brick', 'Museum brick plinth', null, 2);
  add('artifactBase', 'Fisher or travel artifact', look.kind ? P.clay : P.teal);
  add('potA', 'Clay planter', P.clay); add('potB', 'Sage planter', P.sage);
  add('leaf', 'Soft green leaves', mix(P.sage, P.teal, .34));
  add('flower', 'Butter flowers', P.butter); add('flower2', 'Blush flowers', P.blush);
  add('light', 'Warm door light', P.butter);
  add('mat', 'Entry mat', mix(P.teal, P.charcoal, .22));
  add('drain', 'Downpipe enamel', mix(P.navy, P.steel, .35));
  add('steel', 'Fan and grille metal', P.steel);
  add('curtain', 'Linen display curtain', P.cream);
  add('sign', 'Museum Korean sign atlas', null, 3); add('art', 'Exhibit illustrations', null, 4);
  const body = importSource(row, M, look), variant = /-b-v1$/.test(row.short) ? 1 : 0;
  const frontWallZ = body.wall.box.max[2], backWallZ = body.wall.box.min[2];
  const door = moveFrontDoor(body.src, row, body.wall, M);
  const frontForStreet = door?.plane ?? frontWallZ;
  signboard(M, row, look.kind * 2 + variant, frontWallZ, 3.04, row.short.endsWith('-b-v1') ? 2.5 : 2.82);
  addDoor(M, door, row, look.kind * 2 + variant);
  porchLife(M, row, look.kind * 2 + variant, look.art, frontForStreet, frontWallZ, variant);
  serviceDetails(M, row, body.wall, variant);
  return { materials, textures: await sharedTextures(), bake: { strength: .15 } };
}

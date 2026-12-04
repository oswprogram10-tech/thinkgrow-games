// The local fishing-life and immigration museums: keep each source building's
// silhouette, original hipped roof/canopy, and roof lantern/vestibule intact.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, roofTexture, woodTexture, brickTexture, drawing } from '../../style.mjs';
import { readGlb, pieces, center, dimensions, bounds, ORIGINALS } from './_bundle-bld112-source.mjs';

const linear = c => [...c.map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }), 1];
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const soft = { seg: 1, res: 12 };

const LOOKS = {
  'bld-cct-l02-09-a-v1': { wall: P.butter, trim: P.ivory, roof: mix(P.navy, P.teal, .48), door: mix(P.teal, P.charcoal, .28), accent: mix(P.teal, P.navy, .45), kind: 0, art: 0 },
  'bld-cct-l02-09-b-v1': { wall: P.mint, trim: P.cream, roof: P.clay, door: P.navy, accent: P.navy, kind: 0, art: 1 },
  'bld-cct-l02-10-a-v1': { wall: P.peach, trim: P.ivory, roof: mix(P.navy, P.sky, .16), door: P.navy, accent: P.navy, kind: 1, art: 2 },
  'bld-cct-l02-10-b-v1': { wall: mix(P.sage, P.mint, .40), trim: P.cream, roof: mix(P.clay, P.charcoal, .18), door: mix(P.teal, P.navy, .5), accent: mix(P.teal, P.navy, .5), kind: 1, art: 3 },
};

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
      return `<g transform="translate(0 ${y})"><rect width="512" height="64" fill="${hex(c)}"/><rect x="5" y="5" width="502" height="54" rx="6" fill="none" stroke="${hex(P.ivory)}" stroke-width="3"/><circle cx="38" cy="32" r="17" fill="${hex(P.butter)}"/><path d="M19 37Q38 17 57 37M22 43H54" fill="none" stroke="${hex(P.ivory)}" stroke-width="3"/>${text(280, 32, 32, name, P.ivory, 'bold')}${text(280, 51, 13, sub, P.butter)}</g>`;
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
  const labels = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    ${signs.map((_, i) => `<g transform="translate(0 ${i * 64})"><rect width="128" height="64" fill="${hex(P.navy)}"/><rect x="3" y="3" width="122" height="58" rx="5" fill="none" stroke="${hex(P.ivory)}" stroke-width="2"/>${text(64, 23, 14, i < 2 ? '바닷길' : '고향길', P.ivory)}${text(64, 51, 25, `112-${i + 1}`, P.ivory, 'bold')}<rect x="128" width="128" height="64" fill="${hex(P.ivory)}"/>${text(192, 24, 19, '관람안내', P.navy, 'bold')}${text(192, 48, 14, '10:00 ~ 18:00', P.navy)}</g>`).join('')}
    </svg>`, 256, 256);
  cachedTextures = [
    await roofTexture(P.white, { size: 128, rows: 5, seed: 112 }),
    await woodTexture('oak', { size: 128, seed: 112, marks: false }),
    await brickTexture(P.sand, { size: 128, rows: 6, mortar: P.cream, seed: 112 }),
    logo, art, labels,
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
  const start = allParts().length, angle = typeof facing === 'number' ? facing : { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  draw();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: at });
}

function importSource(row, mats) {
  const src = pieces(readGlb(`${ORIGINALS}/${row.short}.glb`));
  // Catalog dimensions are rounded independently of the source float buffers.
  // Correct only that sub-millimetre difference, retaining every source form.
  const envelope = bounds(src.flatMap(p => p.positions));
  const targets = [row.w, row.h, row.d];
  for (const p of src) {
    for (let i = 0; i < p.positions.length; i++) {
      const axis = i % 3, size = envelope.max[axis] - envelope.min[axis];
      const origin = axis === 1 ? envelope.min[axis] : (envelope.min[axis] + envelope.max[axis]) / 2;
      p.positions[i] = (p.positions[i] - origin) * targets[axis] / size;
    }
    p.box = bounds(p.positions);
  }
  let wall = null;
  const sourceRoof = [];
  for (const p of src) {
    const c = p.sourceColor, size = dimensions(p), at = center(p), r = c[0];
    // Rebuild door leaves, handles and narrow timber strips together with the
    // registered entry. Keep the portico posts and every roof component intact.
    if (Math.abs(r - .57758) < .004 && size[0] < 1.5 && size[1] < .15 && at[1] < .2 && at[2] > 0) continue;
    if (Math.abs(r - .13843) < .004 && size[1] > 1.05) continue;
    if (Math.abs(r - .61721) < .004 && size[0] < .04 && size[1] > 1) continue;
    if (Math.abs(r - .65837) < .004 && at[1] < 1.1) continue;
    if (Math.abs(r - .86316) < .004 && size[0] > 5 && size[1] > 2) { p.material = mats.wall; wall ||= p; }
    else if (Math.abs(r - .57758) < .004) p.material = mats.stone;
    else if (Math.abs(r - .94731) < .004) p.material = mats.trim;
    else if (Math.abs(r - .12214) < .004 || Math.abs(r - .11786) < .004) {
      p.material = size[0] > 5 && size[2] > 4 && size[1] < .18 ? mats.flatRoof : size[1] <= .13 ? mats.roofEdge : mats.roof;
      sourceRoof.push(p);
    }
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

function placedWindow(m, side, wallAt, u, y, w, h, variant) {
  const normal = side === '+x' || side === '+z' ? 1 : -1;
  const xAxis = side.endsWith('x'), paneOffset = .014;
  const part = (mat, u0, y0, offset, du, dy, depth) => xAxis
    ? box(mat, wallAt + normal * offset, y0, u0, depth, dy, du)
    : box(mat, u0, y0, wallAt + normal * offset, du, dy, depth);
  part(m.recess, u, y, .003, w - .08, h - .08, .012);
  part(m.glass, u, y, paneOffset, w - .14, h - .14, .016);
  for (const s of [-1, 1]) {
    part(m.trim, u + s * (w / 2 - .035), y, .05, .07, h + .02, .065);
    part(m.trim, u, y + s * (h / 2 - .035), .05, w, .07, .065);
  }
  part(m.trim, u, y - .035, .054, w - .15, .032, .026);
  part(m.stone, u, y - h / 2 - .06, .055, w + .13, .075, .15);
  // Thin interior silhouettes read as exhibit material behind the flat pane.
  part(m.curtain, u - w * .31, y + .015, .027, .12, h - .22, .008);
  for (let i = 0; i < 3; i++) part([m.artifact, m.brass, m.accent][(i + variant) % 3], u + (i - 1) * .11, y - .22, .027, .07, .13 + (i % 2) * .06, .008);
  part(m.wood, u, y - .32, .027, w - .25, .035, .012);
}

function addDoor(m, row, wall, type, src) {
  // The A markers lie 175 mm past their catalog envelope. Keep the entry on
  // that same centerline, at the footprint edge; all door hardware fits inside.
  const x = row.entrance.x, plane = Math.min(row.entrance.z, row.d / 2 - .034);
  const w = type === 1 ? .9 : .72, h = 1.94, y = 1.16;
  const f = plane - .026, back = wall.box.max[2];
  for (const sx of [-1, 1]) box(m.trim, x + sx * (w / 2 + .026), y, f - .024, .052, h + .1, .075);
  box(m.trim, x, y + h / 2 + .026, f - .024, w + .104, .052, .075);
  box(m.door, x, y, f - .016, w, h, .032);
  box(m.glass, x, 1.67, f + .008, w - .12, .68, .016);
  for (const sx of [-1, 1]) box(m.trim, x + sx * (w / 2 - .06), 1.67, f + .022, .028, .72, .018);
  for (const yy of [1.32, 2.02]) box(m.trim, x, yy, f + .022, w - .10, .028, .018);
  box(m.wood, x, .70, f + .016, w - .12, .70, .020);
  box(m.brass, x + w * .32, 1.10, f + .037, .025, .17, .025);
  box(m.brass, x, 1.26, f + .036, w - .12, .028, .025);
  // Short side returns join a projected entry to the source facade.
  if (f - back > .18) {
    const depth = f - back;
    for (const sx of [-1, 1]) {
      box(m.glass, x + sx * (w / 2 + .028), 1.16, back + depth / 2, .024, 1.92, depth);
      for (const yy of [.22, 2.10]) box(m.trim, x + sx * (w / 2 + .028), yy, back + depth / 2, .052, .05, depth + .04);
    }
    box(m.trim, x, 2.14, back + depth / 2, w + .12, .055, depth + .08);
  }
  // Landing and outward lower tread are contained in the catalog footprint.
  const treadFront = Math.min(row.d / 2 - .004, plane + .14);
  box(m.stone, x, .09, treadFront - .16, w + .26, .18, .32);
  box(m.stone, x, .04, treadFront - .055, w + .38, .08, .11);
  box(m.mat, x, .187, plane - .18, w - .02, .014, .19);
  const lightX = x - w / 2 - .075;
  box(m.metal, lightX, 1.89, f - .028, .10, .19, .10);
  box(m.light, lightX, 1.89, f + .028, .07, .12, .027);
  const plate = (angle, at, rect, w, h) => face(angle, at, () => {
    box(m.accent, 0, 0, .018, w + .04, h + .04, .065);
    atlas(m.label, rect, 0, 0, .054, w, h, '+z', [256, 256]);
  });
  if (type === 1) {
    const round = src.find(p => Math.abs(p.sourceColor[0] - .94731) < .004 && dimensions(p)[0] > 4 && dimensions(p)[1] > 2);
    const c = center(round), r = dimensions(round)[0] / 2;
    for (const [sign, yy, rect, ww, hh] of [[1, 1.92, [0, type * 64, 128, 64], .35, .22], [-1, 1.75, [128, type * 64, 128, 64], .35, .28]]) {
      const angle = sign * 25, rad = angle * Math.PI / 180;
      plate(angle, [c[0] + r * Math.sin(rad), yy, c[2] + r * Math.cos(rad)], rect, ww, hh);
    }
  } else {
    plate(0, [1.25, 2.05, back], [0, type * 64, 128, 64], .35, .22);
    plate(0, [-.62, 1.82, back], [128, type * 64, 128, 64], .30, .28);
  }
  return plane;
}

function signboard(m, row, kind, src) {
  const round = kind === 1;
  const canopy = src.find(p => Math.abs(p.sourceColor[0] - .86316) < .004 && dimensions(p)[0] > 5 && dimensions(p)[1] < .25 && center(p)[2] > 0);
  const original = src.find(p => Math.abs(p.sourceColor[0] - .13843) < .004 && dimensions(p)[1] > .7 && dimensions(p)[1] < .8);
  const z = round ? Math.min(row.d / 2 - .007, original.box.max[2] + .10) : Math.min(row.d / 2 - .007, canopy.box.max[2] + .012);
  const y = round ? 2.34 : 2.69, w = round ? 1.72 : 2.72, h = round ? .50 : .46;
  box(m.brass, 0, y, z - .033, w + .08, h + .06, .065);
  atlas(m.sign, [0, kind * 64, 512, 64], 0, y, z + .003, w, h);
  if (round) box(m.trim, 0, y, (original.box.max[2] + z) / 2 - .03, .40, .27, z - original.box.max[2] + .04);
  else for (const x of [-w * .36, w * .36]) {
    box(m.brass, x, 2.91, z - .04, .035, .16, .06);
    box(m.light, x, 2.93, z - .026, .12, .025, .035);
  }
}

function exhibit(m, type, index, x, z, base) {
  if (type < 2 && index === 0) {
    roundedBox(m.accent, x, base + .105, z, .56, .19, .23, .065, soft);
    box(m.wood, x, base + .205, z, .46, .035, .18);
    if (type === 0) {
      cylinder(m.brass, x, base + .43, z, .014, .46, { seg: 6, res: 10 });
      const positions = [x - .018, base + .63, z, x - .018, base + .29, z, x - .24, base + .29, z];
      allParts().push({ material: m.trim, positions, normals: [0, 0, 1, 0, 0, 1, 0, 0, 1], uvs: [0, 0, 0, 1, 1, 1], indices: [0, 1, 2, 2, 1, 0], box: bounds(positions) });
    } else {
      box(m.trim, x + .055, base + .31, z, .18, .18, .17);
      box(m.glass, x + .055, base + .33, z + .09, .12, .08, .012);
      box(m.roofEdge, x + .055, base + .41, z, .23, .035, .21);
    }
  } else if (type < 2) {
    cylinder(m.wood, x, base + .19, z, .19, .38, { seg: 10, res: 10 });
    for (const yy of [.05, .19, .35]) cylinder(m.brass, x, base + yy, z, .198, .024, { seg: 10, res: 10 });
    for (const dx of [-.08, .07]) cylinder(m.steel, x + dx, base + .40, z, .025, .24, { axis: 'z', seg: 6, res: 10 });
  } else if (index === 0) {
    roundedBox(m.artifactBase, x, base + .23, z, .43, .46, .24, .035, soft);
    for (const dx of [-.14, .14]) box(m.brass, x + dx, base + .23, z + .125, .025, .43, .018);
    for (const dx of [-.07, .07]) box(m.brass, x + dx, base + .49, z, .025, .07, .04);
    box(m.wood, x, base + .535, z, .17, .025, .05);
    box(m.trim, x + .03, base + .30, z + .14, .12, .08, .008);
  } else if (type === 3) {
    cylinder(m.brass, x, base + .04, z, .19, .08, { seg: 10, res: 10 });
    cylinder(m.wood, x, base + .16, z, .035, .20, { seg: 8, res: 10 });
    roundedBox(m.globe, x, base + .40, z, .34, .34, .34, .16, { seg: 2, res: 10 });
    box(m.leaf, x - .045, base + .43, z + .165, .11, .13, .025);
    box(m.leaf, x + .055, base + .34, z + .16, .07, .10, .025);
  } else {
    box(m.wood, x, base + .14, z, .45, .28, .29);
    for (const dx of [-.15, .15]) box(m.brass, x + dx, base + .14, z + .151, .035, .27, .018);
    box(m.brass, x, base + .29, z, .48, .035, .32);
    for (let i = 0; i < 3; i++) box(i % 2 ? m.curtain : m.trim, x + .02, base + .33 + i * .025, z, .30, .024, .20);
  }
}

function porchLife(m, row, kind, artIndex, front, wallBack, variant) {
  // Timber-backed museum panels and artifact plinths sit beneath the original
  // open portico rather than closing the original facade.
  const displayX = kind === 1 ? 2.64 : 1.68, artRow = Math.floor(artIndex / 2);
  for (const [i, x] of [-displayX, displayX].entries()) {
    const z = kind === 1 ? front - .54 : wallBack + .38;
    box(m.brick, x, .35, z, .66, .70, .34);
    box(m.stone, x, .735, z, .73, .07, .40);
    box(m.wood, x, 1.62, wallBack + .03, .83, 1.09, .06);
    box(m.trim, x, 1.62, wallBack + .071, .73, .99, .02);
    atlas(m.art, [i * 128, artRow * 128, 128, 128], x, 1.62, wallBack + .084, .69, .93, '+z', [256, 256]);
    box(m.brass, x, 2.18, wallBack + .05, .52, .045, .10);
    exhibit(m, kind, i, x, z, .77);
  }
  // Slatted bench, recycling bin and small planters flank the visitor route.
  const bx = -Math.min(row.w / 2 - .9, 3.35), bz = wallBack + .25;
  for (const x of [bx - .42, bx + .42]) {
    box(m.metal, x, .21, bz, .055, .42, .30);
    box(m.metal, x, .53, bz - .11, .045, .40, .055);
  }
  for (let i = 0; i < 3; i++) box(m.wood, bx, .43, bz - .12 + i * .12, 1.12, .055, .09);
  for (const y of [.57, .72]) box(m.wood, bx, y, bz - .13, 1.12, .09, .04);
  const binX = 3.10, binZ = wallBack + .34;
  roundedBox(m.accent, binX, .29, binZ, .34, .58, .34, .024, soft);
  box(m.metal, binX, .60, binZ, .38, .045, .38);
  box(m.brass, binX, .36, binZ + .177, .20, .13, .018);
  for (const yy of [.32, .38, .44]) box(m.trim, binX, yy, binZ + .19, .15, .015, .012);
  for (const [i, x] of [-3.55, 3.55].entries()) {
    const z = Math.min(row.d / 2 - .23, front + .34);
    cylinder(i ? m.potB : m.potA, x, .14, z, .17, .28, { seg: 8, res: 10 });
    cylinder(m.soil, x, .285, z, .14, .014, { seg: 8, res: 10 });
    cylinder(m.leaf, x, .53, z, .025, .46, { seg: 6, res: 10 });
    for (const [dx, dy, dz] of [[-.11, .44, 0], [.10, .52, .03], [0, .68, -.03]]) {
      roundedBox(m.leaf, x + dx, dy, z + dz, .23, .18, .20, .05, soft);
      cylinder(i ? m.flower2 : m.flower, x + dx, dy + .12, z + dz, .045, .035, { seg: 7, res: 10 });
    }
  }
}

function serviceDetails(m, row, wall, variant, src) {
  const b = wall.box, sideX = b.max[0], midZ = (b.min[2] + b.max[2]) / 2;
  // Two framed side windows with clear original-color panes and exhibit items.
  for (const [i, z] of [midZ - 1.25, midZ + 1.25].entries()) placedWindow(m, '+x', sideX, z, 1.55, .92, 1.16, variant + i);
  placedWindow(m, '-x', b.min[0], midZ, 1.55, .94, 1.18, variant);
  for (const p of src.filter(p => Math.abs(p.sourceColor[0] - .34670) < .004)) {
    const at = center(p), z = p.box.min[2] - .006;
    box(m.curtain, at[0] - .29, at[1] + .03, z, .10, 1.02, .008);
    box(m.wood, at[0] + .08, at[1] - .31, z, .45, .025, .012);
    for (let i = 0; i < 3; i++) box([m.accent, m.brass, m.artifactBase][i], at[0] + (i - 1) * .11 + .08, at[1] - .22, z, .07, .15, .008);
  }
  // A real service door at the rear: casing, leaf, upper lite, latch and sill.
  const rear = b.min[2] - .006;
  box(m.trim, 0, 1.08, rear - .025, 1.06, 2.16, .07);
  box(m.door, 0, 1.08, rear - .066, .86, 1.94, .025);
  box(m.glass, 0, 1.62, rear - .084, .55, .55, .012);
  box(m.wood, 0, .52, rear - .085, .66, .78, .018);
  box(m.brass, .28, 1.03, rear - .096, .035, .18, .026);
  const edge = -row.d / 2 + .005;
  box(m.stone, 0, .075, (rear + edge) / 2, 1.14, .15, rear - edge);
  box(m.stone, 0, .03, edge + .035, 1.2, .06, .07);
  // AC cabinet, fan hub, slatted grille, brackets and condensate line on the
  // side wall; the casing touches the rendered wall, no floating hardware.
  const x = sideX + .082, z = midZ;
  roundedBox(m.trim, x, 2.52, z, .164, .72, .88, .025, soft);
  cylinder(m.metal, x + .09, 2.52, z, .23, .022, { axis: 'x', seg: 10, res: 8 });
  cylinder(m.steel, x + .11, 2.52, z, .17, .018, { axis: 'x', seg: 10, res: 8 });
  for (const dy of [-.13, -.06, .06, .13]) box(m.trim, x + .13, 2.52 + dy, z, .022, .018, .51);
  for (const zz of [-.3, -.1, .1, .3]) box(m.steel, x + .13, 2.52, z + zz, .02, .38, .016);
  for (const y of [2.2, 2.82]) box(m.metal, sideX + .09, y, z, .18, .055, .98);
  cylinder(m.trim, sideX + .04, 1.62, z + .47, .023, 1.12, { seg: 7, res: 10 });
  // Downpipe with wall collars and bent shoes at the roof corners.
  for (const sign of [-1, 1]) {
    const px = sign * (sideX - .10), pz = b.min[2] - .065;
    const top = b.max[1] + .025;
    cylinder(m.drain, px, (top + .08) / 2, pz, .035, top - .08, { seg: 8, res: 10 });
    for (const y of [.38, 1.65, top - .22]) box(m.metal, px, y, pz + .045, .10, .035, .095);
  }
}

function roofSurface(parts, x, z) {
  let surface;
  for (const p of parts) for (let i = 0; i < p.indices.length; i += 3) {
    const [a, b, c] = p.indices.slice(i, i + 3).map(v => p.positions.slice(v * 3, v * 3 + 3));
    const det = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (Math.abs(det) < 1e-8) continue;
    const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det;
    const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det;
    if (Math.min(u, v, 1 - u - v) < -1e-6) continue;
    const y = u * a[1] + v * b[1] + (1 - u - v) * c[1];
    if (surface && y <= surface.y) continue;
    const ab = b.map((q, k) => q - a[k]), ac = c.map((q, k) => q - a[k]);
    let n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    if (n[1] < 0) n = n.map(q => -q);
    const length = Math.hypot(...n);
    surface = { y, normal: n.map(q => q / length) };
  }
  return surface;
}

function roofDetails(m, row, body, variant) {
  const b = body.wall.box, x = Math.min(row.w / 2 - .60, 3.0), z = b.min[2] + .76;
  const surface = roofSurface(body.sourceRoof, x, z);
  if (!surface) throw Error(`Missing roof below museum vent: ${row.short}`);
  const { y, normal: n } = surface;
  const at = [x, y + .014, z];
  const flashing = box(m.roofEdge, ...at, .34, .028, .30);
  transform(flashing, { about: at, rotX: Math.asin(n[2]) * 180 / Math.PI, rotZ: Math.atan2(-n[0], n[1]) * 180 / Math.PI });
  cylinder(m.metal, x, y + .125, z, .085, .20, { seg: 8, res: 10 });
  box(m.roofEdge, x, y + .238, z, .25, .03, .23);
  if (!variant) return;
  const upper = body.src.find(p => Math.abs(p.sourceColor[0] - .86316) < .004 && center(p)[1] > 4);
  const c = center(upper);
  placedWindow(m, '+z', upper.box.max[2], c[0], c[1] + .05, 1.46, .38, variant);
  placedWindow(m, '-z', upper.box.min[2], c[0], c[1] + .05, 1.46, .38, variant + 1);
  if (row.short === 'bld-cct-l02-10-b-v1') {
    // Keep the entire original long, narrow gable canopy. New supports use the
    // same 150 x 160 mm section as the four existing portico columns.
    const end = row.d / 2 - .14;
    for (const sx of [-1, 1]) {
      box(m.stone, sx * .55, .03, end, .22, .06, .23);
      box(m.trim, sx * .55, 1.58, end, .15, 3.04, .16);
    }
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
  M.glass = materials.length;
  materials.push({ name: 'Original clean flat jade glass', color: [.3467040658, .6239603758, .5583403707, 1] });
  add('roof', 'Original roof form with soft tile texture', look.roof, 0);
  add('flatRoof', 'Flat roof membrane', mix(look.roof, P.cream, .12));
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
  add('soil', 'Planter soil', mix(P.charcoal, P.clay, .18));
  add('leaf', 'Soft green leaves', mix(P.sage, P.teal, .34));
  add('flower', 'Butter flowers', P.butter); add('flower2', 'Blush flowers', P.blush);
  add('light', 'Warm door light', P.butter);
  add('mat', 'Entry mat', mix(P.teal, P.charcoal, .22));
  add('drain', 'Downpipe enamel', mix(P.navy, P.steel, .35));
  add('steel', 'Fan and grille metal', P.steel);
  add('curtain', 'Linen display curtain', P.cream);
  add('globe', 'Travel globe', P.sky);
  add('sign', 'Museum Korean sign atlas', null, 3); add('art', 'Exhibit illustrations', null, 4);
  add('label', 'Korean address and visiting hours atlas', null, 5);
  const body = importSource(row, M), variant = /-b-v1$/.test(row.short) ? 1 : 0;
  const frontWallZ = body.wall.box.max[2];
  const frontForStreet = addDoor(M, row, body.wall, look.kind * 2 + variant, body.src);
  signboard(M, row, look.kind * 2 + variant, body.src);
  porchLife(M, row, look.kind * 2 + variant, look.art, frontForStreet, frontWallZ, variant);
  serviceDetails(M, row, body.wall, variant, body.src);
  roofDetails(M, row, body, variant);
  return { materials, textures: await sharedTextures(), bake: { strength: .15 } };
}

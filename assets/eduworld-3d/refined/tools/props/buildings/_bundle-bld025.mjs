// Four Korean factory cutaways. Original shells, roof forms, glazing, structural
// thicknesses and individual machines survive intact. Detail fits inside their bounds.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, drawing, woodTexture, metalTexture, concreteTexture } from '../../style.mjs';
import { original } from './_bundle-bld025-source.mjs';

const NAMES = ['금속 분말 제조동', '초경 공구 소결동', '금속 열처리 공장', '금속 재용해 공장'];
const ENGLISH = ['METAL POWDER', 'CARBIDE TOOLS', 'HEAT TREATMENT', 'METAL REMELTING'];
const HEX = Object.fromEntries(Object.entries(PALETTE).map(([k, c]) => [k, '#' + c.map(v => v.toString(16).padStart(2, '0')).join('')]));
const LINEAR = c => [...c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), 1];
const SOURCE = {
  wall: [.8632, .7758, .6038, 1], enamel: [.9473, .8714, .7084, 1],
  roof: [.1441, .2874, .3419, 1], glass: [.3467, .624, .5583, 1],
  foundation: [.5776, .521, .4125, 1], green: [.1384, .2623, .227, 1],
  timber: [.6172, .402, .1651, 1], bronze: [.6584, .4397, .147, 1],
};
const LOOKS = {
  15: { accent: 'teal', pale: 'mint', sign: [.65, 2.12, -.192, 2.85, .38], bench: [1.35, 1.36], bin: [1.9141, .905] },
  16: { accent: 'clay', pale: 'peach', sign: [.15, 2.32, -.145, 3.75, .38], bench: [.05, 1.30], bin: [.40, .50] },
  17: { accent: 'navy', pale: 'sky', sign: [.45, 2.47, -.199, 4.45, .39], bench: [2.58, 1.55] },
  18: { accent: 'teal', pale: 'butter', sign: [-.25, 2.92, -.211, 4.15, .39], bench: [.0, 1.93] },
};

// Identical images in all four GLBs: one name atlas, one utility atlas, wood,
// brushed steel and a floor finish. Glass and large walls use flat colours.
async function bundleTextures() {
  const bands = NAMES.map((name, i) => {
    const accent = [HEX.teal, HEX.clay, HEX.navy, HEX.teal][i];
    return `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" rx="4" fill="${accent}"/><rect x="4" y="4" width="504" height="56" rx="3" fill="none" stroke="${HEX.ivory}" stroke-width="2"/><circle cx="33" cy="32" r="21" fill="${HEX.ivory}"/><text x="33" y="39" text-anchor="middle" font-family="sans-serif" font-size="21" font-weight="bold" fill="${accent}">${15 + i}</text><text x="278" y="34" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" font-weight="bold" fill="${HEX.ivory}">${name}</text><text x="278" y="51" text-anchor="middle" font-family="sans-serif" font-size="10" letter-spacing="2.5" fill="${HEX.ivory}">${ENGLISH[i]}</text></g>`;
  }).join('');
  const labels = ['영업중', '고온 주의', '분말 01', '소결 02', '열처리 03', '재용해 04', '재활용', '25-15', '25-16', '25-17', '25-18', '검사 완료', '', '', '', '안전 제일'];
  const cells = labels.map((name, i) => {
    let s = `<rect width="64" height="64" fill="${HEX.ivory}"/><rect x="3" y="3" width="58" height="58" rx="3" fill="none" stroke="${HEX.navy}" stroke-width="2"/><text x="32" y="36" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i >= 7 && i <= 10 ? 17 : 12}" fill="${HEX.charcoal}">${name}</text>`;
    if (i === 1) s += `<path d="M20 54L32 40L44 54Z" fill="${HEX.clay}"/><path d="M32 44V49M32 51V52" stroke="${HEX.ivory}" stroke-width="2"/>`;
    if (i === 6) s += `<path d="M18 49L25 40L32 44M38 41L45 51L37 55M31 56L21 55L23 47" stroke="${HEX.teal}" stroke-width="3" fill="none"/>`;
    if (i === 12) s = `<rect width="64" height="64" rx="3" fill="${HEX.navy}"/><rect x="5" y="6" width="54" height="25" rx="2" fill="${HEX.charcoal}"/><text x="32" y="25" text-anchor="middle" font-family="monospace" font-size="16" fill="${HEX.mint}">082.6</text><circle cx="14" cy="43" r="6" fill="${HEX.teal}"/><circle cx="32" cy="43" r="6" fill="${HEX.butter}"/><circle cx="50" cy="43" r="6" fill="${HEX.clay}"/><path d="M8 56H55" stroke="${HEX.steel}" stroke-width="3"/>`;
    if (i === 13) s = `<rect width="64" height="64" fill="${HEX.ivory}"/><circle cx="32" cy="32" r="27" fill="${HEX.steel}"/><circle cx="32" cy="32" r="23" fill="${HEX.ivory}"/><path d="M13 35A20 20 0 0 1 51 35" fill="none" stroke="${HEX.navy}" stroke-width="4"/><path d="M32 34L43 18" stroke="${HEX.clay}" stroke-width="3"/><circle cx="32" cy="34" r="3" fill="${HEX.charcoal}"/><text x="32" y="49" text-anchor="middle" font-size="8" fill="${HEX.charcoal}">MPa</text>`;
    if (i === 14) s = `<rect width="64" height="64" fill="${HEX.ivory}"/><circle cx="32" cy="32" r="27" fill="${HEX.navy}"/><circle cx="32" cy="32" r="23" fill="${HEX.steel}"/>${[0, 1, 2, 3, 4].map(k => `<path d="M32 32Q10 25 19 14Q36 9 32 32" transform="rotate(${k * 72} 32 32)" fill="${HEX.charcoal}"/>`).join('')}<circle cx="32" cy="32" r="5" fill="${HEX.ivory}"/>`;
    return `<g transform="translate(${i % 4 * 64} ${Math.floor(i / 4) * 64})">${s}</g>`;
  }).join('');
  return [
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${bands}</svg>`, 512, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${cells}</svg>`, 256, 256),
    await woodTexture('oak', { size: 128, marks: false }),
    await metalTexture(PALETTE.steel, { size: 128 }),
    await concreteTexture(PALETTE.sand, { joint: 1.2, size: 128 }),
  ];
}

function palette(n) {
  const materials = [], m = {};
  for (const [key, color] of Object.entries(SOURCE)) { m[key] = materials.length; materials.push({ name: key, color }); }
  for (const key of ['ivory', 'mint', 'teal', 'sky', 'butter', 'peach', 'clay', 'navy', 'charcoal', 'sage', 'sand', 'brass', 'white']) {
    m[key] = materials.length; materials.push({ name: key, color: LINEAR(PALETTE[key]) });
  }
  for (const [key, texture] of [['sign', 0], ['label', 1], ['wood', 2], ['steel', 3], ['floor', 4]]) {
    m[key] = materials.length; materials.push({ name: key, texture });
  }
  m.accent = m[LOOKS[n].accent]; m.pale = m[LOOKS[n].pale];
  return { materials, m };
}

function bounds(P) {
  return { min: [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k))) };
}
function soft(mat, x, y, z, w, h, d, r = .02) { return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 100 }); }
function cy(mat, x, y, z, r, h, axis = 'y', seg = 10) {
  const p = cylinder(mat, x, y, z, r, h, { axis, seg, res: 100 });
  // The kit reflects z-axis cylinders; reverse their winding locally.
  if (axis === 'z') for (let i = 0; i < p.indices.length; i += 3) [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
  return p;
}
function atlas(mat, cell, x, y, z, w, h, facing = '+z', sign = false) {
  const p = decal(mat, x, y, z, w, h, facing), cols = sign ? 1 : 4, rows = 4;
  const u = cell % cols / cols, v = Math.floor(cell / cols) / rows;
  p.uvs = [u, v + 1 / rows, u + 1 / cols, v + 1 / rows, u + 1 / cols, v, u, v];
  return p;
}
function plate(m, cell, x, y, z, w, h, facing = '+z') {
  box(m.enamel, x, y, z, w + .022, h + .022, .025);
  atlas(m.label, cell, x, y, z + (facing === '-z' ? -.016 : .016), w, h, facing);
}
function beam(mat, a, b, thickness = .025) {
  const v = b.map((x, k) => x - a[k]), length = Math.hypot(...v);
  const p = box(mat, 0, 0, 0, length, thickness, thickness);
  transform(p, { rotY: -Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI,
    rotZ: Math.atan2(v[1], v[0]) * 180 / Math.PI, move: a.map((x, k) => (x + b[k]) / 2) });
  return p;
}

function installSource(row, m) {
  const ps = original(row.short, row.path);
  for (const p of ps) {
    let key = Object.keys(SOURCE).find(k => SOURCE[k].slice(0, 3).every((x, i) => Math.abs(x - p.color[i]) < .002)) || 'roof';
    if (key === 'timber') key = 'wood';
    if (p.source === 0 && p.first === 0) key = 'floor';
    // Separate the three touching original walls for accurate, lighter room shade.
    const chunks = p.source === 0 && p.first === 36 ? [0, 36, 72] : [0];
    for (const start of chunks) {
      const count = chunks.length === 3 ? 36 : p.positions.length / 3;
      const P = p.positions.slice(start * 3, (start + count) * 3), N = p.normals.slice(start * 3, (start + count) * 3);
      const I = p.indices.filter(i => i >= start && i < start + count).map(i => i - start);
      const U = P.flatMap((_, i) => i % 3 === 0 ? [P[i] / 1.2, P[i + 2] / 1.2] : []);
      allParts().push({ material: m[key], positions: P, normals: N, indices: I, uvs: U, box: bounds(P) });
    }
  }
  return ps;
}

function roofHeight(ps, n, x, z) {
  const roof = ps.filter(p => n === 15 ? p.source === 0 && p.first === 144
    : p.source === 1 && p.first < (n === 16 ? 252 : n === 17 ? 18 : 1));
  let height = -Infinity;
  for (const p of roof) for (let i = 0; i < p.indices.length; i += 3) {
    const [a, b, c] = p.indices.slice(i, i + 3).map(k => p.positions.slice(k * 3, k * 3 + 3));
    const det = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (Math.abs(det) < 1e-8) continue;
    const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det;
    const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det;
    if (u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001) height = Math.max(height, u * a[1] + v * b[1] + (1 - u - v) * c[1]);
  }
  return height - (n === 15 ? .16 : n === 16 ? .045 : .012);
}

function plant(m, x, z, base = .12, scale = 1) {
  cy(m.clay, x, base + .10 * scale, z, .13 * scale, .20 * scale, 'y', 8);
  cy(m.sand, x, base + .208 * scale, z, .14 * scale, .035 * scale, 'y', 8);
  cy(m.charcoal, x, base + .227 * scale, z, .115 * scale, .006, 'y', 8);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5;
    const leaf = box(i % 2 ? m.sage : m.teal, x, base + .32 * scale, z, .07 * scale, .24 * scale, .055 * scale);
    transform(leaf, { rotZ: 25, rotY: a * 180 / Math.PI, about: [x, base + .24 * scale, z] });
  }
}
function bench(m, x, z) {
  for (const dx of [-.48, .48]) for (const dz of [-.15, .15]) box(m.accent, x + dx, .31, z + dz, .05, .38, .05);
  for (const dz of [-.16, 0, .16]) box(m.wood, x, .52, z + dz, 1.18, .065, .14);
  for (const dx of [-.48, .48]) box(m.accent, x + dx, .75, z - .19, .045, .44, .045);
  for (const y of [.70, .87]) box(m.wood, x, y, z - .20, 1.18, .11, .055);
}
function bin(m, x, z) {
  soft(m.pale, x, .40, z, .34, .56, .32, .025);
  box(m.accent, x, .70, z, .37, .055, .35);
  box(m.charcoal, x, .702, z + .03, .20, .022, .12);
  atlas(m.label, 6, x, .43, z + .164, .22, .25);
}
function extinguisher(m, x, z) {
  cy(m.clay, x, .325, z, .070, .40, 'y', 8);
  cy(m.navy, x, .54, z, .028, .055, 'y', 8);
  box(m.steel, x + .02, .58, z, .14, .025, .055);
  box(m.ivory, x, .33, z + .071, .076, .14, .015);
  beam(m.charcoal, [x + .065, .55, z], [x + .105, .30, z], .020);
}
function stockTrolley(m, x, z) {
  // A low cart stays clear of the original fan, table, cabinet and street bench.
  box(m.navy, x, .33, z, .88, .075, .60);
  for (const dx of [-.32, .32]) for (const dz of [-.21, .21]) {
    box(m.steel, x + dx, .245, z + dz, .04, .12, .09);
    cy(m.charcoal, x + dx, .215, z + dz, .095, .055, 'x', 8);
  }
  for (const dx of [-.37, .37]) box(m.teal, x + dx, .59, z - .245, .035, .52, .035);
  box(m.steel, x, .85, z - .245, .78, .035, .035);
  for (const dx of [-.24, .02, .27]) {
    soft(m.steel, x + dx, .41, z + .025, .20, .085, .44, .012);
    soft(m.brass, x + dx, .497, z + .025, .18, .085, .40, .012);
  }
  plate(m, 11, x, .33, z + .315, .30, .13);
}
function workbench(m, x, z, width = 1.25) {
  for (const dx of [-width / 2 + .08, width / 2 - .08]) for (const dz of [-.24, .24]) box(m.accent, x + dx, .52, z + dz, .055, .80, .055);
  box(m.wood, x, .93, z, width, .09, .65);
  box(m.pale, x, .64, z, width - .12, .29, .52);
  box(m.steel, x - .28, .77, z + .278, .26, .028, .03);
  box(m.navy, x + .18, 1.21, z - .15, .48, .35, .07);
  atlas(m.label, 12, x + .18, 1.21, z - .110, .43, .29);
  box(m.steel, x + .18, 1.015, z - .15, .05, .08, .05);
  box(m.navy, x + .18, .985, z - .12, .27, .024, .16);
  box(m.ivory, x - .32, .985, z + .10, .24, .018, .24);
  for (const dx of [-.14, .14]) for (const dz of [-.13, .13]) box(m.steel, x + dx, .32, z + .74 + dz, .025, .40, .025);
  soft(m.pale, x, .55, z + .74, .39, .07, .37);
  for (const dx of [-.14, .14]) box(m.steel, x + dx, .70, z + .89, .025, .29, .025);
  box(m.pale, x, .83, z + .89, .39, .17, .05);
}

function buildingDetails(row, m, ps, n) {
  const wall = ps.find(p => p.source === 0 && p.first === 36).box;
  const [lo, , back] = wall.min, [hi, top, front] = wall.max, mid = (lo + hi) / 2;
  // Interior wainscot and floor joints make the missing front wall unmistakable.
  box(m.pale, mid, .37, back + .189, hi - lo - .36, .48, .018);
  box(m.ivory, mid, .63, back + .198, hi - lo - .36, .032, .028);
  for (const x of [lo + .19, hi - .19]) {
    box(m.pale, x, .37, (back + front) / 2, .018, .48, front - back - .2);
    box(m.ivory, x, .63, (back + front) / 2, .028, .032, front - back - .2);
  }
  for (let x = lo + 1.3; x < hi - .4; x += 1.4) box(m.sand, x, .121, (front + back) / 2, .008, .002, front - back - .36);
  for (const x of [lo + .09, hi - .09]) box(m.enamel, x, top + .008, (front + back) / 2, .18, .016, front - back);

  // Attached electrical cabinet and conduit on the exposed room's right wall.
  box(m.pale, hi - .223, 1.28, front - .65, .086, .39, .31);
  atlas(m.label, 12, hi - .271, 1.28, front - .65, .23, .30, '-x');
  cy(m.steel, hi - .200, (1.45 + top - .12) / 2, front - .65, .021, top - .12 - 1.45, 'y', 6);
  for (const y of [1.62, top - .29]) box(m.accent, hi - .198, y, front - .65, .043, .028, .07);

  // Back-wall AC: enough setback to stay within the original window-sill bounds.
  const ax = hi - .54, az = back - .103;
  soft(m.enamel, ax, .78, az, .69, .43, .18, .025);
  atlas(m.label, 14, ax - .10, .78, az - .094, .32, .32, '-z');
  for (let y = .67; y < .90; y += .055) box(m.steel, ax + .23, y, az - .098, .14, .018, .014);
  for (const dx of [-.25, .25]) box(m.accent, ax + dx, .54, az + .02, .045, .07, .20);
  for (const dx of [-.25, .25]) box(m.steel, ax + dx, .59, back - .025, .045, .18, .04);
  for (const x of [lo + .15, hi - .13]) {
    cy(m.accent, x, top / 2 + .02, back - .043, .029, top - .20, 'y', 8);
    for (const y of [.32, 1.13, top - .27]) box(m.steel, x, y, back - .04, .085, .035, .072);
  }
  box(m.roof, mid, top - .05, back - .034, hi - lo, .075, .075);

  // Fill the gap between the original exterior window frames and masonry with reveals.
  for (const p of ps.filter(p => p.source === 2)) {
    const b = p.box, x = (b.min[0] + b.max[0]) / 2, y = (b.min[1] + b.max[1]) / 2;
    box(m.enamel, x, y, back - .023, .83, .73, .05);
    // Things on the interior sill are visible through the open room. The exterior
    // pane retains the original solid, clean turquoise colour without texture.
    box(m.enamel, x, b.min[1] - .04, back + .24, .82, .065, .17);
    if (p.first === 36) plant(m, x + .12, back + .24, b.min[1], .60);
    else {
      box(m.navy, x - .18, b.min[1] + .10, back + .24, .045, .20, .10);
      box(m.butter, x - .12, b.min[1] + .085, back + .24, .045, .17, .10);
    }
  }

  const [sx, sy, sz, sw, sh] = LOOKS[n].sign;
  box(m.accent, sx, sy, sz, sw + .05, sh + .04, .055);
  atlas(m.sign, n - 15, sx, sy, sz + .032, sw, sh, '+z', true);
  for (const x of [sx - sw * .37, sx + sw * .37]) {
    const y0 = sy + sh / 2 - .04, y1 = roofHeight(ps, n, x, sz - .10) + .015;
    box(m.steel, x, (y0 + y1) / 2, sz - .067, .045, Math.max(.06, y1 - y0), .10);
  }
  // Ceiling battens fixed to the underside of the rear roof.
  const ly = n === 15 ? 2.19 : n === 16 ? 2.47 : n === 17 ? 2.67 : 2.96;
  for (const x of [mid - (hi - lo) * .23, mid + (hi - lo) * .23]) {
    box(m.navy, x, ly, back + .54, .76, .055, .14);
    box(m.ivory, x, ly - .034, back + .54, .67, .018, .115);
    const y0 = ly + .025, y1 = roofHeight(ps, n, x, back + .54) + .008;
    if (y1 > y0) cy(m.steel, x, (y0 + y1) / 2, back + .54, .014, y1 - y0, 'y', 6);
  }

  const door = ps.find(p => p.color.slice(0, 3).every((x, i) => Math.abs(x - SOURCE.green[i]) < .002)).box;
  const dx = row.entrance.x, dz = door.max[2] + .012;
  const panel = ps.find(p => p.source === 0 && Math.abs(p.box.min[0] - (dx - .505)) < .002).box;
  // The source entry x is identical to row.entrance.x. Its outer step ends at
  // d/2; the catalog's approach marker is another 7.5 cm outside that step.
  for (const x of [dx - .409, dx + .409]) box(m.enamel, x, .79, dz, .035, 1.48, .035);
  box(m.enamel, dx, 1.52, dz, .85, .045, .035);
  box(m.glass, dx, 1.03, dz + .026, .66, .64, .014);
  for (const x of [dx - .34, dx + .34]) box(m.brass, x, 1.03, dz + .040, .024, .69, .019);
  for (const y of [.70, 1.36]) box(m.brass, dx, y, dz + .040, .70, .024, .019);
  box(m.steel, dx + .20, .69, dz + .065, .27, .025, .035);
  plate(m, 0, dx - .16, .48, dz + .025, .26, .16);
  plate(m, 7 + n - 15, dx + .39, 1.32, panel.max[2] + .015, .15, .14);
  box(m.navy, dx + .40, 1.56, panel.max[2] + .048, .17, .095, .10);
  box(m.butter, dx + .40, 1.55, panel.max[2] + .104, .125, .057, .016);
  const canopy = ps.find(p => p.source === 0 && Math.abs(p.box.min[1] - 1.7) < .002).box;
  for (let i = 0; i < 8; i++) {
    const x = canopy.min[0] + (i + .5) * (canopy.max[0] - canopy.min[0]) / 8;
    box(i % 2 ? m.enamel : m.accent, x, 1.806, (canopy.min[2] + canopy.max[2]) / 2,
      (canopy.max[0] - canopy.min[0]) / 8 - .003, .012, canopy.max[2] - canopy.min[2]);
    box(i % 2 ? m.enamel : m.accent, x, 1.686, canopy.max[2] - .012,
      (canopy.max[0] - canopy.min[0]) / 8 - .003, .075, .025);
  }
  for (const x of [dx - .45, dx + .45]) beam(m.accent, [x, 1.43, panel.max[2]], [x, 1.69, canopy.max[2] - .03], .035);
  box(m.enamel, dx, .076, dz + .12, 1.08, .062, .30);
  box(m.pale, dx, .112, dz + .14, .68, .010, .21);
  for (const z of [dz + .10, dz + .17, dz + .24]) box(m.steel, dx, .119, z, .66, .004, .009);
  plant(m, Math.min(hi - .35, dx + .96), front - .18);
  extinguisher(m, dx + .64, front - .19);
  bin(m, ...(LOOKS[n].bin || [hi - .37, front - .39]));
  if (LOOKS[n].bench) bench(m, ...LOOKS[n].bench);
  return { lo, hi, back, front, top, mid };
}

function powder(m) {
  const x = -1.5526, z = .005;
  for (const y of [.70, 1.70]) cy(m.steel, x, y, z, .707, .045, 'y', 16);
  // Access ladder, strapped to the silo, with no change to its conical roof.
  for (const dx of [-.16, .16]) cy(m.accent, x + dx, 1.35, z + .725, .019, 2.10, 'y', 6);
  for (const dx of [-.16, .16]) for (const y of [.51, 1.82]) box(m.steel, x + dx, y, z + .690, .055, .045, .09);
  for (let y = .35; y < 2.38; y += .26) box(m.steel, x, y, z + .725, .35, .025, .035);
  cy(m.steel, x + .30, 1.25, z + .635, .13, .06, 'z', 12);
  atlas(m.label, 13, x + .30, 1.25, z + .669, .22, .22);
  plate(m, 2, x - .19, 1.95, z + .690, .36, .21);
  cy(m.steel, -.72, 1.50, .005, .058, .35, 'x', 8);
  cy(m.steel, -.55, 1.39, .005, .058, .23, 'y', 8);
  for (const cx of [-.48, -.02]) {
    soft(m.butter, cx, 1.365, .005, .22, .22, .25, .025);
    plate(m, 11, cx, 1.365, .144, .13, .11);
  }
  plate(m, 11, -.31, .43, .291, .28, .17);
  for (const cx of [-.55, -.08]) box(m.wood, cx, .72, .01, .055, .055, .56);
  for (let y = 2.42; y < 2.94; y += .12) box(m.roof, -1.32, y, -.403, .62, .034, .028);
  cy(m.steel, -1.3239, 3.43, -1.185, .263, .065, 'y', 12);
  workbench(m, .99, -.54, 1.05);
}
function furnace(m, n) {
  const x = n === 16 ? -1.95765 : -2.5203, z = n === 16 ? .974 : 1.019;
  for (const dx of [-.88, .88]) box(m.steel, x + dx, 1.04, z + .012, .045, 1.35, .026);
  for (const y of [.38, 1.70]) box(m.steel, x, y, z + .012, 1.80, .04, .026);
  box(m.charcoal, x + .12, 1.33, z + .030, .67, .37, .025);
  box(m.bronze, x + .12, 1.33, z + .047, .56, .27, .014);
  plate(m, 1, x - .44, 1.35, z + .032, .33, .30);
  plate(m, 12, x + .60, .84, z + .033, .28, .34);
  for (const dx of [-.73, .72]) {
    box(m.steel, x + dx, .94, z + .059, .07, .30, .055);
    for (const y of [.50, 1.56]) cy(m.steel, x + dx, y, z + .038, .027, .020, 'z', 6);
  }
  for (let dx = -.58; dx < .50; dx += .18) box(m.charcoal, x + dx, .55, z + .035, .105, .03, .022);
  plate(m, n === 16 ? 3 : 5, x, 1.94, z - .05, .70, .22);
}
function sinter(m, ps) {
  furnace(m, 16);
  for (const p of ps.filter(p => p.source === 0 && p.color[0] > .61 && p.color[0] < .63)) {
    const b = p.box, x = (b.min[0] + b.max[0]) / 2, y = (b.min[1] + b.max[1]) / 2;
    box(m.brass, x, y, b.max[2] + .008, .018, b.max[1] - b.min[1], .015);
    plate(m, 11, x + .08, y - .07, b.max[2] + .012, .26, .16);
  }
  for (const x of [-1.5544, 1.3575]) cy(m.roof, x, 3.73, -1.209, .19, .055, 'y', 12);
  workbench(m, -.02, -.80, .95);
}
function heat(m) {
  // Refine the original circular fan, leaving its original ring visible.
  atlas(m.label, 14, -2.6699, 1.24, .614, .55, .55);
  plate(m, 4, -2.67, .785, .543, .60, .20);
  plate(m, 13, -3.82, 1.93, .657, .28, .28);
  for (let x = -3.02; x < -2.23; x += .16) box(m.steel, x, .66, .68, .10, .035, .32);
  workbench(m, .12, -.64, 1.50);
  soft(m.pale, 1.75, .48, -.73, .56, .72, .51, .025);
  plate(m, 12, 1.75, .65, -.463, .33, .29);
  stockTrolley(m, 1.73, .73);
}
function remelt(m) {
  furnace(m, 18);
  // Full turquoise hanging panel, its original uprights and overhead beam remain.
  for (const x of [.81, 2.99]) {
    box(m.steel, x, 2.985, .43, .040, .85, .040);
    box(m.steel, x, 2.55, .43, .18, .075, .18);
  }
  for (const y of [.566, 2.533]) box(m.enamel, 1.9003, y, .518, 2.48, .033, .025);
  for (const x of [.684, 3.116]) box(m.enamel, x, 1.55, .518, .033, 2.014, .025);
  for (let x = .43; x < 3.40; x += .34) box(m.butter, x, 3.56, .710, .16, .07, .016);
  box(m.steel, 1.63, 3.37, .43, .25, .07, .21);
  cy(m.charcoal, 1.63, 3.16, .43, .014, .36, 'y', 6);
  beam(m.steel, [1.63, 2.99, .43], [1.72, 2.92, .43], .045);
  beam(m.steel, [1.72, 2.92, .43], [1.79, 3.00, .43], .045);
  plate(m, 12, 3.60, .51, .677, .30, .31);
  cy(m.bronze, -2.52, 1.42, 1.61, .22, .33, 'y', 12);
  cy(m.charcoal, -2.52, 1.588, 1.61, .177, .008, 'y', 12);
  plate(m, 5, -2.52, 1.40, 1.839, .22, .17);
}

function roofDetails(m, ps, n) {
  if (n === 15) {
    for (let x = -1.90; x < 2.20; x += .59) box(m.teal, x, 2.387, -1.185, .018, .014, 1.82);
  } else if (n === 16) {
    for (let x = -2.5; x < 2.90; x += .85) for (const side of [-1, 1])
      beam(m.teal, [x, 2.55, -1.133 + side * .875], [x, 3.16, -1.133 + side * .025], .018);
  } else if (n === 17) {
    for (let i = 0; i < 3; i++) {
      const x = -4.2101 + 2.8 * i;
      for (const z of [-2.20, -1.29, -.28]) beam(m.teal, [x + .035, 2.718, z], [x + 2.76, 3.442, z], .012);
      for (const z of [-2.27, -1.34, -.29]) box(m.enamel, x + 2.78, 3.075, z, .025, .73, .028);
      box(m.enamel, x + 2.78, 2.72, -1.289, .025, .035, 2.10);
    }
  } else {
    // Lengthwise standing seams follow the original barrel roof's exact facets.
    const roof = ps.find(p => p.source === 1 && p.first === 0);
    const xys = new Map();
    for (let i = 0; i < roof.positions.length; i += 3) xys.set(roof.positions[i], roof.positions[i + 1]);
    for (const [x, y] of xys) if (y < 3.74 && y > 3.10) box(m.teal, x, y + .006, -1.445, .014, .012, 2.33);
  }
}

export default async function make(row) {
  const n = Number(row.short.match(/mf-(\d+)/)[1]);
  if (!LOOKS[n]) throw new Error(`Not a bld025 factory: ${row.short}`);
  const { materials, m } = palette(n), ps = installSource(row, m);
  buildingDetails(row, m, ps, n);
  if (n === 15) powder(m);
  if (n === 16) sinter(m, ps);
  if (n === 17) heat(m);
  if (n === 18) remelt(m);
  roofDetails(m, ps, n);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

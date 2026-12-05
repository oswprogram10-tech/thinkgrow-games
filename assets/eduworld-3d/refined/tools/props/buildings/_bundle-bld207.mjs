// L17 coastal walk and bird-watching visitor buildings (reviewer rebuild on the bld205 shell).  A keeps the
// single-storey gable; B keeps the taller two-storey body, hipped roof and
// post-supported porch/pergola.  Shared by the four catalog variants.
import { box, roundedBox, cylinder, decal, prism, transform, allParts } from '../../kit.mjs';
import { PALETTE, woodTexture, roofTexture, drawing } from '../../style.mjs';

const M = { wall: 0, stone: 1, roof: 2, roofEdge: 3, canopy: 4, door: 5,
  metal: 6, glass: 7, light: 8, sign: 9, labels: 10, wood: 11, leaf: 12,
  pot: 13, accent: 14 };
const rgba = (c) => [...c.map(v => v / 255), 1];

function panel(mat, x, y, z, w, h, facing, crop) {
  const p = decal(mat, x, y, z, w, h, facing);
  if (crop) {
    const [u, v, uw, vh] = crop;
    for (let i = 0; i < p.uvs.length; i += 2) {
      p.uvs[i] = u + p.uvs[i] * uw;
      p.uvs[i + 1] = v + p.uvs[i + 1] * vh;
    }
  }
  return p;
}

// A wall is assembled around actual window and door openings, leaving no
// opaque backing behind the glazing.
function wall(axis, fixed, lo, hi, y0, y1, holes, material, normal, thickness = .18) {
  const cuts = [...new Set([y0, y1, ...holes.flatMap(h => [h.y0, h.y1])])].sort((a, b) => a - b);
  for (let i = 1; i < cuts.length; i++) {
    const yA = cuts[i - 1], yB = cuts[i];
    if (yB <= yA || yA < y0 || yB > y1) continue;
    const open = holes.filter(h => h.y0 < yB && h.y1 > yA).sort((a, b) => a.lo - b.lo);
    let cursor = lo;
    for (const h of [...open, { lo: hi, hi }]) {
      if (h.lo > cursor + .001) {
        const mid = (cursor + h.lo) / 2, span = h.lo - cursor;
        if (axis === 'z') box(material, mid, (yA + yB) / 2, fixed - normal * thickness / 2, span, yB - yA, thickness);
        else box(material, fixed - normal * thickness / 2, (yA + yB) / 2, mid, thickness, yB - yA, span);
      }
      cursor = Math.max(cursor, h.hi);
    }
  }
}

function hole(w) {
  return { lo: w.c - w.w / 2, hi: w.c + w.w / 2,
    y0: w.y - w.h / 2, y1: w.y + w.h / 2 };
}

function windowUnit(g, win) {
  const { axis, normal, fixed, c, y, w, h } = win;
  const side = axis === 'x';
  const frame = (mat, u, yy, offset, ww, hh, dd) => side
    ? box(mat, fixed + normal * offset, yy, c + u, dd, hh, ww)
    : box(mat, c + u, yy, fixed + normal * offset, ww, hh, dd);
  const edge = .065, low = y - h / 2, zoff = side ? .008 : .047, frameD = side ? .055 : .075;
  // The pane is a clean, flat mint colour.  Mullions sit slightly in front of
  // it, and the sill projects beyond the wall so no faces share a plane.
  frame(M.glass, 0, y, .012, w - .15, h - .15, .012);
  for (const u of [-1, 1]) frame(M.stone, u * (w - edge) / 2, y, zoff, edge, h + .055, frameD);
  for (const v of [-1, 1]) frame(M.stone, 0, y + v * (h - edge) / 2, zoff, w, edge, frameD);
  frame(M.stone, 0, y, zoff + (side ? .008 : .018), .038, h - .06, side ? .035 : .035);
  frame(M.stone, 0, y - .01, zoff + (side ? .008 : .026), w - .06, .035, .035);
  const sillOffset = side ? .005 : normal < 0 ? .035 : .075;
  const sillDepth = side ? .06 : normal < 0 ? .16 : .21;
  frame(M.stone, 0, low - .075, sillOffset, w + .18, .075, sillDepth);
  // A narrow inner curtain edge and warm shelf detail make the windows read as
  // inhabited without clouding the original flat-colour glazing.
  for (const u of [-1, 1]) frame(M.accent, u * (w / 2 - .12), y, -.045, .055, h - .16, .035);
  if (!side && normal > 0) {
    // A small pair of flower boxes on the street-facing windows.
    const planterY = low - .17, centerZ = fixed + normal * .19;
    box(M.wood, c, planterY, centerZ, w * .7, .055, .19);
    for (let i = -1; i <= 1; i++) {
      const x = c + i * w * .19;
      box(M.leaf, x, planterY + .12, centerZ, .035, .22 + (i === 0 ? .05 : 0), .035);
      const leaf = box(M.leaf, x + .045, planterY + .14, centerZ, .12, .065, .055);
      transform(leaf, { rotZ: i % 2 ? 18 : -18, about: [x + .045, planterY + .14, centerZ] });
    }
  }
}

function door(g, entrance, front) {
  const x = entrance.x, y0 = .18, h = g.B ? 1.78 : 1.72, w = .82;
  const centerY = y0 + h / 2, faceZ = front + .012;
  // Recessed, dark saturated leaf with separate jambs, panel mouldings and
  // handle; the porch step below terminates at the catalog entrance point.
  box(M.door, x, centerY, front - .015, w, h, .07);
  for (const s of [-1, 1]) box(M.stone, x + s * (w / 2 + .045), centerY, front + .018, .09, h + .12, .105);
  box(M.stone, x, y0 + h + .055, front + .018, w + .18, .09, .105);
  for (const yy of [centerY - .32, centerY + .30]) {
    box(M.accent, x, yy, faceZ + .039, w - .18, .035, .018);
    box(M.accent, x, yy + .12, faceZ + .039, .035, .21, .018);
  }
  cylinder(M.metal, x + .24, centerY, front + .075, .035, .035, { axis: 'z', seg: 8, res: 10 });
  box(M.metal, x + .24, centerY - .035, front + .105, .095, .025, .035);
  // Door-side lamp, enamel address plate and a small open/guide sticker.
  const signX = x + .62;
  box(M.metal, signX, 1.82, front + .045, .12, .20, .10);
  box(M.light, signX, 1.81, front + .102, .10, .12, .025);
  box(M.door, signX, 1.49, front + .045, .30, .34, .07);
  panel(M.labels, signX, 1.49, front + .084, .25, .28, '+z', [0, 0, .5, .5]);
  box(M.stone, signX, 1.19, front + .105, .32, .045, .04);
  // An individual threshold and shallow entry step.
  const approach = Math.min(entrance.z, g.D / 2 - .13);
  box(M.stone, x, .085, (front + approach) / 2, 1.16, .17, Math.max(.18, approach - front + .18));
  box(M.stone, x, .045, approach, 1.26, .09, .26);
}

function gableRoof(g, front, back, eave) {
  // The original ridge is slightly rearward; the main roof stops at the porch.
  const roofFront = g.D / 2 - .438, roofBack = -g.D / 2 + .04;
  const width = g.W - .08, depth = roofFront - roofBack, cz = (roofFront + roofBack) / 2;
  const run = depth / 2, slab = .075;
  // prism() models a real thickness; compensate for its small rise at the
  // ridge so the finished roof reaches (but never exceeds) catalog height.
  let rise = g.H - eave;
  for (let i = 0; i < 4; i++) rise = g.H - eave - slab / 2 * run / Math.hypot(run, rise);
  prism(M.roof, M.wall, 0, eave, cz, width, depth, rise, { ridge: 'x', slab, res: .65 });
  // The eaves, end fascia and ridge cap finish the original dark slate roof.
  for (const z of [-g.D / 2 + .035, roofFront - .035])
    box(M.roofEdge, 0, eave - .035, z, g.W, .10, .07);
  for (const x of [-g.W / 2 + .035, g.W / 2 - .035])
    box(M.roofEdge, x, eave - .035, cz, .07, .10, depth);
  box(M.roofEdge, 0, g.H - .035, cz, width * .42, .07, .11);
}

function face(material, pts, outward) {
  let p = pts;
  const u = p[1].map((v, i) => v - p[0][i]), v = p[2].map((q, i) => q - p[0][i]);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (n.reduce((s, q, i) => s + q * outward[i], 0) < 0) p = [...p].reverse();
  const a = p[0], b = p[1], c = p[2];
  const ab = b.map((q, i) => q - a[i]), ac = c.map((q, i) => q - a[i]);
  n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
  const len = Math.hypot(...n) || 1; n = n.map(q => q / len);
  const indices = p.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3];
  const positions = p.flat(), uvs = p.flatMap(q => [q[0], q[2]]);
  const part = { material, positions, normals: p.flatMap(() => n), uvs, indices,
    box: { min: [0, 1, 2].map(k => Math.min(...p.map(q => q[k]))), max: [0, 1, 2].map(k => Math.max(...p.map(q => q[k]))) } };
  // face() is only used for roofs, which sit a few centimetres above the main
  // walls. Their AO is baked by the shared builder like every other surface.
  allParts().push(part);
}

function hipRoof(g, front, back, eave) {
  const x = g.W / 2 - .10, zF = g.D / 2 - 1.175, zB = -g.D / 2;
  const cz = (zF + zB) / 2, ridgeHalf = g.W * .247, peak = g.H - .06;
  face(M.roof, [[-x, eave, zF], [x, eave, zF], [ridgeHalf, peak, cz], [-ridgeHalf, peak, cz]], [0, 1, 0]);
  face(M.roof, [[x, eave, zB], [-x, eave, zB], [-ridgeHalf, peak, cz], [ridgeHalf, peak, cz]], [0, 1, 0]);
  face(M.roof, [[-x, eave, zB], [-x, eave, zF], [-ridgeHalf, peak, cz]], [0, 1, 0]);
  face(M.roof, [[x, eave, zF], [x, eave, zB], [ridgeHalf, peak, cz]], [0, 1, 0]);
  // Ridge cap and eave rails make the hipped slopes legible at street distance.
  box(M.roofEdge, 0, g.H - .03, cz, ridgeHalf * 2 + .08, .06, .12);
  for (const z of [zB + .035, zF - .035])
    box(M.roofEdge, 0, eave - .035, z, g.W, .10, .07);
  for (const xx of [-g.W / 2 + .035, g.W / 2 - .035])
    box(M.roofEdge, xx, eave - .035, cz, .07, .10, zF - zB);
}

function foundation(g, front, back) {
  // Four narrow foundation courses, rather than a broad paving plate.
  const x = g.W / 2 - .14, depth = back < front ? front - back : g.D - .3;
  for (const z of [front - .025, back + .025]) box(M.stone, 0, .075, z, 2 * x, .15, .10);
  for (const xx of [-x, x]) box(M.stone, xx, .075, (front + back) / 2, .10, .15, depth);
  box(M.wood, 0, .085, (front + g.D / 2) / 2,
    g.W - .40, .17, g.D / 2 - front);
}

function canopy(g, front, entrance) {
  const depth = g.D / 2 - front - .075, y = g.B ? 2.20 : 2.12;
  const z = front + depth / 2, w = g.W - .24, outer = front + depth - .03;
  box(M.canopy, 0, y, z, w, .14, depth);
  box(M.roofEdge, 0, y - .075, outer - .012, w, .045, .035);
  for (const x of [-w / 2 + .18, w / 2 - .18]) {
    box(M.wood, x, (y - .12) / 2, outer - .035, .11, y - .12, .11);
    box(M.stone, x, .08, outer - .035, .18, .16, .18);
  }
  // B retains the original timber pergola extension along the left half.
  if (g.B) {
    const length = Math.min(.50, depth * .48);
    for (let i = 0; i < 5; i++) {
      const x = -w * .43 + i * w * .105;
      box(M.wood, x, y + .115, outer - length / 2, .075, .10, length);
    }
    box(M.wood, -w * .22, y + .18, outer - length + .04, w * .47, .055, .07);
  }
  // Small hanging Korean guidance plaque on the canopy fascia, set forward of
  // the roof edge to keep the artwork clear of the slate.
  const plaqueW = 1.6, plaqueY = y - .30, plaqueZ = outer + .038;
  box(M.door, entrance.x, plaqueY, outer + .014, plaqueW + .08, .25, .04);
  panel(M.labels, entrance.x, plaqueY, plaqueZ, plaqueW, .21, '+z', [.5, 0, .5, .5]);
  g.canopyDepth = depth;
}

function utilityDetails(g, front, back, eave) {
  // Downpipes hug the rear corners and terminate in small elbows at grade.
  for (const x of [-g.W / 2 + .15, g.W / 2 - .15]) {
    const px = x, z = back + .14, height = eave - .32;
    cylinder(M.roofEdge, px, height / 2 + .18, z, .035, height - .36, { seg: 8, res: 10 });
    for (const y of [.48, 1.5, height - .12]) box(M.metal, px, y, z + .02, .095, .035, .075);
    box(M.roofEdge, px, .12, z + .10, .035, .08, .23);
  }
  // Wall-mounted condenser on the left side; its brackets meet the wall.
  const acX = -g.W / 2 + .50, acY = g.B ? 1.42 : 1.36, acZ = front + .16;
  for (const dx of [-.17, .17]) box(M.metal, acX + dx, acY - .17, front + .08, .045, .05, .16);
  roundedBox(M.metal, acX, acY, acZ, .48, .40, .27, .025, { seg: 1, res: .18 });
  cylinder(M.stone, acX, acY, acZ + .143, .135, .025, { axis: 'z', seg: 10, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.roofEdge, acX + i * .043, acY, acZ + .16, .014, .24, .012);
  // Low-profile service box on the roof, kept well below the original ridge.
  if (g.B) {
    const z = back + .82, x = .9;
    const roofCenter = (g.D / 2 - 1.175 - g.D / 2) / 2;
    const roofRun = (g.D / 2 - 1.175 + g.D / 2) / 2;
    const roofY = eave + (g.H - .06 - eave) * (1 - Math.abs(z - roofCenter) / roofRun);
    const y = roofY + .15;
    box(M.metal, x, y, z, .72, .30, .48);
    for (let i = -2; i <= 2; i++) box(M.roofEdge, x + i * .12, y + .16, z, .035, .018, .38);
  } else {
    const z = back + .52, x = -.82;
    const roofCenter = (g.D / 2 - .438 - g.D / 2 + .04) / 2;
    const roofY = eave + (g.H - eave - .05) * (1 - Math.abs(z - roofCenter) / ((g.D - .478) / 2));
    box(M.metal, x, roofY + .13, z, .44, .24, .32);
    for (const dx of [-.12, 0, .12]) box(M.roofEdge, x + dx, roofY + .26, z, .025, .025, .24);
  }
}

function streetFurniture(g, front, entrance) {
  const porchZ = front + g.canopyDepth * .73;
  const benchX = g.W / 2 - .80, benchZ = porchZ - .06;
  // Three oak slats, paired legs and a small backrest.
  for (const x of [benchX - .42, benchX + .42]) {
    box(M.wood, x, .17, benchZ, .075, .30, .11);
    box(M.wood, x, .49, benchZ - .11, .07, .42, .08);
  }
  for (let i = -1; i <= 1; i++) box(M.wood, benchX, .34, benchZ + i * .09, .92, .055, .075);
  for (let i = 0; i < 2; i++) box(M.wood, benchX, .58 + i * .13, benchZ - .12, .94, .07, .07);
  // Two ceramic planters with stems and clear, broad leaves.
  for (const x of [-g.W / 2 + .34, g.W / 2 - .34]) {
    const z = porchZ + .02;
    cylinder(M.pot, x, .17, z, .15, .30, { seg: 10, res: 10 });
    cylinder(M.stone, x, .32, z, .16, .04, { seg: 10, res: 10 });
    box(M.leaf, x, .53, z, .035, .39, .035);
    for (let i = 0; i < 4; i++) {
      const angle = i * Math.PI / 2, lx = x + Math.cos(angle) * .10, lz = z + Math.sin(angle) * .10;
      const leaf = box(M.leaf, lx, .49 + (i % 2) * .08, lz, .17, .07, .065);
      transform(leaf, { rotY: -angle * 180 / Math.PI, rotZ: i % 2 ? 20 : -20, about: [lx, .49 + (i % 2) * .08, lz] });
    }
  }
  // Neighbourhood recycling bins tuck beside the porch without crossing the
  // building's width or depth.
  const binX = g.W / 2 - .34, binZ = front + .18;
  for (let i = 0; i < 2; i++) {
    const x = binX - i * .25;
    box(i ? M.accent : M.door, x, .34, binZ, .22, .58, .24);
    box(M.roofEdge, x, .65, binZ, .24, .06, .26);
    box(M.stone, x, .38, binZ + .124, .15, .04, .015);
  }
  // A little timber trail-map stand differentiates the learning/visitor sites.
  if (g.kind === 'guide') {
    const x = -g.W / 2 + .72, z = porchZ;
    box(M.wood, x, .45, z, .72, .78, .10);
    box(M.stone, x, .12, z, .78, .22, .22);
    box(M.door, x, .47, z + .06, .61, .55, .035);
    panel(M.labels, x, .47, z + .082, .56, .48, '+z', [.5, .5, .5, .5]);
  } else {
    // A short rail around a compact outdoor lesson notice at the porch edge.
    const x = entrance.x - .76, z = porchZ + .07;
    box(M.wood, x, .42, z, .46, .70, .08);
    box(M.stone, x, .08, z, .52, .16, .18);
    box(M.door, x, .50, z + .05, .35, .43, .035);
    panel(M.labels, x, .50, z + .073, .31, .38, '+z', [.5, .5, .5, .5]);
  }
}

async function textures(kind, B) {
  const titles = kind === 'forest'
    ? ['해안탐방 안내소', B ? '갯벌 · 해안길 안내' : '바다를 걷는 길']
    : ['탐조관찰소', B ? '철새 관찰 · 망원경 대여' : '새를 만나는 곳'];
  const bg = kind === 'forest' ? (B ? '#315f55' : '#496b43') : (B ? '#80503b' : '#3d6075');
  const icon = kind === 'forest'
    ? '<path d="M40 92Q65 70 90 92T140 92" stroke="#d7e8bd" stroke-width="11" fill="none"/><path d="M40 124Q65 102 90 124T140 124" stroke="#d7e8bd" stroke-width="11" fill="none"/><circle cx="118" cy="56" r="14" fill="#f0dea0"/>'
    : '<path d="M89 39C61 39 43 59 43 83C43 115 89 151 89 151C89 151 135 115 135 83C135 59 117 39 89 39Z" fill="#f0dea0"/><circle cx="89" cy="82" r="17" fill="#3d6075"/><path d="M74 120H104" stroke="#a96f48" stroke-width="7"/>';
  const titleSize = kind === 'forest' ? 46 : 53;
  const sign = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="224"><rect width="512" height="224" rx="12" fill="${bg}"/><rect x="6" y="6" width="500" height="212" rx="10" fill="none" stroke="#e8d19b" stroke-width="5"/>${icon}<text x="330" y="99" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${titleSize}" fill="#fff8e8">${titles[0]}</text><path d="M160 126H490" stroke="#e8d19b" stroke-width="3"/><text x="328" y="174" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="#f0dea0">${titles[1]}</text></svg>`, 512, 224);
  const labels = await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f7f1df"/><rect x="2" y="2" width="124" height="124" rx="8" fill="#496b43"/><text x="64" y="79" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="36" fill="#fff8e8">안내</text><rect x="130" y="2" width="124" height="124" rx="8" fill="#315f55"/><text x="192" y="79" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="34" fill="#fff8e8">12-3</text><rect x="2" y="130" width="124" height="124" rx="8" fill="#3d6075"/><text x="64" y="205" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="32" fill="#fff8e8">탐방로</text><rect x="130" y="130" width="124" height="124" rx="8" fill="#80503b"/><text x="192" y="205" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="32" fill="#fff8e8">관찰대</text></svg>', 256, 256);
  return [await roofTexture([108, 123, 128], { rows: 4, seed: 207, size: 128 }), sign, labels,
    await woodTexture('oak', { seed: 207, size: 128, marks: false })];
}

export default async function make(row, kind = 'forest') {
  const B = /-b-v1$/.test(row.short || row.id || '');
  const { w: W, d: D, h: H } = row;
  const g = { W, D, H, B, kind };
  const front = B ? D / 2 - .98 : D / 2 - .65;
  const back = B ? -D / 2 + .15 : -D / 2 + .30;
  const eave = B ? 3.18 : 2.52;
  const lowerFront = B ? [
    { c: -1.72, w: 1.06, h: 1.06, y: 1.27, axis: 'z', normal: 1, fixed: front },
    { c: 1.72, w: 1.06, h: 1.06, y: 1.27, axis: 'z', normal: 1, fixed: front }
  ] : [
    { c: -1.62, w: 1.10, h: .96, y: 1.34, axis: 'z', normal: 1, fixed: front },
    { c: 1.62, w: 1.10, h: .96, y: 1.34, axis: 'z', normal: 1, fixed: front }
  ];
  const windows = [...lowerFront];
  if (B) windows.push(
    { c: -1.72, w: 1.02, h: .72, y: 2.75, axis: 'z', normal: 1, fixed: front },
    { c: 1.72, w: 1.02, h: .72, y: 2.75, axis: 'z', normal: 1, fixed: front });
  windows.push(
    { c: -1.62, w: B ? 1.04 : 1.02, h: B ? 1.00 : .94, y: B ? 1.25 : 1.34, axis: 'z', normal: -1, fixed: back },
    { c: 1.62, w: B ? 1.04 : 1.02, h: B ? 1.00 : .94, y: B ? 1.25 : 1.34, axis: 'z', normal: -1, fixed: back });
  if (B) windows.push(
    { c: -1.62, w: .98, h: .70, y: 2.75, axis: 'z', normal: -1, fixed: back },
    { c: 1.62, w: .98, h: .70, y: 2.75, axis: 'z', normal: -1, fixed: back });
  const sideC = [(front + back) / 2 - .95, (front + back) / 2 + .95];
  for (const xSide of [-1, 1]) for (const c of sideC) {
    windows.push({ c, w: .86, h: .93, y: 1.34, axis: 'x', normal: xSide, fixed: xSide * (W / 2 - .04) });
    if (B) windows.push({ c, w: .78, h: .68, y: 2.75, axis: 'x', normal: xSide, fixed: xSide * (W / 2 - .04) });
  }
  const entrance = row.entrance || { x: 0, z: D / 2 - .13, nx: 0, nz: 1 };
  if (entrance.nx !== 0 || entrance.nz !== 1) throw Error('L17 entrance must face +z');
  const doorHole = { lo: entrance.x - .46, hi: entrance.x + .46, y0: .18, y1: B ? 2.01 : 1.96 };
  const frontHoles = [...windows.filter(v => v.axis === 'z' && v.normal > 0).map(hole), doorHole];
  const backHoles = windows.filter(v => v.axis === 'z' && v.normal < 0).map(hole);

  foundation(g, front, back);
  // Interior finish beneath the windows; walls remain closed except for the
  // original-style framed apertures and the one real entrance door.
  box(M.accent, 0, .235, (front + back) / 2, W - .60, .11, back - front - .50);
  wall('z', front, -W / 2 + .04, W / 2 - .04, .18, eave, frontHoles, M.wall, 1);
  wall('z', back, -W / 2 + .04, W / 2 - .04, .18, eave, backHoles, M.wall, -1);
  for (const s of [-1, 1]) {
    const sideWindows = windows.filter(v => v.axis === 'x' && Math.sign(v.normal) === s).map(hole);
    wall('x', s * (W / 2 - .04), back, front, .18, eave, sideWindows, M.wall, s);
  }
  for (const w of windows) windowUnit(g, w);

  if (B) hipRoof(g, front, back, eave);
  else gableRoof(g, front, back, eave);
  canopy(g, front, entrance);
  door(g, entrance, front);

  // Name board stands just above the front canopy, separated from the wall.
  const signY = B ? 2.46 : 2.40, signW = kind === 'forest' ? 2.02 : 2.30;
  const wallFront = front + .095;
  box(M.door, 0, signY, wallFront + .045, signW + .13, .48, .10);
  panel(M.sign, 0, signY, wallFront + .101, signW, .42, '+z');

  // Side address tag, modest eaves gutter, and a warm entry marker.
  for (const x of [-W / 2 + .20, W / 2 - .20])
    box(M.roofEdge, x, eave - .11, (front + back) / 2, .07, .045, front - back);
  utilityDetails(g, front, back, eave);
  streetFurniture(g, front, entrance);
  const wallColour = kind === 'forest'
    ? (B ? [180, 124, 38] : [166, 104, 24])
    : (B ? [168, 90, 44] : [172, 110, 30]);
  const trimColour = B
    ? (kind === 'forest' ? [226, 239, 219] : [247, 224, 194])
    : (kind === 'forest' ? [244, 228, 191] : [248, 238, 207]);
  const doorColour = kind === 'forest'
    ? (B ? [31, 76, 76] : [35, 75, 52])
    : (B ? [111, 53, 43] : [27, 78, 91]);
  const canopyColour = [54, 70, 76]; // the original dark slate canopy is retained
  const accentColour = kind === 'forest'
    ? (B ? [87, 128, 103] : [128, 111, 73])
    : (B ? [116, 83, 68] : [85, 126, 126]);
  return {
    materials: [
      { name: 'Flat warm Korean exterior render', color: rgba(wallColour) },
      { name: 'Cream stone sills and foundation', color: rgba(trimColour) },
      { name: 'Original dark slate roof tiles', texture: 0 },
      { name: 'Slate gutters and roof edge', color: [.23, .29, .31, 1] },
      { name: 'Original slate front canopy', color: [...canopyColour.map(v => v / 255), 1] },
      { name: 'Saturated entrance door and sign backing', color: [...doorColour.map(v => v / 255), 1] },
      { name: 'Matte grey metal utilities', color: [.34, .38, .39, 1] },
      { name: 'Flat original pale mint glazing', color: [.48, .71, .68, 1] },
      { name: 'Warm doorway lamp', color: rgba(PALETTE.butter) },
      { name: 'Korean building nameboard', texture: 1 },
      { name: 'Wayfinding and number labels', texture: 2 },
      { name: 'Oak porch and bench timber', texture: 3 },
      { name: 'Sage garden leaves', color: rgba(B ? PALETTE.sage : [104, 151, 87]) },
      { name: 'Glazed outdoor planters', color: rgba(B ? PALETTE.peach : PALETTE.clay) },
      { name: 'Coloured interior shadows and accents', color: rgba(accentColour) }
    ],
    textures: await textures(kind, B),
    bake: { strength: .15 }
  };
}

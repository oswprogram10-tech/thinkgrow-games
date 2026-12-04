// C13 neighbourhood repair shops. The original hipped A roof, and B's two
// storeys, post canopy, parapet and offset gabled rooftop hut are retained.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';
import { bundleTextures, LABELS } from './_bundle-bld067-textures.mjs';

const linear = (c) => [...c.map((v) => {
  const s = v / 255;
  return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
}), 1];

function faceMesh(material, faces, uv = 1) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (const face of faces) {
    const [a, b, c] = face;
    const u = b.map((v, k) => v - a[k]), v = c.map((v, k) => v - a[k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(...n), base = positions.length / 3;
    for (const p of face) {
      positions.push(...p); normals.push(...n.map((x) => x / len));
      uvs.push(p[0] / uv, (Math.abs(n[1]) > Math.abs(n[2]) ? p[2] : p[1]) / uv);
    }
    for (let i = 1; i < face.length - 1; i++) indices.push(base, base + i, base + i + 1);
  }
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function atlasDecal(material, x, y, z, w, h, tile, facing = '+z', size = [512, 256]) {
  const part = decal(material, x, y, z, w, h, facing);
  part.uvs = part.uvs.map((v, i) => (tile[i % 2] + v * tile[2 + i % 2]) / size[i % 2]);
  return part;
}

function beam(material, a, b, thick = .035) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz);
  const part = box(material, 0, 0, 0, thick, len, thick);
  const rotZ = -Math.atan2(dx, Math.hypot(dy, dz)) * 180 / Math.PI;
  const rotX = Math.atan2(dz, dy) * 180 / Math.PI;
  // All braces in this bundle lie in an x/y or y/z plane.
  transform(part, { rotX, rotZ, move: a.map((v, i) => (v + b[i]) / 2) });
  return part;
}

export async function makeShop(row, kind) {
  const expanded = row.h > 4, shoeShop = kind === 'shoe';
  const { w: W, d: D, h: H } = row;
  const entrance = row.entrance ?? { x: 0, z: D / 2 - .25, nx: 0, nz: 1 };
  const cx = expanded ? -.1375 : 0;
  const bw = W - (expanded ? .775 : .5);
  const back = -D / 2 + .25, front = entrance.z - (expanded ? .9 : .65);
  const bd = front - back, cz = (front + back) / 2;
  const left = cx - bw / 2, right = cx + bw / 2;
  const wallTop = expanded ? 4.13 : 2.63, canopyY = expanded ? 2.15 : 1.95;
  const materials = [];
  const mat = (name, c) => materials.push({ name, color: linear(c) }) - 1;
  const wall = mat('Flat painted render', shoeShop ? (expanded ? PALETTE.peach : PALETTE.butter) : (expanded ? PALETTE.lilac : PALETTE.mint));
  const trim = mat('Ivory window joinery', PALETTE.ivory);
  const foundation = mat('Warm sandstone plinth and steps', PALETTE.sand);
  const accent = mat('Repair shop painted joinery', expanded ? (shoeShop ? PALETTE.navy : PALETTE.teal) : (shoeShop ? PALETTE.teal : PALETTE.navy));
  const awning = mat('Canopy enamel', expanded ? (shoeShop ? PALETTE.clay : PALETTE.teal) : PALETTE.sage);
  const dark = mat('Dark brackets and grilles', PALETTE.charcoal);
  const brass = mat('Warm brass fittings', PALETTE.brass);
  const metal = mat('Matte galvanised utilities', PALETTE.steel);
  const leaf = mat('Plant foliage', PALETTE.sage);
  const leaf2 = mat('Deep plant foliage', PALETTE.teal);
  const pot = mat('Terracotta flower pots', PALETTE.clay);
  const soil = mat('Potting soil and soles', WOODS.walnut.base.map((v) => v * .6));
  const cream = mat('Warm lamp glass and clock faces', PALETTE.cream);
  const leather = mat('Walnut leather', WOODS.walnut.base);
  const pink = mat('Flowers and leather trim', PALETTE.blush);
  const glass = materials.push({ name: 'Original clean opaque jade glazing', color: [.347, .624, .558, 1] }) - 1;
  const wood = materials.push({ name: 'Oak workshop timber', texture: 2 }) - 1;
  const roof = materials.push({ name: 'Blue slate roof', texture: 3 }) - 1;
  const flatRoof = materials.push({ name: 'Original flat slate roof finish', color: [.122, .178, .202, 1] }) - 1;
  const labels = materials.push({ name: 'Shared Korean neighbourhood sign atlas', texture: 0 }) - 1;
  const display = materials.push({ name: 'Merchandise visible behind flat jade windows', texture: 1 }) - 1;

  const tile = (key, x, y, z, w, h, facing = '+z') => atlasDecal(labels, x, y, z, w, h, LABELS[key], facing);
  const round = (m, x, y, z, w, h, d, r = .015) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10 });
  const cyl = (m, x, y, z, r, h, axis = 'y', seg = 10) => cylinder(m, x, y, z, r, h, { axis, seg, res: 10 });

  // Foundation stays immediately under the original building, without a plaza.
  box(foundation, cx, .09, cz, bw + .15, .18, bd + .15);
  box(wall, cx, (.18 + wallTop) / 2, cz, bw, wallTop - .18, bd);
  box(trim, cx, .30, front + .014, bw, .075, .028);
  for (const x of [left + .065, right - .065]) box(trim, x, 1.12, front + .022, .09, 1.7, .044);

  function windowAt(x, y, z, w, h, facing = '+z', merchandise = true) {
    const start = allParts().length;
    const border = .065, t = .035;
    box(glass, 0, y, .071, w, h, .024);
    if (merchandise) atlasDecal(display, 0, y, .089, w, h, [0, shoeShop ? 0 : 128, 256, 128], '+z', [256, 256]);
    for (const sx of [-1, 1]) box(trim, sx * (w / 2 + border / 2), y, .075, border, h + 2 * border, .075);
    for (const sy of [-1, 1]) box(trim, 0, y + sy * (h / 2 + border / 2), .075, w, border, .075);
    box(trim, 0, y, .115, t, h, .024);
    box(trim, 0, y - h * .045, .115, w, t, .024);
    box(trim, 0, y - h / 2 - .07, .10, w + .22, .07, .19);
    const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
    for (const part of allParts().slice(start)) transform(part, { rotY, move: [x, 0, z] });
  }

  const frontGlassW = bw * (expanded ? .24 : .24), frontGlassH = 1.08;
  const windowXs = [cx - bw * .31, cx + bw * .30];
  for (const x of windowXs) windowAt(x, 1.155, front, frontGlassW, frontGlassH);
  for (const z of [back + bd * .23, back + bd * .72]) windowAt(right, 1.14, z, .65, .85, '+x');

  // A shallow entrance bay connects the existing front wall to the catalog door
  // position, and is sheltered by the original canopy.
  const doorW = .76, doorBottom = .14, doorH = expanded ? 1.79 : 1.68;
  const bayDepth = entrance.z - front, bayTop = canopyY - .03;
  for (const sx of [-1, 1]) {
    box(wood, entrance.x + sx * .46, (.14 + bayTop) / 2, front + bayDepth / 2, .085, bayTop - .14, bayDepth);
    box(trim, entrance.x + sx * .415, (.14 + bayTop) / 2, entrance.z + .015, .07, bayTop - .14, .09);
  }
  box(trim, entrance.x, bayTop - .035, entrance.z + .005, .9, .07, .11);
  box(accent, entrance.x, doorBottom + doorH / 2, entrance.z - .028, doorW, doorH, .056);
  box(glass, entrance.x, doorBottom + doorH * .72, entrance.z + .007, doorW - .16, doorH * .40, .014);
  for (const sx of [-1, 0, 1]) box(brass, entrance.x + sx * .23, doorBottom + doorH / 2, entrance.z + .025, .018, doorH - .16, .025);
  box(brass, entrance.x + .26, .92, entrance.z + .061, .035, .21, .055);
  box(wood, entrance.x, .08, front + bayDepth / 2, .85, .12, bayDepth);
  box(foundation, entrance.x, .04, entrance.z + .11, 1.02, .08, .22);
  box(foundation, entrance.x, .10, entrance.z + .055, .92, .08, .15);
  tile('open', entrance.x, 1.40, entrance.z + .020, .29, .073);
  const numberX = entrance.x + .63;
  round(accent, numberX, 1.62, front + .07, .35, .145, .075, .01);
  tile(shoeShop ? 'shoeNumber' : 'clockNumber', numberX, 1.62, front + .112, .31, .092);

  // Main sign keeps its original location, with visible wall brackets.
  const signY = expanded ? 2.705 : 2.545, signZ = front + .395;
  for (const sx of [-1, 1]) box(dark, cx + sx * .58, signY - .05, front + .20, .04, .30, .40);
  round(accent, cx, signY, signZ, 1.86, .75, .09, .022);
  tile(kind, cx, signY + .085, signZ + .049, 1.75, .39);
  tile(shoeShop ? 'shoeService' : 'clockService', cx, signY - .22, signZ + .049, 1.70, .19);

  // Original roof forms and dimensions.
  if (!expanded) {
    const x = W / 2 - .05, zb = -D / 2 + .05, zf = front + .20;
    const rz = (zb + zf) / 2, rx = x / 2;
    const a = [-x, 2.63, zf], b = [x, 2.63, zf], c = [x, 2.63, zb], d = [-x, 2.63, zb];
    const l = [-rx, H, rz], r = [rx, H, rz];
    faceMesh(roof, [[a, b, r, l], [b, c, r], [c, d, l, r], [d, a, l]], 1.7);
    for (const z of [zb, zf]) box(accent, 0, 2.63, z, 2 * x, .12, .10);
    for (const sx of [-1, 1]) box(accent, sx * x, 2.63, rz, .10, .12, zf - zb);
    // A small rear vent ends below the original ridge height.
    const ventX = -W * .34, ventZ = zb + .45;
    const ventBase = 2.63 + (H - 2.63) * .45 / ((zf - zb) / 2);
    cyl(metal, ventX, ventBase + .10, ventZ, .065, .24);
    cyl(accent, ventX, ventBase + .235, ventZ, .105, .055);
  } else {
    box(flatRoof, cx, 4.195, cz, bw + .40, .13, bd + .40);
    for (const sx of [-1, 1]) box(wall, cx + sx * (bw / 2 + .20), 4.27, cz, .10, .28, bd + .40);
    for (const z of [back - .20, front + .20]) box(wall, cx, 4.27, z, bw + .40, .28, .10);
    const hx = cx - bw * .25, hz = back + bd * .30, hw = bw * .36, hd = bd * .55;
    box(foundation, hx, 4.22, hz, hw + .15, .16, hd + .15);
    box(wall, hx, 4.625, hz, hw, .65, hd);
    const xa = hx - hw / 2 - .20, xb = hx + hw / 2 + .20;
    const za = hz - hd / 2 - .20, zb = hz + hd / 2 + .20;
    const a = [xa, 4.95, zb], b = [xb, 4.95, zb], c = [xb, 4.95, za], d = [xa, 4.95, za];
    const l = [xa, 5.65, hz], r = [xb, 5.65, hz];
    faceMesh(roof, [[a, b, r, l], [c, d, l, r], [d, a, l], [b, c, r]], 1.2);
    for (const z of [za, zb]) box(accent, hx, 4.895, z, hw + .40, .11, .09);
    box(accent, hx, (5.65 + H) / 2, hz, hw + .40, H - 5.65, .10);
    for (const xx of [xa + .025, xb - .025]) {
      beam(accent, [xx, 4.94, za], [xx, 5.65, hz], .055);
      beam(accent, [xx, 5.65, hz], [xx, 4.94, zb], .055);
    }
    // Water tank and hut fittings stay below the landmark roof ridge.
    const tankX = cx + bw * .29, tankZ = back + bd * .32;
    box(dark, tankX, 4.30, tankZ, .66, .08, .65);
    cyl(metal, tankX, 4.63, tankZ, .29, .58, 'y', 12);
    cyl(accent, tankX, 4.93, tankZ, .305, .06, 'y', 12);
    for (const yy of [4.42, 4.78]) cyl(trim, tankX, yy, tankZ, .294, .035, 'y', 12);
    cyl(metal, tankX + .19, 4.44, tankZ + .31, .035, .38);
    box(accent, hx + hw * .22, 4.58, hz + hd / 2 + .015, .43, .48, .035);
    for (let i = 0; i < 5; i++) box(trim, hx + hw * .22, 4.41 + i * .075, hz + hd / 2 + .04, .35, .025, .035);
    for (const x of [...windowXs, cx]) windowAt(x, 3.555, front, bw * .20, .62);
    const sideWindowZ = back + bd * .60;
    windowAt(right, 3.555, sideWindowZ, .92, .62, '+x', false);
    box(wood, right + .15, 3.12, sideWindowZ, .20, .14, .96);
    box(soil, right + .15, 3.195, sideWindowZ, .17, .018, .89);
    for (let i = 0; i < 4; i++) {
      const z = sideWindowZ -.32 + i * .21;
      box(leaf2, right + .15, 3.25, z, .10, .12, .13);
      cyl(pink, right + .15, 3.325, z, .044, .045);
    }
  }

  // Shallow striped canopy; B retains its full wraparound and 10 cm posts.
  const awLeft = expanded ? left - .225 : left - .10;
  const awRight = expanded ? right + .225 : right + .10;
  const awFront = D / 2, awBack = front - .02;
  box(awning, (awLeft + awRight) / 2, canopyY + .065, (awBack + awFront) / 2, awRight - awLeft, .13, awFront - awBack);
  const stripes = expanded ? 15 : 13;
  for (let i = 0; i < stripes; i++) {
    const sw = (awRight - awLeft) / stripes;
    if (i % 2 === 0) box(trim, awLeft + (i + .5) * sw, canopyY + .133, (awBack + awFront) / 2, sw * .46, .006, awFront - awBack - .02);
  }
  box(awning, (awLeft + awRight) / 2, canopyY + .018, awFront - .028, awRight - awLeft, .14, .056);
  if (expanded) {
    for (const x of [awLeft + .10, awRight - .10]) {
      box(wood, x, canopyY / 2, awFront - .10, .10, canopyY, .10);
      beam(brass, [x, canopyY - .36, awFront - .10], [x, canopyY, awFront - .46], .035);
    }
    const sideBack = back - .125, sideFront = front + .125;
    box(awning, right + .20, canopyY + .065, (sideBack + sideFront) / 2, .65, .13, sideFront - sideBack);
    for (let i = 0; i < 9; i++) box(trim, right + .20, canopyY + .133, sideBack + (i + .5) * (sideFront - sideBack) / 9, .63, .006, .055);
    for (const z of [back + .22, front - .20]) beam(brass, [right + .01, canopyY - .30, z], [right + .50, canopyY, z], .04);
  } else {
    for (const x of [left + .22, right - .22]) beam(wood, [x, canopyY - .34, front + .01], [x, canopyY, front + .50], .045);
  }

  function lamp(x, y, z, facing = '+z') {
    const start = allParts().length;
    box(dark, 0, y, .025, .09, .19, .05);
    box(dark, 0, y + .065, .085, .035, .035, .14);
    cyl(cream, 0, y - .025, .14, .065, .13);
    cyl(accent, 0, y + .055, .14, .080, .035);
    for (const part of allParts().slice(start)) transform(part, { rotY: facing === '-z' ? 180 : 0, move: [x, 0, z] });
  }
  lamp(entrance.x - .66, expanded ? 1.88 : 1.74, front);

  // Original left-hand street work counter, now with actual trade equipment.
  const counterX = cx - bw * .32, counterZ = front + .58;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(dark, counterX + sx * .42, .12, counterZ + sz * .17, .06, .24, .06);
  round(wood, counterX, .43, counterZ, 1.0, .54, .45, .012);
  box(leather, counterX, .725, counterZ, 1.04, .05, .49);
  box(accent, counterX, .43, counterZ + .235, .86, .28, .025);
  tile(shoeShop ? 'shoeBoard' : 'clockBoard', counterX, .43, counterZ + .252, .81, .24);
  for (const x of [counterX - .30, counterX + .15]) box(brass, x, .63, counterZ + .249, .18, .018, .025);

  function modelShoe(x, y, z, scale = 1, m = leather) {
    round(m, x + .035 * scale, y + .075 * scale, z, .34 * scale, .12 * scale, .15 * scale, .02 * scale);
    round(m, x - .09 * scale, y + .14 * scale, z, .12 * scale, .16 * scale, .14 * scale, .018 * scale);
    box(soil, x + .035 * scale, y + .014 * scale, z, .36 * scale, .028 * scale, .16 * scale);
    box(brass, x, y + .144 * scale, z, .022 * scale, .015 * scale, .15 * scale);
  }

  function clockFace(x, y, z, radius, facing = '+z') {
    const start = allParts().length;
    cyl(accent, 0, y, 0, radius + .035, .065, 'z', 16);
    cyl(cream, 0, y, .037, radius, .016, 'z', 16);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      const tick = box(brass, Math.sin(a) * radius * .80, y + Math.cos(a) * radius * .80, .051, .012, radius * .14, .008);
      transform(tick, { rotZ: -i * 30, about: [Math.sin(a) * radius * .80, y + Math.cos(a) * radius * .80, .051] });
    }
    box(dark, 0, y + radius * .24, .061, .015, radius * .56, .010);
    const hand = box(dark, radius * .18, y + radius * .09, .073, radius * .43, .018, .010);
    transform(hand, { rotZ: 25, about: [0, y, .073] });
    cyl(brass, 0, y, .083, .025, .012, 'z', 8);
    for (const part of allParts().slice(start)) transform(part, { rotY: facing === '+x' ? 90 : 0, move: [x, 0, z] });
  }
  if (shoeShop) {
    modelShoe(counterX - .19, .75, counterZ, 1.15);
    modelShoe(counterX + .29, .75, counterZ - .03, .72, accent);
    box(brass, counterX - .37, .82, counterZ -.10, .028, .14, .028);
    box(dark, counterX - .37, .90, counterZ -.10, .16, .04, .05);
  } else {
    clockFace(counterX -.15, 1.0, counterZ + .03, .20);
    box(wood, counterX -.15, .785, counterZ + .03, .48, .07, .19);
    box(brass, counterX + .31, .82, counterZ, .18, .12, .15);
    box(cream, counterX + .31, .89, counterZ, .14, .018, .11);
    // A real clock replaces the original generic crossed-tool marker.
    box(dark, right + .095, 2.30, back + bd * .65, .19, .055, .055);
    clockFace(right + .155, 2.29, back + bd * .65, .22, '+x');
  }

  // Service entrance and a small rear workshop window.
  const backDoorX = cx - bw * .29;
  box(trim, backDoorX, .95, back -.035, .81, 1.57, .07);
  box(accent, backDoorX, .91, back -.084, .65, 1.45, .042);
  for (const x of [-.20, 0, .20]) box(brass, backDoorX + x, .91, back -.109, .016, 1.28, .016);
  box(brass, backDoorX -.22, .92, back -.135, .035, .16, .045);
  box(foundation, backDoorX, .065, back -.10, .85, .13, .20);
  tile('workshop', backDoorX, 1.86, back -.018, .50, .125, '-z');
  lamp(backDoorX + .60, 1.65, back, '-z');
  windowAt(cx + bw * .19, expanded ? 2.85 : 1.44, back, .89, .61, '-z', false);

  // Wall-mounted AC on two attached brackets, with an exposed fan and conduit.
  const acX = left - .13, acZ = back + bd * .35, acY = expanded ? 2.8 : 1.58;
  const acStart = allParts().length;
  round(metal, 0, acY, .11, .74, .44, .20, .025);
  cyl(dark, -.14, acY, .218, .155, .020, 'z', 12);
  cyl(metal, -.14, acY, .235, .116, .008, 'z', 12);
  for (const angle of [0, 60, 120]) {
    const grille = box(trim, -.14, acY, .245, .255, .012, .004);
    transform(grille, { rotZ: angle, about: [-.14, acY, .245] });
  }
  for (let i = 0; i < 5; i++) box(trim, .20, acY -.14 + i * .07, .225, .20, .018, .018);
  for (const x of [-.26, .26]) {
    box(dark, x, acY -.29, .11, .045, .045, .22);
    box(dark, x, acY -.20, .012, .045, .22, .024);
  }
  for (const part of allParts().slice(acStart)) transform(part, { rotY: -90, move: [left, 0, acZ] });
  cyl(trim, acX -.03, acY -.57, acZ + .34, .028, .68);
  box(trim, acX / 2 + left / 2, acY -.23, acZ + .34, Math.abs(acX - left) + .08, .055, .055);
  box(trim, left -.08, acY -.91, acZ + .34, .16, .055, .055);

  // Narrow gutters and pipes, with the original roof silhouette still visible.
  for (const x of [left + .09, right - .09]) {
    const pipeZ = back -.065;
    cyl(metal, x, (wallTop + .08) / 2, pipeZ, .034, wallTop -.08);
    box(metal, x, wallTop -.07, back -.015, .068, .068, .13);
    for (const y of [.40, wallTop -.52]) box(accent, x, y, back -.043, .09, .045, .10);
  }
  box(metal, cx, wallTop -.02, back -.07, bw, .065, .065);

  function plant(x, z, tall = false) {
    const r = tall ? .18 : .145, ph = tall ? .31 : .25;
    cyl(pot, x, ph / 2, z, r, ph);
    cyl(soil, x, ph -.012, z, r -.019, .025);
    cyl(pot, x, ph -.02, z, r + .02, .055);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      const tip = [x + Math.sin(a) * r * .8, ph + .16 + (i % 2) * .13, z + Math.cos(a) * r * .8];
      beam(leaf2, [x, ph -.01, z], tip, .018);
      const p = box(i % 2 ? leaf : leaf2, ...tip, .14, .075, .07);
      transform(p, { rotY: i * 60, rotZ: (i % 2 ? -1 : 1) * 22, about: tip });
    }
    if (!tall) for (const sx of [-1, 1]) cyl(pink, x + sx * .06, ph + .32, z, .045, .04);
  }
  plant(cx + bw * .39, front + .42, true);
  plant(entrance.x + .66, front + .31);

  // Small side bench and a lidded recycling bin add street life within bounds.
  const benchZ = back + bd * .72, benchX = left -.134;
  for (const z of [benchZ -.30, benchZ + .30]) {
    box(dark, benchX, .22, z, .23, .44, .045);
    box(dark, benchX -.055, .55, z, .035, .60, .045);
  }
  for (const xx of [-.07, .015, .10]) box(wood, benchX + xx, .46, benchZ, .065, .065, .78);
  for (const yy of [.66, .80]) box(wood, benchX -.07, yy, benchZ, .055, .09, .78);
  const binX = cx + bw * .36, binZ = back -.13;
  cyl(accent, binX, .25, binZ, .10, .50);
  cyl(metal, binX, .515, binZ, .115, .045);
  box(dark, binX, .54, binZ, .13, .035, .04);

  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

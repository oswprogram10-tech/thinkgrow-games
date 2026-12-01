import { soft, tube, line, wire, screw, flat, decal, allParts } from './_bundle-prp082-geometry.mjs';
import { materialsFor, M, PRINTS } from './_bundle-prp082-materials.mjs';

function print(key, x, y, z, w, h, facing = '+z') {
  const [u, v, a, b] = PRINTS[key];
  const part = decal(M.PRINT, x, y, z, w, h, facing);
  part.uvs = part.uvs.map((value, i) => i % 2 ? (v + value * b) / 256 : (u + value * a) / 512);
  return part;
}

function rack({ w: W, d: D, h: H }, original) {
  const tx = W * .0316, tz = D * .0566, th = .03118;
  const xCorner = W / 2 - tx / 2, zCorner = D / 2 - tz / 2;
  const rod = .0081, silver = M.STEEL;
  for (const side of [-1, 1]) {
    soft(M.FRAME, 0, th / 2, side * zCorner, W - tx, th, tz, .005, { res: .30 });
    soft(M.FRAME, side * xCorner, th / 2, 0, tx, th, D - tz, .005, { res: .30 });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * xCorner, z = sz * zCorner;
    tube(M.FRAME, x, (H + .021) / 2, z, rod, H - .021, { res: .30 });
    // Adjustable suspension ferrules, visible screw, and a flush ceiling plate.
    soft(M.FRAME, x, .040, z, .027, .032, .027, .004);
    tube(silver, x, H - .022, z, .012, .012);
    tube(M.FRAME, x, H - .006, z, .016, .012);
    screw(silver, M.SEAL, x, .043, z + sz * .0144, sz > 0 ? '+z' : '-z');
    screw(silver, M.SEAL, x - sx * .029, .032, z, 'up');
    // Tiny bright weld line and a protective underside corner pad.
    soft(silver, x - sx * .017, .030, z, .025, .003, .018, .001);
    soft(M.FRAME, x, .006, z, tx * .92, .012, tz * .92, .003);
  }
  // The original hooks lie in the x/y plane at z=0, all turning toward +x.
  // A narrow rail joins their roots while retaining the open rectangular frame.
  soft(M.FRAME, 0, .014, 0, W - tx, .022, .023, .004, { res: .3 });
  for (const side of [-1, 1]) {
    soft(silver, side * (xCorner - .004), .024, 0, .034, .024, .038, .003);
    screw(silver, M.SEAL, side * (xCorner - .004), .037, 0, 'up');
  }
  const count = original.hooks;
  const start = count === 6 ? -.443 : -.400;
  const step = count === 6 ? .17808 : .2016;
  const sx = W / (count === 6 ? 1.207 : 1.0931);
  const arm = count === 6 ? .143 : .129;
  for (let i = 0; i < count; i++) {
    const root = (start + step * i) * sx;
    const right = Math.min(root + arm * sx, W / 2 - .014);
    const bend = right - .025;
    soft(M.FRAME, root, .026, 0, .036, .029, .040, .004);
    screw(silver, M.SEAL, root, .042, -.010, 'up', .003);
    wire(M.FRAME, [[root, .024, 0], [root + .045, .043, 0], [bend - .024, .064, 0],
      [bend, .080, 0], [right - .008, .103, 0], [right, .129, 0]], .010);
    // Same blue-grey colour on the contact sleeve, with separate end seams.
    wire(M.FRAME, [[root + .033, .038, 0], [root + .059, .049, 0], [bend - .018, .069, 0]], .0127);
    line(silver, [right - .007, .104, 0], [right - .006, .110, 0], .0112);
    line(M.IVORY, [right - .005, .111, 0], [right + .001, .132, 0], .0114, 8, { bevel: .003 });
    print(`n${i + 1}`, root, .025, .0207, .025, .025);
    print(`n${i + 1}`, root, .025, -.0207, .025, .025, '-z');
  }
  soft(M.IVORY, 0, .042, D / 2 - .0125, .250, .070, .021, .007);
  print('rack', 0, .042, D / 2 - .0017, .239, .059);
  print('care', 0, .042, D / 2 - .0233, .239, .059, '-z');
  for (const side of [-1, 1]) screw(silver, M.SEAL, side * .115, .042, D / 2 - .0014, '+z', .0027);
}

function cabinet({ w: W, d: D, h: H }, original) {
  const sx = W / 1.3, sz = D / .468, n = original.doors;
  const back = -D / 2, caseFront = .166 * sz, caseDepth = caseFront - back;
  const middleZ = (caseFront + back) / 2, t = .045, pitch = .41375;
  const side = t * sx, bay = W / n;

  // The original alternates warm tan side/back panels with cream horizontal
  // shelves. The four levels and full-height vertical divisions are unchanged.
  for (let r = 0; r < 5; r++) {
    const y = t / 2 + r * pitch;
    soft(M.IVORY, 0, y, middleZ, W, t, caseDepth, .006, { res: .35, uv: .48 });
    // A fine edge-band joint underneath the original cream shelf nose.
    decal(M.EDGE, 0, y - .017, caseFront + .0004, W - side * .4, .0011, '+z');
  }
  for (let r = 0; r < 4; r++) {
    const low = t + r * pitch, high = (r + 1) * pitch;
    const height = high - low;
    for (const sign of [-1, 1]) {
      soft(M.WOOD, sign * (W / 2 - side / 2 - .0015), (low + high) / 2, middleZ, side, height, caseDepth, .006, { res: .40, uv: .95 });
    }
    soft(M.WOOD, 0, (low + high) / 2, back + .017, W - side * 2, height, .032, .005, { res: .40, uv: .95 });
    // Recessed side/back join lines and visible assembly screws on the rear.
    for (const sign of [-1, 1]) {
      screw(M.STEEL, M.SEAL, sign * (W / 2 - .070), low + .047, back + .0014, '-z', .0035);
      screw(M.STEEL, M.SEAL, sign * (W / 2 - .0014), low + .050, back + .075, sign > 0 ? '+x' : '-x', .0033);
    }
  }
  for (let c = 1; c < n; c++) {
    soft(M.WOOD, -W / 2 + c * bay, H / 2, middleZ, side, H - t * 2, caseDepth - .003, .005, { res: .65, uv: .95 });
  }
  // Short breathing slots are inset into both side panels, safely behind the
  // original front. Their dark wood tone reads as a shallow milled recess.
  for (const sign of [-1, 1]) for (let i = 0; i < 4; i++) {
    decal(M.EDGE, sign * (W / 2 - .00135), 1.535 + i * .014, back + .112, .090 * sz, .003, sign > 0 ? '+x' : '-x');
  }

  const doorZ = .178 * sz, frameDepth = .035 * sz;
  const frameFront = doorZ + frameDepth / 2, outerInset = .0125 * sx;
  const frameWidth = .035 * sx;
  for (let c = 0; c < n; c++) {
    const cx = -W / 2 + (c + .5) * bay;
    const doorW = bay - outerInset * 2, doorH = H - .025;
    const left = cx - doorW / 2 + frameWidth / 2;
    const right = cx + doorW / 2 - frameWidth / 2;
    // A very fine gasket sits behind each blue-grey door, including its seam.
    for (const xx of [left, right]) {
      flat(M.SEAL, xx, H / 2, doorZ - frameDepth / 2, frameWidth + .003, doorH - .009, .003);
      soft(M.FRAME, xx, H / 2, doorZ, frameWidth, doorH, frameDepth, .005, { res: .85 });
    }
    for (const yy of [.0305, H - .0305]) {
      soft(M.FRAME, cx, yy, doorZ, doorW - frameWidth * 1.4, .035, frameDepth, .005, { res: .4 });
    }
    // Opaque glass uses an interior atlas, with dishes, shelf shadows and a few
    // reflection streaks; the source glass tint remains on its narrow edges.
    const paneW = bay - .080 * sx;
    flat(M.GLASS, cx, .85, doorZ, paneW, 1.62, .009 * sz);
    const pane = decal(M.DISPLAY, cx, .85, doorZ + .0046 * sz, paneW, 1.62, '+z');
    pane.uvs = pane.uvs.map((value, i) => i % 2 ? value : (c + value) / n);
    // Two segmented hinges and a small, inset slotted mounting screw per leaf.
    for (const yy of [.29, 1.40]) {
      soft(M.FRAME, left + .002, yy, frameFront + .002, .018 * sx, .052, .006 * sz, .003);
      tube(M.STEEL, left - .003 * sx, yy, frameFront + .005 * sz, .005 * sx, .045, { seg: 6 });
      screw(M.STEEL, M.SEAL, left + .008 * sx, yy, frameFront + .006 * sz, '+z', .0028);
    }
    const hx = cx + original.handleOffset * sx;
    // Original +x-offset vertical pulls, same colour and maximum +z extent.
    for (const yy of [.775, .925]) {
      tube(M.FRAME, hx, yy, .2135 * sz, .0076 * sx, .023 * sz, { axis: 'z', seg: 8 });
    }
    tube(M.FRAME, hx, .85, .225 * sz, .009 * sz, .15, { seg: 8 });
    for (const yy of [.775, .925]) screw(M.STEEL, M.SEAL, hx, yy, .2258 * sz, '+z', .0025);
    // Small number and category labels sit on the existing bottom frame.
    print(`n${c + 1}`, cx - doorW * .29, .031, frameFront + .0009, .025, .025);
    print(['plates', 'bowls', 'cups', 'linen'][c], cx + .020, .031, frameFront + .001, Math.min(.115, doorW * .53), .027);
  }
  // Enamel inventory tag, discreet lock and rear cleaning instruction.
  const tagX = -W / 2 + bay / 2, tagW = Math.min(.250, (bay - .080 * sx) * .85);
  const tagBack = doorZ + .0045 * sz;
  soft(M.IVORY, tagX, H - .095, tagBack + .0015, tagW, .052, .003, .0012);
  print('cabinet', tagX, H - .095, tagBack + .0032, tagW - .004, .048);
  const lockX = -W / 2 + bay - .051 * sx;
  tube(M.STEEL, lockX, .70, frameFront + .002, .007, .004, { axis: 'z', seg: 8 });
  decal(M.SEAL, lockX, .699, frameFront + .0041, .0018, .006, '+z');
  print('dry', 0, .115, back + .0001, .240, .060, '-z');
}

export default async function make(row) {
  const { original, materials, textures } = await materialsFor(row);
  if (original.hooks) rack(row, original);
  else cabinet(row, original);
  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds 6000`);
  return { materials, textures, bake: { strength: .24, far: .20 } };
}

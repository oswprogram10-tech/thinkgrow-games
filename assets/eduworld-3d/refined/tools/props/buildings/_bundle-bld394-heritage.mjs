import { allParts, box, cylinder, prism, transform } from '../../kit.mjs';

function onGroundPlate(make) {
  const start = allParts().length;
  make();
  for (const part of allParts().slice(start)) transform(part, { move: [0, .16, 0] });
}

// Measurements follow the source meshes. Keep roof, terrace, court and stair dimensions independent
// of the catalog ground bounds: neither landmark fills its whole rectangle with a single roof.
function arch(M, H, x, bottom, z, w, h, { back = false, trim = M.limestone } = {}) {
  const start = allParts().length, r = w / 2, spring = bottom + h - r;
  box(M.abbeyGlass, x, (bottom + spring) / 2, z, w, spring - bottom, .026);
  const curve = Array.from({ length: 9 }, (_, i) => {
    const a = i * Math.PI / 8;
    return [x + Math.cos(a) * r, spring + Math.sin(a) * r, z + .014];
  });
  H.face(M.abbeyGlass, [[x - r, spring, z + .014], [x + r, spring, z + .014], ...curve.slice(1, -1)]);
  const edge = .065;
  for (const side of [-1, 1]) box(trim, x + side * (r + edge / 2), (bottom + spring) / 2,
    z + .038, edge, spring - bottom + .05, .075);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 8, b = (i + 1) * Math.PI / 8;
    H.face(trim, [
      [x + r * Math.cos(a), spring + r * Math.sin(a), z + .079],
      [x + (r + edge) * Math.cos(a), spring + (r + edge) * Math.sin(a), z + .079],
      [x + (r + edge) * Math.cos(b), spring + (r + edge) * Math.sin(b), z + .079],
      [x + r * Math.cos(b), spring + r * Math.sin(b), z + .079],
    ]);
  }
  box(trim, x, bottom - .035, z + .035, w + .20, .07, .16);
  box(M.wood, x, bottom + h * .41, z + .030, .025, h * .76, .018);
  box(M.wood, x, spring - .10, z + .031, w - .04, .024, .018);
  if (back) for (const part of allParts().slice(start)) transform(part, { rotY: 180, about: [x, bottom, z] });
}

function pointedSpire(M, H, x, z, bottom, height, radius) {
  // A tall eight-sided slate needle with the original radius, not a square belfry.
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, b = (i + 1) * Math.PI / 4;
    H.face(M.heritageSlate, [[x + Math.cos(b) * radius, bottom, z + Math.sin(b) * radius],
      [x + Math.cos(a) * radius, bottom, z + Math.sin(a) * radius], [x, bottom + height, z]]);
  }
}

export function abbey(M, row, H) {
  box(M.ground, 0, .08, 0, row.w, .16, row.d);
  // Three grey stone rampart terraces retain their exact offsets and heights.
  box(M.rampart, 0, 1.16, 0, 13.0, 2.0, 12.0);
  box(M.rampart, -2, 3.36, 0, 9.4, 2.4, 10.5);
  box(M.rampart, 1.5, 5.81, -1.4, 8.4, 2.5, 8.6);

  // A solid grey facing behind the original three rows of arched windows. It meets the lower
  // terrace; the cream pilasters and real glass panes remain distinct, offset surfaces.
  box(M.rampart, 0, 4.61, 5.87, 12.4, 4.9, .26);
  for (const x of [-6.10, -3, 0, 3, 6.10]) {
    box(M.limestone, x, 4.61, 6.18, .25, 4.9, .40);
    box(M.limestone, x, 7.00, 6.18, .34, .12, .46);
  }
  for (let i = 0; i < 10; i++) {
    const x = -5.7 + i * 11.4 / 9;
    for (const bottom of [2.6, 4.0, 5.4]) arch(M, H, x, bottom, 6.016, .36, 1.02);
  }
  // Low arched parapet motifs on the two long terrace edges, matching the original rhythm.
  for (const side of [-1, 1]) for (let i = -4; i <= 4; i++) {
    arch(M, H, i * 1.45, 2.22, side * 6.025, .70, .85, { back: side < 0 });
  }
  for (const y of [.50, 1.10, 1.70]) {
    box(M.rampart, 0, y, -6.012, 12.9, .022, .018);
    for (const x of [-6.51, 6.51]) box(M.rampart, x, y, 0, .018, .022, 11.9);
  }

  // Cream church above the ramparts. Its short gable ridge runs along x, as in the source.
  const nx = -1.8, nz = -1.3;
  box(M.limestone, nx, 8.76, nz, 3.5, 3.4, 8.3);
  prism(M.heritageSlate, M.limestone, nx, 10.46, nz, 3.8, 8.5, 2,
    { ridge: 'x', slab: .10, res: 20 });
  box(M.heritageSlate, nx, 12.485, nz, 3.8, .0866, .11);
  for (const side of [-1, 1]) {
    box(M.heritageSlate, nx, 10.41, nz + side * 4.25, 3.8, .12, .09);
    for (const z of [-4, -2, 0, 2]) {
      const x = side < 0 ? -4 : 1;
      box(M.limestone, x, 7.8, z, .42, 4.6, .60);
      // Flying buttresses physically bridge the outer columns to the nave walls.
      H.beam(M.limestone, [x, 9.26, z], [nx + side * 1.68, 10.58, z], .24, .24);
      box(M.limestone, x, 5.56, z, .54, .12, .72);
      box(M.limestone, x, 10.10, z, .50, .14, .68);
    }
  }
  for (const side of [-1, 1]) {
    const z = side > 0 ? 2.867 : -5.467;
    for (const x of [-2.75, -.85]) arch(M, H, x, 8.10, z, .55, 1.55, { back: side < 0 });
    arch(M, H, nx, 9.55, z, .46, .85, { back: side < 0 });
  }
  // Short crossing drum and 5.8 m slate spire retain the source skyline exactly.
  box(M.limestone, nx, 10.95, -2.8, 2.1, 3.5, 2.0);
  box(M.limestone, nx, 12.63, -2.8, 2.20, .14, 2.10);
  pointedSpire(M, H, nx, -2.8, 12.7, 5.8, .88);
  cylinder(M.gold, nx, 18.825, -2.8, .035, row.h - 18.5, { seg: 6, res: 20 });
  H.beam(M.gold, [nx - .24, 18.93, -2.8], [nx + .24, 18.93, -2.8], .045, .045);

  // Four solid low cloister wings around a genuinely open court at the right.
  const cx = 3.9, cz = -1.95;
  box(M.rampart, cx, 7.075, cz, 4.15, .03, 4.0);
  for (const side of [-1, 1]) {
    box(M.limestone, cx, 7.735, cz + side * 2.05, 4.3, 1.35, .55);
    box(M.limestone, cx + side * 2.15, 7.735, cz, .55, 1.35, 4.1);
    box(M.heritageSlate, cx, 8.50, cz + side * 2.05, 4.45, .18, .70);
    box(M.heritageSlate, cx + side * 2.15, 8.50, cz, .70, .18, 4.25);
    for (const dx of [-1.30, 0, 1.30]) arch(M, H, cx + dx, 7.28,
      cz + side * 2.337, .46, .85, { back: side < 0 });
  }

  const { x, z } = row.entrance;
  box(M.rampart, x, 1.35, z - .38, 1.86, 2.38, .76);
  H.entrance(M, row, { floor: .20, width: 1.38, height: 2.18, openFrame: true });
  // Sign is fixed to the stone portal; the small threshold fits the near-edge entrance marker.
  box(M.rampart, x, 2.93, z - .11, 3.24, .52, .28);
  H.sign(M, 2, x, 2.94, z + .033, 3.02, .42);
  H.address(M, 1.47, 1.50, 6.021, '08-1');
  onGroundPlate(() => {
    H.plant(M, -2.45, 6.45, .75);
    H.plant(M, 2.45, 6.45, .75);
    H.bench(M, -4.75, 6.43, 1.35);
  });
  box(M.teal, 4.65, .54, 6.41, .36, .76, .34);
  box(M.wood, 4.65, .94, 6.41, .39, .06, .36);
  // A recessed service condenser is attached to the rear rampart, below the historic roofline.
  box(M.ivory, 4.85, 1.35, -6.17, .72, .48, .34);
  box(M.stone, 4.85, 1.08, -6.13, .82, .06, .42);
  for (let i = -2; i <= 2; i++) box(M.steel, 4.85, 1.35 + i * .06, -6.35, .57, .02, .024);
  cylinder(M.heritageSlate, -3.60, 8.6, 2.75, .035, 3.05, { seg: 8, res: 20 });
  for (const y of [7.2, 8.5, 9.8]) box(M.limestone, -3.60, y, 2.75, .14, .05, .14);
}

function palaceRoof(M, row, H, centerZ) {
  // The seven measured profiles preserve the gently curved rectangular hip slopes and long ridge.
  const elevations = [5.63, 5.8728, 6.2458, 6.6581, 7.0832, 7.5144, 7.95];
  const rings = elevations.map((y, i) => {
    const x = 7.2 - .576 * i, z = 5.05 * (1 - i / 6);
    return [[-x, y, centerZ + z], [x, y, centerZ + z],
      [x, y, centerZ - z], [-x, y, centerZ - z]];
  });
  for (let j = 0; j < 6; j++) for (let side = 0; side < 4; side++) {
    const next = (side + 1) % 4;
    H.face(M.heritageSlate, [rings[j][side], rings[j][next], rings[j + 1][next], rings[j + 1][side]]);
  }
  // Narrow raised ribs follow the source's tile channels. Thin ribbons keep the roof smooth,
  // and stay a few millimetres above each slope instead of sharing its plane.
  for (const side of [-1, 1]) for (let i = -11; i <= 11; i++) for (let j = 0; j < 6; j++) {
    const f = i / 12, x0 = f * (7.2 - .576 * j), x1 = f * (7.2 - .576 * (j + 1));
    const z0 = centerZ + side * 5.05 * (1 - j / 6), z1 = centerZ + side * 5.05 * (1 - (j + 1) / 6);
    const vertices = [[x0 - .010, elevations[j] + .018, z0], [x0 + .010, elevations[j] + .018, z0],
      [x1 + .010, elevations[j + 1] + .018, z1], [x1 - .010, elevations[j + 1] + .018, z1]];
    H.face(M.slateRibs, side > 0 ? vertices : vertices.reverse());
  }
  // Fascias and caps are real solids, with no coplanar surface over the clean slate slopes.
  const hz = centerZ + row.d / 2;
  for (const side of [-1, 1]) {
    box(M.slateRibs, 0, 5.555, centerZ + side * (hz - .05), row.w, .15, .10);
    box(M.slateRibs, side * (row.w / 2 - .05), 5.555, centerZ, .10, .15, hz * 2);
    for (const zSide of [-1, 1]) for (let j = 0; j < 6; j++) {
      const x0 = side * (7.2 - .576 * j), x1 = side * (7.2 - .576 * (j + 1));
      const z0 = centerZ + zSide * 5.05 * (1 - j / 6), z1 = centerZ + zSide * 5.05 * (1 - (j + 1) / 6);
      H.beam(M.slateRibs, [x0, elevations[j] + .035, z0], [x1, elevations[j + 1] + .035, z1], .055, .055);
    }
  }
  box(M.slateRibs, 0, row.h - .055, centerZ, 7.58, .11, .17);
}

export function pavilion(M, row, H) {
  const zc = row.entrance.z, floor = 3.44, front = zc + 3.6, rear = zc - 3.6;
  box(M.ground, 0, .08, zc, 13.2, .16, 9.2);
  // Eight by six rows of source-thickness pillars, square outside and round inside.
  for (let ix = 0; ix < 8; ix++) for (let iz = 0; iz < 6; iz++) {
    const x = -5.6 + ix * 1.6, z = rear + iz * 1.44;
    box(M.paleStone, x, .25, z, .44, .18, .44);
    if (ix === 0 || ix === 7 || iz === 0 || iz === 5) box(M.paleStone, x, 1.74, z, .27, 2.8, .27);
    else cylinder(M.paleStone, x, 1.74, z, .15, 2.8, { seg: 10, res: 20, caps: false });
    box(M.paleStone, x, 3.08, z, .35, .12, .35);
  }
  box(M.palaceOchre, 0, 3.29, zc, 12, .30, 8);
  // The upper storey stays airy: red structural posts and railings, with the original inner screen.
  for (let ix = 0; ix < 8; ix++) for (const z of [front, rear]) {
    const x = -5.6 + ix * 1.6;
    cylinder(M.palaceRed, x, 4.44, z, .10, 2, { seg: 10, res: 20, caps: false });
    box(M.dancheong, x, 5.30, z, .34, .12, .29);
    box(M.palaceOchre, x, 5.43, z, .44, .12, .32);
  }
  for (const x of [-5.6, 5.6]) for (let iz = 1; iz < 5; iz++) {
    const z = rear + iz * 1.44;
    cylinder(M.palaceRed, x, 4.44, z, .10, 2, { seg: 10, res: 20, caps: false });
    box(M.dancheong, x, 5.30, z, .34, .12, .29);
  }
  for (const y of [3.56, 4.19]) {
    box(M.palaceRed, 0, y, rear, 11.6, .09, .10);
    for (const x of [-3.5, 3.5]) box(M.palaceRed, x, y, front, 4.6, .09, .10);
    for (const x of [-5.6, 5.6]) box(M.palaceRed, x, y, zc, .10, .09, 7.3);
  }
  for (let i = 0; i < 23; i++) {
    const x = -5.5 + i * .5;
    for (const z of [front, rear]) {
      if (z === front && Math.abs(x) < 1.3) continue;
      box(M.dancheong, x, 3.86, z, .045, .62, .05);
    }
  }
  for (const x of [-5.6, 5.6]) for (let i = 0; i < 14; i++) box(M.dancheong, x, 3.86, rear + .15 + i * .53, .05, .62, .045);
  // Open beamwork, with small jade/red dancheong brackets visible below the eaves.
  for (const z of [front, rear]) {
    box(M.palaceRed, 0, 5.23, z, 11.6, .20, .24);
    box(M.dancheong, 0, 5.35, z + (z > zc ? .015 : -.015), 11.6, .075, .20);
    for (let i = 0; i < 18; i++) {
      const x = -5.5 + i * 11 / 17;
      box(M.palaceOchre, x, 5.48, z, .12, .13, 1.55);
      box(M.dancheong, x, 5.38, z + (z > zc ? .48 : -.48), .20, .12, .30);
    }
  }
  for (const x of [-5.6, 5.6]) box(M.palaceRed, x, 5.25, zc, .24, .20, 7.4);
  box(M.wood, 0, 4.325, zc - .50, 6.6, 1.75, .10);
  for (let i = 0; i < 17; i++) box(M.palaceOchre, -3.2 + i * .4, 4.29, zc - .415, .035, 1.48, .035);
  for (const y of [3.65, 4.20, 4.84]) box(M.palaceOchre, 0, y, zc - .41, 6.5, .035, .04);
  // Dark twin door leaves face +z at the actual entrance marker, connected to the inner screen.
  for (const side of [-1, 1]) {
    box(M.wood, side * .79, 4.33, zc - .24, .12, 1.80, .60);
    box(M.door, side * .37, 4.30, zc - .025, .70, 1.66, .05);
    box(M.gold, side * .10, 4.21, zc + .023, .055, .15, .035);
    for (const dx of [-.20, 0, .20]) box(M.palaceOchre, side * .37 + dx, 4.30, zc + .011, .025, 1.52, .020);
  }
  box(M.wood, 0, 5.20, zc - .24, 1.70, .12, .60);
  box(M.palaceOchre, 0, 3.47, zc + .17, 1.86, .06, .36);
  palaceRoof(M, row, H, zc);

  // The wide twenty-tread white stair runs toward +z, out from the pavilion's front.
  const foot = row.d / 2 - .21852, rise = floor / 20;
  for (let i = 0; i < 20; i++) {
    const top = (i + 1) * rise, z = foot - i * .40;
    box(M.paleStone, 0, top / 2, z, 2.4, top, .412);
    for (const side of [-1, 1]) {
      box(M.paleStone, side * 1.25, top / 2, z, .10, top, .40);
      if (i % 2 === 0) box(M.paleStone, side * 1.25, top + .42, z, .09, .84, .09);
    }
  }
  for (const side of [-1, 1]) {
    H.beam(M.palaceOchre, [side * 1.25, 1.01, foot + .12], [side * 1.25, 4.30, foot - 7.6], .10, .10);
    // The terminal post defines the source stair's outermost extent precisely.
    box(M.palaceOchre, side * 1.25, .96, row.d / 2 - .05, .10, .12, .10);
  }
  // Name plaque is hung from the front beam above the stair opening.
  H.sign(M, 3, 0, 5.03, front + .16, 2.62, .40);
  H.address(M, 2.40, 3.82, front + .07, '09-1');
  for (const x of [-1.60, 1.60]) {
    box(M.wood, x, 4.83, front + .12, .08, .37, .20);
    box(M.gold, x, 4.72, front + .18, .19, .22, .17);
    box(M.paleStone, x, 4.72, front + .277, .12, .14, .024);
  }
  // Compact furniture sits on the existing stone plate, leaving the staircase clear.
  onGroundPlate(() => {
    H.plant(M, -6.15, 1.05, .70);
    H.plant(M, 6.15, 1.05, .70);
    H.bench(M, -4.8, 1.03, 1.35);
  });
  box(M.dancheong, 4.90, .52, 1.00, .34, .72, .32);
  box(M.wood, 4.90, .91, 1.00, .36, .06, .34);
}

import { transform } from '../../kit.mjs';
import { M, T, soft, slab, cyl, rod, ring, roof, screw, foot, foundation, print, sign, tag, valve, ladder, levelGauge } from './_bundle-prp016-kit.mjs';

export function stairs(row) {
  // Preserve both original ten-step flights, including the rearward stagger and shared landing.
  const dz = .16295;
  foundation(row, dz, 3);
  for (const [x, z0] of [[-.6, .8 + dz], [.6, -.5 + dz]]) {
    for (let i = 0; i < 10; i++) {
      const y = .13 + .24 * i, z = z0 - .13 * i;
      soft(M.cream, x, y, z, .8, .26, .16, .012, { res: .4 });
      slab(M.butter, x, y + .131, z + .047, .735, .006, .035);
      slab(M.navy, x, y + .135, z + .048, .68, .003, .009);
      if (i === 0 || i === 9) for (const sx of [-.32, .32]) screw(x + sx, y + .138, z - .018, 'y', .013);
    }
    for (const sx of [-.4, .4]) {
      const rx = x + sx;
      rod(M.teal, [rx, .6, z0 + .1], [rx, 3.0, z0 - 1.3], .03, 12);
      rod(M.teal, [rx, .32, z0 + .04], [rx, 2.51, z0 - 1.15], .018, 10);
      // A solid structural stringer supports the treads; uprights connect to both rails.
      rod(M.teal, [rx, .17, z0], [rx, 2.33, z0 - 1.17], .03, 10);
      for (const i of [0, 3, 6, 9]) {
        const y = .26 + .24 * i, z = z0 - .13 * i;
        rod(M.steel, [rx, y - .03, z], [rx, y + .47, z], .012, 8);
      }
      foot(rx, z0, .12, .16);
    }
  }
  soft(M.teal, 0, 2.475, -.5 + dz, 2, .15, .6, .025, { seg: 2 });
  slab(M.butter, 0, 2.553, -.5 + dz, 1.85, .006, .48);
  sign(T.exit, 0, 2.476, -.19 + dz, .91, .105);
  sign(T.hand, -.6, .185, .89 + dz, .58, .12);
  for (const x of [-.94, .94]) screw(x, 2.475, -.194 + dz, 'z', .02);
  // Low directional approach marks stay on the original slab.
  for (const x of [-.82, -.6, -.38]) slab(M.butter, x, .084, 1.39, .12, .006, .08);
}

function tank(x, z, radius, top, { pointed = true, bands = [.45, 1.1, 1.75], label = T.grain, number = 1, gauge = false } = {}) {
  cyl(M.teal, x, .14, z, radius + .08, .12, { seg: 20 });
  cyl(M.cream, x, (.2 + top) / 2, z, radius, top - .2, { seg: 24, res: .55, bevel: .012 });
  for (const y of bands.filter(y => y < top - .06)) cyl(M.teal, x, y, z, radius + .012, .024, { seg: 20 });
  for (const y of [.24, top - .04]) cyl(M.steel, x, y, z, radius + .008, .022, { seg: 20 });
  if (pointed) roof(x, z, radius, top, top + .42);
  else {
    cyl(M.teal, x, top + .035, z, radius * .94, .07, { seg: 20, bevel: .01 });
    cyl(M.steel, x + radius * .27, top + .09, z, radius * .21, .05, { seg: 16 });
    soft(M.teal, x + radius * .27, top + .13, z, radius * .25, .025, .045, .01);
    for (const a of [0, 90, 180, 270]) screw(x + Math.cos(a * Math.PI / 180) * radius * .73, top + .077, z + Math.sin(a * Math.PI / 180) * radius * .73);
  }
  const front = z + radius + .02;
  sign(label, x, Math.min(top - .34, 1.43), front, radius * 1.42, radius * .34);
  tag(number, x - radius * .43, .37, front, .13, .08);
  // Front service cover with rounded rim, hinges and a short pull handle.
  soft(M.teal, x, .64, front - .006, radius * .55, .29, .035, .026);
  soft(M.cream, x, .64, front + .016, radius * .47, .24, .02, .025);
  rod(M.steel, [x + radius * .08, .60, front + .039], [x + radius * .08, .69, front + .039], .009, 8);
  for (const yy of [.56, .72]) slab(M.steel, x - radius * .23, yy, front + .033, .035, .04, .018);
  if (gauge) levelGauge(x + radius * .48, top * .58, z + radius * .9, Math.min(.66, top * .36));
  for (const s of [-1, 1]) screw(x + s * radius * .67, .207, z + radius * .57);
}

export function brine(row) {
  foundation(row);
  tank(-1.2, -.45, .45, 2.32, { label: T.brine, gauge: true });
  tank(1.1, -.3, .66, 1.62, { pointed: false, bands: [.45, 1.1], label: T.mix, number: 2, gauge: true });
  tank(1.95, 0, .3, 1.12, { pointed: false, bands: [.45], label: T.water, number: 3 });
  // Low front distribution pipe, elbows, flanged joints and two manual valves.
  rod(M.teal, [-1.2, .39, .02], [-1.2, .39, .58], .045, 12);
  rod(M.teal, [-1.2, .39, .58], [1.95, .39, .58], .045, 12);
  for (const x of [1.1, 1.95]) rod(M.teal, [x, .39, .58], [x, .39, x === 1.1 ? .36 : .30], .045, 12);
  for (const x of [-.85, .75, 1.63]) cyl(M.steel, x, .39, .58, .074, .035, { axis: 'x', seg: 12 });
  for (const x of [-.82, .78]) valve(x, .48, .61, .09);
  soft(M.teal, -.18, .29, .58, .38, .23, .27, .035);
  print(T.gauge, -.18, .34, .721, .28, .073);
  foot(-.18, .58, .48, .34);
  ladder(-1.2, -.955, .25, 2.27);
  for (const x of [-1.65, -.75]) soft(M.teal, x, .47, -.45, .075, .75, .08, .014);
}

function mast(row, instrumentation = true) {
  const x = -1.2, z = -.45;
  soft(M.teal, x, (.08 + row.h) / 2, z, .12, row.h - .08, .12, .016);
  foot(x, z, .28, .24);
  soft(M.cream, x, 2.1335, z, .7, .05, .05, .012);
  for (const s of [-1, 1]) {
    rod(M.teal, [x + s * .9, .105, z], [x, 2.48, z], .025, 10);
    foot(x + s * .9, z, .16, .19);
  }
  for (const yy of [.72, 1.46, 2.08]) soft(M.steel, x, yy, z, .146, .035, .146, .012);
  rod(M.rubber, [x + .08, .19, z + .02], [x + .08, 2.16, z + .02], .011, 8);
  soft(M.cream, x, .57, z + .13, .27, .34, .16, .025);
  soft(M.teal, x, .57, z + .22, .23, .29, .025, .015);
  print(T.vent, x, .51, z + .236, .17, .07);
  tag(1, x, .64, z + .237, .12, .075);
  if (instrumentation) for (const s of [-1, 1]) {
    const xx = x + s * .27;
    soft(M.cream, xx, 2.218, z + .025, .19, .12, .17, .025);
    soft(M.butter, xx, 2.287, z + .045, .22, .023, .22, .008);
    cyl(M.navy, xx, 2.22, z + .12, .039, .025, { axis: 'z', seg: 12 });
    cyl(M.sky, xx, 2.22, z + .135, .025, .009, { axis: 'z', seg: 12 });
  }
}

export function traffic(row) {
  foundation(row); mast(row);
  soft(M.cream, 1.1, .7735, -.3, 1.5, .09, .68, .025, { seg: 2 });
  for (const x of [.5, 1.7]) {
    soft(M.teal, x, .404, -.3, .07, .648, .54, .014);
    foot(x, -.3, .2, .58);
    screw(x, .695, -.015, 'z');
  }
  soft(M.teal, 1.1, 1.1285, -.55, .7, .6, .06, .024);
  print(T.count, 1.1, 1.17, -.516, .62, .31);
  sign(T.traffic, 1.1, .768, .046, .81, .081);
  for (const [i, x] of [.65, 1.1, 1.55].entries()) {
    cyl(M.teal, x, .942, -.3, .09, .24, { seg: 16, bevel: .009 });
    cyl(M.steel, x, .835, -.3, .102, .025, { seg: 16 });
    cyl(M.cream, x, 1.066, -.3, .09, .018, { seg: 16 });
    cyl(M.mint, x, 1.086, -.3, .026, .024, { seg: 10 });
    tag(i + 1, x, .95, -.204, .093, .065);
    rod(M.rubber, [x, .85, -.365], [x, .85, -.46], .009, 8);
  }
  rod(M.rubber, [.65, .85, -.46], [1.67, .85, -.46], .012, 8);
  rod(M.rubber, [1.66, .85, -.46], [1.66, .13, -.46], .014, 8);
  rod(M.steel, [-1.08, .13, -.32], [1.66, .13, -.32], .024, 10);
  soft(M.butter, .28, .09, -.32, .24, .02, .15, .008);
  print(T.hazard, .28, .102, -.32, .22, .12, 'up');
  // Front panel switches and two hinge tabs make the screen a physical console.
  for (const x of [.89, 1.1, 1.31]) cyl(x === 1.1 ? M.mint : M.butter, x, .91, -.512, .025, .016, { axis: 'z', seg: 10 });
  for (const x of [.78, 1.42]) slab(M.steel, x, 1.13, -.514, .025, .11, .012);
}

export function grain(row) {
  foundation(row);
  tank(-1.2, -.45, .45, 2.32, { label: T.grain });
  tank(1.1, -.3, .45, 1.52, { bands: [.45, 1.1], label: T.load, number: 2 });
  ladder(-1.2, -.955, .24, 2.28);
  ladder(1.1, -.805, .24, 1.47, .2);
  for (const [x, z] of [[-1.65, -.45], [-.75, -.45], [.65, -.3], [1.55, -.3]]) soft(M.teal, x, .47, z, .075, .75, .08, .013);
  // The original seven transverse rollers, side frames, and the crate below them.
  for (const x of [1.54, 2.26]) {
    soft(M.teal, x, .365, -.3, .09, .57, .64, .015);
    foot(x, -.3, .17, .68);
  }
  soft(M.teal, 1.9, .71, -.3, .9, .12, .62, .022);
  for (let i = 0; i < 7; i++) {
    const x = 1.513 + .129 * i;
    cyl(M.cream, x, .795, -.3, .052, .60, { axis: 'z', seg: 12 });
    cyl(M.steel, x, .795, .006, .032, .025, { axis: 'z', seg: 10 });
  }
  soft(M.wood, 1.9, .275, -.3, .3, .35, .35, .016);
  for (const y of [.15, .26, .37]) slab(M.butter, 1.9, y, -.12, .28, .025, .014);
  for (const x of [1.78, 2.02]) slab(M.wood, x, .275, -.109, .025, .34, .02);
  tag(3, 1.9, .28, -.094, .13, .08);
  sign(T.load, 1.9, .70, .023, .59, .092);
  // Small discharge chute connects the lower silo to the retained loading table.
  soft(M.butter, 1.51, .93, -.3, .24, .16, .26, .02);
  soft(M.cream, 1.65, .88, -.3, .12, .10, .26, .014);
  print(T.hazard, 1.51, 1.014, -.3, .19, .19, 'up');
  soft(M.cream, 2.03, .933, -.31, .25, .17, .29, .05, { seg: 2 });
  slab(M.butter, 2.03, 1.021, -.31, .24, .008, .035);
  tag(2, 2.03, .933, -.159, .12, .07);
}

export function emas(row) {
  foundation(row);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) {
    const x = -2 + i * .5, z = -.8 + j * .4;
    soft((i + j) % 6 === 0 ? M.butter : M.cream, x, .18, z, .4, .2, .34, .013);
    // Molded top seam and a shallow inspection dot, never above the catalog height.
    slab(M.base, x, .2795, z - .08, .33, .001, .007);
    if (j === 0 || j === 4) tag(i % 3 + 1, x, .2801, z + .042, .085, .057, 'up');
  }
  for (const z of [-1.13, 1.13]) {
    slab(M.butter, 0, .084, z, 4.57, .008, .06);
    for (let i = 0; i < 13; i++) slab(M.navy, -2.16 + i * .36, .089, z, .13, .003, .06);
  }
  sign(T.emas, 0, .091, 1.365, 1.31, .17, 'up');
  for (const x of [-2.36, 2.36]) {
    soft(M.steel, x, .087, 0, .12, .014, 1.84, .007);
    for (let j = 0; j < 8; j++) slab(M.navy, x, .095, -.78 + j * .22, .075, .003, .10);
    soft(M.teal, x, .087, .99, .16, .015, .13, .007);
    screw(x, .098, .99, 'y', .018);
  }
}

export function radar(row) {
  foundation(row); mast(row, false);
  // Original horizontal opaque radar drum: rear is -z, circular working face is +z.
  soft(M.cream, 1.1, .205, -.3, 1.4, .25, 1.3, .04, { seg: 2 });
  cyl(M.cream, 1.1, 1.0085, -.3, .8, 1.2, { axis: 'z', seg: 32, res: .4 });
  ring(M.teal, 1.1, 1.0085, .3, .815, .036, 'z', 32);
  ring(M.steel, 1.1, 1.0085, -.88, .795, .016, 'z', 24);
  // The skin seams follow the drum's length, keeping the original solid radome silhouette.
  for (const angle of [25, 70, 115, 160]) {
    const a = angle * Math.PI / 180;
    rod(M.ivory, [1.1 + Math.cos(a) * .799, 1.0085 + Math.sin(a) * .799, -.85], [1.1 + Math.cos(a) * .799, 1.0085 + Math.sin(a) * .799, .23], .012, 8);
  }
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    screw(1.1 + Math.cos(a) * .812, 1.0085 + Math.sin(a) * .812, .34, 'z', .019);
  }
  sign(T.radar, 1.1, .56, .308, .59, .14);
  soft(M.teal, 0, .28, .69, 1.4, .4, 1.1, .028, { seg: 2 });
  for (const x of [-.56, .56]) for (const z of [.25, 1.12]) screw(x, .486, z, 'y', .022);
  soft(M.cream, -.45, 1.03, .69, .3, 1.1, .8, .03, { seg: 2 });
  soft(M.cream, .3, .805, .69, .7, .65, .65, .03, { seg: 2 });
  // Tall equipment cabinet: actual door, ventilation, hinges and handle.
  soft(M.teal, -.45, 1.03, 1.10, .255, 1.02, .025, .018);
  print(T.vent, -.45, 1.22, 1.116, .20, .18);
  tag(1, -.45, .90, 1.117, .13, .085);
  rod(M.steel, [-.37, .69, 1.14], [-.37, .84, 1.14], .012, 8);
  for (const y of [.66, 1.40]) slab(M.steel, -.568, y, 1.12, .025, .085, .018);
  // Keep the original round instrument on the low cabinet.
  cyl(M.teal, .3, .88, 1.04, .22, .06, { axis: 'z', seg: 24 });
  cyl(M.navy, .3, .88, 1.076, .18, .02, { axis: 'z', seg: 24 });
  print(T.scan, .3, .88, 1.089, .265, .265, '+z', [0, 0, .25, 1]);
  for (const x of [.10, .3, .5]) cyl(x === .3 ? M.mint : M.butter, x, .606, 1.028, .023, .018, { axis: 'z', seg: 10 });
  tag(2, .3, 1.085, 1.029, .11, .07);
  print(T.vent, .66, .76, .69, .39, .21, '+x');
  rod(M.rubber, [-.45, .64, .25], [-.45, .25, .08], .022, 10);
  rod(M.rubber, [-.45, .25, .08], [.63, .25, -.03], .022, 10);
  ring(M.rubber, -.78, .37, .12, .12, .018, 'z', 16);
  sign(T.hazard, 0, .287, 1.247, .55, .075);
}

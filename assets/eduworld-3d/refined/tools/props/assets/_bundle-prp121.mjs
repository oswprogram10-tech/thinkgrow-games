// Six household / music props. Original +z fronts, part layouts, key counts and colours are retained.
import { rb, box, cyl, rod, lathe, torus, ovalSolid, tubePath, roundLoopXY, spout, fitCatalog } from './_bundle-prp121-geometry.mjs';
import { makeTextures, stamp } from './_bundle-prp121-materials.mjs';

function pan(row, M) {
  const cx = -.1463042259;
  lathe(M.body, cx, 0, [
    [0, 0, 0], [.125, .125, 0], [.140, .140, .004], [.148, .148, .013], [.150, .150, .023],
    [.150, .150, .115], [.149, .149, .124], [.145, .145, .130], [.141, .141, .130], [.137, .137, .124], [.137, .137, .115],
  ], 28);
  lathe(M.inner, cx, 0, [[.137, .137, .115], [.137, .137, .038], [.133, .133, .027], [.125, .125, .022], [0, 0, .022]], 28);
  torus(M.body, cx, .008, 0, .136, .136, .003, 24);
  for (const radius of [.034, .061, .088]) torus(M.inner, cx, .024, 0, radius, radius, .0011, 24, 5);
  // Warm tan wood stays on the straight right-hand grip; enamel stays on the hanging eye and ferrule.
  rb(M.wood, .1186957741, .095, 0, .250, .035, .060, .010, { uv: .33 });
  rb(M.body, .0115, .095, 0, .036, .040, .069, .006);
  torus(M.body, .2535, .095, 0, .0378, .0359, .005, 20);
  for (const z of [-.0351, .0351]) {
    cyl(M.body, .014, .095, z, .006, .002, 'z', { seg: 10 });
    stamp(M.print, 'screw', .014, .095, z + Math.sign(z) * .0011, .009, .009, z > 0 ? '+z' : '-z');
  }
  stamp(M.print, 'woodMark', .124, .1126, 0, .073, .021, 'up');
  stamp(M.print, 'pan', cx, .074, .1502, .105, .02625);
  stamp(M.print, 'scale', cx + .015, .078, -.1365, .028, .056);
}

function kettle(row, M) {
  const cx = -.01026194;
  lathe(M.ivory, cx, 0, [
    [0, 0, 0], [.112, .112, 0], [.130, .130, .006], [.138, .138, .016], [.140, .140, .030],
    [.140, .140, .169], [.137, .137, .188], [.127, .127, .200], [.095, .095, .200], [0, 0, .200],
  ], 28);
  torus(M.ivory, cx, .012, 0, .131, .131, .003, 24);
  torus(M.ivory, cx, .184, 0, .137, .137, .0018, 24, 5);
  // The original turquoise is confined to the lid, including its rolled edge and steam holes.
  lathe(M.lid, cx, 0, [
    [0, 0, .200], [.135, .135, .200], [.143, .143, .203], [.145, .145, .208],
    [.145, .145, .215], [.140, .140, .220], [0, 0, .220],
  ], 28);
  torus(M.lid, cx, .213, 0, .1415, .1415, .002, 24);
  cyl(M.wood, cx, .2425, 0, .023, .045, 'y', { seg: 16, bevel: .005 });
  roundLoopXY(M.wood, -.2015, .0975, 0, .121, .139, .018, .0107, .017);
  for (const y of [.055, .140]) rb(M.wood, -.202, y, 0, .036, .018, .020, .005, { uv: .25 });
  for (const y of [.041, .154]) cyl(M.wood, -.137, y, 0, .017, .024, 'z', { seg: 12, bevel: .003 });
  spout(M.ivory, M.inside, [.080, .103, 0], [.247, .201, 0], .045, .040);
  for (const z of [-.030, -.017, -.004]) cyl(M.vent, cx + .070, .2201, z, .0023, .0008, 'y', { seg: 8 });
  stamp(M.print, 'kettle', cx, .101, .1402, .116, .029);
}

function cup(row, M) {
  const cx = -.0087878276;
  lathe(M.ivory, cx, 0, [
    [0, 0, 0], [.158, .160, .001], [.171, .174, .003], [.177265, .180, .007],
    [.176, .179, .012], [.170, .173, .018], [.124, .126, .018], [.112, .114, .014], [0, 0, .014],
  ], 28);
  torus(M.blue, cx, .197, 0, .102, .102, .0017, 24, 5);
  torus(M.ivory, cx, .015, 0, .145, .147, .0017, 28);
  torus(M.ivory, cx, .004, 0, .079, .079, .002, 24);
  lathe(M.blue, cx, 0, [
    [0, 0, .014], [.078, .078, .014], [.100, .100, .020], [.109, .109, .034], [.110, .110, .047],
    [.110, .110, .194], [.109, .109, .203], [.105, .105, .210], [.098, .098, .210], [.094, .094, .204], [.094, .094, .195],
  ], 28);
  // Four fine molded ribs follow the cup's cylindrical wall; they use the same blue glaze.
  for (const x of [-.073, -.040, .040, .073]) {
    const z = Math.sqrt(.110 * .110 - (x - cx) * (x - cx)) + .0006;
    cyl(M.blue, x, .112, z, .0017, .103, 'y', { seg: 6, bevel: .0005 });
  }
  lathe(M.inside, cx, 0, [[.094, .094, .195], [.094, .094, .052], [.086, .086, .041], [0, 0, .041]], 28);
  // The open handle remains a tall, squared loop on +x.
  roundLoopXY(M.blue, .1404, .107, 0, .0673, .137, .020, .012, .018);
  for (const y of [.051, .165]) rb(M.blue, .101, y, 0, .030, .032, .040, .009);
  stamp(M.print, 'cup', cx, .111, .1102, .072, .018);
}

function keyboard(row, M) {
  rb(M.body, 0, .085, 0, .800, .170, .300, .012, { seg: 2, uv: .8 });
  // Source geometry: 12 whites, with 8 raised dark keys at these exact positions.
  for (let i = 0; i < 12; i++) rb(M.keys, -.355 + i * .064, .180, .040, .057, .030, .200, .003, { uv: .35 });
  for (const x of [-.320, -.256, -.128, -.064, 0, .128, .192, .320]) {
    rb(M.black, x, .205, -.005, .025, .025, .110, .003, { uv: .24 });
  }
  // The rear strip now carries a small speaker, restrained controls, and a useful Korean note legend.
  stamp(M.print, 'speaker', -.298, .1702, -.106, .103, .066, 'up');
  stamp(M.print, 'control', -.037, .1702, -.106, .194, .0485, 'up');
  for (const x of [.230, .266, .302]) cyl(M.black, x, .173, -.108, .010, .006, 'y', { seg: 12, bevel: .002 });
  stamp(M.print, 'notes', -.003, .1952, .106, .761, .027, 'up');
  stamp(M.print, 'keys', -.035, .104, .1502, .215, .05375);
  stamp(M.print, 'serial', .150, .091, -.1502, .172, .047, '-z');
  for (const x of [-.356, .356]) for (const z of [-.113, .113]) rb(M.rubber, x, .004, z, .049, .008, .041, .004);
  for (const x of [-.381, .381]) stamp(M.print, 'screw', x, .1702, -.126, .007, .007, 'up');
}

function drum(row, M) {
  const cz = .00083236;
  const shell = cyl(M.wood, 0, .150, cz, .220, .300, 'y', { seg: 28, bevel: .008 });
  shell.uvs = shell.uvs.map((v, i) => i % 2 ? v : v * 2);
  // Ivory remains on both original hoops and the head, with a lightly rolled, stitched-looking lip.
  lathe(M.skins, 0, cz, [
    [0, 0, .015], [.222, .222, .015], [.232, .232, .018], [.235, .235, .024],
    [.235, .235, .034], [.229, .229, .040], [0, 0, .040],
  ], 28);
  lathe(M.skins, 0, cz, [
    [0, 0, .290], [.229, .229, .290], [.235, .235, .295], [.235, .235, .309],
    [.229, .229, .315], [0, 0, .315],
  ], 28);
  torus(M.skins, 0, .304, cz, .231, .231, .0025, 28);
  torus(M.skins, 0, .026, cz, .231, .231, .0025, 28);
  // Eight clockwise diagonal tension cords retain the original layout.
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const at = (angle, y, r = .231) => [Math.cos(angle) * r, y, cz + Math.sin(angle) * r];
    rod(M.cord, at(a, .286), at(a + .30, .032), .0045, 8);
    for (const [angle, y] of [[a, .281], [a + .30, .039]]) {
      const [x, , z] = at(angle, y, .233);
      cyl(M.cord, x, y, z, .006, .015, 'y', { seg: 8, bevel: .0015 });
    }
  }
  stamp(M.print, 'drum', 0, .3152, cz, .150, .0375, 'up');
}

function strings(row, M) {
  const cz = -.0083525104;
  // Keep the separate overlapping lower and upper wooden bodies of the source.
  ovalSolid(M.wood, 0, .230, cz, .20925, .230, .11759, .012, 24);
  ovalSolid(M.wood, 0, .470, cz, .16168, .170, .10854, .010, 24);
  // The original dark brown neck and tan headstock remain distinct pieces.
  rb(M.neck, 0, .760, cz, .055, .520, .060, .006, { uv: .31 });
  rb(M.wood, 0, 1.050, cz, .090, .130, .060, .009, { uv: .31 });
  cyl(M.hole, 0, .440, .05514749, .060, .017, 'z', { seg: 24, bevel: .002 });
  rb(M.wood, 0, .225, .055, .097, .019, .012, .004, { uv: .30 });
  // Three golden strings, matching the original count, gently slope from the bridge to the nut.
  for (const x of [-.016, 0, .016]) rod(M.strings, [x, .210, .06465], [x, 1.050, .03165], .00175, 6);
  for (const y of [.560, .625, .685, .740, .790, .835, .875, .913, .948, .980]) {
    rb(M.strings, 0, y, .023, .051, .0019, .0026, .0006);
  }
  // Three tiny tuning keys correspond to the three strings.
  for (const [x, y] of [[-.047, 1.015], [.047, 1.045], [-.047, 1.076]]) {
    cyl(M.strings, x, y, cz, .004, .018, 'x', { seg: 8 });
    rb(M.wood, x + Math.sign(x) * .011, y, cz, .012, .017, .014, .004);
  }
  stamp(M.print, 'strings', 0, .128, .0507, .115, .02875);
}

const GEOMETRY = {
  'theme-tableware-002': pan, 'theme-tableware-003': kettle, 'theme-tableware-001': cup,
  'theme-instrument-003': keyboard, 'theme-instrument-001': drum, 'theme-instrument-002': strings,
};

export default async function make(row) {
  const geometry = GEOMETRY[row.short];
  if (!geometry) throw Error(`Not part of bundle prp121: ${row.short}`);
  const { materials, textures, M } = await makeTextures(row);
  geometry(row, M);
  fitCatalog(row);
  return { materials, textures, bake: { strength: .24, far: .075, rays: 40 } };
}

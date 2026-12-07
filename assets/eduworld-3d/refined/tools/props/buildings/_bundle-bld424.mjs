// 여러 채가 연결된 고택: the original closed courtyard plan and seven swept
// giwa roof sections, including the high, separate front gateway roof.
import { allParts, cylinder, roundedBox, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { textures as makeTextures } from './_bundle-bld424-art.mjs';
import { box, face, local, atlas, windowFrame, batten, ROOFS, roof, roofY, ellipsoid, omitBuriedFaces, omitBuriedRoofFaces, weldSolidColors } from './_bundle-bld424-geometry.mjs';

const rgb = c => [...c.map(v => v / 255), 1];
const M = { plaster: 0, timber: 1, oak: 2, roof: 3, rib: 4, stone: 5, floor: 6, trim: 7,
  pane: 8, art: 9, lattice: 10, door: 11, brass: 12, iron: 13, lamp: 14, clay: 15,
  leaf: 16, leafLight: 17, mint: 18, steel: 19, paper: 20, blossom: 21, jar: 22 };

export default async function make(row) {
  const materials = [
    { name: 'Clear warm cream lime plaster', color: [.94, .86, .68, 1] },
    { name: 'Original slender dark walnut structure', texture: 0, color: [.72, .66, .65, 1] },
    { name: 'Honey oak battens and joinery', texture: 1, color: [1, .93, .70, 1] },
    { name: 'Original flat dark slate giwa', color: [.12214, .17789, .20156, 1] },
    { name: 'Raised slate tile rolls', color: [.12214, .17789, .20156, 1] },
    { name: 'Warm dressed foundation stone', color: [.57758, .521, .41254, 1] },
    { name: 'Original sheltered courtyard earth', color: [.70838, .57112, .36625, 1] },
    { name: 'Cream window surrounds', color: [.98, .91, .75, 1] },
    { name: 'Original clean opaque golden hanji glazing', color: [.89627, .80695, .5972, 1] },
    { name: 'Korean house signs and number plate', texture: 2 },
    { name: 'Fine oak window lattice', texture: 3, alpha: 'mask', color: [1, .93, .70, 1] },
    { name: 'Dark saturated wooden doors', texture: 0 },
    { name: 'Warm brass door furniture', color: rgb(P.brass) },
    { name: 'Matte dark service iron', color: [.13, .15, .16, 1] },
    { name: 'Warm paper entrance lights', color: rgb(P.butter) },
    { name: 'Terracotta garden pots', color: [.48515, .15896, .08866, 1] },
    { name: 'Deep green courtyard foliage', color: [.28315, .36625, .18116, 1] },
    { name: 'Fresh sage leaf tips', color: rgb(P.sage) },
    { name: 'Teal neighbourhood bin', color: [.20, .43, .35, 1] },
    { name: 'Matte utility casing', color: rgb(P.warmGrey) },
    { name: 'Ivory linen and tea ceramics', color: rgb(P.cream) },
    { name: 'Small peach camellia flowers', color: rgb(P.peach) },
    { name: 'Glazed brown onggi jars', color: [.22, .095, .045, 1] },
  ];
  const textures = await makeTextures();
  const tube = (m, x, y, z, r, h, axis = 'y', seg = 8, buriedBottom = false) => {
    const p = cylinder(m, x, y, z, r, h, { axis, seg, res: 10 });
    // The kit's z-axis placement mirrors its triangle winding; fix locally.
    if (axis === 'z') for (let i = 0; i < p.indices.length; i += 3) [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
    if (buriedBottom) {
      const indices = [];
      for (let i = 0; i < p.indices.length; i += 3) {
        const tri = p.indices.slice(i, i + 3);
        if (!tri.every(j => p.normals[j * 3 + 1] < -.9)) indices.push(...tri);
      }
      p.indices = indices;
    }
    return p;
  };
  const soft = (m, x, y, z, w, h, d, r = .015) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10 });

  // The source's existing ground slab only: no surrounding plaza or new base.
  box(M.floor, 0, .035, -.1125, 7, .07, 6);
  const blocks = [[0, -2.4125, 7, 1.4], [-2.8, .5875, 1.4, 4.6], [2.8, .5875, 1.4, 4.6],
    [-2.02, 2.1875, 2.96, 1.4], [2.02, 2.1875, 2.96, 1.4]];
  for (const [x, z, w, d] of blocks) {
    box(M.stone, x, .08, z, w + .15, .16, d + .15);
    // Closed rooms remain solid on all four faces, around the open-air court.
    box(M.plaster, x, 1.20, z, w, 2.10, d);
  }
  box(M.plaster, 0, 2.135, 2.1875, 1.1, .23, 1.4);
  for (let j = 0; j < 4; j++) for (const side of [-1, 1]) {
    decal(M.stone, side * .24, .074, -.98 + j * .53, .43, .46, 'up');
  }
  // Original back-room door and its two shallow stone steps.
  box(M.stone, 0, .04, -1.5325, .9, .08, .28);
  box(M.stone, 0, .10, -1.4125, .9, .08, .28);

  // Seventy-eight distinct 2.5 cm battens, at their measured original spacing.
  for (let i = 0; i < 34; i++) batten(M.oak, -3.5 + .21 * i, -3.1275);
  for (const start of [-3.5, 2.1]) for (let i = 0; i < 7; i++) batten(M.oak, start + .21 * i, -1.7275);
  for (const start of [-3.5, .54]) for (let i = 0; i < 15; i++) batten(M.oak, start + .21 * i, 1.4725);

  for (const x of [-3.5, -2.1, 2.1, 3.5]) box(M.timber, x, 1.2, -1.6985, .07, 2.1, .07);
  for (const y of [.18, 1.23, 2.28]) box(M.timber, 0, y, -1.6875, 7, .06, .06);
  for (const side of [-1, 1]) {
    for (const x of [side * .54, side * 2.1, side * 3.5]) {
      box(M.timber, x, 1.2, 2.9015, .07, 2.1, .07);
      box(M.oak, x, 2.315, 2.9015, .17, .07, .16);
    }
    for (const y of [.18, 1.23, 2.28]) box(M.timber, side * 2.02, y, 2.9125, 2.96, .06, .06);
    for (const y of [.18, 2.28]) box(M.timber, side * 2.085, y, -.1125, .06, .06, 3.2);
  }

  function window(x, y, z, w, h, facing, life = false) {
    local(x, y, z, facing, () => {
      windowFrame(M.trim, w, h);
      // Complete flat panes retain the source's colour and opacity. Their fronts
      // are 2.9 cm behind the lattice, and never share a plane with a frame.
      decal(M.pane, 0, 0, .040, w, h, '+z');
      const grid = decal(M.lattice, 0, 0, .073, w, h, '+z');
      const u = w < .4 ? .5 : 0;
      grid.uvs = [u, 1, u + .5, 1, u + .5, 0, u, 0];
      box(M.trim, 0, -h / 2 - .07, .09, w + .22, .07, .19);
      if (life) {
        // Small curtains and ceramics are recessed behind the outer wood lattice.
        for (const sx of [-1, 1]) decal(M.paper, sx * (w / 2 - .043), .02, .054, .055, h - .05, '+z');
        decal(M.clay, w * .23, -h / 2 + .07, .057, .10, .13, '+z');
        const px = w * .23, py = -h / 2 + .18;
        face(M.leaf, [[px - .08, py - .025, .058], [px - .045, py + .065, .058],
          [px + .015, py + .075, .058], [px + .085, py + .015, .058],
          [px + .05, py - .055, .058], [px - .03, py - .06, .058]], [0, 0, 1]);
      }
    });
  }
  // Original clear widths/heights. Two coplanar duplicate panes where the side
  // and front rooms overlap are represented by the wider visible source window.
  // Bring the two courtyard windows clear of the intersecting side-wing blocks.
  for (const x of [-1.65, 1.65]) window(x, 1.155, -1.7125, .64, .78, '+z', true);
  for (const side of [-1, 1]) {
    for (const z of [-2.7905, -2.0345]) window(side * 3.5, 1.115, z, .28, .70, side > 0 ? '+x' : '-x');
  }
  for (const x of [-1.75, 1.75]) window(x, 1.19, -3.1125, .60, .65, '-z', true);
  for (const side of [-1, 1]) {
    for (const z of [-.6545, 1.8295]) {
      window(side * 2.1, 1.115, z, .60, .70, side > 0 ? '-x' : '+x', z < 0);
      window(side * 3.5, 1.115, z, .60, .70, side > 0 ? '+x' : '-x', z < 0);
    }
    for (const dx of [-.35, .35]) window(side * 2.8 + dx, 1.19, -1.7125, .266, .65, '-z');
    for (const dx of [-.8288, .8288]) window(side * 2.02 + dx, 1.155, 2.8875, .5624, .78, '+z', dx > 0);
    for (const z of [1.8095, 2.5655]) {
      window(side * .54, 1.115, z, .28, .70, side > 0 ? '-x' : '+x');
      if (z > 2) window(side * 3.5, 1.115, z, .28, .70, side > 0 ? '+x' : '-x');
    }
    for (const dx of [-.74, .74]) window(side * 2.02 + dx, 1.19, 1.4875, .5624, .65, '-z');
  }

  // Retain every original roof section, its gable ends and 22 cm tile-roll rhythm.
  for (const f of ROOFS) roof(M.roof, M.rib, M.trim, f);

  function roomDoor() {
    local(0, .91, -1.7125, '+z', () => {
      windowFrame(M.trim, .75, 1.39);
      box(M.door, 0, -.06, .095, .72, 1.40, .06);
      for (const dx of [-.24, 0, .24]) decal(M.oak, dx, -.04, .129, .016, 1.19, '+z');
      for (const yy of [-.56, .42]) box(M.oak, 0, yy, .132, .62, .035, .018);
      box(M.brass, .23, -.04, .145, .025, .14, .04);
      box(M.oak, 0, -.73, .08, .82, .045, .18);
    });
  }
  roomDoor();

  // The tall 12 cm gateway columns and its low lintel are source landmarks.
  for (const x of [-.6, .6]) box(M.door, x, 1.425, 2.7875, .12, 2.55, .12);
  for (const x of [-.56, .56]) box(M.timber, x, 1.05, 2.7675, .10, 1.8, .12);
  box(M.timber, 0, 1.97, 2.7675, 1.2, .12, .16);

  // Open double leaves, hinged exactly on the catalog entrance plane. They fold
  // inward beside the passage, preserving the original view into the courtyard.
  const ex = row.entrance.x, ez = row.entrance.z;
  for (const side of [-1, 1]) {
    const hinge = ex + side * .50, start = allParts().length;
    box(M.door, hinge - side * .225, 1.05, ez - .0225, .45, 1.72, .045);
    for (const y of [.32, 1.57]) box(M.oak, hinge - side * .225, y, ez + .007, .42, .035, .015);
    box(M.brass, hinge - side * .36, 1.06, ez + .025, .025, .13, .03);
    for (const part of allParts().slice(start)) {
      transform(part, { rotY: -side * 72, about: [hinge, 0, ez] }); part.solidBox = false;
    }
    box(M.timber, hinge, 1.05, ez - .02, .07, 1.8, .09);
    box(M.timber, hinge, 1.97, (ez + 2.7675) / 2, .07, .09, ez - 2.7675 + .09);
  }
  box(M.stone, ex, .04, ez + .05, 1.08, .08, .38);
  box(M.oak, ex, .125, ez - .005, 1.02, .07, .19);

  // The name is on the existing gateway fascia, not on a newly invented canopy.
  box(M.door, 0, 2.40, 3.0675, 1.23, .23, .10);
  atlas(M.art, 0, 2.40, 3.1205, 1.18, .20, '+z', [0, 0, 256, 64]);
  box(M.door, -1.21, 1.86, 2.9175, .61, .31, .06);
  atlas(M.art, -1.21, 1.86, 2.9505, .58, .28, '+z', [0, 68, 156, 80]);
  atlas(M.art, .98, 1.87, 2.896, .29, .13, '+z', [160, 68, 96, 44]);
  atlas(M.art, -.73, 1.40, 2.896, .17, .21, '+z', [160, 116, 96, 68]);

  // Compact wall-hung paper lanterns have visible brackets back to the facade.
  for (const x of [-.74, .74]) {
    box(M.iron, x, 1.99, 2.956, .045, .045, .14);
    box(M.lamp, x, 1.84, 3.006, .115, .24, .10);
    box(M.iron, x, 1.975, 3.006, .15, .03, .14);
    box(M.iron, x, 1.7075, 3.006, .14, .025, .13);
  }

  function plant(x, z, scale = 1, floor = .07, bloom = false) {
    tube(M.clay, x, floor + .12 * scale, z, .145 * scale, .24 * scale, 'y', 8, true);
    tube(M.clay, x, floor + .25 * scale, z, .16 * scale, .04 * scale);
    box(M.oak, x, floor + .38 * scale, z, .025, .26 * scale, .025);
    ellipsoid(M.leaf, x, floor + .46 * scale, z, .23 * scale, .20 * scale, .22 * scale);
    ellipsoid(M.leafLight, x + .08 * scale, floor + .55 * scale, z + .015, .14 * scale, .13 * scale, .14 * scale);
    if (bloom) for (const dx of [-.10, .09]) ellipsoid(M.blossom, x + dx * scale, floor + .61 * scale, z + .05, .055 * scale, .045 * scale, .05 * scale);
  }
  // Refined versions of the two source pots, moved clear of the solid wall they
  // intersected in the source, to the immediately adjoining courtyard edge.
  plant(-1.48, 1.12, .90, .07, true);
  plant(1.48, 1.12, .90);
  plant(-3.20, 3.12, .72, 0, true);
  plant(3.21, 3.10, .72, 0);

  // A lived-in, modest courtyard: wooden bench, low tea table, ceramics and jars.
  for (const x of [-1.48, -.66]) box(M.timber, x, .24, -.99, .075, .34, .29);
  for (const z of [-1.10, -.99, -.88]) box(M.oak, -1.07, .43, z, 1.16, .055, .09);
  for (const x of [-1.48, -.66]) box(M.timber, x, .58, -1.13, .055, .36, .045);
  box(M.oak, -1.07, .71, -1.13, 1.16, .13, .045);
  box(M.door, .58, .335, .16, .66, .065, .43);
  for (const x of [.34, .82]) box(M.timber, x, .185, .16, .065, .23, .32);
  tube(M.mint, .50, .4025, .17, .07, .07, 'y', 8, true);
  tube(M.paper, .74, .3875, .17, .04, .04, 'y', 8, true);
  tube(M.paper, .33, .3875, .16, .04, .04, 'y', 8, true);
  for (const [x, z, r, h] of [[1.66, -.12, .14, .32], [1.67, .30, .11, .26]]) {
    tube(M.jar, x, .07 + h / 2, z, r, h, 'y', 8, true);
    tube(M.jar, x, .07 + h, z, r * 1.04, .035);
  }
  box(M.door, -1.68, 1.48, -1.682, .39, .36, .06);
  atlas(M.art, -1.68, 1.48, -1.649, .35, .32, '+z', [0, 152, 152, 104]);

  // Modern service details are kept small and tucked below the historic eaves.
  const ax = 2.64, az = -3.225;
  soft(M.steel, ax, .98, az, .59, .43, .20);
  tube(M.iron, ax - .08, .98, az - .108, .14, .012, 'z', 12);
  tube(M.steel, ax - .08, .98, az - .117, .045, .012, 'z');
  for (let i = 0; i < 5; i++) box(M.steel, ax - .08, .865 + .057 * i, az - .12, .27, .013, .013);
  for (const x of [ax - .22, ax + .22]) box(M.iron, x, .745, -3.2025, .04, .04, .18);
  box(M.trim, ax + .21, .71, -3.145, .035, .50, .055);
  for (const x of [-3.35, 3.35]) {
    tube(M.iron, x, 1.27, -3.175, .025, 2.26);
    tube(M.iron, x, 2.40, -3.225, .025, .14, 'z');
    for (const y of [.40, 1.35, 2.20]) box(M.steel, x, y, -3.143, .075, .025, .072);
  }
  const f = ROOFS[0], vx = 2.55, vz = -2.72, vy = roofY(f, vx, vz);
  tube(M.iron, vx, vy + .07, vz, .055, .16);
  tube(M.iron, vx, vy + .16, vz, .09, .035);

  box(M.mint, 2.15, .22, 3.13, .27, .44, .25);
  box(M.iron, 2.15, .46, 3.13, .30, .04, .28);
  atlas(M.art, 2.15, .27, 3.259, .15, .12, '+z', [160, 190, 96, 66]);

  omitBuriedFaces();
  omitBuriedRoofFaces();
  weldSolidColors(materials);
  // Measurements above are in original metres. Preserve the same centred
  // footprint for any catalog remeasurement without changing its proportions.
  const scale = [row.w / 7.4, row.h / 3.6083, row.d / 6.715];
  for (const part of allParts()) {
    for (let i = 0; i < part.positions.length; i++) part.positions[i] *= scale[i % 3];
    for (const key of ['min', 'max']) part.box[key] = part.box[key].map((v, k) => v * scale[k]);
    for (let i = 0; i < part.normals.length; i += 3) {
      const n = part.normals.slice(i, i + 3).map((v, k) => v / scale[k]), length = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k] / length;
    }
  }
  return { materials, textures, bake: { strength: .15 } };
}

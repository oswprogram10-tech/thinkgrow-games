// prp081: preserve the original facing benches, ivory table, seat divisions and supports.
// Colours below were read separately from each source GLB's COLOR_0 attributes.
// The source materials have white factors; COLOR_0 holds their actual linear colours.
import { roundedBox, cylinder, decal, allParts } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, fabricTexture, paintTexture, drawing } from '../../style.mjs';

const SOURCES = {
  '001': {
    seats: 2, seatX: .76, baseX: .78, baseW: .62, backX: 1.02, backW: .14,
    cushionW: .58, cushionD: .63, tableW: .65, tableD: 1.2,
    legX: .255, legZ: .53, legW: .045, legD: .045,
    top: [.8388, .78354, .66539], wood: [.63076, .45641, .27468],
    frame: [.36131, .46208, .48515], upholstery: [.47353, .5972, .6376],
  },
  '003': {
    seats: 4, seatX: .8056, baseX: .8268, baseW: .6572, backX: 1.0812, backW: .1484,
    cushionW: .6148, cushionD: .29585, tableW: .689, tableD: 1.164,
    legX: .2491, legZ: .5432, legW: .0583, legD: 1.0864, panel: true,
    crossW: .5194, crossD: .0388, crossZ: -.44232, crossH: .065,
    top: [.8388, .78354, .66539], wood: [.63076, .45641, .27468],
    frame: [.36131, .46208, .48515], upholstery: [.67244, .50289, .57112],
  },
  '002': {
    seats: 3, seatX: .7296, baseX: .7488, baseW: .5952, backX: .9792, backW: .1344,
    cushionW: .5568, cushionD: .434, tableW: .624, tableD: 1.26,
    legX: .2352, legZ: .546, legW: .0432, legD: .04725, braced: true,
    crossW: .4704, crossD: .042, crossZ: -.4158, crossH: .055,
    top: [.8388, .78354, .66539], wood: [.63076, .45641, .27468],
    frame: [.36131, .46208, .48515], upholstery: [.53328, .5972, .39157],
  },
};

const M = { WOOD: 0, TOP: 1, FRAME: 2, FABRIC: 3, SEAM: 4, PLINTH: 5, RUBBER: 6, METAL: 7, LABEL: 8, DRINK: 9 };
const linear = c => { const s = c / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; };
const tint = (source, textureBase, gain = 1) => [...source.map((c, i) => c * gain / linear(textureBase[i])), 1];
const solid = (c, gain = 1) => [...c.map(v => v * gain), 1];
const small = { seg: 1, res: 10, uv: .8 };
const soft = { seg: 1, res: .46, uv: .8 };

// One shared opaque atlas for menu cards, brass number badges and discreet care tags.
function atlas() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="#f8f4e8"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#56585c">
      <rect x="8" y="8" width="240" height="304" rx="12" fill="none" stroke="#ceb070" stroke-width="5"/>
      <text x="128" y="57" font-size="29">동네 카페</text>
      <path d="M35 78H221" stroke="#ceb070" stroke-width="3"/>
      <text x="128" y="121" font-size="22">따뜻한 메뉴</text>
      <text x="128" y="164" font-size="24">우유　3.0</text>
      <text x="128" y="207" font-size="24">코코아 3.5</text>
      <text x="128" y="250" font-size="24">차　　2.5</text>
      <text x="128" y="287" font-size="17">잠깐, 쉬어 가요</text>
      <rect x="264" y="8" width="240" height="96" rx="12" fill="#ceb070"/>
      <text x="384" y="73" font-size="52">01</text>
      <rect x="264" y="112" width="240" height="96" rx="12" fill="#ceb070"/>
      <text x="384" y="177" font-size="52">02</text>
      <rect x="264" y="216" width="240" height="96" rx="12" fill="#ceb070"/>
      <text x="384" y="281" font-size="52">03</text>
      <rect x="8" y="332" width="240" height="72" rx="8" fill="#eee0c4"/>
      <text x="128" y="378" font-size="26">편히 앉으세요</text>
      <rect x="264" y="332" width="240" height="72" rx="8" fill="#eee0c4"/>
      <text x="384" y="378" font-size="25">부스 좌석</text>
      <text x="128" y="463" font-size="22">매일 닦아 주세요</text>
      <text x="384" y="463" font-size="32">냅킨</text>
    </g></svg>`, 512, 512);
}

function sticker(x, y, z, w, h, facing, rect) {
  const p = decal(M.LABEL, x, y, z, w, h, facing);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (rect[0] + p.uvs[i] * rect[2]) / 512;
    p.uvs[i + 1] = (rect[1] + p.uvs[i + 1] * rect[3]) / 512;
  }
  return p;
}

function lathe(material, x, y, z, profile, segments = 12) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length; j++) {
    const before = profile[Math.max(0, j - 1)], after = profile[Math.min(profile.length - 1, j + 1)];
    const nr = after[1] - before[1], ny = before[0] - after[0], length = Math.hypot(nr, ny) || 1;
    for (let i = 0; i <= segments; i++) {
      const a = i / segments * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      positions.push(x + c * profile[j][0], y + profile[j][1], z + s * profile[j][0]);
      normals.push(c * nr / length, ny / length, s * nr / length);
      uvs.push(i / segments, j / (profile.length - 1));
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < segments; i++) {
    const n = j * (segments + 1) + i;
    indices.push(n, n + segments + 2, n + 1, n, n + segments + 1, n + segments + 2);
  }
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function cup(x, z) {
  // Small ceramic cup: saucer, hollow lip, inset drink and a curved open handle.
  lathe(M.TOP, x, .742, z, [[0, 0], [.046, 0], [.049, .005], [.043, .009], [.024, .009]]);
  lathe(M.TOP, x, .75, z, [[.023, 0], [.029, .006], [.034, .061], [.030, .063], [.027, .051]]);
  cylinder(M.DRINK, x, .803, z, .028, .002, { seg: 12, res: 1 });
  const p = lathe(M.TOP, 0, 0, 0, [[.013, -.006], [.019, 0], [.013, .006]], 10);
  for (let i = 0; i < p.positions.length; i += 3) {
    const px = p.positions[i], py = p.positions[i + 1], pz = p.positions[i + 2];
    p.positions[i] = x + .037 + px; p.positions[i + 1] = .781 + pz; p.positions[i + 2] = z - py;
    const nx = p.normals[i], ny = p.normals[i + 1], nz = p.normals[i + 2];
    p.normals[i] = nx; p.normals[i + 1] = nz; p.normals[i + 2] = -ny;
  }
  p.box = { min: [x + .018, .762, z - .006], max: [x + .056, .8, z + .006] };
}

function screw(x, y, z, facing) {
  const p = decal(M.METAL, x, y, z, .011, .011, facing);
  // Small screws are flat at this scale; an inset slot is a second four-point face.
  decal(M.RUBBER, x + (facing === '+x' ? .0003 : facing === '-x' ? -.0003 : 0), y + (facing === 'up' ? .0003 : 0), z + (facing === '+z' ? .0003 : facing === '-z' ? -.0003 : 0), .006, .0015, facing);
  return p;
}

export default async function make(row) {
  const v = row.short.match(/booth-(\d+)-/)[1], s = SOURCES[v];
  if (!s) throw new Error(`Unknown prp081 variant ${row.short}`);
  const D = row.d;
  // Original geometry determines the envelope, proportions and seat count.
  roundedBox(M.TOP, 0, .71, 0, s.tableW, .06, s.tableD, .022, { seg: 2, res: .32, uv: 1 });
  roundedBox(M.TOP, 0, .685, 0, s.tableW - .014, .012, s.tableD - .014, .005, soft);
  if (s.panel) {
    for (const side of [-1, 1]) {
      roundedBox(M.FRAME, side * s.legX, .35, 0, s.legW, .66, s.legD, .009, soft);
      roundedBox(M.RUBBER, side * s.legX, .011, 0, s.legW, .022, s.legD - .025, .006, small);
      for (const z of [-.43, .43]) screw(side * (s.legX + s.legW / 2 + .0006), .62, z, side > 0 ? '+x' : '-x');
    }
  } else {
    for (const side of [-1, 1]) for (const end of [-1, 1]) {
      roundedBox(M.FRAME, side * s.legX, .35, end * s.legZ, s.legW, .66, s.legD, .006, soft);
      roundedBox(M.RUBBER, side * s.legX, .01, end * s.legZ, s.legW + .003, .02, s.legD + .003, .005, small);
      screw(side * s.legX, .62, end * (s.legZ + s.legD / 2 + .0005), end > 0 ? '+z' : '-z');
    }
  }
  if (s.braced) for (const side of [-1, 1]) roundedBox(M.FRAME, side * s.legX, .13, 0, .0432, .035, 1.155, .007, soft);
  if (s.crossW) roundedBox(M.FRAME, 0, .4624, s.crossZ, s.crossW, s.crossH, s.crossD, .007, soft);

  for (const side of [-1, 1]) {
    const bx = side * s.baseX, innerX = side * (s.backX - s.backW / 2), frontX = side * (s.seatX - s.cushionW / 2);
    // Recessed timber plinth grounds the original raised cabinet base.
    roundedBox(M.PLINTH, bx, .078, 0, s.baseW - .07, .156, D - .09, .013, soft);
    roundedBox(M.WOOD, bx, .32, 0, s.baseW, .35, D - .004, .018, soft);
    roundedBox(M.WOOD, bx, .158, 0, s.baseW - .008, .025, D - .008, .008, soft);
    roundedBox(M.FABRIC, side * s.backX, .68, 0, s.backW - .004, .72, D, .032, soft);
    // Back-cover stitching, welt and concealed zip are visible from the aisle, too.
    const outerX = side * (s.backX + s.backW / 2 - .0017), outerFace = side > 0 ? '+x' : '-x';
    for (const y of [.39, .986]) decal(M.SEAM, outerX, y, 0, D - .10, .0035, outerFace);
    for (const z of [-D / 2 + .05, D / 2 - .05]) decal(M.SEAM, outerX, .688, z, .0035, .596, outerFace);
    decal(M.SEAM, outerX, .415, -.12, D * .40, .0015, outerFace);
    sticker(outerX, .436, D / 2 - .14, .061, .021, outerFace, [264, 332, 240, 72]);
    // Fine horizontal stitching on the inward-facing padded back, with divided seat pads below.
    decal(M.SEAM, innerX - side * .0008, .572, 0, D - .065, .002, side > 0 ? '-x' : '+x');
    for (let i = 0; i < s.seats; i++) {
      const z = -D / 2 + (i + .5) * D / s.seats;
      roundedBox(M.FABRIC, side * s.seatX, .46, z, s.cushionW, .13, s.cushionD, .027, small);
      // Shallow individually upholstered back pads follow the source seat layout.
      roundedBox(M.FABRIC, innerX - side * .009, .786, z, .032, .408, s.cushionD - .012, .014, small);
      decal(M.SEAM, innerX - side * .0255, .605, z, s.cushionD - .065, .003, side > 0 ? '-x' : '+x');
      // Piping follows the existing seat-pad edges; no colour is moved to the wood.
      for (const end of [-1, 1]) decal(M.SEAM, side * s.seatX, .5254, z + end * (s.cushionD / 2 - .033), s.cushionW - .066, .002, 'up');
      for (const edge of [-1, 1]) decal(M.SEAM, side * s.seatX + edge * (s.cushionW / 2 - .033), .5254, z, .002, s.cushionD - .066, 'up');
      decal(M.SEAM, frontX - side * .001, .473, z, s.cushionD - .052, .0025, side > 0 ? '-x' : '+x');
      if (i > 0) {
        decal(M.SEAM, innerX - side * .001, .788, z - D / (2 * s.seats), .002, .39, side > 0 ? '-x' : '+x');
        decal(M.PLINTH, frontX - side * .001, .282, z - D / (2 * s.seats), .002, .20, side > 0 ? '-x' : '+x');
      }
    }
    // Cabinet-end panel outline, fasteners and a little welcome label, at both entrances.
    for (const end of [-1, 1]) {
      const face = end > 0 ? '+z' : '-z', z = end * (D / 2 - .0012);
      decal(M.PLINTH, bx, .21, z, s.baseW - .11, .002, face);
      for (const dx of [-1, 1]) screw(bx + dx * (s.baseW / 2 - .05), .35, z, face);
      sticker(bx, .272, z + end * .0005, .155, .046, face, [8, 332, 240, 72]);
    }
  }
  // A practical café setting stays below the original 1.04 m back height.
  roundedBox(M.WOOD, 0, .75, -.365, .198, .02, .10, .007, small);
  roundedBox(M.TOP, 0, .868, -.365, .179, .208, .013, .005, small);
  sticker(0, .868, -.3578, .171, .20, '+z', [0, 0, 256, 320]);
  sticker(0, .868, -.3722, .171, .20, '-z', [0, 0, 256, 320]);
  const badge = v === '001' ? 8 : v === '002' ? 112 : 216;
  sticker(0, .714, s.tableD / 2 + .0007, .069, .027, '+z', [264, badge, 240, 96]);
  cup(-.13, -.08);
  cup(.10, .265);
  roundedBox(M.WOOD, .15, .744, -.2, .108, .008, .13, .003, small);
  roundedBox(M.TOP, .15, .768, -.2, .082, .04, .115, .006, small);
  for (const x of [.101, .199]) roundedBox(M.WOOD, x, .768, -.2, .012, .048, .13, .004, small);
  for (const y of [.76, .773]) decal(M.PLINTH, .15, y, -.142, .068, .0013, '+z');
  // A folded edge and Korean print make the little napkin dispenser readable.
  decal(M.PLINTH, .15, .7884, -.2, .0012, .092, 'up');
  sticker(.15, .7886, -.2, .066, .024, 'up', [264, 420, 240, 64]);

  const textures = [
    await woodTexture('oak', { size: 128, seed: 81, marks: true }),
    await fabricTexture(PALETTE.white, { size: 128, seed: 81 }),
    await paintTexture(PALETTE.white, { size: 128, seed: 81, chips: 1 }),
    await atlas(),
  ];
  const materials = [
    { name: 'Original warm oak bases', texture: 0, color: tint(s.wood, WOODS.oak.base) },
    { name: 'Original ivory table and ceramic', texture: 2, color: tint(s.top, PALETTE.white) },
    { name: 'Original blue-grey supports', texture: 2, color: tint(s.frame, PALETTE.white) },
    { name: `Original ${v} upholstery`, texture: 1, color: tint(s.upholstery, PALETTE.white) },
    { name: 'Tone-on-tone stitched piping', color: solid(s.upholstery, .80) },
    { name: 'Recessed oak joints and plinths', texture: 0, color: tint(s.wood, WOODS.oak.base, .78) },
    { name: 'Soft rubber glides', color: [...PALETTE.charcoal.map(linear), 1] },
    { name: 'Small satin fasteners', color: [...PALETTE.steel.map(linear), 1] },
    { name: 'Shared Korean cafe print atlas', texture: 3 },
    { name: 'Warm cocoa', color: [...PALETTE.clay.map(linear).map(c => c * .36), 1] },
  ];
  return { materials, textures, bake: { strength: .27, far: .20 } };
}

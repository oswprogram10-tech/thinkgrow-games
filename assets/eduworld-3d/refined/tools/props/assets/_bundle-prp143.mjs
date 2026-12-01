// Two source-faithful passenger-car families. Every palette is read from that variant's own original GLB.
import { roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, paintTexture, fabricTexture, drawing } from '../../style.mjs';
import { original } from './_bundle-prp143-source.mjs';
import { roundedProfile, beam, atlasUV, pane, disc, steering, fit, updateBox, compactGeometry } from './_bundle-prp143-geometry.mjs';

const cheap = { seg: 1, res: 10, uv: .45 };
const srgb = v => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055;
const css = c => '#' + c.map(v => Math.round(Math.min(1, Math.max(0, srgb(v))) * 255).toString(16).padStart(2, '0')).join('');
const linear = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const whiteLinear = PALETTE.white.map(v => linear(v / 255));
const same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < .002);

async function atlas(c) {
  const steel = css(c.steel), rubber = css(c.rubber), ivory = css(c.ivory), ink = css(c.seat), glass = css(c.glass);
  const lamp = css(c.head), tail = css(c.tail), pale = css(PALETTE.ivory.map(v => v / 255));
  const cell = (i, body) => `<g transform="translate(${i % 4 * 128},${Math.floor(i / 4) * 128})">${body}</g>`;
  const spokes = Array.from({ length: c.spokes }, (_, i) => `<g transform="rotate(${i * 360 / c.spokes} 64 64)"><path d="M60 55 L58 21 Q64 17 70 21 L68 55Z" fill="${steel}"/><path d="M63 49 L62 26" stroke="${pale}" stroke-width="2"/><circle cx="64" cy="43" r="3.2" fill="${ink}"/><circle cx="63" cy="42" r="1.2" fill="${pale}"/></g>`).join('');
  const lens = (col, rear) => `<rect width="128" height="128" rx="12" fill="${steel}"/><rect x="7" y="8" width="114" height="110" rx="11" fill="${col}"/><path d="M13 24H114M13 38H114M13 52H114M13 66H114M13 80H114M13 94H114M13 108H114" stroke="${pale}" opacity=".24" stroke-width="2"/>${rear ? `<rect x="83" y="12" width="30" height="40" rx="4" fill="${ivory}" opacity=".75"/>` : `<ellipse cx="60" cy="61" rx="32" ry="42" fill="none" stroke="${pale}" opacity=".5" stroke-width="3"/>`}`;
  const text = (x, y, s, value, colour = ink) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${s}" fill="${colour}">${value}</text>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${ivory}"/>` +
    cell(0, `<rect width="128" height="128" fill="${ivory}"/><circle cx="64" cy="64" r="61" fill="${steel}"/><circle cx="64" cy="64" r="55" fill="${ivory}"/>${spokes}<circle cx="64" cy="64" r="17" fill="${ivory}"/><circle cx="64" cy="64" r="11" fill="${steel}"/><path d="M58 65L62 69L71 59" fill="none" stroke="${ivory}" stroke-width="3"/><circle cx="64" cy="64" r="58" fill="none" stroke="${pale}" stroke-width="2"/>`) +
    cell(1, `<rect width="128" height="128" fill="${glass}"/><path d="M-30 128L63 0H84L-9 128Z M33 128L126 0H134L41 128Z" fill="${pale}" opacity=".15"/><path d="M7 120H120" stroke="${steel}" opacity=".2" stroke-width="2"/>`) +
    cell(2, lens(lamp, false)) + cell(3, lens(tail, true)) +
    cell(4, `<rect width="128" height="128" fill="${steel}"/><rect x="4" y="26" width="120" height="76" rx="7" fill="${ivory}"/><rect x="9" y="32" width="110" height="64" rx="4" fill="none" stroke="${steel}" stroke-width="2"/>${text(64, 77, 24, '12가 0143')}<circle cx="15" cy="63" r="2" fill="${steel}"/><circle cx="113" cy="63" r="2" fill="${steel}"/>`) +
    cell(5, `<rect width="128" height="128" fill="${ivory}"/><rect x="7" y="14" width="114" height="100" rx="12" fill="none" stroke="${steel}" stroke-width="3"/>${text(64, 58, 26, '안전 운전')}${text(64, 91, 17, '천천히 함께')}`) +
    cell(6, `<rect width="128" height="128" fill="${ink}"/><circle cx="36" cy="57" r="28" fill="${steel}"/><circle cx="36" cy="57" r="23" fill="${ink}"/><path d="M19 61L25 37M47 37L54 61M36 57L47 41" stroke="${ivory}" stroke-width="3"/><rect x="79" y="26" width="37" height="30" rx="3" fill="${glass}"/>${text(96, 46, 11, '08:30')}<path d="M78 70H116M78 79H116M78 88H116M12 104H115" stroke="${steel}" stroke-width="4"/>`) +
    cell(7, `<rect width="128" height="128" fill="${ivory}"/><rect x="5" y="19" width="118" height="90" rx="10" fill="none" stroke="${steel}" stroke-width="3"/>${text(64, 59, 23, '안전띠')}${text(64, 90, 23, '꼭!')}`) +
    cell(8, `<rect width="128" height="128" fill="${ink}"/><path d="M12 19V113M29 19V113M46 19V113M63 19V113M80 19V113M97 19V113M114 19V113" stroke="${steel}" opacity=".24" stroke-width="2"/><path d="M7 11H121V117H7Z" fill="none" stroke="${steel}" opacity=".4" stroke-width="3"/>`) +
    cell(9, `<rect width="128" height="128" fill="${ink}"/><path d="M7 20H121M7 39H121M7 58H121M7 77H121M7 96H121M7 115H121" stroke="${steel}" stroke-width="8"/>`) +
    cell(10, `<rect width="128" height="128" fill="${steel}"/>${text(64, 76, 28, '새봄', ivory)}`) +
    cell(11, `<rect width="128" height="128" fill="${rubber}"/><path d="M0 16L27 4M0 48L51 24M0 80L75 44M0 112L99 64M29 128L128 80M77 128L128 104" stroke="${steel}" opacity=".17" stroke-width="3"/>`) +
    cell(12, `<rect width="128" height="128" fill="${steel}"/><circle cx="64" cy="64" r="60" fill="${ivory}"/><circle cx="64" cy="64" r="42" fill="${steel}"/><circle cx="64" cy="58" r="10" fill="${ink}"/><path d="M61 61L58 79H70L67 61" fill="${ink}"/>`) + '</svg>', 512, 512);
}

export default async function make(row) {
  const source = original(row), parts = source.components, body = source.body;
  const convertible = row.short.includes('convertible'), variant = +row.short.match(/-(\d{3})-v1$/)[1];
  const by = (material, test) => parts.find(p => p.material === material && test(p));
  const c = {
    body: body.colour,
    rubber: by(0, p => p.min[1] < .001).colour,
    seat: by(0, p => p.min[1] > .23 && p.max[1] < .36).colour,
    steel: by(1, p => p.size[2] > .05 && p.centre[2] > 1).colour,
    ivory: by(2, p => p.size[1] > .29 && p.max[1] < .4).colour,
    handle: by(2, p => p.size[1] < .026 && p.min[1] > .58 && p.max[1] < .63)?.colour,
    glass: by(2, p => p.min[1] > .75).colour,
    head: by(2, p => p.min[2] < -1 && p.min[1] > .5).colour,
    tail: by(2, p => p.min[2] > 1 && p.min[1] > .5).colour,
    // The original variant assemblies have three, four and five spokes respectively.
    spokes: variant + 2,
  };
  const materials = [], material = (name, colour, texture = 0) => {
    materials.push({ name, color: [...colour.map((v, i) => texture === 0 || texture === 1 ? v / whiteLinear[i] : v), 1], texture });
    return materials.length - 1;
  };
  const BODY = material('Original body paint', c.body), RUBBER = material('Original tire rubber', c.rubber, 1);
  const SEAT = material('Original dark upholstery', c.seat.map((v, i) => v / whiteLinear[i]), 2);
  const STEEL = material('Original frame steel', c.steel), IVORY = material('Original ivory hub and interior', c.ivory);
  const HANDLE = material('Original ivory handles', c.handle || c.ivory);
  const SEAM = material('Body panel joints', c.body.map(v => v * .64));
  const ATLAS = material('Shared lenses glass hubs and Korean labels', [1, 1, 1], 3);
  const rb = (m, x, y, z, w, h, d, r = .01) => roundedBox(m, x, y, z, w, h, d, r, cheap);
  const localBox = (m, p, r = .012) => rb(m, ...p.centre, ...[p.size[0], p.size[1], p.size[2]], r);
  const label = (cell, x, y, z, w, h, facing) => atlasUV(decal(ATLAS, x, y, z, w, h, facing), cell);
  const half = body.size[0] / 2, end = body.size[2] / 2, floorY = .243731978;
  roundedProfile(BODY, body, .022);
  localBox(RUBBER, by(0, p => p.size[2] > 1.8 && p.max[1] < .36), .025);

  // The original wheel centres, ivory hub faces and variant-specific spoke locations are retained.
  for (const wheel of source.nodes.filter(n => n.name?.startsWith('wheel-'))) {
    const [x, y, z] = wheel.translation, side = Math.sign(x);
    const tire = cylinder(RUBBER, x, y, z, .25, .13, { axis: 'x', seg: 16, bevel: .024, res: 10, uv: .18 });
    for (let i = 1; i < tire.positions.length; i += 3) tire.positions[i] = y + (tire.positions[i] - y) * y / .25;
    updateBox(tire);
    cylinder(IVORY, side * (Math.abs(x) + .074), y, z, .15, .036, { axis: 'x', seg: 16, bevel: .006, res: 10 });
    disc(ATLAS, side * (Math.abs(x) + .1), y, z, .15, side, 0);
    // Rubber valve, one tiny stem per wheel; these are independent of the painted body.
    const a = .75; beam(RUBBER, [side * (Math.abs(x) + .101), y + Math.sin(a) * .123, z + Math.cos(a) * .123],
      [side * (Math.abs(x) + .101), y + Math.sin(a) * .142, z + Math.cos(a) * .142], .008);
    if (side > 0) cylinder(STEEL, 0, y, z, .032, Math.abs(x) * 2, { axis: 'x', seg: 8, res: 10 });
  }

  // Both fasciae connect the original lamps and bumpers to the original chamfered body.
  for (const sign of [-1, 1]) {
    rb(BODY, 0, .55, sign * (end + .025), half * 1.91, .18, .094, .025);
    const bumper = by(1, p => p.size[0] > .8 && Math.sign(p.centre[2]) === sign && Math.abs(p.centre[2]) > 1);
    localBox(STEEL, bumper, .018);
    for (const light of parts.filter(p => p.material === 2 && same(p.colour, sign < 0 ? c.head : c.tail))) {
      const lampMat = material(sign < 0 ? 'Original warm headlamp' : 'Original red taillamp', light.colour);
      rb(lampMat, light.centre[0], light.centre[1], light.centre[2] + sign * .0105, ...light.size, .011);
      label(sign < 0 ? 2 : 3, light.centre[0], light.centre[1], sign * (end + .078), light.size[0] * .96, light.size[1] * .94, sign < 0 ? '-z' : '+z');
    }
    rb(STEEL, 0, .484, sign * (end + .0748), .30, .078, .006, .004);
    label(4, 0, .484, sign * (end + .078), .295, .116, sign < 0 ? '-z' : '+z');
    if (sign < 0) label(9, 0, .584, -(end + .073), .26, .058, '-z');
    else label(10, 0, .628, end + .073, .108, .026, '+z');
    for (const side of [-1, 1]) rb(RUBBER, side * half * .69, .425, sign * (end + .062), .052, .049, .014, .005);
    // A restrained pair of short polished scuffs on the bumper, rather than dirt or damage.
    rb(IVORY, half * .7, .424, sign * (end + .064), .06, .003, .002, .0008);
  }

  // Panel joints follow the original body. Handles remain ivory and fuel doors remain body-coloured.
  for (const side of [-1, 1]) {
    const x = side * (half + .001);
    const doorEnds = convertible ? [-.36, .56] : [-.48, .1175, .73];
    for (const z of doorEnds) beam(SEAM, [x, .42, z], [x, .701, z], .0035);
    beam(SEAM, [x, .42, doorEnds[0]], [x, .42, doorEnds.at(-1)], .0035);
    if (convertible) {
      rb(STEEL, side * (half + .012), .642, .39, .013, .031, .14, .007);
      rb(HANDLE, side * (half + .021), .65, .39, .023, .022, .115, .008);
      disc(ATLAS, side * (half + .035), .651, .472, .010, side, 12, 10);
    }
    // Upper half of the tire arch, a narrow same-colour pressed-metal lip.
    for (const sz of [-1, 1]) {
      const wz = source.nodes.find(n => n.name === (sz > 0 ? 'wheel-0' : 'wheel-2')).translation[2];
      for (let i = 0; i < 10; i++) {
        const a = Math.PI * .13 + i / 10 * Math.PI * .74, b = Math.PI * .13 + (i + 1) / 10 * Math.PI * .74;
        beam(BODY, [side * (half + .006), floorY + Math.sin(a) * .275, wz + Math.cos(a) * .275],
          [side * (half + .006), floorY + Math.sin(b) * .275, wz + Math.cos(b) * .275], .014, .014);
      }
    }
    const fuelZ = end * .64;
    cylinder(SEAM, x, .645, fuelZ, .046, .004, { axis: 'x', seg: 12, res: 10 });
    cylinder(BODY, x + side * .003, .645, fuelZ, .041, .004, { axis: 'x', seg: 12, res: 10 });
    rb(STEEL, side * (half + .008), .483, -.53, .008, .027, .061, .004);
    label(2, side * (half + .013), .483, -.53, .052, .018, side > 0 ? '+x' : '-x');
  }
  // Hood and boot seams stay on the painted panels.
  for (const x of [-half * .77, half * .77]) {
    beam(SEAM, [x, .735, -end * .74], [x, .735, -.405], .003);
    beam(SEAM, [x, .735, .63], [x, .735, end * .77], .003);
  }
  beam(SEAM, [-half * .77, .735, -.405], [half * .77, .735, -.405], .003);

  if (convertible) {
    const floor = by(0, p => same(p.colour, c.ivory)); localBox(IVORY, floor, .016);
    const seatParts = parts.filter(p => p.material === 0 && same(p.colour, c.seat) && p.min[1] > .7);
    for (const p of seatParts) {
      localBox(SEAT, p, p.size[1] > .25 ? .034 : .036);
      if (p.size[1] > .25) {
        label(8, p.centre[0], p.centre[1], p.min[2] - .001, p.size[0] * .8, p.size[1] * .82, '-z');
        label(8, p.centre[0], p.centre[1], p.max[2] + .001, p.size[0] * .8, p.size[1] * .82, '+z');
        rb(STEEL, p.centre[0], .949, p.max[2] + .011, .25, .022, .012, .004);
      } else {
        beam(STEEL, [p.centre[0] - .145, p.max[1] + .001, .0], [p.centre[0] + .12, p.max[1] + .001, .27], .012);
        rb(STEEL, p.centre[0] - Math.sign(p.centre[0]) * .16, .885, .15, .024, .035, .037, .007);
      }
    }
    const window = by(2, p => same(p.colour, c.glass)); pane(ATLAS, STEEL, window, 1);
    for (const p of parts.filter(p => p.material === 1 && p.min[1] > .73 && p.max[1] > 1.14)) {
      const side = Math.sign(p.centre[0]);
      beam(STEEL, [side * (half * .83), .75, -.355], [side * (half * .79), 1.128, -.205], .032, .032);
    }
    beam(STEEL, [-half * .8, 1.134, -.201], [half * .8, 1.134, -.201], .027);
    for (let i = 0; i < variant; i++) {
      const z = .42 + i * .06;
      cylinder(STEEL, 0, 1.0937, z, .019, floor.size[0], { axis: 'x', seg: 8, res: 10 });
      for (const side of [-1, 1]) beam(STEEL, [side * floor.size[0] * .47, .755, z], [side * floor.size[0] * .47, 1.0937, z], .019);
    }
    rb(SEAT, 0, .786, -.30, half * 1.58, .10, .09, .025);
    label(6, .22, .80, -.248, .20, .068, '+z');
    const wheel = steering(RUBBER, [.235, .927, -.13]);
    transform(wheel, { rotX: -16, about: [.235, .927, -.13] });
    for (const angle of [90, 210, 330]) {
      const a = angle / 180 * Math.PI;
      beam(STEEL, [.235, .927, -.13], [.235 + Math.cos(a) * .085, .927 + Math.sin(a) * .085, -.13], .013);
    }
    beam(RUBBER, [.235, .927, -.13], [.235, .79, -.30], .028);
    rb(SEAT, 0, .79, .13, .08, .125, .32, .018);
    beam(STEEL, [0, .852, .07], [0, .91, .05], .012);
    rb(RUBBER, 0, .915, .05, .031, .026, .034, .012);
    label(7, -.24, .817, -.248, .115, .056, '+z');
    // Small wipers remain below the original windscreen's sightline.
    for (const x of [-.23, .17]) beam(RUBBER, [x - .06, .78, -.341], [x + .13, .817, -.326], .008);
  } else {
    const cabin = by(0, p => same(p.colour, c.body) && p.max[1] > 1.1); roundedProfile(BODY, cabin, .016);
    for (const p of parts.filter(p => p.material === 0 && same(p.colour, c.body) && p.size[0] < .12)) {
      localBox(BODY, p, .018);
      label(1, p.centre[0], p.centre[1], p.max[2] + .0005, p.size[0] * .72, p.size[1] * .58, '+z');
    }
    for (const p of parts.filter(p => p.material === 1 && p.size[0] < .12 && p.min[1] > .75)) localBox(RUBBER, p, .006);
    for (const p of parts.filter(p => p.material === 2 && same(p.colour, c.glass))) pane(ATLAS, STEEL, p, 1);
    // Match all four original ivory door handles, moving their grip just clear of the body skin.
    for (const p of parts.filter(p => p.material === 2 && c.handle && same(p.colour, c.handle))) {
      rb(HANDLE, Math.sign(p.centre[0]) * (half + .018), p.centre[1], p.centre[2], .027, .025, p.size[2], .009);
      disc(ATLAS, Math.sign(p.centre[0]) * (half + .033), p.centre[1], p.centre[2] + .087, .009, Math.sign(p.centre[0]), 12, 10);
    }
    for (const p of parts.filter(p => p.material === 0 && same(p.colour, c.ivory))) localBox(IVORY, p, .004);
    const wind = parts.find(p => p.material === 2 && same(p.colour, c.glass) && p.max[2] < 0);
    const back = parts.find(p => p.material === 2 && same(p.colour, c.glass) && p.min[2] > .5 && p.size[0] > .5);
    const windZ = dy => wind.min[2] + dy / wind.size[1] * wind.size[2] - .004;
    const backZ = dy => back.max[2] - dy / back.size[1] * back.size[2] + .004;
    for (const x of [-.22, .18]) beam(RUBBER, [x - .04, wind.min[1] + .027, windZ(.027)],
      [x + .13, wind.min[1] + .075, windZ(.075)], .009);
    beam(RUBBER, [-.12, back.min[1] + .036, backZ(.036)], [.17, back.min[1] + .083, backZ(.083)], .011);
    beam(SEAM, [-half * .87, .699, cabin.max[2] + .009], [half * .87, .699, cabin.max[2] + .009], .004);
    for (const side of [-1, 1]) beam(SEAM, [side * half * .87, .696, cabin.max[2] + .009], [side * half * .87, .46, end + .022], .004);
    rb(HANDLE, 0, .724, cabin.max[2] - .01, .145, .019, .025, .007);
    label(5, -.26, .735, end * .76, .15, .07, 'up');
  }

  compactGeometry(ATLAS);
  fit(row);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds bundle limit`);
  return { materials, textures: [
    await paintTexture(PALETTE.white, { size: 128, seed: 143, chips: 1 }),
    await fabricTexture(PALETTE.white, { size: 128, seed: 144 }),
    await fabricTexture(PALETTE.white, { size: 128, seed: 145 }),
    await atlas(c),
  ], bake: { far: .105, strength: .22 } };
}

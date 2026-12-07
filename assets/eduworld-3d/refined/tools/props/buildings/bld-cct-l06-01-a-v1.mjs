// Neighbourhood arts hall: retain the original low gabled auditorium, projecting
// ticket foyer, sage canopy and brick fly tower with its pale flat-roof coping.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE, plasterTexture, brickTexture, roofTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

const P = PALETTE;
const rgb = color => [...color.map(v => v / 255), 1];
const hex = color => `#${color.map(v => v.toString(16).padStart(2, '0')).join('')}`;
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const M = { plaster: 0, brick: 1, roof: 2, glass: 3, print: 4, wood: 5, ivory: 6, teal: 7, sage: 8, navy: 9, metal: 10, dark: 11, stone: 12, clay: 13, leaf: 14, mint: 15, brass: 16, lamp: 17, lilac: 18 };
const soft = { seg: 1, res: 20 };

function print(x, y, z, w, h, facing, [sx, sy, sw, sh]) {
  const part = decal(M.print, x, y, z, w, h, facing);
  const u0 = sx / 512, u1 = (sx + sw) / 512, v0 = sy / 256, v1 = (sy + sh) / 256;
  part.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return part;
}

// Detail geometry is authored on a local +z wall and rotated onto the side/back.
function onWall(origin, angle, make, relief = 1) {
  const put = (material, x, y, z, w, h, d) => {
    const part = box(material, x, y, z * relief, w, h, d * relief);
    return transform(part, { rotY: angle, move: origin });
  };
  const pane = (material, x, y, z, w, h) => transform(decal(material, x, y, z * relief, w, h, '+z'), { rotY: angle, move: origin });
  make(put, pane);
}

function windowAt(origin, angle, width = 1.38, height = 1.02, display = null, relief = 1) {
  onWall(origin, angle, (b, pane) => {
    b(M.navy, 0, 0, .013, width + .14, height + .14, .04);
    pane(M.glass, 0, 0, .039, width, height);
    if (display) {
      const pic = print(0, -.12, .046 * relief, width * .85, height * .66, '+z', display);
      transform(pic, { rotY: angle, move: origin });
    }
    for (const s of [-1, 1]) {
      b(M.ivory, s * (width / 2 + .025), 0, .072, .075, height + .16, .09);
      b(M.ivory, 0, s * (height / 2 + .025), .072, width + .12, .075, .09);
    }
    b(M.teal, 0, 0, .088, .044, height, .04);
    b(M.ivory, 0, -.1, .088, width, .035, .04);
    b(M.stone, 0, -height / 2 - .11, .105, width + .28, .10, .29);
    b(M.ivory, 0, height / 2 + .13, .03, width + .23, .07, .13);
  }, relief);
}

function planter(x, z, scale = 1) {
  const ground = .08, y = ground + .21 * scale;
  box(M.clay, x, y, z, .46 * scale, .42 * scale, .43 * scale);
  box(M.ivory, x, y + .16 * scale, z, .50 * scale, .065 * scale, .47 * scale);
  box(M.dark, x, y + .215 * scale, z, .39 * scale, .025, .36 * scale);
  for (const [dx, dz, h, rot] of [[-.13, 0, .39, -28], [.13, .03, .44, 30], [0, -.12, .56, -9], [.03, .12, .37, 25]]) {
    const part = box(M.leaf, 0, h / 2, 0, .14 * scale, h * scale, .10 * scale);
    transform(part, { rotZ: rot, move: [x + dx * scale, ground + .41 * scale, z + dz * scale] });
  }
}

function bench(x, z) {
  for (const sx of [-.63, .63]) {
    box(M.navy, x + sx, .32, z, .085, .48, .40);
    box(M.navy, x + sx, .66, z - .18, .075, .75, .075);
  }
  for (const dz of [-.16, 0, .16]) box(M.wood, x, .57, z + dz, 1.65, .07, .12);
  for (const y of [.79, .98]) roundedBox(M.wood, x, y, z - .19, 1.65, .14, .06, .018, soft);
}

function drainpipe(x, z, top) {
  cylinder(M.metal, x, top / 2 + .12, z, .052, top - .24, { seg: 8, res: 10 });
  for (const y of [.57, 2.13, top - .37]) box(M.navy, x, y, z, .145, .06, .12);
  box(M.metal, x, .16, z + .08, .115, .12, .24);
}

const atlas = () => drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" viewBox="0 0 512 256">
  <rect width="512" height="256" fill="${C.ivory}"/>
  <rect x="3" y="3" width="506" height="106" rx="10" fill="${C.ivory}" stroke="${C.teal}" stroke-width="5"/>
  <circle cx="55" cy="54" r="37" fill="${C.teal}"/>
  <g fill="${C.ivory}"><ellipse cx="44" cy="71" rx="10" ry="7"/><ellipse cx="67" cy="64" rx="10" ry="7"/>
    <path d="M49 70V31l24-5v38h-6V36l-12 3v31z"/></g>
  <g font-family="Noto Sans CJK KR, WenQuanYi Zen Hei, sans-serif" text-anchor="middle">
    <text x="300" y="72" font-size="62" font-weight="700" fill="${C.navy}">문예회관</text>
    <text x="299" y="95" font-size="16" fill="${C.teal}">우리 동네 예술마당</text>
  </g>
  <rect x="2" y="118" width="122" height="136" rx="2" fill="${C.lilac}"/>
  <path d="M12 162Q63 132 114 162V231H12z" fill="${C.ivory}"/>
  <path d="M12 162Q34 154 36 228H12M114 162Q91 154 90 228H114" fill="${C.blush}"/>
  <g stroke="${C.navy}" stroke-width="3" fill="${C.navy}"><path d="M55 206v-35l23-4v34M55 177l23-4"/><ellipse cx="49" cy="207" rx="7" ry="5"/><ellipse cx="72" cy="201" rx="7" ry="5"/></g>
  <g font-family="Noto Sans CJK KR, WenQuanYi Zen Hei, sans-serif" text-anchor="middle" fill="${C.navy}">
    <text x="63" y="140" font-size="15" font-weight="700">동네 음악회</text><text x="63" y="247" font-size="12">토요일 · 소공연장</text>
  </g>
  <rect x="130" y="118" width="122" height="136" rx="2" fill="${C.butter}"/>
  <rect x="145" y="151" width="92" height="77" fill="${C.ivory}" stroke="${C.wood || C.sand}" stroke-width="4"/>
  <path d="M147 214l26-34 18 19 17-13 27 32v8h-88z" fill="${C.sage}"/><circle cx="216" cy="170" r="10" fill="${C.peach}"/>
  <g font-family="Noto Sans CJK KR, WenQuanYi Zen Hei, sans-serif" text-anchor="middle" fill="${C.navy}">
    <text x="191" y="140" font-size="15" font-weight="700">우리동네 전시</text><text x="191" y="247" font-size="12">그림과 만나는 하루</text>
  </g>
  <rect x="258" y="118" width="122" height="136" fill="${C.sky}"/>
  <path d="M258 118h15v136h-15M365 118h15v136h-15" fill="${C.ivory}"/>
  <rect x="274" y="133" width="90" height="101" fill="${C.cream}"/>
  <path d="M277 135h19v94h-19M344 135h17v94h-17" fill="${C.blush}"/>
  <path d="M289 222V189h55v33h-5v-21h-44v21zM296 181h41v15h-41z" fill="${C.navy}"/>
  <path d="M303 182v12m5-12v12m5-12v12m5-12v12m5-12v12m5-12v12" stroke="${C.ivory}" stroke-width="3"/>
  <path d="M274 141l87 60v12l-87-60" fill="${C.white}" opacity=".25"/>
  <rect x="386" y="118" width="124" height="136" fill="${C.sky}"/>
  <rect x="394" y="130" width="107" height="108" fill="${C.cream}"/>
  <path d="M394 130h13v108h-13M489 130h12v108h-12" fill="${C.mint}"/>
  <rect x="422" y="143" width="50" height="42" fill="${C.sand}"/>
  <rect x="426" y="147" width="42" height="34" fill="${C.ivory}"/>
  <circle cx="455" cy="157" r="6" fill="${C.peach}"/><path d="M428 178l12-15 8 9 8-5 10 11z" fill="${C.sage}"/>
  <path d="M420 218l26-34 27 34M446 184v47" stroke="${C.sand}" stroke-width="5" fill="none"/>
  <rect x="403" y="217" width="87" height="7" fill="${C.sand}"/>
  <path d="M394 141l106 69v12l-106-69" fill="${C.white}" opacity=".25"/>
  <rect x="258" y="238" width="122" height="18" fill="${C.navy}"/>
  <rect x="386" y="238" width="124" height="18" fill="${C.teal}"/>
  <g font-family="Noto Sans CJK KR, WenQuanYi Zen Hei, sans-serif" text-anchor="middle" fill="${C.ivory}">
    <text x="319" y="253" font-size="17" font-weight="700">12-3</text>
    <text x="448" y="252" font-size="14">개관중</text>
  </g>
</svg>`, 512, 256);

export default async function make(row) {
  // Exact catalog envelope: x +/-4.475, rear -4.495, canopy +4.495, y 0..6.48.
  const ex = row.entrance?.x ?? -.06, ez = row.entrance?.z ?? 4.045;
  box(M.stone, 0, .09, -.615, row.w, .18, 7.52);
  box(M.stone, 0, .04, 3.82, 8.40, .08, 1.35);
  box(M.plaster, -.06, 1.855, -.615, 8.68, 3.35, 7.37, { uv: 2, res: 1.6 });
  box(M.brick, -.06, .39, -.615, 8.70, .42, 7.39, { uv: 1.8 });
  for (const sx of [-4.33, 4.21]) box(M.ivory, sx, 1.86, 3.082, .13, 2.52, .065);
  let roofDepth = 7.76;
  for (let i = 0; i < 8; i++) roofDepth = 7.76 - .12 * Math.sin(Math.atan2(.74, roofDepth / 2));
  prism(M.roof, M.plaster, -.06, 3.49, -.615, 8.78, roofDepth, .74, { ridge: 'x', slab: .12, uv: 2.3, res: 1.55 });
  box(M.navy, -.06, 3.48, 3.24, 8.78, .14, .11);
  box(M.navy, -.06, 3.48, -4.44, 8.78, .14, .11);
  box(M.navy, -.06, 4.25, -.615, 8.78, .085, .16);

  // The raised stage volume stays in the original rear position.
  box(M.ivory, -.06, 3.58, -2.458, 5.82, .18, 2.99);
  box(M.brick, -.06, 4.90, -2.458, 5.642, 2.60, 2.801, { uv: 1.9, res: 1.2 });
  box(M.roof, -.06, 6.23, -2.458, 6.04, .13, 3.201, { uv: 2.0 });
  for (const x of [-3.081, 2.961]) box(M.ivory, x, 6.34, -2.458, .10, .28, 3.201);
  for (const z of [-4.058, -.857]) box(M.ivory, -.06, 6.34, z, 6.142, .28, .10);
  roundedBox(M.ivory, -.06, 5.26, -1.012, 5.05, 1.01, .11, .035, soft);
  print(-.06, 5.26, -.95, 4.98, .95, '+z', [0, 0, 512, 112]);
  for (const x of [-2.48, 2.36]) box(M.brass, x, 4.62, -.989, .12, .09, .035);

  // Projecting foyer and front door, centred at the catalog entrance.
  box(M.stone, ex, .13, 3.47, 4.15, .26, 1.22);
  box(M.plaster, ex, 1.30, 3.40, 3.91, 2.24, 1.25, { uv: 1.5 });
  box(M.navy, ex, 1.24, ez - .035, 1.15, 2.16, .11);
  box(M.teal, ex, 1.24, ez - .001, 1.00, 2.02, .035);
  decal(M.glass, ex, 1.57, ez + .019, .83, 1.16, '+z');
  for (const x of [ex - .48, ex, ex + .48]) box(M.ivory, x, 1.25, ez + .044, .042, 2.03, .04);
  for (const y of [.25, 2.25]) box(M.ivory, ex, y, ez + .044, 1.02, .06, .04);
  box(M.wood, ex, .58, ez + .029, .87, .54, .025);
  print(ex, 1.62, ez + .025, .53, .14, '+z', [386, 238, 124, 18]);
  box(M.brass, ex + .29, 1.08, ez + .095, .038, .31, .055);
  box(M.brass, ex - .29, 1.08, ez + .095, .038, .31, .055);
  box(M.stone, ex, .145, ez + .055, 1.30, .15, .36);
  box(M.stone, ex, .075, ez + .27, 1.62, .15, .35);
  for (const x of [ex - 1.20, ex + 1.20]) windowAt([x, 1.30, 4.028], 0, .94, 1.48, x < 0 ? [258, 118, 122, 118] : [386, 118, 124, 118]);
  box(M.navy, ex, 2.47, 3.42, 4.30, .12, 1.55);
  for (const x of [ex - 2.10, ex + 2.10]) box(M.ivory, x, 2.59, 3.42, .10, .28, 1.55);
  box(M.ivory, ex, 2.59, 2.695, 4.30, .28, .10);
  box(M.ivory, ex, 2.59, 4.145, 4.30, .28, .10);
  cylinder(M.ivory, ex, 3.03, 3.11, .25, .10, { axis: 'z', seg: 12, res: 2 });
  print(ex, 3.03, 3.164, .43, .43, '+z', [14, 13, 82, 82]);
  roundedBox(M.sage, ex, 2.40, 4.145, 4.30, .13, .70, .04, soft);
  box(M.sage, ex, 2.31, 4.46, 4.30, .15, .07);
  for (const x of [ex - 1.65, ex + 1.65]) {
    const strut = box(M.ivory, x, 2.23, 4.02, .045, .40, .045);
    transform(strut, { rotX: -38, about: [x, 2.23, 4.02] });
  }
  box(M.navy, ex + .80, 2.12, 4.081, .18, .28, .14);
  box(M.lamp, ex + .80, 2.13, 4.164, .12, .17, .045);
  box(M.navy, ex + .80, 2.29, 4.12, .25, .06, .22);

  // High side lights, framed and sill-capped, matching the original three bays.
  for (const z of [-2.826, -.615, 1.596]) windowAt([4.28, 2.35, z], 90, 1.25, .80, null, .75);
  for (const z of [-2.826, -.615, 1.596]) windowAt([-4.40, 2.35, z], -90, 1.25, .80, null, .29);
  windowAt([-2.45, 2.00, -4.30], 180, 1.25, 1.10, null, .75);
  windowAt([.10, 2.00, -4.30], 180, 1.25, 1.10, null, .75);
  drainpipe(-4.31, 3.14, 3.50);
  box(M.metal, -4.31, 3.43, 3.20, .11, .12, .19);
  drainpipe(4.16, -4.37, 3.50);

  // A sheltered rear staff door, AC condenser and its pipework.
  onWall([2.59, 1.18, -4.30], 180, b => {
    b(M.ivory, 0, 0, .04, 1.09, 2.06, .09);
    b(M.teal, 0, -.02, .10, .92, 1.90, .05);
    b(M.navy, .26, -.09, .15, .06, .08, .06);
    for (const y of [-.62, -.50, -.38]) b(M.ivory, 0, y, .135, .56, .026, .025);
    b(M.navy, 0, 1.10, .15, 1.30, .08, .34);
  }, .60);
  box(M.stone, 2.59, .07, -4.34, 1.25, .14, .28);
  box(M.metal, -2.79, 1.08, -4.37, 1.05, .64, .18);
  box(M.ivory, -2.79, 1.09, -4.465, .94, .53, .02);
  cylinder(M.navy, -2.96, 1.10, -4.48, .20, .014, { axis: 'z', seg: 12, res: 1 });
  cylinder(M.metal, -2.96, 1.10, -4.485, .15, .012, { axis: 'z', seg: 12, res: 1 });
  for (const angle of [45, 135]) {
    const blade = box(M.navy, -2.96, 1.10, -4.493, .27, .026, .004);
    transform(blade, { rotZ: angle, about: [-2.96, 1.10, -4.493] });
  }
  for (const y of [.94, 1.04, 1.14, 1.24]) box(M.navy, -2.43, y, -4.49, .24, .025, .01);
  for (const x of [-3.12, -2.46]) box(M.navy, x, .70, -4.37, .07, .18, .22);
  cylinder(M.metal, -3.46, 1.67, -4.36, .032, 1.85, { seg: 8, res: 10 });
  box(M.metal, -3.30, .77, -4.36, .36, .07, .07);

  // Twin exhaust cowls sit on a plinth penetrating the pitched roof.
  box(M.stone, 3.60, 3.99, -2.68, .52, .61, .68);
  for (const z of [-2.88, -2.48]) {
    cylinder(M.metal, 3.60, 4.42, z, .11, .42, { seg: 8, res: 2 });
    cylinder(M.navy, 3.60, 4.65, z, .18, .06, { seg: 8, res: 2 });
  }
  // Acoustic louvres on the stage tower's rear and side.
  for (const [origin, angle] of [[[0, 5.12, -3.858], 180], [[2.761, 5.12, -2.45], 90]]) {
    onWall(origin, angle, b => {
      b(M.navy, 0, 0, .015, 1.20, .72, .045);
      for (let i = 0; i < 6; i++) b(M.ivory, 0, -.28 + i * .11, .055, 1.09, .045, .065);
    });
  }

  // Neighbourhood frontage: performance posters, seating, plants and recycling.
  bench(-3.05, 3.72);
  planter(2.80, 3.88, 1.06);
  planter(-1.91, 4.10, .67);
  onWall([3.16, 1.95, 3.07], 0, b => b(M.wood, 0, 0, .055, 1.06, 1.33, .10));
  print(3.16, 1.95, 3.184, .95, 1.20, '+z', [130, 118, 122, 136]);
  box(M.ivory, 2.33, 2.35, 3.12, .48, .25, .08);
  print(2.33, 2.35, 3.164, .42, .19, '+z', [258, 238, 122, 18]);
  onWall([-3.11, 2.12, 3.07], 0, b => b(M.wood, 0, 0, .055, 1.02, 1.30, .10));
  print(-3.11, 2.12, 3.184, .92, 1.16, '+z', [2, 118, 122, 136]);
  for (const [x, y] of [[-3.11, 2.97], [3.16, 2.85]]) {
    box(M.navy, x, y, 3.105, .19, .23, .09);
    box(M.lamp, x, y, 3.17, .12, .15, .06);
    box(M.navy, x, y + .14, 3.18, .27, .06, .23);
  }
  for (const [x, y, width] of [[-3.11, 2.81, 1.11], [3.16, 2.66, 1.15]]) {
    roundedBox(M.teal, x, y, 3.16, width, .07, .24, .018, soft);
  }
  for (const [x, material] of [[3.70, M.sage], [4.10, M.teal]]) {
    box(material, x, .44, 3.54, .31, .72, .34);
    box(M.navy, x, .82, 3.54, .35, .06, .38);
    box(M.dark, x, .68, 3.717, .19, .09, .012);
    decal(M.ivory, x, .46, 3.718, .16, .12, '+z');
  }
  return {
    materials: [
      { name: 'Warm mineral plaster', texture: 0 }, { name: 'Clay brick stage tower', texture: 1 },
      { name: 'Blue slate roof', texture: 2 }, { name: 'Opaque reflective glazing', texture: 3 },
      { name: 'Korean arts hall signage and displays', texture: 4 }, { name: 'Oak joinery and bench', texture: 5 },
      { name: 'Ivory frame and coping', color: rgb(P.ivory) }, { name: 'Teal doors', color: rgb(P.teal) },
      { name: 'Sage canopy', color: rgb(P.sage) }, { name: 'Navy ironwork', color: rgb(P.navy) },
      { name: 'Galvanized equipment', color: rgb(P.steel) }, { name: 'Deep recesses', color: rgb(P.charcoal) },
      { name: 'Sandstone plinth and steps', color: rgb(P.sand) }, { name: 'Clay planters', color: rgb(P.clay) },
      { name: 'Sage foliage', color: rgb(P.sage) }, { name: 'Mint accents', color: rgb(P.mint) },
      { name: 'Brass door furniture', color: rgb(P.brass) }, { name: 'Warm porch lamp', color: rgb(P.butter) },
      { name: 'Lilac accents', color: rgb(P.lilac) },
    ],
    textures: [
      await plasterTexture(P.cream, { size: 256 }),
      await brickTexture(P.clay, { rows: 8, mortar: P.sand, size: 256 }),
      await roofTexture(P.navy, { rows: 6, size: 256 }),
      await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 }),
      await atlas(), await woodTexture('oak', { size: 256, marks: false }),
    ],
    bake: { rays: 48, far: 1.2, strength: .45 },
  };
}

// Keep the original compact canal-side ferry office, its navy gable roof, rooftop signal and side-on ferry.
import { box, roundedBox, cylinder as kitCylinder, decal, prism, transform } from '../../kit.mjs';
import {
  PALETTE as P, plasterTexture, concreteTexture, glassTexture, roofTexture, woodTexture, drawing,
} from '../../style.mjs';

const M = { wall: 0, stone: 1, glass: 2, roof: 3, wood: 4, art: 5,
  navy: 6, teal: 7, mint: 8, butter: 9, clay: 10, ivory: 11, steel: 12,
  dark: 13, brass: 14, water: 15, sage: 16 };
const lin = c => [...c.map(v => { const n = v / 255; return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4; }), 1];
const css = c => `rgb(${c.join(',')})`;
const soft = { seg: 1, res: 8 };
const tube = { seg: 8, res: 4 };

// The kit's z-axis cylinder swaps axes and winding; reverse triangles for outward-facing discs.
function cylinder(material, x, y, z, radius, length, options = {}) {
  const p = kitCylinder(material, x, y, z, radius, length, options);
  if (options.axis === 'z') for (let i = 0; i < p.indices.length; i += 3)
    [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
  return p;
}

function artAtlas() {
  const c = P;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <rect width="512" height="512" fill="${css(c.ivory)}"/>
    <rect x="4" y="4" width="504" height="122" rx="15" fill="${css(c.navy)}" stroke="${css(c.brass)}" stroke-width="7"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${css(c.ivory)}">
      <text x="256" y="56" font-size="42" font-weight="bold">운하 수문 · 페리</text>
      <text x="256" y="105" font-size="34">선착장 대기실</text>
    </g>
    <g transform="translate(4 140)">
      <rect width="244" height="158" rx="8" fill="${css(c.sky)}"/>
      <path d="M9 18H235V132H9Z" fill="${css(c.cream)}"/>
      <rect x="20" y="27" width="204" height="62" rx="4" fill="${css(c.navy)}"/>
      <rect x="26" y="32" width="192" height="49" fill="${css(c.sky)}"/>
      <path d="M31 69Q62 49 88 67T147 65T212 63" fill="none" stroke="${css(c.teal)}" stroke-width="7"/>
      <circle cx="63" cy="53" r="10" fill="${css(c.butter)}"/>
      <rect x="29" y="98" width="186" height="33" rx="5" fill="${css(c.sand)}"/>
      <path d="M42 99V140M201 99V140M30 111H214" stroke="${css(c.clay)}" stroke-width="7"/>
      <path d="M30 136H215" stroke="${css(c.navy)}" stroke-width="5"/>
      <rect x="174" y="20" width="39" height="45" rx="3" fill="${css(c.ivory)}"/>
      <path d="M181 31H207M181 40H203M181 49H207" stroke="${css(c.teal)}" stroke-width="4"/>
      <path d="M10 145H233" stroke="${css(c.navy)}" stroke-width="7"/>
    </g>
    <g transform="translate(264 140)">
      <rect width="244" height="158" rx="8" fill="${css(c.sky)}"/>
      <path d="M9 18H235V132H9Z" fill="${css(c.cream)}"/>
      <rect x="20" y="26" width="103" height="68" rx="4" fill="${css(c.navy)}"/>
      <rect x="25" y="31" width="93" height="58" fill="${css(c.ivory)}"/>
      <text x="71" y="49" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="${css(c.navy)}">운항 안내</text>
      <path d="M34 58H111M34 67H105M34 76H111" stroke="${css(c.teal)}" stroke-width="4"/>
      <path d="M141 85V49Q141 40 150 40H216V96H141Z" fill="${css(c.clay)}"/>
      <path d="M145 55H211M145 68H211M145 81H211" stroke="${css(c.butter)}" stroke-width="7"/>
      <path d="M154 97V141M205 97V141" stroke="${css(c.navy)}" stroke-width="6"/>
      <path d="M134 95H222" stroke="${css(c.navy)}" stroke-width="8"/>
      <path d="M19 128Q39 102 58 128Q78 104 95 128" fill="none" stroke="${css(c.sage)}" stroke-width="8"/>
      <rect x="26" y="116" width="57" height="19" rx="6" fill="${css(c.peach)}"/>
      <path d="M10 145H233" stroke="${css(c.navy)}" stroke-width="7"/>
    </g>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="4" y="313" width="164" height="76" rx="8" fill="${css(c.butter)}" stroke="${css(c.brass)}" stroke-width="4"/>
      <text x="86" y="345" font-size="20" fill="${css(c.navy)}">다음 배</text><text x="86" y="374" font-size="23" fill="${css(c.clay)}">10:30 출항</text>
      <rect x="178" y="313" width="146" height="76" rx="8" fill="${css(c.teal)}" stroke="${css(c.ivory)}" stroke-width="4"/>
      <text x="251" y="346" font-size="22" fill="${css(c.ivory)}">수위 정상</text><text x="251" y="375" font-size="17" fill="${css(c.ivory)}">안전 운항 중</text>
      <rect x="334" y="313" width="174" height="76" rx="8" fill="${css(c.navy)}" stroke="${css(c.ivory)}" stroke-width="4"/>
      <text x="421" y="360" font-family="sans-serif" font-size="36" fill="${css(c.ivory)}">12-3</text>
      <rect x="4" y="401" width="162" height="84" rx="8" fill="${css(c.ivory)}" stroke="${css(c.teal)}" stroke-width="5"/>
      <text x="85" y="436" font-size="21" fill="${css(c.navy)}">어서 오세요</text><text x="85" y="466" font-size="20" fill="${css(c.clay)}">영업중</text>
      <rect x="176" y="401" width="168" height="84" rx="8" fill="${css(c.clay)}" stroke="${css(c.ivory)}" stroke-width="4"/>
      <text x="260" y="454" font-size="29" fill="${css(c.ivory)}">수문호</text>
      <rect x="354" y="401" width="154" height="84" rx="8" fill="${css(c.sage)}" stroke="${css(c.ivory)}" stroke-width="4"/>
      <text x="431" y="438" font-size="17" fill="${css(c.navy)}">물길 따라</text><text x="431" y="465" font-size="17" fill="${css(c.navy)}">천천히 가요</text>
    </g>
  </svg>`;
}

export default async function make(row) {
  const textures = [
    await plasterTexture(P.cream, { size: 128, seed: 91 }),
    await concreteTexture(P.sand, { size: 128, joint: .65 }),
    await glassTexture({ size: 128, tint: P.sky, curtain: P.ivory, seed: 111 }),
    await roofTexture(P.navy, { size: 128, rows: 11, seed: 101 }),
    await woodTexture('oak', { size: 128, marks: false }),
    await drawing(artAtlas(), 512, 512),
  ];
  const materials = [];
  const mat = (name, color, texture) => {
    const i = materials.length;
    materials.push({ name, ...(color ? { color: lin(color) } : {}), ...(texture !== undefined ? { texture } : {}) });
    return i;
  };
  mat('Warm plaster', null, 0); mat('Canal stone and paving', null, 1); mat('Opaque reflected ferry-room glass', null, 2);
  mat('Deep navy roof tiles', null, 3); mat('Oak pier and bench slats', null, 4); mat('Korean station signs and room views', null, 5);
  mat('Muted navy trim', P.navy); mat('Canal teal paint', P.teal); mat('Mint enamel', P.mint); mat('Butter safety paint', P.butter);
  mat('Ferry clay red', P.clay); mat('Warm ivory', P.ivory); mat('Galvanized steel', P.steel); mat('Soft charcoal', P.charcoal);
  mat('Aged brass', P.brass); mat('Canal water', P.sky); mat('Plant sage', P.sage);

  const patch = (x, y, z, w, h, rect, facing = '+z') => {
    const p = decal(M.art, x, y, z, w, h, facing), [u, v, rw, rh] = rect.map(n => n / 512);
    p.uvs = [u, v + rh, u + rw, v + rh, u + rw, v, u, v];
    return p;
  };
  const sign = (x, y, z, w, h, rect, facing = '+z') => patch(x, y, z, w, h, rect, facing);

  // A full-footprint low quay/plinth keeps the building grounded and the original dock composition intact.
  box(M.stone, 0, .07, 0, row.w, .14, row.d, { uv: 1.3 });
  box(M.ivory, -.53, .16, -.16, 3.87, .06, 3.54, { uv: 1.25 });
  for (const z of [-1.72, 1.39]) box(M.steel, -.53, .202, z, 3.62, .028, .055);
  for (const x of [-2.31, 1.25]) box(M.steel, x, .202, -.16, .055, .028, 3.16);

  // Original single-storey terminal mass, pale walls, dark plinth and familiar yellow belt.
  box(M.navy, -.55, .42, -.16, 3.42, .46, 3.06);
  box(M.wall, -.55, 1.79, -.16, 3.38, 2.72, 3.02, { uv: 1.4, res: .75 });
  for (const [y, material, thick] of [[.68, M.steel, .07], [2.18, M.butter, .075], [2.28, M.navy, .045]])
    box(material, -.55, y, -.16, 3.48, thick, 3.1);
  box(M.stone, -.55, .31, -.16, 3.48, .22, 3.1);
  // A small entrance projection reaches the catalogued front threshold at z=2.4.
  for (const x of [-.60, .60]) box(M.wall, x, 1.32, 1.88, .18, 2.42, 1.04, { uv: 1.1 });
  box(M.wall, 0, 2.50, 1.88, 1.38, .25, 1.04, { uv: 1.1 });
  for (const x of [-.54, .54]) box(M.ivory, x, 1.38, 2.355, .06, 2.40, .09);
  box(M.ivory, 0, 2.52, 2.355, 1.14, .12, .09);
  box(M.navy, 0, 1.25, 2.35, 1.00, 2.18, .08);
  decal(M.glass, 0, 1.31, 2.392, .82, 1.88, '+z');
  // Interior-facing ticket/waiting-room cues on the door glass, plus push bar and handle.
  patch(0, 1.60, 2.397, .48, .42, [4, 401, 162, 84]);
  box(M.ivory, 0, .43, 2.375, .83, .32, .025);
  box(M.steel, .35, 1.20, 2.395, .23, .045, .01);
  box(M.navy, -.34, 1.32, 2.395, .032, 1.82, .008);
  box(M.navy, .35, 2.39, 2.20, .18, .12, .20);
  box(M.butter, .35, 2.37, 2.282, .12, .065, .018);
  // Shallow accessible threshold and two broad, low steps, all inside the footprint.
  box(M.stone, 0, .20, 2.18, 1.46, .12, .40);
  box(M.ivory, 0, .28, 2.04, 1.28, .08, .30);
  box(M.steel, 0, .336, 2.04, 1.17, .025, .23);
  box(M.teal, 0, 2.53, 2.07, 1.68, .11, .53);
  for (let i = 0; i < 7; i++) box(M.ivory, -.73 + i * .243, 2.592, 2.07, .11, .012, .49);

  function windowAt(x, y, z, w, h, facing, scene) {
    const pieces = [];
    pieces.push(box(M.navy, 0, 0, 0, w + .13, h + .14, .085));
    pieces.push(decal(M.glass, 0, 0, .047, w, h, '+z'));
    if (scene) pieces.push(patch(0, 0, .053, w * .84, h * .72, scene));
    for (const sx of [-1, 1]) pieces.push(box(M.ivory, sx * (w / 2 + .022), 0, .063, .045, h + .11, .045));
    for (const sy of [-1, 1]) pieces.push(box(M.ivory, 0, sy * (h / 2 + .022), .063, w + .12, .045, .045));
    pieces.push(box(M.teal, 0, 0, .071, .035, h, .035));
    pieces.push(box(M.stone, 0, -h / 2 - .09, .088, w + .25, .085, .24));
    pieces.push(box(M.navy, 0, -h / 2 - .15, .08, w + .19, .035, .18));
    const rotY = facing === '-z' ? 180 : facing === '+x' ? 90 : facing === '-x' ? -90 : 0;
    for (const p of pieces) transform(p, { rotY, move: [x, y, z] });
  }
  // Two broad ticket-hall windows and a smaller side waiting-room window, with printed furniture behind glass.
  windowAt(-1.63, 1.45, 1.355, 1.08, 1.05, '+z', [4, 140, 244, 158]);
  windowAt(.60, 1.45, 1.355, 1.00, 1.05, '+z', [264, 140, 244, 158]);
  windowAt(1.155, 1.54, -.83, .97, 1.16, '+x', [264, 140, 244, 158]);
  windowAt(1.155, 1.54, .36, .92, 1.16, '+x', [4, 140, 244, 158]);
  windowAt(-2.255, 1.49, -.80, .94, 1.05, '-x', [4, 140, 244, 158]);

  // Front retains the three nautical portholes and gains an easily read two-line Korean station sign.
  for (const x of [-1.72, -.95, .94]) {
    cylinder(M.navy, x, 2.43, 1.37, .205, .08, { ...tube, axis: 'z' });
    cylinder(M.brass, x, 2.43, 1.421, .174, .035, { ...tube, axis: 'z' });
    cylinder(M.glass, x, 2.43, 1.444, .128, .035, { ...tube, axis: 'z' });
    cylinder(M.teal, x, 2.43, 1.466, .028, .025, { ...tube, axis: 'z' });
  }
  box(M.navy, -.55, 2.99, 1.385, 2.91, .46, .095);
  sign(-.55, 2.99, 1.437, 2.78, .39, [4, 4, 504, 122]);
  // A side-facing timetable and water-level plaque enrich the service elevation.
  box(M.navy, 1.205, 2.39, -.15, .09, .48, 1.02);
  sign(1.255, 2.39, -.15, .88, .39, [4, 313, 164, 76], '+x');
  box(M.teal, 1.205, 2.84, -.15, .09, .16, .66);
  sign(1.255, 2.84, -.15, .56, .12, [178, 313, 146, 76], '+x');
  // Rear-facing panes and a separate canal-level notice make the back elevation as cared-for as the quay face.
  windowAt(-1.55, 1.51, -1.685, .91, 1.05, '-z', [4, 140, 244, 158]);
  windowAt(.45, 1.51, -1.685, .91, 1.05, '-z', [264, 140, 244, 158]);
  box(M.navy, -.55, 2.40, -1.715, 1.27, .42, .08);
  sign(-.55, 2.40, -1.759, 1.16, .33, [178, 313, 146, 76], '-z');

  // Deep navy gabled roof matches the original roof massing; gable ends remain warm plaster.
  prism(M.roof, M.wall, -.55, 3.17, -.16, 3.83, 3.45, 1.02, { ridge: 'z', slab: .14, uv: 1.1, res: .78 });
  box(M.navy, -.55, 4.19, -.16, .16, .16, 3.43);
  for (const x of [-2.43, 1.33]) box(M.navy, x, 3.14, -.16, .11, .16, 3.48);
  // Gutters, downpipes and neatly clipped pipe brackets.
  for (const x of [-2.34, 1.24]) {
    cylinder(M.steel, x, 1.83, 1.43, .036, 2.60, { seg: 8, res: 4 });
    for (const y of [.62, 1.75, 2.87]) box(M.navy, x, y, 1.43, .105, .045, .10);
  }
  cylinder(M.steel, -2.34, 1.85, -1.71, .032, 2.58, { seg: 8, res: 4 });
  // Warm oak fascia and fine queue slats at the front of the waiting room.
  box(M.wood, -.55, .56, 1.445, 3.25, .13, .045);
  for (const x of [-2.06, -1.32, .22, .96]) box(M.navy, x, .53, 1.54, .055, .52, .055);
  for (const y of [.72, .90]) box(M.wood, -.55, y, 1.54, 3.16, .105, .045);

  // Original side quay and red-and-cream ferry, kept beside the terminal within the shared footprint.
  box(M.water, 1.91, .19, -.02, 1.30, .08, 3.78, { uv: 1.1 });
  box(M.stone, 1.91, .245, -.02, 1.34, .045, 3.84);
  box(M.water, 1.91, .275, -.02, 1.22, .025, 3.70);
  for (const z of [-1.70, 1.66]) box(M.ivory, 1.91, .296, z, 1.19, .018, .07);
  for (const x of [1.32, 2.48]) for (const z of [-1.63, 1.58]) {
    cylinder(M.steel, x, .39, z, .065, .30, { seg: 8, res: 4 });
    cylinder(M.brass, x, .55, z, .09, .035, { seg: 8, res: 4 });
  }
  // Simple stepped hull reads as the little passenger ferry from street distance.
  roundedBox(M.clay, 1.91, .48, -.08, 1.12, .42, 2.52, .12, soft);
  roundedBox(M.navy, 1.91, .32, -.08, .86, .17, 2.30, .07, soft);
  box(M.ivory, 1.91, .72, -.09, 1.00, .13, 2.20);
  roundedBox(M.wall, 1.91, 1.13, -.25, .82, .70, 1.06, .065, soft);
  box(M.navy, 1.91, 1.52, -.25, .91, .10, 1.17);
  box(M.teal, 1.91, 1.584, -.25, .76, .035, 1.00);
  // Passenger cabin glazing: large, bright panes on bow and quay-facing side.
  box(M.navy, 1.91, 1.17, .286, .68, .39, .045);
  decal(M.glass, 1.91, 1.17, .313, .58, .29, '+z');
  box(M.navy, 2.335, 1.17, -.25, .045, .40, .82);
  decal(M.glass, 2.361, 1.17, -.25, .75, .29, '+x');
  for (const z of [-.51, -.12]) box(M.ivory, 2.39, 1.17, z, .035, .40, .035);
  box(M.steel, 1.91, .80, -.25, .91, .045, 1.10);
  sign(1.91, 1.60, .352, .48, .18, [176, 401, 168, 84]);
  box(M.navy, 1.91, 1.64, -.25, .68, .04, .64);
  cylinder(M.steel, 2.19, 1.83, -.63, .055, .44, { seg: 8, res: 4 });
  cylinder(M.navy, 2.19, 2.07, -.63, .095, .05, { seg: 8, res: 4 });
  // Mooring cleats and a short safety rail around the passenger boarding edge.
  for (const z of [-1.15, .96]) {
    box(M.steel, 2.43, .40, z, .18, .07, .10);
    box(M.brass, 2.43, .45, z, .13, .025, .045);
  }
  for (const z of [-1.44, -1.05, -.66]) {
    cylinder(M.steel, 1.32, .60, z, .025, .63, { seg: 8, res: 4 });
    box(M.steel, 1.32, .90, z, .045, .035, .045);
  }

  // Rooftop nautical beacon preserves the oversized circular roof emblem from the original.
  box(M.navy, -.55, 4.28, -.57, 1.04, .18, .72);
  for (const x of [-.88, -.22]) {
    cylinder(M.steel, x, 4.55, -.57, .045, .48, { seg: 8, res: 4 });
    box(M.butter, x, 4.79, -.57, .18, .075, .18);
  }
  cylinder(M.clay, -.55, 5.13, -.57, .61, .18, { ...tube, axis: 'z' });
  cylinder(M.navy, -.55, 5.13, -.57 + .104, .48, .035, { ...tube, axis: 'z' });
  cylinder(M.butter, -.55, 5.13, -.57 + .132, .31, .035, { ...tube, axis: 'z' });
  cylinder(M.teal, -.55, 5.13, -.57 + .160, .22, .035, { ...tube, axis: 'z' });
  cylinder(M.navy, -.55, 5.13, -.57 + .187, .095, .035, { ...tube, axis: 'z' });
  cylinder(M.brass, -.55, 5.13, -.57 + .214, .044, .035, { ...tube, axis: 'z' });
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    cylinder(i % 2 ? M.butter : M.ivory, -.55 + Math.cos(a) * .53, 5.13 + Math.sin(a) * .53, -.34,
      .045, .045, { ...tube, axis: 'z' });
  }
  cylinder(M.steel, -.55, 5.72, -.57, .027, .28, { seg: 8, res: 4 });
  cylinder(M.butter, -.55, 5.8425, -.57, .055, .035, { seg: 8, res: 4 });

  // Rooftop water tank and vent sit on the slope, with their bases seated to its pitch.
  const roofY = x => 3.17 + 1.02 * (1 - Math.min(1, Math.abs(x + .55) / 1.725));
  const tankX = .66, tankY = roofY(tankX) + .24;
  cylinder(M.steel, tankX, tankY, -.78, .28, .46, { seg: 10, res: 4 });
  cylinder(M.ivory, tankX, tankY + .24, -.78, .30, .045, { seg: 10, res: 4 });
  cylinder(M.navy, tankX, tankY - .23, -.78, .31, .055, { seg: 10, res: 4 });
  box(M.teal, tankX, tankY, -.49, .36, .12, .025);
  const ventX = -1.37, ventY = roofY(ventX) + .20;
  cylinder(M.navy, ventX, ventY, -.85, .14, .38, { seg: 8, res: 4 });
  cylinder(M.steel, ventX, ventY + .20, -.85, .21, .055, { seg: 8, res: 4 });
  // A tiny roof-edge weather vane and its direction crossbar.
  cylinder(M.steel, -.08, roofY(-.08) + .24, -.80, .025, .46, { seg: 8, res: 4 });
  box(M.butter, -.08, roofY(-.08) + .47, -.80, .44, .035, .035);
  box(M.clay, .11, roofY(-.08) + .47, -.80, .18, .035, .035);

  // Air conditioner, route-map cabinet, tap, number plate, bin, bench, planters and ferry-lane markers.
  roundedBox(M.ivory, 1.27, 1.88, -1.15, .20, .58, .78, .035, soft);
  cylinder(M.steel, 1.382, 1.88, -1.15, .205, .012, { ...tube, axis: 'x' });
  cylinder(M.navy, 1.391, 1.88, -1.15, .145, .014, { ...tube, axis: 'x' });
  for (let i = -2; i <= 2; i++) box(M.ivory, 1.402, 1.88 + i * .052, -1.15, .012, .018, .35);
  for (const z of [-1.42, -.88]) box(M.steel, 1.27, 1.53, z, .22, .12, .05);
  box(M.steel, 1.18, .74, .55, .045, .74, .045);
  cylinder(M.steel, 1.18, .39, .55, .08, .04, { seg: 8, res: 4 });
  box(M.navy, -2.266, 2.88, -.27, .06, .27, .54);
  sign(-2.232, 2.88, -.27, .43, .20, [334, 313, 174, 76], '-x');
  // Small warm entrance lamp and a separate room-hours plaque.
  box(M.navy, .70, 2.15, 2.30, .18, .20, .09);
  box(M.butter, .70, 2.14, 2.352, .12, .10, .018);
  box(M.navy, .72, 2.37, 2.25, .41, .18, .07);
  sign(.72, 2.37, 2.291, .34, .12, [4, 401, 162, 84]);

  // Waiting bench with backrest, two leafy pots and a lidded recycling bin.
  for (const z of [1.77, 2.12]) for (const x of [-2.02, -1.18]) box(M.navy, x, .35, z, .055, .34, .055);
  for (let i = 0; i < 4; i++) box(M.wood, -1.60, .55, 1.70 + i * .14, 1.05, .07, .12);
  for (const x of [-2.02, -1.18]) box(M.navy, x, .75, 1.66, .05, .48, .05);
  for (const y of [.76, .94]) box(M.wood, -1.60, y, 1.67, 1.05, .11, .055);
  function plant(x, z, size = 1) {
    cylinder(M.clay, x, .30 * size, z, .18 * size, .34 * size, { seg: 8, res: 4 });
    cylinder(M.ivory, x, .48 * size, z, .19 * size, .045 * size, { seg: 8, res: 4 });
    cylinder(M.dark, x, .505 * size, z, .14 * size, .012, { seg: 8, res: 4 });
    for (const [dx, dy, dz, w] of [[-.10, .76, 0, .23], [.10, .83, -.02, .24], [0, .96, .04, .22]])
      roundedBox(M.sage, x + dx * size, dy * size, z + dz * size, w * size, .32 * size, .22 * size, .08 * size, soft);
  }
  plant(-2.30, 2.16, .82); plant(-2.31, -1.95, .72);
  roundedBox(M.teal, .93, .45, 1.70, .34, .56, .34, .04, soft);
  box(M.navy, .93, .75, 1.70, .37, .055, .37);
  box(M.ivory, .93, .51, 1.879, .16, .12, .018);
  box(M.steel, -.53, .22, -2.24, .94, .10, .20);
  for (const x of [-.84, -.22]) box(M.navy, x, .47, -2.20, .045, .42, .045);
  box(M.steel, -.53, .70, -2.20, .84, .04, .055);
  for (const z of [-1.48, -.65, .18, 1.02]) {
    box(M.butter, 2.53, .33, z, .07, .035, .31);
    cylinder(M.steel, 2.49, .60, z, .027, .52, { seg: 8, res: 4 });
    cylinder(M.butter, 2.49, .88, z, .055, .04, { seg: 8, res: 4 });
  }

  return { materials, textures, bake: { rays: 48, far: .78, strength: .44 } };
}

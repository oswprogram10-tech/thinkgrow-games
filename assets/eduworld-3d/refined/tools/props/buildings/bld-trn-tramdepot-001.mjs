// A restored neighbourhood tram depot: original brick gable, green shelter,
// twin tall doorways, short apron rails, round stop pole and rooftop tram retained.
import { allParts, box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE as P, brickTexture, plasterTexture, roofTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

const css = (c) => `rgb(${c.join(',')})`;
const ink = css(P.charcoal), cream = css(P.cream), teal = css(P.teal);
const atlas = { sign: [0, 0, 512, 80], office: [0, 80, 192, 120], workshop: [192, 80, 128, 120],
  timetable: [320, 80, 112, 176], number: [432, 80, 80, 48], stop: [432, 128, 80, 80], open: [432, 208, 80, 48],
  shelter: [0, 200, 256, 56], route: [256, 200, 64, 56] };

async function stationArtwork() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${cream}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${ink}">
      <rect x="3" y="3" width="506" height="74" rx="10" fill="${cream}" stroke="${teal}" stroke-width="5"/>
      <g transform="translate(18 16)"><rect x="0" y="8" width="62" height="37" rx="6" fill="${css(P.butter)}" stroke="${ink}" stroke-width="3"/>
        <path d="M-3 8H65M7 0H55M30 0V-7M0 35H62" stroke="${ink}" stroke-width="4"/>
        <path d="M7 15H18V29H7ZM25 15H36V29H25ZM43 15H54V29H43Z" fill="${css(P.sky)}"/>
        <circle cx="12" cy="49" r="6"/><circle cx="50" cy="49" r="6"/></g>
      <text x="293" y="36" font-size="35" font-weight="bold">클래식 노면전차</text>
      <text x="293" y="65" font-size="23" fill="${teal}">차고지 · 정거장</text>
      <g transform="translate(0 80)">
        <rect width="192" height="120" fill="${css(P.navy)}"/>
        <rect x="8" y="7" width="176" height="102" fill="${css(P.sand)}"/>
        <rect x="70" y="12" width="76" height="54" rx="2" fill="${cream}"/>
        <path d="M77 55L94 32L115 42L136 19M77 20L97 52L136 55" fill="none" stroke="${teal}" stroke-width="4"/>
        <circle cx="94" cy="32" r="4" fill="${css(P.clay)}"/><circle cx="115" cy="42" r="4" fill="${css(P.clay)}"/>
        <path d="M17 22H52V67H17Z" fill="${css(P.warmGrey)}"/><path d="M22 29H47M22 37H43M22 46H47M22 55H43" stroke="${cream}" stroke-width="4"/>
        <rect x="9" y="80" width="174" height="30" fill="${css(P.clay)}"/>
        <rect x="15" y="75" width="162" height="7" fill="${css(P.ivory)}"/>
        <rect x="105" y="61" width="23" height="16" rx="2" fill="${ink}"/>
        <path d="M150 76V60M144 65L150 53L157 65" fill="${css(P.sage)}" stroke="${css(P.sage)}" stroke-width="3"/>
        <path d="M15 8L76 68M114 8L175 68" stroke="${css(P.white)}" stroke-opacity=".20" stroke-width="9"/>
      </g>
      <g transform="translate(192 80)">
        <rect width="128" height="120" fill="${css(P.navy)}"/>
        <rect x="7" y="6" width="114" height="104" fill="${css(P.warmGrey)}"/>
        <rect x="20" y="10" width="88" height="9" fill="${css(P.butter)}"/>
        <path d="M15 74H114V82H15ZM25 82V109M102 82V109" stroke="${ink}" stroke-width="6" fill="${css(P.sand)}"/>
        <path d="M25 29V58M40 31L48 40L40 49M62 29V59M77 31H103V57H77Z" fill="none" stroke="${css(P.cream)}" stroke-width="5"/>
        <rect x="21" y="65" width="24" height="10" fill="${css(P.clay)}"/><rect x="77" y="59" width="23" height="16" fill="${teal}"/>
        <path d="M11 9L98 107" stroke="${css(P.white)}" stroke-opacity=".18" stroke-width="8"/>
      </g>
      <g transform="translate(320 80)">
        <rect x="3" y="3" width="106" height="170" rx="5" fill="${css(P.ivory)}" stroke="${teal}" stroke-width="5"/>
        <rect x="5" y="5" width="102" height="31" fill="${teal}"/>
        <text x="56" y="27" font-size="20" fill="${cream}">운행 안내</text>
        <text x="56" y="54" font-size="13">동네 순환 01</text>
        <path d="M25 75H82V117H48V137" fill="none" stroke="${css(P.clay)}" stroke-width="5"/>
        <g fill="${cream}" stroke="${teal}" stroke-width="3"><circle cx="25" cy="75" r="5"/><circle cx="54" cy="75" r="5"/><circle cx="82" cy="75" r="5"/><circle cx="82" cy="117" r="5"/><circle cx="48" cy="137" r="5"/></g>
        <text x="56" y="158" font-size="14">10분 간격</text>
      </g>
      <g transform="translate(432 80)"><rect x="3" y="3" width="74" height="42" rx="7" fill="${css(P.navy)}"/>
        <text x="40" y="34" font-size="30" fill="${cream}">12-3</text></g>
      <g transform="translate(432 128)"><rect width="80" height="80" fill="${css(P.butter)}"/>
        <text x="40" y="35" font-size="27">트램</text><text x="40" y="65" font-size="24">01</text></g>
      <g transform="translate(432 208)"><rect x="2" y="2" width="76" height="44" rx="5" fill="${css(P.ivory)}" stroke="${teal}" stroke-width="3"/>
        <text x="40" y="30" font-size="20">운영 중</text></g>
      <g transform="translate(0 200)"><rect x="3" y="3" width="250" height="50" rx="6" fill="${cream}" stroke="${teal}" stroke-width="4"/>
        <text x="128" y="39" font-size="33">트램 정거장</text></g>
      <g transform="translate(256 200)"><rect x="3" y="3" width="58" height="50" rx="8" fill="${teal}"/>
        <text x="32" y="42" font-size="39" fill="${cream}">01</text></g>
    </g></svg>`, 512, 256);
}

export default async function make(row) {
  const BRICK = 0, STONE = 1, ROOF = 2, GLASS = 3, WOOD = 4, ART = 5,
    GREEN = 6, DARK = 7, METAL = 8, BUTTER = 9, RED = 10, LEAF = 11, LIGHT = 12, IVORY = 13, SOIL = 14;
  const flat = (name, c) => ({ name, color: [...c.map(v => v / 255), 1] });
  const materials = [
    { name: 'Soft terracotta running-bond brick', texture: 0 },
    { name: 'Warm lime render and stone', texture: 1 },
    { name: 'Blue-grey slate roof tiles', texture: 2 },
    { name: 'Opaque reflected window glass', texture: 3 },
    { name: 'Oak bench and timber trim', texture: 4 },
    { name: 'Korean depot signs and rooms', texture: 5 },
    flat('Heritage green painted steel', P.teal), flat('Charcoal iron', P.charcoal),
    flat('Pale steel and gutters', P.steel), flat('Butter yellow tram', P.butter),
    flat('Terracotta tram skirt and flowerpots', P.clay), flat('Sage foliage', P.sage),
    flat('Warm light glass', P.butter), flat('Ivory trim', P.ivory), flat('Potting soil', P.charcoal),
  ];
  const textures = [await brickTexture(P.clay, { rows: 12, size: 256 }),
    await plasterTexture(P.cream, { size: 128 }), await roofTexture(P.navy, { rows: 7, size: 256 }),
    await glassTexture({ tint: P.sky, size: 128 }), await woodTexture('oak', { size: 128, marks: false }), await stationArtwork()];
  const soft = (m, x, y, z, w, h, d, r = .035) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10 });
  const cyl = (m, x, y, z, r, len, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, len, { axis, seg, res: 10 });
  const art = (key, x, y, z, w, h, facing = '+z') => {
    const p = decal(ART, x, y, z, w, h, facing), [u, v, aw, ah] = atlas[key];
    for (let i = 0; i < p.uvs.length; i += 2) {
      p.uvs[i] = (u + .7 + p.uvs[i] * (aw - 1.4)) / 512;
      p.uvs[i + 1] = (v + .7 + p.uvs[i + 1] * (ah - 1.4)) / 256;
    }
    return p;
  };
  const feature = (x, y, z, facing, fn) => {
    const first = allParts().length;
    fn();
    for (const p of allParts().slice(first)) transform(p, { rotY: { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing], move: [x, y, z] });
  };
  const window = (x, y, z, w, h, facing, room) => feature(x, y, z, facing, () => {
    box(STONE, 0, 0, 0, w + .16, h + .16, .10);
    box(DARK, 0, 0, .061, w + .025, h + .025, .035);
    decal(GLASS, 0, 0, .081, w, h, '+z');
    if (room) art(room, 0, -.025, .083, w * .84, h * .80);
    for (const sx of [-1, 1]) box(GREEN, sx * w / 2, 0, .092, .045, h + .03, .045);
    for (const sy of [-1, 1]) box(GREEN, 0, sy * h / 2, .092, w, .045, .045);
    box(STONE, 0, -h / 2 - .09, .055, w + .28, .10, .26);
    box(GREEN, 0, 0, .10, .035, h, .045);
  });

  // Exact catalog footprint. All entrance and rail details stay on this paved apron.
  soft(STONE, 0, .08, 0, row.w, .16, row.d, .045);
  box(STONE, 0, .18, -.02, 5.02, .04, 4.58);
  for (const z of [-1.8, -1.05, -.3, .45, 1.2, 1.95]) box(METAL, 0, .202, z, 4.97, .004, .013);
  for (const x of [-1.8, -.6, .6, 1.8]) box(METAL, x, .202, 0, .012, .004, 4.54);

  // Original tall red-brick two-storey block, left of its low green waiting shelter.
  box(BRICK, -.62, 1.77, -.22, 3.52, 3.14, 3.64, { uv: 1.35, res: 1.1 });
  box(STONE, -.62, .36, -.22, 3.60, .30, 3.72);
  box(STONE, -.62, 2.12, -.22, 3.61, .115, 3.73);
  box(STONE, -.62, 3.34, -.22, 3.64, .14, 3.76);
  for (const x of [-2.36, 1.12]) for (const z of [-2.02, 1.58])
    box(STONE, x, 1.80, z, .13, 2.9, .14);

  // The left portal remains the tall blue depot bay; rails meet its threshold.
  box(DARK, -1.31, 1.17, 1.642, 1.35, 1.87, .07);
  box(GREEN, -1.31, 1.16, 1.694, 1.18, 1.77, .055);
  for (const x of [-1.62, -1.00]) {
    decal(GLASS, x, 1.33, 1.727, .51, 1.21, '+z');
    art('workshop', x, 1.26, 1.730, .43, .97);
    box(STONE, x, 1.95, 1.73, .52, .055, .04);
    box(GREEN, x, .48, 1.73, .50, .19, .045);
  }
  for (const x of [-1.955, -.665]) box(STONE, x, 1.16, 1.688, .10, 1.88, .18);
  box(STONE, -1.31, 2.055, 1.69, 1.43, .12, .20);
  box(GREEN, -1.31, 1.16, 1.745, .055, 1.76, .06);
  box(METAL, -1.25, 1.12, 1.80, .035, .22, .045);
  for (const x of [-1.70, -.92]) box(METAL, x, .218, 2.00, .045, .030, .80);
  for (const z of [1.73, 1.93, 2.13, 2.33]) box(WOOD, -1.31, .206, z, 1.01, .026, .075);

  // Shallow ticket-door vestibule reaches the catalog entrance at (0,+2.4).
  for (const x of [-.49, .49]) box(STONE, x, 1.20, 1.98, .12, 1.92, .78);
  box(DARK, 0, 1.18, 2.351, .86, 1.83, .055);
  for (const x of [-.435, .435]) box(GREEN, x, 1.20, 2.372, .065, 1.89, .046);
  box(GREEN, 0, 2.12, 2.372, .93, .07, .046);
  decal(GLASS, 0, 1.35, 2.396, .79, 1.34, '+z');
  art('office', 0, 1.39, 2.398, .67, 1.12);
  box(GREEN, 0, .53, 2.375, .81, .40, .045);
  box(GREEN, 0, .76, 2.382, .81, .06, .028);
  box(METAL, .25, 1.17, 2.387, .035, .26, .022);
  art('open', -.03, 1.75, 2.400, .40, .24);
  box(STONE, 0, .235, 2.19, 1.12, .07, .42);
  box(METAL, 0, .275, 2.35, .80, .012, .10);
  soft(GREEN, 0, 2.24, 1.98, 1.24, .12, .84, .025);
  for (const x of [-.48, -.24, 0, .24, .48]) box(IVORY, x, 2.235, 2.394, .11, .085, .012);
  for (const x of [-.45, .45]) {
    const brace = box(GREEN, x, 2.05, 1.86, .05, .43, .05);
    transform(brace, { rotX: -40, about: [x, 2.05, 1.86] });
  }

  // Large Korean nameboard remains legible from across the street.
  soft(GREEN, -.66, 2.38, 1.70, 3.21, .49, .17, .035);
  art('sign', -.66, 2.38, 1.791, 3.10, .43);
  window(-1.48, 2.95, 1.61, .90, .55, '+z', 'office');
  window(.20, 2.95, 1.61, .90, .55, '+z', 'workshop');
  for (const x of [-1.48, .20]) {
    window(x, 1.21, -2.045, .84, .92, '-z', 'workshop');
    window(x, 2.76, -2.045, .84, .69, '-z', 'office');
  }
  for (const z of [-1.20, .52]) window(-2.385, 2.75, z, .88, .74, '-x', 'office');
  window(1.145, 2.78, -.85, 1.16, .70, '+x', 'office');
  art('number', .76, 1.87, 1.627, .34, .204);

  // Blue-grey gable roof, cream fascia and slate ridge: same original silhouette.
  prism(ROOF, BRICK, -.62, 3.38, -.22, 3.86, 4.02, .71, { ridge: 'z', slab: .10, uv: 1.9, res: 1.4 });
  // Keep the gable brick courses the same size as the main walls.
  for (const p of allParts().slice(-2)) for (let i = 0; i < p.uvs.length; i++) p.uvs[i] *= 1.9 / 1.35;
  const slope = Math.atan2(.71, 1.93) * 180 / Math.PI;
  for (const side of [-1, 1]) {
    const x = -.62 + side * .965, y = 3.735;
    for (const z of [-2.25, 1.81]) {
      const fascia = box(STONE, x, y, z, Math.hypot(1.93, .71), .072, .065);
      transform(fascia, { rotZ: -side * slope, about: [x, y, z] });
    }
    box(METAL, -.62 + side * 1.93, 3.37, -.22, .09, .10, 4.02);
  }
  box(ROOF, -.62, 4.105, -.22, .15, .12, 4.03);

  // Original oversize classic tram landmark sits on two roof saddles.
  for (const x of [-1.36, .12]) {
    box(STONE, x, 4.055, -.22, .56, .78, 1.00);
    box(STONE, x, 4.43, -.22, .66, .10, 1.12);
  }
  box(DARK, -.62, 4.54, -.22, 2.19, .18, .84);
  for (const x of [-1.37, .13]) for (const z of [-.65, .21]) cyl(DARK, x, 4.54, z, .15, .13, 'z', 10);
  for (const x of [-1.37, .13]) for (const z of [-.723, .283]) cyl(METAL, x, 4.54, z, .065, .025, 'z', 8);
  soft(RED, -.62, 4.76, -.22, 2.52, .35, .98, .06);
  soft(BUTTER, -.62, 5.12, -.22, 2.52, .57, .98, .06);
  box(STONE, -.62, 4.93, -.22, 2.56, .075, 1.01);
  soft(STONE, -.62, 5.47, -.22, 2.74, .16, 1.15, .055);
  for (const facing of ['+z', '-z']) {
    const z = facing === '+z' ? .28 : -.72;
    for (const x of [-1.48, -.92, -.36, .20]) {
      feature(x, 5.15, z, facing, () => {
        box(STONE, 0, 0, 0, .48, .43, .035);
        decal(GLASS, 0, 0, .020, .38, .33, '+z');
      });
    }
    box(GREEN, -.62, 4.77, z, 1.35, .045, .035);
    art('route', -.62, 4.77, z + (facing === '+z' ? .020 : -.020), .27, .20, facing);
  }
  for (const [x, face] of [[-1.895, '-x'], [.655, '+x']]) {
    feature(x, 5.09, -.22, face, () => {
      box(STONE, 0, .03, 0, .72, .42, .04);
      decal(GLASS, 0, .03, .025, .59, .31, '+z');
      cyl(LIGHT, 0, -.35, .025, .11, .065, 'z', 12);
      box(DARK, 0, -.53, .05, .75, .065, .13);
    });
  }
  // Low diamond pantograph is capped at the exact 5.84 m catalog height.
  box(RED, -.62, 5.58, -.22, .76, .065, .44);
  for (const sx of [-1, 1]) {
    const p = box(METAL, -.62 + sx * .18, 5.69, -.22, .055, .31, .07);
    transform(p, { rotZ: sx * 45, about: [-.62 + sx * .18, 5.69, -.22] });
  }
  box(BUTTER, -.62, 5.82, -.22, 1.00, .04, .10);

  // Roof corner straps and the tram's paired running rails make the mount deliberate.
  for (const z of [-.64, .20]) box(METAL, -.62, 4.491, z, 2.17, .025, .045);

  // Original right-hand green shelter: open front, glazed rear, oak waiting bench.
  box(STONE, 1.86, .285, -.30, 1.35, .17, 3.38);
  for (const x of [1.28, 2.42]) for (const z of [-1.79, 1.14]) {
    box(GREEN, x, 1.39, z, .11, 2.04, .11);
    box(STONE, x, .45, z, .18, .16, .18);
  }
  soft(GREEN, 1.86, 2.49, -.30, 1.42, .16, 3.25, .045);
  box(STONE, 1.86, 2.385, -.30, 1.16, .055, 2.99);
  box(GREEN, 1.86, 2.36, 1.30, 1.12, .26, .06);
  art('shelter', 1.86, 2.36, 1.337, 1.06, .232);
  for (const z of [-1.75, 1.14]) {
    for (const side of [-1, 1]) {
      const brace = box(GREEN, 1.86 + side * .40, 2.24, z, .055, .35, .055);
      transform(brace, { rotZ: side * 45, about: [1.86 + side * .40, 2.24, z] });
    }
  }
  box(GREEN, 1.86, 1.36, -1.80, 1.18, 1.83, .07);
  decal(GLASS, 1.86, 1.43, -1.756, .98, 1.36, '+z');
  decal(GLASS, 1.86, 1.43, -1.843, .98, 1.36, '-z');
  for (const z of [-1.18, .33]) {
    box(GREEN, 2.43, .70, z, .06, .09, 1.25);
    box(GREEN, 2.43, 2.16, z, .06, .08, 1.25);
  }
  box(GREEN, 2.43, 1.43, -.45, .07, 1.52, .075);
  decal(GLASS, 2.469, 1.43, -1.13, 1.24, 1.36, '+x');
  box(DARK, 2.465, 1.55, .38, .05, 1.20, .67);
  art('timetable', 2.494, 1.55, .38, .62, 1.13, '+x');
  art('timetable', 1.86, 1.48, -1.708, .51, .81);
  for (const x of [1.50, 2.20]) {
    box(DARK, x, .58, -1.10, .065, .43, .46);
    box(DARK, x, .96, -1.30, .055, .68, .055);
  }
  for (const z of [-1.29, -1.10, -.91]) box(WOOD, 1.85, .82, z, .96, .075, .145);
  for (const y of [1.04, 1.21]) box(WOOD, 1.85, y, -1.30, .96, .12, .065);

  // Stop pole and proper analogue clock are visible over street furniture.
  soft(DARK, 1.90, .28, 1.95, .47, .16, .46, .03);
  cyl(METAL, 1.90, 1.68, 1.95, .045, 2.73);
  cyl(BUTTER, 1.90, 2.57, 1.99, .29, .11, 'z', 12);
  art('stop', 1.90, 2.57, 2.049, .38, .38);
  cyl(GREEN, -.62, 3.67, 1.836, .245, .075, 'z', 12);
  cyl(IVORY, -.62, 3.67, 1.880, .207, .018, 'z', 12);
  for (const a of [0, 90, 180, 270]) {
    const rad = a * Math.PI / 180;
    const tick = box(DARK, -.62 + Math.sin(rad) * .163, 3.67 + Math.cos(rad) * .163, 1.895, .020, .045, .012);
    transform(tick, { rotZ: -a, about: [-.62 + Math.sin(rad) * .163, 3.67 + Math.cos(rad) * .163, 1.895] });
  }
  box(DARK, -.62, 3.73, 1.903, .018, .14, .014);
  const hand = box(DARK, -.57, 3.65, 1.905, .13, .018, .015);
  transform(hand, { rotZ: -25, about: [-.62, 3.67, 1.905] });

  // Practical back-of-house details, all physically bracketed to the walls/roof.
  for (const x of [-2.34, 1.11]) {
    cyl(METAL, x, 1.82, -2.15, .043, 2.96);
    for (const y of [.70, 2.75]) box(DARK, x, y, -2.11, .13, .05, .15);
    cyl(METAL, x, .36, -2.20, .043, .15, 'z');
  }
  feature(-2.38, 1.05, -.30, '-x', () => {
    box(STONE, 0, 0, .09, .88, .54, .18);
    cyl(METAL, 0, 0, .192, .19, .022, 'z', 12);
    for (const x of [-.24, -.12, 0, .12, .24]) box(IVORY, x, 0, .207, .018, .34, .018);
    for (const x of [-.30, .30]) box(DARK, x, -.31, .08, .07, .10, .19);
    box(IVORY, -.49, -.14, .02, .055, .65, .045);
  });
  cyl(METAL, .30, 3.98, -.93, .105, .43);
  cyl(DARK, .30, 4.215, -.93, .165, .07);
  box(DARK, .75, 1.96, 1.66, .18, .22, .13);
  soft(LIGHT, .75, 1.96, 1.74, .115, .15, .07, .02);
  box(GREEN, .75, 2.105, 1.72, .25, .055, .23);

  const plant = (x, z, scale = 1) => {
    cyl(RED, x, .20 + .15 * scale, z, .17 * scale, .30 * scale);
    cyl(STONE, x, .20 + .29 * scale, z, .188 * scale, .06 * scale);
    cyl(SOIL, x, .20 + .322 * scale, z, .15 * scale, .015);
    for (const [dx, dy, dz] of [[-.08, .46, 0], [.07, .54, -.02], [0, .66, .05]])
      cyl(LEAF, x + dx * scale, .20 + dy * scale, z + dz * scale, .115 * scale, .24 * scale, 'y', 6);
    for (const [dx, dy, dz] of [[-.08, .59, 0], [.07, .67, -.02], [0, .79, .05]])
      cyl(BUTTER, x + dx * scale, .20 + dy * scale, z + dz * scale, .060 * scale, .035 * scale, 'y', 6);
  };
  plant(.83, 2.06, .8);
  plant(-2.15, 1.99, .80);
  // Two lidded sorting bins next to the covered platform.
  for (const [x, m] of [[1.48, GREEN], [2.01, METAL]]) {
    soft(m, x, .60, -.13, .35, .46, .36, .025);
    box(DARK, x, .84, -.13, .37, .035, .38);
    box(DARK, x, .73, .06, .20, .065, .012);
    box(STONE, x, .56, .057, .14, .10, .016);
  }

  return { materials, textures, bake: { rays: 48, far: 1.2, strength: .48 } };
}

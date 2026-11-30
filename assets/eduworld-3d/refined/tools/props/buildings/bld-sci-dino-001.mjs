// 공룡 화석 자연사관: preserve the compact two-storey cream museum, coral floor bands,
// side porch, and the distinctive rib-and-standard fossil display on its flat roof.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, concreteTexture, roofTexture,
  woodTexture, glassTexture, drawing,
} from '../../style.mjs';

const linear = (c) => [...c.map((v) => {
  const s = v / 255;
  return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
}), 1];
const hex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const rgb = (c) => `rgb(${c.map(Math.round).join(',')})`;
const C = {
  teal: [104, 164, 169], coral: [194, 120, 99], ink: [74, 91, 105],
  bone: [239, 226, 194], fossil: [177, 146, 108], leaf: [124, 157, 111],
  soil: [117, 96, 74], glow: [246, 210, 137],
};
const M = {
  wall: 0, stone: 1, roof: 2, wood: 3, glass: 4, print: 5,
  ivory: 6, teal: 7, coral: 8, ink: 9, brass: 10, bone: 11,
  fossil: 12, sage: 13, leaf: 14, soil: 15, steel: 16, glow: 17,
  clay: 18, mint: 19, navy: 20,
};
const SOFT = { seg: 1, res: 8 };

const ART = {
  title: [0, 0, 512, 84], exhibitA: [0, 94, 250, 184],
  exhibitB: [260, 94, 248, 184], exhibitC: [0, 286, 250, 194],
  welcome: [260, 286, 150, 88], number: [416, 286, 92, 50],
  direction: [416, 344, 92, 46], open: [260, 382, 150, 52],
  icon: [416, 398, 92, 82], small: [260, 442, 150, 38],
};

async function museumAtlas() {
  const ivory = hex(P.ivory), cream = hex(P.cream), teal = hex(C.teal);
  const coral = hex(C.coral), ink = hex(C.ink), bone = hex(C.bone);
  const fossil = hex(C.fossil), navy = hex(P.navy), brass = hex(P.brass);
  const scene = (x, y, w, h, label, variant = 0) => `
    <g transform="translate(${x} ${y})">
      <rect width="${w}" height="${h}" rx="8" fill="${cream}" stroke="${teal}" stroke-width="5"/>
      <rect x="10" y="10" width="${w - 20}" height="${h - 40}" fill="#dce9e7"/>
      <path d="M18 22L${w * .42} 12L${w * .24} ${h - 38}H18ZM${w * .68} 12H${w - 14}V${h - 38}H${w * .48}Z" fill="#ffffff" opacity=".28"/>
      <rect x="20" y="${h * .67}" width="${w - 40}" height="8" rx="3" fill="${WOODS.oak.base ? rgb(WOODS.oak.base) : '#d6b890'}"/>
      <path d="M28 ${h * .69}V${h - 42}M${w - 30} ${h * .69}V${h - 42}" stroke="${fossil}" stroke-width="5"/>
      ${variant === 0
        ? `<path d="M${w * .30} ${h * .53}Q${w * .39} ${h * .32} ${w * .55} ${h * .48}L${w * .70} ${h * .43}L${w * .76} ${h * .50}L${w * .65} ${h * .57}L${w * .50} ${h * .56}L${w * .40} ${h * .62}Z" fill="${bone}" stroke="${fossil}" stroke-width="5"/><circle cx="${w * .73}" cy="${h * .44}" r="4" fill="${ink}"/><path d="M${w * .44} ${h * .56}L${w * .40} ${h * .66}M${w * .55} ${h * .55}L${w * .58} ${h * .66}" stroke="${fossil}" stroke-width="5"/>`
        : `<path d="M${w * .27} ${h * .47}Q${w * .50} ${h * .25} ${w * .73} ${h * .46}M${w * .32} ${h * .48}L${w * .28} ${h * .62}M${w * .42} ${h * .42}L${w * .39} ${h * .58}M${w * .52} ${h * .40}L${w * .52} ${h * .58}M${w * .62} ${h * .42}L${w * .65} ${h * .58}M${w * .72} ${h * .47}L${w * .77} ${h * .59}" fill="none" stroke="${bone}" stroke-width="7" stroke-linecap="round"/><path d="M${w * .22} ${h * .53}L${w * .16} ${h * .59}M${w * .75} ${h * .53}L${w * .82} ${h * .60}" stroke="${fossil}" stroke-width="5"/>`}
      <rect x="14" y="${h - 34}" width="${w - 28}" height="24" rx="4" fill="${navy}"/>
      <text x="${w / 2}" y="${h - 17}" text-anchor="middle" fill="${ivory}" font-family="WenQuanYi Zen Hei" font-size="17">${label}</text>
    </g>`;

  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" font-family="WenQuanYi Zen Hei, sans-serif">
    <rect width="512" height="512" fill="${ivory}"/>
    <rect x="4" y="4" width="504" height="76" rx="9" fill="${teal}" stroke="${brass}" stroke-width="4"/>
    <text x="256" y="53" text-anchor="middle" fill="${ivory}" font-size="39" font-weight="bold">공룡 화석 자연사관</text>
    ${scene(0, 94, 250, 184, '티라노사우루스 화석', 0)}
    ${scene(260, 94, 248, 184, '공룡의 발자국', 1)}
    ${scene(0, 286, 250, 194, '오래된 생명의 기록', 1)}
    <g transform="translate(260 286)"><rect width="150" height="88" rx="7" fill="${navy}" stroke="${brass}" stroke-width="4"/><text x="75" y="33" text-anchor="middle" fill="${ivory}" font-size="20">어서 오세요</text><text x="75" y="62" text-anchor="middle" fill="${hex(P.butter)}" font-size="18">화석 전시실</text></g>
    <g transform="translate(416 286)"><rect width="92" height="50" rx="5" fill="${navy}"/><text x="46" y="33" text-anchor="middle" fill="${ivory}" font-size="24">12-3</text></g>
    <g transform="translate(416 344)"><rect width="92" height="46" rx="5" fill="${cream}" stroke="${teal}" stroke-width="3"/><text x="46" y="30" text-anchor="middle" fill="${ink}" font-size="18">안내 →</text></g>
    <g transform="translate(260 382)"><rect width="150" height="52" rx="6" fill="${hex(P.sage)}" stroke="${ivory}" stroke-width="4"/><text x="75" y="34" text-anchor="middle" fill="${navy}" font-size="23" font-weight="bold">관람중</text></g>
    <g transform="translate(416 398)"><rect width="92" height="82" rx="8" fill="${cream}" stroke="${brass}" stroke-width="4"/><path d="M20 47Q30 22 48 38L65 32L76 42L64 50L47 48L36 59L25 56Z" fill="${bone}" stroke="${fossil}" stroke-width="4"/><circle cx="68" cy="37" r="3" fill="${ink}"/><path d="M37 51L33 65M50 48L55 63" stroke="${fossil}" stroke-width="4"/><text x="46" y="77" text-anchor="middle" fill="${navy}" font-size="11">화석</text></g>
    <g transform="translate(260 442)"><rect width="150" height="38" rx="4" fill="${coral}"/><text x="75" y="25" text-anchor="middle" fill="${ivory}" font-size="17">전시 · 교육 · 발굴</text></g>
  </svg>`, 512, 512);
}

function label(rect, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing);
  const [u, v, a, b] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * b) / 512 : (u + n * a) / 512);
  return p;
}

function plant(x, z, scale = 1) {
  cylinder(M.clay, x, .275, z, .18 * scale, .25 * scale, { seg: 8, res: 2 });
  cylinder(M.ivory, x, .405, z, .195 * scale, .045 * scale, { seg: 8, res: 2 });
  cylinder(M.soil, x, .43, z, .155 * scale, .018, { seg: 8, res: 2 });
  for (const [dx, dz, h] of [[-.10, 0, .42], [.09, .02, .48], [0, -.08, .39], [.03, .08, .35]]) {
    const leaf = box(M.leaf, x + dx * scale, .45 + h * scale * .46, z + dz * scale,
      .14 * scale, h * scale, .12 * scale);
    transform(leaf, { rotZ: dx * 70, about: [x + dx * scale, .45 + h * scale * .46, z + dz * scale] });
  }
}

function windowFront(x, y, z, w, h, sceneRect, { mullion = true } = {}) {
  box(M.ink, x, y, z + .028, w + .16, h + .16, .085);
  box(M.ivory, x, y, z + .076, w + .055, h + .055, .055);
  decal(M.glass, x, y, z + .107, w, h, '+z');
  label(sceneRect, x, y, z + .111, w * .84, h * .72, '+z');
  for (const s of [-1, 1]) box(M.ivory, x + s * (w / 2 + .048), y, z + .125, .075, h + .12, .07);
  for (const s of [-1, 1]) box(M.ivory, x, y + s * (h / 2 + .044), z + .125, w + .16, .075, .07);
  if (mullion) box(M.teal, x, y, z + .169, .035, h - .025, .025);
  box(M.stone, x, y - h / 2 - .105, z + .12, w + .29, .12, .22);
  box(M.ivory, x, y + h / 2 + .07, z + .08, w + .12, .055, .12);
}

function windowSide(x, y, z, w, h, facing, sceneRect) {
  const sign = facing === '+x' ? 1 : -1;
  box(M.ink, x + sign * .028, y, z, .085, h + .16, w + .16);
  box(M.ivory, x + sign * .076, y, z, .055, h + .055, w + .055);
  decal(M.glass, x + sign * .107, y, z, h ? w : w, h, facing);
  label(sceneRect, x + sign * .111, y, z, w * .84, h * .72, facing);
  for (const s of [-1, 1]) box(M.ivory, x + sign * .125, y, z + s * (w / 2 + .048), .07, h + .12, .075);
  for (const s of [-1, 1]) box(M.ivory, x + sign * .125, y + s * (h / 2 + .044), z, .07, .075, w + .16);
  box(M.stone, x + sign * .12, y - h / 2 - .105, z, .22, .12, w + .29);
}

function entrance(row) {
  const x = row.entrance.x, front = row.entrance.z;
  // Narrow glazed vestibule ties the front wall to the catalog's exact door point.
  box(M.stone, x, .205, 2.18, 1.48, .12, .54);
  box(M.stone, x, .315, 2.39, 1.31, .10, .12);
  box(M.teal, x, 2.40, 2.04, 1.42, .14, .78);
  for (const sx of [-1, 1]) {
    box(M.ivory, x + sx * .64, 1.30, 2.04, .10, 2.10, .79);
    box(M.teal, x + sx * .585, 1.33, 2.05, .018, 1.70, .66);
  }
  // Door surface is on +z, with its outermost frame aligned to entrance.z.
  box(M.ink, x, 1.32, front - .043, 1.16, 2.04, .07);
  for (const sx of [-1, 1]) {
    box(M.ivory, x + sx * .283, 1.35, front - .008, .54, 1.90, .025);
    decal(M.glass, x + sx * .283, 1.42, front - .001, .47, 1.60, '+z');
    box(M.teal, x + sx * .283, .55, front - .003, .46, .23, .016);
    box(M.brass, x + sx * .283, 1.07, front - .001, .35, .035, .008);
  }
  box(M.brass, x, 1.35, front - .001, .025, 1.90, .012);
  for (const sx of [-1, 1]) {
    box(M.brass, x + sx * .48, 1.36, front - .003, .023, .20, .01);
    box(M.brass, x + sx * .075, 1.38, front - .001, .02, .18, .01);
  }
  box(M.ivory, x, 2.30, front - .018, 1.34, .11, .065);
  label(ART.direction, x + .38, 2.30, front - .001, .38, .17);
  label(ART.open, x, 1.91, front - .001, .53, .18);
  // Canopy bulbs and two grounded shallow steps.
  for (const sx of [-1, 1]) {
    box(M.ink, x + sx * .57, 2.33, 2.12, .045, .09, .08);
    roundedBox(M.glow, x + sx * .57, 2.26, 2.12, .105, .09, .095, .018, SOFT);
  }
  box(M.stone, x, .27, front - .26, 1.65, .13, .36);
  box(M.stone, x, .19, front - .48, 1.92, .12, .40);
  box(M.teal, x, .342, front - .26, 1.40, .018, .29);
}

function sidePorch() {
  const roofX = 2.31, zc = .30;
  box(M.wood, roofX, 2.42, zc, .56, .16, 2.03);
  box(M.teal, roofX, 2.51, zc, .57, .035, 2.00);
  for (let i = 0; i < 7; i++) {
    const z = -.62 + i * .30, mat = i % 2 ? M.ivory : M.coral;
    box(mat, roofX, 2.535, z, .57, .018, .15);
  }
  for (const z of [-.55, .32, 1.15]) {
    box(M.wood, 2.51, 1.29, z, .065, 2.28, .065);
    box(M.ivory, 2.51, 2.38, z, .14, .09, .14);
    box(M.wood, 2.16, 1.28, z, .055, 2.25, .055);
  }
  // Lived-in wooden waiting bench under the original right-side shelter.
  for (const x of [2.22, 2.48]) for (const z of [-.27, .89]) box(M.ink, x, .50, z, .045, .38, .045);
  for (const z of [-.28, -.16, -.04]) box(M.wood, 2.35, .72, z, .34, .055, 1.16, { uv: .8 });
  for (const x of [2.22, 2.48]) box(M.wood, x, .90, -.31, .045, .44, .045);
  box(M.wood, 2.35, 1.08, -.30, .34, .075, .045);
  box(M.wood, 2.35, .41, .27, .39, .055, 1.33);
}

function services(row) {
  // A compact exterior condenser on the left wall, on real brackets with its fan facing out.
  for (const z of [-.90, -.24]) box(M.steel, -2.12, .93, z, .18, .055, .065);
  roundedBox(M.ivory, -2.17, 1.23, -.57, .22, .55, .82, .035, SOFT);
  cylinder(M.ink, -2.291, 1.23, -.57, .205, .025, { axis: 'x', seg: 10, res: 2 });
  cylinder(M.steel, -2.31, 1.23, -.57, .16, .012, { axis: 'x', seg: 10, res: 2 });
  for (let a = 0; a < 4; a++) {
    const blade = box(M.ivory, -2.321, 1.23, -.57, .018, .31, .027);
    transform(blade, { rotX: a * 45, about: [-2.321, 1.23, -.57] });
  }
  for (const y of [1.03, 1.10, 1.17, 1.24, 1.31, 1.38, 1.45]) box(M.steel, -2.311, y, -.26, .018, .018, .25);
  // Rainwater pipes hug the back and side corners; the gutters sit under the roof edge.
  for (const x of [-2.13, 2.13]) {
    cylinder(M.teal, x, 1.91, -1.85, .035, 3.30, { seg: 8, res: 3 });
    for (const y of [.58, 1.72, 2.91, 3.58]) box(M.steel, x, y, -1.85, .10, .035, .10);
    box(M.teal, x, 3.60, -1.79, .12, .07, .20);
    box(M.teal, x, .29, -1.91, .07, .08, .16);
  }
  box(M.steel, 0, 3.87, -2.08, 4.18, .08, .08);
  box(M.steel, 2.08, 3.87, -.20, .08, .08, 3.78);

  // Twin low louvred vents occupy quiet corners behind the rooftop fossil ribs.
  for (const x of [-1.35, 1.32]) {
    box(M.stone, x, 4.18, -1.50, .40, .28, .43);
    box(M.ink, x, 4.34, -1.50, .48, .055, .50);
    for (const y of [4.13, 4.20, 4.27]) box(M.steel, x, y, -1.276, .31, .022, .018);
  }
  // Small roof hatch visible at the rear, never above the sculptural finial.
  box(M.stone, -.55, 4.12, -1.69, .62, .18, .40);
  box(M.teal, -.55, 4.225, -1.69, .68, .05, .46);
}

function rooftop(row) {
  // The original black plinth and pale repeated ribs are retained as an inviting fossil installation.
  box(M.ink, 0, 4.14, -.08, 3.02, .16, 2.32);
  box(M.ivory, 0, 4.24, -.08, 2.88, .06, 2.20);
  // Five transverse fossil ribs make the rooftop silhouette legible at street distance.
  for (const z of [-.89, -.48, -.07, .34, .75]) {
    for (const x of [-.78, .78]) {
      box(M.bone, x, 4.58, z, .13, .66, .14);
      box(M.fossil, x, 4.89, z, .19, .12, .18);
    }
    box(M.bone, 0, 4.91, z, 1.62, .13, .14);
    cylinder(M.fossil, 0, 4.99, z, .105, .08, { seg: 8, res: 2 });
  }
  // Long spine and joints tie the ribs into a single museum fossil, not loose bars.
  box(M.bone, 0, 5.035, -.07, .17, .15, 1.83);
  for (const z of [-.83, -.42, -.01, .40, .73]) {
    cylinder(M.fossil, 0, 5.13, z, .085, .10, { seg: 8, res: 2 });
  }

  // A prominent blue-green front fascia repeats the old roof plaque and identifies the museum.
  roundedBox(M.teal, 0, 4.53, 1.38, 2.74, .57, .16, .045, SOFT);
  box(M.ivory, 0, 4.53, 1.472, 2.55, .43, .025);
  label(ART.title, 0, 4.53, 1.488, 2.48, .39);
  for (const x of [-1.26, 1.26]) {
    cylinder(M.brass, x, 4.53, 1.49, .075, .035, { axis: 'z', seg: 8, res: 2 });
  }

  // Tall ivory standard with its little golden cap, matching the original roof's unusual finial.
  box(M.ink, 0, 4.28, -.91, .64, .12, .54);
  roundedBox(M.ivory, 0, 4.83, -.91, .36, 1.04, .38, .045, SOFT);
  box(M.ivory, 0, 5.35, -.91, .68, .12, .40);
  roundedBox(M.glow, 0, 5.55, -.91, .36, .20, .40, .045, SOFT);
  box(M.brass, 0, 5.66 - .025, -.91, .24, .05, .26);
}

export default async function make(row) {
  // Full-size raised forecourt sets the exact footprint; the main block and side porch sit within it.
  box(M.stone, 0, .06, 0, row.w, .12, row.d, { uv: 1.3, res: 1.4 });
  box(M.ivory, 0, .135, 0, row.w - .16, .03, row.d - .16);
  box(M.teal, 0, .165, 0, row.w - .34, .03, row.d - .34);
  box(M.stone, 0, .195, 0, row.w - .48, .03, row.d - .48);

  // Simple two-storey museum mass with a shallow flat roof, coral floor belts and pale corner trim.
  box(M.ivory, 0, .38, -.28, 4.10, .30, 3.92);
  box(M.wall, 0, 2.04, -.28, 4.02, 3.14, 3.84, { uv: 1.35, res: 1.5 });
  box(M.ivory, 0, 3.66, -.28, 4.10, .10, 3.92);
  box(M.coral, 0, .64, -.28, 4.16, .14, 3.98);
  box(M.coral, 0, 2.12, -.28, 4.16, .13, 3.98);
  box(M.ivory, 0, 3.82, -.28, 4.30, .20, 4.06);
  box(M.ink, 0, 3.96, -.28, 4.38, .12, 4.12);
  // Four understated corner pilasters and a repeated limestone sill course.
  for (const x of [-1.96, 1.96]) for (const z of [-2.16, 1.60]) {
    box(M.ivory, x, 2.03, z, .12, 2.88, .13);
    for (const y of [.82, 1.45, 2.08, 2.71, 3.34]) box(M.coral, x, y, z, .15, .075, .15);
  }

  const frontWall = 1.64;
  // Street-facing windows with opaque reflected panes, built-in fossil-room scenes, real frames and sills.
  windowFront(-1.38, 1.44, frontWall, .92, 1.12, ART.exhibitA);
  windowFront(1.38, 1.44, frontWall, .92, 1.12, ART.exhibitB);
  // Three fossil medallions echo the original upper-floor round plaques.
  for (const [x, r] of [[-1.43, .21], [0, .28], [1.43, .21]]) {
    cylinder(M.coral, x, 2.88, frontWall + .055, r + .06, .08, { axis: 'z', seg: 12, res: 2 });
    cylinder(M.brass, x, 2.88, frontWall + .103, r + .012, .045, { axis: 'z', seg: 12, res: 2 });
    cylinder(M.ivory, x, 2.88, frontWall + .13, r, .035, { axis: 'z', seg: 12, res: 2 });
    label(ART.icon, x, 2.88, frontWall + .15, r * 1.72, r * 1.72);
  }
  // Main Korean nameboard, with a separate light stone surround and brass end caps.
  roundedBox(M.teal, 0, 3.47, frontWall + .07, 3.20, .48, .13, .025, SOFT);
  box(M.ivory, 0, 3.47, frontWall + .145, 3.05, .38, .025);
  label(ART.title, 0, 3.47, frontWall + .161, 2.94, .34);
  for (const x of [-1.53, 1.53]) cylinder(M.brass, x, 3.47, frontWall + .17, .045, .025, { axis: 'z', seg: 8, res: 2 });
  entrance(row);

  // Side and rear display glazing show rooms and casts on every visible face.
  windowSide(2.015, 1.45, -.92, .88, 1.10, '+x', ART.exhibitC);
  windowSide(2.015, 2.92, -.92, .74, .58, '+x', ART.exhibitA);
  windowSide(-2.015, 2.90, -.82, .72, .56, '-x', ART.exhibitB);
  for (const x of [-1.28, 0, 1.28]) {
    box(M.ink, x, 1.44, -2.205, .81, 1.18, .075);
    decal(M.glass, x, 1.44, -2.246, .70, 1.06, '-z');
    label(ART.exhibitC, x, 1.44, -2.251, .58, .78, '-z');
    box(M.stone, x, .74, -2.19, .96, .11, .18);
  }
  // Number plate and information plaque on the right of the entrance vestibule.
  box(M.ivory, 1.78, 2.34, frontWall + .06, .54, .36, .10);
  label(ART.number, 1.78, 2.34, frontWall + .115, .42, .23);
  box(M.teal, -1.86, 2.34, frontWall + .07, .60, .34, .10);
  label(ART.welcome, -1.86, 2.34, frontWall + .125, .50, .27);

  sidePorch();
  rooftop(row);
  services(row);

  // Small street furnishings: a grounded exhibit board, plant pots, and recycling bins.
  box(M.stone, -2.25, .22, 1.48, .38, .10, .45);
  for (const x of [-2.39, -2.11]) box(M.wood, x, .63, 1.48, .035, .75, .04);
  box(M.wood, -2.25, .76, 1.48, .34, .49, .055);
  label(ART.small, -2.25, .76, 1.512, .31, .42);
  for (const [x, z, s] of [[-2.23, 2.06, .9], [2.17, 1.88, .78], [-2.22, -1.68, .82]]) plant(x, z, s);
  // Two-color sorting bins tucked beside the rear service corner.
  for (const [x, mat] of [[1.48, M.mint], [1.86, M.teal]]) {
    roundedBox(mat, x, .48, -1.89, .30, .54, .34, .025, SOFT);
    box(M.ink, x, .77, -1.89, .33, .055, .37);
    box(M.ivory, x, .62, -1.708, .17, .075, .012);
  }

  return {
    materials: [
      { name: 'Warm cream rendered plaster', texture: 0 },
      { name: 'Limestone steps and window sills', texture: 1 },
      { name: 'Muted teal roof tile', texture: 2 },
      { name: 'Oak porch and bench', texture: 3 },
      { name: 'Opaque reflected museum glazing', texture: 4 },
      { name: 'Korean museum signs and fossil exhibits', texture: 5 },
      ...[
        ['Ivory trim and bones', P.ivory], ['Soft teal museum enamel', C.teal], ['Coral floor bands', C.coral],
        ['Blue-grey ironwork', C.ink], ['Warm brass fittings', P.brass], ['Pale fossil bone', C.bone],
        ['Fossil ochre', C.fossil], ['Sage planting', P.sage], ['Leaf green', C.leaf],
        ['Potting soil', C.soil], ['Galvanized service metal', P.steel], ['Warm entrance lamps', C.glow],
        ['Terracotta pots', P.clay], ['Mint recycling bins', P.mint], ['Navy details', P.navy],
      ].map(([name, color]) => ({ name, color: linear(color) })),
    ],
    textures: [
      await plasterTexture(P.cream, { size: 256, seed: 731 }),
      await concreteTexture(P.sand, { size: 128, joint: .7, seed: 732 }),
      await roofTexture(C.teal, { size: 256, rows: 6, seed: 733 }),
      await woodTexture('oak', { size: 128, marks: false, seed: 734 }),
      await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128, seed: 735 }),
      await museumAtlas(),
    ],
    bake: { rays: 48, far: .9, strength: .40 },
  };
}

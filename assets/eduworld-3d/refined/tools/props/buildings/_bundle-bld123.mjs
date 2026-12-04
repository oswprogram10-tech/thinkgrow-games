// L18 aquarium exhibit and zoo education halls. Preserve the low hip roof in A,
// and the flat-roof pavilion in B; the B zoo keeps its rounded entry lobby.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing } from '../../style.mjs';

const M = { wall: 0, trim: 1, roof: 2, stone: 3, glass: 4, exhibit: 5, wood: 6,
  metal: 7, dark: 8, accent: 9, light: 10, leaf: 11, soil: 12, sign: 13, door: 14 };
const rgb = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const soft = { seg: 1, res: 18 };

function surface(material, points, hint = [0, 1, 0]) {
  let p = points;
  const cross = q => {
    const a = q[1].map((v, k) => v - q[0][k]), b = q[2].map((v, k) => v - q[0][k]);
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  };
  let n = cross(p), dot = n.reduce((s, v, k) => s + v * hint[k], 0);
  if (dot < 0) { p = [...p].reverse(); n = cross(p); }
  const len = Math.hypot(...n) || 1;
  const min = [0, 1, 2].map(k => Math.min(...p.map(q => q[k])));
  const max = [0, 1, 2].map(k => Math.max(...p.map(q => q[k])));
  const part = { material, positions: p.flat(), normals: p.flatMap(() => n.map(v => v / len)),
    uvs: p.flatMap(q => [q[0], q[2]]), indices: p.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3], box: { min, max } };
  allParts().push(part);
  return part;
}

function print(x, y, z, w, h, region, facing = '+z') {
  const p = decal(M.sign, x, y, z, w, h, facing), [u, v, rw, rh] = region;
  p.uvs = p.uvs.map((q, i) => i % 2 ? (v + q * rh) / 256 : (u + q * rw) / 512);
  return p;
}

async function signTexture(type, expanded, colors) {
  const name = type === 'aquarium' ? '수족관 전시동' : '동물원 교육관';
  const subtitle = type === 'aquarium' ? '우리 동네 작은 바다 · 생태 전시' : '동물 친구들과 배우는 생명 이야기';
  const accent = hex(colors.accent), roof = hex(colors.roof), ivory = hex(P.ivory), ink = hex(P.navy), mint = hex(P.mint);
  const icon = type === 'aquarium'
    ? `<path d="M31 62Q54 35 77 62Q54 88 31 62Z" fill="${mint}"/><circle cx="62" cy="59" r="3" fill="${ink}"/><path d="M30 62L18 50V74Z" fill="${mint}"/>`
    : `<circle cx="51" cy="57" r="17" fill="${mint}"/><circle cx="35" cy="39" r="8" fill="${mint}"/><circle cx="49" cy="32" r="8" fill="${mint}"/><circle cx="64" cy="35" r="8" fill="${mint}"/><circle cx="73" cy="47" r="7" fill="${mint}"/>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${ivory}"/>
    <rect x="4" y="4" width="504" height="120" rx="14" fill="${accent}" stroke="${roof}" stroke-width="7"/>
    <rect x="11" y="11" width="490" height="106" rx="10" fill="none" stroke="${mint}" stroke-width="3"/>
    ${icon}
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${ivory}">
      <text x="300" y="60" font-size="48">${name}</text><text x="300" y="93" font-size="20">${subtitle}</text>
    </g>
    <rect x="5" y="135" width="160" height="112" rx="8" fill="${mint}" stroke="${accent}" stroke-width="4"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${ink}"><text x="85" y="170" font-size="24">관람 안내</text><text x="85" y="202" font-size="19">10:00 – 18:00</text><text x="85" y="229" font-size="16">천천히 둘러보세요</text></g>
    <rect x="176" y="135" width="150" height="112" rx="8" fill="${roof}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${ivory}"><text x="251" y="177" font-size="24">운영중</text><text x="251" y="215" font-size="21">어서 오세요</text></g>
    <rect x="341" y="135" width="166" height="54" rx="7" fill="${accent}"/>
    <text x="424" y="172" font-family="WenQuanYi Zen Hei" font-size="29" text-anchor="middle" fill="${ivory}">18-${type === 'aquarium' ? '08' : '09'}</text>
    <rect x="341" y="197" width="166" height="50" rx="7" fill="${P.sand ? hex(P.sand) : '#deccac'}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${ink}"><text x="424" y="229" font-size="19">안전하게 관람</text></g>
  </svg>`, 512, 256);
}

async function exhibitTexture(type, expanded) {
  if (type === 'aquarium') {
    return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#8bc5d1"/><path d="M0 177Q53 160 103 180T256 170V256H0Z" fill="#4d9a9b"/>
      <path d="M0 214Q50 199 107 216T256 204V256H0Z" fill="#decf9e"/>
      <g fill="#f0dea0"><path d="M55 75Q88 45 120 75Q88 106 55 75ZM52 75L35 58V92Z"/><path d="M142 124Q168 100 194 124Q168 148 142 124ZM141 124L126 111V137Z"/></g>
      <g fill="#df9c78"><path d="M92 145Q113 124 134 145Q113 165 92 145ZM91 145L78 133V157Z"/></g>
      <g stroke="#b2decd" stroke-width="7" fill="none"><path d="M22 215Q18 174 35 149M39 217Q56 178 48 164M222 214Q205 183 219 147M237 215Q227 184 244 171"/></g>
      <g fill="#f8f4e8" opacity=".8"><circle cx="45" cy="109" r="4"/><circle cx="53" cy="94" r="3"/><circle cx="210" cy="89" r="5"/><circle cx="202" cy="71" r="3"/></g>
      <path d="M12 0H43L216 256H183ZM159 0H176L256 122V151Z" fill="#ffffff" opacity=".17"/>
    </svg>`, 256, 256);
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#b8d2a6"/><rect y="180" width="256" height="76" fill="#d8c99f"/>
    <path d="M0 201Q53 182 104 202T256 196V256H0Z" fill="#8eaa78"/>
    <g fill="#eec88e"><ellipse cx="83" cy="109" rx="35" ry="23"/><circle cx="117" cy="99" r="19"/><path d="M55 118L37 144L65 137ZM86 126L72 157L101 145ZM105 120L124 151L136 128Z"/></g>
    <g fill="#63856d"><circle cx="121" cy="96" r="3"/><path d="M63 92Q80 76 93 96Q80 112 63 92Z"/></g>
    <g fill="#f2c4aa"><ellipse cx="180" cy="149" rx="25" ry="17"/><circle cx="205" cy="143" r="14"/><path d="M165 157L153 177L175 169ZM184 160L183 182L198 165Z"/></g>
    <g stroke="#698a70" stroke-width="6" fill="none"><path d="M20 220V151M20 183L8 170M20 194L34 177M233 219V159M233 185L218 172"/></g>
    <g fill="#f8f4e8"><circle cx="19" cy="143" r="8"/><circle cx="31" cy="150" r="7"/><circle cx="225" cy="151" r="8"/><circle cx="238" cy="159" r="7"/></g>
    <path d="M12 0H43L216 256H183ZM159 0H176L256 122V151Z" fill="#ffffff" opacity=".17"/>
  </svg>`, 256, 256);
}

function hipRoof(cx, cz, w, d, eave, peak) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const ridgeHalf = Math.max(.12, (w - d) / 2);
  const r0 = [cx - ridgeHalf, peak, cz], r1 = [cx + ridgeHalf, peak, cz];
  surface(M.roof, [[x0, eave, z1], [x1, eave, z1], r1, r0], [0, 1, 1]);
  surface(M.roof, [[x1, eave, z0], [x0, eave, z0], r0, r1], [0, 1, -1]);
  surface(M.roof, [[x0, eave, z0], [x0, eave, z1], r0], [-1, 1, 0]);
  surface(M.roof, [[x1, eave, z1], [x1, eave, z0], r1], [1, 1, 0]);
  for (const z of [z0, z1]) box(M.roof, cx, eave - .035, z + (z < 0 ? .06 : -.06), w - .12, .13, .12);
  for (const x of [x0, x1]) box(M.roof, x + (x < 0 ? .06 : -.06), eave - .035, cz, .12, .13, d);
}

function signboard(z, y, width = 3.55) {
  box(M.trim, 0, y, z, width + .12, .58, .10);
  box(M.accent, 0, y, z + .057, width, .50, .025);
  print(0, y, z + .072, width - .08, .46, [0, 0, 512, 128]);
}

function sideSignboard(x, z, y = 3.12, width = 2.25) {
  box(M.trim, x, y, z + .05, width + .12, .51, .10);
  box(M.accent, x, y, z + .107, width, .43, .025);
  print(x, y, z + .122, width - .08, .39, [0, 0, 512, 128]);
}

function windowPanel(x, y, wallZ, w, h, facing = '-z') {
  const s = facing === '+z' ? 1 : -1;
  const sx = wallZ;
  box(M.dark, x, y, sx + s * .018, w + .12, h + .12, .045);
  decal(M.exhibit, x, y, sx + s * .047, w, h, facing);
  for (const dx of [-1, 1]) box(M.trim, x + dx * (w / 2 + .045), y, sx + s * .087, .075, h + .17, .09);
  for (const dy of [-1, 1]) box(M.trim, x, y + dy * (h / 2 + .045), sx + s * .087, w + .17, .075, .09);
  box(M.trim, x, y, sx + s * .105, .055, h, .035);
  const sillDepth = s < 0 ? .12 : .23;
  box(M.trim, x, y - .08, sx + s * (sillDepth / 2 + .01), w + .24, .11, sillDepth);
  box(M.accent, x, y + .20, sx + s * .108, w, .035, .035);
}

function door(x, wallZ, width, color, stepFront, frameHeight = 2.22) {
  const doorH = 2.02, base = .17, z = wallZ + .10;
  box(M.dark, x, base + doorH / 2, wallZ + .035, width + .18, doorH + .16, .07);
  box(M.trim, x - width / 2 - .075, base + doorH / 2, wallZ + .075, .10, frameHeight, .08);
  box(M.trim, x + width / 2 + .075, base + doorH / 2, wallZ + .075, .10, frameHeight, .08);
  box(M.trim, x, base + doorH + .12, wallZ + .075, width + .25, .10, .08);
  box(color, x, base + doorH / 2, z, width, doorH, .075);
  for (const y of [.70, 1.56]) {
    box(M.dark, x, y, wallZ + .105, width * .66, .40, .018);
    for (const dx of [-1, 1]) box(M.accent, x + dx * width * .34, y, wallZ + .108, .035, .43, .025);
    for (const dy of [-1, 1]) box(M.accent, x, y + dy * .19, wallZ + .108, width * .70, .035, .025);
  }
  box(M.metal, x, .99, wallZ + .025, width * .82, .075, .026);
  cylinder(M.metal, x + width * .32, 1.18, wallZ + .06, .038, .045, { axis: 'z', seg: 8, res: 2 });
  box(M.stone, x, .095, stepFront, width + .48, .15, .38);
  box(M.trim, x, .205, stepFront - .01, width + .28, .08, .26);
  box(M.accent, x, .252, stepFront - .01, width * .8, .012, .12);
  // A lit wall sconce and its hood stay attached to the facade.
  box(M.dark, x + width * .73, 2.18, wallZ + .025, .12, .28, .06);
  roundedBox(M.light, x + width * .73, 2.17, wallZ + .07, .10, .17, .035, .012, soft);
  box(M.trim, x + width * .73, 2.28, wallZ + .04, .18, .045, .06);
  print(x + width * .73, 2.52, wallZ + .11, .45, .17, [341, 135, 166, 54]);
  print(x - width * .74, 1.93, wallZ + .11, .56, .18, [176, 135, 150, 112]);
}

function bench(x, z, width = 1.22) {
  for (const dx of [-width * .36, width * .36]) {
    box(M.metal, x + dx, .27, z, .075, .48, .33);
    box(M.metal, x + dx, .69, z - .14, .06, .61, .06);
  }
  for (const dz of [-.105, .015, .135]) roundedBox(M.wood, x, .52, z + dz, width, .075, .09, .012, soft);
  for (const y of [.72, .89]) box(M.wood, x, y, z - .15, width, .13, .06);
}

function planter(x, z, scale = 1) {
  const h = .27 * scale, r = .16 * scale;
  cylinder(M.accent, x, h / 2, z, r, h, { seg: 8, res: 3 });
  cylinder(M.trim, x, h - .015, z, r + .02, .045, { seg: 8, res: 3 });
  cylinder(M.soil, x, h + .01, z, r - .02, .018, { seg: 8, res: 3 });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + .35, lx = x + Math.cos(a) * .08 * scale, lz = z + Math.sin(a) * .08 * scale;
    const p = roundedBox(i % 2 ? M.leaf : M.accent, lx, h + .22 * scale, lz, .10 * scale, .42 * scale, .085 * scale, .025, soft);
    transform(p, { rotZ: (i % 2 ? 1 : -1) * 16, about: [lx, h + .22 * scale, lz] });
  }
}

function bin(x, z) {
  box(M.dark, x, .04, z, .37, .08, .34);
  roundedBox(M.accent, x, .38, z, .36, .62, .34, .035, soft);
  box(M.trim, x, .71, z, .42, .07, .39);
  box(M.dark, x, .56, z + .176, .22, .085, .018);
  box(M.light, x, .28, z + .18, .12, .10, .018);
}

function bikeRack(x, z) {
  for (const dx of [-.27, .27]) {
    box(M.metal, x + dx, .34, z, .045, .64, .045);
    box(M.metal, x + dx, .66, z, .045, .045, .045);
  }
  roundedBox(M.metal, x, .66, z, .58, .045, .045, .015, soft);
  box(M.stone, x, .045, z, .52, .09, .22);
}

function acUnit(side, wallX, z, y = 1.34) {
  const x = side * (wallX + .095);
  for (const dz of [-.28, .28]) box(M.metal, side * (wallX + .03), .83, z + dz, .15, .06, .055);
  roundedBox(M.trim, x, y, z, .20, .48, .72, .025, soft);
  cylinder(M.metal, side * (wallX + .114), y, z - .06, .155, .028, { axis: 'x', seg: 10, res: 3 });
  cylinder(M.dark, side * (wallX + .132), y, z - .06, .116, .015, { axis: 'x', seg: 10, res: 3 });
  for (let i = -2; i <= 2; i++) box(M.metal, side * (wallX + .143), y, z - .06 + i * .045, .012, .27, .012);
  for (let i = 0; i < 4; i++) box(M.metal, side * (wallX + .145), y - .14 + i * .09, z + .23, .012, .017, .17);
}

function drainpipe(x, z, height) {
  cylinder(M.accent, x, height / 2 + .12, z, .035, height, { seg: 8, res: 4 });
  for (const y of [.55, 1.75, height + .04]) box(M.metal, x, y, z + (z < 0 ? -.035 : .035), .12, .035, .065);
  box(M.accent, x + (x < 0 ? .07 : -.07), .17, z, .18, .055, .06);
}

function roofVent(x, z, y) {
  cylinder(M.metal, x, y + .11, z, .085, .22, { seg: 8, res: 2 });
  cylinder(M.dark, x, y + .235, z, .12, .035, { seg: 8, res: 2 });
  for (let i = -1; i <= 1; i++) box(M.metal, x + i * .04, y + .11, z, .016, .17, .16);
}

function rooftopTank(x, z, base) {
  for (const dx of [-.22, .22]) for (const dz of [-.22, .22]) box(M.metal, x + dx, base + .15, z + dz, .045, .30, .045);
  cylinder(M.accent, x, base + .48, z, .36, .48, { seg: 10, res: 3 });
  for (const y of [base + .27, base + .69]) cylinder(M.trim, x, y, z, .375, .045, { seg: 10, res: 3 });
  cylinder(M.metal, x, base + .76, z, .16, .08, { seg: 8, res: 3 });
  box(M.metal, x + .38, base + .39, z, .06, .32, .06);
}

function rooftopBlock(row, type, colors, centerZ) {
  const w = type === 'aquarium' ? 3.55 : 3.70, d = type === 'aquarium' ? 2.72 : 2.85;
  const bottom = 3.91, eave = 4.66, cx = 0, cz = centerZ;
  box(M.wall, cx, (bottom + eave) / 2, cz, w, eave - bottom, d);
  box(M.trim, cx, bottom + .035, cz, w + .12, .09, d + .12);
  for (const s of [-1, 1]) {
    const frontZ = cz + s * (d / 2 + .018), face = s > 0 ? '+z' : '-z';
    box(M.dark, 0, 4.28, frontZ, 1.22, .48, .045);
    decal(M.glass, 0, 4.28, frontZ + s * .03, .99, .34, face);
    for (const x of [-.66, .66]) box(M.trim, x, 4.28, frontZ + s * .06, .07, .54, .10);
    box(M.trim, 0, 4.28, frontZ + s * .06, .04, .48, .10);
  }
  hipRoof(cx, cz, w + .34, d + .34, eave, row.h);
}

export default async function make(row) {
  const { w: W, d: D, h: H, entrance: E } = row;
  const aquarium = row.short.includes('l18-08');
  const expanded = row.short.includes('-b-');
  const type = aquarium ? 'aquarium' : 'zoo';
  const colors = aquarium
    ? (expanded
      ? { wall: P.sky, trim: P.ivory, roof: [37, 54, 61], accent: P.teal, light: P.butter }
      : { wall: P.cream, trim: P.ivory, roof: [37, 54, 61], accent: P.teal, light: P.butter })
    : (expanded
      ? { wall: P.sage, trim: P.ivory, roof: [37, 54, 61], accent: P.clay, light: P.butter }
      : { wall: P.butter, trim: P.ivory, roof: [37, 54, 61], accent: P.teal, light: P.butter });
  const materials = [
    { name: 'Smooth pastel exterior render', color: rgb(colors.wall) },
    { name: 'Ivory architectural trim', color: rgb(colors.trim) },
    { name: 'Blue-grey roof', color: rgb(colors.roof) },
    { name: 'Warm stone thresholds', color: rgb(P.sand) },
    { name: 'Clear cool glass', color: rgb(aquarium ? P.sky : P.mint) },
    { name: 'Exhibit scenes behind glazing', texture: 1 },
    { name: 'Oak visitor furniture', color: rgb(P.oak ?? [214, 184, 144]) },
    { name: 'Darkened galvanised steel', color: rgb([116, 126, 132]) },
    { name: 'Recesses and hardware shadow', color: rgb(P.navy, .82) },
    { name: 'Painted entrance and rainwater details', color: rgb(colors.accent) },
    { name: 'Warm lamps', color: rgb(colors.light) },
    { name: 'Neighbourhood planting', color: rgb(aquarium ? P.sage : P.teal) },
    { name: 'Potting soil', color: rgb([99, 86, 67]) },
    { name: 'Korean building signage', texture: 0 },
    { name: 'Deep teal entrance enamel', color: rgb([40, 75, 69]) },
  ];

  const sign = await signTexture(type, expanded, colors);
  const exhibit = await exhibitTexture(type, expanded);
  const frontEdge = D / 2, backEdge = -D / 2;
  const wallX = W / 2 - .22, backWall = backEdge + .16;
  let frontWall, bodyBack, bodyDepth, bodyCenter, doorZ, entryFront, lobbyZ = null, lobbyRadius = 0;

  const entryPlane = Math.min(E.z, frontEdge);
  if (!expanded) {
    frontWall = frontEdge - .42;
    bodyBack = backWall;
    bodyDepth = frontWall - bodyBack;
    bodyCenter = (frontWall + bodyBack) / 2;
    doorZ = entryPlane - .1375;
    entryFront = frontEdge - .48;
  } else if (aquarium) {
    // The original B entrance is set well back under its long, projecting canopy.
    frontWall = E.z - .12;
    bodyBack = backWall;
    bodyDepth = frontWall - bodyBack;
    bodyCenter = (frontWall + bodyBack) / 2;
    doorZ = entryPlane - .1375;
    entryFront = frontEdge - .50;
  } else {
    // The round lobby reaches the catalog approach while the main wall remains recessed.
    entryFront = Math.min(E.z - .055, frontEdge - .075);
    lobbyRadius = 1.34;
    lobbyZ = entryFront - lobbyRadius;
    frontWall = lobbyZ + .42;
    bodyBack = backWall;
    bodyDepth = frontWall - bodyBack;
    bodyCenter = (frontWall + bodyBack) / 2;
    doorZ = entryPlane - .1375;
  }

  // The narrow foundation follows the enclosed hall only; no surrounding plaza is added.
  box(M.stone, 0, .115, bodyCenter, W - .38, .23, bodyDepth + .03);
  box(M.wall, 0, (H < 4.5 ? 1.70 : 1.94), bodyCenter, W - .42,
    H < 4.5 ? 2.98 : 3.42, bodyDepth, { uv: 1.7 });
  const wallTop = H < 4.5 ? 3.19 : 3.65;
  for (const x of [-wallX, wallX]) {
    box(M.stone, x, .30, bodyCenter, .12, .25, bodyDepth + .04);
    box(M.trim, x, wallTop - .045, bodyCenter, .13, .10, bodyDepth + .08);
  }
  for (const z of [bodyBack, frontWall]) {
    box(M.stone, 0, .30, z, W - .40, .25, .12);
  }

  if (!expanded) {
    // Original low, broad hipped roof, with the original full-width front canopy and posts.
    hipRoof(0, 0, W, D, 3.20, H);
    const canZ = frontWall + .12;
    box(M.trim, 0, 2.78, canZ, W - .28, .22, .50);
    box(M.accent, 0, 2.65, canZ + .03, W - .48, .07, .43);
    for (const x of [-W * .34, -W * .13, W * .13, W * .34]) {
      box(M.trim, x, 1.47, canZ + .12, .105, 2.72, .12);
      box(M.stone, x, .09, canZ + .12, .19, .18, .19);
    }
    signboard(canZ + .21, 2.78, 3.46);
  } else {
    // Broad parapet roof and raised, hipped rooftop room preserve the B silhouette.
    box(M.roof, 0, 3.77, 0, W, .14, D);
    box(M.trim, 0, 3.89, frontEdge - .07, W - .04, .22, .14);
    box(M.trim, 0, 3.89, backEdge + .07, W - .04, .22, .14);
    for (const x of [-W / 2 + .07, W / 2 - .07]) box(M.trim, x, 3.89, 0, .14, .22, D - .10);
    const pcz = aquarium ? -.70 : -.55;
    rooftopBlock(row, type, colors, pcz);
    rooftopTank(W * .34, backEdge + .78, 3.84);
    // Small roof outlets and conduit keep the expanded flat roof from reading as empty.
    for (const x of [-W * .32, W * .32]) {
      cylinder(M.metal, x, 4.03, frontEdge - .62, .105, .36, { seg: 8, res: 3 });
      cylinder(M.dark, x, 4.22, frontEdge - .62, .14, .045, { seg: 8, res: 3 });
    }
    const canZ = frontWall + .18;
    box(M.trim, 0, 2.87, canZ, W - .35, .22, .72);
    for (const x of [-W * .34, -W * .12, W * .12, W * .34]) {
      box(M.trim, x, 1.52, canZ + .12, .11, 2.70, .12);
      box(M.stone, x, .09, canZ + .12, .18, .18, .18);
    }
    if (aquarium) {
      signboard(canZ + .38, 2.87, 3.55);
      // The characteristic dark angled canopy projects from the front fascia toward the approach.
      const z0 = frontWall + .48, z1 = frontEdge - .08, y0 = 2.78, y1 = 2.38;
      const panel = box(M.roof, 0, 0, 0, 3.15, .115, z1 - z0);
      const angle = Math.atan2(y0 - y1, z1 - z0) * 180 / Math.PI;
      transform(panel, { rotX: angle, move: [-1.30, (y0 + y1) / 2, (z0 + z1) / 2] });
      for (const x of [-2.87, .27]) {
        box(M.metal, x, 1.40, z1 - .19, .075, 1.90, .08);
        box(M.trim, x, 2.34, z1 - .19, .15, .09, .15);
      }
    } else {
      sideSignboard(-2.05, frontWall, 3.12, 2.25);
    }
  }

  if (!expanded || aquarium) {
    door(E.x, doorZ, aquarium ? .98 : 1.02, M.door, entryPlane - .19);
  } else {
    // Faceted vertical lobby and its broad, low domed cap retain the zoo B landmark.
    // Faceted curved shell leaves a centered opening for the real framed entrance.
    const shellSegments = 16, shellStep = Math.PI * 2 / shellSegments;
    const shellStart = Math.PI / 2 - 3 * shellStep / 2;
    for (let i = 0; i < shellSegments; i++) {
      if (i < 3) continue;
      const a = shellStart + i * shellStep, b = a + shellStep, mid = (a + b) / 2;
      surface(M.wall, [[lobbyRadius * Math.cos(a), .17, lobbyZ + lobbyRadius * Math.sin(a)],
        [lobbyRadius * Math.cos(b), .17, lobbyZ + lobbyRadius * Math.sin(b)],
        [lobbyRadius * Math.cos(b), 2.55, lobbyZ + lobbyRadius * Math.sin(b)],
        [lobbyRadius * Math.cos(a), 2.55, lobbyZ + lobbyRadius * Math.sin(a)]],
      [Math.cos(mid), 0, Math.sin(mid)]);
    }
    const baseY = 2.50, domeH = .56, rings = 5, seg = 16;
    for (let r = 0; r < rings; r++) {
      const t0 = r / rings, t1 = (r + 1) / rings;
      const rad0 = lobbyRadius * Math.sqrt(Math.max(.01, 1 - t0 * t0));
      const rad1 = lobbyRadius * Math.sqrt(Math.max(.01, 1 - t1 * t1));
      const y0 = baseY + t0 * domeH, y1 = baseY + t1 * domeH;
      for (let i = 0; i < seg; i++) {
        const a = i * Math.PI * 2 / seg, b = (i + 1) * Math.PI * 2 / seg;
        surface(M.roof, [[rad0 * Math.cos(a), y0, lobbyZ + rad0 * Math.sin(a)],
          [rad0 * Math.cos(b), y0, lobbyZ + rad0 * Math.sin(b)],
          [rad1 * Math.cos(b), y1, lobbyZ + rad1 * Math.sin(b)],
          [rad1 * Math.cos(a), y1, lobbyZ + rad1 * Math.sin(a)]], [0, 1, 0]);
      }
    }
    cylinder(M.roof, 0, baseY + .015, lobbyZ, lobbyRadius + .04, .12, { seg: 16, res: 3 });
    door(E.x, doorZ, 1.00, M.door, entryPlane - .19, 2.20);
    // Curved lobby windows flank the door, following the front tangent of the cylinder.
    for (const s of [-1, 1]) {
      const x = s * .83, z = lobbyZ + Math.sqrt(lobbyRadius * lobbyRadius - x * x) + .025;
      windowPanel(x, 1.58, z, .40, .82, '+z');
      box(M.trim, x, 1.58, z + .12, .045, .82, .04);
    }
    // A paw crest belongs on the rounded entrance, while the Korean name stays on the left facade.
    box(M.dark, 0, 2.56, entryFront + .045, .60, .35, .05);
    print(0, 2.56, entryFront + .074, .54, .29, [176, 135, 150, 112]);
  }

  // Two rear exhibit windows match the original elevations; glass remains a clean, flat pane.
  const rearWindowZ = backWall;
  for (const x of [-W * .24, W * .24]) windowPanel(x, 1.70, rearWindowZ, 1.12, 1.28, '-z');
  // A rear service number, outdoor condenser, downpipe, and conduit provide working details.
  print(0, 2.66, backWall - .12, .62, .23, [341, 135, 166, 54], '-z');
  acUnit(1, wallX, bodyCenter - .05, 1.30);
  drainpipe(-wallX + .12, backWall - .035, 3.02);
  box(M.accent, wallX - .03, 2.73, bodyCenter, .10, .065, Math.max(1.4, bodyDepth - .35));
  for (let i = 0; i < 5; i++) box(M.metal, wallX - .08, 2.73, bodyCenter - .60 + i * .30, .13, .035, .025);
  if (!expanded) {
    roofVent(-W * .28, -D * .15, 3.82);
    roofVent(W * .28, -D * .15, 3.82);
  }

  // A visitor bench, bike stand, sorting bin, and planted tubs are kept inside the catalog footprint.
  if (aquarium && expanded) {
    bench(2.60, frontEdge - .78, 1.25);
    bikeRack(-2.72, frontEdge - .55);
    planter(-3.74, frontEdge - .42, .92);
    planter(3.78, frontEdge - .42, .88);
    bin(1.62, frontEdge - .48);
  } else if (expanded) {
    bench(2.60, frontWall + .50, 1.08);
    bikeRack(-2.55, frontWall + .48);
    planter(-2.98, frontWall + .56, .9);
    planter(2.95, frontWall + .60, .9);
    bin(3.55, frontWall + .45);
  } else {
    bench(2.62, frontEdge - .67, 1.20);
    planter(-3.64, frontEdge - .42, .88);
    planter(3.68, frontEdge - .42, .90);
    bin(-2.55, frontEdge - .47);
  }

  return {
    materials,
    textures: [sign, exhibit],
    bake: { rays: 48, far: .8, strength: .15 },
  };
}

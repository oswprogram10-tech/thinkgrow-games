// 식물원 온실 · A: retain the original single span, shallow barrel roof and centred flower-sign entrance.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, brickTexture, paintTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

const M = { brick: 0, ivory: 1, glass: 2, wood: 3, plants: 4, signs: 5, teal: 6, mint: 7, sage: 8, clay: 9, dark: 10, brass: 11, steel: 12, butter: 13, blush: 14, navy: 15, sand: 16 };
const soft = { seg: 1, res: 12 };
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const solid = (name, color) => ({ name, color: [...color.map(v => v / 255), 1] });
const A = {
  name: [0, 0, 512, 96], guide: [0, 104, 168, 152], number: [176, 104, 128, 52],
  open: [176, 164, 128, 48], staff: [312, 104, 200, 52], fan: [312, 164, 96, 92], recycling: [416, 164, 96, 92],
};

function print(key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.signs, x, y, z, w, h, facing), [u, v, a, b] = A[key];
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (u + p.uvs[i] * a) / 512;
    p.uvs[i + 1] = (v + p.uvs[i + 1] * b) / 256;
  }
  return p;
}

// Small custom planar pieces keep the curved glazing and leaf silhouettes inexpensive.
function face(material, points, reverse = false) {
  if (reverse) points = [...points].reverse();
  const a = points[1].map((v, k) => v - points[0][k]), b = points[2].map((v, k) => v - points[0][k]);
  const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...cross) || 1, normal = cross.map(v => v / len), positions = points.flat();
  const indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const part = {
    material, positions, normals: points.flatMap(() => normal),
    uvs: points.length === 4 ? [0, 1, 1, 1, 1, 0, 0, 0] : points.flatMap((_, i) => [i % 2, i / (points.length - 1)]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) },
  };
  allParts().push(part);
  return part;
}

function leaf(x, y, z, dx, dy, dz, width, mat = M.sage) {
  const l = Math.hypot(dx, dz) || 1, wx = dz / l * width, wz = -dx / l * width;
  const points = [[x, y, z], [x + dx * .42 + wx, y + dy * .53, z + dz * .42 + wz],
    [x + dx, y + dy, z + dz], [x + dx * .42 - wx, y + dy * .53, z + dz * .42 - wz]];
  face(mat, points); face(mat, points.map(p => [p[0], p[1] - .006, p[2]]), true);
}

function pot(x, y, z, r = .145, height = .25, plantH = .6, color = M.clay) {
  const p = cylinder(color, x, y + height / 2, z, r, height, { seg: 8, res: 2 });
  for (let i = 0; i < p.positions.length; i += 3) {
    const taper = .73 + .27 * (p.positions[i + 1] - y) / height;
    p.positions[i] = x + (p.positions[i] - x) * taper;
    p.positions[i + 2] = z + (p.positions[i + 2] - z) * taper;
  }
  cylinder(M.sand, x, y + height - .025, z, r + .013, .045, { seg: 8, caps: false, res: 2 });
  const soil = Array.from({ length: 8 }, (_, i) => {
    const a = -i * Math.PI / 4;
    return [x + Math.cos(a) * r * .85, y + height + .001, z + Math.sin(a) * r * .85];
  });
  face(M.dark, soil);
  const base = y + height, s = plantH;
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI * 2 / 6 + .35, spread = s * (i % 2 ? .48 : .64);
    leaf(x, base, z, Math.cos(a) * spread, s * (i % 2 ? .92 : .66), Math.sin(a) * Math.min(spread, .10), Math.min(s * .13, .065), i % 2 ? M.sage : M.teal);
  }
}

function windowPane(x, y, z, w, h, facing, plants = true, mirror = false, shared = false) {
  const side = facing.endsWith('x'), s = facing[0] === '-' ? -1 : 1;
  const at = (u, v, o) => side ? [x + s * o, y + v, z - s * u] : [x + s * u, y + v, z + s * o];
  const bx = (mat, u, v, o, a, b, d) => box(mat, ...at(u, v, o), ...(side ? [d, b, a] : [a, b, d]));
  const glass = decal(plants ? M.plants : M.glass, ...at(0, 0, .003), w, h, facing);
  if (mirror) for (let i = 0; i < glass.uvs.length; i += 2) glass.uvs[i] = 1 - glass.uvs[i];
  if (!shared) {
    for (const u of [-w / 2 - .025, w / 2 + .025]) bx(M.ivory, u, 0, .028, .045, h + .1, .06);
    for (const v of [-h / 2 - .025, h / 2 + .025]) bx(M.ivory, 0, v, .028, w + .1, .045, .06);
    bx(M.ivory, 0, -h / 2 - .077, .012, w + .14, .06, .125);
  }
  if (h > .8) {
    if (!shared) bx(M.teal, 0, .36, .035, w, .035, .036);
  } else bx(M.teal, 0, 0, .035, .035, h, .036);
}

async function plantGlass() {
  const base = await glassTexture({ tint: P.mint, curtain: P.teal, size: 128 });
  const h = hex;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <image href="data:${base.mime};base64,${base.data.toString('base64')}" width="256" height="256"/>
    <path d="M17 241L116 178L239 241Z" fill="${h(P.sand)}" opacity=".5"/>
    <path d="M27 181H229V190H27ZM34 190V240M219 190V240" fill="${h(P.brass)}" stroke="${h(P.brass)}" stroke-width="5"/>
    <g fill="${h(P.clay)}"><path d="M34 153H77L71 181H40ZM92 158H126L121 181H97ZM153 151H203L196 181H160Z"/>
      <path d="M44 213H72L68 235H48ZM111 210H140L135 235H116ZM180 209H210L205 235H185Z"/></g>
    <g stroke="${h(P.teal)}" stroke-width="4" fill="none"><path d="M55 156V77M109 160V108M178 153V48M58 213V194M125 211V192M194 210V188"/></g>
    <g fill="${h(P.teal)}"><path d="M55 131C16 130 14 101 19 91C44 87 62 108 55 131ZM56 104C51 73 72 55 86 60C91 85 75 102 56 104Z"/>
      <path d="M176 118C138 104 131 76 140 61C163 58 181 87 176 118ZM181 88C181 54 204 36 220 43C224 66 208 88 181 88Z"/>
      <path d="M110 145C80 139 77 118 87 110C105 112 115 124 110 145ZM111 132C109 110 128 96 140 104C140 120 126 131 111 132Z"/>
      <path d="M125 209Q97 186 111 182Q127 183 125 209ZM194 207Q168 181 183 176Q199 180 194 207Z"/></g>
    <g fill="${h(P.sage)}"><path d="M55 151C24 155 20 135 26 122C47 118 62 137 55 151ZM57 126C58 102 80 95 93 104C95 124 75 139 57 126Z"/>
      <path d="M177 148C144 140 142 111 153 100C174 106 184 131 177 148ZM181 130C178 108 203 88 222 99C222 124 198 140 181 130Z"/>
      <path d="M109 157Q109 130 132 133Q141 151 109 157ZM58 212Q40 187 54 184Q69 191 58 212Z"/></g>
    <g stroke="${h(P.ivory)}" stroke-width="2" opacity=".5"><path d="M55 147L39 137M178 140L160 118M183 121L207 107"/></g>
    <path d="M151 0V39M148 0V39M144 40H166L162 58H148Z" stroke="${h(P.brass)}" fill="${h(P.clay)}" stroke-width="2"/>
    <path d="M154 41Q131 17 142 15Q162 18 154 41ZM154 42Q160 16 176 21Q177 37 154 42Z" fill="${h(P.sage)}"/>
    <path d="M25 193H73V201H25ZM151 190H201V198H151Z" fill="${h(P.ivory)}" opacity=".8"/>
    <!-- The right-hand window is a contrasting herb and cactus display; both panels share one texture. -->
    <image x="128" width="128" height="256" href="data:${base.mime};base64,${base.data.toString('base64')}" preserveAspectRatio="none"/>
    <path d="M138 181H246V189H138ZM145 189V242M239 189V242M138 234H246" fill="${h(P.brass)}" stroke="${h(P.brass)}" stroke-width="4"/>
    <path d="M144 158H177L173 181H148ZM202 155H239L234 181H207ZM167 216H201L196 234H172Z" fill="${h(P.clay)}"/>
    <g fill="${h(P.sage)}" stroke="${h(P.teal)}" stroke-width="3">
      <path d="M212 156V81Q212 67 222 67Q232 67 232 81V157ZM212 119H202Q192 119 192 109V94Q192 86 199 86Q206 86 206 94V105H212Z"/>
      <path d="M230 135H239Q249 135 249 125V109Q249 101 242 101Q236 101 236 109V121H230Z"/>
    </g>
    <path d="M222 78V150M199 97V109M242 113V125" stroke="${h(P.mint)}" fill="none" stroke-width="3"/>
    <path d="M160 159V111M185 217V187" fill="none" stroke="${h(P.teal)}" stroke-width="3"/>
    <g fill="${h(P.teal)}"><ellipse cx="148" cy="142" rx="12" ry="7" transform="rotate(26 148 142)"/><ellipse cx="170" cy="129" rx="12" ry="7" transform="rotate(-24 170 129)"/><ellipse cx="153" cy="116" rx="11" ry="7" transform="rotate(36 153 116)"/>
      <ellipse cx="176" cy="205" rx="11" ry="5" transform="rotate(30 176 205)"/><ellipse cx="193" cy="195" rx="11" ry="5" transform="rotate(-30 193 195)"/></g>
    <g fill="${h(P.sage)}"><ellipse cx="171" cy="149" rx="11" ry="7" transform="rotate(-28 171 149)"/><ellipse cx="160" cy="107" rx="6" ry="10"/><ellipse cx="184" cy="185" rx="6" ry="10"/></g>
    <path d="M160 0V57M143 57H179L172 78H150Z" fill="${h(P.clay)}" stroke="${h(P.brass)}" stroke-width="2"/>
    <path d="M156 60Q137 35 144 30Q161 34 156 60ZM162 60Q166 33 179 39Q181 53 162 60Z" fill="${h(P.sage)}"/>
    <path d="M141 192H174V200H141ZM205 192H239V200H205Z" fill="${h(P.ivory)}" opacity=".85"/>
    <path d="M13 0H24L116 228V256H108ZM138 0H149L250 226V256H242Z" fill="${h(P.white)}" opacity=".16"/>
  </svg>`, 256, 256);
}

function signAtlas() {
  const h = hex;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${h(P.ivory)}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="3" y="3" width="506" height="90" rx="12" fill="${h(P.teal)}"/>
      <rect x="9" y="9" width="494" height="78" rx="8" fill="none" stroke="${h(P.mint)}" stroke-width="3"/>
      <g fill="${h(P.ivory)}" transform="translate(61 46)"><ellipse cy="-19" rx="10" ry="15"/><ellipse cy="-19" rx="10" ry="15" transform="rotate(60)"/><ellipse cy="-19" rx="10" ry="15" transform="rotate(120)"/><ellipse cy="-19" rx="10" ry="15" transform="rotate(180)"/><ellipse cy="-19" rx="10" ry="15" transform="rotate(240)"/><ellipse cy="-19" rx="10" ry="15" transform="rotate(300)"/><circle r="11" fill="${h(P.butter)}"/></g>
      <text x="300" y="64" font-size="59" fill="${h(P.ivory)}">식물원 온실</text>
      <rect x="4" y="108" width="160" height="144" rx="5" fill="${h(P.cream)}" stroke="${h(P.teal)}" stroke-width="4"/>
      <text x="84" y="143" font-size="29" fill="${h(P.teal)}">관람 안내</text>
      <text x="84" y="175" font-size="23" fill="${h(P.navy)}">09:00–18:00</text>
      <text x="84" y="206" font-size="22" fill="${h(P.teal)}">열대 식물</text>
      <text x="84" y="235" font-size="20" fill="${h(P.navy)}">허브 · 선인장</text>
      <rect x="179" y="107" width="122" height="46" rx="6" fill="${h(P.navy)}"/>
      <text x="240" y="143" font-size="38" fill="${h(P.ivory)}">18-1</text>
      <rect x="179" y="167" width="122" height="42" rx="5" fill="${h(P.cream)}" stroke="${h(P.teal)}" stroke-width="3"/>
      <text x="240" y="198" font-size="29" fill="${h(P.teal)}">관람중</text>
      <rect x="315" y="107" width="194" height="46" rx="5" fill="${h(P.cream)}"/>
      <text x="412" y="143" font-size="33" fill="${h(P.navy)}">관리실</text>
      <rect x="313" y="165" width="94" height="90" fill="${h(P.ivory)}"/>
      <circle cx="360" cy="210" r="39" fill="${h(P.steel)}" stroke="${h(P.navy)}" stroke-width="3"/>
      <g fill="${h(P.navy)}"><path d="M360 210Q326 208 335 190Q350 184 360 210ZM360 210Q369 178 384 190Q390 205 360 210ZM360 210Q383 235 363 244Q348 240 360 210Z"/></g>
      <g stroke="${h(P.ivory)}" stroke-width="2" fill="none"><circle cx="360" cy="210" r="29"/><circle cx="360" cy="210" r="19"/><path d="M321 210H399M360 171V249"/></g>
      <rect x="419" y="167" width="90" height="86" rx="5" fill="${h(P.teal)}"/>
      <path d="M439 213L462 180L485 213M479 207L493 238H455M458 237H432L445 213" fill="none" stroke="${h(P.ivory)}" stroke-width="6"/>
    </g>
  </svg>`, 512, 256);
}

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h, doorX = row.entrance?.x ?? 0, doorZ = row.entrance?.z ?? 3.425;
  const front = 3.245, back = -3.185, wallX = 3.52, eave = 2.89, run = 3.70, crown = H - .06;
  const rise = crown - eave, radius = (run * run + rise * rise) / (2 * rise), cy = crown - radius;
  const roofY = x => cy + Math.sqrt(radius * radius - x * x);
  box(M.sand, 0, .06, 0, W, .12, D);
  box(M.brick, 0, .31, .03, 7.10, .38, 6.53, { uv: 1.15 });
  box(M.ivory, 0, .53, .03, 7.17, .065, 6.60);

  // Full-height glass walls, cream mullions and continuous substantial sills.
  for (const s of [-1, 1]) {
    const facing = s > 0 ? '+x' : '-x';
    for (let i = 0; i < 6; i++) {
      const z = -2.62 + i * 1.045;
      const first = allParts().length;
      windowPane(s * wallX, 1.71, z, 1.015, 2.18, facing, true, i % 2 === 1, true);
      const pane = allParts()[first];
      for (let k = 0; k < pane.uvs.length; k += 2) pane.uvs[k] = pane.uvs[k] / 2 + (i % 3 === 1 ? .5 : 0);
    }
    for (let i = 0; i <= 6; i++) box(M.ivory, s * (wallX + .028), 1.71, -3.1425 + i * 1.045, .06, 2.28, .05);
    for (const y of [.595, 2.825]) box(M.ivory, s * (wallX + .028), y, -.0075, .06, .045, 6.32);
    box(M.teal, s * (wallX + .035), 2.07, -.0075, .036, .035, 6.27);
    box(M.teal, s * 3.57, 2.87, .03, .12, .12, 6.62);
    box(M.ivory, s * 3.58, .57, .03, .15, .07, 6.62);
  }
  for (const [z, facing] of [[front, '+z'], [back, '-z']]) {
    for (const x of [-2.93, -1.76, 1.76, 2.93]) {
      const first = allParts().length;
      windowPane(x, 1.71, z, 1.055, 2.18, facing, true, x < 0);
      const pane = allParts()[first];
      for (let k = 0; k < pane.uvs.length; k += 2) pane.uvs[k] = pane.uvs[k] / 2 + (Math.abs(x) > 2 ? .5 : 0);
    }
    if (facing === '+z') {
      for (const x of [-.945, .945]) windowPane(x, 1.71, z, .42, 2.18, facing, false);
    } else {
      const first = allParts().length;
      windowPane(0, 1.71, z, 2.28, 2.18, facing, true);
      for (let k = 0; k < allParts()[first].uvs.length; k += 2) allParts()[first].uvs[k] *= .5;
    }
    box(M.ivory, 0, 2.88, z, 7.14, .12, .12);
    for (const x of [-3.51, 3.51]) box(M.ivory, x, 1.72, z, .1, 2.38, .1);
  }

  // A segmented circular barrel, not a gable: same low, broad profile as the source model.
  const n = 16, z0 = -3.48, z1 = 3.49;
  for (let i = 0; i < n; i++) {
    const x0 = -run + 2 * run * i / n, x1 = -run + 2 * run * (i + 1) / n;
    const y0 = roofY(x0), y1 = roofY(x1);
    for (let j = 0; j < 6; j++) {
      const a = z0 + (z1 - z0) * j / 6, b = z0 + (z1 - z0) * (j + 1) / 6;
      face(M.glass, [[x0, y0, b], [x1, y1, b], [x1, y1, a], [x0, y0, a]]);
    }
    face(M.mint, [[x0, y0 - .045, z0], [x1, y1 - .045, z0], [x1, y1 - .045, z1], [x0, y0 - .045, z1]]);
    for (const [z, sign] of [[front + .005, 1], [back - .005, -1]]) {
      face(M.ivory, [[x0, 2.82, z], [x1, 2.82, z], [x1, y1 - .045, z], [x0, y0 - .045, z]], sign < 0);
    }
    // Each rib has a front face and a top face, with the crown exactly at the catalog height.
    for (const z of [-3.47, -2.315, -1.16, -.005, 1.15, 2.305, 3.46]) {
      face(M.ivory, [[x0, y0 - .018, z + .025], [x1, y1 - .018, z + .025], [x1, y1 + .06, z + .025], [x0, y0 + .06, z + .025]]);
      face(M.ivory, [[x0, y0 + .06, z + .025], [x1, y1 + .06, z + .025], [x1, y1 + .06, z - .025], [x0, y0 + .06, z - .025]]);
      face(M.ivory, [[x0, y0 - .018, z - .025], [x0, y0 + .06, z - .025], [x1, y1 + .06, z - .025], [x1, y1 - .018, z - .025]]);
    }
  }
  for (const x of [-2.775, -1.85, -.925, 0, .925, 1.85, 2.775]) {
    box(M.teal, x, roofY(x) + .015, .005, .035, .035, 6.97);
  }
  for (const s of [-1, 1]) {
    box(M.teal, s * 3.66, 2.89, .005, .13, .12, 7.0);
    box(M.mint, s * 3.66, 2.96, .005, .14, .025, 7.0);
    cylinder(M.teal, s * 3.61, 1.49, -3.11, .041, 2.76, { seg: 8, caps: false, res: 4 });
    for (const y of [.48, 2.36]) box(M.steel, s * 3.61, y, -3.11, .14, .045, .11);
    box(M.teal, s * 3.61, .13, -3.14, .09, .09, .18);
  }

  // Small fanlights and a botanical crest keep the original cream arched end recognisable.
  for (const [z, facing] of [[front + .019, '+z'], [back - .019, '-z']]) {
    for (const x of [-1.62, 1.62]) windowPane(x, 3.40, z, 1.08, .36, facing, false);
    const s = facing === '+z' ? 1 : -1;
    cylinder(M.teal, 0, 3.46, z + s * .006, .245, .045, { axis: 'z', seg: 12, res: 2 });
    const points = Array.from({ length: 12 }, (_, i) => {
      const angle = s * i * Math.PI / 6;
      return [Math.cos(angle) * .214, 3.46 + Math.sin(angle) * .214, z + s * .030];
    });
    const badge = face(M.signs, points);
    badge.uvs = points.flatMap(p => [(61 + p[0] / .214 * 41) / 512, (46 - (p[1] - 3.46) / .214 * 41) / 256]);
  }

  // Operable glazed roof vents rest on the slope; their high edges stay below the existing crown.
  for (const x of [-1.48, 1.48]) {
    const angle = -Math.atan2(x, Math.sqrt(radius * radius - x * x)) * 180 / Math.PI;
    const frame = box(M.teal, 0, 0, 0, .66, .065, .92);
    transform(frame, { rotZ: angle, move: [x, roofY(x) + .055, -.65] });
    const pane = decal(M.glass, 0, .035, 0, .56, .8, 'up');
    transform(pane, { rotZ: angle, move: [x, roofY(x) + .055, -.65] });
    box(M.brass, x, roofY(x) + .075, -.18, .21, .04, .06);
  }

  // Door glazing is exactly on the supplied entrance plane, facing +z.
  box(M.ivory, doorX, 1.245, 3.32, 1.44, 2.22, .19);
  box(M.teal, doorX, 1.22, doorZ - .041, 1.24, 2.12, .08);
  decal(M.glass, doorX, 1.29, doorZ, 1.08, 1.88, '+z');
  for (const x of [doorX - .58, doorX + .58]) box(M.ivory, x, 1.22, doorZ + .019, .055, 2.12, .038);
  for (const y of [.19, 2.25]) box(M.ivory, doorX, y, doorZ + .019, 1.22, .055, .038);
  box(M.teal, doorX, .35, doorZ + .022, 1.09, .25, .035);
  box(M.brass, doorX + .37, 1.12, doorZ + .077, .033, .36, .035);
  for (const y of [.97, 1.27]) box(M.brass, doorX + .37, y, doorZ + .052, .035, .035, .095);
  box(M.brass, doorX, 1.02, doorZ + .045, .96, .032, .03);
  for (const y of [.68, 1.91]) box(M.steel, doorX - .58, y, doorZ + .044, .045, .11, .03);
  print('open', doorX - .09, 1.70, doorZ + .008, .39, .147);
  print('number', doorX + .965, 1.75, front + .041, .40, .163);
  box(M.sand, doorX, .055, 3.4375, 1.64, .11, .355);
  roundedBox(M.ivory, doorX, .14, 3.386, 1.45, .06, .30, .018, soft);
  box(M.teal, doorX, .174, 3.43, 1.13, .013, .14);
  roundedBox(M.sage, doorX, 2.31, 3.405, 1.70, .085, .40, .025, soft);
  for (const x of [doorX - .70, doorX + .70]) box(M.teal, x, 2.19, 3.31, .055, .24, .18);
  for (const x of [doorX - .84, doorX + .84]) {
    box(M.teal, x, 2.11, front + .065, .14, .21, .12);
    roundedBox(M.butter, x, 2.11, front + .133, .105, .145, .035, .013, soft);
    box(M.teal, x, 2.23, front + .09, .19, .045, .18);
  }
  roundedBox(M.teal, 0, 2.66, front + .105, 3.40, .59, .13, .055, soft);
  print('name', 0, 2.66, front + .173, 3.27, .535);

  // Grounded street details fit into the original shallow margin beneath the front eave.
  pot(-1.20, .12, 3.44, .145, .25, .69);
  pot(1.29, .12, 3.44, .13, .22, .48, M.mint);
  const bx = 2.54;
  for (const x of [bx - .52, bx + .52]) {
    box(M.teal, x, .275, 3.43, .06, .31, .25);
    box(M.teal, x, .65, 3.315, .055, .80, .055);
  }
  for (const z of [3.35, 3.47, 3.57]) box(M.wood, bx, .465, z, 1.35, .065, .09, { uv: 1.2 });
  for (const y of [.69, .87]) roundedBox(M.wood, bx, y, 3.315, 1.35, .135, .06, .013, { ...soft, uv: 1.2 });
  for (const x of [bx - .57, bx + .57]) box(M.teal, x, .61, 3.44, .045, .045, .27);
  // A-frame visitor board, with both feet supported on the base.
  for (const x of [-2.67, -1.99]) {
    for (const z of [3.29, 3.55]) box(M.wood, x, .63, z, .045, 1.02, .045);
    box(M.brass, x, .66, 3.42, .025, .025, .28);
  }
  roundedBox(M.wood, -2.33, .79, 3.565, .77, .78, .055, .02, soft);
  print('guide', -2.33, .79, 3.595, .69, .66);
  pot(-3.24, .12, 3.43, .13, .22, .29);
  for (const [i, dx, y] of [[0, -.12, .66], [1, .08, .72], [2, .02, .57]]) {
    box(M.teal, -3.24 + dx, (y + .34) / 2, 3.43, .014, y - .34, .014);
    const points = Array.from({ length: 12 }, (_, k) => {
      const a = k * Math.PI / 6, r = k % 2 ? .040 : .075;
      return [-3.24 + dx + Math.cos(a) * r, y + Math.sin(a) * r, 3.448];
    });
    face(i === 1 ? M.blush : M.butter, points);
    face(i === 1 ? M.blush : M.butter, points.map(p => [p[0], p[1], p[2] - .008]), true);
    const centre = Array.from({ length: 8 }, (_, k) => [-3.24 + dx + Math.cos(k * Math.PI / 4) * .022, y + Math.sin(k * Math.PI / 4) * .022, 3.451]);
    face(M.brass, centre);
  }

  // Rear maintenance entrance, potting shelf, rainwater barrel, AC and separated-waste bin.
  box(M.teal, -1.62, 1.22, back - .04, .87, 2.12, .085);
  for (const x of [-2.09, -1.15]) box(M.ivory, x, 1.22, back - .098, .06, 2.18, .06);
  box(M.ivory, -1.62, 2.31, back - .098, 1.0, .07, .06);
  decal(M.glass, -1.62, 1.67, back - .085, .68, .79, '-z');
  print('staff', -1.62, 1.68, back - .091, .57, .148, '-z');
  box(M.brass, -1.34, 1.11, back - .114, .035, .26, .045);
  box(M.sand, -1.62, .17, -3.38, 1.12, .1, .42);
  box(M.teal, -1.62, 2.36, -3.34, 1.12, .07, .40);
  for (const x of [-.65, .61]) box(M.teal, x, .365, -3.40, .055, .49, .26);
  box(M.wood, -.02, .64, -3.40, 1.42, .07, .28, { uv: 1.2 });
  for (const x of [-.48, .03, .47]) pot(x, .675, -3.40, .072, .135, .27);
  cylinder(M.mint, 2.48, .44, -3.385, .20, .64, { seg: 10, res: 2 });
  cylinder(M.teal, 2.48, .78, -3.385, .215, .065, { seg: 10, res: 2 });
  for (const y of [.27, .60]) cylinder(M.ivory, 2.48, y, -3.385, .205, .026, { seg: 10, caps: false, res: 2 });
  box(M.brass, 2.48, .27, -3.59, .06, .045, .04);
  // Collection pipe follows the rear wall and empties into the barrel, clear of the AC fan.
  box(M.teal, 3.47, 2.87, -3.37, .38, .065, .07);
  box(M.teal, 3.32, 1.89, -3.40, .06, 1.98, .06);
  box(M.teal, 2.90, .90, -3.40, .90, .06, .06);
  box(M.teal, 2.48, .85, -3.40, .06, .13, .06);
  for (const y of [1.20, 2.56]) box(M.steel, 3.32, y, -3.29, .12, .045, .27);
  roundedBox(M.mint, 1.40, .42, -3.38, .40, .60, .36, .025, soft);
  roundedBox(M.teal, 1.40, .735, -3.38, .44, .075, .40, .025, soft);
  print('recycling', 1.40, .43, -3.563, .24, .23, '-z');
  roundedBox(M.ivory, 2.48, 1.78, -3.355, 1.05, .65, .32, .035, soft);
  print('fan', 2.67, 1.78, -3.518, .51, .49, '-z');
  for (let i = 0; i < 5; i++) box(M.steel, 2.17, 1.56 + i * .095, -3.52, .19, .025, .02);
  for (const x of [2.10, 2.85]) {
    box(M.steel, x, 1.42, -3.34, .07, .08, .33);
    box(M.steel, x, 1.53, -3.22, .07, .25, .055);
  }
  box(M.ivory, 1.92, 1.94, -3.23, .04, .58, .04);

  return {
    materials: [
      { name: 'Sand brick base', texture: 0 }, { name: 'Soft ivory painted frames', texture: 1 },
      { name: 'Opaque mint greenhouse glass', texture: 2 }, { name: 'Oak bench and potting shelf', texture: 3 },
      { name: 'Plants behind opaque reflected glass', texture: 4 }, { name: 'Korean greenhouse signs', texture: 5 },
      solid('Muted teal metal', P.teal), solid('Mint rainwater collection', P.mint), solid('Sage leaves and canopy', P.sage),
      solid('Terracotta pots', P.clay), solid('Potting soil and recesses', P.charcoal), solid('Brass hardware', P.brass),
      solid('Steel brackets', P.steel), solid('Warm lamp and flower centres', P.butter), solid('Blush blossoms', P.blush),
      solid('Blue-grey details', P.navy), solid('Sand stone and pot rims', P.sand),
    ],
    textures: [
      await brickTexture(P.sand, { rows: 7, mortar: P.cream, size: 128 }),
      await paintTexture(P.ivory, { size: 128, chips: .998 }),
      await glassTexture({ tint: P.mint, curtain: P.mint, size: 128 }),
      await woodTexture('oak', { size: 128, marks: false }), await plantGlass(), await signAtlas(),
    ],
    bake: { rays: 48, far: .75, strength: .34 },
  };
}

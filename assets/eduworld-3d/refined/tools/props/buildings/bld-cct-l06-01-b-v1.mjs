// Neighbourhood arts hall: preserve the barrel hall, low offset foyer, and tall rear stage house.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, plasterTexture, brickTexture, roofTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

const M = { plaster: 0, brick: 1, roof: 2, glass: 3, wood: 4, art: 5,
  ivory: 6, teal: 7, navy: 8, grey: 9, steel: 10, brass: 11, sage: 12,
  clay: 13, blush: 14, lilac: 15, dark: 16, butter: 17, mint: 18 };
const rgb = color => `rgb(${color.join(',')})`;
const C = Object.fromEntries(Object.entries(PALETTE).map(([key, value]) => [key, rgb(value)]));
const soft = { seg: 1, res: 12 };

function surface(material, vertices, normal, uvs) {
  const positions = vertices.flat();
  const part = { material, positions, normals: vertices.flatMap(() => normal), uvs: uvs.flat(),
    indices: vertices.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3],
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(part);
  return part;
}

function graphic(rect, x, y, z, w, h, facing = '+z') {
  const part = decal(M.art, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect.map(value => value / 256);
  part.uvs = [u, v + rh, u + rw, v + rh, u + rw, v, u, v];
  return part;
}

const RECT = {
  name: [0, 0, 256, 64], music: [0, 64, 64, 112], exhibition: [64, 64, 64, 112],
  musicMark: [8, 88, 48, 52],
  studio: [128, 64, 128, 88], number: [128, 152, 64, 32], hours: [192, 152, 64, 32],
  culture: [0, 176, 64, 80], arts: [64, 176, 64, 80], auditorium: [128, 184, 128, 72],
};

async function artwork() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <rect width="256" height="256" fill="${C.ivory}"/>
  <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
    <rect width="256" height="64" rx="5" fill="${C.navy}"/>
    <path d="M12 13h232M12 51h232" stroke="${C.brass}" stroke-width="1.5"/>
    <text x="128" y="43" font-size="40" fill="${C.ivory}">문예회관</text>
    <rect x="76" y="50" width="104" height="12" fill="${C.navy}"/>
    <text x="128" y="60" font-size="9" fill="${C.ivory}">공연 · 전시 · 문화교실</text>
    <rect x="2" y="66" width="60" height="108" rx="2" fill="${C.lilac}"/>
    <text x="32" y="81" font-size="11" fill="${C.navy}">공연안내</text>
    <path d="M7 88h50v53H7z" fill="${C.navy}"/>
    <path d="M7 88h12l-5 47-7 6zm50 0H45l5 47 7 6z" fill="${C.blush}"/>
    <path d="M31 99v27m0-24 13-4v24m-13-21 13-4" stroke="${C.butter}" stroke-width="3"/>
    <ellipse cx="27" cy="127" rx="5" ry="3.5" fill="${C.butter}"/><ellipse cx="40" cy="123" rx="5" ry="3.5" fill="${C.butter}"/>
    <text x="32" y="154" font-size="10" fill="${C.navy}">작은 음악회</text>
    <text x="32" y="168" font-size="8" fill="${C.navy}">토요일 오후 3시</text>
    <rect x="66" y="66" width="60" height="108" rx="2" fill="${C.peach}"/>
    <text x="96" y="82" font-size="11" fill="${C.navy}">동네 전시</text>
    <rect x="75" y="91" width="42" height="45" fill="${C.ivory}"/>
    <rect x="79" y="95" width="34" height="37" fill="${C.sky}"/>
    <circle cx="103" cy="103" r="6" fill="${C.butter}"/>
    <path d="M79 123l13-16 13 14 8-8v19H79z" fill="${C.teal}"/>
    <text x="96" y="153" font-size="10" fill="${C.navy}">우리의 풍경</text>
    <text x="96" y="167" font-size="8" fill="${C.navy}">1층 작은 갤러리</text>
    <rect x="128" y="64" width="128" height="88" fill="${C.cream}"/>
    <rect x="138" y="72" width="108" height="12" fill="${C.sky}"/>
    <path d="M128 64h13l-3 88h-10zm128 0h-13l3 88h10z" fill="${C.peach}"/>
    <path d="M140 123h42v24h-42z" fill="${C.navy}"/>
    <path d="M144 125v18m7-18v18m7-18v18m7-18v18m7-18v18m7-18v18" stroke="${C.butter}" stroke-width="4"/>
    <rect x="149" y="88" width="26" height="26" fill="${C.sand}"/><rect x="152" y="91" width="20" height="20" fill="${C.sky}"/>
    <circle cx="165" cy="96" r="4" fill="${C.butter}"/><path d="M152 108l7-10 13 10v3h-20z" fill="${C.sage}"/>
    <path d="M204 143l10-41 13 41m-24-22h28" stroke="${C.clay}" stroke-width="3" fill="none"/>
    <rect x="202" y="94" width="28" height="31" fill="${C.ivory}"/><rect x="205" y="97" width="22" height="25" fill="${C.blush}"/>
    <path d="M205 117l7-13 15 13z" fill="${C.teal}"/>
    <path d="M184 66v20m-8 0h16l-4-6h-8z" stroke="${C.brass}" fill="${C.butter}"/>
    <path d="M129 115l82-51h16l-98 63zm42 37 85-53v8l-72 45z" fill="${C.white}" opacity=".18"/>
    <rect x="128" y="152" width="64" height="32" rx="2" fill="${C.navy}"/>
    <text x="160" y="164" font-size="9" fill="${C.ivory}">문화로</text><text x="160" y="179" font-size="16" fill="${C.ivory}">26-1</text>
    <rect x="192" y="152" width="64" height="32" fill="${C.mint}"/>
    <text x="224" y="164" font-size="10" fill="${C.navy}">이용안내</text><text x="224" y="178" font-size="10" fill="${C.navy}">09:00–21:00</text>
    <rect x="2" y="178" width="60" height="76" fill="${C.navy}"/>
    <text x="32" y="194" font-size="11" fill="${C.ivory}">생활문화</text>
    <circle cx="32" cy="214" r="13" fill="${C.teal}"/><path d="M25 214l5 5 10-12" stroke="${C.ivory}" stroke-width="3" fill="none"/>
    <text x="32" y="246" font-size="15" fill="${C.ivory}">함께 배워요</text>
    <rect x="66" y="178" width="60" height="76" fill="${C.blush}"/>
    <text x="96" y="195" font-size="11" fill="${C.navy}">우리동네</text><text x="96" y="225" font-size="24" fill="${C.navy}">예술</text>
    <path d="M77 239q19-15 38 0" stroke="${C.ivory}" stroke-width="3" fill="none"/>
    <rect x="128" y="184" width="128" height="72" fill="${C.navy}"/>
    <rect x="146" y="193" width="92" height="27" fill="${C.butter}"/>
    <path d="M128 184h20l-6 49h-14zm128 0h-20l6 49h14z" fill="${C.clay}"/>
    <path d="M184 201v15m0-12 10-3v13" stroke="${C.navy}" stroke-width="2"/><circle cx="181" cy="217" r="3" fill="${C.navy}"/><circle cx="191" cy="214" r="3" fill="${C.navy}"/>
    <path d="M143 238v-10h14v10m7 0v-10h14v10m7 0v-10h14v10m7 0v-10h14v10m7 0v-10h14v10M137 253v-10h16v10m8 0v-10h16v10m8 0v-10h16v10m8 0v-10h16v10m8 0v-10h16v10" stroke="${C.blush}" stroke-width="5"/>
    <path d="M128 229l70-45h20l-90 57zm63 27 65-42v8l-53 34z" fill="${C.white}" opacity=".14"/>
  </g></svg>`, 256, 256);
}

function barrel(w, back, front) {
  const segments = 16, eave = 3.98, rise = 1.5;
  const curve = i => { const a = Math.PI * i / segments; return [-w / 2 * Math.cos(a), eave + rise * Math.sin(a)]; };
  for (let i = 0; i < segments; i++) {
    const [x0, y0] = curve(i), [x1, y1] = curve(i + 1);
    const dx = x1 - x0, dy = y1 - y0, length = Math.hypot(dx, dy), normal = [-dy / length, dx / length, 0];
    for (let k = 0; k < 7; k++) {
      const z0 = back + (front - back) * k / 7, z1 = back + (front - back) * (k + 1) / 7;
      surface(M.roof, [[x0, y0, z0], [x0, y0, z1], [x1, y1, z1], [x1, y1, z0]], normal,
        [[i / 3, z0 / 1.8], [i / 3, z1 / 1.8], [(i + 1) / 3, z1 / 1.8], [(i + 1) / 3, z0 / 1.8]]);
    }
    // A solid, cream-rendered arched end under each roof edge.
    for (const [z, sign] of [[front - 0.04, 1], [back + 0.04, -1]]) {
      const vertices = [[x0, eave, z], [x1, eave, z], [x1, y1 - 0.07, z], [x0, y0 - 0.07, z]];
      if (sign < 0) vertices.reverse();
      surface(M.plaster, vertices, [0, 0, sign], vertices.map(v => [v[0] / 2, v[1] / 2]));
      const fascia = [[x0, y0 - 0.13, z + sign * 0.015], [x1, y1 - 0.13, z + sign * 0.015], [x1, y1, z + sign * 0.015], [x0, y0, z + sign * 0.015]];
      if (sign < 0) fascia.reverse();
      surface(M.ivory, fascia, [0, 0, sign], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
    // Narrow raised seams follow the original long barrel roof.
    if (i % 2 === 0 && i > 0) {
      surface(M.navy, [[x0 - 0.017, y0 + 0.014, back], [x0 - 0.017, y0 + 0.014, front], [x0 + 0.017, y0 + 0.014, front], [x0 + 0.017, y0 + 0.014, back]], normal, [[0, 0], [0, 1], [1, 1], [1, 0]]);
    }
  }
}

function windowAt(x, y, z, w, h, facing = '+z', room = 'studio', cross = true) {
  const start = allParts().length;
  box(M.navy, 0, y, 0, w + 0.13, h + 0.13, 0.07);
  decal(M.glass, 0, y, 0.044, w, h, '+z');
  if (room) graphic(RECT[room], 0, y - h * 0.10, 0.047, w - 0.08, h * 0.74);
  for (const s of [-1, 1]) {
    box(M.ivory, s * (w / 2 + 0.018), y, 0.072, 0.065, h + 0.14, 0.09);
    box(M.ivory, 0, y + s * (h / 2 + 0.018), 0.072, w + 0.13, 0.065, 0.09);
  }
  box(M.ivory, 0, y, 0.08, 0.045, h, 0.07);
  if (cross) box(M.ivory, 0, y - h * 0.08, 0.08, w, 0.043, 0.07);
  box(M.grey, 0, y - h / 2 - 0.075, 0.06, w + 0.24, 0.09, 0.14);
  const rotation = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const part of allParts().slice(start)) transform(part, { rotY: rotation, about: [0, 0, 0], move: [x, 0, z] });
}

function poster(x, y, z, w, h, rect) {
  box(M.ivory, x, y, z, w + 0.075, h + 0.075, 0.055);
  graphic(rect, x, y, z + 0.031, w, h);
}

function planter(x, z, flowering = false) {
  cylinder(M.clay, x, 0.215, z, 0.235, 0.43, { seg: 8, res: 4 });
  cylinder(M.grey, x, 0.415, z, 0.25, 0.07, { seg: 8, res: 4 });
  cylinder(M.dark, x, 0.455, z, 0.205, 0.012, { seg: 8, res: 4 });
  for (const [dx, dz, height] of [[-0.11, 0, 0.32], [0.08, -0.05, 0.44], [0.02, 0.11, 0.36]]) {
    box(M.sage, x + dx, 0.46 + height / 2, z + dz, 0.025, height, 0.025);
    for (const direction of [-1, 1]) {
      const leaf = box(M.sage, x + dx + direction * 0.06, 0.54 + height / 2, z + dz, 0.16, 0.07, 0.09);
      transform(leaf, { rotZ: direction * 25, about: [x + dx, 0.54 + height / 2, z + dz] });
    }
    if (flowering) cylinder(M.blush, x + dx, 0.47 + height, z + dz, 0.075, 0.075, { seg: 6, res: 3 });
  }
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const doorX = row.entrance.x, doorZ = row.entrance.z;
  const back = -D / 2, front = D / 2;
  // Original main hall and off-centre foyer; grounded stone bases.
  box(M.grey, -0.0225, 0.09, -0.775, 9.4516, 0.18, 7.2421);
  box(M.plaster, -0.0225, 2.08, -0.775, 9.3016, 3.8, 7.0921, { res: 1, uv: 2.2 });
  box(M.brick, -0.0225, 0.44, -0.775, 9.33, 0.52, 7.12, { uv: 1.7 });
  barrel(W, back, 2.92105);
  for (const sx of [-1, 1]) {
    box(M.navy, sx * (W / 2 - 0.10), 3.98, -0.775, 0.12, 0.14, 7.3921);
    box(M.ivory, sx * 4.58, 2.05, -0.775, 0.13, 3.72, 7.13);
  }
  // The broad rear stage house remains brick, with a cream cap at the original 6.93 m height.
  box(M.brick, -0.0225, 5.27, -2.548025, 6.19604, 2.76, 2.845, { res: 1, uv: 1.8 });
  box(M.roof, -0.0225, 6.69, -2.548025, 6.44604, 0.14, 3.095, { uv: 2 });
  for (const sx of [-1, 1]) box(M.ivory, -0.0225 + sx * 3.19802, H - 0.14, -2.548025, 0.15, 0.28, 3.195);
  for (const sz of [-1, 1]) box(M.ivory, -0.0225, H - 0.14, -2.548025 + sz * 1.5475, 6.54604, 0.28, 0.10);
  box(M.ivory, -0.0225, 5.48, -1.108, 6.12, 0.10, 0.13);
  roundedBox(M.navy, -0.0225, 6.02, -1.098, 2.9, 0.72, 0.12, 0.055, soft);
  graphic(RECT.name, -0.0225, 6.02, -1.032, 2.8, 0.65);
  for (const x of [-2.25, 2.2]) {
    box(M.navy, x, 6.0, -1.097, 0.58, 0.6, 0.06);
    for (let i = 0; i < 5; i++) box(M.steel, x, 5.76 + i * 0.11, -1.052, 0.52, 0.045, 0.04);
  }
  // Small extractors seated on the recessed flat stage-house roof.
  for (const x of [-1.95, 1.8]) {
    box(M.grey, x, 6.795, -2.6, 0.65, 0.07, 0.6);
    box(M.steel, x, 6.835, -2.6, 0.43, 0.10, 0.38);
    box(M.navy, x, 6.892, -2.6, 0.56, 0.045, 0.50);
  }
  const foyerX = -1.51076;
  box(M.grey, foyerX, 0.09, 3.112, 5.731, 0.18, 1.652);
  box(M.plaster, foyerX, 1.24, 3.141, 5.581, 2.12, 1.7, { res: 0.9, uv: 2.2 });
  box(M.brick, foyerX, 0.325, 3.141, 5.61, 0.29, 1.72, { uv: 1.7 });
  box(M.ivory, foyerX, 2.37, 3.096, 5.981, 0.18, 1.95);
  box(M.roof, foyerX, 2.47, 3.096, 5.77, 0.05, 1.78);
  for (const sx of [-1, 1]) box(M.ivory, foyerX + sx * 2.94, 2.51, 3.096, 0.10, 0.15, 1.95);
  // Familiar long sage canopy and its pale stripes.
  box(M.sage, foyerX, 2.36, 4.12105, 5.831, 0.12, 0.7);
  roundedBox(M.sage, foyerX, 2.31, front - 0.045, 5.831, 0.18, 0.09, 0.035, soft);
  for (let i = 0; i < 12; i++) {
    const x = foyerX - 2.72 + i * 0.485;
    box(M.ivory, x, 2.424, 4.12105, 0.16, 0.008, 0.7);
    box(M.ivory, x, 2.31, front - 0.049, 0.16, 0.17, 0.011);
  }
  // Two supported uprights carry the main Korean nameboard above the foyer.
  for (const sx of [-1, 1]) box(M.navy, foyerX + sx * 1.14, 2.74, 3.93, 0.065, 0.55, 0.08);
  roundedBox(M.ivory, foyerX, 2.97, 3.975, 3.16, 0.82, 0.14, 0.05, soft);
  graphic(RECT.name, foyerX, 2.97, 4.051, 3.02, 0.70);

  // Opaque glazing carries painted room scenes with baked reflections and curtains.
  windowAt(-3.30, 1.30, 4.022, 1.44, 1.28, '+z', 'studio');
  windowAt(0.30, 1.30, 4.022, 1.42, 1.28, '+z', 'auditorium');
  for (const z of [-2.90, -0.77, 1.35]) windowAt(4.6433, 2.40, z, 1.30, 1.02, '+x', 'studio');
  for (const z of [-2.45, 0.55]) windowAt(-4.6883, 2.43, z, 1.4, 1.08, '-x', 'auditorium');
  for (const x of [-2.9, -0.55]) windowAt(x, 2.30, -4.33605, 1.35, 1.12, '-z', 'auditorium');
  for (const x of [-3.35, -1.25, 0.85]) windowAt(x, 3.48, 2.795, 1.35, 0.45, '+z', null, false);
  // A modest musical medallion recalls the original foyer's music-note sign.
  cylinder(M.ivory, -0.0225, 4.62, 2.922, 0.30, 0.07, { axis: 'z', seg: 12, res: 4 });
  graphic(RECT.musicMark, -0.0225, 4.62, 2.962, 0.36, 0.39);

  // The door face is exactly the provided entrance coordinate and faces +z.
  box(M.navy, doorX, 1.18, doorZ - 0.045, 1.13, 2.04, 0.09);
  for (const side of [-1, 1]) {
    const x = doorX + side * 0.274;
    decal(M.glass, x, 1.40, doorZ + 0.001, 0.48, 1.31, '+z');
    box(M.teal, x, 0.43, doorZ + 0.008, 0.49, 0.48, 0.028);
    for (const dx of [-0.19, 0.19]) box(M.brass, x + dx, 0.43, doorZ + 0.025, 0.018, 0.35, 0.015);
    cylinder(M.brass, doorX + side * 0.10, 1.12, doorZ + 0.075, 0.022, 0.31, { axis: 'y', seg: 8, res: 4 });
    for (const y of [0.99, 1.25]) box(M.brass, doorX + side * 0.10, y, doorZ + 0.042, 0.035, 0.028, 0.07);
  }
  for (const sx of [-1, 1]) box(M.ivory, doorX + sx * 0.61, 1.18, doorZ + 0.005, 0.10, 2.16, 0.16);
  box(M.ivory, doorX, 2.24, doorZ + 0.005, 1.31, 0.10, 0.16);
  box(M.ivory, doorX, 1.18, doorZ + 0.03, 0.045, 2.02, 0.055);
  box(M.grey, doorX, 0.04, 4.16605, 1.52, 0.08, 0.59);
  box(M.ivory, doorX, 0.12, 4.06105, 1.38, 0.08, 0.38);
  for (const z of [4.33, 4.18]) box(M.brass, doorX, z === 4.33 ? 0.082 : 0.162, z, 1.25, 0.006, 0.025);
  // Door lamp, house number, opening times and poster case, with useful space around the entrance.
  box(M.navy, -2.22, 2.05, doorZ + 0.035, 0.15, 0.29, 0.10);
  box(M.butter, -2.22, 2.05, doorZ + 0.098, 0.11, 0.21, 0.04);
  box(M.navy, -2.22, 2.205, doorZ + 0.07, 0.23, 0.055, 0.16);
  graphic(RECT.number, -2.22, 1.77, doorZ + 0.075, 0.34, 0.20);
  poster(-0.64, 1.57, 4.055, 0.33, 0.58, RECT.music);
  graphic(RECT.hours, -0.64, 1.12, 4.087, 0.34, 0.19);
  for (const [x, rect] of [[2.25, RECT.culture], [3.62, RECT.arts]]) {
    box(M.brass, x, 3.56, 2.855, 0.90, 0.055, 0.09);
    box(M.ivory, x, 2.80, 2.82, 0.86, 1.50, 0.07);
    graphic(rect, x, 2.80, 2.861, 0.80, 1.43);
    box(M.brass, x, 2.045, 2.855, 0.90, 0.055, 0.09);
  }
  // Public gallery notices on the side, not commercial branding.
  const sidePoster = allParts().length;
  poster(0, 1.17, 0, 0.53, 0.92, RECT.exhibition);
  for (const part of allParts().slice(sidePoster)) transform(part, { rotY: 90, move: [4.66, 0, 0.22] });

  // Grounded timber bench with separate slats, iron legs and arms.
  const bx = 2.87, bz = 3.30;
  for (const sx of [-1, 1]) {
    box(M.navy, bx + sx * 0.65, 0.23, bz, 0.08, 0.46, 0.42);
    box(M.navy, bx + sx * 0.65, 0.66, bz - 0.19, 0.06, 0.52, 0.06);
    box(M.navy, bx + sx * 0.78, 0.55, bz, 0.045, 0.25, 0.045);
    box(M.wood, bx + sx * 0.78, 0.69, bz, 0.065, 0.045, 0.43, { uv: 0.5 });
  }
  for (let i = 0; i < 3; i++) box(M.wood, bx, 0.47, bz - 0.15 + i * 0.15, 1.73, 0.075, 0.13, { uv: 1 });
  for (let i = 0; i < 3; i++) box(M.wood, bx, 0.65 + i * 0.13, bz - 0.20, 1.73, 0.10, 0.065, { uv: 1 });
  planter(-4.13, 4.15, true);
  planter(1.09, 4.15, false);
  // The narrow rear setback takes a wall-mounted herb box rather than a deep freestanding pot.
  box(M.wood, -3.84, 0.72, -4.395, 1.05, 0.24, 0.13, { uv: 0.7 });
  box(M.dark, -3.84, 0.846, -4.395, 0.97, 0.012, 0.11);
  for (const x of [-4.20, -3.84, -3.48]) {
    box(M.sage, x, 0.97, -4.405, 0.025, 0.25, 0.025);
    for (const side of [-1, 1]) {
      const leaf = box(M.sage, x + side * 0.045, 1.005, -4.405, 0.13, 0.12, 0.075);
      transform(leaf, { rotZ: side * 25, about: [x, 1.005, -4.405] });
    }
  }
  for (const x of [-4.22, -3.46]) box(M.steel, x, 0.565, -4.39, 0.055, 0.13, 0.14);
  for (const [x, material] of [[4.06, M.teal], [4.49, M.navy]]) {
    box(material, x, 0.35, 3.10, 0.34, 0.70, 0.34);
    box(M.ivory, x, 0.705, 3.10, 0.38, 0.06, 0.38);
    box(M.dark, x, 0.60, 3.277, 0.22, 0.08, 0.012);
    graphic(RECT.hours, x, 0.37, 3.279, 0.25, 0.14);
  }
  // AC, mounting brackets, condensate line and roof-edge rainwater drainage.
  box(M.navy, 4.68, 0.49, -2.80, 0.22, 0.055, 1.02);
  box(M.ivory, 4.695, 0.83, -2.80, 0.19, 0.62, 0.91);
  cylinder(M.navy, 4.798, 0.84, -2.90, 0.225, 0.025, { axis: 'x', seg: 12, res: 4 });
  cylinder(M.steel, 4.814, 0.84, -2.90, 0.17, 0.014, { axis: 'x', seg: 10, res: 4 });
  for (let i = 0; i < 5; i++) box(M.ivory, 4.820, 0.66 + i * 0.085, -2.9, 0.005, 0.019, 0.40);
  for (let i = 0; i < 4; i++) box(M.grey, 4.797, 0.67 + i * 0.105, -2.49, 0.012, 0.022, 0.13);
  box(M.ivory, 4.70, 0.39, -3.22, 0.03, 0.70, 0.035);
  for (const x of [-4.72, 4.72]) {
    cylinder(M.navy, x, 2.02, -4.28, 0.047, 3.72, { seg: 8, res: 4 });
    cylinder(M.navy, x, 3.89, -4.20, 0.047, 0.17, { axis: 'z', seg: 8, res: 4 });
    for (const y of [0.42, 2.14, 3.48]) box(M.steel, x, y, -4.28, 0.115, 0.06, 0.115);
    cylinder(M.navy, x, 0.17, -4.32, 0.047, 0.16, { axis: 'z', seg: 8, res: 4 });
  }
  // Discreet rear service entrance and louvres complete the back elevation.
  box(M.ivory, 2.73, 1.19, -4.354, 1.12, 2.12, 0.085);
  box(M.teal, 2.73, 1.16, -4.403, 0.94, 1.98, 0.032);
  box(M.brass, 2.42, 1.15, -4.43, 0.04, 0.23, 0.035);
  box(M.grey, 2.73, 0.075, -4.294, 1.22, 0.15, 0.35);
  box(M.navy, 2.73, 2.38, -4.394, 0.36, 0.12, 0.12);
  box(M.butter, 2.73, 2.338, -4.399, 0.26, 0.045, 0.105);
  box(M.ivory, 1.57, 1.49, -4.386, 0.49, 0.80, 0.06);
  graphic(RECT.exhibition, 1.57, 1.49, -4.421, 0.42, 0.73, '-z');
  for (const x of [-1.88, 1.86]) {
    box(M.navy, x, 6.05, -3.985, 0.96, 0.54, 0.055);
    for (let i = 0; i < 5; i++) box(M.steel, x, 5.84 + i * 0.10, -4.022, 0.89, 0.043, 0.04);
  }

  return {
    materials: [
      { name: 'Soft cream mineral render', texture: 0 }, { name: 'Warm stage-house brick', texture: 1 },
      { name: 'Muted slate barrel roof', texture: 2 }, { name: 'Opaque reflected glazing', texture: 3 },
      { name: 'Oak bench grain', texture: 4 }, { name: 'Korean arts hall signs and room illustrations', texture: 5 },
      ...['ivory', 'teal', 'navy', 'warmGrey', 'steel', 'brass', 'sage', 'clay', 'blush', 'lilac', 'charcoal', 'butter', 'mint'].map(name => ({ name, color: [...PALETTE[name].map(v => v / 255), 1] })),
    ],
    textures: [
      await plasterTexture(PALETTE.cream, { size: 256 }),
      await brickTexture(PALETTE.clay, { size: 256, rows: 10, mortar: PALETTE.sand }),
      await roofTexture(PALETTE.navy, { size: 256, rows: 10 }),
      await glassTexture({ tint: PALETTE.teal, size: 128 }),
      await woodTexture('oak', { size: 128, marks: false }),
      await artwork(),
    ],
    bake: { rays: 48, far: 0.85, strength: 0.35 },
  };
}

// One-storey keeper's cottage: preserve the gabled roof, banded beacon,
// paired foghorn chimney and the buoy/rock display on the east side.
import { allParts, box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import {
  PALETTE, plasterTexture, sidingTexture, roofTexture, glassTexture, woodTexture, drawing,
} from '../../style.mjs';

const hex = color => '#' + color.map(v => v.toString(16).padStart(2, '0')).join('');
const ink = Object.fromEntries(Object.entries(PALETTE).map(([name, color]) => [name, hex(color)]));
const rgba = color => [...color.map(v => v / 255), 1];
const M = { wall: 0, roof: 1, siding: 2, glass: 3, atlas: 4, wood: 5,
  ivory: 6, navy: 7, teal: 8, clay: 9, brass: 10, stone: 11, sand: 12,
  green: 13, mint: 14, charcoal: 15, sky: 16, peach: 17, steel: 18, butter: 19 };

function soft(material, x, y, z, w, h, d, r = 0.025) {
  return roundedBox(material, x, y, z, w, h, d, r, { seg: 1, res: 10 });
}

function tube(material, x, y, z, radius, length, axis = 'y', seg = 10) {
  return cylinder(material, x, y, z, radius, length, { axis, seg, res: 10 });
}

function taper(material, x, y, z, bottom, top, length, axis = 'y', seg = 12) {
  const p = tube(material, 0, 0, 0, bottom, length, axis, seg);
  const along = axis === 'y' ? 1 : axis === 'x' ? 0 : 2;
  for (let i = 0; i < p.positions.length; i += 3) {
    const t = (p.positions[i + along] + length / 2) / length;
    const factor = (bottom + t * (top - bottom)) / bottom;
    for (let k = 0; k < 3; k++) if (k !== along) p.positions[i + k] *= factor;
    if (Math.abs(p.normals[i + along]) < 0.5) {
      p.normals[i + along] = (bottom - top) / length;
      const n = Math.hypot(...p.normals.slice(i, i + 3));
      for (let k = 0; k < 3; k++) p.normals[i + k] /= n;
    }
  }
  return transform(p, { move: [x, y, z] });
}

// One 512 px signboard drawing also carries the smaller printed details.
function atlas(region, x, y, z, w, h, facing = '+z') {
  const p = decal(M.atlas, x, y, z, w, h, facing);
  const [left, top, width, height] = region;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (left + p.uvs[i] * width) / 512;
    p.uvs[i + 1] = (top + p.uvs[i + 1] * height) / 512;
  }
  return p;
}

function windowAt(x, y, z, w, h, facing = '+z', room = true, shutters = true) {
  const start = allParts().length;
  box(M.navy, 0, 0, 0, w + 0.15, h + 0.15, 0.075);
  decal(M.glass, 0, 0, 0.041, w, h, '+z');
  if (room) atlas([0, 132, 250, 244], 0, -0.015, 0.043, w - 0.10, h - 0.08);
  for (const sx of [-1, 1]) box(M.ivory, sx * (w / 2 + 0.015), 0, 0.068, 0.065, h + 0.16, 0.08);
  for (const sy of [-1, 1]) box(M.ivory, 0, sy * (h / 2 + 0.035), 0.068, w + 0.13, 0.07, 0.08);
  box(M.ivory, 0, 0, 0.081, 0.045, h, 0.05);
  box(M.ivory, 0, -0.11, 0.081, w, 0.045, 0.05);
  box(M.stone, 0, -h / 2 - 0.11, 0.08, w + 0.25, 0.10, 0.24);
  if (shutters) for (const sx of [-1, 1]) {
    box(M.teal, sx * (w / 2 + 0.15), 0, 0.028, 0.17, h + 0.07, 0.055);
    for (let j = 0; j < 4; j++) box(M.mint, sx * (w / 2 + 0.15), -h * 0.32 + j * h * 0.21, 0.060, 0.13, 0.025, 0.018);
  }
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const part of allParts().slice(start)) transform(part, { rotY, move: [x, y, z] });
}

function plant(x, z, height = 0.6, floor = 0.22) {
  const r = height * 0.23;
  taper(M.clay, x, floor + height * 0.22, z, r * 0.78, r, height * 0.44, 'y', 8);
  tube(M.sand, x, floor + height * 0.44, z, r * 1.08, 0.05, 'y', 8);
  box(M.charcoal, x, floor + height * 0.46, z, r * 1.35, 0.025, r * 1.35);
  tube(M.green, x, floor + height * 0.68, z, 0.022, height * 0.48, 'y', 6);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5 + 0.4;
    const p = box(i % 2 ? M.mint : M.green, x + Math.cos(a) * r * 0.45,
      floor + height * (0.62 + 0.075 * i), z + Math.sin(a) * r * 0.45, r * 1.45, 0.07, r * 0.7);
    transform(p, { rotY: -a * 180 / Math.PI, rotZ: i % 2 ? 20 : -20,
      about: [x + Math.cos(a) * r * 0.45, floor + height * (0.62 + 0.075 * i), z + Math.sin(a) * r * 0.45] });
  }
}

function flowerBox(x, y, z) {
  const start = allParts().length;
  box(M.wood, 0, 0, 0.13, 0.94, 0.19, 0.24);
  box(M.charcoal, 0, 0.10, 0.13, 0.80, 0.025, 0.16);
  box(M.sand, 0, 0.09, 0.255, 1.00, 0.045, 0.035);
  for (const s of [-1, 1]) box(M.navy, s * 0.32, -0.15, 0.09, 0.04, 0.20, 0.16);
  for (let i = 0; i < 3; i++) {
    const px = (i - 1) * 0.27, py = 0.25 + (i % 2) * 0.045;
    box(M.green, px, 0.18, 0.13, 0.025, 0.18, 0.025);
    const leaf = box(M.green, px + 0.035, 0.18, 0.13, 0.17, 0.04, 0.12);
    transform(leaf, { rotZ: 18 * (i % 2 ? -1 : 1), about: [px + 0.035, 0.18, 0.13] });
    tube(i === 1 ? M.butter : M.peach, px, py, 0.13, 0.075, 0.065, 'y', 8);
  }
  for (const part of allParts().slice(start)) transform(part, { rotY: -90, move: [x, y, z] });
}

function signDrawing() {
  const c = ink;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <rect width="512" height="512" fill="${c.ivory}"/>
    <rect x="4" y="4" width="504" height="120" rx="15" fill="${c.navy}"/>
    <rect x="10" y="10" width="492" height="108" rx="11" fill="none" stroke="${c.sand}" stroke-width="2"/>
    <g fill="${c.ivory}" font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <text x="285" y="54" font-size="42">등대지기 코티지</text>
      <text x="285" y="99" font-size="34" fill="${c.butter}">안개 신호소</text>
    </g>
    <path d="M40 93h43L73 49H51z" fill="${c.ivory}"/>
    <path d="M48 65h28l3 12H45z" fill="${c.clay}"/>
    <path d="M48 47h29l-5-13H54z" fill="${c.butter}"/>
    <path d="M28 101q11-9 22 0t22 0t22 0" fill="none" stroke="${c.sky}" stroke-width="4"/>
    <rect x="0" y="132" width="250" height="244" fill="${c.sky}"/>
    <rect x="7" y="142" width="236" height="226" fill="${c.navy}"/>
    <rect x="14" y="149" width="222" height="123" fill="${c.sand}"/>
    <rect x="33" y="164" width="81" height="60" rx="3" fill="${c.ivory}"/>
    <path d="M44 206l21-18 13 9 24-23M46 213l20-16 15 10 19-12" fill="none" stroke="${c.teal}" stroke-width="3"/>
    <rect x="145" y="158" width="57" height="68" fill="${c.clay}"/>
    <rect x="151" y="166" width="45" height="52" fill="${c.cream}"/>
    <circle cx="174" cy="191" r="17" fill="${c.sky}"/>
    <path d="M174 174v34m-17-17h34" stroke="${c.navy}" stroke-width="2"/>
    <path d="M15 253h221v13H15zM17 313h218v12H17z" fill="${c.clay}"/>
    <g fill="${c.teal}"><rect x="29" y="281" width="21" height="31"/><rect x="56" y="277" width="12" height="35"/></g>
    <g fill="${c.butter}"><rect x="72" y="282" width="17" height="30"/><rect x="96" y="286" width="13" height="26"/></g>
    <rect x="141" y="283" width="61" height="27" rx="4" fill="${c.steel}"/>
    <circle cx="156" cy="296" r="8" fill="${c.charcoal}"/><path d="M173 290h22m-22 6h22m-22 6h22" stroke="${c.navy}" stroke-width="3"/>
    <path d="M14 150h21l-3 108-18 37zm199 0h22v147l-17-36z" fill="${c.ivory}"/>
    <path d="M39 150h17L26 366H14zM183 150h9L65 366H55z" fill="${c.white}" opacity=".22"/>
    <rect x="260" y="136" width="114" height="178" rx="4" fill="${c.ivory}" stroke="${c.sand}" stroke-width="5"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${c.navy}">
      <text x="317" y="164" font-size="19">해안 관측</text><text x="317" y="190" font-size="15">안개 주의</text>
      <text x="317" y="289" font-size="13">해무 관측 일지</text>
    </g>
    <path d="M273 245l20-18 13 5 13-18 15 8 27-19v57h-88z" fill="${c.sky}"/>
    <path d="M277 201h79m-79 61h79" stroke="${c.teal}" stroke-width="3"/>
    <rect x="386" y="136" width="120" height="52" rx="6" fill="${c.teal}"/>
    <text x="446" y="172" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="33" fill="${c.ivory}">12-3</text>
    <rect x="386" y="196" width="120" height="120" rx="7" fill="${c.steel}"/>
    <circle cx="446" cy="256" r="48" fill="${c.navy}"/>
    <g stroke="${c.steel}" fill="none"><circle cx="446" cy="256" r="39" stroke-width="3"/>
      <circle cx="446" cy="256" r="29" stroke-width="3"/><circle cx="446" cy="256" r="18" stroke-width="3"/>
      <path d="M399 256h94m-47-47v94m-33-80 66 66m-66 0 66-66" stroke-width="3"/></g>
    <circle cx="446" cy="256" r="9" fill="${c.steel}"/>
    <rect x="260" y="330" width="246" height="44" rx="5" fill="${c.teal}"/>
    <text x="383" y="360" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="${c.ivory}">해양 안전 · 관측소</text>
  </svg>`, 512, 512);
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const doorX = row.entrance?.x ?? 0, front = row.entrance?.z ?? D / 2;
  // The perimeter slab retains the exact original footprint and floor level.
  box(M.stone, 0, 0.065, 0, W, 0.13, D);
  soft(M.sand, 0, 0.165, 0, W - 0.13, 0.07, D - 0.13, 0.025);
  box(M.ivory, 0, 0.21, 0, W - 0.26, 0.04, D - 0.25);
  const cx = -0.43, wallFront = 1.91, wallBack = -1.85;
  box(M.wall, cx, 1.58, 0.03, 3.34, 2.70, 3.76, { uv: 2, res: 0.85 });
  box(M.stone, cx, 0.40, 0.03, 3.42, 0.34, 3.84);
  box(M.ivory, cx, 0.60, 0.03, 3.43, 0.07, 3.84);
  for (const x of [-2.10, 1.24]) for (const z of [wallBack, wallFront]) {
    box(M.ivory, x, 1.76, z, 0.11, 2.34, 0.11);
  }
  // Front-facing gable and a softly weathered coral-tile roof.
  prism(M.roof, M.siding, cx, 2.96, 0.03, 3.82, 4.14, 0.79,
    { ridge: 'z', slab: 0.095, uv: 1.5, res: 0.85 });
  box(M.clay, cx, 3.775, 0.03, 0.15, 0.11, 4.17);
  for (const end of [-2.04, 2.10]) for (const s of [-1, 1]) {
    const p = box(M.ivory, cx + s * 0.955, 3.355, end, 2.067, 0.085, 0.105);
    transform(p, { rotZ: -s * 22.47, about: [cx + s * 0.955, 3.355, end] });
  }
  for (const x of [-2.34, 1.48]) box(M.navy, x, 2.95, 0.03, 0.12, 0.13, 4.15);
  for (const x of [-2.22, 1.36]) {
    tube(M.teal, x, 1.62, -1.92, 0.047, 2.57, 'y', 8);
    tube(M.teal, x, 2.91, -1.95, 0.047, 0.19, 'z', 8);
    tube(M.teal, x, 0.36, -1.98, 0.047, 0.22, 'z', 8);
    for (const y of [0.76, 2.28]) box(M.navy, x, y, -1.89, 0.13, 0.055, 0.10);
  }
  // Centred entrance, with the portal ending at the catalog's +z boundary.
  soft(M.stone, doorX, 0.285, front - 0.26, 1.30, 0.11, 0.52);
  box(M.sand, doorX, 0.37, front - 0.16, 1.04, 0.10, 0.32);
  box(M.navy, doorX, 1.39, front - 0.23, 1.02, 2.08, 0.12);
  box(M.clay, doorX, 1.37, front - 0.065, 0.82, 1.94, 0.08);
  for (const sx of [-1, 1]) box(M.ivory, doorX + sx * 0.47, 1.40, front - 0.095, 0.09, 2.11, 0.19);
  box(M.ivory, doorX, 2.45, front - 0.095, 1.04, 0.10, 0.19);
  tube(M.brass, doorX, 1.80, front - 0.013, 0.18, 0.024, 'z', 16);
  tube(M.sky, doorX, 1.80, front - 0.004, 0.135, 0.008, 'z', 16);
  box(M.ivory, doorX, 1.80, front - 0.005, 0.025, 0.25, 0.01);
  box(M.ivory, doorX, 1.80, front - 0.005, 0.25, 0.025, 0.01);
  box(M.brass, doorX + 0.28, 1.21, front - 0.022, 0.035, 0.26, 0.044);
  for (const y of [0.74, 1.05]) box(M.sand, doorX, y, front - 0.018, 0.61, 0.035, 0.02);
  box(M.teal, doorX, 2.49, front - 0.23, 1.25, 0.09, 0.46);
  for (const sx of [-1, 1]) {
    const p = box(M.brass, doorX + sx * 0.49, 2.32, front - 0.20, 0.035, 0.27, 0.035);
    transform(p, { rotX: -38, about: [doorX + sx * 0.49, 2.32, front - 0.20] });
  }
  // The large board remains legible from the same 12 m town camera.
  soft(M.wood, cx, 2.83, 2.16, 2.92, 0.60, 0.12);
  atlas([0, 0, 512, 128], cx, 2.83, 2.222, 2.83, 0.54);
  for (const x of [cx - 1.33, cx + 1.33]) tube(M.brass, x, 2.83, 2.229, 0.018, 0.015, 'z', 6);
  windowAt(-1.33, 1.74, wallFront + 0.012, 0.66, 1.00);
  windowAt(0.88, 1.72, wallFront + 0.012, 0.34, 0.88, '+z', false, false);
  windowAt(-2.112, 1.75, -0.73, 0.82, 1.06, '-x');
  windowAt(-2.112, 1.75, 0.83, 0.82, 1.06, '-x');
  flowerBox(-2.112, 1.015, 0.83);
  windowAt(cx, 1.78, wallBack - 0.01, 1.24, 1.04, '-z');
  windowAt(1.252, 1.77, -0.57, 0.80, 0.96, '+x', true, false);
  // Front lamp, observation log, house number and letterbox.
  box(M.navy, 0.66, 2.32, 1.985, 0.12, 0.21, 0.15);
  soft(M.butter, 0.66, 2.31, 2.063, 0.105, 0.13, 0.08, 0.012);
  box(M.navy, 0.66, 2.41, 2.045, 0.21, 0.055, 0.20);
  atlas([386, 136, 120, 52], 0.88, 1.04, 1.927, 0.40, 0.18);
  soft(M.teal, -0.69, 1.02, 2.015, 0.25, 0.34, 0.15, 0.025);
  box(M.navy, -0.69, 1.105, 2.097, 0.18, 0.025, 0.008);
  box(M.brass, -0.69, 0.95, 2.098, 0.10, 0.028, 0.01);
  box(M.wood, -1.36, 0.93, 1.999, 0.57, 0.54, 0.09);
  atlas([256, 132, 122, 186], -1.36, 0.93, 2.047, 0.49, 0.48);
  plant(-1.91, 1.94, 0.63);
  plant(0.92, 2.03, 0.49);
  // Roof saddle is embedded into the pitches: neither beacon nor horn box floats.
  box(M.navy, -0.29, 3.54, -0.20, 1.81, 0.65, 1.46);
  soft(M.ivory, -0.29, 3.905, -0.20, 1.91, 0.09, 1.56);
  const bx = -0.83, bz = -0.23;
  for (let i = 0; i < 3; i++) {
    const a = i / 3, b = (i + 1) / 3;
    taper(i % 2 ? M.ivory : M.clay, bx, 3.95 + (i + 0.5) / 3, bz,
      0.43 - a * 0.11, 0.43 - b * 0.11, 1 / 3);
  }
  tube(M.navy, bx, 4.99, bz, 0.48, 0.09, 'y', 16);
  tube(M.glass, bx, 5.34, bz, 0.33, 0.59, 'y', 16);
  tube(M.brass, bx, 5.10, bz, 0.13, 0.08, 'y', 10);
  tube(M.butter, bx, 5.33, bz, 0.10, 0.34, 'y', 10);
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    box(M.ivory, bx + Math.cos(angle) * 0.326, 5.34, bz + Math.sin(angle) * 0.326, 0.035, 0.60, 0.035);
  }
  tube(M.navy, bx, 5.65, bz, 0.36, 0.07, 'y', 16);
  cylinder(M.clay, bx, H - 0.12, bz, 0.43, 0.24, { seg: 16, bevel: 0.10, res: 10 });
  // Fog signal chimney with two flared brass trumpets, facing the entrance.
  box(M.wall, 0.37, 4.30, -0.19, 0.69, 0.72, 0.73);
  box(M.clay, 0.37, 4.69, -0.19, 0.79, 0.08, 0.82);
  for (const x of [0.17, 0.58]) {
    box(M.navy, x, 4.79, -0.13, 0.10, 0.15, 0.23);
    taper(M.brass, x, 4.91, -0.04, 0.075, 0.16, 0.64, 'z', 10);
    tube(M.brass, x, 4.91, 0.295, 0.17, 0.04, 'z', 10);
    tube(M.navy, x, 4.91, 0.319, 0.126, 0.009, 'z', 10);
  }
  // A flashed, capped exhaust for the keeper's room on the rear roof pitch.
  const flashing = box(M.navy, 0.65, 3.32, -1.27, 0.38, 0.035, 0.38);
  transform(flashing, { rotZ: -22.47, about: [0.65, 3.32, -1.27] });
  tube(M.steel, 0.65, 3.48, -1.27, 0.085, 0.39, 'y', 10);
  tube(M.navy, 0.65, 3.68, -1.27, 0.12, 0.035, 'y', 10);
  taper(M.steel, 0.65, 3.73, -1.27, 0.17, 0.08, 0.065, 'y', 10);
  // The original blue display bed, navigation buoy and grey sea rock.
  soft(M.teal, 1.88, 0.29, 0.00, 0.99, 0.12, 3.57, 0.035);
  box(M.sky, 1.88, 0.357, 0.00, 0.86, 0.025, 3.41);
  for (const z of [-1.22, -0.93, 0.01, 0.34, 1.43]) box(M.ivory, 1.92, 0.374, z, 0.34, 0.012, 0.022);
  const ux = 1.88, uz = 1.00;
  taper(M.clay, ux, 0.55, uz, 0.33, 0.29, 0.35, 'y', 10);
  taper(M.ivory, ux, 0.76, uz, 0.29, 0.235, 0.10, 'y', 10);
  taper(M.clay, ux, 1.15, uz, 0.235, 0.08, 0.68, 'y', 10);
  tube(M.brass, ux, 1.58, uz, 0.09, 0.18, 'y', 10);
  tube(M.clay, ux, 1.70, uz, 0.065, 0.07, 'y', 8);
  taper(M.stone, 1.88, 0.77, -1.03, 0.34, 0.19, 0.79, 'y', 5);
  taper(M.ivory, 1.88, 1.19, -1.03, 0.19, 0.14, 0.07, 'y', 5);
  for (const z of [-1.50, 0, 1.50]) {
    tube(M.wood, 2.38, 0.46, z, 0.044, 0.46, 'y', 8);
    tube(M.brass, 2.38, 0.70, z, 0.052, 0.04, 'y', 8);
  }
  tube(M.sand, 2.38, 0.63, 0, 0.021, 3.0, 'z', 8);
  for (const x of [1.56, 2.20]) box(M.navy, x, 0.46, 1.73, 0.035, 0.46, 0.035);
  box(M.wood, 1.88, 0.65, 1.73, 0.82, 0.20, 0.06);
  atlas([260, 330, 246, 44], 1.88, 0.65, 1.762, 0.77, 0.15);
  // Quiet rear service area: AC bracket, drainage, bench and sorting bin.
  for (const x of [0.52, 1.00]) box(M.navy, x, 0.76, -2.01, 0.055, 0.32, 0.28);
  soft(M.ivory, 0.76, 1.02, -2.015, 0.71, 0.49, 0.30);
  atlas([386, 196, 120, 120], 0.76, 1.02, -2.168, 0.39, 0.39, '-z');
  tube(M.ivory, 1.14, 1.29, -1.95, 0.032, 0.63, 'y', 8);
  box(M.navy, -1.25, 0.50, -2.03, 0.06, 0.55, 0.28);
  box(M.navy, -0.44, 0.50, -2.03, 0.06, 0.55, 0.28);
  for (let i = 0; i < 3; i++) box(M.wood, -0.845, 0.72, -1.93 - i * 0.095, 1.09, 0.06, 0.08);
  for (const y of [0.95, 1.10]) box(M.wood, -0.845, y, -1.90, 1.09, 0.10, 0.05);
  for (const x of [-1.25, -0.44]) box(M.navy, x, 0.95, -1.89, 0.045, 0.38, 0.045);
  soft(M.teal, -1.90, 0.58, -1.98, 0.34, 0.69, 0.34);
  box(M.navy, -1.90, 0.94, -1.98, 0.38, 0.06, 0.38);
  box(M.ivory, -1.90, 0.70, -2.154, 0.17, 0.14, 0.012);
  // A side-wall rescue ring has a real recessed-looking centre and four bands.
  tube(M.ivory, 1.34, 1.79, 0.88, 0.29, 0.095, 'x', 16);
  tube(M.teal, 1.392, 1.79, 0.88, 0.16, 0.012, 'x', 16);
  for (const s of [-1, 1]) {
    box(M.clay, 1.399, 1.79 + s * 0.225, 0.88, 0.018, 0.12, 0.12);
    box(M.clay, 1.399, 1.79, 0.88 + s * 0.225, 0.018, 0.12, 0.12);
  }
  return {
    materials: [
      { name: 'Warm coastal plaster', texture: 0 }, { name: 'Weathered coral roof tiles', texture: 1 },
      { name: 'Ivory gable siding', texture: 2 }, { name: 'Opaque reflected window glass', texture: 3 },
      { name: 'Korean sign and illustrated interior atlas', texture: 4 }, { name: 'Oak joinery', texture: 5 },
      ...['ivory', 'navy', 'teal', 'clay', 'brass', 'warmGrey', 'sand', 'sage', 'mint', 'charcoal', 'sky', 'peach', 'steel', 'butter']
        .map(name => ({ name, color: rgba(PALETTE[name]) })),
    ],
    textures: [
      await plasterTexture(PALETTE.cream, { size: 256 }),
      await roofTexture(PALETTE.clay, { size: 256, rows: 7 }),
      await sidingTexture(PALETTE.ivory, { size: 128, boards: 6 }),
      await glassTexture({ size: 128, tint: PALETTE.sky }),
      await signDrawing(), await woodTexture('oak', { size: 128 }),
    ],
    bake: { rays: 48, far: 0.85, strength: 0.42 },
  };
}

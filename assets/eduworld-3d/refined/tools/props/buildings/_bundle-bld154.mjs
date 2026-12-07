// Aviation service buildings: the original one-storey parapet block, paired roof units,
// central aviation sign, and (B) the low hipped service wing retain their source dimensions.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture, tileTexture } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const M = {
  wall: 0, trim: 1, accent: 2, roof: 3, stone: 4, door: 5, brass: 6,
  glass: 7, inside: 8, metal: 9, dark: 10, wood: 11, leaf: 12,
  pot: 13, light: 14, signs: 15, utility: 16, food: 17, backDoor: 18,
};

const FACES = {
  '+z': { n: [0, 0, 1], r: [1, 0, 0] }, '-z': { n: [0, 0, -1], r: [-1, 0, 0] },
  '+x': { n: [1, 0, 0], r: [0, 0, -1] }, '-x': { n: [-1, 0, 0], r: [0, 0, 1] },
};

// All facade components use metres along a wall and an explicit outward offset.
// Panes, labels, rails and their backing faces therefore never share a plane.
function facade(origin, facing) {
  const { n, r } = FACES[facing];
  const at = (u, y, out) => [origin[0] + r[0] * u + n[0] * out, y, origin[2] + r[2] * u + n[2] * out];
  return {
    facing, at,
    box(mat, u, y, out, w, h, d) {
      const c = at(u, y, out);
      return box(mat, ...c, n[0] ? d : w, h, n[0] ? w : d);
    },
    label(mat, u, y, out, w, h, region, columns = 2, rows = 4) {
      const p = decal(mat, ...at(u, y, out), w, h, facing);
      if (region !== undefined) for (let i = 0; i < p.uvs.length; i += 2) {
        p.uvs[i] = (p.uvs[i] + region % columns) / columns;
        p.uvs[i + 1] = (p.uvs[i + 1] + Math.floor(region / columns)) / rows;
      }
      return p;
    },
  };
}

let texturesPromise;
function sharedTextures() {
  return texturesPromise ||= (async () => {
    const signRows = [
      { name: '항공 기내식 조리동', sub: '기내식 조리 · 위생관리', bg: hex(P.teal.map(v => v * 0.48)), accent: hex(P.mint) },
      { name: '항공 기내식 조리동', sub: '기내식 조리 · 냉장지원', bg: hex(P.teal.map(v => v * 0.40)), accent: hex(P.peach) },
      { name: '공항 운항지원센터', sub: '운항 정보 · 지상 지원', bg: hex(P.navy.map(v => v * 0.56)), accent: hex(P.sky) },
      { name: '공항 운항지원센터', sub: '통합 운항 · 지상 지원', bg: hex(P.navy.map(v => v * 0.48)), accent: hex(P.mint) },
    ];
    const signSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
      ${signRows.map((s, i) => `<g transform="translate(0 ${128 * i})">
        <rect width="512" height="128" rx="5" fill="${s.bg}"/>
        <rect x="7" y="7" width="498" height="114" rx="3" fill="none" stroke="${s.accent}" stroke-width="3"/>
        <path d="M31 80 L31 65 L53 54 L55 25 L64 25 L67 54 L89 65 L89 80 L65 74 L65 93 L75 99 L75 105 L59 101 L44 105 L44 99 L54 93 L54 74 Z" fill="${hex(P.cream)}"/>
        <text x="291" y="58" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="39" font-weight="bold" fill="${hex(P.ivory)}">${s.name}</text>
        <text x="291" y="94" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="${s.accent}">${s.sub}</text>
      </g>`).join('')}</svg>`;
    const labels = [
      ['12-3', '항공로'], ['12-5', '항공로'], ['직원전용', 'STAFF ONLY'], ['위생관리', 'CLEAN ZONE'],
      ['냉장보관', 'COLD STORE'], ['운항지원', 'OPERATIONS'], ['재활용', 'RECYCLE'], ['운항상황', 'FLIGHT STATUS'],
    ];
    const utilitySvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      ${labels.map((s, i) => `<g transform="translate(${(i % 2) * 128} ${Math.floor(i / 2) * 64})">
        <rect width="128" height="64" fill="${i === 7 ? '#253e47' : hex(P.cream)}"/>
        <rect x="3" y="3" width="122" height="58" rx="3" fill="none" stroke="${hex(P.teal)}" stroke-width="2"/>
        <text x="64" y="29" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i < 2 ? 25 : 20}" font-weight="bold" fill="${i === 7 ? hex(P.mint) : '#345750'}">${s[0]}</text>
        <text x="64" y="49" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="11" fill="${i === 7 ? hex(P.butter) : '#65796f'}">${s[1]}</text>
        ${i === 7 ? '<path d="M12 55H116 M35 35V55 M78 35V55" stroke="#a9cbb8" stroke-width="1"/>' : ''}
      </g>`).join('')}</svg>`;
    return [
      await drawing(signSvg, 512, 512),
      await drawing(utilitySvg, 256, 256),
      await woodTexture('oak', { size: 128, marks: false }),
      await tileTexture(P.sand, { count: 5, size: 128, grout: P.cream }),
    ];
  })();
}

function materials(kind, expanded) {
  const catering = kind === 'catering';
  const wall = catering ? (expanded ? P.peach : P.butter) : (expanded ? P.mint : P.butter);
  const accent = catering ? (expanded ? P.teal : P.mint) : (expanded ? P.teal : P.sky);
  return [
    { name: 'Flat saturated render', color: rgb(wall) },
    { name: 'Cream reveals and coping', color: rgb(P.butter) },
    { name: 'Painted aviation trim', color: rgb(accent, 0.75) },
    { name: 'Original flat slate roof', color: rgb(catering ? mix(P.navy, P.teal, 0.25) : P.navy, 0.50) },
    { name: 'Tiled foundation and entrance steps', texture: 3, color: rgb(P.sand, 0.75) },
    { name: 'Entrance dark teal', color: rgb(catering ? P.teal : mix(P.teal, P.navy, 0.45), 0.32) },
    { name: 'Brass hardware', color: rgb(P.brass, 0.65) },
    { name: 'Clean inspection glass', color: [...P.sky.map(v => v / 255), 0.26], alpha: 'blend' },
    { name: 'Window room lining', color: rgb(P.cream) },
    { name: 'Matte grey equipment', color: rgb(P.steel, 0.54) },
    { name: 'Vent recess and chair upholstery', color: rgb(P.charcoal, 0.43) },
    { name: 'Oak bench slats', texture: 2 },
    { name: 'Evergreen leaves', color: rgb(P.sage, 0.43) },
    { name: 'Terracotta planters', color: rgb(P.clay, 0.80) },
    { name: 'Warm door lights', color: rgb(P.butter) },
    { name: 'Shared Korean aviation signs', texture: 0 },
    { name: 'Shared number plates and service labels', texture: 1 },
    { name: 'Meal tray produce and flight markers', color: rgb(catering ? P.peach : P.mint, 0.78) },
    { name: 'Service door dark teal', color: rgb(catering ? P.teal : P.navy, 0.32) },
  ];
}

function windowBay(face, u, y, w, h, kind, detailed = false) {
  // A thin glazed inspection bay; solid equipment sits between its wall liner and its single clean pane.
  face.box(M.inside, u, y, 0.012, w, h, 0.024);
  const edge = 0.055, outer = 0.085;
  for (const sx of [-1, 1]) face.box(M.trim, u + sx * (w / 2 + edge / 2), y, 0.060, edge, h + edge * 2, outer);
  for (const sy of [-1, 1]) face.box(M.trim, u, y + sy * (h / 2 + edge / 2), 0.060, w, edge, outer);
  face.box(M.accent, u, y, 0.097, 0.035, h, 0.030);
  face.box(M.trim, u, y - h / 2 - 0.055, 0.080, w + 0.18, 0.070, 0.16);
  if (kind === 'catering') {
    for (const sy of [-0.22, 0.12]) {
      const shelfY = y + h * sy;
      face.box(M.metal, u, shelfY, 0.045, w - 0.09, 0.025, 0.05);
      for (let i = 0; i < (detailed ? 4 : 3); i++) {
        const x = u - w * 0.33 + i * w * 0.66 / ((detailed ? 4 : 3) - 1);
        face.box(M.metal, x, shelfY + 0.04, 0.045, w * 0.16, 0.045, 0.043);
        face.box(i % 2 ? M.leaf : M.food, x, shelfY + 0.08, 0.047, w * 0.12, 0.055, 0.045);
      }
    }
    face.box(M.accent, u - w * 0.36, y, 0.040, 0.025, h - 0.08, 0.035);
    face.box(M.accent, u + w * 0.36, y, 0.040, 0.025, h - 0.08, 0.035);
  } else {
    face.box(M.wood, u, y - h * 0.24, 0.046, w - 0.10, 0.045, 0.065);
    for (const sx of detailed ? [-1, 1] : [0]) {
      const x = u + sx * w * 0.23;
      face.box(M.dark, x, y + h * 0.03, 0.038, w * (detailed ? 0.34 : 0.60), h * 0.38, 0.025);
      face.label(M.utility, x, y + h * 0.03, 0.054, w * (detailed ? 0.29 : 0.54), h * 0.31, 7);
      face.box(M.metal, x, y - h * 0.18, 0.042, 0.025, h * 0.12, 0.030);
    }
    face.box(M.food, u + w * 0.30, y - h * 0.10, 0.043, 0.055, 0.10, 0.035);
  }
  face.label(M.glass, u, y, 0.078, w, h);
}

function awning(face, u, y, w) {
  const d = 0.20, angle = 12, strips = 7;
  for (let i = 0; i < strips; i++) {
    const centre = face.at(u - w / 2 + w / strips * (i + 0.5), y, d / 2);
    const panel = box(i % 2 ? M.trim : M.accent, 0, 0, 0, w / strips, 0.035, d);
    transform(panel, { rotX: angle });
    if (face.facing === '-z') transform(panel, { rotY: 180 });
    if (face.facing === '+x') transform(panel, { rotY: 90 });
    if (face.facing === '-x') transform(panel, { rotY: -90 });
    transform(panel, { move: centre });
  }
  face.box(M.accent, u, y - 0.040, d - 0.01, w, 0.065, 0.035);
  for (const sx of [-1, 1]) face.box(M.metal, u + sx * (w / 2 - 0.07), y - 0.085, 0.060, 0.025, 0.14, 0.12);
}

function door(face, u, back = false) {
  const material = back ? M.backDoor : M.door;
  const leafH = 1.40, bottom = 0.18;
  face.box(material, u, bottom + leafH / 2, 0.110, 0.72, leafH, 0.060);
  for (const sx of [-1, 1]) face.box(M.trim, u + sx * 0.40, 0.94, 0.070, 0.080, 1.52, 0.11);
  face.box(M.trim, u, 1.66, 0.070, 0.88, 0.080, 0.11);
  face.box(M.metal, u, 0.17, 0.110, 0.78, 0.020, 0.080);
  for (const sx of [-1, 0, 1]) face.box(M.brass, u + sx * 0.216, 0.88, 0.146, 0.018, 1.20, 0.012);
  face.box(M.brass, u + 0.22, 0.88, 0.165, 0.045, 0.18, 0.05);
  face.box(M.brass, u, 0.96, 0.168, 0.54, 0.026, 0.03);
  if (back) {
    face.box(M.stone, u, 0.040, 0.150, 0.90, 0.080, 0.20);
    face.box(M.stone, u, 0.115, 0.080, 0.82, 0.070, 0.15);
    face.box(M.trim, u, 1.34, 0.145, 0.52, 0.22, 0.010);
    face.label(M.utility, u, 1.34, 0.153, 0.50, 0.20, 2);
  }
}

function plant(x, z, large = false) {
  const r = large ? 0.15 : 0.115, h = large ? 0.30 : 0.24;
  cylinder(M.pot, x, h / 2, z, r, h, { seg: 8, res: 1 });
  cylinder(M.trim, x, h - 0.018, z, r + 0.012, 0.045, { seg: 8, res: 1 });
  cylinder(M.dark, x, h + 0.002, z, r * 0.82, 0.015, { seg: 8, res: 1 });
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5;
    const p = box(M.leaf, x + Math.cos(a) * r * 0.40, h + 0.13, z + Math.sin(a) * r * 0.40, 0.085, 0.25, 0.055);
    transform(p, { rotZ: 20, rotY: i * 72, about: [x, h, z] });
  }
}

function bench(x, z, w = 1.00) {
  for (const sx of [-1, 1]) {
    box(M.metal, x + sx * w * 0.36, 0.22, z, 0.045, 0.44, 0.24);
    box(M.metal, x + sx * w * 0.36, 0.57, z - 0.10, 0.040, 0.30, 0.035);
  }
  for (const dz of [-0.09, 0, 0.09]) roundedBox(M.wood, x, 0.46, z + dz, w, 0.045, 0.075, 0.008, { seg: 1, res: 2 });
  for (const y of [0.60, 0.71]) roundedBox(M.wood, x, y, z - 0.12, w, 0.080, 0.035, 0.006, { seg: 1, res: 2 });
}

function mealCart(x, z, insulated) {
  const w = insulated ? 0.60 : 0.53, d = 0.23;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cylinder(M.dark, x + sx * (w / 2 - 0.055), 0.045, z + sz * (d / 2 - 0.025), 0.045, 0.035, { axis: 'x', seg: 8, res: 1 });
    box(M.metal, x + sx * (w / 2 - 0.055), 0.091, z + sz * (d / 2 - 0.025), 0.025, 0.07, 0.030);
    if (!insulated) box(M.metal, x + sx * (w / 2 - 0.018), 0.37, z + sz * (d / 2 - 0.018), 0.025, 0.51, 0.025);
  }
  if (insulated) {
    box(M.inside, x, 0.36, z, w, 0.48, d);
    box(M.accent, x, 0.36, z + d / 2 + 0.006, w - 0.05, 0.42, 0.012);
    box(M.metal, x, 0.36, z + d / 2 + 0.015, 0.018, 0.42, 0.012);
    for (const sx of [-1, 1]) box(M.brass, x + sx * 0.065, 0.40, z + d / 2 + 0.028, 0.025, 0.12, 0.020);
    box(M.metal, x, 0.615, z, w + 0.035, 0.030, d + 0.025);
    const face = facade([x, 0, z + d / 2 + 0.012], '+z');
    face.box(M.trim, 0, 0.24, 0.005, 0.42, 0.14, 0.010);
    face.label(M.utility, 0, 0.24, 0.014, 0.40, 0.12, 4);
    box(M.food, x, 0.66, z, 0.28, 0.06, 0.16);
  } else {
    for (const y of [0.18, 0.37, 0.56]) {
      box(M.metal, x, y, z, w + 0.025, 0.025, d + 0.025);
      for (const sx of [-1, 1]) {
        box(M.trim, x + sx * 0.13, y + 0.035, z, 0.20, 0.045, 0.16);
        box(sx > 0 ? M.leaf : M.food, x + sx * 0.13, y + 0.068, z, 0.14, 0.025, 0.11);
      }
    }
  }
  for (const sx of [-1, 1]) box(M.metal, x + sx * (w / 2 - 0.018), 0.64, z - d / 2 + 0.018, 0.025, 0.10, 0.025);
  box(M.metal, x, 0.69, z - d / 2 + 0.018, w, 0.025, 0.025);
}

function clock(face, u, y) {
  const centre = face.at(u, y, 0.018);
  cylinder(M.accent, ...centre, 0.23, 0.036, { axis: 'z', seg: 16, res: 1 });
  cylinder(M.inside, ...face.at(u, y, 0.040), 0.20, 0.008, { axis: 'z', seg: 16, res: 1 });
  for (let i = 0; i < 12; i++) {
    const p = face.box(M.dark, u, y + 0.166, 0.050, 0.015, i % 3 ? 0.030 : 0.042, 0.008);
    transform(p, { rotZ: i * 30, about: face.at(u, y, 0.050) });
  }
  const hour = face.box(M.dark, u, y + 0.049, 0.055, 0.018, 0.10, 0.008);
  transform(hour, { rotZ: -45, about: face.at(u, y, 0.055) });
  const minute = face.box(M.dark, u, y + 0.070, 0.067, 0.012, 0.14, 0.008);
  transform(minute, { rotZ: 60, about: face.at(u, y, 0.067) });
  face.box(M.brass, u, y, 0.073, 0.035, 0.035, 0.010);
}

function airConditioner(face, u, y) {
  face.box(M.inside, u, y, 0.115, 0.70, 0.44, 0.21);
  face.box(M.dark, u - 0.10, y, 0.224, 0.40, 0.34, 0.016);
  for (let i = 0; i < 5; i++) face.box(M.metal, u - 0.10, y - 0.13 + i * 0.065, 0.237, 0.38, 0.022, 0.016);
  face.box(M.accent, u + 0.23, y + 0.08, 0.226, 0.07, 0.025, 0.018);
  for (const sx of [-1, 1]) {
    face.box(M.metal, u + sx * 0.26, y - 0.255, 0.100, 0.035, 0.050, 0.20);
    face.box(M.metal, u + sx * 0.26, y - 0.16, 0.020, 0.035, 0.22, 0.040);
  }
  face.box(M.trim, u + 0.42, y - 0.22, 0.027, 0.035, 0.65, 0.045);
  face.box(M.trim, u + 0.37, y + 0.10, 0.028, 0.13, 0.035, 0.045);
}

function roofUnit(x, z, roofTop, H) {
  for (const sx of [-1, 1]) box(M.metal, x + sx * 0.31, roofTop + 0.02, z, 0.055, 0.04, 0.50);
  const bottom = roofTop + 0.04;
  box(M.trim, x, (bottom + H - 0.025) / 2, z, 0.90, H - 0.025 - bottom, 0.585);
  box(M.inside, x, H - 0.0125, z, 0.90, 0.025, 0.585);
  box(M.dark, x, (bottom + H) / 2, z + 0.298, 0.76, H - bottom - 0.10, 0.012);
  for (let i = 0; i < 4; i++) box(M.metal, x, bottom + 0.065 + i * 0.077, z + 0.309, 0.74, 0.026, 0.022);
  const f = facade([x, 0, z + 0.294], '+z');
  f.label(M.utility, 0.28, H - 0.06, 0.026, 0.15, 0.045, 3);
  box(M.metal, x, roofTop + 0.06, z - 0.38, 0.20, 0.12, 0.20);
}

function polygon(mat, points) {
  const a = points[1].map((v, k) => v - points[0][k]), b = points[2].map((v, k) => v - points[0][k]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n); n = n.map(v => v / len);
  const min = [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...points.map(p => p[k])));
  const part = {
    material: mat, positions: points.flat(), normals: points.flatMap(() => n),
    uvs: points.flatMap(p => [p[0], p[2]]), indices: points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3], box: { min, max },
  };
  allParts().push(part);
  return part;
}

function wing(L, R, back, front, kind) {
  box(M.stone, (L + R) / 2, 0.10, (back + front) / 2, R - L + 0.15, 0.16, front - back + 0.15);
  box(M.wall, (L + R) / 2, 0.93, (back + front) / 2, R - L, 1.50, front - back);
  // The source hip ridge is half the roof width, 0.70 m above its 1.68 m eave.
  const x0 = L - 0.20, x1 = R + 0.20, z0 = back - 0.20, z1 = front + 0.20;
  const zc = (z0 + z1) / 2, r0 = x0 + (x1 - x0) / 4, r1 = x1 - (x1 - x0) / 4;
  const bl = [x0, 1.68, z0], br = [x1, 1.68, z0], fl = [x0, 1.68, z1], fr = [x1, 1.68, z1];
  const rl = [r0, 2.38, zc], rr = [r1, 2.38, zc];
  polygon(M.roof, [fl, fr, rr, rl]); polygon(M.roof, [br, bl, rl, rr]);
  polygon(M.roof, [bl, fl, rl]); polygon(M.roof, [fr, br, rr]);
  for (const z of [z0, z1]) box(M.roof, (x0 + x1) / 2, 1.68, z, x1 - x0, 0.12, 0.10);
  for (const x of [x0, x1]) box(M.roof, x, 1.68, zc, 0.10, 0.12, z1 - z0);
  box(M.metal, (r0 + r1) / 2, 2.377, zc, r1 - r0, 0.012, 0.055);
  const side = facade([R, 0, zc], '+x');
  windowBay(side, 0, 1.02, 0.84, 0.60, kind, false);
  side.box(M.trim, 0, 1.48, 0.010, 0.68, 0.23, 0.020);
  side.label(M.utility, 0, 1.48, 0.024, 0.66, 0.21, kind === 'catering' ? 4 : 5);
}

export async function makeAviation(row, kind) {
  const expanded = /-b-v1$/.test(row.short || '') || /B ·/.test(row.name);
  const { w: W, d: D, h: H, entrance } = row;
  if (!entrance || entrance.nx !== 0 || entrance.nz !== 1) throw Error('This bundle expects the original +z entrances.');
  const cx = entrance.x, L = -W / 2 + 0.25, R = 2 * cx - L;
  const back = -D / 2 + 0.25, front = entrance.z - 0.14;
  const mainW = R - L, mainD = front - back, cz = (front + back) / 2;
  const roofY = H - 0.57, roofTop = roofY + 0.13;
  const f = facade([cx, 0, front], '+z'), b = facade([cx, 0, back], '-z');
  const left = facade([L, 0, cz], '-x'), right = facade([R, 0, cz], '+x');

  box(M.stone, cx, 0.10, cz, mainW + 0.15, 0.16, mainD + 0.15);
  box(M.wall, cx, (0.18 + roofY) / 2, cz, mainW, roofY - 0.18, mainD);
  box(M.roof, cx, roofY + 0.065, cz, mainW + 0.40, 0.13, mainD + 0.40);
  // Original 100 mm parapets and original overhang; caps stay inside their exact bounds.
  for (const x of [L - 0.20, R + 0.20]) {
    box(M.wall, x, roofY + 0.14, cz, 0.10, 0.28, mainD + 0.40);
    box(M.trim, x, roofY + 0.2725, cz, 0.10, 0.015, mainD + 0.40);
  }
  for (const z of [back - 0.20, front + 0.20]) {
    box(M.wall, cx, roofY + 0.14, z, mainW + 0.40, 0.28, 0.10);
    box(M.trim, cx, roofY + 0.2725, z, mainW + 0.40, 0.015, 0.10);
  }
  for (const side of [f, b]) {
    for (const x of [-mainW / 2 + 0.045, mainW / 2 - 0.045]) side.box(M.trim, x, roofY / 2 + 0.09, 0.012, 0.090, roofY - 0.18, 0.025);
    side.box(M.accent, 0, 0.32, 0.014, mainW - 0.18, 0.12, 0.028);
  }
  for (const side of [left, right]) side.box(M.accent, 0, 0.32, 0.012, mainD, 0.12, 0.024);

  door(f, 0);
  // Two correctly ordered steps; the outer tread reaches the catalog's +z bound.
  box(M.stone, cx, 0.04, D / 2 - 0.14, 0.90, 0.08, 0.28);
  box(M.stone, cx, 0.12, entrance.z + 0.01, 0.90, 0.08, 0.28);
  f.box(M.accent, 0, 1.735, 0.080, 0.94, 0.050, 0.16);
  f.box(M.accent, 0, 2.125, 0.065, 2.14, 0.75, 0.13);
  f.label(M.signs, 0, 2.125, 0.134, 2.08, 0.69, (kind === 'catering' ? 0 : 2) + (expanded ? 1 : 0), 1, 4);
  f.box(M.accent, -0.64, 1.47, 0.012, 0.32, 0.18, 0.024);
  f.box(M.accent, -0.64, 1.23, 0.012, 0.32, 0.15, 0.024);
  f.label(M.utility, -0.64, 1.47, 0.028, 0.30, 0.16, expanded ? 1 : 0);
  f.label(M.utility, -0.64, 1.23, 0.028, 0.30, 0.13, kind === 'catering' ? 3 : 5);
  // Bracket, glowing lens and shade are connected to the wall.
  f.box(M.metal, 0.64, 1.56, 0.045, 0.10, 0.18, 0.09);
  f.box(M.light, 0.64, 1.56, 0.103, 0.09, 0.13, 0.035);
  f.box(M.accent, 0.64, 1.67, 0.083, 0.17, 0.055, 0.17);

  const frontWindowU = mainW * 0.285, frontWindowW = Math.min(1.35, mainW * 0.24);
  for (const sx of [-1, 1]) {
    windowBay(f, sx * frontWindowU, 1.33, frontWindowW, 0.92, kind, true);
    awning(f, sx * frontWindowU, 1.90, frontWindowW + 0.16);
  }
  windowBay(right, -(front - cz - 0.63), 1.39, expanded ? 0.78 : 1.30, 0.84, kind, false);
  windowBay(left, mainD * 0.16, 1.90, 1.18, 0.56, kind, false);
  windowBay(b, mainW * 0.26, 1.47, 1.15, 0.76, kind, false);
  door(b, -0.55, true);
  airConditioner(left, -mainD * 0.26, 1.05);
  b.box(M.accent, mainW * 0.26, 2.13, 0.010, 0.82, 0.25, 0.020);
  b.label(M.utility, mainW * 0.26, 2.13, 0.024, 0.80, 0.23, kind === 'catering' ? 3 : 5);

  // Slender drainpipes and their wall clips; no detached ornaments.
  for (const [x, z, sign] of [[R - 0.10, front + 0.045, 1], [L + 0.12, back - 0.045, -1]]) {
    cylinder(M.accent, x, (roofY + 0.18) / 2, z, 0.030, roofY - 0.18, { seg: 8, res: 4 });
    for (const y of [0.48, 1.45, roofY - 0.15]) box(M.metal, x, y, z - sign * 0.015, 0.085, 0.025, 0.07);
    box(M.accent, x, roofY - 0.020, z - sign * 0.065, 0.060, 0.060, 0.15);
    box(M.accent, x, 0.205, z + sign * 0.03, 0.060, 0.050, 0.10);
  }
  const unitsZ = cz - mainD * 0.20;
  for (const sx of [-1, 1]) roofUnit(cx + sx * mainW * 0.30, unitsZ, roofTop, H);
  // Low connected ductwork, kept below the original two unit tops.
  box(M.metal, cx, roofTop + 0.025, unitsZ - 0.26, mainW * 0.60, 0.05, 0.10);
  cylinder(M.metal, cx, roofTop + 0.10, unitsZ - 0.26, 0.105, 0.20, { seg: 10, res: 1 });
  cylinder(M.trim, cx, roofTop + 0.205, unitsZ - 0.26, 0.14, 0.030, { seg: 10, res: 1 });

  bench(cx + frontWindowU, front + 0.25, 0.96);
  plant(cx - frontWindowU - frontWindowW / 2 - 0.22, front + 0.23, true);
  plant(cx + 0.91, front + 0.24, false);
  if (kind === 'catering') {
    mealCart(cx - frontWindowU, front + 0.275, expanded);
    f.box(M.accent, frontWindowU, 2.24, 0.012, 0.80, 0.27, 0.024);
    f.label(M.utility, frontWindowU, 2.24, 0.028, 0.75, 0.23, 3);
  } else {
    clock(f, frontWindowU, 2.25);
    if (expanded) {
      f.box(M.accent, -frontWindowU, 2.26, 0.020, 0.70, 0.35, 0.040);
      f.label(M.utility, -frontWindowU, 2.26, 0.044, 0.63, 0.29, 7);
    }
  }
  for (let i = 0; i < 2; i++) {
    const u = mainW / 2 - 0.28 - i * 0.35;
    b.box(i ? M.accent : M.metal, u, 0.235, 0.125, 0.27, 0.45, 0.22);
    b.box(M.dark, u, 0.465, 0.125, 0.29, 0.03, 0.24);
    b.label(M.utility, u, 0.30, 0.239, 0.19, 0.10, 6);
  }
  if (expanded) {
    const wingL = R - mainW * 0.30, wingR = W / 2 - 0.25;
    wing(wingL, wingR, unitsZ - mainD * 0.25, unitsZ + mainD * 0.25, kind);
  }

  return { materials: materials(kind, expanded), textures: await sharedTextures(), bake: { strength: 0.15 } };
}

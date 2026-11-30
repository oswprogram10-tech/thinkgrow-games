// 우주 천체투영관: retain the low blue hall, ivory roof, ringed dome, rocket and little globe exhibit.
// All geometry stays inside the catalog plot; the projecting entrance frame ends at z = d / 2.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, concreteTexture, paintTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c) => c.map((v) => v / 255).concat(1);
const css = (c) => `rgb(${c.join(',')})`;
const bounds = (p) => ({
  min: [0, 1, 2].map((k) => Math.min(...p.filter((_, i) => i % 3 === k))),
  max: [0, 1, 2].map((k) => Math.max(...p.filter((_, i) => i % 3 === k))),
});
function mesh(material, positions, normals, uvs, indices) {
  const p = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(p);
  return p;
}

// The shared kit has no hemisphere, tapered nose or annulus; keep these small local meshes.
function lathe(mat, x, z, profile, seg = 20) {
  const pos = [], nor = [], uv = [], idx = [];
  profile.forEach(([r, y], j) => {
    const a = profile[Math.max(0, j - 1)], b = profile[Math.min(profile.length - 1, j + 1)];
    const dr = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dr, dy) || 1;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      pos.push(x + r * c, y, z + r * s);
      nor.push(dy / len * c, -dr / len, dy / len * s);
      uv.push(i / seg * 2, j / (profile.length - 1));
    }
  });
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i, q = k + seg + 1;
    idx.push(k, q, q + 1, k, q + 1, k + 1);
  }
  return mesh(mat, pos, nor, uv, idx);
}
function ellipsoid(mat, x, y, z, r, h, seg = 10) {
  return lathe(mat, x, z, Array.from({ length: 7 }, (_, i) => {
    const t = i / 6 * Math.PI;
    return [Math.sin(t) * r, y - Math.cos(t) * h];
  }), seg);
}
function quad(mat, points) {
  const a = points[1].map((v, i) => v - points[0][i]), b = points[2].map((v, i) => v - points[0][i]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n) || 1, normal = n.map((v) => v / len);
  return mesh(mat, points.flat(), [...normal, ...normal, ...normal, ...normal], [0, 0, 1, 0, 1, 1, 0, 1], [0, 1, 2, 0, 2, 3]);
}
function orbit(mat, x, y, z, rx, rz, width, thick, tiltX, tiltZ, seg = 32) {
  for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2;
    const pt = (t, out, up) => [x + (rx + out * width / 2) * Math.cos(t), y + up * thick / 2, z + (rz + out * width / 2) * Math.sin(t)];
    const faces = [
      [pt(a, 1, 1), pt(b, 1, 1), pt(b, -1, 1), pt(a, -1, 1)],
      [pt(a, -1, -1), pt(b, -1, -1), pt(b, 1, -1), pt(a, 1, -1)],
      [pt(a, 1, -1), pt(b, 1, -1), pt(b, 1, 1), pt(a, 1, 1)],
      [pt(a, -1, 1), pt(b, -1, 1), pt(b, -1, -1), pt(a, -1, -1)],
    ];
    for (const f of faces) transform(quad(mat, f), { rotX: tiltX, rotZ: tiltZ, about: [x, y, z] });
  }
}
function between(mat, a, b, r = 0.022) {
  const d = b.map((v, i) => v - a[i]), len = Math.hypot(...d), c = a.map((v, i) => (v + b[i]) / 2);
  return transform(cylinder(mat, ...c, r, len, { seg: 8, res: 10 }), {
    rotX: Math.asin(d[2] / len) * 180 / Math.PI,
    rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI,
    about: c,
  });
}
function cell(mat, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, tw, th] = rect.map((n) => n / 256);
  p.uvs = [u, v + th, u + tw, v + th, u + tw, v, u, v];
  return p;
}

async function artwork(glass) {
  const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
  const reflectedRoom = (x, right) => `<g transform="translate(${x} 0)">
    <image href="data:${glass.mime};base64,${glass.data.toString('base64')}" width="128" height="160" preserveAspectRatio="none"/>
    <path d="M12 12H116V143H12Z" fill="${C.navy}"/>
    <path d="M12 123L116 117V143H12Z" fill="${C.warmGrey}"/>
    <path d="M17 18H111V23H17Z" fill="${C.butter}"/>
    ${right ? `<path d="M19 60Q60 26 111 60M20 85Q64 43 111 85M18 106Q70 68 111 107" fill="none" stroke="${C.sky}" stroke-width="1.3"/>
      <circle cx="40" cy="62" r="15" fill="${C.butter}"/><circle cx="89" cy="43" r="7" fill="${C.peach}"/>
      <circle cx="87" cy="94" r="12" fill="${C.mint}"/><ellipse cx="87" cy="94" rx="21" ry="5" fill="none" stroke="${C.cream}" stroke-width="3"/>
      <path d="M26 124V113H103V122" fill="${C.cream}"/><path d="M42 129V121M90 128V121" stroke="${C.charcoal}" stroke-width="4"/>` :
      `<path d="M34 120L61 73L85 120M61 73V120" fill="none" stroke="${C.cream}" stroke-width="4"/>
      <path d="M35 67L89 40L100 60L47 86Z" fill="${C.mint}" stroke="${C.ivory}" stroke-width="3"/>
      <ellipse cx="94" cy="50" rx="8" ry="11" fill="${C.sky}" transform="rotate(-25 94 50)"/>
      <path d="M19 131H111" stroke="${C.sand}" stroke-width="8"/>
      <path d="M22 127V113H29V127M32 127V108H40V127M45 127V112H52V127" stroke="${C.peach}" stroke-width="5"/>
      <circle cx="26" cy="36" r="2.2" fill="${C.butter}"/><path d="M106 87L109 92L114 93L109 96L108 101L105 96L100 94L105 92Z" fill="${C.butter}"/>`}
    <path d="M14 28L45 12H61L14 62ZM71 143L116 86V108L91 143Z" fill="${C.white}" opacity=".18"/>
    <path d="M12 13V142M116 13V142" stroke="${C.ivory}" stroke-width="5" opacity=".75"/>
  </g>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${C.ivory}"/>
    ${reflectedRoom(0, false)}${reflectedRoom(128, true)}
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="3" y="164" width="122" height="89" rx="5" fill="${C.navy}"/>
      <text x="64" y="184" fill="${C.butter}" font-size="14">오늘의 별자리</text>
      <circle cx="27" cy="204" r="2" fill="${C.white}"/><circle cx="58" cy="199" r="2" fill="${C.white}"/><circle cx="81" cy="212" r="2" fill="${C.white}"/><circle cx="106" cy="201" r="2" fill="${C.white}"/>
      <path d="M27 204L58 199L81 212L106 201" fill="none" stroke="${C.sky}" stroke-width="1.5"/>
      <text x="64" y="234" fill="${C.ivory}" font-size="13">별빛 여행 14:00</text>
      <text x="64" y="248" fill="${C.sky}" font-size="10">어린이 천체 교실</text>
      <rect x="131" y="163" width="58" height="42" rx="5" fill="${C.teal}"/>
      <text x="160" y="190" fill="${C.ivory}" font-size="19">24-1</text>
      <rect x="131" y="211" width="58" height="42" rx="4" fill="${C.cream}"/>
      <text x="160" y="239" fill="${C.navy}" font-size="22">입구</text>
      <rect x="195" y="163" width="58" height="42" rx="5" fill="${C.clay}"/>
      <text x="224" y="191" fill="${C.ivory}" font-size="25">01</text>
      <rect x="195" y="211" width="58" height="42" rx="3" fill="${C.mint}"/>
      <text x="224" y="228" fill="${C.navy}" font-size="12">별빛 교실</text>
      <text x="224" y="245" fill="${C.navy}" font-size="12">10–18시</text>
    </g>
  </svg>`, 256, 256);
}

export default async function make(row) {
  const materials = [], textures = [], M = {};
  const plain = (key, color) => { M[key] = materials.push({ name: key, color: rgb(color) }) - 1; };
  const tex = async (key, promise) => {
    textures.push(await promise);
    M[key] = materials.push({ name: key, texture: textures.length - 1 }) - 1;
  };
  const tinted = (key, source, color, base = P.ivory) => {
    M[key] = materials.push({ name: key, texture: materials[M[source]].texture, color: color.map((v, i) => v / base[i]).concat(1) }) - 1;
  };
  await tex('render', plasterTexture(P.ivory, { size: 128, seed: 117 }));
  tinted('wall', 'render', P.navy);
  tinted('cream', 'render', P.cream);
  await tex('paving', concreteTexture(P.sand, { size: 128, joint: 0.5, seed: 219 }));
  await tex('paint', paintTexture(P.ivory, { size: 128, chips: 0.997, seed: 47 }));
  for (const [key, color] of [['dome', P.navy], ['seam', P.sky], ['coral', P.clay], ['mint', P.mint], ['brass', P.brass], ['teal', P.teal]]) {
    const shade = key === 'dome' ? 0.76 : key === 'coral' ? 0.88 : 1;
    tinted(key, 'paint', color.map((v) => v * shade));
  }
  const glass = await glassTexture({ tint: P.sky, curtain: P.cream, size: 128 });
  await tex('glass', glass);
  await tex('name', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="104">
    <rect width="512" height="104" rx="11" fill="${css(P.navy)}"/>
    <rect x="4" y="4" width="504" height="96" rx="9" fill="none" stroke="${css(P.brass)}" stroke-width="3"/>
    <circle cx="43" cy="49" r="19" fill="${css(P.sky)}"/><ellipse cx="43" cy="49" rx="30" ry="9" transform="rotate(-25 43 49)" fill="none" stroke="${css(P.butter)}" stroke-width="5"/>
    <text x="288" y="57" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="44" fill="${css(P.ivory)}">우주 천체투영관</text>
    <text x="288" y="85" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="${css(P.mint)}">별을 만나는 우리 동네 과학관</text>
  </svg>`, 512, 104));
  await tex('art', artwork(glass));
  for (const [key, color] of [['steel', P.steel], ['dark', P.charcoal], ['sage', P.sage], ['butter', P.butter], ['sky', P.sky], ['oak', WOODS.oak.base], ['soil', WOODS.walnut.base]]) plain(key, color);
  const soft = { seg: 1, res: 10, uv: 1.3 };
  const cyl = (mat, x, y, z, r, h, opts = {}) => cylinder(mat, x, y, z, r, h, { seg: 10, res: 10, ...opts });

  // The original plot's low raised square and green edge, now edged in stone with jointed paving.
  roundedBox(M.paving, 0, 0.045, 0, row.w, 0.09, row.d, 0.035, soft);
  box(M.sage, 0, 0.105, 0, row.w - 0.12, 0.03, row.d - 0.12);
  roundedBox(M.paving, 0, 0.145, 0, row.w - 0.30, 0.05, row.d - 0.30, 0.025, soft);
  // A tiny flush threshold reaches the exact catalog entrance; all other furniture is set back.
  box(M.paving, 0, 0.085, row.d / 2 - 0.12, 1.47, 0.17, 0.24);
  box(M.render, 0, 0.185, row.d / 2 - 0.19, 1.31, 0.03, 0.38);
  box(M.brass, 0, 0.202, row.d / 2 - 0.025, 1.17, 0.004, 0.045);

  const front = 1.47, back = -1.87, left = -2.09, right = 1.39;
  box(M.wall, -0.35, 1.53, -0.20, 3.48, 2.72, 3.34, { res: 0.85, uv: 1.4 });
  box(M.paving, -0.35, 0.265, -0.20, 3.56, 0.19, 3.42);
  box(M.cream, -0.35, 0.51, -0.20, 3.53, 0.095, 3.39);
  for (const x of [left + 0.055, right - 0.055]) for (const z of [front - 0.055, back + 0.055]) box(M.cream, x, 1.67, z, 0.13, 2.33, 0.13);
  roundedBox(M.render, -0.35, 2.99, -0.20, 3.70, 0.22, 3.56, 0.045, soft);
  box(M.cream, -0.35, 2.83, -0.20, 3.60, 0.065, 3.46);
  box(M.paint, -0.35, 3.095, -0.20, 3.48, 0.035, 3.34);

  // Framed opaque windows: two display bays on the front, office rooms around the sides and back.
  function window(x, y, z, w, h, facing, picture) {
    const turned = facing === '+x' || facing === '-x', sign = facing.startsWith('-') ? -1 : 1;
    const items = [], add = (...args) => { const p = box(...args); items.push(p); return p; };
    add(M.cream, 0, y, 0, w + 0.12, h + 0.12, 0.10);
    add(M.dark, 0, y, 0.057, w + 0.025, h + 0.025, 0.018);
    const p = picture !== undefined ? cell(M.art, [picture * 128, 0, 128, 160], 0, y, 0.068, w, h) : decal(M.glass, 0, y, 0.068, w, h, '+z');
    items.push(p);
    add(M.paint, 0, y - 0.05, 0.086, w, 0.045, 0.035);
    add(M.paint, 0, y, 0.086, 0.035, h, 0.035);
    add(M.cream, 0, y - h / 2 - 0.07, 0.08, w + 0.20, 0.075, 0.23);
    add(M.cream, 0, y + h / 2 + 0.065, 0.025, w + 0.16, 0.05, 0.14);
    for (const part of items) transform(part, { rotY: turned ? sign * 90 : sign < 0 ? 180 : 0, move: [x, 0, z] });
  }
  window(-1.39, 1.63, front + 0.01, 0.86, 1.48, '+z', 0);
  window(0.98, 1.63, front + 0.01, 0.54, 1.48, '+z', 1);
  for (const z of [-0.86, 0.55]) window(left - 0.01, 1.63, z, 0.77, 1.03, '-x');
  for (const x of [-1.28, -0.27]) window(x, 1.77, back - 0.01, 0.68, 0.87, '-z');
  window(right + 0.01, 1.82, -0.93, 0.80, 0.88, '+x');

  // A glazed short entrance porch brings the functioning door to x=0, z=d/2, facing +z.
  for (const x of [-0.575, 0.575]) {
    box(M.cream, x, 1.30, 1.94, 0.13, 2.24, 1.02);
    decal(M.glass, x + Math.sign(x) * 0.068, 1.39, 1.97, 0.67, 1.50, x < 0 ? '-x' : '+x');
    box(M.paint, x + Math.sign(x) * 0.06, 1.36, 1.97, 0.04, 0.04, 0.77);
  }
  box(M.dark, 0, 1.30, 2.401, 1.03, 2.19, 0.035);
  decal(M.glass, 0, 1.26, 2.432, 0.91, 1.94, '+z');
  box(M.teal, 0, 0.27, 2.415, 0.94, 0.14, 0.055);
  for (const x of [-0.50, 0.50]) box(M.paint, x, 1.31, 2.412, 0.055, 2.20, 0.076);
  for (const y of [0.245, 2.16, 2.36]) box(M.paint, 0, y, 2.412, 1.05, 0.065, 0.076);
  box(M.brass, 0.15, 1.12, 2.439, 0.48, 0.035, 0.018);
  for (const x of [-0.03, 0.33]) box(M.brass, x, 1.12, 2.431, 0.025, 0.10, 0.035);
  cell(M.art, [128, 208, 64, 48], 0.03, 1.65, 2.435, 0.32, 0.20);
  roundedBox(M.dome, 0, 2.47, 1.98, 1.52, 0.115, 0.94, 0.035, soft);
  box(M.mint, 0, 2.475, 2.421, 1.43, 0.075, 0.045);
  box(M.brass, 0, 2.381, 2.28, 0.27, 0.045, 0.16);
  box(M.butter, 0, 2.354, 2.30, 0.21, 0.025, 0.10);
  cell(M.art, [128, 160, 64, 48], -0.80, 2.27, front + 0.02, 0.28, 0.18);
  box(M.brass, -0.80, 1.98, front + 0.022, 0.14, 0.25, 0.035);
  cyl(M.butter, -0.80, 1.98, front + 0.080, 0.055, 0.19, { seg: 8 });
  for (const y of [1.875, 2.085]) cyl(M.dome, -0.80, y, front + 0.080, 0.071, 0.035, { seg: 8 });
  roundedBox(M.brass, -0.35, 2.78, 1.609, 3.38, 0.54, 0.09, 0.035, soft);
  decal(M.name, -0.35, 2.78, 1.657, 3.28, 0.49, '+z');
  box(M.brass, right + 0.045, 2.30, 0.96, 0.065, 0.39, 0.66);
  cell(M.art, [192, 208, 64, 48], right + 0.08, 2.30, 0.96, 0.60, 0.34, '+x');

  // Closed projection dome with pressed seams, its small mint cap and the original golden orbit.
  const dx = -0.56, dz = -0.47, y0 = 3.24, radius = 1.24, rise = 1.18;
  cyl(M.cream, dx, 3.18, dz, 1.30, 0.15, { seg: 24 });
  cyl(M.brass, dx, 3.255, dz, 1.255, 0.035, { seg: 24 });
  const profile = Array.from({ length: 11 }, (_, i) => [radius * Math.cos(i / 10 * Math.PI / 2), y0 + rise * Math.sin(i / 10 * Math.PI / 2)]);
  lathe(M.dome, dx, dz, profile, 28);
  for (let j = 0; j < 10; j++) {
    const a = j / 10 * Math.PI * 2, p = [], n = [], u = [], idx = [];
    for (let k = 0; k <= 9; k++) for (const s of [-1, 1]) {
      const t = k / 10 * Math.PI / 2, angle = a + s * 0.006;
      p.push(dx + (radius + 0.006) * Math.cos(t) * Math.cos(angle), y0 + (rise + 0.006) * Math.sin(t), dz + (radius + 0.006) * Math.cos(t) * Math.sin(angle));
      n.push(Math.cos(t) * Math.cos(angle), Math.sin(t), Math.cos(t) * Math.sin(angle)); u.push(s < 0 ? 0 : 1, k / 9);
      if (k && s === 1) { const q = (k - 1) * 2; idx.push(q, q + 2, q + 3, q, q + 3, q + 1); }
    }
    mesh(M.seam, p, n, u, idx);
  }
  cyl(M.mint, dx, 4.455, dz, 0.14, 0.10, { seg: 12 });
  lathe(M.brass, dx, dz, [[0.028, 4.50], [0.006, 4.81]], 8);
  orbit(M.brass, dx, 3.94, dz, 1.59, 1.40, 0.11, 0.055, 12, -22);
  between(M.brass, [0.60, 3.19, dz], [0.915, 3.344, dz], 0.025);
  between(M.brass, [-0.64, 3.23, 0.68], [-0.669, 3.67, 0.899], 0.024);

  // The familiar tall rocket remains a ground-mounted exhibit, with fins, gantry and porthole.
  const rx = 1.94, rz = 0.40;
  cyl(M.paving, rx, 0.29, rz, 0.52, 0.24, { seg: 8 });
  cyl(M.cream, rx, 0.44, rz, 0.41, 0.08, { seg: 12 });
  box(M.dome, rx + 0.17, 2.45, rz - 0.32, 0.14, 4.0, 0.17);
  for (const y of [1.28, 2.80, 4.20]) box(M.steel, rx + 0.10, y, rz - 0.16, 0.19, 0.065, 0.36);
  cyl(M.dark, rx, 0.61, rz, 0.15, 0.27, { seg: 12 });
  cyl(M.paint, rx, 2.59, rz, 0.25, 3.88, { seg: 16, res: 0.7 });
  for (const y of [1.13, 3.16]) cyl(M.coral, rx, y, rz, 0.255, 0.37, { seg: 16 });
  lathe(M.coral, rx, rz, [[0.25, 4.53], [0.17, 4.91], [0.025, 5.28]], 16);
  lathe(M.brass, rx, rz, [[0.020, 5.27], [0.003, row.h]], 8);
  for (const angle of [0, 120, 240]) {
    const shape = [[0.20, 0.62], [0.49, 0.62], [0.43, 1.07], [0.20, 1.49]];
    const l = shape.map(([r, y]) => [rx - 0.045, y, rz + r]);
    const r = shape.map(([r, y]) => [rx + 0.045, y, rz + r]);
    const faces = [l, [...r].reverse()];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; faces.push([l[i], r[i], r[j], l[j]]); }
    for (const face of faces) transform(quad(M.coral, face), { rotY: angle, about: [rx, 1.02, rz] });
  }
  cyl(M.brass, rx, 3.90, rz + 0.252, 0.112, 0.035, { axis: 'z', seg: 12 });
  cyl(M.dome, rx, 3.90, rz + 0.273, 0.080, 0.015, { axis: 'z', seg: 12 });
  box(M.sky, rx - 0.023, 3.93, rz + 0.284, 0.035, 0.025, 0.006);
  cell(M.art, [192, 160, 64, 48], rx, 2.46, rz + 0.253, 0.27, 0.21);

  // Back-of-house equipment is attached to wall, brackets, roof or paving.
  for (const x of [0.88, 1.17]) {
    cyl(M.steel, x, 3.235, -1.35, 0.09, 0.25, { seg: 8 });
    cyl(M.paint, x, 3.365, -1.35, 0.135, 0.045, { seg: 8 });
  }
  box(M.paint, 0.76, 1.10, -2.04, 0.83, 0.55, 0.32);
  for (const x of [0.48, 1.04]) {
    box(M.steel, x, 0.79, -2.035, 0.055, 0.09, 0.40);
    box(M.steel, x, 0.91, -1.90, 0.055, 0.30, 0.055);
  }
  cyl(M.dark, 0.58, 1.10, -2.209, 0.19, 0.018, { axis: 'z', seg: 12 });
  cyl(M.steel, 0.58, 1.10, -2.225, 0.065, 0.025, { axis: 'z', seg: 10 });
  for (const angle of [0, 60, 120]) transform(box(M.steel, 0.58, 1.10, -2.235, 0.34, 0.018, 0.018), { rotZ: angle, about: [0.58, 1.10, -2.235] });
  for (let i = 0; i < 5; i++) box(M.steel, 0.99, 0.95 + i * 0.07, -2.209, 0.22, 0.017, 0.022);
  cyl(M.cream, 1.30, 1.60, -1.96, 0.025, 1.15, { seg: 8 });
  cyl(M.cream, 1.23, 1.05, -1.96, 0.025, 0.15, { axis: 'x', seg: 8 });
  cyl(M.teal, -1.97, 1.60, -1.995, 0.035, 2.78, { seg: 8 });
  for (const y of [0.52, 1.55, 2.66]) box(M.steel, -1.97, y, -1.965, 0.11, 0.035, 0.12);
  cyl(M.teal, -1.97, 2.97, -1.91, 0.035, 0.20, { axis: 'z', seg: 8 });
  cyl(M.teal, -1.97, 0.23, -2.075, 0.035, 0.20, { axis: 'z', seg: 8 });

  // Slatted timber bench on the side path, with steel legs, matching little recycling bins.
  for (const z of [-1.08, -0.36]) {
    box(M.dome, -2.33, 0.345, z, 0.28, 0.35, 0.05);
    box(M.dome, -2.465, 0.63, z, 0.035, 0.53, 0.045);
    box(M.dome, -2.33, 0.69, z, 0.32, 0.04, 0.05);
    box(M.dome, -2.20, 0.61, z, 0.035, 0.15, 0.045);
  }
  for (const x of [-2.43, -2.33, -2.23]) box(M.oak, x, 0.53, -0.72, 0.083, 0.055, 0.95);
  for (const y of [0.71, 0.84]) box(M.oak, -2.47, y, -0.72, 0.045, 0.09, 0.95);
  for (const [x, mat] of [[-0.29, M.mint], [0.08, M.seam]]) {
    roundedBox(mat, x, 0.405, -2.19, 0.29, 0.47, 0.30, 0.025, soft);
    box(M.dome, x, 0.65, -2.19, 0.31, 0.045, 0.32);
    box(M.dark, x, 0.56, -2.347, 0.13, 0.045, 0.012);
    box(M.cream, x, 0.39, -2.347, 0.10, 0.10, 0.012);
  }
  function pot(x, z, r = 0.20) {
    lathe(M.coral, x, z, [[r * 0.72, 0.17], [r, 0.48], [r * 1.04, 0.51]], 10);
    cyl(M.soil, x, 0.505, z, r * 0.90, 0.015, { seg: 10 });
    for (const [a, h] of [[0, 0.17], [2.2, 0.22], [4.4, 0.15]]) {
      const px = x + Math.cos(a) * r * 0.48, pz = z + Math.sin(a) * r * 0.48;
      cyl(M.sage, px, 0.56, pz, 0.018, 0.13, { seg: 6 });
      ellipsoid(M.sage, px, 0.62, pz, r * 0.61, h, 8);
    }
    for (const [dx, dz, y] of [[-0.06, 0.03, 0.80], [0.055, -0.03, 0.85]]) {
      cyl(M.sage, x + dx, (0.54 + y) / 2, z + dz, 0.009, y - 0.54, { seg: 6 });
      ellipsoid(M.butter, x + dx, y, z + dz, 0.047, 0.035, 6);
    }
  }
  pot(-2.25, 1.13);
  pot(-2.25, -1.73, 0.18);

  // The small blue street exhibit is retained as a ringed teaching globe on its own pedestal.
  cyl(M.paving, -2.02, 0.29, 1.96, 0.23, 0.24, { seg: 8 });
  cyl(M.brass, -2.02, 0.57, 1.96, 0.035, 0.32, { seg: 8 });
  ellipsoid(M.sky, -2.02, 0.83, 1.96, 0.175, 0.175, 12);
  orbit(M.brass, -2.02, 0.83, 1.96, 0.225, 0.19, 0.025, 0.016, 20, -15, 16);
  between(M.brass, [-2.02, 0.83, 1.96], [-1.803, 0.772, 1.96], 0.009);
  between(M.brass, [-2.02, 0.83, 1.96], [-2.237, 0.888, 1.96], 0.009);
  box(M.oak, -1.29, 0.62, 2.09, 0.49, 0.69, 0.07);
  cell(M.art, [0, 160, 128, 96], -1.29, 0.64, 2.128, 0.44, 0.62);
  for (const x of [-1.46, -1.12]) box(M.dome, x, 0.32, 2.09, 0.035, 0.30, 0.07);

  return { materials, textures, bake: { rays: 48, far: 0.75, strength: 0.38 } };
}

import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, woodTexture, sidingTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';

// One raised, front-gabled timber room, its lotus roof ornament, boat and pond.
// Keep the original room's offset to the left; the entrance dock meets (0, +d/2).
// Texture pixels are sRGB; glTF's untextured material factors are linear.
const rgba = (c, k = 1) => [...c.map(v => {
  const s = v * k / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const css = (c, k = 1) => `rgb(${c.map(v => Math.round(v * k)).join(',')})`;
const font = 'WenQuanYi Zen Hei';

function mesh(material, positions, normals, uvs, indices) {
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const p = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(p);
  return p;
}

function beam(mat, a, b, thickness = 0.055) {
  const d = b.map((v, i) => v - a[i]), len = Math.hypot(...d);
  const p = box(mat, 0, 0, 0, thickness, len, thickness, { uv: 0.8 });
  transform(p, { rotX: Math.acos(d[1] / len) * 180 / Math.PI });
  transform(p, { rotY: Math.atan2(d[0], d[2]) * 180 / Math.PI, move: a.map((v, i) => (v + b[i]) / 2) });
  return p;
}

function atlas(mat, x, y, z, w, h, face, rect) {
  const [u, v, du, dv] = rect.map(n => n / 256), p = decal(mat, x, y, z, w, h, face);
  p.uvs = [u, v + dv, u + du, v + dv, u + du, v, u, v];
  return p;
}

// A solid, curled petal with a narrow root; two surfaces share a closed rim.
function petal(mat, x, y, z, angle, reach, rise, width, rows = 8) {
  const positions = [], normals = [], uvs = [], indices = [], cols = 4;
  const ca = Math.cos(angle), sa = Math.sin(angle);
  for (let side = 0; side < 2; side++) for (let j = 0; j <= rows; j++) {
    const t = j / rows, r = 0.10 + reach * t;
    for (let i = 0; i <= cols; i++) {
      const s = i / cols * 2 - 1, half = width * Math.pow(Math.sin(Math.PI * t), 0.50) + 0.025;
      const yy = rise * (0.4 * t + 0.6 * t * t) + s * s * 0.07 - side * 0.035;
      positions.push(x + ca * r - sa * s * half, y + yy, z + sa * r + ca * s * half);
      const slope = rise * (0.4 + 1.2 * t) / reach;
      const n = [-ca * slope + sa * s * 0.18, 1, -sa * slope - ca * s * 0.18];
      const length = Math.hypot(...n);
      for (let k = 0; k < n.length; k++) n[k] *= (side ? -1 : 1) / length;
      normals.push(...n); uvs.push(i / cols, t);
    }
  }
  const sheet = (rows + 1) * (cols + 1);
  for (let side = 0; side < 2; side++) for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = side * sheet + j * (cols + 1) + i, b = a + 1, c = b + cols + 1, d = a + cols + 1;
    indices.push(...(side ? [a, c, b, a, d, c] : [a, b, c, a, c, d]));
  }
  const rim = [...Array.from({ length: cols + 1 }, (_, i) => i),
    ...Array.from({ length: rows }, (_, j) => (j + 1) * (cols + 1) + cols),
    ...Array.from({ length: cols }, (_, i) => rows * (cols + 1) + cols - i - 1),
    ...Array.from({ length: rows - 1 }, (_, j) => (rows - j - 1) * (cols + 1))];
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length]; indices.push(a, b, b + sheet, a, b + sheet, a + sheet);
  }
  return mesh(mat, positions, normals, uvs, indices);
}

function leaf(mat, x, y, z, radius, angle = 0) {
  const p = cylinder(mat, x, y, z, radius, 0.045, { seg: 10, res: 5 });
  for (let i = 0; i < p.positions.length; i += 3) p.positions[i + 2] = z + (p.positions[i + 2] - z) * 0.79;
  p.box.min[2] = z - radius * 0.79; p.box.max[2] = z + radius * 0.79;
  transform(p, { rotY: angle, about: [x, y, z] });
  return p;
}

export default async function make(row) {
  const materials = [], textures = [], M = {};
  const color = (key, c, k = 1) => (M[key] = materials.push({ name: key, color: rgba(c, k) }) - 1);
  const tex = async (key, promise) => {
    textures.push(await promise); M[key] = materials.push({ name: key, texture: textures.length - 1 }) - 1;
  };
  await tex('warm oak boards', woodTexture('oak', { size: 128, seed: 141, marks: false }));
  await tex('cream lap siding', sidingTexture(P.cream, { size: 128, boards: 8, seed: 149 }));
  await tex('weathered clay roof', roofTexture(P.clay, { size: 256, rows: 7, seed: 157 }));
  await tex('opaque reflected glass', glassTexture({ size: 128, tint: P.sky, curtain: P.ivory }));

  const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
  await tex('Korean lotus house sign', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="144">
    <rect width="512" height="144" rx="14" fill="${C.teal}"/>
    <rect x="6" y="6" width="500" height="132" rx="10" fill="none" stroke="${C.cream}" stroke-width="3"/>
    <g transform="translate(49 70)"><path d="M-30 5Q-29-31 0-4Q29-31 30 5Q12 27 0 16Q-12 27-30 5" fill="${C.blush}"/><path d="M0 16Q-20-13 0-38Q20-13 0 16" fill="${C.peach}"/><path d="M-30 24Q0 8 30 24Q0 42-30 24" fill="${C.sage}"/></g>
    <text x="291" y="68" text-anchor="middle" font-family="${font}" font-size="45" fill="${C.ivory}">연꽃 피어하우스</text>
    <text x="291" y="112" text-anchor="middle" font-family="${font}" font-size="24" fill="${C.cream}">동남아 수상 가옥</text>
  </svg>`, 512, 144));

  // Opaque room vignettes include reflection streaks; the outer pane uses glassTexture.
  await tex('rooms and household labels', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${C.ivory}"/>
    <defs><linearGradient id="room" x2="0" y2="1"><stop stop-color="${C.navy}"/><stop offset="1" stop-color="${C.teal}"/></linearGradient></defs>
    <rect width="128" height="128" fill="url(#room)"/><rect x="128" width="128" height="128" fill="url(#room)"/>
    <path d="M0 0H23L17 105H0ZM105 0H128V105H112ZM128 0H149L145 105H128ZM234 0H256V105H241Z" fill="${C.cream}"/>
    <path d="M8 0V104M15 0L10 105M114 0L119 105M136 0V104M247 0L252 105" stroke="${C.sand}" stroke-width="3"/>
    <path d="M27 96H101M27 60H101" stroke="${css(WOODS.oak.base)}" stroke-width="7"/>
    <path d="M31 88V68H41V88ZM45 88V63H54V88ZM59 88V70H69V88ZM74 88V66H84V88" fill="${C.blush}"/>
    <path d="M37 52V35H51V52ZM70 52V29H84V52" fill="${C.butter}"/>
    <path d="M156 97V78H228V97ZM161 77V61H223V77" fill="${C.peach}"/>
    <rect x="165" y="63" width="23" height="13" rx="3" fill="${C.ivory}"/><rect x="192" y="63" width="24" height="13" rx="3" fill="${C.blush}"/>
    <path d="M184 8V31M171 34Q184 11 197 34Z" stroke="${C.brass}" stroke-width="3" fill="${C.butter}"/>
    <path d="M30 0L66 0L22 128H0ZM178 0H192L149 128H135Z" fill="${C.sky}" opacity=".24"/>
    <rect x="2" y="132" width="124" height="43" rx="6" fill="${C.teal}"/>
    <text x="64" y="164" text-anchor="middle" font-size="30" font-family="${font}" fill="${C.ivory}">12-3</text>
    <rect x="130" y="132" width="124" height="43" rx="5" fill="${C.cream}"/>
    <text x="192" y="162" text-anchor="middle" font-size="23" font-family="${font}" fill="${C.navy}">어서 오세요</text>
    <rect x="3" y="182" width="120" height="70" rx="4" fill="${C.navy}"/>
    <text x="63" y="206" text-anchor="middle" font-size="19" font-family="${font}" fill="${C.ivory}">연꽃 쉼터</text>
    <text x="63" y="229" text-anchor="middle" font-size="15" font-family="${font}" fill="${C.cream}">차 · 작은 도서관</text>
    <path d="M23 240H103" stroke="${C.blush}" stroke-width="3"/>
    <rect x="131" y="182" width="122" height="70" fill="${C.steel}"/>
    <circle cx="166" cy="217" r="27" fill="${C.warmGrey}" stroke="${C.ivory}" stroke-width="4"/>
    <path d="M166 192V242M141 217H191M148 199L184 235M148 235L184 199" stroke="${C.charcoal}" stroke-width="2"/>
    <path d="M204 193H244M204 202H244M204 211H244M204 220H244M204 229H244M204 238H244" stroke="${C.warmGrey}" stroke-width="3"/>
  </svg>`, 256, 256));

  color('walnut structural timber', WOODS.walnut.base);
  color('cream trim', P.ivory); color('teal paint', P.teal); color('sage leaves', P.sage);
  color('mint water', P.mint); color('water shadow', P.teal, 0.82);
  color('lotus blush', P.blush); color('lotus peach', P.peach); color('lotus lilac shade', P.lilac);
  color('brass fittings', P.brass); color('steel fittings', P.steel); color('navy shade', P.navy);
  color('clay pots', P.clay); color('warm stone', P.warmGrey); color('butter light', P.butter);
  const wood = M['warm oak boards'], timber = M['walnut structural timber'], trim = M['cream trim'];
  const siding = M['cream lap siding'], roof = M['weathered clay roof'], glass = M['opaque reflected glass'];
  const detail = M['rooms and household labels'], teal = M['teal paint'], sage = M['sage leaves'];
  const pink = M['lotus blush'], peach = M['lotus peach'], brass = M['brass fittings'];
  const soft = (mat, x, y, z, w, h, d, r = 0.035) => roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 10, uv: 1 });
  const cyl = (mat, x, y, z, r, h, axis = 'y', seg = 8) => cylinder(mat, x, y, z, r, h, { axis, seg, res: 10 });

  // The exact catalog footprint is a shallow pond tray, not a second building.
  soft(M['warm stone'], 0, 0.08, 0, row.w, 0.16, row.d, 0.055);
  box(M['water shadow'], 0, 0.205, 0, row.w - 0.14, 0.09, row.d - 0.14);
  box(M['mint water'], 0, 0.272, 0, row.w - 0.32, 0.044, row.d - 0.32, { res: 0.9 });
  for (const x of [-2.37, 2.37]) box(trim, x, 0.267, 0, 0.09, 0.07, 4.40);
  for (const z of [-2.17, 2.17]) box(trim, 0, 0.267, z, 4.66, 0.07, 0.09);
  for (const [x, z, len] of [[1.85, -1.4, 0.38], [1.86, 0.18, 0.35], [0.89, 1.55, 0.21], [-1.48, 1.94, 0.31], [0.9, -1.91, 0.25]]) {
    box(trim, x, 0.297, z, len, 0.008, 0.025);
    box(trim, x + 0.06, 0.297, z + 0.09, len * 0.65, 0.008, 0.019);
  }

  // Six timber piles and visible knee braces support the original raised room.
  for (const x of [-1.96, 0.48]) for (const z of [-1.59, -0.10, 1.39]) {
    box(timber, x, 0.71, z, 0.17, 0.84, 0.17);
    box(teal, x, 0.37, z, 0.185, 0.16, 0.185);
    beam(timber, [x, 0.73, z], [x + (x < 0 ? 0.3 : -0.3), 1.08, z], 0.075);
  }
  box(timber, -0.73, 1.06, -0.12, 2.92, 0.17, 3.48);
  box(wood, -0.73, 1.16, -0.12, 2.84, 0.09, 3.42, { uv: 0.8 });
  box(siding, -0.73, 2.04, -0.12, 2.62, 1.68, 3.12, { uv: 1.5, res: 0.65 });
  for (const x of [-2.055, 0.595]) for (const z of [-1.70, 1.46]) box(timber, x, 2.06, z, 0.11, 1.85, 0.11);
  for (const y of [1.29, 2.78]) {
    for (const x of [-2.065, 0.605]) box(timber, x, y, -0.12, 0.09, 0.10, 3.23);
    for (const z of [-1.71, 1.47]) box(timber, -0.73, y, z, 2.76, 0.10, 0.09);
  }

  // Front-gabled roof retains the original low eave and tall lotus silhouette.
  prism(roof, siding, -0.73, 2.88, -0.12, 3.06, 3.56, 0.97, { ridge: 'z', slab: 0.09, uv: 1.3, res: 1 });
  for (const z of [-1.91, 1.67]) for (const s of [-1, 1]) beam(wood, [-0.73, 3.88, z], [-0.73 + s * 1.56, 2.88, z], 0.095);
  for (const x of [-2.28, 0.82]) box(wood, x, 2.865, -0.12, 0.085, 0.15, 3.60);
  box(wood, -0.73, 3.87, -0.12, 0.12, 0.10, 3.62);
  soft(timber, -0.73, 3.17, 1.687, 2.36, 0.60, 0.085, 0.035);
  decal(M['Korean lotus house sign'], -0.73, 3.17, 1.732, 2.27, 0.55, '+z');
  for (const x of [-1.63, 0.17]) box(timber, x, 2.91, 1.66, 0.075, 0.34, 0.12);

  function window(face, u, y, w, h, room = 0) {
    const side = face === '+x' || face === '-x';
    const plane = face === '+z' ? 1.499 : face === '-z' ? -1.729 : face === '+x' ? 0.645 : -2.105;
    const sign = face.startsWith('-') ? -1 : 1;
    const part = (mat, du, dy, out, ww, hh, dep) => side
      ? box(mat, plane + sign * out, y + dy, u + du, dep, hh, ww)
      : box(mat, u + du, y + dy, plane + sign * out, ww, hh, dep);
    const sticker = (mat, out, ww, hh, rect) => {
      const at = side ? [plane + sign * out, y, u] : [u, y, plane + sign * out];
      return rect ? atlas(mat, ...at, ww, hh, face, rect) : decal(mat, ...at, ww, hh, face);
    };
    part(timber, 0, 0, 0, w + 0.12, h + 0.12, 0.09);
    sticker(glass, 0.048, w, h);
    sticker(detail, 0.049, w * 0.88, h * 0.91, [room ? 128 : 0, 0, 128, 128]);
    for (const dx of [-w / 2, w / 2]) part(trim, dx, 0, 0.065, 0.045, h + 0.04, 0.055);
    for (const dy of [-h / 2, h / 2]) part(trim, 0, dy, 0.065, w + 0.04, 0.045, 0.055);
    part(trim, 0, 0, 0.069, 0.04, h, 0.05);
    part(wood, 0, -h / 2 - 0.07, 0.09, w + 0.23, 0.09, 0.23);
  }
  window('+z', -1.49, 2.02, 0.64, 0.89, 0);
  window('+z', -0.62, 2.02, 0.56, 0.89, 1);
  window('+x', 0.25, 2.02, 1.12, 0.91, 1);
  window('-x', 0.59, 2.02, 0.83, 0.88, 1);
  window('-x', -0.73, 2.02, 0.78, 0.88, 0);
  window('-z', -1.44, 2.03, 0.77, 0.89, 1);
  window('-z', -0.22, 2.03, 0.73, 0.89, 0);

  // A tiny striped sunshade and its braces read clearly from the front street.
  for (let i = 0; i < 6; i++) {
    const x = -1.93 + 0.133 + i * 0.266;
    const shade = box(i % 2 ? trim : teal, x, 2.65, 1.64, 0.266, 0.045, 0.35);
    transform(shade, { rotX: 10, about: [x, 2.65, 1.64] });
    box(i % 2 ? trim : teal, x, 2.58, 1.81, 0.266, 0.12, 0.035);
  }
  for (const x of [-1.83, -0.43]) beam(timber, [x, 2.40, 1.49], [x, 2.61, 1.79], 0.04);

  // A lower entrance vestibule connects the raised floor to the front dock.
  // Its outside door face is exactly x=0, z=+2.28, facing the catalog entrance.
  box(wood, -0.08, 0.37, 1.94, 1.38, 0.14, 0.68);
  for (const x of [-0.71, 0.54]) box(timber, x, 0.41, 2.00, 0.10, 0.25, 0.10);
  box(siding, -0.48, 1.43, 1.85, 0.12, 2.02, 0.72);
  box(siding, 0.48, 1.43, 1.85, 0.12, 2.02, 0.72);
  box(timber, 0, 1.36, 2.215, 0.99, 1.90, 0.09);
  box(teal, 0, 1.37, 2.263, 0.84, 1.86, 0.030);
  decal(glass, 0, 1.66, 2.2792, 0.65, 1.05, '+z');
  for (const x of [-0.34, 0.34]) box(trim, x, 1.66, 2.278, 0.043, 1.10, 0.004);
  for (const y of [1.11, 2.20]) box(trim, 0, y, 2.278, 0.72, 0.045, 0.004);
  box(wood, 0, 0.72, 2.278, 0.66, 0.30, 0.004);
  box(brass, 0.26, 1.23, 2.278, 0.037, 0.24, 0.004);
  box(brass, 0.26, 1.23, 2.262, 0.08, 0.055, 0.032);
  atlas(detail, 0, 1.72, 2.2796, 0.58, 0.21, '+z', [128, 128, 128, 48]);
  box(wood, 0, 0.44, 2.21, 1.05, 0.06, 0.14);
  for (let i = 0; i < 3; i++) box(wood, 0, 0.54 + i * 0.21, 2.01 - i * 0.20, 0.80, 0.20, 0.22);
  // The canopy and welcome light are fully attached to the entry jambs.
  const canopy = box(teal, 0, 2.43, 1.89, 1.20, 0.085, 0.76);
  transform(canopy, { rotX: 7, about: [0, 2.43, 1.89] });
  box(trim, 0, 2.39, 2.25, 1.20, 0.13, 0.05);
  for (const x of [-0.53, 0.53]) beam(timber, [x, 2.12, 1.54], [x, 2.41, 2.16], 0.045);
  box(timber, -0.43, 2.12, 2.24, 0.17, 0.29, 0.07);
  soft(M['butter light'], -0.43, 2.12, 2.278, 0.12, 0.19, 0.004, 0.002);
  atlas(detail, 0.25, 2.39, 2.2752, 0.40, 0.12, '+z', [0, 128, 128, 48]);

  // Rear service balcony, a seat and neat balustrades; keep clear of the windows.
  box(wood, -0.73, 1.14, -1.94, 2.64, 0.12, 0.42);
  for (const x of [-1.92, 0.46]) {
    box(timber, x, 0.75, -2.01, 0.12, 0.91, 0.12);
    box(timber, x, 1.49, -2.08, 0.07, 0.64, 0.07);
  }
  box(wood, -0.73, 1.81, -2.08, 2.47, 0.075, 0.08);
  box(wood, -0.73, 1.39, -2.08, 2.47, 0.06, 0.06);
  for (const x of [-1.63, -1.23, -0.83, -0.43, -0.03]) box(trim, x, 1.58, -2.08, 0.037, 0.39, 0.037);
  for (const x of [-1.56, -0.67]) box(timber, x, 1.35, -1.94, 0.07, 0.30, 0.27);
  box(wood, -1.115, 1.52, -1.94, 1.10, 0.09, 0.30);
  box(teal, -1.115, 1.73, -1.79, 1.10, 0.18, 0.045);

  // Bracket-mounted AC, routed condensate, roof vent, eave gutters and downpipes.
  soft(trim, 0.80, 2.09, -1.08, 0.31, 0.48, 0.77, 0.035);
  atlas(detail, 0.957, 2.09, -1.08, 0.70, 0.40, '+x', [128, 176, 128, 80]);
  for (const z of [-1.36, -0.81]) {
    box(M['steel fittings'], 0.79, 1.81, z, 0.40, 0.055, 0.055);
    beam(M['steel fittings'], [0.61, 1.62, z], [0.95, 1.81, z], 0.03);
  }
  cyl(trim, 0.69, 1.18, -1.49, 0.022, 1.43);
  cyl(trim, 0.74, 1.86, -1.49, 0.022, 0.14, 'x');
  for (const x of [-2.28, 0.82]) box(teal, x, 2.85, -0.12, 0.11, 0.075, 3.60);
  cyl(teal, -2.16, 1.58, -1.79, 0.037, 2.53);
  cyl(teal, -2.22, 2.82, -1.79, 0.037, 0.14, 'x');
  for (const y of [0.83, 1.86, 2.64]) box(brass, -2.16, y, -1.79, 0.105, 0.035, 0.105);
  cyl(M['steel fittings'], -0.73, 4.00, -1.47, 0.09, 0.38);
  cyl(teal, -0.73, 4.20, -1.47, 0.15, 0.055);

  // Roof lotus: same dominant pink/gold crown as the original, softened into petals.
  box(timber, -0.73, 3.87, -0.12, 0.78, 0.24, 0.78);
  leaf(sage, -1.11, 3.985, -0.12, 0.77, -18);
  leaf(teal, -0.28, 3.99, -0.10, 0.69, 26);
  cyl(pink, -0.73, 4.25, -0.12, 0.54, 0.48, 'y', 12);
  for (let i = 0; i < 8; i++) petal(i % 2 ? peach : pink, -0.73, 4.04, -0.12, i * Math.PI / 4, 1.03, 1.05, 0.40);
  for (let i = 0; i < 6; i++) petal(i % 2 ? pink : peach, -0.73, 4.37, -0.12, (i + 0.5) * Math.PI / 3, 0.61, 1.00, 0.31);
  cyl(brass, -0.73, 5.27, -0.12, 0.15, 0.48, 'y', 10);
  cyl(M['butter light'], -0.73, 5.52, -0.12, 0.32, 0.20, 'y', 10);
  cyl(brass, -0.73, 5.69, -0.12, 0.14, 0.14, 'y', 10);
  cyl(M['butter light'], -0.73, row.h - 0.04, -0.12, 0.09, 0.08, 'y', 8);

  // Narrow timber boat on the original right-hand side, with covered middle bay.
  const hull = [[1.13, -1.35], [1.49, -1.61], [1.85, -1.35], [1.85, 0.26], [1.49, 0.54], [1.13, 0.26]];
  const hp = [], hn = [], hu = [], hi = [];
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i], b = hull[(i + 1) % hull.length], base = hp.length / 3;
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    for (const [point, bottom] of [[a, false], [a, true], [b, true], [b, false]]) {
      hp.push(bottom ? 1.49 + (point[0] - 1.49) * 0.70 : point[0], bottom ? 0.28 : 0.51,
        bottom ? -0.535 + (point[1] + 0.535) * 0.91 : point[1]);
      hn.push(dz / len, 0, -dx / len); hu.push(point[1], bottom ? 0 : 0.23);
    }
    hi.push(base, base + 3, base + 2, base, base + 2, base + 1);
  }
  mesh(wood, hp, hn, hu, hi);
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i], b = hull[(i + 1) % hull.length];
    beam(timber, [a[0], 0.52, a[1]], [b[0], 0.52, b[1]], 0.11);
    beam(wood, [a[0], 0.59, a[1]], [b[0], 0.59, b[1]], 0.055);
  }
  box(wood, 1.49, 0.405, -0.52, 0.58, 0.065, 1.64);
  for (const z of [-1.03, -0.26, 0.13]) box(wood, 1.49, 0.59, z, 0.62, 0.055, 0.16);
  for (const x of [1.18, 1.80]) for (const z of [-0.96, -0.17]) box(timber, x, 0.83, z, 0.043, 0.50, 0.043);
  prism(roof, null, 1.49, 1.06, -0.565, 0.79, 1.02, 0.31, { ridge: 'z', slab: 0.04, res: 10 });
  beam(wood, [1.33, 0.65, -1.28], [1.77, 0.66, 0.29], 0.035);
  box(wood, 1.78, 0.66, 0.22, 0.12, 0.025, 0.25);
  box(timber, 0.99, 0.53, -1.48, 0.09, 0.49, 0.09);
  beam(brass, [0.99, 0.65, -1.48], [1.30, 0.61, -1.42], 0.015);

  function smallLotus(x, z, size) {
    leaf(sage, x, 0.325, z, size * 1.12, 15);
    for (let i = 0; i < 5; i++) petal(i % 2 ? pink : peach, x, 0.345, z, i * Math.PI * 2 / 5, size * 0.58, size * 0.61, size * 0.32, 4);
    cyl(brass, x, 0.41, z, size * 0.13, 0.10);
  }
  smallLotus(1.36, 1.10, 0.35); smallLotus(1.82, 1.76, 0.27);

  function plant(x, y, z, size = 0.14) {
    cyl(M['clay pots'], x, y + size * 0.72, z, size, size * 1.44);
    cyl(wood, x, y + size * 1.44, z, size * 1.09, 0.045);
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3;
      beam(sage, [x, y + size * 1.2, z], [x + Math.cos(a) * size, y + size * (2.5 + i * 0.2), z + Math.sin(a) * size], 0.055);
      leaf(i % 2 ? teal : sage, x + Math.cos(a) * size, y + size * (2.2 + i * 0.2), z + Math.sin(a) * size, size * 0.68, i * 100);
    }
  }
  plant(-1.88, 1.205, 1.47, 0.13);
  plant(0.31, 1.20, -1.99, 0.12);
  // Mail, discreet recycling, a little pier notice board, and a front flower box.
  box(teal, 0.61, 1.30, 1.13, 0.22, 0.31, 0.26);
  box(brass, 0.728, 1.36, 1.13, 0.018, 0.025, 0.18);
  box(teal, -1.76, 0.52, -1.98, 0.27, 0.40, 0.27);
  box(trim, -1.76, 0.73, -1.98, 0.29, 0.045, 0.29);
  box(timber, -1.32, 0.75, 1.88, 0.055, 0.91, 0.055);
  box(wood, -1.32, 0.94, 1.88, 0.51, 0.44, 0.055);
  atlas(detail, -1.32, 0.94, 1.91, 0.45, 0.37, '+z', [0, 176, 128, 80]);
  box(wood, -1.49, 1.46, 1.64, 0.72, 0.17, 0.22);
  for (const x of [-1.74, -1.24]) beam(timber, [x, 1.25, 1.46], [x, 1.39, 1.73], 0.055);
  for (const x of [-1.74, -1.49, -1.24]) {
    leaf(sage, x, 1.57, 1.64, 0.13);
    cyl(x < -1.4 ? pink : peach, x, 1.65, 1.64, 0.075, 0.09);
  }

  return { materials, textures, bake: { rays: 48, far: 0.9, strength: 0.42 } };
}

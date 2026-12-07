// Keep the original two-storey disco hall, low right wing, giant rooftop skate and mirror ball.
// The refresh uses a softer Korean neighbourhood palette and a few readable rink details.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, brickTexture, roofTexture,
  concreteTexture, glassTexture, drawing,
} from '../../style.mjs';

const rgb = (c) => [...c.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const css = (c) => `rgb(${c.map(Math.round).join(',')})`;
const soft = { seg: 1, res: 8 };
const tube = { seg: 8, res: 10 };

function bounds(positions) {
  return { min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))) };
}

function mesh(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

// Compact lathe for the neighborhood's pots and the original rounded roof vent.
function lathe(material, x, y, z, profile, segments = 10) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length; j++) {
    const [h, r] = profile[j], a = profile[Math.max(0, j - 1)], b = profile[Math.min(profile.length - 1, j + 1)];
    const dy = b[0] - a[0], dr = a[1] - b[1], len = Math.hypot(dy, dr) || 1;
    for (let i = 0; i <= segments; i++) {
      const angle = i / segments * Math.PI * 2, c = Math.cos(angle), s = Math.sin(angle);
      positions.push(x + c * r, y + h, z + s * r);
      normals.push(c * dy / len, dr / len, s * dy / len);
      uvs.push(i / segments, j / (profile.length - 1));
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + segments + 1;
    indices.push(a, b, a + 1, a + 1, b, b + 1);
  }
  return mesh(material, positions, normals, uvs, indices);
}

// Separate, slightly inset mirror tiles keep the little disco globe readable without another texture.
function mirrorBall(M, x, y, z, radius) {
  const rings = 8, segments = 12;
  const point = (latitude, longitude, r = radius) => [
    x + r * Math.cos(latitude) * Math.cos(longitude),
    y + r * Math.sin(latitude),
    z + r * Math.cos(latitude) * Math.sin(longitude),
  ];
  lathe(M.navy, x, y, z, Array.from({ length: rings + 1 }, (_, i) => {
    const a = -Math.PI / 2 + i * Math.PI / rings;
    return [Math.sin(a) * radius * .98, Math.cos(a) * radius * .98];
  }), segments);
  for (let j = 0; j < rings; j++) for (let i = 0; i < segments; i++) {
    const low = -Math.PI / 2 + j * Math.PI / rings + .012;
    const high = -Math.PI / 2 + (j + 1) * Math.PI / rings - .012;
    const a = i * 2 * Math.PI / segments + .016, b = (i + 1) * 2 * Math.PI / segments - .016;
    const vertices = [point(low, a), point(low, b), point(high, b), point(high, a)];
    const middle = point((low + high) / 2, (a + b) / 2, 1);
    const normal = [middle[0] - x, middle[1] - y, middle[2] - z];
    const tint = (i + j * 5) % 11;
    mesh(tint < 3 ? M.ivory : tint === 4 ? M.mint : M.steel,
      vertices.flat(), Array.from({ length: 4 }, () => normal).flat(),
      [0, 1, 1, 1, 1, 0, 0, 0], [0, 2, 1, 0, 3, 2]);
  }
}

function atlasCell(M, name, x, y, z, w, h, facing = '+z') {
  const part = decal(M.art, x, y, z, w, h, facing), [u, v, cw, ch] = CELL[name];
  part.uvs = part.uvs.map((t, i) => (i % 2 ? v + t * ch : u + t * cw) / 512);
  return part;
}

const CELL = {
  sign: [0, 0, 512, 128],
  skates: [0, 136, 196, 180],
  rink: [204, 136, 196, 180],
  open: [408, 136, 104, 48],
  number: [408, 188, 104, 48],
  tower: [408, 240, 104, 72],
  poster: [0, 324, 166, 184],
  rear: [174, 324, 166, 184],
  locker: [348, 324, 164, 184],
};

function graphics() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
  const text = (x, y, size, value, fill = c.navy, extra = '') =>
    `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei, sans-serif" font-size="${size}" fill="${fill}" ${extra}>${value}</text>`;
  const skate = (x, y, s = 1, body = c.blush) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-31 -22 Q-30 -6 -23 3 L5 12 Q17 15 25 4 L30 -5 L20 -13 L7 -5 L-7 -7 L-12 -25Z" fill="${body}" stroke="${c.ivory}" stroke-width="4"/>
    <path d="M-12 -16L5 -11M-14 -8L7 -3" stroke="${c.teal}" stroke-width="4"/>
    <path d="M-25 5H19" stroke="${c.navy}" stroke-width="5"/>
    <circle cx="-16" cy="15" r="7" fill="${c.butter}" stroke="${c.navy}" stroke-width="3"/><circle cx="3" cy="16" r="7" fill="${c.butter}" stroke="${c.navy}" stroke-width="3"/><circle cx="21" cy="13" r="7" fill="${c.butter}" stroke="${c.navy}" stroke-width="3"/>
  </g>`;
  const skateScene = `<rect width="196" height="180" fill="${c.sky}"/><rect y="120" width="196" height="60" fill="${c.lilac}"/><path d="M0 130H196M0 145H196" stroke="${c.ivory}" stroke-width="4" opacity=".9"/>
    <rect x="8" y="16" width="180" height="30" rx="5" fill="${c.navy}"/><circle cx="27" cy="31" r="7" fill="${c.butter}"/><circle cx="169" cy="31" r="7" fill="${c.blush}"/>${text(98, 37, 16, '스케이트 대여', c.ivory, 'text-anchor="middle"')}
    ${skate(65, 88, .76, c.blush)}${skate(143, 88, .68, c.mint)}<path d="M16 55L40 72M179 52L158 69" stroke="${c.white}" stroke-width="5" opacity=".55"/>`;
  const rinkScene = `<rect width="196" height="180" fill="${c.navy}"/><circle cx="98" cy="25" r="15" fill="${c.butter}"/><path d="M98 40L25 116M98 40L171 116M98 40V130" stroke="${c.teal}" stroke-width="3" opacity=".8"/>
    <rect x="10" y="92" width="176" height="72" rx="8" fill="${c.sky}"/><path d="M13 111Q53 99 98 112T183 108V162H13Z" fill="${c.lilac}"/><path d="M20 147H176" stroke="${c.ivory}" stroke-width="4"/>
    <circle cx="42" cy="75" r="7" fill="${c.blush}"/><circle cx="155" cy="70" r="7" fill="${c.mint}"/><path d="M42 82V105M155 77V102" stroke="${c.ivory}" stroke-width="5"/>${text(98, 174, 13, '반짝이는 디스코 링크', c.ivory, 'text-anchor="middle"')}`;
  const poster = `<rect width="166" height="184" rx="8" fill="${c.ivory}"/><rect x="6" y="6" width="154" height="172" rx="6" fill="none" stroke="${c.teal}" stroke-width="4"/>
    ${text(83, 28, 18, '오늘의 디스코', c.navy, 'text-anchor="middle" font-weight="bold"')}<circle cx="83" cy="79" r="30" fill="${c.lilac}"/><circle cx="83" cy="79" r="17" fill="${c.butter}"/><path d="M83 46V112M50 79H116M60 56L106 102M106 56L60 102" stroke="${c.teal}" stroke-width="3"/>
    ${text(83, 133, 15, '금 · 토 저녁 7시', c.navy, 'text-anchor="middle"')}${text(83, 158, 13, '초보 환영 · 안전하게!', c.clay, 'text-anchor="middle"')}`;
  const rear = `<rect width="166" height="184" fill="${c.sky}"/><rect x="8" y="10" width="150" height="156" fill="${c.cream}"/><rect x="16" y="28" width="134" height="24" fill="${c.navy}"/>${text(83, 46, 14, '탈의실 · 보관함', c.ivory, 'text-anchor="middle"')}
    ${[0, 1, 2, 3].map(i => `<rect x="19" y="65" width="27" height="74" fill="${[c.mint, c.blush, c.butter, c.teal][i]}" stroke="${c.ivory}" stroke-width="3"/><circle cx="32" cy="76" r="3" fill="${c.navy}"/>`).join('')}
    <path d="M8 153H158" stroke="${c.wood || c.clay}" stroke-width="8"/>`;
  const locker = `<rect width="164" height="184" fill="${c.sky}"/><rect x="8" y="10" width="148" height="164" fill="${c.ivory}"/><rect x="18" y="22" width="128" height="34" fill="${c.teal}"/>${text(82, 45, 15, '롤러 교실', c.ivory, 'text-anchor="middle"')}
    <rect x="19" y="70" width="54" height="83" rx="4" fill="${c.lilac}"/><rect x="89" y="70" width="55" height="83" rx="4" fill="${c.peach}"/><path d="M31 140H61M101 140H131" stroke="${c.navy}" stroke-width="5"/><circle cx="45" cy="108" r="9" fill="${c.butter}"/><circle cx="117" cy="108" r="9" fill="${c.mint}"/>`;
  const sign = `<rect width="512" height="128" rx="12" fill="${c.navy}"/><rect x="5" y="5" width="502" height="118" rx="10" fill="none" stroke="${c.butter}" stroke-width="4"/>
    <path d="M20 23H492M20 105H492" stroke="${c.teal}" stroke-width="3"/><circle cx="33" cy="64" r="8" fill="${c.blush}"/><circle cx="479" cy="64" r="8" fill="${c.mint}"/>
    ${text(256, 62, 43, '롤러스케이트', c.ivory, 'text-anchor="middle" font-weight="bold"')}${text(256, 101, 27, '&amp; 네온 디스코 링크', c.butter, 'text-anchor="middle"')}`;
  const status = `<rect width="104" height="48" rx="5" fill="${c.mint}" stroke="${c.ivory}" stroke-width="3"/>${text(52, 32, 19, '영업중', c.navy, 'text-anchor="middle" font-weight="bold"')}`;
  const number = `<rect width="104" height="48" rx="5" fill="${c.navy}" stroke="${c.butter}" stroke-width="3"/>${text(52, 33, 20, '12-8', c.ivory, 'text-anchor="middle"')}`;
  const tower = `<rect width="104" height="72" rx="7" fill="${c.teal}" stroke="${c.ivory}" stroke-width="4"/><path d="M8 10H96M8 62H96" stroke="${c.butter}" stroke-width="3"/>${text(52, 48, 27, '디스코', c.ivory, 'text-anchor="middle" font-weight="bold"')}`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${c.ivory}"/>
    <svg x="0" y="0" width="512" height="128" viewBox="0 0 512 128">${sign}</svg>
    <svg x="0" y="136" width="196" height="180" viewBox="0 0 196 180">${skateScene}</svg>
    <svg x="204" y="136" width="196" height="180" viewBox="0 0 196 180">${rinkScene}</svg>
    <svg x="408" y="136" width="104" height="48" viewBox="0 0 104 48">${status}</svg>
    <svg x="408" y="188" width="104" height="48" viewBox="0 0 104 48">${number}</svg>
    <svg x="408" y="240" width="104" height="72" viewBox="0 0 104 72">${tower}</svg>
    <svg x="0" y="324" width="166" height="184" viewBox="0 0 166 184">${poster}</svg>
    <svg x="174" y="324" width="166" height="184" viewBox="0 0 166 184">${rear}</svg>
    <svg x="348" y="324" width="164" height="184" viewBox="0 0 164 184">${locker}</svg>
  </svg>`, 512, 512);
}

function windowAt(M, x, y, z, w, h, facing = '+z', scene = null, divided = true) {
  const start = allParts().length;
  box(M.dark, 0, 0, 0.015, w + 0.14, h + 0.14, 0.10);
  box(M.frame, 0, 0, 0.067, w + 0.045, h + 0.045, 0.035);
  if (scene) atlasCell(M, scene, 0, 0, 0.088, w - 0.018, h - 0.018);
  else decal(M.glass, 0, 0, 0.089, w - 0.018, h - 0.018, '+z');
  for (const s of [-1, 1]) {
    box(M.wood, s * (w / 2 + 0.02), 0, 0.105, 0.048, h + 0.06, 0.05);
    box(M.wood, 0, s * (h / 2 + 0.02), 0.105, w + 0.06, 0.048, 0.05);
  }
  if (divided) box(M.ivory, 0, 0, 0.109, 0.035, h, 0.025);
  box(M.stone, 0, -h / 2 - 0.072, 0.085, w + 0.22, 0.075, 0.18);
  const angle = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: [x, y, z] });
}

function planter(M, x, z, scale = 1) {
  const base = 0.17;
  lathe(M.clay, x, base, z, [[0, .13 * scale], [.06, .16 * scale], [.32 * scale, .20 * scale], [.35 * scale, .20 * scale]], 9);
  cylinder(M.soil, x, base + .34 * scale, z, .16 * scale, .018, tube);
  for (const [dx, dy, dz, w, h, color] of [[-.09, .50, 0, .12, .42, M.sage], [.04, .54, .035, .14, .48, M.mint], [.12, .48, -.02, .12, .36, M.teal]]) {
    const leaf = roundedBox(color, x + dx * scale, dy * scale, z + dz * scale, w * scale, h * scale, .10 * scale, .025, { seg: 1, res: 0.12 });
    transform(leaf, { rotZ: dx * -65, about: [x + dx * scale, base + .35 * scale, z + dz * scale] });
  }
}

export default async function make(row) {
  const textures = [
    await plasterTexture(P.lilac, { size: 128, seed: 92118 }),
    await brickTexture(P.peach, { rows: 9, mortar: P.ivory, size: 128, seed: 81118 }),
    await roofTexture(P.navy, { rows: 7, size: 128, seed: 10118 }),
    await concreteTexture(P.sand, { joint: .55, size: 128, seed: 12118 }),
    await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128, seed: 11118 }),
    await graphics(),
  ];
  const materials = [
    { name: 'Lavender painted plaster', texture: 0 },
    { name: 'Peach brick lower course', texture: 1 },
    { name: 'Soft slate roof tile', texture: 2 },
    { name: 'Warm stone and paving', texture: 3 },
    { name: 'Opaque reflective window glass', texture: 4 },
    { name: 'Korean rink sign and interior scenes', texture: 5 },
  ];
  const M = { wall: 0, brick: 1, roof: 2, stone: 3, glass: 4, art: 5 };
  for (const [key, name, color] of [
    ['ivory', 'Warm ivory', P.ivory], ['cream', 'Cream trim', P.cream], ['mint', 'Mint neon trim', P.mint],
    ['teal', 'Muted teal', P.teal], ['navy', 'Deep blue-violet', P.navy], ['blush', 'Rose pink', P.blush],
    ['butter', 'Warm marquee lights', P.butter], ['peach', 'Peach accent', P.peach], ['sage', 'Sage green', P.sage],
    ['clay', 'Terracotta', P.clay], ['steel', 'Painted steel', P.steel], ['dark', 'Recess shadow', P.charcoal],
    ['wood', 'Oak frames', WOODS.oak.base],
  ]) M[key] = materials.push({ name, color: rgb(color) }) - 1;
  M.frame = M.ivory;

  // Full catalog-size paving slab anchors the retained silhouette and street furniture.
  box(M.stone, 0, .06, 0, row.w, .12, row.d, { uv: 1.2 });
  box(M.cream, 0, .135, 0, row.w - .12, .03, row.d - .12);
  box(M.stone, 0, .16, 0, row.w - .28, .02, row.d - .28);
  for (const x of [-2.1, -1.5, 1.5, 2.1]) box(M.ivory, x, .174, 2.15, .035, .006, .26);

  // Main two-storey block, brick plinth, pale upper plaster and the original right low wing.
  box(M.wall, -.45, 1.83, -.10, 3.80, 3.36, 3.50, { uv: 1.6, res: .75 });
  box(M.brick, -.45, .43, -.10, 3.84, .54, 3.54, { uv: 1.2 });
  box(M.cream, -.45, .74, -.10, 3.84, .10, 3.54);
  box(M.blush, -.45, 2.03, -.10, 3.88, .13, 3.58);
  box(M.mint, -.45, 2.13, -.10, 3.90, .055, 3.60);
  // Soft cornice and flat roof echo the original vivid roof bands in a muted palette.
  box(M.roof, -.45, 3.49, -.10, 3.94, .16, 3.64, { uv: 1 });
  box(M.teal, -.45, 3.585, -.10, 3.78, .045, 3.48);
  for (const x of [-2.28, 1.38]) box(M.cream, x, 3.50, -.10, .08, .18, 3.60);

  // Right-hand annex and its raised cap retain the silhouette of the source's service wing.
  box(M.wall, 1.74, 1.38, -.55, 1.32, 2.44, 2.26, { uv: 1.2, res: .8 });
  box(M.brick, 1.74, .43, -.55, 1.34, .54, 2.30, { uv: 1.1 });
  box(M.blush, 1.74, .80, -.55, 1.36, .10, 2.32);
  box(M.roof, 1.74, 2.66, -.55, 1.43, .18, 2.40, { uv: 1 });
  box(M.cream, 1.74, 2.77, -.55, 1.34, .045, 2.30);

  // Original landmark restored: a freestanding ivory roller boot with four full-size wheels.
  roundedBox(M.navy, -.35, 3.68, -.12, 2.70, .16, 1.50, .04, soft);
  box(M.mint, -.35, 3.775, -.12, 2.58, .045, 1.38);
  for (const x of [-1.08, .27]) {
    cylinder(M.steel, x, 4.08, -.12, .065, 1.00, { ...tube, axis: 'z' });
    for (const z of [-.53, .29]) {
      const color = x < 0 ? M.butter : M.blush;
      cylinder(color, x, 4.08, z, .285, .23, { ...tube, axis: 'z', seg: 12, bevel: .018 });
      const outside = z + (z > 0 ? .125 : -.125);
      cylinder(M.ivory, x, 4.08, outside, .105, .024, { ...tube, axis: 'z' });
      cylinder(M.navy, x, 4.08, outside + (z > 0 ? .015 : -.015), .037, .016, { ...tube, axis: 'z' });
    }
  }
  roundedBox(M.teal, -.45, 4.365, -.12, 2.08, .14, .78, .035, soft);
  roundedBox(M.ivory, -.45, 4.62, -.12, 1.98, .44, .74, .09, soft);
  roundedBox(M.ivory, .20, 5.02, -.12, .78, 1.32, .74, .055, soft);
  roundedBox(M.blush, .20, 5.74, -.12, .90, .16, .84, .035, soft);
  box(M.cream, .20, 5.68, -.12, .90, .035, .85);
  box(M.clay, -1.44, 4.21, -.12, .17, .19, .29);
  // A heel pull loop and broad crossed laces make the landmark a boot from either street view.
  for (const y of [5.39, 5.59]) box(M.teal, .65, y, -.12, .14, .035, .18);
  box(M.teal, .71, 5.49, -.12, .035, .22, .18);
  for (const z of [-.49, .25]) {
    const side = z > 0 ? 1 : -1;
    box(M.cream, .08, 5.17, z + side * .009, .48, .73, .025);
    box(M.teal, -.70, 4.64, z, .68, .065, .025);
    box(M.blush, -.85, 4.54, z, .85, .055, .025);
    for (let i = 0; i < 4; i++) for (const angle of [-16, 16]) {
      const y = 4.91 + i * .16, face = z + side * .028;
      const lace = box(M.butter, .08, y, face, .40, .037, .025);
      transform(lace, { rotZ: angle, about: [.08, y, face] });
    }
  }

  // Move the retained Korean marquee to the upper facade so the skate's silhouette stays unobstructed.
  roundedBox(M.navy, -.45, 3.26, 1.74, 3.46, .46, .16, .025, soft);
  atlasCell(M, 'sign', -.45, 3.26, 1.826, 3.33, .39);

  // Main street elevation: two shopfront displays and three small rink-room windows.
  const frontZ = 1.65;
  windowAt(M, -1.42, 1.31, frontZ, 1.18, .98, '+z', 'skates', false);
  windowAt(M, 1.00, 1.30, frontZ, .68, .96, '+z', 'rink', false);
  for (const [x, width] of [[-1.53, .68], [-.43, .70], .68].map((item) => Array.isArray(item) ? item : [item, .68]))
    windowAt(M, x, 2.55, frontZ, width, .66, '+z', null, true);

  // Striped projecting canopy over the larger skate display; supported and kept clear of the door.
  box(M.cream, -1.42, 1.94, 2.04, 1.48, .075, .58);
  box(M.wood, -1.42, 1.985, 1.77, 1.50, .08, .12);
  for (let i = 0; i < 8; i++) {
    const x = -2.13 + i * .203, color = i % 2 ? M.ivory : M.blush;
    const stripe = box(color, x, 1.94, 2.03, .203, .022, .55);
    transform(stripe, { rotX: 7, about: [x, 1.94, 2.03] });
    box(color, x, 1.865, 2.305, .203, .12, .035);
  }
  for (const x of [-2.08, -.76]) box(M.teal, x, 1.78, 1.92, .035, .035, .33);

  // Glass vestibule places the usable front door at (0, 2.4), with a step, push bar and warm sconce.
  const entrance = row.entrance || { x: 0, z: 2.4 };
  for (const s of [-1, 1]) {
    box(M.wall, entrance.x + s * .57, 1.16, 2.00, .12, 2.08, .77);
    box(M.teal, entrance.x + s * .57, .37, 2.00, .13, .30, .80);
  }
  box(M.navy, entrance.x, 1.18, 2.31, 1.04, 2.08, .10);
  box(M.ivory, entrance.x, 1.18, 2.355, .93, 1.96, .035);
  decal(M.glass, entrance.x, 1.23, 2.378, .80, 1.73, '+z');
  for (const x of [-.47, .47]) box(M.teal, entrance.x + x, 1.18, 2.377, .045, 2.02, .04);
  for (const y of [.22, 2.14]) box(M.teal, entrance.x, y, 2.377, .98, .05, .04);
  box(M.cream, entrance.x, .48, 2.377, .83, .17, .035);
  box(M.steel, entrance.x + .29, 1.15, 2.388, .035, .38, .02);
  for (const y of [1.00, 1.30]) box(M.steel, entrance.x + .29, y, 2.388, .05, .025, .02);
  atlasCell(M, 'open', entrance.x, 1.72, 2.389, .46, .20);
  box(M.stone, entrance.x, .19, 2.18, 1.20, .08, .38);
  box(M.cream, entrance.x, .245, 2.15, 1.12, .035, .22);
  box(M.stone, entrance.x, .28, 2.37, 1.03, .10, .06);
  // Shallow canopy and two warm door lights.
  roundedBox(M.navy, entrance.x, 2.31, 2.00, 1.28, .12, .72, .035, soft);
  for (let i = 0; i < 6; i++) {
    const x = entrance.x - .50 + i * .20;
    box(i % 2 ? M.ivory : M.mint, x, 2.378, 2.00, .20, .018, .66);
  }
  for (const x of [-.79, .79]) {
    box(M.navy, x, 2.00, 1.80, .16, .24, .10);
    box(M.butter, x, 2.00, 1.856, .09, .14, .025);
  }
  box(M.navy, -.78, 1.64, 1.76, .32, .20, .055);
  atlasCell(M, 'number', -.78, 1.64, 1.793, .27, .13);

  // Side and rear windows, drainpipes, rooftop water tank/vent and practical AC condenser.
  windowAt(M, -2.35, 2.50, -.30, .82, .66, '-x', 'locker', false);
  windowAt(M, 2.40, 1.55, -.82, .80, .78, '+x', 'rear', false);
  windowAt(M, -.95, 2.55, -1.85, .72, .62, '-z', null, true);
  windowAt(M, .30, 2.55, -1.85, .72, .62, '-z', null, true);
  // A practical back-of-house door and landing make the rear service elevation feel occupied.
  box(M.navy, -.30, 1.16, -1.88, .88, 2.00, .10);
  box(M.ivory, -.30, 1.16, -1.936, .78, 1.90, .035);
  decal(M.glass, -.30, 1.20, -1.959, .60, 1.64, '-z');
  for (const x of [-.67, .07]) box(M.teal, x, 1.16, -1.963, .04, 1.94, .03);
  for (const y of [.23, 2.09]) box(M.teal, -.30, y, -1.963, .80, .045, .03);
  box(M.steel, -.08, 1.12, -1.981, .03, .34, .018);
  atlasCell(M, 'number', -.30, 2.25, -1.968, .31, .14, '-z');
  box(M.stone, -.30, .20, -2.14, 1.02, .08, .34);
  box(M.cream, -.30, .245, -2.17, .94, .025, .20);

  for (const [x, z, height] of [[-2.33, 1.47, 3.18], [1.38, -1.80, 2.70], [2.34, .39, 2.35]]) {
    cylinder(M.teal, x, height / 2 + .16, z, .032, height, tube);
    for (const y of [.45, 1.55, 2.62]) if (y < height) box(M.ivory, x, y, z, .09, .035, .06);
    box(M.teal, x, .20, z + (z > 0 ? .06 : -.06), .06, .07, .13);
  }
  // Keep the little service tank behind the annex's restored disco mirror ball.
  cylinder(M.steel, 1.78, 2.99, -1.15, .27, .40, { ...tube, seg: 10 });
  cylinder(M.ivory, 1.78, 3.20, -1.15, .28, .06, { ...tube, seg: 10 });
  lathe(M.steel, 1.78, 3.23, -1.15, [[0, .27], [.08, .23], [.15, .12], [.17, .025]], 10);
  cylinder(M.teal, 1.78, 3.43, -1.15, .045, .22, tube);
  cylinder(M.navy, 1.78, 3.55, -1.15, .10, .035, tube);
  cylinder(M.butter, 1.78, 2.89, .03, .21, .20, { ...tube, seg: 12 });
  mirrorBall(M, 1.78, 3.30, .03, .40);
  // Side-mounted AC with a visible grille and two brackets.
  for (const z of [-1.12, -.47]) box(M.steel, 2.39, .90, z, .16, .06, .08);
  roundedBox(M.ivory, 2.37, 1.25, -.80, .27, .58, .84, .035, soft);
  cylinder(M.navy, 2.525, 1.25, -.82, .20, .035, { ...tube, axis: 'x', seg: 10 });
  cylinder(M.steel, 2.548, 1.25, -.82, .16, .018, { ...tube, axis: 'x', seg: 10 });
  cylinder(M.ivory, 2.562, 1.25, -.82, .035, .014, { ...tube, axis: 'x' });
  for (let i = 0; i < 5; i++) box(M.teal, 2.565, 1.12 + i * .065, -.82, .012, .015, .29);
  for (const z of [-1.8, -1.45]) box(M.steel, 2.40, 1.30, z, .09, .025, .025);

  // A small night-hours poster, potted greenery, bench and recycling bins bring the rink to the street.
  box(M.navy, 1.90, 1.24, .64, .62, .82, .075);
  atlasCell(M, 'poster', 1.90, 1.24, .682, .54, .73);
  planter(M, -2.14, 2.05, .80);
  planter(M, 2.08, .86, .72);
  // Compact waiting bench on the rear strip; feet and back are connected to its seat.
  for (const x of [-1.18, -.36]) for (const z of [-2.20, -2.04]) box(M.navy, x, .34, z, .045, .34, .045);
  for (let i = 0; i < 3; i++) box(M.wood, -.77, .53, -2.22 + i * .12, .98, .045, .09);
  for (const x of [-1.18, -.36]) box(M.navy, x, .70, -2.22, .045, .42, .045);
  for (const y of [.76, .90]) box(M.wood, -.77, y, -2.22, .98, .09, .035);
  for (const [x, color] of [[1.28, M.mint], [1.72, M.blush]]) {
    roundedBox(color, x, .42, 2.08, .34, .50, .34, .025, soft);
    box(M.navy, x, .69, 2.08, .37, .05, .37);
    box(M.ivory, x, .44, 2.257, .19, .11, .018);
  }
  // Low bicycle stand at the front-right edge, open enough to avoid obscuring the entrance.
  for (const x of [1.95, 2.28]) {
    cylinder(M.steel, x, .34, 1.92, .025, .62, { ...tube, axis: 'y' });
    const hoop = box(M.steel, x, .58, 1.92, .045, .46, .28);
    transform(hoop, { rotX: 90, about: [x, .58, 1.92] });
  }

  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Roller rink exceeds the town point budget: ${points}`);
  return { materials, textures, bake: { rays: 48, far: 1.0, strength: .42 } };
}

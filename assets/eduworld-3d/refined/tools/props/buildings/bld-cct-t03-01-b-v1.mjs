import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, roofTexture, glassTexture, concreteTexture, drawing } from '../../style.mjs';

const rgb = c => c.map(v => v / 255);
const solid = (name, c) => ({ name, color: [...rgb(c), 1] });
const hex = c => `#${c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const M = { wall: 0, roof: 1, glass: 2, stone: 3, sign: 4, room: 5 };

function polygon(material, points) {
  const a = points[0], b = points[1], c = points[2];
  const ab = b.map((v, i) => v - a[i]), ac = c.map((v, i) => v - a[i]);
  const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
  const l = Math.hypot(...n) || 1, normal = n.map(v => v / l);
  const positions = points.flat(), normals = points.flatMap(() => normal), uvs = points.flatMap(([x, , z]) => [x, z]);
  const indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions, normals, uvs, indices,
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(v => v[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(v => v[k]))) } };
  allParts().push(part);
  return part;
}

function crop(material, x, y, z, w, h, facing, tile, atlas = 512) {
  const p = decal(material, x, y, z, w, h, facing);
  const [u, v, tw, th] = tile.map(n => n / atlas);
  p.uvs = [u, v + th, u + tw, v + th, u + tw, v, u, v];
  return p;
}

function frontWindow(x, y, w, h, z, tile, mullion = true) {
  box(M.dark, x, y, z + 0.025, w + 0.12, h + 0.12, 0.045);
  decal(M.glass, x, y, z + 0.057, w, h, '+z');
  if (tile) crop(M.room, x, y - h * 0.16, z + 0.063, w * 0.78, h * 0.48, '+z', tile, 256);
  for (const sx of [-1, 1]) box(M.ivory, x + sx * (w / 2 + 0.025), y, z + 0.085, 0.065, h + 0.13, 0.055);
  for (const sy of [-1, 1]) box(M.ivory, x, y + sy * (h / 2 + 0.025), z + 0.085, w + 0.13, 0.065, 0.055);
  if (mullion) box(M.sage, x, y, z + 0.092, 0.035, h, 0.025);
  box(M.sand, x, y - h / 2 - 0.10, z + 0.11, w + 0.24, 0.12, 0.20);
}

function backWindow(x, y, w, h, z, tile = null) {
  box(M.dark, x, y, z - 0.025, w + 0.12, h + 0.12, 0.045);
  decal(M.glass, x, y, z - 0.057, w, h, '-z');
  if (tile) crop(M.room, x, y - h * 0.15, z - 0.063, w * 0.78, h * 0.48, '-z', tile, 256);
  for (const sx of [-1, 1]) box(M.ivory, x + sx * (w / 2 + 0.025), y, z - 0.085, 0.065, h + 0.13, 0.055);
  for (const sy of [-1, 1]) box(M.ivory, x, y + sy * (h / 2 + 0.025), z - 0.085, w + 0.13, 0.065, 0.055);
  box(M.sand, x, y - h / 2 - 0.10, z - 0.11, w + 0.24, 0.12, 0.20);
}

function sideWindow(x, y, z, w, h, sign) {
  const face = sign > 0 ? '+x' : '-x';
  box(M.dark, x + sign * 0.025, y, z, 0.045, h + 0.12, w + 0.12);
  decal(M.glass, x + sign * 0.057, y, z, h, w, face);
  for (const sz of [-1, 1]) box(M.ivory, x + sign * 0.085, y, z + sz * (w / 2 + 0.025), 0.055, h + 0.13, 0.065);
  for (const sy of [-1, 1]) box(M.ivory, x + sign * 0.085, y + sy * (h / 2 + 0.025), z, 0.055, 0.065, w + 0.13);
  box(M.sand, x + sign * 0.11, y - h / 2 - 0.10, z, 0.20, 0.12, w + 0.24);
}

function clockFace(x, y, z, facing) {
  const axis = facing === '+z' || facing === '-z' ? 'z' : 'x';
  const dir = facing[0] === '+' ? 1 : -1;
  cylinder(M.teal, x, y, z, 0.36, 0.045, { axis, seg: 16, res: 1 });
  cylinder(M.ivory, x + (axis === 'x' ? dir * 0.03 : 0), y, z + (axis === 'z' ? dir * 0.03 : 0), 0.30, 0.035, { axis, seg: 16, res: 1 });
  const off = axis === 'z' ? [0, 0, dir * 0.055] : [dir * 0.055, 0, 0];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    box(M.charcoal, x + Math.sin(a) * 0.245 + off[0], y + Math.cos(a) * 0.245, z + Math.sin(a) * 0.245 * 0 + off[2], i % 3 ? 0.026 : 0.04, i % 3 ? 0.026 : 0.04, 0.018);
  }
  box(M.charcoal, x + off[0], y + 0.065, z + off[2], 0.028, 0.17, 0.025);
  box(M.charcoal, x + 0.055 + off[0], y, z + off[2], 0.13, 0.028, 0.025);
}

function planter(x, z, scale = 1) {
  const w = 0.52 * scale;
  roundedBox(M.clay, x, 0.25 * scale, z, w, 0.48 * scale, w * 0.78, 0.055 * scale, { seg: 1, res: 0.45 });
  box(M.dark, x, 0.48 * scale, z, w * 0.78, 0.035, w * 0.58);
  for (let i = 0; i < 5; i++) {
    const dx = (i - 2) * 0.11 * scale;
    const leaf = roundedBox(i % 2 ? M.mint : M.sage, x + dx, 0.69 * scale + (i % 2) * 0.08, z + (i % 2) * 0.04, 0.12 * scale, 0.40 * scale, 0.11 * scale, 0.035, { seg: 1, res: 0.45 });
    transform(leaf, { rotZ: (i - 2) * 8, about: [x + dx, 0.68 * scale, z] });
  }
  box(M.blush, x - 0.12 * scale, 0.91 * scale, z + 0.03, 0.09 * scale, 0.09 * scale, 0.09 * scale);
  box(M.butter, x + 0.12 * scale, 0.88 * scale, z - 0.02, 0.08 * scale, 0.08 * scale, 0.08 * scale);
}

function bench(x, z) {
  for (let i = -1; i <= 1; i++) box(M.wood, x + i * 0.36, 0.48, z, 0.31, 0.075, 0.42);
  box(M.wood, x, 0.87, z - 0.17, 1.22, 0.52, 0.07);
  for (const dx of [-0.48, 0.48]) {
    box(M.metal, x + dx, 0.25, z, 0.06, 0.50, 0.40);
    box(M.metal, x + dx, 0.83, z - 0.15, 0.06, 0.63, 0.06);
  }
}

export default async function make(row) {
  const { w: W, d: D, h: H, entrance } = row;
  const wall = P.cream, roof = [109, 129, 135], stone = P.warmGrey;
  const signSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#fbf7ea"/>
    <rect x="5" y="5" width="502" height="68" rx="14" fill="#557d7d" stroke="#e7d3a7" stroke-width="6"/>
    <text x="256" y="48" font-family="WenQuanYi Zen Hei" font-size="38" font-weight="bold" fill="#fffaf0" text-anchor="middle">솔빛역</text>
    <text x="256" y="65" font-family="WenQuanYi Zen Hei" font-size="12" fill="#f0dea0" text-anchor="middle">마을과 함께 걷는 작은 역</text>
    <rect x="8" y="120" width="240" height="128" rx="8" fill="#eef3ed" stroke="#719898" stroke-width="5"/>
    <text x="128" y="151" font-family="WenQuanYi Zen Hei" font-size="22" font-weight="bold" fill="#527b7b" text-anchor="middle">열차 시각표</text>
    <g font-family="WenQuanYi Zen Hei" font-size="16" fill="#514e47"><text x="24" y="181">07:10  읍내</text><text x="24" y="205">09:35  바닷길</text><text x="24" y="229">14:20  산마을</text></g>
    <rect x="264" y="120" width="240" height="128" rx="8" fill="#f3e5c6" stroke="#c69d61" stroke-width="5"/>
    <text x="384" y="151" font-family="WenQuanYi Zen Hei" font-size="22" font-weight="bold" fill="#655849" text-anchor="middle">매표 · 안내</text>
    <text x="384" y="187" font-family="WenQuanYi Zen Hei" font-size="18" fill="#655849" text-anchor="middle">작은 여행의 시작</text>
    <text x="384" y="221" font-family="WenQuanYi Zen Hei" font-size="18" fill="#557d7d" text-anchor="middle">역무실 02</text>
  </svg>`;
  const roomSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#e8e5d5"/>
    <rect x="0" y="0" width="126" height="126" fill="#d8e4e4"/><rect x="5" y="8" width="116" height="73" fill="#b8d3df"/>
    <path d="M8 72h110" stroke="#f8f4e8" stroke-width="5"/><rect x="12" y="88" width="102" height="29" fill="#a77c55"/>
    <rect x="21" y="69" width="23" height="20" fill="#edd9ab"/><rect x="51" y="71" width="47" height="18" fill="#f6edda"/>
    <rect x="130" y="0" width="126" height="126" fill="#f1e7d3"/><rect x="139" y="12" width="108" height="56" fill="#fbf7ea" stroke="#6d9293" stroke-width="4"/>
    <text x="193" y="36" font-family="WenQuanYi Zen Hei" font-size="15" fill="#557d7d" text-anchor="middle">표 파는 곳</text><path d="M148 46h88M148 55h71" stroke="#c7bca7" stroke-width="3"/>
    <rect x="148" y="76" width="90" height="39" fill="#b58c61"/><rect x="152" y="80" width="82" height="29" fill="#f7eacb"/>
    <rect x="0" y="130" width="126" height="126" fill="#e1e8df"/><rect x="9" y="139" width="108" height="64" fill="#c3d9e0"/>
    <path d="M14 194h98" stroke="#faf5e8" stroke-width="4"/><rect x="21" y="207" width="84" height="34" fill="#a9825d"/>
    <rect x="130" y="130" width="126" height="126" fill="#f1eee4"/><rect x="138" y="139" width="110" height="73" fill="#f8f6ed" stroke="#a9b7a5" stroke-width="3"/>
    <path d="M147 157h92M147 172h92M147 187h92M180 147v54M211 147v54" stroke="#8aa7a4" stroke-width="3"/>
    <path d="M32 244v-25m0 8l-11-8m11 15l11-10m150 0v-22m0 7l-9-8m9 13l9-8" stroke="#6e9b78" stroke-width="5" stroke-linecap="round"/>
  </svg>`;
  const textures = [
    await plasterTexture(wall, { seed: 163, size: 256 }),
    await roofTexture(roof, { rows: 5, seed: 167, size: 128 }),
    await glassTexture({ tint: P.sky, curtain: P.ivory, seed: 173, size: 128 }),
    await concreteTexture(stone, { joint: 1.1, seed: 179, size: 128 }),
    await drawing(signSvg, 512, 256),
    await drawing(roomSvg, 256, 256),
  ];
  const materials = [
    { name: 'Warm cream station plaster', texture: 0 },
    { name: 'Blue slate hipped roof', texture: 1 },
    { name: 'Opaque station glazing', texture: 2 },
    { name: 'Speckled platform stone', texture: 3 },
    { name: 'Solbit station lettering and timetable', texture: 4 },
    { name: 'Ticket room and waiting hall glimpses', texture: 5 },
    solid('Ivory trim', P.ivory), solid('Sea-glass green', P.teal), solid('Soft sage canopy', P.sage),
    solid('Dark window recess', P.navy), solid('Slate edge', roof), solid('Charcoal clock and hardware', P.charcoal),
    solid('Pale stone sill', P.sand), solid('Oak seating', [186, 143, 98]), solid('Galvanized metal', P.steel),
    solid('Warm lamp', P.butter), solid('Clay planters', P.clay), solid('Mint foliage', P.mint),
    solid('Sage leaves', P.sage), solid('Blush flower', P.blush), solid('Butter flower', P.butter),
    solid('Entry door', [87, 128, 127]), solid('Golden handle', P.brass), solid('Safety yellow', P.butter),
  ];
  Object.assign(M, { ivory: 6, teal: 7, sage: 8, dark: 9, slate: 10, charcoal: 11, sand: 12, wood: 13, metal: 14,
    lamp: 15, clay: 16, mint: 17, leaf: 18, blush: 19, butter: 20, door: 21, brass: 22, yellow: 23 });

  const zf = D / 2 - 0.68, zb = -D / 2 + 0.55, bodyDepth = zf - zb;
  const bodyFront = zf, bodyBack = zb, doorX = entrance?.x ?? 0;
  // Long single-storey waiting hall and attached service wing share the original low station silhouette.
  box(M.stone, 0, 0.08, 0, W, 0.16, D, { uv: 1.5, res: 1.5 });
  box(M.stone, 0, 0.31, 0, W - 0.22, 0.30, D - 0.24);
  // The expanded version has a long waiting hall and a shallow-forward service wing.
  box(M.wall, -1.10, 1.94, (bodyFront + bodyBack) / 2, 8.30, 3.12, bodyDepth, { uv: 2.0, res: 1.0 });
  const wingFront = 3.52, wingBack = -2.82;
  box(M.wall, 4.08, 1.84, (wingFront + wingBack) / 2, 2.10, 2.92, wingFront - wingBack, { uv: 1.8 });
  for (const x of [-5.22, 5.22]) {
    box(M.ivory, x, 1.88, 0, 0.16, 3.05, 6.42);
    box(M.stone, x, 0.48, 0, 0.19, 0.40, 6.48);
  }
  box(M.sand, 0, 0.56, bodyFront + 0.015, W - 0.56, 0.12, 0.12);
  box(M.sand, 0, 0.56, bodyBack - 0.015, W - 0.56, 0.12, 0.12);

  // Broad low hipped slate roof, with a short ridge and a small offset in the service wing eaves.
  const ex = W / 2, ez = D / 2, y0 = 3.56, ridgeY = 4.52, ridgeHalf = 3.36;
  box(M.roof, 0, y0 - 0.06, 0, W, 0.14, D, { uv: 1.8 });
  polygon(M.roof, [[-ex, y0, ez], [ex, y0, ez], [ridgeHalf, ridgeY, 0], [-ridgeHalf, ridgeY, 0]]);
  polygon(M.roof, [[ex, y0, -ez], [-ex, y0, -ez], [-ridgeHalf, ridgeY, 0], [ridgeHalf, ridgeY, 0]]);
  polygon(M.roof, [[ex, y0, ez], [ex, y0, -ez], [ridgeHalf, ridgeY, 0]]);
  polygon(M.roof, [[-ex, y0, -ez], [-ex, y0, ez], [-ridgeHalf, ridgeY, 0]]);
  box(M.slate, 0, y0 - 0.015, ez - 0.055, W - 0.05, 0.10, 0.11);
  box(M.slate, 0, y0 - 0.015, -ez + 0.055, W - 0.05, 0.10, 0.11);
  for (const x of [-ex + 0.055, ex - 0.055]) box(M.slate, x, y0 - 0.015, 0, 0.11, 0.10, D - 0.10);
  box(M.roof, 0, ridgeY + 0.025, 0, ridgeHalf * 2, 0.10, 0.20);
  for (let x = -4.5; x <= 4.51; x += 1.5) {
    // Slim raised seams follow the broad roof slopes, visible as calm station-roof ribbing.
    const seamLength = Math.hypot(ez - 0.04, ridgeY - y0 - 0.01);
    const seamF = box(M.slate, 0, 0, 0, 0.025, 0.025, seamLength);
    transform(seamF, { rotX: Math.atan2(ridgeY - y0 - 0.01, ez - 0.04) * 180 / Math.PI, move: [x, y0 + (ridgeY - y0) / 2 + 0.02, (ez - 0.02) / 2] });
    const seamB = box(M.slate, 0, 0, 0, 0.025, 0.025, seamLength);
    transform(seamB, { rotX: -Math.atan2(ridgeY - y0 - 0.01, ez - 0.04) * 180 / Math.PI, move: [x, y0 + (ridgeY - y0) / 2 + 0.02, -(ez - 0.02) / 2] });
  }

  // Clock tower, a defining feature of the original station; matching clocks look to the street and the tracks.
  const tx = -3.38, tz = 0.12, tw = 1.38;
  box(M.wall, tx, 4.93, tz, tw, 1.10, tw, { uv: 1.4 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.ivory, tx + sx * (tw / 2 - 0.045), 4.93, tz + sz * (tw / 2 - 0.045), 0.09, 1.08, 0.09);
  box(M.slate, tx, 5.50, tz, tw + 0.20, 0.12, tw + 0.20);
  const capBaseY = 5.56, capTopY = H;
  const cb = (tw + 0.38) / 2, ct = 0.22 / 2;
  const base = [[tx-cb,capBaseY,tz-cb],[tx+cb,capBaseY,tz-cb],[tx+cb,capBaseY,tz+cb],[tx-cb,capBaseY,tz+cb]];
  const top = [[tx-ct,capTopY,tz-ct],[tx+ct,capTopY,tz-ct],[tx+ct,capTopY,tz+ct],[tx-ct,capTopY,tz+ct]];
  for (const [a,b] of [[3,2],[2,1],[1,0],[0,3]]) polygon(M.roof, [base[a], base[b], top[b], top[a]]);
  box(M.roof, tx, H - 0.025, tz, 0.24, 0.05, 0.24);
  clockFace(tx, 4.91, tz + tw / 2 + 0.015, '+z');
  clockFace(tx, 4.91, tz - tw / 2 - 0.015, '-z');

  // Continuous sage platform canopy and its original green fascia; four posts leave a clear central approach.
  box(M.sage, 0, 2.91, 3.34, W - 0.34, 0.18, 1.12);
  box(M.teal, 0, 2.70, 3.84, W - 0.36, 0.42, 0.10);
  box(M.ivory, 0, 2.48, 3.82, W - 0.38, 0.055, 0.105);
  for (const x of [-5.03, -2.58, 2.72, 5.02]) {
    box(M.teal, x, 1.48, 3.71, 0.12, 2.70, 0.12);
    box(M.stone, x, 0.18, 3.71, 0.22, 0.12, 0.22);
    box(M.ivory, x, 2.79, 3.71, 0.18, 0.10, 0.18);
  }
  // Station title on the canopy fascia, mounted above rather than replacing its green front band.
  box(M.dark, 0, 3.08, 3.88, 3.80, 0.54, 0.045);
  box(M.teal, 0, 3.08, 3.905, 3.70, 0.48, 0.025);
  crop(M.sign, 0, 3.08, 3.948, 3.52, 0.42, '+z', [0, 0, 512, 72]);

  // The front room arrangement: ticket counter, waiting-room windows and an attached service wing.
  frontWindow(-3.42, 1.62, 1.82, 1.25, bodyFront, [0, 0, 126, 126]);
  frontWindow(-1.06, 1.63, 1.30, 1.32, bodyFront, [130, 0, 126, 126]);
  frontWindow(2.34, 1.65, 1.66, 1.40, bodyFront, [0, 130, 126, 126]);
  frontWindow(4.38, 1.62, 1.10, 1.25, wingFront, [130, 130, 126, 126], false);
  // Ticket-office ledge and rail below the service window.
  box(M.wood, -3.42, 1.06, bodyFront + 0.18, 1.90, 0.10, 0.27);
  box(M.teal, -3.42, 1.32, bodyFront + 0.105, 0.08, 0.28, 0.04);
  crop(M.sign, -3.42, 2.52, bodyFront + 0.06, 0.92, 0.48, '+z', [264, 120, 240, 128]);
  // A framed departure board and a little public notice are readable at street scale.
  box(M.teal, -4.66, 1.94, bodyFront + 0.12, 1.36, 0.86, 0.08);
  box(M.ivory, -4.66, 1.94, bodyFront + 0.17, 1.28, 0.78, 0.025);
  crop(M.sign, -4.66, 1.94, bodyFront + 0.19, 1.22, 0.72, '+z', [8, 120, 240, 128]);
  box(M.sand, 4.83, 2.38, bodyFront + 0.13, 0.82, 0.30, 0.09);
  crop(M.sign, 4.83, 2.38, bodyFront + 0.18, 0.76, 0.24, '+z', [264, 120, 240, 128]);

  // Compact enclosed entrance vestibule; its door face is aligned to the catalog approach point.
  for (const sx of [-1, 1]) {
    box(M.wall, doorX + sx * 0.79, 1.47, bodyFront + 0.29, 0.14, 2.48, 0.70, { uv: 1.4 });
    box(M.ivory, doorX + sx * 0.79, 1.48, bodyFront + 0.55, 0.035, 2.10, 0.045);
  }
  box(M.sage, doorX, 2.73, bodyFront + 0.25, 1.82, 0.15, 0.84);
  box(M.teal, doorX, 2.61, bodyFront + 0.55, 1.84, 0.12, 0.09);
  const doorZ = entrance?.z ?? D / 2;
  // Flat façade details sit on the actual entrance plane; the portico and steps remain within the centered footprint.
  decal(M.teal, doorX, 1.19, doorZ, 1.48, 2.28, '+z');
  decal(M.ivory, doorX - 0.77, 1.20, doorZ, 0.10, 2.38, '+z');
  decal(M.ivory, doorX + 0.77, 1.20, doorZ, 0.10, 2.38, '+z');
  decal(M.ivory, doorX, 2.40, doorZ, 1.62, 0.12, '+z');
  decal(M.glass, doorX, 1.68, doorZ + 0.002, 0.94, 1.04, '+z');
  decal(M.ivory, doorX, 1.68, doorZ + 0.004, 0.035, 1.08, '+z');
  decal(M.ivory, doorX, 1.13, doorZ + 0.004, 0.94, 0.05, '+z');
  decal(M.door, doorX, 0.62, doorZ + 0.004, 1.30, 0.92, '+z');
  decal(M.metal, doorX + 0.43, 1.18, doorZ + 0.006, 0.045, 0.24, '+z');
  decal(M.brass, doorX + 0.43, 1.18, doorZ + 0.008, 0.06, 0.06, '+z');
  decal(M.lamp, doorX - 1.02, 2.18, doorZ - 0.13, 0.15, 0.23, '+z');
  decal(M.teal, doorX + 1.02, 2.18, doorZ - 0.13, 0.15, 0.23, '+z');
  crop(M.sign, doorX, 2.61, bodyFront + 0.82, 0.95, 0.25, '+z', [264, 120, 240, 128]);
  for (const [y, z, w, d] of [[0.12, 3.54, 1.92, 0.48], [0.22, 3.66, 1.72, 0.38], [0.32, 3.77, 1.52, 0.30]]) {
    box(M.stone, doorX, y, z, w, 0.10, d);
  }
  box(M.dark, doorX, 0.39, 3.82, 1.30, 0.03, 0.18);

  // Timber waiting bench, low planters and a neat pair of ticket-hall bins under the canopy.
  bench(-2.45, 3.23);
  planter(-4.65, 3.19, 0.95);
  planter(4.62, 3.18, 0.92);
  for (const [x, color] of [[-1.18, M.mint], [1.30, M.butter]]) {
    roundedBox(color, x, 0.43, 3.29, 0.42, 0.70, 0.40, 0.045, { seg: 1, res: 0.5 });
    box(M.ivory, x, 0.81, 3.29, 0.46, 0.08, 0.44);
    box(M.teal, x, 0.48, 3.505, 0.20, 0.18, 0.02);
  }
  for (const x of [-0.66, 0.61]) {
    cylinder(M.metal, x, 0.42, 3.42, 0.18, 0.78, { seg: 10, res: 0.7 });
    cylinder(M.ivory, x, 0.83, 3.42, 0.19, 0.06, { seg: 10, res: 0.7 });
    box(M.dark, x, 0.50, 3.60, 0.16, 0.055, 0.02);
  }
  // A town bicycle waits beneath the canopy beside the extension wing.
  const bikeZ = 3.28, rearX = 3.08, frontX = 3.96;
  for (const x of [rearX, frontX]) {
    cylinder(M.dark, x, 0.31, bikeZ, 0.27, 0.045, { axis: 'z', seg: 10, res: 0.7 });
    cylinder(M.metal, x, 0.31, bikeZ + 0.026, 0.045, 0.055, { axis: 'z', seg: 8, res: 0.7 });
  }
  const frameA = box(M.teal, (rearX + 3.43) / 2, 0.47, bikeZ, 0.53, 0.038, 0.035);
  transform(frameA, { rotZ: 31, about: [(rearX + 3.43) / 2, 0.47, bikeZ] });
  const frameB = box(M.teal, (3.43 + frontX) / 2, 0.49, bikeZ, 0.62, 0.038, 0.035);
  transform(frameB, { rotZ: -16, about: [(3.43 + frontX) / 2, 0.49, bikeZ] });
  const frameC = box(M.teal, (rearX + frontX) / 2, 0.34, bikeZ, 0.48, 0.036, 0.035);
  box(M.dark, 3.40, 0.77, bikeZ, 0.28, 0.06, 0.11);
  box(M.metal, 4.03, 0.73, bikeZ, 0.08, 0.045, 0.34);
  box(M.dark, 3.94, 0.78, bikeZ, 0.36, 0.045, 0.04);
  // Two warm porch lamps light the entry after dusk.
  for (const x of [-1.64, 1.74]) {
    box(M.dark, x, 2.55, 3.80, 0.24, 0.34, 0.08);
    roundedBox(M.lamp, x, 2.53, 3.85, 0.15, 0.22, 0.035, 0.018, { seg: 1, res: 0.5 });
  }

  // Side and rear openings, slim downpipes, and an outdoor condenser tucked beside the service wing.
  for (const z of [-1.82, 2.22]) {
    sideWindow(5.20, 1.62, z, 1.28, 1.25, 1);
    sideWindow(-5.20, 1.64, z, 1.20, 1.18, -1);
  }
  for (const x of [-3.75, -1.25, 1.45, 3.82]) backWindow(x, 1.62, 1.34, 1.23, x > 3 ? wingBack : bodyBack, [130, 0, 126, 126]);
  // Rear staff door, with its own lit landing and small room number.
  box(M.ivory, 0.18, 1.13, bodyBack - 0.08, 1.16, 2.12, 0.07);
  box(M.teal, 0.18, 1.14, bodyBack - 0.125, 0.97, 1.98, 0.035);
  decal(M.glass, 0.18, 1.70, bodyBack - 0.15, 0.63, 0.72, '-z');
  box(M.brass, 0.48, 1.12, bodyBack - 0.15, 0.04, 0.22, 0.025);
  box(M.stone, 0.18, 0.12, bodyBack - 0.28, 1.30, 0.16, 0.32);
  crop(M.sign, 0.18, 2.36, bodyBack - 0.08, 0.55, 0.23, '-z', [264, 120, 240, 128]);

  for (const x of [-5.12, 5.12]) {
    cylinder(M.metal, x, 1.80, 3.16, 0.035, 3.22, { seg: 8, res: 0.9 });
    cylinder(M.metal, x + (x > 0 ? -0.12 : 0.12), 3.40, 3.16, 0.035, 0.24, { axis: 'x', seg: 8, res: 0.9 });
    for (const y of [0.62, 1.82, 2.76]) box(M.slate, x, y, 3.16, 0.10, 0.05, 0.08);
  }
  const acx = 5.20, acz = -1.30;
  box(M.metal, 5.23, 1.15, acz, 0.38, 0.08, 0.88);
  box(M.ivory, acx, 1.56, acz, 0.42, 0.68, 0.82);
  cylinder(M.dark, 5.43, 1.56, acz, 0.24, 0.035, { axis: 'x', seg: 12, res: 0.8 });
  cylinder(M.metal, 5.455, 1.56, acz, 0.18, 0.025, { axis: 'x', seg: 12, res: 0.8 });
  for (let i = -2; i <= 2; i++) box(M.dark, 5.47, 1.56 + i * 0.06, acz, 0.018, 0.022, 0.34);
  for (const [x, z] of [[-1.20, -1.65], [1.90, -1.30]]) {
    const roofY = y0 + (ridgeY - y0) * (1 - Math.abs(z) / ez);
    cylinder(M.dark, x, roofY + 0.04, z, 0.13, 0.08, { seg: 8, res: 0.8 });
    cylinder(M.metal, x, roofY + 0.22, z, 0.075, 0.28, { seg: 8, res: 0.8 });
    box(M.dark, x, roofY + 0.39, z, 0.24, 0.035, 0.22);
  }
  // A rooftop water tank is planted on the slope, with a visible curb and short vent cap.
  const tankX = 1.78, tankZ = -0.82, tankY = y0 + (ridgeY - y0) * (1 - Math.abs(tankZ) / ez);
  box(M.slate, tankX, tankY + 0.045, tankZ, 0.92, 0.09, 0.84);
  roundedBox(M.ivory, tankX, tankY + 0.43, tankZ, 0.78, 0.72, 0.70, 0.10, { seg: 2, res: 0.4 });
  box(M.teal, tankX, tankY + 0.81, tankZ, 0.84, 0.08, 0.76);
  cylinder(M.metal, tankX, tankY + 0.96, tankZ, 0.055, 0.22, { seg: 8, res: 0.8 });

  return { materials, textures, bake: { rays: 48, far: 1.0, strength: 0.42 } };
}

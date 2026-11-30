// 도시택배 집배송센터 B: retain the low, broad gabled warehouse, its shallow
// front loading apron and the original far-left public entrance.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, concreteTexture, metalTexture,
  glassTexture, drawing,
} from '../../style.mjs';

const rgba = (c, k = 1) => [...c.map(v => Math.min(255, v * k) / 255), 1];
const css = (c, k = 1) => `rgb(${c.map(v => Math.round(v * k)).join(',')})`;
const soft = { seg: 1, res: 1.8, uv: 1 };

function atlasPatch(material, x, y, z, w, h, facing, rect, atlasW = 512, atlasH = 512) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / atlasW, (v + rh) / atlasH, (u + rw) / atlasW, (v + rh) / atlasH,
    (u + rw) / atlasW, v / atlasH, u / atlasW, v / atlasH];
  return p;
}

function signAtlas() {
  const cells = ['01 접수', '02 분류', '03 배송', '14-2', '영업중', '픽업 · 반품', '택배 보관', '분리 배출'];
  const badges = cells.map((text, i) => {
    const x = 4 + (i % 4) * 126, y = 105 + Math.floor(i / 4) * 47;
    const bg = i === 4 ? css(P.teal) : css(P.ivory), fg = i === 4 ? css(P.ivory) : css(P.navy);
    return `<rect x="${x}" y="${y}" width="120" height="39" rx="6" fill="${bg}" stroke="${css(P.mint)}" stroke-width="2"/>
      <text x="${x + 60}" y="${y + 27}" text-anchor="middle" font-size="19" fill="${fg}">${text}</text>`;
  }).join('');
  const barcode = Array.from({ length: 27 }, (_, i) => `<rect x="${12 + i * 5}" y="236" width="${i % 4 === 0 ? 3 : 1.5}" height="27" fill="${css(P.charcoal)}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${css(P.navy)}"/>
    <rect x="4" y="4" width="504" height="91" rx="11" fill="${css(P.teal)}" stroke="${css(P.ivory)}" stroke-width="4"/>
    <path d="M21 30 42 18 63 30 63 57 42 69 21 57Z M21 30 42 43 63 30 M42 43V69 M31 24 53 37" fill="none" stroke="${css(P.ivory)}" stroke-width="3" stroke-linejoin="round"/>
    <text x="282" y="45" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="37" fill="${css(P.ivory)}">도시택배 집배송센터</text>
    <text x="280" y="76" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="${css(P.mint)}">동네 소포 · 분류 · 가까운 배송</text>
    <rect x="460" y="15" width="35" height="54" rx="7" fill="${css(P.ivory)}"/>
    <text x="477" y="53" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="32" fill="${css(P.navy)}">B</text>
    <g font-family="WenQuanYi Zen Hei">${badges}</g>
    <rect x="5" y="213" width="158" height="74" rx="7" fill="${css(P.ivory)}"/>
    <text x="84" y="232" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="${css(P.charcoal)}">도시택배 · 발송 안내</text>
    ${barcode}
    <text x="84" y="279" text-anchor="middle" font-size="12" fill="${css(P.charcoal)}">T14  ·  B동</text>
    <rect x="174" y="213" width="164" height="74" rx="7" fill="${css(P.cream)}"/>
    <text x="256" y="244" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="${css(P.navy)}">09:00 – 18:00</text>
    <text x="256" y="272" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="${css(P.teal)}">월–토 · 택배 접수</text>
    <rect x="349" y="213" width="158" height="74" rx="7" fill="${css(P.mint)}"/>
    <text x="428" y="244" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="${css(P.navy)}">마을의 소포를</text>
    <text x="428" y="272" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="${css(P.navy)}">정성껏 전해요</text>
    <rect x="7" y="305" width="498" height="190" rx="9" fill="${css(P.cream)}"/>
    <text x="256" y="337" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="${css(P.navy)}">안전하게 맡기고, 편하게 받아요</text>
    <path d="M54 382h72v66H54z M54 382l36-22 36 22 M72 397h36v51H72z" fill="${css(P.sand)}" stroke="${css(P.teal)}" stroke-width="4"/>
    <path d="M90 360v33m-14-20 14-13 14 13" fill="none" stroke="${css(P.navy)}" stroke-width="4"/>
    <path d="M180 385h256v9H180z M196 394v58m204-58v58" fill="none" stroke="${css(WOODS.oak.base)}" stroke-width="8"/>
    <rect x="205" y="350" width="42" height="34" fill="${css(P.peach)}"/><path d="M226 350v34" stroke="${css(P.cream)}" stroke-width="5"/>
    <rect x="257" y="355" width="48" height="29" fill="${css(P.sand)}"/><path d="M281 355v29" stroke="${css(P.cream)}" stroke-width="5"/>
    <rect x="317" y="343" width="45" height="41" fill="${css(P.butter)}"/><path d="M339 343v41" stroke="${css(P.cream)}" stroke-width="5"/>
    <text x="386" y="428" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${css(P.teal)}">접수 · 분류 · 배송</text>
    <text x="386" y="455" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="${css(P.navy)}">오늘도 안전 운행</text>
  </svg>`;
}

function roomAtlas() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${css(P.sky)}"/>
    <rect y="148" width="256" height="108" fill="${css(P.sand)}"/>
    <rect x="12" y="21" width="232" height="115" rx="4" fill="${css(P.cream)}" stroke="${css(P.navy)}" stroke-width="5"/>
    <path d="M18 72h220 M92 24v109 M164 24v109" stroke="${css(P.teal)}" stroke-width="5"/>
    <rect x="24" y="39" width="53" height="29" fill="${css(P.peach)}"/><path d="M50 39v29" stroke="${css(P.ivory)}" stroke-width="4"/>
    <rect x="107" y="37" width="46" height="30" fill="${css(P.butter)}"/><path d="M130 37v30" stroke="${css(P.ivory)}" stroke-width="4"/>
    <rect x="178" y="43" width="48" height="25" fill="${css(P.sage)}"/><path d="M201 43v25" stroke="${css(P.ivory)}" stroke-width="4"/>
    <rect x="23" y="88" width="62" height="38" fill="${css(P.sand)}"/><path d="M54 88v38" stroke="${css(P.ivory)}" stroke-width="4"/>
    <rect x="107" y="83" width="47" height="43" fill="${css(P.peach)}"/><path d="M131 83v43" stroke="${css(P.ivory)}" stroke-width="4"/>
    <rect x="178" y="91" width="48" height="35" fill="${css(P.butter)}"/><path d="M202 91v35" stroke="${css(P.ivory)}" stroke-width="4"/>
    <path d="M0 148h256 M0 167h256" stroke="${css(P.ivory)}" stroke-width="5"/>
    <rect x="20" y="183" width="94" height="58" rx="3" fill="${css(P.teal)}"/>
    <rect x="27" y="190" width="80" height="9" fill="${css(P.ivory)}"/><rect x="27" y="207" width="80" height="9" fill="${css(P.ivory)}"/>
    <rect x="27" y="224" width="80" height="9" fill="${css(P.ivory)}"/>
    <rect x="140" y="187" width="89" height="51" rx="4" fill="${css(P.navy)}"/>
    <rect x="148" y="194" width="73" height="24" fill="${css(P.sky)}"/><path d="M156 232h56" stroke="${css(WOODS.oak.base)}" stroke-width="7"/>
    <path d="M0 14 66 0h17L0 89m82 169 99-116h14L115 256" fill="${css(P.white)}" opacity=".22"/>
  </svg>`;
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row, ex = row.entrance.x, ez = row.entrance.z;
  const materials = [], textures = [], M = {};
  const color = (key, c, k = 1) => { M[key] = materials.push({ name: key, color: rgba(c, k) }) - 1; };
  const texture = async (key, source) => {
    textures.push(await source);
    M[key] = materials.push({ name: key, texture: textures.length - 1 }) - 1;
  };
  await texture('Warm cream rendered masonry', plasterTexture(P.cream, { seed: 193, size: 256 }));
  await texture('Pale speckled dock concrete', concreteTexture(P.sand, { seed: 197, joint: 0.8, size: 128 }));
  await texture('Blue-grey standing seam roof', metalTexture(P.navy, { seed: 199, size: 128 }));
  await texture('Opaque sky-reflective glazing', glassTexture({ tint: P.sky, curtain: P.ivory, seed: 201, size: 128 }));
  await texture('Korean depot signs and service labels', drawing(signAtlas(), 512, 512));
  await texture('Sorting shelves and parcels behind glass', drawing(roomAtlas(), 256, 256));
  color('Ivory enamel trim', P.ivory); color('Depot teal', P.teal); color('Mint canopy', P.mint);
  color('Deep navy recesses', P.navy); color('Charcoal door seals', P.charcoal); color('Brushed steel', P.steel);
  color('Warm brass fittings', P.brass); color('Safety butter paint', P.butter); color('Warm door lamps', P.butter, 0.93);
  color('Kraft parcels', P.sand); color('Peach cartons', P.peach); color('Packing tape', P.cream);
  color('Oak bench', WOODS.oak.base); color('Terracotta pots', P.clay); color('Sage leaves', P.sage);
  color('Deep foliage', P.teal, 0.78); color('Roof edge metal', P.steel, 0.84);
  const WALL = M['Warm cream rendered masonry'], CON = M['Pale speckled dock concrete'];
  const ROOF = M['Blue-grey standing seam roof'], GL = M['Opaque sky-reflective glazing'];
  const SIGN = M['Korean depot signs and service labels'], ROOM = M['Sorting shelves and parcels behind glass'];
  const IV = M['Ivory enamel trim'], TE = M['Depot teal'], MI = M['Mint canopy'];
  const NA = M['Deep navy recesses'], CH = M['Charcoal door seals'], ST = M['Brushed steel'];
  const BR = M['Warm brass fittings'], BUT = M['Safety butter paint'];
  const b = (m, x, y, z, w, h, d, options) => box(m, x, y, z, w, h, d, options);
  const patch = (x, y, z, w, h, rect, facing = '+z') => atlasPatch(SIGN, x, y, z, w, h, facing, rect);

  // The source is a low, single-storey warehouse: a wide transverse gable,
  // an offset front apron, and a recessed personnel door near the left end.
  const eaveRise = 1.11, slab = 0.095, roofWidth = W - 0.13;
  const roofRun = roofWidth / 2, slope = Math.atan2(eaveRise, roofRun);
  const eaveY = H - eaveRise - slab * 0.5 * Math.cos(slope);
  const back = -D / 2 + 0.13, front = ez - 0.125;
  const mainDepth = front - back, mainZ = (front + back) / 2;
  const roofDepth = mainDepth + 0.15;
  const roofZ = mainZ - 0.025;
  const shellW = W - 0.32, shellH = eaveY - 0.16;

  // An unbroken foundation reaches the exact catalogue footprint and sits on y=0.
  b(CON, 0, 0.085, 0, W, 0.17, D, { uv: 1.8 });
  b(WALL, 0, 0.16 + shellH / 2, mainZ, shellW, shellH, mainDepth, { uv: 2.1, res: 2.0 });
  b(CON, 0, 0.37, mainZ, shellW + 0.015, 0.40, mainDepth + 0.02, { uv: 1.4 });
  b(IV, 0, 0.595, mainZ, shellW + 0.03, 0.055, mainDepth + 0.035);

  // The original shallow gable is kept; slab compensation keeps its ridge at H.
  prism(ROOF, WALL, 0, eaveY, roofZ, roofWidth, roofDepth, eaveRise,
    { ridge: 'z', slab, uv: 1.9, res: 2.0 });
  const roofSurface = x => eaveY + eaveRise * (1 - Math.abs(x) / roofRun) + slab * 0.5 * Math.cos(slope);
  for (const z of [back - 0.035, front + 0.075]) {
    b(NA, 0, eaveY - 0.035, z, roofWidth + 0.02, 0.13, 0.075);
    b(IV, 0, eaveY - 0.105, z + 0.035, roofWidth - 0.08, 0.024, 0.025);
  }
  // Standing seams run from the ridge down each roof plane; the cross cap is restrained.
  for (let z = back + 0.28; z < front - 0.12; z += 0.73) for (const side of [-1, 1]) {
    const startX = side * 0.18, edgeX = side * (roofRun - 0.06);
    const dx = edgeX - startX, riseAlong = roofSurface(edgeX) - roofSurface(startX), length = Math.hypot(dx, riseAlong);
    const seam = b(ST, 0, 0, 0, 0.022, length, 0.014);
    transform(seam, { rotZ: Math.atan2(-dx, riseAlong) * 180 / Math.PI,
      move: [(startX + edgeX) / 2, (roofSurface(startX) + roofSurface(edgeX)) / 2 - 0.006, z] });
  }
  roundedBox(M['Roof edge metal'], 0, H - 0.038, roofZ, 0.22, 0.055, roofDepth - 0.14, 0.018, soft);

  // Two small rooflights echo the pale service hatches in the original render.
  for (const side of [-1, 1]) {
    const x = side * 1.50, z = -1.95, y = roofSurface(x), tilt = -side * slope * 180 / Math.PI;
    const curb = b(NA, x, y + 0.025, z, 0.74, 0.06, 0.56);
    transform(curb, { rotZ: tilt, about: [x, y + 0.025, z] });
    const pane = b(GL, x, y + 0.065, z, 0.56, 0.02, 0.38);
    transform(pane, { rotZ: tilt, about: [x, y + 0.065, z] });
    for (const end of [-1, 1]) {
      const bar = b(IV, x + end * 0.29, y + 0.066, z, 0.035, 0.025, 0.45);
      transform(bar, { rotZ: tilt, about: [x + end * 0.29, y + 0.066, z] });
    }
  }

  // A modest projecting loading apron retains the source's forward extension.
  b(CON, 0, 0.11, (front + D / 2 - 0.11) / 2, W - 0.20, 0.22, D / 2 - front - 0.11, { uv: 1.5 });
  b(IV, 0, 0.235, (front + D / 2 - 0.11) / 2, W - 0.24, 0.035, D / 2 - front - 0.12);

  // Three distinct parcel-loading doors sit under the broad eave.
  const bays = [-1.62, 0.72, 3.02], bayW = 1.72, bayBottom = 0.48, bayH = 2.02;
  for (const [i, x] of bays.entries()) {
    const face = front + 0.08, top = bayBottom + bayH;
    b(NA, x, bayBottom + bayH / 2, face, bayW + 0.17, bayH + 0.15, 0.075);
    b(TE, x, bayBottom + bayH / 2, face + 0.045, bayW, bayH, 0.045);
    // Upper glazed strip shows parcels and sorting shelves in the depot interior.
    b(IV, x, top - 0.31, face + 0.078, bayW - 0.10, 0.51, 0.035);
    decal(GL, x, top - 0.31, face + 0.099, bayW - 0.16, 0.43, '+z');
    decal(ROOM, x, top - 0.31, face + 0.103, bayW - 0.19, 0.40, '+z');
    b(IV, x, top - 0.31, face + 0.12, 0.035, 0.43, 0.035);
    for (let y = bayBottom + 0.13; y < top - 0.65; y += 0.21) b(IV, x, y, face + 0.078, bayW - 0.08, 0.022, 0.025);
    for (const side of [-1, 1]) b(IV, x + side * (bayW / 2 + 0.045), bayBottom + bayH / 2, face + 0.075, 0.075, bayH + 0.07, 0.065);
    b(IV, x, top + 0.095, face + 0.08, bayW + 0.20, 0.13, 0.11);
    b(CON, x, 0.27, front + 0.39, bayW + 0.12, 0.32, 0.70);
    b(NA, x, 0.104, front + 0.72, bayW - 0.18, 0.035, 0.035);
    for (const side of [-1, 1]) b(CH, x + side * 0.70, 0.25, front + 0.735, 0.11, 0.28, 0.018);
    patch(x, 2.68, front + 0.07, 0.82, 0.19, [4 + i * 126, 105, 120, 39]);
    // Folded hood above each shutter, with open steel-looking cheek brackets.
    b(i === 1 ? MI : TE, x, 2.88, front + 0.35, bayW + 0.32, 0.11, 0.60);
    b(IV, x, 2.82, front + 0.635, bayW + 0.30, 0.035, 0.045);
    for (const side of [-1, 1]) {
      const brace = b(ST, x + side * (bayW / 2 + 0.10), 2.69, front + 0.23, 0.045, 0.40, 0.045);
      transform(brace, { rotX: -36, about: [x + side * (bayW / 2 + 0.10), 2.69, front + 0.23] });
    }
  }

  // Front public door is centred on the supplied entrance point and faces +z.
  const doorY = 1.17, doorW = 0.92, doorH = 2.10, doorFace = ez + 0.018;
  b(NA, ex, doorY, ez - 0.025, doorW + 0.17, doorH + 0.18, 0.11);
  b(TE, ex, doorY, ez + 0.012, doorW, doorH, 0.045);
  decal(GL, ex, 1.48, doorFace + 0.017, 0.69, 1.18, '+z');
  b(IV, ex - 0.22, 0.43, doorFace + 0.045, 0.48, 0.43, 0.035);
  for (const x of [ex - doorW / 2 - 0.045, ex + doorW / 2 + 0.045]) b(IV, x, doorY, doorFace + 0.045, 0.075, doorH + 0.13, 0.075);
  b(IV, ex, doorY + doorH / 2 + 0.06, doorFace + 0.045, doorW + 0.16, 0.085, 0.075);
  b(IV, ex, 0.30, doorFace + 0.045, doorW + 0.07, 0.055, 0.055);
  b(BR, ex + 0.27, 1.18, doorFace + 0.075, 0.035, 0.27, 0.025);
  b(BR, ex + 0.25, 1.30, doorFace + 0.065, 0.09, 0.028, 0.035);
  patch(ex, 1.87, doorFace + 0.051, 0.42, 0.17, [130, 152, 120, 39]);
  patch(ex, 2.39, doorFace + 0.015, 0.48, 0.13, [130, 152, 120, 39]);
  // Two close, level treads connect the door threshold to the forward apron.
  b(CON, ex, 0.065, ez + 0.22, 1.28, 0.13, 0.39);
  b(CON, ex, 0.16, ez + 0.43, 1.17, 0.12, 0.32);
  b(IV, ex, 0.224, ez + 0.42, 1.05, 0.018, 0.26);
  // A compact striped entry canopy and visible warm wall light.
  b(MI, ex, 2.57, ez + 0.31, 1.55, 0.12, 0.60);
  b(TE, ex, 2.49, ez + 0.61, 1.55, 0.09, 0.045);
  for (let i = 0; i < 7; i++) b(i % 2 ? IV : TE, ex - 0.72 + i * 0.24, 2.636, ez + 0.31, 0.11, 0.012, 0.55);
  for (const side of [-1, 1]) {
    const brace = b(IV, ex + side * 0.62, 2.39, ez + 0.17, 0.035, 0.39, 0.035);
    transform(brace, { rotX: -38, about: [ex + side * 0.62, 2.39, ez + 0.17] });
  }
  b(NA, ex - 0.65, 2.15, ez + 0.06, 0.18, 0.34, 0.14);
  roundedBox(M['Warm door lamps'], ex - 0.65, 2.15, ez + 0.14, 0.10, 0.22, 0.045, 0.015, soft);
  patch(ex - 0.57, 1.88, ez + 0.07, 0.32, 0.20, [130, 152, 120, 39]);

  // Main Korean name sign identifies the B depot; a second small plate marks the entrance.
  b(NA, 0.43, 3.49, front + 0.065, 5.55, 0.77, 0.14);
  roundedBox(IV, 0.43, 3.49, front + 0.15, 5.43, 0.69, 0.055, 0.035, { ...soft, res: 3.0 });
  patch(0.43, 3.49, front + 0.182, 5.34, 0.64, [0, 0, 512, 95]);
  b(NA, -3.00, 2.26, ez + 0.025, 0.62, 0.22, 0.055);
  patch(-3.00, 2.26, ez + 0.058, 0.56, 0.18, [4, 152, 120, 39]);

  // Reception side-light window and shallow parcel-counter display to the right of the door.
  const serviceX = -2.95, serviceY = 1.48, serviceZ = front + 0.035;
  b(NA, serviceX, serviceY, serviceZ, 0.64, 1.18, 0.08);
  decal(GL, serviceX, serviceY, serviceZ + 0.048, 0.52, 1.04, '+z');
  decal(ROOM, serviceX, serviceY, serviceZ + 0.052, 0.49, 1.00, '+z');
  for (const x of [serviceX - 0.31, serviceX + 0.31]) b(IV, x, serviceY, serviceZ + 0.09, 0.055, 1.22, 0.055);
  for (const y of [0.88, 2.08]) b(IV, serviceX, y, serviceZ + 0.09, 0.66, 0.055, 0.055);
  b(CON, serviceX, 0.80, serviceZ + 0.13, 0.82, 0.10, 0.18);

  // High clerestory windows in the front gable echo the converted sorting hall.
  for (const x of [-1.33, 1.33]) {
    const y = 4.00, z = front + 0.035;
    b(NA, x, y, z, 1.42, 0.48, 0.07);
    decal(GL, x, y, z + 0.041, 1.29, 0.36, '+z');
    decal(ROOM, x, y, z + 0.044, 1.24, 0.32, '+z');
    for (const sx of [-1, 1]) b(IV, x + sx * 0.68, y, z + 0.08, 0.055, 0.52, 0.05);
    b(IV, x, y, z + 0.08, 0.04, 0.44, 0.05);
    for (const yy of [3.75, 4.25]) b(IV, x, yy, z + 0.08, 1.46, 0.05, 0.05);
  }

  // Utility windows with separate frames, crossbars and projecting sills.
  function window(facing, x, y, z, w, h) {
    const onX = facing.endsWith('x'), sign = facing.startsWith('-') ? -1 : 1;
    const px = x + (onX ? sign * 0.045 : 0), pz = z + (onX ? 0 : sign * 0.045);
    b(NA, x, y, z, onX ? 0.085 : w + 0.14, h + 0.14, onX ? w + 0.14 : 0.085);
    decal(GL, px, y, pz, w, h, facing);
    decal(ROOM, px + (onX ? sign * 0.006 : 0), y, pz + (onX ? 0 : sign * 0.006), w - 0.045, h - 0.045, facing);
    const fx = px + (onX ? sign * 0.018 : 0), fz = pz + (onX ? 0 : sign * 0.018);
    for (const side of [-1, 1]) {
      b(IV, fx + (onX ? 0 : side * (w / 2 + 0.025)), y,
        fz + (onX ? side * (w / 2 + 0.025) : 0), onX ? 0.05 : 0.055, h + 0.13, onX ? 0.055 : 0.05);
      b(IV, fx, y + side * (h / 2 + 0.025), fz, onX ? 0.055 : w + 0.13, 0.055, onX ? w + 0.13 : 0.055);
    }
    b(IV, fx, y, fz, onX ? 0.04 : 0.035, h - 0.035, onX ? 0.035 : 0.04);
    b(CON, fx, y - h / 2 - 0.10, fz, onX ? 0.15 : w + 0.22, 0.10, onX ? w + 0.22 : 0.16);
  }
  for (const z of [1.55, -1.45]) window('+x', shellW / 2, 2.32, z, 1.12, 0.88);
  for (const z of [1.38, -1.62]) window('-x', -shellW / 2, 2.38, z, 1.04, 0.82);
  window('-z', -2.48, 2.55, back + 0.04, 1.60, 0.83);
  window('-z', 0.15, 2.55, back + 0.04, 1.60, 0.83);

  // Rear staff entrance, address plate and a guarded dispatch notice.
  const rearDoorX = 2.72, rearFace = back - 0.02;
  b(NA, rearDoorX, 1.15, rearFace, 0.98, 2.08, 0.09);
  b(TE, rearDoorX, 1.15, rearFace - 0.055, 0.83, 1.94, 0.05);
  decal(GL, rearDoorX, 1.49, rearFace - 0.084, 0.59, 0.82, '-z');
  b(BR, rearDoorX + 0.24, 1.11, rearFace - 0.025, 0.03, 0.25, 0.025);
  b(CON, rearDoorX, 0.08, back - 0.07, 1.20, 0.16, 0.12);
  patch(-3.35, 3.00, back - 0.03, 1.08, 0.30, [4, 105, 120, 39], '-z');

  // Gutters and downpipes stay tight to the original warehouse outline.
  for (const x of [-4.57, 4.57]) for (const z of [back + 0.10, front - 0.10]) {
    cylinder(TE, x, (eaveY + 0.20) / 2, z, 0.034, eaveY - 0.20, { seg: 8, res: 1 });
    b(IV, x, eaveY - 0.03, z, 0.11, 0.075, 0.11);
    for (const y of [0.62, 2.12, 3.60]) b(ST, x, y, z, 0.10, 0.035, 0.09);
    cylinder(TE, x, 0.17, z + (z > 0 ? 0.07 : -0.07), 0.035, 0.18, { axis: 'z', seg: 8, res: 1 });
  }
  for (const x of [-4.38, 4.38]) b(NA, x, eaveY - 0.02, roofZ, 0.16, 0.13, roofDepth - 0.10);

  // Compact rooftop sorting ventilation and water storage follow the pitched roof.
  for (const x of [-3.35, 3.35]) {
    const baseY = roofSurface(x) + 0.012, z = -1.12;
    b(NA, x, baseY + 0.075, z, 0.67, 0.15, 0.65);
    b(IV, x, baseY + 0.17, z, 0.52, 0.08, 0.50);
    cylinder(ST, x, baseY + 0.34, z, 0.17, 0.26, { seg: 10, res: 1 });
    cylinder(NA, x, baseY + 0.49, z, 0.22, 0.05, { seg: 10, res: 1 });
    for (let i = 0; i < 4; i++) b(IV, x, baseY + 0.25 + i * 0.055, z + 0.19, 0.32, 0.018, 0.025);
  }
  const tankX = -2.65, tankZ = -2.70, tankBottom = roofSurface(tankX) + 0.12;
  for (const dx of [-0.22, 0.22]) for (const dz of [-0.20, 0.20]) {
    const px = tankX + dx, pz = tankZ + dz, groundY = roofSurface(px) - 0.025;
    b(ST, px, (groundY + tankBottom) / 2, pz, 0.045, tankBottom - groundY, 0.045);
  }
  b(NA, tankX, tankBottom, tankZ, 0.62, 0.06, 0.56);
  cylinder(IV, tankX, tankBottom + 0.23, tankZ, 0.25, 0.40, { seg: 10, res: 1 });
  cylinder(TE, tankX, tankBottom + 0.465, tankZ, 0.26, 0.04, { seg: 10, res: 1 });
  cylinder(IV, tankX, tankBottom + 0.08, tankZ, 0.265, 0.035, { seg: 10, res: 1 });
  b(TE, tankX, tankBottom + 0.24, tankZ + 0.254, 0.18, 0.09, 0.025);

  // Wall-mounted outdoor AC with fan guard, service bracket and a drip line.
  const acX = 4.57, acY = 1.16, acZ = -0.45;
  for (const z of [acZ - 0.29, acZ + 0.29]) {
    b(ST, acX - 0.11, 0.65, z, 0.36, 0.055, 0.055);
    b(ST, acX - 0.24, 0.80, z, 0.055, 0.30, 0.055);
  }
  roundedBox(IV, acX, acY, acZ, 0.31, 0.58, 0.78, 0.035, soft);
  cylinder(NA, acX + 0.164, acY, acZ - 0.05, 0.205, 0.025, { axis: 'x', seg: 12, res: 1 });
  cylinder(ST, acX + 0.181, acY, acZ - 0.05, 0.055, 0.035, { axis: 'x', seg: 8, res: 1 });
  for (const angle of [0, 60, 120]) {
    const grille = b(ST, acX + 0.20, acY, acZ - 0.05, 0.022, 0.36, 0.02);
    transform(grille, { rotX: angle, about: [acX + 0.20, acY, acZ - 0.05] });
  }
  for (let i = 0; i < 4; i++) b(TE, acX + 0.16, acY - 0.17 + i * 0.10, acZ + 0.27, 0.025, 0.025, 0.13);

  // Parcel stacks, a hand trolley, a small bench and a pair of recycling bins make the apron lived-in.
  function parcel(x, bottom, z, w, h, d, peach = false) {
    b(M[peach ? 'Peach cartons' : 'Kraft parcels'], x, bottom + h / 2, z, w, h, d);
    b(M['Packing tape'], x, bottom + h + 0.003, z, 0.055, 0.006, d + 0.004);
    b(M['Packing tape'], x, bottom + h / 2, z + d / 2 + 0.003, 0.055, h, 0.005);
    patch(x - w * 0.19, bottom + h * 0.58, z + d / 2 + 0.005,
      Math.min(0.18, w * 0.42), Math.min(0.11, h * 0.38), [4, 213, 155, 74]);
  }
  const palletX = 3.93, palletZ = front + 0.48;
  b(M['Oak bench'], palletX, 0.13, palletZ, 0.74, 0.10, 0.52);
  for (const dx of [-0.25, 0, 0.25]) b(M['Oak bench'], palletX + dx, 0.07, palletZ, 0.10, 0.07, 0.52);
  parcel(palletX - 0.16, 0.19, palletZ, 0.33, 0.33, 0.34);
  parcel(palletX + 0.18, 0.19, palletZ + 0.02, 0.30, 0.27, 0.31, true);
  parcel(palletX - 0.06, 0.52, palletZ, 0.34, 0.29, 0.32, true);
  const tx = 1.98, tz = front + 0.40;
  for (const x of [tx - 0.18, tx + 0.18]) {
    cylinder(CH, x, 0.11, tz + 0.10, 0.10, 0.055, { axis: 'x', seg: 10, res: 1 });
    cylinder(ST, x + Math.sign(x - tx) * 0.03, 0.11, tz + 0.10, 0.036, 0.008, { axis: 'x', seg: 8, res: 1 });
    b(TE, x, 0.55, tz - 0.04, 0.035, 0.88, 0.035);
  }
  b(TE, tx, 0.98, tz - 0.04, 0.39, 0.04, 0.035);
  b(NA, tx, 0.16, tz + 0.10, 0.43, 0.035, 0.36);
  parcel(tx, 0.19, tz + 0.10, 0.34, 0.31, 0.30);

  for (const x of [4.18, 4.52]) {
    b(TE, x, 0.32, front + 0.28, 0.28, 0.60, 0.32);
    b(IV, x, 0.64, front + 0.28, 0.31, 0.07, 0.35);
    b(NA, x, 0.44, front + 0.45, 0.17, 0.075, 0.025);
    b(ST, x, 0.76, front + 0.28, 0.19, 0.035, 0.20);
  }
  // Small rack/bench sits at the side of the entry and leaves the approach clear.
  for (const x of [-4.52, -4.20]) for (const z of [2.25, 2.62]) b(NA, x, 0.24, z, 0.045, 0.46, 0.045);
  for (const z of [2.24, 2.37, 2.50, 2.63]) b(M['Oak bench'], -4.36, 0.47, z, 0.42, 0.055, 0.10);
  for (const y of [0.68, 0.82]) b(M['Oak bench'], -4.36, y, 2.24, 0.42, 0.095, 0.05);

  function planter(x, z) {
    cylinder(M['Terracotta pots'], x, 0.16, z, 0.18, 0.30, { seg: 10, res: 1 });
    cylinder(IV, x, 0.31, z, 0.195, 0.055, { seg: 10, res: 1 });
    cylinder(NA, x, 0.34, z, 0.15, 0.012, { seg: 8, res: 1 });
    cylinder(M['Deep foliage'], x, 0.53, z, 0.025, 0.38, { seg: 7, res: 1 });
    for (const [dx, dy, dz, angle] of [[0, 0.55, 0, 0], [0.10, 0.48, 0.02, -27], [-0.09, 0.50, -0.035, 25]]) {
      const leaf = b(M['Sage leaves'], x + dx, dy, z + dz, 0.13, 0.27, 0.10);
      transform(leaf, { rotZ: angle, about: [x + dx, dy, z + dz] });
    }
  }
  planter(-4.22, front + 0.58);
  planter(4.53, front + 0.58);

  return { materials, textures, bake: { rays: 48, far: 1.15, strength: 0.42 } };
}

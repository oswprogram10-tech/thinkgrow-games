// 도시택배 집배송센터 B: retain the low, broad barrel-vault warehouse, its shallow
// front loading apron and the original far-left public entrance.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, concreteTexture, roofTexture,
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

// Adjacent fascia sections hide their end faces; the roof hides the inner face.
function exposedBoxFaces(part, keep) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let face = 0; face < 6; face++) {
    const start = face * 4, offset = start * 3;
    if (!keep(part.normals.slice(offset, offset + 3))) continue;
    const base = positions.length / 3;
    positions.push(...part.positions.slice(offset, offset + 12));
    normals.push(...part.normals.slice(offset, offset + 12));
    uvs.push(...part.uvs.slice(start * 2, start * 2 + 8));
    indices.push(...part.indices.slice(face * 6, face * 6 + 6).map(index => index - start + base));
  }
  Object.assign(part, { positions, normals, uvs, indices });
  return part;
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
  await texture('Blue-grey barrel roof', roofTexture(P.navy, { seed: 199, rows: 3, size: 128 }));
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
  const ROOF = M['Blue-grey barrel roof'], GL = M['Opaque sky-reflective glazing'];
  const SIGN = M['Korean depot signs and service labels'], ROOM = M['Sorting shelves and parcels behind glass'];
  const IV = M['Ivory enamel trim'], TE = M['Depot teal'], MI = M['Mint canopy'];
  const NA = M['Deep navy recesses'], CH = M['Charcoal door seals'], ST = M['Brushed steel'];
  const BR = M['Warm brass fittings'], BUT = M['Safety butter paint'];
  const b = (m, x, y, z, w, h, d, options) => box(m, x, y, z, w, h, d, options);
  const patch = (x, y, z, w, h, rect, facing = '+z') => atlasPatch(SIGN, x, y, z, w, h, facing, rect);

  // The source is a low, single-storey warehouse: an elliptical barrel vault,
  // an offset front apron, and a recessed personnel door near the left end.
  const eaveRise = 1.10, slab = 0.075, roofWidth = W - 0.13;
  const roofRun = roofWidth / 2, eaveY = H - eaveRise, arcSegments = 24;
  const back = -D / 2 + 0.13, front = ez - 0.125;
  const mainDepth = front - back, mainZ = (front + back) / 2;
  const roofDepth = mainDepth + 0.15;
  const roofZ = mainZ - 0.025;
  const arc = Array.from({ length: arcSegments + 1 }, (_, i) => {
    const angle = -Math.PI / 2 + i * Math.PI / arcSegments;
    return [roofRun * Math.sin(angle), eaveY + eaveRise * Math.cos(angle)];
  });
  function roofSegment(x) {
    const i = Math.min(arcSegments - 1, Math.max(0, arc.findIndex(p => p[0] >= x) - 1));
    return [arc[i], arc[i + 1]];
  }
  const roofSurface = x => {
    const [[x0, y0], [x1, y1]] = roofSegment(x);
    return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
  };
  const roofTilt = x => {
    const [[x0, y0], [x1, y1]] = roofSegment(x);
    return Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI;
  };
  const shellW = W - 0.32, wallTop = roofSurface(shellW / 2) - slab;
  const shellH = wallTop - 0.16;

  // An unbroken foundation reaches the exact catalogue footprint and sits on y=0.
  b(CON, 0, 0.085, 0, W, 0.17, D, { uv: 1.8 });
  b(WALL, 0, 0.16 + shellH / 2, mainZ, shellW, shellH, mainDepth, { uv: 2.1, res: 3.0 });
  b(CON, 0, 0.37, mainZ, shellW + 0.015, 0.40, mainDepth + 0.02, { uv: 1.4 });
  b(IV, 0, 0.595, mainZ, shellW + 0.03, 0.055, mainDepth + 0.035);

  // Thin tilted slabs follow the original smooth arc; their outer faces meet
  // exactly at the samples and the crown remains at the catalogue height.
  let arcLength = 0;
  for (let i = 0; i < arcSegments; i++) {
    const [x0, y0] = arc[i], [x1, y1] = arc[i + 1];
    const length = Math.hypot(x1 - x0, y1 - y0);
    const tilt = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI;
    const move = [(x0 + x1) / 2, (y0 + y1) / 2, roofZ];
    const roofPart = b(ROOF, 0, -slab / 2, 0, length, slab, roofDepth, { uv: 2.4 });
    for (let v = 0; v < roofPart.positions.length / 3; v++) if (Math.abs(roofPart.normals[v * 3 + 1]) > 0.5) {
      roofPart.uvs[v * 2] = (arcLength + roofPart.positions[v * 3] + length / 2) / 2.4;
      roofPart.uvs[v * 2 + 1] = (roofPart.positions[v * 3 + 2] + roofZ) / 2.4;
    }
    transform(roofPart, { rotZ: tilt, move });
    for (const end of [-1, 1]) {
      const trim = b(M['Roof edge metal'], 0, -0.055, end * roofDepth / 2, length, 0.10, 0.055);
      exposedBoxFaces(trim, n => n[1] !== 0 || n[2] === end ||
        (i === 0 && n[0] < 0) || (i === arcSegments - 1 && n[0] > 0));
      transform(trim, { rotZ: tilt, move });
    }
    arcLength += length;
  }
  // Filled arched end walls sit behind the eave, rather than triangular gables.
  const capX = [-shellW / 2, ...arc.map(p => p[0]).filter(x => Math.abs(x) < shellW / 2), shellW / 2];
  for (const end of [-1, 1]) {
    const z = end > 0 ? front : back;
    const positions = [0, wallTop - 0.025, z], normals = [0, 0, end], uvs = [0, (wallTop - 0.025) / 2.1], indices = [];
    for (const x of capX) {
      const y = roofSurface(x) - slab * 0.90;
      positions.push(x, y, z); normals.push(0, 0, end); uvs.push(x / 2.1, y / 2.1);
    }
    for (let i = 1; i < capX.length; i++) indices.push(...(end > 0 ? [0, i + 1, i] : [0, i, i + 1]));
    allParts().push({ material: WALL, positions, normals, uvs, indices,
      box: { min: [-shellW / 2, wallTop - 0.025, z - 0.025], max: [shellW / 2, H - slab * 0.90, z + 0.025] } });
  }
  for (const x of [-3.55, -2.38, -1.19, 0, 1.19, 2.38, 3.55]) {
    b(M['Roof edge metal'], x, roofSurface(x) - 0.008, roofZ, 0.022, 0.014, roofDepth - 0.06);
  }

  // Two small rooflights echo the pale service hatches in the original render.
  for (const side of [-1, 1]) {
    const x = side * 2.45, z = -1.95, y = roofSurface(x) - 0.015, tilt = roofTilt(x);
    const mount = (m, dx, dy, w, h, d) => transform(b(m, dx, dy, 0, w, h, d), { rotZ: tilt, move: [x, y, z] });
    mount(NA, 0, 0.025, 0.74, 0.06, 0.56);
    mount(GL, 0, 0.065, 0.56, 0.02, 0.38);
    for (const end of [-1, 1]) {
      mount(IV, end * 0.29, 0.066, 0.035, 0.025, 0.45);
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
    b(i === 1 ? MI : TE, x, 2.88, front + 0.30, bayW + 0.32, 0.11, 0.70);
    b(IV, x, 2.82, front + 0.635, bayW + 0.30, 0.035, 0.045);
    for (const side of [-1, 1]) {
      const brace = b(ST, x + side * (bayW / 2 + 0.10), 2.69, front + 0.13, 0.045, 0.40, 0.045);
      transform(brace, { rotX: -36, about: [x + side * (bayW / 2 + 0.10), 2.69, front + 0.13] });
    }
  }

  // Front public door is centred on the supplied entrance point and faces +z.
  const doorY = 1.17, doorW = 0.92, doorH = 2.10, doorFace = ez + 0.018;
  b(NA, ex, doorY, ez - 0.075, doorW + 0.17, doorH + 0.18, 0.21);
  b(TE, ex, doorY, ez + 0.012, doorW, doorH, 0.045);
  decal(GL, ex, 1.48, doorFace + 0.017, 0.69, 1.18, '+z');
  b(IV, ex - 0.22, 0.43, doorFace + 0.045, 0.48, 0.43, 0.035);
  for (const x of [ex - doorW / 2 - 0.045, ex + doorW / 2 + 0.045]) b(IV, x, doorY, doorFace + 0.045, 0.075, doorH + 0.13, 0.075);
  b(IV, ex, doorY + doorH / 2 + 0.06, doorFace + 0.045, doorW + 0.16, 0.085, 0.075);
  b(IV, ex, 0.35, doorFace + 0.045, doorW + 0.07, 0.055, 0.055);
  b(BR, ex + 0.27, 1.18, doorFace + 0.075, 0.035, 0.27, 0.025);
  b(BR, ex + 0.25, 1.30, doorFace + 0.065, 0.09, 0.028, 0.035);
  patch(ex, 1.87, doorFace + 0.051, 0.42, 0.17, [4, 152, 120, 39]);
  patch(ex, 2.39, doorFace + 0.015, 0.48, 0.13, [130, 152, 120, 39]);
  // Two close, level treads connect the door threshold to the forward apron.
  b(CON, ex, 0.285, ez + 0.15, 1.17, 0.15, 0.28);
  b(CON, ex, 0.24, ez + 0.43, 1.28, 0.09, 0.28);
  b(IV, ex, 0.365, ez + 0.15, 1.05, 0.018, 0.25);
  // A compact striped entry canopy and visible warm wall light.
  const entryBack = front - 0.02, entryFront = ez + 0.61;
  const entryZ = (entryBack + entryFront) / 2, entryDepth = entryFront - entryBack;
  b(MI, ex, 2.57, entryZ, 1.55, 0.12, entryDepth);
  b(TE, ex, 2.49, ez + 0.61, 1.55, 0.09, 0.045);
  for (let i = 0; i < 7; i++) b(i % 2 ? IV : TE, ex - 0.72 + i * 0.24, 2.636, entryZ, 0.11, 0.012, entryDepth - 0.05);
  for (const side of [-1, 1]) {
    const brace = b(IV, ex + side * 0.62, 2.39, front + 0.13, 0.035, 0.39, 0.035);
    transform(brace, { rotX: -38, about: [ex + side * 0.62, 2.39, front + 0.13] });
  }
  b(NA, ex - 0.65, 2.15, (front + ez + 0.13) / 2, 0.18, 0.34, ez + 0.13 - front);
  roundedBox(M['Warm door lamps'], ex - 0.65, 2.15, ez + 0.14, 0.10, 0.22, 0.045, 0.015, soft);
  b(NA, ex - 0.53, 1.88, (front + ez + 0.07) / 2, 0.30, 0.19, ez + 0.07 - front);
  patch(ex - 0.53, 1.88, ez + 0.072, 0.28, 0.17, [382, 105, 120, 39]);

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

  // High clerestory windows in the arched front wall light the sorting hall.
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
  for (const x of [-4.68, 4.68]) for (const z of [back + 0.10, front - 0.10]) {
    cylinder(TE, x, (eaveY + 0.20) / 2, z, 0.034, eaveY - 0.20, { seg: 8, res: 8 });
    b(IV, x, eaveY - 0.03, z, 0.11, 0.075, 0.11);
    for (const y of [0.62, 2.12, 3.60]) b(ST, x, y, z, 0.14, 0.035, 0.09);
    cylinder(TE, x, 0.17, z + (z > 0 ? 0.07 : -0.07), 0.035, 0.18, { axis: 'z', seg: 8, res: 1 });
  }
  for (const x of [-roofRun + 0.025, roofRun - 0.025]) b(NA, x, eaveY - 0.02, roofZ, 0.13, 0.13, roofDepth - 0.10);

  // Level curbs meet the curved surface. Service equipment stays below H.
  for (const x of [-4.12, 4.12]) {
    const side = Math.sign(x), z = -1.12;
    const baseY = roofSurface(x - side * 0.28) + 0.035;
    const lowY = roofSurface(x + side * 0.28) - 0.025;
    b(NA, x, (baseY + lowY) / 2, z, 0.56, baseY - lowY, 0.58);
    b(IV, x, baseY + 0.025, z, 0.54, 0.05, 0.54);
    cylinder(ST, x, baseY + 0.18, z, 0.17, 0.26, { seg: 10, res: 1 });
    cylinder(NA, x, baseY + 0.335, z, 0.22, 0.05, { seg: 10, res: 1 });
    for (let i = 0; i < 3; i++) b(IV, x, baseY + 0.10 + i * 0.065, z + 0.19, 0.32, 0.018, 0.025);
  }
  const tankX = -4.15, tankZ = -2.70, tankBottom = roofSurface(tankX + 0.22) + 0.055;
  for (const dx of [-0.22, 0.22]) for (const dz of [-0.20, 0.20]) {
    const px = tankX + dx, pz = tankZ + dz, groundY = roofSurface(px) - 0.025;
    b(ST, px, (groundY + tankBottom) / 2, pz, 0.045, tankBottom - groundY, 0.045);
  }
  b(NA, tankX, tankBottom, tankZ, 0.62, 0.06, 0.56);
  cylinder(IV, tankX, tankBottom + 0.19, tankZ, 0.25, 0.32, { seg: 10, res: 1 });
  cylinder(TE, tankX, tankBottom + 0.375, tankZ, 0.26, 0.04, { seg: 10, res: 1 });
  cylinder(IV, tankX, tankBottom + 0.08, tankZ, 0.265, 0.035, { seg: 10, res: 1 });
  b(TE, tankX, tankBottom + 0.20, tankZ + 0.254, 0.18, 0.09, 0.025);

  // Wall-mounted outdoor AC with fan guard, service bracket and a drip line.
  const acX = 4.57, acY = 1.16, acZ = -0.45;
  for (const z of [acZ - 0.29, acZ + 0.29]) {
    b(ST, acX + 0.04, 0.845, z, 0.30, 0.055, 0.055);
    b(ST, acX + 0.06, 0.72, z, 0.055, 0.30, 0.055);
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
  const palletStart = allParts().length, palletX = 4.32, palletZ = front + 0.56;
  b(M['Oak bench'], palletX, 0.13, palletZ, 0.74, 0.10, 0.38);
  for (const dx of [-0.25, 0, 0.25]) b(M['Oak bench'], palletX + dx, 0.07, palletZ, 0.10, 0.07, 0.38);
  parcel(palletX - 0.16, 0.19, palletZ, 0.33, 0.33, 0.34);
  parcel(palletX + 0.18, 0.19, palletZ + 0.02, 0.30, 0.27, 0.31, true);
  parcel(palletX - 0.06, 0.52, palletZ, 0.34, 0.29, 0.32, true);
  for (const part of allParts().slice(palletStart)) transform(part, { move: [0, 0.2175, 0] });
  const trolleyStart = allParts().length;
  const tx = 1.98, tz = front + 0.40;
  for (const x of [tx - 0.18, tx + 0.18]) {
    cylinder(CH, x, 0.11, tz + 0.10, 0.10, 0.055, { axis: 'x', seg: 10, res: 1 });
    cylinder(ST, x + Math.sign(x - tx) * 0.03, 0.11, tz + 0.10, 0.036, 0.008, { axis: 'x', seg: 8, res: 1 });
    b(TE, x, 0.55, tz - 0.04, 0.035, 0.88, 0.035);
  }
  b(TE, tx, 0.98, tz - 0.04, 0.39, 0.04, 0.035);
  b(NA, tx, 0.16, tz + 0.10, 0.43, 0.035, 0.36);
  parcel(tx, 0.19, tz + 0.10, 0.34, 0.31, 0.30);
  for (const part of allParts().slice(trolleyStart)) transform(part, { move: [0, 0.2425, 0] });

  const binsStart = allParts().length;
  for (const x of [4.18, 4.52]) {
    b(TE, x, 0.32, front + 0.20, 0.28, 0.60, 0.32);
    b(IV, x, 0.64, front + 0.20, 0.31, 0.07, 0.35);
    b(NA, x, 0.44, front + 0.37, 0.17, 0.075, 0.025);
    b(ST, x, 0.6875, front + 0.20, 0.19, 0.025, 0.20);
  }
  for (const part of allParts().slice(binsStart)) transform(part, { move: [0, 0.2325, 0] });
  // A small waiting bench sits beneath the reception window, clear of the door.
  for (const x of [-3.27, -2.73]) for (const z of [3.58, 3.86]) b(NA, x, 0.43, z, 0.045, 0.36, 0.045);
  for (const z of [3.57, 3.67, 3.77, 3.87]) b(M['Oak bench'], -3.00, 0.63, z, 0.68, 0.055, 0.08);
  for (const x of [-3.27, -2.73]) b(NA, x, 0.81, 3.56, 0.035, 0.42, 0.035);
  for (const y of [0.82, 0.96]) b(M['Oak bench'], -3.00, y, 3.56, 0.68, 0.095, 0.05);

  function planter(x, z) {
    const start = allParts().length;
    cylinder(M['Terracotta pots'], x, 0.16, z, 0.18, 0.30, { seg: 10, res: 1 });
    cylinder(IV, x, 0.31, z, 0.195, 0.055, { seg: 10, res: 1 });
    cylinder(NA, x, 0.34, z, 0.15, 0.012, { seg: 8, res: 1 });
    cylinder(M['Deep foliage'], x, 0.53, z, 0.025, 0.38, { seg: 7, res: 1 });
    for (const [dx, dy, dz, angle] of [[0, 0.55, 0, 0], [0.10, 0.48, 0.02, -27], [-0.09, 0.50, -0.035, 25]]) {
      const leaf = b(M['Sage leaves'], x + dx, dy, z + dz, 0.13, 0.27, 0.10);
      transform(leaf, { rotZ: angle, about: [x + dx, dy, z + dz] });
    }
    for (const part of allParts().slice(start)) transform(part, { move: [0, 0.2425, 0] });
  }
  planter(-4.55, front + 0.58);
  planter(-0.45, front + 0.58);

  return { materials, textures, bake: { rays: 48, far: 1.15, strength: 0.42 } };
}

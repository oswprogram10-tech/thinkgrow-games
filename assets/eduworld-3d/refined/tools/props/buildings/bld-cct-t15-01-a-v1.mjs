// Cable-car lower terminal: retain the broad flat roof, raised barrel-roof
// machinery hall and green street canopy, while making the station lived-in.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, concreteTexture, metalTexture,
  glassTexture, drawing,
} from '../../style.mjs';

const rgba = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const css = c => `rgb(${c.join(',')})`;
const soft = { seg: 1, res: 0.45, uv: 1 };

function patch(mat, x, y, z, w, h, facing, region, tw = 512, th = 512) {
  const p = decal(mat, x, y, z, w, h, facing);
  const [u, v, rw, rh] = region;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

async function stationAtlas() {
  const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
  const title = `<rect x="4" y="4" width="504" height="96" rx="13" fill="${C.navy}" stroke="${C.mint}" stroke-width="5"/>
    <g stroke="${C.ivory}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M25 27H98 M37 27L31 60 M86 27L93 60 M29 60H95"/>
      <path d="M48 63V74 M76 63V74"/><rect x="42" y="74" width="40" height="22" rx="5" fill="${C.teal}"/>
      <path d="M56 75V95 M68 75V95" stroke="${C.ivory}" stroke-width="2"/>
    </g>
    <text x="310" y="56" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="42" font-weight="bold" fill="${C.ivory}">산마루 케이블카</text>
    <text x="310" y="84" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" letter-spacing="3" fill="${C.mint}">하부역사 · 마을 전망 노선</text>`;
  const label = (x, y, w, h, text, bg = C.ivory, fg = C.navy, size = 24) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${bg}" stroke="${C.teal}" stroke-width="4"/>
      <text x="${x + w / 2}" y="${y + h * 0.65}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${fg}">${text}</text>`;
  const map = `<rect x="5" y="5" width="246" height="126" rx="8" fill="${C.sky}" stroke="${C.ivory}" stroke-width="4"/>
    <path d="M11 105 64 54 98 82 154 26 246 105V128H10Z" fill="${C.sage}"/>
    <path d="M31 24 70 74 116 49 174 97 222 43" fill="none" stroke="${C.ivory}" stroke-width="7"/>
    <path d="M31 24 70 74 116 49 174 97 222 43" fill="none" stroke="${C.navy}" stroke-width="2" stroke-dasharray="6 5"/>
    <circle cx="31" cy="24" r="10" fill="${C.peach}" stroke="${C.navy}" stroke-width="3"/><circle cx="222" cy="43" r="10" fill="${C.butter}" stroke="${C.navy}" stroke-width="3"/>
    <text x="46" y="122" font-family="WenQuanYi Zen Hei" font-size="15" fill="${C.navy}">하부역</text><text x="184" y="70" font-family="WenQuanYi Zen Hei" font-size="15" fill="${C.navy}">전망대</text>`;
  const interiorA = `<rect width="256" height="164" fill="${C.sky}"/><rect y="95" width="256" height="69" fill="${C.cream}"/>
    <rect x="14" y="24" width="94" height="60" rx="4" fill="${C.teal}"/><path d="M24 71 46 48 61 62 80 40 98 57" fill="none" stroke="${C.ivory}" stroke-width="4"/>
    <rect x="128" y="51" width="106" height="58" rx="5" fill="${C.sand}"/><rect x="139" y="59" width="84" height="34" fill="${C.navy}"/>
    <rect x="148" y="66" width="66" height="20" rx="3" fill="${C.butter}"/><path d="M140 109V136 M222 109V136" stroke="${C.navy}" stroke-width="8"/>
    <rect x="22" y="118" width="66" height="32" rx="5" fill="${C.peach}"/><path d="M18 151H94" stroke="${C.navy}" stroke-width="6"/>`;
  const interiorB = `<rect width="256" height="164" fill="${C.sky}"/><rect y="101" width="256" height="63" fill="${C.sand}"/>
    <path d="M0 100H256" stroke="${C.ivory}" stroke-width="7"/><rect x="24" y="45" width="78" height="46" rx="6" fill="${C.teal}"/>
    <path d="M36 57H90 M36 69H90 M36 81H90" stroke="${C.ivory}" stroke-width="4"/>
    <rect x="139" y="33" width="79" height="55" rx="8" fill="${C.navy}"/><rect x="149" y="41" width="59" height="40" rx="5" fill="${C.mint}"/>
    <path d="M170 82V95 M191 82V95 M150 94H207" stroke="${C.navy}" stroke-width="5"/>
    <circle cx="53" cy="122" r="13" fill="${C.peach}"/><path d="M53 135V157 M37 157H69 M184 119H231" stroke="${C.navy}" stroke-width="6"/>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${C.cream}"/>${title}
    ${label(4, 110, 158, 80, '매표소', C.teal, C.ivory, 28)}
    ${label(174, 110, 158, 80, '하부 승강장', C.navy, C.ivory, 23)}
    ${label(342, 110, 166, 80, '운행중 · 10분 간격', C.butter, C.navy, 19)}
    ${map}
    <rect x="263" y="202" width="114" height="132" rx="8" fill="${C.navy}" stroke="${C.teal}" stroke-width="4"/>
    <text x="320" y="232" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${C.mint}">역 번호</text>
    <text x="320" y="296" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="54" fill="${C.ivory}">12</text>
    <text x="320" y="320" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="${C.ivory}">산길로</text>
    <rect x="385" y="202" width="123" height="132" rx="8" fill="${C.ivory}" stroke="${C.teal}" stroke-width="4"/>
    <text x="446" y="229" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="${C.navy}">이용 안내</text>
    <path d="M405 253H488 M405 271H476 M405 289H483 M405 307H463" stroke="${C.teal}" stroke-width="5" stroke-linecap="round"/>
    <g transform="translate(0,344)">${interiorA}</g><g transform="translate(256,344)">${interiorB}</g>
  </svg>`, 512, 512);
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const materials = [], textures = [], M = {};
  const color = (key, c, k = 1) => { M[key] = materials.push({ name: key, color: rgba(c, k) }) - 1; };
  const texture = async (key, image) => {
    textures.push(await image);
    M[key] = materials.push({ name: key, texture: textures.length - 1 }) - 1;
  };
  await texture('Warm ivory station plaster', plasterTexture(P.cream, { seed: 151, size: 256 }));
  await texture('Quiet warm concrete', concreteTexture(P.sand, { seed: 153, joint: 0.8, size: 128 }));
  await texture('Blue slate roofing metal', metalTexture(P.navy, { seed: 157, size: 128 }));
  await texture('Opaque sky-reflective glass', glassTexture({ tint: P.sky, curtain: P.ivory, seed: 159, size: 128 }));
  await texture('Cable-car station signs and lobby scenes', stationAtlas());
  color('Ivory enamel', P.ivory); color('Station teal', P.teal); color('Mint canopy', P.mint);
  color('Deep blue trim', P.navy); color('Inset shadow', P.charcoal); color('Warm steel', P.steel);
  color('Brass fittings', P.brass); color('Safety butter', P.butter); color('Warm lamp', P.butter, 0.92);
  color('Oak bench', WOODS.oak.base); color('Terracotta', P.clay); color('Sage leaves', P.sage);
  color('Deep foliage', P.teal, 0.78); color('Roof seam', P.steel, 0.78);
  const WALL = M['Warm ivory station plaster'], CON = M['Quiet warm concrete'], ROOF = M['Blue slate roofing metal'];
  const GLASS = M['Opaque sky-reflective glass'], SIGN = M['Cable-car station signs and lobby scenes'];
  const IV = M['Ivory enamel'], TE = M['Station teal'], MI = M['Mint canopy'];
  const NA = M['Deep blue trim'], DK = M['Inset shadow'], ST = M['Warm steel'];
  const BR = M['Brass fittings'], BUT = M['Safety butter'], LAMP = M['Warm lamp'];

  // Exact catalog footprint and full-height barrel crown; the original is a
  // square, single-storey terminal beneath a very broad slate roof.
  box(CON, 0, 0.10, 0, W - 0.10, 0.20, D - 0.10, { uv: 1.5 });
  box(WALL, 0, 1.47, 0.025, W - 0.42, 2.54, 7.82, { uv: 2.0, res: 1.30 });
  box(CON, 0, 0.32, 0.025, W - 0.38, 0.30, 7.88, { uv: 1.3 });
  box(IV, 0, 0.49, 0.025, W - 0.40, 0.045, 7.89);
  for (const x of [-3.72, 3.72]) box(IV, x, 1.56, 0.025, 0.12, 2.12, 7.42);

  // The broad original roof remains the main silhouette. Soft metal fascia
  // and a visible green leading edge make its overhang read from the street.
  box(ROOF, 0, 3.18, 0, W, 0.18, D, { uv: 1.5 });
  for (const z of [-D / 2 + 0.05, D / 2 - 0.05]) {
    box(NA, 0, 3.17, z, W - 0.05, 0.22, 0.05);
    box(IV, 0, 3.285, z, W - 0.12, 0.035, 0.045);
  }
  for (const x of [-W / 2 + 0.05, W / 2 - 0.05]) box(NA, x, 3.17, 0, 0.10, 0.22, D - 0.10);
  box(MI, 0, 3.045, 3.80, W - 0.34, 0.12, 0.78, { uv: 1.2 });
  box(TE, 0, 3.09, 4.155, W - 0.42, 0.24, 0.10);
  box(BUT, 0, 3.221, 4.151, W - 0.52, 0.025, 0.025);
  for (const x of [-3.52, 3.52]) {
    box(TE, x, 1.52, 4.075, 0.15, 2.87, 0.15);
    box(CON, x, 0.08, 4.075, 0.26, 0.16, 0.26);
    const brace = box(IV, x * 0.96, 2.81, 3.86, 0.055, 0.055, 0.52);
    transform(brace, { rotX: -35, about: [x * 0.96, 2.81, 3.86] });
  }

  // Raised machinery hall and its faceted barrel roof preserve the signature
  // pale box with rounded blue-grey roof from the source model.
  const hallFront = 2.67, hallBack = -2.98, hallZ = (hallFront + hallBack) / 2;
  const hallDepth = hallFront - hallBack, hallWidth = 4.92;
  box(WALL, 0, 3.71, hallZ, hallWidth, 0.92, hallDepth, { uv: 1.6, res: 0.80 });
  for (const z of [hallFront + 0.025, hallBack - 0.025]) {
    box(IV, 0, 3.27, z, hallWidth + 0.03, 0.10, 0.08);
    box(TE, 0, 4.17, z, hallWidth - 0.12, 0.075, 0.055);
  }
  const radius = 2.39, eaveY = 4.10, crownY = 5.095, roofZ = hallZ, roofDepth = hallDepth + 0.16;
  const arch = x => eaveY + (crownY - eaveY) * Math.sqrt(Math.max(0, 1 - (x / radius) ** 2));
  const nPanels = 7;
  for (const side of [-1, 1]) for (let i = 0; i < nPanels; i++) {
    const xa = radius * i / nPanels, xb = radius * (i + 1) / nPanels;
    const ya = arch(xa), yb = arch(xb), dx = xb - xa, dy = yb - ya;
    const length = Math.hypot(dx, dy) + 0.025;
    const cx = side * (xa + xb) / 2, cy = (ya + yb) / 2;
    const panel = box(ROOF, cx, cy, roofZ, length, 0.105, roofDepth, { uv: 1.1 });
    transform(panel, { rotZ: side * Math.atan2(dy, dx) * 180 / Math.PI, about: [cx, cy, roofZ] });
  }
  for (let i = 0; i <= nPanels; i++) {
    const x = radius * i / nPanels, y = arch(x) + 0.018;
    for (const side of i === 0 ? [1] : [-1, 1]) {
      box(NA, side * x, y, roofZ, 0.026, 0.026, roofDepth - 0.06);
    }
  }
  roundedBox(NA, 0, 5.115, roofZ, 0.12, 0.05, roofDepth - 0.08, 0.02, soft);
  // Solid end infill follows the barrel curve instead of a chunky sawtooth.
  function curvedEnd(z, sign) {
    const positions = [], normals = [], uvs = [], indices = [], slices = 16, bottom = 4.12;
    for (let i = 0; i < slices; i++) {
      const xa = -radius + (2 * radius * i) / slices, xb = -radius + (2 * radius * (i + 1)) / slices;
      const ya = Math.max(bottom, arch(xa) - 0.055), yb = Math.max(bottom, arch(xb) - 0.055);
      const corners = [[xa, bottom], [xb, bottom], [xb, yb], [xa, ya]];
      const base = positions.length / 3;
      for (const [x, y] of corners) {
        positions.push(x, y, z); normals.push(0, 0, sign); uvs.push(x / 1.6, y / 1.6);
      }
      indices.push(...(sign > 0 ? [base, base + 1, base + 2, base, base + 2, base + 3]
        : [base, base + 2, base + 1, base, base + 3, base + 2]));
    }
    allParts().push({ material: WALL, positions, normals, uvs, indices,
      box: { min: [-radius, bottom, z], max: [radius, crownY, z] } });
  }
  curvedEnd(hallFront + 0.055, 1);
  curvedEnd(hallBack - 0.055, -1);

  // Large readable front station sign and the glazed public entrance.
  box(NA, 0, 2.73, 4.005, 5.10, 0.62, 0.12);
  patch(SIGN, 0, 2.73, 4.072, 4.94, 0.49, '+z', [0, 0, 512, 104]);
  box(NA, 0, 1.19, 4.255, 1.48, 2.24, 0.13);
  box(TE, 0, 1.18, 4.315, 1.34, 2.12, 0.06);
  decal(GLASS, 0, 1.49, row.entrance.z, 1.15, 1.37, '+z');
  box(IV, 0, 1.49, 4.345, 0.045, 1.38, 0.035);
  box(IV, 0, 0.39, 4.344, 1.20, 0.36, 0.035);
  box(IV, 0, 2.25, 4.341, 1.45, 0.075, 0.065);
  for (const x of [-0.69, 0.69]) box(IV, x, 1.19, 4.343, 0.055, 2.15, 0.06);
  for (const x of [-0.30, 0.30]) {
    box(BR, x, 1.24, 4.367, 0.027, 0.36, 0.012);
    box(BR, x, 1.43, 4.367, 0.08, 0.025, 0.012);
  }
  patch(SIGN, 0, 1.96, 4.371, 0.50, 0.17, '+z', [4, 110, 158, 80]);
  // The public approach sits just under the original roof edge; each tread
  // touches the next and ends at the catalog entrance approach.
  box(CON, 0, 0.08, 4.28, 1.66, 0.16, 0.28);
  box(IV, 0, 0.18, 4.30, 1.48, 0.08, 0.22);
  box(NA, 0, 0.025, 4.297, 0.92, 0.025, 0.19);
  for (const x of [-0.40, -0.20, 0, 0.20, 0.40]) box(ST, x, 0.040, 4.297, 0.025, 0.008, 0.15);
  box(IV, -0.96, 2.12, 4.33, 0.15, 0.25, 0.07);
  roundedBox(LAMP, -0.96, 2.12, 4.367, 0.085, 0.16, 0.02, 0.009, soft);
  patch(SIGN, 0.99, 2.15, 4.37, 0.42, 0.30, '+z', [263, 202, 114, 132]);

  // Ticket counter and waiting-room views: framed, opaque glazing with
  // illustrated interior details visible in the game's standard renderer.
  function window(facing, x, y, z, w, h, scene = null) {
    const onX = facing.endsWith('x'), sign = facing.startsWith('-') ? -1 : 1;
    const ox = onX ? sign * 0.045 : 0, oz = onX ? 0 : sign * 0.045;
    box(NA, x, y, z, onX ? 0.09 : w + 0.13, h + 0.13, onX ? w + 0.13 : 0.09);
    decal(GLASS, x + ox, y, z + oz, w, h, facing);
    if (scene) patch(SIGN, x + ox + (onX ? sign * 0.009 : 0), y, z + oz + (onX ? 0 : sign * 0.009), w - 0.06, h - 0.06, facing, scene);
    const frameX = x + (onX ? sign * 0.075 : 0), frameZ = z + (onX ? 0 : sign * 0.075);
    for (const s of [-1, 1]) {
      box(IV, frameX + (onX ? 0 : s * (w / 2 + 0.025)), y,
        frameZ + (onX ? s * (w / 2 + 0.025) : 0), onX ? 0.05 : 0.055, h + 0.15, onX ? 0.055 : 0.05);
      box(IV, frameX, y + s * (h / 2 + 0.025), frameZ, onX ? 0.055 : w + 0.15, 0.055, onX ? w + 0.15 : 0.055);
    }
    box(IV, frameX, y, frameZ, onX ? 0.045 : 0.035, h - 0.03, onX ? 0.035 : 0.045);
    box(CON, frameX, y - h / 2 - 0.095, frameZ, onX ? 0.16 : w + 0.24, 0.11, onX ? w + 0.24 : 0.17);
    box(IV, frameX, y + h / 2 + 0.085, frameZ, onX ? 0.15 : w + 0.22, 0.10, onX ? w + 0.22 : 0.15);
  }
  window('+z', -2.15, 1.48, 3.982, 1.63, 1.34, [0, 344, 256, 164]);
  window('+z', 2.15, 1.48, 3.982, 1.63, 1.34, [256, 344, 256, 164]);
  patch(SIGN, -2.15, 2.28, 4.045, 1.22, 0.24, '+z', [4, 110, 158, 80]);
  patch(SIGN, 2.15, 2.28, 4.045, 1.22, 0.24, '+z', [342, 110, 166, 80]);

  // Panoramic loading-lobby windows in the elevated front gable.
  for (const x of [-1.42, 0, 1.42]) {
    box(NA, x, 3.75, hallFront + 0.105, 1.12, 0.54, 0.09);
    decal(GLASS, x, 3.75, hallFront + 0.157, 0.99, 0.42, '+z');
    for (const sx of [-1, 1]) box(IV, x + sx * 0.54, 3.75, hallFront + 0.19, 0.045, 0.55, 0.055);
    for (const y of [3.48, 4.02]) box(IV, x, y, hallFront + 0.19, 1.12, 0.045, 0.055);
    box(IV, x, 3.75, hallFront + 0.205, 0.035, 0.48, 0.035);
  }
  box(NA, 0, 4.22, hallFront + 0.10, 2.55, 0.28, 0.12);
  patch(SIGN, 0, 4.22, hallFront + 0.17, 2.42, 0.20, '+z', [174, 110, 158, 80]);
  box(IV, 0, 3.405, hallFront + 0.13, 4.65, 0.045, 0.12);

  // Side and rear windows, notice boards and a compact service door.
  for (const z of [1.32, -1.55]) window('+x', 3.83, 1.72, z, 1.28, 0.95, [256, 344, 256, 164]);
  for (const z of [1.28, -1.56]) window('-x', -3.83, 1.70, z, 1.22, 0.90, [0, 344, 256, 164]);
  for (const x of [-1.66, 1.66]) window('-z', x, 1.68, -3.92, 1.34, 0.92, [0, 344, 256, 164]);
  box(NA, 0.25, 1.18, -3.91, 1.10, 2.12, 0.11);
  box(TE, 0.25, 1.17, -3.978, 0.97, 1.98, 0.06);
  decal(GLASS, 0.25, 1.48, -4.012, 0.78, 1.28, '-z');
  box(BR, 0.56, 1.20, -4.045, 0.03, 0.30, 0.035);
  box(CON, 0.25, 0.08, -4.04, 1.30, 0.16, 0.26);
  box(IV, 0.25, 0.18, -4.055, 1.16, 0.08, 0.20);
  patch(SIGN, -2.75, 2.14, -3.976, 1.22, 0.54, '-z', [0, 202, 251, 132]);

  // Utility drains connect the broad roof gutter to ground-level shoes.
  for (const x of [-3.70, 3.70]) for (const z of [-3.77, 3.80]) {
    cylinder(TE, x, 1.70, z, 0.036, 2.86, { seg: 8, res: 0.8 });
    box(IV, x, 3.13, z, 0.11, 0.07, 0.11);
    for (const y of [0.58, 1.65, 2.72]) box(ST, x, y, z, 0.10, 0.035, 0.10);
    cylinder(TE, x, 0.18, z + (z > 0 ? 0.07 : -0.07), 0.04, 0.20, { axis: 'z', seg: 8, res: 0.8 });
  }

  // Two restrained roof vents and service access panels remain below the
  // barrel hall and within the original flat-roof silhouette.
  for (const x of [-3.18, 3.18]) {
    box(NA, x, 3.30, -2.91, 0.70, 0.10, 0.62);
    box(IV, x, 3.40, -2.91, 0.57, 0.10, 0.48);
    cylinder(ST, x, 3.61, -2.91, 0.18, 0.32, { seg: 10, res: 0.9 });
    cylinder(NA, x, 3.78, -2.91, 0.24, 0.06, { seg: 10, res: 0.9 });
    for (let y = 3.46; y < 3.70; y += 0.07) box(IV, x, y, -2.71, 0.35, 0.022, 0.025);
  }
  for (const x of [-1.82, 1.82]) {
    box(TE, x, 3.30, -2.88, 0.72, 0.08, 0.42);
    box(IV, x, 3.355, -2.88, 0.56, 0.035, 0.28);
    for (const dx of [-0.21, 0, 0.21]) box(NA, x + dx, 3.39, -2.88, 0.025, 0.025, 0.22);
  }

  // Bracket-mounted outdoor AC condenser on the right service elevation.
  for (const z of [-2.28, -1.70]) {
    box(ST, 3.70, 0.60, z, 0.40, 0.055, 0.055);
    box(ST, 3.54, 0.78, z, 0.055, 0.34, 0.055);
  }
  roundedBox(IV, 3.66, 1.12, -1.99, 0.50, 0.64, 0.86, 0.045, soft);
  cylinder(NA, 3.923, 1.12, -2.03, 0.235, 0.025, { axis: 'x', seg: 12, res: 0.8 });
  cylinder(ST, 3.944, 1.12, -2.03, 0.07, 0.035, { axis: 'x', seg: 8, res: 0.8 });
  for (const a of [0, 60, 120]) {
    const grille = box(ST, 3.958, 1.12, -2.03, 0.022, 0.42, 0.025);
    transform(grille, { rotX: a, about: [3.958, 1.12, -2.03] });
  }
  for (let i = 0; i < 5; i++) box(ST, 3.922, 0.86 + i * 0.09, -2.34, 0.028, 0.025, 0.20);

  // Ticket and route information at the front corner, deliberately clear of
  // the centered approach; the bench faces the waiting-room windows.
  box(NA, -3.16, 1.13, 4.02, 0.58, 1.78, 0.12);
  box(TE, -3.16, 1.13, 4.085, 0.50, 1.68, 0.06);
  patch(SIGN, -3.16, 1.18, 4.12, 0.43, 1.36, '+z', [0, 202, 251, 132]);
  for (const x of [2.74, 3.42]) {
    for (const z of [2.35, 2.72]) box(NA, x, 0.23, z, 0.055, 0.46, 0.055);
    for (const z of [2.32, 2.47, 2.62, 2.77]) box(M['Oak bench'], 3.08, 0.49, z, 0.78, 0.055, 0.105);
    box(NA, x, 0.62, 2.32, 0.045, 0.42, 0.045);
  }
  for (const y of [0.67, 0.81]) box(M['Oak bench'], 3.08, y, 2.32, 0.78, 0.095, 0.055);

  // Recessed litter/recycling bins and low planters soften the public facade.
  for (const [x, mat] of [[-2.62, TE], [-2.02, NA]]) {
    roundedBox(mat, x, 0.38, 4.04, 0.42, 0.72, 0.34, 0.045, soft);
    box(IV, x, 0.77, 4.04, 0.46, 0.07, 0.38);
    box(DK, x, 0.48, 4.216, 0.23, 0.08, 0.018);
    box(ST, x, 0.21, 4.218, 0.15, 0.06, 0.018);
  }
  function planter(x, z) {
    cylinder(M.Terracotta, x, 0.15, z, 0.18, 0.30, { seg: 10, res: 0.8 });
    cylinder(IV, x, 0.295, z, 0.195, 0.055, { seg: 10, res: 0.8 });
    cylinder(DK, x, 0.326, z, 0.155, 0.01, { seg: 8, res: 0.8 });
    cylinder(M['Deep foliage'], x, 0.55, z, 0.026, 0.42, { seg: 7, res: 0.8 });
    for (const [dx, dy, dz, a] of [[0, 0.54, 0, 0], [0.10, 0.48, 0.035, -28], [-0.09, 0.51, -0.04, 25]]) {
      const leaf = box(M['Sage leaves'], x + dx, dy, z + dz, 0.13, 0.31, 0.09);
      transform(leaf, { rotZ: a, about: [x + dx, dy, z + dz] });
    }
  }
  planter(-3.43, 4.00); planter(2.10, 4.00);
  box(CON, -3.14, 0.045, 3.72, 0.54, 0.09, 0.46);
  box(NA, -3.14, 0.25, 3.72, 0.40, 0.42, 0.34);
  box(IV, -3.14, 0.48, 3.72, 0.43, 0.06, 0.37);
  box(DK, -3.14, 0.34, 3.545, 0.24, 0.06, 0.018);

  return { materials, textures, bake: { rays: 48, far: 1.15, strength: 0.42 } };
}

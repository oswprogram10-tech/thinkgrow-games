// 동네 방송 스튜디오: preserve the low, wide barrel-roofed hall, projecting glazed
// entrance and roof aerial; finish it as a lived-in Korean neighbourhood studio.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, brickTexture, roofTexture,
  glassTexture, drawing,
} from '../../style.mjs';

const rgba = c => [...c.map(v => v / 255), 1];
const css = (c, k = 1) => `rgb(${c.map(v => Math.round(v * k)).join(',')})`;
const soft = { seg: 1, res: 20 };
const tube = { seg: 8, res: 18 };
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));

function signs() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${C.cream}"/>
    <rect x="4" y="4" width="504" height="116" rx="12" fill="${css(P.teal, .78)}"/>
    <rect x="10" y="10" width="492" height="104" rx="9" fill="none" stroke="${C.ivory}" stroke-width="3"/>
    <circle cx="62" cy="60" r="32" fill="${C.navy}"/><circle cx="62" cy="60" r="22" fill="${C.ivory}"/>
    <rect x="54" y="36" width="16" height="32" rx="8" fill="${C.clay}"/>
    <path d="M44 58a18 18 0 0 0 36 0M62 76v10m-14 0h28" fill="none" stroke="${C.ivory}" stroke-width="4" stroke-linecap="round"/>
    <path d="M108 45q13 15 0 30m10-39q22 24 0 48" fill="none" stroke="${C.butter}" stroke-width="4" stroke-linecap="round"/>
    <text x="317" y="67" font-family="WenQuanYi Zen Hei,sans-serif" font-size="49" font-weight="bold" text-anchor="middle" fill="${C.ivory}">방송스튜디오</text>
    <text x="317" y="97" font-family="WenQuanYi Zen Hei,sans-serif" font-size="18" text-anchor="middle" fill="${C.cream}">우리동네 작은 방송국</text>
    <g font-family="WenQuanYi Zen Hei,sans-serif" text-anchor="middle">
      <rect x="0" y="128" width="128" height="60" fill="${C.navy}"/><text x="64" y="168" font-size="28" fill="${C.ivory}">동네방송</text>
      <rect x="128" y="128" width="128" height="60" fill="${C.blush}"/><circle cx="146" cy="158" r="6" fill="${C.clay}"/><text x="194" y="168" font-size="27" fill="${C.charcoal}">생방송</text>
      <rect x="256" y="128" width="128" height="60" fill="${C.mint}"/><text x="320" y="168" font-size="26" fill="${C.navy}">미디어실</text>
      <rect x="384" y="128" width="128" height="60" fill="${C.navy}"/><text x="448" y="168" font-size="34" fill="${C.ivory}">12-3</text>
      <rect x="0" y="192" width="128" height="64" fill="${C.ivory}"/><text x="64" y="230" font-size="25" fill="${C.teal}">출입구</text>
      <rect x="128" y="192" width="128" height="64" fill="${C.cream}"/><text x="192" y="218" font-size="20" fill="${C.navy}">방송 안내</text><text x="192" y="242" font-size="14" fill="${C.charcoal}">09:00 - 18:00</text>
      <rect x="256" y="192" width="128" height="64" fill="${C.sky}"/><text x="320" y="230" font-size="23" fill="${C.navy}">분리수거</text>
      <rect x="384" y="192" width="128" height="64" fill="${C.sand}"/><text x="448" y="230" font-size="22" fill="${C.charcoal}">스튜디오</text>
    </g>
  </svg>`;
}

function rooms() {
  const scene = kind => {
    let s = `<rect width="128" height="128" fill="${css(P.navy, .78)}"/>
      <rect x="6" y="8" width="116" height="84" fill="${C.sky}"/>
      <path d="M8 94h112v28H8z" fill="${C.sand}"/>
      <path d="M10 96l52-12 60 12" fill="none" stroke="${C.warmGrey}" stroke-width="3"/>`;
    if (kind === 0) s += `<rect x="12" y="18" width="26" height="43" fill="${C.peach}"/><path d="M18 20v38m8-38v38m8-38v38" stroke="${C.clay}" stroke-width="3"/><rect x="78" y="20" width="33" height="28" rx="3" fill="${C.charcoal}"/><path d="M82 37l7-9 7 13 8-16 5 9" fill="none" stroke="${C.mint}" stroke-width="3"/><path d="M25 82h78v10H25zM32 92v24m64-24v24" stroke="${C.charcoal}" stroke-width="4" fill="${C.cream}"/><path d="M53 80V58l18-12" stroke="${C.charcoal}" stroke-width="4" fill="none"/><circle cx="73" cy="45" r="8" fill="${C.steel}"/>`;
    if (kind === 1) s += `<rect x="12" y="14" width="82" height="66" rx="4" fill="${C.sage}"/><path d="M10 20h87" stroke="${C.ivory}" stroke-width="6"/><rect x="23" y="57" width="52" height="10" fill="${C.cream}"/><path d="M31 67v23m39-23v23" stroke="${C.sand}" stroke-width="5"/><rect x="83" y="46" width="23" height="20" rx="4" fill="${C.navy}"/><path d="M83 51l-12 5v10l12-6" fill="${C.charcoal}"/><path d="M92 69v34m0-12l-17 24m17-24l17 24" fill="none" stroke="${C.charcoal}" stroke-width="4"/>`;
    if (kind === 2) s += `<path d="M14 27h96M18 40h90" stroke="${C.teal}" stroke-width="5"/><rect x="19" y="48" width="39" height="29" fill="${C.charcoal}"/><rect x="68" y="48" width="40" height="29" fill="${C.charcoal}"/><path d="M23 65l7-9 8 13 8-18 8 10m18-8h31m-31 9h23" fill="none" stroke="${C.mint}" stroke-width="3"/><path d="M19 86h90v9H19zM27 95v22m74-22v22" fill="${C.cream}" stroke="${C.charcoal}" stroke-width="3"/><rect x="47" y="100" width="31" height="8" rx="4" fill="${C.peach}"/>`;
    if (kind === 3) s += `<rect x="15" y="17" width="43" height="68" fill="${C.sand}"/><path d="M18 41h38m-38 23h38" stroke="${C.ivory}" stroke-width="5"/><path d="M24 22v14m10-14v14m10-14v14m7 8v15m-11-15v15m-10-15v15" stroke="${C.navy}" stroke-width="6"/><path d="M70 82h40v10H70zM78 92v24m24-24v24" stroke="${C.charcoal}" stroke-width="3" fill="${C.cream}"/><rect x="79" y="49" width="24" height="27" fill="${C.blush}"/><circle cx="91" cy="62" r="8" fill="${C.ivory}"/>`;
    return `<g>${s}<path d="M8 8h11v110H8m101-110h11v110h-11" fill="${C.ivory}" opacity=".78"/><path d="M14 13h24L15 70V35m75-22h15L25 109H14z" fill="${C.white}" opacity=".18"/></g>`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${[0, 1, 2, 3].map((i) => `<g transform="translate(${i % 2 * 128},${Math.floor(i / 2) * 128})">${scene(i)}</g>`).join('')}</svg>`;
}

function patch(material, x, y, z, w, h, facing, crop, atlasW = 512, atlasH = 256) {
  const p = decal(material, x, y, z, w, h, facing);
  const [u, v, rw, rh] = crop;
  p.uvs = [(u + .5) / atlasW, (v + rh - .5) / atlasH, (u + rw - .5) / atlasW, (v + rh - .5) / atlasH,
    (u + rw - .5) / atlasW, (v + .5) / atlasH, (u + .5) / atlasW, (v + .5) / atlasH];
  return p;
}

// An economical elliptical barrel vault, matching the original sixteen-panel
// profile. Shared points provide smooth light across the curved roof surface.
function vault(roof, fascia, wall, cx, z0, z1, width, eave, rise) {
  const half = width / 2, count = 16, rows = 6, thickness = .08;
  const profile = Array.from({ length: count + 1 }, (_, i) => {
    const a = Math.PI * i / count;
    return [cx - half * Math.cos(a), eave + rise * Math.sin(a), a];
  });
  const mesh = (material, positions, normals, uvs, indices) => {
    const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
    const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
    allParts().push({ material, positions, normals, uvs, indices, box: { min, max } });
  };
  for (const side of [1, -1]) {
    const p = [], n = [], uv = [], indices = [];
    for (let j = 0; j <= rows; j++) for (const [x, y, a] of profile) {
      p.push(x, y - (side === -1 ? thickness : 0), z0 + (z1 - z0) * j / rows);
      const nx = -rise * Math.cos(a), ny = half * Math.sin(a), len = Math.hypot(nx, ny);
      n.push(side * nx / len, side * ny / len, 0);
      uv.push((x - cx) / 2.4, (z0 + (z1 - z0) * j / rows) / 2.4);
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < count; i++) {
      const k = j * (count + 1) + i, q = [k, k + 1, k + count + 2, k + count + 1];
      indices.push(...(side === 1 ? [q[0], q[2], q[1], q[0], q[3], q[2]] : [q[0], q[1], q[2], q[0], q[2], q[3]]));
    }
    mesh(roof, p, n, uv, indices);
  }
  for (const [z, facing] of [[z0, -1], [z1, 1]]) {
    const p = [], n = [], uv = [], indices = [];
    for (const [x, y] of profile) {
      p.push(x, y - thickness, z, x, y, z);
      n.push(0, 0, facing, 0, 0, facing); uv.push(x / 2, 0, x / 2, 1);
    }
    for (let i = 0; i < count; i++) {
      const k = i * 2;
      indices.push(...(facing === 1 ? [k, k + 2, k + 3, k, k + 3, k + 1] : [k, k + 3, k + 2, k, k + 1, k + 3]));
    }
    mesh(fascia, p, n, uv, indices);
    const gp = [cx, eave - .04, z - facing * .075], gn = [0, 0, facing], gu = [cx / 2, eave / 2], gi = [];
    for (const [x, y] of profile) { gp.push(x, y - thickness, z - facing * .075); gn.push(0, 0, facing); gu.push(x / 2, y / 2); }
    for (let i = 0; i < count; i++) gi.push(...(facing === 1 ? [0, i + 2, i + 1] : [0, i + 1, i + 2]));
    mesh(wall, gp, gn, gu, gi);
  }
}

export default async function make(row) {
  const { w: W, d: D, h: H, entrance } = row, ex = entrance.x, ez = entrance.z;
  const textures = [
    await plasterTexture(P.cream, { size: 256, seed: 108 }),
    await brickTexture(P.sand, { size: 128, rows: 8, mortar: P.cream, seed: 108 }),
    await roofTexture(P.navy, { size: 256, rows: 8, seed: 108 }),
    await glassTexture({ size: 128, tint: P.sky, curtain: P.ivory, seed: 108 }),
    await drawing(signs(), 512, 256),
    await drawing(rooms(), 256, 256),
  ];
  const materials = [], M = {};
  const tex = (name, texture) => M[name] = materials.push({ name, texture }) - 1;
  const col = (name, color) => M[name] = materials.push({ name, color: rgba(color) }) - 1;
  tex('Warm cream plaster', 0); tex('Sand brick base', 1); tex('Blue slate roof tiles', 2);
  tex('Opaque reflected window glass', 3); tex('Korean studio sign atlas', 4); tex('Broadcast rooms behind glass', 5);
  col('Ivory painted trim', P.ivory); col('Sage canopy', P.sage); col('Deep teal frames', P.teal);
  col('Warm concrete', P.warmGrey); col('Graphite metalwork', P.charcoal); col('Brushed steel', P.steel);
  col('Brass fittings', P.brass); col('Oak timber', WOODS.oak.base); col('Clay planters', P.clay);
  col('Leaf sage', P.sage); col('Leaf mint', P.mint); col('Door lamp', P.butter);
  col('Recycling mint', P.mint); col('Roof flashing', P.navy);
  const wall = M['Warm cream plaster'], brick = M['Sand brick base'], roof = M['Blue slate roof tiles'];
  const trim = M['Ivory painted trim'], sage = M['Sage canopy'], teal = M['Deep teal frames'];
  const stone = M['Warm concrete'], dark = M['Graphite metalwork'], steel = M['Brushed steel'];
  const oak = M['Oak timber'], sign = M['Korean studio sign atlas'], room = M['Broadcast rooms behind glass'];
  const hallX = -.0225, fz = -.775, hallD = 6.6364, eave = 3.98, rise = 1.5;
  const hallW = W - .345, front = fz + hallD / 2;
  const roofY = x => eave + rise * Math.sqrt(Math.max(0, 1 - ((x - hallX) / ((W - .045) / 2)) ** 2));

  // Original wide hall and elliptical barrel roof, including its cream arched ends.
  box(stone, hallX, .09, fz, hallW + .15, .18, hallD + .15, { uv: 1.8 });
  box(brick, hallX, .36, fz, hallW + .035, .36, hallD + .035, { uv: 1.6, res: 1.4 });
  box(trim, hallX, .56, fz, hallW + .06, .065, hallD + .06);
  box(wall, hallX, 2.285, fz, hallW, 3.39, hallD, { uv: 1.8, res: 1.35 });
  vault(roof, M['Roof flashing'], wall, hallX, -D / 2, front + .15, W - .045, eave, rise);
  for (const x of [hallX - hallW / 2 - .055, hallX + hallW / 2 + .055]) {
    box(M['Roof flashing'], x, eave - .04, fz, .13, .12, hallD + .23);
  }
  for (const x of [hallX - hallW / 2 + .015, hallX + hallW / 2 - .015]) for (const z of [fz - hallD / 2 + .045, front - .045]) {
    box(trim, x, 2.10, z, .085, 3.0, .09);
  }

  const vestibuleD = 1.50, vestibuleZ = ez - .75, vestibuleW = 5.3659;
  box(stone, ex, .09, vestibuleZ, vestibuleW + .15, .18, vestibuleD + .15);
  box(brick, ex, .36, vestibuleZ, vestibuleW + .035, .36, vestibuleD + .035, { uv: 1.4 });
  box(trim, ex, .56, vestibuleZ, vestibuleW + .06, .065, vestibuleD + .06);
  box(wall, ex, 1.49, vestibuleZ, vestibuleW, 1.82, vestibuleD, { uv: 1.5 });
  box(M['Roof flashing'], ex, 2.44, vestibuleZ, vestibuleW + .26, .12, vestibuleD + .20);
  for (const x of [ex - vestibuleW / 2 - .08, ex + vestibuleW / 2 + .08]) {
    box(wall, x, 2.56, vestibuleZ, .12, .24, vestibuleD + .25);
    box(trim, x, 2.70, vestibuleZ, .16, .055, vestibuleD + .31);
  }
  for (const z of [vestibuleZ - .85, vestibuleZ + .85]) {
    box(wall, ex, 2.56, z, vestibuleW + .16, .24, .10);
    box(trim, ex, 2.70, z, vestibuleW + .28, .055, .16);
  }

  // Glazed front door aligned to the catalogue entrance, with a pair of studio windows.
  const doorZ = ez - .084;
  box(wall, ex, 1.27, ez - .18, 1.30, 2.18, .36);
  box(dark, ex, 1.235, doorZ, 1.13, 2.22, .11);
  box(teal, ex, 1.235, doorZ + .045, 1.00, 2.10, .07);
  decal(M['Opaque reflected window glass'], ex, 1.42, doorZ + .084, .80, 1.42, '+z');
  box(trim, ex, .47, doorZ + .09, .87, .24, .028);
  box(steel, ex, 1.04, doorZ + .093, .66, .035, .024);
  for (const x of [ex - .31, ex + .31]) box(M['Brass fittings'], x, 1.10, doorZ + .11, .035, .08, .035);
  for (const x of [ex - 1.61, ex + 1.61]) {
    // Deep frame, opaque room illustration, divided lights and a stone sill.
    const wz = vestibuleZ + vestibuleD / 2 + .035;
    box(dark, x, 1.22, wz, 1.37, 1.29, .07);
    decal(M['Opaque reflected window glass'], x, 1.22, wz + .043, 1.24, 1.16, '+z');
    patch(room, x, 1.22, wz + .05, 1.21, 1.13, '+z', x < ex ? [0, 0, 128, 128] : [128, 0, 128, 128], 256, 256);
    for (const dx of [-.67, .67]) box(trim, x + dx, 1.22, wz + .065, .065, 1.34, .07);
    for (const y of [.55, 1.89]) box(trim, x, y, wz + .065, 1.39, .065, .07);
    box(teal, x, 1.22, wz + .075, .035, 1.21, .035);
    box(teal, x, 1.12, wz + .075, 1.25, .035, .035);
    box(stone, x, .50, wz + .085, 1.52, .10, .20);
  }
  // A smaller street-facing production-room window on the open right wing.
  box(dark, 2.66, 2.15, front + .025, 1.34, 1.02, .07);
  decal(M['Opaque reflected window glass'], 2.66, 2.15, front + .068, 1.23, .91, '+z');
  patch(room, 2.66, 2.15, front + .075, 1.20, .88, '+z', [0, 128, 128, 128], 256, 256);
  for (const x of [1.98, 3.34]) box(trim, x, 2.15, front + .09, .06, 1.07, .06);
  for (const y of [1.63, 2.67]) box(trim, 2.66, y, front + .09, 1.4, .06, .06);
  box(teal, 2.66, 2.15, front + .10, .035, .94, .035);
  box(stone, 2.66, 1.59, front + .125, 1.52, .12, .22);

  function windowSide(x, y, z, w, h, facing, picture) {
    const nx = facing.endsWith('x'), s = facing.startsWith('+') ? 1 : -1;
    const right = nx ? [0, -s] : [s, 0], out = nx ? [s, 0] : [0, s];
    const at = (u, v, t) => [x + right[0] * u + out[0] * t, y + v, z + right[1] * u + out[1] * t];
    const rect = (m, u, v, t, a, b, depth) => box(m, ...at(u, v, t), nx ? depth : a, b, nx ? a : depth);
    rect(dark, 0, 0, .025, w + .13, h + .13, .07);
    decal(M['Opaque reflected window glass'], ...at(0, 0, .064), w, h, facing);
    if (picture !== undefined) patch(room, ...at(0, 0, .070), w - .035, h - .035, facing,
      [(picture % 2) * 128, Math.floor(picture / 2) * 128, 128, 128], 256, 256);
    for (const u of [-w / 2 - .025, w / 2 + .025]) rect(trim, u, 0, .073, .065, h + .13, .07);
    for (const v of [-h / 2 - .025, h / 2 + .025]) rect(trim, 0, v, .073, w + .12, .065, .07);
    rect(teal, 0, 0, .09, .035, h, .035);
    rect(teal, 0, -.12, .09, w, .035, .035);
    rect(stone, 0, -h / 2 - .10, facing === '+x' ? .10 : .075, w + .22, .10, facing === '+x' ? .19 : .12);
  }
  for (const [i, z] of [-2.78, -.62, 1.54].entries()) {
    windowSide(hallX + hallW / 2, 2.34, z, 1.22, .78, '+x', i === 1 ? 2 : 1);
  }
  for (const [i, z] of [-2.56, .55].entries()) windowSide(hallX - hallW / 2, 2.32, z, 1.12, .74, '-x', i + 1);
  for (const [i, x] of [-2.15, .05, 2.25].entries()) windowSide(x, 2.26, fz - hallD / 2, 1.02, .72, '-z', i === 1 ? 2 : 3);

  // Front canopy, Korean studio fascia, door lamp, intercom and readable street number.
  const canopyW = 5.56, canopyD = .70, canopyZ = D / 2 - canopyD / 2;
  box(sage, ex, 2.39, canopyZ, canopyW, .11, canopyD);
  for (let i = 0; i < 12; i++) if (i % 2 === 0) box(trim, ex - canopyW / 2 + (i + .5) * canopyW / 12, 2.45, canopyZ, canopyW / 12, .012, canopyD - .035);
  box(sage, ex, 2.34, D / 2 - .035, canopyW + .02, .18, .07);
  for (const x of [ex - 2.59, ex + 2.59]) {
    box(teal, x, 2.16, 3.67, .045, .37, .045);
    const bracket = box(steel, x, 2.20, 3.91, .035, .035, .58);
    transform(bracket, { rotX: -27, about: [x, 2.20, 3.91] });
  }
  for (const x of [ex - 1.24, ex + 1.24]) box(steel, x, 2.86, 3.62, .055, .45, .055);
  box(teal, ex, 3.03, 3.68, 3.82, .72, .13);
  patch(sign, ex, 3.03, 3.749, 3.72, .62, '+z', [0, 0, 512, 120]);
  patch(sign, ex, 2.02, ez + .004, .61, .21, '+z', [128, 128, 128, 60]);
  box(dark, ex + .76, 2.11, 3.66, .14, .25, .09);
  roundedBox(M['Door lamp'], ex + .76, 2.11, 3.72, .105, .15, .055, .022, soft);
  box(teal, ex + .76, 1.70, 3.65, .43, .27, .055);
  patch(sign, ex + .76, 1.70, 3.681, .38, .22, '+z', [384, 128, 128, 60]);
  box(dark, ex + .76, 1.12, 3.65, .11, .15, .06);
  box(steel, ex + .76, 1.16, 3.685, .07, .045, .018);

  // Two grounded steps lead to the exact entrance position and remain inside the footprint.
  box(stone, ex, .09, ez + .025, 1.42, .18, .27);
  box(trim, ex, .185, ez + .025, 1.44, .01, .27);
  box(stone, ex, .045, ez + .305, 1.66, .09, .29);

  // Waiting bench, planters, a tidy recycling pair and a small information case.
  const bx = 2.45, bz = 3.14;
  for (const x of [bx - .62, bx + .62]) {
    box(dark, x, .29, bz, .07, .42, .42);
    box(dark, x, .67, bz - .16, .06, .48, .06);
  }
  for (let i = 0; i < 4; i++) box(oak, bx, .49, bz - .17 + i * .105, 1.34, .065, .085);
  for (const y of [.67, .82]) box(oak, bx, y, bz - .17, 1.34, .075, .045);
  for (const x of [bx - .63, bx + .63]) box(oak, x, .74, bz - .17, .07, .17, .07);
  box(dark, 1.58, 1.12, front + .04, .40, .60, .08);
  patch(sign, 1.58, 1.12, front + .085, .35, .54, '+z', [128, 192, 128, 64]);

  function plant(x, z, height = .78, leaves = M['Leaf sage']) {
    cylinder(M['Clay planters'], x, .20, z, .18, .34, tube);
    cylinder(M['Clay planters'], x, .375, z, .205, .06, tube);
    cylinder(dark, x, .408, z, .16, .018, tube);
    box(oak, x, height * .64, z, .035, height * .48, .035);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4 + x, r = i === 4 ? .025 : .11;
      const lx = x + Math.cos(a) * r, lz = z + Math.sin(a) * r, ly = height * (.59 + i * .055);
      const leaf = roundedBox(leaves, lx, ly, lz, .25, .25, .12, .026, soft);
      transform(leaf, { rotY: a * 180 / Math.PI, rotZ: i % 2 ? 21 : -20, about: [lx, ly, lz] });
    }
  }
  plant(ex - 2.48, 3.99, .76, M['Leaf mint']);
  plant(ex + 2.48, 3.99, .88, M['Leaf sage']);
  plant(1.48, 3.40, .70, M['Leaf mint']);
  for (const [x, m] of [[3.50, M['Recycling mint']], [4.05, sage]]) {
    roundedBox(m, x, .31, 3.88, .40, .56, .42, .035, soft);
    box(dark, x, .61, 3.88, .43, .06, .45);
    patch(sign, x, .36, 4.098, .29, .18, '+z', [256, 192, 128, 64]);
  }

  // Wall AC, fan grille, condensate pipe, roof vents and rainwater downpipes.
  const acx = 3.85, acz = front + .25;
  for (const x of [acx - .32, acx + .32]) {
    box(steel, x, .82, acz, .055, .07, .45);
    box(steel, x, .90, acz - .16, .055, .24, .06);
  }
  roundedBox(trim, acx, 1.13, acz, .92, .53, .42, .035, soft);
  cylinder(dark, acx - .19, 1.13, acz + .222, .17, .02, { ...tube, axis: 'z' });
  cylinder(steel, acx - .19, 1.13, acz + .238, .045, .022, { ...tube, axis: 'z' });
  for (let i = 0; i < 5; i++) box(steel, acx + .16 + i * .045, 1.13, acz + .23, .012, .30, .018);
  box(trim, acx + .44, 1.70, acz - .12, .045, .95, .045);
  box(steel, acx + .44, 2.19, acz - .12, .12, .10, .09);
  for (const [x, z] of [[hallX + hallW / 2 + .06, front - .10], [hallX - hallW / 2 - .06, -3.90]]) {
    cylinder(steel, x, 1.91, z, .043, 3.60, tube);
    for (const y of [.38, 1.75, 3.36]) box(dark, x, y, z, .10, .05, .10);
    box(stone, x, .10, z, .16, .20, .16);
  }
  // Twin low studio exhausts are planted into the back roof slope.
  for (const x of [-1.75, 1.45]) {
    const z = -2.78, ry = roofY(x);
    box(M['Roof flashing'], x, ry - .005, z, .50, .14, .47);
    box(steel, x, ry + .22, z, .32, .38, .31);
    for (let i = 0; i < 3; i++) box(dark, x, ry + .14 + i * .09, z + .17, .27, .035, .035);
    roundedBox(M['Roof flashing'], x, ry + .455, z, .52, .09, .48, .025, soft);
  }
  cylinder(steel, .72, roofY(.72) + .13, -1.65, .14, .33, tube);
  cylinder(M['Roof flashing'], .72, roofY(.72) + .31, -1.65, .22, .06, tube);

  // Small receiving dish and feed arm, seated on a saddle on the curved roof.
  const dx = 2.58, dz = -1.72, dishY = roofY(dx) + .40;
  box(M['Roof flashing'], dx, roofY(dx) + .045, dz, .34, .09, .32);
  cylinder(steel, dx, roofY(dx) + .255, dz, .035, .43, tube);
  const backing = cylinder(dark, dx, dishY, dz + .08, .33, .055, { ...tube, axis: 'z', seg: 12 });
  transform(backing, { rotX: -32, about: [dx, dishY, dz + .08] });
  const dish = cylinder(trim, dx, dishY, dz + .115, .31, .05, { ...tube, axis: 'z', seg: 12 });
  transform(dish, { rotX: -32, about: [dx, dishY, dz + .115] });
  cylinder(steel, dx, dishY, dz + .31, .045, .22, { ...tube, axis: 'z' });
  const feed = box(M['Roof flashing'], dx, dishY, dz + .39, .09, .09, .10);
  transform(feed, { rotX: -32, about: [dx, dishY, dz + .39] });

  // Original aerial, with boot, mast crossbars, stays and a small warning cap.
  const ax = -2.8843, az = -2.1023;
  const aerialRoofY = roofY(ax);
  box(M['Roof flashing'], ax, aerialRoofY + .045, az, .36, .11, .34);
  cylinder(steel, ax, (aerialRoofY + .10 + H - .12) / 2, az, .028, H - aerialRoofY - .22, tube);
  for (const [i, y] of [5.28, 5.62, 5.94].entries()) {
    cylinder(M['Roof flashing'], ax, y, az, .018, .52 + i * .08, { ...tube, axis: 'x' });
    box(steel, ax, y, az, .08, .05, .07);
  }
  for (const s of [-1, 1]) {
    const stay = box(steel, ax + s * .18, aerialRoofY + .36, az, .022, .55, .022);
    transform(stay, { rotZ: s * 34, about: [ax + s * .18, aerialRoofY + .36, az] });
    box(M['Roof flashing'], ax + s * .34, aerialRoofY + .055, az, .09, .04, .16);
  }
  cylinder(M['Door lamp'], ax, H - .045, az, .055, .09, tube);

  return { materials, textures, bake: { rays: 48, far: 1.2, strength: .44 } };
}

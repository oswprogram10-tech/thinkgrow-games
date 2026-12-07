// 종합미술관 B: preserve the original low gallery, flat parapet, rooftop
// pavilion and hip roof; give its enlarged street front a lived-in art-centre feel.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, plasterTexture, brickTexture, roofTexture, concreteTexture, glassTexture, drawing,
} from '../../style.mjs';

const rgba = (c, k = 1) => [...c.map((v) => (v * k) / 255), 1];
const css = (c, k = 1) => `rgb(${c.map((v) => Math.round(v * k)).join(',')})`;
const soft = { seg: 1, res: 0.14 };
const tube = { seg: 8, res: 0.18 };

function polygon(material, points, uv = 1.6) {
  const a = points[1].map((v, k) => v - points[0][k]);
  const b = points[2].map((v, k) => v - points[0][k]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n) || 1;
  n = n.map((v) => v / length);
  const positions = points.flat(), normals = points.flatMap(() => n);
  const uvs = points.flatMap((p) => [p[0] / uv, p[2] / uv]);
  const indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const min = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k])));
  for (let k = 0; k < 3; k++) if (max[k] - min[k] < 0.002) { min[k] -= 0.001; max[k] += 0.001; }
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function patch(material, rect, x, y, z, w, h, facing = '+z', atlas = [512, 256]) {
  const p = decal(material, x, y, z, w, h, facing);
  const [sx, sy, sw, sh] = rect, [aw, ah] = atlas;
  const u0 = (sx + 0.5) / aw, u1 = (sx + sw - 0.5) / aw;
  const v0 = (sy + 0.5) / ah, v1 = (sy + sh - 0.5) / ah;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

async function galleryWindows() {
  const glass = await glassTexture({ tint: P.sky, curtain: P.ivory, seed: 125, size: 128 });
  const image = `data:${glass.mime};base64,${glass.data.toString('base64')}`;
  const scenes = [
    `<rect x="9" y="13" width="48" height="55" rx="2" fill="${css(P.ivory)}"/><rect x="14" y="18" width="38" height="45" fill="${css(P.peach)}"/><circle cx="37" cy="31" r="9" fill="${css(P.brass)}"/><path d="M17 57 28 35 39 57Z" fill="${css(P.teal)}"/><path d="M15 60h37" stroke="${css(P.navy)}" stroke-width="2"/><rect x="72" y="53" width="36" height="37" fill="${css(P.sand)}"/><path d="m77 54 9-19 9 19M90 54l9-24 10 24" fill="${css(P.lilac)}"/><path d="M12 98h105" stroke="${css(P.ivory)}" stroke-width="7"/><path d="M18 103h87" stroke="${css(P.sand)}" stroke-width="3"/>`,
    `<rect x="13" y="19" width="98" height="47" rx="2" fill="${css(P.cream)}"/><path d="m20 57 21-29 17 27 17-15 28 17Z" fill="${css(P.teal)}"/><circle cx="82" cy="34" r="11" fill="${css(P.peach)}"/><path d="M18 63h90" stroke="${css(P.brass)}" stroke-width="3"/><rect x="43" y="79" width="43" height="25" fill="${css(P.ivory)}"/><path d="M52 78q2-18 12-18t12 18" fill="${css(P.clay)}"/><path d="M28 107h73" stroke="${css(P.sand)}" stroke-width="7"/>`,
    `<rect x="19" y="15" width="88" height="58" fill="${css(P.ivory)}"/><rect x="25" y="21" width="76" height="46" fill="${css(P.lilac)}"/><circle cx="65" cy="43" r="15" fill="${css(P.butter)}"/><path d="M27 62 47 40 58 58 74 32 99 62Z" fill="${css(P.teal)}"/><path d="M20 98h88" stroke="${css(P.sand)}" stroke-width="6"/><rect x="35" y="84" width="13" height="13" fill="${css(P.clay)}"/><rect x="53" y="79" width="17" height="18" fill="${css(P.navy)}"/>`,
    `<path d="M14 23h98v41H14Z" fill="${css(P.cream)}"/><path d="M22 57q22-34 41 0 20-37 40 0Z" fill="${css(P.sage)}"/><rect x="41" y="74" width="47" height="28" fill="${css(P.ivory)}"/><circle cx="64" cy="80" r="8" fill="${css(P.brass)}"/><path d="M26 107h75" stroke="${css(P.sand)}" stroke-width="7"/><path d="M18 15 87 117M67 5l47 73" stroke="white" stroke-width="5" opacity=".32"/>`,
  ];
  const body = scenes.map((scene, i) => `<g transform="translate(${(i % 2) * 128} ${Math.floor(i / 2) * 128})"><image xlink:href="${image}" width="128" height="128"/>${scene}<path d="M7 9h114M10 12l46 104" stroke="white" stroke-width="3" opacity=".2"/></g>`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="256" height="256">${body}</svg>`, 256, 256);
}

function signSheet() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${c.ivory}"/>
    <rect x="0" y="0" width="512" height="104" rx="8" fill="${c.teal}"/>
    <rect x="6" y="6" width="500" height="92" rx="5" fill="none" stroke="${c.cream}" stroke-width="3"/>
    <path d="M27 75 49 26 73 75Z" fill="${c.cream}"/><circle cx="68" cy="30" r="11" fill="${c.butter}"/>
    <text x="305" y="65" font-family="WenQuanYi Zen Hei" font-size="53" font-weight="bold" fill="${c.ivory}" text-anchor="middle">종합미술관</text>
    <text x="305" y="88" font-family="WenQuanYi Zen Hei" font-size="16" letter-spacing="3" fill="${c.cream}" text-anchor="middle">우리 동네 작은 전시관</text>
    <rect x="0" y="112" width="128" height="144" fill="${c.peach}"/><circle cx="64" cy="159" r="23" fill="${c.butter}"/><path d="M23 208 48 165 66 201 84 175 108 208Z" fill="${c.teal}"/><text x="64" y="239" font-family="WenQuanYi Zen Hei" font-size="20" fill="${c.navy}" text-anchor="middle">동네의 빛</text>
    <rect x="136" y="112" width="128" height="144" fill="${c.lilac}"/><rect x="151" y="129" width="98" height="61" rx="3" fill="${c.ivory}"/><circle cx="207" cy="154" r="17" fill="${c.peach}"/><path d="M158 186 184 148 202 181 221 144 243 186Z" fill="${c.teal}"/><text x="200" y="225" font-family="WenQuanYi Zen Hei" font-size="18" fill="${c.navy}" text-anchor="middle">오늘의 작품</text>
    <rect x="272" y="112" width="112" height="64" rx="4" fill="${c.navy}"/><text x="328" y="155" font-family="WenQuanYi Zen Hei" font-size="38" fill="${c.ivory}" text-anchor="middle">24-1</text>
    <rect x="392" y="112" width="120" height="64" rx="4" fill="${c.sage}"/><text x="452" y="140" font-family="WenQuanYi Zen Hei" font-size="20" fill="${c.navy}" text-anchor="middle">관람중</text><text x="452" y="162" font-family="WenQuanYi Zen Hei" font-size="15" fill="${c.navy}" text-anchor="middle">10:00~18:00</text>
    <rect x="272" y="188" width="240" height="56" rx="4" fill="${c.cream}"/><text x="392" y="224" font-family="WenQuanYi Zen Hei" font-size="20" fill="${c.teal}" text-anchor="middle">그림 · 조각 · 이야기</text>
  </svg>`;
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const textures = [
    await plasterTexture(P.cream, { seed: 125, size: 256 }),
    await brickTexture(P.sand, { rows: 10, mortar: P.cream, seed: 125, size: 128 }),
    await roofTexture(P.navy, { rows: 8, seed: 125, size: 256 }),
    await concreteTexture(P.sand, { seed: 125, size: 128 }),
    await galleryWindows(),
    await drawing(signSheet(), 512, 256),
  ];
  const materials = [], M = {};
  const tex = (name, texture) => M[name] = materials.push({ name, texture }) - 1;
  const solid = (name, color, k = 1) => M[name] = materials.push({ name, color: rgba(color, k) }) - 1;
  tex('Warm lime plaster', 0); tex('Gallery brick plinth', 1); tex('Blue slate hip roof', 2);
  tex('Cut limestone', 3); tex('Opaque exhibition glazing', 4); tex('Museum signs and art cards', 5);
  for (const [name, color, k] of [
    ['Ivory trim', P.ivory], ['Cream shadow trim', P.sand], ['Sage canvas', P.sage], ['Deep teal joinery', P.teal, .82],
    ['Roof charcoal', P.charcoal, .83], ['Warm steel', P.steel], ['Brass hardware', P.brass], ['Oak', [180, 139, 99]],
    ['Clay pots', P.clay], ['Leaf green', P.sage, .82], ['Leaf mint', P.mint, .84], ['Dark glass frames', P.navy],
    ['Lamp glow', P.butter], ['Service blue', P.sky], ['Soft black', P.charcoal], ['Gallery pedestal', P.ivory],
  ]) solid(name, color, k);

  const wall = M['Warm lime plaster'], brick = M['Gallery brick plinth'], roof = M['Blue slate hip roof'];
  const stone = M['Cut limestone'], rooms = M['Opaque exhibition glazing'], signs = M['Museum signs and art cards'];
  const trim = M['Ivory trim'], teal = M['Deep teal joinery'], sage = M['Sage canvas'];
  const edge = M['Roof charcoal'], metal = M['Warm steel'], brass = M['Brass hardware'];
  const oak = M.Oak, dark = M['Soft black'];
  const front = 2.225, back = -2.625, bodyWidth = W - .26, bodyDepth = back * -1 + front;

  // Original silhouette: broad single-storey cream hall and inset upper gallery.
  box(stone, 0, .075, 0, W, .15, D, { uv: 1.4 });
  box(wall, 0, 1.69, (front + back) / 2, bodyWidth, 3.02, bodyDepth, { uv: 2.1, res: 1.25 });
  box(brick, 0, .385, (front + back) / 2, bodyWidth, .40, bodyDepth, { uv: 1.7 });
  box(trim, 0, .605, (front + back) / 2, bodyWidth + .025, .065, bodyDepth + .025);

  // Main flat roof, its raised pale parapet, and the distinctive upper pavilion.
  box(edge, 0, 3.275, 0, W - .16, .15, D - .16, { uv: 2.0 });
  for (const z of [-D / 2 + .11, D / 2 - .11]) {
    box(trim, 0, 3.435, z, W - .10, .28, .16);
    box(stone, 0, 3.585, z, W - .07, .045, .18);
  }
  for (const x of [-W / 2 + .11, W / 2 - .11]) {
    box(trim, x, 3.435, 0, .16, .28, D - .10);
    box(stone, x, 3.585, 0, .18, .045, D - .07);
  }
  const upperZ = -.34, upperW = 3.18, upperD = 2.48, upperBottom = 3.39, upperTop = 4.51;
  box(wall, 0, (upperBottom + upperTop) / 2, upperZ, upperW, upperTop - upperBottom, upperD, { uv: 1.7 });
  box(trim, 0, upperBottom + .065, upperZ, upperW + .09, .12, upperD + .09);
  box(trim, 0, 4.48, upperZ, upperW + .06, .075, upperD + .06);

  // Shallow, four-sided hip roof, cut within the original height and footprint.
  const x = 1.70, zf = upperZ + upperD / 2 + .12, zb = upperZ - upperD / 2 - .12;
  const eaveY = 4.535, ridgeY = H, ridgeX = .92;
  const lf = [-x, eaveY, zf], rf = [x, eaveY, zf], lb = [-x, eaveY, zb], rb = [x, eaveY, zb];
  const rlf = [-ridgeX, ridgeY, upperZ], rrf = [ridgeX, ridgeY, upperZ];
  polygon(roof, [lf, rf, rrf, rlf]);
  polygon(roof, [rf, rb, rrf]);
  polygon(roof, [lb, lf, rlf]);
  polygon(roof, [rb, lb, rlf, rrf]);
  box(edge, 0, 4.56, zf, upperW + .18, .08, .09);
  box(edge, 0, 4.56, zb, upperW + .18, .08, .09);
  for (const side of [-1, 1]) box(edge, side * (upperW / 2 + .06), 4.56, upperZ, .09, .08, upperD + .18);

  // The rooftop's gallery clerestory, little warm lamp and shallow courses.
  for (const [wx, ww] of [[-.82, .72], [.82, .72]]) {
    box(dark, wx, 4.03, .925, ww + .10, .46, .055);
    patch(rooms, wx < 0 ? [0, 0, 128, 128] : [128, 0, 128, 128], wx, 4.03, .957, ww, .36, '+z', [256, 256]);
    for (const dx of [-ww / 2 - .035, ww / 2 + .035]) box(trim, wx + dx, 4.03, .975, .055, .49, .07);
    box(trim, wx, 4.27, .975, ww + .12, .055, .07);
    box(trim, wx, 3.79, .975, ww + .12, .055, .07);
  }
  box(M['Lamp glow'], 0, 4.12, 1.06, .12, .12, .035);

  // Front windows: strong pale casing, fine muntins, dressed stone sills and displays.
  function frontWindow(wx, atlasRect) {
    const wy = 1.53, ww = 1.64, wh = 1.43, face = 2.255;
    box(dark, wx, wy, face, ww + .13, wh + .13, .075);
    patch(rooms, atlasRect, wx, wy, face + .043, ww, wh, '+z', [256, 256]);
    for (const dx of [-ww / 2 - .045, ww / 2 + .045]) box(trim, wx + dx, wy, face + .065, .075, wh + .16, .08);
    for (const dy of [-wh / 2 - .04, wh / 2 + .04]) box(trim, wx, wy + dy, face + .065, ww + .15, .075, .08);
    box(trim, wx, wy, face + .079, .042, wh, .035);
    box(trim, wx, 1.62, face + .079, ww, .035, .035);
    box(stone, wx, .755, face + .075, ww + .25, .13, .25);
    box(trim, wx, 2.33, face + .02, ww + .14, .065, .11);
  }
  frontWindow(-2.05, [0, 0, 128, 128]);
  frontWindow(2.05, [128, 0, 128, 128]);

  // Central double entry with a clear threshold, raised stone steps and push bars.
  const doorZ = 2.30;
  box(edge, 0, 1.22, doorZ - .02, 1.38, 2.30, .14);
  for (const sx of [-.62, .62]) box(trim, sx, 1.22, doorZ + .065, .10, 2.34, .14);
  box(trim, 0, 2.365, doorZ + .065, 1.34, .10, .14);
  for (const sx of [-.265, .265]) {
    box(teal, sx, 1.14, doorZ + .085, .49, 2.08, .085);
    box(M['Service blue'], sx, 1.55, doorZ + .133, .37, .86, .012);
    box(dark, sx, .48, doorZ + .134, .38, .20, .015);
    box(trim, sx, 1.05, doorZ + .15, .025, .34, .025);
    box(brass, sx + (sx < 0 ? .16 : -.16), 1.12, doorZ + .17, .035, .09, .045);
  }
  box(trim, 0, 1.14, doorZ + .145, .035, 2.02, .055);
  patch(signs, [392, 112, 120, 64], .80, 1.69, doorZ + .155, .39, .21);
  for (const sx of [-.84, .84]) {
    box(stone, sx, .50, 2.33, .28, .24, .22);
    box(trim, sx, .635, 2.33, .22, .07, .20);
    roundedBox(stone, sx, 1.335, 2.33, .17, 1.34, .18, .025, soft);
    box(trim, sx, 2.045, 2.33, .23, .10, .22);
    box(stone, sx, 2.135, 2.33, .28, .08, .24);
  }
  box(stone, 0, .11, 2.53, 1.60, .22, .34);
  box(stone, 0, .06, 2.675, 1.70, .12, .22);
  box(edge, 0, .181, 2.565, 1.13, .014, .22);
  for (const dx of [-.32, 0, .32]) box(M['Warm steel'], dx, .19, 2.565, .015, .008, .18);

  // Flat sage canopy keeps the source model's frontage; painted pinstripes and braces finish it.
  const awningZ = 2.51;
  roundedBox(sage, 0, 2.51, awningZ, 4.08, .13, .54, .025, soft);
  for (let i = 0; i < 10; i++) if (i % 2 === 0) box(trim, -1.84 + i * .4, 2.579, awningZ, .18, .008, .49);
  box(teal, 0, 2.43, 2.74, 4.08, .11, .07);
  for (const sx of [-1.79, 1.79]) {
    box(teal, sx, 2.26, 2.30, .06, .36, .07);
    const brace = box(teal, sx, 2.31, 2.40, .05, .05, .34);
    transform(brace, { rotX: -25, about: [sx, 2.31, 2.40] });
  }
  roundedBox(teal, 0, 2.95, 2.252, 3.26, .56, .16, .028, soft);
  patch(signs, [0, 0, 512, 104], 0, 2.95, 2.336, 3.16, .49);
  for (const sx of [-.99, .99]) {
    box(edge, sx, 2.12, 2.27, .10, .26, .06);
    box(M['Lamp glow'], sx, 2.12, 2.314, .075, .14, .035);
  }
  box(edge, 1.03, 1.73, 2.285, .47, .27, .045);
  patch(signs, [272, 188, 240, 56], 1.03, 1.73, 2.313, .43, .22);

  // Small mounted exhibit posters, number plate, and original-style abstract sculpture.
  for (const [sx, art] of [[-1.17, [0, 112, 128, 144]], [1.17, [136, 112, 128, 144]]]) {
    box(M['Oak'], sx, 1.55, 2.274, .48, .70, .055);
    patch(signs, art, sx, 1.55, 2.306, .43, .64);
  }
  box(stone, -3.14, .16, 2.51, .61, .32, .40);
  box(trim, -3.14, .36, 2.51, .49, .10, .32);
  polygon(brass, [[-3.32, .42, 2.50], [-2.97, .42, 2.50], [-3.16, 1.10, 2.50]], 1);
  polygon(M['Brass hardware'], [[-3.32, .42, 2.47], [-3.16, 1.10, 2.47], [-2.97, .42, 2.47]], 1);
  cylinder(brass, -3.05, 1.16, 2.51, .075, .055, { ...tube, axis: 'z' });
  patch(signs, [272, 112, 112, 64], -3.14, .36, 2.714, .42, .12);

  // A narrow slatted bench and two planters make the limited original forecourt usable.
  for (const sx of [2.55, 3.28]) {
    for (const z of [2.40, 2.64]) box(edge, sx, .24, z, .06, .46, .06);
    box(edge, sx, .48, 2.39, .07, .06, .40);
    box(edge, sx, .67, 2.38, .055, .42, .05);
  }
  for (let i = 0; i < 4; i++) box(oak, 2.915, .51, 2.40 + i * .075, .88, .045, .055);
  for (const sx of [-3.53, 3.52]) {
    cylinder(M['Clay pots'], sx, .17, 2.47, .15, .30, tube);
    cylinder(trim, sx, .32, 2.47, .17, .055, tube);
    cylinder(dark, sx, .35, 2.47, .13, .012, tube);
    cylinder(oak, sx, .54, 2.47, .022, .39, { ...tube, seg: 6 });
    for (const [dx, dy, dz, r] of [[-.09, .60, -.02, .11], [.08, .68, .025, .12], [0, .78, -.01, .105]])
      roundedBox(dy > .65 ? M['Leaf mint'] : M['Leaf green'], sx + dx, dy, 2.47 + dz, r * 1.4, .23, r, .04, soft);
  }

  // Side glazing, brackets, a compact AC condenser, and clipped downpipes.
  for (const side of [-1, 1]) {
    const sx = side * 3.668;
    for (const z of [-1.34, .18]) {
      box(dark, sx, 2.12, z, .07, .82, 1.0);
      patch(rooms, z < 0 ? [0, 128, 128, 128] : [128, 128, 128, 128], sx + side * .038, 2.12, z, .76, .72, side > 0 ? '+x' : '-x', [256, 256]);
      for (const y of [1.68, 2.56]) box(trim, sx + side * .05, y, z, .09, .06, 1.08);
      for (const zz of [z - .53, z + .53]) box(trim, sx + side * .05, 2.12, zz, .09, .88, .06);
      box(stone, sx + side * .045, 1.63, z, .12, .09, 1.15);
    }
    const px = side * 3.70, pz = -2.34;
    cylinder(edge, px, 1.82, pz, .043, 3.08, tube);
    for (const y of [.52, 1.65, 2.82, 3.29]) box(metal, px, y, pz, .13, .045, .10);
    cylinder(edge, px, .20, pz + (side > 0 ? .10 : -.10), .043, .20, { ...tube, axis: 'z' });
  }
  for (const z of [-1.45, -.35]) {
    const px = 3.70;
    box(metal, px, .77, z, .13, .065, .68);
    box(metal, px, .87, z + .25, .11, .25, .06);
    roundedBox(trim, 3.745, 1.10, z, .09, .50, .78, .045, soft);
    cylinder(dark, 3.786, 1.10, z - .12, .15, .012, { ...tube, axis: 'x' });
    for (let i = 0; i < 5; i++) box(metal, 3.78, .91 + i * .08, z + .26, .015, .025, .48);
  }

  // Rear workshop door, framed windows and quiet service lettering.
  for (const wx of [-1.85, -.10]) {
    box(dark, wx, 2.10, back - .04, 1.18, .94, .07);
    patch(rooms, wx < -1 ? [0, 128, 128, 128] : [128, 128, 128, 128], wx, 2.10, back - .08, 1.08, .84, '-z', [256, 256]);
    for (const dx of [-.60, 0, .60]) box(trim, wx + dx, 2.10, back - .105, .055, .98, .06);
    for (const y of [1.60, 2.60]) box(trim, wx, y, back - .105, 1.22, .055, .06);
    box(stone, wx, 1.54, back - .07, 1.30, .10, .16);
  }
  box(edge, 2.05, 1.12, back - .035, .98, 2.08, .08);
  box(teal, 2.05, 1.10, back - .09, .82, 1.92, .06);
  box(trim, 2.05, 1.10, back - .13, .04, 1.76, .025);
  box(brass, 1.76, 1.10, back - .14, .04, .20, .035);
  patch(signs, [392, 112, 120, 64], 2.05, 1.68, back - .13, .54, .20, '-z');
  for (let y = .43; y < .75; y += .07) box(edge, 2.05, y, back - .127, .56, .022, .016);
  box(stone, 2.05, .06, back - .09, 1.14, .12, .14);
  box(edge, -2.83, 1.71, back - .055, .72, .60, .06);
  for (let y = 1.48; y <= 1.91; y += .10) box(metal, -2.83, y, back - .095, .64, .025, .04);

  // Roof tank and capped exhausts sit on the flat deck behind the raised room.
  cylinder(stone, 2.55, 3.81, -2.18, .22, .44, tube);
  cylinder(trim, 2.55, 4.05, -2.18, .25, .06, tube);
  cylinder(M['Service blue'], 2.55, 4.24, -2.18, .21, .34, tube);
  cylinder(trim, 2.55, 4.42, -2.18, .24, .06, tube);
  for (const [vx, vz] of [[-2.55, -2.08], [2.08, 1.95]]) {
    cylinder(metal, vx, 3.70, vz, .10, .32, tube);
    cylinder(edge, vx, 3.87, vz, .15, .06, tube);
    cylinder(trim, vx, 3.91, vz, .18, .035, tube);
  }

  return { materials, textures, bake: { rays: 48, far: 1.2, strength: .46 } };
}

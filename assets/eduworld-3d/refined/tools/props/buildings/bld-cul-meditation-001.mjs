// 숲속 요가 & 명상 정원: retain the original small timber hall, green hipped
// roof, stepped stone spire, singing bowl and the lantern/tree garden at right.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, woodTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';

const css = (c, k = 1) => `rgb(${c.map(v => Math.round(v * k)).join(',')})`;
const rgba = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const soft = { seg: 1, res: 10, uv: 1 };

function mesh(material, positions, normals, uvs, indices) {
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

// A compact surface of revolution; also makes genuinely open bowl rims.
function lathe(material, x, z, profile, segments = 12) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let p = 0; p < profile.length - 1; p++) {
    const [r0, y0] = profile[p], [r1, y1] = profile[p + 1];
    const slope = Math.hypot(y1 - y0, r1 - r0) || 1;
    const nr = (y1 - y0) / slope, ny = (r0 - r1) / slope;
    const first = positions.length / 3;
    for (let i = 0; i <= segments; i++) {
      const a = i * Math.PI * 2 / segments, c = Math.cos(a), s = Math.sin(a);
      for (const [r, y] of [[r0, y0], [r1, y1]]) {
        positions.push(x + r * c, y, z + r * s);
        normals.push(nr * c, ny, nr * s);
        uvs.push(i / segments, y);
      }
    }
    for (let i = 0; i < segments; i++) {
      const k = first + i * 2;
      indices.push(k, k + 1, k + 3, k, k + 3, k + 2);
    }
  }
  return mesh(material, positions, normals, uvs, indices);
}

function hipRoof(material, x, z, w, d, y, topW, topD, topY) {
  const lower = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
  const upper = [[-topW / 2, -topD / 2], [topW / 2, -topD / 2], [topW / 2, topD / 2], [-topW / 2, topD / 2]];
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const pts = [[x + lower[i][0], y, z + lower[i][1]], [x + upper[i][0], topY, z + upper[i][1]],
      [x + upper[j][0], topY, z + upper[j][1]], [x + lower[j][0], y, z + lower[j][1]]];
    const a = pts[1].map((v, k) => v - pts[0][k]), b = pts[2].map((v, k) => v - pts[0][k]);
    let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const l = Math.hypot(...n); n = n.map(v => v / l);
    const at = positions.length / 3;
    positions.push(...pts.flat()); normals.push(...n, ...n, ...n, ...n);
    const along = Math.hypot(lower[i][0] - lower[j][0], lower[i][1] - lower[j][1]);
    uvs.push(0, 0, .25, .8, along - .25, .8, along, 0);
    indices.push(at, at + 1, at + 2, at, at + 2, at + 3);
  }
  return mesh(material, positions, normals, uvs, indices);
}

function label(material, x, y, z, w, h, facing, rect) {
  const p = decal(material, x, y, z, w, h, facing);
  const [u, v, sw, sh] = rect, a = u / 512, b = (u + sw) / 512, c = v / 256, d = (v + sh) / 256;
  p.uvs = [a, d, b, d, b, c, a, c];
  return p;
}

function lotusWindow(material, x, y, z, r) {
  const positions = [x, y, z], normals = [0, 0, 1], uvs = [64 / 512, 164 / 256], indices = [];
  for (let i = 0; i <= 16; i++) {
    const a = i * Math.PI * 2 / 16, c = Math.cos(a), s = Math.sin(a);
    positions.push(x + r * c, y + r * s, z); normals.push(0, 0, 1);
    uvs.push((64 + c * 61) / 512, (164 - s * 61) / 256);
    if (i) indices.push(0, i, i + 1);
  }
  return mesh(material, positions, normals, uvs, indices);
}

async function signsTexture() {
  const ink = css(P.charcoal), cream = css(P.ivory), green = css(P.teal, .65), sage = css(P.sage);
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${cream}"/>
    <rect x="3" y="3" width="506" height="94" rx="12" fill="${cream}" stroke="${green}" stroke-width="5"/>
    <g fill="${green}"><path d="M34 61Q13 54 17 32Q36 33 39 53Q43 29 62 28Q65 50 44 61Z"/>
      <path d="M37 61Q39 43 40 24Q53 40 42 61Z"/></g>
    <text x="285" y="51" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="38" fill="${green}">숲속 요가 &amp; 명상 정원</text>
    <text x="284" y="78" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="${ink}">고요한 숨 · 편안한 하루</text>
    <rect x="0" y="100" width="128" height="128" fill="${css(P.sky)}"/>
    <circle cx="64" cy="164" r="59" fill="${cream}"/>
    <g fill="${sage}" stroke="${green}" stroke-width="3">
      <path d="M64 188Q21 180 25 149Q54 149 64 178Q74 149 103 149Q107 180 64 188Z"/>
      <path d="M64 188Q39 157 64 132Q89 157 64 188Z"/>
      <path d="M28 188Q64 205 100 188" fill="none" stroke-width="5"/>
    </g>
    <rect x="131" y="103" width="122" height="58" rx="5" fill="${green}"/>
    <text x="192" y="145" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="36" fill="${cream}">12-3</text>
    <rect x="132" y="169" width="120" height="55" rx="5" fill="${sage}"/>
    <text x="192" y="205" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="29" fill="${green}">영업중</text>
    <rect x="259" y="103" width="250" height="150" rx="8" fill="${green}"/>
    <g text-anchor="middle" font-family="WenQuanYi Zen Hei" fill="${cream}">
      <text x="384" y="135" font-size="26">오늘의 수련</text>
      <text x="384" y="170" font-size="24">요가 09:00</text>
      <text x="384" y="203" font-size="24">명상 18:00</text>
      <text x="384" y="235" font-size="15">잠시, 쉬어 가세요</text>
    </g>
  </svg>`, 512, 256);
}

async function roomTexture() {
  const c = (n, k = 1) => css(P[n], k);
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${c('cream')}"/>
    <rect x="25" y="20" width="206" height="143" fill="${c('sand')}"/>
    <rect x="37" y="30" width="180" height="92" fill="${c('sage')}"/>
    <path d="M37 79Q70 37 105 73T174 68T217 73V122H37Z" fill="${c('teal', .9)}"/>
    <g stroke="${css(WOODS.oak.base, .8)}" stroke-width="5"><path d="M82 30V123M129 30V123M174 30V123M37 76H217"/></g>
    <path d="M0 162H256V256H0Z" fill="${css(WOODS.oak.base)}"/>
    <path d="M40 162L0 256M98 162L85 256M159 162L170 256M217 162L256 256M0 204H256M0 238H256" fill="none" stroke="${c('sand', .86)}" stroke-width="2"/>
    <path d="M48 183H109L101 238H22Z" fill="${c('lilac')}"/>
    <path d="M150 183H206L237 238H159Z" fill="${c('mint')}"/>
    <ellipse cx="69" cy="187" rx="21" ry="10" fill="${c('blush')}"/>
    <ellipse cx="179" cy="187" rx="20" ry="10" fill="${c('sage')}"/>
    <rect x="104" y="128" width="51" height="37" rx="3" fill="${css(WOODS.oak.base, .8)}"/>
    <g fill="${c('ivory')}"><rect x="110" y="133" width="37" height="6" rx="3"/><rect x="110" y="143" width="37" height="6" rx="3"/><rect x="110" y="153" width="37" height="6" rx="3"/></g>
    <path d="M210 163H233L237 134H206Z" fill="${c('clay')}"/>
    <path d="M220 138Q188 122 199 102Q218 109 220 127Q222 93 242 89Q253 119 226 134Z" fill="${c('sage', .8)}"/>
    <path d="M0 0H28L35 162H0ZM232 0H256V162H223Z" fill="${c('ivory')}"/>
    <g stroke="${c('sand')}" stroke-width="3"><path d="M9 0L15 160M21 0L26 160M243 0L236 160"/></g>
    <path d="M35 0H79L0 122V62ZM196 0H215L45 256H26Z" fill="${c('sky')}" opacity=".26"/>
  </svg>`, 256, 256);
}

export default async function make(row) {
  const materials = [], textures = [], M = {};
  const color = (name, p, k = 1) => (M[name] = materials.push({ name, color: rgba(p, k) }) - 1);
  const tex = async (name, image) => {
    textures.push(await image); M[name] = materials.push({ name, texture: textures.length - 1 }) - 1;
  };
  await tex('Warm lime plaster', plasterTexture(P.cream, { size: 256 }));
  await tex('Oiled oak timber', woodTexture('oak', { size: 256, marks: false }));
  await tex('Muted jade roof tiles', roofTexture(P.teal, { size: 256, rows: 6 }));
  await tex('Opaque reflected glass', glassTexture({ tint: P.sky, size: 128 }));
  await tex('Korean signs and lotus', signsTexture());
  await tex('Yoga room behind glass', roomTexture());
  color('Stone', P.warmGrey); color('Pale stone', P.sand); color('Ivory trim', P.ivory);
  color('Dark timber', WOODS.walnut.base, .85); color('Jade edge', P.teal, .72);
  color('Sage foliage', P.sage, .82); color('Mint foliage', P.mint, .8);
  color('Plant shadow', P.sage, .64); color('Terracotta', P.clay); color('Soil', WOODS.walnut.base, .65);
  color('Brass', P.brass); color('Brass shadow', P.brass, .7); color('Slate', P.charcoal);
  color('Silver', P.steel); color('Soft pink', P.blush); color('Soft lilac', P.lilac);
  color('Lantern glow', P.butter); color('Vent', P.charcoal, .8);
  const wall = M['Warm lime plaster'], wood = M['Oiled oak timber'], dark = M['Dark timber'];
  const roof = M['Muted jade roof tiles'], glass = M['Opaque reflected glass'], signs = M['Korean signs and lotus'];
  const stone = M.Stone, ivory = M['Ivory trim'], jade = M['Jade edge'];

  // The original's stone island determines the exact town footprint.
  roundedBox(stone, 0, .075, 0, row.w, .15, row.d, .025, soft);
  roundedBox(wall, 0, .195, 0, row.w - .16, .09, row.d - .16, .02, soft);
  box(M['Pale stone'], 0, .265, 0, row.w - .30, .05, row.d - .30);
  for (const x of [-1.8, -1.0, -.2, .6, 1.4, 2.2]) box(stone, x, .292, 1.96, .014, .008, .34);

  const hx = -.64, hz = -.16, left = -2.28, right = 1.0, back = -1.94, front = 1.62;
  box(wall, hx, 1.66, hz, 3.28, 2.74, 3.56, { uv: 1.2, res: .8 });
  box(wood, hx, .43, hz, 3.32, .28, 3.60, { uv: 1.4 });
  for (const x of [left, right]) for (const z of [back, front]) {
    box(wood, x, 1.70, z, .14, 2.82, .14, { uv: 1.3 });
    box(dark, x, .37, z, .19, .16, .19);
  }
  for (const z of [back - .01, front + .01]) {
    box(wood, hx, 2.96, z, 3.42, .17, .14, { uv: 1.2 });
    box(wood, hx, .94, z, 3.3, .075, .065, { uv: 1.3 });
  }
  for (const x of [left - .01, right + .01]) {
    box(wood, x, 2.96, hz, .14, .17, 3.64, { uv: 1.2 });
    box(wood, x, .94, hz, .065, .075, 3.56, { uv: 1.3 });
    for (const z of [-.85, .55]) box(wood, x, 1.66, z, .07, 2.55, .07);
  }

  // A low hipped roof and a raised timber plinth, matching the old silhouette.
  hipRoof(roof, hx, hz, 3.64, 4.04, 3.03, 2.06, 1.84, 3.57);
  for (const z of [-2.18, 1.86]) box(jade, hx, 3.005, z, 3.64, .095, .07);
  for (const x of [-2.46, 1.18]) box(jade, x, 3.005, hz, .04, .095, 4.04);
  // Narrow hip caps make the four roof slopes read clearly at street distance.
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
    const length = Math.hypot(.75, .53, 1.06);
    const cap = box(jade, 0, 0, 0, .055, .04, length);
    transform(cap, { rotX: Math.asin(.53 / length) * 180 / Math.PI });
    transform(cap, { rotY: Math.atan2(dx * .75, dz * 1.06) * 180 / Math.PI,
      move: [hx + dx * 1.405, 3.325, hz + dz * 1.45] });
  }
  roundedBox(dark, hx, 3.62, -.22, 2.05, .27, 1.76, .025, soft);
  box(wood, hx, 3.77, -.22, 2.10, .07, 1.81);
  // Four tapered stone tiers, fine cap bands, and the original gold finial.
  const sx = -1.13, sz = -.40;
  for (const [r0, y0, r1, y1, material] of [
    [.43, 3.805, .34, 4.34, M.Slate], [.345, 4.34, .26, 4.84, M.Silver],
    [.265, 4.84, .18, 5.28, M.Stone], [.185, 5.28, .105, 5.60, M.Slate],
  ]) {
    lathe(material, sx, sz, [[0, y0], [r0, y0], [r1, y1], [0, y1]], 10);
    cylinder(M.Silver, sx, y0 + .025, sz, r0 + .015, .045, { seg: 10, res: 10 });
  }
  lathe(M.Brass, sx, sz, [[0, 5.58], [.11, 5.58], [.025, row.h - .05], [0, row.h]], 10);
  // A large singing bowl and its upright wooden striker are a retained landmark.
  roundedBox(M['Soft pink'], -.12, 3.87, -.15, .91, .14, .85, .055, soft);
  cylinder(M['Brass shadow'], -.12, 3.98, -.15, .25, .09, { seg: 12, res: 10 });
  lathe(M.Brass, -.12, -.15, [[0, 4.01], [.24, 4.01], [.35, 4.33], [.40, 4.64], [.355, 4.64], [.31, 4.36], [.2, 4.10], [0, 4.10]], 16);
  cylinder(M['Brass shadow'], -.12, 4.105, -.15, .20, .01, { seg: 12, res: 10 });
  cylinder(dark, -.06, 4.59, -.18, .055, 1.18, { seg: 8, res: 10 });
  cylinder(M.Terracotta, -.06, 5.17, -.18, .064, .09, { seg: 8, res: 10 });

  // Broad nameboard reads from the street; the round lotus keeps the old emblem.
  roundedBox(wood, hx, 2.715, 1.735, 3.09, .59, .13, .035, soft);
  label(signs, hx, 2.725, 1.803, 2.96, .53, '+z', [0, 0, 512, 100]);
  cylinder(dark, -1.39, 1.61, 1.68, .51, .09, { axis: 'z', seg: 8, res: 10 });
  cylinder(M.Brass, -1.39, 1.61, 1.733, .445, .025, { axis: 'z', seg: 16, res: 10 });
  lotusWindow(signs, -1.39, 1.61, 1.749, .415);
  for (const x of [-2.02, -.76]) {
    box(dark, x, 1.62, 1.67, .32, 1.48, .09);
    decal(glass, x, 1.62, 1.718, .24, 1.32, '+z');
    box(ivory, x, .925, 1.715, .36, .09, .16);
    box(wood, x, 1.62, 1.725, .035, 1.33, .025);
  }

  // Short forward vestibule puts the actual door assembly at x=0, z=d/2.
  for (const x of [-.56, .56]) box(wall, x, 1.35, 1.94, .12, 2.12, .60);
  box(wood, 0, .33, 2.07, 1.12, .08, .42);
  roundedBox(ivory, 0, .305, 2.17, 1.28, .03, .22, .012, soft);
  for (const x of [-.51, .51]) box(wood, x, 1.38, 2.23, .10, 2.12, .10);
  box(wood, 0, 2.42, 2.23, 1.12, .12, .10);
  box(dark, 0, 1.36, 2.218, .93, 1.98, .035);
  decal(glass, 0, 1.57, 2.238, .83, 1.35, '+z');
  decal(M['Yoga room behind glass'], 0, 1.33, 2.240, .74, .70, '+z');
  box(wood, 0, .60, 2.242, .89, .43, .045);
  for (const y of [.89, 2.24]) box(wood, 0, y, 2.245, .93, .055, .04);
  box(M.Brass, .30, 1.37, 2.272, .035, .34, .015);
  for (const y of [1.22, 1.52]) box(M.Brass, .30, y, 2.25, .04, .025, .05);
  label(signs, 0, 1.91, 2.241, .48, .22, '+z', [128, 164, 128, 64]);
  label(signs, .77, 2.12, 1.707, .29, .145, '+z', [128, 100, 128, 64]);
  roundedBox(jade, 0, 2.55, 1.95, 1.36, .10, .66, .025, soft);
  box(wood, 0, 2.47, 1.97, 1.33, .06, .61);
  for (const x of [-.50, -.30, -.10, .10, .30, .50]) box(ivory, x, 2.602, 1.95, .10, .009, .59);
  box(dark, -.69, 2.27, 2.03, .09, .28, .12);
  roundedBox(M['Lantern glow'], -.69, 2.27, 2.10, .12, .20, .09, .018, soft);
  box(jade, -.69, 2.39, 2.10, .18, .04, .14);

  function sideWindow(x, z, width = 1.57, height = 1.30) {
    const y = 1.84;
    box(dark, x, y, z, .09, height + .16, width + .16);
    decal(glass, x + .047, y, z, width, height, '+x');
    decal(M['Yoga room behind glass'], x + .050, y - .015, z, width * .89, height * .91, '+x');
    for (const dz of [-width / 2, width / 2]) box(wood, x + .062, y, z + dz, .05, height + .05, .065);
    for (const dy of [-height / 2, height / 2]) box(wood, x + .062, y + dy, z, .05, .065, width + .04);
    box(wood, x + .07, y, z, .05, height, .045);
    box(ivory, x + .10, y - height / 2 - .06, z, .23, .11, width + .23);
  }
  sideWindow(1.025, -.34);
  // A second studio window gives the formerly blank side a lived-in rear view.
  box(dark, -2.30, 1.86, -.12, .11, 1.24, 1.84);
  decal(glass, -2.357, 1.86, -.12, 1.66, 1.08, '-x');
  decal(M['Yoga room behind glass'], -2.360, 1.845, -.12, 1.46, .97, '-x');
  for (const z of [-.95, -.12, .71]) box(wood, -2.375, 1.86, z, .035, 1.13, .055);
  for (const y of [1.30, 2.42]) box(wood, -2.375, y, -.12, .035, .065, 1.77);
  box(ivory, -2.37, 1.23, -.12, .22, .10, 1.93);
  for (const y of [.68, .79, .90]) box(wood, -2.332, y, -.12, .04, .035, 1.77);
  // A quiet rear window, with real sills, service fittings and supported AC.
  box(dark, -.91, 2.02, -1.995, 1.54, .85, .08);
  decal(glass, -.91, 2.02, -2.038, 1.38, .68, '-z');
  for (const x of [-1.37, -.91, -.45]) box(wood, x, 2.02, -2.055, .045, .72, .04);
  box(ivory, -.91, 1.58, -2.05, 1.67, .09, .23);
  for (const x of [-1.23, -.59]) {
    box(M.Slate, x, .95, -2.08, .055, .17, .27);
    box(M.Slate, x, 1.07, -1.99, .055, .29, .07);
  }
  roundedBox(ivory, -.91, 1.13, -2.11, 1.02, .48, .25, .035, soft);
  cylinder(stone, -.99, 1.14, -2.244, .18, .018, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.Vent, -.99, 1.14, -2.258, .148, .012, { axis: 'z', seg: 12, res: 10 });
  for (const a of [0, 60, 120]) transform(box(M.Silver, -.99, 1.14, -2.267, .286, .014, .014), { rotZ: a, about: [-.99, 1.14, -2.267] });
  for (const y of [1.03, 1.09, 1.15, 1.21]) box(stone, -.61, y, -2.241, .17, .016, .014);
  box(ivory, -.33, 1.12, -2.015, .06, .49, .07);
  cylinder(stone, -2.34, 1.66, -1.93, .038, 2.65, { seg: 8, res: 10 });
  for (const y of [.65, 1.65, 2.65]) box(jade, -2.34, y, -1.94, .11, .045, .11);
  cylinder(stone, -2.34, .33, -1.99, .038, .17, { axis: 'z', seg: 8, res: 10 });
  box(jade, hx, 3.025, -2.16, 3.57, .075, .12);
  cylinder(stone, -2.34, 2.97, -2.045, .038, .23, { axis: 'z', seg: 8, res: 10 });
  cylinder(stone, -2.34, 3.0, -2.16, .045, .11, { seg: 8, res: 10 });
  cylinder(M.Silver, .37, 3.28, -1.57, .095, .43, { seg: 8, res: 10 });
  cylinder(jade, .37, 3.51, -1.57, .145, .055, { seg: 8, res: 10 });

  // Raked gravel, stepping stones, a stone lantern and the retained garden tree.
  roundedBox(stone, 1.82, .325, -.14, 1.05, .09, 3.80, .04, soft);
  box(M['Pale stone'], 1.82, .375, -.14, .91, .025, 3.64);
  for (let z = -1.82; z < 1.60; z += .21) box(wall, 1.81, .391, z, .80, .009, .025);
  for (const z of [-1.68, -.90, -.14, .62, 1.46]) roundedBox(stone, 1.58, .415, z, .36, .055, .32, .06, soft);
  const lx = 1.96, lz = .90;
  cylinder(M['Plant shadow'], lx, .43, lz, .29, .09, { seg: 8, res: 10 });
  cylinder(stone, lx, .51, lz, .21, .10, { seg: 8, res: 10 });
  box(stone, lx, .96, lz, .14, .83, .14);
  roundedBox(stone, lx, 1.36, lz, .49, .12, .44, .02, soft);
  box(M['Lantern glow'], lx, 1.56, lz, .27, .30, .25);
  for (const dx of [-.17, .17]) for (const dz of [-.16, .16]) box(stone, lx + dx, 1.56, lz + dz, .055, .34, .055);
  box(stone, lx, 1.745, lz, .59, .055, .54);
  hipRoof(stone, lx, lz, .61, .56, 1.75, .16, .15, 1.91);
  cylinder(M.Brass, lx, 1.96, lz, .06, .10, { seg: 8, res: 10 });

  const tx = 1.84, tz = -1.35;
  roundedBox(M['Plant shadow'], tx, .46, tz, .89, .14, .84, .10, soft);
  cylinder(wood, tx, 1.07, tz, .075, 1.13, { seg: 8, res: 10 });
  transform(cylinder(wood, tx + .10, 1.52, tz, .045, .51, { seg: 8, res: 10 }), { rotZ: -35, about: [tx + .10, 1.52, tz] });
  roundedBox(M['Plant shadow'], tx, 1.84, tz, .99, .46, .90, .20, soft);
  roundedBox(M['Sage foliage'], tx + .12, 2.10, tz - .04, .86, .46, .79, .20, soft);
  roundedBox(M['Mint foliage'], tx - .10, 2.33, tz - .04, .64, .32, .59, .14, soft);
  roundedBox(stone, 1.54, .455, -1.92, .32, .135, .21, .06, soft);
  roundedBox(M['Plant shadow'], 1.55, .518, -1.92, .19, .025, .14, .011, soft);
  roundedBox(stone, 2.20, .46, -1.89, .23, .145, .24, .065, soft);

  // Garden bench, its seat and back made of separate oak slats.
  for (const z of [-.65, .07]) for (const x of [1.75, 2.10]) box(jade, x, .53, z, .055, .30, .065);
  for (const x of [1.75, 1.91, 2.07]) box(wood, x, .71, -.29, .13, .07, 1.02);
  for (const z of [-.66, .08]) box(jade, 2.13, .91, z, .045, .56, .045);
  for (const y of [.91, 1.10]) box(wood, 2.13, y, -.29, .055, .13, 1.05);
  cylinder(M['Soft lilac'], 1.91, .815, -.47, .07, .34, { axis: 'z', seg: 10, res: 10 });
  cylinder(ivory, 1.91, .815, -.47, .071, .055, { axis: 'z', seg: 10, res: 10 });

  // Framed daily class board, with two feet and an actual rear support.
  roundedBox(wood, 1.19, .93, 1.87, .62, .87, .07, .025, soft);
  label(signs, 1.19, .93, 1.908, .54, .76, '+z', [256, 100, 256, 156]);
  for (const x of [.95, 1.43]) {
    box(wood, x, .50, 1.88, .055, .42, .07);
    transform(box(wood, x, .68, 1.63, .055, .83, .055), { rotX: -22, about: [x, .68, 1.63] });
  }
  box(wood, 1.19, .43, 1.64, .50, .045, .045);

  function pot(x, z, s = 1) {
    lathe(M.Terracotta, x, z, [[0, .29], [.13 * s, .29], [.18 * s, .29 + .29 * s], [0, .29 + .29 * s]], 8);
    cylinder(M.Soil, x, .29 + .29 * s, z, .15 * s, .013, { seg: 8, res: 10 });
    for (const [dx, dz, h] of [[-.10, 0, .38], [.10, .04, .47], [0, -.07, .59]]) {
      transform(roundedBox(M['Sage foliage'], x + dx * s, .29 + (.27 + h / 2) * s, z + dz * s,
        .12 * s, h * s, .095 * s, .045 * s, soft), { rotZ: -dx * 160, about: [x + dx * s, .29 + .27 * s, z + dz * s] });
    }
  }
  pot(-1.98, 1.99); pot(1.25, -.92, .7);
  // Discreet rear waste / recycling boxes, with lids and visible slots.
  for (const [x, mat] of [[.25, jade], [.62, M['Sage foliage']]]) {
    roundedBox(mat, x, .53, -2.07, .28, .48, .27, .035, soft);
    roundedBox(ivory, x, .785, -2.07, .30, .05, .29, .018, soft);
    box(M.Vent, x, .67, -2.212, .16, .045, .015);
  }
  return { materials, textures, bake: { rays: 48, far: .9, strength: .43 } };
}

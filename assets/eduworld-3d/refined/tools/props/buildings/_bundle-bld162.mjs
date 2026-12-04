// C05 coffee shop A and the paired tea houses. The measured original shells,
// hipped roofs, veranda, parapets and offset rooftop gable stay in place.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture, brickTexture, roofTexture } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const scale = (c, k) => c.map(v => v * k);
const rgba = c => [...c.map(v => v / 255), 1];
const css = c => `rgb(${c.map(Math.round).join(',')})`;
const GREEN = [P.teal[0]*0.294, P.teal[1]*0.375, P.teal[2]*0.329];
const WINE = scale(mix(P.clay, P.charcoal, 0.25), 0.58);
const SLATE = mix(mix(P.navy, P.teal, 0.22), P.charcoal, 0.16);
const LEAF = scale(mix(P.teal, P.sage, 0.65), 0.70);
const M = { wall: 0, trim: 1, stone: 2, roof: 3, roofEdge: 4, wood: 5, joinery: 6,
  canopy: 7, stripe: 8, glass: 9, dark: 10, brass: 11, metal: 12, clay: 13,
  leaf: 14, leafLight: 15, bloom: 16, atlas: 17, brick: 18, light: 19, sign: 20 };

// One shared 256px drawing atlas: the three shop names, notices and restrained
// interior silhouettes. Glass is otherwise an untextured, flat original colour.
const CROP = { coffee: [0, 0, 256, 48], teaA: [0, 48, 256, 48], teaB: [0, 96, 256, 48],
  coffeeShelf: [0, 144, 128, 48], teaShelf: [128, 144, 128, 48],
  menuCoffee: [0, 192, 64, 64], menuTea: [64, 192, 64, 64],
  open: [128, 192, 64, 24], number: [192, 192, 64, 24],
  recycle: [128, 216, 64, 40], room: [192, 216, 64, 40] };

function picture(which, x, y, z, w, h, facing = '+z') {
  const part = decal(M.atlas, x, y, z, w, h, facing), [u, v, cw, ch] = CROP[which];
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (u + part.uvs[i] * cw) / 256;
    part.uvs[i + 1] = (v + part.uvs[i + 1] * ch) / 256;
  }
  return part;
}

async function atlas() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
  const sign = (y, color, name, sub, tea) => `<g transform="translate(0 ${y})">
    <rect width="256" height="48" fill="${color}"/>
    <rect x="2" y="2" width="252" height="44" rx="2" fill="none" stroke="${c.brass}" stroke-width="1.4"/>
    <g stroke="${c.cream}" stroke-width="1.8" fill="none" stroke-linecap="round">
      <path d="M13 22h23v9q0 8-11 8t-12-8z M36 24h4q7 8-4 9 M10 42h31 M20 17q-4-4 0-8 M29 17q-4-4 0-8"/>
      ${tea ? `<path d="M9 15q-2-8 8-10q1 9-8 10" fill="${c.sage}"/>` : ''}
    </g>
    <text x="149" y="26" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${tea ? 27 : 25}" fill="${c.ivory}">${name}</text>
    <text x="149" y="40" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="8.5" fill="${c.butter}">${sub}</text>
  </g>`;
  const bg = 'rgb(159,207,197)'; // sRGB equivalent of original linear RGB .347/.624/.558
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${c.cream}"/>
    ${sign(0, css(GREEN), '커피전문점', '갓 볶은 커피 · 동네의 쉼', false)}
    ${sign(48, css(GREEN), '찻집', '따뜻한 전통차 · 다과', true)}
    ${sign(96, css(WINE), '찻집', '차와 꽃 · 이층 다실', true)}
    <g transform="translate(0 144)">
      <rect width="128" height="48" fill="${bg}"/>
      <g opacity=".52"><path d="M4 22h119v3H4 M4 45h119v3H4" fill="${c.sand}"/>
        <path d="M10 10h11v10H10 M28 12h11v8H28 M46 10h11v10H46 M15 32h16v11H15 M39 33h16v10H39" fill="${c.cream}"/>
        <path d="M71 42V15h39v27z" fill="${c.charcoal}"/><path d="M76 20h26v10H76" fill="${c.steel}"/>
        <path d="M81 32v6m16-6v6" stroke="${c.brass}" stroke-width="2"/>
        <path d="M78 38h7v6h-7 M94 38h7v6h-7" fill="${c.cream}"/>
      </g>
    </g>
    <g transform="translate(128 144)">
      <rect width="128" height="48" fill="${bg}"/>
      <g opacity=".55"><path d="M4 23h120v3H4 M4 45h120v3H4" fill="${c.sand}"/>
        <g fill="${c.cream}"><path d="M11 7h12v15H11 M30 11h13v11H30 M51 7h12v15H51"/>
          <path d="M12 36h14v7H12 M35 36h14v7H35 M57 36h14v7H57"/></g>
        <path d="M12 10h10 M31 14h11 M52 10h10" stroke="${c.clay}" stroke-width="3"/>
        <path d="M79 36q-4-20 11-20q15 0 11 20z M99 23q13-7 15 2l-12 5 M77 18l-7-9 M80 39h24" fill="${c.brass}" stroke="${c.brass}" stroke-width="2"/>
        <path d="M85 15h11 M90 15v-5" stroke="${c.charcoal}" stroke-width="2"/>
      </g>
    </g>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="0" y="192" width="64" height="64" fill="${css(GREEN)}"/>
      <text x="32" y="205" font-size="10" fill="${c.ivory}">오늘의 커피</text>
      <path d="M7 211h50" stroke="${c.brass}"/>
      <text x="32" y="225" font-size="8" fill="${c.cream}">아메리카노</text>
      <text x="32" y="238" font-size="8" fill="${c.cream}">따뜻한 라떼</text>
      <text x="32" y="250" font-size="7" fill="${c.butter}">작은 쉼 한 잔</text>
      <rect x="64" y="192" width="64" height="64" fill="${css(GREEN)}"/>
      <text x="96" y="205" font-size="11" fill="${c.ivory}">오늘의 차</text>
      <path d="M71 211h50" stroke="${c.brass}"/>
      <text x="96" y="225" font-size="8" fill="${c.cream}">대추차 · 유자차</text>
      <text x="96" y="238" font-size="8" fill="${c.cream}">녹차 · 오미자차</text>
      <text x="96" y="250" font-size="7" fill="${c.butter}">차와 다과</text>
      <rect x="128" y="192" width="64" height="24" fill="${c.cream}"/>
      <text x="160" y="209" font-size="16" fill="${css(GREEN)}">영업중</text>
      <rect x="192" y="192" width="64" height="24" fill="${css(GREEN)}"/>
      <text x="224" y="210" font-size="18" fill="${c.ivory}">12-3</text>
      <rect x="128" y="216" width="64" height="40" fill="${c.cream}"/>
      <text x="160" y="232" font-size="10" fill="${css(GREEN)}">분리수거</text>
      <path d="M151 238h16l-8 12z" fill="none" stroke="${css(GREEN)}" stroke-width="2"/>
      <rect x="192" y="216" width="64" height="40" fill="${c.sand}"/>
      <text x="224" y="232" font-size="11" fill="${css(GREEN)}">이층 다실</text>
      <path d="M204 244h38m-33 4h28" stroke="${c.cream}" stroke-width="2"/>
    </g>
  </svg>`, 256, 256);
}

// A planar surface with correct face normals. No overlapping sheets or enlarged
// replacement roof: the ridge endpoints and all four eaves match the original.
function face(mat, vertices, uv = 1) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const ab = b.map((v, k) => v - a[k]), ac = c.map((v, k) => v - a[k]);
  const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
  const l = Math.hypot(...n); n.forEach((v, k) => n[k] = v / l);
  const positions = vertices.flat(), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material: mat, positions, normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(v => [v[0] / uv, (v[2] + v[1] * 0.65) / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(p); return p;
}

function hipped(w, d) {
  const x = w / 2 - 0.05, zb = -d / 2 + 0.05, zf = 1.685 - (4.77 - d) / 2;
  const y = 2.63, ry = 3.33, rz = -0.325, rx = x / 2;
  const a = [-x, y, zb], b = [x, y, zb], c = [x, y, zf], e = [-x, y, zf];
  const l = [-rx, ry, rz], r = [rx, ry, rz];
  face(M.roof, [e, c, r, l], 1.5); face(M.roof, [b, a, l, r], 1.5);
  face(M.roof, [a, e, l], 1.5); face(M.roof, [c, b, r], 1.5);
  for (const z of [zb, zf]) box(M.roofEdge, 0, y, z, x * 2, 0.12, 0.10);
  for (const xx of [-x, x]) box(M.roofEdge, xx, y, (zb + zf) / 2, 0.10, 0.12, zf - zb);
  cylinder(M.roofEdge, 0, ry + 0.016, rz, 0.025, rx * 2, { axis: 'x', seg: 6, res: 9 });
}

function gabledRoom(g, H) {
  const x = -1.5431, z = -1.1587, w = 2.424, d = 2.1084, y = 4.95, ry = 5.65;
  box(M.stone, x, 4.22, z, 2.174, 0.16, 1.8584);
  box(M.wall, x, 4.625, z, 2.024, 0.65, 1.7084);
  face(M.roof, [[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,ry,z],[x-w/2,ry,z]], 1.3);
  face(M.roof, [[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],[x-w/2,ry,z],[x+w/2,ry,z]], 1.3);
  face(M.roofEdge, [[x-w/2,4.85,z-d/2],[x-w/2,4.85,z+d/2],
    [x-w/2,y,z+d/2],[x-w/2,ry,z],[x-w/2,y,z-d/2]], 1.3);
  face(M.roofEdge, [[x+w/2,4.85,z+d/2],[x+w/2,4.85,z-d/2],
    [x+w/2,y,z-d/2],[x+w/2,ry,z],[x+w/2,y,z+d/2]], 1.3);
  for (const zz of [z-d/2, z+d/2]) box(M.roofEdge, x, 4.90, zz, w, 0.12, 0.09);
  const ridgeY = H - 0.05 * Math.cos(Math.PI / 6);
  const ridge = cylinder(M.roofEdge, x, ridgeY, z, 0.05, w, { axis: 'x', seg: 6, res: 9 });
  transform(ridge, { rotX: 30, about: [x, ridgeY, z] });
  windowAt(x, 4.64, z + 1.7084 / 2, 0.65, 0.28, '+z');
  // A compact exhaust is safely below the original roof-room ridge.
  box(M.metal, 1.40, 4.32, -1.36, 0.35, 0.14, 0.35);
  cylinder(M.metal, 1.40, 4.54, -1.36, 0.105, 0.32, { seg: 8, res: 9 });
  cylinder(M.roofEdge, 1.40, 4.72, -1.36, 0.17, 0.06, { seg: 8, res: 9 });
}

// Local coordinates: u is to the right while looking at the face, out is its
// outward normal. Glass, rails, labels and trim have distinct depths.
function surface(x, y, z, facing) {
  const n = facing === '-z' || facing === '-x' ? -1 : 1;
  const side = facing.endsWith('x');
  return {
    box(mat, u, v, out, w, h, dep) {
      return side ? box(mat, x + n * out, y + v, z - n * u, dep, h, w)
        : box(mat, x + n * u, y + v, z + n * out, w, h, dep);
    },
    decal(mat, u, v, out, w, h) {
      return side ? decal(mat, x + n * out, y + v, z - n * u, w, h, facing)
        : decal(mat, x + n * u, y + v, z + n * out, w, h, facing);
    },
    picture(which, u, v, out, w, h) {
      return side ? picture(which, x + n * out, y + v, z - n * u, w, h, facing)
        : picture(which, x + n * u, y + v, z + n * out, w, h, facing);
    },
  };
}

function windowAt(x, y, z, w, h, facing = '+z', shelf) {
  const s = surface(x, y, z, facing), t = 0.065;
  // Original 65mm outer frame, 35mm mullions, 190mm-deep sill.
  for (const u of [-w/2-t/2, w/2+t/2]) s.box(M.trim, u, 0, 0.055, t, h+2*t, 0.075);
  for (const v of [-h/2-t/2, h/2+t/2]) s.box(M.trim, 0, v, 0.055, w, t, 0.075);
  s.decal(M.glass, 0, 0, 0.060, w, h);
  if (shelf) s.picture(shelf, 0, -h * 0.265, 0.064, w - 0.03, h * 0.43);
  s.box(M.trim, 0, 0, 0.090, 0.035, h, 0.024);
  s.box(M.trim, 0, -0.048, 0.090, w, 0.035, 0.024);
  s.box(M.trim, 0, -h/2-0.07, 0.085, w+0.22, 0.07, 0.19);
  // Small latches remain readable in the shopfront without covering the glass.
  s.box(M.brass, 0.06, 0.04, 0.111, 0.018, 0.095, 0.018);
}

function pot(x, z, k = 1, floor = 0, flowers = false) {
  const h = 0.24*k, r = 0.13*k;
  cylinder(M.clay, x, floor+h/2, z, r, h, { seg: 8, res: 9 });
  cylinder(M.trim, x, floor+h-0.025*k, z, r+0.015*k, 0.05*k, { seg: 8, res: 9 });
  cylinder(M.dark, x, floor+h+0.002, z, r*0.84, 0.008, { seg: 8, res: 9 });
  box(M.wood, x, floor+h+0.13*k, z, 0.025*k, 0.25*k, 0.025*k);
  for (const [dx, dy, dz, angle] of [[-0.07,0.13,0,-28],[0.08,0.19,0.025,32],[-0.025,0.29,-0.02,-9]]) {
    const part = box(dy > 0.2 ? M.leafLight : M.leaf, x+dx*k, floor+h+dy*k, z+dz*k, 0.12*k, 0.16*k, 0.085*k);
    transform(part, { rotZ: angle, about: [x+dx*k, floor+h+dy*k, z+dz*k] });
    if (flowers) cylinder(M.bloom, x+dx*k, floor+h+(dy+0.1)*k, z+dz*k, 0.05*k, 0.055*k, { seg: 6, res: 9 });
  }
}

function bench(x, z, w = 1.12) {
  for (const dx of [-w*0.35, w*0.35]) {
    box(M.joinery, x+dx, 0.205, z, 0.055, 0.41, 0.28);
    box(M.joinery, x+dx, 0.58, z-0.13, 0.05, 0.70, 0.05);
  }
  for (const dz of [-0.105,0,0.105]) box(M.wood, x, 0.445, z+dz, w, 0.07, 0.085);
  for (const y of [0.69,0.85]) box(M.wood, x, y, z-0.13, w, 0.11, 0.055);
  for (const dx of [-w*0.35,w*0.35]) box(M.brass, x+dx, 0.85, z-0.098, 0.018, 0.018, 0.012);
}

function tableAndStools(g, tea) {
  const x = g.tableX, z = g.tableZ;
  box(M.joinery, x, 0.035, z, 0.40, 0.07, 0.40);
  cylinder(M.wood, x, 0.35, z, 0.11, 0.63, { seg: 8, res: 9 });
  cylinder(M.wood, x, 0.66, z, 0.32, 0.08, { seg: 12, res: 9 });
  for (const dx of [-0.53,0.53]) {
    for (const leg of [-0.075,0.075]) box(M.wood, x+dx+leg, 0.18, z, 0.045, 0.36, 0.19);
    roundedBox(M.trim, x+dx, 0.39, z, 0.25, 0.06, 0.28, 0.018, { seg: 1, res: 9 });
  }
  // The original tabletop reaches the catalog front edge on the small variants.
  cylinder(M.trim, x-0.11, 0.710, z+0.035, 0.07, 0.014, { seg: 8, res: 9 });
  cylinder(M.trim, x-0.11, 0.754, z+0.035, 0.042, 0.075, { seg: 8, res: 9 });
  cylinder(M.dark, x-0.11, 0.793, z+0.035, 0.032, 0.004, { seg: 8, res: 9 });
  if (tea) {
    cylinder(M.canopy, x+0.10, 0.76, z-0.055, 0.073, 0.12, { seg: 8, res: 9 });
    cylinder(M.joinery, x+0.10, 0.825, z-0.055, 0.057, 0.018, { seg: 8, res: 9 });
    const spout = box(M.canopy, x+0.18, 0.79, z-0.055, 0.13, 0.055, 0.045);
    transform(spout, { rotZ: 22, about: [x+0.18,0.79,z-0.055] });
  } else {
    box(M.trim, x+0.105, 0.71, z-0.04, 0.17, 0.015, 0.13);
    roundedBox(M.brass, x+0.105, 0.74, z-0.04, 0.11, 0.045, 0.07, 0.02, { seg: 1, res: 9 });
  }
}

function menu(x, z, tea) {
  // Actual A-frame, with a second sloping pair of feet and a hinge.
  const y = 0.39, origin = [x,y,z];
  const panel = roundedBox(M.wood, x, y, z, 0.45, 0.68, 0.055, 0.018, { seg: 1, res: 9 });
  const print = picture(tea ? 'menuTea' : 'menuCoffee', x, y+0.015, z+0.030, 0.39, 0.57);
  transform(panel, { rotX: -10, about: origin }); transform(print, { rotX: -10, about: origin });
  for (const dx of [-0.18,0.18]) {
    const leg = box(M.wood, x+dx, 0.365, z-0.19, 0.035, 0.73, 0.035);
    transform(leg, { rotX: 17, about: [x+dx,0.365,z-0.19], move: [0,-0.010,0] });
  }
  box(M.brass, x, 0.71, z-0.095, 0.46, 0.025, 0.035);
}

function entrance(g, row) {
  const { x, z } = row.entrance, f = g.front;
  const bottom = 0.14, top = 1.90, dep = z-f;
  // Narrow entrance cheeks extend the original recessed portal to its catalog
  // coordinate under the original full-width canopy.
  for (const sx of [-1,1]) {
    box(M.joinery, x+sx*0.405, (bottom+top)/2, (z+f)/2, 0.07, top-bottom, dep);
    box(M.trim, x+sx*0.455, (bottom+top)/2, z-0.025, 0.06, top-bottom+0.10, 0.07);
  }
  box(M.joinery, x, top-0.03, (z+f)/2, 0.84, 0.06, dep);
  box(M.joinery, x, 1.02, z-0.029, 0.75, 1.76, 0.058);
  for (const dx of [-0.225,0,0.225]) box(M.wood, x+dx, 0.97, z+0.010, 0.018, 1.43, 0.016);
  box(M.trim, x, top+0.015, z-0.025, 0.97, 0.07, 0.07);
  box(M.brass, x+0.25, 0.98, z+0.055, 0.028, 0.22, 0.055);
  box(M.brass, x+0.25, 0.88, z+0.029, 0.055, 0.022, 0.045);
  box(M.brass, x+0.25, 1.08, z+0.029, 0.055, 0.022, 0.045);
  // Door notice and number are offset from their backing, never coplanar.
  box(M.trim, x, 1.43, z+0.026, 0.34, 0.15, 0.018);
  picture('open', x, 1.43, z+0.037, 0.31, 0.116);
  box(M.sign, x+0.64, 1.68, f+0.047, 0.31, 0.14, 0.07);
  picture('number', x+0.64, 1.68, f+0.084, 0.28, 0.105);
  // Two actual stone risers, plus a short landing connecting to the shell.
  box(M.stone, x, 0.07, (f+z)/2, 0.97, 0.14, dep+0.08);
  roundedBox(M.stone, x, 0.04, z+0.10, 1.04, 0.08, 0.28, 0.016, { seg: 1, res: 9 });
  box(M.wood, x, 0.145, z-0.09, 0.69, 0.009, 0.17);
  // Wall-mounted porch light, reaching the portal rather than hanging in air.
  box(M.joinery, x-0.40, 1.78, z-0.12, 0.12, 0.14, 0.14);
  box(M.brass, x-0.40, 1.80, z+0.009, 0.14, 0.04, 0.13);
  box(M.light, x-0.40, 1.74, z+0.009, 0.10, 0.08, 0.09);
}

function canopyAndSign(g, tea, expanded) {
  const front = g.canopyFront, back = g.canopyBack, y = g.canopyY, w = g.canopyW;
  roundedBox(M.canopy, g.cx, y, (front+back)/2, w, 0.13, front-back, 0.012, { seg: 1, res: 9 });
  // Narrow woven stripes keep the original green/clay as the dominant colour.
  const num = expanded ? 16 : 14;
  for (let i = 0; i < num; i++) {
    const x = g.cx-w/2+(i+0.5)*w/num, sw = w/num*0.22;
    box(M.stripe, x, y+0.068, (front+back)/2, sw, 0.006, front-back-0.02);
    box(M.stripe, x, y, front-0.003, sw, 0.12, 0.006);
  }
  if (expanded) {
    // Exact 650mm side canopy and original 100mm posts.
    box(M.canopy, 2.8737, y, -0.5375, 0.65, 0.13, 3.3562);
    for (const x of [-3.0737,2.7987]) {
      box(M.wood, x, 1.075, 2.2406, 0.10, 2.15, 0.10);
      box(M.brass, x, 0.04, 2.2406, 0.104, 0.08, 0.104);
      box(M.wood, x, 2.08, 2.10, 0.10, 0.14, 0.38);
    }
    for (let i = 0; i < 9; i++) {
      const z = -2.13+i*0.36;
      box(M.stripe, 2.8737, y+0.068, z, 0.63, 0.006, 0.09);
    }
  } else {
    for (const x of [g.cx-w*0.35,g.cx+w*0.35]) {
      box(M.joinery, x, y-0.17, g.front+0.025, 0.06, 0.35, 0.065);
      box(M.joinery, x, y-0.055, (g.front+front)/2-0.04, 0.06, 0.06, front-g.front-0.08);
      const brace = box(M.joinery, x, y-0.20, g.front+0.23, 0.045, 0.045, 0.43);
      transform(brace, { rotX: -32, about: [x,y-0.20,g.front+0.23] });
    }
  }
  const sy = expanded ? 2.705 : 2.545, sz = g.signZ;
  for (const dx of [-0.57,0.57]) {
    box(M.joinery, g.cx+dx, (sy-0.375+y+0.065)/2, sz-0.045, 0.045, sy-0.375-y-0.065, 0.08);
    box(M.joinery, g.cx+dx, sy-0.18, (sz+g.front)/2, 0.04, 0.04, sz-g.front);
  }
  roundedBox(M.sign, g.cx, sy, sz, 1.65, 0.75, 0.09, 0.018, { seg: 1, res: 9 });
  picture(tea ? (expanded ? 'teaB' : 'teaA') : 'coffee', g.cx, sy, sz+0.047, 1.59, 0.69);
  // Two small gooseneck sign lights touch the sign's rear casing.
  for (const dx of [-0.57,0.57]) {
    box(M.brass, g.cx+dx, sy+0.34, sz+0.015, 0.022, 0.16, 0.025);
    box(M.brass, g.cx+dx, sy+0.415, sz+0.09, 0.022, 0.022, 0.15);
    box(M.joinery, g.cx+dx, sy+0.39, sz+0.15, 0.13, 0.055, 0.11);
    box(M.light, g.cx+dx, sy+0.36, sz+0.15, 0.09, 0.009, 0.075);
  }
}

function rearServices(g, tea, expanded) {
  const x = g.backDoorX, z = g.back;
  const s = surface(x, 0, z, '-z');
  // Retained rear door: jambs, dark leaf, thin original timber strips, handle,
  // threshold and doorstep. Depth stays within the original rear eave.
  for (const u of [-0.37,0.37]) s.box(M.trim, u, 0.965, 0.035, 0.07, 1.57, 0.08);
  s.box(M.trim, 0, 1.76, 0.035, 0.81, 0.07, 0.08);
  s.box(M.joinery, 0, 0.93, 0.085, 0.65, 1.50, 0.06);
  for (const u of [-0.195,0,0.195]) s.box(M.wood, u, 0.93, 0.125, 0.018, 1.25, 0.016);
  s.box(M.brass, 0.23, 0.96, 0.162, 0.032, 0.14, 0.04);
  s.box(M.stone, 0, 0.07, 0.125, 0.94, 0.14, 0.25);
  s.box(M.canopy, 0, 1.94, 0.11, 1.02, 0.07, 0.22);
  s.box(M.joinery, 0.55, 1.68, 0.05, 0.14, 0.22, 0.10);
  s.box(M.light, 0.55, 1.68, 0.108, 0.09, 0.15, 0.024);
  // Wall brackets, AC housing, clean circular fan, guard and condensate drain.
  const ax = g.cx+0.66, az = z-0.10, ay = expanded ? 2.90 : 1.56;
  for (const dx of [-0.31,0.31]) {
    box(M.metal, ax+dx, ay-0.23, z-0.085, 0.045, 0.09, 0.17);
    box(M.metal, ax+dx, ay-0.15, z-0.035, 0.045, 0.25, 0.06);
  }
  roundedBox(M.trim, ax, ay, az, 0.87, 0.52, 0.18, 0.025, { seg: 1, res: 9 });
  cylinder(M.dark, ax-0.12, ay, az-0.095, 0.184, 0.014, { axis: 'z', seg: 12, res: 9 });
  for (const dy of [-0.12,-0.06,0,0.06,0.12]) box(M.metal, ax-0.12, ay+dy, az-0.11, 0.30, 0.014, 0.014);
  for (const dx of [-0.12,-0.06,0,0.06,0.12]) box(M.metal, ax-0.12+dx, ay, az-0.118, 0.014, 0.30, 0.014);
  for (const dy of [-0.13,-0.04,0.05,0.14]) box(M.metal, ax+0.27, ay+dy, az-0.097, 0.16, 0.022, 0.015);
  box(M.trim, ax+0.49, ay-0.51, z-0.045, 0.035, 0.78, 0.035);
  // Two drainpipes, with elbows and clips physically joining them to the wall.
  const roofY = expanded ? 4.21 : 2.63;
  for (const [px,pz,side] of [[g.right-0.09,z-0.055,false],[g.left-0.055,g.front-0.12,true]]) {
    cylinder(M.joinery, px, roofY/2+0.02, pz, 0.035, roofY-0.04, { seg: 8, res: 9 });
    for (const py of [0.4,1.6,roofY-0.2]) box(M.metal, px, py, pz+0.018, 0.085, 0.04, 0.10);
    if (side) {
      const gutterX = g.left-0.20;
      box(M.joinery, (px+gutterX)/2, roofY-0.045, pz, Math.abs(px-gutterX)+0.07, 0.07, 0.07);
    } else {
      const gutterZ = g.back-0.20;
      box(M.joinery, px, roofY-0.045, (pz+gutterZ)/2, 0.07, 0.07, Math.abs(pz-gutterZ)+0.07);
    }
  }
  const bx = g.cx+1.44;
  roundedBox(M.joinery, bx, 0.28, z-0.115, 0.38, 0.56, 0.24, 0.02, { seg: 1, res: 9 });
  box(M.dark, bx, 0.575, z-0.115, 0.41, 0.05, 0.25);
  picture('recycle', bx, 0.36, z-0.238, 0.29, 0.18, '-z');
  box(M.metal, g.cx-0.20, 1.03, z-0.055, 0.25, 0.38, 0.11);
  box(M.dark, g.cx-0.20, 1.10, z-0.115, 0.14, 0.085, 0.014);
  cylinder(M.metal, g.cx-0.20, 0.34, z-0.045, 0.016, 0.68, { seg: 6, res: 9 });
  if (tea) pot(g.left+0.42, z-0.10, 0.60, 0, true);
}

function geometry(row, tea, expanded) {
  if (expanded) return { cx: -0.1375, left: -2.9487, right: 2.6737, front: 1.0156, back: -2.0906,
    shellW: 5.6224, shellD: 3.1062, wallTop: 4.13, tableX: -1.9367, tableZ: 1.5956,
    canopyW: 6.0724, canopyFront: 2.3406, canopyBack: 0.9906, canopyY: 2.215,
    signZ: 1.4106, backDoorX: -1.768, windowXs: [-1.88045,1.5492], windowW: 1.3493,
    sideZs: [-1.3762,0.1459], upperXs: [-1.88045,-0.1375,1.5492] };
  const w = row.w-0.5, d = row.d-1.15, front = d/2-0.325, back = -d/2-0.325;
  return { cx: 0, left: -w/2, right: w/2, front, back, shellW: w, shellD: d, wallTop: 2.63,
    tableX: tea ? -1.6064 : -1.4272, tableZ: row.d/2-0.32,
    canopyW: w+0.20, canopyFront: row.d/2-0.02, canopyBack: front-0.02, canopyY: 2.015,
    signZ: tea ? 1.74 : 1.88, backDoorX: tea ? -1.4558 : -1.2934,
    windowXs: tea ? [-1.5562,1.506] : [-1.3826,1.338], windowW: tea ? 1.2048 : 1.0704,
    sideZs: tea ? [-1.2268,0.4098] : [-1.3024,0.4714] };
}

export default async function make(row) {
  const tea = row.short.includes('-02-'), expanded = row.short.includes('-02-b-');
  const g = geometry(row, tea, expanded), shellZ = (g.front+g.back)/2;
  // Foundation follows the building only; no surrounding paved base is added.
  roundedBox(M.stone, g.cx, 0.09, shellZ, g.shellW+0.15, 0.18, g.shellD+0.15, 0.018, { seg: 1, res: 9 });
  box(M.wall, g.cx, (0.18+g.wallTop)/2, shellZ, g.shellW, g.wallTop-0.18, g.shellD);
  box(M.brick, g.cx, 0.30, shellZ, g.shellW+0.018, 0.24, g.shellD+0.018, { uv: 1.45 });
  box(M.stone, g.cx, 0.44, shellZ, g.shellW+0.045, 0.045, g.shellD+0.045);
  if (expanded) {
    box(M.roofEdge, g.cx, 4.195, shellZ, 6.0224, 0.13, 3.5062);
    for (const x of [-3.1487,2.8737]) box(M.wall, x, 4.27, shellZ, 0.10, 0.28, 3.5062);
    for (const z of [-2.2906,1.2156]) box(M.wall, g.cx, 4.27, z, 6.0224, 0.28, 0.10);
    gabledRoom(g, row.h);
    box(M.stone, g.cx, 2.26, shellZ, g.shellW+0.018, 0.065, g.shellD+0.018);
  } else {
    hipped(row.w, row.d);
    const x = tea ? -1.506 : -1.338, z = tea ? -0.993 : -1.049;
    box(M.clay, x, 3.075, z, 0.25, 0.75, 0.30);
    box(M.trim, x, row.h-0.04, z, 0.36, 0.08, 0.40);
    box(M.dark, x, row.h-0.002, z, 0.18, 0.004, 0.20);
  }
  for (const x of g.windowXs) windowAt(x, 1.155, g.front, g.windowW, 1.08, '+z', tea ? 'teaShelf' : 'coffeeShelf');
  for (const z of g.sideZs) {
    windowAt(g.right, 1.14, z, 0.65, 0.85, '+x', tea ? 'teaShelf' : 'coffeeShelf');
    pot(g.right+0.085, z+0.20, 0.42, 0.68, tea);
  }
  if (expanded) {
    for (const x of g.upperXs) windowAt(x, 3.555, g.front, 1.1245, 0.62);
    // Two flower boxes sit on the original sills, leaving all three panes clear.
    for (const x of [g.upperXs[0],g.upperXs[2]]) {
      box(M.wood, x, 3.05, g.front+0.14, 0.92, 0.16, 0.24);
      box(M.trim, x, 3.14, g.front+0.14, 0.96, 0.035, 0.26);
      for (const dx of [-0.30,0,0.30]) {
        box(M.leaf, x+dx, 3.20, g.front+0.14, 0.22, 0.15, 0.17);
        cylinder(M.bloom, x+dx, 3.30, g.front+0.14, 0.055, 0.055, { seg: 6, res: 9 });
      }
    }
    box(M.sign, 2.29, 2.70, g.front+0.05, 0.56, 0.35, 0.07);
    picture('room', 2.29, 2.70, g.front+0.087, 0.51, 0.30);
  }
  entrance(g, row);
  canopyAndSign(g, tea, expanded);
  tableAndStools(g, tea);
  bench(g.windowXs[1], g.front+0.32, expanded ? 1.15 : 0.92);
  pot(g.left-0.045, g.front+0.30, 1.00, 0, tea);
  pot(g.right-0.13, g.front+0.28, 0.72, 0, tea);
  menu(g.right-0.29, g.canopyFront-0.17, tea);
  rearServices(g, tea, expanded);

  const wall = expanded ? mix(P.peach, P.butter, 0.64) : tea ? P.butter : mix(P.butter, P.cream, 0.52);
  // The originals use linear vertex colours. These palette-derived values retain
  // their clear green (.283/.366/.181) and terracotta (.485/.159/.089) canopy hues.
  const canopy = expanded ? [P.clay[0]*0.60,P.clay[1]*0.27,P.clay[2]*0.19]
    : [P.sage[0]*0.389,P.sage[1]*0.457,P.sage[2]*0.275];
  return {
    materials: [
      { name: 'Flat warm painted render', color: rgba(wall) },
      { name: 'Cream window joinery', color: rgba(mix(P.cream, P.butter, 0.20)) },
      { name: 'Warm sandstone thresholds', color: rgba(scale(P.sand, 0.78)) },
      { name: 'Slate roof shingles', texture: 0 }, { name: 'Slate eaves and ridge', color: rgba(scale(SLATE, 0.66)) },
      { name: 'Oak joinery and cafe furniture', texture: 1 },
      { name: 'Saturated dark green doors', color: rgba(GREEN) },
      { name: 'Original sage or clay canopy', color: rgba(canopy) },
      { name: 'Narrow warm canvas stripes', color: rgba(mix(P.cream, canopy, 0.25)) },
      { name: 'Original clean green glass', color: [0.347,0.624,0.558,1] },
      { name: 'Coffee, soil and fan shadow', color: rgba(scale(P.charcoal, 0.34)) },
      { name: 'Brass hardware', color: rgba(scale(P.brass, 0.83)) },
      { name: 'Matte service metal', color: rgba(scale(P.steel, 0.65)) },
      { name: 'Terracotta pots and chimney', color: rgba(P.clay) },
      { name: 'Plant leaves', color: rgba(LEAF) }, { name: 'New leaves', color: rgba(P.sage) },
      { name: 'Small flowers', color: rgba(expanded ? P.blush : P.peach) },
      { name: 'Shared Korean signs and interior silhouettes', texture: 2 },
      { name: 'Sand brick plinth', texture: 3 }, { name: 'Warm porch lighting', color: rgba(P.butter) },
      { name: 'Signboard enamel', color: rgba(expanded ? WINE : GREEN) },
    ],
    textures: [await roofTexture(SLATE, { size: 128, rows: 6, seed: 162 }),
      await woodTexture('oak', { size: 128, marks: false, seed: 162 }), await atlas(),
      await brickTexture(P.sand, { size: 128, mortar: P.cream, rows: 8, seed: 162 })],
    bake: { strength: 0.15 },
  };
}

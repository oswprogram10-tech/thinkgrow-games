import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { PALETTE as P, brickTexture, drawing, woodTexture } from '../../style.mjs';

// Airport weather station: retain the original parapet, 0.75 m radome, paired
// louver housings, entrance position, and B's small, low, hipped side annex.
const rgb = (c, gain = 1, alpha = 1) => [...c.map(v => v / 255 * gain), alpha];
const css = c => `rgb(${c.join(',')})`;
const tinyCylinder = (m, x, y, z, r, h, axis = 'y', seg = 8) =>
  cylinder(m, x, y, z, r, h, { axis, seg, res: 10 });

function face(cx, cz, angle = 0) {
  const a = angle * Math.PI / 180;
  const place = p => transform(p, { rotY: angle, move: [cx, 0, cz] });
  return {
    box: (m, u, y, v, w, h, d) => place(box(m, u, y, v, w, h, d)),
    decal: (m, u, y, v, w, h) => place(decal(m, u, y, v, w, h, '+z')),
    at: (u, y, v) => [cx + Math.cos(a) * u + Math.sin(a) * v, y,
      cz - Math.sin(a) * u + Math.cos(a) * v],
  };
}

function cell(f, mat, rect, u, y, v, w, h) {
  const p = f.decal(mat, u, y, v, w, h);
  const [x, top, tw, th] = rect.map(n => n / 256);
  p.uvs = [x, top + th, x + tw, top + th, x + tw, top, x, top];
  return p;
}

async function signAtlas() {
  const font = 'font-family="WenQuanYi Zen Hei, sans-serif"';
  const signs = [P.teal.map(v => Math.round(v * .48)), P.navy.map(v => Math.round(v * .49))];
  const main = signs.map((c, i) => `<g transform="translate(0 ${i * 64})">
    <rect width="256" height="64" rx="5" fill="${css(c)}"/>
    <rect x="3" y="3" width="250" height="58" rx="4" fill="none" stroke="${css(P.brass)}" stroke-width="1.2"/>
    <circle cx="24" cy="23" r="9" fill="${css(P.butter)}"/>
    <path d="M12 40h30a7 7 0 0 0-2-14 11 11 0 0 0-20-2 8 8 0 0 0-8 16" fill="${css(P.cream)}"/>
    <path d="M15 47h25M20 52h15" stroke="${css(P.mint)}" stroke-width="2"/>
    <text x="150" y="29" text-anchor="middle" ${font} font-size="21" fill="${css(P.ivory)}">공항 기상관측동</text>
    <text x="150" y="49" text-anchor="middle" ${font} font-size="10" fill="${css(P.butter)}">${i ? '제2관측실 · 항공기상' : '제1관측실 · 안전운항'}</text>
  </g>`).join('');
  const little = ['12-1', '12-2', '출입문', '관측중'].map((text, i) =>
    `<rect x="${i * 64}" y="128" width="64" height="32" fill="${css(i === 3 ? P.teal : P.cream)}"/>
     <rect x="${i * 64 + 3}" y="131" width="58" height="26" rx="2" fill="none" stroke="${css(P.brass)}"/>
     <text x="${i * 64 + 32}" y="150" text-anchor="middle" ${font} font-size="${i < 2 ? 19 : 13}" fill="${css(P.navy)}">${text}</text>`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${css(P.cream)}"/>${main}${little}
    <rect x="0" y="160" width="128" height="48" fill="${css(P.navy.map(v => Math.round(v * .35)))}"/>
    <text x="8" y="175" ${font} font-size="9" fill="${css(P.mint)}">기상 관측 · METAR</text>
    <text x="8" y="196" ${font} font-size="17" fill="${css(P.butter)}">23°  1013</text>
    <path d="M132 196h118M135 166v34M134 188l15-5 13 5 14-14 13 6 14-11 14 5 21-7" fill="none" stroke="${css(P.teal)}" stroke-width="2"/>
    <text x="192" y="205" text-anchor="middle" ${font} font-size="7" fill="${css(P.navy)}">바람 · 기온 · 기압</text>
    ${['관측장비', '자료실', '분리수거', '출입주의'].map((t, i) => `<rect x="${i * 64 + 2}" y="212" width="60" height="40" rx="3" fill="${css(i === 3 ? P.butter : P.cream)}" stroke="${css(P.teal)}"/>
      <text x="${i * 64 + 32}" y="229" text-anchor="middle" ${font} font-size="11" fill="${css(P.navy)}">${t}</text>
      <text x="${i * 64 + 32}" y="244" text-anchor="middle" ${font} font-size="8" fill="${css(P.navy)}">${['WX / 24h', 'DATA', 'RECYCLE', 'STAFF'][i]}</text>`).join('')}
  </svg>`, 256, 256);
}

function mesh(material, vertices, polygons) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (const poly of polygons) {
    const ps = poly.map(i => vertices[i]);
    const a = ps[1].map((v, k) => v - ps[0][k]);
    const b = ps[2].map((v, k) => v - ps[0][k]);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const len = Math.hypot(...n), base = positions.length / 3;
    for (const p of ps) { positions.push(...p); normals.push(...n.map(v => v / len)); uvs.push(p[0], p[2]); }
    for (let i = 1; i < ps.length - 1; i++) indices.push(base, base + i, base + i + 1);
  }
  const bounds = key => [0, 1, 2].map(k => Math[key](...vertices.map(p => p[k])));
  const p = { material, positions, normals, uvs, indices, box: { min: bounds('min'), max: bounds('max') } };
  allParts().push(p);
  return p;
}

function radome(m, cx, bottom, cz, joint) {
  const positions = [], normals = [], uvs = [], indices = [];
  const segments = 24, rings = 8, radius = .75;
  for (let j = 0; j <= rings; j++) {
    const t = j / rings * Math.PI / 2, r = Math.cos(t) * radius;
    for (let i = 0; i <= segments; i++) {
      const a = i / segments * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      positions.push(cx + c * r, bottom + Math.sin(t), cz + s * r);
      const n = [c * Math.cos(t) / radius, Math.sin(t), s * Math.cos(t) / radius];
      const len = Math.hypot(...n); normals.push(...n.map(v => v / len));
      uvs.push(i / segments, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < segments; i++) {
    const k = j * (segments + 1) + i;
    indices.push(k, k + segments + 1, k + 1, k + 1, k + segments + 1, k + segments + 2);
  }
  allParts().push({ material: m, positions, normals, uvs, indices,
    box: { min: [cx - radius, bottom, cz - radius], max: [cx + radius, bottom + 1, cz + radius] } });
  // Delicate sealed panel joints follow the original ellipsoid. They stop below
  // the crown, retaining its exact height and the instrument housing's shape.
  for (let panel = 0; panel < 8; panel++) {
    const a = panel * Math.PI / 4 + Math.PI / 8, vertices = [], polygons = [];
    for (let j = 0; j <= 8; j++) {
      const t = .045 + j / 8 * 1.25;
      for (const side of [-1, 1]) {
        const angle = a + side * .006;
        vertices.push([cx + Math.cos(angle) * (radius * Math.cos(t) + .002),
          bottom + Math.sin(t) + .0015, cz + Math.sin(angle) * (radius * Math.cos(t) + .002)]);
      }
    }
    for (let j = 0; j < 8; j++) polygons.push([2 * j, 2 * j + 2, 2 * j + 3, 2 * j + 1]);
    mesh(joint, vertices, polygons);
  }
}

// Construct actual holes, with solid, untextured render above a small brick dado.
function wall(f, length, top, openings, M, bottom = .18) {
  const panel = (u0, u1, y0, y1) => {
    if (u1 - u0 < .001 || y1 - y0 < .001) return;
    const split = Math.min(y1, .55);
    if (y0 < split) f.box(M.brick, (u0 + u1) / 2, (y0 + split) / 2, -.08, u1 - u0, split - y0, .16);
    const lo = Math.max(y0, .55);
    if (y1 > lo) f.box(M.wall, (u0 + u1) / 2, (lo + y1) / 2, -.08, u1 - u0, y1 - lo, .16);
  };
  let left = -length / 2;
  for (const o of [...openings].sort((a, b) => a.u - b.u)) {
    panel(left, o.u - o.w / 2, bottom, top);
    panel(o.u - o.w / 2, o.u + o.w / 2, bottom, o.y0);
    panel(o.u - o.w / 2, o.u + o.w / 2, o.y1, top);
    left = o.u + o.w / 2;
  }
  panel(left, length / 2, bottom, top);
}

function window(f, u, y0, w, h, M, index = 0) {
  const cy = y0 + h / 2;
  f.box(M.inner, u, cy, -.285, w, h, .045);
  // Instruments, files, curtains, and a shelf remain visible through a clean pane.
  f.box(M.wood, u, y0 + .045, -.13, w - .08, .045, .25);
  f.box(M.dark, u - w * .18, cy, -.22, w * .39, h * .43, .035);
  cell(f, M.labels, index % 2 ? [128, 160, 128, 48] : [0, 160, 128, 48],
    u - w * .18, cy, -.197, w * .35, h * .35);
  for (let j = 0; j < 3; j++) f.box(j === 1 ? M.sage : M.clay,
    u + w * .15 + j * .07, y0 + .17 + (j % 2) * .025, -.135, .055, .22 + (j % 2) * .05, .11);
  for (const s of [-1, 1]) f.box(M.curtain, u + s * (w / 2 - .105), cy + .035, -.08, .10, h - .08, .018);
  f.decal(M.glass, u, cy, .008, w - .075, h - .06);
  for (const s of [-1, 1]) f.box(M.frame, u + s * (w / 2 - .025), cy, .022, .05, h, .085);
  for (const s of [-1, 1]) f.box(M.frame, u, cy + s * (h / 2 - .025), .022, w - .10, .05, .085);
  f.box(M.frame, u, cy, .024, .033, h - .10, .08);
  f.box(M.cream, u, y0 - .028, .047, w + .14, .065, .19);
}

function door(f, u, M, { width = .88, height = 1.52, front = .14, service = false } = {}) {
  const bottom = .18, top = bottom + height, leafW = width - .16;
  f.box(M.inner, u, bottom + height / 2, -.11, width, height, .10);
  f.box(M.dark, u, bottom + (height - .10) / 2, front - .03, leafW, height - .10, .06);
  for (const s of [-1, 1]) f.box(M.cream, u + s * (width / 2 - .04), bottom + height / 2,
    front / 2 - .005, .08, height, front + .05);
  f.box(M.cream, u, top - .04, front / 2 - .005, width - .16, .08, front + .05);
  for (const k of [-1, 0, 1]) f.box(M.brass, u + k * leafW * .3, bottom + height * .46,
    front + .008, .018, height * .77, .012);
  f.box(M.brass, u + leafW * .28, bottom + height * .49, front + .036, .025, .15, .026);
  for (const sy of [-.06, .06]) f.box(M.brass, u + leafW * .28, bottom + height * .49 + sy,
    front + .019, .025, .018, .027);
  f.box(M.sand, u, .16, front / 2, width + .02, .04, front + .11);
  if (service) {
    f.box(M.sand, u, .045, .10, width + .15, .09, .22);
    cell(f, M.labels, [64, 208, 64, 48], u, top - .28, front + .014, .34, .22);
  }
}

function awning(f, u, y, w, M) {
  // A small window shade, attached to the wall, with a neat scallop-free valance.
  const stripes = 7, depth = .24;
  for (let i = 0; i < stripes; i++) {
    const x = u - w / 2 + w * (i + .5) / stripes;
    const p = f.box(i % 2 ? M.cream : M.accent, x, y - .018, depth / 2 - .015, w / stripes, .045, depth);
    // The main roofs keep their original geometry; only this little fabric shade tilts.
    transform(p, { rotX: 7, about: f.at(u, y, 0) });
    f.box(i % 2 ? M.cream : M.accent, x, y - .055, .217, w / stripes, .09, .025);
  }
  for (const s of [-1, 1]) f.box(M.brass, u + s * (w / 2 - .05), y - .095, .045, .025, .13, .10);
}

function plant(x, z, M, taller = false) {
  const h = taller ? .26 : .20;
  tinyCylinder(M.clay, x, h / 2, z, .13, h, 'y', 10);
  tinyCylinder(M.sand, x, h - .025, z, .143, .05, 'y', 10);
  tinyCylinder(M.soil, x, h + .003, z, .113, .013);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4, len = .20 + (i % 2) * .13;
    const p = box(i % 2 ? M.sage : M.green, x + Math.cos(a) * .045, h + len * .46, z + Math.sin(a) * .045, .055, len, .055);
    transform(p, { rotZ: Math.cos(a) * 25, rotX: Math.sin(a) * 24, about: [x, h, z] });
  }
}

function bench(f, u, M) {
  for (const s of [-1, 1]) {
    f.box(M.accent, u + s * .46, .19, .18, .055, .38, .26);
    f.box(M.accent, u + s * .46, .49, .035, .045, .36, .045);
  }
  for (const z of [.09, .20, .31]) f.box(M.wood, u, .395, z, 1.13, .055, .085);
  for (const y of [.54, .65]) f.box(M.wood, u, y, .045, 1.13, .08, .035);
}

function bin(f, u, M, alternate) {
  f.box(alternate ? M.accent : M.sage, u, .22, .17, .23, .44, .25);
  f.box(M.dark, u, .46, .17, .245, .04, .265);
  f.box(M.cream, u, .486, .15, .15, .012, .075);
  cell(f, M.labels, [128, 208, 64, 48], u, .29, .301, .18, .14);
}

function airConditioner(f, u, y, M) {
  for (const s of [-1, 1]) f.box(M.metal, u + s * .31, y - .28, .10, .045, .06, .22);
  f.box(M.cream, u, y, .10, .90, .52, .20);
  f.box(M.frame, u - .17, y, .208, .40, .40, .016);
  const [x, cy, z] = f.at(u - .17, y, .226);
  // The unit is on the back wall, so its fan axis is z.
  tinyCylinder(M.metal, x, cy, z, .165, .018, 'z', 12);
  for (let i = -2; i <= 2; i++) f.box(M.cream, u - .17, y + i * .055, .241, .31, .014, .014);
  for (let i = 0; i < 5; i++) f.box(M.accent, u + .24, y - .14 + i * .07, .210, .23, .017, .015);
  f.box(M.metal, u + .50, y - .25, .045, .025, .62, .06);
}

function weatherMast(x, z, roof, M, expanded) {
  box(M.cream, x, roof + .035, z, .22, .07, .22);
  tinyCylinder(M.metal, x, roof + .44, z, .022, .82);
  if (expanded) {
    tinyCylinder(M.brass, x, roof + .82, z, .04, .075);
    box(M.metal, x + .14, roof + .75, z, .28, .022, .022);
    // Short tapered windsock, below the radome crown and inside the roof footprint.
    const p = tinyCylinder(M.clay, x + .27, roof + .72, z, .075, .27, 'x', 8);
    for (let i = 0; i < p.positions.length; i += 3) {
      const t = (p.positions[i] - x - .135) / .27, scale = 1 - .48 * t;
      p.positions[i + 1] = roof + .72 + (p.positions[i + 1] - roof - .72) * scale - .10 * t;
      p.positions[i + 2] = z + (p.positions[i + 2] - z) * scale;
    }
    tinyCylinder(M.cream, x + .19, roof + .70, z, .067, .045, 'x');
  } else {
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3;
      const arm = box(M.metal, x + .10, roof + .79, z, .20, .018, .018);
      transform(arm, { rotY: i * 120, about: [x, roof + .79, z] });
      tinyCylinder(M.brass, x + Math.cos(a) * .19, roof + .80, z - Math.sin(a) * .19, .045, .06);
    }
  }
}

export default async function make(row) {
  const expanded = /-b-v1$/.test(row.short || row.id || '') || /B ·/.test(row.name);
  const { w: W, d: D, h: H, entrance } = row;
  const ex = entrance.x, bz = -.095, front = entrance.z - .14;
  const bodyW = W + 2 * ex - .50;
  const bodyD = 2 * (front - bz), top = H - 1.42, roof = top + .13;
  const outerW = bodyW + .50, outerD = bodyD + .50;
  const materials = [], M = {};
  const solid = (name, c, gain = 1, alpha = 1) => {
    M[name] = materials.length;
    materials.push({ name, color: rgb(c, gain, alpha), ...(alpha < 1 ? { alpha: 'blend' } : {}) });
  };
  solid('wall', expanded ? P.peach : P.butter);
  solid('cream', P.cream); solid('inner', P.ivory); solid('sand', P.sand);
  solid('accent', expanded ? P.navy : P.teal, expanded ? .55 : .48);
  solid('dark', expanded ? P.navy : P.teal, expanded ? .40 : .39);
  solid('frame', expanded ? P.navy : P.teal, .66);
  solid('roof', expanded ? P.teal : P.navy, .51);
  solid('metal', P.steel, .55); solid('brass', P.brass, .88);
  solid('radome panel joints', P.sand, 1.05);
  solid('clay', P.clay); solid('sage', P.sage); solid('green', P.teal, .54);
  solid('soil', P.charcoal, .52); solid('curtain', expanded ? P.butter : P.mint);
  solid('glass', P.sky, .80, .34);
  M.labels = materials.push({ name: 'Shared Korean station signs and instrument displays', texture: 0 }) - 1;
  M.wood = materials.push({ name: 'Shared oak bench and window shelves', texture: 1 }) - 1;
  M.brick = materials.push({ name: 'Shared warm brick dado', texture: 2,
    color: rgb(expanded ? P.peach : P.butter) }) - 1;

  // The plinth follows the building, leaving the entire street outside it open.
  box(M.sand, ex, .10, bz, bodyW + .15, .16, bodyD + .15);
  box(M.inner, ex, .195, bz, bodyW - .22, .03, bodyD - .22);
  const F = face(ex, front), B = face(ex, bz - bodyD / 2, 180);
  const L = face(ex - bodyW / 2, bz, -90), R = face(ex + bodyW / 2, bz, 90);
  const winW = expanded ? 1.44 : 1.28, frontWin = bodyW * .31;
  const frontOpen = [-1, 1].map(s => ({ u: s * frontWin, w: winW, y0: .88, y1: 1.72 }));
  wall(F, bodyW, top, [...frontOpen, { u: 0, w: .88, y0: .18, y1: 1.70 }], M);
  frontOpen.forEach((o, i) => {
    window(F, o.u, o.y0, o.w, o.y1 - o.y0, M, i);
    awning(F, o.u, 1.86, o.w + .18, M);
  });
  door(F, 0, M, { front: entrance.z - front });
  const backDoor = -bodyW * .30, backWin = .80;
  wall(B, bodyW, top, [{ u: backDoor, w: .82, y0: .18, y1: 1.70 },
    { u: backWin, w: 1.58, y0: 1.00, y1: 1.82 }], M);
  door(B, backDoor, M, { width: .82, front: .04, service: true });
  window(B, backWin, 1, 1.58, .82, M, 2);
  const sideOpen = [-.81, .81].map(u => ({ u, w: .98, y0: .96, y1: 1.76 }));
  wall(L, bodyD - .32, top, sideOpen, M);
  sideOpen.forEach((o, i) => window(L, o.u, o.y0, o.w, o.y1 - o.y0, M, i + 3));
  const rightOpen = expanded ? [-.80, .80].map(u => ({ u, w: 1.02, y0: 2.62, y1: 3.04 })) : sideOpen;
  wall(R, bodyD - .32, top, rightOpen, M);
  rightOpen.forEach((o, i) => window(R, o.u, o.y0, o.w, o.y1 - o.y0, M, i + 5));

  // Original entrance sign location and its dark leaf, with a real threshold.
  F.box(M.accent, 0, 2.125, .075, 1.90, .75, .15);
  cell(F, M.labels, [0, expanded ? 64 : 0, 256, 64], 0, 2.125, .156, 1.84, .68);
  F.box(M.accent, 0, 1.735, .12, 1.04, .055, .28);
  F.box(M.brass, .57, 1.63, .04, .11, .17, .08);
  F.box(M.cream, .57, 1.63, .089, .075, .105, .035);
  F.box(M.accent, -.62, 1.24, .028, .34, .20, .056);
  cell(F, M.labels, [expanded ? 64 : 0, 128, 64, 32], -.62, 1.24, .062, .31, .165);
  F.box(M.sand, .70, 1.19, .025, .39, .36, .05);
  cell(F, M.labels, [192, 128, 64, 32], .70, 1.27, .056, .33, .14);
  cell(F, M.labels, [192, 208, 64, 48], .70, 1.10, .056, .33, .15);
  F.box(M.sand, 0, .04, (D / 2 - front) / 2, .96, .08, D / 2 - front);
  F.box(M.sand, 0, .11, .115, .90, .06, .23);

  // Flat slate deck and the same four slim, 10 cm parapet walls.
  box(M.roof, ex, top + .065, bz, outerW - .10, .13, outerD - .10);
  for (const s of [-1, 1]) {
    box(M.wall, ex + s * (outerW / 2 - .05), top + .14, bz, .10, .28, outerD - .10);
    box(M.cream, ex + s * (outerW / 2 - .05), top + .267, bz, .10, .026, outerD - .10);
    box(M.wall, ex, top + .14, bz + s * (outerD / 2 - .05), outerW - .10, .28, .10);
    box(M.cream, ex, top + .267, bz + s * (outerD / 2 - .05), outerW - .10, .026, .10);
  }
  for (const s of [-1, 1]) {
    const x = ex + s * bodyW * .30, z = bz - bodyD * .20;
    box(M.cream, x, roof + .22, z, .90, .44, .585);
    for (let i = 0; i < 4; i++) box(M.roof, x, top + .17 + i * .105,
      z + .301, .72, .04, .032);
    for (let i = 0; i < 3; i++) box(M.roof, x, roof + .10 + i * .105,
      z - .301, .66, .025, .032);
    box(M.sand, x, roof + .44, z, .94, .035, .615);
    const ventBack = face(x, z - .319, 180);
    cell(ventBack, M.labels, [0, 208, 64, 48], .26, roof + .37, .004, .17, .09);
  }
  const domeBottom = H - 1;
  tinyCylinder(M.cream, ex, (roof + domeBottom) / 2, bz, .69, domeBottom - roof, 'y', 24);
  tinyCylinder(M.brass, ex, domeBottom - .035, bz, .744, .05, 'y', 24);
  radome(M.cream, ex, domeBottom, bz, M['radome panel joints']);
  weatherMast(ex - bodyW * .35, bz + bodyD * .29, roof, M, expanded);

  // Drainpipes meet the deck with short elbows, and have three wall brackets.
  for (const s of [-1, 1]) {
    const x = ex + s * (bodyW / 2 - .13), back = bz - bodyD / 2;
    tinyCylinder(M.accent, x, (top + .18) / 2, back - .056, .027, top - .18);
    box(M.accent, x, top + .01, back - .11, .054, .07, .26);
    for (const y of [.38, 1.35, top - .24]) box(M.brass, x, y, back - .028, .085, .035, .11);
  }
  airConditioner(B, .65, .61, M);
  cell(B, M.labels, [0, 208, 64, 48], .65, 1.98, .007, .44, .26);
  bench(F, -frontWin, M);
  plant(ex + bodyW * .32, front + .18, M, true);
  plant(ex - bodyW * .456, front + .18, M);
  bin(F, bodyW * .445, M, false);
  bin(F, bodyW * .445 - .27, M, true);

  if (expanded) {
    const aw = bodyW * .40, ax1 = W / 2 - .25, ax0 = ax1 - aw;
    const acx = (ax0 + ax1) / 2, ad = bodyD * .50, acz = bz - bodyD * .20;
    box(M.sand, acx, .10, acz, aw + .15, .16, ad + .15);
    const annexFace = face(ax1, acz, 90);
    wall(annexFace, ad, 1.68, [{ u: 0, w: .67, y0: .18, y1: 1.44 }], M);
    box(M.wall, acx, .93, acz + ad / 2 - .08, aw, 1.50, .16);
    box(M.wall, acx, .93, acz - ad / 2 + .08, aw, 1.50, .16);
    door(annexFace, 0, M, { width: .67, height: 1.26, front: .04, service: true });
    const x0 = ax0 - .20, x1 = ax1 + .20, z0 = acz - ad / 2 - .20, z1 = acz + ad / 2 + .20;
    const r0 = x0 + (x1 - x0) * .25, r1 = x1 - (x1 - x0) * .25;
    mesh(M.roof, [[x0, 1.68, z1], [x1, 1.68, z1], [x1, 1.68, z0], [x0, 1.68, z0],
      [r0, 2.38, acz], [r1, 2.38, acz]], [[0, 1, 5, 4], [1, 2, 5], [2, 3, 4, 5], [3, 0, 4]]);
    for (const s of [-1, 1]) {
      box(M.roof, acx, 1.68, acz + s * (ad / 2 + .20), aw + .40, .12, .10);
      box(M.roof, acx + s * (aw / 2 + .20), 1.68, acz, .10, .12, ad + .40);
    }
    // The small roof retains its short original ridge, with just a narrow cap.
    box(M.accent, (r0 + r1) / 2, 2.38, acz, r1 - r0, .025, .045);
    // Fine raised seams follow the two original slopes without changing the hip.
    for (const s of [-1, 1]) for (let i = 0; i <= 4; i++) {
      const t = i / 4, eaveX = x0 + (x1 - x0) * t;
      const ridgeX = r0 + (r1 - r0) * t, edgeZ = acz + s * (ad / 2 + .20);
      mesh(M.accent, [[eaveX - .008, 1.688, edgeZ], [eaveX + .008, 1.688, edgeZ],
        [ridgeX + .008, 2.388, acz], [ridgeX - .008, 2.388, acz]],
      [s > 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]]);
    }
  }

  return { materials, textures: [await signAtlas(), await woodTexture('oak', { size: 256, marks: false }),
    await brickTexture(P.sand, { rows: 7, size: 256, mortar: P.cream })], bake: { strength: .15 } };
}

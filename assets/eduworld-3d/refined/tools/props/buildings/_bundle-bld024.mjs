// Four open factory dioramas. Shells, roof profiles, machine sizes and locations
// are measured from the originals. The foreground and the exposed rooms stay open.
import { allParts, box, cylinder, roundedBox, decal, transform } from '../../kit.mjs';
import { PALETTE, drawing, woodTexture, metalTexture } from '../../style.mjs';

const NAMES = ['알루미늄 제련소', '구리 정련 공장', '알루미늄 압출 공장', '동선 인발 공장'];
const ENGLISH = ['ALUMINIUM  /  SMELTING', 'COPPER  /  REFINING', 'ALUMINIUM  /  EXTRUSION', 'COPPER WIRE  /  DRAWING'];
const HEX = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, '#' + v.map(n => n.toString(16).padStart(2, '0')).join('')]));
const linear = rgb => [...rgb.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), 1];
const SOURCE = {
  wall: [0.8632, 0.7758, 0.6038, 1], roof: [0.1441, 0.2874, 0.3419, 1],
  enamel: [0.9473, 0.8714, 0.7084, 1], glass: [0.3467, 0.624, 0.5583, 1],
  floor: [0.5776, 0.521, 0.4125, 1], green: [0.1384, 0.2623, 0.227, 1],
};
const CONFIG = {
  11: { x: -.015, width: 11.8, back: -2.895, front: 2.605, top: 2.52, win: [-2.729, -.015, 2.699], wy: 1.685, accent: 'teal', sign: [0, 2.37, -.14, 3.9, .49], desk: [0, -.7] },
  12: { x: 0, width: 7.4, back: -3.245, front: 2.955, top: 2.82, win: [-1.702, 0, 1.702], wy: 1.85, accent: 'clay', sign: [.05, 2.58, -.18, 3.8, .46], desk: [-.1, -1.5] },
  13: { x: 0, width: 12, back: -1.945, front: 1.655, top: 2.42, win: [-2.76, 0, 2.76], wy: 1.63, accent: 'teal', sign: [0, 2.65, -.10, 4.1, .46], desk: [-1.6, -.9] },
  14: { x: -.05115, width: 4.2, back: -3.195, front: 2.905, top: 3.62, win: [-1.01715, -.05115, .91485], wy: 2.29, accent: 'navy', sign: [-.05115, 3.26, -.14, 3.65, .50], desk: [-.85, -1.55] },
};

// The same four images are used by every member of the bundle. Only the name
// drawing uses 512 px; the small utility atlas and the two material images are <=256.
async function textures() {
  const colors = [HEX.navy, HEX.clay, HEX.teal, HEX.navy];
  const signs = NAMES.map((name, i) => `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" rx="4" fill="${colors[i]}"/><rect x="5" y="5" width="502" height="54" rx="3" fill="none" stroke="${HEX.ivory}" stroke-width="1.5"/><circle cx="34" cy="31" r="21" fill="${HEX.ivory}"/><text x="34" y="38" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="${i < 2 ? 23 : 16}" fill="${colors[i]}">${['Al', 'Cu', 'EX', 'WIRE'][i]}</text><text x="282" y="33" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="31" fill="${HEX.ivory}">${name}</text><text x="282" y="51" text-anchor="middle" font-family="sans-serif" font-size="10" letter-spacing="2" fill="${HEX.ivory}">${ENGLISH[i]}</text></g>`).join('');
  const names = ['영업중', '제련 01', '정련 02', '고온 주의', '재활용', '24-11', '24-12', '24-13', '24-14', '품질 검사', '', '', '', 'Cu 99.9', 'Al 6063', '안전 제일'];
  const cells = names.map((name, i) => {
    const x = i % 4 * 64, y = Math.floor(i / 4) * 64;
    let body = `<rect width="64" height="64" fill="${HEX.ivory}"/><rect x="3" y="3" width="58" height="58" rx="3" fill="none" stroke="${HEX.navy}" stroke-width="2"/><text x="32" y="35" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i >= 5 && i <= 8 ? 17 : 11}" fill="${HEX.charcoal}">${name}</text>`;
    if (i === 3) body += `<path d="M20 52L32 37L44 52Z" fill="${HEX.clay}"/><path d="M32 42V47M32 49V50" stroke="${HEX.ivory}" stroke-width="2"/>`;
    if (i === 4) body += `<path d="M19 48L25 39L33 43M38 42L44 51L36 55M31 56L21 55L22 47" fill="none" stroke="${HEX.teal}" stroke-width="3"/>`;
    if (i === 10) body = `<rect width="64" height="64" fill="${HEX.ivory}"/><circle cx="32" cy="32" r="26" fill="${HEX.navy}"/><circle cx="32" cy="32" r="22" fill="${HEX.steel}"/>${[0, 1, 2, 3, 4].map(k => `<path d="M32 32Q11 24 18 14Q35 9 32 32" fill="${HEX.charcoal}" transform="rotate(${k * 72} 32 32)"/>`).join('')}<circle cx="32" cy="32" r="5" fill="${HEX.ivory}"/>`;
    if (i === 11) body = `<rect width="64" height="64" rx="3" fill="${HEX.navy}"/><rect x="6" y="6" width="52" height="21" rx="2" fill="${HEX.charcoal}"/><text x="32" y="23" text-anchor="middle" font-family="monospace" font-size="17" fill="${HEX.mint}">068.2</text>${[0, 1, 2].map(k => `<circle cx="${13 + 19 * k}" cy="39" r="6" fill="${[HEX.teal, HEX.butter, HEX.clay][k]}"/>`).join('')}<path d="M9 53H55M9 58H40" stroke="${HEX.steel}" stroke-width="2"/>`;
    if (i === 12) body = `<rect width="64" height="64" fill="${HEX.ivory}"/><circle cx="32" cy="32" r="27" fill="${HEX.steel}"/><circle cx="32" cy="32" r="23" fill="${HEX.ivory}"/><path d="M13 34A20 20 0 0 1 51 34" fill="none" stroke="${HEX.navy}" stroke-width="4"/><path d="M32 33L43 18" stroke="${HEX.clay}" stroke-width="3"/><circle cx="32" cy="33" r="3" fill="${HEX.charcoal}"/><text x="32" y="48" text-anchor="middle" font-size="8" fill="${HEX.charcoal}">MPa</text>`;
    return `<g transform="translate(${x} ${y})">${body}</g>`;
  }).join('');
  return [
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${signs}</svg>`, 512, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${cells}</svg>`, 256, 256),
    await woodTexture('oak', { size: 128, marks: false }),
    await metalTexture(PALETTE.steel, { size: 128 }),
  ];
}

function palette(n) {
  const materials = [], m = {};
  const put = (key, color, extra = {}) => { m[key] = materials.length; materials.push({ name: key, ...(color ? { color } : {}), ...extra }); };
  for (const [key, color] of Object.entries(SOURCE)) put(key, color);
  for (const key of ['mint', 'sky', 'butter', 'clay', 'navy', 'sage', 'charcoal', 'brass', 'white', 'sand', 'teal', 'peach']) put(key, linear(PALETTE[key]));
  put('wood', null, { texture: 2 }); put('steel', null, { texture: 3 });
  put('sign', null, { texture: 0 }); put('label', null, { texture: 1 });
  m.accent = m[CONFIG[n].accent];
  return { m, materials };
}

function bounds(P) {
  return { min: [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k))) };
}
const sub = (a, b) => a.map((v, k) => v - b[k]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const len = Math.hypot(...a); return a.map(v => v / len); };
function quad(mat, p, uv = [[0, 1], [1, 1], [1, 0], [0, 0]]) {
  const normal = norm(cross(sub(p[1], p[0]), sub(p[2], p[0]))), P = p.flat();
  const part = { material: mat, positions: P, normals: p.flatMap(() => normal), uvs: uv.flat(), indices: [0, 1, 2, 0, 2, 3], box: bounds(P) };
  allParts().push(part); return part;
}
function B(mat, x0, y0, z0, x1, y1, z1) { return box(mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0); }
function cy(mat, x, y, z, r, h, axis = 'y', seg = 12) {
  const p = cylinder(mat, x, y, z, r, h, { axis, seg, res: 100 });
  // The kit's z-axis mapping swaps y/z but does not reverse its triangle order.
  // Correct the reflection locally so rollers, valve wheels and gauges face out.
  if (axis === 'z') for (let i = 0; i < p.indices.length; i += 3) [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
  return p;
}
function soft(mat, x, y, z, w, h, d, r = .025) { return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 100 }); }
function tube(mat, a, b, r = .035, seg = 8) {
  const v = norm(sub(b, a)), u = norm(cross(Math.abs(v[1]) < .9 ? [0, 1, 0] : [1, 0, 0], v)), w = cross(v, u);
  const P = [], N = [], U = [], I = [];
  for (const end of [a, b]) for (let i = 0; i <= seg; i++) {
    const angle = i / seg * 2 * Math.PI, radial = u.map((x, k) => x * Math.cos(angle) + w[k] * Math.sin(angle));
    P.push(...end.map((x, k) => x + radial[k] * r)); N.push(...radial); U.push(i / seg, end === a ? 0 : 1);
  }
  for (let i = 0; i < seg; i++) { const j = i + seg + 1; I.push(i, i + 1, j + 1, i, j + 1, j); }
  for (const [end, direction] of [[a, -1], [b, 1]]) {
    const center = P.length / 3; P.push(...end); N.push(...v.map(x => x * direction)); U.push(.5, .5);
    for (let i = 0; i <= seg; i++) {
      const angle = i / seg * 2 * Math.PI;
      P.push(...end.map((x, k) => x + r * (u[k] * Math.cos(angle) + w[k] * Math.sin(angle)))); N.push(...v.map(x => x * direction)); U.push(.5 + Math.cos(angle) / 2, .5 + Math.sin(angle) / 2);
      if (i) I.push(center, center + i + (direction > 0 ? 0 : 1), center + i + (direction > 0 ? 1 : 0));
    }
  }
  allParts().push({ material: mat, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) });
}
function atlas(m, cell, x, y, z, w, h, facing = '+z', sign = false) {
  const p = decal(m, x, y, z, w, h, facing), cols = sign ? 1 : 4, rows = 4;
  const u = cell % cols / cols, v = Math.floor(cell / cols) / rows;
  p.uvs = [u, v + 1 / rows, u + 1 / cols, v + 1 / rows, u + 1 / cols, v, u, v];
  return p;
}
function plate(m, cell, x, y, z, w, h, facing = '+z') {
  if (facing === '+z' || facing === '-z') box(m.enamel, x, y, z, w + .035, h + .035, .035);
  else box(m.enamel, x, y, z, .035, h + .035, w + .035);
  const s = facing === '-z' || facing === '-x' ? -1 : 1;
  atlas(m.label, cell, x + (facing.endsWith('x') ? s * .021 : 0), y, z + (facing.endsWith('z') ? s * .021 : 0), w, h, facing);
}

// Thin closed roof strips: original top profile, thickness entirely below it.
function roofStrip(m, a, b, z0, z1, thickness = .055) {
  const [x0, y0] = a, [x1, y1] = b;
  quad(m, [[x0, y0, z1], [x1, y1, z1], [x1, y1, z0], [x0, y0, z0]]);
  quad(m, [[x0, y0 - thickness, z0], [x1, y1 - thickness, z0], [x1, y1 - thickness, z1], [x0, y0 - thickness, z1]]);
  for (const z of [z0, z1]) {
    const p = [[x0, y0, z], [x0, y0 - thickness, z], [x1, y1 - thickness, z], [x1, y1, z]];
    quad(m, z === z1 ? p : p.reverse());
  }
}

function shell(m, c, n) {
  const lo = c.x - c.width / 2, hi = c.x + c.width / 2;
  B(m.floor, lo, 0, c.back, hi, .12, c.front);
  // Exactly three perimeter walls, with no front wall or glazing across the cut-away.
  B(m.wall, lo, .12, c.back, hi, c.top, c.back + .18);
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? lo : hi - .18, x1 = x0 + .18;
    if (n !== 14) B(m.wall, x0, .12, c.back, x1, c.top, c.front);
    else {
      // Small roller pass-throughs keep the original outboard conveyors clear of
      // the masonry. All remaining wall piers retain the original 18 cm thickness.
      const z0 = side < 0 ? -.52 : .01, z1 = side < 0 ? .70 : 1.15;
      B(m.wall, x0, .12, c.back, x1, c.top, z0);
      B(m.wall, x0, .12, z1, x1, c.top, c.front);
      B(m.wall, x0, .12, z0, x1, .92, z1);
      B(m.wall, x0, 1.45, z0, x1, c.top, z1);
      box(m.accent, side < 0 ? lo - .01 : hi + .01, 1.46, (z0 + z1) / 2, .035, .06, z1 - z0 + .08);
    }
    // Plinth, corner cap and inner wainscot, all attached to the existing wall.
    box(m.accent, side < 0 ? lo + .19 : hi - .19, .34, (c.back + c.front) / 2, .02, .40, c.front - c.back - .20);
    box(m.enamel, side < 0 ? lo + .09 : hi - .09, c.top + .012, (c.back + c.front) / 2, .18, .024, c.front - c.back);
  }
  box(m.enamel, c.x, .62, c.back + .19, c.width - .38, .035, .025);
  box(m.accent, c.x, .35, c.back + .19, c.width - .38, .42, .02);
  // A few real floor expansion joints, not a noisy wall texture.
  for (let x = lo + 1.4; x < hi - .5; x += 1.5) box(m.sand, x, .1208, (c.back + c.front) / 2, .009, .0016, c.front - c.back - .42);
  for (let z = c.back + 1.3; z < c.front - .4; z += 1.4) box(m.sand, c.x, .121, z, c.width - .38, .002, .009);
}

function roofs(m, c, n, H) {
  if (n === 11) {
    for (let i = 0; i < 4; i++) {
      const x0 = -5.915 + i * 2.95, x1 = x0 + 2.95;
      roofStrip(m.roof, [x0, 2.5], [x1, 3.25], -2.895, -.255);
      B(m.glass, x1 - .03, 2.5, -2.895, x1 + .03, 3.25, -.255);
      for (const z of [-2.86, -1.56, -.29]) box(m.enamel, x1, 2.875, z, .06, .75, .035);
      for (const y of [2.525, 3.225]) box(m.enamel, x1, y, -1.575, .06, .035, 2.64);
      for (const f of [.25, .5, .75]) box(m.teal, x0 + 2.95 * f, 2.5 + .75 * f + .007, -1.575, .018, .014, 2.64);
    }
    // Low extractors on the first and third sawtooth sheets; never above H.
    for (const x of [-3.9, 2]) {
      const y = 2.5 + ((x + 5.915) % 2.95) / 2.95 * .75;
      box(m.roof, x, y + .03, -2.25, .46, .08, .38);
      cy(m.steel, x, y + .12, -2.25, .12, .18, 'y', 8);
      box(m.enamel, x, y + .218, -2.25, .32, .035, .28);
    }
  } else if (n === 12) {
    B(m.roof, -3.79, 2.82, -3.245, 3.79, 2.97, -.269);
    B(m.glass, -1.665, 2.97, -2.873, 1.665, 3.42, -.641);
    B(m.enamel, -1.85, 3.42, -3.0218, 1.85, 3.54, -.4922);
    for (const x of [-1.64, -.55, .55, 1.64]) box(m.enamel, x, 3.195, -.622, .045, .45, .04);
    for (const z of [-2.85, -1.76, -.66]) for (const x of [-1.685, 1.685]) box(m.enamel, x, 3.195, z, .04, .45, .04);
    for (let x = -3.45; x < 3.6; x += .55) box(m.teal, x, 2.977, -1.757, .016, .014, 2.976);
    box(m.clay, 0, 3.425, -.502, 3.55, .035, .026);
    box(m.roof, 2.55, 3.01, -2.2, .68, .08, .50);
    box(m.steel, 2.55, 3.16, -2.2, .48, .22, .35);
    box(m.enamel, 2.55, 3.285, -2.2, .64, .03, .48);
  } else if (n === 13) {
    for (let i = 0; i < 12; i++) {
      const a = Math.PI * i / 12, b = Math.PI * (i + 1) / 12;
      const p0 = [-6 * Math.cos(a), 2.3 + .75 * Math.sin(a)], p1 = [-6 * Math.cos(b), 2.3 + .75 * Math.sin(b)];
      roofStrip(m.roof, p0, p1, -1.945, -.217);
      if (i > 0 && i < 12) box(m.teal, p0[0], Math.min(p0[1] + .007, H - .009), -1.081, .016, .018, 1.728);
    }
  } else {
    // The source has a pitched monitor at the REAR only, including the six
    // broad folded panels, full end cheeks, gutters and the hexagonal ridge.
    const lo = -2.24115, hi = 2.13885, z0 = -3.195, step = .488;
    const ys = [3.62, 3.8366667, 4.0533333, 4.27, 4.0533333, 3.8366667, 3.62];
    for (let i = 0; i < 6; i++) {
      const a = z0 + step * i, b = a + step;
      quad(m.roof, [[lo, ys[i], a], [lo, ys[i + 1], b], [hi, ys[i + 1], b], [hi, ys[i], a]]);
      for (const x of [lo, hi]) {
        const p = [[x, 3.52, a], [x, 3.52, b], [x, ys[i + 1], b], [x, ys[i], a]];
        quad(m.roof, x === lo ? p : p.reverse());
      }
    }
    for (const z of [-3.195, -.267]) box(m.roof, c.x, 3.57, z, 4.38, .12, .09);
    const ridgeY = H - Math.sqrt(3) * .025;
    const ridge = cy(m.roof, c.x, ridgeY, -1.731, .05, 4.38, 'x', 6);
    transform(ridge, { rotX: 30, about: [c.x, ridgeY, -1.731] });
    for (const x of [-1.6, -.85, -.1, .65, 1.4]) {
      tube(m.navy, [x, 3.63, -3.18], [x, 4.263, -1.746], .012, 6);
      tube(m.navy, [x, 4.263, -1.716], [x, 3.63, -.282], .012, 6);
    }
  }
}

function rearWindows(m, c) {
  for (let k = 0; k < c.win.length; k++) {
    const x = c.win[k], y = c.wy, z = c.back;
    // Opaque green original panes, not reflective/noisy glass recipes. Their
    // white inner frame and mullions sit 8 mm in front of the clean pane.
    box(m.enamel, x, y, z - .07, .83, .73, .075);
    box(m.glass, x, y, z - .117, .70, .60, .036);
    box(m.enamel, x, y, z - .143, .035, .60, .024);
    box(m.enamel, x, y - .03, z - .143, .70, .035, .024);
    box(m.enamel, x, y - .37, z - .13, .92, .07, .19);
    // Restrained inset blind edges and a plant silhouette behind each lower lite.
    for (const s of [-1, 1]) box(m.mint, x + s * .285, y + .08, z - .137, .035, .39, .008);
    box(k === 1 ? m.clay : m.navy, x - .16, y - .215, z - .139, .105, .10, .006);
    box(m.sage, x - .16, y - .12, z - .139, .16, .09, .006);
  }
}

function entrance(m, row, c, n) {
  const x = row.entrance.x, f = row.d / 2;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw new Error('Unexpected bundle entrance normal');
  // The catalogue approach marker is f + .075. As in the original, the
  // recessed door is covered by a canopy and a step contained in the footprint.
  B(m.floor, x - .75, 0, f - .55, x + .75, .045, f);
  B(m.enamel, x - .505, .045, f - .515, x - .425, 1.62, f - .435);
  B(m.enamel, x + .425, .045, f - .515, x + .505, 1.62, f - .435);
  box(m.enamel, x, 1.58, f - .475, 1.01, .08, .08);
  box(m.green, x, .7925, f - .41, .85, 1.495, .06);
  for (const dx of [-.255, 0, .255]) box(m.brass, x + dx, .75, f - .371, .018, 1.3, .012);
  box(m.glass, x, 1.22, f - .370, .61, .35, .012);
  box(m.enamel, x, 1.414, f - .363, .67, .027, .025);
  box(m.enamel, x, 1.025, f - .363, .67, .027, .025);
  for (const dx of [-.322, .322]) box(m.enamel, x + dx, 1.22, f - .363, .026, .41, .025);
  tube(m.brass, [x + .18, .76, f - .32], [x + .33, .76, f - .32], .0175, 8);
  for (const dx of [.18, .33]) box(m.brass, x + dx, .76, f - .35, .025, .025, .065);
  box(m.roof, x, 1.75, f - .325, 1.35, .10, .50);
  box(m.accent, x, 1.802, f - .325, 1.35, .004, .50);
  for (const dx of [-.44, .44]) tube(m.roof, [x + dx, 1.40, f - .47], [x + dx, 1.70, f - .105], .022, 6);
  // Door light, an open sign and the building number are attached to the portal.
  box(m.navy, x - .42, 1.64, f - .43, .14, .13, .10);
  box(m.butter, x - .42, 1.635, f - .368, .105, .08, .026);
  atlas(m.label, 0, x - .11, 1.215, f - .357, .27, .14);
  plate(m, n - 6, x + .44, 1.46, f - .414, .115, .11);
  box(m.enamel, x, .065, f - .41, .89, .04, .18);
}

function signboard(m, c, n) {
  const [x, y, z, w, h] = c.sign;
  soft(m.enamel, x, y, z, w + .11, h + .10, .13, .025);
  atlas(m.sign, n - 11, x, y, z + .071, w, h, '+z', true);
  // Short hangers connect to the retained roof cut edge, leaving the room open.
  for (const dx of [-w * .34, w * .34]) {
    let roofY;
    if (n === 11) roofY = 2.5 + ((x + dx + 5.915) % 2.95) / 2.95 * .75;
    else if (n === 12) roofY = 2.88;
    else if (n === 13) roofY = 2.3 + .75 * Math.sqrt(1 - ((x + dx) / 6) ** 2);
    else roofY = 3.61;
    tube(m.roof, [x + dx, y + h / 2, z], [x + dx, roofY - .025, n === 13 ? -.217 : n === 12 ? -.269 : n === 14 ? -.267 : -.255], .025, 6);
  }
}

function tank(m, x, z, r, bodyTop, neckTop, mode = 'smelt') {
  const baseR = r + .124, bottom = .186;
  cy(m.floor, x, .093, z, baseR, .186, 'y', 16);
  cy(m.enamel, x, (bottom + bodyTop) / 2, z, r, bodyTop - bottom, 'y', 16);
  for (const y of [.6975, 1.705, ...(bodyTop > 2.7 ? [2.7125] : [])]) cy(m.roof, x, y, z, r + .0279, .062, 'y', 16);
  cy(m.roof, x, (bodyTop + neckTop) / 2, z, .155, neckTop - bodyTop, 'y', 12);
  const elbow = Math.min(neckTop - .279, bodyTop + .155);
  tube(m.roof, [x, elbow, z], [x + .62, elbow, z], .06975, 8);
  tube(m.roof, [x + .62, elbow, z], [x + .62, .465, z + .465], .0248, 8);
  cy(m.brass, x + .62, .63, z + .435, .09, .03, 'z', 8);
  box(m.brass, x + .62, .63, z + .46, .18, .025, .025);
  // Inspectable instrument face, warning and clean tank-name labels.
  cy(m.steel, x, 1.31, z + r + .015, .14, .07, 'z', 12);
  atlas(m.label, 12, x, 1.31, z + r + .055, .22, .22);
  plate(m, mode === 'copper' ? 2 : 1, x, 2.02 > bodyTop ? 1.05 : 2.02, z + r + .017, .34, .22);
  box(m.clay, x - .20, .91, z + r + .012, .075, .10, .025);
  box(m.butter, x + .20, .91, z + r + .012, .075, .10, .025);
  // A narrow service ladder, kept beside the cylindrical tank body.
  if (r > .75) {
    for (const dx of [-.14, .14]) tube(m.steel, [x + r * .76 + dx, .22, z + r * .64], [x + r * .76 + dx, 2.80, z + r * .64], .014, 6);
    for (let y = .38; y < 2.8; y += .29) box(m.steel, x + r * .76, y, z + r * .64 + .012, .30, .024, .025);
  }
}

function twinTanks(m, n) {
  const dx = n === 11 ? 0 : 1.6518, dz = n === 11 ? 0 : .02625;
  const x0 = -4.4046 + dx, z0 = .06125 + dz, x1 = -3.0096 + dx, z1 = .37125 + dz;
  tank(m, x0, z0, .8215, 2.976, 3.41, n === 11 ? 'smelt' : 'copper');
  tank(m, x1, z1, .465, 2.201, 2.635, n === 11 ? 'smelt' : 'copper');
  tube(m.roof, [x1, 2.635, z1], [x0, 2.635, z1], .06975, 8);
  // The original lower return pipe remains visible on the smaller tank.
  box(m.roof, x1 + .62, .40, z1 + .465, .16, .18, .12);
}

function rack(m, x, z, copper = false) {
  const left = x - 1.1625, right = x + 1.1625;
  for (const px of [left, right]) box(m.roof, px, 1.395, z, .1085, 2.79, .93);
  for (let level = 0; level < 3; level++) {
    const shelfY = .2325 + level * .93;
    box(m.enamel, x, shelfY + .05425, z, 2.325, .1085, .93);
    for (let col = 0; col < 3; col++) {
      const cx = x + (col - 1) * .651, cy0 = shelfY + .1085;
      box(m.wood, cx, cy0 + .2635, z + .01, .5425, .527, .651, { uv: .65 });
      box(copper ? m.clay : m.enamel, cx, cy0 + .271, z + .341, .045, .50, .016);
      atlas(m.label, copper ? 13 : 14, cx + .105, cy0 + .27, z + .344, .16, .12);
      box(m.enamel, cx, cy0 + .535, z + .01, .5425, .016, .07);
    }
    box(m.accent, x, shelfY + .105, z + .471, 2.325, .025, .012);
  }
  plate(m, copper ? 13 : 14, x, 2.64, z + .353, .42, .18);
}

function rollerTable(m, x, z, width = 3.41) {
  const legSpacing = width * .8;
  for (const px of [x - legSpacing / 2, x + legSpacing / 2]) box(m.roof, px, .50375, z, .1395, 1.0075, .992);
  box(m.roof, x, 1.1005, z, width, .186, .961);
  // Bearings bridge the original 15.5 mm gap below the separate roller slats.
  for (const dz of [-.32, .32]) box(m.steel, x, 1.20125, z + dz, width - .12, .0155, .065);
  const first = x - width / 2 + width * .07, last = x + width / 2 - width * .07;
  for (let i = 0; i < 7; i++) box(m.enamel, first + (last - first) * i / 6, 1.23225, z, .155, .0465, .93);
  box(m.accent, x, .99, z + .49, width, .035, .045);
  for (const px of [x - width / 2 + .09, x + width / 2 - .09]) box(m.butter, px, 1.12, z + .51, .09, .14, .025);
  plate(m, 15, x, 1.10, z + .515, .32, .12);
}

function smelter(m) {
  const x = 4.0088, z = .4875;
  box(m.roof, x, .93, z, 1.86, 1.86, 1.24);
  for (const cx of [3.3888, 4.0088, 4.6288]) {
    cy(m.enamel, cx, 2.17, z, .155, .62, 'y', 10);
    cy(m.roof, cx, 2.46, z, .177, .04, 'y', 10);
  }
  for (const y of [.4185, .806, 1.1935, 1.5035]) box(m.enamel, x, y, 1.1385, 1.705, .062, .124);
  box(m.navy, x, 1.01, 1.116, 1.51, 1.17, .016);
  for (const y of [.4185, .806, 1.1935, 1.5035]) box(m.enamel, x, y, 1.148, 1.705, .062, .124);
  tube(m.roof, [4.9, .62, .49], [5.34, .62, .49], .10, 8);
  tube(m.roof, [5.34, .62, .49], [5.34, .23, 1.23], .065, 8);
  plate(m, 3, x, 1.73, 1.132, .65, .18);
  box(m.steel, 3.2, .99, 1.23, .29, .55, .13);
  atlas(m.label, 11, 3.2, 1.0, 1.300, .24, .43);
}

function extruder(m) {
  // Additional low equipment enriches the original gap; the rack and roller
  // station retain their original size and positions at either end of the room.
  box(m.navy, .05, .22, .05, 2.50, .20, 1.03);
  soft(m.accent, -.15, .72, .05, 1.80, .81, .86, .04);
  const exitY = 1.2855; // 30 mm profiles rest on the original 1.2555 m roller tops.
  cy(m.steel, -.15, exitY, .05, .27, 2.45, 'x', 12);
  box(m.enamel, .98, 1.12, .05, .25, .88, .98);
  cy(m.charcoal, 1.115, exitY, .05, .19, .025, 'x', 12);
  for (let i = 0; i < 3; i++) box(m.steel, 1.80, exitY, -.10 + i * .15, 2.04, .06, .055);
  box(m.butter, -.80, 1.18, .05, .45, .14, .64);
  box(m.navy, -.72, 1.30, .12, .08, .25, .08);
  box(m.enamel, -.72, 1.43, .12, .45, .33, .10);
  atlas(m.label, 11, -.72, 1.43, .177, .40, .27);
  plate(m, 14, -.05, .64, .493, .40, .22);
  for (const px of [-.88, .66]) box(m.butter, px, .32, .57, .16, .20, .04);
}

function wirePlant(m) {
  rollerTable(m, -1.61355, .08375);
  rollerTable(m, 2.62105, .5565, 1.395);
  // The original tall cylindrical drawing station, shifted only 25 cm inward
  // to clear the side-wall thickness, keeps the factory's recognizable layout.
  const x = 1.13105, z = .5565;
  cy(m.floor, x, .093, z, .8215, .186, 'y', 16);
  cy(m.enamel, x, 1.271, z, .6975, 2.17, 'y', 16);
  for (const y of [.6975, 1.705]) cy(m.roof, x, y, z, .7254, .062, 'y', 16);
  cy(m.roof, x, 2.6815, z, .6975, .651, 'y', 16);
  for (const px of [x - .6975, x + .6975]) box(m.roof, px, .73625, z, .124, 1.1625, .124);
  cy(m.clay, x, .92, z + .70, .24, .12, 'z', 12);
  cy(m.brass, x, .92, z + .775, .135, .04, 'z', 12);
  plate(m, 12, x, 1.41, z + .7145, .23, .23);
  plate(m, 13, x, 2.09, z + .7145, .42, .20);
  box(m.brass, 2.62105, .42625, .5565, .465, .5425, .5425);
  // A wound copper spool seated on the original small output table.
  for (const z0 of [.35, .77]) cy(m.clay, 2.60, 1.4555, z0, .20, .045, 'z', 12);
  cy(m.brass, 2.60, 1.4555, .56, .145, .38, 'z', 12);
  for (const z0 of [.44, .50, .56, .62, .68]) cy(m.clay, 2.60, 1.4555, z0, .151, .012, 'z', 12);
  tube(m.brass, [-1.6, 1.28, .10], [.40, 1.28, .55], .015, 6);
}

function bench(m, x, z, floor = .12, width = 1.25) {
  for (const px of [x - width * .36, x + width * .36]) {
    box(m.roof, px, floor + .19, z, .07, .38, .38);
    box(m.roof, px, floor + .59, z - .18, .055, .50, .055);
  }
  for (const dz of [-.13, 0, .13]) box(m.wood, x, floor + .405, z + dz, width, .055, .105);
  for (const y of [.62, .76]) box(m.wood, x, floor + y, z - .18, width, .10, .055);
}
function plant(m, x, z, y = .12, size = 1) {
  cy(m.clay, x, y + .15 * size, z, .19 * size, .30 * size, 'y', 10);
  cy(m.enamel, x, y + .28 * size, z, .21 * size, .055 * size, 'y', 10);
  cy(m.charcoal, x, y + .306 * size, z, .17 * size, .012, 'y', 10);
  box(m.green, x, y + .49 * size, z, .035, .37 * size, .035);
  for (const [dx, dy, dz] of [[-.10, .47, 0], [.09, .55, .03], [0, .65, -.015]]) {
    const p = soft(m.sage, x + dx * size, y + dy * size, z + dz, .21 * size, .15 * size, .14 * size, .035);
    transform(p, { rotZ: dx < 0 ? -25 : 25, about: [x + dx * size, y + dy * size, z + dz] });
  }
}
function workbench(m, x, z) {
  for (const dx of [-.5, .5]) box(m.roof, x + dx, .48, z, .07, .72, .56);
  box(m.wood, x, .87, z, 1.22, .09, .62);
  box(m.navy, x, 1.02, z - .08, .06, .22, .06);
  box(m.charcoal, x, 1.21, z - .08, .52, .34, .055);
  box(m.sky, x, 1.21, z - .047, .45, .27, .009);
  box(m.enamel, x + .40, .95, z + .10, .19, .07, .25);
  box(m.clay, x + .40, .995, z + .12, .14, .02, .18);
  // Chair legs, seat and back, seated firmly on the slab.
  for (const dx of [-.16, .16]) for (const dz of [-.13, .13]) box(m.steel, x + dx, .32, z + .64 + dz, .03, .40, .03);
  box(m.accent, x, .55, z + .64, .43, .06, .39);
  for (const dx of [-.17, .17]) box(m.steel, x + dx, .75, z + .81, .025, .38, .025);
  box(m.accent, x, .88, z + .81, .43, .19, .055);
}

function safetyDetails(m, c, row, n) {
  // A freestanding extinguisher beside each threshold, seated on its own base.
  const x = row.entrance.x + .68, z = c.front - .18;
  box(m.navy, x, .1325, z, .19, .025, .18);
  cy(m.clay, x, .335, z, .072, .38, 'y', 8);
  cy(m.brass, x, .545, z, .024, .04, 'y', 8);
  box(m.navy, x, .574, z, .12, .025, .04);
  tube(m.charcoal, [x + .02, .55, z], [x + .12, .48, z], .012, 6);
  tube(m.charcoal, [x + .12, .48, z], [x + .12, .25, z], .012, 6);
  atlas(m.label, 3, x, .35, z + .075, .085, .13);
  // Flat painted corners mark equipment clearance without filling the cut-away.
  const area = n === 11 ? [2.92, 5.12, -.25, 1.47] : n === 12 ? [-.35, 1.1, .35, 1.27]
    : n === 13 ? [-1.43, 1.32, -.48, .65] : [-1.82, -.32, 1.29, 2.07];
  const [x0, x1, z0, z1] = area;
  for (const px of [x0, x1]) for (const pz of [z0, z1]) {
    const inwardX = px === x0 ? 1 : -1, inwardZ = pz === z0 ? 1 : -1;
    decal(m.butter, px + inwardX * .20, .124, pz, .43, .035, 'up');
    decal(m.butter, px, .124, pz + inwardZ * .16, .035, .34, 'up');
  }
  // Copper ingots rest on a lower crate and distinguish the refinery's stock.
  if (n === 12) for (const dx of [-.14, .14]) box(m.clay, 2.5234 + dx, .908, .58, .17, .08, .46);
}

function utilities(m, c, row, n) {
  const left = c.x - c.width / 2, right = c.x + c.width / 2;
  const acx = n === 14 ? right - .51 : right - .85, acy = n === 14 ? 1.06 : .86;
  // Bracketed condenser with a fan drawing and geometric louvers. Its maximum
  // projection is less than the original window sills' 22.5 cm projection.
  for (const dx of [-.27, .27]) box(m.roof, acx + dx, acy - .24, c.back - .08, .045, .06, .17);
  box(m.enamel, acx, acy, c.back - .095, .76, .45, .17);
  atlas(m.label, 10, acx - .115, acy, c.back - .186, .37, .37, '-z');
  for (let i = 0; i < 5; i++) box(m.steel, acx + .24, acy - .14 + i * .065, c.back - .185, .17, .013, .018);
  tube(m.enamel, [acx + .32, acy + .15, c.back - .02], [acx + .46, acy + .15, c.back - .02], .024, 6);
  tube(m.enamel, [acx + .46, acy + .15, c.back - .02], [acx + .46, acy + .60, c.back - .02], .024, 6);
  const px = left + .25;
  tube(m.roof, [px, .20, c.back - .075], [px, c.top - .05, c.back - .075], .038, 8);
  tube(m.roof, [px, .20, c.back - .075], [px + .16, .16, c.back - .14], .038, 8);
  for (const y of [.42, c.top * .65]) box(m.steel, px, y, c.back - .048, .11, .045, .14);
  box(m.roof, c.x, c.top - .035, c.back - .04, c.width - .15, .075, .10);
  // Rear service cabinet, a tiny warning notice and a vent below the roof.
  const serviceX = n === 14 ? left + .53 : left + 1.25;
  box(m.navy, serviceX, .63, c.back - .075, .52, .67, .12);
  plate(m, 15, serviceX, .67, c.back - .143, .36, .27, '-z');
  for (let j = 0; j < 4; j++) box(m.steel, serviceX, .39 + j * .042, c.back - .146, .32, .012, .015);
  const ventX = n === 14 ? c.x : right - 1.55;
  box(m.navy, ventX, c.top - .35, c.back - .06, .58, .27, .10);
  for (let j = 0; j < 4; j++) box(m.enamel, ventX, c.top - .44 + j * .06, c.back - .12, .51, .022, .028);
  // Bin pair and greenery are beside the entrance, never across the open room.
  const bx = n === 14 ? -.36 : row.entrance.x + 1.03, bz = c.front - .18;
  for (let i = 0; i < 2; i++) {
    box(i ? m.accent : m.navy, bx + i * .32, .40, bz, .27, .56, .29);
    box(m.enamel, bx + i * .32, .69, bz, .29, .035, .31);
    atlas(m.label, 4, bx + i * .32, .43, bz + .152, .14, .18);
    box(m.charcoal, bx + i * .32, .69, bz + .11, .12, .023, .028);
  }
  const benchX = n === 14 ? .78 : n === 12 ? .55 : n === 13 ? 1.10 : 1.14;
  bench(m, benchX, c.front - .33, .12, n === 14 ? 1.10 : 1.35);
  plant(m, right - .36, c.front - .38, .12, n === 14 ? .8 : 1);
  plant(m, left + .40, c.front - .40, .12, .75);
  workbench(m, ...c.desk);
  // Suspended ceiling battens stay attached to the original roof area.
  const ly = n === 11 ? 2.46 : n === 12 ? 2.76 : n === 13 ? 2.91 : 3.48;
  for (const lx of n === 14 ? [-.8, .8] : [-1.35, 1.35]) {
    const mount = n === 11 ? 2.5 + ((lx + 5.915) % 2.95) / 2.95 * .75 - .04
      : n === 12 ? 2.84 : n === 13 ? 2.3 + .75 * Math.sqrt(1 - (lx / 6) ** 2) - .04
      : 4.27 - Math.abs(c.back + 1.15 + 1.731) / 1.464 * .65 - .02;
    box(m.roof, lx, (ly + mount) / 2, c.back + 1.15, .04, mount - ly, .04);
    box(m.enamel, lx, ly - .095, c.back + 1.15, .72, .055, .20);
    box(m.butter, lx, ly - .125, c.back + 1.15, .60, .012, .13);
  }
  // A quality/safety board inside, and a small stacked pallet of raw material.
  plate(m, 9, c.x + .6, 1.34, c.back + .215, .46, .32);
  const palletX = n === 14 ? -.85 : n === 12 ? .28 : n === 13 ? -2.35 : -.75;
  const palletZ = n === 14 ? 1.66 : c.front - 1.0;
  for (const dx of [-.30, .30]) box(m.wood, palletX + dx, .18, palletZ, .10, .12, .60);
  for (const dz of [-.23, 0, .23]) box(m.wood, palletX, .265, palletZ + dz, .80, .05, .15);
  for (const dx of [-.22, 0, .22]) box(n === 12 || n === 14 ? m.clay : m.steel, palletX + dx, .36, palletZ, .18, .14, .40);
}

export default async function makeFactory(row, n) {
  const c = CONFIG[n];
  if (!c) throw new Error('Unknown bld024 factory');
  const { m, materials } = palette(n);
  shell(m, c, n);
  roofs(m, c, n, row.h);
  rearWindows(m, c);
  entrance(m, row, c, n);
  signboard(m, c, n);
  if (n === 11 || n === 12) twinTanks(m, n);
  if (n === 11) smelter(m);
  if (n === 12) rack(m, 2.5234, .568, true);
  if (n === 13) { rack(m, -4.464, -.01); rollerTable(m, 4.092, .269); extruder(m); }
  if (n === 14) wirePlant(m);
  utilities(m, c, row, n);
  safetyDetails(m, c, row, n);
  // The comparison render showed excessive darkening inside the open factories
  // with the default .55 bake, especially where tank bands and roof fins meet.
  return { materials, textures: await textures(), bake: { strength: .15 } };
}

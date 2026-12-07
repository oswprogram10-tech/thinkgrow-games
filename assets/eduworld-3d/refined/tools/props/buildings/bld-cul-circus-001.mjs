// The original twelve-panel big top, two-stage pointed roof, front gabled
// vestibule, small right-hand carousel and rear ticket kiosk are retained.
import { allParts, box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, paintTexture, concreteTexture, woodTexture,
  glassTexture, drawing,
} from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
// glTF colour factors are linear; the shared palette is specified in sRGB.
const rgba = (c, k = 1) => [...c.map((v) => {
  const s = v / 255;
  return (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4) * k;
}), 1];
const hex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const ROSE = mix(P.clay, P.blush, 0.82);
const INK = mix(P.navy, P.teal, 0.15);
const M = {
  canvas: 0, rose: 1, paving: 2, wood: 3, glass: 4, signs: 5, rooms: 6,
  navy: 7, cream: 8, brass: 9, butter: 10, mint: 11, sky: 12,
  charcoal: 13, steel: 14, leaf: 15, clay: 16, soil: 17, lilac: 18,
};
const TAU = Math.PI * 2;
const TENT = { x: -0.82, z: -0.20 };

function mesh(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices,
    box: {
      min: [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k))),
    } };
  allParts().push(part);
  return part;
}

// A curved canvas panel, rather than a high-resolution cone or sphere.
// Each profile is [height, radius]; stripes remain continuous through the roof.
function stripedProfile(x, z, profile, panels = 12, subdivisions = 2) {
  for (let s = 0; s < panels; s++) {
    const pos = [], nor = [], uv = [], ind = [], cols = subdivisions + 1;
    for (let j = 0; j < profile.length; j++) {
      const [y, r] = profile[j];
      const lo = profile[Math.max(0, j - 1)], hi = profile[Math.min(profile.length - 1, j + 1)];
      const slope = (hi[1] - lo[1]) / Math.max(0.001, hi[0] - lo[0]);
      const l = Math.hypot(1, slope);
      for (let i = 0; i <= subdivisions; i++) {
        const a = (s + i / subdivisions) / panels * TAU;
        pos.push(x + Math.cos(a) * r, y, z + Math.sin(a) * r);
        nor.push(Math.cos(a) / l, -slope / l, Math.sin(a) / l);
        uv.push(i / subdivisions, y * 0.6);
      }
    }
    for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < subdivisions; i++) {
      const k = j * cols + i;
      ind.push(k, k + cols + 1, k + 1, k, k + cols, k + cols + 1);
    }
    mesh(s % 2 ? M.canvas : M.rose, pos, nor, uv, ind);
  }
}

function scallops(x, z, radius, top, drop, count = 12) {
  for (let s = 0; s < count; s++) {
    const pos = [], nor = [], uv = [], ind = [];
    for (let i = 0; i <= 4; i++) {
      const t = i / 4, a = (s + t) / count * TAU;
      const y = top - drop * (0.55 + 0.45 * Math.sin(t * Math.PI));
      for (const h of [y, top]) {
        pos.push(x + radius * Math.cos(a), h, z + radius * Math.sin(a));
        nor.push(Math.cos(a), 0, Math.sin(a)); uv.push(t, h);
      }
    }
    for (let i = 0; i < 4; i++) { const k = i * 2; ind.push(k, k + 3, k + 2, k, k + 1, k + 3); }
    mesh(s % 2 ? M.canvas : M.rose, pos, nor, uv, ind);
  }
}

function roofSeams(x, z, profile, width = 0.019, count = 12) {
  for (let s = 0; s < count; s++) for (let j = 0; j < profile.length - 1; j++) {
    const pos = [], nor = [], uv = [], a = s / count * TAU;
    const lo = profile[j], hi = profile[j + 1];
    const slope = (hi[1] - lo[1]) / (hi[0] - lo[0]), n = Math.hypot(1, slope);
    for (const [y, r] of [lo, hi]) for (const side of [-1, 1]) {
      const angle = a + side * width / (2 * r);
      pos.push(x + (r + 0.006) * Math.cos(angle), y, z + (r + 0.006) * Math.sin(angle));
      nor.push(Math.cos(angle) / n, -slope / n, Math.sin(angle) / n); uv.push(side, y);
    }
    mesh(M.canvas, pos, nor, uv, [0, 3, 1, 0, 2, 3]);
  }
}

function rod(mat, a, b, r = 0.022) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const p = cylinder(mat, 0, 0, 0, r, Math.hypot(dx, dy, dz), { seg: 6, res: 10, caps: false });
  transform(p, { rotZ: -Math.atan2(Math.hypot(dx, dz), dy) * 180 / Math.PI });
  transform(p, { rotY: -Math.atan2(dz, dx) * 180 / Math.PI, move: a.map((v, k) => (v + b[k]) / 2) });
  return p;
}

function atlas(mat, x, y, z, w, h, rect, facing = '+z', aw = 512, ah = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / ah : (u + n * rw) / aw);
  return p;
}
const sign = (x, y, z, w, h, rect, face = '+z') => atlas(M.signs, x, y, z, w, h, rect, face);
const scene = (x, y, z, w, h, cell, face = '+z') =>
  atlas(M.rooms, x, y, z, w, h, [cell % 2 * 128, Math.floor(cell / 2) * 128, 128, 128], face, 256, 256);

async function signTexture() {
  const cream = hex(P.ivory), navy = hex(INK), gold = hex(P.brass), rose = hex(ROSE), dark = hex(P.charcoal);
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" font-family="WenQuanYi Zen Hei">
    <rect width="512" height="256" fill="${cream}"/>
    <rect x="3" y="3" width="506" height="103" rx="16" fill="${navy}" stroke="${gold}" stroke-width="6"/>
    <path d="M23 47L28 33L33 47L48 48L36 57L40 72L28 63L16 72L20 57L8 48Z M479 47L484 33L489 47L504 48L492 57L496 72L484 63L472 72L476 57L464 48Z" fill="${gold}"/>
    <text x="256" y="45" text-anchor="middle" font-size="38" font-weight="bold" fill="${cream}">서커스 빅탑 텐트</text>
    <text x="256" y="86" text-anchor="middle" font-size="34" fill="${cream}">회전목마 파빌리온</text>
    <rect x="3" y="114" width="159" height="48" rx="6" fill="${rose}"/>
    <text x="82" y="147" font-size="30" text-anchor="middle" fill="${dark}">매표소</text>
    <rect x="171" y="114" width="118" height="48" rx="6" fill="${hex(P.mint)}"/>
    <text x="230" y="147" font-size="26" text-anchor="middle" fill="${navy}">공연중</text>
    <rect x="298" y="114" width="82" height="48" rx="5" fill="${navy}"/>
    <text x="339" y="147" font-size="25" text-anchor="middle" fill="${cream}">12-3</text>
    <rect x="389" y="114" width="120" height="48" rx="5" fill="${hex(P.butter)}"/>
    <text x="449" y="145" font-size="22" text-anchor="middle" fill="${navy}">회전목마</text>
    <rect x="3" y="169" width="159" height="84" rx="6" fill="${navy}" stroke="${gold}" stroke-width="3"/>
    <text x="82" y="195" font-size="22" text-anchor="middle" fill="${cream}">오늘의 공연</text>
    <text x="82" y="222" font-size="22" text-anchor="middle" fill="${hex(P.butter)}">14:00 · 16:00</text>
    <text x="82" y="245" font-size="18" text-anchor="middle" fill="${cream}">어서 오세요!</text>
    <rect x="171" y="169" width="118" height="84" rx="6" fill="${cream}" stroke="${rose}" stroke-width="4"/>
    <path d="M186 216L230 177L274 216Z" fill="${rose}"/><path d="M218 216L230 177L242 216Z" fill="${cream}"/>
    <rect x="187" y="216" width="86" height="21" fill="${hex(P.butter)}"/>
    <text x="230" y="250" font-size="15" text-anchor="middle" fill="${navy}">꿈빛 동네극장</text>
    <rect x="298" y="169" width="211" height="38" fill="${hex(P.mint)}"/>
    <text x="403" y="195" font-size="22" text-anchor="middle" fill="${dark}">종이 · 플라스틱</text>
    <rect x="298" y="214" width="211" height="39" fill="${hex(P.sky)}"/>
    <text x="403" y="241" font-size="21" text-anchor="middle" fill="${dark}">천천히 줄 서요</text>
  </svg>`, 512, 256);
}

async function roomTexture() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
  const oak = hex(WOODS.oak.base), walnut = hex(WOODS.walnut.base), rose = hex(ROSE);
  const reflection = `<path d="M5 49L50 4H65L5 64M78 123L123 78V96L96 123" stroke="${c.ivory}" stroke-width="6" opacity=".38"/>`;
  const tickets = `<rect width="128" height="128" fill="${c.sky}"/>
    <rect x="8" y="13" width="112" height="98" fill="${c.cream}"/>
    <path d="M11 49H117M11 84H117" stroke="${oak}" stroke-width="7"/>
    ${[18, 43, 68, 93].map((x, i) => `<rect x="${x}" y="22" width="17" height="24" rx="2" fill="${i % 2 ? c.mint : rose}"/><path d="M${x + 3} 29H${x + 14}M${x + 3} 36H${x + 14}" stroke="${c.ivory}" stroke-width="3"/>`).join('')}
    <rect x="23" y="62" width="32" height="20" rx="3" fill="${c.navy}"/><rect x="28" y="54" width="22" height="12" fill="${c.mint}"/>
    <rect x="73" y="65" width="30" height="17" fill="${c.butter}"/><path d="M88 66V80" stroke="${rose}" stroke-width="3"/>
    <rect x="8" y="101" width="112" height="19" fill="${oak}"/>${reflection}`;
  const dressing = `<rect width="128" height="128" fill="${c.cream}"/>
    <rect x="36" y="17" width="55" height="65" rx="22" fill="${c.brass}"/><rect x="42" y="23" width="43" height="53" rx="18" fill="${c.sky}"/>
    <path d="M13 91H115V104H13Z" fill="${oak}"/><path d="M22 104V122M104 104V122" stroke="${walnut}" stroke-width="6"/>
    <path d="M5 8H27V124H5ZM101 8H123V124H101Z" fill="${rose}"/><path d="M11 10V119M19 10V119M109 10V119M117 10V119" stroke="${c.blush}" stroke-width="4"/>
    <circle cx="38" cy="85" r="8" fill="${c.butter}"/><rect x="75" y="80" width="19" height="10" rx="3" fill="${c.mint}"/>${reflection}`;
  const stage = `<rect width="128" height="128" fill="${c.navy}"/>
    <path d="M0 0H37Q31 38 9 71V128H0ZM128 0H91Q97 38 119 71V128H128Z" fill="${rose}"/>
    <path d="M12 98H116V128H12Z" fill="${oak}"/><ellipse cx="64" cy="98" rx="40" ry="10" fill="${c.butter}"/>
    <path d="M64 17L70 34L88 34L73 46L79 64L64 53L49 64L55 46L40 34L58 34Z" fill="${c.brass}"/>
    <path d="M25 87H103M28 76H100" stroke="${c.lilac}" stroke-width="8"/>${reflection}`;
  const costumes = `<rect width="128" height="128" fill="${c.sky}"/>
    <path d="M13 22H115M19 22V116M109 22V116" stroke="${walnut}" stroke-width="6"/>
    ${[31, 64, 96].map((x, i) => `<path d="M${x} 26V38L${x - 13} 48H${x + 13}L${x} 38" fill="none" stroke="${c.brass}" stroke-width="3"/><path d="M${x - 10} 47L${x - 17} 76L${x - 8} 79L${x - 9} 103H${x + 9}L${x + 8} 79L${x + 17} 76L${x + 10} 47Z" fill="${[rose, c.butter, c.mint][i]}"/><circle cx="${x}" cy="67" r="3" fill="${c.ivory}"/>`).join('')}
    <rect x="12" y="115" width="104" height="9" fill="${oak}"/>${reflection}`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><svg width="128" height="128">${tickets}</svg><svg x="128" width="128" height="128">${dressing}</svg><svg y="128" width="128" height="128">${stage}</svg><svg x="128" y="128" width="128" height="128">${costumes}</svg></svg>`, 256, 256);
}

function frontWindow(x, y, z, w, h, cell) {
  box(M.navy, x, y, z - 0.015, w + 0.12, h + 0.12, 0.075);
  decal(M.glass, x, y, z + 0.024, w, h, '+z');
  scene(x, y - h * 0.055, z + 0.027, w * 0.90, h * 0.80, cell);
  for (const s of [-1, 1]) {
    box(M.cream, x + s * (w / 2 + 0.015), y, z + 0.044, 0.055, h + 0.10, 0.035);
    box(M.cream, x, y + s * (h / 2 + 0.015), z + 0.044, w + 0.10, 0.055, 0.035);
  }
  box(M.cream, x, y, z + 0.050, 0.032, h, 0.035);
  box(M.wood, x, y - h / 2 - 0.075, z + 0.038, w + 0.19, 0.075, 0.21);
}

function tentWindow(theta, y, cell) {
  const start = allParts().length;
  frontWindow(0, 0, 0, 0.58, 0.65, cell);
  // Rolled canvas window flap and two small tie straps.
  cylinder(M.canvas, 0, 0.43, 0.035, 0.048, 0.76, { axis: 'x', seg: 8, res: 10 });
  for (const x of [-0.23, 0.23]) box(M.brass, x, 0.43, 0.081, 0.026, 0.09, 0.026);
  const a = theta * Math.PI / 180;
  for (const p of allParts().slice(start)) transform(p, { rotY: theta,
    move: [TENT.x + 1.515 * Math.sin(a), y, TENT.z + 1.515 * Math.cos(a)] });
}

function tent() {
  const { x, z } = TENT;
  cylinder(M.navy, x, 0.44, z, 1.55, 0.28, { seg: 24, res: 10 });
  cylinder(M.brass, x, 0.585, z, 1.555, 0.045, { seg: 24, res: 10 });
  stripedProfile(x, z, [[0.59, 1.51], [1.20, 1.525], [1.92, 1.525], [2.59, 1.52]]);
  cylinder(M.navy, x, 2.665, z, 1.59, 0.17, { seg: 24, res: 10 });
  cylinder(M.brass, x, 2.77, z, 1.59, 0.045, { seg: 24, res: 10 });
  stripedProfile(x, z, [[2.79, 1.55], [3.04, 1.33], [3.49, 0.99], [3.97, 0.66]]);
  roofSeams(x, z, [[2.79, 1.55], [3.04, 1.33], [3.49, 0.99], [3.97, 0.66]]);
  scallops(x, z, 1.595, 2.65, 0.22);
  cylinder(M.brass, x, 4.045, z, 0.72, 0.15, { seg: 24, res: 10 });
  stripedProfile(x, z, [[4.12, 0.665], [4.47, 0.43], [4.96, 0.055]]);
  roofSeams(x, z, [[4.12, 0.665], [4.47, 0.43], [4.93, 0.073]], 0.014);
  cylinder(M.brass, x, 5.44, z, 0.055, 0.96, { seg: 8, res: 10 });
  // A substantial swallowtail pennant is attached along the mast.
  const flag = [[0, 0], [0.73, -0.035], [0.59, -0.19], [0.73, -0.36], [0, -0.32]];
  for (const side of [-1, 1]) {
    mesh(M.rose, flag.flatMap(([px, py]) => [x + 0.048 + px, 5.76 + py, z + side * 0.012]),
      flag.flatMap(() => [0, 0, side]), flag.flatMap(([px, py]) => [px, -py]),
      side > 0 ? [0, 4, 1, 1, 4, 3, 1, 3, 2] : [0, 1, 4, 1, 3, 4, 1, 2, 3]);
  }
  // Narrow piping and brass ties make the fabric panels read at street distance.
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU, cs = Math.cos(a), sn = Math.sin(a);
    rod(M.cream, [x + 1.531 * cs, 0.63, z + 1.531 * sn], [x + 1.531 * cs, 2.57, z + 1.531 * sn], 0.014);
    box(M.brass, x + 1.555 * cs, 0.68, z + 1.555 * sn, 0.058, 0.085, 0.058);
    const bulb = cylinder(M.butter, 0, 0, 0, 0.049, 0.045, { axis: 'z', seg: 8, res: 10 });
    transform(bulb, { rotY: 90 - i * 30, move: [x + 1.613 * cs, 2.65, z + 1.613 * sn] });
  }
  tentWindow(180, 1.65, 1);
  tentWindow(270, 1.65, 3);
  // Real cord supports the little festival flags below the scalloped valance.
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU, b = (i + 1) / 12 * TAU, mid = (a + b) / 2;
    const left = [x + 1.60 * Math.cos(a), 2.43, z + 1.60 * Math.sin(a)];
    const right = [x + 1.60 * Math.cos(b), 2.43, z + 1.60 * Math.sin(b)];
    rod(M.brass, left, right, 0.008);
    const at = (t) => left.map((v, k) => v + (right[k] - v) * t);
    const points = [at(0.23), [x + 1.55 * Math.cos(mid), 2.22, z + 1.55 * Math.sin(mid)], at(0.77)];
    const n = [Math.cos(mid), 0, Math.sin(mid)];
    mesh([M.butter, M.mint, M.sky, M.rose][i % 4], [...points.flat(), ...points.flat()],
      [...points.flatMap(() => n), ...points.flatMap(() => n.map((v) => -v))],
      [0, 0, 0.5, 1, 1, 0, 0, 0, 0.5, 1, 1, 0], [0, 1, 2, 3, 5, 4]);
  }
}

function entrance(row) {
  const front = row.entrance.z;
  // The original gabled annex now meets the catalog's x=0 entrance.
  // Its rear is embedded in the tent, giving a continuous enclosed vestibule.
  box(M.rose, 0, 1.29, 1.54, 1.35, 1.98, 1.64, { uv: 0.9, res: 0.70 });
  box(M.navy, 0, 0.38, 1.55, 1.43, 0.16, 1.68);
  prism(M.navy, M.canvas, 0, 2.31, 1.53, 1.56, 1.74, 0.48,
    { ridge: 'z', slab: 0.065, res: 1.0, uv: 0.8 });
  for (const x of [-0.76, 0.76]) box(M.brass, x, 2.30, 1.53, 0.055, 0.06, 1.75);
  box(M.brass, 0, 2.805, 1.53, 0.065, 0.055, 1.77);
  // Shallow approach steps tuck into the footprint edge.
  box(M.paving, 0, 0.205, front - 0.21, 1.20, 0.09, 0.42);
  box(M.wood, 0, 0.285, front - 0.18, 1.08, 0.07, 0.36);
  box(M.charcoal, 0, 1.29, front - 0.045, 1.02, 1.98, 0.055);
  for (const s of [-1, 1]) {
    const x = s * 0.23;
    decal(M.glass, x, 1.43, front - 0.014, 0.40, 1.43, '+z');
    scene(x, 1.44, front - 0.012, 0.355, 1.29, 2);
    box(M.rose, x, 0.53, front - 0.025, 0.43, 0.40, 0.045);
    box(M.cream, s * 0.49, 1.29, front - 0.035, 0.075, 2.02, 0.065);
    box(M.cream, x, 2.24, front - 0.027, 0.47, 0.075, 0.05);
    box(M.brass, x, 1.15, front - 0.005, 0.28, 0.035, 0.010);
  }
  box(M.cream, 0, 1.29, front - 0.025, 0.045, 1.96, 0.045);
  roundedBox(M.brass, 0, 2.59, front - 0.078, 2.22, 0.60, 0.10, 0.035, { seg: 1, res: 10 });
  sign(0, 2.59, front - 0.024, 2.14, 0.525, [0, 0, 512, 109]);
  sign(0, 1.88, front - 0.006, 0.29, 0.12, [171, 114, 118, 48]);
  sign(0.605, 1.91, front - 0.025, 0.19, 0.11, [298, 114, 82, 48]);
  box(M.navy, -0.61, 2.06, front - 0.076, 0.145, 0.23, 0.11);
  box(M.butter, -0.61, 2.06, front - 0.013, 0.093, 0.14, 0.016);
  // A side window shows backstage costumes, below a small striped awning.
  const start = allParts().length;
  frontWindow(0, 0, 0, 0.66, 0.68, 3);
  for (const p of allParts().slice(start)) transform(p, { rotY: -90, move: [-0.685, 1.40, 1.63] });
  for (let i = 0; i < 5; i++) {
    const z = 1.27 + i * 0.18;
    const p = box(i % 2 ? M.canvas : M.rose, -0.80, 1.89, z, 0.32, 0.055, 0.18);
    transform(p, { rotZ: 10, about: [-0.80, 1.89, z] });
  }
}

// Ear clipping lets a single economical extruded silhouette retain a pony's
// muzzle, pointed ear, curved back, raised foreleg and tail.
function polygonTriangles(poly) {
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const area = poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  const order = poly.map((_, i) => i); if (area < 0) order.reverse();
  const out = [];
  while (order.length > 3) {
    let clipped = false;
    for (let i = 0; i < order.length; i++) {
      const a = order[(i + order.length - 1) % order.length], b = order[i], c = order[(i + 1) % order.length];
      if (cross(poly[a], poly[b], poly[c]) <= 0.000001) continue;
      if (order.some((v) => v !== a && v !== b && v !== c &&
        cross(poly[a], poly[b], poly[v]) >= 0 && cross(poly[b], poly[c], poly[v]) >= 0 && cross(poly[c], poly[a], poly[v]) >= 0)) continue;
      out.push(a, b, c); order.splice(i, 1); clipped = true; break;
    }
    if (!clipped) throw new Error('Circus pony silhouette could not be triangulated');
  }
  return [...out, ...order];
}

function pony(x, y, z, rotation, mat, saddle) {
  const start = allParts().length;
  const poly = [[-0.30, 0.16], [-0.37, 0.02], [-0.32, -0.04], [-0.24, 0.06],
    [-0.19, -0.03], [-0.17, -0.28], [-0.09, -0.28], [-0.04, -0.04],
    [0.10, -0.04], [0.18, -0.22], [0.28, -0.17], [0.21, 0.03],
    [0.23, 0.16], [0.36, 0.21], [0.36, 0.31], [0.27, 0.36],
    [0.24, 0.48], [0.16, 0.46], [0.14, 0.32], [0.07, 0.21], [-0.20, 0.22]]
    .map(([a, b]) => [a * 0.72, b * 0.72]);
  const tri = polygonTriangles(poly), pos = [], nor = [], uv = [], ind = [];
  for (const side of [-1, 1]) {
    const base = pos.length / 3;
    for (const [px, py] of poly) { pos.push(px, py, side * 0.067); nor.push(0, 0, side); uv.push(px + 0.5, py + 0.5); }
    for (let i = 0; i < tri.length; i += 3) ind.push(...(side > 0 ? [tri[i], tri[i + 1], tri[i + 2]] : [tri[i], tri[i + 2], tri[i + 1]]).map((n) => n + base));
  }
  const orientation = poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), base = pos.length / 3;
    for (const [p, depth] of [[a, -0.067], [b, -0.067], [b, 0.067], [a, 0.067]]) {
      pos.push(p[0], p[1], depth); nor.push((b[1] - a[1]) / l * orientation, (a[0] - b[0]) / l * orientation, 0); uv.push(p[0] + 0.5, p[1] + 0.5);
    }
    ind.push(...(orientation > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map((n) => base + n));
  }
  mesh(mat, pos, nor, uv, ind);
  roundedBox(saddle, -0.025, 0.159, 0, 0.20, 0.075, 0.17, 0.02, { seg: 1, res: 10 });
  for (const side of [-1, 1]) {
    box(M.brass, -0.025, 0.06, side * 0.073, 0.032, 0.15, 0.022);
    box(M.charcoal, 0.205, 0.218, side * 0.071, 0.023, 0.023, 0.012);
    box(saddle, 0.17, 0.156, side * 0.072, 0.038, 0.13, 0.012);
  }
  for (const p of allParts().slice(start)) transform(p, { rotY: rotation, move: [x, y, z] });
}

function carousel() {
  const x = 1.56, z = 0.35;
  cylinder(M.navy, x, 0.39, z, 0.80, 0.18, { seg: 16, res: 10 });
  cylinder(M.brass, x, 0.49, z, 0.805, 0.04, { seg: 16, res: 10 });
  cylinder(M.wood, x, 0.555, z, 0.755, 0.09, { seg: 16, res: 10, uv: 0.65 });
  cylinder(M.brass, x, 1.29, z, 0.12, 1.40, { seg: 10, res: 10 });
  for (const y of [0.64, 1.91]) cylinder(M.cream, x, y, z, 0.17, 0.09, { seg: 10, res: 10 });
  for (const a of [0, 90, 180, 270]) {
    const px = x + 0.68 * Math.cos(a * Math.PI / 180), pz = z + 0.68 * Math.sin(a * Math.PI / 180);
    cylinder(M.brass, px, 1.30, pz, 0.029, 1.43, { seg: 6, res: 10 });
    for (const y of [0.64, 1.92]) cylinder(M.navy, px, y, pz, 0.055, 0.08, { seg: 6, res: 10 });
  }
  for (const [i, degrees] of [65, 185, 305].entries()) {
    const a = degrees * Math.PI / 180, px = x + 0.46 * Math.cos(a), pz = z + 0.46 * Math.sin(a);
    cylinder(M.brass, px, 1.30, pz, 0.018, 1.43, { seg: 6, res: 10 });
    pony(px, 1.12 + [0.04, -0.06, 0][i], pz, -degrees - 90, [M.cream, M.sky, M.lilac][i], [M.rose, M.navy, M.mint][i]);
  }
  cylinder(M.navy, x, 2.045, z, 0.82, 0.13, { seg: 20, res: 10 });
  scallops(x, z, 0.823, 2.08, 0.17, 10);
  cylinder(M.brass, x, 2.14, z, 0.825, 0.04, { seg: 20, res: 10 });
  stripedProfile(x, z, [[2.16, 0.80], [2.40, 0.46], [2.76, 0.055]], 10);
  cylinder(M.brass, x, 2.86, z, 0.044, 0.24, { seg: 8, res: 10 });
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * TAU;
    box(M.butter, x + 0.835 * Math.cos(a), 2.04, z + 0.835 * Math.sin(a), 0.055, 0.055, 0.055);
  }
  box(M.paving, x, 0.38, z + 0.90, 0.66, 0.16, 0.30);
  box(M.brass, x, 0.47, z + 0.80, 0.58, 0.06, 0.22);
}

function ticketKiosk() {
  const x = 1.56, z = -1.35;
  box(M.navy, x, 0.96, z, 0.80, 1.32, 0.80, { uv: 0.70 });
  box(M.brass, x, 0.36, z, 0.84, 0.12, 0.84);
  for (const s of [-1, 1]) box(M.sky, x + s * 0.365, 0.98, z + 0.40, 0.055, 1.18, 0.035);
  frontWindow(x, 1.14, z + 0.414, 0.58, 0.51, 0);
  box(M.brass, x, 1.70, z, 0.96, 0.16, 0.96);
  sign(x, 1.655, z + 0.489, 0.66, 0.20, [3, 114, 159, 48]);
  sign(x, 1.20, z - 0.409, 0.47, 0.49, [171, 169, 118, 84], '-z');
  box(M.sky, x, 0.64, z - 0.411, 0.59, 0.052, 0.025);
  // Vent and gutter belong to the permanent ticket kiosk, not the canvas roof.
  cylinder(M.steel, x + 0.13, 1.88, z - 0.12, 0.085, 0.22, { seg: 8, res: 10 });
  cylinder(M.navy, x + 0.13, 2.01, z - 0.12, 0.13, 0.045, { seg: 8, res: 10 });
  box(M.navy, x, 1.78, z - 0.47, 0.94, 0.06, 0.06);
  cylinder(M.steel, x + 0.43, 1.04, z - 0.44, 0.024, 1.42, { seg: 6, res: 10 });
  for (const y of [0.55, 1.38]) box(M.brass, x + 0.43, y, z - 0.44, 0.07, 0.035, 0.07);
  box(M.steel, x + 0.43, 0.34, z - 0.49, 0.05, 0.06, 0.15);
  // Compact outdoor AC with a real pad, grille and connected service conduit.
  box(M.paving, 2.20, 0.36, -1.29, 0.52, 0.12, 0.73);
  roundedBox(M.cream, 2.18, 0.69, -1.29, 0.42, 0.54, 0.66, 0.035, { seg: 1, res: 10 });
  cylinder(M.charcoal, 2.401, 0.71, -1.28, 0.18, 0.025, { axis: 'x', seg: 12, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.steel, 2.423, 0.71 + i * 0.057, -1.28, 0.017, 0.018, 0.29 - Math.abs(i) * 0.028);
  box(M.cream, 1.993, 0.96, -1.51, 0.055, 0.59, 0.055);
}

function leaf(mat, base, tip, width, angle) {
  const center = base.map((v, k) => v + (tip[k] - v) * 0.53);
  const side = [-Math.sin(angle) * width / 2, 0, Math.cos(angle) * width / 2];
  const front = [base, center.map((v, k) => v + side[k]), tip,
    center.map((v, k) => v - side[k]),
    [center[0] + Math.cos(angle) * 0.024, center[1], center[2] + Math.sin(angle) * 0.024]];
  const a = front[1].map((v, k) => v - base[k]), b = tip.map((v, k) => v - base[k]);
  const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const n = cross.map((v) => v / Math.hypot(...cross));
  const indices = [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4];
  const back = [];
  for (let i = 0; i < indices.length; i += 3) back.push(indices[i] + 5, indices[i + 2] + 5, indices[i + 1] + 5);
  mesh(mat, [...front.flat(), ...front.flat()], [...front.flatMap(() => n), ...front.flatMap(() => n.map((v) => -v))],
    [0.5, 1, 0, 0.5, 0.5, 0, 1, 0.5, 0.5, 0.5, 0.5, 1, 0, 0.5, 0.5, 0, 1, 0.5, 0.5, 0.5], [...indices, ...back]);
}

function planter(x, z, size = 0.18) {
  cylinder(M.clay, x, 0.30 + size * 0.70, z, size, size * 1.40, { seg: 8, res: 10 });
  cylinder(M.brass, x, 0.30 + size * 1.32, z, size * 1.06, 0.045, { seg: 8, res: 10 });
  cylinder(M.soil, x, 0.30 + size * 1.43, z, size * 0.87, 0.025, { seg: 8, res: 10 });
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU, y = 0.30 + size * 1.40;
    rod(M.leaf, [x, y, z], [x + Math.cos(a) * size * 0.65, y + size * 1.50, z + Math.sin(a) * size * 0.65], 0.025);
    leaf(i % 2 ? M.leaf : M.mint, [x + Math.cos(a) * size * 0.20, y + size * 0.35, z + Math.sin(a) * size * 0.20],
      [x + Math.cos(a) * size * 1.05, y + size * 2.05, z + Math.sin(a) * size * 1.05], size * 0.85, a);
  }
}

function street() {
  // A proper four-foot slatted bench occupies the original open left apron.
  for (const x of [-2.27, -1.59]) for (const z of [1.76, 2.07]) box(M.navy, x, 0.47, z, 0.065, 0.34, 0.065);
  for (const z of [1.72, 1.83, 1.94, 2.05]) box(M.wood, -1.93, 0.665, z, 1.02, 0.065, 0.09);
  for (const x of [-2.27, -1.59]) box(M.navy, x, 0.78, 1.70, 0.055, 0.90, 0.055);
  for (const y of [0.90, 1.07]) box(M.wood, -1.93, y, 1.70, 1.02, 0.115, 0.055);
  planter(-2.34, 1.13, 0.18);
  planter(1.04, 2.04, 0.17);
  // A readable show-times board, with two pairs of splayed, grounded feet.
  const bx = -1.05, bz = 2.08;
  box(M.wood, bx, 0.93, bz, 0.56, 0.73, 0.065);
  sign(bx, 0.93, bz + 0.037, 0.49, 0.66, [3, 169, 159, 84]);
  for (const x of [bx - 0.22, bx + 0.22]) {
    rod(M.wood, [x, 0.30, bz - 0.18], [x, 1.27, bz], 0.025);
    rod(M.wood, [x, 0.30, bz + 0.18], [x, 1.27, bz], 0.025);
  }
  for (const [x, mat] of [[1.56, M.mint], [2.08, M.sky]]) {
    roundedBox(mat, x, 0.60, -2.09, 0.39, 0.60, 0.38, 0.025, { seg: 1, res: 10 });
    box(M.navy, x, 0.92, -2.09, 0.43, 0.065, 0.42);
    box(M.charcoal, x, 0.93, -2.09, 0.23, 0.025, 0.11);
    sign(x, 0.61, -2.285, 0.30, 0.11, [298, 169, 211, 38], '-z');
  }
}

export default async function make(row) {
  roundedBox(M.paving, 0, 0.10, 0, row.w, 0.20, row.d, 0.04, { seg: 1, res: 10, uv: 1.10 });
  box(M.paving, 0, 0.25, 0, row.w - 0.26, 0.10, row.d - 0.26, { uv: 1.10 });
  tent();
  entrance(row);
  carousel();
  ticketKiosk();
  street();
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Circus exceeds 10,000 points: ${points}`);
  return {
    materials: [
      { name: 'Ivory canvas with subtle painted weave', texture: 0 },
      { name: 'Dusty coral canvas', texture: 0, color: rgba(ROSE) },
      { name: 'Warm jointed fairground paving', texture: 1 },
      { name: 'Oak counters, steps and bench slats', texture: 2 },
      { name: 'Opaque reflected sky glass', texture: 3 },
      { name: 'Korean circus marquee and neighbourhood signs', texture: 4 },
      { name: 'Tickets, dressing room, stage and costumes behind glass', texture: 5 },
      { name: 'Muted blue painted trims', color: rgba(INK) },
      { name: 'Warm ivory frames and carousel pony', color: rgba(P.ivory) },
      { name: 'Matte brass piping and fittings', color: rgba(P.brass) },
      { name: 'Warm marquee bulbs', color: rgba(P.butter) },
      { name: 'Mint fairground paint', color: rgba(P.mint) },
      { name: 'Sky blue fairground paint', color: rgba(P.sky) },
      { name: 'Recesses and fan grille', color: rgba(P.charcoal, 0.82) },
      { name: 'Galvanized service equipment', color: rgba(P.steel) },
      { name: 'Sage planter leaves', color: rgba(P.sage, 0.78) },
      { name: 'Terracotta flowerpots', color: rgba(P.clay) },
      { name: 'Planter soil', color: rgba(WOODS.walnut.base, 0.48) },
      { name: 'Lilac carousel pony', color: rgba(P.lilac) },
    ],
    textures: [
      await paintTexture(P.ivory, { seed: 31091, chips: 1, size: 256 }),
      await concreteTexture(mix(P.sand, P.ivory, 0.45), { joint: 0.55, seed: 121091, size: 128 }),
      await woodTexture('oak', { seed: 3091, size: 128 }),
      await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128, seed: 111091 }),
      await signTexture(),
      await roomTexture(),
    ],
    bake: { rays: 48, far: 1.0, strength: 0.38 },
  };
}

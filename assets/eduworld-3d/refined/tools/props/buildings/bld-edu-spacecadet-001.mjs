// 우주비행사 아카데미 & 무중력 훈련원: retain the original two-storey block,
// navy flat roof / peach belt, rooftop capsule and gyro, cyan training drum and
// yellow courtyard simulator. The glass entrance meets the catalog doorway.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, brickTexture, concreteTexture,
  glassTexture, labelTexture, drawing,
} from '../../style.mjs';

const ink = (c) => `rgb(${c.join(',')})`;
const rgb = (c) => [...c.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const soft = { seg: 1, res: 8 };
const tube = { seg: 10, res: 8 };

function bounds(positions) {
  return {
    min: [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k))),
  };
}

// A small surface of revolution, used for the capsule's recognizable soft crown.
function lathe(material, cx, cy, cz, profile, seg = 16) {
  const positions = [], normals = [], uvs = [], indices = [];
  profile.forEach(([r, h], j) => {
    const p = profile[Math.max(0, j - 1)], q = profile[Math.min(profile.length - 1, j + 1)];
    const dr = q[0] - p[0], dh = q[1] - p[1], len = Math.hypot(dr, dh) || 1;
    for (let k = 0; k <= seg; k++) {
      const a = k * Math.PI * 2 / seg, c = Math.cos(a), s = Math.sin(a);
      positions.push(cx + r * c, cy + h, cz + r * s);
      normals.push(dh * c / len, -dr / len, dh * s / len);
      uvs.push(k / seg, h);
    }
  });
  for (let j = 0; j < profile.length - 1; j++) for (let k = 0; k < seg; k++) {
    const a = j * (seg + 1) + k, b = a + seg + 1;
    indices.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

function ring(material, cx, cy, cz, radius, thickness, seg = 20) {
  const positions = [], normals = [], uvs = [], indices = [], sides = 6;
  for (let j = 0; j <= sides; j++) for (let k = 0; k <= seg; k++) {
    const a = k * Math.PI * 2 / seg, b = j * Math.PI * 2 / sides;
    const c = Math.cos(a), s = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    positions.push(cx + (radius + thickness * cb) * c, cy + (radius + thickness * cb) * s, cz + thickness * sb);
    normals.push(c * cb, s * cb, sb);
    uvs.push(k / seg, j / sides);
  }
  for (let j = 0; j < sides; j++) for (let k = 0; k < seg; k++) {
    const a = j * (seg + 1) + k, b = a + seg + 1;
    indices.push(a, a + 1, b + 1, a, b + 1, b);
  }
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

function picture(material, x, y, z, w, h, crop, facing = '+z') {
  const part = decal(material, x, y, z, w, h, facing);
  const [u, v, cw, ch] = crop.map((n) => n / 256);
  part.uvs = [u, v + ch, u + cw, v + ch, u + cw, v, u, v];
  return part;
}

// Mitered surround: twelve quads instead of four overlapping six-sided bars.
function windowFrame(material, w, h) {
  const positions = [], normals = [], uvs = [], indices = [];
  const outer = [[-w / 2 - 0.0275, -h / 2 - 0.0275], [w / 2 + 0.0275, -h / 2 - 0.0275],
    [w / 2 + 0.0275, h / 2 + 0.0275], [-w / 2 - 0.0275, h / 2 + 0.0275]];
  const inner = [[-w / 2 + 0.0275, -h / 2 + 0.0275], [w / 2 - 0.0275, -h / 2 + 0.0275],
    [w / 2 - 0.0275, h / 2 - 0.0275], [-w / 2 + 0.0275, h / 2 - 0.0275]];
  const quad = (pts, normal) => {
    const start = positions.length / 3;
    for (const p of pts) { positions.push(...p); normals.push(...normal); uvs.push(p[0], p[1]); }
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  };
  const at = (p, z) => [...p, z];
  const outNormals = [[0, -1, 0], [1, 0, 0], [0, 1, 0], [-1, 0, 0]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, a = outer[i], b = outer[j], c = inner[j], d = inner[i];
    quad([at(a, 0.1275), at(b, 0.1275), at(c, 0.1275), at(d, 0.1275)], [0, 0, 1]);
    quad([at(a, 0.0525), at(b, 0.0525), at(b, 0.1275), at(a, 0.1275)], outNormals[i]);
    quad([at(d, 0.1275), at(c, 0.1275), at(c, 0.0525), at(d, 0.0525)], outNormals[i].map((n) => -n));
  }
  allParts().push({ material, positions, normals, uvs, indices, box: bounds(positions) });
}

// Preserve texture seams and hard normals while removing duplicate cap centres.
function compactParts() {
  for (const part of allParts()) {
    const positions = [], normals = [], uvs = [], remap = [], seen = new Map();
    for (let i = 0; i < part.positions.length / 3; i++) {
      const p = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3);
      const uv = part.uvs.slice(i * 2, i * 2 + 2);
      const key = [...p, ...n, ...uv].map((v) => Math.round(v * 1e7)).join(',');
      let index = seen.get(key);
      if (index === undefined) {
        index = positions.length / 3;
        seen.set(key, index);
        positions.push(...p); normals.push(...n); uvs.push(...uv);
      }
      remap.push(index);
    }
    part.positions = positions; part.normals = normals; part.uvs = uvs;
    part.indices = part.indices.map((i) => remap[i]);
  }
}

function detailDrawing() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, ink(v)]));
  const text = (x, y, size, value, fill = c.navy) => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" text-anchor="middle" fill="${fill}">${value}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${c.ivory}"/>
    <g>
      <rect width="128" height="128" fill="${c.sky}"/>
      <rect x="5" y="14" width="118" height="99" fill="${c.cream}"/>
      <rect x="10" y="25" width="25" height="72" rx="2" fill="${c.sand}"/>
      <path d="M13 48H33M13 71H33M13 94H33" stroke="${c.ivory}" stroke-width="4"/>
      <rect x="14" y="34" width="14" height="11" fill="${c.lilac}"/>
      <rect x="15" y="56" width="15" height="12" fill="${c.mint}"/>
      <path d="M53 47L41 78M90 47L103 77" stroke="${c.ivory}" stroke-width="15"/>
      <path d="M63 81L60 111M82 81L85 111" stroke="${c.ivory}" stroke-width="15"/>
      <rect x="54" y="43" width="37" height="44" rx="12" fill="${c.white}"/>
      <circle cx="73" cy="30" r="20" fill="${c.ivory}"/>
      <rect x="58" y="20" width="30" height="20" rx="9" fill="${c.navy}"/>
      <path d="M62 24H80" stroke="${c.sky}" stroke-width="3"/>
      <rect x="62" y="53" width="21" height="16" rx="3" fill="${c.teal}"/>
      <path d="M58 76H88M58 92H66M78 92H87" stroke="${c.peach}" stroke-width="5"/>
      <path d="M10 115H118" stroke="${c.navy}" stroke-width="7"/>
      <rect x="2" y="3" width="7" height="120" fill="${c.ivory}"/>
      <path d="M8 6L119 51M17 6L123 42" stroke="${c.white}" opacity=".45" stroke-width="3"/>
    </g>
    <g transform="translate(128 0)">
      <rect width="128" height="128" fill="${c.sky}"/>
      <rect x="3" y="13" width="122" height="90" fill="${c.cream}"/>
      <rect x="10" y="22" width="108" height="50" rx="3" fill="${c.navy}"/>
      <circle cx="64" cy="46" r="18" fill="${c.teal}"/>
      <ellipse cx="64" cy="46" rx="35" ry="10" fill="none" stroke="${c.butter}" stroke-width="3" transform="rotate(-18 64 46)"/>
      <path d="M20 35H32M20 43H28M94 53H108M94 61H104" stroke="${c.sky}" stroke-width="3"/>
      <path d="M12 87H116" stroke="${ink(WOODS.oak.base)}" stroke-width="9"/>
      <path d="M18 92V120M111 92V120" stroke="${c.navy}" stroke-width="5"/>
      <rect x="18" y="70" width="28" height="15" rx="2" fill="${c.navy}"/>
      <rect x="22" y="73" width="20" height="9" fill="${c.mint}"/>
      <rect x="83" y="70" width="28" height="15" rx="2" fill="${c.navy}"/>
      <rect x="87" y="73" width="20" height="9" fill="${c.sky}"/>
      <rect x="50" y="94" width="28" height="18" rx="6" fill="${c.lilac}"/>
      <path d="M55 108V124M73 108V124" stroke="${c.navy}" stroke-width="4"/>
      <rect x="115" y="4" width="9" height="120" fill="${c.ivory}"/>
      <path d="M4 9L119 51" stroke="${c.white}" opacity=".45" stroke-width="4"/>
    </g>
    <rect x="1" y="129" width="126" height="38" rx="4" fill="${c.navy}"/>
    ${text(64, 154, 17, '무중력 훈련실', c.ivory)}
    <rect x="129" y="129" width="126" height="38" rx="4" fill="${c.butter}"/>
    ${text(192, 154, 17, '우주 탐험 수업')}
    <rect x="1" y="169" width="62" height="38" rx="4" fill="${c.navy}"/>
    ${text(32, 195, 20, '12-3', c.ivory)}
    <rect x="65" y="169" width="62" height="38" rx="4" fill="${c.mint}"/>
    ${text(96, 195, 17, '수업중')}
    <rect x="129" y="169" width="126" height="38" rx="4" fill="${c.ivory}"/>
    ${text(192, 194, 19, '우주복 전시')}
    <rect x="1" y="209" width="126" height="46" rx="5" fill="${c.navy}"/>
    <ellipse cx="64" cy="232" rx="44" ry="13" fill="none" stroke="${c.sky}" stroke-width="3" transform="rotate(-12 64 232)"/>
    <path d="M64 215L69 226L81 227L72 235L75 247L64 241L53 247L56 235L47 227L59 226Z" fill="${c.butter}"/>
    <rect x="129" y="209" width="126" height="46" rx="5" fill="${c.sage}"/>
    ${text(192, 238, 21, '분리수거')}
  </svg>`;
}

export default async function make(row) {
  const materials = [], textures = [];
  const paint = (name, color) => materials.push({ name, color: rgb(color) }) - 1;
  const tex = async (name, recipe) => {
    const texture = textures.push(await recipe) - 1;
    return materials.push({ name, texture }) - 1;
  };
  const plaster = await tex('Cream mineral render', plasterTexture(P.cream, { size: 256, seed: 71 }));
  const brick = await tex('Sand brick foundation', brickTexture(P.sand, { size: 256, rows: 9, mortar: P.ivory }));
  const paving = await tex('Fine jointed concrete', concreteTexture(P.warmGrey, { size: 128, joint: 0.5 }));
  const glass = await tex('Opaque reflected sky with curtain edges', glassTexture({ size: 128, tint: P.sky, curtain: P.ivory }));
  const sign = await tex('Korean astronaut academy sign', labelTexture([
    { text: '우주비행사 아카데미', size: 50, color: ink(P.ivory) },
    { text: '&amp; 무중력 훈련원', size: 33, color: ink(P.butter) },
  ], { width: 512, height: 128, paper: ink(P.navy), border: ink(P.peach), radius: 12, out: [512, 128] }));
  const art = await tex('Spacesuit and mission rooms, local labels', drawing(detailDrawing(), 256, 256));
  const navy = paint('Muted navy enamel', P.navy), ivory = paint('Ivory painted metal', P.ivory);
  const peach = paint('Peach safety stripe', P.peach), butter = paint('Butter simulator padding', P.butter);
  const sky = paint('Sky blue training glass', P.sky), teal = paint('Teal glazing frames', P.teal);
  const steel = paint('Satin steel fittings', P.steel), charcoal = paint('Charcoal gaskets and soil', P.charcoal);
  const brass = paint('Brass grips and bolts', P.brass), mint = paint('Mint controls', P.mint);
  const sage = paint('Sage leaves', P.sage), clay = paint('Terracotta flower pots', P.clay);
  const lilac = paint('Lilac training accents', P.lilac), oak = paint('Natural oak bench slats', WOODS.oak.base);

  const artAt = (x, y, z, w, h, crop, face) => picture(art, x, y, z, w, h, crop, face);
  const locally = (at, angle, make) => {
    const start = allParts().length;
    make();
    for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: at });
  };
  function window(at, w, h, angle = 0, scene) {
    locally(at, angle, () => {
      box(navy, 0, 0, 0.035, w + 0.13, h + 0.13, 0.07);
      decal(glass, 0, 0, 0.075, w, h, '+z');
      if (scene !== undefined) artAt(0, -0.015, 0.079, w - 0.045, h - 0.065, [scene * 128, 0, 128, 128]);
      windowFrame(ivory, w, h);
      box(teal, w * 0.15, 0, 0.10, 0.025, h, 0.04);
      box(paving, 0, -h / 2 - 0.055, 0.095, w + 0.22, 0.075, 0.25);
    });
  }

  // The original footprint is a paved plot, with the main block to the left.
  box(paving, 0, 0.065, 0, row.w, 0.13, row.d, { uv: 1, res: 1 });
  box(paving, 0, 0.155, 0, row.w - 0.18, 0.05, row.d - 0.18, { uv: 1, res: 1 });
  for (const x of [-2.56, 2.56]) box(ivory, x, 0.184, 0, 0.045, 0.012, 4.70);
  for (const z of [-2.36, 2.36]) box(ivory, 0, 0.184, z, 5.10, 0.012, 0.045);
  const bx = -0.885, bz = -0.325, front = 1.15, back = -1.8;
  box(brick, bx, 0.37, bz, 2.87, 0.38, 2.95, { uv: 1.0, res: 0.9 });
  box(plaster, bx, 1.73, bz, 2.87, 2.34, 2.95, { uv: 1.3, res: 0.9 });
  box(navy, bx, 0.29, bz, 2.96, 0.15, 3.04);
  box(peach, bx, 1.78, bz, 2.98, 0.11, 3.06);
  box(brass, bx, 1.715, bz, 2.94, 0.02, 3.02);
  roundedBox(navy, bx, 2.98, bz, 3.03, 0.18, 3.15, 0.035, soft);
  for (const x of [-2.36, 0.59]) box(steel, x, 3.076, bz, 0.045, 0.012, 3.07);
  box(steel, bx, 3.076, -1.86, 2.98, 0.012, 0.045);

  window([-1.80, 1.08, front], 0.68, 0.84, 0, 0);
  for (const x of [-1.80, 0.04]) window([x, 2.27, front], 0.57, 0.55);
  for (const side of [-1, 1]) {
    const x = side < 0 ? -2.32 : 0.55;
    for (const [i, z] of [-1.03, 0.41].entries()) {
      window([x, 1.08, z], 0.77, 0.83, side * 90, i);
      window([x, 2.28, z], 0.65, 0.52, side * 90);
    }
  }
  for (const [i, x] of [-1.73, -0.08].entries()) {
    window([x, 1.12, back], 0.70, 0.84, 180, i);
    window([x, 2.27, back], 0.67, 0.55, 180);
  }
  // The original little round insignia remains between the upper front windows.
  cylinder(navy, bx, 2.26, 1.19, 0.205, 0.10, { ...tube, axis: 'z', seg: 14 });
  cylinder(butter, bx, 2.26, 1.25, 0.15, 0.025, { ...tube, axis: 'z', seg: 12 });
  roundedBox(peach, bx, 2.86, 1.235, 2.94, 0.59, 0.12, 0.025, soft);
  decal(sign, bx, 2.86, 1.299, 2.84, 0.53, '+z');
  box(ivory, -1.80, 1.615, 1.18, 0.84, 0.17, 0.075);
  artAt(-1.80, 1.615, 1.221, 0.79, 0.14, [128, 168, 128, 40]);

  // A connected glass vestibule makes the required x=0, z=+2.45 entrance legible.
  const doorZ = row.entrance?.z ?? row.d / 2;
  box(brick, 0, 0.275, 1.80, 1.12, 0.19, 1.30);
  for (const x of [-0.535, 0.535]) {
    box(teal, x, 1.26, 1.79, 0.075, 1.82, 1.28);
    decal(glass, x + Math.sign(x) * 0.042, 1.28, 1.79, 1.16, 1.65, x < 0 ? '-x' : '+x');
    for (const z of [1.19, 1.78, 2.40]) box(ivory, x + Math.sign(x) * 0.05, 1.28, z, 0.04, 1.75, 0.045);
    box(ivory, x, 2.16, 1.79, 0.09, 0.06, 1.29);
  }
  box(navy, 0, 1.23, doorZ - 0.076, 1.09, 2.02, 0.04);
  decal(glass, 0, 1.25, doorZ - 0.05, 0.95, 1.84, '+z');
  for (const x of [-0.515, 0.515]) box(teal, x, 1.23, doorZ - 0.026, 0.07, 2.02, 0.052);
  for (const y of [0.255, 2.205]) box(teal, 0, y, doorZ - 0.026, 1.09, 0.07, 0.052);
  box(steel, 0, 0.405, doorZ - 0.029, 0.96, 0.22, 0.03);
  box(brass, 0, 1.04, doorZ - 0.02, 0.73, 0.045, 0.038);
  for (const x of [-0.32, 0.32]) box(brass, x, 1.04, doorZ - 0.044, 0.035, 0.08, 0.05);
  artAt(0, 1.58, doorZ - 0.041, 0.37, 0.18, [64, 168, 64, 40]);
  box(paving, 0, 0.12, 2.35, 1.24, 0.24, 0.20);
  box(brass, 0, 0.244, 2.418, 1.12, 0.008, 0.042);
  roundedBox(navy, 0, 2.285, 1.81, 1.29, 0.15, 1.28, 0.025, soft);
  // Broad cream stripes on the small awning, not extra independent textures.
  for (const x of [-0.44, 0, 0.44]) box(ivory, x, 2.365, 1.81, 0.16, 0.01, 1.20);
  box(peach, 0, 2.235, 2.413, 1.25, 0.12, 0.06);
  artAt(-0.32, 2.235, 2.447, 0.34, 0.12, [0, 168, 64, 40]);
  box(navy, 0.60, 2.11, 2.32, 0.055, 0.28, 0.075);
  box(navy, 0.65, 1.97, 2.32, 0.13, 0.055, 0.09);
  roundedBox(ivory, 0.66, 2.06, 2.34, 0.17, 0.20, 0.12, 0.025, soft);
  box(butter, 0.66, 2.06, 2.408, 0.11, 0.13, 0.018);

  // Roof capsule: a white rounded training pod with hatch, seams and fasteners.
  cylinder(charcoal, -1.30, 3.22, -0.10, 0.62, 0.30, { ...tube, seg: 16 });
  lathe(ivory, -1.30, 0, -0.10, [
    [0, 3.36], [0.55, 3.36], [0.605, 3.45], [0.605, 4.18],
    [0.55, 4.42], [0.42, 4.63], [0.23, 4.77], [0, 4.82],
  ]);
  cylinder(peach, -1.30, 3.43, -0.10, 0.625, 0.11, { ...tube, seg: 16 });
  cylinder(steel, -1.30, 3.58, -0.10, 0.61, 0.027, { ...tube, seg: 16 });
  cylinder(steel, -1.30, 4.15, -0.10, 0.61, 0.025, { ...tube, seg: 16 });
  cylinder(navy, -1.30, 3.99, 0.485, 0.37, 0.15, { ...tube, axis: 'z', seg: 16 });
  cylinder(brass, -1.30, 3.99, 0.573, 0.315, 0.055, { ...tube, axis: 'z', seg: 16 });
  cylinder(sky, -1.30, 3.99, 0.608, 0.245, 0.025, { ...tube, axis: 'z', seg: 16 });
  box(ivory, -1.37, 4.075, 0.625, 0.13, 0.022, 0.01);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    box(steel, -1.30 + Math.cos(a) * 0.33, 3.99 + Math.sin(a) * 0.33, 0.592, 0.038, 0.038, 0.025);
  }
  box(brass, -0.93, 3.88, 0.58, 0.04, 0.19, 0.045);

  // The blue and yellow gyro is the original roof's second distinctive feature.
  cylinder(navy, -0.20, 3.31, -0.68, 0.35, 0.48, { ...tube, seg: 12 });
  box(steel, -0.20, 3.57, -0.68, 0.28, 0.30, 0.26);
  ring(peach, -0.20, 4.25, -0.78, 0.655, 0.145);
  ring(navy, -0.20, 4.25, -0.61, 0.655, 0.135);
  cylinder(butter, -0.20, 4.25, -0.59, 0.53, 0.15, { ...tube, seg: 20, axis: 'z' });
  cylinder(navy, -0.20, 4.25, -0.500, 0.315, 0.035, { ...tube, seg: 16, axis: 'z' });
  artAt(-0.20, 4.25, -0.481, 0.54, 0.22, [0, 208, 128, 48]);
  for (const x of [-0.82, 0.42]) cylinder(steel, x, 4.25, -0.57, 0.07, 0.20, { ...tube, axis: 'x', seg: 8 });
  cylinder(charcoal, -0.20, 5.34, -0.78, 0.035, 0.81, { ...tube, seg: 8 });
  lathe(brass, -0.20, 0, -0.78, [[0.085, 5.69], [0, row.h]], 8);

  // Cyan-rimmed cylindrical zero-gravity chamber, in the same right-hand yard.
  const cx = 1.56, cz = -0.92;
  cylinder(paving, cx, 0.25, cz, 0.75, 0.14, { ...tube, seg: 16 });
  cylinder(ivory, cx, 0.845, cz, 0.68, 1.05, { ...tube, seg: 16 });
  cylinder(navy, cx, 1.385, cz, 0.75, 0.13, { ...tube, seg: 16 });
  cylinder(sky, cx, 1.46, cz, 0.65, 0.035, { ...tube, seg: 16 });
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    box(steel, cx + Math.cos(a) * 0.70, 1.46, cz + Math.sin(a) * 0.70, 0.042, 0.025, 0.042);
  }
  box(navy, cx, 0.82, -0.23, 0.62, 0.75, 0.14);
  decal(glass, cx, 0.82, -0.153, 0.48, 0.61, '+z');
  for (const x of [1.28, 1.84]) box(steel, x, 0.82, -0.14, 0.045, 0.73, 0.055);
  box(brass, 1.78, 0.77, -0.10, 0.035, 0.18, 0.05);
  for (const y of [0.70, 0.84]) box(steel, 1.78, y, -0.16, 0.035, 0.035, 0.11);
  box(navy, cx, 1.235, -0.209, 0.87, 0.23, 0.045);
  for (const x of [1.25, 1.87]) box(steel, x, 1.28, -0.30, 0.055, 0.18, 0.27);
  artAt(cx, 1.235, -0.184, 0.83, 0.19, [0, 128, 128, 40]);
  box(paving, cx, 0.235, -0.02, 0.76, 0.11, 0.38);

  // Courtyard simulator: yellow seat, secured pivot, controls and a helmet globe.
  cylinder(paving, 1.56, 0.27, 0.98, 0.70, 0.18, { ...tube, seg: 12 });
  cylinder(navy, 1.56, 0.40, 0.98, 0.42, 0.08, { ...tube, seg: 12 });
  box(steel, 1.56, 0.52, 0.98, 0.21, 0.23, 0.25);
  roundedBox(butter, 1.56, 0.68, 1.00, 0.70, 0.19, 0.55, 0.055, soft);
  const backrest = roundedBox(butter, 1.56, 0.95, 0.76, 0.67, 0.56, 0.13, 0.045, soft);
  transform(backrest, { rotX: -10, about: [1.56, 0.95, 0.76] });
  box(peach, 1.56, 1.00, 0.846, 0.09, 0.36, 0.025);
  for (const x of [1.19, 1.93]) {
    box(navy, x, 0.75, 1.00, 0.055, 0.36, 0.07);
    roundedBox(butter, x, 0.94, 1.00, 0.12, 0.08, 0.44, 0.025, soft);
  }
  box(navy, 1.19, 1.00, 1.12, 0.15, 0.055, 0.17);
  box(mint, 1.19, 1.033, 1.12, 0.10, 0.012, 0.11);
  cylinder(charcoal, 1.93, 1.045, 1.08, 0.018, 0.16, { ...tube, seg: 6 });
  cylinder(peach, 1.93, 1.13, 1.08, 0.045, 0.055, { ...tube, seg: 8 });
  box(navy, 1.56, 0.48, 1.39, 0.53, 0.07, 0.26);
  box(steel, 1.56, 0.48, 1.23, 0.09, 0.09, 0.36);
  cylinder(brass, 1.86, 1.16, 0.66, 0.025, 0.45, { ...tube, seg: 8 });
  lathe(butter, 1.86, 1.39, 0.66, [[0, -0.17], [0.14, -0.10], [0.17, 0], [0.14, 0.11], [0, 0.17]], 10);
  cylinder(peach, 1.86, 1.39, 0.80, 0.115, 0.035, { ...tube, seg: 10, axis: 'z' });

  // Oak waiting bench, with three separate seat slats and a real metal frame.
  for (const x of [-2.16, -1.20]) {
    box(navy, x, 0.365, 2.01, 0.06, 0.37, 0.36);
    box(navy, x, 0.70, 1.83, 0.05, 0.64, 0.05);
  }
  for (const z of [1.89, 2.02, 2.15]) box(oak, -1.68, 0.57, z, 1.25, 0.065, 0.11);
  for (const y of [0.78, 0.94]) box(oak, -1.68, y, 1.83, 1.25, 0.13, 0.055);
  function plant(x, z, scale = 1) {
    const base = 0.18, h = 0.26 * scale, r = 0.15 * scale;
    cylinder(clay, x, base + h / 2, z, r, h, { ...tube, seg: 8 });
    cylinder(clay, x, base + h - 0.015, z, r + 0.023, 0.055, { ...tube, seg: 8 });
    cylinder(charcoal, x, base + h + 0.013, z, r * 0.86, 0.018, { ...tube, seg: 8 });
    box(sage, x, base + h + 0.14, z, 0.025, 0.27, 0.025);
    for (const [dx, dy, dz, material] of [[-0.08, 0.13, 0, sage], [0.08, 0.20, 0, mint], [0, 0.29, 0.02, sage]]) {
      roundedBox(material, x + dx * scale, base + h + dy * scale, z + dz * scale,
        0.22 * scale, 0.23 * scale, 0.20 * scale, 0.075 * scale, soft);
    }
  }
  plant(-2.34, 1.42, 0.9);
  plant(0.87, 2.12, 0.85);

  // Neighbourhood services: supported AC, gutter/downpipe, roof vents and bins.
  box(ivory, -0.90, 1.12, -2.015, 0.69, 0.47, 0.34);
  for (const x of [-1.15, -0.65]) box(steel, x, 0.86, -1.98, 0.055, 0.055, 0.43);
  cylinder(charcoal, -0.90, 1.12, -2.193, 0.177, 0.022, { ...tube, seg: 12, axis: 'z' });
  cylinder(steel, -0.90, 1.12, -2.211, 0.145, 0.018, { ...tube, seg: 12, axis: 'z' });
  for (let i = 0; i < 5; i++) box(ivory, -0.90, 1.00 + i * 0.06, -2.226, 0.31, 0.018, 0.018);
  box(steel, -0.48, 0.70, -1.87, 0.035, 0.93, 0.035);
  box(steel, -0.54, 1.12, -1.87, 0.20, 0.035, 0.035);
  box(steel, bx, 2.86, -1.86, 3.00, 0.075, 0.10);
  cylinder(steel, -2.28, 1.55, -1.91, 0.035, 2.70, { ...tube, seg: 8 });
  for (const y of [0.38, 1.42, 2.65]) box(navy, -2.28, y, -1.87, 0.12, 0.045, 0.075);
  box(steel, -2.28, 2.86, -1.88, 0.07, 0.07, 0.14);
  box(steel, -2.28, 0.235, -1.98, 0.07, 0.07, 0.20);
  for (const [x, z, h] of [[-2.06, -1.47, 0.25], [0.20, 0.60, 0.22]]) {
    box(steel, x, 3.10, z, 0.29, 0.06, 0.29);
    cylinder(steel, x, 3.10 + h / 2, z, 0.09, h, { ...tube, seg: 8 });
    roundedBox(navy, x, 3.11 + h, z, 0.25, 0.06, 0.25, 0.02, soft);
  }
  for (const [x, material] of [[1.25, sage], [1.89, lilac]]) {
    box(material, x, 0.43, -2.04, 0.43, 0.50, 0.40);
    roundedBox(navy, x, 0.705, -2.04, 0.47, 0.07, 0.44, 0.025, soft);
    box(steel, x, 0.755, -2.04, 0.15, 0.04, 0.05);
    artAt(x, 0.46, -2.247, 0.35, 0.13, [128, 208, 128, 48], '-z');
  }

  compactParts();
  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.42 } };
}

// Original silhouette: insulated igloo, orange equipment collar, blue rooftop probe,
// communications dish, rear service pod, front airlock, kiosk and ground probe.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, paintTexture, concreteTexture, glassTexture, drawing } from '../../style.mjs';

// glTF factors are linear; PALETTE entries and the drawing recipes are sRGB.
const color = rgb => [...rgb.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const hex = rgb => '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([key, rgb]) => [key, hex(rgb)]));
const M = { shell: 0, shellAlt: 1, seam: 2, peach: 3, teal: 4, navy: 5, white: 6, metal: 7, concrete: 8, glass: 9, labels: 10, lab: 11, wood: 12, sage: 13, butter: 14, charcoal: 15, sky: 16 };
const soft = { seg: 1, res: 10, uv: 1 };

// An inexpensive continuous surface of revolution for the original tapered dome
// and its instruments; only our own part list is extended.
function lathe(material, x, z, profile, { seg = 24, start = 0, end = Math.PI * 2, uv = 1 } = {}) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length; j++) {
    const [r, y] = profile[j], prev = profile[Math.max(0, j - 1)], next = profile[Math.min(profile.length - 1, j + 1)];
    const dy = next[1] - prev[1], dr = next[0] - prev[0], length = Math.hypot(dy, dr) || 1;
    for (let i = 0; i <= seg; i++) {
      const a = start + (end - start) * i / seg, s = Math.sin(a), c = Math.cos(a);
      positions.push(x + r * s, y, z + r * c);
      normals.push(dy / length * s, -dr / length, dy / length * c);
      uvs.push(a * r / uv, y / uv);
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i, n = k + seg + 1;
    indices.push(k, k + 1, n + 1, k, n + 1, n);
  }
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function atlas(x, y, z, w, h, rect, facing = '+z') {
  const part = decal(M.labels, x, y, z, w, h, facing);
  const [u, v, tw, th] = rect;
  part.uvs = part.uvs.map((n, i) => i % 2 ? (v + n * th) / 256 : (u + n * tw) / 512);
  return part;
}

function oriented(parts, angle, x, y, z) {
  for (const part of parts) transform(part, { rotY: angle, move: [x, y, z] });
}

function labWindow(angle, y, radius, width = 0.78, height = 0.78) {
  const a = angle * Math.PI / 180;
  const parts = [
    roundedBox(M.navy, 0, 0, 0, width + 0.17, height + 0.17, 0.12, 0.045, soft),
    box(M.white, 0, 0, 0.07, width + 0.075, height + 0.075, 0.05),
    decal(M.glass, 0, 0, 0.099, width, height, '+z'),
    decal(M.lab, 0, -height * 0.08, 0.102, width * 0.9, height * 0.78, '+z'),
    box(M.white, 0, 0, 0.114, 0.035, height, 0.035),
    box(M.white, 0, height * 0.18, 0.114, width, 0.03, 0.035),
    roundedBox(M.sky, 0, -height / 2 - 0.075, 0.075, width + 0.24, 0.09, 0.23, 0.022, soft),
    box(M.peach, 0, height / 2 + 0.08, 0.065, width + 0.23, 0.07, 0.2),
  ];
  oriented(parts, angle, Math.sin(a) * radius, y, Math.cos(a) * radius - 0.13);
}

function lamp(x, y, z) {
  box(M.navy, x, y, z, 0.19, 0.25, 0.085);
  roundedBox(M.butter, x, y + 0.005, z + 0.052, 0.13, 0.16, 0.055, 0.025, soft);
  box(M.navy, x, y + 0.15, z + 0.035, 0.23, 0.045, 0.16);
}

function bench(x, z) {
  for (const dx of [-0.4, 0.4]) {
    box(M.navy, x + dx, 0.32, z, 0.065, 0.38, 0.4);
    box(M.navy, x + dx, 0.59, z - 0.17, 0.05, 0.55, 0.05);
  }
  for (const dz of [-0.13, 0, 0.13]) box(M.wood, x, 0.54, z + dz, 1.06, 0.065, 0.11);
  for (const y of [0.72, 0.86]) box(M.wood, x, y, z - 0.18, 1.06, 0.1, 0.055);
}

async function textures() {
  const labels = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${C.ivory}"/>
    <rect x="3" y="3" width="506" height="106" rx="14" fill="${C.navy}"/>
    <g fill="${C.ivory}" stroke="${C.sky}" stroke-width="3"><path d="M22 74 A43 43 0 0 1 108 74Z"/><path d="M47 74V55a16 16 0 0 1 32 0v19" fill="${C.teal}"/><path d="M25 57h80M37 38h54M65 17v21" fill="none"/></g>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle"><text x="310" y="43" font-size="30" fill="${C.butter}">이글루</text><text x="310" y="88" font-size="42" fill="${C.white}">북극 과학 기지</text>
    <rect x="3" y="116" width="146" height="66" rx="8" fill="${C.teal}"/><text x="76" y="145" font-size="23" fill="${C.white}">극지연구</text><text x="76" y="170" font-size="18" fill="${C.ivory}">관측 중</text>
    <rect x="156" y="116" width="92" height="66" rx="8" fill="${C.navy}"/><text x="202" y="160" font-size="34" fill="${C.butter}">01</text>
    <rect x="255" y="116" width="254" height="66" rx="8" fill="${C.sky}"/><text x="382" y="144" font-size="23" fill="${C.navy}">기상 관측</text><text x="382" y="169" font-size="20" fill="${C.navy}">−18°C · 03 m/s</text>
    <rect x="3" y="189" width="146" height="64" rx="8" fill="${C.peach}"/><text x="76" y="215" font-size="21" fill="${C.navy}">얼음 시료</text><text x="76" y="242" font-size="18" fill="${C.navy}">ICE CORE</text>
    <rect x="156" y="189" width="92" height="64" rx="8" fill="${C.ivory}" stroke="${C.teal}" stroke-width="3"/><text x="202" y="215" font-size="18" fill="${C.navy}">연구동</text><text x="202" y="243" font-size="23" fill="${C.teal}">12-3</text>
    <rect x="255" y="189" width="124" height="64" rx="8" fill="${C.sage}"/><text x="317" y="228" font-size="22" fill="${C.navy}">분리수거</text>
    <rect x="386" y="189" width="123" height="64" rx="8" fill="${C.butter}"/><text x="447" y="217" font-size="20" fill="${C.navy}">안전 제일</text><text x="447" y="243" font-size="17" fill="${C.navy}">천천히</text></g></svg>`;
  const lab = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${C.navy}"/><rect x="12" y="12" width="232" height="28" rx="7" fill="${C.butter}"/>
    <path d="M5 78h246M5 185h246" stroke="${C.steel}" stroke-width="9"/>
    <rect x="147" y="91" width="87" height="65" rx="5" fill="${C.charcoal}"/><rect x="154" y="98" width="73" height="49" fill="${C.teal}"/>
    <path d="M158 129h12l8-19 11 29 12-20 9 6h14" stroke="${C.butter}" stroke-width="4" fill="none"/>
    <path d="M184 157v22m-18 0h40" stroke="${C.steel}" stroke-width="6"/>
    <g fill="${C.sky}" stroke="${C.white}" stroke-width="3"><path d="M34 113h14v20l16 30q4 12-10 12H28q-14 0-10-12l16-30Z"/><path d="M84 109h13v25l18 28q7 13-10 13H80q-15 0-8-13l12-28Z"/></g>
    <path d="M26 157h30M79 156h28" stroke="${C.mint}" stroke-width="9"/>
    <g fill="${C.ivory}"><rect x="27" y="49" width="15" height="24"/><rect x="57" y="44" width="15" height="29"/><rect x="87" y="48" width="15" height="25"/><rect x="121" y="45" width="15" height="28"/></g>
    <g fill="${C.peach}"><rect x="25" y="43" width="19" height="8"/><rect x="55" y="38" width="19" height="8"/><rect x="85" y="42" width="19" height="8"/><rect x="119" y="39" width="19" height="8"/></g>
    <rect x="13" y="193" width="108" height="54" fill="${C.sky}"/><rect x="134" y="193" width="109" height="54" fill="${C.teal}"/>
    <path d="M22 202h87M145 202h86" stroke="${C.ivory}" stroke-width="5"/>
    <path d="M-25 210 98 0h17L-8 239ZM166 256 280 55" fill="${C.white}" opacity=".13"/>
    </svg>`;
  return [
    await plasterTexture(P.ivory, { size: 256, seed: 113 }),
    await paintTexture(P.white, { size: 128, seed: 47, chips: 0.99 }),
    await concreteTexture(P.steel, { size: 128, joint: 0.8 }),
    await glassTexture({ tint: P.sky, size: 128 }),
    await drawing(labels, 512, 256),
    await drawing(lab, 256, 256),
  ];
}

export default async function make(row) {
  const { w: W, d: D } = row;
  // All street furniture stays on the original centred snow platform.
  box(M.navy, 0, 0.055, 0, W, 0.11, D);
  roundedBox(M.concrete, 0, 0.145, 0, W - 0.08, 0.08, D - 0.08, 0.025, soft);
  box(M.white, 0, 0.192, 0, W - 0.22, 0.025, D - 0.22);

  // Soft ivory insulated dome, tapered just as the original, with six courses.
  const profile = [[1.36, 0.20], [1.38, 0.78], [1.36, 1.42], [1.25, 2.02], [1.07, 2.57], [0.83, 3.04], [0.73, 3.32]];
  lathe(M.shell, 0, -0.13, profile, { seg: 32, uv: 1.7 });
  for (let j = 1; j < profile.length - 1; j++) {
    const [r, y] = profile[j];
    lathe(M.seam, 0, -0.13, [[r + 0.004, y - 0.012], [r + 0.004, y + 0.012]], { seg: 32 });
  }
  for (let j = 0; j < profile.length - 1; j++) {
    const [r0, y0] = profile[j], [r1, y1] = profile[j + 1], n = j < 3 ? 12 : 10;
    for (let i = 0; i < n; i++) {
      const a = (i + (j % 2) * 0.5) / n * Math.PI * 2;
      lathe(M.seam, 0, -0.13, [[r0 + 0.006, y0 + 0.018], [r1 + 0.006, y1 - 0.018]], { seg: 1, start: a - 0.0045, end: a + 0.0045 });
    }
  }
  lathe(M.sky, 0, -0.13, [[1.38, 0.61], [1.387, 0.65], [1.387, 0.75], [1.38, 0.78]], { seg: 32 });
  lathe(M.white, 0, -0.13, [[1.37, 0.20], [1.40, 0.24], [1.40, 0.32], [1.37, 0.35]], { seg: 32 });

  // Orange instrument drum and dark-edged roof platform are defining features.
  cylinder(M.peach, 0, 3.54, -0.13, 0.75, 0.44, { seg: 20, res: 1 });
  cylinder(M.white, 0, 3.34, -0.13, 0.79, 0.08, { seg: 20, res: 1 });
  cylinder(M.navy, 0, 3.84, -0.13, 0.86, 0.16, { seg: 20, res: 1 });
  cylinder(M.white, 0, 3.945, -0.13, 0.82, 0.06, { seg: 20, res: 1 });
  for (let i = 0; i < 8; i++) {
    const rib = box(M.peach, 0, 3.55, 0.753, 0.035, 0.3, 0.025);
    transform(rib, { rotY: i * 45, move: [0, 0, -0.13] });
  }
  atlas(0, 3.56, 0.628, 0.48, 0.25, [3, 116, 146, 66]);

  // Blue pointed ice/weather probe, offset on the roof as in the original.
  const px = -0.34, pz = -0.12;
  cylinder(M.navy, px, 4.07, pz, 0.27, 0.18, { seg: 8, res: 1 });
  lathe(M.teal, px, pz, [[0.23, 4.15], [0.23, 4.37], [0.20, 5.26], [0.12, 5.56], [0.002, 5.78]], { seg: 8 });
  cylinder(M.sky, px, 5.25, pz, 0.205, 0.14, { seg: 8, res: 1 });
  for (const [dx, y] of [[-0.27, 4.83], [0.27, 4.58]]) box(M.white, px + dx, y, pz, 0.22, 0.16, 0.18);
  // Communications dish has a warm shell, pale rim and small receiving head.
  cylinder(M.metal, 0.38, 4.73, -0.20, 0.065, 1.52, { seg: 8, res: 2 });
  cylinder(M.peach, 0.38, 5.55, -0.20, 0.022, 0.66, { seg: 6, res: 1 });
  box(M.metal, 0.38, 5.68, -0.20, 0.64, 0.045, 0.045);
  box(M.metal, 0.38, 5.87, -0.20, 0.10, 0.02, 0.10);
  const dish = [
    cylinder(M.white, 0, 0, 0, 0.37, 0.11, { axis: 'z', seg: 16, res: 1 }),
    cylinder(M.peach, 0, 0, 0.061, 0.32, 0.028, { axis: 'z', seg: 16, res: 1 }),
    cylinder(M.teal, 0, 0, 0.09, 0.078, 0.045, { axis: 'z', seg: 8, res: 1 }),
  ];
  for (const part of dish) transform(part, { rotX: -13, move: [0.38, 4.85, 0.03] });

  // Rear orange service pod: preserved single-storey rectangular projection.
  roundedBox(M.peach, 0.07, 1.07, -1.39, 1.85, 1.74, 1.28, 0.055, soft);
  box(M.navy, 0.07, 0.29, -1.39, 1.93, 0.16, 1.34);
  roundedBox(M.white, 0.07, 1.98, -1.39, 1.97, 0.10, 1.38, 0.025, soft);
  box(M.teal, 0.07, 1.20, -2.044, 1.28, 0.80, 0.08);
  decal(M.glass, 0.07, 1.20, -2.088, 1.12, 0.64, '-z');
  decal(M.lab, 0.07, 1.16, -2.091, 1.02, 0.54, '-z');
  box(M.white, 0.07, 1.20, -2.11, 0.04, 0.68, 0.035);
  box(M.white, 0.07, 0.80, -2.09, 1.41, 0.09, 0.18);
  atlas(0.07, 1.76, -2.041, 0.94, 0.23, [3, 189, 146, 64], '-z');
  // Wall-mounted condenser and supports; louvres face the side access path.
  for (const z of [-1.70, -1.10]) box(M.navy, 1.08, 0.74, z, 0.32, 0.07, 0.055);
  roundedBox(M.white, 1.13, 1.00, -1.40, 0.37, 0.46, 0.80, 0.025, soft);
  cylinder(M.navy, 1.324, 1.00, -1.49, 0.15, 0.018, { axis: 'x', seg: 12, res: 1 });
  cylinder(M.metal, 1.338, 1.00, -1.49, 0.044, 0.02, { axis: 'x', seg: 8, res: 1 });
  for (let i = 0; i < 5; i++) box(M.metal, 1.342, 0.88 + i * 0.06, -1.49, 0.018, 0.016, 0.25);
  for (let i = 0; i < 4; i++) box(M.navy, 1.323, 0.90 + i * 0.06, -1.17, 0.018, 0.018, 0.13);
  cylinder(M.metal, 0.88, 1.06, -2.10, 0.027, 1.72, { seg: 8, res: 2 });
  box(M.metal, 0.88, 1.91, -2.06, 0.06, 0.07, 0.15);
  box(M.metal, 0.88, 0.235, -2.15, 0.06, 0.07, 0.18);
  for (const y of [0.64, 1.36]) box(M.navy, 0.88, y, -2.082, 0.10, 0.045, 0.11);
  cylinder(M.metal, 0.56, 2.16, -1.48, 0.105, 0.27, { seg: 8, res: 1 });
  cylinder(M.navy, 0.56, 2.31, -1.48, 0.17, 0.06, { seg: 8, res: 1 });

  // Entrance airlock reaches the exact +z entrance and has a 2 m door.
  roundedBox(M.shell, 0, 1.27, 1.57, 1.34, 2.14, 1.16, 0.05, soft);
  box(M.navy, 0, 0.26, 1.65, 1.44, 0.12, 1.18);
  box(M.concrete, 0, 0.255, 2.19, 1.30, 0.10, 0.18);
  box(M.white, 0, 0.32, 2.14, 1.18, 0.04, 0.27);
  // The frame and pull stop exactly at z = 2.28; nothing spills into the road.
  box(M.navy, 0, 1.29, 2.172, 1.08, 2.00, 0.11);
  box(M.teal, 0, 1.29, 2.241, 0.91, 1.86, 0.035);
  decal(M.glass, 0, 1.53, 2.261, 0.66, 0.96, '+z');
  box(M.white, 0, 2.055, 2.26, 0.73, 0.045, 0.025);
  box(M.white, 0, 1.025, 2.26, 0.73, 0.045, 0.025);
  for (const x of [-0.35, 0.35]) box(M.white, x, 1.54, 2.261, 0.04, 1.02, 0.025);
  box(M.metal, 0.31, 1.14, 2.275, 0.028, 0.28, 0.01);
  for (const y of [0.73, 1.86]) box(M.metal, -0.46, y, 2.257, 0.045, 0.105, 0.035);
  box(M.metal, 0, 0.56, 2.263, 0.72, 0.22, 0.025);
  atlas(0, 1.56, 2.265, 0.42, 0.20, [3, 116, 146, 66]);
  atlas(-0.20, 0.80, 2.264, 0.26, 0.22, [156, 189, 92, 64]);
  lamp(0.565, 1.96, 2.15);
  roundedBox(M.peach, 0, 2.36, 1.61, 1.68, 0.15, 1.34, 0.035, soft);
  box(M.white, 0, 2.27, 1.66, 1.54, 0.045, 1.19);
  for (const x of [-0.65, 0.65]) {
    const bracket = cylinder(M.navy, x, 2.12, 1.92, 0.026, 0.40, { seg: 6, res: 1 });
    transform(bracket, { rotX: 35, about: [x, 2.12, 1.92] });
  }
  // Signboard is mounted on the airlock roof, clear of the dome surface.
  for (const x of [-0.62, 0.62]) box(M.navy, x, 2.60, 1.51, 0.055, 0.43, 0.07);
  roundedBox(M.peach, 0, 2.81, 1.55, 2.06, 0.68, 0.12, 0.045, soft);
  atlas(0, 2.81, 1.613, 1.98, 0.60, [0, 0, 512, 112]);
  atlas(0, 2.81, 1.487, 1.98, 0.60, [0, 0, 512, 112], '-z');

  labWindow(-70, 1.63, 1.34);
  labWindow(70, 1.63, 1.34);
  labWindow(180, 2.49, 1.09, 0.68, 0.47);

  // Original orange public weather kiosk, now readable and weatherproof.
  for (const x of [1.41, 1.93]) box(M.navy, x, 0.37, 1.43, 0.13, 0.33, 0.60);
  roundedBox(M.peach, 1.67, 0.93, 1.43, 0.90, 0.96, 0.64, 0.035, soft);
  box(M.navy, 1.67, 1.05, 1.757, 0.74, 0.49, 0.035);
  atlas(1.67, 1.05, 1.778, 0.68, 0.41, [255, 116, 254, 66]);
  box(M.butter, 1.67, 1.44, 1.43, 0.82, 0.10, 0.54);
  atlas(1.67, 1.496, 1.43, 0.67, 0.38, [3, 189, 146, 64], 'up');
  for (const x of [1.48, 1.65, 1.82]) cylinder(M.white, x, 0.70, 1.77, 0.031, 0.02, { axis: 'z', seg: 8, res: 1 });
  // Tall navy ground probe and its cyan tip retain the original second spire.
  cylinder(M.concrete, 1.89, 0.26, 0.12, 0.31, 0.12, { seg: 8, res: 1 });
  lathe(M.navy, 1.89, 0.12, [[0.22, 0.32], [0.17, 0.49], [0.075, 2.34], [0.04, 2.50]], { seg: 8 });
  lathe(M.teal, 1.89, 0.12, [[0.09, 2.34], [0.055, 2.55], [0.001, 2.66]], { seg: 8 });

  bench(-1.75, 1.38);
  // A sheltered small evergreen and two separated waste/sample containers.
  lathe(M.peach, -1.93, -0.14, [[0.16, 0.20], [0.22, 0.56], [0.23, 0.59]], { seg: 8 });
  cylinder(M.charcoal, -1.93, 0.59, -0.14, 0.195, 0.02, { seg: 8, res: 1 });
  cylinder(M.wood, -1.93, 0.74, -0.14, 0.035, 0.34, { seg: 6, res: 1 });
  lathe(M.sage, -1.93, -0.14, [[0.27, 0.67], [0.16, 0.95], [0.23, 0.95], [0.12, 1.17], [0.16, 1.17], [0.005, 1.47]], { seg: 8 });
  for (const [x, material] of [[-1.88, M.teal], [-1.35, M.sky]]) {
    roundedBox(material, x, 0.51, -1.68, 0.42, 0.60, 0.44, 0.035, soft);
    roundedBox(M.navy, x, 0.84, -1.68, 0.46, 0.07, 0.48, 0.018, soft);
    atlas(x, 0.58, -1.932, 0.31, 0.16, [255, 189, 124, 64], '-z');
  }
  // Boot grating anchors the front landing without changing the footprint.
  for (let i = 0; i < 7; i++) box(M.metal, -0.42 + i * 0.14, 0.347, 2.145, 0.055, 0.012, 0.22);

  return {
    materials: [
      { name: 'Ivory insulated render', texture: 0 },
      { name: 'Ivory panel variation', texture: 0, color: color(P.white) },
      { name: 'Quiet blue panel joints', color: color(P.sky) },
      { name: 'Warm terracotta powder coat', texture: 1, color: color(P.clay) },
      { name: 'Teal enamel', texture: 1, color: color(P.teal) },
      { name: 'Navy base and gaskets', texture: 1, color: color(P.navy) },
      { name: 'Snow white frames', texture: 1 },
      { name: 'Brushed steel fittings', color: color(P.steel) },
      { name: 'Snowy concrete platform', texture: 2 },
      { name: 'Opaque reflected glazing', texture: 3 },
      { name: 'Korean station sign atlas', texture: 4 },
      { name: 'Opaque laboratory interior reflection', texture: 5 },
      { name: 'Oak bench', color: color(WOODS.oak.base) },
      { name: 'Evergreen sage', color: color(P.sage) },
      { name: 'Warm butter light', color: color(P.butter) },
      { name: 'Charcoal soil', color: color(P.charcoal) },
      { name: 'Blue insulation belt', texture: 1, color: color(P.sky) },
    ],
    textures: await textures(),
    bake: { rays: 48, far: 0.7, strength: 0.36 },
  };
}

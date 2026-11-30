// Keep the original left-hand two-storey café, flat roof, giant cup and dripper,
// copper roasting machine and flue, and the right-hand parasol table.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, concreteTexture, brickTexture,
  woodTexture, glassTexture, drawing } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, k) => a.map((v) => v * k);
const rgb = (a) => `rgb(${a.map(Math.round).join(',')})`;
const linear = (a) => [...a.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const C = {
  teal: shade(mix(P.teal, P.sage, 0.14), 0.76),
  leaf: shade(mix(P.sage, P.teal, 0.28), 0.75),
  earth: shade(WOODS.walnut.base, 0.56),
  coffee: shade(WOODS.walnut.base, 0.47),
};
const M = { wall: 0, paving: 1, wood: 2, glass: 3, print: 4, brick: 5,
  ivory: 6, teal: 7, mint: 8, clay: 9, brass: 10, steel: 11, dark: 12,
  leaf: 13, sage: 14, soil: 15, coffee: 16, light: 17, blush: 18, sand: 19 };
const CELL = {
  name: [0, 0, 512, 72], display: [0, 80, 160, 168], brew: [160, 80, 160, 168],
  room: [320, 80, 112, 168], menu: [432, 80, 80, 136], open: [432, 216, 80, 32],
  number: [0, 256, 80, 40], fan: [80, 256, 96, 80], cup: [176, 256, 80, 80],
  roast: [256, 256, 152, 40], hours: [408, 256, 104, 80],
  sacks: [0, 340, 80, 72], recycle: [80, 340, 64, 64],
  back: [144, 340, 224, 40], poster: [368, 340, 144, 120], side: [0, 432, 256, 56],
};

function atlas() {
  const cream = rgb(P.ivory), ink = rgb(P.charcoal), teal = rgb(C.teal);
  const oak = rgb(WOODS.oak.base), walnut = rgb(WOODS.walnut.base);
  const sky = rgb(mix(P.sky, P.teal, 0.18)), gold = rgb(P.brass);
  const text = (x, y, size, str, color = ink) => `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="middle">${str}</text>`;
  const panel = (name, bg, body) => {
    const [x, y, w, h] = CELL[name];
    return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${bg}"/>${body}</svg>`;
  };
  const bag = (x, y, color = P.sand) => `<path d="M${x + 2} ${y} H${x + 20} L${x + 23} ${y + 30} H${x}Z" fill="${rgb(color)}"/><path d="M${x + 3} ${y + 3} H${x + 19}" stroke="${walnut}" stroke-width="2"/><rect x="${x + 4}" y="${y + 11}" width="15" height="12" rx="2" fill="${teal}"/><ellipse cx="${x + 12}" cy="${y + 17}" rx="3" ry="4" fill="${cream}"/>`;
  const reflection = `<path d="M2 65 L66 1 H80 L2 86Z M65 166 L156 61 V80 L83 166Z" fill="${cream}" opacity=".18"/>`;
  const shop = (brew = false) => `<rect x="3" y="3" width="154" height="162" fill="${sky}"/><rect x="12" y="10" width="136" height="139" fill="${rgb(P.cream)}"/>
    <path d="M12 10 V148 M148 10 V148" stroke="${rgb(P.sand)}" stroke-width="8"/>
    <path d="M14 49 H147 M14 93 H147" stroke="${walnut}" stroke-width="7"/>
    ${bag(24, 16)}${bag(60, 16, P.peach)}${bag(96, 16, P.sage)}
    ${brew ? `<path d="M103 61 H134 L127 85 H110Z" fill="${rgb(P.clay)}"/><path d="M108 87 H130 V99 H108Z" fill="${cream}"/><path d="M126 90 Q140 88 136 96 H127" fill="none" stroke="${cream}" stroke-width="3"/><path d="M41 69 Q46 57 59 66 L69 80 H36Z" fill="${gold}"/><path d="M39 71 Q25 53 28 76 L36 81 M66 71 Q82 70 77 82" fill="none" stroke="${gold}" stroke-width="4"/>` : `${bag(21, 58, P.sage)}${bag(58, 58)}${bag(95, 58, P.peach)}`}
    <path d="M17 105 H144 V148 H17Z" fill="${oak}"/><rect x="12" y="101" width="136" height="8" rx="2" fill="${cream}"/>
    ${[30, 65, 101].map((x) => `<path d="M${x} 111 H${x + 24} V142 H${x}Z" fill="none" stroke="${walnut}" stroke-width="2"/>`).join('')}
    <path d="M79 3 V23" stroke="${ink}" stroke-width="2"/><path d="M65 27 Q79 10 93 27Z" fill="${gold}"/>
    ${text(79, 159, 11, brew ? '정성껏 내리는 한 잔' : '오늘 볶은 신선한 원두', teal)}${reflection}`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" font-family="WenQuanYi Zen Hei" font-weight="bold">
    <rect width="512" height="512" fill="${cream}"/>
    ${panel('name', teal, `<rect x="5" y="5" width="502" height="62" rx="7" fill="none" stroke="${gold}" stroke-width="2"/>${text(256, 37, 38, '핸드드립 커피', cream)}${text(256, 62, 22, '로스터리 카페', cream)}`)}
    ${panel('display', sky, shop())}${panel('brew', sky, shop(true))}
    ${panel('room', sky, `<rect x="8" y="7" width="96" height="154" fill="${rgb(P.cream)}"/><path d="M8 7 V159 M104 7 V159" stroke="${rgb(P.sand)}" stroke-width="10"/><path d="M56 0 V34" stroke="${ink}" stroke-width="2"/><path d="M37 38 Q56 15 75 38Z" fill="${gold}"/><rect x="18" y="53" width="32" height="29" fill="${teal}"/><path d="M24 75 Q36 52 45 72" stroke="${rgb(P.sage)}" fill="none" stroke-width="3"/><rect x="22" y="107" width="71" height="6" rx="3" fill="${oak}"/><path d="M34 113 V154 M83 113 V154 M18 121 V150 M96 121 V150" stroke="${walnut}" stroke-width="4"/><path d="M19 120 H37 M81 120 H97" stroke="${teal}" stroke-width="6"/><path d="M49 94 H63 V105 H49Z M63 95 Q74 93 70 101 H63" fill="${cream}" stroke="${oak}" stroke-width="2"/><rect x="79" y="82" width="10" height="24" fill="${rgb(P.clay)}"/><path d="M84 86 V67 M84 77 Q68 65 77 61 Q88 64 84 77 M84 82 Q98 66 101 75 Q99 87 84 82" fill="${rgb(C.leaf)}"/><path d="M1 86 L83 1 H97 L1 105Z" fill="${cream}" opacity=".20"/>`)}
    ${panel('menu', teal, `<rect x="3" y="3" width="74" height="130" rx="3" fill="none" stroke="${oak}" stroke-width="3"/>${text(40, 24, 18, '오늘의 커피', cream)}<path d="M10 32 H70" stroke="${gold}"/>${text(40, 51, 13, '핸드드립', cream)}${text(40, 70, 16, '4,500', cream)}${text(40, 91, 12, '구운 과자', cream)}${text(40, 111, 16, '2,500', cream)}${text(40, 127, 9, '천천히 쉬어가요', cream)}`)}
    ${panel('open', cream, `<rect x="2" y="2" width="76" height="28" rx="4" fill="none" stroke="${teal}" stroke-width="2"/>${text(40, 24, 22, '영업중', teal)}`)}
    ${panel('number', teal, `${text(40, 30, 28, '12-3', cream)}`)}
    ${panel('fan', cream, `<circle cx="35" cy="40" r="31" fill="${ink}"/><circle cx="35" cy="40" r="26" fill="none" stroke="${rgb(P.steel)}" stroke-width="2"/>${[0, 72, 144, 216, 288].map((a) => `<path d="M35 40 Q11 32 23 15 Q43 16 35 40" fill="${rgb(P.warmGrey)}" transform="rotate(${a} 35 40)"/>`).join('')}<circle cx="35" cy="40" r="6" fill="${rgb(P.steel)}"/>${[19, 28, 37, 46, 55, 64].map((y) => `<path d="M73 ${y} H91" stroke="${rgb(P.warmGrey)}" stroke-width="3"/>`).join('')}`)}
    ${panel('cup', rgb(P.brass), `<circle cx="40" cy="40" r="36" fill="${cream}"/><path d="M17 31 H54 L49 54 H25Z M54 33 Q70 30 65 44 H53" fill="${teal}"/><path d="M22 58 H56" stroke="${teal}" stroke-width="3"/><path d="M33 25 Q26 18 34 12 M44 25 Q38 18 45 12" stroke="${rgb(P.clay)}" stroke-width="3" fill="none"/>`)}
    ${panel('roast', cream, `${text(76, 28, 23, '원두 로스팅', teal)}`)}
    ${panel('hours', cream, `${text(52, 21, 16, '매일 열어요', teal)}${text(52, 44, 19, '10:00–20:00')}${text(52, 66, 13, '포장 · 원두 판매', teal)}`)}
    ${panel('sacks', rgb(P.sand), `<path d="M3 7 H77 M3 65 H77" stroke="${walnut}" stroke-width="3"/>${text(40, 31, 17, '생두')}${text(40, 51, 11, 'FRESH BEANS', teal)}`)}
    ${panel('recycle', rgb(P.sage), `<path d="M30 8 L44 28 H35 L29 20 L20 34 H10Z M47 31 L57 48 H34 V39 H44 L38 30Z M29 53 H8 L19 34 L26 39 L20 46 H32Z" fill="${cream}"/>`)}
    ${panel('back', cream, `${text(112, 28, 21, '골목에 퍼지는 커피 향', teal)}`)}
    ${panel('poster', cream, `<rect x="4" y="4" width="136" height="112" rx="3" fill="none" stroke="${gold}" stroke-width="3"/>${text(72, 30, 20, '오늘도 한 잔', teal)}<path d="M45 49 H91 L84 79 H52Z" fill="${rgb(P.clay)}"/><path d="M55 83 H84 V99 H55Z" fill="${teal}"/><path d="M91 52 Q110 49 105 66 H89" fill="none" stroke="${rgb(P.clay)}" stroke-width="4"/>${text(72, 111, 11, '직접 볶고 정성껏 내려요', teal)}`)}
    ${panel('side', teal, `${text(128, 36, 28, '로스터리 카페', cream)}`)}
  </svg>`, 512, 512);
}

function label(name, x, y, z, w, h, facing = '+z') {
  const part = decal(M.print, x, y, z, w, h, facing), [u, v, a, b] = CELL[name];
  part.uvs = part.uvs.map((n, i) => (i % 2 ? v + n * b : u + n * a) / 512);
  return part;
}

function face(facing, plane) {
  const isX = facing.endsWith('x'), sign = facing.startsWith('-') ? -1 : 1;
  const at = (u, y, o) => isX ? [plane + sign * o, y, -sign * u] : [sign * u, y, plane + sign * o];
  return {
    box(m, u, y, o, w, h, d) { return box(m, ...at(u, y, o), ...(isX ? [d, h, w] : [w, h, d])); },
    glass(u, y, o, w, h) { return decal(M.glass, ...at(u, y, o), w, h, facing); },
    label(name, u, y, o, w, h) { return label(name, ...at(u, y, o), w, h, facing); },
  };
}

function windowAt(f, u, y, w, h, scene = 'room', split = true) {
  f.box(M.wood, u, y, 0.027, w + 0.07, h + 0.06, 0.05);
  f.box(M.ivory, u, y, 0.050, w, h, 0.050);
  f.glass(u, y, 0.077, w - 0.09, h - 0.09);
  if (scene) f.label(scene, u, y, 0.079, w - 0.11, h - 0.11);
  if (split) f.box(M.teal, u, y, 0.089, 0.025, h - 0.075, 0.025);
  f.box(M.paving, u, y - h / 2 - 0.028, 0.057, w + 0.14, 0.075, 0.18);
  f.box(M.ivory, u, y + h / 2 + 0.024, 0.036, w + 0.09, 0.04, 0.10);
}

// A tapered kit cylinder: correct the side normals and bounds after tapering.
function taper(m, x, bottom, z, r0, r1, h, { seg = 12, caps = true, shift = 0 } = {}) {
  const part = cylinder(m, x, bottom + h / 2, z, 1, h, { seg, res: 10, caps });
  for (let i = 0; i < part.positions.length; i += 3) {
    const t = (part.positions[i + 1] - bottom) / h;
    const dx = part.positions[i] - x, dz = part.positions[i + 2] - z;
    part.positions[i] = x + dx * (r0 + (r1 - r0) * t) + shift * t;
    part.positions[i + 2] = z + dz * (r0 + (r1 - r0) * t);
    if (Math.abs(part.normals[i + 1]) < 0.5) {
      const ny = (r0 - r1) / h - dx * shift / h, len = Math.hypot(dx, ny, dz);
      part.normals.splice(i, 3, dx / len, ny / len, dz / len);
    }
  }
  part.box = {
    min: [Math.min(x - r0, x + shift - r1), bottom, z - Math.max(r0, r1)],
    max: [Math.max(x + r0, x + shift + r1), bottom + h, z + Math.max(r0, r1)],
  };
  return part;
}

// Kit cylinders repeat the center of each cap for every segment. Weld identical
// attributes and remove their collapsed triangles before baking and export.
function compactParts() {
  for (const part of allParts()) {
    const unique = new Map(), remap = [], positions = [], normals = [], uvs = [];
    for (let i = 0; i < part.positions.length / 3; i++) {
      const p = part.positions.slice(i * 3, i * 3 + 3);
      const n = part.normals.slice(i * 3, i * 3 + 3);
      const uv = part.uvs.slice(i * 2, i * 2 + 2);
      const key = [...p, ...n, ...uv].map((v) => Math.round(v * 1e6)).join(',');
      if (!unique.has(key)) {
        unique.set(key, positions.length / 3);
        positions.push(...p); normals.push(...n); uvs.push(...uv);
      }
      remap.push(unique.get(key));
    }
    const indices = [];
    for (let i = 0; i < part.indices.length; i += 3) {
      const [a, b, c] = part.indices.slice(i, i + 3).map((v) => remap[v]);
      if (a !== b && b !== c && c !== a) indices.push(a, b, c);
    }
    Object.assign(part, { positions, normals, uvs, indices });
  }
}

function plant(x, z, height = 0.8, flowers = false) {
  const bottom = 0.24;
  taper(M.clay, x, bottom, z, 0.12, 0.17, 0.27, { seg: 8 });
  cylinder(M.ivory, x, bottom + 0.255, z, 0.175, 0.045, { seg: 8, res: 10 });
  cylinder(M.soil, x, bottom + 0.28, z, 0.14, 0.008, { seg: 8, res: 10 });
  box(M.wood, x, (bottom + 0.28 + height - 0.08) / 2, z, 0.028, height - bottom - 0.36, 0.028);
  for (const [dx, dz, dy, size] of [[-0.07, 0.01, 0.12, 0.22], [0.07, 0.015, 0.08, 0.23], [0, -0.055, 0, 0.25]]) {
    roundedBox(M.leaf, x + dx, height - dy, z + dz, size, 0.22, size, 0.09, { res: 10, seg: 1 });
  }
  if (flowers) for (const dx of [-0.07, 0.06]) {
    cylinder(M.blush, x + dx, height + 0.10, z + 0.03, 0.055, 0.035, { seg: 6, res: 10 });
    cylinder(M.light, x + dx, height + 0.122, z + 0.03, 0.018, 0.015, { seg: 6, res: 10 });
  }
}

function rooftopCup(H) {
  const x = -0.87, z = -0.325;
  cylinder(M.wood, x, 3.32, z, 1.045, 0.16, { seg: 16, res: 10 });
  cylinder(M.ivory, x, 3.435, z, 1.08, 0.07, { seg: 16, bevel: 0.012, res: 10 });
  taper(M.ivory, x, 3.47, z, 0.56, 0.80, 0.92, { seg: 16 });
  cylinder(M.brass, x, 4.39, z, 0.82, 0.065, { seg: 16, res: 10 });
  cylinder(M.teal, x, 4.438, z, 0.77, 0.045, { seg: 16, res: 10 });
  cylinder(M.coffee, x, 4.464, z, 0.66, 0.014, { seg: 16, res: 10 });
  // Rectangular ceramic handle, kept on the original right side of the cup.
  roundedBox(M.ivory, -0.035, 3.67, z, 0.60, 0.10, 0.13, 0.04, { seg: 1, res: 10 });
  roundedBox(M.ivory, 0.025, 4.22, z, 0.48, 0.10, 0.13, 0.04, { seg: 1, res: 10 });
  roundedBox(M.ivory, 0.218, 3.945, z, 0.10, 0.57, 0.13, 0.04, { seg: 1, res: 10 });
  cylinder(M.teal, x, 4.528, z, 0.57, 0.114, { seg: 16, res: 10 });
  taper(M.clay, x, 4.585, z, 0.29, 0.55, 0.59, { seg: 12 });
  cylinder(M.wood, x, 5.179, z, 0.56, 0.035, { seg: 12, res: 10 });
  cylinder(M.coffee, x, 5.201, z, 0.48, 0.012, { seg: 12, res: 10 });
  // Three joined, gently bending facets of steam; the tip fixes the catalog height.
  taper(M.ivory, x, 5.205, z, 0.16, 0.22, 0.20, { seg: 8, shift: -0.025 });
  taper(M.ivory, x - 0.025, 5.405, z, 0.22, 0.13, 0.235, { seg: 8, shift: 0.04 });
  taper(M.ivory, x + 0.015, 5.64, z, 0.13, 0.005, H - 5.64, { seg: 8, shift: -0.035 });
}

function entrance(row) {
  const front = row.entrance.z, x = row.entrance.x;
  // A glazed, low porch joins the original recessed façade to the catalog entrance.
  box(M.paving, x, 0.275, 1.77, 1.12, 0.07, 1.36);
  box(M.paving, x, 0.215, front - 0.13, 1.14, 0.19, 0.26);
  box(M.wood, x, 0.323, front - 0.19, 1.02, 0.025, 0.38);
  box(M.brass, x, 0.321, front - 0.012, 0.98, 0.012, 0.024);
  for (const sign of [-1, 1]) {
    const f = face(sign > 0 ? '+x' : '-x', x + sign * 0.52);
    f.box(M.teal, -sign * 1.77, 1.28, 0, 1.35, 1.94, 0.055);
    f.glass(-sign * 1.77, 1.36, 0.030, 1.22, 1.63);
    f.box(M.teal, -sign * 1.77, 1.36, 0.041, 0.035, 1.67, 0.025);
    f.box(M.ivory, -sign * 1.77, 0.54, 0.04, 1.26, 0.055, 0.035);
  }
  box(M.ivory, x, 1.285, front - 0.047, 1.08, 1.95, 0.085);
  box(M.teal, x, 1.285, front - 0.014, 0.96, 1.86, 0.022);
  decal(M.glass, x, 1.40, front - 0.001, 0.83, 1.52, '+z');
  box(M.teal, x, 0.61, front - 0.005, 0.86, 0.055, 0.01);
  box(M.brass, x, 1.05, front - 0.004, 0.58, 0.037, 0.008);
  box(M.steel, x, 0.43, front - 0.004, 0.85, 0.12, 0.008);
  label('open', x, 1.86, front - 0.0005, 0.43, 0.172);
  label('hours', x, 1.45, front - 0.0005, 0.36, 0.277);
  label('number', x, 2.17, front - 0.0005, 0.30, 0.15);
  box(M.wood, x, 2.285, 1.77, 1.15, 0.07, 1.36);
  box(M.teal, x, 2.33, 1.77, 1.12, 0.02, 1.36);
  for (let i = 0; i < 7; i++) {
    const stripeX = x - 0.48 + i * 0.16, material = i % 3 === 1 ? M.ivory : M.teal;
    if (material === M.ivory) box(material, stripeX, 2.344, 1.77, 0.16, 0.012, 1.32);
    box(material, stripeX, 2.278, front - 0.019, 0.16, 0.08, 0.028);
  }
  for (const sign of [-1, 1]) {
    box(M.dark, x + sign * 0.45, 2.12, front - 0.08, 0.05, 0.13, 0.09);
    box(M.light, x + sign * 0.45, 2.055, front - 0.06, 0.115, 0.075, 0.11);
  }
}

function roaster() {
  roundedBox(M.brick, 1.56, 0.41, -0.82, 1.12, 0.34, 1.04, 0.025, { seg: 1, res: 10, uv: 1 });
  box(M.wood, 1.56, 0.61, -0.82, 1.16, 0.06, 1.08);
  for (const x of [1.23, 1.85]) box(M.dark, x, 0.80, -0.82, 0.08, 0.33, 0.58);
  cylinder(M.clay, 1.54, 1.17, -0.82, 0.40, 0.74, { axis: 'z', seg: 12, res: 10 });
  for (const z of [-1.19, -0.44]) cylinder(M.brass, 1.54, 1.17, z, 0.41, 0.05, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.dark, 1.54, 1.17, -0.408, 0.275, 0.025, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.brass, 1.54, 1.17, -0.382, 0.22, 0.025, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.wood, 1.54, 1.17, -0.354, 0.055, 0.065, { axis: 'z', seg: 8, res: 10 });
  box(M.dark, 1.54, 0.98, -0.336, 0.32, 0.04, 0.05);
  cylinder(M.brass, 1.54, 0.82, -0.24, 0.29, 0.08, { seg: 12, res: 10 });
  cylinder(M.coffee, 1.54, 0.865, -0.24, 0.25, 0.01, { seg: 12, res: 10 });
  taper(M.brass, 1.44, 1.48, -0.84, 0.12, 0.28, 0.52, { seg: 10 });
  cylinder(M.coffee, 1.44, 2.002, -0.84, 0.245, 0.012, { seg: 10, res: 10 });
  cylinder(M.wood, 1.96, 1.97, -1.10, 0.092, 2.66, { seg: 8, res: 10 });
  for (const y of [0.80, 2.50, 3.25]) cylinder(M.steel, 1.96, y, -1.10, 0.108, 0.045, { seg: 8, res: 10 });
  taper(M.clay, 1.96, 3.30, -1.10, 0.19, 0.04, 0.22, { seg: 8 });
  box(M.steel, 1.86, 1.50, -0.81, 0.25, 0.07, 0.12);
  box(M.teal, 2.01, 1.37, -0.73, 0.18, 0.33, 0.16);
  for (const y of [1.31, 1.42]) cylinder(M.brass, 2.01, y, -0.64, 0.032, 0.025, { seg: 8, axis: 'z', res: 10 });
  label('roast', 1.56, 0.43, -0.295, 0.93, 0.245);
  roundedBox(M.sand, 1.18, 0.55, -1.66, 0.46, 0.62, 0.36, 0.065, { seg: 1, res: 10 });
  label('sacks', 1.18, 0.56, -1.477, 0.35, 0.315);
  label('sacks', 1.18, 0.56, -1.843, 0.35, 0.315, '-z');
}

function parasol() {
  const x = 1.57, z = 1.06, radius = 0.74, top = 2.48, rim = 2.09;
  cylinder(M.wood, x, 1.38, z, 0.035, 2.28, { seg: 8, res: 10 });
  cylinder(M.wood, x, 0.31, z, 0.16, 0.14, { seg: 10, res: 10 });
  cylinder(M.ivory, x, 0.91, z, 0.47, 0.08, { seg: 12, bevel: 0.012, res: 10 });
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, b = (i + 1) * Math.PI / 6;
    const pa = [x + Math.cos(a) * radius, rim, z + Math.sin(a) * radius];
    const pb = [x + Math.cos(b) * radius, rim, z + Math.sin(b) * radius];
    const normal = (t) => [Math.cos(t) * 0.466, 0.885, Math.sin(t) * 0.466];
    allParts().push({ material: i % 3 === 0 ? M.mint : M.teal,
      positions: [x, top, z, ...pb, ...pa], normals: [...normal((a + b) / 2), ...normal(b), ...normal(a)],
      uvs: [0.5, 0, 1, 1, 0, 1], indices: [0, 1, 2],
      box: { min: [Math.min(x, pa[0], pb[0]), rim, Math.min(z, pa[2], pb[2])], max: [Math.max(x, pa[0], pb[0]), top, Math.max(z, pa[2], pb[2])] },
    });
    const mid = (a + b) / 2, len = 2 * radius * Math.sin(Math.PI / 12);
    const p = box(i % 3 === 0 ? M.mint : M.teal, x + Math.cos(mid) * radius * Math.cos(Math.PI / 12), rim - 0.028, z + Math.sin(mid) * radius * Math.cos(Math.PI / 12), len, 0.06, 0.025);
    transform(p, { rotY: 90 - mid * 180 / Math.PI, about: [x + Math.cos(mid) * radius * Math.cos(Math.PI / 12), rim - 0.028, z + Math.sin(mid) * radius * Math.cos(Math.PI / 12)] });
  }
  cylinder(M.brass, x, top + 0.025, z, 0.06, 0.065, { seg: 8, res: 10 });
  for (const [sx, sz] of [[0.98, 0.92], [2.18, 1.23]]) {
    cylinder(M.wood, sx, 0.48, sz, 0.055, 0.48, { seg: 8, res: 10 });
    cylinder(M.wood, sx, 0.27, sz, 0.16, 0.06, { seg: 8, res: 10 });
    cylinder(M.teal, sx, 0.735, sz, 0.19, 0.055, { seg: 10, res: 10 });
  }
  cylinder(M.ivory, 1.78, 1.01, 1.09, 0.065, 0.12, { seg: 8, res: 10 });
  cylinder(M.coffee, 1.78, 1.074, 1.09, 0.049, 0.008, { seg: 8, res: 10 });
}

export default async function make(row) {
  roundedBox(M.paving, 0, 0.06, 0, row.w, 0.12, row.d, 0.018, { seg: 1, res: 10, uv: 1.25 });
  box(M.paving, 0, 0.18, 0, 5.04, 0.12, 4.64, { uv: 1.25, res: 1 });
  box(M.wood, -0.87, 0.385, -0.325, 2.98, 0.29, 3.03, { uv: 1.2 });
  box(M.wall, -0.87, 1.825, -0.325, 2.90, 2.59, 2.95, { uv: 1.3, res: 0.8 });
  // The original two broad belt courses and the low, flat, brown roof.
  box(M.wood, -0.87, 2.17, -0.325, 3.00, 0.07, 3.05);
  box(M.teal, -0.87, 2.24, -0.325, 3.02, 0.075, 3.07);
  roundedBox(M.wood, -0.87, 3.20, -0.325, 3.08, 0.16, 3.11, 0.025, { seg: 1, res: 10, uv: 1.3 });
  box(M.ivory, -0.87, 3.105, -0.325, 3.00, 0.045, 3.04);
  for (const x of [-2.265, 0.525]) {
    box(M.ivory, x, 1.31, 1.16, 0.09, 1.55, 0.06);
    box(M.ivory, x, 2.76, 1.16, 0.09, 0.69, 0.06);
  }
  const front = face('+z', 1.15), back = face('-z', -1.80);
  const left = face('-x', -2.32), right = face('+x', 0.58);
  windowAt(front, -1.79, 1.30, 0.68, 1.18, 'display', false);
  windowAt(front, -0.88, 1.30, 0.77, 1.18, 'brew', false);
  windowAt(front, -1.80, 2.90, 0.53, 0.43, null, false);
  windowAt(front, 0.06, 2.90, 0.53, 0.43, null, false);
  cylinder(M.brass, -0.87, 2.90, 1.202, 0.22, 0.065, { seg: 12, axis: 'z', res: 10 });
  label('cup', -0.87, 2.90, 1.237, 0.39, 0.39);
  roundedBox(M.wood, -0.87, 2.46, 1.215, 2.79, 0.38, 0.11, 0.025, { seg: 1, res: 10 });
  label('name', -0.87, 2.46, 1.274, 2.68, 0.335);
  // Muted striped awning, with a real edge and two supporting brackets.
  for (let i = 0; i < 12; i++) {
    const x = -2.16 + i * 0.235;
    const p = box(i % 3 === 0 ? M.ivory : M.teal, x, 2.065, 1.47, 0.235, 0.035, 0.60);
    transform(p, { rotX: 9, about: [x, 2.065, 1.47] });
    box(i % 3 === 0 ? M.ivory : M.teal, x, 1.985, 1.762, 0.235, 0.09, 0.035);
  }
  for (const x of [-2.10, -0.48]) box(M.wood, x, 1.93, 1.40, 0.045, 0.09, 0.46);
  // A supported flower box dresses the display sill without hiding the coffee.
  roundedBox(M.teal, -1.79, 0.61, 1.25, 0.80, 0.17, 0.24, 0.018, { seg: 1, res: 10 });
  box(M.soil, -1.79, 0.697, 1.25, 0.71, 0.012, 0.17);
  roundedBox(M.leaf, -1.79, 0.747, 1.25, 0.73, 0.10, 0.17, 0.04, { seg: 1, res: 10 });
  for (const x of [-2.05, -1.53]) box(M.wood, x, 0.54, 1.245, 0.055, 0.20, 0.24);
  for (const [i, x] of [-2.04, -1.79, -1.54].entries()) {
    box(M.leaf, x, 0.79, 1.25, 0.018, 0.14, 0.018);
    cylinder(i % 2 ? M.light : M.blush, x, 0.868, 1.25, 0.061, 0.034, { seg: 6, res: 10 });
    cylinder(M.brass, x, 0.889, 1.25, 0.022, 0.012, { seg: 6, res: 10 });
  }
  windowAt(back, 1.72, 1.35, 0.80, 1.35, 'brew');
  windowAt(back, 0.04, 1.35, 0.76, 1.35);
  windowAt(back, 1.72, 2.82, 0.65, 0.51, null);
  windowAt(back, 0.04, 2.82, 0.65, 0.51, null);
  windowAt(left, -0.88, 1.35, 0.91, 1.35, 'display');
  windowAt(left, 0.49, 1.35, 0.91, 1.35);
  windowAt(right, 0.88, 2.82, 0.65, 0.51, null);
  windowAt(right, -0.40, 1.33, 0.63, 1.22, 'brew', false);
  label('side', 0.644, 2.49, -0.36, 1.64, 0.36, '+x');
  label('back', -0.87, 2.40, -1.806, 1.98, 0.335, '-z');
  entrance(row);
  rooftopCup(row.h);
  roaster();
  parasol();
  // Menu board keeps the entrance landing clear.
  const board = box(M.wood, -1.20, 0.85, 1.99, 0.48, 0.82, 0.065);
  transform(board, { rotX: -9, about: [-1.20, 0.85, 1.99] });
  const menu = label('menu', -1.20, 0.85, 2.025, 0.41, 0.70);
  transform(menu, { rotX: -9, about: [-1.20, 0.85, 1.99] });
  for (const x of [-1.39, -1.01]) {
    for (const [z, angle] of [[1.94, -9], [1.70, 13]]) {
      const leg = box(M.wood, x, 0.67, z, 0.045, 0.87, 0.045);
      transform(leg, { rotX: angle, about: [x, 0.67, z] });
    }
  }
  box(M.brass, -1.20, 1.27, 1.93, 0.50, 0.035, 0.07);
  plant(-2.03, 1.92, 0.90, true);
  plant(0.76, 2.00, 0.77);
  // A short bench at the back: four planted feet, slats, and a supported back.
  for (const x of [-1.46, -0.40]) {
    for (const z of [-2.00, -2.23]) box(M.teal, x, 0.43, z, 0.05, 0.38, 0.05);
    box(M.teal, x, 0.72, -1.98, 0.05, 0.64, 0.05);
  }
  for (const z of [-2.01, -2.12, -2.23]) box(M.wood, -0.93, 0.65, z, 1.35, 0.065, 0.09, { uv: 0.8 });
  for (const y of [0.82, 1.00]) box(M.wood, -0.93, y, -1.98, 1.35, 0.12, 0.055, { uv: 0.8 });
  box(M.sage, 0.21, 0.53, -2.09, 0.32, 0.58, 0.33);
  box(M.dark, 0.21, 0.84, -2.09, 0.35, 0.055, 0.35);
  label('recycle', 0.21, 0.58, -2.258, 0.23, 0.23, '-z');
  // Wall-mounted condenser, brackets, and its protected service pipe.
  for (const z of [-1.23, -0.66]) box(M.steel, 0.77, 0.74, z, 0.37, 0.05, 0.06);
  roundedBox(M.ivory, 0.79, 1.01, -0.94, 0.31, 0.49, 0.76, 0.025, { seg: 1, res: 10 });
  label('fan', 0.948, 1.01, -0.94, 0.70, 0.44, '+x');
  box(M.ivory, 0.638, 1.33, -1.39, 0.045, 1.42, 0.045);
  // Downpipes connect the flat roof to the deck and have visible wall clips.
  for (const [x, z] of [[-2.375, -1.68], [0.49, -1.87]]) {
    cylinder(M.teal, x, 1.70, z, 0.035, 2.92, { seg: 8, res: 10 });
    for (const y of [0.48, 1.54, 2.86]) box(M.steel, x, y, z, 0.095, 0.03, 0.09);
    box(M.teal, x, 3.16, z, 0.14, 0.07, 0.13);
    box(M.teal, x, 0.28, z - 0.05, 0.07, 0.07, 0.15);
  }
  cylinder(M.teal, -0.94, 3.17, -1.90, 0.035, 2.88, { axis: 'x', seg: 8, res: 10 });
  box(M.teal, -2.375, 3.16, -1.79, 0.07, 0.07, 0.26);
  box(M.paving, 0.11, 3.325, -1.34, 0.60, 0.09, 0.60);
  cylinder(M.steel, 0.11, 3.61, -1.34, 0.25, 0.48, { seg: 10, res: 10 });
  for (const y of [3.40, 3.80]) cylinder(M.ivory, 0.11, y, -1.34, 0.26, 0.035, { seg: 10, res: 10 });
  cylinder(M.steel, 0.11, 3.875, -1.34, 0.21, 0.04, { seg: 10, res: 10 });
  box(M.steel, -2.02, 3.43, -1.40, 0.29, 0.30, 0.31);
  box(M.wood, -2.02, 3.595, -1.40, 0.40, 0.04, 0.40);
  for (const y of [3.35, 3.43, 3.51]) box(M.dark, -2.02, y, -1.239, 0.22, 0.025, 0.012);
  compactParts();
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Café exceeds the town budget: ${points} points`);
  return {
    materials: [
      { name: 'Cream lime plaster', texture: 0 }, { name: 'Warm jointed paving and stone sills', texture: 1 },
      { name: 'Walnut roof, shop fittings and bench', texture: 2 }, { name: 'Opaque sky glass with curtain edges', texture: 3 },
      { name: 'Korean shop sign and café window drawings', texture: 4 }, { name: 'Roaster plinth brickwork', texture: 5 },
      { name: 'Ivory ceramic and window frames', color: linear(P.ivory) }, { name: 'Muted teal paint and canvas', color: linear(C.teal) },
      { name: 'Mint parasol panels', color: linear(P.mint) }, { name: 'Terracotta and copper', color: linear(P.clay) },
      { name: 'Warm brass fittings', color: linear(P.brass) }, { name: 'Matte steel', color: linear(P.steel) },
      { name: 'Charcoal hinges and grilles', color: linear(P.charcoal) }, { name: 'Soft green leaves', color: linear(C.leaf) },
      { name: 'Sage recycling bin', color: linear(P.sage) }, { name: 'Potting soil', color: linear(C.earth) },
      { name: 'Roasted coffee', color: linear(C.coffee) }, { name: 'Warm door lights', color: linear(P.butter) },
      { name: 'Blush flowers', color: linear(P.blush) }, { name: 'Kraft coffee sack', color: linear(P.sand) },
    ],
    textures: [
      await plasterTexture(P.cream, { size: 256, seed: 910071 }),
      await concreteTexture(mix(P.sand, P.ivory, 0.48), { joint: 0.5, size: 128, seed: 121071 }),
      await woodTexture('walnut', { size: 128, marks: false, seed: 3071 }),
      await glassTexture({ size: 128, tint: mix(P.sky, P.teal, 0.10), curtain: P.ivory, seed: 111071 }),
      await atlas(),
      await brickTexture(mix(P.clay, P.cream, 0.26), { size: 128, rows: 8, mortar: P.cream, seed: 81071 }),
    ],
    bake: { rays: 48, far: 1.2, strength: 0.34 },
  };
}

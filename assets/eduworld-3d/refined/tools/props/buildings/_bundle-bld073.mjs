// C07 tailor and hanbok shops. The original one-storey hipped roof and the
// two-storey parapet/roof-room variant are retained from the shared C07 shell.
import { allParts, box, cylinder } from '../../kit.mjs';
import { PALETTE as P, drawing, roofTexture } from '../../style.mjs';
import makeC07Shell from './_bundle-bld074.mjs';

const rgb = (c) => [...c.map((v) => Math.pow(v / 255, 2.2)), 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));

function shopAtlas() {
  const panels = [
    ['한복점', '한복 대여 · 맞춤 · 돌잔치', P.teal, false],
    ['한복 맞춤 · 대여', '어린이 한복 · 전통 의상', P.clay, false],
    ['정장점', '맞춤 · 수선 · 정장 대여', P.navy, true],
    ['맞춤양복 · 2층 쇼룸', '예약 상담 · 학생복 수선', P.teal, true],
  ];
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="${hex(P.ivory)}"/><g font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle">`;
  for (let i = 0; i < panels.length; i++) {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 96;
    const [name, subtitle, color, suit] = panels[i];
    svg += `<g transform="translate(${x},${y})"><rect width="256" height="96" fill="${hex(color)}"/><rect x="5" y="5" width="246" height="86" rx="5" fill="none" stroke="${hex(P.ivory)}" stroke-width="2"/>`;
    if (suit) {
      svg += `<path d="M20 31 L37 17 L51 28 L65 17 L81 31 L70 43 L65 38 L65 69 L36 69 L36 38 L30 43 Z" fill="${hex(P.ivory)}"/><path d="M48 28 L43 40 L50 48 L57 40 L51 28 M50 48 L50 67" fill="${hex(P.brass)}" stroke="${hex(P.brass)}" stroke-width="3"/>`;
    } else {
      svg += `<path d="M30 27 L43 17 L56 27 L69 22 L79 34 L67 43 L63 39 L63 51 L37 51 L37 39 L32 43 L23 34 Z" fill="${hex(P.ivory)}"/><path d="M36 53 Q50 49 64 53 L78 76 Q50 84 22 76 Z" fill="${hex(P.peach)}"/><path d="M50 28 L47 41 L54 45" fill="none" stroke="${hex(P.brass)}" stroke-width="3"/>`;
    }
    svg += `<text x="165" y="43" font-size="${name.length > 8 ? 23 : 30}" fill="${hex(P.ivory)}">${name}</text><path d="M101 56 H235" stroke="${hex(P.brass)}"/><text x="167" y="76" font-size="13" fill="${hex(P.ivory)}">${subtitle}</text></g>`;
  }
  for (let i = 0; i < 4; i++) {
    const x = i * 64;
    svg += `<rect x="${x + 2}" y="194" width="60" height="28" rx="3" fill="${hex(i < 2 ? P.clay : P.navy)}"/><text x="${x + 32}" y="214" font-size="17" fill="${hex(P.ivory)}">${i < 2 ? '한복' : '정장'} ${i % 2 + 1}</text>`;
  }
  svg += `<rect x="258" y="194" width="124" height="28" rx="3" fill="${hex(P.teal)}"/><text x="320" y="214" font-size="20" fill="${hex(P.ivory)}">영업중</text><text x="448" y="214" font-size="19" fill="${hex(P.navy)}">맞춤 · 수선</text><text x="448" y="247" font-size="19" fill="${hex(P.clay)}">한복 · 대여</text><text x="320" y="247" font-size="19" fill="${hex(P.navy)}">새 옷 입고</text><text x="128" y="247" font-size="18" fill="${hex(P.navy)}">우리 동네 옷가게</text></g></svg>`;
  return svg;
}

function polygon(material, points, z) {
  const P2 = points.map(([x, y]) => [x, y, z]);
  const center = [P2.reduce((s, p) => s + p[0], 0) / P2.length,
    P2.reduce((s, p) => s + p[1], 0) / P2.length, z];
  const positions = [...P2.flat(), ...center];
  const normals = Array.from({ length: P2.length + 1 }, () => [0, 0, 1]).flat();
  const uvs = [...P2.flatMap(([x, y]) => [x, y]), center[0], center[1]];
  const indices = [];
  for (let i = 0; i < P2.length; i++) indices.push(P2.length, i, (i + 1) % P2.length);
  const xs = P2.map((p) => p[0]), ys = P2.map((p) => p[1]);
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [Math.min(...xs), Math.min(...ys), z], max: [Math.max(...xs), Math.max(...ys), z] } });
}

function hanbokDisplay(M, x, cy, z, scale, skirtMaterial, jacketMaterial) {
  const skirt = [[-0.15, 0.04], [0.15, 0.04], [0.22, -0.04], [0.42, -0.42], [-0.42, -0.42], [-0.22, -0.04]];
  polygon(M[skirtMaterial], skirt.map(([u, v]) => [x + u * scale, cy + v * scale]), z);
  const jacket = [[-0.18, 0.13], [-0.38, 0.25], [-0.3, 0.37], [-0.13, 0.29], [-0.12, 0.44],
    [0.12, 0.44], [0.13, 0.29], [0.3, 0.37], [0.38, 0.25], [0.18, 0.13], [0.1, 0.17], [0, 0.02], [-0.1, 0.17]];
  polygon(M[jacketMaterial], jacket.map(([u, v]) => [x + u * scale, cy + v * scale]), z + 0.004);
  box(M.brass, x, cy + 0.22 * scale, z + 0.009, 0.25 * scale, 0.026 * scale, 0.009);
  box(M.trim, x, cy + 0.155 * scale, z + 0.01, 0.16 * scale, 0.022 * scale, 0.009);
  for (const s of [-1, 1]) {
    box(M.brass, x + s * 0.055 * scale, cy + 0.1 * scale, z + 0.011, 0.018 * scale, 0.018 * scale, 0.008);
    box(M.trim, x + s * 0.18 * scale, cy - 0.17 * scale, z + 0.007, 0.018 * scale, 0.24 * scale, 0.008);
  }
}

function addHanbokDisplays(M, row, B, W, F, cx) {
  const lowerY = 1.155;
  for (const x of [cx - W * 0.31, cx + W * 0.3]) {
    hanbokDisplay(M, x - 0.32, lowerY, F + 0.122, 0.66, 'accent', 'trim');
    hanbokDisplay(M, x + 0.32, lowerY, F + 0.122, 0.66, 'peach', 'accent');
  }
  if (B) {
    for (const x of [cx - W * 0.24, cx, cx + W * 0.23]) {
      hanbokDisplay(M, x - 0.29, 3.555, F + 0.122, 0.5, 'peach', 'accent');
      hanbokDisplay(M, x + 0.29, 3.555, F + 0.122, 0.5, 'accent', 'trim');
    }
  }
  // A traditional outfit on the existing outside clothes rail makes the shop
  // type legible from the street without changing the storefront silhouette.
  const railX = cx - W * 0.32;
  hanbokDisplay(M, railX, 1.005, F + 0.62, 0.82, 'peach', 'trim');
}

function placeMaterial(materials, name, color) {
  const material = materials.find((m) => m.name === name);
  if (material) material.color = rgb(color);
}

export default async function make(row) {
  const B = row.short.includes('-b-');
  const hanbok = row.name.includes('한복');
  const baseRow = hanbok ? row : { ...row, short: row.short.replace('-04-', '-07-') };
  const built = await makeC07Shell(baseRow);
  const { materials, textures } = built;
  const cx = B ? -0.1375 : 0;
  const W = row.w - (B ? 0.775 : 0.5);
  const D = row.d - (B ? 1.575 : 1.13);
  const cz = B ? -0.5375 : -0.315;
  const F = cz + D / 2;
  const wall = hanbok
    ? (B ? mix(P.mint, P.cream, 0.3) : mix(P.ivory, P.peach, 0.18))
    : (B ? mix(P.peach, P.cream, 0.22) : P.cream);
  const fascia = hanbok
    ? (B ? P.clay : P.blush)
    : (B ? P.clay : P.sage);
  const door = hanbok
    ? (B ? P.navy : mix(P.teal, P.navy, 0.26))
    : (B ? mix(P.teal, P.navy, 0.4) : mix(P.teal, P.navy, 0.17));
  placeMaterial(materials, 'wall', wall);
  placeMaterial(materials, 'accent', fascia);
  placeMaterial(materials, 'door', door);
  textures[0] = await roofTexture(mix(P.navy, P.warmGrey, 0.2), { size: 256, rows: 9 });
  textures[3] = await drawing(shopAtlas(), 512, 256);

  const M = Object.fromEntries(materials.map((m, i) => [m.name, i]));
  if (hanbok) addHanbokDisplays(M, row, B, W, F, cx);

  if (B) {
    // Fine roof-edge fascia lands on the catalog side limits; the main flat
    // deck, parapet and raised hipped roof remain the original stepped form.
    for (const side of [-1, 1]) {
      box(M.roofEdge, side * (row.w / 2 - 0.05), 4.27, cz,
        0.1, 0.28, D + 0.4);
    }
  }
  // The rear downspout's short outlet finishes the exact rear footprint edge.
  cylinder(M.pipe, cx + W * 0.2, 0.04, -row.d / 2 + 0.04, 0.022, 0.08,
    { axis: 'z', seg: 8, res: 10 });

  return { materials, textures, bake: { strength: 0.15 } };
}

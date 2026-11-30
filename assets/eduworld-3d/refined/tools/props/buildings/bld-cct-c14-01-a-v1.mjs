import { box, roundedBox, cylinder, decal, allParts } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, roofTexture, paintTexture, glassTexture, drawing } from '../../style.mjs';

// A small neighbourhood bank in a familiar two-storey, low-hip-roof shell.
// The entrance stays at the catalog point on the +z wall; the generous roof eave
// shelters its original green canopy and shallow front steps.

const rgb = (c, k = 1) => [...c.map((v) => (v / 255) * k), 1];

function atlasDecal(material, cx, cy, cz, w, h, facing, cell) {
  const p = decal(material, cx, cy, cz, w, h, facing);
  const [u0, v0, u1, v1] = cell;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

function frontWindow({ x, y, z, w, h, pane, trim, stone, divisions = 1, sill = true, direction = 1 }) {
  const b = 0.055, face = z + direction * 0.018, facing = direction > 0 ? '+z' : '-z';
  const frameDepth = direction > 0 ? 0.07 : 0.04, frameOffset = direction > 0 ? 0.025 : 0.014;
  decal(pane, x, y, face, w - b * 2, h - b * 2, facing);
  for (const sx of [-1, 1]) box(trim, x + sx * (w / 2 - b / 2), y, face + direction * frameOffset, b, h, frameDepth);
  for (const sy of [-1, 1]) box(trim, x, y + sy * (h / 2 - b / 2), face + direction * frameOffset, w, b, frameDepth);
  if (divisions > 1) for (let i = 1; i < divisions; i++) {
    const xx = x - w / 2 + (w * i) / divisions;
    box(trim, xx, y, face + direction * frameOffset, 0.025, h - b * 2, frameDepth + 0.005);
  }
  box(trim, x, y, face + direction * frameOffset, w - b * 2, 0.025, frameDepth + 0.005);
  if (sill) box(stone, x, y - h / 2 - 0.052, z + direction * 0.055, w + 0.14, 0.085, 0.16);
}

function sideWindow({ x, y, z, w, h, pane, trim, stone, sign = 1 }) {
  const b = 0.05, faceX = x + sign * 0.018, facing = sign > 0 ? '+x' : '-x';
  decal(pane, faceX, y, z, w - b * 2, h - b * 2, facing);
  for (const sz of [-1, 1]) box(trim, faceX + sign * 0.025, y, z + sz * (w / 2 - b / 2), 0.07, h, b);
  for (const sy of [-1, 1]) box(trim, faceX + sign * 0.025, y + sy * (h / 2 - b / 2), z, 0.07, b, w);
  box(trim, faceX + sign * 0.034, y, z, 0.075, 0.025, w - b * 2);
  box(stone, x + sign * 0.055, y - h / 2 - 0.045, z, 0.16, 0.075, w + 0.12);
}

function roofFace(material, vertices, outward) {
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const n = unit(cross(vertices[1].map((x, i) => x - vertices[0][i]), vertices[2].map((x, i) => x - vertices[0][i])));
  const order = dot(n, outward) >= 0 ? vertices.map((_, i) => i) : vertices.map((_, i) => vertices.length - 1 - i);
  const P = vertices.flat(), N = vertices.flatMap(() => n), U = vertices.flatMap((v) => [v[0] / 0.9, v[2] / 0.9]);
  const I = [];
  for (let i = 1; i < order.length - 1; i++) I.push(order[0], order[i], order[i + 1]);
  const min = [0, 1, 2].map((k) => Math.min(...vertices.map((v) => v[k])));
  const max = [0, 1, 2].map((k) => Math.max(...vertices.map((v) => v[k])));
  allParts().push({ material, positions: P, normals: N, uvs: U, indices: I, box: { min, max } });
}

export default async function make({ w: W, d: D, h: H, entrance }) {
  const WALL = 0, ROOF = 1, AWNING = 2, GLASS = 3, LOBBY = 4, SIGN = 5;
  const TRIM = 6, STONE = 7, DOOR = 8, DARK = 9, STEEL = 10, BRASS = 11, LEAF = 12, POT = 13, WARM = 14;

  // The six shared textures: restrained plaster and slate, opaque glazing, and two small illustrated details.
  const wallTex = await plasterTexture(P.cream, { seed: 144, size: 256 });
  const roofTex = await roofTexture([91, 111, 119], { rows: 10, seed: 146, size: 256 });
  const awningTex = await paintTexture(P.sage, { seed: 147, size: 256 });
  const glassTex = await glassTexture({ tint: [174, 205, 215], curtain: [241, 234, 215], seed: 148, size: 128 });
  const lobbyTex = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="192">
    <rect width="256" height="192" fill="#b8d5df"/><rect y="18" width="256" height="118" fill="#dce7dc"/>
    <rect x="12" y="28" width="232" height="7" rx="3" fill="#fff8e8"/><rect x="25" y="51" width="206" height="10" rx="3" fill="#e8d8b7"/>
    <rect x="27" y="72" width="202" height="44" rx="4" fill="#c79b71"/><rect x="27" y="72" width="202" height="10" fill="#eed5ae"/>
    <rect x="44" y="47" width="42" height="25" rx="3" fill="#718d94"/><rect x="49" y="51" width="32" height="17" fill="#c6e0e1"/>
    <rect x="167" y="47" width="42" height="25" rx="3" fill="#718d94"/><rect x="172" y="51" width="32" height="17" fill="#c6e0e1"/>
    <circle cx="128" cy="49" r="14" fill="#f4e4b9"/><path d="M128 39v11l7 5" fill="none" stroke="#85765d" stroke-width="3"/>
    <rect y="130" width="256" height="62" fill="#d2c5aa"/><path d="M0 138h256" stroke="#fff5dc" stroke-width="6"/>
    <rect x="106" y="89" width="42" height="27" rx="2" fill="#566e79"/><rect x="111" y="93" width="32" height="17" fill="#b9d5dc"/>
    <rect x="109" y="113" width="36" height="3" fill="#594d42"/>
    <path d="M21 127h27l-4-23H26z" fill="#bb8c67"/><path d="M34 105V83m0 12-9-9m9 8 9-12" stroke="#537c62" stroke-width="5" fill="none"/>
    <path d="M201 28l40 38" stroke="#fff" stroke-width="4" opacity=".7"/><text x="128" y="159" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#77644e">상담 창구</text>
  </svg>`, 256, 192);
  const signTex = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#f3ead5"/>
    <rect x="7" y="7" width="498" height="121" rx="13" fill="#789679" stroke="#f6edda" stroke-width="6"/>
    <circle cx="62" cy="66" r="34" fill="#e8d39b"/><path d="M46 70h32M62 48v38" stroke="#71856b" stroke-width="7" stroke-linecap="round"/>
    <text x="286" y="76" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="54" font-weight="bold" fill="#fff8e8">한결은행</text>
    <text x="286" y="112" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#f5e6c4">우리 동네 금융 창구</text>
    <rect x="8" y="140" width="160" height="108" rx="10" fill="#fffaf0" stroke="#a99570" stroke-width="5"/>
    <text x="88" y="185" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="#5d6251">12-3</text><text x="88" y="222" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#8b7759">은행 지점</text>
    <rect x="176" y="140" width="160" height="108" rx="10" fill="#e5eadb" stroke="#a99570" stroke-width="5"/>
    <text x="256" y="187" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="32" fill="#557263">365</text><text x="256" y="222" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#665d4f">ATM</text>
    <rect x="344" y="140" width="160" height="108" rx="10" fill="#f5e4ce" stroke="#a99570" stroke-width="5"/>
    <text x="424" y="184" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#665d4f">영업중</text><text x="424" y="220" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#8b7759">09:00 - 16:00</text>
  </svg>`, 512, 256);

  const materials = [
    { name: 'Warm ivory lime plaster', texture: 0 },
    { name: 'Muted slate roof tiles', texture: 1 },
    { name: 'Sage painted canopy', texture: 2 },
    { name: 'Opaque reflective glass', texture: 3 },
    { name: 'Bank counter seen through glass', texture: 4 },
    { name: 'Korean branch signs and number plate', texture: 5 },
    { name: 'Ivory window trim', color: rgb(P.ivory) },
    { name: 'Warm stone', color: rgb([188, 179, 158]) },
    { name: 'Deep teal doors', color: rgb([91, 128, 125]) },
    { name: 'ATM screen and recesses', color: rgb([63, 81, 88]) },
    { name: 'Soft grey metal', color: rgb([156, 164, 164]) },
    { name: 'Brushed brass', color: rgb([208, 174, 108]) },
    { name: 'Leaf green', color: rgb([102, 139, 94]) },
    { name: 'Terracotta planters', color: rgb([189, 139, 109]) },
    { name: 'Warm lamp glow', color: rgb([247, 218, 150]) },
  ];
  const textures = [wallTex, roofTex, awningTex, glassTex, lobbyTex, signTex];

  // Building envelope, set precisely behind the catalog entrance at z=1.505.
  const front = entrance?.z ?? 1.505, back = -D / 2 + 0.065, bodyD = front - back, bodyZ = (front + back) / 2;
  const bodyW = W - 0.52, bodyH = 2.88, bodyY = 1.56;
  box(WALL, 0, bodyY, bodyZ, bodyW, bodyH, bodyD, { uv: 1.4, res: 0.75 });
  // Stone water table and a fine cornice just below the eaves.
  box(STONE, 0, 0.105, bodyZ, bodyW + 0.08, 0.21, bodyD + 0.02);
  box(TRIM, 0, 2.97, bodyZ, bodyW + 0.08, 0.10, bodyD + 0.05);

  // Low, broad four-sided hip roof preserves the original silhouette and full catalog footprint.
  const eaveY = 3.115, rise = 0.50, ridge = 1.28;
  box(ROOF, 0, 3.055, 0, W, 0.12, D, { uv: 1.1 });
  const edge = (x, z) => [x, eaveY, z], peak = (x) => [x, eaveY + rise, 0];
  roofFace(ROOF, [edge(-W / 2, D / 2), edge(W / 2, D / 2), peak(ridge / 2), peak(-ridge / 2)], [0, 0.5, 1]);
  roofFace(ROOF, [edge(W / 2, -D / 2), edge(-W / 2, -D / 2), peak(-ridge / 2), peak(ridge / 2)], [0, 0.5, -1]);
  roofFace(ROOF, [edge(W / 2, D / 2), edge(W / 2, -D / 2), peak(ridge / 2)], [1, 0.5, 0]);
  roofFace(ROOF, [edge(-W / 2, -D / 2), edge(-W / 2, D / 2), peak(-ridge / 2)], [-1, 0.5, 0]);
  // Ridge cap and restrained gutters; the cap reaches the exact catalog height.
  box(ROOF, 0, H - 0.045, 0, ridge + 0.12, 0.09, 0.13);
  for (const z of [-D / 2 + 0.04, D / 2 - 0.04]) {
    box(STEEL, 0, 3.035, z, W - 0.10, 0.055, 0.07);
  }

  // The original sage canopy, with simple brackets, rain edge and a warm pair of entry lights.
  const doorZ = front + 0.042;
  box(AWNING, 0, 2.29, front + 0.32, 2.48, 0.13, 0.72);
  box(TRIM, 0, 2.215, front + 0.646, 2.42, 0.035, 0.045);
  for (const sx of [-1, 1]) {
    box(STEEL, sx * 0.92, 2.15, front + 0.19, 0.045, 0.30, 0.045);
    box(STEEL, sx * 0.92, 2.02, front + 0.255, 0.045, 0.045, 0.20);
    box(WARM, sx * 0.58, 2.12, front + 0.065, 0.16, 0.10, 0.07);
  }
  // Generic branch board: no real bank branding.
  atlasDecal(SIGN, 0, 3.22, D / 2 - 0.071, 2.35, 0.40, '+z', [0, 0, 1, 0.52]);

  // Front windows: the ground-floor panes depict a softly lit teller counter;
  // upstairs panes retain the shared opaque sky-glass treatment.
  for (const sx of [-1, 1]) {
    frontWindow({ x: sx * 1.77, y: 0.99, z: front, w: 1.42, h: 1.08, pane: LOBBY, trim: TRIM, stone: STONE, divisions: 2 });
    frontWindow({ x: sx * 1.77, y: 2.43, z: front, w: 0.91, h: 0.72, pane: GLASS, trim: TRIM, stone: STONE, divisions: 2, sill: true });
  }

  // A single glazed door at the original entrance, brass pull, push rail, and generous threshold.
  box(TRIM, entrance?.x ?? 0, 1.145, doorZ, 0.94, 2.08, 0.10);
  box(DOOR, entrance?.x ?? 0, 1.13, doorZ + 0.035, 0.78, 1.91, 0.055);
  box(GLASS, entrance?.x ?? 0, 1.59, doorZ + 0.068, 0.59, 0.78, 0.018);
  box(TRIM, entrance?.x ?? 0, 1.16, doorZ + 0.082, 0.66, 0.035, 0.025);
  box(BRASS, 0.25, 1.18, doorZ + 0.105, 0.035, 0.25, 0.025);
  cylinder(BRASS, 0.25, 1.18, doorZ + 0.13, 0.04, 0.035, { axis: 'z', seg: 10, bevel: 0.006, res: 0.4 });
  box(STONE, 0, 0.09, front + 0.13, 1.18, 0.18, 0.30);
  box(STONE, 0, 0.035, front + 0.39, 1.34, 0.07, 0.38);

  // Compact 365 ATM tucked beside the door, within the original sheltered frontage.
  const atmX = 0.80, atmZ = front + 0.12;
  box(DOOR, atmX, 0.87, atmZ, 0.38, 1.62, 0.28);
  box(STEEL, atmX, 1.70, atmZ + 0.151, 0.31, 0.035, 0.035);
  box(DARK, atmX, 1.43, atmZ + 0.151, 0.29, 0.38, 0.035);
  box(GLASS, atmX, 1.44, atmZ + 0.174, 0.245, 0.31, 0.012);
  atlasDecal(SIGN, atmX, 1.44, atmZ + 0.182, 0.23, 0.29, '+z', [176 / 512, 140 / 256, 336 / 512, 248 / 256]);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    box(STEEL, atmX - 0.07 + c * 0.07, 1.02 - r * 0.075, atmZ + 0.165, 0.035, 0.026, 0.025);
  }
  box(BRASS, atmX, 0.77, atmZ + 0.16, 0.18, 0.045, 0.035);

  // Tiny number plate and hours marker on the entrance wall.
  box(TRIM, 2.39, 2.61, front + 0.035, 0.49, 0.29, 0.055);
  atlasDecal(SIGN, 2.39, 2.61, front + 0.066, 0.44, 0.25, '+z', [0, 140 / 256, 168 / 512, 248 / 256]);
  atlasDecal(SIGN, 1.77, 0.99, front + 0.043, 0.26, 0.18, '+z', [344 / 512, 140 / 256, 504 / 512, 248 / 256]);

  // Side and back windows retain the quiet, simple arrangement of the source building.
  for (const y of [0.98, 2.38]) for (const z of [-1.44, -0.12]) {
    sideWindow({ x: bodyW / 2, y, z, w: y < 1.5 ? 0.88 : 0.72, h: y < 1.5 ? 0.94 : 0.72, pane: GLASS, trim: TRIM, stone: STONE, sign: 1 });
    sideWindow({ x: -bodyW / 2, y, z, w: y < 1.5 ? 0.78 : 0.66, h: y < 1.5 ? 0.84 : 0.66, pane: GLASS, trim: TRIM, stone: STONE, sign: -1 });
  }
  for (const x of [-1.45, 1.45]) frontWindow({ x, y: 1.02, z: back, w: 0.95, h: 0.92, pane: GLASS, trim: TRIM, stone: STONE, divisions: 2, sill: false, direction: -1 });

  // Side-mounted air conditioner and its visible grille, set inside the roof footprint.
  box(TRIM, 2.81, 0.94, -0.78, 0.30, 0.57, 0.78);
  box(STEEL, 2.94, 0.94, -0.78, 0.03, 0.43, 0.62);
  for (let i = 0; i < 5; i++) box(DARK, 2.951, 0.78 + i * 0.08, -0.78, 0.012, 0.025, 0.52);
  cylinder(STEEL, 2.94, 0.95, -0.78, 0.105, 0.016, { axis: 'x', seg: 10, res: 0.5 });
  cylinder(DARK, 2.95, 0.95, -0.78, 0.075, 0.012, { axis: 'x', seg: 10, res: 0.5 });

  // Two neat drainpipes down the side corners with small offsets for the clips.
  for (const z of [-2.19, 1.28]) {
    cylinder(STEEL, 2.72, 1.58, z, 0.045, 2.82, { axis: 'y', seg: 8, bevel: 0.01, res: 0.3 });
    for (const y of [0.34, 1.55, 2.74]) box(BRASS, 2.755, y, z, 0.055, 0.035, 0.105);
  }

  // A small rooftop water tank sits near the ridge, on a low stone plinth.
  box(STONE, -1.40, 3.48, 0, 0.72, 0.055, 0.60);
  roundedBox(TRIM, -1.40, 3.58, 0, 0.62, 0.16, 0.48, 0.045, { seg: 2, res: 0.7 });
  box(AWNING, -1.40, 3.67, 0, 0.48, 0.02, 0.37);
  cylinder(STEEL, -1.40, 3.52, 0.27, 0.025, 0.16, { axis: 'y', seg: 8, res: 0.5 });

  // Planters flank the sheltered entrance. Faceted foliage keeps the shapes soft and readable at street scale.
  for (const sx of [-1, 1]) {
    const px = sx * 2.40, pz = front + 0.36;
    box(POT, px, 0.18, pz, 0.43, 0.36, 0.31);
    box(STONE, px, 0.37, pz, 0.47, 0.045, 0.34);
    for (let i = 0; i < 5; i++) {
      const lx = px + (i - 2) * 0.075;
      cylinder(LEAF, lx, 0.60 + (i % 2) * 0.06, pz, 0.075, 0.50 + (i % 2) * 0.08, { axis: 'y', seg: 8, bevel: 0.025, res: 0.3 });
      box(LEAF, lx, 0.83 + (i % 2) * 0.045, pz + ((i % 2) ? 0.035 : -0.035), 0.16, 0.16, 0.13);
    }
  }

  // Subtle doorstep rubber mat, number tile and a small wall-mounted notice on the side.
  box(DOOR, 0, 0.025, front + 0.34, 0.82, 0.025, 0.24);
  box(TRIM, bodyW / 2 + 0.025, 2.55, -1.65, 0.06, 0.38, 0.34);
  decal(SIGN, bodyW / 2 + 0.059, 2.55, -1.65, 0.30, 0.34, '+x');

  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.48 } };
}

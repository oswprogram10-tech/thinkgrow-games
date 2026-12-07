// A small two-storey brick school, retaining its blue hip roof, clock/bell tower,
// school flag and miniature basketball court. The glazed entrance reaches the
// catalog entrance at (0, d / 2), while the original main block stays behind it.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, brickTexture, roofTexture, glassTexture, concreteTexture, woodTexture, drawing } from '../../style.mjs';

const C = PALETTE;
const rgb = (c) => `rgb(${c.join(',')})`;
const tint = (c) => [...c.map((v) => v / 255), 1];
const BRICK = 0, ROOF = 1, GLASS = 2, STONE = 3, WOOD = 4, ART = 5;
const CREAM = 6, IVORY = 7, NAVY = 8, TEAL = 9, MINT = 10, SAGE = 11;
const CLAY = 12, STEEL = 13, BRASS = 14, DARK = 15, BUTTER = 16, BLUSH = 17;
const atlasSize = 256;
const tiles = {
  name: [0, 0, 256, 60], clock: [0, 64, 64, 64],
  room: [64, 64, 96, 96], notice: [160, 64, 96, 96],
  flag: [0, 160, 96, 64], number: [96, 160, 64, 32],
  welcome: [160, 160, 96, 32], recycle: [96, 196, 32, 32],
  paper: [128, 196, 32, 32], books: [160, 196, 96, 60],
};

function art(tile, x, y, z, w, h, facing = '+z') {
  const part = decal(ART, x, y, z, w, h, facing);
  const [u, v, tw, th] = tiles[tile];
  part.uvs = [u, v + th, u + tw, v + th, u + tw, v, u, v].map((n) => n / atlasSize);
  return part;
}

function localBox(mat, origin, yaw, x, y, z, w, h, d, options) {
  return transform(box(mat, x, y, z, w, h, d, options), { rotY: yaw, move: origin });
}

function windowAt(origin, yaw, w = 0.68, h = 0.88, room = true) {
  const b = (m, x, y, z, bw, bh, bd) => localBox(m, origin, yaw, x, y, z, bw, bh, bd);
  b(CREAM, 0, 0, 0, w + 0.10, h + 0.10, 0.07);
  const pane = decal(GLASS, 0, 0, 0.039, w, h, '+z');
  transform(pane, { rotY: yaw, move: origin });
  if (room) transform(art('room', 0, -h * 0.19, 0.043, w * 0.84, h * 0.49), { rotY: yaw, move: origin });
  b(IVORY, 0, 0, 0.055, 0.035, h, 0.035);
  b(IVORY, 0, h * 0.14, 0.056, w, 0.032, 0.036);
  b(CREAM, 0, -h / 2 - 0.073, 0.033, w + 0.20, 0.065, 0.19);
  b(CREAM, 0, h / 2 + 0.07, 0.016, w + 0.16, 0.035, 0.13);
}

// A low-poly, closed hip roof with a small flat crown supporting the bell tower.
function hipRoof(cx, eave, cz, w, d, rise, crown, material = ROOF) {
  const low = [[-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, 0, -d / 2], [-w / 2, 0, -d / 2]];
  const high = [[-crown / 2, rise, crown / 2], [crown / 2, rise, crown / 2], [crown / 2, rise, -crown / 2], [-crown / 2, rise, -crown / 2]];
  for (let k = 0; k < 4; k++) {
    const next = (k + 1) % 4;
    const vertices = [low[k], low[next], high[next], high[k]];
    const a = vertices[1].map((n, i) => n - vertices[0][i]);
    const b = vertices[2].map((n, i) => n - vertices[0][i]);
    const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const length = Math.hypot(...cross), normal = cross.map((n) => n / length);
    const positions = vertices.flatMap(([x, y, z]) => [cx + x, eave + y, cz + z]);
    const uvs = vertices.flatMap(([x, y, z]) => [(k % 2 ? z : x) / 1.8, y / 0.65]);
    allParts().push({ material, positions, normals: vertices.flatMap(() => normal), uvs, indices: [0, 1, 2, 0, 2, 3],
      box: { min: [0, 1, 2].map((i) => Math.min(...vertices.map((p) => p[i])) + [cx, eave, cz][i]),
        max: [0, 1, 2].map((i) => Math.max(...vertices.map((p) => p[i])) + [cx, eave, cz][i]) } });
  }
  box(material, cx, eave + rise - 0.018, cz, crown, 0.036, crown);
}

function ring(material, cx, y, cz, radius, thickness, seg = 20) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i <= seg; i++) {
    const a = i * Math.PI * 2 / seg;
    for (const r of [radius - thickness, radius]) {
      positions.push(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r);
      normals.push(0, 1, 0); uvs.push(i / seg, r / radius);
    }
    if (i < seg) { const n = i * 2; indices.push(n, n + 2, n + 3, n, n + 3, n + 1); }
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [cx - radius, y - 0.001, cz - radius], max: [cx + radius, y + 0.001, cz + radius] } });
}

function lathe(material, cx, cy, cz, profile, seg = 10) {
  const positions = [], normals = [], uvs = [], indices = [];
  profile.forEach(([radius, y], j) => {
    const previous = profile[Math.max(0, j - 1)], next = profile[Math.min(profile.length - 1, j + 1)];
    const dr = next[0] - previous[0], dy = next[1] - previous[1], length = Math.hypot(dr, dy) || 1;
    for (let i = 0; i <= seg; i++) {
      const angle = i * Math.PI * 2 / seg, cos = Math.cos(angle), sin = Math.sin(angle);
      positions.push(cx + radius * cos, cy + y, cz + radius * sin);
      normals.push(cos * dy / length, -dr / length, sin * dy / length);
      uvs.push(i / seg, j / (profile.length - 1));
      if (j < profile.length - 1 && i < seg) {
        const n = j * (seg + 1) + i;
        indices.push(n, n + seg + 1, n + seg + 2, n, n + seg + 2, n + 1);
      }
    }
  });
  const radius = Math.max(...profile.map((p) => p[0]));
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [cx - radius, cy + Math.min(...profile.map((p) => p[1])), cz - radius],
      max: [cx + radius, cy + Math.max(...profile.map((p) => p[1])), cz + radius] } });
}

function planter(x, z, flowers = false) {
  cylinder(CLAY, x, 0.345, z, 0.17, 0.29, { seg: 8, res: 1 });
  cylinder(CREAM, x, 0.475, z, 0.187, 0.055, { seg: 8, res: 1 });
  cylinder(DARK, x, 0.505, z, 0.15, 0.012, { seg: 8, res: 1 });
  if (flowers) {
    for (const [dx, dz, h, mat] of [[-0.07, 0.02, 0.24, BUTTER], [0.07, -0.035, 0.32, BLUSH], [0.01, 0.07, 0.19, BUTTER]]) {
      box(TEAL, x + dx, 0.51 + h / 2, z + dz, 0.019, h, 0.019);
      transform(box(SAGE, x + dx + 0.025, 0.56 + h / 3, z + dz, 0.12, 0.025, 0.06), { rotZ: 25, about: [x + dx, 0.56 + h / 3, z + dz] });
      roundedBox(mat, x + dx, 0.51 + h, z + dz, 0.11, 0.08, 0.11, 0.03, { seg: 1, res: 2 });
    }
  } else {
    roundedBox(SAGE, x, 0.65, z, 0.34, 0.35, 0.34, 0.15, { seg: 1, res: 2 });
    roundedBox(MINT, x - 0.045, 0.83, z - 0.025, 0.24, 0.24, 0.24, 0.10, { seg: 1, res: 2 });
  }
}

async function schoolAtlas() {
  const p = Object.fromEntries(Object.entries(C).map(([key, value]) => [key, rgb(value)]));
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
    <rect width="256" height="256" fill="${p.ivory}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="0" y="0" width="256" height="60" fill="${p.navy}"/>
      <rect x="3" y="3" width="250" height="54" rx="5" fill="${p.cream}" stroke="${p.brass}" stroke-width="2"/>
      <path d="M13 19Q25 15 33 21L33 39Q22 34 13 39ZM34 21Q44 15 53 19L53 39Q44 34 34 39Z" fill="${p.teal}"/>
      <path d="M33 21V40" stroke="${p.ivory}" stroke-width="2"/>
      <text x="153" y="40" font-size="31" fill="${p.navy}">마을 초등학교</text>
      <g transform="translate(0,64)">
        <rect width="64" height="64" fill="${p.cream}"/>
        <circle cx="32" cy="32" r="29" fill="${p.ivory}" stroke="${p.brass}" stroke-width="3"/>
        <path d="M32 8V13M32 51V56M8 32H13M51 32H56M15 15L18 18M46 46L49 49M15 49L18 46M46 18L49 15" stroke="${p.navy}" stroke-width="2"/>
        <path d="M32 17V32L43 37" fill="none" stroke="${p.navy}" stroke-width="3" stroke-linecap="round"/>
        <circle cx="32" cy="32" r="3" fill="${p.brass}"/>
      </g>
      <g transform="translate(64,64)">
        <rect width="96" height="96" fill="${p.sky}"/>
        <rect x="9" y="14" width="58" height="39" rx="2" fill="${p.sand}"/>
        <rect x="12" y="17" width="52" height="32" fill="${p.teal}"/>
        <path d="M19 27H42M19 33H51M19 39H35" stroke="${p.ivory}" stroke-width="2" opacity=".8"/>
        <rect x="71" y="9" width="21" height="65" fill="${p.sand}"/>
        <path d="M74 17H78V34H74ZM80 19H84V34H80Z" fill="${p.clay}"/>
        <path d="M86 15H89V34H86ZM74 43H79V60H74Z" fill="${p.butter}"/>
        <path d="M81 42H85V60H81ZM87 47H90V60H87Z" fill="${p.lilac}"/>
        <path d="M72 35H92M72 61H92" stroke="${p.ivory}" stroke-width="3"/>
        <path d="M0 0H7L12 79H0ZM96 0H91L87 79H96Z" fill="${p.ivory}"/>
        <path d="M11 67H43V74H11ZM50 64H79V71H50Z" fill="${rgb(WOODS.oak.base)}"/>
        <path d="M15 74V94M38 74V94M54 71V91M75 71V91" stroke="${p.navy}" stroke-width="3"/>
        <rect x="19" y="62" width="13" height="5" fill="${p.butter}"/>
        <path d="M4 4L48 91M44 0L85 78" stroke="${p.ivory}" stroke-width="5" opacity=".28"/>
      </g>
      <g transform="translate(160,64)">
        <rect width="96" height="96" rx="3" fill="${p.teal}"/>
        <text x="48" y="18" font-size="15" fill="${p.ivory}">학교 소식</text>
        <rect x="7" y="26" width="38" height="60" fill="${p.cream}"/>
        <rect x="51" y="26" width="38" height="60" fill="${p.ivory}"/>
        <circle cx="25" cy="42" r="10" fill="${p.butter}"/>
        <path d="M12 66L26 51L40 66" fill="${p.sage}"/>
        <path d="M57 34H83M57 41H80M57 48H83M12 73H40M12 79H36M57 74H83M57 80H79" stroke="${p.navy}" stroke-width="2"/>
        <path d="M62 65Q69 55 77 65" fill="none" stroke="${p.clay}" stroke-width="3"/>
      </g>
      <g transform="translate(0,160)">
        <rect width="96" height="64" fill="${p.sky}"/>
        <path d="M23 17Q35 12 47 20Q59 12 73 17V43Q59 37 47 45Q35 37 23 43Z" fill="${p.butter}"/>
        <path d="M47 20V45" stroke="${p.ivory}" stroke-width="3"/>
        <text x="48" y="57" font-size="11" fill="${p.navy}">함께 배우는 학교</text>
      </g>
      <rect x="96" y="160" width="64" height="32" rx="4" fill="${p.navy}"/>
      <text x="128" y="183" font-size="24" fill="${p.ivory}">12-3</text>
      <rect x="160" y="160" width="96" height="32" fill="${p.teal}"/>
      <text x="208" y="182" font-size="19" fill="${p.ivory}">어서와요</text>
      <rect x="96" y="196" width="32" height="32" fill="${p.mint}"/>
      <text x="112" y="218" font-size="19" fill="${p.navy}">병</text>
      <rect x="128" y="196" width="32" height="32" fill="${p.sky}"/>
      <text x="144" y="218" font-size="19" fill="${p.navy}">종이</text>
      <g transform="translate(160,196)">
        <rect width="96" height="60" fill="${p.cream}"/>
        <path d="M8 8H24V49H8Z" fill="${p.clay}"/><path d="M27 14H42V49H27Z" fill="${p.butter}"/>
        <path d="M45 5H60V49H45Z" fill="${p.teal}"/><path d="M64 11H79V49H64Z" fill="${p.lilac}"/>
        <path d="M12 14H20M31 20H38M49 11H56M68 17H75" stroke="${p.ivory}" stroke-width="3"/>
        <path d="M4 51H88" stroke="${p.navy}" stroke-width="5"/>
      </g>
    </g>
  </svg>`, 256, 256);
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const cx = -0.76, cz = -0.59, front = row.entrance.z;
  // The small lawn and inset paving are part of the original silhouette.
  roundedBox(STONE, 0, 0.06, 0, W, 0.12, D, 0.045, { seg: 1, res: 10, uv: 2 });
  box(SAGE, 0, 0.14, 0, W - 0.22, 0.04, D - 0.22);
  box(STONE, 0, 0.18, 0.03, W - 0.50, 0.04, D - 0.38, { uv: 1.5 });
  // Two floors of warm brick, ivory corner quoins and a continuous string course.
  roundedBox(BRICK, cx, 1.89, cz, 2.76, 3.18, 2.46, 0.035, { seg: 1, res: 0.85, uv: 1.5 });
  box(CREAM, cx, 0.31, cz, 2.89, 0.22, 2.59);
  box(CREAM, cx, 1.96, cz, 2.85, 0.10, 2.55);
  for (const x of [-2.12, 0.60]) for (const z of [-1.80, 0.62]) {
    box(CREAM, x, 1.89, z, 0.105, 3.18, 0.105);
  }
  box(CREAM, cx, 3.47, cz, 2.98, 0.14, 2.68);
  box(NAVY, cx, 3.53, cz, 3.10, 0.08, 2.80);
  hipRoof(cx, 3.57, cz, 3.12, 2.82, 0.54, 0.62);
  // Upper classrooms and the windows around both side walls and rear.
  for (const x of [-1.65, -0.76, 0.13]) windowAt([x, 2.89, 0.655], 0, 0.61, 0.82);
  windowAt([-1.63, 1.13, 0.655], 0, 0.70, 0.91);
  for (const side of [-1, 1]) for (const z of [-1.23, -0.18]) for (const y of [1.13, 2.89]) {
    windowAt([side < 0 ? -2.155 : 0.635, y, z], side * 90, 0.71, 0.85);
  }
  for (const x of [-1.60, -0.75, 0.10]) for (const y of [1.13, 2.89]) {
    windowAt([x, y, -1.835], 180, 0.61, 0.82);
  }
  // The familiar clock box, open bell chamber and little blue cap.
  roundedBox(CREAM, cx, 4.30, cz, 0.69, 0.62, 0.69, 0.025, { seg: 1, res: 2 });
  box(NAVY, cx, 4.61, cz, 0.86, 0.075, 0.86);
  for (const side of ['+z', '-z', '+x', '-x']) {
    const x = side === '+x' ? cx + 0.351 : side === '-x' ? cx - 0.351 : cx;
    const z = side === '+z' ? cz + 0.351 : side === '-z' ? cz - 0.351 : cz;
    art('clock', x, 4.31, z, 0.43, 0.43, side);
  }
  for (const x of [cx - 0.31, cx + 0.31]) for (const z of [cz - 0.31, cz + 0.31]) {
    box(CREAM, x, 4.865, z, 0.065, 0.45, 0.065);
  }
  lathe(BRASS, cx, 4.73, cz, [[0.185, 0], [0.185, 0.035], [0.14, 0.075], [0.102, 0.22], [0.055, 0.265], [0, 0.275]]);
  cylinder(BRASS, cx, 5.045, cz, 0.02, 0.09, { seg: 8, res: 1 });
  cylinder(DARK, cx, 4.705, cz, 0.035, 0.07, { seg: 8, res: 1 });
  box(NAVY, cx, 5.10, cz, 0.95, 0.055, 0.95);
  hipRoof(cx, 5.1275, cz, 0.97, 0.97, 0.1725, 0.045);
  cylinder(BRASS, cx, (5.30 + H) / 2, cz, 0.021, H - 5.30, { seg: 8, res: 1 });
  // A low entrance wing brings the real double door to the catalog's front edge.
  box(STONE, 0, 0.245, 1.47, 1.60, 0.09, 1.96);
  for (const side of [-1, 1]) {
    box(CREAM, side * 0.748, 0.46, 1.50, 0.095, 0.40, 1.88);
    decal(GLASS, side * 0.771, 1.39, 1.49, 1.72, 1.42, side > 0 ? '+x' : '-x');
    for (const z of [0.65, 1.23, 1.82, 2.385]) box(IVORY, side * 0.78, 1.40, z, 0.065, 1.67, 0.05);
    box(IVORY, side * 0.78, 1.17, 1.50, 0.065, 0.045, 1.83);
  }
  roundedBox(NAVY, 0, 2.265, 1.51, 1.84, 0.13, 1.88, 0.035, { seg: 1, res: 4 });
  // Muted striped front valance, and a proper school-name sign above it.
  for (let k = 0; k < 10; k++) {
    box(k % 2 ? CREAM : TEAL, -0.81 + k * 0.18, 2.218, 2.406, 0.18, 0.115, 0.065);
    box(k % 2 ? CREAM : TEAL, -0.81 + k * 0.18, 2.334, 2.20, 0.18, 0.012, 0.38);
  }
  for (const x of [-0.60, -0.20, 0.20, 0.60]) box(STEEL, x, 2.334, 1.30, 0.012, 0.012, 1.30);
  roundedBox(CREAM, 0, 2.475, 2.37, 2.04, 0.40, 0.10, 0.028, { seg: 1, res: 3 });
  art('name', 0, 2.475, 2.425, 1.98, 0.35);
  // Recess, glass leaves, kick plates, frame, meeting stile and paired push bars.
  box(DARK, 0, 1.235, front - 0.044, 1.42, 1.93, 0.035);
  for (const side of [-1, 1]) {
    decal(GLASS, side * 0.338, 1.37, front - 0.022, 0.625, 1.48, '+z');
    box(TEAL, side * 0.338, 0.465, front - 0.019, 0.64, 0.28, 0.033);
    box(CREAM, side * 0.706, 1.235, front - 0.025, 0.07, 1.93, 0.045);
    box(BRASS, side * 0.12, 1.20, front - 0.010, 0.035, 0.28, 0.018);
    box(BRASS, side * 0.242, 1.20, front - 0.010, 0.25, 0.031, 0.018);
  }
  box(IVORY, 0, 1.235, front - 0.021, 0.042, 1.93, 0.04);
  box(CREAM, 0, 2.19, front - 0.025, 1.48, 0.055, 0.045);
  box(STONE, 0, 0.23, front - 0.16, 1.76, 0.06, 0.32);
  box(CREAM, 0, 0.285, front - 0.13, 1.54, 0.05, 0.26);
  art('welcome', 0, 1.74, front - 0.016, 0.51, 0.17);
  box(NAVY, -0.89, 2.08, 2.35, 0.13, 0.24, 0.13);
  box(BUTTER, -0.89, 2.08, 2.421, 0.087, 0.16, 0.018);
  box(NAVY, 0.895, 1.89, 2.34, 0.27, 0.15, 0.09);
  art('number', 0.895, 1.89, 2.39, 0.245, 0.125);
  // Notice case and the original bright little books above the school entry.
  box(CREAM, 0.818, 1.39, 1.16, 0.07, 0.59, 0.69);
  art('notice', 0.859, 1.39, 1.16, 0.62, 0.52, '+x');
  box(NAVY, 0, 2.353, 0.91, 0.75, 0.045, 0.24);
  for (const [i, mat, h] of [[0, CLAY, 0.22], [1, BUTTER, 0.27], [2, TEAL, 0.20]]) {
    box(mat, -0.24 + i * 0.21, 2.375 + h / 2, 0.91, 0.15, h, 0.15);
    box(IVORY, -0.24 + i * 0.21, 2.375 + h / 2, 0.992, 0.065, h * 0.56, 0.014);
  }
  // Full small court, pale boundary paint, keys, centre circle and two hoops.
  box(CLAY, 1.54, 0.207, 0, 1.36, 0.014, 3.62);
  for (const z of [-1.38, 1.38]) box(TEAL, 1.54, 0.216, z, 0.62, 0.004, 0.72);
  for (const x of [0.94, 2.14]) box(IVORY, x, 0.222, 0, 0.026, 0.007, 3.43);
  for (const z of [-1.70, 0, 1.70]) box(IVORY, 1.54, 0.222, z, 1.22, 0.007, 0.026);
  for (const side of [-1, 1]) {
    box(IVORY, 1.54, 0.222, side * 1.02, 0.65, 0.007, 0.022);
    for (const x of [1.22, 1.86]) box(IVORY, x, 0.222, side * 1.36, 0.022, 0.007, 0.70);
  }
  ring(IVORY, 1.54, 0.226, 0, 0.285, 0.019);
  for (const side of [-1, 1]) {
    const z = side * 1.98;
    cylinder(NAVY, 1.54, 1.02, z, 0.035, 1.64, { seg: 8, res: 3 });
    box(NAVY, 1.54, 1.75, z - side * 0.10, 0.055, 0.055, 0.24);
    box(CREAM, 1.54, 1.73, z - side * 0.21, 0.52, 0.35, 0.055);
    box(TEAL, 1.54, 1.73, z - side * 0.242, 0.235, 0.16, 0.012);
    box(CREAM, 1.54, 1.73, z - side * 0.251, 0.17, 0.12, 0.01);
    ring(CLAY, 1.54, 1.54, z - side * 0.37, 0.108, 0.023, 14);
    for (const dx of [-0.065, 0, 0.065]) {
      box(IVORY, 1.54 + dx, 1.47, z - side * 0.37, 0.009, 0.12, 0.009);
    }
    ring(IVORY, 1.54, 1.41, z - side * 0.37, 0.065, 0.008, 12);
    box(NAVY, 1.54, 0.23, z, 0.17, 0.06, 0.19);
  }
  const ballY = 0.318, ballR = 0.104;
  lathe(CLAY, 1.88, ballY, 0.39, Array.from({ length: 7 }, (_, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 6;
    return [Math.cos(a) * ballR, Math.sin(a) * ballR];
  }), 12);
  ring(DARK, 1.88, ballY + 0.002, 0.39, 0.106, 0.012, 16);
  // School flag, bench and pots beside the front walk.
  box(STONE, -2.23, 0.285, 1.30, 0.29, 0.17, 0.29);
  cylinder(CREAM, -2.23, 1.78, 1.30, 0.026, 2.98, { seg: 8, res: 4 });
  cylinder(BRASS, -2.23, 3.32, 1.30, 0.043, 0.10, { seg: 8, res: 1 });
  art('flag', -1.94, 2.97, 1.30, 0.56, 0.38);
  art('flag', -1.94, 2.97, 1.295, 0.56, 0.38, '-z');
  for (const x of [-1.99, -1.18]) box(NAVY, x, 0.375, 1.40, 0.055, 0.35, 0.34);
  for (const z of [1.27, 1.39, 1.51]) box(WOOD, -1.585, 0.565, z, 1.02, 0.055, 0.10, { uv: 1 });
  for (const x of [-1.99, -1.18]) box(NAVY, x, 0.72, 1.20, 0.045, 0.57, 0.045);
  for (const y of [0.78, 0.94]) box(WOOD, -1.585, y, 1.20, 1.02, 0.11, 0.055, { uv: 1 });
  planter(-1.65, 2.01, true);
  planter(2.15, -2.02);
  // The original playful coloured stepping squares remain on the school walk.
  for (const [x, z, mat] of [[-1.30, 1.88, BUTTER], [-1.12, 1.88, TEAL], [-1.30, 2.07, CLAY], [-1.12, 2.07, MINT]]) {
    box(mat, x, 0.207, z, 0.16, 0.014, 0.16);
  }
  // Gutters, clipped downpipes and a serviced rear AC condenser.
  for (const z of [-1.985, 0.805]) cylinder(NAVY, cx, 3.50, z, 0.031, 3.07, { axis: 'x', seg: 8, res: 4 });
  for (const [x, z] of [[-2.225, 0.73], [0.71, -1.91]]) {
    cylinder(STEEL, x, 1.83, z, 0.026, 3.22, { seg: 8, res: 4 });
    for (const y of [0.55, 1.86, 3.14]) box(NAVY, x, y, z, 0.075, 0.035, 0.075);
    box(STEEL, x, 0.23, z + 0.055, 0.055, 0.055, 0.16);
  }
  roundedBox(IVORY, -1.25, 1.96, -2.025, 0.64, 0.39, 0.30, 0.028, { seg: 1, res: 2 });
  for (const x of [-1.48, -1.03]) box(NAVY, x, 1.72, -2.03, 0.04, 0.12, 0.30);
  cylinder(NAVY, -1.36, 1.96, -2.185, 0.132, 0.012, { axis: 'z', seg: 12, res: 1 });
  cylinder(STEEL, -1.36, 1.96, -2.196, 0.104, 0.012, { axis: 'z', seg: 10, res: 1 });
  for (const angle of [0, 60, 120]) {
    transform(box(NAVY, -1.36, 1.96, -2.205, 0.17, 0.022, 0.009), { rotZ: angle, about: [-1.36, 1.96, -2.205] });
  }
  cylinder(CREAM, -1.36, 1.96, -2.215, 0.028, 0.012, { axis: 'z', seg: 8, res: 1 });
  for (const y of [1.86, 1.93, 2.00, 2.07]) box(STEEL, -1.00, y, -2.181, 0.15, 0.018, 0.012);
  box(STEEL, -0.85, 1.26, -1.93, 0.025, 1.43, 0.025);
  // A small roof vent, two sorting bins and the children's bicycle parking rack.
  cylinder(STEEL, -1.69, 3.88, -1.16, 0.07, 0.33, { seg: 8, res: 1 });
  cylinder(NAVY, -1.69, 4.055, -1.16, 0.12, 0.05, { seg: 8, res: 1 });
  for (const [x, mat, label] of [[-2.01, MINT, 'recycle'], [-1.62, TEAL, 'paper']]) {
    roundedBox(mat, x, 0.46, -2.12, 0.29, 0.48, 0.28, 0.025, { seg: 1, res: 2 });
    box(NAVY, x, 0.71, -2.12, 0.31, 0.045, 0.30);
    art(label, x, 0.49, -2.267, 0.17, 0.17, '-z');
  }
  for (const x of [0.90, 1.16]) {
    for (const z of [-2.22, -1.96]) box(STEEL, x, 0.42, z, 0.025, 0.44, 0.025);
    box(STEEL, x, 0.65, -2.09, 0.025, 0.025, 0.285);
  }
  box(STEEL, 1.03, 0.23, -2.09, 0.42, 0.035, 0.37);

  return {
    materials: [
      { name: 'Warm school brick', texture: 0 }, { name: 'Blue slate hip roofs', texture: 1 },
      { name: 'Opaque sky and curtain glass', texture: 2 }, { name: 'Paving and steps', texture: 3 },
      { name: 'Oak bench slats', texture: 4 }, { name: 'Korean school signs and classroom pictures', texture: 5 },
      ...[[CREAM, 'Cream architectural trim', C.cream], [IVORY, 'Ivory window frames', C.ivory],
        [NAVY, 'Navy painted metal', C.navy], [TEAL, 'Teal school paint', C.teal], [MINT, 'Mint paint', C.mint],
        [SAGE, 'Sage planting', C.sage], [CLAY, 'Clay court and pots', C.clay], [STEEL, 'Utility steel', C.steel],
        [BRASS, 'Bell and brass handles', C.brass], [DARK, 'Deep recesses and soil', C.charcoal],
        [BUTTER, 'Warm light and flowers', C.butter], [BLUSH, 'Pink flowers', C.blush]].map(([, name, color]) => ({ name, color: tint(color) })),
    ],
    textures: [
      await brickTexture(C.clay, { rows: 10, size: 256 }),
      await roofTexture(C.navy, { rows: 8, size: 256 }),
      await glassTexture({ tint: C.sky, size: 128 }),
      await concreteTexture(C.sand, { joint: 0.5, size: 128 }),
      await woodTexture('oak', { size: 128, marks: false }),
      await schoolAtlas(),
    ],
    bake: { rays: 48, far: 0.65, strength: 0.42 },
  };
}

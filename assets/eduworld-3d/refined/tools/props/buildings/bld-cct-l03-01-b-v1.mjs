// 종합과학관 B: retain the original low hall, round entrance and offset hipped roof lantern.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, brickTexture, roofTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

const rgb = c => [...c.map(v => v / 255), 1];
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const M = { wall: 0, brick: 1, roof: 2, glass: 3, wood: 4, atlas: 5, trim: 6, teal: 7, dark: 8, metal: 9, brass: 10, clay: 11, leaf: 12, mint: 13, blue: 14, peach: 15, soil: 16 };
const REGIONS = {
  name: [0, 0, 512, 112], number: [0, 112, 128, 112], hours: [128, 112, 192, 112], enter: [320, 112, 192, 112],
  lab: [0, 224, 256, 160], space: [256, 224, 256, 160], planet: [0, 384, 128, 128], experiment: [128, 384, 128, 128], recycle: [256, 384, 128, 128], wing: [384, 384, 128, 128],
};

function print(key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.atlas, x, y, z, w, h, facing);
  const [a, b, c, d] = REGIONS[key];
  p.uvs = p.uvs.map((v, i) => (i % 2 ? b + v * d : a + v * c) / 512);
  return p;
}

function onWall(x, y, z, facing, make) {
  const start = allParts().length;
  make();
  const rotY = {'+z': 0, '-z': 180, '+x': 90, '-x': -90}[facing];
  for (const p of allParts().slice(start)) transform(p, {rotY, move: [x, y, z]});
}

function windowAt(x, y, z, w, h, facing = '+z', exhibit = null) {
  onWall(x, y, z, facing, () => {
    box(M.dark, 0, 0, -0.045, w + 0.08, h + 0.08, 0.15);
    decal(M.glass, 0, 0, 0.046, w, h, '+z');
    if (exhibit) print(exhibit, 0, -h * 0.10, 0.049, w * 0.90, h * 0.74);
    for (const sx of [-1, 1]) box(M.trim, sx * (w / 2 + 0.025), 0, 0.065, 0.065, h + 0.14, 0.13);
    for (const sy of [-1, 1]) box(M.trim, 0, sy * (h / 2 + 0.025), 0.065, w + 0.10, 0.065, 0.13);
    box(M.teal, 0, 0, 0.082, 0.045, h, 0.045);
    if (h > 0.6) box(M.teal, 0, h * 0.24, 0.082, w, 0.04, 0.045);
    if (facing === '+z' && y < 3) roundedBox(M.trim, 0, -h / 2 - 0.075, 0.08, w + 0.27, 0.09, 0.28, 0.025, {seg: 1, res: 10});
    else box(M.trim, 0, -h / 2 - 0.075, 0.08, w + 0.27, 0.09, 0.28);
    if (h > 0.6) box(M.brick, 0, h / 2 + 0.13, 0.035, w + 0.24, 0.09, 0.15, {uv: 1.3});
  });
}

// Low-poly ellipsoid cap: the original entrance roof is a shallow dome, not a second storey.
function dome(cx, y, cz, radius, height) {
  const positions = [], normals = [], uvs = [], indices = [], segments = 24, rings = 5;
  for (let j = 0; j <= rings; j++) {
    const t = j / rings * Math.PI / 2, r = radius * Math.cos(t), h = height * Math.sin(t);
    for (let i = 0; i <= segments; i++) {
      const a = i / segments * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      positions.push(cx + r * c, y + h, cz + r * s);
      const n = [height * Math.cos(t) * c, radius * Math.sin(t), height * Math.cos(t) * s], len = Math.hypot(...n);
      normals.push(...n.map(v => v / len)); uvs.push(i / segments * 5, j / rings);
      if (j < rings && i < segments) {
        const k = j * (segments + 1) + i;
        indices.push(k, k + segments + 1, k + 1, k + 1, k + segments + 1, k + segments + 2);
      }
    }
  }
  allParts().push({material: M.roof, positions, normals, uvs, indices, box: {min: [cx - radius, y, cz - radius], max: [cx + radius, y + height, cz + radius]}});
}

function hipRoof(cx, y, cz, w, d, h) {
  const points = [[-w / 2, 0, -d / 2], [w / 2, 0, -d / 2], [w / 2, 0, d / 2], [-w / 2, 0, d / 2], [-0.18, h, 0], [0.18, h, 0]];
  const faces = [[0, 4, 5, 1], [1, 5, 2], [2, 5, 4, 3], [3, 4, 0]];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const face of faces) {
    const [a, b, c] = face.map(i => points[i]), ab = b.map((v, k) => v - a[k]), ac = c.map((v, k) => v - a[k]);
    const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]], len = Math.hypot(...n), base = positions.length / 3;
    for (const i of face) {const p = points[i]; positions.push(cx + p[0], y + p[1], cz + p[2]); normals.push(...n.map(v => v / len)); uvs.push(p[0] / 2, (p[2] + p[1]) / 2);}
    indices.push(base, base + 1, base + 2); if (face.length === 4) indices.push(base, base + 2, base + 3);
  }
  allParts().push({material: M.roof, positions, normals, uvs, indices, box: {min: [cx - w / 2, y, cz - d / 2], max: [cx + w / 2, y + h, cz + d / 2]}});
}

function plant(x, z, scale = 1) {
  cylinder(M.clay, x, 0.20 * scale, z, 0.23 * scale, 0.40 * scale, {seg: 8, res: 2});
  cylinder(M.clay, x, 0.38 * scale, z, 0.26 * scale, 0.07 * scale, {seg: 8, res: 2});
  cylinder(M.soil, x, 0.419 * scale, z, 0.214 * scale, 0.015 * scale, {seg: 8, res: 2});
  for (const [dx, dz, h] of [[0, 0, 0.43], [-0.12, 0.06, 0.28], [0.10, -0.08, 0.34]]) {
    const p = roundedBox(M.leaf, x + dx * scale, (0.40 + h / 2) * scale, z + dz * scale, 0.22 * scale, h * scale, 0.22 * scale, 0.09 * scale, {seg: 1, res: 10});
    transform(p, {rotZ: dx * 70, about: [x + dx * scale, 0.40 * scale, z + dz * scale]});
  }
}

async function atlasTexture() {
  const c = Object.fromEntries(Object.entries(P).map(([key, value]) => [key, hex(value)]));
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <rect width="512" height="512" fill="${c.ivory}"/>
    <g font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle">
      <rect x="3" y="3" width="506" height="106" rx="12" fill="${c.teal}"/>
      <rect x="10" y="10" width="492" height="92" rx="8" fill="none" stroke="${c.butter}" stroke-width="2"/>
      <text x="256" y="73" font-size="68" font-weight="bold" fill="${c.ivory}">종합과학관</text>
      <text x="256" y="96" font-size="15" letter-spacing="4" fill="${c.ivory}">SCIENCE MUSEUM · B</text>
      <rect x="3" y="115" width="122" height="106" rx="8" fill="${c.navy}"/>
      <text x="64" y="146" font-size="20" fill="${c.ivory}">과학로</text><text x="64" y="192" font-size="38" fill="${c.ivory}">31-B</text>
      <rect x="131" y="115" width="186" height="106" rx="6" fill="${c.cream}" stroke="${c.teal}" stroke-width="3"/>
      <text x="224" y="144" font-size="24" fill="${c.navy}">관람 안내</text><text x="224" y="178" font-size="22" fill="${c.navy}">10:00 – 18:00</text><text x="224" y="204" font-size="15" fill="${c.navy}">월요일 휴관</text>
      <rect x="323" y="115" width="186" height="106" rx="6" fill="${c.mint}"/>
      <text x="416" y="163" font-size="34" fill="${c.navy}">입구</text><text x="416" y="198" font-size="18" fill="${c.navy}">어서 오세요</text>
      <g transform="translate(0 224)">
        <rect width="256" height="160" fill="${c.navy}"/><rect x="8" y="8" width="240" height="116" rx="3" fill="${c.sky}"/>
        <rect x="18" y="15" width="68" height="66" fill="${c.cream}"/><path d="M24 70 L38 42 L48 59 L64 29 L77 41" fill="none" stroke="${c.teal}" stroke-width="4"/>
        <rect x="108" y="18" width="125" height="64" fill="${c.teal}"/>
        <g transform="translate(170 50)" fill="none" stroke="${c.ivory}" stroke-width="2"><ellipse rx="33" ry="13"/><ellipse rx="33" ry="13" transform="rotate(60)"/><ellipse rx="33" ry="13" transform="rotate(120)"/><circle r="5" fill="${c.butter}"/></g>
        <rect x="14" y="115" width="228" height="9" rx="3" fill="${c.sand}"/>
        <path d="M26 112 L26 94 L40 94 L40 112 Z" fill="${c.mint}" stroke="${c.ivory}" stroke-width="2"/>
        <path d="M62 84 L62 99 L53 113 L87 113 L77 99 L77 84" fill="${c.peach}" stroke="${c.ivory}" stroke-width="3"/>
        <path d="M110 112 L110 90 L134 90 L134 112 Z" fill="${c.butter}"/>
        <path d="M176 113 L176 96 L186 76 L195 80 L185 101 L200 113 Z" fill="${c.ivory}"/>
        <rect x="160" y="112" width="52" height="5" fill="${c.charcoal}"/>
        <text x="128" y="147" font-size="18" fill="${c.ivory}">어린이 실험실</text>
        <path d="M10 12 L85 12 L12 84 Z M180 9 L211 9 L92 125 L59 125 Z" fill="${c.ivory}" opacity=".20"/>
      </g>
      <g transform="translate(256 224)">
        <rect width="256" height="160" fill="${c.navy}"/><rect x="8" y="8" width="240" height="116" fill="${c.navy}"/>
        <g fill="${c.ivory}"><circle cx="30" cy="31" r="2"/><circle cx="96" cy="22" r="2"/><circle cx="226" cy="41" r="2"/><circle cx="121" cy="81" r="2"/><circle cx="30" cy="90" r="2"/></g>
        <circle cx="170" cy="56" r="31" fill="${c.peach}"/><ellipse cx="170" cy="56" rx="52" ry="11" transform="rotate(-20 170 56)" fill="none" stroke="${c.butter}" stroke-width="7"/>
        <path d="M54 105 L54 64 Q68 36 82 64 L82 105 Z" fill="${c.ivory}"/><path d="M54 90 L43 110 L54 107 M82 90 L93 110 L82 107" fill="${c.teal}"/><circle cx="68" cy="70" r="7" fill="${c.sky}"/><path d="M61 106 L68 119 L76 106" fill="${c.butter}"/>
        <rect x="16" y="121" width="222" height="5" fill="${c.sand}"/><text x="128" y="148" font-size="18" fill="${c.ivory}">우주 탐구실</text>
        <path d="M10 12 L85 12 L12 84 Z M180 9 L211 9 L92 125 L59 125 Z" fill="${c.ivory}" opacity=".16"/>
      </g>
      <g transform="translate(0 384)"><rect x="3" y="3" width="122" height="122" rx="5" fill="${c.navy}"/><circle cx="64" cy="52" r="24" fill="${c.peach}"/><ellipse cx="64" cy="52" rx="43" ry="9" transform="rotate(-20 64 52)" fill="none" stroke="${c.butter}" stroke-width="5"/><text x="64" y="108" font-size="22" fill="${c.ivory}">우주 탐험</text></g>
      <g transform="translate(128 384)"><rect x="3" y="3" width="122" height="122" rx="5" fill="${c.mint}"/><path d="M49 22 L49 48 L29 80 L96 80 L77 48 L77 22" fill="${c.sky}" stroke="${c.ivory}" stroke-width="4"/><path d="M41 62 L84 62 L94 78 L31 78 Z" fill="${c.teal}"/><circle cx="65" cy="54" r="4" fill="${c.ivory}"/><text x="64" y="108" font-size="22" fill="${c.navy}">실험 교실</text></g>
      <g transform="translate(256 384)"><rect x="3" y="3" width="122" height="122" rx="5" fill="${c.mint}"/><path d="M64 21 L99 79 L28 79 Z" fill="none" stroke="${c.teal}" stroke-width="9"/><text x="64" y="111" font-size="21" fill="${c.navy}">분리수거</text></g>
      <g transform="translate(384 384)"><rect x="3" y="3" width="122" height="122" rx="5" fill="${c.teal}"/><text x="64" y="65" font-size="56" fill="${c.ivory}">B</text><text x="64" y="108" font-size="21" fill="${c.ivory}">탐구동</text></g>
    </g>
  </svg>`, 512, 512);
}

export default async function make(row) {
  const W = row.w, D = row.d, front = row.entrance.z;
  // Original geometry: 8.712 x 5.757 hall, with the round vestibule projecting to the entrance.
  const hallW = W - 0.50, back = -D / 2 + 0.25, hallFront = 1.78172;
  const hallD = hallFront - back, hallZ = (hallFront + back) / 2;
  box(M.brick, 0, 0.09, hallZ, hallW + 0.15, 0.18, hallD + 0.15, {uv: 1.4});
  box(M.wall, 0, 1.93, hallZ, hallW, 3.50, hallD, {uv: 2, res: 1.2});
  box(M.brick, 0, 0.43, hallZ, hallW + 0.035, 0.50, hallD + 0.035, {uv: 1.4});
  box(M.trim, 0, 0.71, hallZ, hallW + 0.07, 0.07, hallD + 0.07);
  // Continuous restrained stringcourse; four perimeter parapets define the exact catalog footprint.
  for (const sx of [-1, 1]) {
    box(M.trim, sx * (hallW / 2 + 0.025), 2.96, hallZ, 0.07, 0.09, hallD + 0.05);
    box(M.wall, sx * (W / 2 - 0.05), 3.82, -1.09688, 0.10, 0.28, 6.15720);
    box(M.trim, sx * (W / 2 - 0.065), 3.955, -1.09688, 0.13, 0.05, 6.15720);
  }
  box(M.dark, 0, 3.745, -1.09688, W - 0.10, 0.13, 6.15720, {res: 1.0});
  for (const z of [-D / 2 + 0.065, 1.98172]) {
    box(M.wall, 0, 3.82, z, W - 0.10, 0.28, 0.10);
    box(M.trim, 0, 3.955, z, W - 0.10, 0.05, 0.13);
  }

  const drumZ = 1.98172, drumR = 2.00376;
  cylinder(M.brick, 0, 0.10, drumZ, drumR + 0.04, 0.20, {seg: 24, res: 4, uv: 1.4});
  cylinder(M.wall, 0, 1.505, drumZ, drumR, 2.61, {seg: 24, res: 4, uv: 2, caps: false});
  cylinder(M.trim, 0, 0.67, drumZ, drumR + 0.015, 0.07, {seg: 24, res: 4, caps: false});
  dome(0, 2.81, drumZ, 2.12376, 0.75);
  cylinder(M.teal, 0, 2.815, drumZ, 2.127, 0.09, {seg: 24, res: 4, caps: false});

  // Raised lantern at the same rear-left location and same final 5.35 m roof height.
  const px = -2.00376, pz = -1.78776, pw = 3.65904, pd = 3.56952;
  box(M.trim, px, 3.83, pz, pw + 0.15, 0.08, pd + 0.15);
  box(M.wall, px, 4.24, pz, pw, 0.82, pd, {uv: 2});
  hipRoof(px, 4.65, pz, 4.05904, 3.96952, 0.70);
  for (const sx of [-1, 1]) box(M.teal, px + sx * 2.02952, 4.64, pz, 0.08, 0.10, 3.96952);
  for (const sz of [-1, 1]) box(M.teal, px, 4.64, pz + sz * 1.98476, 4.05904, 0.10, 0.08);
  for (const face of ['+z', '-z']) {
    windowAt(px, 4.23, pz + (face === '+z' ? 1 : -1) * pd / 2, 2.82, 0.42, face);
  }
  for (const face of ['+x', '-x']) windowAt(px + (face === '+x' ? 1 : -1) * pw / 2, 4.23, pz, 2.65, 0.42, face);

  // Main entrance: the actual opaque glass door is exactly on the catalog entrance plane.
  box(M.dark, 0, 1.19, front - 0.13, 1.35, 2.10, 0.26);
  decal(M.glass, 0, 1.19, front + 0.001, 1.16, 1.94, '+z');
  for (const sx of [-1, 1]) box(M.trim, sx * 0.645, 1.19, front + 0.008, 0.10, 2.12, 0.07);
  for (const y of [0.18, 2.20]) box(M.teal, 0, y, front + 0.009, 1.28, 0.10, 0.08);
  box(M.teal, 0, 1.19, front + 0.018, 0.055, 1.96, 0.06);
  for (const sx of [-1, 1]) box(M.brass, sx * 0.11, 1.10, front + 0.050, 0.035, 0.40, 0.055);
  box(M.teal, 0, 0.55, front + 0.012, 1.20, 0.09, 0.045);
  print('enter', 0, 1.66, front + 0.054, 0.48, 0.28);
  box(M.trim, 0, 0.05, D / 2 - 0.105, 1.58, 0.10, 0.21);
  box(M.trim, 0, 0.13, front - 0.07, 1.38, 0.06, 0.18);
  for (const sx of [-1, 1]) box(M.brass, sx * 0.80, 2.46, 3.83, 0.06, 0.18, 0.58);
  roundedBox(M.trim, 0, 2.50, 4.10, 2.75, 0.63, 0.15, 0.045, {seg: 1, res: 10});
  print('name', 0, 2.50, 4.177, 2.65, 0.57);
  box(M.teal, 0, 2.86, 4.04, 2.80, 0.07, 0.29);
  // Lamp and number plate are attached to the curved masonry, next to the door reveal.
  box(M.teal, -0.88, 2.04, 3.82, 0.13, 0.34, 0.20);
  roundedBox(M.brass, -0.88, 2.04, 3.95, 0.19, 0.26, 0.13, 0.025, {seg: 1, res: 10});
  box(M.trim, -0.88, 2.04, 4.018, 0.12, 0.18, 0.012);
  box(M.teal, 0.94, 1.99, 3.80, 0.36, 0.33, 0.16);
  print('number', 0.94, 1.99, 3.883, 0.32, 0.28);

  // Street-facing exhibit windows, side classrooms, and the original two rear windows.
  for (const sx of [-1, 1]) windowAt(sx * 3.12, 1.66, hallFront + 0.018, 1.55, 1.44, '+z', sx < 0 ? 'lab' : 'space');
  // Small canvas sunshades frame the two front galleries and make their display windows easy to find.
  for (const sx of [-1, 1]) {
    const x = sx * 3.12, y = 2.64, z = 2.015;
    transform(box(M.teal, x, y, z, 1.92, 0.065, 0.48), {rotX: 12, about: [x, y, z]});
    for (const offset of [-0.69, -0.23, 0.23, 0.69]) {
      transform(decal(M.trim, x + offset, y + 0.034, z, 0.17, 0.475, 'up'), {rotX: 12, about: [x, y, z]});
    }
    box(M.teal, x, 2.525, 2.25, 1.92, 0.12, 0.045);
    for (const dx of [-0.70, 0.70]) box(M.teal, x + dx, 2.57, 1.93, 0.045, 0.11, 0.30);
  }
  for (const sx of [-1, 1]) for (const [z, scene] of [[-0.07, 'space'], [-2.58, 'lab']]) windowAt(sx * (hallW / 2 + 0.012), 1.67, z, 1.53, 1.40, sx > 0 ? '+x' : '-x', scene);
  for (const sx of [-1, 1]) windowAt(sx * 2.96208, 1.43, back - 0.018, 1.12, 1.35, '-z', sx < 0 ? 'lab' : 'space');
  // Short windows follow the tangent of the entrance rotunda and show the science exhibits.
  for (const angle of [-55, 55]) {
    const a = angle * Math.PI / 180, start = allParts().length;
    windowAt(0, 1.55, 0, 0.83, 1.06, '+z', angle < 0 ? 'lab' : 'space');
    for (const p of allParts().slice(start)) transform(p, {rotY: angle, move: [Math.sin(a) * 1.99, 0, drumZ + Math.cos(a) * 1.99]});
  }
  onWall(-3.12, 3.30, hallFront + 0.02, '+z', () => print('wing', 0, 0, 0.012, 0.48, 0.48));
  onWall(3.12, 3.30, hallFront + 0.02, '+z', () => print('planet', 0, 0, 0.012, 0.48, 0.48));
  onWall(0, 1.9, back - 0.035, '-z', () => {
    box(M.teal, 0, 0, 0.015, 1.4, 1.25, 0.07);
    print('experiment', -0.33, 0, 0.053, 0.63, 1.11); print('planet', 0.33, 0, 0.053, 0.63, 1.11);
  });

  // Drainpipes and real brackets; all sit inside the pre-existing cornice footprint.
  for (const x of [-4.33, 4.33]) {
    cylinder(M.teal, x, 1.91, -4.08, 0.045, 3.48, {seg: 8, res: 4});
    for (const y of [0.55, 1.75, 3.15]) box(M.metal, x, y, -4.085, 0.14, 0.045, 0.09);
    cylinder(M.teal, x, 0.18, -4.12, 0.046, 0.17, {axis: 'z', seg: 8, res: 4});
    box(M.teal, x, 3.62, -4.04, 0.12, 0.17, 0.19);
  }
  // Rear-right rooftop services: a squat water tank and two capped air vents.
  for (const dx of [-0.29, 0.29]) box(M.metal, 1.44 + dx, 3.91, -2.86, 0.10, 0.20, 0.72);
  cylinder(M.metal, 1.44, 4.27, -2.86, 0.49, 0.58, {seg: 12, res: 4});
  for (const y of [4.03, 4.26, 4.51]) cylinder(M.trim, 1.44, y, -2.86, 0.502, 0.035, {seg: 12, res: 4});
  cylinder(M.teal, 1.44, 4.57, -2.86, 0.52, 0.09, {seg: 12, res: 4});
  box(M.teal, 1.94, 3.99, -2.86, 0.11, 0.34, 0.10);
  for (const [x, z] of [[2.77, -2.90], [2.88, -1.84]]) {
    box(M.trim, x, 3.84, z, 0.43, 0.06, 0.43);
    cylinder(M.metal, x, 4.04, z, 0.13, 0.37, {seg: 8, res: 4});
    cylinder(M.teal, x, 4.25, z, 0.23, 0.07, {seg: 8, res: 4});
  }

  // External AC unit, with a fan, grille, masonry brackets and conduit on the right wall.
  onWall(hallW / 2 + 0.03, 1.06, -1.30, '+x', () => {
    for (const x of [-0.29, 0.29]) box(M.metal, x, -0.29, 0.10, 0.065, 0.09, 0.20);
    roundedBox(M.trim, 0, 0, 0.09, 0.86, 0.53, 0.16, 0.035, {seg: 1, res: 10});
    cylinder(M.dark, -0.12, 0, 0.175, 0.19, 0.025, {axis: 'z', seg: 12, res: 4});
    cylinder(M.metal, -0.12, 0, 0.192, 0.145, 0.02, {axis: 'z', seg: 12, res: 4});
    for (const angle of [0, 45, 90, 135]) transform(box(M.trim, -0.12, 0, 0.21, 0.36, 0.018, 0.018), {rotZ: angle, about: [-0.12, 0, 0.21]});
    for (const y of [-0.13, -0.065, 0, 0.065, 0.13]) box(M.teal, 0.26, y, 0.179, 0.15, 0.018, 0.02);
    box(M.trim, 0.48, -0.33, 0.04, 0.05, 1.36, 0.06);
  });

  // Oak bench on the sunny entrance forecourt.
  for (const x of [2.52, 3.72]) for (const z of [2.48, 2.89]) box(M.teal, x, 0.22, z, 0.07, 0.44, 0.07);
  for (const z of [2.48, 2.63, 2.78, 2.91]) box(M.wood, 3.12, 0.46, z, 1.56, 0.075, 0.11, {uv: 1.3});
  for (const x of [2.52, 3.72]) box(M.teal, x, 0.65, 2.43, 0.055, 0.42, 0.065);
  for (const y of [0.66, 0.83]) box(M.wood, 3.12, y, 2.44, 1.56, 0.12, 0.065, {uv: 1.3});
  // Bicycle parking hoops on the other wing, anchored directly into the paving.
  for (const x of [-3.65, -3.04]) {
    for (const z of [2.56, 3.12]) cylinder(M.teal, x, 0.34, z, 0.035, 0.68, {seg: 8, res: 4});
    roundedBox(M.teal, x, 0.69, 2.84, 0.075, 0.075, 0.63, 0.035, {seg: 1, res: 10});
    for (const z of [2.56, 3.12]) box(M.metal, x, 0.025, z, 0.15, 0.05, 0.15);
  }
  // The science visitor board has two real feet and a deep frame.
  for (const x of [-2.68, -2.19]) for (const z of [3.22, 3.70]) box(M.teal, x, 0.29, z, 0.055, 0.58, 0.055);
  roundedBox(M.teal, -2.435, 0.90, 3.46, 0.74, 0.93, 0.14, 0.035, {seg: 1, res: 10});
  print('hours', -2.435, 0.90, 3.533, 0.65, 0.80);
  plant(-1.18, 3.70, 0.82); plant(1.23, 3.67, 0.88); plant(3.98, 2.45, 0.90);
  for (const [x, material] of [[-3.91, M.mint], [-3.35, M.blue]]) {
    roundedBox(material, x, 0.32, -3.99, 0.42, 0.64, 0.39, 0.045, {seg: 1, res: 10});
    box(M.teal, x, 0.65, -3.99, 0.45, 0.06, 0.41);
    print('recycle', x, 0.37, -4.19, 0.30, 0.30, '-z');
  }

  return {
    materials: [
      {name: 'Warm cream plaster', texture: 0}, {name: 'Sand brick plinth', texture: 1}, {name: 'Slate blue roof', texture: 2},
      {name: 'Opaque reflected glass', texture: 3}, {name: 'Oak bench', texture: 4}, {name: 'Korean science signs and glazed exhibits', texture: 5},
      {name: 'Ivory stone trim', color: rgb(P.ivory)}, {name: 'Teal enamel', color: rgb(P.teal)}, {name: 'Deep window reveals', color: rgb(P.navy)},
      {name: 'Brushed service metal', color: rgb(P.steel)}, {name: 'Brass handles and lamp', color: rgb(P.brass)}, {name: 'Terracotta pots', color: rgb(P.clay)},
      {name: 'Sage leaves', color: rgb(P.sage)}, {name: 'Mint recycling bin', color: rgb(P.mint)}, {name: 'Sky recycling bin', color: rgb(P.sky)},
      {name: 'Peach accent', color: rgb(P.peach)}, {name: 'Pot soil', color: rgb(P.charcoal)},
    ],
    textures: [await plasterTexture(P.cream, {size: 256}), await brickTexture(P.sand, {size: 256, rows: 8, mortar: P.ivory}),
      await roofTexture(P.navy, {size: 256, rows: 9}), await glassTexture({tint: P.sky, size: 128}), await woodTexture('oak', {size: 128}), await atlasTexture()],
    bake: {rays: 48, far: 0.85, strength: 0.43},
  };
}

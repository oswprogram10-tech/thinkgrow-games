// Retain the original two-storey studio, flat navy roof, enormous drafting tools,
// yellow teaching crane and three architecture models on the right-hand terrace.
import { allParts, box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, brickTexture, concreteTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

const M = { wall: 0, brick: 1, stone: 2, glass: 3, wood: 4, art: 5, ivory: 6, cream: 7, navy: 8,
  teal: 9, butter: 10, brass: 11, clay: 12, steel: 13, dark: 14, sage: 15, mint: 16, peach: 17, blush: 18, sky: 19 };
const soft = { seg: 1, res: 8 };
const rgb = c => [...c.map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }), 1];
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const panels = { name: [0, 0, 512, 80], studio: [0, 80, 128, 112], gallery: [128, 80, 128, 112],
  notice: [256, 80, 128, 112], scale: [384, 80, 128, 56], number: [384, 140, 64, 32],
  recycle: [448, 140, 64, 32], welcome: [384, 176, 128, 32], plan: [0, 196, 128, 60],
  elevation: [128, 196, 128, 60], crane: [256, 196, 128, 60], exhibition: [384, 212, 128, 44] };

async function signAtlas() {
  const c = Object.fromEntries(Object.entries(P).map(([name, color]) => [name, hex(color)]));
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${c.ivory}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect width="512" height="80" rx="7" fill="${c.navy}"/>
      <rect x="5" y="5" width="502" height="70" rx="4" fill="none" stroke="${c.brass}" stroke-width="2"/>
      <path d="M22 58V20L54 58ZM29 51V37L41 51Z" fill="${c.butter}" fill-rule="evenodd"/>
      <path d="M470 56L482 21L494 56M477 40H489" fill="none" stroke="${c.butter}" stroke-width="4"/>
      <text x="262" y="39" font-size="40" fill="${c.ivory}">건축 디자인 학교</text>
      <text x="262" y="67" font-size="28" fill="${c.butter}">&amp; 축척 모형관</text>
      <g transform="translate(0 80)">
        <rect width="128" height="112" fill="${c.sky}"/>
        <rect x="10" y="10" width="88" height="51" fill="${c.cream}"/>
        <g fill="none" stroke="${c.navy}" stroke-width="1.5"><path d="M20 20H86V49H20ZM44 20V49M20 35H86M55 35V49M26 15V54M15 26H92"/>
          <path d="M19 68L83 62L109 82L42 88ZM42 88V106M104 83V105M25 71V93"/></g>
        <path d="M20 69L82 63L108 81L43 87Z" fill="${hex(WOODS.oak.base)}"/>
        <path d="M36 69L75 66L91 77L50 81Z" fill="${c.ivory}"/>
        <path d="M44 71L66 68L78 76L55 78ZM57 69L64 77" fill="none" stroke="${c.teal}" stroke-width="1.4"/>
        <path d="M83 51V65H100V51L92 45Z" fill="${c.ivory}" stroke="${c.navy}" stroke-width="1.3"/>
        <path d="M111 16V64M104 23H123M107 31H121M109 39H125" stroke="${c.brass}" stroke-width="3"/>
        <path d="M0 0H8L12 112H0ZM128 0H121L117 112H128Z" fill="${c.ivory}"/>
        <path d="M16 0L93 112M70 0L126 80" stroke="${c.white}" stroke-width="6" opacity=".24"/>
      </g>
      <g transform="translate(128 80)">
        <rect width="128" height="112" fill="${c.sky}"/>
        <rect x="12" y="18" width="102" height="60" fill="${c.cream}"/>
        <path d="M15 78H113M15 45H113" stroke="${c.sand}" stroke-width="4"/>
        <path d="M22 33H42V43H22ZM25 33L32 25L40 33Z" fill="${c.clay}"/>
        <path d="M57 25H72V43H57ZM81 29H102V43H81Z" fill="${c.ivory}" stroke="${c.navy}"/>
        <path d="M25 61H45V76H25L25 61L35 54L45 61ZM57 52H75V76H57ZM86 58H105V76H86Z" fill="${c.ivory}" stroke="${c.teal}"/>
        <path d="M60 57H72M60 63H72M60 69H72M90 63H101M90 69H101" stroke="${c.navy}" stroke-width="2"/>
        <rect x="18" y="89" width="91" height="7" fill="${hex(WOODS.oak.base)}"/>
        <path d="M25 96V111M102 96V111" stroke="${c.navy}" stroke-width="3"/>
        <path d="M0 0H8L11 112H0ZM128 0H121L117 112H128Z" fill="${c.ivory}"/>
        <path d="M14 0L88 112M69 0L128 87" stroke="${c.white}" stroke-width="6" opacity=".24"/>
      </g>
      <g transform="translate(256 80)">
        <rect width="128" height="112" fill="${c.teal}"/>
        <text x="64" y="23" font-size="21" fill="${c.ivory}">모형 전시</text>
        <rect x="9" y="33" width="110" height="69" fill="${c.cream}"/>
        <path d="M26 66L44 49L62 66V83H26ZM72 51H99V83H72" fill="none" stroke="${c.navy}" stroke-width="2.5"/>
        <path d="M35 70H44V83M78 59H91M78 67H91M19 90H108" stroke="${c.teal}" stroke-width="2"/>
        <text x="64" y="106" font-size="10" fill="${c.navy}">작은 집 · 큰 상상</text>
      </g>
      <rect x="384" y="80" width="128" height="56" fill="${c.navy}"/>
      <text x="448" y="103" font-size="18" fill="${c.ivory}">축척 모형</text>
      <text x="448" y="127" font-size="22" fill="${c.butter}">1 : 100</text>
      <rect x="384" y="140" width="64" height="32" rx="4" fill="${c.navy}"/>
      <text x="416" y="164" font-size="24" fill="${c.ivory}">24-1</text>
      <rect x="448" y="140" width="64" height="32" fill="${c.mint}"/>
      <text x="480" y="161" font-size="17" fill="${c.navy}">분리수거</text>
      <rect x="384" y="176" width="128" height="32" fill="${c.teal}"/>
      <text x="448" y="199" font-size="21" fill="${c.ivory}">열린 전시</text>
      <g transform="translate(0 196)">
        <rect width="128" height="60" fill="${c.navy}"/>
        <path d="M18 13H105V47H18ZM48 13V47M18 32H105M76 32V47M12 7H112M9 10V51" fill="none" stroke="${c.ivory}" stroke-width="1.4"/>
        <path d="M13 7L17 4M13 7L17 10M111 7L107 4M111 7L107 10M9 12L6 16M9 12L12 16" stroke="${c.butter}"/>
      </g>
      <g transform="translate(128 196)">
        <rect width="128" height="60" fill="${c.cream}"/>
        <path d="M14 45H114M28 45V22L63 8L98 22V45M28 22H98M48 45V29H75V45" fill="none" stroke="${c.navy}" stroke-width="2"/>
        <path d="M36 26H43V34H36ZM81 26H89V34H81Z" fill="${c.sky}"/>
        <text x="64" y="57" font-size="10" fill="${c.teal}">우리 동네 설계도</text>
      </g>
      <rect x="256" y="196" width="128" height="60" fill="${c.butter}"/>
      <text x="320" y="220" font-size="19" fill="${c.navy}">설계 · 만들기</text>
      <text x="320" y="246" font-size="17" fill="${c.navy}">건축 실습</text>
      <rect x="384" y="212" width="128" height="44" fill="${c.teal}"/>
      <text x="448" y="240" font-size="23" fill="${c.ivory}">축척 모형관</text>
    </g>
  </svg>`, 512, 256);
}

function art(name, x, y, z, w, h, facing = '+z') {
  const part = decal(M.art, x, y, z, w, h, facing), [u, v, a, b] = panels[name];
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (u + part.uvs[i] * a) / 512;
    part.uvs[i + 1] = (v + part.uvs[i + 1] * b) / 256;
  }
  return part;
}

function beam(material, a, b, width, depth = width) {
  const v = b.map((n, i) => n - a[i]), length = Math.hypot(...v), mid = a.map((n, i) => (n + b[i]) / 2);
  return transform(box(material, ...mid, width, length, depth), {
    rotX: Math.asin(v[2] / length) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI, about: mid,
  });
}

function windowAt(origin, yaw, w, h, room = 'studio') {
  const b = (m, x, y, z, bw, bh, bd) => transform(box(m, x, y, z, bw, bh, bd), { rotY: yaw, move: origin });
  b(M.navy, 0, 0, .015, w + .12, h + .12, .06);
  transform(decal(M.glass, 0, 0, .048, w, h, '+z'), { rotY: yaw, move: origin });
  transform(art(room, 0, -.04, .050, w * .91, h * .82), { rotY: yaw, move: origin });
  for (const x of [-w / 2 - .018, w / 2 + .018]) b(M.ivory, x, 0, .064, .045, h + .10, .065);
  for (const y of [-h / 2 - .018, h / 2 + .018]) b(M.ivory, 0, y, .064, w + .12, .045, .065);
  b(M.ivory, 0, .02, .084, .034, h, .035);
  b(M.ivory, 0, h * .22, .085, w, .033, .035);
  b(M.stone, 0, -h / 2 - .09, .062, w + .25, .09, .20);
}

// A closed triangular ring, rather than a sign with a painted-on hole.
function setSquare() {
  const outer = [[-1.84, 3.58], [-.38, 3.58], [-1.84, 5.17]];
  const inner = [[-1.64, 3.77], [-.82, 3.77], [-1.64, 4.66]];
  const positions = [], normals = [], uvs = [], indices = [];
  const quad = (p, n) => { const k = positions.length / 3; positions.push(...p.flat());
    for (let i = 0; i < 4; i++) normals.push(...n);
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1); indices.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const at = (p, z) => [p[0], p[1], z];
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3;
    quad([at(outer[i], .02), at(outer[j], .02), at(inner[j], .02), at(inner[i], .02)], [0, 0, 1]);
    quad([at(inner[i], -.09), at(inner[j], -.09), at(outer[j], -.09), at(outer[i], -.09)], [0, 0, -1]);
    for (const [loop, sign] of [[outer, 1], [inner, -1]]) {
      const dx = loop[j][0] - loop[i][0], dy = loop[j][1] - loop[i][1], length = Math.hypot(dx, dy);
      const q = [at(loop[i], -.09), at(loop[j], -.09), at(loop[j], .02), at(loop[i], .02)];
      quad(sign > 0 ? q : q.reverse(), [sign * dy / length, -sign * dx / length, 0]);
    }
  }
  allParts().push({ material: M.butter, positions, normals, uvs, indices,
    box: { min: [-1.84, 3.58, -.09], max: [-.38, 5.17, .02] } });
  for (let i = 0; i < 12; i++) {
    box(M.brass, -1.72 + i * .10, 3.615 + (i % 5 === 0 ? .045 : .025), .024, .014, i % 5 === 0 ? .09 : .05, .008);
    if (i < 11) box(M.brass, -1.80 + (i % 5 === 0 ? .04 : .025), 3.79 + i * .105, .024, i % 5 === 0 ? .08 : .05, .014, .008);
  }
}

function planter(x, z, y = .18, flowers = false) {
  cylinder(M.clay, x, y + .13, z, .155, .26, { seg: 8, res: 2 });
  cylinder(M.cream, x, y + .258, z, .174, .045, { seg: 8, res: 2 });
  cylinder(M.dark, x, y + .285, z, .143, .012, { seg: 8, res: 2 });
  if (flowers) {
    for (const [dx, dz, height] of [[-.075, 0, .21], [.06, .035, .31], [.01, -.07, .26]]) {
      box(M.teal, x + dx, y + .29 + height / 2, z + dz, .018, height, .018);
      transform(box(M.sage, x + dx + .025, y + .36, z + dz, .13, .035, .08), { rotZ: 24, about: [x + dx, y + .36, z + dz] });
      roundedBox(M.blush, x + dx, y + .29 + height, z + dz, .105, .075, .105, .027, soft);
    }
  } else {
    roundedBox(M.sage, x, y + .44, z, .31, .35, .32, .12, soft);
    roundedBox(M.mint, x - .025, y + .60, z, .24, .23, .23, .08, soft);
  }
}

function modelTerrace() {
  box(M.navy, 1.56, .28, .85, 1.25, .20, 1.06);
  for (const x of [1.04, 2.08]) for (const z of [.43, 1.27]) box(M.brass, x, .50, z, .055, .24, .055);
  roundedBox(M.wood, 1.56, .67, .85, 1.32, .12, 1.12, .025, { ...soft, uv: .8 });
  box(M.sage, 1.56, .738, .85, 1.20, .016, 1.00);
  for (const x of [1.23, 1.75]) box(M.stone, x, .754, .85, .38, .018, .88);
  // The original three solid models become a flat-roof studio, a house and a tower.
  box(M.ivory, 1.22, 1.03, .63, .30, .54, .35);
  box(M.navy, 1.22, 1.31, .63, .34, .04, .39);
  for (const y of [.90, 1.06, 1.21]) {
    box(M.sky, 1.22, y, .809, .20, .085, .012);
    box(M.teal, 1.378, y, .63, .012, .085, .22);
  }
  box(M.peach, 1.73, 1.035, .63, .32, .55, .36);
  prism(M.clay, M.cream, 1.73, 1.31, .63, .37, .41, .22, { ridge: 'z', slab: .025, res: 5 });
  box(M.navy, 1.73, 1.04, .816, .095, .25, .012);
  box(M.ivory, 1.72, 1.10, .825, .06, .11, .008);
  box(M.sky, 1.79, 1.10, .825, .05, .10, .008);
  box(M.sky, 1.87, .96, 1.10, .25, .39, .25);
  box(M.ivory, 1.87, 1.17, 1.10, .29, .04, .29);
  for (const y of [.86, .99, 1.11]) box(M.navy, 1.87, y, 1.232, .16, .045, .012);
  box(M.ivory, 1.18, .82, 1.10, .20, .12, .18);
  cylinder(M.teal, 1.43, .90, 1.13, .10, .29, { seg: 6, res: 2 });
  box(M.navy, 1.56, .66, 1.408, .73, .28, .026);
  art('scale', 1.56, .66, 1.425, .69, .25);
  // Open exhibition noticeboard, firmly planted on four short timber legs.
  for (const x of [1.30, 1.82]) for (const side of [-1, 1]) {
    beam(M.wood, [x, .18, 1.80 + side * .18], [x, 1.08, 1.80], .045);
  }
  const board = [1.56, .79, 1.888], lean = -Math.atan(.2) * 180 / Math.PI;
  transform(box(M.navy, ...board, .62, .59, .045), { rotX: lean, about: board });
  transform(art('notice', 1.56, .79, 1.914, .56, .53), { rotX: lean, about: board });
}

export default async function make(row) {
  // The plinth alone defines the exact centred 5.3 × 4.9 m collision footprint.
  roundedBox(M.stone, 0, .06, 0, row.w, .12, row.d, .035, soft);
  box(M.ivory, 0, .135, 0, row.w - .14, .03, row.d - .14);
  box(M.stone, 0, .165, 0, row.w - .28, .03, row.d - .28, { uv: 1.3 });
  const cx = -.87, cz = -.325, front = 1.17;
  box(M.navy, cx, .36, cz, 2.98, .36, 3.07);
  box(M.wall, cx, 1.86, cz, 2.90, 2.64, 2.99, { uv: 1.25, res: .85 });
  box(M.brick, cx, .615, cz, 2.92, .23, 3.01, { uv: 1.1 });
  for (const x of [-2.30, .56]) for (const z of [-1.80, 1.15]) box(M.cream, x, 1.86, z, .085, 2.64, .085);
  box(M.navy, cx, 1.84, cz, 3.02, .105, 3.11);
  box(M.sky, cx, 1.91, cz, 3.01, .035, 3.10);
  roundedBox(M.navy, cx, 3.26, cz, 3.10, .16, 3.19, .025, soft);
  box(M.navy, cx, 3.355, cz, 3.04, .03, 3.13);
  // A sign large enough to read from the pavement, above the upper studio glass.
  roundedBox(M.brass, cx, 2.995, front + .060, 2.82, .49, .085, .025, soft);
  art('name', cx, 2.995, front + .105, 2.73, .445);
  for (const x of [-1.58, -.32]) windowAt([x, 2.375, front], 0, .96, .60, x < -1 ? 'studio' : 'gallery');
  windowAt([-1.52, 1.16, front], 0, 1.12, .91, 'gallery');
  for (const y of [1.18, 2.45]) windowAt([-2.32, y, -.37], -90, 1.83, y < 2 ? .91 : .69, 'studio');
  for (const y of [1.18, 2.45]) for (const z of [-1.11, .40]) windowAt([.58, y, z], 90, .89, y < 2 ? .91 : .69, 'studio');
  for (const y of [1.18, 2.45]) for (const x of [-1.65, -.18]) windowAt([x, y, -1.82], 180, .94, y < 2 ? .91 : .69, 'studio');

  // Shallow glazed entrance: the real door is at (0, 2.45), facing the street.
  box(M.stone, 0, .225, 1.80, 1.28, .09, 1.30);
  for (const side of [-1, 1]) {
    box(M.wall, side * .555, .47, 1.79, .085, .40, 1.22);
    decal(M.glass, side * .60, 1.40, 1.78, 1.17, 1.40, side > 0 ? '+x' : '-x');
    for (const z of [1.21, 1.79, 2.386]) box(M.ivory, side * .605, 1.26, z, .055, 2.02, .055);
    box(M.ivory, side * .605, 1.05, 1.80, .055, .035, 1.20);
  }
  roundedBox(M.clay, 0, 2.32, 1.79, 1.47, .13, 1.32, .025, soft);
  for (let i = 0; i < 10; i++) box(i % 2 ? M.cream : M.peach, -.65 + i * .145, 2.27, 2.418, .145, .12, .05);
  box(M.navy, 0, 1.26, row.entrance.z - .025, 1.12, 2.00, .040);
  decal(M.glass, 0, 1.385, row.entrance.z - .003, .96, 1.57, '+z');
  box(M.teal, 0, .435, row.entrance.z - .012, .98, .30, .018);
  for (const x of [-.53, .53]) box(M.ivory, x, 1.26, row.entrance.z - .018, .055, 2.00, .035);
  box(M.ivory, 0, 2.235, row.entrance.z - .019, 1.12, .055, .035);
  box(M.brass, .12, 1.23, row.entrance.z - .005, .54, .032, .010);
  box(M.brass, .32, 1.23, row.entrance.z - .006, .025, .22, .012);
  art('welcome', 0, 1.79, row.entrance.z - .001, .62, .155);
  box(M.stone, 0, .215, 2.28, 1.44, .07, .34);
  box(M.cream, 0, .27, 2.32, 1.23, .04, .26);
  box(M.navy, -.66, 2.055, 2.34, .12, .23, .12);
  box(M.butter, -.66, 2.055, 2.406, .085, .16, .014);
  box(M.navy, .64, 1.99, 2.33, .30, .18, .10);
  art('number', .64, 1.99, 2.385, .27, .135);
  art('elevation', -.60, 1.48, 1.73, .45, .25, '-x');

  // Familiar drafting-tool landmark with an actual open set-square and pivot.
  box(M.navy, cx, 3.445, cz, 2.30, .15, 1.36);
  box(M.teal, cx, 3.55, cz, 2.13, .06, 1.19);
  setSquare();
  const pivot = [-.87, 5.49, -.58];
  for (const x of [-1.63, -.11]) {
    const foot = [x, 3.59, -.58];
    beam(M.navy, foot, pivot, .14, .16);
    beam(x < -1 ? M.brass : M.clay, [x, 3.66, -.485], [-.87, 5.43, -.485], .080, .035);
    box(M.steel, x, 3.60, -.58, .16, .07, .26);
  }
  beam(M.cream, [-.125, 3.64, -.461], [-.211, 3.86, -.461], .075, .016);
  beam(M.dark, [-.11, 3.595, -.450], [-.145, 3.685, -.450], .034, .014);
  cylinder(M.navy, -.87, 5.49, -.58, .205, .24, { axis: 'z', seg: 12, res: 3 });
  cylinder(M.brass, -.87, 5.49, -.445, .164, .04, { axis: 'z', seg: 12, res: 3 });
  cylinder(M.steel, -.87, 5.49, -.417, .052, .025, { axis: 'z', seg: 8, res: 3 });
  cylinder(M.clay, -.87, 5.75, -.58, .060, .26, { seg: 8, res: 3 });

  // Side crane retains its original mast, long fore-and-aft jib and red cap.
  box(M.navy, 1.56, .30, -.95, .72, .24, .72);
  box(M.stone, 1.56, .46, -.95, .44, .08, .44);
  box(M.butter, 1.56, 1.94, -.95, .20, 2.88, .23);
  box(M.brass, 1.56, 3.40, -.38, .25, .16, 2.00);
  beam(M.butter, [1.56, 2.91, -.95], [1.56, 3.40, .31], .07);
  cylinder(M.clay, 1.56, 3.555, -.95, .084, .15, { seg: 8, res: 3 });
  for (const z of [-1.095, -.805]) box(M.navy, 1.686, 1.84, z, .025, 2.50, .025);
  for (let i = 0; i < 9; i++) box(M.steel, 1.697, .65 + i * .27, -.95, .035, .026, .30);
  cylinder(M.navy, 1.56, 2.89, .50, .017, .88, { seg: 6, res: 3, caps: false });
  beam(M.brass, [1.56, 2.45, .50], [1.56, 2.36, .58], .035);
  beam(M.brass, [1.56, 2.36, .58], [1.56, 2.39, .65], .035);
  art('crane', 1.56, .31, -.584, .57, .18);
  modelTerrace();

  // A timber street bench leaves the central entrance path clear.
  for (const x of [-2.04, -1.14]) for (const z of [1.70, 1.98]) box(M.navy, x, .37, z, .055, .38, .055);
  for (const z of [1.70, 1.84, 1.98]) box(M.wood, -1.59, .58, z, 1.15, .055, .11, { uv: .8 });
  for (const x of [-2.04, -1.14]) box(M.navy, x, .79, 1.67, .045, .51, .045);
  for (const y of [.79, .97]) box(M.wood, -1.59, y, 1.67, 1.15, .12, .05, { uv: .8 });
  cylinder(M.ivory, -1.70, .653, 1.84, .045, .40, { axis: 'x', seg: 8, res: 3 });
  cylinder(M.navy, -1.497, .653, 1.84, .019, .005, { axis: 'x', seg: 8, res: 3 });
  cylinder(M.teal, -1.72, .653, 1.84, .048, .032, { axis: 'x', seg: 8, res: 3, caps: false });
  planter(-2.30, 1.84, .18, true);
  planter(2.28, 1.84);
  planter(-2.22, -2.13);
  // Roof water tank and ventilator are mounted on short, visible support feet.
  for (const x of [-.32, .04]) box(M.steel, x, 3.415, -1.38, .075, .09, .30);
  cylinder(M.steel, -.14, 3.68, -1.38, .25, .44, { seg: 10, res: 3 });
  cylinder(M.navy, -.14, 3.915, -1.38, .26, .04, { seg: 10, res: 3 });
  for (const y of [3.52, 3.81]) cylinder(M.ivory, -.14, y, -1.38, .257, .025, { seg: 10, res: 3, caps: false });
  cylinder(M.steel, -1.89, 3.53, -1.44, .065, .32, { seg: 8, res: 3 });
  cylinder(M.navy, -1.89, 3.71, -1.44, .12, .05, { seg: 8, res: 3 });
  // Downpipes, clips, a condenser with brackets, fan cage and service conduit.
  for (const x of [-2.365, .635]) {
    cylinder(M.steel, x, 1.69, -1.84, .027, 2.97, { seg: 6, res: 4, caps: false });
    for (const y of [.51, 1.74, 2.98]) box(M.navy, x, y, -1.84, .075, .035, .075);
    box(M.steel, x, .24, -1.89, .06, .07, .15);
  }
  for (const x of [-.72, -.20]) box(M.steel, x, 1.70, -1.95, .045, .10, .30);
  roundedBox(M.ivory, -.46, 1.94, -1.96, .76, .43, .27, .022, soft);
  cylinder(M.navy, -.62, 1.94, -2.106, .15, .015, { axis: 'z', seg: 12, res: 3 });
  cylinder(M.steel, -.62, 1.94, -2.119, .121, .012, { axis: 'z', seg: 12, res: 3 });
  for (const angle of [0, 45, 90, 135]) transform(box(M.navy, -.62, 1.94, -2.13, .24, .018, .012), { rotZ: angle, about: [-.62, 1.94, -2.13] });
  for (const y of [1.82, 1.90, 1.98, 2.06]) box(M.steel, -.21, y, -2.107, .18, .020, .018);
  box(M.cream, -.04, 1.25, -1.85, .045, 1.20, .045);
  for (const [x, material] of [[1.18, M.teal], [1.63, M.sky]]) {
    roundedBox(material, x, .46, -2.03, .34, .56, .35, .024, soft);
    box(M.navy, x, .755, -2.03, .37, .05, .38);
    box(M.navy, x, .65, -2.214, .20, .045, .012);
    art('recycle', x, .46, -2.211, .26, .13, '-z');
  }
  art('plan', -1.52, .96, -1.877, .47, .22, '-z');

  return {
    materials: [
      { name: 'Warm lime plaster', texture: 0 }, { name: 'Terracotta brick base', texture: 1 },
      { name: 'Speckled limestone paving and sills', texture: 2 }, { name: 'Opaque sky-reflection glass', texture: 3 },
      { name: 'Oak model table and bench', texture: 4 }, { name: 'Korean signs blueprints and glazed studio views', texture: 5 },
      ...[['ivory', 'Ivory joinery'], ['cream', 'Cream trim'], ['navy', 'Navy roof and steelwork'],
        ['teal', 'Teal school paint'], ['butter', 'Butter yellow crane and ruler'], ['brass', 'Drafting brass'],
        ['clay', 'Terracotta canopy and pots'], ['steel', 'Zinc utilities'], ['charcoal', 'Recesses and soil'],
        ['sage', 'Sage foliage'], ['mint', 'Mint highlights'], ['peach', 'Soft coral details'], ['blush', 'Small flowers'],
        ['sky', 'Sky blue models']].map(([key, name]) => ({ name, color: rgb(P[key]) })),
    ],
    textures: [await plasterTexture(P.cream, { size: 256 }), await brickTexture(P.clay, { size: 128, rows: 8 }),
      await concreteTexture(P.sand, { size: 128, joint: .5 }), await glassTexture({ tint: P.sky, size: 128 }),
      await woodTexture('oak', { size: 128, marks: false }), await signAtlas()],
    bake: { rays: 48, far: .65, strength: .40 },
  };
}

// 소담 옷가게: retain the two-storey shop, wraparound porch and offset gabled roof room.
// The small glazed porch extension places the public door on the catalog entrance.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, brickTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c) => `rgb(${c.join(',')})`;
const factor = (c, k = 1) => [...c.map((v) => v / 255 * k), 1];
const soft = { seg: 1, res: 10 };

export default async function make(row) {
  const materials = [], textures = [], M = {};
  const color = (name, c, k = 1) => { M[name] = materials.push({ name, color: factor(c, k) }) - 1; };
  const tex = async (name, recipe) => {
    M[name] = materials.push({ name, texture: textures.length }) - 1;
    textures.push(await recipe);
  };
  await tex('warm lime render', plasterTexture(P.cream, { size: 256, seed: 91 }));
  await tex('sand brick plinth', brickTexture(P.sand, { size: 256, rows: 9, mortar: P.cream }));
  await tex('slate roof tiles', roofTexture(P.navy, { size: 256, rows: 7 }));
  await tex('opaque sky glass', glassTexture({ tint: P.teal, curtain: P.ivory, size: 128 }));

  // Opaque shop-window paintings include merchandise, room depth and reflected sky.
  // Four cells: dress mannequin, hanging clothes, workroom, condenser fan.
  const goods = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="${rgb(P.navy)}"/><stop offset="1" stop-color="${rgb(P.teal)}"/></linearGradient></defs>
    <rect width="256" height="256" fill="url(#g)"/>
    <g stroke="${rgb(P.sand)}" stroke-width="3"><path d="M9 12H119M138 15H247M138 82H247M12 156H118M12 190H118M12 225H118"/></g>
    <g fill="${rgb(P.ivory)}"><path d="M50 25Q64 15 78 25L74 45H54Z"/><rect x="61" y="88" width="6" height="24"/><ellipse cx="64" cy="113" rx="22" ry="4"/></g>
    <path d="M52 37L41 44L33 65L46 70L49 61L43 96Q64 104 86 96L78 61L82 70L96 64L86 44L75 37Q64 47 52 37Z" fill="${rgb(P.blush)}"/>
    <path d="M52 39Q64 53 76 39M48 67H81" fill="none" stroke="${rgb(P.ivory)}" stroke-width="3"/>
    <g fill="none" stroke="${rgb(P.brass)}" stroke-width="2"><path d="M151 18l15 10 14-10M198 18l15 10 15-10"/></g>
    <path d="M157 25l-12 11 7 12 7-5v31h22V43l7 5 6-12-13-11-7 7h-10Z" fill="${rgb(P.butter)}"/>
    <path d="M204 25l-12 11 7 12 7-5v31h21V43l7 5 7-12-13-11-8 7h-9Z" fill="${rgb(P.peach)}"/>
    <g stroke="${rgb(P.ivory)}" stroke-width="1"><path d="M146 93h37v10h-37Z" fill="${rgb(P.mint)}"/><path d="M146 105h37v9h-37Z" fill="${rgb(P.blush)}"/><path d="M195 94h40v8h-40Z" fill="${rgb(P.lilac)}"/><path d="M195 104h40v10h-40Z" fill="${rgb(P.sand)}"/></g>
    <g fill="${rgb(P.peach)}"><rect x="18" y="140" width="16" height="15"/><rect x="40" y="136" width="18" height="19"/><rect x="65" y="142" width="34" height="12"/></g>
    <g fill="${rgb(P.ivory)}"><rect x="17" y="168" width="34" height="19"/><rect x="60" y="171" width="48" height="16"/><rect x="16" y="204" width="19" height="18"/><rect x="43" y="199" width="24" height="23"/><rect x="76" y="204" width="30" height="18"/></g>
    <path d="M5 8L31 8L121 118L105 118Z M133 4L143 4L253 116L239 116Z M6 130L22 130L118 247L106 247Z" fill="${rgb(P.white)}" opacity=".12"/>
    <rect x="128" y="128" width="128" height="128" fill="${rgb(P.ivory)}"/>
    <circle cx="192" cy="192" r="52" fill="${rgb(P.warmGrey)}"/>
    <g fill="${rgb(P.navy)}"><path d="M189 188Q151 141 175 147Q208 145 198 185Z"/><path d="M196 189Q252 165 238 192Q224 220 199 199Z"/><path d="M190 198Q172 253 155 232Q141 203 183 191Z"/></g>
    <g fill="none" stroke="${rgb(P.steel)}" stroke-width="2"><circle cx="192" cy="192" r="42"/><circle cx="192" cy="192" r="32"/><circle cx="192" cy="192" r="21"/><path d="M143 192H241M192 143V241"/></g>
    <circle cx="192" cy="192" r="8" fill="${rgb(P.steel)}"/>
  </svg>`;
  await tex('clothes and service atlas', drawing(goods, 256, 256));

  const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${rgb(P.ivory)}"/>
    <rect x="3" y="3" width="506" height="122" rx="12" fill="${rgb(P.teal)}"/>
    <rect x="10" y="10" width="492" height="108" rx="9" fill="none" stroke="${rgb(P.ivory)}" stroke-width="2"/>
    <path d="M37 38l-17 14 10 19 11-6v33h40V65l10 6 10-19-17-14-10 7H48Z" fill="${rgb(P.ivory)}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <text x="303" y="79" font-size="57" fill="${rgb(P.ivory)}">소담 옷가게</text>
      <rect x="1" y="129" width="254" height="62" fill="${rgb(P.teal)}"/>
      <text x="128" y="158" font-size="28" fill="${rgb(P.ivory)}">영업중</text>
      <text x="128" y="181" font-size="16" fill="${rgb(P.ivory)}">10:00 — 20:00</text>
      <rect x="257" y="129" width="254" height="126" fill="${rgb(P.navy)}"/>
      <text x="384" y="170" font-size="30" fill="${rgb(P.ivory)}">오늘의 옷</text>
      <path d="M290 185H478" stroke="${rgb(P.sand)}" stroke-width="2"/>
      <text x="384" y="218" font-size="22" fill="${rgb(P.butter)}">편안한 일상복</text>
      <text x="384" y="243" font-size="16" fill="${rgb(P.ivory)}">소담 옷가게</text>
      <rect x="1" y="193" width="126" height="62" rx="6" fill="${rgb(P.navy)}"/>
      <text x="64" y="237" font-size="39" fill="${rgb(P.ivory)}">12-3</text>
      <text x="192" y="233" font-size="26" fill="${rgb(P.teal)}">소담</text>
    </g>
  </svg>`;
  await tex('Korean shop sign atlas', drawing(signs, 512, 256));
  for (const [name, c] of Object.entries({ trim: P.ivory, teal: P.teal, clay: P.clay, peach: P.peach, sage: P.sage, mint: P.mint, brass: P.brass, steel: P.steel, navy: P.navy, grey: P.warmGrey, charcoal: P.charcoal, butter: P.butter, blush: P.blush, oak: WOODS.oak.base, sand: P.sand })) color(name, c);

  const wall = M['warm lime render'], brick = M['sand brick plinth'], roof = M['slate roof tiles'];
  const glass = M['opaque sky glass'], stock = M['clothes and service atlas'], label = M['Korean shop sign atlas'];
  const bx = -.1375, bz = -.53825, fw = 4.966, fd = 3.452, front = bz + fd / 2, back = bz - fd / 2;
  const left = bx - fw / 2, right = bx + fw / 2, ex = row.entrance.x, ez = row.entrance.z;
  const atlas = (mat, x, y, z, w, h, face, rect, tw, th) => {
    const p = decal(mat, x, y, z, w, h, face);
    const [u, v, a, b] = rect;
    p.uvs = [u / tw, (v + b) / th, (u + a) / tw, (v + b) / th, (u + a) / tw, v / th, u / tw, v / th];
    return p;
  };
  const stockCell = (x, y, z, w, h, face, cell) => atlas(stock, x, y, z, w, h, face, [(cell % 2) * 128, Math.floor(cell / 2) * 128, 128, 128], 256, 256);
  const sign = (x, y, z, w, h, face, rect) => atlas(label, x, y, z, w, h, face, rect, 512, 256);
  const local = (x, y, z, rot, fn) => {
    const first = allParts().length;
    fn();
    for (const p of allParts().slice(first)) transform(p, { rotY: rot, move: [x, y, z] });
  };
  const window = (x, y, z, w, h, rot = 0, cell = null) => local(x, y, z, rot, () => {
    box(M.navy, 0, 0, .006, w + .08, h + .08, .04);
    if (cell === null) decal(glass, 0, 0, .028, w, h, '+z');
    else stockCell(0, 0, .028, w, h, '+z', cell);
    for (const sx of [-1, 1]) box(M.trim, sx * (w / 2 + .01), 0, .047, .065, h + .12, .095);
    for (const sy of [-1, 1]) box(M.trim, 0, sy * (h / 2 + .015), .047, w + .08, .065, .095);
    box(M.trim, 0, 0, .052, .045, h, .06);
    if (cell === null) box(M.trim, 0, -.11, .052, w, .035, .06);
    box(M.sand, 0, -h / 2 - .07, .078, w + .22, .09, .22);
  });

  // Original main block and its low brick course, flat roof and raised parapets.
  box(M.grey, bx, .08, bz, fw + .08, .16, fd + .08);
  box(wall, bx, 2.145, bz, fw, 4.13, fd, { res: .95, uv: 2 });
  box(brick, bx, .33, bz, fw + .035, .43, fd + .035, { uv: 1.6 });
  box(M.sand, bx, .565, bz, fw + .055, .06, fd + .055);
  box(M.navy, bx, 4.165, bz, 5.216, .13, 3.702);
  for (const sx of [-1, 1]) {
    box(wall, bx + sx * 2.608, 4.27, bz, .1, .28, 3.752);
    box(M.trim, bx + sx * 2.583, 4.425, bz, .15, .07, 3.8);
  }
  for (const [z, depth] of [[-row.d / 2 + .05, .1], [bz + 1.851, .1]]) {
    box(wall, bx, 4.27, z, 5.216, .28, depth);
    box(M.trim, bx, 4.425, z < -2 ? z + .02 : z, 5.316, .07, .14);
  }
  // Fine corner pilasters, lintel band and the three familiar upper front windows.
  for (const x of [left + .07, right - .07]) box(M.sand, x, 2.39, front + .018, .12, 3.64, .06);
  box(M.trim, bx, 4.02, front + .022, fw + .025, .10, .07);
  for (const x of [-1.63, bx, 1.307]) window(x, 3.55, front + .004, .98, .78);
  window(-1.63, 1.30, front + .004, 1.28, 1.26, 0, 0);
  window(1.307, 1.30, front + .004, 1.28, 1.26, 0, 1);
  for (const z of [-1.429, .189]) window(right + .005, 1.25, z, .75, 1.04, 90, z < 0 ? 1 : 0);
  window(left + .015, 3.5, -.70, 1.15, .80, -90);
  window(right + .005, 3.5, -.70, 1.15, .80, 90);

  // A real extension beneath the retained porch: side glazing and door on the entrance plane.
  const vz = (front + ez) / 2, vd = ez - front;
  box(M.sand, ex, .12, vz, 1.10, .24, vd + .08);
  for (const sx of [-1, 1]) {
    box(M.teal, ex + sx * .49, 1.15, vz, .07, 2.06, vd);
    local(ex + sx * .531, 1.22, vz, sx * 90, () => {
      decal(glass, 0, 0, 0, vd - .09, 1.64, '+z');
      box(M.trim, 0, 0, .013, .035, 1.69, .04);
    });
  }
  box(M.trim, ex, 2.17, vz, 1.1, .12, vd + .09);
  box(M.teal, ex, 1.19, ez - .02, .94, 1.94, .075);
  decal(glass, ex, 1.29, ez + .019, .78, 1.50, '+z');
  for (const sx of [-1, 1]) box(M.trim, ex + sx * .49, 1.18, ez, .065, 2.04, .10);
  for (const y of [.22, 2.17]) box(M.trim, ex, y, ez, 1.045, .075, .10);
  box(M.teal, ex, .44, ez + .025, .85, .30, .055);
  box(M.brass, ex, 1.05, ez + .082, .68, .045, .045);
  for (const sx of [-1, 1]) box(M.brass, ex + sx * .29, 1.05, ez + .05, .035, .045, .08);
  sign(ex, 1.62, ez + .023, .46, .12, '+z', [0, 128, 256, 64]);
  roundedBox(M.sand, ex, .065, ez + .20, 1.20, .13, .45, .028, soft);
  roundedBox(M.trim, ex, .155, ez + .075, 1.08, .10, .31, .025, soft);
  box(M.navy, ex, .211, ez + .085, .68, .009, .19);

  // Rust-clay wraparound canopy, with restrained cream stripes on the front fabric.
  const canopyFront = row.d / 2, canopyBack = front - .10, canopyD = canopyFront - canopyBack;
  const canopyZ = (canopyFront + canopyBack) / 2;
  box(M.oak, bx, 2.22, canopyZ, 5.266, .11, canopyD);
  const awning = box(M.clay, bx, 2.32, canopyZ, 5.266, .07, canopyD);
  transform(awning, { rotX: 6, about: [bx, 2.32, canopyZ] });
  for (let i = 0; i < 14; i++) {
    const p = box(M.trim, bx - 2.48 + i * .38, 2.358, canopyZ, .15, .014, canopyD - .02);
    transform(p, { rotX: 6, about: [bx, 2.32, canopyZ] });
  }
  box(M.clay, bx, 2.22, canopyFront - .025, 5.266, .15, .05);
  // Keep the right-hand return reaching the original maximum x extent.
  box(M.clay, 2.47, 2.255, bz, .651, .12, 3.552);
  for (let i = 0; i < 10; i++) box(M.trim, 2.47, 2.32, bz - 1.65 + i * .36, .651, .014, .15);
  for (const x of [-2.6705, 2.3955]) {
    box(M.oak, x, 1.075, canopyFront - .10, .10, 2.15, .10);
    box(M.sand, x, .075, canopyFront - .10, .17, .15, .17);
    box(M.oak, x, 2.15, canopyZ, .10, .09, canopyD);
    const inward = x < 0 ? 1 : -1;
    const brace = box(M.oak, x + inward * .15, 2.00, canopyFront - .10, .065, .44, .07);
    transform(brace, { rotZ: -inward * 45, about: [x + inward * .15, 2.00, canopyFront - .10] });
  }
  for (const z of [-1.96, .90]) box(M.oak, 2.64, 1.08, z, .075, 2.16, .075);

  roundedBox(M.teal, bx, 2.79, front + .125, 2.97, .66, .12, .055, soft);
  sign(bx, 2.79, front + .188, 2.91, .60, '+z', [0, 0, 512, 128]);
  for (const x of [bx - 1.06, bx + 1.06]) {
    box(M.brass, x, 3.15, front + .14, .035, .13, .18);
    box(M.navy, x, 3.17, front + .235, .20, .065, .14);
    box(M.butter, x, 3.132, front + .235, .15, .014, .10);
  }
  box(M.navy, ex + .64, 1.96, ez - .05, .14, .25, .12);
  roundedBox(M.butter, ex + .64, 1.97, ez + .018, .10, .17, .05, .015, soft);
  // Number plate is attached to the porch's right upright rather than suspended in space.
  box(M.trim, ex + .66, 1.61, ez - .075, .28, .18, .08);
  sign(ex + .66, 1.61, ez - .033, .25, .13, '+z', [0, 192, 128, 64]);
  box(M.teal, ex + .64, 1.25, ez - .07, .055, 1.38, .055);

  // Original small roof room, set back left, with its blue-grey gable and ridge cap.
  const hx = -1.3415, hz = -1.198;
  box(M.sand, hx, 4.25, hz, 1.944, .14, 2.026);
  box(wall, hx, 4.585, hz, 1.884, .73, 1.966, { uv: 1.6 });
  prism(roof, wall, hx, 4.95, hz, 2.134, 2.216, .7083, { ridge: 'x', slab: .07, res: 2, uv: 1.6 });
  box(M.navy, hx, row.h - .0433, hz, 2.14, .0866, .13);
  for (const z of [hz - 1.108, hz + 1.108]) box(M.navy, hx, 4.932, z, 2.15, .10, .07);
  for (let i = 0; i < 4; i++) box(M.navy, hx, 4.55 + i * .065, hz + .99, .66, .03, .035);

  // Roof tank is visibly seated on a steel support plinth; low vents remain below the gable ridge.
  const tx = 1.30, tz = -1.38;
  box(M.grey, tx, 4.28, tz, .95, .15, .87);
  cylinder(M.steel, tx, 4.68, tz, .37, .68, { seg: 12, res: 2 });
  for (const y of [4.37, 4.73, 4.99]) cylinder(M.trim, tx, y, tz, .385, .035, { seg: 12, res: 2 });
  cylinder(M.steel, tx, 5.04, tz, .25, .06, { seg: 12, res: 2 });
  cylinder(M.navy, .74, 4.58, .24, .10, .69, { seg: 8, res: 2 });
  cylinder(M.steel, .74, 4.94, .24, .16, .06, { seg: 8, res: 2 });

  // Rear elevation: framed service door, upstairs rooms, supported AC and drainage.
  local(-1.534, 1.06, back - .025, 180, () => {
    box(M.trim, 0, 0, 0, .87, 1.99, .11);
    box(M.teal, 0, -.02, .065, .73, 1.83, .035);
    for (const x of [-.24, -.08, .08, .24]) box(M.mint, x, -.02, .09, .018, 1.64, .015);
    box(M.brass, -.23, -.02, .12, .04, .17, .04);
    box(M.sand, 0, -.985, .035, 1.04, .14, .22);
  });
  window(-1.30, 3.42, back + .014, .93, .80, 180);
  window(.55, 3.42, back + .014, 1.04, .80, 180);
  window(.69, 1.55, back + .014, .85, .70, 180, 2);
  for (const x of [1.13, 1.84]) box(M.navy, x, 2.37, back - .07, .055, .09, .19);
  roundedBox(M.trim, 1.49, 2.70, back - .075, .90, .59, .17, .035, soft);
  stockCell(1.49, 2.70, back - .163, .53, .53, '-z', 3);
  for (const x of [1.15, 1.84]) box(M.grey, x, 2.70, back - .155, .045, .37, .025);
  box(M.trim, 1.96, 2.50, back - .11, .065, .69, .065);
  for (const x of [left + .14, right - .13]) {
    cylinder(M.clay, x, 2.13, back - .09, .045, 4.02, { seg: 8, res: 6 });
    for (const y of [.58, 2.25, 3.81]) box(M.brass, x, y, back - .085, .15, .045, .09);
  }

  // Outdoor garment rail recalls the original display under the left half of the porch.
  const rx = -1.65, rz = 1.84;
  for (const x of [rx - .49, rx + .49]) {
    cylinder(M.brass, x, .69, rz, .022, 1.31, { seg: 8, res: 3 });
    box(M.navy, x, .0325, rz, .09, .065, .37);
  }
  cylinder(M.brass, rx, 1.35, rz, .024, 1.04, { axis: 'x', seg: 8, res: 3 });
  for (const [i, mat] of [M.blush, M.butter, M.mint].entries()) {
    const x = rx - .32 + i * .32;
    box(M.brass, x, 1.29, rz, .025, .13, .025);
    box(mat, x, 1.00, rz, .24, .43, .07);
    for (const s of [-1, 1]) {
      const sleeve = box(mat, x + s * .143, 1.13, rz, .11, .20, .07);
      transform(sleeve, { rotZ: s * 23, about: [x + s * .143, 1.13, rz] });
    }
    box(M.trim, x, 1.16, rz + .039, .09, .033, .01);
  }

  const plant = (x, z, r, mat) => {
    cylinder(M.clay, x, .16, z, r, .32, { seg: 8, res: 2 });
    cylinder(M.sand, x, .325, z, r + .018, .055, { seg: 8, res: 2 });
    cylinder(M.charcoal, x, .357, z, r - .025, .012, { seg: 8, res: 2 });
    box(M.oak, x, .49, z, .035, .30, .035);
    roundedBox(mat, x, .66, z, r * 1.65, .42, r * 1.6, .085, soft);
    for (const s of [-1, 1]) {
      const leaf = box(mat, x + s * r * .65, .54, z, r, .13, r * .8);
      transform(leaf, { rotZ: s * 33, about: [x + s * r * .65, .54, z] });
    }
  };
  plant(-2.35, 1.64, .18, M.sage);
  plant(2.02, 1.78, .19, M.mint);

  // A-frame clothing notice, clear of the central doorway and its step.
  for (const s of [-1, 1]) {
    const board = box(M.oak, .94, .39, 1.90 + s * .10, .49, .79, .045);
    transform(board, { rotX: -s * 13, about: [.94, .39, 1.90 + s * .10] });
  }
  const notice = sign(.94, .43, 2.028, .43, .62, '+z', [256, 128, 256, 128]);
  transform(notice, { rotX: -13, about: [.94, .39, 2.00] });
  cylinder(M.brass, .94, .778, 1.90, .025, .53, { axis: 'x', seg: 8, res: 2 });

  // Narrow timber bench and lidded recycling bin fit beneath the return canopy.
  for (const z of [-.68, .22]) box(M.navy, 2.55, .22, z, .25, .40, .08);
  for (const x of [2.44, 2.57, 2.70]) box(M.oak, x, .45, -.23, .105, .07, 1.13);
  for (const z of [-.68, .22]) box(M.navy, 2.73, .63, z, .045, .48, .06);
  for (const y of [.65, .80]) box(M.oak, 2.74, y, -.23, .06, .10, 1.13);
  roundedBox(M.teal, 2.53, .28, -1.52, .34, .52, .36, .04, soft);
  box(M.charcoal, 2.53, .02, -1.52, .28, .04, .30);
  box(M.navy, 2.53, .555, -1.52, .38, .06, .40);
  box(M.trim, 2.726, .35, -1.52, .012, .17, .16);

  return { materials, textures, bake: { rays: 48, far: 1.2, strength: .48 } };
}

// School art-supply and instrument storage. The six catalog variants retain their original open/closed layouts.
import { box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE as P, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';
import { restoredMaterials } from './_bundle-prp063-materials.mjs';

const M = { wood: 0, mint: 1, sky: 2, blush: 3, butter: 4, peach: 5, dark: 6, metal: 7, print: 8, rubber: 9, sourceFront: 10, ivory: 11 };
const rgba = c => [...c.map(v => v / 255), 1];
const ink = `rgb(${P.navy.join(',')})`;
const cream = `rgb(${P.ivory.join(',')})`;

function bx(mat, x, y, z, w, h, d) {
  return box(mat, x, y, z, w, h, d, { uv: .42 });
}
function rb(mat, x, y, z, w, h, d, r = .012) {
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 2, uv: .7 });
}
function cyl(mat, x, y, z, r, len, axis = 'y', seg = 10) {
  return cylinder(mat, x, y, z, r, len, { axis, seg, res: .16 });
}

// A shared print sheet: compact Korean bin labels, cabinet nameplates and instrument-care icons.
async function printSheet() {
  const entries = [
    ['미술 재료', '#d9eee3'], ['붓', '#f5df9e'], ['색연필', '#d8e8f4'], ['물감', '#f3d3d8'],
    ['종이', '#ede6d4'], ['가위', '#dcebe7'], ['풀 · 테이프', '#f3dfb4'], ['찰흙', '#e7d9ee'],
    ['악기 보관', '#d8e9eb'], ['현악기', '#f1debd'], ['리코더', '#dbe9d0'], ['타악기', '#f2d4d2'],
    ['조심히 사용', '#f6e8ba'], ['01', '#d9e9e6'], ['음악실', '#e9dfea'], ['정리함', '#e6edd8'],
  ];
  const cards = entries.map(([text, bg], i) => {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 128;
    const icon = i === 1 || i === 9
      ? `<path d="M${x + 30} ${y + 82}q12 -16 26 0t26 0" fill="none" stroke="#7a6650" stroke-width="7"/><circle cx="${x + 43}" cy="${y + 47}" r="9" fill="#e7a776"/><path d="M${x + 43} ${y + 56}v19" stroke="#7a6650" stroke-width="6"/>`
      : i === 2 || i === 10
        ? `<path d="M${x + 32} ${y + 40}v38m14 -38v38m14 -38v38m14 -38v38" stroke="#4e9b92" stroke-width="6" stroke-linecap="round"/><circle cx="${x + 39}" cy="${y + 34}" r="4" fill="#ec9175"/><circle cx="${x + 53}" cy="${y + 34}" r="4" fill="#e6bc56"/><circle cx="${x + 67}" cy="${y + 34}" r="4" fill="#7ea6cf"/>`
        : i === 3 || i === 11
          ? `<circle cx="${x + 47}" cy="${y + 54}" r="14" fill="#df9e82"/><circle cx="${x + 77}" cy="${y + 54}" r="14" fill="#80bdb1"/><circle cx="${x + 62}" cy="${y + 77}" r="14" fill="#e7c75f"/>`
          : `<path d="M${x + 34} ${y + 43}h60v32H${x + 34}z" fill="none" stroke="#94aaa0" stroke-width="4"/><path d="M${x + 42} ${y + 51}h44m-44 8h34m-34 8h39" stroke="#94aaa0" stroke-width="3"/>`;
    return `<g><rect x="${x + 5}" y="${y + 5}" width="118" height="118" rx="15" fill="${bg}" stroke="#b7aa91" stroke-width="3"/>${icon}<text x="${x + 64}" y="${y + 108}" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${text.length > 5 ? 18 : 22}" font-weight="bold" fill="${ink}">${text}</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${cream}"/>${cards}</svg>`, 512, 512);
}

function print(code, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), col = code % 4, row = Math.floor(code / 4);
  p.uvs = p.uvs.map((n, i) => {
    const origin = i % 2 ? row * 128 : col * 128;
    return (origin + 4 + n * 120) / 512;
  });
  return p;
}

function shell(W, D, H, t = .035, kind = 'art', sourceColors = false, frontInset = 0) {
  const panelMat = sourceColors ? M.ivory : M.wood, trimMat = sourceColors ? M.ivory : M.butter;
  const caseD = D - frontInset, caseZ = -frontInset / 2, frontZ = D / 2 - frontInset;
  // On the closed originals the pulls project beyond the carcass. Keep that depth relationship.
  rb(panelMat, 0, H - t / 2, caseZ, W, t, caseD, .008);
  bx(panelMat, 0, t / 2, caseZ, W, t, caseD);
  for (const sx of [-1, 1]) rb(M.wood, sx * (W / 2 - t / 2), H / 2, caseZ, t, H - 2 * t, caseD, .008);
  bx(M.wood, 0, H / 2, -D / 2 + t / 2 + (sourceColors ? .006 : 0), W - 2 * t, H - 2 * t, t);
  // A restrained edge band and a recessed, easy-clean toe strip.
  bx(trimMat, 0, H - t - .008, frontZ - .018, W - 2 * t, .012, .014);
  bx(M.dark, 0, .045, frontZ - .016, W - .12, .022, .012);
  for (const sx of [-1, 1]) {
    bx(M.metal, sx * (W / 2 - .065), .070, frontZ - .009, .028, .018, .008);
    bx(M.metal, sx * (W / 2 - .065), .070, -D / 2 + .009, .028, .018, .008);
  }
  // A compact rear service panel, vent slots and a Korean inventory plate give the usually overlooked back a finish.
  const panelW = W * .56, panelH = H * .34, panelY = H * .43, backZ = -D / 2 + (sourceColors ? .004 : .003);
  for (const sx of [-1, 1]) bx(trimMat, sx * panelW / 2, panelY, backZ, .010, panelH, .006);
  for (const sy of [-1, 1]) bx(trimMat, 0, panelY + sy * panelH / 2, backZ, panelW, .010, .006);
  for (let i = 0; i < 5; i++) bx(M.dark, 0, H * .135 + i * .018, backZ, W * .30, .007, .006);
  const labelCode = kind === 'music' ? 14 : 15, labelY = H * .80;
  bx(M.dark, 0, labelY, backZ, Math.min(.33, W * .34), .090, .006);
  print(labelCode, 0, labelY, -D / 2 + (sourceColors ? .0005 : -.001), Math.min(.30, W * .31), .068, '-z');
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    fastener(sx * panelW * .42, panelY + sy * panelH * .42, -D / 2 + .004, '-z', .009);
  }
}

function fastener(x, y, z, face = '+z', size = .012, seg = 8) {
  // Small flush round heads; the cylinder's outer edge remains inside the cabinet silhouette.
  const at = face === '-z' ? z - .002 : face === '+x' ? x + .002 : face === '-x' ? x - .002 : z + .002;
  if (face === '+x' || face === '-x') cyl(M.metal, at, y, z, size, .004, 'x', seg);
  else cyl(M.metal, x, y, at, size, .004, 'z', seg);
}

function addFrontBadge(W, D, H, label, code) {
  const z = D / 2 - .006, bw = Math.min(.42, W * .36), bh = .105, x = -W * .30, y = H - .092;
  bx(M.dark, x, y, z - .003, bw, bh, .006);
  print(code, x, y, z + .001, bw - .022, bh - .02);
  for (const sx of [-1, 1]) fastener(x + sx * (bw / 2 - .018), y, z, '+z', .008);
}

function addArtCell(row, x, floorY, z, cw, ch, idx) {
  const palette = [M.mint, M.sky, M.butter, M.blush, M.peach];
  const body = palette[idx % palette.length], baseY = floorY + .045, front = z + .085;
  const mode = idx % 5;
  if (mode === 0 || mode === 3) {
    // Open plastic caddy with a raised grip and an assortment of blunt classroom markers.
    bx(body, x, baseY + .025, z + .015, Math.min(.21, cw * .68), .05, .16);
    bx(body, x, baseY + .065, front, Math.min(.21, cw * .68), .075, .018);
    bx(M.dark, x, baseY + .105, front - .002, .045, .018, .009);
    const count = 4;
    const colors = [M.peach, M.sky, M.blush, M.butter];
    for (let j = 0; j < count; j++) {
      const px = x + (j - (count - 1) / 2) * .034;
      bx(colors[(idx + j) % colors.length], px, baseY + .16 + (j % 2) * .012, z + .006, .018, .18 + (j % 2) * .025, .018);
      bx(M.metal, px, baseY + .255 + (j % 2) * .012, z + .006, .018, .012, .019);
    }
  } else if (mode === 1) {
    // Three little paint pots with contrasting caps and a tidy paper label.
    for (let j = 0; j < 3; j++) {
      const px = x + (j - 1) * .066;
      cyl([M.peach, M.sky, M.mint][(idx + j) % 3], px, baseY + .071, z + .015, .027, .105, 'y', 8);
      cyl(M.butter, px, baseY + .129, z + .015, .028, .018, 'y', 8);
      bx(M.dark, px, baseY + .047, z + .043, .035, .017, .004);
    }
  } else if (mode === 2) {
    // Neatly stacked coloured drawing paper and a small binder clip.
    const paper = [M.butter, M.blush, M.sky, M.mint];
    for (let j = 0; j < 4; j++) bx(paper[(idx + j) % paper.length], x, baseY + .012 + j * .012, z + .02, cw * .53, .012, .14);
    bx(M.metal, x + cw * .20, baseY + .064, z + .045, .028, .020, .018);
    print(4, x, baseY + .096, front, .11, .035);
  } else {
    // Brush cup and brush handles, with coloured ferrules visible above the rim.
    cyl(body, x, baseY + .085, z + .015, .062, .17, 'y', 10);
    cyl(M.dark, x, baseY + .168, z + .015, .062, .016, 'y', 10);
    for (let j = -1; j <= 1; j++) {
      const px = x + j * .031;
      bx([M.peach, M.butter, M.sky][j + 1], px, floorY + .245 + (j === 0 ? .012 : 0), z + .015, .014, .13 + (j === 0 ? .020 : 0), .014);
      bx(M.dark, px, floorY + .319 + (j === 0 ? .012 : 0), z + .015, .018, .025, .018);
    }
  }
  if (idx % 3 === 0) print([1, 2, 3, 5, 6][idx % 5], x, floorY + .012, row.d / 2 - .042, Math.min(.12, cw * .45), .025);
}

function openArt(row, cols, reinforced = false) {
  const { w: W, d: D, h: H } = row, t = .035;
  shell(W, D, H, t, 'art');
  const rows = 3, shelfT = .026, innerW = W - 2 * t, innerD = D - 2 * t;
  const shelfYs = [H / 3, 2 * H / 3];
  for (const y of shelfYs) bx(M.wood, 0, y, -t / 2, innerW, shelfT, innerD);
  const dividerT = reinforced ? .028 : .020;
  for (let i = 1; i < cols; i++) bx(M.wood, -innerW / 2 + innerW * i / cols, H / 2, -t / 2, dividerT, H - 2 * t, innerD);
  if (reinforced) {
    // The 002 retains its heavier front uprights and doubled shelf lips.
    for (let i = 0; i <= cols; i++) {
      const x = -innerW / 2 + innerW * i / cols;
      bx(M.butter, x, H / 2, D / 2 - .028, .022, H - .09, .018);
    }
    for (const y of shelfYs) bx(M.butter, 0, y, D / 2 - .027, innerW, .015, .018);
  }
  // Three readable shelf rows with a repeated, useful classroom sorting rhythm.
  for (let r = 0; r < rows; r++) {
    const floorY = r === 0 ? t + shelfT / 2 : shelfYs[r - 1] + shelfT / 2;
    const topY = r === rows - 1 ? H - t : shelfYs[r] - shelfT / 2;
    for (let c = 0; c < cols; c++) {
      const cw = innerW / cols, x = -innerW / 2 + cw * (c + .5), ch = topY - floorY;
      addArtCell(row, x, floorY, -.005, cw, ch, r * cols + c + (reinforced ? 1 : 0));
    }
  }
  addFrontBadge(W, D, H, '미술 재료', 0);
  for (const sx of [-1, 1]) for (const y of [.12, H / 3, 2 * H / 3, H - .12]) fastener(sx * (W / 2 - .018), y, D / 2 - .012, '+z', .009);
  // A pair of labelled edge tabs distinguishes daily-use and refill shelves.
  for (const [i, y] of shelfYs.entries()) print(i === 0 ? 4 : 6, W * .34, y, D / 2 - .017, .12, .022);
}

function artDrawers(row) {
  const { w: W, d: D, h: H } = row, t = .045, cols = 5, rows = 3;
  shell(W, D, H, t, 'art', true, .06598);
  const cw = W / cols, rh = H / rows, front = D / 2 - .0374;
  // Narrow reveals preserve the original 5-by-3 module grid; every drawer has its own pull and card.
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = -W / 2 + (c + .5) * cw, y = (r + .5) * rh;
    roundedBox(M.sourceFront, x, y, front - .017, cw - .018, rh - .018, .034, .007,
      { seg: 1, res: .35, uv: .7 });
    // Small card holders keep most of the original pink front visible.
    const code = r === 2 && c === 0 ? 0 : [1, 2, 3, 5, 6, 4, 7][(r * cols + c) % 7];
    bx(M.metal, x, y + rh * .23, front + .003, cw * .46, .060, .004);
    print(code, x, y + rh * .23, front + .0055, cw * .42, .050);
    // A projecting bail pull defines the catalog front extent, just as on the source.
    const hw = cw * .29, hy = y - .025;
    // Six-sided rounded grips stay within budget; their foremost vertices set the exact catalog depth.
    cyl(M.metal, x, hy, D / 2 - Math.sqrt(3) * .0035, .007, hw, 'x', 6);
    for (const sx of [-1, 1]) bx(M.metal, x + sx * (hw / 2 - .006), hy, front + .014, .012, .014, .028);
    for (const sx of [-1, 1]) {
      const fx = x + sx * cw * .37;
      fastener(fx, y, front + .003, '+z', .005, 6);
      decal(M.dark, fx, y, front + .0072, .005, .0013, '+z');
    }
  }
  // Drawer stops remain on the cabinet sides, behind the overlapping fronts.
  for (const sx of [-1, 1]) for (const y of [.20, .60, 1.00]) {
    bx(M.metal, sx * (W / 2 - .025), y, D / 2 - .060, .012, .045, .008);
  }
}

function instrumentCabinet(row, doors) {
  const { w: W, d: D, h: H } = row, t = .045;
  const caseInset = doors === 3 ? .068 : .06598, frontInset = doors === 3 ? .0385 : .037365;
  shell(W, D, H, t, 'music', true, caseInset);
  const front = D / 2 - frontInset, doorT = doors === 3 ? .035 : .03395;
  const pitch = W / doors, gap = doors === 3 ? .025 : .0265, dw = pitch - gap;
  const doorY = H / 2, doorH = H - .025;
  for (let i = 0; i < doors; i++) {
    const x = -W / 2 + pitch * (i + .5), left = x - dw / 2, right = x + dw / 2;
    // Interior samples localize the baked shade to the edges of a genuinely solid, matte slab.
    roundedBox(M.sourceFront, x, doorY, front - doorT / 2, dw, doorH, doorT, .009,
      { seg: 1, res: .20, uv: .7 });
    // Flush hinge leaves and rolled hinge pins sit on the original colored door face.
    for (const y of [.26, .90, 1.53]) {
      bx(M.metal, left + .012, y, front + .004, .008, .043, .006);
      bx(M.metal, left + .022, y, front + .002, .018, .014, .004);
      cyl(M.metal, left + .012, y, front + .008, .0035, .035, 'y', 6);
    }
    // Slim vertical pull, mounted toward each door's free edge.
    const hx = right - dw * .23, hy = .90;
    rb(M.metal, hx, hy, D / 2 - .006, .012, .16, .012, .004);
    for (const sy of [-1, 1]) bx(M.metal, hx, hy + sy * .064, front + .017, .020, .016, .034);
    // A small lock escutcheon and key slot, below each handle.
    fastener(hx, hy - .15, front + .004, '+z', .009, 6);
    decal(M.dark, hx, hy - .15, front + .0082, .0025, .009, '+z');
    const code = i === 0 ? 8 : [9, 10, 11, 12][(i - 1) % 4];
    bx(M.metal, x, H - .19, front + .002, Math.min(.15, dw * .48), .067, .004);
    print(code, x, H - .19, front + .0045, Math.min(.14, dw * .44), .057);
    fastener(x, .07, front + .003, '+z', .005, 6);
    fastener(x, H - .07, front + .003, '+z', .005, 6);
  }
  // Back-side service seams and screw caps echo the original plain rear face without changing its silhouette.
  for (const y of [.18, H - .17]) {
    bx(M.ivory, 0, y, -D / 2 + .006, W - .12, .012, .006);
    for (const sx of [-1, 1]) fastener(sx * (W / 2 - .095), y, -D / 2 + .004, '-z', .009);
  }
}

function openInstrument(row) {
  const { w: W, d: D, h: H } = row, t = .040, cols = 5;
  shell(W, D, H, t, 'music');
  const innerW = W - 2 * t, innerD = D - 2 * t, cw = innerW / cols;
  for (let i = 1; i < cols; i++) {
    const x = -innerW / 2 + i * cw;
    bx(M.wood, x, H / 2, -t / 2, .026, H - 2 * t, innerD);
    // The original's tall, separated instrument slots each get soft bumpers and a padded base cradle.
    bx(M.mint, x, .29, D / 2 - .095, .040, .035, .13);
    bx(M.mint, x, 1.38, D / 2 - .095, .040, .035, .13);
  }
  // Backed felt pads keep instruments from tapping the wood; one adjustable support rail spans the compartments.
  bx(M.sky, 0, .34, -D / 2 + .030, innerW, .16, .025);
  bx(M.blush, 0, 1.39, -D / 2 + .030, innerW, .11, .025);
  for (const sx of [-1, 1]) {
    bx(M.butter, sx * (W / 2 - .065), 1.62, D / 2 - .018, .032, .025, .014);
    fastener(sx * (W / 2 - .065), 1.62, D / 2 - .009, '+z', .010);
  }
  // Two student ukuleles in their slots: softly rounded bodies, sound holes, necks, bridges and strings.
  for (const [i, x] of [[1, -cw], [3, cw]]) {
    const z = D / 2 - .18, lean = i === 1 ? -.018 : .018;
    rb(i === 1 ? M.butter : M.peach, x + lean, .62, z, .19, .28, .055, .055);
    cyl(M.dark, x + lean, .64, z + .030, .036, .006, 'z', 12);
    bx(M.wood, x + lean, .88, z, .075, .38, .050);
    bx(M.dark, x + lean, 1.085, z + .028, .088, .065, .014);
    bx(M.metal, x + lean, .49, z + .032, .105, .018, .009);
    for (let k = -1; k <= 1; k++) {
      bx(M.metal, x + lean + k * .018, .78, z + .029, .004, .39, .003);
      for (const fy of [.80, .86, .92, .98]) bx(M.dark, x + lean + k * .018, fy, z + .030, .070, .006, .004);
    }
    print(9, x + lean, .42, D / 2 - .087, .13, .036);
  }
  // Recorder tubes, a tambourine and a slim music book fill the remaining bays as useful stored contents.
  for (let j = 0; j < 4; j++) {
    const x = -cw * 1.95 + j * .044;
    cyl([M.mint, M.sky, M.blush, M.butter][j], x, .92, D / 2 - .20, .012, .78 + (j % 2) * .08, 'y', 8);
    for (const y of [.70, .84, .98, 1.12]) bx(M.dark, x, y, D / 2 - .187, .013, .008, .006);
  }
  cyl(M.peach, cw * 1.52, .69, D / 2 - .18, .09, .025, 'z', 16);
  cyl(M.butter, cw * 1.52, .69, D / 2 - .164, .064, .006, 'z', 16);
  cyl(M.dark, cw * 1.52, .69, D / 2 - .160, .016, .008, 'z', 10);
  bx(M.sky, -cw * 1.50, .40, D / 2 - .18, .17, .24, .035);
  bx(M.butter, -cw * 1.50, .40, D / 2 - .158, .145, .20, .004);
  print(14, -cw * 1.50, .40, D / 2 - .154, .13, .17);
  // Little top-edge label and a row of metal-safe hooks, all contained inside the original bounds.
  addFrontBadge(W, D, H, '악기 보관', 8);
  for (let i = 0; i < cols; i++) {
    const x = -innerW / 2 + cw * (i + .5);
    bx(M.metal, x, H - .085, D / 2 - .018, .042, .014, .012);
    bx(M.metal, x, H - .107, D / 2 - .018, .010, .032, .010);
  }
  for (const x of [-W / 2 + .07, 0, W / 2 - .07]) for (const y of [.14, H - .14]) fastener(x, y, D / 2 - .010, '+z', .009);
}

export default async function make(row) {
  const short = row.short;
  if (short.includes('art-supply-organizer-001')) openArt(row, 4, false);
  else if (short.includes('art-supply-organizer-003')) artDrawers(row);
  else if (short.includes('art-supply-organizer-002')) openArt(row, 5, true);
  else if (short.includes('instrument-cabinet-001')) instrumentCabinet(row, 3);
  else if (short.includes('instrument-cabinet-003')) instrumentCabinet(row, 5);
  else if (short.includes('instrument-cabinet-002')) openInstrument(row);
  else throw new Error(`Not part of furniture bundle prp063: ${short}`);

  const restored = await restoredMaterials(short, printSheet);
  if (restored) return restored;

  const basePaint = await paintTexture(P.ivory, { size: 128, seed: 631, chips: .997, under: P.sand });
  return {
    materials: [
      { name: 'Birch cabinet wood', texture: 0 },
      { name: 'Mint enamel', texture: 1, color: rgba(P.mint) },
      { name: 'Sky enamel', texture: 1, color: rgba(P.sky) },
      { name: 'Blush enamel', texture: 1, color: rgba(P.blush) },
      { name: 'Butter enamel', texture: 1, color: rgba(P.butter) },
      { name: 'Peach enamel', texture: 1, color: rgba(P.peach) },
      { name: 'Navy recessed detail', color: rgba(P.navy) },
      { name: 'Brushed hardware', texture: 2 },
      { name: 'Korean labels and school icons', texture: 3 },
      { name: 'Soft rubber bumpers', color: [0.30, 0.34, 0.34, 1] },
    ],
    textures: [
      await woodTexture('oak', { size: 128, seed: 632, marks: true }),
      basePaint,
      await metalTexture(P.steel, { size: 128, seed: 633 }),
      await printSheet(),
    ],
  };
}

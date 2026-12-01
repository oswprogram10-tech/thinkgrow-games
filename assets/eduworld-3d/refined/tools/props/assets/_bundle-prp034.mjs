// Shared care furniture: preserve the catalog door counts and reclining bed layouts.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, woodTexture, paintTexture, metalTexture, fabricTexture, drawing } from '../../style.mjs';

// glTF factors are linear; keeping palette colors in their intended sRGB avoids
// washing the pink doors, teal tubing and pastel blankets out under room light.
const rgb = c => c.map(v => {
  const s = v / 255;
  return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
}).concat(1);
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const soft = (m, x, y, z, w, h, d, r = .007, seg = 1) => roundedBox(m, x, y, z, w, h, d, r, { seg, res: 4, uv: .55 });
const tube = (m, x, y, z, radius, length, axis = 'y', seg = 8) => cylinder(m, x, y, z, radius, length, { axis, seg, res: 4, uv: .25 });

// One identical label atlas is reused by every member of the bundle.
async function labels() {
  const titles = ['약품 보관', '손을 씻어요', '거즈 · 붕대', '소독 용품', '비상 구급', '01', '보건실', '편히 쉬어요',
    '돌봄 기록', '난간을 올려요', '02', '03', '04', '05', '점검 완료', '잠금',
    '구급 상자', '소독', '깨끗한 수건', '냉찜질 팩', '안전', 'BRAKE', '세탁 완료', 'CARE 01',
    '환기구', '의료용', '관리 기록', '밴드', '휴식 중', '잠시 쉬어요', '＋', '보호자 확인'];
  const pieces = titles.map((text, i) => {
    const x = i % 4 * 128, y = Math.floor(i / 4) * 64;
    const color = hex(i % 3 === 0 ? P.teal : i % 3 === 1 ? P.clay : P.navy);
    if (i === 8 || i === 26) return `<g transform="translate(${x},${y})"><rect width="128" height="64" fill="${hex(P.ivory)}"/><rect x="7" y="5" width="114" height="12" rx="3" fill="${hex(P.teal)}"/><text x="64" y="14" font-size="10" text-anchor="middle" fill="${hex(P.white)}">${text}</text><path d="M12 26H115M12 37H115M12 48H115M36 20V58M76 20V58" fill="none" stroke="${hex(P.steel)}" stroke-width="1.5"/><path d="m48 25 4 4 7-8m24 17 5 4 7-8" fill="none" stroke="${hex(P.teal)}" stroke-width="2"/></g>`;
    if (i === 24) return `<g transform="translate(${x},${y})"><rect width="128" height="64" fill="${hex(P.sand)}"/>${Array.from({ length: 5 }, (_, j) => `<rect x="9" y="${8 + j * 10}" width="110" height="4" rx="2" fill="${hex(P.warmGrey)}"/>`).join('')}</g>`;
    return `<g transform="translate(${x},${y})"><rect width="128" height="64" fill="${hex(P.ivory)}"/><rect x="3" y="3" width="122" height="58" rx="8" fill="none" stroke="${color}" stroke-width="3"/><text x="64" y="${i === 30 ? 48 : 39}" font-family="WenQuanYi Zen Hei" font-size="${text.length > 6 ? 18 : i === 30 ? 48 : 22}" text-anchor="middle" fill="${color}">${text}</text></g>`;
  });
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" font-family="WenQuanYi Zen Hei">${pieces.join('')}</svg>`, 512, 512);
}

function badge(m, index, x, y, z, w, h, facing = '+z') {
  const part = decal(m, x, y, z, w, h, facing);
  const col = index % 4, row = Math.floor(index / 4);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (col + .025 + part.uvs[i] * .95) / 4;
    part.uvs[i + 1] = (row + .035 + part.uvs[i + 1] * .93) / 8;
  }
  return part;
}

// Short diagonal reflections; the opaque pale-blue panel remains a solid material.
async function glass() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="256"><rect width="128" height="256" fill="${hex(P.sky)}"/><path d="M0 195 105 0h15L0 224ZM15 256 128 46v22L30 256Z" fill="${hex(P.white)}"/><path d="M7 0v256M121 0v256" stroke="${hex(P.teal)}" stroke-width="2"/></svg>`, 128, 256);
}

async function quilting() {
  const lines = Array.from({ length: 9 }, (_, i) => {
    const at = -128 + i * 32;
    return `<path d="M${at} 0l128 128M${at} 128 128 ${at}"/>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${hex(P.white)}"/><g stroke="${hex(P.ivory)}" stroke-width="2" fill="none">${lines}</g><path d="M5 4v120M123 4v120" fill="none" stroke="${hex(P.cream)}" stroke-dasharray="3 3" stroke-width="1"/></svg>`, 128, 128);
}

function fit(row) {
  const parts = allParts(), solid = parts.filter(p => !p.decal);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of solid) for (let i = 0; i < p.positions.length; i++) {
    const k = i % 3;
    min[k] = Math.min(min[k], p.positions[i]); max[k] = Math.max(max[k], p.positions[i]);
  }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const mid = [(max[0] + min[0]) / 2, min[1], (max[2] + min[2]) / 2];
  for (const p of parts) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]);
      const length = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) {
        const v = (p.positions[i + k] - mid[k]) * scale[k];
        p.positions[i + k] = v; p.normals[i + k] = n[k] / length;
        lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v);
      }
    }
    p.box = { min: lo, max: hi };
    // The rounded kit duplicates identical edge vertices at planar texture seams.
    // Our fine, repeating material textures permit welding these seams without
    // changing silhouette, normals, topology or the printed decal UVs.
    if (!p.decal) {
      const positions = [], normals = [], uvs = [], remap = [], seen = new Map();
      for (let i = 0; i < p.positions.length / 3; i++) {
        const key = p.positions.slice(i * 3, i * 3 + 3).concat(p.normals.slice(i * 3, i * 3 + 3)).map(v => Math.round(v * 1e8)).join(',');
        let index = seen.get(key);
        if (index === undefined) {
          index = positions.length / 3; seen.set(key, index);
          positions.push(...p.positions.slice(i * 3, i * 3 + 3));
          normals.push(...p.normals.slice(i * 3, i * 3 + 3));
          uvs.push(...p.uvs.slice(i * 2, i * 2 + 2));
        }
        remap[i] = index;
      }
      p.positions = positions; p.normals = normals; p.uvs = uvs;
      p.indices = p.indices.map(i => remap[i]);
    }
  }
  const points = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`prp034 point budget: ${points} > 6000`);
}

async function cabinet(row, variant) {
  const { w: W, d: D, h: H } = row;
  const count = variant === 0 ? 3 : variant === 1 ? 4 : 5;
  const solid = variant === 2, pitch = (W - .04) / count;
  const WOOD = 0, IVORY = 1, FRAME = 2, METAL = 3, DARK = 4, LABEL = 5, GLASS = 6, ACCENT = 7, PACK = 8, BOTTLE = 9;
  const tint = solid ? P.blush : variant === 0 ? P.teal : P.mint;
  const back = -D / 2, front = D / 2 - .048;
  // Full-height honey-pine carcass, cream shelf lips, and inset back.
  for (const sx of [-1, 1]) soft(WOOD, sx * (W / 2 - .012), H / 2, -.021, .024, H, D - .042, .006);
  for (const y of [.025, H - .015]) soft(WOOD, 0, y, -.021, W, .03, D - .042, .006);
  soft(WOOD, 0, H / 2, back + .009, W - .025, H - .032, .018, .004);
  soft(DARK, 0, .018, -.018, W - .075, .036, D - .09, .006);
  for (const y of [.417, .793, 1.169]) soft(IVORY, 0, y, -.026, W - .035, .023, D - .085, .004);
  for (const sx of [-1, 1]) for (const y of [.041, .417, .793, 1.169, H - .016]) {
    box(IVORY, sx * (W / 2 - .0008), y, -.025, .0016, .005, D - .055);
  }
  for (let i = 1; i < count; i++) soft(IVORY, -W / 2 + .02 + i * pitch, H / 2, -.025, .018, H - .07, D - .09, .004);
  for (let i = 0; i < count; i++) {
    const x = -W / 2 + .02 + pitch * (i + .5), dw = pitch - .012;
    const edge = x - dw / 2 + .014, handleX = x + dw * .30;
    if (solid) {
      soft(FRAME, x, H / 2, front - .004, dw, H - .054, .026, .008);
      // Recessed long panel, numbered label, subtle ventilation and name plate.
      soft(ACCENT, x, 1.08, front + .010, dw - .035, .64, .004, .002);
      badge(LABEL, 5 + (i === 0 ? 0 : i + 4), x, 1.35, front + .014, Math.min(.085, dw - .04), .042);
      badge(LABEL, 2 + i % 3, x, .55, front + .014, dw - .035, .055);
      if (i === 1 || i === 3) badge(LABEL, 30, x, 1.04, front + .014, dw * .55, dw * .55);
      for (let slot = 0; slot < 3; slot++) box(DARK, x, .20 + slot * .017, front + .011, dw * .45, .004, .003);
    } else {
      // Opaque safety glazing is recessed: shelves and supplies remain readable in the deep framed bays.
      const pane = decal(GLASS, x, H / 2, back + .021, dw - .02, H - .075, '+z');
      pane.uvs = [0, 1, 1, 1, 1, 0, 0, 0];
      for (const sx of [-1, 1]) soft(FRAME, x + sx * (dw / 2 - .010), H / 2, front, .020, H - .055, .026, .005);
      for (const y of [.041, H - .041]) soft(FRAME, x, y, front, dw, .026, .026, .005);
      for (const [level, y] of [.049, .429, .805, 1.181].entries()) {
        const z = front - .09, bw = Math.min(.10, dw * .43);
        if ((level + i) % 2 === 0) {
          soft((level + i) % 3 === 0 ? PACK : IVORY, x - dw * .19, y + .066, z, bw, .125, .09, .010);
          badge(LABEL, level === 0 ? 16 : 2, x - dw * .19, y + .07, z + .046, bw * .85, .044);
          tube(BOTTLE, x + dw * .23, y + .064, z, .026, .122, 'y', 8);
          tube(IVORY, x + dw * .23, y + .13, z, .028, .018, 'y', 8);
          badge(LABEL, 17, x + dw * .23, y + .065, z + .0265, .040, .038);
        } else {
          soft(level === 1 ? PACK : ACCENT, x, y + .03, z, dw * .76, .055, .12, .012);
          soft(IVORY, x + .008, y + .074, z, dw * .65, .032, .102, .008);
          badge(LABEL, level === 1 ? 18 : 19, x, y + .036, z + .062, dw * .68, .030);
        }
      }
      badge(LABEL, 2 + i % 3, x, 1.44, front + .014, dw * .65, .055);
    }
    // Raised D pull, lock escutcheon, hinge barrels, and tiny fixing screws.
    const handleY = .775;
    for (const y of [handleY - .044, handleY + .044]) tube(METAL, handleX, y, front + .025, .009, .026, 'z', 6);
    tube(FRAME, handleX, handleY, D / 2 - .008, .008, .100, 'y', 8);
    tube(METAL, handleX, handleY - .09, front + .018, .012, .006, 'z', 8);
    box(DARK, handleX, handleY - .09, front + .022, .002, .012, .002);
    for (const y of [.22, 1.30]) {
      tube(METAL, edge, y, front + .015, .007, .047, 'y', 6);
      badge(LABEL, 30, edge + .016, y, front + .015, .011, .011);
    }
  }
  badge(LABEL, 0, 0, H - .016, front + .014, .25, .027);
  // Back panel seams, service sticker and corner fasteners are visible from behind.
  for (const y of [.40, .79, 1.18]) box(IVORY, 0, y, back - .0005, W - .055, .007, .003);
  badge(LABEL, 26, W / 2 - .13, .17, back - .0025, .16, .080, '-z');
  for (const sx of [-1, 1]) for (const y of [.10, H - .10]) tube(METAL, sx * (W / 2 - .045), y, back - .001, .006, .003, 'z', 6);
  for (const p of allParts().filter(p => p.material === WOOD)) p.uvs = p.uvs.map(v => v * .55 / 1.35);
  fit(row);
  return {
    materials: [
      { name: 'Honey-pine carcass', texture: 0 }, { name: 'Cream washable interior', texture: 1, color: rgb(P.ivory) },
      { name: 'Colored rounded door frames', texture: 1, color: rgb(tint) }, { name: 'Brushed hardware', texture: 2 },
      { name: 'Rubber and shadow seams', color: rgb(P.navy) }, { name: 'Shared Korean care labels', texture: 3 },
      { name: 'Opaque safety glass with reflection', texture: 4 }, { name: 'Shelf packs and panel inset', texture: 1, color: rgb(solid ? P.blush : P.peach) },
      { name: 'Blue and yellow medical packs', texture: 1, color: rgb(variant === 0 ? P.sky : P.butter) },
      { name: 'Amber antiseptic bottles', texture: 1, color: rgb(P.clay) },
    ],
    textures: [await woodTexture('pine', { size: 128, seed: 34 }), await paintTexture(P.white, { size: 128, seed: 34, chips: .999 }), await metalTexture(P.steel, { size: 64, seed: 34 }), await labels(), await glass()],
    bake: { strength: .37, far: .22 },
  };
}

async function bed(row, variant) {
  const { w: W, d: D } = row;
  const FRAME = 0, METAL = 1, RUBBER = 2, LINEN = 3, BLANKET = 4, LABEL = 5, IVORY = 6, ACCENT = 7, QUILT = 8;
  const tint = variant === 0 ? P.teal : variant === 1 ? P.sky : P.mint;
  const cloth = variant === 0 ? P.mint : variant === 1 ? P.lilac : P.sky;
  const frameBack = -D / 2, frameFront = D / 2 - (variant === 2 ? .18 : 0);
  const cz = (frameBack + frameFront) / 2, length = frameFront - frameBack;
  const mattressW = W - .045, angle = [15, 30, 45][variant];
  const hinge = [-.181, -.2265, -.309][variant];
  const headLength = [.83, .84, .86][variant], theta = angle * Math.PI / 180;
  const foot = frameFront - .05, seatLength = foot - hinge;
  // Four castors occupy the original four leg positions; slim legs still reach the deck.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (W / 2 - .064), z = cz + sz * (length / 2 - .09);
    tube(RUBBER, x, .048, z, .048, .037, 'x', 10);
    tube(METAL, x + sx * .021, .048, z, .022, .004, 'x', 8);
    soft(FRAME, x, .10, z, .027, .095, .026, .006);
    soft(FRAME, x, .258, z, .033, .275, .033, .007);
    soft(ACCENT, x + sx * .029, .086, z + .03, .035, .012, .045, .005);
  }
  soft(FRAME, 0, .395, cz, W, .070, length, .015, 2);
  soft(FRAME, 0, .438, cz, W - .055, .020, length - .07, .006);
  soft(LINEN, 0, .500, hinge + seatLength / 2, mattressW, .130, seatLength, .027, 2);
  const headParts = [];
  const head = soft(LINEN, 0, .500, hinge - headLength / 2, mattressW, .130, headLength, .025, 2);
  headParts.push(head);
  // Slightly raised pillow, its cuff and piped edge turn with the original backrest.
  headParts.push(soft(IVORY, 0, .601, hinge - headLength + .21, mattressW * .76, .073, .31, .032, 2));
  headParts.push(soft(LINEN, 0, .603, hinge - headLength + .35, mattressW * .74, .047, .022, .009));
  for (const sx of [-1, 1]) {
    headParts.push(tube(IVORY, sx * (mattressW / 2 - .006), .535, hinge - headLength / 2, .0035, headLength - .04, 'z', 6));
    tube(IVORY, sx * (mattressW / 2 - .006), .535, hinge + seatLength / 2, .0035, seatLength - .04, 'z', 6);
  }
  const pillowLabel = badge(LABEL, 22, mattressW * .25, .640, hinge - headLength + .23, .10, .035, 'up');
  headParts.push(pillowLabel);
  // A visible underside support and hinge keep the backrest mechanically believable.
  const brace = soft(METAL, 0, .382, hinge - headLength * .36, .32, .023, headLength * .72, .007);
  transform(brace, { rotX: angle * .75, about: [0, .43, hinge] });
  for (const x of [-1, 1]) tube(METAL, x * (W / 2 - .057), .48, hinge, .029, .025, 'x', 10);
  for (const p of headParts) transform(p, { rotX: angle, about: [0, .500, hinge] });
  // A folded blanket stays on the horizontal foot section, with a rolled hem.
  const blanketZ = foot - .34;
  soft(BLANKET, 0, .582, blanketZ, mattressW - .035, .037, .50, .014);
  soft(BLANKET, 0, .611, blanketZ - .19, mattressW - .035, .025, .12, .012);
  decal(QUILT, 0, .601, blanketZ + .055, mattressW - .085, .32, 'up');
  for (const sx of [-1, 1]) soft(IVORY, sx * (mattressW / 2 - .07), .603, blanketZ, .012, .005, .45, .002);
  badge(LABEL, 6, mattressW * .27, .604, blanketZ + .10, .12, .045, 'up');
  // Original long side rails and regularly spaced vertical posts, with release locks.
  const railBack = [-.606, -.673, -.721][variant], railFront = [.694, .74, .62][variant];
  const topY = .824, railX = W / 2 - .015;
  for (const sx of [-1, 1]) {
    const x = sx * railX;
    tube(FRAME, x, topY, (railBack + railFront) / 2, .012, railFront - railBack, 'z', 10);
    tube(METAL, x, .477, (railBack + railFront) / 2, .009, railFront - railBack, 'z', 8);
    for (let i = 0; i < 4; i++) {
      const z = railBack + .045 + (railFront - railBack - .09) * i / 3;
      tube(FRAME, x, .650, z, .009, .347, 'y', 8);
      if (i === 0 || i === 3) {
        soft(ACCENT, x, .46, z, .034, .050, .045, .008);
        tube(METAL, x + sx * .018, .46, z, .008, .004, 'x', 6);
      }
    }
    soft(FRAME, x, .787, .05, .012, .054, .21, .005);
    badge(LABEL, 9, x + sx * .0065, .787, .05, .18, .041, sx > 0 ? '+x' : '-x');
  }
  if (variant === 2) for (const sx of [-1, 1]) tube(FRAME, sx * (W / 2 - .03), .63, D / 2 - .013, .012, .43, 'y', 8);
  // Low foot-end chart pocket fits within the original silhouette.
  const chartZ = frameFront - .019;
  soft(ACCENT, 0, .335, chartZ, .27, .15, .018, .009);
  badge(LABEL, 8, 0, .342, chartZ + .010, .23, .12);
  soft(METAL, 0, .416, chartZ + .003, .075, .014, .018, .005);
  badge(LABEL, 23, -W * .25, .397, frameFront + .0005, .12, .035);
  badge(LABEL, [5, 10, 11][variant], W * .25, .397, frameFront + .0005, .055, .035);
  badge(LABEL, 14, 0, .397, frameBack - .0005, .15, .035, '-z');
  for (const sx of [-1, 1]) for (const end of [frameBack + .012, frameFront - .012]) {
    soft(ACCENT, sx * (W / 2 - .035), .395, end, .055, .056, .038, .011);
  }
  // Sewn side seam and adjustment crank, tucked inside the footprint.
  soft(IVORY, 0, .47, foot + .001, mattressW - .035, .008, .003, .001);
  tube(METAL, W / 2 - .035, .32, hinge + .23, .011, .085, 'z', 8);
  soft(FRAME, W / 2 - .035, .285, hinge + .27, .020, .075, .020, .006);
  fit(row);
  return {
    materials: [
      { name: 'Powder-coated care frame', texture: 0, color: rgb(tint) }, { name: 'Brushed safety rails', texture: 1 },
      { name: 'Quiet rubber castors', color: rgb(P.navy) }, { name: 'Woven ivory mattress', texture: 2, color: rgb(P.ivory) },
      { name: 'Folded pastel blanket', texture: 2, color: rgb(cloth) }, { name: 'Shared Korean care labels', texture: 3 },
      { name: 'Pillow and sewn trim', texture: 2, color: rgb(P.white) }, { name: 'Rail latches and chart pocket', texture: 0, color: rgb(variant === 2 ? P.teal : P.peach) },
      { name: 'Quilt stitching', texture: 4, color: rgb(cloth) },
    ],
    textures: [await paintTexture(P.white, { size: 128, seed: 34, chips: .999 }), await metalTexture(P.steel, { size: 64, seed: 34 }), await fabricTexture(P.white, { size: 128, seed: 34 }), await labels(), await quilting()],
    bake: { strength: .36, far: .20 },
  };
}

export default async function make(row) {
  const variant = row.short.includes('-003-') ? 2 : row.short.includes('-002-') ? 1 : 0;
  return row.short.includes('medicine-cabinet') ? cabinet(row, variant) : bed(row, variant);
}

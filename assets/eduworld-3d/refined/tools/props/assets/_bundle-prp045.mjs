// PRP045: the original open square plinth, two elliptical plinths, and 3/5/4-leaf screens.
// All six use the same five small texture images. Front is +z; display tops remain clear.
import { allParts, roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { PALETTE as P, WOODS, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

const M = { wood: 0, cap: 1, metal: 2, rubber: 3, cloth: 4, print: 5, teal: 6, blush: 7, sage: 8, seam: 9, paper: 10 };
const fine = { seg: 1, res: 10, uv: 0.7 };
const rgb = c => [...c.map(n => n / 255), 1];
const hex = c => '#' + c.map(n => Math.round(n).toString(16).padStart(2, '0')).join('');
const accents = [P.teal, P.blush, P.sage];

function uvRegion(part, x, y, w, h, tw = 512, th = 256) {
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (x + part.uvs[i] * w) / tw;
    part.uvs[i + 1] = (y + part.uvs[i + 1] * h) / th;
  }
  return part;
}

function print(rect, x, y, z, w, h, facing = '+z') {
  return uvRegion(decal(M.print, x, y, z, w, h, facing), ...rect);
}

function fastBox(mat, x, y, z, w, h, d, r = 0.003) {
  return roundedBox(mat, x, y, z, w, h, d, r, fine);
}

function verticalGrain(part) {
  for (let i = 0; i < part.uvs.length; i += 2) [part.uvs[i], part.uvs[i + 1]] = [part.uvs[i + 1], part.uvs[i]];
  return part;
}

function screw(x, y, z, back = false, radius = 0.004) {
  const dz = back ? -0.0009 : 0.0009, positions = [x, y, z + dz], normals = [0, 0, back ? -1 : 1], uvs = [0.5, 0.5], indices = [];
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    positions.push(x + radius * Math.cos(a), y + radius * Math.sin(a), z + dz);
    normals.push(0, 0, back ? -1 : 1); uvs.push(0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a));
    if (back) indices.push(0, (i + 1) % 6 + 1, i + 1); else indices.push(0, i + 1, (i + 1) % 6 + 1);
  }
  allParts().push({ material: M.metal, positions, normals, uvs, indices,
    box: { min: [x - radius, y - radius, z - 0.001], max: [x + radius, y + radius, z + 0.001] } });
  // A dark slot keeps even these economical seven-point heads readable.
  decal(M.seam, x, y, z + dz + (back ? -0.0001 : 0.0001), radius * 1.2, 0.0008, back ? '-z' : '+z');
}

function ellipse(mat, x, y, z, w, h, d, bevel = 0.007, seg = 32) {
  const part = cylinder(mat, 0, y, 0, 0.5, h, { seg, bevel, res: 10, uv: 0.8 });
  for (let i = 0; i < part.positions.length; i += 3) {
    part.positions[i] = x + part.positions[i] * w;
    part.positions[i + 2] = z + part.positions[i + 2] * d;
    const n = [part.normals[i] / w, part.normals[i + 1], part.normals[i + 2] / d];
    const l = Math.hypot(...n) || 1;
    n.forEach((v, k) => { part.normals[i + k] = v / l; });
  }
  part.box = { min: [x - w / 2, y - h / 2, z - d / 2], max: [x + w / 2, y + h / 2, z + d / 2] };
  return part;
}

function topRing(mat, y, w, d, thickness = 0.006) {
  const part = { material: mat, positions: [], normals: [], uvs: [], indices: [],
    box: { min: [-w / 2, y - 0.0001, -d / 2], max: [w / 2, y, d / 2] } };
  for (let i = 0; i <= 40; i++) {
    const a = 2 * Math.PI * i / 40;
    for (const inset of [0, thickness]) {
      part.positions.push((w / 2 - inset) * Math.cos(a), y, (d / 2 - inset) * Math.sin(a));
      part.normals.push(0, 1, 0); part.uvs.push(i / 40, inset ? 1 : 0);
    }
    if (i < 40) { const k = i * 2; part.indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  allParts().push(part);
}

async function commonTextures() {
  // One shared atlas for all three fabrics: visible woven ground, stitched piping,
  // quiet embroidered stems, and a small sewn Korean maker's tab.
  const panels = accents.map((color, i) => {
    const x = i * 168, base = hex(color), line = hex(i === 0 ? P.navy : i === 1 ? P.clay : P.teal);
    let weave = '';
    for (let yy = 0; yy < 512; yy += 5) weave += `<path d="M${x} ${yy}h164" stroke="${hex(P.ivory)}" stroke-opacity=".08"/>`;
    for (let xx = 0; xx < 164; xx += 5) weave += `<path d="M${x + xx} 0v512" stroke="${line}" stroke-opacity=".045"/>`;
    const plant = `<g fill="none" stroke="${line}" stroke-width="1.5" opacity=".55"><path d="M${x + 82} 455Q${x + 65} 407 ${x + 88} 366M${x + 80} 434q-32-10-25-28q24 0 25 28M${x + 78} 413q31-6 26-24q-20-2-26 24M${x + 81} 391q-25-8-19-24q20 4 19 24"/></g>`;
    return `<g><rect x="${x}" width="164" height="512" fill="${base}"/>${weave}<rect x="${x + 7}" y="7" width="150" height="498" rx="5" fill="none" stroke="${line}" stroke-width="1" opacity=".5"/><rect x="${x + 11}" y="11" width="142" height="490" rx="4" fill="none" stroke="${hex(P.ivory)}" stroke-width=".9" stroke-dasharray="2 3" opacity=".8"/>${plant}<path d="M${x + 35} 466h94" stroke="${line}" opacity=".25"/><rect x="${x + 51}" y="26" width="62" height="18" rx="2" fill="${hex(P.cream)}"/><text x="${x + 82}" y="38" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="8.5" fill="${hex(P.navy)}">함께 쓰는 공간</text><path d="M${x + 55} 29v12m54-12v12" stroke="${line}" stroke-dasharray="1 1"/></g>`;
  }).join('');
  let labels = '';
  for (let i = 0; i < 3; i++) {
    const x = 4 + i * 168;
    labels += `<rect x="${x}" y="4" width="160" height="68" rx="7" fill="${hex(P.cream)}"/><rect x="${x + 3}" y="7" width="154" height="62" rx="5" fill="none" stroke="${hex(accents[i])}" stroke-width="3"/><circle cx="${x + 25}" cy="38" r="15" fill="${hex(accents[i])}"/><text x="${x + 25}" y="43" font-size="15" text-anchor="middle" fill="${hex(P.ivory)}">0${i + 1}</text><text x="${x + 100}" y="34" font-size="19" text-anchor="middle" fill="${hex(P.navy)}">우리 작품</text><text x="${x + 100}" y="54" font-size="10" text-anchor="middle" fill="${hex(P.navy)}">눈으로 감상해요</text>`;
  }
  const graphics = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="${hex(P.ivory)}"/><g font-family="WenQuanYi Zen Hei">${labels}<rect x="4" y="84" width="160" height="52" rx="4" fill="${hex(P.cream)}"/><text x="84" y="106" text-anchor="middle" font-size="14" fill="${hex(P.navy)}">전시 도구</text><text x="84" y="124" text-anchor="middle" font-size="10" fill="${hex(P.navy)}">사용 뒤 제자리에</text><rect x="176" y="84" width="160" height="52" rx="4" fill="${hex(P.cream)}"/><text x="256" y="107" text-anchor="middle" font-size="16" fill="${hex(P.navy)}">살살 접어요</text><text x="256" y="125" text-anchor="middle" font-size="9" fill="${hex(P.navy)}">손가락을 조심해요</text><rect x="348" y="84" width="160" height="52" fill="${hex(P.sand)}"/><text x="428" y="106" text-anchor="middle" font-size="15" fill="${hex(P.navy)}">작품 보관</text><text x="428" y="124" text-anchor="middle" font-size="10" fill="${hex(P.navy)}">그림 · 만들기</text><rect x="4" y="150" width="160" height="72" fill="${hex(P.peach)}"/><path d="M10 158h148M10 212h148" stroke="${hex(P.clay)}"/><text x="84" y="183" text-anchor="middle" font-size="19" fill="${hex(P.navy)}">우리들의 기록</text><text x="84" y="204" text-anchor="middle" font-size="11" fill="${hex(P.navy)}">미술 시간</text></g></svg>`;
  return [
    await woodTexture('oak', { size: 256, seed: 45 }),
    await paintTexture(P.cream, { size: 128, seed: 45, chips: 0.998, under: P.sand }),
    await metalTexture(P.brass, { size: 64, seed: 45 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${hex(P.cream)}"/>${panels}</svg>`, 512, 512),
    await drawing(graphics, 512, 256),
  ];
}

function plinth({ w: W, d: D, h: H }, v) {
  const capH = 0.08, under = H - capH, accent = [M.teal, M.blush, M.sage][v];
  if (v === 0) {
    const bw = W - 0.10, bd = D - 0.10, t = 0.045;
    // Original U-shaped cubby, closed at the back, without a new front door.
    for (const sx of [-1, 1]) verticalGrain(fastBox(M.wood, sx * (bw - t) / 2, (under + 0.014) / 2, 0, t, under - 0.014, bd, 0.007));
    verticalGrain(fastBox(M.wood, 0, (under + 0.014) / 2, -(bd - t) / 2, bw, under - 0.014, t, 0.005));
    fastBox(M.wood, 0, 0.0365, 0, bw, t, bd, 0.006);
    fastBox(M.wood, 0, under - t / 2, 0, bw, t, bd, 0.005);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) fastBox(M.rubber, sx * (bw / 2 - 0.045), 0.007, sz * (bd / 2 - 0.045), 0.065, 0.014, 0.065, 0.005);
    roundedBox(M.cap, 0, H - capH / 2 - 0.0005, 0, W, capH - 0.001, D, 0.018, { seg: 2, res: 0.35, uv: 0.7 });
    // Thin, flush inlaid guide around the usable display surface.
    for (const s of [-1, 1]) {
      fastBox(accent, 0, H - 0.0005, s * (D / 2 - 0.052), W - 0.104, 0.001, 0.0038, 0.0004);
      fastBox(accent, s * (W / 2 - 0.052), H - 0.0005, 0, 0.0038, 0.001, D - 0.104, 0.0004);
    }
    fastBox(accent, 0, under - 0.005, bd / 2 + 0.001, bw - 0.028, 0.009, 0.006, 0.002);
    fastBox(M.metal, 0, under - 0.043, bd / 2 + 0.002, 0.26, 0.112, 0.005, 0.006);
    print([4, 4, 160, 68], 0, under - 0.043, bd / 2 + 0.0047, 0.245, 0.104);
    for (const sx of [-1, 1]) for (const y of [0.09, under - 0.12]) screw(sx * (bw / 2 - t / 2), y, bd / 2 + 0.0015);
    // Small brackets and their fixings are inside the open compartment.
    for (const sx of [-1, 1]) {
      box(M.metal, sx * (bw / 2 - t - 0.012), under - 0.048, -0.22, 0.022, 0.012, 0.05);
      box(M.metal, sx * (bw / 2 - t - 0.005), under - 0.062, -0.22, 0.009, 0.036, 0.05);
    }
    // Stored display cards and a labelled supply box leave most of the cubby open.
    fastBox(M.teal, -0.112, 0.119, -0.045, 0.27, 0.12, 0.34, 0.012);
    fastBox(M.cap, -0.112, 0.182, -0.045, 0.28, 0.016, 0.35, 0.005);
    fastBox(M.rubber, -0.112, 0.135, 0.127, 0.062, 0.013, 0.003, 0.004);
    print([348, 84, 160, 52], -0.112, 0.095, 0.128, 0.13, 0.042);
    for (let i = 0; i < 3; i++) {
      const x = 0.083 + i * 0.048, h = 0.29 + i * 0.05;
      fastBox([M.sage, M.blush, M.cap][i], x, 0.059 + h / 2, 0.095, 0.037, h, 0.28, 0.003);
      box(M.paper, x, 0.059 + h - 0.009, 0.2355, 0.025, 0.005, 0.001);
      box(M.paper, x, 0.059 + h * 0.69, 0.2355, 0.023, 0.056, 0.001);
      for (let j = 0; j < 3; j++) box(M.seam, x, 0.059 + h * 0.69 - 0.014 + j * 0.012, 0.2362, 0.014, 0.001, 0.0004);
      fastBox(M.metal, x, 0.09, 0.238, 0.02, 0.012, 0.002, 0.001);
    }
    print([4, 84, 160, 52], 0, 0.18, -bd / 2 - 0.0005, 0.17, 0.055, '-z');
  } else {
    const k = v === 1 ? 1 / 1.1 : 6 / 7, bw = W * k, bd = D * k;
    ellipse(M.rubber, 0, 0.007, 0, bw * 0.96, 0.014, bd * 0.96, 0.003);
    verticalGrain(ellipse(M.wood, 0, (under + 0.014) / 2, 0, bw, under - 0.014, bd, 0.008));
    ellipse(M.cap, 0, H - capH / 2 - 0.0005, 0, W, capH - 0.001, D, 0.012);
    ellipse(M.cap, 0, 0.053, 0, bw + 0.006, 0.024, bd + 0.006, 0.003);
    ellipse(accent, 0, 0.071, 0, bw + 0.007, 0.006, bd + 0.007, 0.001);
    topRing(accent, H, W - 0.10, D - 0.10);
    // Segmented shell joints echo the original faceted elliptical column.
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, y0 = 0.086, y1 = under - 0.018;
      const x = (bw / 2 + 0.0007) * Math.cos(a), z = (bd / 2 + 0.0007) * Math.sin(a);
      const part = box(M.seam, x, (y0 + y1) / 2, z, 0.0012, y1 - y0, 0.0012);
      // This is an almost flush furniture joint, not a raised decorative batten.
      part.box.min[0] = x - 0.0006; part.box.max[0] = x + 0.0006;
    }
    if (v === 1) {
      ellipse(M.seam, 0, H * 0.43, 0, bw + 0.002, 0.003, bd + 0.002, 0);
      ellipse(accent, 0, H * 0.43 - 0.016, 0, bw + 0.003, 0.022, bd + 0.003, 0.002);
    }
    fastBox(M.metal, 0, under - 0.125, bd / 2 + 0.005, 0.266, 0.106, 0.006, 0.008);
    print([4 + v * 168, 4, 160, 68], 0, under - 0.125, bd / 2 + 0.0082, 0.251, 0.096);
    for (const sx of [-1, 1]) screw(sx * 0.12, under - 0.125, bd / 2 + 0.010);
    // A shallow carrying recess on the back and a protective lip below it.
    fastBox(M.rubber, 0, under * 0.63, -bd / 2 - 0.002, 0.155, 0.031, 0.006, 0.009);
    fastBox(M.wood, 0, under * 0.63 - 0.014, -bd / 2 - 0.005, 0.167, 0.009, 0.011, 0.003);
    for (const sx of [-1, 1]) screw(sx * 0.092, under * 0.63, -bd / 2 - 0.006, true, 0.0035);
    print([4, 84, 160, 52], 0, 0.18, -bd / 2 - 0.001, 0.153, 0.050, '-z');
  }
}

function screen({ w: W, d: D, h: H }, v) {
  const count = [3, 5, 4][v], pitch = W / count, panelD = D * (0.0615 / 0.1415), woodD = D * (0.045 / 0.1415);
  const accent = [M.teal, M.blush, M.sage][v], panels = [];
  for (let i = 0; i < count; i++) {
    const left = -W / 2 + i * pitch + (i ? 0.003 : 0), right = -W / 2 + (i + 1) * pitch - (i < count - 1 ? 0.003 : 0);
    const x = (left + right) / 2, pw = right - left, back = i % 2 ? D / 2 - panelD : -D / 2, front = back + panelD;
    panels.push({ x, back, front, pw });
    // Keep the wood backs and alternating front offsets of the original.
    verticalGrain(roundedBox(M.wood, x, (H + 0.014) / 2, back + woodD / 2, pw, H - 0.014, woodD, 0.007, { seg: 1, res: 10, uv: 0.75 }));
    fastBox(accent, x, H / 2, front - 0.009, pw - 0.078, H - 0.20, 0.0176, 0.006);
    uvRegion(decal(M.cloth, x, H / 2, front + 0.00015, pw - 0.087, H - 0.21, '+z'), v * 168, 0, 164, 512, 512, 512);
    for (const sx of [-1, 1]) {
      // Low glides keep both outside dimensions and the exact floor contact.
      fastBox(M.rubber, x + sx * pw * 0.36, 0.008, back + panelD / 2, 0.045, 0.016, panelD + 0.001, 0.004);
      for (const y of [0.063, H - 0.06]) screw(x + sx * (pw / 2 - 0.022), y, back + woodD + 0.001);
      for (const y of [0.064, H - 0.06]) screw(x + sx * (pw / 2 - 0.022), y, back - 0.0004, true, 0.0035);
      // Mitred corner joinery is expressed by a very fine joint in the wood.
      box(M.seam, x + sx * (pw / 2 - 0.020), H - 0.093, back + woodD + 0.0004, 0.028, 0.0009, 0.0005);
    }
    // Rail-to-stile joints on the original solid wood back, without new panels.
    for (const y of [0.098, H - 0.098]) box(M.seam, x, y, back - 0.00015, pw - 0.038, 0.0008, 0.0003);
    print([176, 84, 160, 52], x, 0.18, back - 0.0002, 0.145, 0.047, '-z');
  }
  for (let i = 0; i < count - 1; i++) {
    const a = panels[i], b = panels[i + 1], x = -W / 2 + (i + 1) * pitch;
    for (const y of [0.30, 0.85, 1.40]) {
      // Offset hinge leaves bridge the unchanged staggered original panels.
      for (const [p, s] of [[a, -1], [b, 1]]) {
        const z = p.back + woodD + 0.002;
        box(M.metal, x + s * 0.016, y, z, 0.025, 0.050, 0.003);
        box(M.metal, x + s * 0.006, y, z / 2, 0.006, 0.034, Math.abs(z) + 0.003);
        screw(x + s * 0.018, y, z + 0.002);
      }
      cylinder(M.metal, x, y, 0, 0.006, 0.056, { axis: 'y', seg: 8, res: 10 });
      for (const dy of [-0.011, 0.011]) cylinder(M.seam, x, y + dy, 0, 0.0063, 0.0015, { axis: 'y', seg: 8, caps: false, res: 10 });
    }
  }
  // A small strap keeper on the back of the end leaf is useful when folded.
  const end = panels[panels.length - 1];
  fastBox(M.rubber, end.x + end.pw * 0.27, H * 0.53, end.back - 0.001, 0.021, 0.13, 0.004, 0.006);
  fastBox(M.metal, end.x + end.pw * 0.27, H * 0.53, end.back - 0.004, 0.032, 0.022, 0.005, 0.004);
}

function exactBounds(row) {
  // Account for tiny face decals and hardware, keeping the entire GLB, including
  // those faces, centred within the catalog envelope rather than relying on tolerance.
  const parts = allParts(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], p.positions[i + k]); hi[k] = Math.max(hi[k], p.positions[i + k]);
  }
  const target = [row.w, row.h, row.d], offset = [-row.w / 2, 0, -row.d / 2];
  const scale = target.map((n, k) => n / (hi[k] - lo[k]));
  for (const p of parts) {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      const n = offset[k] + (p.positions[i + k] - lo[k]) * target[k] / (hi[k] - lo[k]);
      p.positions[i + k] = n; min[k] = Math.min(min[k], n); max[k] = Math.max(max[k], n);
    }
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = scale.map((s, k) => p.normals[i + k] / s), len = Math.hypot(...n) || 1;
      n.forEach((v, k) => { p.normals[i + k] = v / len; });
    }
    p.box = { min, max };
  }
}

export default async function make(row) {
  const v = row.short.includes('-001-') ? 0 : row.short.includes('-003-') ? 1 : 2;
  if (row.short.includes('display-plinth')) plinth(row, v); else screen(row, v);
  exactBounds(row);
  return {
    materials: [
      { name: 'Warm oak / fine grain', texture: 0 },
      { name: 'Warm cream matte display top', texture: 1 },
      { name: 'Brushed brass fittings', texture: 2 },
      { name: 'Rubber glides and recesses', color: rgb(P.charcoal) },
      { name: 'Three tailored woven panels / shared atlas', texture: 3 },
      { name: 'Korean labels / shared atlas', texture: 4 },
      { name: 'Teal upholstery and inlay', texture: 1, color: rgb(P.teal) },
      { name: 'Blush upholstery and inlay', texture: 1, color: rgb(P.blush) },
      { name: 'Sage upholstery and inlay', texture: 1, color: rgb(P.sage) },
      { name: 'Fine joinery and slots', color: rgb(WOODS.walnut.base) },
      { name: 'Warm paper edges', color: rgb(P.cream) },
    ],
    textures: await commonTextures(),
    bake: { rays: 32, strength: 0.42, far: 0.22 },
  };
}

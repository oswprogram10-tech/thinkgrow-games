// prp231: preserve each original fisher's pose and palette while adding fitted workwear details.
import { allParts } from '../../kit.mjs';
import { drawing } from '../../style.mjs';
import { readOriginal, sourcePart, surfaceZ, rgbKey } from './_bundle-prp221-source.mjs';

const LABELS = [
  ['수산물', '신선한 바다', '魚'], ['수산물', '오늘도 활기차게', '魚'],
  ['양식장', '안전 관리', '물'], ['양식장', '건강한 바다', '물'],
  ['연안 어업', '바다를 지켜요', '波'], ['연안 어업', '오늘의 출어', '波'],
  ['오늘의 어획', '싱싱해요', '魚'], ['양식 수산물', '정성껏 키워요', '물'], ['바다 지킴이', '안전 제일', '波'],
];
let atlasPromise;
function labelAtlas() {
  atlasPromise ??= drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="#f5efe2"/>
    ${LABELS.map(([title, sub, icon], i) => {
      const x = (i % 3) * 170 + 5, y = Math.floor(i / 3) * 170 + 5;
      return `<g transform="translate(${x} ${y})"><rect width="160" height="160" rx="20" fill="#e7ddc7" stroke="#958c78" stroke-width="5"/>
        <path d="M14 35h132M14 126h132" stroke="#b9ad92" stroke-width="3"/>
        <circle cx="28" cy="22" r="9" fill="#83a5a1"/><circle cx="132" cy="138" r="7" fill="#83a5a1"/>
        <text x="80" y="78" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${title.length > 4 ? 25 : 31}" font-weight="bold" fill="#37434a">${title}</text>
        <text x="80" y="111" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="19" fill="#58635f">${sub}</text>
        <text x="80" y="151" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="17" fill="#647c78">${icon} · 작업 표식</text></g>`;
    }).join('')}
  </svg>`, 512, 512);
  return atlasPromise;
}

const boxOf = positions => ({
  min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
  max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))),
});

function fitOriginal(row, components) {
  const arrays = [...new Set(components.map(c => c.positions))];
  const all = arrays.flat(), min = [0, 1, 2].map(k => Math.min(...all.map(p => p[k])));
  const max = [0, 1, 2].map(k => Math.max(...all.map(p => p[k])));
  const center = min.map((v, k) => (v + max[k]) / 2);
  const scale = [row.w / (max[0] - min[0]), row.h / (max[1] - min[1]), row.d / (max[2] - min[2])];
  for (const positions of arrays) for (const p of positions) {
    p[0] = (p[0] - center[0]) * scale[0];
    p[1] = (p[1] - min[1]) * scale[1];
    p[2] = (p[2] - center[2]) * scale[2];
  }
  for (const normals of [...new Set(components.map(c => c.normals))]) for (const n of normals) {
    const q = [n[0] / scale[0], n[1] / scale[1], n[2] / scale[2]], len = Math.hypot(...q) || 1;
    for (let k = 0; k < 3; k++) n[k] = q[k] / len;
  }
  for (const c of components) {
    const ids = [...new Set(c.sourceIndices)];
    c.min = [0, 1, 2].map(k => Math.min(...ids.map(i => c.positions[i][k])));
    c.max = [0, 1, 2].map(k => Math.max(...ids.map(i => c.positions[i][k])));
    c.center = c.min.map((v, k) => (v + c.max[k]) / 2);
    c.size = c.min.map((v, k) => c.max[k] - v);
  }
  return { scale, min, max };
}

function patch(material, component, tile, x, y, w, h, { back = false, cols = 4, rows = 4, offset = 0.001 } = {}) {
  const p = { material, positions: [], normals: [], uvs: [], indices: [], decal: true };
  const col = tile % 3, row = Math.floor(tile / 3), u0 = col * 170 + 5, v0 = row * 170 + 5;
  const u1 = u0 + 160, v1 = v0 + 160, sign = back ? -1 : 1;
  for (let iy = 0; iy <= rows; iy++) for (let ix = 0; ix <= cols; ix++) {
    const fx = ix / cols, fy = iy / rows, px = x + (fx - 0.5) * w, py = y + (fy - 0.5) * h;
    p.positions.push(px, py, surfaceZ(component, px, py, back) + sign * offset);
    p.normals.push(0, 0, sign);
    p.uvs.push((u0 + fx * (u1 - u0)) / 512, (v0 + (1 - fy) * (v1 - v0)) / 512);
  }
  for (let iy = 0; iy < rows; iy++) for (let ix = 0; ix < cols; ix++) {
    const a = iy * (cols + 1) + ix, b = a + 1, c = a + cols + 1, d = c + 1;
    p.indices.push(...(back ? [a, d, b, a, c, d] : [a, b, d, a, d, c]));
  }
  p.box = boxOf(p.positions); allParts().push(p); return p;
}

function surfaceLine(material, component, points, width, back = false, offset = 0.001) {
  const sign = back ? -1 : 1;
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i - 1], [x2, y2] = points[i], dx = x2 - x1, dy = y2 - y1;
    const length = Math.hypot(dx, dy) || 1, ox = -dy * width / length / 2, oy = dx * width / length / 2;
    const corners = [[x1 - ox, y1 - oy], [x2 - ox, y2 - oy], [x2 + ox, y2 + oy], [x1 + ox, y1 + oy]];
    const positions = corners.flatMap(([x, y]) => [x, y, surfaceZ(component, x, y, back) + sign * offset]);
    const n = [0, 0, sign];
    allParts().push({ material, positions, normals: [...n, ...n, ...n, ...n], uvs: [0, 0, 1, 0, 1, 1, 0, 1],
      indices: back ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3], decal: true, box: boxOf(positions) });
  }
}

function disk(material, component, x, y, radius) {
  const positions = [x, y, surfaceZ(component, x, y) + 0.001], normals = [0, 0, 1], uvs = [0.5, 0.5], indices = [];
  for (let i = 0; i <= 10; i++) {
    const a = i * Math.PI * 2 / 10, px = x + Math.cos(a) * radius, py = y + Math.sin(a) * radius;
    positions.push(px, py, surfaceZ(component, px, py) + 0.001); normals.push(0, 0, 1); uvs.push(0.5 + Math.cos(a) * 0.5, 0.5 - Math.sin(a) * 0.5);
    if (i < 10) indices.push(0, i + 1, i + 2);
  }
  allParts().push({ material, positions, normals, uvs, indices, decal: true, box: boxOf(positions) });
}

function shoeLine(material, shoe, a, b, width) {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz) || 1;
  const ox = -dz * width / len / 2, oz = dx * width / len / 2;
  const corners = [[a[0] - ox, a[1] - oz], [b[0] - ox, b[1] - oz], [b[0] + ox, b[1] + oz], [a[0] + ox, a[1] + oz]];
  const surfaceY = (x, z) => {
    let best = -Infinity;
    for (let i = 0; i < shoe.sourceIndices.length; i += 3) {
      const [p, q, r] = shoe.sourceIndices.slice(i, i + 3).map(j => shoe.positions[j]);
      const det = (q[2] - r[2]) * (p[0] - r[0]) + (r[0] - q[0]) * (p[2] - r[2]);
      if (Math.abs(det) < 1e-10) continue;
      const u = ((q[2] - r[2]) * (x - r[0]) + (r[0] - q[0]) * (z - r[2])) / det;
      const v = ((r[2] - p[2]) * (x - r[0]) + (p[0] - r[0]) * (z - r[2])) / det;
      if (u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001) best = Math.max(best, u * p[1] + v * q[1] + (1 - u - v) * r[1]);
    }
    return Number.isFinite(best) ? best : shoe.max[1];
  };
  const positions = corners.flatMap(([x, z]) => [x, surfaceY(x, z) + 0.0008, z]);
  allParts().push({ material, positions, normals: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], uvs: [0, 0, 1, 0, 1, 1, 0, 1],
    indices: [0, 1, 2, 0, 2, 3], decal: true, box: boxOf(positions) });
}

function materialFor(materials, cache, color, texture) {
  const key = `${rgbKey(color)}/${texture === undefined ? '-' : texture}`;
  if (cache.has(key)) return cache.get(key);
  const index = materials.length;
  materials.push({ name: texture === undefined ? `Original pigment ${rgbKey(color)}` : 'Shared embroidered Korean work labels', color: [...color, 1], ...(texture === undefined ? {} : { texture }) });
  cache.set(key, index); return index;
}

function equipmentDetails(row, components, material, labelMaterial) {
  const isFish = row.short.includes('fish-market-vendor');
  const isAquaculture = row.short.includes('aquaculture-worker');
  const componentColor = c => rgbKey(c.color);
  const pigment = key => components.find(c => componentColor(c) === key)?.color;
  if (isFish) {
    const tray = components.filter(c => componentColor(c) === '85/109/118' && c.size[0] > 0.43 && c.size[1] < 0.07 && c.size[2] > 0.28)
      .sort((a, b) => b.size[0] - a.size[0])[0];
    if (tray) {
      const screw = material(pigment('218/204/175'));
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) disk(screw, tray, tray.center[0] + sx * tray.size[0] * 0.45, tray.center[1] + sy * tray.size[1] * 0.22, 0.004);
      surfaceLine(screw, tray, [[tray.center[0] - tray.size[0] * 0.28, tray.center[1]], [tray.center[0] + tray.size[0] * 0.28, tray.center[1]]], 0.0025);
    }
    const fish = components.filter(c => componentColor(c) === '85/109/118' && c.size[2] > 0.19 && c.size[0] < 0.12 && c.size[1] < 0.09 && c.center[1] > 1.02);
    const pale = material(pigment('218/204/175')), dark = material(pigment('25/38/50'));
    for (const item of fish) {
      surfaceLine(pale, item, [[item.center[0] - item.size[0] * 0.25, item.center[1]], [item.center[0] + item.size[0] * 0.25, item.center[1]], [item.center[0] + item.size[0] * 0.31, item.center[1] + item.size[1] * 0.16]], 0.0018);
      disk(dark, item, item.center[0], item.center[1] + item.size[1] * 0.22, 0.0028);
    }
  }
  if (isAquaculture) {
    const basket = components.filter(c => componentColor(c) === '154/108/62' && c.size[0] > 0.30 && c.size[1] > 0.18 && c.center[1] > 0.50 && c.center[1] < 0.82)
      .sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
    if (basket) {
      patch(labelMaterial, basket, 7, basket.center[0], basket.center[1] + basket.size[1] * 0.04, Math.min(0.19, basket.size[0] * 0.62), Math.min(0.075, basket.size[1] * 0.36), { offset: 0.0012 });
      const pale = material(pigment('218/204/175'));
      for (const f of [-0.30, 0.30]) {
        const y = basket.center[1] + basket.size[1] * f;
        surfaceLine(pale, basket, [[basket.center[0] - basket.size[0] * 0.38, y], [basket.center[0] + basket.size[0] * 0.38, y]], 0.0022);
      }
    }
  }
  if (row.short.includes('coastal-fisher-001')) {
    const net = components.filter(c => componentColor(c) === '85/109/118' && c.size[0] > 0.20 && c.size[1] > 0.22 && c.size[2] < 0.07 && c.center[1] > 1.0)
      .sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
    if (net) {
      const cord = material(pigment('218/204/175')), [x, y] = net.center, [w, h] = net.size;
      for (const f of [-0.24, 0, 0.24]) surfaceLine(cord, net, [[x - w * 0.27, y + h * f], [x + w * 0.27, y + h * f]], 0.002);
      for (const f of [-0.20, 0, 0.20]) surfaceLine(cord, net, [[x + w * f, y - h * 0.28], [x + w * f, y + h * 0.28]], 0.002);
    }
    const staff = components.filter(c => componentColor(c) === '154/108/62' && c.size[1] > 0.75 && c.size[0] < 0.06)
      .sort((a, b) => b.size[1] - a.size[1])[0];
    if (staff) {
      const wrap = material(pigment('218/204/175')), x = staff.center[0];
      for (const f of [0.69, 0.73, 0.77]) {
        const y = staff.min[1] + staff.size[1] * f;
        surfaceLine(wrap, staff, [[x - staff.size[0] * 0.38, y], [x + staff.size[0] * 0.38, y]], 0.002);
      }
    }
  }
}

export default async function make(row) {
  const { components } = readOriginal(row.short), fit = fitOriginal(row, components);
  const materials = [], cache = new Map(), baseMaterial = color => materialFor(materials, cache, color);
  const sourceParts = [];
  for (const c of components) {
    const part = sourcePart(c, baseMaterial(c.color));
    part.sourceComponent = c.id; sourceParts.push(part); allParts().push(part);
  }
  const labelMaterial = materialFor(materials, cache, [1, 1, 1], 0);
  const findColor = key => components.find(c => rgbKey(c.color) === key)?.color;
  const uniform = components.filter(c => c.size[0] > 0.37 && c.size[1] > 0.40 && c.center[1] > 0.90 && c.center[1] < 1.35)
    .sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
  if (!uniform) throw new Error(`${row.short}: original workwear torso not found`);
  const uniformColor = uniform.color, ivoryColor = findColor('218/204/175');
  if (!ivoryColor) throw new Error(`${row.short}: original ivory trim pigment missing`);
  const ivory = baseMaterial(ivoryColor), ink = baseMaterial(findColor('25/38/50') || findColor('19/18/17') || uniformColor);
  const roleIndex = row.short.includes('fish-market-vendor') ? (row.short.endsWith('001-v1') ? 0 : 1) :
    row.short.includes('aquaculture-worker') ? (row.short.endsWith('001-v1') ? 2 : 3) : (row.short.endsWith('001-v1') ? 4 : 5);

  // A small stitched name patch goes on an existing pale bib for vendors, or
  // the original uniform's open chest area for field workers.
  if (row.short.includes('fish-market-vendor')) {
    const bib = components.filter(c => rgbKey(c.color) === '218/204/175' && c.size[0] > 0.29 && c.size[1] > 0.40 && c.center[1] > 0.85 && c.center[1] < 1.15)
      .sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
    if (bib) patch(labelMaterial, bib, roleIndex, bib.center[0], bib.center[1] + bib.size[1] * 0.40, Math.min(0.18, bib.size[0] * 0.58), 0.074);
    patch(labelMaterial, uniform, 8, uniform.center[0], uniform.center[1] - uniform.size[1] * 0.12, Math.min(0.15, uniform.size[0] * 0.36), 0.062, { back: true });
  } else {
    const x = uniform.center[0], y = uniform.center[1] + uniform.size[1] * 0.015;
    patch(labelMaterial, uniform, roleIndex, x, y, Math.min(0.18, uniform.size[0] * 0.43), 0.076);
    patch(labelMaterial, uniform, 8, x, y - uniform.size[1] * 0.19, Math.min(0.14, uniform.size[0] * 0.35), 0.058, { back: true });
    for (const side of [-1, 1]) {
      const px = x + side * uniform.size[0] * 0.29, py = y - uniform.size[1] * 0.25, pw = uniform.size[0] * 0.16, ph = uniform.size[1] * 0.12;
      surfaceLine(ivory, uniform, [[px - pw / 2, py - ph / 2], [px + pw / 2, py - ph / 2], [px + pw / 2, py + ph / 2], [px - pw / 2, py + ph / 2], [px - pw / 2, py - ph / 2]], 0.0024);
      surfaceLine(ivory, uniform, [[px - pw * 0.32, py + ph * 0.30], [px + pw * 0.32, py + ph * 0.30]], 0.002);
    }
  }

  // Tailored seams, jacket placket, tiny buttons and pocket stitch marks.
  const [cx, cy] = uniform.center, [uw, uh] = uniform.size;
  surfaceLine(ivory, uniform, [[cx - uw * 0.30, cy + uh * 0.34], [cx - uw * 0.16, cy + uh * 0.38], [cx, cy + uh * 0.39], [cx + uw * 0.16, cy + uh * 0.38], [cx + uw * 0.30, cy + uh * 0.34]], 0.0024);
  surfaceLine(ivory, uniform, [[cx - uw * 0.31, cy - uh * 0.31], [cx - uw * 0.16, cy - uh * 0.34], [cx, cy - uh * 0.35], [cx + uw * 0.16, cy - uh * 0.34], [cx + uw * 0.31, cy - uh * 0.31]], 0.0022);
  surfaceLine(ink, uniform, [[cx + uw * 0.30, cy - uh * 0.24], [cx + uw * 0.32, cy - uh * 0.10], [cx + uw * 0.31, cy + uh * 0.12]], 0.0018);
  for (let i = 0; i < 3; i++) disk(ivory, uniform, cx - uw * 0.31, cy - uh * (0.03 + i * 0.085), 0.0034);
  for (const back of [false, true]) {
    surfaceLine(ivory, uniform, [[cx - uw * 0.36, cy - uh * 0.19], [cx - uw * 0.22, cy - uh * 0.18]], 0.002, back);
    surfaceLine(ivory, uniform, [[cx + uw * 0.20, cy - uh * 0.18], [cx + uw * 0.35, cy - uh * 0.19]], 0.002, back);
  }

  // Trouser outseams and shoe welts/laces follow the original leg and foot meshes.
  const trousers = components.filter(c => rgbKey(c.color) === '25/38/50' && c.size[1] > 0.60 && c.center[1] > 0.30 && c.center[1] < 0.70);
  for (const leg of trousers) {
    const x = leg.center[0] + Math.sign(leg.center[0] || 1) * leg.size[0] * 0.31;
    surfaceLine(ink, leg, [[x, leg.min[1] + leg.size[1] * 0.17], [x, leg.max[1] - leg.size[1] * 0.13]], 0.0018);
  }
  const shoes = components.filter(c => rgbKey(c.color) === '25/38/50' && c.center[1] < 0.14 && c.size[0] > 0.09 && c.size[1] < 0.15)
    .sort((a, b) => a.center[0] - b.center[0]).slice(0, 2);
  for (const shoe of shoes) {
    const [x, , z] = shoe.center, [w, h, d] = shoe.size;
    shoeLine(ivory, shoe, [x - w * 0.32, z + d * 0.35], [x + w * 0.32, z + d * 0.35], Math.max(0.0018, h * 0.04));
    for (let i = 0; i < 2; i++) shoeLine(ivory, shoe, [x - w * 0.20, z + d * (0.12 + i * 0.13)], [x + w * 0.20, z + d * (0.12 + i * 0.13)], Math.max(0.0018, h * 0.04));
  }

  equipmentDetails(row, components, color => baseMaterial(color), labelMaterial);

  // Keep each loaded component's fitted centre and size exact; added decoration
  // is a fitted decal and the original carried equipment stays in its pose.
  for (const c of components) {
    const source = sourceParts.find(p => p.sourceComponent === c.id);
    if (!source || source.box.min.some((v, k) => Math.abs(v - c.min[k]) > 1e-6) || source.box.max.some((v, k) => Math.abs(v - c.max[k]) > 1e-6))
      throw new Error(`${row.short}: original component ${c.id} bounds changed`);
  }
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} POSITION points exceeds 6000`);
  if (fit.scale.some(v => !Number.isFinite(v))) throw new Error(`${row.short}: invalid catalog fitting scale`);
  const textures = [await labelAtlas()];
  if (textures.length > 6) throw new Error(`${row.short}: texture budget exceeded`);
  console.log(`${row.short}: ${components.length} original components retained; ${points} POSITION points; ${textures.length} shared texture; fitted dimensions ${row.w.toFixed(4)} x ${row.d.toFixed(4)} x ${row.h.toFixed(4)}`);
  return { materials, textures, bake: { rays: 32, far: row.h * 0.035, strength: 0.20 } };
}

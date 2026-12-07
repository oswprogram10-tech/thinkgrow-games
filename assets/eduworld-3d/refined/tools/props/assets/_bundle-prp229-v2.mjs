// Food-service figures rebuilt from their own source meshes. Source vertices,
// colours and component bounds stay authoritative; new details sit on surfaces.
import { allParts, decal } from '../../kit.mjs';
import { drawing, PALETTE } from '../../style.mjs';
import { bounds, componentsOf, sourceFor } from './_bundle-prp229-source.mjs';

const keyColor = c => c.map(v => Number(v).toFixed(6)).join('/');
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rgb = c => c.map(v => v / 255);
const scaledColor = (c, f) => c.map(v => clamp(v * f, 0.02, 1));
const add = (a, b) => a.map((v, i) => v + b[i]);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const m = Math.hypot(...a) || 1; return a.map(v => v / m); };

function atlasTexture() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#fff8e9"/>
    <g font-family="WenQuanYi Zen Hei,sans-serif" text-anchor="middle" fill="#4c5e67">
      <rect x="8" y="8" width="240" height="112" rx="14" fill="#f3e6cf" stroke="#829fa0" stroke-width="6"/>
      <path d="M30 44h34v24q0 12-17 12T30 68zM64 50h9q12 0 7 12h-9M37 91h44" fill="none" stroke="#9a684d" stroke-width="5" stroke-linecap="round"/>
      <text x="154" y="52" font-size="28">오늘의 커피</text><text x="154" y="88" font-size="19" fill="#a36d52">바리스타</text>
      <rect x="264" y="8" width="240" height="112" rx="14" fill="#f3e6cf" stroke="#c68e96" stroke-width="6"/>
      <path d="M286 43h38v29q0 9-19 9t-19-9zM324 51h8q10 0 6 10h-8M291 91h42" fill="none" stroke="#9a684d" stroke-width="5" stroke-linecap="round"/>
      <text x="414" y="52" font-size="27">시장 간식</text><text x="414" y="88" font-size="19" fill="#a36d52">맛있는 먹거리</text>
      <rect x="8" y="136" width="240" height="112" rx="14" fill="#f3e6cf" stroke="#829fa0" stroke-width="6"/>
      <path d="M30 170h34v24q0 12-17 12t-17-12zM64 176h9q12 0 7 12h-9M37 217h44" fill="none" stroke="#9a684d" stroke-width="5" stroke-linecap="round"/>
      <text x="154" y="180" font-size="26">따뜻한 한 잔</text><text x="154" y="216" font-size="19" fill="#a36d52">커피 안내</text>
      <rect x="264" y="136" width="240" height="112" rx="14" fill="#f3e6cf" stroke="#c68e96" stroke-width="6"/>
      <path d="M286 170h38v29q0 9-19 9t-19-9zM324 178h8q10 0 6 10h-8M291 217h42" fill="none" stroke="#9a684d" stroke-width="5" stroke-linecap="round"/>
      <text x="414" y="180" font-size="25">맛있게 드세요</text><text x="414" y="216" font-size="19" fill="#a36d52">서빙 직원</text>
    </g>
  </svg>`, 512, 256);
}

function scaledPoint(p, source, scale) {
  return [(p[0] - source.box.center[0]) * scale[0], (p[1] - source.box.min[1]) * scale[1], (p[2] - source.box.center[2]) * scale[2]];
}

function addSurfacePart(material, colorGroup, source, scale) {
  const byPosition = new Map(), normalSums = [], positions = [], uvs = [], indices = [];
  for (const c of colorGroup) {
    const local = [];
    for (let i = 0; i < c.positions.length; i += 3) {
      const p = scaledPoint(c.positions.slice(i, i + 3), source, scale);
      const rawNormal = c.normals.slice(i, i + 3);
      const n = unit([rawNormal[0] / scale[0], rawNormal[1] / scale[1], rawNormal[2] / scale[2]]);
      const key = p.map(v => v.toPrecision(9)).join(',');
      const index = byPosition.get(key);
      if (index !== undefined) {
        normalSums[index] = normalSums[index].map((v, k) => v + n[k]);
        local.push(index);
      } else {
        const next = positions.length / 3;
        byPosition.set(key, next);
        positions.push(...p);
        normalSums.push([...n]);
        uvs.push(p[0], p[1]);
        local.push(next);
      }
    }
    for (const i of c.indices) indices.push(local[i]);
  }
  const normals = normalSums.flatMap(unit);
  allParts().push({ material, positions, normals, uvs, indices, box: bounds(positions) });
}

function transformedBox(component, source, scale) {
  const p = component.positions, mapped = [];
  for (let i = 0; i < p.length; i += 3) mapped.push(...scaledPoint(p.slice(i, i + 3), source, scale));
  return bounds(mapped);
}

function surfaceZ(component, x, y, source, scale) {
  let best = -Infinity;
  const p = component.positions, n = component.normals, ids = component.indices;
  for (let i = 0; i < ids.length; i += 3) {
    const ia = ids[i], ib = ids[i + 1], ic = ids[i + 2];
    if ((n[ia * 3 + 2] + n[ib * 3 + 2] + n[ic * 3 + 2]) / 3 < 0.2) continue;
    const a = scaledPoint(p.slice(ia * 3, ia * 3 + 3), source, scale);
    const b = scaledPoint(p.slice(ib * 3, ib * 3 + 3), source, scale);
    const c = scaledPoint(p.slice(ic * 3, ic * 3 + 3), source, scale);
    const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(den) < 1e-10) continue;
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / den;
    const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / den;
    const w = 1 - u - v;
    if (u < -1e-5 || v < -1e-5 || w < -1e-5) continue;
    best = Math.max(best, u * a[2] + v * b[2] + w * c[2]);
  }
  return Number.isFinite(best) ? best : transformedBox(component, source, scale).max[2];
}

function atlasDecal(material, center, w, h, tile, surface = '+z') {
  const p = decal(material, ...center, w, h, surface), [tx, ty] = [[0, 0], [256, 0], [0, 128], [256, 128]][tile];
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (tx + p.uvs[i] * 240) / 512;
    p.uvs[i + 1] = (ty + p.uvs[i + 1] * 112) / 256;
  }
  return p;
}

export default async function make(row) {
  const source = sourceFor(row), components = componentsOf(source);
  const scale = [row.w / source.box.size[0], row.h / source.box.size[1], row.d / source.box.size[2]];
  const materials = [], materialByColor = new Map(), groups = new Map();
  const material = (name, color) => {
    const k = keyColor(color);
    if (!materialByColor.has(k)) {
      const i = materials.length;
      materialByColor.set(k, i);
      materials.push({ name: `${name} ${k}`, color: [...color, 1] });
      groups.set(i, []);
    }
    return materialByColor.get(k);
  };
  for (const [i, c] of components.entries()) groups.get(material(`Original vertex colour ${i}`, c.color)).push(c);
  // Weld equal source positions inside each original colour. Every original
  // triangle and component bound remains intact while duplicated face points go.
  for (const [m, cs] of groups) addSurfacePart(m, cs, source, scale);

  const addMaterial = (name, color) => material(name, color);
  const shirt = components[13];
  const apron = components.find(c => c.color[0] > 0.8 && c.color[1] > 0.7 && c.box.size[0] > 0.2 && c.box.center[1] < row.h * 0.72);
  const pocket = components.find((c, i) => i > 40 && keyColor(c.color) === keyColor(shirt.color) && c.box.size[0] > 0.18 && c.box.size[1] < 0.16);
  const shirtShade = addMaterial('Stitching in the original shirt tone', scaledColor(shirt.color, 0.76));
  const apronShade = addMaterial('Apron edge stitching', scaledColor(apron?.color || [0.855, 0.799, 0.687], 0.84));
  const warmAccent = addMaterial('Small brass uniform fasteners', rgb(PALETTE.brass));
  const atlasMaterial = materials.length;
  materials.push({ name: 'Korean work labels', texture: 0 });
  const tile = row.short.includes('restaurant') ? 3 : row.short.includes('market') ? 1 : row.short.includes('barista-002') ? 2 : 0;

  if (apron) {
    const b = transformedBox(apron, source, scale), x = b.center[0], y = b.center[1] + b.size[1] * 0.16;
    const z = Math.min(surfaceZ(apron, x, y, source, scale) + 0.00025, row.d / 2);
    atlasDecal(atlasMaterial, [x, y, z], Math.min(0.16, b.size[0] * 0.58), Math.min(0.075, b.size[1] * 0.17), tile);
    const edge = 0.006, insetX = Math.min(0.01, b.size[0] * 0.07), insetY = Math.min(0.012, b.size[1] * 0.045);
    for (const yy of [b.min[1] + insetY, b.max[1] - insetY]) {
      const zz = Math.min(surfaceZ(apron, x, yy, source, scale) + 0.0002, row.d / 2);
      decal(apronShade, x, yy, zz, b.size[0] - insetX * 2, edge, '+z');
    }
    for (const xx of [b.min[0] + insetX, b.max[0] - insetX]) {
      const zz = Math.min(surfaceZ(apron, xx, b.center[1], source, scale) + 0.0002, row.d / 2);
      decal(apronShade, xx, b.center[1], zz, edge, b.size[1] - insetY * 2, '+z');
    }
  }

  // Collar, placket and tiny buttons stay inside the original torso envelope.
  {
    const b = transformedBox(shirt, source, scale), x = b.center[0];
    const z = Math.min(surfaceZ(shirt, x, b.max[1] - 0.028, source, scale) + 0.00025, row.d / 2);
    decal(shirtShade, x, b.max[1] - 0.027, z, Math.min(0.14, b.size[0] * 0.38), 0.008, '+z');
    const buttonX = x + b.size[0] * 0.04;
    for (let i = 0; i < 3; i++) {
      const y = b.max[1] - 0.065 - i * 0.027;
      const bz = Math.min(surfaceZ(shirt, buttonX, y, source, scale) + 0.0003, row.d / 2);
      decal(warmAccent, buttonX, y, bz, 0.008, 0.008, '+z');
    }
  }

  // A small flat cuff stitch follows the visible front surface of each sleeve.
  for (const i of [14, 15, 26, 27]) {
    const c = components[i];
    if (!c || keyColor(c.color) !== keyColor(shirt.color)) continue;
    const b = transformedBox(c, source, scale), x = b.center[0], y = b.min[1] + b.size[1] * 0.12;
    const z = Math.min(surfaceZ(c, x, y, source, scale) + 0.00015, row.d / 2);
    decal(shirtShade, x, y, z, Math.min(0.052, b.size[0] * 0.52), 0.006, '+z');
  }

  if (pocket) {
    const b = transformedBox(pocket, source, scale), y = b.max[1] - 0.008, x = b.center[0];
    const z = Math.min(surfaceZ(pocket, x, y, source, scale) + 0.00025, row.d / 2);
    decal(shirtShade, x, y, z, Math.min(0.075, b.size[0] * 0.64), 0.005, '+z');
    for (const side of [-1, 1]) {
      const xx = x + side * b.size[0] * 0.39;
      const zz = Math.min(surfaceZ(pocket, xx, b.center[1], source, scale) + 0.00025, row.d / 2);
      decal(shirtShade, xx, b.center[1], zz, 0.003, b.size[1] * 0.6, '+z');
    }
  }

  const badge = components.find(c => c.color[0] > 0.8 && c.box.size[0] > 0.06 && c.box.size[0] < 0.1 && c.box.size[1] < 0.09 && c.box.center[1] > 1.05);
  if (badge) {
    const b = transformedBox(badge, source, scale), z = Math.min(surfaceZ(badge, b.center[0], b.center[1], source, scale) + 0.0002, row.d / 2);
    atlasDecal(atlasMaterial, [b.center[0], b.center[1], z], b.size[0] * 0.82, b.size[1] * 0.7, tile);
  }

  const kind = row.short.includes('restaurant') ? 'server' : row.short.includes('market') ? 'vendor' : 'barista';
  if (kind === 'server') {
    const tray = components.find(c => c.box.size[0] > 0.42 && c.box.size[1] < 0.07 && c.box.size[2] > 0.25);
    if (tray) {
      const b = transformedBox(tray, source, scale), top = Math.min(b.max[1] + 0.00015, row.h);
      const trayAccent = addMaterial('Original tray colour edge', scaledColor(tray.color, 0.72));
      const rim = 0.007, inset = 0.014;
      decal(trayAccent, b.min[0] + inset, top, b.center[2], rim, b.size[2] - inset * 2, 'up');
      decal(trayAccent, b.max[0] - inset, top, b.center[2], rim, b.size[2] - inset * 2, 'up');
      for (const zz of [b.min[2] + inset, b.max[2] - inset]) decal(trayAccent, b.center[0], top, zz, b.size[0] - inset * 2, rim, 'up');

      const dishes = components.filter(c => c !== tray && c.color[0] > 0.78 && c.box.size[0] > 0.1 && c.box.size[2] > 0.1 && c.box.center[1] > tray.box.center[1] && c.box.center[1] < tray.box.center[1] + 0.18 && c.box.center[2] > tray.box.center[2]);
      const garnishGreen = addMaterial('Fresh herb garnish', rgb(PALETTE.sage));
      const garnishPeach = addMaterial('Warm food garnish', rgb(PALETTE.peach));
      for (const [i, dish] of dishes.entries()) {
        const d = transformedBox(dish, source, scale), y = Math.min(d.max[1] + 0.00015, row.h);
        const w = Math.min(0.028, d.size[0] * 0.27), h = Math.min(0.02, d.size[2] * 0.21);
        decal(i % 2 ? garnishGreen : garnishPeach, d.center[0] - w * 0.34, y, d.center[2], w, h, 'up');
        decal(i % 2 ? garnishPeach : garnishGreen, d.center[0] + w * 0.38, y, d.center[2] - h * 0.18, w * 0.68, h * 0.66, 'up');
        decal(i % 2 ? garnishGreen : garnishPeach, d.center[0], y, d.center[2] + h * 0.45, w * 0.48, h * 0.4, 'up');
      }
    }
  } else {
    const carried = components
      .map((c, i) => ({ c, i, b: transformedBox(c, source, scale) }))
      .filter(({ i, b }) => i > 42 && b.center[1] < row.h * 0.78 && b.size[0] > 0.075 && b.size[1] > 0.08 && b.size[0] < 0.23)
      .sort((a, b) => b.b.size[0] * b.b.size[1] - a.b.size[0] * a.b.size[1])[0];
    if (carried) {
      const { c, b } = carried, x = b.center[0], y = b.center[1] - b.size[1] * 0.12;
      const z = Math.min(surfaceZ(c, x, y, source, scale) + 0.00018, row.d / 2);
      const band = addMaterial('Original equipment tone band', scaledColor(c.color, 0.78));
      const bandY = y - b.size[1] * 0.18;
      decal(band, x, bandY, Math.min(surfaceZ(c, x, bandY, source, scale) + 0.00012, row.d / 2), Math.min(0.055, b.size[0] * 0.62), 0.006, '+z');
      atlasDecal(atlasMaterial, [x, y, z], Math.min(kind === 'barista' ? 0.07 : 0.075, b.size[0] * 0.62), Math.min(0.036, b.size[1] * 0.23), kind === 'barista' ? tile : 1);
    }
  }

  const pointCount = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (pointCount > 6000) throw Error(`${row.short}: ${pointCount} POSITION points exceeds 6000`);
  return { materials, textures: [await atlasTexture()], bake: { rays: 32, far: 0.1, strength: 0.08 } };
}

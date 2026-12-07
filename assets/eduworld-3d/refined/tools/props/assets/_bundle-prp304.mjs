// Wind tunnels: original measured frames, pitched fan blades, airfoils, arrows and return duct.
// All three entry points use the same construction and the colours from their own source GLB.
import { allParts, roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { PALETTE, paintTexture, metalTexture, drawing } from '../../style.mjs';
import { sourceOf, bounds } from './_bundle-prp304-source.mjs';

const dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const n = Math.hypot(...v); return v.map((x) => x / n); };
const linear = (v) => { v /= 255; return v < 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const soft = { seg: 1, res: 4, uv: 0.36 };
const tiles = {
  dial: [0, 0, 256, 256], angle: [256, 0, 256, 108], return: [256, 108, 256, 20], ruler: [256, 128, 256, 64],
  section: [256, 192, 256, 64], title: [0, 256, 256, 64], safety: [256, 256, 256, 64],
  controls: [0, 320, 256, 64], serial: [256, 320, 256, 64], service: [0, 384, 256, 128],
  worksheet: [256, 384, 256, 128],
};

async function instrumentAtlas() {
  const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  const ivory = hex(PALETTE.ivory), ink = hex(PALETTE.navy), grey = hex(PALETTE.steel), brass = hex(PALETTE.brass);
  const text = (x, y, s, t, extra = '') => `<text x="${x}" y="${y}" font-size="${s}" fill="${ink}" ${extra}>${t}</text>`;
  const tag = (tile, top, sub) => {
    const [x, y, w, h] = tiles[tile];
    return `<rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="${h - 4}" rx="8" fill="${ivory}" stroke="${grey}" stroke-width="2"/>` +
      text(x + w / 2, y + 28, 21, top, 'text-anchor="middle"') + text(x + w / 2, y + 49, 11, sub, 'text-anchor="middle" letter-spacing="1"');
  };
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${ivory}"/><g font-family="WenQuanYi Zen Hei, sans-serif">`;
  svg += `<circle cx="128" cy="128" r="118" fill="${ivory}" stroke="${ink}" stroke-width="4"/>`;
  for (let i = 0; i <= 24; i++) {
    const a = (135 + i * 270 / 24) * Math.PI / 180, major = i % 4 === 0;
    const p = (r) => [128 + Math.cos(a) * r, 128 + Math.sin(a) * r];
    const a0 = p(major ? 83 : 93), a1 = p(106);
    svg += `<path d="M${a0}L${a1}" stroke="${ink}" stroke-width="${major ? 4 : 2}"/>`;
    if (major) { const q = p(70); svg += text(q[0], q[1] + 5, 17, String(i / 4), 'text-anchor="middle"'); }
  }
  svg += text(128, 157, 22, '풍속', 'text-anchor="middle"') + text(128, 180, 16, 'm/s', 'text-anchor="middle"');
  svg += `<g transform="translate(384,105)"><path d="M-113,0A113,113 0 0 1 113,0" fill="none" stroke="${ink}" stroke-width="3"/>`;
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI + i * Math.PI / 12, r = i % 3 ? 104 : 96;
    svg += `<path d="M${Math.cos(a) * r},${Math.sin(a) * r}L${Math.cos(a) * 112},${Math.sin(a) * 112}" stroke="${ink}" stroke-width="2"/>`;
  }
  svg += '</g>' + text(384, 39, 21, '받음각', 'text-anchor="middle"') + text(384, 92, 15, '−15°     0°     +15°', 'text-anchor="middle"');
  svg += text(384, 123, 14, '바람 순환 덕트 · RETURN', 'text-anchor="middle"');
  svg += `<path d="M262,177H506" stroke="${ink}" stroke-width="2"/>`;
  for (let i = 0; i <= 30; i++) {
    const x = 266 + i * 7.85, major = i % 5 === 0;
    svg += `<path d="M${x},177v${major ? -26 : -13}" stroke="${ink}" stroke-width="${major ? 2 : 1}"/>`;
    if (major) svg += text(x, 189, 10, String(i), 'text-anchor="middle"');
  }
  svg += `<path d="M270,235Q309,202 355,218L497,235Q343,249 270,235Z" fill="${brass}" stroke="${ink}" stroke-width="2"/>`;
  svg += text(382, 250, 12, '날개 단면 · AIRFOIL', 'text-anchor="middle"');
  svg += tag('title', '날개 실험실', 'WIND TUNNEL · WT SERIES') + tag('safety', '손을 넣지 마세요', '회전 날개 · 관찰해요');
  svg += tag('controls', '풍속 조절', '정지  ·  약  ·  강') + tag('serial', '바람 → 날개 → 양력', '기초 과학 · 관찰 교구');
  svg += `<rect x="9" y="391" width="238" height="112" rx="8" fill="${ivory}" stroke="${grey}" stroke-width="2"/>`;
  svg += text(128, 416, 21, '송풍기 점검', 'text-anchor="middle"') + text(128, 438, 12, '전원을 끄고 확인해요', 'text-anchor="middle"');
  for (let i = 0; i < 6; i++) svg += `<rect x="${34 + i * 33}" y="454" width="20" height="30" rx="5" fill="${ink}"/>`;
  svg += text(128, 498, 10, 'WT · 12 V DC · 안전 확인', 'text-anchor="middle"');
  svg += `<rect x="262" y="391" width="244" height="112" rx="5" fill="${ivory}" stroke="${grey}" stroke-width="2"/>`;
  svg += text(384, 414, 20, '바람 관찰 기록', 'text-anchor="middle"');
  svg += `<path d="M275,429H494M275,453H494M275,477H494M322,429V492M400,429V492" stroke="${grey}" stroke-width="1.6"/>`;
  svg += text(281, 446, 12, '각도') + text(339, 446, 12, '풍속') + text(421, 446, 12, '양력');
  svg += text(281, 470, 12, '0°') + text(339, 470, 12, '2 m/s') + text(422, 470, 12, '↑');
  return drawing(svg + '</g></svg>', 512, 512);
}

function atlasUV(part, tile) {
  const [x, y, w, h] = tiles[tile];
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (x + 1 + part.uvs[i] * (w - 2)) / 512;
    part.uvs[i + 1] = (y + 1 + part.uvs[i + 1] * (h - 2)) / 512;
  }
  return part;
}

function originalPart(component, material, smooth = false) {
  const part = { material, positions: [...component.positions], normals: [...component.normals],
    uvs: component.positions.flatMap((_, i) => i % 3 === 0 ? [component.positions[i] / 0.3, component.positions[i + 1] / 0.3] : []),
    indices: [...component.indices], box: { min: [...component.min], max: [...component.max] } };
  if (smooth) {
    const sums = new Map();
    for (let i = 0; i < part.positions.length; i += 3) {
      const key = part.positions.slice(i, i + 3).map((v) => v.toFixed(5)).join(',');
      const n = sums.get(key) || [0, 0, 0]; for (let k = 0; k < 3; k++) n[k] += part.normals[i + k]; sums.set(key, n);
    }
    for (let i = 0; i < part.positions.length; i += 3) {
      const key = part.positions.slice(i, i + 3).map((v) => v.toFixed(5)).join(',');
      part.normals.splice(i, 3, ...unit(sums.get(key)));
    }
  }
  allParts().push(part); return part;
}

function softenedBox(component, material) {
  // Reconstruct its local axes so pitched blades keep their individual sizes and poses.
  const axes = [];
  for (let i = 0; i < component.normals.length && axes.length < 2; i += 3) {
    const n = unit(component.normals.slice(i, i + 3));
    if (axes.every((a) => Math.abs(dot(a, n)) < 0.05)) axes.push(n);
  }
  if (axes.length < 2) return originalPart(component, material);
  axes.push(unit(cross(axes[0], axes[1])));
  const limits = axes.map((a) => {
    const projected = [];
    for (let i = 0; i < component.positions.length; i += 3) projected.push(dot(a, component.positions.slice(i, i + 3)));
    return [Math.min(...projected), Math.max(...projected)];
  });
  const size = limits.map(([a, b]) => b - a), centre = axes[0].map((_, k) => axes.reduce((v, a, j) => v + a[k] * (limits[j][0] + limits[j][1]) / 2, 0));
  const r = Math.min(0.006, Math.min(...size) * 0.18);
  const part = roundedBox(material, 0, 0, 0, ...size, r, soft);
  for (let i = 0; i < part.positions.length; i += 3) {
    const p = part.positions.slice(i, i + 3), n = part.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) {
      part.positions[i + k] = centre[k] + axes.reduce((v, a, j) => v + a[k] * p[j], 0);
      part.normals[i + k] = axes.reduce((v, a, j) => v + a[k] * n[j], 0);
    }
  }
  part.box = bounds(part.positions); return part;
}

function label(material, tile, x, y, z, w, h, facing = '+z') {
  return atlasUV(decal(material, x, y, z, w, h, facing), tile);
}

function discLabel(material, tile, x, y, z, radius, facing = '+z') {
  const count = 24, P = [x, y, z], U = [0.5, 0.5], I = [], N = [];
  const normal = facing === '+x' ? [1, 0, 0] : [0, 0, 1];
  for (let i = 0; i <= count; i++) {
    const a = i * Math.PI * 2 / count, u = Math.cos(a), v = Math.sin(a);
    P.push(x + (facing === '+x' ? 0 : u * radius), y + v * radius, z + (facing === '+x' ? -u * radius : 0));
    U.push(0.5 + u * 0.5, 0.5 - v * 0.5); if (i < count) I.push(0, i + 1, i + 2);
  }
  for (let i = 0; i < P.length / 3; i++) N.push(...normal);
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P), decal: true };
  allParts().push(part); return atlasUV(part, tile);
}

function compact(part, printed) {
  // Share the bevel's repeated corner vertices; the neutral finish needs no per-face UV seams.
  const positions = [], normals = [], uvs = [], remap = [], seen = new Map();
  for (let i = 0; i < part.positions.length / 3; i++) {
    const p = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3);
    const uv = printed ? part.uvs.slice(i * 2, i * 2 + 2) : [(p[0] + p[2] * 0.43) / 0.36, (p[1] + p[2] * 0.17) / 0.36];
    const key = [...p, ...n, ...uv].map((v) => v.toFixed(7)).join(',');
    if (!seen.has(key)) {
      seen.set(key, positions.length / 3); positions.push(...p); normals.push(...n); uvs.push(...uv);
    }
    remap.push(seen.get(key));
  }
  part.positions = positions; part.normals = normals; part.uvs = uvs;
  part.indices = part.indices.map((i) => remap[i]);
}

function rod(material, a, b, radius = 0.002, seg = 6) {
  const delta = b.map((v, k) => v - a[k]), length = Math.hypot(...delta), y = unit(delta);
  const x = unit(cross(Math.abs(y[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1], y)), z = cross(x, y), axes = [x, y, z];
  const centre = a.map((v, k) => (v + b[k]) / 2);
  const part = cylinder(material, 0, 0, 0, radius, length, { seg, res: 4 });
  for (let i = 0; i < part.positions.length; i += 3) {
    const p = part.positions.slice(i, i + 3), n = part.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) {
      part.positions[i + k] = centre[k] + axes.reduce((v, axis, j) => v + axis[k] * p[j], 0);
      part.normals[i + k] = axes.reduce((v, axis, j) => v + axis[k] * n[j], 0);
    }
  }
  part.box = bounds(part.positions); return part;
}

function ringX(material, x, y, z, radius, thickness = 0.003) {
  const P = [], N = [], U = [], I = [], seg = 24;
  // A softly rolled circular guard wire: four points around its cross section.
  for (let j = 0; j < 8; j++) {
    const q = j * Math.PI / 4;
    for (let i = 0; i <= seg; i++) {
      const a = i * Math.PI * 2 / seg, r = radius + Math.cos(q) * thickness / 2;
      P.push(x + Math.sin(q) * thickness / 2, y + Math.cos(a) * r, z + Math.sin(a) * r);
      N.push(Math.sin(q), Math.cos(a) * Math.cos(q), Math.sin(a) * Math.cos(q));
      U.push(i / seg, j / 8);
    }
  }
  for (let j = 0; j < 8; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = ((j + 1) % 8) * (seg + 1) + i;
    I.push(a, a + 1, b + 1, a, b + 1, b);
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) };
  allParts().push(part); return part;
}

function roundedAirfoil(source, material) {
  const unique = [...new Map(Array.from({ length: source.positions.length / 3 }, (_, i) => {
    const p = source.positions.slice(i * 3, i * 3 + 2); return [p.join(','), p];
  })).values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const chain = (points) => { const out = []; for (const p of points) { while (out.length > 1 && turn(out.at(-2), out.at(-1), p) <= 0) out.pop(); out.push(p); } return out; };
  const hull = [...chain(unique).slice(0, -1), ...chain([...unique].reverse()).slice(0, -1)], profile = [];
  for (let i = 0; i < hull.length; i++) {
    const p = hull[i], a = hull[(i + hull.length - 1) % hull.length], b = hull[(i + 1) % hull.length];
    const entry = p.map((v, k) => v + (a[k] - v) * 0.12), exit = p.map((v, k) => v + (b[k] - v) * 0.12);
    for (let j = 0; j < 4; j++) { const t = j / 3; profile.push(p.map((v, k) => (1 - t) ** 2 * entry[k] + 2 * (1 - t) * t * v + t * t * exit[k])); }
  }
  for (let k = 0; k < 2; k++) {
    const mn = Math.min(...profile.map((p) => p[k])), mx = Math.max(...profile.map((p) => p[k]));
    for (const p of profile) p[k] = source.min[k] + (p[k] - mn) * source.size[k] / (mx - mn);
  }
  const P = [], N = [], U = [], I = [], count = profile.length;
  const zs = [source.min[2], source.min[2] + 0.002, source.max[2] - 0.002, source.max[2]];
  for (let ring = 0; ring < 4; ring++) for (let i = 0; i < count; i++) {
    const p = profile[i], prev = profile[(i + count - 1) % count], next = profile[(i + 1) % count];
    const shrink = ring === 0 || ring === 3 ? 0.985 : 1;
    P.push(source.centre[0] + (p[0] - source.centre[0]) * shrink, source.centre[1] + (p[1] - source.centre[1]) * shrink, zs[ring]);
    const n = unit([next[1] - prev[1], prev[0] - next[0], 0]);
    N.push(...unit([n[0], n[1], ring === 0 ? -0.75 : ring === 3 ? 0.75 : 0])); U.push(i / count, ring / 3);
  }
  for (let ring = 0; ring < 3; ring++) for (let i = 0; i < count; i++) {
    const a = ring * count + i, b = ring * count + (i + 1) % count;
    I.push(a, b, b + count, a, b + count, a + count);
  }
  for (const end of [0, 3]) {
    const base = P.length / 3, normal = end === 0 ? [0, 0, -1] : [0, 0, 1];
    P.push(source.centre[0], source.centre[1], zs[end]); N.push(...normal); U.push(0.5, 0.5);
    for (let i = 0; i < count; i++) {
      P.push(...P.slice((end * count + i) * 3, (end * count + i) * 3 + 3)); N.push(...normal); U.push(0, 0);
    }
    for (let i = 0; i < count; i++) {
      const a = base + 1 + i, b = base + 1 + (i + 1) % count;
      I.push(...(end === 0 ? [base, b, a] : [base, a, b]));
    }
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) };
  allParts().push(part); return part;
}

export default async function make(row) {
  const source = await sourceOf(row), components = source.components, materials = [], textures = [];
  // A white carrier preserves each measured source colour, including the warm ivory's red=1.
  const neutralPaint = [255, 255, 255], neutralMetal = PALETTE.steel;
  textures.push(await paintTexture(neutralPaint, { size: 128, chips: 0.998, seed: 304 }));
  textures.push(await metalTexture(neutralMetal, { size: 64, seed: 304 }));
  textures.push(await instrumentAtlas());
  const materialMap = new Map();
  const addMaterial = (name, color, texture) => {
    const index = materials.length; materials.push({ name, color: [...color, 1], ...(texture === undefined ? {} : { texture }) }); return index;
  };
  const materialOf = (p) => {
    const key = [p.sourceMaterial, ...p.color].join('/');
    if (materialMap.has(key)) return materialMap.get(key);
    // The writer uses matte non-metallic materials; retain the original metal's apparent value.
    const metal = p.metallic > 0.3, texture = metal ? 1 : 0;
    const color = p.color.map((v, k) => v * (metal ? 1 - p.metallic : 1) / linear((metal ? neutralMetal : neutralPaint)[k]));
    const index = addMaterial(p.sourceName + ' · ' + materialMap.size, color, texture); materialMap.set(key, index); return index;
  };
  const frameSource = components.find((p) => p.sourceMaterial === 0 && p.size[0] > 1.3 && p.size[1] > 0.05);
  const enamel = components.find((p) => p.sourceMaterial === 0 && p.size[0] > 1.3 && p.size[1] < 0.02);
  const metalSource = components.find((p) => p.sourceMaterial === 1 && p.size[1] > 0.28);
  const stemSource = components.find((p) => p.sourceMaterial === 1 && Math.abs(p.size[1] - 0.24) < 0.001);
  const rimSource = components.find((p) => p.sourceMaterial === 0 && p.count === 240);
  const pointerSource = components.find((p) => p.sourceMaterial === 2 && p.color[0] > 0.7 && p.color[1] < 0.2);
  const frame = materialOf(frameSource), ivory = materialOf(enamel), dark = materialOf(metalSource), steel = materialOf(stemSource), rim = materialOf(rimSource), red = materialOf(pointerSource);
  const print = addMaterial('Shared Korean instrument and teaching atlas', [1, 1, 1], 2);
  const glassSource = components.find((p) => p.transparent);
  const glass = addMaterial('Opaque acrylic edge highlights', glassSource?.color || PALETTE.sky.map(linear));
  const z0 = frameSource.centre[2];

  for (const p of components) {
    const mat = materialOf(p), [x, y, z] = p.centre, [w, h, d] = p.size;
    if (p.transparent) {
      // Opaque perimeter and reflected streaks describe a clear viewing pane without alpha.
      if (h < 0.01) {
        for (const side of [-1, 1]) {
          box(glass, 0, y, z + side * (d / 2 - 0.004), w, h, 0.008);
          box(glass, side * (w / 2 - 0.004), y, z, 0.008, h, d - 0.016);
        }
      } else {
        for (const side of [-1, 1]) {
          box(glass, 0, y + side * (h / 2 - 0.004), z, w, 0.008, d);
          box(glass, side * (w / 2 - 0.004), y, z, 0.008, h - 0.016, d);
        }
      }
    } else if (p.count === 36) {
      softenedBox(p, mat);
    } else if (p.sourceMaterial === 0 && p.count === 288) {
      cylinder(mat, x, y, z, h / 2, w, { axis: 'x', seg: 24, bevel: 0.003, res: 4, uv: 0.4 });
    } else if (p.sourceMaterial === 0 && p.count === 240) {
      cylinder(mat, x, y, z, w / 2, d, { axis: 'z', seg: 20, bevel: 0.0015, res: 4 });
    } else if (p.sourceMaterial === 1 && p.count === 144) {
      const axis = h > w ? 'y' : 'x', radius = axis === 'y' ? w / 2 : h / 2;
      cylinder(mat, x, y, z, radius, axis === 'y' ? h : w, { axis, seg: 16, bevel: 0.001, res: 4 });
    } else if (p.sourceMaterial === 2 && p.count === 72 && p.size[0] > 0.35) {
      roundedAirfoil(p, mat);
    } else if (p.sourceMaterial === 2 && p.count === 240) {
      cylinder(mat, x, y, z, w / 2, d, { axis: 'z', seg: 24, res: 4 });
      discLabel(print, 'dial', x, y, p.max[2] + 0.0002, w / 2 * 0.975);
    } else {
      originalPart(p, mat, p.sourceMaterial === 0 && p.count === 168);
    }
  }

  // Tube joint screw heads and their slots; tiny hardware stays within the measured frame envelope.
  const screw = (x, y, z, facing = '+z') => {
    const axis = facing === '+x' || facing === '-x' ? 'x' : 'z';
    cylinder(steel, x, y, z, 0.0053, 0.0024, { axis, seg: 6, res: 4 });
    const sign = facing[0] === '-' ? -1 : 1;
    if (axis === 'z') decal(dark, x, y, z + sign * 0.0013, 0.006, 0.0011, facing);
    else decal(dark, x + sign * 0.0013, y, z, 0.006, 0.0011, facing);
  };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 0.53, z = z0 + sz * 0.24;
    for (const y of [0.458, 0.855]) screw(x, y, z + sz * 0.0203, sz > 0 ? '+z' : '-z');
    box(dark, sx * 0.62, 0.056, z0 + sz * 0.305, 0.047, 0.008, 0.047);
  }

  // Fan cover, service sticker, motor fasteners, and a small lead routed along the original support.
  label(print, 'service', -0.561, 0.658, z0, 0.178, 0.092, '-x');
  label(print, 'safety', -0.5019, 0.865, z0, 0.28, 0.028, '+x');
  for (const dz of [-0.115, 0.115]) screw(-0.562, 0.655, z0 + dz, '-x');
  box(dark, -0.574, 0.508, z0, 0.005, 0.183, 0.009);
  box(dark, -0.563, 0.417, z0, 0.027, 0.009, 0.009);
  // A light protective cage leaves the original five/seven pitched blades clearly visible.
  ringX(steel, -0.443, 0.655, z0, 0.174, 0.004);
  ringX(steel, -0.443, 0.655, z0, 0.111, 0.0024);
  for (let i = 0; i < 4; i++) {
    const angle = (45 + i * 90) * Math.PI / 180, c = Math.cos(angle), s = Math.sin(angle);
    const end = [-0.443, 0.655 + c * 0.174, z0 + s * 0.174];
    rod(steel, [-0.443, 0.655 + c * 0.021, z0 + s * 0.021], end, 0.0016);
    rod(dark, [-0.511, end[1], end[2]], end, 0.0025);
  }
  cylinder(rim, -0.447, 0.655, z0, 0.021, 0.012, { axis: 'x', seg: 12, res: 4 });

  // The educational flow arrows hang from clear supports secured to the left end rail.
  for (const side of [-1, 1]) rod(glass, [-0.529, 0.851, z0 + side * 0.14], [-0.338, 0.785, z0 + side * 0.14], 0.0016);

  // Pane fixings stay on the original acrylic boundaries, leaving the experiment visible.
  for (const pane of components.filter((p) => p.transparent && p.size[1] > 0.1)) {
    const front = pane.centre[2] > z0, sign = front ? 1 : -1;
    for (const sx of [-1, 1]) for (const y of [0.475, 0.833]) {
      const z = pane.centre[2] + sign * 0.0036;
      cylinder(steel, sx * 0.506, y, z, 0.004, 0.002, { axis: 'z', seg: 6, res: 4 });
    }
    for (const sx of [-1, 1]) {
      // Short bright edge accents meet the pane rim rather than floating inside its opening.
      box(ivory, sx * 0.507, 0.753, pane.centre[2] + sign * 0.0032, 0.002, 0.052, 0.0005);
    }
  }

  // Calibrated wing mount: a low clamping shoe, post collar, adjustment wheel, and angle card.
  roundedBox(steel, 0, 0.411, z0, 0.078, 0.012, 0.070, 0.003, soft);
  cylinder(dark, 0, 0.565, z0, 0.023, 0.014, { seg: 12, res: 4 });
  cylinder(steel, 0.030, 0.565, z0, 0.011, 0.028, { axis: 'x', seg: 8, res: 4 });
  cylinder(rim, 0.049, 0.565, z0, 0.018, 0.012, { axis: 'x', seg: 10, res: 4 });
  roundedBox(ivory, 0, 0.612, z0 + 0.038, 0.108, 0.047, 0.004, 0.001, soft);
  box(steel, 0, 0.606, z0 + 0.028, 0.021, 0.015, 0.024);
  label(print, 'angle', 0, 0.612, z0 + 0.0402, 0.102, 0.045);

  // Printed marks sit on the original ivory airfoil rather than recolouring it.
  label(print, 'section', -0.08, 0.675, z0 + 0.1602, 0.14, 0.024);
  label(print, 'ruler', 0.03, 0.4053, z0 + 0.193, 0.47, 0.031, 'up');
  label(print, 'title', -0.20, 0.359, z0 + 0.3603, 0.30, 0.042);
  label(print, 'serial', 0.12, 0.359, z0 - 0.3603, 0.28, 0.037, '-z');
  label(print, 'controls', 0.38, 0.4828, z0 + 0.271, 0.17, 0.035, 'up');
  cylinder(rim, 0.291, 0.449, z0 + 0.362, 0.0105, 0.009, { axis: 'z', seg: 10, res: 4 });
  box(ivory, 0.291, 0.454, z0 + 0.367, 0.0023, 0.008, 0.0005);
  cylinder(red, 0.474, 0.454, z0 + 0.3618, 0.004, 0.003, { axis: 'z', seg: 8, res: 4 });

  if (row.short.endsWith('003')) {
    // Comparison wing retains its original red, height, span, angle and second support.
    roundedBox(steel, 0, 0.410, z0 + 0.33, 0.061, 0.010, 0.048, 0.002, soft);
    label(print, 'angle', 0.01, 0.4053, z0 + 0.274, 0.11, 0.049, 'up');
  } else {
    label(print, 'worksheet', -0.303, 0.4054, z0 + 0.288, 0.171, 0.078, 'up');
  }
  if (row.short.endsWith('002')) {
    // Hinges and a pull distinguish the original front observation window from the open variants.
    for (const y of [0.515, 0.760]) {
      roundedBox(steel, -0.53, y, z0 + 0.2608, 0.026, 0.018, 0.0036, 0.0006, soft);
      cylinder(steel, -0.5135, y, z0 + 0.2635, 0.0041, 0.022, { seg: 8, res: 4 });
    }
    for (const y of [0.592, 0.646]) rod(steel, [0.53, y, z0 + 0.259], [0.53, y, z0 + 0.274], 0.0028);
    rod(steel, [0.53, 0.592, z0 + 0.274], [0.53, 0.646, z0 + 0.274], 0.0034);
    label(print, 'return', 0, 0.927, z0 - 0.2790, 0.28, 0.016);
  }

  // Exact catalog dimensions, including the source needle and the green model's high return bend.
  const built = allParts(), actual = bounds(built.flatMap((p) => p.positions));
  const scale = [row.w / actual.size[0], row.h / actual.size[1], row.d / actual.size[2]];
  const centre = actual.centre;
  for (const part of built) {
    for (let i = 0; i < part.positions.length; i += 3) {
      part.positions[i] = (part.positions[i] - centre[0]) * scale[0];
      part.positions[i + 1] = (part.positions[i + 1] - actual.min[1]) * scale[1];
      part.positions[i + 2] = (part.positions[i + 2] - centre[2]) * scale[2];
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      part.normals.splice(i, 3, ...n);
    }
    part.box = bounds(part.positions);
    compact(part, part.material === print);
  }
  const points = built.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000 || textures.length > 6) throw Error(`${row.short}: budget exceeded (${points} points, ${textures.length} textures)`);
  console.log(`${row.short}: ${points} points, ${textures.length} shared textures; original ${source.bounds.size.map((n) => n.toFixed(5)).join(' × ')}`);
  return { materials, textures, bake: { strength: 0.12 } };
}

import { allParts, roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { PALETTE, drawing, metalTexture } from '../../style.mjs';
import { originalParts } from './_bundle-prp354-source.mjs';
import sharp from 'sharp';

const CONFIG = {
  '002': {
    base: 4, top: 5, feet: [0, 1, 2, 3], legs: [11, 12, 13, 14],
    cabinet: 9, thermometer: 10, mast: 15, arm: 16, hub: 17,
    grille: [19, 20, 21, 22, 23], vane: 28, arrow: 29,
    rain: 41, rim: 40, water: 39, ticks: [33, 34, 35, 36, 37, 38],
    rounded: [0, 1, 2, 3, 4, 5, 9, 10, 11, 12, 13, 14, 19, 20, 21, 22, 23],
  },
  '003': {
    base: 0, feet: [], legs: [], cabinet: 4, thermometer: 5, mast: 9, arm: 10, hub: 11,
    grille: [13, 14, 15, 16, 17], vane: 23, arrow: 24,
    rain: 38, rim: 35, water: 34, ticks: [28, 29, 30, 31, 32, 33],
    gauge: 6, gaugePost: 19, gaugeFace: 36, needle: 37,
    rounded: [0, 4, 5, 6, 13, 14, 15, 16, 17],
  },
};

// Every source piece is measured independently. The tiny axis corrections only
// reconcile the source's rounded export dimensions with the exact catalog size.
function fitToCatalog(source, row) {
  const min = [0, 1, 2].map(k => Math.min(...source.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...source.map(p => p.box.max[k])));
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (max[k] - min[k]));
  const offset = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of source) {
    for (let i = 0; i < p.positions.length; i++) p.positions[i] = (p.positions[i] - offset[i % 3]) * scale[i % 3];
    p.box = {
      min: p.box.min.map((v, k) => (v - offset[k]) * scale[k]),
      max: p.box.max.map((v, k) => (v - offset[k]) * scale[k]),
    };
    p.center = p.box.min.map((v, k) => (v + p.box.max[k]) / 2);
    p.size = p.box.min.map((v, k) => p.box.max[k] - v);
  }
  return source;
}

function compact(part) {
  const positions = [], normals = [], uvs = [], indices = [], seen = new Map();
  for (const old of part.indices) {
    const p = part.positions.slice(old * 3, old * 3 + 3), n = part.normals.slice(old * 3, old * 3 + 3);
    const key = [...p, ...n].map(v => Math.round(v * 1e7)).join(',');
    if (!seen.has(key)) {
      seen.set(key, positions.length / 3);
      positions.push(...p); normals.push(...n); uvs.push(p[0] / 0.12, p[1] / 0.12);
    }
    indices.push(seen.get(key));
  }
  return { ...part, positions, normals, uvs, indices };
}

async function lettering() {
  const labels = ['날씨 관측소', '기상 관측 장비', '풍향 · 풍속', '온도 · 강수',
    '온도  °C', '우량  mm', '기압  hPa', '점검 완료',
    '관측 기록', '강수량', '풍속', '풍향', '°C', 'mm', 'hPa', '기온 · 강수 · 바람'];
  const cells = labels.map((text, i) => {
    const x = i % 2 * 256, y = Math.floor(i / 2) * 64;
    return `<g transform="translate(${x},${y})"><rect x="1" y="1" width="254" height="62" rx="7" fill="#fff4d7"/>` +
      `<rect x="3" y="3" width="250" height="58" rx="6" fill="none" stroke="#b9b29d" stroke-width="1"/>` +
      `<text x="128" y="41" fill="#29434e" font-family="Noto Sans CJK KR,WenQuanYi Zen Hei,sans-serif" font-size="${text.length > 10 ? 23 : 29}" text-anchor="middle">${text}</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${cells}</svg>`, 512, 512);
}

async function subtleBrushedMetal() {
  const brushed = await metalTexture(PALETTE.white, { size: 128, seed: 354 });
  // Retain the prescribed material recipe, but keep its grain below the scale
  // of the thin poles so it cannot read as grooves or dark horizontal bands.
  return { mime: 'image/png', data: await sharp(brushed.data).linear(0.20, 204).png({ palette: true, colours: 16 }).toBuffer() };
}

export default async function make(row) {
  const variant = row.short.slice(-3), config = CONFIG[variant];
  if (!config) throw new Error(`Unsupported weather station ${row.short}`);
  const source = fitToCatalog(originalParts(row.short), row);
  const materials = [], materialIndex = new Map();
  function material(name, color, options = {}) {
    const key = JSON.stringify([name, color, options]);
    if (!materialIndex.has(key)) {
      materialIndex.set(key, materials.length);
      materials.push({ name, color, ...options });
    }
    return materialIndex.get(key);
  }
  for (const p of source) {
    p.material = material(p.sourceMaterial, p.color, {
      ...(p.alpha ? { alpha: p.alpha } : {}),
      ...(p.sourceMaterial === 'EduMetal' ? { texture: 1 } : {}),
    });
    if (config.rounded.includes(p.id)) {
      const radius = Math.min(...p.size) * (config.feet.includes(p.id) ? 0.13 : 0.12);
      roundedBox(p.material, ...p.center, p.size[0], p.size[1], p.size[2], radius, { seg: 1, res: 2, uv: 0.12 });
    } else {
      // The vane arrow, cup locations, tick marks, fluid height, pressure needle
      // and clear collector are carried over without redrawing their contents.
      allParts().push(compact(p));
    }
  }

  const cabinet = source[config.cabinet], therm = source[config.thermometer];
  const mast = source[config.mast], hub = source[config.hub], rain = source[config.rain];
  const rim = source[config.rim], base = source[config.base];
  const scale = cabinet.size[0] / 0.240952;
  const steel = mast.material;
  const ink = material('Small engraved details', [0.0343, 0.0704, 0.1248, 1]);
  const seam = material('Ivory service-panel seams', cabinet.color.map((v, i) => i < 3 ? v * 0.73 : v));
  const label = material('Shared Korean instrument labels', [1, 1, 1, 1], { texture: 0 });
  function tag(tile, x, y, z, w, h, facing = '+z') {
    const p = decal(label, x, y, z, w, h, facing);
    for (let i = 0; i < p.uvs.length; i += 2) {
      p.uvs[i] = ((tile % 2) + p.uvs[i]) / 2;
      p.uvs[i + 1] = (Math.floor(tile / 2) + p.uvs[i + 1]) / 8;
    }
  }
  function screw(x, y, z, facing = '+z', radius = 0.004 * scale) {
    const axis = facing === 'up' ? 'y' : facing.includes('x') ? 'x' : 'z';
    cylinder(steel, x, y, z, radius, 0.003 * scale, { axis, seg: 6, res: 2 });
    const p = decal(ink, x + (facing === '+x' ? 0.0016 * scale : 0),
      y + (facing === 'up' ? 0.0016 * scale : 0),
      z + (facing === '+z' ? 0.0016 * scale : facing === '-z' ? -0.0016 * scale : 0),
      radius * 1.1, radius * 0.18, facing);
    return p;
  }
  function collar(part, y, radiusFactor = 0.62, length = 0.012 * scale) {
    cylinder(steel, part.center[0], y, part.center[2], part.size[0] * radiusFactor, length, { seg: 12, res: 2 });
  }

  // A rear service panel, two hinges, a recessed pull, and captive screws.
  const [cx, cy] = cabinet.center, back = cabinet.box.min[2] - 0.00065 * scale;
  const panelW = cabinet.size[0] * 0.80, panelH = cabinet.size[1] * 0.80, line = 0.0017 * scale;
  for (const dx of [-panelW / 2, panelW / 2]) box(seam, cx + dx, cy, back, line, panelH, line);
  for (const dy of [-panelH / 2, panelH / 2]) box(seam, cx, cy + dy, back, panelW, line, line);
  for (const dy of [-panelH * 0.28, panelH * 0.28]) {
    roundedBox(steel, cx - panelW / 2, cy + dy, back - 0.0008 * scale,
      0.010 * scale, 0.022 * scale, 0.003 * scale, 0.001 * scale, { seg: 1, res: 2 });
    screw(cx + panelW * 0.43, cy + dy, back - 0.0004 * scale, '-z', 0.0031 * scale);
  }
  roundedBox(steel, cx + panelW * 0.29, cy, back - 0.0007 * scale,
    0.012 * scale, 0.026 * scale, 0.003 * scale, 0.001 * scale, { seg: 1, res: 2 });
  tag(7, cx, cy - panelH * 0.26, back - 0.002 * scale, panelW * 0.52, panelH * 0.12, '-z');

  // Preserve all five original louvres and their widths; attach their end screws.
  for (const id of [config.grille[0], config.grille.at(-1)]) {
    const vent = source[id];
    for (const sign of [-1, 1]) screw(vent.center[0] + sign * vent.size[0] * 0.46,
      vent.center[1], vent.box.max[2] + 0.0009 * scale, '+z', 0.0028 * scale);
  }
  tag(1, cx, cabinet.box.max[1] - 0.013 * scale,
    cabinet.box.max[2] + 0.0008 * scale, cabinet.size[0] * 0.73, 0.016 * scale);

  // The housing's folded lid has a fine seam and a small side maintenance tag.
  const lidY = cabinet.box.max[1] - 0.009 * scale;
  for (const side of [-1, 1]) box(seam, cx + side * (cabinet.size[0] / 2 + 0.0003 * scale),
    lidY, cabinet.center[2], 0.0008 * scale, 0.0012 * scale, cabinet.size[2] * 0.87);
  box(seam, cx, lidY, cabinet.box.min[2] - 0.0003 * scale,
    cabinet.size[0] * 0.89, 0.0012 * scale, 0.0008 * scale);
  const sideX = cabinet.box.max[0] + 0.0009 * scale;
  tag(8, sideX, cabinet.center[1] - cabinet.size[1] * 0.24, cabinet.center[2],
    cabinet.size[2] * 0.50, 0.020 * scale, '+x');
  for (const sz of [-1, 1]) screw(sideX, cabinet.box.max[1] - 0.028 * scale,
    cabinet.center[2] + sz * cabinet.size[2] * 0.32, '+x', 0.0028 * scale);

  // Mast and rotor bearing sleeves retain the original shaft thickness.
  collar(mast, base.box.max[1] + 0.005 * scale, 0.72, 0.010 * scale);
  collar(mast, mast.box.max[1] - 0.009 * scale, 0.59, 0.012 * scale);
  collar(hub, source[config.arm].center[1] + 0.009 * scale, 0.73, 0.014 * scale);
  const vane = source[config.vane];
  const spindleTop = vane.center[1];
  cylinder(steel, mast.center[0], (mast.box.max[1] + spindleTop) / 2, mast.center[2],
    mast.size[0] * 0.18, spindleTop - mast.box.max[1], { seg: 10, res: 2 });
  cylinder(steel, hub.center[0], hub.box.max[1] + 0.0015 * scale, hub.center[2],
    hub.size[0] * 0.44, 0.005 * scale, { seg: 6, res: 2 });
  screw(mast.center[0], source[config.arm].center[1], mast.box.max[2] + 0.0007 * scale,
    '+z', 0.0036 * scale);

  // The collector remains a closed translucent surface, with no painted streaks.
  // A small foot ring and identification plaque do not cover its water level.
  cylinder(rim.material, rain.center[0], rain.box.min[1] + 0.003 * scale, rain.center[2],
    rain.size[0] * 0.51, 0.006 * scale, { seg: 16, res: 2 });
  tag(5, rain.center[0], rim.box.max[1] + 0.0008 * scale, rain.center[2] + rim.size[2] * 0.40,
    rim.size[0] * 0.42, 0.011 * scale, 'up');
  tag(12, therm.center[0], therm.box.max[1] - 0.015 * scale,
    therm.box.max[2] + 0.0009 * scale, therm.size[0] * 0.68, 0.019 * scale);
  for (const dy of [-0.42, 0.42]) screw(therm.center[0] - therm.size[0] * 0.32,
    therm.center[1] + therm.size[1] * dy, therm.box.max[2] + 0.001 * scale, '+z', 0.0025 * scale);

  // Small attached labels and fixing heads give the board a teaching-kit finish.
  const surface = config.top === undefined ? base : source[config.top];
  tag(0, 0.05 * scale, surface.box.max[1] + 0.0009 * scale, row.d / 2 - 0.059 * scale,
    0.30 * scale, 0.052 * scale, 'up');
  tag(2, source[config.arm].center[0] + 0.02 * scale,
    surface.box.max[1] + 0.0008 * scale, -0.22 * scale, 0.13 * scale, 0.027 * scale, 'up');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) screw(sx * (row.w / 2 - 0.027),
    surface.box.max[1] + 0.001 * scale, sz * (row.d / 2 - 0.027), 'up', 0.0035 * scale);
  if (config.top !== undefined) {
    for (const id of config.feet) {
      const foot = source[id];
      for (const sz of [-1, 1]) box(ink, foot.center[0], foot.box.max[1] - 0.009 * scale,
        foot.center[2] + sz * foot.size[2] * 0.501, foot.size[0] * 0.70, 0.0012 * scale, 0.0007 * scale);
    }
  }

  if (config.gauge !== undefined) {
    const gauge = source[config.gauge], post = source[config.gaugePost], face = source[config.gaugeFace];
    collar(post, base.box.max[1] + 0.004 * scale, 0.68, 0.008 * scale);
    tag(6, gauge.center[0], gauge.box.max[1] - 0.015 * scale, gauge.box.max[2] + 0.0008 * scale,
      gauge.size[0] * 0.66, 0.018 * scale);
    tag(14, face.center[0], face.center[1] - face.size[1] * 0.28, face.box.max[2] + 0.0008 * scale,
      face.size[0] * 0.40, face.size[1] * 0.13);
    for (const sign of [-1, 1]) screw(gauge.center[0] + sign * gauge.size[0] * 0.43,
      gauge.center[1], gauge.box.max[2] + 0.001 * scale, '+z', 0.0028 * scale);
  }

  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds the 6000-point budget`);
  return {
    materials,
    textures: [await lettering(), await subtleBrushedMetal()],
    bake: { strength: 0.06 },
  };
}

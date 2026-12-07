import { allParts, box, cylinder, decal } from '../../kit.mjs';
import { PALETTE, drawing } from '../../style.mjs';
import { readOriginal, sourcePart } from './_bundle-prp191-source.mjs';

const rgbKey = c => c.map(v => Math.round(v * 255)).join('/');
const rgba = c => [...c, 1];

function atlasTexture() {
  const ink = '#' + PALETTE.navy.map(v => v.toString(16).padStart(2, '0')).join('');
  const paper = '#' + PALETTE.ivory.map(v => v.toString(16).padStart(2, '0')).join('');
  const teal = '#' + PALETTE.teal.map(v => v.toString(16).padStart(2, '0')).join('');
  const labels = [
    ['공원 관리', '환경 보호'], ['자연을 지켜요', '작업 확인'], ['기상 관측', '오늘의 날씨'], ['기상 관측원', '관측 중'],
    ['수질 검사', '깨끗한 물'], ['물 환경 관리', '검사 완료'], ['관측 기록', '현장 측정'], ['안전 확인', '보호 장비'],
    ['관측 중', '날씨 기록'], ['환경 관리', '안전 점검'], ['기압', '1013 hPa'], ['pH 7.0', '맑음'],
    ['안전 점검', '확인 완료'], ['작업 ID', '환경팀 04'], ['측정 기록', '확인'], ['환경팀', '함께 지켜요'],
  ];
  let cells = '';
  for (let i = 0; i < labels.length; i++) {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 128;
    const icon = i % 3 === 0
      ? `<path d="M31 47C14 27 33 15 34 13c0 12 17 15 14 31-2 12-15 17-25 9-5-4-7-10-5-16 4 7 8 9 13 10z" fill="${teal}"/><path d="M31 49c0-11 5-18 13-25" fill="none" stroke="${paper}" stroke-width="3"/>`
      : i % 3 === 1
        ? `<circle cx="34" cy="31" r="12" fill="none" stroke="${teal}" stroke-width="4"/><path d="M34 10v7M34 45v7M13 31h7M48 31h7M20 17l5 5M44 41l5 5" stroke="${teal}" stroke-width="3"/><path d="m28 32 5 5 10-12" fill="none" stroke="${ink}" stroke-width="3"/>`
        : `<path d="M17 42h8V29h8v13h8V20h8v22h8" fill="none" stroke="${teal}" stroke-width="4" stroke-linejoin="round"/><path d="M17 47h42" stroke="${ink}" stroke-width="2"/>`;
    const fs = labels[i][0].length > 6 ? 17 : 20;
    cells += `<g transform="translate(${x} ${y})"><rect x="3" y="3" width="122" height="122" rx="12" fill="${paper}"/><rect x="7" y="7" width="114" height="114" rx="10" fill="none" stroke="${teal}" stroke-width="3"/>${icon}<text x="83" y="34" text-anchor="middle" fill="${ink}" font-size="${fs}">${labels[i][0]}</text><path d="M65 54h46" stroke="${teal}" stroke-width="2"/><text x="87" y="79" text-anchor="middle" fill="${ink}" font-size="${labels[i][1].length > 7 ? 14 : 16}">${labels[i][1]}</text><path d="M28 99h72" stroke="${teal}" stroke-width="2"/></g>`;
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><g font-family="WenQuanYi Zen Hei">${cells}</g></svg>`, 512, 512);
}

function frontSurface(c, x, y) {
  let best = -Infinity;
  for (let i = 0; i < c.sourceIndices.length; i += 3) {
    const [a, b, d] = c.sourceIndices.slice(i, i + 3).map(j => c.positions[j]);
    const det = (b[1] - d[1]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[1] - d[1]);
    if (Math.abs(det) < 1e-10) continue;
    const u = ((b[1] - d[1]) * (x - d[0]) + (d[0] - b[0]) * (y - d[1])) / det;
    const v = ((d[1] - a[1]) * (x - d[0]) + (a[0] - d[0]) * (y - d[1])) / det;
    if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue;
    best = Math.max(best, u * a[2] + v * b[2] + (1 - u - v) * d[2]);
  }
  return Number.isFinite(best) ? best : c.max[2];
}

function rearSurface(c, x, y) {
  let best = Infinity;
  for (let i = 0; i < c.sourceIndices.length; i += 3) {
    const [a, b, d] = c.sourceIndices.slice(i, i + 3).map(j => c.positions[j]);
    const det = (b[1] - d[1]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[1] - d[1]);
    if (Math.abs(det) < 1e-10) continue;
    const u = ((b[1] - d[1]) * (x - d[0]) + (d[0] - b[0]) * (y - d[1])) / det;
    const v = ((d[1] - a[1]) * (x - d[0]) + (a[0] - d[0]) * (y - d[1])) / det;
    if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue;
    best = Math.min(best, u * a[2] + v * b[2] + (1 - u - v) * d[2]);
  }
  return Number.isFinite(best) ? best : c.min[2];
}

function atlasDecal(material, tile, c, x, y, w, h, back = false) {
  const z = back ? rearSurface(c, x, y) - 0.0015 : frontSurface(c, x, y) + 0.0015;
  const p = decal(material, x, y, z, w, h, back ? '-z' : '+z');
  const tx = tile % 4, ty = Math.floor(tile / 4);
  p.uvs = p.uvs.map((v, i) => (v * 0.96 + 0.02 + (i % 2 ? ty : tx)) / 4);
}

function fitCatalog(row) {
  const parts = allParts(), solids = parts.filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...solids.flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  const max = [0, 1, 2].map(k => Math.max(...solids.flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  const scale = [row.w / (max[0] - min[0]), row.h / (max[1] - min[1]), row.d / (max[2] - min[2])];
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = [0, 1, 2].map(k => p.normals[i + k] / scale[k]), l = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / l;
    }
    p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} POSITION points exceeds 6000`);
  console.log(`${row.short}: ${points} POSITION points`);
}

export default async function make(row) {
  const { components: cs } = readOriginal(row.short);
  const role = row.short.includes('park-keeper') ? 'park' : row.short.includes('weather-observer') ? 'weather' : 'water';
  const active = row.short.includes('-002-');
  const torso = cs[13];
  const materialMap = new Map(), materials = [];
  const material = color => {
    const key = rgbKey(color);
    if (!materialMap.has(key)) {
      materialMap.set(key, materials.length);
      materials.push({ name: `source ${key}`, color: rgba(color) });
    }
    return materialMap.get(key);
  };
  for (const c of cs) allParts().push(sourcePart(c, material(c.color)));

  const color = key => cs.find(c => rgbKey(c.color) === key)?.color;
  const ivory = material(color('218/204/175') || PALETTE.ivory.map(v => v / 255));
  const steelColor = color('85/109/118') || PALETTE.steel.map(v => v / 255);
  const steel = material(steelColor);
  const uniform = material(torso.color);
  const trouser = material(cs[1].color);
  const accent = material(color('124/177/188') || steelColor);
  const labelMaterial = materials.length;
  materials.push({ name: 'Korean environment and inspection labels', texture: 0 });
  const pin = (m, x, y, z, r = 0.004, len = 0.004) => cylinder(m, x, y, z, r, len, { axis: 'z', seg: 8, res: 1 });
  const tile = role === 'park' ? (active ? 1 : 0) : role === 'weather' ? (active ? 3 : 2) : (active ? 5 : 4);
  const bodyX = torso.center[0], bodyY = torso.center[1];

  // Name patch, utility pocket and fastening details are placed on the source-colored uniform.
  atlasDecal(labelMaterial, tile, torso, bodyX - torso.size[0] * 0.24, torso.max[1] - torso.size[1] * 0.18, 0.14, 0.066);
  const pocketX = bodyX + torso.size[0] * 0.23, pocketY = torso.max[1] - torso.size[1] * 0.21;
  const pocketZ = frontSurface(torso, pocketX, pocketY) + 0.002;
  box(uniform, pocketX, pocketY, pocketZ, 0.085, 0.056, 0.003);
  box(uniform, pocketX, pocketY + 0.024, pocketZ + 0.002, 0.068, 0.0025, 0.002);
  box(ivory, pocketX, pocketY + 0.023, pocketZ + 0.004, 0.072, 0.0025, 0.002);
  for (const dx of [-0.038, 0.038]) box(ivory, pocketX + dx, pocketY - 0.002, pocketZ + 0.004, 0.002, 0.037, 0.002);
  box(steel, pocketX - 0.022, pocketY + 0.012, pocketZ + 0.004, 0.003, 0.023, 0.002);
  pin(steel, pocketX - 0.022, pocketY + 0.025, pocketZ + 0.006, 0.003, 0.003);
  for (const side of [-1, 1]) {
    const x = bodyX + side * 0.045, y = torso.max[1] - 0.040;
    box(ivory, x, y, frontSurface(torso, x, y) + 0.002, 0.070, 0.024, 0.004);
  }
  for (const dy of [-0.025, 0, 0.025]) pin(steel, bodyX + torso.size[0] * 0.025, bodyY + dy, frontSurface(torso, bodyX + torso.size[0] * 0.025, bodyY + dy) + 0.004, 0.004, 0.003);

  // Back yoke seam and second small identification label.
  const backY = torso.max[1] - torso.size[1] * 0.18;
  const backZ = rearSurface(torso, bodyX, backY) - 0.001;
  box(uniform, bodyX, backY + 0.033, backZ, torso.size[0] * 0.62, 0.003, 0.002);
  box(uniform, bodyX, bodyY - 0.045, backZ, 0.0025, torso.size[1] * 0.40, 0.002);
  atlasDecal(labelMaterial, role === 'park' ? 9 : role === 'weather' ? 8 : 12, torso, bodyX, torso.max[1] - torso.size[1] * 0.34, 0.155, 0.058, true);

  // Sleeve cuff snaps and cap band/badge preserve the source pose, skin, and headwear color.
  const sleeves = cs.filter(c => c !== torso && rgbKey(c.color) === rgbKey(torso.color) && c.size[0] > 0.16 && c.size[0] < 0.29 && c.size[1] > 0.23 && c.size[1] < 0.43 && c.center[1] > 0.95 && c.center[1] < 1.46);
  for (const sleeve of sleeves.slice(0, 2)) {
    const y = sleeve.min[1] + sleeve.size[1] * 0.20;
    const cuffZ = frontSurface(sleeve, sleeve.center[0], y) + 0.001;
    box(ivory, sleeve.center[0], y, cuffZ, sleeve.size[0] * 0.58, 0.012, 0.0025);
    pin(steel, sleeve.center[0], y, frontSurface(sleeve, sleeve.center[0], y) + 0.002, 0.004, 0.003);
    box(uniform, sleeve.center[0], y - 0.028, frontSurface(sleeve, sleeve.center[0], y - 0.028) + 0.001, sleeve.size[0] * 0.42, 0.002, 0.002);
  }
  const cap = cs.filter(c => c.center[1] > row.h * 0.90 && c.size[0] > 0.30 && c.size[1] > 0.10 && c.size[1] < 0.20).sort((a, b) => b.size[0] - a.size[0])[0];
  if (cap) {
    const y = cap.center[1] - cap.size[1] * 0.08;
    box(material(cap.color), cap.center[0], y, frontSurface(cap, cap.center[0], y) + 0.001, cap.size[0] * 0.66, 0.003, 0.002);
    atlasDecal(labelMaterial, role === 'park' ? 9 : role === 'weather' ? 6 : 7, cap, cap.center[0], y + 0.012, 0.042, 0.031);
  }

  // Small leather field pouch: stitched flap, clasp, and a job-specific tag.
  const pouch = cs.find(c => rgbKey(c.color) === '154/108/62' && c.center[0] > bodyX + 0.09 && c.center[1] > 0.82 && c.center[1] < 1.15 && c.size[0] > 0.10 && c.size[0] < 0.18 && c.size[1] > 0.14);
  if (pouch) {
    const z = frontSurface(pouch, pouch.center[0], pouch.center[1]) + 0.002;
    box(material(pouch.color), pouch.center[0], pouch.center[1] + pouch.size[1] * 0.20, z, pouch.size[0] * 0.72, 0.0025, 0.002);
    box(material(pouch.color), pouch.center[0] - pouch.size[0] * 0.36, pouch.center[1], z, 0.0025, pouch.size[1] * 0.68, 0.002);
    box(material(pouch.color), pouch.center[0] + pouch.size[0] * 0.36, pouch.center[1], z, 0.0025, pouch.size[1] * 0.68, 0.002);
    pin(steel, pouch.center[0], pouch.max[1] - 0.018, z + 0.003, 0.004, 0.004);
    atlasDecal(labelMaterial, role === 'park' ? 13 : role === 'weather' ? 6 : 14, pouch, pouch.center[0], pouch.center[1] - pouch.size[1] * 0.09, pouch.size[0] * 0.72, pouch.size[1] * 0.31);
  }

  // Contrasting lace bars and a slim sole welt on both original shoes.
  const shoes = cs.filter(c => c.center[1] < 0.15 && c.size[0] > 0.11 && c.size[1] < 0.14 && rgbKey(c.color) === rgbKey(cs[1].color)).sort((a, b) => a.center[0] - b.center[0]);
  for (const shoe of shoes.slice(0, 2)) {
    for (const z of [shoe.center[2] + shoe.size[2] * 0.12, shoe.center[2] + shoe.size[2] * 0.28]) box(steel, shoe.center[0], shoe.max[1] - 0.024, z, shoe.size[0] * 0.55, 0.0035, 0.004);
    box(trouser, shoe.center[0], Math.max(0.004, shoe.min[1] + 0.009), shoe.max[2] - 0.010, shoe.size[0] * 0.62, 0.0025, 0.004);
  }
  const legs = cs.filter(c => rgbKey(c.color) === rgbKey(cs[1].color) && c.center[1] > 0.30 && c.center[1] < 0.82 && c.size[1] > 0.60 && c.size[0] < 0.18).sort((a, b) => a.center[0] - b.center[0]);
  for (const leg of legs.slice(0, 2)) {
    const bandY = leg.min[1] + leg.size[1] * 0.22;
    box(steel, leg.center[0], bandY, frontSurface(leg, leg.center[0], bandY) + 0.001, leg.size[0] * 0.70, 0.011, 0.002);
    const kneeY = leg.min[1] + leg.size[1] * 0.57;
    box(trouser, leg.center[0], kneeY, frontSurface(leg, leg.center[0], kneeY) + 0.001, leg.size[0] * 0.46, 0.0025, 0.002);
  }

  if (role === 'park') {
    // Keep the source rake shaft and its low three-tine head; add grip rings and ferrule bolts.
    const shaft = cs.filter(c => rgbKey(c.color) === '154/108/62' && c.size[1] > 0.80 && c.size[0] < 0.06 && c.center[0] > bodyX + 0.15).sort((a, b) => b.size[1] - a.size[1])[0];
    if (shaft) {
      for (const f of [0.20, 0.25, 0.31]) cylinder(steel, shaft.center[0], shaft.min[1] + shaft.size[1] * f, shaft.center[2], Math.min(shaft.size[0], shaft.size[2]) * 0.47, 0.008, { axis: 'y', seg: 8, res: 1 });
      box(material(shaft.color), shaft.center[0], shaft.max[1] - 0.045, shaft.center[2], 0.026, 0.035, 0.026);
    }
    const rakeBar = cs.filter(c => rgbKey(c.color) === '85/109/118' && c.center[1] < 0.30 && c.size[0] > 0.18 && c.size[1] < 0.04).sort((a, b) => b.size[0] - a.size[0])[0];
    if (rakeBar) for (const dx of [-0.065, 0, 0.065]) pin(steel, rakeBar.center[0] + dx, rakeBar.center[1], rakeBar.max[2] - 0.002, 0.0035, 0.004);
  } else {
    // Field meter face and its tiny control keys sit on the original blue-grey case.
    const device = cs.filter(c => rgbKey(c.color) === '85/109/118' && c.center[0] > bodyX + 0.15 && c.center[1] > 0.82 && c.center[1] < 1.34 && c.size[0] > 0.08 && c.size[1] > 0.10).sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
    if (device) {
      atlasDecal(labelMaterial, role === 'weather' ? 10 : 11, device, device.center[0], device.center[1] + device.size[1] * 0.08, Math.min(0.075, device.size[0] * 0.69), Math.min(0.074, device.size[1] * 0.45));
      for (const dx of [-0.020, 0, 0.020]) pin(accent, device.center[0] + dx, device.min[1] + device.size[1] * 0.13, frontSurface(device, device.center[0] + dx, device.min[1] + device.size[1] * 0.13) + 0.003, 0.003, 0.003);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) pin(steel, device.center[0] + sx * device.size[0] * 0.39, device.center[1] + sy * device.size[1] * 0.39, frontSurface(device, device.center[0] + sx * device.size[0] * 0.39, device.center[1] + sy * device.size[1] * 0.39) + 0.002, 0.0025, 0.0025);
    }
    if (role === 'water') {
      // Sample tubes retain the source aqua plastic, with small matching caps and volume ticks.
      const tubes = cs.filter(c => rgbKey(c.color) === '124/177/188' && c.center[0] > bodyX + 0.12 && c.center[1] > 0.80 && c.center[1] < 1.15 && c.size[0] < 0.055 && c.size[1] > 0.09 && c.size[1] < 0.15);
      for (const tube of tubes) {
        const radius = Math.min(tube.size[0], tube.size[2]) * 0.34;
        cylinder(steel, tube.center[0], tube.max[1] - 0.007, tube.center[2], radius, 0.006, { axis: 'y', seg: 8, res: 1 });
        for (const f of [0.32, 0.48, 0.64]) box(steel, tube.center[0], tube.min[1] + tube.size[1] * f, tube.max[2] - 0.002, tube.size[0] * 0.34, 0.002, 0.002);
      }
    } else {
      // Weather recorder gets two fine graduations on its source-colored aqua readout.
      const readout = cs.find(c => rgbKey(c.color) === '124/177/188' && c.center[0] > bodyX + 0.15 && c.center[1] > 0.88 && c.center[1] < 1.14 && c.size[0] > 0.065 && c.size[1] > 0.055);
      if (readout) {
        const z = frontSurface(readout, readout.center[0], readout.center[1]) + 0.001;
        box(steel, readout.center[0], readout.center[1] - 0.010, z, readout.size[0] * 0.48, 0.002, 0.002);
        box(steel, readout.center[0], readout.center[1] - 0.019, z, readout.size[0] * 0.32, 0.002, 0.002);
      }
    }
  }

  fitCatalog(row);
  return { materials, textures: [await atlasTexture()], bake: { rays: 32, far: 0.045, strength: 0.10 } };
}

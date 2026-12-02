// Wildlife-care, recycling-sorter and street-cleaning workers. Source meshes,
// poses and per-model colours stay authoritative; this adds compact workwear,
// equipment markings and small fittings sized to each catalog row.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, drawing } from '../../style.mjs';
import { readOriginal, sourcePart } from './_bundle-prp191-source.mjs';

const colorKey = c => c.map(v => Math.round(v * 255)).join('/');
const rgba = c => [...c, 1];
const opt = { seg: 1, res: 8, uv: 0.08 };

const roleOf = short => short.includes('wildlife-care') ? 'wildlife'
  : short.includes('recycling-sorter') ? 'recycling' : 'street';

function surfaceZ(c, x, y, back = false) {
  let best = back ? Infinity : -Infinity;
  for (let i = 0; i < c.sourceIndices.length; i += 3) {
    const [a, b, d] = c.sourceIndices.slice(i, i + 3).map(j => c.positions[j]);
    const det = (b[1] - d[1]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[1] - d[1]);
    if (Math.abs(det) < 1e-10) continue;
    const u = ((b[1] - d[1]) * (x - d[0]) + (d[0] - b[0]) * (y - d[1])) / det;
    const v = ((d[1] - a[1]) * (x - d[0]) + (a[0] - d[0]) * (y - d[1])) / det;
    if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue;
    const z = u * a[2] + v * b[2] + (1 - u - v) * d[2];
    best = back ? Math.min(best, z) : Math.max(best, z);
  }
  return Number.isFinite(best) ? best : back ? c.min[2] : c.max[2];
}

function labelAtlas() {
  const ivory = '#' + PALETTE.ivory.map(v => v.toString(16).padStart(2, '0')).join('');
  const ink = '#' + PALETTE.navy.map(v => v.toString(16).padStart(2, '0')).join('');
  const mint = '#' + PALETTE.teal.map(v => v.toString(16).padStart(2, '0')).join('');
  const titles = ['야생동물', '안전 이동', '재활용', '분리 배출', '환경 미화', '깨끗한 거리', '점검 완료', '안전 장비', '보호 관리', '작업 기록', '우리 동네', '초록 지구', '조심 조심', '도구 확인', '함께 지켜요', '현장 확인'];
  let cells = '';
  for (let i = 0; i < 16; i++) {
    const icon = i % 4;
    let art = '';
    if (icon === 0) art = `<path d="M27 35q-10-12 0-20 8 10 15 0 9 13 0 22-8 8-15-2z" fill="${mint}"/><circle cx="34" cy="29" r="3" fill="${ivory}"/>`;
    else if (icon === 1) art = `<circle cx="34" cy="29" r="15" fill="none" stroke="${mint}" stroke-width="4"/><path d="m26 29 6 6 12-14" fill="none" stroke="${ink}" stroke-width="4"/>`;
    else if (icon === 2) art = `<path d="M23 17h21v5H28v7h14v5H28v7h16v5H23z" fill="${mint}"/><path d="m32 15 4-5 4 5m0 28-4 5-4-5" fill="none" stroke="${ink}" stroke-width="3"/>`;
    else art = `<path d="M19 25h29M22 32h23M25 39h17" stroke="${mint}" stroke-width="4" stroke-linecap="round"/><circle cx="20" cy="18" r="4" fill="${ink}"/>`;
    cells += `<g transform="translate(${(i % 4) * 128} ${Math.floor(i / 4) * 128})"><rect x="3" y="3" width="122" height="122" rx="12" fill="${ivory}"/><rect x="7" y="7" width="114" height="114" rx="9" fill="none" stroke="${mint}" stroke-width="3"/>${art}<text x="77" y="37" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${titles[i].length > 5 ? 19 : 23}" fill="${ink}">${titles[i]}</text><path d="M60 52h48" stroke="${mint}" stroke-width="2"/><text x="84" y="75" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="${ink}">작업팀 01</text></g>`;
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${cells}</svg>`, 512, 512);
}

function addLabel(material, tile, c, x, y, w, h, back = false) {
  const z = surfaceZ(c, x, y, back) + (back ? -0.0013 : 0.0013);
  const p = decal(material, x, y, z, w, h, back ? '-z' : '+z');
  const tx = tile % 4, ty = Math.floor(tile / 4);
  p.uvs = p.uvs.map((v, i) => (v * 0.96 + 0.02 + (i % 2 ? ty : tx)) / 4);
  return p;
}

function fitCatalog(row) {
  const parts = allParts();
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], p.positions[i + k]);
    hi[k] = Math.max(hi[k], p.positions[i + k]);
  }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (hi[k] - lo[k]));
  const origin = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = [0, 1, 2].map(k => p.normals[i + k] / scale[k]), length = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / length;
    }
    p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} POSITION points exceeds 6000`);
  return points;
}

export default async function make(row) {
  const role = roleOf(row.short), components = readOriginal(row.short).components;
  const torso = components[13], pantsColor = components[1].color, uniformColor = torso.color;
  const materials = [], materialMap = new Map();
  const mat = color => {
    const key = colorKey(color);
    if (!materialMap.has(key)) {
      materialMap.set(key, materials.length);
      materials.push({ name: `source ${key}`, color: rgba(color) });
    }
    return materialMap.get(key);
  };
  for (const c of components) allParts().push(sourcePart(c, mat(c.color)));

  const ivoryC = components.find(c => colorKey(c.color) === '218/204/175')?.color ?? PALETTE.ivory.map(v => v / 255);
  const metalC = components.find(c => colorKey(c.color) === '85/109/118')?.color ?? [0.33, 0.43, 0.46];
  const darkC = components.find(c => colorKey(c.color) === colorKey(pantsColor))?.color ?? pantsColor;
  const tanC = components.find(c => colorKey(c.color) === '154/108/62')?.color ?? [0.60, 0.42, 0.24];
  const shirtThread = mat(uniformColor.map(v => v * 0.77));
  const pantThread = mat(pantsColor.map(v => Math.min(1, v * 1.32)));
  const metal = mat(metalC), ivory = mat(ivoryC), dark = mat(darkC), tan = mat(tanC), paper = materials.length;
  materials.push({ name: 'Korean worker labels and inspection marks', texture: 0 });
  const badgeMat = mat(uniformColor);
  const seamMat = mat(tanC.map(v => v * 0.72));
  const tiny = (m, x, y, z, w, h, d, r = 0.002) => roundedBox(m, x, y, z, w, h, d, Math.min(r, w * 0.45, h * 0.45, d * 0.45), opt);

  // Chest pocket with folded top, stitch marks and pen; placed on the existing
  // source-coloured shirt, so all original shirt hues remain on the shirt.
  const px = torso.center[0] + torso.size[0] * 0.235;
  const py = torso.center[1] - torso.size[1] * 0.19;
  const pz = surfaceZ(torso, px, py) + 0.004;
  tiny(badgeMat, px, py, pz, 0.084, 0.075, 0.008, 0.006);
  tiny(shirtThread, px, py + 0.032, pz + 0.004, 0.074, 0.0025, 0.002, 0.001);
  for (const dx of [-0.034, 0.034]) for (let j = 0; j < 3; j++) tiny(ivory, px + dx, py - 0.018 + j * 0.012, pz + 0.005, 0.002, 0.002, 0.002, 0.0007);
  tiny(dark, px - 0.020, py + 0.013, pz + 0.006, 0.006, 0.042, 0.005, 0.002);
  tiny(metal, px - 0.020, py + 0.031, pz + 0.009, 0.008, 0.008, 0.003, 0.0015);

  // Soft ivory collar tips and a short seam on the yoke make the upper edge read
  // as a finished work shirt while preserving the original shirt colour.
  for (const side of [-1, 1]) {
    const x = torso.center[0] + side * torso.size[0] * 0.16;
    const y = torso.max[1] - torso.size[1] * 0.06;
    const z = surfaceZ(torso, x, y) + 0.006;
    const collar = box(ivory, x, y, z, 0.070, 0.027, 0.009);
    transform(collar, { rotZ: -side * 22, about: [x, y, z] });
  }

  // Small embroidered identification patch and a short row of shirt fasteners.
  const badgeX = torso.center[0] - torso.size[0] * 0.24;
  const badgeY = torso.max[1] - torso.size[1] * 0.29;
  addLabel(paper, role === 'wildlife' ? 0 : role === 'recycling' ? 2 : 4, torso, badgeX, badgeY, 0.125, 0.061);
  for (let j = 0; j < 3; j++) {
    const y = torso.center[1] + 0.045 - j * 0.051, x = torso.center[0] - 0.015;
    const z = surfaceZ(torso, x, y) + 0.003;
    tiny(ivory, x, y, z, 0.008, 0.008, 0.004, 0.003);
  }

  // A compact back yoke, center seam, and role patch on the uniform.
  const backY = torso.max[1] - torso.size[1] * 0.27;
  const backZ = surfaceZ(torso, torso.center[0], backY, true) - 0.001;
  box(shirtThread, torso.center[0], backY + 0.025, backZ, torso.size[0] * 0.58, 0.0025, 0.0015);
  box(shirtThread, torso.center[0], torso.center[1] - 0.035, backZ, 0.002, torso.size[1] * 0.48, 0.0015);
  addLabel(paper, role === 'wildlife' ? 8 : role === 'recycling' ? 10 : 14, torso, torso.center[0], torso.center[1] - 0.085, 0.165, 0.058, true);

  // Belt loops, a small buckle and reinforced edge stitching on the source tan belt.
  const belt = components.find(c => colorKey(c.color) === '154/108/62' && c.size[0] > 0.30 && c.size[1] < 0.08 && c.center[1] < 1.05);
  if (belt) {
    const z = belt.max[2] + 0.003;
    tiny(metal, belt.center[0], belt.center[1], z, 0.055, 0.043, 0.007, 0.006);
    tiny(tan, belt.center[0], belt.center[1], z + 0.004, 0.039, 0.028, 0.004, 0.004);
    for (const x of [-0.12, -0.04, 0.04, 0.12]) {
      if (Math.abs(x) > belt.size[0] * 0.42) continue;
      tiny(seamMat, belt.center[0] + x, belt.center[1], z - 0.002, 0.010, belt.size[1] * 0.78, 0.004, 0.0015);
    }
    for (const side of [-1, 1]) tiny(metal, belt.center[0] + side * 0.025, belt.center[1], z + 0.006, 0.003, 0.025, 0.003, 0.001);
  }

  // A labelled, stitched utility pouch keeps its original warm tan colour.
  const pouch = components.find(c => colorKey(c.color) === '154/108/62' && c.uniquePositions === 8 && c.size[0] > 0.09 && c.size[0] < 0.19 && c.size[1] > 0.10 && c.center[1] > 0.85 && c.center[1] < 1.08);
  if (pouch) {
    const x = pouch.center[0], y = pouch.center[1] + pouch.size[1] * 0.20, z = pouch.max[2] + 0.002;
    box(seamMat, x, y, z, pouch.size[0] * 0.76, 0.0022, 0.0018);
    tiny(metal, x, pouch.max[1] - 0.015, z + 0.003, 0.018, 0.008, 0.004, 0.002);
    for (const s of [-1, 1]) tiny(seamMat, x + s * pouch.size[0] * 0.37, pouch.center[1], z, 0.002, pouch.size[1] * 0.72, 0.002, 0.0007);
  }

  // Original carrier/backpack parts are kept; add edge piping, clasp details and
  // a rear Korean handling label without changing their source colours.
  if (role === 'wildlife') {
    const pack = components.find(c => colorKey(c.color) === '218/204/175' && c.center[1] > 0.98 && c.center[1] < 1.35 && c.size[0] > 0.24 && c.center[2] < torso.center[2] - 0.09);
    if (pack) {
      const rear = pack.min[2] - 0.002;
      addLabel(paper, 1, pack, pack.center[0], pack.center[1] + 0.018, 0.18, 0.082, true);
      for (const s of [-1, 1]) {
        box(metal, pack.center[0] + s * (pack.size[0] * 0.43), pack.center[1], rear, 0.003, pack.size[1] * 0.72, 0.003);
        tiny(metal, pack.center[0] + s * 0.085, pack.max[1] - 0.018, rear - 0.003, 0.012, 0.016, 0.006, 0.002);
      }
      box(ivory, pack.center[0], pack.max[1] - 0.018, rear - 0.004, pack.size[0] * 0.42, 0.003, 0.003);
    }
    const carrier = components.find(c => colorKey(c.color) === colorKey(uniformColor) && c.center[1] > 0.9 && c.center[1] < 1.22 && c.size[0] > 0.27 && c.size[1] > 0.18 && c.center[2] > torso.center[2] + 0.12);
    if (carrier) {
      const x = carrier.center[0] - carrier.size[0] * 0.23, y = carrier.max[1] - carrier.size[1] * 0.22;
      addLabel(paper, 1, carrier, x, y, 0.125, 0.052);
      for (const s of [-1, 1]) {
        const xx = carrier.center[0] + s * (carrier.size[0] * 0.43);
        const yy = carrier.center[1] - carrier.size[1] * 0.02;
        tiny(metal, xx, yy, surfaceZ(carrier, xx, yy) + 0.004, 0.012, 0.026, 0.007, 0.003);
      }
      tiny(metal, carrier.center[0], carrier.max[1] - 0.009, carrier.max[2] - 0.004, carrier.size[0] * 0.33, 0.009, 0.012, 0.003);
    }
  }

  // A role-specific cap seam and small front emblem stay within the existing hat.
  const cap = components.find(c => c.center[1] > row.h * 0.91 && c.size[0] > 0.25 && c.size[0] < 0.36 && c.size[1] > 0.11 && c.size[1] < 0.19 && c.size[2] > 0.12);
  if (cap) {
    const y = cap.center[1] - cap.size[1] * 0.12;
    addLabel(paper, role === 'wildlife' ? 8 : role === 'recycling' ? 3 : 5, cap, cap.center[0], y, 0.050, 0.034);
    for (const s of [-1, 1]) {
      const x = cap.center[0] + s * cap.size[0] * 0.24;
      box(shirtThread, x, cap.center[1], surfaceZ(cap, x, cap.center[1]) + 0.001, 0.0018, cap.size[1] * 0.45, 0.0015);
    }
  }

  // Reflective uniform bands are original ivory pieces. Add fine seam ticks to
  // their edges rather than changing their colour or moving the stripes.
  const bands = components.filter(c => colorKey(c.color) === '218/204/175' && c.size[0] > 0.30 && c.size[1] < 0.035 && c.center[1] > 0.95 && c.center[1] < 1.3 && c.center[2] > torso.center[2]);
  for (const band of bands) for (const s of [-1, 1]) {
    const y = band.center[1] + s * band.size[1] * 0.30;
    box(ivory, band.center[0], y, band.max[2] + 0.0007, band.size[0] * 0.82, 0.0014, 0.0011);
  }

  // Tiny role tabs and double-stitched cuff edges follow the actual source
  // sleeve pieces, including the bent or pointing activity poses.
  const cuffs = components.filter(c => colorKey(c.color) === colorKey(uniformColor)
    && Math.abs(c.center[0] - torso.center[0]) > 0.13
    && c.center[1] > 0.90 && c.center[1] < 1.28
    && c.size[0] > 0.075 && c.size[0] < 0.13
    && c.size[1] > 0.085 && c.size[1] < 0.15);
  for (const cuff of cuffs) {
    const x = cuff.center[0], y = cuff.center[1], z = surfaceZ(cuff, x, y) + 0.0015;
    addLabel(paper, role === 'wildlife' ? 8 : role === 'recycling' ? 3 : 5, cuff, x, y, 0.074, 0.043);
    for (const s of [-1, 1]) box(shirtThread, x, y + s * cuff.size[1] * 0.32, z + 0.0005, cuff.size[0] * 0.70, 0.0016, 0.0012);
  }

  // Refined shoe details: visible source-matched slate laces and a compact sole line.
  const shoes = components.filter(c => colorKey(c.color) === colorKey(pantsColor) && c.center[1] < 0.15 && c.size[0] > 0.10 && c.size[1] < 0.14);
  for (const shoe of shoes) {
    for (let j = 0; j < 2; j++) {
      const z = shoe.center[2] + shoe.size[2] * (0.10 + j * 0.19);
      tiny(metal, shoe.center[0], shoe.max[1] - 0.022, z, shoe.size[0] * 0.45, 0.003, 0.005, 0.001);
    }
    box(dark, shoe.center[0], Math.max(0.012, shoe.min[1] + 0.006), shoe.max[2] - 0.012, shoe.size[0] * 0.58, 0.002, 0.004);
  }

  // Street-cleaning broom: ferrule and grip rings follow the source handle; the
  // original long shaft and low rectangular broom head remain in their pose.
  if (role === 'street') {
    const shaft = components.find(c => colorKey(c.color) === '154/108/62' && c.size[1] > 0.82 && c.size[0] < 0.06);
    const head = components.find(c => colorKey(c.color) === '154/108/62' && c.size[0] > 0.15 && c.size[1] > 0.09 && c.size[1] < 0.18 && c.center[1] < 0.38);
    if (shaft) {
      cylinder(metal, shaft.center[0], shaft.min[1] + shaft.size[1] * 0.14, shaft.center[2], 0.017, 0.009, { axis: 'y', seg: 8, res: 1 });
      tiny(dark, shaft.center[0], shaft.max[1] - 0.055, shaft.center[2], 0.026, 0.045, 0.026, 0.004);
      for (let j = 0; j < 3; j++) box(metal, shaft.center[0], shaft.max[1] - 0.041 + j * 0.012, shaft.max[2] + 0.014, 0.018, 0.002, 0.002);
    }
    if (head) {
      addLabel(paper, 5, head, head.center[0], head.center[1] + 0.01, 0.094, 0.045);
      for (const s of [-1, 1]) tiny(metal, head.center[0] + s * head.size[0] * 0.39, head.max[1] - 0.014, head.max[2] + 0.002, 0.009, 0.009, 0.004, 0.002);
    }
  }

  // Recycling inspectors get a visible fold-over checklist label on the belt pouch.
  if (role === 'recycling' && pouch) {
    const x = pouch.center[0], y = pouch.center[1] + pouch.size[1] * 0.02;
    addLabel(paper, 3, pouch, x, y, Math.min(0.072, pouch.size[0] * 0.62), Math.min(0.050, pouch.size[1] * 0.42));
    for (const dx of [-0.018, 0, 0.018]) tiny(ivory, x + dx, pouch.max[1] + 0.004, pouch.max[2] + 0.004, 0.003, 0.008, 0.003, 0.001);
  }

  const points = fitCatalog(row);
  console.log(`${row.short}: ${points} POSITION points`);
  return {
    materials,
    textures: [await labelAtlas()],
    bake: { rays: 32, far: 0.045, strength: 0.10 },
  };
}

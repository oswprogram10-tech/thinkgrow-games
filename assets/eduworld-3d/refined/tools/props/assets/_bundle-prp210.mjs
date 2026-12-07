// Refined occupational and student figures. Original meshes remain the pose,
// silhouette and colour authority; tiny fitted details add uniform and prop finish.
import { allParts, decal } from '../../kit.mjs';
import { drawing } from '../../style.mjs';
import { colorKey, readOriginal, sourcePart } from './_bundle-prp210-source.mjs';

const COLORS = {
  'characters-occupationnpc-001': { role: 'librarian', uniform: [171, 125, 147], skin: [212, 156, 111], hair: [30, 22, 18], trouser: [25, 38, 50], ivory: [218, 204, 175], trim: [85, 109, 118], accent: [30, 22, 18] },
  'characters-occupationnpc-003': { role: 'mechanic', uniform: [136, 154, 101], skin: [101, 48, 28], hair: [30, 22, 18], trouser: [25, 38, 50], ivory: [218, 204, 175], trim: [85, 109, 118], accent: [154, 108, 62] },
  'characters-occupationnpc-002': { role: 'gardener', uniform: [136, 154, 101], skin: [212, 156, 111], hair: [96, 66, 41], trouser: [25, 38, 50], ivory: [218, 204, 175], trim: [85, 109, 118], accent: [154, 108, 62], hat: [177, 144, 82] },
  'characters-student-002': { role: 'pointing', uniform: [171, 125, 147], skin: [204, 128, 81], hair: [30, 22, 18], trouser: [25, 38, 50], ivory: [218, 204, 175], trim: [85, 109, 118], accent: [30, 22, 18] },
  'characters-student-003': { role: 'carrying', uniform: [118, 152, 166], skin: [212, 156, 111], hair: [96, 66, 41], trouser: [25, 38, 50], ivory: [218, 204, 175], trim: [85, 109, 118], accent: [96, 66, 41] },
  'characters-student-001': { role: 'standing', uniform: [118, 152, 166], skin: [212, 156, 111], hair: [96, 66, 41], trouser: [25, 38, 50], ivory: [218, 204, 175], trim: [85, 109, 118], accent: [96, 66, 41] },
};

const rgb = values => values.map(v => v / 255);
const exact = (component, values) => colorKey(component.color) === values.join('/');
const paletteColor = (values, material) => material(rgb(values));

function labelAtlas() {
  const paper = '#dac caf'.replaceAll(' ', '');
  const ink = '#192632', trim = '#556d76';
  const words = [
    ['사서', '도서실'], ['도서 대출', '즐거운 책 읽기'], ['정비사', '안전 점검'], ['공구 확인', '정비 기록'],
    ['정원사', '초록 돌봄'], ['식물 가꾸기', '함께 자라요'], ['우리 학교', '학생'], ['오늘도', '배움 중'],
    ['책을 소중히', '즐거운 독서'], ['도구는 제자리', '정리 완료'], ['안전하게', '살펴요'], ['친구와 함께', '좋은 하루'],
    ['도서관 친구', '책 속 여행'], ['학교 생활', '오늘의 기록'], ['작업 확인', '꼼꼼히'], ['함께 배워요', '화이팅'],
  ];
  let cells = '';
  for (let i = 0; i < words.length; i++) {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 128;
    const icon = i % 4 === 0
      ? `<path d="M18 18h18q7 0 7 7v29q-4-5-10-5H18zM47 25q0-7 7-7h18v31H58q-6 0-11 5z" fill="none" stroke="${trim}" stroke-width="3" stroke-linejoin="round"/>`
      : i % 4 === 1
        ? `<path d="M20 27h40v27H20zM25 21h30M28 34h24M28 41h18" fill="none" stroke="${trim}" stroke-width="3" stroke-linecap="round"/><circle cx="61" cy="49" r="5" fill="${trim}"/>`
        : i % 4 === 2
          ? `<path d="M22 52V29l12 8 10-15 16 30M25 55h38" fill="none" stroke="${trim}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`
          : `<circle cx="42" cy="38" r="17" fill="none" stroke="${trim}" stroke-width="3"/><path d="m32 38 7 7 14-16" fill="none" stroke="${trim}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
    const firstSize = words[i][0].length > 6 ? 17 : 20;
    cells += `<g transform="translate(${x} ${y})"><rect x="5" y="5" width="118" height="118" rx="12" fill="${paper}"/><rect x="8" y="8" width="112" height="112" rx="10" fill="none" stroke="${trim}" stroke-width="3"/>${icon}<text x="85" y="39" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${firstSize}" fill="${ink}">${words[i][0]}</text><path d="M68 55h43" stroke="${trim}" stroke-width="2"/><text x="87" y="79" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${words[i][1].length > 7 ? 14 : 16}" fill="${ink}">${words[i][1]}</text><text x="87" y="104" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="10" fill="${trim}">함께 자라요</text></g>`;
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><g>${cells}</g></svg>`, 512, 512);
}

function faceOn(component, x, y, back = false) {
  let best = back ? Infinity : -Infinity;
  for (let i = 0; i < component.sourceIndices.length; i += 3) {
    const [a, b, c] = component.sourceIndices.slice(i, i + 3).map(j => component.positions[j]);
    const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(det) < 1e-10) continue;
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / det;
    const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / det;
    if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue;
    const z = u * a[2] + v * b[2] + (1 - u - v) * c[2];
    best = back ? Math.min(best, z) : Math.max(best, z);
  }
  return Number.isFinite(best) ? best : back ? component.min[2] : component.max[2];
}

function surfaceY(component, x, z) {
  let best = -Infinity;
  for (let i = 0; i < component.sourceIndices.length; i += 3) {
    const [a, b, c] = component.sourceIndices.slice(i, i + 3).map(j => component.positions[j]);
    const det = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (Math.abs(det) < 1e-10) continue;
    const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det;
    const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det;
    if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue;
    best = Math.max(best, u * a[1] + v * b[1] + (1 - u - v) * c[1]);
  }
  return Number.isFinite(best) ? best : component.max[1];
}

function surfaceQuad(material, component, x, y, w, h, back = false, tile = null, cols = 2, rows = 2) {
  const part = decal(material, x, y, 0, w, h, back ? '-z' : '+z');
  part.positions = []; part.normals = []; part.uvs = []; part.indices = [];
  const tx = tile === null ? 0 : tile % 4, ty = tile === null ? 0 : Math.floor(tile / 4);
  const facing = back ? -1 : 1;
  for (let iy = 0; iy <= rows; iy++) for (let ix = 0; ix <= cols; ix++) {
    const u = ix / cols, v = iy / rows;
    const px = x + facing * (u - 0.5) * w, py = y + (v - 0.5) * h;
    const pz = faceOn(component, px, py, back) + (back ? -0.001 : 0.001);
    part.positions.push(px, py, pz); part.normals.push(0, 0, back ? -1 : 1);
    if (tile === null) part.uvs.push(u, 1 - v);
    else part.uvs.push((u * 0.94 + tx + 0.03) / 4, ((1 - v) * 0.94 + ty + 0.03) / 4);
  }
  for (let iy = 0; iy < rows; iy++) for (let ix = 0; ix < cols; ix++) {
    const a = iy * (cols + 1) + ix, b = a + 1, c = a + cols + 1, d = c + 1;
    part.indices.push(a, b, d, a, d, c);
  }
  part.box = { min: [0, 1, 2].map(k => Math.min(...part.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...part.positions.filter((_, i) => i % 3 === k))) };
  return part;
}

function topQuad(material, component, x, z, w, d, y, rows = 1) {
  const part = decal(material, x, y, z, w, d, 'up');
  part.positions = []; part.normals = []; part.uvs = []; part.indices = [];
  const cols = 3;
  for (let iz = 0; iz <= rows; iz++) for (let ix = 0; ix <= cols; ix++) {
    const px = x + (ix / cols - 0.5) * w, pz = z + (iz / rows - 0.5) * d;
    part.positions.push(px, surfaceY(component, px, pz) + 0.001, pz); part.normals.push(0, 1, 0); part.uvs.push(ix / cols, iz / rows);
  }
  for (let iz = 0; iz < rows; iz++) for (let ix = 0; ix < cols; ix++) {
    const a = iz * (cols + 1) + ix, b = a + 1, c = a + cols + 1, e = c + 1;
    part.indices.push(a, c, b, b, c, e);
  }
  part.box = { min: [0, 1, 2].map(k => Math.min(...part.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...part.positions.filter((_, i) => i % 3 === k))) };
}

function byColor(components, rgbValues) { return components.filter(c => exact(c, rgbValues)); }

function fitCatalog(row, components) {
  const min = [0, 1, 2].map(k => Math.min(...components.map(c => c.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...components.map(c => c.max[k])));
  const scale = [row.w / (max[0] - min[0]), row.h / (max[1] - min[1]), row.d / (max[2] - min[2])];
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  const changed = new Set();
  for (const c of components) {
    if (!changed.has(c.positions)) {
      changed.add(c.positions);
      for (const p of c.positions) for (let k = 0; k < 3; k++) p[k] = (p[k] - origin[k]) * scale[k];
      for (const normal of c.normals) {
        const n = [0, 1, 2].map(k => normal[k] / scale[k]), length = Math.hypot(...n) || 1;
        for (let k = 0; k < 3; k++) normal[k] = n[k] / length;
      }
    }
    const ids = [...new Set(c.sourceIndices)];
    c.min = [0, 1, 2].map(k => Math.min(...ids.map(i => c.positions[i][k])));
    c.max = [0, 1, 2].map(k => Math.max(...ids.map(i => c.positions[i][k])));
    c.center = c.min.map((v, k) => (v + c.max[k]) / 2);
    c.size = c.min.map((v, k) => c.max[k] - v);
  }
}

function addStitches(material, component, wScale = 0.62) {
  const x = component.center[0], y = component.max[1] - component.size[1] * 0.18;
  surfaceQuad(material, component, x, y, component.size[0] * wScale, 0.0024);
  const backY = component.max[1] - component.size[1] * 0.23;
  surfaceQuad(material, component, x, backY, component.size[0] * 0.46, 0.002, true);
}

function atlasOnBack(material, components, palette, torso, role) {
  const panels = byColor(components, palette.ivory).filter(c => c.size[0] > 0.17 && c.size[1] > 0.10 && c.size[2] < 0.045 && c.center[1] > 0.68 && c.center[1] < 1.3 && c.center[2] < torso.center[2] - 0.07);
  const bag = panels.sort((a, b) => a.center[2] - b.center[2])[0];
  if (!bag) return;
  const tile = role === 'pointing' ? 6 : role === 'carrying' ? 11 : 13;
  surfaceQuad(material, bag, bag.center[0], bag.center[1] + bag.size[1] * 0.11, bag.size[0] * 0.66, bag.size[1] * 0.30, true, tile, 3, 2);
  const trim = byColor(components, palette.trim)[0];
  if (trim) {
    for (const side of [-1, 1]) surfaceQuad(palette.trimMat, bag, bag.center[0] + side * bag.size[0] * 0.36, bag.center[1], 0.004, bag.size[1] * 0.66, true);
    surfaceQuad(palette.trimMat, bag, bag.center[0], bag.min[1] + bag.size[1] * 0.13, bag.size[0] * 0.32, 0.004, true);
    surfaceQuad(palette.trimMat, bag, bag.center[0], bag.center[1] - bag.size[1] * 0.18, bag.size[0] * 0.38, 0.003, true);
    for (const side of [-1, 1]) surfaceQuad(palette.ivoryMat, bag, bag.center[0] + side * bag.size[0] * 0.30, bag.min[1] + bag.size[1] * 0.12, 0.008, 0.008, true);
  }
}

function addShoesAndTrouserSeams(components, palette) {
  const shoes = byColor(components, palette.trouser).filter(c => c.center[1] < 0.15 && c.size[0] > 0.10 && c.size[1] < 0.15).sort((a, b) => a.center[0] - b.center[0]);
  for (const shoe of shoes.slice(0, 2)) {
    for (let k = 0; k < 3; k++) topQuad(palette.trimMat, shoe, shoe.center[0], shoe.center[2] + shoe.size[2] * (0.03 + k * 0.075), shoe.size[0] * 0.38, 0.0025, shoe.max[1] - 0.004, 1);
    surfaceQuad(palette.trimMat, shoe, shoe.center[0], shoe.center[1] + shoe.size[1] * 0.12, shoe.size[0] * 0.62, 0.002, false);
  }
  const legs = byColor(components, palette.trouser).filter(c => c.size[1] > 0.48 && c.center[1] > 0.22 && c.center[1] < 0.85).sort((a, b) => a.center[0] - b.center[0]);
  for (const leg of legs.slice(0, 2)) {
    surfaceQuad(palette.trimMat, leg, leg.center[0], leg.center[1], 0.0025, leg.size[1] * 0.55);
    surfaceQuad(palette.trimMat, leg, leg.center[0], leg.min[1] + leg.size[1] * 0.21, leg.size[0] * 0.58, 0.0024);
  }
}

function addUniformFinish(components, palette, torso, labelMaterial, labelTile) {
  const seam = palette.ivoryMat, details = palette.trimMat;
  const frontY = torso.max[1] - torso.size[1] * 0.15;
  // A tailored shoulder yoke and a short back seam follow the torso's real surface.
  surfaceQuad(details, torso, torso.center[0], frontY, torso.size[0] * 0.67, 0.004);
  addStitches(seam, torso, 0.52);
  surfaceQuad(details, torso, torso.center[0], torso.center[1] - torso.size[1] * 0.10, 0.0025, torso.size[1] * 0.40);

  // Small cloth name badge and a discreet pocket cover, above carried objects.
  const badgeX = torso.center[0] + torso.size[0] * 0.25;
  const badgeY = Math.min(torso.max[1] - torso.size[1] * 0.12, torso.center[1] + torso.size[1] * 0.27);
  surfaceQuad(labelMaterial, torso, badgeX, badgeY, Math.min(0.12, torso.size[0] * 0.31), 0.062, false, labelTile, 3, 2);
  const px = torso.center[0] - torso.size[0] * 0.24, py = torso.center[1] - torso.size[1] * 0.10;
  surfaceQuad(details, torso, px, py, Math.min(0.082, torso.size[0] * 0.22), Math.min(0.054, torso.size[1] * 0.15));
  const pocketW = Math.min(0.082, torso.size[0] * 0.22), pocketH = Math.min(0.054, torso.size[1] * 0.15);
  surfaceQuad(seam, torso, px, py + pocketH * 0.30, pocketW * 0.76, 0.0028);
  for (const side of [-1, 1]) surfaceQuad(seam, torso, px + side * pocketW * 0.46, py, 0.0022, pocketH * 0.82);
  surfaceQuad(details, torso, px, py - pocketH * 0.40, pocketW * 0.54, 0.0022);

  // Collar tabs, little front fasteners, and fitted cuff bands use source palette colours.
  for (const side of [-1, 1]) {
    const x = torso.center[0] + side * torso.size[0] * 0.16;
    surfaceQuad(seam, torso, x, torso.max[1] - 0.025, 0.038, 0.009);
  }
  for (let i = 0; i < 3; i++) {
    const y = torso.center[1] + torso.size[1] * (0.10 - i * 0.085);
    const x = torso.center[0] - torso.size[0] * 0.02;
    surfaceQuad(details, torso, x, y, 0.007, 0.007);
  }
  const sleeves = byColor(components, palette.uniform).filter(c => c !== torso && Math.abs(c.center[0] - torso.center[0]) > 0.15 && c.center[1] > torso.center[1] - 0.20 && c.center[1] < torso.max[1] + 0.08 && c.size[0] > 0.075 && c.size[0] < 0.30 && c.size[1] > 0.09 && c.size[1] < 0.40);
  for (const sleeve of sleeves.slice(0, 2)) {
    const side = Math.sign(sleeve.center[0] - torso.center[0]);
    surfaceQuad(seam, sleeve, sleeve.center[0], sleeve.center[1] - sleeve.size[1] * 0.20, sleeve.size[0] * 0.58, 0.008);
    if (Math.abs(sleeve.center[0] - torso.center[0]) > torso.size[0] * 0.53) {
      surfaceQuad(labelMaterial, sleeve, sleeve.center[0], sleeve.center[1] + sleeve.size[1] * 0.12, Math.min(0.072, sleeve.size[0] * 0.54), Math.min(0.044, sleeve.size[1] * 0.30), false, labelTile, 2, 2);
    }
  }
}

function addGearDetails(row, components, palette, labelMaterial, torso) {
  const role = palette.role;
  if (role === 'librarian' || role === 'carrying') {
    const covers = byColor(components, palette.ivory).filter(c => c.size[0] > 0.19 && c.size[1] > 0.12 && c.size[2] < 0.05 && c.center[1] > 0.72 && c.center[1] < 1.35 && c.center[2] > torso.center[2] + 0.12);
    const cover = covers.sort((a, b) => b.center[2] - a.center[2])[0];
    if (cover) {
      const tile = role === 'librarian' ? 1 : 8;
      surfaceQuad(labelMaterial, cover, cover.center[0], cover.center[1] + cover.size[1] * 0.06, cover.size[0] * 0.75, cover.size[1] * 0.56, false, tile, 3, 3);
      const spineX = cover.center[0] - cover.size[0] * 0.38;
      surfaceQuad(palette.trimMat, cover, spineX, cover.center[1], 0.004, cover.size[1] * 0.84);
      for (const edge of [-1, 1]) surfaceQuad(palette.ivoryMat, cover, cover.center[0] + edge * cover.size[0] * 0.34, cover.min[1] + cover.size[1] * 0.10, cover.size[0] * 0.24, 0.002);
      for (const edge of [-1, 1]) surfaceQuad(palette.trimMat, cover, cover.center[0] + edge * cover.size[0] * 0.40, cover.center[1], 0.002, cover.size[1] * 0.76);
    }
  }

  if (role === 'mechanic') {
    // A Korean inspection card, edge piping and small catches follow the source-green work tote.
    const panels = byColor(components, palette.ivory).filter(c => c.center[0] > torso.center[0] + 0.12 && c.center[1] > 0.38 && c.center[1] < 0.83 && c.size[0] > 0.16 && c.size[1] > 0.075 && c.size[2] < 0.04 && c.center[2] > torso.center[2] + 0.10);
    const bagFace = panels.sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
    if (bagFace) {
      surfaceQuad(labelMaterial, bagFace, bagFace.center[0], bagFace.center[1], bagFace.size[0] * 0.75, bagFace.size[1] * 0.58, false, 3, 2, 2);
      for (const side of [-1, 1]) surfaceQuad(palette.trimMat, bagFace, bagFace.center[0] + side * bagFace.size[0] * 0.42, bagFace.center[1], 0.003, bagFace.size[1] * 0.80);
      surfaceQuad(palette.ivoryMat, bagFace, bagFace.center[0], bagFace.max[1] - 0.008, bagFace.size[0] * 0.43, 0.002);
    }
    const belt = byColor(components, [154, 108, 62]).find(c => c.size[0] > 0.28 && c.size[1] < 0.08 && c.center[1] > 0.78);
    if (belt) surfaceQuad(palette.trimMat, belt, belt.center[0], belt.center[1], 0.046, 0.027);
  }

  if (role === 'gardener') {
    const apron = byColor(components, palette.ivory).filter(c => c.size[0] > 0.28 && c.size[1] > 0.34 && c.center[1] > 0.76 && c.center[1] < 1.22 && c.center[2] > torso.center[2] + 0.08).sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
    if (apron) {
      surfaceQuad(labelMaterial, apron, apron.center[0] - apron.size[0] * 0.22, apron.max[1] - apron.size[1] * 0.18, Math.min(0.13, apron.size[0] * 0.40), 0.062, false, 4, 3, 2);
      const pocket = byColor(components, palette.uniform).filter(c => c !== torso && c.center[1] > apron.min[1] + apron.size[1] * 0.32 && c.center[1] < apron.max[1] - apron.size[1] * 0.12 && c.size[0] > 0.16 && c.size[0] < 0.29 && c.size[1] > 0.07 && c.size[1] < 0.17 && c.center[2] > apron.center[2] + 0.02).sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
      if (pocket) {
        surfaceQuad(palette.trimMat, pocket, pocket.center[0], pocket.max[1] - 0.009, pocket.size[0] * 0.70, 0.0028);
        for (const side of [-1, 1]) surfaceQuad(palette.trimMat, pocket, pocket.center[0] + side * pocket.size[0] * 0.40, pocket.center[1], 0.0025, pocket.size[1] * 0.72);
        surfaceQuad(palette.ivoryMat, pocket, pocket.center[0], pocket.max[1] - 0.018, 0.008, 0.008);
      }
    }
    const shaft = byColor(components, [154, 108, 62]).filter(c => c.size[1] > 0.72 && c.size[0] < 0.06).sort((a, b) => b.size[1] - a.size[1])[0];
    if (shaft) {
      for (const f of [0.34, 0.38, 0.42]) {
        const y = shaft.min[1] + shaft.size[1] * f;
        surfaceQuad(palette.trimMat, shaft, shaft.center[0], y, shaft.size[0] * 0.9, 0.005);
      }
      surfaceQuad(palette.ivoryMat, shaft, shaft.center[0], shaft.max[1] - 0.045, shaft.size[0] * 0.78, 0.012);
    }
    const rake = byColor(components, palette.trim).filter(c => c.center[1] < 0.32 && c.size[0] > 0.14 && c.size[1] < 0.035).sort((a, b) => b.size[0] - a.size[0])[0];
    if (rake) for (const side of [-1, 1]) surfaceQuad(palette.ivoryMat, rake, rake.center[0] + side * rake.size[0] * 0.35, rake.center[1], 0.0035, 0.0035);
    const hat = byColor(components, palette.hat).filter(c => c.center[1] > row.h * 0.92 && c.size[0] > 0.28).sort((a, b) => b.size[0] - a.size[0])[0];
    if (hat) {
      surfaceQuad(palette.trimMat, hat, hat.center[0], hat.center[1] - hat.size[1] * 0.10, hat.size[0] * 0.62, 0.003);
      surfaceQuad(labelMaterial, hat, hat.center[0], hat.center[1] - hat.size[1] * 0.18, 0.05, 0.028, false, 4, 2, 2);
    }
  }

  if (role === 'pointing' || role === 'carrying' || role === 'standing') atlasOnBack(labelMaterial, components, palette, torso, role);

  if (role === 'standing' || role === 'pointing') {
    const badge = byColor(components, palette.ivory).find(c => c.center[1] > torso.center[1] + 0.12 && c.center[1] < torso.max[1] + 0.12 && c.size[0] > 0.06 && c.size[0] < 0.12 && c.size[1] > 0.04 && c.size[1] < 0.09 && c.center[2] > torso.center[2] + 0.04);
    if (badge) surfaceQuad(labelMaterial, badge, badge.center[0], badge.center[1], badge.size[0] * 0.78, badge.size[1] * 0.70, false, 7, 2, 2);
  }
}

export default async function make(row) {
  const palette = COLORS[row.short];
  if (!palette) throw Error(`No prp210 character entry for ${row.short}`);
  const { components } = readOriginal(row.short);
  fitCatalog(row, components);
  const materials = [], materialByColor = new Map();
  const material = color => {
    const key = colorKey(color);
    if (!materialByColor.has(key)) {
      materialByColor.set(key, materials.length);
      materials.push({ name: `Original vertex colour ${key}`, color: [...color, 1] });
    }
    return materialByColor.get(key);
  };
  for (const component of components) allParts().push(sourcePart(component, material(component.color)));

  palette.ivoryMat = paletteColor(palette.ivory, material);
  palette.trimMat = paletteColor(palette.trim, material);
  const labelMaterial = materials.length;
  materials.push({ name: 'Original ivory Korean name and work labels', texture: 0 });
  const torso = byColor(components, palette.uniform).filter(c => c.size[0] > 0.34 && c.size[1] > 0.29 && c.center[1] > 0.70 && c.center[1] < 1.25).sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
  if (!torso) throw Error(`${row.short}: source torso not found`);

  const tile = palette.role === 'librarian' ? 0 : palette.role === 'mechanic' ? 2 : palette.role === 'gardener' ? 4 : palette.role === 'pointing' ? 6 : palette.role === 'carrying' ? 7 : 13;
  addUniformFinish(components, palette, torso, labelMaterial, tile);
  addGearDetails(row, components, palette, labelMaterial, torso);
  addShoesAndTrouserSeams(components, palette);

  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} POSITION points exceeds 6000`);
  console.log(`${row.short}: ${points} POSITION points`);
  return { materials, textures: [await labelAtlas()], bake: { rays: 32, far: 0.035, strength: 0.12 } };
}

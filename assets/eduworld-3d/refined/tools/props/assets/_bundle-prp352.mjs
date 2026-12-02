// Both air-quality monitors share measured source parts and the same Korean label atlas.
// Main colours come from each original's own vertex colours and material factors.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { drawing } from '../../style.mjs';
import { original, bounds } from './_bundle-prp352-source.mjs';

const SMALL = { seg: 1, res: 2 };
const LARGE = { seg: 2, res: 2 };
const multiply = (rgb, k) => rgb.map(v => Math.min(1, v * k));

async function labelAtlas() {
  // Identical embedded image for both variants; no painted noise on the large panels.
  const ivory = '#f4efdc', navy = '#344b63', green = '#80b498', yellow = '#f3c967', orange = '#ebaa68';
  const tiles = [
    ['공기질 관측', 'AIR QUALITY MONITOR', ivory, navy],
    ['좋음', 'GOOD', navy, green],
    ['보통', 'NORMAL', navy, yellow],
    ['주의', 'CAUTION', navy, orange],
    ['공기질 관측', 'SOLAR AIR STATION', ivory, navy],
    ['점검 덮개', 'AQ SENSOR · 전원 차단 후 열기', ivory, navy],
    ['공기 흡입구', '막지 마세요', ivory, navy],
    ['태양광 전원', 'SOLAR POWER', ivory, navy],
    ['관측소 03', '학교 환경 관측', ivory, navy],
    ['정기 점검 ✓', '깨끗한 공기 · 건강한 교실', ivory, navy],
    ['오늘의 공기를 살펴요', 'AIR QUALITY · 관측 활동', ivory, navy],
    ['AQ-02 · 교실', 'SENSOR MODULE', ivory, navy],
    ['좋음   보통   주의', 'AIR QUALITY LEVEL', navy, ivory],
    ['전원 · 점검', 'POWER / CHECK', ivory, navy],
    ['센서부', 'AIR SENSOR', ivory, navy],
    ['AQ-03', '학교 환경 관측', ivory, navy],
  ];
  const content = tiles.map(([title, subtitle, paper, ink], i) => {
    const x = i % 2 * 256, y = Math.floor(i / 2) * 64;
    if ([0, 1, 2, 3, 4, 12].includes(i)) {
      return `<g transform="translate(${x},${y})"><rect width="256" height="64" fill="${paper}"/><text x="128" y="46" font-family="WenQuanYi Zen Hei" font-size="${i >= 1 && i <= 3 ? 44 : i === 12 ? 27 : 35}" text-anchor="middle" fill="${ink}">${title}</text></g>`;
    }
    return `<g transform="translate(${x},${y})"><rect width="256" height="64" fill="${paper}"/><rect x="3" y="3" width="250" height="58" rx="5" fill="none" stroke="${ink}" stroke-opacity=".3"/><text x="128" y="29" font-family="WenQuanYi Zen Hei" font-size="${title.length > 10 ? 20 : 24}" text-anchor="middle" fill="${ink}">${title}</text><text x="128" y="51" font-family="WenQuanYi Zen Hei" font-size="12" letter-spacing="1" text-anchor="middle" fill="${ink}">${subtitle}</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${content}</svg>`, 512, 512);
}

export default async function make(row) {
  const source = original(row.short), src = source.parts, materials = [], cache = new Map();
  function material(name, color) {
    const key = color.map(v => v.toFixed(7)).join(',');
    if (cache.has(key)) return cache.get(key);
    const id = materials.length; materials.push({ name, color: [...color, 1] }); cache.set(key, id); return id;
  }
  const mat = src.map((p) => {
    const pbr = source.json.materials[p.material].pbrMetallicRoughness;
    const factor = pbr.baseColorFactor || [1, 1, 1, 1], metal = pbr.metallicFactor || 0;
    const color = p.color.map((v, k) => v * factor[k] * (metal > 0.3 ? 1 - metal : 1));
    return material(`Original part ${p.index} · ${source.json.materials[p.material].name}`, color);
  });
  const atlas = materials.length; materials.push({ name: 'Shared Korean instrument labels', texture: 0 });
  const dark = material('Recesses and screw slots', [0.027, 0.039, 0.049]);
  const seam = material('Ivory enclosure seams', multiply(src[row.short.endsWith('002') ? 6 : 1].color, 0.71));
  const steel = row.short.endsWith('003') ? mat[5] : material('Satin fasteners', [0.23, 0.27, 0.29]);

  function label(tile, x, y, z, w, h, facing = '+z') {
    const p = decal(atlas, x, y, z, w, h, facing), col = tile % 2, line = Math.floor(tile / 2);
    for (let i = 0; i < p.uvs.length; i += 2) {
      p.uvs[i] = (col + 0.015 + p.uvs[i] * 0.97) / 2;
      p.uvs[i + 1] = (line + 0.035 + p.uvs[i + 1] * 0.93) / 8;
    }
    return p;
  }
  function sourceBox(i, radius = 0.003, detail = false) {
    const p = src[i];
    return roundedBox(mat[i], ...p.center, ...p.size, radius, detail ? SMALL : LARGE);
  }
  function exact(i) {
    const p = src[i], output = { material: mat[i], positions: [...p.positions], normals: [...p.normals], uvs: Array(p.positions.length / 3 * 2).fill(0), indices: [...p.indices], box: { min: [...p.min], max: [...p.max] } };
    allParts().push(output); return output;
  }
  function screw(x, y, z, radius = 0.005, facing = '+z') {
    const axis = facing.endsWith('x') ? 'x' : facing === 'up' ? 'y' : 'z';
    const sign = facing.startsWith('-') ? -1 : 1;
    cylinder(steel, x, y, z, radius, 0.0024, { axis, seg: facing === 'up' ? 6 : 8, res: 2 });
    if (axis === 'z') decal(dark, x, y, z + sign * 0.0013, radius * 1.25, radius * 0.21, facing);
    if (axis === 'x') decal(dark, x + sign * 0.0013, y, z, radius * 1.25, radius * 0.21, facing);
    if (axis === 'y') decal(dark, x, y + 0.0013, z, radius * 1.25, radius * 0.21, 'up');
  }
  function rearSeam(body, w, h) {
    const [x, y] = body.center, z = body.min[2] - 0.0003, t = 0.0017;
    for (const s of [-1, 1]) {
      decal(seam, x + s * w / 2, y, z, t, h, '-z');
      decal(seam, x, y + s * h / 2, z, w, t, '-z');
    }
  }

  if (row.short.endsWith('002')) {
    // The original's four separate rubber feet, navy legs, mint slab, ivory top and housing.
    for (let i = 0; i < 4; i++) sourceBox(i, 0.008, true);
    sourceBox(4, 0.009);
    sourceBox(5, 0.0035, true);
    sourceBox(6, 0.01);
    for (let i = 7; i <= 9; i++) sourceBox(i, 0.004, true);
    sourceBox(10, 0.007);
    // Close the tiny original cap gap without changing its outer shape or mint colour.
    roundedBox(mat[6], 0, (src[6].max[1] + src[10].min[1]) / 2, 0, 0.558, src[10].min[1] - src[6].max[1] + 0.001, 0.18, 0.001, SMALL);
    for (let i = 11; i <= 14; i++) sourceBox(i, 0.0035, true);
    // Lesson geometry is copied verbatim: two green, three amber, four orange bars.
    for (let i = 15; i < src.length; i++) exact(i);
    label(0, 0, 0.703, 0.0955, 0.31, 0.043);
    for (let i = 0; i < 3; i++) label(1 + i, src[7 + i].center[0], 0.633, 0.107, 0.132, 0.049);
    label(10, 0, 0.3118, 0.242, 0.285, 0.052, 'up');
    label(11, -0.12, 0.358, 0.0955, 0.145, 0.025);
    // Instrument controls, separate from the original display content.
    cylinder(dark, 0.226, 0.358, 0.0968, 0.009, 0.004, { axis: 'z', seg: 12, res: 2 });
    cylinder(mat[15], 0.192, 0.358, 0.0968, 0.004, 0.004, { axis: 'z', seg: 8, res: 2 });
    cylinder(steel, 0.226, 0.358, 0.0958, 0.012, 0.002, { axis: 'z', seg: 12, res: 2 });
    for (const x of [-0.321, 0.321]) for (const y of [0.347, 0.699]) screw(x, y, 0.096);
    rearSeam(src[6], 0.598, 0.344);
    label(5, 0.06, 0.565, -0.0956, 0.26, 0.064, '-z');
    label(9, 0.15, 0.416, -0.0956, 0.133, 0.033, '-z');
    for (const x of [-0.28, 0.28]) for (const y of [0.373, 0.672]) screw(x, y, -0.096, 0.0045, '-z');
    for (let i = 0; i < 4; i++) roundedBox(dark, -0.16, 0.476 - i * 0.018, -0.0957, 0.135, 0.004, 0.0015, 0.0006, SMALL);
    // Rear hinge knuckles and a flush latch are attached to the service cover.
    for (const y of [0.433, 0.622]) roundedBox(steel, -0.298, y, -0.096, 0.009, 0.03, 0.004, 0.0015, SMALL);
    roundedBox(steel, 0.276, 0.535, -0.096, 0.009, 0.023, 0.003, 0.001, SMALL);
    // Folded side returns of the service cover, on the existing ivory housing.
    for (const sx of [-1, 1]) {
      const face = sx > 0 ? '+x' : '-x';
      decal(seam, sx * 0.3433, 0.523, -0.07, 0.0015, 0.367, face);
      screw(sx * 0.3436, 0.36, 0.05, 0.004, face);
    }
    for (const i of [1, 3]) {
      const p = src[i];
      decal(seam, p.center[0], 0.047, p.max[2] + 0.0001, 0.063, 0.0015, '+z');
    }
    // Four ivory mounting ears physically join the housing to the original tabletop.
    for (const x of [-0.298, 0.298]) for (const sz of [-1, 1]) {
      roundedBox(mat[6], x, 0.3144, sz * 0.103, 0.032, 0.006, 0.024, 0.002, SMALL);
      screw(x, 0.3185, sz * 0.106, 0.0045, 'up');
    }
    for (const x of [-0.433, 0.433]) for (const z of [-0.303, 0.303]) screw(x, 0.3127, z, 0.0045, 'up');
  } else {
    sourceBox(0, 0.008);
    sourceBox(1, 0.009);
    sourceBox(2, 0.005, true);
    // Original twelve-sided rain cap, pole with its thicker foot collar, and sensing cylinder.
    for (const i of [3, 5, 10, 11]) exact(i);
    sourceBox(4, 0.004);
    for (let i = 6; i <= 9; i++) sourceBox(i, 0.002, true);
    // Keep all three vertical lesson bars and the three solar stripes exactly where authored.
    for (let i = 12; i < src.length; i++) exact(i);
    label(4, 0, 0.981, 0.144, 0.294, 0.052);
    label(12, 0, 0.741, 0.1587, 0.23, 0.026);
    label(15, -0.035, 0.663, 0.144, 0.19, 0.032);
    for (const x of [-0.177, 0.177]) for (const y of [0.643, 1.004]) screw(x, y, 0.1445, 0.0045);
    rearSeam(src[1], 0.348, 0.369);
    label(5, 0, 0.861, -0.116, 0.279, 0.07, '-z');
    label(9, 0.03, 0.72, -0.116, 0.19, 0.043, '-z');
    for (const y of [0.709, 0.938]) roundedBox(steel, -0.176, y, -0.116, 0.01, 0.039, 0.004, 0.0015, SMALL);
    for (const x of [-0.154, 0.154]) for (const y of [0.661, 0.981]) screw(x, y, -0.1165, 0.004, '-z');
    roundedBox(steel, 0.153, 0.818, -0.116, 0.012, 0.028, 0.004, 0.001, SMALL);
    label(6, 0.2031, 0.971, 0.0141, 0.176, 0.036, '+x');
    for (const z of [-0.083, 0.112]) screw(0.2035, 0.925, z, 0.004, '+x');
    for (const sx of [-1, 1]) decal(seam, sx * 0.203, 0.821, -0.089, 0.0016, 0.375, sx > 0 ? '+x' : '-x');
    // A capped low-voltage service socket sits below the rear access cover.
    cylinder(steel, -0.097, 0.645, -0.1165, 0.012, 0.003, { axis: 'z', seg: 12, res: 2 });
    cylinder(dark, -0.097, 0.645, -0.1183, 0.0085, 0.002, { axis: 'z', seg: 12, res: 2 });
    decal(steel, -0.097, 0.645, -0.1194, 0.008, 0.0013, '-z');
    // Weatherproof sensor: an intake band, cap seam and small service fasteners.
    cylinder(mat[5], 0, 1.176, 0.01408, 0.124, 0.0027, { seg: 12, res: 2 });
    const apothem = src[10].size[0] / 2 * Math.cos(Math.PI / 12);
    for (let i = 0; i < 12; i++) {
      const p = decal(dark, 0, 1.136, src[10].center[2] + apothem + 0.00012, 0.006, 0.041, '+z');
      transform(p, { rotY: 15 + i * 30, about: [0, 1.136, src[10].center[2]] });
    }
    for (const x of [-0.056, 0.056]) screw(x, src[3].max[1] + 0.0011, 0.01408, 0.0045, 'up');
    // Anchor bolts and a locking screw remain small compared with the measured pole.
    for (const x of [-0.053, 0.053]) for (const z of [-0.039, 0.067]) screw(x, 0.0802, z, 0.006, 'up');
    screw(0, 0.133, 0.0541, 0.005);
    label(7, 0.206, 0.0793, 0.225, 0.219, 0.052, 'up');
    // A narrow edge seam leaves the solar panel's navy field and turquoise strips untouched.
    for (const x of [-0.23, 0.23]) box(mat[4], x, 1.344, -0.15488, 0.003, 0.001, 0.315);
    for (const z of [-0.311, 0.001]) box(mat[4], 0, 1.344, z, 0.46, 0.001, 0.003);
    for (let i = 15; i < src.length; i++) {
      const p = src[i], bottom = src[4].max[1];
      box(mat[4], p.center[0], (bottom + p.min[1]) / 2, p.center[2], p.size[0], p.min[1] - bottom, p.size[2]);
    }
  }

  // Only the source's catalogue rounding is corrected; original relative layout is retained.
  const scale = [row.w / source.bounds.size[0], row.h / source.bounds.size[1], row.d / source.bounds.size[2]];
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i++) p.positions[i] = (p.positions[i] - (i % 3 === 1 ? source.bounds.min[1] : source.bounds.center[i % 3])) * scale[i % 3];
    const b = bounds(p.positions); p.box = { min: b.min, max: b.max };
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`Air-quality bundle exceeds the 6000-point budget: ${points}`);
  return { materials, textures: [await labelAtlas()], bake: { strength: 0.12 } };
}

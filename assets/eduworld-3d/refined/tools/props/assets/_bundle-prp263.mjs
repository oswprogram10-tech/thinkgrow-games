// Cabinet bundle: retain every original panel, shelf, opening and hardware position.
// Original GLBs encode their individual linear colours in COLOR_0, rather than PBR factors.
import { readFileSync } from 'node:fs';
import { allParts, roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const SMALL = { seg: 1, res: 10, uv: 0.7 };
const SOFT = { seg: 2, res: 10, uv: 0.7 };
const linear = c => c.map(v => v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const rgb = c => `rgb(${c.join(',')})`;
const WHITE = PALETTE.white.map(() => 255); // Neutral recipes multiply, rather than replace, the original colour.

function original(short) {
  const b = readFileSync(`${ORIGINALS}/${short}.glb`), len = b.readUInt32LE(12);
  const j = JSON.parse(b.subarray(20, 20 + len).toString()), binary = b.subarray(28 + len);
  const read = i => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5126: 4 }[a.componentType];
    return Array.from({ length: a.count }, (_, k) => Array.from({ length: width }, (_, c) => {
      const o = (v.byteOffset || 0) + (a.byteOffset || 0) + k * (v.byteStride || width * bytes) + c * bytes;
      if (a.componentType === 5126) return binary.readFloatLE(o);
      return a.componentType === 5121 ? binary.readUInt8(o) / (a.normalized ? 255 : 1) : binary.readUInt16LE(o) / (a.normalized ? 65535 : 1);
    }));
  };
  return j.meshes[0].primitives.map(p => {
    const positions = read(p.attributes.POSITION), colours = read(p.attributes.COLOR_0);
    const factor = j.materials[p.material].pbrMetallicRoughness.baseColorFactor;
    if (positions.length % 36) throw Error(`Unexpected original panel topology: ${short}`);
    return Array.from({ length: positions.length / 36 }, (_, i) => {
      const points = positions.slice(i * 36, i * 36 + 36);
      // Recover intended micrometre coordinates from the source's float32 representation.
      const min = [0, 1, 2].map(k => +Math.min(...points.map(p => p[k])).toFixed(6));
      const max = [0, 1, 2].map(k => +Math.max(...points.map(p => p[k])).toFixed(6));
      return { min, max, centre: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v), colour: colours[i * 36].slice(0, 3).map((v, k) => v * factor[k]) };
    });
  });
}

async function labelAtlas() {
  const labels = [
    ['공용 물품', '꺼낸 뒤 제자리에'], ['문구 · 미술', '함께 써요'], ['종이 · 공책', '차곡차곡'], ['정리해요', '우리 교실'],
    ['01', '이름 __________'], ['02', '이름 __________'], ['03', '이름 __________'], ['04', '이름 __________'],
    ['정리함', '작은 물건'], ['만들기', '미술 도구'], ['책 · 자료', '함께 읽어요'], ['보관함', '소중히 다뤄요'],
  ];
  const paper = rgb(PALETTE.ivory), ink = rgb(PALETTE.navy), border = rgb(PALETTE.sand);
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${paper}"/>`;
  labels.forEach(([a, b], i) => {
    const x = i % 4 * 128, y = Math.floor(i / 4) * 128;
    // Precompensate the square atlas cell for a long, low physical label pocket.
    svg += `<g transform="translate(${x},${y}) scale(0.5,1.454545)"><rect x="6" y="5" width="244" height="78" rx="8" fill="${paper}" stroke="${border}" stroke-width="3"/><path d="M18 48H238" stroke="${border}" stroke-width="2"/><g text-anchor="middle" font-family="Noto Sans CJK KR,WenQuanYi Zen Hei,sans-serif" fill="${ink}"><text x="128" y="37" font-size="${i >= 4 && i <= 7 ? 36 : 28}" font-weight="600">${a}</text><text x="128" y="71" font-size="17">${b}</text></g></g>`;
  });
  // Four shared detail tiles: book spine, page block, fastener, cabinet maker's card.
  svg += `<g transform="translate(0,384)"><rect width="128" height="128" fill="${rgb(PALETTE.ivory)}"/><path d="M8 12H120M8 20H120M8 108H120M8 116H120" stroke="${rgb(PALETTE.brass)}" stroke-width="4"/><text x="64" y="57" text-anchor="middle" font-size="20" font-family="Noto Sans CJK KR,WenQuanYi Zen Hei,sans-serif" fill="${ink}">우리</text><text x="64" y="86" text-anchor="middle" font-size="20" font-family="Noto Sans CJK KR,WenQuanYi Zen Hei,sans-serif" fill="${ink}">이야기</text></g>`;
  svg += `<g transform="translate(128,384)"><rect width="128" height="128" fill="${paper}"/>${Array.from({ length: 19 }, (_, i) => `<path d="M4 ${8 + i * 6}H124" stroke="${border}" stroke-width="1"/>`).join('')}</g>`;
  svg += `<g transform="translate(256,384)"><rect width="128" height="128" fill="${rgb(PALETTE.steel)}"/><circle cx="64" cy="64" r="45" fill="${rgb(PALETTE.warmGrey)}" stroke="${rgb(PALETTE.ivory)}" stroke-width="6"/><path d="M39 64H89M64 39V89" stroke="${rgb(PALETTE.charcoal)}" stroke-width="10" stroke-linecap="round"/></g>`;
  svg += `<g transform="translate(384,384)"><rect x="3" y="3" width="122" height="122" rx="6" fill="${paper}" stroke="${border}" stroke-width="3"/><g fill="${ink}" text-anchor="middle" font-family="Noto Sans CJK KR,WenQuanYi Zen Hei,sans-serif"><text x="64" y="43" font-size="20">교실 가구</text><text x="64" y="72" font-size="14">안전하게 사용해요</text><text x="64" y="100" font-size="12">CARE · 2026</text></g></g></svg>`;
  return drawing(svg, 512, 512);
}

function tile(material, index, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing);
  const col = index % 4, row = Math.floor(index / 4), inset = 2 / 512;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = col / 4 + inset + p.uvs[i] * (0.25 - 2 * inset);
    p.uvs[i + 1] = row / 4 + inset + p.uvs[i + 1] * (0.25 - 2 * inset);
  }
  return p;
}

export default async function make(row) {
  const code = row.short.match(/cabinet-(\d+)/)[1], [panels, details] = original(row.short);
  const materials = [], matMap = new Map();
  const mat = (name, colour, texture) => {
    const key = `${colour.join(',')}/${texture}`;
    if (matMap.has(key)) return matMap.get(key);
    const i = materials.length;
    materials.push({ name, color: [...colour, 1], ...(texture === undefined ? {} : { texture }) });
    matMap.set(key, i); return i;
  };
  const WOOD = mat('Original warm wood · grain', panels[0].colour, 0);
  const IVORY = mat('Original ivory shelf laminate', panels[2].colour, 1);
  const STEEL = mat('Original blue-grey hardware', details[0].colour, 2);
  const DARK = mat('Rubber soles and key slots', linear(PALETTE.charcoal));
  const JOIN = mat('Wood joinery shadow', panels[0].colour.map(v => v * 0.86));
  const LABEL = mat('Shared Korean labels and small printed details', [1, 1, 1], 3);
  const doorStart = code === '004' ? 12 : 10;
  const doors = panels.slice(doorStart);
  const FRONT = mat('Original front colour', doors[0].colour, code === '004' ? 0 : 1);
  const options = { ...SMALL };
  const rb = (m, x, y, z, w, h, d, r = 0.004, soft = false) => roundedBox(m, x, y, z, w, h, d, r, soft ? SOFT : options);
  function verticalGrain(part) {
    for (let i = 0; i < part.uvs.length; i += 2) [part.uvs[i], part.uvs[i + 1]] = [part.uvs[i + 1], part.uvs[i]];
    return part;
  }
  const panel = (m, p, r = 0.006, soft = false) => {
    const part = rb(m, ...p.centre, ...p.size, r, soft);
    if (m === WOOD || code === '004' && m === FRONT) verticalGrain(part);
    return part;
  };
  const screw = (x, y, z, size = 0.009, facing = '+z') => tile(LABEL, 14, x, y, z, size, size, facing);

  panels.forEach((p, i) => {
    if (i >= 6 && i <= 9) {
      const [x, , z] = p.centre, [w, , d] = p.size;
      rb(STEEL, x, 0.045, z, w, 0.07, d, 0.006);
      rb(DARK, x, 0.005, z, w, 0.01, d, 0.003);
    } else if (i === 5) {
      // Recess the back by 2 mm to leave room for fasteners inside the exact catalog envelope.
      const min = [...p.min]; min[2] += 0.002;
      verticalGrain(rb(WOOD, p.centre[0], p.centre[1], (min[2] + p.max[2]) / 2, p.size[0], p.size[1], p.max[2] - min[2], 0.003));
    } else {
      panel(i >= doorStart ? FRONT : i >= 2 && i <= 4 ? IVORY : WOOD, p, i >= doorStart ? 0.007 : 0.005, i < 2 || i >= doorStart);
    }
  });

  function pull(p) {
    const [x, y] = p.centre, [w, h, d] = p.size;
    const z0 = doors.find(q => Math.abs(q.centre[0] - x) <= q.size[0] / 2)?.max[2] ?? doors[0].max[2];
    const front = p.max[2];
    if (h > w) {
      for (const s of [-1, 1]) rb(STEEL, x, y + s * (h / 2 - 0.009), (z0 + front - 0.007) / 2, w, 0.018, front - 0.007 - z0, 0.003);
      rb(STEEL, x, y, front - 0.006, w, h, 0.012, 0.005);
      for (const s of [-1, 1]) screw(x, y + s * (h / 2 - 0.0045), front, 0.006);
    } else {
      for (const s of [-1, 1]) rb(STEEL, x + s * (w / 2 - 0.012), y, (z0 + front - 0.007) / 2, 0.024, h, front - 0.007 - z0, 0.004);
      rb(STEEL, x, y, front - 0.006, w, h, 0.012, 0.005);
      for (const s of [-1, 1]) screw(x + s * (w / 2 - 0.0045), y, front, 0.006);
    }
  }

  function plate(p, index, y, width = 0.14) {
    const x = p.centre[0], z = p.max[2];
    const height = code === '003' ? 0.047 : 0.063;
    rb(STEEL, x, y, z + 0.002, width + 0.008, height, 0.004, 0.003);
    tile(LABEL, index, x, y, z + 0.0041, width, height - 0.008);
  }

  function keylock(x, y, z) {
    cylinder(STEEL, x, y, z + 0.0024, 0.011, 0.0048, { axis: 'z', seg: 8, res: 1 });
    box(DARK, x, y - 0.0005, z + 0.0049, 0.0025, 0.011, 0.0008);
  }

  function hinges(p) {
    for (const y of [p.min[1] + p.size[1] * 0.18, p.max[1] - p.size[1] * 0.18]) {
      const x = p.min[0] + 0.013, z = p.max[2];
      rb(STEEL, x + 0.007, y, z + 0.0015, 0.019, 0.042, 0.003, 0.002);
      cylinder(STEEL, x - 0.005, y, z + 0.004, 0.005, 0.045, { axis: 'y', seg: 6, res: 1 });
      for (const s of [-1, 1]) screw(x + 0.008, y + s * 0.012, z + 0.0031, 0.006);
    }
  }

  if (code === '002') {
    doors.forEach((p, i) => {
      pull(details[i * 4]); hinges(p);
      plate(p, 4 + i, p.max[1] - 0.105, 0.135);
      keylock(details[i * 4].centre[0] - 0.035, p.centre[1], p.max[2]);
      // Keep all nine original louvres at their original locations and in their own hardware colour.
      details.slice(i * 4 + 1, i * 4 + 4).forEach(v => panel(STEEL, v, 0.004));
    });
  } else if (code === '003') {
    details.forEach(pull);
    doors.forEach((p, i) => {
      plate(p, [2, 1, 9, 0][i], p.centre[1], 0.15);
      // Label pocket sits left of the centred original pull.
      const parts = allParts().slice(-2);
      parts.forEach(part => {
        for (let k = 0; k < part.positions.length; k += 3) part.positions[k] -= p.size[0] * 0.29;
        part.box.min[0] -= p.size[0] * 0.29; part.box.max[0] -= p.size[0] * 0.29;
      });
      box(JOIN, 0, p.min[1] - 0.003, p.min[2] + 0.004, p.size[0] - 0.015, 0.003, 0.008);
    });
    keylock(doors[3].max[0] - 0.055, doors[3].centre[1], doors[3].max[2]);
  } else if (code === '006') {
    details.forEach(pull);
    doors.forEach((p, i) => {
      plate(p, i ? 10 : 0, p.max[1] - 0.10, 0.17);
      keylock(details[i].centre[0] + (i ? 0.04 : -0.04), p.centre[1], p.max[2]);
      for (const y of [p.min[1] + 0.012, p.max[1] - 0.012]) {
        rb(STEEL, p.centre[0], y, p.min[2] - 0.004, p.size[0] + 0.015, 0.009, 0.012, 0.003);
      }
    });
  } else {
    details.forEach(pull);
    doors.forEach((p, i) => {
      hinges(p);
      plate(p, code === '004' ? [8, 9, 10][i] : code === '005' ? [0, 1][i] : [0, 1][i], p.max[1] - 0.08, Math.min(0.17, p.size[0] * 0.48));
      keylock(details[i].centre[0] - 0.035, p.centre[1], p.max[2]);
    });
  }

  // Back-board join lines, recessed assembly screws and a small Korean care label.
  const back = panels[5], zBack = -row.d / 2;
  for (const y of [back.min[1] + 0.027, back.max[1] - 0.027]) {
    box(JOIN, 0, y, zBack + 0.0015, back.size[0] - 0.045, 0.0015, 0.001);
    for (const x of [-1, 1]) {
      cylinder(STEEL, x * (back.size[0] / 2 - 0.035), y, zBack + 0.001, 0.004, 0.002, { axis: 'z', seg: 6, res: 1 });
      screw(x * (back.size[0] / 2 - 0.035), y, zBack, 0.006, '-z');
    }
  }
  tile(LABEL, 15, back.max[0] - 0.105, back.min[1] + 0.083, zBack + 0.0002, 0.12, 0.06, '-z');

  // Books are single rounded covers, with printed page edges rather than dense hidden geometry.
  function book(x, floor, z, width, height, depth, colour, flat = false) {
    const m = mat(`Book cover ${colour}`, linear(PALETTE[colour]), 1);
    rb(m, x, floor + height / 2, z, width, height, depth, 0.003);
    if (flat) tile(LABEL, 13, x, floor + height / 2, z + depth / 2 + 0.0001, width - 0.012, height * 0.65);
    else tile(LABEL, 12, x, floor + height * 0.5, z + depth / 2 + 0.0001, width * 0.62, height * 0.72);
  }

  if (code === '004') {
    const topFloor = panels[3].max[1], bottomFloor = panels[2].max[1];
    book(-0.51, topFloor, 0.055, 0.06, 0.29, 0.21, 'sky');
    book(-0.438, topFloor, 0.055, 0.065, 0.34, 0.21, 'blush');
    book(-0.362, topFloor, 0.055, 0.06, 0.31, 0.21, 'sage');
    // A thin folded metal bookend, tucked beneath the last book.
    box(STEEL, -0.3275, topFloor + 0.1, 0.055, 0.009, 0.2, 0.22);
    box(STEEL, -0.362, topFloor + 0.003, 0.055, 0.078, 0.006, 0.22);
    book(0.018, bottomFloor, 0.025, 0.25, 0.045, 0.25, 'peach', true);
    book(0.005, bottomFloor + 0.045, 0.025, 0.23, 0.035, 0.235, 'sky', true);
    const basket = mat('Small woven storage tray', linear(PALETTE.sand), 4);
    const x = 0.4, y = topFloor, z = 0.02, w = 0.285, d = 0.29, h = 0.18, t = 0.012;
    rb(basket, x, y + t / 2, z, w, t, d, 0.004);
    for (const s of [-1, 1]) {
      rb(basket, x + s * (w / 2 - t / 2), y + h / 2, z, t, h, d, 0.004);
      rb(basket, x, y + h / 2, z + s * (d / 2 - t / 2), w - t * 2, h, t, 0.004);
    }
    tile(LABEL, 8, x, y + h * 0.52, z + d / 2 + 0.0001, 0.12, 0.05);
  }

  if (code === '005') {
    const floor = panels[2].max[1], shelf = panels[3].max[1];
    book(-0.04, floor, 0.025, 0.36, 0.045, 0.29, 'peach', true);
    book(-0.02, floor + 0.045, 0.025, 0.32, 0.038, 0.27, 'sage', true);
    book(-0.20, shelf, 0.035, 0.065, 0.28, 0.23, 'sky');
    book(-0.125, shelf, 0.035, 0.065, 0.31, 0.23, 'blush');
    book(-0.050, shelf, 0.035, 0.065, 0.265, 0.23, 'butter');
    const cup = mat('Pencil pot', linear(PALETTE.mint), 1);
    const inside = mat('Pencil pot interior', linear(PALETTE.mint).map(v => v * 0.85), 1);
    cylinder(cup, 0.17, shelf + 0.064, 0.015, 0.057, 0.128, { seg: 12, bevel: 0.004, caps: false, res: 1 });
    const inner = cylinder(inside, 0.17, shelf + 0.07, 0.015, 0.047, 0.116, { seg: 12, caps: false, res: 1 });
    inner.normals = inner.normals.map(v => -v);
    for (let i = 0; i < inner.indices.length; i += 3) [inner.indices[i + 1], inner.indices[i + 2]] = [inner.indices[i + 2], inner.indices[i + 1]];
    // Join the inner wall to the rounded outer lip with a real annular rim.
    const rim = { material: cup, positions: [], normals: [], uvs: [], indices: [], box: { min: [0.117, shelf + 0.1275, -0.038], max: [0.223, shelf + 0.128, 0.068] } };
    for (let i = 0; i <= 12; i++) {
      const angle = i / 12 * Math.PI * 2;
      for (const r of [0.047, 0.053]) {
        const x = Math.cos(angle) * r, z = Math.sin(angle) * r;
        rim.positions.push(0.17 + x, shelf + 0.128, 0.015 + z);
        rim.normals.push(0, 1, 0); rim.uvs.push(x + 0.5, z + 0.5);
      }
      if (i < 12) { const a = i * 2; rim.indices.push(a, a + 3, a + 1, a, a + 2, a + 3); }
    }
    allParts().push(rim);
    cylinder(inside, 0.17, shelf + 0.014, 0.015, 0.047, 0.004, { seg: 12, res: 1 });
    const pencil = mat('Natural wooden pencils', linear(PALETTE.butter), 0);
    function point(material, x, y, z, r, h, endRadius = 0.0001) {
      const p = cylinder(material, x, y + h / 2, z, r, h, { seg: 6, res: 1 });
      for (let i = 0; i < p.positions.length; i += 3) {
        const t = Math.max(0, Math.min(1, (p.positions[i + 1] - y) / h));
        const f = 1 - t + t * endRadius / r;
        p.positions[i] = x + (p.positions[i] - x) * f;
        p.positions[i + 2] = z + (p.positions[i + 2] - z) * f;
        if (Math.abs(p.normals[i + 1]) < 0.5) {
          const slope = (r - endRadius) / h, scale = Math.hypot(1, slope);
          p.normals[i] /= scale; p.normals[i + 1] = slope / scale; p.normals[i + 2] /= scale;
        }
      }
    }
    for (const [dx, dz, h] of [[-0.019, -0.012, 0.23], [0.011, 0.007, 0.20], [0.020, -0.019, 0.215]]) {
      cylinder(pencil, 0.17 + dx, shelf + h / 2, 0.015 + dz, 0.0045, h, { seg: 6, res: 1 });
      point(WOOD, 0.17 + dx, shelf + h, 0.015 + dz, 0.0045, 0.015, 0.0013);
      point(DARK, 0.17 + dx, shelf + h + 0.015, 0.015 + dz, 0.0013, 0.0045);
    }
    tile(LABEL, 10, 0, shelf - 0.026, panels[3].max[2] + 0.0001, 0.17, 0.036);
  }

  const textures = [
    await woodTexture({ base: WHITE, grain: WOODS.oak.grain * 0.6 }, { size: 128, marks: false, seed: 263 }),
    await paintTexture(WHITE, { size: 128, chips: 0.997, under: WHITE.map(v => v * 0.94), seed: 263 }),
    await metalTexture(WHITE, { size: 64, seed: 263 }),
    await labelAtlas(),
  ];
  if (code === '004') textures.push(await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><defs><pattern id="weave" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#fff"/><path d="M0 4H16M4 0V16" stroke="#e3e3e3" stroke-width="2"/><path d="M8 12H16M12 8V16" stroke="#efefef" stroke-width="2"/></pattern></defs><rect width="128" height="128" fill="url(#weave)"/></svg>`, 128, 128));
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds the 6000-point bundle budget`);
  const minimum = [0, 1, 2].map(k => Math.min(...allParts().flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  const maximum = [0, 1, 2].map(k => Math.max(...allParts().flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  const expectedMin = [-row.w / 2, 0, -row.d / 2], expectedMax = [row.w / 2, row.h, row.d / 2];
  if (minimum.some((v, k) => Math.abs(v - expectedMin[k]) > 1e-6) || maximum.some((v, k) => Math.abs(v - expectedMax[k]) > 1e-6)) {
    throw Error(`${row.short}: catalog envelope mismatch ${JSON.stringify({ minimum, maximum })}`);
  }
  console.log(`  bundle-prp263: ${points} points, ${textures.length} textures; original part colours retained`);
  return { materials, textures, bake: { strength: 0.08 } };
}

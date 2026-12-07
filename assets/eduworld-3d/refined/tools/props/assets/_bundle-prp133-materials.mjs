import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { PALETTE, WOODS, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

export const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export const M = { TOP: 0, FRAME: 1, WOOD: 2, METAL: 3, PRINT: 4, RUBBER: 5, NAVY: 6,
  PEACH: 7, SKY: 8, CREAM: 9, BUTTER: 10, BRASS: 11, IVORY: 12, SAGE: 13 };
export const RECTS = {
  bench: [0, 0, 256, 64], lab: [256, 0, 256, 64], tools: [0, 64, 256, 64], parts: [256, 64, 256, 64],
  bottles: [0, 128, 256, 64], records: [256, 128, 256, 64], book: [0, 192, 256, 64],
  warning: [256, 192, 256, 64], n1: [0, 256, 128, 64], n2: [128, 256, 128, 64],
  n3: [256, 256, 128, 64], serial: [384, 256, 128, 64], ruler: [0, 320, 256, 64],
  panel: [256, 320, 256, 128], plan: [0, 384, 256, 128], gauge: [256, 448, 51, 64],
};
const linear = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const srgb = v => (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055) * 255;
const rgba = c => [...c.map(v => linear(v / 255)), 1];

function accessor(json, bin, id) {
  const a = json.accessors[id], bv = json.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const method = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  const offset = (bv.byteOffset || 0) + (a.byteOffset || 0);
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
    const v = bin[method](offset + i * (bv.byteStride || bytes * width) + k * bytes);
    return a.normalized ? v / ({ 5121: 255, 5123: 65535 }[a.componentType] || 1) : v;
  }));
}

// Read THIS asset, including its vertex colours: the source's material factors alone are white.
export function sourceOf(row) {
  const bytes = readFileSync(`${ROOT}/refine/orig-bld/${row.short}.glb`);
  const length = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + length));
  const bin = bytes.subarray(28 + length), groups = [];
  for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
    const positions = accessor(json, bin, primitive.attributes.POSITION);
    const colors = accessor(json, bin, primitive.attributes.COLOR_0);
    const factor = json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
    let start = 0;
    while (start < positions.length) {
      let end = start + 1;
      while (end < positions.length && colors[end].every((v, k) => Math.abs(v - colors[start][k]) < 1e-6)) end++;
      const c = colors[start].slice(0, 3).map((v, k) => v * factor[k]);
      const p = positions.slice(start, end), min = [0, 1, 2].map(k => Math.min(...p.map(v => v[k])));
      const max = [0, 1, 2].map(k => Math.max(...p.map(v => v[k])));
      groups.push({ color: c, rgb: c.map(srgb), positions: p, min, max });
      start = end;
    }
  }
  const top = groups.find(g => Math.abs(g.max[1] - row.h) < .00001);
  const frame = groups.find(g => Math.abs(g.min[1]) < .00001);
  const shelf = groups.find(g => g !== top && g !== frame);
  if (!top || !frame || !shelf || frame.positions.length % 36) throw Error(`Unexpected original geometry: ${row.short}`);
  const members = [];
  for (let i = 0; i < frame.positions.length; i += 36) {
    const p = frame.positions.slice(i, i + 36);
    const min = [0, 1, 2].map(k => Math.min(...p.map(v => v[k])));
    const max = [0, 1, 2].map(k => Math.max(...p.map(v => v[k])));
    members.push({ min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) });
  }
  return { top, frame, shelf, members };
}

async function printAtlas() {
  const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const cream = hex(PALETTE.ivory), ink = hex(PALETTE.navy), accent = hex(PALETTE.teal);
  const text = (x, y, str, size = 23, color = ink) => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${color}" text-anchor="middle">${str}</text>`;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${cream}"/>`;
  const label = (key, title, subtitle) => {
    const [x, y, w, h] = RECTS[key];
    svg += `<rect x="${x + 3}" y="${y + 3}" width="${w - 6}" height="${h - 6}" rx="8" fill="${cream}" stroke="${accent}" stroke-width="2"/>`;
    svg += text(x + w / 2, y + 28, title, 23) + text(x + w / 2, y + 49, subtitle, 12);
  };
  label('bench', '조립 작업대', '천천히 · 꼼꼼히');
  label('lab', '중앙 실험대', '함께 관찰해요');
  label('tools', '공구 · 제자리', 'TOOLS  /  RETURN AFTER USE');
  label('parts', '조립 부품', '작은 부품을 모아요');
  label('bottles', '관찰 도구', '깨끗하게 정리해요');
  label('records', '실험 기록', '관찰 · 생각 · 발견');
  label('book', '만들기 노트', 'DESIGN  /  BUILD  /  TRY');
  label('warning', '사용 후 정리해요', '우리 함께 쓰는 작업대');
  for (const n of [1, 2, 3]) {
    const [x, y, w, h] = RECTS['n' + n];
    svg += `<rect x="${x + 3}" y="${y + 3}" width="${w - 6}" height="${h - 6}" rx="10" fill="${ink}"/>`;
    svg += text(x + w / 2, y + 43, '0' + n, 36, cream);
  }
  svg += text(448, 282, 'TG · 133', 18) + text(448, 303, '검사 완료', 13);
  svg += `<path d="M8 345H248" stroke="${ink}" stroke-width="2"/>`;
  for (let i = 0; i <= 20; i++) {
    const x = 8 + 12 * i, major = i % 5 === 0;
    svg += `<path d="M${x} 345v${major ? 15 : 8}" stroke="${ink}" stroke-width="1.5"/>`;
    if (major) svg += text(x, 376, String(i), 13);
  }
  svg += `<rect x="263" y="328" width="242" height="112" rx="10" fill="none" stroke="${accent}" stroke-width="2"/>`;
  svg += text(384, 361, '공구는 제자리에', 23) + text(384, 390, '함께 쓰는 공간', 20) + text(384, 420, '정리하면 더 즐거워요', 15);
  svg += `<rect x="5" y="389" width="246" height="118" rx="3" fill="${cream}" stroke="${accent}" stroke-width="2"/>`;
  for (let i = 1; i < 12; i++) svg += `<path d="M${8 + i * 20} 394v106 M10 ${394 + i * 9}h236" stroke="${accent}" opacity=".2"/>`;
  svg += `<g fill="none" stroke="${ink}" stroke-width="3"><path d="M30 470h165v-36H30zM48 470v24m129-24v24M64 434l22-27h84l22 27M106 409v61"/><path d="M211 411l13 13m-13 0l13-13"/></g>`;
  svg += text(121, 502, '조립 순서  1 → 2 → 3', 13);
  for (let i = 0; i < 5; i++) {
    const x = 276 + i * 43;
    svg += `<path d="M${x} 457v38m0-9h19m-19-10h12m-12-10h19" stroke="${ink}" stroke-width="2"/>`;
    svg += text(x + 29, 489, String(100 - i * 20), 10);
  }
  return drawing(svg + '</svg>', 512, 512);
}

export async function materialsOf(source) {
  const solid = (name, color) => ({ name, color: rgba(color) });
  const laminate = await paintTexture(source.top.rgb, { seed: 133, size: 128, chips: 1 });
  // Keep the original ivory: reduce coarse paint mottling to a quiet laminate grain.
  laminate.data = await sharp(laminate.data).linear([.22, .22, .22], source.top.rgb.map(v => v * .78)).jpeg({ quality: 88 }).toBuffer();
  return {
    materials: [
      { name: 'Original ivory laminate', texture: 0 }, { name: 'Original blue-grey powder coat', texture: 1 },
      { name: 'Original warm tan oak shelf', texture: 2 }, { name: 'Brushed steel fittings', texture: 3 },
      { name: 'Shared Korean labels and technical marks', texture: 4 }, solid('Rubber feet and grips', PALETTE.charcoal),
      solid('Navy small tool grips', PALETTE.navy), solid('Peach small tool grips', PALETTE.peach),
      solid('Opaque blue laboratory glass', PALETTE.sky), solid('Cream storage cases', PALETTE.cream),
      solid('Butter sorting pieces', PALETTE.butter), solid('Brass hardware', PALETTE.brass),
      solid('Ivory paper and stoppers', PALETTE.ivory), solid('Sage sorting pieces', PALETTE.sage),
    ],
    textures: [
      laminate,
      await paintTexture(source.frame.rgb, { seed: 134, size: 128, chips: 1 }),
      await woodTexture({ base: source.shelf.rgb, grain: WOODS.oak.grain }, { seed: 133, size: 256, marks: true }),
      await metalTexture(PALETTE.steel, { seed: 133, size: 128 }), await printAtlas(),
    ],
  };
}

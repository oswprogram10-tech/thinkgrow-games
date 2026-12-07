import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, paintTexture, metalTexture, drawing } from '../../style.mjs';

export const M = { body: 0, frame: 1, rubber: 2, ivory: 3, dark: 4, print: 5, bolt: 6 };
export const soft = (m, x, y, z, w, h, d, radius = 0.009, seg = 1) =>
  roundedBox(m, x, y, z, w, h, d, radius, { seg, res: 9, uv: 0.4 });
export const small = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.4 });
export const cyl = (m, x, y, z, r, length, axis = 'y', seg = 8, bevel = 0) =>
  cylinder(m, x, y, z, r, length, { axis, seg, bevel, res: 9, uv: 0.3 });
export function rod(m, a, b, radius = 0.019, seg = 8) {
  const d = b.map((v, k) => v - a[k]);
  const part = cyl(m, 0, 0, 0, radius, Math.hypot(...d), 'y', seg);
  transform(part, {
    rotX: Math.atan2(d[2], d[1]) * 180 / Math.PI,
    rotZ: -Math.atan2(d[0], Math.hypot(d[1], d[2])) * 180 / Math.PI,
    move: a.map((v, k) => (v + b[k]) / 2),
  });
  return part;
}
export function bounds(part) {
  part.box = {
    min: [0, 1, 2].map((k) => Math.min(...part.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map((k) => Math.max(...part.positions.filter((_, i) => i % 3 === k))),
  };
}
// One shared opaque print atlas; body colour is never painted over with a sibling's colour.
const regions = {
  hand: [0, 0, 256, 96], fork: [256, 0, 256, 96],
  caution: [0, 96, 256, 32], grip: [256, 96, 256, 32],
  vent: [0, 128, 256, 96], dash: [256, 128, 256, 96],
  hub: [0, 256, 128, 128], step: [128, 256, 128, 128],
  lamp: [256, 256, 128, 64], light: [384, 256, 128, 64],
  service: [256, 320, 256, 64], chain: [0, 384, 64, 128],
};
export function sticker(name, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, uw, vh] = regions[name];
  p.uvs = p.uvs.map((t, i) => (i % 2 ? v + 1 + t * (vh - 2) : u + 1 + t * (uw - 2)) / 512);
  return p;
}
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
async function atlas(look) {
  const ivory = hex(look.rgb.ivory), steel = hex(look.rgb.frame), dark = hex(look.rgb.dark);
  const rubber = hex(look.rgb.rubber), butter = hex(PALETTE.butter), peach = hex(PALETTE.clay);
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${dark}"/>`;
  for (const [x, title, sub] of [[0, '안전 운반', 'HC · 천천히 이동'], [256, '안전 운반', 'FL · 안전 거리']]) {
    svg += `<rect x="${x + 3}" y="3" width="250" height="90" rx="9" fill="${ivory}" stroke="${dark}" stroke-width="3"/><text x="${x + 128}" y="43" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="33" text-anchor="middle" fill="${dark}">${title}</text><text x="${x + 128}" y="75" font-family="WenQuanYi Zen Hei" font-size="21" text-anchor="middle" fill="${dark}">${sub}</text>`;
  }
  svg += `<rect x="0" y="96" width="256" height="32" fill="${butter}"/>`;
  for (let i = -1; i < 11; i++) svg += `<path d="M${i * 30} 128 l22 -32 h14 l-22 32z" fill="${dark}"/>`;
  svg += `<rect x="256" y="96" width="256" height="32" fill="${rubber}"/>`;
  for (let x = 262; x < 510; x += 12) svg += `<path d="M${x} 100v24" stroke="${dark}" stroke-width="3"/>`;
  svg += `<rect x="0" y="128" width="256" height="96" rx="8" fill="${dark}" stroke="${steel}" stroke-width="4"/>`;
  for (let y = 141; y < 218; y += 15) svg += `<path d="M15 ${y}h226" stroke="${rubber}" stroke-width="6"/><path d="M15 ${y + 4}h226" stroke="${steel}" stroke-width="2"/>`;
  svg += `<rect x="256" y="128" width="256" height="96" fill="${dark}"/><rect x="270" y="142" width="99" height="65" rx="6" fill="${ivory}"/><path d="M282 185a37 37 0 0 1 74 0" fill="none" stroke="${steel}" stroke-width="10"/><path d="M319 185l22 -23" stroke="${dark}" stroke-width="4"/><circle cx="398" cy="159" r="10" fill="${butter}"/><circle cx="435" cy="159" r="10" fill="${peach}"/><text x="430" y="203" font-family="WenQuanYi Zen Hei" font-size="20" text-anchor="middle" fill="${ivory}">작동 · 정지</text>`;
  svg += `<rect x="0" y="256" width="128" height="128" fill="${ivory}"/><circle cx="64" cy="320" r="57" fill="none" stroke="${steel}" stroke-width="4"/><circle cx="64" cy="320" r="40" fill="none" stroke="${dark}" stroke-width="2"/>`;
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5;
    svg += `<circle cx="${64 + Math.cos(a) * 37}" cy="${320 + Math.sin(a) * 37}" r="5" fill="${dark}"/><path d="M${61 + Math.cos(a) * 37} ${320 + Math.sin(a) * 37}h6" stroke="${steel}" stroke-width="2"/>`;
  }
  svg += `<rect x="128" y="256" width="128" height="128" fill="${rubber}"/>`;
  for (let y = 264; y < 384; y += 15) for (let x = 134; x < 256; x += 22) svg += `<path d="M${x} ${y}l6 -5m0 5l6 -5" stroke="${steel}" stroke-width="2"/>`;
  svg += `<rect x="256" y="256" width="128" height="64" rx="9" fill="${dark}"/><rect x="263" y="263" width="73" height="50" rx="7" fill="${peach}"/><rect x="340" y="263" width="37" height="50" rx="6" fill="${butter}"/><rect x="384" y="256" width="128" height="64" rx="9" fill="${steel}"/><rect x="392" y="264" width="112" height="48" rx="9" fill="${ivory}"/>`;
  for (let x = 405; x < 500; x += 13) svg += `<path d="M${x} 270v36" stroke="${steel}" stroke-width="2"/>`;
  svg += `<rect x="256" y="320" width="256" height="64" rx="6" fill="${ivory}"/><text x="384" y="346" font-family="WenQuanYi Zen Hei" font-size="21" text-anchor="middle" fill="${dark}">시설 운반 장비</text><text x="384" y="372" font-family="WenQuanYi Zen Hei" font-size="18" text-anchor="middle" fill="${dark}">점검 완료 ✓</text>`;
  for (let y = 389; y < 510; y += 14) svg += `<rect x="12" y="${y}" width="40" height="21" rx="7" fill="none" stroke="${steel}" stroke-width="5"/>`;
  return drawing(svg + '</svg>', 512, 512);
}
export async function finish(row, look) {
  const parts = allParts();
  const min = [0, 1, 2].map((k) => Math.min(...parts.map((p) => Math.min(...p.positions.filter((_, i) => i % 3 === k)))));
  const max = [0, 1, 2].map((k) => Math.max(...parts.map((p) => Math.max(...p.positions.filter((_, i) => i % 3 === k)))));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  // Only tiny edge/cap adjustments; exact catalog bounds include every decal.
  if (scale.some((v) => Math.abs(v - 1) > 0.03)) throw new Error(`Unexpected source layout scale ${scale}`);
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - min[k]) * scale[k] - (k === 1 ? 0 : [row.w, row.h, row.d][k] / 2);
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), length = Math.hypot(...n) || 1;
      n.forEach((v, k) => { p.normals[i + k] = v / length; });
    }
    bounds(p);
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds 6000`);
  const textures = [
    await paintTexture(look.rgb.body, { size: 128, seed: 160, chips: 1 }),
    await metalTexture(look.rgb.frame, { size: 128, seed: 161 }),
    await paintTexture(look.rgb.rubber, { size: 128, seed: 162, chips: 1 }),
    await metalTexture(look.rgb.ivory, { size: 128, seed: 163 }),
    await paintTexture(look.rgb.dark, { size: 128, seed: 164, chips: 1 }),
    await atlas(look),
  ];
  return {
    materials: [
      { name: 'Original variant body paint', texture: 0 },
      { name: 'Original brushed frame steel', texture: 1 },
      { name: 'Original blue charcoal tyres and grips', texture: 2 },
      { name: 'Original warm ivory wheel rims', texture: 3 },
      { name: 'Original dark fittings and seat', texture: 4 },
      { name: 'Shared Korean equipment detail atlas', texture: 5 },
      { name: 'Fastener steel', color: [...look.linear.frame, 1] },
    ], textures,
    bake: { strength: 0.24, far: 0.20, rays: 32 },
  };
}
export function wheel(sign, x, y, z, radius, halfWidth, rimRadius, extent, spokes = 5) {
  const tire = cyl(M.rubber, sign * x, y, z, radius, halfWidth * 2, 'x', 16, 0.010);
  // The original tyres have a subtly flattened vertical profile.
  for (let i = 1; i < tire.positions.length; i += 3) tire.positions[i] = y + (tire.positions[i] - y) * y / radius;
  bounds(tire);
  // Fine angled grooves follow the tyre surface rather than floating as square blocks.
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i < 12; i++) {
    const angle = (i + 0.5) * 2 * Math.PI / 12, start = positions.length / 3;
    for (const [side, edge] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const a = angle + side * 0.023 + edge * 0.009;
      const step = Math.PI * 2 / 16;
      const facet = Math.cos(step / 2) / Math.cos(((a % step) + step) % step - step / 2);
      positions.push(sign * x + side * halfWidth * 0.77, y + Math.cos(a) * (y * facet + 0.0002), z + Math.sin(a) * (radius * facet + 0.0002));
      const n = [0, Math.cos(a) / (y / radius), Math.sin(a)], len = Math.hypot(...n);
      normals.push(...n.map((v) => v / len)); uvs.push(0.3 + side * 0.04, 0.5 + edge * 0.04);
    }
    indices.push(start, start + 2, start + 1, start, start + 3, start + 2);
  }
  const tread = { material: M.dark, positions, normals, uvs, indices, decal: true };
  bounds(tread); allParts().push(tread);
  const outer = x + halfWidth;
  cyl(M.ivory, sign * (outer + 0.008), y, z, rimRadius, 0.018, 'x', 16);
  sticker('hub', sign * (outer + 0.0171), y, z, rimRadius * 1.96, rimRadius * 1.96, sign > 0 ? '+x' : '-x');
  cyl(M.frame, sign * (extent - 0.011), y, z, rimRadius * 0.31, 0.022, 'x', 8);
  // Keep the original's visibly different wheel spoke counts for each variant.
  for (let i = 0; i < spokes; i++) {
    const a = i * Math.PI * 2 / spokes;
    const p = small(M.dark, sign * (outer + 0.0175), y + Math.cos(a) * rimRadius * 0.39, z + Math.sin(a) * rimRadius * 0.39, 0.004, rimRadius * 0.64, 0.012);
    transform(p, { rotX: a * 180 / Math.PI, about: [sign * (outer + 0.0175), y + Math.cos(a) * rimRadius * 0.39, z + Math.sin(a) * rimRadius * 0.39] });
  }
}
export function torus(m, x, y, z, radius, tube, tilt = 0) {
  const positions = [], normals = [], uvs = [], indices = [], n = 16, q = 4;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= q; j++) {
    const a = i * 2 * Math.PI / n, b = j * 2 * Math.PI / q;
    positions.push((radius + tube * Math.cos(b)) * Math.cos(a), tube * Math.sin(b), (radius + tube * Math.cos(b)) * Math.sin(a));
    normals.push(Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)); uvs.push(i / n, j / q);
    if (i < n && j < q) { const k = i * (q + 1) + j; indices.push(k, k + 1, k + q + 2, k, k + q + 2, k + q + 1); }
  }
  const p = { material: m, positions, normals, uvs, indices }; bounds(p); allParts().push(p);
  transform(p, { rotX: tilt, move: [x, y, z] }); return p;
}

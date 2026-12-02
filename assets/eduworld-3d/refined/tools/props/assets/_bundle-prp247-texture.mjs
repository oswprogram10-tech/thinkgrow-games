import { texture } from '../../kit.mjs';

const SIZE = 512, TILE = 170, MARGIN = 2;
const linearToSrgb = (value) => value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;

function projection(point, axis) {
  return axis === 0 ? [point[2], point[1]] : axis === 1 ? [point[0], point[2]] : [point[0], point[1]];
}

function pixelPoint(point, axis, component) {
  const [u, v] = projection(point, axis), uAxis = axis === 0 ? 2 : 0, vAxis = axis === 1 ? 2 : 1;
  const span = TILE - 2 * MARGIN - 1;
  return [MARGIN + (u - component.box.min[uAxis]) / component.box.size[uAxis] * span,
    MARGIN + (v - component.box.min[vAxis]) / component.box.size[vAxis] * span];
}

function tileFor(axis, direction) {
  return axis * 2 + (direction > 0 ? 0 : 1);
}

/** Bake source vertex colours into six local projections while keeping the
 * refined body as one smooth mesh. This preserves the cattle's coat patches. */
export async function coatAtlas(component) {
  const data = Buffer.alloc(SIZE * SIZE * 3), base = component.palette[0].map((v) => Math.round(linearToSrgb(v) * 255));
  for (let i = 0; i < SIZE * SIZE; i++) data.set(base, i * 3);
  const positions = Array.from({ length: component.positions.length / 3 }, (_, i) => component.positions.slice(i * 3, i * 3 + 3));
  const write = (x, y, color) => {
    if (x < 0 || y < 0 || x >= TILE || y >= TILE) return;
    const at = (y * SIZE + x) * 3;
    data[at] = Math.max(0, Math.min(255, Math.round(linearToSrgb(color[0]) * 255)));
    data[at + 1] = Math.max(0, Math.min(255, Math.round(linearToSrgb(color[1]) * 255)));
    data[at + 2] = Math.max(0, Math.min(255, Math.round(linearToSrgb(color[2]) * 255)));
  };

  for (let i = 0; i < component.indices.length; i += 3) {
    const ids = component.indices.slice(i, i + 3), [a, b, c] = ids.map((id) => positions[id]);
    const e1 = b.map((v, k) => v - a[k]), e2 = c.map((v, k) => v - a[k]);
    const normal = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const axis = normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs))), tile = tileFor(axis, normal[axis]);
    const col = tile % 3, row = Math.floor(tile / 3), offsetX = col * TILE, offsetY = row * TILE;
    const q = ids.map((id) => pixelPoint(positions[id], axis, component).map((v) => Math.round(v)));
    const minX = Math.max(0, Math.floor(Math.min(...q.map((p) => p[0])))), maxX = Math.min(TILE - 1, Math.ceil(Math.max(...q.map((p) => p[0]))));
    const minY = Math.max(0, Math.floor(Math.min(...q.map((p) => p[1])))), maxY = Math.min(TILE - 1, Math.ceil(Math.max(...q.map((p) => p[1]))));
    const [[x0, y0], [x1, y1], [x2, y2]] = q;
    const den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
    if (Math.abs(den) < 1e-8) continue;
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      const px = x + 0.5, py = y + 0.5;
      const w0 = ((y1 - y2) * (px - x2) + (x2 - x1) * (py - y2)) / den;
      const w1 = ((y2 - y0) * (px - x2) + (x0 - x2) * (py - y2)) / den, w2 = 1 - w0 - w1;
      if (w0 < -1e-5 || w1 < -1e-5 || w2 < -1e-5) continue;
      const color = [0, 1, 2].map((k) => ids.reduce((sum, id, j) => sum + component.colors[id][k] * [w0, w1, w2][j], 0));
      const xAt = offsetX + x, yAt = offsetY + y, at = (yAt * SIZE + xAt) * 3;
      data[at] = Math.round(color[0] * 255); data[at + 1] = Math.round(color[1] * 255); data[at + 2] = Math.round(color[2] * 255);
    }
  }
  return texture(SIZE, (u, v) => {
    const x = Math.min(SIZE - 1, Math.floor(u * SIZE)), y = Math.min(SIZE - 1, Math.floor(v * SIZE)), at = (y * SIZE + x) * 3;
    return [data[at], data[at + 1], data[at + 2]];
  }, { png: true });
}

export function setCoatAtlasUvs(part, component) {
  for (let i = 0; i < part.positions.length; i += 3) {
    const p = part.positions.slice(i, i + 3), n = part.normals.slice(i, i + 3);
    const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))), tile = tileFor(axis, n[axis]);
    const col = tile % 3, row = Math.floor(tile / 3), [u, v] = pixelPoint(p, axis, component);
    part.uvs[i / 3 * 2] = (col * TILE + u + 0.5) / SIZE;
    part.uvs[i / 3 * 2 + 1] = (row * TILE + v + 0.5) / SIZE;
  }
}

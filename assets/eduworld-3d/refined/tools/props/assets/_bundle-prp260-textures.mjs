import { texture } from '../../kit.mjs';

// Neutral detail maps preserve the source material's exact hue on each body
// region. Scales overlap softly; no shiny metal or fabric/wood on living skin.
export async function makeTextures() {
  const scale = await texture(256, (u, v) => {
    const row = Math.floor(v * 12), x = ((u * 10 + (row % 2) * 0.5) % 1) - 0.5, y = (v * 12) % 1;
    const curve = 0.18 + 0.62 * (1 - Math.pow(Math.abs(x) * 2, 1.7));
    const edge = Math.exp(-Math.pow((y - curve) / 0.05, 2));
    const gleam = Math.exp(-Math.pow((y - curve + 0.08) / 0.12, 2));
    const value = 253 - edge * 26 + gleam * 3 + Math.sin((u * 131 + v * 71) * Math.PI * 2) * 0.7;
    return [value, value, value];
  }, { quality: 90 });
  const hood = await texture(256, (u, v) => {
    const x = (u - 0.5) * 2, y = (v - 0.5) * 2;
    const row = Math.floor(v * 25), sx = ((u * 18 + (row % 2) * 0.5) % 1) - 0.5, sy = (v * 25) % 1;
    const seam = Math.exp(-Math.pow((sy - 0.2 - 0.6 * (1 - Math.abs(sx) * 2)) / 0.07, 2));
    const ribs = Math.pow(0.5 + 0.5 * Math.cos((Math.atan2(Math.abs(x), (y + 1.15) * 0.6)) * 49), 14);
    const value = 254 - seam * 14 - ribs * 11 * Math.min(1, Math.abs(x) * 3);
    return [value, value, value];
  }, { quality: 92 });
  const head = await texture(256, (u, v) => {
    const cols = 5, rows = 4, row = Math.floor(v * rows), col = Math.floor(u * cols);
    let nearest = Infinity, second = Infinity;
    for (let r = row - 1; r <= row + 1; r++) for (let c = col - 1; c <= col + 1; c++) {
      const x = c + 0.5 + ((r % 2 + 2) % 2) * 0.5 + Math.sin(r * 13 + c * 7) * 0.08, y = r + 0.5 + Math.cos(r * 7 + c * 11) * 0.08;
      const distance = Math.pow(u * cols - x, 2) + Math.pow(v * rows - y, 2);
      if (distance < nearest) { second = nearest; nearest = distance; } else second = Math.min(second, distance);
    }
    const seam = Math.exp(-Math.pow((second - nearest) / 0.047, 2));
    const value = 254 - seam * 24 - nearest * 1.3;
    return [value, value, value];
  }, { quality: 92 });
  return [scale, hood, head];
}

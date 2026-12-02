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
    const cols = 5, rows = 5, row = Math.floor(v * rows), x = ((u * cols + (row % 2) * 0.5) % 1) - 0.5, y = (v * rows) % 1;
    const border = Math.abs(x) > 0.478 || y < 0.035 || y > 0.965;
    const value = border ? 240 : 253 + Math.sin(x * Math.PI * 2) * Math.sin(y * Math.PI) * 1.2;
    return [value, value, value];
  }, { quality: 92 });
  return [scale, hood, head];
}

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { ORIGINALS } from './_bundle-prp141-materials.mjs';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = `${scratch}/refine`, output = `${scratch}/oc/runs/prp141/cmp.png`, root = new URL('../../../', import.meta.url);
const entries = Object.entries(ORIGINALS), args = [output];
for (const [short, look] of entries) {
  const label = `${look.van ? '미니밴' : '세단'} ${short.match(/-(\d{3})-v1$/)[1]}`;
  args.push(`${label} 원본@6.2@0.61=orig-bld/${short}.glb`, `${label} 개선@6.2@0.61=${fileURLToPath(new URL(`ew3d-${short}.glb`, root))}`);
}
// One renderer at a time, using the supplied game's loader, light and cameras.
const env = { ...process.env }; delete env.VIEWS;
execFileSync(process.execPath, ['ev.cjs', ...args], { cwd: viewer, env, stdio: 'inherit', timeout: 120000 });
const raw = readFileSync(output), cells = [], tileW = 310, tileH = 338;
for (let i = 0; i < entries.length; i++) {
  const [short, look] = entries[i], number = short.match(/-(\d{3})-v1$/)[1];
  for (let col = 0; col < 4; col++) {
    const view = col < 2 ? 0 : 1, refined = col % 2;
    const buffer = await sharp(raw).extract({ left: view * 480 + 85, top: (i * 2 + refined) * 380 + 20, width: tileW, height: 310 }).png().toBuffer();
    cells.push({ input: buffer, left: col * tileW, top: i * tileH });
    const label = `${look.van ? '미니밴' : '세단'} ${number} ${refined ? '개선' : '원본'} · ${view ? '−z' : '+z'}`;
    cells.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="310" height="28"><rect width="310" height="28" fill="#e6e5d9"/><text x="155" y="19" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="#343e45">${label}</text></svg>`), left: col * tileW, top: i * tileH + 310 });
  }
}
writeFileSync(output, await sharp({ create: { width: tileW * 4, height: tileH * entries.length, channels: 3, background: '#e6e5d9' } }).composite(cells).png().toBuffer());
console.log(output);

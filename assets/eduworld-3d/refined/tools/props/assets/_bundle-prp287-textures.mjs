import { PALETTE, paintTexture, drawing } from '../../style.mjs';

export const PHASES = ['삭', '초승달', '상현달', '차는달', '보름달', '기우는달', '하현달', '그믐달'];
const DAYS = ['1일', '4일', '7일', '11일', '15일', '19일', '22일', '26일'];
const srgb = (v) => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));
export const ink = (c) => '#' + c.map((v) => srgb(v).toString(16).padStart(2, '0')).join('');
const paletteInk = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const text = (x, y, content, size, color, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${color}" ${extra}>${content}</text>`;
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;

export async function commonTextures() {
  let craters = '<rect width="256" height="256" fill="white"/>';
  for (let i = 0; i < 42; i++) {
    const x = (i * 73 + 19) % 256, y = (i * 97 + 31) % 256, r = 2 + (i * 7 % 12);
    craters += `<circle cx="${x}" cy="${y}" r="${r}" fill="#f0f0f0" stroke="#e5e5e5" stroke-width="0.9"/><path d="M${x - r * 0.66},${y + r * 0.35}q${r * 0.6},${r * 0.6} ${r * 1.3},0" fill="none" stroke="#fafafa" stroke-width="1.5"/>`;
  }
  let grid = '<rect width="256" height="128" fill="white"/>';
  for (let x = 0; x <= 256; x += 256 / 12) grid += `<path d="M${x},0v128" stroke="#ededed" stroke-width="0.65"/>`;
  for (let y = 128 / 6; y < 128; y += 128 / 6) grid += `<path d="M0,${y}h256" stroke="${Math.abs(y - 64) < 1 ? '#dfdfdf' : '#eeeeee'}" stroke-width="0.7"/>`;
  const paper = paletteInk(PALETTE.ivory), navy = paletteInk(PALETTE.navy), brass = paletteInk(PALETTE.brass);
  const labels = ['달의 위상', '천천히 돌려요', '지구 · EARTH', '태양 · SUN', '관찰 · 비교 · 기록', '과학 교구 08', '축 고정 확인', '손으로 살살 돌려요'];
  let atlas = `<rect width="512" height="256" fill="${paper}"/>`;
  labels.forEach((label, i) => {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 64;
    atlas += `<rect x="${x + 4}" y="${y + 4}" width="248" height="56" rx="8" fill="none" stroke="${brass}" stroke-width="2"/>` + text(x + 128, y + 41, label, label.length > 10 ? 20 : 25, navy);
  });
  return [
    await paintTexture([255, 255, 255], { seed: 287, size: 128, chips: 1 }),
    await drawing(svg(256, 256, craters), 256, 256),
    await drawing(svg(256, 128, grid), 256, 128),
    await drawing(svg(512, 256, atlas), 512, 256),
  ];
}

export async function boardPrinting(panel, moons, earth, blue, ivory) {
  const side = 512, X = (x) => (x - panel.min[0]) / panel.size[0] * side, Y = (y) => (panel.max[1] - y) / panel.size[1] * side;
  const bg = ink(blue), fg = ink(ivory);
  let body = `<rect width="512" height="512" fill="${bg}"/><rect x="9" y="9" width="494" height="494" rx="12" fill="none" stroke="${fg}" stroke-opacity="0.22" stroke-width="1.2"/>`;
  body += text(256, 31, '달의 위상', 23, fg) + text(256, 48, '매일 달라지는 달의 모습', 9, fg, 'opacity="0.8"');
  const cx = X(earth.center[0]), cy = Y(earth.center[1]), radius = Math.abs(Y(moons[0].center[1]) - cy);
  for (let i = 0; i < 40; i++) {
    const a = i * Math.PI * 2 / 40;
    body += `<path d="M${cx + Math.sin(a) * (radius + 8)},${cy - Math.cos(a) * (radius + 8)}l${Math.sin(a) * 3},${-Math.cos(a) * 3}" stroke="${fg}" stroke-opacity="0.33" stroke-width="0.8"/>`;
  }
  moons.forEach((p, i) => {
    const dx = p.center[0] - earth.center[0], dy = p.center[1] - earth.center[1], l = Math.hypot(dx, dy);
    const x = X(p.center[0] + dx / l * 0.104), y = Y(p.center[1] + dy / l * 0.104);
    // The top phase uses a side callout so its heading has clear space above the sphere.
    const xx = i === 0 ? x + 45 : x, yy = i === 0 ? y + 22 : y;
    body += text(xx, yy - 2, PHASES[i], 12.5, fg) + text(xx, yy + 11, DAYS[i], 8.5, fg, 'opacity="0.85"');
    const nx = X(p.center[0] - dx / l * 0.078), ny = Y(p.center[1] - dy / l * 0.078);
    body += `<circle cx="${nx}" cy="${ny}" r="6.5" fill="none" stroke="${fg}" stroke-opacity="0.55" stroke-width="0.8"/>` + text(nx, ny + 3, String(i + 1), 8, fg);
  });
  body += text(256, 492, '관찰하고 · 돌리고 · 비교해요', 12, fg);
  body += `<path d="M348,113q20,8 29,25l-1,-10m1,10l-10,-3" fill="none" stroke="${fg}" stroke-width="1.4" opacity="0.65"/>`;
  return drawing(svg(512, 512, body), 512, 512);
}

export async function tablePrinting(panel, moons, ivory, navy, orbital) {
  const width = 512, height = orbital ? 408 : 240;
  const X = (x) => (x - panel.min[0]) / panel.size[0] * width, Y = (z) => (z - panel.min[2]) / panel.size[2] * height;
  const bg = ink(ivory), fg = ink(navy);
  let body = `<rect width="${width}" height="${height}" fill="${bg}"/><rect x="5" y="5" width="${width - 10}" height="${height - 10}" rx="9" fill="none" stroke="${fg}" stroke-opacity="0.2" stroke-width="1"/>`;
  if (orbital) {
    const radius = moons[0].center[0], rx = radius / panel.size[0] * width, ry = radius / panel.size[2] * height;
    body += `<ellipse cx="256" cy="204" rx="${rx}" ry="${ry}" fill="none" stroke="${fg}" stroke-opacity="0.22" stroke-width="1.5" stroke-dasharray="3 5"/>`;
    body += text(143, 375, '달 · 지구 · 태양', 17, fg) + text(143, 393, '한 바퀴, 약 29.5일', 10, fg);
    body += `<path d="M354,376h91l-7,-4m7,4l-7,4" fill="none" stroke="${fg}" stroke-opacity="0.5" stroke-width="1.2"/>` + text(399, 393, '천천히 돌려요', 10, fg);
    body += text(X(-0.4356), Y(-0.268), '태양', 10, fg) + text(X(0.09), Y(0.07), '지구', 10, fg);
  } else {
    body += text(256, 35, '달의 위상 관찰', 24, fg) + text(256, 56, '하루하루 달의 모양을 비교해요', 12, fg);
    body += `<path d="M58,83H454l-8,-4m8,4l-8,4" fill="none" stroke="${fg}" stroke-width="1.2" opacity="0.45"/>`;
  }
  moons.forEach((p, i) => {
    const x = X(p.center[0]), y = Y(p.center[2]);
    body += `<circle cx="${x}" cy="${y}" r="8" fill="none" stroke="${fg}" stroke-opacity="0.3" stroke-width="1"/><circle cx="${x}" cy="${y}" r="2" fill="${fg}" opacity="0.35"/>`;
    if (orbital) {
      const length = Math.hypot(p.center[0], p.center[2]);
      const xx = X(p.center[0] * (1 + 0.076 / length)), yy = Y(p.center[2] * (1 + 0.076 / length));
      body += text(xx, yy - 1, PHASES[i], 10, fg) + text(xx, yy + 11, DAYS[i], 7, fg, 'opacity="0.7"');
    } else {
      body += text(x, Y(0.091), DAYS[i], 12, fg) + text(x, Y(0.135), String(i + 1).padStart(2, '0'), 8, fg, 'opacity="0.7"');
    }
  });
  return drawing(svg(width, height, body), width, height);
}

export async function railPrinting(navy, ivory) {
  let body = `<rect width="1060" height="60" fill="${ink(navy)}"/>`;
  PHASES.forEach((phase, i) => {
    const x = (i + 0.5) * 1060 / 8;
    body += text(x, 39, phase, 30, ink(ivory));
    if (i) body += `<path d="M${i * 1060 / 8},15v30" stroke="${ink(ivory)}" stroke-opacity="0.3"/>`;
  });
  return drawing(svg(1060, 60, body), 512, 32);
}

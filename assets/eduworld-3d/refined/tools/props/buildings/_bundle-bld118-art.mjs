// Six deterministic textures shared byte-for-byte by all four shops.
import { PALETTE as P, WOODS, drawing, woodTexture, roofTexture, brickTexture } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
export const hex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
export const ACCENTS = [
  P.sage.map((v, i) => v * [.46, .64, .48][i]),
  P.teal.map((v, i) => v * [.49, .66, .64][i]),
  P.clay.map((v, i) => v * [.88, .56, .52][i]),
  P.blush.map((v, i) => v * [.59, .43, .48][i]),
];
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const svg = (w, h, content) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${content}</svg>`;
const text = (x, y, value, size, fill = C.ivory, anchor = 'middle') =>
  `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei, sans-serif" font-size="${size}" font-weight="bold" text-anchor="${anchor}" fill="${fill}">${value}</text>`;

function roll(x, y, r) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.charcoal}"/><circle cx="${x}" cy="${y}" r="${r * .78}" fill="${C.ivory}"/>` +
    `<rect x="${x - r * .48}" y="${y - r * .28}" width="${r * .54}" height="${r * .45}" rx="2" fill="${C.clay}"/>` +
    `<rect x="${x + r * .02}" y="${y - r * .4}" width="${r * .34}" height="${r * .64}" rx="2" fill="${C.sage}"/>` +
    `<rect x="${x - r * .28}" y="${y + r * .15}" width="${r * .54}" height="${r * .28}" rx="2" fill="${C.butter}"/>`;
}

function bowl(x, y, w) {
  let s = `<path d="M${x - w / 2},${y} Q${x - w * .36},${y + w * .45} ${x},${y + w * .45} Q${x + w * .36},${y + w * .45} ${x + w / 2},${y}Z" fill="${C.ivory}"/>` +
    `<ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="${w * .15}" fill="${hex(ACCENTS[2])}"/>`;
  for (const [dx, dy, angle] of [[-.23, 0, -18], [-.03, -.03, 12], [.19, .02, -20]]) {
    s += `<rect x="${x + dx * w - w * .07}" y="${y + dy * w - w * .04}" width="${w * .14}" height="${w * .07}" rx="2" fill="${C.peach}" transform="rotate(${angle} ${x + dx * w} ${y + dy * w})"/>`;
  }
  return s;
}

function signs() {
  let out = '';
  for (let i = 0; i < 4; i++) {
    const x = i % 2 * 256, y = Math.floor(i / 2) * 128, gimbap = i < 2;
    out += `<g transform="translate(${x} ${y})"><rect width="256" height="128" fill="${hex(ACCENTS[i])}"/>` +
      `<rect x="5" y="5" width="246" height="118" rx="8" fill="none" stroke="${C.butter}" stroke-width="2"/>` +
      (gimbap ? roll(42, 57, 24) : bowl(42, 51, 52)) +
      text(163, 63, gimbap ? '김밥집' : '떡볶이집', gimbap ? 39 : 34) +
      text(160, 94, gimbap ? (i === 0 ? '정성 가득 · 매일 김밥' : '따뜻한 한 끼 · 김밥') : (i === 2 ? '보글보글 · 동네 분식' : '매콤달콤 · 맛있는 분식'), 12, C.butter) +
      `<path d="M32 18 Q25 9 32 2 M45 18 Q38 9 45 2" stroke="${C.ivory}" fill="none" stroke-width="2"/></g>`;
  }
  return drawing(svg(512, 256, out), 512, 256);
}

function labels() {
  let out = `<rect width="256" height="256" fill="${C.ivory}"/>`;
  for (let i = 0; i < 2; i++) {
    const x = i * 128;
    out += `<g transform="translate(${x} 0)"><rect width="128" height="160" fill="${hex(ACCENTS[i === 0 ? 0 : 2])}"/>` +
      `<rect x="4" y="4" width="120" height="152" rx="3" stroke="${C.butter}" stroke-width="2" fill="none"/>` +
      text(64, 27, '오늘의 메뉴', 17) + (i === 0 ? roll(64, 55, 19) : bowl(64, 49, 43));
    const names = i === 0 ? ['참치김밥', '야채김밥', '따뜻한 국물'] : ['떡볶이', '어묵 · 튀김', '달콤한 식혜'];
    names.forEach((name, j) => { out += text(64, 93 + j * 23, name, 16, j === 2 ? C.butter : C.ivory); });
    out += '</g>';
  }
  const small = ['영업중', '포장 가능', '주방 출입', '분리수거'];
  small.forEach((name, i) => {
    out += `<rect x="${i * 64}" y="160" width="64" height="24" fill="${i === 0 ? C.ivory : C.teal}"/>` +
      text(i * 64 + 32, 178, name, 13, i === 0 ? hex(ACCENTS[2]) : C.ivory);
  });
  ['10-1', '10-2', '11-1', '11-2'].forEach((name, i) => {
    out += `<rect x="${i * 64}" y="192" width="64" height="32" fill="${C.navy}"/>` + text(i * 64 + 32, 216, name, 22);
  });
  out += `<rect x="0" y="224" width="128" height="32" fill="${C.ivory}"/>` + text(64, 246, '포장 · 주문', 18, hex(ACCENTS[0]));
  out += `<rect x="128" y="224" width="128" height="32" fill="${C.ivory}"/>` + text(192, 246, '옥상 창고', 18, C.charcoal);
  return drawing(svg(256, 256, out), 256, 256);
}

function windows() {
  // A uniform jade pane keeps the source glass colour. Furnishings occupy only
  // small areas; there are no reflection streaks, noise, or alpha cutouts.
  const glass = '#9fcfc5';
  let out = '';
  for (let i = 0; i < 4; i++) {
    const x = i % 2 * 128, y = Math.floor(i / 2) * 128;
    out += `<g transform="translate(${x} ${y})"><rect width="128" height="128" fill="${glass}"/>`;
    if (i < 2) {
      out += `<path d="M5 0H19L14 66H5Z M109 0H123V66H115Z" fill="${C.cream}"/>` +
        `<path d="M38 0V17 M91 0V17" stroke="${C.charcoal}" stroke-width="2"/>` +
        `<path d="M27 20Q38 7 49 20Z M80 20Q91 7 102 20Z" fill="${C.butter}"/>` +
        `<rect x="7" y="88" width="114" height="7" fill="${hex(WOODS.oak.base)}"/>` +
        `<rect x="7" y="95" width="114" height="33" fill="${C.cream}"/>`;
      if (i === 0) {
        out += `<rect x="21" y="76" width="86" height="9" rx="2" fill="${C.sand}"/>`;
        for (const px of [34, 54, 74, 94]) out += roll(px, 72, 9);
      } else {
        out += bowl(37, 73, 37) + bowl(85, 73, 37);
        out += `<path d="M31 53Q25 47 31 40 M80 53Q74 47 80 40" fill="none" stroke="${C.ivory}" stroke-width="2"/>`;
      }
      out += `<rect x="20" y="103" width="88" height="17" rx="2" fill="${hex(ACCENTS[i === 0 ? 0 : 2])}"/>` +
        text(64, 116, i === 0 ? '매일 정성껏' : '따끈한 분식', 10);
    } else {
      out += `<path d="M0 0H29L23 112H0Z M99 0H128V112H105Z" fill="${C.ivory}"/>` +
        `<path d="M10 0L8 105 M21 0L17 105 M108 0L112 105 M118 0L122 105" stroke="${C.sand}" stroke-width="2" fill="none"/>`;
      if (i === 2) {
        out += `<rect x="46" y="100" width="24" height="23" rx="3" fill="${C.clay}"/>` +
          `<path d="M58 102V65 M58 81Q35 61 40 85Q45 96 58 90 M58 72Q82 54 78 79Q72 88 58 85" fill="${C.sage}" stroke="${C.teal}" stroke-width="2"/>`;
      } else {
        out += `<rect x="47" y="41" width="37" height="43" fill="${C.cream}"/><rect x="47" y="41" width="37" height="9" fill="${C.clay}"/>` +
          `<path d="M53 58H78 M53 65H78 M53 72H69" stroke="${C.sand}" stroke-width="2"/>`;
      }
    }
    out += '</g>';
  }
  return drawing(svg(256, 256, out), 256, 256);
}

let shared;
export function shopTextures() {
  return shared ??= Promise.all([
    signs(), labels(), windows(), woodTexture('oak', { size: 256, marks: false, seed: 118 }),
    roofTexture(mix(mix(P.navy, P.teal, .2), P.steel, .15), { size: 256, rows: 9, seed: 118 }),
    brickTexture(P.clay, { size: 256, rows: 7, mortar: P.sand, seed: 118 }),
  ]);
}

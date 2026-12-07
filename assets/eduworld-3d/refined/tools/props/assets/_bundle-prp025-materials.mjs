import { PALETTE as P, drawing, paintTexture, woodTexture, metalTexture, concreteTexture } from '../../style.mjs';

export const M = { ground: 0, teal: 1, ivory: 2, steel: 3, wood: 4, print: 5, navy: 6, rubber: 7, butter: 8, clay: 9, mint: 10, sky: 11, white: 12, peach: 13 };
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');

async function atlas() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
  const labels = [
    ['차량 도장', 'PAINT · 01'], ['모래 보급', 'SAND · 02'], ['급속 충전', 'CHARGE · 03'],
    ['위생 처리', 'SERVICE · 04'], ['자동 검측', 'SCAN · 05'], ['탈선 복구', 'RESCUE · 06'],
    ['고전압 주의', '전원 확인'], ['안전 제일', '작업 구역'], ['정상 가동', 'READY  100%'],
    ['', ''], ['', ''], ['', ''], ['진입 방향', '↓  ↓  ↓'], ['점검 완료', '정기 점검'], ['01 · 02 · 03', '장비 번호'], ['', ''],
  ];
  const tile = labels.map(([a, b], i) => {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 128;
    let s = `<rect width="128" height="128" fill="${c.ivory}"/><rect x="4" y="4" width="120" height="120" rx="7" fill="none" stroke="${c.teal}" stroke-width="3"/>`;
    if (i < 6) {
      s = `<rect width="128" height="64" fill="${c.ivory}"/><rect x="2" y="2" width="124" height="60" rx="5" fill="none" stroke="${c.teal}" stroke-width="3"/><rect x="4" y="4" width="120" height="12" rx="3" fill="${c.teal}"/><text x="64" y="13" fill="${c.ivory}" font-size="9">철도 정비</text><text x="64" y="40" fill="${c.navy}" font-size="26" font-weight="bold">${a}</text><text x="64" y="56" fill="${c.navy}" font-size="10">${b}</text>`;
    } else if (i === 8) {
      s = `<rect width="128" height="128" fill="${c.navy}"/><rect x="8" y="8" width="112" height="112" rx="5" fill="${c.charcoal}" stroke="${c.steel}" stroke-width="4"/><text x="64" y="37" fill="${c.mint}" font-size="18">정상 가동</text><text x="64" y="70" fill="${c.ivory}" font-size="23">100 %</text><rect x="19" y="85" width="90" height="15" rx="3" fill="${c.mint}"/><path d="M38 85V100M58 85V100M78 85V100M98 85V100" stroke="${c.navy}" stroke-width="3"/>`;
    } else if (i === 9) {
      s = `<rect width="128" height="128" fill="${c.butter}"/>`;
      for (let k = -128; k < 256; k += 32) s += `<path d="M${k} 128l128 -128h16L${k + 16} 128Z" fill="${c.navy}"/>`;
    } else if (i === 10) {
      s = `<rect width="128" height="128" fill="${c.navy}"/>`;
      for (let k = 8; k < 125; k += 13) s += `<rect x="7" y="${k}" width="114" height="6" rx="3" fill="${c.steel}"/>`;
    } else if (i === 11) {
      s = `<rect width="128" height="128" fill="${c.ivory}"/><circle cx="64" cy="64" r="55" fill="${c.white}" stroke="${c.navy}" stroke-width="8"/><path d="M25 62a40 40 0 0 1 78 0" fill="none" stroke="${c.teal}" stroke-width="8"/><path d="M64 65L86 38" stroke="${c.clay}" stroke-width="5"/><circle cx="64" cy="65" r="6" fill="${c.navy}"/><text x="64" y="97" font-size="15" fill="${c.navy}">MPa</text>`;
    } else if (i === 15) {
      s = `<rect width="128" height="128" fill="${c.sky}"/><path d="M-20 110L110 -20M10 150L150 10" stroke="${c.ivory}" stroke-width="15" opacity=".7"/><rect x="3" y="3" width="122" height="122" fill="none" stroke="${c.navy}" stroke-width="6"/>`;
    } else {
      if (i === 6) s += `<path d="M64 14L91 49H37Z" fill="${c.butter}" stroke="${c.navy}" stroke-width="3"/><path d="M67 20L56 36H68L61 46L75 30H63Z" fill="${c.navy}"/>`;
      s += `<text x="64" y="${i === 6 ? 78 : 59}" fill="${c.navy}" font-size="22" font-weight="bold">${a}</text><text x="64" y="103" fill="${c.navy}" font-size="17">${b}</text>`;
    }
    return `<g transform="translate(${x},${y})">${s}</g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${c.ivory}"/><g font-family="WenQuanYi Zen Hei" text-anchor="middle">${tile}</g></svg>`, 512, 512);
}

export async function materials() {
  const textures = [
    await concreteTexture(P.sand, { size: 128, seed: 2501 }),
    await paintTexture(P.teal, { size: 128, seed: 2502, chips: .998, under: P.steel }),
    await paintTexture(P.cream, { size: 128, seed: 2503, chips: .999, under: P.sand }),
    await metalTexture(P.steel, { size: 128, seed: 2504 }),
    await woodTexture('oak', { size: 128, seed: 2505 }),
    await atlas(),
  ];
  const materials = [
    { name: 'Warm concrete', texture: 0 }, { name: 'Teal enamel', texture: 1, color: [...P.sky.map(v => v / 255), 1] },
    { name: 'Ivory enamel', texture: 2 }, { name: 'Brushed steel', texture: 3 },
    { name: 'Oak sleepers', texture: 4, color: [...P.sand.map(v => v / 255), 1] }, { name: 'Shared Korean equipment atlas', texture: 5 },
    ...['navy', 'charcoal', 'butter', 'clay', 'mint', 'sky', 'white', 'peach'].map(k => ({ name: k, color: [...P[k].map(v => { const c = v / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }), 1] })),
  ];
  return { materials, textures };
}

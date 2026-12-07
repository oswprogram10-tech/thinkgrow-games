// 기상 관측 장비 세트: a mint plinth carrying six real weather instruments, each with a small name tag:
// 풍향계 (wind vane with N-E-S-W arms), 풍속계 (3-cup anemometer), 백엽상 (louvred Stevenson screen with a door),
// 우량계 (rain gauge with a graduated measuring tube), 온도계 (thermometer, scale -20..40 degC), 기압계 (aneroid
// barometer, 비 / 변화 / 맑음). A compass-rose map lies on the deck. Front +z.
import { roundedBox, cylinder, decal, transform, box, allParts, texture, fbm, noise } from '../../kit.mjs';
import { PALETTE as P, paintTexture, drawing } from '../../style.mjs';

const c = (a, k = 1) => [...a.map((v) => (v / 255) * k), 1];
const grp = (fn, opt) => { const n = allParts().length; fn(); for (const p of allParts().slice(n)) transform(p, opt); };
const FONT = 'font-family="WenQuanYi Zen Hei"';
const ATLAS = 512;
// crop a decal to a region (px) of the atlas
const crop = (part, [x, y, w, h]) => { const u0 = x / ATLAS, u1 = (x + w) / ATLAS, v0 = y / ATLAS, v1 = (y + h) / ATLAS; part.uvs = [u0, v1, u1, v1, u1, v0, u0, v0]; return part; };
const R_THERMO = [0, 0, 88, 330], R_BARO = [100, 4, 200, 200], R_RAIN = [310, 4, 60, 250];
const TAGS = [['풍향계', '바람이 부는 방향'], ['풍속계', '바람의 세기'], ['백엽상', '기온·습도 재기'], ['우량계', '내린 비의 양'], ['온도계', '공기의 온도'], ['기압계', '공기가 누르는 힘']];
const R_TAG = (i) => [100 + (i % 2) * 180, 220 + Math.floor(i / 2) * 60, 170, 54];

const atlasSvg = () => {
  const yT = (t) => 290 - (t + 20) * (260 / 60);
  let th = '<rect x="2" y="2" width="84" height="326" rx="12" fill="#fbf7ea" stroke="#d9cfb8" stroke-width="3"/><rect x="40" y="14" width="12" height="278" rx="6" fill="#e5e1d6"/>' +
    `<rect x="42" y="${yT(22)}" width="8" height="${300 - yT(22)}" fill="#d8453e"/><circle cx="46" cy="304" r="14" fill="#d8453e"/><circle cx="41" cy="299" r="4" fill="#f4a39d"/>`;
  for (let t = -20; t <= 40; t += 5) th += `<line x1="${t % 10 ? 30 : 24}" y1="${yT(t)}" x2="36" y2="${yT(t)}" stroke="#5d5144" stroke-width="${t % 10 ? 1.5 : 2.5}"/>` + (t % 10 === 0 ? `<text x="20" y="${yT(t) + 4}" ${FONT} font-size="11" fill="#5d5144" text-anchor="end">${t}</text>` : '');
  th += `<text x="68" y="24" ${FONT} font-size="14" fill="#d8453e" text-anchor="middle">℃</text>`;
  // barometer
  const cx = 200, cy = 104, ang = (h) => ((-225 + ((h - 950) / 100) * 270) * Math.PI) / 180, at = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  let ba = `<rect x="100" y="4" width="200" height="200" fill="#c9ae72"/><circle cx="${cx}" cy="${cy}" r="96" fill="#e7d6a6"/><circle cx="${cx}" cy="${cy}" r="88" fill="#fffdf3"/>`;
  for (let h = 950; h <= 1050; h += 10) { const [x1, y1] = at(ang(h), 74), [x2, y2] = at(ang(h), 86); ba += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#5d5144" stroke-width="${h % 20 ? 2 : 3.5}"/>`; if (h % 20 === 0 && h > 950 && h < 1050) { const [tx, ty] = at(ang(h), 62); ba += `<text x="${tx}" y="${ty + 5}" ${FONT} font-size="14" fill="#5d5144" text-anchor="middle">${h}</text>`; } }
  const w = [['비', 970], ['변화', 1000], ['맑음', 1035]];
  for (const [t, h] of w) { const [tx, ty] = at(ang(h), 40); ba += `<text x="${tx}" y="${ty + 6}" ${FONT} font-size="${t.length > 1 ? 15 : 17}" fill="${t === '비' ? '#4a7fb5' : t === '맑음' ? '#d28b34' : '#6f6a60'}" text-anchor="middle">${t}</text>`; }
  const [nx, ny] = at(ang(1013), 66);
  ba += `<text x="${cx}" y="${cy + 46}" ${FONT} font-size="17" fill="#5d5144" text-anchor="middle">기압계</text><text x="${cx}" y="${cy + 66}" ${FONT} font-size="13" fill="#7a6d5e" text-anchor="middle">hPa</text><line x1="${cx}" y1="${cy}" x2="${nx}" y2="${ny}" stroke="#d8453e" stroke-width="4" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="7" fill="#8d8473"/>`;
  // rain gauge scale: 0..20 mm, water at 12 mm
  const yR = (m) => 236 - m * 10;
  let ra = `<rect x="312" y="6" width="56" height="246" rx="8" fill="#eef4f7" stroke="#bccbd4" stroke-width="3"/><rect x="316" y="${yR(12)}" width="30" height="${236 - yR(12)}" fill="#8fbde0"/><rect x="316" y="${yR(12)}" width="30" height="3" fill="#6ea3cf"/>`;
  for (let m = 0; m <= 20; m += 2) ra += `<line x1="${m % 10 ? 346 : 340}" y1="${yR(m)}" x2="352" y2="${yR(m)}" stroke="#4d5b66" stroke-width="${m % 10 ? 1.5 : 2.5}"/>` + (m % 10 === 0 ? `<text x="${338}" y="${yR(m) + 4}" ${FONT} font-size="11" fill="#4d5b66" text-anchor="end">${m}</text>` : '');
  ra += `<text x="340" y="24" ${FONT} font-size="12" fill="#4d5b66" text-anchor="middle">mm</text>`;
  const tags = TAGS.map(([n, s], i) => { const [x, y, w2, h] = R_TAG(i); return `<rect x="${x + 2}" y="${y + 2}" width="${w2 - 4}" height="${h - 4}" rx="10" fill="#fffaf0" stroke="#9ccbbd" stroke-width="3"/><text x="${x + w2 / 2}" y="${y + 25}" ${FONT} font-size="24" fill="#4f4438" text-anchor="middle">${n}</text><text x="${x + w2 / 2}" y="${y + 44}" ${FONT} font-size="14" fill="#7a6d5e" text-anchor="middle">${s}</text>`; }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#fffaf0"/>${th}${ba}${ra}${tags}</svg>`;
};

const deckSvg = () => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="320"><rect width="512" height="320" rx="22" fill="#f8f2e2"/><rect x="6" y="6" width="500" height="308" rx="18" fill="none" stroke="#9ccbbd" stroke-width="6"/>
<g ${FONT} fill="#4f4438"><text x="150" y="104" font-size="46" text-anchor="middle">기상 관측</text><text x="150" y="160" font-size="46" text-anchor="middle">장비 세트</text><text x="150" y="200" font-size="19" fill="#7a6d5e" text-anchor="middle">날씨를 재는 여섯 가지 도구</text>
<text x="150" y="252" font-size="17" fill="#4a7fb5" text-anchor="middle">북풍 = 북쪽에서</text><text x="150" y="276" font-size="17" fill="#4a7fb5" text-anchor="middle">불어오는 바람</text></g>
<g transform="translate(390 160)"><circle r="118" fill="#fffdf4" stroke="#d7c9a6" stroke-width="5"/><circle r="84" fill="none" stroke="#e3d8bd" stroke-width="3" stroke-dasharray="6 6"/>
${[45, 135, 225, 315].map((a) => `<polygon points="0,-62 14,-14 0,0 -14,-14" fill="#cdbf9c" transform="rotate(${a})"/>`).join('')}
<polygon points="0,-100 18,-18 0,0 -18,-18" fill="#d8665c"/><polygon points="0,100 18,18 0,0 -18,18" fill="#8a8f98"/><polygon points="100,0 18,-18 0,0 18,18" fill="#8a8f98"/><polygon points="-100,0 -18,-18 0,0 -18,18" fill="#8a8f98"/><circle r="8" fill="#fffdf4" stroke="#8d8473" stroke-width="3"/>
<g ${FONT} font-size="28" fill="#4f4438" text-anchor="middle"><text y="-124" fill="#d8665c">북</text><text y="148">남</text><text x="-140" y="10">서</text><text x="140" y="10">동</text></g></g></svg>`;

export default async function make({ w: W, d: D, h: H }) {
  const materials = [], tx = [];
  const tex = (name, t) => { materials.push({ name, texture: tx.push(t) - 1 }); return materials.length - 1; };
  const col = (name, color) => { materials.push({ name, color }); return materials.length - 1; };
  const MINT = tex('Plinth', paintTexture(P.mint, { seed: 12 })), IVORY = tex('Deck', paintTexture(P.ivory, { seed: 15, chips: 0.97 }));
  const LOUVRE = tex('Louvre', texture(128, (u, v) => { const f = (v * 6) % 1, k = f < 0.1 ? 1.04 : f > 0.84 ? 0.66 : 1 - (f - 0.1) * 0.12; const n = 1 + (fbm(u, v, 6, 5) - 0.5) * 0.04; return P.white.map((q) => q * k * n * 0.99); }));
  const ATL = tex('Atlas', drawing(atlasSvg(), 512, 512)), DECK = tex('DeckMap', drawing(deckSvg(), 512, 320));
  const STEEL = col('Steel', c(P.steel, 0.98)), CHAR = col('Rubber', c(P.charcoal, 0.8)), CREAM = col('Cream', c(P.cream)), WHITE = col('White', c(P.white)), CLAY = col('Coral', c(P.clay)), SKY = col('Sky', c(P.sky)), BUTTER = col('Butter', c(P.butter)), BLUSH = col('Blush', c(P.blush));
  const NAVY = col('Navy', c(P.navy, 0.62)), BRASS = col('Brass', c(P.brass)), GLASS = col('Glass', c([196, 214, 222])), WATER = col('Water', c([143, 189, 224])), MINTC = col('MintC', c(P.mint, 0.95)), LILAC = col('Lilac', c(P.lilac)), RED = col('Red', c([216, 102, 92])), WOOD = col('Wood', c([214, 184, 144]));
  const DY = 0.087;
  // --- plinth
  roundedBox(CHAR, 0, 0.012, 0, W - 0.06, 0.024, D - 0.06, 0.008, { seg: 1, res: 0.6 });
  roundedBox(MINT, 0, 0.05, 0, W, 0.06, D, 0.02, { seg: 2, res: 0.5, uv: 0.5 });
  roundedBox(IVORY, 0, 0.0835, 0, W - 0.08, 0.007, D - 0.08, 0.003, { seg: 1, res: 0.6, uv: 0.5 });
  decal(DECK, 0.02, DY + 0.0015, 0.245, 0.46, 0.2875, 'up');
  // tags on little stakes
  const tag = (i, x, z) => { box(STEEL, x, DY + 0.025, z - 0.003, 0.004, 0.05, 0.004); roundedBox(CREAM, x, DY + 0.062, z, 0.15, 0.052, 0.008, 0.004, { seg: 1, res: 1 }); crop(decal(ATL, x, DY + 0.062, z + 0.0045, 0.14, 0.0445, '+z'), R_TAG(i)); };
  // --- 풍향계: mast, cuff, N-E-S-W arms, the vane
  const vx = -0.4, vz = -0.22;
  cylinder(SKY, vx, DY + 0.012, vz, 0.04, 0.024, { seg: 14, bevel: 0.005, uv: 0.2 });
  cylinder(SKY, vx, 0.58, vz, 0.0125, 0.97, { seg: 10, uv: 0.2, res: 1 });
  for (const y of [0.3, 0.52, 0.74]) cylinder(CREAM, vx, y, vz, 0.0145, 0.03, { seg: 10, bevel: 0.003, uv: 0.2 });
  cylinder(BRASS, vx, 0.96, vz, 0.018, 0.016, { seg: 10, bevel: 0.003, uv: 0.2 });
  for (const [dx, dz, m] of [[0, -1, RED], [1, 0, CREAM], [0, 1, CREAM], [-1, 0, CREAM]]) { box(STEEL, vx + dx * 0.05, 0.96, vz + dz * 0.05, dx ? 0.1 : 0.007, 0.007, dz ? 0.1 : 0.007); cylinder(m, vx + dx * 0.105, 0.96, vz + dz * 0.105, 0.014, 0.016, { seg: 8, bevel: 0.003, uv: 0.1 }); }
  cylinder(BRASS, vx, 1.052, vz, 0.012, 0.018, { seg: 8, uv: 0.1 });
  grp(() => {
    box(STEEL, 0, 0, 0, 0.008, 0.008, 0.36); grp(() => roundedBox(CLAY, 0, 0, 0.2, 0.05, 0.012, 0.05, 0.004, { seg: 1, res: 1 }), { rotY: 45, about: [0, 0, 0.2] });
    roundedBox(MINTC, 0, 0.002, -0.155, 0.007, 0.075, 0.1, 0.003, { seg: 1, res: 1 }); roundedBox(CREAM, 0, 0.002, -0.095, 0.007, 0.034, 0.05, 0.003, { seg: 1, res: 1 });
    cylinder(STEEL, 0, 0, 0.165, 0.007, 0.03, { axis: 'z', seg: 6, uv: 0.1 });
  }, { rotY: -35, move: [vx, 1.07, vz] });
  // diamond arrow head needs turning 45 about y: done by a second small rotated box on the head
  tag(0, vx, vz + 0.1);
  // --- 풍속계: mast, hub, three cups on arms
  const ax = -0.13, az = -0.24;
  cylinder(SKY, ax, DY + 0.012, az, 0.036, 0.024, { seg: 14, bevel: 0.005, uv: 0.2 });
  cylinder(LILAC, ax, 0.5, az, 0.011, 0.83, { seg: 10, uv: 0.2, res: 1 });
  for (const y of [0.26, 0.44, 0.62]) cylinder(CREAM, ax, y, az, 0.0135, 0.03, { seg: 10, bevel: 0.003, uv: 0.2 });
  cylinder(BRASS, ax, 0.915, az, 0.02, 0.02, { seg: 10, bevel: 0.004, uv: 0.2 }); cylinder(MINTC, ax, 0.948, az, 0.017, 0.04, { seg: 10, bevel: 0.004, uv: 0.2 });
  [90, 210, 330].forEach((deg, i) => {
    const a = (deg * Math.PI) / 180, R = 0.1;
    grp(() => box(STEEL, 0, 0, 0, 0.008, 0.008, R), { rotY: -deg + 90, move: [ax + Math.cos(a) * R / 2, 0.948, az + Math.sin(a) * R / 2] });
    grp(() => { cylinder(i ? SKY : CLAY, 0, 0, 0, 0.026, 0.056, { axis: 'z', seg: 12, bevel: 0.012, uv: 0.2 }); cylinder(NAVY, 0, 0, 0.0285, 0.021, 0.004, { axis: 'z', seg: 12, uv: 0.1 }); }, { rotY: -deg, move: [ax + Math.cos(a) * R, 0.948, az + Math.sin(a) * R] });
  });
  tag(1, ax, az + 0.1);
  // --- 백엽상: legs, louvred box, door, roof
  const sx = 0.33, sz = -0.2, by = 0.34, bw = 0.3, bh = 0.27, bd = 0.25;
  for (const lx of [-1, 1]) for (const lz of [-1, 1]) { roundedBox(IVORY, sx + lx * (bw / 2 - 0.02), (DY + by - bh / 2) / 2 + 0.01, sz + lz * (bd / 2 - 0.02), 0.03, by - bh / 2 - DY + 0.01 + 0.001, 0.03, 0.007, { seg: 1, res: 0.5, uv: 0.3 }); cylinder(CHAR, sx + lx * (bw / 2 - 0.02), DY + 0.006, sz + lz * (bd / 2 - 0.02), 0.02, 0.012, { seg: 8, uv: 0.1, caps: false }); }
  for (const z of [-1, 1]) roundedBox(IVORY, sx, 0.2, sz + z * (bd / 2 - 0.02), bw - 0.04, 0.022, 0.014, 0.004, { seg: 1, res: 1, uv: 0.3 });
  for (const x of [-1, 1]) roundedBox(IVORY, sx + x * (bw / 2 - 0.02), 0.2, sz, 0.014, 0.022, bd - 0.04, 0.004, { seg: 1, res: 1, uv: 0.3 });
  roundedBox(LOUVRE, sx, by - bh / 2 + 0.0, sz, bw, bh, bd, 0.012, { seg: 1, res: 0.2, uv: 0.12 });
  roundedBox(IVORY, sx, by - bh / 2, sz + bd / 2 + 0.004, bw - 0.035, bh - 0.035, 0.012, 0.006, { seg: 1, res: 0.3, uv: 0.3 });
  roundedBox(LOUVRE, sx, by - bh / 2, sz + bd / 2 + 0.0115, bw - 0.075, bh - 0.075, 0.006, 0.003, { seg: 1, res: 0.2, uv: 0.12 });
  cylinder(BRASS, sx + bw / 2 - 0.05, by - bh / 2 + 0.01, sz + bd / 2 + 0.022, 0.0095, 0.014, { axis: 'z', seg: 10, bevel: 0.003, uv: 0.1 });
  for (const y of [-0.075, 0.075]) roundedBox(STEEL, sx - bw / 2 + 0.018, by - bh / 2 + y, sz + bd / 2 + 0.012, 0.024, 0.026, 0.006, 0.002, { seg: 1, res: 1 });
  grp(() => roundedBox(MINTC, 0, 0, 0, bw + 0.05, 0.02, bd + 0.05, 0.007, { seg: 2, res: 0.4, uv: 0.5 }), { rotX: 5, move: [sx, by + 0.018, sz] });
  roundedBox(MINTC, sx, by + 0.002, sz, bw - 0.02, 0.012, bd - 0.02, 0.004, { seg: 1, res: 0.5, uv: 0.5 });
  tag(2, sx, sz + bd / 2 + 0.085);
  // --- 우량계 (rain gauge) with a graduated tube beside it
  const gx = 0.1, gz = 0.04;
  cylinder(WHITE, gx, DY + 0.05, gz, 0.058, 0.1, { seg: 16, bevel: 0.006, uv: 0.2 });
  cylinder(SKY, gx, DY + 0.104, gz, 0.066, 0.016, { seg: 16, bevel: 0.004, uv: 0.2 });
  cylinder(NAVY, gx, DY + 0.1135, gz, 0.054, 0.004, { seg: 16, uv: 0.2 }); cylinder(STEEL, gx, DY + 0.1155, gz, 0.012, 0.004, { seg: 8, uv: 0.1 });
  cylinder(STEEL, gx + 0.059, DY + 0.045, gz, 0.0055, 0.02, { axis: 'x', seg: 6, uv: 0.1 });
  roundedBox(SKY, gx + 0.15, DY + 0.012, gz, 0.07, 0.024, 0.06, 0.008, { seg: 1, res: 0.5 });
  roundedBox(GLASS, gx + 0.15, DY + 0.024 + 0.095, gz, 0.046, 0.19, 0.03, 0.012, { seg: 1, res: 0.5 });
  crop(decal(ATL, gx + 0.15, DY + 0.024 + 0.095, gz + 0.0155, 0.04, 0.17, '+z'), R_RAIN);
  tag(3, gx + 0.04, gz + 0.1);
  // --- 온도계: a standing board with a printed scale
  const tx0 = -0.4, tz0 = 0.04;
  roundedBox(SKY, tx0, DY + 0.014, tz0, 0.11, 0.028, 0.07, 0.01, { seg: 1, res: 0.5 });
  roundedBox(CREAM, tx0, DY + 0.028 + 0.17, tz0, 0.09, 0.34, 0.014, 0.008, { seg: 1, res: 0.5, uv: 0.5 });
  crop(decal(ATL, tx0, DY + 0.028 + 0.17, tz0 + 0.0075, 0.08, 0.32, '+z'), R_THERMO);
  for (const y of [0.1, 0.3]) cylinder(STEEL, tx0, DY + 0.028 + y, tz0 + 0.008, 0.005, 0.003, { axis: 'z', seg: 6, uv: 0.1 });
  tag(4, tx0 + 0.02, tz0 + 0.075);
  // --- 기압계: a round dial in a brass-edged case on a stand
  const bx0 = -0.17, bz0 = 0.04;
  cylinder(LILAC, bx0, DY + 0.01, bz0, 0.062, 0.02, { seg: 14, bevel: 0.004, uv: 0.2 }); cylinder(STEEL, bx0, DY + 0.07, bz0, 0.009, 0.12, { seg: 8, uv: 0.1 });
  grp(() => { roundedBox(CREAM, 0, 0, 0, 0.17, 0.17, 0.036, 0.075, { seg: 3, res: 0.3, uv: 0.5 }); crop(decal(ATL, 0, 0, 0.0185, 0.158, 0.158, '+z'), R_BARO); }, { rotX: -6, move: [bx0, DY + 0.215, bz0] });
  tag(5, bx0 + 0.01, bz0 + 0.075);
  // --- a notebook and pencil on the deck (right front)
  grp(() => { roundedBox(BLUSH, 0, 0, 0, 0.12, 0.012, 0.16, 0.003, { seg: 1, res: 0.5 }); roundedBox(CREAM, 0.004, 0.0075, 0, 0.108, 0.006, 0.15, 0.002, { seg: 1, res: 0.5 }); roundedBox(MINTC, -0.05, 0.002, 0, 0.012, 0.012, 0.162, 0.003, { seg: 1, res: 0.5 }); }, { rotY: 20, move: [0.42, DY + 0.006, 0.28] });
  grp(() => { cylinder(WOOD, 0, 0, 0, 0.0045, 0.11, { axis: 'z', seg: 6, uv: 0.1 }); cylinder(CLAY, 0, 0, -0.058, 0.0047, 0.01, { axis: 'z', seg: 6, uv: 0.1 }); }, { rotY: -35, move: [0.4, DY + 0.0175, 0.265] });
  return { materials, textures: await Promise.all(tx), bake: { strength: 0.5, far: 0.28 } };
}

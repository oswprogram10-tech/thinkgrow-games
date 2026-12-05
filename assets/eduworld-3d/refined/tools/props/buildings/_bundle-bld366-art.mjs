import { decal } from '../../kit.mjs';
import { drawing, woodTexture } from '../../style.mjs';

// All three models use these same five images, including both terminal variants.
let images;
export async function bundleTextures() {
  if (!images) images = Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="192">
      ${['간선급행버스 정류장', '공항버스 터미널', '공항버스 터미널 · 2'].map((name, i) => `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" fill="${['#24584b', '#2b6548', '#204d64'][i]}"/><rect x="4" y="4" width="504" height="56" rx="3" fill="none" stroke="#e6cd91" stroke-width="3"/><text x="256" y="44" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${i === 1 ? 39 : 34}" fill="#fff6de">${name}</text></g>`).join('')}
    </svg>`, 512, 192),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="192"><rect width="256" height="192" fill="#fff6df"/><rect width="256" height="36" fill="#286a5c"/><text x="128" y="25" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff7e1">버스 운행 안내</text>${[['급행 1', '3분'], ['공항행', '10분'], ['김포공항', '15분'], ['인천공항', '25분']].map(([name, time], i) => `<path d="M12 ${72 + i * 29} H244" stroke="#d4d1b8"/><text x="14" y="${64 + i * 29}" font-family="WenQuanYi Zen Hei" font-size="17" fill="#425344">${name}</text><text x="241" y="${64 + i * 29}" text-anchor="end" font-family="WenQuanYi Zen Hei" font-size="17" fill="#22694f">${time}</text>`).join('')}</svg>`, 256, 192),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#fff5dc"/>${[['05-2', '승강장'], ['06-1', '06-2'], ['출입구', '직원 출입'], ['재활용', '일반쓰레기'], ['승차권', '공항 안내'], ['1번 승강장', '2번 승강장'], ['운영중', '비상벨'], ['금연', '안전 대기선']].flatMap((row, i) => row.map((s, k) => `<rect x="${k * 128 + 2}" y="${i * 32 + 2}" width="124" height="28" rx="3" fill="${i === 5 ? '#315e60' : '#f7edcf'}"/><text x="${k * 128 + 64}" y="${i * 32 + 23}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${s.length > 4 ? 17 : 20}" fill="${i === 5 ? '#fff4d3' : '#245649'}">${s}</text>`)).join('')}</svg>`, 256, 256),
    woodTexture('oak', { size: 256, seed: 366, marks: false }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f6eed6"/><rect width="256" height="35" fill="#315e69"/><text x="128" y="25" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff6df">공항버스 노선도</text><path d="M28 85 L90 60 L155 98 L224 61 M28 85 L69 140 L175 147 L224 61" fill="none" stroke="#699a74" stroke-width="7"/>${[[28, 85], [90, 60], [155, 98], [224, 61], [69, 140], [175, 147]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#e3bc6f" stroke="#37635c" stroke-width="3"/>`).join('')}<text x="26" y="111" font-family="WenQuanYi Zen Hei" font-size="13" fill="#264c48">터미널</text><text x="178" y="38" font-family="WenQuanYi Zen Hei" font-size="13" fill="#264c48">공항</text><rect x="8" y="177" width="240" height="71" rx="3" fill="#244a5a"/><text x="128" y="203" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#f8e9b6">공항행 10분 후 출발</text><text x="128" y="230" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#99d3c0">승차권 · 교통카드</text></svg>`, 256, 256),
  ]);
  return images;
}

export function atlas(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

export const label = (m, col, row, x, y, z, w, h, facing = '+z') =>
  atlas(m, [col * 128, row * 32, 128, 32], x, y, z, w, h, facing);

export const nameSign = (m, index, x, y, z, w, h) =>
  atlas(m, [0, index * 64, 512, 64], x, y, z, w, h, '+z', 512, 192);

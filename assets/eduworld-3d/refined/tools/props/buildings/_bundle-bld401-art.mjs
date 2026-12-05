import { labelTexture, woodTexture } from '../../style.mjs';

export async function bundleTextures(row) {
  const names = {
    '005': '폰툰 수상 주택',
    '006': '정박형 주거선',
    '007': '가이드 수상 주택',
    '008': '하구 교각 주택',
  };
  const code = row.short.match(/-(\d{3})-/)?.[1] || '005';
  const name = names[code] || '수변 주택';
  return [
    await labelTexture([{ text: name, size: 42, color: '#315f66' }, { text: '물가마을 · 생활공간', size: 19, color: '#92714f' }],
      { width: 720, height: 160, paper: '#fff8e8', border: '#d6ad63', radius: 16, out: [512, 128] }),
    await labelTexture([{ text: code === '006' ? '정박 06' : code === '007' ? '가이드 07' : code === '008' ? '하구 08' : '수상 05', size: 34, color: '#315f66' }],
      { width: 320, height: 120, paper: '#f5ead4', border: '#c48f55', radius: 10, out: [256, 96] }),
    await woodTexture('oak', { seed: 401, size: 256, marks: false }),
  ];
}

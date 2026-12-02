import { PALETTE, paintTexture, metalTexture, drawing } from '../../style.mjs';

export const LABELS = {
  title0: [0, 0, 512, 64], title1: [0, 64, 512, 64], title2: [0, 128, 512, 64],
  battery: [0, 192, 256, 64], switch: [256, 192, 256, 64],
  bulb: [0, 256, 256, 64], bulbA: [256, 256, 128, 64], bulbB: [384, 256, 128, 64],
  motor: [0, 320, 256, 64], inventory: [256, 320, 256, 64],
  plus: [0, 384, 64, 64], minus: [64, 384, 64, 64],
  care: [128, 384, 256, 64], on: [384, 384, 128, 64],
  batteryBack: [0, 448, 256, 64], service: [256, 448, 256, 64],
};

export async function sharedTextures() {
  const ink = `rgb(${PALETTE.navy.join(',')})`, paper = `rgb(${PALETTE.ivory.join(',')})`;
  const texts = {
    title0: '01   단일 전구 · 폐회로', title1: '02   두 전구 · 병렬회로', title2: '03   스위치 · 모터 팬 회로',
    battery: '전원  3 V', switch: '스위치', bulb: '전구', bulbA: '전구 1', bulbB: '전구 2',
    motor: '모터', inventory: '과학실 · 회로 교구', plus: '+', minus: '−',
    care: '사용 후 전원을 꺼요', on: '켜짐', batteryBack: '전지함', service: '교구 관리 · 점검 완료',
  };
  const labels = Object.entries(LABELS).map(([key, [x, y, w, h]]) =>
    `<rect x="${x + 3}" y="${y + 3}" width="${w - 6}" height="${h - 6}" rx="9" fill="${paper}" stroke="${ink}" stroke-width="1.5"/>` +
    `<text x="${x + w / 2}" y="${y + h * 0.65}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${key.startsWith('title') ? 30 : w <= 64 ? 44 : w <= 128 ? 23 : 27}" fill="${ink}">${texts[key]}</text>`).join('');
  // The enamel grain and all printed labels are byte-identical across the three GLBs.
  // White comes from the source materials; their original vertex colours provide the tint.
  return [
    await paintTexture([255, 255, 255], { size: 128, seed: 318, chips: 1 }),
    await metalTexture(PALETTE.white, { size: 128, seed: 319 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${paper}"/>${labels}</svg>`, 512, 512),
  ];
}

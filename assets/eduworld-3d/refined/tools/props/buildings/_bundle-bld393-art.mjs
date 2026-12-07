import { drawing } from '../../style.mjs';

const names = [
  { key: 'taj', text: '타지마할', fill: '#f4e9c7', border: '#b99345', color: '#285b53' },
  { key: 'colosseum', text: '콜로세움', fill: '#f2e1b7', border: '#a98951', color: '#735529' },
  { key: 'pantheon', text: '판테온', fill: '#40695e', border: '#bd9a55', color: '#f4ead2' },
  { key: 'hagia', text: '아야 소피아', fill: '#406c60', border: '#c69b58', color: '#f8ead5' },
];

export const NAME_RECTS = Object.fromEntries(names.map(({ key }, i) => [key, [0, i * 40, 256, 40]]));
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="160">${names.map(({ text, fill, border, color }, i) => {
  const y = i * 40;
  return `<rect x="4" y="${y + 3}" width="248" height="34" rx="7" fill="${fill}" stroke="${border}" stroke-width="2"/><text x="128" y="${y + 29}" font-family="WenQuanYi Zen Hei" font-size="27" fill="${color}" text-anchor="middle">${text}</text>`;
}).join('')}</svg>`;

const sharedTexture = drawing(svg, 256, 160);
export const nameTexture = () => sharedTexture;

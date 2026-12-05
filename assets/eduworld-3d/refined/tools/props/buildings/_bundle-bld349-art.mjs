import { drawing, woodTexture, brickTexture, PALETTE } from '../../style.mjs';

const font = 'font-family="WenQuanYi Zen Hei"';
const text = (x, y, size, value, color = '#fff4d8', anchor = 'middle') => `<text x="${x}" y="${y}" ${font} font-size="${size}" text-anchor="${anchor}" fill="${color}">${value}</text>`;
const bus = (x, y, color = '#f2e9ce') => `<g transform="translate(${x} ${y})"><rect x="0" y="0" width="42" height="32" rx="5" fill="${color}"/><rect x="5" y="4" width="32" height="15" rx="2" fill="#80b5a6"/><path d="M6 24h5m20 0h5" stroke="#b28745" stroke-width="3"/><circle cx="9" cy="34" r="4" fill="#233f45"/><circle cx="33" cy="34" r="4" fill="#233f45"/></g>`;

export async function bundleTextures() {
  const signs = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">
    <rect width="512" height="64" fill="#245c4d"/><rect y="64" width="512" height="64" fill="#254d67"/>
    <path d="M5 5h502v54H5zM5 69h502v54H5z" fill="none" stroke="#d6bb79" stroke-width="2"/>
    ${bus(18, 12)}${bus(18, 76)}
    ${text(286, 43, 39, '운수회사 교육동')}${text(286, 107, 39, '운수회사 교육동')}
  </svg>`, 512, 128);
  const labels = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f6ecd1"/>
    <rect width="128" height="40" fill="#245c4d"/><rect x="128" width="128" height="40" fill="#254d67"/>
    ${text(64, 29, 28, '12-3')}${text(192, 29, 28, '12-5')}
    <rect y="40" width="256" height="40" fill="#fff2d0"/>${text(128, 68, 25, '교육실 입구', '#2c6455')}
    <rect y="80" width="128" height="40" fill="#245c4d"/><rect x="128" y="80" width="128" height="40" fill="#254d67"/>
    ${text(64, 107, 23, '2F 교육실')}${text(192, 107, 23, '3F 강의실')}
    <rect y="120" width="128" height="96" fill="#f6e7b3"/><rect x="128" y="120" width="128" height="96" fill="#d2e3dc"/>
    ${text(64, 146, 21, '교통안전', '#285947')}${text(192, 146, 21, '안전교육', '#294f66')}
    <g transform="translate(39 154)">${bus(0, 0)}</g>
    <path d="M146 185h93M156 178l10-17 10 17m13 0 10-17 10 17m12 0 10-17 10 17" stroke="#c38e42" stroke-width="5" fill="none"/>
    ${text(64, 208, 12, '천천히 · 함께', '#285947')}${text(192, 208, 12, '배려하는 운전', '#294f66')}
    <rect y="216" width="128" height="40" fill="#245c4d"/><rect x="128" y="216" width="128" height="40" fill="#254d67"/>
    ${text(64, 242, 20, '분리수거')}${text(192, 242, 20, '안전운전')}
  </svg>`, 256, 256);
  return [signs, labels,
    await woodTexture('oak', { size: 128, marks: false }),
    await brickTexture(PALETTE.sand, { size: 128, rows: 7, mortar: PALETTE.cream, seed: 349 }),
  ];
}

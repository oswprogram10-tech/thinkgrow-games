// Both building types and both variants share these three small texture sheets.
import { drawing, woodTexture } from '../../style.mjs';

let cached;
export async function bundleTextures() {
  if (cached) return cached;
  const names = ['항만 하역장비 정비동', '항만 하역장비 정비동', '항만 검역동', '항만 검역동'];
  const colors = ['#367b78', '#a76245', '#426b91', '#627c43'];
  const text = (x, y, value, size, color = '#fff5db') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${color}">${value}</text>`;
  let signs = '';
  names.forEach((name, i) => {
    signs += `<rect x="0" y="${i * 48}" width="512" height="48" rx="4" fill="${colors[i]}"/><path d="M8 ${i * 48 + 42}H504" stroke="#e9c776" stroke-width="2"/>`;
    signs += text(256, i * 48 + 33, name, i < 2 ? 31 : 34);
  });
  const labels = ['01', '02', '03', '12-3', '정비 접수', '검역 접수', '관계자 출입', '안전 제일'];
  labels.forEach((value, i) => {
    signs += `<rect x="${i * 64}" y="192" width="64" height="32" fill="#fcf0ce"/>` + text(i * 64 + 32, 215, value, i < 4 ? 23 : 12, '#3a6267');
  });
  const small = ['장비 점검', '부품 보관', '정비 완료', '검역 접수', '시료 검사', '검역 완료', '직원 출입', '항만 안내'];
  small.forEach((value, i) => { signs += `<rect x="${i * 64}" y="224" width="64" height="32" fill="#3b6570"/>` + text(i * 64 + 32, 245, value, 12); });

  const utility = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f2ead6"/>
    <rect x="3" y="3" width="122" height="122" rx="8" fill="#e2e8de" stroke="#92a6a2" stroke-width="3"/>
    <circle cx="64" cy="64" r="47" fill="#a8b8b2"/><circle cx="64" cy="64" r="40" fill="#657e80"/>
    <path d="M64 63C31 33 91 19 77 57C115 44 108 106 75 78C83 117 20 101 55 76C17 85 22 22 55 56Z" fill="#cfdbd0"/>
    <circle cx="64" cy="64" r="9" fill="#ecdfc3"/><path d="M26 42H102M22 56H106M22 72H106M27 86H101" stroke="#e4e9dc" stroke-width="2"/>
    <rect x="133" y="5" width="118" height="118" rx="5" fill="#416b71"/>
    <path d="M150 97L181 66L173 57L143 87ZM185 57L218 26M208 25L227 41M210 27L208 43L225 42" fill="none" stroke="#e5c27b" stroke-width="9"/>
    <path d="M164 36L218 92M156 28L166 26L175 37L169 44Z" fill="none" stroke="#e8edda" stroke-width="7"/>
    <path d="M154 108H231" stroke="#a8cfc0" stroke-width="3"/>
    <rect x="5" y="133" width="118" height="118" rx="5" fill="#f4ebd0" stroke="#6e9a8d" stroke-width="4"/>
    <path d="M55 145H73V167H96V184H73V207H55V184H32V167H55Z" fill="#739a83"/>
    <path d="M22 220H106M33 233H95" stroke="#78918a" stroke-width="4"/>
    <rect x="133" y="133" width="118" height="118" rx="5" fill="#f3df9e" stroke="#b58c53" stroke-width="4"/>
    <path d="M148 218L192 148L236 218Z" fill="#476a72"/><path d="M192 170V195M192 203V207" stroke="#ffebbb" stroke-width="6"/>
    <path d="M151 234H233" stroke="#496c73" stroke-width="4"/>
  </svg>`;
  cached = [
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${signs}</svg>`, 512, 256),
    await drawing(utility, 256, 256),
    await woodTexture('oak', { size: 128, marks: false }),
  ];
  return cached;
}

import { drawing, woodTexture, PALETTE } from '../../style.mjs';

// One shared sign atlas and one oak texture for both shops. Flat glass and walls
// deliberately have no noisy texture or painted-on reflection geometry.
export const LABELS = {
  a:[0,0,256,64], b:[0,64,256,64], service:[0,128,256,32],
  hours:[0,160,128,32], number:[128,160,64,32], open:[192,160,64,32],
  bay1:[0,192,48,32], bay2:[48,192,48,32], bay3:[96,192,48,32],
  caution:[144,192,112,32], repair:[0,224,128,32], recycle:[128,224,64,32], office:[192,224,64,32],
};
let cached;
export function bundleTextures() {
  return cached??=(async()=>{
    const text=(x,y,value,size=16,color='#fff5d6')=>`<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" font-weight="bold" fill="${color}">${value}</text>`;
    const sign=(y,bg,sub)=>`<rect x="0" y="${y}" width="256" height="64" fill="${bg}"/><rect x="3" y="${y+3}" width="250" height="58" rx="2" fill="none" stroke="#f2dfb0" stroke-width="2"/>
      <g transform="translate(11 ${y+14})" stroke="#f6e6bd" stroke-width="2.4" fill="none"><path d="M2 25 L7 8 Q21 3 35 8 L40 25Z"/><path d="M13 8L28 24M28 8L13 24" stroke-width="3"/><path d="M3 30H39"/></g>
      ${text(151,y+29,'자동차 유리수리점',23)}${text(151,y+49,sub,12)}`;
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#244c42"/>${sign(0,'#226450','유리복원 · 교환 · 꼼꼼한 시공')}${sign(64,'#a34b2e','확장 정비실 · 안전한 유리 시공')}
      <rect y="128" width="256" height="32" fill="#efd7a3"/>${text(128,150,'돌빵복원  ·  앞유리 교체  ·  누수점검',16,'#28534b')}
      <rect y="160" width="128" height="32" fill="#f0dfb9"/>${text(64,181,'09:00–18:00',17,'#244c42')}
      <rect x="128" y="160" width="64" height="32" fill="#1f5960"/>${text(160,182,'유리로 12',13)}
      <rect x="192" y="160" width="64" height="32" fill="#b55c36"/>${text(224,182,'영업중',17)}
      ${[0,1,2].map((n)=>`<rect x="${n*48}" y="192" width="48" height="32" fill="#326b60"/>${text(n*48+24,215,`0${n+1}`,23)}`).join('')}
      <rect x="144" y="192" width="112" height="32" fill="#dca741"/>${text(200,214,'유리 취급주의',15,'#413c2d')}
      <rect y="224" width="128" height="32" fill="#e4d3a4"/>${text(64,246,'유리복원 · 상담',17,'#24554a')}
      <rect x="128" y="224" width="64" height="32" fill="#326b60"/>${text(160,246,'분리수거',14)}
      <rect x="192" y="224" width="64" height="32" fill="#a34b2e"/>${text(224,246,'접수실',17)}
      </svg>`;
    return [await drawing(svg,256,256),await woodTexture('oak',{size:128,marks:false,seed:215})];
  })();
}

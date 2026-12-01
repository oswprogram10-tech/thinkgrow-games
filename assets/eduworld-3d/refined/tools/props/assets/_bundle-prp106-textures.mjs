import { paintTexture, metalTexture, woodTexture, fabricTexture, drawing, PALETTE } from '../../style.mjs';
import { decal } from '../../kit.mjs';
import { mesh } from './_bundle-prp106-geometry.mjs';

const hex = c => '#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
const p=Object.fromEntries(Object.entries(PALETTE).map(([k,v])=>[k,hex(v)]));

// One atlas is identical across the entire bundle. Substrates on the lantern
// and balloon use their own sampled source colours, so the ink is not a white
// sticker replacing their orange paper or coral rubber.
async function atlas() {
  const navy='#344b63',gold='#dab66c',orange='#eba568',coral='#e76d60';
  const award=(title,subtitle)=>`<rect width="256" height="128" fill="${gold}"/><rect x="7" y="7" width="242" height="114" rx="9" fill="none" stroke="${navy}" stroke-width="2"/><text x="128" y="58" font-size="36" font-weight="bold" fill="${navy}">${title}</text><text x="128" y="96" font-size="17" fill="${navy}">${subtitle}</text>`;
  const sparkle=(x,y,r)=>`<path d="M${x} ${y-r} Q${x} ${y} ${x+r} ${y} Q${x} ${y} ${x} ${y+r} Q${x} ${y} ${x-r} ${y} Q${x} ${y} ${x} ${y-r}"/>`;
  const cells=[
    award('만들기 상','상상하고 만드는 우리'),
    award('탐험 상','새로운 발견을 축하해요'),
    award('협력 상','함께여서 더 빛나요'),
    `<rect width="256" height="128" fill="${navy}"/><text x="128" y="44" font-size="26" fill="${gold}">우리의 빛나는 순간</text><path d="M45 65 H211" stroke="${gold}" stroke-width="2"/><text x="128" y="96" font-size="18" fill="${gold}">꿈 · 도전 · 함께</text>`,
    `<rect width="256" height="128" fill="${orange}"/><g fill="#9e613b">${sparkle(31,32,12)}${sparkle(225,96,9)}</g><text x="128" y="60" font-size="34" font-weight="bold" fill="#9e613b">축하해요</text><text x="128" y="96" font-size="20" fill="#9e613b">소원 가득</text>`,
    `<rect width="256" height="128" fill="${orange}"/><g fill="#a2653e">${sparkle(37,65,17)}${sparkle(220,48,11)}</g><text x="131" y="58" font-size="28" fill="#9e613b">행복한 하루</text><text x="131" y="94" font-size="19" fill="#9e613b">마음을 모아요</text>`,
    `<rect width="256" height="128" fill="${coral}"/><g fill="${p.ivory}">${sparkle(28,34,15)}${sparkle(230,90,12)}</g><text x="128" y="67" font-size="37" font-weight="bold" fill="${p.ivory}">축하해요!</text><path d="M53 93 Q128 117 203 93" fill="none" stroke="${p.ivory}" stroke-width="3"/>`,
    `<rect width="256" height="128" fill="${coral}"/><text x="128" y="48" font-size="24" fill="${p.ivory}">함께라서</text><text x="128" y="84" font-size="27" fill="${p.ivory}">더 즐거워요</text><g fill="${p.ivory}">${sparkle(40,65,8)}${sparkle(216,65,8)}</g>`,
  ];
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><g font-family="Noto Sans CJK KR,WenQuanYi Zen Hei,sans-serif" text-anchor="middle">${cells.map((c,i)=>`<g transform="translate(${i%2*256} ${Math.floor(i/2)*128})">${c}</g>`).join('')}</g></svg>`,512,512);
}

export async function textures() {
  return [
    await paintTexture([255,255,255],{size:128,chips:1,seed:106}),
    await metalTexture([255,255,255],{size:128,seed:106}),
    await woodTexture({base:[255,255,255],grain:0.045},{size:128,seed:106,marks:false}),
    await fabricTexture([255,255,255],{size:128,seed:106}),
    await atlas(),
  ];
}

export function label(m,cell,x,y,z,w,h,face='+z') {
  const p=decal(m,x,y,z,w,h,face),col=cell%2,row=Math.floor(cell/2);
  for(let i=0;i<p.uvs.length;i+=2){p.uvs[i]=(col+0.008+p.uvs[i]*0.984)/2;p.uvs[i+1]=(row+0.008+p.uvs[i+1]*0.984)/4;}
  return p;
}

export function curvedPrint(m,cell,{x=0,y,w,h,surface,back=false,cols=12,rows=5}) {
  const P=[],N=[],U=[],I=[],col=cell%2,row=Math.floor(cell/2),sign=back?-1:1;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++) {
    const px=x+(i/cols-0.5)*w,py=y+(j/rows-0.5)*h;
    const z=surface(px,py),eps=0.00001,dx=(surface(px+eps,py)-surface(px-eps,py))/(2*eps),dy=(surface(px,py+eps)-surface(px,py-eps))/(2*eps);
    const n=[-dx,-dy,sign],length=Math.hypot(...n);
    P.push(px,py,sign*z);N.push(...n.map(v=>v/length));
    U.push((col+0.008+(back?1-i/cols:i/cols)*0.984)/2,(row+0.008+(1-j/rows)*0.984)/4);
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++) {
    const a=j*(cols+1)+i,b=a+cols+1;
    I.push(...(back?[a,b+1,a+1,a,b,b+1]:[a,a+1,b+1,a,b+1,b]));
  }
  return mesh(m,P,N,U,I,true);
}

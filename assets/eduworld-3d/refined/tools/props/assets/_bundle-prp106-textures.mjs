import { paintTexture, metalTexture, woodTexture, fabricTexture, drawing, PALETTE } from '../../style.mjs';
import { decal } from '../../kit.mjs';
import sharp from 'sharp';

const hex = c => '#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
const p=Object.fromEntries(Object.entries(PALETTE).map(([k,v])=>[k,hex(v)]));

// One atlas is identical across the entire bundle. Substrates on the lantern
// and balloon use their own sampled source colours, so the ink is not a white
// sticker replacing their orange paper or coral rubber.
async function atlas() {
  const navy='#344b63',gold='#dab66c',orange='#eba568',coral='#e76d60';
  const award=(title,subtitle)=>`<rect width="256" height="128" fill="${gold}"/><rect x="7" y="7" width="242" height="114" rx="9" fill="none" stroke="${navy}" stroke-width="2"/><g transform="translate(128 0) scale(0.56 1)"><text x="0" y="64" font-size="48" font-weight="bold" fill="${navy}">${title}</text><text x="0" y="103" font-size="25" fill="${navy}">${subtitle}</text></g>`;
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

// The sixth image wraps each complete curved body. Keeping the print and its
// substrate together avoids a separate rectangular decal on soft paper/rubber.
async function bodyAtlas() {
  const orange='#eba568',coral='#e76d60',ink='#a46b41';
  const spark=(x,y,r)=>`<path d="M${x} ${y-r} Q${x} ${y} ${x+r} ${y} Q${x} ${y} ${x} ${y+r} Q${x} ${y} ${x-r} ${y} Q${x} ${y} ${x} ${y-r}"/>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="256" fill="${orange}"/><rect y="256" width="512" height="256" fill="${coral}"/><g stroke="${ink}" stroke-width="0.65" opacity="0.16">${Array.from({length:40},(_,i)=>`<path d="M0 ${5+i*6.25} H512"/>`).join('')}</g><g font-family="Noto Sans CJK KR,WenQuanYi Zen Hei,sans-serif" text-anchor="middle"><g fill="${ink}"><text x="128" y="124" font-size="25" font-weight="bold">축하해요</text><text x="128" y="146" font-size="14">소원 가득</text><text x="384" y="124" font-size="23">행복한 하루</text><text x="384" y="146" font-size="14">마음을 모아요</text>${spark(60,110,7)}${spark(195,145,5)}${spark(315,142,6)}${spark(452,109,6)}</g><g fill="${p.ivory}"><text x="128" y="365" font-size="25" font-weight="bold">축하해요!</text><path d="M81 378 Q128 390 175 378" fill="none" stroke="${p.ivory}" stroke-width="1.7"/><text x="384" y="356" font-size="18">함께라서</text><text x="384" y="378" font-size="19">더 즐거워요</text>${spark(62,346,6)}${spark(194,377,5)}${spark(326,367,5)}${spark(442,346,5)}</g></g></svg>`,512,512);
}

export async function textures() {
  const metal=await metalTexture([255,255,255],{size:128,seed:106});
  // Keep the shared style's fine brushing, but reduce its contrast on these
  // palm-size awards so the flat gold stars do not look horizontally striped.
  metal.data=await sharp(metal.data).linear(0.30,178.5).jpeg({quality:86}).toBuffer();
  return [
    await paintTexture([255,255,255],{size:128,chips:1,seed:106}),
    metal,
    await woodTexture({base:[255,255,255],grain:0.045},{size:128,seed:106,marks:false}),
    await fabricTexture([255,255,255],{size:128,seed:106}),
    await atlas(),
    await bodyAtlas(),
  ];
}

export function label(m,cell,x,y,z,w,h,face='+z') {
  const p=decal(m,x,y,z,w,h,face),col=cell%2,row=Math.floor(cell/2);
  for(let i=0;i<p.uvs.length;i+=2){p.uvs[i]=(col+0.008+p.uvs[i]*0.984)/2;p.uvs[i+1]=(row+0.008+p.uvs[i+1]*0.984)/4;}
  return p;
}

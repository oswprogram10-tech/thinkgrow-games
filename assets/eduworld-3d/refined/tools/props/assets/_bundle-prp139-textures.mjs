import { PALETTE, WOODS, woodTexture, paintTexture, drawing } from '../../style.mjs';

// All six source GLBs were decoded independently. Their white baseColorFactors
// multiply COLOR_0: ivory (.8388,.7835,.6654), timber (.6308,.4564,.2747),
// and, for the three counters, frame (.3613,.4621,.4851), in linear RGB.
// These sRGB texture bases preserve those source colours on the same parts.
export const SOURCE = {
  'interior-200-writing-counter-001-v1': { ivory: [236,229,213], wood: [208,180,143], frame: [162,181,185] },
  'interior-200-writing-counter-002-v1': { ivory: [236,229,213], wood: [208,180,143], frame: [162,181,185] },
  'interior-200-writing-counter-003-v1': { ivory: [236,229,213], wood: [208,180,143], frame: [162,181,185] },
  'interior-200-mail-sorter-001-v1': { ivory: [236,229,213], wood: [208,180,143] },
  'interior-200-mail-sorter-002-v1': { ivory: [236,229,213], wood: [208,180,143] },
  'interior-200-mail-sorter-003-v1': { ivory: [236,229,213], wood: [208,180,143] },
};

const hex = c => '#' + c.map(v => v.toString(16).padStart(2,'0')).join('');
const font = 'font-family="WenQuanYi Zen Hei"';
const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${body}</svg>`;
const text = (x,y,size,body,fill=hex(PALETTE.charcoal),anchor='start') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" ${font}>${body}</text>`;

function labels() {
  let s = `<rect width="512" height="512" fill="${hex(PALETTE.ivory)}"/>`;
  for (let i=0;i<32;i++) {
    const x=(i%4)*128,y=Math.floor(i/4)*64;
    s += `<rect x="${x+3}" y="${y+5}" width="122" height="54" rx="5" fill="${hex(PALETTE.ivory)}" stroke="${hex(PALETTE.brass)}" stroke-width="3"/>`;
    if (i<2) s += text(x+64,y+40,24,i===0?'우편 분류':'민원 작성',hex(PALETTE.navy),'middle');
    else {
      s += text(x+41,y+43,34,String(i-1).padStart(2,'0'),hex(PALETTE.navy),'middle');
      s += text(x+94,y+38,16,'우편함',hex(PALETTE.charcoal),'middle');
    }
    for (const dx of [9,119]) s += `<circle cx="${x+dx}" cy="${y+32}" r="2.4" fill="${hex(PALETTE.steel)}"/>`;
  }
  return drawing(svg(s),512,512);
}

function stationery() {
  let s=`<rect width="512" height="512" fill="${hex(PALETTE.ivory)}"/>`;
  // An actual, legible form rather than random decorative lines.
  s += text(128,39,28,'민원 신청서',hex(PALETTE.navy),'middle');
  s += text(22,67,12,'아래 내용을 또박또박 적어 주세요.');
  for (const [k,label] of ['이름','주소','연락처','신청 내용'].entries()) {
    const y=84+k*43;
    s+=`<rect x="18" y="${y}" width="220" height="43" fill="none" stroke="${hex(PALETTE.warmGrey)}" stroke-width="2"/>`;
    s+=text(26,y+26,14,label);
    s+=`<path d="M88 ${y}v43" stroke="${hex(PALETTE.warmGrey)}" fill="none"/>`;
  }
  s+=text(128,290,14,'작성 후 안내 창구에 제출해 주세요.',hex(PALETTE.navy),'middle');
  for (let n=0;n<2;n++) {
    const y=n*160,bg=n?PALETTE.sand:PALETTE.ivory;
    s+=`<rect x="256" y="${y}" width="256" height="160" fill="${hex(bg)}"/>`;
    s+=`<path d="M266 ${y+12}l118 69 118-69M266 ${y+149}l82-57m154 57-82-57" fill="none" stroke="${hex(PALETTE.warmGrey)}" stroke-width="2"/>`;
    s+=`<rect x="464" y="${y+16}" width="28" height="34" rx="2" fill="${hex(n?PALETTE.clay:PALETTE.sage)}" stroke="${hex(PALETTE.ivory)}" stroke-dasharray="3 2"/>`;
    s+=text(478,y+39,12,'우표',hex(PALETTE.ivory),'middle');
    s+=`<circle cx="443" cy="${y+51}" r="17" fill="none" stroke="${hex(PALETTE.warmGrey)}" stroke-width="1.5"/>`;
    s+=`<path d="M451 ${y+44}l43-8m-42 15 43-8m-42 15 42-8" fill="none" stroke="${hex(PALETTE.warmGrey)}" stroke-width="1.6"/>`;
    s+=text(378,y+111,16,n?'행정실 귀중':'받는 분',hex(PALETTE.charcoal),'middle');
    s+=`<path d="M326 ${y+126}h112m-112 10h84" stroke="${hex(PALETTE.warmGrey)}" stroke-width="2"/>`;
    for(let k=0;k<5;k++)s+=`<rect x="${273+k*11}" y="${y+20}" width="8" height="11" fill="none" stroke="${hex(PALETTE.clay)}"/>`;
  }
  s+=`<rect x="0" y="320" width="256" height="192" fill="${hex(PALETTE.ivory)}"/>`;
  s+=text(128,361,28,'사용 안내',hex(PALETTE.navy),'middle');
  s+=text(128,401,17,'신청서는 한 장씩',hex(PALETTE.charcoal),'middle');
  s+=text(128,434,17,'펜은 제자리에',hex(PALETTE.charcoal),'middle');
  s+=text(128,483,16,'감사합니다',hex(PALETTE.clay),'middle');
  s+=`<rect x="256" y="320" width="256" height="192" fill="${hex(PALETTE.cream)}"/>`;
  s+=text(281,355,19,'분류표',hex(PALETTE.navy));
  for(let k=0;k<5;k++)s+=`<path d="M278 ${374+k*23}h208" stroke="${hex(PALETTE.warmGrey)}" stroke-width="1.2"/>`;
  s+=text(281,391,13,'접수 · 발송 · 보관');
  return drawing(svg(s),512,512);
}

export async function surfaces(short) {
  const c=SOURCE[short];
  if(!c) throw new Error(`No independently sampled source colours for ${short}`);
  return {
    materials: [
      {name:'Original warm tan timber',texture:0},
      {name:'Original ivory laminate',texture:1},
      {name:'Original blue-grey powder coat',texture:2},
      {name:'Brass edged Korean label holders',texture:3},
      {name:'Forms and addressed envelopes',texture:4},
      {name:'Paper edges',color:[...PALETTE.ivory.map(x=>x/255),1]},
      {name:'Rubber and pen nibs',color:[...PALETTE.charcoal.map(x=>x/255),1]},
      {name:'Steel hardware',color:[...PALETTE.steel.map(x=>x/255),1]},
      {name:'Folder sage',color:[...PALETTE.sage.map(x=>x/255),1]},
      {name:'Folder clay',color:[...PALETTE.clay.map(x=>x/255),1]},
      {name:'Binding twine',color:[...PALETTE.sand.map(x=>x/255),1]},
    ],
    textures: [
      await woodTexture({...WOODS.oak,base:c.wood,grain:0.012},{size:256,seed:139,marks:true}),
      await paintTexture(c.ivory,{size:128,seed:141,chips:0.999,under:c.ivory}),
      await paintTexture(c.frame || SOURCE['interior-200-writing-counter-001-v1'].frame,{size:128,seed:143,chips:0.998}),
      await labels(), await stationery(),
    ],
  };
}

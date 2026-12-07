// Each learner's colours were read independently from its original GLB COLOR_0.
// The original white material factors carry the colours; they are not the surface colours.
import { cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, fabricTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';
import makeMeasuredBody from './_bundle-prp198-body.mjs';

const ORIGINAL = {
  'c132-middle-school-learner-001-v1': {
    skin:[.491021,.262251,.165132],shirt:[.462077,.597202,.651406],hair:[.165132,.149960,.127438],helper:false,
  },
  'c132-middle-school-learner-002-v1': {
    skin:[.584078,.300544,.171441],shirt:[.672443,.491021,.577580],hair:[.258183,.144128,.080220],helper:true,
  },
  'c132-upper-primary-learner-001-v1': {
    skin:[.830770,.610496,.434154],shirt:[.462077,.597202,.651406],hair:[.376262,.258183,.162029],helper:false,
  },
  'c132-upper-primary-learner-002-v1': {
    skin:[.799103,.502886,.318547],shirt:[.672443,.491021,.577580],hair:[.119538,.086500,.072272],helper:true,
  },
  'c132-early-primary-learner-001-v1': {
    skin:[.396755,.187821,.109462],shirt:[.462077,.597202,.651406],hair:[.076185,.070360,.064803],helper:false,
  },
  'c132-early-primary-learner-002-v1': {
    skin:[.686685,.412543,.262251],shirt:[.672443,.491021,.577580],hair:[.165132,.149960,.127438],helper:true,
  },
};
// These values were also checked in every original, including its equipment primitive.
const COMMON={pupil:[.097587,.149960,.194618],trouser:[.097587,.149960,.194618],
  ivory:[.854993,.799103,.686685],frame:[.332452,.428690,.462077]};
const M={SKIN:0,SHIRT:1,TROUSER:2,HAIR:3,IVORY:4,FRAME:5,PUPIL:6,PRINT:7,TASKSAGE:8,TASKPINK:9};
const color=rgb=>[...rgb,1];
const srgbLinear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
// Neutralize the shared off-white texture carrier so it does not dull or yellow the source hue.
const textureColor=rgb=>[...rgb.map((v,i)=>v/srgbLinear(PALETTE.white[i]/255)),1];
const linearHex=rgb=>'#'+rgb.map(v=>{
  const s=v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055;
  return Math.max(0,Math.min(255,Math.round(s*255))).toString(16).padStart(2,'0');
}).join('');

function link(mat,a,b,radius,seg=8){
  const v=b.map((n,k)=>n-a[k]),length=Math.hypot(...v);
  const p=cylinder(mat,0,0,0,radius,length,{axis:'y',seg,bevel:radius*.12,res:1,uv:.2});
  return transform(p,{rotX:Math.atan2(v[2],Math.hypot(v[0],v[1]))*180/Math.PI,
    rotZ:-Math.atan2(v[0],v[1])*180/Math.PI,move:a.map((n,k)=>(n+b[k])/2)});
}

// Retain the earlier attempt's short Korean learning cards and friendly backpack labels.
async function printAtlas(look){
  const bg=linearHex(look.ivory),ink=linearHex([.17,.24,.28]),line=linearHex(look.frame),accent=linearHex(look.shirt);
  const tile=(x,y,title,sub,helper=false)=>`<g transform="translate(${x},${y})">
    <rect x="4" y="4" width="248" height="248" rx="20" fill="${bg}" stroke="${line}" stroke-width="5"/>
    <rect x="17" y="17" width="222" height="41" rx="11" fill="${accent}" opacity=".95"/>
    <text x="128" y="45" font-family="WenQuanYi Zen Hei" font-size="25" font-weight="bold" text-anchor="middle" fill="${ink}">${title}</text>
    <text x="128" y="83" font-family="WenQuanYi Zen Hei" font-size="18" text-anchor="middle" fill="${ink}">${sub}</text>
    ${helper?`<path d="M204 73l5 10 11 2-8 7 2 11-10-5-10 5 2-11-8-7 11-2z" fill="${line}"/>`:''}
    <path d="M31 111h194M31 148h194M31 185h194" stroke="${line}" stroke-width="5" stroke-linecap="round" opacity=".9"/>
    <path d="M31 214h118" stroke="${accent}" stroke-width="5" stroke-linecap="round"/></g>`;
  const tag=(x,y,title,sub)=>`<g transform="translate(${x},${y})">
    <rect x="4" y="4" width="248" height="248" rx="22" fill="${bg}" stroke="${line}" stroke-width="6"/>
    <circle cx="128" cy="79" r="35" fill="${accent}"/>
    <path d="M112 79h32m-16-16v32" stroke="${bg}" stroke-width="8" stroke-linecap="round"/>
    <text x="128" y="158" font-family="WenQuanYi Zen Hei" font-size="31" font-weight="bold" text-anchor="middle" fill="${ink}">${title}</text>
    <text x="128" y="197" font-family="WenQuanYi Zen Hei" font-size="19" text-anchor="middle" fill="${ink}">${sub}</text></g>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    ${tile(0,0,'학습 기록','오늘도 한 걸음씩')}${tile(256,0,'안내 도우미','함께 찾아요!',true)}
    ${tag(0,256,'책가방','내 소중한 책')}${tag(256,256,'도움 친구','반갑게 인사해요')}</svg>`,512,512);
}

function sticker(tile,x,y,z,w,h,facing='+z'){
  const p=decal(M.PRINT,x,y,z,w,h,facing),ox=tile%2,oy=Math.floor(tile/2),gutter=2;
  for(let i=0;i<p.uvs.length;i+=2){
    p.uvs[i]=(ox*256+gutter+p.uvs[i]*(256-gutter*2))/512;
    p.uvs[i+1]=(oy*256+gutter+p.uvs[i+1]*(256-gutter*2))/512;
  }
  return p;
}

export default async function make(row){
  if(!ORIGINAL[row.short])throw new Error('Unknown prp198 learner: '+row.short);
  const look={...COMMON,...ORIGINAL[row.short]};
  const materials=[
    {name:'Original skin tone',color:color(look.skin)},
    {name:'Original shirt colour',color:textureColor(look.shirt),texture:0},
    {name:'Original navy trousers and shoes',color:textureColor(look.trouser),texture:0},
    {name:'Original hair colour',color:textureColor(look.hair),texture:1},
    {name:'Original warm ivory bag and paper',color:textureColor(look.ivory),texture:1},
    {name:'Original blue-gray webbing and clips',color:textureColor(look.frame),texture:2},
    {name:'Original dark eyes',color:color(look.pupil)},
    {name:'Korean student labels',texture:3},
    {name:'Original early-primary sage task square',color:textureColor([.533276,.603827,.396755]),texture:1},
    {name:'Original early-primary pink task square',color:textureColor([.672443,.491021,.577580]),texture:1},
  ];
  const textures=[await fabricTexture(PALETTE.white,{seed:198,size:128}),
    await paintTexture(PALETTE.white,{seed:198,size:128,chips:1}),
    await metalTexture(PALETTE.white,{seed:198,size:128}),await printAtlas(look)];
  makeMeasuredBody(row,look,M,sticker,link);
  return {materials,textures,bake:{strength:.18,far:.20,rays:32}};
}

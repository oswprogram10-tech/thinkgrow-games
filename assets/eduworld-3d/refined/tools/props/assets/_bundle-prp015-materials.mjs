import { PALETTE, paintTexture, metalTexture, concreteTexture, drawing } from '../../style.mjs';

export const M = { ground:0, teal:1, ivory:2, metal:3, print:4, glass:5, navy:6, rubber:7, butter:8, mint:9, white:10, clay:11, brass:12 };
export const TILES = {
  dme:[0,0,128,64], loc:[128,0,128,64], gp:[256,0,128,64], vor:[384,0,128,64],
  bridge:[0,64,128,64], caution:[128,64,128,64], status:[256,64,128,64], serial:[384,64,128,64],
  fan:[0,128,128,128], vent:[128,128,128,128], hatch:[256,128,128,128], control:[384,128,128,128],
  header:[128,256,256,64], number2:[0,256,128,64], number3:[384,256,128,64],
  safety:[0,320,256,64], number:[256,320,128,64], arrow:[384,320,128,64],
  radome:[0,384,128,128], drain:[128,384,128,128], hazard:[256,384,128,128], access:[384,384,128,128],
};
const hex = c => '#'+c.map(x=>x.toString(16).padStart(2,'0')).join('');
const C = Object.fromEntries(Object.entries(PALETTE).map(([k,v])=>[k,hex(v)]));

function atlasSVG() {
  const tiles=[];
  const add=(key,s)=>{const[x,y,w,h]=TILES[key];tiles.push(`<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${s}</svg>`);};
  const text=(x,y,s,size=18,fill=C.navy)=>`<text x="${x}" y="${y}" fill="${fill}" text-anchor="middle" font-family="WenQuanYi Zen Hei, sans-serif" font-weight="bold" font-size="${size}">${s}</text>`;
  const rect=(x,y,w,h,fill,rx=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
  const sign=(en,ko)=>rect(0,0,128,64,C.ivory)+`<rect x="3" y="3" width="122" height="58" rx="6" fill="none" stroke="${C.teal}" stroke-width="3"/>`+text(64,29,en,25)+text(64,51,ko,17);
  add('dme',sign('DME','거리 측정'));
  add('loc',sign('ILS · LOC','방향 안내'));
  add('gp',sign('ILS · GP','착륙 안내'));
  add('vor',sign('VOR','항행 안내'));
  add('bridge',sign('가동교','구동 장치'));
  add('caution',rect(0,0,128,64,C.butter)+`<path d="M24 9L43 45H5Z" fill="${C.clay}"/>`+text(24,38,'!',25,C.ivory)+text(86,27,'접근',19)+text(86,50,'주의',19));
  add('status',rect(0,0,128,64,C.navy)+text(64,23,'정상 작동',19,C.ivory)+`<circle cx="23" cy="43" r="6" fill="${C.mint}"/><circle cx="43" cy="43" r="6" fill="${C.butter}"/>`+text(91,48,'ON',17,C.ivory));
  add('serial',rect(0,0,128,64,C.ivory)+text(64,24,'시설 점검',19)+text(64,47,'점검 완료',15,C.teal)+`<path d="M9 56H119" stroke="${C.navy}" stroke-width="2"/>`);
  let fan=rect(0,0,128,128,C.ivory)+`<circle cx="64" cy="64" r="59" fill="${C.charcoal}"/>`;
  for(let i=0;i<5;i++)fan+=`<path d="M64 64C77 38 98 35 108 48C110 67 84 76 64 64Z" fill="${C.steel}" transform="rotate(${i*72} 64 64)"/>`;
  for(const r of[22,37,51,59])fan+=`<circle cx="64" cy="64" r="${r}" stroke="${C.navy}" stroke-width="3" fill="none"/>`;
  for(let i=0;i<8;i++){const a=i*Math.PI/4;fan+=`<path d="M64 64L${64+59*Math.cos(a)} ${64+59*Math.sin(a)}" stroke="${C.navy}" stroke-width="2"/>`;}
  fan+=`<circle cx="64" cy="64" r="12" fill="${C.ivory}"/><circle cx="64" cy="64" r="4" fill="${C.teal}"/>`;
  add('fan',fan);
  let vent=rect(0,0,128,128,C.cream);
  for(let i=0;i<10;i++)vent+=rect(10,8+i*11,108,6,C.navy,3)+rect(11,7+i*11,106,2,C.white,1);
  add('vent',vent);
  let hatch=rect(0,0,128,128,C.steel)+`<rect x="7" y="7" width="114" height="114" rx="7" stroke="${C.navy}" fill="none" stroke-width="2"/>`;
  for(const x of[15,113])for(const y of[15,113])hatch+=`<circle cx="${x}" cy="${y}" r="4" fill="${C.navy}"/><path d="M${x-2} ${y}H${x+2}" stroke="${C.white}"/>`;
  hatch+=text(64,57,'점검구',20)+rect(44,77,40,10,C.charcoal,4)+rect(49,77,30,4,C.ivory,2);
  add('hatch',hatch);
  add('control',rect(0,0,128,128,C.navy)+rect(9,8,110,44,C.teal,5)+text(64,35,'작동 준비',19,C.ivory)+`<circle cx="28" cy="78" r="11" fill="${C.mint}"/><circle cx="64" cy="78" r="11" fill="${C.butter}"/><circle cx="100" cy="78" r="11" fill="${C.clay}"/>`+text(64,113,'운전  정지  수동',12,C.ivory));
  add('header',rect(0,0,256,64,C.navy)+text(128,43,'승강장 안전문',32,C.ivory));
  add('safety',rect(0,0,256,64,C.butter)+`<path d="M24 13L44 49H4Z" fill="${C.clay}"/>`+text(24,43,'!',25,C.ivory)+text(147,43,'끼임 주의',35));
  add('number',rect(0,0,128,64,C.navy)+text(64,49,'01',53,C.ivory));
  add('number2',rect(0,0,128,64,C.navy)+text(64,49,'02',53,C.ivory));
  add('number3',rect(0,0,128,64,C.navy)+text(64,49,'03',53,C.ivory));
  add('arrow',rect(0,0,128,64,C.ivory)+`<path d="M11 32H48M27 15L10 32L27 49M80 32H117M101 15L118 32L101 49" fill="none" stroke="${C.teal}" stroke-width="7" stroke-linejoin="round"/>`);
  add('radome',rect(0,0,128,128,C.ivory)+`<path d="M0 63H128" stroke="${C.sand}" stroke-width="3"/><path d="M5 67H123" stroke="${C.cream}" stroke-width="2"/>`+text(64,101,'VOR',14,C.teal)+text(64,115,'항행 안내',7));
  let drain=rect(0,0,128,128,C.steel)+`<rect x="3" y="3" width="122" height="122" rx="7" fill="none" stroke="${C.navy}" stroke-width="4"/>`;
  for(let i=0;i<12;i++)drain+=rect(11,10+i*9,106,5,C.charcoal,2);
  add('drain',drain);
  let hazard=rect(0,0,128,128,C.butter);
  for(let x=-128;x<256;x+=32)hazard+=`<path d="M${x} 0L${x+64} 128H${x+80}L${x+16} 0Z" fill="${C.navy}"/>`;
  add('hazard',hazard);
  add('access',rect(0,0,128,128,C.navy)+`<circle cx="59" cy="21" r="10" fill="${C.ivory}"/><path d="M57 42V75H91L106 106M57 52H83M43 63A30 30 0 1 0 78 104" fill="none" stroke="${C.ivory}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${C.ivory}"/>${tiles.join('')}</svg>`;
}

export async function makeMaterials() {
  const glass=`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="256"><rect width="128" height="256" fill="${C.teal}"/><path d="M0 164L113 0H128V32L0 218Z" fill="${C.mint}"/><path d="M3 256L128 75V86L10 256Z" fill="${C.mint}"/><path d="M4 0V256M124 0V256" stroke="${C.sky}" stroke-width="2"/></svg>`;
  return {
    materials:[
      {name:'Warm sand concrete',texture:0},{name:'Teal powder coating',texture:1,color:[...PALETTE.sky.map(v=>v/255),1]},{name:'Ivory enamel',texture:2},
      {name:'Brushed fittings',texture:3},{name:'Shared Korean service atlas',texture:4},{name:'Opaque mint safety glass',texture:5},
      ...['navy','charcoal','butter','mint','white','clay','brass'].map(k=>({name:k,color:[...PALETTE[k].map(v=>v/255),1]})),
    ],
    textures:[
      await concreteTexture(PALETTE.sand,{size:128,seed:15015}),
      await paintTexture(PALETTE.teal,{size:128,seed:15016,chips:.992,under:PALETTE.steel}),
      await paintTexture(PALETTE.ivory,{size:128,seed:15017,chips:.997,under:PALETTE.cream}),
      await metalTexture(PALETTE.steel,{size:64,seed:15018}),
      await drawing(atlasSVG(),512,512),await drawing(glass,128,256),
    ],
  };
}

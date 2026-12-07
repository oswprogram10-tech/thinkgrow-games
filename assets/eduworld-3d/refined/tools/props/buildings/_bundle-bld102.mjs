// The C17 hotel bundle shares an unchanged podium / glazed tower / posted canopy.
// B keeps its offset five-storey tower and the original small hipped roof pavilion.
import { box, roundedBox, cylinder, decal, allParts } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture, tileTexture, roofTexture } from '../../style.mjs';

const TOWERS = {
  '02-a': [-2.5481, 2.5481, -2.796, 1.246],
  '02-b': [-3.13075, 1.91885, -2.5458, 0.9958],
  '03-a': [-2.8137, 2.8137, -2.5853, 1.0353],
  '03-b': [-3.46406, 2.12314, -2.36352, 0.81352],
};
const PAVILIONS = {
  '02-b': [-2.37034, 0.55843, -1.97602, 0.32602],
  '03-b': [-2.59075, 0.64982, -1.85754, 0.20754],
};
const rgb = (c, a = 1) => [...c.map(v => v / 255), a];
const linear = c => c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });

let sharedTextures;
async function textures() {
  if (!sharedTextures) {
    const headings = [
      ['도심 대형호텔', '#427e77'], ['도심 대형호텔', '#526780'],
      ['부티크호텔', '#aa6f56'], ['부티크호텔', '#706681'],
    ].map(([text, color], i) => `<rect x="0" y="${48*i}" width="512" height="48" fill="${color}"/><rect x="5" y="${48*i+4}" width="502" height="40" rx="3" fill="none" stroke="#e6ca8d" stroke-width="2"/><text x="256" y="${48*i+34}" font-size="32" fill="#fff6df" text-anchor="middle">${text}</text>`).join('');
    const labels = ['12-3', '영업중', '안내', '직원 출입', '프런트', '라운지', 'HOTEL ★★★', '환영합니다'];
    const small = labels.map((text, i) => {
      const x = (i % 4) * 128, y = 192 + Math.floor(i / 4) * 32;
      return `<rect x="${x}" y="${y}" width="128" height="32" fill="${i===1?'#427e77':'#fff4d9'}"/><rect x="${x+2}" y="${y+2}" width="124" height="28" rx="3" fill="none" stroke="#b89a60"/><text x="${x+64}" y="${y+23}" font-size="${i===6?16:20}" fill="${i===1?'#fff4d9':'#4d5c63'}" text-anchor="middle">${text}</text>`;
    }).join('');
    sharedTextures = [
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><g font-family="WenQuanYi Zen Hei">${headings}${small}</g></svg>`, 512, 256),
      await woodTexture('oak', { size:128, seed:102, marks:false }),
      await tileTexture(P.sand, { size:128, count:4, seed:102 }),
      await roofTexture(P.navy, { size:128, rows:8, seed:102 }),
    ];
  }
  return sharedTextures;
}

function atlas(material, x, y, z, w, h, region, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing);
  const [u, v, rw, rh] = region;
  p.uvs = p.uvs.map((value, i) => (i % 2 ? v + value*rh : u + value*rw));
  return p;
}
function label(material, x, y, z, w, h, index, facing = '+z') {
  return atlas(material, x, y, z, w, h, [(index%4)/4, (192+Math.floor(index/4)*32)/256, .25, .125], facing);
}
function hip(material, bounds, eave, peak) {
  const [x0,x1,z0,z1] = bounds, z = (z0+z1)/2, q = (x1-x0)/4;
  const a=[x0,eave,z1], b=[x1,eave,z1], c=[x1,eave,z0], d=[x0,eave,z0];
  const r=[x0+q,peak,z], s=[x1-q,peak,z];
  const triangles=[[a,b,s],[a,s,r],[b,c,s],[c,d,r],[c,r,s],[d,a,r]];
  const positions=[], normals=[], uvs=[], indices=[];
  for(const tri of triangles) {
    const u=tri[1].map((v,k)=>v-tri[0][k]), v=tri[2].map((v,k)=>v-tri[0][k]);
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]], length=Math.hypot(...n);
    for(const p of tri) { indices.push(indices.length); positions.push(...p); normals.push(...n.map(k=>k/length)); uvs.push(p[0]/1.5,p[2]/1.5); }
  }
  allParts().push({material,positions,normals,uvs,indices,box:{min:[x0,eave,z0],max:[x1,peak,z1]}});
}

export default async function make(row) {
  const {w:W,d:D,h:H} = row;
  const boutique = row.short.includes('-03-'), large = row.short.includes('-b-');
  const key = `${boutique?'03':'02'}-${large?'b':'a'}`;
  const [x0,x1,z0,z1] = TOWERS[key], tw=x1-x0, td=z1-z0, tx=(x0+x1)/2, tz=(z0+z1)/2;
  const top=large?9.87:6.97, floors=large?5:3;
  const bw=W-.5, bd=D-1.75, front=D/2-1.5, back=-D/2+.25, canopy=bw*.7;
  const M = {wall:0,trim:1,glass:2,roof:3,canopy:4,wood:5,metal:6,accent:7,sign:8,step:9,dark:10,light:11,leaf:12,pot:13,curtain:14,pane:15,hip:16};
  const wall = boutique ? (large?P.lilac:P.peach) : (large?P.sky:P.cream);
  const accent = boutique ? (large?P.navy:P.clay) : (large?P.navy:P.teal);
  const materials = [
    {name:'Smooth pastel hotel render',color:rgb(wall)},
    {name:'Ivory stone frames',color:rgb(P.ivory)},
    {name:'Original flat jade glazing',color:[88/255,159/255,142/255,1]},
    {name:'Slate flat roof',color:[.15,.23,.26,1]},
    {name:'Terracotta entrance canopy',color:[...linear(P.clay),1]},
    {name:'Oak joinery and benches',texture:1},
    {name:'Matte brass hardware',color:rgb(P.brass)},
    {name:'Variant accent',color:rgb(accent)},
    {name:'Shared Korean hotel sign atlas',texture:0},
    {name:'Limestone threshold tiles',texture:2},
    {name:'Deep teal door and fan recess',color:[35/255,67/255,58/255,1]},
    {name:'Warm lamps and room objects',color:rgb(P.butter)},
    {name:'Sage planting',color:rgb(P.sage)},
    {name:'Clay planters',color:[...linear(P.clay),1]},
    {name:'Curtains behind glazing',color:rgb(large?P.blush:P.cream)},
    {name:'Clean jade overlay panes',color:[88/255,159/255,142/255,.46],alpha:'blend'},
    {name:'Pavilion roof tiles',texture:3},
  ];
  const slab=(m,cx,y,cz,w,h,d)=>box(m,cx,y,cz,w,h,d);
  const soft=(m,x,y,z,w,h,d,r=.025)=>roundedBox(m,x,y,z,w,h,d,r,{res:10,seg:1});
  function framedWindow(x,y,z,w,h,facing='+z',rooms=true) {
    const side=facing.endsWith('x'), sign=facing.startsWith('-')?-1:1;
    const face=(m,u,v,n,ww,hh,dd)=>side?slab(m,x+sign*n,y+v,z+u,dd,hh,ww):slab(m,x+u,y+v,z+sign*n,ww,hh,dd);
    face(M.glass,0,0,.015,w,h,.028);
    if(rooms) {
      face(M.curtain,-w*.34,.04,.039,w*.14,h*.85,.014);
      face(M.curtain,w*.35,.04,.039,w*.12,h*.85,.014);
      face(M.light,w*.12,-h*.25,.044,w*.22,h*.1,.018);
      face(M.pane,0,0,.062,w-.025,h-.025,.008);
    }
    for(const u of [-w/2,w/2]) face(M.trim,u,0,.055,.045,h+.065,.075);
    for(const v of [-h/2,h/2]) face(M.trim,0,v,.055,w+.045,.055,.075);
    face(M.trim,0,-h/2-.052,.075,w+.15,.055,.15);
  }
  function planter(x,z,size=.38,y=0) {
    soft(M.pot,x,y+size*.48,z,size,size*.96,size,.03);
    slab(M.dark,x,y+size*.97,z,size*.82,.025,size*.82);
    for(const [dx,dz,dy] of [[-.09,0,.08],[.1,.04,.14],[0,-.07,.24]]) {
      soft(M.leaf,x+dx,y+size+dy,z+dz,size*.58,size*.7,size*.55,.055);
    }
  }
  function lamp(x,z,facing='+z',y=1.85) {
    const side=facing.endsWith('x'), sign=facing.startsWith('-')?-1:1;
    if(side) { slab(M.metal,x+sign*.035,y,z,.07,.28,.14); soft(M.light,x+sign*.10,y,z,.14,.18,.13,.02); }
    else { slab(M.metal,x,y,z+sign*.035,.14,.28,.07); soft(M.light,x,y,z+sign*.10,.13,.18,.14,.02); }
  }
  function door(x,z,facing='+z',rear=false) {
    const s=facing==='-z'?-1:1, w=rear?.82:1.02, h=rear?1.8:1.72, y=.18+h/2;
    slab(M.dark,x,y,z+s*.027,w,h,.055);
    for(const dx of [-w/2,w/2]) slab(M.trim,x+dx,y,z+s*.052,.055,h+.09,.08);
    slab(M.trim,x,.18+h+.02,z+s*.052,w+.11,.065,.08);
    if(!rear) {
      for(const dx of [-w*.25,w*.25]) {
        slab(M.glass,x+dx,y+.12,z+s*.064,w*.42,h*.76,.024);
        slab(M.pane,x+dx,y+.12,z+s*.081,w*.40,h*.74,.008);
      }
      slab(M.metal,x,y,z+s*.103,.023,h,.027);
      for(const dx of [-.1,.1]) slab(M.metal,x+dx,1.03,z+s*.125,.025,.32,.035);
      label(M.sign,x,.71,z+s*.105,.39,.1,1,facing);
    } else {
      slab(M.accent,x,.51,z+s*.065,w*.78,.48,.04);
      slab(M.metal,x+w*.29,1.04,z+s*.094,.035,.2,.035);
      label(M.sign,x,1.54,z+s*.064,.54,.135,3,facing);
    }
    slab(M.step,x,.09,z+s*.12,w+.25,.18,.23);
  }

  // Podium and exact original-sized ledges. No surrounding base plate.
  slab(M.step,0,.1,-.625,W-.35,.16,D-1.6);
  slab(M.wall,0,1.33,-.625,bw,2.3,bd);
  slab(M.trim,0,.28,front+.012,bw,.1,.025);
  for(const sx of [-1,1]) {
    slab(M.trim,sx*(W/2-.05),2.62,-.625,.1,.28,D-1.35);
    slab(M.trim,sx*(bw/2-.09),1.34,front+.035,.13,2.28,.07);
  }
  for(const z of [-D/2+.05,D/2-1.3]) slab(M.trim,0,2.62,z,W-.1,.28,.1);
  slab(M.roof,0,2.545,-.625,W-.1,.13,D-1.35);

  // Glazed tower, slab bands, and the original thin front mullions.
  slab(M.step,tx,2.54,tz,tw+.15,.16,td+.15);
  slab(M.glass,tx,(2.62+top)/2,tz,tw,top-2.62,td);
  for(let floor=1;floor<=floors;floor++) {
    const y=2.62+floor*1.45;
    slab(M.trim,tx,y+.04,tz,tw+.06,.08,td+.06);
  }
  for(const sx of [-1,1]) slab(M.trim,(sx<0?x0-.2:x1+.2),top+.14,tz,.1,.28,td+.4);
  for(const z of [z0-.2,z1+.2]) slab(M.trim,tx,top+.14,z,tw+.4,.28,.1);
  slab(M.roof,tx,top+.065,tz,tw+.4,.13,td+.4);
  const frontBars=Array.from({length:5},(_,i)=>x0+.15+i*(tw-.3)/4);
  for(const x of frontBars) slab(M.trim,x,(2.62+top)/2,z1+.07,.055,top-2.62,.045);
  // Framed rear and side bays retain a quiet, clean glass surface.
  for(const z of [z0,z1]) {
    const s=z===z0?-1:1;
    for(const x of frontBars) {
      if(s<0) slab(M.trim,x,(2.62+top)/2,z-.03,.055,top-2.62,.06);
      for(let f=0;f<floors;f++) {
        if(x===frontBars[4]) continue;
        const center=x+(tw-.3)/8, y=2.62+f*1.45+.73;
        slab(M.curtain,center-(tw-.3)/8+.12,y,z+s*.018,.12,1.14,.021);
        if((f+frontBars.indexOf(x))%2===0) slab(M.light,center+.16,y-.32,z+s*.028,.28,.12,.02);
        slab(M.pane,center,y,z+s*.041,(tw-.3)/4-.055,1.31,.012);
      }
    }
  }
  for(const x of [x0,x1]) {
    const s=x===x0?-1:1;
    for(let i=0;i<=2;i++) slab(M.trim,x+s*.032,(2.62+top)/2,z0+.09+i*(td-.18)/2,.064,top-2.62,.055);
    for(let f=0;f<floors;f++) for(let i=0;i<2;i++) {
      const z=z0+.09+(i+.5)*(td-.18)/2,y=2.62+f*1.45+.73;
      slab(M.curtain,x+s*.018,y,z-(td-.18)/4+.17,.02,1.14,.18);
      slab(M.pane,x+s*.043,y,z,.012,1.31,(td-.18)/2-.055);
    }
  }
  if(large) {
    const [a,b,c,d]=PAVILIONS[key], cx=(a+b)/2,cz=(c+d)/2;
    slab(M.step,cx,10.02,cz,b-a+.15,.16,d-c+.15);
    slab(M.wall,cx,10.7,cz,b-a,1.2,d-c);
    hip(M.hip,[a-.2,b+.2,c-.2,d+.2],11.3,12);
    slab(M.roof,cx,11.98,cz,(b-a+.4)/2,.04,.09);
    for(const z of [c-.2,d+.2]) slab(M.roof,cx,11.3,z,b-a+.4,.12,.1);
    for(const x of [a-.2,b+.2]) slab(M.roof,x,11.3,cz,.1,.12,d-c+.4);
    framedWindow(cx,10.69,d,.85,.56,'+z',false);
  }

  // Original full-depth terracotta porch and exactly 10 cm supporting posts.
  slab(M.canopy,0,2.215,D/2-.75,canopy,.13,1.5);
  // Narrow fabric piping enriches the awning without changing its orange mass.
  for(const fraction of [-.34,-.12,.12,.34]) decal(M.trim,canopy*fraction,2.284,D/2-.75,.095,1.34,'up');
  for(const s of [-1,1]) {
    slab(M.wood,s*(canopy/2-.1),1.075,D/2-.1,.1,2.15,.1);
    slab(M.metal,s*(canopy/2-.1),.075,D/2-.1,.13,.15,.13);
    slab(M.wood,s*(canopy/2-.1),2.075,D/2-.39,.1,.15,.58);
  }
  slab(M.accent,0,2.43,D/2-.055,canopy*.95,.29,.09);
  for(const x of [-canopy*.3,canopy*.3]) slab(M.metal,x,2.34,D/2-.12,.035,.16,.12);
  atlas(M.sign,0,2.43,D/2-.006,canopy*.93,.275,[0,(boutique?96:0)/256+(large?48/256:0),1,48/256]);
  door(row.entrance?.x || 0,front);
  slab(M.step,0,.05,front+.34,1.14,.1,.42);
  slab(M.step,0,.035,D/2-.54,1.05,.07,1.08);
  label(M.sign,0,.073,D/2-.43,.54,.135,7,'up');
  lamp(-.77,front+.008);
  lamp(.77,front+.008);
  label(M.sign,bw/2-.37,1.82,front+.012,.38,.115,0);
  const lobbyWidth=Math.min(1.58,bw*.235), lobbyX=bw*.295;
  for(const x of [-lobbyX,lobbyX]) framedWindow(x,1.31,front+.014,lobbyWidth,1.08);
  label(M.sign,-lobbyX,1.6,front+.09,.68,.17,6);
  label(M.sign,lobbyX,1.02,front+.09,.55,.1375,boutique?5:4);
  for(const side of [-1,1]) for(const z of [back+.9,back+2.4]) framedWindow(side*bw/2,1.38,z,.77,.84,side<0?'-x':'+x');
  door(.2,back,'-z',true);
  lamp(-.48,back,'-z');
  for(const x of [-bw*.29,bw*.30]) framedWindow(x,1.45,back-.006,1.05,.76,'-z');

  // Wall-mounted AC units with visible brackets and matte fan grilles.
  for(const side of [-1,1]) {
    const x=side*(bw/2+.105),z=back+1.75,y=1.8;
    slab(M.trim,x,y,z,.19,.44,.64);
    cylinder(M.dark,x+side*.103,y,z,.165,.012,{axis:'x',seg:8,res:1});
    for(let j=-2;j<=2;j++) slab(M.metal,x+side*.116,y+j*.052,z,.014,.015,.29);
    for(const dz of [-.23,.23]) slab(M.metal,x-side*.02,y-.26,z+dz,.23,.06,.05);
    slab(M.trim,side*(bw/2+.028),1.4,z+.4,.048,.65,.045);
  }
  // Rainwater pipes terminate at grade and are attached at regular collars.
  for(const x of [-bw/2+.1,bw/2-.1]) {
    cylinder(M.accent,x,1.32,back-.065,.034,2.48,{seg:8,res:3});
    for(const y of [.4,1.23,2.14]) slab(M.metal,x,y,back-.05,.11,.045,.1);
    slab(M.accent,x,2.48,back-.025,.07,.12,.16);
  }
  // Vent stacks stay below the existing topmost roof / pavilion height.
  const ventY=large?top+.13:2.61, ventZ=large?z0+.5:front-.2;
  for(const x of large?[x1-.42]:[tx-.55,tx+.55]) {
    slab(M.metal,x,ventY+.05,ventZ,.3,.1,.3);
    cylinder(M.trim,x,ventY+.22,ventZ,.105,.35,{seg:8,res:1});
    slab(M.accent,x,ventY+.415,ventZ,.31,.045,.31);
  }
  planter(-canopy/2+.42,D/2-.47,.34);
  planter(canopy/2-.42,D/2-.47,.34);
  const benchX=bw/2-.62,benchZ=front+.45;
  for(const z of [benchZ-.13,benchZ,benchZ+.13]) slab(M.wood,benchX,.47,z,.92,.055,.1);
  slab(M.wood,benchX,.72,benchZ-.2,.92,.32,.055);
  for(const x of [benchX-.32,benchX+.32]) { slab(M.metal,x,.23,benchZ,.05,.46,.32);slab(M.metal,x,.59,benchZ-.2,.05,.4,.05); }
  soft(M.accent,-bw/2+.3,.32,front+.36,.3,.64,.32);
  slab(M.dark,-bw/2+.3,.59,front+.525,.2,.08,.012);
  slab(M.trim,-bw/2+.3,.66,front+.36,.33,.035,.35);
  const boardX=-bw/2+.77,boardZ=front+.59;
  for(const x of [boardX-.17,boardX+.17]) slab(M.wood,x,.43,boardZ,.045,.86,.12);
  soft(M.accent,boardX,.67,boardZ,.46,.49,.075,.02);
  label(M.sign,boardX,.77,boardZ+.043,.37,.0925,2);
  label(M.sign,boardX,.57,boardZ+.043,.37,.0925,7);

  return {materials,textures:await textures(),bake:{strength:.15}};
}

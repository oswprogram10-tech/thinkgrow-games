// Three related classroom orreries. Original vertices are the source of truth for the lesson.
// Welded geometry preserves every orbit, arm, planet, Earth patch, and Saturn ring exactly.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, paintTexture, metalTexture, drawing } from '../../style.mjs';
import { readOriginal, bounds, components } from './_bundle-prp333-original.mjs';

const linear = v => v <= 0.04045 ? v/12.92 : ((v+0.055)/1.055)**2.4;
const WHITE = PALETTE.white.map(v => linear(v/255));
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(a => a/l); };
const svgColor = rgb => '#' + rgb.map(v => Math.round(v).toString(16).padStart(2,'0')).join('');

function addIndexed(source, materialFor, scale, { sphere = false } = {}) {
  const groups = new Map(), n = source.positions.length/3, cs = source.colors.length/n;
  const center = source.box.center;
  // Smooth only coincident points within the same original colour; source positions stay unchanged.
  const sums = new Map();
  const vertexKey = v => [...source.positions.slice(v*3,v*3+3).map(x => Math.round(x*1e6)),
    ...source.colors.slice(v*cs,v*cs+3).map(x => Math.round(x*1e6))].join(',');
  for (let v=0;v<n;v++) {
    const key = vertexKey(v), a = sums.get(key) || [0,0,0];
    for (let k=0;k<3;k++) a[k] += source.normals[v*3+k];
    sums.set(key,a);
  }
  for (let t=0;t<source.indices.length;t+=3) {
    const tri = source.indices.slice(t,t+3), first = tri[0];
    const color = source.colors.slice(first*cs,first*cs+cs);
    const material = materialFor(color);
    if (!groups.has(material)) groups.set(material,{material,positions:[],normals:[],uvs:[],indices:[],lookup:new Map()});
    const p = groups.get(material);
    const uv = tri.map(v => {
      const [x,y,z] = source.positions.slice(v*3,v*3+3).map((a,k) => a-center[k]);
      return sphere ? [Math.atan2(z,x)/(2*Math.PI)+0.5,Math.acos(Math.max(-1,Math.min(1,y/(Math.hypot(x,y,z)||1))))/Math.PI]
        : [Math.atan2(z,x)/(2*Math.PI)+0.5, source.positions[v*3+1]*4];
    });
    if (Math.max(...uv.map(a=>a[0]))-Math.min(...uv.map(a=>a[0])) > 0.5) for(const a of uv) if(a[0]<0.5) a[0] += 1;
    for (let j=0;j<3;j++) {
      const v=tri[j], key=vertexKey(v)+','+uv[j].map(x=>Math.round(x*1e6)).join(',');
      if (!p.lookup.has(key)) {
        const pos = source.positions.slice(v*3,v*3+3);
        const normal = sphere ? unit(pos.map((a,k)=>(a-center[k])/scale[k])) : unit(sums.get(vertexKey(v)).map((a,k)=>a/scale[k]));
        p.lookup.set(key,p.positions.length/3);
        p.positions.push(...pos.map((a,k)=>a*scale[k])); p.normals.push(...normal); p.uvs.push(...uv[j]);
      }
      p.indices.push(p.lookup.get(key));
    }
  }
  for(const p of groups.values()) { delete p.lookup; p.box=bounds(p.positions); allParts().push(p); }
}

async function sharedTextures(planets) {
  const paper=svgColor(PALETTE.ivory), ink=svgColor(PALETTE.charcoal), gold=svgColor(PALETTE.brass);
  const names=['수성','금성','지구','화성','목성','토성','천왕성','해왕성'];
  const srgb=v=>255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055);
  const planetColors=[1,2,3,7,8,9,10,11].map(i=>svgColor(planets[i].color.slice(0,3).map(srgb)));
  // A single atlas is shared byte-for-byte across all three variants. No alternate lesson diagram is introduced.
  const atlas=`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${paper}"/>
    <g fill="none" stroke="${gold}" stroke-width="3"><rect x="5" y="5" width="502" height="232" rx="15"/><path d="M22 103H490"/></g>
    <g fill="${ink}" text-anchor="middle" font-family="WenQuanYi Zen Hei, sans-serif">
      <text x="256" y="67" font-size="46" font-weight="bold">태양계 모형</text>
      ${names.map((name,i)=>`<circle cx="${20+(i%4)*128}" cy="${139+Math.floor(i/4)*66}" r="8" fill="${planetColors[i]}"/>
        <text x="${80+(i%4)*128}" y="${149+Math.floor(i/4)*66}" font-size="27">${name}</text>`).join('')}
      <text x="256" y="300" font-size="27">과학 교구 · 관찰해요</text>
      <text x="256" y="339" font-size="18">행성의 크기와 거리는 실제 비율과 달라요</text>
      <text x="128" y="407" font-size="23">과학실  •  SOL</text>
      <text x="128" y="444" font-size="18">EDU / 태양계</text>
      <text x="380" y="405" font-size="22">두 손으로 옮겨요</text>
      <text x="380" y="440" font-size="19">받침을 잡아 주세요</text>
      ${[1,2,3].map((n,i)=>`<text x="${85+i*171}" y="499" font-size="23">교구 0${n}</text>`).join('')}
    </g><path d="M24 468H488" stroke="${gold}" stroke-width="2"/>
  </svg>`;
  const bands=`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128">
    <rect width="128" height="128" fill="${svgColor(PALETTE.white)}"/>
    <g fill="${svgColor(PALETTE.white.map(v=>v*.92))}"><path d="M0 25 Q28 20 60 26 T128 23V31Q90 35 63 30T0 32Z"/>
    <path d="M0 48 Q30 52 64 47 T128 49V59Q94 55 60 61T0 58Z"/>
    <path d="M0 76 Q32 70 63 77 T128 74V81Q95 84 60 80T0 84Z"/>
    <path d="M0 99 Q30 103 65 98 T128 100V105H0Z"/></g></svg>`;
  return [await paintTexture(PALETTE.white,{seed:333,size:128,chips:1}),
    await metalTexture(PALETTE.white,{seed:333,size:64}),await drawing(atlas,512,512),await drawing(bands,128,128)];
}

function atlasDecal(mat,x,y,z,w,h,region,facing='up') {
  const p=decal(mat,x,y,z,w,h,facing);
  for(let v=0;v<p.uvs.length;v+=2) {
    p.uvs[v]=region[0]+p.uvs[v]*region[2]; p.uvs[v+1]=region[1]+p.uvs[v+1]*region[3];
  }
  return p;
}

export default async function make(row) {
  const original=readOriginal(row.short), scale=[row.w/original.box.size[0],row.h/original.box.size[1],row.d/original.box.size[2]];
  const planets=components(original.parts.find(p=>p.material===2));
  const materials=[], lookup=new Map(), textures=await sharedTextures(planets);
  function material(name,color,sourceMaterial=0,texture=0,gain=1) {
    const metal=original.json.materials[sourceMaterial].pbrMetallicRoughness.metallicFactor || 0;
    const compensation=metal>0.3 ? 1-metal : 1;
    const key=[sourceMaterial,texture,gain,...color].join(',');
    if(!lookup.has(key)) {
      lookup.set(key,materials.length);
      materials.push({name,color:[...color.slice(0,3).map((v,k)=>Math.min(1,v*compensation*gain/WHITE[k])),color[3]??1],texture});
    }
    return lookup.get(key);
  }
  const base=original.parts.find(p=>p.material===0), bcolor=base.colors.slice(0,4);
  const BASE=material('Original painted plinth',bcolor), EDGE=material('Inset plinth seam',bcolor,0,0,.88);
  const bh=base.box.size[1]*scale[1];
  roundedBox(BASE,0,bh/2,0,row.w,bh,row.d,.013,{seg:2,res:2,uv:.32});
  for(const p of original.parts.filter(p=>p.material===1)) {
    addIndexed(p,c=>material('Original brushed mechanism',c,1,1),scale);
  }
  for(const p of planets) {
    const banded=p.component===8 || p.component===9;
    addIndexed(p,c=>material(`Original planet ${p.component}`,c,2,banded?3:0),scale,{sphere:true});
  }
  // All hardware tints are read from this model, including the original grey sleeve and brass shaft.
  const metalSource=original.parts.find(p=>p.material===1), metalStride=metalSource.colors.length/(metalSource.positions.length/3);
  const sleeveColor=metalSource.colors.slice(0,metalStride);
  let shaftColor;
  for(let v=0;v<metalSource.positions.length/3;v++) if(metalSource.positions[v*3+1]>=.23529 && Math.hypot(metalSource.positions[v*3],metalSource.positions[v*3+2])<.031) {
    const c=metalSource.colors.slice(v*metalStride,v*metalStride+metalStride);
    if(c[0]>c[2]) { shaftColor=c; break; }
  }
  if(!shaftColor) throw Error('Original brass shaft colour not found');
  const STEEL=material('Sleeve and fasteners',sleeveColor,1,1), BRASS=material('Shaft collar',shaftColor,1,1);
  const DARK=material('Screw recess',sleeveColor,1,1,.55);
  const LABEL=materials.length; materials.push({name:'Shared Korean classroom labels',texture:2});
  const screw=(x,y,z,r=.0055)=>{
    cylinder(STEEL,x,y,z,r,.0018,{seg:8,res:1});
    const slot=decal(DARK,x,y+.001,z,r*1.2,.0014);
    transform(slot,{rotY:((x*371+z*613)*180)%100,about:[x,y,z]});
  };
  // Shallow perimeter joint stays inside the original painted base footprint.
  for(const s of [-1,1]) {
    box(EDGE,s*(row.w/2-.033),bh+.00035,0,.0022,.0007,row.d-.066);
    box(EDGE,0,bh+.00035,s*(row.d/2-.033),row.w-.066,.0007,.0022);
  }
  for(const sx of [-1,1]) for(const sz of [-1,1]) {
    const x=sx*(row.w/2-.069), z=sz*(row.d/2-.069);
    cylinder(STEEL,x,bh+.001,z,.0085,.002,{seg:8,res:1});
    decal(DARK,x,bh+.0021,z,.010,.0018);
  }
  // Machined sleeve rim and locking screw, attached to the source sleeve.
  const sleeveTop=.23529411852359772*scale[1], sleeveRadius=.04117647185921669;
  cylinder(STEEL,0,bh+.003,0,.057,.006,{seg:20,res:1});
  for(let i=0;i<3;i++) {
    const a=i*2*Math.PI/3+Math.PI/2;
    screw(Math.cos(a)*.048,bh+.0068,Math.sin(a)*.048,.0048);
  }
  cylinder(STEEL,0,sleeveTop-.006,0,sleeveRadius,.007,{seg:16,res:1});
  cylinder(DARK,0,bh+.019,0,sleeveRadius,.002,{seg:16,res:1});
  cylinder(BRASS,0,bh+.077,sleeveRadius+.001,.010,.005,{axis:'z',seg:10,res:1});
  const slot=decal(DARK,0,bh+.077,sleeveRadius+.0036,.011,.002,'+z');
  slot.box=bounds(slot.positions);
  roundedBox(BRASS,0,bh+.0018,row.d*.30,row.w*.558,.0036,row.d*.238,.0016,{seg:1,res:2});
  atlasDecal(LABEL,0,bh+.0037,row.d*.30,row.w*.53,row.d*.215,[0,0,1,240/512]);
  for(const sx of [-1,1]) for(const sz of [-1,1]) screw(sx*row.w*.270,bh+.0045,row.d*(.30+sz*.106),.004);
  const rear=atlasDecal(LABEL,0,bh+.0011,-row.d*.34,row.w*.48,row.d*.085,[0,260/512,1,90/512]);
  transform(rear,{rotY:180,about:[0,bh+.0011,-row.d*.34]});
  atlasDecal(LABEL,-row.w*.36,bh+.0011,row.d*.30,row.w*.145,row.d*.067,[0,365/512,.5,95/512]);
  atlasDecal(LABEL,row.w*.36,bh+.0011,row.d*.30,row.w*.145,row.d*.067,[.5,365/512,.5,95/512]);
  const variant=Number(row.short.slice(-3))-1;
  atlasDecal(LABEL,-row.w*.36,bh+.0011,row.d*.355,row.w*.12,row.d*.033,[variant/3,470/512,1/3,42/512]);
  return {materials,textures,bake:{strength:.08}};
}

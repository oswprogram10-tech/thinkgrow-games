// Shade groundcovers: sealed, softly domed leaves and petals, never alpha cards.
// A common opaque 128px botanical atlas is embedded identically in every plant.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, t) => a.map(v => v * t);
const chroma = (a, s, value = 1) => {
  const mid = a.reduce((x, y) => x + y) / 3;
  return a.map(v => Math.max(0, Math.min(255, (mid + (v - mid) * s) * value)));
};
const norm = v => { const n = Math.hypot(...v) || 1; return v.map(x => x / n); };
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const add = (a, b) => a.map((v, i) => v + b[i]);
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
function random(seed) { let h = seed; return () => { h += 0x6d2b79f5; let t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const bounds = positions => {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i+k]); max[k] = Math.max(max[k], positions[i+k]);
  }
  return { min, max };
};
function part(material, positions, normals, uvs, indices) {
  const p = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(p); return p;
}
const tileUV = (tile, u, v) => [(tile % 2 + .025 + u * .95) / 2, (Math.floor(tile / 2) + .025 + v * .95) / 2];

let atlas;
async function botanicalAtlas() {
  atlas ??= texture(128, (u, v) => {
    const tile = Math.floor(u * 2) + Math.floor(v * 2) * 2;
    const x = (u * 2) % 1, y = (v * 2) % 1;
    const edge = Math.abs(x - .5) * 2;
    let k = .98;
    if (tile < 2) {
      const midrib = Math.exp(-Math.pow((x - .5) / .018, 2));
      const arch = tile ? .18 : .33;
      const vein = Math.abs(((y - Math.abs(x - .5) * arch * 2) * 5.2 + 20) % 1 - .5);
      k = .92 + .065 * (1 - edge) + .055 * midrib - .065 * Math.exp(-Math.pow(vein / .065, 2));
      if (tile === 1) k += .012 * Math.cos(Math.hypot(x - .5, y - .38) * 45);
    } else if (tile === 2) {
      const vein = Math.exp(-Math.pow((x - .5) / .022, 2));
      k = .94 + .05 * y - .075 * vein * Math.pow(1-y, .55);
      k -= .03 * Math.pow(Math.cos((x - .5) * 28 + y * 1.1), 12) * (1-y);
      k -= .025 * Math.max(0, Math.sin(x * 147) * Math.sin(y * 119)) ** 10;
    } else {
      k = .91 + .055 * Math.cos(x * 31 + Math.sin(y * 13)) + .018 * Math.sin(y * 87);
    }
    return shade(P.white, k);
  }, { png: true });
  return atlas;
}

const OVAL = Array.from({length: 10}, (_, i) => { const a = i / 10 * TAU; return [-Math.sin(a) * .5, .5 - Math.cos(a) * .5]; });
const ROUND = Array.from({length: 12}, (_, i) => { const a = i / 12 * TAU; return [-Math.sin(a) * .5, .5 - Math.cos(a) * .5]; });
const POINTED = [[0,0],[-.29,.10],[-.47,.30],[-.46,.55],[-.30,.81],[0,1],[.30,.81],[.46,.55],[.47,.30],[.29,.10]];
const CORDATE = [[0,0],[-.29,-.09],[-.48,.06],[-.50,.29],[-.35,.65],[0,1],[.35,.65],[.50,.29],[.48,.06],[.29,-.09]];
const OXALIS = [[0,0],[-.31,.17],[-.49,.49],[-.48,.79],[-.27,.99],[0,.80],[.27,.99],[.48,.79],[.49,.49],[.31,.17]];
const PETAL = [[0,0],[-.32,.17],[-.48,.48],[-.46,.76],[-.27,.96],[0,1],[.27,.96],[.46,.76],[.48,.48],[.32,.17]];
const STAR = [[0,0],[-.23,.20],[-.37,.58],[-.28,.85],[0,1],[.28,.85],[.37,.58],[.23,.20]];

// A closed lens, with a lifted midrib and a shallow underside. The outline is
// actual geometry, so heart notches and petal lobes survive the game's loader.
function blade(mat, base, length, width, yaw, tilt = .1, outline = OVAL, tile = 0, curl = 0) {
  const positions = [], normals = [], uvs = [], indices = [];
  const forward = [Math.sin(yaw), Math.sin(tilt), Math.cos(yaw)];
  const side = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const up = norm(cross(forward, side));
  const place = (x, z, lift) => add(base, add(shade(side, x * width + curl * z * z * length), add(shade(forward, z * length), shade(up, lift))));
  for (const [x, z] of outline) {
    const lift = Math.sin(z * Math.PI) * width * .035;
    positions.push(...place(x, z, lift));
    normals.push(...norm(add(shade(up, .94), add(shade(side, x * .45), shade(forward, (z - .5) * .13)))));
    uvs.push(...tileUV(tile, x + .5, z));
  }
  const n = outline.length;
  positions.push(...place(0, .46, width * .14), ...place(0, .46, -width * .04));
  normals.push(...up, ...shade(up, -1));
  uvs.push(...tileUV(tile, .5, .46), ...tileUV(tile, .5, .46));
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; indices.push(n, i, j, n + 1, j, i); }
  return part(mat, positions, normals, uvs, indices);
}

function stem(mat, path, radius = .005, segments = 4) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < path.length; j++) {
    const tangent = norm(path[Math.min(path.length-1, j+1)].map((v, k) => v - path[Math.max(0,j-1)][k]));
    const x = norm(cross(tangent, Math.abs(tangent[1]) < .9 ? [0,1,0] : [1,0,0]));
    const z = cross(tangent, x), r = radius * (1 - j / path.length * .33);
    for (let i = 0; i < segments; i++) {
      const a = i / segments * TAU, n = add(shade(x, Math.cos(a)), shade(z, Math.sin(a)));
      positions.push(...add(path[j], shade(n, r))); normals.push(...n); uvs.push(...tileUV(3, i / segments, j / (path.length-1)));
    }
  }
  for (let j = 0; j < path.length-1; j++) for (let i = 0; i < segments; i++) {
    const a = j * segments + i, b = j * segments + (i+1) % segments, c = a + segments, d = b + segments;
    indices.push(a,b,c,b,d,c);
  }
  return part(mat, positions, normals, uvs, indices);
}

function bead(mat, center, rx, ry = rx, rz = rx, segments = 6) {
  const positions = [], normals = [], uvs = [], indices = [];
  const phis = rx < .025 && ry < .025 ? [-Math.PI / 6, Math.PI / 6] : [-Math.PI / 4, 0, Math.PI / 4];
  for (const phi of phis) for (let i = 0; i < segments; i++) {
    const a = i / segments * TAU, n = [Math.cos(a)*Math.cos(phi), Math.sin(phi), Math.sin(a)*Math.cos(phi)];
    positions.push(center[0]+n[0]*rx, center[1]+n[1]*ry, center[2]+n[2]*rz);
    normals.push(...norm([n[0]/rx,n[1]/ry,n[2]/rz])); uvs.push(...tileUV(3, i / segments, .5 + phi / Math.PI));
  }
  const low = positions.length / 3; positions.push(center[0],center[1]-ry,center[2],center[0],center[1]+ry,center[2]);
  normals.push(0,-1,0,0,1,0); uvs.push(...tileUV(3,.5,0), ...tileUV(3,.5,1));
  for(let i=0;i<segments;i++) {
    const j=(i+1)%segments;
    const last = segments * (phis.length - 1);
    indices.push(low,i,j,low+1,last+j,last+i);
    for(let ring=0;ring<phis.length-1;ring++) { const a=ring*segments+i,b=ring*segments+j; indices.push(a,a+segments,b,b,a+segments,b+segments); }
  }
  return part(mat,positions,normals,uvs,indices);
}

function fitToCatalog(row, start) {
  const parts = allParts().slice(start), box = bounds(parts.flatMap(p => p.positions));
  const scale = [row.w/(box.max[0]-box.min[0]),row.h/(box.max[1]-box.min[1]),row.d/(box.max[2]-box.min[2])];
  const center = [(box.max[0]+box.min[0])/2,box.min[1],(box.max[2]+box.min[2])/2];
  for (const p of parts) {
    for(let i=0;i<p.positions.length;i+=3) {
      for(let k=0;k<3;k++) p.positions[i+k]=(p.positions[i+k]-center[k])*scale[k];
      const n=norm([0,1,2].map(k=>p.normals[i+k]/scale[k])); for(let k=0;k<3;k++) p.normals[i+k]=n[k];
    }
    p.box=bounds(p.positions);
  }
}

const SPECIES = [
  { key:'oxalis-acetosella', name:'괭이밥류', type:'oxalis', leaf:chroma(P.sage,3.7,.65), flower:chroma(mix(P.blush,P.lilac,.30),2.0,.97), count:15 },
  { key:'oxalis-oregana', name:'오리건괭이밥', type:'oxalis', leaf:chroma(mix(P.sage,P.teal,.13),4.0,.56), flower:chroma(mix(P.blush,P.lilac,.36),2.5,.94), count:14 },
  { key:'mitchella-repens', name:'미첼라', type:'mitchella', leaf:chroma(mix(P.sage,P.teal,.17),4.0,.50), flower:P.white, berry:chroma(P.blush,7.0,.48), count:6 },
  { key:'cornus-canadensis', name:'풀산딸나무', type:'cornus', leaf:chroma(P.sage,3.9,.62), flower:P.white, count:9 },
  { key:'gaultheria-procumbens', name:'윈터그린', type:'wintergreen', leaf:chroma(mix(P.sage,P.teal,.20),4.0,.48), flower:mix(P.white,P.blush,.035), berry:chroma(P.blush,6.5,.50), count:9 },
  { key:'houttuynia-cordata', name:'약모밀', type:'houttuynia', leaf:chroma(P.sage,3.9,.66), flower:P.white, count:10 },
  { key:'lysimachia-nummularia', name:'동전초', type:'coin', leaf:chroma(mix(P.sage,P.butter,.15),4.0,.70), flower:chroma(mix(P.butter,P.clay,.13),2.8,.95), count:8 },
  { key:'vinca-minor', name:'빈카', type:'vinca', leaf:chroma(mix(P.sage,P.teal,.12),4.0,.56), flower:chroma(mix(P.lilac,P.sky,.45),3.8,.84), count:8 },
  { key:'vinca-major', name:'큰빈카', type:'vinca', leaf:chroma(mix(P.sage,P.teal,.10),4.0,.59), flower:chroma(mix(P.lilac,P.sky,.30),3.7,.84), count:7 },
];

export default async function make(row) {
  const s = SPECIES.find(s => row.short.includes(s.key)) || SPECIES.find(s => row.name.startsWith(s.name));
  if (!s) throw new Error(`Unknown nat056 species: ${row.name}`);
  const wide = /넓게|비대칭/.test(row.name) || /-002-v1$/.test(row.short);
  const rand = random(hash(s.key + (wide ? ':spreading' : ':compact')));
  const start = allParts().length, major = s.key === 'vinca-major', oregon = s.key === 'oxalis-oregana';
  const STEM=0, LEAF=1, LIGHT=2, PETALMAT=3, POLLEN=4, FRUIT=5, CALYX=6;
  // Slightly compensate for the game's linear-factor / sRGB-output brightening,
  // retaining natural greens and clear pink, blue, yellow and berry colours.
  const material = (name, color) => ({name:`${s.key} / ${name}`,color:[...color.map(x=>Math.pow(Math.max(0,Math.min(1,x/255)),1.25)),1],texture:0});
  const materials = [
    material('matte curved stems',shade(s.leaf,.72)), material('veined mature foliage',s.leaf),
    material('fresh leaf variation',shade(s.leaf,1.13)), material('coloured petals',s.flower),
    material('warm pollen',chroma(P.butter,2.3,.90)),
    material('berry skin or unopened bud',s.berry || shade(s.flower,.82)),
    material('calyx and leaf undersides',shade(s.leaf,.86)),
  ];
  // Wax bells use clean ivory-white material; their silhouette and mouth supply
  // the detail without a texture multiplying the white into a grey bud.
  if(s.type==='wintergreen') delete materials[PETALMAT].texture;
  const leafMat = () => rand()<.28 ? LIGHT : LEAF;
  // Species-seeded golden-angle shoots, with unequal islands and an offset
  // trailing lobe for spreading forms. Neither form is a regular flower grid.
  const shoot = (i, n, reach=.38) => {
    const phase=hash(s.key)%628 / 100, a=i*2.399963+phase+(rand()-.5)*.6;
    const r=reach*Math.sqrt((i+.55)/n)*( .87+rand()*.18 );
    let x=Math.sin(a)*r, z=Math.cos(a)*r;
    if(wide) { x += .075*Math.sin(i*1.9); z += .065*Math.cos(i*2.2); x += z>.05 ? .035 : -.035; }
    return [x,0,z];
  };
  function stalk(base, top, thickness=.005) {
    const mid=lerp(base,top,.52); mid[0]+=(rand()-.5)*.025; mid[2]+=(rand()-.5)*.025;
    stem(STEM,[base,mid,top],thickness);
  }
  function leaf(base,len,width,yaw,tilt=.10,shape=POINTED) { blade(leafMat(),base,len,width,yaw,tilt,shape,shape===ROUND?1:0); }
  function bloom(c, radius, petals=5, yaw=rand()*TAU, pinwheel=false, mat=PETALMAT) {
    const center=[c[0],c[1]+radius*.025,c[2]];
    const lean=rand()*TAU;
    for(let i=0;i<petals;i++) {
      const a=yaw+i/petals*TAU;
      blade(mat,add(center,[Math.sin(a)*radius*.10,0,Math.cos(a)*radius*.10]),radius*.96,radius*(petals===4?.96:.84),a,.12+(i%2)*.035-.24*Math.cos(a-lean),
        s.type==='coin'?STAR:PETAL,2,pinwheel?.22:0);
    }
    bead(POLLEN,add(center,[0,radius*.09,0]),radius*.14,radius*.095,radius*.14,5);
  }
  function bud(base,top,radius=.015) { stalk(base,top,.0032); bead(FRUIT,top,radius*.70,radius,radius*.70,5); }
  function berry(base,c,radius) {
    stalk(base,c,.004); bead(FRUIT,c,radius,radius*.95,radius,7);
    bead(CALYX,[c[0],c[1]+radius*.91,c[2]],radius*.32,radius*.12,radius*.32,5);
  }
  function bell(c) {
    const positions=[],normals=[],uvs=[],indices=[],seg=8;
    const profile=[[.010,.033,1.05],[.027,.009,.75],[.026,-.018,.40]];
    for(let ring=0;ring<profile.length;ring++) for(let i=0;i<seg;i++) {
      const [r,y,ny]=profile[ring],a=i/seg*TAU;
      positions.push(c[0]+Math.cos(a)*r,c[1]+y+(ring===2?.004*Math.cos(a*4):0),c[2]+Math.sin(a)*r);
      normals.push(...norm([Math.cos(a),ny,Math.sin(a)])); uvs.push(...tileUV(2,i/seg,ring/2));
    }
    const bottom=positions.length/3;
    positions.push(c[0],c[1]-.011,c[2],c[0],c[1]+.035,c[2]);
    normals.push(0,-1,0,0,1,0); uvs.push(...tileUV(2,.5,.9),...tileUV(2,.5,.1));
    for(let i=0;i<seg;i++) {
      const j=(i+1)%seg;
      for(let k=0;k<2;k++) { const a=k*seg+i,b=k*seg+j; indices.push(a,b,a+seg,b,b+seg,a+seg); }
      indices.push(bottom,seg*2+i,seg*2+j,bottom+1,j,i);
    }
    part(PETALMAT,positions,normals,uvs,indices);
    bead(POLLEN,add(c,[0,-.013,0]),.009,.003,.009,4);
  }

  if(s.type==='oxalis') {
    const n=wide?16:15;
    for(let i=0;i<n;i++) {
      const b=shoot(i,n,.37), yaw=rand()*TAU;
      const top=[b[0]+(rand()-.5)*.05,.095+rand()*.065,b[2]+(rand()-.5)*.05];
      stalk(b,top,.0042);
      for(let k=0;k<3;k++) leaf(top,(oregon?.145:.13)*( .9+rand()*.18 ),oregon?.16:.145,yaw+k*TAU/3,.07+rand()*.13,OXALIS);
    }
    for(let i=0;i<s.count;i++) {
      const b=shoot(i,s.count,.35), top=add(b,[(rand()-.5)*.045,.22+rand()*.07,(rand()-.5)*.045]);
      stalk(b,top,.0037); bloom(top,oregon?.096:.098,5);
      if(i<2) bud(lerp(b,top,.55),add(top,[.025,-.02,.018]),.013);
    }
  } else if(s.type==='cornus') {
    const n=s.count+(wide?1:0);
    for(let i=0;i<n;i++) {
      const b=shoot(i,n,.35), a=rand()*TAU, top=add(b,[(rand()-.5)*.04,.24+rand()*.09,(rand()-.5)*.04]);
      stalk(b,top,.006);
      const whorl=lerp(b,top,.61);
      for(let k=0;k<6;k++) leaf(whorl,.145*(.85+rand()*.22),.090,a+k*TAU/6,.16+(k%2)*.08,POINTED);
      bloom(top,.116,4,a+.4);
      bead(CALYX,add(top,[0,.013,0]),.022,.013,.022,6);
      for(let k=0;k<3;k++) { const t=a+k*TAU/3; bead(POLLEN,add(top,[Math.sin(t)*.011,.025,Math.cos(t)*.011]),.006,.007,.006,4); }
    }
  } else if(s.type==='houttuynia') {
    const n=s.count+(wide?1:0);
    for(let i=0;i<n;i++) {
      const b=shoot(i,n,.33), a=rand()*TAU, top=add(b,[Math.sin(a)*.04,.36+rand()*.11,Math.cos(a)*.04]);
      stalk(b,top,.007);
      for(let k=0;k<3;k++) { const c=lerp(b,top,.22+k*.20); leaf(c,.22-k*.018,.18-k*.018,a+k*2.7,.13+rand()*.24,CORDATE); }
      bloom(top,.100,4,a);
      bead(POLLEN,add(top,[0,.032,0]),.012,.038,.012,6);
    }
  } else if(s.type==='wintergreen') {
    for(let i=0;i<s.count;i++) {
      const b=shoot(i,s.count,.29), a=rand()*TAU, top=add(b,[Math.sin(a)*.045,.17+rand()*.065,Math.cos(a)*.045]);
      stalk(b,top,.007);
      for(let k=0;k<6;k++) leaf(lerp(b,top,.20+k*.13),.165,.111,a+k*2.4,.10+rand()*.15,OVAL);
      // Paired ivory wax bells, with lobed lips and recessed opaque mouths.
      for(const side of [-1,1]) {
        const c=add(top,[Math.sin(a+side*.65)*.053,.002,Math.cos(a+side*.65)*.053]);
        stalk(top,add(c,[0,.030,0]),.0032); bell(c);
      }
      if(i<7) berry(lerp(b,top,.58),add(top,[-Math.sin(a)*.051,-.028,-Math.cos(a)*.051]),.035);
      if(i<4) berry(lerp(b,top,.45),add(top,[Math.sin(a+1.8)*.065,-.060,Math.cos(a+1.8)*.065]),.029);
    }
  } else {
    const count=s.count+(wide?1:0), coin=s.type==='coin', mitchella=s.type==='mitchella';
    const leafLen=coin?.108:mitchella?.150:major?.168:.145;
    const leafWidth=coin?.120:mitchella?.119:major?.108:.074;
    for(let i=0;i<count;i++) {
      const b=shoot(i,count,mitchella?.23:.29), a=rand()*TAU;
      const tip=add(b,[Math.sin(a)*.20,.035+rand()*.035,Math.cos(a)*.20]);
      const mid=lerp(b,tip,.5); mid[1]=.028;
      stem(STEM,[b,mid,tip],mitchella?.005:.0045);
      for(let k=0;k<3;k++) {
        const node=lerp(b,tip,.16+k*.37); node[1]+=.035+(k%2)*.015;
        stem(STEM,[lerp(b,tip,.16+k*.37),node],.003);
        for(const side of [-1,1]) leaf(node,leafLen*(.90+rand()*.20),leafWidth,a+side*(1.08+rand()*.22),.06+rand()*.15,coin?ROUND:major?CORDATE:mitchella?OVAL:POINTED);
      }
      const c=add(lerp(b,tip,.50),[(rand()-.5)*.04,mitchella?.13:.15+rand()*.055,(rand()-.5)*.04]);
      stalk(b,c,.0035);
      bloom(c,coin?.100:mitchella?.057:major?.119:.108,mitchella?4:5,rand()*TAU,s.type==='vinca');
      if(mitchella) {
        const twin=add(c,[.047,-.009,.023]); stalk(lerp(b,c,.72),twin,.0028); bloom(twin,.049,4);
        if(i<6) berry(mid,add(mid,[-.039,.060,.035]),.030);
      } else {
        if(i<3) bud(lerp(b,c,.65),add(c,[.032,-.020,.026]),.013);
        if(i<6) { const extra=add(c,[-.066,-.018,.070]); stalk(lerp(b,tip,.80),extra,.0034); bloom(extra,coin?.091:major?.106:.098,5,rand()*TAU,s.type==='vinca'); }
      }
    }
  }
  fitToCatalog(row,start);
  const points=allParts().slice(start).reduce((n,p)=>n+p.positions.length/3,0);
  if(points>2500) throw new Error(`${row.short}: ${points} points exceeds 2500`);
  return { materials, textures:[await botanicalAtlas()], bake:{rays:32,far:Math.min(row.w,row.d)*.20,strength:.30} };
}

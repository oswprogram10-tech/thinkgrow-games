// C17 lodging bundle: retain the catalog meshes, including every roof slope,
// post, mullion, porch and rooftop block. Refine their finishes and street life.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, roofTexture, woodTexture, brickTexture, drawing } from '../../style.mjs';
import { glb, pieces, ORIGINALS } from './_bundle-bld104-audit.mjs';

const linear = color => [...color.map(v => { const c=v/255; return c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4; }),1];
const mix = (a,b,t) => a.map((v,i)=>v*(1-t)+b[i]*t);
const hex = c => '#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
const near = (a,b) => Math.abs(a-b)<0.003;
const center = p => p.box.min.map((v,i)=>(v+p.box.max[i])/2);
const size = p => p.box.max.map((v,i)=>v-p.box.min[i]);

async function sharedTextures() {
  const p=PALETTE;
  const text=(x,y,t,n=28,fill=hex(p.charcoal))=>`<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${n}" font-weight="bold" fill="${fill}">${t}</text>`;
  const atlas=`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${hex(p.ivory)}"/>
    <rect x="5" y="5" width="502" height="62" rx="5" fill="none" stroke="${hex(p.teal)}" stroke-width="4"/>
    ${text(256,45,'달빛 여관',42)}
    <rect x="5" y="77" width="502" height="62" rx="5" fill="none" stroke="${hex(p.clay)}" stroke-width="4"/>
    ${text(256,115,'동네 게스트하우스',37)}
    <path d="M0 144H512M0 200H512M128 144V256M256 144V256M384 144V256" stroke="${hex(p.sand)}" stroke-width="3"/>
    ${text(64,181,'17-6',28)}${text(192,181,'17-7',28)}${text(320,180,'영업중',26)}${text(448,180,'안내',28)}
    ${text(64,236,'객실',27)}${text(192,236,'분리수거',21)}${text(320,235,'WELCOME',19)}${text(448,235,'COFFEE',20)}
  </svg>`;
  return [
    await roofTexture(p.navy,{size:128,rows:7,seed:104}),
    await woodTexture('oak',{size:128,marks:false,seed:104}),
    await drawing(atlas,512,256),
    await brickTexture(p.sand,{size:128,rows:8,mortar:p.cream,seed:104}),
  ];
}

function materials(b,guest) {
  const p=PALETTE, list=[];
  const add=(name,color,texture)=>{list.push({name,...(color?{color}:{}),...(texture!==undefined?{texture}:{})});return list.length-1;};
  const m={};
  m.wall=add('Smooth warm render',linear(guest?mix(p.cream,b?p.peach:p.butter,b?0.6:0.12):mix(p.cream,b?p.peach:p.butter,b?0.8:0.55)));
  m.trim=add('Original ivory window frames',linear(p.ivory));
  m.accent=add(b?'Teal painted canopy':'Sage painted canopy',linear(b?p.teal:p.sage));
  m.terracotta=add(b?'Ochre porch canopy':'Clay porch canopy',linear(b?mix(p.clay,p.butter,0.6):p.clay));
  m.wood=add('Oak porch timber and bench',null,1);
  m.roof=add('Slate roof finish',b?[0.85,0.92,1,1]:[0.95,1,0.88,1],0);
  m.slate=add('Dark rooftop and rainwater pipes',linear(mix(p.charcoal,p.teal,0.25)));
  m.brick=add('Sandy brick foundation',null,3);
  m.metal=add('Matte grey service hardware',linear(p.warmGrey));
  m.dark=add('Door inset and ventilation slots',linear(mix(p.charcoal,p.teal,0.28)));
  m.glass=add('Original clean jade opaque glazing',[0.34670407,0.6239604,0.5583404,1]);
  m.leaf=add('Sage foliage',linear(p.sage));
  m.deepLeaf=add('Teal foliage',linear(p.teal));
  m.pot=add('Clay planters',linear(b?p.sand:p.clay));
  m.flower=add('Small seasonal flowers',linear(b?p.blush:p.butter));
  m.light=add('Warm porch and room lights',linear(p.butter));
  m.brass=add('Door pulls and lamp fittings',linear(p.brass));
  m.sign=add('Shared Korean lodging sign atlas',null,2);
  return {m,list};
}

function original(row,m,guest) {
  const data=glb(`${ORIGINALS}/${row.short}.glb`), source=pieces(data), windows=[], doors=[];
  let tower=null;
  for(const part of source) {
    const c=part.sourceColor, s=size(part), at=center(part);
    if(near(c[0],0.3467)) { part.material=m.glass; if(s[1]>3) tower=part; else windows.push(part); }
    else if(near(c[0],0.86316)) part.material=guest?m.trim:m.wall;
    else if(near(c[0],0.94731)) part.material=guest&&s[0]>3&&s[1]>1?m.wall:m.trim;
    else if(near(c[0],0.57758)) part.material=m.brick;
    else if(near(c[0],0.61721)) part.material=m.wood;
    else if(near(c[0],0.65837)) part.material=m.brass;
    else if(near(c[0],0.28315)) part.material=m.accent;
    else if(near(c[0],0.48515)) part.material=m.terracotta;
    else if(near(c[0],0.12214)||near(c[0],0.11786)) part.material=guest?m.slate:m.roof;
    else if(near(c[0],0.13843)) {part.material=m.dark;if(at[1]<1.4&&Math.abs(at[0])<0.1)doors.push(part);}
    else part.material=m.trim;
    // Project world UVs per face; the source has no useful texture coordinates.
    for(let i=0;i<part.positions.length;i+=3) {
      const [x,y,z]=part.positions.slice(i,i+3),[nx,ny,nz]=part.normals.slice(i,i+3);
      const scale=part.material===m.roof?1.8:part.material===m.brick?1.6:1;
      const uv=Math.abs(ny)>0.55?[x/scale,z/scale]:Math.abs(nx)>0.55?[z/scale,y/scale]:[x/scale,y/scale];
      part.uvs[i/3*2]=uv[0];part.uvs[i/3*2+1]=uv[1];
    }
    delete part.sourceColor;
    allParts().push(part);
  }
  return {source,windows,tower,doors};
}

function sign(m,rect,x,y,z,w,h,facing='+z') {
  const part=decal(m.sign,x,y,z,w,h,facing),[u,v,rw,rh]=rect;
  part.uvs=[u/512,(v+rh)/256,(u+rw)/512,(v+rh)/256,(u+rw)/512,v/256,u/512,v/256];
  return part;
}
function board(m,rect,x,y,z,w,h,back=m.accent) {
  roundedBox(back,x,y,z,w,h,0.055,0.018,{seg:1,res:10});
  sign(m,rect,x,y,z+0.031,w-0.055,h-0.035);
}
function pot(m,x,z,scale=1,base=0) {
  const h=0.27*scale;
  roundedBox(m.pot,x,base+h/2,z,0.32*scale,h,0.32*scale,0.025*scale,{seg:1,res:10});
  box(m.pot,x,base+h-0.018*scale,z,0.36*scale,0.055*scale,0.36*scale);
  box(m.dark,x,base+h+0.01*scale,z,0.28*scale,0.012*scale,0.28*scale);
  for(const [dx,dz,ht] of [[0,0,0.42],[-0.1,0.04,0.29],[0.08,-0.07,0.32]]) {
    cylinder(m.deepLeaf,x+dx*scale,base+h+ht*scale/2,z+dz*scale,0.018*scale,ht*scale,{seg:6,res:10});
    roundedBox(m.leaf,x+dx*scale,base+h+ht*scale,z+dz*scale,0.23*scale,0.22*scale,0.22*scale,0.07*scale,{seg:1,res:10});
  }
}
function bench(m,x,z,w=1.1) {
  for(const dx of [-w*0.35,w*0.35]) {
    box(m.dark,x+dx,0.205,z,0.055,0.41,0.32);
    box(m.dark,x+dx,0.63,z-0.14,0.04,0.43,0.04);
  }
  for(const dz of [-0.12,0,0.12]) box(m.wood,x,0.44,z+dz,w,0.055,0.095);
  for(const y of [0.62,0.77]) box(m.wood,x,y,z-0.145,w,0.12,0.045);
}
function bin(m,x,z) {
  roundedBox(m.accent,x,0.29,z,0.32,0.58,0.34,0.025,{seg:1,res:10});
  box(m.dark,x,0.59,z,0.35,0.05,0.37);
  sign(m,[130,202,124,52],x,0.39,z+0.173,0.27,0.13);
}
function lamp(m,x,y,z) {
  box(m.dark,x,y,z+0.02,0.16,0.26,0.04);
  box(m.light,x,y,z+0.057,0.105,0.18,0.07);
  box(m.dark,x,y+0.14,z+0.055,0.19,0.045,0.12);
}
function ac(m,x,y,wallZ) {
  const z=wallZ-0.095;
  roundedBox(m.trim,x,y,z,0.78,0.43,0.19,0.025,{seg:1,res:10});
  cylinder(m.dark,x-0.15,y,z-0.102,0.145,0.017,{axis:'z',seg:10,res:10});
  cylinder(m.metal,x-0.15,y,z-0.114,0.105,0.012,{axis:'z',seg:8,res:10});
  for(const dy of [-0.09,-0.03,0.03,0.09]) box(m.metal,x+0.21,y+dy,z-0.102,0.19,0.012,0.012);
  for(const dx of [-0.28,0.28]) box(m.dark,x+dx,y-0.24,wallZ-0.09,0.04,0.07,0.2);
  cylinder(m.trim,x+0.46,y-0.06,wallZ-0.045,0.023,0.48,{seg:6,res:10});
}
function pipe(m,x,backZ,yTop) {
  cylinder(m.slate,x,yTop/2,backZ-0.055,0.032,yTop,{seg:8,res:10});
  for(const y of [0.35,yTop*0.5,yTop-0.15]) box(m.metal,x,y,backZ-0.033,0.1,0.04,0.065);
  cylinder(m.slate,x,0.065,backZ-0.095,0.032,0.09,{axis:'z',seg:8,res:10});
  box(m.slate,x,yTop-0.005,backZ-0.055,0.115,0.12,0.1);
}
function awningStripes(m,w,front,y,depth) {
  for(let i=-3;i<=3;i++) box(m.trim,i*w/8,y+0.004,front-depth/2,0.12,0.006,depth-0.09);
}
function paneDetails(m,p,index) {
  const s=size(p),at=center(p),axis=s[0]<s[2]?0:2, facing=axis===0?(at[0]>0?'+x':'-x'):(at[2]>0?'+z':'-z');
  const span=axis===0?s[2]:s[0],out=axis===0?Math.sign(at[0]):Math.sign(at[2]), coord=at[axis]+out*(s[axis]/2+0.006);
  for(const side of [-1,1]) {
    const xyz=[...at];xyz[axis]=coord;xyz[axis===0?2:0]+=side*(span/2-0.07);
    box(m.trim,...xyz,axis===0?0.009:0.075,s[1]-0.09,axis===0?0.075:0.009);
  }
  if(index%3===0) {
    const xyz=[...at];xyz[axis]=coord+out*0.004;xyz[1]-=s[1]*0.22;
    box(m.light,...xyz,axis===0?0.012:0.12,0.12,axis===0?0.12:0.012);
  }
  return facing;
}
function flowerbox(m,x,y,z,w=0.72) {
  box(m.wood,x,y,z,w,0.15,0.22);
  for(const dx of [-w*0.33,w*0.33]) box(m.dark,x+dx,y-0.12,z-0.065,0.035,0.16,0.13);
  box(m.deepLeaf,x,y+0.11,z,w-0.08,0.1,0.17);
  for(let i=0;i<4;i++) {
    const fx=x-w*0.32+i*w*0.21;
    cylinder(m.leaf,fx,y+0.19,z,0.012,0.12,{seg:5,res:10});
    box(m.flower,fx,y+0.255+(i%2)*0.025,z,0.08,0.075,0.07);
  }
}

function inns(row,m,model,b) {
  const wallZ=row.d/2-1,backZ=-row.d/2+0.245,frontZ=row.d/2;
  const roofY=b?4.43:3.18;
  board(m,[2,2,508,68],0,2.32,wallZ+0.15,1.72,0.29);
  awningStripes(m,b?4.4344:4.044,frontZ,2.13,1);
  lamp(m,-0.65,1.56,wallZ+0.02);
  board(m,[2,146,124,52],0.75,1.35,wallZ+0.055,0.34,0.18,m.trim);
  sign(m,[258,146,124,52],0,1.27,wallZ+0.166,0.3,0.12);
  box(m.brass,0.11,0.92,wallZ+0.183,0.028,0.26,0.038);
  for(let i=0;i<model.windows.length;i++) paneDetails(m,model.windows[i],i);
  for(const window of model.windows.filter(p=>center(p)[2]>0&&size(p)[2]<0.08&&center(p)[1]<1.5)) {
    const at=center(window);flowerbox(m,at[0],0.63,wallZ+0.29);
  }
  pot(m,-1.03,frontZ-0.45,0.8);
  pot(m,1.04,frontZ-0.43,b?0.9:0.75);
  bench(m,row.w/2-0.76,wallZ+0.48,1.05);
  bin(m,-row.w/2+0.51,wallZ+0.5);
  pipe(m,-row.w/2+0.42,backZ,roofY-0.08);
  pipe(m,row.w/2-0.42,backZ,roofY-0.08);
  for(const x of [-row.w/2+0.42,row.w/2-0.42]) cylinder(m.slate,x,roofY-0.08,backZ-0.12,0.032,0.16,{axis:'z',seg:8,res:10});
  ac(m,0.65,b?2.7:2.05,backZ);
  // A small back service door remains a proper framed leaf, sill and light.
  box(m.trim,-0.55,0.98,backZ-0.025,0.88,1.67,0.05);
  box(m.accent,-0.55,0.99,backZ-0.057,0.73,1.5,0.025);
  box(m.brass,-0.8,0.96,backZ-0.083,0.025,0.16,0.025);
  box(m.brick,-0.55,0.08,backZ-0.10,0.98,0.16,0.2);
  box(m.light,-0.55,1.91,backZ-0.04,0.15,0.1,0.07);
  // Vent sits against the rear slope, below the original ridge height.
  cylinder(m.metal,-row.w*0.28,roofY+0.55,-1.7,0.095,0.28,{seg:8,res:10});
  box(m.slate,-row.w*0.28,roofY+0.7,-1.7,0.27,0.035,0.27);
  if(b) {
    ac(m,1.65,3.57,backZ);
    flowerbox(m,center(model.windows.find(p=>center(p)[0]>0&&center(p)[2]>0&&center(p)[1]>3))[0],3.45,wallZ+0.29,0.72);
  }
}

function towerRooms(m,tower,b) {
  const lo=tower.box.min,hi=tower.box.max, floors=b?5:3,fw=(hi[0]-lo[0])/4, fh=(hi[1]-lo[1])/floors;
  // Small curtain edges and low room furniture sit behind the retained outer
  // mullions. Most of every pane remains the untextured original jade colour.
  for(let f=0;f<floors;f++) for(let c=0;c<4;c++) {
    const x=lo[0]+fw*(c+0.5),y=lo[1]+fh*(f+0.5),z=hi[2]+0.006;
    box(m.trim,x-fw*0.33,y,z,0.1,fh*0.69,0.012);
    box(m.trim,x+fw*0.33,y,z,0.065,fh*0.69,0.012);
    box(m.trim,x-fw*0.25,y+fh*0.33,z+0.008,fw*0.25,0.055,0.012);
    box(m.wood,x+fw*0.1,y-fh*0.25,z+0.009,fw*0.43,0.055,0.016);
    if((c+f)%2===0) {
      box(m.light,x+fw*0.11,y-fh*0.11,z+0.022,0.15,0.2,0.017);
    } else {
      for(let book=0;book<3;book++) {
        const h=0.13+book*0.025;
        box([m.accent,m.flower,m.light][book],x+fw*0.03+book*0.065,y-fh*0.25+0.03+h/2,z+0.022,0.047,h,0.014);
      }
    }
  }
  for(const side of [-1,1]) for(let f=0;f<floors;f++) {
    const x=side<0?lo[0]-0.007:hi[0]+0.007,y=lo[1]+fh*(f+0.5);
    for(let c=0;c<2;c++) {
      const z=lo[2]+(hi[2]-lo[2])*(c+0.38)/2;
      box(m.trim,x,y,z,0.012,fh*0.67,0.105);
    }
  }
  for(let f=0;f<floors;f++) {
    const y=lo[1]+fh*(f+0.5),z=lo[2]-0.007;
    for(let c=0;c<3;c++) box(m.trim,lo[0]+(hi[0]-lo[0])*(c+0.5)/3,y,z,0.1,fh*0.63,0.012);
  }
}

function guesthouses(row,m,model,b) {
  const wallZ=row.d/2-1.4,backZ=-row.d/2+0.25;
  const canopyFront=row.d/2;
  board(m,[2,74,508,68],0,2.36,canopyFront-0.037,b?3.9:3.55,0.35,m.terracotta);
  awningStripes(m,b?4.3996:4.018,canopyFront,2.28,1.5);
  board(m,[130,146,124,52],0.76,1.4,wallZ+0.05,0.35,0.18,m.trim);
  lamp(m,0.72,1.85,wallZ+0.006);
  sign(m,[258,146,124,52],0,1.28,wallZ+0.069,0.33,0.13);
  box(m.brass,0.18,0.93,wallZ+0.105,0.022,0.24,0.035);
  // The original reception window keeps its dark inset and projecting frame.
  const receptionX=b?-1.76:-1.607;
  sign(m,[386,146,124,52],receptionX,1.47,wallZ+0.11,0.63,0.24);
  box(m.wood,receptionX,1.06,wallZ+0.16,1.12,0.06,0.3);
  pot(m,-1.0,canopyFront-0.57,0.82);
  pot(m,1.03,canopyFront-0.5,0.95);
  bench(m,row.w/2-0.79,wallZ+0.64,1.12);
  bin(m,-row.w/2+0.42,wallZ+0.62);
  towerRooms(m,model.tower,b);
  pipe(m,-row.w/2+0.43,backZ,2.42);
  pipe(m,row.w/2-0.43,backZ,2.42);
  ac(m,1.45,1.35,backZ);
  // Proper back access door, including the outside handle and entrance step.
  box(m.trim,-0.35,1.1,backZ-0.023,0.96,1.84,0.046);
  box(m.accent,-0.35,1.1,backZ-0.056,0.8,1.66,0.025);
  box(m.brass,-0.61,1.02,backZ-0.085,0.025,0.19,0.025);
  box(m.brick,-0.35,0.09,backZ-0.11,1.05,0.18,0.22);
  box(m.light,-0.35,2.13,backZ-0.044,0.17,0.11,0.075);
  // Terrace furniture and plants remain inside the original parapet.
  const tx=model.tower.box.max[0], roofBase=2.61;
  if(b) {
    pot(m,tx+0.58,-0.1,0.72,roofBase);
    pot(m,tx+0.58,-1.25,0.62,roofBase);
    box(m.wood,tx+0.65,roofBase+0.46,-0.68,0.62,0.06,0.62);
    box(m.dark,tx+0.65,roofBase+0.23,-0.68,0.045,0.46,0.045);
  } else {
    pot(m,2.69,-1.7,0.65,roofBase);
  }
  const top=model.tower.box.max[1]+0.13;
  // Short rooftop exhausts do not raise either catalog silhouette.
  if(!b) {
    for(const x of [1.35,1.8]) {
      cylinder(m.metal,x,top+0.055,-1.7,0.105,0.11,{seg:8,res:10});
      box(m.slate,x,top+0.125,-1.7,0.28,0.03,0.28);
    }
  } else {
    cylinder(m.metal,1.3,top+0.25,-1.9,0.25,0.5,{seg:10,res:10});
    cylinder(m.metal,1.3,top+0.51,-1.9,0.27,0.03,{seg:10,res:10});
  }
}

export default async function make(row) {
  const b=/-b-v1$/.test(row.short),guest=row.short.includes('-07-');
  const {m,list}=materials(b,guest),model=original(row,m,guest);
  if(guest) guesthouses(row,m,model,b);else inns(row,m,model,b);
  return {materials:list,textures:await sharedTextures(),bake:{strength:0.15}};
}

// Bundle 093: mobile chalkboards and tripod learning easels.
// Every variant samples its own original GLB; shared geometry preserves the original layout.
import { roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { materialsFor } from './_bundle-prp093-materials.mjs';

const WOOD=0, FRAME=1, FACE=2, ART=3, SUPPLY=4, RUBBER=5, STEEL=6, FELT=7, LABEL=8, SLOT=9;
const cheap = { seg: 1, res: 10, uv: 0.65 };
const smooth = { seg: 2, res: 10, uv: 0.65 };
const rb = (m,x,y,z,w,h,d,r=0.003,opts=cheap) => roundedBox(m,x,y,z,w,h,d,r,opts);

function label(x,y,z,w,h,rect,facing='+z') {
  const p=decal(LABEL,x,y,z,w,h,facing), [u,v,uw,vh]=rect;
  p.uvs=[u/512,(v+vh)/256,(u+uw)/512,(v+vh)/256,(u+uw)/512,v/256,u/512,v/256];
  return p;
}

function screw(x,y,z,facing='+z',r=0.006) {
  cylinder(STEEL,x,y,z,r,0.003,{axis:'z',seg:8,res:10});
  const p=decal(SLOT,x,y,z+(facing==='-z'?-0.0017:0.0017),r*1.05,0.0012,facing);
  transform(p,{rotZ:30,about:[x,y,z]});
}

function beam(m,a,b,w,d,r=0.005) {
  const delta=b.map((v,k)=>v-a[k]), len=Math.hypot(...delta);
  const p=rb(m,0,0,0,w,len,d,r);
  const rotX=Math.atan2(delta[2],delta[1])*180/Math.PI;
  const rotZ=-Math.atan2(delta[0],Math.hypot(delta[1],delta[2]))*180/Math.PI;
  transform(p,{rotX,rotZ,move:a.map((v,k)=>(v+b[k])/2)});
  return p;
}

function trayAndSupplies(width,y,z,count) {
  rb(WOOD,0,y,z,width,0.026,0.14,0.006);
  rb(WOOD,0,y+0.014,z+0.065,width,0.017,0.012,0.004);
  label(0,y+0.014,z+0.0715,.5,.014,[0,192,512,64]);
  for(const side of [-1,1]) rb(WOOD,side*(width/2-0.006),y+0.013,z,0.012,0.022,0.13,0.003);
  for(let i=0;i<count;i++) {
    const x=-width*.35+i*.07;
    const chalk=rb(SUPPLY,x,y+0.035,z+0.008,0.045,0.018,0.012,0.004);
    transform(chalk,{rotY:i%2?8:-5,about:[x,y+0.035,z+0.008]});
    rb(FELT,x-0.018,y+0.035,z+0.008,0.004,0.016,0.012,0.001);
  }
  const ex=width*.29;
  rb(FELT,ex,y+0.027,z+0.012,0.102,0.018,0.046,0.006);
  rb(WOOD,ex,y+0.044,z+0.012,0.106,0.022,0.049,0.008);
  rb(WOOD,ex,y+0.057,z+0.012,0.073,0.008,0.03,0.003);
  for(const side of [-1,1]) {
    beam(WOOD,[side*width*.38,y+.055,z-.04],[side*width*.38,y-.012,z+.035],.023,.018,.004);
  }
}

function mobile(row,count) {
  const W=row.w,D=row.d,H=row.h,sx=W/1.67,sz=D/.65,top=H;
  const bodyW=1.53*sx,faceW=1.45*sx,cy=1.12,ty=.67;
  rb(WOOD,0,(.655+top)/2,0,bodyW,top-.655,.055,0.012,smooth);
  rb(FACE,0,cy,.033*sz,faceW,.85,.018*sz,0.008,smooth);
  decal(ART,0,cy,.0422*sz,faceW-.012,.838,'+z');
  trayAndSupplies(faceW,ty,.065*sz,count);
  for(const side of [-1,1]) {
    const x=side*.805*sx;
    rb(FRAME,x,.8225,0,.04*sx,1.445,.04*sz,.008);
    rb(FRAME,x,.1,0,.06*sx,.045,D,.01,smooth);
    for(const end of [-1,1]) {
      rb(RUBBER,x,.1,end*(D/2-.008),.054*sx,.035,.016,.005);
      const z=end*.25*sz;
      cylinder(RUBBER,x,.039,z,.039,.032,{axis:'x',seg:12,res:10});
      cylinder(STEEL,x+side*.017,.039,z,.014,.004,{axis:'x',seg:8,res:10});
      decal(SLOT,x+side*.0192,.039,z,.014,.0018,side>0?'+x':'-x');
      rb(FRAME,x,.08,z,.018,.066,.052,.006);
      if(end===1) {
        rb(STEEL,x,.081,z+.04,.036,.013,.039,.004);
        rb(RUBBER,x,.087,z+.051,.03,.008,.018,.002);
      }
    }
    // Original upright location; a short axle connects it to the board body.
    cylinder(STEEL,side*(.78*sx),1.12,0,.019,.045*sx,{axis:'x',seg:10,res:10});
    cylinder(FRAME,side*(.793*sx),1.12,.025,.026,.012,{axis:'z',seg:10,res:10});
    rb(FRAME,side*(.793*sx),1.085,.034,.016,.055,.014,.005);
    for(const y of [.72,1.49]) screw(side*(bodyW/2-.018),y,.029);
    screw(side*(bodyW/2-.024),1.5,-.029,'-z');
    screw(side*(bodyW/2-.024),.71,-.029,'-z');
    rb(FRAME,x,1.537,0,.042*sx,.016,.042*sz,.005);
  }
  label(0,1.563,.0288,.25,.028,[0,0,256,64]);
  label(.805*sx,.37,.021*sz,.033,.055,[256,64,128,64]);
  label(-.805*sx,.47,.021*sz,.028,.035,[(count===1?0:count===2?128:256),128,128,64]);
  label(0,.72,-.0288,.16,.04,[0,64,256,64],'-z');
}

function easel(row,count) {
  const W=row.w,sx=W/1.18,sz=row.d/.7089;
  const z=.11466*sz,bodyW=W,faceW=1.1*sx,cy=1.08582;
  rb(WOOD,0,cy,z,bodyW,.88,.055*sz,.01,smooth);
  rb(FACE,0,cy,.14666*sz,faceW,.8,.018*sz,.008,smooth);
  decal(ART,0,cy,.1562*sz,faceW-.012,.788,'+z');
  trayAndSupplies(faceW,.66082,.17966*sz,count);
  for(const side of [-1,1]) {
    const bottom=[side*.498*sx,.017,.329*sz],upper=[side*.352*sx,1.575,.12*sz];
    beam(WOOD,bottom,upper,.042*sx,.038*sz,.006);
    beam(RUBBER,[side*.4995*sx,.017,.329*sz],[side*.497*sx,.047,.325*sz],.046*sx,.041*sz,.004);
    screw(side*.365*sx,1.445,.157*sz,'+z',.007);
    screw(side*.435*sx,.735,.244*sz,'+z',.007);
    screw(side*(bodyW/2-.02),1.502,.144*sz);
    screw(side*(bodyW/2-.02),.67,.144*sz);
    screw(side*(bodyW/2-.025),1.5,.086*sz,'-z');
    screw(side*(bodyW/2-.025),.69,.086*sz,'-z');
  }
  beam(WOOD,[0,.019,-.334*sz],[0,1.375,.084*sz],.04,.04*sz,.006);
  beam(RUBBER,[0,.019,-.334*sz],[0,.05,-.325*sz],.044,.043*sz,.004);
  // A small back hinge and folding stay make the original single kickstand functional.
  rb(STEEL,0,1.353,.079*sz,.078,.045,.012,.003);
  cylinder(STEEL,0,1.35,.063*sz,.011,.09,{axis:'x',seg:8,res:10});
  for(const side of [-1,1])screw(side*.025,1.363,.0715*sz,'-z',.005);
  beam(STEEL,[.024,.63,-.145*sz],[.024,.70,.084*sz],.013,.007,.002);
  screw(.024,.633,-.144*sz,'-z',.006);
  screw(.024,.70,.084*sz,'-z',.006);
  label(0,1.506,.143*sz,.245,.028,[256,0,256,64]);
  label(0,.715,.085*sz,.14,.037,[384,64,128,64],'-z');
  label(-W*.33,.66,.251*sz,.031,.024,[(count===1?0:count===2?128:256),128,128,64]);
}

function fitExactly(row) {
  const geometry=allParts().filter(p=>!p.decal);
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const p of geometry)for(let i=0;i<p.positions.length;i+=3)for(let k=0;k<3;k++) {
    min[k]=Math.min(min[k],p.positions[i+k]);max[k]=Math.max(max[k],p.positions[i+k]);
  }
  const target=[row.w,row.h,row.d],scale=target.map((v,k)=>v/(max[k]-min[k]));
  const centre=[(min[0]+max[0])/2,min[1],(min[2]+max[2])/2];
  for(const p of allParts()) {
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    for(let i=0;i<p.positions.length;i+=3) {
      for(let k=0;k<3;k++) {
        p.positions[i+k]=(p.positions[i+k]-centre[k])*scale[k];
        lo[k]=Math.min(lo[k],p.positions[i+k]);hi[k]=Math.max(hi[k],p.positions[i+k]);
        p.normals[i+k]/=scale[k];
      }
      const n=Math.hypot(...p.normals.slice(i,i+3));
      for(let k=0;k<3;k++)p.normals[i+k]/=n;
    }
    p.box={min:lo,max:hi};
  }
  const points=allParts().reduce((n,p)=>n+p.positions.length/3,0);
  if(points>6000)throw new Error(`${row.short}: ${points} points exceeds 6000`);
}

export default async function make(row) {
  const isEasel=row.short.includes('easel-learning-board');
  const count=Number(row.short.match(/-(00[123])-v1$/)[1]);
  const result=await materialsFor(row,isEasel);
  if(isEasel)easel(row,count);else mobile(row,count);
  fitExactly(row);
  return {...result,bake:{strength:.22,far:.16}};
}

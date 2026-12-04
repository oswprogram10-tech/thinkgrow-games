// Paired Korean neighbourhood grocery shops: small hipped-roof A and two-storey rooftop-room B.
import { allParts, box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const rgba = (c) => c.map((v,i) => i === 3 ? v : v / 255);
const mid = (a, b) => (a + b) / 2;
const length = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);

function newFace(P, N, U, I, points, expected) {
  if (points.length < 3) return;
  const a = points[0], b = points[1], c = points[2];
  let n = [(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]), (b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]), (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])];
  if (n[0]*expected[0] + n[1]*expected[1] + n[2]*expected[2] < 0) { points = [...points].reverse(); n = n.map((v) => -v); }
  const nl = Math.hypot(...n) || 1; n = n.map((v) => v / nl);
  const base = P.length / 3, center = points.reduce((s,p) => s.map((v,k) => v+p[k]/points.length), [0,0,0]);
  for (const p of points) { P.push(...p); N.push(...n); U.push(length(center,p), p[1]); }
  for (let i=1;i<points.length-1;i++) I.push(base,base+i,base+i+1);
}

function solidQuad(material, top, thickness, outward, center = [0,0,0]) {
  const P=[],N=[],U=[],I=[], bottom=top.map(([x,y,z])=>[x,y-thickness,z]);
  newFace(P,N,U,I,top,outward);
  newFace(P,N,U,I,[...bottom].reverse(),outward.map((v)=>-v));
  for(let i=0;i<top.length;i++){
    const j=(i+1)%top.length, a=top[i], b=top[j], m=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2], side=[m[0]-center[0],0,m[2]-center[2]];
    newFace(P,N,U,I,[a,b,bottom[j],bottom[i]],side);
  }
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<P.length;i+=3)for(let k=0;k<3;k++){min[k]=Math.min(min[k],P[i+k]);max[k]=Math.max(max[k],P[i+k]);}
  allParts().push({material,positions:P,normals:N,uvs:U,indices:I,box:{min,max}});
}

function triangle(material, points, expected) {
  const P=[],N=[],U=[],I=[];newFace(P,N,U,I,points,expected);
  const min=[0,1,2].map((k)=>Math.min(...points.map((p)=>p[k]))),max=[0,1,2].map((k)=>Math.max(...points.map((p)=>p[k])));
  allParts().push({material,positions:P,normals:N,uvs:U,indices:I,box:{min,max}});
}

function wallAlongZ(mat, plane, normal, y0, y1, x0, x1, openings, thickness, options={}) {
  const xs=[x0,x1],ys=[y0,y1];
  for(const o of openings){xs.push(Math.max(x0,o.a-o.width/2),Math.min(x1,o.a+o.width/2));ys.push(Math.max(y0,o.y0),Math.min(y1,o.y1));}
  const uniq=(a)=>[...new Set(a.filter(Number.isFinite).map((v)=>+v.toFixed(5)))].sort((a,b)=>a-b),X=uniq(xs),Y=uniq(ys);
  for(let i=0;i<X.length-1;i++)for(let j=0;j<Y.length-1;j++){
    const cx=mid(X[i],X[i+1]),cy=mid(Y[j],Y[j+1]);
    const open=openings.some((o)=>Math.abs(cx-o.a)<o.width/2-1e-5&&cy>o.y0+1e-5&&cy<o.y1-1e-5);
    if(!open)box(mat,cx,cy,plane-normal*thickness/2,X[i+1]-X[i],Y[j+1]-Y[j],thickness,options);
  }
}

function wallAlongX(mat, plane, normal, y0, y1, z0, z1, openings, thickness, options={}) {
  const zs=[z0,z1],ys=[y0,y1];
  for(const o of openings){zs.push(Math.max(z0,o.a-o.width/2),Math.min(z1,o.a+o.width/2));ys.push(Math.max(y0,o.y0),Math.min(y1,o.y1));}
  const uniq=(a)=>[...new Set(a.filter(Number.isFinite).map((v)=>+v.toFixed(5)))].sort((a,b)=>a-b),Z=uniq(zs),Y=uniq(ys);
  for(let i=0;i<Z.length-1;i++)for(let j=0;j<Y.length-1;j++){
    const cz=mid(Z[i],Z[i+1]),cy=mid(Y[j],Y[j+1]);
    const open=openings.some((o)=>Math.abs(cz-o.a)<o.width/2-1e-5&&cy>o.y0+1e-5&&cy<o.y1-1e-5);
    if(!open)box(mat,plane-normal*thickness/2,cy,cz,thickness,Y[j+1]-Y[j],Z[i+1]-Z[i],options);
  }
}

function windowFrame(M, axis, normal, along, y0, y1, span, plane, products=true, kind='organic') {
  const h=y1-y0, cy=mid(y0,y1), frameZ=plane+normal*0.046, glassZ=plane+normal*0.014;
  const horizontal=(mat,y,w,t,z)=>axis==='z'?box(mat,along,y,z,w,t,0.055):box(mat,z,y,along,0.055,t,w);
  const vertical=(mat,x,y,h,t,z)=>axis==='z'?box(mat,x,y,z,t,h,0.055):box(mat,z,y,x,0.055,h,t);
  const paneWidth=span-0.13,paneHeight=h-0.13;
  if(axis==='z') box(M.glass,along,cy,glassZ,paneWidth,paneHeight,0.026);
  else box(M.glass,glassZ,cy,along,0.026,paneHeight,paneWidth);
  for(const side of [-1,1])vertical(M.trim,along+side*(span/2-0.035),cy,h,0.07,frameZ);
  horizontal(M.trim,y0+0.035,span,0.07,frameZ);horizontal(M.trim,y1-0.035,span,0.07,frameZ);
  vertical(M.trim,along,cy,h-0.1,0.045,plane+normal*0.057);
  horizontal(M.trim,cy,span-0.1,0.042,plane+normal*0.058);
  // Sills project clearly from the rendered wall and tuck under each framed pane.
  horizontal(M.sill,y0-0.035,span+0.12,0.075,plane+normal*0.055);
  if(products&&axis==='z'){
    const shelfZ=plane-normal*0.15;
    box(M.shelf,along,y0+0.18,shelfZ,span-0.18,0.045,0.24);
    const colors=kind==='organic'?[M.green,M.orange,M.red,M.green,M.gold]:[M.red,M.gold,M.cobalt,M.orange,M.green];
    for(let i=0;i<5;i++){
      const px=along+(i-2)*(span-0.3)/5,py=y0+0.32+(i%2)*0.08,pz=plane-normal*0.17;
      if(kind==='organic'){
        cylinder(colors[i],px,py,pz,0.07,0.14,{seg:8,res:0.2});
        cylinder(M.leaf,px,py+0.09,pz,0.028,0.035,{seg:8,res:0.2});
      }else{
        box(colors[i],px,py,pz,0.13,0.22,0.14);
        box(M.labelInk,px,py,pz+normal*0.074,0.07,0.045,0.008);
      }
    }
  } else if(products){
    const shelfZ=plane-normal*0.15;
    box(M.shelf,plane-normal*0.15,y0+0.2,along,0.24,0.045,span-0.18);
  }
}

function door(M, axis, normal, along, plane, floorY, width, height, back=false) {
  const face=plane+normal*0.035,yc=floorY+height/2,frame=plane+normal*(back?0.025:0.049),detail=face+normal*(back?0.005:0.035);
  if(axis==='z'){
    box(M.door,along,yc,plane+normal*0.018,width-0.13,height,0.055);
    for(const s of [-1,1])box(M.trim,along+s*(width/2-0.015),floorY+height/2,frame,0.12,height+0.06,0.09);
    box(M.trim,along,floorY+height+0.025,frame,width+0.08,0.12,0.09);
    box(M.doorPanel,along,yc-0.39,detail,width-0.27,height*0.30,0.025);
    box(M.doorPanel,along,yc-0.86,detail,width-0.27,height*0.18,0.025);
    box(M.brass,along+width*0.28,yc-0.02,face+normal*(back?0.01:0.062),0.045,0.12,0.035);
    cylinder(M.brass,along+width*0.28,yc-0.02,face+normal*(back?0:0.085),0.032,0.018,{axis:'y',seg:8,res:0.2});
    if(!back) box(M.glass,along,yc+height*0.31,face+normal*0.052,width*0.31,0.23,0.018);
    box(M.sill,along,floorY+0.055,plane-normal*0.08,width+0.12,0.07,0.22);
  }
}

function hipRoof(M,W,D,eave,topY) {
  const rw=Math.min(1.05,W*0.19),rd=Math.min(0.48,D*0.14), z=D/2, x=W/2;
  const front=[[-x,eave,z],[x,eave,z],[rw/2,topY,rd/2],[-rw/2,topY,rd/2]];
  const back=[[-x,eave,-z],[-rw/2,topY,-rd/2],[rw/2,topY,-rd/2],[x,eave,-z]];
  const left=[[-x,eave,-z],[-x,eave,z],[-rw/2,topY,rd/2],[-rw/2,topY,-rd/2]];
  const right=[[x,eave,-z],[rw/2,topY,-rd/2],[rw/2,topY,rd/2],[x,eave,z]];
  solidQuad(M.roof,front,0.075,[0,1,1],[0,eave,0]);
  solidQuad(M.roof,back,0.075,[0,1,-1],[0,eave,0]);
  solidQuad(M.roof,left,0.075,[-1,1,0],[0,eave,0]);
  solidQuad(M.roof,right,0.075,[1,1,0],[0,eave,0]);
  box(M.roof,0,topY-0.035,0,rw,0.07,rd);
  // Fine fascia, gutters and downspout ends follow the original broad hipped eaves.
  box(M.roof,0,eave-0.035,z-0.035,W,0.07,0.07);box(M.roof,0,eave-0.035,-z+0.035,W,0.07,0.07);
  box(M.roof,-x+0.035,eave-0.035,0,0.07,0.07,D);box(M.roof,x-0.035,eave-0.035,0,0.07,0.07,D);
}

function gableRoof(M,W,D,eave,topY) {
  const x=W/2,z=D/2;
  solidQuad(M.roof,[[-x,eave,z],[x,eave,z],[x,topY,0],[-x,topY,0]],0.075,[0,1,1],[0,eave,0]);
  solidQuad(M.roof,[[-x,eave,-z],[-x,topY,0],[x,topY,0],[x,eave,-z]],0.075,[0,1,-1],[0,eave,0]);
  triangle(M.upper,[[x,eave,-z],[x,eave,z],[x,topY,0]],[1,0,0]);
  triangle(M.upper,[[-x,eave,z],[-x,eave,-z],[-x,topY,0]],[-1,0,0]);
  box(M.roof,0,topY-0.035,0,W,0.07,0.065);
}

function sideFixtures(M, C, sideX, sidePlane, zBack, zFront, bodyHalfX, floorTop, isB) {
  const acZ=mid(zBack,zFront)-0.45, acY=0.94, acDepth=0.19, acW=0.58, acH=0.38;
  const acX=sidePlane+C.normal*acDepth/2;
  box(M.ac,acX,acY,acZ,acDepth,acH,acW);
  for(let i=-2;i<=2;i++)box(M.metal,acX+C.normal*(acDepth/2+0.007),acY+i*0.055,acZ,0.012,0.025,acW*0.76);
  for(const sign of [-1,1]){
    box(M.metal,sidePlane+C.normal*0.035,acY-0.23,acZ+sign*0.16,0.06,0.035,0.08);
  }
  // A slim, wall-mounted rainwater stack with two brackets and a turned shoe.
  const pipeX=sidePlane+C.normal*0.03,pipeZ=zBack+0.22,pipeTop=Math.min(floorTop-0.12,2.52);
  box(M.pipe,pipeX,(0.18+pipeTop)/2,pipeZ,0.075,pipeTop-0.18,0.075);
  for(const y of [0.55,1.55,2.35])box(M.metal,pipeX+C.normal*0.025,y,pipeZ,0.12,0.045,0.045);
  box(M.pipe,pipeX+C.normal*0.06,0.20,pipeZ+0.09,0.07,0.07,0.24);
  if(isB){
    // Low and wide condenser on the flat terrace, tucked beside the retained rooftop room.
    const bx=-0.82,by=5.045,bz=zBack+0.6;
    roundedBox(M.ac,bx,by,bz,0.72,0.22,0.5,0.035,{seg:2,res:0.22});
    for(let i=0;i<5;i++)box(M.metal,bx-0.23+i*0.115,by,bz+0.254,0.025,0.13,0.012);
  }
}

function addPlant(M,x,z,scale=1,flower=false){
  const potH=0.22*scale,r=0.15*scale;
  cylinder(M.pot,x,potH/2,z,r,potH,{seg:9,res:0.16});
  cylinder(M.soil,x,potH*0.86,z,r*0.77,0.035*scale,{seg:9,res:0.16});
  for(let i=0;i<5;i++){
    const a=i*2*Math.PI/5,dx=Math.cos(a)*r*0.48,dz=Math.sin(a)*r*0.48;
    box(flower?M.flower:M.leaf,x+dx,potH+0.17*scale,z+dz,0.12*scale,0.31*scale,0.13*scale);
  }
  box(M.stem,x,potH+0.17*scale,z,0.04*scale,0.33*scale,0.04*scale);
}

function makeMaterialSet(type,isB){
  const palettes={
    organic:{
      A:{wall:[224,229,187],upper:[232,230,193],roof:[61,86,82],trim:[255,236,193],awning:[126,171,91],sign:[34,100,67],door:[17,86,68],accent:[217,119,66],upperAccent:[91,135,89]},
      B:{wall:[239,202,111],upper:[239,222,145],roof:[61,79,73],trim:[255,233,177],awning:[205,102,49],sign:[80,109,49],door:[16,86,67],accent:[166,92,55],upperAccent:[119,145,62]},
    },
    imported:{
      A:{wall:[234,178,145],upper:[242,198,157],roof:[57,74,103],trim:[255,225,184],awning:[202,83,62],sign:[112,42,54],door:[41,65,109],accent:[223,160,61],upperAccent:[138,78,76]},
      B:{wall:[130,190,218],upper:[170,214,231],roof:[44,66,105],trim:[255,225,168],awning:[181,56,79],sign:[37,73,133],door:[48,64,126],accent:[226,157,55],upperAccent:[78,112,163]},
    },
  };
  const p=palettes[type][isB?'B':'A'];
  const defs=[
    ['Shop plaster',p.wall],['Slate roof',p.roof],['Warm ivory frames and stone',p.trim],
    ['Clear aqua window glass',[111,190,201,0.74]],['Saturated shop door',p.door],['Canopy paint',p.awning],
    ['Korean sign',p.sign],['Birch display timber',[189,135,83]],['Interior warm plaster',p.upper],
    ['Ventilated outdoor unit',[226,229,218]],['Drainpipe and metal',[87,102,102]],['Green groceries',[92,159,67]],
    ['Citrus and peppers',[236,163,46]],['Red produce',[206,68,47]],['Herb leaves',[58,137,58]],
    ['Shop shelves',[138,92,54]],['Small gold fittings',[223,175,83]],['Fruit basket',[191,129,60]],
    ['Door inset panels',[53,112,97]],['Canopy alternate',p.accent],['Display label ink',[69,59,48]],
    ['Flower petals',[238,139,159]],['Soft planter',[185,116,80]],['Potting soil',[91,72,53]],
    ['Bright awning stripe',p.trim],['Upper store colour',p.upperAccent],['Sign image',null],['Address plate',null],
    ['Threshold stone',[223,213,184]],['Condenser grille',[115,127,125]],['Deep blue imported goods',[48,93,157]],
  ];
  const materials=defs.map(([name,c],i)=>({name,...(i===26?{texture:0}:i===27?{texture:1}:{color:rgba(c)})}));
  return {materials,M:{wall:0,roof:1,trim:2,glass:3,door:4,awning:5,sign:6,wood:7,upper:8,ac:9,pipe:10,green:11,orange:12,red:13,leaf:14,shelf:15,brass:16,fruit:17,doorPanel:18,accent:19,labelInk:20,flower:21,pot:22,soil:23,stripe:24,upperAccent:25,signMat:26,address:27,sill:28,metal:29,cobalt:30,normal:1}};
}

export default async function makeShop(row,type='organic'){
  const isB=/b-v1$/.test(row.short||'');
  const {materials,M}=makeMaterialSet(type,isB),W=row.w,D=row.d,H=row.h,E=row.entrance||{x:0,z:D/2-0.2,nx:0,nz:1};
  const N={normal:E.nz||1};
  const faceZ=E.z+0.10,backZ=-D/2,bodyHalfX=W/2-0.24,wallT=0.14;
  const backOpening={a:0,width:0.82,y0:0.14,y1:2.08};
  const lowerDoor={a:E.x,width:0.9,y0:0.14,y1:2.12};
  const lowerWins=[{a:E.x-1.47,width:1.25,y0:0.84,y1:1.76},{a:E.x+1.47,width:1.25,y0:0.84,y1:1.76}];
  const sideWin={a:mid(backZ,faceZ)-0.02,width:1.08,y0:0.9,y1:1.69};
  const openFront=[lowerDoor,...lowerWins];

  // An interior floor, perimeter walls and actual window/door openings preserve the original street-shop footprint.
  box(M.upper,0,0.07,mid(backZ,faceZ),bodyHalfX*2-0.16,0.14,faceZ-backZ-0.16);
  wallAlongZ(M.wall,faceZ,1,0.14,isB?2.66:2.65,-bodyHalfX,bodyHalfX,openFront,wallT);
  wallAlongZ(M.wall,backZ,-1,0.14,isB?2.66:2.65,-bodyHalfX,bodyHalfX,[backOpening],wallT);
  for(const s of [-1,1]){
    const plane=s*bodyHalfX,op=s===1?[sideWin]:[{...sideWin,a:sideWin.a+0.52}];
    wallAlongX(M.wall,plane,s,0.14,isB?2.66:2.65,backZ+wallT,faceZ-wallT,op,wallT);
    windowFrame(M, 'x',s,op[0].a,op[0].y0,op[0].y1,op[0].width,plane,true,type);
  }
  for(const w of lowerWins)windowFrame(M,'z',1,w.a,w.y0,w.y1,w.width,faceZ,true,type);
  door(M,'z',1,E.x,E.z-0.018,0.14,lowerDoor.width,lowerDoor.y1-lowerDoor.y0,false);
  door(M,'z',-1,backOpening.a,backZ+0.07,0.14,backOpening.width,backOpening.y1-backOpening.y0,true);
  box(M.sill,0,0.07,backZ+0.08,1.06,0.14,0.16);

  // Flat two-step entry, a wall-touching hanging sign, light, house number and narrow striped canopy.
  box(M.sill,E.x,0.055,E.z+0.11,1.08,0.11,0.20);
  box(M.sill,E.x,0.135,E.z-0.035,0.94,0.09,0.18);
  box(M.awning,E.x-0.54,1.97,faceZ+0.045,0.095,0.16,0.07);
  box(M.brass,E.x-0.54,1.99,faceZ+0.088,0.035,0.06,0.02);
  box(M.trim,E.x+0.60,1.88,faceZ+0.055,0.16,0.22,0.07);
  box(M.brass,E.x+0.60,1.88,faceZ+0.096,0.075,0.115,0.015);
  const canopyW=W,canopyD=isB?0.66:0.58,canopyY=isB?2.47:2.28,canopyH=0.18,canopyZ=D/2-canopyD/2;
  const signW=1.55,signH=0.48,signD=0.12,signY=canopyY+canopyH/2+signH/2+0.025,signZ=D/2-signD/2-0.003;
  roundedBox(M.sign,0,signY,signZ,signW,signH,signD,0.04,{seg:2,res:0.2});
  decal(M.signMat,0,signY,signZ+signD/2+0.003,signW-0.12,signH-0.10,'+z');
  for(const x of [-0.58,0.58])box(M.wood,x,mid(signY-signH/2,canopyY+canopyH/2),signZ,0.035,signY-signH/2-(canopyY+canopyH/2)+0.03,0.045);
  box(M.trim,E.x+0.77,1.86,faceZ+0.024,0.40,0.24,0.045);
  decal(M.address,E.x+0.77,1.86,faceZ+0.049,0.34,0.19,'+z');

  box(M.awning,0,canopyY,canopyZ,canopyW,canopyH,canopyD);
  const stripeCount=10,stripeW=canopyW/stripeCount;
  for(let i=0;i<stripeCount;i++)if(i%2===0)box(M.stripe,-canopyW/2+stripeW*(i+0.5),canopyY+canopyH/2+0.008,canopyZ,stripeW*0.52,0.016,canopyD*0.96);
  box(M.trim,0,canopyY-canopyH/2-0.025,canopyZ+canopyD/2-0.045,canopyW-0.04,0.055,0.07);
  if(isB){
    for(const x of [-W/2+0.11,W/2-0.11]){
      box(M.wood,x,canopyY/2,canopyZ+canopyD/2-0.06,0.10,canopyY,0.10);
      box(M.trim,x,0.10,canopyZ+canopyD/2-0.10,0.16,0.20,0.16);
      box(M.wood,x,canopyY-0.16,canopyZ+canopyD/2-0.10,0.17,0.055,0.16);
    }
  }
  // Twin crates, a recycling bin and leafy pots sit close to the facade, never on a broad extra base.
  const streetZ=Math.min(D/2-0.38,E.z+0.33);
  for(let i=0;i<2;i++){
    const x=-W/2+0.62+i*0.38;
    box(M.fruit,x,0.25,streetZ,0.31,0.34,0.30);
    box(M.wood,x,0.43,streetZ,0.31,0.045,0.30);
    for(let j=0;j<3;j++)cylinder(i?M.orange:M.green,x-0.09+j*0.09,0.49,streetZ,0.052,0.11,{seg:8,res:0.2});
  }
  addPlant(M,W/2-0.56,streetZ,0.82,type==='imported');
  box(M.ac,W/2-0.60,0.27,streetZ-0.36,0.34,0.52,0.38);
  box(M.trim,W/2-0.60,0.54,streetZ-0.36,0.38,0.045,0.42);
  // One shallow curbside bench, tucked beneath the shop window and wholly on the footprint.
  const benchX=-W/2+0.72,benchZ=E.z-0.13;
  box(M.wood,benchX,0.39,benchZ,0.83,0.09,0.28);
  box(M.wood,benchX,0.67,benchZ-0.09,0.83,0.43,0.075);
  for(const s of [-1,1])box(M.metal,benchX+s*0.31,0.21,benchZ,0.055,0.34,0.22);

  let textures;
  if(type==='organic') textures=[
    await labelTexture([{text:'유기농 식품점',size:38,color:'#315e39'},{text:'신선한 동네 먹거리',size:24,color:'#80603a'}],{paper:'#fff2cd',border:'#a7b875',radius:12,out:[256,128]}),
    await labelTexture([{text:'12-3',size:48,color:'#526243'}],{width:180,height:100,paper:'#fff4d9',border:'#aebc86',radius:8,out:[128,64]}),
  ];
  else textures=[
    await labelTexture([{text:'수입식품',size:42,color:'#414e77'},{text:'세계과자 · 커피',size:25,color:'#76583f'}],{paper:'#fff0cc',border:'#9b8e9e',radius:12,out:[256,128]}),
    await labelTexture([{text:'12-3',size:48,color:'#47577b'}],{width:180,height:100,paper:'#fff4d9',border:'#879db5',radius:8,out:[128,64]}),
  ];

  const floorTop=isB?2.66:2.65,frontHalf=bodyHalfX;
  if(!isB){
    hipRoof(M,W,D,2.66,H);
    // Low vents on the back roof plane stay below the existing hipped roof line.
    const ventZ=-D*0.31,ventY=2.90;
    box(M.pipe,0.62,ventY,ventZ,0.27,0.15,0.24);
    for(const x of [0.54,0.62,0.70])box(M.metal,x,ventY,ventZ+0.126,0.025,0.095,0.012);
    cylinder(M.pipe,-0.78,2.91,-D*0.34,0.085,0.22,{seg:8,res:0.2});
    cylinder(M.roof,-0.78,3.03,-D*0.34,0.10,0.035,{seg:8,res:0.2});
  }else{
    // The expanded variant keeps its two shop levels, flat parapeted roof deck and centered little gable room.
    const topFront=faceZ,topBack=backZ+0.01,topHalf=W/2-0.20,topWallT=0.15;
    box(M.upper,0,2.85,mid(backZ,faceZ),bodyHalfX*2-0.08,0.38,faceZ-backZ-0.08);
    const upperWins=[{a:-1.82,width:0.94,y0:3.72,y1:4.55},{a:0,width:0.94,y0:3.72,y1:4.55},{a:1.82,width:0.94,y0:3.72,y1:4.55}];
    wallAlongZ(M.upperAccent,topFront,1,3.04,4.91,-topHalf,topHalf,upperWins,topWallT);
    wallAlongZ(M.upperAccent,topBack,-1,3.04,4.91,-topHalf,topHalf,[],topWallT);
    const upSideWin={a:mid(topBack,topFront),width:1.03,y0:3.73,y1:4.55};
    for(const s of [-1,1]){
      const plane=s*topHalf;
      wallAlongX(M.upperAccent,plane,s,3.04,4.91,topBack+topWallT,topFront-topWallT,s===1?[upSideWin]:[{...upSideWin,a:upSideWin.a-0.32}],topWallT);
      const sw=s===1?upSideWin:{...upSideWin,a:upSideWin.a-0.32};windowFrame(M,'x',s,sw.a,sw.y0,sw.y1,sw.width,plane,false,type);
    }
    for(const w of upperWins)windowFrame(M,'z',1,w.a,w.y0,w.y1,w.width,topFront,true,type);
    // Terrace slab and three low parapets leave the central gable volume prominent from every street view.
    const roofTop=4.99,roofHalf=topHalf,roofD=topFront-topBack;
    box(M.roof,0,4.96,mid(topBack,topFront),roofHalf*2,0.12,roofD);
    const parapetY=5.105,parapetH=0.22;
    box(M.trim,0,parapetY,topFront-0.04,roofHalf*2,parapetH,0.12);
    box(M.trim,0,parapetY,topBack+0.065,roofHalf*2,parapetH,0.12);
    box(M.trim,-roofHalf+0.06,parapetY,mid(topBack,topFront),0.12,parapetH,roofD-0.2);
    box(M.trim,roofHalf-0.06,parapetY,mid(topBack,topFront),0.12,parapetH,roofD-0.2);
    const hutW=2.25,hutD=1.58,hutEave=5.20,hutZ=mid(topBack,topFront)+0.03;
    box(M.upper,0,5.105,hutZ,hutW,0.30,hutD);
    gableRoof(M,hutW,hutD,hutEave,H);
    // The lower shop has its broad street canopy; the upper storefront keeps its bright framed windows.
    // Low rooftop hardware and a compact tank preserve the humble Korean-market rooftop silhouette.
    sideFixtures(M,{normal:1},1,bodyHalfX,backZ,faceZ,bodyHalfX,floorTop,true);
    const tankZ=topBack+0.42;
    cylinder(M.pipe,0.93,5.07,tankZ,0.16,0.22,{seg:10,res:0.18});
    cylinder(M.trim,0.93,5.19,tankZ,0.17,0.035,{seg:10,res:0.18});
  }
  if(!isB)sideFixtures(M,{normal:1},1,bodyHalfX,backZ,faceZ,bodyHalfX,floorTop,false);

  const signText=type==='organic'?'유기농 식품점':'수입식품점';
  const texturesResolved=textures;
  // Return the same Korean sign/address textures for each A/B pair and keep deeply nested frames bright.
  void signText;
  return {materials,textures:texturesResolved,bake:{strength:0.15}};
}

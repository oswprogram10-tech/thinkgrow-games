// Bicycle bundle prp175. The steering end remains -z, as in every source GLB.
// Each entry was sampled separately from its original's COLOR_0 * material factor.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, paintTexture, metalTexture, fabricTexture, woodTexture, drawing } from '../../style.mjs';
import sharp from 'sharp';

const MODELS = {
  'v96-city-bicycle-001-v1': { child: false, version: 1, paint: [115,152,164], steel: [85,104,112], rim: [85,104,121], rubber: [10,14,17], saddle: [30,47,58], wood: [154,115,73], ivory: [218,206,175] },
  'v96-city-bicycle-003-v1': { child: false, version: 3, paint: [175,128,147], steel: [85,104,112], rim: [85,104,121], rubber: [10,14,17], saddle: [30,47,58], wood: [154,115,73], ivory: [218,206,175] },
  'v96-city-bicycle-002-v1': { child: false, version: 2, paint: [139,157,101], steel: [85,104,112], rim: [85,104,121], rubber: [10,14,17], saddle: [30,47,58], wood: [154,115,73], ivory: [218,206,175] },
  'v96-child-bicycle-001-v1': { child: true, version: 1, paint: [115,152,164], steel: [85,104,112], rim: [85,104,121], rubber: [10,14,17], saddle: [30,47,58], training: [32,42,50], ivory: [218,206,175] },
  'v96-child-bicycle-003-v1': { child: true, version: 3, paint: [175,128,147], steel: [85,104,112], rim: [85,104,121], rubber: [10,14,17], saddle: [30,47,58], training: [32,42,50], ivory: [218,206,175] },
  'v96-child-bicycle-002-v1': { child: true, version: 2, paint: [139,157,101], steel: [85,104,112], rim: [85,104,121], rubber: [10,14,17], saddle: [30,47,58], training: [32,42,50], wood: [154,115,73], ivory: [218,206,175] },
};
const M = { paint:0, steel:1, rim:2, tire:3, saddle:4, wood:5, ivory:6, training:7, label:8, amber:9, red:10, groove:11 };
const TAU = Math.PI * 2;
const sub = (a,b) => a.map((v,k)=>v-b[k]);
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit = a => { const l=Math.hypot(...a); return a.map(v=>v/l); };

function part(material, positions, normals, uvs, indices) {
  const min=[0,1,2].map(k=>Math.min(...positions.filter((_,i)=>i%3===k)));
  const max=[0,1,2].map(k=>Math.max(...positions.filter((_,i)=>i%3===k)));
  const p={material,positions,normals,uvs,indices,box:{min,max}};
  allParts().push(p); return p;
}

// Small welded meshes leave ample room for mechanical detail under 6,000 points.
function pipe(material,a,b,r,{seg=8,caps=false}={}) {
  const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[0])<0.8?[1,0,0]:[0,1,0])),v=cross(axis,u);
  const P=[],N=[],U=[],I=[],len=Math.hypot(...sub(b,a));
  for(let end=0;end<2;end++) for(let i=0;i<=seg;i++) {
    const c=Math.cos(i/seg*TAU),s=Math.sin(i/seg*TAU),n=u.map((q,k)=>q*c+v[k]*s),at=end?b:a;
    P.push(...at.map((q,k)=>q+n[k]*r)); N.push(...n); U.push(i/seg,len*end/.16);
  }
  for(let i=0;i<seg;i++){const j=i+seg+1;I.push(i,i+1,j+1,i,j+1,j);}
  if(caps) for(const end of caps===true?[0,1]:[1]) {
    const at=end?b:a,base=P.length/3,n=axis.map(q=>q*(end?1:-1));
    P.push(...at);N.push(...n);U.push(.5,.5);
    for(let i=0;i<=seg;i++) {const c=Math.cos(i/seg*TAU),s=Math.sin(i/seg*TAU);P.push(...at.map((q,k)=>q+r*(u[k]*c+v[k]*s)));N.push(...n);U.push(.5+c*.5,.5+s*.5);}
    for(let i=0;i<seg;i++) I.push(...(end?[base,base+i+1,base+i+2]:[base,base+i+2,base+i+1]));
  }
  return part(material,P,N,U,I);
}

function ring(material,c,R,r,{steps=32,sides=6,xScale=1}={}) {
  const P=[],N=[],U=[],I=[];
  for(let i=0;i<=steps;i++) for(let j=0;j<=sides;j++) {
    const a=i/steps*TAU,t=j/sides*TAU,ct=Math.cos(t),st=Math.sin(t),ca=Math.cos(a),sa=Math.sin(a);
    P.push(c[0]+r*st*xScale,c[1]+(R+r*ct)*ca,c[2]+(R+r*ct)*sa);
    N.push(...unit([st/xScale,ct*ca,ct*sa]));U.push(i/steps*8,j/sides);
  }
  for(let i=0;i<steps;i++)for(let j=0;j<sides;j++){const k=i*(sides+1)+j;I.push(k,k+sides+2,k+1,k,k+sides+1,k+sides+2);}
  return part(material,P,N,U,I);
}

function rb(m,x,y,z,w,h,d,r=.004) {return roundedBox(m,x,y,z,w,h,d,r,{seg:1,res:10,uv:.22});}
function small(m,x,y,z,w,h,d) {return box(m,x,y,z,w,h,d,{uv:.12});}
function bolt(x,y,z,axis='x',r=.011) {const outward=({x,y,z}[axis]<0?-1:1),v={x:[outward,0,0],y:[0,outward,0],z:[0,0,outward]}[axis];pipe(M.rim,[x-v[0]*.002,y-v[1]*.002,z-v[2]*.002],[x+v[0]*.002,y+v[1]*.002,z+v[2]*.002],r,{seg:6,caps:'end'});}
function line(m,pts,r=.003,seg=5){for(let i=1;i<pts.length;i++)pipe(m,pts[i-1],pts[i],r,{seg});}
function label(x,y,z,w,h,facing,tile=0) {
  const p=decal(M.label,x,y,z,w,h,facing),col=tile%2,row=Math.floor(tile/2);
  for(let i=0;i<p.uvs.length;i+=2){p.uvs[i]=(p.uvs[i]+col)/2;p.uvs[i+1]=(p.uvs[i+1]+row)/2;}return p;
}

function wheel(c,r) {
  ring(M.tire,c,r-.024,.024,{steps:40,sides:8});
  ring(M.rim,c,r-.036,.007,{steps:32,sides:4});
  pipe(M.rim,[-.05,c[1],c[2]],[.05,c[1],c[2]],.031,{seg:12,caps:true});
  // Ten individual spokes, with alternating flanges and slightly crossed lacing.
  for(let i=0;i<10;i++) {
    const a=i/10*TAU,sg=i%2?1:-1;
    pipe(M.rim,[sg*.029,c[1]+.022*Math.cos(a+.22),c[2]+.022*Math.sin(a+.22)],[sg*.007,c[1]+(r-.037)*Math.cos(a),c[2]+(r-.037)*Math.sin(a)],.0025,{seg:4});
  }
  for(const s of [-1,1])bolt(s*.053,c[1],c[2]);
  const a=.76;pipe(M.tire,[0,c[1]+(r-.049)*Math.cos(a),c[2]+(r-.049)*Math.sin(a)],[0,c[1]+(r-.026)*Math.cos(a),c[2]+(r-.026)*Math.sin(a)],.0035,{seg:5,caps:true});
  const reflector=small(M.amber,0,c[1]+r*.53,c[2]+r*.16,.014,r*.17,.012);
  transform(reflector,{rotX:16,about:[0,c[1]+r*.53,c[2]+r*.16]});
  const z=c[2]+(c[2]<0?1:-1)*r*.59,y=c[1]+r*.8;
  for(const s of [-1,1]) {
    pipe(M.steel,[0,y+.032,z],[s*.036,y,z],.004,{seg:4});
    small(M.saddle,s*.019,y-.003,z,.008,.018,.025);
  }
}

function basket({x=0,y,z,w,d,h,lid=false,doubleStripe=false}) {
  rb(M.wood,x,y+.025,z,w,.05,d,.005);
  const thick=.014;
  for(const side of [-1,1]) {
    rb(M.paint,x+side*(w/2-thick/2),y+h/2,z,thick,h,d,.003);
    rb(M.paint,x,y+h/2,z+side*(d/2-thick/2),w-thick,h,thick,.003);
    pipe(M.paint,[x+side*(w/2-.006),y+h-.006,z-d/2+.006],[x+side*(w/2-.006),y+h-.006,z+d/2-.006],.006,{seg:6});
    pipe(M.paint,[x-w/2+.006,y+h-.006,z+side*(d/2-.006)],[x+w/2-.006,y+h-.006,z+side*(d/2-.006)],.006,{seg:6});
    for(let i=1;i<=3;i++)small(M.groove,x+side*(w/2+.0003),y+.05+(h-.07)*i/4,z,.0016,.002,d-.025);
    // The bolts and corner seams sit on the existing coloured basket walls.
    for(const zz of [-1,1])bolt(x+side*(w/2+.002),y+.055,z+zz*(d/2-.027),'x',.006);
  }
  const stripeXs=doubleStripe?[0,w*.3]:[w*.3];
  if(!lid)for(const xx of stripeXs)rb(M.ivory,x+xx,y+h/2,z-d/2-.004,.03,h*.8,.012,.002);
  label(x-.035,y+h*.58,z-d/2-.005,.11,.046,'-z',0);
  if(lid) {
    rb(M.ivory,x,y+h+.015,z,w+.02,.035,d+.02,.005);
    for(const xx of [-w*.29,w*.29])pipe(M.steel,[x+xx-.018,y+h+.008,z+d/2+.006],[x+xx+.018,y+h+.008,z+d/2+.006],.006,{seg:6,caps:true});
    rb(M.steel,x,y+h-.014,z-d/2-.012,.033,.035,.01,.003);
    bolt(x,y+h-.013,z-d/2-.02,'z',.006);
  }
  const lockCenter=[x-.043,y+.056,z+d*.15];
  const lock=ring(M.saddle,lockCenter,.028,.006,{steps:12,sides:4});
  transform(lock,{rotZ:90,about:lockCenter});
  small(M.steel,lockCenter[0]+.027,lockCenter[1],lockCenter[2],.022,.012,.014);
}

function saddle(y) {
  // Same 20 x 26 cm seat footprint and height as the source, with soft edge piping.
  rb(M.saddle,0,y,.24,.2,.045,.26,.016);
  line(M.rim,[[-.078,y-.016,.127],[-.089,y-.016,.145],[-.089,y-.016,.335],[-.078,y-.016,.352],[.078,y-.016,.352],[.089,y-.016,.335],[.089,y-.016,.145],[.078,y-.016,.127],[-.078,y-.016,.127]],.0018,4);
  for(const s of [-1,1]) {
    pipe(M.steel,[s*.045,y-.035,.15],[s*.045,y-.035,.32],.004,{seg:5});
    for(let i=0;i<5;i++)small(M.rim,s*.073,y+.0227,.18+i*.023,.005,.0008,.009);
  }
  rb(M.saddle,0,y-.024,.371,.055,.024,.012,.003);
  small(M.red,0,y-.024,.3772,.041,.014,.0015);
}

async function textures() {
  const hex=c=>'#'+c.map(v=>v.toString(16).padStart(2,'0')).join('');
  const paper=hex(PALETTE.ivory),ink=hex(PALETTE.charcoal),accent=hex(PALETTE.navy);
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="${paper}"/><g fill="none" stroke="${accent}" stroke-width="3"><rect x="6" y="6" width="244" height="116" rx="12"/><rect x="262" y="6" width="244" height="116" rx="12"/><rect x="6" y="134" width="244" height="116" rx="12"/><rect x="262" y="134" width="244" height="116" rx="12"/></g><g fill="${ink}" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif"><text x="128" y="76" font-size="39">안전 주행</text><text x="384" y="76" font-size="42">천천히</text><text x="128" y="193" font-size="32">자전거</text><text x="128" y="226" font-size="20">CITY • 03</text><text x="384" y="196" font-size="34">함께 타요</text><text x="384" y="228" font-size="20">안전 먼저</text></g></svg>`;
  const rubber=`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${hex(PALETTE.white)}"/><g fill="none" stroke="#d2d2ce" stroke-width="4">${Array.from({length:8},(_,i)=>`<path d="M ${i*20-28} 0 l 18 48 l -18 48 l 12 32"/>`).join('')}</g></svg>`;
  return [await paintTexture(PALETTE.white,{size:128,chips:1,seed:175}),await metalTexture(PALETTE.white,{size:128,seed:176}),await fabricTexture(PALETTE.white,{size:128,seed:177}),await woodTexture({base:PALETTE.white,grain:.04},{size:128,seed:178,marks:false}),await drawing(svg,512,256),await drawing(rubber,128,128)];
}

export default async function make(row) {
  const cfg=MODELS[row.short];if(!cfg)throw Error('Unknown prp175 model: '+row.short);
  const C=cfg.child,V=cfg.version,wy=C?.19:.2694,wz=C?.48:.65,R=row.d/2-wz;
  const crankY=C?.21:.2894,topY=C?.67:.8394,headY=C?.70:.8794,handleY=C?.85:1.0294;
  const seatY=C?.82:.9894+(V===2?.025:V===3?.05:0);
  const bb=[0,crankY,.12],st=[0,topY,.24],rear=[0,wy,wz],head=[0,headY,-.36];

  wheel([0,wy,-wz],R);wheel([0,wy,wz],R);
  for(const [a,b] of [[bb,st],[st,rear],[bb,rear],[bb,head],[st,head]])pipe(M.paint,a,b,.024,{seg:10});
  for(const s of [-1,1])pipe(M.steel,[s*.04,wy,-wz],[s*.04,headY,-.36],.018,{seg:8});
  pipe(M.steel,[0,topY,.24],[0,seatY-.022,.24],.019,{seg:10});
  pipe(M.steel,head,[0,handleY,-.4],.022,{seg:10});
  for(const [a,b] of [[[0,topY-.016,.236],[0,topY+.008,.241]],[[0,headY-.012,-.357],[0,headY+.014,-.363]]])pipe(M.paint,a,b,.029,{seg:10});
  bolt(.029,topY-.012,.236);saddle(seatY);

  // Original straight handlebar; ribs, brake levers, cables, bell and clamp bolts.
  pipe(M.steel,[-.22,handleY,-.4],[.22,handleY,-.4],.014,{seg:12,caps:true});
  for(const s of [-1,1]) {
    pipe(M.saddle,[s*.13,handleY,-.4],[s*.22,handleY,-.4],.019,{seg:12,caps:true});
    for(let i=0;i<4;i++)pipe(M.tire,[s*(.142+i*.019),handleY,-.4],[s*(.146+i*.019),handleY,-.4],.019,{seg:8});
    pipe(M.rim,[s*.118,handleY,-.405],[s*.191,handleY-.025,-.437],.005,{seg:6,caps:true});
    line(M.tire,[[s*.12,handleY-.01,-.419],[s*.10,handleY-.10,-.445],[s*.055,headY+.02,-.425],[s*.04,wy+.09,-wz+.022]],.0025,4);
    bolt(s*.105,handleY,-.415,'z',.006);
  }
  cylinder(M.rim,.085,handleY+.012,-.383,.019,.014,{seg:12,res:10,bevel:0});
  pipe(M.saddle,[.084,handleY+.012,-.366],[.105,handleY+.008,-.359],.0035,{seg:5,caps:true});
  const lampY=C?.47:.7214,lampZ=-wz-.025;
  pipe(M.steel,[0,lampY,lampZ-.02],[0,lampY,lampZ+.02],.018,{seg:10,caps:true});
  pipe(M.ivory,[0,lampY,lampZ-.0205],[0,lampY,lampZ-.0195],.014,{seg:10,caps:true});
  if(C&&V!==2) {
    const forkZ=-wz+(.52-wy)/(headY-wy)*(wz-.36);
    pipe(M.steel,[0,lampY+.015,lampZ+.01],[0,.52,forkZ],.004,{seg:5});
    pipe(M.steel,[-.04,.52,forkZ],[.04,.52,forkZ],.004,{seg:5});
  } else pipe(M.steel,[0,lampY+.015,lampZ+.01],[0,C?.53:lampY+.04,C?-.47:lampZ+.04],.004,{seg:5});

  // Both original pedals retain their position; a fine chain and hardware fill the drivetrain.
  pipe(M.steel,[-.13,crankY,.12],[.13,crankY,.12],.015,{seg:10,caps:true});
  pipe(M.steel,[-.0275,crankY,.12],[.0275,crankY,.12],.075,{seg:16,caps:true});
  ring(M.rim,[.031,crankY,.12],.061,.004,{steps:24,sides:4});
  for(const s of [-1,1]) {
    rb(M.saddle,s*.15,crankY,.12,.08,.028,.12,.006);
    for(let i=0;i<3;i++)small(M.rim,s*.15,crankY+.0142,.085+i*.034,.064,.0015,.003);
    small(M.amber,s*.15,crankY,.1805,.049,.012,.002);
    bolt(s*.193,crankY,.12,'x',.008);
  }
  ring(M.steel,[.04,wy,wz],.034,.006,{steps:16,sides:4});
  line(M.tire,[[.046,crankY+.061,.12],[.046,wy+.034,wz],[.046,wy-.034,wz],[.046,crankY-.061,.12],[.046,crankY+.061,.12]],.0035,4);
  if(V===3)for(let i=0;i<2;i++)ring(M.rim,[.046+i*.005,wy,wz],.022+i*.006,.0025,{steps:16,sides:4});
  pipe(M.steel,[0,crankY,.12],[.19,C?.015:.014,.30],.014,{seg:8,caps:true});
  rb(M.saddle,.19,C?.009:.008,.30,.027,.012,.035,.003);
  // A small safety sticker on the existing down tube, readable from either side.
  for(const s of [-1,1]) {
    const p=label(s*.0244,(crankY+headY)/2,-.12,.085,.022,s>0?'+x':'-x',2);
    transform(p,{rotX:Math.atan2(headY-crankY,.48)*180/Math.PI,about:[s*.0244,(crankY+headY)/2,-.12]});
  }

  if(!C) {
    const bh=V===1?.22:V===2?.26:.30;
    basket({y:.7494,z:-.63,w:.32,d:.28,h:bh,lid:V===3,doubleStripe:V===2});
    pipe(M.steel,[0,.7494,-.63],[0,headY,-.36],.02,{seg:8});
  } else {
    rb(M.ivory,0,.85,-.45,.13,.1,.025,.004);
    label(0,.851,-.4628,.117,.075,'-z',1);
    for(const s of [-1,1]) {
      pipe(M.steel,[0,wy,wz],[s*.24,.09,wz],.018,{seg:8});
      ring(M.training,[s*.24,.09,wz],.072,.018,{steps:20,sides:6,xScale:1.388888888888889});
      pipe(M.training,[s*.217,.09,wz],[s*.263,.09,wz],.055,{seg:12,caps:true});
      pipe(M.rim,[s*.261,.09,wz],[s*.2645,.09,wz],.035,{seg:10,caps:true});
      bolt(s*.263,.09,wz,'x',.009);
    }
    if(V===2) {
      basket({y:.52,z:-.48,w:.23,d:.22,h:.17,doubleStripe:true});
      pipe(M.steel,[0,.52,-.48],[0,headY,-.36],.017,{seg:8});
    }
    if(V===3) {
      for(const s of [-1,1]) {
        pipe(M.steel,[s*.115,.46,.325],[s*.115,.46,.635],.017,{seg:8});
        for(const z of [.325,.635])pipe(M.steel,[s*.115,.41,z],[s*.115,.46,z],.012,{seg:6});
        pipe(M.steel,[s*.09,.45,wz],[0,wy,wz],.012,{seg:6});
      }
      for(let i=0;i<5;i++)pipe(M.steel,[-.115,.46,.325+i*.0775],[.115,.46,.325+i*.0775],.012,{seg:6});
      // Short rubber retaining straps leave the cargo rack's slats visible.
      for(const s of [-1,1])rb(M.saddle,s*.075,.476,.48,.012,.006,.26,.002);
    }
  }
  const tint=(c,f=1)=>[...c.map(v=>Math.min(1,v/255*f)),1];
  // Match the independently sampled source RGB against each shared map's
  // decoded linear mean, including its warm off-white blue channel.
  const maps=await textures(),linear=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;};
  const means=await Promise.all(maps.map(async(t,i)=>{
    if(i===4)return PALETTE.ivory.map(linear);
    const {data,info}=await sharp(t.data).removeAlpha().raw().toBuffer({resolveWithObject:true}),sum=[0,0,0];
    for(let p=0;p<data.length;p+=info.channels)for(let k=0;k<3;k++)sum[k]+=linear(data[p+k]);
    return sum.map(v=>v/(info.width*info.height));
  }));
  const mapped=(c,t,boost=1.025)=>[...c.map((v,k)=>Math.min(1,v/255/means[t][k]*boost)),1];
  const materials=[
    {name:'Source frame and basket paint',texture:0,color:mapped(cfg.paint,0)},
    {name:'Source steel fork, post and rack',texture:1,color:mapped(cfg.steel,1)},
    {name:'Source spoke and hub metal',texture:1,color:mapped(cfg.rim,1)},
    {name:'Source black tire with herringbone tread',texture:5,color:mapped(cfg.rubber,5)},
    {name:'Source dark saddle and grips',texture:2,color:mapped(cfg.saddle,2)},
    {name:'Source warm wood basket floor',texture:3,color:mapped(cfg.wood||[154,115,73],3)},
    {name:'Source ivory straps, plate and lid',texture:0,color:mapped(cfg.ivory,0)},
    {name:'Source training wheel rubber',texture:2,color:mapped(cfg.training||cfg.rubber,2)},
    {name:'Small Korean safety labels on source ivory',texture:4,color:mapped(cfg.ivory,4,1)},
    {name:'Pedal amber reflectors',color:tint(PALETTE.brass)},
    {name:'Rear reflector',color:tint(PALETTE.clay)},
    {name:'Painted basket seams',texture:0,color:mapped(cfg.paint,0,.80)},
  ];
  const ps=allParts(),points=ps.reduce((n,p)=>n+p.positions.length/3,0);
  const min=[0,1,2].map(k=>Math.min(...ps.map(p=>Math.min(...p.positions.filter((_,i)=>i%3===k)))));
  const max=[0,1,2].map(k=>Math.max(...ps.map(p=>Math.max(...p.positions.filter((_,i)=>i%3===k)))));
  const dims=[row.w,row.h,row.d];
  for(let k=0;k<3;k++)if(Math.abs(max[k]-min[k]-dims[k])>.00001)throw Error(`Exact dimension ${k}: ${max[k]-min[k]} != ${dims[k]}`);
  if(Math.abs(min[1])>.00001||Math.abs(min[0]+max[0])>.00001||Math.abs(min[2]+max[2])>.00001)throw Error('Model must be centred and stand on y=0');
  if(points>6000)throw Error(`prp175 point budget exceeded: ${points}`);
  console.log(`prp175 geometry: ${points} points; 6 shared textures`);
  return {materials,textures:maps,bake:{strength:.18,far:.045,rays:32}};
}

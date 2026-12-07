// Compact shapes for prp106 only. Concave tubes are divided into short AO boxes.
import { allParts, roundedBox, cylinder, box, transform } from '../../kit.mjs';

export const SOFT = { seg: 1, res: 10, uv: 0.25 };
export const rb = (m, x, y, z, w, h, d, r = 0.003) => roundedBox(m, x, y, z, w, h, d, r, SOFT);
const unit = p => { const l = Math.hypot(...p) || 1; return p.map(v => v / l); };
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

export function bounds(positions) {
  const min = [Infinity,Infinity,Infinity], max = [-Infinity,-Infinity,-Infinity];
  for (let i=0;i<positions.length;i+=3) for (let k=0;k<3;k++) {
    min[k]=Math.min(min[k],positions[i+k]); max[k]=Math.max(max[k],positions[i+k]);
  }
  return { min, max };
}

export function mesh(material, positions, normals, uvs, indices, decal = false) {
  const part={material,positions,normals,uvs,indices,box:bounds(positions),...(decal?{decal:true}:{})};
  allParts().push(part); return part;
}

// A smooth tube along any 3D centreline; a tiny number of radial segments is
// sufficient for cords, chased grooves and the cup's rounded angular handles.
export function sweep(material, points, radius, { sides=6, closed=false, chunk=4, uv=0.15 }={}) {
  const n=closed?points.length:points.length-1, frames=[];
  for(let i=0;i<points.length;i++) {
    const a=points[closed?(i-1+points.length)%points.length:Math.max(0,i-1)];
    const b=points[closed?(i+1)%points.length:Math.min(points.length-1,i+1)];
    const t=unit(b.map((v,k)=>v-a[k]));
    const reference=Math.abs(t[2])<0.88?[0,0,1]:[1,0,0];
    const u=unit(cross(t,reference)),v=cross(t,u);
    frames.push({u,v});
  }
  const out=[];
  for(let start=0;start<n;start+=chunk) {
    const end=Math.min(n,start+chunk),P=[],N=[],U=[],I=[];
    for(let j=start;j<=end;j++) {
      const k=j%points.length, p=points[k],{u,v}=frames[k];
      for(let s=0;s<=sides;s++) {
        const a=2*Math.PI*s/sides,n=u.map((x,k)=>x*Math.cos(a)+v[k]*Math.sin(a));
        P.push(...p.map((x,k)=>x+radius*n[k]));N.push(...n);U.push(s/sides,j*radius/uv);
      }
    }
    for(let j=0;j<end-start;j++) for(let s=0;s<sides;s++) {
      const a=j*(sides+1)+s,b=a+sides+1;
      I.push(a,a+1,b+1,a,b+1,b);
    }
    out.push(mesh(material,P,N,U,I));
  }
  return out;
}

export function torus(m,x,y,z,r,t,{n=32,sides=6,face='+z',weave=0}={}) {
  const points=Array.from({length:n},(_,i)=>{
    const a=i/n*Math.PI*2;
    return face==='up'?[x+r*Math.cos(a),y+weave*Math.sin(a),z+r*Math.sin(a)]:[x+r*Math.cos(a),y+r*Math.sin(a),z+weave*Math.sin(a)];
  });
  return sweep(m,points,t,{sides,closed:true,chunk:4});
}

export function rod(m,a,b,r=0.006,seg=8) {
  const d=b.map((v,k)=>v-a[k]),length=Math.hypot(...d);
  const p=cylinder(m,0,0,0,r,length,{seg,res:10,uv:0.25});
  const horizontal=Math.hypot(d[0],d[2]);
  transform(p,{rotZ:-Math.atan2(horizontal,d[1])*180/Math.PI,rotY:0});
  transform(p,{rotY:-Math.atan2(d[2],d[0])*180/Math.PI,move:a.map((v,k)=>(v+b[k])/2)});
  return p;
}

// A surface of revolution, split into narrow sectors for believable contact AO
// on the open trophy bowl. Profile entries are [radius, height].
export function lathe(m,profile,{n=32,sector=4,uv=0.3,rx=1,rz=1}={}) {
  const out=[];
  for(let start=0;start<n;start+=sector) {
    const end=Math.min(n,start+sector),P=[],N=[],U=[],I=[];
    for(let j=0;j<profile.length;j++) {
      const [r,y]=profile[j],a=profile[Math.max(0,j-1)],b=profile[Math.min(profile.length-1,j+1)];
      const normal=unit([b[1]-a[1],a[0]-b[0]]);
      for(let s=start;s<=end;s++) {
        const angle=s/n*Math.PI*2,c=Math.cos(angle),sn=Math.sin(angle);
        P.push(r*c*rx,y,r*sn*rz);
        N.push(...unit([normal[0]*c/rx,normal[1],normal[0]*sn/rz]));
        U.push(s/n,y/uv);
      }
    }
    const cols=end-start+1;
    for(let j=0;j<profile.length-1;j++) for(let s=0;s<cols-1;s++) {
      const a=j*cols+s,b=a+cols;I.push(a,b,a+1,a+1,b,b+1);
    }
    out.push(mesh(m,P,N,U,I));
  }
  return out;
}

export function starOutline(radius,inner=0.45,cx=0,cy=0) {
  return Array.from({length:10},(_,i)=>{
    const a=Math.PI/2+i*Math.PI/5,r=radius*(i%2?inner:1);
    return [cx+r*Math.cos(a),cy+r*Math.sin(a)];
  });
}

// Bevelled five-pointed star with an inset flat face on both sides.
export function star(m,cx,cy,cz,radius,depth,{bevel=0.003,inner=0.45}={}) {
  const contour=starOutline(radius,inner,cx,cy),inset=contour.map(([x,y])=>[cx+(x-cx)*(1-bevel/radius*2),cy+(y-cy)*(1-bevel/radius*2)]);
  const P=[],N=[],U=[],I=[];
  function quad(pts,normal) {
    const a=P.length/3;P.push(...pts.flat());N.push(...pts.flatMap(()=>normal));
    U.push(...pts.flatMap(p=>[(p[0]-cx)/(2*radius)+0.5,0.5-(p[1]-cy)/(2*radius)]));
    I.push(a,a+1,a+2,a,a+2,a+3);
  }
  for(const side of [-1,1]) {
    const z=cz+side*depth/2,a=P.length/3;
    P.push(cx,cy,z);N.push(0,0,side);U.push(0.5,0.5);
    for(const [x,y] of inset){P.push(x,y,z);N.push(0,0,side);U.push((x-cx)/(2*radius)+0.5,0.5-(y-cy)/(2*radius));}
    for(let i=0;i<10;i++) {const b=a+1+i,c=a+1+(i+1)%10;I.push(...(side>0?[a,b,c]:[a,c,b]));}
    for(let i=0;i<10;i++) {
      const j=(i+1)%10,e=[contour[j][0]-contour[i][0],contour[j][1]-contour[i][1]],n=unit([e[1],-e[0],side*Math.hypot(...e)]);
      let q=[[...inset[i],z],[...contour[i],z-side*bevel],[...contour[j],z-side*bevel],[...inset[j],z]];
      if(side<0)q=q.reverse();quad(q,n);
    }
  }
  for(let i=0;i<10;i++) {
    const j=(i+1)%10,e=[contour[j][0]-contour[i][0],contour[j][1]-contour[i][1]],n=unit([e[1],-e[0],0]);
    quad([[...contour[i],cz-depth/2+bevel],[...contour[j],cz-depth/2+bevel],[...contour[j],cz+depth/2-bevel],[...contour[i],cz+depth/2-bevel]],n);
  }
  return mesh(m,P,N,U,I);
}

export function starBorder(m,cx,cy,z,radius,width=0.002,inner=0.45) {
  const a=starOutline(radius,inner,cx,cy),b=starOutline(radius-width,inner,cx,cy),P=[],N=[],U=[],I=[];
  const sign=z<0?-1:1;
  for(let i=0;i<10;i++) {
    const j=(i+1)%10,base=P.length/3;
    const points=[[...a[i],z],[...a[j],z],[...b[j],z],[...b[i],z]];
    if(sign<0)points.reverse();P.push(...points.flat());N.push(...points.flatMap(()=>[0,0,sign]));U.push(0,0,1,0,1,1,0,1);
    I.push(base,base+1,base+2,base,base+2,base+3);
  }
  return mesh(m,P,N,U,I,true);
}

export function screw(m,ink,x,y,z,r=0.0035,face='+z') {
  const sign=face==='-z'?-1:1;
  cylinder(m,x,y,z,r,0.0015,{axis:face==='up'?'y':'z',seg:8,res:10});
  if(face==='up')box(ink,x,y+0.0009,z,r*1.15,0.0005,0.0008);
  else box(ink,x,y,z+sign*0.0009,r*1.15,0.0008,0.0005);
}

// Final bounds use actual vertices, including decals. Keep positions, normals,
// and each AO proxy in agreement when fitting to the exact catalogue dimensions.
export function fit(row) {
  const parts=allParts(),b=bounds(parts.flatMap(p=>p.positions)),target=[row.w,row.h,row.d];
  const scale=target.map((v,k)=>v/(b.max[k]-b.min[k]));
  const origin=[(b.min[0]+b.max[0])/2,b.min[1],(b.min[2]+b.max[2])/2];
  for(const p of parts) {
    for(let i=0;i<p.positions.length;i+=3) {
      for(let k=0;k<3;k++)p.positions[i+k]=(p.positions[i+k]-origin[k])*scale[k];
      const normal=unit([0,1,2].map(k=>p.normals[i+k]/scale[k]));
      for(let k=0;k<3;k++)p.normals[i+k]=normal[k];
    }
    p.box=bounds(p.positions);
  }
}

import { roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { M, TILES } from './_bundle-prp015-materials.mjs';

export function soft(mat,x,y,z,w,h,d,r=.009,options={}) {
  return roundedBox(mat,x,y,z,w,h,d,r,{seg:1,res:2,uv:.6,...options});
}
export function tube(mat,a,b,r=.018,seg=8) {
  const [dx,dy,dz]=b.map((v,k)=>v-a[k]),length=Math.hypot(dx,dy,dz);
  const p=cylinder(mat,0,0,0,r,length,{seg,res:3});
  return transform(p,{rotX:Math.atan2(dz,Math.hypot(dx,dy))*180/Math.PI,rotZ:-Math.atan2(dx,dy)*180/Math.PI,move:a.map((v,k)=>(v+b[k])/2)});
}
export function bolt(x,y,z,axis='y',r=.018) {
  return cylinderPart(M.metal,x,y,z,r,.014,axis,6);
}
export function print(key,x,y,z,w,h,facing='+z') {
  const p=decal(M.print,x,y,z,w,h,facing);
  const [a,b,c,d]=TILES[key];
  for(let i=0;i<p.uvs.length;i+=2){p.uvs[i]=(a+1+p.uvs[i]*(c-2))/512;p.uvs[i+1]=(b+1+p.uvs[i+1]*(d-2))/512;}
  return p;
}
export function disc(key,x,y,z,r,facing=1,seg=32) {
  const [a,b,c,d]=TILES[key],P=[x,y,z],N=[0,0,facing],U=[(a+c/2)/512,(b+d/2)/512],I=[];
  for(let i=0;i<=seg;i++){
    const angle=i/seg*Math.PI*2,xx=Math.cos(angle),yy=Math.sin(angle);
    P.push(x+r*xx,y+r*yy,z);N.push(0,0,facing);U.push((a+c/2+xx*(c/2-1)*facing)/512,(b+d/2-yy*(d/2-1))/512);
    if(i<seg)I.push(...(facing>0?[0,i+1,i+2]:[0,i+2,i+1]));
  }
  const p={material:M.print,positions:P,normals:N,uvs:U,indices:I,decal:true,box:{min:[x-r,y-r,z-.001],max:[x+r,y+r,z+.001]}};
  allParts().push(p);return p;
}
export function cylinderPart(mat,x,y,z,r,len,axis='y',seg=16,bevel=0) {
  const part=cylinder(mat,x,y,z,r,len,{axis,seg,bevel,res:2,uv:.6});
  // The kit's z-axis permutation changes handedness; correct only this bundle's parts.
  if(axis==='z')for(let i=0;i<part.indices.length;i+=3)[part.indices[i+1],part.indices[i+2]]=[part.indices[i+2],part.indices[i+1]];
  return part;
}
export function floor(row) {
  roundedBox(M.ground,0,.04,0,row.w,.08,row.d,.015,{seg:1,res:.8,uv:1.5});
  // Shallow expansion joints and a small flush drainage grille leave the original footprint open.
  for(const x of[-.75,.75])soft(M.ground,x,.0802,0,.006,.001,2.94,.0004);
  print('drain',2.14,.081,1.13,.31,.24,'up');
}
export function footing(x,z,w=.27,d=.25) {
  soft(M.ground,x,.105,z,w+.04,.05,d+.04,.012);
  soft(M.metal,x,.14,z,w,.025,d,.012);
  for(const dx of[-w*.32,w*.32])for(const dz of[-d*.32,d*.32])bolt(x+dx,.16,z+dz,'y',.014);
}
export function handle(x,y,z,height=.14) {
  for(const sy of[-1,1])soft(M.metal,x,y+sy*height/2,z-.008,.028,.035,.032,.008);
  soft(M.metal,x,y,z+.014,.023,height+.02,.026,.008);
}
export function hinges(x,y,z,spread=.29) {
  for(const sy of[-1,1])soft(M.metal,x,y+sy*spread,z,.029,.065,.035,.009);
}

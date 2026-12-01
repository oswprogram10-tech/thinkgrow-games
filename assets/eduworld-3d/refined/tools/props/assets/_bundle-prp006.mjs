// Healthcare room miniatures: preserve the original +z-open shells and equipment positions.
import { roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { healthcareTextures } from './_bundle-prp006-textures.mjs';

const names = ['ivory','cream','teal','mint','navy','sky','peach','butter','lilac','charcoal','steel','white','sand'];
const M = Object.fromEntries(names.map((n,i)=>[n,i]));
Object.assign(M,{metal:13,linen:14,blueLinen:15,roseLinen:16,lilacLinen:17,tile:18,wood:19,atlas:20});
const tint = (name) => [...PALETTE[name].map(v=>v/255),1];
const round = (m,x,y,z,w,h,d,r=.012,res=8) => roundedBox(M[m],x,y,z,w,h,d,r,{seg:1,res,uv:.65});
const flat = (m,x,y,z,w,h,d) => box(M[m],x,y,z,w,h,d,{uv:.65});
const tube = (m,x,y,z,r,len,axis='y',seg=8) => cylinder(M[m],x,y,z,r,len,{axis,seg,res:8});
function print(cell,x,y,z,w,h,facing='+z') {
  const p=decal(M.atlas,x,y,z,w,h,facing),u=(cell%4)*.25,v=Math.floor(cell/4)*.125;
  p.uvs=p.uvs.map((a,i)=>(i%2?v:u)+a*(i%2?.125:.25));
  return p;
}
function sign(cell,x,y,z,w=.68,h=.25) {
  round('teal',x,y,z,w+.04,h+.04,.025,.012);
  print(cell,x,y,z+.0135,w,h);
}
function screw(x,y,z) { tube('metal',x,y,z,.009,.006,'z',6); flat('navy',x,y,z+.0035,.010,.002,.001); }
function pull(x,y,z,w=.16) {
  for(const s of [-1,1]) flat('metal',x+s*(w/2-.012),y,z-.012,.018,.025,.04);
  round('metal',x,y,z+.01,w,.023,.025,.009);
}
function shell(row,{width=row.w,cx=0,wallH=1.65,title=0,accent='teal'}={}) {
  const D=row.d;
  round('sand',cx,.048,0,width,.096,D,.018,1.1);
  // Thin tiled finish remains within the original 10 cm slab height.
  box(M.tile,cx,.098,0,width-.09,.004,D-.09,{uv:1.25,res:.30});
  round('cream',cx,.1+(wallH-.1)/2,-D/2+.051,width,wallH-.1,.098,.018,1.0);
  round('cream',cx-width/2+.05,.1+(wallH-.1)/2,0,.1,wallH-.1,D,.018,1.0);
  round('cream',cx+width/2-.05,.1+(wallH-.1)/2,-D/4,.1,wallH-.1,D/2,.018,1.0);
  for(const y of [.16,.58]) {
    flat(y<.2?'teal':accent,cx,y,-D/2+.105,width-.18,y<.2?.09:.035,.018);
    flat(y<.2?'teal':accent,cx-width/2+.105,y,.01,.018,y<.2?.09:.035,D-.18);
    flat(y<.2?'teal':accent,cx+width/2-.105,y,-D/4,.018,y<.2?.09:.035,D/2-.1);
  }
  sign(title,cx-width*.21,1.37,-D/2+.115,.82,.29);
  // Exposed wall caps and corner protectors, visible from both sides.
  round('ivory',cx,wallH-.012,-D/2+.051,width,.024,.098,.008,1.3);
  round('ivory',cx-width/2+.05,wallH-.012,0,.1,.024,D,.008,1.3);
  round('ivory',cx+width/2-.05,wallH-.012,-D/4,.1,.024,D/2,.008,1.3);
  flat('teal',cx-width/2+.103,.48,D/2-.075,.014,.7,.065);
  // Wipe-clean corner plate and ventilation grille on the outside rear wall.
  print(26,cx+width*.28,.43,-D/2+.001,.36,.16,'-z');
  print(27,cx-width*.28,.91,-D/2+.001,.37,.18,'-z');
}
function divider(x,z,d,h=1.45) {
  round('mint',x,.1+h/2,z,.09,h,d,.023,.8);
  for(const end of [-1,1]) round('teal',x,.1+h/2,z+end*(d/2-.018),.095,h,.035,.012);
  flat('teal',x,.22,z,.094,.055,d-.07);
  flat('ivory',x+.046,.1+h-.055,z,.004,.025,d-.09);
}
function mat(x,z,w=.55,d=.65) {
  round('navy',x,.115,z,w,.03,d,.014);
  for(let i=0;i<5;i++) flat('teal',x,.1305,z-d*.32+i*d*.16,w*.74,.002,.012);
}
function bench(x,z,w=1.5,{top=.81,metal=false}={}) {
  const color=metal?'metal':'ivory';
  round(color,x,top-.045,z,w,.09,.68,.026,.75);
  flat('teal',x,top-.084,z+.327,w-.06,.025,.014);
  for(const s of [-1,1]) {
    round('teal',x+s*w*.4,(top-.09+.1)/2,z,.07,top-.19,.54,.012);
    for(const t of [-1,1]) round('charcoal',x+s*w*.4,.116,z+t*.225,.085,.032,.09,.01);
  }
  round('teal',x,.28,z-.22,w*.8,.03,.025,.01);
}
function vials(x,z,y=.81) {
  for(let i=0;i<3;i++) {
    const xx=x+(i-1)*.35;
    tube('mint',xx,y+.105,z,.054,.21,'y',10);
    tube('teal',xx,y+.216,z,.058,.024,'y',10);
    print(17,xx,y+.10,z+.055,.075,.068);
  }
}
function dispenser(x,y,z) {
  round('ivory',x,y,z,.14,.23,.1,.025);
  round('teal',x,y+.09,z+.06,.1,.035,.075,.01);
  print(21,x,y-.015,z+.051,.115,.11);
}
function keyboard(x,y,z,w=.42) {
  round('ivory',x,y,z,w,.025,.15,.01);
  print(19,x,y+.013,z,w-.018,.13,'up');
}
function screen(x,y,z,{w=.75,h=.45,cell=8,stem=false}={}) {
  if(stem) {
    round('navy',x,y-h/2-.055,z,.045,.15,.045,.008);
    round('navy',x,y-h/2-.12,z+.02,.24,.025,.17,.01);
  }
  round('navy',x,y,z,w,h,.08,.024);
  print(cell,x,y+.008,z+.041,w*.83,h*.72);
  tube('mint',x+w*.4,y-h*.35,z+.044,.012,.008,'z',8);
  for(const s of [-1,1]) flat('steel',x+s*w*.39,y-h*.25,z-.041,.045,h*.3,.002);
}
function chart(x,y,z) {
  round('navy',x,y,z,.21,.28,.025,.009);
  print(7,x,y-.007,z+.0135,.185,.245);
  round('metal',x,y+.126,z+.02,.08,.025,.022,.005);
}
function bed(x,z,{color='blueLinen',number=13}={}) {
  // Original bed footprint and pillow orientation: head toward -z.
  round('teal',x,.45,z,.75,.18,1.45,.028,.8);
  round('linen',x,.615,z,.68,.11,1.32,.045,.7);
  round('linen',x,.725,z-.43,.56,.11,.32,.045);
  round(color,x,.691,z+.24,.672,.045,.69,.016);
  round(color,x,.726,z+.04,.67,.04,.18,.014);
  for(const side of [-1,1]) flat('ivory',x+side*.304,.715,z+.28,.011,.003,.52);
  flat('ivory',x,.715,z+.545,.61,.003,.014);
  for(const sx of [-1,1]) for(const sz of [-1,1]) {
    round('teal',x+sx*.30,.255,z+sz*.60,.05,.29,.05,.01);
    tube('charcoal',x+sx*.30,.146,z+sz*.60,.045,.05,'x',8);
  }
  for(const end of [-1,1]) round('teal',x,.23,z+end*.60,.60,.028,.028,.01);
  round('wood',x,.69,z-.70,.72,.22,.045,.018);
  for(const s of [-1,1]) {
    round('metal',x+s*.36,.74,z+.13,.025,.025,.74,.01);
    for(const t of [-1,1]) flat('metal',x+s*.36,.64,z+.13+t*.29,.022,.2,.022);
  }
  print(number,x,.459,z+.726,.20,.105);
  pull(x-.18,.568,z+.75,.17);
  chart(x+.21,.46,z+.75);
}
function careBay(x,z,w=1.5) {
  round('teal',x,.14,z,w,.08,1.2,.02);
  divider(x-w/2,z,1.2,1.2);
  round('cream',x,.78,z-.60,w,1.2,.08,.016,.8);
  print(27,x,.98,z-.558,.35,.15);
}
function drawer(x,y,z,w=.4) {
  round('cream',x,y,z,w,.18,.33,.014);
  pull(x,y+.015,z+.19,w*.42);
  flat('teal',x,y-.075,z+.167,w-.03,.006,.003);
}
function comfortChair(x,z) {
  round('teal',x,.51,z,.60,.12,.60,.025);
  round('linen',x,.91,z-.26,.60,.70,.10,.03);
  round('roseLinen',x,.91,z-.197,.51,.56,.035,.015);
  for(const side of [-1,1]) {
    round('teal',x+side*.24,.32,z,.045,.4,.50,.012);
    round('wood',x+side*.285,.70,z,.065,.045,.45,.015);
  }
  round('butter',x+.1,.66,z+.06,.24,.18,.23,.05);
}
function cleanroom(row) {
  shell(row,{title:0});
  divider(.72,-.69,1.35);
  mat(1.296,.30);
  bench(-.5,0);
  round('navy',-.5,1.12,-.25,.7,.60,.06,.02);
  print(11,-.5,1.14,-.218,.61,.46);
  // Existing overhead laminar-flow hood, not an extra wall cabinet.
  round('teal',-.5,1.725,0,1.5,.25,.8,.035,.75);
  for(const x of [-1.16,.16]) round('metal',x,1.20,-.29,.035,.80,.035,.01);
  print(26,-.5,1.596,.03,1.27,.57,'up');
  flat('white',-.5,1.591,.26,1.1,.012,.035);
  print(15,-.5,1.725,.402,.58,.13);
  for(const [i,color]of ['mint','butter'].entries()) tube(color,-.02+i*.075,1.72,.406,.018,.012,'z',10);
  for(const x of [-1.11,.11]) screw(x,1.71,.405);
  vials(-.5,.10);
  round('metal',-.5,.824,.265,1.16,.025,.13,.009);
  round('ivory',.9,.83,-.3,.65,1.5,.70,.035,.75);
  round('teal',.9,.9,.07,.50,.80,.025,.025);
  print(11,.9,.95,.084,.4,.55);
  pull(1.10,.88,.108,.045);
  for(const yy of [.61,1.18]) screw(.69,yy,.091);
  print(15,.9,1.40,.053,.51,.18);
  print(26,.9,.32,.053,.43,.13);
  tube('mint',1.12,1.40,.057,.016,.012,'z',8);
  drawer(-.94,.57,.10,.37);
  dispenser(-1.26,1.08,-1.33);
  print(6,-1.26,1.38,-1.331,.42,.22);
}
function shelter(row) {
  shell(row,{width:3.6,cx:-.0765,title:1,accent:'peach'});
  bed(-.7965,-.48,{color:'roseLinen',number:13});
  bed(.7515,-.54,{color:'blueLinen',number:14});
  round('wood',1.3515,.75,-.94,.09,1.30,.70,.022,.75);
  print(25,1.302,1.08,-.94,.38,.28,'-x');
  comfortChair(.1015,-.34);
  bench(1.5015,-.14,.60);
  screen(1.5015,1.045,-.32);
  keyboard(1.5015,.827,.045,.37);
  // Keep the original monitor's overhanging right edge: this establishes catalog width.
  print(18,1.5015,.818,.02,.22,.16,'up');
  print(25,-.78,1.04,-1.393,.44,.28);
  print(29,-1.768,1.31,-.76,.28,.28,'+x');
}
function intensive(row) {
  shell(row,{title:2});
  divider(.72,-.69,1.35);
  mat(1.296,.3);
  bench(-.72,-.48);
  round('navy',-.72,1.12,-.73,.70,.60,.06,.02);
  print(8,-.72,1.14,-.698,.61,.44);
  vials(-.72,-.40);
  careBay(.828,-.54);
  bench(.828,-.54,.9);
  screen(.828,1.045,-.72);
  keyboard(.828,.827,-.32);
  drawer(.83,.57,-.50,.54);
  chart(.27,1.11,-.065);
  dispenser(-1.42,1.08,-1.33);
  sign(16,-1.42,1.36,-1.337,.34,.18);
  // Gas outlet manifold and individually identified service ports.
  round('ivory',-.72,1.48,-1.335,.85,.12,.05,.015);
  for(const [i,color] of ['teal','butter','sky'].entries()) tube(color,-.99+i*.26,1.48,-1.302,.029,.018,'z',10);
  tube('metal',1.47,.79,-.93,.018,1.38);
  round('navy',1.47,.13,-.93,.25,.035,.05,.01);
  round('navy',1.47,.13,-.93,.05,.035,.25,.01);
  round('mint',1.47,1.21,-.93,.09,.18,.06,.018);
  print(17,1.47,1.21,-.898,.07,.085);
}
function sleepRoom(row) {
  shell(row,{width:2.6,cx:-.024,title:3,accent:'lilac'});
  bed(-.544,-.368,{color:'lilacLinen',number:13});
  bench(.574,-.414);
  round('navy',.574,1.12,-.664,.70,.60,.06,.02);
  print(9,.574,1.14,-.632,.61,.44);
  vials(.574,-.414);
  careBay(-.024,.506);
  bench(-.024,.506,.9);
  screen(-.024,1.045,.326,{cell:9});
  keyboard(-.024,.827,.72);
  print(25,-1.222,1.17,-.44,.38,.31,'+x');
  chart(.36,.57,.835);
  round('ivory',.98,.91,-.13,.16,.16,.08,.02);
  for(const xx of [.945,1.015]) tube('sky',xx,.91,-.083,.014,.014,'z',8);
}
function washer(x) {
  round('ivory',x,.90,0,1.1,1.6,.9,.045,.8);
  flat('teal',x,.24,.456,1.02,.11,.018);
  round('teal',x,.925,.47,.85,.85,.05,.035);
  print(11,x,.925,.497,.73,.73);
  print(28,x,.91,.499,.62,.56);
  // Raised door gasket, hinges and a full-width operating handle.
  for(const s of [-1,1]) {
    round('ivory',x+s*.401,.925,.505,.025,.76,.014,.006);
    round('metal',x-.445,.925+s*.27,.50,.045,.095,.055,.01);
  }
  pull(x+.16,.94,.563,.38);
  round('navy',x,1.55,.51,.45,.1,.05,.014);
  print(10,x-.04,1.55,.537,.31,.085);
  for(const [i,col]of ['mint','butter'].entries()) tube(col,x+.145+i*.05,1.55,.542,.013,.012,'z',8);
  print(26,x,.37,.456,.65,.10);
  print(20,x,1.36,.458,.54,.14);
  for(const sx of [-1,1]) for(const sz of [-1,1]) flat('charcoal',x+sx*.44,.125,sz*.34,.09,.05,.09);
  for(const sx of [-1,1]) screw(x+sx*.45,1.61,.457);
}
function washroom(row) {
  shell(row,{title:4});
  washer(-.7);washer(.7);
  bench(0,1,1.8,{metal:true});
  round('teal',-.35,1.01,1,.30,.40,.30,.024);
  round('ivory',-.35,1.215,1,.32,.025,.32,.01);
  print(21,-.35,1.04,1.151,.23,.23);
  tube('brass',.30,.89,1,.20,.16,'y',16);
  tube('butter',.30,.977,1,.21,.025,'y',16);
  // Bundled surgical tongs rest inside the original round instrument container.
  for(const dx of [-.06,.02,.10]) round('metal',.30+dx,.996,1,.025,.018,.24,.008);
  round('metal',0,.40,1,1.24,.028,.43,.012);
  round('mint',.12,.45,1,.58,.07,.33,.014);
  print(20,.12,.488,1,.43,.23,'up');
  sign(6,-1.66,1.31,-1.886,.64,.28);
  dispenser(-1.66,.99,-1.84);
}
function pool(row) {
  shell(row,{title:5});
  round('sand',0,.07,0,2.78,.14,1.98,.025,.9);
  // Opaque water, with its original turquoise surface at y=.18.
  flat('teal',0,.16,0,2.60,.04,1.8);
  print(12,0,.181,0,2.48,1.68,'up');
  for(const side of [-1,1]) {
    round('ivory',side*1.30,.315,0,.12,.35,1.8,.023,.7);
    round('ivory',0,.315,side*.90,2.6,.35,.12,.023,.8);
    flat('tile',side*1.30,.492,0,.12,.004,1.75);
    flat('tile',0,.492,side*.90,2.50,.004,.12);
  }
  print(22,0,.33,.962,.58,.17);
  print(24,-.93,.33,.962,.42,.15);
  // Preserve the tall right-hand lifting gantry and its leftward beam.
  round('navy',1.2,.949,.70,.13,1.798,.13,.021,.65);
  round('navy',.75,1.815,.70,.90,.10,.10,.018);
  round('teal',.39,1.74,.70,.16,.10,.17,.018);
  round('steel',1.2,.15,.70,.22,.10,.22,.018);
  for(const s of [-1,1]) screw(1.2+s*.075,.17,.813);
  tube('metal',.38,1.57,.70,.013,.40);
  round('teal',.38,1.36,.70,.09,.09,.08,.019);
  round('ivory',1.2,1.04,.792,.09,.17,.045,.018);
  for(const y of [1.01,1.07]) tube('teal',1.2,y,.820,.014,.012,'z',8);
  // Pool handrail follows the inside left wall; mounting plates sit above water.
  round('metal',-1.19,.61,-.02,.028,.028,1.22,.011);
  for(const z of [-.53,.49]) {
    round('metal',-1.19,.49,z,.028,.26,.028,.01);
    round('metal',-1.235,.39,z,.11,.025,.025,.009);
  }
  print(31,-1.51,.103,.3,.17,.82,'up');
  round('lilacLinen',-1.53,.16,-.91,.22,.11,.38,.022);
  flat('ivory',-1.53,.219,-.91,.012,.002,.30);
  tube('peach',.15,.23,-.44,.085,.54,'x',12);
  sign(24,.92,1.23,-1.388,.60,.25);
}

export default async function make(row) {
  const materials = names.map(n=>({name:`Healthcare ${n} enamel`,color:tint(n),texture:0}));
  // Derive stronger enamel tones exclusively from the shared palette, preserving
  // the originals' deep teal frames and warm cream walls under the game's light.
  materials[M.teal].color=[...PALETTE.teal.map((v,k)=>v*PALETTE.navy[k]/65025),1];
  materials[M.mint].color=[...PALETTE.teal.map((v,k)=>v*PALETTE.mint[k]/65025),1];
  materials[M.cream].color=tint('butter');
  materials.push(
    {name:'Brushed stainless steel',texture:1},
    {name:'Clean woven linen',texture:2},
    {name:'Sky blanket',color:tint('sky'),texture:2},
    {name:'Peach blanket',color:tint('peach'),texture:2},
    {name:'Lilac blanket',color:tint('lilac'),texture:2},
    {name:'Warm ceramic tiles',texture:3},
    {name:'Birch trim',texture:4},
    {name:'Korean healthcare labels and opaque screens',texture:5},
  );
  // Extra palette name for the instrument bowl uses the same enamel texture.
  M.brass=materials.length;materials.push({name:'Warm brass instrument container',color:tint('brass'),texture:0});
  const f={'fac-mf-452-v1':cleanroom,'fac-mf-218-v1':shelter,'fac-mf-184-v1':intensive,'fac-mf-200-v1':sleepRoom,'fac-mf-458-v1':washroom,'fac-mf-241-v1':pool}[row.short];
  if(!f)throw new Error(`Unexpected healthcare asset: ${row.short}`);
  f(row);
  return {materials,textures:await healthcareTextures(),bake:{rays:36,far:.27,strength:.38}};
}

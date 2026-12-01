import { M, makeMaterials } from './_bundle-prp015-materials.mjs';
import { soft, tube, bolt, print, disc, cylinderPart, floor, footing, handle, hinges } from './_bundle-prp015-geometry.mjs';

function mast(H,key='loc') {
  const x=-1.2,z=-.45;
  footing(x,z,.29,.27);
  soft(M.teal,x,(H+.153)/2,z,.12,H-.153,.12,.013,{res:.55});
  soft(M.navy,x,H-.016,z,.125,.032,.125,.008);
  // Original transverse aerial and its two diagonal supports, all in the same plane.
  soft(M.ivory,x,2.1335,z,.70,.05,.05,.012);
  for(const sx of[-1,1]){
    const foot=x+sx*.90;
    soft(M.metal,foot,.101,z,.16,.036,.17,.008);
    bolt(foot,.126,z+.049,'y',.015);
    tube(M.teal,[foot,.124,z],[x+sx*.025,2.505,z],.018,8);
    const braceX=y=>foot+((y-.124)/(2.505-.124))*(x+sx*.025-foot);
    tube(M.metal,[braceX(.34),.34,z],[braceX(.52),.52,z],.028,8);
    cylinderPart(M.ivory,x+sx*.253,2.1335,z,.044,.075,'x',10);
    soft(M.metal,x+sx*.075,2.132,z+.032,.028,.10,.025,.007);
    bolt(x+sx*.075,2.132,z+.054,'z',.014);
  }
  // Clamps, junction enclosure, grounding cable and base identification plate.
  for(const y of[.48,1.35,2.47])soft(M.metal,x,y,z,.137,.027,.137,.008);
  soft(M.ivory,x+.014,.50,z+.092,.20,.25,.075,.014);
  print('caution',x+.014,.51,z+.131,.163,.093);
  tube(M.rubber,[x+.035,.18,z+.08],[x+.035,.355,z+.08],.011,6);
  tube(M.rubber,[x+.035,.65,z+.071],[x+.035,2.08,z+.071],.009,6);
  for(const y of[.94,1.72])soft(M.metal,x+.035,y,z+.084,.045,.018,.02,.004);
  tube(M.brass,[x-.048,.17,z+.077],[x-.125,.084,z+.155],.006,6);
  print('serial',x,.76,z-.062,.105,.065,'-z');
  print(key,x,.085,.11,.64,.26,'up');
}

function equipmentAssembly(cx,z,baseTop,key) {
  soft(M.teal,cx,(.08+baseTop)/2,z,1.4,baseTop-.08,1.1,.025,{res:.48});
  soft(M.navy,cx,.115,z+.556,1.30,.045,.016,.004);
  const tx=cx-.45,bx=cx+.30;
  soft(M.ivory,tx,baseTop+.54,z,.30,1.08,.8,.018,{res:.65});
  soft(M.ivory,tx,baseTop+1.085,z,.325,.03,.83,.009);
  const tf=z+.405;
  soft(M.navy,tx,baseTop+.54,tf,.257,.936,.012,.008);
  soft(M.ivory,tx,baseTop+.54,tf+.008,.234,.915,.014,.008);
  print(key,tx,baseTop+.90,tf+.017,.215,.108);
  print('vent',tx,baseTop+.27,tf+.017,.18,.22);
  print('status',tx,baseTop+.69,tf+.018,.19,.095);
  handle(tx+.077,baseTop+.53,tf+.025,.11);
  hinges(tx-.11,baseTop+.51,tf+.018,.26);
  print('serial',tx,baseTop+.68,z-.402,.205,.10,'-z');
  print('vent',tx,baseTop+.32,z-.402,.205,.28,'-z');
  print('hatch',tx+.152,baseTop+.82,z,.43,.25,'+x');
  // Adjacent square compressor, keeping the prominent original circular fan toward +z.
  soft(M.ivory,bx,baseTop+.325,z,.70,.65,.65,.026,{res:.4});
  soft(M.ivory,bx,baseTop+.647,z,.735,.026,.69,.012);
  soft(M.navy,bx,baseTop+.045,z+.33,.64,.038,.018,.004);
  cylinderPart(M.teal,bx,baseTop+.40,z+.35,.22,.06,'z',24,.007);
  disc('fan',bx,baseTop+.40,z+.383,.19);
  for(const s of[-1,1]){
    bolt(bx+s*.27,baseTop+.57,z+.331,'z',.014);
    soft(M.metal,bx+s*.26,baseTop+.016,z,.09,.032,.51,.006);
  }
  print('vent',bx,baseTop+.33,z-.328,.48,.26,'-z');
  print('serial',bx,baseTop+.55,z-.328,.32,.12,'-z');
  print('caution',bx+.354,baseTop+.43,z,.27,.14,'+x');
  print('vent',bx+.354,baseTop+.20,z,.38,.14,'+x');
  // Service plumbing follows the two cabinets across their shared plinth.
  tube(M.metal,[tx+.11,baseTop+.19,z-.42],[bx-.24,baseTop+.19,z-.42],.02,8);
  tube(M.metal,[bx-.24,baseTop+.19,z-.42],[bx-.24,baseTop+.19,z-.34],.02,8);
  print(key,cx,baseTop*.5+.04,z+.553,.49,.18);
  for(const sx of[-1,1])for(const sz of[-1,1])bolt(cx+sx*.61,baseTop+.009,z+sz*.46,'y',.018);
}

function glidePath(row) {
  const H=row.h;
  footing(0,0,.32,.30);
  soft(M.teal,0,(H+.155)/2,0,.15,H-.155,.15,.015,{res:.55});
  soft(M.navy,0,H-.018,0,.155,.036,.155,.008);
  for(const y of[.75,1.55,2.35]){
    soft(M.ivory,0,y,0,.80,.10,.15,.018);
    soft(M.metal,0,y,.089,.19,.15,.032,.008);
    for(const sx of[-1,1]){
      soft(M.ivory,sx*.27,y,.017,.23,.117,.16,.018);
      soft(M.teal,sx*.39,y,.017,.028,.122,.166,.006);
      bolt(sx*.057,y,.115,'z',.016);
    }
  }
  tube(M.rubber,[.035,.18,-.097],[.035,2.38,-.097],.011,6);
  for(const y of[.48,1.12,1.90])soft(M.metal,.035,y,-.10,.075,.024,.035,.005);
  soft(M.ivory,.15,.43,.025,.18,.25,.14,.014);
  print('gp',.15,.46,.098,.16,.08);
  soft(M.ground,1.2,.11,0,.72,.06,.72,.015);
  soft(M.ivory,1.2,.415,0,.65,.54,.65,.025);
  soft(M.ivory,1.2,.687,0,.70,.026,.70,.009);
  soft(M.navy,1.2,.413,.329,.568,.463,.012,.012);
  soft(M.ivory,1.2,.413,.338,.547,.442,.014,.012);
  print('gp',1.2,.56,.348,.39,.195);
  print('vent',1.15,.30,.348,.34,.16);
  handle(1.425,.41,.36,.12);
  hinges(.929,.414,.357,.146);
  print('caution',1.527,.42,0,.31,.155,'+x');
  print('vent',1.2,.40,-.327,.44,.28,'-z');
  soft(M.metal,.61,.105,-.28,1.10,.043,.08,.008);
  for(const x of[.29,.80])soft(M.navy,x,.129,-.28,.025,.008,.10,.003);
  print('gp',0,.082,.53,.67,.29,'up');
}

function vor(row) {
  mast(row.h,'vor');
  const x=1.1,y=1.0085,z=-.30;
  soft(M.ground,x,.16925,z,1.40,.1785,1.30,.022);
  for(const sx of[-1,1])soft(M.teal,x+sx*.46,.30,z,.19,.21,.96,.025);
  cylinderPart(M.ivory,x,y,z,.80,1.20,'z',32,.022);
  // Thin casing bands on the barrel, plus the original broad teal front bezel.
  // These decorative bands do not cast their solid bounding boxes onto the round casing.
  for(const zz of[-.88,-.40,.05])cylinderPart(M.metal,x,y,zz,.803,.018,'z',32).decal=true;
  cylinderPart(M.teal,x,y,.30,.83,.10,'z',32,.009).decal=true;
  disc('radome',x,y,.353,.759);
  for(let i=0;i<12;i++){
    const a=i/12*Math.PI*2;
    bolt(x+Math.cos(a)*.796,y+Math.sin(a)*.796,.359,'z',.014);
  }
  cylinderPart(M.ivory,x,y,-.912,.63,.025,'z',24,.006).decal=true;
  disc('hatch',x,y,-.927,.25,-1,24);
  for(const sx of[-1,1])print('vent',x+sx*.42,y,-.925,.14,.35,'-z');
  print('vor',x,.174,.357,.40,.16);
  tube(M.rubber,[x-.52,.27,-.75],[x-.52,.45,-.75],.016,8);
}

function screenDoors(row) {
  soft(M.teal,0,2.18,0,3.50,.20,.16,.017,{res:.65});
  soft(M.navy,0,2.077,.003,3.45,.014,.14,.004);
  print('header',0,2.181,.083,1.18,.151);
  print('header',0,2.181,-.083,1.18,.151,'-z');
  for(let i=0;i<3;i++){
    const x=(i-1)*1.2;
    // Three original opaque mint panels; their face texture includes the reflected diagonal streak.
    const glass=soft(M.glass,x,.98,0,1.05,1.80,.08,.012,{res:.65});
    for(let k=0;k<glass.positions.length/3;k++){
      glass.uvs[k*2]=.5+(glass.positions[k*3]-x)/1.05;
      glass.uvs[k*2+1]=1-(glass.positions[k*3+1]-.08)/1.80;
    }
    print('arrow',x,1.28,.044,.26,.13);
    soft(M.ivory,x,1.881,.013,1.08,.045,.105,.01);
    soft(M.ivory,x,.105,.013,1.08,.05,.105,.01);
    for(const sx of[-1,1])soft(M.ivory,x+sx*.511,.989,.015,.035,1.76,.11,.009);
    soft(M.ivory,x-.53,1.08,.03,.07,2.00,.08,.012,{res:.7});
    for(const sz of[-1,1]){
      soft(M.butter,x,1.02,sz*.047,1.01,.085,.012,.004);
      print('safety',x,1.02,sz*.054,.48,.115,sz>0?'+z':'-z');
      print(i===0?'number':`number${i+1}`,x-.39,1.69,sz*.059,.20,.10,sz>0?'+z':'-z');
      print('access',x+.36,.45,sz*.048,.16,.16,sz>0?'+z':'-z');
    }
    handle(x+.425,1.29,.081,.20);
    soft(M.metal,x,.087,.014,1.10,.014,.17,.004);
    soft(M.metal,x-.53,.11,.03,.15,.06,.16,.009);
    for(const y of[.25,1.8])bolt(x-.53,y,.079,'z',.012);
  }
  // A continuous threshold, flush guide grooves, operating indicators and passenger waiting marks.
  soft(M.metal,0,.084,0,3.59,.008,.24,.003);
  for(const z of[-.079,.079])soft(M.navy,0,.089,z,3.48,.002,.011,.0008);
  for(const sx of[-1,1]){
    soft(M.ivory,sx*1.55,2.181,.089,.17,.105,.024,.018);
    cylinderPart(M.mint,sx*1.55,2.181,.105,.035,.014,'z',12);
  }
}

export default async function make(row) {
  floor(row);
  switch(row.short){
    case 'fac-mf-392-v1':mast(row.h,'dme');equipmentAssembly(1.1,-.30,.4085,'dme');break;
    case 'fac-mf-394-v1':glidePath(row);break;
    case 'fac-mf-393-v1':mast(row.h,'loc');break;
    case 'fac-mf-391-v1':vor(row);break;
    case 'fac-mf-371-v1':equipmentAssembly(-1.2,-.45,.40,'bridge');break;
    case 'fac-mf-520-v1':screenDoors(row);break;
    default:throw new Error(`Unknown prp015 asset: ${row.short}`);
  }
  return {...await makeMaterials(),bake:{rays:32,far:.28,strength:.38}};
}

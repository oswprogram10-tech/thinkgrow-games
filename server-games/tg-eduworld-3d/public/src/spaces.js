(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./map.js'):root.EduMap,typeof module==='object'&&module.exports?require('./assets.js'):root.EduAssets);if(typeof module==='object'&&module.exports)module.exports=api;else root.EduSpaces=api;})(typeof globalThis!=='undefined'?globalThis:this,function(MapGen,Assets){
 'use strict';
 const VERSION=1,RADIUS=.35,ACCESS_WIDTH=1.8,MAX_BINDINGS=200;
 const round=n=>Math.round(n*10000)/10000,clone=x=>JSON.parse(JSON.stringify(x)),fail=c=>{throw Error(c);};
 function profile(id,name,assetId,width,depth,items,courtyard=false){
  const boxes=[{name:'floor',x:0,y:-.12,z:0,width,height:.12,depth,color:'#D7C5A2',solid:false},
   {name:'wall-north',x:0,y:0,z:-depth/2,width,height:3,depth:.15,color:'#EEE4CF',solid:true},
   {name:'wall-west',x:-width/2,y:0,z:0,width:.15,height:3,depth,color:'#EEE4CF',solid:true},
   {name:'wall-east',x:width/2,y:0,z:0,width:.15,height:3,depth,color:'#EEE4CF',solid:true}];
  for(const sign of [-1,1])boxes.push({name:'wall-south-'+(sign<0?'left':'right'),x:sign*(width/4+.3),y:0,z:depth/2,width:width/2-.6,height:3,depth:.15,color:'#EEE4CF',solid:true});
  boxes.push({name:'door-lintel',x:0,y:2.7,z:depth/2,width:1.2,height:.3,depth:.15,color:'#CCB894',solid:false});
  items.forEach((item,i)=>boxes.push({name:item.name||'furniture-'+i,y:0,height:.8,color:'#B89B73',solid:true,...item}));
  return {id,name,assetId,version:1,width,depth,height:3,spawn:{x:0,y:0,z:depth/2-.9},exit:{x:0,z:depth/2-.48},exitRadius:.95,glb:'interiors/'+id+'-v1.glb',courtyard,boxes};
 }
 const PROFILES={
  'pilot-library':profile('pilot-library','도서관 체험 실내','glb:library-neighborhood',5.8,5.8,[
   {name:'shelf-left',x:-2.35,z:-.6,width:.45,depth:2.6,height:1.8,color:'#A68C67'},
   {name:'shelf-back',x:0,z:-2.35,width:2.6,depth:.4,height:1.8,color:'#A68C67'},
   {name:'reading-table',x:.9,z:-.3,width:1.15,depth:.9,height:.75,color:'#CAB382'},
   {name:'counter',x:2.3,z:1.3,width:.45,depth:1.0,height:.9,color:'#90ACA0'}]),
  'pilot-home':profile('pilot-home','주택 체험 실내','glb:cottage',4.9,4.7,[
   {name:'bed',x:-1.4,z:-1.2,width:1.1,depth:1.7,height:.5,color:'#A8C9C0'},
   {name:'kitchen',x:1.55,z:-1.8,width:1.2,depth:.55,height:.9,color:'#E0CEAF'},
   {name:'table',x:1.25,z:.1,width:.8,depth:.7,height:.7,color:'#BCA279'}]),
  'pilot-courtyard':profile('pilot-courtyard','중정 주택 체험 실내','glb:regional-hanok-004',4.9,5,[
   {name:'garden',x:0,z:-.15,width:1.15,depth:1.2,height:.35,color:'#9CA977'},
   {name:'bench',x:-1.8,z:-1.2,width:.4,depth:1.3,height:.5,color:'#BDA06F'},
   {name:'cabinet',x:1.7,z:-1.8,width:.9,depth:.45,height:1.4,color:'#BD9F74'}],true)
 };
 Object.setPrototypeOf(PROFILES,null); // looked up by a profile id from lesson data
 // One rendered room per function; placed buildings still have separate space IDs.
 function table(name,x,z,width=1.5,depth=.9,color='#C6AA7D'){
  const parts=[{name:name+'-top',x,z,y:.72,width,depth,height:.12,color,solid:true}];
  for(const dx of [-1,1])for(const dz of [-1,1])parts.push({name:name+'-leg-'+dx+'-'+dz,x:x+dx*(width/2-.12),z:z+dz*(depth/2-.12),width:.12,depth:.12,height:.72,color:'#967E5F',solid:false});
  return parts;
 }
 function shelf(name,x,z,width=1.8,depth=.45){
  const parts=[{name:name+'-case',x,z,width,depth,height:1.85,color:'#B49B77'}];
  for(let row=0;row<3;row++)for(let col=0;col<5;col++)parts.push({name:name+'-book-'+row+'-'+col,x:x-width/2+.17+col*(width-.3)/5,z:z+depth/2+.015,y:.22+row*.5,width:(width-.4)/5,depth:.05,height:.35,color:['#91AC9B','#B9866D','#CABA83','#8EA7BC','#B9A3BE'][col],solid:false});
  return parts;
 }
 function bench(name,x,z,width=1.8){return[{name:name+'-seat',x,z,y:.38,width,depth:.55,height:.15,color:'#A4B7A4'},
  {name:name+'-back',x,z:z-.23,y:.5,width,depth:.1,height:.45,color:'#8CA590'},
  {name:name+'-base',x,z,width:width-.25,depth:.4,height:.38,color:'#9D8C72',solid:false}];}
 function template(type,name,width,depth,items,floor='#D7C5A2',courtyard=false){
  const p=profile('shared-'+type,name,null,width,depth,items,courtyard);p.templateType=type;
  p.boxes[0].color=floor;PROFILES[p.id]=p;
 }
 template('home','주거 실내',7,7,[
  {name:'bed-base',x:-2,z:-1.7,width:1.5,depth:2.1,height:.3,color:'#AF9879'},
  {name:'bed-cover',x:-2,z:-1.7,y:.3,width:1.48,depth:2.05,height:.2,color:'#ACC9C0',solid:false},
  {name:'bed-pillow',x:-2,z:-2.4,y:.5,width:1.15,depth:.45,height:.14,color:'#F1E8D4',solid:false},
  {name:'kitchen',x:2.4,z:-2.8,width:1.7,depth:.65,height:.85,color:'#DFCEAF'},
  ...table('dining',-2,1.2,1.4,.9),...shelf('cabinet',2.65,-.8,1.1,.45)]);
 template('courtyard','마당·중정 주거 실내',9,9,[
  {name:'garden-border',x:0,z:-.6,width:2.2,depth:2.2,height:.22,color:'#A99474'},
  {name:'garden',x:0,z:-.6,y:.22,width:2,depth:2,height:.15,color:'#A7B68A',solid:false},
  ...bench('garden-seat',-2.9,0,2),...table('tea',2.8,1.1,1.4,.9),...shelf('storage',2.4,-3.5,2,.5)],'#D8CEAF',true);
 template('shop','상점 실내',8,8,[...shelf('shelf-left',-2.7,-1.1,1.5,.55),...shelf('shelf-right',2.7,-1.1,1.5,.55),
  {name:'sales-counter',x:2.1,z:2.4,width:2,depth:.7,height:.9,color:'#A8BBB0'},
  ...table('display',-2.4,1.6,1.3,1),...shelf('back-stock',0,-3.3,2.7,.5)],'#D7D2BA');
 template('cafe','식당·카페 실내',9,8,[...table('table-left',-2.6,.4),...table('table-right',2.6,.4),
  ...bench('seat-left',-2.6,-.6,1.7),...bench('seat-right',2.6,-.6,1.7),
  {name:'kitchen-counter',x:0,z:-3.2,width:5,depth:.65,height:.9,color:'#B3C2B3'},
  {name:'service-cabinet',x:-3.5,z:2.1,width:.6,depth:1.4,height:1.35,color:'#C6AB87'}]);
 template('learning','학교·교육 실내',10,9,[...table('desk-a',-2.4,1.1),...table('desk-b',2.4,1.1),...table('desk-c',-2.4,-1.2),...table('desk-d',2.4,-1.2),
  {name:'board',x:0,z:-4.32,y:1,width:4,depth:.08,height:1.3,color:'#678D7B',solid:false},
  ...table('teacher',-2.6,-3,1.9,.7),...shelf('learning-shelf',3.6,-3.5,1.5,.5)],'#D5CEAD');
 template('library','도서관·열람 실내',10,9,[...shelf('books-left',-3.6,-2,2.2,.55),...shelf('books-right',3.6,-2,2.2,.55),...shelf('books-back',0,-3.8,3.6,.5),
  ...table('reading-a',-2.6,1,1.8,1.2),...table('reading-b',2.6,1,1.8,1.2)],'#D8CAB0');
 template('culture','전시·문화 실내',10,10,[
  {name:'display-left',x:-3.3,z:-1.4,width:1.4,depth:1.2,height:.65,color:'#C6B998'},
  {name:'exhibit-left',x:-3.3,z:-1.4,y:.65,width:.7,depth:.7,height:.8,color:'#A2B4BF',solid:false},
  {name:'display-right',x:3.3,z:-1.4,width:1.4,depth:1.2,height:.65,color:'#C6B998'},
  {name:'exhibit-right',x:3.3,z:-1.4,y:.65,width:.6,depth:.6,height:1.1,color:'#B7A5B9',solid:false},
  {name:'wall-art',x:0,z:-4.78,y:.9,width:3,depth:.08,height:1.7,color:'#A7BFA9',solid:false},...bench('viewing-seat',-3.3,2,2)],'#DCD8C6');
 template('clinic','의료·보건 실내',9,9,[
  {name:'exam-bed',x:-2.8,z:-2,width:1.3,depth:2.1,height:.65,color:'#BBCFD0'},
  {name:'exam-pillow',x:-2.8,z:-2.6,y:.65,width:1.1,depth:.4,height:.15,color:'#EEE9DB',solid:false},
  ...table('consulting',2.6,-1.6,1.7,.9,'#B7C9BD'),...bench('waiting',-2.5,2,2),
  ...shelf('medical-cabinet',2.6,-3.7,2,.5)],'#D7E1D7');
 template('office','공공시설·사무 실내',10,9,[...table('office-a',-2.8,-1.7,1.9,.9),...table('office-b',2.8,-1.7,1.9,.9),
  {name:'reception',x:2.8,z:2.6,width:2.2,depth:.75,height:.95,color:'#A8BCAF'},
  ...bench('waiting',-2.8,2,2),...shelf('documents',0,-3.8,2.5,.5)],'#D7D2BA');
 template('workshop','작업장·창고 실내',11,10,[...table('workbench-left',-3.6,-.4,2,1.2,'#B39A79'),...table('workbench-right',3.6,-.4,2,1.2,'#B39A79'),
  {name:'equipment',x:-3.5,z:-3.6,width:1.9,depth:1.2,height:1.4,color:'#8FA7A5'},
  {name:'crate-a',x:3.8,z:-3.7,width:1.2,depth:1.2,height:.95,color:'#C0AA83'},
  {name:'crate-b',x:3.8,z:2.4,width:1.2,depth:1.2,height:.75,color:'#C8B58E'}],'#CAC8B6');
 template('transport','역·교통시설 실내',12,10,[...bench('waiting-left',-3.6,.5,3),...bench('waiting-right',3.6,.5,3),
  {name:'ticket-counter',x:-3.5,z:-3.8,width:3,depth:.8,height:1,color:'#A5BBB1'},
  {name:'information',x:2.9,z:-4.7,y:1,width:3,depth:.1,height:1.4,color:'#829DA7',solid:false},
  {name:'luggage',x:4.8,z:3,width:.8,depth:1.2,height:.85,color:'#B6A383'}],'#D4D5C3');
 template('hall','공용 홀 실내',10,9,[...bench('hall-seat-left',-3.3,.8,2),...bench('hall-seat-right',3.3,.8,2),
  {name:'platform',x:0,z:-3.6,width:4,depth:1,height:.28,color:'#C2AC83'},
  {name:'planter-left',x:-4,z:-3.5,width:.65,depth:.65,height:.65,color:'#9FB48D'},
  {name:'planter-right',x:4,z:-3.5,width:.65,depth:.65,height:.65,color:'#9FB48D'}]);
 function profileForAsset(assetId){
  const spec=typeof assetId==='string'?Assets.get(assetId):assetId;if(!spec||spec.category!=='building'||spec.interiorType==='none')return null;
  const exact=Object.values(PROFILES).find(p=>p.assetId===spec.id);if(exact)return exact;
  if(PROFILES['shared-'+spec.interiorType])return PROFILES['shared-'+spec.interiorType];
  const text=[spec.sourceAssetId,spec.id,spec.name,spec.englishName,spec.package?.path?.replace(/^assets\/library\//,'')].filter(Boolean).join(' ').toLowerCase();
  const rules=[['courtyard',/hanok|riad|patio|courtyard|tulou|중정|마당/],['library',/library|bookshop|도서관|서점/],
   ['home',/bld-res-|regional-housing|cottage|apartment|residence|주택|아파트|농가/],['clinic',/bld-med-|hospital|clinic|dentist|병원|보건|의료/],
   ['transport',/bld-trn-|(?:^|[\s/_-])(?:station|terminal|airport)(?=$|[\s/_-])|교통|기차역|터미널/],['cafe',/bakery|cafe|restaurant|diner|pizza|tea-house|식당|카페|베이커리|음식/],
   ['learning',/bld-edu-|school|academy|classroom|kindergarten|observatory|학교|교육|교실|천문대/],['culture',/museum|gallery|theater|theatre|cinema|박물관|전시|미술관|극장/],
   ['workshop',/bld-ind-|workshop|factory|warehouse|windmill|barn|작업|공장|창고|방앗간/],['office',/office|cityhall|courthouse|police|firestation|bank|postoffice|청사|관공서|사무|소방서|우체국/],
   ['shop',/bld-com-|shop|store|market|상점|가게|시장/]];
  return PROFILES['shared-'+(rules.find(([,pattern])=>pattern.test(text))?.[0]||'hall')];
 }
 function compatible(spec,p){return !!spec&&!!p&&(p.assetId?spec.id===p.assetId:profileForAsset(spec)?.id===p.id);}
 // ---- Generated rooms (interiorsVersion 2) ----
 // A room made for one placed building, from the building itself: its size (1.4 x the outside, 6..18),
 // its door (on the same side and at the same place along the wall as the outside door), and its use
 // (the same use the shared rooms of version 1 are chosen by). The room is boxes, as the shared rooms
 // are, drawn by the interior view without a model file. The same building in the same lesson always
 // gives the same room (server and screens alike); moving or turning the building keeps it.
 const GEN_VERSION=1,GEN_SCALE=1.4,GEN_MIN=6,GEN_MAX=18,PLAN_MAX=30,SPLIT_W=12,SPLIT_D=10,DOOR_WIDTH=1.2,GRID=.5;
 const FLOORS={vault:'#C9C4B5',lab:'#D7E1D7',machine:'#C2C2B6',waiting:'#D7E1D7',lobby:'#D7C5A2',stacks:'#D8CAB0',storage:'#CAC8B6',exam:'#D7E1D7',bedroom:'#D7C5A2',meeting:'#D7D2BA',home:'#D7C5A2',courtyard:'#D8CEAF',shop:'#D7D2BA',cafe:'#D9CDB2',learning:'#D5CEAD',library:'#D8CAB0',culture:'#DCD8C6',clinic:'#D7E1D7',office:'#D7D2BA',workshop:'#CAC8B6',transport:'#D4D5C3',hall:'#D7C5A2'};
 // rooms of a floor split into several (binding.plan, step 7): what each use is called, and what a building
 // of each use has: its front room (by the way in) and the rooms behind it
 const ROOM_NAMES={vault:'수장고',lab:'검사실',machine:'기계실',waiting:'대기실',lobby:'로비',library:'열람실',shop:'매장',cafe:'홀',learning:'교실',clinic:'진료 공간',culture:'전시실',home:'거실',courtyard:'마당',office:'사무실',workshop:'작업장',transport:'대합실',hall:'홀',stacks:'서고',storage:'창고',exam:'진료실',bedroom:'방',meeting:'회의실'};
 const ROOM_USES=Object.freeze(Object.keys(ROOM_NAMES).filter(u=>u!=='courtyard'));
 const ROOM_PLANS={library:['library','stacks','learning'],shop:['shop','storage'],cafe:['cafe','storage'],learning:['lobby','learning','learning','learning'],clinic:['waiting','exam','exam'],
  culture:['lobby','culture','culture'],home:['home','bedroom','bedroom'],courtyard:['home','bedroom','bedroom'],office:['office','meeting','office'],workshop:['workshop','storage'],transport:['transport','hall'],hall:['lobby','hall']};
 const NAMES={home:'주거 실내',courtyard:'마당·중정 주거 실내',shop:'상점 실내',cafe:'식당·카페 실내',learning:'학교·교육 실내',library:'도서관·열람 실내',culture:'전시·문화 실내',clinic:'의료·보건 실내',office:'공공시설·사무 실내',workshop:'작업장·창고 실내',transport:'역·교통시설 실내',hall:'공용 홀 실내'};
 const PILOT_TYPES={'pilot-library':'library','pilot-home':'home','pilot-courtyard':'courtyard'};
 function hashText(text){let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
 function randomFrom(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
 const half=n=>Math.round(n*2)/2;
 // pieces of furniture: each a list of boxes (y is the bottom)
 const box=(name,x,z,width,depth,height,color,solid=true,y=0)=>({name,x:round(x),y:round(y),z:round(z),width:round(width),height:round(height),depth:round(depth),color,solid});
 const PIECES={
  table:(n,x,z,w=1.5,d=.9,color='#C6AA7D')=>[box(n+'-top',x,z,w,d,.12,color,true,.72),...[-1,1].flatMap(dx=>[-1,1].map(dz=>box(n+'-leg-'+dx+'-'+dz,x+dx*(w/2-.12),z+dz*(d/2-.12),.12,.12,.72,'#967E5F',false)))],
  stool:(n,x,z,color='#A4B7A4')=>[box(n,x,z,.45,.45,.45,color)],
  // a shelf against a wall: `facing` is where its open front looks (+z, -z, +x, -x)
  shelf:(n,x,z,len=1.8,facing='+z',color='#B49B77',height=1.85)=>{const along=facing[1]==='z',w=along?len:.5,d=along?.5:len,parts=[box(n+'-case',x,z,w,d,height,color)],sign=facing[0]==='+'?1:-1;
   for(let row=0;row<3;row++)for(let col=0;col<5;col++){const t=-len/2+.17+col*(len-.3)/5,bw=(len-.4)/5,colr=['#91AC9B','#B9866D','#CABA83','#8EA7BC','#B9A3BE'][(col+row)%5];
    parts.push(along?box(n+'-book-'+row+'-'+col,x+t+bw/2,z+sign*(.25+.015),bw,.05,.35,colr,false,.22+row*.5):box(n+'-book-'+row+'-'+col,x+sign*(.25+.015),z+t+bw/2,.05,bw,.35,colr,false,.22+row*.5));}
   return parts;},
  bench:(n,x,z,w=1.8,color='#A4B7A4')=>[box(n+'-seat',x,z,w,.55,.15,color,true,.38),box(n+'-back',x,z-.23,w,.1,.45,'#8CA590',true,.5),box(n+'-base',x,z,w-.25,.4,.38,'#9D8C72',false)],
  counter:(n,x,z,w,d,color='#A8BBB0',height=.95)=>[box(n,x,z,w,d,height,color)],
  board:(n,x,z,w,color='#678D7B')=>[box(n,x,z,w,.08,1.3,color,false,1)],
  bed:(n,x,z)=>[box(n+'-base',x,z,1.5,2.1,.3,'#AF9879'),box(n+'-cover',x,z,1.48,2.05,.2,'#ACC9C0',false,.3),box(n+'-pillow',x,z-.75,1.15,.45,.14,'#F1E8D4',false,.5)],
  sofa:(n,x,z,w=2)=>[box(n+'-seat',x,z,w,.85,.42,'#9FB3B8'),box(n+'-back',x,z-.32,w,.22,.45,'#8EA3A8',true,.42)],
  display:(n,x,z,color='#A2B4BF')=>[box(n+'-stand',x,z,1.2,1.2,.65,'#C6B998'),box(n+'-exhibit',x,z,.6,.6,.8,color,false,.65)],
  planter:(n,x,z)=>[box(n+'-pot',x,z,.65,.65,.5,'#B3A07E'),box(n+'-plant',x,z,.55,.55,.55,'#9FB48D',false,.5)],
  crate:(n,x,z,s=1.1,color='#C0AA83')=>[box(n,x,z,s,s,.85,color)],
  rug:(n,x,z,w,d,color='#C9B9A0')=>[box(n,x,z,w,d,.02,color,false)]
 };
 // the same pieces, each keeping how it was made (its recipe: the piece and its sizes and colours), so a made piece
 // can become one the teacher put there, the same in shape (see ARGS)
 const RECORDED=Object.fromEntries(Object.entries(PIECES).map(([piece,make])=>[piece,(n,x,z,...args)=>Object.assign(make(n,x,z,...args),{recipe:{piece,args:args.map(v=>typeof v==='number'?round(v):v)}})]));
 // what a room of each use holds, in the order it is placed (later pieces are left out when they do not fit)
 function furnish(type,w,d,doorX,random,variant=0){
  const P=RECORDED,items=[],add=(parts,role='furniture')=>items.push({parts,role}),back=-d/2,front=d/2,left=-w/2,right=w/2;
  const far=(doorX>0?-1:1)*(variant%2?-1:1),deskX=far*(w/2-1.4),deskZ=front-1.7; // (a desk by the door, on the side away from it)
  const grid=(x0,x1,z0,z1,stepX,stepZ,make)=>{const nx=Math.max(1,Math.floor((x1-x0)/stepX)),nz=Math.max(1,Math.floor((z1-z0)/stepZ));
   for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)make(x0+(x1-x0)*(i+.5)/nx,z0+(z1-z0)*(j+.5)/nz,i,j);};
  const alongBack=(len,gap,make)=>{const n=Math.max(1,Math.floor((w-1.2)/(len+gap)));for(let i=0;i<n;i++)make(left+.6+(w-1.2)*(i+.5)/n,i);};
  const alongSide=(sign,len,gap,z0,z1,make)=>{const n=Math.max(0,Math.floor((z1-z0)/(len+gap)));for(let i=0;i<n;i++)make(sign*(w/2-.4),z0+(z1-z0)*(i+.5)/n,i);};
  if(type==='library'){
   alongBack(2.2,.3,(x,i)=>add(P.shelf('books-back-'+i,x,back+.4,2.2,'+z')));
   for(const s of [-1,1])alongSide(s,2,.4,back+1.2,front-2.6,(x,z,i)=>add(P.shelf('books-'+(s<0?'left':'right')+'-'+i,x,z,2,s<0?'+x':'-x')));
   add(P.counter('desk',deskX,deskZ,1.8,.7,'#90ACA0'),'desk');
   grid(left+2,right-2,back+2.2,front-2.6,3,2.6,(x,z,i,j)=>{add(P.table('reading-'+i+'-'+j,x,z,1.7,1.1));for(const s of [-1,1])add(P.stool('reading-'+i+'-'+j+'-seat-'+(s<0?'a':'b'),x+s*.45,z+.95));});
  }else if(type==='shop'){
   add(P.shelf('back-stock',0,back+.4,Math.min(w-1.6,5),'+z'),'shelf');
   add(P.counter('sales-counter',deskX,deskZ,1.9,.7),'desk');
   grid(left+1.8,right-1.8,back+1.9,front-2.9,3.2,2.2,(x,z,i,j)=>add(P.shelf('aisle-'+i+'-'+j,x,z,2.2,'+z','#B7A584',1.3)));
   for(const s of [-1,1])alongSide(s,1.6,.4,back+1.3,front-2.8,(x,z,i)=>add(P.shelf('wall-'+(s<0?'left':'right')+'-'+i,x,z,1.6,s<0?'+x':'-x')));
  }else if(type==='cafe'){
   add(P.counter('kitchen-counter',0,back+.45,Math.min(w-1.6,5),.65,'#B3C2B3',.9),'desk');
   grid(left+1.2,right-1.2,back+1.8,front-1.9,2.7,2.2,(x,z,i,j)=>{add(P.table('table-'+i+'-'+j,x,z,.9,.9,'#C6AA7D'));for(const s of [-1,1])add(P.stool('table-'+i+'-'+j+'-seat-'+(s<0?'a':'b'),x+s*.95,z));});
   add(P.counter('service-cabinet',left+.45,front-1.6,.6,1.3,'#C6AB87',1.35));
  }else if(type==='learning'){
   add(P.board('board',0,back+.15,Math.min(w*.45,4.5)),'board');
   add(P.table('teacher-desk',far*Math.min(w/2-1.6,2.6),back+1.4,1.6,.7),'desk');
   grid(left+1.4,right-1.4,back+2.6,front-1.8,2.1,1.8,(x,z,i,j)=>{add(P.table('desk-'+i+'-'+j,x,z,1.2,.6));add(P.stool('desk-'+i+'-'+j+'-seat',x,z+.75));});
   add(P.shelf('learning-shelf',-far*(w/2-.4),back+1.6,1.6,-far>0?'-x':'+x'));
  }else if(type==='clinic'){
   add(P.counter('reception',deskX,deskZ,1.9,.7,'#B7C9BD'),'desk');
   alongBack(2.4,.6,(x,i)=>{add(P.bed('exam-bed-'+i,x,back+1.3));});
   for(let i=0;i<2;i++)add(P.bench('waiting-'+i,-far*(w/2-1.6),front-1.6-i*1.4,1.8));
   add(P.planter('plant',far*(w/2-.6),back+.6));
  }else if(type==='culture'){
   add(P.board('wall-art',0,back+.15,Math.min(w*.4,3.5),'#A7BFA9'),'board');
   grid(left+1.8,right-1.8,back+1.8,front-2.8,2.8,2.6,(x,z,i,j)=>add(P.display('display-'+i+'-'+j,x,z,['#A2B4BF','#B7A5B9','#C5B38D'][(i+j)%3]),'display'));
   add(P.bench('viewing-seat',far*(w/2-1.6),front-2,1.8));
  }else if(type==='home'||type==='courtyard'){
   if(type==='courtyard')add([box('garden-border',0,0,2.2,2.2,.22,'#A99474'),box('garden',0,0,2,2,.15,'#A7B68A',false,.22)]);
   add(P.bed('bed',left+1.2,back+1.4));
   add(P.counter('kitchen',right-1.3,back+.45,Math.min(2.2,w/2-.6),.65,'#DFCEAF',.85));
   add(P.table('dining',type==='courtyard'?right-1.8:far*1.2,type==='courtyard'?front-2.2:.2,1.4,.9));
   add(P.sofa('sofa',type==='courtyard'?left+1.6:-far*(w/2-1.6),front-2.3,1.8));
   add(P.shelf('cabinet',right-.4,0,1.2,'-x'));
   add(P.rug('rug',0,.6,Math.min(2.6,w-3),1.8),'decor');
  }else if(type==='office'){
   add(P.counter('reception',deskX,deskZ,2,.75),'desk');
   alongBack(2.4,.4,(x,i)=>add(P.shelf('documents-'+i,x,back+.4,2.2,'+z')));
   grid(left+1.8,right-1.8,back+2,front-3,3,2.4,(x,z,i,j)=>{add(P.table('office-'+i+'-'+j,x,z,1.7,.85));add(P.stool('office-'+i+'-'+j+'-seat',x,z+.75));});
  }else if(type==='workshop'){
   grid(left+2,right-2,back+2,front-2.6,3.6,2.8,(x,z,i,j)=>add(P.table('workbench-'+i+'-'+j,x,z,2,1.1,'#B39A79')));
   add(P.counter('equipment',left+1.2,back+.8,1.8,1.1,'#8FA7A5',1.4));
   for(let i=0;i<3;i++)add(P.crate('crate-'+i,right-.9,back+.9+i*1.4,1.1,['#C0AA83','#C8B58E','#B39A79'][i]));
  }else if(type==='transport'){
   add(P.counter('ticket-counter',far*Math.min(w/2-2,3),back+.6,Math.min(3,w/2-.8),.8,'#A5BBB1',1),'desk');
   add(P.board('information',-far*Math.min(w/2-2,2.5),back+.15,2.8,'#829DA7'),'board');
   grid(left+1.6,right-1.6,back+2.4,front-2.4,3.2,2,(x,z,i,j)=>add(P.bench('waiting-'+i+'-'+j,x,z,2.4)));
   add(P.crate('luggage',far*(w/2-.7),front-2.2,.9,'#B6A383'));
  }else if(type==='waiting'){ // the front room of a clinic
   add(P.counter('reception',deskX,deskZ,1.9,.7,'#B7C9BD'),'desk');
   grid(left+1.4,right-1.4,back+1.8,front-2.4,2.4,1.5,(x,z,i,j)=>add(P.bench('waiting-'+i+'-'+j,x,z,1.8)));
   add(P.planter('plant',far*(w/2-.6),back+.6));
  }else if(type==='lobby'){ // the front room of a school, a museum, a hall
   add(P.counter('reception',deskX,deskZ,1.9,.7,'#B7C9BD'),'desk');
   for(const s of [-1,1])add(P.bench('lobby-bench-'+(s<0?'left':'right'),s*(w/2-1.2),(back+front)/2,1.8));
   add(P.planter('plant',-far*(w/2-.6),back+.6));
  }else if(type==='vault'){ // a museum's store below ground
   alongBack(2.2,.3,(x,i)=>add(P.shelf('vault-rack-'+i,x,back+.4,2.2,'+z','#A9A08C',1.9)));
   grid(left+1.6,right-1.6,back+2,front-2,2.6,2.2,(x,z,i,j)=>add((i+j)%2?P.crate('vault-crate-'+i+'-'+j,x,z,1,'#B39A79'):P.display('vault-display-'+i+'-'+j,x,z,'#B7A5B9')));
  }else if(type==='lab'){ // a clinic's examination room below ground
   add(P.counter('lab-machine',left+1.2,back+.8,1.8,1.1,'#A9BDC2',1.4));add(P.bed('lab-bed',right-1.2,back+1.4));
   add(P.counter('lab-bench',0,front-1.6,Math.min(w-3,3),.7,'#C6CFC8'),'desk');add(P.stool('lab-stool',0,front-1));
  }else if(type==='machine'){ // a machine room below ground
   alongBack(1.8,.6,(x,i)=>add(P.counter('machine-'+i,x,back+.7,1.6,1,'#9FB0B2',1.6)));
   for(let i=0;i<3;i++)add(P.crate('machine-crate-'+i,(i%2?1:-1)*(w/2-1),front-1.8-i*1.2,.9,'#B6A383'));
  }else if(type==='stacks'){ // a closed stack room (rooms of a library)
   alongBack(2.2,.3,(x,i)=>add(P.shelf('stack-back-'+i,x,back+.4,2.2,'+z')));
   grid(left+1.6,right-1.6,back+2,front-2.2,2.8,2,(x,z,i,j)=>add(P.shelf('stack-'+i+'-'+j,x,z,2.2,'+z','#B7A584',1.6)));
  }else if(type==='storage'){
   alongBack(2,.3,(x,i)=>add(P.shelf('rack-'+i,x,back+.4,2,'+z','#A99A7C',1.9)));
   for(let i=0;i<4;i++)add(P.crate('box-'+i,(i%2?1:-1)*(w/2-1),back+1.8+Math.floor(i/2)*1.4,1,['#C0AA83','#C8B58E','#B39A79','#B6A383'][i]));
  }else if(type==='exam'){
   add(P.bed('exam-bed',left+1.2,back+1.4));add(P.table('exam-desk',right-1.3,back+1,1.4,.7),'desk');add(P.stool('exam-stool',right-1.3,back+1.75));
   add(P.shelf('exam-shelf',right-.4,front-2.2,1.4,'-x','#C6CFC8',1.6));
  }else if(type==='bedroom'){
   add(P.bed('bed',left+1.2,back+1.4));add(P.shelf('wardrobe',right-.4,back+1.2,1.6,'-x','#B49B77',2));
   add(P.table('study-desk',right-1.4,front-1.8,1.2,.6),'desk');add(P.rug('rug',0,.2,Math.min(2.2,w-3),1.4),'decor');
  }else if(type==='meeting'){
   const len=Math.min(w-3,3.4),z=(back+front)/2-.3;add(P.board('meeting-board',0,back+.15,Math.min(w*.5,3)),'board');add(P.table('meeting-table',0,z,len,1.2),'desk');
   for(let i=0;i<Math.max(1,Math.floor(len/1.1));i++)for(const s of [-1,1])add(P.stool('meeting-seat-'+i+'-'+(s<0?'a':'b'),-len/2+.55+i*1.1,z+s*.95));
  }else{ // hall
   add([box('platform',0,back+.9,Math.min(w-2,5),1.2,.28,'#C2AC83')],'stage');
   for(const s of [-1,1])add(P.planter('planter-'+(s<0?'left':'right'),s*(w/2-.6),back+.6));
   grid(left+1.4,right-1.4,back+3,front-2.2,2.6,1.7,(x,z,i,j)=>add(P.bench('seat-'+i+'-'+j,x,z,2.2)));
  }
  if(random()<.5)add(P.planter('corner-plant',-far*(w/2-.6),front-.8));
  return items;
 }
 // a piece's id: the common start of its boxes' names ('reading-0-0' for 'reading-0-0-top', '-leg-...')
 function pieceId(parts){let id=parts[0].name;const whole=n=>n===id||n.startsWith(id+'-');while(id&&!parts.every(b=>whole(b.name)))id=id.includes('-')?id.slice(0,id.lastIndexOf('-')):'';return id||parts[0].name;}
 function bounds(parts){const solid=parts.filter(b=>b.solid),use=solid.length?solid:parts,x0=Math.min(...use.map(b=>b.x-b.width/2)),x1=Math.max(...use.map(b=>b.x+b.width/2)),z0=Math.min(...use.map(b=>b.z-b.depth/2)),z1=Math.max(...use.map(b=>b.z+b.depth/2));return{x:(x0+x1)/2,z:(z0+z1)/2,width:x1-x0,depth:z1-z0};}
 // a piece moved to (x, z) and turned by `rotation` (0, 90, 180, 270 degrees, as a placed model turns) around its middle
 function placeAt(parts,{x,z,rotation=0}){const c=bounds(parts),r=((rotation%360)+360)%360,swap=r===90||r===270;
  return parts.map(b=>{const dx=b.x-c.x,dz=b.z-c.z,[ox,oz]=r===90?[dz,-dx]:r===180?[-dx,-dz]:r===270?[-dz,dx]:[dx,dz];return{...b,x:round(x+ox),z:round(z+oz),...(swap?{width:b.depth,depth:b.width}:{})};});}
 // what a teacher can add: the made rooms' pieces, or a catalog model (props) as its collision box
 const ARGS={table:'nnc',stool:'c',shelf:'nfcn',bench:'nc',counter:'nncn',board:'nc',bed:'',sofa:'n',display:'c',planter:'',crate:'nc',rug:'nnc'};
 function argsValid(piece,args){const sig=ARGS[piece];return Array.isArray(args)&&args.length<=sig.length&&args.every((v,i)=>sig[i]==='n'?Number.isFinite(v)&&v>=.2&&v<=8:sig[i]==='f'?['+z','-z','+x','-x'].includes(v):typeof v==='string'&&/^#[0-9A-Fa-f]{6}$/.test(v));}
 // ---- Furnishing (docs/plans/eduworld-3d-interior-furniture-2026-11-29.md): library models for the pieces a made room
 // is furnished with. Drawn by interior-view.js in a piece's place; the piece's boxes stay its shape (what blocks a
 // walk, what the teacher moves and turns). A role per piece by its recipe and the use of the room it stands in; the
 // models of a role (ids without 'model:ew3d-'), one chosen by the piece's id. Every model's front is its +z side.
 const DRESS_MODELS=Object.freeze({
  'bookcase':['interior-200-straight-bookshelf-001-v1','interior-200-straight-bookshelf-003-v1','interior-200-straight-bookshelf-002-v1'],
  'gondola':['interior-200-gondola-shelf-001-v1','interior-200-gondola-shelf-003-v1','interior-200-gondola-shelf-002-v1'],
  'rack':['interior-200-tall-cabinet-001-v1','interior-200-tall-cabinet-003-v1','interior-200-tall-cabinet-002-v1'],
  'vitrine':['interior-200-glass-display-cabinet-001-v1','interior-200-glass-display-cabinet-003-v1','interior-200-glass-display-cabinet-002-v1'],
  'student-desk':['interior-200-student-desk-001-v1','interior-200-student-desk-003-v1','interior-200-student-desk-002-v1'],
  'student-chair':['interior-200-wood-student-chair-001-v1','interior-200-wood-student-chair-003-v1','interior-200-wood-student-chair-002-v1'],
  'reading-table':['interior-200-round-group-table-001-v1','interior-200-round-group-table-003-v1','interior-200-round-group-table-002-v1'],
  'library-chair':['interior-200-stacking-chair-001-v1','interior-200-stacking-chair-003-v1','interior-200-stacking-chair-002-v1'],
  'office-desk':['interior-200-teacher-desk-001-v1','interior-200-teacher-desk-003-v1','interior-200-teacher-desk-002-v1','interior-200-double-pedestal-desk-001-v1','interior-200-double-pedestal-desk-003-v1','interior-200-double-pedestal-desk-002-v1','interior-200-computer-desk-001-v1','interior-200-computer-desk-003-v1','interior-200-computer-desk-002-v1'],
  'office-chair':['interior-200-swivel-office-chair-001-v1','interior-200-swivel-office-chair-003-v1','interior-200-swivel-office-chair-002-v1'],
  'meeting-table':['interior-200-conference-table-001-v1','interior-200-conference-table-003-v1','interior-200-conference-table-002-v1'],
  'cafe-table':['interior-200-round-group-table-001-v1','interior-200-round-group-table-003-v1','interior-200-round-group-table-002-v1'],
  'cafe-chair':['interior-200-shell-chair-001-v1','interior-200-shell-chair-003-v1','interior-200-shell-chair-002-v1'],
  'bar-counter':['interior-200-bar-counter-001-v1','interior-200-bar-counter-003-v1','interior-200-bar-counter-002-v1'],
  'kitchen':['interior-200-sink-base-cabinet-001-v1','interior-200-sink-base-cabinet-003-v1','interior-200-sink-base-cabinet-002-v1'],
  'dining':['interior-200-dining-table-001-v1','interior-200-dining-table-003-v1','interior-200-dining-table-002-v1'],
  'side-desk':['interior-200-double-pedestal-desk-001-v1','interior-200-double-pedestal-desk-003-v1','interior-200-double-pedestal-desk-002-v1'],
  'sofa':['interior-200-two-seat-sofa-001-v1','interior-200-two-seat-sofa-003-v1','interior-200-two-seat-sofa-002-v1','interior-200-three-seat-sofa-001-v1','interior-200-three-seat-sofa-003-v1','interior-200-three-seat-sofa-002-v1'],
  'bed':['interior-200-double-bed-001-v1','interior-200-double-bed-003-v1','interior-200-double-bed-002-v1'],
  'care-bed':['interior-carefurniture-001'],
  'waiting-seat':['interior-200-linked-waiting-seats-001-v1','interior-200-linked-waiting-seats-003-v1','interior-200-linked-waiting-seats-002-v1'],
  'gallery-bench':['interior-200-indoor-bench-001-v1','interior-200-indoor-bench-003-v1','interior-200-indoor-bench-002-v1'],
  'cashier':['interior-200-checkout-counter-001-v1','interior-200-checkout-counter-003-v1','interior-200-checkout-counter-002-v1'],
  'consult':['interior-200-consultation-desk-001-v1','interior-200-consultation-desk-003-v1','interior-200-consultation-desk-002-v1'],
  'info-desk':['interior-200-curved-reception-001-v1','interior-200-curved-reception-003-v1','interior-200-curved-reception-002-v1','interior-200-straight-reception-001-v1','interior-200-straight-reception-003-v1','interior-200-straight-reception-002-v1'],
  'workbench':['interior-200-vice-workbench-001-v1','interior-200-vice-workbench-003-v1','interior-200-vice-workbench-002-v1'],
  'tool-bench':['interior-200-toolwall-bench-001-v1','interior-200-toolwall-bench-003-v1','interior-200-toolwall-bench-002-v1'],
  'lab-sink':['interior-200-sink-lab-bench-001-v1','interior-200-sink-lab-bench-003-v1','interior-200-sink-lab-bench-002-v1'],
  'planter':['prop-street-planter-002'],
  'chalkboard':['interior-200-wall-blackboard-001-v1','interior-200-wall-blackboard-003-v1','interior-200-wall-blackboard-002-v1'],
  'whiteboard':['interior-plus-teachingboard-002-v1'],
  'pinboard':['interior-200-magnetic-board-001-v1','interior-200-magnetic-board-003-v1','interior-200-magnetic-board-002-v1'],
  'exhibit':['prop-edu-printer3d-001','prop-edu-dnahelix-003','prop-edu-inclinedplane-003','prop-edu-insectlife-001','prop-edu-airquality-001','prop-edu-cloudtypes-001','prop-edu-weatherinstruments-001','prop-edu-solids-001','prop-edu-pendulum-002','prop-edu-pollination-001','prop-edu-shaketable-001','prop-edu-newtonscradle-001']
 });
 const DRESS_RULES=Object.freeze({
  shelf:{shop:'gondola',storage:'rack',vault:'vitrine',_:'bookcase'},
  table:{learning:'student-desk',library:'reading-table',office:'office-desk',meeting:'meeting-table',cafe:'cafe-table',workshop:'workbench',bedroom:'side-desk',_:'dining'},
  stool:{learning:'student-chair',library:'library-chair',office:'office-chair',cafe:'cafe-chair',_:'student-chair'},
  bench:{culture:'gallery-bench',_:'waiting-seat'},
  counter:{shop:'cashier',clinic:'consult',exam:'consult',cafe:'bar-counter',home:'kitchen',courtyard:'kitchen',workshop:'tool-bench',machine:'tool-bench',lab:'lab-sink',_:'info-desk'},
  bed:{clinic:'care-bed',exam:'care-bed',_:'bed'},sofa:{_:'sofa'},planter:{_:'planter'},
  board:{learning:'chalkboard',meeting:'whiteboard',_:'pinboard'},
  display:{culture:'exhibit',vault:'vitrine'} // (crates and rugs keep their boxes)
 });
 const DRESS_IDS=Object.freeze([...new Set(Object.values(DRESS_MODELS).flat())].map(id=>'model:ew3d-'+id));
 /** The library model a piece of a made room is drawn as ({role, assetId}), or null (it keeps its boxes): pieces a
  * teacher put there from the catalog are already models. `use`: the use of the room it stands in. */
 function dressOf(piece,use){
  const recipe=piece?.recipe?.piece,rule=recipe&&!piece.assetId&&DRESS_RULES[recipe],role=rule&&(rule[use]||rule._);if(!role)return null;
  const list=DRESS_MODELS[role];return{role,assetId:'model:ew3d-'+list[hashText(String(piece.id))%list.length]};
 }
 const ADD_PIECES=Object.freeze(['table','stool','shelf','bench','counter','board','bed','sofa','display','planter','crate','rug']);
 function addedPiece(a){
  if(a.piece==='model'){const spec=Assets.get(a.assetId),scale=a.scale||1,w=Math.max(.3,spec.collision.width*scale),d=Math.max(.3,spec.collision.depth*scale),r=((a.rotation||0)%360+360)%360,swap=r===90||r===270;
   const part={...box('model-'+a.id,a.x,a.z,swap?d:w,swap?w:d,Math.max(.4,(spec.dimensions?.height||1)*scale),'#B89B73',spec.collision.blocking!==false),hidden:true};
   return{parts:[part],model:{id:a.id,assetId:a.assetId,x:a.x,z:a.z,rotation:r,scale}};}
  const n='added-'+a.id;if(a.args)return{parts:placeAt(PIECES[a.piece](n,0,0,...a.args),{x:a.x,z:a.z,rotation:a.rotation||0})};
  const make={table:()=>PIECES.table(n,0,0),stool:()=>PIECES.stool(n,0,0),shelf:()=>PIECES.shelf(n,0,0,1.8,'+z'),bench:()=>PIECES.bench(n,0,0),counter:()=>PIECES.counter(n,0,0,1.8,.7),
   board:()=>PIECES.board(n,0,0,2.4),bed:()=>PIECES.bed(n,0,0),sofa:()=>PIECES.sofa(n,0,0),display:()=>PIECES.display(n,0,0),planter:()=>PIECES.planter(n,0,0),crate:()=>PIECES.crate(n,0,0),rug:()=>PIECES.rug(n,0,0,2,1.4)}[a.piece];
  return{parts:placeAt(make(),{x:a.x,z:a.z,rotation:a.rotation||0})};
 }
 // a made piece (one of room.pieces) as one the teacher put there: the same shape at the same place, under `id`,
 // with `extra` (its words). It then stays when the room is furnished again (another arrangement, a moved door)
 function adopt(layout,piece,id,extra={}){
  if(!piece||piece.source!=='generated'||!piece.recipe)fail('INTERIOR_OBJECT_INVALID');const l=layout||{},snap=v=>Math.round(v*20)/20;
  const moved=(l.moved||[]).filter(m=>m.id!==piece.id),out={...l,removed:[...(l.removed||[]).filter(x=>x!==piece.id),piece.id],added:[...(l.added||[]),{id,piece:piece.recipe.piece,x:snap(piece.x),z:snap(piece.z),...(piece.rotation?{rotation:piece.rotation}:{}),args:piece.recipe.args,...extra}]};
  if(moved.length)out.moved=moved;else delete out.moved;return out;
 }
 // a binding's plan as a lesson keeps it (step 7): split or one room, another split, the rooms' names and uses,
 // where each door between rooms is along its wall (0 to 1)
 function normalizePlan(value,spec){
  if(value===undefined)return undefined;const bad=()=>fail('INTERIOR_PLAN_INVALID'),plain=v=>v&&typeof v==='object'&&!Array.isArray(v);
  if(!plain(value)||value.version!==1||!['auto','single'].includes(value.rooms))bad();
  const out={version:1,rooms:value.rooms};
  if(value.variant!==undefined){if(!Number.isInteger(value.variant)||value.variant<0||value.variant>99)bad();if(value.variant)out.variant=value.variant;}
  const map=(field,key,check,clean)=>{const v=value[field];if(v===undefined)return;if(!plain(v)||Object.keys(v).length>8||!Object.entries(v).every(([k,x])=>key.test(k)&&check(x)))bad();const o={};for(const k of Object.keys(v).sort())o[k]=clean(v[k]);if(Object.keys(o).length)out[field]=o;};
  map('names',/^r[1-9]$/,x=>typeof x==='string'&&x.trim().length>0&&x.trim().length<=20,x=>x.trim());
  map('uses',/^r[1-9]$/,x=>ROOM_USES.includes(x),x=>x);
  map('doors',/^d[1-9]$/,x=>Number.isFinite(x)&&x>=0&&x<=1,x=>Math.round(x*100)/100);
  // floors (step 8): 1 to 3 above ground, 0 to 2 below, 4 at most; each floor but the ground one has its own settings
  if(value.floors!==undefined){if(![1,2,3].includes(value.floors))bad();if(value.floors>1)out.floors=value.floors;}
  if(value.basements!==undefined){if(![0,1,2].includes(value.basements))bad();if(value.basements)out.basements=value.basements;}
  if((out.floors||1)+(out.basements||0)>4)bad();
  if(value.levels!==undefined){const levels=levelsOf({plan:out});if(!plain(value.levels)||!Object.keys(value.levels).every(k=>k!=='1'&&levels.includes(k)))bad();
   const o={};for(const k of Object.keys(value.levels).sort()){if(!plain(value.levels[k]))bad();const sub=normalizePlan({version:1,rooms:out.rooms,...value.levels[k],floors:undefined,basements:undefined,levels:undefined}),lv={};
    for(const f of ['variant','names','uses','doors'])if(sub[f]!==undefined)lv[f]=sub[f];if(value.levels[k].layout!==undefined){const layout=normalizeLayout(value.levels[k].layout,spec);if(layout)lv.layout=layout;}
    if(Object.keys(lv).length)o[k]=lv;}
   if(Object.keys(o).length)out.levels=o;}
  return out;
 }
 // a new building's floor is split into rooms when it is wide and deep enough (its plan says so: older ones keep one room)
 function splitsByDefault(spec,asset,entrance){const scale=asset.scale||1,e=entranceFor(spec,entrance),along=(e.normalZ?spec.collision.width:spec.collision.depth)*scale,across=(e.normalZ?spec.collision.depth:spec.collision.width)*scale;
  return Math.min(PLAN_MAX,half(along*GEN_SCALE))>=SPLIT_W&&Math.min(PLAN_MAX,half(across*GEN_SCALE))>=SPLIT_D;}
 // a new building's floors above ground, from its height (3.2 a floor, rounded down: most buildings have one)
 function floorsByDefault(spec,asset){return Math.max(1,Math.min(3,Math.floor((spec.dimensions?.height||0)*(asset.scale||1)/3.2)));}
 // a binding's layout as a lesson keeps it (LAYOUT is checked again with the room in normalize)
 // an object students look at (step 5): a title, a text and a question (the text and question only for the
 // student who inspects it, near it, through the server)
 const MAX_OBJECTS=12,MAX_LAYOUTS=12,MAX_PEOPLE_ROOM=3,MAX_PEOPLE=12,MAX_NODES=8;
 // a person's conversation (step 6): what they say (nodes), and for each either up to 3 answers to choose, each
 // leading to another node or ending, or a line the student writes. Every node can be reached from the start
 function normalizeTalk(value){
  const bad=()=>fail('INTERIOR_TALK_INVALID'),str=(v,max,need=true)=>typeof v==='string'&&v.trim().length<=max&&(!need||v.trim().length>0),nid=v=>typeof v==='string'&&/^[a-z0-9][a-z0-9-]{0,19}$/.test(v);
  if(!value||typeof value!=='object'||Array.isArray(value)||!str(value.name,20)||!Array.isArray(value.nodes)||!value.nodes.length||value.nodes.length>MAX_NODES)bad();
  const ids=value.nodes.map(n=>n?.id);if(!ids.every(nid)||new Set(ids).size!==ids.length||!ids.includes(value.start))bad();
  const next=v=>v===undefined||ids.includes(v);
  const nodes=value.nodes.map(n=>{
   if(!str(n.text,160)||(n.choices!==undefined)===(n.write!==undefined))bad();
   if(n.choices!==undefined){if(!Array.isArray(n.choices)||!n.choices.length||n.choices.length>3||!n.choices.every(c=>c&&str(c.text,60)&&next(c.next)&&(c.mark===undefined||['good','retry'].includes(c.mark))))bad();
    return{id:n.id,text:n.text.trim(),choices:n.choices.map(c=>({text:c.text.trim(),...(c.next!==undefined?{next:c.next}:{}),...(c.mark?{mark:c.mark}:{})}))};}
   if(!n.write||typeof n.write!=='object'||!str(n.write.prompt,60)||!next(n.write.next))bad();
   return{id:n.id,text:n.text.trim(),write:{prompt:n.write.prompt.trim(),...(n.write.next!==undefined?{next:n.write.next}:{})}};
  });
  const seen=new Set([value.start]),queue=[value.start];
  for(let i=0;i<queue.length;i++){const n=nodes.find(x=>x.id===queue[i]);for(const to of [...(n.choices||[]).map(c=>c.next),n.write?.next])if(to&&!seen.has(to)){seen.add(to);queue.push(to);}}
  if(seen.size!==nodes.length)bad();
  return{name:value.name.trim(),start:value.start,nodes};
 }
 const isPerson=spec=>Boolean(spec)&&spec.libraryGroup==='인물';
 function normalizeInfo(value){
  if(!value||typeof value!=='object'||Array.isArray(value)||typeof value.title!=='string'||!value.title.trim()||value.title.trim().length>40||
   (value.text!==undefined&&(typeof value.text!=='string'||value.text.length>300))||(value.question!==undefined&&(typeof value.question!=='string'||value.question.length>300)))fail('INTERIOR_OBJECT_INVALID');
  const text=(value.text||'').trim(),question=(value.question||'').trim();
  return{title:value.title.trim(),...(text?{text}:{}),...(question?{question}:{})};
 }
 function normalizeLayout(value,spec){
  if(value===undefined)return undefined;
  if(!value||typeof value!=='object'||Array.isArray(value))fail('INTERIOR_LAYOUT_INVALID');
  const id=v=>typeof v==='string'&&/^[a-z0-9][a-z0-9-]{0,39}$/.test(v),turn=r=>[0,90,180,270].includes(r??0),coord=v=>Number.isFinite(v)&&Math.abs(v)<=9.5,out={};
  if(value.variant!==undefined){if(!Number.isInteger(value.variant)||value.variant<0||value.variant>99)fail('INTERIOR_LAYOUT_INVALID');if(value.variant)out.variant=value.variant;}
  if(value.removed!==undefined){if(!Array.isArray(value.removed)||value.removed.length>80||!value.removed.every(id)||new Set(value.removed).size!==value.removed.length)fail('INTERIOR_LAYOUT_INVALID');if(value.removed.length)out.removed=[...value.removed];}
  if(value.moved!==undefined){if(!Array.isArray(value.moved)||value.moved.length>80||!value.moved.every(m=>m&&id(m.id)&&coord(m.x)&&coord(m.z)&&turn(m.rotation))||new Set(value.moved.map(m=>m.id)).size!==value.moved.length)fail('INTERIOR_LAYOUT_INVALID');
   if(value.moved.length)out.moved=value.moved.map(m=>({id:m.id,x:Math.round(m.x*20)/20,z:Math.round(m.z*20)/20,...(m.rotation?{rotation:m.rotation}:{})}));}
  if(value.added!==undefined){if(!Array.isArray(value.added)||value.added.length>40||new Set(value.added.map(a=>a?.id)).size!==value.added.length)fail('INTERIOR_LAYOUT_INVALID');
   out.added=value.added.map(a=>{const model=a?.piece==='model',spec=model&&typeof a.assetId==='string'&&Assets.get(a.assetId);
    if(!a||!id(a.id)||(a.args!==undefined&&(model||!ADD_PIECES.includes(a.piece)||!argsValid(a.piece,a.args)))||!(ADD_PIECES.includes(a.piece)||model&&spec&&spec.category==='prop'&&spec.collision&&spec.collision.blocking!==false&&!spec.walkSurface)||!coord(a.x)||!coord(a.z)||!turn(a.rotation)||(model&&(!Number.isFinite(a.scale??1)||(a.scale??1)<.4||(a.scale??1)>2.5)))fail('INTERIOR_LAYOUT_INVALID');
    return{id:a.id,piece:a.piece,x:Math.round(a.x*20)/20,z:Math.round(a.z*20)/20,...(a.rotation?{rotation:a.rotation}:{}),...(model?{assetId:a.assetId,...(a.scale&&a.scale!==1?{scale:Math.round(a.scale*100)/100}:{})}:{}),...(a.args!==undefined?{args:a.args.map(v=>typeof v==='number'?round(v):v)}:{}),...(a.info!==undefined?{info:normalizeInfo(a.info)}:{}),...(a.talk!==undefined?{talk:(a.info!==undefined||!model||!isPerson(spec)?fail('INTERIOR_TALK_INVALID'):normalizeTalk(a.talk))}:{})};});
   if(out.added.filter(a=>a.info).length>MAX_OBJECTS||out.added.filter(a=>a.talk).length>MAX_PEOPLE_ROOM)fail('INTERIOR_LAYOUT_INVALID');
   if(!out.added.length)delete out.added;}
  return Object.keys(out).length?out:undefined;
 }
 function shell(w,d,doorX,floor,{door=true,windows=true,wall='#EEE4CF'}={}){
  const boxes=[box('floor',0,0,w,d,.12,floor,false,-.12),box('wall-north',0,-d/2,w,.15,3,wall),box('wall-west',-w/2,0,.15,d,3,wall),box('wall-east',w/2,0,.15,d,3,wall)];
  if(!door)boxes.push(box('wall-south',0,d/2,w,.15,3,wall)); // (a floor above or below: no way out but the stairs)
  else{const l0=-w/2,l1=doorX-DOOR_WIDTH/2,r0=doorX+DOOR_WIDTH/2,r1=w/2;
  if(l1-l0>.05)boxes.push(box('wall-south-left',(l0+l1)/2,d/2,l1-l0,.15,3,wall));
  if(r1-r0>.05)boxes.push(box('wall-south-right',(r0+r1)/2,d/2,r1-r0,.15,3,wall));
  boxes.push(box('door-lintel',doorX,d/2,DOOR_WIDTH,.15,.3,'#CCB894',false,2.7));}
  if(!windows)return boxes;
  // windows: flat panes on the inside of the back and side walls (named after the wall, so they hide with it)
  const pane=(name,x,z,alongX)=>box(name,x,z,alongX?1.3:.04,alongX?.04:1.3,1.05,'#C2D7DA',false,1.15);
  for(let i=0,n=Math.max(1,Math.floor(w/3.4));i<n;i++)boxes.push(pane('wall-north-window-'+i,-w/2+w*(i+.5)/n,-d/2+.1,true));
  for(const [wall,x]of [['wall-west',-w/2+.1],['wall-east',w/2-.1]])for(let i=0,n=Math.max(1,Math.floor(d/3.4));i<n;i++)boxes.push(pane(wall+'-window-'+i,x,-d/2+d*(i+.5)/n,false));
  return boxes;
 }
 // A floor as rooms (binding.plan, step 7). With no plan, or one room: the whole floor, as before. Split: a front
 // room along the wall with the way in, and 1 to 3 rooms behind it side by side, each with a door into the front
 // room (where along its wall: plan.doors). plan.variant: another split (the front room's depth, how many behind)
 // `uses`: {single: the use of a floor of one room, list: the front room's and then the rooms' behind}; `plan`:
 // the floor's settings (rooms, variant, uses, doors)
 function splitRooms(w,d,doorX,usesFor,plan){
  const single={rooms:[{id:'r1',use:plan?.uses?.r1||usesFor.single,x:0,z:0,width:w,depth:d,doorX}],walls:[],clear:[],doors:[]};
  if(!plan||plan.rooms==='single'||w<SPLIT_W||d<SPLIT_D)return single;
  // (a door between rooms is wider than the way in: a student walks through it with the keys, and is 0.7 across)
  const INNER_DOOR=1.6,v=plan.variant||0,style=v%3,front=style===2?3.5:half(Math.max(4.5,Math.min(d-5,d*(style===1?.5:.4)))),wallZ=round(d/2-front),backDepth=round(wallZ+d/2);
  if(backDepth<4.5)return single;
  const k=Math.max(1,Math.min(3,Math.floor(w/(v>=3?6:7.5)))),uses=usesFor.list,rooms=[],walls=[],clear=[],doors=[];
  rooms.push({id:'r1',use:plan.uses?.r1||uses[0],x:0,z:round((wallZ+d/2)/2),width:w,depth:front,doorX});
  const gaps=[];
  for(let j=0;j<k;j++){const width=w/k,x=round(-w/2+width*(j+.5)),id='r'+(j+2),t=plan.doors?.['d'+(j+1)]??.5,doorAt=width<2.6?x:round(x-width/2+1.1+(width-2.2)*t);
   rooms.push({id,use:plan.uses?.[id]||uses[1+(j%Math.max(1,uses.length-1))]||'hall',x,z:round((-d/2+wallZ)/2),width:round(width),depth:backDepth,doorX:round(doorAt-x)});
   doors.push({id:'d'+(j+1),room:id,x:doorAt,z:wallZ,min:round(x-width/2+1.1),max:round(x+width/2-1.1)});gaps.push(doorAt);
   clear.push({x:doorAt,z:wallZ,width:INNER_DOOR+1,depth:3.2});
   if(j)walls.push(box('inner-v-'+j,round(-w/2+width*j),round((-d/2+wallZ)/2),.15,backDepth,3,'#E6DCC6'));}
  // the wall between the front room and the rooms behind, with a gap and a lintel at each door
  let from=-w/2;gaps.sort((a,b)=>a-b).forEach((g,i)=>{const to=g-INNER_DOOR/2;if(to-from>.05)walls.push(box('inner-h-'+i,round((from+to)/2),wallZ,round(to-from),.15,3,'#E6DCC6'));walls.push(box('inner-lintel-'+i,g,wallZ,INNER_DOOR,.15,.3,'#CCB894',false,2.7));from=g+INNER_DOOR/2;});
  if(w/2-from>.05)walls.push(box('inner-h-'+gaps.length,round((from+w/2)/2),wallZ,round(w/2-from),.15,3,'#E6DCC6'));
  return{rooms,walls,clear,doors};
 }
 // the room a point of a floor is in (null: none, on a wall)
 function roomAt(p,x,z){return(p?.rooms||[]).find(r=>Math.abs(x-r.x)<=r.width/2&&Math.abs(z-r.z)<=r.depth/2)||null;}
 // a room's name: the teacher's (plan.names), or its use's (numbered when two rooms share it)
 function roomName(entry,roomId,level='1'){const settings=level==='1'?entry?.binding?.plan:entry?.binding?.plan?.levels?.[level];return settings?.names?.[roomId]||(level==='1'?entry?.profile:entry?.floor?.(level))?.rooms?.find(r=>r.id===roomId)?.name||'';}
 // ---- Floors (step 8): plan.floors above ground (1 to 3) and plan.basements (0 to 2), at most 4 in all. A floor's
 // key: '1', '2', '3' above, 'b1', 'b2' below; a student's floorId: 'floor-01', 'floor-02', 'floor-b1'...
 function levelsOf(binding){const plan=binding?.plan,up=plan?.floors||1,down=plan?.basements||0,out=[];for(let i=down;i>=1;i--)out.push('b'+i);for(let i=1;i<=up;i++)out.push(String(i));return out;}
 const floorIdOf=level=>level[0]==='b'?'floor-'+level:'floor-0'+level;
 const levelOf=floorId=>typeof floorId==='string'&&/^floor-(0[1-3]|b[12])$/.test(floorId)?floorId.slice(6).replace(/^0/,''):'1';
 const levelName=level=>level[0]==='b'?'지하 '+level.slice(1)+'층':level+'층';
 const levelOfPlace=place=>place?.floor===undefined?'1':place.floor<0?'b'+(-place.floor):String(place.floor);
 // the uses of a floor's rooms: the ground floor's are the building's (see ROOM_PLANS); a floor above has a lobby by
 // the stairs and the building's rooms; a basement, rooms for what is kept below
 const BASEMENT_USES={library:'stacks',culture:'vault',clinic:'lab',learning:'hall',office:'machine',transport:'machine'};
 function usesOf(type,level){
  if(level==='1')return{single:type,list:ROOM_PLANS[type]||[type,'hall']};
  if(level[0]==='b'){const u=BASEMENT_USES[type]||'storage';return{single:u,list:[u,u,u,u]};}
  const behind=(ROOM_PLANS[type]||[type,'hall']).slice(1);return{single:type,list:['lobby',...(behind.length?behind:[type])]};
 }
 // a floor's profile (the ground floor's is entry.profile)
 function floorProfile(entry,floorId){if(!entry)return null;const level=levelOf(floorId);return level==='1'||!entry.levels?.includes(level)?entry.profile:entry.floor(level);}
 // where a student inside is, as people read it: the building, the floor, and the room on a floor of several
 function insideName(entry,actor){const level=levelOf(actor.floorId),p=floorProfile(entry,actor.floorId),room=p.rooms?.length>1&&roomAt(p,actor.x,actor.z);return entry.spec.name+' · '+levelName(level)+(room?' · '+roomName(entry,room.id,level):'');}
 // the entrance (as connect takes it) that puts a made room's door at `doorX` along its wall: the editor's door handle
 function doorEntrance(lesson,instanceId,doorX){
  const asset=lesson.assets.find(a=>a.id===instanceId),spec=asset&&Assets.get(asset.assetId),binding=bindingList(lesson).find(b=>b.instanceId===instanceId),entry=resolve(lesson,instanceId);if(!spec||!binding||!entry?.profile.generated)fail('INTERIOR_NOT_READY');
  const e=entranceFor(spec,binding.entrance),scale=asset.scale||1,alongDoor=(e.normalZ?spec.collision.width:spec.collision.depth)*scale,w=entry.profile.width;
  const x=Math.max(-(w/2-1.1),Math.min(w/2-1.1,doorX)),lateral=round(x/(w/2)*(alongDoor/2)/scale);
  return e.normalZ>0?{x:lateral,z:e.z,normalX:0,normalZ:1}:e.normalZ<0?{x:-lateral,z:e.z,normalX:0,normalZ:-1}:e.normalX>0?{x:e.x,z:-lateral,normalX:1,normalZ:0}:{x:e.x,z:lateral,normalX:-1,normalZ:0};
 }
 function interiorType(spec){const p=profileForAsset(spec);return p?PILOT_TYPES[p.id]||p.templateType||p.id.replace(/^shared-/,''):null;}
 // The room. `key` is everything it depends on: the building's model and size, its door, the lesson's map
 // number, the building's id and this generator's version.
 const roomCache=new Map();
 function generatedProfile(lesson,asset,spec,binding,level='1'){
  const type=interiorType(spec);if(!type)return null;
  const entrance=entranceFor(spec,binding.entrance),scale=asset.scale||1,n={x:entrance.normalX,z:entrance.normalZ};
  const plan=binding.plan||null,settings=level==='1'?plan:{rooms:plan?.rooms,...(plan?.levels?.[level]||{})},layout=(level==='1'?binding.layout:settings.layout)||null,variant=layout?.variant||0,cap=plan?PLAN_MAX:GEN_MAX;
  // (a room with no changes is the same room it was before rooms could be changed: same key, same id; the rooms'
  // names are not part of it: see roomName)
  const base=[GEN_VERSION,spec.id,scale,entrance.x,entrance.z,n.x,n.z,lesson.seed,asset.id,...(variant?[variant]:[]),...(plan?[{...plan,names:undefined,levels:undefined}]:[]),...(level!=='1'?['L'+level,{...settings,names:undefined,layout:undefined}]:[])],key=JSON.stringify(layout?[...base,{...layout,...(layout.added?{added:layout.added.map(({info,talk,...a})=>({...a,...(info?{info:true}:{}),...(talk?{talk:true}:{})}))}:{})}]:base);
  if(roomCache.has(key)){const room=roomCache.get(key);roomCache.delete(key);roomCache.set(key,room);return room;} // (kept as the most recent)
  // the wall with the door runs along the building's width (door at the front or back) or its depth (a side)
  const alongDoor=(n.z?spec.collision.width:spec.collision.depth)*scale,across=(n.z?spec.collision.depth:spec.collision.width)*scale;
  const w=Math.max(GEN_MIN,Math.min(cap,half(alongDoor*GEN_SCALE))),d=Math.max(GEN_MIN,Math.min(cap,half(across*GEN_SCALE)));
  // where the door is along its wall, seen from outside (left to right), kept 1.1 from the corners
  const lateral=(n.z>0?entrance.x:n.z<0?-entrance.x:n.x>0?-entrance.z:entrance.z)*scale;
  const doorX=round(Math.max(-(w/2-1.1),Math.min(w/2-1.1,Math.round(lateral/(alongDoor/2||1)*(w/2)*10)/10)));
  const split=splitRooms(w,d,doorX,usesOf(type,level),settings),levels=levelsOf(binding),below=level[0]==='b';
  // the stairs (more than one floor): in the front room, against the side wall away from the way in, the same on every floor
  const r1=split.rooms[0],far=doorX>0?-1:1,stairs=levels.length>1?{x:round(far*(w/2-.9)),z:round(Math.max(r1.z-r1.depth/2+1.4,Math.min(r1.z+r1.depth/2-1.4,r1.z))),width:1.5,depth:2.6,
   up:levels[levels.indexOf(level)+1]||null,down:levels[levels.indexOf(level)-1]||null}:null;
  if(stairs)split.clear.push({x:stairs.x,z:stairs.z,width:stairs.width+.4,depth:stairs.depth+.4});
  const steps=()=>stairs?Array.from({length:6},(_,i)=>box('stairs-step-'+i,stairs.x,round(stairs.z+stairs.depth/2-.22-i*.43),stairs.width,.4,.04+(stairs.up?i*.02:0),i%2?'#B9A684':'#CDBB96',false)):[];
  const floor=()=>[...shell(w,d,doorX,below?'#BDB8AA':FLOORS[split.rooms[0].use]||FLOORS[type]||FLOORS.hall,{door:level==='1',windows:!below,wall:below?'#CFCBC0':'#EEE4CF'}),...split.walls,...steps()];
  // (the furniture's random draws do not depend on how many floors there are: adding one keeps every floor's
  // furniture, and the teacher's records of it, where they were)
  const seed=plan&&(plan.floors||plan.basements)?base.map(x=>x&&x.version===1&&x.rooms?{...x,floors:undefined,basements:undefined}:x):base;
  const random=randomFrom(hashText(JSON.stringify(seed))),boxes=floor();
  const p={id:'gen-'+hashText(key).toString(36)+hashText(key+'#').toString(36),name:NAMES[type]||NAMES.hall,assetId:null,version:2,generated:true,templateType:type,width:w,depth:d,height:3,
   spawn:level==='1'?{x:doorX,y:0,z:round(d/2-.9)}:{x:stairs.x,y:0,z:round(stairs.z+.8)},exit:level==='1'?{x:doorX,z:round(d/2-.48)}:null,exitRadius:.95,glb:null,courtyard:type==='courtyard',boxes,level,basement:below,stairs};
  // place each piece unless it overlaps one already there, blocks the way in, or cuts off part of the floor
  const solids=parts=>parts.filter(b=>b.solid);
  const overlaps=(a,b,gap)=>Math.abs(a.x-b.x)<(a.width+b.width)/2+gap&&Math.abs(a.z-b.z)<(a.depth+b.depth)/2+gap;
  const inside=b=>Math.abs(b.x)+b.width/2<=w/2-.1&&Math.abs(b.z)+b.depth/2<=d/2-.1;
  const doorway={x:doorX,z:d/2-1.1,width:DOOR_WIDTH+1,depth:2.2};
  const reachAll=()=>{const cells=[],index=new Map();
   for(let z=-d/2+GRID/2;z<d/2;z+=GRID)for(let x=-w/2+GRID/2;x<w/2;x+=GRID)if(interiorWalkable(p,x,z)){index.set(Math.round(x/GRID)+','+Math.round(z/GRID),cells.length);cells.push({x,z});}
   const start=cells.reduce((best,c,i)=>Math.hypot(c.x-p.spawn.x,c.z-p.spawn.z)<Math.hypot(cells[best].x-p.spawn.x,cells[best].z-p.spawn.z)?i:best,0);
   const seen=new Set([start]),queue=[start];
   for(let q=0;q<queue.length;q++){const c=cells[queue[q]];for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const k=index.get(Math.round(c.x/GRID+dx)+','+Math.round(c.z/GRID+dz));if(k!==undefined&&!seen.has(k)){seen.add(k);queue.push(k);}}}
   return cells.length>0&&seen.size===cells.length&&interiorWalkable(p,p.spawn.x,p.spawn.z)&&(!p.exit||interiorWalkable(p,p.exit.x,p.exit.z));}; // (a floor above or below has no way out: only the stairs)
  p.doorway={x:round(doorway.x),z:round(doorway.z),width:doorway.width,depth:doorway.depth}; // (kept clear: the editor shows it)
  // the rooms (one, or the split), each with its use's name (numbered when two share it), and the doors between them
  const named=split.rooms.map(r=>ROOM_NAMES[r.use]||'방');
  p.rooms=split.rooms.map((r,i)=>({id:r.id,use:r.use,x:r.x,z:r.z,width:r.width,depth:r.depth,name:named[i]+(named.filter(x=>x===named[i]).length>1?' '+(named.slice(0,i+1).filter(x=>x===named[i]).length):'')}));
  p.innerDoors=split.doors;p.clear=split.clear;if(level!=='1')p.name=levelName(level)+' '+p.name;
  // (the made pieces leave room for what the teacher added: those are placed first)
  const reserved=(layout?.added||[]).flatMap(a=>addedPiece(a).parts),placed=solids(reserved),clear=[doorway,...split.clear];let pieces=[];
  p.boxes.push(...reserved); // (so the floor each made piece leaves open counts them too; the boxes are made again below)
  // each room furnished for its use; with several rooms, a piece's name starts with its room's ('r2-desk')
  for(const room of split.rooms){
   const prefix=(split.rooms.length>1?room.id+'-':'')+(level!=='1'?'l'+level+'-':''),inRoom=b=>Math.abs(b.x-room.x)+b.width/2<=room.width/2-.1&&Math.abs(b.z-room.z)+b.depth/2<=room.depth/2-.1;
   for(const item of furnish(room.use,room.width,room.depth,room.doorX,random,variant)){
    const parts=prefix?Object.assign(item.parts.map(b=>({...b,name:prefix+b.name,x:round(b.x+room.x),z:round(b.z+room.z)})),{recipe:item.parts.recipe}):item.parts,s=solids(parts);
    if(!parts.every(inRoom)||s.some(b=>clear.some(c=>overlaps(b,c,0))||placed.some(o=>overlaps(b,o,.15))))continue;
    const before=p.boxes.length;p.boxes.push(...parts);
    if(s.length&&!reachAll()){p.boxes.length=before;continue;}
    placed.push(...s);pieces.push({id:pieceId(parts),source:'generated',kind:item.role,parts,rotation:0,...(parts.recipe?{recipe:parts.recipe}:{})});
   }
  }
  // the teacher's changes on top (binding.layout): pieces taken out, moved or turned, added. These are not
  // left out quietly as the made ones are: a change that does not fit marks the room blocked (normalize refuses it)
  p.models=[];
  if(layout){
   const removed=new Set(layout.removed||[]),moved=new Map((layout.moved||[]).map(m=>[m.id,m]));
   pieces=pieces.filter(x=>!removed.has(x.id)).map(x=>moved.has(x.id)?{...x,parts:placeAt(x.parts,moved.get(x.id)),rotation:moved.get(x.id).rotation||0,edited:true}:x);
   for(const a of layout.added||[]){const added=addedPiece(a);if(added.model)p.models.push(added.model);pieces.push({id:a.id,source:'added',kind:a.piece,parts:added.parts,rotation:a.rotation||0,edited:true,...(a.assetId?{assetId:a.assetId}:{}),...(a.info?{info:a.info}:{}),...(a.talk?{talk:true}:{})});}
   p.boxes=[...floor(),...pieces.flatMap(x=>x.parts)];
   const ids=pieces.map(x=>x.id);if(new Set(ids).size!==ids.length){p.blocked='INTERIOR_LAYOUT_INVALID';p.blockedBy={id:ids.find((x,i)=>ids.indexOf(x)!==i),why:'id'};} // (an added piece named as a made one)
   // (what stops it, for the editor: the first piece that does not fit and why)
   const stop=(id,why)=>{if(!p.blocked){p.blocked='INTERIOR_LAYOUT_BLOCKED';p.blockedBy={id,why};}};
   for(const x of pieces.filter(y=>y.edited)){const s=solids(x.parts),others=pieces.filter(y=>y!==x).flatMap(y=>solids(y.parts));
    if(!x.parts.every(inside)||s.some(b=>split.walls.some(wl=>wl.solid&&overlaps(b,wl,0))))stop(x.id,'wall');else if(s.some(b=>clear.some(c=>overlaps(b,c,0))))stop(x.id,'door');else if(s.some(b=>others.some(o=>overlaps(b,o,0))))stop(x.id,'overlap');}
   if(!p.blocked&&!reachAll())stop(null,'reach');
  }
  // the pieces as the editor picks them: where each is and how big
  p.pieces=pieces.map(x=>{const b=bounds(x.parts);return{id:x.id,source:x.source,kind:x.kind,x:round(b.x),z:round(b.z),width:round(b.width),depth:round(b.depth),rotation:x.rotation,...(x.assetId?{assetId:x.assetId}:{}),...(x.info||x.talk?{object:true}:{}),...(x.talk?{person:true}:{}),...(x.recipe?{recipe:x.recipe}:{})};});
  // the objects to look at: where they are (their title and words are looked up from the lesson, as a room
  // is kept for its shape only: see objectIn)
  p.objects=p.pieces.filter(x=>x.object).map(({id,x,z,width,depth,person})=>({id,x,z,width,depth,kind:person?'talk':'info'}));
  // a back-wall window with something tall in front of it (a board, a shelf, a counter) is left out
  p.boxes=p.boxes.filter(b=>!b.name.startsWith('wall-north-window-')||!p.boxes.some(o=>!/^(wall|floor|door)/.test(o.name)&&o.z-o.depth/2<-d/2+.9&&(o.y||0)+o.height>1.15&&Math.abs(o.x-b.x)<(o.width+b.width)/2));
  freeze(p);
  if(roomCache.size>2000)roomCache.delete(roomCache.keys().next().value); // (the least recently used)
  roomCache.set(key,p);return p;
 }
 // ---- Places inside buildings (lesson.landmarks[].space = 'interior:<instanceId>', x and z in the room) ----
 const SPACE=/^interior:[A-Za-z0-9_-]{1,64}$/;
 // where a place is reached from outdoors: the place itself, or for a place inside, its building's door
 function placePoint(lesson,place){if(!place?.space)return place;const entry=bySpace(lesson,place.space);return entry?{x:entry.outside.x,z:entry.outside.z,space:place.space,door:true}:null;}
 // can a student walk in a room from where they come in to this point (0.25 grid, the student's size)
 function roomReach(p,to){if(!interiorWalkable(p,to.x,to.z))return false;const step=.25,key=(x,z)=>Math.round(x/step)+','+Math.round(z/step),start={x:Math.round(p.spawn.x/step)*step,z:Math.round(p.spawn.z/step)*step};
  if(!interiorWalkable(p,start.x,start.z))return false;const seen=new Set([key(start.x,start.z)]),queue=[start];
  for(let i=0;i<queue.length;i++){const c=queue[i];if(Math.abs(c.x-to.x)<=step&&Math.abs(c.z-to.z)<=step)return true;
   for(const [dx,dz]of [[step,0],[-step,0],[0,step],[0,-step]]){const x=c.x+dx,z=c.z+dz,k=key(x,z);if(!seen.has(k)&&interiorWalkable(p,x,z)){seen.add(k);queue.push({x,z});}}}
  return false;}
 // a lesson's places inside: each in a joined building, on its floor (LANDMARK_INSIDE_INVALID)
 function checkPlaces(lesson){for(const place of lesson.landmarks||[]){if(place.space===undefined)continue;const entry=typeof place.space==='string'&&SPACE.test(place.space)&&bySpace(lesson,place.space),level=levelOfPlace(place);
  if(!entry||!entry.levels.includes(level)||!interiorWalkable(entry.floor(level),place.x,place.z))fail('LANDMARK_INSIDE_INVALID');}}
 // can a student walk from the door to a place inside: on its floor from where the stairs come up (or down), and on
 // the ground floor from the door to the stairs
 function placeReach(entry,place){const level=levelOfPlace(place),floor=entry.floor(level);if(!floor)return false;if(level==='1')return roomReach(floor,place);
  const s=entry.profile.stairs;return Boolean(s)&&roomReach(entry.profile,{x:s.x,z:round(s.z+.8)})&&roomReach(floor,place);}
 // an object in a room, with its words (from the lesson's layout) and where it stands
 // the teacher's layout of a floor of a building
 const layoutOf=(binding,level)=>(level==='1'?binding?.layout:binding?.plan?.levels?.[level]?.layout)||null;
 function objectIn(lesson,spaceId,objectId){
  const entry=typeof spaceId==='string'&&SPACE.test(spaceId)&&bySpace(lesson,spaceId);if(!entry)return null;
  for(const level of entry.levels){const at=entry.floor(level).objects?.find(o=>o.id===objectId);if(!at)continue;const floor=floorIdOf(level),added=layoutOf(entry.binding,level)?.added?.find(a=>a.id===objectId);
   if(added?.info)return{...at,...added.info,space:spaceId,floor,level};
   return added?.talk?{...at,title:added.talk.name,name:added.talk.name,talk:added.talk,space:spaceId,floor,level}:null;}
  return null;
 }
 // how far a point is from an object's edge (its footprint); a student looks at it from REACH or nearer
 const REACH=1.5;
 function objectDistance(object,point){return Math.hypot(Math.max(0,Math.abs(point.x-object.x)-object.width/2),Math.max(0,Math.abs(point.z-object.z)-object.depth/2));}
 function nearObject(lesson,actor,maxDistance=REACH){
  const entry=actor&&bySpace(lesson,actor.spaceId);if(!entry)return null;let best=null;const level=levelOf(actor.floorId);
  for(const o of floorProfile(entry,actor.floorId).objects||[]){const d=objectDistance(o,actor);if(d<=maxDistance&&(!best||d<best.distance))best={...o,space:actor.spaceId,distance:d};}
  const added=best&&layoutOf(entry.binding,level)?.added?.find(a=>a.id===best.id);return best&&{...best,title:added?.info?.title||added?.talk?.name||'',floor:floorIdOf(level)};
 }
 // a process step done in front of an object (step.at): the object is there
 function checkSteps(lesson){for(const p of lesson.processLessons||[])for(const step of p.steps)if(step.at&&!objectIn(lesson,step.at.space,step.at.objectId))fail('STEP_AT_INVALID');}
 function versionFor(lesson){return bindingList(lesson).length?(lesson.interiorsVersion===2?2:1):2;}
 function entranceFor(spec,override=null){
  const source=override||spec.entrance||{x:0,z:spec.dimensions.depth/2,source:'inferred-front'};
  return{x:source.x,z:source.z,normalX:source.normalX??0,normalZ:source.normalZ??1,source:override?'manual':source.source||'registered'};
 }
 function normalizeEntrance(spec,value){
  if(!value||!Number.isFinite(value.x)||!Number.isFinite(value.z)||Math.abs(value.x)>spec.dimensions.width/2+1||Math.abs(value.z)>spec.dimensions.depth/2+1||
   ![[0,1],[0,-1],[1,0],[-1,0]].some(([x,z])=>x===value.normalX&&z===value.normalZ))fail('INTERIOR_ENTRANCE_INVALID');
  return{x:round(value.x),z:round(value.z),normalX:value.normalX,normalZ:value.normalZ};
 }
 function freeze(v){Object.values(v).forEach(x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x))freeze(x);});return Object.freeze(v);}freeze(PROFILES);
 function transform(asset,point){const a=(asset.rotation||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),scale=asset.scale||1;return{x:round(asset.x+(point.x*c+point.z*s)*scale),z:round(asset.z+(-point.x*s+point.z*c)*scale)};}
 function local(asset,p){const a=(asset.rotation||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),scale=asset.scale||1,dx=(p.x-asset.x)/scale,dz=(p.z-asset.z)/scale;return{x:dx*c-dz*s,z:dx*s+dz*c};}
 function bindingList(lesson){return lesson.interiors?.bindings||[];}
 function resolve(lesson,instanceId){
  const binding=bindingList(lesson).find(b=>b.instanceId===instanceId),asset=lesson.assets.find(a=>a.id===instanceId),spec=asset&&Assets.get(asset.assetId),generated=lesson.interiorsVersion===2;
  // (a made room is built only when something asks for it: finding the nearest door needs only where
  // the door is outside, and runs for every building at every step)
  const p=binding&&spec&&!generated?PROFILES[binding.profileId]:null;
  if(!binding||!asset||!spec||(generated?!interiorType(spec):!compatible(spec,p)))return null;
  const entrance=entranceFor(spec,binding.entrance),n={x:entrance.normalX,z:entrance.normalZ},scale=asset.scale||1;
  let localOutside;
  // Existing three pilot bindings keep their original doorway/corridor coordinates.
  if(!generated&&p.assetId&&!binding.entrance)localOutside={x:entrance.x,z:Math.max(entrance.z,spec.collision.depth/2)+.9};
  else {const extent=Math.abs(n.x)*spec.collision.width/2+Math.abs(n.z)*spec.collision.depth/2,gap=Math.max(0,extent-entrance.x*n.x-entrance.z*n.z)+1.05/scale;
   localOutside={x:entrance.x+n.x*gap,z:entrance.z+n.z*gap};}
  const outside=transform(asset,localOutside),worldNormal=transform({...asset,x:0,z:0,scale:1},n);
  const result={binding,asset,spec,profile:p,entrance,outside,outward:worldNormal,door:transform(asset,entrance),spaceId:'interior:'+instanceId};
  if(generated){let room=null;Object.defineProperty(result,'profile',{enumerable:true,get:()=>room||(room=generatedProfile(lesson,asset,spec,binding))});
   const floors={};result.levels=levelsOf(binding);result.floor=level=>level==='1'?result.profile:result.levels.includes(level)?floors[level]||(floors[level]=generatedProfile(lesson,asset,spec,binding,level)):null;}
  else{result.levels=['1'];result.floor=level=>level==='1'?result.profile:null;}
  return result;
 }
 function bySpace(lesson,spaceId){return typeof spaceId==='string'&&spaceId.startsWith('interior:')?resolve(lesson,spaceId.slice(9)):null;}
 function circleBox(x,z,box,r=RADIUS){const dx=Math.max(Math.abs(x-box.x)-box.width/2,0),dz=Math.max(Math.abs(z-box.z)-box.depth/2,0);return dx*dx+dz*dz<r*r-1e-8;}
 function interiorWalkable(p,x,z){return Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<=p.width/2-RADIUS-.08&&Math.abs(z)<=p.depth/2-RADIUS-.08&&!p.boxes.some(b=>b.solid&&circleBox(x,z,b));}
 function obstacle(lesson,x,z,ignore=null){return lesson.assets.some(a=>{if(a.id===ignore)return false;const s=Assets.get(a.assetId);if(!s||s.collision.blocking===false)return false;const p=local(a,{x,z});return circleBox(p.x,p.z,{x:0,z:0,width:s.collision.width,depth:s.collision.depth},RADIUS/(a.scale||1));});}
 const walkCache=new WeakMap();
 function walkRows(lesson,world){
  const cached=walkCache.get(lesson);if(cached?.world===world)return cached.rows;
  const rows=[];
  for(const asset of lesson.assets){const spec=Assets.get(asset.assetId),data=spec?.walkSurface;if(!data)continue;
   const scale=(asset.scale||1)*(spec.modelScale||1),angle=(asset.rotation||0)*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle),w=spec.collision.width*(asset.scale||1),d=spec.collision.depth*(asset.scale||1);
   // Exactly the same four terrain samples and offset as GLB placement in view.
   const base=Math.max(...[-1,1].flatMap(dx=>[-1,1].map(dz=>MapGen.heightAt(world,asset.x+dx*w/2*c-dz*d/2*s,asset.z+dx*w/2*s+dz*d/2*c))))+.02;
   rows.push({asset,spec,data,scale,base,placement:{...asset,scale}});
  }
  walkCache.set(lesson,{world,rows});return rows;
 }
 function inRect(p,r,marginX=0,marginZ=marginX){return p.x>=r.minX+marginX-1e-7&&p.x<=r.maxX-marginX+1e-7&&p.z>=r.minZ+marginZ-1e-7&&p.z<=r.maxZ-marginZ+1e-7;}
 function walkBlocked(row,p,height){const radius=RADIUS/row.scale,foot=(height-row.base)/row.scale;
  return row.data.obstacles.some(o=>foot<o.maxY-.025&&foot+2.38/row.scale>o.minY+.025&&(o.radius?Math.hypot(p.x-o.x,p.z-o.z)<o.radius+radius:circleBox(p.x,p.z,o,radius)));
 }
 function choicesAt(rows,x,z){const result=[];
  for(const row of rows){const p=local(row.placement,{x,z}),radius=RADIUS/row.scale;
   if(inRect(p,row.data.deck,radius))result.push({row,p,kind:'deck',height:row.base+row.data.deck.height*row.scale});
   if(inRect(p,row.data.stairs,radius,0)){const r=row.data.stairs,t=Math.max(0,Math.min(1,(r.maxZ-p.z)/(r.maxZ-r.minZ))),step=Math.ceil(t*r.steps-1e-8);
    result.push({row,p,kind:'stairs',height:row.base+Math.max(0,step)/r.steps*r.height*row.scale});}
  }
  return result;
 }
 function currentSupport(rows,actor){if(!Number.isFinite(actor.y))return null;return choicesAt(rows,actor.x,actor.z).filter(c=>Math.abs(c.height-actor.y)<.045*c.row.scale+.007).sort((a,b)=>Math.abs(a.height-actor.y)-Math.abs(b.height-actor.y))[0]||null;}
 function groundWalkable(lesson,world,x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z)||!MapGen.onLand(world,x,z)||MapGen.inWater(world,x,z)||MapGen.closureCollision(x,z,lesson.closures)||obstacle(lesson,x,z))return false;
  const rows=walkRows(lesson,world),ground=MapGen.heightAt(world,x,z);
  for(const row of rows){const p=local(row.placement,{x,z});
   if((inRect(p,row.data.approach,RADIUS/row.scale,0)||inRect(p,row.data.deck,RADIUS/row.scale))&&!walkBlocked(row,p,ground))return true;
  }
  return MapGen.walkable(world,x,z,lesson.closures)||bindingList(lesson).some(b=>MapGen.polylineDistance(x,z,b.approach)<=ACCESS_WIDTH/2-RADIUS);
 }
 function movement(lesson,world,actor,to){
  if((actor.spaceId||'outdoor')!=='outdoor'){const r=bySpace(lesson,actor.spaceId);return r&&interiorWalkable(floorProfile(r,actor.floorId),to.x,to.z)?{height:0}:null;}
  if(!Number.isFinite(to.x)||!Number.isFinite(to.z)||!MapGen.onLand(world,to.x,to.z)||MapGen.inWater(world,to.x,to.z)||MapGen.closureCollision(to.x,to.z,lesson.closures)||obstacle(lesson,to.x,to.z))return null;
  const rows=walkRows(lesson,world),current=currentSupport(rows,actor),choices=choicesAt(rows,to.x,to.z),ground=MapGen.heightAt(world,to.x,to.z),dist=Math.hypot(to.x-actor.x,to.z-actor.z);
  if(current){
   const maxStep=.22*current.row.scale+.025;
   const next=choices.find(c=>c.row.asset.id===current.row.asset.id&&Math.abs(c.height-actor.y)<=maxStep+dist*MapGen.MAX_GRADE&&!walkBlocked(c.row,c.p,c.height));
   if(next)return{height:next.height};
   const p=local(current.row.placement,to);
   if(current.kind==='stairs'&&p.z>=current.row.data.stairs.maxZ-.01&&Math.abs(actor.y-ground)<=maxStep&&groundWalkable(lesson,world,to.x,to.z))return{height:ground};
   return null; // Stay on the deck/flight; no falling through a railing or side.
  }
  if(Number.isFinite(actor.y)&&actor.y>MapGen.heightAt(world,actor.x,actor.z)+.30)return null;
  for(const c of choices){const p=local(c.row.placement,actor),maxStep=.22*c.row.scale+.025;
   if(c.kind==='stairs'&&p.z>=c.row.data.stairs.maxZ-.01&&c.height-ground<=maxStep&&!walkBlocked(c.row,c.p,c.height))return{height:c.height};
  }
  // Ground actors remain under a raised deck. Solid stair volumes cannot be
  // entered from below or used to jump sideways onto the middle of a flight.
  if(choices.some(c=>c.kind==='stairs'&&c.height-ground>.025))return null;
  if(!groundWalkable(lesson,world,to.x,to.z))return null;
  return dist<1e-8||Math.abs(ground-MapGen.heightAt(world,actor.x,actor.z))<=dist*MapGen.MAX_GRADE+.002?{height:ground}:null;
 }
 function moveActor(lesson,world,actor,to){const result=movement(lesson,world,actor,to);if(!result)return doorAssist(lesson,world,actor,to);actor.x=to.x;actor.z=to.z;actor.y=result.height;return true;}
 // a step toward a wall between rooms right beside its door (within 1): the student slides toward the door's middle
 // instead of stopping at the corner, as one does walking through a doorway with the keys
 function doorAssist(lesson,world,actor,to){
  if((actor.spaceId||'outdoor')==='outdoor'||to.x!==actor.x||to.z===actor.z)return false;
  const entry=bySpace(lesson,actor.spaceId),p=entry&&floorProfile(entry,actor.floorId),step=Math.abs(to.z-actor.z);
  const door=(p?.innerDoors||[]).find(d=>Math.abs(d.x-actor.x)>.01&&Math.abs(d.x-actor.x)<1&&Math.abs(d.z-actor.z)<1.2&&Math.sign(d.z-actor.z)===Math.sign(to.z-actor.z));
  if(!door)return false;const x=actor.x+Math.sign(door.x-actor.x)*Math.min(step,Math.abs(door.x-actor.x));
  const result=movement(lesson,world,actor,{x,z:actor.z});if(!result)return false;actor.x=x;actor.y=result.height;return true;
 }
 function surfaceHeight(lesson,world,actor){return currentSupport(walkRows(lesson,world),actor)?.height??MapGen.heightAt(world,actor.x,actor.z);}
 function nearWalkSurface(lesson,world,actor,to=actor){return walkRows(lesson,world).some(row=>[actor,to].some(point=>{const p=local(row.placement,point);return['deck','stairs','approach'].some(k=>inRect(p,row.data[k]));}));}
 function walkLocation(lesson,world,actor){const current=currentSupport(walkRows(lesson,world),actor);return current?current.row.data.name.replace('계단·마루',current.kind==='deck'?'마루':'계단'):null;}
 function walkFocus(lesson,world,actor){const current=actor&&currentSupport(walkRows(lesson,world),actor);return current&&actor.y>current.row.base+.8*current.row.scale?current.row.asset.id:null;}
 function walkEntryFor(lesson,world,instanceId){const row=walkRows(lesson,world).find(r=>r.asset.id===instanceId);if(!row)return null;const q=transform(row.placement,{x:(row.data.stairs.minX+row.data.stairs.maxX)/2,z:row.data.stairs.maxZ+.8});if(!groundWalkable(lesson,world,q.x,q.z))fail('INTERIOR_ACCESS_BLOCKED');return{x:q.x,y:MapGen.heightAt(world,q.x,q.z),z:q.z};}
 function hasWalkSurfaces(lesson){return lesson.assets.some(a=>Boolean(Assets.get(a.assetId)?.walkSurface));}
 function outdoorWalkable(lesson,world,x,z){
  return groundWalkable(lesson,world,x,z);
 }
 function canMove(lesson,world,actor,to){
  return Boolean(movement(lesson,world,actor,to));
 }
 function checkFootprint(lesson,world,asset,spec){
  for(let ix=0;ix<=4;ix++)for(let iz=0;iz<=4;iz++){const q=transform(asset,{x:spec.collision.width*(ix/4-.5),z:spec.collision.depth*(iz/4-.5)});
   if(!MapGen.onLand(world,q.x,q.z)||MapGen.inWater(world,q.x,q.z)||MapGen.walkable(world,q.x,q.z,lesson.closures)||obstacle(lesson,q.x,q.z,asset.id))fail('INTERIOR_ACCESS_BLOCKED');}
 }
 function normalize(lesson,value,version,world){
  if(version!==1&&version!==2)fail('INTERIORS_VERSION_INVALID');
  if(lesson.schema!==2||!value||!Array.isArray(value.bindings)||value.bindings.length>MAX_BINDINGS)fail('INTERIORS_INVALID');
  const result={bindings:[]},seen=new Set();let layouts=0,people=0;
  for(const b of value.bindings){
   // (version 2: no profile id, the room is made from the building)
   if(!b||typeof b.instanceId!=='string'||seen.has(b.instanceId)||(version===1?!PROFILES[b.profileId]:b.profileId!==undefined)||!Array.isArray(b.approach)||b.approach.length<2||b.approach.length>8)fail('INTERIORS_INVALID');
   const asset=lesson.assets.find(a=>a.id===b.instanceId),p=version===1&&PROFILES[b.profileId];
   const spec=asset&&Assets.get(asset.assetId);if(version===1?!compatible(spec,p):!interiorType(spec))fail('INTERIOR_ASSET_MISMATCH');
   const layout=version===2?normalizeLayout(b.layout,spec):undefined;layouts+=Object.values(b.plan?.levels||{}).filter(l=>l?.layout).length;if(layout&&++layouts>MAX_LAYOUTS||layouts>MAX_LAYOUTS)fail('INTERIOR_LAYOUT_LIMIT');
   people+=(layout?.added||[]).filter(a=>a.talk).length;if(people>MAX_PEOPLE)fail('INTERIOR_PEOPLE_LIMIT');if(version===1&&(b.layout!==undefined||b.plan!==undefined))fail('INTERIORS_INVALID');
   const plan=version===2?normalizePlan(b.plan,spec):undefined;
   // (the teacher's pieces on every floor: ids of their own across floors, and people counted for the lesson)
   const floorLayouts=Object.values(plan?.levels||{}).map(l=>l.layout).filter(Boolean),allAdded=[...(layout?.added||[]),...floorLayouts.flatMap(l=>l.added||[])];
   if(new Set(allAdded.map(a=>a.id)).size!==allAdded.length)fail('INTERIOR_LAYOUT_INVALID');
   people+=floorLayouts.flatMap(l=>l.added||[]).filter(a=>a.talk).length;if(people>MAX_PEOPLE)fail('INTERIOR_PEOPLE_LIMIT');
   const binding={instanceId:b.instanceId,...(version===1?{profileId:b.profileId}:{}),...(b.entrance!==undefined?{entrance:normalizeEntrance(spec,b.entrance)}:{}),...(plan?{plan}:{}),...(layout?{layout}:{})};
   const approach=b.approach.map(a=>{if(!a||!Number.isFinite(a.x)||!Number.isFinite(a.z))fail('INTERIOR_ACCESS_INVALID');return{x:round(a.x),z:round(a.z)};});
   const candidate={...lesson,interiorsVersion:version,interiors:{bindings:[{...binding,approach}]}},entry=resolve(candidate,b.instanceId),start=approach[0],end=approach.at(-1);
   if(!MapGen.walkable(world,start.x,start.z,lesson.closures)||!MapGen.path(world,{x:0,z:0},start,lesson.closures)||Math.hypot(end.x-entry.outside.x,end.z-entry.outside.z)>.05)fail('INTERIOR_ACCESS_INVALID');
   if(version===2)for(const level of entry.levels){const floor=entry.floor(level);if(floor.blocked)fail(floor.blocked);} // (the teacher's changes to the rooms, on every floor)
   // Entry-enabled footprints use the same Y rotation as the renderer; legacy placements are not rewritten.
   checkFootprint(lesson,world,asset,spec);
   let length=0;
   for(let i=1;i<approach.length;i++){
    const a=approach[i-1],c=approach[i],dist=Math.hypot(c.x-a.x,c.z-a.z);length+=dist;
    if(dist<.05||length>36)fail('INTERIOR_ACCESS_INVALID');
    for(let n=0,steps=Math.ceil(dist/.2);n<=steps;n++){
     const t=n/steps,x=a.x+(c.x-a.x)*t,z=a.z+(c.z-a.z)*t;
     // Check the entire access corridor, not only its centre line.
     for(const side of [-1,0,1]){const xx=x+(c.z-a.z)/dist*ACCESS_WIDTH/2*side,zz=z-(c.x-a.x)/dist*ACCESS_WIDTH/2*side;if(!MapGen.onLand(world,xx,zz)||MapGen.inWater(world,xx,zz)||MapGen.closureCollision(xx,zz,lesson.closures)||obstacle(lesson,xx,zz))fail('INTERIOR_ACCESS_BLOCKED');}
     if(n){const pt=(n-1)/steps,prev={x:a.x+(c.x-a.x)*pt,z:a.z+(c.z-a.z)*pt};if(Math.abs(MapGen.heightAt(world,x,z)-MapGen.heightAt(world,prev.x,prev.z))>dist/steps*MapGen.MAX_GRADE+.002)fail('INTERIOR_ACCESS_BLOCKED');}
    }
   }
   seen.add(b.instanceId);result.bindings.push({...binding,approach});
  }
  return result;
 }
 // A profile id asks for a version 1 room (the pilot map); without one, the lesson's version decides (versionFor).
 function connect(lesson,world,instanceId,profileId,entranceOverride){
  if(profileId&&lesson.interiorsVersion===2)fail('INTERIORS_INVALID'); // (a shared room in a lesson of made rooms)
  const version=profileId?1:versionFor(lesson),asset=lesson.assets.find(a=>a.id===instanceId),spec=asset&&Assets.get(asset.assetId),p=version===1?(profileId?PROFILES[profileId]:profileForAsset(spec)):null;
  if(version===1?!compatible(spec,p):!interiorType(spec))fail('INTERIOR_ASSET_MISMATCH');
  const previous=bindingList(lesson).find(b=>b.instanceId===instanceId),rawEntrance=entranceOverride===undefined?previous?.entrance:entranceOverride;
  const binding={instanceId,...(version===1?{profileId:p.id}:{}),...(rawEntrance?{entrance:normalizeEntrance(spec,rawEntrance)}:{}),...(version===2&&previous?.plan?{plan:previous.plan}:version===2&&!previous&&(splitsByDefault(spec,asset,rawEntrance)||floorsByDefault(spec,asset)>1)?{plan:{version:1,rooms:splitsByDefault(spec,asset,rawEntrance)?'auto':'single',...(floorsByDefault(spec,asset)>1?{floors:floorsByDefault(spec,asset)}:{})}}:{}),...(version===2&&previous?.layout?{layout:previous.layout}:{})};
  const bindings=bindingList(lesson).filter(b=>b.instanceId!==instanceId),draft={...lesson,interiorsVersion:version,interiors:{bindings:[...bindings,{...binding,approach:[]}]}},entry=resolve(draft,instanceId);
  if(!entry)fail('INTERIOR_ASSET_MISMATCH');
  if(entry.profile.blocked)fail(entry.profile.blocked); // (the room itself, whatever the path)
  checkFootprint(lesson,world,asset,spec);
  const candidates=[],seen=new Set();
  const add=(x,z)=>{const a={x:round(x),z:round(z)},d=Math.hypot(a.x-entry.outside.x,a.z-entry.outside.z),key=a.x+','+a.z;
   if(!seen.has(key)&&d>.05&&d<30&&MapGen.walkable(world,a.x,a.z,lesson.closures)){seen.add(key);candidates.push({a,d});}};
  // Project onto existing road polylines instead of scanning thousands of grid points.
  for(const edge of world.segments||[]){const points=edge.points?.length>1?edge.points:[edge.a,edge.b];
   for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z,length2=dx*dx+dz*dz;if(length2<1e-8)continue;
    const t=Math.max(0,Math.min(1,((entry.outside.x-a.x)*dx+(entry.outside.z-a.z)*dz)/length2));
    for(const s of [t,0,.25,.5,.75,1])add(a.x+dx*s,a.z+dz*s);}}
  candidates.sort((a,b)=>a.d-b.d||a.a.x-b.a.x||a.a.z-b.a.z);
  const lead={x:round(entry.outside.x+entry.outward.x*2),z:round(entry.outside.z+entry.outward.z*2)};
  for(const {a}of candidates.slice(0,96)){
   const paths=[[a,entry.outside],[a,{x:a.x,z:entry.outside.z},entry.outside],[a,{x:entry.outside.x,z:a.z},entry.outside],
    [a,{x:a.x,z:lead.z},lead,entry.outside],[a,{x:lead.x,z:a.z},lead,entry.outside]];
   for(const path of paths){const approach=path.filter((point,index)=>!index||Math.hypot(point.x-path[index-1].x,point.z-path[index-1].z)>.05);
    if(approach.length<2)continue;
    try{const checked=normalize(lesson,{bindings:[{...binding,approach}]},version,world);return{bindings:[...bindings,...checked.bindings]};}
    catch(error){if(!error.message.startsWith('INTERIOR'))throw error;}}
  }
  fail('INTERIOR_ACCESS_BLOCKED');
 }
 function connectAll(lesson,world,{instanceIds=null}={}){
  const ids=instanceIds&&new Set(instanceIds),version=versionFor(lesson),result={interiors:clone(lesson.interiors||{bindings:[]}),version,connected:[],existing:[],failed:[]};
  for(const asset of lesson.assets){if(ids&&!ids.has(asset.id))continue;const spec=Assets.get(asset.assetId),p=profileForAsset(spec);if(!p)continue;
   if(result.interiors.bindings.some(b=>b.instanceId===asset.id)){result.existing.push(asset.id);continue;}
   try{if(result.interiors.bindings.length>=MAX_BINDINGS)fail('INTERIORS_INVALID');result.interiors=connect({...lesson,interiorsVersion:version,interiors:result.interiors},world,asset.id,version===1?p.id:null);result.connected.push(asset.id);}
   catch(error){if(!error.message.startsWith('INTERIOR'))throw error;result.failed.push({instanceId:asset.id,name:spec.name,code:error.message});}}
  return result;
 }
 function nearest(lesson,actor){if((actor.spaceId||'outdoor')!=='outdoor')return null;return bindingList(lesson).map(b=>resolve(lesson,b.instanceId)).filter(Boolean).filter(r=>Math.hypot(actor.x-r.outside.x,actor.z-r.outside.z)<=1.15).sort((a,b)=>Math.hypot(actor.x-a.outside.x,actor.z-a.outside.z)-Math.hypot(actor.x-b.outside.x,actor.z-b.outside.z))[0]||null;}
 function spawn(p,index=0){const list=[];for(let z=p.depth/2-.65;z>-p.depth/2+.5;z-=.78)for(let x=-p.width/2+.6;x<p.width/2-.5;x+=.78)if(interiorWalkable(p,x,z))list.push({x:round(x),y:0,z:round(z)});list.sort((a,b)=>Math.hypot(a.x-p.spawn.x,a.z-p.spawn.z)-Math.hypot(b.x-p.spawn.x,b.z-p.spawn.z));return list[index%list.length]||clone(p.spawn);}
 function safeOutside(lesson,world,entry){
  for(const point of [entry.outside,...entry.binding.approach.slice().reverse(),{x:0,z:0}])if(outdoorWalkable(lesson,world,point.x,point.z))return{x:point.x,y:MapGen.heightAt(world,point.x,point.z),z:point.z};
  fail('INTERIOR_EXIT_BLOCKED');
 }
 function pilot(base,validate){
  const lesson=clone(base);lesson.title='건물 출입 체험 지도';lesson.map={...MapGen.defaults(),shape:'rectangle',relief:'flat',elevation:0,terrain:'standard'};lesson.assets=[];lesson.features=[];lesson.interiorsVersion=1;lesson.interiors={bindings:[]};
  const world=MapGen.generate(lesson.seed,lesson.map,{anchors:MapGen.anchorsFor(lesson)});
  const choices=[['pilot-library',0,1],['pilot-home',45,.8],['pilot-courtyard',0,1]];
  const spots=[];for(let z=-42;z<=42;z+=12)for(let x=-42;x<=42;x+=12)if(Math.hypot(x,z)>=14)spots.push({x,z});spots.sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z)||a.z-b.z||a.x-b.x);
  for(const [id,rotation,scale]of choices){let placed=false;
   for(const {x,z}of spots){if(placed)break;
    const a={id:'entry-'+id,assetId:PROFILES[id].assetId,type:'building',x,z,rotation,scale};
    try{const next={...lesson,assets:[...lesson.assets,a]};const checked=validate(next);checked.interiorsVersion=1;checked.interiors=connect(checked,MapGen.generate(checked.seed,checked.map,{anchors:MapGen.anchorsFor(checked)}),a.id,id);validate(checked);Object.assign(lesson,checked);placed=true;}catch{}
   }
   if(!placed)fail('INTERIOR_PILOT_PLACEMENT');
  }
  return validate(lesson);
 }
 return Object.freeze({VERSION,GEN_VERSION,ADD_PIECES,DRESS_MODELS,DRESS_RULES,DRESS_IDS,dressOf,floorsByDefault,placeReach,layoutOf,levelsOf,floorIdOf,levelOf,levelName,levelOfPlace,floorProfile,ROOM_USES,ROOM_NAMES,roomAt,roomName,insideName,splitsByDefault,MAX_NODES,isPerson,adopt,REACH,MAX_OBJECTS,doorEntrance,objectIn,objectDistance,nearObject,checkSteps,versionFor,placePoint,roomReach,checkPlaces,generatedProfile,interiorType,RADIUS,ACCESS_WIDTH,MAX_BINDINGS,PROFILES,profileForAsset,entranceFor,transform,local,bindingList,resolve,bySpace,interiorWalkable,outdoorWalkable,canMove,moveActor,surfaceHeight,nearWalkSurface,walkLocation,walkFocus,walkEntryFor,hasWalkSurfaces,normalize,connect,connectAll,nearest,spawn,safeOutside,pilot});
});

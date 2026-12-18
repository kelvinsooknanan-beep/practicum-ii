// Room coordinates are in metres. The kit sits at (0,0) along the north and east walls.
window.KitRoom=function(T,host,api){
'use strict';
const pi=Math.PI,H=pi/2,side=-H,V=T.Vector3;
const renderer=new T.WebGLRenderer({canvas:host.querySelector('canvas'),antialias:true,alpha:false,powerPreference:'low-power'});
renderer.outputColorSpace=T.SRGBColorSpace;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.026,24);
scene.background=new T.Color(0xe6ded0);
const screen=renderer.domElement,materials=new Set(),maps=new Set(),geos=new Set(),build=new Map(),images=new Map();
let live=true,dirty=true,seed=217;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function surf(w,h,draw,repeat){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d');draw(g,w,h);
 const t=new T.CanvasTexture(c);maps.add(t);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 if(repeat){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...repeat)}
 return t
}
function photo(src,w=512,h=320,paint){
 const id=src+':'+w;if(images.has(id)&&!paint)return images.get(id);
 const t=surf(w,h,(g)=>{g.fillStyle='#ece8da';g.fillRect(0,0,w,h)});
 const im=new Image();im.onload=()=>{if(!live)return;const g=t.image.getContext('2d');if(paint)paint(g,im);else g.drawImage(im,0,0,w,h);t.needsUpdate=true;dirty=true};
 im.src=window.KitPrints?.[src]||src;if(!paint)images.set(id,t);return t
}
const fill=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
function text(g,s,x,y,size,color='#1a1930',weight=600,align='left',max=2000){
 g.font=weight+' '+size+'px Arial, sans-serif';g.textAlign=align;g.fillStyle=color;g.fillText(s,x,y,max)
}
function label(s,fg='#21212b',bg='#fbfaf2',w=328,h=90){
 return surf(w,h,g=>{fill(g,bg,0,0,w,h);text(g,s,w/2,h*.62,Math.min(h*.5,33),fg,700,'center',w*.9)})
}
function noise(g,w,h,intensity){
 const a=g.getImageData(0,0,w,h),d=a.data;
 for(let i=0;i<d.length;i+=4){let v=(rand()-.5)*intensity;d[i]+=v;d[i+1]+=v;d[i+2]+=v}g.putImageData(a,0,0)
}
// Merge static components into shared draw calls. The ambient and window light is baked per vertex.
const cube=new T.BoxGeometry(),quad=new T.PlaneGeometry(),shapes=new Map(),colors=new Map();
function tint(c){if(!colors.has(c))colors.set(c,new T.Color(c));return colors.get(c)}
function emit(geom,x,y,z,w,h,d,c,yaw=0,rx=0,rz=0,gain=1){
 const tex=c?.isTexture,ink=tex?tint(0xffffff):tint(c),key=tex?c:0;
 if(!build.has(key))build.set(key,{p:[],c:[],u:[],f:[]});
 const b=build.get(key),start=b.p.length/3,{position:p,normal:n,uv}=geom.attributes;
 const rot=new T.Quaternion().setFromEuler(new T.Euler(rx,yaw,rz,'YXZ')),v=new V(),norm=new V();
 for(let i=0;i<p.count;i++){
  v.set(p.getX(i)*w,p.getY(i)*h,p.getZ(i)*d).applyQuaternion(rot);v.x+=x;v.y+=y;v.z+=z;
  norm.fromBufferAttribute(n,i).applyQuaternion(rot);
  const light=gain*(.79+.22*norm.y-.115*norm.z-.032*norm.x)*(.91+.08*Math.min(1,v.y*2.1)+.053*Math.sin(v.z*2.2-v.x*.84));
  b.p.push(v.x,v.y,v.z);b.c.push(ink.r*light,ink.g*light,ink.b*light);if(tex)b.u.push(uv.getX(i),uv.getY(i))
 }
 if(geom.index)for(const i of geom.index.array)b.f.push(start+i);else for(let i=0;i<p.count;i++)b.f.push(start+i)
}
function commit(){
 for(const [t,b] of build){
  const g=new T.BufferGeometry();geos.add(g);
  g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));g.setIndex(b.f);
  if(t)g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));
  const opt={vertexColors:true};if(t)opt.map=t;if(t?.userData?.alpha){opt.transparent=true;opt.depthWrite=false;opt.alphaTest=.003}
  const mat=new T.MeshBasicMaterial(opt);materials.add(mat);scene.add(new T.Mesh(g,mat))
 }
 build.clear();shapes.forEach(g=>g.dispose());cube.dispose();quad.dispose()
}
const block=(...a)=>emit(cube,...a);
const pane=(x,y,z,w,h,t,a=0,rx=0,gain=1)=>emit(quad,x,y,z,w,h,1,t,a,rx,0,gain);
const flat=(x,y,z,w,d,t,a=0)=>pane(x,y,z,w,d,t,a,-H);
function tube(x,y,z,r,len,c,rx=0,rz=0,N=14){
 if(!shapes.has(N))shapes.set(N,new T.CylinderGeometry(1,1,1,N));
 emit(shapes.get(N),x,y,z,r,len,r,c,0,rx,rz)
}
function line(pts,r,c,round=false){
 const v=pts.map(p=>new V(...p)),path=round?new T.CatmullRomCurve3(v):new T.CurvePath();
 if(!round)for(let j=1;j<v.length;j++)path.add(new T.LineCurve3(v[j-1],v[j]));
 const g=new T.TubeGeometry(path,(v.length-1)*(round?5:1),r,7,false);emit(g,0,0,0,1,1,1,c);g.dispose()
}
function hoop(x,y,z,r,t,c,a=0,rx=0){
 const g=new T.TorusGeometry(r,t,6,56);emit(g,x,y,z,1,1,1,c,a,rx);g.dispose()
}
function oval(x,y,z,w,h,d,c,a=0){
 if(!shapes.has('oval'))shapes.set('oval',new T.SphereGeometry(.5,17,11));emit(shapes.get('oval'),x,y,z,w,h,d,c,a)
}
const shade=surf(128,128,g=>{const v=g.createRadialGradient(64,64,1,64,64,64);v.addColorStop(0,'#1b0e09a0');v.addColorStop(.56,'#200e084f');v.addColorStop(1,'#130c0600');fill(g,v,0,0,128,128)});shade.userData.alpha=true;
const shadow=(x,z,w,d,y=.003)=>flat(x,y,z,w,d,shade);
const wallPaint=surf(768,512,(g,w,h)=>{
 const v=g.createLinearGradient(0,0,0,h);for(const [a,c] of [[0,'#cac4b8'],[.12,'#fffefb'],[.57,'#fbfaf4'],[.925,'#e9e5d9'],[1,'#bbb2a4']])v.addColorStop(a,c);fill(g,v,0,0,w,h);
 for(const x of [0,w]){const b=g.createLinearGradient(x,0,x+(x?-93:93),0);b.addColorStop(0,'#46372947');b.addColorStop(1,'#453e3200');fill(g,b,0,0,w,h)}
 for(let i=0;i<90;i++)fill(g,'#58493224',rand()*w,rand()*h,rand()*1.6,.8);
 noise(g,w,h,8)
});
const terrazzo=surf(768,768,(g,w,h)=>{
 fill(g,'#d7ceba',0,0,w,h);
 for(let i=0;i<32000;i++){
  const x=rand()*w,y=rand()*h,r=rand()**4*2.9+.45;g.fillStyle=['#5749429c','#a48970b5','#fff9eaed','#766d66ae','#efedddc4'][i%5];g.beginPath();
  for(let j=0;j<5;j++){const a=1.257*j,s=r*(.6+rand()*.7);g.lineTo(x+Math.cos(a)*s,y+Math.sin(a)*s)}g.fill()
 }
 for(let i=0;i<768;i+=384){fill(g,'#5d564e96',i,0,1.8,h);fill(g,'#5d564e96',0,i,w,1.8)}
 noise(g,w,h,15)
},[6,6]);
const wood=surf(512,512,(g,w,h)=>{
 fill(g,'#b16b3f',0,0,w,h);for(let i=0;i<1700;i++){
 const y=rand()*h;g.strokeStyle=i%3?'#4c1a0c28':'#ffbc773b';g.lineWidth=rand()*1.7;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(143,y+rand()*12,337,y-rand()*13,w,y);g.stroke()
 }noise(g,w,h,9)
});
const mat=surf(1024,384,(g,w,h)=>{
 for(let j=0;j<6;j++)for(let i=0;i<16;i++){
 const k=['#382218','#b79964','#846f47','#251715','#cfb578','#3d2a21','#161517'][Math.floor(rand()*7)];fill(g,k,i*64,j*64,64,64);
 for(let o=0;o<64;o+=3)fill(g,'#190d0958',i*64,j*64+o,64,1.5)
 }
 for(let i=0;i<1024;i+=2)fill(g,'#fcce9020',i,0,.85,h);
 for(let i=0;i<2;i++)fill(g,'#512a23',0,i*(h-7),w,7);
 noise(g,w,h,34)
});
const W=7.8,D=7.8,Y=3.46;
flat(-W/2,0,D/2,W,D,terrazzo);pane(-W/2,Y,D/2,W,D,'#e7e5db',0,H);
const dark='#242127',trim='#48272a',ivory='#fcfbf5',steel='#424449',ink='#15151c';
for(const [x,z,rot] of [[-3.9,0,0],[0,3.9,-H],[-7.8,3.9,H],[-3.9,7.8,pi]]){
 pane(x,Y/2,z,W,Y,wallPaint,rot,0,rot===0?1.11:1.2);
 const at=(d)=>[x+d*Math.sin(rot),z+d*Math.cos(rot)];
 for(const [h,th,depth,c] of [[.085,.17,.035,trim],[.181,.021,.033,ivory],[3.426,.068,.063,ivory]]){let [a,b]=at(.018);block(a,h,b,W,th,depth,c,rot)}
}
const sky=surf(256,256,(g,w,h)=>{const grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#e7edfe');grad.addColorStop(1,'#fff4c8');fill(g,grad,0,0,w,h);
 for(let i=0;i<110;i++){g.fillStyle='#88ae742e';g.beginPath();g.arc(rand()*w,h*.49+rand()*h,rand()*18,0,7);g.fill()}});
function shutters(x,z,y,w,h,a,n){
 const off=(i,d)=>[x+Math.cos(a)*i+Math.sin(a)*d,z-Math.sin(a)*i+Math.cos(a)*d];
 pane(x,y,z,w,h,sky,a,0,1.49);
 for(let i=0;i<=n;i++){const [l,r]=off(-w/2+w*i/n,.045);block(l,y,r,.051,h,.097,ivory,a)}
 for(let j=-1;j<=1;j+=2){const [l,r]=off(0,.047);block(l,y+j*h/2,r,w+.05,.046,.12,ivory,a)}
 const count=Math.round(h/.112);
 for(let j=0;j<count;j++){const [l,r]=off(0,.027);block(l,y-h/2+(j+.5)*h/count,r,w,.018,.117,'#e1dfce',a,.52)}
}
shutters(-3.87,.005,2.99,7.62,.82,0,9);shutters(-7.792,3.89,2.18,7.43,2.27,H,9);
shutters(-4.4,7.792,2.26,5.7,1.54,pi,7);
for(let i=0;i<10;i++)for(let j=0;j<2;j++){
 const z=.55+i*.226,y=2.711+j*.344;
 pane(-.004,y,z,.142,.286,'#23252b',-H);
 for(const d of [-1,1]){block(-.023,y,z+d*.079,.05,.31,.024,ivory);block(-.023,y+d*.15,z,.177,.02,.05,ivory,-H)}
}
for(const z of [3.19,6.37])block(-.05,1.72,z,.108,3.44,.185,'#edece8');
for(const z of [1.84,4.05,6.67])for(const x of [-2,-5.76]){
 block(x,3.414,z,1.22,.067,.22,'#b4b4ad');for(const d of [-1,1])block(x,3.372,z+d*.056,1.174,.035,.034,'#ffffff',0,0,0,2.1)
}
block(-.034,1.096,6.962,.08,2.192,1.168,'#3a1e18');block(-.09,1.054,6.97,.042,2.108,1.035,'#784436');
block(-.119,1.575,6.94,.02,.622,.48,'#c4c5ae');tube(-.165,.987,6.61,.037,.092,'#ddc188',0,H);
block(-3.958,1.68,7.718,3.74,1.09,.1,'#3a4246');block(-3.958,1.683,7.657,3.653,1.015,.029,'#eeede3');
for(const x of [-6,-2.5,-1.32]){block(x,.326,.014,.15,.094,.033,'#ded8cb');for(const k of [-1,0,1])block(x+.033*k,.337,.033,.009,.021,.005,'#79766c')}
block(-1.44,.014,.525,2.88,.026,1.01,'#392425');flat(-1.44,.028,.525,2.88,1.01,mat);
block(-.541,.014,1.91,1.045,.026,1.74,'#3d2522');flat(-.544,.028,1.91,1.74,1.05,mat,H);


const objectives=api.plans;
const topics=['','Digital Citizenship','Online Dangers','Respecting Others’ Work Online','Rights and Responsibilities of Digital Citizens'];
function wrapped(g,words,x,y,w,h,sz,uppercase=true){
 let rows,lead;
 do{
  g.font='500 '+sz+'px Arial, sans-serif';rows=[''];lead=sz*1.15;
  for(const word of (uppercase?words.toUpperCase():words).split(' ')){
   let s=(rows.at(-1)+' '+word).trim();if(g.measureText(s).width>w)rows.push(word);else rows[rows.length-1]=s
  }
  sz--
 }while(rows.length*lead>h&&sz>13);
 rows.forEach((row,i)=>text(g,row,x,y+lead*(i+1),sz+1,'#25212e',500))
}
function board(n){
 return surf(1024,768,(g,w,h)=>{
 fill(g,'#fbf8fc',0,0,w,h);
 const grad=g.createLinearGradient(0,0,w,h);grad.addColorStop(0,'#321c71');grad.addColorStop(.66,'#874588');grad.addColorStop(1,'#342a6e');
 g.strokeStyle=grad;g.lineWidth=8;g.strokeRect(17,17,w-34,h-34);
 for(let k=0;k<6;k++){g.lineWidth=2;g.strokeStyle='#6644864a';g.beginPath();g.moveTo(w-22,39+k*18);g.lineTo(w-150+k*17,39+k*18);g.lineTo(w-200+k*17,85+k*18);g.lineTo(w-200+k*17,174);g.stroke()}
 text(g,'—  LESSON '+['','ONE','TWO','THREE','FOUR'][n],50,66,28);
 text(g,'SPECIFIC OBJECTIVES',46,127,56,'#1a1528',750,'left',735);
 text(g,topics[n].toUpperCase(),49,166,24);
 fill(g,'#786481',21,188,982,2);
 const obj=objectives[n].objectives,weights=obj.map(s=>Math.round(s.length/47)),h0=493/weights.reduce((a,b)=>a+b,0);
 let y=204;
 obj.forEach((s,i)=>{let space=h0*weights[i];text(g,(i+1)+'.',48,y+32,30,'#381c61');wrapped(g,s,103,y,858,space,31);y+=space+13});
 noise(g,w,h,7)
 })
}
const banner=surf(1024,768,(g,w,h)=>{
 fill(g,'#f9f8fd',0,0,w,h);g.strokeStyle='#683977';g.lineWidth=5;g.strokeRect(16,16,992,736);
 text(g,'MINISTRY OF EDUCATION',65,58,15);text(g,'CYRIL POTTER COLLEGE OF EDUCATION',64,86,24);
 text(g,'PRACTICUM II       /       INDIVIDUAL STUDY KIT DISPLAY',64,144,17,'#674b87');
 text(g,'Enhancing Digital Citizenship',60,204,52);
 text(g,'and Online Safety Awareness',60,259,52);
 text(g,'among Grade 7A Students at Skeldon High School',63,300,27);
 text(g,'through Interactive Teaching Materials',63,328,20,'#463c59',500);
 fill(g,'#8c8098',64,354,889,2);text(g,'Objectives of Study',64,391,24);
 const goals=api.goals;
 goals.forEach((s,i)=>wrapped(g,(i+1)+'.  '+s,64+i%2*457,406+Math.floor(i/2)*91,420,85,20,false));
 [['TEACHER CANDIDATE','Kelvin Sooknanan'],['SCHOOL','Skeldon High'],['LECTURER NAME','Honorable Mr. Mahendra Algu'],['SPECIALIZATION','Secondary TVET - Information Technology'],['SUBJECT','Digital Literacy']].forEach(([k,v],i)=>{
 const x=[65,350,610,65,610][i],y=i<3?637:700;text(g,k,x,y,13);text(g,v,x,y+24,19)
 })
});
pane(-.009,2.045,1.185,1.33,.99,banner,-H,0,1.23);
const signs=surf(512,236,(g,w,h)=>{
 fill(g,'#f5e7d1',0,0,w,h);
 ['CYRIL POTTER COLLEGE OF EDUCATION','ROSEHALL CENTRE','INDIVIDUAL STUDY','KIT DISPLAY','SECONDARY TVET','MAJOR • INFORMATION TECHNOLOGY'].forEach((s,i)=>text(g,s,256,[32,59,104,146,181,214][i],i===2||i===3?40:23,i===3?'#8c3430':'#102041',800,'center',480))
});
pane(-3.11,2.037,.009,.62,.30,signs,0,0,1.26);
for(let i=1;i<=4;i++){
 let u=[0,1.838,.646,-.608,-1.795][i];
 pane(i<3?-.008:u,1.104,i<3?u:.008,1.175,.865,board(i),i<3?-H:0,0,1.21)
}
const print=(id,p=1,w=264,h=340)=>photo('assets/print/'+id+'/'+p+'.webp',w,h);
const preview=id=>'assets/previews/'+id+'.webp';
const games=['cybertown','colour-wheel','hallway-dash','credit-detective','knock-knock-game','classquest-game'];
const titles=['CYBERTOWN 3D','SPIN THE WHEEL','HALLWAY DASH','CREDIT DETECTIVE','KNOCK KNOCK (DIGITAL GAME)','CLASSQUEST'];
const shots=games.map(s=>photo(preview(s),512,288));
[1.81,.914,.399,-.55,-1.802].forEach((u,i)=>{
 let t=photo(preview(games[i]),448,330,(g,im)=>{
  text(g,titles[i],20,48,23,'#231d31',700,'left',413);g.drawImage(im,20,77,254,152);
  wrapped(g,api.game(games[i]).desc,290,75,143,192,16,false);
  fill(g,'#aaa1a0',20,271,398,2);text(g,'LESSON '+[1,2,2,3,4][i]+'    /    DIGITAL LITERACY',21,304,15)
 });
 pane(u>0?-.008:u,.417,u>0?u:.008,.327,.24,t,u>0?-H:0,0,1.19)
});
// A second projection belongs to the spreadsheet exhibit. The central projection cycles through real lesson slides.
const roll=[print('slides-3',1,768,432),print('slides-2',5,768,432),print('slides-3',8,768,432),print('slides-4',3,768,432)];
function monitor(x,y,z,w,h,a,seq,gain){
 const geo=new T.PlaneGeometry(w,h),m=new T.MeshBasicMaterial({map:seq[0],color:new T.Color(gain,gain,gain)});
 geos.add(geo);materials.add(m);const o=new T.Mesh(geo,m);scene.add(o);o.position.set(x,y,z);o.rotation.y=a;
 return i=>{let t=seq[i%seq.length];if(m.map!==t){m.map=t;dirty=true}}
}
const projection=monitor(-.951,2.06,.014,1.709,.948,0,roll,1.1);
const glow=surf(256,256,(g,w,h)=>{const v=g.createRadialGradient(128,128,20,128,128,129);v.addColorStop(0,'#dde9ff68');v.addColorStop(1,'#bdeaff00');fill(g,v,0,0,w,h)});glow.userData.alpha=true;
pane(-.951,2.05,.011,2.81,1.39,glow);
const wash=surf(128,128,(g,w,h)=>fill(g,'#fafffc2e',0,0,w,h));wash.userData.alpha=true;
pane(-.951,2.06,.016,1.709,.948,wash,0,0,1.53);
const cards=['#edfa22','#e93792','#75df38','#ff9640'];
function folder(n,x,z,a){
 shadow(x,z,.428,.382,.029);
 block(x,.041,z,.236,.021,.311,'#d2cdc4',a);
 const t=surf(256,340,g=>{fill(g,'#faf9f6',0,0,256,340);g.strokeStyle='#837886';g.strokeRect(9,9,238,322);text(g,'LESSON '+n+' PLAN',128,175,20,'#191621',700,'center')});
 flat(x,.052,z,.229,.306,t,a);
 block(x-Math.cos(a)*.11,.054,z+Math.sin(a)*.11,.01,.005,.31,'#85868b',a)
}
function slip(x,z,s,a=0,y=.036,w=.18){flat(x,y,z,w,.053,label(s),a)}
function sheet(n,x,z,a){
 shadow(x,z,.315,.411,.029);block(x,.036,z,.224,.013,.283,'#eee8e3',a);flat(x,.043,z,.22,.28,print(n===4?'review-4':'handout-'+n),a);
 slip(x-.106*Math.cos(a),z+.106*Math.sin(a),'STUDENT HANDOUT',a+H,.047,.227)
}
folder(4,-2.664,.337,0);sheet(4,-2.34,.339,.024);folder(3,-1.305,.34,-.027);sheet(3,-.525,.269,-.04);folder(2,-.242,.47,-H);sheet(2,-.612,.56,-H);
folder(1,-.244,1.456,-H);sheet(1,-.569,1.469,-H);
block(-1.81,.039,.461,.682,.019,.683,'#efff2c');
const cardBack=surf(144,198,g=>{
 fill(g,'#142e57',0,0,144,198);g.strokeStyle='#4094b4';g.lineWidth=2;g.strokeRect(5,5,134,188);g.beginPath();g.arc(72,76,28,0,7);g.stroke();
 text(g,'?',72,89,35,'#77f6fd',700,'center');text(g,'TRUE',72,142,15,ivory,700,'center');text(g,'OR FALSE',72,161,15,ivory,700,'center')
});
for(let i=0;i<12;i++){
 const x=-1.81+(i%4-1.5)*.172,z=.461+(Math.floor(i/4)-1)*.244;
 block(x,.051,z,.139,.005,.174,ink);flat(x,.054,z,.139,.174,cardBack)
}
slip(-1.805,.924,'ACTIVITY');
const orange='#ff5934';
block(-.154,.205,.155,.191,.35,.172,orange);flat(-.154,.381,.155,.165,.15,'#3d241c');
for(const u of [-1,1])block(-.154+u*.092,.385,.155,.007,.02,.171,orange);
shadow(-.154,.16,.51,.5,.029);
for(let i=0;i<4;i++){
 const x=-1.055+(i%2)*.176,z=.223+Math.floor(i/2)*.192;
 block(x,.035,z,.124,.011,.159,ivory,.07*i-.135);
 const small=photo('assets/print/mystery-cards/'+(i%2+1)+'.webp',160,205,(g,im)=>g.drawImage(im,i%2*im.width/2,Math.floor(i/2)*im.height/2,im.width/2,im.height/2,0,0,160,205));
 flat(x,.0415,z,.12,.153,small,.07*i-.135)
}
for(let i=0;i<4;i++){
 const x=-.209-(i%2)*.29,z=.83+Math.floor(i/2)*.277;
 shadow(x,z,.24,.224,.029);
 tube(x,.061,z,.081,.061,cards[i],0,0,32);tube(x,.092,z,.088,.018,cards[i],0,0,36);hoop(x,.097,z,.086,.004,'#fff9eb',0,H);
 slip(x+.119,z,'CONTAINER '+(i+1),-H,.035,.177)
}
shadow(-.81,.91,.34,.46,.031);block(-.81,.079,.916,.138,.099,.23,'#232328');slip(-.805,.917,'SPEAKER',-H,.132,.221);
for(let i=0;i<11;i++)block(-.882,.08,.816+i*.02,.006,.063,.006,steel);
block(-.925,.042,.649,.093,.023,.163,'#385049',.19);tube(-.906,.057,.587,.012,.009,ink);slip(-1.004,.649,'PHONE',-H,.059);
block(-.418,.057,2.106,.835,.052,.675,'#7a191e');flat(-.419,.085,2.106,.661,.82,print('picture-board',1,641,898),-H);
const threePip=surf(128,128,g=>{fill(g,'#fffbe5',0,0,128,128);for(let i of [29,64,99]){g.fillStyle='#121319';g.beginPath();g.arc(i,i,10,0,7);g.fill()}});
const pip=surf(128,128,g=>{fill(g,'#fffbe5',0,0,128,128);for(let i of [32,96])for(let j of [26,64,102]){g.fillStyle='#14121a';g.beginPath();g.arc(i,j,9,0,7);g.fill()}});
for(let i=0;i<2;i++){
 const z=1.955+i*.289,x=-.926,a=i?-.21:.14;
 block(x,.079,z,.093,.095,.093,'#fff8d8',a);flat(x,.127,z,.09,.09,i?label('6','#174b2a','#fffbe6',78,76):pip,a-H);
 pane(x-.0474*Math.cos(a),.079,z+.0474*Math.sin(a),.09,.09,i?label('0','#8d3b26','#fef8df',78,76):threePip,a-H)
 shadow(x,z,.23,.208,.031)
}
slip(-.991,2.112,'ACTIVITY',-H);block(-.92,.046,2.55,.107,.028,.179,ink,.14);


// Furniture and electrical gear.
const solids=[];
function solid(x,z,w,d){solids.push([x-w/2,x+w/2,z-d/2,z+d/2])}
function desk(x,z,w,d,c,panel=false){
 solid(x,z,w,d);shadow(x+.08,z+.12,w*1.77,d*1.85);
 block(x,.776,z,w,.051,d,c);
 if(panel){
  for(const a of [-1,1])block(x+a*(w/2-.054),.376,z,.043,.752,d-.066,c);
  block(x,.461,z+.21,w-.11,.547,.028,c)
 }else{
  for(const a of [-1,1])for(const b of [-1,1]){
   const xx=x+a*(w/2-.06),zz=z+b*(d/2-.06);
   block(xx,.377,zz,.055,.754,.055,c);shadow(xx,zz,.28,.26)
  }
  for(const a of [-1,1])block(x+(w/2-.062)*a,.709,z,.03,.092,d-.12,c)
  block(x,.18,z,w-.11,.038,.043,c)
 }
}
desk(-1.073,3.009,1.204,.628,wood,true);
const keypad=surf(384,248,(g,w,h)=>{
 fill(g,'#343640',0,0,w,h);
 for(let i=0;i<14;i++)for(let j=0;j<6;j++){
  fill(g,'#10131a',10+i*26,14+j*23,24,21);fill(g,'#aeaead',15+i*26,19+j*23,6,2)
 }fill(g,'#535559',122,164,141,76);fill(g,'#2a2c34',124,166,137,72)
});
function laptop(x,y,z,a=0){
 const color=a?'#b7babe':'#20232a';block(x,y+.015,z,.353,.027,.237,color,a);
 flat(x,y+.029,z,.348,.231,keypad,a);
 block(x-.12*Math.sin(a),y+.139,z-.12*Math.cos(a),.352,.229,.014,color,a,-.09);
 pane(x-.111*Math.sin(a),y+.142,z-.111*Math.cos(a),.327,.197,shots[a?5:3],a,-.09,1.24)
}
laptop(-.743,.805,3.149);
function projector(x,y,z){
 block(x,y+.068,z,.333,.13,.264,'#eeece7');block(x,y+.131,z,.32,.015,.253,'#aaa9a6');
 for(let i=0;i<18;i++)block(x-.162,y+.066,z-.094+i*.011,.018,.068,.005,'#686970');
 for(let i=0;i<14;i++)block(x-.108+i*.014,y+.06,z+.134,.007,.055,.006,'#656266');
 tube(x+.077,y+.063,z-.14,.055,.039,steel,H);tube(x+.077,y+.063,z-.161,.044,.012,'#b0dafa',H);tube(x+.077,y+.063,z-.168,.028,.007,'#f3faff',H);
 flat(x,y+.14,z,.209,.056,label('PROJECTOR'))
}
block(-.999,.853,2.854,.277,.099,.222,'#98522d');projector(-.998,.902,2.857);
shadow(-.773,3.154,.594,.322,.805);shadow(-1.301,3.065,.199,.209,.804);shadow(-1.093,2.901,.61,.388,.804);
line([[-.577,.819,3.135],[-.51,.819,2.933],[-.832,.81,2.966],[-.86,.94,2.987]],.006,ink,true);
line([[-1.104,.953,2.996],[-1.236,.819,3.081],[-.986,.817,3.252],[-.924,.806,3.33],[-.84,.099,3.436],[-.355,.013,3.481],[-.29,.011,3.63]],.006,ink,true);
for(let j=0;j<4;j++)hoop(-1.327,.811+j*.005,3.061,.067,.008,'#e1d5b6',0,H);
for(const i of [-1,1]){
 hoop(-1.537+.023*i,.813,3.119,.021,.005,'#308ca4',0,H);
 line([[-1.537+i*.009,.815,3.105],[-1.545,.815,2.963]],.006,'#b6b1a3')
}
desk(-.375,4.042,.654,1.15,'#744830');block(-.375,.802,4.042,.664,.042,1.161,'#5d2b29');
block(-.176,1.111,4.036,.063,.495,.869,'#14131a');
const tv=monitor(-.211,1.112,4.036,.836,.464,-H,[shots[3],shots[5],shots[0],shots[2],shots[4],shots[1]],1.22);
for(let i of [-1,1])line([[-.167,.879,4.04+i*.31],[-.28,.83,4.04+i*.365]],.015,ink);
block(-.492,.844,3.796,.245,.036,.339,'#151320');slip(-.638,3.791,'LAPTOP',-H,.828);
const pink='#daa59c';shadow(-.477,4.323,.288,.395,.824);
oval(-.47,.872,4.323,.118,.074,.226,pink);
block(-.449,.906,4.323,.052,.012,.075,'#4e3f46');
for(const a of [-1,1]){
 oval(-.517,.868,4.323+.085*a,.163,.068,.064,pink,.32*a);
oval(-.463,.883,4.323+.078*a,.103,.058,.079,pink);
 tube(-.49,.911,4.323+.041*a,.016,.025,ink);
 for(let i=0;i<4;i++)tube(-.447+.012*Math.cos(i*H),.912,4.323+.073*a+.012*Math.sin(i*H),.005,.012,a>0?["#388a75","#be5252","#3099da","#bd6893"][i]:ink)
}
slip(-.648,4.317,'CONTROLLER',-H,.834,.222);
block(-.317,.029,3.553,.19,.048,.095,'#efebe7');block(-.367,.056,3.538,.036,.01,.02,'#ff5319');
line([[-.179,.969,3.614],[-.279,.849,3.474],[-.16,.284,3.387],[-.319,.053,3.55]],.006,ink,true);
line([[-.313,.024,3.562],[-.1,.015,3.227],[-.039,.451,3.125],[-.022,1.53,2.959],[-.064,1.765,2.721]],.008,'#eac652',true);
function chair(x,z,a,arm=true,tone='#34242a'){
 const s=Math.sin(a),c=Math.cos(a),pt=(u,v)=>[x+c*u+s*v,z+c*v-s*u];
 const part=(u,y,v,w,h,d,k)=>{const [l,r]=pt(u,v);block(l,y,r,w,h,d,k,a)};
 shadow(x,z,.98,.95);solid(x,z,.519,.55);part(0,.443,0,.439,.067,.431,tone);
 for(const i of [-1,1]){
  for(const j of [-1,1]){let [l,r]=pt(.19*i,.178*j);tube(l,.21,r,.014,.421,ink,0,0,8)}
  part(.19*i,.157,0,.022,.025,.37,ink);part(.19*i,.662,-.195,.021,.51,.022,ink)
 }
 part(0,.818,-.197,.453,.213,.046,tone);
 if(arm){part(.277,.675,.21,.34,.039,.465,'#5f3834');part(.195,.512,.169,.027,.329,.028,ink);part(.205,.591,.286,.023,.132,.026,ink)}
}
chair(-1.617,4.015,H,true,'#19191d');
for(let i=0;i<5;i++)for(let j=0;j<2;j++)chair(-1.84-i*.84,5.651+j*.943,pi+.09*Math.sin(i*3+j),true,i%3?'#28242b':'#793a3d');
for(let i=0;i<4;i++)chair(-6.59,1.79+i*.91,H+.08,false,i%2?'#26232a':'#713a3a');
let blade;
function wallFan(x,y,z,a){
 const pos=d=>[x+Math.sin(a)*d,y,z+Math.cos(a)*d];
 block(x,y-.229,z,.133,.304,.087,'#272729',a);
 line([[x,y-.28,z],pos(.202)],.036,ink);
 tube(...pos(.135),.074,.22,ink,0,H,26);
 const cage=surf(512,512,(g,w,h)=>{
  g.translate(256,256);g.strokeStyle='#201f20';
  for(let i=0;i<13;i++){g.beginPath();g.lineWidth=i===12?8:2;g.arc(0,0,58+i*16,0,7);g.stroke()}
  for(let i=0;i<117;i++){g.rotate(pi*2/117);g.lineWidth=i%9?2.2:5;g.beginPath();g.moveTo(41,0);g.lineTo(250,0);g.stroke()}
  g.beginPath();g.arc(0,0,66,0,7);g.fillStyle='#202025';g.fill()
 });cage.userData.alpha=true;
 const rot=surf(256,256,g=>{
  g.translate(128,128);g.fillStyle='#292832';for(let i=0;i<3;i++){g.rotate(2*pi/3);g.beginPath();g.ellipse(55,11,62,32,.5,0,7);g.fill()}
 });
 const geom=new T.PlaneGeometry(.491,.491),m=new T.MeshBasicMaterial({map:rot,transparent:true,side:T.DoubleSide,depthWrite:false});
 geos.add(geom);materials.add(m);
 const pivot=new T.Group();pivot.position.set(...pos(.258));pivot.rotation.y=a;scene.add(pivot);
 const b=new T.Mesh(geom,m);pivot.add(b);if(a===-H)blade=b;
 for(const d of [.212,.308]){pane(...pos(d),.532,.532,cage,a);hoop(...pos(d),.258,.009,ink,a)}
 hoop(...pos(.256),.264,.012,'#343538',a);
 line([[x,y-.347,z],[x-.014,y-.775,z+.021],[x-.012,y-.332,z+.039]],.003,ink,true);
 pane(...pos(.003),.902,.923,shade,a)
}
wallFan(-.093,1.731,2.79,-H);wallFan(-7.586,2.12,1.986,H);
// The adjacent exhibit is marked by a sunflower cloth, pink, green and orange charts and a second projector.
desk(-4.068,2.266,1.01,2.107,'#87653b');
const cloth=surf(384,384,(g,w,h)=>{
 fill(g,'#fff1c6',0,0,w,h);
 for(let j=0;j<5;j++)for(let i=0;i<5;i++){
  g.save();g.translate(i*76+34,j*76+34);g.rotate(rand()*3);
  for(let k=0;k<13;k++){g.rotate(2*pi/13);g.fillStyle=k%2?'#ffcf16':'#edac0b';g.beginPath();g.ellipse(20,0,12,5,0,0,7);g.fill()}
  g.fillStyle='#623916';g.beginPath();g.arc(0,0,14,0,7);g.fill();g.restore()
 }
},[1,1]);
flat(-4.068,.812,2.266,1.03,2.126,cloth);
for(let a of [-1,1]){
 for(let k=0;k<6;k++)pane(-4.068+a*.514,.636,1.38+k*.354,.355,.355,cloth,a*H);
 for(let k=0;k<3;k++)pane(-4.41+k*.342,.636,2.266+a*1.06,.344,.355,cloth,a<0?pi:0)
}
for(let i=0;i<8;i++){
 const x=-4.068+(i%2-.5)*.397,z=1.479+Math.floor(i/2)*.345;
 block(x,.824,z,.35,.024,.302,'#f9ecc8');slip(x,z,'LESSON '+(1+Math.floor(i/2)),0,.84)
}
block(-4.302,1.006,2.894,.424,.382,.406,'#ac8556');projector(-4.302,1.201,2.894);laptop(-3.793,.817,3.003,.11);
line([[-3.648,.827,3.053],[-3.519,.816,3.201],[-3.487,.031,3.384],[-3.727,.013,4.078],[-5.843,.012,4.418],[-6.355,.014,3.227]],.008,'#dd722f',true);
function diagram(col,rows=5){
 return surf(224,320,(g,w,h)=>{fill(g,col,0,0,w,h);for(let j=0;j<rows;j++){
 let y=16+(h-24)/rows*j;fill(g,'#fffef4',17,y,w-34,(h-39)/rows-6);for(let i=0;i<6;i++)fill(g,'#55555b',25,y+5+i*5,rand()*66+74,1.6)
 }})
}
block(-6.467,1.052,1.021,2.441,1.869,.053,'#a0a292');
solid(-6.467,1.021,2.44,.054);
['#fff3ef','#fe2281','#abfb22','#ff8420'].forEach((k,i)=>pane(-7.35+i*.591,1.51,1.057,.575,.861,diagram(k),0,0,1.3));
pane(-6.202,1.425,.012,.836,.927,diagram('#ff458e'));pane(-5.231,1.416,.012,.876,.852,diagram('#899c9c',8));
const excel=surf(682,210,(g,w,h)=>{
 fill(g,'#aadce4',0,0,w,h);text(g,'CYRIL POTTER COLLEGE OF EDUCATION',341,41,26,'#142e50',700,'center');
 text(g,'INFORMATION TECHNOLOGY',341,91,32,'#183d54',700,'center');
 text(g,'SPREADSHEET',341,159,49,'#166344',800,'center');fill(g,'#267b75',0,192,w,18)
});
pane(-5.796,2.227,.01,1.846,.551,excel);
pane(-4.161,1.563,.01,1.005,.563,diagram('#a2d778',6),0,0,1.42);
flat(-.517,.009,5.432,.976,1.366,'#478337');
for(const [i,c] of ['#a4d57a','#6599ca','#f6c3a3'].entries())pane(-.02,1.281,4.989+i*.465,.449,.634,diagram(c,4),-H);
for(let i=0;i<12;i++)tube(-.503+(i%4)*.112,.086,5.39+.132*Math.floor(i/4),.048,.151,i%2?'#f9b532':'#ba303c');
for(let j=0;j<3;j++)block(-.313+j*.017,.079+.174*j,5.989,.211,.166,.618-j*.178,'#c89d62');
for(const [x,z] of [[-3.12,5.96],[-1.118,5.146],[-5.39,3.964],[-2.838,1.317]])shadow(x,z,2.764,1.454);
commit();


// Standing points, approach heights and look-at points for the four mats and teaching stations.
const points={
 entry:[-2.948,3.181,1.56,-.95,.981,.745],
 1:[-1.57,2.044,.829,-.51,.058,2.01],
 2:[-1.5,1.25,.825,-.42,.07,1.014],
 3:[-1.327,1.664,.818,-.728,.09,.332],
 4:[-1.965,1.633,.804,-1.936,.052,.427],
 board1:[-1.431,1.849,1.301,0,1.113,1.838],
 board2:[-1.428,1.274,1.288,0,1.119,.656],
 board3:[-1.331,1.553,1.293,-.599,1.124,0],
 board4:[-1.799,1.427,1.293,-1.792,1.121,0],
 screen:[-1.506,2.408,1.526,-.938,1.995,0],
 banner:[-1.673,1.31,1.62,0,2.04,1.185],
 laptop:[-1.01,4.065,1.224,-.912,.93,3.103],
 tv:[-1.098,3.836,1.137,-.181,1.1,4.048],
 room:[-2.63,1.681,1.548,-3.389,1.34,5.911]
};
const clamp=(a,l,h)=>Math.min(h,Math.max(l,a)),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const inBounds=(x,z,pad=.173)=>x>=-W+pad&&x<=-pad&&z>=pad&&z<=D-pad&&!solids.some(([l,r,t,b])=>x>l-pad&&x<r+pad&&z>t-pad&&z<b+pad);
solid(-1.455,.535,2.91,1.07);solid(-.544,1.865,1.094,1.74);solid(-.516,5.469,1.03,1.335);
const safe=(x,z)=>inBounds(x,z)&&!(x>-.349&&z>2.46&&z<3.11);
// Find a collision-free route around desks and seats. Simplify the route before moving.
function clear(a,b){
 const n=Math.ceil(dist(a,b)*24);
 for(let i=1;i<=n;i++)if(!safe(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))return false;
 return true
}
function route(a,to){
 if(!safe(...to.slice(0,2)))return [];
 if(clear(a,to))return [to];
 let list=[{p:a,d:0}],keys=new Set(),finish=null;
 for(let i=0;i<4000&&list.length;i++){
  const v=list.shift();
  if(dist(v.p,to)<.31&&clear(v.p,to)){finish=v;break}
  for(const [dx,dz] of [[.105,0],[-.105,0],[0,.105],[0,-.105]]){
   const p=[v.p[0]+dx,v.p[1]+dz],id=Math.round(-p[0]*10)*100+Math.round(p[1]*10);
   if(keys.has(id)||!safe(...p))continue;keys.add(id);list.push({p,prev:v,d:v.d+1})
  }
 }
 if(!finish)return [];
 const path=[to];for(let u=finish;u;u=u.prev)path.unshift(u.p);
 const out=[];let at=0;while(at<path.length-1){let n=path.length-1;while(n>at+1&&!clear(path[at],path[n]))n--;out.push(path[n]);at=n}return out
}
function pose([x,z,y,tx,ty,tz]){return {x,y,z,yaw:Math.atan2(x-tx,z-tz),tilt:Math.atan2(ty-y,Math.hypot(tx-x,tz-z))}}
let eye=pose(points.entry),journey=null,width=0,height=0,keys=new Set(),joy=[0,0],wave=0,bob=0,zoom=1,scale=1,crouch=false;
let stand=eye.y,last=0,age=0,fan=true,flash=0,spin=0,hold=false,frame=0;
function stop(){journey=null;api.stop()}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function focus(k,instant=false){
 const p=points[k];if(!p)return;
 const next=pose(p),start=[eye.x,eye.z],path=route(start,p);
 if(!path.length){api.message('Move into the aisle for a clearer path.');return}
 const steps=[start,...path];let length=0;
 const meters=steps.map((v,i)=>i===0?0:(length+=dist(v,steps[i-1])));
 const yaw=wrap(next.yaw-eye.yaw);
 journey={k,next,steps,meters,length,from:{...eye},yaw,dt:0,dur:Math.max(.72,length/1.68+.47,Math.abs(yaw)/2.62)};
 keys.clear();joy=[0,0];zoom=1;crouch=next.y<1;stand=next.y;api.mode(crouch,false);
 if(instant||api.reduced()){eye=next;journey=null;api.arrive(k)}else api.begin(k);
 dirty=true
}
function travel(dt){
 const j=journey;j.dt+=dt;
 const u=Math.min(1,j.dt/j.dur),e=u*u*(3-2*u),s=e*j.length;
 let i=1;while(i<j.meters.length-1&&j.meters[i]<s)i++;
 const a=j.steps[i-1],b=j.steps[i],m=(s-j.meters[i-1])/(j.meters[i]-j.meters[i-1]||1);
 eye.x=a[0]+(b[0]-a[0])*m;eye.z=a[1]+(b[1]-a[1])*m;eye.y=j.from.y+(j.next.y-j.from.y)*e;
 eye.yaw=j.from.y+j.yaw*e;eye.tilt=j.from.tilt+(j.next.tilt-j.from.tilt)*e;
 if(u===1){eye=j.next;journey=null;api.arrive(j.k)}
 dirty=true
}
function look(dx,dy){
 if(journey)stop();eye.yaw=wrap(eye.yaw+dx);eye.tilt=clamp(eye.tilt+dy,-1.501,1.261);dirty=true
}
function move(dt){
 const get=(k)=>+keys.has(k);
 let f=get('w')-get('s')+get('arrowup')-get('arrowdown')-joy[1],r=get('d')-get('a')+joy[0];
 const a=get('arrowleft')-get('arrowright'),b=get('pageup')-get('pagedown');
 if(a||b)look(a*dt*1.5,b*dt);
 const len=Math.hypot(f,r);
 if(len>.05){
  const v=dt*(crouch?.83:1.36)/Math.max(1,len),sin=Math.sin(eye.yaw),cos=Math.cos(eye.yaw);
  const x=eye.x+(r*cos-f*sin)*v,z=eye.z-(f*cos+r*sin)*v;
  if(safe(x,eye.z))eye.x=x;
  if(safe(eye.x,z))eye.z=z;
  wave+=dt*10;dirty=true
 }
 const gap=stand-eye.y;
 if(Math.abs(gap)>.0005){eye.y+=gap*(1-Math.exp(-dt*7));dirty=true}
 const dy=(len>.05&&!api.reduced()?Math.sin(wave)*.012:0)-bob;
 if(Math.abs(dy)>.0003){bob+=dy*(1-Math.exp(-dt*14));dirty=true}
}
function resize(){
 width=host.clientWidth;height=host.clientHeight;if(width<1||height<1)return;
 const ratio=Math.min(devicePixelRatio||1,1.75,Math.sqrt(2000000/(width*height)));
 renderer.setPixelRatio(ratio);renderer.setSize(width,height,false);
 cam.aspect=width/height;dirty=true
}
const watch=new ResizeObserver(resize);watch.observe(host);resize();
let covered=0,foot=0;
function loop(t){
 if(!live)return;
 frame=requestAnimationFrame(loop);const dt=Math.min(.09,(t-last)/1000);
 if(!width||!height||document.hidden||api.busy()){last=t;return}
 if(!dirty&&!journey&&!keys.size&&!joy[0]&&!joy[1]&&t-last<55)return;
 last=t;age+=dt;
 const px=eye.x,pz=eye.z;
 if(journey)travel(dt);else move(dt);
 const delta=Math.hypot(eye.x-px,eye.z-pz);
 if(delta>0){
  covered+=delta;
  if(covered>.595){covered%=.595;api.step(++foot%2,crouch)}
 }
 const next=zoom-scale;if(Math.abs(next)>.0004){scale+=next*(1-Math.exp(-dt*13));dirty=true}
 if(fan&&!api.reduced()&&Math.abs(wrap(eye.yaw-Math.atan2(eye.x+.346,eye.z-2.79)))<1.4){
  spin-=dt*4.05;blade.rotation.z=spin;dirty=true
 }
 if(!api.reduced()){tv(Math.floor(age/6));projection(Math.floor(age/7))}
 if(!dirty)return;
 const fov=clamp(62+Math.max(0,1.17-cam.aspect)*42-Math.max(0,cam.aspect-1.8)*11,48,92);
 cam.fov=2*Math.atan(Math.tan(fov*pi/360)/scale)*180/pi;cam.updateProjectionMatrix();
 cam.position.set(eye.x,eye.y+bob,eye.z);cam.rotation.set(eye.tilt,eye.yaw,0,'YXZ');
 renderer.render(scene,cam);dirty=false;
 api.frame(eye,journey,cam)
}
frame=requestAnimationFrame(loop);


// Select the frontmost surface only, so the cards cannot be selected through the desks.
const ray=new T.Raycaster(),mouse=new T.Vector2(),targets=scene.children.filter(m=>m.isMesh&&!m.material.transparent);
function hit(nx,ny){
 mouse.set(nx,ny);ray.setFromCamera(mouse,cam);
 const rec=ray.intersectObjects(targets,false)[0];
 if(!rec)return null;
 const {x,y,z}=rec.point;
 if(z<.06&&x> -2.52){
  if(y>1.554&&y<2.56&&x> -1.92)return 'screen';
  if(y>.222&&y<1.554)return x< -1.204?'board4':'board3'
 }
 if(x>-.407&&z>2.48&&z<3.067&&y>1.302&&y<2.1)return 'fan';
 if(x>-.048&&z<2.476){
  if(y>1.547&&y<2.554)return 'banner';
  if(y>.2&&y<1.55)return z<1.24?'board2':'board1'
 }
 if(y<.41&&x> -2.93&&z<1.057){
  if(x< -1.455)return '4';if(x<-.729||z<.388)return '3';return '2'
 }
 if(y<.34&&x> -1.1&&z<2.78)return z<1.279?'2':'1';
 if(x> -1.711&&z>2.626&&z<3.392&&y>.234)return 'laptop';
 if(x>-.811&&z>3.435&&z<4.708&&y>.126)return 'tv';
 if(y<.016&&safe(x,z))return [x,z];
 return null
}
function click(nx,ny){
 const target=hit(nx,ny);
 if(!target){api.blank();return}
 if(target==='fan'){fan=!fan;api.message(fan?'Fan on':'Fan off');return}
 if(typeof target==='string'){focus(target);return}
 if(dist(target,[eye.x,eye.z])<.12)return;
 const [x,z]=target;
 points.floor=[x,z,stand,x-Math.sin(eye.yaw),stand+Math.tan(eye.tilt),z-Math.cos(eye.yaw)];
 focus('floor')
}
const callbacks=[];
function listen(el,name,fn){el.addEventListener(name,fn);callbacks.push(()=>el.removeEventListener(name,fn))}
let drag=null,controller=null;
const stick=host.querySelector('.kr-stick'),nub=stick.firstElementChild;
listen(screen,'pointerdown',e=>{
 if(e.button!==0||drag||api.blank())return;
 screen.setPointerCapture(e.pointerId);screen.focus({preventScroll:true});
 drag={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false};
});
listen(screen,'pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const x=e.clientX-drag.x,y=e.clientY-drag.y;
 if(!drag.moved&&Math.hypot(x,y)<4)return;
 drag.moved=true;drag.x=e.clientX;drag.y=e.clientY;
 const s=Math.min(.0061,2.95/height)/scale;
 look(-x*s,-y*s);api.turn()
});
listen(screen,'pointerup',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 let b=screen.getBoundingClientRect();
 if(!drag.moved)click((e.clientX-b.left)*2/b.width-1,1-2*(e.clientY-b.top)/b.height);
 drag=null
});
listen(screen,'lostpointercapture',()=>drag=null);
function joystick(e){
 const rect=stick.getBoundingClientRect(),x=e.clientX-rect.left-rect.width*.5,y=e.clientY-rect.top-rect.height*.5;
 const r=rect.width*.31,s=1/Math.max(r,Math.hypot(x,y));joy=[x*s,y*s];nub.style.transform='translate('+x*s*r+'px,'+y*s*r+'px)'
}
function neutral(){joy=[0,0];controller=null;nub.style.transform='';keys.clear();drag=null}
listen(stick,'pointerdown',e=>{if(controller!==null)return;controller=e.pointerId;stick.setPointerCapture(controller);stop();joystick(e)});
listen(stick,'pointermove',e=>{if(controller===e.pointerId)joystick(e)});
listen(stick,'lostpointercapture',()=>{joy=[0,0];nub.style.transform='';controller=null});
listen(window,'blur',neutral);listen(document,'visibilitychange',neutral);
const cmd=a=>{
 if(a==='stand'){stop();crouch=!crouch;stand=crouch?.79:1.551}
 if(a==='zoom')zoom=zoom>1?1:1.86;
 if(a==='action')click(0,0);
 api.mode(crouch,zoom>1);dirty=true
};
listen(window,'keydown',e=>{
 if(api.busy()||e.altKey||e.ctrlKey||e.metaKey||e.target.tagName==='SELECT'||e.target.tagName==='INPUT')return;
 const k=e.key.toLowerCase();
 if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','pageup','pagedown'].includes(k)){
  e.preventDefault();stop();keys.add(k);return
 }
 if(!e.repeat&&['c','z','e'].includes(k))cmd(({c:'stand',z:'zoom',e:'action'})[k])
});
listen(window,'keyup',e=>keys.delete(e.key.toLowerCase()));
listen(screen,'webglcontextlost',e=>{e.preventDefault();api.failure()});
function dispose(){
 if(!live)return;live=false;cancelAnimationFrame(frame);watch.disconnect();callbacks.forEach(f=>f());
 for(const bag of [maps,materials,geos])bag.forEach(s=>s.dispose());
 renderer.dispose();renderer.forceContextLoss()
}
return {focus,cmd,dispose,neutral}
};

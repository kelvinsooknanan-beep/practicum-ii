// KelloBot • local WebGL character. Right handed coordinates, boots at y=0, face +z.
(function(){
'use strict';
const pi=Math.PI,{sin,cos,sqrt,abs,min,max}=Math,cl=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
const unit=[1,0,0,0,1,0,0,0,1,0,0,0];
function mul(a,b){
 const o=[];
 for(let i=0;i<12;i+=3)for(let j=0;j<3;j++)
  o[i+j]=a[j]*b[i]+a[3+j]*b[i+1]+a[6+j]*b[i+2]+(i===9?a[9+j]:0);
 return o
}
function at(p,x=0,y=0,z=0,rx=0,ry=0,rz=0){
 let a=cos(rx),b=sin(rx),c=cos(ry),d=sin(ry),e=cos(rz),f=sin(rz);
 return mul(p,[e*c,f*c,-d,e*d*b-f*a,f*d*b+e*a,c*b,e*d*a+f*b,f*d*a-e*b,c*a,x,y,z])
}
const vert=`
attribute vec3 pos,normal;
uniform mat3 rot,pelvisRotation;
uniform vec3 pelvisOrigin;
uniform bool cloth,tailoredLeg,coatTail,neckSkin,bentArm;
uniform vec2 thighAngles;
uniform mat3 calfRotation,ankleRotation;
uniform vec3 calfOrigin,ankleOrigin;
uniform vec3 offset,sz;
uniform float zoom;
uniform mediump float mat;
varying vec3 n,v,localPoint;
void main(){
 localPoint=pos;
 vec3 dressed=pos;
 if(coatTail){
   float side=smoothstep(-.105,.105,pos.x);
   float q=clamp((sign(pos.z)*mix(thighAngles.x,thighAngles.y,side)-.06)/1.09,0.,1.16);
   float edge=smoothstep(0.,.325,1.181-pos.y)*smoothstep(0.,.118,abs(pos.z));
   dressed.y+=edge*q*q*.153;
   dressed.z+=edge*q*.166*sign(pos.z);
 }
 v=rot*(dressed*sz)+offset;
 n=normalize(rot*(normal/sz));
 if(cloth){
   float weight=smoothstep(1.047,1.387,pos.y);
   v=mix(pelvisRotation*(dressed*sz)+pelvisOrigin,v,weight);
   n=normalize(mix(pelvisRotation*(normal/sz),n,weight));
 }
 if(bentArm){
   // Loft the sleeve in the moving plane of the elbow. The bend axis
   // is shared by both links, so the fabric cannot twist around the seam.
   float u=smoothstep(-.539,-.257,pos.y);
   vec3 axis=mix(calfRotation[2],rot[2],u);
   v=mix(calfRotation*pos+calfOrigin,v,u)+(normalize(axis)-axis)*pos.z;
   n=normalize(mix(calfRotation*normal,n,u));
 }
 if(neckSkin){
   float w=max(smoothstep(-.537,-.252,pos.y),smoothstep(.167,.316,length(pos.xz)));
   v=mix(calfRotation*pos+calfOrigin,v,w);
   n=normalize(mix(calfRotation*normal,n,w));
 }
 if(tailoredLeg){
  float h=pos.y+1.253;
  float thighWeight=smoothstep(.455,.763,h);
  float calfWeight=smoothstep(.151,.361,h);
  vec3 shaft=calfRotation*pos+calfOrigin;
  vec3 cuff=ankleRotation*pos+ankleOrigin;
  vec3 front=mix(calfRotation[2],rot[2],thighWeight);
  v=mix(mix(cuff,shaft,calfWeight),v,thighWeight)+(normalize(front)-front)*pos.z;
  n=normalize(mix(mix(ankleRotation*normal,calfRotation*normal,calfWeight),n,thighWeight));
 }
 if(mat< -1.5){v.xy+=n.xy*(-mat-2.);v.z-=(mat< -2.008 ? .026+.17*smoothstep(.42,.54,pos.z):.012);}
 gl_Position=vec4(v.x*zoom,(v.y-1.67)*zoom,-v.z*.2,1.);
}`;
const frag=`
precision mediump float;
varying vec3 n,v,localPoint;
uniform vec3 tint;
uniform float mat;
void main(){
 vec3 N=normalize(n);
 float d=clamp(dot(N,normalize(vec3(-.46,.74,.72))),0.,1.);
 float right=clamp(dot(N,normalize(vec3(.61,.3,-.45))),0.,1.);
 float rim=pow(1.-max(N.z,0.),2.65);
 float soft=pow(max(dot(N,normalize(vec3(-.32,.50,1.))),0.),20.);
 float spec=pow(max(dot(N,normalize(vec3(-.34,.46,1.))),0.),89.);
 float strip=smoothstep(.79,.99,dot(N,normalize(vec3(.71,.5,.35))));
 vec3 a=vec3(.43,.48,.64)+vec3(.59,.57,.52)*d+.06*N.y;
 vec3 color=tint*a+vec3(.10,.31,.47)*rim+vec3(.36,.31,.68)*right*right;
 color+=vec3(.82,.9,1.)*(soft*.12+spec*.35+strip*.32)*mat;
 color+=vec3(.24,.14,.37)*max(0.,-N.y-.53);
 if(mat>1.5){
   color=tint*(.61+.34*N.y)+vec3(.04,.11,.25)*rim;
   color+=vec3(.16,.19,.33)*smoothstep(.14,.68,N.y);
   color+=vec3(.15,.17,.25)*smoothstep(.63,.68,N.y+.17*N.x)*(1.-smoothstep(.71,.84,N.y+.17*N.x));
   color+=vec3(.28,.24,.45)*strip*.38;
 }
 if(mat>2.5){
   // Warm diffuse light, inked shadow breaks and a cool reflected edge.
   float key=dot(N,normalize(vec3(-.50,.59,.81)));
   float warm=clamp(.36+.62*key,0.,1.);
   float light=smoothstep(.05,.16,key);
   float edgeLight=smoothstep(.24,.64,right);
   float ink=1.-smoothstep(.014,.17,N.z);
   color=tint*mix(vec3(.49,.49,.66),vec3(.96,.98,1.06),.31*warm+.69*light);
   if(mat<3.5){
     float k=dot(N,normalize(vec3(-.52,.41,.87)));
     float wrap=clamp(.48+.52*k,0.,1.);
     float sun=.57*smoothstep(.13,.24,k)+.43*wrap;
     if(mat>3.1){
       float portraitLight=(1.-smoothstep(.04,.17,abs(localPoint.x)))*smoothstep(.35,.46,localPoint.z);
       sun=mix(sun,.36+.65*wrap,portraitLight*.94);
     }
     color=tint*mix(vec3(.735,.53,.59),vec3(1.084,1.059,1.035),sun);
     color+=vec3(.047,.038,.027)*soft+vec3(.023,.021,.016)*spec;
     color+=vec3(.084,.087,.146)*edgeLight+vec3(.038,.031,.055)*rim;
     color=mix(color,vec3(.25,.115,.127),.41*ink);
     if(mat>3.1){
       float x=abs(localPoint.x),y=localPoint.y,z=localPoint.z;
       float hairShade=.237+.037*sin(x*16.+localPoint.x*4.);
       float shadow=smoothstep(hairShade-.05,hairShade+.006,y)*.35+.65*smoothstep(.19,.345,y);
       color*=1.-.174*shadow;
       float underNose=length(vec2(x*8.5,(y+.171)*22.));
       color*=1.-.068*(1.-smoothstep(.10,1.,underNose));
       float sockets=length(vec2((x-.211)*5.9,(y-.031)*7.));
       color*=1.-.080*(1.-smoothstep(.48,1.19,sockets))*smoothstep(.18,.39,z);
       float bounce=clamp(dot(N,normalize(vec3(.67,.12,.74))),0.,1.);
       color+=vec3(.042,.034,.030)*bounce*bounce;
       // Fade the beard into the skin at the temples. No floating face pieces.
       float side=smoothstep(.15,.43,x);
       float edge=-.455+.335*(.475-z)+.128*x*x+.084*(1.-smoothstep(.064,.17,z));
       float width=.008+.023*side;
       float fade=1.-smoothstep(edge-width,edge+width,y);
       float temple=(1.-smoothstep(.070,.16,z))*smoothstep(.32,.48,x)*(1.-smoothstep(-.288,-.125,y));
       float strands=.5+.5*sin(534.*(x+z)+14.*sin(y*32.))*cos(216.*y+425.*z);
       float radial=length(vec2(x,z));
       float beardMask=smoothstep(.202,.27,radial)*smoothstep(.007,.073,z+.19*(y+.313));
       float density=max(fade,temple*.75)*beardMask;
       float throat=(1.-smoothstep(-.38,-.239,y))*(1.-smoothstep(.194,.352,radial));
       float under=(1.-smoothstep(-.263,-.12,y))*(1.-smoothstep(.016,.115,z));
       float throatLight=.49+.175*dot(N,normalize(vec3(-.52,.21,.83)))+.11*(1.-smoothstep(-.524,-.32,y));
       float shade=max(throat,under);
       color=mix(color,tint*mix(vec3(.70,.456,.456),vec3(1.046,1.,.943),throatLight)+.034*rim,.985*shade);
       color*=1.-.096*shade;
       vec3 trim=vec3(.138,.113,.145)*(.74+.38*wrap+.19*strands)+vec3(.03,.045,.067)*rim;
       color=mix(color,trim,density*(.986-.182*side));
     }else{
       color*=1.-.35*smoothstep(1.94,2.21,localPoint.y);
     }
   } else if(mat<4.5){
     color+=vec3(.041,.053,.11)*edgeLight+vec3(.028,.04,.087)*rim;
     color+=vec3(.044,.052,.073)*smoothstep(.73,.81,key)*.63;
     color*=1.-ink*.58;
   } else if(mat<5.5){
     color=tint*(.73+.34*warm)+vec3(.039,.042,.066)*soft;
   } else if(mat<6.5){
     color+=vec3(.45,.54,.73)*(soft*.12+spec*.53+strip*.36)+rim*vec3(.124,.17,.226);
   } else if(mat<7.5){
     float x=localPoint.x,y=localPoint.y,z=localPoint.z;
     float strand=.022*sin(18.*x+14.*z)+.009*sin(40.*z-48.*x);
     float band=y-.381-.096*x+.118*z+strand;
     float satin=(1.-smoothstep(.026,.042,abs(band)))*smoothstep(.34,.77,key);
     float glint=smoothstep(.84,.91,dot(N,normalize(vec3(-.36,.63,.72))));
     color=tint*(.51+.31*warm+.27*light);
     color+=vec3(.075,.093,.138)*smoothstep(.58,.71,key)*(.33+.55*warm);
     color+=vec3(.104,.124,.183)*satin*(.29+.71*glint)+glint*vec3(.039,.051,.08);
     color+=vec3(.116,.185,.33)*edgeLight*(.5+.5*rim);
     color+=rim*vec3(.049,.058,.119);
     float fade=smoothstep(-.131,.329,y);
     color+=vec3(.014,.016,.024)*fade;
     color=mix(color,vec3(.026,.024,.067),ink*.54);
     color*=.875+.125*fade;
   } else {
     // Hand-painted iris layers pinned to the model, independent of camera rotation.
     vec2 P=(localPoint.xy-tint.xy)/vec2(.077,.089);
     float radius=length(P),y=localPoint.y;
     vec3 sclera=mix(vec3(1.,.963,.897),vec3(.673,.643,.752),smoothstep(.036,.076,y));
     vec3 iris=mix(vec3(.915,.509,.146),vec3(.147,.068,.105),smoothstep(-.88,.21,P.y));
     float ray=sin(24.*atan(P.y,P.x+.0001)+2.4*radius);
     iris+=vec3(.097,.076,.059)*ray*(1.-smoothstep(-.46,.30,P.y));
     iris=mix(iris,vec3(.085,.049,.103),smoothstep(.77,.91,radius));
     iris=mix(vec3(.047,.031,.078),iris,smoothstep(.48,.55,length(P-vec2(0.,.071))));
     iris+=vec3(.115,.123,.216)*smoothstep(.13,.52,P.y);
     color=mix(iris,sclera,smoothstep(.96,1.01,radius));
     color=mix(color,vec3(.50,.94,1.),1.-smoothstep(.074,.12,length(P-vec2(.45,-.38))));
     color=mix(color,vec3(1.),1.-smoothstep(.177,.244,length(P-vec2(-.32,.37))));
     color=mix(color,vec3(.99,.97,.86),1.-smoothstep(.069,.12,length(P-vec2(-.56,.081))));
   }
 }
 if(mat<0.)color=tint*(.97+.03*N.z)+vec3(.04,.08,.09)*soft;
 if(mat< -1.5)color=tint;
 gl_FragColor=vec4(color,1.);
}`;
function mesh(ex,ey,n,m){
 const points=[],idx=[];
 const pw=(a,b)=>Math.sign(a)*Math.pow(abs(a)<1e-7?0:abs(a),b);
 for(let j=0;j<=m;j++){
  const u=pi*(j/m-.5);
  for(let i=0;i<=n;i++){
   const v=pi*2*i/n;
   points.push(pw(cos(u),ey)*pw(sin(v),ex),pw(sin(u),ey),pw(cos(u),ey)*pw(cos(v),ex),
   pw(cos(u),2-ey)*pw(sin(v),2-ex),pw(sin(u),2-ey),pw(cos(u),2-ey)*pw(cos(v),2-ex));
   if(j<m&&i<n){const a=j*(n+1)+i,b=a+n+1;idx.push(a,a+1,b,a+1,b+1,b)}
  }
 }
 return {v:new Float32Array(points),i:new Uint16Array(idx),grids:[[n,m,0,false]]}
}
const palette={},color=c=>palette[c]||(palette[c]=[1,3,5].map(i=>parseInt(c.substr(i,2),16)/255));
// Parametric surfaces use the same indexed geometry for both renderers.
const extra=[],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],diff=(a,b)=>a.map((x,i)=>x-b[i]),normal=v=>{const l=Math.hypot(...v)||1;return v.map(k=>k/l)};
function surface(nx,ny,fn,flip=false){
 const v=[],idx=[];
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const x=i/nx,y=j/ny,e=.0008,A=diff(fn(x+e,y),fn(x-e,y)),B=diff(fn(x,cl(y+e)),fn(x,cl(y-e))),a=j*(nx+1)+i,b=a+nx+1;
  v.push(...fn(x,y),...normal(flip?cross(B,A):cross(A,B)));
  if(i<nx&&j<ny)idx.push(...(flip?[a,b,a+1,a+1,b,b+1]:[a,a+1,b,a+1,b+1,b]));
 }
 extra.push({v:new Float32Array(v),i:new Uint16Array(idx),grids:[[nx,ny,0,flip]]});
 return extra.length+6
}
const sm=x=>cl(x)**2*(3-2*cl(x)), tau=2*pi, signed=(x,p)=>Math.sign(x)*abs(x)**p;
// Smoothly interpolate the cross sections of a tailored panel or shell.
function shape(sections,power=1,tweak=null){
 function dims(y){
  let j=0;
  while(j<sections.length-2&&sections[j+1][0]<y)j++;
  const A=sections[max(0,j-1)],B=sections[j],C=sections[j+1],D=sections[min(sections.length-1,j+2)];
  const h=C[0]-B[0],v=cl((y-B[0])/h);
  return B.map((b,k)=>mix(b,C[k],sm(v))+v*(1-v)*h*((1-v)*(C[k]-A[k])/(C[0]-A[0])-v*(D[k]-b)/(D[0]-B[0])))
 }
 const point=(u,y)=>{
  const [_,r,z,offset=0]=dims(y);
  const x=r*signed(sin(tau*u),power),q=z*signed(cos(tau*u),power);
  return [x,y,q+offset+(tweak&&q>0?tweak(x,y):0)]
 };
 const front=(x,y)=>{
  const [_,r,z,offset=0]=dims(y);
  return offset+z*max(0,1-abs(x/r)**(2/power))**(power/2)+(tweak?tweak(x,y):0)
 };
 const id=(nx=32,ny=26)=>surface(nx,ny,(x,v)=>point(x,mix(sections[0][0],sections.at(-1)[0],v)));
 return {point,front,id,dims}
}
const bell=(x,y,r,b)=>Math.exp(-((x/r)**2+(y/b)**2));
// Chin, chin pad, jaw angles, cheekbones and forehead. The lower rings rise
// towards the ears so the chin holds its projection in profile.
const faceShape=shape([
 [-.566,.003,.003,.37],[-.553,.085,.097,.328],[-.531,.148,.153,.309],
 [-.492,.229,.249,.237],[-.438,.309,.323,.154],[-.375,.371,.390,.087],
 [-.292,.419,.446,.031],[-.197,.472,.482,.006],[-.091,.502,.499,-.002],
 [.024,.541,.514,-.01],[.215,.556,.521,-.013],[.36,.545,.505,-.016],[.47,.493,.469,-.025],[.578,.367,.385,-.05],[.645,.214,.226,-.046],[.675,.005,.01,-.045]
],.896,(x,y)=>
 .043*bell(x,y+.058,.072,.14)+.073*bell(x,y+.117,.083,.064)+.023*bell(abs(x)-.070,y+.146,.035,.032)
 -.012*bell(abs(x)-.208,y,.111,.075)+.023*bell(x,y+.261,.169,.077)
 +.015*bell(x,y+.318,.112,.034)-.009*bell(x,y+.375,.111,.034)
 +.017*bell(abs(x)-.291,y+.118,.119,.121));
const rise=(y,z)=>.299*(.494-z)*sm((-y-.118)/.450);
// Each horizontal ring passes from the chin or cheek to the occiput.
// The two halves share the exact vertices at the temples and the jaw angles.
const rearSections=shape([
 [-.566,.367,-.529],[-.553,.19,-.471],[-.531,.057,-.434],
 [-.492,-.145,-.392],[-.438,-.274,-.348],[-.375,-.376,-.26],
 [-.292,-.472,-.179],[-.197,-.547,-.105],[-.091,-.595,-.047],
 [.024,-.638,.026],[.215,-.627,.215],[.36,-.584,.36],
 [.47,-.51,.47],[.578,-.41,.578],[.645,-.273,.645],[.675,-.055,.675]
]);
function upperSkull(a,y){
 const [x,_,z]=faceShape.point(a/tau,y),side=cos(a);
 if(side>=0)return [x,y+rise(y,z),z];
 const oz=faceShape.dims(y)[3],h=y+rise(y,oz),[k,back,bh]=rearSections.dims(y);
 return [x,mix(h,bh,side*side),mix(oz,back,(-side)**.98)]
}
// Topology runs from inside the collar up the throat, around the underside
// of the mandible and over the cheek. The nape has its own rising contour.
const contours=[
 [-.612,[[0,-.484,.159],[.081,-.477,.135],[.145,-.449,.079],[.166,-.444,-.01],[.141,-.44,-.106],[.08,-.44,-.174],[0,-.44,-.196]]],
 [-.578,[[0,-.454,.208],[.106,-.45,.176],[.171,-.428,.103],[.19,-.386,-.009],[.164,-.384,-.113],[.094,-.382,-.19],[0,-.382,-.218]]],
 [-.551,[[0,-.482,.314],[.128,-.468,.258],[.224,-.409,.153],[.249,-.359,.011],[.218,-.349,-.119],[.126,-.344,-.203],[0,-.343,-.24]]],
 [-.526,[[0,-.531,.408],[.137,-.5,.333],[.258,-.431,.188],[.316,-.353,.041],[.272,-.32,-.126],[.15,-.316,-.226],[0,-.312,-.264]]],
 [-.503,[[0,-.518,.466],[.144,-.496,.387],[.277,-.425,.21],[.346,-.339,.047],[.303,-.299,-.128],[.173,-.296,-.246],[0,-.294,-.289]]],
 [-.476,[[0,-.479,.486],[.151,-.46,.423],[.282,-.403,.243],[.364,-.32,.055],[.321,-.277,-.145],[.187,-.274,-.277],[0,-.274,-.324]]],
 [-.438,[[0,-.433,.48],[.175,-.422,.433],[.29,-.389,.277],[.38,-.299,.064],[.333,-.258,-.166],[.197,-.253,-.314],[0,-.25,-.363]]],
 [-.375,[[0,-.373,.47],[.199,-.363,.43],[.328,-.338,.303],[.396,-.274,.067],[.35,-.231,-.19],[.21,-.218,-.353],[0,-.214,-.415]]],
 [-.292,[[0,-.292,.483],[.225,-.284,.431],[.368,-.269,.277],[.426,-.236,.041],[.375,-.207,-.224],[.228,-.181,-.41],[0,-.176,-.47]]],
 [-.197,[[0,-.197,.49],[.25,-.19,.441],[.41,-.19,.272],[.472,-.19,.006],[.41,-.17,-.274],[.252,-.127,-.47],[0,-.105,-.547]]]
];
function neckRing(a,y){
 const r=sm((y+.632)/.096);
 return [sin(a)*mix(.151,.156,r),y,cos(a)*mix(.151,.16,r)-.004]
}
function cubic(A,B,C,D,t){
 return B.map((b,k)=>b+.5*t*(C[k]-A[k]+t*(2*A[k]-5*b+4*C[k]-D[k]+t*(3*(b-C[k])+D[k]-A[k]))))
}
function jawRing(n,a){
 const c=cos(a),s=sin(a),p=Math.acos(cl(c,-1,1))*6/pi;
 const i=min(5,Math.floor(p)),points=contours[n][1];
 function sample(j){
  const [x,y,z]=points[j<0?-j:j>6?12-j:j];
  return [j<0||j>6?-x:x,y,z]
 }
 const [x,y,z]=cubic(sample(i-1),sample(i),sample(i+1),sample(i+2),p-i);
 return [s<0?-x:x,y,z]
}
function skull(a,y){
 if(y<=-.643)return neckRing(a,-.59+(y+.643)*1.8);
 if(y>=-.197)return upperSkull(a,y);
 const pts=[-.643,-.626,...contours.map(c=>c[0])];
 let j=0;
 while(j<pts.length-2&&pts[j+1]<y)j++;
 const pt=i=>i<2?neckRing(a,i<0?-.645:i===0?-.59:-.537):jawRing(min(i-2,contours.length-1),a);
 const q=cubic(pt(j-1),pt(j),pt(j+1),pt(j+2),(y-pts[j])/(pts[j+1]-pts[j]));
 if(y<-.467)return q;
 const fade=sm((y+.467)/.088)*sm((cos(a)-.27)/.48);
 const w=1-(1-fade)*(1-sm((y+.306)/.109));
 const face=upperSkull(a,y);return q.map((v,i)=>mix(v,face[i],w))
}
// More rows across the jaw angle and throat than under the hair.
const faceMesh=surface(104,132,(u,v)=>skull(u*tau,v<.5?mix(-.659,-.226,2*v):mix(-.226,.675,2*v-1)));
const fz=(x,y)=>{
 let h=y;
 for(let k=0;k<3;k++)h=y-rise(h,faceShape.front(x,h));
 return faceShape.front(x,h)
};
// A close taper beneath swept layers. Back hair follows the skull to the nape.
function hairline(a){
 const c=cos(a);
 return .27+.022*sin(a*3)-.136*sm((.73-c)/.54)-.213*sm((.44-c)/.28)
       -.186*sm((.09-c)/.72)-.243*sm((-.28-c)/.68)+.006*cos(9*a)-.029*sm((-.71-c)/.29);
}
function crown(a,t,r=0){
 const y=min(t,.675),q=skull(a,y),s=sin(a),c=cos(a);
 const lift=sm((t-.048)/.57);
 const [yy,w,b]=cap.dims(t);
 const x=mix(q[0],s*w,lift),z=mix(q[2],c*b-.051,lift);
 const edge=.014+.03*sm((t+.31)/.41)+r;
 return [x+s*edge,q[1]+(t-y),z+c*edge*(1-.48*sm(-c/.71))]
}
const cap=shape([[-.4,.37,.392],[0,.528,.571],[.218,.552,.589],[.36,.536,.556],[.50,.483,.492],[.621,.364,.368],[.692,.254,.266],[.734,.125,.14],[.752,.004,.005]]);
const nape=surface(100,42,(u,v)=>{
 const a=u*tau,t=mix(hairline(a),.752,v);
 const p=crown(a,t,-.044*sm((t-.71)/.045));
 const seal=sm((t-.724)/.028);
 return [p[0]*(1-seal),p[1],mix(p[2],-.051,seal)]
});
// Each lock is a curved closed spindle with a ridged face, an offset tip
// and an independent sweep. Combine by pigment for low draw-call counts.
function bundle(parts){
 const grids=[];
 const vs=[],ix=[];
 for(const id of parts){
  const m=extra[id-7],off=vs.length/6;
  if(m.grids)for(const [x,y,start,rev] of m.grids)grids.push([x,y,off+start,rev]);
  for(const z of m.v)vs.push(z);
  for(const z of m.i)ix.push(z+off);
 }
 if(vs.length>6*65535)throw Error('Character mesh overflow');
 return {v:new Float32Array(vs),i:new Uint16Array(ix),grids:grids.length?grids:null}
}
function sweptHair(){
 const first=extra.length,groups=[[],[],[],[]];
 // Each lock follows the skull. Its cross section narrows to a curved
 // tip while the root stays recessed in the underlying cut.
 function lock(id,start,finish,h1,h2,arch,hook,breadth,depth,lift,accent=false){
  function axis(t){
   const v=cl(t),a=mix(start,finish,v)+arch*sin(pi*v)+hook*sin(tau*v)*v;
   const y=mix(h1,h2,v);
   const p=crown(a,min(y,.75),-.012);
   const normalAt=normal([p[0],(p[1]-.122)*1.15,p[2]+.038]);
   const rise=-.026+.026*sm(v/.16)+lift*sin(pi*v**.89)**.84+.018*sm((v-.79)/.21);
   return p.map((x,k)=>x+normalAt[k]*rise)
  }
  const frames=new Map();
  function section(v){
   if(frames.has(v))return frames.get(v);
   const p=axis(v),T=normal(diff(axis(v+.001),axis(v-.001)));
   const B=normal(cross(T,[p[0],p[1]-.124,p[2]+.04])),N=cross(B,T);
   const w=(.002+sin(pi*v**.87)**.71)*breadth,h=depth*(.004+sin(pi*v**.86)**.87);
   const point=(phi,delta=0)=>{
    const u=sin(phi),v=cos(phi),side=w*u,dist=h*v*(1-.34*abs(u-.11)) +delta;
    return p.map((x,k)=>x+side*B[k]+dist*N[k])
   };
   frames.set(v,point);return point
  }
  groups[id].push(surface(14,24,(u,v)=>section(v)(u*tau)));
  if(accent)for(const off of [-.61,.67]){
   const end=off<0 ? .88:.732;
   groups[off<0?3:0].push(surface(2,18,(u,v)=>{
    const t=mix(.18,end,v),phi=off+.171*sin(pi*t)+(.13*sin(pi*v))*(u-.5);
    return section(t)(phi,.0036)
   }))
  }
 }
 // Taper around the receivers and along the back of the neck.
 for(let j=0;j<19;j++){
  const a=1.58+j*.176,q=sin(4.33*j);
  lock(0,a-.1,a,.286+.04*q,hairline(a)+.011+.024*q,.018,.018*q,.085+.012*q,.019,.017)
 }
 for(let j=0;j<17;j++){
  const a=1.34+j*.222,q=sin(2.54*j);
  lock(j%2,a-.33,a,.508+.036*q,.099+.211*cos(a)+.063*q,.09,.085*q,.098+.025*q,.037,.047,j%4===2)
 }
 // Soft waves radiate from an off-centre part across the crown.
 for(let j=0;j<21;j++){
  const a=tau*j/21,q=sin(4.76*j),s=cos(2.54*j),front=sm((cos(a)-.14)/.8);
  lock(j%3===2?2:1,a-.75-.29*s,a+.073*q,.746-.023*s,.119+.228*front+.101*q,
       .164+.106*s,.145*q,.123+.026*q,.049+.012*s,.07+.015*q,j%3===0)
 }
 // Swept asymmetric fringe, with smaller separated tips above the brows.
 const fringe=[
  [-.87,-1.49,.543,.087,-.071,-.174,.092,.037,.059],
  [-.46,-1.192,.677,.118,-.169,.179,.129,.053,.078],
  [-.11,-.974,.68,.199,-.192,-.181,.128,.066,.094],
  [.005,-.71,.657,.251,-.182,.179,.138,.067,.094],
  [.28,-.427,.712,.231,-.145,-.151,.153,.059,.108],
  [.256,-.19,.66,.243,.018,.149,.134,.065,.119],
  [.48,.071,.665,.213,-.181,-.183,.126,.068,.11],
  [.54,.395,.695,.256,.137,.207,.129,.069,.104],
  [.39,.71,.67,.193,.203,-.145,.126,.061,.109],
  [.85,1.13,.629,.149,.117,.17,.145,.057,.085],
  [.73,1.43,.611,.088,.114,.112,.106,.048,.064]
 ];
 fringe.forEach((r,i)=>lock(i%3===1?1:2,...r,true));
 for(const row of [
  [.14,-.59,.583,.205,-.144,-.162,.041,.018,.154],
  [.49,.01,.572,.247,-.115,-.176,.039,.02,.175],
  [-.19,-1.02,.618,.15,-.137,.163,.045,.024,.132],
  [.658,.887,.602,.196,.17,-.133,.035,.022,.155],
  [-.46,-1.32,.556,.137,-.162,.092,.039,.024,.107],
  [.54,1.33,.556,.112,.09,.123,.054,.021,.113]
 ])lock(1,...row);
 // Bring a few curls across the part so it closes over the top of the skull.
 function sweep(i,P,r,h){
  const arc=t=>P[0].map((x,k)=>x*(1-t)**3+3*P[1][k]*t*(1-t)**2+3*P[2][k]*t*t*(1-t)+P[3][k]*t**3);
  groups[i].push(surface(14,21,(u,v)=>{
   const C=arc(v),T=normal(diff(arc(v+.001),arc(v-.001)));
   const width=normal(cross(T,[C[0],C[1]-.092,C[2]+.037])),up=cross(width,T);
   const f=.001+sin(pi*v**.78)**.81;
   return C.map((x,k)=>x+f*(width[k]*sin(tau*u)*r+up[k]*h*cos(tau*u)*(1-.34*abs(sin(tau*u)))))
  }))
 }
 for(let j=0;j<7;j++){
  const a=tau*j/7,s=sin(a),c=cos(a),q=cos(2.51*j);
  sweep(1+j%2,[[.033,.721,.026],[.039+.126*c,.845+.015*q,-.032-.128*s],[.294*s+.114*c,.783+.027*q,.311*c-.132*s-.03],[.471*s,.575,.486*c-.036]],.081+.014*q,.038)
 }
 for(let j=0;j<11;j++){
  let q=sin(j*3.54),a=1.83+j*.262;
  lock(j%3,a+.52,a-.029,.463+.095*q,-.118+.103*q,.059+.073*q,.132*q,.067+.015*q,.024,.102+.012*q)
 }
 sweep(2,[[.246,.611,.269],[.191,.617,.595],[-.211,.419,.738],[-.243,.211,.586]],.047,.023);
 sweep(1,[[-.121,.542,.439],[-.553,.641,.556],[-.619,.301,.37],[-.488,.206,.371]],.054,.023);
 sweep(1,[[.34,.565,.357],[.52,.505,.563],[.547,.346,.485],[.364,.175,.51]],.047,.018);
 const data=groups.map(bundle);
 extra.splice(first,extra.length-first,...data);
 return data.map((_,i)=>first+i+7)
}
const hairLayers=sweptHair();
function panel(points,z,dir=1){
 let idxs=[],verts=[];
 const vert=(x,y)=>[x*dir,y,typeof z==='function'?z(x*dir,y):z];
 const center=points.reduce((acc,p)=>acc.map((v,i)=>v+p[i]/points.length),[0,0]);
 const tri=(A,B,C)=>{
  let n=cross(diff(B,A),diff(C,A));if(n[2]<0){[C,B]=[B,C];n=n.map(x=>-x)}
  const start=verts.length/6;
  for(const v of [A,B,C])verts.push(...v,...normal(n));
  idxs.push(start,start+1,start+2)
 };
 for(let j=0;j<points.length;j++)tri(vert(...center),vert(...points[j]),vert(...points[(j+1)%points.length]));
 extra.push({v:new Float32Array(verts),i:new Uint16Array(idxs)});
 return extra.length+6
}
function trace(path,radius,n=20,m=7){
 // Rounded 3D strokes with a smoothly changing radius.
 return surface(m,n,(u,v)=>{
  const o=path(v),t=normal(diff(path(v+.0003),path(v-.0003)));
  const guide=abs(t[2])>.998?[1,0,0]:[0,0,1],A=normal(cross(t,guide)),B=cross(t,A);
  let r=typeof radius==='function'?radius(v):radius;
  return o.map((x,i)=>x+r*(cos(tau*u)*A[i]+sin(tau*u)*B[i]))
 })
}
// Anatomical cross sections. Each station specifies half width, depth, and
// the fore-aft offset of the spine as it passes from pelvis to shoulders.
const cotton=shape([
 [1.047,.257,.159,-.003],[1.113,.269,.181,.004],
 [1.153,.282,.193,.006],[1.19,.282,.195,.007],
 [1.257,.284,.20,.008],[1.344,.297,.208,.009],
 [1.448,.323,.221,.01],[1.553,.35,.233,.009],
 [1.628,.363,.238,.003],[1.699,.375,.232,-.003],
 [1.766,.365,.209,-.005],[1.82,.306,.186,-.004],
 [1.872,.212,.161,0],[1.91,.151,.142,0]
],.82,(x,y)=>.006*bell(abs(x)-.161,y-1.586,.13,.084)
 -.005*bell(x,y-1.565,.056,.15)+.008*bell(abs(x)-.105,y-1.156-.21*abs(x),.117,.017));
const shirt=cotton.id(56,52),szAt=cotton.front;
const jacket=shape([
 [.851,.357,.212,-.021],[.891,.375,.229,-.022],
 [1.026,.359,.226,-.015],[1.13,.337,.217,-.004],
 [1.231,.329,.217,.002],[1.314,.333,.223,.005],
 [1.418,.352,.234,.005],[1.503,.371,.254,.004],
 [1.602,.394,.258,0],[1.687,.418,.254,-.005],
 [1.753,.451,.235,-.01],[1.785,.44,.218,-.011],
 [1.815,.382,.205,-.008],[1.853,.258,.187,-.003],
 [1.884,.187,.166,0],[1.893,.17,.146,0]
],.83);
const openEdge=y=>.098+.073*sm((y-1.32)/.52)+.012*sm((1.158-y)/.26)-.074*sm((y-1.802)/.1);
function darts(x,y){
 const q=abs(x);
 return -.008*bell(q-.217-.129*(y-1.35),y-1.311,.028,.21)+.004*bell(q-.187,y-1.36,.038,.15)
       +.005*bell(q-.193,y-1.19-.38*(q-.153),.112,.024);
}
const jz=(x,y)=>jacket.front(x,y)+darts(x,y);
function suitPoint(u,v,inset=0){
 const hem=.866+.06*(sm((.029-u)/.029)+sm((u-.971)/.029))+.013*cos(tau*u);
 const y=mix(hem,1.893,v),r=jacket.dims(y)[1];
 const offset=Math.asin(cl((openEdge(y)/r)**(1/.83)))/tau;
 const [x,_,z]=jacket.point(mix(offset,1-offset,u),y);
 return [x*(1-inset),y,z*(1-inset)+darts(x,y)*sm(z/.062)]
}
const coat=surface(128,68,suitPoint);
const lining=surface(128,56,(u,v)=>suitPoint(u,v,.068),true);
const bottomFold=surface(128,3,(u,v)=>suitPoint(u,0,.068*v),true);
// Follow the body's changing depth through each layer of cloth.
function cutPanel(y0,y1,x0,x1,z,d=1,n=10,m=20){
 return surface(n,m,(u,v)=>{
  const y=mix(y0,y1,v),x=d*mix(x0(y),x1(y),u);
  return [x,y,z(x,y,u,v)]
 },d<0)
}
function patchCorners(A,B,C,D,bulge,d=1){
 return surface(16,14,(u,v)=>{
  const p=A.map((x,k)=>mix(mix(x,B[k],u),mix(C[k],D[k],u),v));
  return [d*p[0],p[1],p[2]+bulge*sin(pi*u)*sin(pi*v)]
 },d<0)
}
const hipForm=shape([[.789,.087,.091,-.03],[.825,.207,.144,-.023],
 [.887,.285,.182,-.019],[.97,.316,.194,-.013],[1.054,.297,.178,-.002],[1.122,.277,.17,.004]],.82);
const hips=hipForm.id(48,23),belt=shape([[1.054,.297,.187,-.003],[1.064,.301,.19,.001],[1.118,.295,.19,.003],[1.128,.29,.187,.004]],.84).id(48,9);
const flySeam=trace(t=>[.007,.863+.194*t,hipForm.front(.007,.863+.194*t)+.002],.003,12,6);
// Hip-to-knee and knee-to-ankle lengths in the original torso's units.
const THIGH=.642,SHIN=.611,INSEAM=THIGH+SHIN,HEIGHT=1.384;
const FLOOR=.996-HEIGHT,FRAME=3.34/(3.34-FLOOR);
const legProfile=shape([
 [.132,.121,.132,.001],[.143,.122,.134,.001],[.171,.126,.137,.002],
 [.203,.123,.129,.001],[.246,.118,.128,-.004],[.322,.123,.137,-.011],
 [.435,.136,.146,-.013],[.508,.136,.141,-.007],[.559,.133,.143,.001],
 [.616,.137,.152,.006],[.679,.142,.15,.003],[.753,.147,.158,0],
 [.887,.152,.166,.001],[1.06,.163,.176,.001],[1.191,.165,.177,0],
 [1.272,.153,.165,0],[1.366,.087,.1,0]
],.825);
// The same continuous cloth and stripe meshes pass over each bending knee.
// Height is measured from the ankle. The folded hem sits clear of the shoe.
function legPoint(u,h,extra=0){
 const a=tau*u,C=cos(a),S=sin(a);
 const [x,_,z]=legProfile.point(u,h);
 const seam=1+.013*cos(2*a)+extra;
 const crease=.008*bell(h-.212+.038*S,0,.019,1)-.004*bell(h-.252+.05*S,0,.018,1)
    +.005*bell(h-.565+.055*S,0,.016,1)-.004*bell(h-.677-.04*S,0,.018,1);
 const level=h+.004*C*(1-sm((h-.132)/.08));
 return [x*seam+S*crease,level-INSEAM,z*seam+C*crease]
}
const pantLeg=surface(36,64,(u,v)=>legPoint(u,mix(.132,1.366,v)));
const piping=surface(36,4,(u,v)=>legPoint(u,.132+.014*v,.009));
const hemFold=surface(36,3,(u,v)=>{
 const p=legPoint(u,.132);return [p[0]*(1-.39*v),p[1]+.003*v,p[2]*(1-.39*v)]
},true);
const stripeMesh=(()=>{
 const first=extra.length;
 const ids=Array.from({length:14},(_,k)=>surface(1,56,(u,v)=>
   legPoint((k+.054*(u-.5))/14,mix(.149,1.302,v),.009)));
 const packed=bundle(ids);
 extra.splice(first,ids.length,packed);
 return first+7
})();
const sock=shape([[.056,.094,.099],[.104,.097,.105],[.144,.102,.112],[.202,.106,.114]],.87).id(28,9);
const sleeve=shape([
 [-.765,.108,.108],[-.754,.115,.115],[-.707,.113,.113],[-.567,.124,.124],
 [-.505,.128,.128],[-.487,.126,.126],[-.467,.131,.131],[-.445,.128,.128],
 [-.419,.134,.134],[-.391,.132,.132],[-.351,.13,.13],[-.278,.131,.131],
 [-.117,.138,.138],[.005,.145,.145],[.06,.134,.134],[.105,.088,.088],
 [.122,.051,.051],[.131,.003,.003]
],1).id(28,46);


// A slim folded tie follows the shirt from the collar to the belt.
const silk=shape([
 [1.163,.002,.002,0],[1.192,.063,.009,0],[1.215,.078,.012,0],
 [1.343,.076,.013,0],[1.563,.057,.014,0],[1.731,.039,.012,0],[1.782,.042,.009,0]
],.68);
const tieZ=(x,y)=>szAt(x,y)+.012+(.011-.015*x*x)*(1-sm((y-1.163)/.185));
const tie=surface(36,52,(u,v)=>{
 const [x,y,z]=silk.point(u,mix(1.163,1.775,v));return [x,y,tieZ(x,y)+z]
});
const band=(y,h)=>surface(20,7,(u,v)=>{
 const s=2*u-1,k=y+h*v+.031*s,x=s*silk.dims(k)[1]*.985;
 return [x,k,tieZ(x,k)+silk.front(x,k)+.0019]
});
const tieStripe=[band(1.557,.011),band(1.51,.047),band(1.498,.012)];
const knot=shape([[1.75,.032,.009,.229],[1.763,.038,.017,.226],[1.825,.071,.024,.207],[1.838,.063,.017,.199],[1.844,.035,.012,.19]],.64).id(36,17);
const facings=[-1,1].map(d=>{
 const inner=y=>openEdge(y)-.012;
 const outer=y=>inner(y)+.004+.120*((y-1.246)/.415)**1.53;
 const lapelZ=(x,y)=>jz(x,y)+.015+.012*sm((y-1.255)/.346)*(1-sm((abs(x)-inner(y))/.126));
 const upperEdge=y=>.301-.104*sm((y-1.696)/.154)-.05*sm((y-1.849)/.042);
 // Fold both margins of the lapel into the jacket so the side view
 // shows a fabric edge at the chest when the wearer twists.
 const foldBack=(edge,lo,hi,inside)=>surface(3,26,(u,v)=>{
  const y=mix(lo,hi,v),x=d*edge(y);
  const start=lapelZ(x,y)+(lo>=1.661 ? .002:0);
  return [x,y,mix(start,inside?szAt(x,y)-.006:jz(x,y)-.005,u)]
 },inside?d>0:d<0);
 const hemSide=d===1?0:1;
 const flap=(add)=>surface(17,6,(u,v)=>{
  const x=.15+.141*u,y=1.029+.056*v+.028*u;
  return [d*x,y,jz(x,y)+add+.004*(1-v)]
 },d<0);
 return {
 facingIn:foldBack(inner,1.246,1.873,true),
 facingOut:foldBack(outer,1.246,1.661,false),
 facingTop:foldBack(y=>upperEdge(y)-.061*(1-sm((y-1.661)/.055)),1.661,1.876,false),
 lapel:cutPanel(1.246,1.661,inner,outer,lapelZ,d,14,29),
 tip:cutPanel(1.661,1.876,inner,y=>upperEdge(y)-.061*(1-sm((y-1.661)/.055)),(x,y)=>lapelZ(x,y)+.002,d),
 seam:trace(t=>{
  const y=1.251+.54*t,x=inner(y)+.002;
  return [x*d,y,lapelZ(x,y)+.002]
 },.0032,25,6),
 notch:trace(t=>{const x=.227+t*.044;return [d*x,1.661,lapelZ(x,1.661)+.001]},.003,8,5),
 hem:surface(3,45,(u,v)=>suitPoint(hemSide,v,u*.068),d>0),
 piping:trace(t=>{const [x,y,z]=suitPoint(hemSide,t*.32);return [x,y,z+.001]},.0032,17,6),
 // The fold of the collar rolls down from either side of the neck.
 collar:patchCorners([.11,1.677,.257],[.203,1.777,.216],[.021,1.835,.226],[.135,1.909,.141],.01,d),
 roll:patchCorners([.021,1.835,.226],[.135,1.909,.141],[.005,1.915,.179],[.124,1.917,.129],.005,d),
 collarEdge:trace(t=>[d*mix(.11,.202,t),mix(1.677,1.777,t),mix(.257,.216,t)],.0038,11,6),
 pocket:flap(.011),
 welt:trace(t=>{
  const x=.149+.143*t,y=1.085+.028*t;
  return [d*x,y,jz(x,y)+.012]
 },.0045,15,6),
 dart:trace(t=>{const y=1.139+t*.305,x=.217+.129*(y-1.35);return [d*x,y,jz(x,y)+.002]},.002,15,5),
 brow:trace(t=>[d*(.086+.272*t),.036*sin(t*pi)-.018*t,fz(.086+.272*t,.178+.041*sin(t*pi)-.022*t)+.015],t=>(.014+.010*sin(pi*t))*(1-.94*sm((t-.59)/.41)),20,8),
}});
// The embroidered patch and its lettering share the curvature of the chest.
function crestPoint(x,y,z){
 const X=.261+.628*x,Y=1.455+.714*y+.032*x;
 return [X,Y,jz(X,Y)+z]
}
function crestField(scale,z){
 return surface(20,19,(u,v)=>{
  const x=(2*u-1)*.11*scale,h=abs(x)/(.11*scale);
  const y=mix(-.10+.041*h+.032*sm((h-.774)/.226),.08,v)*scale;
  return crestPoint(x,y,z)
 })
}
function thread(A,B,w){
 return surface(4,12,(u,v)=>{
  const dx=B[0]-A[0],dy=B[1]-A[1],r=(u*2-1)*w/Math.hypot(dx,dy);
  return crestPoint(mix(A[0],B[0],v)+dy*r,mix(A[1],B[1],v)-dx*r,.011)
 })
}
const emblemOuter=crestField(1,.005),emblemInner=crestField(.89,.008);
const stitch=[
 thread([-.074,-.044],[-.074,.049],.01),thread([-.072,-.003],[-.019,.046],.011),thread([-.055,.015],[-.014,-.04],.011),
 thread([.011,-.043],[.011,.051],.01),
 ...[-1,0,1].map(j=>thread([.011,.005+.038*j],[.065,.005+.038*j],.009)),
 ...[-1,1].map(j=>thread([.068,.005+.018*j],[.068,.005+.034*j],.011)),
 ...[-1,1].map(j=>thread([.071,.006],[.068,.006+.019*j],.011))
];
// Roll the shirt band down to the top of the tie. The collar points sit
// on the same curved surface as the silk and meet the back of the neck.
const neckBand=surface(58,16,(u,v)=>{
 const a=tau*u,c=cos(a),h=sm((c-.15)/.85);
 const y=mix(1.799,1.931-.017*h,v);
 return [sin(a)*mix(.206,.17,v),y,c*(mix(.19,.16,v)+.013*h)]
});
const trousersStripe=Array.from({length:8},(_,j)=>{
 const d=j%2?1:-1,b=Math.floor(j/2);
 return surface(1,12,(u,v)=>{
  const y=mix(.849+.026*b,1.067,v),x=d*(.04+.068*b-.021*v*b)+.0029*(u-.5);
  return [x,y,hipForm.front(x,y)+.002]
 })
});

const lipIds=Array.from({length:8},(_,j)=>trace(u=>{
 const x=.305*(u-.5),y=-.29+((j-2)/5)*.042*((2*u-1)**2-.11);
 return [x,y,fz(x,y)+.006]
},u=>.0097*(.32+.74*sin(pi*u)),24,8));
const grin=surface(24,6,(u,v)=>{
 const x=(u-.5)*2;
 const h=(1-x*x)*(-.067+v*.074)+.046*x*x;return [.164*x,h,fz(.164*x,h-.272)+.009]
});
const teeth=surface(24,4,(u,v)=>{
 const x=(u-.5)*2;
 const h=(1-x*x)*(-.023+v*.024)+.043*x*x;return [.157*x,h,fz(.157*x,h-.272)+.013]
});
// Draw the eyes on the cheek and brow planes. The eyelids and the eye
// share one curved edge so that the iris stays clipped through a blink.
const eyes=[-1,1].map(d=>{
 function contour(u){
  const q=2*u-1,wide=max(0,1-q*q)**.71;
  const x=d*(.215+.143*q),y=.013*q+.004;
  return [x,y+.094*wide,y-.081*wide]
 }
 const white=surface(56,36,(u,v)=>{
  const [x,hi,lo]=contour(u),y=mix(lo,hi,v);
  const z=fz(x,y)+.007+.024*max(0,sin(pi*u)*sin(pi*v))**.84;
  return [x,y,z]
 },d<0);
 const edge=(top)=>surface(42,3,(u,v)=>{
  const [x,hi,lo]=contour(u),w=sin(pi*cl(u))**.38;
  const h=top?(.009+.020*cl(u))*w:.0055*w;
  const y=(top?hi:lo)+(top?1:-1)*(v-.34)*h;
  return [x,y,fz(x,y)+.013+.003*sin(pi*v)]
 },top?d<0:d>0);
 const lid=trace(t=>{
  const x=d*(.079+.28*t),y=.012+.015*(2*t-1)+.100*max(0,sin(pi*t))**.76;
  return [x,y+.027,fz(x,y+.027)+.007]
 },t=>.0036*(.26+sin(pi*t)),21,6);
 return {white,top:edge(true),bottom:edge(false),lid}
});
const arcEye=trace(t=>[(t-.5)*.246,.046*sin(t*pi),-.021*(2*t-1)**2],t=>.013*(.43+.7*sin(t*pi)),16,6);
// The sole, leather upper and ankle share the same pivot. Close the shoe
// over the sock, with a welt and a low heel rather than a tall cuff.
const darkSole=shape([[-.14,.005,.005,.081],[-.14+.0002,.121,.218,.081],[-.139,.142,.237,.081],[-.13,.151,.247,.081],[-.105,.155,.25,.081],[-.09,.155,.248,.08]],.64).id(40,14);
const welt=shape([[-.105,.155,.25,.081],[-.099,.158,.252,.081],[-.089,.156,.249,.081],[-.084,.151,.245,.081]],.66).id(36,6);
const oxford=shape([[-.094,.15,.243,.081],[-.04,.15,.245,.08],[-.013,.147,.231,.07],[.017,.14,.204,.045],[.061,.126,.166,.017],[.102,.117,.138,.001],[.114,.112,.121,-.002],[.115,.09,.089,-.001]],.787).id(44,28);
const lacing=[0,1,2].map(i=>trace(t=>{
 const q=2*t-1;
 return [.063*q,.068-i*.023-.013*q*q,.172+i*.034-.016*q*q]
},.0064,12,6));
const badgeShield=panel([[-.111,.082],[.111,.082],[.109,-.025],[.087,-.066],[0,-.101],[-.087,-.066],[-.109,-.025]],0);
const badgeInset=panel([[-.102,.073],[.102,.073],[.10,-.021],[.079,-.058],[0,-.09],[-.079,-.058],[-.1,-.021]],.005);
// Analytic two-link shoulder and elbow. Hand targets move with the book,
// controller and face instead of floating in front of them.
// The hand attaches at the wrist joint. Solve to that point first, then
// articulate the palm and fingers independently. Distances are in model units.
function reach(base,A,target,pole){
 const vec=normal(diff(target,A));
 const len=cl(Math.hypot(...diff(target,A)),.254,.813);
 const along=(len*len+.398**2-.418**2)/(2*len);
 const bend=sqrt(max(0,.398**2-along**2));
 const across=normal(cross(cross(vec,pole),vec));
 const joint=A.map((v,i)=>v+vec[i]*along+across[i]*bend);
 const axis=normal(cross(vec,across));
 function align(P,Q){
  const y=normal(diff(P,Q)),z=cross(axis,y);
  return mul(base,[...axis,...y,...z,...P])
 }
 return [align(A,joint),align(joint,target)]
}
const tails=new Set([coat,lining,bottomFold,...facings.flatMap(f=>[f.hem,f.piping,f.pocket,f.welt,f.dart])]);
function drape(x,y,z,sweep){
 const side=sm((x+.105)/.21),front=z>=0?1:-1;
 const q=cl((front*mix(sweep[0],sweep[1],side)-.06)/1.09,0,1.16);
 const edge=sm((1.181-y)/.325)*sm(abs(z)/.118);
 return [y+edge*q*q*.153,z+edge*q*.166*front]
}
// The local +Z surface is the palm, -Y points to the fingertips.
// Local +X is the thumb side on the character's left hand.
const gauntlet=shape([
 [-.148,.065,.025,.006],[-.139,.089,.042,.003],[-.11,.094,.054,0],
 [-.064,.088,.053,0],[-.022,.071,.045,0],[.007,.055,.034,0]
],.68).id(24,12);
function orientHand(parent,fingers,palm){
 const y=normal(fingers.map(u=>-u)),x=normal(cross(y,palm));
 return mul(parent,[...x,...y,...cross(x,y),0,0,0])
}
const raw=[mesh(1,1,20,14),mesh(.57,.59,28,20),mesh(.32,.32,20,16),mesh(1,.27,24,10),mesh(.82,.78,24,16),mesh(1,1,10,8),mesh(.73,.72,48,32),...extra];
function graphics(canvas){
 const gl=canvas.getContext('webgl',{antialias:true,preserveDrawingBuffer:true,alpha:true,premultipliedAlpha:true,powerPreference:'low-power',failIfMajorPerformanceCaveat:true});
 if(!gl)return software(canvas);
 const p=gl.createProgram();
 for(const [k,t] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
  const s=gl.createShader(k);gl.shaderSource(s,t);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(p,s);
 }
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 gl.useProgram(p);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
 const uniforms={},attributes=['pos','normal'].map(x=>gl.getAttribLocation(p,x));
 for(const a of attributes)gl.enableVertexAttribArray(a);
 for(const k of ['rot','sz','offset','tint','mat','zoom','cloth','thighAngles','coatTail','pelvisOrigin','pelvisRotation','tailoredLeg','neckSkin','bentArm','calfRotation','calfOrigin','ankleRotation','ankleOrigin'])uniforms[k]=gl.getUniformLocation(p,k);
 const store=raw.map(m=>{
  const v=gl.createBuffer(),i=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bufferData(gl.ARRAY_BUFFER,m.v,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.i,gl.STATIC_DRAW);
  return {v,i,len:m.i.length}
 });
 let prevTail=false,lastLeg=null,last=-1,clothFrame=null,onCloth=null;const rot=new Float32Array(9);
 return {
  lip(edge){
   if(edge>=1){gl.disable(gl.SCISSOR_TEST);return}
   const height=Math.round(edge*canvas.height);
   gl.enable(gl.SCISSOR_TEST);gl.scissor(0,canvas.height-height,canvas.width,height)
  },
  begin(zoom,chest,hips,sweep){
   gl.disable(gl.SCISSOR_TEST);
   gl.uniform2f(uniforms.thighAngles,sweep[0],sweep[1]);
   clothFrame=chest;
   for(let i=0;i<9;i++)rot[i]=hips[i];
   gl.uniformMatrix3fv(uniforms.pelvisRotation,false,rot);
   gl.uniform3f(uniforms.pelvisOrigin,hips[9],hips[10],hips[11]);
   gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(uniforms.zoom,zoom)},
  draw(t,k,x,y,z,c,m){
   const b=store[k],skin=t===clothFrame,tail=tails.has(k);
   if(prevTail!==tail){gl.uniform1i(uniforms.coatTail,tail?1:0);prevTail=tail}
   if((k===faceMesh)!==(last===faceMesh)){
    gl.uniform1i(uniforms.neckSkin,k===faceMesh?1:0);
   }
   if((k===sleeve)!==(last===sleeve))gl.uniform1i(uniforms.bentArm,k===sleeve?1:0);
   if(k===faceMesh||k===sleeve){
    const bind=k===sleeve?t.elbow:t.cervical;
    for(let i=0;i<9;i++)rot[i]=bind[i];
    gl.uniformMatrix3fv(uniforms.calfRotation,false,rot);
    gl.uniform3f(uniforms.calfOrigin,bind[9],bind[10],bind[11])
   }
   if((t.calf?t:null)!==lastLeg){
    lastLeg=t.calf?t:null;
    gl.uniform1i(uniforms.tailoredLeg,lastLeg?1:0);
    if(lastLeg)for(const name of ['calf','ankle']){
     const limb=t[name];
     for(let i=0;i<9;i++)rot[i]=limb[i];
     gl.uniformMatrix3fv(uniforms[name+'Rotation'],false,rot);
     gl.uniform3f(uniforms[name+'Origin'],limb[9],limb[10],limb[11])
    }
   }
   if(skin!==onCloth){gl.uniform1i(uniforms.cloth,skin?1:0);onCloth=skin}
   if(last!==k){
    last=k;gl.bindBuffer(gl.ARRAY_BUFFER,b.v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.i);
    gl.vertexAttribPointer(attributes[0],3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(attributes[1],3,gl.FLOAT,false,24,12);
   }
   for(let i=0;i<9;i++)rot[i]=t[i];
   gl.uniformMatrix3fv(uniforms.rot,false,rot);gl.uniform3f(uniforms.offset,t[9],t[10],t[11]);
   gl.uniform3f(uniforms.sz,x,y,z);
   if(m===7||m===3.25||k===coat||k===sleeve||k===pantLeg||k===oxford){
    gl.cullFace(gl.FRONT);
    gl.uniform1f(uniforms.mat,m===3.25?-2.009:-2.0065);
    gl.uniform3fv(uniforms.tint,color(m===3.25?'#39182a':'#0b0a20'));
    gl.drawElements(gl.TRIANGLES,b.len,gl.UNSIGNED_SHORT,0);
    gl.cullFace(gl.BACK)
   }
   gl.uniform3fv(uniforms.tint,m===8?c:color(c));gl.uniform1f(uniforms.mat,m);
   gl.drawElements(gl.TRIANGLES,b.len,gl.UNSIGNED_SHORT,0)
  },end(){},api:'WebGL'
 }
}
// Small depth-buffer renderer for machines without WebGL. Uses the same articulated meshes.
function software(canvas){
 const ctx=canvas.getContext('2d');let zbuf,data,size,scale;
 const v=new Float32Array(Math.max(...raw.map(shape=>shape.v.length)));
 const models=[[1,1],[.57,.59],[.32,.32],[1,.27],[.82,.78],[1,1],[.73,.72]].map(([a,b],i)=>mesh(a,b,i===5?6:i===6?22:12,i===5?5:i===6?16:9)).concat(extra);
 let clothFrame,lowerFrame,motion;
 const skinMatrix=new Float32Array(12);
 const faceBase=new Float64Array(models[faceMesh].v.length);
 // Face pigmentation and neck blend weights do not depend on the pose.
 {
  const w=models[faceMesh].v;
  for(let j=0;j<w.length;j+=6){
    const X=abs(w[j]),Y=w[j+1],Z=w[j+2],side=sm((X-.15)/.28),edge=-.455+.335*(.475-Z)+.128*X*X+.084*(1-sm((Z-.064)/.106)),width=.014+.020*side;
    const fade=1-sm((Y-edge+width)/(width*2)),temple=(1-sm((Z-.07)/.09))*sm((X-.32)/.16)*(1-sm((Y+.288)/.163));
    const density=max(fade,temple*.75)*sm((Z-.007+.19*(Y+.313))/.066)*sm((Math.hypot(X,Z)-.202)/.068)*(.995-.096*side);
    const shadow=1-.144*sm((Y-.178)/.182);
    const shade=max((1-sm((Y+.263)/.143))*(1-sm((Z-.016)/.099)),(1-sm((Y+.38)/.141))*(1-sm((Math.hypot(X,Z)-.194)/.158)));
    const neckLight=.49+.11*(1-sm((Y+.524)/.204));
    faceBase[j]=density;faceBase[j+1]=shadow;faceBase[j+2]=shade;faceBase[j+3]=neckLight;
    faceBase[j+4]=max(sm((Y+.537)/.285),sm((Math.hypot(X,Z)-.167)/.149))
  }
 }
 let edgeY=Infinity;
 return {api:'CPU 3D',lip(edge){edgeY=Math.round(edge*canvas.height)-1},begin(zoom,chest,hips,sweep){
  motion=sweep;
  clothFrame=chest;lowerFrame=hips;
  if(size!==canvas.width){size=canvas.width;zbuf=new Float32Array(size*size);data=ctx.createImageData(size,size)}
  scale=zoom*size*.5;zbuf.fill(-100);data.data.fill(0)
 },draw(t,k,x,y,z,c,m){
  const model=models[k],w=model.v,id=model.i,rgb=m===8?c:color(c),buf=data.data;
  const world=t,cloth=world===clothFrame,tail=tails.has(k);
  for(let j=0;j<w.length;j+=6){
   if(k===sleeve){
    const blend=sm((w[j+1]+.539)/.282);
    if(blend===1)t=world;
    else if(blend===0)t=world.elbow;
    else{
     for(let q=0;q<12;q++)skinMatrix[q]=mix(world.elbow[q],world[q],blend);
     const ratio=1/Math.hypot(skinMatrix[6],skinMatrix[7],skinMatrix[8]);
     for(let q=6;q<9;q++)skinMatrix[q]*=ratio;
     t=skinMatrix
    }
   }else if(k===faceMesh&&w[j+1]<-.252){
    const weight=faceBase[j+4];
    for(let q=0;q<12;q++)skinMatrix[q]=mix(world.cervical[q],world[q],weight);
    t=skinMatrix
   }else if(k===faceMesh)t=world;
   else if(world.calf){
    const h=w[j+1]+INSEAM,top=sm((h-.455)/.308),shank=sm((h-.151)/.21);
    if(top>=1)t=world;
    else if(shank<=0)t=world.ankle;
    else{
     for(let q=0;q<12;q++)skinMatrix[q]=mix(mix(world.ankle[q],world.calf[q],shank),world[q],top);
     if(top>0){
      const f=1/Math.hypot(skinMatrix[6],skinMatrix[7],skinMatrix[8]);
      for(let q=6;q<9;q++)skinMatrix[q]*=f
     }
     t=skinMatrix
    }
   }else if(cloth){
    const weight=sm((w[j+1]-1.047)/.34);
    if(weight<=0)t=lowerFrame;
    else if(weight>=1)t=world;
    else{
     for(let q=0;q<12;q++)skinMatrix[q]=mix(lowerFrame[q],world[q],weight);
     t=skinMatrix;
    }
   }
   let a=x*w[j],b=y*w[j+1],d=z*w[j+2];
   if(tail&&b<1.181)[b,d]=drape(a,b,d,motion);
   v[j]=size*.5+scale*(t[0]*a+t[3]*b+t[6]*d+t[9]);v[j+1]=size*.5-scale*(t[1]*a+t[4]*b+t[7]*d+t[10]-1.67);
   v[j+2]=t[2]*a+t[5]*b+t[8]*d+t[11];a=w[j+3]/x;b=w[j+4]/y;d=w[j+5]/z;
   const l=1/max(1e-7,sqrt(a*a+b*b+d*d)),u=l*(t[0]*a+t[3]*b+t[6]*d),q=l*(t[1]*a+t[4]*b+t[7]*d),n=l*(t[2]*a+t[5]*b+t[8]*d);
   const key=max(0,-.41*u+.64*q+.64*n),spec=max(0,-.28*u+.42*q+.86*n),s2=spec*spec,s4=s2*s2,s8=s4*s4,s16=s8*s8,sp=s16*s16*.38,edgeLight=1-max(0,n),rim=edgeLight*edgeLight*edgeLight;
   if(m===8){
    const U=(w[j]-c[0])/.077,V=(w[j+1]-c[1])/.089,R=Math.hypot(U,V),shine=Math.hypot(U+.32,V-.37)<.205,glow=Math.hypot(U-.45,V+.38)<.117;
    let pigment=shine?[255,255,255]:glow?[135,232,255]:R>1?[251,240,235]:R>.85||Math.hypot(U,V-.071)<.52?[23,16,31]:[46+174*cl(-V),22+104*cl(-V),27+10*cl(-V)];
    for(let h=0;h<3;h++)v[j+3+h]=pigment[h]
   }else if(m===7){
    const light=sm((key-.52)/.20),side=sm((.52*u+.42*q-.47*n-.35)/.44);
    for(let h=0;h<3;h++)v[j+3+h]=255*(rgb[h]*(.47+key*.62)+(.042+h*.022)*light+(.08+h*.039)*side+(.028+.029*h)*rim)
   }else if(m===3.25){
    const warm=cl(.45+.55*(-.4*u+.455*q+.80*n));
    const density=faceBase[j],shadow=faceBase[j+1],shade=faceBase[j+2],neckLight=faceBase[j+3]+.175*(-.52*u+.21*q+.83*n);
    for(let h=0;h<3;h++){
     const face=rgb[h]*(.54+.52*(.55*warm+.45*sm((warm-.53)/.14)))*shadow+sp*.13+.018+rim*.06;
     const neck=.904*(rgb[h]*mix(h ? .456:.7,h?(h===1?1:.943):1.046,neckLight)+.034*rim);
     v[j+3+h]=255*mix(mix(face,neck,shade),(h===1 ? .10:.128)*(.77+.42*warm),density)
    }
   }else for(let h=0;h<3;h++)v[j+3+h]=255*(m<0?rgb[h]:m>=2.5?rgb[h]*(.52+.56*(m===4 ? .38*key+.62*sm((key-.08)/.16):max(0,min(1,.42+q*.3+n*.44-u*.24))))+sp*(m===3 ? .2:m===4 ? .09:m===5 ? .18:.7)+rim*(m===5 ? .03:.057*(h+1)):m>1.5?rgb[h]*(.68+q*.33)+max(0,q-.15)*(.13+.09*h)+.1*rim:rgb[h]*(.47+.072*h+.56*key)+sp*m+rim*(.09+.16*h))
  }
  for(let j=0;j<id.length;j+=3){
   const a=id[j]*6,b=id[j+1]*6,d=id[j+2]*6,X=v[a],Y=v[a+1],u=v[b]-X,r=v[b+1]-Y,f=v[d]-X,g=v[d+1]-Y,det=u*g-r*f;
   if(det>=-.0001)continue;
   const xmin=max(0,Math.ceil(min(X,v[b],v[d]))),xmax=min(size-1,max(X,v[b],v[d])),ymin=max(0,Math.ceil(min(Y,v[b+1],v[d+1]))),ymax=min(size-1,edgeY,max(Y,v[b+1],v[d+1]));
   for(let yy=ymin;yy<=ymax;yy++)for(let xx=xmin;xx<=xmax;xx++){
    const B=((xx-X)*g-(yy-Y)*f)/det,D=((yy-Y)*u-(xx-X)*r)/det,A=1-B-D;
    if(B<0||D<0||A<0)continue;
    const iz=A*v[a+2]+B*v[b+2]+D*v[d+2],i=yy*size+xx;if(zbuf[i]>=iz)continue;
    zbuf[i]=iz;for(let h=0;h<3;h++)buf[i*4+h]=v[a+3+h]*A+v[b+3+h]*B+v[d+3+h]*D;buf[i*4+3]=255;
   }
  }
 },end(){ctx.putImageData(data,0,0)}}
}
// Forward is +Z. A gait cycle is the interval between two strikes of one foot.
// Support envelope of the actual shoe. A pitched foot rests on the lowest
// vertex of its heel, outsole or toe. Yaw leaves this height unchanged.
const contactHull=[darkSole,welt,oxford].flatMap(k=>{
 const v=raw[k].v,rows=[];
 for(let j=0;j<v.length;j+=6){
  const y=v[j+1],z=v[j+2];
  if(!rows.length||rows.at(-1)[0]!==y)rows.push([y,z,z]);
  const row=rows.at(-1);row[1]=min(row[1],z);row[2]=max(row[2],z)
 }
 return rows
});
function supportHeight(pitch){
 const c=cos(pitch),s=sin(pitch),side=s<0?1:2;
 let h=0;
 for(const pt of contactHull)h=max(h,pt[side]*s-pt[0]*c);
 return h
}
const fract=x=>x-Math.floor(x);
const pace=run=>run?3.61:1.81;
const tempo=run=>run?1.54:.985;
function curve(q,keys){
 let k=0;
 while(k<keys.length-2&&q>keys[k+1][0])k++;
 const [a,x,dx]=keys[k],[b,y,dy]=keys[k+1],u=cl((q-a)/(b-a));
 return mix(x,y,sm(u))+(b-a)*u*(1-u)*((1-u)*dx-u*dy)
}
// The planted shoe rolls from heel to ball. The ankle follows that pivot.
// During recovery, separate curves control clearance, advance and toe angle.
function stepPath(q,run,span){
 const plant=run ? .346:.616,mid=run ? .109:.282;
 const heel=run?-.094:-.218,push=run ? .872:.639;
 const roll=supportHeight;
 const pivot=(p,end)=>(1-cos(p))*(end ? .318:-.157)+.14*sin(p);
 const from=mid*span+pivot(heel,false),to=(mid-plant)*span+pivot(push,true);
 let pitch,z,y;
 if(q<=plant){
  pitch=heel*(1-sm(q/(run ? .063:.102)))+push*sm((q-(run ? .17:.456))/(run ? .176:.16));
  z=(mid-q)*span+pivot(pitch,pitch>0);
  y=roll(pitch,pitch>0)
 }else if(run){
  z=curve(q,[[plant,to,-span],[.461,-.876,0],[.602,-.593,3.72],[.775,.112,4.39],[.907,from+.146,.1],[1,from,-span]]);
  y=curve(q,[[plant,roll(push,true),0],[.541,.801,0],[.704,.646,-1.54],[.86,.394,-1.59],[.963,.199,-1.93],[1,roll(heel,false),0]]);
  pitch=curve(q,[[plant,push,0],[.503,1.463,0],[.67,1.025,-3.55],[.817,.312,-5.31],[.964,heel-.014,0],[1,heel,0]])
 }else{
  z=curve(q,[[plant,to,-span],[.675,to-.052,0],[.816,.031,4.7],[.95,from+.053,.1],[1,from,-span]]);
  y=curve(q,[[plant,roll(push,true),0],[.72,.364,0],[.848,.236,-.95],[.927,.207,-.38],[1,roll(heel,false),0]]);
  pitch=curve(q,[[plant,push,0],[.686,.715,0],[.837,.069,-5.3],[.938,-.276,0],[1,heel,0]])
 }
 return {z,clearance:max(0,y-supportHeight(pitch)),pitch}
}
function locomotion(run,clock,span,amount){
 const q=fract(clock),beat=tau*q;
 const hip=run?1.305-.072*cos(2*beat-1.8):1.35-.034*cos(2*beat-.52);
 const sway=(run ? .024:.044)*cos(beat-1.37)*amount;
 const yaw=-(run ? .095:.066)*cos(beat-.11)*amount;
 const bank=(run ? .034:.041)*cos(beat-1.34)*amount;
 const legs=[];
 let height=mix(HEIGHT,hip,amount);
 for(const d of [-1,1]){
  const ph=fract(q+(d<0 ? .5:0)),path=stepPath(ph,run,span);
  const x=d*mix(.195,run ? .123:.152,amount),y=supportHeight(path.pitch*amount)+path.clearance*amount,z=mix(-.009,path.z,amount);
  const hx=sway+d*.15*cos(yaw)*cos(bank),hy=d*.15*cos(yaw)*sin(bank);
  const hz=-d*.15*sin(yaw)-.018;
  const dx=x-hx,dz=z-hz;
  // Ease into the reach limit to prevent a snap at full extension.
  const limit=y-hy+sqrt(max(.65,(INSEAM-(run ? .009:.003))**2-dx*dx-dz*dz));
  const cushion=(run ? .036:.016)*amount+.00001;
  height=min(height,limit)-.25*cushion*cl(1-abs(limit-height)/cushion)**2;
  legs.push({x,y,z,dx,dz,hy,pitch:path.pitch*amount})
 }
 return {legs,height,yaw,bank,sway,beat}
}
// Two-bone inverse kinematics solve each knee from the planted heel or
// airborne foot. The shin can rotate independently of the shoe.
function solveLeg(root,d,leg,height){
 const {x,y,z,dx,dz,hy,pitch}=leg,dy=y-height-hy;
 const length=Math.hypot(dx,dy,dz),along=(THIGH**2-SHIN**2+length**2)/(2*length);
 const offset=sqrt(max(0,THIGH**2-along**2));
 const axis=normal([dx,dy,dz]),out=[d*.096,0,1];
 const front=normal(cross(cross(axis,out),axis)),side=normal(cross(front,axis));
 const A=[x-dx,.996+hy,z-dz],C=[x,.996+dy+hy,z];
 const B=A.map((v,k)=>v+along*axis[k]+offset*front[k]);
 function align(P,Q){
  const up=normal(diff(P,Q));
  return mul(root,[...side,...up,...cross(side,up),...P])
 }
 return [align(A,B),align(B,C),at(root,...C,0,d*.055,0),pitch]
}
// Fixed contact points are specified in floor space. Solve both knees after
// applying the weight transfer so the planted foot stays on the ground.
function plant(height,offset,yaw,bank,feet,amount){
 const sway=offset*amount;
 bank*=amount;yaw*=amount;
 let h=mix(HEIGHT,height,amount);
 const legs=[-1,1].map(d=>{
  const [lat,z0,air=0,roll=0]=feet(d);
  const x=mix(d*.195,lat,amount),pitch=roll*amount,z=mix(-.009,z0,amount);
  const y=supportHeight(pitch)+air*amount;
  const hx=sway+d*.15*cos(yaw)*cos(bank),hy=d*.15*cos(yaw)*sin(bank);
  const hz=-d*.15*sin(yaw)-.018,dx=x-hx,dz=z-hz;
  const limit=y-hy+sqrt(max(.45,(INSEAM-.007)**2-dx*dx-dz*dz));
  const cushion=.012*amount+.00001;
  h=min(h,limit)-.25*cushion*cl(1-abs(h-limit)/cushion)**2;
  return {x,y,z,dx,dz,hy,pitch}
 });
 return {legs,height:h,yaw,bank,sway}
}
const strideLength=kind=>kind==='March'?1.59:kind==='Tiptoe'?1.19:kind==='Skate'?3.96:kind==='Climb'?1.04:pace(kind==='Run');
function travelLegs(kind,clock,a){
 const toe=kind==='Tiptoe',glide=kind==='Skate',climb=kind==='Climb',phase=fract(clock),q=tau*phase;
 const waves=sin(q),weight=sin(q-.123);
 const height=toe?1.39-.029*cos(q*2):glide?1.181-.042*cos(q*2):climb?1.11-.022*cos(q*2):1.313-.044*cos(2*q-.49);
 const offset=weight*(toe ? .057:glide ? .145:climb ? .055:.068);
 return plant(height,offset,-.079*cos(q),-.038*weight,d=>{
  const t=fract(phase+(d<0 ? .5:0)),hold=climb ? .59:glide ? .521:toe ? .61:.56;
  const back=cl((t-hold)/(1-hold)),swing=sin(pi*back)**2;
  const travel=strideLength(kind)*(hold*.5-t+sm(back));
  if(climb)return [d*.216,.179+.107*swing,.33+travel,.146+.41*swing];
  if(glide)return [d*(.26+.28*sm(cl(t/hold))*(1-sm(back))),travel*.60,.243*swing,.36*swing];
  const roll=toe ? .414+.097*cos(tau*t)+.22*sin(tau*back):.047-.072*cos(tau*t)+.31*sin(tau*back);
  return [d*(toe ? .155:.183),travel+(toe ? .128:.08)*swing+.14*sin(roll),swing*(toe ? .147:.419),roll]
 },a)
}
const moves=['Idle','Wave','Walk','Run','Leap','Climb','Perch','Fly','Flip','Peek','Spin','Point','Salute','Think','Talk','Listen','Shrug','Nod','Shake','Stretch','Yawn','Sleep','Dance','Disco','Cheer','Hop','Balance','Skate','Bow','Read','Game','Scan','Surprise','Wink','Shy','Laugh','Dizzy','Tiptoe','March','Land','Conduct','Float','Side Read'];
const variants=['Easy','Bright','Curious','Bouncy','Mellow','Bold','Sneaky','Giddy'];
class KelloRig{
 static distance(kind){return strideLength(kind)}
 constructor(canvas){
  this.g=graphics(canvas);this.api=this.g.api;
  canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
  canvas.addEventListener('webglcontextrestored',()=>{this.g=graphics(canvas)});
 }
 draw({t=0,action='Idle',phase=0,variant=0,mood='',lookX=0,lookY=0,accent='#52f4ff',turn=0,tilt=0,zoom=.47,dir=1,strength=1,bank=0,spin=0,portrait=false,torso=false,legs=false,seat=false,speechLevel=null,attention=0,slipped=0,ledge=1,trick=null,handPoint=null,prop67='',stepCycle=null,stepSpan=0,pointHeight=0}={}){
 const g=this.g,draw=g.draw;
 const W='#edf5ff',N='#162142',G='#475675',D='#0a122a',B='#263562',L=accent,C='#b6ccee',F='#ffffff',H='#141b31';
 const i=variant%8,p=cl(phase),ramp=x=>cl(x)**2*(3-2*cl(x)),amp=[.82,1.1,.91,1.19,.7,1.05,.77,1.12][i],freq=[1,1.12,.9,1.17,.78,1.01,1.18,1.31][i];
 const f=t*freq,w=sin(2.73*f),sway=sin(f*1.91),u=sin(7.55*f),s=sin(11*f),wave=sin(f*9),bounce=abs(u),side=(i===2||i===4||i===7?-1:1)*dir;
 let lift=.017+.017*w,shift=0,bodyY=0,bodyX=0,bodyZ=0,hY=.055*sway+.39*lookX,hX=-.27*lookY-.04*w,hZ=.025*sway;
 let stride=0,step=0,knee=0,hip=0,arm=.088+.015*w,swing=0,elbow=.15,roll=0,raise=0,fold=0,prop='',flame=false,flat=false;
 let mouth=.83,open=0,blink=sm(1-abs(((t+.8) % 4.63)-.23)/.115),brow=0,skew=0,joy=0,wink=0,wide=0,sleepy=0,gaze=0,eyex=0;
  const a=cl(strength),vibe=(.73+.27*amp)*a;
 const isRun = action==='Run',onFoot=isRun||action==='Walk'||action==='Carry68';
 const sideRead=action==='Side Read',reading=sideRead||action==='Read';
 const sitting=reading||['Perch','Game','Sleep'].includes(action);
 const seatTurn=dir*1.404,ledgeY=.818;
 const settled=sm(a);
 let pages=null,readDX=0,readDY=0;
 const beat=sin(f*5.4),dance=4.64*f,rock=sin(dance),pulse=.5-.5*cos(2*dance);
 const rate=action==='March' ? .91:action==='Tiptoe' ? .736:action==='Climb' ? .79:.65;
 const clock=stepCycle==null?f*rate:stepCycle,rhythm=clock*tau;
 const liftOff=sm((p-.115)/.145),recover=sm((p-.715)/.176);
 const arc=liftOff*(1-recover),crouch=sin(pi*cl(p/.224))**2+.89*sin(pi*cl((p-.771)/.229))**2;
 const foldIn=sm((p-.189)/.189)*(1-sm((p-.596)/.165));
 const wavePhase=sin(7.37*f+.25),inhale=.5-.5*cos(f*2.35);
 const jumpTime=fract(f*(action==='Hop'?1.12:.932)),jRise=cl((jumpTime-.21)/.496);
 const jump=4*jRise*(1-jRise),prep=sin(pi*cl(jumpTime/.18))**2,absorb=sin(pi*cl((jumpTime-.705)/.25))**2;
 const high=sm((jumpTime-.076)/.264)*(1-sm((jumpTime-.556)/.405));
 const anticipation=prep+.87*absorb;
 let torque=0,squat=0;

 hZ+=a*[.02,-.07,.17,.06,-.08,.025,-.15,.09][i];hX+=a*[0,-.03,-.1,.03,.13,-.13,.12,-.06][i];
 lift=0;
 arm=.128+.009*w;
 switch(action){
 case 'Slip':{
  const miss=sin(pi*cl(p/.24)),pull=sm((p-.54)/.18),hang=slipped;
  arm=.36+miss;bodyZ=dir*(.25*miss-.1*hang*cos(p*17));
  bodyX=.32*pull*hang;torque=-.155*dir*hang;
  hX=-.26*hang+.2*pull;hZ=-bodyZ*.7;hY=dir*(.07+.17*hang);
  open=.68*sm((.62-p)/.17);wide=.23*hang;joy=sm((p-.76)/.14);
  squat=.145*sin(pi*cl((p-.79)/.21));break}
 case 'Interact':{
  if(!trick)break;
  const m=trick;
  squat=m.knee;bodyZ=-dir*m.lean;torque=dir*m.twist;
  bodyX=m.fold;hY=dir*(.21+.26*m.extend);hX=m.pitch;hZ=dir*m.tilt;
  open=m.open;joy=m.smile;skew=m.brow;gaze=-m.pitch*.21;
  break}
 case 'Idle':
  hY+=.085*sway;hX+=.017*sin(1.57*f);bodyZ=.021*sin(1.3*f);
  shift=.029*sin(1.3*f);torque=.024*sin(1.62*f);break;
 case 'Wave':
  raise=1.286+.068*sin(f*4.13);roll=1.38+.286*wavePhase*amp;
  hZ=.085*side;bodyZ=.033*side;torque=-.078*side;open=.24+.071*w;break;
 case 'Tiptoe':case 'March':{
  const tip=action==='Tiptoe';stride=.5*cos(rhythm);
  bodyX=tip ? .142:.013;hX=tip?-.121:-.04;hY+=tip ? .168*sin(rhythm*.5):0;
  arm=tip ? .52:.161;elbow=tip ? .77:.414;torque=.163*cos(rhythm);break}
 case 'Walk':case 'Run':break;
 case 'Leap':
  squat=.215*crouch;bodyX=.23*crouch+.079*arc;hX=-.135*arc;torque=.162*foldIn*side;
  arm=.139+1.02*arc;elbow=.164+.366*arc;open=.411*arc;break;
 case 'Flip':
  knee=1.1*crouch+1.86*foldIn;hip=.56*crouch+1.406*foldIn;
  lift=-.186*crouch;bodyX=tau*sm((p-.201)/.566);hX=.218*foldIn;
  arm=.153+.516*arc;fold=1.189*foldIn;elbow=.206+.974*foldIn;blink=foldIn*.56;break;
 case 'Land':{
  const impact=sm(p/.217)*(1-sm((p-.22)/.659));
  squat=.256*impact;bodyX=.336*impact;hX=-.113*impact;arm=.132+.762*impact;
  elbow=.159+.282*impact;break}
 case 'Climb':
  bodyY=dir*2.53;bodyX=.088;hY=.23*side;hX=-.248+.045*sin(rhythm);
  torque=-.12*cos(rhythm);break;
 case 'Side Read':case 'Perch':case 'Read':case 'Game':case 'Sleep':{
  const perch=action==='Perch',sleep=action==='Sleep',read=reading;
  hip=1.476;stride=(sleep ? .007:perch ? .049:.019)*sin(3.15*f);
  knee=1.454;step=(perch ? .306:sleep ? .021:.128)*sin(3.15*f-.53);
  bodyX=perch ? .037:sleep ? .159:.087;
  hX=perch?-.073+.067*sway:sleep ? .232+.026*w:read ? .266:.202;
  hY+=perch ? .273*sway:read ? .084*sin(3.78*f):.038*sway;
  if(sleep){sleepy=1;hZ=.155*side;mouth=.04;bodyX+=.019*w}
  if(read||action==='Game'){prop=read?'Read':action;gaze=-.128;if(!read){mouth=.16;skew=.048*u;bodyZ=.045*sway}}
  break}
 case 'Float':case 'Fly':
  flame=true;lift=.146+.086*sin(2.84*f);arm=.653+.147*sway;hip=-.145;stride=.091*sway;
  knee=.304;step=-.106*sway;bodyX=.107+.042*w;hX=-bodyX;elbow=.325;
  if(action==='Fly'){raise=2.38;bodyZ=-side*.271;bodyX=.294;hX=-.23;torque=-.128*side;stride=.17+.055*w;knee=.395;step=-.202*side}break;
 case 'Peek':hZ=.154*side;hY=.176*side+.127*sway;hX=-.077;bodyX=.14;wide=.087;break;
 case 'Spin':bodyY=side*tau*sm((p-.077)/.846);arm=.131+1.34*sin(pi*p)**2;
  torque=.167*side*sin(tau*p);elbow=.157+.366*sin(tau*p)**2;squat=.069*sin(tau*p)**2;joy=1;break;
 case 'Point':raise=1.456+.046*w+pointHeight;hX=-.33*pointHeight;gaze=.064*pointHeight;hY=.563*dir;hZ=-.085*dir;bodyY=.198*dir;skew=.05;break;
 case 'Salute':hX=.126;hY=side*.051;hZ=.068*side;bodyY=.103*side;break;
 case 'Think':hY=.088*side;hZ=.096*side;hX=.077;skew=.092;gaze=.014;mouth=.03;break;
 case 'Talk':
  open=.482+.246*sin(13.86*f)+.146*sin(21.16*f);hX+=.059*beat;bodyZ=.047*sway;torque=.087*sway;break;
 case 'Listen':hZ=.142*side;hY=-.135*side;bodyX=.074;wide=.092;break;
 case 'Shrug':hZ=.092*side;skew=.098;mouth=-.031;bodyX=-.053*inhale;break;
 case 'Nod':hX=.258*sin(4.49*f-.63)+.056;bodyX=.053*sin(4.49*f-.88);joy=.356;break;
 case 'Shake':hY=.472*sin(5*f);hZ=.048*sin(5*f-.43);mouth=-.289;break;
 case 'Stretch':arm=1.697+.707*inhale;hX=-.227*inhale;elbow=.44-.273*inhale;bodyZ=.089*sway;joy=.88;break;
 case 'Yawn':mouth=.017;open=sin(pi*p)**2;hX=-.16*open;blink=max(blink,sm(open/.68));hZ=.054*side;break;
 case 'Dance':case 'Disco':case 'Conduct':{
  const c=action==='Conduct';
  squat=(c ? .029:.09)+pulse*(c ? .024:.092);
  torque=(c ? .097:.272)*cos(dance-.47);bodyZ=(c ? .049:.148)*rock;hZ=-bodyZ*.7;
  hX+=.052*sin(2*dance);joy=c?0:.839;mouth=c ? .187:.92;
  if(action==='Disco'){wink=.92*max(0,rock)**2;joy=.38}break}
 case 'Cheer':case 'Hop':
  squat=.155*anticipation;bodyX=.16*anticipation;arm=.173+(action==='Cheer'?2.047:.87)*high;
  elbow=.185+(action==='Cheer' ? .84:.313)*(1-high);joy=.864;open=.577*high;break;
 case 'Balance':bodyZ=-.198*side+.036*w;bodyX=.167;arm=1.41;hZ=-bodyZ*.87;hX=-.12;squat=.05;break;
 case 'Skate':bodyX=.375+.041*cos(2*rhythm);bodyZ=.171*sin(rhythm);hX=-.283;
  torque=.299*cos(rhythm);arm=.659;elbow=.59;break;
 case 'Bow':{const bow=sm(p/.359)*sm((1-p)/.359);bodyX=.513*bow;hX=.261*bow;fold=.229*bow;
  elbow=.093;blink=max(blink,bow);break}
 case 'Scan':hY=.754*sway;hX=.159*sin(3.17*f);torque=.132*sin(1.91*f-.37);skew=.066;mouth=.117;break;
 case 'Surprise':wide=.252;open=.865+.107*w;mouth=0;hX=-.168;bodyX=-.097;break;
 case 'Wink':wink=sm((sin(3.51*f)+.57)/.96);hZ=.119*side;break;
 case 'Shy':hX=.167;hZ=.147*side;gaze=-.049;bodyZ=.044*side;break;
 case 'Laugh':open=.723+.191*beat;joy=1;hX=-.107+.088*s;bodyX=.114+.081*u;break;
 case 'Dizzy':bodyZ=.141*beat;arm=1.073;elbow=.344;hZ=.223*w;hY=.171*sway;shift=.095*beat;
  mouth=0;open=.58;eyex=1;break;
 }
 if(i===1)open=max(open,.39);if(i===2)skew+=.057;if(i===3)lift+=.021*beat*beat;if(i===4)sleepy=.38;if(i===5)brow=-.024;if(i===6){skew-=.062;hY+=.12*side}if(i===7){joy=max(joy,.85)}
 // Keep face-adjacent gestures aligned even when the pointer moves.
 if(['Salute','Think','Yawn','Listen'].includes(action)){
  hX+=.029*lookY;
  hY+=(action==='Yawn'?-.33:.025)*lookX;
  if(i===6)hY-=.12*side;
  const bias=action==='Listen' ? .154*side:action==='Salute'?-.053*side:0;
  hZ=mix(hZ,bias,.73);hX=mix(hX,action==='Think' ? .081:action==='Salute' ? .144:action==='Listen'?0:-.18*open,.69);
 }
 if(reading){
  // Page, hand and eye targets are all expressed in the torso's local space.
  // Gaze can lift toward the cursor without moving the page grips.
  if(sideRead){
   hip=1.548;stride=dir*(pi*.75-hip)*.5;hip+=abs(stride);
   bodyY=seatTurn*a*(3-2*a);torque=-dir*.116;
   bodyX=.076+.011*sin(1.57*f);
  }
  const row=fract(f*.856),line=fract(f*.214);
  const across=sm(row/.831)-sm((row-.831)/.169);
  const down=sm(line/.876)-sm((line-.876)/.124);
  const by=(sideRead?1.793:1.681)+.012*sin(f*2.04);
  const bz=(sideRead ? .851:.811)+.012*sin(1.52*f-.85);
  const ey=.191+.978*.004,ez=.047+.923*(fz(.212,.004)+.019);
  let pitch=.61;
  for(let n=0;n<6;n++){
   const eyeY=2.306+ey*cos(pitch)-ez*sin(pitch);
   const eyeZ=-.047+ey*sin(pitch)+ez*cos(pitch);
   pitch=Math.atan2(eyeY-by,bz-eyeZ)-.214;
  }
  const aimY=2.306+ey*cos(pitch)-ez*sin(pitch);
  const aimZ=-.047+ey*sin(pitch)+ez*cos(pitch);
  const tiltPage=Math.atan2(aimY-by,bz-aimZ);
  pages=at(unit,0,by,bz,tiltPage);
  hX=pitch+.038*(down-.5);hZ=.014*sin(1.446*f);
  hY=.107*(across-.5)+.031*sin(f*1.025);
  readDX=.033*(across-.5);readDY=-.016-.009*(down-.5);
  blink=max(blink,.86*sm((line-.942)/.026)*sm((1-line)/.032));
  if(i===7)joy=.36;
  if(i===1)open=.064;
  lift=0;
 }
 if(attention>0){
  // Eyes stay responsive even when the hands and book are constrained.
  const focus=cl(attention);
  const yaw=reading?cl(.38*lookX-.28*dir,-.59,.59):cl(.63*lookX-.18*turn,-.72,.72);
  hY=mix(hY,yaw,focus*(reading ? .72:.85));
  hX=mix(hX,-.34*lookY,focus*(reading ? .71:.86));
  if(!sitting&&!onFoot&&!trick&&action!=='Slip'&&action!=='Climb')torque+=.16*lookX*focus;
  if(reading){readDX=mix(readDX,.045*lookX,focus);readDY=mix(readDY,.028*lookY,focus)}
  gaze*=1-focus
 }
 if(mood==='Happy')joy=1;if(mood==='Sleepy')sleepy=1;if(mood==='Wow'){open=1;mouth=0;wide=.22}if(mood==='Focus'){mouth=.03;brow=-.04;joy=0;sleepy=0}
 // Distribute the tilt between the pelvis and the rib cage. The shirt,
 // tie and blazer use the same skin weights through the abdomen.
 const cycle=stepCycle==null?f*tempo(isRun):stepCycle;
 const gait=onFoot?locomotion(isRun,cycle,stepSpan||pace(isRun),a):null;
 const standing=!sitting&&!['Climb','Flip','Fly','Float'].includes(action);
 let poseLegs=gait;
 if(['Tiptoe','March','Skate','Climb'].includes(action))poseLegs=travelLegs(action,clock,a);
 else if(!gait&&standing){
  let feet=d=>[d*.195,-.009],height=HEIGHT-squat,yaw=0,bankHip=0;
  if(['Dance','Disco','Conduct'].includes(action)){
   const conduct=action==='Conduct';
   const amp=conduct ? .34:1;
   shift=rock*.117*amp;bankHip=-.046*rock*amp;yaw=.142*cos(dance)*amp;
   feet=d=>{
    const roll=amp*.31*max(0,-d*rock)**2;
    return [d*(conduct ? .222:.261),d*.043+.14*sin(roll),0,roll]
   }
  }else if(action==='Slip'){
   const pull=sm((p-.53)/.21);
   feet=d=>[d*(.212+.08*slipped),slipped*(.36*d*sin(p*21)-.12),slipped*(d===dir ? .09+.54*pull:.28+.13*sin(p*25)),slipped*(.48+.26*d*sin(p*25))]
  }else if(action==='Interact'&&trick){
   shift=dir*trick.lean*.43;
   feet=d=>[d*(.201+trick.knee*.36),d*dir*.07*trick.extend,0,d===dir?0:trick.heel]
  }else if(action==='Balance'){
   shift=side*(.174+.021*sin(2.37*f));bankHip=-side*.046;
   feet=d=>d===side?[d*.186,-.037]:[d*.347,-.734+.056*beat,.387+.048*w,.824];
  }else if(action==='Spin'){
   const u=sm(p/.24)*sm((1-p)/.24);
   feet=d=>d===side?[side*mix(.195,.006,u),-.009,.0,.158*u]:[d*.234,-.009-.303*u,.277*u,.41*u];
  }else if(action==='Leap'){
   feet=d=>[d*.183,d*side*(.04+.321*foldIn),(.32+(d===side ? .249:.078))*foldIn,(d===side ? .08:.59)*foldIn];
  }else if(action==='Cheer'||action==='Hop'){
   const l=action==='Hop'?1:.74;
   height+=jump*.249*l;
   feet=d=>[d*(.195+.07*jump),-.009-jump*(d===side ? .245:.142),jump*(.427*l+.055),jump*.41];
  }
  poseLegs=plant(height,shift,yaw,bankHip,feet,a)
 }
 const drive=gait?cos(gait.beat+(isRun ? .28:.12)):0;
 if(gait){
  const rhythm=sin(gait.beat*2);
  lift=gait.height-HEIGHT;shift=gait.sway;
  bodyX=isRun ? .217+.021*rhythm:.058+.009*rhythm;
  bodyZ=(isRun?-.027:-.024)*sin(gait.beat);
  hX+=(isRun?-.174:-.047)-.016*rhythm;
  hY-=.042*drive;hZ-=.024*sin(gait.beat);
  arm=isRun ? .155:.109;elbow=isRun?1.336:.289
 }
 const airborne=['Flip','Fly','Float'].includes(action);
 const moving=action==='March'||action==='Tiptoe';
 const breathe=.009*sin(2.15*f)*a;
 const bend=airborne?0:bodyX*a,lean=airborne?0:bodyZ*vibe;
 const twist=(gait?(isRun ? .135:.077)*drive*a-gait.yaw:torque*a)-(poseLegs&&!gait?poseLegs.yaw:0);
 const anchor=at(unit,poseLegs?poseLegs.sway:shift*a,1.67+(poseLegs?poseLegs.height-HEIGHT:lift*a),0,tilt,turn,bank);
 const unwind=ang=>a===1?ang:(ang-tau*Math.round(ang/tau))*a;
 const core=at(anchor,0,0,0,action==='Flip'?unwind(bodyX):bodyX*a-bend,(action==='Spin'?unwind(bodyY):bodyY*a)+spin,bodyZ*vibe-lean);
 const lowerRoot=at(core,0,-(1.67+FLOOR*.5),0);
 const pelvis=poseLegs?at(at(lowerRoot,0,.996,0,0,poseLegs.yaw,poseLegs.bank),0,-.996,0):lowerRoot;
 const spine=at(pelvis,0,1.174,0,bend+breathe,twist,lean-(poseLegs?poseLegs.bank:0));
 const base=at(spine,0,-1.174,0);
 const joint=y=>pelvis.map((e,i)=>mix(e,base[i],sm((y-1.047)/.34)));
 if(portrait||torso||legs){
  const target=legs?at(lowerRoot,0,.402-(gait?lift:0),0):at(base,0,torso?1.409:2.495,0);
  for(const part of new Set([base,pelvis,lowerRoot])){
   part[9]-=target[9];part[10]+=1.67-target[10]
  }
 }
 const part=(P,k,x,y,z,r,b,c,T,m=.45,rx=0,ry=0,rz=0)=>draw(at(P,x,y,z,rx,ry,rz),k,r,b,c,T,m);
 const solved=poseLegs?poseLegs.legs.map((leg,i)=>solveLeg(lowerRoot,i?1:-1,leg,poseLegs.height)):null;
 const sweep=[-1,1].map((d,i)=>{
  if(!solved)return (hip+stride*d*amp)*a;
  const up=solved[i][0];
  const dot=r=>up[3]*lowerRoot[r]+up[4]*lowerRoot[r+1]+up[5]*lowerRoot[r+2];
  return -Math.atan2(dot(6),dot(3))
 });
 g.begin(zoom*(portrait||torso||legs?1:FRAME),base,pelvis,sweep);
 // One 3D rig, with the ledge occluding the body behind the grip.
 const hanging=action==='Slip'&&ledge<1;
 if(hanging)g.lip(ledge);
 const skinLit='#bd8063',charcoal='#111320',hair='#191723',suit='#202f5a',lapel='#354977',white='#f6f6f1',fabric='#8e99ae',black='#0d1020',gold='#ffcd53';
 const show=(P,k,c,m=4,x=1,y=1,z=1)=>draw(P,k,x,y,z,c,m);
 
 function badge(P,sz=1){
  show(P,badgeShield,gold,1,sz,sz,1);show(P,badgeInset,'#101933',.22,sz,sz,1);
  function letter(x,y,rx,ry,rz=0){part(P,2,x*sz,y*sz,.009,rx*sz,ry*sz,.004,L,-1,0,0,rz)}
  letter(-.075,.006,.009,.047);letter(-.044,.025,.036,.009,.77);letter(-.044,-.014,.036,.009,-.80);
  letter(.012,.006,.009,.047);for(let j=-1;j<=1;j++)letter(.041,.006+.039*j,.033,.008);
  for(let j of [-1,1])letter(.075,.006+.02*j,.009,.016);
  part(P,0,0,-.064*sz,.012,.01*sz,.006*sz,.005,gold,-1);
 }
 // The waistband and hip yoke join both legs underneath the open coat.
 // In free space a slim bench supports the seated figure. On a card the
 // existing top edge serves as the seat, so there is no second platform.
 if(sideRead&&seat&&a>.43){
   const rise=max(.003,sm((a-.43)/.57));
   const pad=at(lowerRoot,0,FLOOR+(ledgeY-FLOOR)*rise,0,0,-bodyY*a,0);
   for(let k=0;k<9;k++)pad[k]*=rise;
   part(pad,2,dir*.328,-.069,-.324,1.056,.069,.544,'#405581',4);
   part(pad,2,dir*.328,-.115,-.324,1.055,.011,.543,L,-1);
   part(pad,2,dir*.328,-.183,-.324,1.024,.061,.524,'#1b2848',4);
   for(let j of [-1,1]){
    part(pad,2,dir*.328+.795*j,-.693,-.324,.087,.48,.356,'#283961',4);
    part(pad,2,dir*.328+.795*j,-1.129,-.324,.088,.012,.359,L,-1)
   }
   part(pad,2,dir*.328,-1.176,-.324,1.015,.029,.47,'#1a2648',4)
 }
 else if(sitting&&seat&&a>.46){
   const rise=max(.004,sm((a-.46)/.54));
   const stool=at(lowerRoot,0,-.388+1.206*rise,-.082-.16*(1-rise));
   for(let k=0;k<9;k++)stool[k]*=rise;
   part(stool,1,0,-.056,0,.542,.074,.314,'#334478',4);
   part(stool,1,0,-.089,0,.545,.013,.318,L,-1);
   part(stool,1,0,-.144,0,.492,.048,.297,'#141b36',4);
   part(stool,3,0,-.646,-.044,.101,.471,.109,'#253463',6);
   part(stool,3,0,-1.143,-.044,.433,.057,.353,'#2c3a67',4);
   part(stool,3,0,-1.158,-.044,.431,.008,.354,L,-1)
  }
 show(base,hips,fabric);show(base,flySeam,'#63708c');show(base,belt,'#141421');
 part(pelvis,2,0,1.091,.2,.064,.035,.008,'#c9a258',.46);
 part(pelvis,2,0,1.091,.207,.054,.026,.006,'#1c1c29',4);
 part(pelvis,2,.036,1.091,.213,.023,.004,.004,'#f6c96c',.46);
 show(base,shirt,'#e7ebf9');
 show(base,lining,'#131e3b');show(base,coat,suit);show(base,bottomFold,'#142344');
 show(base,neckBand,"#e9edfa");
 part(base,3,0,1.953,0,.155,.032,.159,black,.4);
 part(base,3,0,1.965,0,.158,.009,.163,L,-1);
 show(base,tie,'#151420');show(base,knot,'#1e1b2a');
 tieStripe.forEach((k,i)=>show(base,k,i===1?'#d5343a':'#ffcd57',-.9));
 const pin=at(base,0,1.412,tieZ(0,1.412)+.013,.17);
 part(pin,1,0,0,0,.031,.032,.006,gold,.38);
 part(pin,1,0,0,.005,.023,.025,.005,'#473520',.35);
 part(pin,2,0,0,.01,.005,.019,.003,gold,-1);
 for(let j=-1;j<=1;j++)part(pin,2,0,.009*j,.011,.015,.0023,.002,gold,-1);
 for(let i=0;i<2;i++){
  const d=i*2-1,cut=facings[i];
  show(base,cut.hem,'#152446');show(base,cut.piping,'#40527d');
  show(base,cut.facingIn,'#213159');show(base,cut.facingOut,'#263961');show(base,cut.facingTop,'#27385e');
  show(base,cut.lapel,'#354b7d');show(base,cut.seam,'#6074a2');show(base,cut.notch,'#121d36');
  show(base,cut.tip,'#2d416f');show(base,cut.roll,"#d0dcef");show(base,cut.collar,"#fcfaff");show(base,cut.collarEdge,"#a5b4ce");
  show(base,cut.dart,'#1a274f');show(base,cut.pocket,'#2a3e6b');show(base,cut.welt,'#495c87');
  const y=1.222-i*.151,x=-openEdge(y)-.027;
  const [by,bz]=drape(x,y,jz(x,y)+.007,sweep);
  const button=at(joint(y),x,by,bz,0,-.19,0);
  part(button,0,0,0,0,.023,.023,.009,'#10172d',4);
  part(button,0,0,0,.008,.017,.017,.006,'#384567',.67);
 }
 show(base,emblemOuter,'#ffce63',-.98);
 show(base,emblemInner,'#0c1832',-.98);
 for(const stroke of stitch)show(base,stroke,L,-1);
 for(const stripe of trousersStripe)show(base,stripe,'#a9b6c9');
 // A recessed power pack with vents that open for flight.
 part(base,2,0,1.478,-.24,.242,.25,.067,'#12203f',.5);
 part(base,1,0,1.492,-.295,.213,.223,.029,'#324878',.65);
 const rear=at(base,0,1.523,-.327,0,pi,0);
 badge(rear,1.47);
 for(let i=0;i<3;i++)part(base,1,0,1.293+i*.029,-.32,.115-i*.017,.009,.011,i?black:L,i ? .4:-1);
 for(let d of [-1,1]){
  part(base,3,d*.222,1.399,-.248,.071,.212,.089,'#414f72',.69);
  part(base,3,d*.222,1.24,-.248,.073,.017,.09,L,-1);
  part(base,3,d*.222,1.164,-.248,.059,.046,.074,D);
  if(flame){
   part(base,0,d*.222,.969,-.248,.061,.233+.06*w,.059,L,-1);
   part(base,0,d*.222,1.002,-.248,.042,.16+.04*w,.047,F,-1)
  }
 }
 for(let d of [-1,1]){
  const active=d===(action==='Point'?dir:side);
  const waveHand = active&&(action==='Wave'||action==='Wink');
  const pointing=(active&&['Point','Disco'].includes(action))||(action==='Conduct'&&active);
  const climbing=action==='Climb';
  const pump=d*drive,lead=d*cos(rhythm);
  let elev=active&&raise?raise:arm;
  let armPitch=gait?((isRun ? .409:.105)+(isRun ? .666:.414)*pump*(.86+.14*amp)):-(.036+fold);
  let flexion=elbow-(gait?(isRun ? .106:.098)*pump:0),sweepArm=active?roll:0;
  let gripLock=0,goal=null,toward=null,palm=null,grip=null,pole=[d*.78,-.86,-.19],raiseSh=0,protract=0;
  function aim(x,y,z,tip,normal,curve,bend){
   goal=[d*x,y,z];toward=[d*tip[0],tip[1],tip[2]];palm=[d*normal[0],normal[1],normal[2]];
   grip=curve;if(bend)pole=[d*bend[0],bend[1],bend[2]]
  }
  switch(action){
  case 'Slip':{
   const fixed=d===dir,grab=fixed?sm((p-.115)/.14):sm((p-.416)/.173);
   gripLock=hanging?sm((p-(fixed ? .208:.494))/(fixed ? .081:.116))*(1-sm((p-.715)/.122)):0;
   raiseSh=.113*slipped*grab;
   const y0=mix(2.31,1.01,sm((p-.63)/.243));
   aim(mix(.895+.12*sin(p*25),.755,grab),mix(1.46+.29*cos(p*25),y0,grab),.335,[.04,.58,.82],[.025,-1,.2],.12+.60*gripLock,[.89,-.48,-.43]);
   if(gripLock>0){
    // Convert the fixed point at the top of the card to shoulder coordinates.
    const w=[d*.737,1.67-(ledge-.50)/(zoom*FRAME*.5)+.015,.345];
    const delta=diff(w,base.slice(9));
    for(let axis=0;axis<3;axis++){
     const i=axis*3;
     goal[axis]=mix(goal[axis],base[i]*delta[0]+base[i+1]*delta[1]+base[i+2]*delta[2],gripLock)
    }
   }
   break}
  case 'Interact':if(trick){
   const m=trick;
   if(d===dir){
    raiseSh=m.height>1.85 ? .082:0;protract=.066;
    aim(m.width,m.height,m.depth,[.82,m.height-1.57,.24],[.14,-.15,-1],m.grip,[.83,-.93,-.33])
   }else{
    aim(m.otherX,m.otherY,.36,[.16,m.otherY-1.57,.76],[-.8,.26,.17],.28,[.91,-.43,-.25])
   }
   break
  }break;
  case 'Project':
   if(active){const sweep=sin(pi*p)**2;aim(.71+.18*sweep,1.54+.11*w+.41*sweep,.30,[.85,.15,.16],[0,1,0],.09,[.54,-.78,-.11])}
   break;
  case 'Tidy':if(prop67==='cloth'&&active)aim(.142+.088*sin(6*pi*p),1.648+.067*cos(6*pi*p),.395,[0,.21,.96],[-1,0,.08],.49);
   else aim(.245-.105*sin(pi*p),1.7-.42*p,.37,[.05,-.89,.3],[.01,0,-1],.28);break;
  case 'Catch':if(active)aim(.56,1.5+.5*sin(pi*p),.34,[.64,.12,.4],[0,1,0],p<.54?.12:.51);break;
  case 'Carry68':aim(.52,1.345+.043*sin(7*f),.656,[.01,.05,1],[-1,.32,0],.45);break;
  case 'Walk':elev=.141;break;
  case 'Run':elev=.17;break;
  case 'Idle':armPitch+=.024*d*sin(2.32*f);break;
  case 'Wave':if(active){raiseSh=.034;armPitch=-.256;flexion=.094}break;
  case 'Point':if(active){
   if(prop67==='phone')aim(.61,2.04,.82,[.04,1,.05],[-1,.02,0],.44);
   else if(prop67==='chalk')aim(.46+.14*w,2.29+.11*sin(8*f),.69,[.16,.12,1],[0,1,0],.54);
   else if(prop67==='spanner')aim(.445,1.24+.16*sin(7*f),.63,[.05,.75,.2],[-1,0,0],.54);
   else{raiseSh=.045;armPitch=-.147;flexion=.064}
  }break;
  case 'March':armPitch=.597*lead+.061;flexion=.404-.247*lead;grip=.44;break;
  case 'Tiptoe':armPitch=.367*lead-.171;flexion=.921-.195*lead;elev=.381+.071*lead;grip=.162;break;
  case 'Leap':armPitch=.562*crouch-.446*arc-d*side*.245*arc;flexion=.18+.44*arc;break;
  case 'Flip':armPitch=.569*crouch-.958*foldIn;flexion=.176+.961*foldIn;elev=.151+.257*foldIn;grip=.221+.29*foldIn;break;
  case 'Climb':{
   const q=fract(clock+(d===1 ? .5:0)),back=cl((q-.567)/.433),regrip=sin(pi*back)**2;
   const y=2.014+1.04*(.2835-q+sm(back));
   raiseSh=.05+.046*cos(tau*q);protract=.053;
   aim(.517+.071*regrip,y,.604-.1*regrip,[.045,.98,.135],[.04,-.18,1],.084+.132*regrip,[.61,-.47,-.91]);break}
  case 'Perch':
   aim(.502,.952,-.023,[-.031,-.341,.96],[-.101,-1,-.07],.131,[.47,-.14,-.77]);break;
  case 'Side Read':case 'Read':{
   // Grip near the outside of the page block. Transform the wrist and
   // the spread of the fingers by the very same rotation as the paper.
   const P=at(pages,.493,-.105,-.197);
   aim(P[9],P[10],P[11],[-.114,pages[7],pages[8]],[-1,.024,.018],.536,[.72,-.94,-.37]);
   protract=.044;
   break}
  case 'Game':aim(.395,1.404+.015*d*sin(4.68*f),.487,[-.236,-.073,1],[-1,.059,0],.55+.027*sin(11*f+d));break;
  case 'Sleep':aim(.237,1.296,.322,[-.45,-.155,.89],[-.17,-.99,-.09],.141);break;
  case 'Think':
   if(active)aim(.254,1.913,.533,[-.201,.985,.143],[-.71,.21,-.68],.448,[.084,-1,-.186]);
   else aim(.085,1.437,.438,[-1,.198,.055],[.19,1,-.33],.197);
   break;
  case 'Listen':
   if(active){raiseSh=.059;aim(.776,2.29,.059,[-.154,.946,-.371],[-1,-.16,.107],.125,[.943,-.58,.245])}break;
  case 'Salute':
   if(active){raiseSh=.109;protract=.121;
    aim(.601,2.423,.435,[-.598,.888,.372],[.05,-.19,1],.025,[.91,-.624,-.265])}break;
  case 'Yawn':
   if(active){protract=.069;aim(.104,2.07,.591,[-.282,.96,.186],[-.18,.14,-1],.132,[.55,-1,.13])}
   else{elev=.143+.219*open;armPitch=.247*open;flexion=.191+.192*open}break;
  case 'Wink':if(active){raiseSh=.046;aim(.834,2.003+.032*w,.309,[.21,.98,.08],[-.061,-.01,1],.068)}break;
  case 'Shy':aim(.167+.009*sway,1.355+.031*w,.424,[-.376,.517,.77],[-1,-.05,-.08],.262);break;
  case 'Peek':aim(.407,1.818+.017*d*w,.469,[.044,.97,.203],[0,-.173,1],.079);break;
  case 'Shrug':
   raiseSh=.037+.064*inhale;aim(.854,1.741+.161*inhale+.027*d*w,.431,[.541,.404,.932],[-.18,1,-.189],.101);break;
  case 'Talk':{
   const amount=.5+.5*sin(3.9*f+d*1.42);
   aim(.42+.142*amount,1.323+.238*amount,.47+.164*amount,[-.194,.23+.421*amount,.91],[-.71,.641,-.02],.12);
   break}
  case 'Laugh':if(active)aim(.197,1.289+.026*u,.381,[-.925,.092,.331],[-.21,-.189,-.96],.181);
   else{armPitch=.012+.083*beat;flexion=.379+.104*beat}break;
  case 'Surprise':raiseSh=.048;
   aim(.568+.024*d*w,1.774+.056*beat,.541,[.184,.91,.387],[0,-.326,.95],.044);break;
  case 'Dance':
   elev=.681+.352*d*rock;armPitch=-.224+.318*d*cos(dance);flexion=.859+.258*d*rock;
   sweepArm=.382+.271*d*sin(dance-.63);grip=.35+.103*cos(dance);break;
  case 'Disco':
   if(active){elev=1.49+.778*rock;flexion=.216;armPitch=-.239;sweepArm=.154;raiseSh=.088*max(0,rock)}
   else aim(.466,1.221+.038*rock,.195,[-.461,-.829,.29],[-1,.17,-.176],.214,[1,.14,-.09]);
   break;
  case 'Conduct':{
   const q=dance*1.187-(active?0:.82);
   const x=active ? .497+.157*sin(q):.62+.13*cos(q*.5);
   const y=active?1.599+.201*cos(q)+.057*sin(2*q):1.472+.143*sin(q*.5);
   aim(x,y,.624+.039*sin(q),[active ? .167:.516,active ? .594+.36*cos(q-.459):.26,.907],[-.768,active?-.62:.57,-.22],active ? .45:.178);break}
  case 'Balance':elev=1.427+.124*d*side+.127*d*beat;armPitch=-.139+.206*d*sway;flexion=.219;grip=.09;break;
  case 'Skate':elev=.484+.316*lead;armPitch=.034+.846*lead;flexion=.59-.38*lead;grip=.291;break;
  case 'Spin':armPitch=-.214*sin(pi*p);grip=.157;break;
  case 'Stretch':armPitch=-.116;raiseSh=.093*inhale;break;
  case 'Fly':if(active){raiseSh=.077;armPitch=-.362;flexion=.058}else{armPitch=.45;flexion=.272}break;
  case 'Float':armPitch=.144+.076*d*w;flexion=.392+.08*w;break;
  case 'Cheer':raiseSh=.098*high;sweepArm=.447*(1-high);armPitch=-.197-.226*(1-high);break;
  case 'Hop':armPitch=.69*anticipation-.62*high;flexion=.205+.331*high;break;
  case 'Land':armPitch=-.207*sm(arm);break
  }
  const from=[d*(.426+.023*raiseSh),1.684+raiseSh*a,-.024+protract*a];
  const sh=at(base,...from);
  let upper=at(sh,0,0,0,mix(-.036,armPitch,a),0,d*mix(.133,elev,a));
  let lower=at(upper,0,-.398,0,-mix(.15,flexion,a),0,d*a*sweepArm);
  if(goal){
   const t=sm(a);
   const end=[d*.535,.88,.067],high=goal[1]>1.73;
   const target=goal.map((v,i)=>mix(end[i],v,t));
   target[2]+=(high ? .31:.104)*4*t*(1-t);
   target[0]+=d*(high ? .073:.035)*4*t*(1-t);
   [upper,lower]=reach(base,from,target,pole)
  }
  const armY=upper.slice(3,6),foreY=lower.slice(3,6);
  const hinge=cross(armY,foreY);
  const armX=Math.hypot(...hinge)<.00002?upper.slice(0,3):normal(hinge);
  const clothArm=[...armX,...armY,...cross(armX,armY),...upper.slice(9)];
  clothArm.elbow=at([...armX,...foreY,...cross(armX,foreY),...lower.slice(9)],0,.398,0);
  show(clothArm,sleeve,suit);
  part(lower,3,0,-.364,0,.115,.034,.123,white,4);
  part(lower,3,0,-.403,0,.098,.023,.1,black,.44);
  part(lower,3,0,-.409,0,.099,.011,.104,d===1?'#141826':gold,.68);
  const spread=(waveHand ? .122:['Shrug','Surprise','Cheer'].includes(action) ? .095:['Stretch','Talk','Balance'].includes(action) ? .06:action==='Salute'?0:.014)*a;
  // The back of the hand carries the watch. The palm faces the leg
  // at rest and rolls up as the arm opens for a greeting.
  let rotation=-d*1.527,cant=0,flex=-.041;
  if(waveHand){rotation=0;cant=d*(.272+.102*sin(f*7.37-.237));flex=.165}
  else if(pointing){rotation=-d*.35;cant=d*(action==='Point' ? .136:.058);flex=.104}
  else if(action==='Stretch'||action==='Cheer')rotation=-d*.727;
  else if(action==='Balance'||action==='Skate'||action==='Spin'){rotation=-d*1.558;flex=-.021}
  else if(isRun){rotation=-d*1.399;flex=-.088}
  const pivot=at(lower,0,-.418,0);
  let hand=at(pivot,0,0,0,mix(-.041,flex,a),mix(-d*1.527,rotation,sm(a)),cant*a);
  if(goal){
   const t=sm(a),u=1-t;
   const start=[.126*d,-.974,.18],through=[d*.264,-.075,1.19];
   const aim=normal(toward).map((v,i)=>u*u*start[i]+2*t*u*through[i]+t*t*v);
   const guide=normal(palm).map((v,i)=>mix([-d,0,.035][i],v,t));
   // Keep the palm within the wrist's range when passing the elbow.
   const forward=lower.slice(3,6).map((_,i)=>-(base[3*i]*lower[3]+base[3*i+1]*lower[4]+base[3*i+2]*lower[5]));
   const finger=normal(aim),cosine=finger.reduce((s,v,i)=>s+v*forward[i],0);
   const angle=Math.acos(cl(cosine,-1,1)),limit=.981;
   const mixIn=angle<limit?0:sin(angle-limit)/(sin(angle-limit)+sin(limit));
   hand=orientHand(base,finger.map((v,k)=>mix(v,forward[k],mixIn)),guide);
   if(gripLock>0){
    const forward=normal([.016*d,.22,1]),down=normal([0,-1,.22]);
    const fingers=normal(forward.map((v,i)=>mix(-hand[i+3],v,gripLock)));
    const palm=normal(down.map((v,i)=>mix(hand[i+6],v,gripLock)));
    hand=orientHand(unit,fingers,palm)
   }
   hand.splice(9,3,...pivot.slice(9))
  }
  // Buttons follow the outside of the forearm rather than the hinge axis.
  const outward=[base[0]*d,base[1]*d,base[2]*d];
  const rowDir=normal(cross(foreY,outward)),rowX=cross(rowDir,foreY);
  const buttonRow=[...rowX,...foreY,...cross(rowX,foreY),...lower.slice(9)];
  for(let b=0;b<3;b++)part(buttonRow,0,.12-b*.002,-.208-b*.046,.013,.014,.016,.016,'#0a1837',6);
  // Seat the watch on the back of the wrist, opposite the palm.
  if(d===1){
   const y=lower.slice(3,6),x=normal(cross(y,hand.slice(6,9))),z=cross(x,y);
   const dial=[...x,...y,...z,...pivot.slice(9)];
   const watch=at(dial,0,.023,-.091,0,pi,0);
   draw(watch,1,.074,.068,.030,black,6);part(watch,1,0,0,.031,.059,.054,.01,'#202942',2);
   part(watch,2,.015,.015,.044,.007,.032,.007,L,-1,0,0,-.63);
   part(watch,2,-.019,.003,.044,.024,.006,.007,W,-1,0,0,-.31);
  }
  draw(pivot,0,.069,.048,.059,'#222f4b',6);
  if(prop67&&active){
   const h=at(hand,0,-.109,-.045),tool=at(base,0,0,0);
   for(let i=9;i<12;i++)tool[i]=h[i];
   if(prop67==='folder'){
    const drop=action==='Catch'?Math.max(0,1-2*p):0;
    const page=at(tool,side*(.213+.61*drop),.162+.79*drop,.056,drop*.75,.08,side*(.09+drop*2.1));
    part(page,1,0,0,0,.315,.39,.018,'#d08b38',4);
    part(page,1,0,.013,.022,.288,.357,.008,'#fff4d9',4);
    part(page,1,-.075,.113,.034,.136,.017,.004,'#00867b',4);
    for(let i=0;i<3;i++)part(page,1,0,.043-.055*i,.036,.21,.009,.004,'#556383',4)
   }else if(prop67==='cloth'){
    part(tool,1,0,0,.024,.105,.085,.032,'#69cbbf',4,0,0,.24);
    part(tool,1,.01,-.04,.06,.089,.008,.009,'#ddfff4',4,0,0,.24)
   }else
   if(prop67==='phone'){
    part(tool,1,0,.16,.03,.128,.252,.021,'#0a162d',4);
    part(tool,1,0,.16,.056,.113,.235,.011,'#30598a',4);
    part(tool,1,-.056,.314,.077,.033,.033,.008,'#13233d',3);
    part(tool,0,-.056,.314,.086,.019,.019,.009,L,-1);
    part(tool,1,0,.15,.003,.115,.224,.009,'#75e3ff',-1)
   }else if(prop67==='chalk')part(tool,3,0,0,.074,.031,.163,.031,'#fff9db',4,pi/2);
   else if(prop67==='spanner'){
    part(tool,1,0,.085,0,.046,.326,.038,'#a2bbd9',4);
    part(tool,1,0,.035,.04,.024,.194,.01,L,-1);
    part(tool,1,0,.382,0,.125,.044,.044,'#bcd2f2',4);
    for(const n of [-1,1])part(tool,1,.108*n,.441,0,.038,.088,.044,'#cad9ec',4,0,0,-n*.22)
   }
  }
  if(handPoint){
   const grip=at(hand,0,-.095,-.043),k=zoom*FRAME*.5;
   handPoint(d,grip[9]*k,(1.67-grip[10])*k)
  }
  // Only the knuckles and fingers that curl over the edge enter the foreground.
  if(gripLock>.52)g.lip(1);
  show(hand,gauntlet,'#9aaec9',.44);
  part(hand,1,0,-.085,-.043,.077,.056,.02,'#687ea2',.48);
  part(hand,1,0,-.085,-.054,.063,.044,.013,'#acbdd9',.37);
  part(hand,1,0,-.081,.041,.068,.058,.021,N,.44);
  part(hand,3,0,-.082,.064,.034,.008,.034,L,-1,pi/2);
  let close=grip??(isRun ? .795:waveHand ? .024:prop ? .54:climbing ? .118:.211+.019*sin(3.01*f+d));
  if(action==='Talk')close=.086+.061*sin(4*f+d);
  if(action==='Surprise')close=.031;
  if(action==='Laugh')close=.31;
  if(action==='Disco'&&active)close=.705;
  if(action==='Fly'&&active)close=.769;
  if(action==='Stretch')close=.083;
  if(action==='Salute'&&active)close=.019;
  if(action==='Think')close=active ? .568:.255;
  if(action==='Cheer')close=.864;
  const relax=1-a;
  close=mix(close,.247,relax);
  // Index through little finger. Each joint flexes towards the palm.
  for(let j=0;j<4;j++){
   const index=j===0,point=pointing&&index;
   const k=1.5-j,length=[1,1.066,.973,.809][j],r=j===3 ? .0185:.0205;
   const bend=point ? .018:pointing ? .78:(index&&action==='Think'&&active ? .278:close*(.83+.112*j));
   const proximal=at(hand,d*k*.046,-.138+[.004,0,.004,.013][j],.006,
    -bend*1.21,0,d*k*spread);
   const L1=.055*length,L2=.039*length,L3=.031*length;
   part(proximal,5,0,0,0,r,r,r,'#293752',.46);
   part(proximal,4,0,-L1*.49,0,r,L1*.56,r*1.084,'#adbfdf',.49);
   const middle=at(proximal,0,-L1,0,-bend*1.72);
   part(middle,5,0,0,0,r*.93,r*.94,r*.94,'#374767',.56);
   part(middle,4,0,-L2*.54,0,r*.96,L2*.51,r,'#93aacb',.46);
   const tip=at(middle,0,-L2,0,-bend*1.055);
   part(tip,4,0,-L3*.5,0,r*.93,L3*.741,r*.97,'#d1e3fa',.44)
  }
  // The thumb opposes the fingers in a grip and splays away in a wave.
  const tuck=pointing ? .74:prop ? .57:action==='Salute'&&active ? .42:close;
  const tap=prop==='Game' ? .153*sin(13*f+d*1.51):0;
  const thumb=at(hand,.066*d,-.056,.025,-.31-tuck*.51+tap,0,d*(.518+.355*(waveHand?1:0)-.307*tuck));
  part(thumb,4,0,-.025,0,.032,.044,.031,'#98acca',.49);
  const jointThumb=at(thumb,0,-.055,0,-.125-tuck*.56,-d*tuck*.94,-d*(.213+tuck*.996));
  part(jointThumb,5,0,0,0,.025,.024,.025,'#364564',.52);
  part(jointThumb,4,0,-.027,0,.025,.036,.026,'#d2e6fc',.44);
  if(gripLock>.52)g.lip(ledge);
  // A single uninterrupted trouser leg is skinned to all three joints.
  let thigh,shin,ankle,pitch;
  if(poseLegs){
   [thigh,shin,ankle,pitch]=solved[d<0?0:1];
   if(!gait)ankle=at(ankle,0,0,0,0,d*.044)
  }else if(sideRead){
   const raised=d===dir;
   const u=sm(a),angleUp=pi*.75,ankleY=ledgeY+supportHeight(0);
   const shinForward=Math.acos(cl((.996-THIGH*cos(angleUp)-ankleY)/SHIN,-1,1));
   // At rest the thigh climbs 45 degrees from horizontal. Solve the shin
   // from the leather sole so the entire shoe lies flat on the ledge.
   const float=sin(pi*u)**2;
   const hipAngle=raised?mix(.069,angleUp,u)+.284*float:
    mix(.069,1.548+.019*sin(f*1.87),u);
   const shinAngle=raised?mix(-.064,shinForward,u)-.69*float:
    mix(-.064,-.051+.157*sin(f*2.48-.51),u);
   const spread=raised ? .177:.185;
   thigh=at(pelvis,d*.15,.996,-.018,-hipAngle,d*spread*u);
   shin=at(thigh,0,-THIGH,0,hipAngle-shinAngle);
   ankle=at(at(shin,0,-SHIN,0,shinAngle),0,0,0,0,d*.073*u);
   pitch=raised ? .215*float:u*(.142-.092*sin(f*2.48-.92));
  }else{
   const flex=cl(a*(knee+step*d),0,2.45);
   const seated=sitting;
   const angle=(hip+stride*d)*a+.069*(1-sm(flex/.38));
   const bend=flex+.133*(1-sm(flex/.38));
   thigh=at(pelvis,d*.15,.996,-.018,-angle,0,d*(seated ? .034:.042));
   shin=at(thigh,0,-THIGH,0,bend);
   ankle=at(shin,0,-SHIN,0,0,d*.107,-d*.042);
   pitch=cl(angle-bend,seated?-.34:-.46,seated ? .36:.39)+.052*sm(flex/.45)
  }
  const boot=at(ankle,0,0,0,pitch);
  const calfFrame=at(shin,0,THIGH,0);
  const ankleFrame=at(boot,0,INSEAM,0);
  // Keep the cuff plane parallel to the shoe, centered closer to the shin.
  // Sliding in this plane cannot drive the hem into the leather.
  for(const axis of [0,6]){
   const delta=.092*(shin[3]*boot[axis]+shin[4]*boot[axis+1]+shin[5]*boot[axis+2]);
   for(let j=0;j<3;j++)ankleFrame[9+j]+=delta*boot[axis+j];
  }
  thigh.calf=calfFrame;thigh.ankle=ankleFrame;
  show(thigh,pantLeg,fabric);
  show(thigh,stripeMesh,'#b5c0d4');
  show(thigh,piping,'#77849c');show(thigh,hemFold,'#424b65');
  show(boot,sock,'#171f36');
  show(boot,darkSole,'#070a15',4);show(boot,welt,'#232b42',4);
  show(boot,oxford,'#101522',6);
  for(const row of lacing)show(boot,row,'#475477',.4);
  part(boot,1,d*.148,-.068,.047,.007,.007,.06,L,-1);
 }
 if(prop&&a>.08){
  const book=reading?mul(base,pages):at(base,0,1.431,.574,-.13,0,.045*sin(4.68*f));
  if(a<.998){
   const gain=max(.01,sm((a-.08)/.92));
   for(let i=0;i<9;i++)book[i]*=gain;
   book[10]-=(reading ? .255:.139)*(1-gain)
  }
  if(reading){
   // Bind the two covers at a single hinge. The cream leaves face the
   // reader and the crest is on the outside, with the spine at the centre.
   const hinge=at(book,0,0,.112);
   part(hinge,1,0,0,0,.028,.295,.033,'#1c3265');
   for(let d of [-1,1]){
    const wing=at(hinge,0,0,0,0,d*.259);
    const cover=at(wing,.217*d,0,0);
    part(cover,2,0,0,-.042,.207,.273,.033,'#fff6df',.22);
    part(cover,2,0,0,0,.216,.288,.014,'#244883',.39);
    part(cover,2,0,.194,.017,.15,.009,.004,gold,-1);
    part(cover,2,0,.146,.017,.099,.006,.004,L,-1);
    if(d===1)badge(at(cover,0,-.04,.018),.86);
    part(cover,2,0,.205,-.076,.13,.012,.002,'#264879',.26);
    for(let j=0;j<8;j++){
     const half=j===2||j===7 ? .086:.151;
     part(cover,2,half-.15,.141-j*.046,-.076,half,.0035,.002,j===4?'#3d87a8':'#7386a7',.18)
    }
   }
  }else{
   draw(book,1,.343,.124,.072,N,.58);
   for(let d of [-1,1]){
    const grip=at(book,d*.261,-.048,0,0,0,d*.407);
    part(grip,4,0,0,0,.074,.143,.066,'#2d4064',.52);
    part(book,3,d*.178,.012,-.079,.042,.026,.042,'#101932',.39,pi/2);
    part(book,3,d*.178,.012,-.099,.048,.009,.048,'#506080',.49,pi/2);
    part(book,1,d*.241,.083,.055,.053,.012,.016,'#8292ac',.67)
   }
   part(book,2,0,.041,.075,.103,.012,.007,L,-1);
   part(book,2,0,-.008,.074,.054,.006,.004,'#778ead',.65)
  }
 }
 // Move about the top of the cervical spine, below the ear line.
 const neckPivot=at(base,0,2.306,-.047,hX*a,hY*a,hZ*a);
 const head=mul(at(neckPivot,0,.191,.047),[.936,0,0,0,.978,0,0,0,.923,0,0,0]);
 // Blend the upper neck with the head and leave the collar anchored.
 head.cervical=mul(at(base,0,2.497,0),[.936,0,0,0,.978,0,0,0,.923,0,0,0]);
 show(head,faceMesh,skinLit,3.25);
 show(head,nape,'#10111e',7);
 const recoil=cl((.004*sin(3.3*f)+.008*sin(2.6*f-1.1)+.008*bodyX+.006*hX)*a,-.016,.016);
 const fringe=at(at(head,0,.42,-.044),0,0,0,recoil,.0048*sin(2.66*f),-.006*sin(2.71*f));
 const hairTop=at(fringe,0,-.42,.044);
 hairLayers.forEach((k,j)=>show(j?hairTop:head,k,['#121324','#19192b','#202038','#252943'][j],7));
 for(let d of [-1,1]){
  const sideNo=d>0?1:0;
  // Ear receivers are separate rotating metal shells with a luminous centre.
  const ear=at(head,.523*d,-.041,-.095,0,0,-pi/2*d);
  draw(ear,3,.196,.057,.191,'#0e172e',.53);
  part(ear,3,0,.066,0,.174,.045,.174,'#9cadc7',.91);
  part(ear,3,0,.106,0,.157,.038,.157,'#192c50',.7);
  part(ear,3,0,.143,0,.121,.015,.121,L,-1);
  part(ear,3,0,.159,0,.087,.019,.087,'#132039',.48);
  part(ear,3,0,.178,0,.052,.009,.052,'#5e7698',.72);
  part(ear,3,0,.187,0,.027,.008,.027,L,-1);
  part(ear,3,0,.074,0,.179,.013,.18,L,-1);
  const sensor=at(head,d*.492,-.097,.181,0,d*1.105,0);
  part(sensor,1,0,0,0,.058,.039,.02,'#182541',.5,0,0,d*.44);
  part(sensor,1,0,0,.021,.034,.009,.006,L,-1,0,0,d*.44);
  part(head,0,d*.049,-.153,fz(.049,-.153)+.001,.016,.007,.005,'#6b382e',4,0,d*.38,d*.14);
  const x=.212*d,y=.002,ey=at(head,x,y,fz(x,y)+.009,-.018,d*.315,0);
  const shut=max(blink,sleepy*a,d===side?wink*a:0,sm((joy*a-.5)/.31)),height=max(.035,1+.85*wide-shut);
  const by=.009*w+skew*d*.50+brow;const arch=at(head,0,.153+by,.008-.22*by,0,0,d*.012);
  show(arch,facings[sideNo].brow,'#1c151e',5,1,.997,1);
  if(eyex){
   for(let j of [-1,1])part(ey,1,0,.01,.026,.087,.017,.014,black,5,0,0,j*.81)
  }else if(shut>.93){
   const closed=at(ey,0,-.015,.021,0,0,joy>.72||wink>.9?0:pi);
   show(closed,arcEye,charcoal,5)
  }else{
   const dx=reading?mix(-.009*d,readDX-.013*d,settled):.041*lookX-.009*d;
   const dy=reading?readDY*settled:cl(.024*lookY+.29*gaze,-.022,.021);
   const e=eyes[sideNo],gazeData=[.215*d+dx,.011+dy,0];
   show(head,e.white,gazeData,8,1,height,1);
   show(head,e.top,'#1a101d',-1,1,height,1);
   show(head,e.bottom,'#542931',-1,1,height,1);
   if(height>.62)show(head,e.lid,'#97513d',-1,1,height,1);
  }
 }
 const openness=speechLevel==null?open*a:cl(speechLevel);
 if(openness>.14){
  const mouthGroup=at(head,0,-.284,0);
  if(mouth>.5){
   show(mouthGroup,grin,'#311e26',4,1,.12+openness*.93,1);
   show(mouthGroup,teeth,'#fff4e9',.3,1,.12+openness*.93,1)
  }else{
   part(mouthGroup,0,0,0,.498,.045+.049*openness,.017+.049*openness,.018,'#371f23',4)
  }
 }else{
  show(head,lipIds[cl(Math.round(mouth*5)+2,0,7)],'#50262a',4);
 }
 if(hanging)g.lip(1);
 g.end();
 }
}

// The companion in the room shares the portrait rig, gait solver and materials.
// Batch body sections into one indexed mesh. One pose upload drives all the joints.
KelloRig.exhibition=function(T){
 const puppet=Object.create(KelloRig.prototype),rows=512,store=new Float32Array(12*4*rows);
 const poseMap=new T.DataTexture(store,12,rows,T.RGBAFormat,T.FloatType);
 poseMap.magFilter=poseMap.minFilter=T.NearestFilter;poseMap.generateMipmaps=false;
 const uniforms={poses:{value:poseMap},thighAngles:{value:new T.Vector2()},visibility:{value:1}};
 const vertexShader='attribute float piece; uniform sampler2D poses; uniform vec2 thighAngles; varying vec3 n,v,localPoint,tint; varying float mat;\n'+
 'vec4 fetchPart(float i){return texture2D(poses,vec2((i+.5)/12.,(piece+.5)/512.));}\n'+
 'void main(){vec3 pos=position; vec4 A=fetchPart(0.),B=fetchPart(1.),C=fetchPart(2.),D=fetchPart(3.),E=fetchPart(4.);'+
 'if(E.w<0.){gl_Position=vec4(2.,2.,2.,1.);return;}'+
 'mat3 rot=mat3(A.xyz,B.xyz,C.xyz);vec3 offset=vec3(A.w,B.w,C.w),sz=D.xyz;mat=D.w;tint=E.xyz;'+
 'bool cloth=E.w==1.||E.w==2.,coatTail=E.w==2.||E.w==6.,neckSkin=E.w==3.,bentArm=E.w==4.,tailoredLeg=E.w==5.;'+
 'mat3 calfRotation=rot,pelvisRotation=rot,ankleRotation=rot;vec3 calfOrigin=offset,pelvisOrigin=offset,ankleOrigin=offset;'+
 'if(E.w>0.){A=fetchPart(5.);B=fetchPart(6.);C=fetchPart(7.);calfRotation=mat3(A.xyz,B.xyz,C.xyz);calfOrigin=vec3(A.w,B.w,C.w);pelvisRotation=calfRotation;pelvisOrigin=calfOrigin;}'+
 'if(tailoredLeg){A=fetchPart(8.);B=fetchPart(9.);C=fetchPart(10.);ankleRotation=mat3(A.xyz,B.xyz,C.xyz);ankleOrigin=vec3(A.w,B.w,C.w);}'+
 vert.slice(vert.indexOf(' localPoint=pos;'),vert.indexOf(' if(mat< -1.5)'))+
 'n=normalize(normalMatrix*n);vec4 mv=modelViewMatrix*vec4(v,1.);if(mat< -1.5){mv.xy+=n.xy*(-mat-2.)*.295;mv.z-=.005;}gl_Position=projectionMatrix*mv;}';
 const fragmentShader=frag.replace('uniform vec3 tint;','varying vec3 tint;').replace('uniform float mat;','varying float mat;uniform float visibility;').replace('vec4(color,1.);','vec4(color,visibility);');
 const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:true});
 const body=new T.Mesh(new T.BufferGeometry(),material);
 body.frustumCulled=false;body.renderOrder=5;
 const pieces=[],slots=new Map(),used=new Uint16Array(raw.length);
 let clothRoot,hips,changed=true,time=0;
 function bind(j,t){
  for(let k=0;k<3;k++,j+=4){store[j]=t[k*3];store[j+1]=t[k*3+1];store[j+2]=t[k*3+2];store[j+3]=t[k+9]}
 }
 function add(t,k,x,y,z,c,m,reverse){
  const code=(k*512+used[k]++)*2+(reverse?1:0);
  let idx=slots.get(code);
  if(idx===undefined){
   idx=pieces.length;slots.set(code,idx);pieces.push({k,reverse});changed=true
  }
  if(idx>=rows)return;
  const j=idx*48;
  bind(j,t);
  const tag=t.calf?5:k===sleeve?4:k===faceMesh?3:t===clothRoot?(tails.has(k)?2:1):tails.has(k)?6:0;
  if(tag>0)bind(j+20,t.calf||t.elbow||t.cervical||hips);
  if(t.calf)bind(j+32,t.ankle);
  store[j+12]=x;store[j+13]=y;store[j+14]=z;store[j+15]=m;
  store[j+16]=c[0];store[j+17]=c[1];store[j+18]=c[2];store[j+19]=tag
 }
 function assemble(){
  const xyz=[],ns=[],id=[],ix=[];
  for(let q=0;q<pieces.length;q++){
   const {k,reverse}=pieces[q],s=raw[k];
   const push=i=>{const t=i*6;xyz.push(s.v[t],s.v[t+1],s.v[t+2]);ns.push(s.v[t+3],s.v[t+4],s.v[t+5]);id.push(q)};
   const tri=(a,b,c)=>{if(reverse)ix.push(c,b,a);else ix.push(a,b,c)};
   if(!s.grids){
    const base=id.length;
    for(let j=0;j<s.v.length/6;j++)push(j);
    for(let j=0;j<s.i.length;j+=3)tri(base+s.i[j],base+s.i[j+1],base+s.i[j+2])
   }else for(const [nx,ny,start,flip] of s.grids){
    const fixed=k<7,fine=k===faceMesh||k===coat||k===pantLeg||k===sleeve||k===oxford;
    const nx2=Math.min(nx,k===faceMesh?36:fine?17:fixed?(k===2?8:6):s.grids.length>4?7:Math.min(14,Math.max(6,Math.ceil(nx*.41))));
    const ny2=Math.min(ny,k===faceMesh?44:fine?20:fixed?4:s.grids.length>4?7:Math.min(16,Math.max(5,Math.ceil(ny*.47))));
    const base=id.length;
    for(let j=0;j<=ny2;j++)for(let i=0;i<=nx2;i++){
     push(start+Math.round(j*ny/ny2)*(nx+1)+Math.round(i*nx/nx2));
     if(i<nx2&&j<ny2){
      const a=base+j*(nx2+1)+i,b=a+nx2+1;
      if(flip){tri(a,b,a+1);tri(a+1,b,b+1)}else{tri(a,a+1,b);tri(a+1,b+1,b)}
     }
    }
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(ns,3));
  geo.setAttribute('piece',new T.Float32BufferAttribute(id,1));geo.setIndex(ix);
  body.geometry.dispose();body.geometry=geo;changed=false
 }
 puppet.g={
  begin(z,chest,pelvis,swing){
   used.fill(0);hips=pelvis;clothRoot=chest;
   uniforms.thighAngles.value.set(...swing);
   for(let i=0;i<pieces.length;i++)store[i*48+19]=-1
  },
  draw(t,k,x,y,z,c,m){
   if(m===7||m===3.25||k===coat||k===sleeve||k===pantLeg||k===oxford)
    add(t,k,x,y,z,color(m===3.25?'#39182a':'#0b0a20'),m===3.25?-2.009:-2.0065,true);
   add(t,k,x,y,z,m===8?c:color(c),m,false)
  },end(){},lip(){}
 };
 for(const t of [4.06,0])puppet.draw({action:'Walk',t,phase:.4});
 puppet.draw({action:'Wave',t:1,phase:.45});
 assemble();poseMap.needsUpdate=true;
 return {body,base:-FLOOR/2,update(options,opacity){
   puppet.draw(options);if(changed)assemble();
   uniforms.visibility.value=opacity;poseMap.needsUpdate=true;time=options.t
 },dispose(){body.geometry.dispose();material.dispose();poseMap.dispose()}}
};

window.KelloRig=Object.assign(KelloRig,{moves,variants,pace,tempo,frame:FRAME});
})();

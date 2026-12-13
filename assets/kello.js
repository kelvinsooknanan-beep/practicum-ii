/* Practicum II · KelloBot. Runs from the extracted folder or over HTTP. */
(function(){
'use strict';
const get=k=>document.getElementById('kb-'+k), all=(selector,node=document)=>Array.from(node.querySelectorAll(selector)), choose=list=>list[Math.floor(Math.random()*list.length)], clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), smooth=x=>x*x*(3-2*x), sec=()=>performance.now()/1000;
const svg=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
const tool=(id,label,path)=>'<button type="button" class="kb-tool" id="kb-'+id+'" aria-label="'+label+'" title="'+label+'">'+svg(path)+'</button>';
document.body.insertAdjacentHTML('beforeend',`
<button id="kb-walker" hidden type="button" title="Chat with KelloBot · drag to move" aria-label="Chat with KelloBot" aria-expanded="false" aria-controls="kb-panel"><canvas aria-hidden="true"></canvas></button>
<section id="kb-panel" role="dialog" aria-labelledby="kb-title" hidden>
 <div class="kb-top"><div id="kb-avatar"></div><div class="kb-heading"><strong id="kb-title">KelloBot</strong><span class="kb-online">Offline guide</span></div>
 ${tool('speak','Voice off','M11 4 5 9H2v6h3l6 5zM15 9q3 3 0 6m3-9q6 6 0 12')}
 ${tool('custom','KelloBot settings','M4 7h9m5 0h2M4 17h2m5 0h9M18 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M11 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0')}
 ${tool('close','Close chat','M6 6l12 12M18 6 6 18')}</div>
 <div id="kb-log" role="log" aria-label="Conversation" aria-live="polite" tabindex="0"></div>
 <div class="kb-short"><button>Tour</button><button>Games</button><button>Quiz me</button><button>Tricks</button><button>Help</button></div>
 <form id="kb-form"><input aria-label="Message KelloBot" autocomplete="off" maxlength="500" placeholder="Ask about the study…" required><button class="kb-tool" aria-label="Send message">${svg('M12 20V4M5 11l7-7 7 7')}</button></form>
</section>
<div id="kb-tour" hidden><span aria-live="polite"></span><button>Back</button><button>Listen</button><button>Next</button><button>End tour</button></div>`);
const icon=get('icon'),walker=get('walker'),panel=get('panel'),canvas=walker.firstElementChild,log=get('log'),field=get('form').querySelector('input'), tourBox=get('tour'),rig=new KelloRig(canvas);
canvas.width=canvas.height=rig.api==='WebGL'?292:168;
rig.draw({t:0,turn:-.12,portrait:true,zoom:1.072});
const headShot=document.createElement('canvas');
headShot.width=headShot.height=132;
const dim=canvas.width;
headShot.getContext('2d').drawImage(canvas,0,0,dim,dim,0,0,132,132);
const photo=headShot.toDataURL();
for(const node of all('.kb-face')){const img=new Image();img.alt='';img.src=photo;node.replaceChildren(img)}
const defaults={mode:'roam',style:'Friendly',rate:'Regular',size:'Medium',colour:'Match chapter',track:true,voice:false,volume:75};
let pref={...defaults};
try{const saved=JSON.parse(localStorage.getItem('practicum.kello')||'{}');for(const k in pref){
 const x=saved[k];if(typeof x===typeof pref[k]&&(!get(k).options||Array.from(get(k).options).some(o=>o.value===x)))pref[k]=x
}}catch{}
let speaking=null,voice=null,playToken=0;
const synth=window.speechSynthesis;
function findVoice(){
 const list=synth?synth.getVoices().filter(v=>v.localService&&/^en\b/i.test(v.lang)):[];
 voice=list.find(v=>/liam/i.test(v.name))||list[0]||null;
 get('voice-note').textContent=(voice?'Chat uses the local voice '+voice.name+'.':'No local English voice detected. Replies stay on screen.')+' Chapter recordings are unchanged.';
 const b=get('speak');b.setAttribute('aria-pressed',String(pref.voice));b.title=pref.voice?'Turn off spoken replies':'Turn on spoken replies';b.setAttribute('aria-label',b.title);
}
synth?.addEventListener('voiceschanged',findVoice);
function hush(){
 playToken++;
 if(speaking){synth.cancel();speaking=null;window.kelloSpeaking=false;siteSound.refresh()}
}
function media(){return all('video',activePage).some(v=>!v.paused&&!v.ended)||!!activePage.querySelector('.external-recording[open]')}
function speak(text){
 hush();if(!pref.voice||!voice||!pref.volume||!listenEnabled||kelActive||media()||player.open||el('sound-mute').getAttribute('aria-pressed')==='true')return;
 const utter=new SpeechSynthesisUtterance(text),id=playToken;utter.voice=voice;utter.volume=pref.volume/100;
 utter.onend=utter.onerror=()=>{if(id===playToken){speaking=null;window.kelloSpeaking=false;siteSound.refresh()}};
 speaking=utter;window.kelloSpeaking=true;siteSound.refresh();synth.speak(utter);
}
document.addEventListener('play',hush,true);kelReader.addEventListener('play',hush);
window.addEventListener('pagehide',hush);
document.addEventListener('visibilitychange',()=>{if(document.hidden)hush()});
function save(){
 try{localStorage.setItem('practicum.kello',JSON.stringify(pref))}catch{}
 for(const k in pref){const n=get(k);if(n.type==='checkbox')n.checked=pref[k];else n.value=pref[k]}
 get('volume').nextElementSibling.textContent=pref.volume+'%';findVoice();
}
save();
for(const k in pref)get(k).oninput=()=>{
 const n=get(k);pref[k]=n.type==='checkbox'?n.checked:n.type==='range'?Number(n.value):n.value;
 save();get('pref-status').textContent='';if(k==='voice'&&!pref.voice)hush();
 if(['mode','size'].includes(k))home();
};
get('reset').onclick=()=>{pref={...defaults};hush();save();home();get('pref-status').textContent='KelloBot settings restored.'};
get('home').onclick=()=>{if(pref.mode==='hide')pref.mode='roam';save();settings.close();home();pose('Wave',2.4)};
get('clear').onclick=()=>{clearChat();get('pref-status').textContent='Chat cleared.'};
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),mobile=()=>innerWidth<660;
const still=()=>reducedMotion.matches||reduced.matches;
const colours={Ice:'#6df7ff',Violet:'#c6a4ff',Rose:'#ff99c4',Lime:'#9bffab',Gold:'#ffdc81'};
let ink='#78fff0',x=0,y=0,size=0,move=null,anchor=null,edge=null,drag=null,suppress=false,aim=null,next=0,lastTime=-5,activeAt=sec(),pointer=null,lookX=0,lookY=0,pinnedUntil=0,scrolling=0;
let anim={action:'Wave',start:sec(),duration:2.6,variant:0,dir:1};
const floor=()=>innerHeight-size*.419-(tourBox.hidden?5:tourBox.offsetHeight+24),roof=()=>mainHeader.offsetHeight+size*.416+5;
const right=()=>root.clientWidth-size*.355,left=()=>size*.351;
function home(){
 size=Math.min(({Small:93,Medium:128,Large:170}[pref.size])*(mobile()?.81:1),innerHeight*.28,innerWidth*.375);
 walker.style.width=size*.6+'px';walker.style.height=size*.8+'px';
 x=right();y=floor();edge=anchor=move=null;pinnedUntil=0;next=sec()+5;readColour()
}
function readColour(){const a=getComputedStyle(root).getPropertyValue('--main-a').trim();ink=/^#[a-f\d]{6}$/i.test(a)?a:'#78fff0'}
home();
function pose(action='Idle',duration=2,dir=1,variant=0){
 anim={action,start:sec(),duration,dir,variant};next=anim.start+duration
}
function randomVariant(){return pref.style==='Quiet'?choose([0,2,4]):Math.floor(Math.random()*8)}
function delay(){return ({Occasional:23,Regular:10,Often:5}[pref.rate])*(pref.style==='Quiet'?1.6:pref.style==='Playful'?.75:1)*(.81+Math.random()*.46)}
// Integrate a short smooth acceleration ramp on each end of a route.
// The stride counter tracks on-screen distance, including slow starts and stops.
function travel(p,r){
 if(p>1-r)return 1-travel(1-p,r);
 if(p>=r)return (p-.5*r)/(1-r);
 const u=p/r;
 return r*u*u*u*(1-.5*u)/(1-r)
}
const sits=n=>['Perch','Read','Side Read','Game','Sleep'].includes(n);
function route(tx,ty,kind,landing=null,peek=null){
 const rise=anchor&&sits(anim.action)?(anim.action==='Side Read'?.62:.36):0,prior=anim;
 const launchY=rise?anchor.node.getBoundingClientRect().top-.386*size:y;
 const dx=tx-x,dy=ty-launchY;
 const running=['Run','Walk','Climb','Tiptoe','March','Skate'].includes(kind);
 let time=running?clamp(Math.hypot(dx,dy)/(size*(kind==='Run'?1.93:kind==='Climb'?.55:1.06)),.65,4.1):clamp(.57+Math.hypot(dx,dy)/670,.68,1.77);
 let steps=0,ramp=0;
 if(running){
  const run=kind==='Run',climb=kind==='Climb',side=climb?1:Math.sin(1.32);
  steps=Math.abs(climb?dy:dx)/(size*.235*KelloRig.frame*side*KelloRig.distance(kind));
  const rate=({March:1.12,Tiptoe:.99,Climb:1.27,Skate:.97})[kind]||KelloRig.tempo(run)*(run?1.14:1.21);
  const cruise=steps/(pref.style==='Quiet'?(run||kind==='Walk'?KelloRig.tempo(run)*.96:rate*.91):rate);
  time=Math.max(.69,cruise+(run?.26:.32));
  ramp=clamp((run?.26:.32)/time,.025,.23)
 }else if(kind==='Leap'||kind==='Flip'){
  time=clamp(1.14+Math.hypot(dx,dy)/880,1.24,1.95)
 }
 move={fromX:x,fromY:launchY,tx,ty,kind,time,steps,ramp,rise,prior,start:sec()+rise,dir:dx<0?-1:1,landing,peek,exit:edge};edge=anchor=null;
 pose(kind,time,move.dir,randomVariant());anim.start=move.start;next=anim.start+time;
}
function ledges(){
 const out=[],h=mainHeader.offsetHeight;
 for(const node of all('.chapter-card,.map-link,.kit-photo,.tile,.exhibition-portrait,.feature,.lesson-card,.pager a,.actions .button,.topic,.resource-head,.plan-view',activePage)){
  const r=node.getBoundingClientRect();
  if(!r.width||r.width<.57*size||r.top>innerHeight-8||r.top<h+.82*size||r.left>=innerWidth||r.right<=0)continue;
  for(const frac of r.width>size*2?[.15,.82]:[.5]){
   const cx=clamp(r.left+frac*r.width,left(),right()),cy=r.top-.386*size;
   const blocked=[-.187,0,.187].some(offset=>[0,.21,-.21].some(up=>{
    const at=document.elementFromPoint(cx+offset*size,cy+up*size);
    return at&&!walker.contains(at)&&at.closest('a,button,textarea,input,h1,h2,h3,p,li,video,summary,.chapter-card')
   }));
   if(!blocked)out.push({node,frac,x:cx,y:cy})
  }
 }
 return out
}
// Reserve enough space for the raised foot, the dangling leg and a clear view of the book.
function readingSide(spot){
 const r=spot.node.getBoundingClientRect(),toLeft=spot.x-r.left,toRight=r.right-spot.x;
 if(r.height<size*.49||r.top>innerHeight-.24*size||Math.min(toLeft,toRight)<.09*size||
    Math.max(toLeft,toRight)<.265*size)return 0;
 return Math.abs(toLeft-toRight)<1?(spot.x>innerWidth*.5?-1:1):(toRight>toLeft?1:-1)
}
// On a one-column layout, the clear corner above a card may be inside
// the preceding card's link. Test the visible text and icons in that area.
function readingSpots(){
 const open=ledges().filter(readingSide);
 if(open.length)return open;
 const out=[],range=document.createRange();
 for(const node of all('.chapter-card,.map-link,.lesson-card',activePage)){
  const r=node.getBoundingClientRect();
  if(r.width<size*.84||r.top<roof()+size*.386||r.top>innerHeight-size*.24)continue;
  for(const frac of [.82,.15]){
   const cx=clamp(r.left+frac*r.width,left(),right()),cy=r.top-.386*size;
   const spot={node,frac,x:cx,y:cy},d=readingSide(spot);
   if(!d)continue;
   const x0=cx-size*(d===1?.22:.30),x1=cx+size*(d===1?.30:.22);
   const intersects=b=>b.right>x0&&b.left<x1&&b.bottom>r.top-size*.73&&b.top<r.top+size*.178;
   let blocked=false;
   for(const el of all('.chapter-card,.map-link,.lesson-card,h1,h2,h3,p,.section-heading,.eyebrow,.micro,a,button,video,summary,img,svg,input,textarea,.map-glyph,.arrow',activePage)){
    if(!intersects(el.getBoundingClientRect()))continue;
    if(el.matches('button,video,summary,img,svg,input,textarea,.map-glyph,.arrow')||
       (el.matches('a')&&!el.matches('.chapter-card,.map-link'))){blocked=true;break}
    // Range boxes for text nodes have the actual ink width, unlike block elements.
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    for(let n=walker.nextNode();n;n=walker.nextNode()){
     if(!n.textContent.trim())continue;
     range.selectNodeContents(n);
     if(Array.from(range.getClientRects()).some(intersects)){blocked=true;break}
    }
    if(blocked)break
   }
   if(!blocked)out.push(spot)
  }
 }
 return out
}
function peep(side){
 const top=mainHeader.offsetHeight,cy=clamp(y,roof(),floor()-size*.35);
 const spots={left:[0,cy,-Math.PI/2],right:[root.clientWidth,cy,Math.PI/2],top:[clamp(x,left(),right()),top,Math.PI],bottom:[clamp(x,left(),right()),innerHeight,0]};
 const [u,v,angle]=spots[side];route(u,v,'Peek',null,{side,angle})
}
function wander(){
 if(mobile()&&!edge&&!anchor&&document.elementsFromPoint(x,y).some(node=>node.matches('h1,h2,h3,p,li'))){peep(x>=innerWidth/2?'right':'left');return}
 if(edge){route(clamp(x,left(),right()),clamp(y,roof(),floor()),'Float');return}
 const chance=Math.random(),dir=x>innerWidth*.5?-1:1;
 if(chance<.18){peep(choose(['left','right','top','bottom']));return}
 if(chance<.45){
  const dest=choose(ledges().filter(r=>Math.hypot(x-r.x,y-r.y)>size*.52));
  if(dest){route(dest.x,dest.y,Math.abs(dest.x-x)>size*3?'Fly':choose(['Leap','Leap','Flip']),dest);return}
 }
 if(chance<.61&&Math.min(x,innerWidth-x)<.6*size&&floor()-roof()>size){route(x,clamp(y+(y>innerHeight*.6?-1:1)*size*1.55,roof(),floor()),'Climb');return}
 if(chance<.83||anchor){
  let tx=clamp(x+dir*size*(1+Math.random()*2.5),left(),right());
  if(mobile())tx=dir>0?right():left();
  route(tx,floor(),Math.abs(y-floor())<3?choose(['Walk','Walk','Run','Tiptoe','March','Skate']):choose(['Leap','Flip','Float']));return
 }
 pose(choose(pref.style==='Quiet'?['Nod','Think','Read','Scan','Stretch']:['Wave','Spin','Dance','Cheer','Balance','Read','Game','Salute','Wink','Dizzy','Think','Stretch','Laugh','Conduct','Disco','Hop','Shy']),3,dir,randomVariant());
 next+=delay()*.48
}
// A quick sweep across chapter tiles earns a hop onto the nearest free ledge.
function chapterHop(target){
 if(still()||pref.mode!=='roam'||!tourBox.hidden||sec()<pinnedUntil||!target.matches('.chapter-card,.map-link'))return false;
 const to=ledges().find(v=>v.node===target);
 if(!to)return false;
 route(to.x,to.y,Math.abs(to.x-x)>size*3?'Fly':'Leap',to);return true
}
function activity(){
 activeAt=sec();if(['Sleep','Yawn'].includes(anim.action)){pose('Stretch',1.35);next+=delay()}
}
window.addEventListener('resize',()=>{home();fitPanel()});
window.addEventListener('scroll',()=>{
 scrolling=sec()+.32;activity();
 if(anchor||move||edge){home();pose('Balance',.63);next+=delay()*.6}
},{passive:true});
document.addEventListener('pointermove',e=>{
 if(e.pointerType!=='touch')pointer=[e.clientX,e.clientY];
 activity();
 if(!drag||e.pointerId!==drag.id)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(Math.hypot(dx,dy)>5||suppress){
  suppress=true;edge=anchor=move=null;
  x=clamp(drag.ox+dx,left(),right());y=clamp(drag.oy+dy,roof(),floor());if(anim.action!=='Fly')pose('Fly',15,dx>0?1:-1);
 }
},{passive:true});
walker.onpointerdown=e=>{
 if(e.button!==0)return;
 suppress=false;drag={x:e.clientX,y:e.clientY,ox:x,oy:y,id:e.pointerId};walker.setPointerCapture(e.pointerId);
};
walker.onlostpointercapture=walker.onpointercancel=walker.onpointerup=()=>{
 if(!drag)return;drag=null;
 if(suppress){pinnedUntil=sec()+Math.max(20,delay());pose('Land',.55);setTimeout(()=>suppress=false,380)}
};
let lastCard=0,streak=0;
document.addEventListener('pointerover',e=>{
 if(!e.target.closest||move||drag||edge||!panel.hidden||pref.style==='Quiet')return;
 const card=e.target.closest('a.chapter-card,.map-link,.tile,.nav a,.lesson-jump a,.cover');
 if(!card||card.contains(e.relatedTarget))return;
 const t=sec();streak=t-lastCard<.47?streak+1:1;lastCard=t;
 if(streak>=4&&chapterHop(card))return;
 if(sits(anim.action))return;
 if(streak>=4){pose('Cheer',1.1);next+=delay()*.5}
 else if(t>anim.start+anim.duration||anim.action==='Idle'){pose('Point',.89,e.clientX>x?1:-1);next+=delay()*.51}
});
walker.onpointerenter=()=>{if(pref.style!=='Quiet'&&!move&&!drag&&!edge&&!sits(anim.action)&&anim.action!=='Wave'){pose('Wink',1);next+=delay()*.55}};
document.addEventListener('keydown',activity);
let halted=false,wasStill=false,checkAt=0,watching=false;
function tick(ms){
 requestAnimationFrame(tick);const t=ms*.001,chat=!panel.hidden;
 if(document.hidden||t-lastTime<(drag?.012:rig.api==='CPU 3D'?.071:move?.014:.031))return;
 if(t>checkAt){
  watching=media();checkAt=t+.365;
  if(!chat&&!drag&&!move&&!edge&&!anchor&&!settings.open&&!watching&&tourBox.hidden&&t>pinnedUntil&&pref.mode==='roam'&&t>scrolling&&t>anim.start+.85&&!walker.hidden&&!still()&&!walker.matches(':hover')){
   const overlap=document.elementsFromPoint(x,y).filter(node=>!walker.contains(node)).some(node=>node.matches('button,a,input,textarea,summary,video,.chapter-card'));
   if(overlap){const dx=x>innerWidth/2?right():left();route(dx,clamp(y-size,roof(),floor()),'Float')}
  }
 }
 const quiet=player.open||photoViewer.open||settings.open||watching||kelActive||mainHeader.classList.contains('nav-open');
 const hide=chat||quiet||readingMode||pref.mode==='hide';
 if(walker.hidden!==!!hide)walker.hidden=!!hide;
 if(hide&&!chat){halted=true;lastTime=t;return}
 if(halted){halted=false;next=t+delay()}
 const stop=still();
 if(stop!==wasStill){home();wasStill=stop}
 if(stop&&t-lastTime<.52&&!drag)return;
 lastTime=t;
 let bank=0,turn=0,shadow=1,stepCycle=null,gaitWeight=null,standingUp=null;
 if(!chat&&!stop&&!drag){
  if(move){
   const m=move,p=clamp((t-m.start)/m.time),jump=m.kind==='Leap'||m.kind==='Flip';
   const air=clamp((p-.201)/.566),q=m.ramp?travel(p,m.ramp):jump?smooth(air):smooth(p);
   const arc=jump?4*air*(1-air):Math.sin(Math.PI*p);
   x=m.fromX+(m.tx-m.fromX)*q;y=m.fromY+(m.ty-m.fromY)*q;
   if(t<m.start&&m.rise){
    standingUp=m.prior;
    gaitWeight=smooth(clamp((m.start-t)/m.rise));
    y+=.246*size*gaitWeight;shadow=0
   }
   if(jump){y-=arc*Math.min(size*.81,Math.max(0,y-roof()));shadow=1-arc}
   if(m.ramp&&!standingUp){
    const fade=smooth(clamp(Math.min(p,1-p)/m.ramp));
    turn=m.kind==='Climb'?0:m.dir*1.32*smooth(clamp(Math.min(p,1-p)/(.83*m.ramp)));
    stepCycle=q*m.steps*(m.kind==='Climb'&&m.ty>m.fromY?-1:1)+.25;
    gaitWeight=fade;
    if(m.kind==='Run')shadow=1-.20*fade*Math.max(0,-Math.cos(4*Math.PI*stepCycle-1.8))
   }else if(!standingUp){
    const ease=smooth(clamp(Math.min(p,1-p)/(jump?.094:.168)));
    gaitWeight=m.peek?smooth(clamp(p/.22)):ease;
    if(m.kind==='Fly'||jump)turn=m.dir*1.24*smooth(clamp(Math.min(p,1-p)/.21))
   }
   if(m.peek||m.exit){bank=m.peek?m.peek.angle*q:m.exit.angle*(1-q);shadow=0}
   if(p>=1){
    anchor=m.landing;edge=m.peek;move=null;
    const short=anchor&&anchor.node.getBoundingClientRect().height<.55*size;
    const side=anchor&&readingSide(anchor);
    const action=edge?'Peek':m.readSide&&side?'Side Read':short?'Wave':anchor?
      choose(side?['Perch','Read','Side Read','Side Read','Wave']:['Perch','Perch','Read','Wave']):m.ramp||jump?'Idle':'Land';
    pose(action,action==='Side Read'?7.6:edge?3.25:anchor?4:.49,action==='Side Read'?side:m.dir,randomVariant());
    if(!edge)next+=delay()*.57
   }
  }else if(t-activeAt>56&&pref.mode==='roam'&&!edge){
   if(!anchor&&y<floor()-3)route(x,floor(),'Float');
   else if(anim.action!=='Sleep')pose('Sleep',4000)
  }else if(t>next&&t>pinnedUntil&&t>scrolling&&tourBox.hidden&&pref.mode==='roam'&&!walker.matches(':hover')&&!document.activeElement?.matches('input,textarea,select'))wander();
  // Keep the last seated pose on the frame a new route is queued.
  if(!standingUp&&move&&move.rise&&t<move.start){
   standingUp=move.prior;gaitWeight=1;shadow=0
  }
  if(anchor){
   const r=anchor.node.getBoundingClientRect();x=clamp(r.left+anchor.frac*r.width,left(),right());y=r.top-.386*size;
   if(!r.width||y<roof()-3||y>floor()+3)home();
   else if(sits(anim.action)){
    gaitWeight=smooth(clamp((t-anim.start)/(anim.action==='Side Read'?.74:.44)));
    y+=size*.246*gaitWeight;shadow=0
   }
  }
  if(edge){bank=edge.angle;shadow=0;if(t>next&&pref.mode==='stay'){home();pose('Idle',4)}}
  if(t>anim.start+anim.duration&&!move&&!edge&&!anchor){const then=next;pose('Idle',40);next=then}
 }
 // A midair stop needs a continuous hover until the next journey.
 const suspended=!chat&&!stop&&!anchor&&!edge&&!move&&!drag&&y<floor()-3;
 const hovering=suspended&&(anim.action==='Idle'||anim.action==='Land');
 if(suspended||move?.kind==='Climb'||move?.kind==='Fly'||move?.kind==='Float')shadow=0;
 if(!chat){
  walker.style.transform='translate3d('+(x-size*.3).toFixed(2)+'px,'+(y-size*.4).toFixed(2)+'px,0)';
  walker.style.setProperty('--kb-shadow',shadow);
 }
 const aimX=!chat&&pointer&&pref.track?clamp((pointer[0]-x)/245,-1,1):0,aimY=!chat&&pointer&&pref.track?clamp((y-pointer[1])/245,-1,1):0;
 lookX+=(aimX-lookX)*.18;lookY+=(aimY-lookY)*.18;
 const poseNow=standingUp||anim,phase=clamp((t-poseNow.start)/poseNow.duration);
 const remain=poseNow.duration*(1-phase);
 const sideReading=poseNow.action==='Side Read';
 const strength=Math.min(1,phase*poseNow.duration/(sideReading?.74:.34),edge||anchor?1:remain/(sideReading?.62:.32));
 const action=stop?'Idle':speaking?'Talk':hovering?'Float':poseNow.action;
 rig.draw({t:stop?0:t,action,phase,variant:stop?0:poseNow.variant,dir:poseNow.dir,seat:!anchor&&!standingUp,lookX:stop?0:lookX,lookY:stop?0:lookY,turn,bank,stepCycle,accent:colours[pref.colour]||ink,strength:action==='Idle'||speaking||stop||hovering?1:(gaitWeight??clamp(strength))});
}
let focusFrom,topic='',lesson=0,previousAction=null,tour=null,tourMoving=false,quiz=null,deck=[],score=0,tries=0;
const norm=s=>String(s).toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const titles={home:'Home',chapters:'All chapters',library:'Game library',references:'References',miscellaneous:'Kit display',problem:'The problem',purpose:'Purpose of the study',objectives:'Study objectives',limitations:'Limitations','target-group':'Grade 7A','teaching-approaches':'Teaching approaches','plan-of-approach':'Lesson sequence','classroom-setup':'Classroom setup',construction:'Lesson materials','construction-timeline':'Construction timeline','reflective-teaching':'Reflective teaching','supervisor-feedback':'Supervisor feedback','lesson-reflections':'Lesson reflections','classroom-evidence':'Classroom recordings','exhibition-video':'Exhibition montage','lesson-evaluations':'Lesson evaluations','oral-followup':'Oral follow-up',recommendations:'Recommendations',benefits:'Benefits','next-development':'Future plans',classquest:'ClassQuest'};
for(let n=1;n<=5;n++){
 titles['chapter-'+n]='Chapter '+n;if(n<5)titles['lesson-'+n]='Lesson '+n;
 for(const k in types)titles[k+'-'+n]=types[k]+' · '+n
}
titles['film-0']='ClassQuest video';titles['games-0']='ClassQuest';
const abridge=(s,n=325)=>s.length>n?s.slice(0,n-1).replace(/\s+\S*$/,'')+'…':s;
const link=(id,label)=>[label||titles[id]||'Show me',()=>go(id)];
const play=g=>['Play '+g.title,()=>launch(g)];
const doc=(d,num=1)=>[d.title+(num>1?' · '+num:''),()=>launch(d,num)];
const ask=q=>[q,()=>send(q)];
function fitPanel(){
 const v=window.visualViewport;
 if(v&&v.height<innerHeight-75&&v.scale===1){panel.style.height=Math.max(184,v.height-12)+'px';panel.style.bottom=Math.max(6,innerHeight-v.height-v.offsetTop+6)+'px'}
 else{panel.style.height='';panel.style.bottom=''}
}
window.visualViewport?.addEventListener('resize',fitPanel);
window.visualViewport?.addEventListener('scroll',fitPanel);
function openChat(from=icon){
 if(!panel.hidden){closeChat();return}
 focusFrom=from;showMenu(false);panel.hidden=false;walker.hidden=true;
 get('avatar').append(canvas);fitPanel();
 for(const b of [icon,walker])b.setAttribute('aria-expanded','true');
 if(move||anchor||edge)home();pose('Wave',1.8);if(!log.children.length)welcome();log.scrollTop=log.scrollHeight;
 (mobile()?get('close'):field).focus({preventScroll:true})
}
function closeChat(focus=true){
 if(panel.hidden)return;
 hush();panel.hidden=true;walker.append(canvas);
 for(const b of [icon,walker])b.setAttribute('aria-expanded','false');
 if(focus)icon.focus({preventScroll:true});
 if(!move&&!edge&&!anchor){pose('Nod',1.08);next+=delay()*.65}
}
icon.onclick=()=>openChat(icon);walker.onclick=e=>{if(!suppress||!e.detail)openChat(walker)};
get('close').onclick=()=>closeChat();
function preferences(){closeChat(false);openSettings();el('tab-kello').click();el('tab-kello').focus({preventScroll:true})}
get('custom').onclick=preferences;
get('speak').onclick=()=>{pref.voice=!pref.voice;save();hush();if(pref.voice){if(!voice)return answer('I couldn’t find an English voice installed on this device. You can still use the recorded Listen buttons in the chapters.',[ask('Chapters')]);if(!listenEnabled||el('sound-mute').getAttribute('aria-pressed')==='true')return answer('Spoken replies are on, but site audio or narration is switched off.',[['Open settings',preferences]]);speak('Spoken replies are on.')}};
document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!panel.contains(e.target)&&!icon.contains(e.target))closeChat(false)},true);
document.addEventListener('keydown',e=>{
 if(!panel.hidden&&e.key==='Escape'){e.preventDefault();closeChat()}
 if(e.key==='Escape'&&tour&&!player.open&&!settings.open)endTour();
 if(e.altKey&&e.key.toLowerCase()==='k'&&!player.open&&!photoViewer.open&&!settings.open){e.preventDefault();openChat()}
});
function entry(text,choices=[],user=false){
 const row=document.createElement('div'),p=document.createElement('p');row.className='kb-said'+(user?' kb-user':'');
 p.textContent=text;row.append(p);
 if(choices.length){
  const group=document.createElement('div');group.className='kb-options';
  for(const item of choices){if(!item)continue;const [label,run]=item,b=document.createElement('button');b.textContent=label;b.type='button';b.onclick=run;group.append(b)}
  row.append(group)
 }
 log.append(row);
 while(log.children.length>80)log.firstElementChild.remove();
 log.scrollTop=log.scrollHeight;
 if(row.offsetHeight>log.clientHeight-12)log.scrollTop-=row.offsetHeight-log.clientHeight+14;
 return row
}
function answer(text,opts=[],act='Talk'){
 const out=entry(text,opts);
 if(opts.length)previousAction=opts[0][1];
 if(!move&&!edge&&!anchor)pose(act,act==='Talk'?1.84:2.7,1,0);
 speak(text);return out
}
function welcome(){
 entry('Hi, I’m KelloBot! I live here with Kelvin’s games, lessons and study. What would you like to see first?',[ask('Give me a tour'),ask('What did Grade 7A learn?'),ask('Show me the lessons'),ask('Play a game')]);
 const tile=document.createElement('button');tile.className='kb-pick';
 const item=choose(games.filter(g=>!sets[g.id]&&g.lesson));const thumb=document.createElement('img');
 thumb.alt='';thumb.src='assets/previews/'+item.id+'.webp';
 const copy=document.createElement('span'),small=document.createElement('small');small.textContent='Try a game · Lesson '+item.lesson;copy.append(small,item.title+'  ↗');tile.append(thumb,copy);tile.onclick=()=>launch(item);log.append(tile)
}
function clearChat(){
 hush();log.replaceChildren();topic='';lesson=0;previousAction=quiz=null;deck=[];score=tries=0;field.value=''
}
get('form').onsubmit=e=>{e.preventDefault();const q=field.value.trim();if(q){field.value='';send(q)}};
all('.kb-short button').forEach(b=>b.onclick=()=>send(b.textContent));
function go(id){
 if(!el(id)||!titles[id])return;
 closeChat(false);if(!tourMoving)endTour();
 navigationRequest=id;
 if(location.hash!=='#'+id){try{history.pushState(null,'','#'+id)}catch{location.hash=id;return}}
 showPage()
}
function launch(record,num=1){
 const game=games.includes(record),n=record.lesson;
 const key=game?'games':record.type==='PowerPoint'?'slides':record.type==='Lesson plan'?'plan':'handouts';
 go(key+'-'+n);openPlayer(record,game,icon);
 if(!game&&num>1&&num<=record.pages)changePage(num);
}
function video(n,playVideo=false,index=0){
 const id=typeof n==='number'?'film-'+n:n;go(id);
 const v=el(id).querySelectorAll('video')[index];if(v&&playVideo){
  const detail=v.closest('details');if(detail)detail.open=true;
  v.play().catch(()=>{});setTimeout(()=>v.scrollIntoView({block:'center'}),275)
 }
}
function contact(question=''){
 closeChat(false);endTour();const q=el('qa-question');
 if(question&&!q.value.trim()){q.value=question;q.dispatchEvent(new Event('input',{bubbles:true}))}
 el('qa-form').scrollIntoView({behavior:still()?'instant':'smooth',block:'center'});q.focus({preventScroll:true})
}
window.addEventListener('portfolio:move',()=>{
 if(!tourMoving)endTour();hush();closeChat(false);
 requestAnimationFrame(()=>{
  const lessonSection=el(location.hash.slice(1))?.closest('.resource-lesson');
  if(lessonSection)lesson=Number(lessonSection.dataset.lesson);
  home();readColour();pose('Point',1.6,-1);next+=delay()*.56
 })
});
const stops=['problem','purpose','objectives','limitations','target-group','teaching-approaches','plan-of-approach','classroom-setup','construction','lesson-1','lesson-2','lesson-3','lesson-4','construction-timeline','reflective-teaching','supervisor-feedback','lesson-reflections','lesson-evaluations','oral-followup','recommendations','benefits','next-development'];
function tourMenu(){answer('Choose a route. We’ll take it one stop at a time. You can listen to Kelvin’s recorded sections or skip ahead.',[
 ['Quick tour · 5 stops',()=>startTour(['problem','target-group','construction','supervisor-feedback','lesson-evaluations'])],
 ['Study tour · '+stops.length,()=>startTour(stops)],
 ['Games & lessons',()=>startTour(['lesson-1','lesson-2','lesson-3','lesson-4','classquest'])],
 ['Choose my stops',buildTour]])}
function buildTour(){
 let picks=[];
 const row=answer('Pick your stops in the order you want, then press Start.',[...['problem','objectives','target-group','teaching-approaches','construction','supervisor-feedback','lesson-evaluations','next-development','miscellaneous'].map(id=>[titles[id],e=>{
  if(picks.includes(id))picks=picks.filter(k=>k!==id);else picks.push(id);
  e.currentTarget.textContent=(picks.includes(id)?'✓ ':'')+titles[id];row.lastChild.lastChild.textContent='Start ('+picks.length+')';
 }]),['Start (0)',()=>{if(picks.length)startTour([...picks])}]])
}
function endTour(){
 if(!tour)return;
 if(tour.track===kelActive)silenceKello();
 tour=null;tourBox.hidden=true;home()
}
const [back,listen,forward,finish]=all('button',tourBox);
function startTour(ids){closeChat(false);tour={ids,step:0};tourBox.hidden=false;showStop()}
function showStop(){
 const {ids,step}=tour,id=ids[step];
 tourMoving=true;go(id);tourMoving=false;
 tourBox.firstChild.replaceChildren();
 const counter=document.createElement('strong');counter.textContent='Tour · '+(step+1)+' of '+ids.length;
 tourBox.firstChild.append(counter,titles[id]+(id.startsWith('lesson-')&&/^lesson-\d$/.test(id)?' · '+lessons[id.at(-1)-1].name:''));
 back.disabled=step===0;forward.textContent=step+1===ids.length?'Finish':'Next';
 tour.track=document.querySelector('[data-narration="'+(id==='classquest'?'lesson-0':id)+'"]');
 listen.hidden=!tour.track||!listenEnabled;listen.textContent='Listen';home()
}
back.onclick=()=>{if(tour.step>0){tour.step--;showStop()}};
forward.onclick=()=>{if(++tour.step>=tour.ids.length)endTour();else showStop()};
finish.onclick=endTour;listen.onclick=()=>{if(tour?.track)playKello(tour.track)};
kelReader.addEventListener('playing',()=>{if(tour)listen.textContent='Stop'});
kelReader.addEventListener('pause',()=>listen.textContent='Listen');
function quizMe(n=0){
 if(!deck.length||n&&deck[0]?.n!==n||(!n&&deck[0]?.only)){
  deck=kelloLibrary.sets.flatMap((set,i)=>n&&i+1!==n?[]:set.items.map(([prompt,key,why])=>({prompt,key,why,set,n:i+1,only:n})));
  for(let i=deck.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 }
 const current=quiz=deck.shift();
 const row=answer(current.set.title+' · Lesson '+current.n+'\n'+current.prompt,current.set.options.map(option=>[option,()=>{if(current===quiz)send(option);else quizMe(n)}]),'Think');
 current.row=row
}
function checkQuiz(raw){
 const q=quiz;if(!q)return false;
 const opt=q.set.options.find(x=>norm(x)===norm(raw));
 if(!opt){quiz=null;return false}
 all('button',q.row).forEach(b=>b.disabled=true);
 tries++;if(opt===q.key)score++;quiz=null;
 answer((opt===q.key?'You got it! ':'The answer is “'+q.key+'”. ')+q.why+'\nScore · '+score+' / '+tries,[['Another question',()=>quizMe(q.only)],link('lesson-'+q.n),['Finish quiz',()=>{answer('You got '+score+' out of '+tries+' right this round.',[ask('Games'),ask('Lessons')],'Cheer');tries=score=0;deck=[]}]],opt===q.key?'Cheer':'Nod');
 return true
}
function trick(name){
 if(still()||readingMode||pref.mode==='hide')return answer('My animation is paused. Check the site’s motion and reading settings, your device’s reduced motion preference, or my companion setting.',[['Settings',preferences]]);
 closeChat(false);endTour();home();pinnedUntil=sec()+6;
 if(name==='Side Read'){
  const spots=readingSpots();
  const rank=o=>(o.node.matches('.chapter-card,.map-link,.kit-photo,.lesson-card,.tile')?0:innerWidth)+Math.abs(o.x-innerWidth*.5)+.42*Math.abs(o.y-innerHeight*.46);
  const dest=spots.sort((a,b)=>rank(a)-rank(b))[0];
  if(dest){
   route(dest.x,dest.y,Math.abs(dest.x-x)>size*3?'Fly':'Leap',dest);
   move.readSide=true;pinnedUntil=sec()+move.time+7.6
  }else{
   pose(name,8,-1,randomVariant());pinnedUntil=next
  }
  return
 }
 if(name.startsWith('Peek')){peep(name.split(' ')[1]||choose(['left','right','bottom','top']));pinnedUntil=0;return}
 if(['Walk','Run','March','Tiptoe','Skate'].includes(name)){route(Math.max(left(),x-size*(name==='Tiptoe'?1.33:name==='March'?1.92:3.3)),floor(),name);return}
 if(['Leap','Flip','Fly'].includes(name)){
  const dest=choose(ledges());route(dest?.x??Math.max(left(),x-size*2),dest?.y??floor(),name,dest);return
 }
 if(name==='Climb'){route(x,Math.max(roof()+30,y-1.56*size),'Climb');return}
 pose(name,['Spin','Bow','Yawn'].includes(name)?2.2:4.2,1,randomVariant())
}
function tricks(){
 answer('Try a move, or type one like “climb”, “peek left” or “dance”. You can drag me anywhere on the page.',[...['Walk','Run','Flip','Peek top','Climb','Dance','Spin','Read','Side Read','Sleep'].map(k=>[k,()=>trick(k)]),['Surprise me',()=>trick(choose(KelloRig.moves.slice(1)))],['Call me back',()=>{closeChat();home();pose('Wave',2)}]],'Wink')
}
const faq=[
 ['home',/what (is the )?(subject|specialisation|specialization)|which subject|subject (taught|area)|what did (he|kelvin) teach/,'Kelvin taught Digital Literacy to Grade 7A at Skeldon High School. His specialisation is Secondary TVET – Information Technology.'],
 ['home',/what.*(name|title).*study|title of (the )?(project|report|portfolio)/,'Enhancing Digital Citizenship and Online Safety Awareness among Grade 7A Students at Skeldon High School through Interactive Teaching Materials'],
 ['problem',/did (kelvin|he) (identify|notice)|problem statement/,'The students could use familiar technology, but had difficulty explaining how to behave safely and responsibly and how rights relate to responsibilities online.'],
 ['lesson-reflections',/which games?.*(speak|talk|read|voice|listen|sound|audio|spoken)|games? with (sound|audio|voice|spoken)/,'Knock Knock uses spoken dialogue. Spin the Scam has tickets you can listen to, and True or False reads the statements aloud. Try one below.'],
 ['target-group',/how (many|much|old).*(pupil|student|learn|child|participants|7a|class|they)|class size|age[ds]?\b|target (group|audience)|mixed abilit|who (participated|were the|was taught|were taught)|grade 7a$|which grade|what (class|grade)/,'Kelvin worked with 22 students in Grade 7A at Skeldon High School. They were 11 to 12 years old, with different levels of reading ability.'],
 ['supervisor-feedback',/supervis|mentor|mahendra|algu|feedback|after (the )?(1st lesson|lesson 1)|what (changed|did kelvin change)|individual (turn|particip|question)|team(s| answers| activities)|too many/,'Mr. Mahendra Algu noticed that too many questions went to teams in Lesson 1. From Lesson 2, Kelvin gave everyone thinking time and asked individual students to explain the clue or reason behind a choice.'],
 ['purpose',/read aloud|read(ing)? (difficult|support|abil|struggl)|non ?read|cant read|cannot read|struggle.*read|weak reader|spoken|inclusive|accessib|voices?|audio|dialogue|sound.*games|listen.*prompt/,'Some learners needed help reading the scenarios. Pictures, spoken prompts and game dialogue let them make a choice and explain it aloud. In Knock Knock, for example, you hear a visitor’s request before you decide how to respond.'],
 ['construction-timeline',/timeline|how long.*(build|creat|mak|prepar|construct|took|design)|dates?|days|when.*(made|created|built|started)/,'The dated working files span 39 days for Lesson 1, 40 for Lesson 2, 38 for Lesson 3, 35 for Lesson 4 and 34 for ClassQuest. Some sets were in progress at the same time.'],
 ['plan-of-approach',/how (long|many).*(lesson|session|minute|period)|duration|time.*lesson|lesson (sequence|duration|length)|plan of approach|70 min|how (did|were).*structur/,'There were four 70-minute lessons. Each started with an illustrated example, then a hands-on activity, a game and oral questions. Each student’s explanation helped Kelvin check their understanding.'],
 ['next-development',/propos|further develop|future|next (step|time|development)|at home|home use|tracking progress|tablet|phone|what would kelvin (add|improve)/,'Kelvin wants students to practise at home on phones and tablets. A private teacher view could show completed activities and common difficulties. That’s a proposal for future versions.'],
 ['recommendations',/recommend|improvement|what should|suggestions/,'Give individual students time to think and explain decisions. Use short illustrated examples and spoken prompts, give the waiting students a question, and recap for anyone who missed the lesson.'],
 ['limitations',/limitation|absen|missing class|missed|challenge|constraint|weakness|drawback/,'Students who missed a lesson had little time to catch up when they returned. The study also involved only one class, and group answers sometimes made it difficult to tell what each student understood.'],
 ['oral-followup',/follow up|oral (test|question|evaluation|assessment)|after (the )?(practicum|lessons|study)|retain|remember/,'Kelvin revisited the topics orally with the same class at Skeldon High School. Students recalled key terms and explained how they would respond to familiar situations, including learners who needed reading support.'],
 ['lesson-evaluations',/result|outcome|finding|conclu|evaluation|did (it|this|the study|the games) work|improv|what (did |have )?(the )?(students|children|learners|grade 7a|they).*learn|effective|achiev|success|how.*assess/,'Grade 7A explained safe choices, spotted warning signs in messages, considered permission and credit, and linked rights to actions that protect them. Kelvin used individual explanations and an oral follow-up as evidence. The conclusion gives no percentage gain.'],
 ['benefits',/benefit|what did (he|kelvin|the teacher) learn|professional (growth|development)|how.*help kelvin/,'Kelvin learned to start with the decision a student should be able to make. He then used a slide, a physical activity and a game to give students different ways to explain that decision.'],
 ['teaching-approaches',/approach|theor|research|pedagog|method|mayer|rosenshine|technique|strateg|literature|teaching style/,'Kelvin used guided examples, individual questioning, small-group activities and games built around decisions. A student would make a choice and then explain why. Chapter 2 links each approach to the research.'],
 ['classroom-setup',/classroom (set|environment)|equipment|shared display|device|where.*(teach|school|place|study|practicum|conducted)|which school|what school/,'Kelvin taught Grade 7A at Skeldon High School under Mr. Mahendra Algu’s supervision. A computer and shared display let the class follow the same scenario. Students could also use printed materials and listen to spoken prompts.'],
 ['problem',/problem|issue|syllabus|curriculum|ccslc|why.*(choose|chose|select|topic|citizenship)|what.*(study|project|portfolio|practicum).*about|focus of|summary|summarize|summarise/,'Kelvin’s Grade 7A students already used games, messages and online pictures. They needed practice explaining safe, responsible choices and how digital rights relate to responsibilities. The study used Module 2 of CCSLC Digital Literacy.'],
 ['objectives',/objective|goal|aims?\b/,'The four objectives were to explain digital citizenship, recognise online dangers and respond safely, act responsibly by giving others credit, and protect personal information while respecting digital rights.'],
 ['purpose',/justification|purpose|why.*(game|material|interactiv)|why did.*(make|design)|reason for/,'Kelvin wanted students to recognise risks, choose a safe response and explain their reasoning. The materials let them practise with everyday situations, then try the same idea in a game.'],
 ['lesson-reflections',/reflect|what happened|how did (each|the) lesson/,'In Lesson 1 students sometimes answered together. In Lesson 2 they named a warning sign individually. In Lesson 3 they defended a verdict with a clue. In Lesson 4 they explained which right a choice protected.'],
 ['home',/who.*(kelvin|sooknanan|made|creator|created|built|author|teacher|developed|designed)|kelvin sooknanan|about (him|kelvin|the teacher)|speciali[sz]|^kelvin$|whose|what.*(name|title).*study/,'Kelvin Sooknanan is the teacher candidate behind this Practicum II portfolio. His specialisation is Secondary TVET – Information Technology. His individual study focused on digital citizenship and online safety in Grade 7A at Skeldon High School.'],
 ['lesson-1',/netiquette/,'Netiquette means being polite and respectful online. Asking before sharing someone’s picture is one example.'],
 ['lesson-1',/digital citizenship|digital citizen|safe online|online safety|responsible behav/,'Digital citizenship means using technology and the internet safely, responsibly and respectfully. Lesson 1 starts with familiar choices, like refusing to share a password.'],
 ['lesson-2',/cyber ?bully|phishing|scam|online danger|dangerous message/,'Cyberbullying involves hurtful online behaviour. Phishing tries to trick someone into giving up private information. A scam may promise a fake prize or ask for money. Lesson 2 asks students to find a warning sign and choose a safe response.'],
 ['lesson-3',/plagiar|intellectual property|copyright|giving credit|give credit|permission/,'Plagiarism means presenting someone else’s work as your own. Lesson 3 asks students to identify the creator, ask permission when needed and give credit. They practise with Mystery Box and Credit Detective.'],
 ['lesson-4',/privacy|personal (info|detail)|right(s)? and responsib|digital rights|password|verification code|accurate information/,'Lesson 4 connects digital rights with actions. Privacy means protecting personal details and asking before posting someone’s photo. Safety includes keeping passwords and security codes private. Check information before sharing it.']
];
const chapters=all('.chapter-card').map(a=>[a.hash.slice(1),a.querySelector('h3').textContent,a.querySelector('p').textContent]);
const alias=['cyber town|cybertown','spin the wheel|colou?r wheel|the wheel','hallway ?dash','credit ?detective','knock ?knock','class ?quest|participation tracker','roll (and )?decide','spin (the )?scam','mystery (bag|box)','true (or )?false'];
const gameRx=alias.map(a=>new RegExp('\\b(?:'+a+')\\b'));
function near(a,b){
 if(a===b)return true;if(a.length<5||Math.abs(a.length-b.length)>1)return false;
 let j=0;while(j<Math.min(a.length,b.length)&&a[j]===b[j])j++;
 return a.slice(j+1)===b.slice(j+1)||a.slice(j)===b.slice(j+1)||a.slice(j+1)===b.slice(j)||a[j]===b[j+1]&&a[j+1]===b[j]&&a.slice(j+2)===b.slice(j+2)
}
const skip=new Set('the and can you about how please give tell where when which have was are for this that there did does could who what with were get why kelvin kellobot lesson his she they students student from some like their will has show more would any here your explain want find research grade online digital tell'.split(' '));
const words=s=>[...new Set(norm(s).split(' ').filter(x=>x.length>2&&!skip.has(x)).map(x=>x.replace(/s$/,'')))];
let sources;
function search(raw,filter){
 if(!sources){
  sources=[];const add=(body,ref,num,n=0)=>{
   if(body.length>16&&/[a-z]/i.test(body))sources.push({body,ref,num,n,terms:words(body)})
  };
  for(const n of all('.topic[id] p,.topic[id] li,#references li')){
   const id=n.closest('.topic[id],#references')?.id;if(titles[id]&&!n.closest('.resource-lesson'))add(n.textContent.trim(),id)
  }
  for(const [i,num,txt] of kelloLibrary.pages)for(const phrase of txt.split('\n'))add(phrase,i,num,docs[i].lesson);
  for(const [n,txt] of kelloLibrary.clips)add(txt,'film-'+n,0,n)
 }
 const ws=words(raw);if(!ws.length)return [];
 const scored=[];
 for(const s of sources){
  if(filter&&s.n!==filter)continue;
  let count=0,value=0;
  for(const w of ws){
   let k=s.terms.indexOf(w)!==-1?1:s.terms.some(v=>near(w,v))?.79:0;
   if(k){count++;value+=k*(1+w.length/12)}
  }
  if(count<Math.ceil(ws.length*.62))continue;
  scored.push([value/(1+.005*s.terms.length),s])
 }
 scored.sort((a,b)=>b[0]-a[0]);return scored.slice(0,3).map(x=>x[1])
}
function lookup(raw,n=0){
 const found=search(raw,n);
 if(!found.length)return answer('I couldn’t verify that in the portfolio. I can put your question in Kelvin’s form for you to review. Sending it requires a connection.',[['Ask Kelvin a question',()=>contact(raw)],ask('Help')],'Think');
 const a=found[0],ref=s=>typeof s.ref==='number'?doc(docs[s.ref],s.num):link(s.ref);
 const opts=found.map(ref).filter(([label],i,arr)=>arr.findIndex(k=>k[0]===label)===i);
 answer('I found this in '+opts[0][0]+'.\n“'+abridge(a.body,270)+'”',[...opts,['Ask Kelvin',()=>contact(raw)]],'Think')
}
function chaptersMenu(){answer('Which part of the study would you like to explore?',chapters.map(([id,name],i)=>link(id,(i+1)+' · '+name)).concat([link('references'),link('miscellaneous')]))}
function lessonMenu(){answer('The four lessons are in Chapter 3. Choose a topic, or try “Open the slides for Lesson 3”.',lessons.map((l,i)=>link('lesson-'+(i+1),(i+1)+' · '+l.name)).concat([link('classquest')]))}
function lessonInfo(n){
 lesson=n;topic='lesson-'+n;
 answer('Lesson '+n+' · '+lessons[n-1].name+'\n'+lessonSpeech[n],[link('lesson-'+n),...byLesson(games,n).map(play),doc(docs.find(d=>d.id==='plan-'+n)),doc(docs.find(d=>d.id==='slides-'+n)),link('handouts-'+n),link('film-'+n)])
}
function gamesMenu(n=0){const list=n?byLesson(games,n):games;answer(n?'Here are the activities for Lesson '+n+'.':'Choose from ten activities. ClassQuest is Kelvin’s participation tracker. The other nine are grouped by lesson.',[link(n?'games-'+n:'library'),...list.map(play)])}
function resource(key,n,num,raw){
 const title=types[key];
 if(!n)return answer('Which lesson would you like?',lessons.map((l,i)=>[title+' · '+(i+1),()=>resource(key,i+1,num,raw)]));
 lesson=n;
 if(key==='film')return video(n,/play|watch|start/.test(raw));
 if(key==='games')return gamesMenu(n);
 const list=byLesson(docs,n).filter(d=>key==='plan'?d.type==='Lesson plan':key==='slides'?d.type==='PowerPoint':!['Lesson plan','PowerPoint'].includes(d.type));
 const d=(/basic|earlier|teaching slides/.test(raw)?list[1]:list[0])||list[0];
 if(!d)return go('lesson-'+n);
 if(num>d.pages)return answer('That file has '+d.pages+' pages. Which one would you like?',[doc(d)]);
 if(key==='handouts'&&!/handout\b|review sheet/.test(raw))return go('handouts-'+n);
 return launch(d,num||1)
}
const sections=[
 ['miscellaneous',/miscellaneous|kit display|display kit|photo|gallery|exhibition.*(image|picture)/],
 ['references',/reference|bibliography|citation|sources/],
 ['exhibition-video',/montage|exhibition( video)?/],
 ['classroom-evidence',/recording|classroom (video|evidence|footage)|evidence.*class/],
 ['construction-timeline',/construction timeline|timeline/],['construction',/materials|resources|design of project/],
 ['library',/game library/],['chapter-1',/introduction/],['chapter-2',/literature review/],
 ['chapter-4',/reflective analysis/],['chapter-5',/conclusion/],['home',/home ?page|\bhome\b|beginning/]
];
function send(raw){
 raw=raw.trim();if(!raw)return;
 entry(raw,[],true);hush();if(checkQuiz(raw))return;
 const nums={one:1,two:2,three:3,four:4,five:5,first:1,second:2,third:3,fourth:4,fifth:5};
 let q=norm(raw).replace(/\b(one|two|three|four|five|first|second|third|fourth|fifth)\b/g,k=>nums[k]).replace(/\b(\d)(?:st|nd|rd|th)\b/g,'$1').replace(/(\d) (lesson|chapter)/g,'$2 $1').replace(/\b(?:ch|chap|chaptr|chaper|chpater|chaptre)\s*(\d)/g,'chapter $1').replace(/\b(?:leson|lessn|l|lession)\s*(\d)/g,'lesson $1');
 const cmd=/\b(go|take|bring|jump|navigate|open|play|watch|launch|visit|load|start|show|see|view|read|listen|hear|pull up|scroll|preview|display|find|lead|head)\b/.test(q);
 const question=/^(why|who|how|explain|tell|describe|what|which|did|when|is |was |summari)/.test(q);
 const chap=Number(q.match(/chapter *(\d+)/)?.[1]),num=Number(q.match(/lesson *(\d+)/)?.[1]),pg=Number(q.match(/(?:page|slide) *(\d+)/)?.[1]);
 const here=el(location.hash.slice(1))?.closest('.resource-lesson')?.dataset.lesson;
 const n=num||lesson||Number(here);
 if(!num&&/^(?:and |what about |show me |open )?(?:the |its )?(?:slides?|plans?|videos?|handouts?|games?)$/.test(q)&&/its|the |and |what about/.test(q)&&n&&n<=4){
  if(/game/.test(q))return gamesMenu(n);
  return resource(q.includes('slide')?'slides':q.includes('plan')?'plan':q.includes('video')?'film':'handouts',n,0,q)
 }
 if(!num&&/^(what about |and )(?:number )?[1-4]$/.test(q)&&lesson)return lessonInfo(Number(q.at(-1)));
 if(/^(next|previous) lesson/.test(q)&&n)return go('lesson-'+clamp(n+(q.startsWith('next')?1:-1),1,4));
 if(/how many lessons|number of lessons/.test(q))return answer('Kelvin taught four lessons, each lasting 70 minutes.',lessons.map((l,i)=>link('lesson-'+(i+1),l.name)));
 if(/(why|how).*mystery (bag|box)/.test(q)&&/bag/.test(q))return answer('The Lesson 3 plan calls it Mystery Bag. Kelvin used a box for the finished set of illustrated cards.',[link('plan-3'),play(gameById('mystery-web'))]);
 if(/about you|yourself|what do you do/.test(q))return answer('I’m KelloBot. I know the chapters, the lesson materials and Kelvin’s activities. Pick a route or tell me what to open.',[ask('Tour'),ask('Games'),ask('Tricks')],'Wave');
 if(/^(open|show|take|bring|go|visit|view|jump|lead|navigate|scroll)/.test(q)&&/\b(materials|resources)\b/.test(q)&&!num)return go('construction');
 if(/^(?:show me |open |take me to |go to )?(?:the )?(?:report|individual study|study)$/.test(q))return go('chapter-1');
 if(/\bgame library\b|\bbrowse games\b|(?:take|bring|send|direct|lead) me to (?:the )?games|^open games$/.test(q))return go('library');
 if(/^(how (can|do) i get to|where (can i find|is)) chapter/.test(q)&&chap&&chap<=5)return go('chapter-'+chap);
 if(/^(take|show|bring|send|direct|lead|go|navigate|scroll|jump).*\b(chapters|chapter list)\b/.test(q))return go('chapters');
 if(/how many chapters|number of chapters/.test(q))return answer('There are five chapters, followed by References and the kit display.',chapters.map(([id,title],i)=>link(id,(i+1)+' · '+title)));
 if(/question|answer|explain/.test(q)&&/participation|classquest/.test(q)&&/how|why/.test(q))return answer('ClassQuest organised individual turns and tracked participation across all four lessons. The students’ explanations gave Kelvin evidence of what they understood.',[play(gameById('classquest-game')),link('teaching-approaches')]);
 if(/(games?.*(speak|talk|read|voice|listen|sound|audio|spoken))/.test(q)&&/which|what|list|show/.test(q))return answer(faq[3][2],['knock-knock-game','scam-web','true-false-web'].map(id=>play(gameById(id))));
 if(/(how many|list|what|which).*(games?|activities).*(lesson|used|created|made|are there)/.test(q))return gamesMenu(num>0&&num<5?num:0);
 if(/\b(how|what|why|tell|explain|summarize)\b.*(subject|speciali[sz]ation|study title|title of the)/.test(q))return answer(faq[q.includes('title')?1:0][2],[link('home')]);
 if(/^(it|yes|sure|ok|okay|go ahead|please|do it|take me there|show me|go there|open it|play it|play that|show me that|lets go|yes please)$/.test(q)&&previousAction)return previousAction();
 if(/\b(ask kelvin|email|contact|message kelvin|question form|write to kelvin)\b/.test(q))return contact();
 if(/\b(settings|preferences|customi[zs]e|hide yourself|change your|stay still)\b/.test(q))return preferences();
 if(/^(stop|bye|goodbye|close|close chat|see you)$/.test(q)){closeChat();endTour();return}
 if(/\b(tour|guide me|walk me through|show me around)\b/.test(q))return tourMenu();
 if(/quiz|test me|ask me|challenge me/.test(q))return quizMe(num>=1&&num<=4?num:0);
 if(/\b(tricks|moves|animations|perform)\b/.test(q))return tricks();
 const moveText=q.replace(/^(?:please |can you |could you |kellobot |do a |do the |show me a |do |a )+/g,'').replace(/ please$/,'');
 if(/^(?:read sideways|sideways read|sit (?:sideways )?and read(?: a book)?|read on (?:a |the )?(?:ledge|platform)|side read)$/.test(moveText))return trick('Side Read');
 const name=KelloRig.moves.find(m=>m.toLowerCase()===moveText);
 if(name||/^(jump|backflip|back flip|peek (left|right|top|bottom)|go to sleep|do a flip|sit|wave at me)$/.test(moveText))return trick(name||(moveText.startsWith('peek')?'Peek '+moveText.slice(5):moveText==='jump'?'Leap':moveText==='sit'?'Perch':moveText.startsWith('wave')?'Wave':moveText.includes('sleep')?'Sleep':'Flip'));
 if(/\b(what (does|is) (the )?kb|why kb|kb stand|kb mean|your (badge|initials)|letters on your|\bkb$)/.test(q))return answer('KB stands for KelloBot. The badge on my blazer is mine. The KS beside me at the top of the page stands for Kelvin Sooknanan.',[ask('Who is Kelvin?'),ask('Tricks')],'Salute');
 if(/\b(what are you wearing|your (outfit|suit|jacket|tie|blazer|clothes|uniform|appearance)|why (are you|do you) dressed|who do you look like|why do you look like)\b/.test(q))return answer('I borrowed Kelvin’s college look from his exhibition photo. Navy blazer, white shirt, striped tie, grey pinstripe trousers and black shoes. The glowing earpieces are mine.',[link('home','See Kelvin’s photo'),['Show me the back',()=>trick('Spin')]],'Wink');
 if(/^(hi|hello|hey|hiya|good (morning|evening|afternoon)|yo)( kellobot| there)?$|who are you|what is your name|who is kellobot|how are you|who made you/.test(q))return answer('I’m KelloBot, Kelvin’s little robotic guide. I narrate parts of this portfolio and can help you find the lessons, open a game or explore the study.',[ask('Tour'),ask('Games'),ask('Tricks')],'Wave');
 if(/^(thanks|thank you|nice|cool|great|awesome)/.test(q))return answer('Anytime! I’ll be right here by the KS icon.',[ask('Tour'),ask('Quiz me')],'Wink');
 if(/help|what can you|commands|how (does|do) (this|you) work/.test(q))return answer('Try “What changed after Lesson 1?”, “Play CyberTown”, “Open slide 6 of Lesson 2” or “Peek left”. I search the portfolio on this device. Alt + K opens or closes our chat.',[ask('Chapters'),ask('Lessons'),ask('Tricks'),['Ask Kelvin',()=>contact()]]);
 if(/next chapter|previous chapter|^next$|^back$/.test(q)){const i=Number(activePage.id.split('-')[1])||0;return go((q==='back'||q.includes('previous'))?(i>1?'chapter-'+(i-1):'home'):(i===5?'references':'chapter-'+(i+1)))}
 if(/where am i|this page|what page|this section/.test(q)){const id=location.hash.slice(1)||'home';return answer('You’re at '+(titles[id]||titles[activePage.id])+'. '+(activePage.querySelector('.story')?.textContent||''),[ask('Chapters'),ask('Tour')])}
 if(/example|more about (this|that)|tell me more/.test(q)&&topic){
  if(topic==='purpose')return answer('In Lesson 4, Knock Knock speaks each visitor’s request aloud. Students can listen and choose how to protect their personal information.',[play(gameById('knock-knock-game')),link('lesson-4')]);
  if(topic==='supervisor-feedback')return answer('In Hallway Dash, one student took a turn, identified a particular warning sign in a message and explained what to do next.',[play(gameById('hallway-dash')),link('lesson-reflections')]);
  if(['problem','target-group','objectives','lesson-evaluations'].includes(topic))return answer('In Credit Detective, a student has to explain which clue supports a verdict about someone’s work. Kelvin could hear the reasoning behind the answer.',[play(gameById('credit-detective')),link('lesson-reflections')]);
  if(topic.startsWith('lesson-')&&lesson)return lessonInfo(lesson)
 }
 if(/\b(read|listen|hear|narrate)\b/.test(q)&&!/read aloud|read(ing)? support/.test(q)){
  const id=chap&&chap<=5?['','problem','target-group','plan-of-approach','reflective-teaching','lesson-evaluations'][chap]:num?'lesson-'+num:faq.find(f=>f[1].test(q))?.[0]||topic||location.hash.slice(1);
  const track=all('button[data-narration]').find(btn=>btn.dataset.narration===id);
  if(track&&listenEnabled){go(id);playKello(track);return}
 }
 if(chap){
  if(chap>5)return chaptersMenu();
  const [id,title,desc]=chapters[chap-1];if(cmd||!question)return go(id);
  topic=id;return answer('Chapter '+chap+' · '+title+'\n'+desc,[link(id),...all('.topic[id]',el(id)).filter(n=>titles[n.id]).map(n=>link(n.id))])
 }
 if(/\bchapters\b|table of contents/.test(q))return chaptersMenu();
 if(num>4)return lessonMenu();
 if(/(after|changed|feedback|supervis|how long|how many|reflect|timeline|duration|challenge|why.*voice)/.test(q)&&!(/(why|how).*(made|built)/.test(q)&&!q.includes('long'))){
  const hit=faq.find(f=>f[1].test(q));if(hit){topic=hit[0];if(cmd&&!question)return go(topic);return answer(hit[2],[link(topic),...(['supervisor-feedback','purpose','target-group','problem','objectives','lesson-evaluations'].includes(topic)?[ask('Show me an example')]:[])])}
 }
 if(/(slides?|power ?point|ppt|handouts?|lesson plans?|review sheet|plan(s)? (for|of|lesson)|lesson \d plan|videos?|film|how.*(made|built|created|constructed)|making of)/.test(q)&&!/montage|exhibition|classroom (video|recording)/.test(q)){
  const key=/video|film|made|built|making|created|constructed/.test(q)?'film':/slide|power ?point|ppt/.test(q)?'slides':/handout|review sheet/.test(q)?'handouts':'plan';
  const g=games.find((g,i)=>gameRx[i].test(q));
  if(!/why|who (made|built|created)/.test(q)){
   if(g?.lesson===0&&key==='film')return video(0,cmd);
   if(question&&!cmd&&key!=='film'&&/what.*(on|in|say|teach|cover)/.test(q)&&n&&pg){
    const d=docs.findIndex(d=>d.id===key+'-'+n),txt=kelloLibrary.pages.find(([j,p])=>j===d&&p===pg);
    if(txt)return answer(abridge(txt[2]),[doc(docs[d],pg)])
   }
   return resource(key,num||g?.lesson||n,pg,q)
  }
 }
 if(/picture (board|cards)|die [12]|dice template|scam (tickets|cards|answer key)|mystery box cards|true (or )?false cards|answer key/.test(q)){
  const d=docs.slice(14).find(d=>norm(d.title).includes(q.replace(/^(open|show me|show|view)( the)? /,'')));
  if(d)return launch(d);
  return answer('Here are Kelvin’s printable materials.',docs.slice(14).map(d=>doc(d)))
 }
 const exact=games.find((g,i)=>gameRx[i].test(q))||games.find(g=>q.split(' ').some(w=>near(norm(g.title).replace(/ /g,''),w)));
 if(exact&&!/timeline|how long|why.*(spoken|read|audio|voice)/.test(q)){
  lesson=exact.lesson;topic=lesson?'lesson-'+lesson:'classquest';
  if((cmd&&!question)||/^play|^open|^launch/.test(q))return launch(exact);
  return answer(exact.title+' · '+(lesson?'Lesson '+lesson:'All four lessons')+'\n'+exact.desc,[play(exact),link(topic),link('film-'+lesson,'How it was made')])
 }
 if(/game|activit/.test(q)&&!/(why|benefit|advantage|purpose|voice|reading|sound)/.test(q)&&(!question||/what games|list|how many games|which (games?|activities)/.test(q)))return gamesMenu(num||(/that|this|its|the games/.test(q)?n:0));
 if(num&&(!question||/what.*lesson|explain lesson|about lesson|which lesson/.test(q))&&!/why|feedback|after|when|how many/.test(q)){
  lesson=num;if(cmd)return go('lesson-'+num);return lessonInfo(num)
 }
 if(/^(the )?lessons$|show.*lessons|all lessons|which lessons|^(take me to|open) (the )?lessons/.test(q))return lessonMenu();
 const direct=sections.find(f=>f[1].test(q));
 if(direct&&(!question||cmd||/where/.test(q))&&!/at home|home use/.test(q)){
  if(/play|watch/.test(q)&&['exhibition-video','classroom-evidence'].includes(direct[0]))return video(direct[0],true);
  return go(direct[0])
 }
 const hit=faq.find(f=>f[1].test(q));
 if(hit){
  topic=hit[0];if(/^lesson-\d$/.test(topic))lesson=Number(topic.at(-1));
  if(cmd&&!question&&!q.includes('example'))return go(topic);
  const opts=[link(topic)];
  if(['supervisor-feedback','purpose','target-group','problem','objectives','lesson-evaluations'].includes(topic))opts.push(ask('Show me an example'));
  if(topic==='teaching-approaches')opts.push(link('references'));
  if(topic==='lesson-evaluations')opts.push(link('oral-followup'));
  if(/^lesson-\d$/.test(topic))opts.push(...byLesson(games,lesson).map(play));
  return answer(hit[2],opts)
 }
 if(direct)return go(direct[0]);
 if(num&&q.length<28&&!question)return lessonInfo(num);
 return lookup(raw,num)
}
requestAnimationFrame(tick);
})();

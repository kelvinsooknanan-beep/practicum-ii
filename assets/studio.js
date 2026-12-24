(()=>{
'use strict';
const lines={"project":"Take a closer look. You can turn the projection, enlarge it, or open the original source.","room":"Welcome to the Individual Study Kit Display. Kelvin brought the materials from all four lessons to the college. Pick something to explore.","dice":"Add the dice and find that number on the picture board. What is the person doing, and what could happen next?","wheel":"Spin the wheel and draw a ticket from the matching container. Read the message and decide if it’s cyberbullying, phishing, a scam or a safe choice.","bag":"Kelvin prepared short situations about using other people’s work. The cards in the orange box let pupils draw one example at a time.","truth":"Turn over a blue card and read the statement. If it is true, explain why. If it is false, correct the statement.","laptop":"The laptop and projector brought the lessons into the display through the classroom montage. The separate monitor was for Kit Arcade.","boards":"Each of these four posters sets out what the students should be able to do by the end of a lesson.","screen":"Here you can see how the materials came together, from the first picture cards to the final slides.","choice1":"The team answered correctly. But how would you know whether every student understood?","reveal1":"Kelvin kept the teams. In the next lesson he paused before calling on one student, then asked for the warning sign.","choice2":"A student can see the message, but has trouble reading it. How would you give that student a turn?","reveal2":"The games could read the words aloud. Students could listen, make a choice, and explain their thinking.","choice3":"Two posters look almost the same. How would you check that the student knows who deserves credit?","reveal3":"In Credit Detective, students used clues to find the original creator and choose the credit line.","choice4":"The points are on the screen. What else would you listen for before the lesson ends?","reveal4":"Kelvin asked for an individual explanation. The points showed participation. The explanation showed the reasoning behind a choice.","student1":"Think about what a good digital citizen would do. Then try the choices yourself.","student2":"Watch for messages that put pressure on you to act quickly. Look for the warning sign.","student3":"Follow the clues. Who made the work, and how should you use it?","student4":"Think about the right you want to protect, and what you can do to protect it.","teacher":"Take the teacher's seat. Choose an objective to see the activity, the materials, and how Kelvin checked for understanding.","making":"These materials took shape over fifty two days. Move the line across the slide to see what changed.","done":"You've finished this lesson. You can play the classroom game or see how Kelvin taught it.","encourage":"Take your time. What clue did you notice? Try explaining the choice in your own words.","arcade":"At this monitor, visitors could try six games and activities. The projector showed the class montage at the same time. Pick up the controller to browse the arcade."};
const kb=window.studioGuide, study=window.KBstudy, q=(s,base=box)=>base.querySelector(s), qa=(s,base=box)=>[...base.querySelectorAll(s)], esc=escapeHTML;
const box=document.createElement('dialog'),cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=p=>cl(p)**2*(3-2*cl(p)),now=()=>performance.now()/1000;
const pagesMap={lesson:'Lesson Practice',change:'Teaching Decisions',making:'Material Design',assess:'Lesson Evidence',projector:'Projector'};
const ico={"lesson": "M3 5h5q3 0 4 2 1-2 4-2h5v14h-5q-3 0-4 2-1-2-4-2H3ZM12 7v14", "change": "M12 21v-6a7 7 0 0 1 7-7h2m-5-5 5 5-5 5M12 15a7 7 0 0 0-7-7H3m5-5L3 8l5 5", "making": "m4 15-1 6 6-1L21 8a2 2 0 0 0 0-3l-2-2a2 2 0 0 0-3 0ZM14 5l5 5M4 15l5 5M3 5h6M3 9h3", "assess": "M7 4H4v17h16V4h-3M8 3h8v4H8Zm0 11 3 3 5-6", "projector": "M3 4h18v12H3zM12 16v5M8 21h8M10 8v4l4-2Z",sound:'M11 5 6 9H3v6h3l5 4ZM15 8q4 4 0 8M18 5q7 7 0 14',quiet:'M11 5 6 9H3v6h3l5 4Zm4 4 6 6m0-6-6 6',close:'M5 5 19 19M19 5 5 19',back:'M20 12H4M11 5l-7 7 7 7',play:'M6 4 20 12 6 20Z',project:'M4 3h16v13H4zM12 16v5M8 21h8M8 7h8m-8 4h4',kit:'M2 7 12 2l10 5v10l-10 5-10-5ZM2 7l10 5 10-5M12 12v10',big:'M14 4h6v6M4 14v6h6M20 4l-6 6M4 20l6-6',redo:'M4 4v6h6M4 10a8 8 0 1 1 0 5'};
const iconSVG=id=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+ico[id]+'"/></svg>';
const button=(label,action,cls='',title='')=>'<button type="button" class="'+cls+'" data-do="'+esc(action)+'"'+(title?' aria-label="'+esc(title)+'" title="'+esc(title)+'"':'')+'>'+label+'</button>';
const tool=(id,action,title)=>button(iconSVG(id),action,'xs-tool',title);
const tag=s=>'<div class="xs-tag">'+s+'</div>',chip=(s,a,sel)=>button(s,a,'xs-chip'+(sel?' is-on':'')).replace('type="button"','type="button" aria-pressed="'+!!sel+'"');
const doc=id=>docs.find(d=>d.id===id),pageURL=(id,n=1)=>doc(id).path+'/'+n+'.webp',docBtn=(id,p=1,name)=>button(iconSVG('big')+(name||esc(doc(id).title)),'doc:'+id+':'+p,'xs-link');
const gameBtn=(id,title)=>button(iconSVG('play')+(title||esc(gameById(id).title)),'game:'+id,'xs-primary');
const goto=(id,name)=>button(name+' ↗','go:'+id,'xs-link'),pic=(src,alt,cls='')=>'<img draggable="false" class="'+cls+'" alt="'+esc(alt)+'" src="'+esc(src)+'">';
// The album opens with a wide view. Keep the page's editorial layout and
// use the very same image, caption and alt text in the album and projector.
const album69=qa('#miscellaneous .kit-photo',document).map((figure,position)=>({position,
 order:Number(figure.dataset.albumOrder),
 url:q('a',figure).getAttribute('href'),
 name:q('figcaption',figure).textContent.trim(),
 alt:q('img',figure).alt
}));
const gallery=album69.slice().sort((a,b)=>a.order-b.order);
function stepPhoto69(index,dir){
 const position=(gallery[index].position+dir+album69.length)%album69.length;
 return gallery.indexOf(album69[position])
}
qa('[data-visit]',document).forEach(b=>b.addEventListener('click',()=>opening('room',{launchMode:b.dataset.visit})));
document.getElementById('ke-step')?.addEventListener('click',()=>{
 const url=photoViewer.dataset.selected||photoViewer.querySelector('.kit-viewer-image').src;
 const i=gallery.findIndex(g=>new URL(g.url,document.baseURI).href===url)+1;
 photoViewer.close();opening('room',{launchMode:'match'+(i||1)})
});
const audioCache=new Map();
const bank={};
let source,spoken='',ticket=0,muted=false,started,loop=0,painted=-1,disposers=[],step=null,handle=null,goBack=null,slide=0,srcDeck=[],lessonNo=1,playerFocus,stageMuted=false;
function loadSound(id){
 const room=id.startsWith('v');
 const key=room?(id.startsWith('vAskgoals')?'objectives':id.startsWith('vAsk')?'replies':'narration'):/^(question|why)/.test(id)?'practice':'voice';
 if(!bank[key]){
  const path=room?'assets/room/'+key+'.js?v=61':'assets/studio-'+key+'.js?v='+(key==='voice'?61:46);
  const label={replies:'KitReplies',objectives:'KitObjectives',narration:'KitNarration',practice:'studioPractice',voice:'studioVoice'}[key];
  bank[key]=window.loadPortfolioScript(path).then(()=>{
   if(!window[label])throw new Error('Missing audio');
   return window[label]
  }).catch(error=>{delete bank[key];throw error});
 }
 return bank[key]
}
function hushStudio(){
 ticket++;
 if(source){source.onended=null;try{source.stop()}catch{}source.disconnect();source.voiceGain?.disconnect();source=null}
 if(window.kelloSpeaking){window.kelloSpeaking=false;siteSound.refresh()}
}
async function speak(id,offset=0,prepare=null){
 hushStudio();spoken=id;
 
 if(exitPrompt.open||!id||muted||!kb.volume()||!box.open||document.hidden||player.open)return;
 const serial=ticket;
 try{
  const ctx=kb.context(),dynamic=id[0]==='@',v=dynamic?{[id]:true}:await loadSound(id);
  if(serial!==ticket||!v[id])return;
  if(audioCache.size>10&&!audioCache.has(id))audioCache.delete(audioCache.keys().next().value);
  if(prepare&&!audioCache.has(id))audioCache.set(id,prepare(ctx).catch(()=>kb.voiceAudio(id.slice(1),ctx).then(x=>x.buf)));
  if(!audioCache.has(id))audioCache.set(id,dynamic?kb.voiceAudio(id.slice(1),ctx).then(x=>x.buf):ctx.decodeAudioData(Uint8Array.from(atob(v[id]),x=>x.charCodeAt(0)).buffer));
  const buf=await audioCache.get(id);
  if(serial!==ticket||exitPrompt.open||document.hidden||player.open||!box.open||ctx.state!=='running')return;
  const gain=ctx.createGain();gain.gain.value=kb.volume();gain.connect(ctx.destination);
  source=ctx.createBufferSource();source.buffer=buf;source.voiceGain=gain;source.connect(gain);
  source.onended=()=>{if(ticket===serial){source=null;window.kelloSpeaking=false;siteSound.refresh()}gain.disconnect()};
  source.startedAt=ctx.currentTime-offset;source.start(0,Math.min(offset,buf.duration));window.kelloSpeaking=true;siteSound.refresh()
 }catch{if(ticket===serial){audioCache.delete(id);q('.xs-voice').title='Audio unavailable · captions on'}}
}
function voiceUI(){
 const v=q('.xs-voice'),off=muted||!kb.volume();
 v.innerHTML=iconSVG(off?'quiet':'sound');v.setAttribute('aria-pressed',String(!off));
 v.title=kb.volume()?(muted?'Unmute KelloBot':'Mute KelloBot'):'Enable voice in site settings';v.setAttribute('aria-label',v.title);
}
function hear(id,label){return button(iconSVG('sound')+label,'speak:'+id,'xs-hear')}
function voice(id){return '<div class="xs-say">'+button(iconSVG('sound'),'speak:'+id,'xs-tool','Replay KelloBot')+'<span>'+esc(lines[id])+'</span></div>'}
function actorBox(cls=''){return '<div class="xs-bot '+cls+'" aria-hidden="true"></div>'}
function actor(opt={},hand){
 const host=q('.xs-bot');if(!host)return;
 const {canvas,rig}=kb;
 if(canvas.parentElement!==host){
  host.prepend(canvas);canvas.className='xs-actor';
  const px=rig.api==='WebGL'?Math.min(512,Math.max(260,Math.ceil(host.offsetWidth*1.5))):204;if(canvas.width!==px)canvas.width=canvas.height=px
 }
 const t=now();
 rig.draw({t,dir:1,phase:((t-started)/2)%1,action:source?'Talk':'Idle',speechLevel:source?.buffer?.duration?(.35+.31*Math.sin(19*t)+.13*Math.sin(29*t)):null,...opt,handPoint:hand})
}
function animate(t){
 if(!box.open)return;
 loop=requestAnimationFrame(animate);
 if(document.hidden||player.open||exitPrompt.open||!step||t-painted<(kb.rig.api==='WebGL'?30:48))return;
 painted=t;
 if(body.scrollTop>0){
  const hero=q('.xs-bot');
  if(hero&&hero.getBoundingClientRect().bottom<0)return
 }
 step(now()-started)
}
function dispose(){
 for(const off of disposers.splice(0))off();
 step=handle=goBack=null;hushStudio();spoken='';
 qa('video').forEach(v=>{v.pause();v.removeAttribute('src');v.load()})
}
function on(target,type,fn,options){target.addEventListener(type,fn,options);disposers.push(()=>target.removeEventListener(type,fn,options))}
function opening(key,options={}){
 if(!box.open||key!=='room'||options.unavailable){releaseWalk();roomMemory=null}
 else if(options.overview)roomMemory=null;
 if(key==='room'){
  if(activePage.id!=='miscellaneous')return leave('miscellaneous')
 }else if(!['apartment','lab','pocket','hear67'].includes(key)&&!Object.prototype.hasOwnProperty.call(pagesMap,key))return;
 if(key==='room'&&(options.photo??-1)<0&&!options.unavailable)screenVisit.begin(options.standalone);
 else if(key!=='room'||options.unavailable)screenVisit.end();
 qa('.xs-help').forEach(n=>n.remove());
 if(!box.open){
  showMenu(false);if(settings.open)settings.close();
  pauseVideos(main);stopExternal();kb.borrow();muted=options.muted??(stageMuted||!kb.voice());
  root.classList.add('studio-open');box.showModal();cycle();loop=requestAnimationFrame(animate);
  if(!muted&&kb.volume())try{kb.context()}catch{}
 }
 dispose();started=now();
 root.classList.toggle('viewing-room',key==='room');box.dataset.view=key;box.setAttribute('aria-label','Practicum II · '+(pagesMap[key]||({pocket:'My kit and visits',hear67:'Listen first',lab:'Game lab',apartment:'KelloBot’s apartment'})[key]||'3D Exhibition'));
 qa('[data-pagekey]').forEach(e=>{e.setAttribute('aria-pressed',String(e.dataset.pagekey===key))});
 q('select').value=key==='room'?'':key;
 box.classList.toggle('nx-extra',['lab','apartment','pocket','hear67'].includes(key));q('.xs-back').hidden=true;voiceUI();
 q('.xs-view').replaceChildren();q('.xs-view').scrollTop=0;
 siteSound.cue('tap',1,.56);
 if(savedWalk&&key==='room'&&(options.photo??-1)<0&&!options.unavailable){
  const old=savedWalk;savedWalk=null;
  body.append(old.host);disposers=old.disposers;handle=old.handle;goBack=old.goBack;
  old.wake(options.overview,options.launchMode);return
 }
 const view={pocket:field67.pocket,hear67,lab:gameLab,apartment:apartmentView,room:roomView,lesson:lessonView,change:changeView,making:makingView,assess:assessView,projector:projection}[key];
 view(options);if(goBack&&!q('.kr'))q('.xs-back').hidden=false;
 if(step)step(0);
 if(!box.contains(document.activeElement)||document.activeElement===box)body.focus({preventScroll:true})
}
function show(html){
 const body=q('.xs-view');body.innerHTML=html;body.scrollTop=0
}
function close(){
 if(exitPrompt.open)exitPrompt.close();
 exitPending=null;
 screenVisit.end();
 if(box.open)box.close();
 if(!root.classList.contains('studio-open'))return;
 dispose();releaseWalk();roomMemory=null;cancelAnimationFrame(loop);root.classList.remove('studio-open','viewing-room');
 kb.restore();q('.xs-view').replaceChildren();siteSound.refresh();cycle()
}
function leave(id){requestExit(()=>kb.go(id))}
function launch(id,p,game,b){
 const r=game?gameById(id):doc(id);if(!r)return;
 hushStudio();playerFocus=b;
 qa('video').forEach(v=>v.pause());
 openPlayer(r,game,b);if(!game&&p>1)changePage(p)
}
box.id='study-studio';box.setAttribute('aria-label','Explore Practicum II');
box.innerHTML='<header class="xs-head"><span class="xs-logo">'+iconSVG('kit')+' Practicum II</span><span class="xs-visit">'+iconSVG('kit')+'<span><small>3D Exhibition</small>Individual Study Kit Display</span></span>'+button(iconSVG('back'),'back','xs-tool xs-back','Back')+'<nav aria-label="Practicum activities" class="xs-nav">'+Object.entries(pagesMap).map(([key,name])=>'<button data-pagekey="'+key+'" data-do="open:'+key+'">'+iconSVG(key)+name+'</button>').join('')+'</nav><select aria-label="Choose an experience">'+Object.entries(pagesMap).map(([key,name])=>'<option value="'+key+'">'+name+'</option>').join('')+'</select>'+button('','mute','xs-tool xs-voice','Mute KelloBot')+button(iconSVG('close'),'close','xs-tool xs-close','Close experience')+'</header><div class="xs-view" tabindex="-1"></div>';
document.body.append(box);
const body=q('.xs-view');

// Keep the room, player position and immersive session alive until a choice is made.
const exitPrompt=document.createElement('dialog');
exitPrompt.id='exhibition-exit';
exitPrompt.setAttribute('aria-labelledby','kr-exit-title');
exitPrompt.setAttribute('aria-describedby','kr-exit-note');
exitPrompt.innerHTML='<header>'+iconSVG('kit')+'<span>3D exhibition</span></header>'+
 '<h2 id="kr-exit-title">Leave the exhibition?</h2>'+
 '<p id="kr-exit-note">Are you sure you want to leave? You’ll return to the Miscellaneous section of the portfolio.</p>'+
 '<div><button type="button" data-stay autofocus>Stay in exhibition</button><button type="button" data-leave>Leave and return to site</button></div>';
document.body.append(exitPrompt);
let exitHold=null,exitPending=null;
function requestExit(next){
 if(!box.open||box.dataset.view!=='room'){close();next?.();return}
 if(exitPending||exitPrompt.open)return;
 const focus=document.activeElement;
 exitPending={focus,next};
 const note=exitPrompt.querySelector('p');
 note.textContent=next?'Are you sure you want to leave the 3D room and return to the portfolio?':'Are you sure you want to leave? You’ll return to the Miscellaneous section of the portfolio.';
 exitPrompt.showModal();
 exitPending.restore=exitHold?.();
 // The photo album can speak even when the 3D room is parked.
 if(!exitPending.restore&&source){
  const name=spoken,at=Math.max(0,source.context.currentTime-source.startedAt);
  hushStudio();
  exitPending.restore=()=>{if(name===spoken)speak(name,at)}
 }
}
function decideExit(leave){
 if(!exitPending)return;
 const action=exitPending;exitPending=null;
 if(exitPrompt.open)exitPrompt.close();
 if(leave){
  const leap=!!q('.kr-ready');close();if(leap&&!action.next)kb.cross65?.('return');action.next?.()
 }else{
  action.restore?.();
  if(action.focus?.isConnected)action.focus.focus({preventScroll:true})
 }
}
exitPrompt.querySelector('[data-stay]').onclick=()=>decideExit(false);
exitPrompt.querySelector('[data-leave]').onclick=()=>decideExit(true);
exitPrompt.addEventListener('cancel',e=>{e.preventDefault();decideExit(false)});
window.addEventListener('keydown',e=>{
 if(!exitPrompt.open)return;
 e.stopImmediatePropagation();
 if(e.key==='Escape'){e.preventDefault();if(!e.repeat)decideExit(false)}
},true);


// Only the 3D visit owns this session. Never leave a visitor's existing
// full screen mode or take it back from a game or a video player.
const screenVisit=(()=>{
 const html=document.documentElement;
 const full=()=>document.fullscreenElement||document.webkitFullscreenElement;
 const request=html.requestFullscreen||html.webkitRequestFullscreen;
 const exit=document.exitFullscreen||document.webkitExitFullscreen;
 const embedded=window.self!==window.top;
 const available=()=>!!request&&!!exit&&(document.fullscreenEnabled??document.webkitFullscreenEnabled)!==false;
 const restricted=()=>embedded&&!available();
 // Keep the portfolio's normal countdown and routing in the standalone tab.
 function openRoomTab(){
  const url=new URL(location.href);
  if(!/^https?:$/.test(url.protocol))return false;
  url.search='?exhibition=3d';url.hash='miscellaneous';
  try{
   const tab=window.open(url.href,'_blank');
   if(!tab)return false;
   try{tab.opener=null}catch{}
   return true
  }catch{return false}
 }
 const mobile=()=>{
  const ua=navigator.userAgent;
  if(/Windows (NT|95|98)/i.test(ua))return false;
  if(/iPad|iPhone|iPod|Android|Mobile/i.test(ua)||navigator.userAgentData?.mobile)return true;
  if(!navigator.maxTouchPoints)return false;
  if(/MacIntel/.test(navigator.platform))return true;
  return matchMedia('(pointer:coarse) and (hover:none)').matches&&
   !matchMedia('(any-pointer:fine)').matches&&Math.min(screen.width,screen.height)<950
 };
 const portrait=matchMedia('(orientation:portrait)');
 const control=document.createElement('button');
 control.type='button';control.className='xs-tool kr-expand';control.hidden=true;
 q('.xs-close').before(control);
 const heading=q('.xs-visit > span'),name=heading.lastChild;
 const prompt=document.createElement('button');
 prompt.type='button';prompt.textContent='Enter full screen';
 prompt.style.cssText='display:block;color:#90fff1;background:none;border:0;padding:0;font:inherit;cursor:pointer;text-decoration:underline;text-underline-offset:3px';
 heading.append(prompt);prompt.hidden=true;
 let session=null;
 function label(){
  const current=full();
  const pop=!!session&&embedded&&(restricted()||session.denied);
  const invite=!!session?.waiting&&!current&&available();
  name.textContent=invite?'':'Individual Study Kit Display';
  prompt.style.display=invite?'block':'none';prompt.hidden=!invite;
  control.hidden=!session||(!pop&&!available())||!!current&&(current!==html||!session.owned);
  const title=pop?'Open the 3D exhibition in a new tab':current?'Exit full screen':'Enter full screen';
  if(control.title===title)return;
  control.title=title;control.setAttribute('aria-label',title);
  control.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(pop?'M14 3h7v7M21 3L10 14M10 4H4v16h16v-6':current?'M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6':'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5')+'"/></svg>'
 }
 function unlock(s){
  if(s?.locked)try{screen.orientation.unlock()}catch{}
  if(s)s.locked=false
 }
 // Fullscreen puts its element above any already open dialog. Raise the
 // same modal in the same task, preserving the canvas and focused control.
 function raise(s){
  if(!s?.owned||s.stacked||full()!==html)return;
  s.stacked=true;
  if(!box.open||player.open||exitPrompt.open)return;
  const focus=document.activeElement;
  box.close();box.showModal();
  if(focus&&box.contains(focus))focus.focus({preventScroll:true})
 }
 function orient(s){
  if(!s||s!==session||s.locked||!s.phone||!screen.orientation?.lock||full()!==html||!s.owned)return;
  s.locked=true;
  try{Promise.resolve(screen.orientation.lock('landscape')).catch(()=>{s.locked=false})}catch{s.locked=false}
 }
 function leave(s){
  unlock(s);
  if(!s?.owned||full()!==html||!exit)return;
  s.owned=false;
  try{Promise.resolve(exit.call(document)).catch(()=>{})}catch{}
 }
 function enter(s){
  if(!s||!available()||full()){label();return}
  s.waiting=false;s.denied=false;label();
  s.stacked=false;s.owned=true;
  const denied=()=>{s.owned=false;s.denied=true;if(session===s)label()};
  try{
   const result=request.call(html,{navigationUI:'hide'});
   Promise.resolve(result).then(()=>{
    if(s!==session){if(!session)leave(s);return}
    raise(s);orient(s);label()
   },denied)
  }catch{denied()}
 }
 function changed(){
  if(!session)return;
  if(!full()){unlock(session);session.owned=false}
  else {raise(session);orient(session)}
  label()
 }
 document.addEventListener('fullscreenchange',changed);
 document.addEventListener('webkitfullscreenchange',changed);
 control.onclick=()=>{
  if(!session)return;
  if(full())leave(session);
  else if(embedded&&(restricted()||session.denied))openRoomTab();
  else enter(session)
 };
 prompt.onclick=()=>enter(session);
 // A new tab cannot inherit the activation from a click in another document.
 // Only arm this once. Esc, photos and later clicks never reclaim full screen.
 function firstMove(e){
  if(!session?.waiting||!e.isTrusted||!e.target.closest?.('.kr-ready'))return;
  if(e.type==='keydown'){
   if(e.metaKey||e.altKey||e.ctrlKey||!/^([wasd]|Arrow(Up|Right|Left|Down))$/i.test(e.key))return
  }else if(!e.target.matches('.kr > canvas')||e.button!==0)return;
  enter(session)
 }
 box.addEventListener('click',firstMove,true);
 box.addEventListener('keydown',firstMove,true);
 function begin(standalone){
  if(session)return;
  session={owned:false,locked:false,phone:mobile(),waiting:standalone&&available()&&!full()};
  label();
  // Keep the normal request in the entry click, before any asset or audio promises.
  if(!session.waiting)enter(session)
 }
 function end(){
  const s=session;session=null;
  leave(s);label()
 }
 return {begin,end,mobile,restricted,openRoomTab,phone:()=>session?.phone??mobile(),portrait}
})();

box.addEventListener('cancel',e=>{e.preventDefault();if(exitPrompt.open)return;if(goBack)goBack();else requestExit()});
box.addEventListener('close',()=>{if(!box.open)close()});
q('select').onchange=e=>opening(e.target.value);
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-studio]');
 if(!b)return;
 if(b.dataset.studio==='room'&&e.isTrusted&&screenVisit.restricted()&&screenVisit.openRoomTab())return;
 opening(b.dataset.studio)
});
box.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');if(!b||b.disabled)return;
 const [a,k,m]=b.dataset.do.split(':');
 if(a==='open')return opening(k);
 if(a==='close')return requestExit();
 if(a==='back')return goBack?.();
 if(a==='go')return leave(k);
 if(a==='game'||a==='doc')return launch(k,+m||1,a==='game',b);
 if(a==='mute'||a==='speak'){
  if(a==='speak'&&source&&spoken===k){hushStudio();return}
  if(!kb.volume()){const v=q('.xs-voice');v.classList.remove('needs-sound');void v.offsetWidth;v.classList.add('needs-sound');return}
  muted=a==='mute'?!muted:false;stageMuted=muted;voiceUI();
  if(a==='mute'&&voiceOverride?.())return;
  return speak(a==='speak'?k:spoken)
 }
 handle?.(a,k,m,b)
});
player.addEventListener('close',()=>{if(player.open)return;if(box.open&&playerFocus?.isConnected)playerFocus.focus({preventScroll:true});playerFocus=null});
document.addEventListener('visibilitychange',()=>{if(box.open&&document.hidden)hushStudio()});
function tabs(current,cmd='lesson'){
 return '<div class="xs-row xs-tabs">'+lessons.map((l,i)=>chip('Lesson '+(i+1),cmd+':'+(i+1),current===i+1)).join('')+'</div>'
}
function feature(top,title,detail=''){return '<div class="xs-title">'+tag(top)+'<h2>'+esc(title)+'</h2>'+detail+'</div>'}
const wrap=html=>'<div class="xs-wrap">'+html+'</div>';
function stage(id,n,extra=''){return '<div class="xs-frame">'+pic(pageURL(id,n),doc(id).title+' · '+n)+extra+'</div>'}
const cardWrap=(content,title='')=>'<section class="xs-card">'+(title?'<h3>'+esc(title)+'</h3>':'')+content+'</section>';

const cardIds={'roll-web':'picture-board','scam-web':'scam-tickets','mystery-web':'mystery-cards','true-false-web':'true-false-cards'};
const visual=id=>cardIds[id]?pageURL(cardIds[id]):'assets/previews/'+id+'.webp';
function sources(refs,text){
 const out=[],seen=new Set(),add=r=>{const key=r.name+r.url;if(!seen.has(key)){seen.add(key);out.push(r)}};
 for(const ref of refs){
  if(!ref)continue;
  const [id,p]=Array.isArray(ref)?ref:[ref,0],d=doc(id),g=gameById(id);
  if(d){
   const num=cl(p||1,1,d.pages);
   if(id.startsWith('plan-')&&/objective|students will|students placed/i.test(text)){
    const n=Number(id.slice(-1)),plan=study.plans[n];
    add({name:'Lesson '+n+' · Specific objectives',list:plan.objectives,link:docBtn(id,plan.pages[0])})
   }
   add({name:d.title+' · '+(d.type==='PowerPoint'?'Slide ':'Page ')+num,url:pageURL(id,num),link:docBtn(id,num,'Open original')});
  }else if(g)add({name:g.title,url:visual(id),link:gameBtn(id)});
  else if(/miscellaneous|exhibition|kit-gallery|kit-display/.test(id))gallery.forEach(({name,url,alt})=>add({name,url,alt,link:goto('miscellaneous','Open gallery')}));
  else if(id==='construction-timeline')add({name:'Time taken to construct the materials',graph:true,link:button('Explore the timeline','open:making','xs-link')});
  else if(/^film-[1-4]/.test(id)){
   const v=catalog.videos.find(v=>!v.supporting&&v.lesson===+id.slice(-1));if(v)add({name:v.title,url:v.poster,link:goto(id,'Open film')})
  }else if(el(id)){
   const rows=study.rows.filter(r=>r[0]===id&&r[4]&&['report','reflection','study','classroom'].includes(r[5]));
   if(rows.length)add({name:rows[0][1],paragraphs:rows.map(r=>r[4]),link:goto(id,'Read in context')});
   else if(/^lesson-[1-4]$/.test(id))add({name:'Lesson '+id.slice(-1),url:pageURL('slides-'+id.slice(-1)),link:goto(id,'View lesson')});
   else add({name:study.headings[id]||el(id).querySelector('h1,h2,h3')?.textContent||'Portfolio',paragraphs:[text],link:goto(id,'View source')})
  }
 }
 if(out.length&&refs.length>1&&(/compare|difference|between|versus/i.test(text)||new Set(refs.map(r=>Array.isArray(r)?r[0]:r).filter(r=>/^plan-/.test(r))).size>1)){
  const images=out.filter(d=>d.url).filter((d,i,a)=>!a.slice(0,i).some(z=>z.url.split('/').slice(0,-1).join('/')===d.url.split('/').slice(0,-1).join('/')));if(images.length>=2)out.unshift({name:'Side by side',pair:images.slice(0,2)})
 }
 return out
}
function project(row,refs){
 if(row.querySelector('.studio-preview'))return;
 const text=row.querySelector('p')?.textContent||'',deck=sources(refs,text);if(!deck.length)return;
 const preview=document.createElement('button'),d=deck[0];
 preview.className='studio-preview';preview.type='button';preview.setAttribute('aria-haspopup','dialog');
 preview.innerHTML=(d.url?pic(d.url,''):iconSVG('project'))+'<span><small>Project source'+(deck.length>1?'s · '+deck.length:'')+'</small>'+esc(d.name)+'</span>'+iconSVG('big');
 preview.onclick=()=>opening('projector',{deck});row.append(preview);
}
function command(raw){
 if(activePage.id==='miscellaneous'&&!/\bpicture board\b/i.test(raw)&&/^\s*(?:(?:hey )?(?:kello ?bot|kb)[, ]+|please |(?:can|could|will|would) (?:you|we|i) |let me )*(?:take|snap|capture|shoot)\b.{0,35}\b(?:photo|picture|selfie)\b/i.test(raw)){
  opening('room',{launchMode:'souvenir'});return true
 }
 if(activePage.id==='miscellaneous'&&/^(?:please )?(?:play|show|watch|start|open) (?:the )?(?:3d )?exhibition (?:film|tour|day)[.!?]*$/i.test(raw)){
  opening('room',{launchMode:'film'});return true
 }

 const desk67=raw.toLowerCase().match(/^(?:open|try|visit|show|start|play) (?:the )?(my kit|my visits|listen first)[.!?]*$/);
 if(desk67){opening(({'my kit':'pocket','my visits':'pocket','listen first':'hear67'})[desk67[1]],{tab:desk67[1]==='my visits'?'visits':'kit'});return true}
 const c=raw.toLowerCase().trim();
 const req=c.match(/^(?:can you |please )?(?:project|show on the projector|display on the projector) (.+)/);
 if(req){
  const n=+c.match(/lesson\s*([1-4])/)?.[1],page=+c.match(/(?:slide|page)\s*(\d+)/)?.[1]||1;
  let refs;
  if(n&&/objective|plan/.test(c))refs=[['plan-'+n,page]];
  else if(n&&/slide|presentation|powerpoint/.test(c))refs=[['slides-'+n,page]];
  else if(/gallery|exhibition|photo/.test(c))refs=['miscellaneous'];
  else if(/timeline|52 days/.test(c))refs=['construction-timeline'];
  if(refs){
   const deck=sources(refs,c);if(deck.length){opening('projector',{deck});return true}
  }
 }
 const action=c.replace(/^(?:please |can you )?(?:open |start |show (?:me )?|launch |go to |enter )?(?:the )?/,'').replace(/[.!?]+$/,'');
 if(/^(?:(?:3d |virtual )?(?:exhibition|display|walkthrough)|3d room)$/.test(action)){
  leave('miscellaneous');return true
 }
 const target=Object.entries(pagesMap).find(([,v])=>v.toLowerCase()===action)?.[0]||
  ({'assessor mode':'assess','review lesson evidence':'assess','explore teaching decisions':'change','behind the creation':'making','explore material design':'making','experience a lesson':'lesson','try a lesson':'lesson'})[action];
 if(typeof target==='string'){opening(target);return true}
 if(/^project (the )?(last |that |this )?(answer|reply|source|that|it)[.!]*$/.test(c)){
  const prev=[...document.querySelectorAll('.studio-preview')].pop();if(prev){prev.click();return true}
 }
 return false
}
function projection({deck,at=0}={}){
 if(deck){srcDeck=deck;slide=at}
 if(!srcDeck.length)srcDeck=sources([['plan-2',1],['slides-2',13],['scam-tickets',1],'supervisor-feedback','construction-timeline','miscellaneous'],'objectives');
 slide=cl(slide,0,srcDeck.length-1);
 const d=srcDeck[slide];
 const plane=d.pair?'<div class="xs-pair">'+d.pair.map(r=>'<div>'+pic(r.url,r.name)+'<p>'+esc(r.name)+'</p>'+r.link+'</div>').join('')+'</div>':d.url?pic(d.url,d.alt||d.name):d.graph?timeline():d.list?'<ol>'+d.list.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>':d.paragraphs.map(s=>'<p>'+esc(s)+'</p>').join('');
 show(wrap('<div class="xs-holo">'+feature('KelloBot   /   Source '+(slide+1)+' of '+srcDeck.length,d.name)+'<div class="xs-projection"><div class="xs-plane" tabindex="0"><div class="xs-scroll">'+plane+'</div><i class="xs-fog"></i></div><div class="xs-ray"></div>'+actorBox()+'</div><div class="xs-controls">'+(srcDeck.length>1?tool('back','prev','Previous source')+button(iconSVG('back'),'next','xs-tool xs-right','Next source'):'')+'<label>Turn <input type="range" min="-28" max="28" value="0" id="proj-turn"></label><label>Zoom <input type="range" min="100" max="280" value="100" id="proj-zoom"></label>'+tool('redo','reset','Reset view')+(d.link||'')+button('Dismiss','dismiss','xs-link')+'</div></div>'));
 let zoom=1,angle=0,gesture=0,ending=false;
 const foil=q('.xs-plane'),stage=q('.xs-projection'),ray=q('.xs-ray'),robot=q('.xs-bot'),turn=q('#proj-turn'),scale=q('#proj-zoom'),scroll=q('.xs-scroll');
 const adjust=()=>{angle=+turn.value;zoom=+scale.value/100;foil.style.transform='perspective(1100px) rotateY('+angle+'deg)';scroll.style.setProperty('--factor',zoom);gesture=now();foil.style.touchAction=zoom>1?'auto':'pan-y'};
 on(turn,'input',adjust);on(scale,'input',adjust);
 let down;
 on(foil,'pointerdown',e=>{if(zoom!==1||e.target.closest('button'))return;down=[e.clientX,angle];foil.setPointerCapture(e.pointerId)});
 on(foil,'pointermove',e=>{if(down){turn.value=cl(down[1]+(e.clientX-down[0])*.19,-28,28);adjust()}});
 for(const ev of ['pointercancel','pointerup','lostpointercapture'])on(foil,ev,()=>down=null);
 on(foil,'dblclick',()=>{scale.value=zoom>1?100:180;adjust()});
 const next=v=>opening('projector',{deck:srcDeck,at:(slide+v+srcDeck.length)%srcDeck.length});
 on(box,'keydown',e=>{
  if(e.defaultPrevented||player.open||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target.closest('input,select,textarea,.xs-plane'))return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault();next(e.key==='ArrowRight'?1:-1)
  }
 });
 handle=(a,k)=>{
  if(a==='period')opening('making',{index:+k});
  if(a==='prev'||a==='next')next(a==='prev'?-1:1);
  if(a==='reset'){turn.value=0;scale.value=100;adjust()}
  if(a==='dismiss'&&!ending){ending=true;stage.classList.add('xs-off');gesture=now();const t=setTimeout(close,400);disposers.push(()=>clearTimeout(t))}
 };
 step=t=>{
  const wipe=t>2&&t<3.5,p=wipe?(t-2)/1.5:cl((now()-gesture)/.92);
  actor({action:wipe||p<1||t<2||t%9>3?'Project':'Point',phase:p,pointHeight:.32,lookX:.35,lookY:-.18},(dir,x,y)=>{
   if(dir!==1)return;
   const w=robot.offsetWidth;
   ray.style.setProperty('--x',robot.offsetLeft+w*(.5+x)+'px');ray.style.setProperty('--y',robot.offsetTop+w*(.5+y)+'px');
  })
 };
 if(at===0)speak('project')
}

const exhibits=[
 ['dice','Roll and Decide','roll-web','picture-board'],
 ['wheel','Spin the Scam','scam-web','scam-tickets'],
 ['bag','Mystery Bag','mystery-web','mystery-cards'],
 ['truth','True or False','true-false-web','true-false-cards'],
 ['laptop','Projector desk'],['boards','Specific objectives'],['screen','Material design']
];
// Load the walkthrough on demand so ordinary chapter navigation never downloads a 3D engine.
let roomMemory,voiceOverride=null,savedWalk=null,montageQuiet=false;
function releaseWalk(){
 const old=savedWalk;savedWalk=null;
 if(old)for(const off of old.disposers.splice(0))off()
}
// Share a single request even when a tap interrupts background preparation.
const pendingAssets=new Map();
function fetchRoomScript(name){
 if(pendingAssets.has(name))return pendingAssets.get(name);
 const path=name==='cards'?'assets/games/card-sets.js?v=48':'assets/room/'+name+'.js?v='+(name==='walk'?'72.7':49);
 const load=window.loadPortfolioScript(path).finally(()=>pendingAssets.delete(name));
 pendingAssets.set(name,load);return load
}
function requestDeck(){
 return window.cardSets?Promise.resolve():fetchRoomScript('cards')
}
function prepareRoom(){
 const list=[];
 if(!window.THREE)list.push(fetchRoomScript('three.min'));
 if(!window.KitRoom)list.push(fetchRoomScript('walk'));
 if(location.protocol==='file:'&&!window.KitPrints)list.push(fetchRoomScript('prints'));
 // The walkthrough and lesson materials can open even on a slow card download.
 requestDeck().catch(()=>{});
 return Promise.all(list)
}
const entrance=el('miscellaneous').querySelector('[data-studio="room"]');
const sceneInfo=()=>({plans:study.plans,game:gameById,goals:[...document.querySelectorAll('#objectives li')].map(e=>e.textContent.trim())});
entrance.closest('.kit-intro').classList.toggle('kit-mobile',screenVisit.mobile());
if(screenVisit.restricted()){
 entrance.removeAttribute('aria-haspopup');
 entrance.querySelector('svg').nextSibling.textContent='Open 3D room in a new tab';
 entrance.querySelector('svg:last-child path').setAttribute('d','M5 19L19 5M6 5H19V18');
 const inline=document.createElement('button');
 inline.type='button';inline.textContent='Explore on this page';inline.setAttribute('aria-haspopup','dialog');
 inline.addEventListener('click',()=>opening('room'));
 entrance.after(inline)
}
let prepareTimer=0,preparing=false;
function canPrime(){
 return activePage?.id==='miscellaneous'&&!box.open&&!document.hidden&&!player.open&&!photoViewer.open&&
  !settings.open&&!document.body.classList.contains('kb-guided')&&!navigator.connection?.saveData&&
  !(navigator.deviceMemory&&navigator.deviceMemory<=2)
}
function warmRoom(){
 if(!canPrime()||preparing)return;
 preparing=true;
 prepareRoom().then(()=>{
  if(canPrime())window.KitRoom?.prime?.(window.THREE,sceneInfo())
 }).catch(()=>{}).finally(()=>preparing=false)
}
function stopWarm(){
 clearTimeout(prepareTimer);window.KitRoom?.drop?.()
}
function planRoom(){
 clearTimeout(prepareTimer);
 if(activePage?.id!=='miscellaneous'||document.hidden){stopWarm();return}
 // Let the page transition paint before preparing the room in idle time.
 entrance.closest('.kit-intro')?.classList.add('kit-present');
 if(canPrime())prepareTimer=setTimeout(warmRoom,160)
}
for(const event of ['pointerenter','focus','touchstart'])entrance.addEventListener(event,warmRoom,{passive:true});
document.addEventListener('visibilitychange',planRoom);
window.addEventListener('pagehide',stopWarm);
window.addEventListener('pageshow',e=>{if(e.persisted)planRoom()});

const journal68='ks.exhibition.room.68';
let retry68=-Infinity,temporary68=null,volatile69=false;
function wipe68(){temporary68=null;try{localStorage.removeItem(journal68)}catch{}}
function load68(){
 if(field67.disabled())return null;
 let old=temporary68;
 try{old=old||JSON.parse(localStorage.getItem(journal68))}catch{}
 const p=old?.snap?.pose;
 if(!p||![p.x,p.y,p.z,p.yaw,p.tilt,old.snap.zoom,old.snap.scale,old.snap.stand,old.snap.age,old.snap.spin,old.snap.reel].every(Number.isFinite)||p.y<.15||p.y>4.6||old.snap.zoom<.98||old.snap.zoom>2.8)return null;
 return old
}

// The palm and fingertips behind the card and the opposing thumb share its 3D transform.
let handId68=0;
function hand68(d=1){
 const id='kbhand'+(++handId68),skin='url(#'+id+')';
 return '<i class="b68-grip '+(d<0?'b68-left':'')+'" aria-hidden="true"><svg class="b68-palm" viewBox="0 0 120 180" fill="'+skin+'"><defs><linearGradient id="'+id+'" x1="0" y1=".2" x2="1" y2=".5"><stop stop-color="#9f593d"/><stop offset=".53" stop-color="#d6875e"/><stop offset=".76" stop-color="#e8a97f"/><stop offset="1" stop-color="#b3684d"/></linearGradient></defs>'+
 '<path fill="'+skin+'" d="M42 20Q52 8 59 19L83 61Q94 77 95 102L124 155L78 180L56 126Q28 113 20 94L13 71Z"/>'+
 [[4,8,35],[2,24,40],[5,41,43],[11,58,44]].map(([x,y,a])=>'<rect fill="'+skin+'" width="'+(a+23)+'" height="17" rx="8.5" x="'+x+'" y="'+y+'" transform="rotate(26 '+x+' '+y+')" stroke="#99563b" stroke-width=".7"/>').join('')+
 '<path fill="#ecf4ff" d="M53 126L100 104L110 122L61 144Z"/><path fill="#22345a" d="M51 138L112 111L151 184L74 187Z"/><path fill="#17233e" d="M51 138L62 133L85 184H69Z"/></svg>'+
 '<svg viewBox="0 0 120 180" class="b68-thumb" fill="'+skin+'"><path fill="'+skin+'" d="M91 99C94 84 90 67 81 58L62 40Q50 27 43 35C36 42 43 55 52 65L57 75L60 87Q65 104 75 108Q84 112 91 99Z"/><path fill="#f0b695" stroke="#b97556" stroke-width=".7" d="M47 47L43 40Q43 35 49 35Q55 37 60 44L57 50Z"/><path d="M56 65Q60 60 68 59" fill="none" stroke="#a96042"/></svg></i>'
}

function walkView(overview=false,launchMode='',restoring=false){
 let visit=null;
 const rest68=load68();
 let progress68=[],live68=false,resumed68=false,elapsed68=0,snap68=null,ink68='',inkVersion68=-1,step68=0;
 function recover68(){
  const k=room.visit.kit,s=rest68;
  k.clearNote();
  if(!s)return;
  snap68=s.snap;room.restore(snap68);
  const v=room.visit;
  for(const key of ['door','seat','tv','feed','aux','power'])if(typeof s.power?.[key]==='boolean')k.set(key,s.power[key]);
  if(s.weather&&typeof s.weather==='object')for(const key of ['lights','night','rain','fanSpeed']){const x=Number(s.weather[key]);if(Number.isInteger(x)&&x>=0&&x<=(key==='fanSpeed'?3:1))v.setWeather(key,key==='fanSpeed'?x:!!x)}
  if(Array.isArray(s.placed)){
   const stages=[0,1,1,2,2,2,2,3,4,4,5,6];
   for(const i of s.placed.slice(0,12)){
    if(!Number.isInteger(i)||i<0||i>=stages.length||progress68.includes(i)||stages[i]!==stages[progress68.length])break;
    progress68.push(i)
   }
  }
  if(typeof s.board==='string'&&s.board.startsWith('data:image/png;base64,')&&s.board.length<2200000){
   ink68=s.board;inkVersion68=k.inkVersion;const im=new Image(),version=k.inkVersion;
   im.onload=()=>{if(active&&k.inkVersion===version){k.art().getContext('2d').drawImage(im,0,0);k.chalk();inkVersion68=k.inkVersion}};
   im.src=s.board
  }
  resumed68=true
 }
 function checkpoint68(dt,force=false){
  if(!live68||!active||!room||field67.disabled())return;
  elapsed68+=dt;if(!force&&elapsed68<1.15)return;
  elapsed68=0;const k=room.visit.kit;
  if(!visit?.busy()&&!player.open&&!entering&&!parked&&!turning||!snap68&&!k.isolated)snap68=room.snapshot();
  if(!snap68)return;
  if(inkVersion68!==k.inkVersion&&k.inkVersion>0&&!(host.querySelector('.ke-layer')?.dataset.mode==='board68')){
   inkVersion68=k.inkVersion;try{ink68=k.inked?k.art().toDataURL():''}catch{ink68=''}
  }
  const power=k.permanent||k.knobs;
  const checkpoint={snap:snap68,power:Object.fromEntries(Object.entries(power).map(([k,v])=>[k,!!v])),placed:progress68.slice(),weather:room.visit.weather(),board:ink68};
  const stamp=JSON.stringify({...checkpoint,snap:{...snap68,spin:0,age:0,reel:Math.floor(snap68.reel/10)},board:inkVersion68});
  if(step68===stamp&&(!force||!volatile69))return;step68=stamp;
  temporary68=checkpoint;
  try{localStorage.setItem(journal68,JSON.stringify(checkpoint));volatile69=false}catch{volatile69=true}
 }
 on(window,'pagehide',()=>checkpoint68(0,true));
 on(document,'visibilitychange',()=>{if(document.hidden)checkpoint68(0,true)});

 const shapes={book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14',pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM9 10a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
 down:'m6 9 6 6 6-6',grid:'M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4',photos:'M3 4h18v16H3zM3 16l6-6 5 5 3-3 4 4M15 8h.1',
 zoom:'M16 16l5 5M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0M10 7v6M7 10h6',stand:'M8 20v-7h8l-3-5h-3L6 11M16 4a1.8 1.8 0 1 0 .1 0M3 20h18M17 9l4 4',
 home:'M4 11 12 4l8 7v10h-6v-6h-4v6H4z',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3h.01'};
 const glyph=id=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+shapes[id]+'"/></svg>';
 const ctl=(ico,cmd,lab,word='')=>button(glyph(ico)+word,'walk:'+cmd,'kr-tool',lab);
 const names={overview:'Exhibition overview',entry:'Kelvin’s display',1:'Roll and Decide',2:'Spin the Scam',3:'Mystery Bag',4:'True or False',screen:'Exhibition montage',banner:'Study banner',tv:'Kit Arcade',laptop:'Projector desk',friend:'Wave to KelloBot',threshold:'Entrance',room:'Classroom view',chandradat:'Chandradat’s kit',doorway:'Chalkboard & door'};
 const zones=['entry','screen','1','2','3','4','banner','laptop','tv','room','chandradat','doorway'];
 function locationName(k){return /^board/.test(k)?'Lesson '+k.slice(5)+' objectives':names[k]||''}
 show('<div class="kr"><canvas tabindex="0" aria-label="First-person view of the Individual Study Kit Display. Drag to look, tap the floor to walk, or choose a stop from Walk to."></canvas>'+
 "<div class=\"kr-loading\" role=\"status\" aria-live=\"polite\"><div class=\"kr-grid\"></div><div class=\"kr-welcome\"><div class=\"kr-copy\"><div class=\"kr-overline\"><i></i> CPCE &nbsp; / &nbsp; Practicum II</div><strong>Individual Study<br><span>Kit Display</span></strong><div class=\"kr-status\"><div class=\"kr-progress\" aria-hidden=\"true\"><i></i></div><div class=\"kr-note\"><span class=\"kr-stage\">Preparing the exhibition…</span><span class=\"kr-steps\" aria-hidden=\"true\"><i></i><i></i><i></i></span></div></div></div><div class=\"kr-island\"><svg class=\"kr-model\" width=\"720\" height=\"560\" viewBox=\"0 0 720 560\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\" fill=\"none\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><defs><linearGradient id=\"v56left\" x2=\"1\" y2=\".62\"><stop stop-color=\"#394f91\"/><stop offset=\"1\" stop-color=\"#242566\"/></linearGradient><linearGradient id=\"v56right\" x1=\"1\" x2=\".2\" y2=\".84\"><stop stop-color=\"#6c5bb1\"/><stop offset=\"1\" stop-color=\"#292c65\"/></linearGradient><linearGradient id=\"v56tile\" x2=\".5\" y2=\"1\"><stop stop-color=\"#243d79\"/><stop offset=\".62\" stop-color=\"#333577\"/><stop offset=\"1\" stop-color=\"#191f54\"/></linearGradient><linearGradient id=\"v56paper\" x2=\"0\" y2=\"1\"><stop stop-color=\"#e8ffff\"/><stop offset=\"1\" stop-color=\"#7eafff\"/></linearGradient><linearGradient id=\"v56cast\" x2=\".8\" y2=\"1\"><stop stop-color=\"#ceffff\" stop-opacity=\".24\"/><stop offset=\"1\" stop-color=\"#57baff\" stop-opacity=\".03\"/></linearGradient><radialGradient id=\"v56light\"><stop stop-color=\"#4efff5\" stop-opacity=\".42\"/><stop offset=\"1\" stop-color=\"#4abfff\" stop-opacity=\"0\"/></radialGradient><radialGradient id=\"v56aura\"><stop stop-color=\"#957afa\" stop-opacity=\".48\"/><stop offset=\"1\" stop-color=\"#5856ff\" stop-opacity=\"0\"/></radialGradient></defs><ellipse cx=\"360\" cy=\"350\" rx=\"357\" ry=\"210\" fill=\"url(#v56aura)\"/><g stroke=\"#8f9aff\"><ellipse cx=\"360\" cy=\"342\" rx=\"349\" ry=\"189\" stroke-opacity=\".21\"/><ellipse cx=\"360\" cy=\"342\" rx=\"334\" ry=\"179\" stroke-dasharray=\"1 9\" stroke-opacity=\".63\" stroke-width=\"2\"/></g><g class=\"kr-trace\" stroke-width=\"2\" stroke=\"#7eefff\"><ellipse cx=\"360\" cy=\"342\" rx=\"349\" ry=\"189\" stroke-dasharray=\"123 655 44 520 76 454\"/></g><circle cx=\"10.8\" cy=\"342\" r=\"3.4\" fill=\"#a2faf6\"/><circle cx=\"709.2\" cy=\"342\" r=\"3.4\" fill=\"#a2faf6\"/><g class=\"kr-build\"><polygon points=\"656.4,341.7 360.0,489.9 360.0,478.4 656.4,330.2\" fill=\"#3c4698\" stroke=\"#93aaff\" stroke-width=\"1.35\"/><polygon points=\"63.6,341.7 360.0,489.9 360.0,478.4 63.6,330.2\" fill=\"#1d2252\" stroke=\"#93aaff\" stroke-width=\"1.35\"/><polygon points=\"360.0,182.0 63.6,330.2 360.0,478.4 656.4,330.2\" fill=\"url(#v56tile)\" stroke=\"#93aaff\" stroke-width=\"1.35\"/><polyline points=\"63.6,347.0 360.0,495.2 656.4,347.0\" stroke=\"#63e4ef\" stroke-width=\"1.6\" opacity=\"0.84\"/><polyline points=\"335.3,194.3 631.7,342.5\" stroke=\"#a6dfff\" stroke-width=\"0.7\" opacity=\"0.28\"/><polyline points=\"384.7,194.3 88.3,342.5\" stroke=\"#a6dfff\" stroke-width=\"0.7\" opacity=\"0.28\"/><polyline points=\"310.6,206.7 607.0,354.9\" stroke=\"#a6dfff\" stroke-width=\"0.7\" opacity=\"0.28\"/><polyline points=\"409.4,206.7 113.0,354.9\" stroke=\"#a6dfff\" stroke-width=\"0.7\" opacity=\"0.28\"/><polyline points=\"285.9,219.1 582.3,367.2\" stroke=\"#a6dfff\" stroke-width=\"0.7\" opacity=\"0.28\"/><polyline points=\"434.1,219.1 137.7,367.2\" stroke=\"#a6dfff\" stroke-width=\"0.7\" opacity=\"0.28\"/><polyline points=\"261.2,231.4 557.6,379.6\" stroke=\"#a6dfff\" stroke-width=\"0.7\" opacity=\"0.28\"/><polyline points=\"458.8,231.4 162.4,379.6\" stroke=\"#a6dfff\" stroke-width=\"0.7\" opacity=\"0.28\"/><polyline points=\"236.5,243.8 532.9,392.0\" stroke=\"#a6dfff\" stroke-width=\"0.7\" opacity=\"0.28\"/><polyline points=\"483.5,243.8 187.1,392.0\" stroke=\"#a6dfff\" stroke-width=\"0.7\" opacity=\"0.28\"/><polyline points=\"211.8,256.1 508.2,404.3\" stroke=\"#a6dfff\" stroke-width=\"0.7\" opacity=\"0.28\"/><polyline points=\"508.2,256.1 211.8,404.3\" stroke=\"#a6dfff\" stroke-width=\"0.7\" opacity=\"0.28\"/><polyline points=\"187.1,268.4 483.5,416.6\" stroke=\"#a6dfff\" stroke-width=\"0.7\" opacity=\"0.28\"/><polyline points=\"532.9,268.4 236.5,416.6\" stroke=\"#a6dfff\" stroke-width=\"0.7\" opacity=\"0.28\"/><polyline points=\"162.4,280.8 458.8,429.0\" stroke=\"#a6dfff\" stroke-width=\"0.7\" opacity=\"0.28\"/><polyline points=\"557.6,280.8 261.2,429.0\" stroke=\"#a6dfff\" stroke-width=\"0.7\" opacity=\"0.28\"/><polyline points=\"137.7,293.1 434.1,441.4\" stroke=\"#a6dfff\" stroke-width=\"0.7\" opacity=\"0.28\"/><polyline points=\"582.3,293.1 285.9,441.4\" stroke=\"#a6dfff\" stroke-width=\"0.7\" opacity=\"0.28\"/><polyline points=\"113.0,305.5 409.4,453.7\" stroke=\"#a6dfff\" stroke-width=\"0.7\" opacity=\"0.28\"/><polyline points=\"607.0,305.5 310.6,453.7\" stroke=\"#a6dfff\" stroke-width=\"0.7\" opacity=\"0.28\"/><polyline points=\"88.3,317.9 384.7,466.1\" stroke=\"#a6dfff\" stroke-width=\"0.7\" opacity=\"0.28\"/><polyline points=\"631.7,317.9 335.3,466.1\" stroke=\"#a6dfff\" stroke-width=\"0.7\" opacity=\"0.28\"/><polygon points=\"360.0,182.0 63.6,330.2 63.6,188.3 360.0,40.1\" fill=\"url(#v56left)\" stroke=\"#98c7ff\" stroke-width=\"1.6\"/><polygon points=\"360.0,182.0 656.4,330.2 656.4,188.3 360.0,40.1\" fill=\"url(#v56right)\" stroke=\"#beb6ff\" stroke-width=\"1.6\"/><polyline points=\"63.6,188.3 360.0,40.1 656.4,188.3\" stroke=\"#c7ebff\" stroke-width=\"3\" opacity=\"1\"/><polyline points=\"63.6,325.3 360.0,177.1 656.4,325.3\" stroke=\"#928cee\" stroke-width=\"2\" opacity=\"0.8\"/><polygon points=\"353.2,75.9 324.7,90.2 324.7,66.0 353.2,51.8\" fill=\"#8edcec\" stroke=\"#d8fdff\" stroke-width=\"1.2\"/><polygon points=\"353.2,73.5 324.7,87.7 324.7,85.1 353.2,70.9\" fill=\"#5484b6\"/><polygon points=\"353.2,66.7 324.7,81.0 324.7,78.4 353.2,64.1\" fill=\"#5484b6\"/><polygon points=\"353.2,60.0 324.7,74.2 324.7,71.6 353.2,57.3\" fill=\"#5484b6\"/><polygon points=\"321.6,91.7 293.1,106.0 293.1,81.8 321.6,67.5\" fill=\"#8edcec\" stroke=\"#d8fdff\" stroke-width=\"1.2\"/><polygon points=\"321.6,89.3 293.1,103.5 293.1,100.9 321.6,86.6\" fill=\"#5484b6\"/><polygon points=\"321.6,82.5 293.1,96.7 293.1,94.1 321.6,79.9\" fill=\"#5484b6\"/><polygon points=\"321.6,75.7 293.1,90.0 293.1,87.4 321.6,73.1\" fill=\"#5484b6\"/><polygon points=\"290.1,107.5 261.6,121.7 261.6,97.5 290.1,83.3\" fill=\"#8edcec\" stroke=\"#d8fdff\" stroke-width=\"1.2\"/><polygon points=\"290.1,105.0 261.6,119.3 261.6,116.7 290.1,102.4\" fill=\"#5484b6\"/><polygon points=\"290.1,98.3 261.6,112.5 261.6,109.9 290.1,95.6\" fill=\"#5484b6\"/><polygon points=\"290.1,91.5 261.6,105.7 261.6,103.1 290.1,88.9\" fill=\"#5484b6\"/><polygon points=\"258.5,123.3 230.0,137.5 230.0,113.3 258.5,99.1\" fill=\"#8edcec\" stroke=\"#d8fdff\" stroke-width=\"1.2\"/><polygon points=\"258.5,120.8 230.0,135.1 230.0,132.4 258.5,118.2\" fill=\"#5484b6\"/><polygon points=\"258.5,114.0 230.0,128.3 230.0,125.7 258.5,111.4\" fill=\"#5484b6\"/><polygon points=\"258.5,107.3 230.0,121.5 230.0,118.9 258.5,104.6\" fill=\"#5484b6\"/><polygon points=\"227.0,139.0 198.5,153.3 198.5,129.1 227.0,114.8\" fill=\"#8edcec\" stroke=\"#d8fdff\" stroke-width=\"1.2\"/><polygon points=\"227.0,136.6 198.5,150.8 198.5,148.2 227.0,133.9\" fill=\"#5484b6\"/><polygon points=\"227.0,129.8 198.5,144.1 198.5,141.4 227.0,127.2\" fill=\"#5484b6\"/><polygon points=\"227.0,123.0 198.5,137.3 198.5,134.7 227.0,120.4\" fill=\"#5484b6\"/><polygon points=\"195.5,154.8 167.0,169.0 167.0,144.9 195.5,130.6\" fill=\"#8edcec\" stroke=\"#d8fdff\" stroke-width=\"1.2\"/><polygon points=\"195.5,152.3 167.0,166.6 167.0,164.0 195.5,149.7\" fill=\"#5484b6\"/><polygon points=\"195.5,145.6 167.0,159.8 167.0,157.2 195.5,143.0\" fill=\"#5484b6\"/><polygon points=\"195.5,138.8 167.0,153.1 167.0,150.4 195.5,136.2\" fill=\"#5484b6\"/><polygon points=\"163.9,170.6 135.4,184.8 135.4,160.6 163.9,146.4\" fill=\"#8edcec\" stroke=\"#d8fdff\" stroke-width=\"1.2\"/><polygon points=\"163.9,168.1 135.4,182.4 135.4,179.7 163.9,165.5\" fill=\"#5484b6\"/><polygon points=\"163.9,161.3 135.4,175.6 135.4,173.0 163.9,158.7\" fill=\"#5484b6\"/><polygon points=\"163.9,154.6 135.4,168.8 135.4,166.2 163.9,152.0\" fill=\"#5484b6\"/><polygon points=\"132.4,186.3 103.9,200.6 103.9,176.4 132.4,162.2\" fill=\"#8edcec\" stroke=\"#d8fdff\" stroke-width=\"1.2\"/><polygon points=\"132.4,183.9 103.9,198.1 103.9,195.5 132.4,181.3\" fill=\"#5484b6\"/><polygon points=\"132.4,177.1 103.9,191.4 103.9,188.7 132.4,174.5\" fill=\"#5484b6\"/><polygon points=\"132.4,170.3 103.9,184.6 103.9,182.0 132.4,167.7\" fill=\"#5484b6\"/><polygon points=\"100.8,202.1 72.3,216.4 72.3,192.2 100.8,177.9\" fill=\"#8edcec\" stroke=\"#d8fdff\" stroke-width=\"1.2\"/><polygon points=\"100.8,199.6 72.3,213.9 72.3,211.3 100.8,197.0\" fill=\"#5484b6\"/><polygon points=\"100.8,192.9 72.3,207.1 72.3,204.5 100.8,190.3\" fill=\"#5484b6\"/><polygon points=\"100.8,186.1 72.3,200.4 72.3,197.7 100.8,183.5\" fill=\"#5484b6\"/><polygon points=\"372.2,74.9 376.6,77.2 376.6,59.9 372.2,57.7\" fill=\"#161e4e\" stroke=\"#a8bbff\" stroke-width=\"0.8\"/><polygon points=\"379.0,78.3 383.5,80.6 383.5,63.4 379.0,61.1\" fill=\"#161e4e\" stroke=\"#a8bbff\" stroke-width=\"0.8\"/><polygon points=\"385.8,81.8 390.3,84.0 390.3,66.8 385.8,64.5\" fill=\"#161e4e\" stroke=\"#a8bbff\" stroke-width=\"0.8\"/><polygon points=\"392.7,85.2 397.2,87.4 397.2,70.2 392.7,68.0\" fill=\"#161e4e\" stroke=\"#a8bbff\" stroke-width=\"0.8\"/><polygon points=\"399.5,88.6 404.0,90.8 404.0,73.6 399.5,71.4\" fill=\"#161e4e\" stroke=\"#a8bbff\" stroke-width=\"0.8\"/><polygon points=\"406.4,92.0 410.8,94.3 410.8,77.0 406.4,74.8\" fill=\"#161e4e\" stroke=\"#a8bbff\" stroke-width=\"0.8\"/><polygon points=\"413.2,95.4 417.7,97.7 417.7,80.5 413.2,78.2\" fill=\"#161e4e\" stroke=\"#a8bbff\" stroke-width=\"0.8\"/><polygon points=\"420.0,98.9 424.5,101.1 424.5,83.9 420.0,81.6\" fill=\"#161e4e\" stroke=\"#a8bbff\" stroke-width=\"0.8\"/><polygon points=\"426.9,102.3 431.4,104.5 431.4,87.3 426.9,85.1\" fill=\"#161e4e\" stroke=\"#a8bbff\" stroke-width=\"0.8\"/><polygon points=\"528.7,153.2 533.2,155.4 533.2,138.2 528.7,136.0\" fill=\"#303375\" stroke=\"#b7bfff\" stroke-width=\"0.8\"/><polygon points=\"535.6,156.6 540.0,158.9 540.0,141.6 535.6,139.4\" fill=\"#303375\" stroke=\"#b7bfff\" stroke-width=\"0.8\"/><polygon points=\"542.4,160.0 546.9,162.3 546.9,145.1 542.4,142.8\" fill=\"#303375\" stroke=\"#b7bfff\" stroke-width=\"0.8\"/><polygon points=\"549.2,163.5 553.7,165.7 553.7,148.5 549.2,146.2\" fill=\"#303375\" stroke=\"#b7bfff\" stroke-width=\"0.8\"/><polygon points=\"556.1,166.9 560.6,169.1 560.6,151.9 556.1,149.7\" fill=\"#303375\" stroke=\"#b7bfff\" stroke-width=\"0.8\"/><polygon points=\"562.9,170.3 567.4,172.5 567.4,155.3 562.9,153.1\" fill=\"#303375\" stroke=\"#b7bfff\" stroke-width=\"0.8\"/><polygon points=\"569.8,173.7 574.2,176.0 574.2,158.7 569.8,156.5\" fill=\"#303375\" stroke=\"#b7bfff\" stroke-width=\"0.8\"/><polygon points=\"576.6,177.1 581.1,179.4 581.1,162.2 576.6,159.9\" fill=\"#303375\" stroke=\"#b7bfff\" stroke-width=\"0.8\"/><polygon points=\"352.4,120.6 288.6,152.5 288.6,114.0 352.4,82.1\" fill=\"#76dfee\" stroke=\"#d6ffff\" stroke-width=\"1.5\"/><polygon points=\"349.0,119.4 293.5,147.1 293.5,116.4 349.0,88.6\" fill=\"#3166ae\"/><polygon points=\"328.1,124.1 328.1,106.4 315.2,121.5\" fill=\"#c3ffff\"/><polygon points=\"367.6,121.0 440.6,157.5 440.6,120.6 367.6,84.1\" fill=\"url(#v56paper)\" stroke=\"#fafaff\" stroke-width=\"1\"/><polygon points=\"373.7,100.3 412.8,119.8 412.8,117.3 373.7,97.8\" fill=\"#404885\"/><polygon points=\"373.7,107.3 430.7,135.8 430.7,133.3 373.7,104.8\" fill=\"#404885\"/><polygon points=\"373.7,114.3 421.6,138.2 421.6,135.7 373.7,111.8\" fill=\"#404885\"/><polygon points=\"364.0,161.0 404.3,181.1 404.3,144.6 364.0,124.5\" fill=\"url(#v56paper)\"/><polygon points=\"364.0,161.0 404.3,181.1 404.3,175.2 364.0,155.0\" fill=\"#f7bc85\"/><polygon points=\"368.2,133.7 400.1,149.6 400.1,147.3 368.2,131.3\" fill=\"#404484\"/><polygon points=\"368.2,139.3 395.5,153.0 395.5,150.6 368.2,137.0\" fill=\"#404484\"/><polygon points=\"368.2,145.0 398.9,160.4 398.9,158.0 368.2,142.6\" fill=\"#404484\"/><polygon points=\"368.2,150.7 388.7,160.9 388.7,158.5 368.2,148.3\" fill=\"#404484\"/><polygon points=\"408.1,183.0 448.4,203.1 448.4,166.6 408.1,146.5\" fill=\"url(#v56paper)\"/><polygon points=\"408.1,183.0 448.4,203.1 448.4,197.2 408.1,177.1\" fill=\"#c99afa\"/><polygon points=\"412.2,155.7 444.2,171.7 444.2,169.3 412.2,153.3\" fill=\"#404484\"/><polygon points=\"412.2,161.4 439.6,175.1 439.6,172.7 412.2,159.0\" fill=\"#404484\"/><polygon points=\"412.2,167.0 443.0,182.4 443.0,180.1 412.2,164.7\" fill=\"#404484\"/><polygon points=\"412.2,172.7 432.8,183.0 432.8,180.6 412.2,170.3\" fill=\"#404484\"/><polygon points=\"356.0,161.0 315.7,181.1 315.7,144.6 356.0,124.5\" fill=\"url(#v56paper)\"/><polygon points=\"356.0,161.0 315.7,181.1 315.7,175.2 356.0,155.0\" fill=\"#57e1c9\"/><polygon points=\"351.8,133.7 319.9,149.6 319.9,147.3 351.8,131.3\" fill=\"#404484\"/><polygon points=\"351.8,139.3 324.5,153.0 324.5,150.6 351.8,137.0\" fill=\"#404484\"/><polygon points=\"351.8,145.0 321.1,160.4 321.1,158.0 351.8,142.6\" fill=\"#404484\"/><polygon points=\"351.8,150.7 331.3,160.9 331.3,158.5 351.8,148.3\" fill=\"#404484\"/><polygon points=\"311.9,183.0 271.6,203.1 271.6,166.6 311.9,146.5\" fill=\"url(#v56paper)\"/><polygon points=\"311.9,183.0 271.6,203.1 271.6,197.2 311.9,177.1\" fill=\"#ff9aca\"/><polygon points=\"307.8,155.7 275.8,171.7 275.8,169.3 307.8,153.3\" fill=\"#404484\"/><polygon points=\"307.8,161.4 280.4,175.1 280.4,172.7 307.8,159.0\" fill=\"#404484\"/><polygon points=\"307.8,167.0 277.0,182.4 277.0,180.1 307.8,164.7\" fill=\"#404484\"/><polygon points=\"307.8,172.7 287.2,183.0 287.2,180.6 307.8,170.3\" fill=\"#404484\"/><polygon points=\"360.0,183.0 237.6,244.1 271.8,261.2 394.2,200.1\" fill=\"#161837\" stroke=\"#998dff\" stroke-width=\"1\"/><polygon points=\"360.0,180.7 335.6,192.9 358.0,204.1 382.5,191.9\" fill=\"#74cdf9\"/><polygon points=\"330.4,195.5 305.9,207.7 328.3,218.9 352.8,206.7\" fill=\"#f6be78\"/><polygon points=\"300.8,210.3 276.3,222.6 298.7,233.8 323.2,221.5\" fill=\"#d299ff\"/><polygon points=\"271.1,225.1 246.6,237.4 269.1,248.6 293.5,236.4\" fill=\"#7efae1\"/><polygon points=\"394.6,200.2 359.6,217.7 420.8,248.3 455.8,230.8\" fill=\"#161837\" stroke=\"#998dff\" stroke-width=\"1\"/><polygon points=\"394.6,198.0 387.6,201.5 410.0,212.7 417.0,209.2\" fill=\"#74cdf9\"/><polygon points=\"386.8,201.9 379.8,205.4 402.3,216.6 409.2,213.1\" fill=\"#f6be78\"/><polygon points=\"379.0,205.8 372.0,209.3 394.5,220.5 401.5,217.0\" fill=\"#d299ff\"/><polygon points=\"371.2,209.7 364.3,213.2 386.7,224.4 393.7,220.9\" fill=\"#7efae1\"/><polygon points=\"394.6,201.5 374.4,211.6 385.6,217.2 405.8,207.1\" fill=\"#a4a5ff\"/><polygon points=\"412.8,210.6 392.7,220.7 403.9,226.3 424.0,216.2\" fill=\"#8aefed\"/><polygon points=\"431.1,219.7 410.9,229.8 422.1,235.4 442.3,225.3\" fill=\"#efe6ff\"/><polygon points=\"192.4,266.8 171.1,277.4 171.1,217.2 192.4,206.5\" fill=\"#6ecce9\" stroke=\"#edecff\" stroke-width=\"1\"/><polygon points=\"187.9,234.6 175.3,240.9 175.3,238.9 187.9,232.6\" fill=\"#49559a\"/><polygon points=\"187.9,227.6 175.3,233.9 175.3,231.9 187.9,225.7\" fill=\"#49559a\"/><polygon points=\"187.9,220.6 175.3,226.9 175.3,225.0 187.9,218.7\" fill=\"#49559a\"/><polygon points=\"168.9,278.6 147.6,289.2 147.6,228.9 168.9,218.3\" fill=\"#c188f7\" stroke=\"#edecff\" stroke-width=\"1\"/><polygon points=\"164.3,246.4 151.8,252.6 151.8,250.7 164.3,244.4\" fill=\"#49559a\"/><polygon points=\"164.3,239.4 151.8,245.7 151.8,243.7 164.3,237.4\" fill=\"#49559a\"/><polygon points=\"164.3,232.4 151.8,238.7 151.8,236.7 164.3,230.5\" fill=\"#49559a\"/><polygon points=\"145.3,290.3 124.0,301.0 124.0,240.7 145.3,230.1\" fill=\"#ff9aa9\" stroke=\"#edecff\" stroke-width=\"1\"/><polygon points=\"140.7,258.1 128.2,264.4 128.2,262.5 140.7,256.2\" fill=\"#49559a\"/><polygon points=\"140.7,251.2 128.2,257.4 128.2,255.5 140.7,249.2\" fill=\"#49559a\"/><polygon points=\"140.7,244.2 128.2,250.5 128.2,248.5 140.7,242.2\" fill=\"#49559a\"/><polygon points=\"121.7,302.1 100.5,312.8 100.5,252.5 121.7,241.9\" fill=\"#afdaff\" stroke=\"#edecff\" stroke-width=\"1\"/><polygon points=\"117.2,269.9 104.6,276.2 104.6,274.2 117.2,268.0\" fill=\"#49559a\"/><polygon points=\"117.2,263.0 104.6,269.2 104.6,267.3 117.2,261.0\" fill=\"#49559a\"/><polygon points=\"117.2,256.0 104.6,262.3 104.6,260.3 117.2,254.0\" fill=\"#49559a\"/><polygon points=\"469.1,233.0 391.9,271.5 423.8,287.5 501.0,248.9\" fill=\"#11163f\" opacity=\"0.54\"/><polyline points=\"404.5,265.0 404.5,233.5\" stroke=\"#8591ce\" stroke-width=\"3.4\" opacity=\"1\"/><polyline points=\"483.1,245.5 483.1,213.9\" stroke=\"#8591ce\" stroke-width=\"3.4\" opacity=\"1\"/><polyline points=\"424.2,274.9 424.2,243.3\" stroke=\"#8591ce\" stroke-width=\"3.4\" opacity=\"1\"/><polygon points=\"488.8,216.2 423.8,248.7 423.8,245.6 488.8,213.1\" fill=\"#403772\" stroke=\"#839add\" stroke-width=\"0.72\"/><polygon points=\"398.0,235.8 423.8,248.7 423.8,245.6 398.0,232.6\" fill=\"#252959\" stroke=\"#839add\" stroke-width=\"0.72\"/><polygon points=\"463.0,200.2 398.0,232.6 423.8,245.6 488.8,213.1\" fill=\"#9b9de3\" stroke=\"#839add\" stroke-width=\"0.72\"/><polygon points=\"497.9,248.9 461.1,267.4 510.1,291.9 547.0,273.4\" fill=\"#11163f\" opacity=\"0.54\"/><polyline points=\"473.6,260.9 473.6,229.3\" stroke=\"#8591ce\" stroke-width=\"3.4\" opacity=\"1\"/><polyline points=\"529.1,270.0 529.1,238.4\" stroke=\"#8591ce\" stroke-width=\"3.4\" opacity=\"1\"/><polyline points=\"510.5,279.3 510.5,247.7\" stroke=\"#8591ce\" stroke-width=\"3.4\" opacity=\"1\"/><polygon points=\"534.8,240.7 510.1,253.1 510.1,249.9 534.8,237.6\" fill=\"#403772\" stroke=\"#839add\" stroke-width=\"0.72\"/><polygon points=\"467.2,231.6 510.1,253.1 510.1,249.9 467.2,228.5\" fill=\"#252959\" stroke=\"#839add\" stroke-width=\"0.72\"/><polygon points=\"491.9,216.1 467.2,228.5 510.1,249.9 534.8,237.6\" fill=\"#9b9de3\" stroke=\"#839add\" stroke-width=\"0.72\"/><polygon points=\"471.0,219.2 445.1,232.1 445.1,230.9 471.0,218.0\" fill=\"#403772\" stroke=\"#839add\" stroke-width=\"0.72\"/><polygon points=\"429.2,224.2 445.1,232.1 445.1,230.9 429.2,222.9\" fill=\"#252959\" stroke=\"#839add\" stroke-width=\"0.72\"/><polygon points=\"455.0,210.0 429.2,222.9 445.1,230.9 471.0,218.0\" fill=\"#9b9de3\" stroke=\"#839add\" stroke-width=\"0.72\"/><polygon points=\"455.0,209.0 471.0,217.0 471.0,200.2 455.0,192.2\" fill=\"#89ffe5\" stroke=\"#213167\" stroke-width=\"1.6\"/><polygon points=\"442.0,225.6 426.4,233.4 426.4,225.6 442.0,217.8\" fill=\"#8483c2\" stroke=\"#839add\" stroke-width=\"0.72\"/><polygon points=\"413.1,226.7 426.4,233.4 426.4,225.6 413.1,218.9\" fill=\"#d9d5ff\" stroke=\"#839add\" stroke-width=\"0.72\"/><polygon points=\"428.7,211.1 413.1,218.9 426.4,225.6 442.0,217.8\" fill=\"#fffaff\" stroke=\"#839add\" stroke-width=\"0.72\"/><g class=\"kr-cast\"><polygon points=\"354.1,120.7 288.4,153.6 288.4,114.6 354.1,81.8 420.4,218.9\" fill=\"url(#v56cast)\"/><polyline points=\"353.2,83.3 421.6,218.8 288.6,152.9\" stroke=\"#8df8f6\" stroke-width=\"0.8\" opacity=\"0.72\"/><ellipse cx=\"418\" cy=\"218\" rx=\"40\" ry=\"31\" fill=\"url(#v56light)\"/></g><polygon points=\"522.3,236.3 519.9,237.4 519.9,214.2 522.3,213.1\" fill=\"#0b173d\" stroke=\"#a2a7ff\" stroke-width=\"0.72\"/><polygon points=\"487.3,221.1 519.9,237.4 519.9,214.2 487.3,197.9\" fill=\"#161a45\" stroke=\"#a2a7ff\" stroke-width=\"0.72\"/><polygon points=\"489.6,196.7 487.3,197.9 519.9,214.2 522.3,213.1\" fill=\"#383d92\" stroke=\"#a2a7ff\" stroke-width=\"0.72\"/><polygon points=\"488.9,220.1 517.9,234.6 517.9,216.0 488.9,201.5\" fill=\"#6bd1ed\"/><polygon points=\"489.6,219.4 496.4,222.8 496.4,217.5 489.6,214.1\" fill=\"#6150b2\"/><polygon points=\"498.9,224.0 505.8,227.4 505.8,222.2 498.9,218.8\" fill=\"#fb7cba\"/><polygon points=\"508.3,228.7 515.1,232.1 515.1,226.9 508.3,223.5\" fill=\"#296bc4\"/><polygon points=\"268.0,294.7 174.6,341.5 220.5,364.4 314.0,317.7\" fill=\"#11163f\" opacity=\"0.54\"/><polyline points=\"187.1,335.0 187.1,303.4\" stroke=\"#8591ce\" stroke-width=\"3.4\" opacity=\"1\"/><polyline points=\"296.2,314.2 296.2,282.7\" stroke=\"#8591ce\" stroke-width=\"3.4\" opacity=\"1\"/><polyline points=\"220.9,351.9 220.9,320.3\" stroke=\"#8591ce\" stroke-width=\"3.4\" opacity=\"1\"/><polygon points=\"301.9,285.0 220.5,325.7 220.5,322.5 301.9,281.9\" fill=\"#9f6fa6\" stroke=\"#839add\" stroke-width=\"0.72\"/><polygon points=\"180.6,305.7 220.5,325.7 220.5,322.5 180.6,302.6\" fill=\"#584a81\" stroke=\"#839add\" stroke-width=\"0.72\"/><polygon points=\"262.0,261.9 180.6,302.6 220.5,322.5 301.9,281.9\" fill=\"#fbc997\" stroke=\"#839add\" stroke-width=\"0.72\"/><polygon points=\"259.7,263.8 248.0,269.7 278.8,285.1 290.5,279.2\" fill=\"#fff1d0\" stroke=\"#f3a686\" stroke-width=\"1\"/><polygon points=\"245.5,270.9 233.8,276.8 264.6,292.2 276.3,286.3\" fill=\"#fff1d0\" stroke=\"#f3a686\" stroke-width=\"1\"/><polygon points=\"231.3,278.0 219.6,283.9 250.4,299.3 262.1,293.4\" fill=\"#fff1d0\" stroke=\"#f3a686\" stroke-width=\"1\"/><polygon points=\"217.2,285.1 205.5,291.0 236.2,306.3 247.9,300.5\" fill=\"#fff1d0\" stroke=\"#f3a686\" stroke-width=\"1\"/><polygon points=\"203.0,292.2 191.3,298.0 222.1,313.4 233.8,307.6\" fill=\"#fff1d0\" stroke=\"#f3a686\" stroke-width=\"1\"/><polygon points=\"304.9,302.7 281.7,314.3 281.7,277.0 304.9,265.4\" fill=\"#403772\" stroke=\"#839add\" stroke-width=\"0.72\"/><polygon points=\"260.8,303.8 281.7,314.3 281.7,277.0 260.8,266.5\" fill=\"#252959\" stroke=\"#839add\" stroke-width=\"0.72\"/><polygon points=\"284.0,254.9 260.8,266.5 281.7,277.0 304.9,265.4\" fill=\"#9b9de3\" stroke=\"#839add\" stroke-width=\"0.72\"/><polygon points=\"300.3,264.6 281.0,274.3 281.0,266.5 300.3,256.8\" fill=\"#a8baff\" stroke=\"#839add\" stroke-width=\"0.72\"/><polygon points=\"264.2,265.9 281.0,274.3 281.0,266.5 264.2,258.1\" fill=\"#bbaaff\" stroke=\"#839add\" stroke-width=\"0.72\"/><polygon points=\"283.6,248.5 264.2,258.1 281.0,266.5 300.3,256.8\" fill=\"#efeeff\" stroke=\"#839add\" stroke-width=\"0.72\"/><defs><g id=\"v56chair\"><path d=\"M-18 -8V9M18 -8V9M0 1V18\" stroke=\"#9aabe0\" stroke-width=\"2.5\"/><path d=\"M-20 -10L0 -20L20 -10L0 0Z\" fill=\"#7377c5\" stroke=\"#b1c4ff\"/><path d=\"M0 0L20 -10V-28L0 -18Z\" fill=\"#232958\" stroke=\"#93adf5\"/><path d=\"M-20 -21L1 -32L8 -28L-13 -17Z\" stroke=\"#d3d2ff\" fill=\"#968cc1\"/></g></defs><polygon points=\"329.6,335.7 306.4,347.3 333.4,360.7 356.6,349.2\" fill=\"#11163f\" opacity=\"0.45\"/><use href=\"#v56chair\" transform=\"translate(333.4,326.1)\"/><polygon points=\"284.0,358.5 260.8,370.1 287.8,383.5 311.0,372.0\" fill=\"#11163f\" opacity=\"0.45\"/><use href=\"#v56chair\" transform=\"translate(287.8,348.9)\"/><polygon points=\"238.4,381.3 215.2,392.9 242.2,406.3 265.4,394.8\" fill=\"#11163f\" opacity=\"0.45\"/><use href=\"#v56chair\" transform=\"translate(242.2,371.7)\"/><polygon points=\"420.8,335.7 397.6,347.3 424.6,360.7 447.8,349.2\" fill=\"#11163f\" opacity=\"0.45\"/><use href=\"#v56chair\" transform=\"translate(424.6,326.1)\"/><polygon points=\"375.2,358.5 352.0,370.1 379.0,383.5 402.2,372.0\" fill=\"#11163f\" opacity=\"0.45\"/><use href=\"#v56chair\" transform=\"translate(379.0,348.9)\"/><polygon points=\"329.6,381.3 306.4,392.9 333.4,406.3 356.6,394.8\" fill=\"#11163f\" opacity=\"0.45\"/><use href=\"#v56chair\" transform=\"translate(333.4,371.7)\"/><polygon points=\"284.0,404.1 260.8,415.7 287.8,429.1 311.0,417.6\" fill=\"#11163f\" opacity=\"0.45\"/><use href=\"#v56chair\" transform=\"translate(287.8,394.5)\"/><polygon points=\"466.4,358.5 443.2,370.1 470.2,383.5 493.4,372.0\" fill=\"#11163f\" opacity=\"0.45\"/><use href=\"#v56chair\" transform=\"translate(470.2,348.9)\"/><polygon points=\"420.8,381.3 397.6,392.9 424.6,406.3 447.8,394.8\" fill=\"#11163f\" opacity=\"0.45\"/><use href=\"#v56chair\" transform=\"translate(424.6,371.7)\"/><polygon points=\"375.2,404.1 352.0,415.7 379.0,429.1 402.2,417.6\" fill=\"#11163f\" opacity=\"0.45\"/><use href=\"#v56chair\" transform=\"translate(379.0,394.5)\"/><polygon points=\"329.6,426.9 306.4,438.5 333.4,451.9 356.6,440.4\" fill=\"#11163f\" opacity=\"0.45\"/><use href=\"#v56chair\" transform=\"translate(333.4,417.3)\"/><circle cx=\"63.6\" cy=\"188.3\" r=\"3.5\" fill=\"#daffff\"/><circle cx=\"656.4\" cy=\"188.3\" r=\"3.5\" fill=\"#daffff\"/><circle cx=\"360.0\" cy=\"40.1\" r=\"3.5\" fill=\"#daffff\"/><g transform=\"translate(582.7,328.3)\"><ellipse rx=\"36\" ry=\"17\" fill=\"url(#v56light)\"/><ellipse rx=\"16\" ry=\"8\" stroke=\"#71fffc\" stroke-width=\"1.8\"/><ellipse rx=\"8\" ry=\"4\" fill=\"#7afcf8\"/><g class=\"kr-pin\"><path d=\"M0 -9 C-2 -14 -15 -24 -15 -33a15 15 0 1 1 30 0C15 -24 2 -14 0 -9Z\" fill=\"#84fff0\" stroke=\"#e3ffff\" stroke-width=\"1.2\"/><circle cy=\"-33\" r=\"6\" fill=\"#1f2a67\"/></g></g></g></svg></div></div></div>"+
 '<div class="kr-top"><div>'+button(glyph('pin')+'Walk to'+glyph('down'),'walk:menu','kr-menu')+'</div><div>'+
 ctl('book','objectives','Read objectives','<span>Objectives</span>')+ctl('grid','orbit','Exhibition overview','<span>Overview</span>')+ctl('photos','photos','Original photographs','<span>Photos</span>')+ctl('help','help','How to explore')+'</div></div>'+
 '<section class="kr-pop" hidden></section><div class="kr-aim"></div><div role="status" class="kr-info">Preparing the display…</div>'+
 '<div class="kr-stick" aria-hidden="true"><i></i></div><div class="kr-tools">'+ctl('home','home','Return to the entrance')+ctl('stand','stand','Crouch')+ctl('zoom','zoom','Zoom in')+'</div>'+
 '<div class="kr-hint" hidden></div><section aria-live="polite" aria-label="Display details" class="kr-sheet" hidden></section><div class="kr-inspect" hidden></div></div>');
 const host=q('.kr'),panel=q('.kr-pop'),card=q('.kr-sheet'),info=q('.kr-info'),menuBtn=q('.kr-menu');let canvas=q('.kr canvas');
 const loader=q('.kr-loading'),bar=q('.kr-progress i');
 let active=true,room=null,pop='',selected='',timer,fallback=false,parked=false,queued=null;
 // The orientation hint belongs to this visit only. Keep the saved camera
 // and the audio clock intact when visiting Photos or rotating midway.
 const touch=screenVisit.phone(),portrait=screenVisit.portrait;
 host.classList.toggle('kr-touch',touch);
 const gate=document.createElement('div');
 gate.className='kr-rotate';
 gate.hidden=true;gate.setAttribute('role','status');
 gate.innerHTML='<div class="kr-turn-art" aria-hidden="true"><svg viewBox="0 0 172 172" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">'+
 '<circle cx="86" cy="86" r="82" stroke-width="1" stroke-dasharray="1 7" opacity=".34"/>'+
 '<path d="M30 67A60 60 0 0 1 88 26m-8-9 10 9-10 10M142 105a60 60 0 0 1-58 41m8 9-10-9 10-10"/>'+
 '<g class="kr-phone"><rect x="61" y="41" width="50" height="90" rx="10" fill="#171e50" stroke="#d6e5ff"/><path d="M80 49h12m-14 74h16"/><path d="M72 80l14-8 14 8v15l-14 8-14-8zM73 80l13 8 13-8m-13 8v14" stroke-width="2"/></g></svg></div>'+
 '<div class="kr-overline">3D exhibition</div><strong>Rotate your device</strong><p>Turn your screen sideways to explore the room.</p><small>If the screen stays upright, switch off rotation lock.</small>';
 let firstPaint=false,introduce=false,entering=true,turning=false,introTimer=0,removeTimer=0;
 let opened=performance.now();
 const note=q('.kr-stage',loader),stageDots=qa('.kr-steps i',loader);
 function mark(phase,text){
  if(!loader.isConnected)return;
  bar.style.transform='scaleX('+phase+')';
  note.textContent=text;
  const stage=phase>=.86?3:phase>=.5?2:1;
  for(let i=0;i<3;i++)stageDots[i].classList.toggle('lit',i<stage);
  loader.dataset.phase=String(stage)
 }
 // Keep the fullscreen entry gesture synchronous. The 3D rig takes over from the site rig.
 let passage=null,seenDoor=false,doorFrame=0,photoDeadline=0;
 const porter=document.createElement('div'),print=new Image(),skip=document.createElement('button');
 const fullDoor=!rest68&&!roomMemory&&!launchMode&&!overview&&!reducedMotion.matches;
 porter.className='xs-bot nx-porter';
 print.className='nx-print';print.alt='';print.decoding='async';
 skip.type='button';skip.className='nx-skip';skip.textContent='Skip intro';
 if(fullDoor){
  print.fetchPriority='high';print.src=gallery[0].url;
  const resumeDoor=()=>{if(passage)passage.last=performance.now();else if(photoDeadline)reveal()};
  on(print,'load',resumeDoor);on(print,'error',resumeDoor);
  on(document,'visibilitychange',resumeDoor);
  q('.kr-progress',loader).after(porter);
  step=t=>{
   if(parked||turning||entering===false)return;const p=Number(bar.style.transform.match(/[\d.]+/)?.[0])||.05;
   porter.style.left=Math.max(9,Math.min(91,p*100))+'%';
   actor({action:'Interact',trick:kb.hands65('bar',t%1),phase:t%1,strength:1,dir:1,turn:.63});
  }
 }
 function doorEnd(){
  if(!passage)return;
  cancelAnimationFrame(doorFrame);
  room?.visit.enterDoor(1);loader.remove();host.classList.remove('nx-in');skip.remove();print.remove();porter.remove();
  passage=null;step=null;
  if(active)reveal()
 }
 on(skip,'click',doorEnd);
 disposers.push(()=>{cancelAnimationFrame(doorFrame);skip.remove();porter.remove();print.remove()});
 function beginDoor(){
  if(passage)return true;
  if(!fullDoor||seenDoor||!room||queued)return false;
  if(!print.naturalWidth){
   photoDeadline ||= performance.now()+1050;
   if(!print.complete&&performance.now()<photoDeadline){
    introTimer=setTimeout(reveal,Math.max(10,photoDeadline-performance.now()));return true
   }
   seenDoor=true;step=null;porter.remove();return false
  }
  seenDoor=true;passage={last:performance.now(),elapsed:0};step=null;
  mark(1,'Stepping inside…');room.visit.enterDoor(0);
  host.append(print,porter);body.append(skip);host.classList.add('nx-in');
  porter.style.left='';porter.classList.add('nx-jump');
  const draw=t=>{
   if(!active||!passage)return;
   const d=Math.max(0,t-passage.last);passage.last=t;
   if(!turning&&!document.hidden&&!exitPrompt.open){
    passage.elapsed+=d;
    const p=cl(passage.elapsed/2420);
    if(p>=1)return doorEnd();
    const phase=cl((p-.26)/.46);
    print.style.opacity=1-smooth((p-.17)/.27);
    print.style.transform='scale('+(1+.105*smooth(p/.48))+')';
    if(p<.74){
     porter.style.transform='translate3d(-50%, -50%,0) translate('+(-11*phase)+'vw,'+(-21*Math.sin(phase*Math.PI)-6*phase)+'vh) scale('+(1-.55*phase)+')';
     porter.style.opacity=1-smooth((p-.62)/.1);
     actor({action:phase?'Leap':'Wave',dir:-1,phase:phase||cl(p/.26),strength:1,turn:-.49})
    }else porter.style.opacity='0';
    room.visit.enterDoor(p)
   }
   doorFrame=requestAnimationFrame(draw)
  };
  doorFrame=requestAnimationFrame(draw);return true
 }

 function reveal(){
  if(!active||!firstPaint||!entering||turning||parked||document.hidden||exitPrompt.open)return;
  clearTimeout(introTimer);
  const remain=opened+(reducedMotion.matches?0:1390)-performance.now();
  if(remain>10){introTimer=setTimeout(reveal,remain);return}
  if(beginDoor())return;
  entering=false;mark(1,'Welcome to the exhibition');
  host.classList.add('kr-ready');loader.setAttribute('aria-hidden','true');host.inert=false;
  removeTimer=setTimeout(()=>loader.remove(),860);
  if(!pop&&!info.hidden&&info.textContent==='Preparing the display…'){
   toast(touch?'Drag to look  ·  Tap the floor to walk':'Drag to look  ·  WASD to walk  ·  Select an object',6200)
  }
  if(!restoring)field67.note('visits');live68=true;checkpoint68(0,true);
  if(launchMode){introduce=false;visit.start(launchMode);launchMode=''}else if(restoring){toast(resumed68?'Room restored':'Back in the room',2800);introduce=false}else if(resumed68){toast('KelloBot · '+field67.greeting()+'  ·  Explore to reset the room.',6700);introduce=false}
  else if(introduce){introduce=false;speak('room')}
  if(document.activeElement===body||document.activeElement===box)canvas.focus({preventScroll:true});
  room?.redraw()
 }
 function aspect(){
  if(!active||parked)return;
  const next=touch&&portrait.matches;
  if(next&&!gate.isConnected)body.append(gate);
  gate.hidden=!next;
  if(turning!==next){
   if(passage)passage.last=performance.now();turning=next;visit?.visibility(turning||document.hidden);
   room?.neutral();
   if(turning){
    clearRead();pauseVoice();q('video',inspect)?.pause()
   }
   else {
    if(entering)opened=performance.now();
    if(guide&&!guide.paused){guide.tick=now();resumeVoice()}
    room?.redraw()
   }
   displays.tick()
  }
  host.inert=turning||entering;
  reveal()
 }
 function paintReady(){
  if(!firstPaint){
   firstPaint=true;
   mark(.95,'Finishing the display…');
   reveal()
  }
 }
 if(portrait.addEventListener)on(portrait,'change',aspect);
 else if(portrait.addListener){portrait.addListener(aspect);disposers.push(()=>portrait.removeListener(aspect))}
 on(window,'resize',aspect,{passive:true});
 on(document,'visibilitychange',aspect);
 disposers.push(()=>{clearTimeout(introTimer);clearTimeout(removeTimer);gate.remove()});
 host.inert=true;mark(.12,'Preparing the exhibition…');

// An activity can be opened by its physical prop or from the station's accessible controls.
 const kinds=['','roll','scam','mystery','true-false'],verbs=['','Roll the dice','Draw a ticket','Draw from the bag','Turn a card'];
 const pots=['Yellow-green','Pink','Green','Orange'],colors=[1,2,3,0];
 const inspect=q('.kr-inspect'),piles=new Map();
 let activity=null,requested=null,sampleAudio=null,voiceToken=0,turnState=null;
 const hasCards=()=>kinds.slice(1).every(k=>window.cardSets?.[k]?.cards?.length);
 function hintAction(key){
  const [,n,i]=key.split(':');
  return n==='1'&&i>=0?'Picture '+(+i+1):n==='2'?'Draw from '+pots[i].toLowerCase()+' container':n==='4'?'Turn card '+(+i+1):n==='3'&&i>=0?'Pick up '+window.cardSets.mystery.cards[i].work:verbs[n]
 }
 const some=list=>list[Math.floor(Math.random()*list.length)];
 function choose(n,slot,example){
  const key=kinds[n],set=window.cardSets[key],all=set.cards;
  const pileKey=n===2?key+slot:key;
  let deck=piles.get(pileKey);
  if(!deck||!deck.length){
   deck=all.map((_,i)=>i);
   if(n===2){
    // Each pot holds one example of every ticket type.
    deck=set.options.map((type,i)=>deck.filter(j=>all[j].answer===type)[(slot+i)%4])
   }
   piles.set(pileKey,deck)
  }
  const index=example??(slot>=0&&n!==2?slot:some(deck));
  const i=deck.indexOf(index);if(i>=0)deck.splice(i,1);
  return {n,key,set,index,item:all[index],slot,answer:-1}
 }
 // Read one complete activity on a shared audio clock. Keeping the prompt and
 // question together prevents a network or main-thread pause between them.
 const readings=new Map();
 function canQueue(){return location.protocol!=='file:'&&typeof fetch==='function'&&typeof kb.context==='function'}
 function orderFor(a){
  const {key,n,index,slot,item,set,answer}=a,id=key+'-'+(index+1);
  if(answer>=0)return [set.options[answer]===item.answer?'correct':'incorrect',id+'-explain'];
  const order=[id,key+'-ask'];
  if(n===1)order.unshift('rollsum-'+(index+1));
  if(n===2)order.unshift('color-'+colors[slot]);
  return order
 }
 function recording(id,ctx){
  if(readings.has(id))return readings.get(id);
  if(readings.size>=18)readings.delete(readings.keys().next().value);
  const promise=fetch('assets/kellobot/'+id+'.mp3').then(res=>{
   if(!res.ok)throw Error('Missing activity recording');
   return res.arrayBuffer()
  }).then(data=>ctx.decodeAudioData(data)).then(buf=>{
   // Keep consonants and breaths. Only shorten silence at file boundaries.
   const pcm=buf.getChannelData(0),rate=buf.sampleRate;
   let left=0,right=pcm.length;
   while(left<right&&Math.abs(pcm[left])<.0015)left++;
   while(right>left&&Math.abs(pcm[right-1])<.0015)right--;
   const offset=Math.max(0,left/rate-.043),end=Math.min(buf.duration,right/rate+.075);
   return {buf,offset,duration:end-offset}
  }).catch(e=>{if(readings.get(id)===promise)readings.delete(id);throw e});
  readings.set(id,promise);return promise
 }
 function warmRead(a){
  try{const ctx=kb.context();for(const id of orderFor(a))recording(id,ctx).catch(()=>{})}catch{}
 }
 function clearRead(){
  voiceToken++;
  if(sampleAudio){
   const job=sampleAudio;sampleAudio=null;job.cancel();
   window.kelloSpeaking=false;siteSound.refresh()
  }
  const btn=q('.kr-read');
  if(btn){btn.setAttribute('aria-pressed','false');btn.lastElementChild.textContent='Listen'}
 }
 function read(from=0){
  clearRead();const a=activity;
  if(!a||a.film||!a.open||muted||!kb.volume()||!listenEnabled||document.hidden||exitPrompt.open)return;
  hushStudio();
  const which=voiceToken,order=orderFor(a),btn=q('.kr-read'),job=sampleAudio={cancel(){}};
  const valid=()=>sampleAudio===job&&voiceToken===which&&a===activity&&!a.closing;
  const fail=()=>{if(valid()){clearRead();if(btn)btn.lastElementChild.textContent='Retry audio'}};
  if(btn){btn.setAttribute('aria-pressed','true');btn.lastElementChild.textContent='Stop'}
  window.kelloSpeaking=true;siteSound.refresh();
  function direct(){
   if(!valid())return;
   const audio=new Audio();
   job.cancel=()=>{audio.onended=audio.onerror=null;audio.pause();audio.removeAttribute('src')};
   const next=()=>{
    if(!valid())return;
    if(!order.length||muted||!kb.volume()||document.hidden||exitPrompt.open)return clearRead();
    audio.volume=cl(kb.volume());audio.src='assets/kellobot/'+order.shift()+'.mp3';
    audio.play().catch(fail)
   };
   audio.onerror=fail;audio.onended=next;next()
  }
  if(!canQueue()){direct();return}
  async function queue(){
   const ctx=kb.context();
   if(ctx.state!=='running')await ctx.resume();
   const clips=await Promise.all(order.map(id=>recording(id,ctx)));
   if(!valid())return;
   if(muted||!kb.volume()||document.hidden||exitPrompt.open)return clearRead();
   const gain=ctx.createGain(),nodes=[];gain.gain.value=cl(kb.volume());gain.connect(ctx.destination);
   job.cancel=()=>{for(const src of nodes){src.onended=null;try{src.stop()}catch{}src.disconnect()}gain.disconnect()};
   const start=ctx.currentTime+.025;
   job.position=()=>from+Math.max(0,ctx.currentTime-start);
   let position=0;
   for(const {buf,offset,duration} of clips){
    const skip=Math.max(0,from-position);
    if(skip<duration){
     const src=ctx.createBufferSource();nodes.push(src);src.buffer=buf;src.connect(gain);
     src.start(start+Math.max(0,position-from),offset+skip,duration-skip)
    }
    position+=duration+.074
   }
   if(!nodes.length)return clearRead();
   nodes.at(-1).onended=()=>{if(valid())clearRead()}
  }
  queue().catch(()=>{if(valid()){job.cancel();direct()}})
 }

 function voiceToggle(){
  if(!activity)return;
  if(muted||activity.film)clearRead();else read()
 }
 function cancelPickup(){
  requested=null;clearRead();turnState=null;
  const movie=q('video',inspect);if(movie){movie.pause();movie.removeAttribute('src');movie.load();siteSound.refresh()}
  room?.settle();activity=null;inspect.replaceChildren();inspect.hidden=true;host.classList.remove('is-holding');
  for(const c of host.children)if(c!==inspect)c.inert=false
 }
 disposers.push(()=>{voiceOverride=null;cancelPickup()});
 voiceOverride=()=>{if(visit?.voice())return true;if(!activity)return false;voiceToggle();return true};
 on(document,'visibilitychange',()=>{if(document.hidden){clearRead();q('video',inspect)?.pause()}});
 function openLayer(){
  endWalk();hushStudio();spoken='';room.neutral();blank();toast('');
  host.classList.add('is-holding');for(const c of host.children)if(c!==inspect)c.inert=true;
  inspect.hidden=false
 }
 function pick(id,slot,example){
  if(!hasCards()||activity)return;
  endWalk();requested={id,slot,example};
  if(isAt(id)){requested=null;draw(+id,slot,example)}
  else room.focus(id)
 }
 function isAt(id){return room.at(id)}
 function refreshTools(b,n){
  const focus=document.activeElement===b,tools=b.closest('.kr-try');
  if(!tools||!card.contains(tools))return;
  tools.outerHTML=stationTools(+n);
  if(focus)q('.kr-try button',card)?.focus({preventScroll:true})
 }
 function watchDeck(n){
  const pending=pendingAssets.get('cards'),b=q('[data-do="reload:'+n+'"]',card);
  if(!pending||!b)return;
  b.disabled=true;b.textContent='Loading activity…';
  const finish=()=>{
   if(!active||!card.contains(b))return;
   if(hasCards())refreshTools(b,n);
   else{b.disabled=false;b.textContent='Reload activity'}
  };
  pending.then(finish,finish)
 }
 function stationTools(n){
  const direct=hasCards()?n===2?'<div class="kr-choose" role="group" aria-label="Choose a container">'+pots.map((name,i)=>button('<span class="dot"></span>'+name,'pot:'+i,'pot-'+i,'Draw from '+name.toLowerCase()+' container')).join('')+'</div>':button(iconSVG('play')+verbs[n],'draw:'+n,'xs-primary kr-main'):button('Reload activity','reload:'+n,'xs-primary');
  return '<div class="kr-try">'+direct+button(iconSVG('making')+(n<3?'Watch it being made':'Watch Grade 7A'),'footage:'+n,'kr-clip')+'</div>'
 }
 function playFilm(n){
  const f=n<3?catalog.videos.find(v=>v.lesson===n&&!v.supporting):supplement.classroom[n-3];
  if(!f||activity)return;
  activity={n,film:true};displays.tick();openLayer();inspect.className='kr-inspect kr-footage in';
  inspect.innerHTML='<div class="kr-film">'+button(iconSVG('back')+'Return to display','sample:return','kr-return')+
   '<video controls playsinline preload="metadata" poster="'+esc(f.poster)+'" src="'+esc(f.video)+'">'+(f.captions&&location.protocol!=='file:'?'<track kind="captions" srclang="en" label="English" src="'+esc(f.captions)+'">':'')+'</video><p>'+esc(f.title)+'</p></div>';
  const movie=q('video',inspect);movie.volume=cl(siteSound.levels().siteLevel/100);movie.muted=siteSound.levels().muted;
  for(const t of ['playing','pause','ended'])movie.addEventListener(t,()=>siteSound.refresh());
  q('.kr-return',inspect).focus({preventScroll:true});
  movie.play().catch(()=>{})
 }
 function report(a){
  const {n,item,answer,set,key,index,slot}=a;
  const shown=answer>=0,correct=shown&&set.options[answer]===item.answer;
  const title=n===1?'Picture '+(index+1):n===2?pots[slot]+' ticket':n===3?item.work.replace(' (tricky)',''):'Card '+(index+1);
  const ask=['','Is this safe or unsafe?','What kind of message is this?','What should happen next?','Is the statement true or false?'][n];
  const face=n===1?'<div class="kr-sum" aria-label="'+(index%6+1)+' plus '+(index>=6?6:0)+' equals '+(index+1)+'"><i aria-hidden="true">'+['⚀','⚁','⚂','⚃','⚄','⚅'][index%6]+'</i> + <b>'+(index>=6?6:0)+'</b> = '+(index+1)+'</div>':'';
  const listen=listenEnabled?button(iconSVG('sound')+'<span>Listen</span>','sample:listen','kr-read'):'';
  const header='<div class="kr-meta">'+tag('Lesson '+n+' &nbsp; / &nbsp; '+locationName(String(n)))+listen+'</div>';
  const options='<div class="kr-answers">'+set.options.map((s,i)=>button(esc(s),'answer:'+i)).join('')+'</div>';
  const why=n===3&&item.response.startsWith(item.answer+'. ')?item.response.slice(item.answer.length+2):item.response;
  const after='<div class="kr-feedback'+(correct?'':' kr-rethink')+'" role="status"><strong>'+(correct?'Correct · ':'Correct answer · ')+esc(item.answer)+'</strong><p>'+esc(why)+'</p></div>'+
   '<div class="kr-answers kr-next">'+button(['','Roll again','Next ticket','Draw again','Next card'][n],'sample:more','xs-primary')+'</div>';
  const side=q('.kr-question',inspect);
  side.innerHTML=header+face+'<h3>'+esc(title)+'</h3><p class="kr-scenario">'+esc(item.prompt)+'</p>'+
    (shown?after:'<p class="kr-query">'+ask+'</p>'+options)+field67.keep(n,a.index);
  side.scrollTop=0;
  if(a.open){side.focus({preventScroll:true});if(shown&&side.scrollHeight>side.clientHeight)side.scrollTop=side.scrollHeight}
 }
 function motionPaper(a,back){
  const paper=q('.kr-stock',inspect),rect=paper.getBoundingClientRect(),bounds=host.getBoundingClientRect();
  const source=room.anchor(a.n,a.index,a.slot);
  const ox=source.x-(rect.x+rect.width/2-bounds.x),oy=source.y-(rect.y+rect.height/2-bounds.y),size=cl(source.size/rect.width,.04,.85);
  const transform=(x,y,s,rx,ry,rz)=>'perspective(1150px) translate3d('+x+'px,'+y+'px,0) scale('+s+') rotateX('+rx+'deg) rotateY('+ry+'deg) rotateZ('+rz+'deg)';
  const tilt=a.n===4?177:0;
  const path=[
   {transform:transform(ox,oy,size,a.n===3&&a.slot<0?0:52,tilt,0),opacity:0,offset:0},
   {transform:transform(ox,oy-source.up*.74,size*1.04,19,tilt,3),opacity:1,offset:.24},
   {transform:transform(ox*.38,oy*.36-source.up,Math.min(.96,size+.5),-6,tilt?64:-19,-7),opacity:1,offset:.59},
   {transform:transform(0,-4,1.018,2,-3,1),opacity:1,offset:.90},
   {transform:transform(0,0,1,0,0,0),opacity:1,offset:1}
  ];
  if(reducedMotion.matches||!paper.animate)return Promise.resolve();
  const animation=paper.animate(path,{duration:back?355:695,easing:'cubic-bezier(.32,.03,.19,1)',direction:back?'reverse':'normal',fill:'both'});
  return animation.finished.then(()=>{if(!back)animation.cancel()}).catch(()=>{})
 }
 function draw(n,slot=-1,example){
  if(activity||!hasCards()||!room)return;
  openLayer();
  field67.mark('kit'+n);
  const a=activity=choose(n,slot,example),{item,index}=a;
  inspect.className='kr-inspect kr-n'+n;
  inspect.innerHTML=button(iconSVG('back')+'Put back','sample:return','kr-return')+
   '<div class="kr-layout"><div class="kr-artzone"><div class="kr-stock"><div class="kr-paper">'+
    '<img draggable="false" class="kr-face" alt="'+esc(item.work||item.prompt)+'" src="assets/games/'+esc(item.image)+'">'+
    (n===4?'<img draggable="false" alt="" class="kr-reverse" src="assets/games/cards/truth-13.png">':'')+
   hand68(-1)+hand68(1)+'</div></div></div><section tabindex="-1" aria-label="Classroom activity" class="kr-question"></section></div>';
  report(a);q('.kr-question',inspect).inert=true;
  if(!muted&&kb.volume()&&listenEnabled&&canQueue())warmRead(a);
  q('.kr-return',inspect).focus({preventScroll:true});
  room.lift(n,index,slot);siteSound.cue(n===1?'launch':'cards',1,.32);
  const delay=reducedMotion.matches?0:n===1?850:n===2?340:45;
  const ready=q('.kr-face',inspect).decode?.().catch(()=>{});
  Promise.all([new Promise(ok=>setTimeout(ok,delay)),Promise.race([ready,new Promise(ok=>setTimeout(ok,1500))])]).then(async()=>{
   if(a!==activity||a.closing)return;
   inspect.classList.add('in');
   await motionPaper(a,false);
   if(a!==activity||a.closing)return;
   a.open=true;inspect.classList.add('readable');
   const section=q('.kr-question',inspect);section.inert=false;section.focus({preventScroll:true});read()
  })
 }
 async function putBack(next=false){
  const a=activity;if(!a||a.closing)return;
  clearRead();a.closing=true;inspect.classList.remove('readable','in');siteSound.cue('close',1,.4);
  if(a.open){
   const stock=q('.kr-stock',inspect);stock.style.opacity=1;
   q('.kr-paper',inspect).style.transform='';await motionPaper(a,true)
  }
  if(a!==activity||!active)return;
  const {n,slot}=a;
  cancelPickup();
  if(next){draw(n,n===2?slot:-1);return}
  arrive(String(n),true);
  const target=a.film?q('.kr-clip',card):q('.kr-main',card)||qa('.kr-choose button',card)[slot];
  (target||canvas).focus({preventScroll:true})
 }
 function sampleAction(action,k){
  const a=activity;
  if(!a||a.closing)return;
  if(action==='sample'&&k==='return'){putBack();return}
  if(a.film||!a.open)return;
  if(action==='answer'&&a.answer<0&&a.set.options[+k]){
   clearRead();a.answer=+k;report(a);read();return
  }
  if(k==='more'&&a.answer>=0){putBack(true);return}
  if(k==='listen'){
   if(sampleAudio)clearRead();
   else if(kb.volume()){muted=false;stageMuted=false;voiceUI();read()}
   else q('.kr-read span').textContent='Voice off'
  }
 }
 function movePaper(e){
  if(!activity?.open||activity.closing||!turnState||e.pointerId!==turnState.id)return;
  const dx=e.clientX-turnState.x,dy=e.clientY-turnState.y;
  turnState.elem.style.transform='perspective(1000px) rotateX('+cl(-dy/5,-19,19)+'deg) rotateY('+cl(dx/4,-32,32)+'deg)'
 }
 on(inspect,'pointerdown',e=>{
  const elem=e.target.closest('.kr-paper');
  if(!elem||!activity?.open||turnState||e.button!==0)return;
  turnState={x:e.clientX,y:e.clientY,id:e.pointerId,elem};elem.setPointerCapture(e.pointerId);elem.classList.add('moving')
 });
 on(inspect,'pointermove',movePaper);
 const releasePaper=()=>{if(!turnState)return;turnState.elem.style.transform='';turnState.elem.classList.remove('moving');turnState=null};
 on(inspect,'lostpointercapture',releasePaper);on(inspect,'pointercancel',releasePaper);

 // Handle the nested activity before Escape reaches the parent exhibition dialog.
 on(window,'keydown',e=>{
  if(!active||!activity||!box.open||player.open||(document.fullscreenElement&&document.fullscreenElement!==document.documentElement)||e.key!=='Escape')return;
  e.preventDefault();e.stopPropagation();
  if(!e.repeat)putBack()
 },true);

 const tip=q('.kr-hint');
 const prompt70=document.createElement('button');prompt70.type='button';prompt70.className='kr-prompt70';prompt70.hidden=true;host.append(prompt70);
 function equipmentLabel70(k){
  const v=room.visit.kit.knobs,w=room.visit.weather();
  return {lights:w.lights?'Switch lights off':'Switch lights on',feed:v.feed?'Unplug video cable':'Reconnect video cable',tv:v.tv?'Turn monitor off':'Turn monitor on',fan:w.fanSpeed?'Stop fans':'Start fans',power:v.power?'Unplug projector power':'Restore projector power',aux:v.aux?'Disconnect second projector':'Reconnect second projector',audio:'Inspect speaker cables'}[k]
 }
 function guide70(k){
  if(!k||!room||pop||activity||entering||turning||visit?.busy()){
   prompt70.hidden=true;prompt70.dataset.device='';return
  }
  const title=equipmentLabel70(k);if(!title){prompt70.hidden=true;return}
  if(prompt70.textContent!==title)prompt70.textContent=title;
  if(prompt70.dataset.device!==k)prompt70.dataset.device=k;
  prompt70.hidden=false
 }
 prompt70.onclick=()=>{const k=prompt70.dataset.device;if(k&&!visit?.busy()&&!pop&&!activity){room.neutral();visit.hardware70(k);canvas.focus({preventScroll:true})}};


 function hint(k,x,y){
  if(!k||!active||pop||player.open){tip.hidden=true;return}
  const [type,id]=k.split(':');
  let text=type==='grab'?hintAction(k):type==='game'?'Play '+gameById(id).title:type==='doc'?'Open '+doc(id).title:
   k==='drawer72'?'Open desk drawer':k==='clock67'?'Check the time':k==='duster67'?'Pick up the duster':
   k==='chalk67'?'Use chalk':k==='door67'?'Move door':k==='seat67'?'Move chair':
   k==='pad'?'Pick up controller':k==='friend'?'Ask KelloBot':k==='fan'?'Switch fan':locationName(k);
  if(k.startsWith('gear70-'))text=!prompt70.hidden&&prompt70.dataset.device===k.slice(7)?'':equipmentLabel70(k.slice(7));
  if(!text){tip.hidden=true;return}
  if(tip.textContent!==text)tip.textContent=text;
  tip.hidden=false;
  tip.style.transform='translate('+Math.round(cl(x+15,8,host.clientWidth-tip.offsetWidth-8))+'px,'+
   Math.round(y>tip.offsetHeight+23?y-tip.offsetHeight-14:y+17)+'px)'
 }
 function beamPanel(){
  const {power,feed}=room.visit.kit.knobs,linked=power&&feed;
  const status=!power?'Projector off':!feed?'No Signal · HDMI':'Open the full presentation';
  return '<div class="kr-beam" role="group" aria-label="Choose what appears on the laptop'+(linked?' and wall':'')+'">'+
   [-2,0,1,2,3,4,-1].map(i=>button(i===-2?iconSVG('play')+(linked?'Project montage · 10 min':'Laptop montage · 10 min'):i===0?'Title':i<0?'Auto':String(i),'beam:'+i,'',i===-2?'Play exhibition montage on the laptop'+(linked?' and wall':''):i===0?'Show title':i<0?'Cycle through slides':'Show Lesson '+i)
   .replace('type="button"','type="button" aria-pressed="'+(room.choice()===i)+'"')).join('')+
   '</div><div class="kr-actions">'+button('Watch with controls','display:projector','xs-primary')+'</div><p class="kr-under">'+status+'</p>'
 }
 let guide=null;
 function endWalk(){
  if(guide){hushStudio();spoken='';guide=null}
  step=null
 }
 function pauseVoice(){
  if(source&&guide)guide.offset=Math.max(0,source.context.currentTime-source.startedAt);
  hushStudio()
 }
 function resumeVoice(){
  if(guide&&guide.offset!=null){
   const pos=guide.offset;guide.offset=null;
   if(!muted&&!source)speak(sounds[guide.n],pos)
  }
 }
 function visitGuide(n){
  guide={n,elapsed:0,ready:false,paused:false,tick:now()};
  blank();room.neutral();canvas.focus({preventScroll:true});room.focus(String(n));
  step=()=>{
   if(turning||!guide||!guide.ready||guide.paused||pop)return;
   const t=now();guide.elapsed+=cl(t-guide.tick,0,.5);guide.tick=t;
   const meter=q('.kr-meter i');
   if(meter)meter.style.transform='scaleX('+cl(guide.elapsed/12)+')';
   if(guide.elapsed>=12&&!source)advance(1)
  }
 }
 function advance(by){
  const n=guide.n+by;
  if(n>4){endWalk();hide();room.focus('entry');canvas.focus({preventScroll:true})}
  else visitGuide(Math.max(1,n))
 }
 on(document,'visibilitychange',()=>{
  if(!guide)return;
  guide.tick=now();
  if(document.hidden&&guide.ready&&!guide.paused){
   guide.paused=true;pauseVoice();
   const control=q('[data-do="guide:pause"]');if(control)control.textContent='Resume'
  }
 },true);

 const toast=(s,t=3400)=>{clearTimeout(timer);info.textContent=s;info.hidden=!s;if(t)timer=setTimeout(()=>info.hidden=true,t)};
 function blank(){
  hint('');const had=pop||!card.hidden;pop='';panel.hidden=true;panel.replaceChildren();card.hidden=true;menuBtn.setAttribute('aria-expanded','false');
  host.classList.remove('kr-detail');return !!had
 }
 const hide=()=>{blank();selected='';toast('')};
 const cancel=()=>{if(visit?.close())return;if(displays.showing()){displays.collapse();return}if(activity){putBack();return}if(requested){requested=null;room.freeze();return}if(guide){endWalk();room?.freeze();hide();canvas.focus({preventScroll:true});return}if(blank()){canvas.focus({preventScroll:true})}else requestExit()};
 goBack=cancel;q('.xs-back').hidden=true;
 const x=button(iconSVG('close'),'walk:dismiss','kr-x','Dismiss');
 const options=()=>zones.map((k,i)=>button('<b>'+([1,2,3,4].includes(+k)?'0'+k:glyph(i===0?'home':'pin'))+'</b>'+locationName(k),'visit:'+k,selected===k?'is-on':'')).join('');
 function reader(n){
  if(guide){room?.freeze();endWalk()}requested=null;queued=null;
  room?.neutral();blank();toast('');pop='objectives';panel.hidden=false;
  panel.classList.add('kr-reader');
  const content=n?study.plans[n].objectives:sceneInfo().goals;
  const topic=['Objectives of the study','Digital Citizenship','Online Dangers','Respecting Others’ Work Online','Rights and Responsibilities of Digital Citizens'][n];
  panel.innerHTML=x+tag('Display reader')+
   '<div class="kr-index" role="group" aria-label="Choose objectives">'+[0,1,2,3,4].map(i=>chip(i?'Lesson '+i:'Study','goals:'+i,i===n)).join('')+
   '</div><h3 tabindex="-1">'+esc(topic)+'</h3><ol>'+content.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>'+
   button(glyph('pin')+'Go to this '+(n?'board':'banner'),'visit:'+(n?'board'+n:'banner'),'xs-primary');
  panel.scrollTop=0;q('h3',panel).focus({preventScroll:true})
 }
 function popup(which){
  queued=null;
  if(which===pop){blank();return}
  blank();pop=which;toast('');room?.neutral();panel.hidden=false;
  panel.classList.remove('kr-reader');
  const menu=pop==='menu';
  menuBtn.setAttribute('aria-expanded',String(menu));
  panel.innerHTML=x+tag(menu?'Individual Study Kit Display':'First-person controls')+(menu?
   button(iconSVG('play')+'Four-lesson walkthrough','walk:guide','kr-guide')+'<div class="kr-places">'+options()+'</div><div class="kr-row">'+[1,2,3,4].map(n=>button('Objectives '+n,'visit:board'+n)).join('')+'</div>':
   '<h3>Explore the room</h3><p>Drag to look around. '+(touch?'Tap the floor to walk or use the thumbstick.':'Click the floor to walk or move with the WASD keys.')+' Select an object to take a closer look. '+(touch?'Pinch to zoom.':'Scroll to zoom.')+' Use the music note to mute the room without muting KelloBot.</p><p>Choose <b>Walk to</b> for a tour or pick a stop. Open <b>Photos</b> to compare the room with the exhibition, then choose <b>Return to room</b>.</p>'+(touch?'':'<p><b>W A S D</b> to move, arrow keys to move or turn, <b>Page Up / Down</b> to tilt, <b>C</b> to crouch, <b>Z</b> to zoom and <b>E</b> to select the centre.</p>'));
  panel.scrollTop=0
 }
 const sounds=['room','dice','wheel','bag','truth'];
 function arrive(k,quiet=false){
  if(visit?.arrive(k))return;
  if(!active||pop||activity)return;
  hide();selected=k;
  if(requested){
   const r=requested;requested=null;
   if(r.id===k){requestAnimationFrame(()=>{if(active&&!pop&&!activity&&selected===k)draw(+k,r.slot,r.example)});return}
  }
  if(guide&&k!==String(guide.n))endWalk();
  if(k==='overview'){toast('Drag to orbit  ·  Select an item or tap the floor to walk');return}
  if(['floor','room','threshold','entry','chandradat','doorway'].includes(k))return;
  const n=k.startsWith('board')?Number(k.slice(5)):Number(k);
  let label='',items='',extra='',line='';
  if(n){
   const ex=exhibits[n-1];label='Lesson '+n;
   if(k.startsWith('board')){
    line='boards';extra='<ol>'+study.plans[n].objectives.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>';
    items=button('View activity','visit:'+n,'xs-primary')+docBtn('plan-'+n,1,'Lesson plan')+docBtn('slides-'+n,1,'Slides')
   }else{
    field67.mark('kit'+n);
    line=sounds[n];
    if(guide){
     guide.ready=true;guide.tick=now();guide.elapsed=0;
     label='Walkthrough &nbsp; / &nbsp; Lesson '+n+' of 4';
     extra='<p class="kr-caption">'+esc(lines[line])+'</p><div class="kr-meter"><i></i></div>';
     items=(n>1?button('Previous','guide:prev'):'')+button('Pause','guide:pause')+button(n===4?'Finish':'Next lesson','guide:next','xs-primary')
    }else {extra=stationTools(n)+(field67.seen('game'+n)?'<p class="v67-memory">'+esc(field67.clue(n))+'</p>':'');items=button('Full game','game:'+ex[2])+docBtn(ex[3],1,'Materials')+docBtn('plan-'+n,1,'Plan')+docBtn(n===4?'review-4':'handout-'+n,1,n===4?'Review':'Handout')+button('Objectives','visit:board'+n)}
   }
  }else if(k==='tv'){
   label='Six games · Grade 7A';line='arcade';
   extra='<div class="kr-actions">'+button(iconSVG('play')+'Open Kit Arcade','display:monitor','xs-primary')+'</div>';
   items=games.filter(g=>!cardIds[g.id]).map(g=>gameBtn(g.id)).join('')
  }else if(k==='screen'||k==='laptop'){
   label=k==='laptop'?'Projection laptop':'Projector';if(k==='laptop')line='laptop';
   extra=beamPanel();items=[1,2,3,4].map(n=>docBtn('slides-'+n,1,'Lesson '+n)).join('')+goto('exhibition-video','Montage')
  }else if(k==='banner'){
   label='Individual Study Kit Display';items=goto('miscellaneous','My display')+button('View photographs','walk:photos')+button('Study objectives','open:assess')
  }
  if(!guide&&visit){items+=visit.tools(n,k);if(n>=1&&n<=4)items+='<button type="button" data-ke="bench">Take apart</button><button type="button" data-ke="papers">Lesson files</button>'}
  card.innerHTML=x+tag(label)+'<h3>'+locationName(k)+'</h3>'+extra+'<div class="kr-row">'+items+'</div>';
  card.hidden=false;card.scrollTop=0;host.classList.add('kr-detail');
  if(n&&!hasCards())watchDeck(n);
  if(line&&!quiet)speak(line);else {hushStudio();spoken=line||''}
 }
 let lost68=false;
 const failure=()=>{
  if(!active||fallback)return;checkpoint68(0,true);fallback=true;
  if(!parked&&live68&&performance.now()-retry68>15000){retry68=performance.now();lost68=true;setTimeout(()=>{if(active&&lost68&&box.open)opening('room',{restoring:true})},140);return}
  if(parked){releaseWalk();return}
  opening('room',{overview:true,unavailable:true})
 };
 const action=what=>q('[data-do="walk:'+what+'"]');
 const mode=(low,zoomed)=>{
  for(const [k,state,label] of [['stand',low,low?'Stand up':'Crouch'],['zoom',zoomed,zoomed?'Zoom out':'Zoom in']]){
   const e=action(k);e.setAttribute('aria-pressed',state);e.setAttribute('aria-label',label);e.title=label
  }
 };
 // The in-room displays and the interactive players share the same elements.
 let stageSilent67=false;
 const displays=(()=>{
  const stage=document.createElement('div');
  stage.className='kr-displays';
  stage.innerHTML='<div class="kr-live kr-cinema"><video data-projector muted loop playsinline preload="none" poster="assets/media/exhibition-montage.jpg" aria-label="Practicum II exhibition montage"></video></div>'+
   '<div class="kr-live kr-arcade"><iframe title="Kit Arcade" tabindex="-1"></iframe></div>'+
   button(iconSVG('back')+'Back to the room','display:back','kr-leave')+
   '<div class="kr-playback" hidden>'+button(iconSVG('play')+'Play montage','display:retry')+'</div>';
  canvas.after(stage);
  const video=stage.querySelector('video'),frame=stage.querySelector('iframe'),back=stage.querySelector('.kr-leave'),retry=stage.querySelector('.kr-playback');
  const feeds={projector:video.parentElement,monitor:frame.parentElement};
  const keys=['town','hall','wheel','credit','knock','quest'],ids=['cybertown','hallway-dash','colour-wheel','credit-detective','knock-knock-game','classquest-game'];
  const shown={projector:false,monitor:false},transforms={};
  let seated=false,expanded='',current=-1,playing=false,blocked=false,manual=false,sleeping=false,ended=false,lastMode='',returnTo;
  const send=(restore=false)=>{
   const run=!sleeping&&!document.hidden&&!player.open&&(expanded?expanded==='monitor':shown.monitor);
   const state={kitEvent:'display',run,open:expanded==='monitor',still:seated||reducedMotion.matches&&!expanded};
   const key=JSON.stringify(state);if(!restore&&lastMode===key)return;
   lastMode=key;
   if(restore&&current>=0)state.index=current;
   frame.contentWindow?.postMessage(state,'*')
  };
  const filmSrc=supplement.montage.video;
  let playToken=0;
  // One media clock for the picture and the sound. A Web Audio gain works on
  // phones that reserve the media element's volume control for hardware keys.
  const score=(()=>{
   const toggle=document.createElement('button');
   toggle.type='button';toggle.className='xs-tool kr-music';
   toggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17.5V6l11-2v11.5M9 10l11-2"/><ellipse cx="6" cy="17.5" rx="3" ry="2.5"/><ellipse cx="17" cy="15.5" rx="3" ry="2.5"/><path class="kr-slash" d="M3 3l18 18"/></svg>';
   q('.xs-voice').before(toggle);
   let ctx,node,fader,level=-1,distance=4.44,duck=false,slider=1,mutedByPolicy=false;
   let prefs=siteSound.levels(),anim=0,stamp=0,ready=false,wasHidden=false,restoreMovie=false;
   const allowed=()=>!prefs.muted&&!!prefs.siteLevel&&prefs.music!=='off'&&!!prefs.musicLevel;
   const wanted=()=>allowed()&&!montageQuiet&&!mutedByPolicy;
   const inPlayer=()=>expanded==='projector';
   function show(){
    const title=!allowed()?'Music is off in site settings':mutedByPolicy?'Start projector sound':montageQuiet?'Unmute projector music':'Mute projector music';
    toggle.title=title;toggle.setAttribute('aria-label',title);
    toggle.setAttribute('aria-pressed',String(wanted()));toggle.disabled=!allowed();
    toggle.classList.toggle('needs-sound',mutedByPolicy&&allowed()&&!montageQuiet)
   }
   function setVolume(n){
    try{video.volume=cl(n)}catch{}
   }
   function ramp(t){
    anim=0;
    if(ended||fader||inPlayer())return;
    const v=video.volume,delta=level-v;
    const next=v+delta*(1-Math.exp(-Math.min(100,t-stamp)/94));stamp=t;
    if(Math.abs(delta)<.002){setVolume(level);return}
    setVolume(next);
    if(Math.abs(video.volume-next)<.002)anim=requestAnimationFrame(ramp)
   }
   function adjust(force=false){
    // Room units are metres. The direct sound falls off with distance and
    // the small reflected component keeps the music audible at the back.
    const d=distance/1.85;
    const attenuation=.082+.918/(1+d*d);
    const mix=cl(prefs.siteLevel/100)*Math.sqrt(cl(prefs.musicLevel/100));
    const next=!ready||turning||entering||parked||document.hidden||!wanted()||(!inPlayer()&&(stageSilent67||!room?.visit?.kit.hasSignal||room.choice()!==-2))?0:inPlayer()?cl(prefs.siteLevel/100):mix*attenuation*(duck?.075:1)*slider;
    if(!force&&Math.abs(level-next)<.0003)return;
    const previous=level;level=next;
    if(fader){
     const at=ctx.currentTime;
     fader.gain.setTargetAtTime(level,at,level<previous?.065:.115)
    }else if(!anim&&!inPlayer()){
     stamp=performance.now();anim=requestAnimationFrame(ramp)
    }
   }
   function output(){
    // A local file has an opaque origin. Keep its native audio path intact.
    if(location.protocol==='file:'||fader)return;
    try{
     const c=kb.context();
     if(!c||c.state==='closed')return;
     const g=c.createGain();g.gain.value=0;
     const src=c.createMediaElementSource(video);
     src.connect(g);g.connect(c.destination);node=src;fader=g;ctx=c;
     if(!inPlayer())setVolume(1);
     adjust(true)
    }catch{ /* HTML media fallback */ }
   }
   function update(){
    if(ended)return;
    prefs=siteSound.levels();
    if(wanted())output();
    video.muted=!wanted();
    show();adjust(true)
   }
   function retry(){
    if(ended||!allowed()||montageQuiet)return;
    if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{});
    if(!mutedByPolicy&&!blocked)return;
    mutedByPolicy=false;update();
    if(video.error)retryPlay();else if(!sleeping&&!player.open&&!document.hidden)play(true)
   }
   function denied(){
    if(!wanted())return false;
    mutedByPolicy=true;video.muted=true;show();adjust(true);return true
   }
   function position(x,y,z){
    distance=Math.hypot(x+.998,y-.91,z-2.857);
    if(!ready)ready=true;
    adjust()
   }
   function tick(){
    const talking=!!window.kelloSpeaking;
    if(duck!==talking){duck=talking;adjust(true)}
   }
   function cinema(open){
    if(open){
     cancelAnimationFrame(anim);anim=0;
     setVolume(slider);adjust(true)
    }else{
     if(allowed()&&!mutedByPolicy)montageQuiet=video.muted||video.volume===0;
     slider=video.volume||1;
     if(fader)setVolume(1);else setVolume(0);
     update()
    }
   }
   on(toggle,'click',()=>{
    const start=!wanted()||blocked;
    montageQuiet=!start;
    if(start){retry();if(inPlayer()&&!video.volume)setVolume(1)}
    update();
    if(start&&video.paused&&!sleeping&&!player.open&&!document.hidden)play(true);
    else if(!inPlayer())sync()
   });
   on(video,'volumechange',()=>{
    if(!inPlayer()||ended||!allowed()||mutedByPolicy)return;
    const off=video.muted||video.volume===0;
    if(montageQuiet!==off){montageQuiet=off;show();adjust(true)}
   });
   on(document,'ks-sound-change',()=>{update();sync()});
   on(box,'pointerdown',e=>{if(!toggle.contains(e.target))retry()},{passive:true});
   on(box,'keydown',e=>{if(!e.repeat&&!toggle.contains(e.target))retry()});
   function park(flag){
    toggle.hidden=flag;
    if(flag)pause();
    else{update();siteSound.refresh();sync()}
   }
   function hidden(){
    if(document.hidden){
     wasHidden=true;restoreMovie=inPlayer()&&!video.paused;pause()
    }else if(wasHidden){
     wasHidden=false;
     if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{});
     if(restoreMovie&&inPlayer())play(true);
     restoreMovie=false
    }
    adjust(true)
   }
   function destroy(){
    toggle.remove();cancelAnimationFrame(anim);node?.disconnect();fader?.disconnect()
   }
   if(location.protocol==='file:')setVolume(0);
   video.defaultMuted=false;update();
   if(!fader)setVolume(0);
   return {position,tick,cinema,park,destroy,hidden,denied,wanted}
  })();

  // A single media element handles playback, controls, looping and spatial audio.
  // With only one surface visible we can let the browser composite it directly.
  // When both are visible, capture each decoded frame once and paint that same
  // frame on both surfaces before the next paint. No second player or GPU readback.
  const lid=document.createElement('div');
  lid.className='kr-live kr-laptop';lid.inert=true;lid.setAttribute('aria-hidden','true');
  lid.style.background='center/contain no-repeat url("'+video.poster+'") #10142b';
  stage.append(lid);
  const decoded=typeof video.requestVideoFrameCallback==='function'&&typeof video.cancelVideoFrameCallback==='function';
  let dual=false,mirroring=false,wallCopy,smallCopy,pending=null,previousTime=-1,lastLid='',fullSize=0,lidSize=0;
  function newScreen(parent,w,h){
   const out=document.createElement('canvas');
   out.width=w;out.height=h;
   out.style.cssText='position:absolute;inset:0;display:none;width:100%;height:100%;opacity:1;transition:none;pointer-events:none';
   const g=out.getContext('2d',{alpha:false});
   parent.append(out);
   return g
  }
  function stopMirror(){
   if(pending!==null){
    if(decoded)video.cancelVideoFrameCallback(pending);else cancelAnimationFrame(pending);
    pending=null
   }
  }
  function nextFrame(){
   pending=null;
   if(!mirroring||ended)return;
   if(decoded||previousTime!==video.currentTime)paintMirror();
   scheduleMirror()
  }
  function scheduleMirror(){
   if(pending!==null||!mirroring||ended||video.paused||video.ended||video.error)return;
   pending=decoded?video.requestVideoFrameCallback(nextFrame):requestAnimationFrame(nextFrame)
  }
  function paintMirror(){
   if(!mirroring||video.readyState<2||!video.videoWidth||video.seeking)return;
   const w=Math.min(video.videoWidth,fullSize),lw=Math.min(w,lidSize);
   if(!wallCopy)wallCopy=newScreen(feeds.projector,w,w*9/16);
   if(!smallCopy)smallCopy=newScreen(lid,lw,lw*9/16);
   if(!wallCopy||!smallCopy)return;
   const full=wallCopy.canvas,small=smallCopy.canvas;
   if(full.width!==w){full.width=w;full.height=w*9/16}
   if(small.width!==lw){small.width=lw;small.height=lw*9/16}
   wallCopy.drawImage(video,0,0,full.width,full.height);
   smallCopy.drawImage(full,0,0,small.width,small.height);
   if(full.style.display!=='block')full.style.display=small.style.display='block';
   previousTime=video.currentTime
  }
  function refreshMirror(){
   const want=dual&&!expanded&&!ended&&!parked&&!document.hidden;
   if(mirroring===want)return;
   mirroring=want;lid.classList.toggle('in-frame',want);
   if(want){paintMirror();scheduleMirror()}
   else{
    stopMirror();
    if(wallCopy)wallCopy.canvas.style.display='none';
    if(smallCopy)smallCopy.canvas.style.display='none'
   }
  }
  // Size the two copies to projected detail. Leave a margin before reducing
  // resolution so small camera motions never repeatedly resize a surface.
  function resolution(pixels,current){
   if(current&&pixels*1.12<=current&&pixels*2.6>=current)return current;
   const min=pixels*1.3;
   return min<=480?480:min<=720?720:min<=960?960:min<=1280?1280:1920
  }
  function mirror(wallMatrix,lidMatrix,wallPixels,lidPixels){
   if(ended)return;
   const both=!!(wallMatrix&&lidMatrix);
   if(both){
    if(lidMatrix!==lastLid)lid.style.transform=lastLid=lidMatrix;
    const full=resolution(Math.max(wallPixels,lidPixels),fullSize),mini=resolution(lidPixels,lidSize);
    const change=full!==fullSize||mini!==lidSize;
    fullSize=full;lidSize=mini;
    if(change&&mirroring)paintMirror()
   }
   if(dual!==both){dual=both;refreshMirror()}
   place('projector',wallMatrix||lidMatrix)
  }
  for(const name of ['playing','seeked','loadeddata','canplay']){
   on(video,name,()=>{if(mirroring){paintMirror();scheduleMirror()}})
  }
  on(video,'pause',()=>{stopMirror();if(mirroring)paintMirror()});
  on(video,'emptied',()=>{
   stopMirror();
   if(wallCopy)wallCopy.canvas.style.display='none';
   if(smallCopy)smallCopy.canvas.style.display='none'
  });


  function play(force=false){
   if(ended||parked||document.hidden||player.open||activity?.film)return;
   if(!video.hasAttribute('src'))video.src=filmSrc;
   if(force)blocked=false;
   if(blocked||playing&&!video.paused)return;
   playing=true;const token=++playToken;
   video.play().catch(e=>{
    if(ended||!playing||token!==playToken)return;
    playing=false;
    if(e.name==='NotAllowedError'&&score.denied()){play(true);return}
    blocked=true;
    if(expanded==='projector')retry.hidden=false
   })
  }
  function pause(){++playToken;playing=false;if(!video.paused)video.pause()}
  function sync(){
   if(ended)return;
   refreshMirror();send();
   if(sleeping||parked||player.open||activity?.film||document.hidden){pause();return}
   if(expanded==='projector')return;
   if(score.wanted()||shown.projector&&(!reducedMotion.matches||manual))play();else pause()
  }
  let resumeProjection=false;
  function tick(){
   if(ended)return;
   score.tick();
   if(turning&&expanded==='projector'&&!video.paused)resumeProjection=true;
   const stop=!!(exitPrompt.open||turning||parked||player.open||activity?.film||document.hidden||visit?.paused());
   if(stop===sleeping)return;
   sleeping=stop;sync();
   if(!stop&&resumeProjection){resumeProjection=false;if(expanded==='projector')play(true)}
  }
  for(const name in feeds){feeds[name].setAttribute('aria-hidden','true');feeds[name].inert=true}
  // Local files have an opaque origin, so a src allow-list would reject them.
  if(location.protocol==='file:')frame.allowFullscreen=true;
  else frame.allow='gamepad; fullscreen';
  frame.src='assets/room/arcade.html?v=54';
  on(window,'message',e=>{
   if(!active||ended||!frame.contentWindow||e.source!==frame.contentWindow||!e.data)return;
   const {kitEvent,key,index}=e.data;
   if(kitEvent==='ready'){send(true);return}
   if(kitEvent==='selection'){if(Number.isInteger(index)&&index>=0&&index<6)current=index;return}
   if(expanded!=='monitor'||player.open)return;
   if(kitEvent==='back'){collapse();return}
   if(kitEvent==='play'&&keys.includes(key)){launch(ids[keys.indexOf(key)],1,true,frame);sync()}
  });
  on(document,'visibilitychange',()=>{score.hidden();tick();sync()});
  on(window,'pagehide',pause);
  on(window,'pageshow',()=>{tick();sync()});
  on(player,'close',sync);
  on(video,'playing',()=>{playing=true;retry.hidden=true;blocked=false});
  on(video,'pause',()=>{if(video.paused)playing=false});
  on(video,'error',()=>{
   if(!active||ended||!video.hasAttribute('src'))return;
   playing=false;blocked=true;
   if(expanded==='projector'){retry.hidden=false;retry.querySelector('button').textContent='Retry montage'}
  });
  // Start from the trusted Enter action so the first sound does not depend
  // on a second tap after the 3D assets arrive.
  siteSound.refresh();sync();
  function place(name,matrix){
   if(ended)return;
   const node=feeds[name],next=!!matrix;
   if(matrix&&transforms[name]!==matrix){transforms[name]=matrix;node.style.transform=matrix}
   if(next!==shown[name]){
    shown[name]=next;
    node.classList.toggle('in-frame',next);sync()
   }
  }
  function expand(name){
   if(!room||expanded||!feeds[name])return;
   returnTo=document.activeElement;
   room.neutral();hushStudio();spoken='';expanded=name;refreshMirror();
   host.classList.add('kr-viewing');stage.classList.add('expanded');
   const feed=feeds[name];feed.classList.add('selected');feed.inert=false;feed.removeAttribute('aria-hidden');
   if(name==='projector'){
    room.project(-2);video.controls=true;score.cinema(true);
    play(true);retry.hidden=!blocked
   }else{frame.tabIndex=0}
   sync();back.focus({preventScroll:true})
  }
  function collapse(){
   if(!expanded)return;
   const feed=feeds[expanded];
   const watched=expanded==='projector';if(watched){video.controls=false;manual=true}
   feed.inert=true;feed.setAttribute('aria-hidden','true');frame.tabIndex=-1;
   feed.classList.remove('selected');expanded='';retry.hidden=true;
   host.classList.remove('kr-viewing');stage.classList.remove('expanded');
   if(watched)score.cinema(false);
   refreshMirror();
   sync();room?.present();
   if(returnTo?.isConnected)returnTo.focus({preventScroll:true});else canvas.focus({preventScroll:true})
  }
  function retryPlay(){
   if(video.error){video.src=filmSrc;video.load()}
   playing=false;play(true)
  }
  function start(){manual=true;play(true)}
  disposers.push(()=>{ended=true;stopMirror();pause();score.destroy();frame.remove();siteSound.updateSoon();video.removeAttribute('src');video.load()});
  return {get index(){return Math.max(0,current)},desk:v=>{seated=v;send(true)},choose:n=>{current=n;send(true)},
   playSeat:(n,b)=>launch(ids[n],1,true,b),place,mirror,position:score.position,park:score.park,tick,expand,collapse,start,retryPlay,showing:()=>!!expanded}
 })();


 function makeVisit(){
 let releaseExtra=null;
 const V=room.visit,phrases={"vStart": [[0.0, "Welcome to Cyril Potter College of Education."], [2.881, "Kelvin brought the materials he used to teach four lessons."], [5.97, "Let’s take a closer look."]], "vPlan": [[0.0, "Here’s what Kelvin wanted to find out."], [2.152, "Could games and hands-on activities help Grade Seven A make safer choices online?"]], "vOne": [[0.0, "The dice show two and six. That gives us picture eight."], [3.287, "A student posts a phone number for everyone to see."], [6.336, "That’s unsafe. A phone number is private."]], "vTwo": [[0.0, "When the wheel lands on green, draw a ticket from the green container."], [3.823, "You won a prize! Pay a small fee to claim it."], [6.444, "That fee is the clue. It’s a scam."]], "vThree": [[0.0, "Here’s a card from the orange Mystery Bag."], [2.693, "Aaliyah asked Mr. Persaud and he said yes."], [5.526, "She is putting his photo in her slide."], [7.816, "She has permission. Now she needs to give him credit."]], "vFour": [[0.0, "Let’s turn over card six. Is this statement true or false?"], [3.856, "I should log out of my account on a shared computer."], [7.084, "That’s true. If I stay logged in, the next person can use my account."]], "vScreen": [[0.0, "Look at what’s playing above the display."], [2.39, "The projector showed a ten-minute film of Kelvin’s lessons."], [5.713, "You can see how the class used these materials."]], "vPlay": [[0.0, "This monitor was for Kit Arcade."], [2.192, "Visitors could play the same games as the class."], [4.94, "Pick up the controller and choose a game to try."]], "vEnd": [[0.0, "Each lesson gave students a choice to make."], [2.498, "They had to explain how that choice could affect someone else."], [5.585, "Now it’s your turn to explore."]], "vPose": [[0.0, "Hold still. Let me get in the picture!"]], "vRide": [[0.0, "Use left or right to choose a game."], [2.256, "Press play when you’re ready."], [3.969, "I’ll save your seat."]]},lengths={"vStart": 7.764, "vPlan": 6.886, "vOne": 8.924, "vTwo": 8.752, "vThree": 10.732, "vFour": 10.986, "vScreen": 8.621, "vPlay": 7.685, "vEnd": 7.613, "vPose": 2.107, "vRide": 5.49};
 function subtitle(id,at){
  const list=phrases[id],area=el('.ke-lines');if(!list||!area)return;
  let i=list.length-1;
  while(i>0&&list[i][0]>at+.025)i--;
  if(area.textContent!==list[i][1])area.textContent=list[i][1]
 }
 const layer=document.createElement('div');
 layer.className='ke-layer';layer.hidden=true;layer.tabIndex=-1;host.append(layer);
 const icons={
chalk68:'M3 4H21V17H3Z M9 21H15 M12 17V21 M7 12L10 9L13 12L17 8',weather:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 1v2M12 21v2M1 12h2M21 12h2M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2',bench:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',papers:'M2 6h8l2 2h10v13H2zM6 3h13v4',more:'M10 3 8 9l-6 2 6 2 2 7 2-7 6-2-6-2z M19 2v6m-3-3h6M19 16v6m-3-3h6',
 ask:'M3 5q0-2 2-2h14q2 0 2 2v10q0 2-2 2h-7l-6 4v-4H5q-2 0-2-2z M7 9h.3m4.5 0h.3m4.5 0h.3',
 photo:'M3 4h18v16H3z M3 16l6-6 6 6 3-3 3 3M15 8h.1',camera:'M2 7h5l2-3h6l2 3h5v13H2z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 pad:'M8 5h8q4 0 5 8t-6 3H9q-7 5-6-3t5-8zM6 11h5m-2.5-2.5v5M15 12h.2M17 10h.2',
 walk:'M8 20h8m-4-1V5m0 0 6 6m-6-6-6 6',shadow:'M3 9h12v10H3zM15 12l6-3v10l-6-3M6 13h2M6 5l1 1M11 2v3M16 4l-1 1',
 route:'M7 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0zm0 0h10a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h10m4 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0z',
 day:'M3 20h18M6 20V5l10-2v17m0-14h3v14m-7-8h.4',film:'M4 4h16v16H4zM10 9l5 3-5 3z',close:'M6 6l12 12M6 18 18 6',prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',pause:'M9 6v12m6-12v12',play:'M6 4l13 8-13 8z',send:'M3 11 21 3l-8 18-2-8-8-2zm8 2 10-10'};
 const icon=id=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[id]+'"/></svg>';
 const btn=(a,label,ic,cls='',ttl='')=>'<button type="button" class="ke-btn '+cls+'" data-ke="'+a+'" '+(ttl?'title="'+ttl+'" aria-label="'+ttl+'"':'')+'>'+(ic?icon(ic):'')+label+'</button>';
 const exit=btn('exit','','close','ke-x','Return to room'),prev=btn('prev','','prev','','Previous'),next=btn('next','','next','','Next');
 const title=(label,text)=>'<div class="ke-head">'+tag(label)+'<h2>'+esc(text)+'</h2></div>';
 const el=s=>layer.querySelector(s),tools=(n,k)=>btn('ask','Ask KelloBot','ask')+(n?btn('route','Material journey','route'):k==='tv'?btn('pad','Take a seat','pad'):k==='screen'?btn('shadow','Light & shadow','shadow'):'');
 q('.kr-top>div',host).insertAdjacentHTML('beforeend','<div class="ke-tools">'+btn('more','<span>Explore</span>','more','ke-hot','Explore experiences')+btn('ask','<span>Ask KB</span>','ask','','Ask KelloBot')+'</div>');
 let portal=null,framing=null;
 function restoreFraming(){
  if(!framing)return;
  const {pose,overhead,stand,zoom,scale,crouch}=framing;
  V.resume({...room.snapshot(),pose,overhead,stand,zoom,scale,crouch})
 }
 let state='',context='',lastQuestion='',lastIntent='',chatGesture=0,number=1,photo=1,stepNo=0,game=0,job=0,paused=false,waiting=false,latch='',saved=null,sceneNo=0,series=[],elapsed=0,clock=0,cue='',lineAt=0,shotReady=false,countdown=0,snapURL='',camKind='',camDelay=0,auto=false,ambience=null,airTime=-1;
 const menu=[
 ['board68','At the chalkboard','Learn and draw with KelloBot'],
 ['trip67','Between screens','Follow KelloBot from the arcade to the wall'],
 ['setup67','Set up the display','Watch the setup or try it yourself'],
 ['life67','After hours','Catch KelloBot when the room is quiet'],
 ['photo','Step into a photo','Compare seven real views with the room'],
 ['ask','Ask KelloBot','Ask about the object in front of you'],
 ['shadow','Light & shadow','See KelloBot cross the projection'],
 ['pad','Take a seat','Play Kit Arcade at the monitor'],
 ['route','Material journeys','Follow the four classroom activities'],
 ['camera','Souvenir camera','Pose with KelloBot or capture your view'],
 ['bench','Inside the materials','Take a teaching kit apart in 3D'],
 ['papers','Lesson files','Open a folder and spread out the pages'],
 ['weather','Room controls','Change the weather or time of day'],
 ['film','Watch the film','A guided short film in the room']];
 // Hands-on experiences share the active renderer, lighting, video and modal lifecycle.
 let tick67=null;
 const world67=V.kit;
 let lastActivity68='',pending68='',lastThing68='',tickExtra68=null,lastInk68='',lastMoment68=0;
 const history68=(id)=>field67.note(id);
 function speak68(s){speak('@'+s)}
 function notice68(k,v){
  const before=lastActivity68,vis=field67.profile(),w=V.weather();
  const reply=({
   seat:v?'Mind the chair. I’ll go around.':'Thanks. I’ve got room to pass again.',
   door:v?'There’s the corridor.':'The door’s shut.',
   clear:'What are we writing next?',
   lights:v?'I can read the cards again.':before==='Read'?'Hang on, I was reading that page!':w.night?(world67.hasSignal?'There go the lights. The projector is much easier to see now.':'It’s dark in here.'):'Good thing we still have daylight through the louvres.',
   rain:v?'Hear that? It’s hitting the louvres.':'I think it’s letting up.',
   fanSpeed:v===3?'Hold on to those papers!':!v?'It’s quiet with the fans off.':'That breeze feels better.',
   night:v?'You’re still here? I thought I was the last one.':'There’s the daylight again.'
  })[k];
  if(k==='clear')field67.resetNote('sketch');
  lastThing68=k;pending68=reply||'';checkpoint68(0,true);if(reply)speak68(reply);return reply
 }
 function equipmentState70(k){
  const v=world67.knobs,w=V.weather();
  return {power:v.power?(v.feed?'The picture’s back.':'Projector on · No Signal'):'The projector’s off.',lights:w.lights?'Lights on':'Lights off',fan:w.fanSpeed?'Fans on':'Fans off',aux:v.aux?'Chandradat’s projector is on.':'Chandradat’s projector is off.',feed:!v.power?(v.feed?'Video cable connected. The projector is still off.':'Video cable unplugged.'):(v.feed?'Video cable connected.':'No Signal · HDMI'),tv:v.tv?'Arcade monitor on':'Arcade monitor off'}[k]
 }
 let speed70=2;
 function hardware70(k){
  if(state)return;

  if(k==='audio')return toast('That lead connects the speakers.');
  const v=world67.knobs,w=V.weather();
  if(k==='fan'){if(w.fanSpeed)speed70=w.fanSpeed;V.setWeather('fanSpeed',w.fanSpeed?0:speed70)}
  else if(k==='lights')V.setWeather(k,!w.lights);
  else if(['tv','aux','feed','power'].includes(k)){world67.set(k,!v[k]);if(k==='feed')stageSilent67=false}
  else return;
  const switched=k==='fan'?!!V.weather().fanSpeed:k==='lights'?V.weather().lights:v[k];
  siteSound.cue('tap',switched?1:-1,.56);field67.mark('power1');
  if(k==='feed')history68(v.feed?'reconnect':'unplug');
  lastThing68=k;pending68='';checkpoint68(0,true);
  toast(equipmentState70(k),2500);guide70(k);
  lastMoment68=1.65;V.stage({action:switched?'Nod':'Surprise',smile:!!switched});
  room.redraw()
 }
 function heartbeat68(dt,eye){
  if(!turning&&!document.hidden&&!exitPrompt.open)tickExtra68?.(dt);checkpoint68(dt);
  if(!state&&pending68&&!pop&&!activity&&!turning&&!player.open){
   const a=pending68;pending68='';lastMoment68=2.1;
   V.stage({action:lastThing68==='seat'||lastThing68==='fanSpeed'&&V.weather().fanSpeed===3?'Balance':lastThing68==='clear'?'Surprise':'Talk',smile:true});toast('KelloBot · '+a,4400)
  }
  if(!state&&lastMoment68>0){lastMoment68-=dt;if(lastMoment68<=0)V.stage(null)}
 }
 function shell68(name){
  const controller=new AbortController(),signal=controller.signal;
  layer.innerHTML=exit+'<button class="v67-back" data-ke="more" type="button">‹ Explore</button><small class="b68-title">'+esc(name)+'</small><section class="v67-console b68-steps"><div class="v67-line" aria-live="polite"></div><div class="v67-controls"></div></section>';
  const line=el('.v67-line'),controls=el('.v67-controls');
  const key=(id,text,hot=false)=>'<button type="button" class="'+(hot?'v67-hot':'')+'" data-lab="'+id+'">'+esc(text)+'</button>';
  const stage=(heading,text,actions)=>{
   line.innerHTML='<strong>'+esc(heading)+'</strong> '+esc(text);
   const hasFocus=controls.contains(document.activeElement);
   controls.innerHTML=actions;
   el('.v67-console').scrollTop=0;
   if(hasFocus)controls.querySelector('button')?.focus({preventScroll:true});
  };
  const end=()=>{controller.abort();tickExtra68=null;world67.finish();stageSilent67=false;room.redraw()};
  stageSilent67=true;releaseExtra=end;
  return {signal,key,stage,line,controls,end}
 }

 const topics68=[
  {name:'Phishing',test:/phish|scam|suspicious|spam|fake message|prize/,sample:'YOU WON!   Click now to claim a phone.',mark:'Click now',question:'What makes you rush?',note:'Stop. Check the sender. Ask a trusted adult.',talk:['A message claims you won a phone. What do you notice about the wording?','Click now creates pressure. The sender wants you to act before you have time to check.','Do not follow the link. Check who sent the message and ask a trusted adult.']},
  {name:'Passwords',test:/password|personal (?:data|information)|private details/,sample:'“Send me your password. I can help!”',mark:'your password',question:'Which detail must stay private?',note:'Keep it private. Get help without sharing it.',talk:['A friend offers to help with an account. What are they asking you to share?','Your password lets someone else act as you. Even a good friend does not need it.','Keep the password private and ask a trusted adult for help.']},
  {name:'Giving credit',test:/credit|artist|creator|plagiar|permission|copyright|drawing/,sample:'School poster    •    Artwork by Joel',mark:'Artwork by Joel',question:'Who created the drawing?',note:'Ask first. Name the artist. Include the source.',talk:['Imagine using a classmate’s drawing on your poster. What would you write below it?','Joel made the drawing. Naming him gives him credit for his work.','Ask Joel first. Then name the artist and say where the drawing came from.']},
  {name:'Privacy',test:/privacy|rights|responsib|posting|photograph|photo/,sample:'“You posed, so I can post the picture.”',mark:'post',question:'Was sharing agreed to?',note:'Ask before posting. Respect the answer.',talk:['A friend agreed to have a picture taken. Does that mean you can post it?','Taking and posting are two different decisions. Permission for one does not cover both.','Ask your friend before sharing the picture and respect the answer.']},
  {name:'Cyberbullying',test:/bully|hurtful|mean messages/,sample:'“They send hurtful messages every day.”',mark:'every day',question:'What shows that it keeps happening?',note:'Save evidence. Block, report and tell an adult.',talk:['A pupil receives hurtful messages. Which words show that this is repeated?','Every day tells us it keeps happening. This is a warning sign of cyberbullying.','Save evidence, report or block the sender and tell a trusted adult.']}
 ];
 const topic68=t=>{const i=topics68.findIndex(e=>e.test.test(t));return i>=0?i:null};
 function teachBoard68(option){
  const {signal,key,stage,controls,end}=shell68('KelloBot   /   Chalkboard');
  const paper=world67.art(),ctx=paper.getContext('2d');
  const original=world67.inked?ctx.getImageData(0,0,1536,448):null;
  function restoreBoard(){
   if(!original){world67.clearNote();return}
   ctx.putImageData(original,0,0);world67.chalk()
  }
  let keep=false,userPad=null,idx=-1,page=0,stepTime=0,last=-1,base=null,drawing=false;
  const exitBoard=()=>{world67.coverBoard(false);if(userPad)userPad.remove();userPad=null};
  releaseExtra=()=>{if(!keep)restoreBoard();exitBoard();world67.onBoard(false);end()};
  let coming=!reducedMotion.matches?world67.approachBoard68():null;
  function topicMenu(){
   tickExtra68=null;exitBoard();world67.select('blackboard68');restoreBoard();
   if(coming){tickExtra68=dt=>{if(coming(dt)){coming=null;tickExtra68=null}};tickExtra68(0)}
   stage('Chalkboard','Choose a board lesson.',topics68.map((t,i)=>key('lesson'+i,t.name,i===0)).join(''))
  }
  function write(p){
   const t=topics68[idx],g=ctx,c='#fff8e0',a='#82fff0',b='#ffda79';
   g.save();g.globalCompositeOperation='source-over';g.clearRect(0,0,1536,448);
   const draw=(s,x,y,size,colour,reveal=1)=>{
    g.save();g.font='bold '+size+'px system-ui';g.fillStyle=colour;
    const k=Math.min(1,1280/g.measureText(s).width);
    g.translate(x,y);g.scale(k,1);g.fillText(s.slice(0,Math.ceil(reveal*s.length)),0,0);g.restore()
   };
   draw(t.name,64,81,59,a);
   draw(t.sample,64,185,56,c,page===0?p:1);
   g.font='bold 56px system-ui';
   const scale=Math.min(1,1280/g.measureText(t.sample).width);
   const x=64+scale*g.measureText(t.sample.split(t.mark)[0]).width,w=scale*g.measureText(t.mark).width;
   if(page>0){
    g.lineWidth=7;g.strokeStyle=b;g.beginPath();g.ellipse(x+w/2,164,w/2+21,49,0,0,Math.PI*2*(page===1?p:1));g.stroke();
    draw(t.question,66,289,48,b,page===1?p:1)
   }
   if(page>1)draw(t.note,66,389,47,a,p);
   g.restore();world67.chalk();
   return page===1?(x+w*.5+(w/2+21)*Math.cos(2*Math.PI*p))/1536:Math.min(.785,.06+p*.714)
  }
  function present(i,j){
   exitBoard();idx=i;page=j;stepTime=0;last=-1;
   const t=topics68[i];drawing=false;if(!coming)world67.select('blackboard68');
   const speech=t.talk[j];stage(t.name+' · '+(j+1)+' / 3',speech,key('next',j===2?'Your turn':'Next',true)+key('again','Replay')+key('pencil','Add marks')+key('other','Topics'));
   if(!coming)speak68(speech);
   let part=0;
   tickExtra68=dt=>{
    if(coming){if(!coming(dt))return;coming=null;speak68(speech)}
    stepTime+=dt;const p=reducedMotion.matches?1:cl(stepTime/2.7);
    if(p<1&&Math.floor(p*64)===last)return;
    last=Math.floor(p*64);part=write(p);
    world67.onBoard(true,part,p,stepTime);
    if(p>=1)tickExtra68=null
   };tickExtra68(0)
  }
  function mark(){
   tickExtra68=null;if(coming){coming=null;world67.select('blackboard68')}world67.onBoard(false);if(!drawing){write(1);base=ctx.getImageData(0,0,1536,448)}drawing=true;
   stage('Your turn','Circle a clue or write on the board.',key('keep','Keep on board',true)+key('erase','Undo my marks')+key('other','Topics')+key('discard','Discard'));
   userPad=paper;world67.coverBoard(true);paper.className='v67-boardpad b68-ink';layer.append(paper);let point=null;
   function move(e){
    const a=paper.getBoundingClientRect(),x=(e.clientX-a.left)*1536/a.width,y=(e.clientY-a.top)*448/a.height;
    ctx.globalCompositeOperation='source-over';ctx.lineCap='round';ctx.lineWidth=7;ctx.strokeStyle='#ffa78b';
    ctx.beginPath();ctx.moveTo(point?.x??x-.1,point?.y??y);ctx.lineTo(x,y);ctx.stroke();point={x,y};world67.chalk()
   }
   paper.onpointerdown=e=>{if(e.isPrimary===false)return;paper.setPointerCapture(e.pointerId);point=null;move(e)};
   paper.onpointermove=e=>{if(paper.hasPointerCapture(e.pointerId))move(e)};
   paper.onlostpointercapture=()=>point=null
  }
  signal.addEventListener('abort',()=>{paper.onpointermove=paper.onpointerdown=paper.onlostpointercapture=null});
  layer.addEventListener('click',e=>{
   const a=e.target.closest('[data-lab]')?.dataset.lab;if(!a)return;
   if(a.startsWith('lesson'))present(+a.at(-1),0);
   if(a==='next')page===2?mark():present(idx,page+1);
   if(a==='again')present(idx,page);
   if(a==='other') {hushStudio();topicMenu()}
   if(a==='pencil')mark();
   if(a==='erase'){ctx.putImageData(base,0,0);world67.chalk()}
   if(a==='keep'){keep=true;field67.resetNote('sketch');leaveMode();checkpoint68(0,true)}
   if(a==='discard')leaveMode()
  },{signal});
  if(option!==''&&topics68[+option])present(+option,0);else topicMenu()
 }
 function resetMenu68(){
  const {signal,key,stage}=shell68('Room save');
  function status(){stage(field67.disabled()?'Memory off':volatile69?'Session only':'On this device',field67.disabled()?'Enable memory under My visits to resume after reloading.':volatile69?'This browser could not save the room. Keep this tab open to retain your progress.':progress68.length+' of 12 setup steps complete. Your view, room settings and chalk marks carry over to the next visit.',key('continue','Resume',true)+key('setup','Continue setup')+key('ask','Reset room'))}
  layer.addEventListener('click',e=>{
   const k=e.target.closest('[data-lab]')?.dataset.lab;
   if(k==='continue')leaveMode();
   if(k==='setup')start('setup67');
   if(k==='ask')stage('Reset this room?','This clears the board and setup progress. Collected cards and visits will stay.',key('yes','Reset room')+key('no','Cancel',true));
   if(k==='no')status();
   if(k==='yes'){
    volatile69=false;wipe68();progress68=[];ink68='';snap68=null;world67.clearNote();field67.resetNote('sketch');pending68='';
    for(const [k,v] of Object.entries({tv:true,feed:true,aux:true,power:true,door:1,seat:0}))world67.set(k,v);
    for(const [k,v] of Object.entries({rain:false,lights:true,night:false,fanSpeed:2}))V.setWeather(k,v);
    leaveMode();room.focus('threshold',true);room.project(-2);checkpoint68(0,true);toast('Room reset',2400)
   }
  },{signal});status()
 }

 function command68(x){
  if(x==='repair68'){
   if(!V.kit.knobs.power){post('The projector is off. Plug in its power lead first.',btn('projectorPower','Plug it in','play'));return true}
   if(V.kit.knobs.feed){post('The video lead is already connected.');return true}
   start('machine67','repair68');return true
  }
  if(x==='doorControl'){start('machine67','door67');return true}
  const device=({videoLead:'feed',power68:'tv',bulb68:'lights',fan68:'fan',projectorPower:'power',secondLead:'aux'})[x];
  if(device){
   // Reusing an old chat reply must not unplug a projector that is already on.
   if((x==='projectorPower'||x==='secondLead')&&V.kit.knobs[device]){post('That projector is already on.');return true}
   leaveMode();hardware70(device);return true
  }
  if(x==='pass68'||x==='pull69'||x==='push69'){if((x==='pull69'&&V.kit.knobs.seat)||(x==='push69'&&!V.kit.knobs.seat)){post('The chair is already in that position.');return true}start('machine67','seat67');return true}
  if(x==='seeClock72'||x==='useDuster72'){start('machine67',x==='seeClock72'?'clock67':'duster67');return true}
  if(x.startsWith('board68-')){start('board68',x.split('-')[1]);return true}
  return false
 }
 const time72=()=>new Date().toLocaleTimeString('en-US',{timeZone:'America/Guyana',hour:'numeric',minute:'2-digit'});
 const clues72={
  drawer72:()=>['Desk drawer','Pull it open. There are four cards in there. Pick whichever one you like.','drawer72','Open the drawer'],
  clock67:()=>['Classroom clock','It’s '+time72()+' in Guyana. The clock’s just above the board.','seeClock72','Look at the clock'],
  duster67:()=>['Board duster','That’s the duster. Drag it over the part you want to rub out.','useDuster72','Pick up the duster']
 };
 function understand68(raw){
  const t=raw.toLowerCase().replace(/proj(?:ecter|eter|etor|ector)/g,'projector').replace(/\s+/g,' '),m=V.weather(),v=V.kit.knobs;
  const ask=(text,a,label,title='In the room')=>{
   el('h2').textContent=title;
   post(text,a?btn(a,label,'play'):'');talkReply('@'+text);return true
  };
  const prop=/\b(?:clock|what(?:’s|'s| is) the time|what time is it|time in guyana)\b/.test(t)?'clock67':/\b(?:drawer|hologram)\b/.test(t)?'drawer72':/\b(?:duster|eraser|rub out)\b/.test(t)?'duster67':'';
  if(prop){named=prop;const [title,line,a,label]=clues72[prop]();return ask(line,a,label,title)}
  if(/(?:light|wall) ?switch|switch.*light|how.*turn.*light/.test(t))return ask('The switch is beside the door. The lights are '+(m.lights?'on.':'off.'),'bulb68',m.lights?'Turn lights off':'Turn lights on','Lights');
  const other=/\b(?:chandra(?:dat|dath)?|narine|sun ?flowers?|spreadsheets?|yellow table|floral|other teacher|(?:other|second) projector|other display)/.test(t);
  const followOther=/^sun/.test(named||'')&&!/\bkelvin|arcade|monitor|montage|my display/.test(t)&&!/\b(?:fix|repair|reconnect|blank|broken|unplug|turn on|not working|on the wall|black)\b/.test(t);
  if((other||followOther)&&/\b(?:projectors?|projections?|projected|projecting)\b/.test(t)){
   if(!v.aux)return ask('Chandradat’s projector is unplugged. Its cable is on the sunflower table.','secondLead','Reconnect projector','Second projector');
   spot(/show|playing|projecting|projection|projected|image|displaying/.test(t)?'sunImage':'sunProjector');return true
  }
  const signalQuestion=/\b(?:no signal|lost signal|hdmi|video input|signal lost)\b/.test(t);
  if(!other&&!/\b(?:monitor|arcade|tv)\b/.test(t)){
   if(!v.power&&(signalQuestion||/projector|video (?:lead|cable)|power (?:lead|cable)|plug it in/.test(t))){
    return ask(v.feed?'The projector’s off. Its power lead is unplugged.':'Both leads are out. Plug in the power first, then reconnect the video cable.','projectorPower','Plug it in','Projector power')
   }
   if(signalQuestion){
    if(!v.feed)return ask('The projector’s on, but the video cable from the laptop is loose. Want me to plug it back in?','repair68','Reconnect video','Kelvin’s projector');
    return ask(V.kit.hasSignal?'The cable’s connected. The wall shows what’s on the laptop.':'Give it a moment. The plug is going back in.')
   }
   if(/how.*(?:plug|cable|lead|wire)|which (?:cable|lead)/.test(t)&&!/power/.test(t))return ask('Look for the blue plug beside Kelvin’s laptop. That’s the video lead.',v.feed?'videoLead':'repair68',v.feed?'Unplug video cable':'Reconnect video','Projector desk')
  }
  if(other&&/\b(?:laptop|computer|mouse|cables?|leads?|wires?|speakers?|folders?|files?|tray|stand|boxes?|fan)\b/.test(t)){
   const what=/laptop|computer/.test(t)?'sunLaptop':/mouse/.test(t)?'sunMouse':/cables?|leads?|wires?/.test(t)?'sunWires':/speaker/.test(t)?'sunSpeakers':/folders|files/.test(t)?'sunFiles':/tray/.test(t)?'sunTray':/fan/.test(t)?'sunFan':'sunStand';
   spot(what);return true
  }
  if(/\b(monitor|arcade|tv)\b/.test(t)&&/\b(projector|projection|screen on the wall)\b/.test(t)&&/both|same|different|why|linked|separate|difference|connected/.test(t)){
   return ask('Kit Arcade runs on a separate monitor. '+(v.tv?'The monitor is on. ':'The monitor is off. ')+(!v.power?'The projector power lead is out.':v.feed?'The projector mirrors the laptop on Kelvin’s desk.':'The video cable from Kelvin’s laptop to the projector is unplugged.'),null,null,'Two displays')
  }
  if(/(?:what(?:s|’s| is| happens| was| do i see)|describe|tell me about|how long).*\b(movie|montage|film|video on the wall)\b/.test(t)&&!/lesson [1-4]|(?:who|why) made/.test(t)){
   if(/\b(film|movie)\b/.test(t)&&!/class|montage|project|wall/.test(t))return ask('The exhibition film follows KelloBot around the room. He introduces the four activities and the equipment used at Kelvin’s display. The projector plays a separate classroom montage.','film','Watch the film','Exhibition film');
   return ask('The ten-minute classroom montage shows Kelvin’s Digital Literacy materials and activities across four lessons. The laptop supplies the picture for the projector.',v.feed?'project':'repair68',v.feed?'Play montage':'Reconnect video','Classroom montage')
  }
  if(/\bwhy\b.*\b(?:include|add|put)\b.*\b(?:photos|photographs|display)\b/.test(t)&&!other)return ask('Kelvin included the photographs to show how his four lessons came together at the Individual Study Kit Display. The portfolio guidelines did not require the gallery.',null,null,'Individual Study Kit Display');

  const namedGame=[[/\bcyber\s*town\b/,'cybertown-design',1],[/\bhall\s*way\s*dash\b/,'hallway-design',2],[/\bcredit\s*detec(?:tive|tiv|ive)\b/,'credit-design',3],[/\bknock\s*knock\b/,'knock-design',4],[/\bclass\s*quest\b/,'passage-79',0]].filter(([re])=>re.test(t));
  if(namedGame.length===1&&/\b(why|how|what|explain|purpose|describe|about|role|used|develop|made|designed|built)\b/.test(t)&&!/\b(objectives?|results?|assess\w*|evaluat\w*|lesson plan|take me|launch|open the|monitor|fix|broken|blank|screen)\b/.test(t)){
   const [,ref,n]=namedGame[0],line=document.getElementById(ref)?.textContent?.trim();
   if(line){
    const text=line.split(/(?<=[.!?])\s+/).slice(0,3).join(' ');
    const g=gameById(n?['','cybertown','hallway-dash','credit-detective','knock-knock-game'][n]:'classquest-game');
    if(n){number=n;context=String(n)}else context='tv';
    named=context;lastSpot='';el('h2').textContent=g.title;
    post(text,gameBtn(g.id)+(isSafe(ref)?goto(ref,'Source'):''));
    talkReply('@'+text);return true
   }
  }
  const teach=topic68(t);
  if(/\b(?:chalk|chalkboard|board|draw|teach me|show me how|demonstrate|explain)\b/.test(t)&&teach!=null&&!/objective|lesson [1-4]|why did|material|pupils|grade 7/.test(t))return ask('Let’s work through '+topics68[teach].name.toLowerCase()+' at the board. You can add your own marks.','board68-'+teach,'Go to the board',topics68[teach].name);


  if(/^do you know me[?! .]*$/.test(t))return ask(field67.greeting());
  const urgent=/\b(fix|repair|connect|reconnect|turn (it )?on|help me|plug it|sort it)\b/.test(t);
  const tv=/\b(monitor|arcade|controller|tv)\b/.test(t);
  const wrong=/blank|off|broken|unplug|not (?:playing|working|showing)|no (?:picture|video|sound)|can.?t see|black|isn.?t|what.?s wrong|wrong with|why|fix/.test(t);
  if(/lights?|dark|dim|brightness/.test(t)&&(!m.lights||/\blights?\b/.test(t)))return ask(m.lights?'The ceiling lights are on.':'The ceiling lights are off.','bulb68',m.lights?'Turn lights off':'Turn lights on','Lights');
  if(/fans?\b|breeze/.test(t))return ask(m.fanSpeed?'The fans are on '+['off','low','medium','high'][m.fanSpeed]+'.':'The fans are off.','fan68',m.fanSpeed?'Turn fans off':'Turn fans on','Fans');
  if(/(?:seat|chair|aisle)/.test(t)&&/mov|push|pull|block|path|way|out/.test(t))return ask(v.seat?'One tablet chair is pulled into the aisle. I have to walk around it.':'The movable chair is tucked back in.', v.seat?'push69':'pull69',v.seat?'Push chair in':'Pull chair out');
  if(/\bdoor\b/.test(t)&&/opened?|shut|clos|where/.test(t))return ask('The door beside the chalkboard is '+(v.door?'open.':'closed.'),'doorControl',v.door?'Close door':'Open door','Door');
  if(!v.power&&/project|wall|picture|montage|power|cable|lead|screen|plug|blank|fix it/.test(t)&&!tv)return ask('The projector’s unplugged. Its power lead is right beside it.','projectorPower','Plug it in','Projector power');
  if(tv&&(wrong||urgent||!v.tv)||!v.tv&&!/project|slide/.test(t)&&/screen|fix it/.test(t)&&!(!v.feed&&lastThing68==='feed'))return ask(v.tv?'Kit Arcade is on. It uses the monitor beside Kelvin’s laptop.':'The arcade monitor is switched off. Its power is independent of the projector.',v.tv?'pad':'power68',v.tv?'Take a seat':'Switch on');
  if(!v.feed&&(/\b(?:plug|screen|projector|projection|projected|laptop|video cable|video lead|wire|no (?:picture|video)|blank|image on (?:the )?wall|what.?s wrong|why isn.?t it working)\b/.test(t)||urgent&&/\b(it|this|that|video|picture)\b/.test(t)))return ask('The laptop still has a picture, but its video lead is unplugged at the projector. I can reconnect it for you.','repair68','Watch KelloBot fix it','Kelvin’s projector');
  if(/projector|projection|video cable|(?:the|that) screen/.test(t)&&(urgent||wrong||/connected/.test(t)))return ask('The video cable is connected. The wall mirrors the laptop. '+(muted?'KelloBot’s voice is muted.':'You can open the montage to check playback.'),'project','Play montage','Kelvin’s projector');
  if(/(?:how.*(?:get|come)|where.*(?:get|come)|where are).*(power|outlet|wire|socket)|where.*(?:plug|cable)/.test(t))return ask('The outlets are under the two wall fans. The lead on the sunflower table runs around the box.',null,null,'Power outlets');
  if(urgent&&/fix it|fix this|turn it on/.test(t)&&!m.lights)return ask('The lights are off. Shall I switch them back on?','bulb68','Turn on lights');
  return false
 }

 function studio67(kind,option){
  const world=world67,keys=world.knobs,clean=new AbortController(),signal=clean.signal;
  let running=false,at=0,chapter=0,time=0,seq=[],prior='',stopMotion=false,restorePower=null;
  const cue=()=>siteSound.cue('tap',1,.48);
  const key=(id,txt,yes=false)=>'<button type="button" data-67="'+id+'" class="'+(yes?'v67-hot':'')+'">'+txt+'</button>';
  const back=kind==='machine67'?'':'<button class="v67-back" data-ke="more" type="button">‹ Explore</button>';
  layer.innerHTML=exit+back+'<div class="v67-shutter"></div><section class="v67-console"><div class="v67-line" aria-live="polite"></div><div class="v67-controls"></div><div class="v67-meter"><i></i></div></section>';
  const sub=el('.v67-line'),pad=el('.v67-controls'),bar=el('.v67-meter i'),shade=el('.v67-shutter');
  const status=(a,b='')=>{sub.innerHTML='<strong>'+esc(a)+'</strong> '+esc(b)};
  const controlsFor=s=>{pad.innerHTML=s;pad.scrollLeft=0};
  const swap=(v,t=0)=>{
   if(prior!==v&&kind!=='trip67'&&kind!=='life67'&&v!=='repair'&&!reducedMotion.matches)shade.animate([{opacity:.58},{opacity:0}],{duration:285,easing:'ease-out'});
   prior=v;world.select(v,t)
  };
  const override=()=>{restorePower??={power:keys.power,feed:keys.feed,tv:keys.tv,door:keys.door};world.permanent={...keys,...restorePower};world.set('power',true);world.set('feed',true);world.set('tv',true);world.set('door',1)};
  function end(){
   clean.abort();tick67=null;world.finish();
   if(restorePower)for(const k in restorePower)world.set(k,restorePower[k]);
   world.permanent=null;stageSilent67=false;room.redraw()
  }
  releaseExtra=end;
  const film=[
   ['walk68',3.9,'Follow KelloBot','He’s heading for the arcade.'],
   ['rise68',3.32,'Up and over','The chair gives him a step up.'],
   ['launch',2.48,'Kit Arcade','KelloBot jumps through the monitor.'],
   ['run',2.64,'Inside the game','Catch him crossing the arcade.'],
   ['bridge',1.48,'Across the desk','From the arcade to the laptop.'],
   ['lid',2.48,'On the laptop','One jump left to the projector.'],
   ['transmit68',2.27,'Through the lens','The projector picks up his signal.'],
   ['stuck',3.48,'Stuck in a slide','The edge of the projection has him trapped.'],
   ['break',1.67,'Back in the room','He’s made it through.'],
   ['return68',5.17,'Down the aisle','One last dash towards the door.'],
   ['doorway',2.49,'Through the door','Back to the portfolio?']
  ];
  const quiet=[
   ['play',8.1,'After hours','One more game before the visitors arrive.'],
   ['rehearse',7.61,'A practice run','He’s rehearsing the tour.'],
   ['doze',7.8,'Low battery','Just resting his eyes.'],
   ['portrait',6.35,'Photo break','A quick selfie before the doors open.'],
   ['draw',8.45,'Chalk portrait','He’s left his initials on the board.'],
   ['rescue72',7,'Loose page','Got it! I’ll put this back with the lesson plans.'],
   ['badge72',5.8,'Before the tour','How did I get chalk on my badge?'],
   ['caught',3.62,'Caught!','He’s been reading the whole time. Apparently.']
  ];
  function buttons(){
   const done=!running;
   controlsFor((done?key('repeat','Replay',true):key('hold',stopMotion?'Resume':'Pause',true)+key('skip','Next scene'))+(kind==='life67'?key('catch','Call his name'):kind==='trip67'&&done?key('leave','Return to site'):'')+key('room','Back to room'))
  }
  function play(list,which=0){
   seq=list;chapter=which;running=true;stopMotion=false;time=0;at=0;
   if(kind!=='machine67')override();
   buttons();scene(0)
  }
  function scene(p){
   const [id,d,a,b]=seq[chapter];
   if(!at){
    status(a,b);siteSound.cue(id==='launch'||id==='break'?'launch':'scroll',1,.35);
    if(id==='repair'){world.set('feed',false);stageSilent67=true}
   }
   if(id==='draw'&&at<.999&&p>=.999)history68('sketch');
   if(id==='portrait'&&at<.77&&p>=.77){shade.animate([{background:'white',opacity:.84},{opacity:0}],{duration:340});siteSound.cue('cards',1,.6)}
   if(id==='repair'&&p>=.873&&!keys.feed){world.set('feed',true);stageSilent67=false;cue()}
   at=Math.max(.00001,p);swap(id,p);
   bar.style.transform='scaleX('+((chapter+p)/seq.length)+')'
  }
  function next(){
   if(!running)return;
   if(chapter===seq.length-1){
    running=false;scene(1);
    if(kind==='machine67'){history68('repair');pending68='';world.set('feed',true);stageSilent67=false;checkpoint68(0,true);leaveMode();toast('The picture’s back.',2500);return}
    history68(kind==='life67'?'caught':'trip');field67.mark(kind==='life67'?'life1':'trip1');
    if(kind==='trip67')status('Back through the doorway','Stay in the room or follow him to the portfolio.');
    buttons();return
   }
   if(at<.999)scene(1);chapter++;time=0;at=0;scene(0)
  }
  tick67=(dt)=>{
   if(turning||document.hidden||exitPrompt.open)return;
   if(reel72)return reelTick72(dt);
   if((assist||play70)&&part>=0){kitTick70(dt);return}
   if(!running||stopMotion||turning||document.hidden||exitPrompt.open)return;
   const d=seq[chapter][1];
   time+=dt;scene(Math.min(1,time/d));if(time>=d)next()
  };
  tick67.live=()=>reel72?!reel72.paused&&reel72.step<12:assist||play70||running&&!stopMotion;
  const pieces=[
   ['Lay both mats','mat','Overlap the two mats in the corner to form an L.',['mat'],'kit'],
   ['Mount objectives','print','Hang the banner, objectives and game posters.',['print'],'build'],
   ['Place folders','files','Add the four lesson plans and handouts.',['files'],'kit'],
   ['Roll and Decide','one','Lesson 1 · Set out the picture board and both dice.',['one'],'kit'],
   ['Spin the Scam','two','Lesson 2 · Match the wheel to the four containers.',['two'],'kit'],
   ['Mystery Bag','three','Lesson 3 · Unpack the box and the artwork.',['three'],'kit'],
   ['True or False','four','Lesson 4 · Arrange the statements in rows.',['four'],'kit'],
   ['Set up tables','tables','Position the two desks beside the kit.',['tables'],'build'],
   ['Place the monitor','game','Put Kit Arcade beside the projector desk.',['game'],'tv'],
   ['Place projector','hardware','Put the projector and laptop on Kelvin’s desk.',['hardware','lid70'],'desk'],
   ['Connect cables','feed','The video and power cables are connected.',['leads','plug','park','video70','pc70','mt70'],'wire'],
   ['Switch on','on','Start the montage and the monitor.',['beam'],'light']
  ];
    const placed=Array.from(progress68),jobs68=['Roll out both mats','Raise the objective boards','Open the case and place the folders','Unpack the dice and picture board','Lift out the containers','Unpack the artwork and holder','Lay down the statements','Slide the desks along the floor','Lower the monitor into place','Position the projector and laptop','Run the leads and plug in the video cable','Switch on the projector and arcade'];
  let part=-1,amount=0,assist=false,drag68=null;
  const phases70=[
   ['Unroll the side mat','Line up the second mat','Unroll the back mat'],
   ['Lift the banner','Align objectives','Press the corners'],
   ['Bring the case','Lift both flaps','Fan out folders'],
   ['Collect Lesson 1','Unpack both dice','Lay out pictures'],
   ['Collect Lesson 2','Unpack the wheel','Line up containers'],
   ['Collect Lesson 3','Lift the lid','Set out the artwork'],
   ['Collect Lesson 4','Open the pack','Deal the cards'],
   ['Move the desks','Slide into place','Align both edges'],
   ['Lift the monitor','Centre the stand','Set it down'],
   ['Lift equipment','Lower projector','Open the laptop'],
   ['Route the power','Run video lead','Seat the plug'],
   ['Start Kit Arcade','Light the projector','Check both screens']
  ];
  let aim70=0,segment70=-1,play70=false;
  function boundaries70(i){return i===0?[.43,.57,1]:i>=2&&i<=6?[.44,.605,1]:i===10?[.41,.87,1]:[.33,.69,1]}
  function phasesAt70(){
   if(part<0)return;
   const node=el('.kit70-actions');if(!node)return;
   const i=boundaries70(part).findIndex(n=>amount<n-.00001);
   if(i===segment70)return;
   segment70=i;
   Array.from(node.children).forEach((b,j)=>{
    b.disabled=j!==i;b.classList.toggle('complete',i<0||j<i);b.setAttribute('aria-current',j===i?'step':'false');
    b.firstChild.textContent=i<0||j<i?'✓':String(j+1);
   });
   if(i>0)siteSound.cue('tap',1,.35)
  }
  function stroke70(){
   if(part<0||segment70<0||assist||play70)return;
   aim70=boundaries70(part)[segment70];play70=true;drag68=null;
   if(reducedMotion.matches){play70=false;scrub68(aim70)}
  }
  function kitTick70(dt){
   if(part<0)return;
   const target=assist?1:aim70;
   const next=Math.min(target,amount+dt/[4.8,2.4,3.24,3.27,3.21,3.24,3.21,3.13,2.52,3.04,3.54,2.36][part]);
   const old=segment70;if(next>=target)play70=false;scrub68(next);
   if(!play70&&!assist&&part>=0&&old!==segment70)el('.kit70-actions [aria-current="step"]')?.focus({preventScroll:true})
  }
  function preview68(i){
   part=i;amount=0;assist=play70=false;segment70=-1;
   status(pieces[i][0],'Tap each step or drag through the scene.');
   const actions='<div class="kit70-actions">'+phases70[i].map((name,j)=>key('work70','<i>'+(j+1)+'</i>'+name)).join('')+'</div>';
   controlsFor(actions+'<div class="kit70-bottom"><label class="b68-slide"><input aria-label="'+jobs68[i]+'" type="range" min="0" max="100" step="1" value="0"><b>0%</b></label>'+key('help68','KB assist')+key('cancel68','Cancel')+'</div>');
   const slider=el('.b68-slide input');
   slider.oninput=()=>{assist=play70=false;el('[data-67=help68]').disabled=false;scrub68(+slider.value/100)};
   scrub68(0);el('.kit70-actions button').focus({preventScroll:true})
  }

  function scrub68(p){
   if(part<0)return;
   amount=cl(p);const q=el('.b68-slide');if(!q)return;const pct=Math.round(100*amount);
   q.querySelector('input').value=pct;q.querySelector('b').textContent=pct+'%';
   q.style.setProperty('--done',pct+'%');
   phasesAt70();
   if(part===11){
    world.select(amount<.42?'tv':amount<.83?'light':'build');
    if((amount>.22)!==!!keys.tv)world.set('tv',amount>.22);
    if((amount>.56)!==!!keys.power)world.set('power',amount>.56)
   }
   else world.work(part,amount);
   if(amount>=1){
    placed.push(part);part=-1;play70=assist=false;drag68=null;world.resetWork();siteSound.cue('cards',1,.48);build()
   }
  }
  function cancel68(){world.resetWork();part=-1;drag68=null;play70=assist=false;build()}
  layer.addEventListener('pointerdown',e=>{
   if(part<0||e.target.closest('button,input,.v67-console')||drag68||assist||play70)return;
   drag68={x:e.clientX,y:e.clientY,a:amount,id:e.pointerId};layer.setPointerCapture(e.pointerId);assist=false
  },{signal});
  layer.addEventListener('pointermove',e=>{
   if(e.pointerId!==drag68?.id)return;
   if(assist)return;
   const delta=(e.clientX-drag68.x)+.65*(drag68.y-e.clientY);
   scrub68(drag68.a+delta/Math.min(415,layer.clientWidth*.42))
  },{signal});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])layer.addEventListener(name,()=>drag68=null,{signal});

  // A replay borrows the build animations. The visitor’s placed pieces stay untouched.
  let reel72=null;
  function reelFrame72(){
   const {step,p}=reel72;
   if(step<0){world.select('build');return}
   if(step<11)world.work(step,p);
   else{
    world.select(p<.31?'tv':p<.6?'light':'build');
    if(!!keys.tv!==(p>.18))world.set('tv',p>.18);
    if(!!keys.power!==(p>.47))world.set('power',p>.47);
    stageSilent67=p<=.47
   }
   bar.style.transform='scaleX('+((step+p)/12)+')'
  }
  function reelControls72(){
   const {step,paused}=reel72,done=step===12;
   status(done?'All set':step<0?'Before the exhibition':(step+1)+' / 12',done?'The display is ready for visitors.':step<0?'Kelvin starts with an empty corner.':pieces[step][0]);
   const current=pad.contains(document.activeElement)?document.activeElement.getAttribute('data-67'):null;
   controlsFor((done?key('show72','Watch again',true):(!reducedMotion.matches?key('pause72',paused?'Play':'Pause',true):'')+key('next72','Next step'))+key('return72','Back to my setup')+key('room','Back to room'))
   if(current)(pad.querySelector('[data-67="'+current+'"]')||pad.querySelector('button'))?.focus({preventScroll:true})
  }
  function reelStep72(step){
   world.resetWork();
   const paused=reducedMotion.matches||!!reel72?.paused;
   // A paused preview shows the completed step. Play continues with the next one.
   reel72={step,p:paused?1:0,paused};
   world.show(pieces.slice(0,step===11?12:Math.max(0,step)).flatMap(row=>row[3]));
   if(step<0){
    world.set('power',false);world.set('tv',false);stageSilent67=true;bar.style.transform='scaleX(0)'
   }
   if(step===12){world.set('power',true);world.set('tv',true);stageSilent67=false;world.select('build');bar.style.transform='scaleX(1)'}
   else reelFrame72();
   reelControls72()
  }
  function reelTick72(dt){
   if(reel72.paused||reel72.step===12)return;
   if(reducedMotion.matches){reel72.paused=true;reel72.p=1;reelFrame72();reelControls72();return}
   const time=reel72.step<0?1.65:reel72.step===11?4.8:reel72.step===0?4.8:2.67;
   reel72.p=Math.min(1,reel72.p+dt/time);
   if(reel72.p===1)reelStep72(reel72.step+1);else if(reel72.step>=0)reelFrame72()
  }
  function build(note=''){
   progress68=placed.slice();checkpoint68(0,true);
   const done=placed.length===pieces.length,ids=placed.flatMap(i=>pieces[i][3]);
   world.show(ids);
   world.set('tv',done);world.set('power',done);stageSilent67=!done;
   const last=placed.at(-1);
   swap(done?'build':last==null?'build':pieces[last][4]);bar.style.transform='scaleX('+placed.length/pieces.length+')';
   if(done)field67.mark('build1');
   const action=[ [0],[1,2],[3,4,5,6],[7],[8,9],[10],[11] ].find(row=>row.some(i=>!placed.includes(i)))||[];
   const options=action.filter(i=>!placed.includes(i));
   status(done?'Display ready':placed.length+' / 12',note||(done?'Both screens are on. The wall mirrors the laptop.':last==null?'Start with the side mat, then roll the other one along the back wall.':pieces[last][2]));
   controlsFor((done?key('room','Explore the room',true)+key('tour70','Inspect display')+key('check70','Check cables'):options.map(i=>key('set'+i,pieces[i][0],i===options[0])).join(''))+(placed.length?key('undo','Undo')+key('reset','Start over'):'')+key('show72','Watch the setup'))
  }
  function place(i){
   if(placed.includes(i))return;
   if(i===2&&!placed.includes(0))return build('Lay both mats before putting the folders down.');
   if((i===8||i===9)&&!placed.includes(7))return build('The equipment needs its tables first.');
   if(i===10&&placed.length!==10)return build('Set up both desks and their equipment before connecting the cables.');
   preview68(i)
  }
  function moveFurniture(k){
   const seat=k==='seat',v=!keys[k];
   if(seat&&v&&originEye.z>4.3&&originEye.z<5.17&&Math.abs(originEye.x+4.514)<.58){
    status('Chair','Take a step back so there’s room to pull it out.');
    controlsFor(key('room','Back to room',true));return
   }
   world.set(k,v);
   status(seat?'Chair':'Door',notice68(k,v));
   // Keep the same button focused when the visitor reverses the action.
   if(!pad.firstElementChild)controlsFor(key(k,'',true));
   pad.firstElementChild.textContent=seat?(v?'Push chair in':'Pull chair out'):(v?'Close door':'Open door')
  }
  function chalk(erase){
   swap('chalk');status(erase?'Duster':'Chalk',erase?'Drag over the marks you want to rub out.':'Draw on the board.');
   controlsFor((erase?key('clear','Clear board'):'')+key('done','Done',true));
   const paper=world.art(),g=paper.getContext('2d');world.coverBoard(true);
   paper.className='v67-boardpad';layer.append(paper);
   const tool=document.createElement('i');tool.className='boardTool72';tool.hidden=true;tool.setAttribute('aria-hidden','true');layer.append(tool);
   function locate(e){
    const r=layer.getBoundingClientRect();tool.hidden=false;tool.classList.toggle('rub72',erase);
    tool.style.left=(e.clientX-r.left)+'px';tool.style.top=(e.clientY-r.top)+'px'
   }
   paper.onpointerleave=()=>{tool.hidden=true};
   let last=null;
   function trace(e){
    const r=paper.getBoundingClientRect(),x=(e.clientX-r.left)*paper.width/r.width,y=(e.clientY-r.top)*paper.height/r.height;
    g.save();g.globalCompositeOperation=erase?'destination-out':'source-over';g.lineWidth=erase?56:7;g.strokeStyle=erase?'#fff':'rgba(246,249,230,.94)';g.lineCap='round';
    g.beginPath();g.moveTo(last?.x??x-.1,last?.y??y);g.lineTo(x,y);g.stroke();g.restore();last={x,y};world.chalk()
   }
   paper.onpointerdown=e=>{if(e.isPrimary===false)return;locate(e);last=null;paper.setPointerCapture(e.pointerId);trace(e)};
   paper.onpointermove=e=>{if(e.isPrimary===false)return;locate(e);if(paper.hasPointerCapture(e.pointerId))trace(e)};
   paper.onpointerup=paper.onpointercancel=paper.onlostpointercapture=e=>{
    if(e?.isPrimary===false)return;
    last=null;tool.hidden=e?.pointerType!=='mouse'||!paper.matches(':hover')
   };
   const off=()=>{
    signal.removeEventListener('abort',off);tool.remove();world.coverBoard(false);
    paper.onpointercancel=paper.onpointerleave=paper.onpointerdown=paper.onpointermove=paper.onpointerup=paper.onlostpointercapture=null;paper.remove()
   };
   signal.addEventListener('abort',off,{once:true})
  }
  const originEye=V.camera;
  layer.addEventListener('click',e=>{
   const b=e.target.closest('[data-67]');if(!b)return;
   const k=b.getAttribute('data-67');cue();
   if(k==='room')return leaveMode();
   if(k==='leave')return requestExit();
   if(k==='hold'){stopMotion=!stopMotion;b.textContent=stopMotion?'Resume':'Pause'}
   if(k==='repeat')play(kind==='life67'?quiet:film);
   if(k==='skip')next();
   if(k==='catch')play(quiet,quiet.length-1);
   if(k==='show72'){reel72=null;reelStep72(-1);return}
   if(k==='pause72'){reel72.paused=!reel72.paused;b.textContent=reel72.paused?'Play':'Pause';return}
   if(k==='next72'){reelStep72(reel72.step+1);return}
   if(k==='return72'){reel72=null;world.resetWork();build();return}
   if(k==='cancel68')cancel68();
   if(k==='work70')return stroke70();
   if(k==='help68'&&part>=0){play70=false;assist=true;b.disabled=true;if(reducedMotion.matches)scrub68(1)}
   if(k==='check70'){swap('wire');status('Video check','The blue lead links the laptop to the projector.')}
   if(k==='tour70'){swap('kit');status('Material check','All four lesson kits are on the mats.')}
   if(k==='undo'){placed.pop();build()}
   if(k==='reset'){
    if(!placed.length)return;
    status('Start over?','This removes the '+placed.length+' completed setup '+(placed.length===1?'step.':'steps.'));
    controlsFor(key('resume69','Keep building',true)+key('erase69','Clear setup'))
   }
   if(k==='resume69')build();
   if(k==='erase69'){placed.length=0;build()}
   if(k.startsWith('set'))place(+k.slice(3));
   if(k==='door'||k==='seat')moveFurniture(k);
   if(k==='clear'){const art=world.art();const drawing=art.getContext('2d').getImageData(0,0,art.width,art.height).data.some(x=>x);if(drawing)status('KelloBot',notice68('clear',1));world.clearNote()}
   if(k==='done'){
    const ink=world.art(),g=ink.getContext('2d'),nonempty=g.getImageData(0,0,ink.width,ink.height).data.some(v=>v);
    if(!nonempty){world.clearNote();field67.resetNote('sketch')}
    checkpoint68(0,true);leaveMode()
   }
  },{signal});
  if(kind==='trip67')play(film);
  if(kind==='life67'){
   const end=quiet.length-1,order=Math.floor(Math.random()*end);play([...quiet.slice(order,end),...quiet.slice(0,order),quiet[end]])
  }
  if(kind==='setup67'){override();build()}
  if(kind==='machine67'){
   field67.mark('power1');
   if(option==='repair68'&&!keys.feed)play([['repair',6.58,'KelloBot’s workshop','Checking the video plug…']]);
   else if(option==='chalk67'||option==='duster67')chalk(option==='duster67');
   else if(option==='door67'||option==='seat67'){
    swap(option==='seat67'?'chair':'exit');moveFurniture(option.slice(0,-2))
   }else leaveMode()
  }
 }

 function drawMenu(){
  layer.innerHTML='<section class="ke-box">'+exit+title('Individual Study Kit Display','Explore the exhibition')+btn('reset68','Room save','prev','b68-save')+'<div class="ke-menu">'+menu.map(([a,l,h])=>btn(a,'<span>'+l+'<small>'+h+'</small></span>',({board68:'chalk68',trip67:'pad',setup67:'bench',life67:'camera'})[a]||a)).join('')+'</div></section>'
 }
 
 const seed=k=>Number(k.match(/^(?:grab:|board|doc:.*?-)?([1-4])(?:$|:)/)?.[1]||0);
 function cleanup(){
  job++;releaseExtra?.();releaseExtra=null;clearTimeout(camDelay);chatGesture++;countdown=0;
  if(snapURL){URL.revokeObjectURL(snapURL);snapURL=''}
  if(!state)return;
  hushStudio();spoken='';V.stop();clearExample();V.tidy();V.stage(null);V.view();
  if(state==='photo'){V.release();if(portal)V.resume(portal);portal=null}
  if(state==='pad'){history68('arcade');V.setPad(false);displays.desk(false)}
  if(state==='camera'){V.hideActor(false);restoreFraming();framing=null}
  V.cinema(false);layer.classList.remove('ke-moving')
  if(saved!=null){room.project(saved);saved=null}
  state='';cue='';paused=waiting=false;series=[];layer.hidden=true;layer.replaceChildren();
  host.classList.remove('ke-active');delete layer.dataset.mode;room.redraw()
 }
 function leaveMode(){
  if(!state)return false;
  cleanup();canvas.focus({preventScroll:true});return true
 }
 function start(k,option=''){
  if(!room||!active||parked||player.open||entering||activity)return;
  if(!state){checkpoint68(0,true);lastActivity68=V.kit.action()}
  if(k!=='more'){pending68='';lastMoment68=0}
  if(k==='souvenir'){k='camera';option='Wave'}
  if(k==='ask'){
   pending68='';context=inspectView(selected)
  }else if(!state){
   context=selected||V.centre()||'room';
   const direct=seed(context)||+resolve(context);
   if(direct)number=direct;
   if(['friend','floor','room','threshold'].includes(context))context='banner';
   if(context==='entry')context='banner'
  }
  cleanup();endWalk();requested=null;hide();hushStudio();spoken='';V.stop();room.neutral();
  const id=k.match(/^match(\d+)/);if(id){photo=+id[1];k='photo'}
  state=k;layer.hidden=false;layer.dataset.mode=k;host.classList.add('ke-active');layer.focus({preventScroll:true});

  if(k==='machine67'&&option==='clock67'){
   // Give the clock the whole view. Describe its hands when the close button gains focus.
   layer.innerHTML=exit;
   const back=el('.ke-x');
   back.onfocus=()=>back.setAttribute('aria-description','It’s '+time72()+' in Guyana.');
   world67.select(option);releaseExtra=()=>world67.finish();
   back.focus({preventScroll:true});return
  }
  if(k==='drawer72'){
   layer.innerHTML=exit+'<section class="desk72" aria-label="In the desk drawer"></section>';
   let time=0,last=0;world67.select(k);siteSound.cue('cards',1,.48);
   releaseExtra=()=>{tickExtra68=null;V.project72(null);world67.finish()};
   if(!reducedMotion.matches)tickExtra68=dt=>{
    time+=dt;
    if(time-last>=.04){world67.select(k,time);last=time}
   };
   deskCards72(el('.desk72'),V.project72,speak68,leaveMode);return
  }
  if(k==='board68'){teachBoard68(option);return}
  if(k==='reset68'){resetMenu68();return}
  if(['trip67','setup67','machine67','life67'].includes(k)){studio67(k,option);return}
  if(k==='weather'){releaseExtra=weatherPanel65(layer,V,exit,notice68);return}
  if(k==='bench'||k==='papers'){silence();if(k==='papers'&&option)number=+option.slice(-1);
   releaseExtra=table65(layer,k,cl(number,1,4),exit,option);return}
  if(k==='pad')world67.set('tv',true);
  if(k==='film'||k==='shadow'){
   const before={...world67.knobs};
   world67.permanent=before;world67.set('power',true);
   if(k==='film')world67.set('tv',true);
   world67.set('feed',true);
   releaseExtra=()=>{world67.set('power',before.power);world67.set('feed',before.feed);world67.set('tv',before.tv);world67.permanent=null}
  }
  if(k==='more')drawMenu();
  else if(k==='photo'){portal=room.snapshot();compare()}
  else if(k==='ask')chat();
  else if(k==='route'){stepNo=0;journeyPage()}
  else if(k==='pad'){game=displays.index;latch='';V.stage({pos:[-2.48,3.23],action:'Wave'});travel('seat','Taking a seat')}
  else if(k==='camera'){framing=room.snapshot();auto=!!option;pose(option||'Wave')}
  else if(k==='film'||k==='shadow')cinematic(k)
 }
 function travel(k,label){
  waiting=true;layer.innerHTML=exit+'<div class="ke-toast">'+esc(label)+'…</div>';
  room.focus(k);if(waiting&&!V.walking)arrive(k)
 }
 function arrive(k){
  if(!state)return false;
  waiting=false;
  if(series.length)beginLine();
  else if(state==='camera')cameraControls();
  else if(state==='pad')controller();
  return true
 }
 function recoverImage(image,url){
  if(location.protocol==='file:'||!url.startsWith('assets/')||image.dataset.recovering)return;
  image.dataset.recovering='1';
  const retry=()=>{
   if(image.dataset.retry)return;
   image.dataset.retry='1';
   setTimeout(()=>{if(active&&image.isConnected)image.src=url+(url.includes('?')?'&':'?')+'retry=60';else delete image.dataset.retry},420)
  };
  image.addEventListener('error',retry);
  if(image.complete&&image.src&&!image.naturalWidth)retry()
 }
 function compare(){
  const item=gallery[photo-1];V.match(photo);let key=++job;
  layer.innerHTML=exit+'<div class="ke-frame"><img draggable="false" alt="'+esc(item.alt)+'"><i></i><em>Photograph</em><em>3D room</em></div><div class="ke-dock ke-compare">'+prev+'<div><label for="ke-wipe">'+(item.position+1)+' / '+album69.length+' &nbsp; '+esc(item.name)+'</label><input id="ke-wipe" aria-label="Original photograph coverage" type="range" min="0" max="100" value="100"></div>'+next+btn('enter','Walk here','walk','ke-hot')+'</div>';
  const range=el('input'),frame=el('.ke-frame'),img=el('img');
  const wipe=v=>{frame.style.setProperty('--cut',v+'%');range.value=v};
  function play(){
   if(job!==key)return;
   frame.classList.add('loaded');const at=now();
   function animate(){
    if(job!==key||frame.dataset.drag)return;
    const u=reducedMotion.matches?1:smooth((now()-at-.38)/1.05);wipe(100-u*50);
    if(u<1)requestAnimationFrame(animate)
   }animate()
  }
  img.onload=play;
  img.onerror=()=>{
   if(job===key&&(img.dataset.retry||location.protocol==='file:'))frame.textContent='Unable to load this photograph.'
  };
  recoverImage(img,item.url);img.src=item.url;
  frame.style.setProperty('--ratio',photo===3||photo===4?'.75':'1.3333333');
  range.oninput=()=>{frame.dataset.drag=1;wipe(range.value)};
  range.onpointerdown=()=>frame.dataset.drag=1;
  frame.onpointerdown=e=>{frame.setPointerCapture(e.pointerId);frame.dataset.drag=1;drag(e)};
  function drag(e){if(frame.hasPointerCapture(e.pointerId)){const rect=frame.getBoundingClientRect();wipe(Math.round(100*cl((e.clientX-rect.left)/rect.width)))}}
  frame.onpointermove=drag
 }
 function walkHere(){
  const f=el('.ke-frame');if(!f||f.dataset.leaving)return;
  f.dataset.drag=f.dataset.leaving=1;f.classList.add('ke-fade');
  const id=job;setTimeout(()=>{if(job===id){portal=null;leaveMode();toast('Drag to look around · Select an object to explore')}},reducedMotion.matches?0:400)
 }


 const why=['',
 'Kelvin wanted pupils to recognise safe and unsafe online behaviour in a picture and explain their judgement. The dice chose the picture, so a pupil could join the discussion even if reading a long question was difficult.',
 'The wheel decided which container to open. Each pupil had to read a message and explain how to recognise a threat or a safe choice.',
 'The Mystery Bag gave pupils a choice they might face in a real project. Drawing a card led to a discussion about ownership, permission and credit. Naming a photographer and getting permission to use a photo are two different decisions.',
 'A quick true or false choice let Kelvin hear the reasoning afterwards. Pupils explained a true statement or corrected a false one, so a lucky guess alone would not settle the question.'];
 const buildText=['','Kelvin paired two dice with a numbered picture board. The illustrations put the online action in view while the numbers connected each roll to one picture.',
 'Kelvin matched four ticket containers with the colours on the digital wheel. Each ticket carried a message that the pupil could examine for clues.',
 'Kelvin prepared short situations about using other people’s work. The cards in the orange box let pupils draw one example at a time.',
 'Kelvin put a single statement on each blue card and kept the teacher’s key separate. This made it easy to ask for a correction before checking the answer.'];
 const tasks=['','Add the dice and find that number on the picture board. What is the person doing, and what could happen next?','Spin the wheel and draw a ticket from the matching container. Read the message and decide if it’s cyberbullying, phishing, a scam or a safe choice.','Look at the photo of Kaieteur Falls. Aaliyah already has permission to use it. What should she do to give the photographer credit?','Turn over a blue card and read the statement. If it is true, explain why. If it is false, correct the statement.'];
 const stages=['Purpose','Construction','In class','Pupil response','Evaluation','At CPCE'];
 const row=id=>study.rows.filter(r=>r[0]===id);
 const isSafe=id=>!!document.getElementById(id);
 function journeyPage(){
  const n=number,i=stepNo,ex=exhibits[n-1],ref='reflection-'+n+'-2';
  const evidence=row('evaluation-'+n)[0]?.[4]||'';
  const blocks=[why[n],buildText[n],row(ref)[0]?.[4]||tasks[n],row(ref)[n===3?2:0]?.[4],evidence,'At the Individual Study Kit Display, Kelvin arranged the materials for all four lessons along two walls. The '+['','picture board and dice','four containers and wheel','orange Mystery Bag box','blue True or False cards'][n]+' can be explored here in the room.'];
  if(i===3)blocks[3]=[null,'After teams answered together, Kelvin could hear the group’s choice. He still needed to find out who could explain it. From the next lesson he directed more follow-up questions to individual pupils.', 'Pupils were asked to identify a warning sign and give a safe response. Kelvin could follow up on the particular clue a pupil had noticed in the ticket.',row(ref)[2]?.[4]||blocks[3],'A pupil who disagreed with a statement had to say what would make it correct. Kelvin used the explanation to check how pupils understood an online right or responsibility.'][n];
  const file=n===2?pageURL('slides-2',5):pageURL(ex[3]);
  const image=V.pageImage(i===5?gallery[1].url:file);
  image.alt=i===5?gallery[1].alt:ex[1];image.draggable=false;
  const nav=btn('prev','','prev','','Previous stage')+btn('next',i===5?'Visit the material':'Next','next','ke-hot');
  const link=i===0?docBtn('plan-'+n,1,'Lesson plan'):i===1?docBtn(ex[3],1,'Open materials'):i===5?btn('photo','Compare photo','photo'):goto(i===4?'evaluation-'+n:ref,i===4?'Chapter 5':'Chapter 4');
  layer.innerHTML='<section class="ke-box ke-path">'+exit+title('Material journeys',ex[1])+'<div class="ke-list">'+[1,2,3,4].map(j=>btn('lesson'+j,'Lesson '+j,'',n===j?'ke-hot':'')).join('')+'</div><div class="ke-steps">'+stages.map((name,j)=>btn('stage'+j,'<b>0'+(j+1)+'</b>'+name,'',j===i?'ke-on':'')).join('')+'</div><div class="ke-story"><div>'+tag(['Design question','Chapter 3','Chapter 4 · Kelvin’s reflection','Classroom discussion','Chapter 5 · Kelvin’s evaluation','Individual Study Kit Display'][i])+'<p>'+esc(blocks[i])+'</p></div></div><div class="ke-list ke-end"><div class="ke-list ke-references">'+link+(i===1?goto('printed-materials','Chapter 3'):'')+(i===2?gameBtn(ex[2],'Try it'):'')+'</div><div class="ke-list">'+nav+'</div></div></section>';
  const navBar=el('.ke-steps'),active=el('.ke-on');
  navBar.scrollLeft=Math.max(0,active.offsetLeft+(active.offsetWidth-navBar.clientWidth)/2);
  el('.ke-story').prepend(image);recoverImage(image,i===5?gallery[1].url:file);
  el('.ke-story').tabIndex=0;
  for(const item of layer.querySelectorAll('[data-ke^=lesson],[data-ke^=stage]'))item.setAttribute('aria-pressed',item.matches('.ke-hot,.ke-on'));
  el('[data-ke=prev]').disabled=!i;
 }
 const answerKeys={"vAskwhy1": true, "vAskwhy2": true, "vAskwhy3": true, "vAskwhy4": true, "vAskhow1": true, "vAskhow2": true, "vAskhow3": true, "vAskhow4": true, "vAskplay1": true, "vAskplay2": true, "vAskplay3": true, "vAskplay4": true, "vAskgoals1": true, "vAskgoals2": true, "vAskgoals3": true, "vAskgoals4": true, "vAskscreen": true, "vAsktv": true, "vAsklaptop": true, "vAskfan": true, "vAskchandradat": true, "vAskbanner": true};
 const objects={
  screen:['Projector & montage','The projector played a ten-minute montage of the four lessons. It let visitors see what happened in class alongside the physical materials that Kelvin brought to CPCE.'],
  tv:['Kit Arcade','At this monitor, visitors could try six games and activities. The projector showed the class montage at the same time. Pick up the controller to browse the arcade.'],
  laptop:['Projector desk','The laptop and projector brought the lessons into the display through the classroom montage. The separate monitor was for Kit Arcade.'],
  fan:['Wall fan','This fan sits above the display. Switch it off to hear the change and look at the loose papers on the mat.'],
  chandradat:['Chandradat’s display','Chandradat Narine set up his materials beside the louvres. The two adjoining walls near the monitor hold Kelvin’s four lessons.'],
  banner:['Study display','Kelvin investigated how interactive materials could help Grade 7A at Skeldon High School understand digital citizenship and make safer choices online. He brought the materials to the Individual Study Kit Display at Cyril Potter College of Education.']
 };
 const rel=[[/\broll\b|dice|picture board|cyber ?town/,1],[/scam|ticket|wheel|hallway|containers?/,2],[/mystery|orange box|bag|plagiar|credit|kaieteur|permission/,3],[/true|false|blue card|knock|password/,4]];
 function distWord(a,b){
  if(a===b)return 0;if(Math.abs(a.length-b.length)>2)return 4;
  let p=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){const v=[i];for(let j=1;j<=b.length;j++)v.push(Math.min(p[j]+1,v[j-1]+1,p[j-1]+(a[i-1]!==b[j-1])));p=v}return p[b.length]
 }
 const words='projector montage monitor arcade controller mystery tickets wheel objective objectives lesson dice picture password credit evaluation materials photo camera explain students'.split(' ');
 const clean=text=>text.toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).map(a=>a.length>=5&&a.length<14?(words.find(b=>distWord(a,b)<=(a.length>7?2:1))||a):a).join(' ').trim();
 function resolve(t){
  const l=t.match(/\b(?:lesson|activity|board)\s*(one|two|three|four|[1-4])\b/);
  if(l)return String(+l[1]||['','one','two','three','four'].indexOf(l[1]));
  for(const [re,j] of rel)if(re.test(t))return String(j);
  if(/montage|projector|projection/.test(t))return 'screen';
  if(/monitor|arcade|controller|gamepad|\bpad\b|\btv\b/.test(t))return 'tv';
  if(/chandradat|chandradath|narine/.test(t))return 'chandradat';
  if(/\bfan\b/.test(t))return 'fan';
  if(/purpose of (the |his )?(study|research)|the banner|cpce/.test(t))return 'banner';
  if(/laptop/.test(t))return 'laptop';
  return ''
 }
 // A physical object can belong to a lesson or to one of three different
 // display tables. Keep that identity separate from the last chat topic.
 const notes=kb.roomNotes;
 let looking=[],focusItem='',named='',lastSpot='',pin='';
 const station=id=>/^sun/.test(id)?'sun':/^(?:desk|deskLaptop|laptop|leads|projector)$/.test(id)?'desk':/^(?:arcadeTable|tv|arcadeLaptop|pad|arcadeChair)$/.test(id)?'arcadeTable':'';
 const deskOf=id=>/^(?:sunBoard|sunImage|sunFan)$/.test(id)?'':station(id);
 const nFor=id=>seed(id)||+id.match(/^(?:sheet|plan|board)([1-4])$/)?.[1]||({mysteryBox:3,boxes:2,dice:1,truth:4})[id]||0;
 const seen=id=>looking.some(p=>p.id===id);
 function deskInView(side=''){
  const ranks=new Map();
  for(const {id,distance,dx,dy} of looking){
   const table=deskOf(id);
   if(!table||side==='left'&&dx>=0||side==='right'&&dx<=0)continue;
   const w=(1.4-Math.abs(dx)*.7-Math.abs(dy)*.33)/Math.max(.45,distance);
   ranks.set(table,(ranks.get(table)||0)+w)
  }
  const top=[...ranks].sort((a,b)=>b[1]-a[1]);
  if(top.length>1&&top[1][1]>.8*top[0][1]&&!side)return '';
  return top[0]?.[0]||''
 }
 function inspectView(place){
  looking=V.sight();pin='';lastSpot='';
  const mid=looking.find(v=>!v.dx&&!v.dy);
  const desk=deskInView();
  const close=desk&&looking.filter(p=>deskOf(p.id)===desk&&p.distance<2.1);
  // A gap between chairs or the board on the far wall can be at the
  // centre, while the closest table takes up the entire lower frame.
  let best=mid?.id||'';
  if(!Object.hasOwn(clues72,best)&&close.length>=2&&(!mid||mid.distance>2.35||deskOf(mid.id)===desk&&mid.dy===0&&mid.id===desk))best=desk;
  if(!best&&desk&&close.length)best=desk;
  if(!best&&looking.length>1){
   const p=looking.find(p=>Math.abs(p.dx)<.4&&Math.abs(p.dy)<.5&&p.distance<2);
   if(p)best=p.id
  }
  const pinned=place&&/^(?:[1-4]|fan|board[1-4]|laptop|screen|tv|banner|chandradat)$/.test(place)&&room.at(place);
  focusItem=pinned?place:best||'room';named=focusItem;
  return focusItem
 }
 function spot(key,voice=true){
  const lesson=nFor(key);
  named=key;lastSpot=key;lastIntent='';
  if(lesson)number=lesson;
  if(Object.hasOwn(clues72,key)){
   const [title,line,a,label]=clues72[key]();el('h2').textContent=title;
   post(line,btn(a,label,'play'));if(voice)talkReply('@'+line);return
  }
  const v=V.kit.knobs;
  if((key==='sunImage'||key==='sunProjector')&&!v.aux){
   const line='Chandradat’s projector is off. Its power lead is on the sunflower table.';
   el('h2').textContent='Chandradat’s projector';post(line,btn('secondLead','Reconnect projector','play'));if(voice)talkReply('@'+line);return
  }
  if((key==='projector'||key==='screen')&&(!v.power||!v.feed)){
   const line=v.power?'The projector’s on, but the video cable is unplugged at the projector.':'The projector’s off. Its power lead is unplugged.';
   el('h2').textContent='Kelvin’s projector';post(line,v.power?btn('repair68','Reconnect video','play'):btn('projectorPower','Plug it in','play'));if(voice)talkReply('@'+line);return
  }
  if(notes[key]?.[0]){
   context=lesson?String(lesson):key;
   const [name,details]=notes[key];
   el('h2').textContent=name;
   let line=details,links='';
   if(!voice&&key==='sun')line='You’re beside the sunflower table. Tap an item or ask me about it.';
   if(!voice&&key==='room')line='Tap an object in the room or ask about what you see.';
   if(lesson)links=btn('demo','Show me','play')+docBtn('plan-'+lesson,1,'Lesson plan');
   if(['pad','arcadeChair','arcadeTable'].includes(key))links=btn('pad','Take a seat','pad');
   if(key==='projector'||key==='desk'||key==='deskLaptop')links=btn('project','Play montage','play');
   post(line,links);if(voice)talkReply('@'+line);
   return
  }
  if(/^poster[0-4]$/.test(key)){
   const i=+key.at(-1),id=['cybertown','colour-wheel','hallway-dash','credit-detective','knock-knock-game'][i];
   const game=gameById(id);context=String(number=[1,2,2,3,4][i]);
   el('h2').textContent=game.title;
   const line='This is the poster for '+game.title+' in Lesson '+number+'. '+game.desc;
   post(line,gameBtn(id));if(voice)talkReply('@'+line);return
  }
  if(/^(?:plan|sheet|board)[1-4]$/.test(key)){
   const both=key.startsWith('board'),plan=key.startsWith('plan');
   context=String(lesson);
   const name=both?'objectives':plan?'lesson plan':lesson===4?'review sheet':'student handout';
   const line='These are the objectives for Lesson '+lesson+' on '+study.plans[lesson].topic+'.';
   const message=both?line:'That’s the '+name+' for Lesson '+lesson+' on '+study.plans[lesson].topic+'.';
   el('h2').textContent='Lesson '+lesson+' · '+name;
   post(message,docBtn(plan||both?'plan-'+lesson:lesson===4?'review-4':'handout-'+lesson,1,plan||both?'Open lesson plan':'Open sheet'));
   if(voice)talkReply('@'+message);return
  }
  context=lesson?String(lesson):objects[key]?key:'';
  if(!context)return spot('unclear',voice);
  respond('',voice)
 }
 function questionAboutView(raw){
  const t=raw.toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
   .replace(/\b(?:tabel|tble|tabels|talbe|tabl|tablle)\b/g,'table').replace(/\b(?:projetor|projecor|projektor)\b/g,'projector')
   .replace(/\b(?:felow|yelllow)\b/g,'yellow').replace(/\b(?:chandra(?:dat|dath)?|narine)(?:s)?\b/g,'chandradat');
  const local=/\b(?:this|these|that|those|in front|looking at|here|beside me|next to me|see|near me)\b/.test(t);
  const sun=/\b(?:sun ?flowers?|chandradat|spreadsheet[s]?|floral|yellow table|cloth|other teachers?)\b/.test(t);
  const arcade=/\b(?:arcade|game monitor|gaming|games table|tv|game table|controller|monitor)\b/.test(t);
  const kelvin=/\b(?:kelvins?|montage|classroom film|digital citizenship)\b/.test(t);
  const parent=station(named),near=deskInView(t.match(/\b(left|right)\b/)?.[1]);
  const current=parent||station(pin)||near||station(focusItem);
  const theirs=sun||!kelvin&&!arcade&&current==='sun'&&!/wooden|projector desk/.test(t);
  const table=/\b(?:tables?|desks?|tablecloth)\b/.test(t);
  if(/\b(?:table of contents|timetable|data table|table of specification|times table|multiplication table)\b/.test(t))return '';
  if(/\b(?:objectives?|evaluation|specific|assessed|benefits?|outcomes?|feedback|marks?|findings|results?|purpose of (?:the |his )?(?:study|research))\b/.test(t)&&!sun)return '';
  if(/\b(?:start|play|watch|launch|open|sit at|use)\b.*\b(?:kit arcade|controller|monitor|montage|projector video|guided film|exhibition film)\b/.test(t)&&!/^(?:what|why|how|where|which)/.test(t))return '';
  if(/\b(?:what (?:is|s|are)|whats|tell me|explain|describe|identify|which|who|whose|why|what am i|what do you|what can you|what does|is this|is that|how|what about|what are|where)\b/.test(t)||local||t.split(' ').length<6){
   if(/^(?:who|what) (?:is|s) (?:this|that|the) (?:little )?(?:robot|bot|guy|person|character)$/.test(t))return 'friend';
   if(/\b(?:chalk ?board|blackboard|notice ?board)\b/.test(t))return 'chalk';
   if(/\b(?:doors?|entrance|doorway|hall|corridor)\b/.test(t)&&!/knock|game/.test(t))return 'door';
   if(/\b(?:ceiling lights?|light fixtures?)\b/.test(t))return 'lights';
   if(/\b(?:vents?|ventilation|holes in the wall)\b/.test(t))return 'vents';
   if(/\b(?:windows?|louvres?|louvers?|jalousies)\b/.test(t)&&!/spreadsheet window|microsoft|computer/.test(t))return 'window';
   if(/\b(?:chairs?|seats?)\b/.test(t)&&!table)return arcade||named==='arcadeChair'?'arcadeChair':'chair';
   if(/\b(?:folders?|files?|handouts?|papers?)\b/.test(t)&&theirs&&!/\b(?:lesson [1-4]|kelvin)\b/.test(t))return 'sunFiles';
   if(/\b(?:trays?|colou?red (?:strips|materials)|black box|black container)\b/.test(t)&&theirs)return 'sunTray';
   if(/\b(?:cardboard|brown box|projector stand|box under|box below)\b/.test(t))return 'sunStand';
   if(/\b(?:orange (?:box|bag)|mystery (?:box|bag))\b/.test(t)&&local)return 'mysteryBox';
   if(/\bbox\b/.test(t)&&theirs&&!/mystery|orange/.test(t))return 'sunStand';
   if(/\b(?:colou?red containers?|ticket containers?|pots?)\b/.test(t))return 'boxes';
   if(/\b(?:wires?|cables?|cords?)\b/.test(t))return theirs?'sunWires':'leads';
   if(/\b(?:speakers?)\b/.test(t))return theirs?'sunSpeakers':'speaker';
   if(/\bmouse\b/.test(t)&&(theirs||seen('sunMouse')))return 'sunMouse';
   if(/\b(?:mats?|rug|carpet)\b/.test(t))return 'mat';
   if(/\b(?:remote|phone)\b/.test(t)&&local&&!/password|number|message|shared|code/.test(t))return t.includes('remote')?'remote':'phone';
   if(/\bfan\b/.test(t)&&seen('sunFan')&&!seen('fan'))return 'sunFan';
   if(/\b(?:owner|owns?|whose|belongs? to|who (?:made|set|put|brought|does|is|displayed)|who s)\b/.test(t)&&(table||/\b(?:this|that|display|it|these|his|they)\b/.test(t))&&!/who is (kelvin|kellobot)|(?:story|credit|copyright|permission)/.test(t)){
    if(named==='friend'&&!table)return 'friend';
    if(theirs)return 'sunOwner';
    if(arcade||kelvin||parent||nFor(named))return 'kelvin'
   }
   if(table){
    const side=/\b(?:left|right)\b/.test(t);
    const d=sun?'sun':arcade?'arcadeTable':kelvin||/wooden|projector desk/.test(t)?'desk':side?near:station(pin)||near||(looking.some(p=>deskOf(p.id))?'':parent);
    if(d==='sun'&&/\b(?:on (?:it|the|this|that|your|his)|hold|contains?|items|materials)\b/.test(t))return 'sunItems';
    return d||'tables'
   }
   if(/\b(?:projectors?|projection|projected|projecting|white device)\b/.test(t)){
    if(theirs&&!/montage/.test(t))return /projected|projection|projecting|shows?|shown|playing/.test(t)?'sunImage':'sunProjector';
    if(!sun&&/projected|projection|show|playing|shown|montage/.test(t))return 'screen';
    return 'projector'
   }
   if(/\blaptops?\b/.test(t))return theirs?'sunLaptop':arcade||current==='arcadeTable'?'arcadeLaptop':'deskLaptop';
   if(/\bcontroller\b/.test(t)&&local)return 'pad';
   if(sun)return /spreadsheet|board|poster|display|chandradat/.test(t)?'sunBoard':'sun';
   if(/\b(?:what.?s|what is|what was|what are|whats)\b.*\bon (?:it|top of it)\b/.test(t)&&theirs)return named==='sunStand'?'sunProjector':'sunItems';
   if(/\b(?:what am i (?:looking|pointing) at|what (?:can|do) (?:you|i) see|what(?:s| is) (?:in front of|near|beside) me|where am i)\b/.test(t))return focusItem==='room'?'unclear':focusItem;
   if(/^(?:so |and )?(?:what(?:s| is| are| about)|tell me about|explain|identify|describe|what exactly is) (?:this|that|these|those)(?: (?:one|thing|object|stuff|here|there|right|in front of me|item|for|used for|exactly|called|display|material))*$/.test(t))return (lastSpot||focusItem)==='room'?'unclear':lastSpot||focusItem;
   if(notes[named]?.[0]&&/^(?:what(?:s| is| was) (?:it|its purpose|it for|it used for)|what does it do|tell me more|what about it|what are they for|why is it here|who does it belong to)$/.test(t))return named;
   if(local&&/^(?:what(?:s| is| are)|describe|identify|tell me about) (?:this|that|these|those) /.test(t)
     &&!resolve(clean(t))&&!/\b(?:study|research|lesson|activity|display|game|material|sheet|poster|card|plan|handout|photo|book|exercise|board|kit|exhibition|school)\b/.test(t))return 'unclear';
  }
  return ''
 }


 // A tap in the exposed room selects the actual frontmost object. No walking,
 // activation or selection through the chat, a dialog or the projected media.
 on(layer,'click',e=>{
  if(state!=='ask'||e.target!==layer||exitPrompt.open||turning)return;
  const b=layer.getBoundingClientRect(),x=e.clientX-b.x,y=e.clientY-b.y;
  const item=V.see(2*x/b.width-1,1-2*y/b.height);
  if(!item){pin='';focusItem='room';spot('unclear');return}
  const dot=document.createElement('span');
  dot.setAttribute('aria-hidden','true');
  dot.style.cssText='position:absolute;pointer-events:none;border:2px solid #9ffff5;border-radius:50%;width:19px;height:19px;background:#66fff650;box-shadow:0 0 8px #002338;left:'+(x-10)+'px;top:'+(y-10)+'px';
  layer.append(dot);
  if(!reducedMotion.matches)dot.animate?.([{transform:'scale(.58)'},{transform:'scale(1.27)',opacity:0}],{duration:580,fill:'forwards'});
  setTimeout(()=>dot.remove(),590);
  focusItem=pin=item.id;spot(item.id)
 });
 function chat(){
  lastIntent=lastQuestion='';
  if(!muted&&kb.volume()&&!navigator.connection?.saveData){
   loadSound('vAsk').then(()=>{if(state==='ask')loadSound('vAskgoals').catch(()=>{})}).catch(()=>{})
  }

  layer.innerHTML='<section class="ke-chat">'+exit+title('KelloBot · In the room','')+'<div class="ke-log" aria-live="polite"></div><form><input autocomplete="off" type="text" aria-label="Question for KelloBot" placeholder="Ask about what you see…" maxlength="350" required>'+btn('send','','send','ke-hot','Send question')+'</form></section>';
  el('form').onsubmit=e=>{e.preventDefault();ask()};
  el('input').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();ask()}};
  V.stage({...V.approach72?.(context),action:'Think'});spot(context,false);if(!touch)el('input').focus({preventScroll:true})
 }
 function post(text,links='',mine=false){
  const log=el('.ke-log');log.insertAdjacentHTML('beforeend','<div class="'+(mine?'ke-mine':'ke-bubble')+'">'+esc(text)+(links?'<div class="ke-list">'+links+'</div>':'')+'</div>');log.lastElementChild.dataset.context=context;log.scrollTop=mine?log.scrollHeight:Math.min(log.scrollHeight-log.clientHeight,log.lastElementChild.offsetTop-log.offsetTop)
 }
 function requestedCard(t){
  const hit=t.match(/\b(card|statement|picture|ticket|message|photo)s?\s*(?:(?:number|no)\s*)?(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen)\b/);
  if(!hit||!hasCards()||hit[1]==='photo')return false;
  const n=/true (or )?false|blue card|statement/.test(t)?4:/mystery|orange (box|bag)/.test(t)?3:
   /picture|roll and decide/.test(t)?1:/ticket|message|spin the scam/.test(t)?2:
   /\blesson\s*(?:[1-4]|one|two|three|four)\b/.test(t)?seed(resolve(t)):seed(context);
  if(!n)return false;
  const shown=Number(hit[2])||'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen'.split(' ').indexOf(hit[2]);
  const j=shown-1,set=window.cardSets[kinds[n]],item=set.cards[j];
  context=String(n);number=n;el('h2').textContent=exhibits[n-1][1];lastIntent='';
  if(!item){
   const hint='This activity has '+set.cards.length+' '+['','pictures','tickets','cards','statements'][n]+'. Choose a number from 1 to '+set.cards.length+'.';
   post(hint);speak('@'+hint);return true
  }
  if(/^(?:show me|turn over|pick up|open|try)\b/.test(t)){
   const e=exampleFor(n,j);leaveMode();pick(String(n),e.slot,j);return true
  }
  const text=item.prompt+' '+(item.response.startsWith(item.answer+'.')?'':item.answer+'. ')+item.response;
  const link=btn('demo','Show me','play')+docBtn(exhibits[n-1][3],1,'Materials');
  post(text,link);
  el('.ke-log').lastElementChild.dataset.card=String(j);
  const id=kinds[n]+'-'+shown;
  talkReply('@'+text,canQueue()?ctx=>readPair(ctx,id):null);
  return true
 }
 async function readPair(ctx,id){
  const clips=await Promise.all([recording(id,ctx),recording(id+'-explain',ctx)]);
  const rate=ctx.sampleRate,gap=Math.round(.074*rate);
  const data=clips.map(v=>v.buf.getChannelData(0).subarray(Math.floor(v.offset*rate),Math.ceil((v.offset+v.duration)*rate)));
  const out=ctx.createBuffer(1,data[0].length+gap+data[1].length,rate);
  out.copyToChannel(data[0],0);out.copyToChannel(data[1],0,data[0].length+gap);
  return out
 }
 async function talkReply(id,prepare=null,fallback=''){
  const hash=++chatGesture;
  const inspectCable=id.includes('unplugged at the projector');
  const focus=inspectCable?{pos:[-1.965,3.35],speed:1.06,face:[-.9,3.026]}:V.approach72?.(named);
  V.stage(focus?{...focus,action:'Scan'}:{action:'Think'});
  await speak(id,0,prepare);
  if(state!=='ask'||hash!==chatGesture||spoken!==id)return;
  if(!source&&fallback&&!muted&&!document.hidden&&kb.volume()){
   return talkReply('@'+fallback)
  }
  const done=()=>{if(state==='ask'&&hash===chatGesture)V.stage(focus?{action:'Listen',face:focus.face}:{action:'Listen'})};
  if(!source)return done();
  V.stage(focus?{action:'Point',face:focus.face}:{action:'Talk'});
  source.addEventListener('ended',done,{once:true})
 }

 function ask(){
  const input=el('input'),value=input.value.trim();if(!value)return;input.value='';lastQuestion=value;post(value,'',true);

  const f=kb.portfolioAnswer69(value);
  const short69=value.toLowerCase().replace(/[!?.,]+$/,'').trim();
  const cont69=/^(?:and |what about |how about |now |and what about )?(?:lesson )?(one|two|three|four|[1-4])$/.test(short69);
  if(!cont69)lastIntent='';
  if(f){
   context=f.n?String(f.n):'banner';named=context;lastSpot='';if(f.n)number=f.n;
   el('h2').textContent=f.title;
   post(f.text,(f.media?gameBtn(f.media):'')+(isSafe(f.ref)?goto(f.ref,'Source'):''));
   if(f.n)lastIntent='games69';
   talkReply('@'+f.text);return
  }
  if(cont69&&lastIntent==='games69'){
   const g=kb.portfolioAnswer69('Which activities were used in lesson '+short69.split(' ').at(-1));
   if(g){number=g.n;context=named=String(number);lastSpot='';el('h2').textContent=g.title;post(g.text,gameBtn(g.media)+goto(g.ref,'Source'));talkReply('@'+g.text);return}
  }
  if(understand68(value))return;
  const answer67=field67.reply(value)||(/\b(?:wire|cable|outlet|socket|plug)s?\b/i.test(value)?'Both power runs start below the wall fans. The lead on the sunflower table goes around the side of the projector stand.':'');
  if(answer67){el('h2').textContent=/wire|plug|cable|outlet|socket/i.test(value)?'Equipment':'My visits';post(answer67);talkReply('@'+answer67);return}
  const social=kb.personalReply(value);
  if(social){el('h2').textContent='KelloBot';const reply=notes[social][1];post(reply);talkReply('@'+reply);return}
  let t=clean(value);
  const prior=lastIntent;
  if(/objective|aim|goals?/.test(t))lastIntent='objective';
  else if(/evaluat|evidence|assess|result|learned/.test(t))lastIntent='evaluation';
  else if(/made|make|built|construct|creat|prepar/.test(t))lastIntent='made';
  else if(/\b(?:how|play|demo|try)\b/.test(t))lastIntent='play';
  else lastIntent='';
  const another=t.match(/^(?:and |what about |how about |now |and what about )?(?:lesson )?(one|two|three|four|[1-4])$/);
  if(another&&prior){lastIntent=prior;t='lesson '+another[1]+' '+prior}
  const request=t.replace(/^(?:(?:hey )?(?:kello ?bot|kb) |please |(?:can|could|will|would) (?:you|we|i) |let s |let me |i (?:want|would like) to )+/,'');
  if(/^(?:(?:take|snap|shoot|capture|get|make)\b.{0,40}\b(?:photo|picture|selfie|pic|photograph)s?\b|(?:open|use|launch|start) (?:the |your )?(?:souvenir )?camera\b|(?:photobomb|pose|selfie)(?:$| (?:please|with|for|me|now)\b))/.test(request)&&!/\bpicture board\b/.test(t))
   return start('camera',/bomb/.test(t)?'Bomb':'Wave');
  if(requestedCard(request))return;
  const here=another&&prior?'':questionAboutView(value);
  if(here)return spot(here);
  const requestedTopic=resolve(t);
  if(requestedTopic){context=requestedTopic;lastSpot='';named=context}
  else if(notes[context]?.[0]&&/^(?:how|what|why|is|are|who|where|can|will|was|when|does|tell)\b/.test(t)&&!nFor(context)){
   if(/\b(?:purpose of|study|research|grade 7a)\b/.test(t)){context='banner'}
   else return spot('unclear')
  }
  if(seed(context)&&/^(?:demonstrate|show me how|try|show me this|show me that)\b/.test(request)){
   number=seed(context);return action('demo')
  }
  if(/^(?:start|pick up|play|open|sit at|use)\b.*\b(?:controller|monitor|kit arcade)\b/.test(request))return start('pad');
  if(/^(?:play|watch|start|show)\b.*\b(?:montage|projector video)\b/.test(request))return action('project');
  if(/^(?:start|watch|play)\b.*\b(?:exhibition film|guided film|short film)\b/.test(request))return start('film');
  respond(t,true)
 }
 function respond(t,talk){
  const n=seed(context),obj=objects[context]||notes.unclear,name=n?exhibits[n-1][1]:obj[0];
  if(n)number=n;
  el('h2').textContent=name;
  let text=n?why[n]:obj[1],links='',ref=n?'reflection-'+n+'-2':'';
  if(n)links=btn('demo','Show me','play')+btn('route','Journey','route')+docBtn('plan-'+n,1,'Plan');
  else if(context==='tv')links=btn('pad','Take a seat','pad');
  else if(context==='screen'||context==='laptop')links=btn('shadow','Show me','shadow')+btn('project','Play montage','play');
  else if(context==='fan')links=btn('fan','Switch fan','more');
  else if(objects[context])links=btn('find','Walk there','day');
  if(/^hi$|^hello$|^hey$/.test(t))text='Hello! You’re looking at '+name+'.';
  else if(/^thanks$|^thank you$/.test(t))text='You’re welcome!';
  else if(n&&/objective|aim|goals?/.test(t)){text=study.plans[n].objectives.join(' ');ref=''}
  else if(n&&/made|make|built|construct|creat|prepar/.test(t)){text=buildText[n];ref='printed-materials'}
  else if(n&&/evaluat|evidence|assess|result|learned/.test(t)){ref='evaluation-'+n;text=row(ref)[0][4]}
  else if(n&&/\b(?:how|play|demo|show|try)\b/.test(t)&&!/\b(?:why|purpose)\b/.test(t)){text=tasks[n];ref='reflection-'+n+'-2'}
  else if(context==='tv'&&/\b(?:games|list|which|names)\b/.test(t)){
   text='The monitor offers CyberTown 3D, Hallway Dash, Colour Wheel, Credit Detective, Knock Knock and ClassQuest. Choose Take a seat to play.'
  }
  else if(t&&!/^(?:hi|hello|thanks)$/.test(t)&&!(/why|what (is|was|s) (that|this|it)|purpose|use (it|this)|tell me about/.test(t)&&!/(?:student|pupil|participat|chang|individual|difficult|challenge)/.test(t))){
   const terms=[...new Set(t.match(/[a-z]{4,}/g)||[])].filter(a=>!['with','that','this','kelvin','what','lesson','your','about','were','where','show','could','would','from','when','they','here','does','these','have','there','which'].includes(a));
   let best=0;
   if(terms.length&&(!resolve(t)||/student|game|feedback|specific|challenge|difficult|change|individual|read|objectives/.test(t))){
    for(const r of study.rows){
     if(n&&r[2]&&+r[2]!==n)continue;
     const line=r[4].toLowerCase(),score=terms.reduce((v,x)=>v+(line.includes(x)?1:0),0);
     if(score>best&&score>=Math.ceil(terms.length*.55)&&isSafe(r[0])){text=r[4];ref=r[0];best=score}
    }
    if(!best&&terms.length&&!/here|activity|material|game|display|exhibition|example|object|explain|work|thing|play|name/.test(t)){
     text='I couldn’t verify that in Kelvin’s portfolio. You can send Kelvin the question directly.';ref='';links=btn('contact','Ask Kelvin','ask')
    }
   }
  }
  if(ref&&isSafe(ref))links+=goto(ref,'Source');
  const prepared=text===why[n]?'why'+n:text===buildText[n]?'how'+n:text===tasks[n]?'play'+n:n&&text===study.plans[n].objectives.join(' ')?'goals'+n:text===obj[1]?context:'';
  post(text,links);
  if(talk){
   const clip='vAsk'+prepared;
   if(prepared&&Object.prototype.hasOwnProperty.call(answerKeys,clip))talkReply(clip,null,text);
   else talkReply('@'+text);
  }
 }


 const scenes=[
 ['meet','vStart','Welcome to CPCE',[-1.41,5.31],'Wave'],
 ['day','vPlan','The study',[-2.06,1.87],'Talk'],
 ['film1','vOne','01   Roll and Decide',[-2.55,2.25],'Point',1],
 ['film2','vTwo','02   Spin the Scam',[-2.39,2.26],'Think',2],
 ['film3','vThree','03   Mystery Bag',[-2.64,2.30],'Point',3],
 ['film4','vFour','04   True or False',[-2.9,2.65],'Point',4],
 ['showScreen','vScreen','The classroom montage',[-2.26,1.42],'Point'],
 ['showGames','vPlay','Kit Arcade',[-1.48,3.68],'Wave'],
 ['wide','vEnd','Four lessons, one display',[-2.05,2.1],'Salute']
 ];
 // The film, chat and hands-on reader use the same 0-based card indexes.
 // Each pot holds one example of each of the four message types.
 function exampleFor(n,index=[-1,7,8,1,5][n]){
  const item=window.cardSets?.[kinds[n]]?.cards?.[index];
  let slot=n===3&&!room.visit.sampleOnMat(index)?-1:index;
  if(n===2){
   slot=2;
   const set=window.cardSets?.scam;
   if(item&&set){
    const type=set.options.indexOf(item.answer),within=set.cards.slice(0,index).filter(v=>v.answer===item.answer).length;
    slot=(within-type+4)%4
   }
  }
  return {n,index,slot,item}
 }
 let example=null;
 function clearExample(){example?.node.remove();example=null}
 function prepareExample(n){
  if(example)return;
  const e=exampleFor(n);
  if(!e.item)return;
  const node=document.createElement('div');node.className='ke-prop ke-prop'+n;
  node.innerHTML='<img draggable="false" alt="'+esc(e.item.work||e.item.prompt)+'" src="assets/games/'+esc(e.item.image)+'">'+(n===4?'<img alt="" draggable="false" class="ke-back" src="assets/games/cards/truth-13.png">':'');
  layer.insertBefore(node,el('.ke-hud'));
  example={...e,node,front:node.firstElementChild,ready:false}
 }
 function presentExample(n){
  prepareExample(n);
  if(!example){
   const x=exampleFor(n);
   if(n<=2)V.demo(n,x.index,x.slot);
   return
  }
  const e=example;
  if(n<=2){V.demo(n,e.index,e.slot);e.lifted=true}
  e.ready=true
 }
 function moveExample(t,dur){
  const e=example;
  if(!e?.ready||!e.front.naturalWidth)return;
  const {n,index,slot,node}=e;
  const start=n===1?1.04:n===2?.73:.14;
  if(t<start)return;
  const u=Math.min(smooth((t-start)/.82),smooth((dur-t)/.5));
  if(!e.lifted){V.demo(n,index,slot);e.lifted=true}
  if(e.last===u&&u===1)return;
  e.last=u;
  if(reducedMotion.matches){node.style.opacity=u>.1?'1':'0';return}
  // Project the prop's world-space centre. Interpolate only on the way up
  // and down. The audio timeline also freezes the flip when paused.
  const p=room.anchor(n,index,slot),w=node.offsetWidth,h=node.offsetHeight;
  const dx=p.x-node.offsetLeft-w/2,dy=p.y-node.offsetTop-h/2;
  const scale=cl(p.size/Math.max(1,w),.045,.8),r=1-u,arc=4*r*u;
  node.style.opacity=String(cl(u*5));
  node.style.transform='perspective(1000px) translate3d('+dx*r+'px,'+(dy*r-arc*Math.min(p.up,layer.clientHeight*.2))+'px,0) scale('+(scale*r+u)+') rotateX('+(-54*r)+'deg) rotateY('+((n===4?180:0)*r-arc*9)+'deg) rotateZ('+(-arc*6)+'deg)'
 }

 function cinematic(k){
  V.cinema(true);if(!hasCards())requestDeck().catch(()=>{});
  series=k==='film'?scenes:[['across','vScreen','Light & shadow',[-1.213,1.48],'Wave']];
  saved=room.choice();room.project(-2);displays.start();loadSound('vStart').catch(()=>{});
  layer.innerHTML='<div class="ke-cine"></div><div class="ke-hud">'+tag('')+btn('exit','Take control','walk')+'</div><div class="ke-reel"><div class="ke-lines" aria-live="polite"></div><div class="ke-list">'+(series.length>1?prev:'')+btn('pause','','pause','','Pause')+'<div class="ke-track"><i></i></div><small></small>'+next+'</div></div>';
  shot(0,true)
 }
 function shot(i,first=false){
  if(i>=series.length){
   const go=series.at(-1)[0];leaveMode();
   if(go==='showGames')arriveStation('tv');else toast('You’re in control · Explore the display');return
  }
  const scene=series[sceneNo=Math.max(i,0)],k=scene[0],shadow=state==='shadow';
  hushStudio();spoken=cue='';paused=false;waiting=true;V.stop();clearExample();V.tidy();V.view();
  el('.ke-track i').style.transform='scaleX('+(sceneNo/series.length)+')';el('.ke-reel small').textContent=(sceneNo+1)+' / '+series.length;
  el('.ke-hud .xs-tag').textContent=scene[2];el('.ke-lines').textContent='';
  if(el('[data-ke=prev]'))el('[data-ke=prev]').disabled=!sceneNo;
  displays.tick();const play=el('[data-ke=pause]');play.innerHTML=icon('pause');play.title='Pause';play.setAttribute('aria-label','Pause');
  layer.classList.add('ke-moving');
  V.stage({pos:scene[3],action:scene[4],smile:true,speed:shadow?1.4:k==='day'?1.55:1.22,beam:shadow,face:scene[5]?[[-.5,1.96],[-.45,1.041],[-.54,.347],[-1.836,.486]][scene[5]-1]:null});
  if(scene[5])prepareExample(scene[5]);
  if(first&&k==='meet')room.focus(k,true);
  else room.focus(k);
  if(waiting&&!V.walking){toast('Reframing the display…',900);room.focus('entry',true)}
 }
 let pendingAudio=0,deadline=0;
 function playLine(offset=0){
  const promise=speak(cue,offset),stamp=ticket;
  pendingAudio=stamp;deadline=now()+8;
  promise.finally(()=>{if(pendingAudio===stamp)pendingAudio=0})
 }
 function beginLine(){
  const scene=series[sceneNo];cue=scene[1];elapsed=0;clock=now();lineAt=clock;shotReady=false;
  subtitle(cue,0);layer.classList.remove('ke-moving');if(!paused)playLine();
  if(scene[5])presentExample(scene[5]);
 }
 function pause(value){
  if(!series.length||value===paused)return;
  paused=value;
  if(paused){if(source)elapsed=Math.max(0,source.context.currentTime-source.startedAt);hushStudio();silence()}
  else{clock=now();if(cue&&elapsed<lengths[cue])playLine(elapsed)}
  displays.tick();const b=el('[data-ke=pause]');b.innerHTML=icon(value?'play':'pause');b.title=value?'Resume':'Pause';b.setAttribute('aria-label',b.title)
 }
 function cinemaTick(){
  if(waiting||paused||!cue)return;
  const t=now(),scene=series[sceneNo],n=scene[5],dur=lengths[cue]+(state==='shadow'?2.6:.34);
  if(source&&spoken===cue){elapsed=Math.max(0,source.context.currentTime-source.startedAt);shotReady=true}
  else if(!muted&&kb.volume()&&pendingAudio===ticket&&pendingAudio){
   if(t<deadline){clock=t;return}
   pendingAudio=0;hushStudio()
  }else elapsed+=Math.min(1.5,t-clock);
  clock=t;
  if(state==='shadow'&&!V.crossReady()&&elapsed>dur*.56&&now()-lineAt<20)elapsed=dur*.56;
  subtitle(cue,elapsed);
  const u=cl(elapsed/dur);
  if(!reducedMotion.matches){
   const arc=Math.sin(u*Math.PI);
   V.view(1+(n?.063:.032)*arc*arc,.013*arc,0)
  }
  if(n)moveExample(elapsed,dur);
  if(state==='shadow'&&V.crossReady()&&!reducedMotion.matches)V.jump(elapsed);
  el('.ke-track i').style.transform='scaleX('+((sceneNo+u)/series.length)+')';
  if(u>=1)shot(sceneNo+1)
 }
 function visibility(off){if(off){silence();pause(true)}}
 function voice(){
  if(!state)return false;
  if(series.length){if(muted||paused||!cue)hushStudio();else if(elapsed<lengths[cue])playLine(elapsed);return true}
  return false
 }
 function pose(kind){
  ++job;clearTimeout(camDelay);countdown=0;camKind=kind;
  hushStudio();spoken='';V.hideActor(kind==='Room');
  if(kind==='Room'){V.stop();V.stage(null);V.view();restoreFraming();cameraControls();return}
  if(kind==='Bomb')V.stage({pos:[-1.39,1.23],action:'Peek',smile:true,speed:1.54});
  else V.stage({pos:[-2.05,2.1],action:kind,smile:true,speed:1.15});
  if(!room.at('portrait'))travel('portrait','Framing the display');else cameraControls()
 }
 function cameraControls(){
  if(snapURL){URL.revokeObjectURL(snapURL);snapURL=''}
  layer.innerHTML=exit+'<div class="ke-finder"></div><div class="ke-dock ke-camera">'+['Room','Wave','Cheer','Bomb'].map((k,i)=>btn('pose'+k,['My view','Wave','Cheer','Photobomb'][i],'',k===camKind?'ke-on':'')).join('')+btn('snap','Capture','camera','ke-hot')+'</div><strong aria-live="polite" class="ke-count"></strong>';
  if(auto){auto=false;timerPhoto()}
 }
 function timerPhoto(){
  if(countdown||el('[data-ke=snap]')?.disabled)return;
  const k=camKind;let t=now(),heldAt=0;countdown=1;
  if(k!=='Room')speak('vPose');
  let burst=false;
  function step(){
   if(!countdown||state!=='camera')return;
   if(exitPrompt.open){
    if(!heldAt)heldAt=now();
    camDelay=setTimeout(step,120);return
   }
   if(heldAt){t+=now()-heldAt;heldAt=0}
   const d=now()-t;
   if(k==='Bomb'&&!burst&&d>1.04){burst=true;V.stage({pos:[-2.5,2.26],action:'Cheer',smile:true,speed:1.92})}
   const ok=k==='Room'||V.poseReady(),rem=Math.ceil((k==='Room'?.4:3)-d);
   if(rem>0||(!ok&&d<17)){
    el('.ke-count').textContent=rem>0?rem:'…';camDelay=setTimeout(step,120);return
   }
   countdown=0;el('.ke-count').textContent='';
   snap()
  }step()
 }
 function snap(){
  const id=++job,shutter=el('[data-ke=snap]');
  shutter.disabled=true;
  try{
   const shot=V.capture(q('.kr-cinema video',host),displays.index);
   const g=shot.getContext('2d'),w=shot.width,h=shot.height,font=Math.max(12,Math.round(Math.min(w/38,h/21)));
   const fade=g.createLinearGradient(0,h-font*4,0,h);fade.addColorStop(0,'#070e2100');fade.addColorStop(1,'#070e21ea');g.fillStyle=fade;g.fillRect(0,h-font*4,w,font*4);
   g.fillStyle='#fff';g.font='bold '+font+'px system-ui';g.fillText('Individual Study Kit Display',font,h-font*1.5);
   g.fillStyle='#8af2e4';g.font='600 '+font*.54+'px system-ui';g.fillText('KELVIN SOOKNANAN    /    PRACTICUM II    /    CPCE',font,h-font*.62);
   shot.toBlob(b=>{
    if(job!==id)return;if(!b){shutter.disabled=false;el('.ke-count').textContent='Try again';return}
    snapURL=URL.createObjectURL(b);
    layer.innerHTML='<div class="ke-result">'+exit+pic(snapURL,'Your exhibition photograph')+'<div class="ke-list">'+btn('retake','Retake','camera')+'<a class="ke-btn ke-hot" href="'+snapURL+'" download="CPCE-Exhibition-'+Date.now()+'.jpg">Save photo</a></div></div>'
   },'image/jpeg',.95)
  }catch(e){shutter.disabled=false;el('.ke-count').textContent='Photo unavailable';console.warn(e)}
 }
 const PAD_ART="<svg viewBox=\"0 0 760 242\" xmlns=\"http://www.w3.org/2000/svg\" aria-hidden=\"true\">\n<defs>\n<linearGradient id=\"pearl\" x2=\"0\" y2=\"1\"><stop stop-color=\"#ffded4\"/><stop offset=\".08\" stop-color=\"#efb6b1\"/><stop offset=\".54\" stop-color=\"#d78984\"/><stop offset=\"1\" stop-color=\"#783e4c\"/></linearGradient>\n<linearGradient id=\"flesh\" x1=\".3\" x2=\".6\" y2=\"1\"><stop stop-color=\"#f8c49a\"/><stop offset=\".26\" stop-color=\"#d79368\"/><stop offset=\".65\" stop-color=\"#ad6949\"/><stop offset=\"1\" stop-color=\"#643423\"/></linearGradient>\n<radialGradient id=\"plastic\" cx=\".4\" cy=\".3\" r=\".68\"><stop stop-color=\"#464352\"/><stop offset=\".77\" stop-color=\"#232333\"/><stop offset=\".94\" stop-color=\"#101019\"/><stop offset=\"1\" stop-color=\"#514154\"/></radialGradient>\n<g id=\"grip\">\n<path fill=\"url(#flesh)\" d=\"M44 242l91-66Q158 78 214 47l18-29q6-10 21-4l42 24-37 72 15 91-72 41z\"/>\n<path fill=\"#20212a\" d=\"M204 49l16-24q6-5 47-6l45 30z\"/>\n<path fill=\"#1d213f\" d=\"M10 242l120-84 69 84z\"/><path fill=\"#edf0ee\" d=\"M116 168l13-7 66 81h-12z\"/>\n</g>\n<g id=\"stick\"><circle r=\"34\" fill=\"#ac6261\"/><circle r=\"29\" fill=\"#261b24\"/><circle r=\"24\" fill=\"url(#plastic)\"/><circle r=\"18\" fill=\"#27222e\" stroke=\"#524752\" stroke-width=\"2\"/><circle r=\"14\" fill=\"url(#plastic)\"/></g>\n<g id=\"thumb\"><path d=\"M148 186q14-44 44-59l79-33c25-8 43 17 24 33l-54 34c-12 11-18 38-48 52\" fill=\"#3a1b2445\" transform=\"translate(5 9)\"/><path d=\"M140 175q13-42 49-59l75-27c28-11 42 17 24 30l-46 29c-22 14-18 44-49 66\" fill=\"url(#flesh)\"/><path d=\"M264 93q24-9 26 9l-11 8q-15 3-22-13z\" fill=\"#e9b9a0\"/><path stroke=\"#925038\" stroke-width=\"2\" d=\"M238 114q7 4 7 13M233 117l4 7\" opacity=\".55\"/></g>\n</defs>\n<use href=\"#grip\"/><use href=\"#grip\" transform=\"translate(760) scale(-1 1)\"/>\n<path fill=\"#663b46\" d=\"M193 71Q211 25 264 32l47 8h138l47-8q53-7 71 39l27 115c4 34-18 58-48 36l-67-55H281l-67 55c-30 22-52-2-48-36z\"/>\n<path fill=\"url(#pearl)\" stroke=\"#ffd4c8\" stroke-width=\"2\" d=\"M195 69Q211 20 264 27l47 7h138l47-7q53-7 69 42l27 109c4 34-18 58-48 36l-66-57H282l-66 57c-30 22-52-2-48-36z\"/>\n<path fill=\"#1a1726\" stroke=\"#ac656b\" stroke-width=\"4\" d=\"M298 38h164l-10 54c-1 7-9 9-16 9H324c-7 0-15-2-16-9z\"/>\n<path d=\"M324 100h112\" stroke=\"#67f2f9\" stroke-width=\"4\"/>\n<circle cx=\"380\" cy=\"126\" r=\"12\" fill=\"url(#plastic)\"/><path d=\"M375 120v12m0-6 9-6m-9 6 9 6\" stroke=\"white\" stroke-width=\"2\"/>\n<g fill=\"url(#plastic)\" stroke=\"#ebada9\"><path d=\"M236 47h19v19h19v19h-19v19h-19V85h-19V66h19Z\"/>\n<circle cx=\"514\" cy=\"52\" r=\"12\"/><circle cx=\"514\" cy=\"99\" r=\"12\"/><circle cx=\"491\" cy=\"75\" r=\"12\"/><circle cx=\"537\" cy=\"75\" r=\"12\"/></g>\n<g stroke-width=\"2.5\"><path d=\"M514 47l-6 9h12z\" stroke=\"#76eed1\"/><circle cx=\"537\" cy=\"75\" r=\"5\" stroke=\"#fa8192\"/><path d=\"M486 70h10v10h-10z\" stroke=\"#eb99eb\"/><path d=\"M509 94l10 10m-10 0 10-10\" stroke=\"#8dcfff\"/></g>\n<use href=\"#stick\" x=\"311\" y=\"131\"/><use href=\"#stick\" x=\"449\" y=\"131\"/>\n<use href=\"#thumb\"/><use href=\"#thumb\" transform=\"translate(760) scale(-1 1)\"/>\n</svg>\n"; const labels=['CyberTown 3D','Hallway Dash','Colour Wheel','Credit Detective','Knock Knock','ClassQuest'];
 function controller(){
  game=displays.index;V.setPad(true);V.view(1.35,0,-.058);displays.desk(true);
  layer.innerHTML=exit+'<div class="ke-held">'+PAD_ART+'<button type="button" data-pad="prev" aria-label="Previous game"></button><button type="button" data-pad="next" aria-label="Next game"></button><button type="button" data-pad="play" aria-label="Start game"></button></div><div class="ke-dock ke-pad">'+prev+btn('play','','play','ke-hot')+next+'</div>';
  chooseGame(0);speak('@I’ll sit here. You pick the game.')
 }
 function chooseGame(dir){
  game=(game+dir+6)%6;displays.choose(game);
  const b=el('.ke-pad [data-ke=play]');b.innerHTML=icon('play')+'Play '+labels[game];
  if(dir){const art=el('.ke-held');art.classList.remove('ke-left','ke-right');void art.offsetWidth;art.classList.add(dir===1?'ke-right':'ke-left')}
 }
 function poll(){
  let controller;try{controller=Array.from(navigator.getGamepads?.()||[]).find(Boolean)}catch{return}
  if(!controller){latch='';return}
  const pad=controller.buttons,axis=controller.axes[0],key=pad[1]?.pressed?'exit':pad[0]?.pressed?'play':pad[14]?.pressed||axis<-.63?'prev':pad[15]?.pressed||axis>.63?'next':'';
  if(key&&latch!==key)action(key);latch=key
 }


 // All room effects pass through the same mixer as footsteps.
 function buildAir(bus){
  const {ctx,out}=bus,noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),arr=noise.getChannelData(0);
  for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1;
  const tracks=[[-.346,2.79,380],[-7.397,2.976,286],[-7.8,1.65,940],[-6,5,104]].map(([x,z,f],i)=>{
   const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),pan=ctx.createStereoPanner?.()||ctx.createGain();
   src.buffer=noise;src.loop=true;src.playbackRate.value=i===3?.236:.9+i*.106;filter.frequency.value=f;filter.Q.value=.6;gain.gain.value=0;
   src.connect(filter);filter.connect(gain);gain.connect(pan);pan.connect(out);src.start();
   return {x,z,pan,gain,src}
  });
  let bird=ctx.currentTime+8,storm=0,heard=0;
  return {stop(){tracks.forEach(o=>{o.src.stop();o.pan.disconnect()})},update(p,quiet){
   const t=ctx.currentTime;
   tracks.forEach(({x,z,gain,pan},i)=>{
    const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
    const {rain,night,fanSpeed}=V.weather();
    if(i===3&&(!rain||!storm||t>storm+17))storm=rain?t+.55:0;
    const age=t-storm,roll=rain&&age>0&&age<4?.36*Math.sin(age*.785)*Math.exp(-.61*age)*(1+.21*Math.sin(9*age)):0;
    if(i===3&&rain&&age>=0&&heard!==storm){heard=storm;if(!quiet)V.thunder72?.()}
    const target=(quiet?0:source?.15:1)*(i===3?roll:i===2&&rain?.087/(1+.045*d*d):(i===2?.021:fanSpeed*.061)/(1+.57*d*d));
    pan.pan?.setTargetAtTime(cl((dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw))/(d+.3),-1,1),t,.09);
    gain.gain.setTargetAtTime(target,t,.12);
    if(i===2&&!night&&!rain&&t>=bird&&!quiet&&!source){
     bird=t+12+Math.random()*24;
     for(let j=0;j<2;j++){
      const o=ctx.createOscillator(),g=ctx.createGain(),a=t+j*.24;
      o.frequency.setValueAtTime(1780+150*j,a);o.frequency.exponentialRampToValueAtTime(2410,a+.06);o.frequency.exponentialRampToValueAtTime(1590,a+.17);
      g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(.0019/(1+d*.35),a+.028);g.gain.linearRampToValueAtTime(0,a+.18);
      o.connect(g);g.connect(pan);o.start(a);o.stop(a+.2)
     }
    }
   })
  }}
 }
 function silence(){ambience?.stop();ambience=null;airTime=-1}
 function tick(dt,t,eye){
  if(t-airTime>105||airTime<0){
   const bus=siteSound.space();
   if(bus&&bus.ctx.state==='running'){
    const quiet=bus.quiet()||parked||player.open||document.hidden||entering||turning;
    if(!ambience&&!quiet)ambience=buildAir(bus);
    ambience?.update(eye,quiet)
   }
   airTime=t
  }
  heartbeat68(dt,eye);
  tick67?.(dt);if(series.length)cinemaTick();
  if(state==='pad'&&!waiting&&!player.open)poll()
 }
 function arriveStation(k){handle('visit',String(k))}
 function action(a,b){
  if(command68(a))return;
  if(a==='exit')return leaveMode();
  if(a==='enter')return walkHere();
  if(a==='send')return ask();
  if(a==='contact'){const text=b?.closest('.ke-bubble')?.previousElementSibling?.textContent||lastQuestion;requestExit(()=>kb.contact(text));return}
  if(a==='find'||a==='demo'){
   const origin=b?.closest('[data-context]')?.dataset.context||context;
   if(seed(origin))number=seed(origin);
   leaveMode();
   if(a==='demo'&&hasCards()){const chosen=b?.closest('[data-card]')?.dataset.card;const {slot,index}=exampleFor(number,chosen==null?undefined:Number(chosen));pick(String(number),slot,index);return}
   return arriveStation(a==='demo'?number:origin)
  }
  if(a==='fan'){post(V.toggleFan()?'The fan is back on.':'The fan is off.');return}
  if(a==='project'){leaveMode();silence();return displays.expand('projector')}
  if(a==='pause')return pause(!paused);
  if(a==='snap')return timerPhoto();
  if(a==='retake')return cameraControls();
  if(a.startsWith('pose'))return pose(a.slice(4));
  if(a==='play'&&state==='pad'&&!waiting){silence();return displays.playSeat(game,b||el('.ke-pad [data-ke=play]'))}
  if(a==='prev'||a==='next'){
   const dir=a==='prev'?-1:1;
   if(series.length)return shot(sceneNo+dir);
   if(state==='pad'&&!waiting)return chooseGame(dir);
   if(state==='photo'){photo=stepPhoto69(photo-1,dir)+1;return compare()}
   if(state==='route'){
    if(stepNo===5&&dir>0){leaveMode();return arriveStation(number)}
    stepNo=cl(stepNo+dir,0,5);return journeyPage()
   }
   return
  }
  if(a.startsWith('lesson')){number=+a.slice(-1);return journeyPage()}
  if(a.startsWith('stage')){stepNo=+a.slice(-1);return journeyPage()}
  if(a==='route'&&state==='ask')number=seed(b?.closest('[data-context]')?.dataset.context||context)||number;
  if(a==='photo'&&state==='route')photo=2;
  if(a==='camera')return start(a);
  start(a)
 }
 on(host,'click',e=>{
  const b=e.target.closest('[data-ke],[data-pad]');if(!b||b.disabled||!host.contains(b))return;
  e.preventDefault();action(b.dataset.ke||b.dataset.pad,b)
 });
 on(window,'keydown',e=>{
  if(!active||parked||!state||player.open||e.altKey||e.ctrlKey||e.metaKey||turning)return;
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)leaveMode();return}
  if(['weather','bench','papers','drawer72','board68','reset68','trip67','life67','machine67','setup67'].includes(state)||e.target.tagName==='INPUT'||e.repeat)return;
  let cmd=({ArrowRight:'next',ArrowLeft:'prev'})[e.key];
  if(series.length&&e.code==='Space'&&!e.target.closest('button,a'))cmd='pause';
  if(e.key==='Enter'&&state==='pad'&&!e.target.closest('button'))cmd='play';
  if(cmd){e.preventDefault();e.stopImmediatePropagation();action(cmd)}
 },true);
 on(document,'visibilitychange',()=>{if(!parked)visibility(document.hidden)});
 on(player,'close',()=>{if(state==='pad'&&active&&!parked){displays.choose(game);layer.focus({preventScroll:true})}});
 on(box,'click',e=>{if(e.target.closest('[data-do^="doc:"],[data-do^="game:"],[data-do^="display:"]'))silence()},true);
 function hold(){
  const wasRunning=series.length&&!paused;
  if(wasRunning)pause(true);
  silence();
  return ()=>{if(wasRunning&&paused&&!turning&&!document.hidden)pause(false)}
 }
 return {hold,hardware70,busy:()=>!!state,moving:()=>!!tickExtra68||tick67?.live()||world67.moving||state==='weather'||!!series.length&&!paused,paused:()=>paused||state==="bench"||state==="papers",arrive,start,tick,voice,close:leaveMode,dispose:()=>{cleanup();silence()},tools,visibility,silence}
 }

 const holdRoom=()=>{
  if(!active||parked)return;
  const resume=visit?.hold(),wasReading=!!sampleAudio,cardTime=sampleAudio?.position?.()||0;if(wasReading)clearRead();
  const id=source?spoken:'',at=source?Math.max(0,source.context.currentTime-source.startedAt):0;
  if(source)hushStudio();
  room?.neutral();
  displays.tick();
  const film=q('video',inspect),wasFilm=film&&!film.paused;
  if(wasFilm)film.pause();
  return ()=>{
   if(!active||parked)return;
   if(passage)passage.last=performance.now();resume?.();if(wasReading&&activity?.open&&!turning&&!document.hidden)read(cardTime);displays.tick();room?.redraw();if(entering)reveal();
   if(guide)guide.tick=now();
   if(id&&id===spoken&&!turning&&!document.hidden)speak(id,at);
   if(wasFilm&&!turning&&!document.hidden)film.play().catch(()=>{})
  }
 };
 exitHold=holdRoom;
 disposers.push(()=>{if(exitHold===holdRoom)exitHold=null});
 const api={displays,blank:()=>{endWalk();return blank()},hint,paper:key=>{
  const [kind,id]=key.split(':');hide();
  if(visit&&kind==='doc'&&/^(plan|handout|review)-[1-4]$/.test(id)){visit.start('papers',id);return}
  launch(id,1,kind==='game',canvas)
 },...sceneInfo(),step:siteSound.kitStep,mode,failure,stop:()=>{requested=null;endWalk();hide()},turn:()=>{requested=null;endWalk();if(!card.hidden)blank();if(!info.hidden)toast('')},busy:()=>!!visit?.busy()||turning||entering||displays.showing()||parked||player.open||!!pop||!!activity,paused:()=>exitPrompt.open||visit?.paused()||turning||(firstPaint&&entering&&!passage)||displays.showing()||parked||player.open||!!pop&&host.classList.contains('kr-ready')||!!activity?.film,handsOn:hasCards,pick,
  observation72(id){
   if(!active||entering||visit?.busy()||source||pop||activity||!info.hidden||!card.hidden)return;
   const hint={
    dice:'Roll both dice. The total tells you which picture to look at.',
    boxes:'See the four colours? Spin the wheel and open the matching container.',
    mysteryBox:'Pick a piece of artwork. How would you find out who made it?',
    truth:'Pick a statement. If it’s false, how would you fix it?',
    paper:'Quick, put a finger on that corner before the fan takes it.'
   }[id];
   if(hint)toast('KelloBot · '+hint,5200)
  },
  reduced:()=>reducedMotion.matches,arrive,motion:(dt,t,eye)=>visit?.tick(dt,t,eye),moving:()=>!!passage||visit?.moving(),touch70:touch,hardware70:k=>visit?.hardware70(k),guide70,interact:k=>k==='drawer72'?visit?.start(k):k.endsWith('67')?visit?.start('machine67',k):visit?.start(k==='pad'?'pad':'ask'),begin:k=>{if(visit?.busy())return;hushStudio();spoken='';hide();if(k==='overview')toast('Exhibition overview',0);else if(k!=='floor')toast('Walking to '+locationName(k),0)},message:toast,
  frame:paintReady
 };
 aspect();
 disposers.push(()=>{
  checkpoint68(0,true);live68=false;visit?.dispose();active=false;clearTimeout(timer);
  if(!room)return;
  if(fallback||!canPrime()||!window.KitRoom?.park)room.dispose();
  else window.KitRoom.park(room)
 });
 handle=(a,k)=>{
  if(activity){sampleAction(a,k);return}
  // The expanded player can run directly from the laptop. It never plugs in cables.
  if(a==='display'&&room&&k==='monitor')room.visit.kit.set('tv',true);
  if(!room&&(a==='visit'||a==='walk'&&!['menu','help','dismiss','photos'].includes(k))){
   queued=[a,k];blank();toast('Preparing '+(a==='visit'?locationName(k):'the display')+'…',0);return
  }
  if(a==='reload'){
   const b=q('[data-do="reload:'+k+'"]',card);if(!b)return;
   b.disabled=true;b.textContent='Loading…';
   const retry=()=>{if(active&&card.contains(b)){b.disabled=false;b.textContent='Try again'}};
   requestDeck().then(()=>{
    if(!active||!card.contains(b))return;
    if(!hasCards())return retry();refreshTools(b,k)
   }).catch(retry);return
  }
  if(a==='goals'||a==='walk'&&k==='objectives'){
   if(a==='walk'&&pop==='objectives'){blank();canvas.focus({preventScroll:true});return}
   reader(a==='goals'?+k:/^board/.test(selected)?+selected.slice(5):0);return
  }
  if(a==='footage'){playFilm(+k);return}
  if(a==='draw'){draw(+k);return}
  if(a==='pot'){draw(2,+k);return}
  if(requested){requested=null;room?.freeze()}
  if(a==='guide'&&guide&&room){
   if(k==='pause'){
    guide.paused=!guide.paused;
    q('[data-do="guide:pause"]').textContent=guide.paused?'Resume':'Pause';
    if(guide.paused)pauseVoice();else resumeVoice();
    guide.tick=now();return
   }
   advance(k==='prev'?-1:1);return
  }
  if(a==='display'&&room){
   if(k==='back')displays.collapse();
   else if(k==='retry')displays.retryPlay();
   else displays.expand(k);
   qa('.kr-beam button').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.do==='beam:'+room.choice())));
   return
  }
  if(a==='beam'&&room){
   room.project(Number(k));if(k==='-2')displays.start();
   qa('.kr-beam button').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.do==='beam:'+k)));
   return
  }
  if(a==='visit'||a==='walk'){if(guide)room?.freeze();endWalk()}
  if(a==='visit'&&room){blank();room.focus(k);canvas.focus({preventScroll:true});return}
  if(a!=='walk')return;
  if(k==='photos'){
   const photo=({1:1,2:1,3:1,4:1,laptop:4,tv:2,screen:4})[selected]||0;
   roomMemory=room?.snapshot();
   if(room){
    visit?.silence();room.freeze();room.suspend();parked=true;host.remove();
    savedWalk={host,handle,goBack,disposers,wake(overhead,mode){
     parked=false;aspect();room.resume();
     if(overhead)room.focus('overview',true);
     else room.restore(roomMemory);
     room.present();if(mode)visit.start(mode);canvas.focus({preventScroll:true})
    }};
    disposers=[]
   }
   opening('room',{photo});return
  }
  if(k==='guide'&&room){visitGuide(1);return}
  if(k==='orbit'&&room){blank();room.focus('overview');canvas.focus({preventScroll:true});return}
  if(k==='menu'||k==='help'){popup(k);return}
  if(k==='dismiss'){blank();canvas.focus({preventScroll:true});return}
  if(!room)return;
  blank();canvas.focus({preventScroll:true});
  if(k==='home')room.focus('threshold');else room.cmd(k)
 };
 // Esc dismisses the open sheet before closing the studio.
 on(box,'cancel',e=>{if(pop||!card.hidden)e.preventDefault()});
 const openingFrame=window.KitRoom&&window.THREE?null:new Promise(resolve=>requestAnimationFrame(resolve));
 Promise.all([prepareRoom(),openingFrame]).then(()=>{
  if(!active)return;
  mark(.56,'Setting up the classroom…');
  return new Promise(resolve=>requestAnimationFrame(resolve))
 }).then(()=>{
  if(!active)return;
  room=window.KitRoom(window.THREE,host,api);canvas=host.querySelector('canvas');visit=makeVisit();
  recover68();
  if(overview)room.focus('overview',true);
  else if(roomMemory)room.restore(roomMemory);
  introduce=!queued&&!roomMemory;
  if(queued){const next=queued;queued=null;handle(...next)}
  mark(.86,'Lighting the room…');room.present();

 }).catch(e=>{console.warn('Walkthrough unavailable',e.message);failure()})
}


// The same four examples work on the projector and in the photograph viewer.
function deskCards72(root,show,say,close){
 const cards=[
  ['Passwords','I’ve finished my work, but I’m still signed in on the school computer. What did I forget?',
   ['Close the tab','Sign out'],
   ['I could close the tab and still be signed in. I’d sign out, then close it.',
    'Right. If I just close the tab, the next person might still get into my account.']],
  ['Scams','“You’ve won a phone! Claim it in five minutes.” Which bit is trying to rush me?',
   ['Five minutes','A phone'],
   ['Five minutes. They want me to click before I think. I don’t even remember entering a competition.',
    'The phone caught my eye too. It’s the five-minute deadline that’s meant to rush me.']],
  ['Credit','Asha said I could use her drawing. What should I put under it?',
   ['Found online','Drawn by Asha'],
   ['I’d put “Drawn by Asha.” If I just write “Found online”, how will anyone know who drew it?',
    '“Drawn by Asha.” She gave me permission. Now anyone who sees the poster knows who drew it.']],
  ['Privacy','A friend let me take a photo of us at the exhibition. I’d like to put it in the class chat. What should I do?',
   ['Ask first','Post it now'],
   ['I’d ask too. “Can I share this in the class chat?” If the answer’s no, I’ll keep it to myself.',
    'I’d check first. My friend agreed to the photo, but we never spoke about sharing it.']]
 ];
 let i=0,choice=-1;
 root.innerHTML='<div class="desk72-tabs" role="group" aria-label="Choose a topic">'+cards.map(([name],j)=>'<button type="button" data-card72="'+j+'">'+name+'</button>').join('')+'</div><div class="desk72-body"><b>KelloBot</b><p aria-live="polite"></p><div class="desk72-choices"></div></div>';
 const tabs=[...root.querySelectorAll('[data-card72]')],p=root.querySelector('p'),controls=root.querySelector('.desk72-choices');
 function render(focus=false){
  const [,question,options,replies]=cards[i],revealed=choice!==-1;
  tabs.forEach((tab,j)=>tab.setAttribute('aria-pressed',String(i===j)));
  p.textContent=revealed?replies[choice]:question;
  controls.innerHTML=revealed?'<button type="button" data-again72>Try again</button><button type="button" data-next72>'+(i===3?'Close drawer':'Next card →')+'</button>':
    options.map((s,j)=>'<button type="button" data-answer72="'+j+'">'+s+'</button>').join('');
  show((canvas,t)=>drawClue72(canvas,i,revealed,t));
  if(focus)(revealed?controls.lastElementChild:controls.firstElementChild).focus({preventScroll:true});
  say(p.textContent)
 }
 root.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-answer72')){choice=Number(b.dataset.answer72);render(true);return}
  if(b.hasAttribute('data-next72')){if(i===3){close();return}i++}
  else if(b.hasAttribute('data-card72'))i=Number(b.dataset.card72);
  choice=-1;render(!b.hasAttribute('data-card72'))
 };
 render()
}
function drawClue72(c,i,answer,t){
 const g=c.getContext('2d'),mint='#86ffed',gold='#ffcd73',ink='#102844';
 g.clearRect(0,0,512,384);g.save();g.translate(256,192);
 g.lineJoin=g.lineCap='round';g.lineWidth=7;g.textAlign='center';g.textBaseline='middle';
 const wave=6*Math.sin(2.4*t);
 function line(col,...p){g.strokeStyle=col;g.beginPath();g.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);g.stroke()}
 function box(x,y,w,h,col){g.fillStyle=ink;g.strokeStyle=col;g.beginPath();g.roundRect(x,y,w,h,17);g.fill();g.stroke()}
 function word(s,y,col,size=35){g.fillStyle=col;g.font='bold '+size+'px sans-serif';g.fillText(s,0,y)}
 g.shadowColor='#40d6f6';g.shadowBlur=13;
 if(i===0){
  box(-170,-110,340,197,mint);line(mint,0,88,0,124);line(mint,-68,125,68,125);
  if(answer){word('Signed out',-12,mint,42)}
  else{word('●  ●  ●  ●',-46,gold);line(gold,-56+wave,24,60+wave,24,33+wave,-1);line(gold,60+wave,24,33+wave,49)}
 }else if(i===1){
  box(-177,-100,354,212,mint);line(mint,-171,-91,0,29,171,-91);line(mint,-161,98,-65,-9);line(mint,161,98,65,-9);
  g.translate(0,-49+wave);box(-104,-63,208,100,answer?gold:mint);word('05:00',-9,gold,50)
 }else if(i===2){
  g.translate(0,wave);box(-140,-145,280,301,mint);
  line(mint,-116,41,-35,-47,2,-8,41,-39,115,41,-116,41);g.beginPath();g.fillStyle=gold;g.arc(69,-81,22,0,2*Math.PI);g.fill();
  word(answer?'Drawn by Asha':'Drawn by …',98,gold,30)
 }else{
  box(-138,-99,276,193,mint);box(-64,-131,128,32,mint);
  g.strokeStyle=gold;g.beginPath();g.arc(0,0,61+wave*.48,0,2*Math.PI);g.stroke();
  word(answer?'Ask first':'Share?',143,gold,39)
 }
 g.restore()
}

function roomView({photo=-1,unavailable=false,pick='',overview=false,launchMode='',restoring=false}={}){
 if(photo<0&&!unavailable)return walkView(overview,launchMode,restoring);
 const i=Math.max(0,photo),{url,name:caption,alt}=gallery[i],ex=exhibits.find(r=>r[0]===pick);
 const galleryLinks=album69.map(item=>chip(pic(item.url,'')+esc(item.name),'photo:'+gallery.indexOf(item),item===gallery[i])).join('');
 const shortcuts=exhibits.map(([key,title],j)=>chip('<small>0'+(j+1)+'</small>'+title,'pick:'+key,key===pick)).join('');
 let details='';
 if(ex){
  if(ex[2])details=gameBtn(ex[2],'Play activity')+docBtn(ex[3],1,'Materials');
  else if(pick==='boards')details=button('Review objectives','open:assess','xs-primary');
  else if(pick==='screen')details=button('Explore material design','open:making','xs-primary');
  else if(pick==='laptop')details=goto('exhibition-video','Watch the montage')+games.filter(g=>!cardIds[g.id]).map(g=>gameBtn(g.id)).join('');
  details=voice(pick)+'<div class="xs-row">'+details+'</div>'
 }
 const nav=button(iconSVG('back'),'prev','xs-tool','Previous photograph')+button(iconSVG('back'),'next','xs-tool xs-right','Next photograph');
 const controls='<label>Zoom <input type="range" min="100" max="300" value="100" id="xs-zoom"></label>'+tool('redo','reset','Reset view');
 const ret=unavailable?button('Retry 3D','open:room','xs-link'):button('Overview','overview','xs-link')+button(roomMemory?'Return to room':'Walk inside','open:room','xs-primary');
 show('<div class="xs-room xs-album"><section class="xs-area">'+feature('Photograph '+(gallery[i].position+1)+' of '+gallery.length,caption)+
 '<div class="xs-cam">'+pic(url,alt,'xs-gallery')+'</div><div class="xs-controls">'+nav+controls+(unavailable?'':button('Step into 3D','match:'+(i+1),'xs-primary'))+ret+'</div></section>'+
 '<aside class="xs-side"><div class="xs-caption">'+actorBox()+tag('Individual Study Kit Display')+'<h3>'+(ex?ex[1]:'Exhibition photographs')+'</h3>'+
 (unavailable?'<p>3D is unavailable in this browser. You can still explore the photographs and lesson materials here.</p>':'')+details+'</div>'+
 '<div class="xs-list">'+galleryLinks+'</div><hr>'+'<div class="xs-tools-label">'+tag('Teaching materials')+'</div>'+'<div class="xs-library">'+(unavailable?button('Open desk drawer','desk72','xs-chip'):'')+shortcuts+'</div></aside></div>');
 const cam=q('.xs-cam'),image=q('.xs-gallery'),slider=q('#xs-zoom');
 // Scroll only the thumbnail column. Leave teaching material details in view.
 const side=q('.xs-album .xs-side'),activePhoto=q('.xs-list .is-on');
 if(!ex&&!unavailable&&activePhoto&&side.scrollHeight>side.clientHeight){
  const photoRect=activePhoto.getBoundingClientRect(),panelRect=side.getBoundingClientRect();
  if(photoRect.bottom>panelRect.bottom-8)side.scrollTop=photoRect.top-panelRect.top-(side.clientHeight-photoRect.height)/2
 }
 let x=0,y=0,mag=1,drag;
 function pan(){
  const w=cam.clientWidth,h=cam.clientHeight,fit=Math.min(w/(image.naturalWidth||w),h/(image.naturalHeight||h));
  const limX=Math.max(0,((image.naturalWidth||w)*fit*mag-w)/2),limY=Math.max(0,((image.naturalHeight||h)*fit*mag-h)/2);
  x=cl(x,-limX,limX);y=cl(y,-limY,limY);image.style.transform='translate('+x+'px,'+y+'px) scale('+mag+')'
 }
 on(slider,'input',()=>{mag=+slider.value/100;pan()});
 on(window,'resize',pan);on(image,'load',pan);
 on(cam,'pointerdown',e=>{drag=[e.pointerId,e.clientX-x,e.clientY-y];cam.setPointerCapture(e.pointerId)});
 on(cam,'pointermove',e=>{if(drag&&e.pointerId===drag[0]){x=e.clientX-drag[1];y=e.clientY-drag[2];pan()}});
 on(cam,'lostpointercapture',()=>drag=null);
 handle=(a,k)=>{
  if(a==='desk72'){
   if(q('.album72'))return;
   const panel=document.createElement('section'),album=q('.xs-album'),trigger=document.activeElement;
   album.inert=true;panel.className='album72';panel.setAttribute('aria-label','Desk drawer');
   panel.innerHTML='<button type="button" class="v67-back">‹ Photographs</button><canvas width="512" height="384" aria-hidden="true"></canvas><section class="desk72"></section>';
   q('.xs-view').append(panel);
   let draw=null,raf=0,last=-1;
   const canvas=panel.querySelector('canvas'),back=panel.querySelector('button');
   const priorBack=goBack,priorLine=spoken;
   const close=()=>{
    cancelAnimationFrame(raf);panel.remove();album.inert=false;hushStudio();spoken=priorLine;
    goBack=priorBack;trigger?.focus({preventScroll:true})
   };
   goBack=close;back.onclick=close;back.focus({preventScroll:true});
   panel.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}};
   function tick(t){
    if(!panel.isConnected)return;
    if(!exitPrompt.open&&t-last>55){last=t;draw(canvas,t*.001)}
    raf=requestAnimationFrame(tick)
   }
   deskCards72(panel.querySelector('.desk72'),fn=>{draw=fn;draw(canvas,0)},line=>speak('@'+line),close);
   if(!reducedMotion.matches)raf=requestAnimationFrame(tick);
   return
  }
  if(a==='match')return opening('room',{launchMode:'match'+k});
  if(a==='pick')opening('room',{unavailable,pick:k,photo:({dice:1,wheel:1,bag:1,truth:1,boards:0,screen:4,laptop:4})[k]});
  if(a==='photo'||a==='prev'||a==='next')opening('room',{unavailable,photo:a==='photo'?+k:stepPhoto69(i,a==='prev'?-1:1)});
  if(a==='overview')opening('room',{overview:true});
  if(a==='reset'){mag=1;x=y=0;slider.value=100;pan()}
 };
 if(!unavailable)goBack=()=>opening('room');
 if(ex||unavailable)speak(pick||'room');
 step=t=>actor({action:source?'Talk':t<1.6?'Wave':'Idle',turn:-.22})
}

const decisions=[
 ['A team answers together', 'Roll and Decide', 'roll-web',[
 ['Move to the next picture','The group keeps moving, but the same voice may speak for everyone.'],
 ['Pause, then ask one pupil for a reason','Everyone has thinking time. One explanation tells you what that pupil understood.'],
 ['Ask the team to repeat the answer','You can hear agreement. You still need to find out how each pupil decided.']
 ],'supervisor-feedback',0,'reflection-1-4'],
 ['Who gets a turn?', 'Hallway Dash','hallway-dash',[
 ['Let a confident reader take the turn','The game continues, but the student who needed support loses a chance to decide.'],
 ['Read the message and supply the answer','The student hears the message. The teacher still makes the decision.'],
 ['Play the audio and let the student decide','The words are accessible and the decision still belongs to the student.']
 ],'game-practice',2,'reflection-2-3'],
 ['Two very similar posters','Credit Detective','credit-detective',[
 ['Ask which clue supports the choice','The pupil has to connect the verdict to the evidence.'],
 ['Check only the name they picked','A correct guess and a careful investigation can give the same answer.'],
 ['Ask which poster looks better','That reveals a preference. It does little to establish who created the work.']
 ],'reflection-3-3',0,'reflection-3-4'],
 ['The final points appear','Knock Knock','knock-knock-game',[
 ['Announce the team with the most points','A score can show participation. It cannot tell you why a pupil refused a request.'],
 ['Ask which right their choice protects','An individual explanation connects a decision at the door to a digital right.'],
 ['Replay the final door for the whole team','Repetition gives practice. A pupil can still rely on someone else to answer.']
 ],'reflection-4-4',0,'reflection-4-3']
];
function changeView({round=1}={}){
 const [name,task,id,options,ref,idx,more]=decisions[round-1],quote=study.rows.filter(r=>r[0]===ref)[idx][4];
 const line='choice'+round;
 const scene='<div class="xs-scene">'+pic(visual(id),task)+'<div class="xs-audience">'+[1,2,3,4,5].map(n=>'<i></i>').join('')+'</div>'+actorBox()+'<span class="xs-still">Ⅱ &nbsp; '+task+'</span></div>';
 show(wrap(feature('Teaching decisions   /   Lesson '+round,name,tabs(round,'round'))+'<div class="xs-split">'+scene+'<div class="xs-decision">'+voice(line)+'<div class="xs-picks">'+options.map(([s],i)=>button('<i>'+String.fromCharCode(65+i)+'</i>'+esc(s),'answer:'+i)).join('')+'</div><div class="xs-result" aria-live="polite"></div></div></div>'));
 let answered=false;
 const timer=setTimeout(()=>{if(!answered)speak(line)},1250);disposers.push(()=>clearTimeout(timer));
 handle=(a,k,m,b)=>{
  if(a==='round')return opening('change',{round:+k});
  if(a==='answer'){
   answered=true;hushStudio();clearTimeout(timer);
   qa('.xs-picks button').forEach(n=>n.classList.toggle('is-on',n===b));
   q('.xs-result').innerHTML='<p>'+esc(options[k][1])+'</p>'+button('See what Kelvin did','reveal','xs-primary');
   q('.xs-result').scrollIntoView({block:'nearest',behavior:'smooth'})
  }
  if(a==='reveal'){
   q('.xs-decision').innerHTML=tag('From the study')+voice('reveal'+round)+'<blockquote>'+esc(quote)+'</blockquote><div class="xs-row">'+goto(ref,'Open source')+goto(more,'Read reflection')+button(round===4?'Explore the lessons':'Next decision →',round===4?'open:lesson':'round:'+(round+1),'xs-primary')+'</div>';
   q('.xs-decision').scrollIntoView({block:'nearest',behavior:'smooth'});speak('reveal'+round);
   q('.xs-decision button').focus({preventScroll:true})
  }
 };
 step=t=>actor({action:t<1.3?'Point':answered?source?'Talk':'Nod':'Think',pointHeight:.35});
}

// Lesson, objective, plan stage, illustrated page, activity, supporting document, reflection.
const evidence=[null,[
 ['Digital citizenship',1,6,null,'handout-1','reflection-1-1'],
 ['Recognise safe choices',3,31,'roll-web','picture-board','reflection-1-2'],
 ['Advise the characters',4,32,'cybertown','picture-cards','reflection-1-2']
],[
 ['Recognise cyberbullying',2,17,null,'handout-2','reflection-2-1'],
 ['Read the warning signs',3,25,'scam-web','scam-tickets','reflection-2-2'],
 ['Choose three safe steps',4,28,'hallway-dash','handout-2','reflection-2-3']
],[
 ['Use creative work responsibly',2,27,'mystery-web','mystery-cards','reflection-3-2'],
 ['Identify and credit a creator',3,39,'credit-detective','handout-3','reflection-3-3']
],[
 ['Correct a false statement',2,28,'true-false-web','true-false-cards','reflection-4-2'],
 ['Protect a digital right',3,42,'knock-knock-game','review-4','reflection-4-3']
]];
const practice=[null,[
 [14,'A friend needs your password for a game. What do you do?',['Send it once','Keep it private'],1,'A password lets someone act as you. Even a friend should use their own account.'],
 [18,'A stranger sends a friend request. What is the safer choice?',['Decline the request','Accept to find out who it is'],0,'The account may belong to someone other than the person in the picture.'],
 [22,'Someone asks for your home address in a public chat.',['Post it for a minute','Keep it out of the chat'],1,'A public message can be saved or forwarded. Your address is private.'],
 [24,'You are unsure what information a website needs.',['Ask a parent or teacher','Fill in every box'],0,'A trusted adult can help you decide what is safe to share.']
],[
 [17,'Mean messages arrive every day. What is happening?',['Cyberbullying','A friendly disagreement'],0,'Repeated hurtful messages are a warning sign. Save the evidence and tell a trusted adult.'],
 [23,'A classmate politely disagrees with your comment. Is this cyberbullying?',['Yes','No'],1,'People can disagree respectfully. Look at what was said and how it was said.'],
 [12,'“Log in now or lose your account!” A link leads to an unfamiliar page.',['Follow the link','Check through the official app'],1,'Urgency and an unfamiliar sign-in link are signs of phishing. Avoid the link.'],
 [27,'A message offers a free phone in exchange for a fee. What do you do?',['Stop, check and tell a trusted adult','Pay before the offer ends'],0,'A prize that requires payment is a warning sign. Do not send money.']
],[
 [30,'Sasha wants Joel’s drawing for a poster. What comes first?',['Ask Joel for permission','Write her own name on it'],0,'Joel made the drawing. Sasha should ask to use it and credit him if he agrees.'],
 [31,'The photographer gave permission. What belongs beside the photograph?',['Only the slide number','A credit naming the photographer'],1,'Permission allows use. Credit tells the audience who did the work.'],
 [35,'Tyrone wants to claim a video he found. What can he do instead?',['Remove the original title','Make his own video'],1,'Removing a title does not change who made a video. He can create one of his own.'],
 [40,'The first signed sketch belongs to Ana. A page called Art Club reposted it. Who gets the drawing credit?',['Drawing by Ana','Drawing by Art Club'],0,'The earliest signed sketch identifies the creator. The page shared the work.']
],[
 [30,'Checking a picture before sharing helps prevent false information from spreading.',['True','False'],0,'Check the source and look for the same information in another trustworthy place.'],
 [31,'It is fine to give a best friend your password.',['True','False'],1,'Keep your password private to protect your account.'],
 [32,'I should ask permission before posting a photo of someone.',['True','False'],0,'Asking first respects the other person’s right to privacy.'],
 [41,'It is fine to join in when others post mean comments.',['True','False'],1,'Respect the right to a safe online space. Avoid sharing hurtful comments and get help.']
]];
const rounds=[null,...lessons.map(()=>[])];
function lessonView({n=lessonNo,teacher=false,objective=0}={}){
 lessonNo=n;
 const top=feature('Lesson practice',lessons[n-1].name,tabs(n)+'<div class="xs-row xs-switch">'+chip('Student','student',!teacher)+chip('Teacher','teacher',teacher)+'</div>');
 if(teacher)return assessView({n,objective,top});
 const picks=rounds[n],audioKey=n+String(picks.length),total=picks.filter(Boolean).length,done=picks.length===practice[n].length;
 const game=evidence[n].at(-1)[3],side=done?'<div>'+tag('Practice complete')+'<h3>'+total+' / '+picks.length+' correct</h3>'+voice('done')+'<div class="xs-row">'+gameBtn(game)+button('Try again','again','xs-link')+button('Next lesson →','lesson:'+(n%4+1),'xs-link')+'</div></div>':'<div class="xs-activity" aria-live="polite"></div>';
 show(wrap(top+'<div class="xs-split"><div class="xs-slide">'+stage('slides-'+n,done?1:practice[n][picks.length][0],actorBox())+(!done?voice('student'+n):'')+'</div>'+cardWrap(side)+'</div>'));
 let answered=false,correct=false;
 if(!done){
  const [p,prompt,opts,key,why]=practice[n][picks.length];
  q('.xs-activity').innerHTML='<div class="xs-turn">'+tag('Turn '+(picks.length+1)+' / 4　 ·　 '+total+' pts')+hear('question'+audioKey,'Listen')+'</div>'+'<h3>'+esc(prompt)+'</h3><div class="xs-picks">'+opts.map((v,i)=>button('<i>'+String.fromCharCode(65+i)+'</i>'+esc(v),'pick:'+i)).join('')+'</div><div class="xs-result"></div>';
 }
 speak(done?'done':!picks.length?'student'+n:'');
 step=t=>actor({action:done?'Cheer':answered?correct?'Nod':'Think':t%6<2?'Point':'Idle',pointHeight:.64});
 handle=(a,k,m,b)=>{
  if(a==='teacher'||a==='student')return opening('lesson',{n,teacher:a==='teacher'});
  if(a==='lesson')return opening('lesson',{n:+k});
  if(a==='again'){rounds[n]=[];return opening('lesson',{n})}
  if(a==='next')return opening('lesson',{n});
  if(a==='pick'&&!answered&&!done){
   answered=true;const row=practice[n][picks.length];correct=+k===row[3];picks.push(correct);hushStudio();
   qa('.xs-picks button').forEach((el,i)=>{el.disabled=true;if(i===row[3])el.classList.add('is-on');else if(b===el)el.classList.add('is-miss')});
   const encourage=!correct&&picks.at(-2)===false;
   if(encourage)speak('encourage');else if(spoken==='question'+audioKey)speak('why'+audioKey);
   q('.xs-result').innerHTML='<p><strong>'+(correct?'Correct · +1 point':'Look again')+'</strong>　'+esc(row[4])+'</p>'+(encourage?voice('encourage'):'')+'<div class="xs-row">'+hear('why'+audioKey,'Hear why')+button(picks.length===4?'View result':'Next turn →','next','xs-primary')+'</div>';
   q('[data-do="next"]').focus({preventScroll:true});q('.xs-result').scrollIntoView({block:'nearest',behavior:'smooth'})
  }
 }
}
function assessView({n=lessonNo,objective=0,top=''}={}){
 lessonNo=n;const p=study.plans[n],rows=evidence[n],teacher=!!top;
 const [title,i,page,g,d,reflection]=rows[objective],part=p.stages[i],check=p.stages.at(-1),plan='plan-'+n;
 const heads=top||feature('Lesson evidence   /   10 objectives',lessons[n-1].name,tabs(n));
 const left=tag('Lesson '+n+'  /  Objectives')+'<div class="xs-picks">'+rows.map(([name],i)=>chip('<i>0'+(i+1)+'</i>'+name,'objective:'+i,i===objective)).join('')+'</div>'+
 stage('slides-'+n,page)+docBtn('slides-'+n,page,'View slide '+page);
 const detail=tag('Objective '+(objective+1)+'   /   '+title)+'<h3>'+esc(p.objectives[objective])+'</h3><div class="xs-row">'+docBtn(plan,p.pages[objective],'Plan · p. '+p.pages[objective])+docBtn(d,1,'Supporting material')+(g?gameBtn(g):'')+'</div>'+
 '<h4>'+esc(part[0])+' · '+part[1]+' minutes</h4><p>'+esc(part[2])+'</p><h4>Student activity</h4><p>'+esc(part[3])+'</p>'+docBtn(plan,part[4],'Activity · p. '+part[4])+
 '<h4>Assessment and evaluation</h4><p>'+esc(p.exam)+'</p><h4>Concluding check</h4><p>'+esc(check[2])+'</p><div class="xs-row">'+docBtn(plan,check[4],'Conclusion · p. '+check[4])+goto(reflection,'Lesson reflection')+goto('reflection-'+n+'-4','Evaluation and next steps')+goto('film-'+n,'Teaching materials on film')+'</div>';
 show(wrap(heads+'<div class="xs-split xs-evidence"><aside>'+left+(teacher?voice('teacher'):'')+'</aside>'+cardWrap(detail)+'</div>'));
 if(teacher&&objective===0)speak('teacher');
 handle=(a,k)=>{
  if(a==='student')return opening('lesson',{n});
  if(a==='lesson'||a==='objective')opening(teacher?'lesson':'assess',{n:a==='lesson'?+k:n,objective:a==='objective'?+k:0,teacher})
 }
}

const historyRows=[
 ['Lesson 1',0,39,'5 Oct','13 Nov','Picture cards','Revised slides',1],
 ['Lesson 2',9,40,'14 Oct','23 Nov','Message cards','Student handout',2],
 ['Lesson 3',14,38,'19 Oct','26 Nov','Mystery Bag cards','Student handout',3],
 ['Lesson 4',17,35,'22 Oct','26 Nov','True or False cards','Revised slides',4],
 ['ClassQuest',4,34,'9 Oct','12 Nov','Early tracker','Revised tracker',0]
];
function timeline(selected=-1){
 return '<div class="xs-timeline">'+tag('5 Oct – 26 Nov 2026   /   52 days')+historyRows.map(([name,start,days],i)=>button('<span>'+name+'</span><span class="xs-track"><i style="margin-left:'+start/52*100+'%;width:'+days/52*100+'%">'+days+' days</i></span>','period:'+i,i===selected?'is-on':'')).join('')+'</div>'
}
const comparePairs=[
 ['Opening',1,1],['Definition',5,6],['Password',11,14],['Privacy',15,22],['CyberTown',21,32],['Quick check',23,34]
];
function makingView({index=0,pair=0,watch=false}={}){
 const [name,start,days,from,to,first,last,n]=historyRows[index];
 const clip=catalog.videos.find(v=>!v.supporting&&v.lesson===n),[caption,early,final]=comparePairs[pair];
 const clipName=clip.title.replace(/^Making /,'Designing ');
 if(watch){
  goBack=()=>opening('making',{index,pair});
  show(wrap(feature('Material design   /   '+name,clipName)+'<video class="xs-movie" playsinline controls preload="metadata" poster="'+clip.poster+'" src="'+clip.video+'">'+(clip.captions&&location.protocol!=='file:'?'<track src="'+clip.captions+'" kind="captions" srclang="en" label="English">':'')+'</video>'+button('Back to the timeline','back','xs-link')));
  const v=q('video');v.play().catch(()=>{});return
 }
 const left=timeline(index)+cardWrap(tag(name+'   /   '+days+' days')+'<p>'+from+' · '+first+'<br>'+to+' · '+last+'</p>'+button(iconSVG('play')+esc(clipName),'film','xs-primary')+'<div class="xs-row">'+goto('construction-timeline','Full record')+(n?goto('film-'+n,'More footage'):goto('making-tracker','How it worked'))+'</div>');
 const right='<div class="xs-compare">'+tag('Lesson 1   /   '+caption+'   /   Slide comparison')+'<div class="xs-scrub">'+pic(pageURL('slides-1',final),'Revised slide')+pic(pageURL('slides-1-basic',early),'Earlier slide','xs-before')+'<i></i><input aria-label="Reveal earlier or revised slide" type="range" min="0" max="100" value="0" aria-valuetext="Revised slide"></div><div class="xs-row xs-labels">'+docBtn('slides-1-basic',early,'Earlier slide '+early)+docBtn('slides-1',final,'Revised slide '+final)+'</div><div class="xs-row">'+comparePairs.map(([title],i)=>chip(title,'pair:'+i,i===pair)).join('')+'</div>'+voice('making')+'</div>';
 show(wrap(feature('Material design','How the teaching materials evolved')+'<div class="xs-split xs-making"><div>'+left+'</div>'+right+'</div>'));
 on(q('.xs-scrub input'),'input',e=>{
  const pct=+e.target.value;
  q('.xs-scrub').style.setProperty('--split',pct+'%');
  e.target.setAttribute('aria-valuetext',pct===0?'Revised slide':pct===100?'Earlier slide':pct+'% earlier slide')
 });
 if(index===0&&pair===0)speak('making');
 handle=(a,k)=>{
  if(a==='period'||a==='pair'||a==='film'){
   const savedTop=body.scrollTop;
   opening('making',{index:a==='period'?+k:index,pair:a==='pair'?+k:pair,watch:a==='film'});
   if(a!=='film'){
    body.scrollTop=savedTop;
    const btn=q('[data-do="'+a+':'+k+'"]');btn?.focus({preventScroll:true});
    if(a==='period'&&innerWidth<800)q('.xs-making .xs-card')?.scrollIntoView({block:'nearest',behavior:reducedMotion.matches?'instant':'smooth'})
   }
  }
 }
}

const saved=key=>{try{return JSON.parse(localStorage.getItem('ks.study.'+key))}catch{return null}};
function remember(k,v){try{localStorage.setItem('ks.study.'+k,JSON.stringify(v))}catch{}}
const complete=new Set(Array.isArray(saved('read'))?saved('read').filter(n=>[1,2,3,4,5].includes(n)):[]);
let noticeTimer,readerTimer,readingStart=0,queue=[],resume=saved('bookmark'),track=false;
const banner=document.createElement('div');banner.className='studio-note';banner.setAttribute('role','status');banner.hidden=true;document.body.append(banner);
function resumeButton(){
 const prev=document.querySelector('.studio-resume');if(prev)prev.remove();
 if(!resume||!el(resume.id)||!/^chapter-[1-5]$/.test(resume.chapter))return;
 const host=document.querySelector('.studio-access'),button=document.createElement('button');
 button.textContent='Resume Chapter '+resume.chapter.slice(-1)+' →';button.className='studio-start studio-resume';host.append(button);
 button.onclick=()=>{const place=resume;kb.go(place.id);
  setTimeout(()=>{if(activePage.id===place.chapter)scrollTo({top:Math.max(0,el(place.id).getBoundingClientRect().top+scrollY+place.offset-chapterTop()-12),behavior:'instant'})},650)}
}
function checkRead(){
 if(!track||document.hidden||box.open||kb.busy()||document.body.classList.contains('kb-guided')||now()-readingStart<1.5)return;
 const n=+activePage.id.slice(-1),target=chapterTop()+12;
 const section=[...activePage.querySelectorAll('.topic[id],section[id],.page-head')].filter(x=>x===activePage||!x.closest('.resource-lesson')).filter(x=>x.offsetHeight&&x.getBoundingClientRect().top<=target+90).pop()||activePage;
 const node=section.id?section:activePage;
 resume={chapter:activePage.id,id:node.id,offset:target-node.getBoundingClientRect().top};
 if(scrollY>100||!saved('bookmark'))remember('bookmark',resume);
 const end=activePage.querySelector('.pager');
 if(end&&end.getBoundingClientRect().top<innerHeight-5&&!complete.has(n)){
  complete.add(n);remember('read',[...complete]);
  if(complete.size===5)signal('complete')
 }
}
function readLater(){clearTimeout(readerTimer);if(track)readerTimer=setTimeout(checkRead,330)}
function page(){
 field67.pageChange();
 planRoom();readingStart=now();track=/^chapter-[1-5]$/.test(activePage.id);
 if(activePage.id==='home'){resume=saved('bookmark');resumeButton()}
 setTimeout(checkRead,2000)
}
// A device-local record of exhibit IDs. No chat text, pupil names or answers.
const field67=(()=>{
 const storageKey='ks.exhibit.journal.67',keys=['','roll','scam','mystery','true-false'];
 const partners=['','cybertown','hallway-dash','credit-detective','knock-knock-game'];
 const gameNames=['','CyberTown','Hallway Dash','Credit Detective','Knock Knock'];
 const ideas=['','which action keeps personal information safe','what makes a message suspicious','who created the work and how to credit them','which right a responsible action protects'];
 const name=n=>exhibits[n-1][1];
 let data={},local=true;
 try{data=JSON.parse(localStorage.getItem(storageKey))||{};if(typeof data!=='object'||Array.isArray(data))data={}}catch{local=false}
 function profile(){if(!data.personal||typeof data.personal!=='object'||Array.isArray(data.personal))data.personal={};return data.personal}
 function note(k){if(data.off)return;const d=profile();d[k]=Math.min(9999,(Number(d[k])||0)+1);save()}
 function resetNote(k){delete profile()[k];save()}
 function greeting(){
  if(data.off)return 'Visit memory is off.';
  const p=profile(),vis=Number(p.visits)||0;
  const list=[1,2,3,4].sort((a,b)=>(p['lesson'+b]||0)-(p['lesson'+a]||0));
  const n=list[0],top=p['lesson'+n]||0;
  const usual=top>=2&&top>(p['lesson'+list[1]]||0)?' You’ve visited Lesson '+n+' most often.':'';
  const extra=p.unplug>1?' I’m keeping an eye on that video plug.':p.caught>1?' I really was reading this time.':p.sketch?' My initials are still on the board.':'';
  return (vis>1?'Welcome back. This is visit '+vis+'.':vis?'I remember your first visit to the exhibition.':'I’ll remember which lessons you return to.')+usual+extra
 }

 const valid=x=>typeof x==='string'&&/^[1-4]-\d{1,2}$/.test(x);
 data.cards=Array.isArray(data.cards)?[...new Set(data.cards.filter(valid))].slice(-49):[];
 data.log=Array.isArray(data.log)?[...new Set(data.log.filter(x=>typeof x==='string'&&/^(game|kit|chapter|hear|build|trip|life|power)[1-5]$/.test(x)))].slice(-30):[];
 if(data.off){data.log=[];data.personal={}}
 function save(){
  try{localStorage.setItem(storageKey,JSON.stringify(data));local=true}catch{local=false}
  badge()
 }
 function mark(id){
  if(data.off||data.log.at(-1)===id)return;
  if(/^(kit|game)[1-4]$/.test(id))note('lesson'+id.at(-1));
  data.log=data.log.filter(x=>x!==id).concat(id).slice(-30);save()
 }
 function pair(n){return !data.off&&data.log.includes('game'+n)&&data.log.includes('kit'+n)}
 function clue(n){
  if(pair(n))return 'You’ve explored '+gameNames[n]+' and '+name(n)+'. In both activities, the question is '+ideas[n]+'.';
  if(data.log.includes('game'+n))return 'Remember '+gameNames[n]+'? With '+name(n)+', look for '+ideas[n]+'.';
  if(data.log.includes('kit'+n))return 'You saw '+name(n)+' in the display. Try the same idea in '+gameNames[n]+'.';
  return ''
 }
 function label(x){const n=+x.slice(-1);return ({chapter:'Chapter '+n,game:gameNames[n],kit:n<=4?name(n):'',hear:'Listen first',build:'Exhibition setup',trip:'Screen adventure',life:'After hours',power:'Classroom'})[x.slice(0,-1)]}
 function recall(){
  if(data.off)return 'My visit memory is off. You can switch it back on in My visits.';
  const p=[...data.log].reverse().filter(k=>/^(kit|game)/.test(k)).map(k=>+k.slice(-1)).find(pair);
  return (p?clue(p)+' ':'')+(data.log.length?'Your latest stops were '+data.log.slice(-4).map(label).join(' → ')+'.':'Explore a chapter or try a classroom activity and I’ll remember it here.')
 }
 function reply(v){
  const t=v.toLowerCase().replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
  if(/\b(?:my favou?rite|my most visited|which lesson (?:have i|do i).*(?:most|often)|(?:how many|which|what) (?:different )?lessons (?:did|have|do) i (?:visit|explor|open|play|tried|try))/.test(t)){
   if(data.off)return 'Visit memory is off. You can enable it under My visits in Chapter 3.';
   const history=profile(),ls=[1,2,3,4].filter(i=>history['lesson'+i]);
   if(!ls.length)return 'I haven’t recorded a lesson activity on this device yet.';
   const counts=ls.map(i=>history['lesson'+i]),most=ls.filter(i=>history['lesson'+i]===Math.max(...counts));
   if(/favou?rite|most|often/.test(t)){
    if(most.length>1)return 'Lessons '+most.join(' and ')+' are tied for the most activity visits on this device.';
    return 'You’ve opened activities from Lesson '+most[0]+' most often here. I can’t tell which lesson you like best from visits alone.'
   }
   return 'You’ve explored activities from '+ls.length+' of the four lessons on this device. '+ls.map(i=>'Lesson '+i+' · '+name(i)).join(', ')+'.'
  }
  if(/\b(remember me|what do you know about me|how (often|many times) (do|did|have) i (?:visit|return|come|enter|open)(?:ed)?(?: (?:the |this )?(?:room|exhibition|display))?$|how many visits (?:do i have|have i made))\b/.test(t))return greeting();
  if(/\b(what (?:do you remember|have i (seen|done|tried|played|visited|explored))|my (history|visit|progress)|where (?:was i|did i (?:go|stop|leave off))|remember me|remember what)\b/i.test(v))return recall()+(data.off?'':' '+greeting());
  if(/\b(my (?:kit|bag|inventory|cards|collection)|what (?:did i (?:collect|save|pick up)|am i carrying))\b/i.test(v))return data.cards.length?'You’re carrying '+data.cards.map(k=>name(+k[0])+' card '+(+k.slice(2)+1)).join(', ')+'. Open My kit in Chapter 3 to examine them.':'Pick up a card in the 3D exhibition and select Keep a copy. I’ll carry it into Chapter 3.';
  return ''
 }
 const card=k=>window.cardSets?.[keys[+k[0]]]?.cards[+k.slice(2)];
 let icon;
 function badge(){
  const hero=document.getElementById('kb-walker'),k=data.cards.at(-1),it=k&&card(k);
  document.querySelectorAll('[data-studio="pocket"]').forEach(b=>b.dataset.count=data.cards.length||'');
  if(!hero||!it||activePage.id!=='chapter-3'){icon?.remove();icon=null;return}
  if(!icon){icon=document.createElement('img');icon.className='v67-carry';icon.alt='';hero.append(icon)}
  icon.src='assets/games/'+it.image
 }
 function pageChange(){
  if(/^chapter-[1-5]$/.test(activePage.id))mark('chapter'+activePage.id.slice(-1));
  if(activePage.id==='chapter-3'&&data.cards.length&&!window.cardSets)requestDeck().then(badge).catch(()=>{});
  badge()
 }
 function toggle(k){
  if(data.cards.includes(k))data.cards=data.cards.filter(t=>t!==k);
  else if(card(k))data.cards.push(k);
  save();siteSound.cue('cards',1,.38)
 }
 function keep(n,i){const k=n+'-'+i;return '<button type="button" class="v67-keep" data-keep="'+k+'" aria-pressed="'+data.cards.includes(k)+'">'+(data.cards.includes(k)?'✓ In my kit · Return':'+ Keep a copy')+'</button>'}
 function keepClick(e){
  const b=e.target.closest('[data-keep]');if(!b)return;
  const k=b.dataset.keep;toggle(k);b.textContent=data.cards.includes(k)?'✓ In my kit · Return':'+ Keep a copy';b.setAttribute('aria-pressed',data.cards.includes(k))
 }
 box.addEventListener('click',keepClick);
 function pocket({item,tab='kit',confirm=false,disable=false}={}){
  const log=tab==='visits',k=data.cards.includes(item)?item:data.cards.at(-1),it=k&&card(k),n=k?+k[0]:1;
  const tabs=chip('My kit  ·  '+data.cards.length,'switch:kit',!log)+chip('My visits','switch:visits',log);
  const trail=data.log.slice().reverse().map((v,i)=>'<div class="v67-entry"><b>'+String(data.log.length-i).padStart(2,'0')+'</b>'+esc(label(v))+'</div>').join('');
  const recent=log?recall():(it?(clue(n)||'Keep a copy here and take the original activity into your lesson.'):'Visit a lesson station in the exhibition. Pick up a card, then select “Keep a copy”.');
  const info='<aside class="v67-host">'+actorBox()+'<p>'+esc(recent)+'</p>'+button('Listen','recall','xs-link')+'</aside>';
  const reset=disable?'<p>Turning off memory will clear your room, chalk marks, visit history and personal preferences. Your saved cards will stay.</p>'+button('Turn off and clear','disable69','xs-primary')+button('Cancel','switch:visits','xs-link'):confirm?'<p>Clear the record of places visited on this browser? Room progress, chalk marks and personal preferences will also be cleared. Your saved cards will stay.</p>'+button('Clear visits','erase','xs-primary')+button('Cancel','switch:visits','xs-link'):button('Clear visits','confirm','xs-link');
  let panel=log?'<h3>On this device</h3><p>'+esc(greeting())+'</p><p>'+(data.off?'Visits and room changes are not being saved. You can still keep copies of cards.':!local?'Storage is unavailable. Changes last for this page only.':'KelloBot remembers visits, your saved room and chalk marks here. Your chat and answers stay out of this history.')+'</p><div class="xs-row">'+(confirm||disable?'':button(data.off?'Enable memory':'Turn memory off','privacy','xs-primary'))+reset+'</div>'+trail:
  it?'<div class="v67-selected">'+pic('assets/games/'+it.image,it.work||it.prompt)+'<section>'+tag('Lesson '+n+'  /  '+name(n))+'<h3>'+esc(it.prompt)+'</h3><details><summary>Check the answer</summary><p>'+esc(it.answer)+' · '+esc(it.response)+'</p></details><div class="xs-row">'+gameBtn(partners[n],'Try '+gameNames[n])+docBtn('plan-'+n,1,'Lesson plan')+button('Return copy','drop:'+k,'xs-link')+'</div></section></div><div class="v67-strip">'+data.cards.map(id=>chip('L'+id[0]+' · '+(+id.slice(2)+1),'item:'+id,id===k)).join('')+'</div>':'<h3>'+(k?'Opening the kit…':'Your kit is empty')+'</h3><p>Keep a picture, a ticket, a piece of creative work or a True or False statement. Your collection stays on this device.</p>'+goto('miscellaneous','Find the exhibition');
  show(wrap('<div class="v67-shell">'+tag('KelloBot  /  Field notes')+'<h2>My kit & visits</h2><div class="xs-row">'+tabs+'</div><div class="v67-pair">'+info+'<section class="v67-pane">'+panel+'</section></div></div>'));
  if(k&&!it&&!log){const here=q('.v67-shell');requestDeck().then(()=>{if(here.isConnected){data.cards=data.cards.filter(card);opening('pocket')}}).catch(()=>{if(here.isConnected)q('.v67-pane h3').textContent='The card files could not load. Reopen My kit to try again.'})}
  handle=(a,v)=>{
   if(a==='recall')return speak('@'+recent);
   if(a==='switch')opening('pocket',{tab:v});
   if(a==='item')opening('pocket',{item:v});
   if(a==='drop'){toggle(v);opening('pocket')}
   if(a==='confirm')opening('pocket',{tab,confirm:true});
   if(a==='privacy'&&!data.off)return opening('pocket',{tab,disable:true});
   if(a==='privacy'||a==='disable69'||a==='erase'){if(a!=='erase')data.off=a==='disable69';data.log=[];data.personal={};wipe68();save();opening('pocket',{tab})}
  };
  step=t=>actor({action:source?'Talk':t<2?'Wave':'Read'})
 }
 return {disabled:()=>!!data.off,profile,note,resetNote,greeting,pocket,pageChange,mark,clue,reply,keep,toggle,card,badge,has:v=>data.cards.includes(v),seen:v=>data.log.includes(v),game(id){const i=partners.indexOf(id);if(i>0)mark('game'+i)},latest:()=>data.cards.at(-1)}
})();
// Branching practice. The quoted comparison is taken directly from the selected report passage.

// Use the same read-aloud clips and answers as the printed activity.
function hear67({round=0,points=0}={}){
 const no=[2,1,4,3][round];
 show(wrap('<section class="v67-shell">'+tag('Roll and Decide  /  Listening activity')+'<h2>Listen first</h2><div class="v67-loading">Opening the picture board…</div></section>'));
 const host=q('.v67-shell');
 requestDeck().then(()=>{
  if(!host.isConnected)return;
  const card=field67.card('1-'+(no-1)),x=q('.v67-loading');
  x.innerHTML='<div class="v67-two"><div class="v67-picture">'+pic('assets/games/'+card.image,'Illustration for picture '+no)+'<b>Picture '+no+'</b></div><section class="v67-pane">'+tag('Turn '+(round+1)+' of 4')+'<h3>Is this action safe?</h3><p>Use the picture and KelloBot’s voice. You can reveal the words at any time.</p><div class="xs-row">'+button(iconSVG('sound')+' Play recording','audio67','xs-primary')+button('Show words','trans67','xs-link')+'</div><p class="v67-text" hidden>'+esc(card.prompt)+'</p><div class="v67-answers" aria-live="polite">'+button('✓  Safe','rate67:Safe')+button('×  Unsafe','rate67:Unsafe')+'</div></section></div>';
  let answer=false;
  function read67(){
   const t=q('.v67-text');
   if(!kb.volume()){t.hidden=false;q('[data-do="trans67"]').textContent='Hide words';q('[data-do="audio67"]').textContent='Enable sound in Settings';return}
   if(source){hushStudio();return}
   muted=false;voiceUI();
   const msg=answer?card.response:card.prompt;
   speak('@'+msg,0,async ctx=>{
    const res=await fetch('assets/kellobot/roll-'+no+(answer?'-explain':'')+'.mp3');
    if(!res.ok)throw Error();return ctx.decodeAudioData(await res.arrayBuffer())
   }).then(()=>{if(!source&&host.isConnected&&!answer){t.hidden=false;q('[data-do="trans67"]').textContent='Hide words'}})
  }
  handle=(a,k,m,b)=>{
   if(a==='audio67')read67();
   if(a==='trans67'){const t=q('.v67-text');t.hidden=!t.hidden;b.textContent=t.hidden?'Show words':'Hide words'}
   if(a==='rate67'&&!answer){
    hushStudio();answer=true;spoken='';const right=k===card.answer;
    if(right)points++;
    const end=round===3;
    if(end)field67.mark('hear1');
    q('.v67-text').hidden=false;q('[data-do="trans67"]').hidden=true;
    q('[data-do="audio67"]').textContent='Listen to the explanation';
    const tip='Kelvin used read-aloud support so that a pupil could hear the prompt and still make the decision independently. The illustration gives the class something to point to when explaining an answer.';
    q('.v67-answers').innerHTML='<div>'+tag(right?'Correct · '+card.answer:'Look again · '+card.answer)+'<p>'+esc(card.response)+'</p>'+(end?'<h3>'+points+' of 4 correct</h3><p>'+tip+'</p>'+goto('reflection-2','Read Kelvin’s reflection'):'')+button(end?'Play again':'Next picture','next67','xs-primary')+'</div>';
    q('[data-do="next67"]').focus({preventScroll:true});if(end&&!muted)speak('@'+tip)
   }
   if(a==='next67')opening('hear67',round===3?{}:{round:round+1,points})
  }
 }).catch(()=>{if(host.isConnected)q('.v67-loading').innerHTML='<p>The picture board could not load.</p>'+button('Try again','open:hear67','xs-primary')})
}
function add67(s,links){
 const b=document.querySelector(s);if(!b)return;
 const d=document.createElement('div');d.className='v67-links';
 d.innerHTML=links.map(([key,title,svg])=>'<button type="button" class="studio-start" aria-haspopup="dialog" data-studio="'+key+'">'+iconSVG(svg)+title+'</button>').join('');
 b.after(d)
}

add67('[data-studio="lesson"]',[['hear67','Listen first','sound'],['pocket','My kit','kit']]);
add67('[data-studio="apartment"]',[['pocket','My kit & visits','kit']]);


onStartup();
function onStartup(){
 page();window.addEventListener('scroll',readLater,{passive:true});
 window.addEventListener('pagehide',checkRead);
 window.addEventListener('portfolio:move',()=>{if(box.open)close()});
}
function signal(kind){
 if(!queue.includes(kind))queue.push(kind);
 clearTimeout(noticeTimer);noticeTimer=setTimeout(deliver,180)
}
function deliver(){
 if(!queue.length)return;
 if(box.open||kb.busy()||document.hidden){noticeTimer=setTimeout(deliver,1300);return}
 const kind=queue.shift(),message=kind==='complete'?'All five chapters explored!':kind==='welcome'?'Welcome back.':lines.encourage;
 if(!kb.respond(kind==='complete'?'Cheer':kind==='welcome'?'Wave':'Nod')&&el('kb-mode').value==='roam'){queue.unshift(kind);noticeTimer=setTimeout(deliver,540);return}
 if(el('kb-mode').value!=='hide'){
  banner.textContent=message;banner.hidden=false;banner.classList.toggle('all-read',kind==='complete');
  if(kind==='complete')for(let n=0;n<22;n++){const dot=document.createElement('i');dot.style.setProperty('--theta',360*n/22+'deg');banner.append(dot)}
 }
 noticeTimer=setTimeout(()=>{banner.hidden=true;deliver()},4800)
}
// Receive only a correct / incorrect flag from the active lesson iframe.
function observeGame(frame,id){
 if(frame.isConnected)field67.game(id);
 if(!cardIds[id]&&!['cybertown','credit-detective','hallway-dash','knock-knock-game'].includes(id))return;
 let misses=0;
 function evaluate(e){
  if(!player.open||!frame.isConnected||e.source!==frame.contentWindow||(location.protocol!=='file:'&&e.origin!==location.origin)||e.data?.type!=='ks-practice'||typeof e.data.right!=='boolean')return;
  misses=e.data.right?0:misses+1;
  if(misses>=2){misses=0;signal('support')}
 }
 window.addEventListener('message',evaluate);
 player.addEventListener('close',()=>{
  window.removeEventListener('message',evaluate);
  if(queue.includes('support')&&box.open){
   queue=queue.filter(k=>k!=='support');const note=document.createElement('div');note.className='xs-help';note.textContent=lines.encourage;box.append(note);speak('encourage');setTimeout(()=>note.remove(),5100)
  }
 },{once:true})
}
// Exercises are isolated from the classroom frames. The source panel shows the functions actually in use.
function gameLab({tab=0}={}){
 const names=['Colour Wheel','Roll and Decide','Spin the Scam'];
 const game=['colour-wheel','roll-web','scam-web'][tab];
 show(wrap('<div class="nx-title">'+tag('Chapter 3  /  Game lab')+'<h2>Inside the games</h2><div class="xs-row">'+names.map((s,i)=>chip(s,'lab:'+i,tab===i)).join('')+'</div></div><div class="nx-lab"><section class="nx-stage"></section><section class="nx-console"><div class="nx-build"></div><div class="nx-details"></div><details class="nx-code"><summary>View running code</summary><pre><code></code></pre></details><div class="nx-bottom">'+gameBtn(game,'Play classroom game')+'<small>These experiments leave classroom settings and scores unchanged.</small></div></section></div>'));
 const display=q('.nx-stage'),build=q('.nx-build'),details=q('.nx-details'),sample=(...f)=>q('.nx-code code').textContent=f.map(v=>v.toString()).join('\n\n');
 const range=(id,name,low,high,value,inc=1)=>'<label class="nx-range">'+name+'<output for="'+id+'">'+value+'</output><input id="'+id+'" type="range" min="'+low+'" max="'+high+'" step="'+inc+'" value="'+value+'"></label>';
 const bind=fn=>qa('.nx-range input').forEach(el=>on(el,'input',()=>{q('output',el.parentElement).value=el.value;fn()}));
 const value=k=>Number(q('#'+k).value);
 let activeLab=true,run=()=>{};
 disposers.push(()=>{activeLab=false});
 handle=(a,k)=>{if(a==='lab')opening('lab',{tab:+k});else run(a,k)};
 if(tab===0){
  const names=['Orange','Yellow-green','Pink','Green'],turn=Math.PI*2;
  // Same coasting integral and twelve o'clock pointer as colour-wheel.html.
  function coast(speed,drag,friction,seconds){
   const stop=Math.log1p(speed*drag/friction)/drag;
   const t=Math.min(stop,seconds);
   const decay=-Math.expm1(-drag*t)/drag;
   const angle=(speed+friction/drag)*decay-friction*t/drag;
   const rate=Math.max(0,speed-(speed*drag+friction)*decay);
   return {angle,rate,stop};
  }
  function sector(angle){
   const turn=2*Math.PI;
   const wrapped=((-angle%turn)+turn)%turn;
   return Math.floor(wrapped/(turn/4));
  }
  display.innerHTML='<div class="nx-dial"><div>'+names.map((n,i)=>'<b>'+n+'</b>').join('')+'</div><i></i></div><div class="nx-winner" role="status"></div><div class="nx-gauges">'+['Speed · rad/s','Turns','Time · s'].map(x=>'<div><strong></strong>'+x+'</div>').join('')+'</div>';
  build.innerHTML='<h3>Where will it stop?</h3><p>Flick the wheel or set the speed. Try the same speed with more drag, then watch the stopping point change.</p>'+range('nx-speed','Initial speed · rad/s',4,82,15,.5)+range('nx-drag','Bearing drag',.2,1.1,.44,.01)+range('nx-friction','Friction',.15,2,.25,.05)+'<div class="xs-row">'+button('Spin','spin','xs-primary')+button('Reset','restore')+'</div>';
  details.innerHTML='<canvas aria-label="Angular speed over time" width="640" height="110"></canvas><div class="nx-legend"></div>';
  function flickSpeed(velocity,touch){
   const f=Math.min(1,Math.abs(velocity)/(touch?5.6:5.5));
   return 7.5+(82-7.5)*f*f*(3-2*f);
  }
  sample(flickSpeed,coast,sector);
  const wheel=q('.nx-dial>div'),readout=q('.nx-winner'),numbers=qa('.nx-gauges strong'),graph=q('.nx-details canvas'),g=graph.getContext('2d');
  let elapsed=0,running=false,last=0,top,drag,friction,stop,base=0,dir=1,grip=null;
  const draw=()=>{
   const r=coast(top,drag,friction,elapsed),done=elapsed>=stop;
   wheel.style.transform='rotate('+(base+dir*r.angle)+'rad)';
   numbers.forEach((n,i)=>n.textContent=[r.rate,r.angle/turn,elapsed][i].toFixed(2));
   const message=done?'Selected · '+names[sector(base+dir*r.angle)]:running?'Spinning':elapsed?'Paused':'Ready to spin';
   if(readout.textContent!==message)readout.textContent=message;
   g.clearRect(0,0,640,110);
   g.strokeStyle='#303e67';g.lineWidth=1;
   for(let i=0;i<11;i++)g.strokeRect(i*64,2,64,105);
   g.lineWidth=4;g.strokeStyle='#95f7ee';g.beginPath();
   for(let i=0;i<=128;i++)g.lineTo(i*5,102-94*coast(top,drag,friction,stop*i/128).rate/top);g.stroke();
   g.fillStyle='#ffd596';g.beginPath();g.arc(633*elapsed/stop+3,102-94*r.rate/top,6,0,turn);g.fill();
   if(done){running=false;q('[data-do=spin]').textContent='Spin again';siteSound.cue('tap',1,.48)}
  };
  function reset(){
   elapsed=0;running=false;base=0;dir=1;grip=null;top=value('nx-speed');drag=value('nx-drag');friction=value('nx-friction');
   stop=coast(top,drag,friction,0).stop;q('[data-do=spin]').textContent='Spin';
   q('.nx-legend').textContent='Speed over time · stops at '+stop.toFixed(2)+' s';draw()
  }
  bind(reset);reset();
  const dial=wheel.parentElement;
  on(dial,'pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return;
   const b=dial.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
   if(Math.hypot(e.clientX-x,e.clientY-y)<b.width*.1)return;
   const a=Math.atan2(e.clientY-y,e.clientX-x);
   dial.setPointerCapture(e.pointerId);running=false;
   grip={x,y,a,at:e.timeStamp,position:base+dir*coast(top,drag,friction,elapsed).angle,v:0,dist:0,id:e.pointerId};
   q('[data-do=spin]').textContent='Spin'
  });
  on(dial,'pointermove',e=>{
   if(!grip||e.pointerId!==grip.id)return;
   const a=Math.atan2(e.clientY-grip.y,e.clientX-grip.x),d=Math.atan2(Math.sin(a-grip.a),Math.cos(a-grip.a));
   grip.position+=d;grip.a=a;grip.dist+=Math.abs(d);
   if(Math.abs(d)>.001){grip.v=grip.v*.44+560*d/Math.max(8,e.timeStamp-grip.at);grip.at=e.timeStamp}
   wheel.style.transform='rotate('+grip.position+'rad)';
   readout.textContent='Release to spin'
  });
  on(dial,'pointerup',e=>{
   if(!grip||e.pointerId!==grip.id)return;
   const {dist,position,v}=grip;
   if(dist>.045){
    const speed=q('#nx-speed');speed.value=String(flickSpeed(v,e.pointerType==='touch'));
    q('output',speed.parentElement).value=speed.value
   }
   reset();base=position;dir=dist>.045?Math.sign(v)||1:1;run('spin')
  });
  on(dial,'lostpointercapture',()=>{if(grip)reset()});
  run=a=>{
   if(a==='restore'){qa('.nx-range input').forEach(e=>{e.value=e.defaultValue;q('output',e.parentElement).value=e.value});reset()}
   if(a==='spin'){
    if(elapsed>=stop){base+=dir*coast(top,drag,friction,stop).angle;elapsed=0}running=!running;last=now();
    q('[data-do=spin]').textContent=running?'Pause':'Resume';draw()
   }
  };
  const resumeClock=()=>{last=now()};
  on(document,'visibilitychange',resumeClock);on(player,'close',resumeClock);
  step=()=>{if(running){const t=now();elapsed=Math.min(stop,elapsed+Math.max(0,t-last));last=t;draw()}};
  return
 }
 display.textContent='Opening the teaching materials…';
 requestDeck().then(()=>{
  if(!activeLab)return;
  if(tab===1){
   const deck=window.cardSets.roll.cards;
   function diceFor(picture){
    const dots=(picture-1)%6+1;
    const number=picture>6?6:0;
    return [dots,number];
   }
   function pictureFor(dots,number){return dots+number}
   display.innerHTML='<img class="nx-picture" alt=""><div class="nx-winner" role="status"></div><div class="nx-prompt"></div>';
   build.innerHTML='<h3>Why zero or six?</h3><p>One die shows dots. The other adds zero or six, so every picture from 1 to 12 can appear.</p>'+range('nx-dots','Dots',1,6,3)+'<div class="xs-row">'+chip('Add 0','offset:0',true)+chip('Add 6','offset:6',false)+button('Roll','roll','xs-primary')+'</div>';
   let plus=0;
   function update(){
    const n=pictureFor(value('nx-dots'),plus),item=deck[n-1],img=q('.nx-picture');
    img.src='assets/games/'+item.image;img.alt=item.prompt;
    q('.nx-prompt').textContent=item.prompt;q('.nx-winner').textContent=value('nx-dots')+' + '+plus+' = Picture '+n;

    if(!details.firstElementChild)details.innerHTML='<div class="nx-slots">'+deck.map((_,i)=>chip(String(i+1),'picture:'+i,i===n-1)).join('')+'</div>';
    qa('[data-do^="picture:"],[data-do^="offset:"]').forEach(b=>{const active=b.dataset.do==='picture:'+(n-1)||b.dataset.do==='offset:'+plus;
     b.classList.toggle('is-on',active);b.setAttribute('aria-pressed',String(active))
    })
   }
   bind(update);sample(diceFor,pictureFor);update();
   run=(a,k)=>{
    if(a==='offset')plus=+k;
    if(a==='roll'||a==='picture'){
     const n=a==='roll'?Math.floor(Math.random()*12)+1:+k+1,[dot,val]=diceFor(n);
     q('#nx-dots').value=dot;q('.nx-range output').value=dot;plus=val
    }
    update()
   }
  }else{
   const {cards,options}=window.cardSets.scam;
   function distribute(cards,types){
    const bins=[[],[],[],[]];
    for(const type of types){
     const order=[0,1,2,3];
     for(let i=3;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [order[i],order[j]]=[order[j],order[i]];
     }
     cards.filter(c=>c.answer===type).forEach((card,i)=>bins[order[i]].push(card));
    }
    return bins
   }
   sample(distribute);
   build.innerHTML='<h3>How are tickets shared?</h3><p>Each container gets one of each message type. Shuffle to change the ticket numbers, then select a ticket to read it.</p>'+button('Shuffle tickets','mix','xs-primary');
   const names=['Orange','Yellow-green','Pink','Green'];
   let bins;
   function mix(){
    bins=distribute(cards,options);
    display.innerHTML='<div class="nx-bins">'+bins.map((row,i)=>'<div><strong>'+names[i]+'</strong>'+row.map(it=>chip('№ '+(cards.indexOf(it)+1),'ticket:'+cards.indexOf(it),false)).join('')+'</div>').join('')+'</div>';
    inspectTicket(cards.indexOf(bins[0][0]))
   }
   function inspectTicket(i){
    const item=cards[i];
    qa('[data-do^="ticket:"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.do==='ticket:'+i)));
    details.innerHTML='<div class="nx-reason">'+tag('Ticket '+(i+1)+' · '+esc(item.answer))+'<p>'+esc(item.prompt)+'</p><small>'+esc(item.response)+'</small></div>'
   }
   details.setAttribute('aria-live','polite');
   run=(a,k)=>{
    if(a==='mix')mix();else if(a==='ticket')inspectTicket(+k);else return;
    const area=details.getBoundingClientRect(),view=body.getBoundingClientRect();
    if(area.bottom>view.bottom-6||area.top<view.top)details.scrollIntoView({block:'nearest',behavior:reducedMotion.matches?'instant':'smooth'})
   };mix()
  }
 }).catch(()=>{if(activeLab)display.innerHTML='The cards could not load. '+button('Try again','lab:'+tab)})
}


function weatherPanel65(layer,V,exit,notice){
 const row=(key,label,choices)=>'<div class="nx-weather-row">'+label+'<div>'+choices.map((s,i)=>'<button type="button" data-w="'+key+'" data-index="'+i+'">'+s+'</button>').join('')+'</div></div>';
 layer.innerHTML='<section class="ke-box nx-weather">'+exit+tag('Room controls')+row('night','Time',['Day','Night'])+row('lights','Lights',['Off','On'])+row('fanSpeed','Fans',['Off','Low','Mid','High'])+row('rain','Weather',['Clear','Rain'])+'</section>';
 const group=layer.firstElementChild;
 function sync(){const v=V.weather();qa('[data-w]',group).forEach(b=>b.setAttribute('aria-pressed',+v[b.dataset.w]===+b.dataset.index))}
 sync();group.onclick=e=>{
  const b=e.target.closest('[data-w]');if(!b)return;
  if(b.getAttribute('aria-pressed')==='true')return;
  const k=b.dataset.w;V.setWeather(k,k==='fanSpeed'?+b.dataset.index:!!+b.dataset.index);sync();
  const reply=notice(k,+b.dataset.index);
  if(reply){let e=group.querySelector('.b68-weather');if(!e){e=document.createElement('p');e.className='b68-weather';group.append(e)}e.textContent=reply}
 };
 return ()=>{group.onclick=null}
}

// Six independent faces give each piece depth without a second WebGL context.
function table65(layer,kind,n,exit,direct){
 const pip=n=>'<svg class="nx-pip" viewBox="0 0 40 40">'+[[20,20],[9,9],[31,31],[9,31],[31,9],[9,20],[31,20]].filter((_,i)=>[n%2,n>1,n>1,n>3,n>3,n>5,n>5][i]).map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="3.6" fill="#183048"/>').join('')+'</svg>';
 const files=kind==='papers',get=s=>q(s,layer);
 const ctl=(a,name,extras='')=>'<button type="button" data-nx="'+a+'" '+extras+'>'+name+'</button>';
 const lessons=[1,2,3,4];
 layer.innerHTML='<section class="nx-work">'+exit+'<header>'+tag(files?'Lesson files':'Inside the materials')+'<nav aria-label="Choose a lesson">'+lessons.map(i=>ctl('lesson'+i,'Lesson '+i)).join('')+'</nav></header><div class="nx-plane" aria-label="Drag to rotate"><div class="nx-model"></div></div><div class="nx-turn">'+ctl('left','↶','aria-label="Turn left"')+ctl('zero','Reset view')+ctl('right','↷','aria-label="Turn right"')+'</div><aside class="nx-info"></aside></section>';
 const work=get('.nx-work'),plane=get('.nx-plane'),model=get('.nx-model'),info=get('.nx-info');
 let diagram=[],spread=false,pick=-1,page=1,rx=0,ry=0,hold=null,dragged=false,dispose=false;
 const img=(url)=>pic(url,'');
 const draw=(e,a)=>{e.style.transform='translate(-50%,-50%) translate3d('+a[0]+'px,'+a[1]+'px,'+a[2]+'px) rotateZ('+(a[3]||0)+'deg) rotateX('+(a[4]||0)+'deg) rotateY('+(a[5]||0)+'deg)'};
 function solid(i,item){
  const [label,text,w,h,d,tint,front,,,other]=item;
  const e=document.createElement('button');e.type='button';e.className='nx-solid';e.dataset.nx='piece'+i;e.setAttribute('aria-label',label);
  e.style.cssText='--w:'+w+'px;--h:'+h+'px;--d:'+d+'px;--ink:'+tint;
  if(front===holder){
   e.classList.add('nx-holder');
   holder(e)
  }else e.innerHTML=faces(w,h,d,front,other);
  model.append(e);return e
 }
 function faces(w,h,d,front='',other){
  const sides=['translateZ('+d/2+'px)','rotateY(180deg) translateZ('+d/2+'px)','rotateY(90deg) translateZ('+w/2+'px)','rotateY(-90deg) translateZ('+w/2+'px)','rotateX(90deg) translateZ('+h/2+'px)','rotateX(-90deg) translateZ('+h/2+'px)'];
  return sides.map((a,j)=>'<span style="transform:translate(-50%,-50%) '+a+'">'+(!j?front:other?.[j-1]||'')+'</span>').join('');
 }
 // CSS uses a downward Y axis. Centre the shared mesh halfway up the holder.
 function holder(e){
  function part(x,y,z,w,h,d,ink,yaw=0,rx=0,rz=0){
   const group=document.createElement('i');
   group.style.cssText='--w:'+w*500+'px;--h:'+h*500+'px;--d:'+d*500+'px;--ink:'+ink;
   group.style.transform='translate(-50%,-50%) translate3d('+x*500+'px,'+(.2085-y)*500+'px,'+z*500+'px) rotateY('+yaw+'rad) rotateX('+-rx+'rad) rotateZ('+-rz+'rad)';
   group.innerHTML=faces(w*500,h*500,d*500);
   e.append(group)
  }
  window.KitRoom.mysteryHolder(part,(x,y,z,w,d,ink)=>part(x,y,z,w,.001,d,ink))
 }
 function kit(){
  const card=(key,i=0)=>{const a=window.cardSets?.[key]?.cards[i];return img(a?'assets/games/'+a.image:pageURL(exhibits[n-1][3]))};
  const deck=img(pageURL(exhibits[n-1][3]));
  if(n===1)return [
   ['Picture board','Twelve numbered pictures cover the board. The class used the dice total to find a picture and decide whether the action was safe.',164,199,5,'#5141ac',deck,[0,0,-25],[-101,0,0]],
   ['Dot die','The six faces have one to six dots. Counting the dots gives the first part of the picture number.',56,56,56,'#fff4ce',pip(3),[-37,61,8,5],[44,-79,16,5,-10,-12],[pip(4),pip(1),pip(6),pip(2),pip(5)]],
   ['Number die','The second die alternates between zero and six. Add six to reach pictures seven to twelve, or add zero to stay in the first six.',56,56,56,'#77edca','6',[32,61,8,-7],[134,-76,16,-6,-10,19],['0','0','6','0','6']],
   ['Picture cards','Each picture has a decision behind it. Here someone refuses to share a password. Ask the pupil why that choice is safe.',114,83,7,'#fff8de',card('roll'),[0,-27,-13],[85,43,7,5]]];
  if(n===2)return [
   ['Colour wheel','Four equal sectors match the four containers. The colour selects where the pupil draws a message.',138,138,4,'#213454','<i class="nx-mini-wheel"></i>',[0,-46,-40],[-99,-48,0]],
   ['Containers','Each colour has its own set of four tickets. Each set includes one example of every message type.',195,63,64,'#214341','<i class="nx-pots"></i>',[0,51,0],[-56,77,0]],
   ['Message tickets','The slips carry short messages. The pupil identifies the type of message and explains how to respond.',107,90,3,'#fffbef',card('scam'),[25,1,4,4],[93,-54,2,4]],
   ['Answer key','The key is separate from the tickets so the teacher can check a decision after the pupil explains it.',87,109,3,'#deeaff',img(pageURL('scam-key')),[0,0,-47],[118,61,2,-7]]];
  if(n===3)return [
   ['Holder','The orange holder keeps the activity together. Drawing a card without seeing the picture is what makes the choice a surprise.',97.5,178.5,87,'#ff5934',holder,[-18,14,0],[-118,6,0]],
   ['Creative works','The cards show examples of creative work. This macaw drawing belongs to Joel. Sasha needs to ask before using it on a poster.',78,113,3,'#fffaf3',card('mystery'),[66,-18,50,-6],[1,-7,7,-5]],
   ['Card sheets','The printed sheets group the pictures for cutting into individual cards. Each example starts a conversation about permission and credit.',108,151,4,'#ffffee',deck,[41,-26,-60,7],[115,2,-7,6]]];
  return [
   ['Statement sheets','Printed sheets provide statements about rights and responsibilities. After cutting, the cards can be shuffled for each round.',139,185,5,'#fff7ed',deck,[0,0,-12],[-99,-6,0]],
   ['Statement card','Read the statement first. This one says to check whether a picture is real before sharing it.',126,89,9,'#ffffed',card('true-false'),[0,0,0,4],[76,-57,22,-5]],
   ['True','This statement is true. Checking a picture helps us avoid spreading false information.',78,45,4,'#73efc8','<strong>TRUE</strong>',[-33,62,11,-4],[21,59,16,6]],
   ['False','If a statement is false, pupils correct it. Asking for the correction helps the teacher hear their reasoning.',78,45,4,'#ff9888','<strong>FALSE</strong>',[41,63,15,5],[111,68,0,-8]]]
 }
 function flip(){
  model.style.transform='translate(-50%,-50%) scale3d(var(--s),var(--s),var(--s)) rotateX('+rx+'deg) rotateY('+ry+'deg)'
 }
 function reset(){rx=files?(pick>=0?0:6):n===3?-30:-9;ry=files?0:n===3?-16:-15;flip()}
 function scale(){model.style.setProperty('--s',Math.min(plane.clientWidth/422,plane.clientHeight/307,2.4)||1)}
 const ob=new ResizeObserver(scale);ob.observe(plane);
 const ids=()=>['plan-'+n,n===4?'review-4':'handout-'+n,exhibits[n-1][3],'slides-'+n];
 const chosen=()=>ids()[Math.max(0,pick)];
 function setup(){
  spread=false;pick=-1;page=1;model.replaceChildren();
  for(const i of lessons)get('[data-nx=lesson'+i+']').setAttribute('aria-pressed',i===n);
  if(files){
   diagram=ids().map((id,i)=>{
    const w=cl(174*doc(id).ratio,97,173);
    return [doc(id).title,'',w,w/doc(id).ratio,3,'#fff',img(pageURL(id)),[0,0,4*i],[(i%2?1:-1)*89,(i<2?-1:1)*63,i*3,[-10,6,-4,10][i]]]
   });
   model.innerHTML='<div class="nx-folder"></div><button class="nx-cover" type="button" data-nx="spread">Lesson '+n+'<small>Open folder</small></button>'
  }else diagram=kit();
  diagram.forEach((item,i)=>solid(i,item));scale();reset();render()
 }
 function render(){
  hushStudio();spoken='';
  if(files){get('.nx-cover').disabled=spread;get('.nx-cover').tabIndex=spread?-1:0}
  model.classList.toggle('nx-open',spread);model.classList.toggle('nx-out',files&&pick>=0);
  const active=pick>=0,header='<h2>'+esc(exhibits[n-1][1])+'</h2>';
  qa('.nx-solid',model).forEach((e,i)=>{
   const item=diagram[i],sel=i===pick;
   const a=files&&active?(sel?[0,0,24]:[0,74,-32-i*5]):item[spread?8:7];
   draw(e,a);e.style.scale=files?active?sel?'1.45':'.47':spread?'.74':'1':'1';
   e.classList.toggle('nx-picked',sel);e.disabled=files&&(!spread||active&&!sel);
   if(files)e.querySelector('img').setAttribute('src',pageURL(ids()[i],sel?page:1))
  });
  const list='<div class="nx-parts">'+diagram.map(([l],i)=>ctl('piece'+i,esc(l),'aria-pressed="'+(pick===i)+'"')).join('')+'</div>';
  if(files&&active){
   const id=chosen(),pages=doc(id).pages;
   info.innerHTML='<h2>'+esc(doc(id).title)+'</h2><div class="nx-pages">'+ctl('prev','←','aria-label="Previous page" '+(page===1?'disabled':''))+'<span>Page '+page+' of '+pages+'</span>'+ctl('next','→','aria-label="Next page" '+(page===pages?'disabled':''))+'</div>'+docBtn(id,page,'Read full size')+ctl('back','Put back')+ctl('close','Close folder')
  }else if(files){
   info.innerHTML=header+(spread?list:'<p>Pull out the plan, the classroom handout or review, the activity sheets and the slides.</p>')+ctl('spread',spread?'Close folder':'Open folder','class="nx-main"')
  }else{
   info.innerHTML=header+ctl('spread',spread?'Reassemble':'Take apart','class="nx-main"')+(active?ctl('hear','Listen again'):'')+list+'<p aria-live="polite">'+(active?esc(diagram[pick][1]):'Drag to rotate. Select a part to hear KelloBot explain how it works.')+'</p>'
  }
 }
 function change(d){
  const i=pick;if(page+d<1||page+d>doc(chosen()).pages)return;
  const sheet=get('.nx-picked span'),old=sheet.firstElementChild.cloneNode();
  sheet.querySelectorAll('.nx-leaf').forEach(x=>x.remove());
  const focus=work.contains(document.activeElement)&&document.activeElement.dataset.nx;
  page+=d;render();
  if(focus==='prev'||focus==='next'){
   const b=get('[data-nx="'+focus+'"]');
   (b?.disabled?get('[data-nx="'+(d>0?'prev':'next')+'"]'):b)?.focus({preventScroll:true})
  }
  if(!reducedMotion.matches){
   old.className='nx-leaf';sheet.append(old);
   sheet.querySelectorAll('.b68-grip').forEach(e=>e.remove());
   sheet.insertAdjacentHTML('beforeend',hand68(d));
   const grip=sheet.lastElementChild,dir=d>0?-1:1;
   grip.animate([{translate:'0 25%',opacity:0},{translate:'0 0',opacity:1,offset:.21},{translate:dir*64+'% -18%',opacity:1,offset:.73},{translate:dir*88+'% 5%',opacity:0}],{duration:580,easing:'ease-in-out',fill:'forwards'}).onfinish=()=>grip.remove();
   const a=old.animate([{transform:'rotateY(0deg)'},{transform:'rotateY('+(-108*d)+'deg)',opacity:.3}],{duration:533,easing:'ease-in-out'});a.onfinish=()=>old.remove()
  }
 }
 work.onclick=e=>{
  const target=e.target.closest('[data-nx]');if(!target||target.disabled)return;
  if(dragged&&plane.contains(target)&&e.detail)return;
  const a=target.dataset.nx;
  if(a.startsWith('lesson')){n=+a.slice(-1);setup();return}
  if(a==='left'||a==='right'){ry+=a==='left'?-35:35;flip();return}
  if(a==='zero')return reset();
  if(a==='next'||a==='prev')return change(a==='next'?1:-1);
  if(a==='hear'){muted=stageMuted=false;voiceUI();speak('@'+diagram[pick][1]);return}
  if(a==='spread'||a==='close'||a==='back'){pick=-1;page=1;spread=a==='back'||a==='spread'&&!spread;reset();render()}
  if(a.startsWith('piece')){
   if(files&&pick>=0){get('.nx-info [data-do]')?.click();return}
   pick=+a.slice(5);spread=true;page=1;if(files)reset();render();
   if(!files)speak('@'+diagram[pick][1])
  }
  if(!target.isConnected)get('[data-nx="'+a+'"]')?.focus({preventScroll:true})
 };
 plane.onpointerdown=e=>{if(!e.isPrimary)return;dragged=false;hold=[e.clientX,e.clientY,rx,ry,e.pointerId]};
 plane.onpointermove=e=>{
  if(!hold||e.pointerId!==hold[4])return;
  const dx=e.clientX-hold[0],dy=e.clientY-hold[1];
  if(!dragged&&Math.hypot(dx,dy)<5)return;
  dragged=true;plane.setPointerCapture(e.pointerId);model.classList.add('nx-grip');
  rx=cl(hold[2]-dy*.53,-78,78);ry=hold[3]+dx*.65;flip()
 };
 plane.onpointerup=plane.onpointercancel=plane.onpointerleave=()=>{hold=null;model.classList.remove('nx-grip')};
 setup();
 if(files&&direct){
  const index=ids().indexOf(direct);
  if(index>=0)requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(!dispose&&pick===-1&&!spread&&ids()[index]===direct){pick=index;spread=true;page=1;reset();render()}
  }))
 }
 return ()=>{dispose=true;ob.disconnect();work.onclick=plane.onpointerdown=plane.onpointermove=plane.onpointerup=plane.onpointerleave=plane.onpointercancel=null}
}

function apartmentView(){
 const spots=['Workstation','Lesson plans','Charging dock','Repairs'];
 const hints=[(field67.latest()?field67.reply('my kit'):null)||'I’m checking the colour wheel. A quick flick should keep it spinning longer than a gentle one.','I keep the four lesson plans here. Pick a souvenir on the shelf to see its plan.','Just a quick recharge. I still have five chapters to climb.','The hinge on my wrist takes a beating every time I catch a ledge.'];
 const pos=[27,52,84,70],height=[92,90,91,93];
 // Night skyline through the apartment window. Separate from the frosted exhibition windows.
 const city=Array.from({length:12},(_,i)=>'<rect x="'+(312+i*17)+'" y="'+(139+Math.sin(3.4*i)*24+(i%4)*9)+'" width="18" height="95" fill="url(#nxCity)"/>').join('');
 const lights=Array.from({length:34},(_,i)=>'<circle cx="'+(318+(61*i)%185)+'" cy="'+(57+17*i%82)+'" r="'+(.58+i%3*.34)+'" fill="#e2eeff"/>').join('');
 const scene='<svg viewBox="0 0 800 440" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'+
 '<defs><linearGradient id="nxWall" x2="0" y2="1"><stop stop-color="#161c3a"/><stop offset="1" stop-color="#394a7b"/></linearGradient><linearGradient id="nxSky" x2="0" y2="1"><stop stop-color="#2e337a"/><stop offset=".73" stop-color="#a36daf"/><stop offset="1" stop-color="#ffb899"/></linearGradient><pattern id="nxCity" patternUnits="userSpaceOnUse" width="9" height="12"><rect width="9" height="12" fill="#242757"/><rect width="3" height="5" x="4" y="3" fill="#d0ac95"/></pattern><pattern id="nxGrate" patternUnits="userSpaceOnUse" width="13" height="13"><rect width="13" height="13" fill="#1d2748"/><circle cx="5" cy="4" r="2.1" fill="#4b5c88"/></pattern></defs>'+
 '<rect width="800" height="440" fill="url(#nxWall)"/><path d="M0 0h800l-57 29H57zM0 360l49-40h704l47 40v80H0z" fill="#101633"/><path d="M0 0l50 29v290L0 360M800 0l-50 29v290l50 41" fill="#27305a"/><path d="M41 26h713M0 352l52-40h697l51 40" stroke="#76ecf7" stroke-width="3" fill="none"/>'+
 '<rect x="303" y="45" width="225" height="180" rx="15" fill="#0e1331"/><rect x="312" y="54" width="207" height="160" rx="8" fill="url(#nxSky)"/>'+lights+'<circle cx="456" cy="101" r="26" fill="#fff6dc"/>'+city+'<path d="M380 52v167m85 0V52M304 218h226" stroke="#151e40" stroke-width="8"/>'+
 '<rect x="54" y="51" width="236" height="106" rx="8" fill="#111830"/><path d="M55 147h232" stroke="#e9a773" stroke-width="10"/><path d="M60 155h222" stroke="#ffc697" stroke-width="3"/>'+
 '<rect x="564" y="50" width="173" height="149" rx="16" fill="url(#nxGrate)"/><path d="M593 133l42-42 30 30 43-43" fill="none" stroke="#7effea" stroke-width="6"/><text x="651" y="174" fill="#c4f6ff" text-anchor="middle" font-size="23" font-weight="800">KB · 07</text>'+
 '<ellipse cx="427" cy="385" rx="182" ry="37" fill="#293157" stroke="#7365af" stroke-width="4"/><rect x="42" y="258" width="47" height="99" rx="5" fill="#151831"/><rect x="233" y="258" width="20" height="99" fill="#131a34"/><rect x="36" y="248" width="226" height="19" rx="5" fill="#bf7457"/><path d="M35 248l25-12h185l16 12" fill="#f1b68c"/>'+
 '<rect x="63" y="174" width="130" height="61" rx="6" fill="#13213b" stroke="#081127" stroke-width="6"/><path class="nx-lines" d="M75 186h55m-44 9h82m-82 9h41m-52 9h89m-89 9h35" stroke="#8df3ff" stroke-width="4"/><path d="M126 237v8" stroke="#10203a" stroke-width="13"/>'+
 '<rect x="316" y="260" width="197" height="92" rx="17" fill="#71538b"/><rect x="325" y="267" width="178" height="34" rx="14" fill="#a977a2"/><rect x="316" y="306" width="197" height="31" rx="11" fill="#c287a2"/><rect x="325" y="279" width="47" height="35" rx="8" fill="#ffca87" transform="rotate(-9 350 300)"/>'+
 '<rect x="612" y="214" width="124" height="157" rx="19" fill="#182c49" stroke="#56b9c7" stroke-width="6"/><ellipse cx="672" cy="371" rx="83" ry="20" fill="#16374a" stroke="#67ffdf" stroke-width="4"/><path d="M545 316v-63h31v63" fill="#344567" stroke="#0e1930" stroke-width="6"/><path d="M536 251h50" stroke="#f1a768" stroke-width="9"/></svg>';
 const props=['<svg viewBox="0 0 40 40"><rect x="2" y="2" width="36" height="36" rx="7" fill="#fae0a3"/><path d="M10 10h.1M20 20h.1M30 30h.1" stroke="#35294c" stroke-width="7" stroke-linecap="round"/></svg>','<i class="nx-mini-wheel"></i>','<i class="nx-crate"></i>','<i class="nx-tf">T/F</i>'];
 show(wrap('<div class="nx-title">'+tag('After hours  /  KB')+'<h2>KelloBot’s apartment</h2></div><div class="nx-apt"><div class="nx-home">'+scene+'<div class="nx-shelf">'+props.map((a,i)=>button(a,'shelf:'+i,'',exhibits[i][1]+' · Lesson '+(i+1))).join('')+'</div><div class="nx-battery"></div>'+actorBox('nx-tenant')+'<span class="nx-tool" hidden><svg viewBox="0 0 32 32"><path fill="#aae4fa" stroke="#23324c" d="M2 25 17 12Q13 2 24 1l-5 6 5 5 6-6q0 12-10 10L7 30Q1 31 2 25Z"/></svg></span></div><div class="nx-routine"><div class="xs-row">'+spots.map((a,i)=>chip(a,'place:'+i,!i)).join('')+'</div><div class="nx-selectables" role="group" aria-label="Souvenirs by lesson">'+[1,2,3,4].map(n=>button('L'+n,'collect:'+(n-1),'', 'Lesson '+n+' · '+exhibits[n-1][1])).join('')+'</div><div class="nx-note" aria-live="polite"></div></div></div>'));
 const tenant=q('.nx-tenant'),house=q('.nx-home'),note=q('.nx-note'),tool=q('.nx-tool');
 let local=0,from=27,to=27,level=92,goal=0,stamp=0,span=0,selected=0,next=9,seen=0;
 function choose(i,item=-1,manual=true){
  from=local||27;level=parseFloat(tenant.style.top)||92;goal=i;to=pos[i];stamp=seen;
  span=reducedMotion.matches?0:Math.abs(to-from)/32;next=seen+span+(manual?22:9);
  selected=Math.max(0,item);house.dataset.spot=i;
  qa('[data-do^="place:"]').forEach((b,j)=>{b.classList.toggle('is-on',i===j);b.setAttribute('aria-pressed',i===j)});
  qa('[data-do^="shelf:"],[data-do^="collect:"]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.do.split(':')[1]===item));
  const line=item>=0?['This dot die goes with the zero or six die in Roll and Decide.','I use the wheel to pick a container for Spin the Scam.','The macaw drawing is one of the works in the Mystery Bag.','When a statement is false, the pupil has to correct it.'][item]:hints[i];
  note.innerHTML='<p>'+esc(line)+'</p>'+(item>=0?docBtn('plan-'+(item+1),1,'Open Lesson '+(item+1)+' plan'):i===0?button('Open game lab','open:lab','xs-link'):i===1?docBtn('plan-1',1,'Open Lesson 1 plan'):'');
  if(manual)speak('@'+line);else{hushStudio();spoken='@'+line}
 }
 handle=(a,k)=>{if(a==='place')choose(+k);if(a==='shelf'||a==='collect')choose(1,+k)};
 choose(0,-1,false);
 let priorTime=0;
 const resetClock=()=>{priorTime=now()-started};
 on(player,'close',resetClock);on(document,'visibilitychange',resetClock);
 step=real=>{
  const t=seen+Math.max(0,real-priorTime);priorTime=real;
  seen=t;if(t>=next&&!reducedMotion.matches&&!source)choose((goal+1)%4,-1,false);
  const p=span?cl((t-stamp)/span):1,f=smooth(p),walk=p<1,d=walk?Math.sign(to-from):goal===0?-1:1;
  local=from+(to-from)*f;
  tenant.style.left=local+'%';tenant.style.top=(level+(height[goal]-level)*f)+'%';
  const phase=(t/2.85)%1;
  actor({action:walk?'Walk':['Interact','Read','Sleep','Interact'][goal],stepCycle:t*1.35,phase,dir:d,turn:walk?d*1.22:goal===0?-1.03:goal===3?.59:.12,trick:kb.hands65(goal===3?'repair':'bar',phase,d),strength:1,lookY:.18},(dir,x,y)=>{
   if(!walk&&goal===3&&dir===1){tool.style.left=(50+x*100)+'%';tool.style.top=(50+y*100)+'%';tool.style.transform='translate(-13%,-86%) rotate('+Math.sin(t*6)*15+'deg)'}
  });tool.hidden=walk||goal!==3
 };
 tenant.append(tool)
}

for(const id of ['games-1','games-2']){
 const target=el(id);if(!target)continue;
 target.insertAdjacentHTML('beforeend',`<button class="studio-start nx-launch" type="button" data-studio="lab" aria-haspopup="dialog"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m7 6-6 6 6 6M17 6l6 6-6 6M14 3l-4 18"/></svg>Open game lab</button>`)
}

window.portfolioStudio={memory67:field67.reply,get open(){return box.open||el('welcome-film').open},project,command,signal,page,observeGame};
if(window.self===window.top&&location.hash==='#miscellaneous'&&new URLSearchParams(location.search).get('exhibition')==='3d'){
 const url=new URL(location.href);url.searchParams.delete('exhibition');
 try{history.replaceState(history.state,'',url)}catch{}
 requestAnimationFrame(()=>{if(!box.open&&activePage?.id==='miscellaneous')opening('room',{standalone:true})})
}

})();

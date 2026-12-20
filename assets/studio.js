(()=>{
'use strict';
const lines={"project":"Take a closer look. You can turn the projection, enlarge it, or open the original source.","room":"Welcome to the Individual Study Kit Display. Kelvin brought the materials from all four lessons to the college. Pick something to explore.","dice":"Add the two numbers to find your picture. Can you explain what makes a choice safe?","wheel":"Look closely at the message. What warning sign would make you stop before you open a link?","bag":"Imagine you found a picture for a project. Who made it, and do you have permission to use it?","truth":"A friend asks for your password. Which right are you protecting when you keep it private?","laptop":"Here's the laptop. You can try any of the classroom games here.","boards":"Each of these four posters sets out what the students should be able to do by the end of a lesson.","screen":"Here you can see how the materials came together, from the first picture cards to the final slides.","choice1":"The team answered correctly. But how would you know whether every student understood?","reveal1":"Kelvin kept the teams. In the next lesson he paused before calling on one student, then asked for the warning sign.","choice2":"A student can see the message, but has trouble reading it. How would you give that student a turn?","reveal2":"The games could read the words aloud. Students could listen, make a choice, and explain their thinking.","choice3":"Two posters look almost the same. How would you check that the student knows who deserves credit?","reveal3":"In Credit Detective, students used clues to find the original creator and choose the credit line.","choice4":"The points are on the screen. What else would you listen for before the lesson ends?","reveal4":"Kelvin asked for an individual explanation. The points showed participation. The explanation showed the reasoning behind a choice.","student1":"Think about what a good digital citizen would do. Then try the choices yourself.","student2":"Watch for messages that put pressure on you to act quickly. Look for the warning sign.","student3":"Follow the clues. Who made the work, and how should you use it?","student4":"Think about the right you want to protect, and what you can do to protect it.","teacher":"Take the teacher's seat. Choose an objective to see the activity, the materials, and how Kelvin checked for understanding.","making":"These materials took shape over fifty two days. Move the line across the slide to see what changed.","done":"You've finished this lesson. You can play the classroom game or see how Kelvin taught it.","encourage":"Take your time. What clue did you notice? Try explaining the choice in your own words."};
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
const art=id=>'assets/kit-gallery/'+id+(id==='digital-game-setup'?'.webp':'.jpg');
const gallery=[['full-exhibition-display','Full exhibition display'],['teaching-materials','The four sets of materials'],['digital-game-setup','Classroom games and projector'],['exhibition-portrait','Kelvin at the display'],['projected-recording','Classroom recording'],['classquest-display','ClassQuest at the display'],['presenting-the-kit','Presenting the kit']];
const audioCache=new Map();
const bank={};
let source,spoken='',ticket=0,muted=false,started,loop=0,painted=-1,disposers=[],step=null,handle=null,goBack=null,slide=0,srcDeck=[],lessonNo=1,playerFocus,stageMuted=false;
function loadSound(id){
 const group=/^(question|why)/.test(id)?'practice':'voice';
 if(!bank[group])bank[group]=new Promise((ok,fail)=>{
  const s=document.createElement('script');s.src='assets/studio-'+group+'.js?v=46';
  s.onload=()=>{s.remove();ok(group==='voice'?window.studioVoice:window.studioPractice)};s.onerror=()=>{s.remove();delete bank[group];fail()};document.head.append(s)
 });
 return bank[group]
}
function hushStudio(){
 ticket++;
 if(source){source.onended=null;try{source.stop()}catch{}source.disconnect();source=null}
 if(window.kelloSpeaking){window.kelloSpeaking=false;siteSound.refresh()}
}
async function speak(id,offset=0){
 hushStudio();spoken=id;
 if(id==='arcade'){id='laptop';offset+=1.14}
 if(!id||muted||!kb.volume()||!box.open||document.hidden||player.open)return;
 const serial=ticket;
 try{
  const ctx=kb.context(),v=await loadSound(id);
  if(serial!==ticket||!v[id])return;
  if(audioCache.size>10&&!audioCache.has(id))audioCache.delete(audioCache.keys().next().value);
  if(!audioCache.has(id))audioCache.set(id,ctx.decodeAudioData(Uint8Array.from(atob(v[id]),x=>x.charCodeAt(0)).buffer));
  const buf=await audioCache.get(id);
  if(serial!==ticket||document.hidden||player.open||!box.open||ctx.state!=='running')return;
  const gain=ctx.createGain();gain.gain.value=kb.volume();gain.connect(ctx.destination);
  source=ctx.createBufferSource();source.buffer=buf;source.connect(gain);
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
 if(document.hidden||player.open||!step||t-painted<(kb.rig.api==='WebGL'?30:48))return;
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
 }else if(!Object.prototype.hasOwnProperty.call(pagesMap,key))return;
 qa('.xs-help').forEach(n=>n.remove());
 if(!box.open){
  showMenu(false);if(settings.open)settings.close();
  pauseVideos(main);stopExternal();kb.borrow();muted=options.muted??(stageMuted||!kb.voice());
  root.classList.add('studio-open');box.showModal();cycle();loop=requestAnimationFrame(animate);
  if(!muted&&kb.volume())try{kb.context()}catch{}
 }
 dispose();started=now();
 root.classList.toggle('viewing-room',key==='room');box.dataset.view=key;box.setAttribute('aria-label','Practicum II · '+(pagesMap[key]||'3D Exhibition'));
 qa('[data-pagekey]').forEach(e=>{e.setAttribute('aria-pressed',String(e.dataset.pagekey===key))});
 q('select').value=key==='room'?'':key;q('.xs-back').hidden=true;voiceUI();
 q('.xs-view').replaceChildren();q('.xs-view').scrollTop=0;
 siteSound.cue('tap',1,.56);
 if(savedWalk&&key==='room'&&(options.photo??-1)<0&&!options.unavailable){
  const old=savedWalk;savedWalk=null;
  body.append(old.host);disposers=old.disposers;handle=old.handle;goBack=old.goBack;
  old.wake(options.overview);return
 }
 const view={room:roomView,lesson:lessonView,change:changeView,making:makingView,assess:assessView,projector:projection}[key];
 view(options);if(goBack&&!q('.kr'))q('.xs-back').hidden=false;
 if(step)step(0);
 if(!box.contains(document.activeElement)||document.activeElement===box)body.focus({preventScroll:true})
}
function show(html){
 const body=q('.xs-view');body.innerHTML=html;body.scrollTop=0
}
function close(){
 if(box.open)box.close();
 if(!root.classList.contains('studio-open'))return;
 dispose();releaseWalk();roomMemory=null;cancelAnimationFrame(loop);root.classList.remove('studio-open','viewing-room');
 kb.restore();q('.xs-view').replaceChildren();siteSound.refresh();cycle()
}
function leave(id){close();kb.go(id)}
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
box.addEventListener('cancel',e=>{e.preventDefault();if(goBack)goBack();else close()});
box.addEventListener('close',()=>{if(!box.open)close()});
q('select').onchange=e=>opening(e.target.value);
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-studio]');
 if(b)opening(b.dataset.studio)
});
box.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');if(!b||b.disabled)return;
 const [a,k,m]=b.dataset.do.split(':');
 if(a==='open')return opening(k);
 if(a==='close')return close();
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
  else if(/miscellaneous|exhibition|kit-gallery|kit-display/.test(id))gallery.forEach(([i,name])=>add({name,url:art(i),link:goto('miscellaneous','Open gallery')}));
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
 const plane=d.pair?'<div class="xs-pair">'+d.pair.map(r=>'<div>'+pic(r.url,r.name)+'<p>'+esc(r.name)+'</p>'+r.link+'</div>').join('')+'</div>':d.url?pic(d.url,d.name):d.graph?timeline():d.list?'<ol>'+d.list.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>':d.paragraphs.map(s=>'<p>'+esc(s)+'</p>').join('');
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
 on(box,'keydown',e=>{if(e.target.tagName==='INPUT'||e.target.closest('.xs-plane')||player.open)return;if(e.key==='ArrowRight')next(1);if(e.key==='ArrowLeft')next(-1)});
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
 ['laptop','Game library'],['boards','Specific objectives'],['screen','Material design']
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
 const path=name==='cards'?'assets/games/card-sets.js?v=48':'assets/room/'+name+'.js?v='+(name==='walk'?55:49);
 const load=new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src=path;
  s.onload=()=>{s.remove();resolve()};s.onerror=()=>{s.remove();reject(new Error(name))};
  document.head.append(s)
 }).finally(()=>pendingAssets.delete(name));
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
el('kit-browse').addEventListener('click',()=>{
 const gallery=el('kit-photographs');
 gallery.focus({preventScroll:true});gallery.scrollIntoView({behavior:reducedMotion.matches?'instant':'smooth',block:'start'})
});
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

function walkView(overview=false){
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
 '<div class="kr-loading" role="status"><div class="kr-pass">'+
 '<div class="kr-preview" aria-hidden="true"></div><div class="kr-pass-copy">'+
 '<div class="kr-stamp">'+glyph('grid')+' CPCE &nbsp; / &nbsp; PRACTICUM II</div>'+
 '<strong>Individual Study Kit Display</strong><div class="kr-progress"><i></i></div>'+
 '<div class="kr-stage">Preparing the exhibition…</div></div></div></div>'+
 '<div class="kr-top"><div>'+button(glyph('pin')+'Walk to'+glyph('down'),'walk:menu','kr-menu')+'</div><div>'+
 ctl('book','objectives','Read objectives','<span>Objectives</span>')+ctl('grid','orbit','Exhibition overview','<span>Overview</span>')+ctl('photos','photos','Original photographs','<span>Photos</span>')+ctl('help','help','How to explore')+'</div></div>'+
 '<section class="kr-pop" hidden></section><div class="kr-aim"></div><div role="status" class="kr-info">Preparing the display…</div>'+
 '<div class="kr-stick" aria-hidden="true"><i></i></div><div class="kr-tools">'+ctl('home','home','Return to the entrance')+ctl('stand','stand','Crouch')+ctl('zoom','zoom','Zoom in')+'</div>'+
 '<div class="kr-hint" hidden></div><section aria-live="polite" aria-label="Display details" class="kr-sheet" hidden></section><div class="kr-inspect" hidden></div></div>');
 const host=q('.kr'),panel=q('.kr-pop'),card=q('.kr-sheet'),info=q('.kr-info'),menuBtn=q('.kr-menu');let canvas=q('.kr canvas');
 const loader=q('.kr-loading'),label=q('.kr-stage'),bar=q('.kr-progress i');
 const mark=(phase,text)=>{bar.style.transform='scaleX('+phase+')';label.textContent=text};
 let active=true,room=null,pop='',selected='',timer,fallback=false,parked=false,queued=null;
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
 function choose(n,slot){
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
  const index=slot>=0&&n!==2?slot:some(deck);
  const i=deck.indexOf(index);if(i>=0)deck.splice(i,1);
  return {n,key,set,index,item:all[index],slot,answer:-1}
 }
 function clearRead(){
  voiceToken++;
  if(sampleAudio){
   sampleAudio.onended=sampleAudio.onerror=null;sampleAudio.pause();sampleAudio.removeAttribute('src');sampleAudio=null;
   window.kelloSpeaking=false;siteSound.refresh()
  }
  const btn=q('.kr-read');
  if(btn){btn.setAttribute('aria-pressed','false');btn.lastElementChild.textContent='Listen'}
 }
 function read(){
  clearRead();const a=activity;
  if(!a||a.film||!a.open||muted||!kb.volume()||!listenEnabled||document.hidden)return;
  hushStudio();const which=voiceToken;
  const {key,n,index,slot,item,set,answer}=a,id=key+'-'+(index+1);
  const order=answer>=0?[set.options[answer]===item.answer?'correct':'incorrect',id+'-explain']:[id,key+'-ask'];
  if(answer<0&&n===1)order.unshift('rollsum-'+(index+1));
  if(answer<0&&n===2)order.unshift('color-'+colors[slot]);
  const audio=sampleAudio=new Audio(),btn=q('.kr-read');
  const fail=()=>{if(voiceToken!==which)return;clearRead();if(btn)btn.lastElementChild.textContent='Retry audio'};
  const playNext=()=>{
   if(voiceToken!==which)return;
   if(!order.length||muted||!kb.volume()||document.hidden)return clearRead();
   audio.volume=cl(kb.volume());audio.src='assets/kellobot/'+order.shift()+'.mp3';
   audio.play().catch(fail)
  };
  if(btn){btn.setAttribute('aria-pressed','true');btn.lastElementChild.textContent='Stop'}
  window.kelloSpeaking=true;siteSound.refresh();
  audio.onerror=fail;audio.onended=playNext;playNext()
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
 voiceOverride=()=>{if(!activity)return false;voiceToggle();return true};
 on(document,'visibilitychange',()=>{if(document.hidden){clearRead();q('video',inspect)?.pause()}});
 function openLayer(){
  endWalk();hushStudio();spoken='';room.neutral();blank();toast('');
  host.classList.add('is-holding');for(const c of host.children)if(c!==inspect)c.inert=true;
  inspect.hidden=false
 }
 function pick(id,slot){
  if(!hasCards()||activity)return;
  endWalk();requested={id,slot};
  if(isAt(id)){requested=null;draw(+id,slot)}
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
    (shown?after:'<p class="kr-query">'+ask+'</p>'+options);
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
 function draw(n,slot=-1){
  if(activity||!hasCards()||!room)return;
  openLayer();
  const a=activity=choose(n,slot),{item,index}=a;
  inspect.className='kr-inspect kr-n'+n;
  inspect.innerHTML=button(iconSVG('back')+'Put back','sample:return','kr-return')+
   '<div class="kr-layout"><div class="kr-artzone"><div class="kr-stock"><div class="kr-paper">'+
    '<img draggable="false" class="kr-face" alt="'+esc(item.work||item.prompt)+'" src="assets/games/'+esc(item.image)+'">'+
    (n===4?'<img draggable="false" alt="" class="kr-reverse" src="assets/games/cards/truth-13.png">':'')+
   '</div></div></div><section tabindex="-1" aria-label="Classroom activity" class="kr-question"></section></div>';
  report(a);q('.kr-question',inspect).inert=true;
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
  if(!active||!activity||!box.open||player.open||document.fullscreenElement||e.key!=='Escape')return;
  e.preventDefault();e.stopPropagation();
  if(!e.repeat)putBack()
 },true);

 const tip=q('.kr-hint');
 function hint(k,x,y){
  if(!k||!active||pop||player.open){tip.hidden=true;return}
  const [type,id]=k.split(':');
  let text=type==='grab'?hintAction(k):type==='game'?'Play '+gameById(id).title:type==='doc'?'Open '+doc(id).title:
   k==='fan'?'Switch fan':locationName(k);
  if(!text){tip.hidden=true;return}
  if(tip.textContent!==text)tip.textContent=text;
  tip.hidden=false;
  tip.style.transform='translate('+Math.round(cl(x+15,8,host.clientWidth-tip.offsetWidth-8))+'px,'+
   Math.round(y>tip.offsetHeight+23?y-tip.offsetHeight-14:y+17)+'px)'
 }
 function beamPanel(){
  return '<div class="kr-beam" role="group" aria-label="Select a preview to project">'+
   [-2,0,1,2,3,4,-1].map(i=>button(i===-2?iconSVG('play')+'Project montage · 10 min':i===0?'Title':i<0?'Auto':String(i),'beam:'+i,'',i===-2?'Play exhibition montage on the wall':i===0?'Project title':i<0?'Cycle through slides':'Project Lesson '+i)
   .replace('type="button"','type="button" aria-pressed="'+(room.choice()===i)+'"')).join('')+
   '</div><div class="kr-actions">'+button('Watch with controls','display:projector','xs-primary')+'</div><p class="kr-under">Open the full presentation</p>'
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
   if(!guide||!guide.ready||guide.paused||pop)return;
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
 const cancel=()=>{if(displays.showing()){displays.collapse();return}if(activity){putBack();return}if(requested){requested=null;room.freeze();return}if(guide){endWalk();room?.freeze();hide();canvas.focus({preventScroll:true});return}if(blank()){canvas.focus({preventScroll:true})}else close()};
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
   '<h3>Explore the room</h3><p>Drag to look around. Tap the floor to walk or use the thumbstick. Open the book to read the objectives from anywhere. Tap KelloBot to say hello. Select the monitor to open Kit Arcade or the projection to watch the 10-minute exhibition montage. Walk closer to the projector to hear the music more clearly. Use the music note to mute it separately from KelloBot. Pinch or use the mouse wheel to zoom. Select a printed plan or handout to read it. Select a game poster to play. Tap the dice, a coloured container, the orange bag or a blue card to try a classroom question. Drag the card to tilt it.</p><p>Choose <b>Walk to</b> for a short walkthrough with KelloBot or pick any stop. Select the wall projection to change slides. Open <b>Photos</b> to compare your view with the exhibition, then choose <b>Return to room</b>.</p><p><b>W A S D</b> to move, arrow keys to move or turn, <b>Page Up / Down</b> to tilt, <b>C</b> to crouch, <b>Z</b> to zoom and <b>E</b> to select the centre.</p>');
  panel.scrollTop=0
 }
 const sounds=['room','dice','wheel','bag','truth'];
 function arrive(k,quiet=false){
  if(!active||pop||activity)return;
  hide();selected=k;
  if(requested){
   const r=requested;requested=null;
   if(r.id===k){requestAnimationFrame(()=>{if(active&&!pop&&!activity&&selected===k)draw(+k,r.slot)});return}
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
    line=sounds[n];
    if(guide){
     guide.ready=true;guide.tick=now();guide.elapsed=0;
     label='Walkthrough &nbsp; / &nbsp; Lesson '+n+' of 4';
     extra='<p class="kr-caption">'+esc(lines[line])+'</p><div class="kr-meter"><i></i></div>';
     items=(n>1?button('Previous','guide:prev'):'')+button('Pause','guide:pause')+button(n===4?'Finish':'Next lesson','guide:next','xs-primary')
    }else {extra=stationTools(n);items=button('Full game','game:'+ex[2])+docBtn(ex[3],1,'Materials')+docBtn('plan-'+n,1,'Plan')+docBtn(n===4?'review-4':'handout-'+n,1,n===4?'Review':'Handout')+button('Objectives','visit:board'+n)}
   }
  }else if(k==='tv'||k==='laptop'){
   label=k==='tv'?'Six games · Grade 7A':'Game library';line=k==='tv'?'arcade':'laptop';
   if(k==='tv')extra='<div class="kr-actions">'+button(iconSVG('play')+'Open Kit Arcade','display:monitor','xs-primary')+'</div>';
   items=games.filter(g=>!cardIds[g.id]).map(g=>gameBtn(g.id)).join('')
  }else if(k==='screen'){
   label='Projector';extra=beamPanel();items=[1,2,3,4].map(n=>docBtn('slides-'+n,1,'Lesson '+n)).join('')+goto('exhibition-video','Montage')
  }else if(k==='banner'){
   label='Individual Study Kit Display';items=goto('miscellaneous','My display')+button('View photographs','walk:photos')+button('Study objectives','open:assess')
  }
  card.innerHTML=x+tag(label)+'<h3>'+locationName(k)+'</h3>'+extra+'<div class="kr-row">'+items+'</div>';
  card.hidden=false;card.scrollTop=0;host.classList.add('kr-detail');
  if(n&&!hasCards())watchDeck(n);
  if(line&&!quiet)speak(line);else {hushStudio();spoken=line||''}
 }
 const failure=()=>{
  if(!active||fallback)return;fallback=true;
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
 const displays=(()=>{
  const stage=document.createElement('div');
  stage.className='kr-displays';
  stage.innerHTML='<div class="kr-live kr-cinema"><video data-projector muted loop playsinline preload="none" poster="assets/media/exhibition-montage.jpg" aria-label="Practicum II exhibition montage"></video></div>'+
   '<div class="kr-live kr-arcade"><iframe title="Kit Arcade" tabindex="-1"></iframe></div>'+
   button(iconSVG('back')+'Back to the room','display:back','kr-leave')+
   '<div class="kr-playback" hidden>'+button(iconSVG('play')+'Play montage','display:retry')+'</div>';
  host.prepend(stage);
  const video=stage.querySelector('video'),frame=stage.querySelector('iframe'),back=stage.querySelector('.kr-leave'),retry=stage.querySelector('.kr-playback');
  const feeds={projector:video.parentElement,monitor:frame.parentElement};
  const keys=['town','hall','wheel','credit','knock','quest'],ids=['cybertown','hallway-dash','colour-wheel','credit-detective','knock-knock-game','classquest-game'];
  const shown={projector:false,monitor:false},transforms={};
  let expanded='',current=-1,playing=false,blocked=false,manual=false,sleeping=false,ended=false,lastMode='',returnTo;
  const send=(restore=false)=>{
   const run=!sleeping&&!document.hidden&&!player.open&&(expanded?expanded==='monitor':shown.monitor);
   const state={kitEvent:'display',run,open:expanded==='monitor',still:reducedMotion.matches&&!expanded};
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
    const next=!ready||parked||document.hidden||!wanted()?0:inPlayer()?cl(prefs.siteLevel/100):mix*attenuation*(duck?.22:1)*slider;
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
   send();
   if(sleeping||parked||player.open||activity?.film||document.hidden){pause();return}
   if(expanded==='projector')return;
   if(score.wanted()||shown.projector&&(!reducedMotion.matches||manual))play();else pause()
  }
  function tick(){
   if(ended)return;
   score.tick();
   const stop=!!(parked||player.open||activity?.film||document.hidden);
   if(stop===sleeping)return;
   sleeping=stop;sync()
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
   room.neutral();hushStudio();spoken='';expanded=name;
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
   sync();room?.present();
   if(returnTo?.isConnected)returnTo.focus({preventScroll:true});else canvas.focus({preventScroll:true})
  }
  function retryPlay(){
   if(video.error){video.src=filmSrc;video.load()}
   playing=false;play(true)
  }
  function start(){manual=true;play(true)}
  disposers.push(()=>{ended=true;pause();score.destroy();frame.remove();siteSound.updateSoon();video.removeAttribute('src');video.load()});
  return {place,position:score.position,park:score.park,tick,expand,collapse,start,retryPlay,showing:()=>!!expanded}
 })();


 const api={displays,blank:()=>{endWalk();return blank()},hint,paper:key=>{
  const [kind,id]=key.split(':');hide();launch(id,1,kind==='game',canvas)
 },...sceneInfo(),step:siteSound.kitStep,mode,failure,stop:()=>{requested=null;endWalk();hide()},turn:()=>{requested=null;endWalk();if(!card.hidden)blank();if(!info.hidden)toast('')},busy:()=>displays.showing()||parked||player.open||!!pop||!!activity,paused:()=>displays.showing()||parked||player.open||!!pop&&host.classList.contains('kr-ready')||!!activity?.film,handsOn:hasCards,pick,
  reduced:()=>reducedMotion.matches,arrive,begin:k=>{hushStudio();spoken='';hide();if(k==='overview')toast('Exhibition overview',0);else if(k!=='floor')toast('Walking to '+locationName(k),0)},message:toast,
  frame:()=>{
   if(host.classList.contains('kr-ready'))return;
   mark(1,'Welcome to the exhibition');
   host.classList.add('kr-ready');loader.setAttribute('aria-hidden','true');
   setTimeout(()=>loader.remove(),850);
   if(!pop&&!info.hidden&&info.textContent==='Preparing the display…'){
    toast(matchMedia('(pointer:coarse)').matches?'Drag to look  ·  Tap the floor to walk':'Drag to look  ·  WASD to walk  ·  Select an object',6200)
   }
  }
 };
 disposers.push(()=>{
  active=false;clearTimeout(timer);
  if(!room)return;
  if(fallback||!canPrime()||!window.KitRoom?.park)room.dispose();
  else window.KitRoom.park(room)
 });
 handle=(a,k)=>{
  if(activity){sampleAction(a,k);return}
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
   const photo=({1:1,2:1,3:1,4:1,laptop:2,tv:5,screen:4})[selected]||0;
   roomMemory=room?.snapshot();
   if(room){
    room.freeze();room.suspend();parked=true;host.remove();
    savedWalk={host,handle,goBack,disposers,wake(overhead){
     parked=false;room.resume();
     if(overhead)room.focus('overview',true);
     else room.restore(roomMemory);
     room.present();canvas.focus({preventScroll:true})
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
  room=window.KitRoom(window.THREE,host,api);canvas=host.querySelector('canvas');
  if(overview)room.focus('overview',true);
  else if(roomMemory)room.restore(roomMemory);
  const voice=!queued&&!roomMemory;
  if(queued){const next=queued;queued=null;handle(...next)}
  mark(.86,'Lighting the room…');room.present();
  if(voice&&active)speak('room')
 }).catch(e=>{console.warn('Walkthrough unavailable',e.message);failure()})
}


function roomView({photo=-1,unavailable=false,pick='',overview=false}={}){
 if(photo<0&&!unavailable)return walkView(overview);
 const i=Math.max(0,photo),[id,caption]=gallery[i],ex=exhibits.find(r=>r[0]===pick);
 const galleryLinks=gallery.map(([src,name],j)=>chip(pic(art(src),'')+name,'photo:'+j,j===i)).join('');
 const shortcuts=exhibits.map(([key,title],j)=>chip('<small>0'+(j+1)+'</small>'+title,'pick:'+key,key===pick)).join('');
 let details='';
 if(ex){
  if(ex[2])details=gameBtn(ex[2],'Play activity')+docBtn(ex[3],1,'Materials');
  else if(pick==='boards')details=button('Review objectives','open:assess','xs-primary');
  else if(pick==='screen')details=button('Explore material design','open:making','xs-primary');
  else details=games.filter(g=>!cardIds[g.id]).map(g=>gameBtn(g.id)).join('');
  details=voice(pick)+'<div class="xs-row">'+details+'</div>'
 }
 const nav=button(iconSVG('back'),'prev','xs-tool','Previous photograph')+button(iconSVG('back'),'next','xs-tool xs-right','Next photograph');
 const controls='<label>Zoom <input type="range" min="100" max="300" value="100" id="xs-zoom"></label>'+tool('redo','reset','Reset view');
 const ret=unavailable?button('Retry 3D','open:room','xs-link'):button('Overview','overview','xs-link')+button(roomMemory?'Return to room':'Walk inside','open:room','xs-primary');
 show('<div class="xs-room xs-album"><section class="xs-area">'+feature('Photograph '+(i+1)+' of '+gallery.length,caption)+
 '<div class="xs-cam">'+pic(art(id),caption,'xs-gallery')+'</div><div class="xs-controls">'+nav+controls+ret+'</div></section>'+
 '<aside class="xs-side"><div class="xs-caption">'+actorBox()+tag('Individual Study Kit Display')+'<h3>'+(ex?ex[1]:'Exhibition photographs')+'</h3>'+
 (unavailable?'<p>3D is unavailable in this browser. You can still explore the photographs and lesson materials here.</p>':'')+details+'</div>'+
 '<div class="xs-list">'+galleryLinks+'</div><hr>'+'<div class="xs-tools-label">'+tag('Teaching materials')+'</div>'+'<div class="xs-library">'+shortcuts+'</div></aside></div>');
 const cam=q('.xs-cam'),image=q('.xs-gallery'),slider=q('#xs-zoom');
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
  if(a==='pick')opening('room',{unavailable,pick:k,photo:({dice:1,wheel:1,bag:1,truth:1,boards:0,screen:4,laptop:2})[k]});
  if(a==='photo'||a==='prev'||a==='next')opening('room',{unavailable,photo:a==='photo'?+k:(i+(a==='prev'?-1:1)+gallery.length)%gallery.length});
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
 planRoom();readingStart=now();track=/^chapter-[1-5]$/.test(activePage.id);
 if(activePage.id==='home'){resume=saved('bookmark');resumeButton()}
 setTimeout(checkRead,2000)
}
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
window.portfolioStudio={get open(){return box.open},project,command,signal,page,observeGame};

})();

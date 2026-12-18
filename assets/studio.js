(()=>{
'use strict';
const lines={"project": "Take a closer look. You can turn the projection, enlarge it, or open the original source.", "room": "Welcome to the Individual Study Kit Display. Kelvin brought the materials from all four lessons to the college. Pick something to explore.", "dice": "Add the two numbers to find your picture. Can you explain what makes a choice safe?", "wheel": "Look closely at the message. What warning sign would make you stop before you open a link?", "bag": "Imagine you found a picture for a project. Who made it, and do you have permission to use it?", "truth": "A friend asks for your password. Which right are you protecting when you keep it private?", "laptop": "Here's the laptop. You can try any of the classroom games here.", "boards": "Each of these four posters sets out what the students should be able to do by the end of a lesson.", "screen": "Here you can see how the materials came together, from the first picture cards to the final slides.", "choice1": "The team answered correctly. But how would you know whether every student understood?", "reveal1": "Kelvin kept the teams. In the next lesson he paused before calling on one student, then asked for the warning sign.", "choice2": "A student can see the message, but has trouble reading it. How would you give that student a turn?", "reveal2": "The games could read the words aloud. Students could listen, make a choice, and explain their thinking.", "choice3": "Two posters look almost the same. How would you check that the student knows who deserves credit?", "reveal3": "In Credit Detective, students used clues to find the original creator and choose the credit line.", "choice4": "The points are on the screen. What else would you listen for before the lesson ends?", "reveal4": "Kelvin asked for an individual explanation. The points showed participation. The explanation showed the reasoning behind a choice.", "student1": "Think about what a good digital citizen would do. Then try the choices yourself.", "student2": "Watch for messages that put pressure on you to act quickly. Look for the warning sign.", "student3": "Follow the clues. Who made the work, and how should you use it?", "student4": "Think about the right you want to protect, and what you can do to protect it.", "teacher": "Take the teacher's seat. Choose an objective to see the activity, the materials, and how Kelvin checked for understanding.", "making": "These materials took shape over fifty two days. Move the line across the slide to see what changed.", "done": "You've finished this lesson. You can play the classroom game or see how Kelvin taught it.", "encourage": "Take your time. What clue did you notice? Try explaining the choice in your own words.", "finish": "Four lessons. Twenty-two students. And a teacher who was learning just as much as they were."};
const kb=window.studioGuide, study=window.KBstudy, q=(s,base=box)=>base.querySelector(s), qa=(s,base=box)=>[...base.querySelectorAll(s)], esc=escapeHTML;
const box=document.createElement('dialog'),cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=p=>cl(p)**2*(3-2*cl(p)),now=()=>performance.now()/1000;
const pagesMap={room:'3D display',lesson:'Lessons',change:'Teaching decisions',making:'Making of',assess:'Assessor',projector:'Projector',credits:'Credits'};
const ico={sound:'M11 5 6 9H3v6h3l5 4ZM15 8q4 4 0 8M18 5q7 7 0 14',quiet:'M11 5 6 9H3v6h3l5 4Zm4 4 6 6m0-6-6 6',close:'M5 5 19 19M19 5 5 19',back:'M20 12H4M11 5l-7 7 7 7',play:'M6 4 20 12 6 20Z',project:'M4 3h16v13H4zM12 16v5M8 21h8M8 7h8m-8 4h4',kit:'M2 7 12 2l10 5v10l-10 5-10-5ZM2 7l10 5 10-5M12 12v10',big:'M14 4h6v6M4 14v6h6M20 4l-6 6M4 20l6-6',redo:'M4 4v6h6M4 10a8 8 0 1 1 0 5'};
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
let source,spoken='',ticket=0,muted=false,nav='',started,loop=0,painted=-1,disposers=[],step=null,handle=null,goBack=null,slide=0,srcDeck=[],lessonNo=1,playerFocus,stageMuted=false;
function loadSound(id){
 const group=/^(question|why)/.test(id)?'practice':'voice';
 if(!bank[group])bank[group]=new Promise((ok,fail)=>{
  const s=document.createElement('script');s.src='assets/studio-'+group+'.js?v=44';
  s.onload=()=>{s.remove();ok(group==='voice'?window.studioVoice:window.studioPractice)};s.onerror=()=>{s.remove();delete bank[group];fail()};document.head.append(s)
 });
 return bank[group]
}
function hushStudio(){
 ticket++;
 if(source){source.onended=null;try{source.stop()}catch{}source.disconnect();source=null}
 if(window.kelloSpeaking){window.kelloSpeaking=false;siteSound.refresh()}
}
async function speak(id){
 hushStudio();spoken=id;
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
  source.start();window.kelloSpeaking=true;siteSound.refresh()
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
 if(body.scrollTop>0&&nav!=='credits'){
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
 qa('.xs-help').forEach(n=>n.remove());
 if(!box.open){
  showMenu(false);if(settings.open)settings.close();
  pauseVideos(main);stopExternal();kb.borrow();muted=options.muted??(stageMuted||!kb.voice());
  root.classList.add('studio-open');box.showModal();cycle();loop=requestAnimationFrame(animate);
  if(!muted&&kb.volume())try{kb.context()}catch{}
 }
 dispose();nav=key;started=now();
 box.dataset.view=key;box.setAttribute('aria-label','Practicum II · '+pagesMap[key]);
 qa('[data-pagekey]').forEach(e=>{e.setAttribute('aria-pressed',String(e.dataset.pagekey===key))});
 q('select').value=key;q('.xs-back').hidden=true;voiceUI();
 q('.xs-view').replaceChildren();q('.xs-view').scrollTop=0;
 siteSound.cue('tap',1,.56);
 const view={room:roomView,lesson:lessonView,change:changeView,making:makingView,assess:assessView,projector:projection,credits:creditsView}[key];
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
 dispose();cancelAnimationFrame(loop);root.classList.remove('studio-open');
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
box.innerHTML='<header class="xs-head"><span class="xs-logo">'+iconSVG('kit')+' Practicum II</span>'+button(iconSVG('back'),'back','xs-tool xs-back','Back')+'<div class="xs-nav">'+Object.entries(pagesMap).map(([key,name])=>'<button data-pagekey="'+key+'" data-do="open:'+key+'">'+name+'</button>').join('')+'</div><select aria-label="Choose an experience">'+Object.entries(pagesMap).map(([key,name])=>'<option value="'+key+'">'+name+'</option>').join('')+'</select>'+button('','mute','xs-tool xs-voice','Mute KelloBot')+button(iconSVG('close'),'close','xs-tool xs-close','Close experience')+'</header><div class="xs-view" tabindex="-1"></div>';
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
  return speak(a==='speak'?k:spoken)
 }
 handle?.(a,k,m,b)
});
player.addEventListener('close',()=>{if(box.open&&playerFocus?.isConnected)playerFocus.focus({preventScroll:true});playerFocus=null});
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
 if(/^(open |start |show |launch |go to )?(assessor mode|the virtual exhibition|virtual exhibition|3d display|teaching decisions|behind the creation|closing credits|the projector|projector|experience a lesson)[.!]*$/.test(c)){
  opening(c.includes('assessor')?'assess':c.includes('decision')?'change':c.includes('creation')?'making':c.includes('credits')?'credits':c.includes('projector')?'projector':c.includes('lesson')?'lesson':'room');return true
 }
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
 ['dice','Roll and Decide',-210,35,70,'roll-web','picture-board'],
 ['wheel','Spin the Scam',-45,44,116,'scam-web','scam-tickets'],
 ['bag','Mystery Bag',105,93,90,'mystery-web','mystery-cards'],
 ['truth','True or False',249,34,109,'true-false-web','true-false-cards'],
 ['laptop','Game library',205,187,-102],
 ['boards','Specific objectives',-337,159,-5],
 ['screen','Construction films',-68,230,-215]
];
const faces=['front','back','left','right','top','bottom'];
function block(x,h,z,w,height,depth,style,content={},attr=''){
 return '<div class="xs-block '+style+'" style="--x:'+x+'px;--h:'+(-h)+'px;--z:'+z+'px;--w:'+w+'px;--b:'+height+'px;--d:'+depth+'px" '+attr+'>'+faces.map(f=>'<div class="bf-'+f+'">'+(content[f]||'')+'</div>').join('')+'</div>'
}
function diorama(){
 const img=(id,p)=>pic(pageURL(id,p),'');
 const wall=n=>'<div class="xs-bill"><strong>LESSON 0'+n+'</strong><b>SPECIFIC OBJECTIVES</b>'+study.plans[n].objectives.map(t=>'<p>'+esc(t)+'</p>').join('')+'</div>';
 let s=block(0,-11,0,685,22,448,'xs-floor')+block(-342,171,0,10,365,448,'xs-wall',{right:'<div class="xs-louvres"></div>'+[1,2,3,4].map(wall).join('')},'data-item="boards"')+
 block(0,171,-221,674,365,10,'xs-wall xs-backwall',{front:'<div class="xs-louvres"></div><div class="xs-banner">KELVIN SOOKNANAN<small>DIGITAL LITERACY &nbsp; / &nbsp; GRADE 7A</small></div>'});
 s+=block(-67,174,-209,316,185,9,'xs-screen',{front:pic('assets/media/exhibition-montage.jpg','')+'<b>▶</b>'},'data-item="screen"');
 s+=block(0,1,51,633,2,310,'xs-mat')+block(199,97,-106,224,15,148,'xs-desk');
 for(const a of [-1,1])for(const b of [-1,1])s+=block(199+a*97,45,-106+b*61,13,90,13,'xs-desk');
 s+=block(202,109,-104,150,8,90,'xs-metal',{top:'<div class="xs-keys"></div>'})+block(202,160,-146,150,96,7,'xs-metal',{front:pic(visual('cybertown'),'')},'data-item="laptop"');
 s+=block(-209,5,70,178,5,133,'xs-book',{top:img('picture-board',1)},'data-item="dice"');
 for(let i=0;i<2;i++)s+=block(-237+54*i,29,86,43,43,43,'xs-die xs-die'+i,{front:i?'6':'●',top:i?'0':'⠿',right:i?'6':'⠶',left:i?'0':'●',back:'3',bottom:'5'},'data-item="dice"');
 for(let i=0;i<4;i++)s+=block(-81+i%2*57,19,59+Math.floor(i/2)*55,52,33,45,'xs-bin bin'+i,{top:'<b>0'+(i+1)+'</b>'},'data-item="wheel"');
 s+=block(92,48,85,93,90,78,'xs-mystery',{front:'?',top:'<i></i>',right:'?'},'data-item="bag"');
 for(let i=0;i<3;i++)s+=block(206+i*25,6+i*3,101,83,5,100,'xs-book',{top:img('true-false-cards',i+1)},'data-item="truth"');
 for(let i=0;i<3;i++)s+=block(-232+96*i,6,-61,80,8,101,'xs-book',{top:img('handout-'+(i+1),1)},'data-item="boards"');
 s+=block(-225,55,-157,78,106,52,'xs-coral',{front:'<b>7A</b>'});
 return s
}
// Load the walkthrough on demand so ordinary chapter navigation never downloads a 3D engine.
let roomBundle;
function prepareRoom(){
 if(roomBundle)return roomBundle;
 const asset=name=>new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src='assets/room/'+name+'.js?v=45';
  s.onload=()=>{s.remove();resolve()};s.onerror=()=>{s.remove();reject(new Error(name))};
  document.head.append(s)
 });
 roomBundle=Promise.all([window.THREE?null:asset('three.min'),window.KitRoom?null:asset('walk'),location.protocol==='file:'&&!window.KitPrints?asset('prints'):null]).catch(e=>{roomBundle=null;throw e});
 return roomBundle
}
function walkView(){
 const shapes={pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM9 10a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
 down:'m6 9 6 6 6-6',grid:'M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4',photos:'M3 4h18v16H3zM3 16l6-6 5 5 3-3 4 4M15 8h.1',
 zoom:'M16 16l5 5M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0M10 7v6M7 10h6',stand:'M8 20v-7h8l-3-5h-3L6 11M16 4a1.8 1.8 0 1 0 .1 0M3 20h18M17 9l4 4',
 home:'M4 11 12 4l8 7v10h-6v-6h-4v6H4z',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3h.01'};
 const glyph=id=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+shapes[id]+'"/></svg>';
 const ctl=(ico,cmd,lab,word='')=>button(glyph(ico)+word,'walk:'+cmd,'kr-tool',lab);
 const names={entry:'Kit display',1:'Roll and Decide',2:'Spin the Scam',3:'Mystery Bag',4:'True or False',screen:'Wall projection',banner:'Study banner',tv:'Gaming station',laptop:'Projector desk',room:'Classroom'};
 const zones=['entry','screen','1','2','3','4','banner','laptop','tv','room'];
 function locationName(k){return /^board/.test(k)?'Lesson '+k.slice(5)+' objectives':names[k]||''}
 show('<div class="kr"><canvas tabindex="0" aria-label="First-person view of the Individual Study Kit Display. Drag to look, tap the floor to walk, or choose a stop from Walk to."></canvas>'+
 '<div class="kr-top"><div>'+button(glyph('pin')+'Walk to'+glyph('down'),'walk:menu','kr-menu')+'</div><div>'+
 ctl('grid','orbit','Orbit view','<span>Overview</span>')+ctl('photos','photos','Original photographs','<span>Photos</span>')+ctl('help','help','How to explore')+'</div></div>'+
 '<section class="kr-pop" hidden></section><div class="kr-aim"></div><div role="status" class="kr-info">Preparing the display…</div>'+
 '<div class="kr-stick" aria-hidden="true"><i></i></div><div class="kr-tools">'+ctl('home','home','Return to the entrance')+ctl('stand','stand','Crouch')+ctl('zoom','zoom','Zoom in')+'</div>'+
 '<section class="kr-sheet" hidden></section></div>');
 const host=q('.kr'),panel=q('.kr-pop'),card=q('.kr-sheet'),info=q('.kr-info'),menuBtn=q('.kr-menu'),canvas=q('.kr canvas');
 let active=true,room=null,pop='',selected='',timer,fallback=false;
 const toast=(s,t=3400)=>{clearTimeout(timer);info.textContent=s;info.hidden=!s;if(t)timer=setTimeout(()=>info.hidden=true,t)};
 function blank(){
  const had=pop||!card.hidden;pop='';panel.hidden=true;panel.replaceChildren();card.hidden=true;menuBtn.setAttribute('aria-expanded','false');
  host.classList.remove('kr-detail');return !!had
 }
 const hide=()=>{blank();selected='';toast('')};
 const cancel=()=>{if(blank()){canvas.focus({preventScroll:true})}else close()};
 goBack=cancel;q('.xs-back').hidden=true;
 const x=button(iconSVG('close'),'walk:dismiss','kr-x','Dismiss');
 const options=()=>zones.map((k,i)=>button('<b>'+([1,2,3,4].includes(+k)?'0'+k:glyph(i===0?'home':'pin'))+'</b>'+locationName(k),'visit:'+k,selected===k?'is-on':'')).join('');
 function popup(which){
  if(which===pop){blank();return}
  blank();pop=which;toast('');room?.neutral();panel.hidden=false;
  const menu=pop==='menu';
  menuBtn.setAttribute('aria-expanded',String(menu));
  panel.innerHTML=x+tag(menu?'Individual Study Kit Display':'First-person controls')+(menu?
   '<div class="kr-places">'+options()+'</div><div class="kr-row">'+[1,2,3,4].map(n=>button('Objectives '+n,'visit:board'+n)).join('')+'</div>':
   '<h3>Explore the room</h3><p>Drag to look around. Tap clear floor to walk there, or steer with the thumbstick. Tap the materials, wall posters, laptop or TV to take a closer look.</p><p>Use <b>Walk to</b> for a guided path. The lower controls take you home, let you crouch and change the zoom.</p><p><b>W A S D</b> to move, arrow keys to move or turn, <b>Page Up / Down</b> to tilt, <b>C</b> to crouch, <b>Z</b> to zoom and <b>E</b> to select the centre.</p>');
  panel.scrollTop=0
 }
 const sounds=['room','dice','wheel','bag','truth'];
 function arrive(k){
  if(!active||pop)return;
  hide();selected=k;
  if(k==='floor'||k==='room'||k==='entry')return;
  const n=k.startsWith('board')?Number(k.slice(5)):Number(k);
  let label='',items='',extra='',line='';
  if(n){
   const ex=exhibits[n-1];label='Lesson '+n;
   if(k.startsWith('board')){
    line='boards';extra='<ol>'+study.plans[n].objectives.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>';
    items=button('View activity','visit:'+n,'xs-primary')+docBtn('plan-'+n,1,'Lesson plan')+docBtn('slides-'+n,1,'Slides')
   }else{
    line=sounds[n];items=gameBtn(ex[5],'Play')+docBtn(ex[6],1,'Materials')+docBtn('plan-'+n,1,'Plan')+docBtn(n===4?'review-4':'handout-'+n,1,n===4?'Review':'Handout')+button('Objectives','visit:board'+n)
   }
  }else if(k==='tv'||k==='laptop'){
   label='Game library';line='laptop';
   items=games.filter(g=>!cardIds[g.id]).map(g=>gameBtn(g.id)).join('')
  }else if(k==='screen'){
   label='Lesson slides';items=[1,2,3,4].map(n=>docBtn('slides-'+n,1,'Lesson '+n)).join('')+goto('exhibition-video','Montage')
  }else if(k==='banner'){
   label='Individual Study Kit Display';items=goto('miscellaneous','My display')+button('View photographs','walk:photos')+button('Study objectives','open:assess')
  }
  card.innerHTML=x+tag(label)+'<h3>'+locationName(k)+'</h3>'+extra+'<div class="kr-row">'+items+'</div>';
  card.hidden=false;card.scrollTop=0;host.classList.add('kr-detail');
  if(line)speak(line)
 }
 const failure=()=>{
  if(!active||fallback)return;fallback=true;
  opening('room',{overview:true,unavailable:true})
 };
 const action=what=>q('[data-do="walk:'+what+'"]');
 const mode=(low,zoomed)=>{
  for(const [k,state,label] of [['stand',low,low?'Stand up':'Crouch'],['zoom',zoomed,zoomed?'Zoom out':'Zoom in']]){
   const e=action(k);e.setAttribute('aria-pressed',state);e.setAttribute('aria-label',label);e.title=label
  }
 };
 const api={blank,plans:study.plans,game:gameById,goals:[...document.querySelectorAll('#objectives li')].map(el=>el.textContent.trim()),step:siteSound.kitStep,mode,failure,stop:hide,turn:()=>{if(!card.hidden)blank();if(!info.hidden)toast('')},busy:()=>player.open||!!pop,
  reduced:()=>reducedMotion.matches,arrive,begin:k=>{hide();if(k!=='floor')toast('Walking to '+locationName(k),0)},message:toast,
  frame:()=>{host.classList.add('kr-ready')}
 };
 disposers.push(()=>{active=false;clearTimeout(timer);room?.dispose()});
 handle=(a,k)=>{
  if(a==='visit'&&room){blank();room.focus(k);canvas.focus({preventScroll:true});return}
  if(a!=='walk')return;
  if(k==='orbit'||k==='photos'){opening('room',k==='orbit'?{overview:true}:{photo:0});return}
  if(k==='menu'||k==='help'){popup(k);return}
  if(k==='dismiss'){blank();canvas.focus({preventScroll:true});return}
  if(!room)return;
  blank();canvas.focus({preventScroll:true});
  if(k==='home')room.focus('entry');else room.cmd(k)
 };
 // Esc dismisses the open sheet before closing the studio.
 on(box,'cancel',e=>{if(pop||!card.hidden)e.preventDefault()});
 prepareRoom().then(()=>{
  if(!active)return;
  if(!canvas.getContext('webgl2',{antialias:true,powerPreference:'low-power'})&&!canvas.getContext('webgl',{antialias:true,powerPreference:'low-power'}))return failure();
  room=window.KitRoom(window.THREE,host,api);
  if(!pop)toast(matchMedia('(pointer:coarse)').matches?'Drag to look  ·  Tap the floor to walk':'Drag to look  ·  WASD to walk  ·  Select an object',6200);
  speak('room')
 }).catch(e=>{console.warn('Walkthrough unavailable',e.message);failure()})
}


function roomView({item='',photo=-1,overview=false,unavailable=false}={}){
 if(!overview&&!item&&photo<0)return walkView();

 let selected='',yaw=-33,turn=-33,zoom=1,mag=1,pitch=24,radius=1,drag=null,didDrag=false,prev=0,spot=null,walkAt=0;
 const markers=exhibits.map(([id,name],i)=>button('0'+(i+1),'pick:'+id,'xs-marker',name)).join('');
 const captions=exhibits.map(([id,name],i)=>chip('<small>0'+(i+1)+'</small>'+name,'pick:'+id,false)).join('');
 show('<div class="xs-room"><section class="xs-area">'+feature('Cyril Potter College of Education','Individual Study Kit Display')+
 '<div class="xs-cam">'+(photo<0?'<div class="xs-world">'+diorama()+'</div>'+actorBox()+markers:pic(art(gallery[photo][0]),gallery[photo][1],'xs-gallery'))+'</div>'+
 '<div class="xs-controls">'+(photo<0?'<label>Orbit <input aria-label="Orbit display" type="range" min="-80" max="27" value="-33" id="xs-angle"></label>':'')+'<label>Zoom <input type="range" min="75" max="220" value="100" id="xs-zoom"></label>'+tool('redo','reset','Reset view')+button(photo<0?'Photos':'Overview','switch','xs-link')+button('Walk inside','open:room','xs-primary')+'</div></section><aside class="xs-side">'+(photo<0?'<div class="xs-caption"></div><div class="xs-list">'+captions+'</div>':'<div class="xs-caption">'+tag('Original photographs')+'<h3>'+gallery[photo][1]+'</h3></div><div class="xs-list">'+gallery.map(([id,name],i)=>chip(pic(art(id),'')+name,'photo:'+i,i===photo)).join('')+'</div>')+'</aside></div>');
 const cam=q('.xs-cam'),field=q('.xs-world'),robot=q('.xs-bot'),pins=qa('.xs-marker'),range=q('#xs-zoom'),angle=q('#xs-angle'),image=q('.xs-gallery');
 let px=0,py=0,prevPose=[77,3,179],origin=prevPose,dest=prevPose,pointDir=1;
 const pick=id=>{
  const info=exhibits.find(e=>e[0]===id);selected=id;
  let content='';
  if(info){
   const [key,name,x,h,z,g,d]=info;
   content=feature('Exhibit 0'+(exhibits.indexOf(info)+1),name)+voice(key)+'<div class="xs-row">';
   if(g)content+=gameBtn(g,'Play activity')+docBtn(d,1,'Materials');
   if(key==='boards')content+=button('Explore 10 objectives','open:assess','xs-primary');
   if(key==='screen')content+=button('Watch the making of','open:making','xs-primary');
   content+='</div>';
   if(key==='laptop')content+='<div class="xs-library">'+games.map(g=>button(pic(visual(g.id),'')+esc(g.title),'game:'+g.id,'xs-chip')).join('')+'</div>';
   if(id==='dice')qa('.xs-die').forEach((el,i)=>{el.animate([{rotate:'0deg',translate:'0 0'},{rotate:'y 360deg',translate:'0 -80px',offset:.45},{rotate:'y 720deg',translate:'0 0'}],{duration:900+i*140,easing:'ease-in-out'});q('.bf-front',el).textContent=i?Math.random()>.5?'6':'0':String(1+Math.floor(Math.random()*6))});
   if(id==='bag')q('.xs-mystery i').animate([{translate:'0'},{translate:'0 -26px'},{translate:'0'}],{duration:720});
   turn=id==='boards'?-62:id==='screen'?-10:-27;angle.value=turn;
   origin=prevPose;dest={dice:[-82,3,166],wheel:[59,3,179],bag:[64,3,184],truth:[154,3,158],laptop:[124,105,-54],boards:[-186,3,5],screen:[-63,3,12]}[id];pointDir=dest[0]>x?-1:1;walkAt=now();if(cam.getBoundingClientRect().bottom<120)cam.scrollIntoView({block:'center',behavior:'smooth'})
  }else content=tag('Virtual exhibition')+'<h3>Explore the kit</h3>'+voice('room')+'<p>Drag to turn the room. Select a numbered object or choose one below.</p>';
  q('.xs-caption').innerHTML=content;
  qa('.xs-list button, .xs-marker').forEach(e=>{e.classList.toggle('is-on',e.dataset.do==='pick:'+id);e.setAttribute('aria-pressed',String(e.classList.contains('is-on')))});
  q('.xs-side').scrollTop=0;speak(id||'room')
 };
 if(photo<0)pick(item);
 if(unavailable)q('.xs-caption').insertAdjacentHTML('afterbegin','<p>The walkthrough needs WebGL and its local files. You can still explore the overview and original photos.</p>');
 const resize=()=>{radius=Math.min(cam.clientWidth/881,cam.clientHeight/715)};
 const observer=new ResizeObserver(resize);observer.observe(cam);disposers.push(()=>observer.disconnect());resize();
 const placePhoto=()=>{if(!image)return;const a=cam.clientWidth*Math.max(0,mag-1)/2,b=cam.clientHeight*Math.max(0,mag-1)/2;px=cl(px,-a,a);py=cl(py,-b,b);image.style.transform='translate('+px+'px,'+py+'px) scale('+mag+')'};
 on(range,'input',()=>{mag=range.value/100;placePhoto()});
 if(angle)on(angle,'input',()=>turn=+angle.value);
 on(cam,'pointerdown',e=>{if(e.target.closest('button'))return;drag={x:e.clientX,y:e.clientY,a:turn,p:pitch,px,py,id:e.pointerId,item:e.target.closest('[data-item]')?.dataset.item};cam.setPointerCapture(e.pointerId);didDrag=false});
 on(cam,'pointermove',e=>{if(drag&&e.pointerId===drag.id){
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>5)didDrag=true;
  if(image){px=drag.px+dx;py=drag.py+dy;placePhoto()}else{turn=cl(drag.a+dx*.23,-80,27);angle.value=turn;pitch=cl(drag.p-dy*.13,12,54)}
 }});
 on(cam,'pointerup',e=>{if(drag&&e.pointerId===drag.id){if(!didDrag&&drag.item)pick(drag.item);drag=null}});
 on(cam,'pointercancel',()=>drag=null);
 handle=(a,k)=>{
  if(a==='pick')pick(k);
  if(a==='photo')opening('room',{photo:+k});
  if(a==='switch')opening('room',{photo:photo<0?0:-1,overview:true});
  if(a==='reset'){turn=-33;pitch=24;mag=1;px=py=0;range.value=100;if(angle)angle.value=turn;placePhoto()}
 };
 if(image)return;
 const rad=Math.PI/180;
 step=t=>{
  const gain=1-Math.exp(-Math.max(.008,t-prev)*13);prev=t;
  yaw+=(turn-yaw)*gain;zoom+=(mag-zoom)*gain;
  const scale=radius*zoom,cos=Math.cos(yaw*rad),sin=Math.sin(yaw*rad),c=Math.cos(pitch*rad),s=Math.sin(pitch*rad);
  const xy=([x,h,z])=>[scale*(x*cos+z*sin),scale*((163-h)*c+s*(z*cos-x*sin))];
  const shift=(x,y)=>'translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0)';
  const focus=exhibits.find(a=>a[0]===selected),[hx,hy]=focus?xy(focus.slice(2,5)):[0,0],pan=cl((zoom-1)*1.15);
  const place=pos=>{const [x,y]=xy(pos);return shift(x-pan*hx,y-pan*hy)};
  const value=shift(-hx*pan,-hy*pan)+' scale('+scale.toFixed(4)+') rotateX('+(-pitch)+'deg) rotateY('+yaw.toFixed(2)+'deg) translateY(163px)';
  if(field.dataset.angle!==value){
   field.style.transform=value;field.dataset.angle=value;
   pins.forEach((pin,i)=>{pin.style.transform=place(exhibits[i].slice(2,5))+' translate(-50%,-109%)'})
  }
  const dt=now()-walkAt,high=Math.abs(origin[1]-dest[1])>40,climbing=high&&(dest[1]>origin[1]?dt>1.2&&dt<2.36:dt<1.16);
  const p=smooth((dt-(high&&origin[1]>40?1.16:0))/1.2),v=high?smooth((dt-(dest[1]>40?1.2:0))/1.16):p;
  prevPose=origin.map((x,i)=>x+(dest[i]-x)*(i===1?v:p));
  robot.style.transform=place(prevPose)+' translate(-50%,-88%)';const width=cl(scale*144,66,215);
  robot.style.width=width.toFixed(1)+'px';
  const [bx,by]=xy(prevPose);
  pins.forEach((pin,i)=>{
   const [px,py]=xy(exhibits[i].slice(2,5)),diff=px-bx;
   const distance=width*.19+19;
   const collide=Math.abs(diff)<distance&&by-py> -21&&by-py<width*.79;
   pin.style.translate=collide?((diff<0?-1:1)*(distance-Math.abs(diff))).toFixed(1)+'px 0':'0'
  });
  const walking=dt<(high?2.36:1.2)&&Math.hypot(...dest.map((v,i)=>v-origin[i]))>2,dir=walking?(origin[0]>dest[0]?-1:1):pointDir;
  actor({action:climbing?'Climb':walking?'Walk':!selected?t%10<2?'Wave':'Idle':dt%7<5?'Point':'Talk',dir,pointHeight:selected==='boards'||selected==='screen'?.62:0,turn:walking?dir*.52:0})
 }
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
 show(wrap(feature('Teaching evolution   /   Classroom reconstruction',name,tabs(round,'round'))+'<div class="xs-split">'+scene+'<div class="xs-decision">'+voice(line)+'<div class="xs-picks">'+options.map(([s],i)=>button('<i>'+String.fromCharCode(65+i)+'</i>'+esc(s),'answer:'+i)).join('')+'</div><div class="xs-result" aria-live="polite"></div></div></div>'));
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
 const top=feature('Experience a lesson',lessons[n-1].name,tabs(n)+'<div class="xs-row xs-switch">'+chip('Student','student',!teacher)+chip('Teacher','teacher',teacher)+'</div>');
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
 const heads=top||feature('Assessor mode   /   10 objectives',lessons[n-1].name,tabs(n));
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
 if(watch){
  goBack=()=>opening('making',{index,pair});
  show(wrap(feature(name+'   /   Construction film',clip.title)+'<video class="xs-movie" playsinline controls preload="metadata" poster="'+clip.poster+'" src="'+clip.video+'">'+(clip.captions&&location.protocol!=='file:'?'<track src="'+clip.captions+'" kind="captions" srclang="en" label="English">':'')+'</video>'+button('Back to the timeline','back','xs-link')));
  const v=q('video');v.play().catch(()=>{});return
 }
 const left=timeline(index)+cardWrap(tag(name+'   /   '+days+' days')+'<p>'+from+' · '+first+'<br>'+to+' · '+last+'</p>'+button(iconSVG('play')+esc(clip.title),'film','xs-primary')+'<div class="xs-row">'+goto('construction-timeline','Full record')+(n?goto('film-'+n,'More footage'):goto('making-tracker','How it worked'))+'</div>');
 const right='<div class="xs-compare">'+tag('Lesson 1   /   '+caption)+'<div class="xs-scrub">'+pic(pageURL('slides-1',final),'Revised slide')+pic(pageURL('slides-1-basic',early),'Earlier slide','xs-before')+'<i></i><input aria-label="Reveal earlier or revised slide" type="range" min="0" max="100" value="48"></div><div class="xs-row xs-labels">'+docBtn('slides-1-basic',early,'Earlier · '+early)+docBtn('slides-1',final,'Revised · '+final)+'</div><div class="xs-row">'+comparePairs.map(([title],i)=>chip(title,'pair:'+i,i===pair)).join('')+'</div>'+voice('making')+'</div>';
 show(wrap(feature('Behind the creation','52 days in the making')+'<div class="xs-split xs-making"><div>'+left+'</div>'+right+'</div>'));
 on(q('.xs-scrub input'),'input',e=>q('.xs-scrub').style.setProperty('--split',e.target.value+'%'));
 if(index===0&&pair===0)speak('making');
 handle=(a,k)=>{
  if(a==='period'||a==='pair'||a==='film')opening('making',{index:a==='period'?+k:index,pair:a==='pair'?+k:pair,watch:a==='film'})
 }
}

const shots=[
 ['Skeldon High School','Grade 7A','classroom-lesson-3',true],
 ['Digital Literacy','Four lessons','classroom-lesson-4',true],
 ['Design and construction','Kelvin Sooknanan','teaching-materials'],
 ['Individual Study Kit Display','Cyril Potter College of Education','full-exhibition-display'],
 ['With thanks to','Mr. Mahendra Algu and the students of Grade 7A','presenting-the-kit'],
 ['Practicum II','Kelvin Sooknanan','exhibition-portrait'],
 ['KelloBot',lines.finish]
];
function creditsView(){
 const clip=r=>r[3]?'<video playsinline muted loop preload="metadata" poster="assets/media/'+r[2]+'.jpg" src="assets/media/'+r[2]+'.mp4"></video>':r[2]?pic(art(r[2]),r[0]):actorBox();
 show('<div class="xs-credits">'+shots.map((r,i)=>'<div class="xs-shot" aria-hidden="true">'+clip(r)+'<div class="xs-credit-copy">'+tag(r[0])+'<h2>'+esc(r[1])+'</h2></div></div>').join('')+'<div class="xs-endbar"><div class="xs-reel"><i></i></div><div class="xs-row">'+button('Pause','pause','xs-link')+button('Replay','replay','xs-link')+button('Skip credits','close','xs-link')+'</div></div></div>');
 disposers.push(()=>q('.xs-voice').disabled=false);
 const cards=qa('.xs-shot'),meter=q('.xs-reel i'),pause=q('[data-do="pause"]');
 let last=now(),index=-1,time=0,paused=false,heldByPage=false;
 function sync(){
  const video=q('video',cards[index]||box);q('.xs-voice').disabled=paused;
  if(paused||heldByPage){hushStudio();video?.pause()}
  else{
   if(index===6&&time<=31&&!source)speak('finish');
   if(video){video.muted=true;video.play().catch(()=>{})}
  }
  pause.textContent=paused?'Resume':'Pause';last=now()
 }
 handle=a=>{
  if(a==='pause'){paused=!paused;if(index===6&&!paused)time=30;sync()}
  if(a==='replay')opening('credits',{muted});
 };
 on(document,'visibilitychange',()=>{heldByPage=document.hidden;if(index===6&&!heldByPage&&time<36)time=30;sync()});
 step=()=>{
  const t=now(),dt=Math.min(.42,t-last);last=t;
  if(paused||heldByPage)return;
  time+=dt;
  const i=Math.min(6,Math.floor(time/5));
  if(index!==i){
   if(index>=0){cards[index].classList.remove('is-live');cards[index].setAttribute('aria-hidden','true');q('video',cards[index])?.pause()}
   index=i;cards[i].classList.add('is-live');cards[i].setAttribute('aria-hidden','false');sync()
  }
  if(i===6){
   const age=time-30;actor({action:age<1?'Tidy':age<5.7?'Talk':age<6.3?'Wink':'Wave',variant:0,phase:cl(age),turn:-.33*(1-cl(age))});
   if(age>8.3&&!source)return close()
  }
  meter.style.width=cl(time/38.3)*100+'%';
  const media=q('video,img',cards[i]);if(media)media.style.transform='scale('+(1+.017*(time%5))+')'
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
 readingStart=now();track=/^chapter-[1-5]$/.test(activePage.id);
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
  if(!player.open||!frame.isConnected||e.source!==frame.contentWindow||e.origin!==location.origin||e.data?.type!=='ks-practice'||typeof e.data.right!=='boolean')return;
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
window.portfolioStudio={get open(){return box.open},project,command,signal,page,observeGame,credits:mute=>opening('credits',{muted:mute})};

})();

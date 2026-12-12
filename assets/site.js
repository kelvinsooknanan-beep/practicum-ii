'use strict';

const catalog = window.portfolioAssets;
const supplement = window.portfolioSupplement;
const pages = [...document.querySelectorAll('[data-page]')];
const navigation = [...document.querySelectorAll('.nav a')];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const progress = document.querySelector('.reading-progress');
const mainHeader = document.getElementById('site-header');
const main = document.getElementById('main');
const photoViewer = document.getElementById('kit-photo-viewer');
const photoLinks = [...document.querySelectorAll('.kit-photo a')];
let activePage;

let revealObserver;
let navigationRequest;
let photoIndex = 0;

const lessons = [
  {name:'Safe Online Behaviour', description:'Use pictured situations to explain safe choices before applying the same reasoning in CyberTown.'},
  {name:'Online Dangers', description:'Examine messages for signs of cyberbullying, phishing or scams, then choose a safe response.'},
  {name:'Plagiarism and Giving Credit', description:'Decide when permission and credit are needed, then use the clues in Credit Detective.'},
  {name:'Rights and Responsibilities', description:'Explain which right a choice protects and practise responding safely in Knock Knock.'},
];

const escapeHTML = value => String(value).replace(/[&<>"']/g, match => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[match]));
const byLesson = (items, lesson) => items.filter(item => item.lesson === lesson);
function mediaPlayer(record) {
  const {title, video, poster, captions, supporting, watch} = record;
  return `<figure class="media-card"><figcaption>${escapeHTML(title)}</figcaption>
    <div class="film"><video src="${video}" controls playsinline preload="none" data-poster="${poster}" aria-label="${escapeHTML(title)}" ${supporting ? 'muted' : ''}>
      ${captions ? `<track src="${captions}" kind="captions" srclang="en" label="English">` : ''}
      <a href="${video}">Open video file</a>
    </video><button class="video-play" type="button" aria-label="Play ${escapeHTML(title)}">${playIcon}</button></div>
    <p class="player-error" hidden>Playback could not start. <a href="${video}">Open the video file</a>.</p>
    ${watch ? `<div class="recording-links"><a class="original-link" href="https://www.youtube.com/watch?v=${watch}" target="_blank" rel="noopener noreferrer">Watch the full lesson on YouTube ↗</a>
      ${location.protocol !== 'file:' ? `<details class="external-recording"><summary>Play the full online recording here</summary><div data-youtube="${watch}" data-title="${escapeHTML(title)}"></div></details>` : ''}</div>` : ''}
  </figure>`;
}


const $=(s,root=document)=>root.querySelector(s);
const $$=(s,root=document)=>Array.from(root.querySelectorAll(s));
const el=id=>document.getElementById(id);
const games=[...catalog.games,...supplement.games];
const docs=[...catalog.documents,...supplement.documents];
const gameById=id=>games.find(g=>g.id===id);
const player=el('player'),stage=$('.stage',player),content=$('.content',player),expand=$('[data-expand]');
const menu=$('.menu'), library=el('library'), feature=$('.feature'), covers=$('.covers');
const playIcon='<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 2Q3 0 5 1L16 8Q17.5 9 16 10L5 17Q3 18 3 16Z" fill="currentColor"/></svg>';
$('.play-link').insertAdjacentHTML('afterbegin',playIcon);

const sets={
 'roll-web':['roll-8.webp','roll-10.webp','roll-2.webp'],
 'mystery-web':['mystery-3.webp','mystery-2.webp','mystery-1.webp'],
 'scam-web':['scam-6.png','scam-14.png','scam-9.png'],
 'true-false-web':['truth-13.png','truth-7.png','truth-5.png']
};
function art(g,live=false) {
 const fronts=sets[g.id];
 const cls=fronts?'stack '+g.id:'capture';
 const path='assets/previews/'+g.id;
 const snapshot=`<img loading="lazy" src="${path}.webp" alt="">`;
 const second=live&&['hallway-dash','cybertown','knock-knock-game','credit-detective'].includes(g.id);
 return `<span class="art ${cls}" aria-hidden="true">${fronts?fronts.map(file=>`<img loading="lazy" alt="" src="assets/games/cards/${file}">`).join(''):snapshot+(second?`<img class="scene" loading="lazy" alt="" src="${path}-scene.webp">`:'')}</span>`;
}
function gameCard(g) {
 return `<button type="button" class="tile game-tile" data-play="${g.id}" aria-label="Play ${escapeHTML(g.title)}" aria-haspopup="dialog">
   ${art(g,true)}<span class="tile-row"><strong>${escapeHTML(g.title)}</strong><span class="launch">${playIcon} Play</span></span>
   <span class="info">${escapeHTML(g.desc)}</span></button>`;
}
function fileCard(d) {
 const ppt=d.type==='PowerPoint',n=d.pages;
 return `<button type="button" class="tile doc-tile" data-doc="${docs.indexOf(d)}" aria-label="Preview ${escapeHTML(d.title)}" aria-haspopup="dialog">
 <span class="paper ${ppt?'wide':''}"><img loading="lazy" decoding="async" alt="" src="${d.path}/1.webp"></span>
 <span class="tile-row"><strong>${escapeHTML(d.title)}</strong></span>
 <span class="file-info"><span>${n} ${ppt?'slide':'page'}${n===1?'':'s'}</span><span>Preview ↗</span></span></button>`;
}
function grid(list,fn,style='') {return `<div class="tiles ${style}">${list.map(fn).join('')}</div>`}
const box=el('materials');
const types={games:'Games',film:'Videos',slides:'Slides',handouts:'Handouts'};
function renderMaterials(){
 el('lesson-resources').innerHTML=[1,2,3,4,0].map(n=>{
  const l=lessons[n-1]||{name:'ClassQuest',description:'The participation tracker organised speaking and playing turns across all four lessons.'};
  const list=byLesson(docs,n),videos=byLesson(catalog.videos,n);
  const extras=videos.filter(v=>v.supporting),film=videos.filter(v=>!v.supporting);
  const tabs={
    games:grid(byLesson(games,n),gameCard,'game-grid'),
    film:grid(film,mediaPlayer,'films')+(extras.length?`<details class="clip-list"><summary>Construction footage · ${extras.length} clips</summary>${grid(extras,mediaPlayer,'clips')}</details>`:''),
    slides:grid(list.filter(d=>d.type==='PowerPoint'),fileCard,'slides'),
    handouts:grid(list.filter(d=>d.type!=='PowerPoint'),fileCard,'printables')
  };
  const keys=Object.keys(types).slice(0,n?4:2);
  return `<article class="resource-lesson l${n}" id="${n?'lesson-'+n:'classquest'}" data-lesson="${n}" ${n===1?'':'hidden'}>
     <header class="resource-head"><h3>${l.name}</h3><p>${l.description}</p></header>
     <nav class="resource-jump" aria-label="${l.name} resources">${keys.map(k=>`<a href="#${k}-${n}">${types[k]}</a>`).join('')}</nav>
     ${keys.map(k=>`<section class="resource-block" id="${k}-${n}" aria-label="${types[k]}" ${k==='games'?'':'hidden'}>${tabs[k]}</section>`).join('')}
   </article>`;
 }).join('');
 el('classroom-media').innerHTML=supplement.classroom.map(mediaPlayer).join('');
 el('montage-media').innerHTML=mediaPlayer(supplement.montage);
 el('report-media').innerHTML=grid(byLesson(docs,0),fileCard,'printables');
}
function selectLesson(lesson,tab,animate){
 const previous=$('.resource-lesson:not([hidden])',box);
 const target=tab||$('.resource-block',lesson);
 const before=$('.resource-block:not([hidden])',previous);
 if(before!==target)pauseVideos(before);
 for(const item of $$('.resource-lesson',box))item.hidden=item!==lesson;
 for(const panel of $$('.resource-block',lesson))panel.hidden=panel!==target;
 box.dataset.selected=lesson.dataset.lesson;
 for(const link of $$('.lesson-jump a,.resource-jump a',box)){
   const active=link.hash==='#'+lesson.id||link.hash==='#'+target.id;
   if(active)link.setAttribute('aria-current','true');else link.removeAttribute('aria-current');
 }
 if(animate&&before!==target){
   const dir=(Number(lesson.dataset.lesson||0)-Number(previous.dataset.lesson||0))||($$('.resource-block').indexOf(target)-$$('.resource-block').indexOf(before));
   sweep(previous===lesson?target:lesson,Math.sign(dir));
 }
 loadPosters(target);
}
const lineup=['credit-detective','hallway-dash','true-false-web','cybertown','knock-knock-game','classquest-game','colour-wheel','roll-web','mystery-web','scam-web','safe-unsafe'].map(gameById);
let position=0,timer,rotate=!reducedMotion.matches,visible=false,hold=false;
const toggle=$('[data-rotate]');
function cycle(){
 clearTimeout(timer);
 toggle.setAttribute('aria-label',rotate?'Pause automatic slides':'Start automatic slides');
 toggle.innerHTML=rotate?'Ⅱ':playIcon;
 if(rotate&&!document.hidden&&visible&&!hold&&!player.open&&!photoViewer.open&&activePage===el('home')&&!feature.contains(document.activeElement)){
  timer=setTimeout(()=>slide(position+1,1),5000);
 }
}
function slide(next,dir){
 position=(next+lineup.length)%lineup.length;
 const g=lineup[position],title=escapeHTML(g.title);
 const last=feature.firstElementChild;
 for(const node of $$('.retired',feature))node.remove();
 feature.insertAdjacentHTML('afterbegin',`<article class="feature-slide l${g.lesson}">
  <div class="feature-copy"><p class="eyebrow">${g.lesson?'Lesson 0'+g.lesson:'All lessons'} · ${sets[g.id]?'Card game':g.id==='classquest-game'?'Participation':'Digital game'}</p>
  <h3>${title}</h3><p>${escapeHTML(g.desc)}</p>
  <div class="actions"><button class="button primary" data-play="${g.id}" aria-label="Play ${title}" aria-haspopup="dialog">${playIcon} Play</button>
  <a class="text-link" href="#${g.lesson?'lesson-'+g.lesson:'classquest'}">View materials ↗</a></div></div>
  <button class="big-art" data-play="${g.id}" aria-label="Launch ${title}" aria-haspopup="dialog">${art(g,true)}</button></article>`);
 const fresh=feature.firstElementChild;
 if(last?.isConnected){
  if(!reducedMotion.matches&&fresh.animate){
    last.classList.add('retired');last.inert=true;
    const anim=node=>node.animate([{transform:'translateX('+((node===last?0:100)*dir)+'%)'},{transform:'translateX('+((node===last?-100:0)*dir)+'%)'}],{duration:620,easing:'cubic-bezier(.25,.8,.22,1)',fill:'backwards'});
    anim(last).onfinish=()=>last.remove();anim(fresh);
  }else last.remove();
 }
 const chips=$$('button',covers);
 chips.forEach((chip,i)=>chip.setAttribute('aria-pressed',String(i===position)));
 const a=chips[position].getBoundingClientRect(),b=covers.getBoundingClientRect();
 if(a.left<b.left||a.right>b.right)covers.scrollTo({left:covers.scrollLeft+a.left-b.left-(b.width-a.width)/2,behavior:reducedMotion.matches?'instant':'smooth'});
 cycle();
}
function makeShelf(){
 covers.innerHTML=lineup.map((g,i)=>`<button data-select="${i}" aria-label="Preview ${escapeHTML(g.title)}">${art(g)}<strong>${escapeHTML(g.title)}</strong></button>`).join('');
 slide(0,1);
 toggle.onclick=()=>{rotate=!rotate;toggle.blur();cycle()};
 library.addEventListener('click',e=>{
  const b=e.target.closest('[data-select],[data-shift]');if(!b)return;
  const n=b.hasAttribute('data-shift')?position+Number(b.dataset.shift):Number(b.dataset.select);
  if(n!==position)slide(n,n>position?1:-1);
 });
 let touch;
 feature.addEventListener('touchstart',e=>{touch=e.touches[0].clientX;hold=true;cycle()},{passive:true});
 feature.addEventListener('touchend',e=>{
  const d=touch-e.changedTouches[0].clientX;
  if(Math.abs(d)>60)slide(position+Math.sign(d),Math.sign(d));
  hold=false;cycle();
 },{passive:true});
 feature.addEventListener('touchcancel',()=>{hold=false;cycle()});
 library.addEventListener('focusin',cycle);library.addEventListener('focusout',()=>setTimeout(cycle,0));
 document.addEventListener('visibilitychange',cycle);
 if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;cycle()},{threshold:.22}).observe(feature);
 else visible=true;
}
let documentRecord,pageNo,opener;
function openPlayer(record,game,source){
 if(player.open)return;
 pauseVideos(main);stopExternal();
 opener=source;
 $('#player-title').textContent=record.title;
 $('.pop',stage).href=game?record.src:record.path+'/preview.pdf';
 $('.pop',stage).textContent=game?'New tab ↗':'PDF ↗';
 content.replaceChildren();
 stage.classList.toggle('reading',!game);
 documentRecord=game?null:record;
 if(!player.showModal){window.open($('.pop',stage).href,'_blank','noopener');return}
 player.showModal();cycle();
 if(game){
  const frame=document.createElement('iframe');
  frame.title=record.title;
  frame.allow='autoplay; fullscreen; gamepad';
  frame.allowFullscreen=true;
  frame.addEventListener('load',()=>{
    if(player.open&&frame.isConnected)frame.focus({preventScroll:true});
  },{once:true});
  frame.src=record.src+(sets[record.id]?'&v=4':'');
  content.append(frame);
 }else{
  content.innerHTML=`<div class="preview-image"><img alt=""></div>
  <div class="page-tools"><button data-step="-1">← Previous</button><span class="count" role="status"></span><button data-step="1">Next →</button>
  ${record.original?`<a href="${record.path}/${record.original}" download="${escapeHTML(record.download)}">Download ${record.type==='PowerPoint'?'PowerPoint':'original'}</a>`:''}</div>`;
  changePage(1);
 }
}
function changePage(n){
 const d=documentRecord;
 if(!d||n<1||n>d.pages)return;
 const image=$('img',content);
 const label=(d.type==='PowerPoint'?'Slide ':'Page ')+n+' of '+d.pages;
 const dir=n<pageNo?-1:1;
 pageNo=n;
 image.onload=()=>{if(n===pageNo)sweep(image,dir,23)};
 image.src=d.path+'/'+n+'.webp';image.alt=d.title+' · '+label;
 $('.count',content).textContent=label;
 $('[data-step="-1"]',content).disabled=n===1;
 $('[data-step="1"]',content).disabled=n===d.pages;
}
function fullLabel(){
 const full=document.fullscreenElement===stage||player.classList.contains('max');
 expand.textContent=full?'Exit full screen':'Full screen';
}
function restoreSize(){
 if(document.fullscreenElement===stage)document.exitFullscreen().catch(()=>{});
 player.classList.remove('max');fullLabel();
}
expand.onclick=async()=>{
 if(document.fullscreenElement===stage||player.classList.contains('max')){restoreSize();return}
 if(document.fullscreenEnabled&&stage.requestFullscreen){
   try{await stage.requestFullscreen();return}catch{}
 }
 player.classList.add('max');fullLabel();
};
document.addEventListener('fullscreenchange',fullLabel);
function closePlayer(){
 restoreSize();
 if(player.open)player.close();
 content.replaceChildren();documentRecord=null;cycle();
}
player.addEventListener('cancel',e=>{
 e.preventDefault();
 if(player.classList.contains('max'))restoreSize();else closePlayer();
});
player.addEventListener('click',e=>{
 if(e.target===player||e.target.closest('[data-close]'))closePlayer();
 const step=e.target.closest('[data-step]');if(step)changePage(pageNo+Number(step.dataset.step));
});
player.addEventListener('keydown',e=>{
 if(!documentRecord)return;
 const n={ArrowLeft:pageNo-1,ArrowRight:pageNo+1,Home:1,End:documentRecord.pages}[e.key];
 if(n!==undefined){e.preventDefault();changePage(n)}
});
player.addEventListener('close',()=>{if(opener?.isConnected&&!opener.closest('[hidden]'))opener.focus({preventScroll:true});cycle()});
function stopExternal(keep){
 for(const details of $$('.external-recording[open]'))if(details!==keep){details.open=false;$('[data-youtube]',details).replaceChildren()}
}
function showPhoto(index) {
  photoIndex = (index + photoLinks.length) % photoLinks.length;
  const link = photoLinks[photoIndex];
  const thumbnail = link.querySelector('img');
  const caption = link.parentElement.querySelector('figcaption').textContent;
  const image = photoViewer.querySelector('.kit-viewer-image');
  image.src = link.href;
  image.alt = thumbnail.alt;
  photoViewer.querySelector('h2').textContent = caption;
  photoViewer.querySelector('.photo-count').textContent = `${photoIndex + 1} / ${photoLinks.length}`;
  photoViewer.querySelector('.original-link').href = link.href;
}

if (photoViewer?.showModal) {
  for (const [index, link] of photoLinks.entries()) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      showPhoto(index);
      photoViewer.showModal();
    });
  }
  photoViewer.addEventListener('click', event => {
    if (event.target === photoViewer || event.target.closest('[data-photo-close]')) photoViewer.close();
    const step = event.target.closest('[data-photo-step]');
    if (step) showPhoto(photoIndex + Number(step.dataset.photoStep));
  });
  photoViewer.addEventListener('keydown', event => {
    const step = {ArrowLeft: -1, ArrowRight: 1}[event.key];
    if (!step) return;
    event.preventDefault();
    showPhoto(photoIndex + step);
  });
}

function pauseVideos(region, keep = null) {
  for (const video of region.querySelectorAll('video')) {
    if (!video.paused && !keep?.contains(video)) video.pause();
  }
}

function loadPosters(region) {
  for (const video of region.querySelectorAll('video[data-poster]:not([poster])')) {
    if (!video.closest('.clip-list:not([open])')) video.poster = video.dataset.poster;
  }
}

function setReadingProgress() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = `scaleX(${scrollable > 0 ? Math.max(0, Math.min(1, scrollY / scrollable)) : 0})`;
}

function updateHeaderLayout() {
  document.documentElement.style.setProperty('--header-height', `${mainHeader.offsetHeight}px`);
  setReadingProgress();
}


function circuit(){
 const traces=[
  [0,95,'M600 23 H340 L284 79 H170 L154 95 H0'],
  [98,119,'M600 45 H357 L299 103 H184 L168 119 H98'],
  [240,53,'M600 6 H318 L271 53 H240'],
  [326,110,'M600 67 H369 L326 110'],
  [50,164,'M600 99 H457 L427 129 H221 L186 164 H50'],
  [139,189,'M600 124 H476 L447 153 H240 L204 189 H139'],
  [307,196,'M600 148 H489 L441 196 H307'],
  [105,231,'M600 256 H525 L491 222 H274 L222 274 H148 L105 231'],
  [219,216,'M600 292 H529 L486 249 H290 L257 216 H219'],
  [294,305,'M600 315 H512 L472 275 H362 L332 305 H294'],
  [28,299,'M600 342 H242 L199 299 H28'],
  [405,311,'M461 275 L425 311 H405']
 ];
 const paths=traces.map(([x,y,d],i)=>`<g class="wire w${i%3}" style="--lag:-${(i*1.77).toFixed(2)}s;--rate:${4.8+i%4*.95}s"><path d="${d}"/><path d="${d}" class="pulse" pathLength="100"/><circle cx="${x}" cy="${y}" r="5"/><circle cx="${x}" cy="${y}" r="2.2" class="diode"/></g>`).join('');
 return `<svg class="circuit" aria-hidden="true" viewBox="0 0 600 360" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">${paths}</svg>`;
}
function addReflections(){
 const ids=['roll-web','hallway-dash','credit-detective','knock-knock-game'];
 $$('.lesson-card').forEach((card,i)=>{
   const game=gameById(ids[i]);
   card.insertAdjacentHTML('afterbegin','<button class="reflection-image" data-play="'+game.id+'" aria-haspopup="dialog" aria-label="Play '+game.title+'">'+art(game,true)+'<span class="launch">'+playIcon+' Play '+game.title+'</span></button>');
 });
}
function animateCopy(){
 for(const p of $$('.topic>p,.hero-copy>p:not(.eyebrow),.page-head p:not(.eyebrow),.lesson-card p')){
   if(p.childElementCount||p.textContent.length<40)continue;
   const text=p.textContent;
   // Animate short groups of words and let the browser wrap the text naturally.
   const groups=text.match(/(?:\S+\s*){1,4}/g);
   if(!groups)continue;
   p.replaceChildren(...groups.map((line,i)=>{
    const part=document.createElement('span');
    part.textContent=line;
    part.style.setProperty('--offset',Math.min(10,i)*36+'ms');
    return part;
   }));
   p.classList.add('story');
 }
}
function decorate(){
 addReflections();
 animateCopy();
 const board=circuit();
 for(const header of $$('.hero,.page-head,.site-footer')){
   header.insertAdjacentHTML('afterbegin','<div class="traces" aria-hidden="true">'+board+board+'</div>');
   const page=header.closest('[data-page]');
   if(page?.id.startsWith('chapter-')){
    const number=page.id.slice(-1);
    $('.wrap',header).insertAdjacentHTML('beforeend',`<div class="chip" aria-hidden="true"><span>0${number}</span></div>`);
   }
 }
 for(const h of $$('.topic>h2')){
   const m=h.textContent.match(/^(\d\.\d) (.+)/);
   if(m)h.innerHTML=`<small>${m[1]}</small> ${escapeHTML(m[2])}`;
 }
 // Split text nodes only. Links, emphasis and the full accessible wording stay intact.
 for(const h of $$('h1,.topic>h2,.section-head h2,#map-heading,.resource-head h3')){
   h.setAttribute('aria-label',h.textContent);
   const walk=document.createTreeWalker(h,NodeFilter.SHOW_TEXT);
   let nodes=[],t,i=0;
   while(t=walk.nextNode())if(t.nodeValue.trim()&&!t.parentElement.closest('small'))nodes.push(t);
   for(const node of nodes){
    const f=document.createDocumentFragment();
    for(const part of node.nodeValue.split(/(\s+)/)){
      if(!part.trim()){f.append(part);continue}
      const w=document.createElement('span');w.className='word';w.textContent=part;
      w.style.setProperty('--delay',Math.min(i++,12)*42+'ms');f.append(w);
    }
    node.replaceWith(f);
   }
 }
}
function sweep(node,dir=1,dist=42){
 if(!node||!node.animate||reducedMotion.matches)return;
 node.animate([{opacity:.43,transform:'translate3d('+(dir*dist)+'px,0,0)'},{opacity:1,transform:'none'}],{duration:530,easing:'cubic-bezier(.2,.8,.22,1)'});
}
let lastY=0,direction=1,currentSection;
function revealOnScroll(page){
 revealObserver?.disconnect();
 for(const el of $$('.rising'))el.classList.remove('rising');
 if(reducedMotion.matches||!('IntersectionObserver' in window))return;
 const nodes=$$('h1,.eyebrow,.hero-copy>p,.hero-copy>.actions,.exhibition-portrait,.page-head p,.page-head .actions,.topic>h2,.topic>h3,.topic>p,.topic li,.references li,.lesson-card,.lesson-card p,.table-scroll,.chapter-card,.map-link,.kit-photo,.resource-head h3,.resource-head p,.tile,.media-card,.pager,.section-head h2,#map-heading,.feature,.covers',page);
 revealObserver=new IntersectionObserver(entries=>{
   let stagger=0;
   for(const item of entries){
     const node=item.target;
     if(!item.isIntersecting){node.classList.remove('rising');continue}
     if(!node.getClientRects().length)continue;
     node.style.setProperty('--travel',(direction*24)+'px');
     node.style.setProperty('--wait',Math.min(4,stagger++)*45+'ms');
     node.classList.add('rising');
   }
 },{rootMargin:'-'+Math.round(mainHeader.offsetHeight-1)+'px 0px -6% 0px',threshold:0});
 nodes.forEach(n=>revealObserver.observe(n));
}
function updateScroll(){
 if(scrollY!==lastY){direction=scrollY>lastY?1:-1;lastY=scrollY}
 setReadingProgress();
 if(!activePage)return;
 const sidebar=$('.sidebar',activePage);
 if(!sidebar)return;
 const links=$$('a',sidebar);
 let active=links[0];
 for(const a of links){
   const section=el(a.hash.slice(1));
   if(section&&activePage.contains(section)&&!section.hidden&&section.getBoundingClientRect().top<=mainHeader.offsetHeight+innerHeight*.25)active=a;
 }
 if(active!==currentSection){
   currentSection?.removeAttribute('aria-current');active?.setAttribute('aria-current','location');currentSection=active;
 }
}
function showMenu(open){
 menu.setAttribute('aria-expanded',String(open));
 mainHeader.classList.toggle('nav-open',open);
}
menu.onclick=()=>showMenu(menu.getAttribute('aria-expanded')!=='true');
let running,transitionID=0;
async function showPage(){
 const seq=++transitionID;
 const id=location.hash.slice(1)||'home';
 let target=el(id)||pages[0];
 const view=target.closest('[data-page]')||pages[0];
 if(!view.contains(target))target=view;
 const previous=activePage;
 const changed=view!==previous;
 const sign=previous&&pages.indexOf(view)<pages.indexOf(previous)?-1:1;
 const lesson=target.closest('.resource-lesson');
 const tab=target.closest('.resource-block');
 const motion=previous&&!reducedMotion.matches&&view.animate;
 const requested=navigationRequest===id;
 navigationRequest=null;
 showMenu(false);
 if(player.open)closePlayer();
 if(photoViewer.open)photoViewer.close();
 if(running){running.cancel();running=null}
 if(changed&&previous){
   pauseVideos(previous);stopExternal();
   if(motion){
    running=previous.animate([{opacity:1,transform:'none'},{opacity:.58,transform:'translate3d('+(-sign*42)+'px,0,0)'}],{duration:155,easing:'ease-in',fill:'forwards'});
    try{await running.finished}catch{}
    if(seq!==transitionID)return;
    running.cancel();running=null;
   }
 }
 for(const page of pages)page.hidden=page!==view;
 activePage=view;
 if(lesson){
   selectLesson(lesson,tab,!changed);
   target=box;
 }else if(id==='construction')selectLesson($('.resource-lesson:not([hidden])'),$('.resource-lesson:not([hidden]) .resource-block:not([hidden])'),false);
 if(changed){
  direction=1;
  if(view.id!=='chapter-3')loadPosters(view);
  else loadPosters($('.resource-lesson:not([hidden]) .resource-block:not([hidden])'));
  revealOnScroll(view);
 }
 for(const a of navigation){
  if(a.hash==='#'+view.id)a.setAttribute('aria-current','page');
  else a.removeAttribute('aria-current');
 }
 const title=$('h1',view);
 document.title=view===pages[0]?'Practicum II e‑Portfolio | Kelvin Sooknanan':title.textContent+' | Practicum II';
 const toTop=target===view;
 const dest=toTop?title:target;
 if(location.hash){dest.tabIndex=-1;dest.focus({preventScroll:true})}
 const top=toTop?0:Math.max(0,scrollY+target.getBoundingClientRect().top-mainHeader.offsetHeight-18);
 window.scrollTo({top,behavior:!changed&&motion&&requested?'smooth':'instant'});
 if(changed&&motion){
   running=view.animate([{transform:'translate3d('+(sign*65)+'px,0,0)',opacity:.58},{transform:'none',opacity:1}],{duration:490,easing:'cubic-bezier(.18,.85,.2,1)'});
 }else if(!changed&&!lesson&&!toTop){
   sweep($('h2',target)||target,sign,24);
 }
 cycle();requestAnimationFrame(updateScroll);
}
if('scrollRestoration' in history)history.scrollRestoration='manual';
renderMaterials();
selectLesson(el('lesson-1'));
decorate();makeShelf();
updateHeaderLayout();showPage();
window.addEventListener('hashchange',showPage);
window.addEventListener('scroll',updateScroll,{passive:true});
window.addEventListener('resize',updateHeaderLayout);
reducedMotion.addEventListener('change',()=>{rotate=!reducedMotion.matches;cycle();revealOnScroll(activePage)});
if('ResizeObserver' in window){
 new ResizeObserver(updateHeaderLayout).observe(mainHeader);
 new ResizeObserver(setReadingProgress).observe(main);
}
for(const video of $$('video')){
 const message=$('.player-error',video.closest('figure')),start=$('.video-play',video.parentElement);
 start.onclick=()=>{video.play().catch(()=>{if(video.error)message.hidden=false})};
 video.addEventListener('playing',()=>{start.hidden=true});
 video.addEventListener('ended',()=>{start.hidden=false});
 video.addEventListener('play',()=>{pauseVideos(main,video);stopExternal()});
 video.addEventListener('error',()=>{message.hidden=false});
 video.addEventListener('loadeddata',()=>{message.hidden=true});
}
document.addEventListener('click',event=>{
 if(!mainHeader.contains(event.target))showMenu(false);
 const a=event.target.closest('a[href^="#"]');
 if(a&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.shiftKey){
  event.preventDefault();
  const id=a.hash.slice(1);
  if(id==='main'){main.focus();return}
  navigationRequest=id;
  if(location.hash!==a.hash){
   try{history.pushState(null,'',a.hash)}catch{location.hash=a.hash;return}
  }
  showPage();return;
 }
 const b=event.target.closest('button');if(!b)return;
 if(b.dataset.play)openPlayer(gameById(b.dataset.play),true,b);
 if(b.hasAttribute('data-doc'))openPlayer(docs[Number(b.dataset.doc)],false,b);
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&mainHeader.classList.contains('nav-open')){showMenu(false);menu.focus()}
});
document.addEventListener('toggle',event=>{
 const item=event.target;
 if(item.matches('.clip-list[open]'))loadPosters(item);
 if(item.matches('.clip-list:not([open])'))pauseVideos(item);
 if(item.matches('.external-recording')){
  const host=$('[data-youtube]',item);host.replaceChildren();
  if(item.open){
    pauseVideos(main);stopExternal(item);
    const frame=document.createElement('iframe');
    frame.src='https://www.youtube-nocookie.com/embed/'+host.dataset.youtube+'?controls=1&playsinline=1&rel=0';
    frame.title=host.dataset.title;frame.allowFullscreen=true;
    frame.allow='encrypted-media; picture-in-picture; fullscreen';frame.referrerPolicy='strict-origin-when-cross-origin';
    host.append(frame);
  }
 }
},true);


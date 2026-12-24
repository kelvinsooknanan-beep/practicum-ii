'use strict';

const catalog = window.portfolioAssets;
const supplement = window.portfolioSupplement;
const pages = [...document.querySelectorAll('[data-page]')];
const navigation = [...document.querySelectorAll('.nav a')];
/* On each fresh load, start with the full exhibition. Settings follow the
   visitor through chapters and back/forward navigation in this document. */
const root=document.documentElement;
let motion='full', readingMode=false, textStep=0;
const reducedMotion={get matches(){return readingMode||motion!=='full'}};
const settings=document.getElementById('appearance');
const gear=document.getElementById('appearance-trigger');
const settingsCopy={
 full:'Moving circuits, floating icons and chapter transitions.',
 reduced:'Short fades only. The circuits and game gallery stay still.',
 off:'Pages and lessons change instantly. The gallery stays still.'
};
function setLabels(){
 el('motion-options').disabled=readingMode;
 el('motion-description').textContent=readingMode?'Animations pause while you read.':settingsCopy[motion];
 el('read-mode').setAttribute('aria-pressed',String(readingMode));
 el('reader-bar').hidden=!readingMode;
 el('text-down').disabled=textStep<=-1;
 el('text-up').disabled=textStep>=3;
 el('reader-percent').textContent=(100+textStep*10)+'%';
 root.style.setProperty('--reading-size',(1.16*(1+textStep*.10)).toFixed(3)+'rem');
}
function openSettings(){
 showMenu(false);
 setLabels();
 settings.showModal();siteSound.cue('tap',1,.8);gear.setAttribute('aria-expanded','true');cycle();
}
// Keep the nearest paragraph or resource in place as the two layouts reflow.
function preservePlace(update){
 const top=chapterTop();
 const sections=$$('.hero,.page-head,.library,.lesson-overview,.home-chapters,.topic,.topic p[data-report],.lesson-card,#materials,.table-scroll,.references li,.kit-photo',activePage);
 const anchor=sections.filter(n=>n.offsetHeight&&n.getBoundingClientRect().bottom>top).sort((a,b)=>Math.abs(a.getBoundingClientRect().top-top)-Math.abs(b.getBoundingClientRect().top-top))[0];
 const delta=anchor?anchor.getBoundingClientRect().top-top:0;
 const atStart=scrollY<8;
 const atEnd=root.scrollHeight-scrollY-innerHeight<8;
 update();setLabels();updateHeaderLayout();
 if(atStart)window.scrollTo({top:0,behavior:'instant'});
 else if(atEnd)window.scrollTo({top:root.scrollHeight,behavior:'instant'});
 else if(anchor&&anchor.offsetHeight){
   const offset=Math.max(-anchor.offsetHeight+44,Math.min(delta,innerHeight*.45));
   window.scrollTo({top:scrollY+anchor.getBoundingClientRect().top-chapterTop()-offset,behavior:'instant'});
 }
 updateScroll();requestMeasure();
}
function applyAppearance(asReader){
 silenceKello();
 const changedLayout=readingMode!==asReader;
 localExit?.();leaving?.();
 if(running){running.cancel();running=null}
 for(const item of $$('.retired',feature))item.remove();
 // Stop any remaining Web Animations without touching the embedded games.
 if(main.getAnimations)for(const a of main.getAnimations({subtree:true})){
   if(!('animationName' in a)&&!('transitionProperty' in a))a.cancel();
 }
 if(changedLayout){pauseVideos(main);stopExternal()}
 const render=()=>{
   readingMode=asReader;
   root.dataset.motion=reducedMotion.matches?'less':'full';
   root.dataset.appearance=readingMode?'read':'standard';
   if(readingMode)for(const btn of $$('.film-visible .film-toggle'))btn.click();
 };
 if(changedLayout)preservePlace(render);
 else{render();setLabels();updateScroll();requestMeasure()}
 rotate=!reducedMotion.matches;hold=false;cycle();
 revealOnScroll(activePage);
 siteSound.refresh();
}
// KelloBot reads the portfolio and the four card activities. The digital games manage their own audio.
const listenPreference='practicum-ii.listen';
let listenEnabled=true;
try{listenEnabled=localStorage.getItem(listenPreference)!=='off'}catch{}
function setListening(enabled,save=false){
 listenEnabled=enabled;
 if(!enabled)silenceKello();
 root.dataset.listening=enabled?'on':'off';
 el('listen-toggle').setAttribute('aria-pressed',String(enabled));
 for(const btn of $$('button[data-narration]'))btn.hidden=!enabled;
 if(save)try{
  if(enabled)localStorage.removeItem(listenPreference);
  else localStorage.setItem(listenPreference,'off');
 }catch{}
}
function setupQuestions(){
 const form=el('qa-form'),input=el('qa-question'),reply=el('qa-email'),status=el('qa-status');
 const direct=el('direct-email');
 function resetState(){
  status.textContent='';
  input.setCustomValidity('');
  el('qa-count').textContent=input.value.length+' / '+input.maxLength;
 }
 function sectionName(){
  const title=$('h1',activePage)?.textContent.trim()||'Practicum II';
  if(activePage.id==='chapter-3'){
   const lesson=$('.resource-lesson:not([hidden]) .resource-head h3',activePage);
   if(lesson)return 'Chapter 3 · '+lesson.textContent.trim();
  }
  return title;
 }
 function emailLink(){
  const body=input.value.trim();
  const lines=body?[body,'',sectionName()]:[];
  if(body&&reply.value.trim())lines.push('Reply to '+reply.value.trim());
  return 'mailto:kelvin.sooknanan@cpce.gy?subject='+encodeURIComponent('Practicum II question')+
         (lines.length?'&body='+encodeURIComponent(lines.join('\r\n')):'');
 }
 direct.addEventListener('click',()=>{direct.href=emailLink()});
 form.addEventListener('input',resetState);
 resetState();
 form.addEventListener('submit',event=>{
  if(!input.value.trim()){
   event.preventDefault();input.setCustomValidity('Please type a question.');input.reportValidity();return;
  }
  if(form.elements.namedItem('_honey').value){event.preventDefault();return}
  form.elements.namedItem('Section').value=sectionName();
  if(location.protocol==='file:'){
   event.preventDefault();status.textContent='Send the draft from your email app. You can also use the email address shown here.';
   location.href=emailLink();return;
  }
  // A native form keeps the question in this tab until the service confirms delivery.
  status.textContent='Check the FormSubmit tab to finish. If it didn’t open, use the email link to send your question directly.';
 });
}
function setupAppearance(){
 setupReading();
 setupQuestions();
 setListening(listenEnabled);
 el('listen-toggle').onclick=()=>preservePlace(()=>setListening(!listenEnabled,true));
 gear.onclick=openSettings;
 el('pref-close').onclick=()=>settings.close();
 settings.addEventListener('click',e=>{if(e.target===settings)settings.close()});
 settings.addEventListener('close',()=>{gear.setAttribute('aria-expanded','false');cycle()});
 settings.addEventListener('change',e=>{
  if(e.target.name!=='motion')return;
  motion=e.target.value;applyAppearance(false);
 });
 el('read-mode').onclick=()=>{
  settings.close();applyAppearance(!readingMode);
  if(readingMode&&motion==='full')window.studioGuide?.cross65('wipe');
  if(readingMode)el('exit-reading').focus({preventScroll:true});
 };
 el('exit-reading').onclick=()=>{applyAppearance(false);gear.focus({preventScroll:true})};
 el('reset-appearance').onclick=()=>{
  settings.close();motion='full';textStep=0;setListening(true,true);
  $('input[value="full"]',settings).checked=true;
  applyAppearance(false);gear.focus({preventScroll:true});
 };
 for(const [id,step] of [['text-down',-1],['text-up',1]])el(id).onclick=()=>preservePlace(()=>{textStep=Math.min(3,Math.max(-1,textStep+step))});
 setLabels();
}
function softFade(node){
 if(motion==='reduced'&&!readingMode&&node?.animate)
   return node.animate([{opacity:.56},{opacity:1}],{duration:230,easing:'ease-out'});
}

let leaving=null,localExit=null;

// The portfolio's Web Audio graph is independent of narration, videos and game frames.
const siteSound=(()=>{
 const storeKey='practicum-ii.mixer.v1';
 const toneDefaults={hover:true,click:true,hoverTone:'H8',clickTone:'C8',hoverLevel:80,clickLevel:80,pitch:0,rising:true};
 const defaults={music:'pulse',effects:'prism',siteLevel:80,musicLevel:40,effectsLevel:80,muted:false,...toneDefaults};
 const styles={
   music:['pulse','drift','lounge','tide','orbit','off'],
   effects:['prism','voltage','arcade','bamboo','ripple','off']
 };
 const descriptions={
   pulse:'Soft electronic rhythm',drift:'Airy floating chords',lounge:'Mellow electric piano',tide:'Soft surf and distant tones',orbit:'Shimmering synth arpeggios',
   prism:'Glass tones and sweeps',voltage:'Deep bass and electric snaps',arcade:'Retro digital tones',bamboo:'Warm wooden taps',ripple:'Liquid, resonant notes',off:'Off'
 };
 const ranges={siteLevel:'site-level',musicLevel:'music-level',effectsLevel:'effects-level',hoverLevel:'hover-level',clickLevel:'click-level'};
 const prefs={...defaults};
 try{
   const saved=JSON.parse(localStorage.getItem(storeKey)||'{}');
   for(const key of Object.keys(styles))if(styles[key].includes(saved[key]))prefs[key]=saved[key];
   for(const key of Object.keys(ranges))if(Number.isInteger(saved[key])&&saved[key]>=0&&saved[key]<=100)prefs[key]=saved[key];
   prefs.muted=saved.muted===true;
   // Keep a visitor's existing mute choice when migrating the old combined effects switch.
   const oldOff=saved.effects==='off'&&!saved.hoverTone&&!saved.clickTone;
   prefs.hover=!oldOff&&saved.hover!==false;prefs.click=!oldOff&&saved.click!==false;
   if(/^H[1-8]$/.test(saved.hoverTone))prefs.hoverTone=saved.hoverTone;
   if(/^C[1-8]$/.test(saved.clickTone))prefs.clickTone=saved.clickTone;
   if(Number.isInteger(saved.pitch)&&saved.pitch>=-4&&saved.pitch<=5)prefs.pitch=saved.pitch;
   prefs.rising=saved.rising!==false;
 }catch{}
 const AC=window.AudioContext||window.webkitAudioContext;
 const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
 const cache=new Map(),loading=new Map(),failed=new Set();
 const startup=window.portfolioStartup;
 delete window.portfolioStartup;
 function audioBytes(name){
   const early=startup?.assets.get(name);
   startup?.assets.delete(name);
   const fetchScript=()=>new Promise((resolve,reject)=>{
     const script=document.createElement('script');
     script.async=true;script.src='assets/sound/'+name+'.js?v=11';
     script.onload=()=>{const value=script.soundData;script.soundData=null;script.remove();resolve(value)};
     script.onerror=()=>{script.remove();reject(Error('Audio unavailable'))};
     document.head.append(script)
   });
   return early?early.then(value=>value||fetchScript()):fetchScript()
 }
 const period=62.4;
 const clips={
   intro:[0,2.54],scroll:[2.86,1.4],shelf:[4.6,1.21],cards:[6,1.36],
   chapter:[7.6,2.12],resource:[11.8,1.17],lesson:[13.2,1.28],back:[14.7,1.26],
   launch:[16.16,1.32],close:[17.90,.31],reverse:[18.38,2.16],tap:[11.8,.175]
 };
 let ctx,decoder,master,bedBus,fxBus,toneBus,bed=null,activeFx=null,offline=false,failedAudio=false;
 let phase=0,lastTest=0,pending=false;
 const now=()=>ctx.currentTime;
 const musicEnabled=()=>prefs.music!=='off'&&prefs.musicLevel>0;
 const fxEnabled=()=>prefs.effects!=='off'&&prefs.effectsLevel>0;
 const asleep=()=>document.hidden||offline;
 function held(){
   if(readingMode)return 'Reading mode';
   if(player.open&&!documentRecord)return 'Game open';
   if(document.querySelector('.external-recording[open],#welcome-film[open]')||Array.from(document.querySelectorAll('video')).some(v=>!v.hasAttribute('data-projector')&&!v.paused&&!v.ended))return 'Video open';
   return '';
 }
 function silent(){return prefs.muted||!prefs.siteLevel||asleep()||!!held()}
 function save(){try{localStorage.setItem(storeKey,JSON.stringify(prefs))}catch{}}
 function change(node,value,duration=.02){
   if(!ctx||!node)return;
   const at=now(),param=node.gain;
   if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(at);
   else{const v=param.value;param.cancelScheduledValues(at);param.setValueAtTime(v,at)}
   param.setTargetAtTime(value,at,duration);
 }
 function gain(output,value){
   const node=ctx.createGain();node.gain.value=value;node.connect(output);return node;
 }
 // Each music file includes a second of preroll on either side. Overlap
 // 100 ms of matching material so MP3 padding cannot click at the seam.
 function makeLoop(buf){
   const sr=buf.sampleRate,n=Math.round(period*sr),first=Math.round((buf.length-n)/2);
   if(first<sr*.5||buf.numberOfChannels!==2)throw Error('Incomplete music file');
   const result=decoder.createBuffer(2,n,sr),tail=Math.round(sr*.1);
   for(let c=0;c<2;c++){
     const src=buf.getChannelData(c),data=result.getChannelData(c);
     data.set(src.subarray(first,first+n));
     for(let i=0;i<tail;i++){
       const k=.5-.5*Math.cos(Math.PI*i/(tail-1));
       data[n-tail+i]=(1-k)*data[n-tail+i]+k*src[first-tail+i];
     }
   }
   return result;
 }
 // Only the two selected local sound files are needed to start. Loading
 // a script rather than fetching audio also works in an extracted ZIP.
 function load(name,force=false){
   if(!AC||!OAC||name==='off')return Promise.resolve(null);
   if(cache.has(name))return Promise.resolve(cache.get(name));
   if(loading.has(name))return loading.get(name);
   if(failed.has(name)&&!force)return Promise.resolve(null);
   failed.delete(name);
   const task=audioBytes(name).then(async text=>{
     if(!decoder)decoder=new OAC(2,48000,48000);
     let bytes;
     if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(text);
     else{
       const raw=atob(text);bytes=new Uint8Array(raw.length);
       for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i)
     }
     const music=styles.music.includes(name);
     let data=await decoder.decodeAudioData(bytes.buffer);
     if(music)data=makeLoop(data);
     else if(data.duration<20.78)throw Error('Incomplete effect file');
     if(prefs[music?'music':'effects']===name){
       cache.set(name,data);
       // Retain at most one previous choice per category.
       const candidates=[...cache.keys()].filter(n=>styles.music.includes(n)===music&&n!==name);
       while(candidates.length>1)cache.delete(candidates.shift());
     }
     return data;
   }).catch(()=>{failed.add(name);return null}).finally(()=>{
     loading.delete(name);refresh();
   });
   loading.set(name,task);return task;
 }
 function release(item,ms){
   if(!item||!ctx)return;
   const at=now();
   change(item.g,0,Math.max(.002,ms/6000));
   try{item.source.stop(at+ms/1000)}catch{}
 }
 function retireMusic(ms){
   if(!bed)return;
   phase=(bed.offset+Math.max(0,now()-bed.start))%period;
   release(bed,ms);bed=null;
 }
 function haltFx(ms=38){
   if(activeFx){release(activeFx,ms);activeFx=null}
 }
 function runMusic(){
   if(bed?.name===prefs.music)return;
   const audio=cache.get(prefs.music);
   if(!audio){if(failed.has(prefs.music))retireMusic(150);return}
   retireMusic(590);
   const g=gain(bedBus,0),source=ctx.createBufferSource();
   source.buffer=audio;source.loop=true;source.connect(g);
   const start=now();
   source.start(start,phase);
   bed={name:prefs.music,g,source,start,offset:phase};
   source.onended=()=>{source.disconnect();g.disconnect()};
   change(g,1,.105);
 }
 function status(){
   const reason=held(),error=[prefs.music,prefs.effects].find(n=>failed.has(n));
   const playing=!!bed&&ctx?.state==='running'&&!silent()&&musicEnabled();
   el('mixer-panel').dataset.playing=playing?'yes':'no';
   el('sound-test').disabled=!fxEnabled()||prefs.muted||!prefs.siteLevel||!!reason||!AC||!OAC;
   const line=el('mix-note');
   toneStatus();
   let msg='Music softens for KelloBot and fades out for games. Game and video volume stays independent.';
   if(!AC||!OAC||failedAudio)msg='Site audio is unavailable in this browser.';
   else if(prefs.muted)msg='Site sounds are muted. Choose Unmute to hear your mix.';
   else if(!prefs.siteLevel)msg='Raise the site volume to hear your mix.';
   else if(error)msg='Could not load '+caps(error)+'. Try another sound or reload this page.';
   else if(reason)msg=reason+'. Site sounds are paused.';
   else if(kelActive&&musicEnabled())msg='KelloBot is speaking. Music will return to your chosen level afterwards.';
   else if(!musicEnabled()&&!fxEnabled())msg='Background music and effects are both off.';
   else if(loading.has(prefs.music)||loading.has(prefs.effects))msg='Loading your sounds…';
   else if(ctx&&ctx.state!=='running')msg='Your browser paused audio. Tap or press a key to start sound.';
   if(line.textContent!==msg)line.textContent=msg;
 }
 // Control the music separately from the listener's slider. Keep the source
 // running while the narrator speaks and through a reversible game transition.
 let musicEnvelope,fade=null,stopTimer=0;
 function setMusicScene(scene){
   if(fade?.scene===scene)return;
   clearTimeout(stopTimer);
   const at=now(),param=musicEnvelope.gain;
   const endValue=scene==='game'?0:scene==='speech' ? .20:1;
   const duration=scene==='game'?1.6:scene==='speech' ? .42:fade?.scene==='game'?1.18:1.05;
   const start=fade?fade.atValue(at):1;
   const shape=u=>scene==='speech'?1-(1-u)**2:u*u*(3-2*u);
   const atValue=t=>start+(endValue-start)*shape(Math.min(1,Math.max(0,(t-at)/duration)));
   fade={scene,atValue};
   param.cancelScheduledValues(at);
   param.setValueAtTime(start,at);
   // Short ramps can be cancelled at any point without jumping to a preset level.
   if(start!==endValue)for(let i=1;i<=48;i++){
     const t=at+duration*i/48;
     param.linearRampToValueAtTime(atValue(t),t);
   }
   if(scene==='game'&&bed){
     const current=fade;
     function pauseAtSilence(){
       if(current!==fade||!bed)return;
       const remaining=at+duration-now();
       if(remaining>0&&ctx.state==='running'){
         stopTimer=setTimeout(pauseAtSilence,Math.ceil(remaining*1000)+12);
       }else retireMusic(25);
     }
     stopTimer=setTimeout(pauseAtSilence,duration*1000+30);
   }
 }
 // Request playback on entry. A suspended AudioContext may stay pending until
 // a trusted gesture, so the rest of the page never waits for its promise.
 const unlock=document.getElementById('start-sound');
 let promptTimer=0,entryPending=true,resumeAt=-Infinity;
 function wanted(){
   return !!(AC&&OAC&&!silent()&&(musicEnabled()||fxEnabled()||allowed('hover')||allowed('click')))
 }
 function syncStartup(){
   const waiting=wanted()&&ctx&&ctx.state!=='running'&&!failedAudio;
   if(!waiting){
     clearTimeout(promptTimer);promptTimer=0;unlock.hidden=true;
   }else if(!promptTimer&&unlock.hidden){
     promptTimer=setTimeout(()=>{
       promptTimer=0;
       if(wanted()&&ctx?.state!=='running'&&!failedAudio)unlock.hidden=false;
     },240)
   }
   if(ctx?.state!=='running'||!entryPending||!activePage)return;
   if(silent()||!fxEnabled()||activePage!==pages[0]||scrollY>90||settings.open||activeFx||window.kelloSpeaking||document.body.classList.contains('kb-guided')){
     entryPending=false;return
   }
   if(cache.has(prefs.effects)){
     entryPending=false;
     cue('intro',1,.76)
   }
 }
 function refresh(){
   if(ctx){
     const reason=held(),gameOpen=reason==='Game open',unavailable=asleep()||prefs.muted||!prefs.siteLevel;
     const narrating=(!!kelActive||!!window.kelloSpeaking)&&!reason;
     change(master,prefs.muted?0:prefs.siteLevel/115);
     change(bedBus,musicEnabled()?prefs.musicLevel/40:0);
     change(fxBus,fxEnabled()?prefs.effectsLevel/80*(narrating ? .52:1):0);
     change(toneBus,narrating ? .30 : 1);
     if(unavailable||reason)quietGestures();
     if(unavailable||!fxEnabled()||reason){
       const opening=gameOpen&&activeFx?.id==='launch'&&!unavailable&&fxEnabled();
       if(!opening)haltFx(52);
     }
     setMusicScene(gameOpen?'game':narrating?'speech':'normal');
     // Leave the room's footsteps and controls on the effects bus. The projector
     // supplies the music even when the viewer turns away from the wall.
     if(unavailable||!musicEnabled()||reason&&!gameOpen||document.querySelector('#study-studio[open] .kr'))retireMusic(140);
     else if(!gameOpen&&ctx.state==='running')runMusic();
   }
   status();syncStartup();
 }
 function updateSoon(){
   if(pending)return;
   pending=true;queueMicrotask(()=>{pending=false;refresh()});
 }
 function prepare(force=false){
   if(!prefs.muted&&prefs.siteLevel){
     if(fxEnabled())load(prefs.effects,force);
     if(musicEnabled())load(prefs.music,force);
   }
 }
 function enable(){
   if(!AC||!OAC||prefs.muted||!prefs.siteLevel||asleep())return;
   try{
     if(!ctx||ctx.state==='closed'){
       const initial=startup?.take();
       ctx=initial&&initial.state!=='closed'?initial:new AC();
       bed=null;activeFx=null;fade=null;
       master=gain(ctx.destination,prefs.siteLevel/115);
       musicEnvelope=gain(master,1);
       bedBus=gain(musicEnvelope,prefs.musicLevel/40);
       fxBus=gain(master,prefs.effectsLevel/80);
       toneBus=gain(master,1);
       ctx.onstatechange=updateSoon;
     }
     if(ctx.state!=='running'&&(performance.now()-resumeAt>200||navigator.userActivation?.isActive)){
       resumeAt=performance.now();
       ctx.resume().then(refresh,updateSoon);
     }
     failedAudio=false;
   }catch{failedAudio=true}
   prepare();refresh();
 }
 function startAudio(){
   if(!wanted()){refresh();return}
   if(!ctx||ctx.state!=='running')enable();
   else refresh()
 }
 function interact(e){
   if(e.type==='keydown'&&(e.repeat||e.ctrlKey||e.metaKey||e.altKey||/^(Shift|Escape|Control|Meta|Alt)$/.test(e.key)))return;
   if(ctx?.state==='running'||!wanted())return;
   // Keep an explicit unlock button in place until the click finishes.
   if(e.target.closest?.('#start-sound')&&e.type!=='click')return;
   if(e.target.closest?.('button:not(#start-sound),input,video,a,select,textarea,summary'))entryPending=false;
   resumeAt=-Infinity;enable();
 }
 // Independent, overlapping voices. Only gestures of the same kind share a pitch history.
 const kinds=['hover','click'];
 const gestureNames=['Glint','Air','Dot','Dew','Drift','Frost','Veil','Echo'];
 const smallBuffers=new Map(),gestures=new Map();
 const controls='button:not(:disabled),a[href],summary,.sound-choices label,.choice-row label,.reflection-image,.kit-photo';
 const riseGap=600,maximumRise=5;
 const runs={hover:{},click:{}};
 let hovered=null,lastClick=-Infinity,tabTime=-Infinity,lastPosition=null;
 let audition=null,auditionTimer=0;
 function resetRuns(kind){
   for(const key of kinds)if(!kind||key===kind)runs[key]={last:-Infinity,offset:0};
 }
 resetRuns();
 function nextPitch(kind,time){
   const run=runs[kind];
   run.offset=prefs.rising&&time-run.last<riseGap?Math.min(maximumRise,run.offset+1):0;
   run.last=time;
   return prefs.pitch+run.offset;
 }
 function gestureBuffer(kind){
   const key=prefs[kind+'Tone'];
   if(smallBuffers.has(key))return smallBuffers.get(key);
   const encoded=window.portfolioGestures?.[key];
   if(!encoded)return;
   const raw=atob(encoded),buf=ctx.createBuffer(2,raw.length/4,24000);
   for(let c=0;c<2;c++){
     const data=buf.getChannelData(c);
     for(let i=0,j=c*2;i<data.length;i++,j+=4){
       const v=raw.charCodeAt(j)|(raw.charCodeAt(j+1)<<8);
       data[i]=(v>=32768?v-65536:v)/32768;
     }
   }
   smallBuffers.set(key,buf);
   return buf;
 }
 function stopGestures(kind,ms=36){
   for(const [key,item] of gestures)if(!kind||key===kind){
     release(item,ms);gestures.delete(key);
   }
 }
 function cancelSample(){
   clearTimeout(auditionTimer);
   if(audition){
     el('test-'+audition).setAttribute('aria-pressed','false');
     stopGestures(audition);
     audition=null;
   }
 }
 function quietGestures(){
   cancelSample();stopGestures();resetRuns();hovered=null;lastPosition=null;
 }
 function allowed(kind){return prefs[kind]&&prefs[kind+'Level']>0}
 function gesture(kind,control,x,previewOffset=null){
   if(!ctx||silent()||!allowed(kind))return;
   const press=kind==='click',time=performance.now(),preview=previewOffset!==null;
   if(!preview&&!press&&ctx.state!=='running')return;
   const buffer=gestureBuffer(kind);
   if(!buffer)return;
   if(!preview)cancelSample();
   if(press&&!preview)lastClick=time;
   const semitones=preview?prefs.pitch+previewOffset:nextPitch(kind,time);
   stopGestures(kind,54);
   const source=ctx.createBufferSource();
   source.buffer=buffer;
   source.playbackRate.value=2**(semitones/12);
   const g=gain(toneBus,(press ? .86 : .75)*prefs[kind+'Level']/80);
   let pan=null;
   if(ctx.createStereoPanner&&Number.isFinite(x)){
     pan=ctx.createStereoPanner();
     pan.pan.value=Math.max(-.17,Math.min(.17,(x/innerWidth-.5)*.33));
     source.connect(pan);pan.connect(g);
   }else source.connect(g);
   const item={source,g};
   gestures.set(kind,item);
   source.onended=()=>{
     source.disconnect();pan?.disconnect();g.disconnect();
     if(gestures.get(kind)===item)gestures.delete(kind);
   };
   source.start();
   if(control?.hasAttribute('data-tone-pad')){
     clearTimeout(control.litTimer);control.dataset.hit=kind;
     control.litTimer=setTimeout(()=>delete control.dataset.hit,165);
   }
 }
 function preview(kind,series=false){
   cancelSample();enable();
   if(!ctx||silent()||!allowed(kind))return;
   ++lastTest;haltFx();stopGestures();
   audition=kind;
   const btn=el('test-'+kind);
   btn.setAttribute('aria-pressed','true');
   let i=0;
   function step(){
     if(!settings.open||el('tones-panel').hidden||silent()||!allowed(kind)){cancelSample();return}
     gesture(kind,null,undefined,prefs.rising?i:0);
     if(series&&++i<5)auditionTimer=setTimeout(step,kind==='hover'?168:213);
     else auditionTimer=setTimeout(cancelSample,525);
   }
   step();
 }
 function showTones(){
   const pitch=(prefs.pitch>0?'+':'')+prefs.pitch;
   el('tone-pitch').value=pitch+' semitone'+(Math.abs(prefs.pitch)===1?'':'s');
   el('tone-lower').disabled=prefs.pitch<=-4;
   el('tone-higher').disabled=prefs.pitch>=5;
   el('tone-rise').checked=prefs.rising;
   el('rise-caption').textContent=prefs.rising?
     'Quick hovers and clicks rise separately. A short pause brings each back to its base pitch.':
     'Hover and click sounds stay at the base pitch.';
   const names=[];
   for(const k of kinds){
     const code=prefs[k+'Tone'];
     el(k+'-code').textContent=code;
     el('sound-'+k).checked=prefs[k];
     for(const b of el(k+'-styles').querySelectorAll('input'))b.checked=b.value===code;
     names.push(allowed(k)?gestureNames[Number(code[1])-1]:'Off');
   }
   el('tone-summary').textContent=names.join(' / ');
 }
 function toneStatus(){
   const reason=held();
   let text='';
   if(!AC||!OAC||failedAudio)text='Site audio is unavailable in this browser.';
   else if(prefs.muted)text='Choose Unmute to hear your sounds.';
   else if(!prefs.siteLevel)text='Raise the site volume in Sound mixer to hear your sounds.';
   else if(reason)text=reason+'. Site sounds are paused.';
   else if(!window.portfolioGestures?.H8)text='The sound file is missing. Reload this page.';
   else if(!allowed('hover')&&!allowed('click'))text='Both sounds are off.';
   for(const k of kinds)el('test-'+k).disabled=!!text||!allowed(k);
   const status=el('tone-status');status.hidden=!text;
   if(text!==status.textContent)status.textContent=text;
 }
 function bindGestures(){
   // Real movement ignores scrolling, gallery animation and stationary pointers.
   function target(node){
     if(!node||node.closest?.('[inert],.push-out,.departing'))return null;
     if(node.closest?.('#tones-panel')&&!node.closest('[data-tone-pad]'))return null;
     return node.closest?.('.kit-photo')||node.closest?.(controls)||null;
   }
   document.addEventListener('pointermove',e=>{
     if(e.pointerType==='touch'||e.buttons||!ctx||!prefs.hover)return;
     if(lastPosition&&lastPosition.x===e.clientX&&lastPosition.y===e.clientY)return;
     lastPosition={x:e.clientX,y:e.clientY};
     const next=target(e.target);
     if(next===hovered)return;
     hovered=next;
     if(next)gesture('hover',next,e.clientX);
   },{passive:true,capture:true});
   document.addEventListener('pointerout',e=>{
     if(!e.relatedTarget){hovered=null;lastPosition=null}
   },{passive:true});
   document.addEventListener('keydown',e=>{if(e.key==='Tab')tabTime=performance.now()},true);
   document.addEventListener('focusin',e=>{
     if(performance.now()-tabTime>250)return;
     tabTime=-Infinity;
     const focus=target(e.target);
     if(focus)gesture('hover',focus);
   });
   document.addEventListener('click',e=>{
     if(e.button!==0||e.target.closest?.('video,audio,iframe,[inert],.departing,.push-out'))return;
     const label=e.target.closest?.('label');
     if(label?.control&&e.target!==label.control)return;
     const c=target(e.target);
     if(e.target.closest?.('#tones-panel')&&!c)return;
     if(e.target.closest?.('#sound-mute,#tone-link,#tab-tones,#pref-close,#reset-sound'))return;
     gesture('click',c,e.detail?e.clientX:undefined);
   },{capture:true,passive:true});
   for(const kind of kinds){
     const toggle=el('sound-'+kind);
     toggle.onchange=()=>{
       cancelSample();resetRuns(kind);stopGestures(kind);
       prefs[kind]=toggle.checked;commit();
       if(toggle.checked)preview(kind);
     };
     const test=el('test-'+kind);
     test.onclick=()=>preview(kind,true);
     test.title='Play five '+kind+' sounds';
     el(kind+'-level').addEventListener('change',()=>preview(kind));
     gestureNames.forEach((name,i)=>{
       const code=(kind==='hover'?'H':'C')+(i+1);
       const label=document.createElement('label'),input=document.createElement('input'),span=document.createElement('span');
       input.type='radio';input.name='tone-'+kind;input.value=code;span.textContent=name;
       input.setAttribute('aria-label',code+' '+name);
       label.title=code+' · '+name;
       label.append(input,span);el(kind+'-styles').append(label);
       function choose(){
         resetRuns(kind);prefs[kind+'Tone']=code;prefs[kind]=true;
         commit();preview(kind);
       }
       input.onchange=choose;
       // A second press on a checked radio should replay it. The change event
       // for a new selection commits before this deferred replay check.
       input.onclick=()=>{
         if(prefs[kind+'Tone']===code)choose();
       };
     });
   }
   function pitchSample(){
     const kind=allowed('hover')?'hover':'click';preview(kind);
   }
   for(const [id,d] of [['tone-lower',-1],['tone-higher',1]])el(id).onclick=()=>{
     resetRuns();prefs.pitch=Math.max(-4,Math.min(5,prefs.pitch+d));commit();pitchSample();
   };
   el('tone-rise').onchange=e=>{cancelSample();resetRuns();prefs.rising=e.target.checked;commit()};
   el('reset-tones').onclick=()=>{quietGestures();Object.assign(prefs,toneDefaults);commit()};
   settings.addEventListener('close',quietGestures);
   window.addEventListener('blur',quietGestures);
 }
 // Use the motion mix as a sample bank. Each offset is the corresponding
 // movement's start in the approved Prism and Voltage comparison.
 function cue(id,dir=1,strength=1,preview=false){
   if(!ctx||ctx.state!=='running'||!fxEnabled()||silent()||!clips[id])return;
   if(!preview&&reducedMotion.matches&&id!=='close')id='tap';
   if(id==='tap'&&(!allowed('click')||performance.now()-lastClick<100))return;
   if(!preview&&settings.open&&id!=='tap')return;
   const key=prefs.effects,requested=performance.now(),stamp=++lastTest;
   const play=buf=>{
     if(!buf||key!==prefs.effects||stamp!==lastTest||silent()||!fxEnabled()||(!preview&&performance.now()-requested>(document.body.classList.contains('kb-guided')?420:145)))return;
     const [from,duration]=clips[id];
     haltFx(id==='launch'?340:45);
     const g=gain(fxBus,0),source=ctx.createBufferSource();
     source.buffer=buf;
     if(dir<0&&buf.numberOfChannels===2){
       const split=ctx.createChannelSplitter(2),swap=ctx.createChannelMerger(2);
       source.connect(split);split.connect(swap,0,1);split.connect(swap,1,0);swap.connect(g);
     }else source.connect(g);
     const t=now(),volume=strength*(id==='tap' ? .46 : 1);
     g.gain.setValueAtTime(0,t);
     g.gain.linearRampToValueAtTime(volume,t+.004);
     g.gain.setValueAtTime(volume,t+duration*.70);
     g.gain.linearRampToValueAtTime(0,t+duration);
     const item={source,g,id,key};
     activeFx=item;
     source.onended=()=>{source.disconnect();g.disconnect();if(activeFx===item)activeFx=null};
     source.start(t,from+(buf.duration>20.82 ? .023 : 0),duration);
   };
   if(cache.has(key))play(cache.get(key));
   else if(id!=='launch')load(key,true).then(play);
 }
 function game(){cue('launch',1,.59)}
 function caps(n){return n[0].toUpperCase()+n.slice(1)}
 function show(){
   showTones();
   const mute=el('sound-mute');
   mute.setAttribute('aria-pressed',String(prefs.muted));
   mute.querySelector('span').textContent=prefs.muted?'Unmute':'Mute';
   mute.title=prefs.muted?'Unmute site sounds':'Mute site sounds';
   mute.setAttribute('aria-label',mute.title);
   for(const key of Object.keys(styles)){
     for(const r of el(key+'-styles').querySelectorAll('input'))r.checked=r.value===prefs[key];
   }
   for(const [key,id] of Object.entries(ranges)){
     const input=el(id),level=prefs[key]+'%';
     input.value=prefs[key];input.style.setProperty('--amount',level);
     input.setAttribute('aria-valuetext',level);input.nextElementSibling.value=level;
   }
   status();
 }
 function commit(){
   save();enable();prepare(true);show();refresh();
   syncChapterVolume();
   document.dispatchEvent(new Event('ks-sound-change'));
 }
 function bind(){
   const tabs=[el('tab-display'),el('tab-mixer'),el('tab-tones'),el('tab-kello')];
   function pickTab(tab,focus=false){
     for(const item of tabs){
       const on=item===tab;
       item.setAttribute('aria-selected',String(on));item.tabIndex=on?0:-1;
       el(item.getAttribute('aria-controls')).hidden=!on;
     }
     quietGestures();
     if(tab===tabs[2]){++lastTest;haltFx();toneStatus()}
     settings.scrollTop=0;
     if(focus)tab.focus({preventScroll:true});
     if(tab===tabs[1]){prepare(true);status()}
   }
   el('tone-link').onclick=()=>pickTab(tabs[2],true);
   for(const tab of tabs){
     tab.onclick=()=>pickTab(tab);
     tab.onkeydown=e=>{
       if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
       e.preventDefault();
       const shift=e.key==='ArrowLeft'?-1:1;
       pickTab(e.key==='Home'?tabs[0]:e.key==='End'?tabs[tabs.length-1]:tabs[(tabs.indexOf(tab)+tabs.length+shift)%tabs.length],true);
     };
   }
   for(const [key,labels] of Object.entries(styles)){
     const group=el(key+'-styles');
     for(const name of labels){
       const label=document.createElement('label'),input=document.createElement('input'),span=document.createElement('span');
       input.type='radio';input.name='sound-'+key;input.value=name;
       label.title=descriptions[name];span.textContent=caps(name);
       label.append(input,span);group.append(label);
       input.onchange=()=>{
         if(key==='effects'){++lastTest;haltFx()}
         prefs[key]=name;commit();
         if(key==='effects'&&name!=='off')cue('resource',1,1,true);
       };
     }
   }
   for(const [key,id] of Object.entries(ranges)){
     el(id).oninput=e=>{
       if(key==='hoverLevel'||key==='clickLevel'){
         const kind=key.slice(0,-5);
         cancelSample();stopGestures(kind);resetRuns(kind);
       }
       prefs[key]=Number(e.target.value);commit();
     };
   }
   el('sound-mute').onclick=()=>{prefs.muted=!prefs.muted;commit()};
   el('sound-test').onclick=()=>{enable();cue('chapter',1,1,true)};
   el('reset-sound').onclick=()=>{
     ++lastTest;haltFx();quietGestures();Object.assign(prefs,defaults);commit();
   };
   settings.addEventListener('close',()=>{++lastTest;settings.scrollTop=0});
   for(const event of ['pointerdown','pointerup','touchend','click','keydown'])document.addEventListener(event,interact,{capture:true,passive:true});
   bindGestures();
   for(const event of ['play','playing','pause','ended','emptied','error'])document.addEventListener(event,e=>{
     if(e.target.tagName==='VIDEO')updateSoon();
   },true);
   player.addEventListener('close',refresh);
   window.addEventListener('pagehide',()=>{offline=true;refresh()});
   window.addEventListener('pageshow',()=>{offline=false;startAudio()});
   document.addEventListener('visibilitychange',startAudio);
   window.addEventListener('focus',()=>{if(!document.hidden&&ctx?.state!=='running')startAudio()});
   document.addEventListener('prerenderingchange',startAudio,{once:true});
   startup?.detach();
   show();prepare();
   if(!wanted()&&!asleep())entryPending=false;
   queueMicrotask(startAudio);
 }
 // A quiet heel and sole sound. Reuse the website's effects mixer and mute state.
 let kitNoise;
 function kitStep(left,low,mat=false){
  if(!ctx||!fxBus||ctx.state!=='running'||!fxEnabled()||silent())return;
  if(!kitNoise){
   kitNoise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.175),ctx.sampleRate);
   let data=kitNoise.getChannelData(0),acc=0;
   for(let i=0;i<data.length;i++){
    const t=i/ctx.sampleRate;
    acc+=.115*(Math.random()*2-1-acc);
    const heel=Math.exp(-51*t)*(1-Math.exp(-700*t));
    const sole=Math.exp(-25*Math.max(0,t-.048))*(1-Math.exp(-160*Math.max(0,t-.048)));
    data[i]=(acc*(heel+sole*.42)+.22*Math.sin(2*Math.PI*(130-245*t)*t)*heel)*Math.min(1,Math.max(0,(.174-t)*130))
   }
  }
  const src=ctx.createBufferSource(),g=ctx.createGain();
  src.buffer=kitNoise;src.playbackRate.value=((left?.955:1.035)+Math.random()*.04)*(mat?.79:1);
  g.gain.value=(low?.052:.091)*(mat?.61:1);src.connect(g);
  if(mat){const filter=ctx.createBiquadFilter();filter.frequency.value=414;g.connect(filter);filter.connect(fxBus)}
  else {
   g.connect(fxBus);
   const echo=ctx.createDelay(.1),wall=ctx.createGain();
   echo.delayTime.value=left?.034:.039;wall.gain.value=.145;
   g.connect(echo);echo.connect(wall);wall.connect(fxBus);
   setTimeout(()=>{echo.disconnect();wall.disconnect()},340)
  }
  src.onended=()=>{src.disconnect();g.disconnect()};src.start()
 }


 return {bind,cue,kitStep,space:()=>ctx&&fxBus?{ctx,out:fxBus,quiet:()=>!fxEnabled()||silent()}:null,refresh,updateSoon,game,output:()=>ctx,levels:()=>({...prefs})};
})();

function initVisuals(){
 const ring='<div class="dial" aria-hidden="true"><i><svg viewBox="0 0 400 400" fill="none" stroke-width="3.4"><path d="M28.527 101.0 A198 198 0 0 1 80.841 41.87" stroke="#6afafa"/><path d="M89.28 35.851 A198 198 0 0 1 98.022 30.281" stroke="#b9a0ff"/><path d="M251.246 8.747 A198 198 0 0 1 377.961 113.203" stroke="#8865ff"/><path d="M394.992 234.382 A198 198 0 0 1 335.036 344.808" stroke="#fda6ff"/><path d="M316.381 360.185 A198 198 0 0 1 274.172 383.582" stroke="#5df6ed"/><path d="M64.964 344.808 A198 198 0 0 1 3.085 220.697" stroke="#b488f9"/></svg></i><i><svg viewBox="0 0 400 400" fill="none"><circle cx="200" cy="200" r="195" stroke="#ac97ff" stroke-opacity=".75" stroke-width="7" stroke-dasharray="1.25 8.9602"/></svg></i><i></i><i></i></div>';
 const symbols=[
  '<path d="M16 2 28 7v8c0 8-7 13-12 15C11 28 4 23 4 15V7Z"/><path d="m10 16 4 4 8-9"/>',
  '<rect x="5" y="14" width="22" height="16" rx="4"/><path d="M9 14V9a7 7 0 1 1 14 0v5m-7 6v4"/>',
  '<circle cx="16" cy="16" r="13"/><ellipse cx="16" cy="16" rx="6" ry="13"/><path d="M3 16h26M6 8.5h20M6 23.5h20"/>'
 ];
 const glyphs=symbols.map((d,i)=>'<div class="badge badge-'+i+'" aria-hidden="true"><svg viewBox="0 0 32 32" stroke="currentColor" stroke-width="2.1" fill="none" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg></div>').join('');
 $('.exhibition-portrait').insertAdjacentHTML('afterbegin',ring+glyphs);
 for(const chip of $$('.chip'))chip.insertAdjacentHTML('afterbegin',ring);
 for(const header of $$('.hero,.page-head')){
   header.insertAdjacentHTML('afterbegin','<div class="aurora" aria-hidden="true"></div><div class="bus" aria-hidden="true"><i></i><i></i><i></i></div>');
 }
 // Spark branches only light up inside the artwork, away from the running text.
 for(const area of $$('.hero,.page-head')){
   area.insertAdjacentHTML('afterbegin','<svg class="discharge" aria-hidden="true" viewBox="0 0 280 125" fill="none" stroke-linejoin="round"><path d="M0 40H53L74 61H112L126 50 123 70 148 44 143 72 157 61H203L229 35H280"/><path d="M123 69 117 91 125 86 120 109M145 56 154 30 159 37 167 16"/></svg>');
 }
 for(const link of $$('.button,.text-link,.reader-meta a,.kit-viewer-controls a')){
  if(link.innerHTML.includes('↗'))link.innerHTML=link.innerHTML.replaceAll('↗','<span class="out-arrow" aria-hidden="true"></span>');
 }
}
const curve='cubic-bezier(.68,.03,.22,1)';
// Hold the real outgoing chapter in place at its old scroll position.
// The next chapter moves underneath a travelling seam; no empty intermediate page.
function depart(old,sign){
 if(!old||!old.animate||reducedMotion.matches)return;
 const startTop=old.getBoundingClientRect().top;
 const next=old.nextSibling;
 const curtain=document.createElement('div'),edge=document.createElement('div');
 curtain.className='departing';edge.className='edge';
 curtain.setAttribute('aria-hidden','true');curtain.inert=true;
 document.body.append(curtain,edge);
 const offset=document.createElement('div');
 offset.style.cssText='position:absolute;width:100%;top:'+startTop+'px';
 curtain.append(offset);offset.append(old);
 const timing={duration:840,easing:curve,fill:'both'};
 const wipe=curtain.animate([{transform:'translateX(0)'},{transform:'translateX('+(-sign*105)+'%)'}],timing);
 const slideBack=offset.animate([{transform:'none',opacity:1},{transform:'translateX('+(sign*65)+'%)',opacity:.55}],timing);
 edge.style.left=sign>0?'100%':'0%';
 const beam=edge.animate([{transform:'translateX(0) skewX(-9deg)',opacity:0},{opacity:1,offset:.13},{opacity:1,offset:.80},{transform:'translateX('+(-sign*105)+'vw) skewX(-9deg)',opacity:0}],timing);
 function end(){
   if(leaving!==end)return;
   leaving=null;old.hidden=true;main.insertBefore(old,next);
   curtain.remove();edge.remove();wipe.cancel();beam.cancel();slideBack.cancel();
 }
 leaving=end;wipe.onfinish=end;window.studioGuide?.cross65('push',sign,wipe);
}
function arrive(page,sign){
 if(reducedMotion.matches||!page.animate)return;
 return page.animate([{transform:'translate3d('+(sign*37)+'vw,0,0)'},{transform:'translate3d(0,0,0)'}],{duration:840,easing:curve});
}
// Use a visual copy only for the outgoing lesson. Remove all interactive content
// and video sources so no media is loaded twice or played in the background.
function slidePanel(outgoing,incoming,sign){
 if(!outgoing||outgoing===incoming||!incoming.animate||reducedMotion.matches)return;
 const parent=incoming.parentElement;
 const proxy=outgoing.cloneNode(true);
 for(const v of $$('video',proxy)){
   const img=new Image();img.src=v.poster||v.dataset.poster;img.alt='';v.replaceWith(img);
 }
 for(const f of $$('iframe',proxy))f.remove();
 for(const e of [proxy,...$$('[id]',proxy)])e.removeAttribute('id');
 proxy.inert=true;proxy.hidden=false;proxy.setAttribute('aria-hidden','true');proxy.classList.add('push-out');
 proxy.style.top=outgoing.offsetTop+'px';
 parent.append(proxy);
 const timing={duration:740,easing:'cubic-bezier(.63,.01,.21,1)',fill:'both'};
 const a=proxy.animate([{transform:'translateX(0)',opacity:1},{transform:'translateX('+(-sign*107)+'%)',opacity:.62}],timing);
 const b=incoming.animate([{transform:'translateX('+(sign*107)+'%)'},{transform:'translateX(0)'}],timing);
 const end=()=>{if(localExit!==end)return;localExit=null;proxy.remove();a.cancel();b.cancel()};
 localExit=end;a.onfinish=end;
}
// Independent layout measurements keep an animating element from re-triggering
// itself at the bottom of the screen. Re-arm it only after a complete exit.
let observed=[],pendingMeasure=0,scrollFrame=0,firstReveal=false;
function measure(){
 pendingMeasure=0;
 if(!activePage||reducedMotion.matches)return;
 for(const it of observed){
   const n=it.node;
   it.height=n.offsetHeight;
   it.top=0;
   if(!it.height){it.on=false;n.classList.remove('rising');continue}
   let parent=n;
   while(parent){it.top+=parent.offsetTop;parent=parent.offsetParent}
 }
 illuminate();
}
function requestMeasure(){
 if(!pendingMeasure)pendingMeasure=requestAnimationFrame(measure);
}
function illuminate(){
 if(reducedMotion.matches)return;
 const bottom=scrollY+innerHeight,top=scrollY+chapterTop();
 let i=0;
 for(const it of observed){
  if(!it.height)continue;
  if(it.top+it.height<top-4||it.top>bottom+4){
    if(it.on){it.node.classList.remove('rising');it.on=false}
    continue;
  }
  const gap=Math.min(62,it.height*.22);
  if(it.on||it.top>bottom-gap||it.top+it.height<top+gap)continue;
  const n=it.node;it.on=true;
  const wait=(firstReveal&&leaving?340:0)+Math.min(i++,4)*64;
  n.style.setProperty('--wait',wait+'ms');
  n.style.setProperty('--travel',(direction*58)+'px');
  n.style.setProperty('--tilt',(-direction*22)+'deg');
  n.classList.add('rising');
 }
 firstReveal=false;
}
function revealOnScroll(page){
 for(const n of $$('.rising',page))n.classList.remove('rising');
 observed=[];
 if(reducedMotion.matches)return;
 const selectors='h1,.hero-copy>.eyebrow,.hero-copy>.story,.hero-copy>.actions,.exhibition-portrait,.page-head .eyebrow,.page-head .story,.page-head .actions,.topic>h2,.topic>h3,.topic>p,.topic li,.references li,.lesson-card,.lesson-card p,.table-scroll,.chapter-card,.map-link,.kit-photo,.resource-head h3,.resource-head p,.resource-jump,.lesson-jump,.tile,.media-card,.pager,.section-head h2,#map-heading,.feature,.covers,.sidebar a,.chip';
 observed=$$(selectors,page).filter(n=>!n.closest('.push-out,.section-track')).map(node=>({node,on:false,height:0,top:0}));
 let i=0;for(const it of observed)it.node.style.setProperty('--side',i++%2?1:-1);
 firstReveal=true;requestMeasure();
}
function scrollMotion(){
 if(scrollFrame)return;
 scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;updateScroll();illuminate()});
}


const progress = document.querySelector('.reading-progress');
const mainHeader = document.getElementById('site-header');
const main = document.getElementById('main');
const photoViewer = document.getElementById('kit-photo-viewer');
const photoLinks = [...document.querySelectorAll('.kit-photo a')];
let activePage;


let navigationRequest;
let photoIndex = 0;

const lessonSpeech=["ClassQuest helped me give individual students a turn to answer or play. I used it to track participation across all four lessons.", "Roll both dice, decide whether the action in the picture is safe, then use the same reasoning to help a friend in CyberTown.", "Spin the wheel, pick a ticket from the matching container and explain your response. Then look for warning signs in Hallway Dash.", "Choose a card from the Mystery Box and decide how to respect the creator’s work. Then follow the clues in Credit Detective.", "Correct false statements about your digital rights. In Knock Knock, listen to each visitor before choosing your reply."];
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
    ${watch ? `<div class="recording-links"><a class="original-link" href="https://www.youtube.com/watch?v=${watch}" target="_blank" rel="noopener noreferrer">Watch the full lesson on YouTube <span class="out-arrow" aria-hidden="true"></span></a>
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
 <span class="file-info"><span>${n} ${ppt?'slide':'page'}${n===1?'':'s'}</span><span>Preview <span class="out-arrow" aria-hidden="true"></span></span></span></button>`;
}
function grid(list,fn,style='') {return `<div class="tiles ${style}">${list.map(fn).join('')}</div>`}
const box=el('materials');
const types={games:'Games',film:'Videos',slides:'Slides',handouts:'Handouts',plan:'Lesson Plan'};
function lessonPlan(d){
 const objectives=[null, ["After a guided discussion on digital citizenship, students will state the meaning of “digital citizenship” in their own words with at least 80% accuracy.", "After playing the custom Roll and Decide game based on safe and unsafe online behaviours, students placed in teams of four will correctly identify at least 2 illustrations as safe or unsafe online behaviour.", "While playing the custom CyberTown digital game in teams of four, students will advise the in-game characters on how to handle cyber situations safely, correctly advising on at least 2 out of 3 situations presented to their team."], ["After a guided discussion on cyberbullying, students will correctly identify at least 3 out of 4 examples shown on the PowerPoint as cyberbullying or not cyberbullying.", "After playing the custom Spin the Wheel game, students will correctly identify at least 1 card presented to them as cyberbullying, phishing, a scam or a safe choice, and state a safe response.", "While playing the custom Hallway Dash digital game, students will choose the correct safe action in all 3 steps for at least one situation presented to them."], ["After drawing cards from the custom Mystery Bag containing illustrations of creative works, students will correctly choose the action to take before using the work (ask permission, give credit, make your own or find the owner) for at least 2 out of 3 creative works presented.", "While playing the custom Credit Detective digital game in teams, students will use the clues to identify the original creator and choose the correct credit line for the case presented to their team."], ["After picking cards from the custom True or False card game, students will correctly state whether at least 1 statement about the rights and responsibilities of digital citizens on their cards are true or false, and say how to correct the false ones.", "While playing the custom Knock Knock digital game, students placed in teams will correctly choose the response that protects their rights as digital citizens for at least 3 out of 4 visitors presented to their team."]];
 return `<article class="plan-view">
 <button class="plan-paper" type="button" data-doc="${docs.indexOf(d)}" aria-haspopup="dialog" aria-label="Preview ${d.title}">
  <img loading="lazy" src="${d.path}/1.webp" alt="">
 </button>
 <div class="plan-text">
  <p class="eyebrow">Grade 7A · 70 minutes · ${d.pages} pages</p>
  <h4>Lesson ${d.lesson} plan</h4>

   ${d.lesson===3?'<p class="note-box">The plan calls this activity “Mystery Bag”. I used a box for the finished set of cards.</p>':''}
  <div class="actions">
   <button type="button" class="button primary" data-doc="${docs.indexOf(d)}" aria-haspopup="dialog">Preview plan <span class="out-arrow" aria-hidden="true"></span></button>
   <a class="button" href="${d.path}/${d.original}" download="${escapeHTML(d.download)}">Download Word</a>
   <a class="text-link" href="${d.path}/preview.pdf" download="Lesson-${d.lesson}-plan.pdf">PDF ↓</a>${kbutton("plan-"+d.lesson,"the lesson plan")}
  </div>
 </div>
 <div class="plan-objectives"><h5>Specific Objectives</h5><ol class="study-list">${objectives[d.lesson].map(v=>'<li>'+escapeHTML(v)+'</li>').join('')}</ol></div></article>`;
}
function addEmblems(){
 const paths=[
 'M12 2 21 6v5c0 6-5 10-9 11-4-1-9-5-9-11V6Z M8 12l3 3 5-6',
 'M10.3 4a2 2 0 0 1 3.4 0l8 14A2 2 0 0 1 20 21H4a2 2 0 0 1-1.7-3Z M12 9v4m0 4v.1',
 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M15.5 9a4.5 4.5 0 1 0 0 6',
 'M6 10h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z M7 10V7a5 5 0 0 1 10 0v3 M12 15v2.5',
 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M16.5 7.5 14 14l-6.5 2.5L10 10Z',
 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14 M5 9l4 1m6 0 4-1',
 'M12 2 2 7l10 5 10-5Z M2 12l10 5 10-5 M2 17l10 5 10-5',
 'M6 4h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-7l-5 4v-4a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Z M8 9h8m-8 4h5',
 'M5 22V3m0 1c7-6 7 5 15 0v10c-8 5-8-6-15 0'
 ];
 $$('.map-link,.chapter-card').forEach((a,i)=>{
  const badge=$('.map-glyph,.arrow',a);
  badge.className='emblem';
  badge.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[i]+'"/></svg>';
  badge.style.setProperty('--phase',(-1.42*i)+'s');
  badge.style.setProperty('--sign',i%2?-1:1);
 });
 const list=document.createElement('div');
 list.className='simple-games reader-only';
 list.innerHTML=lineup.map(g=>'<button type="button" data-play="'+g.id+'" aria-haspopup="dialog">'+escapeHTML(g.title)+'<span>Play ↗</span></button>').join('');
 library.append(list);
 for(const figure of $$('.media-card')){
  const toggle=document.createElement('button');
  toggle.type='button';toggle.className='film-toggle reader-only';toggle.textContent='Show video';
  toggle.setAttribute('aria-expanded','false');
  toggle.onclick=()=>{
   const visible=figure.classList.toggle('film-visible');
   toggle.setAttribute('aria-expanded',String(visible));
   toggle.textContent=visible?'Hide video':'Show video';
   if(!visible)pauseVideos(figure);
  };
  $('figcaption',figure).after(toggle);
 }
}

// A single track moves between the resources available for each lesson.
const artwork={
 games:'<path d="M9 5h6c4 0 5 3 6 8l.5 3c.5 3-2 4-4 2l-2.6-3H9l-2.5 3c-2 2-4.5 1-4-2L3 13c1-5 2-8 6-8Z"/><path d="M6.5 10.5h4m-2-2v4"/><circle cx="15" cy="11.5" r=".65"/><circle cx="17.5" cy="9" r=".65"/>',
 film:'<rect x="2" y="4" width="20" height="16" rx="4"/><path fill="currentColor" stroke-width="1.2" d="m10 8.6 5.6 3.4-5.6 3.4Z"/>',
 slides:'<path d="M2 3h20M4 3v13h16V3M12 16v5m-4 0h8"/><path d="m7 12 3-3 3 2 4-4"/>',
 handouts:'<path d="M7 16V4a2 2 0 0 1 2-2h7l5 5v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2ZM3 7v13a2 2 0 0 0 2 2h11M15 2v6h6M11 11h6m-6 3h4"/>',
 plan:'<rect x="4" y="4" width="16" height="18" rx="3"/><rect x="8" y="2" width="8" height="4" rx="1.4" fill="var(--paper-colour,#141934)"/><path d="m8 13 2.6 2.6L16 10"/>'
};
function resourceRail(n,keys,name){
 const links=keys.map((k,i)=>'<a href="#'+k+'-'+n+'" aria-controls="'+k+'-'+n+'" data-slot="'+i+'"><span class="rail-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+artwork[k]+'</svg></span><span>'+types[k]+'</span></a>');
 return '<nav class="resource-jump" aria-label="'+name+' resources" style="--items:'+keys.length+'"><span class="rail-light" aria-hidden="true"><i></i></span>'+links.join('')+'</nav>';
}
function kbutton(key,subject){
 return '<button type="button" class="kello-listen" aria-label="Hear KelloBot summarise '+escapeHTML(subject)+'" data-narration="'+key+'" aria-pressed="false"><span class="levels" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span>Hear summary</span></button>';
}
const kelReader=new Audio();let kelActive=null;
function silenceKello(){
 kelReader.onended=kelReader.onerror=null;
 kelReader.pause();
 if(kelActive){kelActive.setAttribute('aria-pressed','false');kelActive.lastElementChild.textContent='Hear summary';kelActive.setAttribute('aria-label',kelActive.dataset.listenLabel)}
 kelActive=null;
 siteSound.updateSoon();
}
let chapterNotice=null;
function clearChapterNotice(){
 if(!chapterNotice)return;
 chapterNotice.lastElementChild.textContent='Hear summary';
 chapterNotice.setAttribute('aria-label',chapterNotice.dataset.listenLabel);
 chapterNotice=null
}
function syncChapterVolume(){
 const prefs=siteSound.levels();
 const level=window.studioGuide?.volume()??Math.min(1,prefs.siteLevel/80);
 kelReader.volume=level;
 kelReader.muted=!!prefs.muted||!level;
 if(kelReader.muted&&kelActive)silenceKello();
 if(!kelReader.muted)clearChapterNotice();
 return !kelReader.muted
}
function playKello(btn){
 if(!listenEnabled||btn.hidden)return;
 const same=kelActive===btn;
 silenceKello();clearChapterNotice();if(same)return;
 if(!syncChapterVolume()){
  chapterNotice=btn;
  btn.lastElementChild.textContent='Sound muted';
  btn.setAttribute('aria-label','Sound muted. Check the site and KelloBot volume in Settings.');
  return
 }
 pauseVideos(main);stopExternal();
 kelActive=btn;siteSound.refresh();
 btn.setAttribute('aria-pressed','true');btn.lastElementChild.textContent='Stop';
 btn.setAttribute('aria-label','Stop KelloBot narration');
 const fail=()=>{if(kelActive===btn&&kelReader.onerror===fail){silenceKello();btn.lastElementChild.textContent='Retry';btn.setAttribute('aria-label','Retry KelloBot narration')}};
 kelReader.src='assets/kellobot/'+btn.dataset.narration+'.mp3?v=9';
 kelReader.onended=silenceKello;kelReader.onerror=fail;
 kelReader.play().catch(fail);
}
function setupReading(){
 const sectionTracks=["problem","purpose","objectives","limitations","target-group","teaching-approaches","plan-of-approach","classroom-setup","construction","construction-timeline","reflective-teaching","supervisor-feedback","lesson-reflections","lesson-evaluations","oral-followup","recommendations","benefits","next-development"];
 for(const id of sectionTracks){
  const heading=$('h2,h3',el(id));
  heading.insertAdjacentHTML('afterend',kbutton(id,heading.textContent));
 }
 for(const btn of $$('button[data-narration]'))btn.dataset.listenLabel=btn.getAttribute('aria-label');
 document.addEventListener('click',e=>{const btn=e.target.closest('[data-narration]');if(btn)playKello(btn)});
 document.addEventListener('play',e=>{if(e.target.tagName==='VIDEO')silenceKello()},true);
 window.addEventListener('pagehide',silenceKello);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)silenceKello()});
}


function renderMaterials(){
 el('lesson-resources').innerHTML=[1,2,3,4,0].map(n=>{
  const l=lessons[n-1]||{name:'ClassQuest',description:'The participation tracker organised speaking and playing turns across all four lessons.'};
  const list=byLesson(docs,n),videos=byLesson(catalog.videos,n);
  const extras=videos.filter(v=>v.supporting),film=videos.filter(v=>!v.supporting);
  const tabs={
    games:grid(byLesson(games,n).sort((a,b)=>Number(!!sets[b.id])-Number(!!sets[a.id])),gameCard,'game-grid'),
    film:grid(film,mediaPlayer,'films')+(extras.length?`<details class="clip-list"><summary>Construction footage · ${extras.length} clips</summary>${grid(extras,mediaPlayer,'clips')}</details>`:''),
    slides:grid(list.filter(d=>d.type==='PowerPoint'),fileCard,'slides'),
    handouts:grid(list.filter(d=>d.type!=='PowerPoint'&&d.type!=='Lesson plan'),fileCard,'printables'),
    plan:n?lessonPlan(list.find(d=>d.type==='Lesson plan')):''
  };
  const keys=Object.keys(types).slice(0,n?5:2);
  return `<article class="resource-lesson l${n}" id="${n?'lesson-'+n:'classquest'}" data-lesson="${n}" ${n===1?'':'hidden'}>
     <header class="resource-head"><h3>${l.name}</h3>${kbutton("lesson-"+n,l.name)}</header>
     ${resourceRail(n,keys,l.name)}
     ${keys.map(k=>`<section class="resource-block" id="${k}-${n}" aria-label="${types[k]}" ${k==='games'?'':'hidden'}>${tabs[k]}</section>`).join('')}
   </article>`;
 }).join('');
 el('classroom-media').innerHTML=supplement.classroom.map(mediaPlayer).join('');
 el('montage-media').innerHTML=mediaPlayer(supplement.montage);
 
}
function selectLesson(lesson,tab,animate){
 localExit?.();
 const previous=$('.resource-lesson:not([hidden])',box);
 const target=tab||$('.resource-block',lesson);
 const before=$('.resource-block:not([hidden])',previous);
 if(before!==target){pauseVideos(before);stopExternal()}
 if(animate&&before!==target){
  const items=previous===lesson?$$('.resource-block',lesson):$$('.resource-lesson',box);
  const from=previous===lesson?before:previous,to=previous===lesson?target:lesson;
  const direction=items.indexOf(to)>items.indexOf(from)?1:-1;
  siteSound.cue(previous===lesson?(direction===1?'resource':'back'):'lesson',previous===lesson?1:direction);
  slidePanel(from,to,direction);
 }
 for(const item of $$('.resource-lesson',box))if(!item.closest('.push-out'))item.hidden=item!==lesson;
 for(const panel of $$('.resource-block',lesson))if(!panel.closest('.push-out'))panel.hidden=panel!==target;
 box.dataset.selected=lesson.dataset.lesson;
 for(const link of $$('.lesson-jump a,.resource-jump a',box)){
   const active=link.hash==='#'+lesson.id||link.hash==='#'+target.id;
   if(active&&link.dataset.slot!==undefined)link.closest('nav').style.setProperty('--slot',link.dataset.slot);
   if(active)link.setAttribute('aria-current','true');else link.removeAttribute('aria-current');
 }
 requestMeasure();
 if(animate&&before!==target)softFade(target);
 loadPosters(target);
}
const lineup=['credit-detective','hallway-dash','true-false-web','cybertown','knock-knock-game','classquest-game','colour-wheel','roll-web','mystery-web','scam-web'].map(gameById).filter(Boolean);
let position=0,timer,rotate=!reducedMotion.matches,visible=false,hold=false;
const toggle=$('[data-rotate]');
function cycle(){
 clearTimeout(timer);
 const label=rotate?'Pause automatic slides':'Start automatic slides';
 if(toggle.getAttribute('aria-label')!==label){
  toggle.setAttribute('aria-label',label);
  toggle.innerHTML=rotate?'<span class="pause-icon" aria-hidden="true"></span>':playIcon;
 }
 if(!window.portfolioStudio?.open&&!document.body.classList.contains('kb-guided')&&!settings.open&&!readingMode&&rotate&&!document.hidden&&visible&&!hold&&!player.open&&!photoViewer.open&&activePage===el('home')&&!feature.contains(document.activeElement)){
  timer=setTimeout(()=>slide(position+1,1,true),5000);
 }
}
function slide(next,dir,automatic=false){
 position=(next+lineup.length)%lineup.length;
 const g=lineup[position],title=escapeHTML(g.title);
 const last=feature.firstElementChild;
 for(const node of $$('.retired',feature))node.remove();
 feature.insertAdjacentHTML('afterbegin',`<article class="feature-slide l${g.lesson}">
  <div class="feature-copy"><p class="eyebrow">${g.lesson?'Lesson 0'+g.lesson:'All lessons'} · ${sets[g.id]?'Card game':g.id==='classquest-game'?'Participation':'Digital game'}</p>
  <h3>${title}</h3><p>${escapeHTML(g.desc)}</p>
  <div class="actions"><button class="button primary" data-play="${g.id}" aria-label="Play ${title}" aria-haspopup="dialog">${playIcon} Play</button>
  <a class="text-link" href="#${g.lesson?'lesson-'+g.lesson:'classquest'}">View materials <span class="out-arrow" aria-hidden="true"></span></a></div></div>
  <button class="big-art" data-play="${g.id}" aria-label="Launch ${title}" aria-haspopup="dialog">${art(g,true)}</button></article>`);
 const fresh=feature.firstElementChild;
 if(last?.isConnected){
  const rect=feature.getBoundingClientRect();
  const seen=Math.min(innerHeight,rect.bottom)-Math.max(mainHeader.offsetHeight,rect.top);
  if(!automatic||seen>rect.height*.65)siteSound.cue(sets[g.id]?'cards':'shelf',dir,automatic ? .42 : 1);
  if(!reducedMotion.matches&&fresh.animate){
    last.classList.add('retired');last.inert=true;
    const anim=node=>node.animate([{transform:'translateX('+((node===last?0:100)*dir)+'%)'},{transform:'translateX('+((node===last?-100:0)*dir)+'%)'}],{duration:920,easing:'cubic-bezier(.25,.8,.22,1)',fill:'backwards'});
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
 toggle.onclick=()=>{rotate=!rotate;cycle()};
 library.addEventListener('click',e=>{
  const b=e.target.closest('[data-select],[data-shift]');if(!b)return;
  const n=b.hasAttribute('data-shift')?position+Number(b.dataset.shift):Number(b.dataset.select);
  if(n!==position)slide(n,n>position?1:-1);
 });
 // Ignore vertical scrolling and pinch gestures, even when fingers lift separately.
 let touch=null;
 feature.addEventListener('touchstart',e=>{
  const point=e.touches[0];
  touch=e.touches.length===1?{id:point.identifier,x:point.clientX,y:point.clientY}:null;
  hold=true;cycle();
 },{passive:true});
 function finishTouch(e){
  const start=touch;
  touch=null;
  hold=e.touches.length>0;
  const end=e.changedTouches[0];
  if(start&&end&&!hold&&e.type==='touchend'&&end.identifier===start.id){
   const dx=start.x-end.clientX,dy=start.y-end.clientY;
   if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.2){
    const dir=Math.sign(dx);
    slide(position+dir,dir);
    return;
   }
  }
  cycle();
 }
 feature.addEventListener('touchend',finishTouch,{passive:true});
 feature.addEventListener('touchcancel',finishTouch,{passive:true});
 library.addEventListener('focusin',cycle);library.addEventListener('focusout',()=>setTimeout(cycle,0));
 document.addEventListener('visibilitychange',cycle);
 if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;cycle()},{threshold:.22}).observe(feature);
 else visible=true;
}
let documentRecord,pageNo,opener;
function openPlayer(record,game,source){
 silenceKello();
 if(player.open)return;
 pauseVideos(main);stopExternal();
 opener=source;
 $('#player-title').textContent=record.title;
 const gameURL=game?record.src+(record.src.includes('?')?'&':'?')+'v=49&ksGuide=44'+(sets[record.id]?'&gain='+(window.studioGuide?.volume()??1)+'&motion='+root.dataset.motion+'&listen='+root.dataset.listening:''):'';
 $('.pop',stage).href=game?gameURL:record.path+'/preview.pdf';
 $('.pop',stage).innerHTML=(game?'New tab':'PDF')+' <span class="out-arrow" aria-hidden="true"></span>';
 content.replaceChildren();
 stage.classList.toggle('reading',!game);
 documentRecord=game?null:record;
 if(!player.showModal){window.open($('.pop',stage).href,'_blank','noopener');return}
 if(game)siteSound.game();
 else siteSound.cue('tap',1,.66);
 player.showModal();siteSound.refresh();cycle();
 if(game){
  const frame=document.createElement('iframe');
  frame.title=record.title;
  if(location.protocol==='file:')frame.allowFullscreen=true;
  else frame.allow='autoplay; fullscreen; gamepad';
  if(sets[record.id])frame.dataset.cards='true';
  frame.addEventListener('load',()=>{
    if(!player.open||!frame.isConnected)return;
    frame.focus({preventScroll:true});
    // Respect games with their own Escape controls.
    const child=frame.contentDocument;
    if(child&&['classquest-game','colour-wheel'].includes(record.id))child.defaultView.addEventListener('keydown',event=>{
     if(event.key!=='Escape'||event.defaultPrevented||event.repeat||child.querySelector('dialog[open]')||
        (document.fullscreenElement&&document.fullscreenElement!==document.documentElement)||child.fullscreenElement||child.pointerLockElement||!player.open)return;
     event.preventDefault();
     if(player.classList.contains('max'))restoreSize();else closePlayer()
    });
  },{once:true});
  frame.addEventListener('load',()=>window.portfolioStudio?.observeGame(frame,record.id),{once:true});
  frame.src=gameURL;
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
 if($('.preview-image img',content).hasAttribute('src'))siteSound.cue('tap',dir,.54);
 pageNo=n;
 image.onload=()=>{if(n===pageNo)sweep(image,dir,110)};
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
// Local files can have separate opaque origins. Accept only the displayed card frame.
window.addEventListener('message',event=>{
 if(event.data?.type!=='ks-card-back'||!player.open||document.fullscreenElement&&document.fullscreenElement!==document.documentElement)return;
 const frame=content.querySelector('iframe[data-cards]');
 if(!frame||frame.contentWindow!==event.source||(location.protocol!=='file:'&&event.origin!==location.origin))return;
 if(player.classList.contains('max'))restoreSize();else closePlayer()
});
function closePlayer(){
 restoreSize();
 if(player.open)player.close();
 content.replaceChildren();documentRecord=null;siteSound.refresh();siteSound.cue("close",1,.70);cycle();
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
 if(!documentRecord||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
 const n={ArrowLeft:pageNo-1,ArrowRight:pageNo+1,Home:1,End:documentRecord.pages}[e.key];
 if(n!==undefined){e.preventDefault();changePage(n)}
});
player.addEventListener('close',()=>{if(opener?.isConnected&&!opener.closest('[hidden]'))opener.focus({preventScroll:true});cycle()});
function stopExternal(keep){
 for(const details of $$('.external-recording[open]'))if(details!==keep){details.open=false;$('[data-youtube]',details).replaceChildren()}
}
// Commit the decoded photo, its caption and the 3D entry point together.
let galleryRequest69=0;
function showPhoto(index) {
  const dir=index<photoIndex?-1:1;
  siteSound.cue('tap',dir,.68);
  photoIndex = (index + photoLinks.length) % photoLinks.length;
  const link = photoLinks[photoIndex], token=++galleryRequest69;
  const thumbnail=link.querySelector('img'),current=photoViewer.querySelector('.kit-viewer-image');
  const next=new Image();
  next.className=current.className;
  next.alt=thumbnail.alt;
  next.decoding='sync';
  const apply=()=>{
    if(token!==galleryRequest69 || !current.isConnected)return;
    photoViewer.removeAttribute('aria-busy');
    current.replaceWith(next);
    photoViewer.querySelector('h2').textContent=link.parentElement.querySelector('figcaption').textContent;
    photoViewer.querySelector('.photo-count').textContent=(photoIndex+1)+' / '+photoLinks.length;
    photoViewer.querySelector('.original-link').href=link.href;
    if(next.naturalWidth)sweep(next,dir,44);
  };
  const fail=()=>{
    next.alt='Could not load this photo. Choose Open original to retry. '+thumbnail.alt;
    apply();
  };
  if(!photoViewer.open){
    photoViewer.querySelector('h2').textContent='Opening photograph…';
    current.removeAttribute('src');current.alt='';
    photoViewer.querySelector('.photo-count').textContent='';
    photoViewer.querySelector('.original-link').href=link.href;
  }
  photoViewer.dataset.selected=link.href;
  photoViewer.setAttribute('aria-busy','true');
  if(next.decode){
    next.src=link.href;
    next.decode().then(apply,()=>next.naturalWidth?apply():fail())
  }else{
    next.onload=apply;next.onerror=fail;next.src=link.href
  }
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
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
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
  sizeSections();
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
 const paths=traces.map(([x,y,d],i)=>`<g class="wire w${i%3}" style="--lag:-${(i*1.77).toFixed(2)}s;--rate:${2.8+i%4*.48}s"><path d="${d}"/><path d="${d}" class="pulse" pathLength="100"/><circle cx="${x}" cy="${y}" r="5"/><circle cx="${x}" cy="${y}" r="2.2" class="diode"/></g>`).join('');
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
   if(p.matches("[data-report]")&&p.textContent.length>430)continue;
   if(p.classList.contains("reader-only")||p.childElementCount||p.textContent.length<40)continue;
   const text=p.textContent;
   // Animate short groups of words and let the browser wrap the text naturally.
   const groups=text.match(/\S+\s*/g);
   if(!groups)continue;
   p.replaceChildren(...groups.map((line,i)=>{
    const part=document.createElement('span');
    part.textContent=line.trim();
    part.style.setProperty('--offset',Math.min(19,Math.floor(i/2))*39+'ms');
    return part;
   }).flatMap((n,i)=>i?[' ',n]:[n]));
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
   const m=h.textContent.match(/^(\d\.\d(?:\.\d+)?) (.+)/);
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
      w.style.setProperty('--delay',Math.min(i++,15)*65+'ms');f.append(w);
    }
    node.replaceWith(f);
   }
 }
}
function sweep(node,dir=1,dist=90){
 if(!node||!node.animate||reducedMotion.matches)return;
 node.animate([{opacity:.43,transform:'translate3d('+(dir*dist)+'px,0,0)'},{opacity:1,transform:'none'}],{duration:530,easing:'cubic-bezier(.2,.8,.22,1)'});
}
// Keep page scrolling native. Only the link track ever pans horizontally.
const materialsPage=el('chapter-3'), sectionBar=$('.sidebar',materialsPage);
const sectionTrack=$('.section-track',sectionBar), sectionArrows=$$('.section-shift',sectionBar);
const sectionLinks=$$('a',sectionTrack);
function chapterTop(){
 return mainHeader.offsetHeight+(activePage===materialsPage?sectionBar.offsetHeight:0)
}
function setTrackEdges(){
 const x=sectionTrack.scrollLeft,limit=sectionTrack.scrollWidth-sectionTrack.clientWidth;
 sectionArrows[0].disabled=x<=1;
 sectionArrows[1].disabled=x>=limit-1
}
function revealTab(link,instant=false){
 if(!link||sectionTrack.scrollWidth<=sectionTrack.clientWidth)return;
 const left=link.offsetLeft,right=left+link.offsetWidth,at=sectionTrack.scrollLeft,width=sectionTrack.clientWidth;
 if(left>=at&&right<=at+width)return;
 const target=left-(width-link.offsetWidth)/2;
 sectionTrack.scrollTo({left:Math.max(0,target),behavior:instant||reducedMotion.matches?'instant':'smooth'})
}
function sizeSections(){
 if(activePage!==materialsPage)return;
 const gap=parseFloat(getComputedStyle(sectionBar).columnGap)||0;
 const room=sectionTrack.clientWidth+sectionArrows.reduce((w,b)=>w+(b.hidden?0:b.offsetWidth+gap),0);
 const overflow=sectionTrack.scrollWidth>room+1;
 for(const b of sectionArrows)if(b.hidden===overflow)b.hidden=!overflow;
 const height=sectionBar.offsetHeight+'px';
 if(root.style.getPropertyValue('--sections-height')!==height)root.style.setProperty('--sections-height',height);
 revealTab($('.section-track a[aria-current]',sectionBar),true);
 setTrackEdges()
}
sectionTrack.addEventListener('scroll',setTrackEdges,{passive:true});
sectionTrack.addEventListener('focusin',e=>revealTab(e.target,true));
for(const [i,arrow] of sectionArrows.entries())arrow.onclick=()=>{
 const limit=sectionTrack.clientWidth,at=sectionTrack.scrollLeft;
 const item=i?sectionLinks.find(a=>a.offsetLeft+a.offsetWidth>at+limit+1):
  [...sectionLinks].reverse().find(a=>a.offsetLeft<at-1);
 if(!item)return;
 sectionTrack.scrollTo({left:i?item.offsetLeft-1:item.offsetLeft+item.offsetWidth-limit+1,
  behavior:reducedMotion.matches?'instant':'smooth'})
};
if('ResizeObserver' in window)new ResizeObserver(sizeSections).observe(sectionBar);
document.fonts?.ready.then(sizeSections);


let lastY=0,direction=1,currentSection;
function updateScroll(){
 if(scrollY!==lastY){direction=scrollY>lastY?1:-1;lastY=scrollY}
 setReadingProgress();
 if(!activePage)return;
 const sidebar=$('.sidebar',activePage);
 if(!sidebar)return;
 const links=$$('a',sidebar);
 const horizontal=sidebar===sectionBar;
 const limit=horizontal?chapterTop()+Math.min(120,Math.max(24,(innerHeight-chapterTop())*.2)):mainHeader.offsetHeight+innerHeight*.25;
 let active=links[0],last=-Infinity;
 for(const a of links){
   const section=el(a.hash.slice(1));
   if(!section||!activePage.contains(section)||section.hidden)continue;
   const y=section.getBoundingClientRect().top;
   if(y>limit)continue;
   // Plan and Classroom share a row when the two-column layout fits.
   if(!horizontal||Math.abs(y-last)>1||a.hash===location.hash){active=a;last=y}
 }
 if(active!==currentSection){
   currentSection?.removeAttribute('aria-current');active?.setAttribute('aria-current','location');currentSection=active;
   if(horizontal)revealTab(active);
   else if(active&&sidebar.scrollHeight>sidebar.clientHeight+2&&active.offsetParent===sidebar){
    const y=active.offsetTop;
    if(y<sidebar.scrollTop||y+active.offsetHeight>sidebar.scrollTop+sidebar.clientHeight)sidebar.scrollTop=Math.max(0,y-sidebar.clientHeight*.4)
   }
 }
}
function showMenu(open){
 menu.setAttribute('aria-expanded',String(open));
 mainHeader.classList.toggle('nav-open',open);
}
menu.onclick=()=>showMenu(menu.getAttribute('aria-expanded')!=='true');
// A collapsed menu belongs to the compact header only.
const compactNav=matchMedia('(max-width:1090px)');
function resetCompactMenu(){
 const wasOpen=mainHeader.classList.contains('nav-open');
 const active=document.activeElement;
 const nav=el('navigation');
 showMenu(false);
 if(compactNav.matches&&nav.contains(active))menu.focus({preventScroll:true});
 else if(wasOpen&&active===menu)(nav.querySelector('[aria-current]')||nav.querySelector('a'))?.focus({preventScroll:true});
}
if(compactNav.addEventListener)compactNav.addEventListener('change',resetCompactMenu);
else compactNav.addListener(resetCompactMenu);
document.addEventListener('focusin',e=>{
 if(mainHeader.classList.contains('nav-open')&&e.target!==menu&&!el('navigation').contains(e.target))showMenu(false);
});
let running;
function showPage(source=null){
 window.dispatchEvent(new Event("portfolio:move"));
 silenceKello();
 if(settings.open)settings.close();
 localExit?.();leaving?.();
 const id=location.hash==='#full-report'?'chapter-1':location.hash.slice(1)||'home';
 let target=el(id)||pages[0];
 const view=target.closest('[data-page]')||pages[0];
 if(!view.contains(target))target=view;
 const previous=activePage;
 const changed=view!==previous;
 const sign=previous&&pages.indexOf(view)<pages.indexOf(previous)?-1:1;
 const lesson=target.closest('.resource-lesson');
 const tab=target.closest('.resource-block');
 // A switch inside the lesson area is an in-place update. Links from other
 // sections and direct URLs still bring the lesson into view.
 const inPlace=lesson&&!changed&&box.contains(source);
 const motion=previous&&!reducedMotion.matches&&view.animate;
 const requested=navigationRequest===id;
 navigationRequest=null;
 showMenu(false);
 if(player.open)closePlayer();
 if(photoViewer.open)photoViewer.close();
 if(running){running.cancel();running=null}
 if(changed&&previous){
   pauseVideos(previous);stopExternal();
   siteSound.cue(view===pages[0]?'intro':sign>0?'chapter':'reverse');
   if(motion)depart(previous,sign);
 }
 for(const page of pages)if(page.parentElement===main)page.hidden=page!==view;
 activePage=view;
 window.portfolioStudio?.page();
 root.dataset.section=view.id;
 sizeSections();
 if(lesson){
   selectLesson(lesson,tab,!changed);
   target=box;
 }else if(id==='construction')selectLesson($('.resource-lesson:not([hidden])'),$('.resource-lesson:not([hidden]) .resource-block:not([hidden])'),false);
 if(changed){
  direction=1;
  if(view.id==='miscellaneous')for(const img of $$('.kit-photo img',view))img.loading='eager';
  if(view.id!=='chapter-3')loadPosters(view);
  else loadPosters($('.resource-lesson:not([hidden]) .resource-block:not([hidden])'));
  revealOnScroll(view);
  if(!reducedMotion.matches)for(const [i,line] of $$('.circuit .wire path:first-child',view).entries()){
   line.animate?.([{opacity:.22,stroke:'currentColor'},{opacity:.96,stroke:'#91ffed',offset:.33},{opacity:.38,stroke:'currentColor'}],{duration:950,delay:235+21*(i%12),easing:'ease-out'})
  }
 }
 for(const a of navigation){
  if(a.hash==='#'+view.id)a.setAttribute('aria-current','page');
  else a.removeAttribute('aria-current');
 }
 const title=$('h1',view);
 document.title=view===pages[0]?'Practicum II e‑Portfolio | Kelvin Sooknanan':title.textContent+' | Practicum II';
 const toTop=target===view;
 if(!changed&&!lesson&&requested&&id!=='construction'&&Math.abs(scrollY-(toTop?0:scrollY+target.getBoundingClientRect().top-chapterTop()-18))>64)
   siteSound.cue(document.body.classList.contains('kb-cinema')||['library','chapters','home'].includes(id)?'scroll':'tap',1,.72);
 if(!inPlace&&!document.body.classList.contains('kb-guided')){
   const dest=toTop?title:target;
   if(location.hash){dest.tabIndex=-1;dest.focus({preventScroll:true})}
   const top=toTop?0:Math.max(0,scrollY+target.getBoundingClientRect().top-chapterTop()-18);
   window.scrollTo({top,behavior:!changed&&motion&&requested&&!lesson?'smooth':'instant'});
 }
 if(changed&&!motion&&previous){running=softFade(view)}
 if(changed&&motion){
   running=arrive(view,sign);
 }else if(!changed&&!lesson&&!toTop){
   sweep($('h2',target)||target,sign,64);
 }
 cycle();requestAnimationFrame(updateScroll);requestMeasure();
}
if('scrollRestoration' in history)history.scrollRestoration='manual';
renderMaterials();
selectLesson(el('lesson-1'));
decorate();initVisuals();makeShelf();addEmblems();setupAppearance();siteSound.bind();
updateHeaderLayout();showPage();
window.addEventListener('hashchange',event=>{
 // Back and Forward between resource tabs should behave like tab clicks.
 showPage(el(new URL(event.oldURL).hash.slice(1)));
});
window.addEventListener('scroll',scrollMotion,{passive:true});
window.addEventListener('resize',updateHeaderLayout);
window.addEventListener('resize',requestMeasure);window.addEventListener('load',requestMeasure);
if('ResizeObserver' in window){
 new ResizeObserver(updateHeaderLayout).observe(mainHeader);
 new ResizeObserver(()=>{setReadingProgress();requestMeasure()}).observe(main);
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
  let id=a.hash.slice(1);
  // Keep the selected resource when moving between lessons.
  if(a.closest('.lesson-jump')&&/^lesson-[1-4]$/.test(id)){
   const key=$('.resource-lesson:not([hidden]) .resource-block:not([hidden])',box)?.id.split('-')[0];
   if(key&&key!=='games'&&el(key+'-'+id.slice(-1)))id=key+'-'+id.slice(-1);
  }
  if(id==='main'){main.focus();return}
  navigationRequest=id;
  if(location.hash!=='#'+id){
   try{history.pushState(null,'','#'+id)}catch{location.hash=id;return}
  }
  showPage(a);return;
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
 if(item.matches('.external-recording[open]'))silenceKello();
 if(item.matches('.clip-list[open]'))loadPosters(item);
 if(item.matches('.clip-list:not([open])'))pauseVideos(item);
 if(item.matches('.external-recording')){
  siteSound.updateSoon();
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


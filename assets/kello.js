/* Practicum II · KelloBot. Runs from the extracted folder or over HTTP. */
(function(){
'use strict';
const get=k=>document.getElementById('kb-'+k), all=(selector,node=document)=>Array.from(node.querySelectorAll(selector)), choose=list=>list[Math.floor(Math.random()*list.length)], clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), smooth=x=>x*x*(3-2*x), sec=()=>performance.now()/1000;
const svg=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
const tool=(id,label,path)=>'<button type="button" class="kb-tool" id="kb-'+id+'" aria-label="'+label+'" title="'+label+'">'+svg(path)+'</button>';
document.body.insertAdjacentHTML('beforeend',`
<div id="kb-scroll-layer"><button id="kb-walker" hidden type="button" title="Chat with KelloBot" aria-label="Chat with KelloBot" aria-expanded="false" aria-controls="kb-panel"><canvas aria-hidden="true"></canvas></button></div>
<section id="kb-panel" role="dialog" aria-labelledby="kb-title" hidden>
 <div class="kb-top"><div id="kb-avatar"></div><div class="kb-heading"><strong id="kb-title">KelloBot</strong></div>
 ${tool('speak','Voice off','M11 4 5 9H2v6h3l6 5zM15 9q3 3 0 6m3-9q6 6 0 12')}
 ${tool('custom','KelloBot settings','M4 7h9m5 0h2M4 17h2m5 0h9M18 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M11 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0')}
 ${tool('close','Close chat','M6 6l12 12M18 6 6 18')}</div>
 <div id="kb-log" role="log" aria-label="Conversation" aria-live="polite" tabindex="0"></div>
 <form id="kb-form"><input aria-label="Message KelloBot" autocomplete="off" maxlength="500" placeholder="Message KelloBot…" required><button class="kb-tool" aria-label="Send message">${svg('M12 20V4M5 11l7-7 7 7')}</button></form>
</section>
<div id="kb-focus" hidden aria-hidden="true"></div>
<div id="kb-rail" hidden aria-hidden="true"></div>
<div id="kb-line" hidden aria-live="polite" aria-atomic="true">
 <div class="kb-speaker"><i aria-hidden="true"></i>KelloBot</div><div id="kb-caption"></div>
</div>
<div id="kb-tour" role="region" aria-label="KelloBot guided tour" hidden>
 <div class="kb-track"><div id="kb-meter"></div></div>
 <div id="kb-journey" aria-live="polite">
  <div><span id="kb-tour-meta"></span><span id="kb-audio-state"></span></div>
  <strong id="kb-tour-title"></strong>
 </div>
 <div class="kb-controls">
  ${tool('prev','Previous stop','M14 5l-7 7 7 7')}
  ${tool('hold','Pause tour','M8 5v14M16 5v14')}
  ${tool('next','Next stop','M10 5l7 7-7 7')}
  ${tool('silence','Mute tour','M11 4 5 9H2v6h3l6 5z')}
  <button type="button" id="kb-stop" aria-label="End tour" title="End tour · Esc">${svg('M6 6l12 12M18 6 6 18')}End tour</button>
 </div>
</div>
`);
const icon=get('icon'),walker=get('walker'),panel=get('panel'),canvas=walker.firstElementChild,log=get('log'),field=get('form').querySelector('input'), tourBox=get('tour'),rig=new KelloRig(canvas);
canvas.width=canvas.height=rig.api==='WebGL'?292:168;
rig.draw({t:0,turn:-.12,portrait:true,zoom:1.072});
const headShot=document.createElement('canvas');
headShot.width=headShot.height=132;
const dim=canvas.width;
headShot.getContext('2d').drawImage(canvas,0,0,dim,dim,0,0,132,132);
let photo='';try{photo=headShot.toDataURL()}catch{}
if(photo)for(const node of all('.kb-face')){const img=new Image();img.alt='';img.src=photo;node.replaceChildren(img)}
const defaults={mode:'roam',style:'Friendly',rate:'Regular',size:'Medium',colour:'Match chapter',track:true,voice:true,volume:75};
let pref={...defaults};
try{const saved=JSON.parse(localStorage.getItem('practicum.kello')||'{}');for(const k in pref){
 const x=saved[k];if(typeof x===typeof pref[k]&&(!get(k).options||Array.from(get(k).options).some(o=>o.value===x)))pref[k]=x
}}catch{}
let focusFrom,topic='',lesson=0,previousAction=null,tour=null,tourMoving=false,quiz=null,deck=[],score=0,tries=0;
const norm=s=>String(s).toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
// Load local assets on demand. Script chunks also work from a double-clicked index.html.
const inference=(()=>{
 const dir='assets/companion/',tasks=new Map(),loading={},loaded=new Set();
 let worker,count=0,other=null,parallel=false,wasm=null,workerCode=null,idleTimer=0;
 const roomy=navigator.deviceMemory>=8&&navigator.hardwareConcurrency>=6&&!navigator.connection?.saveData&&!matchMedia('(any-pointer: coarse)').matches;
 // Only use an extra synthesis worker for two genuinely new phrases on capable
 // desktops. The network, voice weights, dictionary and style are the same.
 function dispose(w){
  if(!w)return;
  for(const [id,task] of tasks)if(task.target===w){task.reject(Error('Worker stopped'));tasks.delete(id)}
  if(w===other)other=null;
  w.terminate()
 }
 function spawn(){
  const url=URL.createObjectURL(workerCode);
  let w;
  try{w=new Worker(url)}finally{URL.revokeObjectURL(url)}
  w.onmessage=({data:{id,error,result}})=>{
   const task=tasks.get(id);if(!task||task.target!==w)return;
   tasks.delete(id);
   if(error)task.reject(Error(error));else task.resolve(result)
  };
  w.onerror=()=>{
   if(w===worker){
    dispose(other);worker=null;
    for(const key of Object.keys(loading))delete loading[key];
    loaded.clear()
   }
   dispose(w)
  };
  return w
 }
 function releaseSoon(){
  clearTimeout(idleTimer);
  if(other)idleTimer=setTimeout(()=>{
   if([...tasks.values()].some(t=>t.target===other))releaseSoon();
   else dispose(other)
  },45000)
 }
 function pair(){
  if(roomy&&!loading.liam)parallel=true
 }
 function duplicate(op,args){
  if(!other)return;
  const w=other;
  send(op,args,[],w).catch(()=>dispose(w))
 }
 function scriptFile(file){
  return new Promise((ok,no)=>{
   const el=document.createElement('script');el.charset='UTF-8';el.src=dir+file+'.js?v='+(['speech','engine'].includes(file)?60:39);
   el.onload=()=>{el.remove();ok()};el.onerror=()=>{el.remove();no(Error('Missing '+file))};
   document.head.append(el)
  })
 }
 function send(op,more={},move=[],target=worker){
  return new Promise((resolve,reject)=>{
   const id=++count;
   tasks.set(id,{resolve,reject,target});
   try{target.postMessage({id,op,...more},move)}catch(e){tasks.delete(id);reject(e)}
  })
 }
 const lengths={runtime:11210254,liam:92361116,style:522240,meaning:22972370};
 const parts={};
 window.KBpart=(name,index,str)=>{
  const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(str):null;
  let buf=bytes?.buffer;
  if(!buf){
   const a=new Uint8Array(str.length*.75-(str.endsWith('==')?2:str.endsWith('=')?1:0));
   for(let p=0;p<str.length;p+=65536){
    const block=atob(str.slice(p,p+65536));
    for(let j=0;j<block.length;j++)a[p*.75+j]=block.charCodeAt(j)
   }
   buf=a.buffer
  }
  const args={name,ptr:index*12582912,len:lengths[name],buf};
  if(name==='runtime'&&roomy)wasm=buf.slice(0);
  if(name==='liam'||name==='style')duplicate('part',args);
  parts[name+index]=send('part',args,[buf])
 };
 async function model(name){
  const n=Math.ceil(lengths[name]/12582912);
  // Pipeline chunk transfers. The former pairwise barrier blocked on the slowest part.
  let index=0;
  const take=async()=>{
   while(index<n){
   const j=index++;
   const file=name+j;
   await scriptFile(file);if(!parts[file])throw Error('Incomplete '+file);
   await parts[file];delete parts[file]
   }
  };
  const count=navigator.connection?.saveData||navigator.deviceMemory<=2?2:4;
  const results=await Promise.allSettled(Array.from({length:Math.min(n,count)},take));
  const failed=results.find(result=>result.status==='rejected');if(failed)throw failed.reason
 }
 async function setup(key){
  if(key==='runtime'){
   await scriptFile('engine');
   workerCode=new Blob([window.KBengine],{type:'text/javascript'});
   worker=spawn();delete window.KBengine;
   await model(key);await send('runtime')
  }else{
   const speech=key==='liam';
   await Promise.all([ready('runtime'),scriptFile(speech?'speech':'vocab')]);
   if(speech&&parallel&&wasm){
    try{
     other=spawn();duplicate('part',{name:'runtime',ptr:0,len:lengths.runtime,buf:wasm});
     duplicate('runtime',{});releaseSoon()
    }catch{dispose(other)}
   }
   if(speech)wasm=null;
   await Promise.all([model(key),speech?model('style'):null]);
   const config=speech?window.KBspeech:window.KBvocab;
   if(speech)duplicate(key,{config});
   await send(key,{config});
   if(speech)delete window.KBspeech;else delete window.KBvocab
  }
  loaded.add(key)
 }
 function ready(key){
  return loading[key]??=setup(key).catch(e=>{delete loading[key];throw e})
 }
 const work=new Map();
 async function say(text){
  await ready('liam');
  const w=other&&(work.get(worker)||0)>(work.get(other)||0)?other:worker;
  work.set(w,(work.get(w)||0)+1);releaseSoon();
  try{return await send('say',{text},[],w)}
  catch(e){
   if(w===worker||/phrase too long/i.test(String(e)))throw e;
   dispose(w);return send('say',{text})
  }finally{
   const n=work.get(w)-1;
   if(n)work.set(w,n);else work.delete(w);
   releaseSoon()
  }
 }
 return {ready,loaded,pair,say,embed:async text=>{await ready('meaning');return send('embed',{text})}}
})();

// The text node is the authority for spoken replies, including quizzes and settings.
window.KBbank=Object.create(null);
const bankMap={"Hi, I’m KelloBot.":"5","Which lesson do you mean?":"5","I couldn’t verify that in Kelvin’s portfolio.":"5","Kelvin taught four lessons, each lasting 70 minutes.":"5","I’m here to help with Kelvin’s study.":"5","Which part of the study would you like to explore?":"5","The four lessons are in Chapter 3.":"5","I’m KelloBot, Kelvin’s little robotic guide. I narrate parts of this portfolio and help visitors find their way around.":"5","Teacher":"0","Learners":"0","Anytime! I’ll be right here by the KS icon.":"0","Maya made the poster.":"0","Kelvin planned and taught the lessons at Skeldon High School under the supervision of Mr. Mahendra Algu.":"0","The portfolio has four lesson plans, for Lessons 1 through 4.":"0","Kelvin set four objectives for the study.":"0","10 specific objectives in total.":"0","What would you like to know about Kelvin’s portfolio?":"0","Kelvin taught Digital Literacy to Grade 7A at Skeldon High School. His specialisation is Secondary TVET – Information Technology.":"0","Enhancing Digital Citizenship and Online Safety Awareness among Grade 7A Students at Skeldon High School through Interactive Teaching Materials":"0","The students could use familiar technology, but had difficulty explaining how to behave safely and responsibly and how rights relate to responsibilities online.":"0","Knock Knock uses spoken dialogue. Spin the Scam has tickets you can listen to, and True or False reads the statements aloud. Try one below.":"0","Kelvin worked with 22 students in Grade 7A at Skeldon High School. They were 11 to 12 years old, with different levels of reading ability.":"0","Mr. Mahendra Algu noticed that too many questions went to teams in Lesson 1. From Lesson 2, Kelvin gave everyone thinking time and asked individual students to explain the clue or reason behind a choice.":"0","Some learners needed help reading the scenarios. Pictures, spoken prompts and game dialogue let them make a choice and explain it aloud. In Knock Knock, for example, you hear a visitor’s request before you decide how to respond.":"0","The dated working files span 39 days for Lesson 1, 40 for Lesson 2, 38 for Lesson 3, 35 for Lesson 4 and 34 for ClassQuest. Some sets were in progress at the same time.":"0","There were four 70-minute lessons. Each started with an illustrated example, then a hands-on activity, a game and oral questions. Each student’s explanation helped Kelvin check their understanding.":"0","Kelvin wants students to practise at home on phones and tablets. A private teacher view could show completed activities and common difficulties. That’s a proposal for future versions.":"0","Give individual students time to think and explain decisions. Use short illustrated examples and spoken prompts, give the waiting students a question, and recap for anyone who missed the lesson.":"0","Students who missed a lesson had little time to catch up when they returned. The study also involved only one class, and group answers sometimes made it difficult to tell what each student understood.":"0","Kelvin revisited the topics orally with the same class at Skeldon High School. Students recalled key terms and explained how they would respond to familiar situations, including learners who needed reading support.":"0","Grade 7A explained safe choices, spotted warning signs in messages, considered permission and credit, and linked rights to actions that protect them. Kelvin used individual explanations and an oral follow-up as evidence. The conclusion gives no percentage gain.":"0","Kelvin learned to start with the decision a student should be able to make. He then used a slide, a physical activity and a game to give students different ways to explain that decision.":"0","Kelvin used guided examples, individual questioning, small-group activities and games built around decisions. A student would make a choice and then explain why. Chapter 2 links each approach to the research.":"0","Kelvin taught Grade 7A at Skeldon High School under Mr. Mahendra Algu’s supervision. A computer and shared display let the class follow the same scenario. Students could also use printed materials and listen to spoken prompts.":"0","Kelvin’s Grade 7A students already used games, messages and online pictures. They needed practice explaining safe, responsible choices and how digital rights relate to responsibilities. The study used Module 2 of CCSLC Digital Literacy.":"0","The four objectives were to explain digital citizenship, recognise online dangers and respond safely, act responsibly by giving others credit, and protect personal information while respecting digital rights.":"0","Kelvin wanted students to recognise risks, choose a safe response and explain their reasoning. The materials let them practise with everyday situations, then try the same idea in a game.":"0","In Lesson 1 students sometimes answered together. In Lesson 2 they named a warning sign individually. In Lesson 3 they defended a verdict with a clue. In Lesson 4 they explained which right a choice protected.":"0","Kelvin Sooknanan is the teacher candidate behind this Practicum II portfolio. His specialisation is Secondary TVET – Information Technology. His individual study focused on digital citizenship and online safety in Grade 7A at Skeldon High School.":"0","Netiquette means being polite and respectful online. Asking before sharing someone’s picture is one example.":"0","Digital citizenship means using technology and the internet safely, responsibly and respectfully. Lesson 1 starts with familiar choices, like refusing to share a password.":"0","Cyberbullying involves hurtful online behaviour. Phishing tries to trick someone into giving up private information. A scam may promise a fake prize or ask for money. Lesson 2 asks students to find a warning sign and choose a safe response.":"0","Plagiarism means presenting someone else’s work as your own. Lesson 3 asks students to identify the creator, ask permission when needed and give credit. They practise with Mystery Box and Credit Detective.":"0","Lesson 4 connects digital rights with actions. Privacy means protecting personal details and asking before posting someone’s photo. Safety includes keeping passwords and security codes private. Check information before sharing it.":"0","Lesson 1 · Safe Online Behaviour":"0","Roll both dice, decide whether the action in the picture is safe, then use the same reasoning to help a friend in CyberTown.":"0","Lesson 2 · Online Dangers":"0","Spin the wheel, pick a ticket from the matching container and explain your response. Then look for warning signs in Hallway Dash.":"0","Lesson 3 · Plagiarism and Giving Credit":"0","Choose a card from the Mystery Box and decide how to respect the creator’s work. Then follow the clues in Credit Detective.":"0","Lesson 4 · Rights and Responsibilities":"0","Correct false statements about your digital rights. In Knock Knock, listen to each visitor before choosing your reply.":"0","Chapter 1 · Introduction":"0","Chapter 2 · Literature Review":"0","Chapter 3 · Design of Project":"0","Chapter 4 · Reflective Analysis of Lessons":"0","Chapter 5 · Conclusion":"0","1. During the guided discussion, each student explains digital citizenship in their own words with at least 80% accuracy.":"0","2. In Roll and Decide, teams of four classify at least two illustrations correctly as safe or unsafe.":"0","3. In CyberTown, teams give safe advice in at least two of three situations.":"0","1. Students classify at least three of the four PowerPoint examples correctly as cyberbullying or not cyberbullying.":"0","2. Students classify at least one wheel card as cyberbullying, phishing, a scam or a safe choice and state a safe response.":"0","3. In Hallway Dash, students must choose the safe action at all three steps for at least one situation.":"0","1. Students choose the right action before using someone else’s work in at least two out of three cases.":"0","2. In Credit Detective, the team identifies the original creator and selects the correct credit line.":"0","1. Students decide whether at least one statement is true or false and correct any false statement.":"0","2. In Knock Knock, teams choose a response that protects their rights for at least three of four visitors.":"0","Lesson 1 · Previous knowledge":"0","Lesson 1 · Topic":"0","Lesson 1 · Evaluation":"0","Lesson 1 · Lesson content":"0","Lesson 1 · How each objective is checked":"0","Lesson 1 · 70 minutes":"0","Lesson 1 · Objective 1":"0","Lesson 1 · Objective 2":"0","Lesson 1 · Objective 3":"0","Lesson 2 · Previous knowledge":"0","Lesson 2 · Topic":"0","Lesson 2 · Evaluation":"0","Lesson 2 · Lesson content":"0","Lesson 2 · How each objective is checked":"0","Lesson 2 · 70 minutes":"0","Lesson 2 · Objective 1":"0","Lesson 2 · Objective 2":"0","Lesson 2 · Objective 3":"0","Lesson 3 · Previous knowledge":"0","Lesson 3 · Topic":"0","Lesson 3 · Evaluation":"0","Lesson 3 · Lesson content":"0","Lesson 3 · How each objective is checked":"0","Lesson 3 · 70 minutes":"0","Lesson 3 · Objective 1":"0","Lesson 3 · Objective 2":"0","Lesson 4 · Previous knowledge":"0","Lesson 4 · Topic":"0","Lesson 4 · Evaluation":"0","Lesson 4 · Lesson content":"0","Lesson 4 · How each objective is checked":"0","Lesson 4 · 70 minutes":"0","Lesson 4 · Objective 1":"0","Lesson 4 · Objective 2":"0","Digital Citizenship, Safety & Responsible Online Behaviour":"0","Lesson 1 lasts 70 minutes.":"0","Introduction lasts 5 minutes.":"0","Developmental Stage 1 lasts 10 minutes.":"0","Developmental Stage 2 lasts 10 minutes.":"0","Developmental Stage 3 lasts 10 minutes.":"0","Developmental Stage 4 lasts 20 minutes.":"0","Closure lasts 5 minutes.":"0","Conclusion lasts 10 minutes.":"0","Digital Citizenship, Safety & Responsible Online Behaviour (Online Dangers: Cyberbullying, Phishing and Scams)":"0","Lesson 2 lasts 70 minutes.":"0","Developmental Stage 3 lasts 15 minutes.":"0","Conclusion lasts 5 minutes.":"0","Digital Citizenship, Safety & Responsible Online Behaviour (Respecting Others’ Work Online: Plagiarism and Giving Credit)":"0","Lesson 3 lasts 70 minutes.":"0","Developmental Stage 1 lasts 15 minutes.":"0","Developmental Stage 2 lasts 15 minutes.":"0","Developmental Stage 3 lasts 25 minutes.":"0","Digital Citizenship, Safety & Responsible Online Behaviour (Rights and Responsibilities of Digital Citizens)":"0","Lesson 4 lasts 70 minutes.":"0","Developmental Stage 1 lasts 12 minutes.":"0","Developmental Stage 2 lasts 12 minutes.":"0","Developmental Stage 3 lasts 30 minutes.":"0","Conclusion lasts 6 minutes.":"0","1. Explain digital citizenship and why it matters in everyday life.":"0","2. Recognise common online dangers and respond safely.":"0","3. Act responsibly online, including giving proper credit to others’ work.":"0","4. Explain digital rights and responsibilities and protect personal information.":"0","Lesson 1 has 3 specific objectives.":"1","Lesson 1":"1","1. After a guided discussion on digital citizenship, students will state the meaning of “digital citizenship” in their own words with at least 80% accuracy.":"1","2. After playing the custom Roll and Decide game based on safe and unsafe online behaviours, students placed in teams of four will correctly identify at least 2 illustrations as safe or unsafe online behaviour.":"1","3. While playing the custom CyberTown digital game in teams of four, students will advise the in-game characters on how to handle cyber situations safely, correctly advising on at least 2 out of 3 situations presented to their team.":"1","Students have basic experience using computers, tablets, or phones at home or school, but have not formally learned the term “digital citizenship” or studied online safety rules.":"1","Digital citizenship: using technology and the internet safely, responsibly, and respectfully.":"1","Netiquette: the accepted rules of polite and respectful behaviour when communicating online.":"1","Online safety: keeping yourself and your personal information protected while using the internet.":"1","Introduction · 5 minutes":"1","Asks students, “Who here uses a phone, tablet, or computer at home?” Asks what students usually do online (games, videos, chatting). Introduces the term “digital citizenship” and states the lesson objective. Shows the participation tracker and explains how students earn points.":"1","Greet the teacher. Share what devices and apps they use at home. Listen to the objective. Look at their avatars on the tracker.":"1","Developmental Stage 1 · 10 minutes":"1","Leads a guided discussion explaining digital citizenship in simple words. Introduces the key terms using the PowerPoint. Uses the tracker to randomly select who answers, and awards points.":"1","Listen and take part in the discussion. Repeat the meaning of digital citizenship in their own words when asked. Answer when their avatar is selected.":"1","Developmental Stage 2 · 10 minutes":"1","Presents examples of safe and unsafe online behaviour on PowerPoint. Asks students to call out “safe” or “unsafe” for each example.":"1","Listen to each example and respond safe or unsafe as a class.":"1","Developmental Stage 3 · 10 minutes":"1","Places students into teams. Introduces the “Roll and Decide: Safe or Unsafe Online” board game. Have students take turns rolling the dice and viewing the picture that comes up, reading any text aloud. Uses the tracker to randomly select who answers from each team.":"1","Work in teams of four. Take turns rolling, viewing the picture, and describing/judging whether it shows safe or unsafe behaviour, with reasoning. Answer for the team when their avatar is selected.":"1","Developmental Stage 4 · 20 minutes":"1","Opens the CyberTown digital game on the computer. Explains that each team will take a turn helping a character decide what to do in a cyber situation, reading prompts aloud as needed. Uses the tracker to randomly select who plays CyberTown from each team.":"1","Work in teams of four. Take turns playing CyberTown, discussing with teammates, and deciding how to advise the character in each situation. Play for the team when their avatar is selected.":"1","Closure · 5 minutes":"1","Summarizes the lesson, reminding students that making safe choices online protects them, just like it does offline. Thank the class for participating.":"1","Listen to the closing remarks.":"1","Conclusion · 10 minutes":"1","Asks a few volunteers to say, in their own words, what digital citizenship means and to name one safe online behaviour. Reinforces any answers that need correcting. Administers a quick oral check against the specific objectives. Distribute printed handout. Highlight an event/ sneak peak of the next lesson.":"1","Volunteer to share what digital citizenship means and give an example of safe online behaviour. Respond to the oral check. Receive printed handouts. View next lesson’s highlight.":"1","Lesson 1 · Resources":"1","• TV/smartboard":"1","• Computer":"1","• “CyberTown” digital game (displayed on screen)":"1","• “Roll and Decide: Safe or Unsafe Online” physical board game (12 picture cards, 2 dice)":"1","• Digital participation tracker":"1","• PowerPoint presentation":"1","• CCSLC Digital Literacy Syllabus":"1","• Printed handout":"1","Lesson 2 has 3 specific objectives.":"2","Lesson 2":"2","1. After a guided discussion on cyberbullying, students will correctly identify at least 3 out of 4 examples shown on the PowerPoint as cyberbullying or not cyberbullying.":"2","2. After playing the custom Spin the Wheel game, students will correctly identify at least 1 card presented to them as cyberbullying, phishing, a scam or a safe choice, and state a safe response.":"2","3. While playing the custom Hallway Dash digital game, students will choose the correct safe action in all 3 steps for at least one situation presented to them.":"2","Students know the meaning of digital citizenship and the difference between safe and unsafe online behaviour from Lesson 1, but have not yet learned how to spot cyberbullying, phishing and scams.":"2","Cyberbullying: using phones, computers or games to keep hurting, threatening or embarrassing someone.":"2","Phishing: a fake message or website that tricks you into giving a password, money or personal details.":"2","Scam: a dishonest offer that tries to take your money, things or information.":"2","Cyberbullying signs: insults, sharing a secret or photo, or leaving someone out.":"2","Greet the teacher. Share what strange messages they have seen online, without naming anyone. Think quietly, then answer the warm up questions when their avatar is selected. Listen to the objective. Look at their avatars on the tracker.":"2","Leads a guided discussion on cyberbullying, phishing and scams in simple words. Introduces the key terms, warning signs and safe responses on the PowerPoint, reading all text aloud. Uses the tracker to randomly select who answers, and awards points.":"2","Listen and take part in the discussion. Name a warning sign or a safe response when asked. Answer when their avatar is selected.":"2","Presents 4 examples on the PowerPoint, some cyberbullying and some not, pairing each example with a simple image. Asks students to call out “cyberbullying” or “not cyberbullying” as a whole class check for each example.":"2","Listen to each example and think quietly first, before answering. Respond cyberbullying or not cyberbullying as a class.":"2","Developmental Stage 3 · 15 minutes":"2","Places students into teams and/or individually. Introduces the “Spin the Scam” digital wheel and its four coloured boxes of message cards. Has each student spin the digital wheel on the screen, take a card from the box of the colour it lands on, and read the card aloud. Uses the tracker to randomly select who spins and who answers.":"2","Work accordingly. Take turns spinning the digital wheel and drawing a card from the matching coloured box, then decide if the message is cyberbullying, phishing, a scam or a safe choice. Respond orally to identify what category the cards belong to. Answer when their avatar is selected.":"2","Opens the Hallway Dash digital game on the computer. Explains that each team or student plays a short run, then helps a character check a message by choosing the safe action in 3 steps, reading aloud as needed. Uses the tracker to randomly select who plays Hallway Dash.":"2","Work accordingly Take turns playing Hallway Dash and choose the safe action at each of the 3 steps. Play when their avatar is selected.":"2","Summarizes the lesson, reminding students that spotting warning signs and telling a trusted adult keeps them safe online. Thanks the class for participating.":"2","Conclusion · 5 minutes":"2","Asks a few volunteers to name one warning sign and one safe response in their own words. Reinforces any answers that need correcting. Administers a quick oral check against the specific objectives. Highlight an event for the next lesson.":"2","Volunteer to name a warning sign and a safe response. Respond to the oral check.":"2","Lesson 2 · Resources":"2","• “Hallway Dash” digital game (displayed on screen)":"2","• “Spin the Scam Wheel” game (digital wheel on screen, 4 coloured boxes, 16 message cards)":"2","Lesson 3 has 2 specific objectives.":"3","Lesson 3":"3","1. After drawing cards from the custom Mystery Bag containing illustrations of creative works, students will correctly choose the action to take before using the work (ask permission, give credit, make your own or find the owner) for at least 2 out of 3 creative works presented.":"3","2. While playing the custom Credit Detective digital game in teams, students will use the clues to identify the original creator and choose the correct credit line for the case presented to their team.":"3","Students know the meaning of digital citizenship and how to spot online dangers such as cyberbullying, phishing and scams from Lessons 1 and 2, but have not yet learned about plagiarism, copyright and giving credit for other people’s work.":"3","Plagiarism: copying someone else’s work or ideas and saying they are yours.":"3","Copyright: the law that says the creator owns the work and decides who can use it.":"3","Intellectual property: work that comes from a person’s own mind, like a drawing, song, story, photo or video.":"3","Credit: saying who made the work and where you found it.":"3","Permission: the owner saying yes before you use their work.":"3","Creator: the person who made the work.":"3","Ask permission: the owner has not said yes yet.":"3","Give credit: permission is given, so name the creator.":"3","Make your own: the owner said no, or you would be claiming their work as yours.":"3","Find the owner: no name is shown, so find out who made it. If you cannot, choose something else.":"3","Asks students if they have ever used a picture, song or answer made by someone else, without naming anyone. Reminds students of Lessons 1 and 2 on digital citizenship, safe online behaviour and online dangers. Introduces the term “plagiarism” and states the lesson objectives. Shows the participation tracker with the points carried over from Lesson 2.":"3","Greet the teacher. Share whether they have used someone else’s picture, song or answer, without naming anyone. Listen to the objectives. Look at their avatars on the tracker.":"3","Developmental Stage 1 · 15 minutes":"3","Listen and take part in the discussion. Say the key terms and their meanings after the teacher. Look at each example and respond “plagiarism” or “proper use” as a class. Answer when their avatar is selected.":"3","Developmental Stage 2 · 15 minutes":"3","Work in accordingly. Listen to the scenario read aloud and discuss it. Respond orally with the action to take: ask permission, give credit, make your own or find the owner. Pull a card from the bag or answer when their avatar is selected. Think about the card with no name and say what to do.":"3","Developmental Stage 3 · 25 minutes":"3","Work in teams. Take turns playing Credit Detective, finding the clues, deciding who made the work first and choosing the correct credit line. Discuss the clues with teammates. Play for the team when their avatar is selected. Take part in the class discussion after each case.":"3","Summarizes the lesson, reminding students to ask permission, give credit and never say someone else’s work is theirs. Thanks the class for participating.":"3","Asks a few volunteers to say what plagiarism means and how to give credit in their own words. Reinforces any answers that need correcting. Administers a quick oral check against the specific objectives.":"3","Volunteer to say what plagiarism means and how to give credit. Respond to the oral check.":"3","Lesson 3 · Resources":"3","• “Credit Detective” digital game (displayed on screen)":"3","• “Mystery Bag” physical game (bag and 9 illustrated cards of creative works)":"3","Lesson 4 has 2 specific objectives.":"4","Lesson 4":"4","1. After picking cards from the custom True or False card game, students will correctly state whether at least 1 statement about the rights and responsibilities of digital citizens on their cards are true or false, and say how to correct the false ones.":"4","2. While playing the custom Knock Knock digital game, students placed in teams will correctly choose the response that protects their rights as digital citizens for at least 3 out of 4 visitors presented to their team.":"4","Students know the meaning of digital citizenship, how to recognize online dangers such as cyberbullying, phishing and scams, and why they should ask permission and give credit for other people’s work from Lessons 1 to 3, but have not yet learned about their rights and responsibilities as digital citizens or how to protect their personal information.":"4","Digital citizen: a person who uses technology safely, responsibly and respectfully.":"4","Right: something every person is allowed to expect.":"4","Responsibility: what we must do to protect a right.":"4","Personal information: details that identify you or help someone find you, like your name, address, phone number, school and photos.":"4","Consent: getting someone’s permission before sharing their information or photo.":"4","Password: a secret that protects an account.":"4","Multi factor authentication: a second lock on an account, like a code sent to your phone.":"4","Privacy settings: controls that decide who can see your profile.":"4","Right to privacy: protect personal information.":"4","Right to online safety: use strong passwords, keep them secret and avoid strangers.":"4","Right to accurate information: check before I share.":"4","Right to a safe online space: report harmful content to a trusted adult.":"4","Greet the teacher. Share whether they would give out their password, address or a friend’s photo online, and why or why not. Listen to the objectives. Look at their avatars on the tracker.":"4","Developmental Stage 1 · 12 minutes":"4","Listen and take part in the discussion. Say the key terms and their meanings after the teacher. Look at each right and its responsibility on the PowerPoint. Call out the right that each responsibility protects as a class. Answer when their avatar is selected.":"4","Developmental Stage 2 · 12 minutes":"4","Get ready to think. Turn over a card, listen to the statement and discuss it. Say whether the statement is true or false. Correct the false statement or explain why the true statement is true. Turn over the card or answer when their avatar is selected.":"4","Developmental Stage 3 · 30 minutes":"4","Work in teams of five. Listen to each visitor and discuss the best response with teammates. Choose what to say at the door when their avatar is selected. Build a strong password from the tiles in the Lock Upgrade. Take part in the class discussion after each team’s turn.":"4","Summarizes the lesson, reminding students that every right has a responsibility that protects it. Reviews the four pairs on the PowerPoint, with the class saying each pair aloud. Thanks the class for participating.":"4","Say the four pairs of rights and responsibilities aloud with the class. Listen to the closing remarks.":"4","Conclusion · 6 minutes":"4","Asks a few volunteers to say one right and its responsibility in their own words. Reinforces any answers that need correcting. Administers a quick oral check against the specific objectives. Shows the final points on the participation tracker for all four lessons and announces the top students and the top team.":"4","Volunteer to say one right and its responsibility. Respond to the oral check. Look at the final points on the tracker.":"4","Lesson 4 · Resources":"4","• “Knock Knock: Don’t Open the Door” digital game (displayed on screen)":"4","• “True or False” physical game ( 12 illustrated cards)":"4","Kelvin planned four 70-minute lessons.":"5","CPCE stands for Cyril Potter College of Education.":"5","It’s where Kelvin presented his teaching materials at the Individual Study Kit Display.":"5","Cyril Potter College of Education held the Individual Study Kit Display.":"5","Each teacher candidate had to set up and present the materials used across all four lessons.":"5","Kelvin chose to add the photographs to Miscellaneous so visitors could see how the printed activities and digital games fitted together.":"6","The portfolio guidelines didn’t require that section.":"6","Kelvin put the lesson objectives on the wall and laid out the picture board, activity cards and other printed materials on a mat below.":"6","He also set up his computer, projector and controller to show the games.":"6","You can see Credit Detective on the screen.":"6","The Individual Study Kit Display took place at Cyril Potter College of Education (CPCE).":"6","Kelvin designed and used interactive materials in four Digital Literacy lessons to find out how well they helped Grade 7A understand digital":"6","citizenship and online safety.":"6","He wanted students to recognise a risk, choose a safe action and explain their reasoning.":"6","For example, a student looking at a suspicious message had to identify the warning sign and say what to do next.":"6","I can answer questions about Kelvin’s study, find a resource, guide a tour or adjust the site settings.":"6","Alt + K opens or closes our chat.":"6","The study involved 22 students in Grade 7A, aged 11 to 12.":"6","The class had mixed abilities.":"6","Kelvin taught them at Skeldon High School.":"6","ClassQuest":"6","Choose a student for a turn and record Grade 7A participation.":"6","Grade 7A studied digital citizenship and online safety.":"6","Students explained safe choices, identified warning signs in messages, considered permission and credit,":"6","and connected digital rights with actions that protect them.":"6","In Miscellaneous, Kelvin included photographs of his Individual Study Kit Display at Cyril Potter College of Education.":"6","The guidelines didn’t require a gallery.":"6","The photographs show how he set up materials from all four lessons.":"6","Where would you like to start?":"6","I’ll show you each stop automatically.":"6","You can pause to read or end the tour on any page.":"7","Five chapters · 1 min 45 sec.":"7","Games & lessons · 1 min 30 sec.":"7","Full portfolio · 6 min 18 sec.":"7","Choose stops":"7","Choose from ten activities.":"7","ClassQuest is Kelvin’s participation tracker.":"7","The other nine are grouped by lesson.":"7","Game library.":"7","Play CyberTown.":"7","Play Spin the Wheel.":"7","Play Hallway Dash.":"7","Play Credit Detective.":"7","Play Knock Knock.":"7","Play ClassQuest.":"7","Play Roll and Decide.":"7","Play Spin the Scam.":"7","Play Mystery Box.":"7","Play True or False":"7","Kelvin noticed that Grade 7A used devices every day but struggled to explain which online choices were safe or responsible.":"7","He designed four lessons around situations students already faced, such as deciding what to share.":"7","He also describes how absences, limited catch-up time and team answers affected what he could learn about individual students.":"7","The 22 students in Grade 7A were 11 to 12 years old.":"7","Kelvin connects their physical, social and cognitive development to his teaching choices.":"7","Short team discussions gave students time to think.":"7","Pictures, spoken prompts and individual turns helped students who found the written instructions difficult.":"7","Students practised making safe choices, spotting online dangers, crediting creators and protecting digital rights.":"7","Kelvin shows how he made the printed activities, slides, handouts, games and ClassQuest.":"7","The dated working files span 52 days, with several sets under revision at the same time.":"7","After Lesson 1, Mr. Mahendra Algu pointed out that team answers made it hard to tell who understood.":"7","Kelvin began asking one student at a time to explain a choice.":"7","In Lesson 2 that meant identifying a warning sign, in Lesson 3 it meant defending a verdict with a clue,":"8","and in Lesson 4 it meant naming the right a decision protected.":"8","The lesson evaluations and a later oral check at Skeldon High School showed how students applied what they had learned.":"8","Kelvin recommends giving individuals turns, supporting readers,":"8","involving classmates watching the screen and checking each learner with a new situation.":"8","He also describes how he would adapt the games for home practice and track progress.":"8","CyberTown · Lesson 1":"8","Explore the town and decide how to respond to online situations.":"8","Roll and Decide · Lesson 1":"8","Roll the dot die and the 0 or 6 die.":"8","Add the two values to find the picture, then decide whether the action is safe.":"8","Spin the Scam · Lesson 2":"8","Spin the wheel and open the matching container.":"8","Listen to a ticket, identify the message and explain how to respond.":"8","Hallway Dash · Lesson 2":"8","Read the message, spot the warning sign and choose a safe response.":"8","Spin the Wheel · Lesson 2":"8","Use the standalone wheel with the printed tickets and four coloured containers.":"8","For the complete online activity, play Spin the Scam.":"8","Credit Detective · Lesson 3":"8","Examine the clues and decide who should receive credit.":"8","Mystery Box · Lesson 3":"8","Draw an illustrated scenario and choose how to respect the creator’s work.":"8","True or False · Lesson 4":"8","Listen to a statement, decide if it is true or false and explain the right or responsibility behind it.":"8","Knock Knock · Lesson 4":"8","Listen to a visitor’s request and choose how to protect your information.":"8","Participation points are recorded for each student on the participation tracker.":"8","They also count toward the student's team and carry over to the next lesson.":"8","Illustrated cards and CyberTown gave students familiar decisions to discuss.":"9","Mr. Mahendra Algu noticed that most questions went to teams, so Kelvin could hear a correct answer without knowing who understood.":"9","He kept the examples and began giving students thinking time before asking one person to explain.":"9","CyberTown · Explore the town and decide how to respond to online situations.":"9","Roll and Decide · Roll the dot die and the 0 or 6 die.":"9","In Spin the Scam and Hallway Dash, individuals identified a warning sign and chose a safe response.":"9","A message requesting a PIN under a deadline gave them two clues.":"9","Kelvin saw that students watching the run also needed a job, such as listening for a warning sign to discuss afterwards.":"9","Spin the Wheel · Use the standalone wheel with the printed tickets and four coloured containers.":"9","Hallway Dash · Read the message, spot the warning sign and choose a safe response.":"9","Spin the Scam · Spin the wheel and open the matching container.":"9","Students used the Mystery Bag to decide when to ask permission or give credit.":"9","In Credit Detective, Kelvin asked a student to explain which clue supported a verdict.":"9","Finding and reading clues could take most of a turn.":"9","Next time, he would ask one student to find a clue and another to explain it.":"9","Credit Detective · Examine the clues and decide who should receive credit.":"9","Mystery Box · Draw an illustrated scenario and choose how to respect the creator’s work.":"9","There is no objective 3 in that plan.":"9","Participation points are recorded for each student on the participation tracker, and the final totals from all four lessons are announced.":"9","Students corrected false statements and explained which right a choice in Knock Knock protected.":"9","ClassQuest recorded participation.":"9","To check understanding, Kelvin wanted each learner to respond to a fresh situation, such as someone wanting to post a classmate’s picture.":"10","Knock Knock · Listen to a visitor’s request and choose how to protect your information.":"10","True or False · Listen to a statement, decide if it is true or false and explain the right or responsibility behind it.":"10","The class, the problem and what the study set out to address.":"10","The research and classroom needs that guided the teaching approach.":"10","The lesson sequence, teaching materials and making-of videos.":"10","What I noticed in class and how I adjusted my teaching.":"10","What students could explain, what I learned and what I would develop next.":"10","Cyril Potter College of Education":"10","How Kelvin checked understanding":"10","What limited the study":"10","Meet Grade 7A":"10","How teams shared their reasons":"10","How the lessons worked":"10","Safe online behaviour":"10","From the wheel to Hallway Dash":"10","Who created the work?":"10","Rights and responsibilities":"10","Individual participation":"10","What changed after Lesson 1":"10","What Kelvin heard in Hallway Dash":"10","What students could explain":"10","What Grade 7A remembered":"10","Individual Study Kit Display":"10","Volume runs from 0% to 100%.":"10","Nothing changed.":"10","Site audio or narration is turned down.":"10","You can change it in Settings.":"10","Select the stops in the order you want to visit them.":"10","Which lesson would you like?":"10","Kelvin Sooknanan created me for his Practicum II portfolio.":"10","My blazer and tie are based on his college suit.":"10","I can explain how students learn to protect passwords in Lesson 4.":"10","The first die gives 1 to 6.":"10","The second has three faces marked 0 and three marked 6.":"10","Adding 0 selects pictures 1 to 6, while adding 6 selects pictures 7 to 12.":"10","That lets one roll reach every picture on the board.":"11","Kelvin used ClassQuest to choose a student for a turn and record participation points.":"11","In Lesson 1, the points also count towards the team and carry over.":"11","Lesson 4 ends with the totals from all four lessons.":"11","Schön distinguishes adjusting the lesson while teaching from reviewing it afterwards.":"11","Brookfield also asks teachers to check their assumptions against learners’ perspectives, colleagues’ views, research and their own experience.":"11","Kelvin uses his lecturer’s feedback, the lesson materials and classroom excerpts to review his teaching.":"11","Kelvin asked students to explain their decisions aloud at Skeldon High School after the four lessons.":"11","Students described how to respond to online dangers, credit creators and protect personal information.":"11","The oral format let students who struggled with written prompts explain what they understood.":"11","Kelvin learned to design clues and slides around the reasoning he wanted to hear.":"11","Mr. Algu’s feedback also changed how he used ClassQuest to select individuals and ask follow-up questions.":"11","Kelvin recommends giving individuals turns alongside team work, keeping reading manageable,":"11","giving observers a task and checking each student with a new situation.":"11","Kelvin would keep using the materials in class, adapt games for phones and tablets at home,":"11","and privately track attempts so he could revisit difficult decisions.":"11","Kelvin planned four lessons.":"11","Kelvin reports what students could explain and how they applied the ideas.":"11","The report doesn’t give a verified breakdown of individual marks or a pass rate.":"11","In Roll and Decide, several students answered together.":"11","That made it hard for Kelvin to hear each learner’s reasoning.":"11","Mr. Mahendra Algu flagged the number of questions going to teams.":"11","Kelvin then allowed thinking time and asked individual students to explain their choices.":"11","In Hallway Dash, for instance, a student had to point out the warning sign in a message.":"12","Some students in Grade 7A needed support reading the scenarios.":"12","Kelvin paired illustrations with spoken prompts and accepted oral answers.":"12","In Knock Knock, hearing a visitor’s request let a student decide what to protect.":"12","In the follow-up, Kelvin could listen for the reasoning behind that choice.":"12","I wear a navy blazer, a white shirt and a tie.":"12","My outfit is based on Kelvin’s college suit.":"12","You can see him wearing it in the exhibition photographs.":"12","The Lesson 3 plan calls it Mystery Bag.":"12","Kelvin used a box for the finished set of illustrated cards.":"12","I’m KelloBot.":"12","I know the chapters, the lesson materials and Kelvin’s activities.":"12","There are five chapters, followed by References and the kit display.":"12","ClassQuest organised individual turns and tracked participation across all four lessons.":"12","The students’ explanations gave Kelvin evidence of what they understood.":"12","KB stands for KelloBot.":"12","The badge on my blazer is mine.":"12","The KS beside me at the top of the page stands for Kelvin Sooknanan.":"12","I borrowed Kelvin’s college look from his exhibition photo.":"12","Navy blazer, white shirt, striped tie, grey pinstripe trousers and black shoes.":"12","The glowing earpieces are mine.":"12","In Lesson 4, Knock Knock speaks each visitor’s request aloud.":"12","Students can listen and choose how to protect their personal information.":"12","In Hallway Dash, one student took a turn, identified a particular warning sign in a message and explained what to do next.":"12","In Credit Detective, a student has to explain which clue supports a verdict about someone’s work.":"12","Kelvin could hear the reasoning behind the answer.":"12","Here are Kelvin’s printable materials.":"12","Music set to Orbit.":"12","Hover at 35%.":"12","Lights set to Violet.":"12","Music off.":"12","Music on.":"13","Sound is on.":"13","Sound is off.":"13","Start tour":"13","Exploring again.":"13","Companion movement paused.":"13","Site unmuted.":"13","Full portfolio · 6 min 19 sec.":"13","Music set to Pulse.":"13","Music set to Drift.":"13","Music set to Lounge.":"13","Music set to Tide.":"13","Music set to Off.":"13","Effects set to Prism.":"13","Effects set to Voltage.":"13","Effects set to Arcade.":"13","Effects set to Bamboo.":"13","Effects set to Ripple.":"13","Effects set to Off.":"13","Lights set to Lime.":"13","Lights set to Ice.":"13","Lights set to Rose.":"13","Lights set to Gold.":"13","Lights set to Match chapter.":"13","Personality set to Playful.":"13","Personality set to Quiet.":"13","Personality set to Friendly.":"13","Movement set to Regular.":"13","Movement set to Occasional.":"13","Movement set to Often.":"13","Size set to Small.":"13","Size set to Medium.":"13","Size set to Large.":"13","Page motion set to off.":"13","Page motion set to full.":"13","Page motion set to reduced.":"13","Reading mode on.":"13","Reading mode off.":"13","Cursor chase on.":"13","Cursor chase off.":"13","Rising pitch on.":"13","Rising pitch off.":"13","Hover on.":"13","Hover off.":"13","Click on.":"13","Click off.":"13","Listen buttons on.":"13","Listen buttons off.":"13","Chat narration on.":"13","Chat narration off.":"13","Effects on.":"13","Effects off.":"13","Click at":"13","Hover at":"13","Music at":"13","Site volume at":"13","KelloBot volume at":"13","Effects at":"13","Reading text at":"13","0%.":"13","1%.":"13","2%.":"13","3%.":"13","4%.":"13","5%.":"13","6%.":"13","7%.":"13","8%.":"13","9%.":"13","10%.":"13","11%.":"14","12%.":"14","13%.":"14","14%.":"14","15%.":"14","16%.":"14","17%.":"14","18%.":"14","19%.":"14","20%.":"14","21%.":"14","22%.":"14","23%.":"14","24%.":"14","25%.":"14","26%.":"14","27%.":"14","28%.":"14","29%.":"14","30%.":"14","31%.":"14","32%.":"14","33%.":"14","34%.":"14","35%.":"14","36%.":"14","37%.":"14","38%.":"14","39%.":"14","40%.":"14","41%.":"14","42%.":"14","43%.":"14","44%.":"14","45%.":"14","46%.":"14","47%.":"14","48%.":"14","49%.":"14","50%.":"14","51%.":"14","52%.":"14","53%.":"14","54%.":"14","55%.":"14","56%.":"14","57%.":"14","58%.":"14","59%.":"14","60%.":"14","61%.":"14","62%.":"14","63%.":"14","64%.":"14","65%.":"14","66%.":"14","67%.":"14","68%.":"14","69%.":"14","70%.":"14","71%.":"14","72%.":"14","73%.":"14","74%.":"14","75%.":"14","76%.":"14","77%.":"15","78%.":"15","79%.":"15","80%.":"15","81%.":"15","82%.":"15","83%.":"15","84%.":"15","85%.":"15","86%.":"15","87%.":"15","88%.":"15","89%.":"15","90%.":"15","91%.":"15","92%.":"15","93%.":"15","94%.":"15","95%.":"15","96%.":"15","97%.":"15","98%.":"15","99%.":"15","100%.":"15","110%.":"15","120%.":"15","130%.":"15","Hover set to H1.":"15","Hover set to H2.":"15","Hover set to H3.":"15","Hover set to H4.":"15","Hover set to H5.":"15","Hover set to H6.":"15","Hover set to H7.":"15","Hover set to H8.":"15","Click set to C1.":"15","Click set to C2.":"15","Click set to C3.":"15","Click set to C4.":"15","Click set to C5.":"15","Click set to C6.":"15","Click set to C7.":"15","Click set to C8.":"15","Pitch set to -4.":"15","Pitch set to -3.":"15","Pitch set to -2.":"15","Pitch set to -1.":"15","Pitch set to 0.":"15","Pitch set to 1.":"15","Pitch set to 2.":"15","Pitch set to 3.":"15","Pitch set to 4.":"15","Pitch set to 5.":"15","Specific objective 1":"15","Specific objective 2":"15","Specific objective 3":"15","Previous knowledge":"15","Topic":"15","Resources":"15","Evaluation":"15","Lesson content":"15","Introduction · Teacher":"15","Introduction · Learners":"15","Developmental Stage 1 · Teacher":"15","Developmental Stage 1 · Learners":"16","Developmental Stage 2 · Teacher":"16","Developmental Stage 2 · Learners":"16","Developmental Stage 3 · Teacher":"16","Developmental Stage 3 · Learners":"16","Developmental Stage 4 · Teacher":"16","Developmental Stage 4 · Learners":"16","Closure · Teacher":"16","Closure · Learners":"16","Conclusion · Teacher":"16","Conclusion · Learners":"16","Lesson 1 slides":"16","Lesson 1 slides · earlier edition":"16","Lesson 2 slides":"16","Lesson 3 slides with Mystery Box activity":"16","Lesson 3 teaching slides":"16","Lesson 4 slides with True or False activity":"16","Lesson 4 teaching slides":"16","Lesson 1 student handout":"16","Lesson 2 student handout":"16","Lesson 3 student handout":"16","Spin the Scam tickets":"16","Spin the Scam classroom cards":"16","Spin the Scam answer key":"16","Mystery Box cards and teacher key":"16","True or False cards and teacher key":"16","Lesson 4 review sheet":"16","Kit display":"16","Making Roll and Decide":"16","Making Spin the Scam":"16","Making Mystery Box":"16","Making True or False":"16","CyberTown":"16","Spin the Wheel":"16","Hallway Dash":"16","Credit Detective":"16","Knock Knock":"16","Roll and Decide":"16","Spin the Scam":"16","Mystery Box":"16","True or False":"16","Privacy":"16","Online safety":"16","Accurate information":"16","A safe online space":"16","Lesson duration":"16","Individual Study Report":"16","Practicum II":"16","Introduction":"16","Literature Review":"16","Design of Project":"16","Reflective Analysis of Lessons":"16","Conclusion":"16","Statement of the Problem":"16","Curriculum area and subtopics":"16","1.2 Purpose and Justification of the Study":"16","1.3 Objectives of the Study":"16","Assumptions":"16","Limitations":"17","2.1 Description of the Target Group":"17","Physical Development":"17","Social Development":"17","Cognitive Development":"17","Guided Discussion, Examples and Questioning":"17","Small Group Work and Hands-on Materials":"17","Digital Games and Scenario-Based Practice":"17","ClassQuest and Student Participation":"17","3.1 Overview of the Plan of Approach":"17","3.2 Identification of Learners, Teachers and School Environment":"17","Printed and Physical Materials":"17","Mystery Bag":"17","PowerPoint Slides and Handouts":"17","Digital Games and ClassQuest":"17","CyberTown and Hallway Dash":"17","Credit Detective and Knock Knock":"17","Time Taken to Construct the Materials":"17","4.1 Reflective Teaching":"17","Lesson 1 · Introducing digital citizenship through familiar routines":"17","Lesson 1 · Moving from illustrated cards to CyberTown":"17","Lesson 1 · What the supervision feedback showed":"17","Lesson 1 · Closure and the change I made for Lesson 2":"17","Lesson 2 · Revisiting safe behaviour and introducing online dangers":"17","Lesson 2 · Spin the Scam and Hallway Dash":"17","Lesson 2 · Managing turns and checking the reasoning":"17","Lesson 2 · Taking the approach into Lesson 3":"17","Lesson 3 · Moving from online safety to respectful use of work":"17","Lesson 3 · Decisions in the Mystery Bag":"17","Lesson 3 · Credit Detective and the use of evidence":"17","Lesson 3 · Closing the lesson and preparing for the next one":"17","Lesson 4 · Bringing together rights and responsibilities":"17","Lesson 4 · True or False and individual explanations":"17","Lesson 4 · Knock Knock, shared-screen participation and account protection":"17","Lesson 4 · Concluding check and what I would develop further":"17","Conclusion of the study":"17","Lesson 1 · Digital citizenship":"17","Lesson 2 · Online dangers":"17","Lesson 3 · Giving credit":"17","Lesson 4 · Rights and responsibilities":"17","Oral Follow-up at Skeldon High School":"18","5.1 Recommendations":"18","5.2 Benefits of the Study":"18","5.3 Proposed Use of Experience and Possible Areas for Development":"18","Construction timeline":"18","Why Kelvin added Miscellaneous":"18","Kelvin’s display":"18","Chapter 1":"18","Chapter 2":"18","Chapter 3":"18","Chapter 4":"18","Chapter 5":"18","Specific objectives":"18","Kelvin’s reflection":"18","Total time":"18","The video shows how it was done.":"18","I couldn’t verify the reason for that choice.":"18","The four lessons":"18","Activities":"18","Lesson plan":"18","Assessment":"18","The purpose of the study":"18","What Kelvin learned":"18","Lesson objectives":"18","Teaching materials":"18","Learning materials":"18","Summary":"18","Results":"18","Games":"18","Site settings":"18","Digital Literacy":"18","Lesson 1 plan":"18","Lesson 2 plan":"18","Lesson 3 plan":"18","Lesson 4 plan":"18","Teaching strategies":"18","Main findings":"18","I’m doing well, thanks for asking! How’s your day going?":"62a","I’m a robot, so I don’t feel emotions the way you do. I can still listen and respond.":"62a","I’m glad to hear that!":"62a","I’m sorry it’s been a rough day. Would you like to tell me about it?":"62a","You’re hearing KelloBot’s voice. I can read my replies aloud, and you can adjust my volume in Settings.":"62a","Thank you! I’m glad you stopped by.":"62a","I’m here keeping you company while you explore Kelvin’s portfolio.":"62a","Hi, I’m KelloBot. It’s good to see you here.":"62a","I don’t have personal favourites. Did you want to know about one of Kelvin’s games or lessons?":"62a","I’m KelloBot, Kelvin’s robot guide. I know the four lessons and the materials he brought to the exhibition.":"62a","That’s Chandradat Narine’s table for his spreadsheet lessons. The yellow folders on the sunflower cloth hold lesson plans, handouts and activities for four lessons.":"62b","Chandradat laid out three folders for each of his four lessons. The labels tell you which one holds the lesson plan, the handout or the activity.":"62b","That cardboard box raises Chandradat’s projector above the table. The white device on top is the projector.":"62b","This is Chandradat’s projector. It sits on the cardboard box on his sunflower table and faces the spreadsheet display.":"62b","That’s the closed silver laptop on Chandradat’s table. The mouse is beside it.":"62b","That’s a small tray of coloured materials beside Chandradat’s projector. The yellow lesson folders are next to it.":"62b","That’s the mouse beside the closed silver laptop on Chandradat’s table.":"62b","Those are two small speakers on Chandradat’s table, beside his laptop and projector.":"62b","Those cables run between the equipment on Chandradat’s table and over the edge towards the wall.":"62b","These are Chandradat Narine’s teaching materials. His introduction to spreadsheets covers their uses, advantages and disadvantages.":"62b","That’s the projection for Chandradat’s spreadsheet display. Kelvin’s classroom montage plays farther along the wall, above his own lesson materials.":"62b","This wall fan is beside the louvres behind Chandradat’s spreadsheet display.":"62b","Chandradat Narine set up this display. His topic was spreadsheets. Kelvin’s display covers digital citizenship and online safety.":"62b","There are lesson folders, a tray of coloured materials, a laptop, a mouse and two small speakers. The projector rests on the cardboard box.":"62b","This is Kelvin’s projector desk. The laptop and projector showed a ten-minute montage of his four lessons on the wall above the display.":"62c","That’s the projector Kelvin used to show his classroom montage. The monitor beside this desk was for playing games.":"62c","This laptop is part of Kelvin’s projection setup. The projector beside it showed his classroom montage.":"62c","This table holds the monitor and controller for Kelvin’s Kit Arcade. Visitors could sit here and try six games and activities.":"62c","That’s the closed laptop beside the controller on the Kit Arcade table.":"62c","That’s the controller for Kit Arcade. You can take a seat and choose a game on the monitor.":"62c","Those are the connections for the equipment around Kelvin’s projection desk and game monitor.":"62c","Those are classroom chairs near the chalkboard and windows. The chair facing the game monitor is where you can sit to play.":"62c","This chair faces the Kit Arcade monitor. From here you can choose one of the six games and activities.":"62c","That’s the classroom chalkboard beside the entrance. A noticeboard shares the same frame.":"62c","That’s the classroom entrance beside the chalkboard. It opens onto the corridor.":"62c","Those are frosted louvre windows. They let in daylight behind Chandradat’s display and the classroom chairs.":"62c","Those openings high on the wall let air move through the classroom.":"62c","Those are the classroom ceiling lights. The room also gets daylight through the louvres.":"62c","Kelvin arranged his materials on these mats along two adjoining walls. Each section corresponds to one of his four lessons.":"62d","That’s the phone on Kelvin’s display mat. The small label beside it identifies it.":"62d","That’s the speaker on Kelvin’s display mat, beside the coloured containers.":"62d","That’s the small remote control beside the picture board on Kelvin’s mat.":"62d","That’s the orange box Kelvin used for the Mystery Bag activity. Pupils drew a card and decided what to do before using someone else’s work.":"62d","These are the four containers for Spin the Scam. The wheel chooses a colour, and the pupil draws a message from the matching container.":"62d","These dice belong to Roll and Decide. Add the two numbers to find the matching picture on the board.":"62d","These blue cards are for True or False. Each one carries a statement about the rights and responsibilities of digital citizens.":"62d","That’s me, KelloBot! I’m here to guide you around the classroom.":"62d","I can’t tell which object you mean. Tap it in the room while this chat is open, or tell me what it looks like.":"62d","Which table do you mean? There’s a sunflower table, a wooden projector desk and a table with a game monitor.":"62d","Kelvin Sooknanan set up the materials along two adjoining walls for his four digital citizenship lessons with Grade Seven A.":"62d","You’re in the Individual Study Kit Display at Cyril Potter College of Education. Tap an object in the room to ask me about it.":"62d","A message claims you won a phone. What do you notice about the wording?":"68a","Click now creates pressure. The sender wants you to act before you have time to check.":"68a","Do not follow the link. Check who sent the message and ask a trusted adult.":"68a","A friend offers to help with an account. What are they asking you to share?":"68a","Your password lets someone else act as you. Even a good friend does not need it.":"68a","Keep the password private and ask a trusted adult for help.":"68a","Imagine using a classmate’s drawing on your poster. What would you write below it?":"68a","Joel made the drawing. Naming him gives him credit for his work.":"68a","Ask Joel first. Then name the artist and say where the drawing came from.":"68a","A friend agreed to have a picture taken. Does that mean you can post it?":"68b","Taking and posting are two different decisions. Permission for one does not cover both.":"68b","Ask your friend before sharing the picture and respect the answer.":"68b","A pupil receives hurtful messages. Which words show that this is repeated?":"68b","Every day tells us it keeps happening. This is a warning sign of cyberbullying.":"68b","Save evidence, report or block the sender and tell a trusted adult.":"68b","Is it safe to tell a friend your password?":"68b","A message says “You won! Click now.” Which words make you suspicious?":"68b","Can you use a classmate’s drawing in a poster without asking?":"68b","I can post a photo of my friend without asking. True or false?":"68b","There’s the picture again. The laptop and the wall are back in sync.":"68c","That cable again? I know exactly where it goes this time.":"68c","The laptop is still playing. Look at the loose video plug beside it.":"68c","Kit Arcade is back. I saved you a seat.":"68c","I was just getting to the good part!":"68c","That turns off the arcade. The projector has its own laptop.":"68c","You’ve moved my chair. I’ll take the long way round.":"68c","Thanks. I’ve got room to pass again.":"68c","There’s the corridor.":"68c","The door’s shut. We can still leave using the close button.":"68c","My chalk portrait! I’ll have to sign the board again.":"68c","A clean board. Your turn to teach.":"68c","I can read the cards again.":"68c","Hang on, I was reading that page!":"68d","There go the lights. The projector is much easier to see now.":"68d","Good thing we still have daylight through the louvres.":"68d","Listen to the rain against the glass.":"68d","The rain has stopped.":"68d","Those fans are working overtime.":"68d","It’s quiet with the fans off.":"68d","That breeze feels better.":"68d","It’s getting late. Have you caught me after hours yet?":"68d","Morning again. Let’s get the kit ready.":"68d","Would you like to lead a short lesson with 22 pupils?":"68e","The fans are switched off.":"68e","One tablet chair is pulled into the aisle. I have to walk around it.":"68e","The movable chair is tucked back in.":"68e","The arcade monitor is switched off. Its power is independent of the projector.":"68e","The laptop still has a picture, but its video lead is unplugged at the projector. I can reconnect it for you.":"68e","The lights are off. Shall I switch them back on?":"68e"};
const roomNotes={"feeling":["","I’m doing well, thanks for asking! How’s your day going?"],"robot":["","I’m a robot, so I don’t feel emotions the way you do. I can still listen and respond."],"good":["","I’m glad to hear that!"],"bad":["","I’m sorry it’s been a rough day. Would you like to tell me about it?"],"voice":["","You’re hearing KelloBot’s voice. I can read my replies aloud, and you can adjust my volume in Settings."],"nice":["","Thank you! I’m glad you stopped by."],"doing":["","I’m here keeping you company while you explore Kelvin’s portfolio."],"hello":["","Hi, I’m KelloBot. It’s good to see you here."],"favourite":["","I don’t have personal favourites. Did you want to know about one of Kelvin’s games or lessons?"],"who":["","I’m KelloBot, Kelvin’s robot guide. I know the four lessons and the materials he brought to the exhibition."],"sun":["Chandradat’s table","That’s Chandradat Narine’s table for his spreadsheet lessons. The yellow folders on the sunflower cloth hold lesson plans, handouts and activities for four lessons."],"sunFiles":["Lesson folders","Chandradat laid out three folders for each of his four lessons. The labels tell you which one holds the lesson plan, the handout or the activity."],"sunStand":["Projector stand","That cardboard box raises Chandradat’s projector above the table. The white device on top is the projector."],"sunProjector":["Chandradat’s projector","This is Chandradat’s projector. It sits on the cardboard box on his sunflower table and faces the spreadsheet display."],"sunLaptop":["Silver laptop","That’s the closed silver laptop on Chandradat’s table. The mouse is beside it."],"sunTray":["Materials tray","That’s a small tray of coloured materials beside Chandradat’s projector. The yellow lesson folders are next to it."],"sunMouse":["Mouse","That’s the mouse beside the closed silver laptop on Chandradat’s table."],"sunSpeakers":["Speakers","Those are two small speakers on Chandradat’s table, beside his laptop and projector."],"sunWires":["Projector cables","Those cables run between the equipment on Chandradat’s table and over the edge towards the wall."],"sunBoard":["Spreadsheet display","These are Chandradat Narine’s teaching materials. His introduction to spreadsheets covers their uses, advantages and disadvantages."],"sunImage":["Spreadsheet projection","That’s the projection for Chandradat’s spreadsheet display. Kelvin’s classroom montage plays farther along the wall, above his own lesson materials."],"sunFan":["Window fan","This wall fan is beside the louvres behind Chandradat’s spreadsheet display."],"sunOwner":["Chandradat’s display","Chandradat Narine set up this display. His topic was spreadsheets. Kelvin’s display covers digital citizenship and online safety."],"sunItems":["What’s on the table","There are lesson folders, a tray of coloured materials, a laptop, a mouse and two small speakers. The projector rests on the cardboard box."],"desk":["Kelvin’s projector desk","This is Kelvin’s projector desk. The laptop and projector showed a ten-minute montage of his four lessons on the wall above the display."],"projector":["Kelvin’s projector","That’s the projector Kelvin used to show his classroom montage. The monitor beside this desk was for playing games."],"deskLaptop":["Kelvin’s laptop","This laptop is part of Kelvin’s projection setup. The projector beside it showed his classroom montage."],"arcadeTable":["Kit Arcade table","This table holds the monitor and controller for Kelvin’s Kit Arcade. Visitors could sit here and try six games and activities."],"arcadeLaptop":["Arcade laptop","That’s the closed laptop beside the controller on the Kit Arcade table."],"pad":["Game controller","That’s the controller for Kit Arcade. You can take a seat and choose a game on the monitor."],"leads":["Equipment cables","Those are the connections for the equipment around Kelvin’s projection desk and game monitor."],"chair":["Classroom seating","Those are classroom chairs near the chalkboard and windows. The chair facing the game monitor is where you can sit to play."],"arcadeChair":["Arcade seat","This chair faces the Kit Arcade monitor. From here you can choose one of the six games and activities."],"chalk":["Chalkboard","That’s the classroom chalkboard beside the entrance. A noticeboard shares the same frame."],"door":["Classroom entrance","That’s the classroom entrance beside the chalkboard. It opens onto the corridor."],"window":["Louvre windows","Those are frosted louvre windows. They let in daylight behind Chandradat’s display and the classroom chairs."],"vents":["Ventilation blocks","Those openings high on the wall let air move through the classroom."],"lights":["Ceiling lights","Those are the classroom ceiling lights. The room also gets daylight through the louvres."],"mat":["Kelvin’s display mat","Kelvin arranged his materials on these mats along two adjoining walls. Each section corresponds to one of his four lessons."],"phone":["Phone","That’s the phone on Kelvin’s display mat. The small label beside it identifies it."],"speaker":["Speaker","That’s the speaker on Kelvin’s display mat, beside the coloured containers."],"remote":["Remote control","That’s the small remote control beside the picture board on Kelvin’s mat."],"mysteryBox":["Orange Mystery Bag","That’s the orange box Kelvin used for the Mystery Bag activity. Pupils drew a card and decided what to do before using someone else’s work."],"boxes":["Ticket containers","These are the four containers for Spin the Scam. The wheel chooses a colour, and the pupil draws a message from the matching container."],"dice":["Roll and Decide","These dice belong to Roll and Decide. Add the two numbers to find the matching picture on the board."],"truth":["True or False","These blue cards are for True or False. Each one carries a statement about the rights and responsibilities of digital citizens."],"friend":["KelloBot","That’s me, KelloBot! I’m here to guide you around the classroom."],"unclear":["In the classroom","I can’t tell which object you mean. Tap it in the room while this chat is open, or tell me what it looks like."],"tables":["Display tables","Which table do you mean? There’s a sunflower table, a wooden projector desk and a table with a game monitor."],"kelvin":["Kelvin’s display","Kelvin Sooknanan set up the materials along two adjoining walls for his four digital citizenship lessons with Grade Seven A."],"room":["In the classroom","You’re in the Individual Study Kit Display at Cyril Potter College of Education. Tap an object in the room to ask me about it."]};
// Address KelloBot directly before spelling correction or document retrieval.
// Keep the whole utterance anchored so a question about a student feeling safe
// still reaches the lessons, even when the message starts with a greeting.
// Shared answers for the visitor chat and the exhibition chat.
// Keep navigation and specific objectives in their existing handlers.
function portfolioAnswer69(raw){
 const t=norm(raw).replace(/\bc p c e\b/g,'cpce').replace(/\b(?:leson|lessson|lessn|lesn)\b/g,'lesson');
 if(!t||/^(?:please )?(?:go |take me|show me|open |launch |visit |play |start |watch |jump |navigate |read |bring |tell me a joke|quiz )/.test(t)||/\b(?:objectives?|evaluation|difficulties|limitation|challenges|marks|grade 7b|scores?|results?|cost|won|exact date|which year)\b/.test(t))return;
 const result=(title,text,ref,n=0,media='')=>({title,text,ref,n,media});
 if(/^(?:what (?:is|does|s)|whats|what do you mean by|what do the letters) (?:the )?cpce(?: stand for| refer to| mean)?$/.test(t)||/^(?:meaning of|define) cpce$/.test(t))
  return result('CPCE','CPCE stands for Cyril Potter College of Education. It’s where Kelvin presented his teaching materials at the Individual Study Kit Display.','miscellaneous');
 if(/\b(?:who is|who was|whos|name|tell me about)\b.*\b(?:other (?:teacher|candidate)|chandradat(?: narine)?|chandradath|narine)\b/.test(t)&&!/\b(table|desk|screen|projector|poster|laptop|equipment|monitor)\b/.test(t))
  return result('Chandradat Narine',roomNotes.sunOwner[1],'miscellaneous');
 if(/(?:how (?:many|much) (?:times|lessons|sessions|classes|periods)|number of lessons)\b/.test(t)&&/\b(?:kelvin (?:teach|taught|deliver\w*|conduct\w*|give|gave)|taught|study|deliver\w*|lessons were there)\b/.test(t)&&!/\b(?:how many times did (?:the )?(?:pupils|students)|play|present|visit|replay|student participation|attend|each|per week|every|school year)\b/.test(t)&&!/(?:teach|taught) (?:lesson |the same lesson)/.test(t))
  return result('Four Digital Literacy lessons','Kelvin taught four lessons, each lasting 70 minutes. The four lessons are in Chapter 3.','purpose');
 if(/^(?:who (?:did kelvin teach|were the (?:students|pupils|participants|learners)|was in (?:the )?study|took part|participated|was (?:the )?target group)|(?:which|what) (?:students|pupils|learners|class|grade|age group) (?:were|was|did|took|participated)|how (?:old were (?:the )?(?:children|students|pupils|learners)|many (?:children|pupils|students|learners|participants) (?:were (?:there|in)|did kelvin teach|took part|participated|are in|was in))|(?:what|who) (?:is|was|were) (?:the )?target (?:group|class|population))\b/.test(t)&&!/\b(?:passed|absent|failed|game|lesson [1-4]|simulation|simulated|practise|practice|present on|girls?|boys?|names?|individual scores?)\b/.test(t))
  return result('Grade 7A','Kelvin worked with 22 students in Grade 7A at Skeldon High School. They were 11 to 12 years old, with different levels of reading ability.','target-group');
 if(/^(?:what was the purpose|what is the purpose|whats the purpose|purpose|what was the aim|what is the aim|what was the reason) (?:of|for) (?:the |this |his |kelvins )?(?:study|research|individual study)$/.test(t)||/^(?:why did kelvin (?:carry out|conduct|do|choose) (?:the|this|his) study|what (?:is|was) (?:the|this|his) study about)$/.test(t))
  return result('Purpose of the study','Kelvin designed and used interactive materials in four Digital Literacy lessons to find out how well they helped Grade 7A understand digital citizenship and online safety. He wanted students to recognise a risk, choose a safe action and explain their reasoning.','purpose');
 if(/\b(?:miscellaneous|exhibition|individual study kit display|display at (?:the )?cpce)\b/.test(t)&&!/\b(?:montage|movie|film|3d|projector|desk|monitor|objectives|game|cables?|screens?)\b/.test(t)){
  if(/(?:why|purpose|require|compulsory|optional|guideline|include|mandatory)/.test(t))
   return result('Individual Study Kit Display','Cyril Potter College of Education held the Individual Study Kit Display. Each teacher candidate had to set up and present the materials used across all four lessons. Kelvin chose to add the photographs to Miscellaneous so visitors could see how the printed activities and digital games fitted together. The portfolio guidelines didn’t require that section.','miscellaneous');
  if(/^(?:where (?:can i|do i|to) (?:find|see|locate|access)|which (?:section|page)|how (?:can|do) i (?:find|see|access|reach))/.test(t))
   return result('Miscellaneous','Open Miscellaneous to see Kelvin’s Individual Study Kit Display. The photographs come first. Below them you can enter the 3D exhibition or watch the film.','miscellaneous');
  if(/^(?:where (?:was|did|is)|at which college|what college)/.test(t))return result('Individual Study Kit Display','The Individual Study Kit Display took place at Cyril Potter College of Education (CPCE).','miscellaneous');
  if(/^(?:what (?:is|was|happened at)|whats|tell me about|describe|explain) (?:the |his |this |that |kelvins )?(?:individual study kit display|exhibition|miscellaneous(?: section)?)$/.test(t))
   return result('Individual Study Kit Display','At Cyril Potter College of Education, Kelvin presented the teaching materials he used in four Grade 7A Digital Literacy lessons. The photographs in Miscellaneous show how the activities, handouts, objectives and equipment fitted together.','miscellaneous');
 }
 if(/^(?:what (?:is|was)|whats|how (?:does|did)|tell me about|why (?:use|did kelvin use)) (?:the )?(?:digital |colour |color )?(?:wheel|spinner|spin the wheel)(?: work| for| used for| in lesson 2)?$/.test(t))
  return result('Colour wheel','In Lesson 2, the colour wheel selected one of four matching containers in Spin the Scam. A pupil drew a message from that container and decided how to respond. Hallway Dash was the digital game for that lesson.','making-spin',2,'colour-wheel');
 const lm=t.match(/\blesson (one|two|three|four|[1-4])\b/);
 if(lm&&/\b(?:games?|activities)\b/.test(t)&&/^(?:what|which|name|list|tell me)\b/.test(t)&&!/\b(?:how|why|made|developed|created|benefits?|change|improved|example|question|answer|card|play|audio|accessibility|non readers?|difficult|assessment|evaluat\w*)\b/.test(t)){
  const n=Number(lm[1])||['','one','two','three','four'].indexOf(lm[1]);
  const pairs=[null,['Roll and Decide','CyberTown','Pupils identified safe and unsafe actions and gave advice to characters in the town.','cybertown'],['Spin the Scam','Hallway Dash','A colour wheel selected the container for each printed message. In the digital game, pupils investigated suspicious messages.','hallway-dash'],['Mystery Bag','Credit Detective','Pupils considered permission and used clues to identify the creator and choose a suitable credit line.','credit-detective'],['True or False','Knock Knock','Pupils judged statements about digital rights and decided how to respond to visitors at a door.','knock-knock-game']][n];
  return result('Lesson '+n+' activities','The digital game was '+pairs[1]+'. Kelvin paired it with '+pairs[0]+'. '+pairs[2],'lesson-'+n,n,pairs[3]);
 }
}


function personalReply(raw){
 const q=raw.toLowerCase().normalize('NFKC').replace(/[’']/g,'').replace(/[^a-z0-9 ]/g,' ')
  .replace(/\b(?:u|ya|yew)\b/g,'you').replace(/\b(?:r|ar)\b/g,'are').replace(/\b(?:ur|yr)\b/g,'your')
  .replace(/\b(?:hw|howw+|hou)\b/g,'how').replace(/\b(?:fel|fee+l+|feal)\b/g,'feel')
  .replace(/\b(?:feelin|fealing|feell?ingg+|feeling+)\b/g,'feeling')
  .replace(/\b(?:kell?o ?bot|kb|please)\b/g,' ').replace(/\s+/g,' ').trim()
  .replace(/^(?:hi|hello|hey|yo|hiya|good (?:morning|evening|afternoon)) (?:there )?(?=how|who|do |are |what|hows)/,'')
  .replace(/ (?:today|right now|now|at the moment|lately|this morning|this evening|my friend|buddy|bro|man)$/,'');
 if(/^(?:how (?:do |are |did |would )?you (?:feel|feeling|doing|doin)|how (?:are|were) you|how (?:have you|you) been|how(?:s| is| was) (?:your day|it going|life)(?: going| so far)?|howre you(?: feeling| doing)?|whats up|sup|howdy|you (?:okay|ok|good))$/.test(q))return 'feeling';
 if(/^(?:(?:can|do) you (?:actually |really )?(?:feel(?: anything| emotions| things)?|have (?:any |real )?(?:feelings|emotions))|are you (?:happy|sad|tired|angry|excited|alive|lonely|bored|real|human|a real person)|what (?:are you feeling|do you feel))$/.test(q))return 'robot';
 if(/^(?:what (?:are you|you) doing|what are you up to|how do you spend your day)$/.test(q))return 'doing';
 if(/^(?:what(?:s| is) your (?:name|role)|who are you|what are you|tell me about yourself|are you (?:a )?(?:bot|robot|ai))$/.test(q))return 'who';
 if(/^(?:(?:who|what)(?:s| is) (?:your|the) voice(?: actor)?|what voice do you use|whose voice(?: is (?:it|this|that))?|who (?:voices you|is speaking|is talking)|tell me about your voice|your voice)$/.test(q))return 'voice';
 if(/^(?:im |i am |ive been |i m |i feel |doing |pretty )?(?:good|fine|great|well|okay|ok|happy|doing well|doing good|doing great|not bad)(?: thanks| thank you)?$/.test(q))return 'good';
 if(/^(?:im |i am |i m |i feel |im feeling |feeling )?(?:not (?:so )?(?:good|great|well|fine|okay|ok)|sad|bad|upset|tired|unhappy|lonely|having a bad day)$/.test(q))return 'bad';
 if(/^(?:(?:you(?:re| are) (?:so |really )?(?:nice|cool|cute|helpful|funny|great|awesome|the best))|i like you|i love you|i like your voice)$/.test(q))return 'nice';
 if(/^(?:whats|what is) your favou?rite(?: game| subject| colou?r| food| lesson| part)?$/.test(q))return 'favourite';
 if(/^(?:hi|hello|hey|yo|hiya|good (?:morning|evening|afternoon))(?: there)?$/.test(q))return 'hello';
 return ''
}

const bankLoads={},recentSpeech=new Map(),building=new Map();
const speechKey=s=>s.trim().replace(/^\s*([•“"]\s*|\d+\.\s+)/,'').replace(/[”"]$/,'').replace(/\.$/,'').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
const spokenKeys=new Map(Object.keys(bankMap).map(s=>[speechKey(s),s]));
const recorded=s=>Object.prototype.hasOwnProperty.call(bankMap,s)?s:spokenKeys.get(speechKey(s));
// Allow exact combinations, e.g. a new volume and an independently chosen theme.
// Never substitute a similar answer or omit text when a phrase has no recording.
function composeSpeech(s){
 const known=recorded(s);if(known)return [known];
 const percent=s.match(/^((?:Hover|Click|Music|Site volume|KelloBot volume|Effects|Reading text) at) (\d{1,3}%)\.?$/);
 if(percent){
  const lead=recorded(percent[1]),number=recorded(percent[2]);
  if(lead&&number)return [lead,number]
 }
 if(s.includes(' · ')){
  const pieces=s.split(' · ').map(composeSpeech);
  if(pieces.every(Boolean))return pieces.flat()
 }
 return null
}
let soundCtx=null,latestReply=null;
function chatOutput(){
 if(!soundCtx||soundCtx.state==='closed')soundCtx=siteSound.output()||new (window.AudioContext||window.webkitAudioContext)({latencyHint:'playback'});
 if(soundCtx.state!=='running')soundCtx.resume().catch(()=>{});
 return soundCtx
}
function loadBank(n){
 return bankLoads[n]??=new Promise((resolve,reject)=>{
  const f=document.createElement('script');
  f.src='assets/companion/bank'+n+'.js?v='+(String(n).startsWith('68')?68:String(n).startsWith('62')?62:Number(n)<5?39:43);
  f.onload=()=>{f.remove();resolve()};f.onerror=()=>{delete bankLoads[n];f.remove();reject(Error('Missing voice bank'))};
  document.head.append(f)
 })
}
function partsToRead(text){
 const lines=[];
 for(const item of text.trim().split(/\n+/)){
  let s=item.trim();if(!s||!/[a-z0-9]/i.test(s))continue;
  const prepared=composeSpeech(s);if(prepared){lines.push(...prepared);continue}
  for(let phrase of s.split(/(?<!^\d\.)(?<=[.?!])\s+(?=[A-Z0-9])/)){
   if(/^(?:Mr|Ms|Mrs|Dr)\.$/.test(phrase)){lines.push(phrase);continue}
   if(lines.length&&/\b(?:Mr|Ms|Mrs|Dr)\.$/.test(lines.at(-1)))phrase=lines.pop()+' '+phrase;
   const ready=composeSpeech(phrase);if(ready){lines.push(...ready);continue}
   if(!lines.length&&phrase.length>79){
    const pause=phrase.slice(0,74).search(/[,;:] (?=[a-zA-Z])/);
    if(pause>=Math.max(28,phrase.length*.37)&&phrase.length-pause>=18){
     lines.push(phrase.slice(0,pause+1));phrase=phrase.slice(pause+2).trim()
    }
   }
   while(phrase.length>148){
    let i=Math.max(phrase.lastIndexOf(', ',147),phrase.lastIndexOf(' · ',147));
    if(i<59)i=phrase.lastIndexOf(' ',142);
    if(i<1)i=140;lines.push(phrase.slice(0,i+1).trim());phrase=phrase.slice(i+1).trim()
   }
   if(phrase)lines.push(phrase)
  }
 }
 return lines.map(s=>recorded(s)||s)
}
const speakerIcon=svg('M11 4 5 9H2v6h3l6 5z M15 9q3 3 0 6m3-9q6 6 0 12');
function labelVoice(item,state=''){
 const {btn,row}=item;
 const label=state==='loading'?'Preparing KelloBot’s voice…':state==='talk'?'Stop reading':state==='error'?'Voice unavailable · Retry':state==='mute'?'Site audio is muted':'Read this reply aloud';
 btn.title=label;btn.setAttribute('aria-label',label);
 btn.innerHTML=state==='talk'?svg('M6 6h12v12H6z'):state==='error'?svg('M12 5v9m0 4v1'):speakerIcon;
 btn.classList.toggle('kb-busy',state==='loading');
 row.classList.toggle('kb-narrated',state==='talk');
 if(state==='error'||state==='mute'||state==='loading'){
  item.tip.textContent=label;item.tip.hidden=false
 }else item.tip.hidden=true
}
function shutVoice(job){
 if(!job?.chatVoice)return;
 for(const src of job.nodes){src.onended=null;try{src.stop()}catch{}src.disconnect()}
 job.nodes.clear();labelVoice(job.item);
 job.gain.disconnect()
}
function liveMouth(){
 const job=speaking;
 if(!job?.chatVoice)return 0;
 const now=job.ctx.currentTime;
 for(const track of job.tracks){
  if(now>=track.at&&now<track.end)return track.lips[Math.floor((now-track.at)*25)]||0
 }
 return 0
}
function lips(a,rate){
 const hop=Math.floor(rate/25),out=[];
 for(let i=0;i<a.length;i+=hop){
  let sum=0;
  for(let j=i;j<Math.min(i+hop,a.length);j++)sum+=a[j]*a[j];
  out.push(Math.min(.93,Math.sqrt(sum/hop)*5.2))
 }
 return out
}
field.addEventListener('input',()=>{
 if(!pref.voice||!pref.volume||globalMute()||panel.hidden||field.value.length<5||navigator.connection?.saveData)return;
 try{if(sessionStorage.getItem('kb-used-liam')==='1')inference.ready('runtime').catch(()=>{})}catch{}
});
async function synthesize(s){
 try{sessionStorage.setItem('kb-used-liam','1')}catch{}
 try{return await inference.say(s)}
 catch(e){
  if(s.length<12||!String(e).includes('phrase too long'))throw e;
  const split=s.lastIndexOf(' ',Math.ceil(s.length/2));
  const i=split>2?split:Math.ceil(s.length/2);
  const a=await synthesize(s.slice(0,i)),b=await synthesize(s.slice(i).trim());
  const samples=new Float32Array(a.length+b.length);samples.set(a);samples.set(b,a.length);return samples
 }
}
// Share pending decoding and synthesis, including an immediate stop and replay.
function voiceAudio(s,ctx){
 if(recentSpeech.has(s))return Promise.resolve(recentSpeech.get(s));
 if(!building.has(s))building.set(s,makeSpeech(s,ctx).finally(()=>building.delete(s)));
 return building.get(s)
}
async function makeSpeech(s,ctx){
 if(recentSpeech.has(s))return recentSpeech.get(s);
 let buf=null;
 const slot=Object.prototype.hasOwnProperty.call(bankMap,s)?bankMap[s]:null;
 if(slot!=null){
  try{
   await loadBank(slot);
   const packed=window.KBbank[s],bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(packed):Uint8Array.from(atob(packed),c=>c.charCodeAt(0));
   buf=await ctx.decodeAudioData(bytes.buffer)
  }catch{}
 }
 if(!buf){
  const key=Object.keys(data).find(key=>script(key)===s);
  if(key&&location.protocol!=='file:'){
   try{
    const res=await fetch(audioURL(key));if(res.ok)buf=await ctx.decodeAudioData(await res.arrayBuffer())
   }catch{}
  }
 }
 if(!buf&&slot==null&&s.length<=950){
  const parts=partsToRead(s);
  if(parts.length>1&&parts.length<=12&&parts.every(x=>x!==s&&Object.prototype.hasOwnProperty.call(bankMap,x))){
   const segments=await Promise.all(parts.map(x=>voiceAudio(x,ctx).then(o=>o.buf)));
   if(segments.every(a=>a.sampleRate===ctx.sampleRate)){
    const samples=segments.map((b,i)=>{
     const a=b.getChannelData(0),edge=Math.round(.038*b.sampleRate);let first=0,last=a.length;
     while(first<a.length&&Math.abs(a[first])<.0016)first++;
     while(last>first&&Math.abs(a[last-1])<.0016)last--;
     return a.subarray(i?Math.max(0,first-edge):0,i===segments.length-1?a.length:Math.min(a.length,last+edge))
    });
    const gaps=parts.map((x,i)=>i===parts.length-1?0:Math.round(ctx.sampleRate*(/[.!?]$/.test(x)?.126:.012)));
    buf=ctx.createBuffer(1,samples.reduce((n,a,i)=>n+a.length+gaps[i],0),ctx.sampleRate);
    let at=0;samples.forEach((a,i)=>{buf.copyToChannel(a,0,at);at+=a.length+gaps[i]})
   }
  }
 }
 if(!buf){
  const audio=await synthesize(s);
  buf=ctx.createBuffer(1,audio.length,24000);buf.copyToChannel(audio,0)
 }
 const result={buf,lips:lips(buf.getChannelData(0),buf.sampleRate)};
 recentSpeech.set(s,result);
 if(recentSpeech.size>36)recentSpeech.delete(recentSpeech.keys().next().value);
 return result
}
async function readReply(item,automatic=false){
 if(!item||panel.hidden||tour||player.open||media()||automatic&&!pref.voice)return;
 if(speaking?.item===item){hush();return}
 hush();
 if(globalMute()||!pref.volume){if(!automatic)labelVoice(item,'mute');return}
 const clip=Object.keys(data).find(k=>script(k)===item.text);
 if(clip&&!item.failedClip){
  playClip(clip,'replay');
  if(speaking){speaking.item=item;labelVoice(item,'talk')}
  return
 }
 const token=playToken;
 try{
  const ctx=chatOutput(),gain=ctx.createGain();
  gain.gain.value=Math.min(1,pref.volume/100*Number(el('site-level').value)/80);
  gain.connect(ctx.destination);
  const job=speaking={chatVoice:true,mode:'reply',token,ctx,gain,item,tracks:new Set(),nodes:new Set()};
  const valid=()=>speaking===job&&token===playToken&&!panel.hidden;
  const lines=partsToRead(item.text);
  labelVoice(item,'loading');
  const pending=new Map();
  function prepare(i){
   if(i>=lines.length||pending.has(i)||!valid())return;
   pending.set(i,voiceAudio(lines[i],ctx).catch(error=>({error})))
  }
  // Decode the next recordings during playback. Start the model only when an
  // actual line is missing, in parallel with recordings that come before it.
  const generated=s=>!recentSpeech.has(s)&&!recorded(s)&&!Object.keys(data).some(k=>script(k)===s);
  const newLines=lines.map((s,i)=>generated(s)?i:-1).filter(i=>i>=0);
  const generatedBefore=new Map(newLines.map((n,i)=>[n,i]));
  if(newLines.length>1)inference.pair();
  if(newLines.length)prepare(newLines[0]);
  if(newLines.length>1)prepare(newLines[1]);
  let until=0;
  for(let i=0;i<lines.length&&valid();i++){
   prepare(i);
   for(let j=i+1;j<Math.min(i+5,lines.length);j++){
    if(generated(lines[j]))break;
    prepare(j)
   }
   const part=await pending.get(i);pending.delete(i);
   if(!valid())return;
   if(part.error)throw part.error;
   if(globalMute()||!pref.volume){hush();return}
   if(ctx.state!=='running')await ctx.resume();
   if(!valid())return;
   const src=ctx.createBufferSource();src.buffer=part.buf;src.connect(gain);
   const at=Math.max(ctx.currentTime+.018,until);
   until=at+part.buf.duration;
   const track={at,end:until,lips:part.lips};
   src.onended=()=>{
    job.nodes.delete(src);job.tracks.delete(track);src.disconnect();
    if(!valid())return;
    if(!job.nodes.size&&i===lines.length-1){hush();return}
    if(!job.nodes.size){window.kelloSpeaking=false;siteSound.refresh();labelVoice(item,'loading')}
    job.wake?.()
   };
   job.nodes.add(src);job.tracks.add(track);
   if(!window.kelloSpeaking){window.kelloSpeaking=true;siteSound.refresh();labelVoice(item,'talk')}
   // A shared audio clock avoids a timer gap between adjacent sentences.
   src.start(at);
   if(i+1<lines.length)prepare(i+1);
   if(generatedBefore.has(i)){
    const following=newLines[generatedBefore.get(i)+2];
    if(following!=null)prepare(following)
   }
   if(job.nodes.size>=4&&i+1<lines.length)await new Promise(resolve=>{job.wake=resolve})
  }
  if(!lines.length&&valid())hush()
 }catch(e){
  if(token!==playToken)return;
  hush();labelVoice(item,'error');console.warn('KelloBot speech',e.message)
 }
}
function offerVoice(row,text,choices){
 const btn=document.createElement('button'),tip=document.createElement('small');
 btn.type='button';btn.className='kb-replay';tip.className='kb-voice-status';
 const item={btn,tip,row,text:text.trim()+(choices.length?'\n'+choices.map(c=>c[0]).join('\n'):'')};
 latestReply=item;btn.onclick=()=>readReply(item);
 row.firstElementChild.append(btn);row.append(tip);labelVoice(item);
 if(pref.voice&&!panel.hidden&&!globalMute()&&pref.volume){
  readReply(item,true)
 }
}

// Recorded KelloBot cues shared by chat, lesson cards and the guided visits.
const narrator=new Audio(), phrase=get('line'), caption=get('caption'), journey=get('journey');
const data={"hello":[1.57,[0,"Hi, I’m KelloBot."]],"school":[4.949,[0,"Kelvin planned and taught the lessons at Skeldon High School"],[2.75,"under the supervision of Mr. Mahendra Algu."]],"why":[7.991,[0,"Kelvin designed and used interactive teaching materials to help students recognise risks,"],[5.13,"choose safe responses and explain their decisions."]],"course":[6.446,[0,"Kelvin used Module 2 of the CCSLC Digital Literacy syllabus"],[4.1,"to plan four lessons around these decisions."]],"plan":[8.225,[0,"Kelvin planned four 70-minute lessons."],[2.68,"Each moved from an illustrated example to a hands-on activity, a digital game and oral questions."]],"duration":[2.515,[0,"Kelvin planned four 70-minute lessons."]],"change":[6.933,[0,"Kelvin gave the class time to think, selected individual students"],[3.76,"and asked them to explain the detail that led to their answer."]],"hall":[7.771,[0,"Kelvin gave students individual turns in Hallway Dash."],[3.21,"Naming a specific warning sign helped the student connect the message to a safe action."]],"class":[6.54,[0,"The study involved 22 students in Grade 7A, aged 11 to 12."],[4.8,"The class had mixed abilities."]],"support":[7.65,[0,"Some students needed support reading instructions and scenarios,"],[3.33,"so they could listen to spoken prompts, look at the pictures and give oral responses."]],"access":[6.04,[0,"Illustrations, oral questions and spoken game prompts helped students who needed reading support take part."]],"equipment":[10.08,[0,"The computer and shared display let the class follow the same scenario."],[3.96,"Printed materials, read-aloud prompts and spoken game dialogue gave students additional ways to participate."]],"group":[6.79,[0,"Each activity gave students a decision to discuss,"],[3.13,"followed by individual questions that made their reasoning easier to hear."]],"limits":[9.99,[0,"Students who missed lessons had limited time to practise when they returned."],[4.06,"The study covered one class, and some team answers provided limited information about individual understanding."]],"together":[5.19,[0,"In Roll and Decide, students could classify a familiar situation, but several answered together."]],"voices":[10.42,[0,"Students corrected false statements or explained true ones."],[3.58,"Knock Knock’s spoken dialogue helped students who needed reading support follow the visitor’s request and consider a safe reply."]],"results":[9.27,[0,"Students explained safe choices, identified warning signs in messages,"],[4.29,"considered permission and credit, and connected digital rights with actions that protect them."]],"recall":[4.99,[0,"Students recalled key terms and explained how they would respond to familiar situations."]],"follow":[10.598,[0,"Students recalled key terms and explained how they would respond to familiar situations."],[5.16,"Listening to their explanations gave students who needed reading support a way to show what they remembered."]],"time":[7.1,[0,"Several sets were prepared during the same weeks."],[2.82,"These are the spans between the earliest and latest dated working files for each set."]],"objectives":[15.48,[0,"Explain digital citizenship and why it matters in everyday life."],[3.8,"Recognise common online dangers and respond safely."],[7.31,"Act responsibly online, including giving proper credit to others’ work."],[11.37,"Explain digital rights and responsibilities and protect personal information."]],"construction":[6.168,[0,"Choose a lesson to read its plan, play the games, watch how the materials were made or open the slides and handouts."]],"recommendations":[18.36,[0,"Give individuals time to think and answer in their own words alongside team activities."],[4.55,"Use short scenarios, illustrations and spoken prompts, including brief recaps for students who miss a lesson."],[10.74,"Give the rest of the class a question to consider while one student plays."],[14.37,"Ask each learner to explain a choice in a new situation at the end of the lesson."]],"plan-1":[6.72,[0,"Students sort safe and unsafe choices in Roll and Decide, then explain how they would help a character in CyberTown."]],"plan-2":[5.904,[0,"Students identify cyberbullying, phishing and scams, then practise a safe response in Hallway Dash."]],"plan-3":[6.528,[0,"Students examine work from the Mystery Box and use clues in Credit Detective to identify and credit its creator."]],"plan-4":[5.784,[0,"Students correct false statements about digital rights and decide how to respond to visitors in Knock Knock."]],"aim":[3.42,[0,"The aim was to get students talking about online choices."]],"roll":[6.86,[0,"A roll points to a picture."],[1.939,"The team looks for clues, decides whether the behaviour is safe or unsafe, and gives a reason."]],"board":[8.33,[0,"The original artwork puts twelve short situations into a numbered grid."],[4.235,"The pictures cover passwords, messages, photos and personal information."]],"safe":[6.29,[0,"A person asks for a password, and the learner refuses."],[3.295,"That is a safe choice because the password stays private."]],"tracker":[6.77,[0,"After the team discusses the picture, Kelvin uses the participation tracker to randomly select a student to answer."]],"make":[6.36,[0,"A numbered picture board and two cardboard dice give students a way to practise the language of digital citizenship."]],"wheel":[6.255,[0,"The wheel tells students which container to open."],[3.395,"The card gives them a decision to make."]],"scam":[10.77,[0,"One student would spin the wheel, draw a card from the matching container, and read it aloud."],[5.55,"Then the team would decide what kind of message it was and say how they would respond."]],"tickets":[8.34,[0,"Kelvin wrote sixteen scenarios, four for each category in his answer key."],[4.83,"Each one was short enough for a student to read aloud."]],"box":[2.46,[0,"Kelvin prepared nine illustrated cards."]],"draw":[5.59,[0,"Students draw a card, listen to the situation, and have about twenty seconds to discuss one of four actions."]],"detective":[6.18,[0,"The detective cases ask students to explain how they know who made the work, what happened, and how they would credit it."]],"reason":[4.82,[0,"Kelvin could use the follow-up discussion to hear the reasoning behind the team’s choice."]],"giving":[4.68,[0,"Start by finding the creator, check what permission you have, and say where the work came from."]],"rights":[15.76,[0,"The lesson pairs four rights with four responsibilities."],[3.004,"Privacy goes with protecting personal information."],[5.879,"Online safety means keeping accounts and passwords secure."],[9.154,"Accurate information means checking a claim before sharing it."],[12.428,"A safe online space means reporting harm to a trusted adult."]],"classquest":[4.78,[0,"The class tracker helps Kelvin select the student and record the participation points."]],"pass":[4.37,[0,"The student can explain that a password stays private even when they trust the person asking."]],"cards":[4.418,[0,"Kelvin prepared twelve illustrated statements, arranged four to a print page."]],"stake":[9.889,[0,"With a card, a student identifies at least one statement correctly and fixes it if it is false."],[5.65,"In the game, the target is at least three protective replies out of four visitors."]],"tourPurpose":[14.718,[0,"Hi, I’m KelloBot."],[1.79,"Kelvin designed four lessons to help Grade 7A understand digital citizenship and stay safe online."],[8.0095,"He wanted to find out how well his interactive materials"],[10.9535,"helped students recognise online risks and explain their choices."]],"tourClass":[12.06525,[0,"Kelvin taught these lessons at Skeldon High School under the supervision of Mr. Mahendra Algu."],[5.196,"His students already used devices to chat, play games and find pictures."],[9.3442,"But how would they know when a message was dangerous?"]],"tourChoice":[7.06533,[0,"Imagine a message that claims to be from your bank asking for your PIN."],[3.9253,"In Hallway Dash, a student has to decide what to do next."]],"tourEvidence":[10.82075,[0,"Kelvin listened for the reason behind each choice."],[2.9571,"Could the student point to a warning sign and explain why the PIN should stay private?"],[7.2487,"That was one way he checked what the materials helped students understand."]],"tourExhibit":[12.45404,[0,"These photographs take us to Cyril Potter College of Education"],[3.516,"for the Individual Study Kit Display."],[5.8471,"Each teacher candidate had to bring the materials they used across all four lessons,"],[10.0511,"set them up and present them at the exhibition."]],"tourTable":[9.80446,[0,"Here’s how Kelvin arranged his display."],[2.6184,"The objectives for each lesson are on the wall."],[5.4348,"On the mat below, look for the picture board, the coloured boxes and the activity cards."]],"tourScreen":[9.37392,[0,"Beside the printed materials, Kelvin set up the digital games."],[3.5043,"Look at the screen on the right."],[5.3905,"That’s Credit Detective, the game students used to work out who deserved credit."]],"tourPersonal":[11.96958,[0,"The portfolio guidelines didn’t ask for photographs of the exhibition."],[3.9513,"Kelvin chose to include them here"],[5.6013,"so you could see how the materials from all four lessons came together in one display."],[10.3427,"Thanks for joining me."]]};
const original=/^(?:plan-[1-4]|lesson-[0-4]|objectives|construction|recommendations|(?:roll|scam|mystery|true-false)-\d+(?:-explain)?)$/;
const audioURL=key=>'assets/kellobot/'+(original.test(key)?'':'guide/')+key+'.mp3';
const script=k=>data[k]?.slice(1).map(c=>c[1]).join(' ')||'';
const replyCue=document.createElement('div');
replyCue.id='kb-dialogue';replyCue.hidden=true;replyCue.setAttribute('aria-hidden','true');
panel.querySelector('.kb-top').after(replyCue);
let speaking=null,playToken=0,manual=null,lastLine='',lastChatKey='',bubbleText='',bubbleWidth=0;
const globalMute=()=>el('site-level').value==='0'||el('sound-mute').getAttribute('aria-pressed')==='true';
const playingVideo=new Set();
document.addEventListener('play',e=>{if(e.target.tagName==='VIDEO')playingVideo.add(e.target)},true);
for(const type of ['pause','ended','emptied'])document.addEventListener(type,e=>playingVideo.delete(e.target),true);
let openedRecording=null;
document.addEventListener('toggle',e=>{if(e.target.matches?.('.external-recording')&&e.target.open)openedRecording=e.target},true);
function media(){
 for(const v of playingVideo)if(!v.paused&&!v.ended&&activePage.contains(v))return true;
 return !!openedRecording?.open&&activePage.contains(openedRecording)
}
document.addEventListener('ks-sound-change',()=>{
 narrator.volume=clamp(pref.volume/100*Number(el('site-level').value)/80);
 if(speaking?.chatVoice){
  if(globalMute()||!pref.volume)hush();
  else if(speaking.gain?.gain)speaking.gain.gain.value=narrator.volume
 }else if(speaking||tour)muteState();
 if(tour)syncButtons()
});
function voiceControls(){
 syncChapterVolume();
 const b=get('speak');
 b.setAttribute('aria-pressed',String(pref.voice));b.title=pref.voice?'Mute chat narration':'Read chat replies aloud';b.setAttribute('aria-label',b.title);
 get('voice-note').textContent='KelloBot’s voice can read chat replies aloud. New replies may take a moment to prepare. The tour has its own mute control.';
 narrator.volume=clamp(pref.volume/100*Number(el('site-level').value)/80);
 if(typeof tour!=='undefined'&&tour)syncButtons()
}
function hush(){
 speaking?.wake?.();if(speaking?.item&&!speaking.chatVoice)labelVoice(speaking.item);
 shutVoice(speaking);
 replyCue.hidden=true;replyCue.textContent='';
 ++playToken;narrator.onended=narrator.onerror=null;narrator.pause();speaking=null;
 if(window.kelloSpeaking){window.kelloSpeaking=false;siteSound.refresh()}
 if(!manual&&!tour)hideLine()
}
function hideLine(){phrase.hidden=true;lastLine=''}
function line(text,active=true){
 if(!text||!panel.hidden||walker.hidden&&!(tour||manual)){hideLine();return}
 if(lastLine!==text||phrase.hidden){
  lastLine=text;caption.textContent=text;phrase.hidden=false;
  if(!still())caption.animate([{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:180,easing:'ease-out'})
 }
 phrase.classList.toggle('kb-voiced',active)
}
function muteState(){
 narrator.muted=globalMute()||!!tour?.mute;
 const audible=!!(speaking||tour?.film&&!tour.audioFailed)&&!narrator.paused&&!narrator.muted&&pref.volume>0;
 if(window.kelloSpeaking!==audible){window.kelloSpeaking=audible;siteSound.refresh()}
}
function playClip(key,mode='chat',onFinish=null){
 hush();
 if(!data[key]||mode==='chat'&&(!pref.voice||globalMute()||!pref.volume||media()||player.open))return;
 if(kelActive)silenceKello();
 const token=playToken;
 const job=speaking={key,mode,start:sec(),len:data[key][0],failed:false,token,done:onFinish};
 narrator.src=audioURL(key);narrator.volume=clamp(pref.volume/100*Number(el('site-level').value)/80);
 const fail=()=>{
  if(token!==playToken||job.failed)return;
  job.failed=true;job.start=(tour?.paused?tour.stopped:sec())-Math.min(narrator.currentTime||0,job.len);narrator.pause();
  if(mode==='tour'){get('audio-state').textContent='Captions only';tour.audioFailed=true}
  else if(job.item){job.item.failedClip=true;hush();readReply(job.item)}else hush()
 };
 narrator.onended=()=>{if(token===playToken&&!job.failed){hush();onFinish?.()}};
 narrator.onerror=fail;
 narrator.muted=globalMute()||!!tour?.mute;
 narrator.play().then(()=>{if(token===playToken)muteState()}).catch(e=>{if(!tour?.paused&&e.name!=='AbortError')fail()});
}

function currentCue(info,t){
 let result=info[1]?.[1]||'';
 for(const [at,s] of info.slice(1)){if(at>t)break;result=s}
 return result
}
function timeAudio(now){
 if(speaking?.chatVoice){
  if(globalMute()||!pref.volume){hush();return}
  const volume=Math.min(1,pref.volume/100*Number(el('site-level').value)/80);
  if(speaking.gain.gain.value!==volume)speaking.gain.gain.value=volume;
  return
 }
 const job=speaking;
 if(job){
  muteState();
  if(tour?.paused)return;
  if(!job.failed){
   if(job.lastPosition!==narrator.currentTime){job.lastPosition=narrator.currentTime;job.lastAdvance=now}
   // Some decoders reach the end of an MP3 without an ended event.
   const toEnd=narrator.duration-narrator.currentTime;
   if(narrator.ended||narrator.currentTime>0&&(toEnd<=.025||toEnd<.15&&now-job.lastAdvance>.22||job.mode==='tour'&&narrator.currentTime>=job.len-.03&&now-job.lastAdvance>.2)){
    hush();job.done?.();return
   }
   if(now-job.lastAdvance>5){narrator.onerror?.();if(!speaking)return}
  }
  const elapsed=job.failed?now-job.start:narrator.currentTime;
  if(job.failed&&elapsed>=job.len){hush();job.done?.();return}
  if(job.mode==='tour'){
   line(currentCue(data[job.key],elapsed),!narrator.muted&&!job.failed);
   tourProgress(clamp(elapsed/job.len))
  }else if(!panel.hidden&&!narrator.muted&&!job.failed){
   const text=currentCue(data[job.key],elapsed);
   if(replyCue.textContent!==text){
    const tail=log.scrollHeight-log.clientHeight-log.scrollTop;
    replyCue.textContent=text;replyCue.hidden=job.key==='hello'||panel.offsetHeight<422||!text||log.lastElementChild?.firstElementChild?.textContent.includes(text);
    if(tail<8)log.scrollTop=log.scrollHeight
   }
  }
 }else if(manual){
  if(!kelActive||kelReader.ended){manual=null;hideLine();return}
  const {track,cues}=manual;
  if(track===kelActive)line(currentCue(cues,kelReader.currentTime),!kelReader.paused)
 }
}
const spokenOverviews={"problem":"Students in Grade 7A were familiar with messaging, gaming and finding pictures online. They needed help explaining how to act safely and responsibly and how their rights come with responsibilities. I used Module 2 of the CCSLC Digital Literacy syllabus to plan four lessons around these decisions.","purpose":"I designed and used interactive teaching materials to help students recognise risks, choose safe responses and explain their decisions. Illustrations, oral questions and spoken game prompts helped students who needed reading support take part.","objectives":"Explain digital citizenship and why it matters in everyday life. Recognise common online dangers and respond safely. Act responsibly online, including giving proper credit to others’ work. Explain digital rights and responsibilities and protect personal information.","limitations":"I expected that familiar examples, short instructions and time to discuss would help students follow the activities. Students who missed lessons had limited time to practise when they returned. The study covered one class, and some team answers provided limited information about individual understanding.","target-group":"The study involved 22 students in Grade 7A, aged 11 to 12. The class had mixed abilities. Some students needed support reading instructions and scenarios, so they could listen to spoken prompts, look at the pictures and give oral responses.","teaching-approaches":"Guided examples and questioning. I used short, illustrated situations and asked students to explain a choice before moving on (Mayer, 2009; Rosenshine, 2012). Small-group and hands-on activities. Each activity gave students a decision to discuss, followed by individual questions that made their reasoning easier to hear (Education Endowment Foundation, 2021). Scenario-based games. A situation, a choice and feedback gave the class a way to put a digital safety principle into practice (Clark et al., 2016). ClassQuest and participation. The tracker helped organise turns. I used students’ explanations as evidence of understanding (Jaramillo-Mediavilla et al., 2024).","plan-of-approach":"I planned four 70-minute lessons. Each moved from an illustrated example to a hands-on activity, a digital game and oral questions. At the end of a lesson, I asked students to explain an action, a clue or a reason.","classroom-setup":"I planned and taught the lessons at Skeldon High School under the supervision of Mr. Mahendra Algu. The computer and shared display let the class follow the same scenario. Printed materials, read-aloud prompts and spoken game dialogue gave students additional ways to participate.","construction":"Choose a lesson to read its plan, play the games, watch how the materials were made or open the slides and handouts.","construction-timeline":"Several sets were prepared during the same weeks. These are the spans between the earliest and latest dated working files for each set.","reflective-teaching":"I considered what students showed they understood during the lesson and what I could improve afterward. I drew on the lesson materials, classroom excerpts and my lecturer’s feedback (Schön, 1983; Brookfield, 2017).","supervisor-feedback":"Mr. Mahendra Algu pointed out that I directed too many questions to teams. In the later lessons, I gave the class time to think, selected individual students and asked them to explain the detail that led to their answer.","lesson-reflections":"Lesson 1. Hear each learner’s reasoning. In Roll and Decide, students could classify a familiar situation, but several answered together. Individual follow-up questions would help me hear why a particular student believed a choice was safe. Lesson 2. Find a warning sign in the message. I gave students individual turns in Hallway Dash. Naming a specific warning sign helped the student connect the message to a safe action. Lesson 3. Use a clue to support the verdict. After a Credit Detective case, I asked an individual to explain which clue supported the verdict. In a future lesson I would give one student the job of finding a clue and another the job of explaining it. Lesson 4. Explain the right being protected. Students corrected false statements or explained true ones. Knock Knock’s spoken dialogue helped students who needed reading support follow the visitor’s request and consider a safe reply.","lesson-evaluations":"Students explained safe choices, identified warning signs in messages, considered permission and credit, and connected digital rights with actions that protect them. Individual explanations gave me evidence of how students applied the ideas.","oral-followup":"After the scheduled practicum lessons, I revisited the topics with the same class. Students recalled key terms and explained how they would respond to familiar situations. Listening to their explanations gave students who needed reading support a way to show what they remembered.","recommendations":"Give individuals time to think and answer in their own words alongside team activities. Use short scenarios, illustrations and spoken prompts, including brief recaps for students who miss a lesson. Give the rest of the class a question to consider while one student plays. Ask each learner to explain a choice in a new situation at the end of the lesson.","benefits":"Building the games helped me start with the decision I wanted students to make. I used PowerPoint examples, printed materials and questions to give students practice explaining their reasons in different ways.","next-development":"I plan to continue using the materials and develop versions students can practise with on phones and tablets at home. A private teacher view could show completed activities and common areas of difficulty so I can plan a follow-up lesson."};
function manualCues(id){
 if(data[id]&&original.test(id))return data[id];
 if(id.startsWith('lesson-')&&id.length===8)return [9,[0,lessonSpeech[+id.slice(-1)]]];
 const text=el(id);if(!text)return [1,[0,'']];
 let parts=(spokenOverviews[id]||all('p,li',text).map(n=>n.textContent.trim()).join(' ')).split(/(?<=[.!?])\s+(?=[A-Z])/).filter(Boolean);
 const stamps={'problem':[0,5.02,10.92],'target-group':[0,4.79,6.58],'purpose':[0,7.78],'limitations':[0,6.47,10.46],
 'plan-of-approach':[0,2.36,8.11],'classroom-setup':[0,4.77,8.7],'supervisor-feedback':[0,4.73],'lesson-evaluations':[0,9.32],
 'recommendations':[0,4.56,10.71,14.31],'oral-followup':[0,4.83,9.98],'benefits':[0,3.91],'next-development':[0,6.28],
 'lesson-reflections':[0,2.47,7.7,12.82,15.62,18.8,23.21,26.14,31.31,36.8,39.54,43.06]};
 if(id==='lesson-reflections')parts=parts.flatMap((x,i,a)=>i%4===0?[x+' '+a[i+1]]:i%4===1?[]:[x]);
 if(id==='construction-timeline')return [15.4,[0,parts[0]],[2.83,parts[1]],[7.1,'Lesson 1 · 39 days   /   Lesson 2 · 40 days'],[10.52,'Lesson 3 · 38 days   /   Lesson 4 · 35 days   /   ClassQuest · 34 days']];
 if(stamps[id]?.length===parts.length)return [kelReader.duration,...parts.map((q,i)=>[stamps[id][i],q])];
 const phrases=parts.flatMap(t=>t.match(/.{1,132}(?:\s+|$)/g)||[t]);
 const len=phrases.join('').length||1,total=kelReader.duration||len/14;
 let acc=0;
 return [total,...phrases.map(q=>{const pos=acc;acc+=q.length;return [total*pos/len,q.trim()]})]
}
kelReader.addEventListener('playing',()=>{
 if(!kelActive||manual?.track===kelActive)return;
 if(tour)endTour();
 closeChat(false);hush();manual={onRight:x>=viewportW*.5,start:sec(),track:kelActive,cues:manualCues(kelActive.dataset.narration)};
 const subject=el(kelActive.dataset.narration)||kelActive.closest('.topic,.plan-view,.resource-lesson')||kelActive;
 present(subject,manual)
});
kelReader.addEventListener('timeupdate',()=>{
 if(kelActive&&kelReader.currentTime>0&&kelReader.duration-kelReader.currentTime<.025)silenceKello()
});
kelReader.addEventListener('pause',()=>{if(kelReader.paused){manual=null;if(!tour)hideLine()}});
document.addEventListener('play',e=>{if(e.target.tagName==='VIDEO'){endTour();hush()}},true);
window.addEventListener('pagehide',()=>{endTour();hush()});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){if(tour&&!tour.paused)pauseTour(true);else if(!tour)hush()}
});
// 20 audio samples per second, taken from the same local KelloBot recordings.
// Interpolate between frames so the jaw also relaxes in pauses.
const envelopes={"scam-9-explain":"000136effedeeeb55deda66deceeec65ceedc9aadedda46cdc7368642000002becefeefec96ab55ddc86be937bbb9bb84100000","plan-2":"0002cfded7dfdcedd8beec939eeddcadcccbb812cc8cdbac834cec875200000018ee98ee74c97a823dda4ba45bddca439ca6dfeccc9aa8545420000","scam-8-explain":"0002dea9eeeddeeeb54cec7cc7beeb54898763000035dfd9bd97cd78eed96be937cccacda73000000","rollsum-1":"002cffed79ed858beeeefeb9cb8439d667dccca864410000","true-false-10-explain":"00258efec9d939edddcb78eedbc9a728d9accdeeb6bddcc75aec8520000019dab55cec9774100000","roll-6-explain":"00019efd9214cac97efe9adc64bffed98cbbab6beedda7aefedda42dfc9986420000","scam-5":"016effc56efe99da66dddb63bbdca8851002ceaceec67dec748b988a87530000","classroom-setup":"02de96aefeecbdb6ce9adeea4adaa623aeeaddbbed9439ca969ddcb75c7ccdecdc9abee85cdddeebeb7dfe976410000000004c9ed7bedfecdd98cefc9a635bccbed5957dfeb632dfeddbb924dedb58deeedb975300000000019ecacde86dfffdba61000001aefdedeffd725eeb64bc533de88ddbdeddbeecb9aba71002bfe832adcc8bb9dd96cedbeedc92497c75ca375586300000","true-false-2-explain":"0002dffe8326efb57deb9dc825c958b8400000002bfffeceb79efdcccdeecdccdb732bc9765200000","roll-11-explain":"019eee93aefeb646efc54badd76dd96ddacb67ddb59cb6bdcca42beb987531000","true-false-5":"01ad9efeea7cdaadb77dffd89ecb93139bbeea33b966bd975410000","scam-1":"004dffebdeddced9539dca523dfd527edca686448db876420000","roll-ask":"018eecedefe768eea49edc945aefeedc73aeb8630000000","mystery-4":"015dffe7dc55de814cdfd74ca32dfdcddb78eedba86313b74bdca9ceecbefdbcb933db8bca75300000","roll-7":"004dfc54dddc7247deedb7deeebaefebbbb5257deddbdec88977754200000","rollsum-8":"0028eec8bee932aea679dda965dd756ddacc9743200000","scam-13-explain":"0002cfd846bffdc7102cec92016ddceeedc73dfeca87510000002dffdeeaded85b79eeda6988db87ceedd96bea5acb9dd95a9754200000","scam-12-explain":"00014cffeeedefe727eddeec68876102cfeaec77eedda42deddedb8deda9dec749a434ceddd997542000000015deea6bea46ccc9ca74100000","plan-3":"00014deeeacdbbdfecdddcee732beedeea34cdabeca523100000002cfffd7445ddccacdb56dca6967d928ba65befcadeba83dedc9bb66efdbb8535beddb86520000","mystery-9":"016dffefed94dedcdb436eeddb79eedda7aeeed813bcdda5741100000","plan-of-approach":"02aeb6cffeb712deed824dddd8cefd97cd836543000000002ceb77cfffc85cffb39edd73becddcbabeda7a958dcaceddadedde923bebc99851002cd9eeaceebbeddc9ad95dfeeb45dd72585430000000000002cbcdeeeeeded77ca8eeaefb4004ddda34dd8644beeeedeea77aa982299465dfffe83aeedbddb764310000","roll-1":"0003dfffddfe8444dfe98efd957ccb99beeed74deb865100000","true-false-2":"01aeecdcefb6ceeb8b87cffefdb57ded848ccabb8edcacea422ac865420000","scam-15-explain":"00017eeb447efeda301aeda6136bfe9acda44cdddcbdc8aaccdec736bec852000000005dee96bea48cdcbdd93139c96420000","scam-16":"016efc58eeeddb52aeeeced86deeeddeeda49989764100000005decd75dc77cdbaa53bc59b54976530000","scam-4-explain":"0002bffcedceddccb857deceed9c827ce94100000017effeaad86beedba822bddbca6ab55ddc86bea37ccc9dda35bdcbcab975420000","mystery-1":"0002bfd98eeeeb68bbd7cb678dfffedccdd77cec845cdd93388761000015cfecefebcec8269bdc976420000","scam-10-explain":"000246effeedeffeb43dedeeecbec95bb86630000002bfea59b53dedcedbc95cedb67dd73abda9db73110000","roll-1-explain":"0002aeeda315daee8befc57dda53bc77cc78ca8eeeddc732deb765300000","scam-9":"018efffea6cfffdcba635dedb65dfea43ceb88beca8641100000","roll-intro":"016dfffebaeec64aeea631000000001aeebdcbeed9203bcadedeebbb738c853016eecd84dedbcdddea7dea67ceedddddb77cc8ba46ada89417ddb648cccca42ac842000000","mystery-intro":"004de8c677dfffe96bddeeea34ceccedb7433100000015b88efebcab85aed98cb8aca8dedbab79ddcdd9cccbab963110000","true-false-12":"018efebeea5aed99b99eeddb9abbbba8dccc8339cb713bddca66dec8652000000","limitations":"02dfe8645da39dbee529efeddedeba9dec9677620147eebbc844dd678cbb68b949deca7ab735cc951019ecee9422bebc9329efeddcdeed614deba754200000000000014dfdc95beedda23aed75aa946dabefddcd945cddb7856eea37a74adedbc859ed95320000000002aa3cfdb6beaedcceca66deca72001ad8cec934cec8bed95ada43cdefeddc9beeddddcca8ddddc979969aee83aeeecddabdcccba52acb966420000","true-false-1":"02bd79ea66ceeffddeddc8dedd83bec8320002dfed869eb44ba4ceddc967cca862100000","roll-3":"0003deefd94cdcada66ee937eddeea49a9745bdddeecc832bc9754200000","mystery-7":"02ce75deb78efced9399da5ca4aeedbeedccb63aeeca87630000049efeedcdbceeb7cdbbb97432010000","true-false-3-explain":"0036efdaced7333dec69ddded833cc95bec8ac98cc97bdc9641000002cebefdddddd9dcded84785cedb862554310000","true-false-ask":"01aedcee9767dfeedcaca53ddc97510000000","mystery-8-explain":"01aee8335deeeb7bdc88efeffeddb8a8aa7bedcca886520000","scam-6":"016efcaeec753ded945beb57efddd85bdccbba887530000","mystery-3-explain":"003dfe958efeffedbb9bd85ccbc76bedb9acba7565420000","scam-10":"0002aeec43dfedba739edeb7ccaeda58ca5adcb9439bcc975420000","scam-ask":"018efe63aefcebeddddc94cea7ccb78934aeeddb9cd94adc835ad964200000","scam-7-explain":"0016ed9ceeedeefc57dd74bdddb7420000019efffeee85bd95cfdb67dd73abca9ca74100000","lesson-evaluations":"00014dedc7b8644cedc939dc625aeeb567541000002cfdcedc7beedcbceddc949dcbb86bddec79a7aba710005dc5cdea5aeeeb7aca9b97cedb9410000002de9dfee83aca8bebadedceec623bc56ee967bcb75c74a85dd51176420000000002bfffdebaeee8547eeeedb79bba669edcbdb58edccca83987cec723dedc6955dedbbddca8cc964200000","reflective-teaching":"02aec7ed74dfecdd412aecca67cedbdeb8dedb52aec98eeedddd948ba9dedebbeb6ced958efd89ed75977530000000017eebefffdedee93adc75cdcba962135deb55dddb644dea338dffedcec667cdb53adda9a63000000000158effeccefec7cefdddeeec74bda751000002be943cedb75beaefecad83ccba6485320000","rollsum-5":"0003dfee729ee98aceeeeddbadc944ca46bb7aedb8763100000","plan-4":"00014deeeb55aeefd5322dfea315dd79b99ceea79ebbdecbedb61000000019eed77eeecceebdcc644cddc9cbecbbccb79deddec64ab963010000","roll-7-explain":"0002dffc413aefe844dd433ceefea59b9742bcecda35bedb6abedccedb79769eb33beddcdedba875420000","scam-8":"0002aeea44ceed943deecbedcba844dfc7dd8cfe85bdaaaaec5786420000","rollsum-2":"0026deb69ee969bedeefecacb8539d757c949ca765410000","true-false-3":"02aed9eeffb423beeed97bbbab8be96bec83adb6bedcca42ceca986520000","rollsum-9":"0003bfea7efc412dc746aeca64ad758ddeedb8676410000","scam-1-explain":"0002bffdeecedddcbb9efeec7cb56dec9743100000015dfdbeeec86bb853bfe948a43cedcdcabb55ddc86ae937bbb9bb85110000","teaching-approaches":"015dfeeddedbbbeda5aca67ca6be9348986441000001aefeed84567effa218edd83aecc839a7aedeea799997bbced8102becc73ada6334bdddb67cedb734b8aeeffebdcccb8651000001aefeddb55bd8deebacdeec964310000015dffeacca7ddcca5beadedb9b958da763100000003bfffe98efb45bcadeccaceeb9d923beab764200000000018ec67ed415dbcdaaedb622becca499a62bdacb88aa833ce95200000002dffddcaefc6bedbdc8cd76de93598852bcadfdacedceecacdc84bec8cdb5a96cb74200000002bebcd66deb8ccdedbefecb53cecbcdb869884125dd9beec8ba68dccbaa85310000002bfffffefedadec834cc97652000000002cb5c99effe98dca63bc567dfee8aca4addbbdb628eeac87befd9bddedc697cdda7dcacdc725dda4ab56cb587bb8cba66dfc53742000000000036efd68cc77dffdcca85125dd8efebac84a64287430000015cfe9446ee924ad97da5bb5a8add9775430000002b88ee8aecaed6337eebdddcc933aec965410000002dfedc8329dbdacb644ceeddc88aaa69b858ecdcdc98b9cdcb62adeca865300000004dffdddeddddddedbeeddaca66dfebbb963015ddb5dec9ca69ccb629b96410000","true-false-4":"01ad746effda7ded85aed87a9eedddedcccb8bcacec83487530000","scam-2-explain":"0001aeeceebedddcbbbeeee9ad86aeedc9bc97aeda730000000004dfdbeb9eddddca7339c75beedc65bc66ddc86be927bbb9bb74110000","true-false-11-explain":"0002dffeb4122cebefeefec8adccccc745ddb6bbdddbccbc74a85dc63276310000","roll-9-explain":"019eed83aefeb6104c9dedeeccdbaed734cedb995100018a45cec78bdcdb69ed6ab79734bddcb88643100000","true-false-7":"0002dfeffffed85beea4dedc87a46efebc99dd83224b949eb25ceeb46de94bdccb7bddca766420000","true-false-11":"016effc467eeddeddddbeeeeeb347ddcca7b75bdc97baecb97653000000","rollsum-3":"0015dfc69ee889bedeeeeb9cb8429c658ca47bb965410000","mystery-7-explain":"02cfe9334deeec8aa8730037effb67efedddcb612beeedc97da79dacced756cb66deb5887641000","true-false-8":"016efeeefeeebaeea479417dca43a967efdba425ca5aca32beeeec7addba98654300000","lesson-3":"0037efdda68efffb75deeeed838dc9bbb953118edb65dddbccddbcd934be912a77deedbdb78dc611000000002beec73deecdcb96aeeec78cb57dca6866d82564200000","oral-followup":"018ee76deea44debaeec64aee6497bcbba67bca3000018efdfdbecbdedab66dfb4a9523b99a42bedc97bec84200000000000004deeb68c78efe9534cda45deca983018ee96349dddcbaeecdddada34beeec8994cffeddc84a77cdeeb77532100000000002de99dec8cdfffe744beeeed97a997337eec623debca55dfffeedabefded83954bdc6102cedfeb6aa77efdcea4aedbddddca775300000","scam-16-explain":"0002dfd846cffec71002cc95100002ad7dffedd73cfdccbcc66dedddeeb9eec747b98dceea547dc954200000","true-false-intro":"004cfffeaed79effc8541000003ca8efecdeddcb43dd8cc7a9546befdbda42dfda7239ec7544beeeeda78beeeb73985b9422000000","mystery-2":"02dfffffe9efd934beb58c79da47effeb7aefc63ddabeea520000000015bec65cfeeee932deeedbbca639cb976530000","scam-5-explain":"0002dea8eeeceeee8255dc56dd7cdaccbdec68654100002cfeceb67dedd97dec845998733cedb66dd72abca9ca73000000","mystery-1-explain":"02cfe9335deeeb7aa872159cfffdeeeecc8203ccdb8cfffedb897ca69d9bcec656cb56dea4877520000","mystery-6":"0028effefedddec64bdeea5bed812ba46cdccbba87b83bdcbceddca774100000","roll-2":"02bfffe94bb87deedeefffeccb53cedcca76ddacecdca46deec865300000002dd6defc42978efeedadd93354200000","lesson-2":"00014beefeceeedb64cbdb34cc6c63cefeeffd77cc79c95bdcbbb8aeea7333bdddcdccb546dd95200000000002bfedde844deceeddc83bedcc85ac96dfecdc9ab9645530000","mystery-5":"015dfeefc9eec529c6bedbaeed839d843deddb63bcd85aeeeb8bb7200002ceaeebac88edcd76cc53cc9bcb631000000","rollsum-6":"0015aea753aeebbcdfeeeedbadca64bd75ac959b8442000000","supervisor-feedback":"018ec58ededdeecbedaefc9cec725cdb7bceeb58bdec9ccee829b724bcccc65cea459ba52874adb74320000000000018effdffeedeea58aa9300016edbeeab97ced813addca5a83bd941000003defc43db6bedcdcabc932aeca752000002bd9efb429dc96cea6333bdddddaccb54bba99da7cec87beea8cc9456420000","true-false-5-explain":"0002dffd8239eda6acc78ddedb8beeed9bc85bd9acb656dda75200016ee75ccc77dc729953aa8643000000","true-false-7-explain":"0047dffeda44cffeca5bb5dedca46dc67efecbbeacd83aeeed748eea5cedcbbb95aa64200000000","true-false-10":"02afeaddefebeb76efdca67eecba732cd95beec83bda755420000","scam-15":"02be749eeeedced937dc9dd94bedcbc86cec96102100002affe8439877410000","scam-6-explain":"0003dd9ceedbceeeeaad86beda74200002dfffffcaeed95dfeaed8dea4249dd946db9761004dfe96cfeeb56ca57eeddccdb7a956b852000000","true-false-6":"018ee9cecdfefeaeecbeddb749edb9539dd956ded86bb67db875300000","roll-10-explain":"0002dfec536c78dfd846decabeb4228dbed84ddeb55ca59a64cdeefdbddccacbbeb753100000","lesson-4":"015aeefd4332dfea313dd79ca6abced88dc9ccabddacec73000000000002dfffeea57dedd93229eb4ac8a6ac866beacacc9b94bb677debcddcbc946cc976420000","mystery-2-explain":"004bec658efdea302aeeed86ccccb76ce9a87643b97cefd62bdcccba66bcbba876410000","roll-5-explain":"01aeec63dfec5139ed85adb9da46dfd986200000036aefedddccce83beedcd85adc77bccdc75bca55cb85310000","lesson-reflections":"019ee84dedeeca95102dfc6cc764bedddc88dec78753300000002dfedffeed9bdba47edcb9522bdbb76c966ee9396cedcb68deedcdb58a79deed978777a412ceadea7dea5ba599ed86420000000004dffdfeacec42dfecdde824cea459a966ba9eb38cb8bcba89eed95a74b7acdc72aedb75ccdfea7a67bdc8489417c94200000016dfc6adb54dedb6102dfededbeeccb73beddcdddddb66644410000002aeddfe9414cccc847dddceaadb65cedcca57cb7bfecddb9dda7455300000002cffeddbc844b88d7b68ceedca53abba99ed32a63cec946deeb32beed83aa8449cc822bdb68cd7677431000019ee84dd738dfea6118eeaab458eeb7994a75cea4babec874000000000004dd6bea68eda5a75dc48a54aa8613ce9cee922bcbeddbecabcb65cc86347dedccc97545dfe94975beddbbb9eec852000000000019ee95dd7aeded84ba7cedcacea9addb923cdcbab89eefdb84ceddcdc9459eed9201aefffeaddbda8ceeeabab65339ddda865300000018eea4ce83dffda71002cb745deeeedffc69eca9b6be8277520000000018edeb547efe93bc83aed8316ed78cb8339efea6444ceedb67cfea7542000000000018effd54ceed75348ec6cdbeeddbbca756dd62214decca55dffedecabeecdc74954bca302deecdcdccdaccdc89b65cec84100004dd8ce94cdeec62adb62a956cb86420000","scam-7":"004beffe94dedcceed85aed99ccba98446da43cccb963200000","construction-timeline":"00029eebed63aec634ca6c87deeda9deedc937dedddc943410000000016efedebc845cdedca65a79eed93bedddca48cddedcc712cedcdaabeb5bc76ddba9643a7ad85429841000002beb5ceecddcb75dd7bdedddaa86420000002de9ada45dcb63cecdcbb97630015de9ada47ddc95dfdeeb68b9763000002de8bd93adeec75dedb6cedc99b98741015efb535dd9401aeeda59ddb89754200000","rollsum-10":"0013bffe87efb512cc747adba75ad75ac96cb867641000","lesson-1":"016dffffdabeec549eeb7520018a5dffcbecdcc6bed779dddda46c657cca9329eb74100000002dfeeedc73b825ddccdfecaddca5abed6a63dedca7ac739eecca58c965320000","scam-11-explain":"00014dffeeecefeeb46de820015eeacd9dc9efeec9bdecdeedc948a98868ee95b77dd73abdb8ca74100000","mystery-6-explain":"003dfe958efeffedbb9bd85ccbc76bedb9acba7565420000","scam-11":"002dfeceedddc526ddb74adcb839eedd95bbedca656da5bcb976310000","mystery-ask":"01aee844cfffc8accbade946ceed938ee96dffedca8b73dededbaa976530000","objectives":"02bd844cfeeeaedacdd63cdcaca7ab54aedefed8beeeceda6bd42deaeddeecced9420000000002de9bdceddb526beeeda9eeddeedbcddd9aaa849ddc633cdddc612bec73675300000001aee647d844ddb6badeadfedcb999832ce76deedcbedda5aec5c86cfd94794dedeb67cb611000000002c9558eeeecbebbdedcffd73adc934deb5abeddcbbb723cc7b95de6215dd74cdbba9cddb976420000","true-false-9":"018eceea33dec6cdabddbceeb6bc8ceddcba9996102bec9dcec56dfed538dd946be935bccacc85100000","roll-10":"01ad738efec87c8aec43bcdcaeeda8348edcdecbcc859dda5349875420000","scam-2":"02cebdfdddc94ceddb53dfedba8757db7ced824deddbcb99622200000","true-false-9-explain":"0147dffedb9dd76efedcdeea424ac6badedcdcca434bcb822aca712b9adabb8764300000","rollsum-12":"0016aeb854bfe922aea779ddb966db56cc9aedb985210000","true-false-8-explain":"0003dffe8325dfc6cdcb7cddcb96bb933bcb625ded9972000019844dd98bc95bc834bddcb88654100000","scam-12":"0002dfdec58ec52deddeecbccaeeccaaa8bed9439dd944ddb9ba632110000","scam-3-explain":"0002aefcedbecddcbaeeeec6cb56ddb96320000002cfebdb77efdb8bdbdeea4102cedbdb7bb55ddc86ae936bbb9bb84110000","purpose":"02dfdeebeddddc89efeffe832bdadffe83ba44bb79ddb75bdcbb953abde9422becc948ed7badedca7bed73232000000017dfd73ceb4ac55ceda49cb7117eeb7348dddddecba4aea85321000000000016ddea44cffc8bbbb5100015dfffd55ceb55accb67b944dd7bdbcddb85bee83014de92113decdb65dffeeddabeedec83867cb428d9216da6200000","pick":"000134dfffeceeedcaeddabeffd724c89c42bddddeec67cb79c95aca87761000002dd58eddbceb69b9ab89b82000003bffddcadcc935bca875300000","problem":"0002dfdc7cdbceee9429eda8761002cfe8beeeedeecac8aefc78b9bcb9302cfecdb9bb68eecdc7aa47dacdcb997533000000002cfffdecbed5a7644ceddcbcedb4aed5322bec739dc8acc945bed97a89a71000017eebefcefcdfea235aebcb7b65dd98bcecc76421000000000002dffeea5cefd9dd924beeeaaa429cc822cd93cea227eea428ccaaebacecdddb68ca511addecbb53956deda42aeedcec77bb7abeecbca66849c9742200000","roll-11":"019d73cedea6aeda635cd88edb5149efecdc73adcc9412dedccb99b9efc7bed94356420000","scam-13":"005dd6dfffd87dffdeebdeddd9bec77ceddccbaba44cea4996cda85310000","next-development":"02de87efda96db47eeedbbefdbdedd935deedcb945cddbefdc56cfebbb722adbb9224cc76dea38b54ceceda42aedcbbb86ac65debbc73a99dea53200000000002c96aefeca338ca7bebbcba7104dc88eea6bc745ddcebed614dddbcba539b66aeedd95cfeed9b98d897aa6487300000015efea6ca58dddc629eeddddd728b954420000","scam-14":"0026dd8ee7aeed85beb67eedbda7cffdab8338eeb966530000","roll-8-explain":"02dfeb43dffd92138d9de93dfddedcbcc85cc7dedd85beb5addcb7bdddb8ab76cb9765100000","true-false-4-explain":"0002dffea32beedcbaedaefd64cdcaeb5adcac98a7dd841000000018eceeefffdcddc65baaeeaba96beedbcdb79a739db7642100000","roll-12":"019d83cfeeb63de74dedefffcb7aeeb648bb8addec75bc838edaddabca8531000000","rollsum-11":"0004dffea46efc512cc746adb856db56beddcdeb986651000","roll-5":"02ce932aefeda59efccb52cfdccb9bdc76beda448887520000","benefits":"015dfebeffcbedcb946db38dc63cfea38b6bbb83bebdc9dedceec9314ddda33ceec61100000000002dfeedb3337effe84bedca88ca73665300000017ed8cbdb46eeeedb68c96ceb459aa728baec832becc733bee63b9897433aedddccdedbeec8ab957ccac7b97cdb743200000","mystery-8":"003cfe99efb54bddedc9bc735ceddc9bcb823ddc9875410002bfebdfeaaeea42addddca86420000","roll-4":"02bfffe94ccbbaeec6326c837efcda77955cc657dc8cc934da57a84200000018b64dfedceec649eecaefc524baada82210000","roll-3-explain":"02dfea33dffb5139efecb6bddda5beeeda4aa8bca769529edcccaa977654100000003dfd85ceadbdb9426ca5aedc846ed729bca7ca64100000","plan-1":"00014dfeea34de9212ded94ad9ded83aec736aeec69ca8bdcceffeda9dba63deb864200000019efd8444ceedecdeddddcced6a66cffd65cc7bd73aeecca5ac975320000","roll-8":"01ad739efed947edb62aa42ddccdcaab96ab47edbedbcb78626a96420000","rollsum-7":"004dffed8bee922aea647cda856da46bb63dd99766410000","scam-intro":"003aeffea24cd6db44ded97befb67cb958b84100000002dfdeeeb5dfdbc77ed8badeda49ba752bec7544beddddea7bdcb89b75320000","construction":"0027efeeeeea4aca6dcffdd7434beecb9725deedc9dc976520000001aee87eecdd748eeeedb7beeeedd87db39eb4bdc932aeeddc88bb9cedca9641000000","scam-14-explain":"0002cfd736bffdb7102cec934bbbeedc83dfecca9725cffcdd97bedcb6adc94366530000","mystery-4-explain":"017efe76dfffeddb953cd9eeeebaeeb73997bed89cddc959a44db9cdb864300000","roll-4-explain":"0001aefec516defffc8bdbadfd75beeca7ceb75b888610019ee85b87dea48dedbdfd822abacb74110000","mystery-3":"015debefeefc63ccbeedcca423cedddb7bdb7bc7ba79dddb8ddb98741100000","roll-2-explain":"019efd73dffd645deea645de74ca56efed9bdd834bedeeb79734cdc8543000000004bfeb5ceeed97cb989cdeeb5996aea47cccacc862100000","scam-4":"01aeededced85ceebdd85a8448cb877631000","mystery-9-explain":"0002dffedb9eeddc9615dffeddedcbcb9ee8aeeda43beb6accda632000000001ad7ddaefec6beeeb4a83deccb7368dc79daacceeb733adddb6acdb85420000","mystery-5-explain":"004bec658efdea315dfee97cdcdb76deaa887513ddddddcccb86adccba77530000","scam-3":"002cfffeeddcdfeb8dd746aedb6117eeeed726ba765200000","true-false-1-explain":"0037dffdcbda67db33cabeddb76cdca853bddcdeeb435bec942dfd87ba9cdca8664320000","roll-12-explain":"0002affc647eeefeedccbdfe9bcdda439dd945ab9add6347c79d927dc959c964100000","lesson-0":"0047efc535deb437da4beceea7bedcddacca42cedd8a745dedc8958eeb56dc8cea46ca742000000017effedb6b79b67eea37d95c9aa5bdd97a8765bec75aeea42bedcda6554310000","roll-6":"019d73cfefd79efb434bc7beeed97a8888b8db67dda59dda42dfeddedc9b627ec854310000","true-false-12-explain":"0002dffea34adceeeb89aeedddba7764101aeee85beec848cc856dc629aca9cb74100000","rollsum-4":"0002aefe87efb58aeeeeedcbada745da57cb53cca876420000","recommendations":"015dfeffeeeacdb44aeeca7b53dd937c9cec79deeec6aedcccdda7bbcffda4aeda535dddc63adaa75420000000001aee97bec43ceeeeddddb81002beed625ded97bba859b549eb6bb76dd941000016ed8bededc8dec63bc58ee94339b62becc85ceec8acde9455430000000003ccefeeb49bc97cfea985beb55aca97bd828ecdbabeebddc923ded835ca75310000000019ee9338db668ddcdb6bdb6458eeda67efda74aeeffc78a7aeeec97a9999b6bdcb9caca624320000","true-false-6-explain":"0037dffec8ac9eea32cedceffc9bcb999cefd6433dd85bb7bddec8cddcb945bc85310000","roll-9":"0002beeeffefcaeedca9eed9434cec62bedd8aefea764100000019c54dfed9aec9dd97dfeca8cc953000000","target-group":"019d83cedeceedeffe9436cc9b86cd93adcc936cc8dfec722cebdc8adda42bfedb835bddedcd99856dec86410000000002b89effc5aeceea63bdaeedb864200000000002dec62bdcc74ceddc839946dd79efdedcb54be967bcba57b84bdeefeda87741004dffc7dbdd89b9a944dd88cb66efd821002ce8c7a67d757bcb76cebdea65cfeedaca45bdca5565310000","hall":"03aedbcdbaefe8329dcdc749edddebcdb55dfecc959db6dfeceebaeda7565200000002dffeedcc757b7bdbc69dffdca53bcbaa8ec36a43ded956efea22cfed86ba744bcc722cdb59dc7778420000","safe":"0001ad79efc5deabedb5334cd869eeb549cbb87dfedeeeedcc84bed8776300000019efdedeb43ded636dfeb9534caedad98deea59dc838ddb54beda7851000","classquest":"015dabefc536efc7cedcec6335dfdbdd94cdec529a32cecca510005dfefe86ddbc8be96c9a9aeda9cb68ca7420000000","why":"03aedbcdbaeebeedddc98dfeffea33aebdefe94bb64ac87dec85adccba629bbeb4328ecdb57ee9bbdedda7aee84232000000016cfe94bec5ad75bfeb68cc8102dfc7443ceeddedbb68db964320000000","draw":"00001aeded737eeed757effed844ce95bc8aba5a98cddd97ab88ddcecdceb445ccc936da5ba43ab836db54bdc729eebdea68854310000000","hello":"2222125dffedced77efdfdacb9743320","course":"03aeebcdbcee98dffc9ed735dffeaba33bcc728ed77ee923bee922bddadeabdededea4ac9312ceeebca24a57efd932cffcdeb59cb8bdeeccd94874bc874210000","aim":"0000017ee8efeeeded85ccea314dddc614cec7bddbeeb6beddddcb77deb6365410000","group":"00002ceb7ceb24ddcec9ced8413decc99aa932cdbcb6aaa636dd7410000002cffeeeb9eea7dedbda9db45dd82598732c9befcaefddeeacdeb67debadd98b8ada63000000","tracker":"0002de96cfed648eeddcc538ec6ab8a949d656986300000004cfeceeeefc7bb9d9ad95cb5a8aeda7cb69ec68ba55ccceeddddcdda4bced639727dddb796bca6366310000","reason":"00015efebedb8dccefe84c829eedcdd429846ee979762003ccaefddecbeeeacedcbbb9ceedc936dcb836aa85210000000","detective":"0000019efb6dd54c936dfd7ad98beea422beceb34dd8644ceedc9debeeeeeddceeeedbdbdeb42000004dfcdec69985100019edcefdeeedb67ceca7730000","make":"0019efffddfe936c668dcadccca65bd749ec67aeeb9ceda8cec853100000001aeb623cdcc8ddeeda784aed73a939dceedccda88ba79ecaccc949cc9986674100","plan":"03aedacc926eeed932aeeeb52cebdb9dfec69db656541000000017ed767effea55dfd63cdea44dddcdba9dec79a65bda8dedbbeeddc614ddcb99710019ebbebbdecadddca8cc5aeffd86dea44774420000000","results":"00014dedc7b7644cddc939dc625aeeb566541000002cfdcedc7beedcbceddc949dcbb86bdddc79a7aba710005dc5cdea5adeeb7aca9b97cedb9410000002de9dfee83aca8bebadedceec623bb56ee967bcb65c74a85dd5117642000000","duration":"03aeebcda26effd932befeb52cebeb9efec69db656541000000","scam":"000000004cffea33dedb8c834beeedceda6300004dffe967efea5beeddfea7aca6ca5bedcda7cecbeee969a59bbcb75420000000000000000002bfffe65dfeedeaca35effebbdd469eeebdfc79b9c96ced9641000004dd63dedcdfdbeecc9ba547dc96432000000000000000","tickets":"005dfebeeefea42ab639dc79eeeeeeca86541000002bffd8bb7dc755cfeda9cccaadd979dc79844a8520000000000000000017ee878efdcec669efedec713cdc722cecc956bbceddcbdda865300000000000000","box":"0004cfebddaca7efecefeded99ddc54cedd957dc9642000000","wheel":"000002cfefeeb5cfeb523deccb65bc767dc75ceddda6aaadb677543000000000000000015dc89efffda9eea88edabc9b839dcbca79ccca7412000000000000","access":"000019eee834dfeb8bbba3000019efffc46eea45bcca68b845db6bdbcdcb75ced72015de52114decca45dfeeddcabeeddc75859da33ad723ad9520000","voices":"000014deec747effb4ad944dea413dea7cc9337dffc7543beedc779eeb8543100000000015dffe75ceee85334dd7cecdeedbbcb856ce92224decdb65dfffeddabeeded84965bcb412cfeddddccebcbec97b85bed95100002ce9beb5bdeed83adc73aa56cc96530000","board":"00001aeffdecadefc7efd64cd8314c72145ddc866ce935a78dddc97988769b7bddeeddcc967bb852100002b9ee657eea47dcd847dfd847cda64aed94aaacca51015deededcb7ac959ec78ddbc9accca76643100","recall":"0000019eeeb6ac68efd9435cd85aeeca98201aee8644adddccbeebeddbd944ceeeb7a86dffeddc74a68defea775320000000","giving":"0012dfe74de94dedceeda8beeeeccca647ec45dd55cffc9ceeecbdeda7421113cd64dedceeddceb425ddb749743000","change":"03aedaccba9eeaba7bed8139ddca6a83be941000003defd53db7beddddabc932aeda762000002bdaefb428dca6ceb6443bdddddacdb64bbaa9da7bec87beea8cc9456520000","cards":"015dfeaedada9efea446ceea66ddd83aeddb512cc7788410002cffffedda432aefe96cc67dc65bb8655300000","class":"019d83cedeceedeffe9436cc9b86cd93adbc936cc8dfec722cebdc8adda42bfedb835bcdedcd99856dec86410000000002b89effc5adceea63bdaeedb8642000000","stake":"000001aeeb79efffda61001ac52cecdbeecbedc7ceed9b8aeea48cecb42cd8bc76bdfe748cc87cb6ad76bccd76b8de96a732dea621000000000002dffcceeeddccc66efcdb6bbda9dfb413aed89c66d93bcbc75beecca58ddda514decada9885332000","equipment":"00004c9ed7bedfecde98cffc9a645cccced5957effb632dfeddbb934dedb58efeedb97530000000001aecadde86dfffdba61000001aefeedfffd725eeb64bc534de88ddbdeddceecbaaba81002bfe932adcc8bc9dd96cedbeedc92497c85ca386586300000","support":"000003ddb53bdcc78eeddb63a85aec6aefdddca44ce867bbba68b74bdeefec987620004deebbdced69b7a734dd7aca57efd720002de8c6a5bd657ccb66deaee967dfeedbca44cdc9456420000","limits":"0000019eeec75deeed726cea48aa74adadfeddec749ddca5847ed729a54ceddcb55dec84310000000002b73dfd97efdecceeb97aeeb961005dc5ddb647eda7dec65cc725dcefecdbadfeddecdc8bdeedb78a87adec43cfedbeb9cdccbc845cca86521000","pass":"0002bc5aeefd8eea754beeeefdb7cec7ada429efeb438efdea36eecedeeed88de937b6bec7ccbed944876410","time":"00029eebed63aec634ca6c87deeda9deedc937dddddc943410000000016efedebc845ceedca65a79eed93beddcca48cddedcc712cedcdaabeb5bc76ddba9643a7ad85429841000","school":"03aeebcda26dfffeacd75dd6cdfe84bd99424dedcdc9ddc734bba85bedba6bcadbedbebabdec59dedeeddd7aefc87520000","roll":"002bfffffffea7dfeb44dea6dd766ba985100002cb7dfeeee8548d768eeca84102b94dfec88dcdcdacbaddcbdd9a612bdc847deedc628ec830002bdadb9bbbca7553000000","follow":"0000019eeeb6ac68efd9434cc85aeec9972019ee8644adddccaeebdcdbd944cdedb7a86dffeddc64a68ddeea77532000000000002de89edb7defffd644ceeeec87a99633aeea514decca45dffedecabeeddc74944cdb3002deefeb6b97beedce83bedcdeddca76420000","together":"0002dfedfffed9cdc93aedcb8412cdcb66c866de9895dedca5aefeddda4997bdeec8787899312de9ee89ee95b95aaec863100000","rights":"002dffd8aed79efc622cfecdfeb633a832aefdcc65cda5abedc976420000000015efdda4adcaefdacc56c65da3bdc57db6aedcc7ceedb7754300000002dfddedb53ceb5aeeeedb54ad9ddc76dec835bc79ed95ad943954aec8530000002aed79eecdbcdeeda8deeeeec527ec6bdc66decbbab94bb88decb76300000016d84dea9cfecddb634cdda43cfed98d935dfdddccffdb8ab77ee839cdb8ed731000","tourPurpose":"24443338feeeceed89fdeedaeca7765400005dffdeffdfdeeeedb32eeedefdbbdcc6cdfe46afeedbb9fecddc00dfe8eedeb9deeedafdbdedbbeedcda9b920000001eec8eeecbdeeb8dedcbb9751000000dffffeceaafeeefeaa9eeeedeeddefdbafbeeeeb4ecdda8eeddccc03102efd1ab8ededcafe7dceeeedaceeeeededdfcbb5ca000000dffada7feeeeed8aeedcb97aa400","tourClass":"07fffbffcafff60cfeeccfecbdddcc8cbcfeddedaeeedb3cdaa7000dfeedcf5fddfeceeacddfec7eeeebdeecedbeebac840000000ffcb7feeedbcfefeeedffd7ecffecbdb8caacffe90007effeceeedddbceb4feeeb7ec7aba7aa0000002fecffffcfdafeeeeeeecdeeeefecaddba7dec89feeecbba9aba400","tourChoice":"0dfffffddfeffefedccdbba75f989feded7dedfe9deeeafeed76dfeda9eea6ddec57cb763000000dffcfffeffecfeedc96dca7feedddeec6cddcafeeecced7cddeedc957ba4100","tourEvidence":"06effbfeedfcaddd9cededceeecdddbdcadfeeaaeca889edb88b93000000afdeec8fffeb7dfecaefedefeedcccedccba10dffbd9bfeeeeeffede97feebcebc7eed58ffd9a820000000ffeafdeefeeefeeeedaaefd7530ce8ffdbaefeeeec8afe4ab8efdedceddcb6ecb985000","tourExhibit":"0aefefda4fffccffebb8aefbdfd7aecbdeefe97dffef99efededcebeeced6dfec9b982000005fffbefefeefdceeca7feea7eb2bcc6ac9640000000febb2bfebfe7cfeeeeaacfddddfeeeecb8eeeeedc8eeeeffedac8efed90effc54eeedfdcaa88c90000004bdfb4feefd42200ef9dfdffd7eeddbcedbcdcedbaa64000","tourTable":"019ffffdadffe88ffecfeeeeeeeeca7ced9cdc88ddba873000000cffeecffb4eedb6ee4eebbadfdcceec2defcceeeeddedcb963000000cfffeeffd5cfeffeeddfe77ede8fd9ceecddccb70000ddbdfefdbeeebcbeedbdfeee8beeeed8cedb976ca000","tourScreen":"0cfdeffede7afe9eeecadfeeddcca307bffdeeebafeff80ddeecdedbddb987b92000000dfdfceec9cfeeeeadeeeddeedba6a950000002effdfdc7afee9cdadfb2bca70100efdfeeecbcfdeebcfeadeefd6ffd8aefcedceed949eecb81000","tourPersonal":"0bf8ff96dffeeffedafeecdeddddc80afeedeedc55eb4efeedaefedabdceecbbecedcaa7600000008ffedeecbdfeecaeee87ffebedcadba2000bfffe7efccbdeddffddee9beeeeedc7ee9cffe82dfeddfdcacbcb27eedadbfeddbbeeddeeccda4ca63000000000005ffedcb7efdceffeeedddddba9864000"};
function articulation(){
 if(speaking?.chatVoice)return liveMouth();
 const key=tour?.shot?.key||manual?.track?.dataset.narration||speaking?.key,values=envelopes[key];
 if(!values)return null;
 const track=manual?kelReader:narrator;
 if(track.paused||track.ended||track.readyState<2||speaking?.failed)return 0;
 const frame=Math.max(0,(track.currentTime-(tour?.shot?.voice||0))*20-.22),i=Math.floor(frame);
 const a=parseInt(values[i]||'0',16),b=parseInt(values[i+1]||'0',16);
 return .063*(a+(b-a)*(frame-i))
}

function save(){
 try{localStorage.setItem('practicum.kello',JSON.stringify(pref))}catch{}
 for(const k in pref){const n=get(k);if(n.type==='checkbox')n.checked=pref[k];else n.value=pref[k]}
 get('volume').nextElementSibling.textContent=pref.volume+'%';voiceControls();
}
save();
for(const k in pref)get(k).oninput=()=>{
 const n=get(k);pref[k]=n.type==='checkbox'?n.checked:n.type==='range'?Number(n.value):n.value;
 save();get('pref-status').textContent='';if(k==='voice'&&!pref.voice)hush();
 if(['mode','size'].includes(k))measure();
};
get('reset').onclick=()=>{pref={...defaults};hush();save();measure();get('pref-status').textContent='KelloBot settings restored.'};
get('clear').onclick=()=>{clearChat();get('pref-status').textContent='Chat cleared.'};
const mobile=()=>innerWidth<660;
const touchLayout=matchMedia('(any-pointer: coarse), (max-width: 820px)');
const tapTargets='a[href],button,summary,input,select,textarea,label,video,audio,iframe,[role="button"],[role="link"],[contenteditable="true"],[data-play],[data-doc],[tabindex]:not([tabindex="-1"])';
let pressOnBot=null;
function botSpace(e){
 if(!touchLayout.matches||walker.hidden||!panel.hidden||tour||player.open||photoViewer.open||settings.open||
    walker.matches('.kb-service,.kb-riding,.kb-behind')||e.target.closest?.(tapTargets))return false;
 const r=walker.getBoundingClientRect();
 return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom
}
document.addEventListener('pointerdown',e=>{
 pressOnBot=e.isPrimary&&e.button===0&&botSpace(e)?[e.clientX,e.clientY,performance.now()]:null
},{capture:true,passive:true});
document.addEventListener('pointercancel',()=>{pressOnBot=null},{passive:true,capture:true});
document.addEventListener('click',e=>{
 const p=pressOnBot;pressOnBot=null;
 if(!touchLayout.matches||!e.detail||e.defaultPrevented||e.button!==0||e.target.closest?.(tapTargets)||
    walker.hidden||!panel.hidden||tour||player.open||settings.open||photoViewer.open)return;
 if(p&&performance.now()-p[2]<850&&Math.hypot(e.clientX-p[0],e.clientY-p[1])<12||
    !window.PointerEvent&&botSpace(e))openChat(walker)
});
// Document coordinates keep the map valid while the page scrolls. Refresh after
// layout changes and at low frequency during transitions, outside the draw loop.
let tapRects=[],mapPage=null,mapTime=-1,mapScroll=-1;
function controlMap(t){
 if(!touchLayout.matches)return [];
 const sy=scrollY;
 if(mapPage===activePage&&t-mapTime<.36&&Math.abs(sy-mapScroll)<viewportH*.4)return tapRects;
 mapPage=activePage;mapScroll=sy;mapTime=t;
 const result=[];
 for(const n of all(tapTargets,activePage)){
  if(n.closest('[hidden],details:not([open]) > :not(summary)'))continue;
  const r=n.getBoundingClientRect();
  if(r.width>0&&r.height>0&&r.bottom>-viewportH*.55&&r.top<viewportH*1.55)
    result.push([r.left,r.right,r.top+sy,r.bottom+sy])
 }
 return tapRects=result
}
function overlapsControl(rects,cx,top,bottom){
 if(!rects.length)return false;
 const pad=size*.245,sy=scrollY;
 return rects.some(r=>r[1]>cx-pad&&r[0]<cx+pad&&r[3]>top+sy&&r[2]<bottom+sy)
}
// Site transition speed and KelloBot's own control are independent.
const still=()=>pref.mode==='pause';
const colours={Ice:'#6df7ff',Violet:'#c6a4ff',Rose:'#ff99c4',Lime:'#9bffab',Gold:'#ffdc81'};
// Screen-space foot contacts. While parked, use document coordinates so
// composited scrolling carries the actor even between two 3D renders.
let x,y,size=139,viewportW=0,viewportH=0,roofY=80,ink='#85fffd',anchor=null,move=null,route=[],steps=0;
let frameNo=0,next=0,lookX=0,lookY=0,attentionLevel=0,lastTime=-5,lastDraw=-5,serial=0,stillLast=false;
let pointer=null,pointAt=-90,activeAt=sec(),scrollAt=-90,scrollPrev=scrollY,scrollV=0;
let caught=null,pursuit=false,restAfter=0,mission=null,previousNode=null,lastRescue=-10;
let suspended=null,landing=null,pageToken=0,readAt=sec()+12,gearDue=sec()+1.65,cleared=0;
let planned=[],sinceSlip=1,reaction=null,afterFall=false,anim={action:'Wave',dir:-1,start:sec(),duration:1.1,variant:0};
const rail=get('rail'),left=()=>size*.326,right=()=>viewportW-left(),bottom=()=>viewportH-11;
const topY=()=>roofY+size*.80;
const floor=()=>Math.max(topY(),tour?(tour.deckTop??tourBox.getBoundingClientRect().top+3):bottom());
const flow=()=>pref.mode==='roam',facing=()=>x>viewportW*.5?-1:1;
const easeIn=p=>smooth(clamp(p)),rest=a=>['Side Read','Read','Perch','Game'].includes(a);
const variation=()=>Math.floor(Math.random()*8);
const pace=()=> (pref.rate==='Often' ? .86:pref.rate==='Occasional'?1.27:1)*(pref.style==='Quiet'?1.18:pref.style==='Playful' ? .94:1);
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const at=()=>({x,y});
const lengthTo=p=>gap(at(),p);
const seatWeight=t=>rest(anim.action)?easeIn((t-anim.start)/.77):0;
const hasAttention=t=>!!pointer&&t-pointAt<3&&!still();
const readingNow=()=>anchor&&anim.action==='Side Read'&&!move;
const isFree=()=>!window.portfolioStudio?.open&&!tour&&!manual&&panel.hidden&&flow()&&!player.open&&!photoViewer.open&&!settings.open;
function readColour(){const col=getComputedStyle(root).getPropertyValue('--main-a').trim();ink=/^#[a-f\d]{6}$/i.test(col)?col:'#78fff0'}
function measure(){
 mapPage=null;
 viewportW=root.clientWidth;viewportH=innerHeight;roofY=chapterTop()+5;
 size=Math.max(38,Math.min(({Small:102,Medium:139,Large:175}[pref.size]||139)*(mobile() ? .83:1),(viewportH-roofY)*.36,viewportW*.36));
 walker.style.width=size*.6+'px';walker.style.height=size*.8+'px';
 if(x==null){x=right();y=floor()}
 x=clamp(x,left(),right());y=clamp(y,minimum(),bottom());readColour()
}
function minimum(){return anchor?.gear||move?.gearTrip?size*.8+4:topY()}
function pose(action,duration=1.4,dir=facing(),variant=variation()){
 anim={action,start:sec(),duration,dir,variant};next=anim.start+duration
}
function unpin(){walker.style.position='fixed';walker.classList.remove('kb-service')}
function place(cx,cy,bound,shadow){
 const pos=bound?'absolute':'fixed';
 if(walker.style.position!==pos)walker.style.position=pos;
 const X=cx-.3*size+(bound?scrollX:0),Y=cy-.4*size+(bound?scrollY:0);
 const tf='translate3d('+X.toFixed(3)+'px,'+Y.toFixed(3)+'px,0)';
 if(walker.style.transform!==tf)walker.style.transform=tf;
 if(place.shadow!==shadow){place.shadow=shadow;walker.style.setProperty('--kb-shadow',shadow)}
}
const nodes=[
 ['lesson','.map-link,.lesson-card,.lesson-jump a'],
 ['chapter','.chapter-card,.pager a,.page-head,.sidebar'],
 ['games','.game-tile,.feature,.cover,.shelf-controls button'],
 ['studio','.kit-photo,.exhibition-portrait,.film,.recording-card,.portrait-frame'],
 ['tools','.resource-jump a,.resource-head,.file-tile,.plan-view,.tile,.resource-block .film'],
 ['study','.topic,.references li,.story,.table-scroll,.lesson-label'],
 ['home','.hero,.actions a,.home-chapters,.section-head,.library,.lesson-overview']
];
const rowSelector='.map-link,.lesson-card,.chapter-card,.tile,.cover,.kit-photo,.lesson-jump a,.resource-jump a,.pager a,.actions a';
const targets=nodes.map(e=>e[1]).join(',');
function gearSpot(){
 const r=gear.getBoundingClientRect();
 return {node:gear,gear:true,family:'gear',x:clamp(r.left+r.width/2-size*.255,left(),right()),y:Math.max(.81*size+4,r.bottom+.727*size),dir:1}
}
function edgePoint(o){
 if(o.gear)return gearSpot();
 if(!o.node.isConnected||!activePage.contains(o.node)||o.node.closest('[hidden]'))return null;
 const r=o.node.getBoundingClientRect();
 if(!r.width||!r.height)return null;
 const cx=r.left+o.frac*r.width;
 if(cx<left()-1||cx>right()+1)return null;
 return {x:cx,y:o.lip?r.top+o.offset:o.edge==='base'?r.bottom:r.top}
}
function safeY(h,extra=0){return h>=topY()+2&&h<=floor()-extra}
function ledges(allowLow=false){
 const out=[],seen=new Set(),range=document.createRange(),rects=[];
 const controls=controlMap(sec());
 for(const n of all('p,h1,h2,h3,h4,figcaption,button,summary,input,strong,.map-id,.arrow,.num,.actions a,.pager a,.card-top,.cover,.lesson-jump a,.resource-jump a',activePage)){
  const r=n.getBoundingClientRect();
  if(!r.width||r.bottom<roofY||r.top>bottom())continue;
  if(n.matches('a,button,input,summary,.cover,.card-top,.lesson-jump a,.resource-jump a'))rects.push(r);
  else{range.selectNodeContents(n);rects.push(...range.getClientRects())}
 }
 for(const node of all(targets,activePage)){
  const r=node.getBoundingClientRect();
  if(r.width<size*.32||r.height<18||r.right<0||r.left>viewportW||r.top>floor()||r.bottom<topY()||node.closest('[hidden]')||node.matches('.sidebar')&&getComputedStyle(node).position==='sticky')continue;
  const family=nodes.find(pair=>node.matches(pair[1]))[0];
  const row=node.matches(rowSelector)?node.parentElement:null;
  const pad=Math.min(.45,size*.37/r.width);
  for(const edge of (node.matches('.hero,.page-head,.topic,.story,.references li,.table-scroll,.section-head,.library,.lesson-overview')?['base']:['top','base'])){
   const cy=edge==='top'?r.top:r.bottom;
   if(!safeY(cy,allowLow?0:size*.215))continue;
   for(const frac of [pad,1-pad,.5]){
    const cx=r.left+frac*r.width;
    if(cx<left()||cx>right())continue;
    const key=Math.round(cx/6)+'/'+Math.round(cy/6);
    if(seen.has(key))continue;
    const dir=frac<.5?1:frac>.5?-1:cx>viewportW/2?-1:1;
    if(overlapsControl(controls,cx,cy-size*.78,cy-3))continue;
    const hits=rects.some(a=>a.right>cx-size*.19&&a.left<cx+size*.19&&a.bottom>cy-size*.78&&a.top<cy-3);
    const crowded=!!(hits||edge==='base'&&row||r.width<size*.59);
    const priority=(row?3:0)+(edge==='top'?1:0)+(node.matches('.hero,.page-head,.exhibition-portrait')?2:0)-(crowded?6:0);
    seen.add(key);out.push({node,edge,frac,family,x:cx,y:cy,dir,row,priority,crowded})
   }
  }
 }
 return out
}
function readingSeat(spots=ledges()){
 const controls=controlMap(sec());
 const rank=o=>o.priority+(o.node.matches('.exhibition-portrait,.kit-photo')&&o.edge==='top'?4:0)-(o.node.matches('.actions a,.pager a,.cover,.resource-jump a,.lesson-jump a')?5:0)+(o.node===anchor?.node?1:0)-lengthTo(o)/size*.45+Math.abs(o.x-viewportW*.5)/viewportW;
 return spots.filter(o=>safeY(o.y,.22*size)&&!overlapsControl(controls,o.x,o.y-size*.55,o.y+size*.215)&&!o.crowded&&!o.node.matches('.actions a,.pager a,.cover,.resource-jump a,.lesson-jump a')).sort((a,b)=>rank(b)-rank(a))[0]||ledgeFallback()
}
// A small lip on the visible page margin is available in a long paragraph.
function ledgeFallback(){
 const n=activePage,r=n.getBoundingClientRect(),controls=controlMap(sec());
 const lo=topY()+5,hi=floor()-.28*size,start=Math.min(hi,Math.max(lo,viewportH*.73));
 const edges=x>viewportW*.5?[right(),left()]:[left(),right()];
 let px=edges[0],py=start;
 if(controls.length){
  find:for(let d=0;d<viewportH;d+=size*.18)for(const cy of [start-d,start+d]){
   if(cy<lo||cy>hi)continue;
   for(const cx of edges)if(!overlapsControl(controls,cx,cy-size*.6,cy+size*.22)){
    px=cx;py=cy;break find
   }
  }
 }
 return {node:n,offset:py-r.top,x:px,y:py,frac:(px-r.left)/r.width,dir:px>viewportW*.5?-1:1,family:'study',lip:true}
}
function target(o){
 if(o.mode==='board')return thumb();
 if(o.world!=null)return {x:clamp(o.x,left(),right()),y:o.world-scrollY};
 if(o.spot)return edgePoint(o.spot);
 return {x:clamp(o.x,left(),right()),y:o.floor?floor():clamp(o.y,topY(),bottom())}
}
function safeTarget(o,p){return !!p&&(!o.spot||o.spot.gear||safeY(p.y))}
function task(kind,tx,ty,spot=null,mode=''){return {kind,x:tx,y:ty,spot,floor:!spot&&Math.abs(ty-floor())<1,mode}}
function across(tx,ty=floor(),mode=''){return task(Math.abs(tx-x)>size*1.8?'Run':'Walk',tx,ty,null,mode)}
function jumpTo(spot,mode=''){return task('Leap',spot.x,spot.y,spot,mode)}
function journeyTo(list,emergency=false){
 if(!list?.length)return;
 if(ride||!handle.hidden)unride();
 ground=null;
 const now=sec(),first=list[0],pt=target(first);
 if(!safeTarget(first,pt))return rescue();
 if(!move&&anim.action==='Slip')y=Math.min(bottom(),y+size*.526*slipAmount(clamp((now-anim.start)/anim.duration)));
 const startPose=move?.prior||anim;
 const seated=move?.rise?move.weight*easeIn((move.start-now)/move.rise):seatWeight(now);
 const carried=anchor?.gear||move?.gearTrip;
 if(anchor)previousNode=anchor.node;
 const origin=anchor;
 const dx=pt.x-x,dy=pt.y-y,kind=first.kind,len=Math.hypot(dx,dy);
 if(!tour&&!manual&&!first.spot&&!first.mode?.startsWith('guide')&&['Walk','Run'].includes(kind)&&Math.abs(dy)<.5){
  first.world=y+scrollY
 }
 const leap=kind==='Leap',up=kind==='Climb',run=kind==='Run';
 const dir=up?(first.spot?.gear||x>viewportW*.5?1:-1):Math.abs(dx)<1?facing():Math.sign(dx);
 const duration=leap?clamp(.72+len/(size*5.15),.8,1.67):clamp(len/(size*(up?1.28:run?2.65:1.15))+.135,.45,up?4.45:5.7);
 const rise=seated*(emergency ? .24:.58);
 const stride=leap?0:(up?-dy:Math.abs(dx))/(size*.235*KelloRig.frame*(up?1:Math.sin(1.32))*KelloRig.distance(kind));
 route=list.slice(1);
 const airborne=move&&move.kind==='Leap'&&now>move.start+move.duration*.2&&now<move.start+move.duration*.77;
 move={...first,fx:x,fy:y,dir,weight:seated,prior:startPose,origin,style:variation(),duration,start:now+rise,rise,stride,emergency,gearTrip:!!(carried||first.spot?.gear),airborne};
 if(airborne&&leap)move.start-=duration*.25;
 anchor=null;landing=null;clearProps();unpin();
 place(x,y-.386*size+seated*.246*size,false,0);
 pose('Idle',duration+rise,dir,0)
}
// A travelling foot contact is stored in document space. Only jumps, ladder
// transfers, and the scrollbar itself leave the page coordinate system.
let ground=null,ride=null,rideAfter=-2,travelled=0,saves=[],scrollRange=0;
const handle=document.createElement('div');
handle.id='kb-rider';handle.hidden=true;handle.setAttribute('aria-hidden','true');
document.body.append(handle);
function travelFloor(){
 return !anchor&&!move&&!ride&&isFree()
}
function unride(){
 ride=null;handle.hidden=true;walker.classList.remove('kb-riding');
 ground=null;travelled=0
}
function thumb(){
 const p=clamp(scrollY/Math.max(scrollRange,1));
 const fx=right(),fy=topY()+5+p*Math.max(0,bottom()-topY()-size*.2);
 return {x:fx,y:fy}
}
function drawHandle(){
 const pt=thumb(),h=size*.19;
 handle.hidden=false;handle.style.width=(viewportW-pt.x+size*.179)+'px';
 handle.style.height=h+'px';
 handle.style.transform='translate3d(0,'+(pt.y-1.5)+'px,0)'
}
function board(t){
 scrollRange=root.scrollHeight-viewportH;
 if(scrollRange<100)return false;
 rideAfter=t+8+Math.random()*5;
 const pt=thumb();
 if(readingNow()){readAt=t+9;afterFall=true}
 planned=[];mission=null;pursuit=false;
 journeyTo([task('Leap',pt.x,pt.y,null,'board')],true);
 move.duration=Math.min(move.duration,1.17);
 drawHandle();return true
}
function updateRide(t){
 if(!isFree())return unride();
 const pt=thumb();x=pt.x;y=pt.y;drawHandle();
 if(t-ride.start>6.9||t-ride.start>.95&&t-scrollAt>1.24){
  unride();
  const landing=ledges().filter(o=>!o.crowded&&o.edge==='top'&&lengthTo(o)<size*2.73&&o.x<x-size*.46).sort((a,b)=>lengthTo(a)-lengthTo(b))[0];
  return journeyTo([landing?jumpTo(landing,'scramble'):task('Leap',clamp(x-size*1.21,left(),right()),floor(),null,'recover')])
 }
}
function rescue(){
 const t=sec();lastRescue=t;planned=[];mission=null;pursuit=false;ground=null;
 const down=scrollV>=0;
 if(readingNow()){readAt=t+8;afterFall=true}
 if(!saves.length){
  saves=['hop','climb','ride','scramble'];
  for(let n=saves.length-1;n>0;n--){const i=Math.floor(Math.random()*(n+1));[saves[i],saves[n]]=[saves[n],saves[i]]}
 }
 const choice=saves.pop();
 if(choice==='ride'&&t>=rideAfter&&t-scrollAt<.38&&isFree()&&board(t))return;
 const hot=t-scrollAt<.21&&Math.abs(scrollV)>size*.24;
 const near=hot?null:ledges().filter(o=>!o.crowded&&lengthTo(o)<size*3.25&&Math.abs(o.y-y)>.47*size&&Math.sign(o.y-y)===(down?1:-1)).sort((a,b)=>lengthTo(a)-lengthTo(b))[0];
 const px=clamp(x+facing()*size*(1.01+.62*Math.random()),left(),right());
 const ty=down?floor():clamp(y-size*1.79,topY()+3,floor());
 if(choice==='climb'&&Math.abs(ty-y)>size*.68){
  const mid=clamp(y+(down?1:-1)*size*1.38,topY()+3,floor());
  const nextY=down?floor():clamp(mid-size*.54,topY()+5,floor());
  return journeyTo([task('Climb',x,mid,null,'rescue'),task('Leap',px,nextY,null,'recover')],true)
 }
 if(choice==='scramble')afterFall=true;
 journeyTo([near?jumpTo(near,'scramble'):task('Leap',px,ty,null,'recover')],true)
}
function syncGround(){
 if(ground===null)ground=y+scrollY;
 const py=ground-scrollY;
 if(py<topY()||py>bottom()){
  y=clamp(py,Math.max(topY(),y-size*.19),Math.min(bottom(),y+size*.19));
  return rescue()
 }
 y=py
}
function onScroll(){
 const delta=scrollY-scrollPrev;if(!delta)return;
 scrollPrev=scrollY;scrollV=delta;
 const t=sec();if(t-scrollAt>.6)travelled=0;
 scrollAt=t;active(t);
 if(!isFree()||walker.hidden||ride||move?.mode==='board')return;
 travelled+=Math.abs(delta);
 if(anchor&&!move&&!anchor.gear)adjust(t);
 else if(travelFloor())syncGround();
 if(move||readingNow()||anchor?.gear||anim.action==='Slip'||t<rideAfter)return;
 if(travelled>viewportH*.38){
  travelled=0;
  if(Math.random()<.34)board(t)
 }
}

function canCatch(o){
 return !!o&&!o.gear&&!o.lip&&o.edge==='top'&&o.node.offsetHeight>=size*.60&&o.node.offsetWidth>=size*.6
}
function approach(spot,mode='work'){
 if(!spot)return;
 const dx=spot.x-x,dy=spot.y-y,dist=Math.hypot(dx,dy);
 const routeIn=[jumpTo(spot,mode)];
 if(!anchor&&!move&&Math.abs(y-floor())<2&&!spot.gear){
  if(Math.abs(dx)>size*2.85){
   const lead=clamp(spot.x-Math.sign(dx)*size*.95,left(),right());
   routeIn.unshift(across(lead))
  }
  if(dy<-size*2.08){
   const px=clamp(spot.x-size*.26*spot.dir,left(),right());
   routeIn.length=0;
   if(Math.abs(px-x)>size*.09)routeIn.push(across(px));
   routeIn.push(task('Climb',px,spot.y+.49*size),jumpTo(spot,mode))
  }
 }else if(anchor&&dist>size*3.85&&mode!=='row'){
  const midpoint=clamp((spot.x+x)/2,left(),right());
  routeIn.unshift(task('Leap',midpoint,floor()))
 }
 journeyTo(routeIn)
}
function visitGear(){
 if(!isFree())return;
 planned=[];mission='gear';pursuit=false;
 const s=gearSpot(),path=[];
 if(Math.abs(x-s.x)>.06*size){
  const launch=clamp(x+Math.sign(s.x-x)*Math.min(size*1.35,Math.abs(s.x-x)),left(),right());
  if(anchor||move||Math.abs(y-floor())>3){
   path.push(task('Leap',launch,floor()));
   if(Math.abs(s.x-launch)>size*.09)path.push(task('Run',s.x,floor()))
  }else path.push(across(s.x))
 }
 path.push(task('Climb',s.x,s.y,s,'repair'));
 journeyTo(path)
}
function entrance(){
 const goal=clamp(x+facing()*size*(1.25+Math.random()*.85),left(),right());
 const hot=ledges().filter(o=>o.edge==='top'&&o.row&&lengthTo(o)<size*2.55&&!o.crowded);
 if(hot.length)journeyTo([jumpTo(choose(hot),'welcome')]);
 else journeyTo([task('Leap',goal,floor(),null,'welcome')]);
 move.duration=1.01;move.start-=.11
}
function leavePage(){
 const t=sec(),id=++pageToken;
 activeAt=t;readAt=t+14;afterFall=false;planned=[];mission=null;pursuit=false;restAfter=t+1.25;
 if(!flow())return;
 if(anchor){const p=edgePoint(anchor);if(p&&safeY(p.y)){x=p.x;y=p.y}}
 const px=clamp(x+facing()*size*(1.4+Math.random()*.9),left(),right());
 journeyTo([task('Leap',px,floor(),null,'arrival')],true);
 move.origin=null;
 const entryMove=move;
 requestAnimationFrame(()=>{
  readColour();if(id!==pageToken||tour||manual||move!==entryMove||!panel.hidden)return;
  const sel=ledges().filter(o=>lengthTo(o)<size*3.1&&!o.crowded&&o.y>topY()+size*.22);
  const best=sel.sort((a,b)=>b.priority-a.priority||Math.abs(a.x-px)-Math.abs(b.x-px))[0];
  if(best&&!entryMove.airborne){entryMove.spot=best;entryMove.floor=false;entryMove.x=best.x;entryMove.y=best.y;entryMove.dir=Math.sign(best.x-x)||facing()}
 })
}
function startBook(s){
 planned=[];mission=null;pose('Side Read',60.85,s.dir,2);
 anim.quiet=activeAt;anim.read=true
}
function settle(spot,mode){
 const t=sec();
 if(tour||manual){pose('Point',1.2);return}
 if(mode==='board'){
  ride={start:t};walker.classList.add('kb-riding');pose('Balance',8,1,2);drawHandle();return
 }
 if(mode==='chase'&&canCatch(spot)&&spot.y<floor()-.65*size&&++sinceSlip>=3&&Math.random()<.38){sinceSlip=0;pose('Slip',2.72,spot.dir,0);return}
 if(mode==='caught'||mode==='chase'){
  if(hasAttention(t)&&nearCursor())return win(t);
  pose('Scan',.52);return
 }
 if(mode==='repair'){
  const first=serviceRequested||!cleared;serviceRequested=false;
  gearDue=t+52+Math.random()*22;cleared++;
  mission=null;beginInteraction(spot,first?'Socket check':null);return
 }
 if(mode==='shelter'){shelterAt=t;shelterUntil=t+2.3;pose('Peek',2.3);return}
 if(mode==='boogie'){napDue=t+6.3;pose('Dance',6.35,1,3);return}
 if(mode==='read')return startBook(spot);
 if(canCatch(spot)&&['row','scramble','arrival','chase'].includes(mode)&&safeY(spot.y,size*.63)&&spot.y>topY()+.07*size&&(mode==='scramble'||++sinceSlip>=3&&Math.random()<.65)){
  sinceSlip=0;pose('Slip',2.72,spot.dir,0);return
 }
 if(mode==='row'&&planned.length){pose('Balance',.47,spot.dir,0);return}
 if(spot){beginInteraction(spot);return}
 if(mode==='welcome'){pose(choose(['Wave','Wink','Salute','Laugh','Cheer']),1.21);return}
 if(mode==='arrival'){pose('Balance',.82);return}
 pose(choose(['Nod','Look','Think','Laugh','Wink','Stretch','Listen','Scan','Bow','Salute','Shrug','Surprise','Tiptoe','Cheer'].filter(v=>!['Look','Tiptoe'].includes(v))),1.32*pace())
}
function rowPath(spots){
 const rows=new Map();
 for(const o of spots){
  if(!o.row||o.edge!=='top')continue;
  if(!rows.has(o.row))rows.set(o.row,new Map());
  const set=rows.get(o.row),old=set.get(o.node);
  if(!old||old.priority<o.priority||old.priority===o.priority&&o.frac===.5)set.set(o.node,o)
 }
 const groups=[...rows.values()].filter(g=>g.size>=2).sort((a,b)=>b.size-a.size);
 if(!groups.length)return [];
 // Snake through a wrapping grid instead of leaping across an entire row.
 const bands=[];
 for(const o of groups[0].values()){
  const band=bands.find(row=>Math.abs(row[0].y-o.y)<14);
  if(band)band.push(o);else bands.push([o])
 }
 const list=bands.sort((a,b)=>a[0].y-b[0].y).flatMap((row,i)=>row.sort((a,b)=>i%2?b.x-a.x:a.x-b.x));
 if(lengthTo(list[0])>lengthTo(list.at(-1)))list.reverse();
 return list.filter(o=>o.node!==anchor?.node).slice(0,5)
}
const visitedRows=new WeakSet();
function wander(t){
 if(pursuit&&t-pointAt>=3)pursuit=false;
 if(livingMoment(t))return;
 if(anim.action==='Side Read'){
  const dance=anim.quiet===activeAt;
  readAt=t+24;activeAt=t;
  journeyTo([task('Leap',clamp(x+facing()*size*1.13,left(),right()),floor(),null,dance?'boogie':'recover')]);return
 }
 if(anchor?.gear){
  const from=gearSpot(),dy=Math.min(floor(),from.y+size*1.38);
  return journeyTo([task('Climb',x,dy),task('Leap',clamp(x-size*1.28,left(),right()),floor())])
 }
 if(serviceRequested||!cleared&&t>=gearDue&&t-scrollAt>.3&&activePage.id==='home'&&scrollY<60)return visitGear();
 const choices=t-scrollAt<.2?[]:ledges();
 if(planned.length){
  const o=planned.shift(),pt=edgePoint(o);
  if(pt&&safeY(pt.y))return approach({...o,...pt},'row');
  planned=[]
 }
 if(afterFall&&t-scrollAt>.28){
  afterFall=false;
  const grab=choices.filter(o=>o.edge==='top'&&o.y<floor()-.68*size&&o.y>topY()+size*.09&&lengthTo(o)<size*3.6).sort((a,b)=>lengthTo(a)-lengthTo(b))[0];
  if(grab)return approach(grab,'scramble')
 }
 if(t>=readAt&&t-activeAt>7.2&&t-scrollAt>.5){
  const seat=readingSeat(choices);
  if(seat&&anchor?.node===seat.node&&lengthTo(seat)<size*.16)return startBook(anchor);
  if(seat)return approach(seat,'read')
 }
 const row=rowPath(choices);
 if(row.length&&!visitedRows.has(row[0].row)&&t-scrollAt>.33){
  visitedRows.add(row[0].row);planned=row.slice(1);return approach(row[0],'row')
 }
 if(t>=gearDue&&t-scrollAt>.52&&t-activeAt<12)return visitGear();
 serial++;
 if(row.length&&serial%4===0){planned=row.slice(1);return approach(row[0],'row')}
 if(t>=gearDue&&!cleared)return visitGear();
 const candidates=choices.filter(o=>o.node!==anchor?.node&&lengthTo(o)>size*.5);
 const score=o=>o.priority+Math.random()*2-lengthTo(o)/size*.45-(previousNode===o.node?3:0);
 for(const o of candidates)o.score=score(o);
 const best=candidates.sort((a,b)=>b.score-a.score)[0];
 if(best&&(!anchor||serial%3!==0))return approach(best);
 const px=clamp(x+facing()*size*(1.5+Math.random()*2.58),left(),right());
 if(anchor||serial%3===0||Math.abs(y-floor())>3)return journeyTo([task('Leap',px,floor())]);
 if(serial%4===0){
  const xx=x>viewportW*.5?right():left();
  return journeyTo([across(xx),task('Climb',xx,Math.max(topY(),floor()-1.74*size)),task('Leap',px,floor())])
 }
 journeyTo([across(px)])
}
function guideX(){
 const rightSide=tour?tour.onRight:manual?.onRight;
 if(!tour)return rightSide?right()-4:left()+4;
 const dock=tourBox.getBoundingClientRect();
 return clamp(rightSide?dock.right-size*.42:dock.left+size*.42,left()+3,right()-3)
}
function gather(){
 if(!size)return;
 unride();
 suspended=null;
 const tx=guideX(),ty=floor();
 if(still()){x=tx;y=ty;return}
 if(Math.abs(tx-x)<4&&Math.abs(y-ty)<4&&!anchor&&!move)return;
 const stop=task('Leap',tx,ty,null,'guide');
 if(!anchor&&Math.abs(y-ty)<2&&Math.abs(x-tx)>size*1.18)stop.kind='Run';
 if(Math.abs(tx-x)>size*1.58&&stop.kind==='Leap'){
  let pt=clamp(x+Math.sign(tx-x)*size*.64,left(),right());
  if(tour){
   const box=tourBox.getBoundingClientRect();
   pt=clamp(pt,box.left+size*.13,box.right-size*.13)
  }
  return journeyTo([task('Leap',pt,ty),task('Run',tx,ty,null,'guide')])
 }
 journeyTo([stop])
}
function travel(p,r=.146){
 if(p>1-r)return 1-travel(1-p,r);
 if(p>=r)return (p-r*.5)/(1-r);
 const v=p/r;return r*v*v*v*(1-.5*v)/(1-r)
}
function adjust(t){
 const pt=edgePoint(anchor);
 const seated=readingNow();
 const lo=topY()-(seated ? .20*size:0);
 const hi=bottom()-(seated ? .22*size:anim.action==='Slip' ? .6*size:0);
 if(!pt||!anchor.gear&&(pt.y<lo||pt.y>hi)){
  // On a large wheel delta, never place the character off-screen first.
  if(pt){y=clamp(pt.y,Math.max(lo,y-.18*size),Math.min(hi,y+.18*size))}
  rescue();return
 }
 x=pt.x;y=pt.y
}
function showRail(dest,weight=1,dir=x>viewportW/2?1:-1){
 rail.hidden=false;rail.style.left=(x+dir*size*.163-2)+'px';
 rail.style.top=(Math.min(y,dest)-.53*size)+'px';rail.style.height=(Math.abs(y-dest)+size*.55)+'px';rail.style.opacity=weight
}
function strideAt(t){
 let m=move,pt=target(m);
 if(m.world!=null)m.fy=pt.y;
 if(m.mode==='board')drawHandle();
 if(!safeTarget(m,pt)||m.world!=null&&!safeY(pt.y)){
  if(m.world!=null)y=clamp(pt.y,topY(),bottom());
  rescue();m=move;pt=target(m)
 }
 if(t<m.start&&m.rise>0){
  const prev=m.origin&&edgePoint(m.origin);
  if(prev&&safeY(prev.y)&&!m.emergency){x=m.fx=prev.x;y=m.fy=prev.y}
  return {action:m.prior.action,dir:m.prior.dir,variant:m.prior.variant,phase:1,strength:m.weight*easeIn((m.start-t)/m.rise)}
 }
 const p=clamp((t-m.start)/m.duration),jump=m.kind==='Leap',up=m.kind==='Climb';
 const a=clamp((p-(m.airborne ? .25:.201))/(m.airborne ? .517:.566));
 const dx=pt.x-m.fx,dy=pt.y-m.fy;
 const q=jump?(m.airborne?a: a-.055*Math.sin(Math.PI*2*a)):travel(p);
 const arc=4*a*(1-a);
 const peak=Math.min(Math.max(0,Math.min(m.fy,pt.y)-topY()-1),size*(m.airborne ? .19:.43+Math.min(.31,Math.abs(dx)/size*.096)));
 const h=(Math.sqrt(peak)+Math.sqrt(peak+Math.abs(dy)))**2*.25;
 x=m.fx+dx*q;y=m.fy+(jump?dy*a-h*arc:dy*q);
 if(a>=1&&jump&&m.spot){x=pt.x;y=pt.y}
 const w=easeIn(Math.min(p,1-p)/.15);
 const out={action:m.kind,phase:p,variant:m.style,dir:m.dir,strength:w,stepCycle:jump?null:steps+q*m.stride,turn:up?0:m.dir*(jump?1.04:1.31)*w,shadow:jump?1-arc:up?1-w:1};
 if(up)showRail(Math.max(m.fy,pt.y),w,m.dir);
 if(p>=1){
  steps+=m.stride;move=null;anchor=m.spot;
  if(route.length)journeyTo(route);else settle(anchor,m.mode)
 }
 return out
}
function active(t=sec()){activeAt=t}
function nearCursor(){return pointer&&Math.hypot(pointer[0]-x,pointer[1]-(y-.44*size))<size*.44}
function win(t){
 reach65=0;caught=pointer.slice();pursuit=false;planned=[];restAfter=t+3.48;cross65('cursor');
 pose('Cheer',1.66,facing(),3)
}
function chase(t){
 if(!hasAttention(t)||!pref.track||t<restAfter||caught||mission||!isFree()||readingNow()||anchor?.gear||anim.action==='Slip'&&t<next||move||t-scrollAt<.23)return;
 if(nearCursor())return win(t);
 if(t-pointAt>2.76||t-anim.start<.16)return;
 pursuit=true;planned=[];
 const px=clamp(pointer[0]+(pointer[0]>x?-1:1)*size*.174,left(),right());
 const py=clamp(pointer[1]+size*.42,topY()+1,floor());
 const dy=py-y,dx=px-x,len=Math.hypot(dx,dy);
 const nearby=ledges(true).filter(o=>gap(o,{x:px,y:py})<size*.35).sort((a,b)=>gap(a,{x:px,y:py})-gap(b,{x:px,y:py}))[0];
 if(nearby&&len<size*2.84)return approach(nearby,'chase');
 if(!nearby&&len>size*3.1&&Math.abs(y-floor())>2){
  const step=clamp(px,x-size*1.72,x+size*1.72);
  return journeyTo([task('Leap',step,floor(),null,'chase')])
 }
 if(Math.abs(dx)>size*2.4&&Math.abs(y-floor())<2&&!anchor){
  const step=clamp(px,x-size*3.68,x+size*3.68);
  return journeyTo([task('Run',step,floor(),null,'chase')])
 }
 if(dy<-size*1.52){
  if(Math.abs(dx)>size*.11){
   const baseY=y>floor()-1?floor():Math.min(floor(),y+.45*size);
   return journeyTo([task(anchor||baseY!==floor()||y<floor()-2?'Leap':'Run',px,baseY,null,'chase')])
  }
  return journeyTo([task('Climb',px,py,null,'chase')])
 }
 if(Math.abs(dx)<size*.13&&Math.abs(dy)<size*.13){restAfter=t+.32;return}
 journeyTo([task('Leap',px,py,null,'chase')])
}
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('resize',()=>{ground=null;measure();fitPanel();
 if(ride||move?.mode==='board')scrollRange=root.scrollHeight-viewportH;
 if(tour?.film){
  tour.deckTop=tourBox.getBoundingClientRect().top+3;cameraShot(tour.cut,true);cameraTick()
 }
 else if(tour){alignScene(true);gather()}else if(manual)gather()});
document.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch')return;
 tipTouch65=false;reach65=0;
 if(pointer&&e.clientX===pointer[0]&&e.clientY===pointer[1])return;
 pointer=[e.clientX,e.clientY];pointAt=sec();active(pointAt);
 if(caught&&Math.hypot(pointer[0]-caught[0],pointer[1]-caught[1])>size*.88)caught=null
},{passive:true});
document.addEventListener('pointerleave',e=>{
 if(e.pointerType==='touch')return;
 pointAt=-90;pointer=null
});
for(const k of ['keydown','pointerdown','touchstart'])document.addEventListener(k,()=>active(),{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&suspended==null)suspended=sec()});
function pauseTimers(d){
 anim.start+=d;next+=d;readAt+=d;gearDue+=d;if(move)move.start+=d
}
function slipAmount(phase){
 return easeIn((phase-.09)/.2)*(1-easeIn((phase-.615)/.32))
}
function tick(ms){
 requestAnimationFrame(tick);
 const t=sec(),chat=!panel.hidden;
 if(document.hidden||window.portfolioStudio?.open)return;
 const dt=clamp(t-lastTime,.001,.12);
 if(lastTime<0&&move?.mode==='welcome')move.start=t-.11;
 // Avoid skipping an entire jump after shader setup or an expensive repaint.
 if(lastTime>=0&&t-lastTime>.125&&move&&!tour&&!manual&&!chat&&suspended==null){
  const maxGap=move.kind==='Leap' ? .155:move.kind==='Climb' ? .39:.262;
  const lag=Math.max(0,t-Math.max(lastTime,move.start)-maxGap);
  move.start+=lag;next+=lag
 }
 lastTime=t;
 const quiet=player.open||photoViewer.open||settings.open||media()||mainHeader.classList.contains('nav-open');
 if(quiet&&tour)endTour();
 if(quiet&&speaking)hush();
 const hide=quiet||chat||pref.mode==='hide'&&!tour;
 if(walker.hidden!==hide)walker.hidden=hide;
 if(quiet||hide&&!chat){
  if(effect65)end65();
  if(suspended==null||!handle.hidden||!stageFX.hidden||!phrase.hidden){hideBeam();unride();phrase.hidden=true;rail.hidden=true;clearProps()}if(suspended==null)suspended=t;return}
 if(suspended!=null){
  if(!chat&&!tour&&!manual)pauseTimers(Math.max(0,t-suspended));
  suspended=null
 }
 if(chapterTop()+5!==roofY)measure();
 const stop=still();
 if(stop!==stillLast){stillLast=stop;if(stop){anchor=move=null;route=[];planned=[];unpin();clearProps();y=floor();pose('Idle',1)}else if(!chat&&!tour&&!manual)entrance()}
 frameNo++;
 if(tour&&effect65)end65();
 if(tour?.paused)return;
 if(reach65>t&&tipTouch65&&pointer&&isFree()&&!effect65&&!move&&!anchor?.gear&&!readingNow()&&anim.action!=='Slip'&&Math.hypot(pointer[0]-x,pointer[1]-(y-.44*size))<size*1.17){
  reach65=0;win(t)
 }
 if(effect65&&frame65(t))return;
 if(tour)updateTour(t);
 timeAudio(t);
 if(!rail.hidden&&move?.kind!=='Climb'&&!anchor?.gear)rail.hidden=true;
 const aim=!manual&&!tour&&hasAttention(t);
 const focus=chat?get('avatar').getBoundingClientRect():null;
 const fx=chat?focus.left+focus.width/2:x,fy=chat?focus.top+focus.height/2:y-size*.56;
 const dist=chat?125:Math.max(64,size*.92);
 const gain=1-Math.exp(-dt*12);
 lookX+=((aim?Math.tanh((pointer[0]-fx)/dist):0)-lookX)*gain;
 lookY+=((aim?Math.tanh((fy-pointer[1])/dist):0)-lookY)*gain;
 attentionLevel+=((aim?1:0)-attentionLevel)*gain;
 const budget=rig.api==='CPU 3D' ? .052:move||aim||anim.spec ? .011:readingNow() ? .027:.021;
 const render=t-lastDraw>=budget||anim.action==='Slip'&&t<next;
 if(chat){
  if(!render)return;
  lastDraw=t;
  const p=(t-anim.start)/anim.duration;
  const action=stop?'Idle':speaking?'Talk':p<1&&anim.action!=='Talk'?anim.action:'Listen';
  rig.draw({t:stop?0:t,action,phase:clamp(p),portrait:true,zoom:.81,speechLevel:stop?null:articulation(),accent:colours[pref.colour]||ink,turn:-.095,strength:1,lookX,lookY,attention:attentionLevel});
  return
 }
 if(ride)updateRide(t);
 if(anchor&&!move)adjust(t);
 if(travelFloor())syncGround();
 if(isFree()&&!move&&!ride){
  chase(t);
  if(!move&&t>=next)wander(t)
 }
 let opts;
 if(move)opts=strideAt(t);
 else{
  const age=t-anim.start,phase=clamp(age/anim.duration);
  const guide=!!(tour||manual);
  let action=anim.action,weight=rest(action)?seatWeight(t):easeIn(Math.min(age,anim.duration-age)/.27),dir=anim.dir;
  if(!guide&&!rest(action)&&age>=anim.duration)action='Idle';
  opts=guide?guideGesture(t):{action,dir,variant:anim.variant,phase,strength:weight,turn:0};
  if(ride)opts={action:'Balance',dir:1,turn:.16,variant:2,phase:clamp((t-ride.start)/6.9),strength:.8};
  if(stop)opts={action:'Idle',dir,variant:0,phase:0,strength:1};
  if(action==='Interact'&&anchor)opts.trick=sampleMotion(anim.spec,phase,dir);
 }
 const sitting=rest(opts.action)?opts.strength:0;
 const slipped=opts.action==='Slip'?slipAmount(opts.phase):0;
 const high=anchor?.gear||move?.gearTrip;
 x=clamp(x,left(),right());y=clamp(y,minimum()-.20*size*sitting,bottom());
 walker.classList.toggle('kb-balcony',!!tour?.film&&!move&&y<floor()-size*.4);
 const cx=x,cy=y-.386*size+sitting*.246*size+slipped*.526*size;
 const crossing=touchLayout.matches&&!high&&!ride&&!tour&&overlapsControl(controlMap(t),cx,cy-size*.38,cy+size*.35);
 walker.classList.toggle('kb-crossing',crossing);
 const bound=!high&&!tour&&!manual&&!ride&&flow()&&(!move||move.world!=null);
 if(bound&&!anchor&&!move&&ground==null)ground=y+scrollY;
 if(!bound)ground=null;
 walker.classList.toggle('kb-behind',opts.action==='Slip');
 walker.classList.toggle('kb-service',!!high);
 place(cx,cy,bound,slipped||sitting||high?0:(opts.shadow??1)*.8);
 const perched=!ride&&!anchor&&(!move||move.world!=null)&&y<floor()-3&&!manual&&!tour&&!stop;
 walker.classList.toggle('kb-rung',!!(anchor?.gear||perched));
 if(anchor?.gear)showRail(Math.min(y+size*.45,floor()),.84);
 livingFrame(t,opts,cx,cy);fx65(t,cx,cy);
 if(render){
  lastDraw=t;
  rig.draw({...opts,t:stop?0:t,speechLevel:stop?null:articulation(),attention:attentionLevel,lookX,lookY,seat:false,accent:colours[pref.colour]||ink,slipped,ledge:slipped?clamp(.5+(y-cy)/size):1,handPoint:collectHands});
 }
 if(render||!opts.trick&&opts.action!=='Slip')drawProps(opts,cx,cy,bound);
 else if(!stageFX.hidden){paintLayer.style.left=cx+'px';paintLayer.style.top=cy+'px'}
 if(tour||manual){
  if(!tour?.film&&frameNo%3===0)locateSubject();
  paintBeam(opts,cx,cy)
 }else hideBeam();
 if(!phrase.hidden)placeLine(cx,cy)
}

// Individually scored interactions. A score includes a rig gesture phrase,
// a prop motion, a hand-drawn outline, and the element it can play on.
// Positions are shoulder-relative IK goals, from low/close to high/extended.
const reaches={
 a:[.47,1.04,.27],b:[.66,1.11,.41],c:[.95,1.21,.32],
 d:[.49,1.44,.44],e:[.78,1.48,.46],f:[1.11,1.5,.28],
 g:[.54,1.76,.5],h:[.85,1.79,.48],i:[1.14,1.76,.25],
 j:[.61,2.08,.47],k:[.92,2.08,.36],l:[1.05,2.01,.23],
 m:[.7,2.32,.32],n:[.87,2.26,.21],o:[.705,1.29,.57],
 p:[.36,1.55,.51],q:[.45,1.86,.57],r:[.87,1.95,.49]
};
const scores=[];
function addScores(family,sheet){
 for(const row of sheet.trim().split('\n')){
  const [title,motion,phrase,shape]=row.split('|');
  scores.push({family,title,motion,phrase,shape})
 }
}
addScores('gear',`
Socket check|wrench|dhknklnklkh|M-8 4L-1 -3M4 -7L1 -4L4 -1L7 -4Q8 1 2 1L-5 8Q-10 10 -8 5L-1 -2Q-1 -8 4 -7
Lubricate the teeth|drip|ogjmkjhe|M0 -9Q-11 3 -4 7Q0 10 4 7Q11 3 0 -9M-4 2Q-4 5 -1 5
Magnetic screw pickup|magnet|cehlnkfcb|M-7 -8V2A7 7 0 0 0 7 2V-8H2V2A2 2 0 0 1 -2 2V-8ZM-7 -4H-2M2 -4H7
Spark plug test|spark|bhkikmke|M2 -9L-7 1H-1L-3 9L7 -2H1Z
Clock the spin|orbit|gjkliegh|M-7 0A7 7 0 1 0 7 0A7 7 0 1 0 -7 0M0 -4V1L4 3
Tighten the hub|screw|erklkrklj|M-5 -7H5L9 0L5 7H-5L-9 0ZM-3 0A3 3 0 1 0 3 0A3 3 0 1 0 -3 0
Polish the rim|wipe|cjknlijhk|M-8 -4L4 -8L8 4L-4 8ZM-3 -1L3 -3M-2 3L4 1
Tune the mixer|meter|dgkhlirh|M-8 6V-1M-4 6V-7M0 6V-3M4 6V-5M8 6V2
Test the chime|ring|agmnklhd|M-8 4Q-5 2 -5 -3Q0 -10 5 -3Q5 2 8 4ZM-2 7Q0 9 2 7
Replace a tooth|fit|aegnmlrd|M-8 -6H-2Q-4 -10 1 -9Q4 -9 3 -6H7V0Q2 -3 3 2H7V7H-8Z
Calibrate the dial|needle|pmklilno|M-9 3A9 9 0 0 1 9 3M0 3L5 -4M-6 3H-4M4 3H6
Dust out the vents|fan|chkhlnkg|M0 0Q-7 -9 1 -9Q5 -8 0 0Q9 -5 9 2Q7 7 0 0Q3 10 -4 8Q-8 6 0 0Q-9 4 -8 -3Q-7 -6 0 0
Check the battery|charge|bhjgmkie|M-9 -5H6V5H-9ZM8 -2V2M-5 -2V2M-1 -2V2M3 -2V2`);
addScores('lesson',`
Shield the safe choice|guard|befhkjfc|M0 -9L8 -6V0Q7 6 0 9Q-7 6 -8 0V-6ZM-4 0L-1 3L4 -3
Stop the scam|siren|eghicmhb|M0 -9L9 7H-9ZM0 -3V1M0 4V4.3
Stamp the credit|stamp|ogkhcecb|M0 -8A8 8 0 1 0 .01 -8M3 -3Q-4 -6 -4 0Q-4 6 3 3
Balance two rights|balance|drfhliej|M0 -8V8M-4 8H4M-7 -4H7M-6 -4L-9 2H-3ZM6 -4L3 2H9Z
Latch the padlock|lock|ehgicfe|M-6 0H6V8H-6ZM-4 0V-4A4 4 0 0 1 4 -4V0M0 3V5
Catch a suspicious link|snap|akhgffep|M-1 -3L3 -7Q9 -9 8 -3L4 1M1 3L-3 7Q-9 9 -8 3L-4 -1M-3 3L3 -3
File a report|send|bdgjlifc|M-9 -5L9 -9L3 9L-1 2ZM-1 2L9 -9
Lock away a password|key|ahifecoa|M-2 0A4 4 0 1 1 -6 -4Q-2 -4 -2 0H8V4M4 0V3
Raise a hand|lift|abehjmnj|M-6 1V-5Q-4 -7 -3 -4V-8Q-1 -10 0 -7Q1 -10 3 -7L4 -4Q6 -6 7 -3V3L3 8H-3L-9 0Z
Test the privacy screen|shutter|eglfcekj|M-9 0Q0 -11 9 0Q0 11 -9 0M-3 0A3 3 0 1 0 3 0A3 3 0 1 0 -3 0M-7 8L7 -8
Trace a digital footprint|trail|acfceob|M-4 -7Q1 -8 0 -2L-2 4Q-8 4 -7 0ZM3 -1Q8 -3 8 4L6 8H2L1 4Z
Credit the author|scribe|djrfecf|M-8 8L-6 2L5 -9L9 -5L-2 6ZM2 -6L6 -2
Return a kind message|float|aehigjn|M0 7L-8 -1Q-11 -10 0 -5Q11 -10 8 -1Z`);
addScores('chapter',`
Unfurl a bookmark|drop|qjhecoa|M-5 -8H5V8L0 4L-5 8Z
Turn the chapter leaf|fold|adfikjge|M0 -5Q-5 -8 -9 -6V6Q-4 4 0 7Q4 4 9 6V-6Q5 -8 0 -5V7
Underline the chapter|scribe|paoecff|M-7 -7V-1Q-7 6 0 5Q7 6 7 -1V-7M-8 8H8
Check the index|scan|dkgjfce|M-7 -8H6V8H-7ZM-4 -4H3M-4 0H3M-4 4H0
Measure the margin|tape|bceifef|M-9 -4H9V4H-9ZM-5 -4V0M0 -4V-1M5 -4V0
Tuck a corner|fit|hgfchco|M-7 -8H1L7 -2V8H-7ZM1 -8V-2H7
Pin a chapter marker|stamp|ajkfccb|M-5 -8H5L4 -3L7 2H-7L-4 -3ZM0 2V9
Nudge the next arrow|push|dhihifg|M-8 0H8M2 -6L8 0L2 6
Rewind a chapter|rewind|iklhdop|M-7 -3V-9M-7 -3H-1M-7 -3A8 8 0 1 1 -5 6
Sort the page stack|stack|oefegbf|M-9 -3L0 -8L9 -3L0 2ZM-9 1L0 6L9 1M-9 5L0 10L9 5
Connect two headings|bridge|aeklifo|M-8 6V0Q0 -10 8 0V6M-8 3H8M-4 -2V3M4 -2V3
Lift a chapter flag|flag|bdhmnkj|M-5 9V-9Q-1 -5 7 -8V1Q0 4 -5 0
Find the chapter number|orbit|hefikgj|M-3 -8L-5 8M5 -8L3 8M-8 -3H8M-8 3H8`);
addScores('games',`
Roll a classroom die|bounce|ahkcfcg|M-7 -7H7V7H-7ZM-4 -4H-3M0 0H1M3 4H4
Spin the colour wheel|wheel|edjikgoh|M-8 0A8 8 0 1 1 8 0A8 8 0 1 1 -8 0M-8 0H8M0 -8V8M-6 -6L6 6M6 -6L-6 6
Chase a ClassQuest point|catch|bnkifeo|M0 -9L3 -3L9 -2L5 2L6 9L0 5L-6 9L-5 2L-9 -2L-3 -3Z
Dust a detective lens|wipe|afrikfg|M4 3A6 6 0 1 0 3 4L8 9M-5 -3L-3 -5
Knock on a door|knock|dhfhfhc|M-6 8V-8H6V8M-8 8H8M2 0H3
Peek inside Mystery Box|lid|boeghkn|M-8 -3H8V7H-8ZM-9 -7H9V-3H-9ZM0 -7V7
Dash to the finish|trail|aofiflc|M-7 9V-9H7V2H-7M-2 -9V2M2 -9V2M-7 -4H7
Draw a CyberTown skyline|skyline|bckefjc|M-9 7V-3H-4V7M-4 -1V-8H3V7M3 1H9V7H-9
Surf a safety wave|wave|dfehikf|M-9 5Q0 9 8 1Q-2 3 3 -4Q-3 -9 -9 5
Catch a scam ticket|snap|fkjhgdp|M-9 -6H9V-2Q4 0 9 2V6H-9V2Q-4 0 -9 -2ZM2 -4V-2M2 2V4
Plug in a controller|key|aegehip|M-9 6L-7 -5Q0 -7 7 -5L9 6L6 7L3 3H-3L-6 7ZM-6 -1H-2M-4 -3V1M4 0H5
Wind up the timer|needle|agklkhf|M-7 1A7 7 0 1 1 7 1A7 7 0 1 1 -7 1M0 1L4 -3M-3 -9H3
Bank a bonus coin|slot|djmkceo|M-7 0A7 7 0 1 1 7 0A7 7 0 1 1 -7 0M-1 -4H1V4M-2 4H3`);
addScores('studio',`
Frame the photograph|frame|cgknifb|M-8 -3V-8H-3M3 -8H8V-3M8 3V8H3M-3 8H-8V3
Snap a kit display photo|shutter|aghirgf|M-9 -5H-4L-2 -8H2L4 -5H9V7H-9ZM-4 1A4 4 0 1 0 4 1A4 4 0 1 0 -4 1
Level the picture|balance|eifhkfg|M-9 -3H9V3H-9ZM-3 -3V3M3 -3V3M-1 0H1
Polish the portrait glass|wipe|ehklfoe|M-7 -6L2 -8L8 -1L4 8L-7 5ZM0 -5V2M-3 -2H3
Adjust the spotlight|beam|cfrmkie|M-8 -5L-2 -9L3 -2L-3 2ZM3 0L8 2M1 3L5 8M-2 4L-1 8
Stretch a filmstrip|tape|goeihil|M-9 -6H9V6H-9ZM-9 -3H9M-9 3H9M-5 -6V-3M5 3V6M0 -3V3
Call the take|lid|brlikfe|M-8 -2H8V8H-8ZM-8 -2L-9 -6L7 -9L8 -5ZM-4 -6L-1 -3M1 -7L4 -5
Rewind the camera reel|rewind|klihebd|M7 -6L0 0L7 6ZM0 -6L-7 0L0 6Z
Clip the photo to the line|lock|eklrceh|M-6 -8H6V-4L3 -1V7H-3V-1L-6 -4ZM0 -4V8
Hang a soft light|lamp|amnkgje|M0 -9V-6M-4 3Q-9 -7 0 -6Q9 -7 4 3L2 6H-2ZM-2 9H2
Straighten the tripod|fit|omrlcfe|M-6 -8H6V-2H-6ZM0 -2V8M0 -2L-7 8M0 -2L7 8
Expose a tiny print|drop|nmilhdb|M-7 -9H7V9H-7ZM-4 -6H4V2H-4ZM-4 2L0 -3L4 2
Set the focus ring|orbit|grkilfg|M-9 0H-4M4 0H9M0 -9V-4M0 4V9M-6 0A6 6 0 0 0 6 0A6 6 0 0 0 -6 0`);
addScores('tools',`
Pull down the slide screen|drop|mnjheab|M-9 -6H9V5H-9ZM0 5V9M-3 9H3M-9 -8H9
Start the projector|beam|obehrki|M-9 -5H9V5H-9ZM2 0A2 2 0 1 0 6 0A2 2 0 1 0 2 0M-6 -2V2M-3 -2V2
Flip the handout|fold|peijnro|M-7 -8H7V8H-7ZM-4 -4H4M-4 -1H4M-4 2H1
Staple the worksheets|knock|gefcefcb|M-9 6H8L7 2H-6L8 -4L6 -7L-8 -2Z
Sharpen a pencil|screw|dghfhifo|M-8 -2H3L9 1L3 4H-8ZM3 -2V4M-5 -2V4
Set the lesson calendar|stamp|pgricbd|M-8 -6H8V8H-8ZM-8 -2H8M-4 -9V-4M4 -9V-4M-4 2L0 5L4 1
Attach a paper clip|lock|dgkehfo|M-7 2L2 -7Q10 -10 7 -2L0 5Q-7 10 -7 2M-4 3L3 -4
Mark the objective|needle|ahrfjic|M-7 0A7 7 0 1 1 7 0A7 7 0 1 1 -7 0M0 0L8 -8M4 -8V-4H8
Place the video marker|slot|bjrmfeo|M-6 -8L8 0L-6 8Z
Fan out resource tabs|fan|pfikelg|M-4 8L-9 -4L-3 -7L0 0V-9H7V8ZM-4 4L4 -2
Test the speaker|ring|gjghihd|M-9 -3H-5L0 -8V8L-5 3H-9ZM4 -4Q8 0 4 4M7 -7Q13 0 7 7
Align bullet points|stack|dehfoeh|M-8 -5H-7M-8 0H-7M-8 5H-7M-3 -5H8M-3 0H7M-3 5H5
Load the folder|lid|ghejlfc|M-8 6V-7H-2L1 -4H8V6ZM-8 6L-6 -1H9L7 6`);
addScores('study',`
Chart the progress|skyline|ahefjki|M-8 7V-7M-8 7H9M-5 3L-1 -1L2 1L8 -6
Inspect a source|scan|hnlifed|M-8 -7H4V-3M-8 -7V7H0M-5 -3H-2M-1 1A4 4 0 1 0 7 1A4 4 0 1 0 -1 1M6 4L9 8
Circle a finding|orbit|pblkjec|M-9 0Q-9 -6 0 -6Q9 -6 9 0Q9 6 0 6Q-9 6 -9 0M-3 0L-1 2L4 -2
Connect the evidence|bridge|cekmlib|M-8 4L-1 -5L8 4M-9 4H-6V7H-9ZM6 4H9V7H6ZM-3 -8H0V-5H-3Z
Split a fraction|balance|bgicjfe|M-6 8L6 -8M-6 -7H-4V-3M2 3Q6 0 6 3L2 8H7
Highlight a sentence|scribe|abefiec|M-8 7H8M-6 3L-3 -2L5 -8L8 -5L0 2Z
Sort the references|stack|hiefece|M-7 -6H0M-7 -2H0M-7 2H0M-7 6H0M5 -7V7M2 4L5 7L8 4
Unpack a quotation|fold|gielfbd|M-7 2H-3V-4H-8V2L-5 6M3 2H7V-4H2V2L5 6
Patch the timeline|fit|bcihiec|M-9 0H9M-6 -3V3M0 -6V6M6 -3V3
Solicit a reflection|float|oeghkir|M-9 -6H9V5H-2L-6 9V5H-9ZM-5 -1H-4M0 -1H1M5 -1H6
Place the conclusion seal|stamp|qhkbcoe|M0 -9L6 -6V0L0 3L-6 0V-6ZM-4 1L-6 9L0 5L6 9L4 1
File a footnote|slot|kfgecob|M-8 -7H0V1H-8ZM4 -7H6V-2M-8 5H8M-8 8H3
Check the attendance tally|meter|ckfejgf|M-6 -7V7M-2 -7V7M2 -7V7M6 -7V7M-9 5L9 -5`);
addScores('home',`
Light the circuit|spark|aehflik|M-9 3H-4L0 -3H5M5 -6H9V-2H5ZM-9 2V5H-6V2Z
Send a paper plane|send|adgklnj|M-9 -3L9 -8L2 8L-1 1ZM-1 1L5 -4M-1 1L-4 6
Inflate a welcome balloon|lift|bodekmm|M0 3Q-10 -1 -5 -7Q0 -11 5 -7Q10 -1 0 3L-2 5H2L0 3M0 5L2 9
Catch a shooting star|catch|mklicop|M-9 7L-2 2M-8 2L-3 -1M3 -9L5 -4L9 -3L5 0L5 5L1 2L-3 3L-2 -2L-4 -6L1 -5Z
Ping the home beacon|ring|eokrhig|M0 8V1L-5 -3M0 1L5 -3M-7 -6Q-11 -1 -6 3M7 -6Q11 -1 6 3
Bounce the down arrow|bounce|ejfckfc|M0 -8V7M-7 0L0 7L7 0
Polish the play button|wipe|dhficrk|M-9 0A9 9 0 1 0 9 0A9 9 0 1 0 -9 0M-2 -4L4 0L-2 4Z
Seal the portfolio|lock|pmhfecb|M-9 -5H9V7H-9ZM-4 -5V-8H4V-5M-9 -1L0 2L9 -1M-1 0H1V4H-1Z
Raise a tiny antenna|lamp|adkhmnl|M-6 8H6M0 8V-4M-2 -5A2 2 0 1 0 2 -5A2 2 0 1 0 -2 -5M-6 -8L-7 -3M6 -8L7 -3
Project the home outline|frame|bekmifc|M-9 0L0 -8L9 0M-6 -2V7H6V-2M-2 7V2H2V7
Route a visitor|trail|bihejgl|M-8 7Q-9 0 -3 0H3Q8 0 8 -6M4 -3L8 -7L10 -2M-9 6H-6V9H-9Z
Wake the gallery|shutter|pgkjlfh|M-9 -5H9V7H-9ZM-9 4L-3 -1L0 3L4 0L9 5M-5 -2H-4
Check the connection|charge|ajhkflh|M-9 -3Q0 -12 9 -3M-6 1Q0 -5 6 1M-3 5Q0 1 3 5M0 8V8.4`);
const handData={};
const collectHands=(d,h,v)=>{handData[d]=[h,v]};
const stageFX=document.createElement('div'),paintLayer=document.createElement('canvas');
stageFX.id='kb-effects';stageFX.hidden=true;stageFX.setAttribute('aria-hidden','true');stageFX.append(paintLayer);document.body.append(stageFX);
paintLayer.width=paintLayer.height=584;
const pen=paintLayer.getContext('2d');
const queues=new Map();
function beginInteraction(spot,requested){
 let opts=scores.filter(o=>o.family===spot.family);
 let picked=opts.find(s=>s.title===requested);
 if(!queues.get(spot.family)?.length){
  const list=opts.slice();
  for(let i=list.length-1;i;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
  queues.set(spot.family,list)
 }
 const queue=queues.get(spot.family);
 if(!picked&&spot.family==='lesson'&&spot.node.matches('.l1,.l2,.l3,.l4')){
  const kind=Number(spot.node.className.match(/\bl([1-4])\b/)?.[1]);
  if(queue.includes(opts[kind-1]))picked=opts[kind-1]
 }
 if(!picked&&spot.family==='games'){
  const item=spot.node.dataset.play||'';
  const matcher=[/roll/,/wheel/,/classquest/,/detective/,/knock/,/mystery/,/hallway|dash/,/cyber/,/surf/,/scam/];
  const game=opts[matcher.findIndex(re=>re.test(item))];
  if(queue.includes(game))picked=game
 }
 const spec=picked||queue[0];
 if(queue.includes(spec))queue.splice(queue.indexOf(spec),1);
 pose('Interact',(spot.gear?3.9:2.14+spec.phrase.length*.091)*Math.min(1.14,pace()),spot.dir,0);
 anim.spec=spec
}
function sampleMotion(spec,p,dir){
 const {phrase,motion}=spec;
 const q=clamp((p-.09)/.82),v=q*(phrase.length-1),k=Math.floor(v),u=easeIn(v-k);
 const a=reaches[phrase[k]],b=reaches[phrase[Math.min(k+1,phrase.length-1)]];
 const [width,height,depth]=a.map((x,j)=>x+(b[j]-x)*u);
 const swing=Math.sin(q*Math.PI),extend=clamp((width-.43)/.78),low=clamp((1.64-height)*1.47);
 const striking=['knock','stamp','spark','fit','slot','bounce'].includes(motion);
 const wide=['balance','frame','tape','bridge','fan'].includes(motion);
 const knee=low*(striking ? .23:.145)+.02*swing;
 const lean=.105*extend-.037*Math.sin(v*2.31),fold=.24*low+.02;
 return {width,height,depth,extend,knee,lean,fold,twist:extend*.126-.025,heel:.24*swing*extend,
 pitch:(1.76-height)*.42+.05,tilt:.082*Math.sin(6*q),open:.23*swing,smile:easeIn((p-.66)*5),brow:.09*extend,
 otherX:wide?width:.49+.28*low,otherY:wide?height:1.18+.23*Math.cos(q*7)+.18*low,grip:['wrench','scribe','knock','screw','tape','key'].includes(motion) ? .76:.18}
}
function clearProps(){
 stageFX.hidden=true;canvas.style.clipPath='';walker.classList.remove('kb-behind');gear.classList.remove('kb-turning');gear.style.removeProperty('--tool-angle');walker.classList.remove('kb-lip')
}
function drawProps(o,cx,cy,bound){
 walker.classList.toggle('kb-lip',!!anchor?.lip);
 if(!o.trick&&o.action!=='Slip'||!anchor||!panel.hidden){if(!stageFX.hidden)clearProps();return}
 const s=size,ctx=pen,d=o.dir;
 const side=handData[d]||[d*.2,-.08],hx=side[0]*s,hy=side[1]*s;
 const p=o.phase,q=clamp((p-.105)/.79),v=Math.sin(q*Math.PI),A=Math.PI*2*q;
 const w=Math.min(1,s/109),radius=s*.106;
 const color=colours[pref.colour]||ink,gold='#ffdf82',white='#f1fdff';
 stageFX.hidden=false;
 const box=s*1.92;
 paintLayer.style.width=paintLayer.style.height=box+'px';
 paintLayer.style.left=cx+'px';paintLayer.style.top=cy+'px';
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,584,584);
 ctx.translate(292,292);ctx.scale(584/box,584/box);
 ctx.lineCap='round';ctx.lineJoin='round';
 function stroke(path,c=color,b=1.8){
  ctx.strokeStyle=c;ctx.lineWidth=b*w;ctx.stroke(path)
 }
 function line2(a,b,c,e,col=color,width=1.6){
  const path=new Path2D();path.moveTo(a,b);path.lineTo(c,e);stroke(path,col,width)
 }
 function ring(h,k,r,c=color,b=1.5,start=0,end=2*Math.PI){
  const z=new Path2D();z.arc(h,k,Math.abs(r),start,end);stroke(z,c,b)
 }
 function dot(h,k,r,c=white){ctx.beginPath();ctx.arc(h,k,Math.abs(r),0,Math.PI*2);ctx.fillStyle=c;ctx.fill()}
 function flecks(h,k,n=5,phase=q){
  const g=phase%1;ctx.save();ctx.globalAlpha*=Math.sin(Math.PI*g);
  for(let i=0;i<n;i++){
   const angle=i*6.283/n+phase/2,b=radius*(.82+g*.9);
   line2(h+b*Math.cos(angle),k+b*Math.sin(angle),h+b*1.21*Math.cos(angle),k+b*1.21*Math.sin(angle),i%2?gold:white,1.65)
  }ctx.restore()
 }
 const lip=y-cy;
 if(o.action==='Slip'){
  ctx.globalAlpha=easeIn((p-.13)/.12)*easeIn((.87-p)/.14);
  if(p>.26&&p<.55)flecks(hx,lip,4,(p-.26)/.29);
  if(p>.18&&p<.47){const b=(p-.18)/.29;line2(-13,-s*.42-b*7,-16,-s*.483-b*7,gold,2.6);dot(-12,-s*.391-b*7,1.7,gold)}

  return
 }
 const spec=anim.spec,kind=spec.motion;
 const r=anchor.node.getBoundingClientRect();
 const tx=anchor.gear?r.left+r.width/2-cx:clamp(d*s*.28,r.left-cx+5,r.right-cx-5);
 const ty=anchor.gear?r.top+r.height/2-cy:lip;
 const amount=easeIn((p-.06)/.14)*easeIn((.96-p)/.13);
 ctx.globalAlpha=amount;
 if(anchor.gear){
  gear.classList.add('kb-turning');
  gear.style.setProperty('--tool-angle',(kind==='wrench'?Math.sin(3*A)*26:Math.sin(A)*14)+'deg')
 }else{
  ctx.save();ctx.shadowColor=color;ctx.shadowBlur=13;
  const spread=s*(.124+.11*v);
  line2(Math.max(r.left-cx,tx-spread),ty,Math.min(r.right-cx,tx+spread),ty,color,2.3);
  ctx.restore()
 }
 if(kind==='wrench'){
  const angle=Math.atan2(ty-hy,tx-hx);
  const unit=clamp(s/140,.81,2.1);
  const length=Math.max(7,Math.hypot(ty-hy,tx-hx)/unit-8);
  ctx.save();ctx.translate(hx,hy);ctx.rotate(angle);ctx.scale(unit,unit);
  line2(-4,0,length,0,'#101633',8);line2(-4,0,length,0,'#afdaff',5.3);line2(-2,-.8,length*.58,-.8,white,1.4);
  ctx.save();ctx.translate(length+5,0);ctx.rotate(.37*Math.sin(A*3));
  const jaw=new Path2D('M6 -6 L0 -4 L-3 -1 L-2 3 L1 4 L7 2 Q5 10 -3 8 Q-11 6 -9 -3 Q-7 -12 6 -6Z');
  ctx.fillStyle='#ddefff';ctx.fill(jaw);stroke(jaw,'#111c37',1.55);
  line2(-7,-1,-6,3,color,1.5);ctx.restore();
  dot(-2,0,4,'#1e345d');dot(-2,0,2,color);ctx.restore();
  flecks(tx,ty,6,q*3);return
 }
 let h=hx+d*radius*.82,k=hy-radius*.45,angle=0,scale=1,squash=1;
 const fromX=h,fromY=k;
 function travel(b,lift=0){const f=clamp(b);h=fromX+(tx-fromX)*f;k=fromY+(ty-fromY)*f-lift*4*f*(1-f)}
 function stamp(h,k,sc=1,a=0,sy=1,glow=color){
  ctx.save();ctx.translate(h,k);ctx.rotate(a);ctx.scale(radius/10*sc,radius/10*sc*sy);
  if(!spec.outline)spec.outline=new Path2D(spec.shape);
  ctx.fillStyle='#0c153be8';ctx.fill(spec.outline);
  stroke(spec.outline,'#081433',3.5);stroke(spec.outline,glow,1.75);ctx.restore()
 }
 // The prop is emitted from the projected glove. The destination is always
 // recalculated from the real target, including transforms during a hover.
 const t=easeIn((q-.13)/.67),wave=Math.sin(A),beat=(q*3)%1;
 switch(kind){
 case 'drip':travel((q*2)%1);squash=1+.22*wave;ring(tx,ty,12*beat);break;
 case 'magnet':angle=2.9+.42*wave;for(let i=1;i<=3;i++)dot(tx+(h-tx)*i*v/3,ty+(k-ty)*i*v/3,2.4,gold);break;
 case 'spark':travel(.31);line2(h,k,tx+5*wave,(ty+k)/2);line2(tx+5*wave,(ty+k)/2,tx,ty);flecks(tx,ty,5,3*q);break;
 case 'orbit':travel(.67);h+=radius*1.4*Math.cos(A);k+=radius*wave;angle=A*.21;break;
 case 'screw':travel(t);angle=A*2.45;ring(h,k,radius*1.4,gold,1.6,A,A+3);break;
 case 'wipe':travel(.72);h+=radius*Math.sin(3*A);k+=radius*.58*Math.cos(A*2);flecks(h-d*radius,k,4,q*3);break;
 case 'meter':travel(.58);squash=1+.35*Math.sin(4*A);for(let i=-3;i<4;i++)line2(tx+i*4,ty,tx+i*4,ty-8-6*Math.sin(i+3*A),i===0?gold:color,2);break;
 case 'ring':angle=.43*Math.sin(A*3);ring(h,k,radius*(1+beat),color,1.1);ring(tx,ty,beat*13,gold);break;
 case 'fit':travel(t,s*.11);angle=(1-t)*1.68;if(t>.89)flecks(tx,ty,6,3*q);break;
 case 'needle':travel(.54);line2(h,k,h+Math.sin(2*A)*radius,k-radius,gold,2);break;
 case 'fan':angle=3*A;for(let i=0;i<3;i++){const n=(q*2+i/3)%1;line2(h+n*(tx-h)-6,k+n*(ty-k),h+n*(tx-h)+6,k+n*(ty-k),white,1.1)}break;
 case 'charge':travel(.62);for(let i=0;i<4*t;i++)dot(h-8+i*5,k,2,gold);break;
 case 'guard':travel(.55);scale=.84+.49*v;ring(h,k,1.27*radius,white,1.5,-2.5,-2.5+5*t);break;
 case 'siren':travel(.44);h+=3*Math.sin(5*A);flecks(h,k,8,q*3);break;
 case 'stamp':travel(easeIn((q-.31)/.23));scale=1+.28*Math.cos(A);if(q>.55)ring(tx,ty,2+radius*(q-.55)*3,gold);break;
 case 'balance':travel(.5);angle=.49*wave;line2(h,k,tx,ty,gold);break;
 case 'send':travel(t,s*.24);angle=Math.atan2(ty-k,tx-h)-.72;line2(h,k,fromX,fromY,white,1);break;
 case 'snap':travel(1-easeIn(q));angle=-wave;flecks(h,k,4,q*2);break;
 case 'lock':travel(t);k-=radius*.48;if(t>.8)ring(tx,ty,9+3*wave,gold);break;
 case 'key':travel(t*.9);angle=d*(.62-t*.87);squash=1-.68*Math.sin(2*A)**2;break;
 case 'lift':travel(1-t);k-=s*.17*t;line2(h,k,hx,hy,white,1);break;
 case 'shutter':travel(.55);squash=1-.88*Math.sin(2*A)**12;flecks(h,k,6,q*2);break;
 case 'trail':for(let i=0;i<5;i++){travel(i/5);if(t>i/5)stamp(h+d*4*(i%2),k,.38,1.3*d)}travel(t);scale=.6;break;
 case 'scribe':travel(.78);h+=(q-.5)*s*.34;angle=-.52+.19*Math.sin(4*A);line2(tx-.17*s,ty,tx+s*.34*(q-.5),ty,gold,2.5);break;
 case 'float':travel(1-t);k-=.22*s*t;h+=radius*wave;angle=wave*.33;break;
 case 'drop':travel(t*t);h+=radius*wave*(1-t);squash=1+.22*wave;break;
 case 'fold':travel(.46);angle=.31*wave;stamp(h,k,1,angle,1,white);scale=Math.max(.12,Math.abs(Math.cos(A)));break;
 case 'scan':travel(.58);line2(h-radius*1.4,k+wave*radius,h+radius*1.4,k+wave*radius,gold,2);break;
 case 'tape':travel(.53);scale=.6+.85*v;squash=1/scale;line2(hx,hy,h,k);break;
 case 'push':travel(easeIn(beat));h+=.07*d*s;scale=1-.55*beat;break;
 case 'rewind':travel(.61);angle=-A;ring(h,k,radius*1.12,white,1,-A,-A+3);break;
 case 'stack':travel(.7);for(let i=0;i<3;i++)if(q>i*.22)stamp(tx,ty-i*6,.66);k-=radius*v;break;
 case 'bridge':travel(.6);for(let i=0;i<=10*t;i++)dot(hx+(tx-hx)*i/10,hy+(ty-hy)*i/10-22*Math.sin(i*.314),1.65);break;
 case 'flag':travel(.79);k-=radius*v;squash=.9+.17*Math.sin(A*3);line2(h,k,tx,ty);break;
 case 'bounce':travel(q);k-=Math.abs(Math.sin(A*1.5))*radius*1.48;angle=A;break;
 case 'wheel':travel(.65);angle=10*(1-(1-q)**3);dot(h,k-radius*1.1,2.6,gold);break;
 case 'catch':travel(1-t,radius*2.1);angle=-A;scale=.76+.31*v;break;
 case 'knock':travel(1-Math.abs(Math.sin(A*1.5))*.55);flecks(tx,ty,5,beat);break;
 case 'lid':travel(.72);k-=radius*v;angle=-.53*v;flecks(tx,ty,4,q);break;
 case 'skyline':travel(.66);for(let i=0;i<5;i++){const n=easeIn(q*6-i);line2(tx-12+i*6,ty,tx-12+i*6,ty-n*(6+3*i),white,3)}break;
 case 'wave':travel(.51);angle=wave*.57;for(let i=-4;i<5;i++)dot(tx+4*i,ty+3*Math.sin(i+2*A),1.55);break;
 case 'slot':travel(t);scale=Math.max(.16,Math.abs(Math.cos(A)));line2(tx-11,ty,tx+11,ty,gold,3);break;
 case 'frame':travel(.54);scale=.92+v*.58;line2(hx,hy,h,k);break;
 case 'beam':travel(.24);angle=.47*wave;line2(h,k,tx-9-7*wave,ty);line2(h,k,tx+9+7*wave,ty);break;
 case 'lamp':travel(.58);k-=radius*v;line2(h,k,hx,hy);flecks(h,k,7,q*2);break
 }
 if(kind!=='trail'&&kind!=='stamp'&&kind!=='fit'){ctx.save();ctx.globalAlpha*=.48;ctx.setLineDash([2,4]);line2(h,k,tx,ty,color,1.15);ctx.restore()}
 stamp(h,k,scale,angle,squash,kind==='siren'||kind==='spark'||kind==='lamp'?gold:color)
}

// Route only explicit requests through the site's existing preference controls.
// Resolve the whole request before changing anything. No arbitrary selectors.
let serviceRequested=false,confirmTimer=0;
function adjustPreferences(raw){
 clearTimeout(confirmTimer);
 // Resolve named volume controls before stripping a greeting such as "KelloBot, ...".
 let q=raw.toLowerCase().replace(/['’]/g,'').trim()
  .replace(/\b(?:kello ?bots?|kb|your|companion(?:s)?)\s+(?:voice\s+)?volume\b/g,'voice volume')
  .replace(/\bvolume\s+(?:of|for|on)\s+(?:the\s+)?(?:kello ?bot|kb|your voice|companion)\b/g,'voice volume')
  .replace(/\b(mute|unmute|silence)\s+(?:kello ?bot|kb|yourself)\s*(?=$|[.!?;,]|\b(?:please|and|then)\b)/g,'$1 voice ')
  .replace(/\b(kello ?bots?|please|can you|could you|would you|for me|i want you to)\b/g,' ').replace(/[?!.,;]+$/g,'').trim();
 if(/\b(dont|do not|never|without|should i|if i|what if|how|why|which|what|who|where|when|did|does|is there|explain|tell me)\b/.test(q))return false;
 const change=/\b(enable|disable|increase|decrease|mute|unmute|stop|start|turn|play|set|put|switch|change|raise|lower|reduce|adjust|make|use|reset|restore|silence|quiet(er)?|louder|softer|smaller|bigger|larger|show|hide|pause|resume|follow|chase|track|boost|exit|enter|go into|off|on)\b/.test(q);
 if(!change&&!/^((background )?music|voice volume|volume|sound|hover|click|pitch|effects|animations?|motion|reading mode|your lights)\b/.test(q))return false;
 if(!/\b(music|song|track|sound[s]?|audio|sfx|effects?|volume|louder|quieter|hover|clicks?|pitch|lights?|colou?r|voice|narration|narrator|read aloud|listen buttons?|reading mode|reader|text size|font|text|appearance|animation[s]?|motion|pointer|cursor|mouse|personality|movement|size|smaller|bigger|larger|yourself|companion|mute|unmute|pulse|lounge|orbit|drift|tide|prism|arcade|bamboo|ripple|voltage|h[1-8]|c[1-8])\b/.test(q))return false;
 if(!change&& !/\d|pulse|lounge|orbit|drift|tide|prism|arcade|bamboo|ripple|voltage|echo/.test(q))return false;
 const levels=siteSound.levels(),pending=[];
 const operation=(desc,run)=>pending.push({desc,run});
 const input=(n,v)=>{if(n.type==='checkbox')n.checked=v;else n.value=v;n.dispatchEvent(new Event('input',{bubbles:true}))};
 const preference=(k,v,label)=>operation(label,()=>input(get(k),v));
 const toggle=(n,v,label)=>operation(label,()=>{if(n.checked!==v)n.click()});
 const radio=(name,value,label)=>operation(label,()=>{const n=all('input',settings).find(r=>r.name===name&&r.value===value);if(n&&!n.checked)n.click()});
 const pick=(s,values)=>values.find(k=>new RegExp('\\b'+k.toLowerCase()+'\\b').test(s));
 let badLevel=false;
 q=q.replace(/\b(hover|click) and (hover|click)(?: sounds?)? (off|on)\b/,'$1 $3 and $2 $3')
    .replace(/\b(off|on) (?:the )?(hover|click) and (hover|click)(?: sounds?)?\b/,'$2 $1 and $3 $1');
 const phrases=q.split(/\s*(?:,|;|\band then\b|\bthen\b|\band\b|&)\s*/).filter(Boolean);
 for(let s of phrases){
  s=s.replace(/\s+/g,' ').trim();
  const start=pending.length;
  const off=/\b(off|disable|mute|silence|pause|hide|exit|stop|no)\b/.test(s);
  const on=/\b(on|enable|unmute|show|resume|enter|start|play|follow|chase|track|use|go into)\b/.test(s);
  const decrease=/\b(down|decrease|lower|reduce|quieter|smaller|softer|less)\b/.test(s);
  const raise=/\b(up|raise|increase|higher|more|larger|bigger|louder|boost)\b/.test(s);
  const val=s.match(/(?:^|\s)([+-]?\d+)(?:%|\b)/),num=val?Number(val[1]):null;
  const level=(base,step=10)=>/\b(half|halfway)\b/.test(s)?50:/\b(full|max|maximum)\b/.test(s)?100:num!==null&&!/\bby\b/.test(s)?num:base+(decrease?-1:1)*(num??step);
  const volume=(k,label)=>{
   const kb=k==='voice',n=kb?get('volume'):el(k+'-level');
   const v=level(kb?pref.volume:levels[k+'Level']);
   if(v<0||v>100){badLevel=true;return}
   operation(label+' at '+v+'%',()=>input(n,v))
  };
  const hasLevel=num!==null||decrease||raise||/\b(half|halfway|max|maximum|full)\b/.test(s);
  const styleMusic=pick(s,['Pulse','Drift','Lounge','Tide','Orbit']),styleFx=pick(s,['Prism','Voltage','Arcade','Bamboo','Ripple']);
  if(/\b(reset|restore)\b/.test(s)){
   const id=/pitch|tones?|hover|click/.test(s)?'reset-tones':/sound|audio|music|mixer/.test(s)?'reset-sound':/appearance|display/.test(s)?'reset-appearance':/companion|your settings/.test(s)?'kb-reset':'';
   if(id)operation('Defaults restored',()=>el(id).click())
  }else if(/reading mode|reader mode|appearance to reading/.test(s)){
   operation('Reading mode '+(off?'off':'on'),()=>applyAppearance(!off))
  }else if(/\b(text|font|reader)\b/.test(s)&&hasLevel){
   const v=level(textStep*10+100);
   if(v>=90&&v<=130&&v%10===0)operation('Reading text at '+v+'%',()=>{if(!readingMode)applyAppearance(true);preservePlace(()=>{textStep=(v-100)/10})})
  }else if(/\b(motion|animation[s]?)\b/.test(s)&&!/your|companion/.test(s)){
   const speed=off?'off':/reduc|less|short|low/.test(s)?'reduced':on||/full|normal/.test(s)?'full':null;
   if(speed)operation('Page motion set to '+speed,()=>{motion=speed;all('[name=motion]',settings).forEach(n=>n.checked=n.value===speed);applyAppearance(false)})
  }else if(/\b(cursor|pointer|mouse)\b/.test(s)){
   if(off||on)preference('track',!off,'Cursor chase '+(off?'off':'on'))
  }else if(/(your|companion|yourself|you |you$|personality|movement|lights?|size)/.test(s)&&!/volume|music|voice|audio|sound|hover|click|narrat|pitch/.test(s)){
   const light=pick(s,['Ice','Violet','Rose','Lime','Gold','Match chapter'])||({blue:'Ice',cyan:'Ice',purple:'Violet',pink:'Rose',green:'Lime',yellow:'Gold',default:'Match chapter'})[s.split(' ').at(-1)];
   const style=pick(s,['Friendly','Playful','Quiet']),rate=pick(s,['Occasional','Regular','Often']);
   const scale=pick(s,['Small','Medium','Large'])||(/smaller/.test(s)?'Small':/bigger|larger/.test(s)?'Large':'');
   if(light)preference('colour',light,'Lights set to '+light);
   else if(style)preference('style',style,'Personality set to '+style);
   else if(rate)preference('rate',rate,'Movement set to '+rate);
   else if(scale)preference('size',scale,'Size set to '+scale);
   else if(off||on)preference('mode',off?(/hide/.test(s)?'hide':'pause'):'roam',off?'Companion movement paused':'Exploring again')
  }else if(/pitch/.test(s)){
   if(/rising|rise|rapid|dynamic|adaptive/.test(s)&&(off||on))toggle(el('tone-rise'),!off,'Rising pitch '+(off?'off':'on'));
   else if(hasLevel){
    const value=level(levels.pitch,1);
    if(value>=-4&&value<=5)operation('Pitch set to '+value,()=>{for(let i=0;i<9&&siteSound.levels().pitch!==value;i++)el(siteSound.levels().pitch<value?'tone-higher':'tone-lower').click()})
   }
  }else if(/\b(hover|clicks?|h[1-8]|c[1-8])\b/.test(s)){
   const k=/\b(hover|h[1-8])\b/.test(s)?'hover':'click',label=k==='hover'?'Hover':'Click';
   const tones=['glint','air','dot','dew','drift','frost','veil','echo'];
   const index=s.match(/\b[hc]([1-8])\b/)?.[1]||tones.indexOf(pick(s,tones))+1;
   if(index&&!off){const code=k[0].toUpperCase()+index;radio('tone-'+k,code,label+' set to '+code);toggle(el('sound-'+k),true,label+' on')}
   else if(off||on)toggle(el('sound-'+k),!off,label+(off?' off':' on'));
   if(hasLevel)volume(k,label)
  }else if(styleMusic||styleFx||/\b(music|song|sfx|effects?|soundtrack)\b/.test(s)){
   const fx=!!styleFx||/\b(sfx|effects?)\b/.test(s),k=fx?'effects':'music',label=fx?'Effects':'Music';
   const style=fx?styleFx:styleMusic;
   const pool=fx?['prism','voltage','arcade','bamboo','ripple']:['pulse','drift','lounge','tide','orbit'];
   const cycle=!style&&!hasLevel&&/^(?:change|switch|next|different|another|play)(?: the| my| to| a| another| different| background)* (?:music|song|track|sound effects?)$/.test(s);
   const choice=cycle?pool[(pool.indexOf(levels[k])+1)%pool.length]:off?'off':style?.toLowerCase()||(on&&levels[k]==='off'?(fx?'prism':'pulse'):null);
   if(choice)radio('sound-'+k,choice,label+' set to '+choice[0].toUpperCase()+choice.slice(1));
   if(hasLevel)volume(k,label);
   else if(on&&!off&&!style&&!choice)radio('sound-'+k,levels[k],label+' on')
  }else if(/voice|narrat|listen button|read aloud/.test(s)){
   if(hasLevel)volume('voice','KelloBot volume');
   else if(on||off){
    if(/listen button|read aloud|site narration/.test(s))operation('Listen buttons '+(off?'off':'on'),()=>preservePlace(()=>setListening(!off,true)));
    else preference('voice',!off,'Chat narration '+(off?'off':'on'))
   }
  }else if(/mute|volume|audio|sound|louder|quieter/.test(s)){
   if(hasLevel)volume('site','Site volume');
   else if(off||on)operation(off?'Site muted':'Site unmuted',()=>{if(siteSound.levels().muted!==off)el('sound-mute').click()})
  }
  if(badLevel){answer('Volume runs from 0% to 100%. Nothing changed.');return true}
  if(pending.length===start){
   if(start||/\b(set|switch|turn|adjust|change|increase|decrease|raise|lower|make|reduce)\b/.test(s)){
    answer(/pitch/.test(s)?'Pitch runs from −4 to +5 semitones.':/text|font/.test(s)?'Reading text runs from 90% to 130% in steps of 10%.':hasLevel?'Volume runs from 0% to 100%.':'I couldn’t match that to a setting. Nothing changed.');return true
   }
   return false
  }
 }
 if(!pending.length)return false;
 for(const c of pending)c.run();
 const feedback=pending.map(c=>c.desc).join(' · ')+'.';
 entry(feedback);previousAction=null;
 if(flow()){
  serviceRequested=true;
  confirmTimer=setTimeout(function finish(){
   if(panel.hidden||field.value.trim()||document.activeElement===get('custom'))return;
   if(speaking){confirmTimer=setTimeout(finish,450);return}
   closeChat(false)
  },1250)
 }
 return true
}

const titles={home:'Home',chapters:'All chapters',library:'Game library',references:'References',miscellaneous:'Kit display',problem:'The problem',purpose:'Purpose of the study',objectives:'Study objectives',limitations:'Limitations','target-group':'Grade 7A','teaching-approaches':'Teaching approaches','plan-of-approach':'Lesson sequence','classroom-setup':'Classroom setup',construction:'Lesson materials','construction-timeline':'Construction timeline','reflective-teaching':'Reflective teaching','supervisor-feedback':'Supervisor feedback','lesson-reflections':'Lesson reflections','classroom-evidence':'Classroom recordings','exhibition-video':'Exhibition montage','lesson-evaluations':'Lesson evaluations','oral-followup':'Oral follow-up',recommendations:'Recommendations',benefits:'Benefits','next-development':'Future plans',classquest:'ClassQuest'};
for(let n=1;n<=5;n++){
 titles['chapter-'+n]='Chapter '+n;if(n<5)titles['lesson-'+n]='Lesson '+n;
 for(const k in types)titles[k+'-'+n]=types[k]+' · '+n
}
titles['film-0']='ClassQuest video';titles['games-0']='ClassQuest';
for(const node of all('.article [id], .references li[id]')){
 if(titles[node.id])continue;
 const area=node.closest('.report-block,.result-entry,.topic');
 const name=area?.querySelector('h2,h3,h4')?.textContent||node.querySelector('h2,h3,h4')?.textContent||'Study reference';
 titles[node.id]=node.matches('li[id^=ref-]')?node.textContent.split('.')[0]:name;
}
const abridge=(s,n=325)=>s.length>n?s.slice(0,n-1).replace(/\s+\S*$/,'')+'…':s;
const link=(id,label)=>[label||titles[id]||'Show me',()=>go(id),id];
const play=g=>['Play '+g.title,()=>launch(g)];
const doc=(d,num=1)=>[d.title+(num>1?' · '+num:''),()=>launch(d,num)];
const ask=q=>null;
function fitPanel(){
 const v=window.visualViewport;
 if(v&&v.height<innerHeight-75&&v.scale===1){panel.style.height=Math.max(184,v.height-12)+'px';panel.style.bottom=Math.max(6,innerHeight-v.height-v.offsetTop+6)+'px'}
 else{panel.style.height='';panel.style.bottom=''}
}
window.visualViewport?.addEventListener('resize',fitPanel);
window.visualViewport?.addEventListener('scroll',fitPanel);

let savedStage;
function openChat(from=icon){
 if(!panel.hidden){closeChat();return}
 if(tour)endTour();
 silenceKello();manual=null;hideLine();
 unride();clearProps();unpin();savedStage={anim,move,route,anchor,next,at:sec()};move=null;route=[];anchor=null;reaction=null;
 focusFrom=from;showMenu(false);panel.hidden=false;walker.hidden=true;
 get('avatar').append(canvas);fitPanel();
 for(const b of [icon,walker])b.setAttribute('aria-expanded','true');
 pose('Wave',1.8);if(!log.children.length)welcome();log.scrollTop=log.scrollHeight;
 (mobile()?get('close'):field).focus({preventScroll:true})
}
function closeChat(focus=true){
 cancelSearch();
 if(panel.hidden)return;
 hush();panel.hidden=true;walker.append(canvas);
 for(const b of [icon,walker])b.setAttribute('aria-expanded','false');
 if(focus)icon.focus({preventScroll:true});

 if(savedStage){
  const gap=sec()-savedStage.at;
  ({anim,move,route,anchor,next}=savedStage);anim.start+=gap;next+=gap;
  if(move)move.start+=gap;
  savedStage=null;
  if(still()){anchor=move=null;route=[];y=floor()}
  if(serviceRequested)requestAnimationFrame(()=>{if(panel.hidden&&!settings.open&&flow()&&!tour&&!manual)visitGear()});
 }
}
icon.onclick=()=>openChat(icon);walker.onclick=()=>openChat(walker);
get('close').onclick=()=>closeChat();
function preferences(){closeChat(false);openSettings();el('tab-kello').click();el('tab-kello').focus({preventScroll:true})}
get('custom').onclick=preferences;

get('speak').onclick=()=>{
 pref.voice=!pref.voice;save();hush();
 if(pref.voice){
  if(globalMute()||!pref.volume)return entry('Site audio or narration is turned down. You can change it in Settings.',[['Open settings',preferences]]);
  if(latestReply)readReply(latestReply)
 }
};
document.addEventListener('pointerdown',e=>{if(window.portfolioStudio?.open)return;if(!panel.hidden&&!panel.contains(e.target)&&!icon.contains(e.target))closeChat(false)},true);
document.addEventListener('keydown',e=>{
 if(window.portfolioStudio?.open)return;
 if(!panel.hidden&&e.key==='Escape'){e.preventDefault();closeChat()}
 if(e.key==='Escape'&&tour&&!player.open&&!settings.open)endTour();
 if(e.altKey&&e.key.toLowerCase()==='k'&&!player.open&&!photoViewer.open&&!settings.open){e.preventDefault();openChat()}
});
function entry(text,choices=[],user=false){
 const row=document.createElement('div'),p=document.createElement('p');row.className='kb-said'+(user?' kb-user':'');
 p.textContent=text;row.append(p);
 // Only show controls needed by a visitor-requested activity.
 const direct=quiz&&text.includes(quiz.prompt)||/^(Select the stops|Which part of the study|Which lesson would you|The four lessons are in|Choose from ten|Here are the activities|Where would you like to start|Which of these)/.test(text);
 choices=direct?choices.filter(Boolean):[];
 if(choices.length){
  const group=document.createElement('div');group.className='kb-options';
  for(const item of choices){if(!item)continue;const [label,run]=item,b=document.createElement('button');b.textContent=label;b.type='button';b.onclick=run;group.append(b)}
  row.append(group)
 }
 log.append(row);
 if(!user)offerVoice(row,text,choices);
 while(log.children.length>80)log.firstElementChild.remove();
 log.scrollTop=log.scrollHeight;
 if(row.offsetHeight>log.clientHeight-12)log.scrollTop-=row.offsetHeight-log.clientHeight+14;
 return row
}

function answer(text,opts=[],act='Talk',record=null){
 const out=entry(text,opts);
 previousAction=opts.find(Boolean)?.[1]||null;
 if(!panel.hidden)pose(act,act==='Talk'?1.84:2.7,1,0);
 if(record===false)return out;
 const hit=faq.find(a=>a[2]===text);
 const src=hit?.[0]||opts.find(Boolean)?.[2]||(/^Chapter \d/.test(text)?'chapter-'+text[8]:/^Lesson \d ·/.test(text)?'lesson-'+text[7]:null);
 dialogue={};
 if(src&&el(src)){dialogue={kind:'report',text,refs:[src],n:src.startsWith('lesson-')?+src.slice(-1):0};cite(out,[src])}
 return out
}
function welcome(){entry('Hi, I’m KelloBot.')}
function clearChat(){
 cancelSearch();latestReply=null;dialogue={};
 hush();lastChatKey='';lastGame=null;log.replaceChildren();topic='';lesson=0;previousAction=quiz=null;deck=[];score=tries=0;field.value=''
}
get('form').onsubmit=e=>{e.preventDefault();const q=field.value.trim();if(q){field.value='';send(q)}};
function go(id){
 if(!el(id)||!titles[id])return;
 const m=id.match(/^(?:lesson|film|games|slides|plan|handouts)-([1-4])$/);if(m){lesson=Number(m[1]);topic='lesson-'+lesson}else if(/^chapter-/.test(id)){topic=id;lesson=0;lastGame=null}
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
 if(tourMoving)return;
 const touring=!!tour;closeChat(false);endTour();hush();
 if(touring)return;
 leavePage()
});
const routes={
 quick:[
  ['purpose','Chapter 1','The purpose of the study','tourPurpose'],
  ['target-group','Chapter 2','Meet Grade 7A','class','support'],
  ['plan-of-approach','Chapter 3','How the lessons worked','plan'],
  ['games-3','Chapter 3  /  Lesson 3','Who created the work?','plan-3'],
  ['supervisor-feedback','Chapter 4','What changed after Lesson 1','together','change'],
  ['lesson-evaluations','Chapter 5','What students could explain','results'],
  ['miscellaneous','Miscellaneous','Individual Study Kit Display','tourExhibit','tourPersonal']
 ],
 workshop:[
  ['games-1','Lesson 1','Roll and Decide  +  CyberTown','roll','plan-1'],
  ['games-2','Lesson 2','Spotting an unsafe message','wheel','plan-2'],
  ['handouts-2','Lesson 2','Behind the coloured tickets','tickets'],
  ['games-3','Lesson 3','Mystery Box  +  Credit Detective','box','draw','detective'],
  ['games-4','Lesson 4','Who is at the door?','plan-4','stake'],
  ['classquest','Across the four lessons','How Kelvin tracked turns','tracker','classquest']
 ]
};
routes.full=[
 ['home','Practicum II','Cyril Potter College of Education','tourPurpose','tourClass'],
 ['purpose','Chapter 1','How Kelvin checked understanding','tourChoice','tourEvidence'],['limitations','Chapter 1','What limited the study','limits'],routes.quick[1],
 ['teaching-approaches','Chapter 2','How teams shared their reasons','group'],
 routes.quick[2],['games-1','Chapter 3  /  Lesson 1','Safe online behaviour','plan-1'],
 ['games-2','Chapter 3  /  Lesson 2','From the wheel to Hallway Dash','scam','plan-2'],
 routes.quick[3],['games-4','Chapter 3  /  Lesson 4','Rights and responsibilities','plan-4','voices'],
 ['classquest','Chapter 3','Individual participation','tracker'],routes.quick[4],
 ['lesson-reflections','Chapter 4','What Kelvin heard in Hallway Dash','hall'],
 routes.quick[5],['oral-followup','Chapter 5','What Grade 7A remembered','follow'],
 ['miscellaneous','Miscellaneous','Individual Study Kit Display','tourExhibit','tourTable','tourScreen','tourPersonal']
];
const lights=get('focus'),meter=get('meter'),tourTitle=get('tour-title'),tourMeta=get('tour-meta');
const back=get('prev'),forward=get('next'),hold=get('hold'),silence=get('silence'),finish=get('stop');
// One clock for camera, recorded speech, live navigation and gestures.
const film={"duration":378.81225,"shots":[{"id":"home","group":"Practicum II","title":"Cyril Potter College of Education","key":"tourPurpose","frame":".hero-copy h1","second":"","cut":0,"zoom":1.14,"poses":["Wave","Talk","Point","Think","Talk","Nod"],"at":0.05,"voice":0.81,"end":15.528},{"id":"home","group":"Practicum II","title":"Kelvin Sooknanan  ·  Grade 7A","key":"tourClass","frame":".exhibition-portrait","second":"","cut":0,"zoom":1.17,"poses":["Point","Talk","Scan","Think"],"at":15.868,"voice":16.228,"end":28.29325},{"id":"library","group":"Practicum II","title":"Hallway Dash  ·  A message from the bank","key":"tourChoice","frame":".feature","second":"","cut":0,"zoom":1.14,"poses":["Point","Think","Talk"],"at":28.63325,"voice":29.50325,"end":36.56858},{"id":"purpose","group":"Chapter 1","title":"How Kelvin checked understanding","key":"tourEvidence","frame":"#passage-12","second":"","cut":0,"zoom":1.14,"poses":["Talk","Point","Think","Nod"],"at":36.90858,"voice":37.92858,"end":48.74933},{"id":"objectives","group":"Chapter 1","title":"Four things students should be able to do","key":"objectives","frame":"li:first-child","second":"li:nth-child(3)","cut":7.4,"zoom":1.14,"poses":["Point","Talk","Nod","Scan","Point","Talk","Nod"],"at":49.08933,"voice":49.61383,"end":65.08083},{"id":"limitations","group":"Chapter 1","title":"What the study could tell Kelvin","key":"limits","frame":"","second":"","cut":0,"zoom":1.14,"poses":["Listen","Think","Talk","Shrug"],"at":65.26083,"voice":65.68683,"end":75.67383},{"id":"target-group","group":"Chapter 2","title":"Meet the 22 students in Grade 7A","key":"class","frame":"","second":"","cut":0,"zoom":1.14,"poses":["Wave","Point","Talk"],"at":75.85383,"voice":77.03103,"end":83.48353},{"id":"target-group","group":"Chapter 2","title":"A way into the lesson for every learner","key":"support","frame":"p","second":"","cut":0,"zoom":1.08,"poses":["Listen","Talk","Nod"],"at":83.66353,"voice":83.77803,"end":91.42803},{"id":"teaching-approaches","group":"Chapter 2","title":"From a team answer to an individual reason","key":"group","frame":"li:nth-child(2)","second":"","cut":0,"zoom":1.14,"poses":["Talk","Point","Nod"],"at":91.60803,"voice":91.99823,"end":98.66603},{"id":"plan-of-approach","group":"Chapter 3","title":"Inside a 70-minute lesson","key":"plan","frame":"","second":"","cut":0,"zoom":1.14,"poses":["Point","Talk","Scan","Nod"],"at":98.84603,"voice":100.02603,"end":108.13463},{"id":"construction","group":"Chapter 3","title":"Explore the materials","key":"construction","frame":".lesson-jump","second":".resource-lesson:not([hidden]) .resource-jump","cut":2.9,"zoom":1.14,"poses":["Point","Talk","Point"],"at":108.31453,"voice":108.83623,"end":115.00423},{"id":"games-1","group":"Chapter 3  /  Lesson 1","title":"The choices inside CyberTown","key":"plan-1","frame":"@roll-web","second":"@cybertown","cut":3.26,"zoom":1.22,"poses":["Point","Talk","Point"],"at":115.18423,"voice":116.34343,"end":123.05713},{"id":"handouts-1","group":"Chapter 3  /  Lesson 1","title":"Twelve situations on one board","key":"board","frame":"%15","second":"","cut":0,"zoom":1.28,"poses":["Scan","Point","Talk","Nod"],"at":123.23703,"voice":123.73983,"end":132.06983},{"id":"handouts-1","group":"Chapter 3  /  Lesson 1","title":"A roll of the dice","key":"roll","frame":"%16","second":"%15","cut":2.45,"zoom":1.2,"poses":["Conduct","Talk","Point"],"at":132.24983,"voice":132.42683,"end":139.21513},{"id":"handouts-1","group":"Chapter 3  /  Lesson 1","title":"Would you share a password?","key":"safe","frame":"%14","second":"","cut":0,"zoom":1.29,"poses":["Think","Talk","Nod"],"at":139.39513,"voice":139.50483,"end":145.79483},{"id":"games-2","group":"Chapter 3  /  Lesson 2","title":"Which message would you trust?","key":"scam","frame":"@colour-wheel","second":"@scam-web","cut":3.47,"zoom":1.27,"poses":["Conduct","Point","Think","Talk","Nod"],"at":145.97483,"voice":146.83353,"end":157.05983},{"id":"handouts-2","group":"Chapter 3  /  Lesson 2","title":"Sixteen messages, four categories","key":"tickets","frame":"%18","second":"%20","cut":3.3,"zoom":1.24,"poses":["Point","Talk","Scan","Nod"],"at":157.23983,"voice":157.87463,"end":165.70683},{"id":"games-2","group":"Chapter 3  /  Lesson 2","title":"Put the warning signs to the test","key":"plan-2","frame":"@hallway-dash","second":"","cut":0,"zoom":1.23,"poses":["Scan","Point","Cheer"],"at":165.88683,"voice":166.52643,"end":172.42023},{"id":"games-3","group":"Chapter 3  /  Lesson 3","title":"Who made the work?","key":"plan-3","frame":"@mystery-web","second":"@credit-detective","cut":3.05,"zoom":1.2,"poses":["Point","Talk","Point"],"at":172.60023,"voice":173.76403,"end":180.27773},{"id":"handouts-3","group":"Chapter 3  /  Lesson 3","title":"Nine illustrated clues","key":"box","frame":"%21","second":"","cut":0,"zoom":1.25,"poses":["Scan","Point"],"at":180.45773,"voice":181.03433,"end":183.46373},{"id":"games-3","group":"Chapter 3  /  Lesson 3","title":"Twenty seconds to decide","key":"draw","frame":"@mystery-web","second":"","cut":0,"zoom":1.2,"poses":["Point","Think","Talk"],"at":183.64373,"voice":184.22833,"end":189.65973},{"id":"games-3","group":"Chapter 3  /  Lesson 3","title":"A verdict needs evidence","key":"detective","frame":"@credit-detective","second":"","cut":0,"zoom":1.28,"poses":["Scan","Think","Point"],"at":189.83973,"voice":189.85773,"end":196.03773},{"id":"slides-4","group":"Chapter 3  /  Lesson 4","title":"Four rights and the actions that protect them","key":"rights","frame":"%5","second":"%6","cut":8.24,"zoom":1.18,"poses":["Point","Talk","Nod","Listen","Think","Talk","Salute"],"at":196.21773,"voice":197.36213,"end":213.12223},{"id":"handouts-4","group":"Chapter 3  /  Lesson 4","title":"Twelve statements to put to the test","key":"cards","frame":"%22","second":"","cut":0,"zoom":1.26,"poses":["Point","Talk"],"at":213.30223,"voice":213.93993,"end":218.27803},{"id":"games-4","group":"Chapter 3  /  Lesson 4","title":"Safe replies at the door","key":"stake","frame":"@true-false-web","second":"@knock-knock-game","cut":5.4,"zoom":1.26,"poses":["Think","Point","Talk","Listen","Nod"],"at":218.45803,"voice":218.89093,"end":228.78093},{"id":"classquest","group":"Chapter 3","title":"Whose turn is it?","key":"classquest","frame":"@classquest-game","second":"","cut":0,"zoom":1.22,"poses":["Point","Talk","Cheer"],"at":228.96093,"voice":230.12383,"end":234.83383},{"id":"construction-timeline","group":"Chapter 3","title":"How long the materials took to make","key":"time","frame":"h2","second":".table-scroll","cut":2.4,"zoom":1.14,"poses":["Scan","Point","Talk"],"at":235.01383,"voice":235.53283,"end":242.63283},{"id":"lesson-reflections","group":"Chapter 4","title":"When everyone answered at once","key":"together","frame":".lesson-card.l1","second":"","cut":0,"zoom":1.14,"poses":["Listen","Think","Talk"],"at":242.81283,"voice":243.91063,"end":248.98713},{"id":"supervisor-feedback","group":"Chapter 4","title":"Mr. Algu’s feedback in practice","key":"change","frame":"","second":"","cut":0,"zoom":1.14,"poses":["Nod","Talk","Point"],"at":249.16713,"voice":249.70713,"end":256.61923},{"id":"lesson-reflections","group":"Chapter 4","title":"A warning sign in Hallway Dash","key":"hall","frame":".lesson-card.l2","second":"","cut":0,"zoom":1.14,"poses":["Point","Think","Talk","Nod"],"at":256.79923,"voice":257.33923,"end":265.10583},{"id":"lesson-reflections","group":"Chapter 4","title":"Why did the team make that choice?","key":"reason","frame":".lesson-card.l3","second":"","cut":0,"zoom":1.14,"poses":["Think","Point"],"at":265.28583,"voice":265.43003,"end":270.13913},{"id":"lesson-reflections","group":"Chapter 4","title":"Hearing the visitor’s request","key":"voices","frame":".lesson-card.l4","second":"","cut":0,"zoom":1.14,"poses":["Talk","Listen","Point","Nod"],"at":270.31913,"voice":270.47023,"end":280.88833},{"id":"lesson-evaluations","group":"Chapter 5","title":"What Grade 7A could explain","key":"results","frame":"","second":"","cut":0,"zoom":1.14,"poses":["Point","Talk","Nod","Cheer"],"at":281.06833,"voice":282.22663,"end":291.37803},{"id":"oral-followup","group":"Chapter 5","title":"What stayed with the class","key":"follow","frame":"","second":"","cut":0,"zoom":1.14,"poses":["Listen","Talk","Think","Nod"],"at":291.55803,"voice":291.97763,"end":302.55993},{"id":"recommendations","group":"Chapter 5","title":"What Kelvin recommends for the next class","key":"recommendations","frame":"li:first-child","second":"li:nth-child(3)","cut":10.48,"zoom":1.1,"poses":["Talk","Point","Think","Nod","Talk","Point","Listen","Nod"],"at":302.73993,"voice":303.26823,"end":321.61423},{"id":"references","group":"References","title":"The syllabus behind the four lessons","key":"course","frame":".references li:nth-child(2)","second":"","cut":0,"zoom":1.12,"poses":["Scan","Point","Nod"],"at":321.79423,"voice":322.97423,"end":329.42023},{"id":"miscellaneous","group":"Miscellaneous","title":"Individual Study Kit Display","key":"tourExhibit","frame":".kit-gallery-lead .kit-photo:first-child","second":".kit-gallery-details .kit-photo:first-child","cut":5.29713,"zoom":1.16,"poses":["Wave","Point","Talk","Scan","Nod"],"at":329.60025,"voice":330.77025,"end":343.22429},{"id":"miscellaneous","group":"Miscellaneous","title":"Four lessons on display","key":"tourTable","frame":".kit-gallery-details .kit-photo:first-child","second":".kit-gallery-details .kit-photo:last-child","cut":4.704789999999999,"zoom":1.26,"poses":["Talk","Point","Scan","Point"],"at":343.56429,"voice":343.86429,"end":353.66875},{"id":"miscellaneous","group":"Miscellaneous","title":"Credit Detective at the exhibition","key":"tourScreen","frame":".kit-gallery-demonstrations .kit-photo:first-child","second":".kit-gallery-demonstrations .kit-photo:last-child","cut":2.6442900000000003,"zoom":1.24,"poses":["Talk","Point","Scan","Nod"],"at":354.00875,"voice":354.45875,"end":363.83267},{"id":"miscellaneous","group":"Miscellaneous","title":"Why Kelvin included the photographs","key":"tourPersonal","frame":".kit-gallery-demonstrations .kit-photo:nth-child(2)","second":".kit-gallery-lead .kit-photo:last-child","cut":3.51133,"zoom":1.13,"poses":["Talk","Think","Point","Nod","Wave"],"at":364.17267,"voice":364.63267,"end":376.60225}]},watch=get('watch');
const clockText=v=>Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0');
// Frame the paragraph which corresponds to each existing spoken cue.
for (const shot of film.shots){
 const focus={why:'#passage-12',limits:'#passage-24',class:'#passage-27',support:'#passage-33',group:'#passage-41',plan:'#passage-51',change:'#passage-96',follow:'#passage-150',results:'#evaluation-2'};
 const id=focus[shot.key];
 if(id&&el(shot.id)?.querySelector(id))shot.frame=id
}
const moviePath=film.shots.map(s=>[s.id,s.group,s.title,s.key]);
watch.onclick=()=>startTour('full');
function findFrame(s,selector){
 const base=el(s.id);
 if(!selector)return base;
 if(selector[0]==='@')selector='[data-play="'+selector.slice(1)+'"]';
 if(selector[0]==='%')selector='[data-doc="'+selector.slice(1)+'"]';
 return base.matches(selector)?base:base.querySelector(selector)||base
}
function beginFilm(){
 const job=tour;
 journey.setAttribute('aria-live','off');tourTitle.setAttribute('aria-live','polite');
 Object.assign(job,{film:true,step:-1,elapsed:0,lastAdvance:sec(),frame:null,sceneStart:sec(),audioFailed:false});
 clearTimeout(timer);watch.setAttribute('aria-pressed','true');
 document.body.classList.add('kb-cinema');
 narrator.src='assets/kellobot/exhibition-tour.mp3?v=42';
 narrator.muted=globalMute();narrator.volume=clamp(pref.volume/100*Number(el('site-level').value)/80);
 narrator.onerror=()=>{
  if(tour!==job||job.audioFailed)return;
  job.audioFailed=true;job.base=sec()-job.elapsed;
  narrator.pause();muteState();syncButtons()
 };
 narrator.onended=()=>{if(tour===job&&!job.audioFailed)endTour(true)};
 // Start inside the play gesture, even on devices with autoplay restrictions.
 playMovie(job);
 openShot(0);hold.focus({preventScroll:true})
}
function playMovie(job){
 if(job.audioFailed)return;
 narrator.play().then(()=>{if(tour===job)muteState()}).catch(e=>{
  if(job===tour&&!job.paused&&e.name!=='AbortError')narrator.onerror?.()
 })
}
function seekMovie(i){
 if(i>=film.shots.length)return endTour(true);
 const job=tour;job.elapsed=film.shots[i].at;
 job.base=sec()-job.elapsed;job.lastAdvance=sec();job.seekBegan=0;
 if(!job.audioFailed){
  try{narrator.currentTime=job.elapsed}catch{narrator.onerror?.()}
 }
 if(job.paused)pauseTour(false);
 openShot(i)
}
function pauseMovie(on){
 const job=tour;
 if(on){
  job.stopped=sec();narrator.pause();phrase.classList.remove('kb-voiced');
  job.frozen=[...main.getAnimations({subtree:true}),...document.querySelectorAll('.departing,.edge')].flatMap(a=>a.getAnimations?a.getAnimations({subtree:true}):[a]).filter(a=>a.playState==='running'&&a.effect?.getTiming().iterations===1);
  for(const a of job.frozen)a.pause()
 }else{
  const gap=sec()-job.stopped;
  for(const a of job.frozen||[])if(a.playState==='paused')a.play();
  job.frozen=[];job.sceneStart+=gap;
  job.lastAdvance=sec();job.base=sec()-job.elapsed;
  if(move)move.start+=gap;
  if(job.guideStart)job.guideStart+=gap;
  playMovie(job)
 }
 muteState();syncButtons()
}
function shutdownFilm(){
 for(const a of tour.frozen||[])if(a.playState==='paused')a.play();
 journey.setAttribute('aria-live','polite');tourTitle.removeAttribute('aria-live');
 watch.removeAttribute('aria-pressed');document.body.classList.remove('kb-cinema');
 main.style.removeProperty('transform');sectionBar.style.transform='';hideBeam()
}
function movieMeta(){
 const stamp=Math.floor(tour.elapsed);
 if(stamp===tour.stamp)return;
 tour.stamp=stamp;tourMeta.textContent=tour.shot.group+'   ·   '+clockText(stamp)+' / '+clockText(Math.round(film.duration))
}
function openShot(i){
 const s=film.shots[i],prev=tour.shot,old=activePage;
 const changed=prev?.id!==s.id;
 Object.assign(tour,{step:i,shot:s,scene:moviePath[i],keys:[s.key],phase:'speaking',part:0,stamp:-1,sceneStart:sec(),cut:false});
 hideLine();hideBeam();lights.hidden=true;
 tourTitle.textContent=s.title;movieMeta();syncButtons();
 main.style.transform='';sectionBar.style.transform='';tour.transform='';
 if(changed){
  tourMoving=true;
  try{
   navigationRequest=s.id;
   if(location.hash!=='#'+s.id){
    if(tour.hasEntry)history.replaceState(history.state,'','#'+s.id);
    else{history.pushState(null,'','#'+s.id);tour.hasEntry=true}
   }
   showPage()
  }finally{tourMoving=false}
  if(old!==activePage||i===0)window.scrollTo({top:0,behavior:'instant'});
  readColour()
 }
 if(i===0&&old===activePage)siteSound.cue('intro',1,.84);
 if(!reducedMotion.matches)journey.animate([{opacity:.28,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:370,easing:'ease-out'});
 tour.deckTop=tourBox.getBoundingClientRect().top+3;
 measure();cameraShot(false);tour.shelf=false
}
// Layout coordinates ignore the temporary native chapter and tab slide transforms.
function boxOf(node){
 let x=0,y=0;
 for(let n=node;n;n=n.offsetParent){x+=n.offsetLeft;y+=n.offsetTop}
 return {x,y,w:node.offsetWidth,h:node.offsetHeight}
}
function listShot(s){return s.key==='objectives'||s.key==='recommendations'}
function cameraShot(secondary,resize=false){
 const job=tour,s=job.shot;
 const list=listShot(s),m=list?(Number(secondary)||0):0;
 let target=findFrame(s,list?'li:nth-child('+(m+1)+')':secondary?s.second:s.frame);
 if(!target.offsetWidth||!target.offsetHeight){
  target=(s.id==='home'?activePage.querySelector('.byline'):s.id==='library'?el('games-heading'):null)||el(s.id);
  if(!target.offsetHeight)target=activePage.querySelector('h1')
 }
 const b=boxOf(target),room=Math.max(90,floor()-roofY-Math.max(105,size*.89)-24);
 const start=resize?job.elapsed:secondary?s.voice+(list?data[s.key][m+1][0]:s.cut):s.at;
 const exit=film.shots[job.step+1]?.at||film.duration;
 const end=list?(m===3?exit:s.voice+data[s.key][m+2][0]):secondary||!s.second?exit:s.voice+s.cut;
 const length=Math.max(.1,end-start);
 const center=b.x+b.w*.5;
 const close=Math.max(1,Math.min(list?1.055:s.zoom,(viewportW-28)/Math.max(1,b.w),(room*1.015)/Math.max(1,b.h)));
 const sy=activePage===materialsPage?boxOf(main).y:main.offsetTop,slot=roofY+room*.5+8;
 const limit=Math.max(0,document.documentElement.scrollHeight-innerHeight);
 const toY=clamp(b.y+Math.min(b.h,room)*.5-slot,0,limit);
 const travel=Math.abs(toY-scrollY);
 const sweep=list&&secondary ? .51:clamp(.79+travel/1800,.83,Math.min(1.92,length*.46));
 job.cam={target,b,room,center,sy,slot,close,start,length,sweep,from:scrollY,toY};
 if(activePage===materialsPage)job.cam.bar={x:boxOf(sectionBar).x,top:mainHeader.offsetHeight};
 job.cut=secondary;job.frame=null;
 if(!list&&(secondary||!job.step&&travel>100||job.step&&film.shots[job.step-1].id===s.id)){
  if(travel>60||secondary)siteSound.cue(travel>60?'scroll':'cards',toY<scrollY?-1:1,.46)
 }
 guideTo(b,secondary);
}
const glide=n=>{let t=clamp(n);return t*t*t*(10+t*(-15+6*t))};
function cameraTick(){
 const job=tour,c=job.cam,u=Math.max(0,job.elapsed-c.start);
 const remain=c.length-u,enter=glide(u/c.sweep);
 const strength=reducedMotion.matches?0:glide((u-.16)/Math.min(1.88,c.length*.47))*glide(remain/Math.min(1.45,c.length*.4));
 const z=1+(c.close-1)*strength;
 const top=reducedMotion.matches?c.toY:c.from+(c.toY-c.from)*enter;
 if(job.lastScroll!==top||Math.abs(scrollY-top)>1){window.scrollTo({top,behavior:'instant'});job.lastScroll=top}
 const tx=clamp((viewportW*.5-c.center*c.close)*strength,viewportW*(1-z),0);
 const ty=Math.max((1-z)*(top+c.slot-c.sy),Math.min(0,roofY+12+top-c.sy-(c.b.y-c.sy)*z));
 const transform=strength&&z>1.0001?'translate3d('+tx.toFixed(2)+'px,'+ty.toFixed(2)+'px,0) scale('+z.toFixed(5)+')':'';
 if(job.transform!==transform){
  main.style.transform=transform;job.transform=transform;
  // Keep the sticky links at native scale while the film zooms into the article.
  if(c.bar)sectionBar.style.transform=transform?'translate3d('+(((1-z)*c.bar.x-tx)/z)+'px,'+(((1-z)*(top+c.bar.top-c.sy)-ty)/z)+'px,0) scale('+(1/z)+')':''
 }
 // Compute the outline from the same projection as the lens. No per-frame layout read.
 const r=c.b,l=Math.max(8,r.x*z+tx-10),t=Math.max(roofY+3,(r.y-c.sy)*z+c.sy+ty-top-9);
 const width=Math.min(viewportW-8,(r.x+r.w)*z+tx+10)-l;
 const height=Math.min(floor()-6,(r.y+r.h-c.sy)*z+c.sy+ty-top+9)-t;
 const visible=u>.39&&width>24&&height>21;
 if(lights.hidden===visible)lights.hidden=!visible;
 if(visible){
  const alpha=Math.min(glide((u-.39)/.46),glide(remain/.48));
  lights.style.opacity=alpha;
  lights.style.transform='translate3d('+l+'px,'+t+'px,0)';
  lights.style.width=width+'px';lights.style.height=height+'px';
  job.frame={l,t,width,height,alpha}
 }
}
function movieTick(t){
 const job=tour;
 if(job.mutedLast!==globalMute()||window.kelloSpeaking===false&&!job.audioFailed&&!job.mute&&!globalMute()&&pref.volume&&!narrator.paused){job.mutedLast=globalMute();muteState();syncButtons()}
 if(job.paused)return;
 if(job.audioFailed)job.elapsed=t-job.base;
 else{
  const pos=narrator.currentTime;
  if(pos!==job.elapsed){job.elapsed=pos;job.lastAdvance=t}
  if(narrator.seeking){
   if(!job.seekBegan)job.seekBegan=t;
   if(t-job.seekBegan>12)narrator.onerror?.()
  }else{
   job.seekBegan=0;
   if(t-job.lastAdvance>6.5)narrator.onerror?.()
  }
  if(narrator.ended)return endTour(true)
 }
 const e=job.elapsed;
 if(e>=film.duration-.015)return endTour(true);
 let i=job.step;
 while(film.shots[i+1]?.at<=e)i++;
 if(i!==job.step)openShot(i);
 const s=job.shot,local=e-s.voice;
 if(listShot(s)){
  let idx=0;while(idx<3&&local>=data[s.key][idx+2][0])idx++;
  if(idx!==Number(job.cut))cameraShot(idx)
 }else if(s.second&&local>=s.cut&&!job.cut)cameraShot(true);
 if(!readingMode&&s.id==='library'&&!job.shelf&&local>-.5){
  job.shelf=true;
  const idx=lineup.findIndex(g=>g.id==='hallway-dash');
  if(idx>=0&&position!==idx)slide(idx,1,true)
 }
 if(e>=s.voice-.055&&e<=s.end+.06)line(currentCue(data[s.key],local),!narrator.muted&&!job.audioFailed);
 else if(!phrase.hidden)hideLine();
 if(e>s.end&&job.phase!=='gap'){
  job.phase='gap';
  if(job.step===film.shots.length-1){
   tourTitle.textContent='Kelvin Sooknanan  ·  Practicum II';
   if(!reducedMotion.matches)journey.animate([{opacity:.2,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:540,easing:'ease-out'})
  }
 }
 meter.style.transform='scaleX('+clamp(e/film.duration)+')';movieMeta();cameraTick()
}

// Guide the visitor's eye from a projected fingertip to the current detail.
function present(target,guide){
 if(!target||!guide||guide.film)return;
 const r=target.getBoundingClientRect(),mid=r.left+r.width*.5;
 guide.onRight=mid<viewportW*.47?true:mid>viewportW*.53?false:!guide.onRight;
 guide.subject=target;
 if(tour)tour.deckTop=tourBox.getBoundingClientRect().top+3;
 gather()
}
function locateSubject(){
 const j=tour||manual;if(!j||j.film||!j.subject)return;
 const r=j.subject.getBoundingClientRect(),t=Math.max(roofY+5,r.top),b=Math.min(floor()-.68*size,r.bottom);
 j.frame=r.width>16&&b>t+14?{l:r.left,t,width:r.width,height:b-t,alpha:.9}:null
}
const beam=document.createElementNS('http://www.w3.org/2000/svg','svg');
beam.id='kb-beam';beam.setAttribute('aria-hidden','true');
beam.innerHTML='<path fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2 5" stroke-linecap="round"/><circle r="7" stroke="currentColor" stroke-width="1.3" fill="none"/><circle r="2.5" fill="currentColor"/>';
document.body.append(beam);
function hideBeam(){if(beam.style.display!=='none')beam.style.display='none'}
hideBeam();
function paintBeam(o,cx,cy){
 const r=(tour||manual)?.frame,d=o.dir,h=handData[d];
 if(!r||o.action!=='Point'||!h||o.strength<.32||!panel.hidden||tour&&lights.hidden)return hideBeam();
 const x1=cx+size*(h[0]+.019*d),y1=cy+size*(h[1]-.018);
 const x2=clamp(r.l+r.width*(d===1 ? .21:.79),14,viewportW-14);
 const y2=clamp(r.t+r.height*.7,roofY+10,r.t+r.height-5);
 if(y2>y1-12)return hideBeam();
 const bend=Math.min(62,Math.abs(x2-x1)*.25);
 beam.style.display='block';beam.style.opacity=r.alpha*easeIn((o.strength-.32)/.68)*.86;
 const parts=beam.children;
 parts[0].setAttribute('d','M'+x1+' '+y1+' Q'+(x1+d*bend)+' '+(y2+8)+' '+x2+' '+y2);
 for(let i=1;i<=2;i++){parts[i].setAttribute('cx',x2);parts[i].setAttribute('cy',y2)}
}
function guideTo(b,secondary=false){
 const j=tour,box=tourBox.getBoundingClientRect();
 const center=b.x+b.w*.5;
 const onRight=center<viewportW*.41?true:center>viewportW*.59?false:(j.step%4<2);
 const wing=clamp(size*.51,46,box.width*.19);
 const inset=mobile()?0:Math.min(box.width*.17,size*(.55+.39*(j.step%3)));
 const side=onRight?box.right-wing:box.left+wing;
 let tx=clamp(side+(onRight?-1:1)*inset,left(),right());
 let ty=floor();
 const place=j.cam,margin=onRight?viewportW-b.x-b.w:b.x;
 if(!mobile()&&margin>size*1.66&&b.h>100&&j.step>0&&j.step!==moviePath.length-1){
  // Jump off the control bar onto a lit plinth beside the current display.
  const dest=onRight?b.x+b.w+margin*.59:b.x*.41;
  const pad=onRight?viewportW-dest:dest;
  if(pad>size*.38){
   tx=clamp(dest,left(),right());
   ty=clamp(b.y-place.toY+b.h+size*.32,floor()-size*1.45,floor()-size*.68)
  }
 }
 j.onRight=onRight;j.guideStart=sec();
 if(still()){move=anchor=null;route=[];x=tx;y=ty;return}
 if(!move&&!anchor&&Math.abs(tx-x)<12&&Math.abs(y-ty)<3)return;
 const along=!move&&!anchor&&Math.abs(ty-y)<3&&Math.abs(ty-floor())<2;
 const kind=along&&!secondary&&Math.abs(x-tx)>size*.66?(Math.abs(x-tx)>size*1.47?'Run':'Walk'):'Leap';
 const dest=task(kind,tx,ty,null,'guide');
 journeyTo([dest]);
 if(move){
  move.duration=Math.min(move.duration,Math.min(1.65,j.cam.length*.44));
  if(along&&kind==='Leap'&&Math.abs(tx-x)<size)move.duration=Math.min(.83,move.duration)
 }
}
function guideGesture(t){
 const j=tour,shot=j?.shot,ct=j?.film?j.elapsed-shot.voice:(manual?kelReader.currentTime:narrator.currentTime);
 const key=shot?.key||speaking?.key||manual?.track?.dataset.narration;
 const scene=shot||film.shots.find(s=>s.key===key);
 const actions=scene?.poses||['Point','Talk','Think','Nod'];
 const length=shot?shot.end-shot.voice:(data[key]?.[0]||manual?.cues[0]||8);
 const duration=clamp(length/actions.length,1.12,2.9);
 const index=Math.floor(Math.max(0,ct)/duration);
 const phase=clamp((ct-index*duration)/duration);
 let action=actions[index%actions.length],weight=easeIn(Math.min(phase,1-phase)*duration/.23);
 if(j?.film&&j.frame&&j.cam&&j.cut&&!listShot(shot)&&ct-shot.cut<2.38&&ct-shot.cut>1.28){
  action='Point';weight=easeIn(Math.min(ct-shot.cut-1.28,2.38+shot.cut-ct)/.18)
 }
 if(ct<0||j?.phase==='gap'){
  action=j?.step===0?'Wave':j?.step===moviePath.length-1?'Wave':'Listen';weight=.88
 }
 const r=(j||manual)?.frame,dir=r?(r.l+r.width/2>x?1:-1):facing();
 const angle=r?Math.atan2(y-.45*size-r.t-.65*r.height,Math.max(35,Math.abs(r.l+.5*r.width-x))):.42;
 return {action,phase,dir,variant:0,strength:weight,pointHeight:clamp(angle,.08,1.05),
  turn:dir*(action==='Point' ? .21:.115)*weight,attention:0,lookX:0,lookY:0}
}

function tourMenu(){
 const length=key=>{if(key==='full')return Math.round(film.duration);const sum=routes[key].reduce((tot,s)=>tot+1.6+s.slice(3).reduce((a,q)=>a+data[q][0]+.26,0),0);return Math.round(sum/5)*5};
 answer('Where would you like to start? I’ll show you each stop automatically. You can pause to read or end the tour on any page.',[
  ...[['quick','Five chapters'],['workshop','Games & lessons'],['full','Full portfolio']].map(([k,v])=>{
   const d=length(k),time=d<60?d+' sec':Math.floor(d/60)+' min'+(d%60?' '+d%60+' sec':'');
   return [v+' · '+time,()=>startTour(k)]
  }),['Choose stops',buildTour]
 ])
}
function buildTour(){
 const list=[];
 const row=answer('Select the stops in the order you want to visit them.',[
  ...routes.full.map((s,i)=>[s[2],()=>{
   const pos=list.indexOf(i);
   if(pos<0)list.push(i);else list.splice(pos,1);
   update()
  }]),
  ['Start tour',()=>{if(list.length)startTour(list.map(i=>routes.full[i]))}]
 ]);
 // Speech status and citations are siblings, never part of this control group.
 const group=row.querySelector('.kb-options');
 const stops=Array.from(group.querySelectorAll('button')),start=stops.pop();
 group.classList.add('kb-tour-picker');group.setAttribute('role','group');
 group.setAttribute('aria-label','Choose tour stops in order');
 start.classList.add('kb-start-selection');
 const notice=document.createElement('span');
 notice.className='kb-pick-status';notice.setAttribute('role','status');notice.setAttribute('aria-atomic','true');
 const grid=document.createElement('div');
 grid.className='kb-stop-grid';grid.append(...stops);group.prepend(grid);group.append(notice);
 log.scrollTop=log.scrollHeight;
 function update(){
  stops.forEach((button,i)=>{
   const n=list.indexOf(i),name=routes.full[i][2];
   button.setAttribute('aria-pressed',String(n>=0));
   button.textContent=n<0?name:(n+1)+' · '+name;
   button.setAttribute('aria-label',n<0?name:'Stop '+(n+1)+', '+name)
  });
  start.disabled=!list.length;
  start.textContent='Start tour ('+list.length+')';
  notice.textContent=list.length?list.length+(list.length===1?' stop':' stops')+' selected':'No stops selected'
 }
 update()
}
function syncButtons(){
 if(!tour)return;
 const muted=tour.mute||globalMute()||!pref.volume;
 hold.innerHTML=tour.paused?svg('M7 4l12 8-12 8z'):svg('M8 5v14M16 5v14');
 hold.title=tour.paused?'Resume tour':'Pause tour';hold.setAttribute('aria-label',hold.title);
 silence.title=muted?'Unmute tour':'Mute tour';silence.setAttribute('aria-label',silence.title);
 silence.setAttribute('aria-pressed',String(muted));
 silence.innerHTML=svg('M11 4 5 9H2v6h3l6 5z'+(muted?' M16 9l6 6m0-6-6 6':' M15 9q3 3 0 6m3-9q6 6 0 12'));
 get('audio-state').textContent=tour.audioFailed?'Captions only':globalMute()||!pref.volume?'Site muted':muted?'Muted':'';
 back.disabled=tour.step===0;
 forward.title=tour.step===tour.path.length-1?'Finish tour':'Next stop';forward.setAttribute('aria-label',forward.title)
}
function startTour(key='full'){
 unride();planned=[];pursuit=false;mission=null;clearProps();
 if(tour)endTour();
 closeChat(false);silenceKello();manual=null;hush();pauseVideos(main);stopExternal();
 const path=key==='full'?moviePath:Array.isArray(key)?key:routes[key]||routes.quick;
 if(!path.length)return;
 tour={path,onRight:x>=viewportW*.5,step:0,part:0,paused:false,mute:false,phase:'enter',progress:0};
 meter.parentElement.replaceChildren(meter);
 for(let i=1;i<path.length;i++){const marker=document.createElement('i');marker.style.left=100*(key==='full'?film.shots[i].at/film.duration:i/path.length)+'%';meter.after(marker)}
 tourBox.hidden=false;document.body.classList.add('kb-guided');walker.hidden=false;measure();
 // The first clip starts within the visitor's click, so the subsequent
 // scenes use the same audio element on phones with autoplay restrictions.
 if(key==='full')return beginFilm();
 enterScene(0);hold.focus({preventScroll:true})
}
function tourProgress(part){
 if(!tour)return;
 const p=(tour.step+(tour.part+part)/tour.keys.length)/tour.path.length;
 tour.progress=p;meter.style.transform='scaleX('+clamp(p)+')'
}
function focusTarget(id){
 if(id==='home')return activePage.querySelector('.exhibition-portrait')||activePage.querySelector('h1');
 if(id==='miscellaneous'){
  const k=tour.keys[tour.part];
  const target={tourExhibit:'.kit-gallery-lead .kit-photo',tourTable:'.kit-gallery-details .kit-photo:last-child',tourScreen:'.kit-gallery-demonstrations .kit-photo:last-child',tourPersonal:'.kit-gallery-lead .kit-photo:last-child'}[k];
  if(target)return activePage.querySelector(target);
  const area=activePage.querySelector('.kit-gallery-details');
  return mobile()?area.querySelector('.kit-photo'):area
 }
 if(id==='classquest')return el('games-0');
 if(id.startsWith('games-')||id==='handouts-2'){
  const group=el(id),tiles=all('.tile',group);
  const key=tour.keys[tour.part],clipTarget={'plan-1':'cybertown','plan-2':'hallway-dash','plan-3':'credit-detective','plan-4':'true-false-web','roll':'roll-web',box:'mystery-web',draw:'mystery-web','wheel':'colour-wheel',scam:'scam-web',voices:'knock-knock-game',stake:'knock-knock-game',detective:'credit-detective'};
  const item=tiles.find(b=>b.dataset.play===clipTarget[key])||tiles[0];
  if(item&&(tour.keys.length>1||group.offsetHeight>floor()-roofY-size*.85||id==='handouts-2'))return item;
  return group
 }
 if(id==='lesson-reflections')return all('.lesson-card',el(id))[1]||el(id);
 if(el(id)?.matches('.topic')&&el(id).offsetHeight>innerHeight*.9)return el(id).querySelector('p,li,h3')||el(id);
 return el(id)
}
function alignScene(instant=false){
 if(!tour)return;
 const target=focusTarget(tour.scene[0]);if(!target)return;
 const rect=target.getBoundingClientRect(),room=Math.max(120,floor()-roofY-size*.84-24);
 const dest=clamp(scrollY+rect.top-roofY-Math.max(14,(room-rect.height)*.48),0,Math.max(0,document.documentElement.scrollHeight-innerHeight));
 const length=Math.abs(scrollY-dest);
 if(instant||still()||length<4){window.scrollTo({top:dest,behavior:'instant'});tour.pan=null}
 else tour.pan={a:scrollY,b:dest,at:sec(),time:clamp(.66+length/2750,.7,1.55),active:true}
}
function positionLight(){
 if(!tour)return;
 const focus=focusTarget(tour.scene[0]);if(!focus)return;
 const rect=focus.getBoundingClientRect();
 const top=Math.max(roofY+3,rect.top-12),bottomY=Math.min(floor()-10,rect.bottom+8);
 const l=Math.max(9,rect.left-14),r=Math.min(viewportW-9,rect.right+14);
 const good=bottomY-top>34&&r-l>40;
 lights.hidden=!good;
 if(good){
  lights.style.transform='translate3d('+l+'px,'+top+'px,0)';
  lights.style.width=(r-l)+'px';lights.style.height=(bottomY-top)+'px'
 }
}
function enterScene(index){
 if(tour?.film)return seekMovie(index);
 if(!tour)return;
 if(index>=tour.path.length)return endTour(true);
 hush();hideLine();lights.hidden=true;
 const scene=tour.path[index],id=scene[0],old=activePage;
 Object.assign(tour,{step:index,part:0,keys:scene.slice(3),paused:false,scene,sceneStart:sec(),phase:'speaking',pan:null,audioFailed:false});
 tourMeta.textContent=(index+1)+' / '+tour.path.length+'   ·   '+scene[1];
 tourTitle.textContent=scene[2];syncButtons();tourProgress(0);
 tourMoving=true;
 try{
  navigationRequest=id;
  if(location.hash!=='#'+id){
   if(tour.hasEntry)history.replaceState(history.state,'','#'+id);
   else{history.pushState(null,'','#'+id);tour.hasEntry=true}
  }
  showPage()
 }finally{tourMoving=false}
 measure();hold.focus({preventScroll:true});alignScene(old!==activePage);
 if(!still()){
  journey.animate([{opacity:.12,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'});
  lights.animate([{opacity:0,offset:0},{opacity:0,offset:.54},{opacity:1}],{duration:1100,easing:'ease-in-out'})
 }
 startLine()
}
function startLine(){
 if(!tour)return;
 const key=tour.keys[tour.part];
 if(tour.part){alignScene();positionLight();siteSound.cue('scroll',1,.52)}
 present(focusTarget(tour.scene[0]),tour);
 tour.audioFailed=false;syncButtons();tour.phase='speaking';line(data[key][1][1],!tour.mute);
 playClip(key,'tour',()=>{
  if(!tour)return;
  tourProgress(1);tour.phase='gap';
  tour.until=sec()+(tour.part===tour.keys.length-1?1.42:.34);
  phrase.classList.remove('kb-voiced')
 })
}
function updateTour(t){
 if(tour?.film)return movieTick(t);
 if(!tour)return;
 const p=tour.pan;
 if(tour.mutedLast!==globalMute()){tour.mutedLast=globalMute();syncButtons()}
 if(p&&!tour.paused){
  const u=clamp((t-p.at)/p.time);
  const q=u*u*u*(10+u*(-15+u*6));
  window.scrollTo({top:p.a+(p.b-p.a)*q,behavior:'instant'});
  if(u>=1)tour.pan=null
 }
 if(p||t-tour.sceneStart<1.6||frameNo%5===0)positionLight();
 if(!tour.paused&&tour.phase==='gap'&&t>tour.until){
  if(tour.part<tour.keys.length-1){tour.part++;startLine()}
  else enterScene(tour.step+1)
 }
}
function pauseTour(on){
 if(!tour||on===tour.paused)return;
 tour.paused=on;
 if(tour.film)return pauseMovie(on);
 if(on){tour.stopped=sec();narrator.pause();phrase.classList.remove('kb-voiced');muteState()}
 else{
  const gap=sec()-tour.stopped;
  tour.sceneStart+=gap;if(tour.pan)tour.pan.at+=gap;
  if(tour.phase==='gap')tour.until+=gap;
  if(speaking){
   speaking.start+=gap;speaking.lastAdvance=sec();
   if(!speaking.failed){
    const owner=tour,clip=speaking;
    narrator.play().then(()=>{if(tour===owner&&speaking===clip)muteState()}).catch(e=>{
     if(tour===owner&&speaking===clip&&!owner.paused&&e.name!=='AbortError')narrator.onerror?.()
    })
   }
  }
 }
 syncButtons()
}
function endTour(done=false){
 if(!tour)return;
 const wasFilm=tour.film;
 if(wasFilm)shutdownFilm();
 tour=null;hush();hideLine();tourBox.hidden=true;lights.hidden=true;lights.style.opacity='';
 readAt=sec()+13;restAfter=sec()+1.5;ground=null;
 document.body.classList.remove('kb-guided');cycle();measure();
 if(tourBox.contains(document.activeElement)||document.activeElement===document.body)(wasFilm?watch:icon).focus({preventScroll:true});
 if(!still()&&pref.mode!=='hide')journeyTo([task('Leap',clamp(x+facing()*size*.91,left(),right()),floor(),null,done?'end':'recover')]);
 else{y=floor();next=sec()+1}
}
hold.onclick=()=>{if(tour)pauseTour(!tour.paused)};
silence.onclick=()=>{
 if(globalMute()||!pref.volume){
  get('audio-state').textContent='Check sound settings';
  return
 }
 tour.mute=!tour.mute;muteState();syncButtons()
};
back.onclick=()=>enterScene(Math.max(0,tour.step-1));
forward.onclick=()=>enterScene(tour.step+1);
finish.onclick=()=>endTour();
document.addEventListener('keydown',e=>{
 if(!tour||e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.target.closest?.('dialog,input,select,textarea,[contenteditable]'))return;
 if(e.key==='ArrowRight'){e.preventDefault();forward.click()}
 if(e.key==='ArrowLeft'){e.preventDefault();back.click()}
 if(e.key===' '&&!e.target.closest('button')){e.preventDefault();hold.click()}
});
function interruptPan(e){
 if(tour?.film&&!tour.paused&&!e.target.closest?.('#kb-tour,#kb-watch'))pauseTour(true);
 else if(tour?.pan)tour.pan=null
}
window.addEventListener('wheel',interruptPan,{passive:true});
window.addEventListener('touchmove',interruptPan,{passive:true});
function placeLine(cx,cy){
 const offset=size*.238;
 const rightSide=tour?.film?cx<viewportW*.5:tour?!tour.onRight:manual?!manual.onRight:cx<viewportW*.5;
 const limit=rightSide?viewportW-cx-offset-14:cx-offset-14;
 const width=Math.min(390,Math.max(Math.min(172,viewportW*.49),limit));
 if(width!==bubbleWidth){phrase.style.width=width+'px';bubbleWidth=width}
 if(placeLine.text!==lastLine||placeLine.width!==width||placeLine.vw!==viewportW){
  placeLine.text=lastLine;placeLine.width=width;placeLine.vw=viewportW;placeLine.height=phrase.offsetHeight
 }
 const h=placeLine.height;
 const tx=clamp(rightSide?cx+offset:cx-offset-width,9,viewportW-width-9);
 const elevated=tour?.film&&(y<floor()-.3*size||move);
 const ty=elevated?Math.max(roofY+4,floor()-h-8):clamp(cy-.195*size-h*.48,roofY+4,Math.max(roofY+4,floor()-h-5));
 phrase.classList.toggle('kb-detached',!!elevated);
 phrase.classList.toggle('kb-right',!rightSide);
 phrase.style.setProperty('--tip',clamp(cy-.15*size-ty,18,h-18)+'px');
 phrase.style.transform='translate3d('+tx+'px,'+ty+'px,0)'
}

function quizMe(n=0){
 if(!deck.length||n&&deck[0]?.n!==n||(!n&&deck[0]?.only)){
  deck=kelloLibrary.sets.flatMap((set,i)=>n&&i+1!==n?[]:set.items.map(([prompt,key,why],j)=>({sound:["roll","scam","mystery","true-false"][i]+"-"+(j+1),prompt,key,why,set,n:i+1,only:n})));
  for(let i=deck.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 }
 const current=quiz=deck.shift();
 data[current.sound]=[8,[0,current.prompt]];
 const row=answer(current.set.title+' · Lesson '+current.n+'\n'+current.prompt,current.set.options.map(option=>[option,()=>{if(current===quiz)send(option);else quizMe(n)}]),'Think',current.sound);
 current.row=row
}
function checkQuiz(raw){
 const q=quiz;if(!q)return false;
 const opt=q.set.options.find(x=>norm(x)===norm(raw));
 if(!opt){quiz=null;return false}
 all('.kb-options button',q.row).forEach(b=>b.disabled=true);
 tries++;if(opt===q.key)score++;quiz=null;
 data[q.sound+'-explain']=[6,[0,q.key+'. '+q.why]];
 answer((opt===q.key?'You got it! ':'The answer is “'+q.key+'”. ')+q.why+'\nScore · '+score+' / '+tries,[['Another question',()=>quizMe(q.only)],link('lesson-'+q.n),['Finish quiz',()=>{answer('You got '+score+' out of '+tries+' right this round.',[ask('Games'),ask('Lessons')],'Cheer');tries=score=0;deck=[]}]],opt===q.key?'Cheer':'Nod',q.sound+'-explain');
 return true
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
const chapterNarration=["The class, the problem and what the study set out to address.","The research and classroom needs that guided the teaching approach.","The lesson sequence, teaching materials and making-of videos.","What I noticed in class and how I adjusted my teaching.","What students could explain, what I learned and what I would develop next."];
const chapters=all('.chapter-card').map((a,i)=>[a.hash.slice(1),a.querySelector('h3').textContent,chapterNarration[i]]);
const alias=['cyber town|cybertown','spin the wheel|colou?r wheel|the wheel','hallway ?dash','credit ?detective','knock ?knock','class ?quest|participation tracker','roll (and )?decide','spin (the )?scam','mystery (bag|box)','true (or )?false'];
const gameRx=alias.map(a=>new RegExp('\\b(?:'+a+')\\b'));
function near(a,b){
 if(a===b)return true;if(a.length<5||Math.abs(a.length-b.length)>1)return false;
 let j=0;while(j<Math.min(a.length,b.length)&&a[j]===b[j])j++;
 return a.slice(j+1)===b.slice(j+1)||a.slice(j)===b.slice(j+1)||a.slice(j+1)===b.slice(j)||a[j]===b[j+1]&&a[j+1]===b[j]&&a.slice(j+2)===b.slice(j+2)
}
const skip=new Set('the and can you about how please give tell where when which have was are for this that there did does could who what with were get why kelvin kellobot lesson his she they students student from some like their will has show more would any here your explain want find research grade online digital tell'.split(' '));
const words=s=>[...new Set(norm(s).split(' ').filter(x=>x.length>2&&!skip.has(x)).map(x=>x.replace(/s$/,'')))];

function chaptersMenu(){answer('Which part of the study would you like to explore?',chapters.map(([id,name],i)=>link(id,(i+1)+' · '+name)).concat([link('references'),link('miscellaneous')]))}
function lessonMenu(){answer('The four lessons are in Chapter 3. ',lessons.map((l,i)=>link('lesson-'+(i+1),(i+1)+' · '+l.name)).concat([link('classquest')]))}
function lessonInfo(n){lastGame=null;
 lesson=n;topic='lesson-'+n;
 answer('Lesson '+n+' · '+lessons[n-1].name+'\n'+lessonSpeech[n],[link('lesson-'+n),...byLesson(games,n).map(play),doc(docs.find(d=>d.id==='plan-'+n)),doc(docs.find(d=>d.id==='slides-'+n)),link('handouts-'+n),link('film-'+n)],'Talk','plan-'+n)
}
function gamesMenu(n=0){lastGame=null;if(n){lesson=n;topic='lesson-'+n}const list=n?byLesson(games,n):games;answer(n?'Here are the activities for Lesson '+n+'.':'Choose from ten activities. ClassQuest is Kelvin’s participation tracker. The other nine are grouped by lesson.',[link(n?'games-'+n:'library'),...list.map(play)])}
function resource(key,n,num,raw){
 const title=types[key];
 if(!n||n>4)return answer('Which lesson would you like?',lessons.map((l,i)=>[title+' · '+(i+1),()=>resource(key,i+1,num,raw)]));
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
// Follow-ups retain the last chapter, lesson, game or resource in this conversation.
let lastGame=null;
function clean(raw){
 return norm(raw).replace(/\bkello bot\b/g,'kellobot').replace(/\b(chp|chapte|chpter|chptr|chapt|chaper)\b/g,'chapter')
 .replace(/\b(leson|lesons|leeson|lessson|lesion|lessom|lessonss)\b/g,w=>w.endsWith('s')?'lessons':'lesson')
 .replace(/\bplag[ei]?ri[asz]m\b|\bplagerism\b/g,'plagiarism')
 .replace(/\b(seven|7) a\b/g,'7a').replace(/\b(powerpoints?|presentation slides?)\b/g,'slides')
 .replace(/\b(?:could|can|would) you (?:please )?(tell me|explain|describe|summari[sz]e)\b/g,'$1')
 .replace(/\b(?:go over|give me a summary of|whats in|whats covered in|talk about|walk me through the contents of)\b/g,'tell me about')
 .replace(/\b(chapter|lesson) (i|ii|iii|iv|v)\b/g,(_,w,i)=>w+' '+['','i','ii','iii','iv','v'].indexOf(i))
 .replace(/\b(quiz me|test me) on (?:the )?/g,'$1 ').replace(/\b(?:please|kindly)\b/g,'').replace(/\s+/g,' ').trim()
}
const gameSound=g=>({'credit-detective':'detective','knock-knock-game':'voices','roll-web':'roll','colour-wheel':'wheel','hallway-dash':'hall','scam-web':'scam','classquest-game':'classquest','mystery-web':'draw','true-false-web':'cards','cybertown':'plan-1'})[g?.id];
const moreGame={'credit-detective':'giving','knock-knock-game':'stake','roll-web':'board','colour-wheel':'tickets','hallway-dash':'plan-2','scam-web':'tickets','classquest-game':'tracker','mystery-web':'box','true-false-web':'stake','cybertown':'safe'};
function chapterAnswer(i){
 const [id,name]=chapters[i-1];
 const desc=['Kelvin explains the problem he noticed in Grade 7A and sets out four objectives.','Kelvin connects his teaching methods to the research and the needs of the class.','Kelvin shows how he built the materials, with plans, games, slides and classroom resources.','Kelvin reflects on the lessons and Mr. Algu’s feedback about group answers.','Kelvin looks at what students could explain and what he would develop next.'][i-1];
 topic=id;lesson=0;lastGame=null;
 const key=['why','class','plan','change','results'][i-1];
 const more=all('.topic[id]',el(id)).filter(n=>titles[n.id]).slice(0,4).map(n=>link(n.id));
 return answer('Chapter '+i+' · '+name+'\n'+desc+' '+script(key),[link(id),...more],'Talk',key)
}
function smart(q,raw,chap,num,n,cmd,question){
 const context=topic.match(/^chapter-(\d)$/),before=context?Number(context[1]):0;
 const hereGame=games.find((g,i)=>gameRx[i].test(q));
 const target=num||hereGame?.lesson||n;
 const relative=/^(?:and |what about |how about |show me |tell me about )?(?:the )?(next|last|previous|following)(?: 1| one| chapter| lesson)?$/.exec(q);
 // Public actions only navigate, start a tour, launch material or ask a quiz question.
 if(/^(?:(?:hey )?kellobot |(?:can|could|would|will) you |(?:do|give me|show me|perform|lets see|try|a|an|the|your) )*(?:back ?flip|flip|dance|disco|spin|dance moves|fly|trick|climb|stunt|jump|wave|perform|animat(?:e|ion)|sit|run|walk|go to sleep|sleep|hop|salute|wink|side read|read sideways|peek|moves?|do a trick)s?(?: |$)/.test(q)&&!/(?:lesson|chapter|wheel|scam|game|tour|guide|walk me through|slide|video|portfolio)/.test(q)){
  previousAction=null;return entry('I’m here to help with Kelvin’s study.',[ask('Tour'),ask('Lessons')])
 }
 if(/(?:tour|guide me|walk me through|show me around|take me around)/.test(q)&&!/tournament/.test(q)){
  if(/exhibition|kit display|miscellaneous/.test(q))return startTour(routes.full.filter(s=>s[0]==='miscellaneous'));
  if(/custom|choose|pick/.test(q))return buildTour();
  if(/game|workshop|activit|lesson/.test(q))return startTour('workshop');
  if(/full|everything|complete|whole/.test(q))return startTour('full');
  if(chap&&chap<=5)return startTour(routes.full.filter(s=>s[1].startsWith('Chapter '+chap)));
  if(/^(?:tours|tour options|what tours.*)$/.test(q))return tourMenu();
  return startTour(/quick|short|brief/.test(q)?'quick':'full')
 }
 if(/quiz|test me|challenge me|ask me a question/.test(q))return quizMe(num>0&&num<5?num:0);
 if(/^(?:who (?:created|designed|made|built|programmed|developed) you|your creator|who is your creator)/.test(q))return answer('Kelvin Sooknanan created me for his Practicum II portfolio. My blazer and tie are based on his college suit.',[link('home','Meet Kelvin'),ask('What is the study about?')]);
 if(/your voice|whose voice|who (?:is )?(?:speak|voic)|sound like/.test(q))return answer('You’re hearing KelloBot’s voice. I can read my replies aloud, and you can adjust my volume in Settings.',[ask('Tour')],'Talk','hello');
 if(/^(?:and |what about |how about )(?:number )?([1-5])$/.test(q)&&before)return chapterAnswer(Number(q.at(-1)));
 if(relative&&!cmd&&before&&!/lesson/.test(q))return chapterAnswer(clamp(before+(/next|following/.test(q)?1:-1),1,5));
 if(relative&&n&&n<=4&&!q.includes('chapter')){
  const m=clamp(n+(/next|following/.test(q)?1:-1),1,4);
  return cmd?go('lesson-'+m):lessonInfo(m)
 }
 if(chap>0&&chap<=5&&(!cmd||question)&&!/read|listen|hear|narrate|how (?:do|can) i get/.test(q)&&/about|what|whats|describe|explain|summar|contents|covers|tell|in chapter/.test(q))return chapterAnswer(chap);
 if(chap)return false;
 if(/^(?:who|what).* (?:your|the|kelvins) (?:password|passcode)|(?:password|passcode) (?:for|to) (?:your|his|kelvins)/.test(q))return answer('I can explain how students learn to protect passwords in Lesson 4.',[link('lesson-4')],'Talk','pass');
 if(!num&&/^(?:and |what about |show me |open |can i see )?(?:its|the|that lessons) (?:lesson )?(?:slides?|plans?|video|handouts?|presentation)\b/.test(q)&&n&&n<=4)
  return resource(/slide|presentation/.test(q)?'slides':/video/.test(q)?'film':/handout/.test(q)?'handouts':'plan',n,Number(q.match(/(?:slide|page) (\d+)/)?.[1])||0,q);
 const requested=Array.from(q.matchAll(/\b([1-4])\b/g),m=>Number(m[1]));
 if(/lesson/.test(q)&&/difference|compare|versus|contrast|between| and | vs /.test(q)&&requested.length>=2){
  const ns=[...new Set(requested)];lesson=ns.at(-1);topic='lesson-'+lesson;
  return answer(ns.map(i=>'Lesson '+i+' · '+lessons[i-1].name+'\n'+script('plan-'+i)).join('\n\n'),ns.map(i=>link('lesson-'+i)))
 }
 if(/^(how do i play|how (?:does|did) (?:it|that) work|how (?:can|do) (?:i|we|they) (?:use|play|win)|how to play)/.test(q)&&(hereGame||lastGame&&!num)){
  const g=lastGame=hereGame||lastGame;lesson=g.lesson;topic=lesson?'lesson-'+lesson:'classquest';
  const key=gameSound(g);
  return answer(g.title+'\n'+g.desc+' '+script(key),[play(g),link('film-'+g.lesson,'Watch how it was made')],'Talk',key)
 }
 if(/^(?:play|open|start|launch) (?:it|that|that game|the game)$/.test(q)&&lastGame)return launch(lastGame);
 if(/^(?:and |what about |show me |open )?(?:its|that lessons|the|their|his) (?:activities|games?|exercises)$/.test(q)&&n&&n<=4)return gamesMenu(n);
 if(/^(?:more|more details|another example|example|go on|tell me more|more about (?:this|that)|show me an example|give me an example|can you give (?:me )?an example)$/.test(q)){
  if(lastGame){
   const key=moreGame[lastGame.id];
   return answer(script(key),[play(lastGame),link('film-'+lastGame.lesson,'How it was made')],'Talk',key)
  }
  if(before){const key=['limits','support','plan-3','hall','follow'][before-1],id=['limitations','target-group','games-3','lesson-reflections','oral-followup'][before-1];topic=id;return answer(script(key),[link(id)],'Talk',key)}
  if(lesson&&topic==='lesson-'+lesson){
   const key=['safe','scam','detective','voices'][lesson-1];
   return answer(script(key),byLesson(games,lesson).map(play),'Talk',key)
  }
 }
 if(!/^(?:open|play|show|read|watch|take|go|listen|where can|launch|choose|quiz|test|give me|bring)/.test(q)){
  const say=(id,key,body='',opts=[])=>{
   topic=id;lesson=/^lesson-[1-4]$/.test(id)?Number(id.at(-1)):0;lastGame=null;
   return answer(body||script(key),[link(id),...opts],'Talk',key)
  };
  if(/(?:where|which|what).*(?:school|practicum held|conducted)|where.*(?:place|teach|taught)|who.*(?:supervis|mentor|observed|algu)|who (?:is|was) (?:mr |mahendra)/.test(q)&&!/feedback|advise|suggest|change|wrong/.test(q))
   return say('classroom-setup','school',script('school'),[link('supervisor-feedback')]);
  if(/(?:number of|how many|how much|total|size|age|old|what grade|which grade|who were|which class|how big|who took part|who participated).*(?:class|children|pupils?|students?|learners?|participants?|7a|they|kids|grade)|^who (?:took part|participated)|^how old (?:were|are) they|class size/.test(q)&&!/learned|pass|improv|game|plays?|attend|absent|score|missed|answered|lessons?/.test(q))return say('target-group','class',script('class')+' Kelvin taught them at Skeldon High School.',[ask('How did he support reading?')]);
  if(/(?:what|which|how many).*(?:percent|pass mark|failed|scored|passed|missed the lesson|absent|improved by)|test score|pre test|post test|percentage/.test(q)&&!/powerpoint|slide/.test(q))return say('lesson-evaluations',null,'The report doesn’t give a count or a percentage for that. Kelvin describes what students could explain during the activities and in the oral follow-up.',[link('oral-followup'),['Ask Kelvin',()=>contact(raw)]]);
  if(/(?:how (?:many|long|much)|total|duration).*(?:minute|time|hours?|altogether|in all|combined)|^how long (?:did it take|was it)$/.test(q)&&!/make|build|creat|project|prep|construction|game|study|video/.test(q))return say('plan-of-approach','duration','Each lesson lasted 70 minutes. The four lessons totalled 280 minutes, or 4 hours and 40 minutes.');
  if(/(?:(?:what|how|why).*(?:after lesson 1|feedback|suggestion|changed|different after)|why.*(?:teams|individu)|(?:what|how).*algu)/.test(q))return say('supervisor-feedback','change',faq[5][2],[ask('Show me an example')]);
  if(/(?:struggl|weak|difficul|poor|low|support|help|unable|couldnt|could not|cant|cannot|trouble|not able|non ).*read|read.*(?:struggl|difficult|support)|nonreaders/.test(q))return say('purpose','support',script('support'),[play(gameById('knock-knock-game')),ask('Show me an example')]);
  if(/what.*(?:7a|student|children|they|learners).*(?:learn|achiev)|what.*(?:findings|results)|was (?:it|the study) (?:successful|effective)/.test(q)&&!num)return say('lesson-evaluations','results','Grade 7A studied digital citizenship and online safety. '+script('results'),[link('oral-followup'),ask('Show me an example')]);
  if(/what (?:was|is) (?:the |his )?(?:main |research )?(?:problem|issue)|why.*(?:grade 7a|chosen|choose this topic)/.test(q))return say('problem','aim',faq[2][2]+' '+script('aim'),[link('purpose')]);
  if(/how (many|much).*?(?:tickets|scenarios|colou?rs)/.test(q))return say('lesson-2','tickets','Kelvin prepared 16 scenarios, four for each colour.',[link('handouts-2')]);
  if(/how many.*cards/.test(q)&&[3,4].includes(target)){const key=target===3?'box':'cards';return say('lesson-'+target,key,script(key),[link('handouts-'+target)])}
  if(num>=1&&num<=4&&!/why|when|after|supervis|quiz|slide|page|video|film|handout|construction|days|timeline|week|how many|how long|duration|plan|reflect|feedback|changed/.test(q)&&/what (?:did|does|is|was|were)|about|tell me|explain|describe|summari|cover|teach|learn|^(?:lesson ?[1-4])$/.test(q)){
   if(/games|materials|activities|resources|creat|make|built|use/.test(q))return gamesMenu(num);
   return lessonInfo(num)
  }
  if(/what.*(?:study|practicum|project|portfolio).*(?:about|focus)|^tell me about (?:the )?(?:study|portfolio)/.test(q))return say('problem','why','Kelvin Sooknanan’s study explored digital citizenship and online safety with 22 Grade 7A students at Skeldon High School. '+script('why'),[link('objectives'),ask('What did Grade 7A learn?')])
 }
 if(!hereGame&&!/\b(it|its|that|this|there|more|example|another|next|previous)\b/.test(q))lastGame=null;
 return false
}

// Derive counts, timings and comparisons from the plans. Keep observations
// separate from targets and use the report when the question asks for evidence.
function evidence(q,raw,ns,game,prev){
 const n=ns[0],numbers=ns.length?ns:[1,2,3,4],p=book.plans[n];
 const pages=numbers.map(i=>['plan-'+i,book.plans[i].pages[0]]);
 const pair=numbers.length>1;
 if(/^(?:how|where) (?:did|does|can|should) (?:kelvin|he|the teacher) (?:find|know|measure|assess|check|evaluate|test)/.test(q)&&prev.first&&prev.kind==='objectives'&&!/lesson|objective \d/.test(q)&&/it|that/.test(q)){
  return planResponse('how assessed',[prev.n],'objectives',[null,prev.n,prev.first],raw,false)
 }
 if(/(?:video|film|clip|recording)/.test(q)&&/how long|duration|runtime|length/.test(q)){
  const found=records.filter(r=>r[5]==='media'&&(!n||r[2]===n)&&/ seconds$/.test(r[4]));
  if(found.length){
   const mins=r=>{const s=Math.round(+r[4].match(/([\d.]+) seconds$/)[1]);return Math.floor(s/60)+' min '+s%60+' sec'};
   return fact(found.map(r=>r[1]+' · '+mins(r)).join('\n'),unique(found.map(r=>r[0])))
  }
 }
 if(/how many.*(?:objective|target|goal)|(?:objective|goal).*how many/.test(q)&&!n&&/entire|in total|altogether|lessons|four plans|lesson plans/.test(q)){
  return planResponse(q,numbers,'objectives',null,raw,false)
 }
 if(/(?:fewest|most|more|least|fewer|same number).*(?:objective|learning goal)|(?:objective|goal).*(?:most|fewest|same number)/.test(q)&&pair){
  const counts=numbers.map(i=>book.plans[i].objectives.length);
  const target=(/fewest|least|fewer/.test(q)?Math.min:Math.max)(...counts);
  const chosen=numbers.filter((_,i)=>counts[i]===target);
  return fact((chosen.length>1?'Lessons '+chosen.join(' and ')+' each have ':'Lesson '+chosen[0]+' has ')+target+' specific objectives. '+numbers.filter(i=>!chosen.includes(i)).map(i=>'Lesson '+i+' has '+book.plans[i].objectives.length+'.').join(' '),pages)
 }
 if(/(?:longest|shortest|longer|shorter|most time|least time|how much longer|more time)/.test(q)&&/lesson|activit|game|stage|introduction|closure|conclusion/.test(q)&&!/mak|develop the|create|build|construct/.test(q)){
  const pool=numbers.flatMap(i=>{
   const plan=book.plans[i],j=stageIndex(q,plan);
   return plan.stages.map(([label,m,t,l,pg],k)=>({n:i,m,pg,label,what:label==='Developmental Stage '+(plan.stages.length-3)?['','CyberTown','Hallway Dash','Credit Detective','Knock Knock'][i]:label,k})).filter(x=>j!==null?x.k===j:/digital|game/.test(q)?x.k===plan.stages.length-3:true)
  });
  pool.sort((a,b)=>(/shortest|least time/.test(q)?1:-1)*(a.m-b.m));
  if(pool.length){
   const chosen=pair?numbers.map(i=>pool.find(z=>z.n===i)).filter(Boolean).sort((a,b)=>pool.indexOf(a)-pool.indexOf(b)):pool.filter(r=>r.m===pool[0].m);
   const extra=pair?' The difference between the longest and shortest is '+Math.abs(chosen[0].m-chosen.at(-1).m)+' minutes.':'';
   return fact(chosen.map(z=>'Lesson '+z.n+' · '+z.what+' takes '+z.m+' minutes.').join('\n')+extra,chosen.map(z=>['plan-'+z.n,z.pg]))
  }
 }
 if(n&&/\b(?:handout|review sheet)\b/.test(q)&&/what (?:does|is|was|are)|summari|outline|overview|describe|contents/.test(q)&&!/\b(?:page \d|phishing|scam|password|safe action|visitor|question \d|credit|plagiarism|privacy|right to|definition)\b/.test(q)){
  const id=n===4?'review-4':'handout-'+n;
  const sheets=report(id);
  if(sheets.length)return fact(sheets[0][1]+'\n'+sheets.map(r=>r[4]).join('\n\n'),sheets.map(r=>[r[0],r[3]]),{kind:'page',n})
 }
 if(n===4&&/review sheet|handout/.test(q)&&/question [123]|code sent|friend posts|popular post/.test(q)){
  const j=/question 1|code sent/.test(q)?0:/question 2|friend posts/.test(q)?1:2;
  return fact(['Keep the six-digit code private. A visitor who asks for it is asking for a security code.','The right to privacy applies. A friend should ask before posting a picture that includes you.','Check the claim against a trusted source before sharing it. That supports the right to accurate information.'][j],[['review-4',1],['plan-4',1]],{n,kind:'page'})
 }
 if(/how long.*(?:games|activities)|(?:how many|total|sum|combined|altogether|how much|percentage|portion).*(?:minutes?|time|hours?)|(?:time|duration).*(?:across|combined|in total)/.test(q)&&/(?:all|combined|together|total|each|lessons|across|proportion|percentage|portion|altogether|games|activities)/.test(q)&&!/built|created|developed|construction|took to|made|make|prepar/.test(q)){
  const stage=/\bstage \d|introduction|closure|conclusion/.test(q);
  const times=numbers.map(i=>{
   const plan=book.plans[i],last=plan.stages.length-3;
   const j=stage?stageIndex(q,plan):/digital game|computer game|video game/.test(q)?last:null;
   const selected=plan.stages.filter((a,k)=>j!==null?k===j:/developmental/.test(q)?k>0&&k<=last:/\b(?:games?|activities)\b/.test(q)?k===last||k===last-1:true);
   return selected.reduce((m,x)=>m+x[1],0)
  });
  const total=times.reduce((a,b)=>a+b,0),whole=numbers.length*70;
  if(n&&!pair&&/(?:games|activities)/.test(q)&&!/digital game|computer game|video game/.test(q)&&!stage){
   const names=[[],['Roll and Decide','CyberTown'],['Spin the Wheel','Hallway Dash'],['Mystery Box','Credit Detective'],['True or False','Knock Knock']][n];
   const pairStages=book.plans[n].stages.slice(-4,-2);
   return fact('Lesson '+n+' allocates '+total+' minutes to the two games. '+names[0]+' takes '+pairStages[0][1]+' minutes and '+names[1]+' takes '+pairStages[1][1]+' minutes.',pairStages.map(r=>['plan-'+n,r[4]]),{n,kind:'time'})
  }
  if(total)return fact(numbers.map((i,k)=>'Lesson '+i+' · '+times[k]+' minutes').join('\n')+'\n'+(pair?'Total · '+total+' minutes':'')+(total>=120?' ('+Math.floor(total/60)+' hours and '+total%60+' minutes).':'')+(total<whole?' That’s '+Math.round(total/whole*1000)/10+'% of the planned time.':''),numbers.flatMap(i=>[['plan-'+i,book.plans[i].pages[0]],['plan-'+i,book.plans[i].stages.at(-1)[4]]]))
 }
 if(/what (?:did|could) (?:students|they|learners|pupils|the class|grade 7a) (?:learn|achieve|understand|remember)|how (?:do|did|can) (?:you|kelvin|we) know|were .*objectives.*(?:met|achieved)|evidence of (?:learning|improvement)|were (?:they|students) successful|how effective/.test(q)&&!/objective \d/.test(q)){
  const obs=n?'Kelvin’s reflection on Lesson '+n+'\n'+reflectionNotes[n]+'\n\n':'';
  return fact(obs+'Kelvin checked understanding by listening to individual explanations. In the later oral follow-up, students recalled key terms and described how they would respond to familiar situations. This gives evidence of what they could explain, but it doesn’t establish how many met each objective.',[...(n?reflectionSources[n]:[]),'lesson-evaluations','oral-followup'],{n,kind:'report'})
 }
 if(/(?:which|what) (?:specific )?objective|objective.*(?:associated|match|relat|link)|which (?:stage|activity|game).*objective/.test(q)&&!game&&!/objective \d/.test(q)&&!/\bobjectives\b/.test(q)){
  const keys=terms(q).filter(w=>!['objective','specific','learn','know','skill','stage','teach','require','should','expect','target','identify','student','involve','relate'].includes(w));
  const matches=numbers.flatMap(i=>book.plans[i].objectives.map((o,k)=>({n:i,j:k+1,words:terms(o+' '+checks[i][k])}))).map(r=>({...r,h:keys.filter(w=>r.words.includes(w)).length})).sort((a,b)=>b.h-a.h);
  if(matches[0]?.h&&matches[0].h>matches[1]?.h)return planResponse(q,[matches[0].n],'objectives',[null,matches[0].n,matches[0].j],raw,false)
 }
 if(/(?:which lesson|where|what lesson|lessons?).*(?:plagiarism|phishing|scams|online dangers|cyberbullying|giving credit|digital rights)|(?:phishing|scams|plagiarism|cyberbullying).*(?:which lesson|where)/.test(q)&&!n&&!/specific objectives?/.test(q)){
  const i=/plagiarism|giving credit/.test(q)?3:/digital rights/.test(q)?4:2;
  return fact('Lesson '+i+' · '+lessons[i-1].name+'\n'+script('plan-'+i),[['plan-'+i,1],'lesson-'+i],{n:i,kind:'topic'})
 }
 if(/how.*(?:dice|die|picture board).*(?:work|choose|used|play|number)|why.*(?:two|2|second|0|zero).*(?:die|dice)|what.*(?:die|dice).*(?:show|face|numbers)|why.*(?:die|dice).*(?:6|zero|0)/.test(q)&&!/cardboard|make|build|construct/.test(q)){
  return fact('The first die gives 1 to 6. The second has three faces marked 0 and three marked 6. Adding 0 selects pictures 1 to 6, while adding 6 selects pictures 7 to 12. That lets one roll reach every picture on the board.',[['die-1',1],['die-2',1],['picture-board',1]],{n:1,kind:'case'})
 }
 if(/how many.*(?:cards|statements|tickets|cases|visitors|missions|situations|pictures|scenarios|examples)/.test(q)&&n&&!/objective|powerpoint|slides|must|need|should|correct|expected|classify|identify/.test(q)){
  const playable=/visitor|cases|mission|knock knock|cybertown|hallway|detective/.test(q);
  const rows=records.filter(r=>r[2]===n&&r[5]===(playable?'case':'card'));
  const count=unique(rows.map(r=>r[3])).length;
  if(count)return fact((playable?['','CyberTown','Hallway Dash','Credit Detective','Knock Knock'][n]:rows[0][1].split(' ·')[0])+' has '+count+' '+(playable?['','situations','missions','cases','visitors'][n]:['','pictures','tickets','cards','statements'][n])+'.'+(n===2&&!playable?' There are four tickets per category.':''),[rows[0][0]],{n,kind:'case'})
 }
 if(/(?:who|which|what|where|how|why|cite|source|reference|year|book|find|author)/.test(q)){
  const citations=report('references').filter(r=>{
   const words=clean(r[4]).split(' ');
   return words[0].length>3&&(' '+q+' ').includes(' '+words[0]+' ')||q.includes(words.slice(0,3).join(' '))||/critically reflective teacher/.test(q)&&words[0]==='brookfield'
  });
  if(citations.length){
   const sections=records.filter(r=>r[5]==='report'&&citations.some(c=>clean(r[4]).includes(clean(c[4]).split(' ')[0])));
   return fact([...sections.map(r=>'“'+r[4]+'”'),...citations.map(r=>r[4])].join('\n\n'),[...sections.map(r=>r[0]),'references'],{kind:'report'})
  }
 }
 if(/which scholar|which author|in the literature|reference list|literature review.*(?:mention|name|cite)|research.*(?:illustration|instruction|evidence)/.test(q))return lookup(raw,0,'report reference');
 if(/(?:lesson|stage|activity).*(?:participation points|points recorded)|(?:how|when|where|who).*(?:award|record|track|keep|assign|tally|earn|give|count).*(?:points|participation)|how (?:are|were) (?:the )?points/.test(q)&&!/classquest.*(?:create|made|built)/.test(q)){
  return fact('Kelvin used ClassQuest to choose a student for a turn and record participation points. In Lesson 1, the points also count towards the team and carry over. Lesson 4 ends with the totals from all four lessons.',['classquest-game',['plan-1',2],['plan-4',2]],{kind:'report'})
 }
 if(n&&/(?:how many|what number|how much|what percentage).*(?:correct|safe action|step|classify|identify|statement|pass|example|situation|need|should|must|visitor)|(?:minimum|out of|at least).*(?:correct|actions?|cards?|situations?|examples?|visitors?)/.test(q)&&!/students (?:passed|scored)|marks/.test(q)){
  const j=game?.[2]||(/slides|discussion|examples|statements/.test(q)?1:/visitors|steps|situation/.test(q)?checks[n].length:0);
  return planResponse('explain how assessed',[n],'objectives',j?[null,n,j]:null,raw,false)
 }
 if(/(?:what|which) (?:is |are |was |were )?(?:the )?(?:main |research )?(?:topic|subject|title) (?:of |for )?(?:the |his )?(?:study|project|portfolio)/.test(q)){
  return fact(faq[1][2],['home','problem'])
 }
 if(/(?:chapter|ch) [1-5]/.test(q)&&/about .+|say|mention|findings|evidence|state|describe how|discuss|why|which|compare|explain how|what (?:problem|challenge|limitation|approach|benefit|recommendation|change)/.test(q)&&!/about (?:chapter|ch) [1-5]$/.test(q)){
  const chapter=q.match(/(?:chapter|ch) ([1-5])/)[1];
  const match=[['problem','purpose','objectives','limitations'],['target-group','teaching-approaches'],['plan-of-approach','classroom-setup','construction','construction-timeline'],['reflective-teaching','lesson-reflections','supervisor-feedback'],['lesson-evaluations','oral-followup','recommendations','benefits','next-development']][+chapter-1];
  const id=match.find(id=>terms(titles[id]||id).some(w=>terms(q).includes(w)));
  if(id&&report(id).length)return fact(report(id).map(r=>'“'+r[4]+'”').join('\n\n'),[id],{kind:'report'});
  return lookup(raw,0,'report reflection','chapter-'+chapter)
 }
 return false
}

// Source addresses are resolved against the same document list used by the previewer.
const book=window.KBstudy, records=book.rows;
const report=id=>records.filter(r=>r[0]===id);
const unique=list=>Array.from(new Set(list));
let dialogue={},queryId=0,thinking=null;
const sourceLabel=(id,page=0)=>{
 const d=docs.find(v=>v.id===id);
 if(d)return [d.title+(page?' · '+(d.type==='PowerPoint'?'slide ':'p. ')+page:''),()=>launch(d,page||1)];
 if(/^film-[1-4]$/.test(id)&&page>0){
  const name=report(id).find(r=>r[5]==='film')[1],stamp=Math.floor(page/60)+':'+String(Math.floor(page%60)).padStart(2,'0');
  return [name+' · '+stamp,()=>{
   go(id);const v=el(id).querySelector('video');
   if(!v)return;
   v.pause();v.preload='metadata';v.currentTime=Math.max(0,page-.08)
  }]
 }
 const game=games.find(v=>v.id===id);
 if(game)return [game.title,()=>go(game.lesson?'games-'+game.lesson:'classquest')];
 if(!el(id))return null;
 const section=el(id),p=section.closest('[data-page]'),title=section.querySelector('h2,h3')?.textContent;
 const name=titles[id]||title||id;
 return [(p?.id.startsWith('chapter-')&&!id.startsWith('chapter-')&&!/^Chapter/.test(name)?'Ch. '+p.id.slice(-1)+' · ':'')+name,()=>go(id)]
};
function cite(row,addresses){
 if(addresses.length)window.portfolioStudio?.project(row,addresses);
 const links=[],seen=new Set();
 for(const ref of addresses){
  if(!ref)continue;
  const [id,p]=typeof ref==='string'?[ref,0]:ref;
  const link=sourceLabel(id,p);
  if(link&&!seen.has(link[0])){seen.add(link[0]);links.push(link)}
 }
 if(!links.length)return;
 const refs=document.createElement('div');refs.className='kb-citations';refs.setAttribute('aria-label','Portfolio sources');
 for(const [name,action] of links.slice(0,8)){
  const ref=document.createElement('button');ref.type='button';ref.textContent=name;ref.title='Open '+name;ref.onclick=action;refs.append(ref)
 }
 row.append(refs);if(row.offsetHeight<log.clientHeight-16)log.scrollTop=log.scrollHeight;
 else log.scrollTop+=row.getBoundingClientRect().top-log.getBoundingClientRect().top-12
}
function fact(text,refs=[],state={}){
 const row=answer(text,[],'Talk',false);
 dialogue={...state,text,refs};
 if(state.n){lesson=state.n;topic='lesson-'+lesson;lastGame=null}
 const top=refs[0]&&(typeof refs[0]==='string'?[refs[0]]:refs[0]);
 previousAction=top?sourceLabel(...top)?.[1]:null;
 cite(row,refs);return true
}
function unsupported(raw){
 raw=visitorText||raw;
 fact('I couldn’t verify that in Kelvin’s portfolio.',[]);
 const a=document.createElement('button');a.type='button';a.className='kb-referral';a.textContent='Ask Kelvin a question';
 a.onclick=()=>contact(raw);log.lastElementChild.append(a);log.scrollTop=log.scrollHeight;
 return true
}
function normalizeQuestion(raw){
 const numbers={one:1,two:2,three:3,four:4,five:5,first:1,second:2,third:3,fourth:4,fifth:5};
 return clean(raw.replace(/\blessons?\s+([1-4])\s*,\s*([1-4])\s*,?\s*(?:and\s+)?([1-4])(?:\s*,?\s*(?:and\s+)?([1-4]))?\b/gi,(_,a,b,c,d)=>'lessons '+[a,b,c,d].filter(Boolean).join(' and ')).replace(/\b(lessons?\s*(?:[0-9]+|one|two|three|four))['’]s\b/gi,'$1').replace(/\blessons?\s+([1-4])\s*[-–]\s*([1-4])/gi,'lessons $1 through $2')).replace(/\b(?:learning intentions?|learning targets?|what did (?:kelvin|he) want (?:them|the class|the students|students|pupils) to (?:achieve|learn|know)|intended learning outcomes?)\b/g,'objectives').replace(/\b(lesson|objective|stage|plan) (?:no |number |num )/g,'$1 ').replace(/\b(lesson(?: plan)?|objective|stage) (?:no |number )?([1-4])s\b/g,'$1 $2').replace(/\b(?:l|lsn|less|lesson)\s*(?:no |number )?(\d+)\b/g,'lesson $1')
 .replace(/\b(first|second|third|fourth|fifth|\d+(?:st|nd|rd|th)) (?:specific )?(lesson|stage|objective|chapter|slide)\b/g,(_,x,y)=>y+' '+(numbers[x]||parseInt(x)))
 .replace(/\b(one|two|three|four|five|first|second|third|fourth|fifth)\b/g,x=>numbers[x])
 .replace(/\b(\d+)(?:st|nd|rd|th)\b/g,'$1')
 .replace(/\b(obj|objs|objecives|objetives|obectives|objctives|objectves|objectivs|objectivies|objectivess|objectiv)\b/g,'objectives')
 .replace(/\b(?:objec|obje|obje[c]?t)\w+\b/g,x=>near(x,'objectives')?'objectives':x)
 .replace(/\b(?:specific|specfic|specifc)\s+learning\b/g,'specific').replace(/\b(?:lesson|plan) plan (\d)/g,'lesson $1 plan')
}
function requestedLessons(q){
 const nums=[];
 for(const m of q.matchAll(/\blessons?\s*(?:no |number )?(\d+)((?:\s+(?:(?:and|vs|or|to|through|versus|with|compared to) )\d+\b)*)/g)){
  nums.push(+m[1]);const rest=m[2].match(/\d+/g)?.map(Number)||[];
  if(/to|through/.test(m[2])&&rest[0]<=4)for(let i=Number(m[1])+1;i<rest[0];i++)nums.push(i);
  nums.push(...rest)
 }
 return unique(nums)
}
const planKinds=[['objectives',/\b(objectives?|goals?|aims?|targets?|learning outcomes?|expected outcomes?|competenc(?:ies|y)|success criteria|cpc)\b|(?:meant|supposed|expected|should|able|need|needed|required) to (?:do|know|learn|identify|achieve)|what (?:should|must|would|can) (?:the )?(?:class|students?|learners?|pupils?) (?:do|accomplish|know|learn|achieve|be able)/],
 ['knowledge',/\b(previous|prior|prerequisite|entry|background|assumed) (?:knowledge|behaviou?r|skills?|learning)|already (?:knew|know)|before (?:lesson|the lesson)/],
 ['evaluation',/\b(evaluat\w*|assess\w*|measur\w*|tested|assessed|graded|criteria for success|check for understanding)\b|how (?:did|would).*check/],
 ['tools',/\b(equipment|materials?|resources?|teaching aids?|supplies|tools|manipulatives|apparatus|media needed)\b/],
 ['content',/\b(content|key (?:terms|concepts)|lesson notes|notes of lesson|vocabulary|definitions?)\b/],
 ['time',/how (?:long|much time|many minutes)|\b(duration|timings?|minutes?|time allocated|start time|schedule|periods?|timetable)\b/],
 ['stages',/\b(stages?|introduction|warm up|starter|closure|conclusion|closing|wrap up|steps|sequence|procedure|developmental|teacher s activity|learner s activity|teachers activit\w*|learners activit\w*)\b|what (?:did|would|do|does) (?:the )?(?:(?:students|teacher|learners|class|kelvin|he) )(?:do|say)\b/],
 ['topic',/topic|subject matter|lesson title/],['reflection',/reflect|what went (?:well|wrong)|how did it go/]];
function selectedKind(q){return planKinds.find(([,rx])=>rx.test(q))?.[0]}
const objectiveStages=[[],[1,3,4],[2,3,4],[2,3],[2,3]];
const checks=[[],[
 'During the guided discussion, each student explains digital citizenship in their own words with at least 80% accuracy.',
 'In Roll and Decide, teams of four classify at least two illustrations correctly as safe or unsafe.',
 'In CyberTown, teams give safe advice in at least two of three situations.'],[
 'Students classify at least three of the four PowerPoint examples correctly as cyberbullying or not cyberbullying.',
 'Students classify at least one wheel card as cyberbullying, phishing, a scam or a safe choice and state a safe response.',
 'In Hallway Dash, students must choose the safe action at all three steps for at least one situation.'],[
 'Students choose the right action before using someone else’s work in at least two out of three cases.',
 'In Credit Detective, the team identifies the original creator and selects the correct credit line.'],[
 'Students decide whether at least one statement is true or false and correct any false statement.',
 'In Knock Knock, teams choose a response that protects their rights for at least three of four visitors.']];
const gameLessons=[[/roll and decide/,1,2],[/cyber ?town/,1,3],[/spin the scam|spin the wheel|colou?r wheel/,2,2],[/hallway ?dash/,2,3],[/mystery (?:bag|box)/,3,1],[/credit ?detective/,3,2],[/true (?:or |and )?false/,4,1],[/knock ?knock/,4,2]];
function stageIndex(q,p){
 if(/warm up|introduct|starter/.test(q))return 0;
 if(/closure|closing|wrap up/.test(q))return p.stages.length-2;
 if(/conclusion|concluding/.test(q))return p.stages.length-1;
 const n=q.match(/\bstage (?:number )?(\d+)/);
 if(n)return +n[1]>0&&+n[1]<p.stages.length-2?+n[1]:-1;
 return null
}
function planResponse(q,ns,kind,game,raw,follow){
 const multi=ns.length>1,refs=[],result=[],fields=planKinds.filter(([k,rx])=>rx.test(q)).map(([k])=>k);
 let first=Number(q.match(/objectives? (?:number |no )?(\d+)/)?.[1])||0;
 if(!first&&follow&&dialogue.kind==='objectives'&&/^\d$/.test(q))first=+q;
 if(!first&&follow&&dialogue.kind==='objectives'&&!/lesson/.test(q))first=+(q.match(/(?:about|the|explain|mean|elaborate on|number|for) (\d+)(?: 1)?$/)?.[1]||0);
 if(!first&&follow&&dialogue.kind==='objectives'&&!/lesson/.test(q))first=+(q.match(/\b(\d+) 1\b/)?.[1]||dialogue.first||0);
 if(!first&&game&&kind==='objectives'&&!multi)first=game[2];
 const stageMode=/(?:\bstage |warm up|introduct|closure|closing|conclusion|wrap up)/.test(q);
 if(stageMode&&!first&&!/which stage/.test(q))kind='stages';
 const assess=!!(follow&&dialogue.assess&&/^(?:and |what about |how about |the |number )/.test(q)&&!/exact|verbatim|wording/.test(q))||/assess|evaluat|measur|testing|tested|check|how (?:did|does|was|is|can).*?(?:achiev|know|met|reach)|what activit|which (?:game|activit|stage)|simpl|explain|break (?:it |them )?down|in (?:plain|your own)/.test(q);
 const count=/how many|number of|count|total/.test(q);
 
 if(kind==='objectives'&&count&&!first&&!/what are|list|name|state|tell me/.test(q)){
  const sum=ns.reduce((a,n)=>a+book.plans[n].objectives.length,0);
  return fact((multi?sum+' specific objectives in total.\n':'')+ns.map(n=>'Lesson '+n+' has '+book.plans[n].objectives.length+' specific objectives.').join('\n'),ns.map(n=>['plan-'+n,book.plans[n].pages[0]]),{kind,n:ns.at(-1),ns})
 }
 for(const n of ns){
  const p=book.plans[n],id='plan-'+n,head='Lesson '+n,base=p.pages[0];
  const page=v=>refs.push([id,v]);
  const append=(txt,title)=>result.push((title?head+' · '+title+'\n':'')+txt);
  const stages=p.stages;
  if(kind==='objectives'){
   if(first>p.objectives.length){page(base);append(head+' has '+p.objectives.length+' specific objectives. There is no objective '+first+' in that plan.');continue}
   const chosen=first?[first-1]:p.objectives.map((_,i)=>i);
   const detail=chosen.map(i=>{
    page(p.pages[i]);
    if((n===2&&i===1)||(n===3&&i===1)||(n===4&&i===0))page(p.pages[i]+1);
    const stage=stages[objectiveStages[n][i]];
    if(assess){page(stage[4]);return (i+1)+'. '+checks[n][i]+(/which stage|how|activit|assess|evaluat|measur/.test(q)?' '+stage[0]+' lasts '+stage[1]+' minutes.':'')}
    return (i+1)+'. '+p.objectives[i]
   });
   append((first?head+' · Objective '+first:assess?head+' · How each objective is checked':head+' has '+p.objectives.length+' specific objectives.')+'\n'+detail.join('\n\n'));
   if(!assess&&fields.includes('tools'))append(p.tools.map(x=>'• '+x).join('\n'),'Resources');
   if(assess&&/exact|word for word|verbatim/.test(q))append(chosen.map(i=>p.objectives[i]).join('\n'),'Plan wording');
  }else if(kind==='stages'||kind==='time'){
   let i=stageIndex(q,p);
   if(i===null&&game&&game[1]===n)i=objectiveStages[n][game[2]-1];
   if(i===null&&follow&&dialogue.stage!=null&&/there|that|it|how long|what did/.test(q))i=dialogue.stage;
   if(i===-1||i>=stages.length){page(base);append(head+' has '+(stages.length-3)+' developmental stages.');continue}
   if(i!==null){
    const [label,duration,teacher,pupils,pg]=stages[i];page(pg);
    const act=/learners?|pupils?|students?|children|class do/.test(q),teach=/teacher|kelvin|instructor|he do/.test(q);
    const short=kind==='time'||/how long|how much time|how many minutes|duration/.test(q);
    const chunks=[head,label+' · '+duration+' minutes'];
    if(!short||/what|describe|explain|happen/.test(q)){
     if(teach||!act)chunks.push('Teacher\n'+teacher);
     if(act||!teach)chunks.push('Learners\n'+pupils)
    }
    append(chunks.join('\n'));if(n===3&&i===stages.length-1)page(4);if(!multi)return fact(result.join('\n\n'),refs,{n,kind:'stages',stage:i})
   }else if(kind==='time'&&!/each stage|break|split|allocat|distribution|divid/.test(q)){
    page(1);append(head+' lasts 70 minutes.'+(/start|clock|what time|scheduled/.test(q)?(p.time?' The scheduled time is '+p.time+'.':' The plan gives no start time.'):''))
   }else{
    page(base);page(stages.at(-1)[4]);const total=stages.reduce((s,a)=>s+a[1],0);
    const teacher=/teacher|kelvin/.test(q),pupils=/students?|learner|pupils?/.test(q);
    append(stages.map(([label,min,t,l])=>label+' · '+min+' minutes'+(teacher?'\n'+t:'')+(pupils?'\n'+l:'')).join('\n'),total+' minutes')
   }
  }else if(kind==='knowledge'){page(1);append(p.knowledge,'Previous knowledge')}
  else if(kind==='content'){page(base);append(p.content.trim(),'Lesson content')}
  else if(kind==='tools'){page(base);append(p.tools.map(x=>'• '+x).join('\n'),'Resources')}
  else if(kind==='topic'){page(1);append(p.topic,'Topic')}
  else if(kind==='evaluation'){page(base);page(p.pages.at(-1));append(/exact|verbatim|wording/.test(q)?p.exam:checks[n].map((v,i)=>(i+1)+'. '+v).join('\n')+'\n'+p.exam.slice(p.exam.indexOf('Participation points')).trim(),'Evaluation')}
  else if(kind==='reflection'){
   refs.push(...reflectionSources[n]);append(reflectionNotes[n],'Kelvin’s reflection')
  }else return false
 }
 if(multi&&kind==='time'&&!stageMode)result.push('Total time for these lessons is '+(ns.length*70)+' minutes.');
 return fact(result.join('\n\n'),refs,{n:ns.at(-1),ns,kind,first,assess})
}
function cancelSearch(){
 ++queryId;thinking?.remove();thinking=null
}
const filler=new Set('used use using based lesson plan chapter example answer portfolio find study according background given asked tell summary class section page discuss briefly summarise summarize describe mean meant give explain provide question syllabus related report information say slide handout activity game did kelvin'.split(' '));
const terms=s=>unique(words(s).filter(w=>!filler.has(w)).map(w=>w.replace(/(?:ing|ed)$/,'').replace(/(?:ing|ion)$/,'').replace(/z/g,'s')));
let vectors=null,termRows=null,df;
function buildSearch(){
 if(termRows)return;
 df=new Map();
 termRows=records.map(r=>{
  const set=new Set(terms(r[1]+' '+r[4]));
  for(const w of set)df.set(w,1+(df.get(w)||0));
  return set
 });
 vectors=new Int8Array(Uint8Array.from(atob(book.vectors),x=>x.charCodeAt(0)).buffer)
}
function excerpt(r,keys){
 const t=r[4];
 if(t.length<460)return t;
 const sentences=t.split(/(?<=[!?\.])\s+(?=[A-Z“])|\s+(?=[A-Z]{3,}(?: [A-Z]+)* )/);
 const value=s=>terms(s).reduce((v,w)=>v+(keys.includes(w)?1:0),0);
 let i=sentences.reduce((best,s,j)=>value(s)>value(sentences[best])?j:best,0);
 let out=sentences[i];
 while(i+1<sentences.length&&out.length+sentences[i+1].length<370)out+=' '+sentences[++i];
 return out
}
async function retrieve(raw,n=0,kind='',target=''){
 const ticket=queryId;
 const status=thinking=document.createElement('div');
 status.className='kb-searching';status.setAttribute('role','status');status.textContent='Checking Kelvin’s portfolio…';log.append(status);log.scrollTop=log.scrollHeight;
 buildSearch();
 const keys=terms(raw),weight=w=>Math.log(1+records.length/(df.get(w)||1));
 const total=keys.reduce((a,w)=>a+weight(w),0)||1;
 let v;
 try{v=await inference.embed(raw)}catch(e){console.warn('Using the text index',e.message)}
 if(ticket!==queryId)return;
 status.remove();thinking=null;
 const candidates=[];
 for(let i=0;i<records.length;i++){
  const r=records[i];
  if(n&&r[2]!==n||kind&&!kind.split(' ').includes(r[5])||target&&(target.startsWith('chapter-')?el(r[0])?.closest('[data-page]')?.id!==target:r[0]!==target))continue;
  let dot=0,norm=0,lex=0,hits=0;
  if(v)for(let j=0;j<384;j++){const z=vectors[i*384+j];dot+=v[j]*z;norm+=z*z}
  const sim=dot/Math.sqrt(norm||1),set=termRows[i];
  for(const w of keys){
   if(set.has(w)){lex+=weight(w);hits++}
   else if(w.length>=6&&[...set].some(k=>near(w,k)))lex+=weight(w)*.7
  }
  const cover=lex/total;
  const score=.62*sim+.38*cover-.016*Math.log(set.size+1);
  candidates.push({r,score,sim,cover,hits})
 }
 const sorted=candidates.sort((a,b)=>b.score-a.score);
 const best=sorted[0];
 if(!best||!keys.length&&!target||!(best.cover>=.52&&(!v||best.sim>.15)||best.sim>.51&&best.cover>.12||best.sim>.61&&best.hits||best.sim>.68&&kind))return unsupported(raw);
 if(/^(?:why (?:was|did|does|is)|what (?:was|is) the reason)/i.test(raw)&&best.r[5]==='film'&&!/\b(?:because|reason|so that|to help|so (?:the|each|they)|in order to)\b/i.test(best.r[4])){
  return fact('The video shows how it was done. I couldn’t verify the reason for that choice.\n“'+excerpt(best.r,keys)+'”',[[best.r[0],best.r[3]]],{n:best.r[2],kind:'passage'})
 }
 if(best.r[5]==='film'&&/how|procedure|process|steps/i.test(raw)){
  const film=report(best.r[0]).filter(r=>r[5]==='film');
  let j=film.indexOf(best.r);
  if(/\bdi(?:e|ce)\b/i.test(raw)&&best.r[2]===1)j=film.findIndex(r=>r[4].includes('pair of dice'));
  const passage=film.slice(Math.max(0,j),Math.max(0,j)+3).map(r=>r[4]).join(' ');
  return fact(best.r[1]+'\n“'+passage+'”',[[best.r[0],film[Math.max(0,j)][3]]],{n:best.r[2],kind:'passage',request:raw})
 }
 const chosen=[best.r];
 const compare=/difference|compared?|both|contrast|examples|evidence|related|connect|how did|why did/i.test(raw);
 if(compare||best.r[5]==='film'){
  const next=sorted.slice(1,18).find(s=>s.score>best.score-.112&&s.r[4]!==best.r[4]&&(s.r[0]!==best.r[0]||s.r[5]==='film')&&s.hits);
  if(next)chosen.push(next.r)
 }
 return fact(chosen.map(r=>(r[5]==='slide'?r[1]+' · slide '+r[3]:r[1])+'\n“'+excerpt(r,keys)+'”').join('\n\n'),chosen.map(r=>[r[0],r[3]]),{n:n||best.r[2],kind:'passage',request:raw})
}
function lookup(raw,n=0,kind='',target=''){retrieve(raw,n,kind,target).catch(()=>{if(thinking){thinking.remove();thinking=null;unsupported(raw)}});return true}

// Only the companion speaks these overviews. The article itself contains the report.
const chapterAnswers=[null,
 ['Kelvin noticed that Grade 7A used devices every day but struggled to explain which online choices were safe or responsible. He designed four lessons around situations students already faced, such as deciding what to share. He also describes how absences, limited catch-up time and team answers affected what he could learn about individual students.',['statement-of-problem','purpose','objectives','limitations']],
 ['The 22 students in Grade 7A were 11 to 12 years old. Kelvin connects their physical, social and cognitive development to his teaching choices. Short team discussions gave students time to think. Pictures, spoken prompts and individual turns helped students who found the written instructions difficult.',['target-group','social-development','cognitive-development','teaching-approaches']],
 ['Kelvin planned four 70-minute lessons. Students practised making safe choices, spotting online dangers, crediting creators and protecting digital rights. Kelvin shows how he made the printed activities, slides, handouts, games and ClassQuest. The dated working files span 52 days, with several sets under revision at the same time.',['plan-of-approach','classroom-setup','construction','construction-timeline']],
 ['After Lesson 1, Mr. Mahendra Algu pointed out that team answers made it hard to tell who understood. Kelvin began asking one student at a time to explain a choice. In Lesson 2 that meant identifying a warning sign, in Lesson 3 it meant defending a verdict with a clue, and in Lesson 4 it meant naming the right a decision protected.',['supervisor-feedback','reflection-2-2','reflection-3-3','reflection-4-3']],
 ['The lesson evaluations and a later oral check at Skeldon High School showed how students applied what they had learned. Kelvin recommends giving individuals turns, supporting readers, involving classmates watching the screen and checking each learner with a new situation. He also describes how he would adapt the games for home practice and track progress.',['lesson-evaluations','oral-followup','recommendations','benefits','next-development']]
];
const reflectionNotes=['',
 'Illustrated cards and CyberTown gave students familiar decisions to discuss. Mr. Mahendra Algu noticed that most questions went to teams, so Kelvin could hear a correct answer without knowing who understood. He kept the examples and began giving students thinking time before asking one person to explain.',
 'In Spin the Scam and Hallway Dash, individuals identified a warning sign and chose a safe response. A message requesting a PIN under a deadline gave them two clues. Kelvin saw that students watching the run also needed a job, such as listening for a warning sign to discuss afterwards.',
 'Students used the Mystery Bag to decide when to ask permission or give credit. In Credit Detective, Kelvin asked a student to explain which clue supported a verdict. Finding and reading clues could take most of a turn. Next time, he would ask one student to find a clue and another to explain it.',
 'Students corrected false statements and explained which right a choice in Knock Knock protected. ClassQuest recorded participation. To check understanding, Kelvin wanted each learner to respond to a fresh situation, such as someone wanting to post a classmate’s picture.'
];
const reflectionSources=[[],['supervisor-feedback','reflection-1-4'],['reflection-2-2','reflection-2-3'],['reflection-3-3','reflection-3-2'],['reflection-4-4','reflection-4-3']];
const sectionCodes=new Map(Object.entries(book.headings||{}).filter(([,title])=>/^\d+\./.test(title)).map(([id,title])=>[title.split(' ')[0],id]));
function askReport(raw,q,prev){
 const collegeQuery=/^(?:cpce|what does cpce (?:mean|stand for)|what is cpce|what s the name of the college|(?:what|which) (?:college|institution)(?: is this| is it)?|what (?:is|s) kelvin s college)$/.test(q);
 const affiliation=/\b(?:what|which|where|is|does)\b.*\b(?:college|institution|cpce)\b/.test(q)&&/\b(?:practicum|portfolio|attend|attends|studying|study at|enrolled|teacher candidate|student at|affiliated|belong|kelvin from)\b/.test(q);
 if(collegeQuery||affiliation){
  const college=document.querySelector('.footer-inner .college-name').textContent;
  return fact('Kelvin’s Practicum II portfolio is for '+college+' (CPCE). He taught Grade 7A at Skeldon High School.',['home','classroom-setup'],{kind:'report'})
 }
 const code=raw.match(/\b([1-5]\.\d+(?:\.\d+)?)(?!\.\d)\b/)?.[1];
 const id=sectionCodes.get(code);
 const chapter=Number(q.match(/\b(?:chapter|chap|ch) ?([1-5])\b/)?.[1]);
 const wantsBrief=/\b(?:summari[sz]\w*|summary|summaries|recap|overview|briefly|in short|main points|sum up|short version)\b/.test(q);
 const navigate=/^(?:(?:please|can you|could you) )*(?:go to|open|take me|bring me|jump to|show me|scroll to|navigate|view|visit)\b/.test(q)&&!wantsBrief;
 const ns=requestedLessons(q);
 const n=Number(id?.match(/^reflection-([1-4])$/)?.[1])||ns[0]||(/^(?:and|what about|how about|what were|what was|how did|summari[sz]e) /.test(q)&&prev.kind==='reflection'?prev.n:0);
 const reflection=/reflect|weakness|strength|shared screen|learning environment|what went (?:well|wrong)|what worked|what would .* change/.test(q);
 const results=/\b(?:results?|findings|evidence of learning|what (?:could|did) (?:the )?(?:students|class|learners) (?:learn|understand|explain|demonstrate)|lesson evaluations?)\b/.test(q)&&!/\b(?:marks?|scores?|test results|points?|percentage|rank|how many|objective|lesson plan)\b/.test(q);
 if(results&&ns.length&&ns.every(i=>i>=1&&i<=4)){
  const keys=ns.map(i=>'evaluation-'+i);
  if(navigate){go(keys[0]);return true}
  return fact(keys.map(k=>'“'+report(k)[0][4]+'”').join('\n\n'),keys,{kind:'report',n:ns.length===1?n:0})
 }
 if(navigate){
  const target=id||(reflection&&n&&n<=4&&ns.length<=1?'reflection-'+n:null);
  if(target&&titles[target]){go(target);return true}
  return false
 }
 if(/^(?:quiz|play|open|take|start|stop|mute|change|turn|switch|set|watch|launch|read it|tell me a joke)\b/.test(q)&&!wantsBrief)return false;
 if(id&&!/slide|page |score|percentage|minute/.test(q)){
  if(id==='lesson-reflections')return fact(...chapterAnswers[4],{kind:'report'});
  if(id==='reflection-'+n)return fact(reflectionNotes[n],reflectionSources[n],{kind:'reflection',n});
  const root=el(id);
  const rr=records.filter(x=>x[5]==='report'&&root?.contains(el(x[0])));
  if(rr.length){
   const parts=rr.map(x=>x[4]);
   if(wantsBrief&&parts.length>1){
    const main=unique(rr.map(x=>x[0])).map(k=>rr.find(x=>x[0]===k)[4].split(/(?<=\.) (?=[A-Z])/)[0]);
    return fact(main.slice(0,4).join(' '),[id],{kind:'report'})
   }
   if(parts.length<=4)return fact(parts.map(t=>'“'+t+'”').join('\n\n'),[id],{kind:'report'});
   return fact('Kelvin covers '+unique(rr.map(x=>x[1])).join(', ')+'.',[id],{kind:'report'})
  }
 }
 if(!ns.length&&chapter&&(wantsBrief||/^(?:what (?:is|was|does|did)|tell me about|explain|describe|what s in|what happens in|what is in) (?:in )?(?:chapter|ch|chap) ?[1-5](?: about| cover| discuss| say| include| contain)?$/.test(q))&&!/objective|recommendation|benefit|limitation|assumption|time|specific|about (?:the|why|how) /.test(q))return fact(...chapterAnswers[chapter],{kind:'report'});
 if(wantsBrief&&!chapter&&/^(?:please |can you )?(?:summari[sz]e|give me (?:a )?(?:summary|overview) of|sum up) (?:the |this |kelvin s )?(?:study|whole (?:study|report)|report|portfolio|all (?:5 )?chapters)$/.test(q))return fact(chapterAnswers.slice(1).map(([t],i)=>'Chapter '+(i+1)+'\n'+t).join('\n\n'),[1,2,3,4,5].map(i=>'chapter-'+i),{kind:'report'});
 if(n&&n<=4&&ns.length<=1&&(reflection||chapter===4||prev.kind==='reflection'&&/^(?:and |what about |how about )?lesson [1-4]$/.test(q))&&!/objective|lesson plan|duration|slide \d|how many/.test(q)){
  if(/learning environment|shared screen/.test(q))return fact(['',
   'The shared display let Kelvin stop at a situation for everyone to discuss. The student at the controls had the clearest role. Kelvin suggested asking a listener to explain what made the response safe.',
   'Hallway Dash caught students’ attention, but after a run Kelvin needed to bring the class back to the message. He suggested giving observers a warning sign to listen for while someone else played.',
   'One screen showed the copyright slide and the other showed ClassQuest. During Credit Detective, finding and reading clues could take most of one turn. Kelvin suggested sharing the task between a student who finds a clue and a classmate who explains it.',
   'The whole class could hear the visitor in Knock Knock while one player chose a reply. Kelvin saw a need to give everyone a question after each turn, such as which right the request put at risk.'
  ][n],[[],['reflection-1-2'],['reflection-2-2'],['reflection-3-1','reflection-3-3'],['reflection-4-3']][n],{kind:'reflection',n});
  if(/introduction|opening|clos(?:ure|ing)|conclusion/.test(q)){
   const anchor='reflection-'+n+'-'+(/introduction|opening/.test(q)?1:n===2?3:4);
   const p=report(anchor)[n===2&&anchor.endsWith('-3')?1:0];
   if(p)return fact('“'+p[4]+'”',[anchor],{kind:'reflection',n})
  }
  if(/(?:summari|summary|recap|overview|weakness|strength|what went|what worked|what would|^reflect|reflection[s]? (?:on|for|of|in) lesson [1-4]$|lesson [1-4] (?:analysis|reflection[s]?)$)/.test(q)||prev.kind==='reflection'&&/lesson [1-4]$/.test(q))return fact(reflectionNotes[n],reflectionSources[n],{kind:'reflection',n});
  return lookup(raw,n,'reflection','chapter-4')
 }
 if(ns.length||/\b(?:slide|plan|objective|lesson|quiz|game rules|page)\b/.test(q))return false;
 const area=q.match(/\b(physical|social|cognitive) development\b/);
 if(area){const section=area[1]+'-development';return fact(report(section)[0][4],[section],{kind:'report'})}
 if(/reflective teaching|reflection (?:in|on) action/.test(q)&&!/who wrote|author|references|book|cite/.test(q))return fact('Schön distinguishes adjusting the lesson while teaching from reviewing it afterwards. Brookfield also asks teachers to check their assumptions against learners’ perspectives, colleagues’ views, research and their own experience. Kelvin uses his lecturer’s feedback, the lesson materials and classroom excerpts to review his teaching.',['reflective-teaching','references'],{kind:'report'});
 if(/oral (?:follow up|followup|check)|follow up at skeldon/.test(q))return fact('Kelvin asked students to explain their decisions aloud at Skeldon High School after the four lessons. Students described how to respond to online dangers, credit creators and protect personal information. The oral format let students who struggled with written prompts explain what they understood.',['oral-followup'],{kind:'report'});
 if(wantsBrief&&/benefits|recommendations|future development|next steps/.test(q)){
  if(/benefits/.test(q))return fact('Kelvin learned to design clues and slides around the reasoning he wanted to hear. Mr. Algu’s feedback also changed how he used ClassQuest to select individuals and ask follow-up questions.',['benefits'],{kind:'report'});
  if(/recommendations/.test(q))return fact('Kelvin recommends giving individuals turns alongside team work, keeping reading manageable, giving observers a task and checking each student with a new situation.',['recommendations'],{kind:'report'});
  return fact('Kelvin would keep using the materials in class, adapt games for phones and tablets at home, and privately track attempts so he could revisit difficult decisions.',['next-development'],{kind:'report'})
 }
 return false
}

function investigate(raw){
 const q=normalizeQuestion(raw),prev=dialogue;
 if(studyAndExhibition(q,prev)||askReport(raw,q,prev))return true;
 if(/^(?:who (?:was|is|wrote|invented|developed|made)|what (?:is|was|are|were)|how many|tell me about|where (?:is|was)) /.test(q)&&/\b(?:favourite|favorite|weather|capital of|world cup|date of birth|address of|phone number of|email address of|salary|girlfriend|boyfriend|personal life|private life|home address of|lives in|kelvin live|personal phone|individual grades)\b/.test(q))return unsupported(raw);
 if(/^(?:which|what) (?:lesson|plan) (?:was|is) (?:that|this|it)(?: in)?$/.test(q)&&prev.n)return fact('Lesson '+prev.n+' · '+lessons[prev.n-1].name,prev.refs,{...prev});
 if(/^(?:can you |please )?(?:show (?:me )?(?:the |your )?(?:sources?|evidence)|sources?|where (?:did you (?:get|find|see|read)|is) (?:this|that|it)(?: from)?|cite (?:it|that|your sources?)|which page|what page|what is your source)$/.test(q)&&prev.refs?.length){
  const names=unique(prev.refs.map(r=>sourceLabel(...(Array.isArray(r)?r:[r]))?.[0]).filter(Boolean));
  return fact('You can check '+names.join(' and ')+'.',prev.refs,{...prev})
 }
 if(/^(read (?:it|that|your answer)(?: again| aloud)?|repeat (?:it|that)|say that again)$/.test(q)&&latestReply){readReply(latestReply);return true}
 if(/^(?:start|play|take|open|go|bring|launch|scroll|watch|visit|navigate|jump|view|close|stop|enable|disable|mute|turn|switch|set|change)\b|quiz me|test me|guide me|take me|give me a tour|^show me around|^show me (?:the )?(?:games?|slides?|handouts?|lesson plans?|videos?|chapter \d|lessons? \d)$/.test(q))return false;
 const ns=requestedLessons(q),game=gameLessons.find(([rx])=>rx.test(q)),all=/all (?:4 |the |the 4 )?(?:lessons|lesson plans)|each (?:of the )?(?:4 )?lesson|every lesson|across (?:the )?lessons/.test(q);
 const numeral=/^(?:and |what about |how about |for )?(?:the )?(?:lesson )?(\d+)(?: 1)?$/.exec(q);
 let kind=selectedKind(q);
 const follow=!!prev.kind&&(/^(?:what should |what if |how should |and |also |what about|how about|what if|same |why |explain (?:the|it|that|them)|how (?:was|were|is|are|did)|what did (?:the )?(?:students|teacher)|how long|simpl|break|number |(?:the )?(?:next|previous) lesson)|\b(it|that|those|them|these|there|its|they)\b/.test(q)||!!numeral);
 if(ns.some(n=>n<1||n>4))return fact('The portfolio has four lesson plans, for Lessons 1 through 4.',['construction']);
 if(prev.pending&&numeral&&!ns.length&&+numeral[1]<=4&&+numeral[1]>0)ns.push(+numeral[1]);
 if(all||/^(?:compare |list )?(?:the )?(?:lessons|lesson plans) (?:1 )?through 4$/.test(q))ns.splice(0,ns.length,1,2,3,4);
 if(!ns.length&&game)ns.push(game[1]);
 if(!ns.length&&/\b(?:dice|die|picture board|roll and decide)\b/.test(q))ns.push(1);
 const namedLesson=ns.length>0;
 if(!ns.length&&/\b(?:slide|page|card|ticket|statement|picture) \d+\b/.test(q)&&prev.n)ns.push(prev.n);
 if(!ns.length&&kind&&/plan [1-4]\b/.test(q))ns.push(Number(q.match(/plan ([1-4])\b/)[1]));
 if(!ns.length&&kind&&/lesson|specific objective/.test(q)&&/last lesson|final lesson/.test(q))ns.push(4);
 if(ns.length===1&&game&&game[1]!==ns[0]&&/objectives?|which stage|when was|used in/.test(q))return fact('Kelvin used that activity in Lesson '+game[1]+'. '+checks[game[1]][game[2]-1],[['plan-'+game[1],book.plans[game[1]].pages[game[2]-1]]],{n:game[1],kind:'objectives',first:game[2]});
 if(!ns.length&&kind==='objectives'){
  const implied=/cyberbullying|phishing|scams?|online dangers/.test(q)?2:/plagiarism|credit|permission/.test(q)?3:/rights and responsibilities|digital rights/.test(q)?4:0;
  if(implied)ns.push(implied)
 }
 if(!ns.length&&prev.n&&/^(?:(?:and |what about )?(?:the )?)?(?:next|previous) lesson$/.test(q)){
  const n=prev.n+(q.includes('next')?1:-1);if(n>0&&n<5)ns.push(n);else return fact('Kelvin planned four lessons.',['construction'])
 }
 const broad=/\bstudy\b|overall|general objective|chapter 1|of the project|of the practicum/.test(q);
 if(!ns.length&&!broad&&!/which lesson|where did|other lessons|all lessons|the study/.test(q)&&(follow||kind&&/objective|prior|previous|assess|resources?|material|stage|closure|evaluation|introduction|time allocated|content|topic|reflection|knowledge/.test(q))){
  const n=prev.n||lesson||Number(el(location.hash.slice(1))?.closest('.resource-lesson')?.dataset.lesson);
  if(n&&n<=4&&!/chapter|how long.*(?:make|creat|build|took)|research|teaching approach/.test(q))ns.push(n)
 }
 const n=ns[0]||0;
 const scoped=namedLesson||/\b(?:it|that|its|this|those|these|them|they|there|his lesson|same|and what)\b/.test(q)?n:0;
 if(evidence(q,raw,ns,game,prev))return true;
 if(!kind&&(follow||prev.pending)&&['objectives','knowledge','time','evaluation','stages','tools','reflection','topic','content'].includes(prev.kind)&&
  (numeral||prev.pending||/^(?:and |what about |how about |same |(?:the )?(?:next|previous) lesson|explain (?:it|that|them)|simpl|break|number )/.test(q)))kind=prev.kind;
 if(prev.kind==='objectives'&&follow&&!/lesson/.test(q)&&(/assess|measur|evaluat|met|tested|achieved|activity|stage|check/.test(q)||/\b\d+ 1\b/.test(q)))kind='objectives';
 if(/(?:student|pupil|learner).*(?:score|marks|passed|who failed|percentage|personal details|full names|list of names)|(?:pass rate|how many (?:passed|failed)|percentage of (?:the )?(?:class|students)|individual scores|student names|class roster)/.test(q)){
  return fact('Kelvin reports what students could explain and how they applied the ideas. The report doesn’t give a verified breakdown of individual marks or a pass rate.',['lesson-evaluations','oral-followup'])
 }
 if(/who.*(?:supervis|mentor|observed)|who (?:was|is).*(?:algu|mahendra)/.test(q))return fact(script('school'),['classroom-setup','supervisor-feedback']);
 if(/feedback|supervisor|algu|change.*(?:first lesson|lesson 1|teams?|individual)|why.*(?:individual|team|group answers)|(?:team|group).*individual|after lesson 1/.test(q)&&!/who (?:was|is) (?:the |his )?(?:supervisor|teacher)|who supervised/.test(q)){
  return fact('In Roll and Decide, several students answered together. That made it hard for Kelvin to hear each learner’s reasoning. Mr. Mahendra Algu flagged the number of questions going to teams. Kelvin then allowed thinking time and asked individual students to explain their choices. In Hallway Dash, for instance, a student had to point out the warning sign in a message.',['supervisor-feedback','lesson-reflections',['plan-2',2]],{kind:'report'})
 }
 if(/(?:non readers?|struggl\w* (?:to|with) read|couldn t read|cannot read|reading (?:support|difficult|problem|challenge)|read aloud|weak readers?|low literacy|poor readers?|difficulty reading)/.test(q)&&!/read aloud (?:the|lesson|your)/.test(q)){
  return fact('Some students in Grade 7A needed support reading the scenarios. Kelvin paired illustrations with spoken prompts and accepted oral answers. In Knock Knock, hearing a visitor’s request let a student decide what to protect. In the follow-up, Kelvin could listen for the reasoning behind that choice.',['target-group','lesson-reflections','oral-followup','knock-knock-game'],{kind:'report'})
 }
 if(/(?:long|when|days|time|date).*(?:build|create|construct|mak|develop(?!mental)|prepar)|timeline|construction dates/.test(q)){
  const times=report('construction-timeline');
  return fact(times.filter((r,i)=>!i||!n||ns.some(x=>r[4].startsWith('Lesson '+x))||/classquest/i.test(q)&&/classquest/i.test(r[4])).map(r=>r[4]).join('\n'),['construction-timeline'])
 }
 if(/^(?:what (?:were|are|was|is)|list|name|show me|give me|cite) (?:all )?(?:the |his |kelvin s )?(?:sources|references|works cited|bibliography)(?: used| in the (?:report|portfolio))?$/.test(q))return fact(report('references').map(r=>r[4]).join('\n\n'),['references']);
 const page=+(q.match(/\b(?:page|slide) (\d+)/)?.[1]||0);
 if(page&&n&&/what|explain|describe|say|about|summari|text|read/.test(q)){
  const id=/slide/.test(q)?'slides-'+n+(/basic|earlier|teaching slides/.test(q)&&n!==2?'-basic':''):/handout|sheet/.test(q)?n===4?'review-4':'handout-'+n:'plan-'+n;
  const hits=report(id).filter(r=>r[3]===page);
  if(!hits.length)return unsupported(raw);
  return fact(hits.map(r=>r[1]+'\n'+r[4]).join('\n\n'),[[id,page]],{n,kind:'page'})
 }
 if(kind==='objectives'&&(broad||!n&&!/specific|lesson|plan|stage|expected|objective \d|student|pupil/.test(q))){
  return fact('Kelvin set four objectives for the study.\n'+report('objectives').map((r,i)=>(i+1)+'. '+r[4]).join('\n'),['objectives'],{kind:'report'})
 }
 if(!n&&/specific objectives?|lesson (?:goals?|objectives?)|learning outcomes|which lesson plan|knowledge (?:was|is) required|what .*expected to|what .*need to achieve/.test(q)&&kind)return fact('Which lesson do you mean?',[],{kind,pending:true});
 if(game&&/which lesson|what lesson|where did.*use/.test(q))return fact('Lesson '+game[1]+'. '+checks[game[1]][game[2]-1],[['plan-'+game[1],book.plans[game[1]].pages[game[2]-1]]],{n:game[1],kind:'objectives',first:game[2]});
 if(!n&&/lesson plans?|specific objectives?|students? (?:expected|required)|what .*need to achieve/.test(q)&&kind==='objectives')return fact('Which lesson do you mean?',[],{kind,pending:true});
 if(n&&kind&&(!/make|made|design|construct|game rules|handout|slide \d|card \d/.test(q)||kind==='objectives')&&(!/study|chapter/.test(q)||/lesson [1-4]/.test(q))&&(!game||!/\b(case|clue|suspect|visitor|mission|creator|dan|poster|photo)\b/.test(q))){
  return planResponse(q,ns,kind,game,raw,follow)
 }
 if(ns.length>1&&/compar|contrast|differ|focus|learn|cover|theme|teach|summary|summari/.test(q)){
  return fact(ns.map(i=>'Lesson '+i+' · '+lessons[i-1].name+'\n'+script('plan-'+i)).join('\n\n')+'\n\nEach lesson lasts 70 minutes. '+ns.map(i=>'Lesson '+i+' sets '+book.plans[i].objectives.length+' objectives.').join(' '),ns.map(i=>['plan-'+i,1]),{n:ns.at(-1),ns,kind:'topic'})
 }
 for(const [id,c] of Object.entries(book.cases)){
  if(q.includes(clean(c.title).replace(/^the /,''))||/credit detective/.test(q)&&q.includes('case '+id)||prev.caseId===id&&(follow||/\b(?:clue|proof|evidence|jordan|maya|credit|owner|plagiarism|creator)\b/.test(q))&&!game&&!/lesson/.test(q)){
   const answer=c.answers.map(x=>x.replace(/\. Correct\.$/,'').replace(/^(.*?)\. \1\./,'$1.').replace(/\.\./g,'.'));
   const j=/fix|correct credit|credit line|should|repair|permission/.test(q)?2:/plagiari|why|wrong|happened|verdict|violation/.test(q)?1:/who|creator|owner|made/.test(q)?0:-1;
   const info=/clue|evidence|prove/.test(q)?c.clues.map(v=>v.label+(v.proof?' · Evidence':' · Background')+'\n'+v.text).join('\n'):j>=0?answer[j]:c.story+'\n'+answer.slice(1).join('\n');
   return fact(c.title+'\n'+info,['credit-detective'],{n:3,kind:'case',caseId:id})
  }
 }
 const visitor=records.find(r=>r[5]==='case'&&r[2]===4&&q.includes(clean(r[1])));
 if(visitor)return fact(visitor[1]+'\n'+visitor[4],['knock-knock-game'],{n:4,kind:'case'});
 const card=Number(q.match(/\b(?:card|ticket|picture|statement) (?:number )?(\d+)/)?.[1]);
 if(card&&n){
  const row=records.find(r=>r[5]==='illustration'&&r[2]===n&&r[1].endsWith('Card '+card));
  return row?fact(row[1]+'\n'+row[4],[[row[0],row[3]]],{n,kind:'card'}):unsupported(raw)
 }
 if(/\b(?:define|meaning|what do|what s|what is|what are|means|explain|difference|compare|describe|examples?)\b/.test(q)&&!/(?:example|slide|handout|make|card|case|character|scenario)/.test(q)){
  const hits=[],refs=[];
  for(const i of ns.length?ns:[1,2,3,4]){
   for(const line of book.plans[i].content.split('\n')){
    const key=clean(line.split(':')[0]);
    if(line.includes(':')&&!line.endsWith(':')&&key.length>3&&(' '+q+' ').includes(' '+key+' ')&&!hits.includes(line)){hits.push(line);refs.push(['plan-'+i,book.plans[i].pages[0]])}
   }
  }
  if(hits.length)return fact(hits.join('\n\n'),refs,{n:+refs[0][0].slice(-1),kind:'definition'})
 }
 if(/how|what|which|why|explain/.test(q)&&/case|mission|clue|visitor|where did|story/.test(q)&&/credit detective|hallway dash|cybertown|knock knock/.test(q))return lookup(raw,n,'case');
 if(/handout|review sheet|teaching slides/.test(q)&&/according|say|mention|provide|include|advice|examples?|define|which|what was|how |says|explain/.test(q))return lookup(raw,n,/slides/.test(q)?'slide':'print illustration',n&&/handout|review sheet/.test(q)?n===4?'review-4':'handout-'+n:'');
 if(/(?:in|from|during|according to) (?:the )?(?:video|film|making of)|how (?:did|does).*?(?:make|build|create|assemble|construct).*(?:dice|cardboard|card|box|wheel|powerpoint|illustrat|picture|material)|what.*(?:used to make|used to build)/.test(q))return lookup(raw,scoped,'film');
 if(game&&/case|mission|clue|scenari|visitor|story|message|sent|prize|warning|safe action|correct answer|character|example|response/.test(q))return lookup(raw,n,'case card');
 if(/according to|who wrote|what did .* say about|cited|reference for|researcher|theor|brookfield|dewey|vygotsky|bruner|study by|what evidence|how does .* connect|how did .* support/.test(q))return lookup(raw,namedLesson?n:0,'report reflection reference');
 if(/(?:what|which|how).*(?:game|activit).*(?:play|used?|in |for |during |include|available|introduced|created)|(?:games|activities) (?:for|in|of) lesson/.test(q)&&n&&!game&&!/why|how to|how do|how did|how many/.test(q)){
  const list=byLesson(games,n);return fact('Lesson '+n+'\n'+list.map(g=>g.title+' · '+g.desc).join('\n\n'),['games-'+n],{n,kind:'games'})
 }
 if(ns.length===1&&(namedLesson||scoped)&&/what |who |why |how |which |where |when |explain|identify|describe|analyse|analyze/.test(q)&&!/(game|activit|about lesson|lesson \d (?:about|cover|teach|on)|lessons?|slide|handout|video|plan)/.test(q.replace(/lesson \d/g,''))&&terms(q).length>=2&&!/feedback|learned|learn in|teach in|taught|focus|change|chapter/.test(q))return lookup(raw,n);
 return false
}

let visitorText="";
// Correct the search copy only. Keep the visitor's original wording in chat.
const commonTypos = new Map();
for(const row of [
 'whats wats whts wuts wahts whtz whuts', 'what wat wht wut waht whatt whta whaat wath wha whst whut wot wt whas',
 'where whre wher weree wherr werre whr', 'which wich whch whcih', 'why whhy wy whi yyy whye',
 'who whos hu whoo wwho whu wo', 'how hw hwo howw', 'many mny maney', 'students stdnts studens studnts',
 'was ws wz wuz waz wsa', 'were wr wer wherre weere', 'did dd diid', 'does duz ds','is iz iss','are r ar',
 'the teh tha da th thw te', 'of ov fo', 'for fr', 'about abt abut bout abotu abou',
 'you u yu', 'me mee', 'your ur', 'can cn cud', 'please plez pls plz plss','give giv gime gimme', 'tell tel tll', 'take tke tkae', 'show shw sho shwo',
 'chapter chap ch chp chpr chptr chpter chaptr chapt chpt chapte chapta chater chaptor chapetr', 'chapters chaps chptrs',
 'lesson lssn lsn les lesn leson lessn lsnn lesin lessin lessson lessom lesan lsson lsso lession lesoon', 'lessons lsns lesns lssns lessns',
 'objective obj objctv objetive objecive obective objecitve', 'objectives objs objctvs objetivs objctives objctivs objtives objecivs objecitves obectivs',
 'specific spcfic specefic spesific specfic spcific spefic spcfc speicfic', 'purpose perpus purpus purpse purpous prps purpouse purposs pupose purpos puropse porpuse perpose purps prpse',
 'study studee studi studey stdy stydy studdy stduy','kit kitt kt', 'display dsplay disply displai dysplay dsplai','miscellaneous misc miscel miscl miscelaneous miscelanious miscallaneous miscellenous',
 'individual indiv indvidual indivdual', 'portfolio portfoilo portfoli eportfolio porfolio', 'exhibition exibition exibtion exhibtion exhibiton exibishun',
 'kelvin kelvn kelv kelven kelvinss kelivn klevin', 'kellobot kelobot kellobt kellobott kelobott', 'algu alguue algoo alghu',
 'cpce ccpe cpec cpcee', 'grade grd gr', 'school schl skool sch', 'teach tch teech', 'teacher tchr techer',
 'digital digtal digitl dijital', 'citizenship citzenship citzenshp ctznship', 'phishing phising phishin pishing', 'cyberbullying cyberbulling cyberbulying',
 'plagiarism plagirism plagerism plagairism plagrism plagirsm', 'rights rghts', 'online onlne','feedback fdbk feedbak',
 'first frst fst', 'second scnd secnd', 'third thrd', 'fourth frth', 'three thre treee', 'four fourr',
 'summary summry sumary', 'summarise summariz summarize sumrise sumarize summerize sumrize','explain expln xplain explan',
 'plan pln', 'slides sldes', 'games gmes', 'materials matrials mats matrls materals', 'classquest classqest clasquest', 'hallway halway', 'knock knok',
 'time tme', 'long lng','name nme', 'through thru', 'open opn opne', 'there thr dere thare', 'and nd', 'want wanna', 'with wit wth',
 'them dem', 'this dis ths', 'that dat tht', 'include inclde includ', 'required reqired reqd requird requred rekwiard','used usd ussed','made maed',
 'lessonplan lesonplan lessonpln','lessonplans lesonplans'
]){
 const [word,...alts]=row.split(' ');for(const k of alts)commonTypos.set(k,word)
}
const studyLexicon=new Set(('optional compulsory mandatory necessary required event exhibit exhibition setup guidelines explain what when where why who how which would could describe summarise summary meaning define benefits conclusions recommendations limitations assumptions methodology purpose design construction objectives objective evaluation evaluate materials resources games examples definition goals general specific stages duration curriculum teaching classroom strategies development student students evidence assessment prior knowledge activity activities digital literacy lesson lessons chapter chapters practicum college education skeldon kelvin sooknanan cyril potter mahendra algu supervisor supervised feedback classquest cybertown cyberbullying bullying phishing privacy copyright safe safety citizenship plagiarism scams suspicious personal information responsibilities reflection reflective participation equipment discussion lessonplan lessonplans hallway dash knock credit detective mystery wheel spinner follow display kit miscellaneous portfolio individual project study teacher candidate candidates presentation present presented include included photos photographs question problem statement sources research references conclusion approach learning environment strengths weaknesses handouts slides powerpoint illustrate reading difficulties game teach taught outcomes videos pictures').split(' '));
const exactWords=new Set(('which if do a their you your out did does being how say called all had on my went are site else his them to too two there then tell whom who has have she he was is me for an it yes no now why some would let may every only be am give one done should other three four five first second third fourth fifth versus compare each next previous not dont never without guide study kit used name held lessons what about that those class data result results whats could school where chosen both story were happen spelling hows notes movie lesson game website grades get grade chat games visit heard helped found learn teaching decide claim hear understand stop close thanks work took this again tutor right home take show open music sound mute unmute hello help play pause change off turn quiz watch start flip dance can cards wrong weather cheese capital france today know read past grammar good personal teacher feedback age old new many per long hand hints clues changes follow reason like sizes back tutorial students explain doing classes load font using effects settings programming methods calculate cost world history message small usual pass private textbook hungry weekend year meaning tall earlier stage watched answer percentage fever favourite credit several money speaker alone objects code exam number last ever least user food friend exhibit optional compulsory mandatory necessary required guidelines when costing date recommendation financial floor training shown asking side achievements dates something unknown whether online choice').split(' '));
let spellBuckets;
function prepareSpelling(){
 if(spellBuckets)return;
 const counts=new Map();
 for(const row of records)for(const w of (row[1]+' '+row[4]).toLowerCase().match(/[a-z]+/g)||[]){
  exactWords.add(w);
  if(w.length>4&&w.length<23)counts.set(w,(counts.get(w)||0)+1)
 }
 for(const w of studyLexicon)counts.set(w,Math.max(1,counts.get(w)||0));
 spellBuckets=new Map();
 for(const [w,count] of counts){
  if(count===1&&!studyLexicon.has(w)&&w.length<8)continue;
  const group=spellBuckets.get(w.length)||[];
  group.push([w,studyLexicon.has(w),count]);spellBuckets.set(w.length,group)
 }
}
// Bounded edit distance with adjacent transpositions. Reuse rows across candidates.
const rowsForSpelling=[new Uint8Array(28),new Uint8Array(28),new Uint8Array(28)];
function typoCost(a,b,max){
 let [prev2,prev,row]=rowsForSpelling;
 for(let j=0;j<=b.length;j++)prev[j]=j;
 for(let i=1;i<=a.length;i++){
  row[0]=i;let min=i;
  for(let j=1;j<=b.length;j++){
   let d=Math.min(prev[j]+1,row[j-1]+1,prev[j-1]+Number(a[i-1]!==b[j-1]));
   if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d=Math.min(d,prev2[j-2]+1);
   row[j]=d;min=Math.min(min,d)
  }
  if(min>max)return max+1;
  const old=prev2;prev2=prev;prev=row;row=old
 }
 return prev[b.length]
}
const spellingCache=new Map();
function closestTerm(w){
 if(commonTypos.has(w))return commonTypos.get(w);
 if(w.length<4||w.length>22||exactWords.has(w)||studyLexicon.has(w))return w;
 if(spellingCache.has(w))return spellingCache.get(w);
 // Accept joined words only at meaningful portfolio boundaries.
 for(let j=3;j<=w.length-3;j++){
  const a=w.slice(0,j),b=w.slice(j);
  if(studyLexicon.has(a)&&studyLexicon.has(b)&&!['cybertown','classquest','cyberbullying','powerpoint'].includes(w))return a+' '+b
 }
 const reduced=w.replace(/([a-z])\1{2,}/g,'$1');
 if(exactWords.has(reduced)||studyLexicon.has(reduced))return reduced;
 const max=w.length>=10?3:w.length>=5?2:1;
 let choice=w,best=Infinity,alt=Infinity;
 for(let j=w.length-max;j<=w.length+max;j++)for(const [word,core,count] of spellBuckets.get(j)||[]){
  if(reduced[0]!==word[0]&&reduced[1]!==word[0]&&reduced[0]!==word[1])continue;
  const cap=core?max:Math.min(max,w.length>=8?2:1);
  const d=typoCost(reduced,word,cap);
  if(d>cap||d>Math.max(w.length,word.length)*.34||!core&&w.length<5)continue;
  const score=d+.17*(w[0]!==word[0])+.09*(w.at(-1)!==word.at(-1))-.20*core-.022*Math.min(Math.log(count+1),5);
  if(score<best){alt=best;best=score;choice=word}else alt=Math.min(alt,score)
 }
 if(alt-best<.075&&choice.replace(/s$/,'')!==w.replace(/s$/,''))choice=w;
 if(spellingCache.size>550)spellingCache.clear();
 spellingCache.set(w,choice);return choice
}
function understandQuestion(input){
 if(!input||/https?:\/\/|@/.test(input))return input;
 prepareSpelling();
 const text=input.replace(/^y (?=\w)/i,'why ').replace(/\b([a-z]+)(\d+)\b/gi,(m,w,n)=>/^(?:lesson|chapter|slide|page|stage|objective|lsn|ch|les)$/.test(closestTerm(w.toLowerCase()))?closestTerm(w.toLowerCase())+' '+n:m)
 .replace(/\b[a-z]+\b/gi,w=>{const key=w.toLowerCase(),word=closestTerm(key);return key===word?w:word})
 .replace(/\b(?:les+onplan|lessonpln)(s?)\b/gi,'lesson plan$1')
 .replace(/\b(lesson|chapter|slide|stage|page|objective|plan) (?:no\.? |number )?(too|tow|tu|twoo|won|wan|tree|thre|fore|fiv)\b(?!\s+(?:the|lesson|chapter|grade|[0-9]|students|his|class|kelvin|this|a|me|you|their|each|every|all|these|that|which|our|school|on|when|what|an)\b)/gi,(_,w,n)=>w+' '+(/^t(?!hr|re)/i.test(n)?2:/^w/i.test(n)?1:/^tr|^thr/i.test(n)?3:/^fiv/i.test(n)?5:4))
 .replace(/\b(lesson|chapter|objective|stage|slide|page) (?:to|for) (\d+)\b/gi,'$1 $2')
 .replace(/\b(grade) (?:seven|7) ?a\b/gi,'grade 7a')
 .replace(/\b(?:specif(?:ic)?|spesific) (?:aims?|goals?)\b/gi,'specific objectives')
 .replace(/\b(?:kello ?bot|hey kellobot)[, ]+(?=what|how|why|when|where|could|can|tell|show|open|which|who)/i,'')
 .replace(/^(?:pls|please|can you|could you|would you|will you|can u|hey|hi)[, ]+(?=what|which|why|how|where|who|tell|show|open|take|give|summari|explain|list|describe)/i,'');
 return text.replace(/\b(lesson|chapter|stage|slide) (to|for)(?=\s*(?:[?!.,]|$))/gi,(_,unit,n)=>unit+(n.toLowerCase()==='to'?' 2':' 4')).trim()
}

function studyAndExhibition(q,prev){
 if(/^(?:whats|what s|what is|what does) (?:the )?cpce(?: stand for| mean)?$/.test(q))
  return fact('CPCE stands for Cyril Potter College of Education. It’s where Kelvin presented his teaching materials at the Individual Study Kit Display.',['home','miscellaneous'],{kind:'display'});
 if(/^(?:what (?:is kellobot|are you) wearing|what do you wear|describe (?:your|kellobots?) (?:clothes|outfit))$/.test(q))
  return fact('I wear a navy blazer, a white shirt and a tie. My outfit is based on Kelvin’s college suit. You can see him wearing it in the exhibition photographs.',['miscellaneous'],{kind:'display'});
 const gameName=q.match(/^(?:what happens in|how (?:does|do you play|do i play)|whats|what is|what s|explain|tell me about) (?:the )?(?:game )?(knock knock|credit detective|cyber ?town|hallway dash|class ?quest|spin the (?:scam|wheel)|roll and decide|true or false|mystery (?:box|bag))(?: work| about| game)?$/)?.[1];
 if(gameName){
  const id={'knock knock':'knock-knock-game','credit detective':'credit-detective','cyber town':'cybertown','cybertown':'cybertown','hallway dash':'hallway-dash','classquest':'classquest-game','class quest':'classquest-game','spin the scam':'scam-web','spin the wheel':'colour-wheel','roll and decide':'roll-web','true or false':'true-false-web','mystery bag':'mystery-web','mystery box':'mystery-web'}[gameName];
  const g=gameById(id);
  if(g)return fact(g.title+(g.lesson?' · Lesson '+g.lesson:'')+'\n'+g.desc,[g.id],{kind:'game',n:g.lesson})
 }
 const nav=/^(?:take me|bring me|jump|open|view|go|watch|play|start|navigate|scroll|show me|visit|see|find|look at)\b/.test(q);
 const photos=/\b(?:kit display|display kit|individual study kit|miscellaneous|exhibition|exhibit|kit photos?|kit pictures?|display at (?:the )?cpce|cpce display|(?:the|his|kelvins?) display)\b/.test(q);
 const follow=prev.kind==='display'&&/^(?:why|where|what|how|was|were|did|who|and|show|tell|can|is|does)\b/.test(q)&&/\b(?:it|there|that|those|this|them|they|these|photos?|pictures?|event|photographs?|included|compulsory|required|optional|else)\b/.test(q)&&!/\b(?:chapter|lessons?|games?|plan|school|teacher feedback|subject|read|supervisor|objectives?|teach|taught|purpose of the study)\b/.test(q);
 if((photos||follow)&&/\b(?:date|year|what time|which day|how many people|how much|cost|price|who attended|won|prize|marks|score|when was)\b/.test(q))return unsupported(visitorText);
 if((photos||follow)&&!/(?:tour|montage|video|film|duration|recording|voice|exact time)\b/.test(q)){
  if(nav&&!/why|how |what |which |explain/.test(q)){go('miscellaneous');return true}
  const purpose=/why|guideline|portfolio|compulsory|mandatory|optional|required|have to|had to|extra|reason|necessary|decide to|choose to|related|connection|relevant|purpose/.test(q);
  const items=/what.*(?:include|was in|is in|can i find|set up|show|present|bring|brought|use|there|take|material|see)|which.*(?:game|material)|how.*(?:arrange|display|set up)|what else|what.*on (?:the )?(?:mat|wall|screen)|what.*displayed|what.*(?:did|does|has).*display$/.test(q);
  if(!purpose&&!items&&!/^(?:where|what|who|tell|explain|describe|summari|miscellaneous|individual|kit|exhibition|how did|did|was|is|can i|which college)/.test(q))return false;
  const show='Cyril Potter College of Education held the Individual Study Kit Display. Each teacher candidate had to set up and present the materials used across all four lessons.';
  const extra='Kelvin chose to add the photographs to Miscellaneous so visitors could see how the printed activities and digital games fitted together. The portfolio guidelines didn’t require that section.';
  const contents='Kelvin put the lesson objectives on the wall and laid out the picture board, activity cards and other printed materials on a mat below. He also set up his computer, projector and controller to show the games. You can see Credit Detective on the screen.';
  let reply=show+'\n\n'+extra;
  if(!purpose){
   if(/^(?:where|at which college|which college)/.test(q))reply='The Individual Study Kit Display took place at Cyril Potter College of Education (CPCE).';
   else if(items&&/miscellaneous/.test(q))reply='In Miscellaneous, Kelvin included photographs of his Individual Study Kit Display at Cyril Potter College of Education. The guidelines didn’t require a gallery. The photographs show how he set up materials from all four lessons.\n\n'+contents;
   else if(items)reply=contents
  }
  topic='miscellaneous';return fact(reply,items?['miscellaneous','construction']:['miscellaneous'],{kind:'display'})
 }
 if(nav||/\b(?:game|lesson [1-4]|card|slide|plan|quiz|tour|video|wheel|classquest|specific objective|display|assessment|kit)\b/.test(q))return false;
 if(/(?:\b(?:purpose|aim|intent|reason|goal|point|focus)\b.*\b(?:study|project|research|practicum)|\b(?:study|research|project)\b.*(?:purpose|aim|trying to|seek to|designed to|set out|focus)|^what(?:s| (?:was|is)) (?:the )?(?:main )?purpose$|what did kelvin (?:want|hope|set out) to (?:find out|achieve)|why did kelvin (?:do|carry out|conduct) (?:the |this |his )?(?:study|research))/.test(q)){
  topic='purpose';
  return fact('Kelvin designed and used interactive materials in four Digital Literacy lessons to find out how well they helped Grade 7A understand digital citizenship and online safety. He wanted students to recognise a risk, choose a safe action and explain their reasoning. For example, a student looking at a suspicious message had to identify the warning sign and say what to do next.',['purpose','objectives','reflection-2-2'],{kind:'report'})
 }
 return false
}

function send(raw){
 raw=raw.trim();if(!raw)return;
 cancelSearch();clearTimeout(confirmTimer);entry(raw,[],true);hush();
 if(pref.voice&&!globalMute()&&pref.volume)try{chatOutput()}catch{}
 const known69=portfolioAnswer69(raw);
 if(known69&&!quiz){
  visitorText=raw;
  return fact(known69.text,[known69.ref,...(known69.media?[known69.media]:[])],{kind:known69.n?'lesson':known69.ref==='miscellaneous'?'display':'study',n:known69.n})
 }
 const reply67=window.portfolioStudio?.memory67?.(raw);if(reply67)return answer(reply67,[],'Talk',false);
 const chatKey=personalReply(raw);
 if(chatKey&&quiz?.set.options.some(x=>norm(x)===norm(raw)))return checkQuiz(raw);
 if(previousAction&&/^(?:ok|okay)[.!?]*$/i.test(raw))return previousAction();
 if(chatKey)return answer(roomNotes[chatKey][1],[],chatKey==='feeling'?'Wave':'Talk',false);
 if(window.portfolioStudio?.command(raw))return;
 if(adjustPreferences(raw))return;
 if(checkQuiz(raw))return;
 visitorText=raw;raw=understandQuestion(raw);
 if(/^(another question|next question)$/i.test(raw)&&tries)return quizMe(deck[0]?.only||0);
 if(/^(finish|end|stop) quiz$/i.test(raw)){quiz=null;answer('You got '+score+' out of '+tries+' right this round.');tries=score=0;deck=[];return}
 const nums={one:1,two:2,three:3,four:4,five:5,first:1,second:2,third:3,fourth:4,fifth:5};
 let q=clean(raw).replace(/\b(one|two|three|four|five|first|second|third|fourth|fifth)\b/g,k=>nums[k]).replace(/\b(\d)(?:st|nd|rd|th)\b/g,'$1').replace(/(\d) (lesson|chapter)/g,'$2 $1').replace(/\b(?:ch|chap|chaptr|chaper|chpater|chaptre)\s*(\d)/g,'chapter $1').replace(/\b(?:leson|lessn|l|lession)\s*(\d)/g,'lesson $1');
 const cmd=/\b(go|take|bring|jump|navigate|open|play|watch|launch|visit|load|start|show|see|view|read|listen|hear|pull up|scroll|preview|display|find|lead|head)\b/.test(q);
 const question=/^(why|who|how|explain|tell|describe|what|which|did|when|is |was |summari)/.test(q);
 const chap=Number(q.match(/chapter *(\d+)/)?.[1]),num=Number(q.match(/lesson *(\d+)/)?.[1]),pg=Number(q.match(/(?:page|slide) *(\d+)/)?.[1]);
 const here=el(location.hash.slice(1))?.closest('.resource-lesson')?.dataset.lesson;
 const n=num||lesson||Number(here);
 if(investigate(raw))return;
 if(smart(q,raw,chap,num,n,cmd,question)!==false)return;
 if(!num&&/^(?:and |what about |show me |open )?(?:the |its )?(?:slides?|plans?|videos?|handouts?|games?)$/.test(q)&&/its|the |and |what about/.test(q)&&n&&n<=4){
  if(/game/.test(q))return gamesMenu(n);
  return resource(q.includes('slide')?'slides':q.includes('plan')?'plan':q.includes('video')?'film':'handouts',n,0,q)
 }
 if(!num&&/^(what about |and )(?:number )?[1-4]$/.test(q)&&lesson)return lessonInfo(Number(q.at(-1)));
 if(/^(next|previous) lesson/.test(q)&&n)return go('lesson-'+clamp(n+(q.startsWith('next')?1:-1),1,4));
 if(/how many lessons|number of lessons/.test(q))return answer('Kelvin taught four lessons, each lasting 70 minutes.',lessons.map((l,i)=>link('lesson-'+(i+1),l.name)),'Talk','duration');
 if(/(why|how).*mystery (bag|box)/.test(q)&&/bag/.test(q))return answer('The Lesson 3 plan calls it Mystery Bag. Kelvin used a box for the finished set of illustrated cards.',[link('plan-3'),play(gameById('mystery-web'))]);
 if(/about you|yourself|what do you do/.test(q))return answer('I’m KelloBot. I know the chapters, the lesson materials and Kelvin’s activities. ',[ask('Tour'),ask('Games'),ask('Lessons')],'Wave','hello');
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
 if(/\b(settings|preferences|customi[zs]e|change your)\b/.test(q))return preferences();
 if(/^(stop|bye|goodbye|close|close chat|see you)$/.test(q)){closeChat();endTour();return}
 if(/\b(tour|guide me|walk me through|show me around)\b/.test(q))return tourMenu();
 if(/quiz|test me|ask me|challenge me/.test(q))return quizMe(num>=1&&num<=4?num:0);
 if(/\b(what (does|is) (the )?kb|why kb|kb stand|kb mean|your (badge|initials)|letters on your|\bkb$)/.test(q))return answer('KB stands for KelloBot. The badge on my blazer is mine. The KS beside me at the top of the page stands for Kelvin Sooknanan.',[ask('Who is Kelvin?'),ask('Lessons')],'Salute');
 if(/\b(what are you wearing|your (outfit|suit|jacket|tie|blazer|clothes|uniform|appearance)|why (are you|do you) dressed|who do you look like|why do you look like)\b/.test(q))return answer('I borrowed Kelvin’s college look from his exhibition photo. Navy blazer, white shirt, striped tie, grey pinstripe trousers and black shoes. The glowing earpieces are mine.',[link('home','See Kelvin’s photo'),ask('Who is Kelvin?')],'Wink');
 if(/^(hi|hello|hey|hiya|good (morning|evening|afternoon)|yo)( kellobot| there)?$|who are you|what is your name|who is kellobot|how are you|who made you/.test(q))return answer('I’m KelloBot, Kelvin’s little robotic guide. I narrate parts of this portfolio and help visitors find their way around.',[ask('Tour'),ask('Games'),ask('Lessons')],'Wave','hello');
 if(/^(thanks|thank you|nice|cool|great|awesome)/.test(q))return answer('Anytime! I’ll be right here by the KS icon.',[ask('Tour'),ask('Quiz me')],'Wink');
 if(/help|what can you|commands|how (does|do) (this|you) work/.test(q))return answer('I can answer questions about Kelvin’s study, find a resource, guide a tour or adjust the site settings. Alt + K opens or closes our chat.',[ask('Chapters'),ask('Lessons'),ask('Tour'),['Ask Kelvin',()=>contact()]]);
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
  lastGame=exact;lesson=exact.lesson;topic=lesson?'lesson-'+lesson:'classquest';
  if((cmd&&!question)||/^play|^open|^launch/.test(q))return launch(exact);
  return answer(exact.title+' · '+(lesson?'Lesson '+lesson:'All four lessons')+'\n'+exact.desc,[play(exact),link(topic),link('film-'+lesson,'How it was made')],'Talk',gameSound(exact))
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
if('IntersectionObserver' in window){
 const decor=new IntersectionObserver(entries=>{
  for(const e of entries)e.target.classList.toggle('kb-distant',!e.isIntersecting)
 },{rootMargin:'240px 0px'});
 for(const n of all('.hero,.page-head,.kit-gallery-row,.lesson-overview,.home-chapters,.resource-lesson',main))decor.observe(n)
}
// The studio borrows the original rig and its audio mixer.
let shelterAt=0,shelterUntil=-1,napDue=0,dropAt=sec()+31,resizeWait,awaySince=0;
const star=document.createElement('i');
star.className='studio-star';star.hidden=true;walker.append(star);
function livingMoment(t){
 if(manual||tour||anim.action==='Side Read'||anchor?.gear||pursuit||ride)return false;
 if(napDue&&t>=napDue){
  napDue=0;
  if(t-activeAt>=5){pose('Sleep',12,1,0);return true}
 }
 if(t>=dropAt&&t-scrollAt>.45&&!planned.length){
  dropAt=t+44+Math.random()*38;
  pose('Catch',2.5,facing(),0);return true
 }
 return false
}
function livingFrame(t,o,cx,cy){
 const shelter=anim.action==='Peek'&&t<shelterUntil&&!move&&anchor&&!tour&&!manual;
 walker.classList.toggle('studio-shelter',!!shelter);
 if(shelter){
  const lower=clamp(Math.min((t-shelterAt)*3.3,(shelterUntil-t)*3.3));
  if(anchor.side){
   const cut=lower*55,mask=anchor.side<0?'0 '+cut+'% 0 0':'0 0 0 '+cut+'%';
   canvas.style.clipPath='inset('+mask+')';canvas.style.translate=(-anchor.side*lower*6)+'% 0'
  }else{canvas.style.clipPath='inset(0 0 '+(11.4+47*lower)+'% 0)';canvas.style.translate='0 '+47*lower+'%'}
 }else if(canvas.style.translate){canvas.style.translate='';canvas.style.clipPath=''}
 const invisible=o.action!=='Catch'||o.phase>.91;if(star.hidden!==invisible)star.hidden=invisible;
 if(!star.hidden){
  const q=o.phase,[hx,hy]=handData[o.dir]||[o.dir*.14,-.05];
  star.style.transform='translate(-50%,-50%) translate('+size*(hx+.19*o.dir*(1-clamp(q/.52)))+'px,'+size*(hy-1.1*(1-clamp(q/.51)**2))+'px) rotate('+q*360+'deg) scale('+clamp((.91-q)*5)+')'
 }
 if(anim.action==='Sleep'&&activeAt>anim.start&&!move&&!tour&&!manual)pose('Stretch',1.55);
}
function shelter(){
 if(!isFree()||readingNow()||ride||anim.action==='Slip'||sec()-scrollAt<.38)return;
 if(move){if(sec()-resizedAt<2.5)resizeWait=setTimeout(shelter,210);return}
 pointAt=-90;restAfter=sec()+4;
 const spots=ledges().filter(a=>!a.gear&&a.edge==='top'&&!a.lip&&a.node?.getBoundingClientRect().height>size*.5);
 // Tall portraits can start above the safe landing height. Use their
 // visible side edges instead of requiring a jump above the screen.
 if(!spots.length)for(const node of all('.portrait-frame,.kit-photo,.chapter-card,.lesson-card,.tile,.sidebar,.topic,.hero',activePage)){
  const r=node.getBoundingClientRect();
  if(r.height<size||r.width<size*.72||r.bottom<topY()+size*.25||r.top>floor()-size)continue;
  const py=Math.min(floor()-6,r.bottom-size*.07);
  if(!safeY(py)||py-size*.7<r.top)continue;
  for(const side of [-1,1]){
   const px=side<0?r.left:r.right;
   if(px<left()||px>right()||overlapsControl(controlMap(sec()),px,py-size*.74,py))continue;
   spots.push({node,edge:'side',side,lip:true,frac:side<0?0:1,x:px,y:py,offset:py-r.top,dir:side,family:'studio'})
  }
  if(spots.length)break
 }
 const spot=spots.sort((a,b)=>lengthTo(a)-lengthTo(b))[0];
 if(spot){approach(spot,'shelter');return}
 pose('Peek',1.4)
}
let lastWidth=innerWidth,resizedAt=-10;
window.addEventListener('resize',()=>{
 if(Math.abs(innerWidth-lastWidth)<12)return;
 lastWidth=innerWidth;resizedAt=sec();clearTimeout(resizeWait);resizeWait=setTimeout(shelter,180)
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)awaySince=Date.now();
 else if(awaySince&&Date.now()-awaySince>5000&&isFree()){
  if(readingNow())return;
  if(!move){suspended=null;pose('Wave',2.03,1,0)}
  else window.portfolioStudio?.signal('welcome')
 }
});
let effect65=null;
function hands65(kind,p,dir=1){
 return sampleMotion({motion:kind==='cursor'?'key':'frame',phrase:kind==='bar'?'ghlhgh':kind==='wipe'?'depklhfc':kind==='cursor'?'ehkggeb':'efififf'},p,dir)
}
function end65(){
 if(!effect65)return;
 effect65.slide?.cancel();effect65.prop?.remove();effect65=null;
 walker.classList.remove('nx-busy');walker.style.scale='';next=sec()+.28;
 ground=null;pose('Idle',.31)
}
function cross65(kind,sign=1,wipe){
 end65();
 if(!flow()||tour||manual||!panel.hidden||motion!=='full'||player.open||photoViewer.open||window.portfolioStudio?.open||kind==='push'&&document.body.classList.contains('kb-guided'))return;
 const prop=kind==='cursor'?document.createElement('div'):kind==='wipe'?document.createElement('div'):null;
 if(prop){
  prop.className='nx-'+(kind==='cursor'?'cursor':'fog');prop.setAttribute('aria-hidden','true');
  if(kind==='cursor'&&tipTouch65)prop.classList.add('nx-spark');else if(kind==='cursor')prop.innerHTML='<svg viewBox="0 0 24 28"><path fill="#122743" stroke="#92fff2" stroke-width="2" d="M2 2 21 15 13 16 18 24 13 26 9 18 3 23Z"/></svg>';
  document.body.append(prop)
 }
 effect65={kind,sign,wipe,prop,at:sec(),from:x,level:y};
 unride();clearProps();unpin();route=[];planned=[];anchor=mission=move=null;pursuit=false;ground=null;
 if(kind==='push'&&wipe?.effect&&walker.animate){
  const path=Array.from({length:27},(_,i)=>{
   const f=i/26,bar=(sign>0?1-f*1.05:f*1.05)*viewportW;
   const px=clamp(bar+sign*size*.234,left(),right())-.30*size;
   return {transform:'translate3d('+px+'px,'+(floor()-.786*size)+'px,0)'}
  });
  walker.style.position='fixed';
  effect65.slide=walker.animate(path,wipe.effect.getTiming());
 }
 walker.classList.add('nx-busy');rail.hidden=true;star.hidden=true;
}
function frame65(t){
 const {kind,at,sign,wipe,prop,from,level}=effect65;
 if(!isFree()||document.hidden||motion!=='full'||kind==='wipe'&&!readingMode){end65();return false}
 const p=clamp((t-at)/({push:.84,wipe:1.72,return:1.23,cursor:1.45}[kind]));
 const u=easeIn(p),edge=wipe?.effect?.getComputedTiming().progress??u;
 let dir=kind==='push'?-sign:kind==='wipe'?1:facing();
 let action='Interact',scale=1,phase=p,alpha=1;
 if(kind==='push'){
  const seam=(sign>0?1-edge*1.05:edge*1.05)*viewportW;
  x=clamp(seam-dir*size*.234,left(),right());
  y=floor()-Math.sin(p*Math.PI)*size*.046;
 }else if(kind==='return'){
  x=right()-size*.9*(1-u);y=floor()+size*.76*(1-u)-Math.sin(p*Math.PI)*size*.93;
  action='Climb';if(p>.62)action='Wave';phase=action==='Wave'?(p-.62)/.38:p/.62;scale=.74+.26*u
 }else if(kind==='wipe'){
  const range=Math.min(310,viewportW*.67);
  x=clamp(viewportW*.5+(u-.5)*range-.15*size,left(),right());
  y=floor();prop.style.left='50%';prop.style.top=(y-.39*size)+'px';
  prop.style.transform='translate(-50%,-50%)';prop.style.setProperty('--dry',(-12+116*u)+'%');
  prop.style.opacity=.72*(1-easeIn((p-.7)/.30))
 }else{
  x=from;y=level;dir=pointer&&pointer[0]<x?-1:1;alpha=1-easeIn((p-.7)/.28)
 }
 const cy=y-.386*size;
 const covers=touchLayout.matches&&overlapsControl(controlMap(t),x,cy-size*.38,cy+size*.35);
 walker.classList.toggle('kb-crossing',covers);
 place(x,cy,false,.68);walker.style.scale=String(scale);
 if(t-lastDraw>(rig.api==='WebGL'?.022:.047)){
  lastDraw=t;
  rig.draw({t,dir,action,phase,strength:1,accent:colours[pref.colour]||ink,turn:dir*(kind==='push'?.87:.28),stepCycle:p*3,
   trick:action==='Interact'?hands65(kind,p,dir):null,lookY:kind==='cursor'?-.26:0,attention:.68,handPoint:collectHands})
 }
 if(kind==='cursor'){
  const h=handData[dir]||[dir*.19,0],catchAt=easeIn(p*5);
  const px=x+h[0]*size,py=cy+h[1]*size;
  prop.style.left=((caught?.[0]??px)*(1-catchAt)+px*catchAt)+'px';prop.style.top=((caught?.[1]??py)*(1-catchAt)+py*catchAt)+'px';
  prop.style.opacity=alpha;prop.style.transform='rotate('+(-20+Math.sin(p*8)*28)+'deg)'
 }
 if(p>=1||wipe&&wipe.playState==='idle'){
  if(kind==='push'){x=sign>0?left():right();y=floor();place(x,y-size*.386,false,.68)}
  end65();y=clamp(y,topY(),floor());
  if(kind==='cursor'){pose('Cheer',1.62,dir,3);restAfter=t+1.72}
  if(kind==='return')y=floor()
 }
 return true
}

// A small local field keeps painting independent of the size of the page.
const glints65=document.createElement('canvas'),ring65=document.createElement('i');
glints65.width=310;glints65.height=202;glints65.className='nx-field';glints65.setAttribute('aria-hidden','true');
ring65.className='nx-aura';ring65.setAttribute('aria-hidden','true');walker.append(ring65);document.body.append(glints65);
const paint65=glints65.getContext('2d');
let lastFX65=-1,draw65=0,tip65=null,pool65=[],tintX65=-1;
let tipTouch65=false,tap65=null,reach65=0;
document.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='touch')return;
 if(tipTouch65){pointAt=-90;pointer=null;reach65=0;tipTouch65=false}
 tap65=e.isPrimary&&isFree()&&pref.track&&!reducedMotion.matches&&!botSpace(e)&&!e.target.closest(tapTargets+',dialog,#kb-walker,#site-header')?[e.clientX,e.clientY,e.pointerId]:null
},{passive:true});
document.addEventListener('pointerup',e=>{
 const a=tap65;tap65=null;
 if(!a||e.pointerId!==a[2]||Math.hypot(a[0]-e.clientX,a[1]-e.clientY)>9||!isFree()||effect65)return;
 pointer=a.slice(0,2);tipTouch65=true;pointAt=sec();caught=null;
 reach65=pointAt+2.4
},{passive:true});
document.addEventListener('pointercancel',e=>{
 if(tap65&&e.pointerId===tap65[2])tap65=null;
},{passive:true});
function moveFX65(e){
 if(document.hidden||reducedMotion.matches||!e.isPrimary||e.target.closest?.('dialog,input,textarea,video,#kb-panel,#kb-tour')||window.portfolioStudio?.open||player.open||tour||photoViewer.open||!paint65)return;
 const t=performance.now();if(t-lastFX65<25)return;
 lastFX65=t;tip65=[e.clientX,e.clientY];
 const burst=e.type==='pointerdown';
 for(let i=0;i<(burst?9:2);i++){
  const a=Math.random()*6.283,d=burst?18:8;
  pool65.push([t,tip65[0]+Math.cos(a)*d,tip65[1]+Math.sin(a)*d,a,1+Math.random()*1.4,burst?84:41])
 }
 if(pool65.length>28)pool65.splice(0,pool65.length-28);
 if(!draw65)draw65=requestAnimationFrame(glow65)
}
function glow65(t){
 draw65=0;
 if(reducedMotion.matches||document.hidden||t-lastFX65>610||window.portfolioStudio?.open||player.open||tour||photoViewer.open||settings.open){
  pool65=[];glints65.hidden=true;return
 }
 const g=paint65;glints65.hidden=false;glints65.style.transform='translate3d('+(tip65[0]-155)+'px,'+(tip65[1]-101)+'px,0)';
 g.clearRect(0,0,310,202);
 for(const [birth,x,y,a,r,length] of pool65){
  const f=clamp((t-birth)/580);if(f>=1)continue;
  const p=155+x-tip65[0]+Math.cos(a)*length*f,h=101+y-tip65[1]+Math.sin(a)*length*f-15*f*f;
  g.fillStyle=r<1.72?'#8fffee':'#b8a6ff';g.globalAlpha=.69*(1-f);
  g.beginPath();g.moveTo(p-r,h);g.lineTo(p,h-1.48*r);g.lineTo(p+r,h);g.lineTo(p,h+1.48*r);g.fill()
 }
 draw65=requestAnimationFrame(glow65)
}
for(const a of ['pointermove','pointerdown'])window.addEventListener(a,moveFX65,{passive:true});
function fx65(t,cx,cy){
 if(t-tintX65<.052)return;tintX65=t;
 if(reducedMotion.matches||walker.hidden||!panel.hidden||tour||!flow()||anim.action==='Slip'){ring65.hidden=true;return}
 ring65.hidden=false;
 const near=tip65&&t-lastFX65/1000<1.1,amt=near?clamp((cx-tip65[0])/168,-1,1):clamp(cx/viewportW-.5,-.5,.5);
 ring65.style.transform='translate3d('+(-amt*10).toFixed(1)+'%,0,0)';
 ring65.style.opacity=String(near?.86:.58);
 walker.style.setProperty('--nx-shadow',(amt*23).toFixed(1)+'%')
}

window.studioGuide={
 roomNotes,personalReply,portfolioAnswer69,understandQuestion,cross65,hands65,
 canvas,rig,context:chatOutput,contact,voiceAudio,go,openChat,voice:()=>pref.voice,
 volume:()=>globalMute()?0:clamp(pref.volume/100*Number(el('site-level').value)/80),
 busy:()=>!!(tour||manual||!panel.hidden||player.open||settings.open||photoViewer.open||media()),
 respond(action){
  if(!isFree()||move||readingNow()||ride||anim.action==='Slip')return false;
  pose(action,2.1,1,0);return true
 },
 borrow(){
  end65();if(tour)endTour();hush();silenceKello();hideLine();showMenu(false);star.hidden=true;clearProps();
  walker.hidden=true;suspended=sec();
  canvas.style.translate='';canvas.style.clipPath='';
 },
 restore(){
  (panel.hidden?walker:get('avatar')).append(canvas);canvas.removeAttribute('class');walker.hidden=!panel.hidden||pref.mode==='hide'||player.open||photoViewer.open||settings.open;
  canvas.width=canvas.height=rig.api==='WebGL'?292:168;
  lastDraw=-100;measure();fitPanel()
 }
};


measure();readColour();
if(flow())entrance();
requestAnimationFrame(tick);
})();

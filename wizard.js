// "Jaldi video": a few questions, then a finished video with voice. The result opens in the editor.
'use strict';{
const wz=document.getElementById('wz'),q=s=>wz.querySelector(s),E=s=>String(s??'').replace(/[&<>"']/g,m=>'&#'+m.charCodeAt(0)+';');
// id: [name, engine voice, pitch]
const VOICES={h_f1:['Ladki 1','hf_alpha',1],h_f2:['Ladki 2','hf_beta',1],h_m1:['Ladka 1','hm_omega',1],h_m2:['Ladka 2','hm_psi',1],c_f:['Cartoon ladki','hf_alpha',1.14],c_f2:['Madam','hf_beta',.95],c_m:['Cartoon ladka','hm_omega',1.14],c_d:['Dadaji jaisi, bhaari','hm_omega',.87],c_u:['Uncle jaisi','hm_psi',.92],c_k:['Bachcha','hf_beta',1.3],c_r:['Robot jaisi','hm_psi',1.2]};
const DEF={aarohi:'c_f',meera:'c_f2',kabir:'c_m',raghav:'h_m2',dadaji:'c_d',harpreet:'c_u',chhotu:'c_k',bolt:'c_r'};
const vopts=(cur,me)=>Object.entries(VOICES).map(([k,v])=>`<option value="${k}" ${k===cur?'selected':''}>${v[0]}</option>`).join('')+(me?`<option value="me" ${cur==='me'?'selected':''}>Meri apni awaaz</option>`:'');
const vof=w=>S.voices[w]||DEF[w]||'h_m2';
const STEPS=['Video kis baare mein hai?','Topic chuno','Aakhri step: pasand chuno'];
let S={step:0,niche:'',topic:0,title:'',ideas:null,idea:'',points:null,busy:'',goal:'sikhana',brand:'',contact:'',cast:['aarohi'],voice:'tts',voices:{},ratio:'9:16',lines:null},run=0,url;
const phone=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
const own=()=>S.niche==='own',N=()=>NICHES[S.niche];

/* ----- script: list of {k:kind, big:screen text, say, icon, ...} ----- */
const ORD=['पहला','दूसरा','तीसरा','चौथा','पाँचवाँ','छठा','सातवाँ','आठवाँ'];
function script(){
  const L=[],b=S.brand.trim();
  if(own()){L.push({k:'hook',big:S.idea,say:S.idea+(/[?!।]$/.test(S.idea)?'':'।')+' आइए, आसान भाषा में समझते हैं!'});S.points.filter(p=>p.on).forEach(p=>L.push({k:'pt',big:p.big,say:p.say,icon:p.icon}))}
  else{const n=N(),[t,h,p,moral]=n.t[S.topic];L.push({k:'hook',big:t,say:h});
    if(n.quiz)p.forEach((x,i)=>{const[qs,A,B,C,r]=x.split('|');L.push({k:'q',big:qs,opt:[A,B,C],r,say:qs});L.push({k:'a',big:'सही जवाब: '+r,opt:[A,B,C],r,say:'सही जवाब है, '+{A,B,C}[r]+'!'})});
    else p.forEach((x,i)=>{const[a,s,ic]=x.split('|');L.push({k:'pt',big:a,say:n.story?s:ORD[i]+', '+s,icon:ic})});
    if(moral)L.push({k:'pt',big:'कहानी की सीख',say:moral,icon:'heart'})}
  const g=PURPOSES[S.goal];L.push({k:'end',big:g[2],say:g[3](b),sub:[b,S.goal==='bechna'?S.contact.trim():'',own()&&S.points.some(p=>p.on&&p.wiki)?'जानकारी: Wikipedia':''].filter(Boolean).join('\n')});return L;
}

/* ----- scenes ----- */
const wrap=(s,n)=>{const o=[''];for(const w of s.split(' ')){if((o.at(-1)+' '+w).trim().length>n&&o.at(-1))o.push(w);else o[o.length-1]=(o.at(-1)+' '+w).trim()}return o};
function caption(say,st,len,y){const parts=wrap(say,24),tot=parts.join('').length;let a=st;return parts.map(p=>{const d=len*p.length/tot,i=Tx(p,a,a+d,.5,y,{style:'box',bg:'#2a1020',color:'#ffffff',size:60,in:'none'});a+=d;return i})}
const fit=(s,z,min)=>Math.max(min,Math.min(z,Math.round(z*15/Math.max(15,s.length))));
function build(L,clips){
  const A={},c=own()?'#d81b60':N().c,bg=own()?'office':N().bg,scenes=L.map((l,i)=>{
    const who=S.cast[i%S.cast.length],clip=clips[i],len=clip?clip.dur:Math.max(1.8,l.say.length*.085),q=l.k==='q',st=.3,D=Math.round((st+len+(q?3.4:l.k==='end'?1:.45))*20)/20,it=[],X=S.cast.length>1?[.3,.72]:[.5];
    const items=[];
    const big=(y,o={})=>Tx(l.big,0,D,.5,y,{size:fit(l.big,128,70),in:'words',...o});
    if(l.k==='hook'||l.k==='end'){items.push(big(.17,l.k==='end'?{color:'#ffc400'}:{}));if(l.sub)items.push(Tx(l.sub,.4,D,.5,.275,{style:'box',size:72,bg:'#ffffff',color:'#2a1020'}))}
    if(l.k==='pt'){items.push(I('shape',0,D,.5,.165,{shape:'box',color:'#ffffff',scale:1.75}),Tx(l.big,.1,D,.5,.168,{style:'plain',color:c,size:fit(l.big,100,58)}));if(ICONS[l.icon])items.push(Ic(l.icon,.6,D,.8,.47,{heart:'#e91e63',cross:'#d32f2f',check:'#2e7d32',star:'#ffb300',bulb:'#ffb300',trophy:'#ffb300',fire:'#ff6d00',rupee:'#2e7d32',bell:'#ffb300'}[l.icon]||c,{scale:1.05}))}
    if(q||l.k==='a'){items.push(Tx(q?wrap(l.big,21).join('\n'):l.big,0,D,.5,.19,{size:q?72:104,in:q?'words':'pop',color:q?'#ffffff':'#ffc400'}));'ABC'.split('').forEach((k,n)=>{const ok=l.r===k,a=!q;items.push(Tx(k+') '+l.opt[n],q?.4+n*.2:0,D,.5,.32+n*.078,{style:'box',size:64,color:a&&ok?'#ffffff':'#2a1020',bg:a?(ok?'#2e7d32':'#e8c9d5'):'#ffffff',in:q?'left':ok?'pop':'none'}))})}
    const chars=l.k==='pt'||q||l.k==='a'?[who]:S.cast,sx=q||l.k==='a'?.3:l.k==='pt'?.4:null;let sp='';
    chars.forEach((w,n)=>{const talk=w===who,ch=Ch(w,0,D,sx??X[n],.87,talk?[[0,l.k==='hook'?'wave':l.k==='a'?'jump':'talk'],...(l.k==='hook'||l.k==='a'?[[1,'talk']]:[]),[Math.max(1.1,st+len-.1),q?'think':l.k==='end'?'happy':l.k==='a'?'clap':'idle']]:[[0,'idle'],[1,l.k==='end'?'clap':'idle']],{scale:q||l.k==='a'?1:l.k==='pt'?1.15:chars.length>1?1.05:1.25});if(talk)sp=ch.id;items.push(ch)});
    if(q){items.push(I('timer',st+len,st+len+3,.74,.72,{color:'#d81b60',scale:1.2}));for(let k=0;k<3;k++)items.push(Fx('tick',st+len+k))}
    else if(l.k==='a')items.push(Ic('check',.2,D,.8,.66,'#2e7d32',{scale:1.1}));
    else items.push(...caption(l.say,st,len,l.k==='pt'?.315:.36));
    items.push(Fx(l.k==='hook'?'whoosh':l.k==='end'||l.k==='a'?'tada':'pop',0,{vol:l.k==='pt'||q?.5:.35}));
    if(clip){const id=uid();A[id]=clip.url;items.push(I('audio',st,st+clip.dur,0,0,{asset:id,name:'Awaaz '+(i+1),vol:1,off:0,speaker:sp}))}
    return Sc(l.k==='hook'||l.k==='end'?(own()||!N().quiz?'plain':'stage'):bg,D,items,{bgC:l.k==='end'?'#d81b60':c,trans:i?(l.k==='a'?'none':'slide'):'none'});
  });
  const p=Pr((own()?S.idea:N().t[S.topic][0]).slice(0,50)||'Mera video',scenes);if(S.ratio!=='9:16')refit(p,S.ratio);return[p,A];
}

/* ----- voice ----- */
let wk,jobs={},nid=0,onProg=()=>{};
function worker(){if(wk)return wk;wk=new Worker('tts-worker.js',{type:'module'});wk.onmessage=e=>{const d=e.data;if(d.id===undefined){onProg(d);return}const j=jobs[d.id];delete jobs[d.id];if(j)d.error?j[1](Error(d.error)):j[0](d)};wk.onerror=e=>{const j=Object.values(jobs);jobs={};wk=null;j.forEach(x=>x[1](Error(e.message||'worker')))};return wk}
const kill=()=>{wk?.terminate();wk=null;const j=Object.values(jobs);jobs={};j.forEach(x=>x[1](Error('cancel')))};
const speak=(text,voice,speed)=>new Promise((y,n)=>{const id=nid++;jobs[id]=[y,n];worker().postMessage({id,text,voice,speed})});
function wav(pcm,rate){const b=new ArrayBuffer(44+pcm.length*2),v=new DataView(b),w=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));w(0,'RIFF');v.setUint32(4,36+pcm.length*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,pcm.length*2,true);let m=.05;for(const x of pcm)m=Math.max(m,Math.abs(x));for(let i=0;i<pcm.length;i++)v.setInt16(44+i*2,pcm[i]/m*29000,true);return new Blob([b],{type:'audio/wav'})}
async function tts(text,id){const[,v,k]=VOICES[id]||VOICES.h_m2,r=await speak(speakable(text),v,1.04/k),rate=Math.round(r.rate*k);return{dur:r.pcm.length/rate,blob:wav(r.pcm,rate)}}
const voiceFor=async(l,i)=>{const r=await tts(l.say,vof(S.cast[i%S.cast.length]));return{dur:r.dur,url:await KP.toURL(r.blob)}};
const mine=i=>S.voice==='rec'||(S.voice==='tts'&&vof(S.cast[i%S.cast.length])==='me');
KP.tts=(text,id,prog)=>{onProg=prog||(()=>{});return tts(text,id)};KP.vopts=vopts;KP.defv=n=>DEF[Object.keys(CAST).find(k=>CAST[k].name===n)]||'h_m2';

/* ----- screens ----- */
const head=(t,d,n)=>`<div class="top">${n===undefined?'':`<div class="dots">${STEPS.map((_,i)=>`<i class="${i<=n?'on':''}"></i>`).join('')}</div>`}<h2 id="wzh">${t}</h2>${d?`<p>${d}</p>`:''}</div>`;
const pk=(attr,on,a,b='')=>`<button ${attr} aria-pressed="${!!on}">${a}${b?`<small>${b}</small>`:''}</button>`;
const chip=(list,cur,attr)=>`<div class="pick">${Object.entries(list).map(([k,v])=>pk(`${attr}="${k}"`,k===cur,v[0],v[1])).join('')}</div>`;
const voices=()=>S.voice!=='tts'?'':S.cast.map(w=>`<div class="f" style="grid-template-columns:96px minmax(0,1fr) 76px;font-size:16px"><label for="w-v-${w}">${CAST[w].name}</label><select id="w-v-${w}" data-vc="${w}">${vopts(vof(w),true)}</select><button data-hear="${w}">Suno</button></div>`).join('')+'<p class="soft" id="w-vs" role="status">Pehli baar awaaz download hogi, karib 100 MB.</p>';
function show(keep){const i=S.step,top=keep?q('.mid')?.scrollTop||0:0;let h='',sub='',next='';
  if(i===0){sub='Bas chuno, likhna kuch nahi. '+LIMIT.text();h=`<div class="pick">${Object.entries(NICHES).map(([k,n])=>pk(`data-n="${k}"`,S.niche===k,n.n,n.d)).join('')}${pk('data-n="own"',own(),'Khud banao','Apna topic do, idea app dega')}</div>`}
  if(i===1&&!own())h=`<div class="pick" style="grid-template-columns:1fr">${N().t.map((t,k)=>pk(`data-t="${k}"`,S.topic===k&&S.picked,E(t[0]),E(t[1]))).join('')}</div>`;
  if(i===1&&own()){
    if(S.busy)h=`<p style="font-weight:700;font-size:19px">${S.busy}</p><progress></progress>`;
    else if(S.points){sub=E(S.idea);h=`<p>Jo baatein video mein chahiye, un par tick karo. 3 pehle se chuni hain.</p><div class="pick" style="grid-template-columns:1fr">${S.points.map((p,k)=>pk(`data-pt="${k}"`,p.on,(p.on?'✓ ':'')+E(p.big),E(p.say)+(p.wiki?' (Wikipedia se)':''))).join('')}</div>`;next='<button class="go" data-x="next">Aage</button>'}
    else if(S.ideas){sub=S.ideas.yt?'YouTube par log yeh dhoondhte hain. Ek chuno.':'Ek idea chuno.';h=`<div class="pick" style="grid-template-columns:1fr">${S.ideas.ideas.map((x,k)=>pk(`data-id="${k}"`,false,E(x))).join('')}</div>`}
    else{h=`<label class="big" for="w-title">Apna topic likho</label><input type="text" id="w-title" maxlength="60" value="${E(S.title)}" placeholder="jaise: gulab ka paudha"><p class="soft" style="margin-top:8px">Bas topic likhna hai. Idea aur baatein app dega. Iske liye topic Google aur Wikipedia par bheja jata hai.</p>`;next='<button class="go" data-x="ideas">Idea dikhao</button>'}}
  if(i===2){S.lines=S.lines||script();sub=E(own()?S.idea:N().t[S.topic][0]);next=`<button class="go" data-x="make">Haan, video banao</button>`;
    h=`<p>Sab pehle se chuna hua hai. Badalna ho to badlo, nahi to seedha neeche <b>Haan, video banao</b> dabao.</p><h2>1. Character (1 ya 2)</h2><div class="pick ch">${Object.keys(CAST).map(k=>pk(`data-c="${k}"`,S.cast.includes(k),`<canvas width="150" height="180"></canvas>${CAST[k].name}`)).join('')}</div>
    <h2>2. Awaaz</h2>${chip({tts:['App bolega','11 awaazein'],rec:['Meri apni awaaz','Record ya file'],none:['Bina awaaz','Sabse jaldi banega']},S.voice,'data-v')}${voices()}
    <h2>3. Kahan dalna hai</h2>${chip({'9:16':['Shorts, Reels','Khada'],'16:9':['YouTube','Aada'],'1:1':['Post','Chaukor']},S.ratio,'data-r')}
    <h2>4. Video ke end mein</h2>${chip(Object.fromEntries(Object.entries(PURPOSES).map(([k,p])=>[k,[p[0],p[1]]])),S.goal,'data-g')}
    <details><summary>Naam ya number jodna hai? (zaroori nahi)</summary><label class="big" for="w-brand">Channel ya business ka naam</label><input type="text" id="w-brand" maxlength="40" value="${E(S.brand)}"><label class="big" for="w-con">Phone ya website, sirf "Kuch bechna" mein dikhega</label><input type="text" id="w-con" maxlength="50" value="${E(S.contact)}"></details>
    <details><summary>Script badalni hai? (zaroori nahi)</summary>${S.lines.map((l,n)=>`<textarea id="w-l${n}" data-l="${n}" rows="2" maxlength="260" aria-label="Line ${n+1}">${E(l.say)}</textarea>`).join('')}</details>`}
  wz.innerHTML=head(i===1&&own()?(S.points?'Kya kya bolna hai?':S.ideas&&!S.busy?'Idea chuno':'Khud banao'):STEPS[i],sub,i)+`<div class="mid">${h}</div><div class="bot">${i?'<button data-x="back">Peeche</button>':'<button data-x="close">Editor kholo</button>'}${next}</div>`;
  for(const b of wz.querySelectorAll('[data-c]')){const g=b.querySelector('canvas').getContext('2d'),k=CAST[b.dataset.c].look;g.translate(75,174);g.scale(.37,.37);if(k.size==='chhota')g.scale(1.12,1.12);drawChar(g,k,charPose({acts:[{t:0,a:S.cast.includes(b.dataset.c)?'happy':'idle'}]},.1),1,null)}
  q('.mid').scrollTop=top;if(innerWidth>700)q('#w-title')?.focus();
}
async function getIdeas(){if(!S.title.trim())return KP.toast('Pehle topic likho.');const me=run;S.busy='YouTube se idea la raha hoon';show();const r=await IDEAS.list(S.title.trim());if(me!==run||!S.busy)return;S.ideas=r;S.busy='';show()}
async function getPoints(k){const me=run;S.idea=S.ideas.ideas[k];S.busy='Baatein taiyar kar raha hoon';show();const p=await IDEAS.points(S.idea,S.ideas.topic);if(me!==run||!S.busy)return;S.points=p;S.busy='';S.lines=null;show()}
function open(){KP.halt();run++;if(!wz.open)wz.showModal();S.step=0;S.lines=null;S.ideas=S.points=null;S.busy='';S.picked=false;show()}
wz.addEventListener('input',e=>{const d=e.target;if(d.id==='w-title'){S.title=d.value;return}if(d.id==='w-brand')S.brand=d.value;if(d.id==='w-con')S.contact=d.value;if(d.dataset.vc){S.voices[d.dataset.vc]=d.value;return}if(d.type==='file')return;if(d.dataset.l)S.lines[d.dataset.l].say=d.value;else S.lines=null});
wz.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.n){S.niche=d.n;S.topic=0;S.picked=false;S.lines=S.ideas=S.points=null;S.busy='';S.step=1;S.cast=d.n==='kahani'?['dadaji']:d.n==='quiz'?['bolt']:['aarohi'];show()}
  if(d.t){S.topic=+d.t;S.picked=true;S.lines=null;S.step=2;show()}
  if(d.id)getPoints(+d.id);
  if(d.pt){const p=S.points[+d.pt];if(!p.on&&S.points.filter(x=>x.on).length>=5)return KP.toast('5 baatein kaafi hain. Pehle ek hatao.');p.on=!p.on;S.lines=null;show(true)}
  if(d.x==='ideas')getIdeas();
  if(d.g){S.goal=d.g;S.lines=null;show(true)}
  if(d.c){const n=S.cast.includes(d.c)?S.cast.filter(x=>x!==d.c):[...S.cast,d.c].slice(-2);if(!n.length)return KP.toast('Kam se kam ek character rakho.');S.cast=n;show(true)}
  if(d.v){S.voice=d.v;show(true)}if(d.r){S.ratio=d.r;for(const x of wz.querySelectorAll('[data-r]'))x.setAttribute('aria-pressed',x===b)}
  if(d.hear)hear(d.hear,b);
  if(d.x==='close'||d.x==='edit'){run++;kill();KP.stop();wz.close()}
  if(d.x==='back'){if(S.step===1&&own()&&(S.busy||S.points||S.ideas)){if(S.busy)run++;if(S.points)S.points=null;else S.ideas=null;S.busy=''}else S.step--;show()}
  if(d.x==='again')open();if(d.x==='plan')LIMIT.open();
  if(d.x==='last'){run++;S.step=2;show()}
  if(d.x==='novoice'){S.voice='none';go()}
  if(d.x==='recme'){S.voice='rec';go()}
  if(d.x==='stop'){run++;kill();KP.stop();S.step=2;show()}
  if(d.x==='next'){if(!S.points.some(p=>p.on))return KP.toast('Kam se kam ek baat par tick karo.');S.step=2;show()}
  if(d.x==='make')go();
});
wz.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='w-title'&&!e.isComposing){e.preventDefault();getIdeas()}});
wz.addEventListener('cancel',e=>{e.preventDefault();if(q('[data-x=close],[data-x=edit]'))q('[data-x=close],[data-x=edit]').click()});
let au;async function hear(w,b){const id=vof(w),m=q('#w-vs');if(id==='me'){m.textContent='Aapki awaaz: video banate samay line record karoge ya file daaloge.';return}
  const me=run;b.disabled=true;m.textContent='Awaaz taiyar ho rahi hai';onProg=d=>{if(d.prog&&m.isConnected)m.textContent=`Download: ${(d.prog/1e6).toFixed(0)} / ${(d.total/1e6).toFixed(0)} MB, sirf pehli baar`;if(d.ready)m.textContent='Awaaz taiyar ho rahi hai'};
  try{const r=await tts('नमस्ते! मैं आपके वीडियो में बोलूँगा, सुनो कैसी लग रही है।'.replace('बोलूँगा',/_f/.test(id)?'बोलूँगी':'बोलूँगा'),id);if(me!==run||!m.isConnected)return;au?.pause();au=new Audio(URL.createObjectURL(r.blob));m.textContent=VOICES[id][0]+' chal rahi hai';await au.play()}catch(x){if(m.isConnected)m.textContent=x?.name==='NotAllowedError'?'Taiyar hai. Suno phir se dabao.':'Awaaz nahi aa payi. Internet check karke phir try karo.'}b.disabled=false}
const busy=(t,d,p)=>{if(!q('#w-p')){wz.innerHTML=head('Video ban raha hai','Yeh page khula rakho.')+`<div class="mid"><canvas id="w-a" width="420" height="380" style="display:block;margin:0 auto;width:min(300px,70%)"></canvas><p id="w-t" role="status" style="text-align:center;font-weight:700;font-size:19px;margin:0"></p><p id="w-d" class="soft" style="text-align:center"></p><progress id="w-p" max="1"></progress></div><div class="bot"><button data-x="stop">Roko</button></div>`;
    const cv=q('#w-a'),t0=performance.now(),f=()=>{if(!cv.isConnected)return;const g=cv.getContext('2d'),t=(performance.now()-t0)/1000;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,420,380);S.cast.forEach((w,i)=>{g.setTransform(.72,0,0,.72,S.cast.length>1?120+i*180:210,360);drawChar(g,CAST[w].look,charPose({acts:[{t:0,a:'dance'}]},t+i*.4),t,null)});requestAnimationFrame(f)};f()}
  q('#w-t').textContent=t;q('#w-d').textContent=d||'';const b=q('#w-p');if(p===undefined)b.removeAttribute('value');else b.value=p};
const blocked=no=>{wz.innerHTML=head(no[0],E(no[1]))+`<div class="mid"><p>${no[2]==='long'?'"Peeche" jaakar script ki lines chhoti karo.':'Aapke purane video "Mere projects" mein hain.'}</p></div><div class="bot">${no[2]==='long'?'<button class="go" data-x="last">Peeche</button>':''}${LIMIT.active()?'':`<button class="${no[2]==='long'?'':'go'}" data-x="plan">₹${PLAN.price} ka plan dekho</button>`}<button data-x="close">Editor kholo</button></div>`};
async function go(){const no=LIMIT.stop('',0);if(no)return blocked(no);const me=++run,L=(S.lines||script()).filter(l=>l.say.trim()),clips=[];S.lines=L;
  try{
    const my=L.map((_,i)=>i).filter(mine);for(const i of my){const c=await recordLine(L[i],my.indexOf(i),my.length,me);if(me!==run)return;clips[i]=c}
    if(!await LIMIT.wait(n=>{busy(`Free video ${n} second mein shuru hoga`,'Paid plan mein video turant shuru hota hai.',1-n/PLAN.freeWait);if(!q('#w-pl'))q('.bot').insertAdjacentHTML('beforeend',`<button class="go" id="w-pl" data-x="plan">₹${PLAN.price} ka plan dekho</button>`)},()=>me!==run))return;q('#w-pl')?.remove();
    if(S.voice==='tts'&&my.length<L.length){let n=0;onProg=d=>{if(me!==run)return;if(d.prog&&n===0)busy('Awaaz download ho rahi hai',`${(d.prog/1e6).toFixed(0)} / ${(d.total/1e6).toFixed(0)} MB. Sirf pehli baar.`,d.prog/d.total);if(d.ready&&n===0)busy('Awaaz taiyar ho rahi hai','')};
      busy('Awaaz taiyar ho rahi hai','Pehli baar thoda time lagega.');
      for(let i=0;i<L.length;i++){if(!clips[i])clips[i]=await voiceFor(L[i],i);if(me!==run)return;n++;busy('Character bol rahe hain',`${i+1} / ${L.length} line`,(i+1)/L.length*.5)}}
  }catch(x){if(me!==run)return;console.error(x);wz.innerHTML=head('Awaaz nahi ban payi','Internet dheema ho sakta hai, ya phone mein jagah kam hai.')+`<div class="mid"><p>Aapki script taiyar hai. Ab aise bana sakte ho:</p><div class="pick" style="grid-template-columns:1fr">${pk('data-x="recme"',0,'Apni awaaz record karo','Ek ek line padhni hai')}${pk('data-x="novoice"',0,'Bina awaaz ke banao','Text aur sound effect rahenge')}${pk('data-x="last"',0,'Phir se try karo')}</div></div>`;return}
  const[p,A]=build(L,clips);const len=p.scenes.reduce((a,s)=>a+s.dur,0),long=LIMIT.stop('',len);if(long)return blocked(long);KP.load(p,A);busy('Video ban raha hai','',.5);
  let r;try{r=await KP.make(phone?2/3:1,k=>{if(me===run)busy('Video ban raha hai',Math.round(k*100)+'%',.5+k/2)})}catch(x){console.error(x)}
  if(me!==run)return;
  if(!r){wz.innerHTML=head('Video file nahi ban payi','Project taiyar hai aur editor mein khula hai.')+`<div class="mid"><p>Is phone ya browser mein MP4 nahi ban paya. Computer par Chrome ya Edge mein kholo, ya editor mein "Video download" se 720p try karo.</p></div><div class="bot"><button class="go" data-x="edit">Editor kholo</button></div>`;return}
  if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(r.blob);self.__last=r.blob;const f=new File([r.blob],KP.fname(r.ext),{type:r.blob.type.split(';')[0]}),sh=navigator.canShare?.({files:[f]});
  wz.innerHTML=head('Aapka video taiyar hai',`${(r.blob.size/1e6).toFixed(1)} MB, bina watermark`)+`<div class="mid"><video controls playsinline src="${url}"></video>${r.note?`<p class="soft">${E(r.note)}</p>`:''}</div><div class="bot"><button class="go" id="w-dl">Download karo</button>${sh?'<button id="w-sh">Share karo</button>':''}<button data-x="edit">Edit karo</button><button data-x="again">Naya video</button></div>`;
  q('#w-dl').onclick=()=>KP.give(KP.fname(r.ext),r.blob).catch(()=>KP.toast('Download nahi hua. Phir se dabao.'));if(sh)q('#w-sh').onclick=()=>navigator.share({files:[f]}).catch(()=>{});
  q('video').play().catch(()=>{});
}
function recordLine(l,i,n,me){return new Promise((y,no)=>{let rec,clip,st,iv;
  wz.innerHTML=head(`Line ${i+1} / ${n}`,'Record karo, ya is line ki audio file daalo.',2)+`<div class="mid"><div class="say">${E(l.say)}</div><p id="r-t" role="status" class="soft">Taiyar ho to record dabao.</p><audio id="r-a" controls hidden style="width:100%"></audio></div><div class="bot"><button data-x="stop">Peeche</button><button id="r-f">Audio file</button><input type="file" id="r-i" accept="audio/*" hidden><button id="r-b" class="go">Record karo</button><button id="r-n" class="go" hidden>Agli line</button></div>`;
  q('#r-b').onclick=async()=>{if(rec){rec.stop();return}try{st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})}catch(e){q('#r-t').textContent='Mic ki permission nahi mili. Browser mein mic allow karo, ya Peeche jaakar doosri awaaz chuno.';return}
    q('#r-f').disabled=true;const ch=[],t0=performance.now();rec=new MediaRecorder(st);rec.ondataavailable=e=>ch.push(e.data);iv=setInterval(()=>{if(me!==run){rec?.stop();return}q('#r-t').textContent='Recording: '+((performance.now()-t0)/1000).toFixed(1)+' s'},100);
    rec.onstop=async()=>{clearInterval(iv);st.getTracks().forEach(t=>t.stop());const type=rec.mimeType;rec=null;if(me!==run)return;q('#r-f').disabled=false;take(new Blob(ch,{type}))};
    rec.start();q('#r-b').textContent='Roko'};
  q('#r-f').onclick=()=>q('#r-i').click();q('#r-i').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)take(f)};
  async function take(blob){const u=await KP.toURL(blob);try{const b=await new OfflineAudioContext(1,1,48000).decodeAudioData(await(await fetch(u)).arrayBuffer());if(b.duration>60)throw 0;clip={url:u,dur:b.duration}}catch(e){q('#r-t').textContent='Yeh awaaz nahi chali. 1 minute se chhoti rakho aur dobara karo.';q('#r-b').textContent='Record karo';return}
      q('#r-t').textContent='Sun lo. Theek ho to agli line par jao.';q('#r-a').src=u;q('#r-a').hidden=false;q('#r-n').hidden=false;q('#r-n').textContent=i===n-1?'Video banao':'Agli line';q('#r-b').textContent='Dobara record';q('#r-b').classList.remove('go')}
  q('#r-n').onclick=()=>y(clip)})}
document.getElementById('quick').onclick=open;
LIMIT.ready.then(open);
}

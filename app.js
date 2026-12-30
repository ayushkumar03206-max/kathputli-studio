// Editor: state, panels, timeline, audio, saving, MP4 export.
'use strict';{
const $=i=>document.getElementById(i),cv=$('cv'),cx=cv.getContext('2d');
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>'&#'+m.charCodeAt(0)+';');
const r1=v=>Math.round(v*20)/20;
let P,A={},si=0,t=0,sel=null,playing=false,tab='char',safe=false,undo=[],redo=[],last='';
const sc=()=>P.scenes[si],item=()=>sc().items.find(i=>i.id===sel),total=()=>P.scenes.reduce((a,s)=>a+s.dur,0),before=i=>P.scenes.slice(0,i).reduce((a,s)=>a+s.dur,0);
let toastT;const toast=m=>{const e=$('toast');e.textContent=m;e.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>e.hidden=true,3600)};

/* ----- assets: images and sounds ----- */
const imgs={},bufs={},envs={};let ac;
const AC=()=>ac||(ac=new AudioContext({sampleRate:48000}));
function img(id){if(!id||!A[id])return null;const g=imgs[id];if(g)return g.complete&&g.naturalWidth?g:null;const n=imgs[id]=new Image;n.onload=()=>{draw();thumbs()};n.src=A[id];return null}
const toURL=b=>new Promise((y,n)=>{const r=new FileReader;r.onload=()=>y(r.result);r.onerror=n;r.readAsDataURL(b)});
const fromURL=u=>{const[h,b]=u.split(','),s=atob(b),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a.buffer};
async function sfx(n){ // small sounds made in the browser, no files
  const d=SFX[n]?.[1]||.2,o=new OfflineAudioContext(1,Math.ceil(d*48000),48000);
  const tone=(f,s,l,v=.4,ty='sine',f2)=>{const q=o.createOscillator(),g=o.createGain();q.type=ty;q.frequency.setValueAtTime(f,s);if(f2)q.frequency.exponentialRampToValueAtTime(f2,s+l);g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+.008);g.gain.exponentialRampToValueAtTime(.001,s+l);q.connect(g).connect(o.destination);q.start(s);q.stop(s+l)};
  if(n==='pop')tone(300,0,.16,.6,'sine',900);
  if(n==='ding'){tone(1320,0,.85,.4);tone(2640,0,.5,.15)}
  if(n==='tada')[[523,0],[523,.16],[659,.32],[784,.32],[1047,.32]].forEach(([f,s])=>tone(f,s,s?s>.2?.95:.18:.14,.2,'triangle'));
  if(n==='galat'){tone(196,0,.25,.25,'sawtooth');tone(147,.26,.33,.25,'sawtooth')}
  if(n==='tick'){tone(1800,0,.05,.35,'square');tone(1300,.5,.05,.3,'square')}
  if(n==='whoosh'){const b=o.createBuffer(1,d*48000,48000),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;const s=o.createBufferSource(),f=o.createBiquadFilter(),g=o.createGain();s.buffer=b;f.type='bandpass';f.Q.value=1.2;f.frequency.setValueAtTime(300,0);f.frequency.exponentialRampToValueAtTime(3500,d);g.gain.setValueAtTime(.001,0);g.gain.linearRampToValueAtTime(.55,d*.5);g.gain.linearRampToValueAtTime(.001,d);s.connect(f).connect(g).connect(o.destination);s.start()}
  return o.startRendering();
}
const loading={};
function buf(id){ if(bufs[id])return Promise.resolve(bufs[id]);
  return loading[id]||(loading[id]=(async()=>{try{const b=id.startsWith('sfx:')?await sfx(id.slice(4)):A[id]?await new OfflineAudioContext(1,1,48000).decodeAudioData(fromURL(A[id])):null;if(!b)return null;
    bufs[id]=b;const d=b.getChannelData(0),n=Math.floor(b.sampleRate/30),e=new Float32Array(Math.ceil(d.length/n));let m=.02;for(let i=0;i<e.length;i++){let s=0;const z=Math.min(d.length,(i+1)*n);for(let j=i*n;j<z;j+=4)s+=d[j]*d[j];e[i]=Math.sqrt(s/(n/4));m=Math.max(m,e[i])}for(let i=0;i<e.length;i++)e[i]=clamp((e[i]/m-.07)*1.7);envs[id]=e;return b}catch(e){return null}finally{delete loading[id]}})())}
const allAudio=()=>{const l=[];P.scenes.forEach((s,i)=>{const b=before(i);for(const a of s.items)if(a.type==='audio')l.push({id:a.asset,at:b+a.start,off:a.off||0,len:Math.min(a.end,s.dur)-a.start,vol:a.vol??1})});if(P.music)l.push({id:P.music.asset,at:0,off:0,len:total(),vol:P.music.vol,loop:true});return l.filter(a=>a.len>0)};
const loadAudio=()=>Promise.all([...new Set(allAudio().map(a=>a.id))].map(buf));
function amp(i,id,tt){let has=false,v=0;for(const a of P.scenes[i].items)if(a.type==='audio'&&a.speaker===id){has=true;const e=envs[a.asset];if(e&&tt>=a.start&&tt<a.end){const f=(tt-a.start+(a.off||0))*30,k=Math.floor(f);v=Math.max(v,mix(e[k]||0,e[k+1]||0,f-k))}}return has?v:null}
const env={img,amp};
function schedule(ctx,dest,from){const out=[];for(const a of allAudio()){const b=bufs[a.id];if(!b||a.at+a.len<=from)continue;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.loop=!!a.loop;g.gain.value=a.vol;s.connect(g).connect(dest);const late=Math.max(0,from-a.at),off=a.off+late;if(!a.loop&&off>=b.duration)continue;const when=ctx.currentTime+Math.max(0,a.at-from),len=a.len-late;if(a.loop){g.gain.setValueAtTime(a.vol,when+Math.max(0,len-1));g.gain.linearRampToValueAtTime(0.0001,when+len)}s.start(when,a.loop?off%b.duration:off);s.stop(when+len);out.push(s)}return out}

/* ----- history and saving ----- */
function commit(){fix();const n=JSON.stringify(P);if(n!==last){undo.push(last);if(undo.length>80)undo.shift();redo=[];last=n;store()}ui()}
function fix(){si=clamp(si,0,P.scenes.length-1);const s=sc();t=clamp(t,0,s.dur);for(const s of P.scenes)for(const i of s.items){i.start=clamp(r1(i.start),0,s.dur-.1);i.end=clamp(r1(i.end),i.start+.1,s.dur)}}
function step(a,b){if(!a.length)return;b.push(last);last=a.pop();P=JSON.parse(last);if(!item())sel=null;fix();store();ui()}
let dbp;const db=()=>dbp||(dbp=new Promise((y,n)=>{const r=indexedDB.open('kathputli',1);r.onupgradeneeded=()=>r.result.createObjectStore('p',{keyPath:'id'});r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)}));
const tx=async(m,f)=>{const d=await db();return new Promise((y,n)=>{const q=f(d.transaction('p',m).objectStore('p'));q.onsuccess=()=>y(q.result);q.onerror=()=>n(q.error)})};
const used=()=>{const o={},add=k=>{if(k&&A[k])o[k]=A[k]};P.scenes.forEach(s=>{add(s.bgImg);s.items.forEach(i=>add(i.asset))});add(P.music?.asset);return o};
let st,warned;const save=async()=>{clearTimeout(st);try{await tx('readwrite',s=>s.put({id:P.id,name:P.name,at:Date.now(),P,A:used()}));try{localStorage.kpLast=P.id}catch(e){}}catch(e){if(!warned){warned=true;toast('Is browser mein auto-save band hai. "File mein save" use karo.')}}};
const store=()=>{clearTimeout(st);st=setTimeout(save,700)};
function load(p,a={}){stop();P=p;A=a;for(const o of[imgs,bufs,envs])for(const k in o)if(!k.startsWith('sfx:'))delete o[k];si=0;t=Math.min(1.8,P.scenes[0].dur);sel=null;undo=[];redo=[];fix();last=JSON.stringify(P);loadAudio();ui()}
const hex=/^#[0-9a-f]{6}$/i;
function clean(d){ // opened files are untrusted: check shape and colours
  const p=d.P,a={};if(!p||!Array.isArray(p.scenes)||!p.scenes.length||!RATIOS[p.ratio])throw 0;
  for(const k in d.A||{})if(/^data:(image|audio|video)\//.test(d.A[k]))a[k]=d.A[k];
  p.id=uid()+uid();p.name=String(p.name||'Project').slice(0,60);
  for(const s of p.scenes){s.dur=clamp(+s.dur||4,.5,120);if(!BGS[s.bg]&&s.bg!=='photo')s.bg='plain';if(!hex.test(s.bgC))s.bgC='#ffc400';s.items=(s.items||[]).filter(i=>['char','text','bubble','icon','shape','image','audio','timer'].includes(i.type)&&(i.type!=='char'||i.look));for(const i of s.items){i.id=String(i.id);for(const k of['start','end','x','y','scale','rot'])i[k]=+i[k]||0;for(const k of['color','bg'])if(i[k]&&!hex.test(i[k]))i[k]='#d81b60';if(i.look)for(const k of['topC','botC','hairC','skin'])if(!hex.test(i.look[k]))i.look[k]='#d81b60'}}
  return[p,a];
}
async function give(name,blob){const d=self.claude?.use?await claude.use('downloads'):null;if(d){await d.save({filename:name,data:blob});return}const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}
const fname=x=>(P.name.replace(/[^\p{L}\p{M}\p{N} _-]/gu,'').trim()||'video')+x;

/* ----- preview ----- */
let vw=0,vh=0;
function size(){const[W,H]=RATIOS[P.ratio],b=$('wrap').getBoundingClientRect(),k=Math.min(b.width/W,b.height/H),d=Math.min(2,devicePixelRatio||1);vw=W*k;vh=H*k;cv.style.width=vw+'px';cv.style.height=vh+'px';const w=Math.round(vw*d),h=Math.round(vh*d);if(cv.width!==w||cv.height!==h){cv.width=Math.max(1,w);cv.height=Math.max(1,h)}}
function draw(){if(!P)return;const[W,H]=RATIOS[P.ratio],k=cv.width/W;cx.setTransform(k,0,0,cv.height/H,0,0);cx.clearRect(0,0,W,H);drawFilm(cx,P,si,Math.min(t,sc().dur-.001),env);
  if(!playing){const i=item();if(i&&i.type!=='audio'){const b=itemBox(i,W),m=motion(i,t-i.start);cx.save();cx.translate(m.x*W,m.y*H);cx.rotate((i.rot||0)*Math.PI/180);cx.scale(i.scale,i.scale);const z=1/i.scale;cx.lineWidth=5*z;cx.setLineDash([16*z,12*z]);cx.strokeStyle='#00796b';cx.strokeRect(b.x,b.y,b.w,b.h);cx.setLineDash([]);el(cx,b.x+b.w,b.y+b.h,22*z,22*z,'#fff');el(cx,b.x+b.w,b.y+b.h,16*z,16*z,'#00796b');cx.restore();
      if(i.keys?.length>1){cx.beginPath();i.keys.forEach((q,n)=>n?cx.lineTo(q.x*W,q.y*H):cx.moveTo(q.x*W,q.y*H));cx.lineWidth=6;cx.strokeStyle='rgba(194,24,91,.7)';cx.stroke();i.keys.forEach(q=>el(cx,q.x*W,q.y*H,14,14,'#ffc400'))}}
    if(safe&&P.ratio==='9:16'){cx.fillStyle='rgba(194,24,91,.28)';cx.fillRect(0,0,W,180);cx.fillRect(0,H-370,W,370);cx.fillRect(W-150,H-980,150,610)}}
  $('clock').textContent=(before(si)+t).toFixed(1)+' / '+total().toFixed(1)+' s';
  const lane=$('ruler');$('head').style.left=lane.offsetLeft+t/sc().dur*lane.offsetWidth+'px';
}
let srcs=[],t0,g0,raf;
async function play(){if(playing)return;const c=AC();c.resume();playing=true;$('pp').textContent='Roko';await loadAudio();if(!playing)return;let g=before(si)+t;if(g>=total()-.05){si=0;t=0;g=0;ui()}g0=g;t0=c.currentTime;const w0=performance.now();srcs=schedule(c,c.destination,g);
  const f=()=>{if(!playing)return;const el=c.state==='running'?c.currentTime-t0:(performance.now()-w0)/1000;let g=g0+el;if(g>=total()){stop();si=P.scenes.length-1;t=sc().dur;ui();return}let i=0;while(i<P.scenes.length-1&&g>=P.scenes[i].dur){g-=P.scenes[i].dur;i++}if(i!==si){si=i;sel=null;t=g;ui()}t=g;draw();raf=requestAnimationFrame(f)};f()}
function stop(){if(!playing)return;playing=false;cancelAnimationFrame(raf);srcs.forEach(s=>{try{s.stop()}catch(e){}});srcs=[];$('pp').textContent='Chalao';if(P)draw()}

/* ----- drag on the picture ----- */
const pt=e=>{const b=cv.getBoundingClientRect(),[W,H]=RATIOS[P.ratio];return[(e.clientX-b.left)/b.width*W,(e.clientY-b.top)/b.height*H]};
const local=(i,x,y)=>{const[W,H]=RATIOS[P.ratio],m=motion(i,t-i.start),a=-(i.rot||0)*Math.PI/180,dx=x-m.x*W,dy=y-m.y*H;return[(dx*Math.cos(a)-dy*Math.sin(a))/i.scale,(dx*Math.sin(a)+dy*Math.cos(a))/i.scale]};
function place(i,x,y){if(i.keys?.length){const k=r1(clamp(t-i.start,0,i.end-i.start)),q=i.keys.find(q=>Math.abs(q.t-k)<.03);if(q)q.x=x,q.y=y;else{i.keys.push({t:k,x,y});i.keys.sort((a,b)=>a.t-b.t)}}else i.x=x,i.y=y}
let dg;
cv.addEventListener('pointerdown',e=>{stop();const[W]=RATIOS[P.ratio],[x,y]=pt(e),c=item();cv.setPointerCapture(e.pointerId);
  if(c&&c.type!=='audio'){const b=itemBox(c,W),[a,d]=local(c,x,y);if(Math.hypot(a-b.x-b.w,d-b.y-b.h)*c.scale<48){const m=motion(c,t-c.start);dg={m:'s',i:c,s:c.scale,cx:m.x*W,cy:m.y*RATIOS[P.ratio][1]};dg.d=Math.hypot(x-dg.cx,y-dg.cy)||1;return}}
  const hit=[...sc().items].reverse().find(i=>{if(i.type==='audio'||t<i.start||t>i.end)return;const b=itemBox(i,W),[a,d]=local(i,x,y);return a>b.x&&a<b.x+b.w&&d>b.y&&d<b.y+b.h});
  const ch=sel!==(hit?.id||null);sel=hit?.id||null;if(hit){const m=motion(hit,t-hit.start);dg={m:'d',i:hit,x,y,ox:m.x,oy:m.y}}if(ch)ui();else draw()});
cv.addEventListener('pointermove',e=>{if(!dg)return;const[W,H]=RATIOS[P.ratio],[x,y]=pt(e);if(dg.m==='s')dg.i.scale=clamp(dg.s*Math.hypot(x-dg.cx,y-dg.cy)/dg.d,.15,5);else{if(!dg.go&&Math.hypot(x-dg.x,y-dg.y)<8)return;dg.go=1;let nx=dg.ox+(x-dg.x)/W;if(Math.abs(nx-.5)<.012)nx=.5;place(dg.i,nx,dg.oy+(y-dg.y)/H)}draw()});
for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>{if(dg){dg=null;commit()}});
cv.addEventListener('dblclick',()=>$('p-text')?.focus());

/* ----- left panel ----- */
const TABS={tpl:'Template',char:'Character',bg:'Scene',text:'Text',pic:'Icon, photo',aud:'Awaaz'};
const btn=(d,h,x='')=>`<button ${d} ${x}>${h}</button>`;
function panel(){
  $('tabs').innerHTML=Object.entries(TABS).map(([k,n])=>btn(`data-tab="${k}"`,n,`aria-pressed="${k===tab}"`)).join('');
  const cell=(a,w,h,n)=>btn(a,`<canvas width="${w}" height="${h}"></canvas>${n}`);let H='';
  if(tab==='tpl')H=`<h2>Template se shuru karo</h2><p class="soft">Naya project banega. Purana "Mere projects" mein rahega.</p><div class="grid big">${Object.entries(TEMPLATES).map(([k,[n,d]])=>cell(`data-tpl="${k}"`,135,240,`<b>${n}</b>${d}`)).join('')}</div>`;
  if(tab==='char')H=`<h2>Character jodo</h2><div class="grid">${Object.keys(CAST).map(k=>cell(`data-char="${k}"`,150,190,CAST[k].name)).join('')}</div><p class="soft">Jodne ke baad uske kapde, baal, rang aur action settings mein badlo.</p>`;
  if(tab==='bg')H=`<h2>Is scene ka background</h2><div class="grid">${Object.keys(BGS).map(k=>cell(`data-bg="${k}"`,126,224,BGS[k])).join('')}</div>${btn('data-up="bg"','Apni photo lagao')}`;
  if(tab==='text')H=`<h2>Text jodo</h2><div class="two">${btn('data-add="title"','Bada title')}${btn('data-add="box"','Dabbe wala')}${btn('data-add="words"','Ek-ek shabd')}${btn('data-add="type"','Typing')}${btn('data-add="bubble"','Bolne ka bubble')}${btn('data-add="timer"','Ulti ginti')}</div><p class="soft">Hindi aur English dono chalte hain.</p>`;
  if(tab==='pic')H=`<h2>Icon</h2><div class="grid">${Object.keys(ICONS).map(k=>cell(`data-icon="${k}"`,100,100,ICONS[k][0])).join('')}</div><h2>Shape</h2><div class="grid">${Object.keys(SHAPES).map(k=>cell(`data-shape="${k}"`,140,90,SHAPES[k])).join('')}</div>${btn('data-up="img"','Apni photo ya logo jodo')}`;
  if(tab==='aud')H=`<h2>Likho, character bolega</h2><textarea id="tt" rows="2" maxlength="260" aria-label="Kya bolna hai" placeholder="यहाँ लिखो क्या बोलना है"></textarea><div class="two" style="margin-top:6px"><select id="tv" aria-label="Kaun si awaaz">${self.KP?.vopts?KP.vopts(ttv):''}</select>${btn('id="tb"','Bulwao','class="go"')}</div><p class="soft" id="ts" role="status"></p><hr><h2>Apni awaaz</h2><p class="soft">Character ke honth awaaz ke saath hilenge.</p><div class="two">${btn('id="rec"',rec?'Recording roko':'Record karo','class="go"')}${btn('data-up="voice"','Audio file')}</div><p class="soft" id="recs" role="status"></p><hr><h2>Sound effect</h2><div class="two">${Object.keys(SFX).map(k=>btn(`data-sfx="${k}"`,SFX[k][0])).join('')}</div><hr><h2>Background music</h2>${P.music?`<div class="f"><label for="mv">Volume</label><input type="range" id="mv" min="0" max="1" step=".05" value="${+P.music.vol}"></div>${btn('data-act="nomusic"','Music hatao')}`:btn('data-up="music"','Music file lagao')}<p class="soft" style="margin-top:8px">Wahi music lagao jise use karne ka haq ho.</p>`;
  $('panel').innerHTML=H;
  for(const b of $('panel').querySelectorAll('button')){const c=b.querySelector('canvas');if(!c)continue;const g=c.getContext('2d'),w=c.width,h=c.height,d=b.dataset;
    if(d.char){const s=.4*(CAST[d.char].look.size==='chhota'?1.1:1);g.translate(w/2,h-8);g.scale(s,s);drawChar(g,CAST[d.char].look,charPose({acts:[{t:0,a:'wave'}]},.3),1,null)}
    if(d.bg){g.scale(w/1080,h/1920);drawBg(g,{bg:d.bg,bgC:sc().bgC},1080,1920,0)}
    if(d.icon){g.translate(w/2,h/2);drawIcon(g,d.icon,'#d81b60',78)}
    if(d.shape){g.translate(w/2,h/2);const s=d.shape==='circle'||d.shape==='burst'?.25:.21;g.scale(s,s);drawShape(g,d.shape,'#d81b60')}
    if(d.tpl){const p=TEMPLATES[d.tpl][2]();g.scale(w/1080,h/1920);drawFilm(g,p,0,Math.min(2.2,p.scenes[0].dur-.4),{img:()=>null,amp:()=>null})}}
}
function add(i){const s=sc();i.start=t>s.dur-.6?0:r1(t);if(i.type==='char'||i.start<.3)i.start=0;i.end=i.type==='audio'?Math.min(s.dur,i.start+(i.end||1)):s.dur;s.items.push(i);sel=i.id;if(t<i.start+.5&&i.type!=='audio')t=Math.min(i.end-.05,i.start+.5);commit();return i}
let up='';
$('panel').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;stop();
  if(d.tpl){save();load(TEMPLATES[d.tpl][2]());store();tab=d.tpl==='blank'?'char':tab;ui();if(d.tpl!=='blank'){t=0;play()}}
  if(d.char){const xs=sc().items.filter(i=>i.type==='char').map(i=>motion(i,t-i.start).x),far=x=>Math.min(9,...xs.map(q=>Math.abs(q-x)));add(Ch(d.char,0,1,[.5,.25,.75].sort((a,b)=>far(b)-far(a))[0],P.ratio==='9:16'?.88:.95,[[0,'idle']],{scale:P.ratio==='9:16'?1.15:1}))}
  if(d.bg){sc().bg=d.bg;commit()}
  if(d.icon)add(Ic(d.icon,0,1,.5,.4,{check:'#2e7d32',cross:'#d32f2f',star:'#ffc400',trophy:'#ffb300',fire:'#ff6d00',bulb:'#ffc400'}[d.icon]||'#d81b60',{wiggle:false}));
  if(d.shape)add(I('shape',0,1,.5,.4,{shape:d.shape,color:'#ffc400'}));
  if(d.sfx)add(Fx(d.sfx,0,{end:SFX[d.sfx][1]}));
  if(d.add){let y=.18;const ys=sc().items.filter(i=>i.type==='text'&&i.end>t).map(i=>i.y);while(y<.8&&ys.some(q=>Math.abs(q-y)<.08))y+=.1;const T={title:()=>Tx('Yahan likho',0,1,.5,y,{size:120}),box:()=>Tx('Yahan likho',0,1,.5,y,{style:'box',bg:'#d81b60'}),words:()=>Tx('Ek ek shabd aayega',0,1,.5,y,{in:'words'}),type:()=>Tx('Typing hota text',0,1,.5,y,{in:'type'}),bubble:()=>Bu('Namaste!',0,1,.5,.35,'left'),timer:()=>I('timer',0,1,.5,.5,{color:'#d81b60'})};add(T[d.add]());const q=$('p-text');if(q&&innerWidth>1080){q.focus();q.select()}}
  if(d.up){up=d.up;$(up==='bg'||up==='img'?'fimg':'faud').click()}
  if(d.act==='nomusic'){P.music=null;commit()}
  if(b.id==='rec')record();if(b.id==='tb')sayIt();
});
$('panel').addEventListener('input',e=>{if(e.target.id==='mv')P.music.vol=+e.target.value});$('panel').addEventListener('change',e=>{if(e.target.id==='mv')commit()});
$('tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b){tab=b.dataset.tab;panel()}});
$('fimg').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const b=await createImageBitmap(f),k=Math.min(1,1920/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.max(1,b.width*k);c.height=Math.max(1,b.height*k);c.getContext('2d').drawImage(b,0,0,c.width,c.height);const id=uid();A[id]=/png|webp|svg|gif/.test(f.type)?c.toDataURL('image/png'):c.toDataURL('image/jpeg',.88);if(up==='bg'){sc().bg='photo';sc().bgImg=id;commit()}else add(I('image',0,1,.5,.4,{asset:id,ar:c.width/c.height,round:false,name:'Photo'}))}catch(x){toast('Yeh photo khul nahi payi. JPG ya PNG try karo.')}};
async function useAudio(blob,name,kind,at){const id=uid();A[id]=await toURL(blob);const b=await buf(id);if(!b){delete A[id];toast('Yeh audio khul nahi paya. MP3 ya WAV try karo.');return}if(b.duration>600){delete A[id];toast('Audio 10 minute se chhota rakho.');return}
  if(kind==='music'){P.music={asset:id,vol:.25};commit();return}
  const s=sc(),st=r1(clamp(at??t,0,s.dur-.1)),need=Math.min(120,Math.ceil((st+b.duration)*10)/10);if(need>s.dur)setDur(s,need);const c=item()?.type==='char'?item():s.items.find(i=>i.type==='char');
  s.items.push({...I('audio',st,Math.min(s.dur,st+b.duration),0,0),asset:id,name,vol:1,off:0,speaker:c?.id||''});sel=s.items.at(-1).id;commit();toast(c?`Awaaz ${c.name} ke honthon se jud gayi.`:'Awaaz jud gayi.')}
$('faud').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)useAudio(f,f.name.replace(/\.\w+$/,'').slice(0,30),up)};
let rec=null,ttv='h_f1';
async function sayIt(){const x=$('tt').value.trim(),v=$('tv').value,at=t,m=s=>{const e=$('ts');if(e)e.textContent=s};if(!x){m('Pehle likho ki kya bolna hai.');return}ttv=v;$('tb').disabled=true;m('Awaaz ban rahi hai');try{const r=await KP.tts(x,v,d=>{if(d.prog)m(`Download: ${(d.prog/1e6).toFixed(0)} / ${(d.total/1e6).toFixed(0)} MB, sirf pehli baar`);if(d.ready)m('Awaaz ban rahi hai')});await useAudio(r.blob,x.slice(0,24),'voice',at);m('Jud gayi. Purani awaaz ho to timeline se hata do.')}catch(e){m('Awaaz nahi ban payi. Internet check karo.')}if($('tb'))$('tb').disabled=false}
async function record(){if(rec){rec.stop();return}let s;try{s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})}catch(e){toast(e.name==='NotFoundError'?'Mic nahi mila.':'Mic ki permission nahi mili. "Audio file" se awaaz daal sakte ho.');return}
  const ch=[],at=t,r=rec=new MediaRecorder(s),b0=performance.now();r.ondataavailable=e=>ch.push(e.data);const iv=setInterval(()=>{const m=$('recs');if(m)m.textContent='Recording chalu: '+((performance.now()-b0)/1000).toFixed(1)+' s'},100);r.onstop=async()=>{clearInterval(iv);s.getTracks().forEach(x=>x.stop());rec=null;await useAudio(new Blob(ch,{type:r.mimeType}),'Meri awaaz','voice',at);panel()};r.start();panel()}
function setDur(s,d){const o=s.dur;s.dur=clamp(r1(d),.5,120);for(const i of s.items)if(i.type!=='audio'&&Math.abs(i.end-o)<.06)i.end=s.dur}

/* ----- right panel ----- */
const get=(o,p)=>p.split('.').reduce((a,k)=>a?.[k],o),set=(o,p,v)=>{const k=p.split('.'),l=k.pop();get2(o,k)[l]=v},get2=(o,k)=>k.reduce((a,x)=>a[x],o);
const F=(k,l,h)=>`<div class="f"><label for="p-${k.replace('.','-')}">${l}</label>${h}</div>`,ID=k=>`id="p-${k.replace('.','-')}" data-k="${k}"`;
const Sel=(i,k,l,o)=>F(k,l,`<select ${ID(k)}>${Object.entries(o).map(([v,n])=>`<option value="${esc(v)}" ${String(get(i,k)??'')===v?'selected':''}>${esc(n)}</option>`).join('')}</select>`);
const Rng=(i,k,l,a,b,s)=>F(k,l,`<input type="range" ${ID(k)} min="${a}" max="${b}" step="${s}" value="${+get(i,k)||0}">`);
const Col=(i,k,l)=>F(k,l,`<input type="color" ${ID(k)} value="${esc(get(i,k)||'#ffffff')}">`);
const Num=(i,k,l)=>F(k,l,`<input type="number" ${ID(k)} min="0" step=".1" value="${+(+get(i,k)).toFixed(2)}">`);
const Chk=(i,k,l)=>F(k,l,`<input type="checkbox" ${ID(k)} ${get(i,k)?'checked':''}>`);
const NAMES={char:'Character',text:'Text',bubble:'Bubble',icon:'Icon',shape:'Shape',image:'Photo',audio:'Awaaz',timer:'Ulti ginti'};
const label=i=>i.type==='icon'?ICONS[i.icon]?.[0]:i.type==='text'||i.type==='bubble'?i.text.replace(/\n/g,' '):i.type==='shape'?SHAPES[i.shape]:i.name||NAMES[i.type];
function props(){const i=item(),s=sc();let h='';
  if(!i)h=`<h2>Scene ${si+1}</h2><div class="f"><label for="p-dur">Kitne second</label><input type="number" id="p-dur" min=".5" max="120" step=".5" value="${s.dur}"></div>${Sel(s,'trans','Scene kaise aaye',TRANS)}${s.bg==='plain'?Col(s,'bgC','Background rang'):''}<hr><p class="soft">Kisi character ya text par click karo, uski settings yahan khulengi.</p><p class="soft">Khisakne ke liye pakad kar kheecho. Chhota-bada karne ke liye hara gola kheecho.</p>`;
  else{h=`<h2>${NAMES[i.type]}</h2>`;
    if(i.type==='char'){const lt=clamp(t-i.start,0,i.end-i.start);let cur=i.acts[0];for(const a of i.acts)if(a.t<=lt+.01)cur=a;
      h+=`<p class="soft">Lal line jahan hai (${lt.toFixed(1)} s), wahan se yeh action shuru hoga:</p><div class="acts">${Object.entries(ACTIONS).map(([k,n])=>btn(`data-a="${k}"`,n,`aria-pressed="${cur?.a===k}"`)).join('')}</div>${i.acts.length>1?`<div class="chips">${i.acts.map((a,n)=>btn(`data-da="${n}"`,`${a.t.toFixed(1)}s ${ACTIONS[a.a]||''} ×`,'title="Yeh action hatao"')).join('')}</div>`:''}`}
    if(i.type==='text'||i.type==='bubble')h+=`<textarea ${ID('text')} rows="3" aria-label="Text" style="margin-bottom:8px">${esc(i.text)}</textarea>`+(i.type==='text'?Sel(i,'style','Style',{outline:'Outline',box:'Dabba',plain:'Saada'}):Sel(i,'tail','Nok kis taraf',{left:'Left',right:'Right'}))+Rng(i,'size','Akshar size',30,220,2)+Col(i,'color','Text rang')+(i.style!=='plain'?Col(i,'bg',i.style==='outline'?'Outline rang':'Peeche ka rang'):'');
    if(i.type==='icon')h+=Sel(i,'icon','Icon',Object.fromEntries(Object.entries(ICONS).map(([k,v])=>[k,v[0]])));
    if(i.type==='shape')h+=Sel(i,'shape','Shape',SHAPES);
    if(['icon','shape','timer'].includes(i.type))h+=Col(i,'color','Rang');
    if(['icon','shape','image'].includes(i.type))h+=Chk(i,'wiggle','Hilta rahe');if(i.type==='image')h+=Chk(i,'round','Gol kone');
    if(i.type==='audio')h+=Sel(i,'speaker','Kaun bol raha hai',{'':'Koi nahi',...Object.fromEntries(s.items.filter(q=>q.type==='char').map(q=>[q.id,q.name]))})+Rng(i,'vol','Volume',0,1.5,.05);
    else{h+=`<hr>`+(i.type==='char'||i.type==='icon'||i.type==='shape'||i.type==='image'||i.type==='bubble'||i.type==='text'?`<h2>Ek jagah se doosri jagah</h2>${i.keys?.length?`<p class="soft">Chalu hai. Lal line aage le jao, phir ${i.type==='char'?'character':'cheez'} ko nayi jagah kheecho.</p><div class="chips">${i.keys.map((q,n)=>btn(`data-dk="${n}"`,`${q.t.toFixed(1)}s jagah ×`,'title="Yeh jagah hatao"')).join('')}</div>`:btn('data-act="move"','Chalna shuru karo','style="margin-bottom:8px"')}`:'')
      +Sel(i,'in','Kaise aaye',INS)+Sel(i,'out','Kaise jaaye',OUTS)+Rng(i,'scale','Size',.15,5,.05)+Rng(i,'rot','Ghumao',-180,180,1)+(i.type==='text'||i.type==='bubble'||i.type==='timer'?'':Chk(i,'flip','Ulti taraf'))}
    if(i.type==='char')h+=`<hr><h2>Look badlo</h2><div class="f"><label for="p-name">Naam</label><input type="text" ${ID('name')} maxlength="24" value="${esc(i.name)}"></div>${Sel(i,'look.top','Kapde',TOPS)}${Col(i,'look.topC','Kapde ka rang')}${Col(i,'look.botC','Pant / border')}${Sel(i,'look.hair','Baal',HAIRS)}${Col(i,'look.hairC','Baal ka rang')}${Col(i,'look.skin','Twacha')}${Sel(i,'look.extra','Aur kuch',EXTRAS)}${Sel(i,'look.size','Umar',{bada:'Bada',chhota:'Bachcha'})}`;
    h+=`<hr>${Num(i,'start','Kab aaye (s)')}${Num(i,'end','Kab jaaye (s)')}<div class="two">${i.type==='audio'?'':btn('data-act="front"','Aage lao')+btn('data-act="back"','Peeche karo')}${btn('data-act="dup"','Copy banao')}${btn('data-act="del"','Hatao')}</div>`}
  $('props').innerHTML=h}
$('props').addEventListener('input',e=>{const d=e.target,k=d.dataset.k;if(!k||k==='start'||k==='end')return;const o=item()||sc();set(o,k,d.type==='checkbox'?d.checked:d.type==='range'?+d.value:d.value);draw()});
$('props').addEventListener('change',e=>{const d=e.target;if(d.id==='p-dur')setDur(sc(),+d.value||1);else if(d.dataset.k==='start'||d.dataset.k==='end'){const i=item();i[d.dataset.k]=+d.value||0;if(d.dataset.k==='end'&&i.end>sc().dur)setDur(sc(),i.end)}commit()});
$('props').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;stop();const i=item(),d=b.dataset,s=sc();if(!i)return;const n=s.items.indexOf(i),lt=r1(clamp(t-i.start,0,i.end-i.start));
  if(d.a){const q=i.acts.find(a=>Math.abs(a.t-lt)<.11);if(q)q.a=d.a;else i.acts.push({t:lt,a:d.a});i.acts.sort((x,y)=>x.t-y.t)}
  if(d.da){i.acts.splice(+d.da,1);i.acts[0].t=0}
  if(d.dk){i.keys.splice(+d.dk,1);if(!i.keys.length)delete i.keys}
  if(d.act==='move'){i.keys=[{t:lt,x:i.x,y:i.y}];if(t+1<=i.end)t+=1;toast('Ab lal line 1 second aage hai. Cheez ko nayi jagah kheecho.')}
  if(d.act==='front'){s.items.splice(n,1);s.items.splice(n+1,0,i)}if(d.act==='back'){s.items.splice(n,1);s.items.splice(Math.max(0,n-1),0,i)}
  if(d.act==='dup')dup(i);if(d.act==='del')del();commit();if(d.a){const k=document.querySelector(`[data-a="${d.a}"]`);k?.focus()}});
function dup(i){const c=JSON.parse(JSON.stringify(i));c.id=uid();c.x+=.08;c.keys?.forEach(k=>k.x+=.08);sc().items.push(c);sel=c.id}
function del(){const s=sc(),i=item();if(!i)return;s.items.splice(s.items.indexOf(i),1);for(const a of s.items)if(a.speaker===i.id)a.speaker='';sel=null}

/* ----- timeline ----- */
const COL={char:'#c2185b',text:'#5e35b1',bubble:'#7b4bc9',icon:'#b26a00',shape:'#8d5a3b',image:'#00796b',audio:'#1565c0',timer:'#455a64'};
function timeline(){const s=sc(),D=s.dur,pc=v=>v/D*100+'%';
  const n=D>40?10:D>16?5:D>8?2:1;let r='';for(let i=0;i<D;i+=n)r+=`<span style="left:${pc(i)}">${i}s</span>`;$('ruler').innerHTML=r;
  $('rows').innerHTML=[...s.items].reverse().map(i=>{const d=i.end-i.start,mk=(q,c)=>q.t<d?`<b class="${c}" style="left:${q.t/d*100}%"></b>`:'';return`<div class="row ${i.id===sel?'on':''}" data-id="${esc(i.id)}"><button>${esc(label(i))}</button><div class="lane"><div class="bar" style="left:${pc(i.start)};width:${pc(d)};--c:${COL[i.type]}"><i data-e="l"></i>${(i.acts||[]).slice(1).map(q=>mk(q,'')).join('')}${(i.keys||[]).map(q=>mk(q,'k')).join('')}<i data-e="r"></i></div></div></div>`}).join('')||'<p class="soft" style="padding:14px 14px 0">Yeh scene khaali hai. Character ya text jodo, woh yahan dikhega.</p>';
  $('head').style.height=Math.max(176,$('rows').offsetHeight+24)+'px'}
function thumbs(){if(!P)return;const[W,H]=RATIOS[P.ratio];$('scenes').querySelectorAll('canvas').forEach((c,i)=>{const s=P.scenes[i];if(!s)return;const g=c.getContext('2d');g.setTransform(c.width/W,0,0,c.height/H,0,0);drawScene(g,s,W,H,s.dur*.6,{img,amp:()=>null})})}
function scenes(){const[W,H]=RATIOS[P.ratio];$('scenes').innerHTML=P.scenes.map((s,i)=>`<div data-s="${i}" class="${i===si?'on':''}"><canvas width="${Math.round(88*W/H)}" height="88" style="width:${44*W/H}px"></canvas><button data-g="${i}" aria-pressed="false">Scene ${i+1}, ${s.dur}s</button>${i===si?`${i?btn('data-m="-1" aria-label="Scene pehle karo"','←'):''}${i<P.scenes.length-1?btn('data-m="1" aria-label="Scene baad mein karo"','→'):''}${btn('data-m="c"','Copy')}${P.scenes.length>1?btn('data-m="x"','Hatao'):''}`:''}</div>`).join('')+btn('data-m="n"','+ Naya scene','class="go"');thumbs()}
$('scenes').addEventListener('click',e=>{const m=e.target.closest('[data-m]')?.dataset.m,d=e.target.closest('[data-s]');stop();const S=P.scenes;
  if(!m){if(d){si=+d.dataset.s;t=Math.min(1,sc().dur/2);sel=null;ui()}return}
  if(m==='n'){S.splice(si+1,0,Sc(sc().bg==='photo'?'park':sc().bg,4,[]));si++;t=0;sel=null}
  if(m==='c'){let j=JSON.stringify(sc());for(const i of sc().items)j=j.replaceAll('"'+i.id+'"','"'+uid()+'"');const c=JSON.parse(j);c.id=uid();S.splice(si+1,0,c);si++;sel=null}
  if(m==='x'){S.splice(si,1);si=Math.max(0,si-1);sel=null;t=0}
  if(m==='1'||m==='-1'){const [q]=S.splice(si,1);si+=+m;S.splice(si,0,q)}commit()});
let td;
const at=e=>{const b=$('ruler').getBoundingClientRect();return clamp((e.clientX-b.left)/b.width)*sc().dur};
$('ruler').addEventListener('pointerdown',e=>{stop();$('ruler').setPointerCapture(e.pointerId);td={m:'h'};t=at(e);draw()});
$('ruler').addEventListener('pointermove',e=>{if(td?.m==='h'){t=at(e);draw()}});$('ruler').addEventListener('pointerup',()=>{td=null;props()});
$('rows').addEventListener('pointerdown',e=>{const r=e.target.closest('.row');if(!r)return;stop();sel=r.dataset.id;const i=item(),b=e.target.closest('.bar');if(b){e.preventDefault();td={m:e.target.dataset.e||'b',i,x:at(e),raw:e.clientX,s:i.start,e:i.end,o:i.off||0,k:JSON.stringify([i.acts||null,i.keys||null])}}else{if(t<i.start||t>i.end)t=Math.min(i.start+.5,i.end-.05)}timeline();props();draw()});
addEventListener('pointermove',e=>{if(!td?.i)return;const i=td.i,D=sc().dur,d=(e.clientX-td.raw)/$('ruler').offsetWidth*D,sn=v=>Math.abs(v-t)<D*.012?t:Math.round(v*10)/10;
  if(td.m==='b'){const L=td.e-td.s;i.start=clamp(sn(td.s+d),0,D-L);i.end=i.start+L}
  if(td.m==='r'){i.end=clamp(sn(td.e+d),i.start+.2,D);if(i.type==='audio'&&bufs[i.asset])i.end=Math.min(i.end,i.start+bufs[i.asset].duration-(i.off||0))}
  if(td.m==='l'){i.start=clamp(sn(td.s+d),i.type==='audio'?Math.max(0,td.s-td.o):0,i.end-.2);const z=i.start-td.s;if(i.type==='audio')i.off=td.o+z;const[a,k]=JSON.parse(td.k);if(a){i.acts=a.map(q=>({...q,t:Math.max(0,q.t-z)}));i.acts=i.acts.filter((q,n)=>!(q.t===0&&i.acts[n+1]?.t===0))}if(k)i.keys=k.map(q=>({...q,t:q.t-z}))}
  timeline();draw()});
for(const n of['pointerup','pointercancel'])addEventListener(n,()=>{if(td?.i){td=null;commit()}});

/* ----- top bar, keys ----- */
function ui(){$('pname').value=P.name;$('undo').disabled=!undo.length;$('redo').disabled=!redo.length;for(const b of $('ratio').children)b.setAttribute('aria-pressed',b.dataset.r===P.ratio);$('safe').hidden=P.ratio!=='9:16';if(!playing)panelSoft();props();scenes();timeline();size();draw()}
let pk='';const panelSoft=()=>{const k=[tab,!!P.music,tab==='bg'?sc().bgC:'',P.id].join();if(k!==pk){pk=k;panel()}};
$('pname').onchange=e=>{P.name=e.target.value.trim()||'Project';commit()};
$('ratio').onclick=e=>{const r=e.target.dataset.r;if(r&&r!==P.ratio){stop();refit(P,r);commit()}};
$('undo').onclick=()=>{stop();step(undo,redo)};$('redo').onclick=()=>{stop();step(redo,undo)};
$('pp').onclick=()=>playing?stop():play();$('toStart').onclick=()=>{const p=playing;stop();si=0;t=0;ui();if(p)play()};
$('safe').onclick=()=>{safe=!safe;$('safe').setAttribute('aria-pressed',safe);draw()};
addEventListener('keydown',e=>{if(!P||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||document.querySelector('dialog[open]'))return;const k=e.key.toLowerCase(),c=e.ctrlKey||e.metaKey,i=item();
  if(c&&k==='z'){e.preventDefault();stop();e.shiftKey?step(redo,undo):step(undo,redo)}else if(c&&k==='y'){e.preventDefault();stop();step(redo,undo)}else if(c&&k==='d'&&i){e.preventDefault();dup(i);commit()}
  else if(k===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();playing?stop():play()}else if((k==='delete'||k==='backspace')&&i){e.preventDefault();del();commit()}
  else if(k.startsWith('arrow')&&i&&i.type!=='audio'&&e.target===cv){e.preventDefault();const m=motion(i,t-i.start),s=e.shiftKey?.03:.006;place(i,m.x+(k==='arrowright'?s:k==='arrowleft'?-s:0),m.y+(k==='arrowdown'?s:k==='arrowup'?-s:0));commit()}});

/* ----- projects ----- */
async function plist(){let l=[];try{l=(await tx('readonly',s=>s.getAll())).sort((a,b)=>b.at-a.at)}catch(e){}$('plist').innerHTML=l.map(p=>`<div class="proj">${btn(`data-o="${esc(p.id)}"`,esc(p.name)+(p.id===P.id?' (khula hai)':''))}${p.id===P.id?'':btn(`data-x="${esc(p.id)}"`,'Hatao')}</div>`).join('')}
$('projects').onclick=async()=>{stop();await save();await plist();$('dp').showModal()};$('dpx').onclick=()=>$('dp').close();
$('plist').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.o){const p=await tx('readonly',s=>s.get(b.dataset.o));load(p.P,p.A);store();$('dp').close()}else if(b.dataset.sure){await tx('readwrite',s=>s.delete(b.dataset.x));plist()}else{b.dataset.sure=1;b.textContent='Pakka hatao?'}};
$('newp').onclick=()=>{load(TEMPLATES.blank[2]());store();$('dp').close()};
$('savef').onclick=()=>give(fname('.kathputli.json'),new Blob([JSON.stringify({app:'kathputli',P,A:used()})],{type:'application/json'})).catch(()=>toast('File save nahi hui.'));
$('openf').onclick=()=>$('fproj').click();
$('fproj').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const[p,a]=clean(JSON.parse(await f.text()));load(p,a);store();$('dp').close()}catch(x){$('dp').close();toast('Yeh Kathputli project ki file nahi lagti.')}};

/* ----- MP4 export ----- */
let cancel=false,busy=false;
const RES={'1080':1,'720':2/3};
$('export').onclick=()=>{stop();const no=LIMIT.stop(P.id,total());if(no){$('dxb').innerHTML=`<h3 style="margin:0 0 6px">${no[0]}</h3><p>${esc(no[1])}</p><div class="btns"><button class="go" id="xp">₹${PLAN.price} ka plan</button><button id="xx">Theek hai</button></div>`;$('dx').showModal();$('xp').hidden=LIMIT.active();$('xp').onclick=()=>{$('dx').close();LIMIT.open()};$('xx').onclick=()=>$('dx').close();return}$('dxb').innerHTML=`<p>${esc(P.name)}: ${P.ratio}, ${total().toFixed(1)} second. Video aapke hi device par banega, bina watermark.</p><p class="soft">${LIMIT.text()}</p><div class="f"><label for="q">Quality</label><select id="q"><option value="1080">Full HD 1080p</option><option value="720">HD 720p (jaldi banega)</option></select></div><div class="btns"><button class="go" id="mk">MP4 banao</button><button id="xx">Band karo</button></div>`;$('dx').showModal();$('xx').onclick=()=>$('dx').close();$('mk').onclick=()=>make($('q').value)};
$('dx').addEventListener('cancel',e=>{if(busy)e.preventDefault()});
async function make(q){busy=true;cancel=false;$('dxb').innerHTML='<p id="xs" role="status">Taiyari ho rahi hai</p><progress id="xp" max="1" value="0"></progress><p class="soft">Yeh tab khula rakho.</p><div class="btns"><button id="xc">Cancel</button></div>';$('xc').onclick=()=>cancel=true;
  const done=h=>{busy=false;$('dxb').innerHTML=h+'<button id="xx">Band karo</button></div>';$('xx').onclick=()=>$('dx').close()};
  try{if(!await LIMIT.wait(n=>{$('xs').textContent=`Free video ${n} second mein shuru hoga. Paid plan mein turant.`},()=>cancel)){done('<p>Cancel ho gaya.</p><div class="btns">');return}const r=await encode(RES[q],p=>{$('xp').value=p;$('xs').textContent='Video ban raha hai: '+Math.round(p*100)+'%'});if(!r){done('<p>Cancel ho gaya.</p><div class="btns">');return}LIMIT.done(P.id,total());
    const u=URL.createObjectURL(r.blob);done(`<video controls playsinline src="${u}"></video><p>Taiyar hai: ${(r.blob.size/1e6).toFixed(1)} MB${r.note?'. '+r.note:''}</p><div class="btns"><button class="go" id="dl">Download karo</button><button id="sh" hidden>YouTube / Instagram par share</button>`);self.__last=r.blob;const file=new File([r.blob],fname(r.ext),{type:r.blob.type.split(';')[0]});if(navigator.canShare?.({files:[file]})){$('sh').hidden=false;$('sh').onclick=()=>navigator.share({files:[file],title:P.name}).catch(e=>{if(e.name!=='AbortError')toast('Share nahi hua. Download karke upload karo.')})}
    $('dl').onclick=()=>give(fname(r.ext),r.blob).catch(()=>toast('Download nahi hua. Phir se dabao.'));$('dx').addEventListener('close',()=>URL.revokeObjectURL(u),{once:true})
  }catch(e){console.error(e);done('<p>Video nahi ban paya. Computer par Chrome ya Edge mein 720p try karo.</p><div class="btns">')}}
async function pick(C,list){for(const c of list)try{if((await C.isConfigSupported(c)).supported)return c}catch(e){}return null}
async function encode(k,prog){
  await fontsReady;await loadAudio();for(const s of P.scenes)for(const id of[s.bg==='photo'&&s.bgImg,...s.items.filter(i=>i.type==='image').map(i=>i.asset)])if(id&&A[id]&&!img(id))await imgs[id].decode().catch(()=>{});
  const[W,H]=RATIOS[P.ratio],w=Math.round(W*k/2)*2,h=Math.round(H*k/2)*2,fps=30,dur=total(),N=Math.max(1,Math.round(dur*fps)),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{alpha:false});
  const frame=n=>{let q=Math.min(n/fps,dur-.001),i=0;while(i<P.scenes.length-1&&q>=P.scenes[i].dur){q-=P.scenes[i].dur;i++}g.setTransform(w/W,0,0,h/H,0,0);drawFilm(g,P,i,q,env)};
  const has=allAudio().length>0;let mixd=null;if(has){const o=new OfflineAudioContext(2,Math.ceil(dur*48000),48000),l=o.createDynamicsCompressor();l.threshold.value=-3;l.ratio.value=12;l.connect(o.destination);schedule(o,l,0);mixd=await o.startRendering()}
  const base={width:w,height:h,bitrate:k===1?9e6:5e6,framerate:fps};
  const vc=self.VideoEncoder&&self.Mp4Muxer?await pick(VideoEncoder,[['avc1.640028'],['avc1.4d0028'],['avc1.42e028'],['vp09.00.40.08']].map(([codec])=>({...base,codec,...(codec[0]==='a'?{avc:{format:'avc'}}:{})}))):null;
  if(!vc)return realtime(c,frame,N,fps,mixd,prog);
  const am=mixd&&self.AudioEncoder?await pick(AudioEncoder,['mp4a.40.2','opus'].map(codec=>({codec,sampleRate:48000,numberOfChannels:2,bitrate:160000}))):null;
  const mux=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),fastStart:'in-memory',firstTimestampBehavior:'offset',video:{codec:vc.codec[0]==='a'?'avc':'vp9',width:w,height:h,frameRate:fps},...(am?{audio:{codec:am.codec==='opus'?'opus':'aac',numberOfChannels:2,sampleRate:48000}}:{})});
  let err;const ve=new VideoEncoder({output:(a,b)=>mux.addVideoChunk(a,b),error:e=>err=e});ve.configure(vc);
  if(am){const ae=new AudioEncoder({output:(a,b)=>mux.addAudioChunk(a,b),error:e=>err=e});ae.configure(am);const L=mixd.getChannelData(0),R=mixd.getChannelData(1),n=4800;for(let i=0;i<L.length;i+=n){const m=Math.min(n,L.length-i),d=new Float32Array(m*2);d.set(L.subarray(i,i+m),0);d.set(R.subarray(i,i+m),m);const a=new AudioData({format:'f32-planar',sampleRate:48000,numberOfFrames:m,numberOfChannels:2,timestamp:Math.round(i/48000*1e6),data:d});ae.encode(a);a.close()}await ae.flush();ae.close()}
  for(let n=0;n<N;n++){if(err)throw err;if(cancel){ve.close();return null}frame(n);const f=new VideoFrame(c,{timestamp:Math.round(n*1e6/fps),duration:Math.round(1e6/fps)});ve.encode(f,{keyFrame:n%60===0});f.close();if(n%4===0){prog(n/N);await new Promise(r=>setTimeout(r))}while(ve.encodeQueueSize>8)await new Promise(r=>setTimeout(r,4))}
  await ve.flush();ve.close();if(err)throw err;mux.finalize();prog(1);
  const bad=vc.codec[0]!=='a'||(am&&am.codec==='opus')||(mixd&&!am);return{blob:new Blob([mux.target.buffer],{type:'video/mp4'}),ext:'.mp4',note:bad?'Is browser mein aam MP4 format poora nahi milta. Upload ke liye Windows ke Chrome ya Edge mein banao':''};
}
async function realtime(c,frame,N,fps,mixd,prog){ // older browsers: record while playing
  if(!self.MediaRecorder||!c.captureStream)throw Error('no encoder');const s=c.captureStream(fps),a=AC();await a.resume();let src;if(mixd){const d=a.createMediaStreamDestination();src=a.createBufferSource();src.buffer=mixd;src.connect(d);s.addTrack(d.stream.getAudioTracks()[0])}
  const mt=['video/mp4','video/webm'].find(m=>MediaRecorder.isTypeSupported(m)),r=new MediaRecorder(s,{mimeType:mt,videoBitsPerSecond:8e6}),ch=[];r.ondataavailable=e=>ch.push(e.data);const end=new Promise(y=>r.onstop=y);frame(0);r.start();src?.start();const b=performance.now();
  await new Promise(y=>{const f=()=>{const n=Math.floor((performance.now()-b)/1000*fps);if(cancel||n>=N)return y();frame(n);prog(n/N);requestAnimationFrame(f)};f()});r.stop();await end;s.getTracks().forEach(x=>x.stop());if(cancel)return null;return{blob:new Blob(ch,{type:mt}),ext:mt.includes('mp4')?'.mp4':'.webm',note:''}}

/* ----- install as an app ----- */
let ask;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;$('inst').hidden=false});$('inst').onclick=async()=>{await ask?.prompt();ask=null;$('inst').hidden=true};
if('serviceWorker'in navigator){let used=false;addEventListener('pointerdown',()=>used=true,{once:true,capture:true});navigator.serviceWorker.register('sw.js').catch(()=>{});
  // one early reload on the first visit turns on the faster voice (Chrome, Edge); never after the visitor has started
  navigator.serviceWorker.ready.then(async()=>{if(self.crossOriginIsolated||!self.isSecureContext||!('credentialless'in HTMLIFrameElement.prototype))return;await new Promise(r=>setTimeout(r,300));if(used||!navigator.serviceWorker.controller)return;try{if(sessionStorage.kpR)return;sessionStorage.kpR=1}catch(e){return}location.reload()})}

/* ----- start ----- */
const fontsReady=Promise.race([Promise.all(['600','800'].map(w=>document.fonts.load(w+' 40px "Baloo 2"','Aa हिन्दी'))),new Promise(r=>setTimeout(r,6000))]).catch(()=>{});
fontsReady.then(()=>{if(P){pk='';ui()}});
new ResizeObserver(()=>{if(P){size();draw()}}).observe($('wrap'));
addEventListener('visibilitychange',()=>{if(document.hidden&&P)save()});
(async()=>{let p;try{const id=localStorage.kpLast;if(id)p=await tx('readonly',s=>s.get(id))}catch(e){}if(p)load(p.P,p.A);else load(TEMPLATES.story[2]())})();
self.KP={load(p,a){save();load(p,a);store()},async make(k,prog){cancel=false;const r=await encode(k,prog);if(r)LIMIT.done(P.id,total());return r},id:()=>P.id,sec:()=>total(),stop(){cancel=true},give,fname,toast,toURL,halt:stop};
self.__kp={encode,get P(){return P},goto(i,x){si=i;t=x;sel=null;ui()}};
}

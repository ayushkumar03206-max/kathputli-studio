// Free use and the paid plan. Change the numbers and the contact here only.
// Counts live in the visitor's own browser. Paid codes are signed for one device, so they can't be made up,
// but a lock that can't be worked around at all needs login and a server.
'use strict';
const PLAN={perDay:2,maxSec:60,free:10,price:499,days:31,paidSec:180,freeWait:30,wa:'NjEyMzE5MjkxODE5'}; // freeWait: seconds a free video waits before it starts; wa: contact, stored so that it isn't shown as text
const PUB={"kty": "EC", "crv": "P-256", "x": "KKq7wODbSib8_60F1FY7xC5KwOgCyuq_GI_Pj_TPQVY", "y": "dN-CLRix-T68PJXfH9raPWJkeB-yTeUA2jBJkL-33dw"};
const LIMIT={
 paid:null, // last valid day, 'YYYY-MM-DD'
 get(k){try{return localStorage[k]||''}catch(e){return''}},set(k,v){try{localStorage[k]=v}catch(e){}},
 now(){const d=new Date;return[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')},
 device(){let d=this.get('kpDev');if(!d){const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';d=[...crypto.getRandomValues(new Uint8Array(8))].map(x=>a[x%32]).join('');d=d.slice(0,4)+'-'+d.slice(4);this.set('kpDev',d)}return d},
 read(){let d={};try{d=JSON.parse(this.get('kpUse')||'{}')}catch(e){}const same=d.day===this.now();return{n:+d.n||0,day:this.now(),today:same&&Array.isArray(d.today)?d.today:[],sec:same&&d.sec&&typeof d.sec==='object'?d.sec:{}}},
 async check(code){const m=String(code).replace(/\s+/g,'').match(/^KP1\.(\d{4}-\d\d-\d\d)\.([\w-]{86})$/);if(!m)return'bad';
  try{const k=await crypto.subtle.importKey('jwk',PUB,{name:'ECDSA',namedCurve:'P-256'},false,['verify']),s=Uint8Array.from(atob(m[2].replace(/-/g,'+').replace(/_/g,'/')+'=='),c=>c.charCodeAt(0));
   if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},k,s,new TextEncoder().encode(this.device()+'|'+m[1])))return'bad'}catch(e){return'bad'}
  if(m[1]<this.now())return'old';this.paid=m[1];this.set('kpCode',m[0]);return'ok'},
 active(){return!!this.paid&&this.paid>=this.now()},
 used(id){const s=this.read().sec;return Object.entries(s).reduce((a,[k,v])=>a+(k===id?0:+v||0),0)},
 // the same project made again on the same day (after an edit) is not counted twice
 stop(id,sec){const u=this.read();
  if(this.active()){const left=PLAN.paidSec-this.used(id);if(left<1||sec>left+.05)return left<1?['Aaj ke 3 minute poore ho gaye','Kal phir 3 minute ke video bana sakte ho.','day']:['Aaj ke liye video lamba hai',`Video ${Math.round(sec)} second ka hai, aaj ${Math.floor(left)} second bache hain. Script ya scene chhote karo.`,'long'];return null}
  const again=u.today.includes(id),left=PLAN.free-u.n;
  if(sec>PLAN.maxSec+.05)return['Video 1 minute se lamba hai',`Abhi ${Math.round(sec)} second ka hai. Free mein ${PLAN.maxSec} second tak ka video banta hai. Script ya scene chhote karo.`,'long'];
  if(again)return null;
  if(left<1)return[`Aapke ${PLAN.free} free video poore ho gaye`,`Aage ke liye ₹${PLAN.price} ka plan lo: ${PLAN.days} din, roz 3 minute ke video.`,'paid'];
  if(u.today.length>=PLAN.perDay)return[`Aaj ke ${PLAN.perDay} free video ban gaye`,`Kal phir bana sakte ho. Free video bache hain: ${left}. Aaj hi aur chahiye to ₹${PLAN.price} ka plan lo.`,'day'];
  return null},
 done(id,sec){const u=this.read();if(!u.today.includes(id)){u.today.push(id);if(!this.active())u.n++}u.sec[id]=Math.max(+u.sec[id]||0,sec);this.set('kpUse',JSON.stringify(u))},
 // free videos wait, paid ones start at once; the visitor is told why. false = cancelled
 async wait(show,gone){const end=Date.now()+PLAN.freeWait*1000;while(!this.active()){const s=Math.ceil((end-Date.now())/1000);if(s<=0)break;if(gone())return false;show(s);await new Promise(r=>setTimeout(r,250))}return!gone()},
 text(){if(this.active())return`Paid plan chalu, ${this.nice()} tak. Aaj ${Math.max(0,Math.floor(PLAN.paidSec-this.used('')))} second bache hain.`;
  const u=this.read(),t=Math.max(0,PLAN.free-u.n);return`Aaj free bache: ${Math.min(t,Math.max(0,PLAN.perDay-u.today.length))}. Kul free bache: ${t} / ${PLAN.free}. Har video ${PLAN.maxSec} second tak.`},
 nice(){const[y,m,d]=this.paid.split('-');return`${d}/${m}/${y}`},
 open(){const D=document.getElementById('pl'),id=this.device(),msg=`Namaste, mujhe Kathputli Studio ka Rs ${PLAN.price} wala plan chahiye (${PLAN.days} din). Mera Device ID: ${id}`;
  D.innerHTML=this.active()?`<h2 id="plh">Paid plan chalu hai</h2><p>${this.text()}</p><p class="soft">Device ID: ${id}</p><div class="btns"><button id="pl-x">Theek hai</button></div>`:
  `<h2 id="plh">₹${PLAN.price} mein ${PLAN.days} din</h2><p>Roz kul 3 minute (${PLAN.paidSec} second) ke video. Ek banao ya das, ginti ki koi limit nahi.</p><p>Aapka Device ID: <b style="font-size:22px">${id}</b></p>${PLAN.wa?`<p><button class="wa" id="pl-w">₹${PLAN.price} pay karo (WhatsApp)</button></p><p class="soft">WhatsApp khulega, message bhej do. Payment ke baad aapko code milega.</p><p class="soft">Paid mein video turant shuru hota hai. Free mein ${PLAN.freeWait} second rukna padta hai.</p>`:'<p class="soft">Paid plan jaldi shuru hoga.</p>'}<hr><label for="pl-c"><b>Code mil gaya? Yahan paste karo</b></label><textarea id="pl-c" rows="3" style="margin-top:6px"></textarea><p id="pl-m" role="status"></p><p class="soft">Code sirf isi phone ya computer ke isi browser mein chalega. Browser ka data saaf mat karna.</p><div class="btns"><button class="go" id="pl-g">Plan chalu karo</button><button id="pl-x">Band karo</button></div>`;
  if(!D.open)D.showModal();document.getElementById('pl-x').onclick=()=>D.close();const w=document.getElementById('pl-w');if(w)w.onclick=()=>{const u='https://wa.me/'+[...atob(PLAN.wa)].reverse().join('')+'?text='+encodeURIComponent(msg);window.open(u,'_blank','noopener')};const g=document.getElementById('pl-g');if(g)g.onclick=async()=>{const r=await this.check(document.getElementById('pl-c').value);if(r==='ok'){this.btn();this.open()}else document.getElementById('pl-m').textContent=r==='old'?'Is code ki tareekh khatam ho gayi hai.':'Yeh code sahi nahi hai, ya kisi aur device ka hai.'}},
 btn(){const b=document.getElementById('plan');b.textContent=this.active()?'Plan chalu':`Plan ₹${PLAN.price}`}
};
document.getElementById('plan').onclick=()=>LIMIT.open();LIMIT.btn();
LIMIT.ready=(async()=>{const c=LIMIT.get('kpCode');if(c)await LIMIT.check(c);LIMIT.btn()})();

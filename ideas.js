// "Khud banao": the visitor types one topic; ideas and lines are offered as choices.
// Ideas: what people search on YouTube (Google suggest). Facts: Hindi Wikipedia (CC BY-SA). Both have fallbacks.
'use strict';
const IDEAS={
 dev:s=>/[\u0900-\u097F]/.test(s),
 timed:(p,ms)=>Promise.race([p,new Promise((_,n)=>setTimeout(()=>n(Error('time')),ms))]),
 async hindi(s){s=s.trim();if(!/[A-Za-z]/.test(s))return s; // Roman to Devanagari, so that the voice says it properly
  try{const j=await this.timed(fetch('https://inputtools.google.com/request?itc=hi-t-i0-und&num=1&cp=0&cs=1&ie=utf-8&oe=utf-8&text='+encodeURIComponent(s)).then(r=>r.json()),5000);if(j[0]==='SUCCESS'){const o=j[1].map(x=>x[1][0]||x[0]).join(' ');if(this.dev(o))return o}}catch(e){}
  return speakable(s)},
 suggest(q){return this.timed(new Promise((y,n)=>{const f='kp'+uid(),s=document.createElement('script');self[f]=d=>{delete self[f];s.remove();y((d[1]||[]).map(x=>String(x[0])))};s.onerror=()=>{delete self[f];n(Error('net'))};s.src='https://suggestqueries.google.com/complete/search?client=youtube&ds=yt&hl=hi&gl=in&q='+encodeURIComponent(q)+'&callback='+f;document.head.append(s)}),6000).catch(()=>[])},
 base:t=>[`${t}: शुरुआत कैसे करें`,`${t}: 3 काम की बातें`,`${t} में ये गलतियाँ मत करना`,`${t} क्या है?`,`${t}: आसान तरीका`],
 async list(topic){const t=await this.hindi(topic),raw=[...await this.suggest(t),...await this.suggest(topic)],bad=/song|gana|गाना|गाने|movie|मूवी|फिल्म|status|स्टेटस|video download|sexy|sex|चित्र|chitra|cartoon|कार्टून|#/i,seen=new Set,out=[];
  const key=s=>s.replace(/[^\p{L}\p{M}\p{N}]/gu,'').replace(/एं|ये|ए|ें|े$/g,'');
  for(const h of await Promise.all([...new Set(raw)].filter(x=>!bad.test(x)&&x.length<55&&x.trim().split(' ').length>1).slice(0,14).map(x=>this.hindi(x)))){if(out.length>=5)break;const k=key(h);if(seen.has(k)||k===key(t))continue;seen.add(k);out.push(h)}
  const yt=out.length;for(const b of this.base(t))if(out.length<5&&!seen.has(key(b)))out.push(b);
  return{topic:t,ideas:out.slice(0,5),yt}},
 async facts(topic){try{const j=await this.timed(fetch('https://hi.wikipedia.org/w/api.php?origin=*&format=json&action=query&generator=search&gsrlimit=3&prop=extracts&exlimit=3&explaintext=1&exintro=1&gsrsearch='+encodeURIComponent(topic)).then(r=>r.json()),6000);
   const w=topic.split(/\s+/).filter(x=>x.length>2),pg=Object.values(j.query?.pages||{}).sort((a,b)=>a.index-b.index).find(p=>{const t=p.title.replace(/\s*\(.*\)/,'');return topic===t||w.includes(t)||(t.split(' ').length>1&&topic.includes(t))});if(!pg)return[];
   return pg.extract.replace(/\([^)]*\)|\[[^\]]*\]/g,'').replace(/\s+/g,' ').split(/(?<=[।?!])\s*/).map(s=>s.trim()).filter(s=>s.length>28&&s.length<170&&/[।?!]$/.test(s)&&!/[A-Za-z]{3}|[:=]/.test(s)).slice(0,3).map((s,i)=>({big:pg.title.replace(/\s*\(.*\)/,'')+': '+['क्या है','जानो','रोचक बात'][i],say:s,icon:'book',wiki:true}))}catch(e){return[]}},
 async points(idea,topic){const f=await this.facts(topic),how=/कैसे|तरीका|उपाय|शुरू|करें|करे|लगाए|बनाए|बनाना|टिप्स|सीखे/.test(idea),bad=/गलत|नुकसान|मत |नहीं|न हो/.test(idea),q=(big,say,icon)=>({big,say,icon});
  const H=[q('पहले सही तरीका समझो','शुरू करने से पहले किसी जानकार से सही तरीका समझ लो।','book'),q('सामान तैयार रखो','ज़रूरी चीज़ें पहले से तैयार रखो, ताकि काम बीच में न रुके।','check'),q('छोटे से शुरू करो','पहली बार में छोटे से शुरू करो, फिर धीरे धीरे बढ़ाओ।','arrow'),q('रोज़ थोड़ा ध्यान दो','रोज़ थोड़ा समय दो, एक दिन में सब नहीं होता।','clock')];
  const B=[q('जल्दबाज़ी मत करो','सबसे बड़ी गलती है जल्दबाज़ी। हर काम को पूरा समय दो।','cross'),q('सुनी बात पर भरोसा नहीं','हर सुनी हुई बात पर भरोसा मत करो, पहले खुद जाँचो।','question'),q('बीच में मत छोड़ो','एक बार बिगड़ जाए तो छोड़ो मत, वजह ढूँढो और फिर से करो।','fire')];
  const G=[q('सही जगह से सीखो','इसके बारे में हमेशा भरोसेमंद जगह से ही जानकारी लो।','book'),q('अपनी ज़रूरत देखो','दूसरों को देखकर नहीं, अपनी ज़रूरत के हिसाब से फ़ैसला करो।','bulb')];
  const l=bad?[...B,...H.slice(0,2),...f]:how?[...H,...B.slice(0,1),...f]:[...f,...G,...H.slice(2),B[0]];return l.slice(0,7).map((x,i)=>({...x,on:i<3}))}
};

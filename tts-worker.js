// Hindi/English voice made on the user's own device. Nothing typed here is sent anywhere.
// Voices: Kokoro-82M (Apache-2.0). Runtime: onnxruntime-web (MIT). Pronunciation: eSpeak NG (GPL-3.0), loaded from a CDN.
import * as ort from 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/ort.wasm.min.mjs';
import ESpeak from 'https://cdn.jsdelivr.net/npm/espeak-ng@1.0.2/dist/espeak-ng.js';
const ESW='https://cdn.jsdelivr.net/npm/espeak-ng@1.0.2/dist/espeak-ng.wasm';
const MODEL='https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/onnx/model_quantized.onnx';
const VOICE='https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/voices/';
const V={";":1,":":2,",":3,".":4,"!":5,"?":6,"—":9,"…":10,"\"":11,"(":12,")":13,"“":14,"”":15," ":16,"̃":17,"ʣ":18,"ʥ":19,"ʦ":20,"ʨ":21,"ᵝ":22,"ꭧ":23,"A":24,"I":25,"O":31,"Q":33,"S":35,"T":36,"W":39,"Y":41,"ᵊ":42,"a":43,"b":44,"c":45,"d":46,"e":47,"f":48,"h":50,"i":51,"j":52,"k":53,"l":54,"m":55,"n":56,"o":57,"p":58,"q":59,"r":60,"s":61,"t":62,"u":63,"v":64,"w":65,"x":66,"y":67,"z":68,"ɑ":69,"ɐ":70,"ɒ":71,"æ":72,"β":75,"ɔ":76,"ɕ":77,"ç":78,"ɖ":80,"ð":81,"ʤ":82,"ə":83,"ɚ":85,"ɛ":86,"ɜ":87,"ɟ":90,"ɡ":92,"ɥ":99,"ɨ":101,"ɪ":102,"ʝ":103,"ɯ":110,"ɰ":111,"ŋ":112,"ɳ":113,"ɲ":114,"ɴ":115,"ø":116,"ɸ":118,"θ":119,"œ":120,"ɹ":123,"ɾ":125,"ɻ":126,"ʁ":128,"ɽ":129,"ʂ":130,"ʃ":131,"ʈ":132,"ʧ":133,"ʊ":135,"ʋ":136,"ʌ":138,"ɣ":139,"ɤ":140,"χ":142,"ʎ":143,"ʒ":147,"ʔ":148,"ˈ":156,"ˌ":157,"ː":158,"ʰ":162,"ʲ":164,"↓":169,"→":171,"↗":172,"↘":173,"ᵻ":177};
const store=async()=>{try{return await caches.open('kathputli-voice')}catch(e){return null}};
async function file(url,prog){
  const c=await store(),hit=await c?.match(url);if(hit)return hit.arrayBuffer();
  const r=await fetch(url);if(!r.ok)throw Error('download '+r.status);
  const total=+r.headers.get('content-length')||0,rd=r.body.getReader(),parts=[];let n=0;
  for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;prog?.(n,total)}
  const b=new Blob(parts);try{await c?.put(url,new Response(b))}catch(e){}return b.arrayBuffer();
}
const ses={},voices={};
function load(k){return ses[k]||(ses[k]=(async()=>{
  ort.env.wasm.wasmPaths='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
  ort.env.wasm.numThreads=self.crossOriginIsolated?Math.min(4,navigator.hardwareConcurrency||2):1;
  const b=await file(MODEL,(n,t)=>postMessage({prog:n,total:t||92.4e6}));postMessage({ready:1});
  return ort.InferenceSession.create(b,{executionProviders:['wasm']});
})().catch(e=>{ses[k]=null;throw e}))}
const voice=async v=>voices[v]||(voices[v]=new Float32Array(await file(VOICE+v+'.bin')));
let esw;
async function phonemize(t){ // one short run of the eSpeak NG command line per phrase
  esw=esw||await file(ESW);const e=await ESpeak({wasmBinary:esw,print(){},printErr(){},arguments:['--phonout','g','-q','-b','1','--ipa=3','-v','hi',t]});return e.FS.readFile('g',{encoding:'utf8'}).trim().split('\n')}
async function phon(text){ // text -> sounds the voice knows; punctuation kept for pauses
  let out='';for(const part of text.replace(/[।|]/g,'.').replace(/[–—]/g,',').split(/([.,!?;:…]+\s*)/)){
    if(!part)continue;if(/^[.,!?;:…]/.test(part)){out=out.trimEnd()+part[0]+' ';continue}if(!part.trim())continue;
    out+=(await phonemize(part.trim())).join(' ')+' '}
  out=out.replace(/\u200d/g,'').replace(/r\./g,'ɽ').replace(/\([a-z-]+\)/g,'').replace(/\s+/g,' ').trim();
  return out.replace(/d[\u0361\u200d^]?ʒ/g,'ʤ').replace(/t[\u0361\u200d^]?ʃ/g,'ʧ').replace(/[\^\u0361\u200d_-]/g,'').replace(/\s+/g,' ').trim();
}
const trim=a=>{let i=0,j=a.length;while(i<j&&Math.abs(a[i])<.01)i++;while(j>i&&Math.abs(a[j-1])<.01)j--;return a.slice(Math.max(0,i-1200),Math.min(a.length,j+2400))};
async function say(text,v,speed){
  const s=await load('kokoro'),st=await voice(v),p=await phon(text),ids=[...p].map(ch=>V[ch]).filter(x=>x!==undefined).slice(0,508);
  if(!ids.length)return{pcm:new Float32Array(2400),p};
  const n=s.inputNames,o=await s.run({[n[0]]:new ort.Tensor('int64',BigInt64Array.from([0,...ids,0].map(BigInt)),[1,ids.length+2]),[n[1]]:new ort.Tensor('float32',st.slice(ids.length*256,ids.length*256+256),[1,256]),[n[2]]:new ort.Tensor('float32',Float32Array.of(speed),[1])});
    return{pcm:trim(o[s.outputNames[0]].data),p,rate:24000};
}
let q=Promise.resolve();
onmessage=e=>{const{id,text,voice,speed}=e.data;q=q.then(async()=>{try{const r=await say(text,voice,speed||1);postMessage({id,pcm:r.pcm,p:r.p,rate:r.rate},[r.pcm.buffer])}catch(x){postMessage({id,error:String(x?.message||x)})}})};

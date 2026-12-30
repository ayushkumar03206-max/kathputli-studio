// Drawing engine: characters, scenes, text, icons. Pure functions of (project, scene, time).
'use strict';
const FONT = '"Baloo 2","Noto Sans Devanagari","Nirmala UI",sans-serif';
const RATIOS = {'9:16':[1080,1920],'16:9':[1920,1080],'1:1':[1080,1080]};
const INK = '#2a1020', TAU = Math.PI*2;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), mix=(a,b,p)=>a+(b-a)*p;
const easeOut=p=>1-(1-p)**3, easeIO=p=>p<.5?2*p*p:1-((-2*p+2)**2)/2;
const back=p=>1+2.7*((p-1)**3)+1.7*((p-1)**2);
const sin=Math.sin, cos=Math.cos;
function shade(hex,k){ // k<0 darker, k>0 lighter
  const n=parseInt(String(hex).slice(1),16)||0, f=v=>Math.round(k<0?v*(1+k):v+(255-v)*k);
  return `rgb(${f(n>>16&255)},${f(n>>8&255)},${f(n&255)})`;
}
function rr(c,x,y,w,h,r,col){c.beginPath();c.roundRect(x,y,w,h,r);if(col){c.fillStyle=col;c.fill()}}
function el(c,x,y,rx,ry,col,rot=0){c.beginPath();c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),rot,0,TAU);c.fillStyle=col;c.fill()}
function poly(c,pts,col){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle=col;c.fill()}
function line(c,pts,w,col){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.lineWidth=w;c.strokeStyle=col;c.lineCap=c.lineJoin='round';c.stroke()}

/* ---------- characters ---------- */
const CAST = {
  aarohi:{name:'Aarohi',look:{hair:'long',hairC:'#2b1a17',skin:'#d99a6c',top:'kurti',topC:'#e91e63',botC:'#ffc400',extra:'bindi',size:'bada'}},
  kabir:{name:'Kabir',look:{hair:'short',hairC:'#1f1614',skin:'#c98a5b',top:'tshirt',topC:'#00897b',botC:'#34495e',extra:'none',size:'bada'}},
  meera:{name:'Meera Ma\'am',look:{hair:'bun',hairC:'#241512',skin:'#e3ab80',top:'saree',topC:'#5e35b1',botC:'#ffb300',extra:'glasses',size:'bada'}},
  raghav:{name:'Raghav',look:{hair:'side',hairC:'#17110f',skin:'#b9774a',top:'suit',topC:'#37474f',botC:'#263238',extra:'none',size:'bada'}},
  dadaji:{name:'Dadaji',look:{hair:'bald',hairC:'#eceff1',skin:'#d79c70',top:'kurta',topC:'#fff3e0',botC:'#f5f5f5',extra:'moochh',size:'bada'}},
  harpreet:{name:'Harpreet',look:{hair:'turban',hairC:'#ff7043',skin:'#cf9363',top:'shirt',topC:'#64b5f6',botC:'#4e342e',extra:'beard',size:'bada'}},
  chhotu:{name:'Chhotu',look:{hair:'curly',hairC:'#2a1a12',skin:'#a9693f',top:'hoodie',topC:'#ff9800',botC:'#1565c0',extra:'none',size:'chhota'}},
  bolt:{name:'Bolt Robot',look:{hair:'robot',hairC:'#ff4081',skin:'#b0bec5',top:'robot',topC:'#4dd0e1',botC:'#78909c',extra:'none',size:'bada'}}
};
const HAIRS={short:'Chhote baal',side:'Side parting',curly:'Ghunghrale',long:'Lambe baal',pony:'Ponytail',bun:'Jooda',bald:'Ganja',turban:'Pagdi',cap:'Cap',robot:'Robot'};
const TOPS={tshirt:'T-shirt',shirt:'Shirt',hoodie:'Hoodie',suit:'Suit',kurta:'Kurta',kurti:'Kurti',saree:'Saree',robot:'Robot body'};
const EXTRAS={none:'Kuch nahi',glasses:'Chashma',moochh:'Moochh',beard:'Daadhi',bindi:'Bindi'};
const ACTIONS={idle:'Khada',walk:'Chalna',talk:'Bolna',wave:'Haath hilana',point:'Ishara',jump:'Koodna',happy:'Khush',sad:'Dukhi',think:'Sochna',clap:'Taali',dance:'Dance',angry:'Gussa'};

function pose(a,t){
  const p={y:sin(t*2.4)*1.5,rot:0,head:sin(t*1.3)*.02,l1:-.17,l2:-.1,r1:.17,r2:.24,hl1:-.05,hl2:-.05,hr1:.05,hr2:.05,smile:.6,brow:0,joy:0,mouth:0};
  const s=(f,k=1)=>sin(t*f)*k, o=x=>Object.assign(p,x);
  if(a==='walk'){const q=t*7.5,A=sin(q)*.52,B=-A;o({y:-Math.abs(cos(q))*9,rot:.03,hl1:A,hl2:A-clamp(cos(q))*.75,hr1:B,hr2:B-clamp(-cos(q))*.75,l1:B*.9,l2:B*.9+.35,r1:A*.9,r2:A*.9+.35})}
  if(a==='talk')o({r1:.42+s(2.1,.12),r2:1.75+s(3.3,.4),l1:-.3+s(1.7,.08),l2:-.75+s(2.6,.3),head:s(2.9,.05),mouth:Math.abs(sin(t*9)*.6+sin(t*14.3)*.4)*.75});
  if(a==='wave')o({r1:2.35,r2:2.95+s(11,.42),smile:1,head:.05});
  if(a==='point')o({r1:1.42+s(3,.03),r2:1.5+s(3,.03),head:.04,smile:.7});
  if(a==='jump'){const q=(t%.95)/.95,u=clamp((q-.15)/.7),h=sin(Math.PI*u);o({y:-150*h+(h<.02?10:0),l1:-1.2-h*1.3,l2:-1.4-h*1.4,r1:1.2+h*1.3,r2:1.4+h*1.4,hl1:-.1-h*.25,hl2:-.1+h*.5,hr1:.1+h*.25,hr2:.1-h*.4,smile:1,joy:h>.2?1:0,mouth:h*.5})}
  if(a==='happy')o({y:-Math.abs(sin(t*6))*16,l1:-2.35+s(8,.12),l2:-2.75+s(8,.2),r1:2.35-s(8,.12),r2:2.75-s(8,.2),smile:1,joy:1,mouth:.45});
  if(a==='sad')o({y:3,rot:.02,head:.2+s(1.2,.03),l1:-.05,l2:.05,r1:.05,r2:.05,smile:-1,brow:1});
  if(a==='think')o({r1:.62,r2:-2.75+s(2,.05),l1:-.35,l2:.95,head:-.09+s(1,.03),smile:.1,brow:-.35});
  if(a==='clap'){const q=Math.abs(sin(t*9))*.42;o({r1:.5,r2:-1.85+q,l1:-.5,l2:1.85-q,smile:1,joy:1})}
  if(a==='dance')o({y:-Math.abs(sin(t*6))*12,rot:s(3,.09),head:-s(3,.13),l1:-1.6+s(6,.7),l2:-2.2+s(6,.8),r1:1.6+s(6,.7),r2:2.2+s(6,.8),hl1:-.12+s(6,.2),hl2:-.1,hr1:.12+s(6,.2),hr2:.1,smile:1,joy:1});
  if(a==='angry')o({l1:-.75,l2:.75,r1:.75,r2:-.75,head:s(9,.025),smile:-.7,brow:-1});
  return p;
}
function charPose(it,lt){ // lt = time since item start; blends between action marks
  const acts=(it.acts&&it.acts.length?it.acts:[{t:0,a:'idle'}]).slice().sort((x,y)=>x.t-y.t);
  let i=0;while(i<acts.length-1&&acts[i+1].t<=lt+1e-6)i++;
  const mv=motion(it,lt), name=k=>acts[k].a==='idle'&&mv.v?'walk':acts[k].a;
  const P=pose(name(i),lt);
  if(i>0){const p=clamp((lt-acts[i].t)/.22);if(p<1){const Q=pose(name(i-1),lt),e=easeIO(p);for(const k in P)P[k]=mix(Q[k],P[k],e)}}
  P.dir=mv.v?Math.sign(mv.v):(it.flip?-1:1);
  return P;
}
function limb(c,x,y,a1,l1,a2,l2,w,colA,colB){
  const ex=x+sin(a1)*l1,ey=y+cos(a1)*l1,hx=ex+sin(a2)*l2,hy=ey+cos(a2)*l2;
  line(c,[[ex,ey],[hx,hy]],w*.86,colB);line(c,[[x,y],[ex,ey]],w,colA);return[hx,hy];
}
function drawChar(c,look,P,t,amp){
  const k=look,robot=k.top==='robot',kid=k.size==='chhota',dark=shade(k.topC,-.16);
  const longS=k.top!=='tshirt'&&k.top!=='saree'&&k.top!=='kurti',skirt=k.top==='saree';
  c.save();if(P.dir<0)c.scale(-1,1);if(kid)c.scale(.76,.76);
  el(c,0,4,74*(1+P.y/420),11,'rgba(42,16,32,.2)');
  c.translate(0,P.y);c.rotate(P.rot);
  const hx=0,hy=-306;
  const inHead=f=>{c.save();c.translate(hx,hy);c.rotate(P.head);if(kid)c.scale(1.2,1.2);f();c.restore()};
  if(!robot)inHead(()=>hairBack(c,k));
  // legs
  const shoe=robot?'#455a64':k.top==='kurta'||k.top==='kurti'||skirt?'#6d4c41':'#2f2430';
  for(const[s,a,b]of[[-1,P.hl1,P.hl2],[1,P.hr1,P.hr2]]){
    const[fx,fy]=limb(c,s*19,-150,a,72,b,70,robot?20:32,s<0?shade(k.botC,-.1):k.botC,s<0?shade(k.botC,-.1):k.botC);
    c.save();c.translate(fx,fy);c.rotate(clamp(-b,-.6,.9)*.7);c.beginPath();c.moveTo(-14,-8);c.lineTo(12,-8);c.quadraticCurveTo(33,-4,31,9);c.lineTo(-15,9);c.closePath();c.fillStyle=shoe;c.fill();c.restore();
  }
  // torso
  c.fillStyle=k.topC;
  if(robot){rr(c,-46,-300,92,150,22,k.topC);rr(c,-30,-276,60,54,10,'#263238');line(c,[[-22,-248],[-10,-248],[-4,-262],[6,-234],[12,-248],[22,-248]],4,'#76ff03');el(c,-18,-196,7,7,'#ff5252');el(c,2,-196,7,7,'#ffc400');el(c,22,-196,7,7,'#76ff03')}
  else{
    const bot=k.top==='kurta'?-88:k.top==='kurti'?-84:skirt?-14:-138, bw=k.top==='kurti'?62:k.top==='kurta'?48:skirt?56:40;
    c.beginPath();c.moveTo(-26,-306);c.quadraticCurveTo(-46,-302,-46,-276);c.lineTo(-37,-200);c.lineTo(-bw,bot);c.quadraticCurveTo(0,bot+10,bw,bot);c.lineTo(37,-200);c.lineTo(46,-276);c.quadraticCurveTo(46,-302,26,-306);c.closePath();c.fill();
    c.save();c.clip();
    c.fillStyle='rgba(42,16,32,.09)';c.fillRect(-70,-310,42,310);
    if(k.top==='tshirt'){el(c,0,-306,22,12,shade(k.skin,-.1));rr(c,-46,-236,92,16,0,shade(k.topC,.75))}
    if(k.top==='shirt'){poly(c,[[-20,-310],[20,-310],[0,-282]],shade(k.skin,-.1));poly(c,[[-24,-310],[-2,-282],[-20,-272],[-32,-300]],shade(k.topC,.45));poly(c,[[24,-310],[2,-282],[20,-272],[32,-300]],shade(k.topC,.45));for(let y=-262;y<-140;y+=26)el(c,0,y,3,3,dark);line(c,[[-42,-146],[42,-146]],10,'#3e2723')}
    if(k.top==='suit'){poly(c,[[-22,-312],[22,-312],[0,-205]],'#fff');poly(c,[[-7,-300],[7,-300],[9,-228],[0,-214],[-9,-228]],'#d81b60');line(c,[[-24,-310],[0,-205]],7,dark);line(c,[[24,-310],[0,-205]],7,dark);el(c,0,-186,4,4,'#fff')}
    if(k.top==='hoodie'){rr(c,-26,-196,52,36,12,dark);el(c,0,-304,34,16,dark);line(c,[[-10,-290],[-11,-258]],4,'#fff');line(c,[[10,-290],[11,-258]],4,'#fff')}
    if(k.top==='kurta'){poly(c,[[-12,-310],[12,-310],[0,-290]],shade(k.skin,-.1));line(c,[[0,-292],[0,-226]],3,dark);for(let y=-280;y<-226;y+=18)el(c,0,y,3.4,3.4,'#c9992e')}
    if(k.top==='kurti'){el(c,0,-306,20,17,shade(k.skin,-.08));for(let x=-60;x<70;x+=20)el(c,x,-92,6,6,k.botC);line(c,[[-70,-104],[70,-104]],4,k.botC)}
    if(skirt){c.fillStyle=k.botC;c.fillRect(-60,-32,120,10);poly(c,[[14,-312],[46,-300],[-22,-150],[-48,-150]],shade(k.topC,.28));line(c,[[46,-300],[-24,-150]],6,k.botC);for(let x=-26;x<50;x+=15)line(c,[[x*.5,-150],[x,-20]],2,dark)}
    c.restore();
  }
  const arm=(s,a,b)=>{const up=robot?'#90a4ae':s<0?dark:k.topC,lo=robot?'#90a4ae':longS?up:k.skin;const[x,y]=limb(c,s*40,-284,a,62,b,58,robot?16:25,up,lo);
    if(robot){el(c,x,y,13,13,'#607d8b');c.lineWidth=6;c.strokeStyle='#607d8b';c.beginPath();c.arc(x+sin(b)*14,y+cos(b)*14,10,-b+2.2+Math.PI/2,-b-2.2+Math.PI/2+TAU);c.stroke()}
    else{el(c,x+sin(b)*5,y+cos(b)*5,14,15,k.skin,-b);el(c,x+cos(b)*10,y-sin(b)*10,5,8,k.skin,-b)}};
  arm(-1,P.l1,P.l2);
  inHead(()=>drawHead(c,k,P,t,amp,robot));
  arm(1,P.r1,P.r2);
  c.restore();
}
function hairBack(c,k){
  c.fillStyle=k.hairC;const d=shade(k.hairC,-.15);
  if(k.hair==='long'){c.beginPath();c.moveTo(-56,-70);c.bezierCurveTo(-76,-10,-72,40,-60,66);c.quadraticCurveTo(0,84,56,66);c.bezierCurveTo(70,40,72,-10,56,-70);c.closePath();c.fillStyle=d;c.fill()}
  if(k.hair==='pony'){c.beginPath();c.moveTo(-40,-100);c.bezierCurveTo(-110,-100,-104,-10,-84,30);c.bezierCurveTo(-70,0,-60,-40,-40,-60);c.closePath();c.fill()}
  if(k.hair==='bun')el(c,-34,-116,29,27,d);
}
function drawHead(c,k,P,t,amp,robot){
  const m=clamp(amp!=null?amp:P.mouth), blink=(t%3.4)<.12;
  if(robot){
    rr(c,-13,-12,26,18,4,'#78909c');line(c,[[0,-112],[0,-134]],6,'#78909c');el(c,0,-138,10,10,k.hairC);
    rr(c,-68,-74,14,34,6,'#78909c');rr(c,54,-74,14,34,6,'#78909c');rr(c,-56,-114,112,106,26,k.skin);rr(c,-44,-96,88,66,18,'#1c2a33');
    c.lineWidth=7;c.lineCap='round';
    for(const s of[-1,1]){const x=4+s*20;if(P.joy>.5||blink){c.strokeStyle='#4df3ff';c.beginPath();if(blink){c.moveTo(x-9,-68);c.lineTo(x+9,-68)}else c.arc(x,-62,10,Math.PI,TAU);c.stroke()}else rr(c,x-8,-79,16,P.brow>.4?14:22,7,'#4df3ff');if(P.brow<-.6)line(c,[[x-12,-84+s*5],[x+12,-84-s*5]],6,'#1c2a33')}
    if(m>.08)rr(c,4-16,-46-m*3,32,5+m*13,5,'#4df3ff');else{c.strokeStyle='#4df3ff';c.lineWidth=5;c.beginPath();c.moveTo(-10,-42);c.quadraticCurveTo(4,-42+P.smile*10,18,-42);c.stroke()}
    return;
  }
  const sk=k.skin,sd=shade(sk,-.13);
  rr(c,-14,-16,28,28,10,sd);
  el(c,-52,-56,11,14,sd);el(c,52,-56,11,14,sk);
  c.beginPath();c.moveTo(-54,-70);c.bezierCurveTo(-56,-128,56,-128,54,-70);c.bezierCurveTo(56,-22,28,-2,0,-2);c.bezierCurveTo(-28,-2,-56,-22,-54,-70);c.fillStyle=sk;c.fill();
  const fx=7;
  if(k.extra==='beard'){c.beginPath();c.moveTo(-54,-62);c.bezierCurveTo(-56,0,-24,16,2,16);c.bezierCurveTo(28,16,56,0,54,-62);c.quadraticCurveTo(46,-36,28,-38);c.quadraticCurveTo(fx,-46,-16,-38);c.quadraticCurveTo(-42,-36,-54,-62);c.fillStyle='#2b1a14';c.fill()}
  el(c,fx-32,-36,9,6,'rgba(233,60,90,.22)');el(c,fx+32,-36,9,6,'rgba(233,60,90,.22)');
  for(const s of[-1,1]){const x=fx+s*20,y=-60;
    if(P.joy>.5||blink){c.beginPath();c.lineWidth=5;c.strokeStyle=INK;c.lineCap='round';if(blink&&P.joy<=.5){c.moveTo(x-9,y+2);c.lineTo(x+9,y+2)}else c.arc(x,y+4,9.5,Math.PI*1.08,Math.PI*1.92);c.stroke()}
    else{el(c,x,y,11.5,14,'#fff');el(c,x+2.5,y+(P.brow>.4?4:1),6.6,8.4,INK);el(c,x+5,y-2,2.4,2.6,'#fff')}
    line(c,[[x-11,y-22-s*P.brow*6],[x+11,y-22+s*P.brow*6]],5.5,k.hair==='bald'?'#cfd8dc':k.hair==='turban'?'#2b1a14':k.hairC);
  }
  c.beginPath();c.lineWidth=4;c.strokeStyle=shade(sk,-.28);c.lineCap='round';c.arc(fx+3,-44,5,.2,Math.PI*.9);c.stroke();
  const my=-23;
  if(m>.08){const w=11+(P.smile>.5?6:2)-m*3,h=4+m*13;c.save();c.beginPath();if(P.joy>.5){c.moveTo(fx-w-3,my-6);c.quadraticCurveTo(fx,my-10,fx+w+3,my-6);c.quadraticCurveTo(fx+w,my+h+3,fx,my+h+3);c.quadraticCurveTo(fx-w,my+h+3,fx-w-3,my-6)}else c.ellipse(fx,my,w,h,0,0,TAU);c.fillStyle='#6d1530';c.fill();c.clip();el(c,fx,my+h,w*.75,h*.6,'#ff6f7d');c.fillStyle='#fff';c.fillRect(fx-w,my-h-6,w*2,h*.35+6);c.restore()}
  else{c.beginPath();c.lineWidth=5;c.strokeStyle='#6d1530';c.moveTo(fx-15,my-P.smile*3);c.quadraticCurveTo(fx,my+P.smile*11,fx+15,my-P.smile*3);c.stroke()}
  if(k.extra==='moochh'||k.extra==='beard'){c.beginPath();c.moveTo(fx,-37);c.bezierCurveTo(fx+12,-42,fx+26,-34,fx+31,-28);c.bezierCurveTo(fx+18,-24,fx+6,-28,fx,-32);c.bezierCurveTo(fx-6,-28,fx-18,-24,fx-31,-28);c.bezierCurveTo(fx-26,-34,fx-12,-42,fx,-37);c.fillStyle=k.extra==='beard'?'#2b1a14':'#f5f5f5';c.fill()}
  // hair front
  c.fillStyle=k.hairC;const H=k.hair;
  if(['short','long','pony','bun','side'].includes(H)){
    c.beginPath();c.moveTo(-58,-56);c.bezierCurveTo(-70,-142,68,-146,58,-56);c.quadraticCurveTo(54,-78,46,-88);
    if(H==='short'){c.lineTo(30,-98);c.lineTo(20,-86);c.lineTo(6,-100);c.lineTo(-8,-86);c.lineTo(-24,-98);c.lineTo(-40,-84)}
    else if(H==='side'){c.quadraticCurveTo(10,-88,-22,-112);c.quadraticCurveTo(-34,-92,-46,-86)}
    else{c.quadraticCurveTo(14,-92,2,-112);c.quadraticCurveTo(-18,-88,-46,-80)}
    c.quadraticCurveTo(-54,-74,-58,-56);c.fill();
    if(H==='pony')el(c,-46,-104,9,9,'#ff4081');
  }
  if(H==='curly')for(const[x,y,r]of[[-50,-82,17],[-38,-104,20],[-14,-118,22],[14,-119,22],[38,-105,20],[50,-83,16],[-20,-98,16],[8,-101,17],[30,-95,14]])el(c,x,y,r,r,k.hairC);
  if(H==='bald'){c.beginPath();c.moveTo(-58,-42);c.quadraticCurveTo(-68,-76,-50,-92);c.quadraticCurveTo(-46,-66,-50,-42);c.fill();c.beginPath();c.moveTo(58,-42);c.quadraticCurveTo(68,-76,50,-92);c.quadraticCurveTo(48,-66,52,-42);c.fill()}
  if(H==='turban'){c.beginPath();c.moveTo(-58,-76);c.bezierCurveTo(-84,-150,-10,-164,4,-150);c.bezierCurveTo(30,-164,86,-146,58,-76);c.quadraticCurveTo(24,-88,4,-114);c.quadraticCurveTo(-20,-88,-58,-76);c.fill();const d=shade(k.hairC,-.2);for(const q of[0,14,28]){c.beginPath();c.lineWidth=3;c.strokeStyle=d;c.moveTo(-62+q*.3,-88-q);c.quadraticCurveTo(-16,-104-q,4,-124-q*.8);c.quadraticCurveTo(26,-104-q,62-q*.3,-88-q);c.stroke()}}
  if(H==='cap'){c.beginPath();c.moveTo(-58,-78);c.bezierCurveTo(-60,-146,60,-146,58,-78);c.closePath();c.fill();c.beginPath();c.moveTo(-6,-84);c.quadraticCurveTo(60,-96,96,-74);c.quadraticCurveTo(60,-68,-6,-72);c.closePath();c.fillStyle=shade(k.hairC,-.25);c.fill();el(c,0,-128,6,4,shade(k.hairC,-.25))}
  if(k.extra==='bindi')el(c,fx,-84,4.5,5,'#c2183f');
  if(k.extra==='glasses'){c.lineWidth=4;c.strokeStyle='#3b1f2b';for(const s of[-1,1]){c.beginPath();c.roundRect(fx+s*20-16,-75,32,30,11);c.stroke()}line(c,[[fx-4,-62],[fx+4,-62]],4,'#3b1f2b');line(c,[[fx-36,-63],[-50,-66]],4,'#3b1f2b')}
}

/* ---------- scenes ---------- */
const BGS={office:'Office',classroom:'Classroom',home:'Ghar',street:'Sadak',park:'Park',village:'Gaon',stage:'Kathputli stage',night:'Raat',plain:'Plain rang'};
function cloud(c,x,y,s,col='#fff'){for(const[a,b,r]of[[0,0,40],[42,-16,50],[92,0,42],[46,14,44]])el(c,x+a*s,y+b*s,r*s*1.15,r*s*.8,col)}
function tree(c,x,y,s){rr(c,x-13*s,y-150*s,26*s,150*s,8,'#795548');el(c,x,y-220*s,92*s,96*s,'#43a047');el(c,x-50*s,y-170*s,58*s,54*s,'#388e3c');el(c,x+50*s,y-176*s,60*s,56*s,'#4caf50')}
function building(c,x,y,w,h,col,win){c.fillStyle=col;c.fillRect(x,y-h,w,h);const n=Math.max(2,Math.floor(w/70)),g=w/n;for(let j=0;j*82+50<h-40;j++)for(let i=0;i<n;i++)rr(c,x+i*g+g*.22,y-h+34+j*82,g*.56,48,5,typeof win==='function'?win(i,j):win)}
function drawBg(c,s,W,H,t,img){ // shorter frames show the same set, zoomed out
  if(H<1500){c.save();c.scale(.7,.7);drawSet(c,s,W/.7,H/.7,t,img);c.restore()}else drawSet(c,s,W,H,t,img)}
function drawSet(c,s,W,H,t,img){
  const F=H*.7,k=s.bg,rep=(gap,off,f)=>{for(let x=off,i=0;x<W+gap;x+=gap,i++)f(x,i)};
  const fill=(a,b)=>{c.fillStyle=a;c.fillRect(0,0,W,F+2);c.fillStyle=b;c.fillRect(0,F,W,H-F)};
  if(k==='photo'&&img){const r=Math.max(W/img.width,H/img.height);c.drawImage(img,(W-img.width*r)/2,(H-img.height*r)/2,img.width*r,img.height*r);return}
  if(k==='office'){fill('#cfe8f3','#b98d6a');
    rep(620,70,x=>{rr(c,x,F-900,420,430,10,'#fff');rr(c,x+16,F-884,388,398,4,'#8fd3f4');c.save();c.beginPath();c.rect(x+16,F-884,388,398);c.clip();building(c,x+40,F-486,110,230,'#6aa9c9','#d8f1fb');building(c,x+170,F-486,130,310,'#5b98ba','#d8f1fb');building(c,x+310,F-486,90,180,'#77b4d1','#d8f1fb');cloud(c,x+60,F-800,.7);c.restore();rr(c,x+204,F-884,12,398,0,'#fff')});
    c.fillStyle='#a5cfe0';c.fillRect(0,F-150,W,150);c.fillStyle='#fff';c.fillRect(0,F-22,W,22);
    rep(1100,W>1200?1180:660,x=>{rr(c,x,F-190,360,24,8,'#8d5a3b');rr(c,x+20,F-168,22,190,4,'#70452c');rr(c,x+316,F-168,22,190,4,'#70452c');rr(c,x+120,F-322,170,112,10,'#37474f');rr(c,x+130,F-312,150,92,4,'#80deea');rr(c,x+192,F-212,26,24,2,'#37474f');rr(c,x+46,F-230,34,40,6,'#e91e63')});
    rr(c,24,F-86,84,96,10,'#e07a5f');for(const a of[-.7,-.3,.1,.5])el(c,66+a*70,F-150,20,74,'#2e9e5b',a)}
  else if(k==='classroom'){fill('#ffe6b0','#c98f5c');
    const bw=Math.min(W*.8,1150),bx=(W-bw)/2;rr(c,bx-18,F-880,bw+36,500,12,'#8d5a3b');rr(c,bx,F-862,bw,464,4,'#1f6b52');c.globalAlpha=.55;c.fillStyle='#fff';c.font='600 64px '+FONT;c.textAlign='left';c.fillText('अ आ इ ई',bx+50,F-760);c.fillText('2 + 2 = 4',bx+50,F-660);c.lineWidth=5;c.strokeStyle='#fff';c.beginPath();c.moveTo(bx+bw-210,F-560);c.lineTo(bx+bw-120,F-760);c.lineTo(bx+bw-40,F-560);c.closePath();c.stroke();c.globalAlpha=1;rr(c,bx+40,F-400,150,14,4,'#fff');
    c.fillStyle='#f4b860';c.fillRect(0,F-130,W,130);c.fillStyle='#8d5a3b';c.fillRect(0,F-140,W,14);
    rep(520,-60,x=>{rr(c,x,F+30,330,26,8,'#e8a35c');rr(c,x+24,F+56,20,120,3,'#9c6137');rr(c,x+286,F+56,20,120,3,'#9c6137')});c.fillStyle='rgba(201,143,92,.25)';c.fillRect(0,F,W,H-F)}
  else if(k==='home'){fill('#ffd2c2','#a8705a');c.fillStyle='rgba(255,255,255,.22)';rep(120,0,x=>c.fillRect(x,0,56,F));
    rr(c,W*.56,F-850,300,340,150,'#fff');rr(c,W*.56+18,F-832,264,304,130,'#8fd3f4');cloud(c,W*.56+70,F-650,.8);rr(c,W*.56+144,F-840,12,320,0,'#fff');
    rr(c,W*.12,F-800,210,160,8,'#8d5a3b');rr(c,W*.12+14,F-786,182,132,4,'#fff3e0');el(c,W*.12+80,F-700,28,28,'#ff7043');el(c,W*.12+130,F-690,22,38,'#26a69a');
    const sx=W*.5-330;rr(c,sx,F-300,660,240,50,'#00897b');rr(c,sx-40,F-200,110,210,40,'#00796b');rr(c,sx+590,F-200,110,210,40,'#00796b');rr(c,sx+50,F-140,560,110,24,'#26a69a');rr(c,sx+90,F-260,130,120,22,'#ffc400');rr(c,sx+440,F-260,130,120,22,'#e91e63');
    c.fillStyle='#fff';c.fillRect(0,F-16,W,16);el(c,W/2,F+(H-F)*.55,W*.42,(H-F)*.28,'#d9534f');el(c,W/2,F+(H-F)*.55,W*.36,(H-F)*.22,'#ffb199')}
  else if(k==='street'||k==='night'){const n=k==='night';fill(n?'#2b1b54':'#a6e1fa',n?'#3a3a4c':'#6b7280');
    if(n){for(let i=0;i<60;i++)el(c,(i*379)%W,(i*197)%(F*.6),2.5+i%3,2.5+i%3,`rgba(255,255,255,${.5+.4*sin(t*2+i)})`);el(c,W*.8,H*.1,70,70,'#fff3c4');el(c,W*.8-28,H*.1-14,62,62,'#2b1b54')}
    else{el(c,W*.82,H*.09,76,76,'#ffd54f');rep(560,60,(x,i)=>cloud(c,((x+t*14)%(W+300))-150,H*.12+i%2*120,1))}
    const cols=n?['#46327c','#3b2a6d','#573d92','#33245f']:['#ff8a80','#ffd180','#80cbc4','#b39ddb'];rep(250,-30,(x,i)=>building(c,x,F-60,236,420+(i*167)%340,cols[i%4],n?(a,b)=>(a*3+b*5+i)%4?'#241748':'#ffd54f':'#fff8'));
    c.fillStyle=n?'#6a6880':'#cfd3da';c.fillRect(0,F-62,W,70);c.fillStyle=n?'#55536a':'#aab0ba';c.fillRect(0,F+2,W,12);c.fillStyle='#fff';const ly=F+(H-F)*.62;rep(260,-40,x=>c.fillRect(x,ly,140,14));
    rep(700,W>1200?500:110,x=>{rr(c,x,F-470,14,440,6,'#455a64');rr(c,x-10,F-480,110,14,7,'#455a64');el(c,x+90,F-462,24,14,n?'#fff59d':'#eceff1');if(n)poly(c,[[x+70,F-455],[x+110,F-455],[x+200,F],[x-20,F]],'rgba(255,245,157,.16)')})}
  else if(k==='park'){fill('#b6ecff','#7ccf5f');el(c,W*.16,H*.1,72,72,'#ffd54f');rep(520,0,(x,i)=>cloud(c,((x+t*12)%(W+300))-150,H*.15+i%2*110,1));
    el(c,W*.2,F+30,W*.5,210,'#93dc74');el(c,W*.85,F+40,W*.5,270,'#86d267');rep(430,90,(x,i)=>tree(c,x,F+16,1.35+(i%2)*.35));c.beginPath();c.moveTo(W*.42,F+6);c.bezierCurveTo(W*.5,F+(H-F)*.4,W*.1,F+(H-F)*.6,W*.18,H);c.lineTo(W*.82,H);c.bezierCurveTo(W*.8,F+(H-F)*.6,W*.62,F+(H-F)*.4,W*.5,F+6);c.fillStyle='#f3d9a4';c.fill();
    for(let i=0;i<26;i++)el(c,(i*271)%W,F+40+(i*113)%(H-F-40),8,8,['#fff','#ff80ab','#ffeb3b'][i%3])}
  else if(k==='village'){fill('#ffd9a0','#d9a55b');el(c,W*.5,F-230,150,150,'#ff8a50');for(let i=0;i<4;i++)el(c,W*(i*.34),F+20,W*.3,150+i%2*60,'#c6a24f');
    rep(860,W*.04,(x,i)=>{rr(c,x,F-230,330,240,6,'#e8b27a');poly(c,[[x-50,F-220],[x+165,F-410],[x+380,F-220]],'#a8622f');for(let q=0;q<5;q++)line(c,[[x+165,F-400],[x-30+q*98,F-226]],4,'#8a4d22');rr(c,x+130,F-140,76,150,8,'#6d3b1e');rr(c,x+32,F-150,60,60,6,'#6d3b1e');c.lineWidth=5;c.strokeStyle='#fff';for(let q=0;q<6;q++){c.beginPath();c.arc(x+26+q*56,F-14,14,Math.PI,TAU);c.stroke()}});tree(c,W*.9,F+20,1.6)}
  else if(k==='stage'){fill('#7a1035','#b5652f');for(let i=0;i<12;i++){c.fillStyle='rgba(42,16,32,.14)';c.fillRect(W*i/12,F,5,H-F)}c.save();c.globalAlpha=.25;poly(c,[[W*.5-90,0],[W*.5+90,0],[W*.5+430,H*.9],[W*.5-430,H*.9]],'#ffe082');c.restore();curtain(c,W,H,.8);
    const n=Math.round(W/135);for(let i=0;i<n;i++){const g=W/n;c.beginPath();c.moveTo(i*g,0);c.lineTo((i+1)*g,0);c.lineTo((i+1)*g,130);c.arc((i+.5)*g,130,g/2,0,Math.PI);c.closePath();c.fillStyle=i%2?'#ffc400':'#d81b60';c.fill();el(c,(i+.5)*g,130+g*.3,9,9,'#fff')}}
  else{const col=s.bgC||'#ffc400';c.fillStyle=col;c.fillRect(0,0,W,H);c.fillStyle=shade(col,.16);const R=Math.hypot(W,H),n=16;for(let i=0;i<n;i++){const a=i/n*TAU+t*.05;c.beginPath();c.moveTo(W/2,H*.45);c.arc(W/2,H*.45,R,a,a+TAU/n/2);c.fill()}}
}
function curtain(c,W,H,open){const w=W/2*(1-open);if(w<1)return;for(const s of[0,1]){c.save();if(s){c.translate(W,0);c.scale(-1,1)}const n=6,g=w/n;for(let i=0;i<n;i++){c.fillStyle=i%2?'#c2183f':'#a01235';c.fillRect(i*g,0,g+1,H)}c.fillStyle='#ffc400';c.fillRect(w-10,0,10,H);c.restore()}}

/* ---------- icons (24 grid): m main colour, w white, k ink ---------- */
const ICONS={
 star:['Sitara',['m','M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.8 5.7 21.2 7 14.1 1.8 9.2l7.1-.9z']],
 heart:['Dil',['m','M12 21S2.5 15.2 2.5 8.6C2.5 5 5.2 3 7.8 3 9.6 3 11.2 4 12 5.5 12.8 4 14.400 3 16.200 3c2.600 0 5.300 2 5.300 5.600C21.500 15.200 12 21 12 21z']],
 bulb:['Idea',['m','M12 2a7 7 0 0 0-4 12.700V17h8v-2.300A7 7 0 0 0 12 2z'],['k','M8.500 18h7v1.600h-7zM9.500 20.300h5V22h-5z'],['w','M9 5.500C7.800 6.300 7 7.700 7 9h1.500c0-.900.500-1.800 1.300-2.300z']],
 check:['Sahi',['m','M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22z'],['w','M5.800 12.300l2-2 2.900 2.900 5.600-5.700 2 2-7.600 7.700z']],
 cross:['Galat',['m','M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22z'],['w','M7.500 5.600L12 10.100l4.500-4.500 1.900 1.900L13.900 12l4.500 4.500-1.900 1.900L12 13.900l-4.500 4.500-1.900-1.900L10.100 12 5.600 7.500z']],
 question:['Sawal',['m','M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22z'],['w','M7.600 9.200C7.700 6.600 9.500 5 12.100 5c2.500 0 4.400 1.400 4.400 3.800 0 1.700-.900 2.600-2 3.400-.900.700-1.200 1-1.200 2.200h-2.700c0-1.900.500-2.800 1.700-3.700.900-.700 1.300-1.100 1.300-1.800 0-.900-.600-1.400-1.500-1.400-1 0-1.600.600-1.700 1.700zM10.500 16h2.900v2.900h-2.900z']],
 arrow:['Teer',['m','M2 9h11V3.500L22.500 12 13 20.500V15H2z']],
 phone:['Phone',['k','M7 1h10a2 2 0 0 1 2 2v18a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2z'],['m','M6.500 4h11v14.500h-11z'],['w','M11 20h2v1.400h-2z']],
 laptop:['Laptop',['k','M4 4h16a1 1 0 0 1 1 1v11H3V5a1 1 0 0 1 1-1zM1 17h22v1a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2z'],['m','M5 6h14v8.500H5z']],
 rupee:['Rupaya',['m','M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22z'],['w','M7 5.500h10v1.800h-2.700c.300.500.500 1 .600 1.600H17v1.800h-2.200c-.400 1.900-1.900 3-4 3.200l4.700 5.100h-2.900L7.700 13.700v-1.600h2.400c1.300 0 2.200-.500 2.500-1.400H7V8.900h5.500c-.300-1-1.200-1.600-2.500-1.600H7z']],
 trophy:['Trophy',['m','M6 2h12v2h4v3c0 2.800-2 4.700-4.700 5-.900 1.600-2.300 2.700-4 3v3h3.200v3H7.500v-3h3.200v-3c-1.700-.300-3.100-1.400-4-3C4 11.700 2 9.800 2 7V4h4zm-2 4v1c0 1.300.700 2.200 2 2.700V6zm14 0v3.700c1.300-.500 2-1.400 2-2.700V6z'],['w','M9 4h1.600v6H9z']],
 clock:['Ghadi',['m','M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22z'],['w','M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z'],['k','M11 6.500h2v5l3.600 2.100-1 1.700L11 12.700z']],
 fire:['Aag',['m','M13 1c1 4 6.500 6.500 6.500 13A7.500 7.500 0 0 1 12 22.500 7.500 7.500 0 0 1 4.500 14.500C4.500 11 7 9 7.500 6c1.500.800 2.300 2.200 2.500 3.500C12 7.500 13.300 4.500 13 1z'],['w','M12.300 11.500c.500 2.500 3 3.500 3 6.300A3.300 3.300 0 0 1 12 21a3.300 3.300 0 0 1-3.300-3.300c0-2.700 2.900-3.500 3.600-6.200z']],
 gift:['Gift',['m','M2 7h20v5H2zM3.500 13h17v9h-17z'],['w','M10.500 7h3v15h-3z'],['k','M12 6.500C10 1 5 1.500 5.500 4.500 5.800 6.300 9 7 12 7c3 0 6.200-.700 6.500-2.500C19 1.500 14 1 12 6.500z']],
 book:['Kitaab',['m','M2 4c3.500-1 7-.700 9.500 1v16c-2.500-1.700-6-2-9.500-1zM22 4c-3.500-1-7-.700-9.500 1v16c2.500-1.700 6-2 9.500-1z'],['w','M4 7.500c2-.400 4-.200 5.500.500v1.500C8 8.800 6 8.600 4 9zM4 11.500c2-.400 4-.200 5.500.500v1.500c-1.500-.700-3.500-.900-5.500-.500zM20 7.500c-2-.400-4-.200-5.500.500v1.500c1.500-.700 3.500-.900 5.500-.500zM20 11.500c-2-.400-4-.200-5.500.500v1.500c1.500-.700 3.500-.900 5.500-.500z']],
 chart:['Chart',['k','M2 2h2v18h18v2H2z'],['m','M6 12h3.500v6.500H6zM11.500 8H15v10.500h-3.500zM17 4h3.500v14.500H17z']],
 bell:['Ghanti',['m','M12 1.500a2 2 0 0 0-2 2C6.800 4.400 5 7 5 10v5l-2 3v1h18v-1l-2-3v-5c0-3-1.800-5.600-5-6.500a2 2 0 0 0-2-2z'],['k','M9.500 20h5a2.500 2.500 0 0 1-5 0z']],
 like:['Like',['m','M9 10l4-8.500c1.800 0 3 1.200 3 3V9h4.500a2 2 0 0 1 2 2.300l-1.300 8.200a2 2 0 0 1-2 1.700H9z'],['k','M1.500 10H7.500v11.200h-6z']],
 play:['Play',['m','M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22z'],['w','M9 6.500l9 5.500-9 5.500z']],
 mic:['Mic',['m','M12 1.500a4 4 0 0 0-4 4v6a4 4 0 0 0 8 0v-6a4 4 0 0 0-4-4z'],['k','M5 10.500h1.900a5.100 5.100 0 0 0 10.200 0H19a7 7 0 0 1-6 6.900V20h3.500v2h-9v-2H11v-2.600a7 7 0 0 1-6-6.900z']]
};
const SHAPES={box:'Dabba',circle:'Gol',burst:'Dhamaka',ribbon:'Ribbon'};
const PATHS={};for(const k in ICONS)PATHS[k]=ICONS[k].slice(1).map(([f,d])=>[f,new Path2D(d)]);
function drawIcon(c,k,col,s){c.save();c.scale(s/24,s/24);c.translate(-12,-12);for(const[f,p]of PATHS[k]||[]){c.fillStyle=f==='m'?col:f==='w'?'#fff':INK;c.fill(p)}c.restore()}
function drawShape(c,k,col){
  if(k==='circle')el(c,0,0,150,150,col);
  else if(k==='burst'){const p=[];for(let i=0;i<28;i++){const r=i%2?118:165,a=i/28*TAU;p.push([cos(a)*r,sin(a)*r])}poly(c,p,col)}
  else if(k==='ribbon'){poly(c,[[-300,-34],[-215,-34],[-215,66],[-300,66],[-268,16]],shade(col,-.25));poly(c,[[300,-34],[215,-34],[215,66],[300,66],[268,16]],shade(col,-.25));rr(c,-240,-56,480,104,8,col)}
  else rr(c,-260,-90,520,180,34,col);
}

/* ---------- text ---------- */
const seg=typeof Intl!=='undefined'&&Intl.Segmenter?new Intl.Segmenter('hi',{granularity:'grapheme'}):null;
const graphs=s=>seg?[...seg.segment(s)].map(x=>x.segment):[...s];
const mc=document.createElement('canvas').getContext('2d');
function layout(it,W){
  const size=it.size||80,max=(it.type==='bubble'?.56:.86)*Math.min(W,1300)/(it.scale||1);
  mc.font=`${it.type==='bubble'?600:800} ${size}px ${FONT}`;const lines=[];
  for(const para of String(it.text||'').split('\n')){let cur='';for(const w of para.split(' ')){const n=cur?cur+' '+w:w;if(cur&&mc.measureText(n).width>max){lines.push(cur);cur=w}else cur=n}lines.push(cur)}
  const ws=lines.map(l=>mc.measureText(l).width),lh=size*1.18;
  return{lines,ws,w:Math.max(20,...ws),h:lh*lines.length,lh,size,font:mc.font};
}
function drawText(c,it,W,lt,dur){
  const L=layout(it,W),box=it.type==='text'&&it.style==='box',bub=it.type==='bubble',px=L.size*.45,py=L.size*.26;
  if(bub){const w=L.w+px*2,h=L.h+py*2.6,tx=(it.tail==='left'?-1:1)*w*.24,td=it.tail==='left'?-1:1;c.save();c.shadowColor='rgba(42,16,32,.22)';c.shadowBlur=18;c.shadowOffsetY=6;c.fillStyle=it.bg||'#fff';c.beginPath();c.roundRect(-w/2,-h/2,w,h,Math.min(h/2,L.size*.9));c.moveTo(tx-26,h/2-4);c.quadraticCurveTo(tx+td*4,h/2+34,tx+td*44,h/2+62);c.quadraticCurveTo(tx+td*40,h/2+24,tx+30,h/2-4);c.fill();c.restore()}
  if(box)rr(c,-L.w/2-px,-L.h/2-py,L.w+px*2,L.h+py*2,L.size*.32,it.bg||'#d81b60');
  c.font=L.font;c.textAlign='left';c.textBaseline='middle';c.lineJoin='round';
  const paint=(s,x,y)=>{if(it.type==='text'&&it.style==='outline'){c.lineWidth=L.size*.2;c.strokeStyle=it.bg||INK;c.strokeText(s,x,y)}c.fillStyle=it.color||INK;c.fillText(s,x,y)};
  let left=Infinity;if(it.in==='type'){const n=graphs(L.lines.join('')).length;left=Math.floor(lt/Math.min(.055,dur*.6/Math.max(1,n)))}
  let wi=0;
  L.lines.forEach((s,i)=>{const y=-L.h/2+(i+.54)*L.lh;let x=-L.ws[i]/2;
    if(it.in==='words'){for(const w of s.split(' ')){const p=clamp((lt-wi++*.14)/.25);if(p>0){const ww=c.measureText(w).width;c.save();c.translate(x+ww/2,y);c.scale(back(p),back(p));paint(w,-ww/2,0);c.restore()}x+=c.measureText(w+' ').width}}
    else{if(left<=0)return;const g=left===Infinity?null:graphs(s);paint(g&&left<g.length?g.slice(0,left).join(''):s,x,y);if(g)left-=g.length}});
}

/* ---------- items ---------- */
const INS={none:'Seedha',pop:'Pop',fade:'Fade',up:'Neeche se',left:'Left se',right:'Right se',drop:'Upar se',type:'Typing (text)',words:'Ek-ek shabd (text)'};
const OUTS={none:'Seedha',fade:'Fade',pop:'Chhota hokar',down:'Neeche',left:'Left'};
function motion(it,lt){ // position marks: [{t,x,y}] relative to item start
  const k=it.keys;if(!k||!k.length)return{x:it.x,y:it.y,v:0};
  if(lt<=k[0].t)return{x:k[0].x,y:k[0].y,v:0};
  for(let i=1;i<k.length;i++)if(lt<k[i].t){const a=k[i-1],b=k[i],p=(lt-a.t)/(b.t-a.t),e=it.type==='char'?p:easeIO(p);return{x:mix(a.x,b.x,e),y:mix(a.y,b.y,e),v:Math.hypot(b.x-a.x,b.y-a.y)>.012?(b.x<a.x?-1:1):0}}
  const l=k[k.length-1];return{x:l.x,y:l.y,v:0};
}
const CH=1.62;
function itemBox(it,W){ // local, before scale
  if(it.type==='char'){const k=it.look.size==='chhota'?.8:1;return{x:-85*CH*k,y:-445*CH*k,w:170*CH*k,h:455*CH*k}}
  if(it.type==='icon')return{x:-110,y:-110,w:220,h:220};
  if(it.type==='shape'){const[w,h]={circle:[300,300],burst:[330,330],ribbon:[600,130],box:[520,180]}[it.shape]||[520,180];return{x:-w/2,y:-h/2,w,h}}
  if(it.type==='image'){const a=it.ar||1;return{x:-250,y:-250/a,w:500,h:500/a}}
  if(it.type==='timer')return{x:-120,y:-120,w:240,h:240};
  const L=layout(it,W);return{x:-L.w/2-L.size*.45,y:-L.h/2-L.size*.3,w:L.w+L.size*.9,h:L.h+L.size*.6};
}
function drawItem(c,it,W,H,t,env){
  if(it.type==='audio'||t<it.start-1e-6||t>=it.end)return;
  const lt=t-it.start,dur=it.end-it.start,m=motion(it,lt),p=clamp(lt/.45),q=clamp((it.end-t)/.3);
  let x=m.x*W,y=m.y*H,s=it.scale||1,al=1;const txt=it.type==='text'||it.type==='bubble';
  let a=it.in||'none';if(!txt&&(a==='type'||a==='words'))a='pop';if(txt&&a==='type'&&it.type==='bubble')s*=back(clamp(lt/.25));
  if(a==='pop')s*=Math.max(0,back(p));if(a==='fade')al*=p;if(a==='up'){y+=(1-easeOut(p))*160;al*=p}if(a==='drop')y-=(1-back(p))*H*.5;
  if(a==='left')x-=(1-easeOut(p))*W;if(a==='right')x+=(1-easeOut(p))*W;
  if(t>it.end-.3){const o=it.out||'none';if(o==='fade')al*=q;if(o==='pop')s*=q;if(o==='down'){y+=(1-q)*200;al*=q}if(o==='left')x-=(1-easeIO(q))*W}
  if(s<=0||al<=0)return;
  c.save();c.globalAlpha=al*(it.alpha??1);c.translate(x,y);c.rotate((it.rot||0)*Math.PI/180);c.scale(s,s);
  if(it.type==='char'){c.scale(CH,CH);drawChar(c,it.look,charPose(it,lt),t,env.amp?env.amp(it.id,t):null)}
  else{if(it.wiggle){const w=1+sin(lt*5)*.05;c.rotate(sin(lt*4)*.06);c.scale(w,w)}if(it.flip&&!txt)c.scale(-1,1);
    if(it.type==='icon')drawIcon(c,it.icon,it.color,220);
    else if(it.type==='shape')drawShape(c,it.shape,it.color);
    else if(it.type==='image'){const g=env.img(it.asset);if(g){const b=itemBox(it,W);c.beginPath();c.roundRect(b.x,b.y,b.w,b.h,it.round?26:0);c.clip();c.drawImage(g,b.x,b.y,b.w,b.h)}}
    else if(it.type==='timer'){const left=dur-lt;el(c,0,0,118,118,'#fff');c.beginPath();c.arc(0,0,100,-Math.PI/2,-Math.PI/2+TAU*clamp(left/dur));c.lineWidth=22;c.strokeStyle=it.color;c.lineCap='round';c.stroke();c.font='800 110px '+FONT;c.textAlign='center';c.textBaseline='middle';c.fillStyle=INK;c.fillText(Math.max(1,Math.ceil(left)),0,10)}
    else drawText(c,it,W,lt,dur)}
  c.restore();
}
function drawScene(c,s,W,H,t,env){c.save();c.beginPath();c.rect(0,0,W,H);c.clip();drawBg(c,s,W,H,t,s.bg==='photo'?env.img(s.bgImg):null);for(const it of s.items)drawItem(c,it,W,H,t,env);c.restore()}
// Changing the video size: keep the composition by scaling items and pulling them to the centre.
const FIT={'9:16':[1,1],'16:9':[.5625,.5],'1:1':[.5625,.7]};
function refit(P,r){const a=FIT[P.ratio],b=FIT[r],k=b[0]/a[0],q=b[1]/a[1],f=x=>x<0||x>1?x:.5+(x-.5)*q;for(const s of P.scenes)for(const i of s.items){i.scale*=k;i.x=f(i.x);i.keys?.forEach(m=>m.x=f(m.x))}P.ratio=r}
const TRANS={none:'Seedha',fade:'Fade',slide:'Slide',curtain:'Parda'};
function drawFilm(c,P,si,t,env){
  const[W,H]=RATIOS[P.ratio],s=P.scenes[si],pr=P.scenes[si-1],T=.5,p=clamp(t/T);
  const E=i=>({...env,amp:(id,tt)=>env.amp(i,id,tt)});
  if(pr&&p<1&&s.trans==='slide'){const e=easeIO(p);c.save();c.translate(-W*e,0);drawScene(c,pr,W,H,pr.dur-.001,E(si-1));c.translate(W,0);drawScene(c,s,W,H,t,E(si));c.restore();return}
  drawScene(c,s,W,H,t,E(si));
  if(p<1&&s.trans==='fade'&&pr){c.save();const o=drawFilm.o||(drawFilm.o=document.createElement('canvas')),m=c.getTransform();o.width=Math.round(W*m.a);o.height=Math.round(H*m.d);const g=o.getContext('2d');g.scale(m.a,m.d);drawScene(g,pr,W,H,pr.dur-.001,E(si-1));c.globalAlpha=1-p;c.drawImage(o,0,0,W,H);c.restore()}
  if(p<1&&s.trans==='curtain')curtain(c,W,H,easeIO(p));
}

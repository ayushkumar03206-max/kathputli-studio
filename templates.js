// Ready templates. Each returns a full project.
'use strict';
const uid=()=>Math.random().toString(36).slice(2,9);
const I=(type,start,end,x,y,o={})=>({id:uid(),type,start,end,x,y,scale:1,rot:0,in:'pop',out:'none',...o});
const Ch=(who,start,end,x,y,acts,o={})=>I('char',start,end,x,y,{in:'none',name:CAST[who].name,look:{...CAST[who].look},acts:acts.map(([t,a])=>({t,a})),...o});
const Tx=(text,start,end,x,y,o={})=>I('text',start,end,x,y,{text,size:92,color:'#ffffff',bg:'#2a1020',style:'outline',...o});
const Bu=(text,start,end,x,y,tail,o={})=>I('bubble',start,end,x,y,{text,size:58,color:INK,bg:'#ffffff',tail,in:'type',...o});
const Ic=(icon,start,end,x,y,color,o={})=>I('icon',start,end,x,y,{icon,color,wiggle:true,...o});
const Fx=(name,start,o={})=>I('audio',start,start+SFX[name][1],0,0,{asset:'sfx:'+name,name:SFX[name][0],vol:.8,off:0,speaker:'',...o});
const Sc=(bg,dur,items,o={})=>({id:uid(),bg,bgC:'#ffc400',dur,trans:'slide',items,...o});
const Pr=(name,scenes)=>({v:1,id:uid()+uid(),name,ratio:'9:16',music:null,scenes});
const SFX={pop:['Pop',.18],ding:['Ding',.9],whoosh:['Whoosh',.5],tada:['Ta-daa',1.3],galat:['Galat',.6],tick:['Tik-tik',1]};
const TEMPLATES={
 story:['Kahani','3 scene, 2 character',()=>Pr('Chhotu ka exam',[
  Sc('home',4.5,[Tx('कल एग्ज़ाम है!',0,4.5,.5,.14,{in:'words'}),Ch('chhotu',0,4.5,.4,.88,[[0,'sad'],[1.2,'talk'],[3.6,'think']],{scale:1.25}),Bu('Kuch yaad hi nahi ho raha!',1.1,4.4,.55,.385,'left'),Ic('book',.5,4.5,.82,.8,'#5e35b1',{scale:1.1,wiggle:false}),Fx('galat',.1)],{trans:'none'}),
  Sc('classroom',5.5,[Ch('meera',0,5.5,.7,.88,[[0,'idle'],[.6,'talk'],[3.6,'point']],{flip:true,scale:1.1}),Ch('chhotu',0,5.5,.27,.9,[[0,'think'],[3.8,'happy']],{scale:1.15}),Bu('Roz sirf 20 minute padho, phir 5 minute break!',.6,5.3,.56,.3,'right'),Tx('20 + 5',2.6,5.5,.5,.12,{size:150,color:'#ffc400'}),Fx('ding',2.6)]),
  Sc('park',4.5,[Tx('और नंबर आए 95!',0,4.5,.5,.14,{in:'words',color:'#ffffff'}),Ch('chhotu',0,4.5,.2,.86,[[0,'idle'],[1.7,'jump']],{scale:1.3,keys:[{t:0,x:-.12,y:.86},{t:1.6,x:.5,y:.86}]}),Ic('trophy',1.8,4.5,.8,.42,'#ffb300',{scale:1.2}),Ic('star',2.1,4.5,.2,.45,'#ff4081'),Fx('tada',1.7)])
 ])],
 tips:['Tips','Hook, 3 tips aur follow',()=>Pr('3 Excel tips',[
  Sc('plain',3,[Tx('Excel की 3 टिप्स',0,3,.5,.2,{size:120,in:'words'}),Ch('aarohi',0,3,.5,.88,[[0,'wave'],[1.5,'talk']],{scale:1.35}),Fx('whoosh',0)],{bgC:'#d81b60',trans:'none'}),
  ...[['1','Ctrl + T','Data ko table bana do','laptop','#26c6da','kabir','point'],['2','Ctrl + E','Pattern dekh kar khud bharega','bulb','#ffb300','aarohi','talk'],['3','Alt + =','Turant total nikalo','chart','#7cb342','kabir','happy']].map(([n,a,b,ic,co,who,act])=>Sc('office',3.6,[I('shape',0,3.6,.5,.2,{shape:'box',color:'#ffffff',scale:1.7}),Tx(n+'. '+a,.1,3.6,.5,.175,{style:'plain',color:'#c2185b',size:110}),Tx(b,.5,3.6,.5,.235,{style:'plain',color:INK,size:50,in:'fade'}),Ch(who,0,3.6,.34,.88,[[0,'talk'],[1.6,act]],{scale:1.2}),Ic(ic,.6,3.6,.76,.5,co,{scale:1.3}),Fx('pop',.1)])),
  Sc('plain',3,[Tx('ऐसी और टिप्स के लिए',0,3,.5,.16,{size:84}),I('shape',.4,3,.5,.27,{shape:'ribbon',color:'#d81b60',scale:1.4}),Tx('FOLLOW करो',.5,3,.5,.267,{style:'plain',size:88}),Ch('aarohi',0,3,.33,.88,[[0,'happy']],{scale:1.15}),Ch('kabir',0,3,.7,.88,[[0,'clap']],{scale:1.15}),Fx('tada',.4)],{bgC:'#ffb300'})
 ])],
 quiz:['Quiz','Sawal, timer aur jawab',()=>{const op=(c,s,e)=>['A) Mumbai','B) Nayi Dilli','C) Kolkata'].map((x,i)=>Tx(x,s+(s?0:.5+i*.25),e,.5,.33+i*.085,{style:'box',size:64,color:c&&i===1?'#ffffff':INK,bg:c?(i===1?'#2e7d32':'#e8c9d5'):'#ffffff',in:c&&i===1?'pop':c?'none':'left'}));return Pr('Quiz: Bharat ki rajdhani',[
  Sc('stage',7,[Tx('भारत की राजधानी क्या है?',0,7,.5,.21,{size:80,in:'words'}),...op(0,0,7),Ch('bolt',0,7,.3,.9,[[0,'talk'],[2,'think']]),I('timer',2,7,.72,.72,{color:'#d81b60',scale:1.3}),...[2,3,4,5,6].map(t=>Fx('tick',t))],{trans:'curtain'}),
  Sc('stage',4,[Tx('सही जवाब: B',0,4,.5,.21,{color:'#ffc400',size:110}),...op(1,0,4),Ch('bolt',0,4,.5,.9,[[0,'jump'],[2,'dance']]),Ic('check',.2,4,.83,.62,'#2e7d32'),Ic('star',.4,4,.17,.62,'#ffc400'),Fx('tada',0)],{trans:'none'})])}],
 promo:['Promotion','Offer ya business ke liye',()=>Pr('Dukaan ka offer',[
  Sc('street',3.6,[Tx('Bada offer!',0,3.6,.5,.15,{size:140,color:'#ffc400'}),Ch('raghav',0,3.6,.5,.88,[[0,'idle'],[1.7,'wave']],{scale:1.2,keys:[{t:0,x:1.15,y:.88},{t:1.6,x:.45,y:.88}]}),Bu('Aaiye aaiye!',1.8,3.6,.6,.42,'left'),Fx('whoosh',0)],{trans:'none'}),
  Sc('plain',3.6,[I('shape',0,3.6,.5,.3,{shape:'burst',color:'#ffc400',scale:2.4,wiggle:true}),Tx('50%\nOFF',.2,3.6,.5,.3,{style:'plain',color:'#7a1035',size:170}),Tx('सिर्फ़ इस हफ़्ते',.7,3.6,.5,.54,{style:'box',size:84}),Ch('harpreet',0,3.6,.5,.95,[[0,'point'],[1.8,'happy']],{scale:.95}),Fx('tada',.2)],{bgC:'#00897b'}),
  Sc('street',3.4,[Tx('Aaj hi call karo',0,3.4,.5,.17,{size:104,in:'words'}),Tx('Apna number yahan likho',.5,3.4,.5,.27,{style:'box',size:62}),Ic('phone',.6,3.4,.76,.5,'#4dd0e1',{scale:1.4}),Ch('raghav',0,3.4,.36,.88,[[0,'talk']],{scale:1.2}),Fx('ding',.5)],{trans:'curtain'})
 ])],
 blank:['Khaali','Apne aap shuru karo',()=>Pr('Naya project',[Sc('park',5,[],{trans:'none'})])]
};

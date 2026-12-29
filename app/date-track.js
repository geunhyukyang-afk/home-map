// app/date-track.js — 데이트하는 날 오래 머문 곳을 모아 다음 코스에 반영한다. 셈은 tests/date-track-*.test.js에서 그대로 시험한다.
// 켠 사람의 위치만, 앱이 화면에 보이는 동안만 읽는다. 화면이 꺼지거나 다른 앱을 열면 브라우저가 위치를 주지 않는다(W3C Geolocation 5.5).
// 지나온 길은 남기지 않는다. 지금 자리와 20분 넘게 머문 자리만 이 기기에 두고, 가보니 서버로 보내지 않는다.
// 어느 가게인지는 짐작해 정하지 않는다. 본인이 고른 곳만 이름, 종류, 머문 시간, 순서로 남기고 그때 좌표는 지운다.
// core.js의 TRKON을 끄면 아무것도 부르지 않고 아무것도 보이지 않는다.
(function(root,make){const m=make();if(typeof module==='object'&&module.exports)module.exports=m;else root.DateTrack=m})(typeof self!=='undefined'?self:this,()=>{
'use strict';
const M=60000,NEAR=90,MIN=20*M,HOLE=180*M,LONG=14*60*M,BLUR=150,WEEK=7*864e5,EVERY=2*M;
const far=(a,b)=>{const k=Math.cos(a.la*Math.PI/180);return Math.hypot(a.la-b.la,(a.ln-b.ln)*k)*111195};
const start=at=>({on:at,cur:null,out:null,L:[]});
const spot=f=>({la:f.la,ln:f.ln,a:f.at,b:f.at,n:1,hole:0});
// 잠깐 나갔다 온 것은 한 번 머문 것으로 잇는다.
function shut(S){
 const c=S.cur,L=S.L.slice(),p=L.at(-1);
 if(c&&p&&far(p,c)<=NEAR&&c.a-p.b<40*M)L[L.length-1]={...p,b:c.b,hole:p.hole+c.hole+(c.a-p.b)};
 else if(c&&c.b-c.a>=MIN)L.push({la:+c.la.toFixed(5),ln:+c.ln.toFixed(5),a:c.a,b:c.b,hole:c.hole});
 return {...S,cur:null,out:null,L:L.slice(-15)}
}
const join=(c,f)=>{const n=Math.min(c.n+1,20),d=f.at-c.b;return {la:c.la+(f.la-c.la)/n,ln:c.ln+(f.ln-c.ln)/n,a:c.a,b:f.at,n,hole:c.hole+(d>10*M?d:0)}};
// f: {la,ln,acc,at}. no: 빼 둔 자리 [{la,ln,r}]. 빼 둔 자리 안에서는 아무것도 적지 않는다.
function step(S,f,no){
 if(!S||S.done||![f.la,f.ln,f.at].every(Number.isFinite)||!(f.acc<=BLUR)||f.at<(S.out||S.cur||{}).b)return S;
 if((no||[]).some(z=>far(z,f)<=z.r))return shut(S);
 const c=S.cur,in_=p=>far(p,f)<=NEAR+Math.min(f.acc,60);
 if(!c)return {...S,cur:spot(f),out:null};
 // 세 시간 넘게 앱을 닫았으면 그동안 어디 있었는지 모른다. 같은 자리라도 새로 센다.
 if(f.at-c.b>HOLE)return {...shut(S),cur:spot(f)};
 if(in_(c))return {...S,cur:join(c,f),out:null};
 // 한 번 튄 값은 버린다. 두 번 이어서 벗어나면 자리를 옮긴 것이다.
 if(!S.out)return {...S,out:spot(f)};
 return {...shut(S),cur:in_(S.out)?join(S.out,f):spot(f)}
}
const stop=(S,at)=>({...shut(S),done:at});
// 자정을 넘긴 데이트도 그날 것으로. 새벽 다섯 시에 하루가 바뀐다.
const kst=at=>new Date(at+9*36e5),dayOf=at=>new Date(at+4*36e5).toISOString().slice(0,10);
const over=(S,at)=>at-S.on>LONG||dayOf(at)!==dayOf(S.on);
const clock=at=>{const d=kst(at),h=d.getUTCHours();return (h<12?'오전 ':'오후 ')+(h%12||12)+':'+String(d.getUTCMinutes()).padStart(2,'0')};
const span=(a,b)=>{const x=clock(a),y=clock(b);return x+' ~ '+(x.slice(0,2)===y.slice(0,2)?y.slice(3):y)};
const long=ms=>{const m=Math.round(ms/M/5)*5;return (m>=60?Math.floor(m/60)+'시간':'')+(m%60?(m>=60?' ':'')+m%60+'분':'')};

// 남길 것 한 줄. d 날, m 닿은 때(그날 0시부터 분), s 머문 분, n 이름, p 카카오 장소 번호, c 맛집·카페·나들이, k 종류. 좌표는 없다.
const row=(v,x,day)=>({d:day,m:Math.round((v.a-Date.parse(day+'T00:00:00+09:00'))/M),s:Math.round((v.b-v.a)/M),n:String(x.name||'').slice(0,40),p:/^\d{3,15}$/.test(x.id||'')?x.id:'',c:x.c,k:x.k||''});
const days=K=>{const D=new Map();for(const v of K||[]){if(!D.has(v.d))D.set(v.d,[]);D.get(v.d).push(v)}return [...D].sort((a,b)=>b[0].localeCompare(a[0])).map(([d,L])=>[d,L.sort((a,b)=>a.m-b.m)])};
// 남긴 곳에서 배우는 것: 자주 먹은 갈래, 종류마다 머문 시간, 점심 뒤에 카페부터 가는지, 저녁 뒤에 바로 헤어지는지.
// 세 번보다 적으면 습관이라고 하지 않는다. 앱을 늦게 열면 실제보다 짧게 적히므로 가운데 값보다 조금 긴 쪽(위에서 넷째 가운데 하나)을 쓴다.
function learn(K){
 const by={},stay={},D=days(K);let cafe=0,date=0,din=0,end=0;
 for(const v of K||[])if(v.c!=='stay')(by[v.c==='date'?v.k||'etc':v.c]=by[v.c==='date'?v.k||'etc':v.c]||[]).push(v.s);
 for(const k in by)if(by[k].length>2){const L=by[k].sort((a,b)=>a-b);stay[k]=Math.round(L[Math.floor((L.length-1)*.75)]/5)*5}
 for(const [,L] of D){
  const i=L.findIndex(v=>v.c==='food'&&v.m<16*60),next=i<0?null:L[i+1];if(next?.c==='cafe')cafe++;else if(next?.c==='date')date++;
  const j=L.findIndex(v=>v.c==='food'&&v.m>=17*60);if(j>=0){din++;if(j===L.length-1)end++}
 }
 return {days:D.length,stay,cafeFirst:cafe+date>2&&cafe*3>=(cafe+date)*2,early:din>2&&end*4>=din*3,food:(K||[]).filter(v=>v.c==='food'&&v.k).map(v=>v.k)}
}

// 물어볼 한 곳. 가까운 차례를 바탕으로, 끼니때면 밥집을, 아니면 카페를 조금 앞세운다. 묻기만 하고 정하지 않는다.
const guess=(L,v)=>{const h=new Date((v.a+v.b)/2+9*36e5).getUTCHours(),k=h>=11&&h<14||h>=17&&h<21?'food':h>=14&&h<17?'cafe':'';return (L||[]).map((x,i)=>[i-(x.c===k?2.5:0),i]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(v=>L[v[1]])[0]||null};

const X=':not(#_):not(#__):not(#___)',B='html[data-design] body ';
const CSS=B+'#trkBar'+X+'{position:absolute;left:0;top:0;display:flex;align-items:flex-start;justify-content:center;width:26px;min-width:0!important;height:56px;min-height:44px!important;margin:0;padding:12px 0 0!important;border:0;background:none!important;color:#CF3419}'+B+'#trkBar[hidden]'+X+'{display:none}#trkBar svg{width:15px;height:15px;fill:currentColor}'+B+'#trkBar.off'+X+'{color:#716B67}.trkD .trkH{margin:0 0 20px;font-size:16px;color:#1D1B1A}'+
 B+'.trkGo'+X+'{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:52px;margin:0 0 8px;padding:0!important;border:0;background:none;color:#1D1B1A;text-align:left;font-size:16px!important;font-weight:700}'+B+'.trkGo em'+X+'{flex:none;font-style:normal;font-size:14px!important;font-weight:700;color:#CF3419}'+
 '#trkAsk{position:fixed;left:50%;bottom:calc(72px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:49;box-sizing:border-box;width:min(calc(100% - 24px),420px);padding:20px;border-radius:24px;background:#fff;box-shadow:0 8px 32px rgba(29,27,26,.18);color:#1D1B1A;animation:trkUp .28s cubic-bezier(.2,.8,.2,1)}@keyframes trkUp{from{opacity:0;transform:translate(-50%,16px)}}@media(prefers-reduced-motion:reduce){#trkAsk{animation:none}}#trkAsk b{display:block;font-size:18px;line-height:1.35;font-weight:700;letter-spacing:-.02em}#trkAsk p{display:flex;align-items:center;margin:2px 0 12px;font-size:14px;color:#716B67}#trkAsk>div{display:flex;gap:8px}'+
 B+'#trkAsk button'+X+'{flex:1;width:auto;height:52px;min-height:44px!important;margin:0;padding:0 12px!important;border:0;border-radius:16px;background:#F7F4F2!important;color:#1D1B1A!important;font-size:16px!important;font-weight:500!important}'+B+'#trkAsk [data-trk=yes]'+X+'{flex:1.6;background:#CF3419!important;color:#fff!important;font-weight:700!important}'+B+'#trkAsk p button'+X+'{flex:none;height:44px;padding:0 8px!important;background:none!important;color:#716B67!important;font-size:14px!important;text-decoration:underline;text-underline-offset:3px}'+
 '#dTrk{padding:0 20px}.trkD ul{list-style:none;margin:0;padding:0}.trkD .trkF li{position:relative;padding:5px 0 5px 14px;font-size:15px;line-height:1.5;color:#1D1B1A}.trkD .trkF li::before{content:"";position:absolute;left:0;top:14px;width:4px;height:4px;border-radius:50%;background:#716B67}'+
 '.trkM{display:flex;gap:8px;margin-bottom:8px}'+B+'.trkM button'+X+'{flex:1;height:52px;border-radius:14px;background:#F7F4F2;color:#1D1B1A;font-weight:500}'+B+'.trkM button[aria-checked=true]'+X+'{background:#1D1B1A!important;color:#fff!important;font-weight:700}'+
 '.trkL>li{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:52px}.trkL span{min-width:0;font-size:15px}.trkL small{display:block;font-size:13px;color:#716B67}'+B+'.trkL button'+X+','+B+'.trkV .trkB button'+X+'{flex:none;width:auto;height:44px;min-height:44px!important;padding:0 10px!important;background:none;color:#716B67;font-size:14px!important;font-weight:500}'+
 '.trkV>li{padding:16px 0 10px;border-top:1px solid #EFEBE8}.trkV>li:first-child{border:0;padding-top:0}.trkV h3 small{margin-left:6px;font-size:13px;font-weight:500;color:#716B67}.trkC{display:flex;flex-wrap:wrap;gap:8px}'+B+'.trkC button'+X+'{width:auto;max-width:100%;height:44px;min-height:44px!important;padding:0 14px!important;border-radius:22px;background:#F7F4F2;color:#1D1B1A;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+B+'.trkC button[aria-pressed=true]'+X+'{background:#1D1B1A!important;color:#fff!important;font-weight:700}.trkB{display:flex;margin:4px 0 0 -10px}'+
 '.trkQ{display:flex;align-items:center;gap:8px;margin-top:4px}.trkQ b{flex:1;min-width:0;font-size:18px;font-weight:700;line-height:1.35;overflow-wrap:anywhere}.trkQ b.non{font-size:16px;font-weight:500;color:#716B67}'+B+'.trkQ button'+X+'{flex:none;width:auto;height:44px;min-height:44px!important;padding:0 14px!important;border-radius:22px;background:#F7F4F2;color:#1D1B1A;font-size:15px!important;font-weight:700}'+B+'.trkQ button[aria-pressed=true]'+X+'{background:#1D1B1A!important;color:#fff!important}'+B+'.trkQ [data-trkm2]'+X+'{padding:0 4px!important;background:none;color:#716B67;font-weight:500}.trkC{margin-top:10px}.trkV h3{margin:0;font-size:14px;font-weight:500;color:#716B67}.trkW{display:block}'+B+'.trkD .trkW'+X+'{width:100%;height:44px;min-height:44px!important;margin-top:4px;background:none!important;color:#716B67!important;font-size:14px!important;font-weight:500}'+B+'.trkL+.trkB button'+X+'{width:auto;height:44px;min-height:44px!important;padding:0 10px!important;background:none;color:#716B67;font-size:14px!important;font-weight:500}'+'.trkN{margin:8px 0 0;font-size:13px;color:#716B67}'+B+'.trkD details'+X+'{margin:0!important;padding:0!important;border:0;border-top:1px solid #EFEBE8!important;background:none}.trkD section+section{margin-top:8px}.trkD summary{display:flex;align-items:center;justify-content:space-between;min-height:52px;font-size:16px;font-weight:500;list-style:none;cursor:pointer}.trkD summary::-webkit-details-marker{display:none}.trkD summary::after{content:"";width:7px;height:7px;margin-right:4px;border:solid #716B67;border-width:0 1.5px 1.5px 0;transform:rotate(45deg)}.trkD details[open]>summary::after{transform:rotate(225deg)}.trkD details>ul{padding-bottom:12px}';

// 화면. o가 주는 것만 쓴다: esc toast ask get set today work known near find paint pair share setShare rec
function view(o){
 const doc=document,geo=navigator.geolocation,conf=()=>({mode:'',no:[],...o.get('hc-trk',{})}),keep=()=>{const K=o.get('hc-trk-kept',[]);return Array.isArray(K)?K:[]};
 const put=v=>o.set('hc-trk',{...conf(),...v});
 let S=o.get('hc-trk-now',null),deny=false,busy=false,T=0,PK=new Map(),bar=null,card=null;
 if(S?.done&&Date.now()-S.done>WEEK)S=null;
 const save=()=>o.set('hc-trk-now',S),live=()=>!!S&&!S.done;
 const css=doc.createElement('style');css.id='trkCss';css.textContent=CSS;doc.head.append(css);
 const zones=()=>{const w=o.work();return [...conf().no,...(w?[{la:w[0],ln:w[1],r:250}]:[])]};
 // 직장 자리를 아직 찾는 중이면 기록하지 않는다(직장에 머문 것이 남지 않게).
 const hold=()=>!!o.hold?.();
 const read=()=>new Promise((ok,no)=>geo.getCurrentPosition(p=>ok({la:p.coords.latitude,ln:p.coords.longitude,acc:p.coords.accuracy,at:Date.now()}),no,{enableHighAccuracy:true,timeout:20000,maximumAge:30000}));
 function paint(){
  // 아래 메뉴 왼쪽 빈자리의 작은 그림 하나. 아무것도 가리지 않고, 누르면 무엇을 하는지와 끄기가 나온다.
  if(live()&&!bar){bar=doc.createElement('button');bar.type='button';bar.id='trkBar';bar.dataset.trk='now';bar.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M12 1.5a8.5 8.5 0 0 0-8.5 8.5c0 6 8.5 12.5 8.5 12.5S20.5 16 20.5 10A8.5 8.5 0 0 0 12 1.5Zm0 11.7a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4Z"/></svg>';(doc.querySelector('nav.bnav')||doc.body).append(bar)}
  if(bar){bar.hidden=!live();bar.classList.toggle('off',deny);bar.setAttribute('aria-label',deny?'위치 권한이 꺼져 있어요':'다녀온 곳 모으는 중, 끄기')}
  o.paint()
 }
 async function tick(){
  if(!live()||busy)return;if(over(S,Date.now())){end();return}if(doc.hidden)return;
  busy=true;try{const f=await read();deny=false;if(live()&&!hold()){S=step(S,f,zones());save()}}catch(e){if(e?.code===1)deny=true}busy=false;paint()
 }
 const run=()=>{clearInterval(T);T=live()?setInterval(tick,EVERY):0;if(live())tick();else paint()};
 async function go(){
  if(!geo){o.toast('이 기기에서는 위치를 쓸 수 없어요');return false}
  if(live())return true;if(S?.done){pick();return false}
  try{const f=await read(),at=Date.now();put({mode:'app'});S=hold()?start(at):step(start(at),f,zones());save();deny=false;clearInterval(T);T=setInterval(tick,EVERY);paint();return true}
  catch(e){o.toast(e?.code===1?'위치 권한이 꺼져 있어요. 휴대폰 설정에서 허용한 뒤 다시 눌러 주세요.':'위치를 찾지 못했어요. 잠시 뒤 다시 눌러 주세요.');return false}
 }
 function end(show){
  if(!live())return;S=stop(S,Date.now());clearInterval(T);T=0;PK=new Map();
  if(!S.L.length){S=null;o.toast('20분 넘게 머문 곳이 없었어요')}save();paint();if(S&&show)pick()
 }
 const wipe=()=>{S=null;save();clearInterval(T);T=0;PK=new Map()};
 const box=(label,cls)=>{doc.querySelector('.trkD')?.close();const d=doc.createElement('dialog');d.className='mwD trkD '+(cls||'');d.setAttribute('aria-label',label);doc.body.append(d);d.onclose=()=>{d.remove();paint()};d.addEventListener('click',e=>{if(e.target===d?e.clientY<d.getBoundingClientRect().top:e.target.closest('[data-trkx]'))d.close()});return d};
 // 작은 그림을 누르면 뜨는 창.
 function now(){
  if(!live()){open();return}
  const d=box('다녀온 곳 모으는 중');d.innerHTML='<header><h2>다녀온 곳 모으는 중</h2><button type="button" data-trkx aria-label="닫기">×</button></header><p class="trkH">'+(deny?'위치 권한이 꺼져 있어 모으지 못하고 있어요':'앱을 보는 동안만 내 위치를 써요')+'</p><footer><button type="button" class="mwG" data-trk="stop">끄기</button><button type="button" class="trkW" data-trk="set">설정</button></footer>';d.showModal()
 }
 const dayT=d=>+d.slice(5,7)+'월 '+ +d.slice(8)+'일';
 function open(more){
  const d=box('다녀온 곳 모으기'),O=new Set(more?['how']:[]);
  d.addEventListener('toggle',e=>{const k=e.target.dataset?.k;if(k)O[e.target.open?'add':'delete'](k)},true);const fold=(k,t,h)=>'<details data-k="'+k+'"'+(O.has(k)?' open':'')+'><summary>'+t+'</summary>'+h+'</details>';
  const draw=()=>{
   const c=conf(),K=days(keep()),on=c.mode==='app',p=o.pair(),sh=p?o.share():null,w=o.work();
   d.innerHTML='<header><h2>다녀온 곳 모으기</h2><button type="button" data-trkx aria-label="닫기">×</button></header>'+
    '<section><div class="trkM" role="radiogroup" aria-label="위치 사용">'+[['no','쓰지 않기'],['app','앱을 켠 동안만']].map(([k,t])=>'<button type="button" role="radio" data-trkm="'+k+'" aria-checked="'+(k==='app'?on:!on)+'">'+t+'</button>').join('')+'</div></section>'+
    (K.length?'<section><h3>모은 곳</h3><ul class="trkL">'+K.slice(0,5).map(([k,L])=>'<li><span>'+dayT(k)+'<small>'+o.esc(L.map(v=>v.n).join(', '))+'</small></span><button type="button" data-trkr="'+k+'">기록 쓰기</button><button type="button" data-trkd="'+k+'">삭제</button></li>').join('')+'</ul>'+(K.length>5?'<p>모두 '+K.length+'일</p>':'')+'<div class="trkB"><button type="button" data-trkd="all">모두 지우기</button></div></section>':'')+
    '<section>'+fold('how','위치를 어떻게 쓰나요','<ul class="trkF"><li>시작을 누른 날, 이 앱이 화면에 보일 때만 내 위치를 읽어요. 화면을 끄면 멈춰요.</li><li>20분 넘게 머문 자리만 이 휴대전화에 둬요. 지나온 길은 남기지 않아요.</li><li>가보니 서버와 상대에게 보내지 않아요. 기록 쓰기로 직접 저장한 것만 예외예요.</li><li>가까운 가게를 찾을 때만 그 자리를 이름 없이 카카오에 보내요.</li><li>어디였는지 고르면 자리는 지우고 가게 이름과 머문 시간만 남겨요. 고르지 않은 것은 7일 뒤 지워요.</li></ul>')+
    fold('no','모으지 않을 곳','<ul class="trkL"><li><span>'+(w?'내 직장은 저절로 빼요':'직장은 아직 몰라요')+'<small>집이나 직장에서 누르면 둘레 200m를 빼요'+(c.no.length?' · 빼 둔 곳 '+c.no.length+'곳':'')+'</small></span><button type="button" data-trkno>지금 있는 곳 빼기</button></li>'+(c.no.length?'<li><span></span><button type="button" data-trkno0>빼 둔 곳 비우기</button></li>':'')+'</ul>')+
    (p?fold('two','둘의 기록','<ul class="trkL"><li><span>모은 곳을 둘의 기록에 쓰기<small>'+(sh.me&&sh.peer?'둘 다 허용했어요. 쓰기를 눌러야 '+o.esc(p)+' 님에게 보여요':sh.me?o.esc(p)+' 님도 허용해야 쓸 수 있어요':'두 사람이 모두 허용해야 쓸 수 있어요')+'</small></span><button type="button" role="switch" aria-checked="'+sh.me+'" data-shk="trk" data-on="'+(sh.me?0:1)+'">'+(sh.me?'허용함':'허용하기')+'</button></li></ul>'):'')+'</section>'+
    '<footer><button type="button" class="mwG" data-trkgo>'+(live()?'오늘은 그만 모으기':'오늘 모으기 시작')+'</button></footer>';
  };
  draw();d.showModal();
  d.addEventListener('click',async e=>{
   const b=e.target.closest('button');if(!b||b.disabled)return;const A=b.dataset;
   if(A.trkm){if(A.trkm==='no'){if(live()&&!await o.ask('모으던 것을 지우고 끌까요?','끄기'))return;if(live())wipe();put({mode:'no'})}else put({mode:'app'});draw();paint()}
   else if('trkgo' in A){if(live()){d.close();end(true);return}b.disabled=true;if(await go()){d.close()}else b.disabled=false}
   else if('trkno' in A){b.disabled=true;try{const f=await read();if(!(f.acc<=BLUR))throw 0;put({no:[...conf().no,{la:+f.la.toFixed(4),ln:+f.ln.toFixed(4),r:200}].slice(-10)});if(live()){S={...S,cur:null,out:null,L:S.L.filter(v=>far(v,f)>200)};save()}o.toast('여기서는 모으지 않을게요')}catch(x){o.toast(x?.code===1?'위치 권한이 꺼져 있어요':'위치를 정확히 찾지 못했어요. 잠시 뒤 다시 눌러 주세요.')}draw()}
   else if('trkno0' in A){put({no:[]});draw()}
   else if(A.shk){await o.setShare(b);if(d.isConnected)draw()}
   else if(A.trkr){write(A.trkr,d)}
   else if(A.trkd){if(!await o.ask(A.trkd==='all'?'모은 곳을 모두 지울까요?\n되돌릴 수 없어요.':dayT(A.trkd)+'에 모은 곳을 지울까요?\n되돌릴 수 없어요.','삭제'))return;o.set('hc-trk-kept',A.trkd==='all'?[]:keep().filter(v=>v.d!==A.trkd));draw();paint()}
  })
 }
 // 둘의 기록에 쓰는 것은 두 사람이 모두 허용했을 때만. 쓰는 창을 채워 줄 뿐이고 저장은 본인이 누른다. 머문 시각은 넣지 않는다.
 function write(day,d){
  const p=o.pair(),s=p?o.share():null;if(p&&!(s.me&&s.peer)){o.toast('두 사람이 모두 허용해야 쓸 수 있어요');if(!d)open();return}
  const L=(days(keep()).find(v=>v[0]===day)||[])[1];if(!L)return;d?.close();o.rec(L.map(v=>({k:v.c,p:v.p,n:v.n,t:'',g:[],...(v.c==='stay'?{h:true}:{})})),day)
 }
 // 머문 자리마다 어디였는지 본인이 고른다. 이 기기가 이미 아는 곳(코스, 기록)을 먼저 보이고, 카카오에는 누를 때만 묻는다.
 function pick(){
  if(!S?.L.length)return;const day=dayOf(S.on),list=new Map(),d=box('어디였나요?');
  const same=(a,b)=>!!a&&!!b&&a.name===b.name&&a.id===b.id,rest=(G,x)=>G.L.filter(y=>!same(x,y));
  const draw=()=>{
   const n=S.L.filter(v=>PK.get(v.a)).length;
   d.innerHTML='<header><h2>어디였나요?</h2><button type="button" data-trkx aria-label="닫기">×</button></header><ul class="trkV">'+S.L.map((v,i)=>{
    const G=list.get(v.a)||{L:o.known([v.la,v.ln])},x=PK.get(v.a),q=x||guess(G.L,v),L=rest(G,q);list.set(v.a,G);
    return '<li data-i="'+i+'"><h3>'+span(v.a,v.b)+'<small>'+long(v.b-v.a)+'</small></h3><div class="trkQ">'+
     (q?'<b>'+o.esc(q.name)+'</b><button type="button" data-trky aria-pressed="'+!!x+'">'+(x?'맞아요 ✓':'맞아요')+'</button><button type="button" data-trkm2 aria-expanded="'+!!G.more+'">'+(G.more?'접기':'다른 곳')+'</button>'
      :G.st==='wait'?'<b class="non" role="status">찾는 중</b>':'<b class="non">'+(G.st==='no'?'가까운 가게를 찾지 못했어요':'어디였는지 몰라요')+'</b><button type="button" data-trkf>직접 찾기</button>')+'</div>'+
     (q&&G.more?(L.length?'<div class="trkC">'+L.map(y=>'<button type="button" data-trkp="'+G.L.indexOf(y)+'">'+o.esc(y.name)+'</button>').join('')+'</div>':'')+
      '<div class="trkB">'+(!G.st?'<button type="button" data-trkn>가까운 가게 보기</button>':'')+(G.st==='wait'?'<button type="button" disabled>찾는 중</button>':'')+'<button type="button" data-trkf>직접 찾기</button><button type="button" data-trkz>지우기</button></div>'+(!G.st?'<p class="trkN">가까운 가게 보기를 누르면 이 자리만 이름 없이 카카오에 보내요</p>':''):'')+'</li>'}).join('')+'</ul>'+
    '<footer>'+(!n&&S.L.some(v=>{const G=list.get(v.a);return !G.st&&!G.L.length})?'<button type="button" class="mwG" data-trkn="all">가까운 가게 보기</button><p>머문 자리만 이름 없이 카카오에 보내 찾아요</p>'
     :'<button type="button" class="mwG" data-trkok'+(n?'':' disabled')+'>'+(n?n+'곳 남기기':'맞는 곳을 눌러 주세요')+'</button>'+(n&&n<S.L.length?'<p>고르지 않은 곳은 지워요</p>':''))+(n?'':'<button type="button" class="trkW" data-trkw>남기지 않기</button>')+'</footer>'
  };
  draw();d.showModal();
  d.addEventListener('click',async e=>{
   const b=e.target.closest('button'),v=S?.L[+b?.closest('[data-i]')?.dataset.i];if(!b||!S)return;const A=b.dataset,G=v&&list.get(v.a);
   if(A.trkp){PK.set(v.a,G.L[+A.trkp]);G.more=false;draw()}
   else if('trky' in A){if(PK.get(v.a))PK.delete(v.a);else PK.set(v.a,guess(G.L,v));draw()}
   else if('trkm2' in A){G.more=!G.more;draw()}
   else if('trkn' in A){
    const L=A.trkn==='all'?S.L.filter(y=>{const g=list.get(y.a);return !g.st&&!g.L.length}):[v];for(const y of L)list.get(y.a).st='wait';draw();
    await Promise.all(L.map(async y=>{const g=list.get(y.a);try{const N=await o.near([y.la,y.ln]);g.L=[...g.L,...N.filter(q=>!g.L.some(z=>z.name===q.name))];g.st=N.length?'ok':'no'}catch{g.st='no'}}));if(d.isConnected&&S)draw()}
   else if('trkw' in A){if(!await o.ask('머문 곳을 모두 지울까요?','지우기'))return;wipe();d.close()}
   else if('trkf' in A)o.find([v.la,v.ln],x=>{if(!G.L.some(y=>same(x,y)))G.L=[...G.L,x];PK.set(v.a,x);G.more=false;if(d.isConnected)draw()});
   else if('trkz' in A){if(!await o.ask('이 자리를 지울까요?','지우기'))return;S={...S,L:S.L.filter(y=>y!==v)};PK.delete(v.a);if(!S.L.length){wipe();d.close();return}save();draw()}
   else if('trkok' in A){
    const K=S.L.filter(y=>PK.get(y.a)).map(y=>row(y,PK.get(y.a),day));if(!K.length)return;
    o.set('hc-trk-kept',[...keep(),...K].slice(-200));wipe();d.close();const p=o.pair(),s=p?o.share():null;
    o.toast('남겼어요. 다음 코스부터 반영해요',!p||s.me&&s.peer?['기록 쓰기','data-trk="rec"']:null)
   }
  })
 }
 // 오늘의 코스를 보고 있을 때 하루에 한 번만 묻는다. 세 번 물어도 답이 없거나 한 번 껐으면 더 묻지 않는다(마이에서 켠다).
 let near=()=>false;const hush=()=>{card?.remove();card=null};
 doc.addEventListener('click',()=>{if(card)setTimeout(()=>{if(card&&!near())hush()},60)});
 function ask(today,here){
  near=here;const c=conf(),day=dayOf(Date.now()),Q=c.ask||{};
  if(card){if(!today||!here())hush();return}
  if(!geo||!today||S||c.mode==='no'||Q.d===day||Q.n>2||ask.t)return;
  ask.t=setTimeout(()=>{ask.t=0;if(S||card||!here()||doc.querySelector('dialog[open]'))return;
   put({ask:{d:day,n:(Q.n||0)+1}});card=doc.createElement('div');card.id='trkAsk';card.setAttribute('role','region');card.setAttribute('aria-label','다녀온 곳 모으기');
   card.innerHTML='<b>오늘 다녀온 곳, 기억해 둘까요?</b><p>앱을 보는 동안만 내 위치를 써요<button type="button" data-trk="more">자세히</button></p><div><button type="button" data-trk="not">다음에</button><button type="button" data-trk="yes">기억하기</button></div>';doc.body.append(card)},1200)
 }
 // 끝난 뒤 고를 것이 남았을 때만 데이트 화면에 한 줄이 선다.
 const line=()=>S?.done?'<button type="button" class="trkGo" data-trk="pick"><span>머문 '+S.L.length+'곳, 어디였나요?</span><em>고르기</em></button>':'';
 const my=ic=>'<button type="button" class="myr" data-trk="set">'+ic+'<span>다녀온 곳 모으기<small>'+(live()?'오늘 모으는 중':conf().mode==='app'?'앱을 켠 동안만':'쓰지 않아요')+'</small></span><b class="mGo" aria-hidden="true"></b></button>';
 doc.addEventListener('click',async e=>{const k=e.target.closest?.('[data-trk]')?.dataset.trk;if(!k)return;
  if(k==='now')now();else if(k==='set')open();else if(k==='more'){hush();open(true)}else if(k==='not')hush();else if(k==='yes'){e.target.closest('button').disabled=true;const ok=await go();hush();if(ok){put({ask:{}});o.toast('기억할게요. 왼쪽 아래 작은 그림에서 끌 수 있어요')}}else if(k==='stop'){doc.querySelector('.trkD')?.close();end(true)}else if(k==='pick')pick();else if(k==='rec')write(days(keep())[0]?.[0])});
 // 보이지 않는 동안 멈췄던 자리는 다시 보일 때 바로 한 번 읽어 잇는다.
 doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)tick()});
 let hab=null,habK='';
 const habit=()=>{const K=keep(),k=K.length+'|'+(K.at(-1)?.d||'');if(k!==habK){habK=k;hab=K.length?learn(K):null}return hab};
 setTimeout(run);
 return {line,ask,my,habit,names:()=>keep().map(v=>v.n),key:()=>{habit();return habK}}
}
return {step,start,stop,over,dayOf,clock,span,long,row,days,learn,guess,far,view}
});

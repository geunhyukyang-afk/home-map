// 지난 추억 펼치기. 옛 사진을 한꺼번에 고르면 적은 것 없이 날짜와 지도로 펼친다. 모두 이 휴대전화 안에서만 하고 아무 데도 보내지 않는다.
// 지도도 밖에서 받지 않는다. 앱이 이미 가진 시군구 자리(towns)를 옅은 점으로 깔고 그 위에 다닌 곳을 찍는다.
// PastUI.open({files, towns:[{n,ll}], avoid, today, day}) · day(날짜, 그날 파일들)를 주면 날마다 "남기기"가 생긴다. 주지 않으면 보기만 한다.
(root=>{
const X=':not(#_):not(#__):not(#___)';
const CSS='.ptD{width:100%;max-width:480px;height:100%;max-height:none;margin:0 auto;padding:0;border:0;background:#fff;color:#243048;word-break:keep-all}.ptX{display:flex;flex-direction:column;height:100%}'+
'html .ptD .ptX>header'+X+'{position:static;display:flex;align-items:center;flex:none;height:56px;padding:0 8px;border:0;background:#fff;box-shadow:none;backdrop-filter:none}.ptX>header b{flex:1;padding-right:44px;text-align:center;font-size:17px;font-weight:700}'+
'html .ptD button'+X+'{min-width:0;margin:0;border:0;box-shadow:none;font-family:inherit;letter-spacing:-.01em;cursor:pointer}html .ptD header button'+X+'{width:44px;height:44px;padding:0;background:none;color:#243048;font-size:28px!important;font-weight:300;line-height:1}'+
'.ptB{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:0 20px 32px}html .ptD .ptH'+X+'{margin:12px 0 4px;font-size:26px!important;font-weight:800;line-height:1.3;letter-spacing:-.03em}.ptS{margin:0;font-size:15px;color:#667085}'+
'.ptM{display:block;width:calc(100% + 40px);height:300px;margin:16px -20px 0;background:#FBF7F4}'+
'html .ptD .ptB h3'+X+'{margin:32px 0 0;font-size:20px!important;font-weight:800}.ptY{padding:16px 0 0;content-visibility:auto;contain-intrinsic-size:auto 150px}.ptT{display:flex;align-items:center;justify-content:space-between;min-height:32px;font-size:16px;font-weight:700}.ptT small{margin-left:8px;font-size:13px;font-weight:500;color:#667085}html .ptD .ptT button'+X+'{min-height:44px;padding:0 4px;background:none;color:#A83A16;font-size:14px!important;font-weight:700}'+
'.ptP{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:8px}.ptP span{position:relative;display:block;aspect-ratio:1;overflow:hidden;border-radius:10px;background:#F3F0ED}.ptP img{display:block;width:100%;height:100%;object-fit:cover}.ptP em{position:absolute;inset:0;display:grid;place-items:center;background:rgba(36,48,72,.45);color:#fff;font-style:normal;font-size:18px;font-weight:700}html .ptD .ptP em'+X+'{color:#fff}.ptP.one{grid-template-columns:1fr}.ptP.one span{aspect-ratio:4/3}.ptP.two{grid-template-columns:1fr 1fr}'+
'.ptA{margin-top:24px;padding:16px;border-radius:16px;background:#FFF1EC}.ptA>b{font-size:17px;color:#A83A16}.ptX>footer{flex:none;padding:10px 20px calc(12px + env(safe-area-inset-bottom));border-top:1px solid #F1EFED}.ptX>footer p{margin:0 0 8px;text-align:center;font-size:13px;color:#667085}html .ptD footer label'+X+'{display:grid;place-items:center;height:52px;border-radius:14px;background:#C9431F;color:#fff;font-size:16px!important;font-weight:700;cursor:pointer}.ptX>footer input{position:absolute;opacity:0;width:1px;height:1px}.ptW{padding:120px 0;text-align:center}.ptW b{display:block;font-size:40px;font-weight:800;letter-spacing:-.03em}.ptW p{margin:4px 0 0;font-size:16px;color:#667085}';
const num=n=>String(n).replace(/\B(?=(\d{3})+$)/g,',');
const md=k=>{const d=new Date(k+'T00:00:00Z');return d.getUTCMonth()+1+'월 '+d.getUTCDate()+'일 '+'일월화수목금토'[d.getUTCDay()]+'요일'};
function map(c,spots,towns){
 const w=c.clientWidth,h=c.clientHeight,k=Math.min(2,devicePixelRatio||1),g=c.getContext('2d');c.width=w*k;c.height=h*k;g.scale(k,k);
 let a=Math.min(...spots.map(s=>s.ll[0])),b=Math.max(...spots.map(s=>s.ll[0])),l=Math.min(...spots.map(s=>s.ll[1])),r=Math.max(...spots.map(s=>s.ll[1]));
 const x=Math.cos((a+b)/2*Math.PI/180),z=Math.min((w-72)/Math.max((r-l)*x,.05),(h-72)/Math.max(b-a,.05)),pt=p=>[w/2+(p[1]-(l+r)/2)*x*z,h/2-(p[0]-(a+b)/2)*z];
 const near=towns.map(t=>({t,p:pt(t.ll)})).filter(({p})=>p[0]>-20&&p[0]<w+20&&p[1]>-20&&p[1]<h+20),big=near.length<=40,S=spots.map(s=>({s,p:pt(s.ll)}));
 g.fillStyle='#DCD5CF';if(!big)for(const {p} of near){g.beginPath();g.arc(p[0],p[1],2,0,7);g.fill()}
 // 이름은 서로 겹치지 않게, 화면 안에 다 들어오는 것만 적는다.
 const put=[];g.font='500 12px Pretendard,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#98A0AC';
 if(big)for(const {t,p} of near){const m=g.measureText(t.n).width/2+4;if(p[0]-m<0||p[0]+m>w||p[1]<10||p[1]>h-10||put.some(q=>Math.abs(q.x-p[0])<q.m+m&&Math.abs(q.y-p[1])<16))continue;put.push({x:p[0],y:p[1],m});g.fillText(t.n,p[0],p[1])}
 for(const {s,p} of S){g.beginPath();g.arc(p[0],p[1],Math.min(16,7+Math.sqrt(s.n)*1.6),0,7);g.fillStyle='rgba(232,85,47,.2)';g.fill()}
 for(const {p} of S){g.beginPath();g.arc(p[0],p[1],4,0,7);g.fillStyle='#E8552F';g.fill()}
}
async function open({files=[],towns=[],avoid=[],today,day=null}={}){
 const B=root.Been,F=[],seen=new Set(),url=new Map(),d=document.createElement('dialog');let shots=[],shut=false,P=null,job=0;
 if(!document.getElementById('ptCss')){const s=document.createElement('style');s.id='ptCss';s.textContent=CSS;document.head.append(s)}
 d.className='ptD';d.setAttribute('aria-label','지난 추억');
 // 작은 그림은 화면에 들어올 때만, 한 번에 두 장씩 만든다. 큰 사진을 모두 펴면 휴대전화가 멈춘다.
 const line=[];let run=0;
 const pump=()=>{while(run<2&&line.length&&!shut){const im=line.shift(),i=+im.dataset.i;if(!im.isConnected||im.src)continue;run++;
  (async()=>{if(!url.has(i)){const w=im.parentNode.clientWidth>200?640:320,b=await createImageBitmap(F[i]),k=Math.min(1,w/Math.min(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);c.getContext('2d').drawImage(b,0,0,c.width,c.height);b.close();
   const o=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.75));c.width=0;if(shut||!o)return;url.set(i,URL.createObjectURL(o))}im.src=url.get(i)})().catch(()=>{}).finally(()=>{run--;pump()})}};
 // 빨리 넘기면 지나간 그림은 만들지 않고, 지금 보이는 것부터 만든다.
 let eye=null;
 const watch=()=>{eye=new IntersectionObserver(L=>{for(const e of L){const at=line.indexOf(e.target);if(at>=0)line.splice(at,1);if(e.isIntersecting&&!e.target.src)line.push(e.target)}pump()},{root:d.querySelector('.ptB'),rootMargin:'400px'});d.querySelectorAll('img[data-i]').forEach(i=>eye.observe(i))};
 const pics=L=>{const n=L.length,m=n===1?1:n===2||n===4?n:n<6?3:6;return '<div class="ptP'+(n===1?' one':n===2||n===4?' two':'')+'">'+L.slice(0,m).map((i,j)=>'<span><img data-i="'+i+'" alt="">'+(j===m-1&&n>m?'<em>+'+(n-m)+'</em>':'')+'</span>').join('')+'</div>'};
 const block=x=>{const c=x.stops.filter(s=>s.ll).length;return '<section class="ptY"><div class="ptT"><span>'+md(x.day)+'<small>'+(c>1?c+'곳 · ':'')+x.shots.length+'장</small></span>'+(day?'<button type="button" data-day="'+x.day+'">남기기</button>':'')+'</div>'+pics(x.shots)+'</section>'};
 const head='<div class="ptX"><header><button type="button" data-x aria-label="닫기">×</button><b>지난 추억</b></header><div class="ptB">';
 const wait=(n,m)=>{let b=d.querySelector('.ptW b');if(!b){d.innerHTML=head+'<div class="ptW" role="status"><b></b><p>사진을 펼치고 있어요</p></div></div></div>';b=d.querySelector('.ptW b')}b.textContent=num(n)+' / '+num(m)};
 const draw=()=>{eye?.disconnect();line.length=0;
  const y0=P.from.slice(0,4),y1=P.days[0]?.day.slice(0,4),ago=P.ago&&P.days.find(x=>x.day===P.ago.day);let y='',H='';
  for(const x of P.days){const v=x.day.slice(0,4);if(v!==y){y=v;H+='<h3>'+v+'년</h3>'}H+=block(x)}
  d.innerHTML=head+(P.days.length?'<h2 class="ptH">'+(y0===y1?y0:y0+'~'+y1)+'년<br>추억이 남은 '+num(P.days.length)+'일</h2>':'<h2 class="ptH">날짜를 알 수 없는 사진이에요</h2>')+'<p class="ptS">사진 '+num(P.photos)+'장'+(P.spots.length?' · 다닌 곳 '+num(P.spots.length)+'곳':'')+'</p>'+
   (P.spots.length?'<canvas class="ptM" role="img" aria-label="다닌 곳 지도"></canvas>':'')+(ago?'<div class="ptA"><b>'+P.ago.years+'년 전 오늘</b>'+pics(ago.shots)+'</div>':'')+H+
   (P.loose.length?'<h3>날짜를 모르는 사진</h3><section class="ptY">'+pics(P.loose)+'</section>':'')+'</div><footer><p>아직 저장 전이에요. 원본 사진은 그대로예요.</p><label>사진 더 고르기<input type="file" accept="image/*" multiple></label></footer></div>';
  const c=d.querySelector('.ptM');if(c)map(c,P.spots,towns);watch()};
 const add=async L=>{
  const me=++job,N=[...L].filter(f=>{const k=f.name+'|'+f.size+'|'+f.lastModified;return !seen.has(k)&&seen.add(k)});if(!N.length)return;
  const base=F.length;F.push(...N);let t=0;wait(0,N.length);
  const S=await B.readShots(N,{live:()=>!shut,tick:(n,m)=>{const now=performance.now();if(n===m||now-t>80){t=now;if(!shut&&me===job)wait(n,m)}}});if(shut)return;
  shots=shots.concat(S.map(s=>({...s,i:s.i+base})));if(me!==job)return;P=B.past(shots,{avoid,...(today?{today}:{})});draw()};
 d.onclose=()=>{shut=true;eye?.disconnect();url.forEach(u=>URL.revokeObjectURL(u));F.length=0;d.remove()};
 d.addEventListener('change',e=>{if(e.target.type==='file'){const L=[...e.target.files];if(L.length)add(L)}});
 d.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if('x' in b.dataset)d.close();else if(b.dataset.day){const x=P.days.find(v=>v.day===b.dataset.day);day(x.day,x.shots.map(i=>F[i]))}});
 document.body.append(d);d.showModal();await add(files)
}
root.PastUI={open};
})(window);

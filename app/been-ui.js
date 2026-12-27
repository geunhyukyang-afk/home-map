// "여기 맞을까요?" 화면. 고른 사진과 짜 둔 코스로 다녀온 코스를 채운다. 셈은 been.js가 하고 여기서는 그리기만 한다.
// BeenUI.open({files, plan, known, avoid, share, allowed, ask, search, done})
//  files 고른 사진(원본 파일) · plan 짜 둔 코스 [{c,id,name,lat,lng,w,ll,h,tm}] · known 전에 갔거나 찜한 카카오 번호 · avoid 집과 직장의 자리
//  allowed 전에 허락했는지 · ask() 처음 한 번 물어 참이나 거짓 · search(자리,반경) 둘레의 가게를 찾아 주는 함수. 뭉갠 자리만 넘긴다.
//  done([{day, stops, mine}]) 날마다 하나. stops[].g는 files의 차례 번호다. mine은 서버에 보내지 말고 이 휴대전화에만 둔다.
(root=>{
const KIND={food:'맛집',cafe:'카페',date:'나들이',stay:'숙소',pin:'찍은 곳',own:'직접 쓴 곳',etc:'장소'};
const X=':not(#_):not(#__):not(#___)';
const CSS='.bnD{width:100%;max-width:480px;height:100%;max-height:none;margin:0 auto;padding:0;border:0;background:#fff;color:#243048;word-break:keep-all}.bnD::backdrop{background:rgba(36,48,72,.4)}'+
'.bnX{display:flex;flex-direction:column;height:100%}html .bnD header'+X+'{position:static;border:0;background:#fff;box-shadow:none;backdrop-filter:none}.bnX>header{display:flex;align-items:center;flex:none;height:56px;padding:0 8px}.bnX>header b{flex:1;padding-right:44px;text-align:center;font-size:17px;font-weight:700}'+
'.bnB{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:0 20px 24px}.bnB h2{margin:20px 0 4px;font-size:15px;font-weight:700;color:#667085}.bnB ol{list-style:none;margin:0;padding:0}.bnB li{padding:16px 0}.bnB li+li{border-top:1px solid #F1EFED}'+
'.bnP{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 -20px 12px;padding:0 20px}.bnP img{flex:none;width:88px;height:88px;border-radius:12px;object-fit:cover;background:#F3F3F2}'+
'.bnQ{display:flex;align-items:center;gap:12px;min-height:44px}.bnQ>i{flex:none;display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#243048;color:#fff;font-style:normal;font-size:14px;font-weight:800}.bnQ>div{flex:1;min-width:0}'+
'html .bnD .bnQ b'+X+'{display:block;font-size:17px!important;font-weight:700;line-height:1.35;overflow-wrap:anywhere}html .bnD .bnQ small'+X+'{display:block;margin-top:2px;font-size:13px!important;color:#667085}'+
'html .bnD button'+X+'{min-width:0;margin:0;border:0;box-shadow:none;font-family:inherit;letter-spacing:-.01em;cursor:pointer}html .bnD header button'+X+'{width:44px;height:44px;padding:0;background:none;color:#243048;font-size:28px!important;font-weight:300;line-height:1}'+
'html .bnD .bnNo'+X+'{flex:none;min-height:44px;padding:0 4px;background:none;color:#667085;font-size:14px!important;font-weight:600}'+
'.bnC{margin:4px 0 0 40px}html .bnD .bnC button'+X+'{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:48px;padding:8px 0;background:none;color:#243048;text-align:left;font-size:16px!important;font-weight:600}.bnC button small{flex:none;font-size:13px;font-weight:500;color:#667085}'+
'html .bnD .bnC input'+X+'{width:100%;height:44px;min-height:44px;margin:0;padding:0;border:0;border-bottom:1px solid #E3E0DD;border-radius:0;background:none;box-shadow:none;color:#243048;font:inherit;font-size:16px!important}'+
'.bnX>footer{flex:none;padding:10px 20px calc(12px + env(safe-area-inset-bottom));border-top:1px solid #F1EFED}html .bnD footer button'+X+'{width:100%;height:52px;border-radius:14px;background:#C9431F;color:#fff;font-size:16px!important;font-weight:700}html .bnD footer button'+X+':disabled{opacity:.45}.bnW{padding:48px 0;text-align:center;font-size:16px;color:#667085}';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const when=t=>{const d=new Date(t+9*3600000),h=d.getUTCHours(),m=d.getUTCMinutes();return (h<12?'오전 ':'오후 ')+(h%12||12)+'시'+(m?' '+m+'분':'')};
const dayName=k=>{const [,m,d]=k.split('-');return +m+'월 '+ +d+'일'};
const okOf=s=>s.id?{c:s.c,id:s.id,h:s.h}:{c:s.c,w:s.w||s.name||'',ll:s.ll,h:s.h};
const nameOf=s=>s.name||s.w||KIND[s.c]||'들른 곳';

async function open({files=[],plan=[],known=[],avoid=[],share=false,allowed=false,ask=async()=>false,search=null,done=()=>{}}={}){
 const B=root.Been,F=[...files],url=F.map(f=>URL.createObjectURL(f)),d=document.createElement('dialog');let D=null,shut=false;
 if(!document.getElementById('bnCss')){const s=document.createElement('style');s.id='bnCss';s.textContent=CSS;document.head.append(s)}
 d.className='bnD';d.setAttribute('aria-label','다녀온 코스');
 const all=()=>D.flatMap(x=>x.rows);
 // 어디인지 모르는 사진은 아직 사진이 없는 코스의 곳 가운데서 고를 수 있다.
 const offer=r=>r.shots.length?r.list.concat(all().filter(x=>x!==r&&x.step&&x.ok&&!x.shots.length)):r.list;
 const row=(r,i)=>{const list=r.ok?[]:offer(r);
  const st=r.stop,q=r.ok?'<b>'+esc(r.name)+(r.asked||r.step&&!r.shots.length?'':' 맞을까요?')+'</b>':'<b>'+(list.length?'어디였어요?':'어디에 갔나요?')+'</b>';
  const sub=[st?.from?when(st.from):'',r.ok&&KIND[r.ok.c]&&r.name!==KIND[r.ok.c]?KIND[r.ok.c]:''].filter(Boolean).join(' · ');
  return '<li data-r="'+all().indexOf(r)+'">'+(r.shots.length?'<div class="bnP">'+r.shots.map(j=>'<img alt="고른 사진 '+(j+1)+'" src="'+url[j]+'">').join('')+'</div>':'')+
   '<div class="bnQ"><i aria-hidden="true">'+(i+1)+'</i><div>'+q+(sub?'<small>'+sub+'</small>':'')+'</div>'+(r.ok?'<button type="button" class="bnNo" data-no aria-label="'+esc(r.name)+(r.asked?' 바꾸기':' 아니에요')+'">'+(r.asked?'바꾸기':r.step&&!r.shots.length?'안 갔어요':'아니에요')+'</button>':r.shots.length?'':'<button type="button" class="bnNo" data-drop>빼기</button>')+'</div>'+
   (r.ok?'':'<div class="bnC">'+list.map((x,k)=>'<button type="button" data-pick="'+k+'">'+esc(x.step?x.name:nameOf(x))+'<small>'+esc(String(x.catShort||'').split(',')[0]||KIND[x.group||(x.step||x).c]||'')+'</small></button>').join('')+'<input data-w autocomplete="off" aria-label="'+(i+1)+'번째 들른 곳 이름" placeholder="'+(list.length?'다른 곳이면 적어 주세요':'이름을 적어 주세요')+'" value="'+esc(r.w)+'"></div>')+'</li>'};
 const draw=t=>{const y=d.querySelector('.bnB')?.scrollTop||0,L=D?all():[],word=L.some(r=>!r.ok)?'이대로 남기기':L.every(r=>r.step&&!r.shots.length)?'다 다녀왔어요':L.some(r=>!r.asked)?'모두 맞아요':'남기기';
  d.innerHTML='<div class="bnX"><header><button type="button" data-x aria-label="닫기">×</button><b>다녀온 코스</b></header><div class="bnB">'+(t?'<p class="bnW" role="status">'+t+'</p>':D.map(x=>(D.length>1&&x.day?'<h2>'+dayName(x.day)+'</h2>':'')+'<ol>'+x.rows.map(row).join('')+'</ol>').join(''))+'</div>'+
   (t?'':'<footer><button type="button" data-ok'+(L.length?'':' disabled')+'>'+word+'</button></footer>')+'</div>';
  d.querySelector('.bnB').scrollTop=y};
 d.onclose=()=>{shut=true;url.forEach(u=>URL.revokeObjectURL(u));d.remove()};
 d.addEventListener('input',e=>{if('w' in e.target.dataset)all()[e.target.closest('[data-r]').dataset.r].w=e.target.value});
 d.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;if('x' in b.dataset){d.close();return}
  if('ok' in b.dataset){
   const out=D.map(x=>({day:x.day,...B.toStops(x.rows.map(r=>({ok:r.ok||(r.w.trim()?{c:'own',w:r.w}:null),shots:r.shots})),{share})})).filter(x=>x.stops.length);
   d.close();if(out.length)done(out);return}
  const r=all()[b.closest('[data-r]').dataset.r],gone=()=>{for(const x of D)x.rows=x.rows.filter(y=>y!==r)};
  if('no' in b.dataset){
   if(r.step&&!r.shots.length)gone();
   else{r.list=(r.all||[]).filter(x=>r.asked||nameOf(x)!==r.name);r.ok=null;r.name=''}
  }else if('drop' in b.dataset)gone();
  else if('pick' in b.dataset){const x=offer(r)[b.dataset.pick];if(x.step){x.shots=r.shots;x.stop=r.stop;x.asked=true;gone()}else{r.ok={c:x.group,id:x.id,loc:true};r.name=nameOf(x);r.asked=true}}
  draw()});
 document.body.append(d);d.showModal();draw(F.length?'사진을 보고 있어요':'코스를 펴고 있어요');
 const {days,loose}=B.groupDays(await B.readShots(F));if(shut)return;
 // 짜 둔 코스는 가장 늦은 날에 맞춘다.
 if(plan.length&&!days.length)days.push({day:'',stops:[]});
 D=days.map((x,i)=>({day:x.day,rows:(plan.length&&i===days.length-1?B.planRows(plan,x.stops):x.stops.map(stop=>({stop,step:null}))).map(({stop,step})=>({stop,step,shots:stop?.shots||[],ok:step?okOf(step):null,name:step?nameOf(step):'',all:[],list:[],w:'',asked:false}))}));
 if(loose.length)(D.at(-1)||D[D.push({day:'',rows:[]})-1]).rows.push({stop:null,step:null,shots:loose,ok:null,name:'',all:[],list:[],w:'',asked:false});
 const need=all().filter(r=>!r.step&&B.mayLook(r.stop,avoid));
 if(need.length&&search&&(allowed||await ask())){
  if(shut)return;draw('어디였는지 찾고 있어요');
  await Promise.all(need.map(async r=>{let near=[];try{near=await search(B.sendPoint(r.stop.ll),B.RADIUS)||[]}catch{}
   const g=B.guess(r.stop,{near,known,avoid});r.all=r.list=g.list;
   if(g.how==='sure'){const x=g.list[0];r.ok={c:x.group,id:x.id,loc:true};r.name=x.name}}));
 }
 if(!shut)draw()
}
root.BeenUI={open};
})(window);

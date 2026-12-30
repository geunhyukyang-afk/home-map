/* notice */
(()=>{
const NX=window.NX;if(!NX){console.error('notice: 본문 연결(NX)이 없어요');return}
const {$,esc,store,mk,dated,row,hm,kmLL,aCm,hearts,inRg,aClass,toast}=NX;
const SLOT=window.SLOT,XAFTER=window.XAFTER;
const add=(k,f)=>{(SLOT[k]=SLOT[k]||[]).push(f)};
const enc=encodeURIComponent,okLL=a=>a&&Array.isArray(a.ll)&&a.ll[0]>32&&a.ll[0]<40&&a.ll[1]>124&&a.ll[1]<132;

/* ───────── 1. 청약: 검색 · 구분 · 책갈피 · 종합순 · 카드 보기 ───────── */
let nSec='전체',nQ='',nView=store.get('hc-x-nview','list');
window.X_nMore=()=>({sec:nSec,view:nView});window.X_nQuery=()=>nQ;
const fav=id=>mk(NX.me,id).i==='yes';
const annStep=x=>x.s.find(([k])=>k.includes('발표'));
const flat=s=>String(s).replace(/\s/g,'').toLowerCase();
window.X_beginUpcoming=()=>{
 clearTimeout(qT);nQ='';nSec='전체';
 if($('x-nqi'))$('x-nqi').value=''
};
window.X_nFilter=x=>{
  if(nQ&&!flat([x.t,x.reg,x.ty,x.ag].join(' ')).includes(flat(nQ)))return false;
  if(nSec==='관심')return fav(x.id);
  if(nSec==='발표일')return dated(x)&&!!annStep(x);
  return true};
window.X_savedNotices=()=>nSec==='관심';
window.X_nLive=x=>nSec==='발표일'?true:NX.next(x).t!=='종료';
const dot=d=>(d.slice(0,4)!==NX.TODAY.slice(0,4)?d.slice(2,4)+'.':'')+d.slice(5).replace('-','.');
window.X_nLab=x=>{if(nSec!=='발표일')return null;const a=annStep(x);if(!a)return null;const d=a[2]||a[1];return d<NX.TODAY?{t:'발표 지남 · '+dot(a[1]),c:''}:{t:(a[1]===NX.TODAY?'오늘 발표':'발표 '+dot(a[1])),c:a[1]===NX.TODAY?'hot':'go'}};
// 종합순: 본문의 청약 등급(cgr)을 그대로 쓴다. 멀면(60분 초과) 본문 표시와 같이 한 단계 낮춰 본다.
const gKey=x=>{let g=null,c=null;try{g=NX.cgr(x);c=NX.cmOK(w=>NX.cmt(x,w))[2]}catch(e){}if(!g)return -20;if(g[0]==='제외')return -30;return c&&c.mx>60?Math.min(g[2],3):g[2]};
window.X_nByResult=()=>nSec==='발표일';
window.X_nSort=(live,mode)=>{
  if(nSec==='발표일'&&mode==='end'){const k=x=>{const d=annStep(x)[1];return d>=NX.TODAY?'0'+d:'1'+(99999999-+d.replace(/-/g,''))};live.sort((a,b)=>k(a)<k(b)?-1:k(a)>k(b)?1:0)}
  if(mode==='grade'){const m=new Map(live.map(x=>[x,gKey(x)]));live.sort((a,b)=>m.get(b)-m.get(a))}};
// 공고 자료에 있는 시도. 전국 순서를 그대로 쓴다.
const SIDOS=['서울','경기','인천','부산','대구','광주','대전','울산','세종','강원','충북','충남','전북','전남','경북','경남','제주'];
const sidoOf=r=>SIDOS.find(s=>s===r||r.startsWith(s+' ')||s==='경기'&&r.startsWith('경기'))||'경기';
const sidosOf=x=>[...new Set(String(x.reg).split('·').map(r=>sidoOf(r.trim())))];
window.X_nReg=()=>{const has=new Set(NX.D.flatMap(sidosOf)),L=SIDOS.filter(s=>has.has(s));return L};

const interest=id=>mk(NX.me,id).i||'';
const bookmarkLabel=(title,on)=>title+' 관심 공고 '+(on?'제외':'추가');
const bookmarkDown=new WeakMap();
function beginBookmark(e){
  const b=e.target.closest?.('#all button[data-xnbm]');
  if(b&&!b.disabled)bookmarkDown.set(b,b.dataset.interest)
}
document.addEventListener('pointerdown',beginBookmark,true);
document.addEventListener('keydown',e=>{
  if(!e.repeat&&(e.key==='Enter'||e.key===' '))beginBookmark(e)
},true);
function syncBookmark(b){
  const id=b.dataset.xnbm,on=fav(id);
  b.dataset.interest=interest(id);
  b.setAttribute('aria-pressed',String(on));
  b.setAttribute('aria-label',bookmarkLabel(b.dataset.noticeTitle,on));
  b.querySelector('svg')?.setAttribute('fill',on?'currentColor':'none')
}
const BM=(id,on,t)=>`<button class="x-nbm" data-xnbm="${esc(id)}" data-notice-title="${esc(t)}" data-interest="${esc(interest(id))}" aria-pressed="${on}" aria-label="${esc(bookmarkLabel(t,on))}"><svg width="20" height="20" viewBox="0 0 24 24" fill="${on?'currentColor':'none'}" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg></button>`;
// 직접 그린 예시 그림(실제 단지 모습이 아님)
function cityArt(seed){
  const [sky,haze,mountain,trees,wall,side,glass,accent]=[
   ['#619bc6','#ffe8c6','#8ab0ab','#44607a','#fff6df','#94a6ad','#4f7688','#ce7758'],
   ['#a78caa','#ffce98','#a58991','#504662','#fbd2b1','#866e83','#595775','#e49168'],
   ['#89c8da','#fffadb','#8fb0c2','#3f6283','#f5f4e8','#99b4b6','#396378','#6c969d']][seed%3];
  const id='xnsky'+seed;
  let s=`<svg aria-hidden="true" viewBox="0 0 520 224" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".8" stop-color="${haze}"/></linearGradient></defs><rect width="520" height="224" fill="url(#${id})"/><circle cx="${seed%2?417:309}" cy="51" r="25" fill="#fff6ce"/><path d="M0 164Q124 48 240 133Q323 92 402 132Q489 77 520 100V224H0" fill="${mountain}"/>`;
  for(let i=0;i<18;i++)s+=`<rect x="${i*31}" y="${119+(i*37)%38}" width="24" height="80" fill="#607a82" opacity=".42"/>`;
  for(const [x,y,w] of [[43,88,64],[126,55,63],[211,93,52],[270,103,58],[473,66,55],[329,seed%2?29:55,61],[401,seed%2?91:24,54]]){
    const top=y+(seed*13+x)%17;
    s+=`<g transform="translate(${x} ${top})"><path fill="${side}" d="M-18 7 0 0V210H-18Z"/><rect width="${w}" height="190" fill="${wall}"/><rect x="6" y="-5" width="${w-15}" height="6" fill="${wall}"/><rect x="${w-13}" width="8" height="178" fill="${accent}"/>`;
    for(let j=9;j<205-top;j+=10)s+=`<path d="M-15 ${j+5}l11 -4M4 ${j}h12m4 0h${w-36}" stroke="${j%30===9&&seed%2?'#ffe5a2':glass}" stroke-width="6"/>`;
    s+='</g>'}
  for(let i=0;i<39;i++)s+=`<circle cx="${i*14}" cy="${195+(i*23)%22}" r="${14+i%9}" fill="${i%3?trees:mountain}"/>`;
  return s+`<path fill="${trees}" d="M0 202Q260 183 520 209V224H0Z"/></svg>`}
const stepLine=x=>{if(nSec==='발표일'){const a=annStep(x);if(a)return a[0]+' · '+a[1].replace(/-/g,'.')}
  const st=NX.nextStep(x);return st?st[0]+' · '+st[1].replace(/-/g,'.')+(st[2]&&st[2]!==st[1]?' ~ '+dot(st[2]):''):''};
function card(x,i,labHTML,cgHTML,bare){const hero=i<2,sl=stepLine(x),one=bare?null:window.X_closedOne?.(x,labHTML);if(one)labHTML=one[1];
  return `<article class="x-nc${hero?' x-nc-h':''}">${hero?`<div class="x-nc-art">${cityArt(i+1)}<small>예시 그림</small></div>`:''}<button class="x-nc-b" data-open="${esc(x.id)}">${bare?'':one?one[0]:labHTML&&NX.entryBadge(x).includes(' later')?'':NX.entryBadge(x)}<span class="x-nc-m">${esc(x.ag)} · ${esc(x.ty)} · ${esc(x.reg)}</span><strong>${esc(x.t)}</strong>${sl?`<span class="x-nc-d">${esc(sl)}</span>`:''}<span class="x-nc-t">${labHTML}${cgHTML}</span></button>${BM(x.id,fav(x.id),x.t)}</article>`}
function topBar(){const el=$('x-all-top');if(!el)return;
  if(!el.firstChild)el.innerHTML=`<form class="x-nq" id="x-nq" role="search"><input id="x-nqi" type="search" enterkeyhint="search" autocomplete="off" aria-label="공고 찾기" placeholder="공고 이름이나 지역"><button type="button" id="x-ncond" data-hd="apmore" aria-haspopup="dialog">조건</button></form><div id="allPick"></div><div class="x-ninfo"><span id="x-ncnt" role="status"></span><button type="button" id="x-nclr">처음으로</button></div><p class="x-nhint" id="x-nhint" hidden></p>`;
  const sort=window.X_apSort(),n=(nSec!=='전체')+!!sort;
  $('allPick').innerHTML=nQ||nSec==='관심'?'':window.X_apBar();$('x-ncond').textContent='조건'+(n?' '+n:'');$('x-nclr').hidden=!n&&!nQ;
  const q=$('x-nqi');if(document.activeElement!==q&&q.value!==nQ)q.value=nQ}
window.X_nAfter=()=>{topBar();const all=$('all');if(!all)return;
  if(nSec==='발표일')all.querySelectorAll('.yr').forEach(e=>e.remove());
  const done=!!all.querySelector('.x-nrow,.x-nc');let i=0;
  // 본문은 같은 내용이면 다시 그리지 않는다 → 이미 꾸민 화면이면 책갈피 상태만 맞춘다
  if(done)all.querySelectorAll('.x-nbm').forEach(syncBookmark);
  const rows=done?[]:[...all.querySelectorAll('.row[data-open]')];
  for(const r of rows){const id=r.dataset.open,x=NX.D.find(d=>d.id===id);if(!x)continue;const inFold=!!r.closest('details,.x-npast');
    if(nView==='card'&&!inFold){const lab=r.querySelector(':scope>.lab'),cg=r.querySelector('.cg');const t=document.createElement('template');t.innerHTML=card(x,i++,lab?lab.outerHTML:'',cg?cg.outerHTML:'',r.hasAttribute('data-nod'));r.replaceWith(t.content)}
    else{const w=document.createElement('div');w.className='x-nrow';r.replaceWith(w);w.appendChild(r);w.insertAdjacentHTML('beforeend',BM(id,fav(id),x.t))}}
  all.classList.toggle('x-ncards',nView==='card');
  const hint=$('x-nhint');if(hint&&!nQ&&hint.hidden&&!NX.D.some(x=>x.id.startsWith('hm-'))){hint.hidden=false;hint.innerHTML='지금은 '+window.X_nReg().join('·')+' 공고만 담겨 있어요. 다른 지역은 <a href="https://www.applyhome.co.kr/" target="_blank" rel="noopener noreferrer">청약홈 ↗</a>에서 확인하세요.'}
  const N=all.querySelectorAll('.x-nrow,.x-nc').length;const c=$('x-ncnt');if(c){const t=[nQ?'모든 공고에서 찾은 '+N+'건':(nSec==='관심'?'관심 공고 ':nSec==='발표일'?'당첨 발표 ':'공고 ')+N+'건',window.X_apSort()].filter(Boolean).join(' · ');c.dataset.n=N;if(c.textContent!==t)c.textContent=t}
  const h=$('x-nhint');if(h){const m=nSec==='관심'&&!N?
   (NX.D.some(x=>fav(x.id))?'다른 이름으로 찾아보세요.':'책갈피를 누른 공고가 이곳에 모여요.'):
   nQ&&!N?`'${nQ}' 공고를 찾지 못했어요.`:'';h.textContent=m;h.hidden=!m}};
const reAll=()=>{try{const a=$('all');if(a)a.__lh=null;window.renderAll()}catch(e){console.error(e)}};
let qT=0;
document.addEventListener('click',e=>{
 if(e.target.closest('#x-nclr'))clearTimeout(qT)
},true);
document.addEventListener('input',e=>{if(e.target.id==='x-nqi'){clearTimeout(qT);const v=e.target.value.trim();qT=setTimeout(()=>{if(v!==nQ){nQ=v;reAll()}},250)}});
document.addEventListener('submit',e=>{if(e.target.id==='x-nq'){e.preventDefault();clearTimeout(qT);nQ=$('x-nqi').value.trim();$('x-nqi').blur();reAll()}
  else if(e.target.classList&&e.target.classList.contains('x-tripf')){e.preventDefault();saveTrip(e.target)}});
// 이번 주 화면 위: 관심 공고 모아 보기
function weekTop(){const el=$('x-week-top');if(!el)return;const F=NX.D.filter(x=>fav(x.id));
  if(!F.length){el.innerHTML='';return}
  const k='x-nfav';el.innerHTML=`<details class="x-nfav" data-k="${k}"${NX.OPEN.has(k)?' open':''}><summary>관심 공고 <small>${F.length}건</small></summary>${F.map(x=>row(x,NX.labOf(NX.next(x)))).join('')}</details>`}
window.X_refreshFavourites=weekTop;
XAFTER.push(()=>{try{weekTop()}catch(e){console.error(e)}});
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&/^x-(nfav|m-|rtw)/.test(d.dataset.k||'')){d.open?NX.OPEN.add(d.dataset.k):NX.OPEN.delete(d.dataset.k)}},true);

/* ───────── 2. 지도: 순위별 두 회사까지 걸리는 시간 · 길찾기 ───────── */
const TRIP=()=>store.get('hc-x-trip',{})||{};
const editorContext=()=>JSON.stringify(NX.WHO.map(w=>[w,tripContext(w)]));

const tripContext=w=>{
 const p=NX.PRO,wt=p?.wt?.[w];
 return JSON.stringify([p?.wlu?.[w]||null,wt?.in||'',wt?.out||'',wt?.days||''])
};
function tripCurrent(v,w){return v&&v.context===tripContext(w)&&!!NX.PRO?.wlu?.[w]&&Array.isArray(NX.CM.wloc?.[w])}

const kPt=(n,ll)=>enc(String(n).replace(/[,/]/g,' ').slice(0,14))+','+ll[0]+','+ll[1];
const kMap=a=>`https://map.kakao.com/link/${okLL(a)?'map/'+kPt(a.n,a.ll):'search/'+enc((a.rg||'')+' '+a.n)}`;
const nMap=a=>`https://map.naver.com/p/search/${enc([a.rg,a.jb,a.n].filter(Boolean).join(' '))}`;
const nVisit=(s,d,byCar)=>{
 const q=new URLSearchParams({slat:s.ll[0],slng:s.ll[1],sname:s.n,dlat:d.ll[0],dlng:d.ll[1],dname:d.n,appname:location.origin});
 return 'nmap://route/'+(byCar?'car':'public')+'?'+q.toString().replaceAll('+','%20')
};
let visitMode=null;
const visitByCar=()=>visitMode?visitMode==='car':[1,2].includes(store.get('hc-cars',NX.PRO?.cars));
document.addEventListener('change',e=>{
 if(!e.target.matches('#p-apt [data-visit-mode]'))return;
 visitMode=e.target.value;
 reApt();
 document.querySelector('#p-apt [data-visit-mode]')?.focus({preventScroll:true})
});
const A=(u,t)=>`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t}</a>`;
const mapLinks=a=>`<div class="x-lk">${A(kMap(a),'카카오맵')}${A(nMap(a),'네이버 지도')}</div>`;
function whoLine(a,w){const o=NX.CM.wloc?.[w],c=aCm(a,w),record=TRIP()[a.id]?.[w],my=tripCurrent(record,w)?record:null;
  if(!NX.seeW(w))return `<div class="x-mw"><span><b>${esc(w)} 회사</b><small>직장 비공개</small></span></div>`;
  if(!Array.isArray(o))return `<div class="x-mw"><span><b>${NX.solo?'':esc(w)+' '}회사</b><small>직장 위치 확인 안 됨 · 마이에서 정확한 위치를 선택하세요</small></span></div>`;
  const sl='';
  const t=c?`차 ${hm(c.car)}${c.ev?' · 퇴근 '+hm(c.ev):''}${c.pt!=null?' · 대중교통 '+hm(c.pt):''}`:'경로 확인 안 됨';
  const src=c?c.source:'';
  const mine=my?`<small class="x-mine">직접 확인 · ${[my.car?'차 출근 '+hm(my.car):'',my.ev?'차 퇴근 '+hm(my.ev):'',my.pt?'대중교통 '+hm(my.pt):'',my.km?'길 따라 '+my.km+'km':''].filter(Boolean).join(' · ')}</small>`:'';
  const by=m=>`https://map.kakao.com/link/by/${m}/${kPt(a.n,a.ll)}/${kPt('회사',o)}`;
  return `<div class="x-mw"><span><b>${NX.solo?'':esc(w)+' '}회사</b><em>${t}</em><small>${[src,sl].filter(Boolean).join(' · ')}</small>${mine}</span>${okLL(a)?`<span class="x-mwl">${A(by('car'),'차량 경로')}${A(by('traffic'),'대중교통')}</span>`:''}</div>`}
function cmCard(a,i,pre,unit){const W=NX.crew,k='x-m-'+pre+a.id;
  const sum=W.map(w=>{const c=Array.isArray(NX.CM.wloc?.[w])?aCm(a,w):null;return `${NX.solo?'회사까지':esc(w)} ${!NX.seeW(w)?'비공개':c?'차 '+hm(c.car):'미설정'}`}).join(' · ');
  return `<details class="x-mc" data-k="${esc(k)}"${NX.OPEN.has(k)?' open':''}><summary><i>${i+1}</i><span><b>${esc(a.n)}</b><small>${sum}</small></span></summary><div class="x-mcb"><p class="x-mrg">${i+1}${unit} · ${esc(rgT(a))}</p>${W.map(w=>whoLine(a,w)).join('')}<div class="x-mft">${mapLinks(a)}<button class="x-go" data-apt="${esc(a.id)}">단지 자세히 ›</button></div></div></details>`}
add('map-bottom',L=>{const APT=NX.APT;let T=recApts();if(!T.length)return '';
  const any=NX.WHO.some(w=>NX.seeW(w)&&Array.isArray(NX.CM.wloc?.[w]));
  return `<h3 class="h3b">추천 순위 · ${NX.solo?'회사까지':'두 회사까지'} <small>${T.length}곳</small></h3>${any?'':'<p class="nt" style="margin:0 0 8px">마이에서 직장 위치를 입력하면 회사까지 길찾기를 할 수 있어요.</p>'}<div class="x-ml">${T.map((a,i)=>cmCard(a,i,'r','위')).join('')}</div><p class="nt" style="margin-top:8px">줄을 누르면 출근 시간과 길찾기가 열려요 · 차량 경로·대중교통을 누를 때만 단지와 회사 위치가 카카오맵으로 넘어가요</p>`});

/* ───────── 3. 임장: 자동 구성 · 시작 단지 · 구간 길찾기 ───────── */
let pendingVisits=store.get('hc-autoTrip',null)==null&&NX.RT.length>0;
let autoTrip=store.get('hc-autoTrip',!pendingVisits)===true,startAt=store.get('hc-startAt',''),tripEdit=false;
const favApts=()=>NX.APT.filter(a=>hearts(a.id).length&&(okLL(a)||!a.ll)).sort((a,b)=>hearts(b.id).length-hearts(a.id).length);
const recApts=()=>{try{return NX.PRO?NX.recTop(NX.APT.filter(inRg).map(a=>({a,c:aClass(a)}))).map(x=>x.a).filter(a=>okLL(a)||!a.ll):[]}catch(e){return []}};
let autoSrc='';
const automaticVisits=()=>{
 const saved=favApts(),choices=saved.length?saved:recApts().slice(0,3);
 return {ids:choices.slice(0,6).map(a=>a.id),source:saved.length?'찜한 집':choices.length?'추천 집':''}
};
const visitKeys=['hc-rt','hc-startAt','hc-autoTrip'];
function visitSnapshot(){
 try{return visitKeys.map(k=>localStorage.getItem(k))}catch{return null}
}
let visitVersion=visitSnapshot();
let visitNotice=null;
window.X_restoreVisitNotice=(section,active)=>{
 if(!active){visitNotice=null;return}
 if(!visitNotice)return;
 const {selector,el}=visitNotice;
 const target=section.querySelector(selector)||section.querySelector('.chips');
 if(target)(target.closest('.x-leg,.x-rtt')||target).after(el)
};
function visitError(button,conflict){
 const msg=conflict?'저장된 코스가 바뀌었어요. 새로고침 후 다시 확인해 주세요.':'코스를 저장하지 못했어요. 기기 저장 공간과 권한을 확인한 뒤 다시 눌러 주세요.';
 if(!button?.isConnected){toast(msg);return false}
 document.querySelectorAll('#p-apt .visitError').forEach(el=>el.remove());
 const el=document.createElement('p');
 el.className='visitError';el.setAttribute('role','alert');el.textContent=msg;
 const key=['data-rt','data-xrt','data-xrtstart','data-share'].find(name=>button.hasAttribute(name));
 const scope=button.closest('.x-leg,.x-rtp,.chips');
 if(key)visitNotice={el,selector:(scope?'.'+scope.classList[0]+' ':'')+'['+key+'="'+CSS.escape(button.getAttribute(key))+'"]'};
 (button.closest('.x-leg,.x-rtt')||button).after(el);
 const box=el.getBoundingClientRect();
 if(box.top<80||box.bottom>innerHeight-85)el.scrollIntoView({block:'center'});
 return false
}
function visitCurrent(button){
 const actual=visitSnapshot();
 if(!actual||!visitVersion)return visitError(button,false);
 return sameVisits(actual,visitVersion)||visitError(button,true)
}
function persistVisits(button,changes){
 if(!visitCurrent(button))return false;
 const before=visitVersion,expected=before.slice(),written=[];
 try{
  for(const [key,v] of Object.entries(changes)){
   const i=visitKeys.indexOf(key);
   expected[i]=JSON.stringify(v);
   if(before[i]===expected[i])continue;
   localStorage.setItem(key,expected[i]);
   written.push(i);
  }
  if(!sameVisits(visitSnapshot()||[],expected))throw Error('visit mismatch');
  visitNotice=null;visitVersion=expected;
  return true
 }catch{
  for(const i of written.reverse()){
   const k=visitKeys[i];
   try{
    if(localStorage.getItem(k)!==expected[i])continue;
    if(before[i]===null)localStorage.removeItem(k);else localStorage.setItem(k,before[i])
   }catch{}
  }
  const now=visitSnapshot();
  return visitError(button,now&&!sameVisits(before,now))
 }
}
window.X_manualVisits=(button,ids)=>{
 const changes={'hc-rt':ids,'hc-autoTrip':false};
 const first=ids.includes(startAt)?startAt:'';
 if(first!==startAt)changes['hc-startAt']=first;
 if(!persistVisits(button,changes))return false;
 autoTrip=false;pendingVisits=false;startAt=first;NX.RT=ids;
 return true
};
window.X_shareCurrent=visitCurrent;
const sameVisits=(a,b)=>a.length===b.length&&a.every((id,i)=>id===b[i]);
window.X_rtPre=()=>{
 if(!autoTrip)return;
 const plan=automaticVisits();
 autoSrc=plan.source;
 if(!sameVisits(plan.ids,NX.RT))NX.RT=plan.ids;
 // A partial favorites list is not a reason to erase the user's saved start.
 if(window.XW.heartStatus())return;
 const cleanup={};
 if(startAt&&!plan.ids.includes(startAt)){startAt='';cleanup['hc-startAt']=''}
 if(store.get('hc-autoTrip',null)===true&&store.get('hc-rt',[])?.length)cleanup['hc-rt']=[];
 if(Object.keys(cleanup).length)persistVisits(null,cleanup)
};
window.X_rtPending=()=>pendingVisits;
window.X_rtAuto=()=>autoTrip;
// 추천 순서에 하루에 돌기 어려운 먼 집이 있는지. 화면 위 안내가 아래 표시와 다른 말을 하지 않게 한다.
window.X_rtFar=()=>{const L=NX.RT.map(id=>NX.APT.find(a=>a.id===id)).filter(a=>a?.ll),k=window.X_fdEnv?.kmLL;return !!k&&L.some((a,i)=>i&&k(L[i-1].ll,a.ll)>=50)};
window.X_rtOrder=A=>[...A.filter(a=>a.id===startAt),...A.filter(a=>a.id!==startAt)];
add('route-bottom',()=>{const APT=NX.APT,get=id=>APT.find(a=>a.id===id),RT=NX.RT||[];
  const all=RT.map(get).filter(Boolean),O=window.X_rtOrder(all.filter(a=>a.ll)),W=all.filter(a=>!a.ll);

  const pool=[...new Map([...favApts(),...recApts().slice(0,10),...RT.map(get).filter(Boolean)].map(a=>[a.id,a])).values()];
  const st=startAt&&O.length&&O[0].id===startAt;
  const head=`<h3 class="h3b">방문 순서 <small>${pendingVisits?'이전 기록 ':autoTrip?autoSrc+' ':''}${O.length+W.length}곳</small></h3>
   <div class="x-rtt">${autoTrip?'':'<button data-xrt="auto">순서 추천받기</button>'}<button data-xrt="edit" aria-expanded="${tripEdit}">집 변경</button>${st?'<button data-xrt="nostart">시작 단지 자동으로</button>':''}${O.length>1?`<label>이동 수단 <select data-visit-mode aria-label="단지 간 이동 수단"><option value="public"${visitByCar()?'':' selected'}>대중교통</option><option value="car"${visitByCar()?' selected':''}>자동차</option></select></label>`:''}</div>
   ${tripEdit?`<div class="x-rtp">${pool.length?pool.map(a=>`<button data-rt="${esc(a.id)}" aria-pressed="${RT.includes(a.id)}">${RT.includes(a.id)?'✓ ':''}${esc(a.n)} · ${esc((a.rg||'').split(' ').slice(0,2).join(' '))}</button>`).join(''):'<p class="nt">찜하거나 추천받은 단지가 아직 없어요.</p>'}<p class="nt">6곳까지 고를 수 있어요</p></div>`:''}`;
  // 지도 위치를 모르는 집도 빠뜨리지 않는다. 방문 순서는 정할 수 없어 끝에 따로 두고 주소로 지도를 연다.
  const waits=W.length?`<p class="x-rts">지도 위치 확인 전 ${W.length}곳 · 순서는 주소를 보고 정하세요</p><div class="x-legs">${W.map(a=>`<div class="x-leg"><i>?</i><div><b>${esc(a.n)}</b><small>${esc(rgT(a))} ${esc(a.jb||'')}</small><div class="x-lk"><button data-path="check" data-from="${esc(a.id)}">방문 체크리스트</button>${A('https://map.kakao.com/link/search/'+enc([rgT(a),a.jb].filter(Boolean).join(' ')),'주소로 카카오맵')}${A(nMap(a),'네이버 지도')}${tripEdit?`<button data-rt="${esc(a.id)}">제외</button>`:''}</div></div></div>`).join('')}</div>`:'';
  if(!O.length&&W.length)return head+waits;
  // 고른 집이 없으면 고르는 칸이 이미 위에 있다. 제목과 단추를 한 번 더 보이지 않는다.
  if(!O.length)return !autoTrip&&automaticVisits().ids.length?'<button type="button" class="routeGo" data-xrt="auto">순서 추천받기</button>':'';
  const byCar=visitByCar();
  // 하루에 돌기 어려운 먼 집을 한 줄로 이어 붙이지 않게, 멀면 나눠 가라고 알린다. 직선거리는 먼 집을 가릴 때만 쓰고 적지 않는다
  const FAR_KM=50,kmLL=window.X_fdEnv.kmLL;
  const legs=O.map((a,i)=>{const u=i?`https://map.kakao.com/link/by/${byCar?'car':'traffic'}/${kPt(O[i-1].n,O[i-1].ll)}/${kPt(a.n,a.ll)}`:`https://map.kakao.com/link/to/${kPt(a.n,a.ll)}`;
    return `<div class="x-leg"><i>${i+1}</i><div><b>${esc(a.n)}</b><small>${esc(rgT(a))}${i?'':' · '+(st?'내가 고른 출발지':'첫 방문')}</small>${i?'<small>앞 집에서 '+window.X_road.tag(O[i-1].n,O[i-1].ll,a.n,a.ll,false)+(kmLL(O[i-1].ll,a.ll)>=FAR_KM?' · <span class="nb x-far">다른 날 추천</span>':'')+'</small>':''}<div class="x-lk">${A(u,'카카오맵 길찾기')}${i?A(nVisit(O[i-1],a,byCar),'네이버 길찾기'):A(nMap(a),'네이버 지도')}<button data-path="check" data-from="${esc(a.id)}">체크리스트</button>${tripEdit?`${i?`<button data-xrtstart="${esc(a.id)}">여기서 출발</button>`:''}<button data-rt="${esc(a.id)}">제외</button>`:''}</div></div></div>`}).join('');
  const k='x-rtw';
  const about=[O.length>1||W.length?'':'한 곳만 골랐어요',st?'시작 단지를 직접 골랐어요':''].filter(Boolean).join(' · ');
  return head+`${about?'<p class="x-rts">'+about+'</p>':''}<div class="x-legs">${legs}</div>${O.length>1&&window.X_road.can()&&!window.X_road.on()?'<div class="tripAsk"><p>집과 직장, 적어 둔 동네의 위치만 카카오에 보내 실제 시간을 계산해요.</p><button type="button" class="goRide mainGo" data-tripon>집 사이 이동 시간 보기</button></div>':''}${waits}
   <details class="x-rtw allc" data-k="${k}"${NX.OPEN.has(k)?' open':''}><summary>방문할 집별 출근 시간 <small>${NX.solo?'회사까지':'두 회사까지'}</small></summary><div class="x-ml">${O.map((a,i)=>cmCard(a,i,'t','번째 방문')).join('')}</div></details>
   <p class="nt" style="margin-top:8px">${O.length>1&&window.X_road.on()?'집 사이는 지금 차로 갈 때예요. ':''}대중교통 시간은 길찾기에서 확인하세요.</p>`});
const reApt=()=>{try{window.X_fdEnv.renderApt()}catch(e){console.error(e)}};
/* ───────── 길찾기로 확인한 시간 입력하기(단지 상세 · 이 기기에만) ───────── */
add('sheet-area',a=>{if(!a||!a.id||!NX.WHO)return '';const T=TRIP()[a.id]||{};const F=[['car','차 출근(분)'],['ev','차 퇴근(분)'],['pt','대중교통(분)'],['km','길 따라(㎞)']];
  return `<details class="x-trip more"><summary>길찾기로 확인한 시간 입력하기</summary><form class="x-tripf" data-context="${esc(editorContext())}" data-id="${esc(a.id)}"><p class="nt">직접 확인한 시간은 이 기기에만 기록해요. 직장이나 출근 조건이 다르면 이전 기록으로 표시해요. 추천 순위에는 반영하지 않아요.</p>${NX.WHO.map((w,i)=>{const past=T[w],v=tripCurrent(past,w)?past:{},t=NX.PRO?.wt?.[w]||{};return `<fieldset><legend>${esc(w)}${t.in?' · 출근 '+esc(t.in):''}${t.out?' · 퇴근 '+esc(t.out):''}</legend>${past&&past!==v?`<p class="nt">이전 기록 · 조건 재확인 필요<br>${F.filter(([k])=>Number.isFinite(past[k])).map(([k,l])=>l+' '+Number(past[k])).join(' · ')}</p><label class="pastTrip"><input type="checkbox" name="remove${i}">이전 기록 삭제</label>`:''}${F.map(([k,l])=>`<label>${l}<input type="number" inputmode="decimal" step="${k==='km'?'0.1':'1'}" min="0" max="1440" name="${k+i}" value="${Number(v[k])||''}"></label>`).join('')}</fieldset>`}).join('')}<button class="btn">적어 두기</button></form></details>`});
function saveTrip(f){
 if(f.dataset.context!==editorContext()){
  document.activeElement?.blur();X_fdEnv.aSheet();
  const box=document.querySelector('#sheet .x-trip');
  if(box){box.open=true;const msg=box.querySelector('.nt');msg.textContent='출근 조건이 바뀌어 저장하지 않았어요. 새 조건을 확인하고 다시 입력하세요.';msg.setAttribute('role','alert');msg.scrollIntoView({block:'center'})}
  return
 }
 if(!f.reportValidity())return;
 const id=f.dataset.id,all=TRIP(),cur={};const fd=new FormData(f);
  NX.WHO.forEach((w,i)=>{const v={};for(const k of ['car','ev','pt','km']){const n=+fd.get(k+i);if(n>0&&n<=1440)v[k]=k==='km'?Math.round(n*10)/10:Math.round(n)}if(Object.keys(v).length)cur[w]={...v,context:tripContext(w)};else if(!fd.has('remove'+i)&&all[id]?.[w]&&!tripCurrent(all[id][w],w))cur[w]=all[id][w]});
  if(Object.keys(cur).length)all[id]=cur;else delete all[id];try{localStorage.setItem('hc-x-trip',JSON.stringify(all))}catch{toast('기기에 저장하지 못했어요');return}if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();X_fdEnv.aSheet();const box=document.querySelector('#sheet .x-trip');if(box)box.open=true;
 toast(Object.keys(cur).length?'기기 기록을 저장했어요':'적어 둔 시간을 지웠어요')}

/* ───────── 눌림 처리 ───────── */
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;const ds=b.dataset;
  if(ds.xnbm){
    e.preventDefault();
    const id=ds.xnbm,pressed=bookmarkDown.get(b);
    bookmarkDown.delete(b);
    if(!NX.me||!window.hcOwnsDevice?.()){toast('로그인 상태를 확인해 주세요.');return}
    const seen=b.dataset.interest,yes=seen==='yes';
    if(!b.isConnected||seen!==interest(id)||(pressed!==undefined&&pressed!==seen)||yes!==(b.getAttribute('aria-pressed')==='true')){
      window.renderAll();
      toast('관심 상태가 바뀌었어요. 확인 후 다시 눌러 주세요.');
      return
    }
    if(await window.X_fdEnv.saveMine(id,{i:yes?'':'yes'},b)&&fav(id)!==yes)
      toast(yes?'관심 공고에서 뺐어요':'관심 공고에 담았어요')
  }
  else if(ds.xnsec){nSec=ds.xnsec;reAll();window.X_drawHD()}
  else if(ds.xnview){nView=ds.xnview;store.set('hc-x-nview',nView);reAll();window.X_drawHD()}
  else if(b.id==='x-nclr'){nQ='';nSec='전체';window.X_apReset();const q=$('x-nqi');if(q)q.value='';reAll()}
  else if(ds.xrt==='keep'&&pendingVisits){
   if(window.X_manualVisits(b,NX.RT))reApt()
  }
  else if(ds.xrt==='auto'){
   if(!autoTrip&&!automaticVisits().ids.length){toast('자동 후보가 없어 선택한 방문할 집을 유지했어요');return}
   if(!persistVisits(b,{'hc-autoTrip':true,'hc-startAt':'','hc-rt':[]}))return;
   autoTrip=true;pendingVisits=false;startAt='';tripEdit=false;reApt();
   toast(NX.RT.length?'코스를 다시 짰어요':'찜한 집이나 추천 단지가 아직 없어요')
  }
  else if(ds.xrt==='edit'){tripEdit=!tripEdit;reApt()}
  else if(ds.xrt==='nostart'||ds.xrtstart){
   const next=ds.xrtstart||'';
   if(next&&!NX.RT.includes(next))return;
   if(persistVisits(b,{'hc-startAt':next})){startAt=next;reApt()}
  }
});
})();


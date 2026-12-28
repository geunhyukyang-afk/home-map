/* budget */
/* 묶음 budget — 예상 집값 상한 · 둘의 맞춤 추천 · 부대비용 내역 · 우리 집 상담
   저장: 이 기기 전용 localStorage 'hc-fit' (PRO 는 건드리지 않는다) */
(()=>{
'use strict';
const G=window.XBG,{store,esc,toast,kr,$,MO,aq,aKB,aKBs,aClass,aCash,buyCost,mpay,rsvSum,payCap,tenRisk,cmb,aCm,recTop,renderApt,aSheet,calc2,quote,APT}=G;   // 본문은 묶음 괄호 안이라 patch 로 내놓은 창구로 쓴다
const KEY='hc-fit';
const LABELS=['출퇴근','월 부담','면적','역 접근성','준공 연도'];
const NUMKEYS=['limit0','limit1','reserve','child','debt','ceiling','cap','shock','saving'];
const MAXV={limit0:240,limit1:240,shock:10};
const N=v=>{const n=Number(v);return Number.isFinite(n)&&n>0?n:0};
const has=v=>v!==undefined&&v!==null&&v!=='';
const show=n=>Number(n)>0?kr(n):'0원';

/* ── 저장 ── */
let FC=null;
const F=()=>{if(FC)return FC;const f=store.get(KEY,null);FC=f&&typeof f==='object'&&!Array.isArray(f)?f:{};return FC};
function saveFit(f){
  if(window.hcOwnsDevice&&!window.hcOwnsDevice())return false;
  try{localStorage.setItem(KEY,JSON.stringify(f))}catch(e){toast('저장 공간이 부족해요');return false}
  if(f?.ratings)tunedVotes.delete(f.ratings);
  FC=f;G.TOPIDS=[];return true;
}
window.addEventListener('storage',e=>{
  if(e.storageArea!==localStorage||(e.key!==null&&e.key!==KEY))return;
  FC=null;
  if(window.hcOwnsDevice?.()){G.TOPIDS=[];G.refreshFit()}
});

/* ── 본문 계산에 끼우는 값 (맞춤 조건이 꺼져 있고 기존 대출·상담 한도가 비어 있으면 아무것도 바꾸지 않는다) ── */
// 소득 심사에서 빼는 기존 대출 월 원리금(만원)
window.XB_DEBT=()=>window.NODEBT?0:N(F().debt);
// 종류를 적은 대출. 이 기기에만 저장하고 서버로 보내지 않는다.
const debtList=()=>{const L=F().debts;return Array.isArray(L)?L.filter(d=>d&&HMLoan.DEBT[d.k]):[]};
// 한 달에 실제로 내는 돈. 생활비와 월 상환 여력에 쓴다.
const debtPaid=()=>Math.round(N(F().debt)+window.XB_DEBTS().reduce((s,d)=>s+HMLoan.debtMonth(d).paid,0));
// 한도 미입력(null)과 이번 달 추가 대출 여력 소진(0)을 구분한다.
function extraReserve(){const f=F();return f.active?N(f.reserve):0}
function monthlyBudget(pc){
  const f=F(),cap=f.active?N(f.cap):0,debt=debtPaid(),child=f.active?N(f.child):0;
  const limit=pc?.src?(cap?Math.min(pc.v,cap):pc.v):cap||null;
  return {cap,debt,child,limit,available:limit==null?null:Math.max(0,limit-debt-child)}
}
function calcReason(){
  const bank=F().ceiling;
  if(has(bank)&&!N(bank))return '은행 상담 한도가 0원이라 대출을 제외했어요.';
  const pc=G.PRO?G.payRule():null;
  if(pc?.src==='계산'&&pc.v===0)return '생활비와 여유 자금을 빼면 매달 갚을 여유가 없어 대출을 뺐어요.';
  if(monthlyBudget(pc).available===0)return '매달 낼 수 있는 금액을 이미 모두 사용하고 있어요.';
  return ''
}
function calcLimitHTML(b){
  const f=F(),m=MO(),bank=has(f.ceiling)?N(f.ceiling):null;
  if(m.payZero===true&&m.pay===0)return '';
  const {cap,debt,child,limit,available}=monthlyBudget(G.PRO?G.payRule():null);
  const parts=[];
  if(limit&&(cap||debt||child)){
    parts.push('월 상한 '+show(limit)+(debt?' − 갚고 있는 대출 '+show(debt):'')+(child?' − 추가 부담 '+show(child):''))
  }
  if(bank!=null)parts.push('은행 상담 한도 '+show(bank));
  if(!parts.length)return '';
  const title=bank===0||available===0?'대출 없이 계산해요':available==null?'은행 상담 한도 적용':'신규 대출 월 '+(b?'상환':'이자')+' 한도 '+show(available)+' 원';
  return '<div class="calcLimit"><b>'+title+'</b><span>'+parts.join(' · ')+'</span></div>'
}
// 은행에서 직접 상담받은 한도가 있으면 그보다 많이 빌리지 않는다
window.XB_LN=l=>{
  const c=F().ceiling;if(!has(c)||!l||l.why)return l;
  const C=Math.max(0,Number(c)||0);if(l.amt<=C)return l;
  return {...l,amt:C,pay:Math.round(mpay(C,l.r,360)),by:'상담 한도'};
};
window.hcCalcExtras=()=>{const f=F();return `<div class="xb-grid xb-cin"><label class="pf"><span class="pfl">전용면적 (㎡ · 선택)</span><input data-xbc="calcAr" inputmode="decimal" autocomplete="off" value="${esc(has(f.calcAr)?f.calcAr:'')}" placeholder="예: 59"></label><label class="pf"><span class="pfl">갚고 있는 대출에 매달 내는 돈 (만원)</span><input data-xbc="debt" inputmode="numeric" autocomplete="off" value="${esc(has(f.debt)?f.debt:'')}" placeholder="없으면 비워 두세요" aria-describedby="debtScope"><small id="debtScope">추천할 때도 이 금액을 빼고 계산해요</small></label></div>`};
window.XB_AR=()=>{const v=N(F().calcAr);return v||null};

/* ── 맞춤 점수 ── */
const clip=n=>Math.min(1,Math.max(0,n));
function fitVector(a,c){
  const t=cmb(w=>aCm(a,w)),pay=c.q.best.pay||0;
  return [0,1].map(i=>[
    !t||t.o[i]==null||t.o[i][1]==null?0:clip(1-t.o[i][1]/90),
    clip(1-pay/300),
    clip((a.ar||0)/110),
    a.w==null?0:clip(1-a.w/30),
    a.yr?clip(1-(G.now.getFullYear()-a.yr)/50):0]);
}
// Calibrate only from explicit ratings. One example is withheld per prediction.
const tunedVotes=new WeakMap();
function ratingExamples(votes,i){
 // Only the saved snapshot is stable across evaluations. Drafts may be edited in place.
 if(votes!==FC?.ratings)tunedVotes.delete(votes);
 let cache=tunedVotes.get(votes);
 if(!cache){cache=new Map();tunedVotes.set(votes,cache)}
 if(!cache.has(i)){
   const rows=[];
   for(const [key,pair] of Object.entries(votes)){
     const e=pair?.[i];
     if(e&&[1,-1].includes(e.vote)&&Array.isArray(e.vec)&&e.vec.length===5&&
       e.vec.every(x=>Number.isFinite(x)&&x>=0&&x<=1))rows.push({key,vote:e.vote,vec:e.vec})
   }
   cache.set(i,rows)
 }
 return cache.get(i)
}
function checkedFocus(votes,i,skipRoad){
 if(!votes||typeof votes!=='object')return -1;
 const rows=ratingExamples(votes,i),cache=tunedVotes.get(votes);
 const key=i+':'+!!skipRoad;
 if(cache.has(key))return cache.get(key);
 const samples=rows.slice(-40);
 const good=samples.filter(e=>e.vote===1).length;
 let best=-1;
 if(good>=3&&samples.length-good>=3&&samples.length>=8){
   const errors=focus=>{
     let pos=0,neg=0;
     for(let j=0;j<samples.length;j++){
       const e=samples[j],prediction=similarVotes(samples,e.key,e.vec,skipRoad,focus).score;
       const loss=(prediction-e.vote)**2;
       if(e.vote===1)pos+=loss;else neg+=loss
     }
     return [pos/good,neg/(samples.length-good)]
   };
   const base=errors(-1);
   let limit=base[0]+base[1]-.02;
   for(let k=skipRoad?1:0;k<5;k++){
     if((k===0||k>=3)&&samples.some(e=>!e.vec[k]))continue;
     const loss=errors(k);
     if(loss[0]<=base[0]&&loss[1]<=base[1]&&loss[0]+loss[1]<limit){
       limit=loss[0]+loss[1];best=k
     }
   }
 }
 cache.set(key,best);
 return best
}
function preference(votes,id,i,vec,skipRoad){
 if(!votes||typeof votes!=='object')return {score:0,used:0};
 const focus=votes[id]?.[i]?-1:checkedFocus(votes,i,skipRoad);
 const trusted=(focus===0||focus>=3)&&!vec[focus]?-1:focus;
 return similarVotes(ratingExamples(votes,i),id,vec,skipRoad,trusted)
}
function similarVotes(samples,hold,vec,skipRoad,focus){
 const examples=[];
 for(const e of samples){
   const key=e.key;if(key===hold)continue;
   let sum=0,n=0,valid=0;
   for(let j=0;j<5;j++){
     if(j===0&&(skipRoad||!e.vec[j]||!vec[j]))continue;
     const v=e.vec[j];if(!Number.isFinite(v)||v<0||v>1||!Number.isFinite(vec[j]))continue;
     const scale=j===focus?3:1;
     sum+=scale*(v-vec[j])**2;n+=scale;valid++
   }
   if(valid<3)continue;
   const w=Math.exp(-8*sum/n);
   if(w>=.15)examples.push({w,vote:e.vote,key})
 }
 const top=examples.sort((a,b)=>b.w-a.w||a.key.localeCompare(b.key)).slice(0,Math.min(24,Math.ceil(2*Math.sqrt(examples.length))));
 const weight=top.reduce((sum,x)=>sum+x.w,0);
 return {score:top.reduce((sum,x)=>sum+x.w*x.vote,0)/(weight+4),used:top.length}
}
function fitResult(a,c){
  const s=F(),f=s.active?s:{},votes=s.ratings||{},direct=votes[a.id]||[],v=fitVector(a,c),cb=cmb(w=>aCm(a,w));
  const evidence=[];
  const scores=v.map((vec,i)=>{
    let k=Math.min(4,Math.max(0,Math.round(Number(f['pref'+i])||0)));
    const skip=G.PRO?.noJob?.[G.WHO[i]]===true;
    if(skip&&k===0)k=1;
    const signal=preference(votes,a.id,i,vec,skip);evidence.push(signal.used);
    const explicit=direct[i]?.vote;
    return 60*vec[k]+12*signal.score+20*([1,-1].includes(explicit)?explicit:0)
  });
  const limits=[0,1].filter(i=>!G.PRO?.noJob?.[G.WHO[i]]&&N(f['limit'+i])&&(!cb||cb.o[i]==null||cb.o[i][1]==null||cb.o[i][1]>N(f['limit'+i])));
  return {direct,evidence,cb,limits,...fitBudget(c),score:Math.min(...scores)*.65+(scores[0]+scores[1])*.175};
}
function fitBudget(c){
  const s=F(),f=s.active?s:{};
  const o=c.q.best,extra=N(f.reserve),gap=aCash()-rsvSum()-extra-o.need;
  const stress=N(f.shock)?Math.round(window.X_repay(o.amt||0,(o.r||0)+N(f.shock))):o.pay||0;
  // 월 한도를 따로 정하지 않았으면 은행 심사가 한도다. 소득을 아는 사람은 확인된 것으로 본다.
  const budget=monthlyBudget(G.payRule()),limit=budget.limit??(payCap().n?Infinity:0);
  const burden=stress+budget.child+budget.debt;
  const limitKnown=limit>0||(budget.limit===0&&o.cashOnly===true);
  const caution=gap<0||(limitKnown&&burden>limit);
  return {gap,stress,burden,limit,limitKnown,caution};
}
function passesBudget(c){
  const f=F();
  if(!f.active||!f.safe)return true;
  const {caution,limitKnown}=fitBudget(c);
  return !caution&&limitKnown;
}
// 추천 순서: 본문이 정한 순서(자금 단계 → 출퇴근·종합 하한 → 점수)는 그대로 두고, 종합순일 때만 같은 단계 안에서 다시 줄 세운다
window.XB_SORT=R=>{
  const f=F();if(!f.active||!G.PRO)return R;
  let rows=R.map((x,i)=>({...x,fit:fitResult(x.a,x.c),_i:i})).filter(x=>!x.fit.limits.length&&(!f.safe||(!x.fit.caution&&x.fit.limitKnown)));
  if(G.AW==='bal')rows.sort((x,y)=>(x.g-y.g)||(x.ct-y.ct)||(Number(x.fit.caution)-Number(y.fit.caution))||(y.fit.score-x.fit.score)||(x._i-y._i));
  return rows;
};

/* ── 예상 집값 상한 ── */
function bankIncome(){
  const inc=G.PRO.inc||{},vals=G.WHO.map(w=>Number(inc[w])||0);
  return !window.X_joint()?Math.max(0,...vals):vals.reduce((x,y)=>x+y,0);
}
function budgetCase(first,reg,home,P0){
  window.XB_FIRST=first;
  try{
    const ar=home?home.ar:59,K=home?aKB(home):0;
    const evaluate=p=>aq(p,home?K:p,aCash(),reg,false,ar).best;
    const price=home?P0:G.aMax(aCash(),reg,ar);
    return {price,o:price?evaluate(price):null,cost:price?buyCost(price,ar,first,false,reg).sum:0};
  }finally{window.XB_FIRST=null}
}
const OPEN={};
const op=k=>OPEN[k]?' open':'';
function budgetBody(home,c){
  const m=MO(),f=F(),debt=debtPaid(),reserve=rsvSum()+(f.active?N(f.reserve):0),inc=bankIncome(),tr=tenRisk()[0];
  const zone=home?HMLoan.zone(home.sg):G.calcZone(),reg=home||zone;
  const cases=[true,false].map(first=>budgetCase(first,reg,home,c?c.P:0));
  const sec=({price,o,cost},i)=>{
    const mine=!!m.first===!i;
    if(!price||!o)return `<section class="xb-case${mine?' cur':''}"><b>${i?'일반 구입':'생애최초'}${mine?'<em>지금 설정</em>':''}</b><span>지금 조건으로는 계산할 수 없어요</span></section>`;
    return `<section class="xb-case${mine?' cur':''}"><b>${i?'일반 구입':'생애최초'}${mine?'<em>지금 설정</em>':''}</b>
    <strong class="${home&&!o.ok?'r':''}">${home?(o.ok?(t=>t?t+' 예산 내예요':'살 수 있어요')(window.X_ifSay(home,{P:c.P,q:{best:o}}))+(o.gap>0?' · '+show(o.gap)+' 남아요':''):'현금 '+show(-o.gap)+' 부족해요'):'집값 '+show(price)+'까지'}</strong>
    <span>예상 대출 ${show(o.amt)} · 월 ${show(o.pay)}</span><span>필요한 ${window.hcMyM()} ${show(o.need)} · 세금, 복비, 등기비 ${show(cost)} 포함</span>
    <small>${o.amt?esc(o.n)+' · 연 '+o.r+'% · '+esc(o.by==='부족한 만큼만'?'부족한 만큼만 대출':o.by||''):'대출 없이 계산'}</small></section>`;
  };
  const same=inc&&cases[0].o&&cases[1].o&&cases[0].o.amt===cases[1].o.amt&&cases[0].price===cases[1].price;
  return `<p class="xb-sum">${window.X_solo()?'혼자(단독) 기준으로 계산 중':!window.X_joint()?'한 사람 이름으로 계산':'두 사람 소득을 합쳐 계산'} · 연소득 ${show(inc)}${tr?'<br>'+esc(tr.w)+' 소득은 재직 1년 미만이라 1년 치로 바꿔 넣었어요. 인정하는지는 은행에서 확인하세요':''}<br>가진 돈 ${show(aCash())} − 예비자금 ${show(reserve)}<br>갚고 있는 대출에 매달 내는 돈 ${debt?show(debt):'없음으로 계산'}${has(f.ceiling)?'<br>은행 상담 한도 '+show(N(f.ceiling)):''}</p>
  ${!inc?'<p class="xb-warn">연봉이 비어 있어 소득 심사를 하지 못했어요. 마이에서 연봉과 입사일을 입력해 주세요.</p>':''}
  ${home?`<p class="xb-base"><b>살 가격 ${show(c.P)}</b> · ${HMLoan.ZONE[zone]} · ${aKB(home)>0?'담보 기준 '+esc(aKBs(home))+' '+show(aKB(home)):'담보 가격은 살 가격과 같다고 봤어요'}</p>`:`<div class="chips xb-zone" role="group" aria-label="지역 종류">${Object.entries(HMLoan.ZONE).map(([k,t])=>`<button class="chip sm" data-xbzone="${k}" aria-pressed="${zone===k}">${t}</button>`).join('')}</div>`}
  <div class="xb-cases">${cases.map(sec).join('')}</div>
  ${same?'<p class="nt">두 경우의 예상 대출이 같아요. 생애최초여도 소득과 매달 갚을 수 있는 돈, 상품 한도에 걸리면 대출이 늘지 않아요.</p>':''}
  ${home?'':'<p class="nt">상한은 살 수 있는 가장 비싼 값이라 대출도 가장 많이 잡혀요. 실제로는 이보다 낮게 잡으세요.</p>'}
  <details class="more" data-xbk="${home?'bh':'bn'}"${op(home?'bh':'bn')}><summary>계산 기준</summary><p class="nt" style="margin-top:0">30년 동안 매달 같은 금액 상환 · 은행은 연소득의 40%(변동금리로 보고 심사 금리 +${HMLoan.stress(zone,G.dayNow())}%포인트), 정책대출은 연소득의 60%까지 갚는 돈으로 한도를 잡아요 · 은행은 모기지보험을 받아 주는 곳으로 보고 방 공제를 빼지 않았어요. 수도권 아파트의 디딤돌은 방 공제를 뺀 값이에요 · 집에 쓸 돈을 먼저 쓰고 부족한 만큼만 빌려요. 대출 한도는 넘지 않아요 · ${home?'이 집의 전용면적 기준':'전용 59㎡, 담보 가격과 살 가격이 같다고 가정'} · 생애최초 취득세 감면은 최대 200만 · 실제 자격과 한도는 금융회사 심사로 정해져요</p></details>
  ${home?'':`<div class="xb-acts"><button class="chip sm" data-myed="s0">소득 수정</button><button class="chip sm" data-myed="s3">구입 이력 수정</button><button class="chip sm" data-xbgo="fit">갚고 있는 대출 · 상담 한도 입력하기</button></div>`}`;
}
function topPrice(){ // 바로가기에 보일 지금 설정의 상한
  if(!aCash())return 0;
  try{return budgetCase(!!MO().first,G.calcZone(),null,0).price}catch(e){return 0}
}

/* ── 맞춤 조건 넣는 곳 ── */
let DRAFT=null;
function fitForm(inDialog=false){
  const f=inDialog?F():{...F(),...(DRAFT||{})};
  const field=(key,label)=>`<label class="pf">${label}<input name="${key}" inputmode="decimal" autocomplete="off" placeholder="비워 둠" value="${esc(has(f[key])?f[key]:'')}"></label>`;
  return `<form class="xb-form" id="${inDialog?'deviceFit':'xb-fit'}" novalidate>
  ${inDialog&&f.active?'<div class="fitStop"><button type="button" data-disable-fit>맞춤 조건 끄기</button>저장한 갚고 있는 대출과 상담 한도는 그대로 있어요.</div>':''}<p class="nt" style="margin-top:0">${G.solo?'양보하기 어려운 조건을 고르세요.':'각자 양보하기 어려운 조건을 고르세요. 두 사람 중 덜 만족하는 쪽을 더 크게 반영해요.'}</p>
  ${G.WHO.map((w,i)=>{
    if(!G.crew.includes(w))return '';
    const skip=G.PRO?.noJob?.[w]===true,pref=Number(f['pref'+i])||0;
    const choices=LABELS.map((label,k)=>skip&&k===0?'':`<option value="${k}"${(skip&&!pref?1:pref)===k?' selected':''}>${label}</option>`).join('');
    return `<fieldset${skip?' class="noCommute"':''}><legend>${esc(w)}${skip?' · 통근 제외':''}</legend><label class="pf">가장 중요한 조건<select name="pref${i}">${choices}</select></label>${skip?'':field('limit'+i,'편도 통근 최대 (분)')}</fieldset>`
  }).join('')}
  <b class="xb-h">생활 변화에 대비하기 · 만원</b><p class="nt" style="margin-top:0">${rsvSum()?'예비자금 '+show(rsvSum())+'은 이미 빠져 있어요. 겹치지 않게 입력해 주세요.':'입력한 금액만 예산에서 빼요.'}</p>
  <div class="xb-grid">${field('reserve','출산·이사 등 추가 목돈')}${field('child','월 육아비·소득 감소분')}${field('debt','갚고 있는 대출에 매달 내는 돈')}${field('ceiling','은행 상담 한도 (0은 대출 없음)')}${field('cap','월 부담 상한 (빈칸·0은 자동)')}${field('shock','금리 상승 가정 (%포인트)')}${field('saving','매달 더 모을 수 있는 돈')}</div>
  ${window.X_bankLims().map(b=>`<button type="button" class="bankGo" data-banklim="${b.lim}">${esc(b.n)} 상담 한도 ${show(b.lim)} 불러오기</button>`).join('')}<p class="nt">갚고 있는 대출과 상담 한도는 조건을 꺼도 모든 계산에 남아요. 상담 한도는 은행에서 직접 들은 대출 상한이에요.</p>
  <label class="xb-ck"><input type="checkbox" name="safe"${f.safe?' checked':''}>추가 비용과 월 상한을 통과한 집만 보기</label>
  <button class="btn xb-apply" type="submit">${inDialog?'이 기기에 저장하고 적용':(G.solo?'이':'두 사람')+' 조건으로 추천받기'}</button>
  ${!inDialog&&F().active?'<button type="button" class="link" id="xb-fitoff">맞춤 조건 끄기 · 갚고 있는 대출과 상담 한도는 남겨요</button>':''}
  <p class="nt">종합순에서 같은 자금 단계 · 같은 통근 구간 안의 순서만 바꿔요. 단지에서 남긴 ${G.solo?'':'두 사람의 '}의견으로 비슷한 집을 최대 24곳까지 참고해요. 평가가 적으면 반영 폭을 줄여요. 조건과 의견은 이 기기에만 저장돼요.</p></form>`;
}
function fitEntry(onlySaved){
  const f=F();
  const bank=!!debtPaid()||has(f.ceiling);
  if(onlySaved&&!f.active&&!bank)return '';
  return `<button type="button" class="fitEntry" aria-haspopup="dialog">이 기기 맞춤 조건<span>${f.active?'적용 중':bank?'꺼짐 · 대출 조건 유지':'꺼짐'} ›</span></button>`
}
// 상세 창 위에 같은 조건 편집기를 열되, 다른 창의 입력 초안과는 분리한다.
function openDeviceFit(fromSheet){
  const env=window.X_fdEnv,owner=env.me,scope=env.db,home=G.cur;
  const current=()=>G.PRO&&owner===env.me&&scope===env.db&&(!window.hcOwnsDevice||window.hcOwnsDevice());
  const trigger=()=>document.querySelector(fromSheet?'#sheet[open] .xb-fx .fitEntry':'.mapResults .fitEntry');
  function showEditor(){
    if(!current()||!trigger()?.getClientRects().length||$('fitEditor')||(fromSheet&&G.cur!==home))return;
    const people=()=>JSON.stringify(G.WHO.map(w=>[w,G.PRO?.noJob?.[w]===true]));
    const roster=people(),base=F(),d=document.createElement('dialog');
    d.className='fitEdit';d.id='fitEditor';d.setAttribute('aria-labelledby','fitTitle');
    d.innerHTML=`<header><b id="fitTitle">이 기기 맞춤 조건</b><button type="button" aria-label="닫기" autofocus>×</button></header>${fitForm(true)}`;
    const form=d.querySelector('form');
    d.querySelector('header button').onclick=()=>d.close();
    d.onclose=()=>d.remove();
    const error=(text,field)=>{
      const el=document.createElement('div');el.setAttribute('role','alert');el.textContent=text;
      if(field){field.setAttribute('aria-invalid','true');field.after(el);field.focus();field.scrollIntoView({block:'center'})}
      else{form.prepend(el);d.scrollTop=0}
    };
    function apply(off){
      d.querySelector('[role=alert]')?.remove();
      d.querySelector('[aria-invalid]')?.removeAttribute('aria-invalid');
      if(!current()||!d.open||roster!==people()||base!==F()||JSON.stringify(store.get(KEY,{}))!==JSON.stringify(base)){
        error('계정이나 저장된 조건이 바뀌었어요. 닫고 다시 열어 주세요.');return
      }
      const result=off?{v:{}}:readForm(form);
      if(result.err){error(result.err,form.elements.namedItem(result.key));return}
      if(!saveFit({...base,...result.v,active:!off})){error('저장하지 못했어요. 기기 저장 공간과 로그인 상태를 확인해 주세요.');return}
      DRAFT=null;d.close();blur();
      const sheet=$('sheet'),y=sheet.scrollTop;
      if(fromSheet)OPEN.fx=true;
      keepY(renderApt);
      if(fromSheet&&sheet.open&&G.cur===home){aSheet();sheet.scrollTop=y}
      const target=trigger()||document.querySelector('.homeModes [aria-pressed=true]');
      target?.focus({preventScroll:true});
      target?.scrollIntoView({block:'nearest'});
      toast(off?'맞춤 조건을 껐어요':'맞춤 조건을 적용했어요')
    }
    form.onsubmit=e=>{e.preventDefault();apply(false)};
    const off=form.querySelector('[data-disable-fit]');
    if(off)off.onclick=()=>apply(true);
    document.body.append(d);d.showModal();env.browseTrail.modal(d,showEditor)
  }
  showEditor()
}
document.addEventListener('click',e=>{
  const entry=e.target.closest?.('.fitEntry');
  if(entry)openDeviceFit(!!entry.closest('#sheet'))
});
function readForm(form){
  const d=new FormData(form),out={safe:d.has('safe')};
  for(const i of [0,1]){
    if(!d.has('pref'+i))continue;
    const key='pref'+i,value=Math.min(4,Math.max(0,Math.round(Number(d.get(key))||0)));
    // 직장 없음으로 월 부담이 대신 표시된 경우, 저장된 출퇴근 선호는 보존한다.
    if(G.PRO?.noJob?.[G.WHO[i]]===true&&value===1&&!Number(F()[key]))continue;
    out[key]=value
  }
  for(const k of NUMKEYS){
    if(!d.has(k))continue;
    const raw=String(d.get(k)??'').trim();
    if(raw===''){out[k]='';continue}
    const n=k==='shock'?(/^\d+(\.\d+)?$/.test(raw)?Number(raw):null):window.hcReadMan(raw);
    if(n===null)return {key:k,err:k==='shock'?'금리 상승 폭을 숫자로 입력해 주세요.':k.startsWith('limit')?'통근 시간은 분 단위 정수로 입력해 주세요.':'만원 단위로 0 이상의 정수를 입력해 주세요.'};
    if(n>(MAXV[k]||9999999))return {key:k,err:k==='shock'?'금리 상승 가정은 10%포인트까지 넣을 수 있어요':k.startsWith('limit')?'통근 시간은 240분까지 넣을 수 있어요':'금액이 너무 커요'};
    out[k]=n;
  }
  return {v:out};
}

/* ── 우리 둘에게 맞을까 ── */
function fitWords(a,c){
  const r=fitResult(a,c),est=G.WHO.some(w=>{const t=aCm(a,w);return t&&t.est});
  const count=G.commuteCount;
  const warning=count&&!r.cb?'통근 확인 안 됨':r.cb?.late||r.limits.length?'통근 시간 한도 초과':r.cb?.missingLimit?'통근 시간 한도 미설정':r.gap<0?'목돈 부족':!r.limitKnown?'월 상한 확인 안 됨':r.burden>r.limit?'월 부담 초과':a.w==null&&!stnOf(a)?'역 거리 확인 필요':!count?'통근 제외':est?'통근 시간은 추정':'조건 통과';
  const good=r.direct.length===2&&r.direct.every(x=>x&&x.vote===1)?'둘 다 좋아요':a.w!=null&&a.w<=10?'역 걸어서 '+a.w+'분':r.cb?(count===1?'편도 ':'긴 쪽 편도 ')+r.cb.mx+'분':count?'교통 정보 부족':'';
  const money=r.gap<0?show(-r.gap)+' 부족해요':r.gap<1&&c.q.best.amt?'대출 금액 '+show(c.q.best.amt):show(r.gap)+' 남아요';
  return {r,warning,good,money};
}
function fitCompact(a,c){
  if(!G.PRO||!F().active)return '';
  const {warning,good,money}=fitWords(a,c);
  return `<span class="xb-cf">${good?esc(good)+' · ':''}${esc(warning)}<br>비용을 뺀 뒤 ${money}</span>`;
}
// 같은 부족액에 저축액만 바꿔 비교한다. 공동 목표와 이 기기의 가정을 더하지 않는다.
function savingHorizon(gap,f){
  if(!Number.isFinite(gap)||gap>=0||!(aCash()>0))return '';
  const m=MO();
  function amount(value){
    const n=Number(value);
    return Number.isSafeInteger(n)&&n>=0?n:null
  }
  const shared=amount(m.monthly),local=has(f.saving)?amount(f.saving):null;
  const choices=[];
  if(shared>0||(shared===0&&m.monthlyZero===true))choices.push([G.solo?'내 목표':'공동 목표',shared]);
  if(local!==null&&local!==choices[0]?.[1])choices.push(['이 기기 맞춤 조건',local]);
  if(!choices.length)return '<p class="nt">마이에서 월 저축액을 입력하면 언제까지 모을 수 있는지 알려 드려요.</p>';
  const rows=choices.map(([title,n])=>{
    const period=n?'약 '+Math.ceil(-gap/n).toLocaleString('ko-KR')+'개월':'기간 계산 불가';
    return `<section><div>${title}<span>월 ${n?kr(n)+'원':'0원'}</span></div><strong>${period}</strong></section>`
  }).join('');
  const basis=choices.some(([,n])=>n>0)?'<footer>집값과 금리, 월 저축액이 그대로일 때 부족액을 모으는 기간이에요.</footer>':'';
  return `<div class="saveTime">${rows}${basis}</div>`
}
function fitExplain(a,c){
  if(!G.PRO)return '';
  const s=F(),f=s.active?s:{},o=c.q.best,{r,warning,good,money}=fitWords(a,c);
  const time=G.WHO.map((w,i)=>{const mm=r.cb&&r.cb.o[i]?r.cb.o[i][1]:null,t=aCm(a,w);return mm==null?'':esc(w)+' '+mm+'분'+(t?.source?' '+esc(t.source):' 확인 안 됨')}).filter(Boolean).join(' · ');
  return `<details class="more xb-fx" data-xbk="fx"${op('fx')}><summary>${G.solo?'내':'우리'} 조건에 맞을까? · ${esc(warning)}</summary>
  <p>${good?'<b>'+esc(good)+'</b><br>':''}${time||(!G.commuteCount?'직장을 입력하면 출근 시간도 비교해요':G.commuteCount===1?'단지 칸에서 교통수단과 출근 경로를 확인하세요.':'단지 칸에서 교통수단과 두 사람의 출근 경로를 확인하세요.')}</p>
  <p>${rsvSum()+N(f.reserve)?`모은 돈 ${show(aCash())} 가운데 ${show(rsvSum()+N(f.reserve))}은 이사비, 생활비 등으로 남겨요.<br>`:''}<b class="${r.gap<0?'r':''}">${money}</b></p>
  ${savingHorizon(r.gap,f)}
  <p>대출 ${show(o.amt||0)}을 30년 동안 매달 ${show(o.pay||0)}씩 갚아요.${N(f.shock)?' 금리가 '+N(f.shock)+'%포인트 오르면 '+show(r.stress)+'이에요.':''}<br>다른 대출과 생활 변화까지 더하면 매달 ${show(r.burden)}이고, ${r.limit===Infinity?'은행 심사 한도 안이에요':r.limitKnown?'정한 월 상환액은 '+show(r.limit)+'이에요':'연봉을 입력하면 한도와 비교해요'}.</p>
  ${s.active?'':'<p class="nt" style="margin-top:0">맞춤 조건을 켜면 육아비와 금리 상승까지 볼 수 있어요.</p>'}
  ${fitEntry(false)}
  <b class="xb-h">${G.solo?'내 의견 작성':'각자 의견 작성'}</b>${G.WHO.map((w,i)=>!G.crew.includes(w)?'':`<div class="xb-vote"><span>${G.solo?'이 집은':esc(w)}</span>${[1,-1].map(n=>`<button class="chip sm" data-fitvote="${i},${n}" aria-pressed="${!!(r.direct[i]&&r.direct[i].vote===n)}">${n===1?'좋아요':'보류'}</button>`).join('')}</div>`).join('')}
  <p class="nt">${s.active?'종합순에 반영한 유사 단지 · '+G.WHO.map((w,i)=>G.crew.includes(w)?(G.solo?'':esc(w)+' ')+r.evidence[i]+'곳':'').filter(Boolean).join(' / '):'맞춤 조건을 켜면 종합순에 반영돼요.'} 같은 선택을 다시 누르면 지워져요.</p>
  <details class="more" data-xbk="fx2"${op('fx2')}><summary>입지와 앞으로 확인할 점</summary><p>${a.yr?esc(a.yr)+'년 준공':'준공 연도 확인 안 됨'}<span data-hh="${esc(window.X_factKey(a))}">${window.X_hhText(a)}</span><br>학교 배정, 입주 예정 물량, 개발 일정은 확정됐는지 원문에서 확인하세요.</p><div class="xb-acts"><a class="chip sm" href="https://www.schoolinfo.go.kr/" target="_blank" rel="noopener">학교알리미 ↗</a><a class="chip sm" href="https://www.applyhome.co.kr/" target="_blank" rel="noopener">청약홈 ↗</a><a class="chip sm" href="https://www.eum.go.kr/" target="_blank" rel="noopener">토지이음 ↗</a></div></details></details>`;
}

/* ── 우리 집 상담 · 추천 비교 ── */
function askCouple(rows){
  const f=F();if(!f.active||!rows.length||!rows[0].fit)return '';
  const x=rows[0],r=x.fit,mx=y=>y.fit.cb?y.fit.cb.mx:null;
  const OK=rows.filter(y=>y.c.q.best.ok),B=OK.length?OK:rows;   // 비교할 때는 지금 살 수 있는 집만
  const alt=[...B].sort((p,q)=>p.fit.burden-q.fit.burden)[0];
  const T=B.filter(y=>mx(y)!=null),fast=T.length?[...T].sort((p,q)=>mx(p)-mx(q))[0]:null;
  const borrow=y=>y.c.q.best.amt||0,cash=[...B].sort((p,q)=>q.fit.gap-p.fit.gap||borrow(p)-borrow(q))[0];
  const pk=i=>Math.min(4,Math.max(0,Number(f['pref'+i])||0));
  const names=G.WHO.map((w,i)=>G.crew.includes(w)?(G.solo?'':esc(w)+' · ')+LABELS[pk(i)]:'').filter(Boolean).join(' / ');
  const reason=G.WHO.map((w,i)=>{
    if(!G.crew.includes(w))return '';
    const tm=r.cb&&r.cb.o[i]?r.cb.o[i][1]:null;
    const vals=[tm!=null?tm+'분':'확인 안 됨',show(x.c.q.best.pay),x.a.ar?arT(x.a.ar):'확인 안 됨',(window.X_stnText(x.a)||'확인 안 됨'),x.a.yr?x.a.yr+'년':'확인 안 됨'];
    return esc(w)+'의 기준은 '+LABELS[pk(i)]+' '+vals[pk(i)];
  }).filter(Boolean).join(' · ');
  const pick=(y,txt)=>`<button class="chip sm" data-apt="${esc(y.a.id)}">${esc(y.a.n)} 자세히 ›</button><p>${txt}</p>`;
  const trade=y=>y===x?'':`${mx(y)!=null?' · 긴 쪽 통근 '+mx(y)+'분':''} · 필요한 ${window.hcMyM()} ${show(y.c.q.best.need)}`;
  const sub=(k,q,body)=>`<details class="more" data-xbk="${k}"${k==='a1'&&OPEN.a1===undefined?' open':op(k)}><summary>${q}</summary>${body}</details>`;
  return `<details class="more xb-ask" data-xbk="ask"${op('ask')}><summary>우리 집 상담 · 추천 ${rows.length}곳 비교</summary><p>${names}</p>
  ${sub('a1','첫 번째 집은 왜 추천했나요?',pick(x,reason+' · '+(r.caution?'추가 비용까지 감당하기 어려울 수 있어요.':'입력한 조건 안에서 예산을 통과했어요.'))+'<p class="nt" style="margin-top:0">자금 단계, 비용 부담, '+(G.solo?'내':'두 사람의')+' 우선순위와 직접 남긴 의견을 반영해요. 통근 시간은 확인한 값이 없으면 거리로 짐작한 값이에요.</p>')}
  ${fast&&mx(x)!=null?sub('a2',G.solo?'출근이 너무 길다면?':'한 사람의 출근이 너무 길다면?',pick(fast,fast===x?'첫 번째 집이 긴 쪽 편도 '+mx(x)+'분 · 가장 짧아요 · 월 부담 '+show(r.burden):'긴 쪽 편도 '+mx(fast)+'분 · 첫 번째 집보다 '+(mx(x)-mx(fast))+'분 짧아요 · 월 부담 '+show(fast.fit.burden))):''}
  ${sub('a3','육아와 금리 상승에 대비하려면?',pick(alt,alt===x?'첫 번째 집이 월 부담 '+show(r.burden)+' · 가장 낮아요':'월 부담 가장 낮음 '+show(alt.fit.burden)+' · 첫 번째 집보다 '+show(r.burden-alt.fit.burden)+' 적어요'+trade(alt)))}
  ${sub('a4','목돈을 가장 많이 남기는 집은?',pick(cash,(cash.fit.gap<1&&cash.fit.gap>=0&&borrow(cash)?'남는 돈은 없고 대출 금액이 '+show(borrow(cash))+'으로 가장 적어요':(cash.fit.gap<0?'그래도 부족한 현금 ':'비용을 뺀 뒤 남는 돈 ')+show(Math.abs(cash.fit.gap)))+trade(cash)))}
  <p class="nt">지금 화면의 추천 ${rows.length}곳 가운데 ${OK.length?'지금 살 수 있는 '+OK.length+'곳':'전부'}을 비교한 거예요. 매물과 대출은 직접 확인이 필요해요.</p></details>`;
}

/* ── 부대비용 · 원 단위 내역 (계산기) ── */
// 등기비를 무엇으로 셈했는지. 할인율과 날짜는 buy-fee.js의 BOND가 정한다.
const feeSay=()=>'법무사 보수는 2026년 8월 보수표 기준이고 교통비는 따로 · 국민주택채권은 집값을 공시가격으로 보고 되팔 때 할인율 '+HMFee.BOND.rate.toFixed(1)+'%('+HMFee.BOND.on.replace(/^(\d+)-0?(\d+)-0?(\d+)$/,'$1년 $2월 $3일')+' 우리은행)로 계산한 최대 금액';
window.X_feeSay=feeSay;
const wonAll=x=>(Math.round(x*10000)||0).toLocaleString('ko-KR')+'원';
const line=(k,x,c)=>`<div class="xb-ln${c?' '+c:''}"><span>${k}</span><b>${wonAll(x)}</b></div>`;
function costBreakdown(kind,P,cash,y,ar){
  const b=kind==='buy',f=F();
  const inputs='';
  let q;try{q=quote(kind,P,cash,y,null,ar,true)}catch(e){return inputs}
  const o=q&&q.best;if(!o)return inputs;
  const n=y*12,monthly=o.cashOnly?0:b?window.X_repay(o.amt,o.r,n):o.amt*o.r/1200,tot=b?window.X_repayInt(o.amt,o.r,n):monthly*24;
  let XN=null,rows=line(b?'매매가':'전세 보증금',P)+(o.cashOnly?'':line('대출',-o.amt));
  if(b){
    const at=calcSite(P,ar),v=buyCost(P,ar,MO().first,!!at.office,at.sg?at:at.zone).raw,sum=v.t+v.edu+v.nong-v.cut+v.br+v.vat+v.reg;
    rows+=line('취득세',v.t)+line('지방교육세',v.edu)+(v.nong?line('농어촌특별세',v.nong):'')+(v.cut?line('생애최초 감면',-v.cut):'')+line('복비 상한',v.br)+line('복비 부가세',v.vat)+line('법무사 보수',v.law)+(v.stamp?line('인지세',v.stamp):'')+line('등기 신청 수수료',v.file)+(v.bond?line('국민주택채권 최대',v.bond):'');
    rows+=line('세금, 복비, 등기비 합계',sum,'sum');XN=P-o.amt+sum;
  }else rows+=line('복비 상한',window.X_rentFee(P),'sum');
  rows+=line('필요한 '+window.hcMyM(),XN!=null?XN:o.need,'tot')+(o.cashOnly?'':line(b?window.X_prin()?'첫 달 상환액':'월 상환액':'월 이자',monthly)+line(b?`총 이자 ${y}년`:'2년 이자',tot));
  const oth=(q.others||[]).filter(x=>x&&x.amt>0).map(x=>{const mm=b?window.X_repay(x.amt,x.r,n):x.amt*x.r/1200;return `<div class="xb-oth"><b>${esc(x.n)} · 연 ${x.r}%</b>${line('대출',-x.amt)}${line('필요한 '+window.hcMyM(),XN!=null?XN+o.amt-x.amt:x.need)}${line(b?window.X_prin()?'첫 달 상환액':'월 상환액':'월 이자',mm)}${line(b?`총 이자 ${y}년`:'2년 이자',b?window.X_repayInt(x.amt,x.r,n):mm*24)}</div>`}).join('');
  return inputs+`<details class="more xb-audit" data-xbk="audit"${op('audit')}><summary>원 단위 계산 내역</summary>${rows}${oth?`<details class="more" data-xbk="oth"${op('oth')}><summary>다른 상품으로 빌리면</summary>${oth}</details>`:''}
  <p class="nt">필요한 ${window.hcMyM()} = ${b?'매매가':'보증금'} − 대출 + ${b?'세금, 복비, 등기비':'복비 등'} · ${b?`1주택 기준 · ${feeSay()} · 전용 85㎡를 넘으면 농어촌특별세 0.2% · ${debtPaid()?'지금 내는 대출 월 '+show(debtPaid())+'을 소득 심사에 넣었어요 · ':''}매달 같은 금액 상환`:'전세 이자는 2년 만기 일시 상환'} · 원 아래는 세목마다 반올림(합계가 1원 다를 수 있음) · 위 카드의 금액은 만원 단위로 반올림해 몇 천 원 다를 수 있어요 · 실제 세금과 이자는 달라질 수 있어요</p></details>`;
}

/* ── 끼우기 ── */
let GO='';
const SLOTP=(k,fn)=>{SLOT[k]=SLOT[k]||[];SLOT[k].push(fn)};
SLOTP('apt-top',L=>{
  if(!G.PRO)return '';
  const f=F(),T=recTop(L),tp=topPrice();
 const emptyReason=()=>{
  const candidates=L.filter(x=>!x.c.bad.length);
  if(!candidates.length)return '현재 지역과 검색 조건에 맞는 후보가 없어요.';
  const pairs=candidates.map(({a})=>cmb(w=>aCm(a,w))).filter(Boolean);
  if(!pairs.length)return (G.solo?'':'두 사람의 ')+'통근 시간이 확인된 단지가 없어 추천을 보류했어요. 후보 전체에서 단지를 골라 출근 경로를 확인하세요.';
  if(pairs.every(p=>p.late))return '경로가 확인된 단지는 개인별 통근 시간 한도를 초과했어요.';
  if(pairs.some(p=>p.missingLimit))return '마이에서 '+(G.solo?'':'두 사람의 ')+'통근 시간 한도를 입력하면 추천을 확인할 수 있어요.';
  return '모든 추천 기준을 충족한 단지가 없어요. 후보 전체에서 개별 조건을 확인하세요.'
 };
  const btn=(k,t,s,attr)=>`<button ${attr} class="${GO===k?'on':''}"><b>${t}</b><small>${s}</small></button>`;
  return `<div class="xb-go" role="group" aria-label="바로가기">
  ${btn('bud','매수 예산','상한 계산',`data-xbgo="bud" aria-expanded="${GO==='bud'}"`)}
  ${XV.find?btn('find','실거래 검색','전국 단지','data-avw="find"'):''}
  ${btn('fit','맞춤 조건',f.active?'적용 중':'꺼짐',`data-xbgo="fit" aria-expanded="${GO==='fit'}"`)}</div>
  ${GO==='bud'?`<div class="xb-panel"><b class="xb-title">${tp?window.hcMyM()+'으로 '+show(tp)+'까지':'우리 조건으로 매수 예산 계산'}</b>${budgetBody(null,null)}</div>`:''}
  ${GO==='fit'?`<div class="xb-panel"><b class="xb-title">${f.active?'맞춤 조건 적용 중':G.solo?'내 맞춤 조건':'둘의 맞춤 조건'}</b>${fitForm()}</div>`:''}
  ${f.active&&!T.length?`<p class="nt" style="font-size:15px;line-height:1.55">${emptyReason()}</p>`:''}
  ${askCouple(T)}`;
});
SLOTP('rec-card',(a,c)=>fitCompact(a,c));
SLOTP('sheet-loan',(a,c)=>G.PRO?fitExplain(a,c):'');
SLOTP('calc-res',(kind,P,cash,y,ar)=>costBreakdown(kind,P,cash,y,ar));

/* ── 눌림 ── */
const keepY=fn=>{const y=scrollY;fn();if(scrollY!==y)scrollTo(0,y)};
const blur=()=>{const a=document.activeElement;if(a&&a.blur)a.blur()};
document.addEventListener('toggle',e=>{
  const d=e.target;if(!d||!d.dataset||!d.dataset.xbk)return;
  OPEN[d.dataset.xbk]=d.open;
},true);
document.addEventListener('click',e=>{
  const t=e.target.closest&&e.target.closest('[data-xbgo],[data-xbzone],#xb-fitoff,[data-fitvote]');if(!t)return;
  if(t.dataset.xbgo){const k=t.dataset.xbgo,was=GO;GO=t.closest('.xb-go')&&GO===k?'':k;blur();keepY(renderApt);
    if(GO&&GO!==was&&!t.closest('.xb-go')){const p=document.querySelector('.xb-panel');if(p)p.scrollIntoView({block:'nearest'})}return}
  if(t.dataset.xbzone){store.set('hc-zone',t.dataset.xbzone);keepY(renderApt);return}
  if(t.id==='xb-fitoff'){if(saveFit({...F(),active:false})){DRAFT=null;blur();keepY(renderApt);toast('맞춤 조건을 껐어요')}return}
  if(t.dataset.fitvote){
    const a=APT.find(x=>'apt:'+x.id===G.cur);if(!a)return;
    const [i,vote]=t.dataset.fitvote.split(',').map(Number),f=F(),ratings={...(f.ratings||{})},pair=[...(ratings[a.id]||[null,null])];
    pair[i]=pair[i]&&pair[i].vote===vote?null:{vote,vec:fitVector(a,aClass(a))[i]};
    if(pair.some(Boolean))ratings[a.id]=pair;else delete ratings[a.id];
    if(saveFit({...f,ratings})){const sh=$('sheet'),top=sh.scrollTop;OPEN.fx=true;keepY(renderApt);aSheet();sh.scrollTop=top}
  }
});
document.addEventListener('input',e=>{const fm=e.target.closest&&e.target.closest('#xb-fit');if(!fm)return;
  DRAFT=DRAFT||{};const t=e.target;if(!t.name)return;DRAFT[t.name]=t.type==='checkbox'?t.checked:t.name.startsWith('pref')?Number(t.value):t.value});
document.addEventListener('change',e=>{const fm=e.target.closest&&e.target.closest('#xb-fit');if(fm){const t=e.target;if(t.name){DRAFT=DRAFT||{};DRAFT[t.name]=t.type==='checkbox'?t.checked:t.name.startsWith('pref')?Number(t.value):t.value}return}
});
window.hcCalcCheck=check=>{
 const base=F(),patch={},edited=[],superseded=[];
 const hint=$('debtScope');
 if(hint&&!hint.dataset.newerSaved)hint.textContent='추천할 때도 이 금액을 빼고 계산해요';
 for(const t of document.querySelectorAll('#calc [data-xbc]')){
  const k=t.dataset.xbc,saved=String(base[k]??'');
  // 다른 화면에서 저장한 값이 바뀌면 이전 계산기의 입력을 다시 저장하지 않는다.
  if(t.defaultValue!==saved){
    if(t.dataset.edited&&t.value!==saved)superseded.push(k==='debt'?'매달 내는 돈':'전용면적');
    t.defaultValue=t.value=saved;
    delete t.dataset.edited
  }
  const v=t.value.trim(),isArea=k==='calcAr';
  const n=!v?'':isArea?Number(v):window.hcReadMan(v);
  const invalid=!!v&&(isArea?(!/^\d+(\.\d{1,6})?$/.test(v)||!(n>0&&n<=10000)):(n===null||n>9999999));
  check(t,invalid,isArea?'전용면적은 0보다 큰 ㎡ 숫자로 입력하세요.':'매달 내는 돈은 만원 단위의 정수로 입력하세요.');
  if(!t.dataset.edited)continue;
  edited.push(t);
  if(!invalid&&(base[k]??'')!==n)patch[k]=n
 }
 if(hint&&superseded.length){
   hint.dataset.newerSaved='1';
   hint.setAttribute('role','status');
   hint.textContent='다른 화면의 최신 '+superseded.join('·')+'을 불러왔어요. 계산기에 남아 있던 이전 입력은 저장하지 않았어요.';
 }
 return {debtPending:edited.some(t=>t.dataset.xbc==='debt'),commit(){
   if(Object.keys(patch).length){
     if(base!==F()||JSON.stringify(store.get(KEY,{}))!==JSON.stringify(base))return false;
     if(!saveFit({...base,...patch}))return false
   }
   for(const t of edited){
     t.defaultValue=String(F()[t.dataset.xbc]??'');
     delete t.dataset.edited
   }
   return true
 }}

};
window.hcReadyCalc?.();delete window.hcReadyCalc;
document.addEventListener('submit',e=>{
  if(e.target.id!=='xb-fit')return;e.preventDefault();
  const r=readForm(e.target);if(r.err){toast(r.err);return}
  if(saveFit({...F(),...r.v,active:true})){DRAFT=null;G.AW='bal';store.set('hc-aw','bal');blur();keepY(renderApt);toast((G.solo?'내':'두 사람')+' 조건을 적용했어요 · 종합순으로 보여요')}
});

window.X_budget={F,monthlyBudget,extraReserve,calcLimitHTML,calcReason,fitEntry,passesBudget,preference,checkedFocus,fitResult,fitVector,budgetCase,saveFit,debtList,debtPaid,bankIncome};
})();


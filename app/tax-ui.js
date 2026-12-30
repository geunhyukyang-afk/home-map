/* 부동산 세금 계산 화면. 여는 법: window.openTax({kind,price,area,reg,first,sg,buy,from,recent,home:{sg,rg,jb,n}}) · 돈은 만원 단위로 받는다.
   집을 팔고 남는 돈: window.openTax({kind:'net',use:만원=>칸 채우기}). 세금 고르기는 숨기고, 고른 금액만 use로 돌려준다.
   적은 값은 저장하지 않는다. 계산식은 tax.js */
(()=>{
'use strict';
const T=window.HMTax;if(!T)return;
const css=`
dialog.taxPage{position:fixed;inset:0;margin:0 auto;width:min(100%,560px);max-width:100%;height:100dvh;max-height:100%;border:0;border-radius:0;padding:0 0 calc(24px + env(safe-area-inset-bottom));background:#fff;color:#1D1B1A;overflow-y:scroll;overscroll-behavior:contain;word-break:keep-all;overflow-wrap:anywhere}

.taxPage *{box-sizing:border-box}.taxPage [hidden]{display:none!important}
.taxPage header{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:4px;background:#fff;border-bottom:1px solid #EFEBE8;padding:calc(5px + env(safe-area-inset-top)) 10px 5px}
.taxPage header button{min-width:44px;min-height:44px;font-size:26px;line-height:1;color:#1D1B1A;background:none;border:0}
.taxPage h2{font-size:20px;line-height:1.5;margin:0;letter-spacing:-.02em}
.taxPage .in{padding:14px 20px 0}
.taxPage .kinds{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px;background:#F7F4F2;border-radius:14px;padding:4px}
.taxPage .kinds button{min-height:46px;border:0;border-radius:11px;background:none;color:#716B67;font-size:15px;font-weight:500;letter-spacing:-.03em;padding:0}
.taxPage .kinds button[aria-pressed=true]{background:#fff;color:#1D1B1A;font-weight:700;box-shadow:0 1px 4px rgba(25,31,40,.12)}
.taxPage .res{margin:14px 0 18px;padding:18px;border-radius:18px;background:var(--brand-soft,#F7F4F2);min-height:112px}
.taxPage .res p{margin:0;font-size:15px;line-height:1.55;color:#716B67}
.taxPage .res strong{display:block;font-size:27px;line-height:1.35;letter-spacing:-.03em;margin:2px 0}
.taxPage .res small{display:block;font-size:14px;line-height:1.55;color:#716B67}.taxPage .res strong.none{color:#C4BEBA}
.taxPage .f{display:block;margin:0 0 14px;font-size:15px;font-weight:700;border:0;padding:0;min-width:0}
.taxPage .f legend{padding:0;font-weight:700}
.taxPage .box{display:flex;align-items:center;margin-top:6px;border:1px solid #EFEBE8;border-radius:12px;background:#fff;padding:0 14px}
.taxPage .box:focus-within{border-color:var(--brand-ink,#CF3419);box-shadow:0 0 0 1px var(--brand-ink,#CF3419)}
.taxPage .box input{flex:1;width:100%;min-width:0;min-height:50px;border:0;outline:0;background:none;font-size:18px;font-weight:700;color:#1D1B1A;padding:0}
.taxPage .box input:focus,.taxPage .box input:focus-visible{outline:0!important;box-shadow:none!important}
.taxPage .box input::placeholder{color:#716B67;font-weight:500}
.taxPage .box i{font-style:normal;font-weight:500;color:#716B67}
.taxPage .f small{display:block;font-weight:500;font-size:14px;line-height:1.5;color:#716B67;margin-top:4px;min-height:21px}
.taxPage .f small.bad{color:#CF3419}
.taxPage .two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.taxPage .pick{display:grid;grid-auto-flow:column;grid-auto-columns:auto;gap:6px;margin-top:6px}
.taxPage .pick button{min-height:46px;padding:0 8px;border:1px solid #EFEBE8;border-radius:12px;background:#fff;color:#716B67;font-size:15px;font-weight:500}
.taxPage .pick button[aria-pressed=true]{border-color:#1D1B1A;background:#1D1B1A;color:#fff;font-weight:700}
.taxPage input[type=month]{font-size:16px!important}
@media(max-width:360px){.taxPage .pick:has(:nth-child(4)){grid-auto-flow:row;grid-template-columns:repeat(2,minmax(0,1fr))}.taxPage .two.mon{grid-template-columns:minmax(0,1fr);gap:0}}
.taxPage .pubs{margin:0 0 14px}.taxPage .pubs.wait{min-height:186px}.taxPage .res.tall{min-height:162px}.taxPage .pubs p{margin:0;font-size:15px;line-height:1.55;color:#716B67}.taxPage .pubs select{flex:1;width:100%;min-width:0;min-height:50px;border:0;outline:0;background:none;font:inherit;font-size:17px;font-weight:700;color:#1D1B1A}.taxPage .pubs .f{margin-bottom:6px}.taxPage .pubs .pick b{display:block;font-size:16px;color:#1D1B1A;letter-spacing:-.02em}.taxPage .pubs .pick button{min-height:58px;line-height:1.4}.taxPage .pubs>small{display:block;margin-top:6px;font-size:14px;line-height:1.5;color:#716B67}.taxPage [data-again]{min-height:46px;margin-top:8px;padding:0 16px;border:1px solid #EFEBE8;border-radius:12px;background:#fff;font-weight:700;color:#1D1B1A}.taxPage .res .wide{font-size:22px;line-height:1.4}
.taxPage .ck{display:flex;align-items:center;gap:10px;min-height:48px;margin:0 0 8px;font-size:15px;font-weight:500;line-height:1.45}
.taxPage .ck input{flex:none;width:22px;height:22px;margin:0;accent-color:var(--brand-ink,#CF3419)}
.taxPage .ln{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid #EFEBE8;font-size:15px;line-height:1.5}
.taxPage .ln span{color:#716B67}.taxPage .ln b{white-space:nowrap;font-variant-numeric:tabular-nums}
.taxPage .taxNote{margin:14px 0 0;font-size:14px;line-height:1.65;color:#716B67}
.taxPage details{margin-top:6px;font-size:14px;line-height:1.65;color:#716B67}.taxPage summary{min-height:44px;display:flex;align-items:center;font-weight:700;cursor:pointer}.taxPage details p{margin:0 0 6px}
.taxPage a.go{display:flex;align-items:center;justify-content:center;min-height:52px;margin-top:14px;border:1px solid #EFEBE8;border-radius:14px;background:#fff;color:#1D1B1A;font-size:16px;font-weight:700;text-decoration:none}
.taxPage a.find{display:inline-flex;align-items:center;min-height:44px;margin:-8px 0 8px;font-size:15px;font-weight:700;color:var(--brand-ink,#CF3419)}
.taxPage .soon{margin:-6px 0 10px}.taxPage .res+form{margin:0}.taxPage .useNet{display:block;width:100%;min-height:54px;margin-top:16px;border:0;border-radius:14px;background:var(--btn,#CF3419);color:#fff;font-size:17px;font-weight:700}
.taxPage .taxMine{display:block;width:100%;min-height:46px;margin:-4px 0 16px;border:1px solid #EFEBE8;border-radius:12px;background:#fff;color:var(--brand-ink,#CF3419);font-size:15px;font-weight:700}
.taxOpen{width:100%;min-height:48px;margin:10px 0 4px;border:1px solid #EFEBE8;border-radius:14px;background:#fff;color:#1D1B1A;font-size:15px;font-weight:700}
`;
const st=document.createElement('style');st.textContent=css;document.head.append(st);

const KIND=[['acquire','취득세','살 때'],['holding','보유세','갖고 있을 때'],['transfer','양도세','팔 때'],['gift','증여세','받을 때'],['inherit','상속세','물려받을 때']];
const W='https://www.wetax.go.kr/tcp/loi/J030801M01.do',H='https://hometax.go.kr/websquare/websquare.html?w2xPath=/ui/pp/index_pp.xml&tmIdx=41&';
const LINK={acquire:['위택스에서 다시 계산하기',W],holding:['홈택스에서 종합부동산세 계산하기',H+'tm2lIdx=4113000000&tm3lIdx=4113030000'],transfer:['홈택스에서 다시 계산하기',H+'tm2lIdx=4104060000&tm3lIdx=4104060100'],gift:['홈택스에서 다시 계산하기',H+'tm2lIdx=4107050000&tm3lIdx=4107050200'],inherit:['홈택스에서 다시 계산하기',H+'tm2lIdx=4108040000&tm3lIdx=4108040200']};
LINK.net=LINK.transfer;
const comma=n=>Math.round(n).toLocaleString('ko-KR');
const won=n=>comma(n)+'원';
// 억 단위로 적은 글을 원으로. 소수점 아래 네 자리(1만원)까지
function eok(raw){
  const s=String(raw||'').replace(/[\s,억]/g,'');if(!s)return 0;
  if(/^\d{4,7}$/.test(s))return +s*T.MAN; // 60000처럼 만원으로 적은 값. 읽은 값을 칸 아래에 적는다.
  const m=/^(\d{1,3})(?:\.(\d{0,4}))?$/.exec(s);if(!m)return NaN;
  return +m[1]*T.EOK+ +((m[2]||'').padEnd(4,'0'))*T.MAN;
}
const words=n=>{const e=Math.floor(n/T.EOK),m=Math.round(n%T.EOK/T.MAN);return (e?comma(e)+'억'+(m?'\u00a0':''):'')+(m?comma(m)+'만':'')+'원'};
const num=raw=>{const s=String(raw||'').trim();return !s?0:/^\d{1,3}(\.\d{1,2})?$/.test(s)?+s:NaN};
const ym=(add=0)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()+add);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const toEok=man=>man>0?String(+(man/10000).toFixed(4)):'';

let V,kind,dlg,PUB=null;

/* ── 단지의 공시가격(app/facts). 같은 면적도 층과 동에 따라 달라 최저와 최고만 있다 ── */
const plain=v=>String(v||'').replace(/\([^)]*\)|\s|아파트$/g,'');
// 시군구 안에서 동과 지번이 같은 단지 하나. 둘 이상이면 이름까지 같아야 하고, 읍면을 모르는 리는 이름도 견준다
function findHome(list,h){
  const last=String(h.rg||'').split(' ').at(-1),hit=[];
  const alike=x=>{const a=plain(x[1]),b=plain(h.n);return a.length>1&&b.length>1&&(a.includes(b)||b.includes(a))};
  for(const code in list){
    const [dong,rows]=list[code],full=(' '+h.rg).endsWith(' '+dong),ri=!full&&/리$/.test(last)&&dong.endsWith(' '+last);
    if(full||ri)for(const x of rows)if(x[0]===h.jb&&(full||alike(x)))hit.push(x);
  }
  if(hit.length<2)return hit[0]||null;
  const same=hit.filter(x=>plain(x[1])===plain(h.n));return same.length===1?same[0]:null;
}
async function loadPub(h){
  if(!h||!/^\d{5}$/.test(h.sg||'')||!h.jb)return null;
  const get=async f=>{const r=await fetch('facts/'+f);if(!r.ok)throw Error(f);return r.json()};
  const [list,price,info]=await Promise.all([get(`homes/${h.sg}.json`),get(`prices/${h.sg}.json`),get('index.json')]);
  const one=findHome(list,h),rows=one&&price[one[7]];
  return rows?.length?{name:h.n,rows,asOf:info.prices.asOf,source:info.prices.source}:null;
}
const day=s=>{const [y,m,d]=s.split('-').map(Number);return `${y}년 ${m}월 ${d}일`};
function drawPub(){
  const box=dlg?.querySelector('.pubs');if(!box)return;
  if(!V.home){box.hidden=true;return}
  box.hidden=false;box.classList.toggle('wait',PUB==='wait');
  if(PUB==='wait'||PUB==='none'||PUB==='fail'){
    box.innerHTML='<p></p>'+(PUB==='fail'?'<button type="button" data-again>다시 받기</button>':'');
    box.firstChild.textContent=PUB==='wait'?'이 단지의 공시가격을 찾고 있어요':PUB==='fail'?'공시가격을 불러오지 못했어요':'이 단지의 공시가격은 확인하지 못했어요. 아래에 직접 입력해 주세요';
    return;
  }
  const r=PUB.rows[V.pubAt];
  box.innerHTML=`<label class="f">전용면적<span class="box"><select data-area>${PUB.rows.map((x,i)=>`<option value="${i}"${i===V.pubAt?' selected':''}>${x[0]}㎡ (${comma(x[1])}세대)</option>`).join('')}</select></span></label>`+
    (r[2]===r[3]?`<div class="pick"><button type="button" data-low>${words(r[2]*T.MAN)}</button></div>`:`<div class="pick"><button type="button" data-low>가장 낮은 집<b>${words(r[2]*T.MAN)}</b></button><button type="button" data-high>가장 높은 집<b>${words(r[3]*T.MAN)}</b></button></div>`)+'<small></small>';
  box.querySelector(':scope>small').textContent=`${PUB.source}, ${day(PUB.asOf)} 기준. 시세가 아니에요.`;
  markPub();
}
function markPub(){
  const r=PUB?.rows?.[V.pubAt];if(!r)return;
  for(const [k,i] of [['low',2],['high',3]])dlg.querySelector(`[data-${k}]`)?.setAttribute('aria-pressed',String(V.pub===r[i]*T.MAN));
}
function setPub(won){const e=dlg.querySelector('[data-m=pub]');e.value=toEok(won/T.MAN);read(e);sync()}
function askPub(){
  if(!V.home||(PUB&&PUB!=='fail'))return;
  const mine=dlg;PUB='wait';drawPub();
  loadPub(V.home).then(p=>p||'none',()=>'fail').then(p=>{
    if(dlg!==mine)return;PUB=p;
    if(p.rows){
      let at=0;p.rows.forEach((x,i)=>{if(Math.abs(x[0]-V.area)<Math.abs(p.rows[at][0]-V.area))at=i});V.pubAt=at;
      const r=p.rows[at];if(r[2]===r[3]&&!V.pub)V.pub=r[2]*T.MAN;
    }
    if(kind==='holding'){drawPub();if(V.pub)setPub(V.pub);else sync()}
  });
}
const money=(k,t,ph='예 5.2',opt='')=>`<label class="f">${t}<span class="box"><input data-m="${k}" inputmode="decimal" autocomplete="off" placeholder="${ph}"><i>억</i></span><small data-say="${k}">${opt}</small></label>`;
const count=(k,t,u,ph='0')=>`<label class="f">${t}<span class="box"><input data-n="${k}" inputmode="decimal" autocomplete="off" placeholder="${ph}"><i>${u}</i></span></label>`;
const month=(k,t)=>`<label class="f">${t}<span class="box"><input data-d="${k}" type="month"></span></label>`;
const pick=(k,t,L)=>`<fieldset class="f"><legend>${t}</legend><div class="pick">${L.map(([v,n])=>`<button type="button" data-p="${k}" data-v="${v}" aria-pressed="false">${n}</button>`).join('')}</div></fieldset>`;
const tick=(k,t)=>`<label class="ck"><input type="checkbox" data-c="${k}">${t}</label>`;
const name=()=>pick('owners','집은 누구 이름으로 하나요?',[[1,'한 사람'],[2,'둘이 반반']]);

// 잠시 두 채일 때 살던 집을 파는 기한. 2026-12-24에 법령 원문으로 확인
//   취득세: 지방세법 시행령 제28조의5(2026-10-01 시행), 부칙 제2조 https://www.law.go.kr/lsInfoP.do?lsiSeq=290815
//   양도세: 소득세법 시행령 제155조 제1항(2026-10-01 시행), 부칙 제2조 https://www.law.go.kr/lsInfoP.do?lsiSeq=290841
const SOON={
  buy:'한 채로 고르세요. 새 집을 산 날부터 <b>3년 안에</b> 살던 집을 팔아야 해요. 두 집이 모두 조정대상지역이면 <b>2년</b>이에요. 기한을 넘기면 덜 낸 취득세를 더 내야 해요.</p><p>2026년 8월 26일까지 새 집을 계약하고 계약금을 냈다면 3년이에요. 근거는 지방세법 시행령 제28조의5예요.',
  sell:'살던 집을 산 지 1년이 지나 새 집을 사고, 새 집을 산 날부터 <b>3년 안에</b> 살던 집을 팔면 한 채로 봐요. 두 집이 모두 조정대상지역이면 <b>2년</b>이에요.</p><p>2026년 8월 3일까지 새 집을 사거나 계약금을 냈다면 3년이에요. 근거는 소득세법 시행령 제155조예요.'
};
const soon=k=>`<details class="soon"><summary>이사하느라 잠시 두 채인가요?</summary><p>${SOON[k]}</p></details>`;
const FORM={
  acquire:()=>money('price','집값')+(V.mine?`<button type="button" class="taxMine" data-mine hidden>내 예산 ${words(V.mine)}으로 계산하기</button>`:'')+count('area','전용면적','㎡','예 84')+pick('homes','이 집을 사면 몇 채가 되나요?',[[1,'한 채'],[2,'두 채'],[3,'세 채'],[4,'네 채 이상']])+soon('buy')+`<div data-if="one">${tick('first','집을 산 적이 없어요 (생애최초, 부부는 둘 다)')}<div data-if="first">${tick('wide','인구감소지역 집이거나, 전용 60㎡ 이하 빌라예요 (6억, 수도권 밖은 3억 이하)')}</div></div><div data-if="many">${tick('adj','조정대상지역이에요')}</div>`,
  holding:()=>'<div class="pubs" hidden></div>'+money('pub','공시가격','예 3.5')+'<a class="find" href="https://www.realtyprice.kr" target="_blank" rel="noopener">공시가격 찾아보기 ›</a>'+(window.X_q?.('pub')||'')+name()+`<div data-if="old" class="two">${count('age','집주인 나이','세')}${count('years','가진 햇수','년')}</div>`,
  transfer:()=>money('buy','산 가격')+money('sell','팔 가격')+`<div class="two mon">${month('from','산 달')}${month('to','파는 달')}</div><div class="two">${count('live','그 집에 살았던 햇수','년')}<div>${money('cost','세금, 복비, 수리비','없으면 비움')}</div></div>`+name()+tick('adjBuy','살 때 조정대상지역이었어요')+soon('sell'),
  net:()=>money('sell','팔 가격')+money('loan','남은 대출','없으면 비움','세입자가 있으면 돌려줄 보증금도 더해 주세요')+money('buy','산 가격')+`<div class="two mon">${month('from','산 달')}${month('to','파는 달')}</div><div class="two">${count('live','그 집에 살았던 햇수','년')}<div>${money('cost','세금, 복비, 수리비','없으면 비움')}</div></div>`+name()+tick('adjBuy','살 때 조정대상지역이었어요')+soon('sell'),
  gift:()=>money('amount','받을 돈','예 1.5')+pick('giver','누가 주나요?',[['parent','부모'],['grand','조부모'],['spouse','배우자'],['kin','다른 친척']])+`<div data-if="line">${tick('wed','혼인 전후 2년 또는 출산 후 2년 안이에요')}</div>`+money('prior','10년 안에 같은 분께 받은 돈','없으면 비움')+`<div data-if="prior">${money('priorTax','그때 산출세액','예 0.05','신고서에 나온 산출세액이에요')}</div>`,
  inherit:()=>money('estate','빚을 뺀 전체 재산','예 12')+money('finance','그 가운데 예금과 주식','없으면 비움')+tick('spouse','돌아가신 분의 배우자가 있어요')+count('kids','자녀 수','명')
};
const line=(k,v,minus)=>v?`<div class="ln"><span>${k}</span><b>${minus?'−':''}${won(v)}</b></div>`:'';
const show=(cap,sum,sub,rows,note)=>({cap,sum,sub,rows,note});
// 값을 넣기 전에도 결과와 같은 자리에 무엇이 나올지 적어 둔다. 상자가 비어 보이지 않고, 값을 넣어도 화면이 움직이지 않는다.
const CAP0={acquire:'살 때 내는 세금',holding:'한 해 동안 내는 세금',transfer:'팔 때 내는 세금',net:'집을 팔면 남는 돈',gift:'받는 사람이 내는 세금',inherit:'가족이 함께 내는 세금'};
const pct=r=>+(r*100).toFixed(2)+'%';

const CALC={
  acquire(){
    const r=T.acquire({price:V.price,area:V.area||0,homes:V.homes,adj:V.adj,first:V.first,wide:V.wide});
    if(!r.ok)return r;
    return show('살 때 내는 세금',won(r.sum),`취득세율 ${pct(r.rate)}${r.cut?' · 생애최초 감면 반영':''}`,
      line('취득세',r.main)+line('지방교육세',r.edu)+line('농어촌특별세',r.farm)+line('생애최초 감면',r.cut,1),
      `${V.area?'':'전용면적을 입력하지 않아 85㎡ 이하 기준이에요. '}${r.cut?'감면받고 3년 안에 팔거나 세를 주면 다시 내야 해요. ':''}복비와 등기비는 뺀 금액이에요.${r.cut?' 생애최초 감면은 최대 200만원, 인구감소지역 집은 300만원이에요(지방세특례제한법 제36조의3).':''}${V.perk?' 이 지역은 취득세 혜택이 더 있을 수 있어요. 시군구청 세무과에 확인하세요.':''}`);
  },
  holding(){
    const w=PUB?.rows?.[V.pubAt];
    if(!V.pub&&w){
      const [a,b]=[w[2],w[3]].map(x=>T.holding({pub:x*T.MAN,owners:V.owners}));
      return show('한 해 동안 내는 재산세',`<span class="wide">${won(a.property)}<br>~ ${won(b.property)}</span>`,b.jong?'종합부동산세는 따로 낼 수 있어요':'집의 층과 동에 따라 달라요','','위에서 공시가격을 고르면 그 집의 금액이 나와요. 집 한 채, 2026년 부과 기준이에요. 지난해 세금에 따른 상한과 지역자원시설세는 넣지 않았어요.');
    }
    const r=T.holding({pub:V.pub,owners:V.owners,age:V.age||0,years:V.years||0});
    if(!r.ok)return r;
    return show('한 해 동안 내는 세금',won(r.sum),r.jong?'재산세와 종합부동산세':'재산세만 내요. 종합부동산세는 없어요',
      line('재산세',r.main)+line('도시지역분',r.city)+line('지방교육세',r.edu)+line('종합부동산세',r.jong)+line('농어촌특별세',r.farm),
      '집 한 채, 2026년 부과 기준이에요. 2027년 종합부동산세 기준은 아직 다 정해지지 않았어요. 지난해 세금에 따른 상한과 지역자원시설세는 넣지 않았어요.');
  },
  transfer(){
    if(!V.buy)return {why:'산 가격을 입력해 주세요'};if(!V.sell)return {why:'팔 가격을 입력해 주세요'};
    if(!V.from||!V.to)return {why:'산 때와 팔 때를 골라 주세요'};
    const r=T.transfer({buy:V.buy,sell:V.sell,cost:V.cost,from:V.from,to:V.to,live:V.live||0,adjBuy:V.adjBuy,owners:V.owners});
    if(!r.ok)return r;
    const base=(V.to>='2027'?'2027년부터는 새로 공포된 법으로 계산했고 홈택스와는 아직 비교하지 못했어요. ':'')+(V.live?'':'그 집에 살았던 햇수를 입력하면 더 정확해요. ')+'집 한 채 기준이에요. 두 채 이상이거나 물려받은 집은 계산이 달라요.';
    if(r.free==='loss')return show('팔 때 내는 세금','0원','남은 이익이 없어 세금이 없어요','',base);
    if(r.free==='one')return show('팔 때 내는 세금','0원',`${r.hold}년 갖고 12억 이하에 팔아 세금이 없어요`,line('남은 이익',r.gain),base);
    return show('팔 때 내는 세금',won(r.sum),r.exempt?'12억을 넘는 몫에만 매겨요':r.hold<2?'2년을 못 채워 높은 세율이에요':'비과세 조건을 못 채웠어요',
      line('남은 이익',r.gain)+(r.exempt?line('세금을 매기는 이익',r.taxable):'')+line('오래 살거나 가진 공제',r.stay,1)+line('기본 공제',r.basic,1)+line('양도소득세',r.income)+line('지방소득세',r.local),base);
  },
  // 판 가격에서 대출, 복비, 양도세를 뺀 돈
  net(){
    if(!V.sell)return {why:'팔 가격을 입력해 주세요'};if(!V.buy)return {why:'산 가격을 입력해 주세요'};
    if(!V.from||!V.to)return {why:'산 때와 팔 때를 골라 주세요'};
    const r=T.transfer({buy:V.buy,sell:V.sell,cost:V.cost,from:V.from,to:V.to,live:V.live||0,adjBuy:V.adjBuy,owners:V.owners});
    if(!r.ok)return r;
    const f=window.HMFee.fees(V.sell/T.MAN,0),fee=Math.round((f.br+f.vat)*T.MAN),left=V.sell-V.loan-fee-r.sum;
    // 만원 아래는 버려 남는 돈을 크게 잡지 않는다
    V.left=left>=0?Math.floor(left/T.MAN):null;
    return show('집을 팔면 남는 돈',left<0?`${words(-left)} 부족해요`:words(V.left*T.MAN),left<0?'팔 가격으로 대출과 비용을 다 갚지 못해요':r.sum?'':'양도세는 없어요',
      line('팔 가격',V.sell)+line('남은 대출',V.loan,1)+line('복비 (부가세 포함)',fee,1)+line('양도세',r.sum,1),
      '대출받은 지 3년 안이면 중도상환수수료를 낼 수 있어요. '+(V.live?'':'그 집에 살았던 햇수를 입력하면 더 정확해요. ')+'복비는 법으로 정한 가장 큰 금액이에요. 집 한 채 기준이에요. 두 채 이상이거나 물려받은 집은 세금이 달라요.');
  },
  gift(){
    const r=T.gift({amount:V.amount,from:V.giver,extra:V.wed?T.EOK:0,prior:V.prior,priorTax:V.priorTax});
    if(!r.ok)return r;
    return show('받는 사람이 내는 세금',won(r.sum),`세금 없이 받는 한도 ${words(r.free+r.more)}`,
      line('세금을 매기는 돈',r.base)+line('산출세액',r.raw)+line('세대를 건너뛴 몫',r.skip)+line('전에 낸 증여세',r.paid,1)+line('제때 신고한 공제',r.discount,1),
      '어른이 받고, 받은 달의 끝부터 3개월 안에 신고하는 기준이에요. 부모 두 분은 한 사람으로 합쳐요. 집을 받으면 취득세를 따로 내요.');
  },
  inherit(){
    const r=T.inherit({estate:V.estate,finance:V.finance,spouse:V.spouse,kids:V.kids||0});
    if(!r.ok)return r;
    return show('가족이 함께 내는 세금',won(r.sum),`빼 주는 돈 ${words(r.funeral+r.basic+r.mate+r.fin)}`,
      line('기본 공제',r.basic,1)+line('배우자 공제',r.mate,1)+line('금융재산 공제',r.fin,1)+line('장례비',r.funeral,1)+line('세금을 매기는 돈',r.base)+line('산출세액',r.raw)+line('제때 신고한 공제',r.discount,1),
      '배우자와 자녀가 법으로 정한 비율대로 나누고, 6개월 안에 신고하는 기준이에요. 장례비는 법에서 정한 가장 적은 500만원만 뺐어요. 미리 준 재산과 함께 산 집 공제는 넣지 않았어요.');
  }
};
const BASIS={net:'소득세법(2026년 12월 22일 공포)과 공인중개사법 시행규칙',acquire:'지방세법',holding:'지방세법과 종합부동산세법',transfer:'소득세법(2026년 12월 22일 공포)',gift:'상속세 및 증여세법',inherit:'상속세 및 증여세법'};

function result(){
  const bad=dlg.querySelector('[aria-invalid=true]'),r=bad?{why:'빨간 글씨로 표시된 칸을 고쳐 주세요'}:CALC[kind]();
  const box=dlg.querySelector('.res'),rows=dlg.querySelector('.rows'),note=dlg.querySelector('.taxNote'),more=dlg.querySelector('.taxBase');
  if(kind==='net')dlg.querySelector('.useNet').hidden=!!r.why||V.left==null;
  more.hidden=!!r.why;
  box.classList.toggle('tall',kind==='holding'&&!!V.home&&PUB!=='none');
  if(r.why){box.innerHTML='<p></p><strong class="none">- 원</strong><small></small>';box.firstChild.textContent=CAP0[kind]||'';box.lastChild.textContent=r.why;rows.innerHTML='';note.textContent=''}
  else{
    box.innerHTML=`<p>${r.cap}</p><strong>${r.sum}</strong><small>${r.sub}</small>`;
    // 꼭 알아야 할 한 문장만 보이고 나머지는 접어 둔다
    const [first,...rest]=r.note.replace(/요\. /g,'요.\n').split('\n');
    rows.innerHTML=r.rows;note.textContent=first+' 실제 세금은 다를 수 있어요.';
    more.querySelector('p').textContent=[...rest,`근거는 ${BASIS[kind]}이고 2026년 12월 22일에 확인했어요.`].join(' ');
  }
}
function sync(){
  for(const b of dlg.querySelectorAll('[data-p]'))b.setAttribute('aria-pressed',String(String(V[b.dataset.p])===b.dataset.v));
  const on={first:V.homes===1&&V.first,one:V.homes===1,many:V.homes>1,old:V.owners===1&&V.pub>12*T.EOK,line:V.giver==='parent'||V.giver==='grand',prior:V.prior>=10000000};
  for(const e of dlg.querySelectorAll('[data-if]'))e.hidden=!on[e.dataset.if];
  for(const e of dlg.querySelectorAll('[data-if][hidden] [aria-invalid]'))e.removeAttribute('aria-invalid');
  // 내 예산이 이미 들어 있으면 단추는 숨기고, 값을 바꾸면 되돌릴 수 있게 다시 보인다.
  const mb=dlg.querySelector('[data-mine]');if(mb)mb.hidden=V.price===V.mine;
  markPub();result();
}
function read(e){
  const {m,n}=e.dataset;
  if(m){
    const v=eok(e.value),s=dlg.querySelector(`[data-say="${m}"]`),bad=Number.isNaN(v);
    V[m]=bad?0:v;e.toggleAttribute('aria-invalid',bad);if(bad)e.setAttribute('aria-invalid','true');
    s.className=bad?'bad':'';s.textContent=bad?'억 단위 숫자로 입력해 주세요':v?words(v)+(m==='price'&&v===V.mine?' · 내 예산':''):s.dataset.hint;
  }else if(n){
    const v=num(e.value),bad=Number.isNaN(v)||(n==='kids'&&v%1>0);
    V[n]=bad?0:v;if(bad)e.setAttribute('aria-invalid','true');else e.removeAttribute('aria-invalid');
  }else if(e.dataset.d)V[e.dataset.d]=e.value;
  else if(e.dataset.c)V[e.dataset.c]=e.checked;
}
function draw(){
  for(const b of dlg.querySelectorAll('[data-kind]'))b.setAttribute('aria-pressed',String(b.dataset.kind===kind));
  dlg.querySelector('form').innerHTML=FORM[kind]();
  dlg.querySelector('.kinds').hidden=kind==='net';if(kind==='net')dlg.querySelector('h2').textContent='집을 팔면 남는 돈';
  for(const s of dlg.querySelectorAll('[data-say]'))s.dataset.hint=s.textContent;
  for(const e of dlg.querySelectorAll('form input')){
    const {m,n,d,c}=e.dataset;
    if(m){e.value=toEok(V[m]/T.MAN);read(e)}
    else if(n)e.value=V[n]||'';
    else if(d)e.value=V[d]||'';
    else if(c)e.checked=!!V[c];
  }
  const a=dlg.querySelector('a.go');a.textContent=LINK[kind][0];a.href=LINK[kind][1];
  sync();
  if(kind==='holding'){if(PUB&&PUB!=='fail')drawPub();else askPub()}
}
function build(){
  dlg=document.createElement('dialog');dlg.className='taxPage';dlg.setAttribute('aria-labelledby','taxTitle');
  dlg.innerHTML=`<header><button type="button" data-shut aria-label="뒤로">${window.homeIcon?.('back')||'‹'}</button><h2 id="taxTitle">부동산 세금 계산</h2></header><div class="in"><div class="kinds" role="group" aria-label="세금 선택">${KIND.map(([k,t,w])=>`<button type="button" data-kind="${k}" aria-label="${t}, ${w}">${t}</button>`).join('')}</div><div class="res" role="status"></div><form novalidate></form><div class="rows"></div><button type="button" class="useNet" data-use hidden>이 금액 입력하기</button><p class="taxNote"></p><details class="taxBase"><summary>계산 기준</summary><p></p></details><a class="go" target="_blank" rel="noopener"></a></div>`;
  dlg.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if('shut' in b.dataset)dlg.close();
    else if('use' in b.dataset){const n=V.left,use=V.use;dlg.close();if(n!=null)use?.(n)}
    else if(b.dataset.kind){kind=b.dataset.kind;draw();dlg.scrollTop=0}
    else if('mine' in b.dataset){const e=dlg.querySelector('[data-m=price]');e.value=toEok(V.mine/T.MAN);read(e);sync()}
    else if('again' in b.dataset)askPub();
    else if('low' in b.dataset||'high' in b.dataset)setPub(PUB.rows[V.pubAt]['low' in b.dataset?2:3]*T.MAN);
    else if(b.dataset.p){const v=b.dataset.v;V[b.dataset.p]=/^\d$/.test(v)?+v:v;sync()}
  });
  // 만원으로 적은 값은 칸을 벗어날 때 억으로 바꿔 적는다.
  dlg.addEventListener('change',e=>{const t=e.target;if(t.dataset?.m&&/^\d{4,7}$/.test(t.value.replace(/[\s,]/g,'')))t.value=String(eok(t.value)/T.EOK)});
  dlg.addEventListener('input',e=>{
    if('area' in e.target.dataset){V.pubAt=+e.target.value;const r=PUB.rows[V.pubAt];drawPub();setPub(r[2]===r[3]?r[2]*T.MAN:0);dlg.querySelector('[data-area]').focus({preventScroll:true});return}
    read(e.target);sync()});
  dlg.addEventListener('submit',e=>e.preventDefault());
  // 적은 돈은 화면을 닫으면 지운다
  dlg.addEventListener('close',()=>{dlg.remove();dlg=null});
  document.body.append(dlg);
}
window.openTax=(c={})=>{
  if(dlg)return;
  const man=x=>Number.isFinite(+x)&&+x>0?Math.round(+x)*T.MAN:0,price=man(c.price);
  V={price,area:+c.area||0,homes:1,adj:!!c.reg,first:!!c.first,pub:0,owners:window.XBG?.solo?1:2,age:0,years:0,
    buy:man(c.buy)||price,sell:man(c.recent),cost:0,from:/^\d{4}-\d\d$/.test(c.from||'')?c.from:ym(),to:c.from?ym():ym(24),live:c.from?0:2,adjBuy:!!c.reg&&!c.from,
    amount:0,giver:'parent',wed:false,prior:0,priorTax:0,estate:0,finance:0,spouse:false,kids:0};
  V.mine=price?0:man(window.X_taxPrice?.());
  // 알고 있는 예산과 생애최초 여부를 넣어 두어 열자마자 금액이 보이게 한다.
  if(V.mine){V.price=V.mine;if(c.first==null)V.first=!!window.X_taxFirst?.()}
  V.home=c.home?.jb?c.home:null;V.pubAt=0;PUB=null;
  kind=c.kind==='net'||KIND.some(([k])=>k===c.kind)?c.kind:'acquire';
  const sg=c.sg||c.home?.sg;V.wide=!!window.HMFee?.shrink(sg)||c.home?.ty==='빌라'&&V.area>0&&V.area<=60&&price>0&&price<=(/^(11|28|41)/.test(sg)?6:3)*1e8;V.perk=!!window.HMFee?.perk(sg);V.loan=0;V.left=null;V.use=c.use;if(kind==='net')Object.assign(V,{from:'',to:ym(),live:0,adjBuy:false});
  build();draw();dlg.showModal();dlg.scrollTop=0;dlg.querySelector('[data-shut]').focus({preventScroll:true});
  window.XBG?.browseTrail?.modal(dlg,()=>window.openTax(c));
};
// 앱 화면의 단추: <button data-tax='{"price":50000}'>
document.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-tax]');if(!b)return;
  let c={};try{c=JSON.parse(b.dataset.tax)||{}}catch{}
  window.openTax(c);
});
})();

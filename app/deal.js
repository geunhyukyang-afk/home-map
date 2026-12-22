/* 집을 사는 순서를 작은 할 일로 나눈 목록과 기한 계산. 화면은 index.html의 gView가 그린다.
   단계 {k,t,subs}, 할 일 {k,t,d,b,go,due,only,src}
   due [기준일, 날수, 종류]: 기준일은 sign 계약일, bal 잔금일, move 이사일. 날수가 음수면 그 전, '1m'은 한 달 뒤.
       종류 law는 법이나 대출 약속으로 정해진 기한, tip은 미리 해 두기를 권하는 날.
   only: 그 조건이 아니라고 확인된 사람에게는 숨긴다(모르면 보인다). reg 규제지역, first 생애최초, rent 세 들어 사는 집
   체크 열쇠는 '단계.할일'이고, 단계 열쇠만 있는 옛 체크는 그 단계를 모두 확인한 것으로 읽는다.
   기준(2026-12-23 확인)
     거래 신고와 해제 신고 30일: 찾기쉬운 생활법령정보(부동산 거래 신고하기)
     자금조달계획서: 규제지역은 금액과 상관없이, 그 밖은 6억 이상. 계약금 보낸 증빙은 2026-02-10 이후 계약부터
     토지거래허가 15일: 서울부동산정보광장, 구리시(쉬는 날 빼고). 서울 전역과 경기 12곳은 2027-06-30까지
     소유권이전등기 60일: 찾기쉬운 생활법령정보, 경기부동산포털. 전입신고 14일: 주민등록법
     생애최초 취득세 감면: 2026-01-01부터 석 달 안 전입 조건이 없어지고 3년 안에 팔거나 세를 주면 다시 낸다(금천구청)
     수도권과 규제지역 주담대는 6개월 안 전입: 금융위원회 2025-06-27
     디딤돌 신청 때와 1개월 안 전입: KB국민은행 디딤돌 안내(주택도시기금 취급 은행)
     세 든 집 해지는 알린 날부터 3개월: 찾기쉬운 생활법령정보(묵시의 갱신) */
(function(root){
'use strict';
const LAW={
  report:['찾기쉬운 생활법령정보','https://www.easylaw.go.kr/CSA/template/hwp/csm/666/2-2-2-14/parsed/content.view.html'],
  fund:['KB부동산 안내','https://kbthink.com/realestate/issue/hosing-260504.html'],
  permit:['서울부동산정보광장','https://land.seoul.go.kr/land/other/contractGuide.do'],
  deed:['경기부동산포털','https://gris.gg.go.kr/reb/tradeStepGuide.do'],
  first:['금천구청','https://www.geumcheon.go.kr/portal/contents.do?key=4561'],
  fsc:['금융위원회','https://www.fsc.go.kr/no010101/84824'],
  didim:['KB국민은행 디딤돌 안내','https://kbthink.com/loan-guide/didimdol.html'],
  lease:['찾기쉬운 생활법령정보','https://www.easylaw.go.kr/CSA/template/hwp/csm/629/4-4-1-11/parsed/content.view.html'],
  check:['찾기쉬운 생활법령정보','https://www.easylaw.go.kr/CSA/template/hwp/csm/1704/2-1-1-3/parsed/content.view.html'],
  nts:['국세청','https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=239020']
};
const IROS='https://www.iros.go.kr/',GOV='https://www.gov.kr/';
const BUY=[
 {k:'money',t:'돈 확인',subs:[
  {k:'limit',t:'우리 예산 확인',d:'빌릴 수 있는 돈과 매달 갚을 돈을 봐요.',b:'갚을 돈 보기',go:'data-gdcalc'},
  {k:'debt',t:'갚고 있는 빚 정리',d:'신용대출과 할부가 있으면 빌릴 수 있는 돈이 줄어요.'},
  {k:'bank',t:'은행 두 곳 넘게 상담',d:'같은 사람도 은행마다 한도와 금리가 달라요.',b:'상담 적기',go:'data-gdbank'},
  {k:'home',t:'지금 사는 집 빼는 날',d:'자동으로 늘어난 계약은 집주인이 연락받고 석 달 뒤에 끝나요.',only:'rent',src:LAW.lease}]},
 {k:'visit',t:'집 보기',subs:[
  {k:'see',t:'집 안 살펴보기',d:'물 새는 곳, 물 세기, 햇빛, 소음을 봐요.',b:'볼 것 열기',go:'data-gdvisit'},
  {k:'time',t:'다른 시간에 한 번 더',d:'낮, 밤, 출근 시간이 달라요.',b:'임장 코스',go:'data-avw="route"'},
  {k:'fee',t:'관리비와 주차 묻기',d:'겨울 관리비와 저녁 주차 자리를 물어봐요.'},
  {k:'who',t:'누가 살고 있는지',d:'세입자가 있으면 언제 나가는지 계약서로 확인해요.'},
  {k:'kb',t:'KB시세 확인',d:'은행은 부르는 값보다 KB시세를 보는 일이 많아요.',b:'KB부동산',go:'https://kbland.kr/'}]},
 {k:'reg',t:'등기부 보기',subs:[
  {k:'own',t:'집주인 이름',d:'등기부 소유자와 파는 사람이 같은지 봐요.',b:'등기부 넣기',go:'deed',src:LAW.check},
  {k:'debt',t:'빚과 압류',d:'근저당, 압류, 신탁이 있으면 언제 지우는지 물어봐요.',b:'등기부 넣기',go:'deed'},
  {k:'bld',t:'건축물대장',d:'허가 없이 고친 곳이 있으면 대출이 막힐 수 있어요.',b:'정부24',go:GOV,src:LAW.check},
  {k:'permit',t:'허가가 필요한 곳인지',d:'토지거래허가구역이면 계약 전에 허가부터 받아요.',b:'토지이음',go:'https://www.eum.go.kr/',only:'reg',src:LAW.permit}]},
 {k:'pre',t:'가계약',subs:[
  {k:'term',t:'조건 먼저 글로 남기기',d:'값, 잔금일, 대출이 안 될 때 돌려받을지를 문자로 정해요.'},
  {k:'acct',t:'돈 받는 계좌',d:'계좌 주인이 등기부 소유자인지 봐요.'},
  {k:'permit',t:'거래 허가 받기',d:'쉬는 날을 빼고 15일까지 걸려요. 받기 전 계약은 효력이 없어요.',only:'reg',src:LAW.permit}]},
 {k:'sign',t:'계약',subs:[
  {k:'reg',t:'등기부 다시 보기',d:'계약하는 날 새로 떼어 봐요.',b:'인터넷등기소',go:IROS,due:['sign',0,'tip']},
  {k:'id',t:'집주인 신분증',d:'대신 온 사람이면 위임장과 인감증명서도 봐요.',due:['sign',0,'tip']},
  {k:'loan',t:'특약: 대출이 안 나올 때',d:'계약을 풀고 계약금을 돌려받는다고 적어요.',due:['sign',0,'tip']},
  {k:'fix',t:'특약: 고칠 곳과 근저당',d:'누가 고치는지, 언제 지우는지 적어요.',due:['sign',0,'tip']},
  {k:'date',t:'잔금일 맞추기',d:'대출 심사와 지금 집 보증금 받는 날에 맞춰요.',b:'날짜 넣기',go:'data-gddate'},
  {k:'keep',t:'계약금 보낸 기록 두기',d:'거래 신고할 때 내야 해요.',src:LAW.fund}]},
 {k:'report',t:'거래 신고',subs:[
  {k:'file',t:'신고됐는지 확인',d:'계약하고 30일 안이에요. 중개사가 있으면 중개사가 해요.',b:'신고 누리집',go:'https://rtms.molit.go.kr/',due:['sign',30,'law'],src:LAW.report},
  {k:'fund',t:'자금조달계획서',d:'규제지역은 모든 집, 그 밖은 6억 이상이면 내요.',b:'신고 누리집',go:'https://rtms.molit.go.kr/',due:['sign',30,'law'],src:LAW.fund}]},
 {k:'loan',t:'대출 신청',subs:[
  {k:'pick',t:'은행 고르기',d:'한도, 금리, 조건을 비교해서 정해요.',b:'상담 비교하기',go:'data-gdbank',due:['bal',-60,'tip']},
  {k:'doc',t:'서류 준비',d:'한 달 안에 뗀 것만 받는 서류가 많아요.',b:'정부24',go:GOV,due:['bal',-55,'tip'],src:LAW.didim,
   list:['신분증','매매계약서','주민등록등본','가족관계증명서','재직과 소득 서류','건강보험 자격득실 확인서','인감증명서와 인감도장','등기부등본']},
  {k:'apply',t:'대출 신청하기',d:'디딤돌을 창구에서 받으면 잔금 50일 전까지예요. 다른 대출은 은행이 말한 날로 바꿔요.',due:['bal',-50,'tip'],src:LAW.didim},
  {k:'wait',t:'심사 기다리기',d:'은행이 말한 결과 날을 적어 두면 그날 알려 드려요.'},
  {k:'ok',t:'승인 내용 확인',d:'나온 금액과 금리가 상담 때와 같은지 봐요.',b:'상담 비교하기',go:'data-gdbank',due:['bal',-14,'tip']},
  {k:'day',t:'돈 나오는 시각 확인',d:'잔금 시각과 맞는지 은행과 법무사에게 물어봐요.',due:['bal',-3,'tip']}]},
 {k:'tax',t:'잔금과 등기',subs:[
  {k:'cap',t:'이체 한도 올리기',d:'하루에 보낼 수 있는 돈이 잔금보다 많아야 해요.',due:['bal',-3,'tip']},
  {k:'reg',t:'등기부 마지막 확인',d:'돈을 보내기 바로 전에 새로 떼어 봐요.',b:'인터넷등기소',go:IROS,due:['bal',0,'tip']},
  {k:'off',t:'집주인 빚 지우기',d:'근저당을 갚고 지우는 서류까지 냈는지 봐요.',due:['bal',0,'tip']},
  {k:'bill',t:'관리비와 공과금 정산',d:'관리비, 가스, 전기, 수도를 잔금 날까지로 나눠요.',due:['bal',0,'tip']},
  {k:'key',t:'잔금 내고 열쇠 받기',d:'집 안을 한 번 더 보고 현관 번호를 바꿔요.',due:['bal',0,'tip']},
  {k:'tax',t:'취득세 내기',d:'잔금 낸 날부터 60일 안이에요. 등기하려면 먼저 내야 해요.',b:'취득세 계산',go:'tax',due:['bal',60,'law'],src:LAW.deed},
  {k:'first',t:'생애최초 감면 신청',d:'최대 200만 원이에요. 3년 안에 팔거나 세를 주면 다시 내요.',only:'first',due:['bal',60,'law'],src:LAW.first},
  {k:'deed',t:'내 이름으로 등기',d:'잔금 낸 날부터 60일 안이에요. 법무사에게 맡겼으면 끝났는지 봐요.',b:'인터넷등기소',go:IROS,due:['bal',60,'law'],src:LAW.deed}]},
 {k:'move',t:'이사와 전입신고',subs:[
  {k:'book',t:'이사 예약',d:'승강기 쓰는 시간도 관리사무소에 말해요.',due:['move',-30,'tip']},
  {k:'dep',t:'살던 집 보증금 받기',d:'받는 날이 잔금일보다 늦으면 그 사이 돈이 필요해요.',only:'rent',due:['move',0,'tip']},
  {k:'in',t:'전입신고',d:'이사하고 14일 안에 해요.',b:'정부24',go:GOV,due:['move',14,'law']},
  {k:'stay',t:'대출 전입 약속 지키기',d:'대출마다 들어가 살아야 하는 날이 달라요. 은행에 물어봐요.'},
  {k:'name',t:'가스, 전기, 수도 이름 바꾸기',d:'이사 며칠 전에 가스 연결도 예약해요.',due:['move',-3,'tip']},
  {k:'ded',t:'연말정산 준비',d:'살 때 공시가격 6억 이하면 이자를 공제받을 수 있어요.',b:'홈택스',go:'https://www.hometax.go.kr/',src:LAW.nts}]}
];
const WARN=['토지거래허가구역이면 허가를 먼저 받아요.','실거래보다 많이 싸면 까닭을 먼저 물어봐요.'];
// 은행에서 물어볼 것. 공개된 기준이 없어 상담에서만 알 수 있는 것들이다.
const ASK=['집값을 얼마로 보나요? KB시세인가요, 감정가인가요?','방 공제로 얼마를 빼나요?','지금 있는 대출과 카드가 한도에 얼마나 영향을 주나요?','배우자와 소득을 합치면 한도가 얼마나 달라지나요?','금리는 고정인가요, 바뀌나요? 우대 조건은요?','일찍 갚으면 수수료가 얼마인가요?','심사는 며칠 걸리고 언제까지 신청하나요?','잔금 날 오전에 돈이 나오나요?'];
const KIND=['은행 대출','디딤돌','보금자리론','다른 대출'];
const STATE=['상담함','신청함','심사 중','승인','안 됨'];

const day=s=>/^\d{4}-\d\d-\d\d$/.test(String(s||''))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const real=s=>{try{return day(s)}catch{return false}};
function plus(s,n){
  const d=new Date(s+'T00:00:00Z'),m=/^(-?\d+)m$/.exec(n);
  if(!m){d.setUTCDate(d.getUTCDate()+Number(n));return d.toISOString().slice(0,10)}
  // 달로 세는 기한은 같은 날짜, 그 달에 없는 날이면 그 달 마지막 날
  const at=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+Number(m[1]));
  d.setUTCDate(Math.min(at,new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()));
  return d.toISOString().slice(0,10)
}
const left=(s,today)=>Math.round((Date.parse(s+'T00:00:00Z')-Date.parse(today+'T00:00:00Z'))/864e5);
const has=(c,k,s)=>!!(c&&(c[k]||c[k+'.'+s]));

// 고른 대출에 맞는 전입 기한 하나만 앞세운다. 확인한 규정이 없는 대출은 날짜를 만들지 않는다.
function stay(kind,zone){
  if(kind==='디딤돌')return {d:'디딤돌은 대출받고 한 달 안에 들어가 살아야 해요.',due:['bal','1m','law'],src:LAW.didim};
  if(kind==='은행 대출'&&(zone==='cap'||zone==='reg'))return {d:'수도권과 규제지역은 대출받고 6개월 안에 들어가 살아야 해요.',due:['bal','6m','law'],src:LAW.fsc};
  return null
}
// ctx {reg,first,rent}: true, false, 모르면 null
function plan(steps,ctx={}){
  return steps.map(s=>({...s,subs:(s.subs||[{k:'all',t:s.t,d:s.d,b:s.b,go:s.go}]).filter(x=>!x.only||ctx[x.only]!==false).map(x=>s.k==='move'&&x.k==='stay'?{...x,...stay(ctx.kind,ctx.zone)}:x)}))
}
// 두 사람이 적은 것은 칸마다 나중에 적은 쪽을 쓴다. x는 지운 표시.
function merge(a,b){
  const out={};
  for(const f of ['m','d','b']){
    out[f]={};
    for(const src of [a,b])for(const [id,v] of Object.entries(src?.[f]||{}))if(v&&(!out[f][id]||(v.at||0)>(out[f][id].at||0)))out[f][id]=v;
    for(const id of Object.keys(out[f]))if(out[f][id].x)delete out[f][id]
  }
  return out
}
// 할 일의 기한. 사람이 적은 날이 먼저다.
function dueOf(x,id,info){
  const own=info?.m?.[id]?.d;if(real(own))return {day:own,law:false,own:true};
  const at=x.due&&info?.d?.[x.due[0]]?.v;
  return real(at)?{day:plus(at,x.due[1]),law:x.due[2]==='law',own:false}:null
}
// 체크 합친 것(c)과 적은 것(info)으로 할 일을 한 줄로 편다.
function flat(steps,c,info,today){
  return steps.flatMap((s,i)=>s.subs.map(x=>{
    const id=s.k+'.'+x.k,due=dueOf(x,id,info);
    return {i,s,x,id,done:has(c,s.k,x.k),due,n:due?left(due.day,today):null,ing:!!info?.m?.[id]?.s,m:info?.m?.[id]||{}}
  }))
}
// 지금 할 일: 늦은 것(정해진 기한 먼저), 이레 안에 올 것, 하고 있는 것, 그다음 순서.
function todo(rows,max=3){
  const L=rows.filter(r=>!r.done),rank=r=>r.n!=null&&r.n<0?(r.due.law||r.due.own?0:1):r.n!=null&&r.n<=7?2:r.ing?3:4;
  return L.map((r,j)=>({r,j,g:rank(r)})).sort((a,b)=>a.g-b.g||(a.g<3?a.r.n-b.r.n:0)||a.j-b.j).slice(0,max).map(x=>x.r)
}
function when(r){
  if(r.n==null)return r.ing?'하는 중':'';
  if(r.n<0)return r.due.law||r.due.own?-r.n+'일 지났어요':'미리 할 날이 지났어요';
  return r.n?r.n+'일 남았어요':'오늘이에요'
}
// 옛 "집 사는 순서" 여덟 칸의 체크를 지금 단계로 옮긴다. 후보 고르기는 여기에 없는 단계라 뺀다.
const OLD=[['money'],[],['visit'],['reg'],['pre','sign'],['loan'],['tax'],['move']];
const fromOld=d=>Object.fromEntries(OLD.flatMap((L,i)=>d?.[i]?L.map(k=>[k,1]):[]));
// 단계째 해 둔 옛 체크에서 한 칸만 풀면 나머지는 그대로 남긴다.
function flip(c,step,k,on){
  const out={...c},id=step.k+'.'+k;
  if(on){out[id]=on;return out}
  if(out[step.k]){const at=out[step.k];delete out[step.k];for(const x of step.subs)out[step.k+'.'+x.k]??=at}
  delete out[id];return out
}
const api={BUY,WARN,ASK,KIND,STATE,plan,merge,flat,todo,when,plus,left,real,has,flip,fromOld,stay};
if(typeof module==='object'&&module.exports)module.exports=api;else root.HMDeal=api;
})(typeof window==='object'?window:globalThis);

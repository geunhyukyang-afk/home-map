/* 집을 살 때 받을 수 있는 대출의 자격과 한도. 돈은 만원, 금리는 연 %.
   기준(2026-12-23 확인)
   디딤돌    주택도시기금 "일반대출 안내": 소득·집값·면적·한도·금리표, LTV 70%(지방 생애최초 80%), DTI 60%,
             대출액 = 담보 평가액×LTV − 소액임차보증금, 지방 집 0.2%p 인하, 신혼 한 사람 소득 6천만 이하 예외
   보금자리론 한국주택금융공사 상품 안내: 2026년 12월 아낌e 금리, LTV 70%(아파트 아님 65%), DTI 60%,
             규제지역은 0.2%p 가산하고 LTV와 DTI를 10%p씩 줄임(생애최초와 실수요자는 줄이지 않음), DSR 적용 제외
   은행      금융위원회 2025-10-15 대책: 수도권과 규제지역은 시가 15억 이하 6억, 25억 이하 4억, 넘으면 2억, 심사 금리 +3.0%p
             지방은 +0.75%p가 2027-06-30까지(2026-12-10 가계부채 점검회의), 그 뒤는 3단계 1.5%p로 봄
             LTV: 규제지역 40%(서민·실수요자 60%), 비규제 70%, 생애최초 70%(지방 80%). DSR 40%
   오피스텔  주택이 아니어서 디딤돌과 보금자리론은 안 된다(보금자리론 업무처리기준 제8장). 은행은 비주택 담보로 보아 LTV 70%이고,
             비주택까지 묶인 토지거래허가구역만 40%(금융위원회 2025-10-15 대책 문답). 6억 한도는 주택담보대출에만 있다.
             DSR은 나눠 갚으면 실제 갚는 돈으로 보고(2023-04-24), 심사 금리는 3단계 기본 1.5%p. 방 공제는 뺀 값으로 본다.
   규제지역  국토교통부 지정(2025-10-16, 2026-07-01). 투기과열지구와 조정대상지역 목록이 같다.
   소액임차보증금 주택임대차보호법 시행령(2026-07-01 시행: 서울 5,500 / 과밀억제권역·세종·용인·화성·김포 4,800 / 광역시·안산·광주·파주·이천·평택 2,800 / 그 밖 2,500)
   방 공제    소액임차보증금은 집값의 절반까지만 뺀다(시행령 제10조). 디딤돌은 수도권 아파트면 반드시 빼고(2024-12-02부터, 연소득 4천만 이하가
             3억 이하 집을 살 때는 예외), 그 밖에는 모기지신용보증에 들면 안 뺀다. 은행은 모기지보험을 받아 주는 곳이면 안 뺀다.
             보증이나 보험을 쓸 수 있으면 빼지 않은 값이 기본이고, 못 쓸 때의 한도(less)를 함께 돌려준다.
             규제지역인지와는 관계가 없다. 은행마다 보험을 받아 주는 때가 다르니(2026년 하반기에 막았다 푼 은행이 많다) 화면에 꼭 밝힌다.
             보금자리론은 아파트는 안 빼고 연립과 다세대는 방 한 칸을 뺀다(업무처리기준 제7장).
   담보 평가  KB시세 일반평균가, 없으면 한국부동산원 시세, 공시가격, 감정평가 순. 가장 낮은 층은 하한가. 살 값과 견줘 낮은 쪽(보금자리론 업무처리기준 제7장)
   지금 빚    DSR(은행)은 신용대출과 마이너스통장 한도를 5년, 카드론을 3년에 나눠 갚는 것으로 보고 이자를 더한다.
             DTI(정책대출)는 집 담보대출이 아니면 이자만 본다. 이자율은 한국은행 가계대출 평균금리에 1%p를 더한 값
             (2026년 10월 신규취급액 5.02%, 2026-11-25 발표. 다달이 바뀐다)
   새 분양    presale은 청약과 무순위의 잔금대출. 등기 전 아파트를 담보로 잡는 디딤돌(후취담보)은 수도권 아파트에서 2024-12-02 신청분부터 원칙적으로 안 된다.
             신생아 특례, 지방, 아파트가 아닌 집, 연소득 4천만 이하가 3억 이하 집을 살 때는 예외(국토교통부 2024-11-06 https://m.korea.kr/news/policyNewsView.do?newsId=148935934, 2026-12-26 확인).
             보금자리론은 단지마다 공사 지사의 승인을 받아야 한다(업무처리기준 2026-07-31 제9장). 자격이 아니라 단지의 일이라 한도는 내고 이름 옆에 적는다.
   가진 집    heldWhy에 적었다. 집이 있거나 있었으면 생애최초가 아니다.
   자녀       2026-12-24에 원문을 열어 확인. 미성년 자녀 수(kids)와 2년 안에 태어난 아이(baby)를 답한 때만 쓴다.
             디딤돌 2자녀 이상 7천만, 집 6억, 3.2억(위 디딤돌 원문). 자녀와 함께 사는 사람은 단독세대주 제한(3억, 60㎡, 만 30세)을 받지 않는다.
             보금자리론 1자녀 9천만, 2자녀부터 1억과 4억, 우대 2자녀 0.5%p, 3자녀부터 0.7%p(업무처리기준 제2장, 제4장)
             신생아 특례 디딤돌 https://nhuf.molit.go.kr/FP/FP05/FP0503/FP05030801.jsp , 버팀목 …/FP0502/FP05021401.jsp (특례금리는 처음 5년, 전세는 4년)
   순자산     디딤돌과 신생아 특례 디딤돌 5.11억, 버팀목은 모두 3.45억(2026년도). 입력한 돈에서 빚을 뺀 값이 이미 넘을 때만 뺀다.
             보금자리론과 은행 대출에는 없다.
   신혼 보금자리론은 합친 소득이 넘어도 한 사람이 7천만 이하면 된다(2026-10-19 신청부터, 금융위원회 8.13 대책)
   전세대출   2026-12-23에 원문을 열어 확인. rentOffers에 적었다.
             버팀목 https://nhuf.molit.go.kr/FP/FP05/FP0502/FP05020101.jsp , 청년전용 …/FP05020301.jsp , 신혼부부전용 …/FP05020401.jsp
             은행은 주택도시보증공사 전세안심보증의 대출 한도로 본다 https://www.khug.or.kr/hug/web/ig/dl/igdl000001.jsp
   우대금리는 5년만 주거나 서류로 정해지는 것이 많아 넣지 않는다. 보금자리론 신혼 우대는 만기까지라 넣는다. */
(function(root){
'use strict';
const RULE=root.HMRules||(typeof require==='function'?require('./rules.js'):null);  // 숫자는 법령 기준표(rules.js)에서 읽는다
const REG=new Set(['41290','41210','41430','41450','41131','41133','41135','41111','41115','41117','41173','41463','41465','41597','41310']);
// reg 규제지역, cap 수도권(규제지역 아님), local 지방. 지역을 모르면 cap으로 본다.
function zone(sg){
  const s=String(sg||'');
  if(!/^\d{5}$/.test(s))return 'cap';
  if(s.startsWith('11')||REG.has(s))return 'reg';
  return s.startsWith('28')||s.startsWith('41')?'cap':'local'
}
const ZONE={cap:'수도권',reg:'규제지역',local:'지방'};
const T48=/^(28(?!710|720)|41150|41310|41360|41450|4128|4111|4113|4117|4119|41210|41290|41430|41410|41390|36110|4146|4159|41570)/;
const T28=/^(26(?!710)|27(?!710|720)|30|31(?!710)|29|12|4127|41610|41480|41500|41220)/;
// 지역 번호가 없으면 그 지역 종류에서 가장 크게 빠지는 값을 쓴다.
function small(sg,z='cap'){
  const s=String(sg||'');
  const R=RULE.v('room');
  if(!/^\d{5}$/.test(s))return {reg:R.seoul,cap:R.crowd,local:R.metro}[z];
  return s.startsWith('11')?R.seoul:T48.test(s)?R.crowd:T28.test(s)?R.metro:R.rest
}
const pay=(A,r,n)=>{if(!A)return 0;if(!r)return A/n;const i=r/1200;return A*i/(1-(1+i)**-n)};
const borrow=(p,r,n)=>{if(!(p>0))return 0;const i=r/1200;return i?p*(1-(1+i)**-n)/i:p*n};
const col=y=>y<=10?0:y<=15?1:y<=20?2:3;
function didim(I,y){const r=RULE.v('didim').find(([c])=>I<=c);return r?[r[2][col(y)],r[1]]:[null,'']}
const bogeum=y=>{const BO=RULE.v('bogeum');return (BO.find(([t])=>y<=t)||BO[5])[1]};
const bankCap=v=>RULE.v('bankCap').find(([top])=>v<=top)[1];
const stress=(z,day)=>{const S=RULE.v('stress');return z==='local'?(day<=S.localUntil?S.local:S.localAfter):S.cap};
// 이미 집이 있을 때(hold: sell 새 집을 사면서 팔 예정, keep 그대로 둠) 이 상품이 안 되는 까닭. 되면 빈 글.
// 은행: 수도권과 규제지역은 1주택자가 집을 팔지 않으면 LTV 0%, 6개월 안에 팔면 무주택과 같다(금융위원회 2025-06-27 https://www.fsc.go.kr/no010101/84824).
//       지방은 집을 그대로 둘 때의 비율을 공식 원문으로 확인하지 못해 숫자를 만들지 않는다.
// 디딤돌: 신청일에 무주택 세대주(https://housing.gg.go.kr/html/24208.do). 보금자리론: 무주택이나 기한 안에 파는 일시적 2주택(하나은행 상품 안내).
function heldWhy(kind,hold,z){
  if(hold!=='sell'&&hold!=='keep')return '';
  if(kind==='디딤돌')return '집이 없는 세대만 돼요';
  if(hold==='sell')return '';
  if(kind==='보금자리론')return '지금 집을 팔아야 돼요';
  return z==='local'?'집이 있으면 한도가 은행마다 달라요. 상담이 필요해요':'지금 집을 팔지 않으면 안 돼요'
}
// 순자산 기준(만원). 기금 대출에만 있다.
const ASSET=RULE.v('asset');
// 신생아 특례 금리표. 소득 상한마다 [10, 15, 20, 30년], 전세는 보증금 [5천만, 1억, 1.5억, 넘음]
const NB=RULE.v('baby');
// 합친 소득 1.3억까지, 둘 다 벌면 한 사람이 1.3억을 넘지 않을 때 2억까지. 혼인신고를 하지 않은 부모도 둘의 소득을 합쳐 본다.
function babyWhy(earn,total){return earn.some(p=>p.inc>13000)||total>(earn.length>1?20000:13000)?earn.length>1?'소득 기준을 넘어요':'연봉이 1억 3,000만을 넘어요':''}
const pct=x=>+x.toFixed(2),M=n=>{n=Math.round(n);const e=Math.floor(n/10000),m=n%10000;return [e?e.toLocaleString('ko-KR')+'억':'',m||!e?m.toLocaleString('ko-KR')+'만':''].filter(Boolean).join(' ')};

// 지금 갚는 대출 하나를 한 달 돈으로 바꾼다. k 종류, amt 빌린 돈(마이너스통장은 한도), r 금리, mon 실제로 내는 돈
// paid 실제로 내는 돈, dsr 은행 심사가 보는 돈, dti 정책대출 심사가 보는 돈
const DEBT={loan:['신용대출',5],line:['마이너스통장',5],card:['카드론',3],month:['할부·현금서비스·학자금',0],home:['집 담보대출',0]};
const LOANAVG=RULE.v('loanAvg');
function debtMonth(d){
  if(d?.k==='sum')return {paid:d.paid||0,dsr:d.dsr||0,dti:d.dti||0};  // 상대가 합계만 나눠 준 것
  const t=DEBT[d?.k];if(!t)return {paid:0,dsr:0,dti:0};
  const mon=d.mon>0?d.mon:0,amt=d.amt>0?d.amt:0;
  if(!t[1])return {paid:mon,dsr:mon,dti:mon};
  const own=amt*(d.r>0?d.r:0)/1200,dsr=amt/t[1]/12+own;
  return {paid:mon||(d.k==='card'?dsr:own),dsr,dti:amt*(RULE.v('loanAvg')+1)/1200}
}

/* price 살 값, value 담보 평가액(모르면 price), people [{w,inc,age}], couple 혼인신고했거나 석 달 안에 결혼,
   first 생애최초, debt 종류를 모르는 대출의 한 달 원리금, debts [{w 누구,k,amt,r,mon}] 종류를 아는 대출, bankRate 은행 금리, day 오늘(YYYY-MM-DD),
   deduct 보증이나 보험을 못 쓰는 것으로 보고 방 공제를 모두 뺄지
   돌려주는 것: 대출마다 kind(상품 묶음), amt(한도), by(한도를 정한 것), less(방 공제를 빼는 은행일 때의 한도), check(더 확인할 자격), why(안 되는 까닭), test(갚을 힘 심사) */
function offers({price,value,area,villa,office,rural,zone:z='cap',sg,people=[],couple,wed:young=couple,first,hold='',years:y=30,debt=0,debts=[],bankRate,bankNote,day,deduct,kids=0,baby,presale}){
  if(hold==='sell'||hold==='keep')first=false;
  const V=value>0?value:price,base=Math.min(price,V),n=y*12,L=[],big=area!=null&&area>85;
  const total=people.reduce((s,p)=>s+(p.inc||0),0);
  const earners=people.filter(p=>p.inc>0);
  const units=couple?[{w:'',inc:total}]:earners.length?earners:[{w:'',inc:0}];
  // 살 값과 평가액 가운데 하나라도 넘으면 안 되는 상품이 있어 둘 다 넘긴다.
  // 혼자 명의면 그 사람 빚만, 함께면 두 사람 빚을 모두 넣는다. 누구 것인지 모르면 모두에게 넣는다.
  const names=new Set(people.map(p=>p.w));
  const owed=(u,k)=>debts.reduce((s,d)=>s+(couple||!u.w||d.w===u.w||!names.has(d.w)?debtMonth(d)[k]:0),debt);
  const room=Math.min(small(sg,z),Math.floor(V/2));
  const newOff=!!presale&&z!=='local'&&!villa&&!(total<=RULE.v('didimTerm').spareInc&&V<=RULE.v('didimTerm').sparePrice);
  function add(kind,name,u,{why,ltv,cut=0,free,lim,rate,note,rule,over,check,five}){
    const it={kind,base:name,n:name+(u.w&&!couple?' · '+u.w+' 명의':''),w:u.w||'',r:rate,bs:note||'',why:'',amt:0,pay:0};if(five)it.five=true;
    if(!why&&!office)why=heldWhy(kind,hold,z);
    if(!why&&kind==='디딤돌'&&newOff&&!five)why='수도권 새 아파트 잔금에는 안 돼요';
    if(!why&&!(u.inc>0))why='연봉을 넣어야 해요';
    if(why){it.why=why;if(!L.some(x=>x.why===why&&x.n===it.n))L.push(it);return}
    const own=owed(u,rule.kind==='DSR'?'dsr':'dti'),most=borrow(u.inc*rule.share/12-own,rate+(rule.add||0),n);
    const off=cut&&(!free||deduct)?cut:0,floor=v=>Math.max(0,Math.floor(v/100+1e-6)*100);  // 9억의 70%가 6억 2,999만으로 셈해지는 끝자리 오차를 막는다
    const tries=[[base*ltv-off,'집값의 '+Math.round(ltv*100)+'%'+(off?'에서 방 공제 '+M(cut)+' 뺀 값':'')],[lim,over||'상품 최대'],[most,'소득 기준']];
    const [v,by]=tries.reduce((a,b)=>b[0]<a[0]?b:a);
    it.amt=floor(v);if(check)it.check=check;it.by=by;it.pay=Math.round(pay(it.amt,rate,n));it.ltv=ltv;
    it.test={kind:rule.kind,limit:rule.share*100,rate:pct(rate+(rule.add||0)),add:rule.add||0,inc:u.inc,debt:own,paid:owed(u,'paid'),years:y};
    if(cut){it.cut=cut;const less=floor(Math.min(base*ltv-cut,lim,most));if(less<it.amt)it.less=less}
    if(!it.amt)it.why=by==='소득 기준'?(own?'갚고 있는 대출이 많아요':'소득 기준에 못 미쳐요'):'집값이 낮아 받을 수 있는 대출이 없어요';
    L.push(it)
  }
  if(office){
    for(const n of ['디딤돌','보금자리론'])add(n,n,units[0],{why:'오피스텔은 대상이 아니에요',rule:{}});
    for(const u of units)add('은행','오피스텔 담보대출',u,{ltv:.7,cut:room,lim:Infinity,rate:bankRate,rule:{kind:'DSR',share:.4,add:1.5},note:bankNote});
    return L
  }
  const D=RULE.v('didimTerm'),B=RULE.v('bogeumTerm');
  // 수도권 밖 읍·면 가운데 도시지역이 아닌 곳은 100㎡(혼자 명의 70㎡)까지 된다. 도시지역인지는 알 수 없어 한도는 내지 않고 확인하라고만 한다.
  const wideOff=(lim,more,say=lim+'㎡를 넘는 집이에요')=>rural&&z==='local'&&area<=more?'읍·면은 '+more+'㎡까지 될 수 있어 확인 필요':say;
  const two=kids>=2,rich=u=>(couple||!u.w?people.reduce((s,p)=>s+(p.net||0),0):people.find(p=>p.w===u.w)?.net||0)>ASSET.buy?'순자산이 '+M(ASSET.buy)+'을 넘어요':'';
  // 신혼은 합친 소득이 넘어도 한 사람 소득이 기준 안이면 그 사람 소득만으로 심사받는다.
  const solo=lim=>earners.filter(p=>p.inc<=lim).sort((a,b)=>b.inc-a.inc)[0];
  const long=y>30?'30년 안으로만 돼요':'';
  const local=z==='local',off=local?D.localOff:0,dti={kind:'DTI',share:D.dti};

  const spare=local||villa||total<=D.spareInc&&V<=D.sparePrice;
  // 신혼가구는 혼인신고 뒤 7년까지다. 넘은 부부는 일반 기준(소득 6천만, 생애최초 7천만, 5억 이하 집, 2억과 2.4억)으로 본다.
  if(couple&&!young){
    const top=first||two?D.incFirst:D.inc,cost=two?D.priceBig:D.price,[rate,band]=didim(total,y);
    add('디딤돌',two?'디딤돌 2자녀':first?'디딤돌 생애최초':'디딤돌 일반',units[0],{why:long||rich(units[0])||(total>top?'합친 연봉이 '+M(top)+'을 넘어요':V>cost?cost/10000+'억을 넘는 집이에요':big?wideOff(D.area,100):''),
      ltv:first&&local?D.ltvFirstLocal:D.ltv,cut:room,free:spare,lim:two?D.limBig:first?D.limFirst:D.lim,rate:rate==null?0:pct(rate-off),rule:dti,note:'소득 '+band});
  }else if(couple){
    // 생애최초 신혼가구는 금리표가 0.3%p 낮다(하나은행 디딤돌 상품 공시 2026-11-26). 합친 소득이 8,500만을 넘으면 해당 없다.
    const one=total>D.incWed?solo(D.wedOne):null,u=one||units[0],low=first&&!one,rate=one?RULE.v('didim')[3][2][col(y)]+.3:didim(total,y)[0]-(low?.3:0);
    add('디딤돌','디딤돌 신혼',u,{why:long||rich(units[0])||(total>D.incWed&&!one?'합친 연봉이 '+M(D.incWed)+'을 넘어요':V>D.priceBig?D.priceBig/10000+'억을 넘는 집이에요':big?wideOff(D.area,100):''),
      ltv:first&&local?D.ltvFirstLocal:D.ltv,cut:room,free:spare,lim:D.limBig,rate:rate==null?0:pct(rate-off),rule:dti,
      note:one?one.w+' 소득만으로 심사':'소득 '+didim(total,y)[1]+(low?' · 생애최초 신혼 금리':'')});
  }else if(kids>0)for(const u of units){
    const top=first||two?D.incFirst:D.inc,cost=two?D.priceBig:D.price,[rate,band]=didim(u.inc,y);
    add('디딤돌',two?'디딤돌 2자녀':first?'디딤돌 생애최초':'디딤돌 일반',u,{why:long||rich(u)||(u.inc>top?'연봉이 '+M(top)+'을 넘어요':V>cost?cost/10000+'억을 넘는 집이에요':big?wideOff(D.area,100):''),
      ltv:first&&local?D.ltvFirstLocal:D.ltv,cut:room,free:spare,lim:two?D.limBig:first?D.limFirst:D.lim,rate:rate==null?0:pct(rate-off),rule:dti,note:'소득 '+band+' · 혼자 명의'});
  }else for(const u of units){
    const top=first?D.incFirst:D.inc,[rate,band]=didim(u.inc,y);
    add('디딤돌',first?'디딤돌 생애최초':'디딤돌 일반',u,{why:long||rich(u)||(u.age!=null&&u.age<D.soloAge?'혼자 명의는 만 '+D.soloAge+'세부터예요':u.inc>top?'연봉이 '+M(top)+'을 넘어요':V>D.soloPrice?'혼자 명의는 '+D.soloPrice/10000+'억 이하 집만 돼요':area!=null&&area>D.soloArea?wideOff(D.soloArea,70,'혼자 명의는 '+D.soloArea+'㎡ 이하만 돼요'):''),
      ltv:first&&local?D.ltvFirstLocal:D.ltv,cut:room,free:spare,lim:first?D.soloLimFirst:D.soloLim,rate:rate==null?0:pct(rate-off),rule:dti,note:'소득 '+band+' · 혼자 명의',check:u.age==null?'만 '+D.soloAge+'세부터라 생년월일 확인 필요':''});
  }

  // 신생아 특례. 금리는 처음 5년만이고 그 뒤에 오르므로 five로 알린다.
  if(kids>0&&baby)for(const u of units){
    const why0=babyWhy(earners,total),rate=NB.find(([c])=>total<=c)?.[1][col(y)];
    add('디딤돌','신생아 특례 디딤돌',u,{why:long||rich(u)||why0||(V>D.babyPrice?D.babyPrice/10000+'억을 넘는 집이에요':big?wideOff(D.area,100):''),
      ltv:first&&local?D.ltvFirstLocal:D.ltv,cut:room,free:spare,lim:D.babyLim,rate:rate==null?0:pct(rate-off),rule:dti,note:'처음 5년 금리',five:true});
  }

  // 생애최초는 지방 아파트에서 80%까지(수도권과 규제지역은 70%, 금융위원회 2025-06-27 https://www.fsc.go.kr/no010101/84824). 연립과 다세대는 확인하지 못해 65% 그대로 둔다.
  for(const u0 of units){
    const top=two?B.incTwo:kids>0?B.incKid:young?B.incWed:B.inc,one=young&&u0.inc>top?solo(B.inc):null,u=one||u0,wed=young&&total<=B.inc;
    const ease=first||u0.inc<=B.inc,less=z==='reg'&&!ease;
    add('보금자리론',first?'보금자리론 생애최초':'보금자리론',u,{why:u0.inc>top&&!one?(couple?'합친 연봉이 ':'연봉이 ')+M(top)+'을 넘어요':Math.max(price,V)>B.price?B.price/10000+'억을 넘는 집이에요':'',
      ltv:pct((villa?B.ltvVilla:first&&local?B.ltvFirstLocal:B.ltv)-(less?B.regLess:0)),cut:villa?room:0,lim:first?B.limFirst:two?B.limTwo:B.lim,rate:pct(bogeum(y)-(wed?B.wedOff:kids>0&&baby&&u0.inc<=B.inc?B.babyOff:0)-(kids>=3?B.threeOff:two?B.twoOff:0)+(z==='reg'?B.regAdd:0)),rule:{kind:'DTI',share:B.dti-(less?B.regLess:0)},
      note:[presale?'단지 승인 확인':'',y+'년 고정',wed?'신혼 '+B.wedOff+'%\u2060포인트 우대':kids>0&&baby&&u0.inc<=B.inc?'신생아 '+B.babyOff+'%\u2060포인트 우대':'',two?'자녀 '+(kids>=3?B.threeOff:B.twoOff)+'%\u2060포인트 우대':'',z==='reg'?'규제지역 '+B.regAdd+'%\u2060포인트 가산':'',one?one.w+' 소득만으로 심사':''].filter(Boolean).join(' · ')});
  }

  for(const u of units){
    // 서민·실수요자(연소득 9천만 이하, 무주택)는 60%. 집값 기준은 투기과열지구 9억 이하(조정대상지역만이면 8억). 앱의 규제지역은 모두 투기과열지구라 9억으로 본다(금융위원회 2022-11-10 https://www.fsc.go.kr/no010101/78887, KB 2026-02-24 기준 표).
    const K=RULE.v('bankLtv'),plain=z==='reg'&&u.inc<=K.needInc&&V<=K.needPrice?K.regNeed:z==='reg'?K.reg:K.open,plus=stress(z,day||''),
      // 지방 생애최초 80%는 대출이 6억을 넘을 수 없다(은행업감독규정 별표 6 제2장 2-바(2), 2026-12-27 확인). 집값의 70%가 6억보다 크면 일반 비율이 더 크다.
      big8=base*K.open<=K.firstTop;
    add('은행','은행 주담대',u,{why:!local&&y>30?'수도권과 규제지역은 30년까지예요':'',ltv:first?(local?big8?K.firstLocal:K.open:K.first):plain,cut:room,free:true,lim:local?first&&big8?K.firstTop:Infinity:bankCap(V),over:'정부가 정한 한도',
      rate:bankRate,rule:{kind:'DSR',share:K.dsr/100,add:plus},note:bankNote});
  }
  return L
}
/* 전세대출. dep 보증금, capital 수도권인지, people [{w,inc,age}], couple 결혼(예정)이라 소득을 합치는지, wed 혼인 7년 안이거나 석 달 안에 결혼,
   hold 가진 집, big 85㎡를 넘는 집만 찾는지, rent 계약 기간에 내는 월세의 합, owe 지금 빚의 한 달 이자, bankRate 은행 금리(가정)
   이자만 내고 원금은 계약이 끝날 때 갚는 것으로 본다. */
const BT=RULE.v('rentRate');
function rentOffers({dep,capital=true,people=[],couple,wed=couple,hold='',big,rent=0,owe=0,bankRate,bankNote,kids=0,baby}){
  const L=[],total=people.reduce((t,p)=>t+(p.inc||0),0),earn=people.filter(p=>p.inc>0);
  const units=couple?[{w:'',inc:total,young:people.some(p=>p.age!=null&&p.age>=19&&p.age<35),ageOff:people.some(p=>p.age==null)}]
    :(earn.length?earn:[{w:'',inc:0,age:null}]).map(p=>({w:earn.length>1?p.w:'',inc:p.inc,age:p.age,young:p.age!=null&&p.age>=19&&p.age<35,ageOff:p.age==null}));
  const two=kids>=2,rich=u=>(couple||!u.w&&!people.some(p=>p.inc>0)?people.reduce((s,p)=>s+(p.net||0),0):(u.w?people.find(p=>p.w===u.w):earn[0])?.net||0)>ASSET.rent;
  const N=RULE.v('rentTerm');
  const own=hold==='sell'||hold==='keep',off=capital?0:N.localOff,step=(v,A)=>{const i=A.findIndex(x=>v<=x);return i<0?A.length:i};
  const add=(kind,u,{why,ratio,lim,top,rate,cap=Infinity,note})=>{
    if(!why&&kind!=='은행'&&rich(u))why='순자산이 '+M(ASSET.rent)+'을 넘어요';
    if(!why&&!(u.inc>0))why='연봉 입력 필요';
    if(!why&&dep>top)why='보증금 '+M(top)+'까지만 돼요';
    if(!why&&big&&kind!=='은행')why=N.area+'㎡까지만 돼요';
    const tries=why?[]:[[(dep-(kind==='은행'?rent:0))*ratio,'보증금의 '+Math.round(ratio*100)+'%'],[lim,'상품 최대'],[cap,'소득 기준']],[v,by]=why?[0,'']:tries.reduce((a,b)=>b[0]<a[0]?b:a),amt=Math.max(0,Math.floor(v/100+1e-9)*100);
    if(!why&&!amt)why=by==='소득 기준'?'소득 기준에 못 미쳐요':'받을 수 있는 대출이 없어요';
    L.push({kind,base:kind==='은행'?'은행 전세대출':kind,n:(kind==='은행'?'은행 전세대출':kind)+(u.w?' · '+u.w+' 명의':''),w:u.w,r:rate,bs:note||'',amt,by,why:why||'',pay:Math.round(amt*rate/1200)})
  };
  for(const u of units){
    const band=BT.find(([c])=>u.inc<=c),low=earn.filter(p=>p.inc<=N.inc).sort((a,b)=>b.inc-a.inc)[0],alone=!couple&&u.age!=null&&u.age<N.aloneAge;
    if(couple&&wed){
      const one=total>N.incWed?low:null,rate=one?BT.at(-1)[2]+N.wedOneAdd-off:band?band[1][step(dep,N.depSteps)]-off:0;
      add('신혼 버팀목',one?{...u,w:one.w,inc:one.inc}:u,{why:own?'집이 없는 세대만 돼요':total>N.incWed&&!one?'합친 연봉이 '+M(N.incWed)+'을 넘어요':'',ratio:N.ratioBig,lim:capital?N.wedLim[0]:N.wedLim[1],top:capital?N.wedTop[0]:N.wedTop[1],rate:pct(rate)})
    }else{
      add('청년 버팀목',u,{why:own?'집이 없는 세대만 돼요':u.inc>N.inc?'연봉이 '+M(N.inc)+'을 넘어요':u.young?'':u.ageOff?'생년월일 확인 필요':'만 34세까지만 돼요',ratio:N.ratioBig,lim:alone?N.youngLimAlone:N.youngLim,top:N.youngTop,rate:band?pct(band[2]-off):0,note:alone?'만 '+N.aloneAge+'세 미만은 60㎡까지':''});
      add('버팀목',u,{why:own?'집이 없는 세대만 돼요':u.inc>(two?N.incTwo:N.inc)?'연봉이 '+M(two?N.incTwo:N.inc)+'을 넘어요':'',ratio:two?N.ratioBig:N.ratio,lim:two?capital?N.wedLim[0]:N.wedLim[1]:capital?N.lim[0]:N.lim[1],top:two?capital?N.wedTop[0]:N.wedTop[1]:capital?N.top[0]:N.top[1],rate:band?pct(band[3][step(dep,N.depSteps.slice(0,2))]-off):0})
    }
    if(kids>0&&baby){
      const rate=NB.find(([c])=>total<=c)?.[2][step(dep,N.depSteps)];
      add('신생아 특례 버팀목',u,{why:own?'집이 없는 세대만 돼요':babyWhy(earn,total),ratio:N.ratioBig,lim:N.babyLim,top:capital?N.babyTop[0]:N.babyTop[1],rate:rate==null?0:pct(rate-off),note:'처음 4년 금리'})
    }
    // 신혼(연소득 6천만 이하)과 청년(5천만 이하)은 보증금의 90%, 최대 금액도 크다.
    const K=N.bank,ease=couple&&wed&&u.inc<=K.easeWed||u.young&&u.inc<=K.easeYoung;
    add('은행',u,{ratio:ease?K.ratioEase:K.ratio,lim:own?K.limOwn:capital?(ease?K.limEase[0]:K.lim[0]):ease?K.limEase[1]:K.lim[1],top:capital?K.top[0]:K.top[1],rate:bankRate,cap:(u.inc*K.dsr-owe*12)/bankRate*100,note:bankNote})
  }
  return L
}
// 이 보증금에서 need만큼 빌릴 수 있는 대출 가운데 금리가 가장 낮은 것.
const rentPick=(o,own,need)=>rentOffers({...o,dep:own+need}).filter(x=>!x.why&&x.amt>=need).sort((a,b)=>a.r-b.r)[0]||null;
// 가진 돈으로 들어갈 수 있는 가장 큰 보증금. 상품마다 보증금 상한이 달라 큰 쪽부터 100만씩 살핀다.
// ok를 주면 그 조건에 맞는 대출만 본다(기금 대출만, 매달 이자 얼마까지).
function rentMax(o,own,ok=()=>true){
  for(let need=45000;need>0;need-=100){const x=rentPick(o,own,need);if(x&&ok(x,need*x.r/1200))return {loan:need,dep:own+need,o:x}}
  return {loan:0,dep:own,o:null}
}
// 이 대출을 받으면 한 해에 갚는 돈이 소득의 몇 %인지. rate를 주면 심사 금리가 아닌 그 금리로 본다.
function share(o,amt=o?.amt,rate=o?.test?.rate,debt=o?.test?.debt){
  const t=o?.test;if(!t||!(t.inc>0))return null;
  return (pay(amt,rate,t.years*12)+debt)*12/t.inc*100
}
const api={rentOffers,rentPick,rentMax,heldWhy,DEBT,debtMonth,LOANAVG,zone,ZONE,small,offers,share,didim,bogeum,stress,bankCap,pay,borrow,REG};
if(typeof module==='object'&&module.exports)module.exports=api;else root.HMLoan=api;
})(typeof window==='object'?window:globalThis);

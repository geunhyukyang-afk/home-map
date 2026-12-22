/* 집을 살 때 받을 수 있는 대출의 자격과 한도. 돈은 만원, 금리는 연 %.
   기준(2026-12-23 확인)
   디딤돌    주택도시기금 "일반대출 안내": 소득·집값·면적·한도·금리표, LTV 70%(지방 생애최초 80%), DTI 60%,
             대출액 = 담보 평가액×LTV − 소액임차보증금, 지방 집 0.2%p 인하, 신혼 한 사람 소득 6천만 이하 예외
   보금자리론 한국주택금융공사 상품 안내: 2026년 12월 아낌e 금리, LTV 70%(아파트 아님 65%), DTI 60%,
             규제지역은 0.2%p 가산하고 LTV와 DTI를 10%p씩 줄임(생애최초와 실수요자는 줄이지 않음), DSR 적용 제외
   은행      금융위원회 2025-10-15 대책: 수도권과 규제지역은 시가 15억 이하 6억, 25억 이하 4억, 넘으면 2억, 심사 금리 +3.0%p
             지방은 +0.75%p가 2027-06-30까지(2026-12-10 가계부채 점검회의), 그 뒤는 3단계 1.5%p로 봄
             LTV: 규제지역 40%(서민·실수요자 60%), 비규제 70%, 생애최초 70%(지방 80%). DSR 40%
   규제지역  국토교통부 지정(2025-10-16, 2026-07-01). 투기과열지구와 조정대상지역 목록이 같다.
   소액임차보증금 주택임대차보호법 시행령(2023-02-21 시행, 2026년에도 그대로)
   우대금리는 5년만 주거나 서류로 정해지는 것이 많아 넣지 않는다. 보금자리론 신혼 우대는 만기까지라 넣는다. */
(function(root){
'use strict';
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
  if(!/^\d{5}$/.test(s))return {reg:5500,cap:4800,local:2800}[z];
  return s.startsWith('11')?5500:T48.test(s)?4800:T28.test(s)?2800:2500
}
const pay=(A,r,n)=>{if(!A)return 0;if(!r)return A/n;const i=r/1200;return A*i/(1-(1+i)**-n)};
const borrow=(p,r,n)=>{if(!(p>0))return 0;const i=r/1200;return i?p*(1-(1+i)**-n)/i:p*n};
const DD=[[2000,'2천만 이하',[2.85,2.95,3.05,3.10]],[4000,'2천만~4천만',[3.20,3.30,3.40,3.45]],[7000,'4천만~7천만',[3.55,3.65,3.75,3.80]],[8500,'7천만~8천5백만',[3.90,4.00,4.10,4.15]]];
const col=y=>y<=10?0:y<=15?1:y<=20?2:3;
function didim(I,y){const r=DD.find(([c])=>I<=c);return r?[r[2][col(y)],r[1]]:[null,'']}
const BO=[[10,5.00],[15,5.10],[20,5.15],[30,5.20],[40,5.25],[50,5.30]];
const bogeum=y=>(BO.find(([t])=>y<=t)||BO[5])[1];
const bankCap=v=>v<=150000?60000:v<=250000?40000:20000;
const stress=(z,day)=>z==='local'?(day<='2027-06-30'?.75:1.5):3;
const pct=x=>+x.toFixed(2),M=n=>Math.round(n).toLocaleString('ko-KR')+'만';

/* price 살 값, value 담보 평가액(모르면 price), people [{w,inc,age}], couple 혼인신고했거나 석 달 안에 결혼,
   first 생애최초, debt 지금 갚는 다른 대출의 한 달 원리금, bankRate 은행 금리, day 오늘(YYYY-MM-DD)
   돌려주는 것: 대출마다 kind(상품 묶음), amt(한도), by(한도를 정한 것), why(안 되는 까닭), test(갚을 힘 심사) */
function offers({price,value,area,villa,zone:z='cap',sg,people=[],couple,first,years:y=30,debt=0,bankRate,bankNote,day}){
  const V=value>0?value:price,base=Math.min(price,V),n=y*12,L=[],big=area!=null&&area>85;
  const total=people.reduce((s,p)=>s+(p.inc||0),0);
  const earners=people.filter(p=>p.inc>0);
  const units=couple?[{w:'',inc:total}]:earners.length?earners:[{w:'',inc:0}];
  // 살 값과 평가액 가운데 하나라도 넘으면 안 되는 상품이 있어 둘 다 넘긴다.
  function add(kind,name,u,{why,ltv,cut=0,lim,rate,room,note,rule,over}){
    const it={kind,base:name,n:name+(u.w&&!couple?' · '+u.w+' 명의':''),w:u.w||'',r:rate,bs:note||'',why:'',amt:0,pay:0};
    if(!why&&!(u.inc>0))why='연봉을 넣어야 해요';
    if(why){it.why=why;if(!L.some(x=>x.why===why&&x.n===it.n))L.push(it);return}
    const most=borrow(u.inc*rule.share/12-debt,rate+(rule.add||0),n);
    const tries=[[base*ltv-cut,'집값의 '+Math.round(ltv*100)+'%'+(cut?'에서 '+M(cut)+' 뺀 값':'')],[lim,over||'상품 최대'],[most,'소득 기준']];
    const [v,by]=tries.reduce((a,b)=>b[0]<a[0]?b:a);
    it.amt=Math.max(0,Math.floor(v/100)*100);it.by=by;it.pay=Math.round(pay(it.amt,rate,n));it.ltv=ltv;
    it.test={kind:rule.kind,limit:rule.share*100,rate:pct(rate+(rule.add||0)),add:rule.add||0,inc:u.inc,debt,years:y};
    if(!it.amt)it.why=by==='소득 기준'?(debt?'지금 갚는 대출이 많아요':'소득 기준에 못 미쳐요'):'집값이 낮아 빌릴 수 있는 돈이 없어요';
    L.push(it)
  }
  // 신혼은 합친 소득이 넘어도 한 사람 소득이 기준 안이면 그 사람 소득만으로 심사받는다.
  const solo=lim=>earners.filter(p=>p.inc<=lim).sort((a,b)=>b.inc-a.inc)[0];
  const long=y>30?'30년 안으로만 돼요':'';
  const local=z==='local',off=local?.2:0,dti={kind:'DTI',share:.6};

  if(couple){
    const one=total>8500?solo(6000):null,u=one||units[0],rate=one?DD[3][2][col(y)]+.3:didim(total,y)[0];
    add('디딤돌','디딤돌 신혼',u,{why:long||(total>8500&&!one?'합친 연봉이 8,500만을 넘어요':V>60000?'6억을 넘는 집이에요':big?'85㎡를 넘는 집이에요':''),
      ltv:first&&local?.8:.7,cut:small(sg,z),lim:32000,rate:rate==null?0:pct(rate-off),rule:dti,
      note:one?one.w+' 소득만으로 심사':'소득 '+didim(total,y)[1]});
  }else for(const u of units){
    const top=first?7000:6000,[rate,band]=didim(u.inc,y);
    add('디딤돌',first?'디딤돌 생애최초':'디딤돌 일반',u,{why:long||(u.age!=null&&u.age<30?'혼자 명의는 만 30세부터예요':u.inc>top?'연봉이 '+M(top)+'을 넘어요':V>30000?'혼자 명의는 3억 이하 집만 돼요':area!=null&&area>60?'혼자 명의는 60㎡ 이하만 돼요':''),
      ltv:first&&local?.8:.7,cut:small(sg,z),lim:first?20000:15000,rate:rate==null?0:pct(rate-off),rule:dti,note:'소득 '+band+' · 혼자 명의'});
  }

  for(const u0 of units){
    const top=couple?8500:7000,one=couple&&u0.inc>8500?solo(7000):null,u=one||u0,wed=couple&&total<=7000;
    const ease=first||u0.inc<=7000,less=z==='reg'&&!ease;
    add('보금자리론',first?'보금자리론 생애최초':'보금자리론',u,{why:u0.inc>top&&!one?(couple?'합친 연봉이 ':'연봉이 ')+M(top)+'을 넘어요':Math.max(price,V)>60000?'6억을 넘는 집이에요':'',
      ltv:pct((villa?.65:.7)-(less?.1:0)),lim:first?42000:36000,rate:pct(bogeum(y)-(wed?.3:0)+(z==='reg'?.2:0)),rule:{kind:'DTI',share:less?.5:.6},
      note:[y+'년 고정',wed?'신혼 0.3%p 우대':'',z==='reg'?'규제지역 0.2%p 가산':'',one?one.w+' 소득만으로 심사':''].filter(Boolean).join(' · ')});
  }

  for(const u of units){
    const plain=z==='reg'&&u.inc<=9000&&V<=80000?.6:z==='reg'?.4:.7,plus=stress(z,day||'');
    add('은행','은행 주담대',u,{why:!local&&y>30?'수도권과 규제지역은 30년까지예요':'',ltv:first?(local?.8:.7):plain,lim:local?Infinity:bankCap(V),over:'정부가 정한 한도',
      rate:bankRate,rule:{kind:'DSR',share:.4,add:plus},note:bankNote});
  }
  return L
}
// 이 대출을 받으면 한 해에 갚는 돈이 소득의 몇 %인지. rate를 주면 심사 금리가 아닌 그 금리로 본다.
function share(o,amt=o?.amt,rate=o?.test?.rate){
  const t=o?.test;if(!t||!(t.inc>0))return null;
  return (pay(amt,rate,t.years*12)+t.debt)*12/t.inc*100
}
const api={zone,ZONE,small,offers,share,didim,bogeum,stress,bankCap,pay,borrow,REG};
if(typeof module==='object'&&module.exports)module.exports=api;else root.HMLoan=api;
})(typeof window==='object'?window:globalThis);

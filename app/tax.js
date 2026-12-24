/* 부동산 세금 계산. 돈은 모두 원 단위 정수이고, 세목마다 10원 미만을 버린다.
   근거 법령(2026-12-22 국가법령정보센터 원문 확인)
   취득세 지방세법 11조·13조의2·151조, 농어촌특별세법 5조, 지방세특례제한법 36조의3
   보유세 지방세법 111조·111조의2·112조, 같은 법 시행령 109조, 종합부동산세법 8조·9조(2026년 부과분)
   양도세 소득세법 89조·95조·103조·104조(2026-12-22 공포, 판 날로 규정을 나눔)
   증여세·상속세 상속세 및 증여세법 18조~26조, 53조, 53조의2, 57조, 58조, 69조
   범위: 집 한 채 기준. 벗어나는 경우는 ok:false 로 돌려 숫자를 만들지 않는다. */
(function(root){
'use strict';
const RULE=root.HMRules||(typeof require==='function'?require('./rules.js'):null);
const EOK=100000000,MAN=10000;
const cut10=x=>Math.max(0,Math.floor(x/10)*10);
// 세율은 정수(분모 10만)로 곱해 소수 오차를 없앤다
const mul=(won,rate)=>Math.floor(won*Math.round(rate*100000)/100000);
const isWon=x=>Number.isSafeInteger(x)&&x>=0&&x<=500*EOK;
const no=why=>({ok:false,why});
// 누진세율표: [넘는 금액, 그때까지의 세금, 세율]
const step=(base,table)=>{let r=table[0];for(const t of table)if(base>t[0])r=t;return r[1]+mul(base-r[0],r[2])};

/* ── 취득세 ── */
// 6억 초과 9억 이하는 (가액×2/3억−3)%를 소수점 넷째 자리까지 반올림한 비율
function acquireRate(price){
  const Q=RULE.v('acquire');
  if(price<=Q.low*MAN)return Q.rateLow;
  if(price>Q.high*MAN)return Q.rateHigh;
  return (Math.round(price/1500000)-300)/10000;  // 그 사이는 (집값×2/3억−3)%
}
// homes: 이 집을 포함한 세대의 주택 수, adj: 조정대상지역
// wide: 생애최초 감면 한도가 300만원인 집(인구감소지역). 그 밖에는 200만원
function acquire({price,area,homes=1,adj=false,first=false,wide=false}){
  if(!isWon(price)||!price)return no('집값을 입력해 주세요');
  const heavy=homes>=(adj?3:4)?.12:homes>=(adj?2:3)?.08:0;
  const Q=RULE.v('acquire'),rate=heavy||acquireRate(price),big=area>Q.farmArea;
  const main=cut10(mul(price,rate));
  const edu=cut10(heavy?mul(price,.004):Math.floor(main/Math.round(1/Q.edu)));
  const farm=big?cut10(mul(price,heavy===.12?.01:heavy?.006:Q.farm)):0;
  const FC=RULE.v('firstCut'),cut=first&&homes===1&&price<=FC.price*MAN?Math.min(main,(wide?FC.wide:FC.cap)*MAN):0;
  return {ok:true,rate,main,edu,farm,cut,sum:main+edu+farm-cut};
}

/* ── 보유세 (2026년 부과 기준, 1세대 1주택) ── */
const PT_ONE=[[0,0,.0005],[60000000,30000,.001],[150000000,120000,.002],[300000000,420000,.0035]];
const PT_STD=[[0,0,.001],[60000000,60000,.0015],[150000000,195000,.0025],[300000000,570000,.004]];
const JT=[[0,0,.005],[3*EOK,1500000,.007],[6*EOK,3600000,.01],[12*EOK,9600000,.013],[25*EOK,26500000,.015],[50*EOK,64000000,.02],[94*EOK,152000000,.027]];
// pub: 공동주택 공시가격, owners: 1 한 사람 이름, 2 부부 반반
function holding({pub,owners=1,age=0,years=0}){
  if(!isWon(pub)||!pub)return no('공시가격을 입력해 주세요');
  const fair=pub<=3*EOK?.43:pub<=6*EOK?.44:.45,base=mul(pub,fair);
  const main=cut10(step(base,pub<=9*EOK?PT_ONE:PT_STD)),city=cut10(mul(base,.0014)),edu=cut10(mul(main,.2));
  // 종합부동산세는 사람마다 매긴다
  const part=Math.floor(pub/owners),free=owners===1?12*EOK:9*EOK;
  let jong=0,farm=0;
  if(part>free){
    const b=mul(part-free,.6);
    // 이미 낸 재산세 가운데 겹치는 몫(시행령 4조의3). 내 몫의 재산세 × 겹치는 표준세액 ÷ 내 몫의 표준세액.
    // 한 사람 몫이 9억을 넘으므로 겹치는 표준세액은 모두 0.4% 구간이다
    const dup=Number(BigInt(Math.floor(main/owners))*BigInt(mul(mul(b,fair),.004))/BigInt(step(mul(part,fair),PT_STD))),raw=Math.max(0,step(b,JT)-dup);
    const old=owners===1?(age>=70?.4:age>=65?.3:age>=60?.2:0):0,kept=owners===1?(years>=15?.5:years>=10?.4:years>=5?.2:0):0;
    const one=cut10(raw-mul(raw,Math.min(.8,old+kept)));
    jong=one*owners;farm=cut10(mul(one,.2))*owners;
  }
  return {ok:true,fair,base,main,city,edu,property:main+city+edu,jong,farm,sum:main+city+edu+jong+farm};
}

/* ── 양도세 (1세대 1주택) ── */
const INC=[[0,0,.06],[14000000,840000,.15],[50000000,6240000,.24],[88000000,15360000,.35],[150000000,37060000,.38],[300000000,94060000,.4],[500000000,174060000,.42],[1000000000,384060000,.45]];
const months=(a,b)=>{const p=/^(\d{4})-(\d\d)$/;const x=p.exec(a||''),y=p.exec(b||'');return x&&y&&+x[2]>=1&&+x[2]<=12&&+y[2]>=1&&+y[2]<=12?(y[1]-x[1])*12+(y[2]-x[2]):NaN};
// 오래 살거나 갖고 있을 때 빼 주는 비율(소득세법 95조). 판 해로 나눈다
function stayRate(year,hold,live){
  if(hold<3)return 0;
  const h=Math.min(hold,10),l=Math.min(live,10),hh=Math.min(hold,15),ll=Math.min(live,15);
  if(live>=2){
    if(year<2028)return (h*4+l*4)/100;
    if(year===2028)return (h*2+l*6)/100;
    return l*8/100;
  }
  if(year<2028)return hh*2/100;
  if(year===2028)return hh/100;
  return 0;
}
// 산 달과 판 달(YYYY-MM), live: 직접 산 햇수, adjBuy: 살 때 조정대상지역
function transfer({buy,sell,cost=0,from,to,live=0,adjBuy=false,owners=1}){
  if(!isWon(buy)||!buy)return no('산 가격을 입력해 주세요');
  if(!isWon(sell)||!sell)return no('팔 가격을 입력해 주세요');
  const n=months(from,to);
  if(!(n>=0))return no('판 때가 산 때보다 앞서요');
  const hold=Math.floor(n/12),year=+to.slice(0,4);
  if(year<2026)return no('2026년 이후에 파는 경우만 계산해요');
  if(live>hold)return no('산 햇수가 가진 햇수보다 길어요');
  const gain=sell-buy-cost,exempt=hold>=2&&(!adjBuy||live>=2);
  const zero={ok:true,hold,exempt,gain,taxable:0,stay:0,stayRate:0,basic:0,income:0,local:0,sum:0};
  if(gain<=0)return {...zero,free:'loss'};
  if(exempt&&sell<=12*EOK)return {...zero,free:'one'};
  // 12억을 넘는 몫만 (큰 수라 정확한 정수로 나눈다)
  const taxable=exempt?Number(BigInt(gain)*BigInt(sell-12*EOK)/BigInt(sell)):gain;
  const rate=stayRate(year,hold,live);
  const cap=year===2028?20*EOK:year>2028?10*EOK:Infinity;
  const stay=Math.min(mul(taxable,rate),cap);
  const long=year>=2027&&live>=10&&sell<=30*EOK,each=long?25000000:2500000;
  const mine=Math.floor((taxable-stay)/owners),base=Math.max(0,mine-each);
  const one=cut10(hold<1?mul(base,.7):hold<2?mul(base,.6):step(base,INC)),loc=cut10(Math.floor(one/10));
  return {ok:true,hold,exempt,gain,taxable,stay,stayRate:rate,basic:Math.min(mine,each)*owners,income:one*owners,local:loc*owners,sum:(one+loc)*owners};
}

/* ── 증여세 ── */
const GIFT=[[0,0,.1],[EOK,10000000,.2],[5*EOK,90000000,.3],[10*EOK,240000000,.4],[30*EOK,1040000000,.5]];
const FREE={spouse:6*EOK,parent:50000000,grand:50000000,child:50000000,kin:10000000,none:0};
// from: 주는 사람, extra: 혼인·출산 공제로 더 빼는 돈(최대 1억), prior: 10년 안에 같은 사람에게 받은 돈, priorTax: 그때 산출세액
function gift({amount,from='parent',minor=false,extra=0,prior=0,priorTax=0}){
  if(!isWon(amount)||!amount)return no('받을 돈을 입력해 주세요');
  if(!(from in FREE))return no('주는 사람을 골라 주세요');
  const line=from==='parent'||from==='grand',old=prior>=10000000?prior:0;
  const free=line&&minor?20000000:FREE[from],more=line?Math.min(extra,EOK):0;
  const all=amount+old,base=Math.max(0,all-free-more);
  if(base<500000)return {ok:true,free,more,base:0,raw:0,skip:0,paid:0,discount:0,sum:0};
  const raw=step(base,GIFT);
  // 부모를 건너뛰고 받으면 30%, 미성년자가 20억 넘게 받으면 40%를 더한다
  const skip=from==='grand'?mul(raw,minor&&all>20*EOK?.4:.3):0;
  const oldBase=Math.max(0,old-free),limit=oldBase?Number(BigInt(raw)*BigInt(Math.min(oldBase,base))/BigInt(base)):0;
  const paid=old?Math.min(priorTax,limit):0,left=raw+skip-paid,discount=mul(left,.03);
  return {ok:true,free,more,base,raw,skip,paid,discount,sum:cut10(left-discount)};
}

/* ── 상속세 ── */
// estate: 물려받는 재산에서 빚을 뺀 돈, kids: 자녀 수, finance: 그 가운데 예금 등 금융재산에서 금융 빚을 뺀 돈
function inherit({estate,spouse=false,kids=0,finance=0}){
  if(!isWon(estate)||!estate)return no('물려받을 재산을 입력해 주세요');
  if(finance>estate)return no('예금이 전체 재산보다 많아요');
  if(!kids&&!spouse)return no('자녀나 배우자가 있는 경우만 계산해요');
  const each=2*EOK+kids*50000000,basic=kids?Math.max(5*EOK,each):each;
  // 배우자 몫은 법으로 정한 비율대로 나눈다고 본다(자녀 1, 배우자 1.5)
  const share=spouse?(kids?Math.floor(estate*3/(3+2*kids)):estate):0;
  const mate=spouse?Math.max(5*EOK,Math.min(share,30*EOK)):0;
  const fin=finance<=20000000?finance:Math.min(2*EOK,Math.max(20000000,mul(finance,.2)));
  // 장례비는 쓴 돈이 적어도 500만원을 빼 준다(시행령 9조)
  const funeral=Math.min(estate,5000000),free=Math.min(estate-funeral,basic+mate+fin),base=estate-funeral-free;
  if(base<500000)return {ok:true,funeral,basic,mate,fin,base:0,raw:0,discount:0,sum:0};
  const raw=step(base,GIFT),discount=mul(raw,.03);
  return {ok:true,funeral,basic,mate,fin,base,raw,discount,sum:cut10(raw-discount)};
}

const api={acquireRate,acquire,holding,transfer,stayRate,gift,inherit,EOK,MAN};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.HMTax=api;
})(typeof window!=='undefined'?window:globalThis);

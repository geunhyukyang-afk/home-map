/* 집을 살 때 드는 복비와 등기비. 단위는 만원. 모든 화면이 index.html의 buyCost를 거쳐 이 셈을 쓴다.
   기준(2026-12-24 확인)
     복비 상한: 공인중개사법 시행규칙 별표 1. 오피스텔은 85㎡까지 0.5%, 넘으면 0.9%(제20조 제4항)
     복비 부가세 10%: 중개사가 일반과세자일 때. 모르므로 넣는다.
     법무사 보수: 법무사보수기준 2026-08-20 개정. 소유권이전 기본보수 + 취득세 신고 대행 5만 + 채권 대행 4만, 부가세 10% 따로.
       교통비는 법무사마다 달라 넣지 않는다. https://korea.legal/실무자료/법무사-보수표/
     인지세, 등기신청수수료(서면 18,000원): https://www.easylaw.go.kr/CSA/template/hwp/csm/666/2-2-3-15/parsed/content.view.html
       1억 이하 주택은 인지세가 없다. 오피스텔은 이 면제를 받지 않는 것으로 본다.
     국민주택채권: 주택도시기금법 시행령 별표. 시가표준액(공시가격) x 매입률을 사서 바로 되팔 때의 차액.
       공시가격은 집값보다 낮은 것이 보통이라 집값으로 계산하면 가장 큰 값이 된다. 세대마다 공시가격이 달라 하나로 정하지 않는다.
     할인율: 우리은행 1종 국민주택채권 조회(개인). 날마다 바뀐다. 값과 날짜를 함께 고칠 것.
       https://svc.wooribank.com/svc/Dream?withyou=HBNHB0036&cc=c004893%3Ac004893 */
(function(root){
'use strict';
const RULE=root.HMRules||(typeof require==='function'?require('./rules.js'):null);
const BOND=RULE.v('bond');  // 날마다 바뀌는 값. rules.js에서 값과 날짜를 함께 고친다
// [넘는 값, 기본보수, 넘는 돈의 1만분의 몇]
const LAW=[[0,21,0],[5000,21,10],[10000,26,9],[30000,44,8],[50000,60,7],[100000,95,5],[200000,145,4],[2000000,865,1]];
// [이 값부터, 특별시와 광역시, 그 밖] 1천분의 몇
const HOME=[[60000,31,26],[26000,26,21],[16000,23,18],[10000,21,16],[5000,19,14],[2000,13,13]];
const OFFI=[[25000,20,18],[13000,16,14],[1000,10,8]];
// 매입률이 낮은 "그 밖의 지역". 전남광주통합특별시(12)와 세종(36)은 높은 쪽으로 본다.
const low=sg=>/^(41|4[3-8]|5[0-2])/.test(String(sg||''));
function lawyer(P){let r=LAW[0];for(const t of LAW)if(P>t[0])r=t;return (r[1]+(P-r[0])*r[2]/1e4+9)*1.1}
const stamp=(P,office)=>P>100000?35:P>10000?15:!office?0:P>5000?7:P>3000?4:P>1000?2:0;
function bond(P,etc,office){
  const t=(office?OFFI:HOME).find(x=>P>=x[0]);if(!t)return 0;
  // 산 채권은 1만원 단위, 5천원 이상이면 올린다
  return Math.round(P*t[etc?2:1]/1000)*BOND.rate/100
}
function broker(P,ar,office){
  const B=RULE.v('broker');
  if(office)return P*(ar>B.offiArea?B.offiBig:B.offi);
  const r=B.home.find(t=>P<t[0]);return Math.min(P*r[1],r[2]||Infinity)
}
// etc: 매입률이 낮은 지역이면 참. direct: 분양처럼 시행사와 바로 계약해 중개사가 없으면 참
function fees(P,ar,{office=false,etc=false,direct=false}={}){
  const b=direct?0:broker(P,ar,office),f={br:b,vat:b*RULE.v('broker').vat,law:lawyer(P),stamp:stamp(P,office),file:1.8,bond:bond(P,etc,office)};
  f.reg=f.law+f.stamp+f.file+f.bond;return f
}
// 인구감소지역 92곳(여건이 나아져 인구활력+지역으로 나뉜 영광군, 부산 동구, 대구 서구도 부칙 제3조로 지정이 이어진다)과 인구감소관심지역 18곳의 시군구 번호.
// 행정안전부고시 제2026-61호(2026-10-20 시행), 2026-12-24에 원문으로 확인. https://www.law.go.kr/admRulInfoP.do?admRulSeq=2100000287086
// 생애최초 취득세 감면 한도가 인구감소지역 집은 300만원이다(지방세특례제한법 제36조의3 제1항 제1호 라목, 2026-01-01 시행).
const SHRINK=new Set('12710 12720 12730 12740 12750 12760 12770 12780 12790 12800 12820 12830 12840 12850 12860 12870 26140 26170 26200 26410 27170 27200 27720 28710 28720 41250 41800 41820 43150 43720 43730 43740 43760 43800 44150 44180 44230 44710 44760 44770 44790 44810 44825 47170 47210 47230 47250 47280 47730 47750 47760 47770 47820 47830 47840 47920 47930 47940 48220 48270 48720 48730 48740 48820 48840 48850 48860 48870 48880 48890 51190 51230 51720 51730 51750 51760 51770 51780 51790 51800 51820 51830 52180 52190 52210 52720 52730 52740 52750 52770 52790 52800'.split(' '));
const WATCH=new Set('12210 26110 26320 28125 30110 30140 30230 41650 47130 47150 47850 47900 48240 51150 51170 51210 51810 52140'.split(' '));
const sg5=sg=>String(sg||'').slice(0,5);
const shrink=sg=>SHRINK.has(sg5(sg));
// 집이 한 채 있는 사람이 더 살 때의 특례 같은 혜택이 더 있을 수 있는 곳: 수도권 밖의 인구감소지역과 관심지역. 광역시의 구는 빠진다.
const perk=sg=>{const s=sg5(sg);return (SHRINK.has(s)||WATCH.has(s))&&!/^(11|28|41)/.test(s)&&!/^(2[67]|30)[1-6]/.test(s)&&!/^12[23]/.test(s)};
const api={shrink,perk,SHRINK,WATCH,fees,lawyer,stamp,bond,broker,low,BOND};
if(typeof module==='object'&&module.exports)module.exports=api;else root.HMFee=api;
})(typeof window==='object'?window:globalThis);

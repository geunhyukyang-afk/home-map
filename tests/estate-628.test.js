// 부동산 첫 화면: 많이 거래된 집은 건수와 함께 가장 최근 실거래의 금액, 면적, 계약일을 보인다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),kr=v=>v+'만',esc=x=>x,arT=v=>v+'m²',rgT=r=>r.rg;
const line=html.split('\n').find(l=>l.startsWith('const hotRow='));
const hotRow=new Function('kr','esc','arT','rgT',line+';return hotRow')(kr,esc,arT,rgT);
test('금액, 면적, 계약일을 한 묶음으로 보인다',()=>{
  const h=hotRow(['n1','가나','서울 가구 나동','11110',0,33,'26.12.22',17,['26.12.22',3,40650,84.92]],'apt');
  for(const x of ['40650만','전용 84.92m²','12.22 계약','33건 거래','data-rank-size="84.92"'])A.ok(h.includes(x),x);
});
test('금액이 없으면 지어내지 않고 건수만 보인다',()=>{
  const h=hotRow(['n1','가나','서울 가구 나동','11110',0,33,'26.12.22',17],'apt');A.ok(h.includes('<em>33건</em>')&&!h.includes('계약')&&!h.includes('만'));
});
test('목록은 실거래와 출처를 밝히고 지역보다 먼저 나온다',()=>{
  A.ok(html.includes("+'실거래 · 국토교통부 '+day4("));
  A.ok(html.indexOf("${explore&&!near?homeSales():''}${saleFirst?way:''}")<html.indexOf('<div class="doorIntro"><h2>${heading}</h2>'));
});
test('예산을 넣으면 예산 안 거래를 보이고, 자료를 못 받으면 되풀이해 조르지 않는다',()=>{
  A.ok(html.includes("cap=natRank.fit&&!fitBad?budgetCap(kind):0")&&html.includes('rankFit=false;fitBad=true;'));
});

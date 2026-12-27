const {test}=require('node:test'),A=require('node:assert/strict'),P=require('../app/perks.js');
const R=(o={})=>{const r=['305000000001','청년 월세 지원','월세를 덜어 줘요','무주택 청년','월 20만 원','상시신청','','주거',0,0,'','','',5,'20261201'];for(const k in o)r[k]=o[k];return r},T='2026-12-27';
const me={sido:'경기',sgg:'성남시 수정구',lo:30,hi:34,lives:[]};
test('다른 시군구 것은 보이지 않고, 구까지 적은 사람도 시 혜택을 본다',()=>{
  A.ok(P.judge(R({6:'성남시'}),me,T));A.equal(P.judge(R({6:'광주시'}),me,T),null);A.equal(P.judge(R({6:'성남시'}),{...me,sgg:''},T),null);
});
test('나이는 확실히 아닐 때만 빼고, 걸치거나 모르면 확인으로 적는다',()=>{
  A.equal(P.judge(R({8:65}),me,T),null);A.equal(P.judge(R({8:19,9:29}),me,T),null);
  A.deepEqual(P.judge(R({8:19,9:34}),me,T).ask,[]);A.deepEqual(P.judge(R({8:19,9:32}),me,T).ask,['나이 확인']);A.deepEqual(P.judge(R({8:19,9:34}),{...me,lo:null,hi:null},T).ask,['나이 확인']);
});
test('특별한 상황은 고른 사람에게만, 흔한 조건은 확인할 것으로',()=>{
  A.equal(P.judge(R({10:'d'}),me,T),null);A.ok(P.judge(R({10:'d'}),{...me,lives:['d']},T));A.ok(P.judge(R({10:'b'}),{...me,lives:['p']},T));
  A.deepEqual(P.judge(R({10:'dw',11:'h',12:'12'}),me,T).ask,['직장인만','집이 없을 때','소득 기준 있음']);
});
test('기한은 마지막 날짜로 보고, 지난 것은 뒤로 보내되 숨기지 않는다',()=>{
  A.equal(P.until('2026.05.06 ~ 2026.05.19'),'2026-05-19');A.equal(P.until('2026년 12월 31일까지'),'2026-12-31');A.equal(P.until('상시신청'),null);A.equal(P.until('2026.13.40'),null);
  const L=P.find([R({0:'A11111',5:'2026.05.19',13:99}),R({0:'B11111'}),R({0:'C11111',6:'성남시',13:1}),R({0:'B11111'})],me,T);A.deepEqual(L.map(x=>x.r[0]),['C11111','B11111','A11111']);A.equal(L[2].over,true);
});
test('주제, 찾기, 주소',()=>{
  A.equal(P.topic(R()),'집');A.equal(P.topic(R({1:'결혼 축하금'})),'결혼·출산');A.equal(P.topic(R({1:'가',2:'나'})),'그 밖');
  const L=P.find([R()],me,T);A.equal(P.search(L,'월세 청년').length,1);A.equal(P.search(L,'버스').length,0);A.equal(P.link(R({0:'a"b'})),'https://www.gov.kr/portal/rcvfvrSvc/dtlEx/a%22b');
});
test('이름에 누구 것인지 적혀 있으면 그 상황을 고른 사람에게만 보인다',()=>{
  A.equal(P.judge(R({1:'장애인 결혼상담'}),me,T),null);A.ok(P.judge(R({1:'장애인 결혼상담'}),{...me,lives:['d']},T));A.equal(P.judge(R({1:'어르신 교통비'}),me,T),null);A.ok(P.judge(R({1:'어르신 교통비'}),{...me,lo:65,hi:99},T));
  A.equal(P.judge(R({1:'2025년 임대 모집'}),me,T),null);A.equal(P.until('20250901~20250930'),'2025-09-30');
});
test('형편이 어려운 집만 받는 것은 소득 확인을 적고 뒤로 보낸다',()=>{
  const L=P.find([R({0:'A11111',1:'저소득 월세 지원',13:900}),R({0:'B11111',13:100})],me,T);A.deepEqual(L.map(x=>x.r[0]),['B11111','A11111']);A.deepEqual(L[1].ask,['소득 기준 있음']);
});

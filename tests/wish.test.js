require('./_clock')('2026-12-30T12:00:00+09:00');
// 실행: node --test tests/wish.test.js
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),W=require('../app/wish.js');
const R=f=>JSON.parse(fs.readFileSync(__dirname+'/../app/'+f)),P=W.places({d:R('nat/index.json').d,stations:R('facts/stations.json'),towns:R('facts/towns.json')});
const read=t=>W.read(t,P),one=(t,k)=>read(t).L.find(x=>x.k===k),pick=(o,...K)=>K.map(k=>o?.[k]);
test('금액: 이하, 이상, 대, 범위, 한글 수',()=>{
  for(const [t,lo,hi] of [['5억 이하 아파트',0,50000],['9억원이상',90000,0],['3억에서 5억 사이',30000,50000],['예산은 이억 오천까지',0,25000],['매매 4.5억 안으로',0,45000]])A.deepEqual(pick(one(t,'price'),'lo','hi'),[lo,hi],t);
});
test('층: 싫은 층은 빼고 꼭대기층은 따로',()=>{
  A.equal(one('1층 2층은 피하고 싶어요','floor').min,3);A.equal(one('5층 이상','floor').min,5);
  A.ok(one('꼭대기층 아니면 좋겠어','top'));A.equal(one('3층 이하만','floormax').max,3);
});
test('넓이: 평은 전용 75%로, 타입은 전용 그대로',()=>{
  const a=one('30평대','ar');A.ok(a.lo>74&&a.lo<75&&a.hi>98&&a.hi<100);A.equal(Math.round(one('59타입','ar').lo),59);
});
test('지역: 여러 곳, 빼는 곳, 고르게 할 곳',()=>{
  A.deepEqual(one('분당아니면 상계동','rg').L.map(x=>x.n),['분당','상계동']);A.equal(one('인천은 빼고 경기도','rgno').L[0].n,'인천');
  A.equal(one('경기 광주시 아파트','rg').L[0].many??null,null);
});
test('내 사정: 소득, 모은 돈, 빚, 집 보유',()=>{
  A.deepEqual(pick(one('연봉 6천','inc'),'who','v'),['me',6000]);A.equal(one('아내 연봉은 4천만원','inc').who,'mate');
  A.equal(one('모은 돈은 1억 8천','cash').v,18000);A.deepEqual(pick(one('카드빚 500만원','debt'),'w','amt'),['card',500]);
  A.equal(one('지금 집은 팔 예정이에요','hold').v,'sell');A.equal(one('집이 한 채 있고 안 팔 거예요','hold').v,'keep');A.equal(one('작년에 집 팔았어요','hold').v,'none');A.equal(one('생애최초예요','first').v,'y');
  A.equal(one('집 팔고 신용대출이 9000만원 남아 있어요','debt').amt,9000);A.equal(one('지금 집은 팔고 대출 2억 남아 있어요','debt'),undefined);
});
test('출근: 적은 자리와 시간',()=>{
  const r=read('서울 직장이 강남역이고 40분 안에 가고 싶어요');A.equal(r.L.find(x=>x.k==='work').n,'강남역');A.equal(r.L.find(x=>x.k==='car').min,40);
  A.equal(one('회사가 판교고 걸어서 역까지 10분 이내','car'),undefined);
});
test('자료가 없는 말은 맞춘 척하지 않고, 모르는 말은 버리지 않는다',()=>{
  const r=read('방 3개 남향 강아지 키울 수 있는 집, 쨍한 느낌');A.deepEqual(r.none.map(x=>x.t).sort(),['반려동물','방과 화장실 수','방향과 햇빛']);A.ok(r.rest.join().includes('쨍한'));
});
test('적지 않은 조건은 만들지 않는다',()=>{A.deepEqual(read('').L,[]);A.deepEqual(read('안녕하세요').L,[]);A.deepEqual(read('부산 해운대구').L.map(x=>x.k),['rg'])});
test('손으로 적은 글: 정답과 다르게 읽지 않는다',()=>{
  const {flat,cases}=require('./wish.cases.js');A.ok(cases.length>=100);
  for(const [t,want] of cases){const o=flat(read(t));for(const k in want)A.equal(String(o[k]),String(want[k]),k+' · '+t)}
});
test('바라지 않은 것을 바라는 것으로 뒤집어 읽지 않는다',()=>{
  for(const t of ['1층도 괜찮아요','저층도 상관없어요'])A.equal(one(t,'floormax'),undefined,t);
  A.equal(one('1층은 사생활 때문에 싫습니다','floor').min,2);A.equal(one('2층 이하는 안 되고 꼭대기도 안 돼요','floor').min,3);
  A.equal(one('개별난방은 요금이 많이 나와서 싫어요','heat').no,'개별');A.equal(one('개별난방 원하고 1층은 싫어요','heat').want,'개별');
  A.equal(one('지금 집은 월세 줄 거예요','deal'),undefined);A.equal(one('대출 최대 3억, 송파','price'),undefined);
  A.equal(one('서울에서 출퇴근 1시간','work'),undefined);
  A.equal(one('저층은 피할래요','floormax'),undefined);A.equal(one('저층은 피할래요','floor').min,3);
  A.equal(one('12억 초과는 패스','price').hi,120000);A.equal(one('12억 초과는 패스','price').lo,0);
  A.equal(one('학교 앞은 싫어요','school'),undefined);A.equal(one('꼭 강남 아니어도 되는데 5억','rgno'),undefined);
  A.equal(one('대출은 절대 안 받아요','loan').max,0);A.equal(one('대출 2억 보태서 사려고요','price'),undefined);
  A.equal(one('모아 놓은 건 2억이요','cash').v,20000);A.equal(one('회사는 이천이에요','work').n,'이천시');
  A.equal(one('주차 1.2대 넘게 대전 중구랑 논산','rg').L[0].n,'대전 중구');A.equal(one('동네는 사천 정도','price'),undefined);
  A.equal(one('지은 지 7년 이내 나이는 62살','yr').yr,7);A.equal(one('사는 집 팔 예정이에요 중앙난방','heat').want,'중앙');
  A.equal(one('대전 중구살고 싶어요','rg').L[0].n,'대전 중구');A.equal(one('모은 돈 이천이에요','cash').v,2000);
});
test('자료에 없는 역은 그 동네로 읽고 거리는 확인할 것으로 남긴다',()=>{const r=read('동탄역에서 도보 10분');A.equal(r.L[0].k,'rg');A.deepEqual(r.none.map(x=>x.t),['동탄역까지 거리'])});
test('두 조건을 쉼표 없이 이어 적어도 하나가 사라지지 않는다',()=>{
  const {flat}=require('./wish.cases.js');
  for(const [a,b] of [['중앙난방이어야 해요','안성만 아니면 됩니다'],['56살 직장인','광명 말고 다른 데'],['최소 11억 최대 14억','800세대가 넘는 단지'],['적게는 12억 많게는 14억','5층부터'],['저축 1억','원리금이 월 80만원 넘으면 힘들어요'],['가격은 7-10억','대구 빼고'],['카드빚 4천만원','빌라 매물 찾아요'],['대출 상한 5억','26평 안 넘는 집'],['제 나이 27','대구는 무조건 제외'],['400세대는 돼야 해요','하남 분당 대전 서구 원해요'],['주차 1.2대 넘게','대전 중구랑 논산'],['부부 합산 연봉 1억 1500','29살 직장인'],['개별난방만 돼요','해운대역 앞']]){
    A.deepEqual(flat(read(a+' '+b)),{...flat(read(a)),...flat(read(b))},a+' + '+b)}
});
test('지역과 역 이름을 다른 뜻으로 읽지 않는다',()=>{
  for(const t of ['경기 수원시 팔달구 3억','팔당역 근처 3억','서정리역 근처 3억','팔용동 3억'])A.equal(one(t,'hold'),undefined,t);
  A.equal(one('부산진구 3억','rg').L[0].n,'부산진구');A.equal(one('제주시에서 근무해요','work').n,'제주시');
  A.equal(one('수원으로 매일 출근해요','work').n,'수원');A.equal(one('저층은 안 할래요','floor').min,3);
  A.equal(one('지금 집 팔 거예요','hold').v,'sell');A.equal(one('제 연봉이구천만원이에요','inc').v,9000);
});
test('시군구보다 작은 동네는 그 법정동 안에서만 찾는다',()=>{
  const d=t=>{const x=one(t,'rg').L[0];return (x.dongs||[x.dong]).join()};
  A.equal(d('남양주 다산 6억'),'다산동');A.equal(d('다산신도시'),'다산동');A.equal(d('상암동 5억'),'상암동');A.equal(d('김포 마산동'),'마산동');A.match(d('위례 7억'),/창곡동/);
  A.equal(one('분당 9억','rg').L[0].dong,undefined);A.equal(one('판교 말고 분당 12억','rgno').L[0].n,'판교');
  A.deepEqual(one('울산 동구 북구 빼고 남구 중구 3억대','rg').L.map(x=>x.n),['울산 남구','울산 중구']);
  A.equal(one('10년 넘은 아파트는 싫고 3억','yr').yr,10);A.deepEqual(one('10년 넘은 아파트는 싫고 3억','kind').v,['apt']);
});
test('숫자 뒤에 싫다는 말이 오면 방향이 뒤집힌다',()=>{
 const NO=['싫어요','안 돼요','안 봐요','볼 필요 없어요','사절이에요','빼 주세요','말고요','부담돼요','안 갈래요'],YES=['좋아요','괜찮아요','원해요','찾아요'];
 const lim=(t,k)=>read(t).L.find(x=>x.k===k);
 for(const g of NO){
  for(const w of ['이상은','넘는 건','넘으면'])for(const [q,k] of [['4억','price'],['30평','ar'],['전용 84','ar']]){const x=lim(q+' '+w+' '+g,k);A.ok(!x||x.hi&&!x.lo,q+' '+w+' '+g)}
  for(const w of ['이하는','아래는','밑으로는','안 되는 건'])for(const [q,k] of [['4억','price'],['30평','ar'],['전용 84','ar']]){const x=lim(q+' '+w+' '+g,k);A.ok(!x||x.lo&&!x.hi,q+' '+w+' '+g)}
  A.ok(!lim('500세대 넘는 건 '+g,'hh'));A.ok(!lim('20년 안 되는 건 '+g,'yr'));A.ok(!lim('10층 이하는 '+g,'floormax'));
 }
 for(const g of YES){A.equal(lim('4억 이하면 '+g,'price').hi,40000);A.ok(lim('30평 이상이면 '+g,'ar').lo);A.ok(!lim('30평 이상이면 '+g,'ar').hi);A.equal(lim('500세대 이상이면 '+g,'hh').v,500)}
 for(const t of ['4억보다 작지 않게요','4억 안 되면 안 봐요','4억 이상 아니면 안 봐요']){const x=lim(t,'price');A.ok(x&&x.lo&&!x.hi,t)}
 for(const t of ['4억 안 넘었으면 좋겠어요','4억 이상은 아니면 좋겠어요','4억보다 크지 않게요','4억 이하 아니면 안 봐요']){const x=lim(t,'price');A.ok(x&&x.hi&&!x.lo,t)}
 for(const t of ['500세대 넘지 않게요','500세대 이상은 아니면 좋겠어요','500세대보다 크지 않게요'])A.ok(!lim(t,'hh'),t);
});
test('아이 수를 읽고, 없는 수는 만들지 않는다',()=>{
 for(const [t,n] of [['아이 둘 인천 3억',2],['애기 셋 있어요',3],['아이 하나 연봉 5천',1],['아들 하나 딸 하나',2],['두 아이 키워요',2],['아이 2명 초등학교 근처',2],['아이 있어요',undefined],['3살 아이',undefined]])A.equal(one(t,'kid').n,n,t);
 A.ok(one('아이 계획 있어요','kid').plan);A.equal(one('아이 둘 월급 350','inc').who,'me')
});

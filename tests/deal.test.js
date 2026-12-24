const assert=require('assert'),D=require('../app/deal.js');
const P=D.plan(D.BUY,{});
// 열쇠가 겹치지 않고 옛 아홉 단계가 그대로 있다
assert.deepStrictEqual(P.map(s=>s.k),['money','visit','reg','pre','sign','report','loan','tax','move']);
const ids=P.flatMap(s=>s.subs.map(x=>s.k+'.'+x.k));assert.strictEqual(new Set(ids).size,ids.length);
// 날짜: 30일, 60일, 달 끝, 윤년
assert.strictEqual(D.plus('2027-01-05',30),'2027-02-04');
assert.strictEqual(D.plus('2027-01-05',60),'2027-03-06');
assert.strictEqual(D.plus('2027-01-31','1m'),'2027-02-28');
assert.strictEqual(D.plus('2028-01-31','1m'),'2028-02-29');
assert.strictEqual(D.plus('2027-08-31','6m'),'2028-02-29');
assert.strictEqual(D.plus('2027-03-10',-50),'2027-01-19');
assert(!D.real('2027-02-30')&&!D.real('')&&!D.real('abc')&&D.real('2028-02-29'));
// 옛 단계 체크는 작은 칸을 모두 확인한 것으로 읽고, 한 칸만 풀면 나머지는 남는다
let c={loan:5};const loan=P.find(s=>s.k==='loan');
assert(loan.subs.every(x=>D.has(c,'loan',x.k)));
c=D.flip(c,loan,'wait',0);
assert(!D.has(c,'loan','wait')&&loan.subs.filter(x=>x.k!=='wait').every(x=>D.has(c,'loan',x.k)));
c=D.flip(c,loan,'wait',9);assert(D.has(c,'loan','wait'));
assert.deepStrictEqual(D.fromOld({0:1,1:1,4:1}),{money:1,pre:1,sign:1});
// 두 사람이 적은 것은 나중 것이 이기고, 지운 것은 되살아나지 않는다
const m=D.merge({b:{a:{n:'가',at:1},z:{n:'나',at:1}}},{b:{a:{n:'다',at:2},z:{x:1,at:3}}});
assert.deepStrictEqual(m.b,{a:{n:'다',at:2}});
// 늦은 법정 기한이 가장 앞, 권하는 날은 그다음
const info={m:{'visit.fee':{d:'2027-01-20'}},d:{sign:{v:'2026-12-01'},bal:{v:'2027-02-10'}},b:{}};
const F=D.flat(P,{},info,'2027-01-15'),T=D.todo(F,99);
assert.strictEqual(T[0].x.k,'file');assert.strictEqual(D.when(T[0]),'15일 지났어요');
assert(D.when(T.find(r=>r.id==='loan.apply'))==='권장일이 지났어요');
assert.strictEqual(D.when(F.find(r=>r.id==='visit.fee')),'5일 남았어요');
assert.strictEqual(D.flat(P,{report:1},info,'2027-01-15').filter(r=>r.s.k==='report'&&!r.done).length,0);
// 날짜가 없으면 기한도 없다
assert(D.flat(P,{},{},'2027-01-15').every(r=>r.due===null));
assert.strictEqual(D.todo(D.flat(P,{},{},'2027-01-15'))[0].id,'money.limit');
// 고른 대출에 맞는 전입 기한 하나
const due=(kind,zone)=>D.flat(D.plan(D.BUY,{kind,zone}),{},info,'2027-01-15').find(r=>r.id==='move.stay').due?.day||null;
assert.strictEqual(due('디딤돌','local'),'2027-03-10');
assert.strictEqual(due('은행 대출','cap'),'2027-08-10');
assert.strictEqual(due('은행 대출','local'),null);
assert.strictEqual(due('보금자리론','cap'),null);
// 아닌 것이 확인된 조건만 숨긴다
const n=ctx=>D.plan(D.BUY,ctx).flatMap(s=>s.subs).length;
assert(n({reg:false})===ids.length-2&&n({reg:null})===ids.length&&n({first:false})===ids.length-1&&n({two:false})===ids.length-1&&n({old:false})===ids.length-1&&n({sell:false})===ids.length-3&&n({gift:false})===ids.length-1);
const sold=ctx=>D.flat(D.plan(D.BUY,ctx),{},info,'2027-01-15').find(r=>r.id==='move.sell').due?.day||null;
assert.strictEqual(sold({zone:'reg'}),'2027-08-10');assert.strictEqual(sold({zone:'cap',kind:'은행 대출'}),'2027-08-10');
for(const x of [{zone:'local'},{},{zone:'cap',kind:'보금자리론'},{zone:'reg',loan:false}])assert.strictEqual(sold(x),null);
// 아직 나누지 않은 목록도 그린다
assert.strictEqual(D.plan([{k:'price',t:'시세',d:'값'}])[0].subs[0].k,'all');
console.log('할 일',ids.length,'개, 모두 통과');
// 지금 집 계약을 알리는 기간: 국토교통부 예(2022-12-10에 끝나면 2022-10-10 0시 전까지)와 달 끝
assert.deepStrictEqual(D.lease('2022-12-10','2022-06-09'),{end:'2022-12-10',from:'2022-06-10',by:'2022-10-09',st:'wait'});
for(const [t,st] of [['2022-06-10','now'],['2022-10-09','now'],['2022-10-10','late'],['2022-12-10','late'],['2022-12-11','end']])assert.strictEqual(D.lease('2022-12-10',t).st,st);
assert.strictEqual(D.lease('2027-04-30','2026-12-23').by,'2027-02-27');
assert.strictEqual(D.lease('','2026-12-23'),null);

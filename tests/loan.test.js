// 실행: node --test tests/loan.test.js
const test=require('node:test'),A=require('node:assert/strict'),L=require('../app/loan.js');
const base={price:50000,area:59,years:30,bankRate:5.44,day:'2026-12-23',first:true};
const get=(o,k)=>L.offers({...base,...o}).find(x=>x.kind===k);
const solo=(inc,age=33)=>[{w:'가',inc,age},{w:'나',inc:0,age:null}],duo=(a,b)=>[{w:'가',inc:a,age:33},{w:'나',inc:b,age:32}];
test('지역 종류와 소액임차보증금',()=>{
  for(const [sg,z,s] of [['11680','reg',5500],['41597','reg',4800],['41310','reg',4800],['41113','cap',4800],['41171','cap',4800],['41461','cap',4800],['41591','cap',4800],['28710','cap',2500],['28185','cap',4800],['41270','cap',2800],['41650','cap',2500],['26350','local',2800],['26710','local',2500],['36110','local',4800],['44131','local',2500]])A.deepEqual([L.zone(sg),L.small(sg)],[z,s],sg);
  A.equal(L.zone(undefined),'cap');A.equal(L.REG.size,15)
});
test('디딤돌 신혼: 평가액의 70%에서 소액임차보증금을 뺀다',()=>{
  const o=get({price:40000,couple:true,people:duo(4000,3000)},'디딤돌');
  A.deepEqual([o.amt,o.r],[23200,3.5]);A.match(o.bs,/생애최초 신혼 금리/); // 생애최초 신혼가구 금리표는 0.3%p 낮다
  A.equal(get({price:40000,couple:true,first:false,people:duo(4000,3000)},'디딤돌').r,3.8);A.match(o.by,/4,800만/);
  A.equal(get({price:40000,couple:true,people:duo(4000,3000),sg:'26350',zone:'local'},'디딤돌').less,29200); // 생애최초 80%. 보증에 못 들면 2,800만 공제
  A.equal(get({price:40000,couple:true,people:duo(4000,3000),sg:'26350',zone:'local'},'디딤돌').r,3.3)
});
test('디딤돌 신혼: 합산을 넘어도 한 사람이 6천만 이하면 그 소득만으로, 최고 금리에 0.3%p',()=>{
  const o=get({couple:true,people:duo(6000,5000)},'디딤돌');A.equal(o.r,4.45);A.equal(o.test.inc,6000);
  A.match(get({couple:true,people:duo(7000,6500)},'디딤돌').why,/8,500만/)
});
test('혼인신고 7년이 지난 부부는 신혼이 아니라 일반 기준으로 본다',()=>{
  const c={price:50000,couple:true,wed:false,people:duo(3500,3000),zone:'local',sg:'26350'},d=o=>get({...c,...o},'디딤돌');
  A.deepEqual([d({}).amt,d({first:false,people:duo(3000,3000)}).amt],[24000,20000]);
  A.match(d({price:50001}).why,/5억/);A.match(d({people:duo(4000,3001)}).why,/7,000만/);A.match(d({first:false}).why,/6,000만/);
  const b=o=>get({...c,...o},'보금자리론');A.match(b({people:duo(4000,3001)}).why,/7,000만/);
  A.equal(+(b({}).r-get({...c,wed:true},'보금자리론').r).toFixed(2),.3)
});
test('디딤돌 혼자: 만 30세, 3억, 60㎡, 소득',()=>{
  const p={price:30000,people:solo(5000)};
  A.equal(get(p,'디딤돌').amt,16200);A.equal(get({...p,first:false},'디딤돌').amt,15000);
  A.match(get({...p,people:solo(5000,29)},'디딤돌').why,/만 30세/);A.match(get({...p,price:30001},'디딤돌').why,/3억/);
  A.match(get({...p,area:60.1},'디딤돌').why,/60㎡/);A.match(get({...p,first:false,people:solo(6001)},'디딤돌').why,/6,000만/)
});
test('보금자리론: 규제지역 감액과 가산, 신혼 우대, 6억',()=>{
  const c={couple:true,people:duo(4500,3500)};
  A.deepEqual((({r,ltv,test})=>[r,ltv,test.limit])(get({...c,first:false,zone:'reg'},'보금자리론')),[5.4,.6,50]);
  A.deepEqual((({r,ltv,test})=>[r,ltv,test.limit])(get({...c,zone:'reg'},'보금자리론')),[5.4,.7,60]);
  A.equal(get({...c,people:duo(3500,3500)},'보금자리론').r,4.9);A.equal(get(c,'보금자리론').r,5.2);
  A.equal(get({...c,villa:true},'보금자리론').ltv,.65);
  // 생애최초는 지방 아파트만 80%, 수도권과 규제지역은 70%
  A.equal(get({...c,zone:'local'},'보금자리론').ltv,.8);A.equal(get({...c,zone:'local',first:false},'보금자리론').ltv,.7);A.equal(get({...c,zone:'local',villa:true},'보금자리론').ltv,.65);A.equal(get(c,'보금자리론').ltv,.7);
  A.match(get({...c,price:60001},'보금자리론').why,/6억/);A.match(get({...c,price:58000,value:61000},'보금자리론').why,/6억/)
});
test('은행: 지역과 집값에 따른 LTV와 한도',()=>{
  const p={people:solo(50000),couple:false};
  const b=o=>get({...p,...o},'은행');
  A.equal(b({price:140000,zone:'reg'}).amt,60000);A.equal(b({price:200000,zone:'reg'}).amt,40000);A.equal(b({price:260000,zone:'reg'}).amt,20000);
  A.equal(b({price:100000,first:false,zone:'reg'}).amt,40000);A.equal(b({price:80000,first:false,zone:'reg',people:solo(9000)}).ltv,.6);A.equal(b({price:90000,first:false,zone:'reg',people:solo(9000)}).ltv,.6);A.equal(b({price:90001,first:false,zone:'reg',people:solo(9000)}).ltv,.4);A.equal(b({price:90000,first:false,zone:'reg',people:solo(9001)}).ltv,.4);
  A.equal(b({price:100000,zone:'local'}).amt,70000);A.equal(b({price:100000,zone:'local'}).test.add,.75);
  A.equal(b({price:100000,zone:'local',day:'2027-07-01'}).test.add,1.5);A.match(b({years:40}).why,/30년/)
});
test('은행 한도까지 빌리면 심사 비율이 40%를 넘지 않고, 100만 원 더 빌리면 넘는다',()=>{
  for(const debt of [0,50])for(const zone of ['cap','local']){
    const o=get({price:150000,people:solo(6000),zone,debt},'은행');
    A.equal(o.by,'소득 기준');A.ok(L.share(o)<=40+1e-9);A.ok(L.share(o,o.amt+100)>40)
  }
  A.match(get({people:solo(3000),debt:200},'은행').why,/갚고 있는 대출/)
});
test('소득이 없으면 숫자를 만들지 않는다',()=>{for(const o of L.offers({...base,price:20000,people:solo(0)}))A.equal(o.amt+o.why,'0연봉을 넣어야 해요')});
test('방 공제: 상품과 지역마다 빼는지, 안 뺄 때의 한도',()=>{
  const p={people:solo(50000),couple:false,first:false};
  const b=get({...p,price:50000,zone:'cap'},'은행');A.deepEqual([b.amt,b.cut,b.less,b.by],[35000,4800,30200,'집값의 70%']);
  const c=get({...p,price:50000,zone:'cap',deduct:true},'은행');A.deepEqual([c.amt,c.less],[30200,undefined]);A.match(c.by,/4,800만/);
  A.equal(get({...p,price:150000,zone:'cap'},'은행').less,undefined); // 정부 한도에 먼저 걸리면 줄지 않는다
  const q={price:40000,couple:true,people:duo(4000,3000)};
  A.equal(get({...q,sg:'11680',zone:'reg'},'디딤돌').less,undefined);A.equal(get({...q,sg:'11680',zone:'reg'},'디딤돌').cut,5500); // 수도권 아파트는 반드시 뺀다
  A.equal(get({...q,sg:'26350',zone:'local'},'디딤돌').amt,32000);           // 지방
  A.equal(get({...q,villa:true},'디딤돌').amt,28000);                        // 아파트가 아닌 집
  A.equal(get({price:30000,couple:true,people:duo(2000,2000)},'디딤돌').amt,21000); // 4천만 이하, 3억 이하
  A.equal(get(q,'보금자리론').cut,undefined);A.equal(get({...q,villa:true},'보금자리론').amt,21200);
  A.equal(get({...p,price:6000,zone:'cap'},'은행').cut,3000) // 집값의 절반까지만
});
test('나이를 모르는 혼자 명의 디딤돌은 확인이 필요하다고 알린다',()=>{
  const p={price:30000,people:solo(5000,null)};
  A.match(get(p,'디딤돌').check,/만 30세/);A.equal(get({...p,people:solo(5000,33)},'디딤돌').check,undefined);A.equal(get(p,'은행').check,undefined)
});
test('지금 빚: 종류마다 심사에서 보는 돈',()=>{
  const r=x=>Math.round(x*100)/100,m=d=>{const o=L.debtMonth(d);return [r(o.paid),r(o.dsr),r(o.dti)]};
  A.deepEqual(m({k:'loan',amt:6000,r:6}),[30,130,30.1]);A.deepEqual(m({k:'line',amt:3000,r:6}),[15,65,15.05]);
  A.deepEqual(m({k:'card',amt:1800,r:12}),[68,68,9.03]);A.deepEqual(m({k:'month',mon:40}),[40,40,40]);
  A.deepEqual(m({k:'sum',paid:20,dsr:70,dti:12}),[20,70,12]);A.deepEqual(m({k:'없음',amt:1}),[0,0,0]);A.deepEqual(m(null),[0,0,0])
});
test('지금 빚: 혼자 명의면 그 사람 것만, 함께면 둘 다',()=>{
  const people=[{w:'가',inc:6000,age:33},{w:'나',inc:6000,age:33}],debts=[{w:'가',k:'loan',amt:6000,r:6}],p={price:150000,zone:'local',people,debts};
  const [a,b]=L.offers({...base,...p,couple:false}).filter(x=>x.kind==='은행');
  A.deepEqual([a.test.debt,b.test.debt],[130,0]);A.ok(a.amt<b.amt);A.ok(L.share(a)<=40+1e-9);
  A.equal(get({...p,couple:true},'은행').test.debt,130);
  const d=get({...p,price:50000,people:duo(4000,3000),couple:true},'디딤돌');A.ok(Math.abs(d.test.debt-30.1)<.01)
});
test('오피스텔: 은행만, 집값의 70%에서 방 공제를 빼고 6억 한도와 생애최초 우대는 없다',()=>{
  const q={price:30000,office:true,sg:'11680',zone:'reg',people:solo(9000)},o=get(q,'은행');
  A.deepEqual([o.amt,o.ltv,o.test.add],[15500,.7,1.5]);A.equal(o.amt,get({...q,first:false},'은행').amt);
  A.match(get(q,'디딤돌').why,/오피스텔/);A.match(get(q,'보금자리론').why,/오피스텔/);
  A.ok(get({...q,price:150000,people:solo(40000)},'은행').amt>60000)
});
test('이미 집이 있을 때: 팔면 은행과 보금자리론만, 그대로 두면 수도권과 규제지역은 없음',()=>{
  const p={price:40000,couple:true,people:duo(4000,3000)},sell={...p,hold:'sell'},keep={...p,hold:'keep'};
  A.match(get(sell,'디딤돌').why,/집이 없는/);A.ok(get(sell,'보금자리론').amt>0);A.equal(get(sell,'은행').amt,get(p,'은행').amt);
  for(const zone of ['cap','reg'])for(const k of ['디딤돌','보금자리론','은행'])A.ok(get({...keep,zone},k).why);
  A.match(get({...keep,zone:'local'},'은행').why,/은행마다/);
  A.equal(get({...sell,first:true,zone:'local'},'은행').ltv,.7); // 집이 있으면 생애최초로 보지 않는다
  A.equal(get({...p,hold:'none'},'디딤돌').amt,get(p,'디딤돌').amt)
});

const R={capital:true,people:[{w:'가',inc:4000,age:31}],bankRate:4.2},rent=(o,k)=>L.rentOffers({...R,...o}).find(x=>x.kind===k);
test('전세: 청년과 일반 버팀목의 비율, 한도, 금리',()=>{
  A.deepEqual((({amt,r})=>[amt,r])(rent({dep:15000},'청년 버팀목')),[12000,2.5]);A.equal(rent({dep:25000},'청년 버팀목').amt,15000);
  A.deepEqual((({amt,r})=>[amt,r])(rent({dep:15000},'버팀목')),[10500,2.9]);A.equal(rent({dep:20000,capital:false},'버팀목').amt,8000);
  A.equal(rent({dep:15000,capital:false},'청년 버팀목').r,2.3);A.match(rent({dep:30100},'청년 버팀목').why,/30,000만|3억/);
  A.match(rent({dep:15000,people:[{w:'가',inc:4000,age:null}]},'청년 버팀목').why,/생년월일/);A.match(rent({dep:15000,people:[{w:'가',inc:4000,age:35}]},'청년 버팀목').why,/34세/);
  A.equal(rent({dep:25000,people:[{w:'가',inc:3000,age:24}]},'청년 버팀목').amt,12000);A.match(rent({dep:15000,hold:'keep'},'버팀목').why,/집이 없는/)
});
test('전세: 신혼 버팀목은 합산 7,500만, 넘으면 한 사람 5,000만 이하일 때 최고 금리에 0.3%p',()=>{
  const two=(a,b)=>[{w:'가',inc:a,age:33},{w:'나',inc:b,age:32}];
  A.deepEqual((({amt,r})=>[amt,r])(rent({dep:40000,couple:true,people:two(4000,3000)},'신혼 버팀목')),[25000,3.3]);
  A.equal(rent({dep:20000,capital:false,couple:true,people:two(3000,2500)},'신혼 버팀목').r,2.7);
  A.equal(rent({dep:20000,couple:true,people:two(6000,4000)},'신혼 버팀목').r,3.6);A.match(rent({dep:20000,couple:true,people:two(6000,5500)},'신혼 버팀목').why,/7,500만/)
});
test('전세: 은행은 보증금의 80%, 4억, 이자가 소득의 40%까지',()=>{
  const p=(inc,age=40)=>[{w:'가',inc,age}];
  A.equal(rent({dep:30000,people:p(8000)},'은행').amt,24000);A.equal(rent({dep:70000,people:p(9000)},'은행').amt,40000);A.match(rent({dep:70001,people:p(9000)},'은행').why,/까지만/);
  A.equal(rent({dep:60000,people:p(3000)},'은행').amt,28500);A.equal(rent({dep:40000,people:p(9000),hold:'keep'},'은행').amt,20000);A.equal(rent({dep:20000},'은행').amt,18000)
});
test('전세: 가진 돈으로 들어갈 수 있는 가장 큰 보증금과 그때의 대출',()=>{
  const m=L.rentMax(R,8000);A.equal(m.dep,8000+m.loan);A.ok(L.rentPick(R,8000,m.loan));A.equal(L.rentPick(R,8000,m.loan+100),null);
  A.equal(L.rentPick(R,8000,10000).kind,'청년 버팀목');A.equal(L.rentMax({...R,people:[{w:'가',inc:0,age:31}]},8000).loan,0)
});
test('전세: 부족한 집은 그 집의 보증금으로 받을 수 있는 가장 큰 대출로 센다',()=>{
  const most=dep=>Math.max(...L.rentOffers({dep,people:[{w:'가',inc:5000,age:null}],bankRate:4.2}).filter(x=>!x.why).map(x=>x.amt));
  A.deepEqual([45000-1000-most(45000),68000-8000-most(68000)],[8000,20000]);
  A.match(L.rentOffers({dep:71000,people:[{w:'가',inc:5000,age:null}],bankRate:4.2}).find(x=>x.kind==='은행').why,/보증금 7억까지만/)
});
test('자녀: 디딤돌 2자녀는 혼인 기간과 관계없이 3.2억, 6억 집까지',()=>{
  const o=k=>get({price:55000,first:false,couple:true,wed:false,people:duo(4000,2900),kids:k},'디딤돌');
  A.match(o(0).why,/6,000만/);A.match(o(1).why,/6,000만/);A.equal(o(2).amt,32000);
  // 혼자 아이를 키우면 3억, 60㎡ 제한을 받지 않는다
  A.match(get({price:40000,area:84,people:solo(5000,28)},'디딤돌').why,/만 30세/);
  A.equal(get({price:40000,area:84,people:solo(5000,28),kids:1},'디딤돌').amt,23200)
});
test('자녀: 보금자리론 소득은 1자녀 9천만, 2자녀 1억, 한도 4억',()=>{
  const o=(t,k)=>get({price:60000,first:false,people:solo(t),kids:k},'보금자리론');
  A.match(o(8900,0).why,/7,000만/);A.equal(o(8900,1).why,'');A.match(o(9500,1).why,/9,000만/);A.equal(o(9900,2).amt,40000);
  A.equal(+(o(7000,0).r-o(7000,2).r).toFixed(2),.5);A.equal(+(o(7000,0).r-o(7000,3).r).toFixed(2),.7)
});
test('신생아 특례: 맞벌이 2억, 9억 집, 4억, 처음 5년 금리',()=>{
  const o=x=>L.offers({...base,price:80000,area:84,couple:true,kids:1,baby:true,people:duo(8000,4500),...x}).find(z=>/신생아/.test(z.base));
  A.deepEqual([o({}).amt,o({}).r,o({}).five],[40000,3.5,true]);
  A.equal(o({people:duo(9000,9000)}).r,4.5);A.match(o({people:duo(14000,3000)}).why,/소득/);A.match(o({price:91000}).why,/9억/);
  A.equal(o({baby:false}),undefined);
  const r=L.rentOffers({dep:30000,couple:true,people:duo(8000,4500),kids:1,baby:true,bankRate:4.2}).find(z=>/신생아/.test(z.kind));A.deepEqual([r.amt,r.r],[24000,3.2])
});
test('순자산이 기준을 넘으면 기금 대출만 빠진다',()=>{
  const p=n=>[{w:'가',inc:5000,age:33,net:n},{w:'나',inc:0,age:null}];
  A.match(get({price:30000,people:p(52000)},'디딤돌').why,/5억 1,100만/);A.equal(get({price:30000,people:p(51000)},'디딤돌').why,'');A.equal(get({price:30000,people:p(52000)},'보금자리론').why,'');
  A.match(L.rentOffers({dep:20000,people:p(36000),bankRate:4.2}).find(z=>z.kind==='버팀목').why,/3억 4,500만/)
});
test('수도권 새 아파트 잔금에는 디딤돌을 세지 않는다. 지방, 신생아 특례, 연소득 4천만 이하의 3억 이하 집은 그대로',()=>{
  const p={price:40000,couple:true,people:duo(4000,3000)},n=o=>get({...p,presale:true,...o},'디딤돌');
  A.match(n({}).why,/새 아파트/);A.ok(!get(p,'디딤돌').why);A.ok(n({}).amt===0||n({}).why);
  A.ok(!n({sg:'26350',zone:'local'}).why);
  A.ok(!n({price:29000,people:duo(3900,0)}).why);A.match(n({price:31000,people:duo(3900,0)}).why,/새 아파트/);
  const baby=L.offers({...base,price:80000,area:84,couple:true,kids:1,baby:true,people:duo(8000,4500),presale:true}).find(z=>/신생아/.test(z.base));
  A.ok(baby&&!baby.why)
});

test('지방 생애최초 80%는 대출 6억까지이고, 집값의 70%가 더 크면 일반 비율로 본다', () => {
  const at = price => require('../app/loan.js').offers({ price, value: price, area: 84, zone: 'local', sg: '26350', people: [{ w: '가', inc: 30000, age: 40 }], first: true, bankRate: 5, day: '2026-12-27' }).find(o => o.kind === '은행').amt;
  require('assert').deepEqual([70000, 80000, 91000].map(at), [56000, 60000, 63700]);
});

test('집값의 70%가 딱 떨어질 때 끝자리 오차로 100만이 줄지 않는다', () => {
  const o = require('../app/loan.js').offers({ price: 45000, value: 45000, area: 59, villa: true, zone: 'cap', sg: '41281', people: [{ w: '가', inc: 9000, age: 40 }], first: false, bankRate: 5, day: '2026-12-27' });
  require('assert').equal(o.find(x => x.kind === '은행').amt, 31500);
});

test('수도권 밖 읍·면의 85㎡ 넘는 집은 디딤돌이 안 된다고 하지 않고 확인하라고 한다', () => {
  const at = (x, inc = 5000) => require('../app/loan.js').offers({ price: 25000, value: 25000, zone: 'local', sg: '26710', couple: true, first: true, people: [{ w: '가', inc, age: 40 }, { w: '나', inc: 0, age: 40 }], bankRate: 5, day: '2026-12-27', ...x }).find(o => o.kind === '디딤돌').why;
  const A = require('assert');
  A.match(at({ area: 95, rural: true }), /확인 필요/); A.match(at({ area: 95 }), /85㎡를 넘는/); A.match(at({ area: 101, rural: true }), /85㎡를 넘는/); A.equal(at({ area: 80, rural: true }), '');
});

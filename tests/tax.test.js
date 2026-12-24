// 실행: node --test tests/tax.test.js
const test=require('node:test'),eq=require('node:assert/strict').deepEqual,T=require('../app/tax.js'),E=1e8,M=1e4;
const pick=(o,...k)=>k.map(x=>o[x]);
test('취득세: 위택스 지방세 미리계산과 같은 값(2026-12-23)',()=>{
  for(const [i,want] of [
    [{price:5*E,area:84},[5000000,500000,0,5500000]],
    [{price:7*E,area:84},[11690000,1169000,0,12859000]],
    [{price:8*E,area:84},[18640000,1864000,0,20504000]],
    [{price:653210000,area:100},[8818330,881830,1306420,11006580]],
    [{price:10*E,area:100},[30000000,3000000,2000000,35000000]],
    [{price:6*E,area:84,homes:2,adj:true},[48000000,2400000,0,50400000]],
    [{price:6*E,area:100,homes:3,adj:true},[72000000,2400000,6000000,80400000]]])
    eq(pick(T.acquire(i),'main','edu','farm','sum'),want);
});
test('취득세: 생애최초 감면은 200만원까지, 12억 이하, 첫 집만',()=>{
  eq(T.acquire({price:3*E,area:59,first:true}).cut,2000000);
  eq(T.acquire({price:1.5*E,area:59,first:true}).cut,1500000);
  eq(T.acquire({price:3*E,area:59,first:true,wide:true}).cut,3000000);
  eq(T.acquire({price:2.5*E,area:59,first:true,wide:true}).cut,2500000);
  eq(T.acquire({price:3*E,area:59,wide:true}).cut,0);
  eq(T.acquire({price:12*E+M,area:59,first:true}).cut,0);
  eq(T.acquire({price:3*E,area:59,first:true,homes:2}).cut,0);
});
test('취득세: 6억과 9억 경계, 집 수 경계',()=>{
  eq([6*E,9*E,9*E+1].map(T.acquireRate),[.01,.03,.03]);
  const r=(homes,adj)=>T.acquire({price:5*E,area:59,homes,adj}).rate;
  eq([r(2,false),r(3,false),r(4,false),r(2,true),r(3,true)],[.01,.08,.12,.08,.12]);
});
test('재산세: 서울시 이택스 지방세 모의계산과 같은 값(2026-12-23, 1세대 1주택)',()=>{
  for(const [pub,...want] of [[80000000,34400000,17200,48160,3440,68800],[276000000,118680000,88680,166150,17730,272560],[300000000,129000000,99000,180600,19800,299400],[450000000,198000000,216000,277200,43200,536400],[552000000,242880000,305760,340030,61150,706940],[600000000,264000000,348000,369600,69600,787200],[753210000,338944500,556300,474520,111260,1142080],[828000000,372600000,674100,521640,134820,1330560],[900000000,405000000,787500,567000,157500,1512000],[1035000000,465750000,1233000,652050,246600,2131650],[1500000000,675000000,2070000,945000,414000,3429000]])
    eq(pick(T.holding({pub}),'base','main','city','edu','property'),want);
});
test('재산세: 법 111조와 111조의2 표를 손으로 푼 값',()=>{
  // 공시 3억: 과표 1.29억 → 3만+6,900만×0.1%=99,000 / 도시 180,600 / 교육 19,800
  eq(pick(T.holding({pub:3*E}),'main','city','edu','sum'),[99000,180600,19800,299400]);
  // 공시 6억: 과표 2.64억 → 12만+1.14억×0.2%=348,000
  eq(pick(T.holding({pub:6*E}),'main','city','edu'),[348000,369600,69600]);
  // 공시 10억: 특례세율이 없다. 과표 4.5억 → 57만+1.5억×0.4%=1,170,000
  eq(pick(T.holding({pub:10*E}),'main','city','edu','jong'),[1170000,630000,234000,0]);
});
test('종합부동산세: 12억과 부부 18억 경계, 겹친 재산세 빼기',()=>{
  eq(T.holding({pub:12*E}).jong,0);
  // 공시 15억 한 사람: 과표 1.8억 → 90만 − 1.8억×45%×0.4%(324,000)=576,000, 농특 115,200
  eq(pick(T.holding({pub:15*E}),'jong','farm'),[576000,115200]);
  eq(T.holding({pub:15*E,age:70,years:15}).jong,115200);
  eq(T.holding({pub:18*E,owners:2}).jong,0);
  // 홈택스 간이세액계산(2026-12-23)과 대조. 홈택스는 1원, 우리는 고지 단위인 10원까지 버린다
  for(const [pub,owners,want] of [[15,1,576001],[20,1,1896001],[30,1,6456001],[20,2,162924*2],[30,2,1173392*2],[40,2,2886000*2]]){
    const r=T.holding({pub:pub*E,owners});eq([pub,owners,r.jong<=want&&want-r.jong<10*owners],[pub,owners,true]);
  }
  eq(pick(T.holding({pub:20*E,owners:2}),'jong','farm'),[325840,65160]);
});
const sale=o=>T.transfer({buy:8*E,sell:15*E,from:'2024-01',to:'2027-01',live:3,...o});
test('양도세: 비과세 조건',()=>{
  eq(sale({sell:12*E}).free,'one');
  eq(sale({sell:7*E}).free,'loss');
  eq(sale({sell:10*E,live:0}).free,'one');
  eq(sale({sell:10*E,live:1,adjBuy:true}).exempt,false);
  eq(sale({sell:10*E,to:'2025-12'}).ok,false);
});
test('양도세: 12억을 넘는 몫만 매긴다',()=>{
  // 차익 7억×3/15=1.4억, 공제 24%=3,360만, 기본 250만 → 1.039억 → 1,536만+1,590만×35%=20,925,000
  eq(pick(sale(),'taxable','stay','income','local','sum'),[140000000,33600000,20925000,2092500,23017500]);
  // 부부 반반: 각자 5,320만−250만=5,070만 → 624만+70만×24%=6,408,000
  eq(pick(sale({owners:2}),'income','local'),[12816000,1281600]);
});
test('양도세: 2년이 안 되면 60%, 1년이 안 되면 70%',()=>{
  eq(sale({buy:5*E,sell:6*E,from:'2026-01',to:'2027-06',live:1}).income,58500000);
  eq(sale({buy:5*E,sell:6*E,from:'2026-10',to:'2027-06',live:0}).income,68250000);
});
test('양도세: 판 해마다 다른 공제율',()=>{
  const r=(y,h,l)=>T.stayRate(y,h,l);
  eq([r(2027,10,10),r(2028,10,10),r(2029,10,10)],[.8,.8,.8]);
  eq([r(2027,3,2),r(2028,3,2),r(2029,3,2)],[.2,.18,.16]);
  eq([r(2027,20,0),r(2028,20,0),r(2029,20,0),r(2027,2,2)],[.3,.15,0,0]);
});
test('양도세: 10년 넘게 산 30억 이하 집은 2027년부터 2,500만원을 뺀다',()=>{
  const o={from:'2015-01',live:10};
  eq([sale({...o,to:'2026-12'}).basic,sale({...o,to:'2027-01'}).basic],[2500000,25000000]);
});
test('양도세: 홈택스 간편계산과 같은 값(2026-12-23)',()=>{
  // 홈택스는 1원까지, 우리는 10원 미만을 버린다
  for(const [o,want] of [
    [{from:'2020-12',live:5},12456000],
    [{from:'2020-12',live:0,adjBuy:true},221730000],
    [{sell:9*E,from:'2025-12',live:0},58500000],
    [{sell:9*E,from:'2026-02',live:0},68250000],
    [{buy:5*E,sell:27*E,cost:3e7,from:'2012-11',live:11},70732220]])
    eq(sale({to:'2026-12',...o}).income,want);
});
test('증여세: 공제와 세율',()=>{
  const g=o=>T.gift(o);
  eq(g({amount:5e7}).sum,0);
  eq(g({amount:1.5*E,extra:E}).sum,0);
  // 3억, 혼인 공제 1억: 과표 1.5억 → 2,000만, 신고공제 3%
  eq(g({amount:3*E,extra:E}).sum,19400000);
  eq(g({amount:7*E,from:'spouse'}).sum,9700000);
  // 조부모 2억: 과표 1.5억 → 2,000만×1.3×0.97
  eq(g({amount:2*E,from:'grand'}).sum,25220000);
  eq(g({amount:1237000000,extra:E}).sum,266556000);
  eq(g({amount:1e7+499999,from:'kin'}).sum,0);
  // 10년 안에 1억(산출세액 500만)을 받은 뒤 1억: 과표 1.5억 → 2,000만−500만
  eq(g({amount:E,prior:E,priorTax:5000000}).sum,14550000);
  eq(g({amount:E,from:'spouse',extra:E}).more,0);
});
test('상속세: 공제와 세율',()=>{
  const h=o=>T.inherit(o);
  eq(h({estate:5*E,kids:1}).sum,0);
  eq(h({estate:10*E,spouse:true,kids:2}).sum,0);
  // 홈택스 간편계산(2026-12-23)과 대조
  eq(h({estate:15*E,kids:2}).sum,231345000);
  eq(h({estate:20*E,spouse:true,kids:2}).sum,127416420);
  eq([h({estate:60*E,spouse:true,kids:1}).sum,h({estate:37*E,kids:7}).sum],[812860000,1079125000]);
  // 20억, 배우자와 자녀 둘: 배우자 몫 3/7
  eq(h({estate:20*E,spouse:true,kids:2}).mate,857142857);
  eq(h({estate:10*E,spouse:true}).basic,2*E);
  eq(h({estate:15*E,kids:1,finance:3*E}).fin,6e7);
});
test('빈 값은 숫자를 만들지 않는다',()=>{
  for(const r of [T.acquire({}),T.holding({}),T.transfer({}),T.gift({}),T.inherit({}),T.acquire({price:NaN}),T.acquire({price:-1})])eq(r.ok,false);
});

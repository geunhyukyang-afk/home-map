// 조건이 좋아졌는데 한도가 줄거나, 빚이 늘었는데 한도가 느는 일이 없어야 한다.
const test=require('node:test'),assert=require('node:assert'),L=require('../app/loan.js');
const DAY='2026-12-24';
function buy({zone,sg='41190',inc=5000,age=32,first=false,hold='none',kids=0,debt=0,cash=10000}){
  let top=0;
  for(let P=2000;P<=100000;P+=1000){
    const o=L.offers({price:P,area:59,zone,sg,people:[{w:'나',inc,age,net:cash}],couple:false,first,hold,years:30,debts:debt?[{w:'나',k:'loan',amt:debt,r:6}]:[],bankRate:5.44,day:DAY,kids});
    if(Math.max(0,...o.filter(x=>!x.why).map(x=>x.amt))+cash>=P)top=P
  }
  return top
}
function rent({capital,inc=5000,age=32,kids=0,owe=0,cash=8000}){
  return L.rentMax({capital,kids,people:[{w:'나',inc,age,net:cash}],couple:false,wed:false,hold:'none',owe,bankRate:4.2},cash).dep
}
const rises=(f,o,k,vals,down)=>{let was=null;for(const v of vals){const now=f({...o,[k]:v});if(was!==null)assert.ok(down?now<=was:now>=was,k+' '+v+' '+JSON.stringify(o)+' '+was+' → '+now);was=now}};
test('매매: 현금과 자녀가 늘면 줄지 않고, 빚이 늘면 늘지 않는다',()=>{
  for(const zone of ['cap','reg','local'])for(const first of [false,true])for(const inc of [4000,8800]){
    const o={zone,first,inc};
    rises(buy,o,'cash',[2000,5000,10000,20000,40000]);rises(buy,o,'kids',[0,1,2,3]);rises(buy,o,'debt',[0,1000,5000,20000],true);
    assert.ok(buy({...o,first:true})>=buy({...o,first:false}));assert.ok(buy({...o,first:false,hold:'keep'})<=buy({...o,first:false}))
  }
});
test('전세: 현금과 자녀가 늘면 줄지 않고, 빚이 늘면 늘지 않는다',()=>{
  for(const capital of [true,false])for(const age of [24,32,40])for(const inc of [3000,6000]){
    const o={capital,age,inc};
    rises(rent,o,'cash',[500,2000,5000,10000,20000,40000]);rises(rent,o,'kids',[0,1,2,3]);rises(rent,o,'owe',[0,20,80,200],true)
  }
});

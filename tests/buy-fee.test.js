const test=require('node:test'),A=require('node:assert/strict'),F=require('../app/buy-fee.js');
test('인구감소지역: 고시 2026-61호의 92곳과 관심지역 18곳',()=>{
  A.equal(F.SHRINK.size,92);A.equal(F.WATCH.size,18);
  for(const s of ['12830','26170','27170','41250','48220','26410',4822000000])A.equal(F.shrink(s),true,String(s));
  for(const s of ['11680','41650','47130','',null,'12810'])A.equal(F.shrink(s),false,String(s));
  // 혜택 안내는 수도권과 광역시의 구를 뺀다
  for(const s of ['12830','47130','51150','27720','48240'])A.equal(F.perk(s),true,s);
  for(const s of ['41250','28710','26410','27170','30110','12210','41650','11680'])A.equal(F.perk(s),false,s);
});
const near=(a,b)=>A.ok(Math.abs(a-b)<1e-6,a+' '+b);
test('법무사 보수표의 구간 끝이 이어진다',()=>{
 for(const [P,v] of [[5000,21],[10000,26],[30000,44],[50000,60],[100000,95],[200000,145],[2000000,865]]){near(F.lawyer(P),(v+9)*1.1);A.ok(F.lawyer(P+1)>F.lawyer(P)&&F.lawyer(P+1)-F.lawyer(P)<.01)}
 near(F.lawyer(43900),(44+13900*8/1e4+9)*1.1);
});
test('인지세',()=>{
 A.deepEqual([10000,10001,100000,100001].map(P=>F.stamp(P)),[0,15,15,35]);
 A.deepEqual([5000,10000,10001].map(P=>F.stamp(P,true)),[4,7,15]);
});
test('국민주택채권은 구간과 지역에 따라 다르다',()=>{
 const buy=(P,etc,o)=>Math.round(F.bond(P,etc,o)/F.BOND.rate*100);
 A.deepEqual([1999,2000,5000,10000,16000,26000,59999,60000].map(P=>buy(P)),[0,26,95,210,368,676,1560,1860]);
 A.deepEqual([5000,10000,16000,26000,60000].map(P=>buy(P,true)),[70,160,288,546,1560]);
 A.deepEqual([999,1000,13000,25000].map(P=>buy(P,false,true)),[0,10,208,500]);
 A.deepEqual(['11680','28110','12110','36110','41130','43110','44130','47110','48120','50110','51110','52110',''].map(F.low),[false,false,false,false,true,true,true,true,true,true,true,true,false]);
});
test('등기비는 네 가지를 더한 값이고 집값이 오르면 줄지 않는다',()=>{
 const f=F.fees(43900,59,{etc:true});near(f.reg,f.law+f.stamp+f.file+f.bond);near(f.vat,f.br*.1);
 A.equal(Math.round(f.reg),208);
 const d=F.fees(43900,59,{etc:true,direct:true});A.deepEqual([d.br,d.vat],[0,0]);near(d.reg,f.reg);
 let was=0;for(let P=1000;P<=300000;P+=100){const v=F.fees(P,59).reg;A.ok(v>=was,P);was=v}
});

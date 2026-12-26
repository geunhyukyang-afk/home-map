// 자료가 없는 집은 맞는 집으로 세지 않고, 빌라만 볼 때는 자료 없는 조건을 쓰지 않는다.
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const s=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
const cut=(head,end)=>{const i=s.indexOf(head);assert.ok(i>=0,head);return s.slice(i,s.indexOf(end,i)+end.length)};
const [knownAf,countLabel,priceIn]=new Function('const kindNow=af=>af.kind;'+cut('const sizeAsk=','\n')+cut('function countLabel(','\n}')+cut('const priceIn=','\n')+'\nreturn [knownAf,countLabel,priceIn]')();
const R=(n,unknown,o={})=>({list:Array(n),unknown,loaded:1,...o});
test('빌라만 보면 세대수, 주차, 난방을 빼고 골라 둔 값은 지우지 않는다',()=>{
 const af={kind:'villa',hh:1000,pk:1,heat:1,yr:10},k=knownAf(af);
 assert.deepStrictEqual([k.hh,k.pk,k.heat,k.yr],[0,0,0,10]);assert.strictEqual(af.hh,1000);
 const apt={kind:'apt',hh:1000,pk:1};assert.strictEqual(knownAf(apt),apt);
});
test('모르는 집은 맞는 집 수에 넣지 않는다',()=>{
 assert.strictEqual(countLabel(R(10,3)),'조건에 맞는 집 7곳');assert.strictEqual(countLabel(R(10,3),true),'7곳 보기');
 assert.strictEqual(countLabel(R(3,3),true),'자료가 없는 3곳 보기');assert.strictEqual(countLabel(R(0,0),true),'0곳 보기');
});
test('집값 칸은 억으로 채운다',()=>{assert.strictEqual(priceIn(48000),'4.8');assert.strictEqual(priceIn(850),'0.085');assert.strictEqual(priceIn(0),'')});

const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8'),src=html.slice(html.indexOf('function usQuick(){'),html.indexOf('function usRows(){'));
test('새 기록에서 내 코스와 찜한 가게를 겹치지 않게 먼저 보인다',()=>{
 const run=(mine,loves)=>new Function('dcMine','plLoves','PLSEEN','plWho','DCK',src+'return usQuick()')(()=>mine,()=>loves,new Map([['2',{name:'둘째집'}]]),()=>'',{food:'맛집',cafe:'카페'});
 const L=run([{c:'food',x:{id:'1',name:'첫집',lat:37,lng:127}},{c:'cafe',x:{name:'직접 적은 곳'}}],[{id:'1',q:'첫',c:'food'},{id:'2',q:'둘째',c:'cafe'}]);
 A.deepEqual(L.map(o=>[o.n,o.s]),[['첫집','맛집 · 내 코스'],['둘째집','카페 · 찜']]);A.deepEqual(run(null,[]),[]);
});
test('임장 기록에서는 찜한 집을 보인다',()=>{A.match(html,/rhTypeNow\(d\)!=='home'\?usQuick\(\):\[\]/);A.match(html,/usSec">찜한 집/)});
test('가게를 고르면 별점이 보이는 주제로, 직접 고른 주제는 그대로',()=>{
 const f=new Function(html.match(/const RH_SHOP=.*;/)[0]+'return [RH_SHOP,usShopType]')(),go=(d,s)=>{f[1](d,s);return d.fd};
 A.equal(go({fd:'mem'},true),'food');A.equal(go({fd:'mem',tyPick:true},true),'mem');A.equal(go({fd:'mem'},false),'mem');A.equal(go({fd:'apt'},true),'apt');
 A.ok(f[0].test('음식점 > 한식')&&f[0].test('음식점 > 카페')&&!f[0].test('여행 > 공원'));
});

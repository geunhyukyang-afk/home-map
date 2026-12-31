// v105.687: 두 사람의 찜을 한 줄로, 종에서 상대 소식으로 바로.
const test=require('node:test'),A=require('node:assert');
const S=require('./_full.js')();
const src=S.slice(S.indexOf('function pairNews(){'),S.indexOf('let nbLate=0;'));
const run=(C,M,L,K=[])=>new Function('pairOn','peerOf','nm','esc','escT','rhTitle','dNews','rpNew','plNew','akNow','akWhen','DateAsk','const plNm=o=>o.q;'+src+';return pairNews()')(()=>1,()=>'b',()=>'하늘',String,String,c=>c.t,()=>C,()=>M,()=>L,()=>K,(d,t)=>d+' '+t,require('../app/date-ask.js'));
test('새 기록, 댓글, 찜한 가게를 종에 담고 어디로 갈지 적는다',()=>{
 const r=run([{t:'가'},{t:'나'}],[{to:'r1',text:'좋다'}],[{id:'7',q:'카페'}]);
 A.deepEqual(r.map(x=>x.go),['feed','talk','love']);A.equal(r[0].s,'나 외 1개');A.equal(r[1].apt,'r1');A.equal(r[2].apt,'7');
 A.equal(run([],[],[{id:'7',q:'카페'},{id:'8',q:'빵'}])[0].apt,'');A.deepEqual(run([],[],[]),[]);
 const a={iso:'2027-01-09',t:'12:00',s:[{c:'cafe',w:'가'}]},k=run([],[],[],[{k:'got',a},{k:'back',a,r:{v:'ok'}},{k:'wait',a}]);A.deepEqual(k.map(x=>x.go),['ask','ask']);A.ok(k[0].t.includes('보냈어요')&&k[1].s==='이대로 좋대요')});
test('찜한 집 알림은 데이트가 아니라 부동산에서 연다',()=>A.match(S,/\$\('tb-home'\)\?\.click\(\);if\(id\)setTimeout\(\(\)=>\{const a=APT\.find/));
test('둘 다 찜한 집을 되풀이해 보이지 않는다',()=>{A.ok(!S.includes("'둘 다 찜한 집 '+both.length+'곳',esc(home"));A.ok(!S.includes('💞'))});

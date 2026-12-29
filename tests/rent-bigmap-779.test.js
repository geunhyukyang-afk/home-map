// 105.779 큰 부동산 지도에서 전세와 월세 값도 본다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path'),S=require('./_full.js')(),R=fs.readFileSync(path.join(__dirname,'../app/rent-guide.js'),'utf8');
const at=(s,a,b)=>{const i=s.indexOf(a);A.ok(i>=0,a);return s.slice(i,s.indexOf(b,i))};
const rows=(M,got)=>new Function('window','kindNow','rentAt',at(S,'function rentRows(','\nconst rentPay=')+';return rentRows')({X_rentMap:()=>M},()=>'apt',new Map())(got,'jeon');
test('같은 넓이의 계약이 먼저, 없으면 그 단지의 최근 계약',()=>{const h=(ar,d,p)=>({ar,last:[d,3,p]}),M=new Map([['a'.repeat(16),[h(59.9,'26.10.01',50000),h(84.9,'26.12.01',70000)]],['b'.repeat(16),[h(40,'26.11.01',30000),h(45,'26.12.20',33000)]]]);
 const r=rows(M,[{a:{id:1,ar:59.8,sg:'1',identity:'a'.repeat(20)}},{a:{id:2,ar:84,sg:'1',identity:'b'.repeat(20)}},{a:{id:3,ar:84,sg:'1',identity:'c'.repeat(20)}}]);
 A.deepEqual(r.map(x=>[x.a.id,x.c.P]),[[2,33000],[1,50000]])});
test('받는 중과 받지 못한 것을 가른다',()=>{A.equal(rows(null,[]),null);A.equal(rows(false,[]),false)});
test('임대 전용 단지와 유난히 싼 계약은 지도에 찍지 않는다',()=>{const p=at(R,'window.X_rentMap=','\nwindow.X_rentType');A.ok(p.includes('if(!h.set)'));A.ok(p.includes('window.X_rentMapOn?.()'))});
test('지도에서 매매, 전세, 월세를 바꾸고 보던 자리는 그대로 둔다',()=>{A.ok(S.includes("deal:['지도에 보일 값'"));A.ok(S.includes("store.set('hc-home-kind',b.dataset.homeKind);if(tab==='apt'&&AVW==='map')mapHold();"));A.ok(S.includes("(RK?'':one?window.X_rentTurn("))});
test('전세 핀에는 매매 셈을 붙이지 않는다',()=>A.ok(S.includes("if(!a||one.rent)return ''")&&S.includes('const canOf=one&&!RK&&pinTell()')));

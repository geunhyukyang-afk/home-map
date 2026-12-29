// 다녀온 곳을 하트로: 많아도 모두, 날짜를 몰라도
const test=require('node:test'),A=require('node:assert/strict'),S=require('./_full.js')(),RH=require('../app/record-hub.js');
const at=(a,b)=>{const i=S.indexOf(a);A.ok(i>=0,a);return S.slice(i,S.indexOf(b,i))};
const env=(rows,N)=>new Function('rhOf','rhIsHome','rhSaved','rhCoords','recShopOn','RH','RHCUSTOM','DCK','rhTitle','comments','RHNEAR',at('let RECC=null;','const RECMAP=')+at('function recNear(L){','// 다녀온 곳의 하트')+';return {all:recItems(),near:recNear}')(()=>rows,c=>c.h,c=>c.sv,c=>c.ll||null,c=>!!c.place,{...RH,bucketOf:()=>'food'},null,{food:'맛집'},c=>c.t,rows,N||{ll:[37.5,127]});
const many=n=>Array.from({length:n},(_,i)=>({id:'c'+i,t:'가게'+i,ll:[37.5+(i%20)*.003,127+Math.floor(i/20)*.003]}));
test('서른 곳이 넘어도 모두 꽂고, 집 기록과 담아 두기만 한 곳은 뺀다',()=>{A.equal(env(many(400)).all.length,400);A.equal(env([{id:'1',h:1,ll:[37,127],t:'집'},{id:'2',sv:1,ll:[37,127],t:'담음'},{id:'3',t:'자리 없음'}]).all.length,0)});
test('데이트 지도에는 15km 안의 가까운 곳만 더하고, 이미 찾은 가게는 두 번 꽂지 않는다',()=>{const e=env([...many(300),{id:'far',t:'부산',ll:[35.1,129]}]),L=e.near([{id:'k1',name:'가게 0',lat:37.5,lng:127}]);A.equal(L.length,150);A.ok(L.every(x=>x.hist&&x.dist<=15000&&x.name!=='가게0'));A.equal(e.all[0].hist,undefined)});
test('날짜를 모르는 기록은 1970년으로 적지 않는다',()=>{for(const v of [0,undefined,null,'x',5])A.equal(RH.undated({at:v}),true);A.equal(RH.undated({at:Date.now()}),false);A.equal(RH.dayLabel(RH.kstDate(0),'2026-12-29'),'날짜 모름');A.equal(RH.timeLabel(0),'');A.equal(RH.onThisDay([{id:'a',at:0}],'2026-01-01'),null)});
test('날짜 모름을 고르면 0으로 저장하고, 고칠 때도 그대로 둔다',()=>{const f=new Function('planToday',at('const usWhen=','\n')+';return usWhen')(()=>'2026-12-29');A.equal(f({date:'none'}),0);A.ok(Math.abs(f({date:''})-Date.now())<5000);A.ok(S.includes('at:orig&&orig.at!=null&&'))});
test('겹친 하트는 하나로 묶어 몇 곳인지 적는다',()=>{A.ok(S.includes("h.b.dataset.n=h.n;b.classList.add('in')"));A.ok(S.includes('.rhNPin.visited.in{visibility:hidden!important}'))});

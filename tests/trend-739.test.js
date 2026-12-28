// 지금 뜨는 검색어: 출처와 때를 적고, 묵은 자료는 보이지 않고, 앱에서 찾을 말만 앱에서 찾는다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path'),T=require('../app/trend.js'),R=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const N=Date.parse('2026-12-28T07:20:00+09:00'),L=[['수목원',1,1],['선수',1,0],['쿠키',1,1],['방송',1,0],['<b>',1,0]],esc=s=>s.replace(/</g,'&lt;'),h=(d,n=N)=>T.html(d,n,esc,t=>'<h2>'+t+'</h2>');
test('번호, 기준 때, 출처가 함께 나온다',()=>{const x=h({at:N/1e3-900,L});A.match(x,/<i>1<\/i><span>수목원/);A.match(x,/전국 오전 7시 기준 · 자료 구글 트렌드/);A.ok(!x.includes('<b>'))});
test('앱에서 찾을 곳은 단추, 나머지는 구글로 가는 줄',()=>{const x=h({at:N/1e3,L});A.equal((x.match(/data-trq/g)||[]).length,2);A.equal((x.match(/google\.com\/search/g)||[]).length,3)});
test('여섯 시간 넘게 묵었거나 다섯 개가 안 되거나 자료가 없으면 비운다',()=>{A.equal(h({at:N/1e3-6*3600-1,L}),'');A.equal(h({at:N/1e3,L:L.slice(1)}),'');for(const d of [null,{},{at:'x',L}])A.equal(h(d),'')});
test('받은 자료는 이십 분 동안 다시 받지 않고, 못 받아도 멈추지 않는다',async()=>{let n=0;const f=async()=>(n++,{ok:true,json:async()=>({at:1,L})});await T.load(f,1e12);await T.load(f,1e12+6e5);A.equal(n,1);await T.load(async()=>{throw 1},1e12+3e6)});
test('누른 말을 최근 찾은 말로 남기지 않는다',()=>{const s=require('./_full.js')();const i=s.indexOf("closest?.('[data-trq]')");A.ok(i>0&&!s.slice(i,i+400).includes('mfKeep'))});

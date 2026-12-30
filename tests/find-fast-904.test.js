// 집 검색: 누르면 화면부터 보이고 목록은 나눠 정리해 채운다. 같은 이름 찾기는 화면에 나올 동네만 견준다.
const test=require('node:test'),A=require('node:assert'),fs=require('fs'),path=require('path');
const s=fs.readFileSync(path.join(__dirname,'../app/priv/finder.js'),'utf8'),c=fs.readFileSync(path.join(__dirname,'../app/priv/core.js'),'utf8');
test('정리해 둔 것이 없으면 찾기 화면을 먼저 그리고 목록은 뒤에 채운다',()=>{
 A.match(s,/const later=E\.NAT&&!homesReady\(\),H=later\?\[\]:homes\(\)/);A.match(s,/if\(later\)setTimeout\(fillList,30\)/);A.match(c,/L=talk\|\|favOn\|\|vw==='find'\?\[\]:aAll/)});
test('나눠 정리한 결과가 한꺼번에 정리한 것과 같은 꼴이다',async()=>{
 const body=s.slice(s.indexOf('async function prep('),s.indexOf('async function loadAll('));
 const rows=Array.from({length:500},(_,i)=>({id:'n'+i,identity:'i'+i,ld:20260000+i})),IDX=new Map(),NATL={7:rows},E={NAT:{}};
 const prep=new Function('files','NATL','APT','E','IDX','sameAs','item','ym','let OWNK="[]",priorNat=E.NAT;'+body.slice(0,body.lastIndexOf('\n'))+'\nreturn prep')(()=>[{f:7,sd:'서울'}],NATL,[],E,IDX,(o,e)=>e.id==='n3',(a,f,sd)=>({a,f,sd,ld:a.ld}),x=>x);
 await prep(7,()=>true);const I=IDX.get(7);A.equal(I.L,rows);A.equal(I.size,500);A.equal(I.v.length,499);A.equal(I.v[0].month,20260000);A.equal(I.v[0].dateText,'20260000');
 IDX.clear();await prep(9,()=>true);A.equal(IDX.size,0)});
test('화면에 나올 곳과 같은 동만 이름을 견준다',()=>A.match(s,/for\(const h of M\)if\(seen\.has\(h\.a\.rg\)\)sames\.set/));

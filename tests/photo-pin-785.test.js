// 105.785 지도: 사진이 있는 곳은 작은 사진 핀으로, 사진은 그 자리의 기록 것만.
const {test}=require('node:test'),A=require('node:assert/strict'),S=require('./_full.js')(),RH=require('../app/record-hub.js');
const at=(a,b)=>{const i=S.indexOf(a);A.ok(i>=0,a);return S.slice(i,S.indexOf(b,i))};
const f=new Function(at('const recR=lv=>','// 핀에 넣을 작은 사진')+';return {recGroups,recAt,recSplit,recShow}')();
const L=[{id:'a',lat:37.5,lng:127,ph:['p1','p2']},{id:'b',lat:37.5001,lng:127.0001,ph:['p3']},{id:'c',lat:37.5001,lng:127},{id:'d',lat:37.6,lng:127.2},{id:'e',lat:37.52,lng:127.04,ph:['p4']}];
test('멀리서는 하트 그대로, 가까이 가면 사진 있는 곳만 사진으로 묶는다',()=>{
 A.equal(f.recShow(L,9),f.recAt(L,9));const G=f.recShow(L,5),P=G.filter(g=>g.pic);
 A.equal(G.reduce((n,g)=>n+g.L.length,0),5,'가린 하트까지 빠짐없이');A.equal(P.length,2);
 const g=P.find(g=>g.L.some(x=>x.id==='a'));A.deepEqual([g.pic,g.pn,g.n],['p1',3,3]);A.ok(G.some(g=>!g.pic&&g.L[0].id==='d'));A.equal(f.recShow(L,5),G)});
test('사진이 하나도 없으면 하트 모음을 그대로 쓴다',()=>{const N=L.map(({ph,...x})=>x);A.equal(f.recShow(N,5),f.recAt(N,5))});
const own=rows=>new Function('rhOf','RH','cpOf','rhCoords','comments',at('// 지도에 꽂은 기록 자리는','function plShots(')+at('const dMine=x=>','\nfunction dTile')+at('const dMineAt=x=>','// 음식 종류, 카페')+';return {plSeen,dMine}')(()=>rows,RH,c=>c.S||[],c=>c.lat!=null?[c.lat,c.lng]:null,rows);
const R=[{id:'boat',at:3e12,pn:'한강버스 뚝섬 선착장',lat:37.5293,lng:127.0700,pics:['aaaaaa1']},{id:'park',at:2e12,pn:'뚝섬한강공원',lat:37.5295,lng:127.0702,pics:['bbbbbb1']}];
test('가까운 다른 곳의 사진을 빌려 오지 않는다',()=>{const o=own(R);
 A.equal(o.dMine({id:'rec-park',recs:['park'],name:'뚝섬한강공원',lat:37.5295,lng:127.0702}).id,'park');A.deepEqual(o.plSeen({id:'rec-boat',recs:['boat']}).map(c=>c.id),['boat']);
 A.equal(o.dMine({id:'pt1',name:'뚝섬한강공원',lat:37.5294,lng:127.0701}).id,'park');A.equal(o.dMine({id:'pt2',name:'다른 식당',lat:37.5294,lng:127.0701}),undefined);
 A.equal(o.dMine({id:'pt3',name:'찍은 자리',lat:37.5293,lng:127.0700}).id,'boat','이름 없이 찍은 자리는 가장 가까운 것')});
test('사진 핀은 줄인 사진만 쓴다',()=>{const p=at('async function pinCut(','function pinShot(');A.ok(p.includes('c.width=c.height=112'));A.ok(p.includes('c.toBlob('),'화면을 멈추지 않게 따로 적는다');A.ok(!p.includes('toDataURL'));A.ok(at('const recPinIn=','\n').includes("PINS.get(g.pic)||RHLOCK"))});
test('부동산 지도에서는 값을 가리지 않게 하트로 두고, 값 아래에 깐다(105.786)',()=>{const d=at('const drawRecs=()=>{','const draw=()=>{');A.ok(!d.includes('recShow(')&&d.includes('zIndex:RHPIN===c.id?3:0'))});

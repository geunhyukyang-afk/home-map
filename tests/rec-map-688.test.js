// v105.688: 지도의 다녀온 곳, 가게에 우리가 준 별점.
const test=require('node:test'),A=require('node:assert');
const S=require('fs').readFileSync(require('path').join(__dirname,'../app/index.html'),'utf8');
const at=(a,b)=>S.slice(S.indexOf(a),S.indexOf(b,S.indexOf(a)));
test('다녀온 표시에 두 사람의 가장 최근 별점을 적는다',()=>{
 const f=(V,pair)=>new Function('plSeen','RH','pairOn','esc','nm','me',at('const visTag=','const plSeen=')+';return visTag({})')(()=>V,{normRating:v=>v||0,ratingLabel:String},()=>pair,String,u=>u==='a'?'나':'하늘','a');
 A.match(f([{uid:'b',rt:5,at:2},{uid:'a',rt:3,at:1},{uid:'a',rt:4.5,at:3}],true),/★ 나 4\.5 · 하늘 5</);
 A.match(f([{uid:'a',rt:4,at:1}],false),/★ 내 별점 4</);A.match(f([{uid:'a',at:1}],true),/★ 다녀옴</)});
test('다녀온 곳은 집 본 기록을 빼고 같은 가게를 한 번만 꽂는다',()=>{
 const f=new Function('rhOf','rhIsHome','rhSaved','rhCoords','recShopOn','RH','RHCUSTOM','DCK','rhTitle',at("const RECMAP=",'\n')+';return recPlaces()');
 const r=f(()=>[{id:'1',place:'77',t:'가'},{id:'2',place:'77',t:'가'},{id:'3',h:1},{id:'4',ll:[37,127],t:'나'},{id:'5'}],c=>c.h,()=>false,c=>c.ll||null,c=>!!c.place,{bucketOf:()=>'food'},null,{food:'맛집'},c=>c.t);
 A.deepEqual(r.map(x=>x.id),['77','rec-4'])});

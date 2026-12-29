// v105.688: 지도의 다녀온 곳, 가게에 우리가 준 별점.
const test=require('node:test'),A=require('node:assert');
const S=require('./_full.js')();
const at=(a,b)=>S.slice(S.indexOf(a),S.indexOf(b,S.indexOf(a)));
test('다녀온 표시에 두 사람의 가장 최근 별점을 적는다',()=>{
 const f=(V,pair)=>new Function('plSeen','RH','pairOn','esc','nm','me',at('const visWho=','const plSeen=')+';return visTag({})')(()=>V,{normRating:v=>v||0,ratingLabel:v=>v*20+'점',feelOf:v=>v>=4?'호감':'비호감'},()=>pair,String,u=>u==='a'?'나':'하늘','a');
 A.match(f([{uid:'b',rt:5,at:2},{uid:'a',rt:3,at:1},{uid:'a',rt:4.5,at:3}],true),/나 <b class="vF">호감 90점<\/b> · 하늘 <b class="vF">호감 100점</);
 A.match(f([{uid:'a',rt:4,at:1}],false),/다녀온 곳 <b class="vF">호감 80점</);A.match(f([{uid:'a',at:1}],true),/>다녀온 곳</)});
test('다녀온 곳은 집 본 기록을 빼고 같은 가게를 한 번만 꽂는다',()=>{
 const f=new Function('nvId','plFew','rhOf','rhIsHome','rhSaved','rhCoords','recShopOn','RH','RHCUSTOM','DCK','rhTitle','comments',at("const RECK=",'const RECMAP=')+at("const RECMAP=",'\n')+';return [...recItems(),...recPlaces()]');
 const r=f(c=>c.place?String(c.place):'',L=>L,()=>[{id:'1',place:'77',t:'가'},{id:'2',place:'77',t:'가'},{id:'3',h:1},{id:'4',ll:[37,127],t:'나'},{id:'5'}],c=>c.h,()=>false,c=>c.ll||null,c=>!!c.place,{undated:c=>!c.at,picsOf:c=>c.pics||[],bucketOf:()=>'food',normRating:v=>v||0},null,{food:'맛집'},c=>c.t,[]);
 A.deepEqual(r.map(x=>x.id),['rec-4','77'])});

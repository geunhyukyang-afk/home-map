const test=require('node:test'),A=require('node:assert'),fs=require('fs'),path=require('path');
const R=f=>fs.readFileSync(path.join(__dirname,'../app',f),'utf8'),s=R('priv/core.js');
const cut=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const P=(()=>{const w={};new Function('window','globalThis','module',R('date-promise.js'))(w,w,undefined);return w.DatePromise})();
const env=(rows,recs=[],no=[])=>new Function('planRows','DatePromise','recs','no',`const planReady=true,me='a',usCan=()=>true,planToday=()=>'2026-12-30',store={get:()=>no},rhOf=()=>recs,RH={kstDate:x=>x},window={hcCalendarMember:()=>true},DateBudget={hm:t=>+t.slice(0,2)*60};${cut('const wentRow=','const wentName=')}return wentRow()`)(rows,P,recs,no);
const row=(id,day,title='고도식 데이트',type='기타')=>({id,owner:'a',item:{day,title,type,place:'고도식',time:'18:00'}});
test('다녀온 약속은 이레 안에서 기록이 없는 날만 한 번 권한다',()=>{
 A.equal(env([row('p1','2026-12-28')]).id,'p1');A.equal(env([row('p1','2026-12-28'),row('p2','2026-12-29')]).id,'p2');
 A.equal(env([row('p1','2026-12-28')],[{at:'2026-12-28'}]),null);A.equal(env([row('p1','2026-12-28')],[],['p1']),null);
 A.equal(env([row('p1','2026-12-20')]),null);A.equal(env([row('p1','2026-12-31')]),null);A.equal(env([row('p1','2026-12-28','치과','기타')]),null)});
test('추천 코스가 있을 때 가게를 넣으면 코스가 한 곳으로 줄지 않는다',()=>{
 const f=(C,own,x)=>{const all={k:own},out={};new Function('store','out','C','x',`const dcAreaKey=()=>'k',dcClean=L=>L||[],plStop=x=>({c:x.c,id:x.id}),plSame=(a,b)=>a.id===b.id,dCourse=()=>C,dcStops=C=>C.map(k=>({c:k.c,id:k.x.id,tm:'12:00'})),plLovedAt=x=>!!x.love,rhNearVisited=()=>false,DPK={status:'x'},DCO={},dcLoad=()=>{},dcName=()=>{},toast=t=>{out.t=t};${cut('function plAdd(x){','// ── 가게 찜')}plAdd(x)`)({get:()=>all,set:(k,v)=>{out.S=v.k}},out,C,x);return out};
 const C=[{c:'food',x:{id:'1',name:'가',love:1}},{c:'cafe',x:{id:'2',name:'나'}},{c:'food',x:{id:'3',name:'다'}}];
 let o=f(C,null,{c:'food',id:'9'});A.deepEqual(o.S.map(k=>k.id),['1','2','9']);A.match(o.t,/^다 대신/);A.ok(o.S.every(k=>!k.tm));
 o=f(C,null,{c:'date',id:'9'});A.deepEqual(o.S.map(k=>k.id),['1','2','3','9']);
 o=f(C,[{c:'cafe',id:'7'}],{c:'food',id:'9'});A.deepEqual(o.S.map(k=>k.id),['7','9']);
 o=f(C,null,{c:'food',id:'3'});A.equal(o.S,undefined)});
test('맛집 목록에서 바로 코스에 넣고, 찜한 곳은 누른 가게가 열린다',()=>{A.ok(cut('function rkPanel(x){','const rkFind=').includes('data-rkadd'));A.ok(cut('const P=plLoves().slice(0,3)','H=pickedIds()').includes('data-plvgo'))});

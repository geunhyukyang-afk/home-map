// 캘린더에 나에게 맞는 청약 접수 날이 저절로 들어간다. 표시한 것만 넣으면 아무것도 표시하지 않은 사람의 부동산 캘린더가 비어 보인다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const s=fs.readFileSync(path.join(__dirname,'..','app','priv/core.js'),'utf8');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);A.ok(i>=0&&j>i,a);return s.slice(i,j)};
const X=(id,sg,fit,o={})=>({id,sg,t:id,reg:'서울',fit,...o}),L=[X('가까운곳','11140',true),X('비싼근처','11140',false),X('같은시도','11410',true),X('같은시도비쌈','11410',false),X('먼곳','48170',true),X('관심없음','11140',true),X('자격안됨','11140',true,{out:1}),X('표시함','11140',true)];
const run=(o={})=>{const x={NAT:'NAT' in o?o.NAT:{},natWant:()=>new Set(o.want||[]),areaNear:k=>k==='home'?o.home||[]:[],nwSt:()=>({i:{'a-관심없음':{w:'n'}}}),calPicked:id=>id==='표시함',me:'나',mk:()=>({}),outC:n=>!!n.out,noticeFits:n=>n.fit,pickCodes:n=>[n.sg],batch:f=>f(),monthLast:()=>1,monthKey:n=>['2026-12','2027-01'][n],
 monthEvents:k=>k==='2027-01'?L.flatMap(n=>[{x:n,day:'2027-01-05',lab:'1순위 접수 시작',enter:true},{x:n,day:'2027-01-20',lab:'당첨 발표',enter:false}]):[]};
 return vm.runInNewContext(cut('function calNear(){','function calTabItems(){')+';calApply()',x)};
test('사는 곳 근처는 모두, 같은 시도는 예산을 넘지 않는 것만 넣는다',()=>{
 const R=run({home:['11140']});A.deepEqual([...R.map(r=>r.title)],['가까운곳','비싼근처','같은시도']);
 A.ok(R.find(r=>r.title==='비싼근처').place.endsWith('예산 넘음'));A.ok(!R.find(r=>r.title==='가까운곳').place.includes('예산'));A.ok(R.every(r=>r.day==='2027-01-05'&&r.type==='청약'),'접수 날만 넣는다');
});
test('고른 지역이 있으면 그 지역을 먼저 쓴다',()=>A.deepEqual([...run({home:['11140'],want:['48170']}).map(r=>r.title)],['먼곳']));
test('사는 곳을 모르면 지역 이름과 함께 모두 넣고, 관심 없다고 한 것은 뺀다',()=>{const R=run();A.deepEqual([...R.map(r=>r.title)],['가까운곳','비싼근처','같은시도','같은시도비쌈','먼곳']);A.ok(R.every(r=>r.place.includes('서울')))});
test('지역 자료는 한 번만 받아 다시 그리고, 공고가 새로 오면 캘린더도 다시 그린다',()=>{A.ok(s.includes("if(!NAT&&tab==='cal'&&!CALNAT){CALNAT=true;natInit()"));A.ok(s.includes("else if(tab==='cal')renderCal()\n}\nsetTimeout(applyMore"))});
test('다가오는 청약은 월말에도 다음 달까지 보고, 예산에 맞는 것이 없으면 근처 일정을 바로 보인다',()=>{
 const f=vm.runInNewContext(cut('const monthAll=','function monthHTML(){')+';n=>{MONTHAT=n;return [...monthAll()]}',{MONTHAT:0,monthKey:n=>n,monthEvents:n=>['달'+n]});
 A.deepEqual([...f(0)],['달0','달1']);A.deepEqual([...f(2)],['달2']);A.ok(s.includes("'<p>예산에 맞는 일정은 아직 없어서, 예산을 넘는 일정을 보여 드려요</p>'+mcDays(over)")&&s.includes("ok===false?['예산 넘음','']"));
});

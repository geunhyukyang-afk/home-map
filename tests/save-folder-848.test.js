// 105.848 저장한 사진을 폴더에 나눠 담는다. 본인 자리에만 적고, 지금 볼 수 있는 기록에서만 고른다.
const {test}=require('node:test'),A=require('node:assert/strict'),S=require('./_full.js')();
const cut=(a,b)=>{const i=S.indexOf(a);A.ok(i>=0,a);return S.slice(i,S.indexOf(b,i))};
const mk=(recs,sv,fail)=>{const wrote=[],said=[];
 const f=new Function('recs','db','toast','navigator','document','window',"let me='u1',canWrite=true,RHPICKS={};let SV=null;const rhOf=()=>recs,rhRec=id=>recs.find(c=>c.id===id),usCan=()=>true,esc=x=>x,mySv=()=>'';"+cut('const rhPicked=','\n')+'\n'+cut('const svTake=','const svBtn=')+cut('function svPaint(){','const svCover=')+';svTake('+JSON.stringify(sv||null)+');return {svSave,svMake,svPut,svDirs,svAll,rhPicked}');
 return {...f(recs,{doc:p=>({set:async(v,o)=>{if(fail)throw 0;wrote.push([p,v,o])}})},x=>said.push(x),{onLine:true},{querySelectorAll:()=>[],querySelector:()=>null},{}),wrote,said}};
const R=()=>[{id:'a'},{id:'b'},{id:'c',sv:{u1:5}}],ids=L=>L.map(c=>c.id).sort().join();
test('저장하고 폴더에 담으면 나만 읽는 자리에만 적는다',async()=>{const t=mk(R());A.equal(ids(t.svAll()),'c','앞서 저장한 것도 읽는다');await t.svSave('a',true);const f=await t.svMake(' 여행 ',['b']);
 A.ok(f);A.deepEqual(t.svDirs().map(d=>[d.n,ids(d.L)]),[['여행','b']]);A.equal(ids(t.svAll()),'a,b,c');A.ok(t.wrote.every(w=>w[0]==='data/users/u1/saves'&&w[2].merge));
 A.equal(await t.svMake('여행',['a']),f,'같은 이름은 그 폴더에 담는다');A.equal(t.svDirs().length,1)});
test('저장에서 빼면 폴더에서도 빠지고 기록은 그대로다',async()=>{const r=R(),t=mk(r,{s:{a:1},f:{x:{n:'여행',at:1}},in:{x:{a:1}}});await t.svSave('a',false);A.equal(ids(t.svDirs()[0].L),'');A.equal(r.length,3)});
test('지워졌거나 볼 수 없는 기록은 폴더에 나오지 않는다',()=>{const t=mk([{id:'b'}],{s:{a:1,b:1},f:{x:{n:'여행',at:1},y:{n:'옛',at:1,x:2}},in:{x:{a:1,b:1}}});A.deepEqual(t.svDirs().map(d=>[d.n,ids(d.L)]),[['여행','b']])});
test('저장하지 못하면 표시를 되돌린다',async()=>{const t=mk(R(),null,1);await t.svSave('a',true);A.equal(t.rhPicked({id:'a'}),false);A.match(t.said[0],/저장하지 못했어요/)});

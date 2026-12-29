// 105.848 저장한 사진을 폴더에 나눠 담는다. 본인 자리에만 적고, 지금 볼 수 있는 기록에서만 고른다.
const {test}=require('node:test'),A=require('node:assert/strict'),S=require('./_full.js')();
const cut=(a,b)=>{const i=S.indexOf(a);A.ok(i>=0,a);return S.slice(i,S.indexOf(b,i))};
const mk=(recs,sv,fail,open)=>{const wrote=[],said=[];
 const f=new Function('recs','db','toast','navigator','document','window','openV',"let me='u1',canWrite=true,RHPICKS={};let SV=null;const rhOf=()=>recs,rhRec=id=>recs.find(c=>c.id===id),usCan=()=>true,esc=x=>x,mySv=()=>'';"+cut('const rhPicked=','\n')+'\n'+cut('const SVP=new Map()','const svBtn=')+';const svBtn=()=>"";'+cut('function svPaint(){','const svCover=')+';svTake('+JSON.stringify(sv||null)+');return {svSave,svMake,svPut,svDirs,svAll,rhPicked,svPull,svPost,SVP}');
 return {...f(recs,{doc:p=>({set:async(v,o)=>{if(fail)throw 0;wrote.push([p,v,o])}})},x=>said.push(x),{onLine:true},{querySelectorAll:()=>[],querySelector:()=>null},{},()=>open),wrote,said}};
const R=()=>[{id:'a'},{id:'b'},{id:'c',sv:{u1:5}}],ids=L=>L.map(c=>c.id).sort().join();
test('저장하고 폴더에 담으면 나만 읽는 자리에만 적는다',async()=>{const t=mk(R());A.equal(ids(t.svAll()),'c','앞서 저장한 것도 읽는다');await t.svSave('a',true);const f=await t.svMake(' 여행 ',['b']);
 A.ok(f);A.deepEqual(t.svDirs().map(d=>[d.n,ids(d.L)]),[['여행','b']]);A.equal(ids(t.svAll()),'a,b,c');A.ok(t.wrote.every(w=>w[0]==='data/users/u1/saves'&&w[2].merge));
 A.equal(await t.svMake('여행',['a']),f,'같은 이름은 그 폴더에 담는다');A.equal(t.svDirs().length,1)});
test('저장에서 빼면 폴더에서도 빠지고 기록은 그대로다',async()=>{const r=R(),t=mk(r,{s:{a:1},f:{x:{n:'여행',at:1}},in:{x:{a:1}}});await t.svSave('a',false);A.equal(ids(t.svDirs()[0].L),'');A.equal(r.length,3)});
test('지워졌거나 볼 수 없는 기록은 폴더에 나오지 않는다',()=>{const t=mk([{id:'b'}],{s:{a:1,b:1},f:{x:{n:'여행',at:1},y:{n:'옛',at:1,x:2}},in:{x:{a:1,b:1}}});A.deepEqual(t.svDirs().map(d=>[d.n,ids(d.L)]),[['여행','b']])});
test('저장하지 못하면 표시를 되돌린다',async()=>{const t=mk(R(),null,1);await t.svSave('a',true);A.equal(t.rhPicked({id:'a'}),false);A.match(t.said[0],/저장하지 못했어요/)});
test('둘러보기 글은 번호만 적고, 올린 사람이 내리면 폴더에서 사라진다',async()=>{const live=new Set(['z','y']),open={saved:async I=>I.filter(i=>live.has(i)).map(id=>({id,pics:['p']}))},t=mk(R(),null,0,open);
 t.svPost({id:'z',text:'글',pics:['p']});await t.svSave('p_z',true);await t.svMake('가 볼 곳',['p_z']);A.equal(ids(t.svDirs()[0].L),'p_z');A.ok(!JSON.stringify(t.wrote).includes('글'),'글과 사진은 옮겨 적지 않는다');
 live.delete('z');t.svPull(1);await new Promise(r=>setTimeout(r,5));A.equal(ids(t.svDirs()[0].L),'');A.equal(ids(t.svAll()),'c')});
test('내 기록이 둘러보기에도 있으면 기록으로 저장하고, 남의 글은 내려받지 않는다',()=>{const t=mk(R());t.svPost({id:'a',pics:['p']});A.equal(t.SVP.size,0);const d=cut('function svDir(id){','// 이름 한 칸을 받는');A.ok(d.includes("filter(c=>!c.of).flatMap(phOf)"))});
test('읽을 수 없는 글은 없는 것으로, 끊긴 것은 실패로 본다',async()=>{const O=require('../app/open-feed.js'),mkS=get=>O.server({collection:()=>({}),doc:()=>({get})},()=>({uid:'u'}),()=>0).post('z');
 A.equal(await mkS(async()=>{throw {code:'permission-denied'}}),null);A.equal(await mkS(async()=>({exists:true,data:()=>({on:0})})),null);A.equal((await mkS(async()=>({exists:true,data:()=>({on:5})}))).id,'z');await A.rejects(mkS(async()=>{throw {code:'unavailable'}}))});

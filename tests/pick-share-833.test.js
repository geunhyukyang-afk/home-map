// 추천 맛집: 꺼 둔 채로 올린다. 보이면 안 되는 것이 나가지 않는지, 수를 꾸미지 않는지 본다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const P=require('../app/pick-share.js'),R=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),core=R('app/priv/core.js');
const AR='서울특별시 성동구',x=o=>({n:'초록 국수',ar:AR,addr:'서울 성동구 시험로 1',c:'food',t:'국수',ll:[37.5446,127.056],v:1,...o}),G={spots:[],dongs:[],names:['바다','김바다','하늘']};
test('꺼 둔 채로 올린다: 켜기 전에는 아무것도 부르지 않고 단추도 없다',()=>{
 A.match(core,/const PICKON=false;/);A.match(core,/const pkV=\(\)=>\{if\(!PICKON\|\|!me\|\|window\.hcGuest/);
 A.match(R('app/core.js'),/if\(window\.hcPickOn\?\.\(\)\)await window\.hcPicks\?\.close\(\)/);A.ok(!R('app/firestore.rules').includes('match /picks/'),'게시하기 전 규칙은 따로 둔다');
 A.ok(R('app/index.html').includes('src="pick-share.js"')&&R('app/sw.js').includes("'pick-share.js'"));
});
test('올라가는 칸은 가게 이름, 동네, 종류, 한마디뿐이다',()=>{
 A.deepEqual(P.rowOf({...x(),at:1,ph:['a'],rs:[5],place:{id:'1'},uid:'u'},1,' 면이  좋아요 '),{k:'서울특별시성동구|초록국수',n:'초록 국수',ar:AR,c:'food',t:'국수',s:'면이 좋아요',r:1});
 A.equal(P.rowOf(x(),0,'글').s,'');
});
test('집과 직장 가까운 곳, 주소 없는 곳, 가게가 아닌 곳, 이름이 든 곳은 뺀다',()=>{
 const w=(o,g,a)=>P.why(x(o),{...G,...g},a);
 A.equal(w(),'');A.equal(w({home:1}),'home');A.equal(w({c:'stay'}),'kind');A.equal(w({ar:''}),'addr');
 A.equal(w({},{spots:[[37.5450,127.0565,500]]}),'near');A.equal(w({},{spots:[[37.56,127.056,500]]}),'');
 A.equal(w({addr:'서울 도봉구 창동 1'},{dongs:['창동']}),'near');A.equal(w({n:'하늘이랑 간 국수집'}),'name');
 A.equal(w({n:'우리집 앞 카페'},{},true),'name');A.equal(w({n:'우리집 앞 카페'},{},false),'');A.equal(w({bad:true},{},true),'bad');
 const Z=P.sift([x(),x(),x({n:'담장식당'}),x({ar:''}),x({c:'etc'})],G);A.equal(Z.ok.length,2,'같은 가게는 한 번');A.deepEqual(Z.cut,{addr:1,kind:1});
});
test('한마디에 링크, 연락처, 이름을 남기지 못한다',()=>{
 for(const s of ['https://a.kr','인스타 @abc','010-1234-5678','0212345678','하늘이랑 갔어요','가'.repeat(41)])A.ok(P.said(s,['하늘']).bad,s);
 A.equal(P.said('국물이 진하고 1인분 9,000원이에요',['하늘']).bad,'');
});
const pk=(u,n,o)=>({uid:u,k:P.keyOf(n,AR),n,ar:AR,c:'food',t:'국수',s:'',r:1,on:1,...o});
test('추천 수는 추천을 누른 사람 수 그대로다',()=>{
 const L=[pk('a','가'),pk('b','가',{s:'좋아요'}),pk('b','가'),pk('c','가',{r:0}),pk('d','가',{on:0}),pk('w','가'),pk('a','나'),{...pk('e','나'),k:'엉뚱'}];
 const T=P.tally(L,new Set(['w']),new Set());A.deepEqual(T.map(o=>[o.n,o.num]),[['가',2],['나',1]]);A.equal(T[0].s,'좋아요');
 A.equal(P.tally(L,new Set(['w']),new Set(['b_'+P.keyOf('가',AR)]))[0].num,1);
});
test('간 횟수는 서로 다른 날로 세 번까지, 순위는 다섯 사람부터',async()=>{
 A.equal(P.times([]),1);A.equal(P.times(['1','1','2']),2);A.equal(P.times(['1','2','3','4']),3);
 const {rank}=await import('../worker/picks/index.js'),U=['a','b','c','d','e'],k=P.keyOf('가',AR),vis=Object.fromEntries(U.map(u=>[u,{[k]:9,[P.keyOf('나',AR)]:1}]));
 const Q=[...U.map(u=>pk(u,'가')),...U.slice(0,4).map(u=>pk(u,'나')),pk('z','가')],Z=rank(Q,vis,'2026-12-29')[AR];
 A.deepEqual(Z,{day:'2026-12-29',of:6,L:[{n:'가',c:'food',t:'국수',p:5}]},'네 사람뿐인 가게와 방문을 세지 않은 사람은 빠진다');
 A.equal(rank(Q.map(p=>({...p,on:0})),vis,'d')[AR],undefined);
 A.deepEqual(P.rankOf({day:Z.day,of:6,j:JSON.stringify([...Z.L,{n:'다',c:'food',p:4}])},AR).L.map(o=>[o.n,o.num]),[['가',5]]);A.deepEqual(P.rankOf({j:'깨짐'},AR).L,[]);
});
test('끊거나 나갈 때 모두 내리고, 개인 정보 신고만 모두에게 바로 가린다',async()=>{
 const log=[],doc=p=>({p,delete:async()=>log.push('x '+p)}),fdb={doc,collection:()=>({where:()=>({get:async()=>({docs:[{data:()=>pk('u','가')}]})})}),batch:()=>({set:r=>log.push('s '+r.p),update:(r,v)=>log.push('u '+r.p+v.on),delete:r=>log.push('d '+r.p),commit:async()=>{}})};
 const S=P.server(fdb,()=>({uid:'u'}),()=>0),k=P.keyOf('가',AR);await S.close();A.deepEqual(log,['d picks/u_'+k,'x pickvis/u','x pickday/u']);
 log.length=0;await S.flag({uid:'z',k},'etc','광고');A.equal(log.length,1);log.length=0;await S.flag({uid:'z',k},'now','집');A.deepEqual(log,['s pickflags/z_'+k+'_u','s pickhold/z_'+k,'u picks/z_'+k+'0']);
});
test('하루 새 추천은 열 곳까지, 한국 날짜로 바뀌면 다시 센다. 같은 묶음에서 센 수를 올린다',async()=>{
 const t=Date.parse('2026-12-29T14:59:00Z');A.equal(P.DAY,10);A.equal(P.usedOf({n:10,t},t+5e4),10);A.equal(P.usedOf({n:10,t},t+6e4),0,'밤 열두 시가 지나면 0부터');A.equal(P.usedOf(null,t),0);
 let n=9;const log=[],doc=p=>({p,get:async()=>({exists:true,data:()=>({n,k:'x',at:{toMillis:()=>Date.now()}})})}),fdb={doc,collection:()=>({}),batch:()=>({set:(r,v)=>log.push([r.p,v.n]),commit:async()=>{}})},S=P.server(fdb,()=>({uid:'u'}),()=>0),row=P.rowOf(x(),1,'');
 A.equal(await S.add(row),0);A.deepEqual(log,[['pickday/u',10],['picks/u_'+row.k,row.n]]);n=10;log.length=0;await A.rejects(S.add(row),/full/);A.equal(log.length,0);
});
test('광고 신고는 가리기까지 먼저 보내 보고, 규칙이 막으면 신고만 보낸다. 다른 까닭의 실패는 되풀이하지 않는다',async()=>{
 let fail=['permission-denied'],B=[];const fdb={doc:p=>({p}),collection:()=>({}),batch:()=>{const L=[];return{set:r=>L.push(r.p.split('/')[0]),update:()=>L.push('on'),commit:async()=>{B.push(L);const c=fail.shift();if(c)throw Object.assign(Error(c),{code:c})}}}},S=P.server(fdb,()=>({uid:'u'}),()=>0);
 await S.flag({uid:'z',k:'a'},'ad','광고');A.deepEqual(B,[['pickflags','pickads','pickhold','on'],['pickflags','pickads']]);
 B=[];fail=['unavailable'];await A.rejects(S.flag({uid:'z',k:'a'},'ad','광고'));A.equal(B.length,1);
 const r=R('tools/rules-sim/picks.rules');A.ok(r.includes('n <= 10')&&r.includes('.data.by.size() >= 3'),'서버 규칙도 같은 수로 막는다');
});
test('관리자 화면은 추천 신고를 모아 보이고, 규칙을 게시하기 전에는 없는 것으로 본다',()=>{
 const a=R('app/admin/admin.js');A.ok(a.includes("db.collection('pickflags')")&&a.includes('if(denied(e))return [];throw e')&&a.includes("w.delete(db.doc('pickads/'+x.id))"));
});
test('날이 지난 추천 수와 탈퇴한 사람의 가려진 표시만 지운다',async()=>{
 const {stale}=await import('../worker/picks/index.js');
 A.deepEqual(stale([['a',{at:'2026-12-28T23:00'}],['b',{at:'2026-12-29T01:00'}]],[['a_x|가',{}],['z_x|나',{}]],new Set(['a']),'2026-12-29'),['pickday/a','pickhold/z_x|나']);
});
test('기록을 덜 받은 채로는 추천을 내리지 않는다',async()=>{
 const drop=[];let ready=false;const V=P.view({mine:async()=>[pk('u','가')],drop:async K=>drop.push(...K)},{esc:String,me:()=>'u',ready:()=>ready,items:()=>[],guard:async()=>G});
 await V.sync();A.equal(drop.length,0);ready=true;await V.sync();A.deepEqual(drop,[P.keyOf('가',AR)]);
});
test('지도 보기의 처음부터 켜진 것은 끈 때에만 세고, 모두 끄기가 되돌린다',()=>{
 const s=R('app/map-more.js');A.ok(s.includes('const moved=x=>!!x.on()!==!!x.std')&&s.includes('forEach(x=>{if(moved(x))x.tap()})'));
});

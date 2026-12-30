require('./_page');
// 추천 맛집: 보이면 안 되는 것이 나가지 않는지, 수를 꾸미지 않는지 본다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const P=require('../app/pick-share.js'),R=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),core=R('app/priv/core.js');
const AR='서울특별시 성동구',x=o=>({n:'초록 국수',ar:AR,addr:'서울 성동구 시험로 1',c:'food',t:'국수',ll:[37.5446,127.056],v:1,...o}),G={spots:[],dongs:[],names:['바다','김바다','하늘']};
test('켜고 끄는 자리는 하나이고, 끄거나 로그인 전이면 아무것도 부르지 않는다',()=>{
 A.match(core,/const PICKON=true;/);A.match(core,/const pkV=\(\)=>\{if\(!PICKON\|\|!me\|\|window\.hcGuest/);
 A.ok(R('app/core.js').includes('window.hcPickOn?.()&&window.hcPicks?(await window.hcPicks.close(),quitAccount?await window.hcPicks.holds():[]):[]'));A.ok(R('app/firestore.rules').includes('match /picks/{id}'));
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
test('자주 가는 곳은 다녀온 사람 수로, 다섯 사람부터. 막은 사람과 신고한 것은 빼고, 가려진 것은 세지 않는다',()=>{
 const U=['a','b','c','d','e'],Q=[...U.map((u,i)=>pk(u,'가',{r:i%2})),...U.slice(0,4).map(u=>pk(u,'나')),pk('z','나',{on:0}),pk('a','가')],Z=P.often(Q);
 A.equal(Z.of,5);A.deepEqual(Z.L.map(o=>[o.n,o.num,o.freq]),[['가',5,1]],'네 사람뿐인 가게는 빠진다');A.equal(P.often(Q,new Set(['a'])).L.length,0);A.equal(P.often(Q,new Set(),new Set(['b_'+P.keyOf('가',AR)])).L.length,0);
 A.ok(!JSON.stringify(Z).includes('"a"'),'누가 갔는지는 순위에 없다');
});
test('끊거나 나갈 때 모두 내리고, 개인 정보 신고만 모두에게 바로 가린다',async()=>{
 const log=[],doc=p=>({p,delete:async()=>log.push('x '+p)}),fdb={doc,collection:()=>({where:()=>({get:async()=>({docs:[{data:()=>pk('u','가')}]})})}),batch:()=>({set:r=>log.push('s '+r.p),update:(r,v)=>log.push('u '+r.p+v.on),delete:r=>log.push('d '+r.p),commit:async()=>{}})};
 const S=P.server(fdb,()=>({uid:'u'}),()=>0),k=P.keyOf('가',AR);await S.close();A.deepEqual(log,['d picks/u_'+k,'x pickday/u']);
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
 const r=R('app/firestore.rules');A.ok(r.includes('n <= 10')&&r.includes('.data.by.size() >= 3'),'서버 규칙도 같은 수로 막는다');
});
test('관리자 화면은 추천 신고를 모아 보이고, 규칙을 게시하기 전에는 없는 것으로 본다',()=>{
 const a=R('app/admin/admin.js');A.ok(a.includes("db.collection('pickflags')")&&a.includes('if(denied(e))return [];throw e')&&a.includes("w.delete(db.doc('pickads/'+x.id))"));
});
test('날이 지난 하루 추천 수는 앱을 열 때 지우고, 오늘 것은 둔다',async()=>{
 let t=Date.now(),gone=0;const S=P.server({doc:()=>({get:async()=>({exists:true,data:()=>({n:3,at:{toMillis:()=>t}})}),delete:async()=>gone++}),collection:()=>({})},()=>({uid:'u'}),()=>0);
 await S.tidy();A.equal(gone,0);t-=864e5;await S.tidy();A.equal(gone,1);
});
test('안내 글이 하는 일과 맞는다: 보이는 것, 지우는 때, 하루 열 곳, 세 사람',()=>{
 const pri=R('app/privacy.html'),app=R('app/core.js');for(const t of [pri,app]){A.ok(t.includes('가게 이름, 동네, 음식 종류, 별명, 한마디만 보이고 사진, 간 날, 점수, 함께 간 사람은 보이지 않습니다.'));A.ok(t.includes('추천과 열어 준 맛집은 본인이 닫거나 연결을 끊거나 탈퇴하면 바로 지우고'))}
 A.ok(app.includes('새 추천은 하루 열 곳까지입니다.')&&app.includes('광고라는 신고는 서로 다른 세 사람에게서')&&R('app/delete.html').includes('추천하고 열어 준 맛집'));A.equal(P.DAY,10);
 A.ok(app.includes('for(const r of held)tx.delete(r)')&&!/pickvis|pickrank/.test(R('app/pick-share.js')+R('app/firestore.rules')),'간 횟수는 받지 않는다');
});
test('기록을 덜 받은 채로는 추천을 내리지 않는다',async()=>{
 const drop=[];let ready=false;const V=P.view({mine:async()=>[pk('u','가')],drop:async K=>drop.push(...K)},{esc:String,me:()=>'u',ready:()=>ready,items:()=>[],guard:async()=>G});
 await V.sync();A.equal(drop.length,0);ready=true;await V.sync();A.deepEqual(drop,[P.keyOf('가',AR)]);
});
test('지도 보기의 처음부터 켜진 것은 끈 때에만 세고, 모두 끄기가 되돌린다',()=>{
 const s=R('app/map-more.js');A.ok(s.includes('const moved=x=>!!x.on()!==!!x.std')&&s.includes('forEach(x=>{if(moved(x))x.tap()})'));
});

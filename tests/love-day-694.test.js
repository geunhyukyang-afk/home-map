// v105.694: 찜한 곳이 모인 동네로 하루 코스를 연다. 자리는 뭉뚱그려 두고, 이름난 동네면 자리를 따로 두지 않는다.
const test=require('node:test'),A=require('node:assert');
const S=require('fs').readFileSync(require('path').join(__dirname,'../app/index.html'),'utf8');
const src=S.slice(S.indexOf('function plLoveSpot(){'),S.indexOf('function plLoveOpen(){'));
const T=S.match(/const DTOWNS=(\[\[.*?\]\]);/)[1];
const run=(P,NAT)=>new Function('plLoves','PLSEEN','RH','NAT','DTOWNS',src+';return plLoveSpot()')(()=>P.map(p=>({id:p.id})),new Map(P.map(p=>[p.id,p])),{inKorea:(a,b)=>a>33&&a<39&&b>124&&b<132,crowMeters:(a,b)=>Math.hypot((a[0]-b[0])*111000,(a[1]-b[1])*88000)},NAT,eval(T));
const NAT={d:{'서울':{sg:{'11710':['송파구'],'11680':['강남구']}},'경기':{sg:{'41117':['수원시 영통구']}}}};
test('이름난 동네 가까이면 그 이름만 둔다',()=>A.deepEqual(run([{id:'1',lat:37.509,lng:127.1,jb:'서울 송파구 석촌동 1'}],NAT),{sd:'서울',sg:'11710',n:'석촌호수'}));
test('아니면 주소의 동으로 부르고 자리는 둘째 자리까지만 둔다',()=>A.deepEqual(run([{id:'1',lat:37.25163,lng:127.07127,jb:'경기 수원시 영통구 영통동 9'}],NAT),{sd:'경기',sg:'41117',n:'영통동',ll:[37.25,127.07]}));
test('가장 많이 모인 동네를 고르고, 자리를 모르면 단추를 만들지 않는다',()=>{const g=(id,d)=>({id,lat:37.5+d,lng:127.036,jb:'서울 강남구 역삼동 '+id});A.equal(run([{id:'9',lat:37.509,lng:127.1,jb:'서울 송파구 석촌동 1'},g('1',0),g('2',.001)],NAT).n,'역삼동');A.equal(run([{id:'1'}],NAT),null)});
test('저장한 자리와 이름을 데이트 화면이 읽는다',()=>{A.ok(S.includes("return {ll:s.ll.map(Number),src:'area',name:s.n}"));A.ok(S.includes("(s?.ll&&s.n)||"))});

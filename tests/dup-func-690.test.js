// v105.690: 같은 이름의 함수가 둘이면 뒤의 것이 앞의 것을 덮는다. 그래서 '답하기'와 '추천 집 보기'가 빈 창을 열었다.
const test=require('node:test'),A=require('node:assert');
const S=require('fs').readFileSync(require('path').join(__dirname,'../app/index.html'),'utf8');
test('한 묶음 안에 같은 이름의 함수가 두 번 나오지 않는다',()=>{
 const dup=[];for(const m of S.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)){const n=new Map();for(const x of m[1].matchAll(/^(?:async )?function\*? ?([\w$]+)\(/gm))n.set(x[1],(n.get(x[1])||0)+1);for(const [k,v] of n)if(v>1)dup.push(k)}
 A.deepEqual(dup,[])});
test('상대를 이름으로 부른다',()=>{
 const pj=new Function('nm','peerOf','esc',S.match(/const pj=[^\n]*\n/)[0]+'return pj')(()=>'하늘',()=>'b',String);
 A.equal(pj('상대는 아직 안 골랐어요'),'하늘 님은 아직 안 골랐어요');A.equal(pj('상대도 찜했어요'),'하늘 님도 찜했어요');A.equal(pj('상대가 잡은 방문'),'하늘 님이 잡은 방문');A.equal(pj('상대 일정'),'하늘 님 일정');A.equal(pj('상대적으로'),'상대적으로');A.equal(pj('상대는','상대'),'상대는')});

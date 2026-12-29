// 팔로우 수: 실제로 이어진 사람만 세고, 숨긴 사람은 빼고, 팔로워를 뺄 수 있다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const O=require('../app/open-feed.js'),R=f=>fs.readFileSync(path.join(__dirname,'../app',f),'utf8');
const F=[{by:'me',to:'a',at:1},{by:'me',to:'b',at:3},{by:'c',to:'me',at:2},{by:'a',to:'me',at:5},{by:'x',to:'y',at:9}].map(x=>({...x,at:{toMillis:()=>x.at}}));
const db=log=>({doc:p=>({delete:async()=>log.push(p)}),collection:c=>({where:(k,o,v)=>({get:async()=>({docs:(c==='follows'?F:[]).filter(x=>x[k]===v).map((x,i)=>({id:String(i),data:()=>x}))})})})});
test('내가 팔로우한 사람과 나를 팔로우한 사람을 새로 맺은 차례로 준다',async()=>{
 const log=[],S=O.server(db(log),()=>({uid:'me',cid:'c'}),()=>0);
 A.deepEqual(await S.mates(),{fo:['b','a'],by:['a','c']});await S.shed('c');A.deepEqual(log,['follows/c_me']);
});
test('수는 꾸미지 않고, 숨긴 사람은 양쪽에서 빠지고, 로그인 전에는 숫자를 주지 않는다',async()=>{
 let me='me';const S=O.server(db([]),()=>({uid:me,cid:'c'}),()=>0),mk=w=>O.view({...S,ties:async()=>({fo:new Set(),walls:new Set(w),hid:new Set()})},{esc:String,me:()=>me,members:()=>[],comments:()=>[],toast(){},ask(){},draw(){},on:()=>false});
 A.deepEqual(await mk([]).count(),{fo:2,by:2});A.deepEqual(await mk(['a']).count(),{fo:1,by:1});me='';A.equal(await mk([]).count(),null);
});
test('받지 못하면 0이라고 하지 않고 알린다',async()=>{
 const V=O.view({mates:async()=>{throw Error('x')},ties:async()=>({fo:new Set(),walls:new Set(),hid:new Set()})},{esc:String,me:()=>'me',members:()=>[],comments:()=>[],toast(){},ask(){},draw(){},on:()=>false});await A.rejects(V.count());
});
test('다른 화면은 정해 둔 곳에서만 읽고, 규칙은 나와 이어진 팔로우만 읽게 한다',()=>{
 A.ok(R('priv/core.js').includes("window.hcFollow={count:")&&R('priv/core.js').includes("'hc-follow'"));
 A.match(R('firestore.rules'),/match \/follows\/\{id\} \{\s*allow read, delete: if me\(\) && \(resource == null \|\| resource\.data\.by == request\.auth\.uid \|\| resource\.data\.to == request\.auth\.uid\)/);
});

// 혼자 쌓은 기록을 상대와 연결할 때 이어 담는다. 원본은 지우지 않는다. 실제 저장 규칙으로 도는지는 시험용 서버에서 따로 확인했다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../app',f),'utf8'),html=read('index.html'),src=read('carry.js'),C=require('../app/carry.js');
test('기록은 그대로 담고, 공개 동의와 하트는 새로 받는다',()=>{
  const c={uid:'a',text:'글',pics:['x'],priv:[{i:0,n:'집'}],ok:{a:true},like:{b:1}},n=C.fresh(c);
  A.deepEqual(n,{uid:'a',text:'글',pics:['x'],priv:[{i:0,n:'집'}],ok:{}});A.deepEqual(c.like,{b:1});
});
test('폴더와 키워드는 겹치지 않게 합치고 상대 것을 먼저 둔다',()=>{
  A.deepEqual(C.union([{id:'f1'},{id:'g'}],[{id:'f1'},{id:'f2'}]).map(x=>x.id),['f1','g','f2']);A.deepEqual(C.union(undefined,['가','나']),['가','나']);A.deepEqual(C.union(['가'],null),['가']);
});
test('옛 공간의 원본을 지우는 일은 탈퇴에만 있다',()=>{
  const one=src.slice(src.indexOf('async function one('),src.indexOf('async function run('));
  A.deepEqual([...one.matchAll(/\.delete\(([^)]*)/g)].map(x=>x[1]).filter(x=>x&&!x.includes("'postpics/'")),[]);A.ok(!/fdb\.doc\(a\+[^)]*\)\.(set|update|delete)/.test(one));
  A.ok(html.includes('if(quitAccount){\n      await HcCarry.purge(fdb,u,FV(),CID);'));
});
test('새 초대는 저장 규칙이 막는 공간 문서를 고치지 않고 내 계정에 번호를 적는다',()=>{
  const i=html.indexOf("if(solo)$i('issue').onclick"),p=html.slice(i,html.indexOf('window.hcGateBack=from',i));
  A.ok(!p.includes('tx.update(ref'));A.ok(p.includes("tx.set(mine,{inv:code},{merge:true})"));
});
test('혼자 쓰던 사람이 초대를 받으면 기록을 가지고 연결하고, 상대가 본다는 것을 먼저 알린다',()=>{
  const p=html.slice(html.indexOf('function carrySpace('),html.indexOf('function showLink('));
  for(const w of ['내 기록도 가지고 연결하기','지금처럼 혼자 쓰기','상대가 보게 돼요'])A.ok(p.includes(w),w);
  A.ok(html.includes('<script src="carry.js"></script>')&&read('sw.js').includes("'carry.js'"));
});

// 서로 댓글: 둘만 보고, 자기 것만 고치고, 기록을 지우면 함께 지운다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),OF=fs.readFileSync(path.join(__dirname,'../app/open-feed.js'),'utf8');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
test('상대가 바뀌었으면 댓글을 넣지 않는다',async()=>{
  const put=[],fdb={doc:p=>p,runTransaction:f=>f({get:async()=>({exists:true,data:()=>({members:['a','x']})}),set:(p,v)=>put.push([p,v])})};
  const make=ok=>new Function('CID','ME','fdb','notesPaused','noteAudienceMatches','freezeNotes','window',cut('async function saveReply(','async function dropReply(')+';return saveReply')('c1',{uid:'a'},fdb,false,()=>ok,()=>{},{hcOwnsDevice:()=>true,hcRaw:v=>v});
  await A.rejects(make(false)('r1',{uid:'a',to:'n1',text:'좋았어'}),/audience/);A.equal(put.length,0);
  await A.rejects(make(true)('r1',{uid:'b',to:'n1',text:'좋았어'}),/session/);
  await make(true)('r1',{uid:'a',to:'n1',text:'좋았어'});A.deepEqual(put[0][0],'couples/c1/replies/r1');
});
test('탈퇴하면 내 댓글과 내 기록에 달린 댓글을 지운다',()=>{A.ok(cut('async function detach(','await fdb.runTransaction').includes("d.data().uid===u||own.has(d.data().to)"))});
test('공개 글에는 댓글이 실리지 않는다',()=>{A.ok(!/repl(y|ies)/i.test(OF));A.ok(cut('function rpHTML(c){','const rpPaint').includes("if(!rhRec(c.id))return ''"))});
test('코스에서 빠진 곳의 댓글은 기록 전체의 댓글로 남는다',()=>{
  const f=new Function('cpOf','me','pairOn','esc','escT','nm','rhRec',cut('let REPL=[]','function rpHTML(c){')+";REPL=[{id:'1',to:'c',s:'p9',text:'a',at:2},{id:'2',to:'c',s:'p1',text:'b',at:1}];return rpRest({id:'c'}).map(r=>r.id)");
  A.deepEqual(f(()=>[{p:'1',n:''}],'a',()=>true,String,String,String,()=>null),['1']);
});

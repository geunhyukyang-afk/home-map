// 앱 열기: 계정 문서를 두 번 받지 않고, 쓰던 방은 나란히 미리 읽되 확인하는 것은 그대로인지 본다.
const test=require('node:test'),A=require('node:assert'),fs=require('fs'),path=require('path');
const R=p=>fs.readFileSync(path.join(__dirname,'..','app',p),'utf8'),s=R('core.js'),h=R('index.html');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);A.ok(i>0&&j>i,a);return s.slice(i,j)};
const make=(docs,store={},hook={})=>{
 const got=[],snap=p=>({exists:!!docs[p],data:()=>docs[p],metadata:{fromCache:!!hook.cache,hasPendingWrites:false}});
 const fdb={doc:p=>({get:async()=>{got.push(p);if(hook.deny?.(p,got))throw Error('denied');return snap(p)}})};
 const f=new Function('fdb','localStorage','timed','confirmed','let ME={uid:"u"},CID,CPL,INV,OLDS;'+cut('  const roomAhead=','  // 관리자가 이용을 멈춘 계정')+'return {roomAhead,loadCouple,at:()=>CID}');
 return {...f(fdb,{getItem:k=>store[k]??null},p=>p,x=>x.metadata.fromCache===false),got,snap}
};
const D={'users/u':{cid:'c1'},'couples/c1':{members:['u','v']},'couples/c2':{members:['u']}},U={uid:'u'};
test('받아 둔 계정 문서와 미리 읽은 방을 쓰면 다시 받지 않는다',async()=>{
 const m=make(D,{'hc-account':'u','hc-space':'c1'}),a=m.roomAhead(U);A.equal(await m.loadCouple(U,m.snap('users/u'),a),'c1');A.deepEqual(m.got,['couples/c1']);A.equal(m.at(),'c1')});
test('계정에 적힌 방이 기기에 남은 방과 다르면 계정 쪽을 새로 읽는다',async()=>{
 const m=make(D,{'hc-account':'u','hc-space':'c2'}),a=m.roomAhead(U);A.equal(await m.loadCouple(U,m.snap('users/u'),a),'c1');A.deepEqual(m.got,['couples/c2','couples/c1'])});
test('다른 계정이 남긴 방은 미리 읽지 않는다',()=>{const m=make(D,{'hc-account':'x','hc-space':'c1'});A.equal(m.roomAhead(U),null);A.deepEqual(m.got,[])});
test('미리 읽기가 막히면 한 번 더 제대로 읽고, 구성원이 아니면 전처럼 막는다',async()=>{
 const m=make(D,{'hc-account':'u','hc-space':'c1'},{deny:(p,g)=>g.length===1}),a=m.roomAhead(U);A.equal(await m.loadCouple(U,m.snap('users/u'),a),'c1');A.equal(m.got.length,2);
 const n=make({...D,'couples/c1':{members:['v']}},{'hc-account':'u','hc-space':'c1'});await A.rejects(n.loadCouple(U,n.snap('users/u'),n.roomAhead(U)),/connection/);
 const k=make(D,{'hc-account':'u','hc-space':'c1'},{cache:true});await A.rejects(k.loadCouple(U,k.snap('users/u'),k.roomAhead(U)),/not-ready/)});
test('동의를 새로 적은 뒤에는 계정 문서를 다시 받는다',()=>{A.match(s,/const seen=!must&&userSeen\?\.uid===u\.uid\?userSeen\.s:null;userSeen=null;/)});
test('묶음은 파일로 차례대로 부르고, 글꼴 모양은 첫 화면을 막지 않게 안에 적는다',()=>{
 A.match(s,/live\.async=false;/);A.match(s,/live\.onerror=\(\)=>ok\(false\);live\.src=node\.dataset\.src/);A.match(s,/done\.includes\(false\)/);A.match(h,/rel:'preload',as:'script'/);
 A.ok(h.includes('<style id="font-pretendard">')&&h.includes('SIL Open Font License')&&!h.includes('href="fonts/pretendard.css"'));
 const css=R('fonts/pretendard.css');A.equal((h.match(/url\(fonts\/p\/\d+\.woff2\)/g)||[]).length,(css.match(/url\(p\/\d+\.woff2\)/g)||[]).length)});

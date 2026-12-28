// 추억 지키기: 받은 파일의 모양과 숨길 것. 실제 저장 규칙으로 도는 시험은 시험용 서버에서 따로 했다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const K=require('../app/keep.js'),read=f=>fs.readFileSync(path.join(__dirname,'../app',f),'utf8'),html=require('./_full.js')();
const jpg=i=>'data:image/jpeg;base64,'+Buffer.concat([Buffer.from([0xFF,0xD8,0xFF,0xE0]),Buffer.alloc(200,i)]).toString('base64');
const store=docs=>{const snap=p=>({id:p.split('/').at(-1),exists:p in docs,data:()=>docs[p],ref:{delete:async()=>{delete docs[p]}}});
  const list=(p,t=()=>true)=>({get:async()=>({docs:Object.keys(docs).filter(k=>k.startsWith(p+'/')&&!k.slice(p.length+1).includes('/')).map(snap).filter(t)}),where:(k,_,v)=>list(p,d=>t(d)&&d.data()[k]===v)});
  return {doc:p=>({get:async()=>snap(p),set:async v=>{docs[p]=v},delete:async()=>{delete docs[p]}}),collection:p=>list(p)}};
const world=()=>({'couples/c/comments/noteaa':{uid:'a',item:'us',text:'<b>좋았어</b>',at:Date.UTC(2026,4,3,3),pics:['noteaap0','noteaap1'],alias:'성수/카페',job:'비밀직장'},'couples/c/comments/notebb':{uid:'b',item:'us',text:'나도',at:Date.UTC(2026,4,4,3),ck:true,ps:'ll',lat:37.51234,lng:127.09876},'couples/c/pics/noteaap0':{uid:'a',d:jpg(1)},'couples/c/pics/noteaap1':{uid:'a',d:jpg(2)},'couples/c/profile/couple':{job:'비밀직장'}});
test('파일에는 정한 칸만 담고, 상대 기기의 좌표와 다른 문서는 담지 않는다',async()=>{
  const r=await K.make(store(world()),{uid:'a',cid:'c',members:['a','b']}),s=Buffer.from(await r.blob.arrayBuffer()).toString();
  for(const w of ['비밀직장','37.51234','"uid"'])A.ok(!s.includes(w),w);A.ok(!s.includes('<b>좋았어'+'</b></p>'));A.ok(s.includes('글과 장소.txt')&&s.includes('컴퓨터에서 보기.html'));A.deepEqual([r.notes,r.pics,r.lost],[2,2,0]);
});
test('파일로 되살리면 사진이 처음과 똑같고, 있는 기록은 바꾸지 않는다',async()=>{
  const d=world(),f=store(d),z=await K.open((await K.make(f,{uid:'a',cid:'c',members:['a','b']})).blob),first=d['couples/c/pics/noteaap1'].d;
  for(const k of Object.keys(d))if(k.includes('noteaa'))delete d[k];
  A.deepEqual(await K.restore(f,{uid:'a',cid:'c'},z),{notes:1,pics:2,had:0,other:1,lost:0});A.equal(d['couples/c/pics/noteaap1'].d,first);A.ok(!('job' in d['couples/c/comments/noteaa']));
  d['couples/c/comments/noteaa'].text='고친 글';await K.restore(f,{uid:'a',cid:'c'},z);A.equal(d['couples/c/comments/noteaa'].text,'고친 글');
});
test('사진이 서버에 없으면 저장됨으로 보지 않는다',async()=>{
  const d=world(),f=store(d),n=d['couples/c/comments/noteaa'];delete d['couples/c/pics/noteaap0'];const doc=f.doc;f.doc=p=>p.endsWith('noteaap0')?{...doc(p),set:async()=>{}}:doc(p);
  await A.rejects(K.ensure(f,'c','noteaa',n,[{id:'noteaap0',d:jpg(1)}]),/unsure/);
});
test('화면에 이어져 있다: 저장 확인, 휴지통, 개인정보 안내',()=>{
  A.ok(html.includes('await HcKeep.ensure(')&&html.includes('KEEP().before(cid)')&&html.includes('await HcKeep.purge(fdb,u)'));A.ok(read('sw.js').includes("'keep.js','keep-ui.js'"));A.ok(html.includes('되돌릴 수 있게 나만 볼 수 있는 자리에 30일')&&read('privacy.html').includes('되돌릴 수 있게 나만 볼 수 있는 자리에 30일'));
});

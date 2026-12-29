// 쓰던 글과 고른 사진은 앱이 다시 열려도 남는다. 브라우저 저장소로 실제 되살아나는지는 화면 시험에서 따로 확인했다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../app',f),'utf8'),html=require('./_full.js')(),K=require('../app/draft-keep.js');
test('사진은 번호로 바꿔 담고, 묶음과 차례까지 그대로 되살린다',()=>{
  const a='data:image/jpeg;base64,AA',b='data:image/jpeg;base64,BB',d={text:'바다',pics:[a,b],seq:[b,'old1',a],ids:new Map([[a,'x1'],[b,'x2']]),up:new Set(['x1']),gone:new Set(['old2']),S:[{g:[b],p:'9'}],fn(){}};
  const pics=[],p=K.pack(d,x=>{let i=pics.indexOf(x);if(i<0)i=pics.push(x)-1;return i});
  A.equal(pics.length,2);A.ok(!JSON.stringify(p).includes('base64'));delete d.fn;A.deepEqual(K.unpack(structuredClone(p),n=>pics[n]),d);
});
test('사진 한 장을 못 읽어도 나머지 글과 사진은 살린다',()=>{
  const p={text:'글',pics:[{$p:1},{$p:2}],ids:{$m:[[{$p:1},'a'],[{$p:2},'b']]}};
  A.deepEqual(K.unpack(p,n=>n===2?'그림':undefined),{text:'글',pics:['그림'],ids:new Map([['그림','b']])});
});
test('저장하면 지우고, 연결이 바뀌면 먼저 담고, 공간이 달라지면 옛 사진 번호를 버린다',()=>{
  for(const x of ["usDrop(d);if(USSHIP===d)usShipDraw();if(USD===d)USD=null;","usStow();usCache.clear();USD=USN=null","if(r.space!==usSpace()){delete o.ids;delete o.up;"])A.ok(html.includes(x),x);
  A.ok(html.includes('<script src="draft-keep.js"></script>')&&read('sw.js').includes("'draft-keep.js'"));
});
test('이 휴대전화에 못 담으면 그대로 있다고 하지 않고, 다시 담으면 된다',async()=>{
  let ok=false;const store=new Map(),idb={open(){const r={};queueMicrotask(()=>{if(!ok){r.error=Error('full');return r.onerror()}
    r.result={transaction(){const t={};t.objectStore=()=>({put:(v,k)=>{store.set(k,v);return {}},delete:()=>({})});queueMicrotask(()=>t.oncomplete());return t}};r.onsuccess()});return r}};
  const D=K.make(idb);D.keep('a','n','s',{text:'바다'});A.equal(await D.flush(),false);A.equal(await D.flush(),false);
  ok=true;A.equal(await D.flush(),true);A.equal(store.get('a/n').body.text,'바다');
  A.ok(html.includes("no:'<br>쓰던 글과 사진을 이 휴대전화에 저장하지 못했어요.'")&&html.includes('data-us-stow>다시 저장'));
});

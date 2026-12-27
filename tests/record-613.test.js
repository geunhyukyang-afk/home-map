// 기록 남기기: 사진, 글, 키워드 제한 없음, 사진 순서 바꾸기 (근혁 님 2026-12-27 18:43)
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
const saver=(txs,o)=>new Function('txs','o','HcKeep',`let CID='c1',OLDS=null,GUEST=false,ME={uid:'a'},notesPaused=false,CPL={members:['a']};const window={hcOwnsDevice:()=>true,hcRaw:v=>v};
 const act=()=>{},freezeNotes=()=>{notesPaused=true},noteAudienceMatches=l=>l.join()==='a';
 const fdb={doc:p=>p,runTransaction:async f=>{if(txs.length===o.failAt)throw Error('끊김');const w=[];await f({get:async()=>({exists:true,data:()=>({members:o.members||['a']})}),set:(r,v)=>w.push(r)});txs.push(w)}};
 ${cut('async function saveSharedNote(','  const $i=id=>')} return saveSharedNote`)(txs,o,{ensure:async(f,c,id,n,p)=>{o.seen=p.length}});
const pics=n=>Array.from({length:n},(_,i)=>({id:'n1p'+i,d:'x'}));
test('사진이 많으면 나눠 올리고 글은 맨 마지막에 올린다. 끊긴 뒤 다시 누르면 남은 것만 올린다',async()=>{
 const o={failAt:3},txs=[],up=new Set(),save=saver(txs,o),note={uid:'a',at:1},seen=[];
 await A.rejects(save('n1',note,pics(100),{up,step:(n,a)=>seen.push(n+'/'+a)}));
 A.equal(up.size,24);A.ok(!txs.flat().some(x=>x.includes('/comments/')),'반쪽 기록은 남지 않는다');
 o.failAt=-1;await save('n1',note,pics(100),{up});
 const all=txs.flat();A.equal(new Set(all.filter(x=>x.includes('/pics/'))).size,100);A.equal(all.filter(x=>x.includes('/pics/')).length,100,'같은 사진을 두 번 올리지 않는다');
 A.ok(txs.at(-1)[0].endsWith('/comments/n1'));A.ok(txs.every(t=>t.length<=31));A.equal(seen[0],'0/100');
});
test('나눠 올리는 도중에 연결 상대가 바뀌면 멈춘다',async()=>{
 const txs=[];await A.rejects(saver(txs,{members:['a','z']})('n1',{uid:'a',at:1},pics(50)),/audience/);A.equal(txs.length,0);
});
test('사진 차례: 끌어 바꾼 순서를 쓰고, 새로 고른 것은 뒤에, 뺀 것은 빠진다',()=>{
 const f=new Function(cut('const usSeq=','\n')+';return usSeq')();
 A.deepEqual(f({keepPics:['k1','k2'],pics:['data:1']}),['k1','k2','data:1']);
 A.deepEqual(f({keepPics:['k1','k2'],pics:['data:1','data:2'],seq:['data:1','k2','gone','k1']}),['data:1','k2','k1','data:2']);
});
test('글, 이름, 키워드 칸에 길이 제한이 없고, 저장할 때도 자르지 않는다',()=>{
 const form=cut('function usForm(){','document.addEventListener(\'toggle\''),kw=cut('const rhQuickKwHTML=','const RHTYPECHIPS=');
 A.ok(!form.includes('maxlength')&&!kw.includes('maxlength'));A.ok(html.includes('text=d.text.trim(),alias=d.alias.trim()'));
 const RH=require('../app/record-hub.js'),long='가'.repeat(80);
 A.equal(RH.cleanMyKw(long),long);A.deepEqual(RH.kwList({kw:[long]}),[long]);
 const rules=fs.readFileSync(path.join(__dirname,'../app/firestore.rules'),'utf8');A.ok(!/pics\.size\(\) *<|text\.size\(\) *</.test(rules));
});

// 렉: 사본은 한 장씩 쉬어 가며 담고, 지도는 끄는 동안 핀을 다시 셈하지 않는다
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
// 브라우저 저장소를 흉내 낸다
function fakeDB(){const S={notes:new Map(),pics:new Map()},log={tx:0};
 const req=v=>({result:v});
 const open=()=>{const q={result:{createObjectStore(){},close(){},transaction(s){log.tx++;const t={objectStore:()=>({get:k=>req(S[s].get(k)),getAll:()=>req([...S[s].keys()].sort().map(k=>S[s].get(k))),getAllKeys:()=>req([...S[s].keys()].sort()),put:(v,k)=>{S[s].set(k,v)},delete:k=>{S[s].delete(k)}})};setImmediate(()=>t.oncomplete());return t}}};setImmediate(()=>q.onsuccess());return q};
 return {S,log,indexedDB:{open}}}
const jpg='data:image/jpeg;base64,/9j/4AAA';
test('사본 담기: 사진마다 쉬고, 바뀐 글만 묶어 적고, 지운 것과 사라진 것을 가린다',async()=>{
 const F=fakeDB();globalThis.indexedDB=F.indexedDB;const K=require('../app/keep.js'),N={};for(let i=0;i<30;i++)N['note'+i]={uid:'a',item:'us',text:'글'+i,at:i,pics:['picaaa'+String(i).padStart(2,'0')]};
 const gone=new Set(),docs=o=>({docs:Object.entries(o).map(([id,v])=>({id,data:()=>v}))}),fdb={doc:()=>{throw Error('느린 길')},collection:p=>({get:async()=>docs(p.endsWith('gone')?Object.fromEntries([...gone].map(x=>[x,{}])):N)})};
 let rests=0;const got=[],miss=new Set(),o={uid:'a',cid:'c',members:['a'],max:20,pull:async(p,look)=>{got.push([p,!!look]);return miss.has(p.split('/').at(-1))?undefined:look?true:jpg},rest:async()=>{rests++}};
 const m=K.copy('t');let r=await m.sync(fdb,o);A.deepEqual([r.got,r.left,r.lost],[20,10,[]]);A.equal(rests,20);A.deepEqual(await m.count(),{notes:30,pics:20});
 r=await m.sync(fdb,o);A.deepEqual([r.got,r.left],[10,0]);A.deepEqual(await m.count(),{notes:30,pics:30});
 // 다 담긴 뒤에는 글을 다시 적지 않고, 여덟 장씩 돌아가며 있는지만 본다
 const seen=new Set();for(let i=0;i<4;i++){got.length=0;F.log.tx=0;await m.sync(fdb,o);A.equal(got.length,8);A.ok(got.every(x=>x[1]));got.forEach(x=>seen.add(x[0]));A.ok(F.log.tx<6,'묶음 '+F.log.tx)}
 A.equal(seen.size,30);
 delete N.note3;gone.add('note3');delete N.note4;for(let i=0;i<30;i++)miss.add('picaaa07');const lost=new Set();for(let i=0;i<4;i++)(await m.sync(fdb,o)).lost.forEach(x=>lost.add(x));
 A.deepEqual([...lost].sort(),['note4','note7']);A.deepEqual(await m.count(),{notes:29,pics:29});
 delete globalThis.indexedDB
});
test('사진 한 장은 따로 받고, 그 길이 막히거나 없다고 하면 전에 쓰던 길로 확인한다',async()=>{
 const run=async(res,look)=>{const log=[];const u={getIdToken:async()=>'t'},fdb={doc:p=>({get:async()=>{log.push(p);return {exists:true,data:()=>({d:'옛길'})}}})};
  const f=new Function('auth','fdb','GUEST','cfg','fetch',cut('async function picGet(','  window.hcPic=')+'return picGet')({currentUser:u},fdb,false,{projectId:'p'},async(url,o)=>{A.equal(o.headers.Authorization,'Bearer t');A.ok(!url.includes('Bearer'));return res()});return [await f('couples/c/pics/x',look),log.length]};
 A.deepEqual(await run(()=>({ok:true,json:async()=>({fields:{d:{stringValue:'새길'}}})})),['새길',0]);
 A.deepEqual(await run(()=>({ok:false})),['옛길',1]);A.deepEqual(await run(()=>{throw Error('막힘')}),['옛길',1]);
 A.deepEqual(await run(()=>({ok:true,json:async()=>({fields:{}})}),true),[true,0]);A.deepEqual(await run(()=>({ok:false}),true),[true,1]);
});
test('사진은 최근 300장만 들고 있는다',()=>{
 const c=new Function(cut('const USPIC=170000,usCache=','let USD=null')+'return usCache')();for(let i=0;i<350;i++)c.set('p'+i,i);A.equal(c.size,300);A.ok(!c.has('p0')&&c.has('p349'));
});
test('지도를 끄는 동안에는 핀 묶음만 밀고, 멈추면 자리를 다시 잡는다',()=>{
 const m=cut('function rhMiniKakao(area,cv){','// ── v105.580 주변 탐색');
 A.ok(m.includes("addListener(map,'bounds_changed',slide)")&&m.includes("addListener(map, 'idle', place)"));
 const s=m.slice(m.indexOf('const slide='),m.indexOf('const place='));A.ok(!/forEach|querySelectorAll|offset/.test(s));
 const loop=m.slice(m.indexOf('els.forEach('),m.indexOf('if(nearMode)rhMapSearchCheck'));A.ok(!/offsetHeight/.test(loop));
});

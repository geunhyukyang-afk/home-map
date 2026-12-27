/* 쓰던 기록과 고른 사진을 이 기기에 두었다가, 앱이 다시 열려도 이어 쓰게 한다. 서버로는 보내지 않는다.
   사진은 한 장씩 따로 두고 글에는 번호만 적어, 글자를 칠 때마다 사진을 다시 쓰지 않는다. */
(function(root){
'use strict';
const SKIP=new Set(['db','uid','rows','busy','err','find','q','here','lmsg','back']);
// 사진 글(data:)을 번호로 바꾸고, 묶음과 짝도 풀어서 담는다.
function pack(v,ref){
  if(typeof v==='string')return v.startsWith('data:image/')?{$p:ref(v)}:v;
  if(v instanceof Map)return {$m:[...v].map(x=>x.map(y=>pack(y,ref)))};
  if(v instanceof Set)return {$s:[...v].map(x=>pack(x,ref))};
  if(Array.isArray(v))return v.map(x=>pack(x,ref));
  if(v&&typeof v==='object'){const o={};for(const [k,x] of Object.entries(v))if(typeof x!=='function'&&x!==undefined)o[k]=pack(x,ref);return o}
  return typeof v==='function'?undefined:v;
}
const LOST=Symbol('lost');
function unpack(v,pic){
  if(Array.isArray(v))return v.map(x=>unpack(x,pic)).filter(x=>x!==LOST);
  if(!v||typeof v!=='object')return v;
  if('$p' in v)return pic(v.$p)??LOST;
  if('$m' in v)return new Map(v.$m.map(x=>x.map(y=>unpack(y,pic))).filter(x=>!x.includes(LOST)));
  if('$s' in v)return new Set(v.$s.map(x=>unpack(x,pic)).filter(x=>x!==LOST));
  const o={};for(const [k,x] of Object.entries(v)){const y=unpack(x,pic);if(y!==LOST)o[k]=y}return o;
}
function make(idb){
  let open=null,last=Promise.resolve();
  const seen=new Map(),later=new Map(),bad=new Map(); // bad: 이 기기에 못 담은 것. 다시 담을 수 있게 들고 있는다.
  const db=()=>open||=new Promise((ok,no)=>{const r=idb.open('hc-drafts',1);r.onupgradeneeded=()=>r.result.createObjectStore('d');r.onsuccess=()=>ok(r.result);r.onerror=()=>{open=null;no(r.error)}});
  const run=(mode,f)=>db().then(d=>new Promise((ok,no)=>{const t=d.transaction('d',mode),s=t.objectStore('d');let out;t.oncomplete=()=>ok(out?.result);t.onerror=t.onabort=()=>no(t.error);out=f(s)}));
  const all=k=>root.IDBKeyRange.bound(k+'|',k+'|\uffff');
  const line=f=>last=last.then(f,f);
  const put=(k,space,d)=>line(async()=>{
    const had=seen.get(k)||new Map(),now=new Map(),fresh=[];
    const ref=x=>{let n=now.get(x)??had.get(x);if(n==null){n=Date.now().toString(36)+Math.random().toString(36).slice(2,8);fresh.push([n,x])}now.set(x,n);return n};
    const body={};for(const [key,v] of Object.entries(d))if(!SKIP.has(key))body[key]=pack(v,ref);
    await run('readwrite',s=>{for(const [n,x] of fresh)s.put(x,k+'|'+n);for(const [x,n] of had)if(!now.has(x))s.delete(k+'|'+n);return s.put({space,at:Date.now(),body},k)});
    seen.set(k,now)
  });
  const save=(k,x)=>put(k,x.space,x.d).then(()=>{if(bad.get(k)===x)bad.delete(k)},()=>{if(!later.has(k))bad.set(k,x)});
  const drop=k=>{clearTimeout(later.get(k)?.t);later.delete(k);bad.delete(k);return line(async()=>{seen.delete(k);await run('readwrite',s=>{s.delete(all(k));return s.delete(k)})}).catch(()=>{})};
  // 모두 이 기기에 담겼으면 참. 담고 있던 것과 앞서 못 담은 것까지 기다려 본다.
  const flush=async()=>{const go=new Map([...bad,...later]);for(const [k,x] of later)clearTimeout(x.t);later.clear();for(const [k,x] of go)save(k,x);await line(()=>{}).catch(()=>{});await null;return !bad.size};
  return {
    // 잇달아 고칠 때는 마지막 것만 담는다.
    keep(uid,slot,space,d){const k=uid+'/'+slot;clearTimeout(later.get(k)?.t);bad.delete(k);const x={space,d,t:setTimeout(()=>{later.delete(k);save(k,x)},350)};later.set(k,x)},
    flush,
    drop:(uid,slot)=>drop(uid+'/'+slot),
    load:(uid,slot)=>line(async()=>{const k=uid+'/'+slot,x=await run('readonly',s=>s.get(k));if(!x)return null;
      const pics=new Map();for(const key of await run('readonly',s=>s.getAllKeys(all(k))))pics.set(key.slice(k.length+1),await run('readonly',s=>s.get(key)));
      seen.set(k,new Map([...pics].map(([n,p])=>[p,n])));return {space:x.space,at:x.at,d:unpack(x.body,n=>pics.get(n))}}).catch(()=>null),
    wipe:uid=>{for(const [k,x] of later)if(k.startsWith(uid+'/')){clearTimeout(x.t);later.delete(k)}bad.clear();return line(async()=>{seen.clear();await run('readwrite',s=>s.delete(root.IDBKeyRange.bound(uid+'/',uid+'/\uffff')))}).catch(()=>{})}
  };
}
const api={pack,unpack,LOST,make};
if(typeof module!=='undefined')module.exports=api;
else{const held=new Set(),none={keep(u,s){held.add(u+'/'+s)},flush:async()=>!held.size,drop:async(u,s)=>{held.delete(u+'/'+s)},load:async()=>null,wipe:async()=>{held.clear()}};let k=none;try{if(root.indexedDB)k=make(root.indexedDB)}catch{}
  root.DraftKeep=k;addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')k.flush()});addEventListener('pagehide',()=>k.flush())}
})(typeof window!=='undefined'?window:globalThis);

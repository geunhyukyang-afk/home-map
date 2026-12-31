/* 혼자 쓰던 사람이 상대와 연결할 때 자기 기록을 새 공간에 이어 담는다.
   옛 공간의 원본은 지우지 않는다. 도중에 끊겨도 같은 번호로 이어서 담는다. 탈퇴할 때만 옛 공간까지 지운다. */
(function(root){
'use strict';
const at=cid=>'couples/'+cid;
const rows=q=>q.docs.map(d=>({id:d.id,data:d.data()}));
const mineOf=(fdb,cid,kind,uid)=>fdb.collection(at(cid)+'/'+kind).where('uid','==',uid).get({source:'server'});
// 새 공간에서는 공개 동의와 하트를 처음부터 다시 받는다.
// 예전 체크인은 기기가 잰 좌표를 담고 있다. 내 위치를 상대에게 넘기지 않게 좌표를 뺀다. 지도에서 직접 찍은 자리는 그대로 둔다.
const fresh=c=>{const n={...c,ok:{}};delete n.like;if(n.ck===true&&n.ps==='ll')for(const k of ['ps','lat','lng','ll'])delete n[k];return n};
const union=(a,b)=>{const key=x=>typeof x==='string'?x:String(x?.id||JSON.stringify(x)),L=Array.isArray(a)?a:[],K=new Set(L.map(key));return L.concat((Array.isArray(b)?b:[]).filter(x=>!K.has(key(x))))};
async function count(fdb,cid,uid){return (await mineOf(fdb,cid,'comments',uid)).size}
// 연결: 새 공간에 들어가고, 옛 공간의 번호를 내 계정에만 적어 둔다. 옛 공간에서 나가지 않아 원본을 계속 읽을 수 있다.
async function join(fdb,{uid,name,from,code,ticketOf,FV,alive}){
  const user=fdb.doc('users/'+uid),ref=fdb.doc('codes/'+code);
  return fdb.runTransaction(async tx=>{
    const u=await tx.get(user),c=await tx.get(fdb.doc(at(from))),invite=await tx.get(ref);
    if(!alive())throw Error('account');
    if(u.data()?.cid!==from)throw Error('account');
    const M=c.data()?.members||[];if(M.length!==1||M[0]!==uid)throw Error('shared');
    const t=ticketOf(invite);if(!t||t.owner===uid||t.cid===from)throw Error('missing');
    const old=[...new Set([c.data().code,u.data().inv])].filter(x=>typeof x==='string'&&x&&x!==code),stale=[];
    for(const x of old){const s=await tx.get(fdb.doc('codes/'+x));if(s.exists&&s.data().cid===from)stale.push(s.ref)}
    tx.update(fdb.doc(at(t.cid)),{members:FV.arrayUnion(uid),['names.'+uid]:name||'',via:code});
    tx.set(user,{cid:t.cid,olds:{[from]:{at:Date.now(),done:false}},inv:FV.delete()},{merge:true});
    tx.delete(ref);for(const r of stale)tx.delete(r);
    return t.cid
  })
}
async function one(fdb,from,to,uid,alive){
  const ok=()=>{if(!alive())throw Error('session')},a=at(from),b=at(to);let n=0;
  // 공개해 둔 글은 상대의 동의가 새로 필요하므로 먼저 내린다.
  const notes=rows(await mineOf(fdb,from,'comments',uid)).sort((x,y)=>(+y.data.at||0)-(+x.data.at||0)),ids=new Set(notes.map(x=>x.id));ok();
  for(const p of rows(await fdb.collection('posts').where('uid','==',uid).get({source:'server'})).filter(p=>ids.has(p.id))){
    ok();await fdb.doc('posts/'+p.id).delete();
    const L=(p.data.pics||[]).filter(x=>typeof x==='string');for(let i=0;i<L.length;i+=200){const w=fdb.batch();for(const x of L.slice(i,i+200))w.delete(fdb.doc('postpics/'+x));await w.commit()}
  }
  for(const f of ['recfolders/main','reckw/main']){
    ok();const s=await fdb.doc(a+'/'+f).get({source:'server'});if(!s.exists||!s.data().list?.length)continue;
    await fdb.runTransaction(async tx=>{const r=fdb.doc(b+'/'+f),now=await tx.get(r);ok();tx.set(r,{...(now.exists?now.data():s.data()),list:union(now.data()?.list,s.data().list)})})
  }
  for(const c of notes){
    ok();const to=fdb.doc(b+'/comments/'+c.id),src=fdb.doc(a+'/comments/'+c.id);if((await to.get({source:'server'})).exists||!(await src.get({source:'server'})).exists)continue;
    const P=Array.isArray(c.data.pics)?c.data.pics.filter(x=>typeof x==='string'&&x):[];
    // 사진을 먼저 담고 글을 마지막에 담는다. 끊겨도 사진 빠진 기록이 보이지 않는다.
    for(let i=0;i<P.length;i+=4){
      const S=await Promise.all(P.slice(i,i+4).map(x=>fdb.doc(a+'/pics/'+x).get({source:'server'})));ok();
      const w=fdb.batch();let k=0;for(const s of S)if(s.exists){w.set(fdb.doc(b+'/pics/'+s.id),{...s.data(),uid});k++}
      if(k)await w.commit()
    }
    ok();await to.set(fresh(c.data));
    // 담는 사이에 지운 기록은 되살리지 않는다.
    if(!(await src.get({source:'server'})).exists){const w=fdb.batch();w.delete(to);for(const x of P)w.delete(fdb.doc(b+'/pics/'+x));await w.commit();continue}
    n++
  }
  const R=rows(await mineOf(fdb,from,'replies',uid)).filter(r=>ids.has(r.data.to));
  for(let i=0;i<R.length;i+=8){ok();const w=fdb.batch();for(const r of R.slice(i,i+8))w.set(fdb.doc(b+'/replies/'+r.id),r.data);await w.commit()}
  // 내 순서와 저장한 기록, 찜. 새 공간에 이미 적은 것이 앞선다. 찜 문서의 자리(who)는 상대와 겹칠 수 있어 옮기지 않는다.
  for(const [f,m] of [['routine/'+uid],['datefrom/'+uid],['picks/'+uid,'ids'],['marks/'+uid,'items']]){
    ok();const s=await fdb.doc(a+'/'+f).get({source:'server'});if(!s.exists)continue;
    await fdb.runTransaction(async tx=>{const r=fdb.doc(b+'/'+f),now=await tx.get(r);ok();
      if(!now.exists)tx.set(r,m==='items'?{items:s.data().items||{}}:s.data());else if(m&&s.data()[m])tx.set(r,{...now.data(),[m]:{...s.data()[m],...now.data()[m]}})})
  }
  return n
}
// 아직 다 담지 못한 옛 공간이 있으면 이어 담는다. 담은 기록 수를 돌려준다.
async function run(fdb,{uid,to,alive}){
  const user=fdb.doc('users/'+uid),O=(await user.get({source:'server'})).data()?.olds||{};let n=0;
  for(const [from,v] of Object.entries(O)){
    if(v?.done||from===to)continue;
    n+=await one(fdb,from,to,uid,alive);if(!alive())throw Error('session');
    await user.set({olds:{[from]:{at:v?.at||Date.now(),done:true}}},{merge:true})
  }
  return n
}
// 옮긴 기록을 지우거나 고치면 옛 공간의 같은 원본도 지운다. 지웠다고 믿는 글과 사진이 남지 않게 한다.
async function wipe(fdb,uid,olds,now,id,edit){
  for(const [cid,v] of Object.entries(olds||{})){
    // 아직 담는 중이면 고친 것만으로는 원본을 치우지 않는다. 댓글을 덜 담았을 수 있다.
    if(cid===now||edit&&!v?.done)continue;
    const a=at(cid),s=await fdb.doc(a+'/comments/'+id).get({source:'server'});if(!s.exists||s.data().uid!==uid)continue;
    const R=(await fdb.collection(a+'/replies').where('to','==',id).get({source:'server'})).docs.map(d=>d.ref),P=(s.data().pics||[]).filter(x=>typeof x==='string'&&x).map(x=>fdb.doc(a+'/pics/'+x)),L=[...R,...P];
    for(let i=0;i<L.length;i+=8){const w=fdb.batch();for(const r of L.slice(i,i+8))w.delete(r);await w.commit()}
    await s.ref.delete()
  }
}
async function wipeReply(fdb,olds,now,id){for(const cid of Object.keys(olds||{}))if(cid!==now)await fdb.doc(at(cid)+'/replies/'+id).delete()}
// 탈퇴: 옛 공간에 남은 원본도 지우고 나온다.
async function purge(fdb,uid,FV,now){
  const O=(await fdb.doc('users/'+uid).get({source:'server'})).data()?.olds||{};
  for(const cid of Object.keys(O)){
    if(cid===now)continue;
    const a=at(cid),g=await fdb.doc(a).get({source:'server'}).catch(()=>null);if(!g?.exists||!(g.data().members||[]).includes(uid))continue;
    const del=async L=>{for(let i=0;i<L.length;i+=8){const w=fdb.batch();for(const r of L.slice(i,i+8))w.delete(r);await w.commit()}};
    for(const k of ['replies','pics','comments'])await del((await mineOf(fdb,cid,k,uid)).docs.map(d=>d.ref));
    await del(['profile/couple','profile/ins','profile/commute','profile/dates','profile/flags','changes/current','recfolders/main','reckw/main',...['marks','presence','routine','picks','datefrom','ask','askre'].map(k=>k+'/'+uid)].map(x=>fdb.doc(a+'/'+x)));
    await fdb.doc(a).update({members:FV.arrayRemove(uid),['names.'+uid]:FV.delete(),code:FV.delete()})
  }
}
const API={count,join,one,run,wipe,wipeReply,purge,fresh,union};
if(typeof module==='object'&&module.exports)module.exports=API;else root.HcCarry=API;
})(typeof window==='object'?window:globalThis);

// 연결 끊기와 탈퇴를 실제 순서대로 돌린다. 공개 글을 내리는 단계가 멈추면 연결도 계정도 그대로 남는다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>0&&j>i,a);return html.slice(i,j)};
const owner=cut('window.hcOwnsDevice=()=>',';')+';',open=cut('window.hcOpen={server:',';\n')+';',body=cut('  async function detach(','  async function verifyOwner(');
const world=mine=>{
  const log=[],ref=p=>({path:p,get:async()=>({docs:[]})}),q=p=>({where:()=>q(p),get:async()=>({docs:[]}),doc:()=>ref(p+'/new')});
  const tx={get:async r=>r.path.startsWith('couples/')?{data:()=>({members:['u','v'],code:'c'})}:{data:()=>({cid:'s'}),exists:true},delete:r=>log.push('지움 '+r.path),set:(r,v)=>log.push('씀 '+r.path+(typeof v?.cid==='string'?' '+v.cid:'')),update:r=>log.push('고침 '+r.path)};
  const fdb={doc:ref,collection:q,batch:()=>({delete(){},update(){},commit:async()=>{}}),runTransaction:async f=>f(tx)},told=[];
  let carried=true;const HcKeep={carryOut:async()=>{if(!carried)throw Error('carry');log.push('기록 담음');return {to:'new'}}};
  const window={hcOpenOn:()=>true,X_ask:async()=>true,X_tell:x=>told.push(x),hcReload:()=>log.push('다시 엶'),OpenFeed:{server:(f,now)=>({close:async()=>{if(!now())throw Error('session');log.push('공개 글 내림')}})}};
  const code="let busy=false,ended=false,notesPaused=false;const uid='u',space='s',CID='s',ME={uid:'u'},CPL={members:['u','v']},owns=()=>mine,ownsSession=owns,auth={currentUser:{uid:'u'}},FV=()=>({serverTimestamp(){},delete(){},arrayRemove(){}}),purgeDevice=()=>log.push('기기 비움'),act=()=>{},flushAct=async()=>{};"+owner+open+body+';return leave';
  return {leave:new Function('window','fdb','log','mine','HcKeep',code)(window,fdb,log,mine,HcKeep),log,told,stuck:()=>carried=false};
};
test('연결 끊기가 끝까지 되고, 공개 글부터 내린다',async()=>{
  const w=world(true);await w.leave(false);A.deepEqual(w.told,[]);A.equal(w.log[0],'공개 글 내림');A.ok(w.log.includes('고침 couples/s')&&w.log.at(-1)==='다시 엶');
});
test('다른 계정으로 바뀐 기기에서는 끊지 않는다',async()=>{
  const w=world(false);await w.leave(false);A.equal(w.told.length,1);A.ok(!w.log.includes('고침 couples/s'));
});
test('끊는 사람은 자기 기록을 먼저 담고 새 공간으로 간다. 덜 담기면 끊지 않는다',async()=>{
  const w=world(true);await w.leave(false);A.ok(w.log.indexOf('기록 담음')<w.log.indexOf('씀 users/u new')&&w.log.includes('기록 담음')&&w.log.includes('씀 users/u new'),w.log.join());
  const x=world(true);x.stuck();await x.leave(false);A.equal(x.told.length,1);A.ok(!x.log.includes('고침 couples/s')&&!x.log.includes('기기 비움'));
});
test('상대가 떠난 공간에서 새로 초대하면 내 기록만 새 공간에 담고 거기로 초대한다',async()=>{
  const src=cut('  async function moveOn(info){',"  addEventListener('couple-ready',()=>{try{if(sessionStorage.getItem('hc-invite-open')"),log=[];
  const run=async(me,carry)=>{log.length=0;const info={},doc=p=>({path:p}),tx={get:async r=>r.path==='users/u'?{data:()=>({cid:'s'})}:r.path==='couples/s'?{data:()=>({members:me})}:{exists:false},delete:r=>log.push('지움 '+r.path),set:(r,v)=>log.push('씀 '+r.path+' '+v.cid)};
    await new Function('info','window','fdb','HcKeep','log',"let busy=false;const ME={uid:'u'},CID='s',CPL={},ownsSession=()=>true,rnd=()=>'ABCDEFGH',codeOK=x=>!!x,FV=()=>({serverTimestamp(){}}),act=()=>{},flushAct=async()=>{},purgeDevice=()=>{},sessionStorage={setItem(){}};"+src+'return moveOn(info)')(info,{X_ask:async()=>true,hcReload:()=>log.push('다시 엶')},{doc,runTransaction:f=>f(tx)},{carryOut:carry},log);return info.textContent};
  await run(['u'],async()=>({to:'new'}));A.deepEqual(log,['씀 users/u new','씀 codes/ABCDEFGH new','다시 엶']);
  A.match(await run(['u'],async()=>{throw Error('carry')}),/그대로 있어요/);A.deepEqual(log,[]);
  await run(['u','v'],async()=>({to:'new'}));A.deepEqual(log,[]);
});

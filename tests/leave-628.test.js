// 연결 끊기와 탈퇴를 실제 순서대로 돌린다. 공개 글을 내리는 단계가 멈추면 연결도 계정도 그대로 남는다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>0&&j>i,a);return html.slice(i,j)};
const owner=cut('window.hcOwnsDevice=()=>',';')+';',open=cut('window.hcOpen={server:',';\n')+';',body=cut('  async function detach(','  async function verifyOwner(');
const world=mine=>{
  const log=[],ref=p=>({path:p,get:async()=>({docs:[]})}),q=p=>({where:()=>q(p),get:async()=>({docs:[]}),doc:()=>ref(p+'/new')});
  const tx={get:async r=>r.path.startsWith('couples/')?{data:()=>({members:['u','v'],code:'c'})}:{data:()=>({cid:'s'}),exists:true},delete:r=>log.push('지움 '+r.path),set:(r,v)=>log.push('씀 '+r.path),update:r=>log.push('고침 '+r.path)};
  const fdb={doc:ref,collection:q,batch:()=>({delete(){},update(){},commit:async()=>{}}),runTransaction:async f=>f(tx)},told=[];
  const window={hcOpenOn:()=>true,X_ask:async()=>true,X_tell:x=>told.push(x),hcReload:()=>log.push('다시 엶'),OpenFeed:{server:(f,now)=>({close:async()=>{if(!now())throw Error('session');log.push('공개 글 내림')}})}};
  const code="let busy=false,ended=false,notesPaused=false;const uid='u',space='s',CID='s',ME={uid:'u'},CPL={members:['u','v']},owns=()=>mine,ownsSession=owns,auth={currentUser:{uid:'u'}},FV=()=>({serverTimestamp(){},delete(){},arrayRemove(){}}),purgeDevice=()=>log.push('기기 비움'),act=()=>{},flushAct=async()=>{};"+owner+open+body+';return leave';
  return {leave:new Function('window','fdb','log','mine',code)(window,fdb,log,mine),log,told};
};
test('연결 끊기가 끝까지 되고, 공개 글부터 내린다',async()=>{
  const w=world(true);await w.leave(false);A.deepEqual(w.told,[]);A.equal(w.log[0],'공개 글 내림');A.ok(w.log.includes('고침 couples/s')&&w.log.at(-1)==='다시 엶');
});
test('다른 계정으로 바뀐 기기에서는 끊지 않는다',async()=>{
  const w=world(false);await w.leave(false);A.equal(w.told.length,1);A.ok(!w.log.includes('고침 couples/s'));
});

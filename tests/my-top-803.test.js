// 마이 맨 위와 기록 한 줄
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const s=fs.readFileSync(path.join(__dirname,'../app/priv/core.js'),'utf8'),css=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);A.ok(i>0&&j>i,a);return s.slice(i,j)};
test('비어 있는 숫자는 보이지 않고, 하나도 없으면 첫 기록으로 잇는다',()=>{
  const run=(L,l,f)=>new Function('rhOf','plLoves','favCount','rhPicked',cut('function myStat(){','// ── 프로필 사진')+'return myStat()')(()=>Array(L).fill({}),()=>Array(l).fill(1),()=>f,()=>false);
  const h=run(799,0,0);A.ok(h.includes('<b>799</b>기록')&&!h.includes('찜한'));A.ok(run(0,0,0).includes('첫 기록 남기기'));A.ok(run(3,2,1).includes('찜한 집'));
});
test('연결과 접속은 맨 위에서 빠지고 설정 안에 그대로 있다',()=>{
  const hub=cut('function hub(){','// 접속·돈 보이기와 기념일은');A.ok(!hub.includes('연결됨')&&!hub.includes('peerLive'));
  const set=cut('function hubShare(){','// 접속 표시 단추는');A.ok(set.includes('님과 연결됨')&&set.includes('data-peer-live'));
});
test('프로필 사진은 작은 사진만 받고, 내 것만 내 표시 문서에 둔다',()=>{
  const f=v=>new Function('faces',cut('const faceOf=','const FACE_ICON')+'return faceOf("u")')({u:v});
  A.equal(f('data:image/jpeg;base64,AAAA'),'data:image/jpeg;base64,AAAA');for(const v of [undefined,'https://a.b/c.jpg','data:image/svg+xml;base64,AAAA','data:image/jpeg;base64,A"onerror=','data:image/jpeg;base64,'+'A'.repeat(60001)])A.equal(f(v),'');
  A.match(s,/db\.changeMarks\(me,m=>\{const x=\{\.\.\.m\};if\(v\)x\.face=v;else delete x\.face;return x\}\)/);
});
test('좋아요는 내 기록에도 있고 수는 둘까지만 센다',()=>{
  const n=(like,me='a')=>new Function('window','me','c',cut('const likeN=','function fpBar')+'return likeN(c)')({hcPairMember:u=>u==='b'},me,{like});
  A.equal(n({a:1,b:2}),2);A.equal(n({a:0,b:2,z:9}),1);A.equal(n(undefined),0);
  const bar=cut('function fpBar(c){','// 글 하나');for(const t of ['data-us-like','data-rpopen','data-rhshare'])A.ok(bar.includes(t),t);
  A.match(css,/\.fpPost \.ofDots\{background:none!important\}/);
});

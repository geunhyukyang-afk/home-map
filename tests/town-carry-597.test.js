// 고른 동네는 부동산으로 이어지고, 데이트에는 견줄 한 곳이 더 있다.
const {test}=require('node:test'),A=require('node:assert/strict'),html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../app/index.html'),'utf8');
const cut=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
test('직접 고른 자리일 때만 그 둘레 실거래를 권한다',()=>{
  const f=new Function('RHNEAR','NAT','crowKm','esc','art',cut('function townRow(){','document.addEventListener')+'return townRow()');
  const NAT={d:{a:{sg:{1:['가구',0,1,1],2:['나구',0,5,5]}}}},km=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),go=N=>f(N,NAT,km,String,()=>'');
  A.ok(go({ll:[4,5],src:'geo'}).includes('나구 주변 실거래'));
  for(const src of ['work','area','record','home',''])A.equal(go({ll:[4,5],src}),'','저절로 잡힌 자리로는 권하지 않는다');
  A.equal(go({ll:null,src:'geo'}),'');
});
test('견줄 곳은 큰 카드와 다르고, 후보가 하나면 없다',()=>{
  const f=new Function('DPK','RH','esc','RHNEAR',cut('function dElse(){','function dPaint(){')+'return dElse()'),R={fmtDist:String};
  A.equal(f({list:[{id:'1',name:'가'}],at:0},R,String,{}),'');
  A.ok(f({list:[{id:'1',name:'가'},{id:'2',name:'나'}],at:1},R,String,{}).includes('data-dmap="1"'));
});

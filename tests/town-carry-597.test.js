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
test('코스는 밥, 차, 나들이를 겹치지 않게 잇고 다른 코스로 넘어간다',()=>{
  const RH=require('../app/record-hub.js'),f=new Function('DPK','RH','DCATS','const DCO={},dcMine=()=>null,dbCourse=()=>null,dOneOf=()=>DPK.one||null,dOrder=()=>DCATS.map(([c])=>({c})),dTm=()=>"";DPK.status="ok";DPK.all=DPK.by;'+cut('const dcFind=','// 짜 둔 코스가')+cut('function dcLink(S)','const dcSearch=')+cut('function dAuto(){','const dTownsHTML=')+'return dCourse()'),cats=[['food'],['cafe'],['date']];
  const by={food:[{id:'1',lat:37.5,lng:127},{id:'2',lat:37.51,lng:127}],cafe:[{id:'3',lat:37.5001,lng:127},{id:'4',lat:37.502,lng:127}],date:[{id:'5',lat:37.505,lng:127}]};
  const ids=(at,b=by)=>f({by:b,at},RH,cats).map(x=>x.x.id).join();
  A.equal(ids(0),'1,4,5','한 건물에 붙은 곳은 건너뛴다');A.equal(ids(1).split(',')[0],'2');A.equal(ids(2),ids(0));
  A.equal(ids(0,{}),'');
  const one={by,at:0,one:{p:{id:'t9',name:'큰 숲',lat:37.51,lng:127.001,dist:900}}},L=f(one,RH,cats);A.deepEqual(L.map(x=>x.x.name||x.x.id),['2','4','큰 숲'],'위에 보인 한 곳이 코스에 들고, 그 가까이에서 시작한다');A.equal(ids(0,{cafe:by.cafe}),'3');
});

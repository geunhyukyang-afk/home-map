// 105.977 매매에서 고른 동네가 전세와 월세 첫 화면에도 이어진다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path'),R=fs.readFileSync(path.join(__dirname,'../app/rent-guide.js'),'utf8'),S=require('./_full.js')();
const at=(s,a,b)=>{const i=s.indexOf(a);A.ok(i>=0,a);return s.slice(i,s.indexOf(b,i))};
const pick=new Function('leaseOf',at(R,'function hotLast(','const hotNearLoad=')+';return {hotLast,hotPick}')((m,ref)=>m?.q?.includes(ref)?'g':'');
test('갱신, 유난히 싼 계약, 원룸형, 오래된 계약은 빼고 가장 최근 새 계약 하나만',()=>{
  const z=[[20,[['26.12.31',1,10000]]],[59,[['26.12.01',3,50000],['26.12.05',3,51000],['26.12.20',5,20000],['26.12.25',5,52000,1]]],[84,[['26.12.10',7,80000]]]];
  A.deepEqual(pick.hotLast(z,false,'26.11.02',30),{ar:84,r:['26.12.10',7,80000]});
  A.equal(pick.hotLast(z,false,'26.11.02',0).ar,20);
  A.equal(pick.hotLast([[59,[['26.10.01',3,50000]]]],false,'26.11.02',30),null);
});
test('월세는 월세 파일에서 읽고, 임대 단지와 이름 없는 단지는 뺀다',()=>{
  const m={n:{a:['잠실동','가'],b:['잠실동','나']},q:['b'],d:{a:[[59,[['26.12.20',3,10000,100]]]],b:[[59,[['26.12.30',3,10000,100]]]],c:[[59,[['26.12.30',3,10000,100]]]]}};
  const L=pick.hotPick([{c:'1',a:{d:{}},m}],true,'26.11.02',30);A.equal(L.length,1);A.deepEqual(L[0],['1','a',['잠실동','가'],59,['26.12.20',3,10000,100]]);
});
test('자동 갱신(auto/renthot.py)과 같은 계약이 나온다',()=>{
  const J=f=>JSON.parse(fs.readFileSync(path.join(__dirname,'../app/rent/'+f+'.json'),'utf8')),hot=J('hot'),c=hot.d['서울'].jeon[0][0],want=hot.d['서울'].jeon.filter(r=>r[0]===c);
  const P=new Function('title',at(R,'const leaseOf=','\n')+at(R,'function hotLast(','const hotNearLoad=')+';return hotPick')(n=>n?.[1]||''),got=P([{c,a:J(c),m:J('m'+c)}],false,'00.01.01',30);
  A.deepEqual(got.slice(0,want.length).map(r=>r[1]),want.map(r=>r[1]));
});
test('동네를 바꿔 고르면 시도로 넘어가고, 자료를 못 받으면 시도 목록으로 돌아간다',()=>{
  A.ok(R.includes('else{HOT.from=s.value;window.X_estSet?.(s.value)}hotDrawAll();'));A.ok(R.includes("HOT.at=HOT.from||'전국';done()"));
  A.ok(S.includes('if(NATSEL.length)return {sg:NATSEL.map(String),name:areaName()};'));
});
test('지역을 따로 고르지 않았으면 위에서 고른 동네의 시군구를, 시도를 골라 두었으면 고를 수 있게만',()=>{
  const f=new Function('AF','NATSEL','areaName','dCenter','NAT','ridePoint','crowKm','estPick','store','window',at(S,'window.X_pickSg=()=>{','\nfunction hMiniSales(){')+';return window.X_pickSg()');
  const N={d:{'서울':{sg:{s:['송파구',1,37.51,127.1],j:['종로구',1,37.58,126.98]}}}},km=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])*100,go=(est,ll=[37.5,127.11],sel=[])=>f({rg:[]},sel,()=>'송파구',()=>ll&&({ll}),N,x=>!!x,km,'',{get:()=>est},{});
  A.deepEqual(go(''),{sg:['s'],off:false});A.deepEqual(go('경기'),{sg:['s'],off:true});A.equal(go('',null),null);A.deepEqual(go('',null,['j']),{sg:['j'],name:'송파구'});
});
test('이름표가 지도 아래로 잘리면 그만큼 한 번만 올리고, 손으로 옮긴 뒤에는 두지 않는다',()=>{
  const run=M=>{new Function('HMINI',at(S,'function hMiniEdge(){','\n// 크게 볼 때 작은')+';hMiniEdge();hMiniEdge()')(M);return M.n},pin=(y,low)=>({rent:1,at:{y},b:{classList:{contains:()=>low}}});
  const make=(y,low,o={})=>{const M={n:[],sig:'a',el:{isConnected:true,clientHeight:350},pins:[pin(100,false),pin(y,low)],map:{getProjection:()=>({containerPointFromCoords:p=>p}),panBy:(x,y)=>M.n.push(y)},...o};return M};
  A.deepEqual(run(make(300,true)),[20]);A.deepEqual(run(make(300,false)),[]);A.deepEqual(run(make(270,true)),[]);A.deepEqual(run(make(300,true,{hand:true})),[]);
});

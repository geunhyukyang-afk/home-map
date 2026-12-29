const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const R=p=>fs.readFileSync(path.join(__dirname,'..','app',p),'utf8'),s=R('priv/core.js'),rate=R('shop-rate.js');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);A.ok(i>=0&&j>i,a);return s.slice(i,j)};
test('추천 집이 없으면 목록의 실거래를 시군구 자리에 찍고, 자리가 시군구라고 밝힌다',()=>{
  A.match(cut('function hMiniSales(){','const hMiniPins='),/HSALE/);A.ok(s.includes('핀은 시군구 가운데 자리'));
  A.match(cut('const hMiniPins=','function hMiniTap('),/:hMiniSales\(\)\}return H\.map/);
});
test('부동산 작은 지도도 하나만 만들어 옮겨 쓴다',()=>{const m=cut('function hMiniMount(){','function hMiniOut(){');A.equal(m.split('new kk.Map(').length,2);A.match(m,/slot\.append\(HMINI\.el\)/)});
test('큰 지도는 켜질 때 한 번만 만든다',()=>A.match(cut('function rhMiniMount(){','const items=rhPinnable()'),/area\.hcTurn!==turn/));
test('사진 카드에는 점수, 등급, 글 수만 둔다. 점수는 가게 정보까지 넣어 목록과 같게 셈한다',()=>{
  const b=rate.slice(rate.indexOf('const brief ='),rate.indexOf('const card ='));A.ok(!/srY|gdOne/.test(b));A.match(b,/strictGrade\(x, us, v, f\)/);A.match(rate,/brief\(R\.us, R\.v, R\.f, x\)/);
});
test('지역을 고르지 않았으면 데이트에서 보던 동네의 단지를 최근 실거래로 찍는다',()=>{
  const vm=require('node:vm'),row=(id,la,hh,P,x={})=>({id,n:id,sg:'11200',ll:[la,127.04],hh,ar:84.9,tr:[['26.01.01',3,1000],['26.05.01',5,P]],...x});
  const L=[row('a',37.545,900,150000),row('b',37.5451,800,120000),row('c',37.551,700,90000),row('d',37.54,600,80000,{spot:2}),row('e',37.539,500,70000),row('f',37.549,10,60000),row('g',37.536,400,0)];
  const c=vm.createContext({console,HNEAR:{sg:'11200',L,bad:{}},ridePoint:l=>Array.isArray(l),kindOf:()=>'apt',arT:v=>v,pyT:v=>Math.round(v/3.3058)+'평',kr:v=>v,crowKm:(x,y)=>Math.hypot((x[0]-y[0])*111,(x[1]-y[1])*88)});
  vm.runInContext(cut('function hMiniNear(S){','// 작은 지도에 찍을 곳')+';this.f=hMiniNear',c);
  const P=c.f({sg:'11200',ll:[37.5444,127.04]}),ids=[...P].map(p=>p.id);
  A.equal(ids[0],'a');A.ok(!ids.includes('b')||ids.indexOf('b')>ids.indexOf('c'));A.ok(!ids.includes('d')&&!ids.includes('g'));A.equal(P[0].pt,'26평 150000');
  const n=cut('function hNearSpot(){','function hMiniNear(S){');A.match(n,/estPick\|\|store\.get\('hc-est-at'/);
});
test('지역이 정해지지 않은 전국 지도에는 내 자리 점을 찍지 않는다',()=>A.match(cut('function hMiniMount(){','function hMiniOut(){'),/const here=!!center;[\s\S]*\(here\?\[\{o:new kk\.CustomOverlay/));
test('위쪽 띠에 가린 단지는 끌어내리지 않고, 놓을 자리가 없으면 포개지 않는다',()=>{A.ok(s.includes('p.y>top&&'));A.ok(s.includes('if(g.cost>=400&&G.length>1)continue;'))});

const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=p=>fs.readFileSync(path.join(__dirname,'..','app',p),'utf8'),s=R('priv/core.js'),rate=R('shop-rate.js');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);A.ok(i>=0&&j>i,a);return s.slice(i,j)};
const pack=vm.runInNewContext('('+cut('function pinPack(','const pinShape=')+')');
const P=(x,y,o={})=>({x,y,w:120,big:false,...o});
test('이름표끼리 겹치지 않고, 자리가 없으면 번호나 점으로 남는다',()=>{
  const V=pack([P(195,200,{big:true,first:true}),P(200,203,{big:true}),P(205,206,{big:true}),P(198,201)],390,0);
  A.equal(V[0].m,'tg');A.equal(V.length,4);V.forEach(v=>A.ok(v));A.ok(['','tg'].includes(V[1].m));A.ok(['dot','tg'].includes(V[3].m));
  const box=(q,v)=>[q.x-60+v.dx,v.low?q.y-7:q.y-40,q.x+60+v.dx,v.low?q.y+40:q.y+7];
  const T=[[195,200],[200,203],[205,206],[198,201]].map(([x,y],i)=>V[i].m==='tg'?box({x,y},V[i]):null).filter(Boolean);
  for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++)A.ok(!(T[i][0]<T[j][2]&&T[i][2]>T[j][0]&&T[i][1]<T[j][3]&&T[i][3]>T[j][1]));
});
test('고른 곳은 늘 이름표를 얻고, 화면 가장자리에서는 안쪽으로 민다',()=>{
  const V=pack([P(195,200,{big:true,first:true}),P(195,200,{must:true})],390,0);A.equal(V[1].m,'tg');
  A.equal(pack([P(30,200)],390,0)[0].dx,38);A.equal(pack([P(195,120)],390,110)[0].low,true);
});
test('순위 밖의 점에는 이름을 달지 않는다',()=>A.equal(pack([P(100,100,{only:true})],390,0)[0].m,'dot'));
test('큰 지도는 보던 순위를 그대로 이어 쓰고 새로 묻지 않는다',()=>{
  const n=cut('async function nearRank(','document.addEventListener');A.ok(n.indexOf('rkSeed()')<n.indexOf('ShopRate.rank('));
  const b=cut('function dMiniBig(','function nearWant(');A.match(b,/cat:c,radius:rad/);A.match(b,/src='map'/);
  A.ok(rate.includes('R.pt = ')&&rate.includes('R.of = L.length'));A.ok(!s.includes('가까운 20곳의 순위'));
});
test('맛집 지도와 집 지도는 보던 자리를 들고 오간다',()=>{
  A.match(cut('function openKindMap(','\nfunction setMapNear('),/rhMapMoved\(\)/);A.ok(s.includes('if(!rhNearOn()){homeMapSpot();setMapNear(true)}'));
  A.match(cut('function homeMapSpot(','function setMapNear('),/getLevel\(\)>8/);
});
test('작은 지도는 하나만 만들어 옮겨 쓴다',()=>{const m=cut('function dMiniMount(){','window.X_dMini=');A.equal(m.split('new kk.Map(').length,2);A.match(m,/slot\.append\(DMINI\.el\)/)});
test('지도에서 연 가게에서 뒤로 가면 그 지도의 목록으로 온다',()=>{const b=cut('const shopOpen=','function nearBack(');A.match(b,/leave\(\)\{if\(shopOpen\(\)\)rhNearSelect\(''\)\}/);A.match(s,/top\.spot\|\|top\.shop/)});

require('./_page');
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs');
const C=require('../app/anniv-card.js'),RH=require('../app/record-hub.js'),R=f=>fs.readFileSync(__dirname+'/../app/'+f,'utf8');
test('지나온 기념일은 앱의 기념일 셈과 같은 날이다',()=>{
  const s='2024-02-29',L=C.past(s,'love','2027-03-01');
  A.deepEqual(L.filter(x=>/년$/.test(x.t)).map(x=>[x.t,x.date]),[['우리 3년','2027-02-28'],['우리 2년','2026-02-28'],['우리 1년','2025-02-28']]);
  A.equal(L.find(x=>x.t==='우리 100일').date,'2024-06-07');A.ok(L.some(x=>x.t==='우리 1,000일')&&!L.some(x=>x.t==='우리 1,100일'));
  for(const x of L)A.ok(RH.nextMilestones(s,'love',x.date,1).some(y=>y.date===x.date&&y.title.replace('사귄 지 ','우리 ')===x.t),x.t);
  A.equal(new Set(L.map(x=>x.id)).size,L.length);A.ok(L.every((x,i)=>!i||L[i-1].date>=x.date));
});
test('사귄 날이 없거나 앞날이면 짐작하지 않는다',()=>{
  for(const s of [undefined,'','없음','2027-01-01'])A.deepEqual(C.past(s,'love','2026-12-29'),[]);
  A.deepEqual(C.past('2026-12-01','love','2026-12-29'),[]);
});
const rows=[{k:'p:1',day:'2026-01-05',g:'food',pics:['a']},{k:'p:1',day:'2026-02-05',g:'etc',pics:['a','b']},{k:'p:2',day:'2026-02-05',g:'cafe',pics:[]},{k:'p:3',day:'2026-09-09',g:'date',pics:[]},{k:'p:4',day:'',g:'show',pics:[]},{k:'',day:'2026-02-06',pics:['c']},{k:'p:5',day:'2025-12-31',g:'food'}];
test('기록에 있는 것만 센다: 그 사이의 날, 같은 곳은 한 번, 날짜 모르는 곳은 고를 때만',()=>{
  const r=C.within(rows,'2026-01-01','2026-04-10'),t=C.tally(r);
  A.equal(t.all,2);A.deepEqual(t.n,{food:1,cafe:1});A.equal(t.again,1);A.equal(t.days,3);A.equal(t.pics,3);
  A.equal(C.count(rows,'2026-01-01','2026-04-10'),2);A.equal(C.tally(C.within(rows,'2026-01-01','2026-04-10',true)).all,3);
});
test('영수증의 줄을 더하면 모두와 같고, 0인 줄과 앱이 모르는 줄은 없다',()=>{
  const t=C.tally(C.within(rows,'2025-01-01','2026-12-31',true)),L=C.lines(t,{town:'성수동',n:3});
  A.equal(L.sum.reduce((n,[,v])=>n+parseInt(v),0),t.all);A.ok([...L.sum,...L.more].every(([,v])=>parseInt(v)!==0));
  A.ok(!/싸운|늦게까지/.test(JSON.stringify(L)));A.deepEqual(C.lines({n:{},all:0,again:0,days:0,pics:0},null),{sum:[],more:[]});
});
const spot=(town,gu,sd,la,ln,n)=>[...Array(n)].map((_,i)=>({k:town+gu+i,town,gu,sd,ll:[la+i*.0007,ln]}));
test('하트는 동네마다 하나, 자리는 1km쯤으로 뭉뚱그리고, 먼 곳은 수만 적는다',()=>{
  const T=C.towns([...spot('성수동','성동구','서울',37.5443,127.0561,7),...spot('신사동','강남구','서울',37.524,127.022,2),...spot('신사동','은평구','서울',37.594,126.915,1),...spot('민락동','수영구','부산',35.154,129.123,2)]),F=C.frame(T);
  A.equal(T.length,4);A.equal(T[0].town,'성수동');for(const t of T)for(const v of t.ll)A.ok(Math.abs(v*100-Math.round(v*100))<1e-6);
  A.deepEqual(F.far,[['부산',2]]);A.equal(F.all,F.on.reduce((n,t)=>n+t.n,0)+F.rest+F.far.reduce((n,x)=>n+x[1],0));A.deepEqual(C.frame([]).on,[]);
});
test('동네가 붙어 있어도 하트는 지도 안에서 서로 겹치지 않는다',()=>{
  const box={x:60,y:566,w:960,h:964},on=[...Array(8)].map((_,i)=>({id:'t'+i,town:'가동',n:9-i,ll:[37.5+(i%3)*.01,127+(i%2)*.01],pic:i<4})),{P}=C.place(on,box);
  for(const p of P){A.ok(p.x-p.s/2>=box.x&&p.x+p.s/2<=box.x+box.w&&p.y-p.s/2>=box.y&&p.y+p.s/2+50<=box.y+box.h)}
  for(let a=0;a<8;a++)for(let b=a+1;b<8;b++)A.ok(Math.hypot(P[a].x-P[b].x,P[a].y-P[b].y)>(P[a].s+P[b].s)/2*.92,a+' '+b);
});
test('앱에 이어져 있다: 파일, 알림 하나, 집 둘레를 못 가리면 지도 없이, 누를 때만 밖으로',()=>{
  const m=R('priv/core.js'),i=m.indexOf('async function anMake'),f=m.slice(i,m.indexOf('let ANO=null',i));
  A.ok(R('index.html').includes('src="anniv-card.js"')&&R('sw.js').includes("'anniv-card.js'"));A.ok(m.includes("{go:'ancard',apt:c.id,key")&&m.includes("if(g==='ancard'){anOpen(id);return}"));
  A.ok(/G=await pkGuard\(\)/.test(f)&&/catch\{note\.guard=false\}/.test(f)&&/if\(G\)\{/.test(f));
  const g=JSON.parse(R('data/card-ground.json'));A.ok(g.rows.length>500&&g.han.length>40&&!/kakao/i.test(JSON.stringify(g)));
  A.ok(!/fetch\(|kakao|firebase/i.test(R('anniv-card.js').replace(/\/\/.*/g,'')));
});

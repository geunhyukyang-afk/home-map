const assert=require('assert'),P=require('../app/pick.js');
const at=new Date(2026,11,24),K=[37.5,127],home=(id,yr,sale,o={})=>({a:{id,n:id,um:o.um||'장현동',ll:o.ll||K,yr,hh:o.hh??500},sizes:[{ar:o.ar||84.9,tr:o.tr||[['26.11.02',10,sale]]}]});
const near=(H,ar=84)=>P.near(H,['장현동'],ar,at);
// 직거래, 1·2층, 여섯 달 전 거래, 100세대가 안 되는 단지, 크기가 다른 집은 세지 않는다
assert.deepStrictEqual(near([home('a',2022,50000,{tr:[['26.11.02',10,50000,1]]}),home('b',2022,50000,{tr:[['26.11.02',2,50000]]}),home('c',2022,50000,{tr:[['26.06.01',9,50000]]}),home('d',2022,50000,{hh:90}),home('e',2022,50000,{ar:59.9})]),[]);
// 가장 최근 중개 거래 한 건만 쓴다. 뒤에 직거래가 있어도 중개 거래를 본다
assert.strictEqual(near([home('a',2022,0,{tr:[['26.09.01',9,48000],['26.10.01',9,50000],['26.11.01',9,30000,1]]})])[0].t[2],50000);
// 다른 동은 3km 안만
assert.strictEqual(near([home('a',2022,5e4),home('b',2022,5e4,{um:'능곡동',ll:[37.52,127]}),home('c',2022,5e4,{um:'먼동',ll:[37.55,127]})]).length,2);
// 주소에서 동 찾기: 구 이름과 앞부분이 같은 동은 넣지 않는다
assert.deepStrictEqual(P.dongs('경기도 성남시 분당구 정자동 90번지',['정자동','분당동']),['정자동']);
assert.deepStrictEqual(P.dongs('경기도 평택시 고덕 국제화계획지구 내 Abc-33블록',['고덕동','평택동']),['고덕동']);
assert.deepStrictEqual(P.dongs('부산광역시 동구 초량3동 659번지',['초량동','수정동']),['초량동']);
assert.deepStrictEqual(P.dongs('경기도 광주시 광주대로 142',['경안동']),[]);
const many=(L,yr=2023)=>near(L.map((v,i)=>home('h'+i,yr,v))),J=(price,L,o={})=>P.judge({price,near:L,local:true,mon:0,me:null,buy:null,...o});
// 값 판단: 넷 중 셋이 싸면 비싼 분양가, 단지 셋이 안 되면 판단하지 않는다
assert.strictEqual(J(60000,many([50000,52000,55000,70000])).k,'skip');
assert.strictEqual(J(60000,many([50000,52000])).k,'thin');
assert.strictEqual(J(60000,many([50000,52000,55000]),{local:false}).k,'thin');
assert.strictEqual(J(60000,many([50000,70000,58000,72000])).k,'even');
// 5% 안쪽 차이는 싸다거나 비싸다고 세지 않는다
assert.strictEqual(J(60000,many([61000,62000,63000])).k,'even');assert.strictEqual(J(60000,many([59000,59500,58000])).k,'even');
// 5년 안에 지은 단지가 셋이면 그것만 센다
assert.strictEqual(P.price(60000,[...many([70000,71000,72000],2024),...many([40000,41000,42000,43000],2018)],true).k,'cheap');
const ok={ok:true,down:true,short:0,pay:false},poor={ok:false,down:true,short:5000,pay:false},hi=many([70000,71000,72000]),lo=many([50000,51000,52000]),H={n:900,heavy:true};
assert.strictEqual(J(60000,hi).k,'ask');assert.strictEqual(J(60000,hi,{me:ok,buy:0}).k,'apply');
// 돈이 모자라면 값이 싸도 신청을 권하지 않고, 살 집이 없으면 둘 다 기다린다
assert.strictEqual(J(60000,hi,{me:poor,buy:2}).k,'buy');assert.strictEqual(J(60000,hi,{me:poor,buy:0}).k,'wait');
assert.strictEqual(J(60000,hi,{me:poor,buy:0,old:3}).k,'skip');
assert.strictEqual(J(60000,hi,{me:poor,buy:0}).why[0].k,'short');
assert.strictEqual(J(60000,lo,{me:ok,buy:3}).k,'buy');assert.strictEqual(J(60000,lo,{me:ok,buy:3,unsold:H,coming:H}).k,'wait');
assert.strictEqual(J(60000,hi,{me:ok,buy:0,miss:true,unsold:H}).k,'even');
assert.strictEqual(J(60000,hi,{me:{ok:false,down:true,short:0,pay:false},buy:null}).why[0].k,'over');
// 싸게 신고된 거래는 견줄 다른 거래가 셋 이상이고 모두보다 낮을 때만
assert.strictEqual(P.cheap([['26.09.01',9,50000],['26.10.01',9,52000],['26.11.01',9,45000]],'26.06.24'),null);
assert.strictEqual(P.cheap([['26.08.01',9,51000],['26.09.01',9,50000],['26.10.01',9,52000],['26.11.01',9,45000]],'26.06.24').pct,10);
assert.strictEqual(P.cheap([['26.08.01',9,51000],['26.09.01',9,44000],['26.10.01',9,52000],['26.11.01',9,45000]],'26.06.24'),null);
// 집 하나와 청약 하나
const V=o=>P.versus({price:60000,home:null,notice:null,...o}).k;
assert.strictEqual(V({sale:55000,age:4}),'home');assert.strictEqual(V({sale:62000,age:4}),'even');assert.strictEqual(V({sale:59800,age:4}),'even');assert.strictEqual(V({sale:59800,age:25}),'even');assert.strictEqual(V({sale:70000,age:4}),'notice');
assert.strictEqual(V({sale:55000,age:25}),'older');assert.strictEqual(V({sale:70000,age:4,home:true,notice:false}),'home');assert.strictEqual(V({sale:55000,age:4,home:false,notice:false}),'both');
// 인구에 견준 물량과 두 해 입주
const pop={A:['',1000],B:['',1000],C:['',1000],D:['',1000],E:['',1000]};
assert.deepStrictEqual(P.heavy([[['A'],50],[['B'],1],[['C'],2],[['D'],3],[['E'],4]],pop,'A'),{n:50,heavy:true});
assert.strictEqual(P.heavy([[['A'],3],[['B'],50],[['C'],2]],pop,'A').heavy,false);
const c=P.comingOf([['2026-11','A','',9,'분양'],['2027-01','A','',30,'분양'],['2027-02','A','',40,'임대'],['2028-12','A','',50,'분양']],pop,at);
assert.strictEqual(c.find(([L])=>L[0]==='A')[1],30);
console.log('청약과 매매 비교 시험 통과');

// 이미 지은 집 하나: 비슷한 면적과 지은 해, 같은 동이 셋 이상이면 같은 동만, 자기 자신은 세지 않는다
const D=L=>P.deals(L,at),me1={id:'me',um:'장현동',ll:K,ar:84.9,yr:2015},P0=(L,price,a=me1)=>P.peers(D(L),a,price);
const four=[50000,51000,52000,70000].map((v,i)=>home('p'+i,2013+i,v));
assert.strictEqual(P0(four,60000).k,'dear');assert.strictEqual(P0(four,60000).under,3);
assert.strictEqual(P0(four,45000).k,'cheap');assert.strictEqual(P0(four,51000).k,'even');
assert.strictEqual(P0(four.slice(0,2),60000).k,'thin');
assert.strictEqual(P0([...four.slice(0,2),home('me',2015,50000)],60000).n,2);
assert.strictEqual(P0([...four.slice(0,2),home('old',2005,40000)],60000).k,'thin');
assert.strictEqual(P0([...four,home('q',2015,90000,{um:'능곡동'})],60000).n,4);
assert.strictEqual(P0([...four.slice(0,2),home('q',2015,50000,{um:'능곡동',ll:[37.52,127]}),home('z',2015,50000,{um:'먼동',ll:[37.6,127]})],60000).n,3);
assert.strictEqual(P0(four,60000,{...me1,yr:0}).k,'thin');
// 가장 비슷한 한 집: 같은 동, 면적 차이, 새 집, 최근 거래 순서로 고르고 값은 보지 않는다
{const y=(id,o)=>({a:{id},same:true,gap:0,age:3,t:['26.11.01',9,50000],...o}),c=L=>P.closest(L).a.id;
assert.strictEqual(P.closest([]),null);
assert.strictEqual(c([y('a',{same:false}),y('b',{gap:4})]),'b');
assert.strictEqual(c([y('a',{gap:4}),y('b',{gap:1,age:9})]),'b');
assert.strictEqual(c([y('a',{age:5}),y('b',{age:2,t:['26.08.01',9,90000]})]),'b');
assert.strictEqual(c([y('a',{t:['26.09.01',9,1]}),y('b',{t:['26.11.20',9,99999]})]),'b')}
// 여러 단지가 비싸도 가장 비슷한 한 집이 비싸지 않으면 싸다고 하지 않는다. 차이는 그 집과의 차이다
{const L=[...many([70000,71000,72000],2022),...near([home('z',2025,60500)])];
assert.strictEqual(P.price(60000,L,true).k,'even');assert.strictEqual(P.price(60000,L,true).gap,500);
assert.strictEqual(P.price(60000,many([70000,71000,72000]),true).gap,P.price(60000,many([70000,71000,72000]),true).twin.t[2]-60000)}
// 지난 거래: 석 달 넘게 앞선 것이 있을 때만. 직거래와 1·2층은 뺀다
assert.deepStrictEqual(P.past([['26.01.02',9,40000,1],['26.02.02',9,45000],['26.11.02',9,50000]]),{a:['26.02.02',9,45000],b:['26.11.02',9,50000]});
assert.strictEqual(P.past([['26.09.02',9,45000],['26.11.02',9,50000]]),null);assert.strictEqual(P.past([]),null);
// 전용면적이 3㎡ 넘게 다른 집은 값 비교에 세지 않는다
assert.strictEqual(P.price(60000,near(['a','b','c'].map(i=>home(i,2023,80000)),80.7),true).k,'thin');
assert.strictEqual(P.price(60000,near(['a','b','c'].map(i=>home(i,2023,80000)),83),true).k,'cheap');
// 같은 동에 셋이 있으면 먼 단지의 비싼 값으로 싸다고 하지 않는다. 1.5km 밖은 세지 않는다
{const far=(id,v,d)=>home(id,2023,v,{um:'능곡동',ll:[37.5+d/111195,127]}),own=[home('a',2023,58000),home('b',2023,61000),home('c',2023,72000)];
assert.strictEqual(P.price(60000,near([...own,far('x',99000,900),far('y',99000,900)]),true).k,'even');
assert.strictEqual(P.price(60000,near([own[2],far('x',99000,900),far('y',99000,900)]),true).k,'cheap');
assert.strictEqual(P.price(60000,near([own[2],far('x',99000,1900),far('y',99000,1900)]),true).k,'thin')}
// 이미 지은 단지의 공고: 이름이 같은 단지의 같은 넓이만, 1년 안의 중개 거래로 본다
{const H=[home('영등포자이디그니티',2026,0,{ar:84.9087,tr:[['26.05.23',22,223500]]}),home('영등포자이디그니티',2026,0,{ar:84.8353,tr:[['26.06.19',17,220000],['26.07.01',9,1000,1]]}),home('장안솔렌시아6',2021,1)],o=(n,a)=>P.own(H,n,a,at)?.t[2]??null;
assert.strictEqual(o('영등포자이 디그니티(조합원 취소분)',84.9087),223500);assert.strictEqual(o('영등포자이 디그니티(조합원 취소분)',84),220000);
assert.strictEqual(o('영등포자이 디그니티',59),null);assert.strictEqual(o('장안 솔렌시아 아파트',84),null);assert.ok(!P.sameName('',''))}

// 같은 단지와의 차이는 분양가에 가장 가까운 거래로 센다. 범위 안이면 금액을 내세우지 않는다
{const src=require('fs').readFileSync(require('path').join(__dirname,'../app/index.html'),'utf8').match(/const pickOwnGap=(.*);/)[1],G=eval(src),y={lo:74000,hi:80000,t:['26.11.08',12,78700]};
assert.strictEqual(G(51279,y),-22721);assert.strictEqual(G(78000,y),0);assert.strictEqual(G(90000,y),10000)}

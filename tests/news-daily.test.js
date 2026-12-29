// 날마다 받는 정부·동네 혜택: 새로 생긴 것과 바뀐 것만, 관심 있는 것만 끝까지 챙긴다.
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const N=require('../app/news.js'),P=require('../app/perks.js'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),T='2026-12-29';
const row=(o={})=>['305000000001','청년 이사비','이사비를 드려요','무주택 청년','최대 40만 원',o.due??'2027.1.3까지','도봉구','주거·자립',19,39,'','h',o.inc??'12',9,'20261228'],me=x=>({age:33,inc:4800,noHome:true,first:true,...x});
const item=(o={})=>N.gov(row(o),{sd:'서울',ask:['소득 기준 있음'],end:'2027-01-03',asOf:T,link:'https://www.gov.kr/x',papers:['신분증','임대차계약서'],...o});
test('조건 칸이 빈 자료가 있어 정부·동네 혜택은 해당돼요라고 하지 않는다',()=>{
 const j=N.judge(item(),me());assert.equal(j.v,'check');assert.match(j.why,/소득 기준만 확인/);
 assert.equal(N.judge(item({ask:[]}),me()).v,'check');assert.equal(N.judge(item(),me({age:41})).v,'no');assert.equal(N.judge(item(),me({noHome:false})).v,'no');
 assert.match(N.judge(item(),me({age:41})).why,/만 19~39세만/);
});
test('새로 생긴 것은 앞에, 관심 없으면 다시 띄우지 않는다',()=>{
 const x=item({isNew:true,end:''}),G=st=>N.gains(me(),st,T,[x]);
 const on=G({}).on;assert.deepEqual(on.slice(0,3).map(r=>r.x.id),['pension','hometown',x.id]);assert.equal(N.when(x,T),'새로 생겼어요');
 assert.equal(G({i:{[x.id]:{w:'n'}}}).on.some(r=>r.x.id===x.id),false);assert.equal(G({i:{[x.id]:{w:'n'}}}).off.length,1);
});
test('관심 있는 것의 바뀐 점은 본 뒤에도 다시 알린다',()=>{
 const x=item({end:''}),s={w:'y'};s.seen=N.keyOf(x,s,T);const f=x=>N.gains(me(),{i:{[x.id]:s}},T,[x]).on.find(r=>r.x.id===x.id).fresh;
 assert.equal(f(x),false);const c=item({end:'',chg:{at:T,what:'기한',was:'상시'}});assert.equal(f(c),true);assert.equal(N.when(c,T),'기한 바뀜');
 assert.match(N.sheet(c,me(),s,T),/전에는 상시/);
});
test('마감이 가까운데 서류가 남았으면 그것부터 말하고, 신청하면 멈춘다',()=>{
 const x=item(),h=s=>N.panel({me:me(),st:{i:{[x.id]:s}},today:T,home:[],us:[],kind:'gain',more:[x]});
 assert.match(h({w:'y',d:['d0']}),/서류 1개 남았어요/);assert.doesNotMatch(h({w:'y',d:['d0','d1']}),/서류 \d개 남/);
 assert.equal(N.phase(x,{w:'y',done:1},T),'');assert.equal(N.phase(x,{w:'y'},T),'due7');
});
test('못 받은 날이 이어지면 오래된 자료라고 말한다',()=>{
 const h=a=>N.panel({me:me(),st:{},today:T,home:[],us:[],kind:'gain',asOf:a});assert.match(h('2026-12-24'),/5일째 새로 받지 못해/);assert.doesNotMatch(h(T),/일째/);
});
test('자료: 소식과 서류 파일이 있고 모양이 맞다',()=>{
 const news=JSON.parse(read('app/facts/perks/news.json'));assert.ok(Array.isArray(news));for(const n of news)assert.match(n[0]+n[1],/^\d{4}-\d\d-\d\d[ncx]$/);
 const more=JSON.parse(read('app/facts/perks/more/정부.json')),ids=new Set(JSON.parse(read('app/facts/perks/정부.json')).map(r=>r[0])),K=Object.keys(more);
 assert.ok(K.length>300&&K.filter(k=>ids.has(k)).length>K.length*.95);assert.ok(K.every(k=>Array.isArray(more[k][0])&&more[k][0].length<=10));
 assert.equal(P.until('2027.1.3까지'),'2027-01-03');
});
test('입사한 날로 감면 신청 마감을 셈하고, 회사 확인 전에는 해당돼요라고 하지 않는다',()=>{
 const g=(m,t=T)=>N.gains(me(m),{},t).on.find(r=>r.x.id==='sme'),a=g({join:'2026-12-02',hire:33});
 assert.equal(a.due,'2027-01-31');assert.equal(a.j.v,'check');assert.equal(a.fresh,true);
 assert.equal(g({join:'2026-12-02',hire:33},'2027-02-01').due,'');assert.equal(g({}).j.ask,'hire');
 assert.match(g({join:'2026-12-02',hire:36}).j.why,/군 복무/);assert.equal(N.judge(N.byId('sme'),me({hire:41})).v,'no');
});
test('급하지 않은 것은 날짜가 다가올 때만 새 소식이고, 철이 지나면 빠진다',()=>{
 const g=(id,t)=>N.gains(me({rent:true}),{},t).on.find(r=>r.x.id===id);
 assert.equal(g('settle',T).fresh,false);assert.equal(g('settle','2027-01-10').fresh,true);assert.equal(g('settle','2027-03-11'),undefined);
 assert.equal(N.judge(N.byId('rent'),me({rent:false})).v,'no');assert.equal(g('rent',T).j.v,'check');
});
test('해마다 오는 혜택은 새해에 다시 챙긴다',()=>{
 const st={i:{pension:{w:'y',done:Date.parse('2026-12-30T03:00:00Z')}}};
 assert.equal(N.gains(me(),st,'2026-12-31').done.length,1);assert.equal(N.gains(me(),st,'2027-12-25').done.length,0);
 assert.equal(N.gains(me(),{},'2027-01-10').on.find(r=>r.x.id==='pension').fresh,false);
});
test('줄을 누르면 그 밑에서 고르고, 관심 없어요와 완료했어요는 목록에서 빠진다',()=>{
 const h=(i,o)=>N.panel({me:me(),st:{i},today:T,home:[],us:[],kind:'gain',...o}),main=s=>s.split('<details')[0];
 const a=h({},{open:'hometown'});assert.equal(a.split('class="nwPick"').length,2);assert.match(a,/aria-expanded="true"[\s\S]*data-nwp="y"[^>]*>관심 있어요[\s\S]*data-nwp="n"[^>]*>관심 없어요[\s\S]*data-nwp="done"[^>]*>완료했어요/);
 assert.match(h({hometown:{w:'y'}},{open:'hometown'}),/data-nwp="see"[^>]*>내용 보기/);
 for(const [s,t] of [[{w:'n'},'관심 없어요 1개'],[{w:'y',done:Date.parse('2026-12-29')},'완료함 1개']]){const x=h({hometown:s});assert.doesNotMatch(main(x),/data-nw="hometown"/);assert.match(x,new RegExp(t))}
 const u=main(h({hometown:{done:1767000000000+31536e6}},{undo:{id:'hometown',v:'done',at:1}}));assert.match(u,/완료함으로 옮겼어요[\s\S]*data-nwp="back"/);assert.ok(u.indexOf('data-nw="pension"')<u.indexOf('nwUndo'));
});
test('완료한 해마다 혜택은 그 해에 다시 뜨지 않고, 다음 해에 새로 나온다',()=>{
 const s={i:{hometown:{w:'y',done:Date.parse('2026-12-29T05:00:00Z'),seen:'x'}}},r=d=>N.gains(me(),s,d);
 for(const d of ['2026-12-29','2026-12-31'])assert.ok(r(d).done.some(x=>x.x.id==='hometown'),d);
 assert.ok(r('2027-12-26').on.find(x=>x.x.id==='hometown').fresh);
 const g=N.gov(['1','동네 혜택','','','','2026.12.31','','',0,0,'','',''],{chg:{at:T,what:'기한'}});g.due='2026-12-31';
 assert.equal(N.count({me:me(),st:{off:['home','us'],i:{'g-1':{w:'y',done:1}}},today:T,home:[],us:[],more:[g]}),N.count({me:me(),st:{off:['home','us']},today:T,home:[],us:[]}));
 assert.match(fs.readFileSync(path.join(__dirname,'../app/priv/core.js'),'utf8'),/if\(it\.status==='no'\|\|over\(it\.id\)\)continue/);
});

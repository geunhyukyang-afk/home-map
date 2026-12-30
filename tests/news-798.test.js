require('./_page');
// 알림창: 나에게 해당되는지부터 말하고, 관심 있는 것만 때맞춰 다시 알리는지 본다.
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const N=require('../app/news.js'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const core=read('app/priv/core.js'),T='2026-12-29',me=x=>({age:33,inc:4800,noHome:true,first:true,...x}),id=k=>N.byId(k);
test('확정 전 혜택은 조건이 다 맞아도 해당돼요라고 하지 않는다',()=>{
 for(const x of N.ITEMS.filter(x=>x.draft)){const j=N.judge(x,me());assert.equal(j.v,'check',x.id);assert.match(j.why,/확정되면/)}
});
test('비어 있는 값은 하나만 묻고, 안 맞으면 까닭을 말한다',()=>{
 assert.equal(N.judge(id('pension'),me()).v,'yes');
 assert.deepEqual([N.judge(id('pension'),me({inc:null})).v,N.judge(id('pension'),me({inc:null})).ask],['check','tax']);
 assert.equal(N.judge(id('pension'),me({inc:0})).v,'no');
 assert.equal(N.judge(id('youth-buy'),me({age:null,first:null})).ask,'age');
 const no=N.judge(id('youth-buy'),me({age:45}));assert.equal(no.v,'no');assert.match(no.why,/만 39세 이하.*만 45세/);
 assert.equal(N.judge(id('youth-rent'),me({noHome:false})).v,'no');
});
test('모든 혜택에 공식 출처와 확인한 날이 있다',()=>{
 for(const x of N.ITEMS){assert.match(x.at,/^\d{4}-\d\d-\d\d$/);assert.ok(x.src.length&&x.need.length);
  for(const u of [...x.src.map(s=>s[1]),...(x.go?[x.go[1]]:[])])assert.match(new URL(u).hostname,/(\.go\.kr|\.or\.kr)$/,u)}
});
test('연금 셈: 한도, 비율, 낼 세금까지만',()=>{
 const p=o=>N.pension({inc:4800,...o}),w=(r,k)=>r.ways.find(x=>x.id===k),eq=(a,b)=>assert.ok(Math.abs(a-b)<.01,a+' '+b);
 eq(p({pen:600,irp:300}).now.got,148.5);eq(N.pension({inc:5500,irp:900}).now.got,148.5);eq(N.pension({inc:5501,irp:900}).now.got,118.8);
 const r=p({add:900});eq(w(r,'pen').more,99);eq(w(r,'pen').waste,300);eq(w(r,'irp').more,148.5);eq(w(r,'mix').more,148.5);assert.deepEqual([w(r,'mix').p,w(r,'mix').i],[600,300]);
 eq(p({pen:600,irp:0,add:300,tax:50}).now.got,55);eq(w(p({pen:600,add:300,tax:50}),'irp').more,0);
 eq(p({pen:1000}).now.base,600);eq(p({pen:1000}).room,300);
});
test('연금은 예가 채워진 채 한 가지를 권하고, 나머지는 접는다',()=>{
 const p=(m,f)=>N.pensionParts(me(m),f),ways=h=>h.split('class="nwWay"').length-1,top=h=>h.split('<details')[0];
 const a=p({},{});assert.match(a.hero,/100만 원 넣으면[\s\S]*16만 5천 원 돌려받아요/);assert.equal(ways(top(a.where)),1);assert.match(top(a.where),/연금저축에 100만 원[\s\S]*돌려받는 돈은 같고 중간에 꺼내기 쉬워요/);assert.equal(ways(a.where),2);
 assert.match(p({inc:6000},{}).hero,/13만 2천 원/);assert.match(p({},{add:'50'}).hero,/8만 2,500원/);
 const b=p({},{add:'900'});assert.match(b.hero,/148만 5천 원/);assert.match(top(b.where),/연금저축 600만 원, 퇴직연금 300만 원/);assert.equal(ways(b.where),3);
 assert.equal(p({},{add:'900',pen:'600',irp:'200'}).add,100);assert.match(p({},{pen:'600',irp:'300'}).hero,/한도를 다 채웠어요/);
 assert.match(p({},{tax:'0'}).hero,/더 돌려받을 세금이 없어요/);assert.match(N.pensionHTML(me({inc:null}),{}),/연봉을 알려 주시면/);
});
test('혜택 한 장은 짧다: 접힌 것 밖은 큰 단추 하나와 170자 안',()=>{
 for(const x of N.ITEMS)for(const m of [me(),me({inc:null,age:null,first:null,noHome:null})]){
  const h=N.sheet(x,m,{w:'y'},T,{});let d=0;const out=h.replace(/<div data-nwo="where" hidden[\s\S]*?<\/details><\/div>|<div data-nwo="where" hidden[\s\S]*?<\/a><\/div>/,'').split(/(<\/?details[^>]*>)/).map(t=>/^<details/.test(t)?(d++,''):/^<\/details/.test(t)?(d--,''):d?'':t).join('').replace(/<[^>]+>/g,'').replace(/\s/g,'');
  assert.ok(out.length<=170,x.id+' '+out.length);assert.ok(x.one,x.id);assert.ok(h.split('class="nwGo').length<=2,x.id);
  assert.match(h,/data-k="why"[\s\S]*예상이에요/);assert.match(h,/data-nww="done"/)}
 assert.match(N.sheet(id('pension'),me({sme:true}),{},T),/낸 세금까지만 돌려받고[\s\S]*소득세 감면을 받으면 돌려받는 돈이 줄 수 있어요/);
});
test('다시 알리는 때: 고르기 전에는 적게, 관심 있으면 날짜마다, 신청하면 멈춘다',()=>{
 const x=id('pension'),P=(s,d)=>N.phase(x,s,d);
 assert.equal(P({},'2026-12-01'),'new');assert.equal(P({},T),'last');
 assert.deepEqual(['2026-12-01','2026-12-24','2026-12-28','2026-12-30','2026-12-31'].map(d=>P({w:'y'},d)),['keep','due7','due3','due1','due0']);
 assert.equal(P({w:'n'},T),'');assert.equal(P({w:'y',done:1},T),'');
 const y={...x,yearly:'',open:'2027-01-10'};assert.deepEqual(['2027-01-01','2027-01-03','2027-01-10','2027-01-20'].map(d=>N.phase(y,{w:'y'},d)),['keep','soon','open','keep']);
 assert.notEqual(N.keyOf({...x,chg:{at:T}},{w:'y'},T),N.keyOf(x,{w:'y'},T));
});
test('본 것은 수에서 빠지고, 끈 갈래는 세지 않는다',()=>{
 const o={me:me(),st:{},today:T,home:[{fresh:true}],us:[{fresh:true}]};assert.equal(N.count(o),6);
 const i=Object.fromEntries(N.ITEMS.map(x=>[x.id,{seen:N.keyOf(x,{},T)}]));assert.equal(N.count({...o,st:{i}}),2);
 assert.equal(N.count({...o,st:{i},today:'2026-12-29',home:[]}),1);assert.equal(N.count({...o,st:{off:['gain','home']}}),1);
});
test('안 돼요는 접고 까닭을 보이며, 갈래는 셋뿐이다',()=>{
 const h=N.panel({me:me({inc:0}),st:{},today:T,home:[],us:[],kind:'gain'});
 assert.match(h,/<details><summary>안 돼요 \d개/);assert.match(h,/소득 없음/);assert.equal(N.KINDS.length,3);
 assert.equal((h.match(/role="tab"/g)||[]).length,3);
 const s=N.panel({me:me(),st:{off:['us']},today:T,home:[],us:[],kind:'us'});assert.doesNotMatch(s,/우리 둘/);
 assert.match(N.panel({me:me(),st:{},today:T,home:[],us:[],set:true}),/휴대전화는 울리지 않아요/);
});
test('상대가 숨긴 정보로는 판정을 보이지 않는다',()=>{
 const x=id('pension');assert.match(N.sheet(x,me(),{},T,{},{n:'하늘',v:''}),/보이지 않게 해 두었어요/);
 assert.match(core,/v:seeW\(o\)\?News\.judge\(x,nwPerson\(o\)\)\.v:''/);
});
test('관심 표시는 내 비공개 자리에, 넣은 돈은 기기에만 둔다',()=>{
 const k=core.match(/const DEVKEYS=\[([^\]]*)\]/)[1];assert.match(k,/'hc-news'/);assert.doesNotMatch(k,/hc-pen/);
 assert.doesNotMatch(read('app/news.js'),/fetch\(|XMLHttpRequest|sendBeacon|Notification/);
});
test('좋아요 소식은 연결된 상대가 내 기록에 누른 것만 센다',()=>{
 const src=core.slice(core.indexOf('const lkNewKey='),core.indexOf('function likeNews('));
 const run=(pair,comments)=>new Function('me','pairOn','peerOf','store','comments','usLikes',src+';return lkNew().map(c=>c.id)')('a',()=>pair,()=>'b',{get:()=>100,set(){}},comments,c=>Object.entries(c.like||{}));
 const C=[{id:1,uid:'a',like:{b:200}},{id:2,uid:'a',like:{z:300}},{id:3,uid:'b',like:{b:300}},{id:4,uid:'a',like:{b:50}},{id:5,uid:'a',like:{b:400}}];
 assert.deepEqual(run(true,C),[5,1]);assert.deepEqual(run(false,C),[]);
});
test('앱이 새 파일을 싣고, 열지 않은 갈래는 본 것으로 적지 않는다',()=>{
 assert.match(read('app/index.html'),/<script defer src="news\.js">/);assert.match(read('app/sw.js'),/'news\.js'/);
 assert.match(core,/if\(NWSEEN\.has\('home'\)\)/);assert.match(core,/b\.hidden=!\$\('gate'\)\.hidden/);
});

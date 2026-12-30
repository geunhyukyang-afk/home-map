require('./_page');
// 청약 소식: 공고 하나를 접수부터 계약까지 한 줄로 잇고, 관심 있는 것만 날짜마다 다시 알린다.
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const N=require('../app/news.js'),core=fs.readFileSync(path.join(__dirname,'../app/priv/core.js'),'utf8');
const S=(k,a,b)=>({k,a,b:b||a,t:/순위|공급|접수$/.test(k)?'entry':/계약/.test(k)?'sign':'win'});
const X=(o={})=>({id:'a-1',apt:'1',n:'가 아파트',place:'서울 중구',near:'사는 곳에서 3km',v:'check',why:'무주택은 맞고, 청약통장 순위만 보면 돼요',ann:'2026-12-28',steps:[S('특별공급','2027-01-04'),S('1순위','2027-01-05','2027-01-06'),S('당첨 발표','2027-01-13'),S('계약','2027-01-25','2027-01-27')],todo:['인증서'],docs:['등본'],care:[],src:'청약홈',...o});
const key=(s,d,o)=>N.trKey(X(o),s,d),on=(s,d,o)=>N.tracks({i:{'a-1':s}},[X(o)],d).on[0];
test('고르기 전에는 처음 한 번과 접수가 끝나기 전 한 번만 알린다',()=>{
 assert.deepEqual(['2026-12-29','2027-01-02','2027-01-04','2027-01-05','2027-01-06','2027-01-07'].map(d=>key({},d)),['new','new','new','last','last','']);
 assert.equal(on({seen:'new'},'2027-01-02').fresh,false);assert.equal(on({seen:'new'},'2027-01-05').fresh,true);assert.equal(on({},'2027-01-08'),undefined);
 assert.equal(key({},'2026-12-29',{ann:'2026-12-01',steps:[S('1순위','2027-02-05')]}),'');
});
test('관심 있으면 접수, 당첨 발표, 계약까지 그날에 다시 알린다',()=>{
 const s={w:'y'},D=['2026-12-20','2026-12-28','2027-01-03','2027-01-04','2027-01-05','2027-01-06','2027-01-08','2027-01-12','2027-01-13','2027-01-20','2027-01-24','2027-01-25','2027-01-27','2027-01-28'];
 assert.deepEqual(D.map(d=>key(s,d)),['','soon:특별공급','특별공급:in','특별공급:on','1순위:on','1순위:end0','','당첨 발표:in','당첨 발표:on','','계약:in','계약:on','계약:end0','']);
 const w=d=>N.trWhen(on(s,d)?.p,d);assert.deepEqual(['2026-12-29','2027-01-03','2027-01-04','2027-01-05','2027-01-06','2027-01-08','2027-01-13'].map(w),['1월 4일 특별공급 접수','내일 특별공급 접수','오늘 특별공급 접수','내일 1순위 접수 마감','오늘 1순위 접수 마감','1월 13일 당첨 발표','오늘 당첨 발표']);
});
test('신청했다고 하면 접수는 건너뛰고 발표일부터, 완료했다고 하면 아무것도 알리지 않는다',()=>{
 assert.equal(N.trWhen(on({w:'y',ap:1},'2027-01-04').p,'2027-01-04'),'1월 13일 당첨 발표');assert.equal(key({w:'y',ap:1},'2027-01-05'),'');
 for(const s of [{w:'y',done:1},{w:'n'}]){const t=N.tracks({i:{'a-1':s}},[X()],'2027-01-04');assert.equal(t.on.length,0);assert.equal(t.done.length+t.off.length,1)}
 // 공고 화면에서 이미 표시한 관심과 신청도 그대로 읽는다
 assert.equal(N.tracks({},[X({w:'y',ap:true})],'2027-01-04').on[0].p.k,'당첨 발표');
});
test('오후에 끝난 접수는 오늘이라고 하지 않고, 예산을 넘는 것은 종에 세지 않는다',()=>{
 const o=X();o.steps[0].over=true;assert.match(N.trWhen(N.tracks({},[o],'2027-01-04').on[0].p,'2027-01-04'),/내일 1순위/);
 const L=[...Array(9)].map((_,i)=>X({id:'a-'+i,far:i<5})),t=N.tracks({},L,'2026-12-29');assert.equal(t.on.length,7);assert.equal(t.on.filter(r=>r.fresh).length,4);assert.ok(!t.on[0].x.far);
 const c=a=>N.count({me:{},st:{off:['gain']},today:'2026-12-29',home:[],us:[],apts:a});assert.equal(c(L),4);
});
test('목록과 한 장: 같은 단추를 쓰고, 갈래 이름과 빈 화면이 무엇이 뜨는지 말한다',()=>{
 const P=(k,o={})=>N.panel({me:{},st:{},today:'2026-12-29',home:[],us:[],apts:[],kind:k,...o}),a=P('home',{apts:[X()],open:'a-1'});
 assert.match(a,/이것만 확인하면 돼요[\s\S]*1월 4일 특별공급 접수[\s\S]*data-nwp="y"[\s\S]*data-nwp="done"/);assert.match(a,/>청약·집</);assert.match(a,/>좋아요·데이트</);
 assert.match(P('us'),/상대가 좋아요를 누르거나 새 기록을 남기면/);assert.match(P('home'),/청약 공고/);
 const h=N.trSheet(X(),{i:{'a-1':{w:'y'}}},'2027-01-04');assert.match(h,/data-nww="ap"/);assert.match(h,/공고와 신청하는 곳 보기/);assert.doesNotMatch(N.trSheet(X(),{i:{'a-1':{w:'y'}}},'2026-12-29'),/data-nww="ap"/);
 assert.doesNotMatch(N.trSheet(X({why:'<script>',place:'<img onerror=1>'}),{},'2026-12-29'),/<script|<img/);
});
test('관심은 내 비공개 자리에만 적고, 완료한 청약은 캘린더의 내 표시에서도 빠진다',()=>{
 assert.match(core,/const calPicked=id=>\{const s=nwSt\(\)\.i\?\.\['a-'\+id\];return s\?\.w==='y'&&!s\.done/);assert.match(core,/if\(x\.steps\)\{nwPut\(id,/);assert.doesNotMatch(core,/function nwNotices/);
});
test('지도를 크게 볼 때는 단추를 더하지 않고 메뉴 단추의 점과 메뉴 맨 위에서 알림을 연다',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
 assert.match(html,/body\.nbOn #p-apt \.mapMenu::after/);assert.match(html,/hNear>header :is\(#mnu,#brp,#npn\)/);
 assert.match(core,/data-mnbell>'\+NBICON/);assert.match(core,/classList\.toggle\('nbOn',!!n\)/);
 assert.match(core,/\(q\[2\]\|\|q\[1\]\)===today&&hour>='17:30'/);
});

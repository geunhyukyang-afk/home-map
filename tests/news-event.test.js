// 데이트 행사: 가까운 것 셋까지만, 관심 있는 것만 다시 알리고, 끝난 것은 보이지 않는다.
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const N=require('../app/news.js'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),core=read('app/priv/core.js');
const E=(o={})=>({id:'e-1',n:'빛 축제',vt:'빛 축제',kind:'빛 축제',place:'서울 중구',near:'사는 곳에서 5km',why:'무료',steps:[{k:'날짜',a:o.a||'2027-01-08',b:o.b||'2027-01-20',t:'ev'}],rank:0,info:[['장소','광장'],['요금','무료']],todo:[],docs:[],care:[],go:['공식 누리집 보기','https://www.x.go.kr'],src:'한국관광공사',...o});
const on=(s,d,o)=>N.tracks({i:{'e-1':s}},[E(o)],d,3).on[0];
test('고르기 전에는 한 번만, 관심 있으면 시작과 끝에 맞춰 알리고, 끝나면 사라진다',()=>{
 assert.equal(on({},'2026-12-29').fresh,true);assert.equal(on({seen:'new'},'2027-01-19').fresh,false);
 const k=d=>N.trKey(E(),{w:'y'},d);assert.deepEqual(['2026-12-29','2027-01-02','2027-01-07','2027-01-08','2027-01-12','2027-01-13','2027-01-17','2027-01-19','2027-01-20','2027-01-21'].map(k),['','soon','in','on','','end7','end3','end1','end0','']);
 assert.equal(on({w:'y'},'2027-01-21'),undefined);assert.equal(on({w:'y',done:1},'2027-01-10'),undefined);
 const w=(d,o)=>N.trWhen(E(o).steps[0],d);assert.deepEqual([w('2026-12-29'),w('2027-01-07'),w('2027-01-10'),w('2027-01-19'),w('2027-01-20'),w('2026-12-31',{a:'2027-01-01',b:'2027-01-01'})],['1월 8일부터','내일부터','1월 20일까지','내일까지','오늘까지','내일 하루']);
});
test('셋까지만 보이고, 고른 차례를 따른다. 신청 단추는 없다',()=>{
 const L=[5,3,4,1,2].map(r=>E({id:'e-'+r,rank:r})),t=N.tracks({},L,'2026-12-29',3);assert.deepEqual(t.on.map(r=>r.x.rank),[1,2,3]);
 const h=N.panel({me:{},st:{},today:'2026-12-29',home:[],us:[{t:'기념일',fresh:true}],apts:[],evs:L,kind:'us'});assert.ok(h.indexOf('기념일')<h.indexOf('e-1'));assert.match(h,/좋아요·데이트<i>4<\/i>/);
 const s=N.trSheet(E(),{i:{'e-1':{w:'y'}}},'2027-01-10');assert.doesNotMatch(s,/신청했어요|준비할 것/);assert.match(s,/공식 누리집 보기[\s\S]*언제 어디서[\s\S]*광장/);
 assert.equal(N.count({me:{},st:{off:['gain','us']},today:'2026-12-29',home:[],us:[],evs:L}),0);
});
test('자료: 앞으로 열리는 행사만, 공식 출처와 기준일이 있고, 인스타 주소가 없다',()=>{
 const j=JSON.parse(read('app/facts/events.json'));assert.match(j.asOf,/^\d{4}-\d\d-\d\d$/);assert.match(j.source,/한국관광공사/);assert.ok(j.list.length>0);
 for(const {r,more} of j.list){assert.equal(r.length,10);assert.ok(r[4]<=r[5]&&r[5]>=j.asOf,r[1]);assert.ok(r[2]>32&&r[2]<39.5&&r[3]>124&&r[3]<132);if(more?.home)assert.match(more.home,/^https?:\/\/(?!.*instagram)/)}
 assert.match(core,/News\.gap\(a,b\)>120/);assert.match(core,/if\(b<today\)continue/);assert.match(core,/D\[1\]>20/);
});

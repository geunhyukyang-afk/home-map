require('./_page');
// 105.757: 근거 없는 점수를 내지 않고, 위아래 값이 어긋나지 않고, 눌러도 아무 일이 없는 단추가 없다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const R=f=>fs.readFileSync(path.join(__dirname,'../app',f),'utf8'),pc=R('priv/core.js'),html=R('index.html'),B=require('../app/date-budget.js');
globalThis.GaboniGrade=require('../app/grade.js');const S=require('../app/shop-rate.js');
const x={id:'1',name:'가',group:'food'},f={info:{t:'11시',c:'02',r:'월',p:'가능',m:'국수'},menu:[],infoAt:'2026-12-28'};
test('별점도 블로그 글도 없는 가게에는 점수와 등급을 내지 않고, 평가가 있는 가게보다 뒤에 둔다',()=>{
 for(const v of [null,{n:0}]){A.ok(!/점<\/b>|gdB/.test(S.line(null,v,f,null,x)));A.ok(!/gdB/.test(S.box(null,v,f,x,'head')));A.equal(S.score(null,v,x,f)[0],0)}
 const few={n:4,rate:4.5,good:3,bad:0};A.match(S.line(null,few,f,null,x),/점<\/b>.*gdB.*평가가 적어 점수를 낮게/);A.equal(S.score(null,few,x,f)[0],1);
 A.equal(S.score(null,few,x,f)[1],S.strictGrade(x,null,few,f).score,'순서와 화면의 점수가 같다')
});
test('아쉽다는 글이 있으면 결점이 없다고 적지 않는다',()=>A.doesNotMatch(S.line(null,{n:40,rate:4.4,good:30,bad:2,say:{sorry:2}},f,null,x),/결점 없음/));
test('줄에 적힌 예상 밥값은 머리 숫자에도 들어간다',()=>{
 A.match(pc,/s\.cost\.by==='ask'&&q&&q\.by!=='ask'\?q:s\.cost/);
 const won=(lo,hi,by)=>({lo,hi,by}),P=c=>B.total({budget:1e5,people:1,stops:[{k:'dinner',c:'food',cost:c},{k:'night',c:'date',cost:won(0,0,'ask')}],move:won(3000,4000,'fare')});
 A.match(B.head(P(won(0,0,'ask'))),/^교통비만/);A.match(B.head(P(won(10000,13000,'avg'))),/^아는 값만 13,000~17,000원 · 값 모르는 곳 1곳/)
});
test('새 실거래의 넓이는 단지 자료의 넓이로 맞춰 연다',()=>{
 const g=new Function(pc.match(/function rankSizeOf[\s\S]*?\n\}|const rankSizeOf=.*/)[0]+';return rankSizeOf')();
 A.equal(g({_m:{ar:84.9},sz:[[84.9],[101.8617],[101.9618]]},101.862),'101.8617');A.equal(g({_m:{ar:84.9},sz:[[84.9]]},0),'84.9')
});
test('혼자 쓰는 사람도 중간 동네 창에서 둘의 출발 동네를 골라 본다',()=>{A.doesNotMatch(pc,/k==='mid'&&!pairOn\(\)\)toast/);A.ok(pc.includes("const real=pairOn(),p=real||(home?'':'-')"))});
test('부동산 갈래는 청약에서도 같은 자리에 있다',()=>{A.match(html,/body main \.estSeg>button[^{]*\{min-width:44px!important;padding:0 2px!important\}/)});
test('관리자 표 이름에도 옛 이름을 쓰지 않는다',()=>A.ok(!R('admin/admin.js').includes("'이집볼까")));
test('캘린더 탭의 일정 추가는 고른 날의 적는 칸을 바로 연다',()=>{A.ok(pc.includes("openCalendar(null,null,false,{day:CALSEL},true)"));A.ok(pc.includes('if(once&&!pendingPreset){box.close();return}'))});
test('일정이 오면 캘린더 탭도 다시 그린다',()=>A.match(pc,/planRows=rows;planReady=true;[^\n]*if\(tab==='apt'\|\|tab==='cal'\)rq\(\)/));
